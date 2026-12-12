import {
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import type {
  CartItem,
  FulfillmentType,
  Offer,
  Order,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  PricingRecord,
  Product,
  ShopProfile,
} from '../types';
import type { ParsedCsvProductRow } from './csvUtils';

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 96);
  return cleaned.length > 0 ? cleaned : `id_${Date.now()}`;
}

export interface ProductUpsertPayload {
  id?: string;
  sku: string;
  name: string;
  category: string;
  description: string;
  unit: string;
  sellingPrice: number;
  mrp: number;
  stock: number;
  lowStockThreshold: number;
  imageUrl: string;
  isNewArrival: boolean;
  isActive: boolean;
  purchasePrice: number;
  minMarginPct: number;
  competitorPrice: number;
  competitorSource: string;
  isCompetitorDemo: boolean;
  supplierName: string;
}

export async function saveProductWithPricing(
  payload: ProductUpsertPayload,
  existingProduct?: Product | null
): Promise<string> {
  const productId = existingProduct
    ? existingProduct.id
    : sanitizeId(`prod_${payload.sku.toLowerCase()}_${Date.now().toString(36)}`);

  const sellingPrice = Math.max(1, Number(payload.sellingPrice));
  const mrp = Math.max(sellingPrice, Number(payload.mrp) || sellingPrice);
  const purchasePrice = Math.max(1, Number(payload.purchasePrice));
  const minMarginPct = Math.min(90, Math.max(0, Number(payload.minMarginPct)));
  const competitorPrice = Math.max(0, Number(payload.competitorPrice) || 0);
  const stock = Math.max(0, Math.floor(Number(payload.stock) || 0));
  const lowStockThreshold = Math.max(0, Math.floor(Number(payload.lowStockThreshold) || 5));

  const productData = {
    sku: payload.sku.trim().slice(0, 40) || `VN-${Date.now().toString().slice(-4)}`,
    name: payload.name.trim().slice(0, 120),
    category: payload.category.trim().slice(0, 60) || 'Daily Essentials',
    description: payload.description.trim().slice(0, 500),
    unit: payload.unit.trim().slice(0, 40) || '1 pc',
    sellingPrice,
    mrp,
    stock,
    lowStockThreshold,
    imageUrl: payload.imageUrl.startsWith('data:') ? '' : payload.imageUrl.trim().slice(0, 300),
    isNewArrival: Boolean(payload.isNewArrival),
    isActive: Boolean(payload.isActive),
    viewsCount: existingProduct ? existingProduct.viewsCount : 0,
    soldCount: existingProduct ? existingProduct.soldCount : 0,
    createdAt: existingProduct?.createdAt ?? serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const pricingData = {
    productId,
    purchasePrice,
    minMarginPct,
    competitorPrice,
    competitorSource: payload.competitorSource.trim().slice(0, 100) || 'Demo Market Benchmark',
    isCompetitorDemo: Boolean(payload.isCompetitorDemo),
    supplierName: payload.supplierName.trim().slice(0, 100) || 'Local Mandi Supplier',
    updatedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'products', productId), productData);
    batch.set(doc(db, 'pricingRecords', productId), pricingData);
    await batch.commit();
    return productId;
  } catch (error) {
    handleFirestoreError(error, existingProduct ? OperationType.UPDATE : OperationType.CREATE, `products/${productId}`);
  }
}

export async function applyRecommendedSellingPrice(
  product: Product,
  newSellingPrice: number
): Promise<void> {
  const safePrice = Math.max(1, Math.round(newSellingPrice * 100) / 100);
  const safeMrp = Math.max(product.mrp, safePrice);
  try {
    await updateDoc(doc(db, 'products', product.id), {
      sellingPrice: safePrice,
      mrp: safeMrp,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `products/${product.id}`);
  }
}

export async function quickUpdateStock(product: Product, newStock: number): Promise<void> {
  const safeStock = Math.max(0, Math.min(100000, Math.floor(newStock)));
  try {
    await updateDoc(doc(db, 'products', product.id), {
      stock: safeStock,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `products/${product.id}`);
  }
}

export async function updatePricingBenchmarks(
  productId: string,
  pricing: PricingRecord,
  updates: Partial<Pick<PricingRecord, 'purchasePrice' | 'minMarginPct' | 'competitorPrice' | 'competitorSource' | 'isCompetitorDemo' | 'supplierName'>>
): Promise<void> {
  try {
    await setDoc(doc(db, 'pricingRecords', productId), {
      productId,
      purchasePrice: Math.max(1, Number(updates.purchasePrice ?? pricing.purchasePrice)),
      minMarginPct: Math.min(90, Math.max(0, Number(updates.minMarginPct ?? pricing.minMarginPct))),
      competitorPrice: Math.max(0, Number(updates.competitorPrice ?? pricing.competitorPrice)),
      competitorSource: String(updates.competitorSource ?? pricing.competitorSource).slice(0, 100),
      isCompetitorDemo: Boolean(updates.isCompetitorDemo ?? pricing.isCompetitorDemo),
      supplierName: String(updates.supplierName ?? pricing.supplierName).slice(0, 100),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `pricingRecords/${productId}`);
  }
}

export async function deleteProductWithPricing(productId: string): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'products', productId));
    batch.delete(doc(db, 'pricingRecords', productId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `products/${productId}`);
  }
}

