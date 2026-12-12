import type {
  BusinessSuggestion,
  DemandEvent,
  Order,
  PricingAnalysis,
  PricingRecord,
  Product,
  ProductWithPricing,
} from '../types';

export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}

export function analyzeProductPricing(
  product: Pick<Product, 'name' | 'sellingPrice' | 'mrp' | 'stock' | 'lowStockThreshold' | 'soldCount' | 'viewsCount'>,
  pricing: PricingRecord | null,
  defaultMinMarginPct = 15
): PricingAnalysis {
  const sellingPrice = Number(product.sellingPrice) || 0;
  const mrp = Math.max(sellingPrice, Number(product.mrp) || sellingPrice);

  if (!pricing || pricing.purchasePrice <= 0) {
    return {
      purchasePrice: 0,
      sellingPrice,
      mrp,
      grossProfit: 0,
      profitMarginPct: 0,
      markupPct: 0,
      minMarginPct: defaultMinMarginPct,
      minSafeSellingPrice: sellingPrice,
      competitorPrice: 0,
      isCompetitorDemo: true,
      competitorDiff: null,
      recommendedPrice: sellingPrice,
      projectedMarginAtRecommended: 0,
      projectedProfitAtRecommended: 0,
      status: 'unconfigured',
      statusLabel: 'Cost Add Karein',
      explanationHinglish:
        'Is product ka Purchase Price abhi add nahi hua hai. Cost dalte hi sahi margin aur behtar price suggestion dikhega.',
      actionTipHinglish: 'Purchase cost enter karein',
      marginFloorWarning: null,
    };
  }

  const purchasePrice = Number(pricing.purchasePrice);
  const minMarginPct = Math.min(85, Math.max(1, Number(pricing.minMarginPct ?? defaultMinMarginPct)));
  const competitorPrice = Number(pricing.competitorPrice || 0);
  const isCompetitorDemo = Boolean(pricing.isCompetitorDemo);
  const compLabel = isCompetitorDemo ? 'Demo Competitor' : 'Competitor';

  const grossProfit = round2(sellingPrice - purchasePrice);
  const profitMarginPct = sellingPrice > 0 ? round2((grossProfit / sellingPrice) * 100) : 0;
  const markupPct = purchasePrice > 0 ? round2((grossProfit / purchasePrice) * 100) : 0;

  // Selling Price needed so that (SP - CP) / SP >= minMarginPct / 100
  const minSafeSellingPrice = Math.ceil(purchasePrice / (1 - minMarginPct / 100));
  const competitorDiff = competitorPrice > 0 ? round2(sellingPrice - competitorPrice) : null;

  let recommendedPrice = sellingPrice;
  let status: PricingAnalysis['status'] = 'optimal';
  let statusLabel = 'Sahi Price';
  let explanationHinglish = '';
  let actionTipHinglish = 'Current price hold karein';
  let marginFloorWarning: string | null = null;

  // MRP ceiling protection check
  if (minSafeSellingPrice > mrp) {
    marginFloorWarning = `Alert: ${minMarginPct}% minimum margin ke liye ₹${minSafeSellingPrice} chahiye, jo MRP ₹${mrp} se zyada hai. Supplier se kharid rate kam karwayein.`;
  }

  // Case 1: Below Minimum Acceptable Margin (HIGHEST PRIORITY PROTECTION)
  if (profitMarginPct < minMarginPct) {
    status = 'low_margin';
    statusLabel = 'Margin Kam Hai';

    if (competitorPrice > 0 && competitorPrice < minSafeSellingPrice) {
      recommendedPrice = Math.min(mrp, minSafeSellingPrice);
      marginFloorWarning = `${compLabel} ka price ₹${competitorPrice} aapke minimum safe price ₹${minSafeSellingPrice} se neeche hai. Loss se bachne ke liye isse neeche price recommend nahi kiya gaya.`;
      explanationHinglish = `Aapka abhi ka margin ${profitMarginPct}% hai, jo aapke ${minMarginPct}% minimum limit se kam hai. ${compLabel} ₹${competitorPrice} mein bech raha hai, lekin us price par aapka margin safe nahi rahega. Kam se kam ₹${recommendedPrice} rakhein aur combo deal se customers ko value dein.`;
      actionTipHinglish = `Price ₹${recommendedPrice} set karein`;
    } else {
      const targetPrice =
        competitorPrice > 0
          ? Math.max(minSafeSellingPrice, Math.min(mrp, Math.round(competitorPrice - 1)))
          : Math.min(mrp, minSafeSellingPrice);
      recommendedPrice = Math.min(mrp, Math.max(minSafeSellingPrice, targetPrice));
      explanationHinglish = `Aapka current profit sirf ₹${grossProfit} (${profitMarginPct}%) hai, jo aapke ${minMarginPct}% target se kam hai. Selling price ₹${recommendedPrice} karne par aapka minimum margin surakshit rahega${competitorPrice > 0 ? ` aur aap ${compLabel} (₹${competitorPrice}) ke barabar ya usse saste rahenge` : ''}.`;
      actionTipHinglish = `₹${recommendedPrice} par update karein`;
    }
  }
  // Case 2: Overpriced compared to competitor (> 5% higher)
  else if (competitorPrice > 0 && sellingPrice > competitorPrice * 1.05) {
    status = 'overpriced';
    statusLabel = 'Competitor Se Mehanga';

    if (competitorPrice >= minSafeSellingPrice) {
      recommendedPrice = Math.max(minSafeSellingPrice, Math.round(competitorPrice - 1));
      const newMargin = round2(((recommendedPrice - purchasePrice) / recommendedPrice) * 100);
      explanationHinglish = `Aapka price ₹${sellingPrice}, ${compLabel} (₹${competitorPrice}) se ₹${round2(sellingPrice - competitorPrice)} zyada hai. Price ₹${recommendedPrice} rakhne par bhi aapko ${newMargin}% safe margin milega aur grahak competitor ke paas nahi jayenge.`;
      actionTipHinglish = `Competitive price ₹${recommendedPrice} karein`;
    } else {
      recommendedPrice = Math.max(minSafeSellingPrice, Math.min(sellingPrice, Math.round(minSafeSellingPrice * 1.02)));
      marginFloorWarning = `${compLabel} (₹${competitorPrice}) aapke ${minMarginPct}% safe floor (₹${minSafeSellingPrice}) se sasta hai. Minimum margin protect karne ke liye price ₹${minSafeSellingPrice} se kam nahi sujhaya gaya.`;
      explanationHinglish = `Aapka price ${compLabel} (₹${competitorPrice}) se zyada hai, par ₹${minSafeSellingPrice} se neeche bechne par aapka ${minMarginPct}% margin toot jayega. ₹${recommendedPrice} rakhein ya combo pack offer banayein.`;
      actionTipHinglish = `Safe floor ₹${recommendedPrice} rakhein`;
    }
  }
  // Case 3: Significantly cheaper than competitor (> 8% lower) -> room to grow profit
  else if (competitorPrice > 0 && sellingPrice < competitorPrice * 0.92 && profitMarginPct < 35) {
    status = 'opportunity';
    statusLabel = 'Munafa Badhayein';
    const smartLift = Math.min(mrp, Math.max(sellingPrice + 2, Math.round(competitorPrice * 0.97)));
    recommendedPrice = smartLift;
    const extraPerUnit = round2(recommendedPrice - sellingPrice);
    explanationHinglish = `Aap ${compLabel} (₹${competitorPrice}) se ₹${round2(competitorPrice - sellingPrice)} sasta bech rahe hain. Agar aap price ₹${recommendedPrice} kar dein, toh bhi aap competitor se saste rahenge aur har pack par ₹${extraPerUnit} extra munafa hoga.`;
    actionTipHinglish = `₹${recommendedPrice} (+₹${extraPerUnit}/unit) karein`;
  }
  // Case 4: Balanced & Healthy
  else {
    status = 'optimal';
    statusLabel = 'Sahi Price';
    recommendedPrice = sellingPrice;
    explanationHinglish = `Badhiya! ₹${sellingPrice} par aapko ₹${grossProfit} (${profitMarginPct}%) ka munafa mil raha hai, jo aapke ${minMarginPct}% minimum margin se upar hai${competitorPrice > 0 ? ` aur ${compLabel} (₹${competitorPrice}) ke muqable bilkul competitive hai` : ''}.`;
    actionTipHinglish = 'Price perfect hai';
  }

  const projectedProfitAtRecommended = round2(recommendedPrice - purchasePrice);
  const projectedMarginAtRecommended =
    recommendedPrice > 0 ? round2((projectedProfitAtRecommended / recommendedPrice) * 100) : 0;

  return {
    purchasePrice,
    sellingPrice,
    mrp,
    grossProfit,
    profitMarginPct,
    markupPct,
    minMarginPct,
    minSafeSellingPrice,
    competitorPrice,
    isCompetitorDemo,
    competitorDiff,
    recommendedPrice,
    projectedMarginAtRecommended,
    projectedProfitAtRecommended,
    status,
    statusLabel,
    explanationHinglish,
    actionTipHinglish,
    marginFloorWarning,
  };
}

