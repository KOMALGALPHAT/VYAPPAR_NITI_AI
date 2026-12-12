import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Camera,
  Check,
  Download,
  Edit3,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { parseProductsCsv, SAMPLE_CSV_CONTENT, type ParsedCsvProductRow } from '../../lib/csvUtils';
import { PRODUCT_IMAGES } from '../../lib/demoSeed';
import { analyzeProductPricing, formatINR } from '../../lib/pricingEngine';
import type { ProductUpsertPayload } from '../../lib/storeService';
import { PRODUCT_CATEGORIES, type ProductWithPricing } from '../../types';
import { ProductVisual } from '../ProductVisual';

interface ProductsInventoryViewProps {
  products: ProductWithPricing[];
  defaultMinMarginPct: number;
  autoOpenAdd?: boolean;
  onConsumedAutoOpenAdd?: () => void;
  onSaveProduct: (payload: ProductUpsertPayload, existing?: ProductWithPricing | null) => Promise<void>;
  onDeleteProduct: (productId: string) => Promise<void>;
  onQuickStock: (product: ProductWithPricing, nextStock: number) => Promise<void>;
  onImportCsv: (rows: ParsedCsvProductRow[]) => Promise<number>;
  onNotify: (message: string, tone?: 'success' | 'error') => void;
}

const STUDIO_IMAGE_OPTIONS = [
  { label: 'Basmati Rice', url: PRODUCT_IMAGES.basmati },
  { label: 'Mustard Oil', url: PRODUCT_IMAGES.mustardOil },
  { label: 'Elaichi Chai', url: PRODUCT_IMAGES.masalaTea },
  { label: 'Toor Dal', url: PRODUCT_IMAGES.toorDal },
  { label: 'Desi Ghee', url: PRODUCT_IMAGES.ghee },
  { label: 'Chakki Atta', url: PRODUCT_IMAGES.atta },
  { label: 'Lal Mirch', url: PRODUCT_IMAGES.kashmiriMirch },
  { label: 'Makhana', url: PRODUCT_IMAGES.makhana },
  { label: 'Desi Chini', url: PRODUCT_IMAGES.desiChini },
  { label: 'Haldi Powder', url: PRODUCT_IMAGES.haldi },
  { label: 'Moong Dal', url: PRODUCT_IMAGES.moongDal },
  { label: 'Badam Almonds', url: PRODUCT_IMAGES.badam },
  { label: 'Desi Honey', url: PRODUCT_IMAGES.honey },
  { label: 'Desi Gud', url: PRODUCT_IMAGES.desiGud },
];

interface QuickTemplate {
  label: string;
  name: string;
  category: string;
  unit: string;
  purchasePrice: string;
  sellingPrice: string;
  mrp: string;
  competitorPrice: string;
  stock: string;
  imageUrl: string;
  description: string;
}

const QUICK_KIRANA_TEMPLATES: QuickTemplate[] = [
  {
    label: 'Desi Chini (1 kg)',
    name: 'Sulphur-Free Desi Chini',
    category: 'Daily Essentials',
    unit: '1 kg',
    purchasePrice: '40',
    sellingPrice: '48',
    mrp: '55',
    competitorPrice: '52',
    stock: '40',
    imageUrl: PRODUCT_IMAGES.desiChini,
    description: 'Saaf aur daanedaar sulphur-free chini — chai, mithai aur rozana ke istemaal ke liye.',
  },
  {
    label: 'Shuddh Haldi (200 g)',
    name: 'Salem Shuddh Haldi Powder',
    category: 'Spices & Masalas',
    unit: '200 g',
    purchasePrice: '54',
    sellingPrice: '72',
    mrp: '85',
    competitorPrice: '78',
    stock: '24',
    imageUrl: PRODUCT_IMAGES.haldi,
    description: 'Natural curcumin se bharpoor taazi pisi hui shuddh haldi powder.',
  },
  {
    label: 'Moong Dhuli Dal (1 kg)',
    name: 'Unpolished Moong Dhuli Dal',
    category: 'Dal & Pulses',
    unit: '1 kg',
    purchasePrice: '112',
    sellingPrice: '136',
    mrp: '155',
    competitorPrice: '144',
    stock: '22',
    imageUrl: PRODUCT_IMAGES.moongDal,
    description: 'Halki, paushtik aur jaldi pakne wali bina polish ki hui Moong Dhuli Dal.',
  },
  {
    label: 'California Badam (250 g)',
    name: 'California Premium Badam',
    category: 'Snacks & Dry Fruits',
    unit: '250 g',
    purchasePrice: '185',
    sellingPrice: '235',
    mrp: '275',
    competitorPrice: '255',
    stock: '18',
    imageUrl: PRODUCT_IMAGES.badam,
    description: 'Crunchy, meetha aur handpicked California badam healthy rozana snacking ke liye.',
  },
];

function compressUploadedImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxWidth = 560;
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.onerror = () => reject(new Error('Invalid image'));
      img.src = String(reader.result || '');
    };
    reader.onerror = () => reject(new Error('File read failed'));
    reader.readAsDataURL(file);
  });
}

export function ProductsInventoryView({
  products,
  defaultMinMarginPct,
  autoOpenAdd = false,
  onConsumedAutoOpenAdd,
  onSaveProduct,
  onDeleteProduct,
  onQuickStock,
  onImportCsv,
  onNotify,
}: ProductsInventoryViewProps) {
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'low_stock' | 'slow_moving'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductWithPricing | null>(null);
  const [saving, setSaving] = useState(false);

  // CSV Modal State
  const [csvModalOpen, setCsvModalOpen] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [csvParsed, setCsvParsed] = useState<{ validRows: ParsedCsvProductRow[]; errors: string[] } | null>(null);
  const [importingCsv, setImportingCsv] = useState(false);

  const [form, setForm] = useState({
    sku: '',
    name: '',
    category: PRODUCT_CATEGORIES[0] as string,
    unit: '1 kg',
    description: '',
    purchasePrice: '80',
    sellingPrice: '100',
    mrp: '115',
    minMarginPct: String(defaultMinMarginPct),
    competitorPrice: '105',
    competitorSource: 'Demo Competitor (Local Mart)',
    isCompetitorDemo: true,
    supplierName: 'Local Wholesale Mandi',
    stock: '25',
    lowStockThreshold: '8',
    imageUrl: '',
    isNewArrival: true,
    isActive: true,
  });

  function openAddModal(template?: QuickTemplate) {
    setEditingProduct(null);
    setForm({
      sku: `VN-${Math.floor(200 + Math.random() * 799)}`,
      name: template?.name || '',
      category: template?.category || PRODUCT_CATEGORIES[0],
      unit: template?.unit || '1 kg',
      description: template?.description || '',
      purchasePrice: template?.purchasePrice || '80',
      sellingPrice: template?.sellingPrice || '100',
      mrp: template?.mrp || '115',
      minMarginPct: String(defaultMinMarginPct),
      competitorPrice: template?.competitorPrice || '105',
      competitorSource: 'Demo Competitor (Local Mart)',
      isCompetitorDemo: true,
      supplierName: 'Local Wholesale Mandi',
      stock: template?.stock || '25',
      lowStockThreshold: '8',
      imageUrl: template?.imageUrl || PRODUCT_IMAGES.basmati,
      isNewArrival: true,
      isActive: true,
    });
    setModalOpen(true);
  }

  useEffect(() => {
    if (autoOpenAdd) {
      openAddModal();
      onConsumedAutoOpenAdd?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoOpenAdd]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (filterMode === 'low_stock' && p.stock > p.lowStockThreshold) return false;
      if (filterMode === 'slow_moving' && !(p.stock >= 15 && p.soldCount <= 4)) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q)
      );
    });
  }, [products, search, filterMode]);

  function openEditModal(item: ProductWithPricing) {
    setEditingProduct(item);
    setForm({
      sku: item.sku,
      name: item.name,
      category: item.category,
      unit: item.unit,
      description: item.description,
      purchasePrice: String(item.pricing?.purchasePrice ?? Math.round(item.sellingPrice * 0.8)),
      sellingPrice: String(item.sellingPrice),
      mrp: String(item.mrp),
      minMarginPct: String(item.pricing?.minMarginPct ?? defaultMinMarginPct),
      competitorPrice: String(item.pricing?.competitorPrice ?? 0),
      competitorSource: item.pricing?.competitorSource || 'Demo Competitor (Local Mart)',
      isCompetitorDemo: item.pricing?.isCompetitorDemo ?? true,
      supplierName: item.pricing?.supplierName || 'Local Wholesale Mandi',
      stock: String(item.stock),
      lowStockThreshold: String(item.lowStockThreshold),
      imageUrl: item.imageUrl || '',
      isNewArrival: item.isNewArrival,
      isActive: item.isActive,
    });
    setModalOpen(true);
  }

  async function handleDevicePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressUploadedImage(file);
      setForm((f) => ({ ...f, imageUrl: dataUrl }));
      onNotify('Product ki photo upload ho gayi!', 'success');
    } catch {
      onNotify('Photo read nahi ho payi — koi doosri image try karein.', 'error');
    }
  }

  async function handleSaveProduct(e: React.FormEvent) {
    e.preventDefault();
    if (form.name.trim().length < 2) {
      onNotify('Product ka naam kam se kam 2 letters ka hona chahiye.', 'error');
      return;
    }
    const purchasePrice = Number(form.purchasePrice);
    const sellingPrice = Number(form.sellingPrice);
    if (!Number.isFinite(purchasePrice) || purchasePrice <= 0 || !Number.isFinite(sellingPrice) || sellingPrice <= 0) {
      onNotify('Purchase aur Selling Price valid numbers hone chahiye.', 'error');
      return;
    }

    setSaving(true);
    try {
      await onSaveProduct(
        {
          sku: form.sku,
          name: form.name,
          category: form.category,
          unit: form.unit,
          description: form.description || `${form.name} (${form.unit}) — fresh daily quality.`,
          purchasePrice,
          sellingPrice,
          mrp: Math.max(sellingPrice, Number(form.mrp) || sellingPrice),
          minMarginPct: Number(form.minMarginPct) || defaultMinMarginPct,
          competitorPrice: Math.max(0, Number(form.competitorPrice) || 0),
          competitorSource: form.competitorSource,
          isCompetitorDemo: form.isCompetitorDemo,
          supplierName: form.supplierName,
          stock: Math.max(0, Number(form.stock) || 0),
          lowStockThreshold: Math.max(0, Number(form.lowStockThreshold) || 5),
          imageUrl: form.imageUrl,
          isNewArrival: form.isNewArrival,
          isActive: form.isActive,
        },
        editingProduct
      );
      setModalOpen(false);
      onNotify(
        editingProduct
          ? `${form.name} update ho gaya aur Digital Dukaan se sync ho gaya!`
          : `${form.name} aapki dukaan mein add ho gaya aur Customers ko live dikh raha hai!`,
        'success'
      );
    } catch {
      onNotify('Product save karne mein error aaya. Kripya dobara try karein.', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(item: ProductWithPricing) {
    try {
      await onDeleteProduct(item.id);
      onNotify(`${item.name} delete kar diya gaya.`, 'success');
    } catch {
      onNotify('Product delete nahi ho paya.', 'error');
    }
  }

  async function handleQuickStock(item: ProductWithPricing, delta: number) {
    const next = Math.max(0, item.stock + delta);
    try {
      await onQuickStock(item, next);
      onNotify(`${item.name} ka stock ab ${next} hai.`, 'success');
    } catch {
      onNotify('Stock update fail hua.', 'error');
    }
  }

  function handleCsvFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || '');
      setCsvText(content);
      setCsvParsed(parseProductsCsv(content));
    };
    reader.readAsText(file);
  }

  function handleDownloadSampleCsv() {
    const blob = new Blob([SAMPLE_CSV_CONTENT], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'vyapaarniti_sample_products.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  async function handleConfirmCsvImport() {
    if (!csvParsed || csvParsed.validRows.length === 0) return;
    setImportingCsv(true);
    try {
      const count = await onImportCsv(csvParsed.validRows);
      setCsvModalOpen(false);
      setCsvText('');
      setCsvParsed(null);
      onNotify(`${count} products CSV se successfully import ho gaye!`, 'success');
    } catch {
      onNotify('CSV import mein samasya aayi.', 'error');
    } finally {
      setImportingCsv(false);
    }
  }

  // Live form preview calculation
  const livePurchase = Number(form.purchasePrice) || 0;
  const liveSelling = Number(form.sellingPrice) || 0;
  const liveCompetitor = Number(form.competitorPrice) || 0;
  const liveFormProfit = liveSelling - livePurchase;
  const liveFormMargin =
    liveSelling > 0 ? Math.round((liveFormProfit / liveSelling) * 1000) / 10 : 0;
  const liveCompDiff = liveCompetitor > 0 ? Math.round((liveSelling - liveCompetitor) * 100) / 100 : null;

  return (
    <div className="space-y-6">
      {/* Bright Indian-Toned Quick Add Hero Banner */}
      <div className="bg-gradient-to-r from-[#0F766E] via-[#0D9488] to-[#0F766E] rounded-2xl p-6 text-white shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <p className="text-xs font-bold text-amber-300">
              VyapaarNiti AI · Dukaandar Inventory Hub
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight">
              Products &amp; Stock Management
            </h1>
            <p className="mt-1.5 text-sm text-teal-100 max-w-2xl">
              Yahan se koi bhi naya product add karein — selling price aur stock turant Customer ki Digital Dukaan par live ho jayega, aur purchase cost sirf aapko dikhega.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => openAddModal()}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-bold text-slate-950 bg-gradient-to-r from-amber-300 to-amber-400 hover:from-amber-200 hover:to-amber-300 rounded-xl transition-all whitespace-nowrap cursor-pointer shadow-sm"
            >
              <Plus className="w-4 h-4" /> Naya Product Add Karein
            </button>
            <button
              type="button"
              onClick={() => {
                setCsvModalOpen(true);
                setCsvText('');
                setCsvParsed(null);
              }}
              className="inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold text-white bg-white/15 hover:bg-white/25 border border-white/25 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
            >
              <Upload className="w-4 h-4" /> CSV Bulk Upload
            </button>
          </div>
        </div>

        {/* 1-Click Quick Kirana Product Templates */}
        <div className="mt-5 pt-4 border-t border-white/15 flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-bold text-amber-200">
            <Sparkles className="w-3.5 h-3.5" /> 1-Click Quick Add:
          </span>
          {QUICK_KIRANA_TEMPLATES.map((tpl) => (
            <button
              key={tpl.label}
              type="button"
              onClick={() => openAddModal(tpl)}
              className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              + {tpl.label}
            </button>
          ))}
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="bg-white border border-orange-200/80 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Product naam, SKU ya category search karein..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
          />
        </div>
        <div className="flex items-center gap-1 p-1 bg-orange-50 rounded-xl self-start md:self-auto">
          {(
            [
              { key: 'all', label: `Sabhi (${products.length})` },
              { key: 'low_stock', label: `Stock Kam (${products.filter((p) => p.stock <= p.lowStockThreshold).length})` },
              {
                key: 'slow_moving',
                label: `Slow-Moving (${products.filter((p) => p.stock >= 15 && p.soldCount <= 4).length})`,
              },
            ] as const
          ).map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilterMode(f.key)}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                filterMode === f.key ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Products Data Grid */}
      <div className="bg-white border border-orange-200/80 rounded-2xl overflow-hidden shadow-xs">
        {filteredProducts.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <p className="text-sm font-bold text-slate-900">Koi product nahi mila.</p>
            <p className="text-xs text-slate-500">Naya product add karein ya search filter clear karein.</p>
            <button
              type="button"
              onClick={() => openAddModal()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#EA580C] rounded-xl cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Naya Product Add Karein
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-orange-100 bg-orange-50/50 text-xs font-bold text-slate-700">
                  <th className="py-3.5 px-4">Product</th>
                  <th className="py-3.5 px-4 text-right">Purchase Cost</th>
                  <th className="py-3.5 px-4 text-right">Selling Price</th>
                  <th className="py-3.5 px-4 text-right">Margin</th>
                  <th className="py-3.5 px-4 text-right">Stock</th>
                  <th className="py-3.5 px-4 text-right">Confirmed Sales</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredProducts.map((item) => {
                  const analysis = analyzeProductPricing(item, item.pricing, defaultMinMarginPct);
                  const isLowStock = item.stock <= item.lowStockThreshold;
                  return (
                    <tr key={item.id} className="hover:bg-orange-50/30 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <ProductVisual
                            imageUrl={item.imageUrl}
                            name={item.name}
                            category={item.category}
                            unit={item.unit}
                            compact
                            className="w-12 h-10 rounded-lg shrink-0 border border-slate-200"
                          />
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 truncate max-w-[220px]">{item.name}</p>
                            <p className="text-xs text-slate-500">
                              {item.category} · {item.unit} · <span className="font-mono">{item.sku}</span>
                              {!item.isActive ? ' · Hidden' : ''}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                        {analysis.purchasePrice > 0 ? formatINR(analysis.purchasePrice) : '—'}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold text-slate-900">
                        {formatINR(item.sellingPrice)}
                      </td>
                      <td
                        className={`py-3.5 px-4 text-right font-mono tabular-nums font-bold ${
                          analysis.profitMarginPct < analysis.minMarginPct ? 'text-rose-600' : 'text-emerald-700'
                        }`}
                      >
                        {analysis.profitMarginPct}%
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleQuickStock(item, -1)}
                            aria-label="Stock 1 kam karein"
                            className="w-7 h-7 rounded-lg border border-slate-300 text-xs font-mono hover:bg-slate-100 cursor-pointer"
                          >
                            -1
                          </button>
                          <span
                            className={`min-w-[40px] text-center font-mono tabular-nums font-bold ${
                              isLowStock ? 'text-rose-600' : 'text-slate-900'
                            }`}
                          >
                            {item.stock}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleQuickStock(item, 10)}
                            aria-label="Stock 10 badhayein"
                            className="w-8 h-7 rounded-lg border border-slate-300 text-xs font-mono hover:bg-slate-100 cursor-pointer"
                          >
                            +10
                          </button>
                        </div>
                        {isLowStock && <p className="text-[11px] font-semibold text-rose-600 mt-0.5">Stock Kam Hai!</p>}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                        {item.soldCount} sold
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            className="p-2 text-slate-600 hover:text-[#0F766E] rounded-lg hover:bg-teal-50 cursor-pointer"
                            aria-label={`${item.name} edit karein`}
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(item)}
                            className="p-2 text-slate-500 hover:text-rose-600 rounded-lg hover:bg-rose-50 cursor-pointer"
                            aria-label={`${item.name} delete karein`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Product Modal */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="bg-white border border-orange-200 rounded-3xl w-full max-w-2xl max-h-[92vh] overflow-y-auto shadow-2xl"
            >
              <div className="p-5 border-b border-orange-100 flex items-center justify-between sticky top-0 bg-gradient-to-r from-[#0F766E] to-[#0D9488] text-white z-10">
                <div>
                  <h2 className="text-lg font-extrabold">
                    {editingProduct ? 'Product Details Edit Karein' : 'Naya Product Dukaan Mein Add Karein'}
                  </h2>
                  <p className="text-xs text-teal-100">
                    Selling Price aur Stock turant Digital Dukaan par live dikhega; Purchase Cost sirf aapko dikhega.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="p-2 text-white/80 hover:text-white hover:bg-white/10 rounded-lg cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveProduct} className="p-6 space-y-5">
                {/* Live Storefront Preview Strip */}
                <div className="p-3.5 rounded-2xl bg-orange-50/70 border border-orange-200/80 flex items-center gap-4">
                  <ProductVisual
                    imageUrl={form.imageUrl}
                    name={form.name || 'Naya Product'}
                    category={form.category}
                    unit={form.unit}
                    compact
                    className="w-20 h-16 rounded-xl shrink-0 border border-orange-200"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-bold text-[#EA580C]">
                      Customer Digital Dukaan Preview
                    </p>
                    <p className="text-sm font-extrabold text-slate-900 truncate">
                      {form.name || 'Product ka naam yahan dikhega'} ({form.unit || '1 kg'})
                    </p>
                    <p className="text-xs text-slate-600 font-mono tabular-nums mt-0.5">
                      Rate: <strong className="text-[#0F766E]">{formatINR(liveSelling)}</strong>
                      {Number(form.mrp) > liveSelling ? ` · MRP ${formatINR(Number(form.mrp))}` : ''} · Stock {form.stock || 0}
                    </p>
                  </div>
                </div>

                {/* Name & SKU */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <label className="block sm:col-span-2">
                    <span className="text-xs font-bold text-slate-700">Product Naam *</span>
                    <input
                      required
                      type="text"
                      maxLength={120}
                      value={form.name}
                      onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                      placeholder="Jaise: Assam Kadak Chai ya Desi Chini"
                      className="mt-1 w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-bold text-slate-700">SKU Code *</span>
                    <input
                      required
                      type="text"
                      maxLength={40}
                      value={form.sku}
                      onChange={(e) => setForm((f) => ({ ...f, sku: e.target.value }))}
                      className="mt-1 w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-xl"
                    />
                  </label>
                </div>

                {/* Category & Unit */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block">
                    <span className="text-xs font-bold text-slate-700">Category</span>
                    <select
                      value={form.category}
                      onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                      className="mt-1 w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white"
                    >
                      {PRODUCT_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="text-xs font-bold text-slate-700">Pack Size / Unit *</span>
                    <input
                      required
                      type="text"
                      maxLength={40}
                      value={form.unit}
                      onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))}
                      placeholder="1 kg / 500 ml / 250 g"
                      className="mt-1 w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
                    />
                  </label>
                </div>

                {/* Visual Photo Picker + Phone/PC Upload */}
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-700">
                      Product Photo Chunein (Gallery se ya Apne Phone/PC se Upload Karein)
                    </span>
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-[#EA580C] bg-orange-50 hover:bg-orange-100 border border-orange-200 rounded-lg cursor-pointer">
                      <Camera className="w-3.5 h-3.5" />
                      Apni Photo Upload Karein
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleDevicePhotoUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                    {STUDIO_IMAGE_OPTIONS.map((opt) => {
                      const selected = form.imageUrl === opt.url;
                      return (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() => setForm((f) => ({ ...f, imageUrl: opt.url }))}
                          className={`relative rounded-xl overflow-hidden border-2 text-left transition-all cursor-pointer ${
                            selected ? 'border-[#EA580C] shadow-xs' : 'border-slate-200 hover:border-slate-400'
                          }`}
                        >
                          {opt.url ? (
                            <img
                              src={opt.url}
                              alt={opt.label}
                              referrerPolicy="no-referrer"
                              className="w-full h-14 object-cover"
                            />
                          ) : (
                            <div className="w-full h-14 bg-gradient-to-br from-orange-100 to-teal-100 flex items-center justify-center text-[10px] font-bold text-slate-700 px-1 text-center">
                              Auto Art
                            </div>
                          )}
                          <p className="px-1.5 py-1 text-[10px] font-semibold text-slate-700 truncate bg-white">
                            {opt.label}
                          </p>
                          {selected && (
                            <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#EA580C] text-white flex items-center justify-center">
                              <Check className="w-2.5 h-2.5" />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Pricing Intelligence Section */}
                <div className="p-4 rounded-2xl bg-teal-50/60 border border-teal-200/80 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-extrabold text-slate-900">Cost, Selling Price &amp; Competitor Compare</p>
                    <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums font-bold">
                      <span className={liveFormMargin < Number(form.minMarginPct) ? 'text-rose-600' : 'text-emerald-700'}>
                        Munafa: {formatINR(liveFormProfit)} ({liveFormMargin}%)
                      </span>
                      {liveCompDiff !== null && (
                        <span className={liveCompDiff > 0 ? 'text-amber-700' : 'text-[#0F766E]'}>
                          · {liveCompDiff > 0 ? `Competitor se ₹${liveCompDiff} mehanga` : liveCompDiff < 0 ? `Competitor se ₹${Math.abs(liveCompDiff)} sasta` : 'Competitor barabar'}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700">Purchase Cost (₹) *</span>
                      <input
                        required
                        type="number"
                        min={1}
                        step="0.5"
                        value={form.purchasePrice}
                        onChange={(e) => setForm((f) => ({ ...f, purchasePrice: e.target.value }))}
                        className="mt-1 w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-xl bg-white"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700">Selling Price (₹) *</span>
                      <input
                        required
                        type="number"
                        min={1}
                        step="0.5"
                        value={form.sellingPrice}
                        onChange={(e) => setForm((f) => ({ ...f, sellingPrice: e.target.value }))}
                        className="mt-1 w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-xl bg-white"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700">MRP (₹)</span>
                      <input
                        type="number"
                        min={1}
                        value={form.mrp}
                        onChange={(e) => setForm((f) => ({ ...f, mrp: e.target.value }))}
                        className="mt-1 w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-xl bg-white"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700">Min Margin (%)</span>
                      <input
                        type="number"
                        min={1}
                        max={85}
                        value={form.minMarginPct}
                        onChange={(e) => setForm((f) => ({ ...f, minMarginPct: e.target.value }))}
                        className="mt-1 w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-xl bg-white"
                      />
                    </label>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700">Competitor Price (₹)</span>
                      <input
                        type="number"
                        min={0}
                        value={form.competitorPrice}
                        onChange={(e) => setForm((f) => ({ ...f, competitorPrice: e.target.value }))}
                        className="mt-1 w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-xl bg-white"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700">Supplier Naam</span>
                      <input
                        type="text"
                        maxLength={100}
                        value={form.supplierName}
                        onChange={(e) => setForm((f) => ({ ...f, supplierName: e.target.value }))}
                        className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
                      />
                    </label>
                    <label className="flex items-center gap-2 text-xs font-medium text-slate-700 pt-5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.isCompetitorDemo}
                        onChange={(e) => setForm((f) => ({ ...f, isCompetitorDemo: e.target.checked }))}
                      />
                      Competitor price Demo Data hai
                    </label>
                  </div>
                </div>

                {/* Stock & Visibility */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 items-center">
                  <label className="block">
                    <span className="text-xs font-bold text-slate-700">Stock Quantity *</span>
                    <input
                      required
                      type="number"
                      min={0}
                      value={form.stock}
                      onChange={(e) => setForm((f) => ({ ...f, stock: e.target.value }))}
                      className="mt-1 w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-xl"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-bold text-slate-700">Low Stock Alert</span>
                    <input
                      type="number"
                      min={0}
                      value={form.lowStockThreshold}
                      onChange={(e) => setForm((f) => ({ ...f, lowStockThreshold: e.target.value }))}
                      className="mt-1 w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-xl"
                    />
                  </label>
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 pt-4 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.isNewArrival}
                      onChange={(e) => setForm((f) => ({ ...f, isNewArrival: e.target.checked }))}
                    />
                    Naya Arrival mark karein
                  </label>
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 pt-4 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
                    />
                    Dukaan par live dikhayein
                  </label>
                </div>

                <label className="block">
                  <span className="text-xs font-bold text-slate-700">Product Description</span>
                  <textarea
                    rows={2}
                    maxLength={500}
                    value={form.description}
                    onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                    placeholder="Grahakon ke liye simple aur clear details likhein..."
                    className="mt-1 w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </label>

                <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="px-4 py-2.5 text-sm font-semibold text-slate-700 border border-slate-300 rounded-xl hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-6 py-2.5 text-sm font-bold text-white bg-gradient-to-r from-[#EA580C] to-[#F59E0B] hover:from-[#DC4E07] hover:to-[#D97706] rounded-xl disabled:opacity-60 cursor-pointer shadow-xs"
                  >
                    {saving ? 'Save Ho Raha Hai...' : editingProduct ? 'Changes Save Karein' : 'Product Dukaan Mein Add Karein'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CSV Bulk Upload & Validation Modal */}
      <AnimatePresence>
        {csvModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="bg-white border border-orange-200 rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl"
            >
              <div className="p-5 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">CSV File se Bulk Products Upload Karein</h2>
                  <p className="text-xs text-slate-500">
                    Ek saath kai products upload karein — har row ka cost, selling price aur stock automatically validate hoga.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCsvModalOpen(false)}
                  className="p-2 text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-orange-50/70 border border-orange-200/80">
                  <div>
                    <p className="text-sm font-bold text-slate-900">Sample CSV Template Download Karein</p>
                    <p className="text-xs text-slate-600">
                      Required columns: sku, name, category, unit, purchasePrice, sellingPrice, stock
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setCsvText(SAMPLE_CSV_CONTENT);
                        setCsvParsed(parseProductsCsv(SAMPLE_CSV_CONTENT));
                      }}
                      className="px-3 py-1.5 text-xs font-bold text-[#0F766E] bg-white border border-teal-300 rounded-lg hover:bg-teal-50 cursor-pointer"
                    >
                      Sample Data Paste Karein
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadSampleCsv}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" /> Sample CSV
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    CSV File Chunein (.csv)
                  </label>
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    onChange={handleCsvFileUpload}
                    className="block w-full text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border file:border-slate-300 file:text-xs file:font-bold file:bg-white file:text-slate-800 hover:file:bg-slate-50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Ya Seedha CSV Text Paste Karein
                  </label>
                  <textarea
                    rows={5}
                    value={csvText}
                    onChange={(e) => {
                      setCsvText(e.target.value);
                      setCsvParsed(parseProductsCsv(e.target.value));
                    }}
                    placeholder="sku,name,category,unit,purchasePrice,sellingPrice,stock..."
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-xl"
                  />
                </div>

                {csvParsed && (
                  <div className="space-y-3">
                    {csvParsed.errors.length > 0 && (
                      <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 space-y-1">
                        <p className="font-bold">Validation Errors ({csvParsed.errors.length}):</p>
                        {csvParsed.errors.slice(0, 6).map((err, i) => (
                          <p key={i}>· {err}</p>
                        ))}
                      </div>
                    )}

                    {csvParsed.validRows.length > 0 && (
                      <div className="border border-emerald-200 rounded-xl overflow-hidden">
                        <div className="px-4 py-2.5 bg-emerald-50 border-b border-emerald-200 text-xs font-bold text-emerald-900">
                          {csvParsed.validRows.length} Valid Products Import ke liye Ready Hain
                        </div>
                        <div className="max-h-44 overflow-y-auto divide-y divide-slate-100 text-xs">
                          {csvParsed.validRows.map((r) => (
                            <div key={r.rowNumber} className="px-4 py-2 flex items-center justify-between gap-2">
                              <span className="font-semibold text-slate-900 truncate">
                                {r.name} ({r.unit})
                              </span>
                              <span className="font-mono text-slate-600 shrink-0">
                                Cost {formatINR(r.purchasePrice)} → Sell {formatINR(r.sellingPrice)} · Stock {r.stock}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setCsvModalOpen(false)}
                    className="px-4 py-2 text-sm font-semibold text-slate-700 border border-slate-300 rounded-xl hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={!csvParsed || csvParsed.validRows.length === 0 || importingCsv}
                    onClick={handleConfirmCsvImport}
                    className="px-5 py-2.5 text-sm font-bold text-white bg-gradient-to-r from-[#0F766E] to-[#0D9488] rounded-xl disabled:opacity-50 cursor-pointer"
                  >
                    {importingCsv
                      ? 'Import Ho Raha Hai...'
                      : `${csvParsed?.validRows.length || 0} Products Import Karein`}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
