import { AnimatePresence, motion } from 'motion/react';
import {
  BookmarkPlus,
  CheckCircle2,
  HeartHandshake,
  IndianRupee,
  PartyPopper,
  ShoppingBag,
  Store,
  Truck,
  X,
} from 'lucide-react';
import { formatINR } from '../lib/pricingEngine';
import type { FulfillmentType, PaymentMethod } from '../types';

export interface CustomerThankYouPopupData {
  variant: 'customer_thankyou';
  customerName: string;
  shopName: string;
  orderNumber: string;
  totalAmount: number;
  discountAmount: number;
  fulfillmentType: FulfillmentType;
  paymentMethod: PaymentMethod;
  itemCount: number;
}

export interface ShopkeeperDeliveredPopupData {
  variant: 'shopkeeper_delivered';
  orderNumber: string;
  customerName: string;
  totalAmount: number;
  estimatedProfit: number;
  fulfillmentType: FulfillmentType;
  deliveredTotalCount: number;
}

export type CelebrationPopupPayload = CustomerThankYouPopupData | ShopkeeperDeliveredPopupData;

interface CelebrationPopupProps {
  data: CelebrationPopupPayload | null;
  onClose: () => void;
  onSaveToRation?: () => void;
  onTrackOrder?: () => void;
}

// Deterministic festive confetti burst pieces (compositor-only transform + opacity)
const CONFETTI_PIECES = [
  { id: 1, x: -165, y: -120, rotate: -48, color: 'bg-[#EA580C]', size: 'w-2.5 h-2.5', delay: 0.02 },
  { id: 2, x: -120, y: -155, rotate: 35, color: 'bg-[#F59E0B]', size: 'w-2 h-3.5', delay: 0.05 },
  { id: 3, x: -65, y: -170, rotate: -70, color: 'bg-[#0F766E]', size: 'w-2.5 h-2.5', delay: 0.03 },
  { id: 4, x: 0, y: -175, rotate: 55, color: 'bg-emerald-500', size: 'w-2 h-3.5', delay: 0.06 },
  { id: 5, x: 70, y: -165, rotate: -40, color: 'bg-[#EA580C]', size: 'w-2.5 h-2.5', delay: 0.04 },
  { id: 6, x: 130, y: -145, rotate: 75, color: 'bg-amber-400', size: 'w-2 h-3.5', delay: 0.07 },
  { id: 7, x: 170, y: -105, rotate: -60, color: 'bg-[#14B8A6]', size: 'w-2.5 h-2.5', delay: 0.02 },
  { id: 8, x: -180, y: -40, rotate: 42, color: 'bg-amber-400', size: 'w-2 h-3', delay: 0.08 },
  { id: 9, x: 185, y: -35, rotate: -52, color: 'bg-rose-500', size: 'w-2 h-3', delay: 0.06 },
  { id: 10, x: -140, y: 45, rotate: 68, color: 'bg-emerald-500', size: 'w-2.5 h-2', delay: 0.09 },
  { id: 11, x: 145, y: 50, rotate: -34, color: 'bg-[#F59E0B]', size: 'w-2.5 h-2', delay: 0.08 },
  { id: 12, x: -85, y: -125, rotate: 28, color: 'bg-rose-400', size: 'w-2 h-2', delay: 0.1 },
  { id: 13, x: 92, y: -120, rotate: -28, color: 'bg-teal-400', size: 'w-2 h-2', delay: 0.11 },
];

