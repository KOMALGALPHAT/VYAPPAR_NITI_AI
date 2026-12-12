import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  formatFirebaseQuotaOrPermMessage,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutUser,
} from './firebase';
import { getDefaultCategoryImage, seedDemoStoreData } from './demoSeed';
import {
  createInitialStarterSnapshot,
  loadDemoSession,
  loadLocalStoreSnapshot,
  saveDemoSession,
  saveLocalStoreSnapshot,
  stripPricing,
  type DemoUserSession,
  type LocalStoreSnapshot,
} from './starterData';
import {
  applyRecommendedSellingPrice,
  cancelOwnOrder,
  deleteOffer,
  deleteProductWithPricing,
  importProductsFromCsv,
  logProductView,
  logSearchQuery,
  placeCustomerOrder,
  quickUpdateStock,
  saveOffer,
  saveProductWithPricing,
  saveShopProfile,
  updateOrderStatusAdmin,
  updatePricingBenchmarks,
  type OfferUpsertPayload,
  type PlaceOrderInput,
  type ProductUpsertPayload,
} from './storeService';
import type { ParsedCsvProductRow } from './csvUtils';
import type {
  DemandEvent,
  Offer,
  Order,
  OrderStatus,
  PaymentStatus,
  PricingRecord,
  Product,
  ProductWithPricing,
  ShopProfile,
} from '../types';

export interface ActiveActor {
  uid: string;
  name: string;
  email: string;
  phone: string;
  role: 'shopkeeper' | 'customer';
  isCloudSynced: boolean;
}

