import { useMemo } from 'react';
import { motion } from 'motion/react';
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Title,
  Tooltip,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  IndianRupee,
  Package,
  ShoppingBag,
  TrendingUp,
} from 'lucide-react';
import {
  analyzeProductPricing,
  formatINR,
  generateBusinessSuggestions,
  round2,
} from '../../lib/pricingEngine';
import type { DashboardTab, DemandEvent, Order, ProductWithPricing } from '../../types';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

interface OverviewViewProps {
  products: ProductWithPricing[];
  orders: Order[];
  demandEvents: DemandEvent[];
  defaultMinMarginPct: number;
  urgentUdhaarSummary?: {
    count: number;
    total: number;
    names: string[];
  };
  onNavigateTab: (tab: DashboardTab) => void;
}

export function OverviewView({
  products,
  orders,
  demandEvents,
  defaultMinMarginPct,
  urgentUdhaarSummary,
  onNavigateTab,
}: OverviewViewProps) {
  const pricingMap = useMemo(() => {
    const map = new Map<string, number>();
    products.forEach((p) => {
      if (p.pricing && p.pricing.purchasePrice > 0) {
        map.set(p.id, p.pricing.purchasePrice);
      }
    });
    return map;
  }, [products]);

  const metrics = useMemo(() => {
    const validOrders = orders.filter((o) => o.status !== 'cancelled');
    const totalRevenue = round2(validOrders.reduce((sum, o) => sum + o.totalAmount, 0));

    let totalOrderProfit = 0;
    validOrders.forEach((order) => {
      let orderCost = 0;
      order.items.forEach((it) => {
        const unitCost = pricingMap.get(it.productId) ?? Math.round(it.unitPrice * 0.82);
        orderCost += unitCost * it.quantity;
      });
      totalOrderProfit += Math.max(0, order.totalAmount - orderCost);
    });
    totalOrderProfit = round2(totalOrderProfit);

    const analyses = products.map((p) => analyzeProductPricing(p, p.pricing, defaultMinMarginPct));
    const configured = analyses.filter((a) => a.purchasePrice > 0);
    const avgMargin =
      configured.length > 0
        ? round2(configured.reduce((s, a) => s + a.profitMarginPct, 0) / configured.length)
        : 0;

    const lowMarginCount = analyses.filter((a) => a.status === 'low_margin').length;
    const lowStockItems = products.filter((p) => p.isActive && p.stock <= p.lowStockThreshold);
    const pendingOrders = orders.filter((o) => o.status === 'new' || o.status === 'confirmed' || o.status === 'packing');
    const inventoryValue = round2(
      products.reduce((sum, p) => sum + p.stock * (p.pricing?.purchasePrice ?? p.sellingPrice * 0.8), 0)
    );

    return {
      totalRevenue,
      totalOrderProfit,
      avgMargin,
      lowMarginCount,
      lowStockItems,
      pendingOrdersCount: pendingOrders.length,
      validOrdersCount: validOrders.length,
      inventoryValue,
    };
  }, [products, orders, pricingMap, defaultMinMarginPct]);

  const suggestions = useMemo(
    () => generateBusinessSuggestions(products, orders, demandEvents, defaultMinMarginPct),
    [products, orders, demandEvents, defaultMinMarginPct]
  );

  const marginChartData = useMemo(() => {
    const topItems = products.slice(0, 8);
    const labels = topItems.map((p) => (p.name.length > 18 ? p.name.slice(0, 17) + '…' : p.name));
    const currentMargins = topItems.map((p) => analyzeProductPricing(p, p.pricing, defaultMinMarginPct).profitMarginPct);
    const minMargins = topItems.map((p) => p.pricing?.minMarginPct ?? defaultMinMarginPct);

    return {
      labels,
      datasets: [
        {
          label: 'Current Profit Margin (%)',
          data: currentMargins,
          backgroundColor: currentMargins.map((m, i) => (m < minMargins[i] ? '#E11D48' : '#0D9488')),
          borderRadius: 6,
        },
        {
          label: 'Min Acceptable Margin (%)',
          data: minMargins,
          backgroundColor: '#CBD5E1',
          borderRadius: 6,
        },
      ],
    };
  }, [products, defaultMinMarginPct]);

  const compChartData = useMemo(() => {
    const withComp = products.filter((p) => (p.pricing?.competitorPrice ?? 0) > 0).slice(0, 7);
    return {
      labels: withComp.map((p) => (p.name.length > 16 ? p.name.slice(0, 15) + '…' : p.name)),
      datasets: [
        {
          label: 'Aapka Selling Price (₹)',
          data: withComp.map((p) => p.sellingPrice),
          backgroundColor: '#0F766E',
          borderRadius: 6,
        },
        {
          label: 'Competitor Price (₹ · Demo)',
          data: withComp.map((p) => p.pricing?.competitorPrice ?? 0),
          backgroundColor: '#F59E0B',
          borderRadius: 6,
        },
      ],
    };
  }, [products]);

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom' as const,
        labels: { boxWidth: 12, font: { size: 11 } },
      },
    },
    scales: {
      x: { grid: { display: false }, ticks: { font: { size: 11 } } },
      y: { grid: { color: '#F1F5F9' }, ticks: { font: { size: 11 } } },
    },
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Aaj ka Munafa &amp; Vyapaar Summary
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Kitna profit hua, competitor ke muqable aapke rates kaise hain, aur stock ki taaza sthiti ek hi jagah dekhein.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigateTab('pricing')}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0F766E] rounded-xl hover:bg-[#0D655E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Competitor Price Compare Karein <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Vibrant Semantic KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="bg-gradient-to-br from-emerald-50 to-teal-50/50 border border-emerald-200 rounded-2xl p-5"
        >
          <div className="flex items-center justify-between text-emerald-800">
            <span className="text-xs font-semibold">Kitna Profit Hua? (Est.)</span>
            <IndianRupee className="w-4 h-4" />
          </div>
          <p className="mt-2.5 text-2xl sm:text-3xl font-bold font-mono tabular-nums text-emerald-950">
            {formatINR(metrics.totalOrderProfit)}
          </p>
          <p className="mt-1 text-xs text-emerald-800/80 font-mono tabular-nums">
            Total Bikri: {formatINR(metrics.totalRevenue)} ({metrics.validOrdersCount} orders)
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, delay: 0.05 }}
          className="bg-gradient-to-br from-indigo-50/80 to-white border border-indigo-200 rounded-2xl p-5"
        >
          <div className="flex items-center justify-between text-indigo-800">
            <span className="text-xs font-semibold">Average Profit Margin</span>
            <TrendingUp className="w-4 h-4" />
          </div>
          <p className="mt-2.5 text-2xl sm:text-3xl font-bold font-mono tabular-nums text-slate-900">
            {metrics.avgMargin}%
          </p>
          <p className={`mt-1 text-xs font-semibold ${metrics.lowMarginCount > 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
            {metrics.lowMarginCount > 0
              ? `${metrics.lowMarginCount} items min margin se kam hain`
              : 'Sabhi products safe margin mein hain'}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, delay: 0.1 }}
          className="bg-gradient-to-br from-amber-50/90 to-orange-50/40 border border-amber-200 rounded-2xl p-5"
        >
          <div className="flex items-center justify-between text-amber-800">
            <span className="text-xs font-semibold">Stock Kam Hai!</span>
            <Package className="w-4 h-4" />
          </div>
          <p className={`mt-2.5 text-2xl sm:text-3xl font-bold font-mono tabular-nums ${metrics.lowStockItems.length > 0 ? 'text-amber-900' : 'text-slate-900'}`}>
            {metrics.lowStockItems.length} items
          </p>
          <p className="mt-1 text-xs text-amber-900/75 font-mono tabular-nums">
            Stock Value: {formatINR(metrics.inventoryValue)}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, delay: 0.15 }}
          className="bg-white border border-slate-200 rounded-2xl p-5"
        >
          <div className="flex items-center justify-between text-slate-600">
            <span className="text-xs font-semibold">Active Orders</span>
            <ShoppingBag className="w-4 h-4 text-[#0F766E]" />
          </div>
          <p className="mt-2.5 text-2xl sm:text-3xl font-bold font-mono tabular-nums text-slate-900">
            {metrics.pendingOrdersCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">Packing / pickup / delivery pending</p>
        </motion.div>
      </div>

      {/* Live Udhaar Reminder Banner for Shopkeeper */}
      {urgentUdhaarSummary && urgentUdhaarSummary.count > 0 && (
        <div className="bg-gradient-to-r from-rose-50 via-orange-50/90 to-amber-50/70 border border-rose-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Bell className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-extrabold text-slate-900">
                Udhaar Reminder: {urgentUdhaarSummary.count} customers ka{' '}
                <span className="font-mono tabular-nums text-rose-700">
                  {formatINR(urgentUdhaarSummary.total)}
                </span>{' '}
                due hai!
              </p>
              <p className="text-xs text-slate-600 mt-0.5">
                Due customers: <strong className="text-slate-800">{urgentUdhaarSummary.names.join(', ')}</strong> — 1 click mein reminder bhejein ya jama entry likhein.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('udhaar')}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-bold text-white bg-[#EA580C] hover:bg-[#DC4E07] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Udhaar Manager Kholo
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
          <div className="mb-4">
            <h2 className="text-base font-bold text-slate-900">
              Product Profit Margin vs Minimum Target (%)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Red bars dikhate hain kaunse items aapke minimum acceptable margin se neeche hain.
            </p>
          </div>
          <div className="h-64">
            <Bar data={marginChartData} options={chartOptions} />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
          <div className="mb-4">
            <h2 className="text-base font-bold text-slate-900">
              Aapka Price vs Competitor Ka Price (Demo Data)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Teal bar aapka rate aur amber bar market competitor benchmark dikhata hai.
            </p>
          </div>
          <div className="h-64">
            <Bar data={compChartData} options={chartOptions} />
          </div>
        </div>
      </div>

      {/* Aaj ke Business Suggestions + Low Stock Alert */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
          <div className="pb-4 border-b border-slate-100">
            <h2 className="text-lg font-bold text-slate-900">Aaj ke Business Suggestions</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Aapki dukaan ke stock, margin aur customer searches par adharit practical sujhav.
            </p>
          </div>

          <div className="divide-y divide-slate-100 mt-2">
            {suggestions.map((sug) => (
              <div key={sug.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs font-semibold">
                    <span
                      className={
                        sug.priority === 'high'
                          ? 'text-rose-700'
                          : sug.priority === 'medium'
                          ? 'text-amber-700'
                          : 'text-[#0F766E]'
                      }
                    >
                      {sug.priority === 'high' ? 'Zaroori Dhyan' : sug.priority === 'medium' ? 'Behtar Mauka' : 'Accha Trend'}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="text-slate-500 capitalize">{sug.category}</span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 mt-1">{sug.title}</h3>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{sug.detail}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateTab(sug.targetTab)}
                  className="px-3.5 py-2 text-xs font-semibold text-[#0F766E] bg-teal-50 hover:bg-teal-100 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer"
                >
                  {sug.actionLabel}
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                Stock Kam Hai!
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">Jaldi reorder karne wale items.</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('products')}
              className="text-xs font-semibold text-[#0F766E] hover:underline whitespace-nowrap cursor-pointer"
            >
              Manage Stock
            </button>
          </div>

          {metrics.lowStockItems.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-semibold text-emerald-700">Stock bilkul safe hai!</p>
              <p className="text-xs text-slate-500 mt-1">Koi bhi active item low-stock limit se neeche nahi hai.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 mt-2">
              {metrics.lowStockItems.map((item) => (
                <div key={item.id} className="py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">{item.name}</p>
                    <p className="text-xs text-slate-500">
                      {item.unit} · Alert limit: {item.lowStockThreshold}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold font-mono tabular-nums text-rose-600">
                      {item.stock === 0 ? 'Out of Stock' : `${item.stock} bache`}
                    </p>
                    <p className="text-[11px] text-slate-500 font-mono">
                      Cost {formatINR(item.pricing?.purchasePrice ?? 0)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
