import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Calculator,
  CheckCircle2,
  IndianRupee,
  RefreshCw,
  Scale,
  ShieldAlert,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { analyzeProductPricing, formatINR, round2 } from '../../lib/pricingEngine';
import type { DemandEvent, Order, PricingAnalysis, PricingRecord, ProductWithPricing } from '../../types';
import { ProductVisual } from '../ProductVisual';

interface PricingIntelligenceViewProps {
  shopName: string;
  products: ProductWithPricing[];
  orders: Order[];
  demandEvents: DemandEvent[];
  defaultMinMarginPct: number;
  onApplyRecommended: (product: ProductWithPricing, newPrice: number) => Promise<void>;
  onUpdateBenchmark: (
    product: ProductWithPricing,
    updates: Partial<
      Pick<
        PricingRecord,
        'purchasePrice' | 'minMarginPct' | 'competitorPrice' | 'competitorSource' | 'isCompetitorDemo' | 'supplierName'
      >
    >
  ) => Promise<void>;
  onNotify: (message: string, tone?: 'success' | 'error') => void;
}

interface AiAdviceResult {
  headline: string;
  suggestions: {
    title: string;
    action: string;
    reason: string;
    priority: string;
  }[];
}

export function PricingIntelligenceView({
  shopName,
  products,
  orders,
  demandEvents,
  defaultMinMarginPct,
  onApplyRecommended,
  onUpdateBenchmark,
  onNotify,
}: PricingIntelligenceViewProps) {
  // Interactive What-If Profit & Competitor Simulator (default ₹80 cost -> ₹100 selling = ₹20 profit / 20% margin)
  const [simPurchase, setSimPurchase] = useState(80);
  const [simSelling, setSimSelling] = useState(100);
  const [simMrp, setSimMrp] = useState(125);
  const [simMinMargin, setSimMinMargin] = useState(15);
  const [simCompetitor, setSimCompetitor] = useState(106);

  const [statusFilter, setStatusFilter] = useState<'all' | 'low_margin' | 'overpriced' | 'opportunity' | 'optimal'>('all');
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [justAppliedId, setJustAppliedId] = useState<string | null>(null);
  const [editingBenchmarkId, setEditingBenchmarkId] = useState<string | null>(null);
  const [benchForm, setBenchForm] = useState({
    purchasePrice: '',
    minMarginPct: '',
    competitorPrice: '',
    competitorSource: '',
    isCompetitorDemo: true,
  });

  // Server-side Gemini AI Pricing Advisor
  const [aiLoading, setAiLoading] = useState(false);
  const [aiAdvice, setAiAdvice] = useState<AiAdviceResult | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  const simAnalysis: PricingAnalysis = useMemo(() => {
    return analyzeProductPricing(
      {
        name: 'Sample Product',
        sellingPrice: simSelling,
        mrp: Math.max(simMrp, simSelling),
        stock: 20,
        lowStockThreshold: 5,
        soldCount: 10,
        viewsCount: 25,
      },
      {
        id: 'sim',
        productId: 'sim',
        purchasePrice: simPurchase,
        minMarginPct: simMinMargin,
        competitorPrice: simCompetitor,
        competitorSource: 'Demo Competitor Rate',
        isCompetitorDemo: true,
        supplierName: 'Local Mandi',
      },
      defaultMinMarginPct
    );
  }, [simPurchase, simSelling, simMrp, simMinMargin, simCompetitor, defaultMinMarginPct]);

  const analyzedRows = useMemo(() => {
    return products.map((product) => ({
      product,
      analysis: analyzeProductPricing(product, product.pricing, defaultMinMarginPct),
    }));
  }, [products, defaultMinMarginPct]);

  const counts = useMemo(() => {
    return {
      low_margin: analyzedRows.filter((r) => r.analysis.status === 'low_margin').length,
      overpriced: analyzedRows.filter((r) => r.analysis.status === 'overpriced').length,
      opportunity: analyzedRows.filter((r) => r.analysis.status === 'opportunity').length,
      optimal: analyzedRows.filter((r) => r.analysis.status === 'optimal').length,
    };
  }, [analyzedRows]);

  const filteredRows = useMemo(() => {
    if (statusFilter === 'all') return analyzedRows;
    return analyzedRows.filter((r) => r.analysis.status === statusFilter);
  }, [analyzedRows, statusFilter]);

  const avgMargin = useMemo(() => {
    const valid = analyzedRows.filter((r) => r.analysis.purchasePrice > 0);
    if (valid.length === 0) return 0;
    return round2(valid.reduce((sum, r) => sum + r.analysis.profitMarginPct, 0) / valid.length);
  }, [analyzedRows]);

  async function handleApplyPrice(product: ProductWithPricing, recommendedPrice: number) {
    setApplyingId(product.id);
    try {
      await onApplyRecommended(product, recommendedPrice);
      setJustAppliedId(product.id);
      setTimeout(() => setJustAppliedId((cur) => (cur === product.id ? null : cur)), 2400);
      onNotify(`${product.name} ka naya rate ${formatINR(recommendedPrice)} set ho gaya (Digital Dukaan par bhi live)!`, 'success');
    } catch {
      onNotify('Price update nahi ho paya. Kripya dobara koshish karein.', 'error');
    } finally {
      setApplyingId(null);
    }
  }

  function startEditBenchmark(row: { product: ProductWithPricing; analysis: PricingAnalysis }) {
    setEditingBenchmarkId(row.product.id);
    setBenchForm({
      purchasePrice: String(row.product.pricing?.purchasePrice ?? Math.round(row.product.sellingPrice * 0.8)),
      minMarginPct: String(row.product.pricing?.minMarginPct ?? defaultMinMarginPct),
      competitorPrice: String(row.product.pricing?.competitorPrice ?? 0),
      competitorSource: row.product.pricing?.competitorSource || 'Demo Competitor (Local Market)',
      isCompetitorDemo: row.product.pricing?.isCompetitorDemo ?? true,
    });
  }

  async function handleSaveBenchmark(product: ProductWithPricing) {
    const purchasePrice = Number(benchForm.purchasePrice);
    const minMarginPct = Number(benchForm.minMarginPct);
    const competitorPrice = Number(benchForm.competitorPrice);

    if (!Number.isFinite(purchasePrice) || purchasePrice <= 0) {
      onNotify('Sahi Purchase Price dalein (₹1 se zyada).', 'error');
      return;
    }
    if (!Number.isFinite(minMarginPct) || minMarginPct < 1 || minMarginPct > 85) {
      onNotify('Minimum Margin 1% se 85% ke beech hona chahiye.', 'error');
      return;
    }

    try {
      await onUpdateBenchmark(product, {
        purchasePrice,
        minMarginPct,
        competitorPrice: Math.max(0, competitorPrice || 0),
        competitorSource: benchForm.competitorSource,
        isCompetitorDemo: benchForm.isCompetitorDemo,
      });
      setEditingBenchmarkId(null);
      onNotify(`${product.name} ka cost aur competitor comparison update ho gaya.`, 'success');
    } catch {
      onNotify('Benchmark save nahi ho paya.', 'error');
    }
  }

  async function handleFetchAiAdvice() {
    if (analyzedRows.length === 0) {
      onNotify('Pehle kam se kam ek product add karein.', 'error');
      return;
    }
    setAiLoading(true);
    setAiError(null);
    try {
      const searchMap = new Map<string, number>();
      demandEvents
        .filter((e) => e.eventType === 'search' && e.queryText)
        .forEach((e) => {
          const q = e.queryText.toLowerCase();
          searchMap.set(q, (searchMap.get(q) || 0) + 1);
        });
      const topSearches = Array.from(searchMap.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([query, count]) => ({ query, count }));

      const totalRevenue = orders
        .filter((o) => o.status !== 'cancelled')
        .reduce((sum, o) => sum + o.totalAmount, 0);

      const res = await fetch('/api/ai/pricing-advice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shopName,
          totalRevenue,
          products: analyzedRows.map(({ product, analysis }) => ({
            name: product.name,
            category: product.category,
            purchasePrice: analysis.purchasePrice,
            sellingPrice: product.sellingPrice,
            mrp: product.mrp,
            minMarginPct: analysis.minMarginPct,
            currentMarginPct: analysis.profitMarginPct,
            competitorPrice: analysis.competitorPrice,
            isCompetitorDemo: analysis.isCompetitorDemo,
            stock: product.stock,
            lowStockThreshold: product.lowStockThreshold,
            soldCount: product.soldCount,
            viewsCount: product.viewsCount,
          })),
          topSearches,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'AI response error');
      setAiAdvice(data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'AI pricing advice load nahi ho paya.';
      setAiError(msg);
    } finally {
      setAiLoading(false);
    }
  }

  const sliderMax = Math.max(simMrp, simSelling, simCompetitor + 20, simPurchase + 30);

  return (
    <div className="space-y-8">
      {/* Vibrant Header Hero Strip */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        className="bg-gradient-to-r from-[#0F766E] via-[#0D9488] to-[#115E59] rounded-2xl p-6 sm:p-7 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-5 shadow-sm"
      >
        <div>
          <p className="text-xs font-semibold text-teal-100">
            VyapaarNiti Smart Pricing Engine · Apna Price vs Competitor Price
          </p>
          <h1 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight">
            Apne Price aur Competitor Rate ka Live Comparison
          </h1>
          <p className="mt-1.5 text-sm text-teal-50/90 max-w-2xl">
            Har product ka purchase cost, profit margin, minimum safe floor aur market competitor rate ek nazar mein dekhein aur 1-click mein behtar price set karein.
          </p>
        </div>
        <button
          type="button"
          onClick={handleFetchAiAdvice}
          disabled={aiLoading}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-[#0F766E] bg-white rounded-xl hover:bg-teal-50 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 shadow-xs cursor-pointer"
        >
          {aiLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-amber-500" />}
          {aiLoading ? 'AI Sujhav Ban Rahe Hain...' : 'AI Pricing Sujhav Lein'}
        </button>
      </motion.div>

      {/* Color-Coded Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Average Profit Margin',
            val: `${avgMargin}%`,
            sub: `Default min target: ${defaultMinMarginPct}%`,
            bg: 'bg-emerald-50/70 border-emerald-200',
            valCls: 'text-emerald-800',
          },
          {
            label: 'Margin Kam Hai (Alert)',
            val: String(counts.low_margin),
            sub: 'Min margin se neeche products',
            bg: counts.low_margin > 0 ? 'bg-rose-50/80 border-rose-200' : 'bg-white border-slate-200',
            valCls: counts.low_margin > 0 ? 'text-rose-700' : 'text-emerald-700',
          },
          {
            label: 'Competitor Se Mehange',
            val: String(counts.overpriced),
            sub: 'Demo market rate se >5% upar',
            bg: counts.overpriced > 0 ? 'bg-amber-50/80 border-amber-200' : 'bg-white border-slate-200',
            valCls: counts.overpriced > 0 ? 'text-amber-800' : 'text-slate-900',
          },
          {
            label: 'Extra Profit Mauka',
            val: String(counts.opportunity),
            sub: 'Jahan munafa badha sakte hain',
            bg: 'bg-indigo-50/70 border-indigo-200',
            valCls: 'text-indigo-800',
          },
        ].map((card, i) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, delay: i * 0.04 }}
            className={`border rounded-xl p-5 ${card.bg}`}
          >
            <p className="text-xs font-semibold text-slate-600">{card.label}</p>
            <p className={`mt-2 text-2xl sm:text-3xl font-bold font-mono tabular-nums ${card.valCls}`}>
              {card.val}
            </p>
            <p className="mt-1 text-xs text-slate-500">{card.sub}</p>
          </motion.div>
        ))}
      </div>

      {/* Optional Gemini AI Advice Card */}
      {aiError && (
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 text-sm text-rose-800 flex items-start gap-3">
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
          <p>{aiError}</p>
        </div>
      )}

      {aiAdvice && (
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white border border-teal-200 rounded-2xl p-6 shadow-xs"
        >
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-teal-100">
            <div>
              <p className="text-xs font-semibold text-[#0F766E]">VyapaarNiti AI Advisor</p>
              <h2 className="text-lg font-bold text-slate-900 mt-0.5">{aiAdvice.headline}</h2>
            </div>
            <button
              type="button"
              onClick={() => setAiAdvice(null)}
              className="text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              Band Karein
            </button>
          </div>
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
            {aiAdvice.suggestions.map((s, idx) => (
              <div key={idx} className="p-4 rounded-xl bg-teal-50/50 border border-teal-100">
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="font-semibold text-slate-900 text-sm">{s.title}</span>
                  <span className="font-mono uppercase text-[#0F766E] font-semibold">{s.priority}</span>
                </div>
                <p className="mt-1.5 text-sm text-slate-700">{s.reason}</p>
                <p className="mt-2 text-xs font-semibold text-[#0F766E]">Action: {s.action}</p>
              </div>
            ))}
          </div>
        </motion.section>
      )}

      {/* Interactive Profit & Competitor Price Simulator with Live Slider */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-5 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Calculator className="w-5 h-5 text-[#0F766E]" />
              Live Profit &amp; Competitor Simulator (Slider se Check Karein)
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Selling price slider ghumayein aur turant dekhein munafa, profit margin aur competitor ke saath farq.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setSimPurchase(80);
              setSimSelling(100);
              setSimMrp(125);
              setSimMinMargin(15);
              setSimCompetitor(106);
            }}
            className="text-xs font-semibold text-[#0F766E] hover:underline self-start sm:self-auto whitespace-nowrap cursor-pointer"
          >
            Example Reset (₹80 → ₹100)
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Inputs + Interactive Slider */}
          <div className="lg:col-span-6 space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
              <label className="block">
                <span className="text-xs font-semibold text-slate-600">Purchase Cost (₹)</span>
                <input
                  type="number"
                  min={1}
                  value={simPurchase}
                  onChange={(e) => setSimPurchase(Math.max(1, Number(e.target.value) || 0))}
                  className="mt-1.5 w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg bg-white"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-slate-600">Aapka Selling Price (₹)</span>
                <input
                  type="number"
                  min={1}
                  value={simSelling}
                  onChange={(e) => setSimSelling(Math.max(1, Number(e.target.value) || 0))}
                  className="mt-1.5 w-full px-3 py-2 text-sm font-mono tabular-nums font-bold text-[#0F766E] border-2 border-[#0F766E]/40 rounded-lg bg-teal-50/40"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-slate-600">Competitor Rate (₹ Demo)</span>
                <input
                  type="number"
                  min={0}
                  value={simCompetitor}
                  onChange={(e) => setSimCompetitor(Math.max(0, Number(e.target.value) || 0))}
                  className="mt-1.5 w-full px-3 py-2 text-sm font-mono tabular-nums font-semibold text-amber-800 border border-amber-300 rounded-lg bg-amber-50/40"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-slate-600">Min Safe Margin (%)</span>
                <input
                  type="number"
                  min={1}
                  max={80}
                  value={simMinMargin}
                  onChange={(e) => setSimMinMargin(Math.min(80, Math.max(1, Number(e.target.value) || 1)))}
                  className="mt-1.5 w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg bg-white"
                />
              </label>
              <label className="block col-span-2">
                <span className="text-xs font-semibold text-slate-600">MRP Ceiling (₹)</span>
                <input
                  type="number"
                  min={1}
                  value={simMrp}
                  onChange={(e) => setSimMrp(Math.max(1, Number(e.target.value) || 0))}
                  className="mt-1.5 w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg bg-white"
                />
              </label>
            </div>

            {/* Interactive Range Slider */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-2">
                <span>Selling Price Slider</span>
                <span className="font-mono text-[#0F766E]">Aapka Rate: {formatINR(simSelling)}</span>
              </div>
              <input
                type="range"
                min={simPurchase}
                max={sliderMax}
                value={simSelling}
                onChange={(e) => setSimSelling(Number(e.target.value))}
                className="w-full accent-[#0F766E] cursor-pointer"
              />
              <div className="flex justify-between text-[11px] font-mono text-slate-500 mt-1">
                <span>Cost {formatINR(simPurchase)}</span>
                <span>Safe Floor {formatINR(simAnalysis.minSafeSellingPrice)}</span>
                <span>Comp {formatINR(simCompetitor)}</span>
                <span>Max {formatINR(sliderMax)}</span>
              </div>
            </div>
          </div>

          {/* Right Live Output */}
          <div className="lg:col-span-6 bg-gradient-to-br from-slate-50 to-teal-50/40 border border-slate-200 rounded-xl p-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-4 border-b border-slate-200">
              <div>
                <p className="text-xs text-slate-500">Gross Profit</p>
                <p className={`mt-1 text-lg font-bold font-mono tabular-nums ${simAnalysis.grossProfit >= 0 ? 'text-slate-900' : 'text-rose-600'}`}>
                  {formatINR(simAnalysis.grossProfit)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Profit Margin</p>
                <p className={`mt-1 text-lg font-bold font-mono tabular-nums ${simAnalysis.profitMarginPct < simMinMargin ? 'text-rose-600' : 'text-emerald-700'}`}>
                  {simAnalysis.profitMarginPct}%
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Vs Competitor</p>
                <p
                  className={`mt-1 text-lg font-bold font-mono tabular-nums ${
                    simCompetitor > 0 && simSelling > simCompetitor
                      ? 'text-amber-700'
                      : 'text-emerald-700'
                  }`}
                >
                  {simCompetitor > 0
                    ? simSelling > simCompetitor
                      ? `+${formatINR(simSelling - simCompetitor)}`
                      : `−${formatINR(simCompetitor - simSelling)}`
                    : '—'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Behtar Price</p>
                <p className="mt-1 text-lg font-bold font-mono tabular-nums text-[#0F766E]">
                  {formatINR(simAnalysis.recommendedPrice)}
                </p>
              </div>
            </div>
            <div className="mt-4 text-sm text-slate-700 leading-relaxed">
              <p className="font-bold text-slate-900">{simAnalysis.statusLabel}</p>
              <p className="mt-1">{simAnalysis.explanationHinglish}</p>
              {simAnalysis.marginFloorWarning && (
                <p className="mt-2.5 p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800 flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{simAnalysis.marginFloorWarning}</span>
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Product-by-Product Competitor Price Comparison Cards */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="p-6 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Scale className="w-5 h-5 text-amber-600" />
              Apna Price vs Competitor Price — Har Product ka Poora Comparison
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Competitor prices jahan &ldquo;Demo Data&rdquo; likha hai wo sample market benchmarks hain. Aap &ldquo;Cost / Rate Edit&rdquo; se apna verified bazaar rate daal sakte hain.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl">
            {(
              [
                { key: 'all', label: `Sabhi (${analyzedRows.length})` },
                { key: 'low_margin', label: `Low Margin (${counts.low_margin})` },
                { key: 'overpriced', label: `Mehange (${counts.overpriced})` },
                { key: 'opportunity', label: `Profit Mauka (${counts.opportunity})` },
                { key: 'optimal', label: `Sahi Price (${counts.optimal})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  statusFilter === tab.key
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredRows.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-semibold text-slate-900">Is filter mein koi product nahi mila.</p>
            <p className="text-xs text-slate-500 mt-1">Dusra filter chunein ya naya product add karein.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {filteredRows.map(({ product, analysis }) => {
              const isEditing = editingBenchmarkId === product.id;
              const priceChanged = analysis.recommendedPrice !== product.sellingPrice;
              const wasJustApplied = justAppliedId === product.id;

              // Visual bar comparison math (Apna Selling Price vs Competitor Price)
              const maxPriceBar = Math.max(product.sellingPrice, analysis.competitorPrice, product.mrp, 1);
              const myWidthPct = Math.min(100, Math.round((product.sellingPrice / maxPriceBar) * 100));
              const compWidthPct =
                analysis.competitorPrice > 0
                  ? Math.min(100, Math.round((analysis.competitorPrice / maxPriceBar) * 100))
                  : 0;
              const compDiff = analysis.competitorDiff;

              return (
                <motion.div
                  key={product.id}
                  layout="position"
                  className={`p-5 sm:p-6 transition-colors ${
                    wasJustApplied ? 'bg-emerald-50/70' : 'hover:bg-slate-50/70'
                  }`}
                >
                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                    {/* Product Title & Status */}
                    <div className="xl:col-span-4 flex items-start gap-3.5">
                      <ProductVisual
                        imageUrl={product.imageUrl}
                        name={product.name}
                        category={product.category}
                        unit={product.unit}
                        compact
                        className="w-16 h-14 rounded-xl shrink-0 border border-slate-200"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span>{product.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono">{product.unit}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono">Stock: {product.stock}</span>
                        </div>
                        <h3 className="text-base font-bold text-slate-900 truncate mt-0.5">
                          {product.name}
                        </h3>
                        <div className="mt-1.5 flex items-center gap-2 text-xs font-semibold">
                          {analysis.status === 'low_margin' && (
                            <span className="text-rose-700 inline-flex items-center gap-1">
                              <AlertTriangle className="w-3.5 h-3.5" /> {analysis.statusLabel}
                            </span>
                          )}
                          {analysis.status === 'overpriced' && (
                            <span className="text-amber-700 inline-flex items-center gap-1">
                              <AlertTriangle className="w-3.5 h-3.5" /> {analysis.statusLabel}
                            </span>
                          )}
                          {analysis.status === 'opportunity' && (
                            <span className="text-indigo-700 inline-flex items-center gap-1">
                              <TrendingUp className="w-3.5 h-3.5" /> {analysis.statusLabel}
                            </span>
                          )}
                          {analysis.status === 'optimal' && (
                            <span className="text-emerald-700 inline-flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" /> {analysis.statusLabel}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Visual Apna Price vs Competitor Price Comparison Module */}
                    <div className="xl:col-span-5 space-y-3">
                      <div className="grid grid-cols-3 gap-3 text-xs">
                        <div>
                          <p className="text-slate-500">Purchase Cost</p>
                          <p className="mt-0.5 text-sm font-mono tabular-nums font-bold text-slate-800">
                            {analysis.purchasePrice > 0 ? formatINR(analysis.purchasePrice) : '—'}
                          </p>
                          <p className="text-[11px] text-slate-500">Safe floor {formatINR(analysis.minSafeSellingPrice)}</p>
                        </div>
                        <div>
                          <p className="text-slate-500">Aapka Price</p>
                          <p className="mt-0.5 text-sm font-mono tabular-nums font-bold text-[#0F766E]">
                            {formatINR(product.sellingPrice)}
                          </p>
                          <p
                            className={`text-[11px] font-mono font-semibold ${
                              analysis.profitMarginPct < analysis.minMarginPct ? 'text-rose-600' : 'text-emerald-700'
                            }`}
                          >
                            +{formatINR(analysis.grossProfit)} ({analysis.profitMarginPct}%)
                          </p>
                        </div>
                        <div>
                          <p className="text-slate-500">Competitor Rate</p>
                          <p className="mt-0.5 text-sm font-mono tabular-nums font-bold text-amber-800">
                            {analysis.competitorPrice > 0 ? formatINR(analysis.competitorPrice) : 'N/A'}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {analysis.competitorPrice > 0
                              ? analysis.isCompetitorDemo
                                ? 'Demo Data'
                                : 'Verified'
                              : 'Not set'}
                          </p>
                        </div>
                      </div>

                      {/* Side-by-Side Visual Comparison Bars */}
                      {analysis.competitorPrice > 0 && (
                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                          <div className="flex items-center justify-between text-[11px] font-semibold">
                            <span className="text-slate-600">
                              {product.pricing?.competitorSource || 'Demo Market Benchmark'}
                            </span>
                            {compDiff !== null && (
                              <span
                                className={`inline-flex items-center gap-0.5 font-mono ${
                                  compDiff > 0 ? 'text-amber-700' : 'text-emerald-700'
                                }`}
                              >
                                {compDiff > 0 ? (
                                  <>
                                    <ArrowUpRight className="w-3.5 h-3.5" /> Competitor se {formatINR(compDiff)} mehanga
                                  </>
                                ) : compDiff < 0 ? (
                                  <>
                                    <ArrowDownRight className="w-3.5 h-3.5" /> Competitor se {formatINR(Math.abs(compDiff))} sasta
                                  </>
                                ) : (
                                  'Competitor ke barabar'
                                )}
                              </span>
                            )}
                          </div>
                          <div className="space-y-1.5">
                            <div className="flex items-center gap-2 text-[11px]">
                              <span className="w-16 text-slate-600 font-medium shrink-0">Aapka</span>
                              <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-[#0F766E] rounded-full transition-all duration-300"
                                  style={{ width: `${myWidthPct}%` }}
                                />
                              </div>
                              <span className="w-12 text-right font-mono font-bold text-slate-800">
                                {formatINR(product.sellingPrice)}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-[11px]">
                              <span className="w-16 text-amber-800 font-medium shrink-0">Competitor</span>
                              <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-amber-500 rounded-full transition-all duration-300"
                                  style={{ width: `${compWidthPct}%` }}
                                />
                              </div>
                              <span className="w-12 text-right font-mono font-bold text-amber-800">
                                {formatINR(analysis.competitorPrice)}
                              </span>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Smart Recommendation & 1-Click Apply */}
                    <div className="xl:col-span-3 flex flex-col sm:flex-row xl:flex-col items-stretch sm:items-center xl:items-end justify-between gap-2.5">
                      <div className="xl:text-right">
                        <p className="text-xs font-medium text-slate-500">Behtar Price Suggestion</p>
                        <p className="mt-0.5 text-xl font-bold font-mono tabular-nums text-[#0F766E]">
                          {formatINR(analysis.recommendedPrice)}
                        </p>
                        <p className="text-[11px] text-slate-500 font-mono">
                          New margin: {analysis.projectedMarginAtRecommended}% ({formatINR(analysis.projectedProfitAtRecommended)})
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => (isEditing ? setEditingBenchmarkId(null) : startEditBenchmark({ product, analysis }))}
                          className="px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          {isEditing ? 'Cancel' : 'Cost / Rate Edit'}
                        </button>
                        {priceChanged ? (
                          <button
                            type="button"
                            disabled={applyingId === product.id}
                            onClick={() => handleApplyPrice(product, analysis.recommendedPrice)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F766E] rounded-lg hover:bg-[#0D655E] disabled:opacity-60 transition-colors whitespace-nowrap shadow-xs cursor-pointer"
                          >
                            <IndianRupee className="w-3.5 h-3.5" />
                            {applyingId === product.id ? 'Updating...' : `Apply ${formatINR(analysis.recommendedPrice)}`}
                          </button>
                        ) : (
                          <span className="text-xs font-semibold text-emerald-700 px-2 py-1.5">
                            {wasJustApplied ? 'Updated!' : 'Optimal Rate'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Hinglish Explanation */}
                  <div className="mt-4 pt-3.5 border-t border-slate-100 text-xs sm:text-sm text-slate-700 leading-relaxed space-y-1.5">
                    <p>
                      <span className="font-bold text-slate-900">Kyun yeh suggestion? </span>
                      {analysis.explanationHinglish}
                    </p>
                    {analysis.marginFloorWarning && (
                      <p className="text-rose-700 font-medium inline-flex items-start gap-1.5 text-xs">
                        <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{analysis.marginFloorWarning}</span>
                      </p>
                    )}
                  </div>

                  {/* Inline Benchmark Editor */}
                  {isEditing && (
                    <div className="mt-4 p-4 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
                      <label className="block">
                        <span className="text-xs font-semibold text-slate-600">Purchase Cost (₹)</span>
                        <input
                          type="number"
                          min={1}
                          value={benchForm.purchasePrice}
                          onChange={(e) => setBenchForm((f) => ({ ...f, purchasePrice: e.target.value }))}
                          className="mt-1 w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg bg-white"
                        />
                      </label>
                      <label className="block">
                        <span className="text-xs font-semibold text-slate-600">Min Margin (%)</span>
                        <input
                          type="number"
                          min={1}
                          max={85}
                          value={benchForm.minMarginPct}
                          onChange={(e) => setBenchForm((f) => ({ ...f, minMarginPct: e.target.value }))}
                          className="mt-1 w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg bg-white"
                        />
                      </label>
                      <label className="block">
                        <span className="text-xs font-semibold text-slate-600">Competitor Price (₹)</span>
                        <input
                          type="number"
                          min={0}
                          value={benchForm.competitorPrice}
                          onChange={(e) => setBenchForm((f) => ({ ...f, competitorPrice: e.target.value }))}
                          className="mt-1 w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg bg-white"
                        />
                      </label>
                      <label className="flex items-center gap-2 text-xs text-slate-700 pb-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={!benchForm.isCompetitorDemo}
                          onChange={(e) => setBenchForm((f) => ({ ...f, isCompetitorDemo: !e.target.checked }))}
                          className="rounded border-slate-300"
                        />
                        Verified local rate hai
                      </label>
                      <button
                        type="button"
                        onClick={() => handleSaveBenchmark(product)}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        Save Karein <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
