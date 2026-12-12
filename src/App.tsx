/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AuthModal } from './components/AuthModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { DEMO_TOUR_STEPS, InteractiveDemoGuide } from './components/InteractiveDemoGuide';
import { RoleGatewayScreen } from './components/RoleGatewayScreen';
import { ShopkeeperShell } from './components/dashboard/ShopkeeperShell';
import { DigitalDukaanView } from './components/storefront/DigitalDukaanView';
import { useVyapaarStore } from './lib/useVyapaarStore';
import type { AppMode, DashboardTab, Product } from './types';

interface ToastState {
  id: number;
  message: string;
  tone: 'success' | 'error';
}

interface AuthModalState {
  open: boolean;
  role: 'shopkeeper' | 'customer';
  lockRole: boolean;
  contextMessage: string | null;
}

export default function App() {
  // Start on VyapaarNiti AI Role Gateway so Shopkeeper and Customer roles are 100% separate and crystal clear
  const [appMode, setAppMode] = useState<AppMode>('welcome');
  const [activeTab, setActiveTab] = useState<DashboardTab>('pricing');
  const [toast, setToast] = useState<ToastState | null>(null);
  const [pendingCartProduct, setPendingCartProduct] = useState<Product | null>(null);
  const [pendingCartBatch, setPendingCartBatch] = useState<{ product: Product; quantity: number }[] | null>(null);
  const [demoTourOpen, setDemoTourOpen] = useState(false);
  const [demoStepIndex, setDemoStepIndex] = useState(0);
  const [authModal, setAuthModal] = useState<AuthModalState>({
    open: false,
    role: 'shopkeeper',
    lockRole: false,
    contextMessage: null,
  });

  const notify = useCallback((message: string, tone: 'success' | 'error' = 'success') => {
    const id = Date.now();
    setToast({ id, message, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3600);
  }, []);

  const store = useVyapaarStore(notify);

  const handleSelectDemoStep = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(DEMO_TOUR_STEPS.length - 1, index));
      const step = DEMO_TOUR_STEPS[clamped];
      setDemoStepIndex(clamped);
      setDemoTourOpen(true);

      // Seamlessly activate pre-loaded Demo Shopkeeper session so the user never hits a login wall during the tour
      if (step.appMode === 'dashboard' && !store.isShopkeeperLoggedIn) {
        store.handleDemoLogin({
          role: 'shopkeeper',
          uid: 'demo_shopkeeper_rajesh',
          name: store.shopProfile.ownerName || 'Rajesh Sharma',
          email: 'owner@apnabazaar.local',
          phone: store.shopProfile.phone || '+91 98765 43210',
          mode: 'demo',
        });
      }

      setAppMode(step.appMode);
      if (step.dashboardTab) {
        setActiveTab(step.dashboardTab);
      }

      window.setTimeout(() => {
        if (step.scrollTargetId) {
          document.getElementById(step.scrollTargetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }, 260);
    },
    [store]
  );

  const handleStartDemoTour = useCallback(() => {
    handleSelectDemoStep(0);
    notify('VyapaarNiti AI Live Guided Demo shuru ho gaya! "Agla Step" ya "Auto-Play" dabayein.', 'success');
  }, [handleSelectDemoStep, notify]);

  const handleOpenAuthModal = useCallback((role: 'shopkeeper' | 'customer') => {
    setAuthModal({ open: true, role, lockRole: false, contextMessage: null });
  }, []);

  const handleSelectShopkeeper = useCallback(() => {
    if (store.isShopkeeperLoggedIn) {
      setAppMode('dashboard');
      return;
    }
    setAuthModal({
      open: true,
      role: 'shopkeeper',
      lockRole: true,
      contextMessage: 'Dukaandar Dashboard mein login karein — Apna Bazaar ka poora data pehle se ready hai!',
    });
  }, [store.isShopkeeperLoggedIn]);

  const handleSelectCustomer = useCallback(() => {
    // Customers enter Digital Dukaan immediately WITHOUT forcing login
    setAppMode('storefront');
  }, []);

  const handleRequireCustomerLoginForCart = useCallback((product: Product) => {
    setPendingCartProduct(product);
    setAuthModal({
      open: true,
      role: 'customer',
      lockRole: true,
      contextMessage: `"${product.name}" ko Cart mein add karne ke liye 10 second mein apna Naam aur Mobile Number daalein — item turant cart mein jud jayega!`,
    });
  }, []);

  const handleRequireCustomerLoginForBatch = useCallback(
    (entries: { product: Product; quantity: number }[], sourceLabel: string) => {
      setPendingCartBatch(entries);
      setAuthModal({
        open: true,
        role: 'customer',
        lockRole: true,
        contextMessage: `${sourceLabel} ke ${entries.length} items ko 1 click mein Cart mein daalne ke liye apna Naam aur Mobile Number daalein — poori list turant cart mein add ho jayegi!`,
      });
    },
    []
  );

  const handleOpenCustomerLogin = useCallback(() => {
    setAuthModal({
      open: true,
      role: 'customer',
      lockRole: true,
      contextMessage: null,
    });
  }, []);

  const handleGoogleLogin = useCallback(
    async (targetRole: 'shopkeeper' | 'customer') => {
      await store.handleGoogleLogin();
      if (targetRole === 'customer') {
        setAppMode('storefront');
      } else {
        setAppMode('dashboard');
      }
    },
    [store]
  );

  const handleDemoLogin = useCallback(
    (session: Parameters<typeof store.handleDemoLogin>[0]) => {
      store.handleDemoLogin(session);
      if (session.role === 'customer') {
        setAppMode('storefront');
      } else {
        setAppMode('dashboard');
      }
    },
    [store]
  );

  const handleLogout = useCallback(async () => {
    await store.handleLogout();
    setPendingCartProduct(null);
    setPendingCartBatch(null);
    if (appMode === 'dashboard') {
      setAppMode('welcome');
    }
  }, [store, appMode]);

  return (
    <ErrorBoundary>
      <AnimatePresence mode="wait">
        {appMode === 'welcome' && (
          <motion.div
            key="welcome"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
          >
            <RoleGatewayScreen
              shopProfile={store.shopProfile}
              products={store.publicProducts}
              activeActor={store.activeActor}
              onSelectShopkeeper={handleSelectShopkeeper}
              onSelectCustomer={handleSelectCustomer}
              onOpenAuthModal={handleOpenAuthModal}
              onStartDemoTour={handleStartDemoTour}
            />
          </motion.div>
        )}

        {appMode === 'dashboard' && (
          <motion.div
            key="dashboard"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
          >
            <ShopkeeperShell
              activeTab={activeTab}
              onChangeTab={setActiveTab}
              onGoHome={() => setAppMode('welcome')}
              onSwitchToStorefront={() => setAppMode('storefront')}
              onStartDemoTour={handleStartDemoTour}
              activeActor={store.activeActor}
              isShopkeeperLoggedIn={store.isShopkeeperLoggedIn}
              isCloudAdminActive={store.isCloudAdminActive}
              canSyncToCloud={Boolean(store.firebaseUser && store.isFirebaseAdmin)}
              syncingCloud={store.syncingCloud}
              shopProfile={store.shopProfile}
              products={store.adminProducts}
              offers={store.adminOffers}
              orders={store.adminOrders}
              demandEvents={store.demandEvents}
              onOpenAuthModal={handleOpenAuthModal}
              onLogout={handleLogout}
              onSyncToCloud={store.handleSyncDemoToCloud}
              actions={store.actions}
              onNotify={notify}
            />
          </motion.div>
        )}

        {appMode === 'storefront' && (
          <motion.div
            key="storefront"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
          >
            <DigitalDukaanView
              shopProfile={store.shopProfile}
              products={store.publicProducts}
              offers={store.publicOffers}
              customerOrders={store.customerOrders}
              activeActor={store.activeActor}
              pendingAutoAddProduct={pendingCartProduct}
              onConsumeAutoAddProduct={() => setPendingCartProduct(null)}
              pendingAutoAddBatch={pendingCartBatch}
              onConsumeAutoAddBatch={() => setPendingCartBatch(null)}
              onRequireCustomerLoginForCart={handleRequireCustomerLoginForCart}
              onRequireCustomerLoginForBatch={handleRequireCustomerLoginForBatch}
              onOpenCustomerLogin={handleOpenCustomerLogin}
              onLogout={handleLogout}
              onGoHome={() => setAppMode('welcome')}
              onStartDemoTour={handleStartDemoTour}
              onPlaceOrder={store.actions.placeOrder}
              onCancelOrder={store.actions.cancelOrder}
              onTrackView={store.actions.trackProductView}
              onTrackSearch={store.actions.trackSearch}
              onNotify={notify}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <InteractiveDemoGuide
        open={demoTourOpen}
        stepIndex={demoStepIndex}
        onSelectStep={handleSelectDemoStep}
        onClose={() => setDemoTourOpen(false)}
      />

      <AuthModal
        open={authModal.open}
        initialRole={authModal.role}
        lockRole={authModal.lockRole}
        contextMessage={authModal.contextMessage}
        onClose={() => {
          setAuthModal((prev) => ({ ...prev, open: false }));
        }}
        onGoogleLogin={handleGoogleLogin}
        onDemoLogin={handleDemoLogin}
      />

      {/* Animated Feedback Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className={`fixed right-5 z-50 max-w-sm px-4 py-3 rounded-xl text-sm font-bold shadow-xl border ${
              demoTourOpen ? 'top-20' : 'bottom-5'
            } ${
              toast.tone === 'error'
                ? 'bg-rose-600 text-white border-rose-500'
                : 'bg-[#131C2E] text-white border-amber-400/40'
            }`}
          >
            {toast.message}
          </motion.div>
        )}
      </AnimatePresence>
    </ErrorBoundary>
  );
}