export function generateBusinessSuggestions(
  items: ProductWithPricing[],
  orders: Order[],
  demandEvents: DemandEvent[],
  defaultMinMarginPct: number
): BusinessSuggestion[] {
  const suggestions: BusinessSuggestion[] = [];

  const analyses = items.map((item) => ({
    item,
    analysis: analyzeProductPricing(item, item.pricing, defaultMinMarginPct),
  }));

  const lowMarginItems = analyses.filter((a) => a.analysis.status === 'low_margin');
  if (lowMarginItems.length > 0) {
    const names = lowMarginItems
      .slice(0, 2)
      .map((x) => x.item.name)
      .join(', ');
    suggestions.push({
      id: 'sug-low-margin',
      priority: 'high',
      category: 'pricing',
      title: `${lowMarginItems.length} products ka profit margin target se kam hai`,
      detail: `${names}${lowMarginItems.length > 2 ? ' aur anya items' : ''} par munafa minimum limit se neeche hai. Smart Pricing tab mein recommended price apply karein.`,
      actionLabel: 'Smart Pricing Dekhein',
      targetTab: 'pricing',
    });
  }

  const lowStockItems = items.filter((p) => p.stock <= p.lowStockThreshold && p.isActive);
  if (lowStockItems.length > 0) {
    const first = lowStockItems[0];
    suggestions.push({
      id: 'sug-low-stock',
      priority: 'high',
      category: 'stock',
      title: `Stock Kam Hai! ${lowStockItems.length} items jaldi khatam hone wale hain`,
      detail: `${first.name} mein sirf ${first.stock} ${first.unit} bache hain. Supplier ko aaj hi restock order bhejein taaki customer order miss na ho.`,
      actionLabel: 'Stock Update Karein',
      targetTab: 'products',
    });
  }

  const opportunityItems = analyses.filter((a) => a.analysis.status === 'opportunity');
  if (opportunityItems.length > 0) {
    const top = opportunityItems[0];
    const diff = round2(top.analysis.recommendedPrice - top.item.sellingPrice);
    suggestions.push({
      id: 'sug-profit-lift',
      priority: 'medium',
      category: 'pricing',
      title: `${top.item.name} par ₹${diff}/pack extra munafe ka mauka`,
      detail: `Demo competitor price se compare karne par aapka rate kaafi kam hai. Price ₹${top.analysis.recommendedPrice} karne par bhi aap saste rahenge.`,
      actionLabel: 'Price Review Karein',
      targetTab: 'pricing',
    });
  }

  const highInterestLowSales = items.filter((p) => p.viewsCount >= 15 && p.soldCount <= 4);
  if (highInterestLowSales.length > 0) {
    const topInterest = highInterestLowSales[0];
    suggestions.push({
      id: 'sug-views-vs-sales',
      priority: 'medium',
      category: 'demand',
      title: `${topInterest.name} ko grahak dekh rahe hain, par kharid kam rahe hain`,
      detail: `${topInterest.viewsCount} product views (interest) ke mukable sirf ${topInterest.soldCount} confirmed sales hui hain. Chhota combo offer ya trial discount try karein.`,
      actionLabel: 'Offer Banayein',
      targetTab: 'offers',
    });
  }

  const slowMoving = items.filter((p) => p.stock >= 20 && p.soldCount <= 3 && p.isActive);
  if (slowMoving.length > 0) {
    suggestions.push({
      id: 'sug-slow-moving',
      priority: 'medium',
      category: 'offers',
      title: `${slowMoving.length} slow-moving items ka stock atka hua hai`,
      detail: `${slowMoving[0].name} (${slowMoving[0].stock} units stock) dheere bik raha hai. Is par flat discount ya popular item ke saath combo deal lagayein.`,
      actionLabel: 'Demand Insights Dekhein',
      targetTab: 'insights',
    });
  }

  const searchCounts = new Map<string, number>();
  demandEvents
    .filter((e) => e.eventType === 'search' && e.queryText.trim())
    .forEach((e) => {
      const q = e.queryText.trim().toLowerCase();
      searchCounts.set(q, (searchCounts.get(q) || 0) + 1);
    });
  const topSearch = Array.from(searchCounts.entries()).sort((a, b) => b[1] - a[1])[0];
  if (topSearch) {
    suggestions.push({
      id: 'sug-top-search',
      priority: 'positive',
      category: 'demand',
      title: `Grahak sabse zyada "${topSearch[0]}" search kar rahe hain`,
      detail: `Digital Dukaan par "${topSearch[0]}" ${topSearch[1]} baar search hua hai. Is category ke items hamesha in-stock aur front par rakhein.`,
      actionLabel: 'Insights Kholo',
      targetTab: 'insights',
    });
  }

  const pendingOrders = orders.filter((o) => o.status === 'new' || o.status === 'confirmed');
  if (pendingOrders.length > 0) {
    suggestions.push({
      id: 'sug-pending-orders',
      priority: 'high',
      category: 'stock',
      title: `${pendingOrders.length} active customer orders packing/delivery ke liye pending hain`,
      detail: 'Samay par order status update karne se local grahakon ka bharosa badhta hai.',
      actionLabel: 'Orders Manage Karein',
      targetTab: 'orders',
    });
  }

  return suggestions.slice(0, 6);
}
