import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  BookmarkPlus,
  CheckCircle2,
  Clock,
  CreditCard,
  LogOut,
  MapPin,
  Minus,
  Phone,
  PlayCircle,
  Plus,
  Scale,
  Search,
  ShoppingBag,
  Sparkles,
  Store,
  Tag,
  Truck,
  UserCheck,
  X,
} from 'lucide-react';
import { CustomerShopComparePanel } from './CustomerShopComparePanel';
import { MonthlyRationPanel } from './MonthlyRationPanel';
import { HERO_BANNER_IMAGE } from '../../lib/demoSeed';
import { formatINR } from '../../lib/pricingEngine';
import type { PlaceOrderInput } from '../../lib/storeService';
import type { ActiveActor } from '../../lib/useVyapaarStore';
import type {
  CartItem,
  FulfillmentType,
  Offer,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  ShopProfile,
} from '../../types';
import { CelebrationPopup, type CustomerThankYouPopupData } from '../CelebrationPopup';
import { ProductVisual } from '../ProductVisual';

interface DigitalDukaanViewProps {
  shopProfile: ShopProfile;
  products: Product[];
  offers: Offer[];
  customerOrders: Order[];
  activeActor: ActiveActor | null;
  pendingAutoAddProduct: Product | null;
  onConsumeAutoAddProduct: () => void;
  pendingAutoAddBatch: { product: Product; quantity: number }[] | null;
  onConsumeAutoAddBatch: () => void;
  onRequireCustomerLoginForCart: (product: Product) => void;
  onRequireCustomerLoginForBatch: (entries: { product: Product; quantity: number }[], sourceLabel: string) => void;
  onOpenCustomerLogin: () => void;
  onLogout: () => Promise<void>;
  onGoHome: () => void;
  onStartDemoTour: () => void;
  onPlaceOrder: (
    input: PlaceOrderInput
  ) => Promise<{ orderId: string; orderNumber: string; totalAmount: number; discountAmount: number }>;
  onCancelOrder: (orderId: string) => Promise<void>;
  onTrackView: (product: Product) => Promise<void>;
  onTrackSearch: (queryText: string) => Promise<void>;
  onNotify: (message: string, tone?: 'success' | 'error') => void;
}

