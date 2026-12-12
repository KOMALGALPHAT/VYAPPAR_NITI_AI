import type { Timestamp } from 'firebase/firestore';

export type ProductCategory =
  | 'Atta & Rice'
  | 'Dal & Pulses'
  | 'Oils & Ghee'
  | 'Chai & Beverages'
  | 'Spices & Masalas'
  | 'Snacks & Dry Fruits'
  | 'Daily Essentials';

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  'Atta & Rice',
  'Dal & Pulses',
  'Oils & Ghee',
  'Chai & Beverages',
  'Spices & Masalas',
  'Snacks & Dry Fruits',
  'Daily Essentials',
];

export interface ShopProfile {
  shopName: string;
  ownerName: string;
  address: string;
  phone: string;
  openingHours: string;
  deliveryNote: string;
  defaultMinMarginPct: number;
  freeDeliveryMinOrder: number;
  demoSeeded: boolean;
  updatedAt?: Timestamp;
}

export interface Product {
  id: string;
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
  viewsCount: number;
  soldCount: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface PricingRecord {
  id: string;
  productId: string;
  purchasePrice: number;
  minMarginPct: number;
  competitorPrice: number;
  competitorSource: string;
  isCompetitorDemo: boolean;
  supplierName: string;
  updatedAt?: Timestamp;
}

export interface ProductWithPricing extends Product {
  pricing: PricingRecord | null;
}

export type OfferType = 'percentage' | 'flat' | 'combo';

export interface Offer {
  id: string;
  title: string;
  description: string;
  offerType: OfferType;
  discountValue: number;
  minOrderAmount: number;
  code: string;
  isActive: boolean;
  validUntil: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export type FulfillmentType = 'delivery' | 'pickup';
export type PaymentMethod = 'cash_on_delivery' | 'store_payment' | 'simulated_upi';
export type PaymentStatus = 'pending' | 'simulated_paid' | 'paid';
export type OrderStatus = 'new' | 'confirmed' | 'packing' | 'ready' | 'delivered' | 'cancelled';

export interface OrderItem {
  productId: string;
  name: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerUid: string;
  customerName: string;
  customerPhone: string;
  fulfillmentType: FulfillmentType;
  deliveryAddress: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  discountAmount: number;
  offerCode: string;
  totalAmount: number;
  isDemoOrder: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface DemandEvent {
  id: string;
  eventType: 'search' | 'view';
  queryText: string;
  productId: string;
  productName: string;
  actorUid: string;
  isDemoEvent: boolean;
  createdAt?: Timestamp;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export type PricingStatus = 'low_margin' | 'overpriced' | 'opportunity' | 'optimal' | 'unconfigured';

export interface PricingAnalysis {
  purchasePrice: number;
  sellingPrice: number;
  mrp: number;
  grossProfit: number;
  profitMarginPct: number;
  markupPct: number;
  minMarginPct: number;
  minSafeSellingPrice: number;
  competitorPrice: number;
  isCompetitorDemo: boolean;
  competitorDiff: number | null;
  recommendedPrice: number;
  projectedMarginAtRecommended: number;
  projectedProfitAtRecommended: number;
  status: PricingStatus;
  statusLabel: string;
  explanationHinglish: string;
  actionTipHinglish: string;
  marginFloorWarning: string | null;
}

export interface BusinessSuggestion {
  id: string;
  priority: 'high' | 'medium' | 'positive';
  category: 'pricing' | 'stock' | 'demand' | 'offers';
  title: string;
  detail: string;
  actionLabel: string;
  targetTab: DashboardTab;
}

export type AppMode = 'welcome' | 'dashboard' | 'storefront';

export type DashboardTab =
  | 'overview'
  | 'pricing'
  | 'products'
  | 'udhaar'
  | 'offers'
  | 'orders'
  | 'insights'
  | 'settings';
