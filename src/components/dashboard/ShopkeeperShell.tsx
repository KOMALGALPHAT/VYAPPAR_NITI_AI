import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  Cloud,
  IndianRupee,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Package,
  PlayCircle,
  Plus,
  Settings,
  ShoppingBag,
  Store,
  Tag,
  X,
} from 'lucide-react';
import type { ParsedCsvProductRow } from '../../lib/csvUtils';
import type { OfferUpsertPayload, ProductUpsertPayload } from '../../lib/storeService';
import {
  getTodayDateStr,
  getUdhaarReminderInfo,
  loadUdhaarAccounts,
  saveUdhaarAccounts,
  type UdhaarCustomer,
} from '../../lib/udhaarStore';
import type { ActiveActor } from '../../lib/useVyapaarStore';
import type {
  DashboardTab,
  DemandEvent,
  Offer,
  Order,
  OrderStatus,
  PaymentStatus,
  PricingRecord,
  ProductWithPricing,
  ShopProfile,
} from '../../types';
import { DemandInsightsView } from './DemandInsightsView';
import { OffersView } from './OffersView';
import { OrdersView } from './OrdersView';
import { OverviewView } from './OverviewView';
import { PricingIntelligenceView } from './PricingIntelligenceView';
import { ProductsInventoryView } from './ProductsInventoryView';
import { ShopSettingsView } from './ShopSettingsView';
import { UdhaarManagerView } from './UdhaarManagerView';

interface ShopkeeperShellProps {
  activeTab: DashboardTab;
  onChangeTab: (tab: DashboardTab) => void;
  onGoHome: () => void;
  onSwitchToStorefront: () => void;
  onStartDemoTour: () => void;
  activeActor: ActiveActor | null;
  isShopkeeperLoggedIn: boolean;
  isCloudAdminActive: boolean;
  canSyncToCloud: boolean;
  syncingCloud: boolean;
  shopProfile: ShopProfile;
  products: ProductWithPricing[];
  offers: Offer[];
  orders: Order[];
  demandEvents: DemandEvent[];
  onOpenAuthModal: (role: 'shopkeeper' | 'customer') => void;
  onLogout: () => Promise<void>;
  onSyncToCloud: () => Promise<void>;
  actions: {
    applyRecommendedPrice: (product: ProductWithPricing, newPrice: number) => Promise<void>;
    updateBenchmark: (
      product: ProductWithPricing,
      updates: Partial<
        Pick<
          PricingRecord,
          'purchasePrice' | 'minMarginPct' | 'competitorPrice' | 'competitorSource' | 'isCompetitorDemo' | 'supplierName'
        >
      >
    ) => Promise<void>;
    saveProduct: (payload: ProductUpsertPayload, existing?: ProductWithPricing | null) => Promise<void>;
    deleteProduct: (productId: string) => Promise<void>;
    quickStock: (product: ProductWithPricing, nextStock: number) => Promise<void>;
    importCsv: (rows: ParsedCsvProductRow[]) => Promise<number>;
    saveOffer: (payload: OfferUpsertPayload, existing?: Offer | null) => Promise<void>;
    deleteOffer: (offerId: string) => Promise<void>;
    updateOrderStatus: (order: Order, nextStatus: OrderStatus, nextPay?: PaymentStatus) => Promise<void>;
    saveProfile: (profile: Omit<ShopProfile, 'updatedAt'>) => Promise<void>;
    resetStarterDemo: () => Promise<void>;
  };
  onNotify: (message: string, tone?: 'success' | 'error') => void;
}

const NAV_ITEMS: { id: DashboardTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'pricing', label: 'Smart Pricing', icon: IndianRupee },
  { id: 'overview', label: 'Aaj ka Munafa', icon: LayoutDashboard },
  { id: 'products', label: 'Products & Stock', icon: Package },
  { id: 'udhaar', label: 'Udhaar Manager', icon: BookOpen },
  { id: 'orders', label: 'Orders Manage', icon: ShoppingBag },
  { id: 'insights', label: 'Demand Insights', icon: BarChart3 },
  { id: 'offers', label: 'Offers & Combos', icon: Tag },
  { id: 'settings', label: 'Dukaan Settings', icon: Settings },
];