const CUSTOMER_STATUS_LABELS: Record<OrderStatus, string> = {
  new: 'Order Received',
  confirmed: 'Dukaan ne Confirm Kiya',
  packing: 'Samaan Pack Ho Raha Hai',
  ready: 'Pickup / Delivery Ready',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

const PROGRESS_STEPS: { key: OrderStatus; label: string }[] = [
  { key: 'new', label: 'Received' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'packing', label: 'Packing' },
  { key: 'ready', label: 'Ready' },
  { key: 'delivered', label: 'Delivered' },
];

export function DigitalDukaanView({
  shopProfile,
  products,
  offers,
  customerOrders,
  activeActor,
  pendingAutoAddProduct,
  onConsumeAutoAddProduct,
  pendingAutoAddBatch,
  onConsumeAutoAddBatch,
  onRequireCustomerLoginForCart,
  onRequireCustomerLoginForBatch,
  onOpenCustomerLogin,
  onLogout,
  onGoHome,
  onStartDemoTour,
  onPlaceOrder,
  onCancelOrder,
  onTrackView,
  onTrackSearch,
  onNotify,
}: DigitalDukaanViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Sabhi');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedOfferId, setSelectedOfferId] = useState<string>('');
  const [showOrdersPanel, setShowOrdersPanel] = useState(false);
  const [compareProductId, setCompareProductId] = useState<string>('');
  const [rationSaveTrigger, setRationSaveTrigger] = useState<{
    id: number;
    items: { productId: string; quantity: number }[];
    label: string;
  } | null>(null);

  const isCustomerLoggedIn = Boolean(activeActor?.role === 'customer');

  // Checkout form state — auto-filled when customer logs in
  const [customerName, setCustomerName] = useState(isCustomerLoggedIn ? activeActor?.name || '' : '');
  const [customerPhone, setCustomerPhone] = useState(isCustomerLoggedIn ? activeActor?.phone || '' : '');
  const [fulfillmentType, setFulfillmentType] = useState<FulfillmentType>('delivery');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash_on_delivery');
  const [placingOrder, setPlacingOrder] = useState(false);
  const [confirmedReceipt, setConfirmedReceipt] = useState<{
    orderNumber: string;
    totalAmount: number;
    discountAmount: number;
    fulfillmentType: FulfillmentType;
    paymentMethod: PaymentMethod;
    orderedItems: { productId: string; quantity: number }[];
  } | null>(null);
  const [thankYouPopup, setThankYouPopup] = useState<{
    data: CustomerThankYouPopupData;
    orderedItems: { productId: string; quantity: number }[];
  } | null>(null);

  const lastLoggedSearch = useRef<string>('');

  useEffect(() => {
    if (isCustomerLoggedIn && activeActor) {
      if (activeActor.name) setCustomerName(activeActor.name);
      if (activeActor.phone) setCustomerPhone(activeActor.phone);
    }
  }, [isCustomerLoggedIn, activeActor]);

  const activeProducts = useMemo(() => products.filter((p) => p.isActive), [products]);
  const activeOffers = useMemo(() => offers.filter((o) => o.isActive), [offers]);

  // Only show Bestsellers tab when supported by confirmed sales data
  const hasBestsellers = useMemo(
    () => activeProducts.some((p) => p.soldCount >= 5),
    [activeProducts]
  );

  const categories = useMemo(() => {
    const set = new Set<string>();
    activeProducts.forEach((p) => set.add(p.category));
    const list = ['Sabhi', 'Naye Arrivals'];
    if (hasBestsellers) list.push('Bestsellers');
    return [...list, ...Array.from(set)];
  }, [activeProducts, hasBestsellers]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = activeProducts;

    if (selectedCategory === 'Naye Arrivals') {
      list = list.filter((p) => p.isNewArrival);
    } else if (selectedCategory === 'Bestsellers') {
      list = [...list].filter((p) => p.soldCount > 0).sort((a, b) => b.soldCount - a.soldCount);
    } else if (selectedCategory !== 'Sabhi') {
      list = list.filter((p) => p.category === selectedCategory);
    }

    if (q) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
      );
    }
    return list;
  }, [activeProducts, selectedCategory, searchQuery]);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal =
    Math.round(cart.reduce((sum, item) => sum + item.product.sellingPrice * item.quantity, 0) * 100) /
    100;

  const appliedOffer = useMemo(() => {
    const found = activeOffers.find((o) => o.id === selectedOfferId) || null;
    if (!found) return null;
    return cartSubtotal >= found.minOrderAmount ? found : null;
  }, [activeOffers, selectedOfferId, cartSubtotal]);

  const discountAmount = useMemo(() => {
    if (!appliedOffer) return 0;
    if (appliedOffer.offerType === 'percentage') {
      return Math.round(((cartSubtotal * appliedOffer.discountValue) / 100) * 100) / 100;
    }
    return Math.min(cartSubtotal, appliedOffer.discountValue);
  }, [appliedOffer, cartSubtotal]);

  const finalTotal = Math.max(0, Math.round((cartSubtotal - discountAmount) * 100) / 100);

  function addItemDirectlyToCart(product: Product) {
    if (product.stock <= 0) {
      onNotify('Yeh item abhi out of stock hai.', 'error');
      return;
    }
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) {
          onNotify(`Sirf ${product.stock} ${product.unit} stock mein uplabdh hai.`, 'error');
          return prev;
        }
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
    onNotify(`${product.name} aapke cart mein add ho gaya!`, 'success');
  }

  function addMultipleItemsDirectlyToCart(
    entries: { product: Product; quantity: number }[],
    sourceLabel: string
  ) {
    const validEntries = entries.filter((e) => e.product.stock > 0 && e.quantity > 0);
    if (validEntries.length === 0) {
      onNotify('Selected items abhi out of stock hain.', 'error');
      return;
    }
    setCart((prev) => {
      const next = [...prev];
      validEntries.forEach(({ product, quantity }) => {
        const idx = next.findIndex((i) => i.product.id === product.id);
        if (idx >= 0) {
          const mergedQty = Math.min(product.stock, next[idx].quantity + quantity);
          next[idx] = { ...next[idx], quantity: mergedQty };
        } else {
          next.push({ product, quantity: Math.min(product.stock, quantity) });
        }
      });
      return next;
    });
    setConfirmedReceipt(null);
    setCartOpen(true);
    onNotify(`${sourceLabel} ke ${validEntries.length} items aapke Cart mein add ho gaye!`, 'success');
  }

  // Auto-add the pending item the instant the Customer completes login!
  useEffect(() => {
    if (isCustomerLoggedIn && pendingAutoAddProduct) {
      addItemDirectlyToCart(pendingAutoAddProduct);
      onConsumeAutoAddProduct();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCustomerLoggedIn, pendingAutoAddProduct]);

  // Auto-add pending Mahine ka Ration batch the instant the Customer completes login!
  useEffect(() => {
    if (isCustomerLoggedIn && pendingAutoAddBatch && pendingAutoAddBatch.length > 0) {
      addMultipleItemsDirectlyToCart(pendingAutoAddBatch, 'Mahine ka Ration');
      onConsumeAutoAddBatch();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCustomerLoggedIn, pendingAutoAddBatch]);

  function handleAddToCartClick(product: Product) {
    if (product.stock <= 0) {
      onNotify('Yeh item abhi out of stock hai.', 'error');
      return;
    }
    // Customer login is ONLY required when adding to cart!
    if (!isCustomerLoggedIn) {
      onRequireCustomerLoginForCart(product);
      return;
    }
    addItemDirectlyToCart(product);
  }

  function handleAddMultipleToCartClick(
    entries: { product: Product; quantity: number }[],
    sourceLabel: string
  ) {
    const validEntries = entries.filter((e) => e.product.stock > 0 && e.quantity > 0);
    if (validEntries.length === 0) {
      onNotify('Selected items abhi out of stock hain.', 'error');
      return;
    }
    if (!isCustomerLoggedIn) {
      onRequireCustomerLoginForBatch(validEntries, sourceLabel);
      return;
    }
    addMultipleItemsDirectlyToCart(validEntries, sourceLabel);
  }

  function updateCartQty(productId: string, delta: number) {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product.id !== productId) return item;
          const nextQty = item.quantity + delta;
          if (nextQty <= 0) return null;
          if (nextQty > item.product.stock) {
            onNotify(`Maximum ${item.product.stock} units hi stock mein hain.`, 'error');
            return item;
          }
          return { ...item, quantity: nextQty };
        })
        .filter((x): x is CartItem => x !== null)
    );
  }

  function getCartQty(productId: string): number {
    return cart.find((i) => i.product.id === productId)?.quantity || 0;
  }

  function handleOpenProduct(product: Product) {
    setSelectedProduct(product);
    void onTrackView(product);
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = searchQuery.trim();
    if (cleaned.length >= 2 && cleaned.toLowerCase() !== lastLoggedSearch.current) {
      lastLoggedSearch.current = cleaned.toLowerCase();
      void onTrackSearch(cleaned);
    }
    document.getElementById('dukaan-products')?.scrollIntoView({ behavior: 'smooth' });
  }

  async function handleCheckoutSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (cart.length === 0) return;

    const name = (customerName || (isCustomerLoggedIn ? activeActor?.name : '') || '').trim();
    if (name.length < 2) {
      onNotify('Kripya apna naam darj karein.', 'error');
      return;
    }
    if (customerPhone.trim().length < 6) {
      onNotify('Kripya apna valid mobile number darj karein.', 'error');
      return;
    }
    if (fulfillmentType === 'delivery' && deliveryAddress.trim().length < 5) {
      onNotify('Home delivery ke liye poora pata likhein.', 'error');
      return;
    }

    setPlacingOrder(true);
    try {
      const receipt = await onPlaceOrder({
        customerUid: activeActor?.uid || `guest_${customerPhone.replace(/\D/g, '').slice(-6) || '001'}`,
        customerName: name,
        customerPhone: customerPhone.trim(),
        fulfillmentType,
        deliveryAddress,
        paymentMethod,
        cartItems: cart,
        appliedOffer,
      });

      const orderedItemsSnapshot = cart.map((c) => ({ productId: c.product.id, quantity: c.quantity }));
      const totalItemCount = cart.reduce((sum, c) => sum + c.quantity, 0);

      setConfirmedReceipt({
        orderNumber: receipt.orderNumber,
        totalAmount: receipt.totalAmount,
        discountAmount: receipt.discountAmount,
        fulfillmentType,
        paymentMethod,
        orderedItems: orderedItemsSnapshot,
      });
      setThankYouPopup({
        data: {
          variant: 'customer_thankyou',
          customerName: name,
          shopName: shopProfile.shopName,
          orderNumber: receipt.orderNumber,
          totalAmount: receipt.totalAmount,
          discountAmount: receipt.discountAmount,
          fulfillmentType,
          paymentMethod,
          itemCount: totalItemCount,
        },
        orderedItems: orderedItemsSnapshot,
      });
      setCart([]);
      setSelectedOfferId('');
      setCartOpen(false);
      onNotify(`Dhanyavaad ${name} ji! Aapka Order ${receipt.orderNumber} confirm ho gaya!`, 'success');
    } catch {
      onNotify('Order place karne mein dikkat aayi. Kripya dobara try karein.', 'error');
    } finally {
      setPlacingOrder(false);
    }
  }

  async function handleCancelOrder(orderId: string) {
    try {
      await onCancelOrder(orderId);
      onNotify('Order cancel kar diya gaya.', 'success');
    } catch {
      onNotify('Order cancel nahi ho paya.', 'error');
    }
  }

  return (
    <div className="min-h-screen bg-[#FFFDF8] text-slate-900 flex flex-col">
      {/* Bright Indian Festive Accent Top Ribbon */}
      <div className="h-1.5 w-full bg-gradient-to-r from-[#EA580C] via-[#F59E0B] to-[#0F766E]" />

      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-orange-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Unmistakable VyapaarNiti AI Brand Wordmark */}
          <button
            type="button"
            onClick={onGoHome}
            className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="text-[#EA580C]">Vyapaar</span>
            <span className="text-[#0F766E]">Niti</span> AI
          </button>

          {/* Zone 2: 5 Clean Single-Line Customer Nav Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-700">
            <a href="#dukaan-products" className="hover:text-[#EA580C] transition-colors whitespace-nowrap shrink-0">
              Products
            </a>
            <a href="#dukaan-ration" className="hover:text-[#EA580C] transition-colors whitespace-nowrap shrink-0">
              Mahine ka Ration
            </a>
            <a href="#dukaan-compare" className="hover:text-[#0F766E] transition-colors whitespace-nowrap shrink-0">
              Shops &amp; Distance
            </a>
            <a href="#dukaan-offers" className="hover:text-[#EA580C] transition-colors whitespace-nowrap shrink-0">
              Special Offers
            </a>
            <button
              type="button"
              onClick={() => setShowOrdersPanel(true)}
              className="hover:text-[#EA580C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Mera Order
            </button>
          </nav>

          {/* Zone 3: 1 Primary CTA Action */}
          <div className="flex items-center shrink-0">
            <motion.button
              key={cartCount}
              initial={{ scale: 0.94 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.16 }}
              type="button"
              onClick={() => {
                setConfirmedReceipt(null);
                setCartOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-bold text-white bg-gradient-to-r from-[#EA580C] to-[#F59E0B] hover:from-[#DC4E07] hover:to-[#D97706] rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            >
              <ShoppingBag className="w-4 h-4" />
              Cart ({cartCount})
            </motion.button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main id="dukaan-top" className="flex-1 pb-24">
        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-7 pb-10">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white border-2 border-orange-200/80 rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch shadow-sm"
          >
            <div className="lg:col-span-6 p-7 sm:p-10 lg:p-11 flex flex-col justify-center bg-gradient-to-br from-orange-50/70 via-white to-amber-50/50">
              <p className="text-xs font-bold text-[#EA580C]">
                {shopProfile.shopName} · Customer Digital Dukaan
              </p>
              <h1 className="mt-2.5 text-3xl sm:text-4xl lg:text-[2.55rem] font-extrabold tracking-tight text-slate-900 leading-[1.12]">
                Namaste! Taaza Rashan aur Shuddh Masale Ghar Baithe Mangwayein.
              </h1>
              <p className="mt-3.5 text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
                Sabhi products bina login dekhein — pasand aane par Cart mein add karte samay 10 second mein login karein. {shopProfile.deliveryNote}.
              </p>

              {/* Inline Search Form */}
              <form onSubmit={handleSearchSubmit} className="mt-6 flex flex-col sm:flex-row gap-2.5 max-w-lg">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-orange-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Chawal, sarson tel, chai, ghee ya atta khojein..."
                    className="w-full pl-10 pr-4 py-3 text-sm border border-orange-200 rounded-xl bg-white focus:border-[#EA580C] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="px-6 py-3 text-sm font-bold text-white bg-gradient-to-r from-[#0F766E] to-[#0D9488] hover:from-[#0D655E] hover:to-[#0F766E] rounded-xl transition-all whitespace-nowrap cursor-pointer"
                >
                  Khojein
                </button>
              </form>

              {/* Quick Search Shortcuts */}
              <div className="mt-3.5 flex flex-wrap items-center gap-2 text-xs">
                <span className="text-slate-500 font-medium">Jaldi khojein:</span>
                {['Basmati', 'Mustard Oil', 'Ghee', 'Chai', 'Atta', 'Makhana'].map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => {
                      setSearchQuery(term);
                      void onTrackSearch(term);
                      document.getElementById('dukaan-products')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="px-2.5 py-1 rounded-lg bg-orange-100/80 text-orange-950 hover:bg-orange-200 font-semibold transition-colors cursor-pointer"
                  >
                    {term}
                  </button>
                ))}
              </div>

              {/* Clean Customer Account & Role-Switch Bar (Zero Shopkeeper Clutter) */}
              <div className="mt-6 pt-5 border-t border-orange-100 flex flex-wrap items-center gap-x-5 gap-y-2.5 text-xs">
                <button
                  type="button"
                  onClick={onGoHome}
                  className="inline-flex items-center gap-1.5 font-bold text-slate-700 hover:text-[#EA580C] cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  VyapaarNiti Home / Role Badlein
                </button>
                <span aria-hidden="true" className="text-orange-200">·</span>
                {isCustomerLoggedIn && activeActor ? (
                  <span className="inline-flex items-center gap-2 font-bold text-[#0F766E]">
                    <UserCheck className="w-3.5 h-3.5" />
                    Namaste, {activeActor.name}
                    <button
                      type="button"
                      onClick={onLogout}
                      className="inline-flex items-center gap-1 text-slate-500 hover:text-rose-600 font-medium ml-1 cursor-pointer"
                    >
                      <LogOut className="w-3 h-3" /> Logout
                    </button>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={onOpenCustomerLogin}
                    className="inline-flex items-center gap-1.5 font-bold text-[#EA580C] hover:underline cursor-pointer"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    Customer Login (Optional until Cart)
                  </button>
                )}
                <span aria-hidden="true" className="text-orange-200">·</span>
                <button
                  type="button"
                  onClick={() => setShowOrdersPanel(true)}
                  className="font-bold text-slate-700 hover:text-[#0F766E] hover:underline cursor-pointer"
                >
                  Mere Orders ({customerOrders.length})
                </button>
                <span aria-hidden="true" className="text-orange-200">·</span>
                <button
                  type="button"
                  onClick={onStartDemoTour}
                  className="inline-flex items-center gap-1 font-bold text-[#0F766E] hover:underline cursor-pointer"
                >
                  <PlayCircle className="w-3.5 h-3.5" />
                  Live Demo Tour
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 relative min-h-[260px] lg:min-h-[430px] bg-orange-50">
              <img
                src={HERO_BANNER_IMAGE}
                alt={`${shopProfile.shopName} vibrant local neighborhood store`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </motion.div>
        </section>

        {/* Section 2: Aaj ke Special Offers */}
        {activeOffers.length > 0 && (
          <section id="dukaan-offers" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-10">
            <div className="flex items-end justify-between gap-4 mb-4">
              <div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 inline-flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-[#EA580C]" />
                  Aaj ke Special Offers &amp; Bachat Deals
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                  Kisi bhi offer par 1 click karein — checkout mein seedha bachat apply ho jayegi.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {activeOffers.map((offer, idx) => {
                const isSelected = selectedOfferId === offer.id;
                return (
                  <motion.div
                    key={offer.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, delay: idx * 0.04 }}
                    whileHover={{ y: -3 }}
                    className={`rounded-2xl p-5 flex flex-col justify-between gap-4 border-2 transition-all ${
                      isSelected
                        ? 'bg-gradient-to-br from-teal-50 to-emerald-50 border-[#0F766E] shadow-sm'
                        : 'bg-gradient-to-br from-orange-50/70 via-white to-amber-50/70 border-orange-200/80 hover:border-[#EA580C]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono font-extrabold text-[#EA580C] inline-flex items-center gap-1">
                          <Tag className="w-3.5 h-3.5" /> {offer.code}
                        </span>
                        <span className="text-teal-900 font-mono font-bold">
                          Min {formatINR(offer.minOrderAmount)}
                        </span>
                      </div>
                      <h3 className="mt-2 text-base font-bold text-slate-900">{offer.title}</h3>
                      <p className="mt-1 text-xs text-slate-600 leading-relaxed">{offer.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedOfferId(offer.id);
                        onNotify(`Offer ${offer.code} select ho gaya — Cart mein bill check karein!`, 'success');
                      }}
                      className={`w-full py-2.5 text-xs font-bold rounded-xl transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#0F766E] text-white'
                          : 'bg-gradient-to-r from-[#EA580C] to-[#F59E0B] text-white hover:from-[#DC4E07] hover:to-[#D97706]'
                      }`}
                    >
                      {isSelected ? 'Checkout ke Liye Selected ✓' : 'Offer Select Karein'}
                    </button>
                  </motion.div>
                );
              })}
            </div>
          </section>
        )}

        {/* Section 2.5: Mahine ka Ration — Monthly Kirana Repeat Column */}
        <MonthlyRationPanel
          shopProfile={shopProfile}
          products={activeProducts}
          cart={cart}
          customerOrders={customerOrders}
          externalSaveTrigger={rationSaveTrigger}
          onAddMultipleToCart={handleAddMultipleToCartClick}
          onNotify={onNotify}
        />

        {/* Section 3: Product Catalog — Apne Products Choose Karein */}
        <section id="dukaan-products" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-5">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                Apne Products Choose Karein
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                Har item ka taaza rate aur live stock yahan dikh raha hai — bina login dekhein, aur Cart mein dalne par login karein.
              </p>
            </div>
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-xs font-bold text-[#EA580C] hover:underline self-start md:self-auto cursor-pointer"
              >
                &ldquo;{searchQuery}&rdquo; Search Clear Karein
              </button>
            )}
          </div>

          {/* Interactive Category Filter Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-6">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 text-xs font-bold rounded-xl border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-gradient-to-r from-[#EA580C] to-[#F59E0B] text-white border-transparent shadow-xs'
                    : 'bg-white text-slate-700 border-orange-200 hover:border-[#EA580C] hover:text-[#EA580C]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {filteredProducts.length === 0 ? (
            <div className="bg-white border border-orange-200 rounded-2xl p-12 text-center">
              <p className="text-base font-bold text-slate-900">
                Is search ya category mein koi product nahi mila
              </p>
              <p className="text-sm text-slate-600 mt-1">
                Koi aur category dekhein ya search clear karke saare products dekhein.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('Sabhi');
                }}
                className="mt-4 px-5 py-2.5 text-sm font-bold text-white bg-[#EA580C] rounded-xl hover:bg-[#DC4E07] cursor-pointer"
              >
                Sabhi Products Dekhein
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProducts.map((product, idx) => {
                const qtyInCart = getCartQty(product.id);
                const savings = product.mrp > product.sellingPrice ? product.mrp - product.sellingPrice : 0;

                return (
                  <motion.article
                    key={product.id}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, delay: Math.min(idx * 0.03, 0.18) }}
                    whileHover={{ y: -4 }}
                    className="bg-white border border-orange-200/80 rounded-2xl overflow-hidden flex flex-col hover:border-[#EA580C] hover:shadow-lg transition-all"
                  >
                    <button
                      type="button"
                      onClick={() => handleOpenProduct(product)}
                      className="block w-full text-left cursor-pointer group overflow-hidden"
                    >
                      <ProductVisual
                        imageUrl={product.imageUrl}
                        name={product.name}
                        category={product.category}
                        unit={product.unit}
                        className="aspect-[4/3] w-full group-hover:scale-[1.04] transition-transform duration-200"
                      />
                    </button>

                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                          <span className="truncate font-medium">
                            {product.category} · {product.unit}
                          </span>
                          <span
                            className={`shrink-0 font-bold ${
                              product.stock === 0
                                ? 'text-rose-600'
                                : product.stock <= product.lowStockThreshold
                                ? 'text-[#EA580C]'
                                : 'text-[#0F766E]'
                            }`}
                          >
                            {product.stock === 0
                              ? 'Out of Stock'
                              : product.stock <= product.lowStockThreshold
                              ? `Sirf ${product.stock} bache`
                              : product.isNewArrival
                              ? 'Naya Arrival'
                              : 'In Stock'}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleOpenProduct(product)}
                          className="mt-1.5 text-left text-base font-bold text-slate-900 hover:text-[#EA580C] transition-colors line-clamp-1 cursor-pointer"
                        >
                          {product.name}
                        </button>
                        <p className="mt-1 text-xs text-slate-600 line-clamp-2 leading-relaxed">
                          {product.description}
                        </p>
                      </div>

                      <div className="pt-3.5 border-t border-orange-100 space-y-2.5">
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <div className="flex items-baseline gap-2">
                              <span className="text-xl font-extrabold font-mono tabular-nums text-slate-900">
                                {formatINR(product.sellingPrice)}
                              </span>
                              {savings > 0 && (
                                <span className="text-xs font-mono tabular-nums text-slate-400 line-through">
                                  {formatINR(product.mrp)}
                                </span>
                              )}
                            </div>
                            {savings > 0 && (
                              <p className="text-[11px] font-bold text-[#0F766E]">
                                Seedhi Bachat {formatINR(savings)}
                              </p>
                            )}
                          </div>

                          {qtyInCart > 0 ? (
                            <div className="inline-flex items-center bg-orange-50 border border-[#EA580C] rounded-xl overflow-hidden">
                              <button
                                type="button"
                                onClick={() => updateCartQty(product.id, -1)}
                                aria-label="Quantity kam karein"
                                className="px-2.5 py-2 text-[#EA580C] hover:bg-orange-100 cursor-pointer"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="px-3 py-1.5 text-sm font-mono font-bold text-slate-900 tabular-nums">
                                {qtyInCart}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateCartQty(product.id, 1)}
                                aria-label="Quantity badhayein"
                                className="px-2.5 py-2 text-[#EA580C] hover:bg-orange-100 cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={product.stock === 0}
                              onClick={() => handleAddToCartClick(product)}
                              className="px-4 py-2.5 text-xs font-bold text-white bg-gradient-to-r from-[#0F766E] to-[#0D9488] hover:from-[#0D655E] hover:to-[#0F766E] rounded-xl disabled:from-slate-300 disabled:to-slate-300 disabled:text-slate-600 transition-all whitespace-nowrap cursor-pointer"
                            >
                              {product.stock === 0 ? 'Out of Stock' : 'Cart Mein Add Karein'}
                            </button>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setCompareProductId(product.id);
                            document.getElementById('dukaan-compare')?.scrollIntoView({ behavior: 'smooth' });
                          }}
                          className="w-full py-1.5 px-2.5 text-[11px] font-bold text-[#0F766E] bg-teal-50/80 hover:bg-teal-100 rounded-lg inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Scale className="w-3.5 h-3.5" />
                          Dusri Shops &amp; Distance Compare Karein
                        </button>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}
        </section>

        {/* Section 4: Customer Nearby Shops, Distance & Bachat Compare */}
        <CustomerShopComparePanel
          shopProfile={shopProfile}
          products={activeProducts}
          cart={cart}
          selectedProductId={compareProductId}
          onSelectProductId={setCompareProductId}
          onAddToCart={handleAddToCartClick}
        />
      </main>

      {/* Compact Floating Cart Bar when items are in Cart */}
      <AnimatePresence>
        {cartCount > 0 && !cartOpen && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-2rem)] max-w-xl"
          >
            <button
              type="button"
              onClick={() => {
                setConfirmedReceipt(null);
                setCartOpen(true);
              }}
              className="w-full px-5 py-3.5 rounded-2xl bg-gradient-to-r from-[#0F172A] via-[#134E4A] to-[#0F172A] text-white shadow-2xl flex items-center justify-between gap-4 hover:opacity-95 transition-opacity cursor-pointer"
            >
              <div className="flex items-center gap-3 text-left">
                <div className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 font-mono font-extrabold text-sm flex items-center justify-center shrink-0">
                  {cartCount}
                </div>
                <div>
                  <p className="text-xs text-teal-100">
                    {cartCount} {cartCount === 1 ? 'item' : 'items'} aapke cart mein
                  </p>
                  <p className="text-base font-extrabold font-mono tabular-nums text-white">
                    {formatINR(finalTotal)}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-amber-300 whitespace-nowrap">
                Cart &amp; Order Kholo
                <ArrowRight className="w-4 h-4" />
              </span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Shop Info & Clean Footer */}
      <footer id="dukaan-info" className="bg-white border-t border-orange-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <p className="font-display text-lg font-extrabold text-slate-900">
              <span className="text-[#EA580C]">Vyapaar</span>
              <span className="text-[#0F766E]">Niti</span> AI · {shopProfile.shopName}
            </p>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Shopkeeper: {shopProfile.ownerName}. Shuddh rashan, sahi daam aur bharosemand local delivery.
            </p>
            <button
              type="button"
              onClick={onGoHome}
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#EA580C] hover:underline cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              VyapaarNiti Home par Wapas Jayein
            </button>
          </div>

          <div className="space-y-2.5 text-sm text-slate-600">
            <p className="font-bold text-slate-900">Dukaan Ka Pata &amp; Contact</p>
            <p className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" />
              <span>{shopProfile.address}</span>
            </p>
            <p className="flex items-center gap-2 font-mono">
              <Phone className="w-4 h-4 text-[#0F766E] shrink-0" />
              <span>{shopProfile.phone}</span>
            </p>
          </div>

          <div className="space-y-2.5 text-sm text-slate-600">
            <p className="font-bold text-slate-900">Opening Hours &amp; Delivery</p>
            <p className="flex items-start gap-2">
              <Clock className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" />
              <span>{shopProfile.openingHours}</span>
            </p>
            <p className="text-xs text-slate-500">{shopProfile.deliveryNote}</p>
          </div>
        </div>
        <div className="border-t border-orange-100 py-4 text-center text-xs text-slate-500">
          Powered by <strong className="text-[#EA580C]">VyapaarNiti AI</strong> · Digital Dukaan for Local Businesses
        </div>
      </footer>

      {/* Product Detail Modal */}
      <AnimatePresence>
        {selectedProduct && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="bg-white border border-orange-200 rounded-3xl max-w-2xl w-full overflow-hidden grid grid-cols-1 md:grid-cols-2 shadow-2xl"
            >
              <ProductVisual
                imageUrl={selectedProduct.imageUrl}
                name={selectedProduct.name}
                category={selectedProduct.category}
                unit={selectedProduct.unit}
                className="aspect-[4/3] md:aspect-auto md:h-full"
              />
              <div className="p-6 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-xs font-bold text-[#EA580C]">
                      {selectedProduct.category} · {selectedProduct.unit}
                    </p>
                    <button
                      type="button"
                      onClick={() => setSelectedProduct(null)}
                      className="p-1 text-slate-400 hover:text-slate-900 cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                  <h3 className="mt-1 text-xl font-extrabold text-slate-900">{selectedProduct.name}</h3>
                  <div className="mt-3 flex items-baseline gap-2.5">
                    <span className="text-2xl font-extrabold font-mono tabular-nums text-slate-900">
                      {formatINR(selectedProduct.sellingPrice)}
                    </span>
                    {selectedProduct.mrp > selectedProduct.sellingPrice && (
                      <span className="text-sm font-mono tabular-nums text-slate-400 line-through">
                        {formatINR(selectedProduct.mrp)}
                      </span>
                    )}
                  </div>
                  <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                    {selectedProduct.description}
                  </p>
                  <p className="mt-3 text-xs font-bold text-slate-700">
                    Availability:{' '}
                    <span className={selectedProduct.stock > 0 ? 'text-[#0F766E]' : 'text-rose-600'}>
                      {selectedProduct.stock > 0
                        ? `${selectedProduct.stock} packs uplabdh hain`
                        : 'Abhi stock khatam hai'}
                    </span>
                  </p>
                </div>

                <div className="space-y-2">
                  <button
                    type="button"
                    disabled={selectedProduct.stock === 0}
                    onClick={() => {
                      const prod = selectedProduct;
                      setSelectedProduct(null);
                      handleAddToCartClick(prod);
                    }}
                    className="w-full py-3 text-sm font-bold text-white bg-gradient-to-r from-[#0F766E] to-[#0D9488] rounded-xl hover:from-[#0D655E] hover:to-[#0F766E] disabled:from-slate-300 disabled:to-slate-300 transition-all cursor-pointer"
                  >
                    {isCustomerLoggedIn ? 'Cart Mein Add Karein' : 'Login Karein & Cart Mein Add Karein'}
                  </button>
                  {!isCustomerLoggedIn && (
                    <p className="text-[11px] text-center text-slate-500">
                      Cart mein add karne par 10 second ka simple customer login khulega
                    </p>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Slide-Over Cart & Checkout Drawer */}
      <AnimatePresence>
        {cartOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex justify-end"
          >
            <motion.div
              initial={{ x: 420 }}
              animate={{ x: 0 }}
              exit={{ x: 420 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="bg-white w-full max-w-md h-full flex flex-col border-l border-orange-200 shadow-2xl"
            >
              <div className="p-5 border-b border-orange-200 flex items-center justify-between bg-gradient-to-r from-orange-50 to-amber-50/70">
                <h2 className="text-lg font-extrabold text-slate-900">
                  {confirmedReceipt ? 'Order Confirmation' : `Aapka Cart (${cartCount})`}
                </h2>
                <button
                  type="button"
                  onClick={() => setCartOpen(false)}
                  className="p-2 text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5">
                {confirmedReceipt ? (
                  <div className="py-6 text-center space-y-4">
                    <motion.div
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ duration: 0.22 }}
                    >
                      <CheckCircle2 className="w-14 h-14 text-emerald-600 mx-auto" />
                    </motion.div>
                    <h3 className="text-xl font-extrabold text-slate-900">
                      Aapka Order Confirm Ho Gaya!
                    </h3>
                    <p className="text-sm text-slate-600">
                      Dhanyavaad! Dukaan ko aapka order mil gaya hai aur stock turant update ho gaya hai.
                    </p>
                    <div className="p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200 text-left text-sm space-y-2">
                      <div className="flex justify-between">
                        <span className="text-slate-600">Order Number</span>
                        <span className="font-mono font-bold text-slate-900">{confirmedReceipt.orderNumber}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600">Delivery / Pickup</span>
                        <span className="font-semibold text-slate-900">
                          {confirmedReceipt.fulfillmentType === 'delivery' ? 'Home Delivery' : 'Store Pickup'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600">Payment Mode</span>
                        <span className="font-semibold text-slate-900">
                          {confirmedReceipt.paymentMethod === 'simulated_upi'
                            ? 'Simulated UPI (Demo)'
                            : confirmedReceipt.paymentMethod === 'store_payment'
                            ? 'Dukaan par Payment'
                            : 'Cash on Delivery'}
                        </span>
                      </div>
                      {confirmedReceipt.discountAmount > 0 && (
                        <div className="flex justify-between text-emerald-700 font-semibold">
                          <span>Offer Bachat</span>
                          <span className="font-mono">−{formatINR(confirmedReceipt.discountAmount)}</span>
                        </div>
                      )}
                      <div className="flex justify-between pt-2 border-t border-emerald-200 font-bold text-slate-900">
                        <span>Total Bill</span>
                        <span className="font-mono tabular-nums">{formatINR(confirmedReceipt.totalAmount)}</span>
                      </div>
                    </div>
                    <div className="pt-2 flex flex-col gap-2.5">
                      {confirmedReceipt.orderedItems.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setRationSaveTrigger({
                              id: Date.now(),
                              items: confirmedReceipt.orderedItems,
                              label: `Saved from Order ${confirmedReceipt.orderNumber}`,
                            });
                            onNotify('Yeh order aapke "Mahine ka Ration" mein save ho gaya! Agle mahine 1 click mein repeat karein.', 'success');
                          }}
                          className="w-full py-2.5 text-xs font-bold text-[#EA580C] bg-orange-50 border border-orange-200 rounded-xl hover:bg-orange-100 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <BookmarkPlus className="w-4 h-4" />
                          Agle Mahine ka Ration List Save Karein
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setCartOpen(false);
                          setShowOrdersPanel(true);
                        }}
                        className="w-full py-2.5 text-sm font-bold text-white bg-[#0F766E] rounded-xl hover:bg-[#0D655E] cursor-pointer"
                      >
                        Order Status Track Karein
                      </button>
                      <button
                        type="button"
                        onClick={() => setCartOpen(false)}
                        className="w-full py-2.5 text-sm font-medium text-slate-700 border border-slate-300 rounded-xl hover:bg-slate-50 cursor-pointer"
                      >
                        Aur Shopping Karein
                      </button>
                    </div>
                  </div>
                ) : cart.length === 0 ? (
                  <div className="py-16 text-center space-y-2">
                    <ShoppingBag className="w-10 h-10 text-orange-300 mx-auto" />
                    <p className="text-sm font-bold text-slate-900">Aapka cart abhi khaali hai</p>
                    <p className="text-xs text-slate-500">
                      Products list mein se apni pasand ke items add karein.
                    </p>
                  </div>
                ) : (
                  <form id="dukaan-checkout-form" onSubmit={handleCheckoutSubmit} className="space-y-5">
                    {/* Cart Items */}
                    <div className="divide-y divide-slate-100">
                      {cart.map((item) => (
                        <div key={item.product.id} className="py-3 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-slate-900 truncate">{item.product.name}</p>
                            <p className="text-xs text-slate-500 font-mono">
                              {formatINR(item.product.sellingPrice)} × {item.quantity} ({item.product.unit})
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <div className="inline-flex items-center border border-orange-200 rounded-lg">
                              <button
                                type="button"
                                onClick={() => updateCartQty(item.product.id, -1)}
                                className="px-2 py-1 text-slate-600 hover:bg-orange-50 cursor-pointer"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="px-2 text-xs font-mono font-bold">{item.quantity}</span>
                              <button
                                type="button"
                                onClick={() => updateCartQty(item.product.id, 1)}
                                className="px-2 py-1 text-slate-600 hover:bg-orange-50 cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                            <span className="w-16 text-right text-sm font-mono font-bold tabular-nums text-slate-900">
                              {formatINR(item.product.sellingPrice * item.quantity)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* 1-Click Save Current Cart to Mahine ka Ration */}
                    <button
                      type="button"
                      onClick={() => {
                        const today = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
                        setRationSaveTrigger({
                          id: Date.now(),
                          items: cart.map((c) => ({ productId: c.product.id, quantity: c.quantity })),
                          label: `Saved Cart Ration List (${today})`,
                        });
                        onNotify('Yeh Cart ab "Mahine ka Ration" mein save ho gaya — agle mahine 1 click mein repeat karein!', 'success');
                      }}
                      className="w-full py-2 px-3 text-xs font-bold text-[#0F766E] bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-xl inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <BookmarkPlus className="w-3.5 h-3.5" />
                      Is Cart ko &ldquo;Mahine ka Ration&rdquo; mein Save Karein
                    </button>

                    {/* Offer Selector */}
                    {activeOffers.length > 0 && (
                      <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200">
                        <label className="block text-xs font-bold text-amber-950 mb-1.5">
                          Offer / Coupon Apply Karein
                        </label>
                        <select
                          value={selectedOfferId}
                          onChange={(e) => setSelectedOfferId(e.target.value)}
                          className="w-full px-3 py-2 text-xs border border-amber-300 rounded-lg bg-white"
                        >
                          <option value="">Koi offer nahi</option>
                          {activeOffers.map((o) => (
                            <option key={o.id} value={o.id} disabled={cartSubtotal < o.minOrderAmount}>
                              {o.code} — {o.offerType === 'percentage' ? `${o.discountValue}% Off` : `${formatINR(o.discountValue)} Off`} (Min {formatINR(o.minOrderAmount)})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {/* Fulfillment Selection */}
                    <div className="space-y-2.5">
                      <p className="text-xs font-bold text-slate-800">Delivery ya Store Pickup Chunein</p>
                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            setFulfillmentType('delivery');
                            if (paymentMethod === 'store_payment') setPaymentMethod('cash_on_delivery');
                          }}
                          className={`p-3 rounded-xl border text-left text-xs transition-colors cursor-pointer ${
                            fulfillmentType === 'delivery'
                              ? 'border-[#0F766E] bg-teal-50/70 text-slate-900'
                              : 'border-slate-200 text-slate-600'
                          }`}
                        >
                          <Truck className="w-4 h-4 text-[#0F766E] mb-1" />
                          <p className="font-bold">Home Delivery</p>
                          <p className="text-[11px] text-slate-500">45 min mein ghar par</p>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setFulfillmentType('pickup');
                            if (paymentMethod === 'cash_on_delivery') setPaymentMethod('store_payment');
                          }}
                          className={`p-3 rounded-xl border text-left text-xs transition-colors cursor-pointer ${
                            fulfillmentType === 'pickup'
                              ? 'border-[#0F766E] bg-teal-50/70 text-slate-900'
                              : 'border-slate-200 text-slate-600'
                          }`}
                        >
                          <Store className="w-4 h-4 text-[#0F766E] mb-1" />
                          <p className="font-bold">Store Pickup</p>
                          <p className="text-[11px] text-slate-500">15 min mein ready</p>
                        </button>
                      </div>
                    </div>

                    {/* Customer Contact Details */}
                    <div className="space-y-3">
                      <p className="text-xs font-bold text-slate-800">Aapki Jaankari</p>
                      <input
                        required
                        type="text"
                        maxLength={100}
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Aapka Poora Naam *"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                      />
                      <input
                        required
                        type="tel"
                        maxLength={25}
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="Mobile Number * (e.g. 98765 43210)"
                        className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-xl"
                      />
                      {fulfillmentType === 'delivery' && (
                        <textarea
                          required
                          rows={2}
                          maxLength={300}
                          value={deliveryAddress}
                          onChange={(e) => setDeliveryAddress(e.target.value)}
                          placeholder="Ghar / Flat Number, Gali aur Landmark *"
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                        />
                      )}
                    </div>

                    {/* Payment Options */}
                    <div className="space-y-2.5">
                      <p className="text-xs font-bold text-slate-800">Payment Mode Chunein</p>
                      <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 cursor-pointer text-xs hover:bg-slate-50">
                        <input
                          type="radio"
                          name="payMode"
                          checked={paymentMethod === (fulfillmentType === 'delivery' ? 'cash_on_delivery' : 'store_payment')}
                          onChange={() =>
                            setPaymentMethod(fulfillmentType === 'delivery' ? 'cash_on_delivery' : 'store_payment')
                          }
                          className="mt-0.5"
                        />
                        <div>
                          <p className="font-bold text-slate-900">
                            {fulfillmentType === 'delivery' ? 'Cash / UPI on Delivery' : 'Dukaan Counter par Cash / UPI'}
                          </p>
                          <p className="text-slate-500">Samaan milne par payment karein.</p>
                        </div>
                      </label>
                      <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 cursor-pointer text-xs hover:bg-slate-50">
                        <input
                          type="radio"
                          name="payMode"
                          checked={paymentMethod === 'simulated_upi'}
                          onChange={() => setPaymentMethod('simulated_upi')}
                          className="mt-0.5"
                        />
                        <div>
                          <p className="font-bold text-slate-900 inline-flex items-center gap-1.5">
                            <CreditCard className="w-3.5 h-3.5 text-[#0F766E]" />
                            Online UPI Payment (Simulated Demo)
                          </p>
                          <p className="text-slate-500">
                            Demo mode: Koi real paisa nahi katega — sirf online checkout experience ke liye.
                          </p>
                        </div>
                      </label>
                    </div>
                  </form>
                )}
              </div>

              {/* Sticky Bill Summary & Place Order CTA */}
              {!confirmedReceipt && cart.length > 0 && (
                <div className="p-5 border-t border-orange-200 bg-orange-50/50 space-y-3">
                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between text-slate-600">
                      <span>Subtotal</span>
                      <span className="font-mono tabular-nums">{formatINR(cartSubtotal)}</span>
                    </div>
                    {discountAmount > 0 && (
                      <div className="flex justify-between text-emerald-700 font-bold">
                        <span>Offer ({appliedOffer?.code})</span>
                        <span className="font-mono tabular-nums">−{formatINR(discountAmount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-base font-extrabold text-slate-900 pt-1.5 border-t border-orange-200">
                      <span>Final Bill</span>
                      <span className="font-mono tabular-nums">{formatINR(finalTotal)}</span>
                    </div>
                  </div>
                  <button
                    type="submit"
                    form="dukaan-checkout-form"
                    disabled={placingOrder}
                    className="w-full py-3 text-sm font-bold text-white bg-gradient-to-r from-[#EA580C] to-[#F59E0B] hover:from-[#DC4E07] hover:to-[#D97706] rounded-xl disabled:opacity-60 transition-all cursor-pointer"
                  >
                    {placingOrder ? 'Order Confirm Ho Raha Hai...' : `Order Place Karein · ${formatINR(finalTotal)}`}
                  </button>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Slide-Over Mera Orders Status Drawer */}
      <AnimatePresence>
        {showOrdersPanel && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex justify-end"
          >
            <motion.div
              initial={{ x: 420 }}
              animate={{ x: 0 }}
              exit={{ x: 420 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="bg-white w-full max-w-md h-full flex flex-col border-l border-orange-200 shadow-2xl"
            >
              <div className="p-5 border-b border-orange-200 flex items-center justify-between bg-gradient-to-r from-orange-50 to-amber-50/70">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">Mere Orders &amp; Status</h2>
                  <p className="text-xs text-slate-500">Live order progress yahan check karein</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowOrdersPanel(false)}
                  className="p-2 text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                {!isCustomerLoggedIn ? (
                  <div className="py-12 text-center space-y-3">
                    <UserCheck className="w-10 h-10 text-orange-400 mx-auto" />
                    <p className="text-sm font-bold text-slate-900">Apne Orders Dekhne ke Liye Login Karein</p>
                    <p className="text-xs text-slate-500">
                      Customer login karne par aapke saare orders aur unka live status yahan dikhega.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setShowOrdersPanel(false);
                        onOpenCustomerLogin();
                      }}
                      className="px-5 py-2.5 text-xs font-bold text-white bg-gradient-to-r from-[#EA580C] to-[#F59E0B] rounded-xl cursor-pointer"
                    >
                      Customer Login Karein
                    </button>
                  </div>
                ) : customerOrders.length === 0 ? (
                  <div className="py-12 text-center space-y-3">
                    <ShoppingBag className="w-10 h-10 text-orange-300 mx-auto" />
                    <p className="text-sm font-bold text-slate-900">Abhi koi order nahi hai</p>
                    <p className="text-xs text-slate-500">
                      Cart mein samaan add karke apna pehla order place karein — live status yahin dikhega.
                    </p>
                  </div>
                ) : (
                  customerOrders.map((ord) => {
                    const currentStepIdx = PROGRESS_STEPS.findIndex((s) => s.key === ord.status);
                    return (
                      <div key={ord.id} className="p-4 rounded-2xl border border-orange-200/80 bg-white space-y-3 shadow-xs">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-mono text-sm font-bold text-slate-900">{ord.orderNumber}</p>
                            <p className="text-xs text-slate-500">
                              {ord.fulfillmentType === 'delivery' ? 'Home Delivery' : 'Store Pickup'} · {ord.customerName}
                            </p>
                          </div>
                          <span className="font-mono font-extrabold text-sm text-[#0F766E] tabular-nums">
                            {formatINR(ord.totalAmount)}
                          </span>
                        </div>

                        {ord.status === 'cancelled' ? (
                          <div className="px-3 py-2 rounded-lg bg-rose-50 text-xs font-bold text-rose-700">
                            Order Cancelled
                          </div>
                        ) : (
                          <div className="space-y-1.5">
                            <p className="text-xs font-bold text-[#0F766E]">
                              Status: {CUSTOMER_STATUS_LABELS[ord.status]}
                            </p>
                            <div className="grid grid-cols-5 gap-1">
                              {PROGRESS_STEPS.map((step, i) => (
                                <div key={step.key} className="space-y-1">
                                  <div
                                    className={`h-1.5 rounded-full ${
                                      i <= currentStepIdx ? 'bg-[#EA580C]' : 'bg-slate-200'
                                    }`}
                                  />
                                  <p className="text-[10px] text-slate-500 truncate">{step.label}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        <div className="pt-2 border-t border-slate-100 text-xs text-slate-600 space-y-1">
                          {ord.items.map((it, i) => (
                            <p key={i}>
                              {it.name} × {it.quantity} ({formatINR(it.lineTotal)})
                            </p>
                          ))}
                        </div>

                        {ord.status === 'new' && (
                          <button
                            type="button"
                            onClick={() => handleCancelOrder(ord.id)}
                            className="w-full py-2 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors cursor-pointer"
                          >
                            Order Cancel Karein
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* Center-Screen Customer Thank You Celebration Popup */}
      <CelebrationPopup
        data={thankYouPopup?.data || null}
        onClose={() => setThankYouPopup(null)}
        onSaveToRation={
          thankYouPopup && thankYouPopup.orderedItems.length > 0
            ? () => {
                setRationSaveTrigger({
                  id: Date.now(),
                  items: thankYouPopup.orderedItems,
                  label: `Saved from Order ${thankYouPopup.data.orderNumber}`,
                });
                setThankYouPopup(null);
                onNotify(
                  'Aapka order "Mahine ka Ration" mein save ho gaya! Agle mahine 1 click mein repeat karein.',
                  'success'
                );
              }
            : undefined
        }
        onTrackOrder={() => {
          setThankYouPopup(null);
          setShowOrdersPanel(true);
        }}
      />
    </div>
  );
}