export function CelebrationPopup({
  data,
  onClose,
  onSaveToRation,
  onTrackOrder,
}: CelebrationPopupProps) {
  return (
    <AnimatePresence>
      {data && (
        <motion.div
          key={data.variant + data.orderNumber}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="relative w-full max-w-md">
            {/* Festive Confetti Burst (Compositor-Only Transform + Opacity) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible"
            >
              {CONFETTI_PIECES.map((piece) => (
                <motion.span
                  key={piece.id}
                  initial={{ opacity: 0, x: 0, y: 0, scale: 0.4, rotate: 0 }}
                  animate={{
                    opacity: [0, 1, 1, 0],
                    x: piece.x,
                    y: piece.y,
                    scale: [0.5, 1.15, 1],
                    rotate: piece.rotate,
                  }}
                  transition={{
                    duration: 1.35,
                    delay: piece.delay,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className={`absolute rounded-xs ${piece.color} ${piece.size}`}
                />
              ))}
            </div>

            {/* Popup Card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="relative bg-white border-2 border-orange-200 rounded-3xl overflow-hidden shadow-2xl"
            >
              {/* Festive Top Ribbon */}
              <div className="h-2 w-full bg-gradient-to-r from-[#EA580C] via-[#F59E0B] to-[#0F766E]" />

              <button
                type="button"
                onClick={onClose}
                aria-label="Popup band karein"
                className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-900 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              {data.variant === 'customer_thankyou' ? (
                <div className="p-6 sm:p-7 text-center space-y-5">
                  <motion.div
                    initial={{ scale: 0.65, rotate: -10 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                    className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-[#EA580C] to-[#F59E0B] text-white flex items-center justify-center shadow-lg"
                  >
                    <HeartHandshake className="w-8 h-8" />
                  </motion.div>

                  <div>
                    <p className="text-xs font-bold text-[#0F766E]">
                      {data.shopName} · Order Confirmed
                    </p>
                    <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                      Dhanyavaad, {data.customerName} ji!
                    </h2>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                      Thank you for shopping with us! Aapka order confirm ho gaya hai aur dukaan par aapka taaza rashan pack hona shuru ho gaya hai.
                    </p>
                  </div>

                  {/* Clean Receipt Summary */}
                  <div className="p-4 rounded-2xl bg-gradient-to-br from-orange-50/90 via-amber-50/50 to-teal-50/50 border border-orange-200/80 text-left text-sm space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600">Order Number</span>
                      <span className="font-mono font-extrabold text-slate-900">{data.orderNumber}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600">Items &amp; Mode</span>
                      <span className="font-semibold text-slate-900 inline-flex items-center gap-1.5">
                        {data.fulfillmentType === 'delivery' ? (
                          <>
                            <Truck className="w-3.5 h-3.5 text-[#0F766E]" /> Home Delivery ({data.itemCount})
                          </>
                        ) : (
                          <>
                            <Store className="w-3.5 h-3.5 text-[#0F766E]" /> Store Pickup ({data.itemCount})
                          </>
                        )}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600">Payment</span>
                      <span className="font-semibold text-slate-800">
                        {data.paymentMethod === 'simulated_upi'
                          ? 'Simulated UPI (Demo)'
                          : data.paymentMethod === 'store_payment'
                          ? 'Dukaan par Payment'
                          : 'Cash on Delivery'}
                      </span>
                    </div>
                    {data.discountAmount > 0 && (
                      <div className="flex items-center justify-between text-[#0F766E] font-bold">
                        <span>Aapki Bachat</span>
                        <span className="font-mono tabular-nums">−{formatINR(data.discountAmount)}</span>
                      </div>
                    )}
                    <div className="pt-2 border-t border-orange-200/70 flex items-baseline justify-between font-extrabold text-slate-900">
                      <span>Total Bill</span>
                      <span className="text-lg font-mono tabular-nums">{formatINR(data.totalAmount)}</span>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {onSaveToRation && (
                      <button
                        type="button"
                        onClick={onSaveToRation}
                        className="w-full py-2.5 px-4 text-xs font-bold text-[#EA580C] bg-orange-50 hover:bg-orange-100 border border-orange-200 rounded-xl inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <BookmarkPlus className="w-4 h-4" />
                        Agle Mahine ke Liye &ldquo;Mahine ka Ration&rdquo; Save Karein
                      </button>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {onTrackOrder && (
                        <button
                          type="button"
                          onClick={onTrackOrder}
                          className="py-3 px-4 text-xs font-bold text-white bg-[#0F766E] hover:bg-[#0D655E] rounded-xl inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          Order Track Karein
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={onClose}
                        className="py-3 px-4 text-xs font-bold text-white bg-gradient-to-r from-[#EA580C] to-[#F59E0B] hover:from-[#DC4E07] hover:to-[#D97706] rounded-xl inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                      >
                        <ShoppingBag className="w-4 h-4" />
                        Aur Shopping Karein
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-6 sm:p-7 text-center space-y-5">
                  <motion.div
                    initial={{ scale: 0.65, rotate: -14 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                    className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-[#0F766E] to-emerald-500 text-white flex items-center justify-center shadow-lg"
                  >
                    <PartyPopper className="w-8 h-8" />
                  </motion.div>

                  <div>
                    <p className="text-xs font-bold text-[#EA580C]">
                      VyapaarNiti AI · Delivery Celebration
                    </p>
                    <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                      Badhai Ho! Order Deliver Ho Gaya!
                    </h2>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                      Shabaash! <strong className="text-slate-900">{data.customerName}</strong> ka order{' '}
                      <span className="font-mono font-bold text-slate-900">{data.orderNumber}</span> safaltapoorvak deliver ho gaya hai aur munafa aapke hisaab mein jud gaya hai.
                    </p>
                  </div>

                  {/* Celebration Earnings Summary */}
                  <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-50 via-teal-50/70 to-amber-50/50 border border-emerald-200 grid grid-cols-2 gap-3 text-left">
                    <div className="p-3 rounded-xl bg-white/90 border border-emerald-100">
                      <p className="text-[11px] font-semibold text-slate-500">Order Bikri</p>
                      <p className="mt-1 text-xl font-extrabold font-mono tabular-nums text-slate-900">
                        {formatINR(data.totalAmount)}
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-white/90 border border-emerald-100">
                      <p className="text-[11px] font-semibold text-emerald-700 inline-flex items-center gap-1">
                        <IndianRupee className="w-3 h-3" /> Est. Munafa
                      </p>
                      <p className="mt-1 text-xl font-extrabold font-mono tabular-nums text-emerald-700">
                        +{formatINR(data.estimatedProfit)}
                      </p>
                    </div>
                    <div className="col-span-2 flex items-center justify-between text-xs text-slate-600 pt-1">
                      <span>
                        Mode: <strong className="text-slate-900">{data.fulfillmentType === 'delivery' ? 'Home Delivery' : 'Store Pickup'}</strong>
                      </span>
                      <span className="font-mono font-bold text-[#0F766E]">
                        Total Delivered: {data.deliveredTotalCount} orders
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full py-3.5 px-5 text-sm font-bold text-white bg-gradient-to-r from-[#0F766E] to-[#0D9488] hover:from-[#0D655E] hover:to-[#0F766E] rounded-xl transition-all cursor-pointer shadow-sm"
                  >
                    Shabaash! Aage Badhein
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
