import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  CheckCircle2,
  Clock,
  MapPin,
  Navigation,
  Scale,
  ShoppingBag,
  Sparkles,
  Store,
} from 'lucide-react';
import { formatINR } from '../../lib/pricingEngine';
import type { CartItem, Product, ShopProfile } from '../../types';
import { ProductVisual } from '../ProductVisual';

interface CustomerShopComparePanelProps {
  shopProfile: ShopProfile;
  products: Product[];
  cart: CartItem[];
  selectedProductId: string;
  onSelectProductId: (id: string) => void;
  onAddToCart: (product: Product) => void;
}

interface AreaPreset {
  id: string;
  label: string;
  distancesKm: {
    thisShop: number;
    megaMart: number;
    quickApp: number;
    wholesaleMall: number;
  };
}

const LOCALITY_PRESETS: AreaPreset[] = [
  {
    id: 'sec18',
    label: 'Indirapuram Sector 18 (Paas Hi)',
    distancesKm: { thisShop: 0.4, megaMart: 1.9, quickApp: 2.6, wholesaleMall: 4.4 },
  },
  {
    id: 'shipra',
    label: 'Shipra Sun City',
    distancesKm: { thisShop: 0.7, megaMart: 2.1, quickApp: 2.8, wholesaleMall: 4.8 },
  },
  {
    id: 'nitikhand',
    label: 'Niti Khand 1 & 2',
    distancesKm: { thisShop: 0.9, megaMart: 2.4, quickApp: 3.1, wholesaleMall: 5.1 },
  },
  {
    id: 'vaishali',
    label: 'Vaishali Metro Area',
    distancesKm: { thisShop: 1.5, megaMart: 2.8, quickApp: 3.4, wholesaleMall: 5.6 },
  },
  {
    id: 'kaushambi',
    label: 'Kaushambi',
    distancesKm: { thisShop: 1.9, megaMart: 3.3, quickApp: 3.9, wholesaleMall: 6.0 },
  },
];

// Deterministic realistic shop pricing multipliers (Demo Data for transparent customer comparison)
function estimateShopItemPrice(product: Product, shopKey: 'thisShop' | 'megaMart' | 'quickApp' | 'wholesaleMall'): number {
  if (shopKey === 'thisShop') return product.sellingPrice;
  const seed = product.name.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  if (shopKey === 'megaMart') {
    const pct = 1.04 + (seed % 5) * 0.015; // 4% to 10% higher
    return Math.min(product.mrp, Math.round(product.sellingPrice * pct));
  }
  if (shopKey === 'quickApp') {
    const pct = 1.07 + (seed % 5) * 0.018; // 7% to 14% higher
    return Math.min(product.mrp + 5, Math.round(product.sellingPrice * pct));
  }
  // Wholesale Mall: slightly lower shelf price on some items, but far away with travel + parking cost
  const pct = 0.97 + (seed % 4) * 0.015;
  return Math.max(10, Math.round(product.sellingPrice * pct));
}

