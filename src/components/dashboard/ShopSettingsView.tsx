import { useEffect, useState } from 'react';
import { Cloud, Database, Save } from 'lucide-react';
import type { ShopProfile } from '../../types';

interface ShopSettingsViewProps {
  profile: ShopProfile;
  isCloudSynced: boolean;
  canSyncToCloud: boolean;
  syncingCloud: boolean;
  onSaveProfile: (profile: Omit<ShopProfile, 'updatedAt'>) => Promise<void>;
  onResetDemo: () => Promise<void>;
  onSyncToCloud: () => Promise<void>;
  onNotify: (message: string, tone?: 'success' | 'error') => void;
}

export function ShopSettingsView({
  profile,
  isCloudSynced,
  canSyncToCloud,
  syncingCloud,
  onSaveProfile,
  onResetDemo,
  onSyncToCloud,
  onNotify,
}: ShopSettingsViewProps) {
  const [form, setForm] = useState({
    shopName: profile.shopName,
    ownerName: profile.ownerName,
    address: profile.address,
    phone: profile.phone,
    openingHours: profile.openingHours,
    deliveryNote: profile.deliveryNote,
    defaultMinMarginPct: String(profile.defaultMinMarginPct),
    freeDeliveryMinOrder: String(profile.freeDeliveryMinOrder),
  });
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);

  useEffect(() => {
    setForm({
      shopName: profile.shopName,
      ownerName: profile.ownerName,
      address: profile.address,
      phone: profile.phone,
      openingHours: profile.openingHours,
      deliveryNote: profile.deliveryNote,
      defaultMinMarginPct: String(profile.defaultMinMarginPct),
      freeDeliveryMinOrder: String(profile.freeDeliveryMinOrder),
    });
  }, [profile]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveProfile({
        shopName: form.shopName,
        ownerName: form.ownerName,
        address: form.address,
        phone: form.phone,
        openingHours: form.openingHours,
        deliveryNote: form.deliveryNote,
        defaultMinMarginPct: Number(form.defaultMinMarginPct) || 15,
        freeDeliveryMinOrder: Number(form.freeDeliveryMinOrder) || 500,
        demoSeeded: profile.demoSeeded,
      });
      onNotify('Dukaan ki settings aur default margin save ho gaya!', 'success');
    } catch {
      onNotify('Settings save nahi ho paayi.', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleSeedDemo() {
    setSeeding(true);
    try {
      await onResetDemo();
      onNotify('Sample kirana products, demo competitor prices, offers aur orders fresh load ho gaye!', 'success');
    } catch {
      onNotify('Demo data reset nahi ho paya.', 'error');
    } finally {
      setSeeding(false);
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
          Dukaan Settings &amp; Default Margin
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Ye details Digital Dukaan par customers ko dikhti hain, aur default minimum margin Smart Pricing mein use hota hai.
        </p>
      </div>

      <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5 shadow-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block">
            <span className="text-xs font-semibold text-slate-700">Dukaan Ka Naam *</span>
            <input
              required
              type="text"
              maxLength={100}
              value={form.shopName}
              onChange={(e) => setForm((f) => ({ ...f, shopName: e.target.value }))}
              className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-slate-700">Shopkeeper Naam *</span>
            <input
              required
              type="text"
              maxLength={80}
              value={form.ownerName}
              onChange={(e) => setForm((f) => ({ ...f, ownerName: e.target.value }))}
              className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-slate-700">Phone / WhatsApp Number *</span>
            <input
              required
              type="text"
              maxLength={30}
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              className="mt-1 w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-slate-700">Opening Hours *</span>
            <input
              required
              type="text"
              maxLength={120}
              value={form.openingHours}
              onChange={(e) => setForm((f) => ({ ...f, openingHours: e.target.value }))}
              className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </label>
        </div>

        <label className="block">
          <span className="text-xs font-semibold text-slate-700">Dukaan Ka Poora Pata *</span>
          <textarea
            required
            rows={2}
            maxLength={240}
            value={form.address}
            onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
            className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </label>

        <label className="block">
          <span className="text-xs font-semibold text-slate-700">Delivery &amp; Pickup Note</span>
          <input
            type="text"
            maxLength={160}
            value={form.deliveryNote}
            onChange={(e) => setForm((f) => ({ ...f, deliveryNote: e.target.value }))}
            className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100">
          <label className="block">
            <span className="text-xs font-semibold text-slate-700">Default Minimum Profit Margin (%)</span>
            <input
              type="number"
              min={1}
              max={80}
              value={form.defaultMinMarginPct}
              onChange={(e) => setForm((f) => ({ ...f, defaultMinMarginPct: e.target.value }))}
              className="mt-1 w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-slate-700">Free Home Delivery Min Order (₹)</span>
            <input
              type="number"
              min={0}
              value={form.freeDeliveryMinOrder}
              onChange={(e) => setForm((f) => ({ ...f, freeDeliveryMinOrder: e.target.value }))}
              className="mt-1 w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
            />
          </label>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0F766E] rounded-xl hover:bg-[#0D655E] disabled:opacity-60 cursor-pointer"
          >
            <Save className="w-4 h-4" /> {saving ? 'Save Ho Raha Hai...' : 'Settings Save Karein'}
          </button>
        </div>
      </form>

      {/* Cloud Sync & Demo Store Reset */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Database className="w-4 h-4 text-[#0F766E]" />
              Starter Store Data Reset
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              8 Indian kirana products, demo competitor rates, 3 offers aur sample orders ko fresh initial state mein reset karein.
            </p>
          </div>
          <button
            type="button"
            disabled={seeding}
            onClick={handleSeedDemo}
            className="px-4 py-2.5 text-xs font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {seeding ? 'Reset Ho Raha Hai...' : 'Demo Data Reset Karein'}
          </button>
        </div>

        {canSyncToCloud && !isCloudSynced && (
          <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Cloud className="w-4 h-4 text-[#0F766E]" />
                Firebase Cloud Database Sync
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Aap Google Shopkeeper account se signed in hain — 1 click mein poora Apna Bazaar data Firestore Cloud par save karein.
              </p>
            </div>
            <button
              type="button"
              disabled={syncingCloud}
              onClick={onSyncToCloud}
              className="px-4 py-2.5 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#0D655E] rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
            >
              {syncingCloud ? 'Sync Ho Raha Hai...' : 'Firestore Cloud mein Sync Karein'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
