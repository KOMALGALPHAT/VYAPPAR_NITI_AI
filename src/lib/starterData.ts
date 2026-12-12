import { DEFAULT_SHOP_PROFILE, getDefaultCategoryImage, PRODUCT_IMAGES } from './demoSeed';
import type {
  DemandEvent,
  Offer,
  Order,
  PricingRecord,
  Product,
  ProductWithPricing,
  ShopProfile,
} from '../types';

export interface LocalStoreSnapshot {
  shopProfile: ShopProfile;
  products: ProductWithPricing[];
  offers: Offer[];
  orders: Order[];
  demandEvents: DemandEvent[];
}

export interface DemoUserSession {
  role: 'shopkeeper' | 'customer';
  uid: string;
  name: string;
  email: string;
  phone: string;
  mode: 'demo';
}

const STORAGE_KEY = 'vyapaarniti_local_store_v2';
const SESSION_KEY = 'vyapaarniti_demo_session_v2';

function makeProduct(
  id: string,
  sku: string,
  name: string,
  category: string,
  description: string,
  unit: string,
  purchasePrice: number,
  sellingPrice: number,
  mrp: number,
  minMarginPct: number,
  competitorPrice: number,
  competitorSource: string,
  supplierName: string,
  stock: number,
  lowStockThreshold: number,
  imageUrl: string,
  isNewArrival: boolean,
  viewsCount: number,
  soldCount: number
): ProductWithPricing {
  const pricing: PricingRecord = {
    id,
    productId: id,
    purchasePrice,
    minMarginPct,
    competitorPrice,
    competitorSource,
    isCompetitorDemo: true,
    supplierName,
  };
  return {
    id,
    sku,
    name,
    category,
    description,
    unit,
    sellingPrice,
    mrp,
    stock,
    lowStockThreshold,
    imageUrl,
    isNewArrival,
    isActive: true,
    viewsCount,
    soldCount,
    pricing,
  };
}

