import { useState } from 'react';
import { motion } from 'motion/react';
import { Plus, Tag, Trash2 } from 'lucide-react';
import { formatINR } from '../../lib/pricingEngine';
import type { OfferUpsertPayload } from '../../lib/storeService';
import type { Offer, OfferType } from '../../types';

interface OffersViewProps {
  offers: Offer[];
  onSaveOffer: (payload: OfferUpsertPayload, existing?: Offer | null) => Promise<void>;
  onDeleteOffer: (offerId: string) => Promise<void>;
  onNotify: (message: string, tone?: 'success' | 'error') => void;
}

export function OffersView({ offers, onSaveOffer, onDeleteOffer, onNotify }: OffersViewProps) {
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    offerType: 'percentage' as OfferType,
    discountValue: '10',
    minOrderAmount: '400',
    code: 'BACHAT10',
    validUntil: '2026-12-31',
    isActive: true,
  });

  async function handleCreateOffer(e: React.FormEvent) {
    e.preventDefault();
    if (form.title.trim().length < 2 || form.code.trim().length < 2) {
      onNotify('Offer ka title aur coupon code dono zaroori hain.', 'error');
      return;
    }
    setSaving(true);
    try {
      await onSaveOffer({
        title: form.title,
        description: form.description || 'Digital Dukaan ke grahakon ke liye special bachat offer.',
        offerType: form.offerType,
        discountValue: Number(form.discountValue) || 10,
        minOrderAmount: Number(form.minOrderAmount) || 0,
        code: form.code,
        validUntil: form.validUntil,
        isActive: form.isActive,
      });
      setCreating(false);
      setForm({
        title: '',
        description: '',
        offerType: 'percentage',
        discountValue: '10',
        minOrderAmount: '400',
        code: 'BACHAT10',
        validUntil: '2026-12-31',
        isActive: true,
      });
      onNotify('Naya offer Digital Dukaan par live ho gaya!', 'success');
    } catch {
      onNotify('Offer save nahi ho paya.', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(offer: Offer) {
    try {
      await onSaveOffer(
        {
          title: offer.title,
          description: offer.description,
          offerType: offer.offerType,
          discountValue: offer.discountValue,
          minOrderAmount: offer.minOrderAmount,
          code: offer.code,
          validUntil: offer.validUntil,
          isActive: !offer.isActive,
        },
        offer
      );
      onNotify(offer.isActive ? `${offer.code} pause kar diya gaya.` : `${offer.code} dobara active ho gaya!`, 'success');
    } catch {
      onNotify('Offer status update nahi ho paya.', 'error');
    }
  }

  async function handleDelete(offer: Offer) {
    try {
      await onDeleteOffer(offer.id);
      onNotify(`${offer.code} delete ho gaya.`, 'success');
    } catch {
      onNotify('Offer delete nahi ho paya.', 'error');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Discounts, Offers &amp; Combo Deals
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Slow-moving stock nikalne ya repeat orders badhane ke liye simple offers banayein — ye seedha Digital Dukaan checkout mein apply honge.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreating((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0F766E] rounded-xl hover:bg-[#0D655E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" /> {creating ? 'Form Band Karein' : 'Naya Offer Banayein'}
        </button>
      </div>

      {creating && (
        <motion.form
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          onSubmit={handleCreateOffer}
          className="bg-white border border-teal-200 rounded-2xl p-6 space-y-4 shadow-xs"
        >
          <h2 className="text-base font-bold text-slate-900">Naya Offer / Combo Setup</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <label className="block sm:col-span-2">
              <span className="text-xs font-semibold text-slate-700">Offer Title *</span>
              <input
                required
                type="text"
                maxLength={120}
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="Jaise: Weekend Kirana Bachat — ₹75 Off"
                className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-slate-700">Coupon Code *</span>
              <input
                required
                type="text"
                maxLength={30}
                value={form.code}
                onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                placeholder="WEEKEND75"
                className="mt-1 w-full px-3 py-2 text-sm font-mono uppercase border border-slate-300 rounded-lg"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-slate-700">Offer Type</span>
              <select
                value={form.offerType}
                onChange={(e) => setForm((f) => ({ ...f, offerType: e.target.value as OfferType }))}
                className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="percentage">Percentage Discount (%)</option>
                <option value="flat">Flat Discount (₹)</option>
                <option value="combo">Combo Deal (₹ Off)</option>
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-slate-700">
                Discount Value ({form.offerType === 'percentage' ? '%' : '₹'}) *
              </span>
              <input
                required
                type="number"
                min={1}
                max={form.offerType === 'percentage' ? 60 : 5000}
                value={form.discountValue}
                onChange={(e) => setForm((f) => ({ ...f, discountValue: e.target.value }))}
                className="mt-1 w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-slate-700">Min Order Amount (₹)</span>
              <input
                type="number"
                min={0}
                value={form.minOrderAmount}
                onChange={(e) => setForm((f) => ({ ...f, minOrderAmount: e.target.value }))}
                className="mt-1 w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-slate-700">Valid Until</span>
              <input
                type="date"
                value={form.validUntil}
                onChange={(e) => setForm((f) => ({ ...f, validUntil: e.target.value }))}
                className="mt-1 w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </label>
            <div className="flex items-end">
              <button
                type="submit"
                disabled={saving}
                className="w-full px-4 py-2 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Save Ho Raha Hai...' : 'Offer Live Karein'}
              </button>
            </div>
          </div>
          <label className="block">
            <span className="text-xs font-semibold text-slate-700">Offer Details (Hinglish mein)</span>
            <input
              type="text"
              maxLength={300}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Grahakon ko offer ki shartein saaf batayein..."
              className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </label>
        </motion.form>
      )}

      {offers.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
          <Tag className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="mt-3 text-sm font-semibold text-slate-900">Abhi koi active offer nahi hai</p>
          <p className="text-xs text-slate-500 mt-1">Pehla offer banayein taaki Digital Dukaan par customers ko special deals dikhein.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {offers.map((offer, i) => (
            <motion.div
              key={offer.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18, delay: i * 0.04 }}
              className={`border rounded-2xl p-5 flex flex-col justify-between gap-4 ${
                offer.isActive
                  ? 'bg-gradient-to-br from-amber-50/70 via-white to-teal-50/40 border-amber-200'
                  : 'bg-white border-slate-200 opacity-75'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-bold text-amber-800">{offer.code}</span>
                  <span className={offer.isActive ? 'text-emerald-700 font-semibold' : 'text-slate-500'}>
                    {offer.isActive ? 'Live on Dukaan' : 'Paused'}
                  </span>
                </div>
                <h3 className="mt-2 text-base font-bold text-slate-900">{offer.title}</h3>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">{offer.description}</p>
                <div className="mt-4 pt-3 border-t border-amber-200/60 flex items-center justify-between text-xs text-slate-700 font-mono tabular-nums">
                  <span>
                    Discount: {offer.offerType === 'percentage' ? `${offer.discountValue}%` : formatINR(offer.discountValue)}
                  </span>
                  <span>Min Bill: {formatINR(offer.minOrderAmount)}</span>
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => handleToggle(offer)}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
                >
                  {offer.isActive ? 'Pause Karein' : 'Active Karein'}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(offer)}
                  className="p-1.5 text-slate-500 hover:text-rose-600 rounded-lg hover:bg-rose-50 cursor-pointer"
                  aria-label="Offer delete karein"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