export function ShopkeeperShell({
  activeTab,
  onChangeTab,
  onGoHome,
  onSwitchToStorefront,
  onStartDemoTour,
  activeActor,
  isShopkeeperLoggedIn,
  isCloudAdminActive,
  canSyncToCloud,
  syncingCloud,
  shopProfile,
  products,
  offers,
  orders,
  demandEvents,
  onOpenAuthModal,
  onLogout,
  onSyncToCloud,
  actions,
  onNotify,
}: ShopkeeperShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [autoOpenAddProduct, setAutoOpenAddProduct] = useState(false);
  const [udhaarAccounts, setUdhaarAccounts] = useState<UdhaarCustomer[]>(() => loadUdhaarAccounts());

  const pendingOrdersCount = orders.filter((o) => o.status === 'new' || o.status === 'confirmed').length;

  const urgentUdhaarSummary = useMemo(() => {
    const urgent = udhaarAccounts
      .map((acc) => ({ acc, info: getUdhaarReminderInfo(acc) }))
      .filter((x) => x.info.status === 'overdue' || x.info.status === 'due_today');
    return {
      count: urgent.length,
      total: urgent.reduce((sum, x) => sum + x.info.balance, 0),
      names: urgent.map((x) => x.acc.customerName),
    };
  }, [udhaarAccounts]);

  function updateUdhaarState(updater: (prev: UdhaarCustomer[]) => UdhaarCustomer[]) {
    setUdhaarAccounts((prev) => {
      const next = updater(prev);
      saveUdhaarAccounts(next);
      return next;
    });
  }

  function handleAddUdhaarCustomer(input: {
    customerName: string;
    phone: string;
    address: string;
    initialAmount: number;
    note: string;
    dueDate: string;
  }) {
    const today = getTodayDateStr();
    const newAccount: UdhaarCustomer = {
      id: `udhaar_${Date.now()}`,
      customerName: input.customerName,
      phone: input.phone,
      address: input.address,
      dueDate: input.dueDate,
      lastRemindedDate: null,
      isDemoAccount: false,
      transactions:
        input.initialAmount > 0
          ? [
              {
                id: `tx_${Date.now()}`,
                type: 'credit',
                amount: input.initialAmount,
                note: input.note,
                date: today,
              },
            ]
          : [],
    };
    updateUdhaarState((prev) => [newAccount, ...prev]);
    onNotify(`${input.customerName} ka udhaar khata save ho gaya!`, 'success');
  }

  function handleAddUdhaarTransaction(
    accountId: string,
    type: 'credit' | 'payment',
    amount: number,
    note: string,
    nextDueDate?: string
  ) {
    const today = getTodayDateStr();
    updateUdhaarState((prev) =>
      prev.map((acc) => {
        if (acc.id !== accountId) return acc;
        return {
          ...acc,
          dueDate: nextDueDate || acc.dueDate,
          transactions: [
            ...acc.transactions,
            {
              id: `tx_${Date.now()}`,
              type,
              amount,
              note,
              date: today,
            },
          ],
        };
      })
    );
    onNotify(
      type === 'credit'
        ? `₹${amount.toLocaleString('en-IN')} ka naya udhaar khata mein jud gaya.`
        : `₹${amount.toLocaleString('en-IN')} ki vasooli jama ho gayi!`,
      'success'
    );
  }

  function handleMarkUdhaarReminded(accountId: string) {
    const today = getTodayDateStr();
    updateUdhaarState((prev) =>
      prev.map((acc) => (acc.id === accountId ? { ...acc, lastRemindedDate: today } : acc))
    );
  }

  function handleQuickAddProduct() {
    onChangeTab('products');
    setAutoOpenAddProduct(true);
    setMobileMenuOpen(false);
  }

  return (
    <div className="min-h-screen bg-[#FFFDF8] text-slate-900 flex">
      {/* Deep Indian Peacock-Slate Desktop Sidebar (256px) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-[#131C2E] text-slate-100 z-20">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#EA580C] via-[#F59E0B] to-[#14B8A6]" />
        <div className="h-16 px-6 flex items-center justify-between border-b border-slate-800">
          <button
            type="button"
            onClick={onGoHome}
            className="font-display text-xl font-extrabold tracking-tight text-white whitespace-nowrap cursor-pointer"
          >
            <span className="text-amber-400">Vyapaar</span>
            <span className="text-teal-300">Niti</span> AI
          </button>
        </div>

        {/* Shopkeeper Portal Identity Card */}
        <div className="px-4 pt-4 space-y-3">
          <div className="p-3.5 rounded-xl bg-slate-800/80 border border-slate-700/80">
            <p className="text-[11px] font-bold text-amber-300">Dukaandar Portal</p>
            <p className="text-xs font-bold text-white mt-0.5 truncate">{shopProfile.shopName}</p>
            <p className="text-[11px] text-slate-300 mt-0.5 truncate">
              {activeActor ? activeActor.name : 'Login Required'}
            </p>
          </div>
          {isShopkeeperLoggedIn && (
            <button
              type="button"
              onClick={handleQuickAddProduct}
              className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 text-xs font-bold text-white bg-gradient-to-r from-[#EA580C] to-[#F59E0B] hover:from-[#DC4E07] hover:to-[#D97706] rounded-xl transition-all whitespace-nowrap cursor-pointer shadow-sm"
            >
              <Plus className="w-4 h-4" />
              Naya Product Add Karein
            </button>
          )}
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeTab(item.id)}
                className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm font-semibold rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-[#0F766E] to-[#0D9488] text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <span className="inline-flex items-center gap-2.5 truncate">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.id === 'orders' && pendingOrdersCount > 0 && (
                  <span
                    className={`text-xs font-mono tabular-nums ${
                      active ? 'text-amber-200 font-bold' : 'text-amber-400 font-bold'
                    }`}
                  >
                    {pendingOrdersCount}
                  </span>
                )}
                {item.id === 'udhaar' && urgentUdhaarSummary.count > 0 && (
                  <span
                    className={`text-xs font-mono tabular-nums ${
                      active ? 'text-amber-200 font-bold' : 'text-rose-400 font-bold'
                    }`}
                    title={`${urgentUdhaarSummary.count} overdue ya aaj due reminders`}
                  >
                    {urgentUdhaarSummary.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-2.5">
          <button
            type="button"
            onClick={onSwitchToStorefront}
            className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 text-xs font-bold text-slate-950 bg-gradient-to-r from-amber-400 to-orange-400 hover:from-amber-300 hover:to-orange-300 rounded-xl transition-all whitespace-nowrap cursor-pointer"
          >
            <Store className="w-4 h-4" />
            Customer Dukaan Preview
          </button>

          <button
            type="button"
            onClick={onStartDemoTour}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-amber-300 hover:text-amber-200 bg-slate-800/80 hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
          >
            <PlayCircle className="w-3.5 h-3.5" />
            Live Guided Demo Tour
          </button>

          <button
            type="button"
            onClick={onGoHome}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-300 hover:text-white bg-slate-800/80 hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            VyapaarNiti Home / Role Badlein
          </button>

          {activeActor && (
            <div className="pt-1 flex items-center justify-between gap-2 text-xs text-slate-400 px-1">
              <span className="truncate">
                {activeActor.isCloudSynced ? 'Cloud Synced' : 'Pre-Loaded Mode'}
              </span>
              <button
                type="button"
                onClick={onLogout}
                title="Logout"
                className="inline-flex items-center gap-1 text-slate-300 hover:text-white cursor-pointer shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" /> Logout
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 lg:hidden bg-slate-950/60 flex"
          >
            <motion.div
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="w-64 bg-[#131C2E] text-white h-full flex flex-col"
            >
              <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800">
                <span className="font-display text-lg font-extrabold text-white">
                  <span className="text-amber-400">Vyapaar</span>
                  <span className="text-teal-300">Niti</span> AI
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="flex-1 p-3 space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onChangeTab(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 text-sm font-semibold rounded-xl cursor-pointer ${
                        active ? 'bg-[#0F766E] text-white' : 'text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {item.label}
                    </button>
                  );
                })}
              </nav>
              <div className="p-4 border-t border-slate-800 space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onSwitchToStorefront();
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 text-xs font-bold text-slate-950 bg-amber-400 rounded-xl cursor-pointer"
                >
                  <Store className="w-4 h-4" />
                  Customer Dukaan Preview
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onGoHome();
                  }}
                  className="w-full py-2 text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
                >
                  VyapaarNiti Home / Role Badlein
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Workspace Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#EA580C] via-[#F59E0B] to-[#0F766E] lg:hidden" />

        {/* Contextual Top Bar — VyapaarNiti AI Always Visible! */}
        <header className="sticky top-0 z-10 h-16 bg-white/95 backdrop-blur-xs border-b border-orange-200/70 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-700 hover:text-slate-900 cursor-pointer"
              aria-label="Menu kholein"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm text-slate-600 truncate flex items-center gap-2">
              <button
                type="button"
                onClick={onGoHome}
                className="font-display font-extrabold text-base text-slate-900 whitespace-nowrap cursor-pointer"
              >
                <span className="text-[#EA580C]">Vyapaar</span>
                <span className="text-[#0F766E]">Niti</span> AI
              </button>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <span className="font-bold text-slate-900 hidden sm:inline truncate">
                Dukaandar · {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isShopkeeperLoggedIn && (
              <button
                type="button"
                onClick={handleQuickAddProduct}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-gradient-to-r from-[#EA580C] to-[#F59E0B] hover:from-[#DC4E07] hover:to-[#D97706] rounded-xl transition-all whitespace-nowrap cursor-pointer shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Naya Product Add Karein</span>
                <span className="sm:hidden">Add Product</span>
              </button>
            )}
            <button
              type="button"
              onClick={onGoHome}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-orange-950 bg-orange-100 hover:bg-orange-200 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Role Badlein</span>
              <span className="md:hidden">Home</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenAuthModal('shopkeeper')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-gradient-to-r from-[#0F766E] to-[#0D9488] hover:from-[#0D655E] hover:to-[#0F766E] rounded-xl transition-all whitespace-nowrap cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              {activeActor ? 'Account' : 'Login Karein'}
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {!isShopkeeperLoggedIn ? (
            <div className="max-w-xl mx-auto my-10 bg-white border-2 border-teal-200 rounded-3xl p-8 text-center shadow-sm">
              <p className="text-xs font-bold text-[#EA580C]">VyapaarNiti AI · Dukaandar Portal</p>
              <h1 className="mt-2 text-2xl font-extrabold text-slate-900">
                Dukaandar Login Karein
              </h1>
              <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                Apne confidential purchase costs, profit margins, stock aur competitor rate comparison dekhne ke liye Dukaandar account se login karein (Demo PIN <span className="font-mono font-bold text-slate-900">1234</span> pehle se setup hai).
              </p>
              <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => onOpenAuthModal('shopkeeper')}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-bold text-white bg-gradient-to-r from-[#0F766E] to-[#0D9488] rounded-xl hover:from-[#0D655E] hover:to-[#0F766E] cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  Dukaandar Login Karein
                </button>
                <button
                  type="button"
                  onClick={onGoHome}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold text-orange-950 bg-orange-100 hover:bg-orange-200 rounded-xl cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  VyapaarNiti Home
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Optional 1-click Cloud Sync notice when Google Admin signed in & cloud DB is still fresh */}
              {canSyncToCloud && !isCloudAdminActive && (
                <div className="bg-teal-50 border border-teal-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5 text-xs sm:text-sm text-teal-950">
                    <Cloud className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" />
                    <p>
                      Aap Google Shopkeeper account se login hain! Apna pre-loaded <strong>Apna Bazaar</strong> data 1 click mein Firebase Cloud mein save kar sakte hain.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={syncingCloud}
                    onClick={onSyncToCloud}
                    className="px-4 py-2 text-xs font-bold text-white bg-[#0F766E] hover:bg-[#0D655E] rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {syncingCloud ? 'Sync Ho Raha Hai...' : 'Cloud Database Sync Karein'}
                  </button>
                </div>
              )}

              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                >
                  {activeTab === 'pricing' && (
                    <PricingIntelligenceView
                      shopName={shopProfile.shopName}
                      products={products}
                      orders={orders}
                      demandEvents={demandEvents}
                      defaultMinMarginPct={shopProfile.defaultMinMarginPct}
                      onApplyRecommended={actions.applyRecommendedPrice}
                      onUpdateBenchmark={actions.updateBenchmark}
                      onNotify={onNotify}
                    />
                  )}

                  {activeTab === 'overview' && (
                    <OverviewView
                      products={products}
                      orders={orders}
                      demandEvents={demandEvents}
                      defaultMinMarginPct={shopProfile.defaultMinMarginPct}
                      urgentUdhaarSummary={urgentUdhaarSummary}
                      onNavigateTab={onChangeTab}
                    />
                  )}

                  {activeTab === 'products' && (
                    <ProductsInventoryView
                      products={products}
                      defaultMinMarginPct={shopProfile.defaultMinMarginPct}
                      autoOpenAdd={autoOpenAddProduct}
                      onConsumedAutoOpenAdd={() => setAutoOpenAddProduct(false)}
                      onSaveProduct={actions.saveProduct}
                      onDeleteProduct={actions.deleteProduct}
                      onQuickStock={actions.quickStock}
                      onImportCsv={actions.importCsv}
                      onNotify={onNotify}
                    />
                  )}

                  {activeTab === 'udhaar' && (
                    <UdhaarManagerView
                      shopProfile={shopProfile}
                      accounts={udhaarAccounts}
                      onAddCustomer={handleAddUdhaarCustomer}
                      onAddTransaction={handleAddUdhaarTransaction}
                      onMarkReminded={handleMarkUdhaarReminded}
                      onNotify={onNotify}
                    />
                  )}

                  {activeTab === 'offers' && (
                    <OffersView
                      offers={offers}
                      onSaveOffer={actions.saveOffer}
                      onDeleteOffer={actions.deleteOffer}
                      onNotify={onNotify}
                    />
                  )}

                  {activeTab === 'orders' && (
                    <OrdersView
                      orders={orders}
                      products={products}
                      onUpdateOrderStatus={actions.updateOrderStatus}
                      onNotify={onNotify}
                    />
                  )}

                  {activeTab === 'insights' && (
                    <DemandInsightsView products={products} demandEvents={demandEvents} />
                  )}

                  {activeTab === 'settings' && (
                    <ShopSettingsView
                      profile={shopProfile}
                      isCloudSynced={isCloudAdminActive}
                      canSyncToCloud={canSyncToCloud}
                      syncingCloud={syncingCloud}
                      onSaveProfile={actions.saveProfile}
                      onResetDemo={actions.resetStarterDemo}
                      onSyncToCloud={onSyncToCloud}
                      onNotify={onNotify}
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