export function createInitialStarterSnapshot(): LocalStoreSnapshot {
  const products: ProductWithPricing[] = [
    makeProduct(
      'prod_basmati_rice',
      'VN-101',
      'Royal Aged Basmati Rice',
      'Atta & Rice',
      '2 saal purana extra-long grain sugandhit Basmati chawal — rozana pulao aur biryani ke liye best.',
      '1 kg',
      118,
      148,
      165,
      15,
      155,
      'Demo Competitor (Nearby Supermarket)',
      'Karnal Grain Traders',
      34,
      10,
      PRODUCT_IMAGES.basmati,
      false,
      74,
      32
    ),
    makeProduct(
      'prod_mustard_oil',
      'VN-102',
      'Kachi Ghani Pure Mustard Oil',
      'Oils & Ghee',
      'Cold-pressed shuddh kali sarson ka tel, teekhi khushboo aur authentic swaad ke saath.',
      '1 Ltr',
      158,
      172,
      195,
      14,
      188,
      'Demo Competitor (Quick-Commerce App)',
      'Bharatpur Oil Mills',
      4,
      8,
      PRODUCT_IMAGES.mustardOil,
      false,
      58,
      26
    ),
    makeProduct(
      'prod_masala_tea',
      'VN-103',
      'Assam Kadak Elaichi Chai',
      'Chai & Beverages',
      'Garden-fresh Assam CTC chai patti hari elaichi ke blend ke saath — subah ki kadak shuruaat.',
      '250 g',
      80,
      100,
      120,
      15,
      106,
      'Demo Competitor (Local Kirana Avg)',
      'Guwahati Tea Depot',
      26,
      8,
      PRODUCT_IMAGES.masalaTea,
      true,
      46,
      22
    ),
    makeProduct(
      'prod_toor_dal',
      'VN-104',
      'Unpolished Desi Toor Dal',
      'Dal & Pulses',
      'Bina polish ki hui natural arhar dal — jaldi galne wali aur protein se bharpoor.',
      '1 kg',
      132,
      178,
      190,
      15,
      160,
      'Demo Competitor (Online Grocery)',
      'Indore Dal Mandi',
      19,
      6,
      PRODUCT_IMAGES.toorDal,
      false,
      42,
      15
    ),
    makeProduct(
      'prod_desi_ghee',
      'VN-105',
      'A2 Bilona Desi Cow Ghee',
      'Oils & Ghee',
      'Danedaar aur khushboodar Bilona method se bana shuddh gaay ka desi ghee glass jar mein.',
      '500 ml',
      460,
      540,
      650,
      15,
      620,
      'Demo Competitor (Organic Mart)',
      'Vrindavan Dairy Co-op',
      12,
      5,
      PRODUCT_IMAGES.ghee,
      true,
      54,
      14
    ),
    makeProduct(
      'prod_chakki_atta',
      'VN-106',
      'MP Sharbati Chakki Fresh Atta',
      'Atta & Rice',
      '100% MP Sharbati gehun ka taaza pisa hua aata — naram aur phooli hui rotion ke liye.',
      '5 kg',
      215,
      235,
      270,
      12,
      248,
      'Demo Competitor (Nearby Supermarket)',
      'Sehore Flour Mills',
      5,
      10,
      PRODUCT_IMAGES.atta,
      false,
      66,
      35
    ),
    makeProduct(
      'prod_kashmiri_mirch',
      'VN-107',
      'Kashmiri Lal Mirch Powder',
      'Spices & Masalas',
      'Gahre laal rang aur halke teekhepan wali shuddh Kashmiri mirch — sabzi aur tadke ke liye.',
      '200 g',
      92,
      128,
      145,
      20,
      132,
      'Demo Competitor (Local Kirana Avg)',
      'Unjha Spice House',
      28,
      6,
      PRODUCT_IMAGES.kashmiriMirch,
      true,
      25,
      3
    ),
    makeProduct(
      'prod_roasted_makhana',
      'VN-108',
      'Himalayan Salt Roasted Makhana',
      'Snacks & Dry Fruits',
      'Sendha namak mein bhuna hua crunchy Mithila makhana healthy evening snacking ke liye.',
      '100 g',
      95,
      148,
      165,
      22,
      130,
      'Demo Competitor (Quick-Commerce App)',
      'Darbhanga Dry Fruits',
      30,
      5,
      PRODUCT_IMAGES.makhana,
      true,
      34,
      3
    ),
    makeProduct(
      'prod_desi_chini',
      'VN-109',
      'Sulphur-Free Desi Chini',
      'Daily Essentials',
      'Saaf aur daanedaar sulphur-free desi chini — rozana chai, doodh aur mithai ke liye shuddh swaad.',
      '1 kg',
      40,
      48,
      56,
      14,
      52,
      'Demo Competitor (Nearby Supermarket)',
      'Muzaffarnagar Sugar Mills',
      42,
      12,
      PRODUCT_IMAGES.desiChini,
      false,
      53,
      29
    ),
    makeProduct(
      'prod_haldi_powder',
      'VN-110',
      'Salem Shuddh Haldi Powder',
      'Spices & Masalas',
      'High-curcumin gahri peeli Salem haldi — bina milawat ke taazi pisi hui shuddh haldi.',
      '200 g',
      54,
      72,
      85,
      18,
      78,
      'Demo Competitor (Local Kirana Avg)',
      'Erode Spice Traders',
      26,
      8,
      PRODUCT_IMAGES.haldi,
      true,
      36,
      16
    ),
    makeProduct(
      'prod_moong_dal',
      'VN-111',
      'Unpolished Moong Dhuli Dal',
      'Dal & Pulses',
      'Halki, paushtik aur jaldi pakne wali bina polish ki hui peeli Moong Dhuli Dal.',
      '1 kg',
      112,
      136,
      155,
      15,
      144,
      'Demo Competitor (Quick-Commerce App)',
      'Jaipur Pulses Mandi',
      24,
      8,
      PRODUCT_IMAGES.moongDal,
      false,
      44,
      18
    ),
    makeProduct(
      'prod_badam_almonds',
      'VN-112',
      'California Premium Badam',
      'Snacks & Dry Fruits',
      'Crunchy, meetha aur handpicked California badam — subah ki sehat aur tyohaar ke liye best.',
      '250 g',
      185,
      235,
      275,
      18,
      255,
      'Demo Competitor (Online Grocery)',
      'Khari Baoli Dry Fruits',
      16,
      6,
      PRODUCT_IMAGES.badam,
      true,
      49,
      13
    ),
    makeProduct(
      'prod_desi_honey',
      'VN-113',
      'Wild Forest Pure Desi Honey',
      'Daily Essentials',
      '100% raw aur natural jangali shahad bina cheeni milawat — nimbu paani aur immunity ke liye.',
      '500 g',
      210,
      268,
      320,
      18,
      295,
      'Demo Competitor (Organic Store)',
      'Uttarakhand Apiary Co-op',
      14,
      5,
      PRODUCT_IMAGES.honey,
      true,
      61,
      12
    ),
    makeProduct(
      'prod_desi_gud',
      'VN-114',
      'Kolhapuri Organic Desi Gud',
      'Daily Essentials',
      'Chemical-free traditional Kolhapuri ganna gud — chai, roti aur sardi-garmi dono mein sehatmand.',
      '500 g',
      48,
      64,
      75,
      18,
      70,
      'Demo Competitor (Nearby Supermarket)',
      'Kolhapur Jaggery House',
      22,
      6,
      PRODUCT_IMAGES.desiGud,
      true,
      33,
      11
    ),
  ];

  const offers: Offer[] = [
    {
      id: 'offer_rashan10',
      title: 'Monthly Rashan Bachat — 10% Off',
      description: '₹600 ya usse zyada ki kharidari par turant 10% bachat payein.',
      offerType: 'percentage',
      discountValue: 10,
      minOrderAmount: 600,
      code: 'RASHAN10',
      isActive: true,
      validUntil: '2026-12-31',
    },
    {
      id: 'offer_chai50',
      title: 'Subah Ki Chai & Atta Combo — ₹50 Off',
      description: '₹350 se upar ke daily essentials order par ₹50 seedha discount.',
      offerType: 'flat',
      discountValue: 50,
      minOrderAmount: 350,
      code: 'SUBAH50',
      isActive: true,
      validUntil: '2026-12-31',
    },
    {
      id: 'offer_ghee_combo',
      title: 'Shuddh Kitchen Combo Offer — ₹80 Off',
      description: 'Ghee, Basmati Rice ya Dal ke ₹900+ combo order par ₹80 ki extra bachat.',
      offerType: 'combo',
      discountValue: 80,
      minOrderAmount: 900,
      code: 'COMBO80',
      isActive: true,
      validUntil: '2026-12-31',
    },
  ];

  const orders: Order[] = [
    {
      id: 'ord_demo_1001',
      orderNumber: 'VN-1001',
      customerUid: 'demo_customer_1',
      customerName: 'Sunita Verma (Demo)',
      customerPhone: '98102 33110',
      fulfillmentType: 'delivery',
      deliveryAddress: 'B-204, Shipra Sun City, Indirapuram',
      paymentMethod: 'cash_on_delivery',
      paymentStatus: 'paid',
      status: 'delivered',
      items: [
        { productId: 'prod_basmati_rice', name: 'Royal Aged Basmati Rice', unit: '1 kg', quantity: 2, unitPrice: 148, lineTotal: 296 },
        { productId: 'prod_masala_tea', name: 'Assam Kadak Elaichi Chai', unit: '250 g', quantity: 1, unitPrice: 100, lineTotal: 100 },
      ],
      subtotal: 396,
      discountAmount: 50,
      offerCode: 'SUBAH50',
      totalAmount: 346,
      isDemoOrder: true,
    },
    {
      id: 'ord_demo_1002',
      orderNumber: 'VN-1002',
      customerUid: 'demo_customer_2',
      customerName: 'Amit Khanna (Demo)',
      customerPhone: '98711 22094',
      fulfillmentType: 'pickup',
      deliveryAddress: 'Store Pickup — Apna Bazaar Counter',
      paymentMethod: 'store_payment',
      paymentStatus: 'paid',
      status: 'delivered',
      items: [
        { productId: 'prod_desi_ghee', name: 'A2 Bilona Desi Cow Ghee', unit: '500 ml', quantity: 1, unitPrice: 540, lineTotal: 540 },
        { productId: 'prod_toor_dal', name: 'Unpolished Desi Toor Dal', unit: '1 kg', quantity: 1, unitPrice: 178, lineTotal: 178 },
      ],
      subtotal: 718,
      discountAmount: 72,
      offerCode: 'RASHAN10',
      totalAmount: 646,
      isDemoOrder: true,
    },
    {
      id: 'ord_demo_1003',
      orderNumber: 'VN-1003',
      customerUid: 'demo_customer_3',
      customerName: 'Meera Joshi (Demo)',
      customerPhone: '99104 77821',
      fulfillmentType: 'delivery',
      deliveryAddress: 'C-12, Niti Khand 1, Indirapuram',
      paymentMethod: 'simulated_upi',
      paymentStatus: 'simulated_paid',
      status: 'packing',
      items: [
        { productId: 'prod_chakki_atta', name: 'MP Sharbati Chakki Fresh Atta', unit: '5 kg', quantity: 2, unitPrice: 235, lineTotal: 470 },
        { productId: 'prod_mustard_oil', name: 'Kachi Ghani Pure Mustard Oil', unit: '1 Ltr', quantity: 1, unitPrice: 172, lineTotal: 172 },
      ],
      subtotal: 642,
      discountAmount: 64,
      offerCode: 'RASHAN10',
      totalAmount: 578,
      isDemoOrder: true,
    },
    {
      id: 'ord_demo_1004',
      orderNumber: 'VN-1004',
      customerUid: 'demo_customer_4',
      customerName: 'Vikas Tyagi (Demo)',
      customerPhone: '98188 61209',
      fulfillmentType: 'pickup',
      deliveryAddress: 'Store Pickup — Apna Bazaar Counter',
      paymentMethod: 'store_payment',
      paymentStatus: 'pending',
      status: 'new',
      items: [
        { productId: 'prod_masala_tea', name: 'Assam Kadak Elaichi Chai', unit: '250 g', quantity: 2, unitPrice: 100, lineTotal: 200 },
        { productId: 'prod_basmati_rice', name: 'Royal Aged Basmati Rice', unit: '1 kg', quantity: 1, unitPrice: 148, lineTotal: 148 },
      ],
      subtotal: 348,
      discountAmount: 0,
      offerCode: '',
      totalAmount: 348,
      isDemoOrder: true,
    },
  ];

  const demandEvents: DemandEvent[] = [
    { id: 'evt_demo_1', eventType: 'search', queryText: 'basmati rice', productId: '', productName: '', actorUid: 'demo', isDemoEvent: true },
    { id: 'evt_demo_2', eventType: 'search', queryText: 'basmati rice', productId: '', productName: '', actorUid: 'demo', isDemoEvent: true },
    { id: 'evt_demo_3', eventType: 'search', queryText: 'desi ghee', productId: '', productName: '', actorUid: 'demo', isDemoEvent: true },
    { id: 'evt_demo_4', eventType: 'search', queryText: 'mustard oil', productId: '', productName: '', actorUid: 'demo', isDemoEvent: true },
    { id: 'evt_demo_5', eventType: 'search', queryText: 'sharbati atta', productId: '', productName: '', actorUid: 'demo', isDemoEvent: true },
    { id: 'evt_demo_6', eventType: 'search', queryText: 'organic honey', productId: '', productName: '', actorUid: 'demo', isDemoEvent: true },
    { id: 'evt_demo_7', eventType: 'view', queryText: '', productId: 'prod_desi_ghee', productName: 'A2 Bilona Desi Cow Ghee', actorUid: 'demo', isDemoEvent: true },
    { id: 'evt_demo_8', eventType: 'view', queryText: '', productId: 'prod_roasted_makhana', productName: 'Himalayan Salt Roasted Makhana', actorUid: 'demo', isDemoEvent: true },
  ];

  return {
    shopProfile: { ...DEFAULT_SHOP_PROFILE, demoSeeded: true },
    products,
    offers,
    orders,
    demandEvents,
  };
}