export function useVyapaarStore(onNotify: (msg: string, tone?: 'success' | 'error') => void) {
  // Firebase Auth state
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isFirebaseAdmin, setIsFirebaseAdmin] = useState(false);

  // Saved Demo Session (null on first visit so user chooses Shopkeeper or Customer clearly on VyapaarNiti AI home)
  const [demoSession, setDemoSession] = useState<DemoUserSession | null>(() => loadDemoSession());

  // Pre-loaded Local Store Snapshot (always ready immediately — zero blank screens!)
  const [localStore, setLocalStore] = useState<LocalStoreSnapshot>(() => loadLocalStoreSnapshot());

  // Live Firestore snapshots (take over automatically once populated/synced)
  const [cloudProfile, setCloudProfile] = useState<ShopProfile | null>(null);
  const [cloudPublicProducts, setCloudPublicProducts] = useState<Product[]>([]);
  const [cloudAdminProducts, setCloudAdminProducts] = useState<Product[]>([]);
  const [cloudPricingRecords, setCloudPricingRecords] = useState<PricingRecord[]>([]);
  const [cloudPublicOffers, setCloudPublicOffers] = useState<Offer[]>([]);
  const [cloudAdminOffers, setCloudAdminOffers] = useState<Offer[]>([]);
  const [cloudAdminOrders, setCloudAdminOrders] = useState<Order[]>([]);
  const [cloudCustomerOrders, setCloudCustomerOrders] = useState<Order[]>([]);
  const [cloudDemandEvents, setCloudDemandEvents] = useState<DemandEvent[]>([]);
  const [syncingCloud, setSyncingCloud] = useState(false);

  const updateLocalStore = useCallback((updater: (prev: LocalStoreSnapshot) => LocalStoreSnapshot) => {
    setLocalStore((prev) => {
      const next = updater(prev);
      saveLocalStoreSnapshot(next);
      return next;
    });
  }, []);

  // 1. Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setFirebaseUser(nextUser);
      if (!nextUser || !nextUser.emailVerified) {
        setIsFirebaseAdmin(false);
        setAuthReady(true);
        return;
      }
      if (nextUser.email === BOOTSTRAPPED_ADMIN_EMAIL) {
        setIsFirebaseAdmin(true);
        setAuthReady(true);
        return;
      }
      try {
        const snap = await getDoc(doc(db, 'admins', nextUser.uid));
        setIsFirebaseAdmin(snap.exists());
      } catch {
        setIsFirebaseAdmin(false);
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, []);

  // 2. Public Firestore listeners
  useEffect(() => {
    const unsubProfile = onSnapshot(
      doc(db, 'shopProfile', 'main'),
      (snap) => {
        if (snap.exists()) setCloudProfile(snap.data() as ShopProfile);
      },
      (err) => handleFirestoreError(err, OperationType.GET, 'shopProfile/main')
    );

    const unsubProducts = onSnapshot(
      query(collection(db, 'products'), where('isActive', '==', true), limit(100)),
      (snap) => {
        setCloudPublicProducts(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) })));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'products')
    );

    const unsubOffers = onSnapshot(
      query(collection(db, 'offers'), where('isActive', '==', true), limit(30)),
      (snap) => {
        setCloudPublicOffers(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Offer, 'id'>) })));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'offers')
    );

    return () => {
      unsubProfile();
      unsubProducts();
      unsubOffers();
    };
  }, []);

  // 3. Authenticated Customer orders listener
  const fbUid = firebaseUser?.uid;
  const fbVerified = Boolean(firebaseUser?.emailVerified);

  useEffect(() => {
    if (!authReady || !fbUid || !fbVerified) {
      setCloudCustomerOrders([]);
      return;
    }
    const unsub = onSnapshot(
      query(collection(db, 'orders'), where('customerUid', '==', fbUid), limit(40)),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) }))
          .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setCloudCustomerOrders(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'orders')
    );
    return unsub;
  }, [authReady, fbUid, fbVerified]);

  // 4. Authenticated Firebase Admin listeners
  useEffect(() => {
    if (!authReady || !fbUid || !isFirebaseAdmin) {
      setCloudAdminProducts([]);
      setCloudPricingRecords([]);
      setCloudAdminOffers([]);
      setCloudAdminOrders([]);
      setCloudDemandEvents([]);
      return;
    }

    const unsubAllProducts = onSnapshot(
      query(collection(db, 'products'), limit(120)),
      (snap) => setCloudAdminProducts(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) }))),
      (err) => handleFirestoreError(err, OperationType.LIST, 'products')
    );

    const unsubPricing = onSnapshot(
      query(collection(db, 'pricingRecords'), limit(120)),
      (snap) => setCloudPricingRecords(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PricingRecord, 'id'>) }))),
      (err) => handleFirestoreError(err, OperationType.LIST, 'pricingRecords')
    );

    const unsubAllOffers = onSnapshot(
      query(collection(db, 'offers'), limit(50)),
      (snap) => setCloudAdminOffers(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Offer, 'id'>) }))),
      (err) => handleFirestoreError(err, OperationType.LIST, 'offers')
    );

    const unsubAllOrders = onSnapshot(
      query(collection(db, 'orders'), limit(100)),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) }))
          .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setCloudAdminOrders(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'orders')
    );

    const unsubDemand = onSnapshot(
      query(collection(db, 'demandEvents'), limit(150)),
      (snap) => setCloudDemandEvents(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<DemandEvent, 'id'>) }))),
      (err) => handleFirestoreError(err, OperationType.LIST, 'demandEvents')
    );

    return () => {
      unsubAllProducts();
      unsubPricing();
      unsubAllOffers();
      unsubAllOrders();
      unsubDemand();
    };
  }, [authReady, fbUid, isFirebaseAdmin]);

  // Decide active data engine: Cloud Firestore if authenticated Admin has seeded cloud data, otherwise pre-loaded local store
  const isCloudAdminActive = Boolean(firebaseUser && isFirebaseAdmin && cloudAdminProducts.length > 0);
  const isCloudStorefrontActive = cloudPublicProducts.length > 0;

  const cloudProductsWithPricing: ProductWithPricing[] = useMemo(() => {
    const map = new Map<string, PricingRecord>();
    cloudPricingRecords.forEach((rec) => map.set(rec.productId || rec.id, rec));
    return cloudAdminProducts.map((p) => ({
      ...p,
      pricing: map.get(p.id) || null,
    }));
  }, [cloudAdminProducts, cloudPricingRecords]);

  const activeActor: ActiveActor | null = useMemo(() => {
    if (demoSession) {
      return {
        uid: demoSession.uid,
        name: demoSession.name,
        email: demoSession.email,
        phone: demoSession.phone,
        role: demoSession.role,
        isCloudSynced: false,
      };
    }
    if (firebaseUser) {
      return {
        uid: firebaseUser.uid,
        name: firebaseUser.displayName || (isFirebaseAdmin ? 'Rajesh Sharma' : 'Customer'),
        email: firebaseUser.email || '',
        phone: localStore.shopProfile.phone,
        role: isFirebaseAdmin ? 'shopkeeper' : 'customer',
        isCloudSynced: true,
      };
    }
    return null;
  }, [firebaseUser, isFirebaseAdmin, demoSession, localStore.shopProfile.phone]);

  const isShopkeeperLoggedIn = Boolean(activeActor?.role === 'shopkeeper');

  // Effective unified data exposed to UI
  const shopProfile: ShopProfile = cloudProfile ?? localStore.shopProfile;
  const adminProducts: ProductWithPricing[] = isCloudAdminActive ? cloudProductsWithPricing : localStore.products;
  const publicProducts: Product[] = isCloudStorefrontActive ? cloudPublicProducts : stripPricing(localStore.products);
  const adminOffers: Offer[] = isCloudAdminActive ? cloudAdminOffers : localStore.offers;
  const publicOffers: Offer[] = isCloudStorefrontActive ? cloudPublicOffers : localStore.offers;
  const adminOrders: Order[] = isCloudAdminActive ? cloudAdminOrders : localStore.orders;
  const customerOrders: Order[] = useMemo(() => {
    if (firebaseUser && isCloudStorefrontActive) return cloudCustomerOrders;
    if (!activeActor) return [];
    // In demo mode, show user's own placed orders (plus sample orders if shopkeeper is previewing)
    return localStore.orders.filter(
      (o) => o.customerUid === activeActor.uid || !o.isDemoOrder
    );
  }, [firebaseUser, isCloudStorefrontActive, cloudCustomerOrders, activeActor, localStore.orders]);
  const demandEvents: DemandEvent[] = isCloudAdminActive ? cloudDemandEvents : localStore.demandEvents;

  // --- Auth Actions ---
  const handleGoogleLogin = useCallback(async () => {
    try {
      const cred = await signInWithGoogle();
      setDemoSession(null);
      saveDemoSession(null);
      onNotify(`Namaste ${cred.user.displayName || ''}! Google Cloud Sync login safal raha.`, 'success');
    } catch (err) {
      onNotify(formatFirebaseQuotaOrPermMessage(err), 'error');
      throw err;
    }
  }, [onNotify]);

  const handleDemoLogin = useCallback(
    (session: DemoUserSession) => {
      setDemoSession(session);
      saveDemoSession(session);
      onNotify(
        session.role === 'shopkeeper'
          ? `Namaste ${session.name}! Dukaandar Dashboard ready hai.`
          : `Swagat hai ${session.name}! Ab aap aasani se order place kar sakte hain.`,
        'success'
      );
    },
    [onNotify]
  );

  const handleLogout = useCallback(async () => {
    if (firebaseUser) {
      await signOutUser();
    }
    setDemoSession(null);
    saveDemoSession(null);
    onNotify('Aap safely logout ho gaye hain.', 'success');
  }, [firebaseUser, onNotify]);

  const handleSyncDemoToCloud = useCallback(async () => {
    if (!firebaseUser || !isFirebaseAdmin) {
      onNotify('Cloud sync ke liye pehle Google Shopkeeper account se login karein.', 'error');
      return;
    }
    setSyncingCloud(true);
    try {
      await seedDemoStoreData(firebaseUser.uid);
      onNotify('Poora Apna Bazaar data Firebase Cloud Database mein sync ho gaya!', 'success');
    } catch {
      onNotify('Cloud sync mein dikkat aayi.', 'error');
    } finally {
      setSyncingCloud(false);
    }
  }, [firebaseUser, isFirebaseAdmin, onNotify]);

  // --- Unified CRUD Handlers (work seamlessly in BOTH Cloud Firestore AND Pre-Loaded Demo Mode) ---
  const actions = useMemo(
    () => ({
      async applyRecommendedPrice(product: ProductWithPricing, newPrice: number) {
        if (isCloudAdminActive) {
          await applyRecommendedSellingPrice(product, newPrice);
        } else {
          updateLocalStore((prev) => ({
            ...prev,
            products: prev.products.map((p) =>
              p.id === product.id
                ? { ...p, sellingPrice: newPrice, mrp: Math.max(p.mrp, newPrice) }
                : p
            ),
          }));
        }
      },

      async updateBenchmark(
        product: ProductWithPricing,
        updates: Partial<
          Pick<
            PricingRecord,
            'purchasePrice' | 'minMarginPct' | 'competitorPrice' | 'competitorSource' | 'isCompetitorDemo' | 'supplierName'
          >
        >
      ) {
        const basePricing: PricingRecord = product.pricing || {
          id: product.id,
          productId: product.id,
          purchasePrice: Math.round(product.sellingPrice * 0.8),
          minMarginPct: shopProfile.defaultMinMarginPct,
          competitorPrice: 0,
          competitorSource: 'Demo Competitor (Local Market)',
          isCompetitorDemo: true,
          supplierName: 'Local Mandi',
        };
        if (isCloudAdminActive) {
          await updatePricingBenchmarks(product.id, basePricing, updates);
        } else {
          updateLocalStore((prev) => ({
            ...prev,
            products: prev.products.map((p) =>
              p.id === product.id
                ? {
                    ...p,
                    pricing: {
                      ...basePricing,
                      ...updates,
                    },
                  }
                : p
            ),
          }));
        }
      },

      async saveProduct(payload: ProductUpsertPayload, existing?: ProductWithPricing | null) {
        const resolvedImage = payload.imageUrl?.trim() || getDefaultCategoryImage(payload.category);
        if (isCloudAdminActive) {
          await saveProductWithPricing({ ...payload, imageUrl: resolvedImage }, existing);
        } else {
          const id = existing ? existing.id : `prod_${Date.now().toString(36)}`;
          const sellingPrice = Math.max(1, Number(payload.sellingPrice));
          const mrp = Math.max(sellingPrice, Number(payload.mrp) || sellingPrice);
          const nextItem: ProductWithPricing = {
            id,
            sku: payload.sku.trim().slice(0, 40) || `VN-${Date.now().toString().slice(-4)}`,
            name: payload.name.trim().slice(0, 120),
            category: payload.category,
            description: payload.description.trim().slice(0, 500),
            unit: payload.unit.trim().slice(0, 40) || '1 pc',
            sellingPrice,
            mrp,
            stock: Math.max(0, Math.floor(Number(payload.stock) || 0)),
            lowStockThreshold: Math.max(0, Math.floor(Number(payload.lowStockThreshold) || 5)),
            imageUrl: resolvedImage,
            isNewArrival: Boolean(payload.isNewArrival),
            isActive: Boolean(payload.isActive),
            viewsCount: existing ? existing.viewsCount : 0,
            soldCount: existing ? existing.soldCount : 0,
            pricing: {
              id,
              productId: id,
              purchasePrice: Math.max(1, Number(payload.purchasePrice)),
              minMarginPct: Math.min(85, Math.max(1, Number(payload.minMarginPct) || 15)),
              competitorPrice: Math.max(0, Number(payload.competitorPrice) || 0),
              competitorSource: payload.competitorSource || 'Demo Competitor',
              isCompetitorDemo: Boolean(payload.isCompetitorDemo),
              supplierName: payload.supplierName || 'Local Mandi',
            },
          };
          updateLocalStore((prev) => ({
            ...prev,
            products: existing
              ? prev.products.map((p) => (p.id === id ? nextItem : p))
              : [nextItem, ...prev.products],
          }));
        }
      },

      async deleteProduct(productId: string) {
        if (isCloudAdminActive) {
          await deleteProductWithPricing(productId);
        } else {
          updateLocalStore((prev) => ({
            ...prev,
            products: prev.products.filter((p) => p.id !== productId),
          }));
        }
      },

      async quickStock(product: ProductWithPricing, nextStock: number) {
        const safe = Math.max(0, Math.min(100000, Math.floor(nextStock)));
        if (isCloudAdminActive) {
          await quickUpdateStock(product, safe);
        } else {
          updateLocalStore((prev) => ({
            ...prev,
            products: prev.products.map((p) => (p.id === product.id ? { ...p, stock: safe } : p)),
          }));
        }
      },

      async importCsv(rows: ParsedCsvProductRow[]): Promise<number> {
        if (isCloudAdminActive) {
          return importProductsFromCsv(rows);
        }
        const added: ProductWithPricing[] = rows.map((row, idx) => {
          const id = `prod_csv_${Date.now().toString(36)}_${idx}`;
          return {
            id,
            sku: row.sku,
            name: row.name,
            category: row.category,
            description: row.description,
            unit: row.unit,
            sellingPrice: row.sellingPrice,
            mrp: Math.max(row.sellingPrice, row.mrp),
            stock: Math.floor(row.stock),
            lowStockThreshold: Math.floor(row.lowStockThreshold),
            imageUrl: getDefaultCategoryImage(row.category),
            isNewArrival: true,
            isActive: true,
            viewsCount: 0,
            soldCount: 0,
            pricing: {
              id,
              productId: id,
              purchasePrice: row.purchasePrice,
              minMarginPct: row.minMarginPct,
              competitorPrice: row.competitorPrice,
              competitorSource: row.competitorSource,
              isCompetitorDemo: true,
              supplierName: row.supplierName,
            },
          };
        });
        updateLocalStore((prev) => ({
          ...prev,
          products: [...added, ...prev.products],
        }));
        return added.length;
      },

      async saveOffer(payload: OfferUpsertPayload, existing?: Offer | null) {
        if (isCloudAdminActive) {
          await saveOffer(payload, existing);
        } else {
          const id = existing ? existing.id : `offer_${Date.now().toString(36)}`;
          const cleanCode = payload.code.toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 30) || 'OFFER10';
          const next: Offer = {
            id,
            title: payload.title.trim(),
            description: payload.description.trim(),
            offerType: payload.offerType,
            discountValue: Math.max(1, Number(payload.discountValue)),
            minOrderAmount: Math.max(0, Number(payload.minOrderAmount) || 0),
            code: cleanCode,
            isActive: Boolean(payload.isActive),
            validUntil: payload.validUntil || '2026-12-31',
          };
          updateLocalStore((prev) => ({
            ...prev,
            offers: existing ? prev.offers.map((o) => (o.id === id ? next : o)) : [next, ...prev.offers],
          }));
        }
      },

      async deleteOffer(offerId: string) {
        if (isCloudAdminActive) {
          await deleteOffer(offerId);
        } else {
          updateLocalStore((prev) => ({
            ...prev,
            offers: prev.offers.filter((o) => o.id !== offerId),
          }));
        }
      },

      async placeOrder(input: PlaceOrderInput) {
        if (firebaseUser?.emailVerified && isCloudStorefrontActive) {
          return placeCustomerOrder({ ...input, customerUid: firebaseUser.uid });
        }
        const orderId = `ord_${Date.now().toString(36)}`;
        const orderNumber = `VN-${Math.floor(1100 + Math.random() * 8800)}`;
        const items = input.cartItems.map((ci) => ({
          productId: ci.product.id,
          name: ci.product.name,
          unit: ci.product.unit,
          quantity: ci.quantity,
          unitPrice: ci.product.sellingPrice,
          lineTotal: Math.round(ci.product.sellingPrice * ci.quantity * 100) / 100,
        }));
        const subtotal = Math.round(items.reduce((s, it) => s + it.lineTotal, 0) * 100) / 100;
        let discountAmount = 0;
        let offerCode = '';
        if (input.appliedOffer && subtotal >= input.appliedOffer.minOrderAmount) {
          offerCode = input.appliedOffer.code;
          discountAmount =
            input.appliedOffer.offerType === 'percentage'
              ? Math.round(((subtotal * input.appliedOffer.discountValue) / 100) * 100) / 100
              : Math.min(subtotal, input.appliedOffer.discountValue);
        }
        const totalAmount = Math.max(0, Math.round((subtotal - discountAmount) * 100) / 100);
        const newOrder: Order = {
          id: orderId,
          orderNumber,
          customerUid: input.customerUid || activeActor?.uid || 'guest_customer',
          customerName: input.customerName,
          customerPhone: input.customerPhone,
          fulfillmentType: input.fulfillmentType,
          deliveryAddress:
            input.fulfillmentType === 'pickup' ? 'Store Pickup — Apna Bazaar Counter' : input.deliveryAddress,
          paymentMethod: input.paymentMethod,
          paymentStatus: input.paymentMethod === 'simulated_upi' ? 'simulated_paid' : 'pending',
          status: 'new',
          items,
          subtotal,
          discountAmount,
          offerCode,
          totalAmount,
          isDemoOrder: false,
        };

        updateLocalStore((prev) => ({
          ...prev,
          orders: [newOrder, ...prev.orders],
          products: prev.products.map((p) => {
            const ordered = input.cartItems.find((ci) => ci.product.id === p.id);
            if (!ordered) return p;
            return {
              ...p,
              stock: Math.max(0, p.stock - ordered.quantity),
              soldCount: p.soldCount + ordered.quantity,
            };
          }),
        }));

        return { orderId, orderNumber, totalAmount, discountAmount };
      },

      async updateOrderStatus(order: Order, nextStatus: OrderStatus, nextPay?: PaymentStatus) {
        if (isCloudAdminActive) {
          await updateOrderStatusAdmin(order, nextStatus, nextPay);
        } else {
          updateLocalStore((prev) => ({
            ...prev,
            orders: prev.orders.map((o) =>
              o.id === order.id
                ? { ...o, status: nextStatus, paymentStatus: nextPay ?? o.paymentStatus }
                : o
            ),
          }));
        }
      },

      async cancelOrder(orderId: string) {
        if (firebaseUser?.emailVerified && isCloudStorefrontActive) {
          await cancelOwnOrder(orderId);
        } else {
          updateLocalStore((prev) => ({
            ...prev,
            orders: prev.orders.map((o) => (o.id === orderId ? { ...o, status: 'cancelled' } : o)),
          }));
        }
      },

      async trackProductView(product: Product) {
        if (firebaseUser?.emailVerified && isCloudStorefrontActive) {
          await logProductView(product, firebaseUser.uid);
          return;
        }
        updateLocalStore((prev) => ({
          ...prev,
          products: prev.products.map((p) =>
            p.id === product.id ? { ...p, viewsCount: p.viewsCount + 1 } : p
          ),
          demandEvents: [
            {
              id: `evt_v_${Date.now().toString(36)}`,
              eventType: 'view' as const,
              queryText: '',
              productId: product.id,
              productName: product.name,
              actorUid: activeActor?.uid || 'customer',
              isDemoEvent: false,
            },
            ...prev.demandEvents,
          ].slice(0, 120),
        }));
      },

      async trackSearch(queryText: string) {
        const clean = queryText.trim();
        if (clean.length < 2) return;
        if (firebaseUser?.emailVerified && isCloudStorefrontActive) {
          await logSearchQuery(clean, firebaseUser.uid);
          return;
        }
        updateLocalStore((prev) => ({
          ...prev,
          demandEvents: [
            {
              id: `evt_s_${Date.now().toString(36)}`,
              eventType: 'search' as const,
              queryText: clean,
              productId: '',
              productName: '',
              actorUid: activeActor?.uid || 'customer',
              isDemoEvent: false,
            },
            ...prev.demandEvents,
          ].slice(0, 120),
        }));
      },

      async saveProfile(profile: Omit<ShopProfile, 'updatedAt'>) {
        if (isCloudAdminActive) {
          await saveShopProfile(profile);
        } else {
          updateLocalStore((prev) => ({
            ...prev,
            shopProfile: { ...profile },
          }));
        }
      },

      async resetStarterDemo() {
        if (firebaseUser && isFirebaseAdmin) {
          await seedDemoStoreData(firebaseUser.uid);
        }
        const fresh = createInitialStarterSnapshot();
        setLocalStore(fresh);
        saveLocalStoreSnapshot(fresh);
      },
    }),
    [
      isCloudAdminActive,
      isCloudStorefrontActive,
      firebaseUser,
      isFirebaseAdmin,
      activeActor,
      shopProfile.defaultMinMarginPct,
      updateLocalStore,
    ]
  );

  return {
    authReady,
    firebaseUser,
    isFirebaseAdmin,
    activeActor,
    isShopkeeperLoggedIn,
    isCloudAdminActive,
    syncingCloud,
    shopProfile,
    adminProducts,
    publicProducts,
    adminOffers,
    publicOffers,
    adminOrders,
    customerOrders,
    demandEvents,
    handleGoogleLogin,
    handleDemoLogin,
    handleLogout,
    handleSyncDemoToCloud,
    actions,
  };
}
