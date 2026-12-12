import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  BookmarkPlus,
  CalendarClock,
  Check,
  History,
  Minus,
  Plus,
  RefreshCw,
  ShoppingBag,
  Trash2,
  Users,
} from 'lucide-react';
import { formatINR } from '../../lib/pricingEngine';
import type { CartItem, Order, Product, ShopProfile } from '../../types';
import { ProductVisual } from '../ProductVisual';

export interface MonthlyRationEntry {
  productId: string;
  quantity: number;
  selected: boolean;
}

const RATION_STORAGE_KEY = 'vyapaarniti_monthly_ration_list_v1';

const DEFAULT_MONTHLY_RATION: MonthlyRationEntry[] = [
  { productId: 'prod_chakki_atta', quantity: 2, selected: true },
  { productId: 'prod_basmati_rice', quantity: 2, selected: true },
  { productId: 'prod_mustard_oil', quantity: 2, selected: true },
  { productId: 'prod_toor_dal', quantity: 1, selected: true },
  { productId: 'prod_desi_chini', quantity: 2, selected: true },
  { productId: 'prod_masala_tea', quantity: 1, selected: true },
  { productId: 'prod_haldi_powder', quantity: 1, selected: true },
];

const FAMILY_RATION_TEMPLATES: {
  id: string;
  title: string;
  subtitle: string;
  items: MonthlyRationEntry[];
}[] = [
  {
    id: 'small_family',
    title: 'Chhota Parivar Ration (2–3 Log)',
    subtitle: 'Atta, Basmati Chawal, Sarson Tel, Arhar Dal, Chini aur Kadak Chai',
    items: [
      { productId: 'prod_chakki_atta', quantity: 1, selected: true },
      { productId: 'prod_basmati_rice', quantity: 2, selected: true },
      { productId: 'prod_mustard_oil', quantity: 1, selected: true },
      { productId: 'prod_toor_dal', quantity: 1, selected: true },
      { productId: 'prod_desi_chini', quantity: 1, selected: true },
      { productId: 'prod_masala_tea', quantity: 1, selected: true },
    ],
  },
  {
    id: 'large_family',
    title: 'Poora Parivar Ration (4–6 Log)',
    subtitle: 'Mahine bhar ka poora rashan — Atta, Chawal, 2 Dal, Tel, Ghee aur Masale',
    items: [
      { productId: 'prod_chakki_atta', quantity: 2, selected: true },
      { productId: 'prod_basmati_rice', quantity: 3, selected: true },
      { productId: 'prod_mustard_oil', quantity: 2, selected: true },
      { productId: 'prod_desi_ghee', quantity: 1, selected: true },
      { productId: 'prod_toor_dal', quantity: 2, selected: true },
      { productId: 'prod_moong_dal', quantity: 1, selected: true },
      { productId: 'prod_desi_chini', quantity: 2, selected: true },
      { productId: 'prod_masala_tea', quantity: 2, selected: true },
      { productId: 'prod_haldi_powder', quantity: 1, selected: true },
      { productId: 'prod_kashmiri_mirch', quantity: 1, selected: true },
    ],
  },
  {
    id: 'healthy_pack',
    title: 'Healthy Subah & Dry Fruits Pack',
    subtitle: 'Desi Ghee, Badam, Forest Honey, Desi Gud, Makhana aur Assam Chai',
    items: [
      { productId: 'prod_desi_ghee', quantity: 1, selected: true },
      { productId: 'prod_badam_almonds', quantity: 1, selected: true },
      { productId: 'prod_desi_honey', quantity: 1, selected: true },
      { productId: 'prod_desi_gud', quantity: 1, selected: true },
      { productId: 'prod_roasted_makhana', quantity: 2, selected: true },
      { productId: 'prod_masala_tea', quantity: 1, selected: true },
    ],
  },
];

