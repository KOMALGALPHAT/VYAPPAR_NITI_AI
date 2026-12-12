import { collection, doc, getDocs, limit, query, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import type { ShopProfile } from '../types';

export const HERO_BANNER_IMAGE = '/src/assets/images/hero_digital_dukaan_1797059999831.jpg';

export const GATEWAY_IMAGES = {
  shopkeeper: '/src/assets/images/gateway_shopkeeper_indian_1797061649496.jpg',
  customer: '/src/assets/images/gateway_customer_dukaan_1797061650264.jpg',
};

export const PRODUCT_IMAGES = {
  basmati: '/src/assets/images/product_basmati_rice_1797060000255.jpg',
  mustardOil: '/src/assets/images/product_mustard_oil_1797060002497.jpg',
  masalaTea: '/src/assets/images/product_masala_tea_1797060001839.jpg',
  toorDal: '/src/assets/images/product_toor_dal_1797060002222.jpg',
  ghee: '/src/assets/images/product_ghee_jar_1797060004032.jpg',
  atta: '/src/assets/images/product_chakki_atta_1797061650929.jpg',
  kashmiriMirch: '/src/assets/images/product_kashmiri_mirch_1797061649675.jpg',
  makhana: '/src/assets/images/product_roasted_makhana_1797061648664.jpg',
  desiChini: '/src/assets/images/product_desi_chini_1797062770869.jpg',
  haldi: '/src/assets/images/product_haldi_powder_1797062773043.jpg',
  moongDal: '/src/assets/images/product_moong_dal_1797062773336.jpg',
  badam: '/src/assets/images/product_badam_almonds_1797062773566.jpg',
  honey: '/src/assets/images/product_desi_honey_1797062775534.jpg',
  desiGud: '/src/assets/images/product_desi_gud_1797062777283.jpg',
};

export function getDefaultCategoryImage(category: string): string {
  switch (category) {
    case 'Atta & Rice':
      return PRODUCT_IMAGES.basmati;
    case 'Dal & Pulses':
      return PRODUCT_IMAGES.moongDal;
    case 'Oils & Ghee':
      return PRODUCT_IMAGES.mustardOil;
    case 'Chai & Beverages':
      return PRODUCT_IMAGES.masalaTea;
    case 'Spices & Masalas':
      return PRODUCT_IMAGES.haldi;
    case 'Snacks & Dry Fruits':
      return PRODUCT_IMAGES.badam;
    default:
      return PRODUCT_IMAGES.desiChini;
  }
}

export const DEFAULT_SHOP_PROFILE: Omit<ShopProfile, 'updatedAt'> = {
  shopName: 'Apna Bazaar Kirana & Daily Mart',
  ownerName: 'Rajesh Sharma',
  address: 'Shop No. 14, Main Market Road, Sector 18, Indirapuram, Ghaziabad 201014',
  phone: '+91 98110 45210',
  openingHours: 'Subah 8:00 baje – Raat 9:30 baje (Rozana Khula)',
  deliveryNote: '₹500 se upar free home delivery (45 min) · Store pickup 15 min mein ready',
  defaultMinMarginPct: 15,
  freeDeliveryMinOrder: 500,
  demoSeeded: false,
};

interface DemoProductSpec {
  id: string;
  sku: string;
  name: string;
  category: string;
  description: string;
  unit: string;
  purchasePrice: number;
  sellingPrice: number;
  mrp: number;
  minMarginPct: number;
  competitorPrice: number;
  competitorSource: string;
  supplierName: string;
  stock: number;
  lowStockThreshold: number;
  imageUrl: string;
  isNewArrival: boolean;
  viewsCount: number;
  soldCount: number;
}

// Carefully crafted dataset demonstrating all Smart Pricing states:
// - Optimal margin (e.g. ₹80 cost -> ₹100 selling = 20% margin)
// - Low margin protection alert (below minMarginPct)
// - Overpriced vs demo competitor
// - Extra profit opportunity (underpriced vs demo competitor)
// - Low stock warning & slow-moving stock
const DEMO_PRODUCTS: DemoProductSpec[] = [
  {
    id: 'prod_basmati_rice',
    sku: 'VN-101',
    name: 'Royal Aged Basmati Rice',
    category: 'Atta & Rice',
    description: '2 saal purana extra-long grain biryani aur daily Pulao ke liye sugandhit Basmati chawal.',
    unit: '1 kg',
    purchasePrice: 118,
    sellingPrice: 148,
    mrp: 165,
    minMarginPct: 15,
    competitorPrice: 152,
    competitorSource: 'Demo Competitor (Nearby Supermarket)',
    supplierName: 'Karnal Grain Traders',
    stock: 34,
    lowStockThreshold: 10,
    imageUrl: PRODUCT_IMAGES.basmati,
    isNewArrival: false,
    viewsCount: 64,
    soldCount: 28,
  },
  {
    id: 'prod_mustard_oil',
    sku: 'VN-102',
    name: 'Kachi Ghani Pure Mustard Oil',
    category: 'Oils & Ghee',
    description: 'Cold-pressed shuddh kali sarson ka tel, teekhi khushboo aur authentic swaad ke saath.',
    unit: '1 Ltr',
    purchasePrice: 158,
    sellingPrice: 172,
    mrp: 195,
    minMarginPct: 14,
    competitorPrice: 186,
    competitorSource: 'Demo Competitor (Quick-Commerce App)',
    supplierName: 'Bharatpur Oil Mills',
    stock: 4,
    lowStockThreshold: 8,
    imageUrl: PRODUCT_IMAGES.mustardOil,
    isNewArrival: false,
    viewsCount: 52,
    soldCount: 24,
  },
  {
    id: 'prod_masala_tea',
    sku: 'VN-103',
    name: 'Assam Kadak Elaichi Chai',
    category: 'Chai & Beverages',
    description: 'Garden-fresh Assam CTC chai patti hari elaichi ke blend ke saath — subah ki kadak shuruaat.',
    unit: '250 g',
    purchasePrice: 80,
    sellingPrice: 100,
    mrp: 120,
    minMarginPct: 15,
    competitorPrice: 104,
    competitorSource: 'Demo Competitor (Local Kirana Avg)',
    supplierName: 'Guwahati Tea Depot',
    stock: 26,
    lowStockThreshold: 8,
    imageUrl: PRODUCT_IMAGES.masalaTea,
    isNewArrival: true,
    viewsCount: 41,
    soldCount: 19,
  },
  {
    id: 'prod_toor_dal',
    sku: 'VN-104',
    name: 'Unpolished Desi Toor Dal',
    category: 'Dal & Pulses',
    description: 'Bina polish ki hui natural arhar dal — jaldi galne wali aur protein se bharpoor.',
    unit: '1 kg',
    purchasePrice: 132,
    sellingPrice: 178,
    mrp: 190,
    minMarginPct: 15,
    competitorPrice: 162,
    competitorSource: 'Demo Competitor (Online Grocery)',
    supplierName: 'Indore Dal Mandi',
    stock: 19,
    lowStockThreshold: 6,
    imageUrl: PRODUCT_IMAGES.toorDal,
    isNewArrival: false,
    viewsCount: 38,
    soldCount: 14,
  },
  {
    id: 'prod_desi_ghee',
    sku: 'VN-105',
    name: 'A2 Bilona Desi Cow Ghee',
    category: 'Oils & Ghee',
    description: 'Danedaar aur khushboodar Bilona method se bana shuddh gaay ka desi ghee glass jar mein.',
    unit: '500 ml',
    purchasePrice: 460,
    sellingPrice: 540,
    mrp: 650,
    minMarginPct: 15,
    competitorPrice: 615,
    competitorSource: 'Demo Competitor (Organic Store)',
    supplierName: 'Vrindavan Dairy Co-op',
    stock: 12,
    lowStockThreshold: 5,
    imageUrl: PRODUCT_IMAGES.ghee,
    isNewArrival: true,
    viewsCount: 47,
    soldCount: 11,
  },
  {
    id: 'prod_chakki_atta',
    sku: 'VN-106',
    name: 'MP Sharbati Chakki Fresh Atta',
    category: 'Atta & Rice',
    description: '100% MP Sharbati gehun ka taaza pisa hua aata — naram aur phooli hui rotion ke liye.',
    unit: '5 kg',
    purchasePrice: 215,
    sellingPrice: 235,
    mrp: 270,
    minMarginPct: 12,
    competitorPrice: 242,
    competitorSource: 'Demo Competitor (Nearby Supermarket)',
    supplierName: 'Sehore Flour Mills',
    stock: 5,
    lowStockThreshold: 10,
    imageUrl: PRODUCT_IMAGES.atta,
    isNewArrival: false,
    viewsCount: 58,
    soldCount: 31,
  },
  {
    id: 'prod_kashmiri_mirch',
    sku: 'VN-107',
    name: 'Kashmiri Lal Mirch Powder',
    category: 'Spices & Masalas',
    description: 'Gahre laal rang aur halke teekhepan wali shuddh Kashmiri mirch — sabzi aur tadke ke liye.',
    unit: '200 g',
    purchasePrice: 92,
    sellingPrice: 128,
    mrp: 145,
    minMarginPct: 20,
    competitorPrice: 130,
    competitorSource: 'Demo Competitor (Local Kirana Avg)',
    supplierName: 'Unjha Spice House',
    stock: 28,
    lowStockThreshold: 6,
    imageUrl: PRODUCT_IMAGES.kashmiriMirch,
    isNewArrival: true,
    viewsCount: 22,
    soldCount: 2,
  },
  {
    id: 'prod_roasted_makhana',
    sku: 'VN-108',
    name: 'Himalayan Salt Roasted Makhana',
    category: 'Snacks & Dry Fruits',
    description: 'Sendha namak aur halka olive oil mein bhuna hua crunchy Mithila makhana healthy snacking ke liye.',
    unit: '100 g',
    purchasePrice: 95,
    sellingPrice: 145,
    mrp: 165,
    minMarginPct: 22,
    competitorPrice: 132,
    competitorSource: 'Demo Competitor (Quick-Commerce App)',
    supplierName: 'Darbhanga Dry Fruits',
    stock: 30,
    lowStockThreshold: 5,
    imageUrl: PRODUCT_IMAGES.makhana,
    isNewArrival: true,
    viewsCount: 29,
    soldCount: 3,
  },
  {
    id: 'prod_desi_chini',
    sku: 'VN-109',
    name: 'Sulphur-Free Desi Chini',
    category: 'Daily Essentials',
    description: 'Saaf aur daanedaar sulphur-free desi chini — rozana chai, doodh aur mithai ke liye shuddh swaad.',
    unit: '1 kg',
    purchasePrice: 40,
    sellingPrice: 48,
    mrp: 56,
    minMarginPct: 14,
    competitorPrice: 52,
    competitorSource: 'Demo Competitor (Nearby Supermarket)',
    supplierName: 'Muzaffarnagar Sugar Mills',
    stock: 42,
    lowStockThreshold: 12,
    imageUrl: PRODUCT_IMAGES.desiChini,
    isNewArrival: false,
    viewsCount: 53,
    soldCount: 29,
  },
  {
    id: 'prod_haldi_powder',
    sku: 'VN-110',
    name: 'Salem Shuddh Haldi Powder',
    category: 'Spices & Masalas',
    description: 'High-curcumin gahri peeli Salem haldi — bina milawat ke taazi pisi hui shuddh haldi.',
    unit: '200 g',
    purchasePrice: 54,
    sellingPrice: 72,
    mrp: 85,
    minMarginPct: 18,
    competitorPrice: 78,
    competitorSource: 'Demo Competitor (Local Kirana Avg)',
    supplierName: 'Erode Spice Traders',
    stock: 26,
    lowStockThreshold: 8,
    imageUrl: PRODUCT_IMAGES.haldi,
    isNewArrival: true,
    viewsCount: 36,
    soldCount: 16,
  },
  {
    id: 'prod_moong_dal',
    sku: 'VN-111',
    name: 'Unpolished Moong Dhuli Dal',
    category: 'Dal & Pulses',
    description: 'Halki, paushtik aur jaldi pakne wali bina polish ki hui peeli Moong Dhuli Dal.',
    unit: '1 kg',
    purchasePrice: 112,
    sellingPrice: 136,
    mrp: 155,
    minMarginPct: 15,
    competitorPrice: 144,
    competitorSource: 'Demo Competitor (Quick-Commerce App)',
    supplierName: 'Jaipur Pulses Mandi',
    stock: 24,
    lowStockThreshold: 8,
    imageUrl: PRODUCT_IMAGES.moongDal,
    isNewArrival: false,
    viewsCount: 44,
    soldCount: 18,
  },
  {
    id: 'prod_badam_almonds',
    sku: 'VN-112',
    name: 'California Premium Badam',
    category: 'Snacks & Dry Fruits',
    description: 'Crunchy, meetha aur handpicked California badam — subah ki sehat aur tyohaar ke liye best.',
    unit: '250 g',
    purchasePrice: 185,
    sellingPrice: 235,
    mrp: 275,
    minMarginPct: 18,
    competitorPrice: 255,
    competitorSource: 'Demo Competitor (Online Grocery)',
    supplierName: 'Khari Baoli Dry Fruits',
    stock: 16,
    lowStockThreshold: 6,
    imageUrl: PRODUCT_IMAGES.badam,
    isNewArrival: true,
    viewsCount: 49,
    soldCount: 13,
  },
  {
    id: 'prod_desi_honey',
    sku: 'VN-113',
    name: 'Wild Forest Pure Desi Honey',
    category: 'Daily Essentials',
    description: '100% raw aur natural jangali shahad bina cheeni milawat — nimbu paani aur immunity ke liye.',
    unit: '500 g',
    purchasePrice: 210,
    sellingPrice: 268,
    mrp: 320,
    minMarginPct: 18,
    competitorPrice: 295,
    competitorSource: 'Demo Competitor (Organic Store)',
    supplierName: 'Uttarakhand Apiary Co-op',
    stock: 14,
    lowStockThreshold: 5,
    imageUrl: PRODUCT_IMAGES.honey,
    isNewArrival: true,
    viewsCount: 61,
    soldCount: 12,
  },
  {
    id: 'prod_desi_gud',
    sku: 'VN-114',
    name: 'Kolhapuri Organic Desi Gud',
    category: 'Daily Essentials',
    description: 'Chemical-free traditional Kolhapuri ganna gud — chai, roti aur sardi-garmi dono mein sehatmand.',
    unit: '500 g',
    purchasePrice: 48,
    sellingPrice: 64,
    mrp: 75,
    minMarginPct: 18,
    competitorPrice: 70,
    competitorSource: 'Demo Competitor (Nearby Supermarket)',
    supplierName: 'Kolhapur Jaggery House',
    stock: 22,
    lowStockThreshold: 6,
    imageUrl: PRODUCT_IMAGES.desiGud,
    isNewArrival: true,
    viewsCount: 33,
    soldCount: 11,
  },
];

const DEMO_OFFERS = [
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

export async function seedDemoStoreData(adminUid: string): Promise<void> {
  try {
    const [existingProductsSnap, existingOffersSnap, existingOrdersSnap, existingEventsSnap] = await Promise.all([
      getDocs(query(collection(db, 'products'), limit(120))),
      getDocs(query(collection(db, 'offers'), limit(50))),
      getDocs(query(collection(db, 'orders'), limit(100))),
      getDocs(query(collection(db, 'demandEvents'), limit(150))),
    ]);

    const productCreatedMap = new Map<string, unknown>();
    existingProductsSnap.forEach((d) => productCreatedMap.set(d.id, d.data().createdAt));

    const offerCreatedMap = new Map<string, unknown>();
    existingOffersSnap.forEach((d) => offerCreatedMap.set(d.id, d.data().createdAt));

    const orderMetaMap = new Map<string, { createdAt: unknown; customerUid: string }>();
    existingOrdersSnap.forEach((d) =>
      orderMetaMap.set(d.id, { createdAt: d.data().createdAt, customerUid: d.data().customerUid })
    );

    const existingEventIds = new Set<string>();
    existingEventsSnap.forEach((d) => existingEventIds.add(d.id));

    const batch = writeBatch(db);

    // 1. Shop Profile (with demoSeeded sentinel flag)
    batch.set(doc(db, 'shopProfile', 'main'), {
      ...DEFAULT_SHOP_PROFILE,
      demoSeeded: true,
      updatedAt: serverTimestamp(),
    });

    // 2. Products + Confidential Pricing Records
    for (const item of DEMO_PRODUCTS) {
      batch.set(doc(db, 'products', item.id), {
        sku: item.sku,
        name: item.name,
        category: item.category,
        description: item.description,
        unit: item.unit,
        sellingPrice: item.sellingPrice,
        mrp: item.mrp,
        stock: item.stock,
        lowStockThreshold: item.lowStockThreshold,
        imageUrl: item.imageUrl,
        isNewArrival: item.isNewArrival,
        isActive: true,
        viewsCount: item.viewsCount,
        soldCount: item.soldCount,
        createdAt: productCreatedMap.get(item.id) ?? serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.set(doc(db, 'pricingRecords', item.id), {
        productId: item.id,
        purchasePrice: item.purchasePrice,
        minMarginPct: item.minMarginPct,
        competitorPrice: item.competitorPrice,
        competitorSource: item.competitorSource,
        isCompetitorDemo: true,
        supplierName: item.supplierName,
        updatedAt: serverTimestamp(),
      });
    }

    // 3. Offers
    for (const offer of DEMO_OFFERS) {
      batch.set(doc(db, 'offers', offer.id), {
        title: offer.title,
        description: offer.description,
        offerType: offer.offerType,
        discountValue: offer.discountValue,
        minOrderAmount: offer.minOrderAmount,
        code: offer.code,
        isActive: offer.isActive,
        validUntil: offer.validUntil,
        createdAt: offerCreatedMap.get(offer.id) ?? serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    // 4. Sample Demo Orders (clearly marked isDemoOrder: true)
    const demoOrders = [
      {
        id: 'ord_demo_1001',
        orderNumber: 'VN-1001',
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
      },
      {
        id: 'ord_demo_1002',
        orderNumber: 'VN-1002',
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
      },
      {
        id: 'ord_demo_1003',
        orderNumber: 'VN-1003',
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
      },
      {
        id: 'ord_demo_1004',
        orderNumber: 'VN-1004',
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
      },
    ];

    for (const ord of demoOrders) {
      const existingMeta = orderMetaMap.get(ord.id);
      batch.set(doc(db, 'orders', ord.id), {
        orderNumber: ord.orderNumber,
        customerUid: existingMeta?.customerUid ?? adminUid,
        customerName: ord.customerName,
        customerPhone: ord.customerPhone,
        fulfillmentType: ord.fulfillmentType,
        deliveryAddress: ord.deliveryAddress,
        paymentMethod: ord.paymentMethod,
        paymentStatus: ord.paymentStatus,
        status: ord.status,
        items: ord.items,
        subtotal: ord.subtotal,
        discountAmount: ord.discountAmount,
        offerCode: ord.offerCode,
        totalAmount: ord.totalAmount,
        isDemoOrder: true,
        createdAt: existingMeta?.createdAt ?? serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    // 5. Sample Demand Events (immutable on Firestore: only create missing docs)
    const demoEvents = [
      { id: 'evt_demo_1', eventType: 'search', queryText: 'basmati rice', productId: '', productName: '' },
      { id: 'evt_demo_2', eventType: 'search', queryText: 'basmati rice', productId: '', productName: '' },
      { id: 'evt_demo_3', eventType: 'search', queryText: 'desi ghee', productId: '', productName: '' },
      { id: 'evt_demo_4', eventType: 'search', queryText: 'mustard oil', productId: '', productName: '' },
      { id: 'evt_demo_5', eventType: 'search', queryText: 'sharbati atta', productId: '', productName: '' },
      { id: 'evt_demo_6', eventType: 'search', queryText: 'organic honey', productId: '', productName: '' },
      { id: 'evt_demo_7', eventType: 'view', queryText: '', productId: 'prod_desi_ghee', productName: 'A2 Bilona Desi Cow Ghee' },
      { id: 'evt_demo_8', eventType: 'view', queryText: '', productId: 'prod_roasted_makhana', productName: 'Himalayan Salt Roasted Makhana' },
    ];

    for (const ev of demoEvents) {
      if (!existingEventIds.has(ev.id)) {
        batch.set(doc(db, 'demandEvents', ev.id), {
          eventType: ev.eventType,
          queryText: ev.queryText,
          productId: ev.productId,
          productName: ev.productName,
          actorUid: adminUid,
          isDemoEvent: true,
          createdAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'demoSeed');
  }
}