export async function importProductsFromCsv(rows: ParsedCsvProductRow[]): Promise<number> {
  let imported = 0;
  const chunkSize = 20;

  try {
    for (let i = 0; i < rows.length; i += chunkSize) {
      const slice = rows.slice(i, i + chunkSize);
      const batch = writeBatch(db);

      for (const row of slice) {
        const productId = sanitizeId(`prod_csv_${row.sku.toLowerCase()}_${Date.now().toString(36)}_${i}`);
        batch.set(doc(db, 'products', productId), {
          sku: row.sku.slice(0, 40),
          name: row.name.slice(0, 120),
          category: row.category.slice(0, 60),
          description: row.description.slice(0, 500),
          unit: row.unit.slice(0, 40),
          sellingPrice: row.sellingPrice,
          mrp: Math.max(row.sellingPrice, row.mrp),
          stock: Math.floor(row.stock),
          lowStockThreshold: Math.floor(row.lowStockThreshold),
          imageUrl: '',
          isNewArrival: true,
          isActive: true,
          viewsCount: 0,
          soldCount: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        batch.set(doc(db, 'pricingRecords', productId), {
          productId,
          purchasePrice: row.purchasePrice,
          minMarginPct: row.minMarginPct,
          competitorPrice: row.competitorPrice,
          competitorSource: row.competitorSource.slice(0, 100),
          isCompetitorDemo: true,
          supplierName: row.supplierName.slice(0, 100),
          updatedAt: serverTimestamp(),
        });
        imported++;
      }

      await batch.commit();
    }
    return imported;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'products/csvImport');
  }
}

export interface OfferUpsertPayload {
  title: string;
  description: string;
  offerType: Offer['offerType'];
  discountValue: number;
  minOrderAmount: number;
  code: string;
  isActive: boolean;
  validUntil: string;
}

export async function saveOffer(payload: OfferUpsertPayload, existingOffer?: Offer | null): Promise<void> {
  const cleanCode = payload.code
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 30);
  const offerId = existingOffer ? existingOffer.id : sanitizeId(`offer_${cleanCode.toLowerCase()}_${Date.now().toString(36)}`);

  try {
    await setDoc(doc(db, 'offers', offerId), {
      title: payload.title.trim().slice(0, 120),
      description: payload.description.trim().slice(0, 300),
      offerType: payload.offerType,
      discountValue: Math.max(1, Number(payload.discountValue)),
      minOrderAmount: Math.max(0, Number(payload.minOrderAmount) || 0),
      code: cleanCode.length >= 2 ? cleanCode : `OFFER${Date.now().toString().slice(-3)}`,
      isActive: Boolean(payload.isActive),
      validUntil: payload.validUntil.trim().slice(0, 30) || '2026-12-31',
      createdAt: existingOffer?.createdAt ?? serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, existingOffer ? OperationType.UPDATE : OperationType.CREATE, `offers/${offerId}`);
  }
}

export async function deleteOffer(offerId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'offers', offerId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `offers/${offerId}`);
  }
}

export interface PlaceOrderInput {
  customerUid: string;
  customerName: string;
  customerPhone: string;
  fulfillmentType: FulfillmentType;
  deliveryAddress: string;
  paymentMethod: PaymentMethod;
  cartItems: CartItem[];
  appliedOffer: Offer | null;
}