function loadSavedRation(): { items: MonthlyRationEntry[]; isCustomized: boolean; lastSavedLabel: string } {
  try {
    const raw = window.localStorage.getItem(RATION_STORAGE_KEY);
    if (!raw) {
      return {
        items: DEFAULT_MONTHLY_RATION,
        isCustomized: false,
        lastSavedLabel: 'Pichhle Mahine ka Sample Ration (Demo List)',
      };
    }
    const parsed = JSON.parse(raw) as {
      items?: MonthlyRationEntry[];
      lastSavedLabel?: string;
    };
    if (!Array.isArray(parsed.items) || parsed.items.length === 0) {
      return {
        items: DEFAULT_MONTHLY_RATION,
        isCustomized: false,
        lastSavedLabel: 'Pichhle Mahine ka Sample Ration (Demo List)',
      };
    }
    return {
      items: parsed.items,
      isCustomized: true,
      lastSavedLabel: parsed.lastSavedLabel || 'Aapki Saved Monthly Ration List',
    };
  } catch {
    return {
      items: DEFAULT_MONTHLY_RATION,
      isCustomized: false,
      lastSavedLabel: 'Pichhle Mahine ka Sample Ration (Demo List)',
    };
  }
}

interface MonthlyRationPanelProps {
  shopProfile: ShopProfile;
  products: Product[];
  cart: CartItem[];
  customerOrders: Order[];
  externalSaveTrigger?: { id: number; items: { productId: string; quantity: number }[]; label: string } | null;
  onAddMultipleToCart: (entries: { product: Product; quantity: number }[], sourceLabel: string) => void;
  onNotify: (message: string, tone?: 'success' | 'error') => void;
}

