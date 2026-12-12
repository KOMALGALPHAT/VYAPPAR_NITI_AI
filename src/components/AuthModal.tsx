import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, KeyRound, ShieldCheck, ShoppingBag, Store, UserCheck, X } from 'lucide-react';
import type { DemoUserSession } from '../lib/starterData';

interface AuthModalProps {
  open: boolean;
  initialRole?: 'shopkeeper' | 'customer';
  lockRole?: boolean;
  contextMessage?: string | null;
  onClose: () => void;
  onGoogleLogin: (targetRole: 'shopkeeper' | 'customer') => Promise<void>;
  onDemoLogin: (session: DemoUserSession) => void;
}

export function AuthModal({
  open,
  initialRole = 'shopkeeper',
  lockRole = false,
  contextMessage = null,
  onClose,
  onGoogleLogin,
  onDemoLogin,
}: AuthModalProps) {
  const [role, setRole] = useState<'shopkeeper' | 'customer'>(initialRole);
  const [shopPhone, setShopPhone] = useState('98110 45210');
  const [shopPin, setShopPin] = useState('1234');
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [googleBusy, setGoogleBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setRole(initialRole);
    }
  }, [open, initialRole]);

  async function handleGoogleClick() {
    setGoogleBusy(true);
    try {
      await onGoogleLogin(role);
      onClose();
    } finally {
      setGoogleBusy(false);
    }
  }

  function handleQuickShopkeeperSubmit(e: React.FormEvent) {
    e.preventDefault();
    onDemoLogin({
      role: 'shopkeeper',
      uid: 'demo_shopkeeper_rajesh',
      name: 'Rajesh Sharma (Apna Bazaar)',
      email: 'rajesh@apnabazaar.in',
      phone: shopPhone.trim() || '98110 45210',
      mode: 'demo',
    });
    onClose();
  }

  function handleQuickCustomerSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanName = custName.trim() || 'Priya Sharma';
    const cleanPhone = custPhone.trim() || '98765 43210';
    onDemoLogin({
      role: 'customer',
      uid: `demo_cust_${cleanPhone.replace(/\D/g, '').slice(-6) || '101'}`,
      name: cleanName,
      email: 'customer@apnabazaar.in',
      phone: cleanPhone,
      mode: 'demo',
    });
    onClose();
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white border border-orange-200/80 rounded-3xl max-w-md w-full overflow-hidden shadow-2xl"
          >
            {/* Vibrant Indian Header Banner */}
            <div
              className={`px-6 py-5 text-white flex items-start justify-between gap-4 ${
                role === 'shopkeeper'
                  ? 'bg-gradient-to-r from-[#0F766E] via-[#0D9488] to-[#0F766E]'
                  : 'bg-gradient-to-r from-[#EA580C] via-[#F59E0B] to-[#EA580C]'
              }`}
            >
              <div>
                <p className="text-xs font-semibold text-white/90">VyapaarNiti AI Login</p>
                <h2 className="text-xl font-extrabold mt-0.5">
                  {role === 'shopkeeper' ? 'Dukaandar (Owner) Login' : 'Customer (Grahak) Login'}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Login modal band karein"
                className="p-1.5 rounded-lg text-white/85 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Contextual Prompt (e.g., when Customer clicked Add to Cart) */}
              {contextMessage && (
                <div className="p-3.5 rounded-2xl bg-orange-50 border border-orange-200 text-xs font-medium text-orange-950 leading-relaxed">
                  {contextMessage}
                </div>
              )}

              {/* Role Segmented Switch (hidden when locked to Customer for cart-add flow) */}
              {!lockRole && (
                <div className="grid grid-cols-2 gap-1.5 p-1 bg-orange-50/80 border border-orange-100 rounded-2xl">
                  <button
                    type="button"
                    onClick={() => setRole('shopkeeper')}
                    className={`flex items-center justify-center gap-2 py-2.5 px-3 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                      role === 'shopkeeper'
                        ? 'bg-white text-[#0F766E] shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Store className="w-4 h-4 text-[#0F766E]" />
                    Dukaandar
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('customer')}
                    className={`flex items-center justify-center gap-2 py-2.5 px-3 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                      role === 'customer'
                        ? 'bg-white text-[#EA580C] shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <ShoppingBag className="w-4 h-4 text-[#EA580C]" />
                    Customer
                  </button>
                </div>
              )}

              {role === 'shopkeeper' ? (
                <div className="space-y-4">
                  <form onSubmit={handleQuickShopkeeperSubmit} className="space-y-3.5">
                    <div className="p-3.5 rounded-2xl bg-teal-50/90 border border-teal-200 text-xs text-teal-950">
                      <p className="font-bold flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-[#0F766E] shrink-0" />
                        Apna Bazaar ka poora data pehle se ready hai!
                      </p>
                      <p className="mt-1 text-teal-800">
                        Pre-filled PIN (<span className="font-mono font-bold">1234</span>) par click karke seedha apna Dukaandar Dashboard kholein.
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <label className="block">
                        <span className="text-xs font-semibold text-slate-700">Shopkeeper Mobile</span>
                        <input
                          type="text"
                          value={shopPhone}
                          onChange={(e) => setShopPhone(e.target.value)}
                          className="mt-1 w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-xl"
                        />
                      </label>
                      <label className="block">
                        <span className="text-xs font-semibold text-slate-700">4-Digit PIN</span>
                        <input
                          type="password"
                          maxLength={6}
                          value={shopPin}
                          onChange={(e) => setShopPin(e.target.value)}
                          className="mt-1 w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-xl"
                        />
                      </label>
                    </div>
                    <button
                      type="submit"
                      className="w-full py-3 px-4 text-sm font-bold text-white bg-gradient-to-r from-[#0F766E] to-[#0D9488] hover:from-[#0D655E] hover:to-[#0F766E] rounded-xl inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
                    >
                      <KeyRound className="w-4 h-4" />
                      Dukaandar Login Karein
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </form>

                  <div className="relative flex items-center py-0.5">
                    <div className="flex-1 border-t border-slate-200" />
                    <span className="px-3 text-xs text-slate-400">ya Cloud Database Sync ke liye</span>
                    <div className="flex-1 border-t border-slate-200" />
                  </div>

                  <button
                    type="button"
                    disabled={googleBusy}
                    onClick={handleGoogleClick}
                    className="w-full py-2.5 px-4 text-sm font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-xl transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    {googleBusy ? 'Google se connect ho raha hai...' : 'Google Account se Cloud Sync Login'}
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <form onSubmit={handleQuickCustomerSubmit} className="space-y-3.5">
                    {!contextMessage && (
                      <p className="text-xs text-slate-600">
                        Apna naam aur mobile number daalein — Cart mein items save honge aur order track karna bilkul aasaan hoga.
                      </p>
                    )}
                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700">Aapka Naam *</span>
                      <input
                        required
                        type="text"
                        value={custName}
                        onChange={(e) => setCustName(e.target.value)}
                        placeholder="Jaise: Priya Sharma"
                        className="mt-1 w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700">Mobile Number *</span>
                      <input
                        required
                        type="tel"
                        value={custPhone}
                        onChange={(e) => setCustPhone(e.target.value)}
                        placeholder="98765 43210"
                        className="mt-1 w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-xl"
                      />
                    </label>
                    <button
                      type="submit"
                      className="w-full py-3 px-4 text-sm font-bold text-white bg-gradient-to-r from-[#EA580C] to-[#F59E0B] hover:from-[#DC4E07] hover:to-[#D97706] rounded-xl inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
                    >
                      <UserCheck className="w-4 h-4" />
                      {contextMessage ? 'Login Karein & Cart Mein Add Karein' : 'Customer Login Karein'}
                    </button>
                  </form>

                  <div className="relative flex items-center py-0.5">
                    <div className="flex-1 border-t border-slate-200" />
                    <span className="px-3 text-xs text-slate-400">ya</span>
                    <div className="flex-1 border-t border-slate-200" />
                  </div>

                  <button
                    type="button"
                    disabled={googleBusy}
                    onClick={handleGoogleClick}
                    className="w-full py-2.5 px-4 text-sm font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-xl transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    {googleBusy ? 'Google se connect ho raha hai...' : 'Google se Customer Login Karein'}
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