export async function placeCustomerOrder(input: PlaceOrderInput): Promise<{ orderId: string; orderNumber: string; totalAmount: number; discountAmount: number }> {
  const orderId = sanitizeId(`ord_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`);
  const orderNumber = `VN-${Math.floor(1000 + Math.random() * 9000)}`;

  const items = input.cartItems.slice(0, 30).map((ci) => ({
    productId: ci.product.id,
    name: ci.product.name.slice(0, 120),
    unit: ci.product.unit.slice(0, 40),
    quantity: Math.max(1, Math.min(50, ci.quantity)),
    unitPrice: ci.product.sellingPrice,
    lineTotal: Math.round(ci.product.sellingPrice * ci.quantity * 100) / 100,
  }));

  const subtotal = Math.round(items.reduce((sum, it) => sum + it.lineTotal, 0) * 100) / 100;
  let discountAmount = 0;
  let offerCode = '';

  if (input.appliedOffer && subtotal >= input.appliedOffer.minOrderAmount) {
    offerCode = input.appliedOffer.code.slice(0, 30);
    if (input.appliedOffer.offerType === 'percentage') {
      discountAmount = Math.round(((subtotal * input.appliedOffer.discountValue) / 100) * 100) / 100;
    } else {
      discountAmount = Math.min(subtotal, input.appliedOffer.discountValue);
    }
  }
  discountAmount = Math.min(subtotal, Math.max(0, discountAmount));
  const totalAmount = Math.max(0, Math.round((subtotal - discountAmount) * 100) / 100);
  const paymentStatus: PaymentStatus = input.paymentMethod === 'simulated_upi' ? 'simulated_paid' : 'pending';

  try {
    const batch = writeBatch(db);

    batch.set(doc(db, 'orders', orderId), {
      orderNumber,
      customerUid: input.customerUid,
      customerName: input.customerName.trim().slice(0, 100),
      customerPhone: input.customerPhone.trim().slice(0, 25),
      fulfillmentType: input.fulfillmentType,
      deliveryAddress:
        input.fulfillmentType === 'pickup'
          ? 'Store Pickup — Apna Bazaar Counter'
          : input.deliveryAddress.trim().slice(0, 300),
      paymentMethod: input.paymentMethod,
      paymentStatus,
      status: 'new',
      items,
      subtotal,
      discountAmount,
      offerCode,
      totalAmount,
      isDemoOrder: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // Synchronize product stock and confirmed soldCount atomically
    for (const ci of input.cartItems.slice(0, 30)) {
      const qty = Math.max(1, Math.min(50, ci.quantity));
      if (ci.product.stock >= qty) {
        batch.update(doc(db, 'products', ci.product.id), {
          stock: ci.product.stock - qty,
          soldCount: ci.product.soldCount + qty,
          updatedAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
    return { orderId, orderNumber, totalAmount, discountAmount };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `orders/${orderId}`);
  }
}

export async function updateOrderStatusAdmin(
  order: Order,
  nextStatus: OrderStatus,
  nextPaymentStatus?: PaymentStatus
): Promise<void> {
  try {
    await updateDoc(doc(db, 'orders', order.id), {
      status: nextStatus,
      paymentStatus: nextPaymentStatus ?? order.paymentStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${order.id}`);
  }
}

export async function cancelOwnOrder(orderId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
  }
}

export async function logProductView(product: Product, uid: string): Promise<void> {
  const eventId = sanitizeId(`evt_view_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`);
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'products', product.id), {
      viewsCount: product.viewsCount + 1,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'demandEvents', eventId), {
      eventType: 'view',
      queryText: '',
      productId: product.id,
      productName: product.name.slice(0, 120),
      actorUid: uid,
      isDemoEvent: false,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch {
    // Non-blocking customer telemetry: never interrupt browsing
  }
}

export async function logSearchQuery(queryText: string, uid: string): Promise<void> {
  const clean = queryText.trim().slice(0, 100);
  if (clean.length < 2) return;
  const eventId = sanitizeId(`evt_search_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`);
  try {
    await setDoc(doc(db, 'demandEvents', eventId), {
      eventType: 'search',
      queryText: clean,
      productId: '',
      productName: '',
      actorUid: uid,
      isDemoEvent: false,
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking search telemetry
  }
}

export async function saveShopProfile(profile: Omit<ShopProfile, 'updatedAt'>): Promise<void> {
  try {
    await setDoc(doc(db, 'shopProfile', 'main'), {
      shopName: profile.shopName.trim().slice(0, 100),
      ownerName: profile.ownerName.trim().slice(0, 80),
      address: profile.address.trim().slice(0, 240),
      phone: profile.phone.trim().slice(0, 30),
      openingHours: profile.openingHours.trim().slice(0, 120),
      deliveryNote: profile.deliveryNote.trim().slice(0, 160),
      defaultMinMarginPct: Math.min(80, Math.max(1, Number(profile.defaultMinMarginPct) || 15)),
      freeDeliveryMinOrder: Math.max(0, Number(profile.freeDeliveryMinOrder) || 0),
      demoSeeded: Boolean(profile.demoSeeded),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'shopProfile/main');
  }
}