export function CustomerShopComparePanel({
  shopProfile,
  products,
  cart,
  selectedProductId,
  onSelectProductId,
  onAddToCart,
}: CustomerShopComparePanelProps) {
  const [areaId, setAreaId] = useState<string>(LOCALITY_PRESETS[0].id);
  const [compareScope, setCompareScope] = useState<'product' | 'cart'>('product');

  const activeProducts = useMemo(() => products.filter((p) => p.isActive), [products]);
  const selectedProduct = useMemo(
    () => activeProducts.find((p) => p.id === selectedProductId) || activeProducts[0] || null,
    [activeProducts, selectedProductId]
  );

  const area = useMemo(
    () => LOCALITY_PRESETS.find((a) => a.id === areaId) || LOCALITY_PRESETS[0],
    [areaId]
  );

  const effectiveScope = compareScope === 'cart' && cart.length > 0 ? 'cart' : 'product';

  const shopComparisons = useMemo(() => {
    if (!selectedProduct) return [];

    const calcBasketPrice = (shopKey: 'thisShop' | 'megaMart' | 'quickApp' | 'wholesaleMall') => {
      if (effectiveScope === 'cart' && cart.length > 0) {
        return Math.round(
          cart.reduce((sum, ci) => sum + estimateShopItemPrice(ci.product, shopKey) * ci.quantity, 0)
        );
      }
      return estimateShopItemPrice(selectedProduct, shopKey);
    };

    const thisShopPrice = calcBasketPrice('thisShop');
    const thisShopFee =
      effectiveScope === 'cart' && thisShopPrice >= shopProfile.freeDeliveryMinOrder ? 0 : 0; // Store pickup ₹0 or local walk

    const rows = [
      {
        key: 'thisShop' as const,
        name: shopProfile.shopName,
        tag: 'Aapki Local Dukaan',
        isThisShop: true,
        distanceKm: area.distancesKm.thisShop,
        timeMin: Math.max(5, Math.round(area.distancesKm.thisShop * 8)),
        itemPrice: thisShopPrice,
        extraFee: thisShopFee,
        extraFeeLabel:
          effectiveScope === 'cart' && thisShopPrice >= shopProfile.freeDeliveryMinOrder
            ? 'FREE Home Delivery'
            : '₹0 Pickup / Walk',
      },
      {
        key: 'megaMart' as const,
        name: 'Shree Ganesh Mega Mart',
        tag: 'Demo Nearby Shop',
        isThisShop: false,
        distanceKm: area.distancesKm.megaMart,
        timeMin: Math.round(area.distancesKm.megaMart * 7),
        itemPrice: calcBasketPrice('megaMart'),
        extraFee: Math.round(area.distancesKm.megaMart * 10),
        extraFeeLabel: 'Auto / Petrol Kharch',
      },
      {
        key: 'quickApp' as const,
        name: 'QuickBasket 10-Min App',
        tag: 'Demo Online App',
        isThisShop: false,
        distanceKm: area.distancesKm.quickApp,
        timeMin: 18,
        itemPrice: calcBasketPrice('quickApp'),
        extraFee: 29,
        extraFeeLabel: 'Delivery + Handling Fee',
      },
      {
        key: 'wholesaleMall' as const,
        name: 'City Bazaar Wholesale Mall',
        tag: 'Demo Distant Mall',
        isThisShop: false,
        distanceKm: area.distancesKm.wholesaleMall,
        timeMin: Math.round(area.distancesKm.wholesaleMall * 5.5),
        itemPrice: calcBasketPrice('wholesaleMall'),
        extraFee: Math.round(area.distancesKm.wholesaleMall * 10 + 10),
        extraFeeLabel: 'Petrol + Parking Kharch',
      },
    ].map((r) => ({
      ...r,
      effectiveTotal: r.itemPrice + r.extraFee,
    }));

    return rows.sort((a, b) => a.effectiveTotal - b.effectiveTotal);
  }, [selectedProduct, effectiveScope, cart, area, shopProfile]);

  const bestRow = shopComparisons[0];
  const secondBestRow = shopComparisons[1];
  const thisShopRow = shopComparisons.find((r) => r.isThisShop);
  const highestOtherTotal = Math.max(
    ...shopComparisons.filter((r) => !r.isThisShop).map((r) => r.effectiveTotal),
    0
  );
  const maxSavingsVsOthers =
    thisShopRow && highestOtherTotal > thisShopRow.effectiveTotal
      ? highestOtherTotal - thisShopRow.effectiveTotal
      : 0;
  const maxDistance = Math.max(...shopComparisons.map((r) => r.distanceKm), 1);

  if (!selectedProduct) return null;

  return (
    <section id="dukaan-compare" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-14">
      <div className="bg-white border-2 border-teal-200/90 rounded-3xl overflow-hidden shadow-sm">
        {/* Vibrant Header */}
        <div className="bg-gradient-to-r from-[#0F766E] via-[#0D9488] to-[#0F766E] p-6 sm:p-7 text-white">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold text-amber-300 inline-flex items-center gap-1.5">
                <Scale className="w-3.5 h-3.5" />
                Customer Smart Bachat Tool · Demo Comparison Data
              </p>
              <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight">
                Dusri Dukaan, Distance aur Asli Bachat Compare Karein
              </h2>
              <p className="mt-1 text-sm text-teal-100 max-w-2xl">
                Sirf product ka rate nahi — aane-jaane ka petrol, parking aur delivery fee jodkar dekhein kaunsi dukaan aapke liye sabse zyada profitable hai!
              </p>
            </div>

            {/* Area Selector */}
            <div className="bg-white/15 backdrop-blur-xs border border-white/25 rounded-2xl p-3.5 min-w-[240px]">
              <label className="block text-[11px] font-bold text-amber-200 mb-1">
                Aapka Area / Locality Chunein
              </label>
              <div className="flex items-center gap-2">
                <Navigation className="w-4 h-4 text-amber-300 shrink-0" />
                <select
                  value={areaId}
                  onChange={(e) => setAreaId(e.target.value)}
                  className="w-full bg-white text-slate-900 text-xs font-bold px-2.5 py-2 rounded-lg cursor-pointer"
                >
                  {LOCALITY_PRESETS.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Mode Switch + Product Selector */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-orange-100">
            <div className="flex items-center gap-1.5 p-1 bg-orange-50 rounded-xl self-start">
              <button
                type="button"
                onClick={() => setCompareScope('product')}
                className={`px-3.5 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  effectiveScope === 'product'
                    ? 'bg-white text-[#EA580C] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Product Compare Karein
              </button>
              <button
                type="button"
                disabled={cart.length === 0}
                onClick={() => setCompareScope('cart')}
                className={`px-3.5 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer disabled:opacity-50 ${
                  effectiveScope === 'cart'
                    ? 'bg-white text-[#0F766E] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Mera Poora Cart Compare ({cart.length})
              </button>
            </div>

            {effectiveScope === 'product' && (
              <div className="flex items-center gap-3 flex-1 md:max-w-md">
                <ProductVisual
                  imageUrl={selectedProduct.imageUrl}
                  name={selectedProduct.name}
                  category={selectedProduct.category}
                  unit={selectedProduct.unit}
                  compact
                  className="w-14 h-11 rounded-xl shrink-0 border border-orange-200"
                />
                <div className="flex-1 min-w-0">
                  <label className="block text-[11px] font-bold text-slate-500">
                    Kaunsa Product Compare Karna Hai?
                  </label>
                  <select
                    value={selectedProduct.id}
                    onChange={(e) => onSelectProductId(e.target.value)}
                    className="mt-0.5 w-full px-3 py-2 text-xs font-bold text-slate-900 border border-slate-300 rounded-xl bg-white cursor-pointer"
                  >
                    {activeProducts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.unit}) — {formatINR(p.sellingPrice)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </div>

          {/* Customer Profit Highlight Banner */}
          {thisShopRow && bestRow && (
            <div className="p-4 rounded-2xl bg-gradient-to-r from-orange-50 via-amber-50 to-teal-50 border border-orange-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <Sparkles className="w-5 h-5 text-[#EA580C] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-extrabold text-slate-900">
                    {bestRow.isThisShop
                      ? `Sabse Zyada Fayda: ${shopProfile.shopName} par aapki up to ${formatINR(maxSavingsVsOthers)} tak bachat ho rahi hai!`
                      : `${bestRow.name} thoda sasta hai, par ${shopProfile.shopName} sirf ${thisShopRow.distanceKm} km door hai (${thisShopRow.timeMin} min)!`}
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {secondBestRow && bestRow.isThisShop
                      ? `Agli sabse sasti shop (${secondBestRow.name}) se bhi ${formatINR(
                          secondBestRow.effectiveTotal - bestRow.effectiveTotal
                        )} kam total kharch aur ${Math.max(0, secondBestRow.timeMin - bestRow.timeMin)} min kam samay!`
                      : 'Door ke mall/apps par delivery aur petrol kharch jodkar total bill badh jata hai.'}
                  </p>
                </div>
              </div>

              {effectiveScope === 'product' && (
                <button
                  type="button"
                  onClick={() => onAddToCart(selectedProduct)}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-gradient-to-r from-[#EA580C] to-[#F59E0B] hover:from-[#DC4E07] hover:to-[#D97706] rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" />
                  Best Rate par Cart Mein Add Karein
                </button>
              )}
            </div>
          )}

          {/* 4 Nearby Shops Comparison Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {shopComparisons.map((shop, idx) => {
              const isWinner = idx === 0;
              const diffFromBest = shop.effectiveTotal - (bestRow?.effectiveTotal || shop.effectiveTotal);
              const distWidth = Math.max(12, Math.round((shop.distanceKm / maxDistance) * 100));

              return (
                <motion.div
                  key={shop.key}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, delay: idx * 0.04 }}
                  className={`rounded-2xl p-4 flex flex-col justify-between gap-4 border-2 transition-all ${
                    shop.isThisShop
                      ? 'bg-gradient-to-b from-teal-50/90 to-white border-[#0F766E] shadow-sm'
                      : 'bg-white border-slate-200'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p
                          className={`text-[11px] font-bold ${
                            shop.isThisShop ? 'text-[#0F766E]' : 'text-slate-500'
                          }`}
                        >
                          {shop.tag}
                        </p>
                        <h3 className="text-sm font-extrabold text-slate-900 mt-0.5 leading-snug">
                          {shop.name}
                        </h3>
                      </div>
                      {isWinner && (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                      )}
                    </div>

                    {/* Distance & Travel Time */}
                    <div className="mt-3 space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#EA580C]" />
                          <span className="font-mono tabular-nums">{shop.distanceKm} km</span>
                        </span>
                        <span className="inline-flex items-center gap-1 text-slate-500">
                          <Clock className="w-3.5 h-3.5" />
                          <span className="font-mono tabular-nums">~{shop.timeMin} min</span>
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            shop.isThisShop ? 'bg-[#0F766E]' : 'bg-amber-400'
                          }`}
                          style={{ width: `${distWidth}%` }}
                        />
                      </div>
                    </div>

                    {/* Price + Travel/Delivery Breakdown */}
                    <div className="mt-4 pt-3 border-t border-slate-100 space-y-1.5 text-xs">
                      <div className="flex justify-between text-slate-600">
                        <span>{effectiveScope === 'cart' ? 'Cart Samaan' : 'Product Rate'}</span>
                        <span className="font-mono tabular-nums font-bold text-slate-900">
                          {formatINR(shop.itemPrice)}
                        </span>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span className="truncate pr-2">{shop.extraFeeLabel}</span>
                        <span
                          className={`font-mono tabular-nums font-semibold ${
                            shop.extraFee === 0 ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {shop.extraFee === 0 ? '₹0' : `+${formatINR(shop.extraFee)}`}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Effective Total Footer */}
                  <div className="pt-3 border-t border-slate-200">
                    <div className="flex items-baseline justify-between">
                      <span className="text-xs font-bold text-slate-700">Total Asli Kharch</span>
                      <span className="text-lg font-extrabold font-mono tabular-nums text-slate-900">
                        {formatINR(shop.effectiveTotal)}
                      </span>
                    </div>
                    <p
                      className={`mt-1 text-[11px] font-bold ${
                        isWinner ? 'text-[#0F766E]' : 'text-rose-600'
                      }`}
                    >
                      {isWinner
                        ? 'Sabse Profitable & Paas Choice!'
                        : `+${formatINR(diffFromBest)} zyada kharch padega`}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>

          <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
            <Store className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            Note: Aas-paas ki dusri shops ke rates, distances aur travel kharch demonstration ke liye sample (Demo Data) hain taaki customer sahi bachat aur distance ka andaza laga sake.
          </p>
        </div>
      </div>
    </section>
  );
}