export function loadLocalStoreSnapshot(): LocalStoreSnapshot {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = createInitialStarterSnapshot();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
      return fresh;
    }
    const parsed = JSON.parse(raw) as LocalStoreSnapshot;
    if (!parsed || !Array.isArray(parsed.products) || parsed.products.length === 0) {
      const fresh = createInitialStarterSnapshot();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
      return fresh;
    }
    // Backfill newly generated studio photos AND merge any newly added starter catalog items
    const freshDefaults = createInitialStarterSnapshot();
    const defaultImgMap = new Map<string, string>();
    freshDefaults.products.forEach((fp) => defaultImgMap.set(fp.id, fp.imageUrl));

    let changed = false;
    const existingIds = new Set(parsed.products.map((p) => p.id));

    const updatedProducts = parsed.products.map((p) => {
      if (!p.imageUrl) {
        changed = true;
        return { ...p, imageUrl: defaultImgMap.get(p.id) || getDefaultCategoryImage(p.category) };
      }
      return p;
    });

    const missingStarterProducts = freshDefaults.products.filter((fp) => !existingIds.has(fp.id));
    if (missingStarterProducts.length > 0) {
      changed = true;
      updatedProducts.push(...missingStarterProducts);
    }

    if (changed) {
      const next = { ...parsed, products: updatedProducts };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    }
    return parsed;
  } catch {
    return createInitialStarterSnapshot();
  }
}

export function saveLocalStoreSnapshot(snapshot: LocalStoreSnapshot): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota issues
  }
}

export function loadDemoSession(): DemoUserSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as DemoUserSession;
  } catch {
    return null;
  }
}

export function saveDemoSession(session: DemoUserSession | null): void {
  try {
    if (!session) {
      localStorage.removeItem(SESSION_KEY);
    } else {
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore storage errors
  }
}

export function stripPricing(items: ProductWithPricing[]): Product[] {
  return items.map(({ pricing: _pricing, ...rest }) => rest);
}
