import { useMemo } from 'react';
import { Bar } from 'react-chartjs-2';
import { Eye, Info, Search, ShoppingBag, TrendingDown } from 'lucide-react';
import { formatINR } from '../../lib/pricingEngine';
import type { DemandEvent, ProductWithPricing } from '../../types';

interface DemandInsightsViewProps {
  products: ProductWithPricing[];
  demandEvents: DemandEvent[];
}

export function DemandInsightsView({ products, demandEvents }: DemandInsightsViewProps) {
  // Strictly separate Confirmed Purchases (soldCount) vs Customer Interest (viewsCount)
  const topSelling = useMemo(
    () => [...products].filter((p) => p.soldCount > 0).sort((a, b) => b.soldCount - a.soldCount).slice(0, 6),
    [products]
  );

  const mostViewed = useMemo(
    () => [...products].filter((p) => p.viewsCount > 0).sort((a, b) => b.viewsCount - a.viewsCount).slice(0, 6),
    [products]
  );

  const slowMoving = useMemo(
    () =>
      [...products]
        .filter((p) => p.isActive && p.stock >= 12 && p.soldCount <= 4)
        .sort((a, b) => b.stock - a.stock),
    [products]
  );

  const topSearches = useMemo(() => {
    const map = new Map<string, { count: number; hasDemo: boolean }>();
    demandEvents
      .filter((e) => e.eventType === 'search' && e.queryText.trim())
      .forEach((e) => {
        const key = e.queryText.trim().toLowerCase();
        const prev = map.get(key) || { count: 0, hasDemo: false };
        map.set(key, { count: prev.count + 1, hasDemo: prev.hasDemo || e.isDemoEvent });
      });
    return Array.from(map.entries())
      .map(([query, meta]) => ({ query, ...meta }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [demandEvents]);

  const interestVsSalesChart = useMemo(() => {
    const items = [...products].sort((a, b) => b.viewsCount - a.viewsCount).slice(0, 8);
    return {
      labels: items.map((p) => (p.name.length > 16 ? p.name.slice(0, 15) + '…' : p.name)),
      datasets: [
        {
          label: 'Product Views (Sirf Interest)',
          data: items.map((p) => p.viewsCount),
          backgroundColor: '#94A3B8',
          borderRadius: 6,
        },
        {
          label: 'Confirmed Units Sold',
          data: items.map((p) => p.soldCount),
          backgroundColor: '#0F766E',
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

  const totalViews = products.reduce((s, p) => s + p.viewsCount, 0);
  const totalSold = products.reduce((s, p) => s + p.soldCount, 0);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-neutral-900 tracking-tight">
          Customer &amp; Demand Insights
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          Samjhein ki grahak kya search kar rahe hain, kis item mein interest zyada hai, aur kaunse products sabse tez ya dheere bik rahe hain.
        </p>
      </div>

      {/* Explicit Transparency Notice: Views != Confirmed Purchases */}
      <div className="bg-white border border-neutral-200 rounded-xl p-4 flex items-start gap-3 text-xs sm:text-sm text-neutral-700">
        <Info className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" />
        <p>
          <strong className="text-neutral-900">Zaroori Jaankari:</strong> Product Views aur Searches sirf <strong>customer interest</strong> dikhate hain — inhe kabhi bhi confirmed sales nahi maana jata. Confirmed Bikri sirf actual placed orders se count hoti hai.
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-neutral-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-neutral-500">
            <span className="text-xs font-medium">Confirmed Units Sold</span>
            <ShoppingBag className="w-4 h-4 text-[#0F766E]" />
          </div>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-neutral-900">{totalSold}</p>
          <p className="mt-1 text-xs text-neutral-500">Actual orders se confirmed bikri</p>
        </div>
        <div className="bg-white border border-neutral-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-neutral-500">
            <span className="text-xs font-medium">Total Product Views (Interest Only)</span>
            <Eye className="w-4 h-4 text-neutral-500" />
          </div>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-neutral-900">{totalViews}</p>
          <p className="mt-1 text-xs text-neutral-500">Digital Dukaan par grahakon ka interest</p>
        </div>
        <div className="bg-white border border-neutral-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-neutral-500">
            <span className="text-xs font-medium">Slow-Moving Items</span>
            <TrendingDown className="w-4 h-4 text-amber-600" />
          </div>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-amber-700">{slowMoving.length}</p>
          <p className="mt-1 text-xs text-neutral-500">Zyada stock (12+), kam bikri (≤4)</p>
        </div>
      </div>

      {/* Chart: Interest (Views) vs Confirmed Sales */}
      <section className="bg-white border border-neutral-200 rounded-xl p-6">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-neutral-900">
            Customer Interest (Views) vs Confirmed Sales Comparison
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            Jahan grey bar (Views) bada ho par teal bar (Sold) chhota ho, wahan price ya offer sudharne ki zaroorat hai.
          </p>
        </div>
        {products.length > 0 ? (
          <div className="h-72">
            <Bar data={interestVsSalesChart} options={chartOptions} />
          </div>
        ) : (
          <p className="py-12 text-center text-sm text-neutral-500">Data uplabdh nahi hai.</p>
        )}
      </section>

      {/* 2-Column Breakdown: Top Selling + Top Customer Searches */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-neutral-200 rounded-xl p-6">
          <h2 className="text-base font-semibold text-neutral-900 pb-3 border-b border-neutral-100">
            Sabse Zyada Bikne Wale Products (Confirmed Sales)
          </h2>
          {topSelling.length === 0 ? (
            <p className="py-8 text-xs text-neutral-500 text-center">Abhi tak koi confirmed sales record nahi hua hai.</p>
          ) : (
            <div className="divide-y divide-neutral-100 mt-2">
              {topSelling.map((p, idx) => (
                <div key={p.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium text-neutral-900 truncate">
                      <span className="font-mono text-neutral-400 mr-2">0{idx + 1}.</span>
                      {p.name}
                    </p>
                    <p className="text-xs text-neutral-500">
                      {p.category} · Rate {formatINR(p.sellingPrice)} · Views: {p.viewsCount}
                    </p>
                  </div>
                  <span className="font-mono tabular-nums font-semibold text-[#0F766E] shrink-0">
                    {p.soldCount} sold
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white border border-neutral-200 rounded-xl p-6">
          <h2 className="text-base font-semibold text-neutral-900 pb-3 border-b border-neutral-100 flex items-center gap-2">
            <Search className="w-4 h-4 text-[#0F766E]" />
            Grahak Kya Search Kar Rahe Hain?
          </h2>
          {topSearches.length === 0 ? (
            <p className="py-8 text-xs text-neutral-500 text-center">
              Digital Dukaan par searches hone ke baad trending keywords yahan dikhenge.
            </p>
          ) : (
            <div className="divide-y divide-neutral-100 mt-2">
              {topSearches.map((s) => {
                const matched = products.some((p) =>
                  `${p.name} ${p.category}`.toLowerCase().includes(s.query)
                );
                return (
                  <div key={s.query} className="py-3 flex items-center justify-between gap-3 text-sm">
                    <div>
                      <p className="font-medium text-neutral-900">&ldquo;{s.query}&rdquo;</p>
                      <p className="text-xs text-neutral-500">
                        {matched ? 'Dukaan mein uplabdh' : 'Catalog mein nahi mila — naya stock lane ka mauka!'}
                        {s.hasDemo ? ' · Includes Demo Data' : ''}
                      </p>
                    </div>
                    <span className="font-mono tabular-nums font-semibold text-neutral-700 shrink-0">
                      {s.count} searches
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Slow-Moving & High-Interest Watchlist */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-neutral-200 rounded-xl p-6">
          <h2 className="text-base font-semibold text-neutral-900 pb-3 border-b border-neutral-100">
            Slow-Moving Products (Stock Atka Hua Hai)
          </h2>
          {slowMoving.length === 0 ? (
            <p className="py-8 text-xs text-neutral-500 text-center">Koi slow-moving product nahi mila.</p>
          ) : (
            <div className="divide-y divide-neutral-100 mt-2">
              {slowMoving.map((p) => (
                <div key={p.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium text-neutral-900 truncate">{p.name}</p>
                    <p className="text-xs text-neutral-500">
                      Stock: {p.stock} {p.unit} · Confirmed Sold: {p.soldCount} · Views: {p.viewsCount}
                    </p>
                  </div>
                  <span className="text-xs font-medium text-amber-700 shrink-0">Combo / Offer try karein</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white border border-neutral-200 rounded-xl p-6">
          <h2 className="text-base font-semibold text-neutral-900 pb-3 border-b border-neutral-100">
            Sabse Zyada Dekhe Gaye Products (Customer Interest Only)
          </h2>
          {mostViewed.length === 0 ? (
            <p className="py-8 text-xs text-neutral-500 text-center">Abhi koi views record nahi hue hain.</p>
          ) : (
            <div className="divide-y divide-neutral-100 mt-2">
              {mostViewed.map((p) => (
                <div key={p.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium text-neutral-900 truncate">{p.name}</p>
                    <p className="text-xs text-neutral-500">
                      Confirmed Sales: {p.soldCount} · Price: {formatINR(p.sellingPrice)}
                    </p>
                  </div>
                  <span className="font-mono tabular-nums text-neutral-700 font-semibold shrink-0">
                    {p.viewsCount} views
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