export function MonthlyRationPanel({
  shopProfile,
  products,
  cart,
  customerOrders,
  externalSaveTrigger,
  onAddMultipleToCart,
  onNotify,
}: MonthlyRationPanelProps) {
  const initial = useMemo(() => loadSavedRation(), []);
  const [entries, setEntries] = useState<MonthlyRationEntry[]>(initial.items);
  const [isCustomized, setIsCustomized] = useState<boolean>(initial.isCustomized);
  const [listLabel, setListLabel] = useState<string>(initial.lastSavedLabel);
  const [activeTab, setActiveTab] = useState<'my_list' | 'past_orders' | 'templates'>('my_list');
  const [addPickerId, setAddPickerId] = useState<string>('');

  const productById = useMemo(() => {
    const map = new Map<string, Product>();
    products.forEach((p) => map.set(p.id, p));
    return map;
  }, [products]);

  function persistEntries(next: MonthlyRationEntry[], label: string) {
    setEntries(next);
    setIsCustomized(true);
    setListLabel(label);
    try {
      window.localStorage.setItem(
        RATION_STORAGE_KEY,
        JSON.stringify({ items: next, lastSavedLabel: label })
      );
    } catch {
      // Ignore storage quota issues
    }
  }

  // Sync if user clicked "Save Cart as Mahine ka Ration" from Cart Drawer
  useEffect(() => {
    if (!externalSaveTrigger || externalSaveTrigger.items.length === 0) return;
    const mapped: MonthlyRationEntry[] = externalSaveTrigger.items.map((it) => ({
      productId: it.productId,
      quantity: Math.max(1, it.quantity),
      selected: true,
    }));
    persistEntries(mapped, externalSaveTrigger.label);
    setActiveTab('my_list');
  }, [externalSaveTrigger]);

  // Resolve entries against live catalog
  const resolvedRows = useMemo(() => {
    return entries
      .map((entry) => {
        const product = productById.get(entry.productId);
        if (!product) return null;
        const maxQty = Math.max(1, product.stock);
        const effectiveQty = product.stock > 0 ? Math.min(entry.quantity, maxQty) : entry.quantity;
        const lineTotal = product.sellingPrice * effectiveQty;
        const lineMrp = Math.max(product.mrp, product.sellingPrice) * effectiveQty;
        return {
          entry,
          product,
          effectiveQty,
          lineTotal,
          lineSavings: Math.max(0, lineMrp - lineTotal),
          outOfStock: product.stock <= 0,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [entries, productById]);

  const selectedInStockRows = useMemo(
    () => resolvedRows.filter((r) => r.entry.selected && !r.outOfStock),
    [resolvedRows]
  );

  const summary = useMemo(() => {
    const totalPacks = selectedInStockRows.reduce((acc, r) => acc + r.effectiveQty, 0);
    const totalBill =
      Math.round(selectedInStockRows.reduce((acc, r) => acc + r.lineTotal, 0) * 100) / 100;
    const totalSavings =
      Math.round(selectedInStockRows.reduce((acc, r) => acc + r.lineSavings, 0) * 100) / 100;
    const freeDeliveryQualified = totalBill >= shopProfile.freeDeliveryMinOrder;
    const remainingForFreeDelivery = Math.max(0, shopProfile.freeDeliveryMinOrder - totalBill);
    return {
      itemCount: selectedInStockRows.length,
      totalPacks,
      totalBill,
      totalSavings,
      freeDeliveryQualified,
      remainingForFreeDelivery,
    };
  }, [selectedInStockRows, shopProfile.freeDeliveryMinOrder]);

  const availableToAdd = useMemo(() => {
    const existingIds = new Set(entries.map((e) => e.productId));
    return products.filter((p) => p.isActive && !existingIds.has(p.id));
  }, [products, entries]);

  function toggleRow(productId: string) {
    const next = entries.map((e) =>
      e.productId === productId ? { ...e, selected: !e.selected } : e
    );
    persistEntries(next, isCustomized ? listLabel : 'Meri Customized Mahine ki Ration List');
  }

  function updateRowQty(productId: string, delta: number) {
    const prod = productById.get(productId);
    const maxStock = prod && prod.stock > 0 ? prod.stock : 20;
    const next = entries.map((e) => {
      if (e.productId !== productId) return e;
      const nextQty = Math.max(1, Math.min(maxStock, e.quantity + delta));
      return { ...e, quantity: nextQty, selected: true };
    });
    persistEntries(next, isCustomized ? listLabel : 'Meri Customized Mahine ki Ration List');
  }

  function removeRow(productId: string) {
    const next = entries.filter((e) => e.productId !== productId);
    persistEntries(next, 'Meri Customized Mahine ki Ration List');
  }

  function handleAddProductToRation() {
    if (!addPickerId) return;
    const prod = productById.get(addPickerId);
    if (!prod) return;
    const next = [...entries, { productId: prod.id, quantity: 1, selected: true }];
    persistEntries(next, 'Meri Customized Mahine ki Ration List');
    setAddPickerId('');
    onNotify(`${prod.name} aapki Mahine ki Ration list mein jud gaya!`, 'success');
  }

  function handleSaveCurrentCartAsRation() {
    if (cart.length === 0) {
      onNotify('Pehle Cart mein kuch items add karein, phir use Ration List save karein.', 'error');
      return;
    }
    const next: MonthlyRationEntry[] = cart.map((c) => ({
      productId: c.product.id,
      quantity: c.quantity,
      selected: true,
    }));
    const today = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    persistEntries(next, `Saved Cart Ration List (${today})`);
    setActiveTab('my_list');
    onNotify('Aapka current Cart ab "Mahine ka Ration" mein save ho gaya! Agle mahine 1 click mein repeat karein.', 'success');
  }

  function handleLoadOrderIntoRation(order: Order) {
    const matched: MonthlyRationEntry[] = [];
    order.items.forEach((it) => {
      if (productById.has(it.productId)) {
        matched.push({ productId: it.productId, quantity: it.quantity, selected: true });
      }
    });
    if (matched.length === 0) {
      onNotify('Is order ke products abhi store catalog mein uplabdh nahi hain.', 'error');
      return;
    }
    persistEntries(matched, `Saved from Order ${order.orderNumber}`);
    setActiveTab('my_list');
    onNotify(`Order ${order.orderNumber} aapki Mahine ki Ration list ban gaya!`, 'success');
  }

  function handleReorderPastOrder(order: Order) {
    const itemsToAdd: { product: Product; quantity: number }[] = [];
    order.items.forEach((it) => {
      const prod = productById.get(it.productId);
      if (prod && prod.stock > 0) {
        itemsToAdd.push({ product: prod, quantity: Math.min(it.quantity, prod.stock) });
      }
    });
    if (itemsToAdd.length === 0) {
      onNotify('Is order ke items abhi out of stock hain.', 'error');
      return;
    }
    onAddMultipleToCart(itemsToAdd, `Order ${order.orderNumber} (Repeat)`);
  }

  function handleReorderMonthlyList() {
    if (selectedInStockRows.length === 0) {
      onNotify('Kripya kam se kam 1 in-stock item tick karein.', 'error');
      return;
    }
    const batch = selectedInStockRows.map((r) => ({
      product: r.product,
      quantity: r.effectiveQty,
    }));
    onAddMultipleToCart(batch, 'Mahine ka Ration');
  }

  function handleLoadTemplate(template: (typeof FAMILY_RATION_TEMPLATES)[number]) {
    persistEntries(template.items, template.title);
    setActiveTab('my_list');
    onNotify(`"${template.title}" aapki Mahine ki Ration list mein load ho gaya!`, 'success');
  }

  function handleResetSample() {
    window.localStorage.removeItem(RATION_STORAGE_KEY);
    setEntries(DEFAULT_MONTHLY_RATION);
    setIsCustomized(false);
    setListLabel('Pichhle Mahine ka Sample Ration (Demo List)');
    onNotify('Default Mahine ki Ration sample list wapas aa gayi.', 'success');
  }

  return (
    <section id="dukaan-ration" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-14">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="bg-white border-2 border-orange-200/90 rounded-3xl overflow-hidden shadow-sm"
      >
        {/* Header Band */}
        <div className="p-6 sm:p-8 bg-gradient-to-r from-orange-50/90 via-amber-50/70 to-teal-50/60 border-b border-orange-200/70">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <div className="max-w-2xl">
              <p className="text-xs font-bold text-[#EA580C] inline-flex items-center gap-1.5">
                <CalendarClock className="w-4 h-4" />
                Mahine ka Ration · 1-Click Monthly Kirana Repeat
              </p>
              <h2 className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Pichhle Mahine ki Kirana List Phir Se Order Karein
              </h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Har mahine wahi aata, chawal, tel, dal aur chai alag-alag dhundhne ki zaroorat nahi! Apni saved{' '}
                <strong className="text-slate-900">Mahine ka Ration</strong> list check karein, quantity ghatayein-badhayein aur{' '}
                <strong className="text-[#0F766E]">1 click mein poora rashan Cart mein daal dein.</strong>
              </p>
            </div>

            {/* Clean Interactive Segmented Tabs */}
            <div className="flex flex-wrap items-center gap-1.5 p-1 bg-white border border-orange-200 rounded-2xl self-start lg:self-auto">
              <button
                type="button"
                onClick={() => setActiveTab('my_list')}
                className={`px-3.5 py-2 text-xs font-bold rounded-xl transition-all whitespace-nowrap cursor-pointer inline-flex items-center gap-1.5 ${
                  activeTab === 'my_list'
                    ? 'bg-gradient-to-r from-[#EA580C] to-[#F59E0B] text-white shadow-xs'
                    : 'text-slate-700 hover:text-[#EA580C]'
                }`}
              >
                <CalendarClock className="w-3.5 h-3.5" />
                Meri Ration List ({resolvedRows.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('past_orders')}
                className={`px-3.5 py-2 text-xs font-bold rounded-xl transition-all whitespace-nowrap cursor-pointer inline-flex items-center gap-1.5 ${
                  activeTab === 'past_orders'
                    ? 'bg-gradient-to-r from-[#0F766E] to-[#0D9488] text-white shadow-xs'
                    : 'text-slate-700 hover:text-[#0F766E]'
                }`}
              >
                <History className="w-3.5 h-3.5" />
                Pichhle Orders ({customerOrders.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('templates')}
                className={`px-3.5 py-2 text-xs font-bold rounded-xl transition-all whitespace-nowrap cursor-pointer inline-flex items-center gap-1.5 ${
                  activeTab === 'templates'
                    ? 'bg-[#131C2E] text-white shadow-xs'
                    : 'text-slate-700 hover:text-slate-900'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                Family Packs
              </button>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 sm:p-8">
          {activeTab === 'my_list' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
              {/* Left Column: Monthly Kirana Checklist */}
              <div className="lg:col-span-8 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-orange-100">
                  <div className="text-xs text-slate-600 flex flex-wrap items-center gap-2">
                    <span className="font-bold text-slate-900">{listLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {selectedInStockRows.length} / {resolvedRows.length} items is mahine ke liye selected
                    </span>
                  </div>
                  {isCustomized && (
                    <button
                      type="button"
                      onClick={handleResetSample}
                      className="text-xs font-semibold text-slate-500 hover:text-[#EA580C] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      Sample List Reset
                    </button>
                  )}
                </div>

                {resolvedRows.length === 0 ? (
                  <div className="py-12 text-center bg-orange-50/40 rounded-2xl border border-orange-100">
                    <p className="text-sm font-bold text-slate-900">Aapki Mahine ki Ration list abhi khaali hai</p>
                    <p className="text-xs text-slate-600 mt-1">
                      Neeche se items jodein ya &ldquo;Family Packs&rdquo; tab se 1 click mein list load karein.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-orange-100 border border-orange-100 rounded-2xl overflow-hidden bg-white">
                    {resolvedRows.map(({ entry, product, effectiveQty, lineTotal, outOfStock }) => (
                      <div
                        key={product.id}
                        className={`p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                          entry.selected && !outOfStock ? 'bg-white' : 'bg-slate-50/70 opacity-75'
                        }`}
                      >
                        <div className="flex items-center gap-3.5 min-w-0 flex-1">
                          <button
                            type="button"
                            disabled={outOfStock}
                            onClick={() => toggleRow(product.id)}
                            aria-label={`${product.name} select ya unselect karein`}
                            className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                              entry.selected && !outOfStock
                                ? 'bg-[#0F766E] border-[#0F766E] text-white'
                                : 'bg-white border-slate-300 text-transparent'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>

                          <div className="w-14 h-12 rounded-xl overflow-hidden shrink-0 border border-orange-100">
                            <ProductVisual
                              imageUrl={product.imageUrl}
                              name={product.name}
                              category={product.category}
                              unit={product.unit}
                              className="w-full h-full"
                            />
                          </div>

                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold text-slate-900 truncate">{product.name}</p>
                            <p className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5">
                              <span>{product.unit}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums font-semibold text-slate-700">
                                {formatINR(product.sellingPrice)} / pack
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className={outOfStock ? 'text-rose-600 font-bold' : 'text-[#0F766E] font-medium'}>
                                {outOfStock ? 'Out of Stock' : `${product.stock} in stock`}
                              </span>
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-3 pl-8 sm:pl-0 shrink-0">
                          <div className="inline-flex items-center border border-orange-200 rounded-xl bg-white overflow-hidden">
                            <button
                              type="button"
                              disabled={outOfStock || effectiveQty <= 1}
                              onClick={() => updateRowQty(product.id, -1)}
                              aria-label="Quantity kam karein"
                              className="px-2.5 py-1.5 text-slate-700 hover:bg-orange-50 disabled:opacity-40 cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="px-2.5 py-1 text-xs font-mono font-bold tabular-nums text-slate-900">
                              {effectiveQty}
                            </span>
                            <button
                              type="button"
                              disabled={outOfStock || effectiveQty >= product.stock}
                              onClick={() => updateRowQty(product.id, 1)}
                              aria-label="Quantity badhayein"
                              className="px-2.5 py-1.5 text-slate-700 hover:bg-orange-50 disabled:opacity-40 cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <span className="w-20 text-right text-sm font-mono font-extrabold tabular-nums text-slate-900">
                            {formatINR(lineTotal)}
                          </span>

                          <button
                            type="button"
                            onClick={() => removeRow(product.id)}
                            title="List se hatayein"
                            aria-label={`${product.name} list se hatayein`}
                            className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Add another item to Monthly Ration */}
                {availableToAdd.length > 0 && (
                  <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
                    <select
                      value={addPickerId}
                      onChange={(e) => setAddPickerId(e.target.value)}
                      className="flex-1 px-3.5 py-2.5 text-sm border border-orange-200 rounded-xl bg-white text-slate-800 focus:border-[#EA580C] focus:outline-none"
                    >
                      <option value="">+ Mahine ki Ration list mein aur item jodein...</option>
                      {availableToAdd.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.unit}) — {formatINR(p.sellingPrice)}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={!addPickerId}
                      onClick={handleAddProductToRation}
                      className="px-5 py-2.5 text-xs font-bold text-white bg-[#131C2E] hover:bg-slate-800 disabled:bg-slate-300 rounded-xl whitespace-nowrap cursor-pointer inline-flex items-center justify-center gap-1.5"
                    >
                      <Plus className="w-4 h-4" />
                      List Mein Jodein
                    </button>
                  </div>
                )}
              </div>

              {/* Right Column: Mahine ka Bill Summary & 1-Click Reorder */}
              <div className="lg:col-span-4 bg-gradient-to-b from-teal-50/70 via-white to-orange-50/50 border border-teal-200/80 rounded-2xl p-5 sm:p-6 space-y-5">
                <div>
                  <p className="text-xs font-bold text-[#0F766E]">Mahine ka Ration Summary</p>
                  <h3 className="mt-1 text-lg font-extrabold text-slate-900">
                    1-Click Repeat Order
                  </h3>
                </div>

                <div className="space-y-2.5 text-sm">
                  <div className="flex items-center justify-between text-slate-600">
                    <span>Selected Products</span>
                    <span className="font-mono font-bold tabular-nums text-slate-900">
                      {summary.itemCount} items ({summary.totalPacks} packs)
                    </span>
                  </div>
                  {summary.totalSavings > 0 && (
                    <div className="flex items-center justify-between text-[#0F766E] font-semibold">
                      <span>MRP par Seedhi Bachat</span>
                      <span className="font-mono font-bold tabular-nums">
                        {formatINR(summary.totalSavings)}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between text-slate-600">
                    <span>Home Delivery</span>
                    <span className="font-bold text-[#0F766E]">
                      {summary.freeDeliveryQualified
                        ? 'FREE Delivery'
                        : `${formatINR(summary.remainingForFreeDelivery)} aur jodein`}
                    </span>
                  </div>
                  <div className="pt-3 border-t border-teal-200/80 flex items-baseline justify-between">
                    <span className="font-bold text-slate-900">Estimated Monthly Bill</span>
                    <span className="text-2xl font-extrabold font-mono tabular-nums text-slate-900">
                      {formatINR(summary.totalBill)}
                    </span>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <button
                    type="button"
                    disabled={summary.itemCount === 0}
                    onClick={handleReorderMonthlyList}
                    className="w-full py-3.5 px-4 text-sm font-bold text-white bg-gradient-to-r from-[#EA580C] to-[#F59E0B] hover:from-[#DC4E07] hover:to-[#D97706] disabled:from-slate-300 disabled:to-slate-300 rounded-xl inline-flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    Poora Ration Cart Mein Daalein
                  </button>

                  {cart.length > 0 && (
                    <button
                      type="button"
                      onClick={handleSaveCurrentCartAsRation}
                      className="w-full py-2.5 px-4 text-xs font-bold text-[#0F766E] bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-xl inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <BookmarkPlus className="w-4 h-4" />
                      Current Cart ({cart.length} items) ko Ration List Banayein
                    </button>
                  )}
                </div>

                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Yeh list aapke browser mein safe rehti hai — agle mahine aate hi seedhe 1 click mein wahi poori kirana list phir se order kar sakte hain.
                </p>
              </div>
            </div>
          )}

          {activeTab === 'past_orders' && (
            <div className="space-y-4">
              {customerOrders.length === 0 ? (
                <div className="py-12 text-center bg-orange-50/40 rounded-2xl border border-orange-100 space-y-2">
                  <History className="w-9 h-9 text-orange-400 mx-auto" />
                  <p className="text-sm font-bold text-slate-900">Abhi aapka koi pichhla order record nahi hai</p>
                  <p className="text-xs text-slate-600 max-w-md mx-auto">
                    Jab aap pehla order place karenge, woh yahan dikhega taaki aap 1 click mein wahi order repeat kar sakein. Tab tak &ldquo;Meri Ration List&rdquo; tab use karein!
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('my_list')}
                    className="mt-2 px-4 py-2 text-xs font-bold text-white bg-[#EA580C] rounded-xl hover:bg-[#DC4E07] cursor-pointer"
                  >
                    Meri Ration List Dekhein
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {customerOrders.map((order) => (
                    <div
                      key={order.id}
                      className="p-5 rounded-2xl border border-orange-200/80 bg-orange-50/30 flex flex-col justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-mono font-extrabold text-slate-900">
                            {order.orderNumber}
                          </span>
                          <span className="font-mono font-bold text-[#0F766E]">
                            {formatINR(order.totalAmount)}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {order.customerName} · {order.items.length} items ·{' '}
                          {order.fulfillmentType === 'delivery' ? 'Home Delivery' : 'Store Pickup'}
                        </p>
                        <ul className="mt-3 space-y-1 text-xs text-slate-700 border-t border-orange-100 pt-2.5">
                          {order.items.map((it) => (
                            <li key={`${order.id}-${it.productId}`} className="flex justify-between gap-2">
                              <span className="truncate">
                                {it.name} × {it.quantity}
                              </span>
                              <span className="font-mono tabular-nums shrink-0">{formatINR(it.lineTotal)}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => handleReorderPastOrder(order)}
                          className="flex-1 py-2.5 px-3 text-xs font-bold text-white bg-gradient-to-r from-[#EA580C] to-[#F59E0B] hover:from-[#DC4E07] hover:to-[#D97706] rounded-xl cursor-pointer whitespace-nowrap"
                        >
                          1-Click Phir Se Order Karein
                        </button>
                        <button
                          type="button"
                          onClick={() => handleLoadOrderIntoRation(order)}
                          className="py-2.5 px-3 text-xs font-bold text-[#0F766E] bg-white border border-teal-200 hover:bg-teal-50 rounded-xl cursor-pointer whitespace-nowrap"
                        >
                          Ration List Banayein
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'templates' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {FAMILY_RATION_TEMPLATES.map((tpl) => {
                const tplTotal = tpl.items.reduce((sum, it) => {
                  const p = productById.get(it.productId);
                  return sum + (p ? p.sellingPrice * it.quantity : 0);
                }, 0);
                return (
                  <div
                    key={tpl.id}
                    className="p-5 rounded-2xl border border-orange-200/80 bg-gradient-to-b from-white to-orange-50/40 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <p className="text-xs font-bold text-[#0F766E]">
                        {tpl.items.length} Monthly Essentials
                      </p>
                      <h3 className="mt-1 text-base font-extrabold text-slate-900">{tpl.title}</h3>
                      <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{tpl.subtitle}</p>
                      <p className="mt-3 text-lg font-extrabold font-mono tabular-nums text-slate-900">
                        ~{formatINR(tplTotal)} / month
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleLoadTemplate(tpl)}
                      className="w-full py-2.5 px-4 text-xs font-bold text-white bg-gradient-to-r from-[#0F766E] to-[#0D9488] hover:from-[#0D655E] hover:to-[#0F766E] rounded-xl transition-all cursor-pointer"
                    >
                      Meri Ration List Mein Load Karein
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </motion.div>
    </section>
  );
}
