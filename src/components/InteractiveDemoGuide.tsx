import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Pause,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import type { AppMode, DashboardTab } from '../types';

export interface DemoTourStep {
  id: string;
  stepNumber: number;
  audience: 'Overview' | 'Dukaandar Portal' | 'Customer Dukaan';
  title: string;
  description: string;
  highlightTip: string;
  appMode: AppMode;
  dashboardTab?: DashboardTab;
  scrollTargetId?: string;
}

export const DEMO_TOUR_STEPS: DemoTourStep[] = [
  {
    id: 'gateway',
    stepNumber: 1,
    audience: 'Overview',
    title: '01. VyapaarNiti AI — Alag Dukaandar aur Customer Portal',
    description:
      'Shuruat mein hi zero confusion! Dukaandar apne secure portal se pricing, munafa aur stock sambhalta hai, aur Customer bina login poori Digital Dukaan dekh sakta hai.',
    highlightTip: 'Agla step dabate hi Demo Dukaandar account auto-login ho jayega — aapko kuch type nahi karna padega.',
    appMode: 'welcome',
  },
  {
    id: 'pricing',
    stepNumber: 2,
    audience: 'Dukaandar Portal',
    title: '02. Smart Pricing Intelligence & Competitor Compare',
    description:
      'Har product ka kharid daam, bikri daam, gross profit aur profit margin % turant calculate hota hai. Padosi shop (Demo Data) se rate compare karke AI safe recommended price batata hai.',
    highlightTip: 'Kisi bhi item par "Apply Recommended" click karke turant live price update test kar sakte hain.',
    appMode: 'dashboard',
    dashboardTab: 'pricing',
  },
  {
    id: 'overview',
    stepNumber: 3,
    audience: 'Dukaandar Portal',
    title: '03. Aaj ka Munafa, Low-Stock Alerts & Udhaar Reminders',
    description:
      'Ek hi screen par aaj ki total bikri, estimated profit, kam margin wale items, low-stock warnings aur overdue Udhaar reminders milte hain — saath mein seedhe Hinglish business tips.',
    highlightTip: 'Sidebar mein "Udhaar Manager" par jakar har customer ka baki udhaar aur WhatsApp/SMS reminder bhi dekh sakte hain.',
    appMode: 'dashboard',
    dashboardTab: 'overview',
  },
  {
    id: 'products',
    stepNumber: 4,
    audience: 'Dukaandar Portal',
    title: '04. 14 Real-Photo Products, Quick Templates & CSV Upload',
    description:
      'Store mein pehle se 14 Indian grocery products studio photos ke saath ready hain. Dukaandar 1 click mein stock +/− kar sakta hai, Quick Templates use kar sakta hai ya CSV upload kar sakta hai.',
    highlightTip: 'Koi bhi product photo kabhi empty nahi rehti — category studio photo automatic set ho jati hai.',
    appMode: 'dashboard',
    dashboardTab: 'products',
  },
  {
    id: 'insights',
    stepNumber: 5,
    audience: 'Dukaandar Portal',
    title: '05. Demand Insights: Views vs Asli Confirmed Sales',
    description:
      'Charts saaf dikhate hain ki customers kya zyada dekh/search kar rahe hain aur kya asal mein bik raha hai — customer interest ko kabhi confirmed sale nahi bataya jata.',
    highlightTip: 'Sidebar mein "Orders Manage" par jakar Received se Delivered tak order status bhi live badal sakte hain.',
    appMode: 'dashboard',
    dashboardTab: 'insights',
  },
  {
    id: 'storefront',
    stepNumber: 6,
    audience: 'Customer Dukaan',
    title: '06. Digital Dukaan & Mahine ka Ration (1-Click Repeat Order)',
    description:
      'Ab aap Customer Storefront par hain! Grahak bina login sabhi 14 products, Special Offers aur apna saved "Mahine ka Ration" dekh sakte hain — aur 1 click mein pichhle mahine ki poori kirana list phir se Cart mein daal sakte hain.',
    highlightTip: 'Simple 10-second login sirf Cart mein add karte samay aata hai — uske baad poori Ration List turant cart mein jud jati hai.',
    appMode: 'storefront',
    scrollTargetId: 'dukaan-ration',
  },
  {
    id: 'compare',
    stepNumber: 7,
    audience: 'Customer Dukaan',
    title: '07. Customer Nearby Shops, Distance & Smart Bachat Compare',
    description:
      'Customer apna area chunte hi dusri nearby shops (Demo Data) ki doori (km), time, travel/delivery fee aur total asli kharch compare karke apni seedhi ₹ Bachat dekh sakta hai!',
    highlightTip: 'Demo poora hua! Aap upar kisi bhi area ya product ko badalkar live savings calculation test kar sakte hain.',
    appMode: 'storefront',
    scrollTargetId: 'dukaan-compare',
  },
];

interface InteractiveDemoGuideProps {
  open: boolean;
  stepIndex: number;
  onSelectStep: (index: number) => void;
  onClose: () => void;
}

export function InteractiveDemoGuide({
  open,
  stepIndex,
  onSelectStep,
  onClose,
}: InteractiveDemoGuideProps) {
  const [autoPlay, setAutoPlay] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const currentStep = DEMO_TOUR_STEPS[stepIndex] || DEMO_TOUR_STEPS[0];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === DEMO_TOUR_STEPS.length - 1;

  // Optional auto-play timer (7.5 seconds per step)
  useEffect(() => {
    if (!open || !autoPlay) return;
    if (isLast) {
      setAutoPlay(false);
      return;
    }
    const timer = window.setTimeout(() => {
      onSelectStep(stepIndex + 1);
    }, 7500);
    return () => window.clearTimeout(timer);
  }, [open, autoPlay, stepIndex, isLast, onSelectStep]);

  // Reset autoplay when closed
  useEffect(() => {
    if (!open) {
      setAutoPlay(false);
      setCollapsed(false);
    }
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          aria-label="VyapaarNiti AI Interactive Product Demo"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] max-w-3xl"
        >
          <div className="bg-[#131C2E] text-white border border-amber-400/40 rounded-2xl shadow-2xl overflow-hidden">
            {/* Subtle top progress bar */}
            <div className="h-1 w-full bg-slate-800">
              <div
                className="h-full bg-gradient-to-r from-[#EA580C] via-[#F59E0B] to-[#14B8A6] transition-all duration-300"
                style={{
                  width: `${((stepIndex + 1) / DEMO_TOUR_STEPS.length) * 100}%`,
                }}
              />
            </div>

            {collapsed ? (
              <div className="px-4 py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0 flex items-center gap-2.5 text-xs">
                  <span className="font-mono tabular-nums font-bold text-amber-300 shrink-0">
                    Demo {stepIndex + 1}/{DEMO_TOUR_STEPS.length}
                  </span>
                  <span className="text-slate-400">·</span>
                  <span className="font-semibold text-white truncate">{currentStep.title}</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {!isLast && (
                    <button
                      type="button"
                      onClick={() => onSelectStep(stepIndex + 1)}
                      className="px-2.5 py-1 text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Agla Step
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setCollapsed(false)}
                    className="p-1.5 text-slate-300 hover:text-white cursor-pointer"
                    aria-label="Demo guide bada karein"
                  >
                    <ChevronUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="p-1.5 text-slate-400 hover:text-white cursor-pointer"
                    aria-label="Demo band karein"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-4 sm:p-5 space-y-3.5">
                {/* Header Row: Metadata + Controls */}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-amber-300 font-semibold">
                      <span>Live Guided Demo</span>
                      <span aria-hidden="true">·</span>
                      <span>{currentStep.audience}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        Step {stepIndex + 1} / {DEMO_TOUR_STEPS.length}
                      </span>
                    </div>
                    <h3 className="mt-1 text-sm sm:text-base font-bold text-white leading-snug">
                      {currentStep.title}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setAutoPlay((prev) => !prev)}
                      className={`px-2.5 py-1.5 text-xs font-bold rounded-lg inline-flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer ${
                        autoPlay
                          ? 'bg-teal-500 text-slate-950 hover:bg-teal-400'
                          : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                      }`}
                    >
                      {autoPlay ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      {autoPlay ? 'Auto-Play On' : 'Auto-Play'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setCollapsed(true)}
                      className="p-1.5 text-slate-300 hover:text-white cursor-pointer"
                      title="Chhota karein"
                      aria-label="Demo bar chhota karein"
                    >
                      <ChevronDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={onClose}
                      className="p-1.5 text-slate-400 hover:text-white cursor-pointer"
                      title="Demo band karein"
                      aria-label="Demo band karein"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Plain-language Hinglish Explanation */}
                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                  {currentStep.description}
                </p>

                <p className="text-xs text-teal-300 leading-relaxed">
                  Tip: {currentStep.highlightTip}
                </p>

                {/* Footer Controls: Step Jump Buttons + Prev/Next */}
                <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-1">
                    {DEMO_TOUR_STEPS.map((step, idx) => (
                      <button
                        key={step.id}
                        type="button"
                        onClick={() => {
                          setAutoPlay(false);
                          onSelectStep(idx);
                        }}
                        className={`w-7 h-7 rounded-lg text-xs font-mono font-bold tabular-nums transition-colors cursor-pointer ${
                          idx === stepIndex
                            ? 'bg-gradient-to-r from-[#EA580C] to-[#F59E0B] text-white'
                            : idx < stepIndex
                            ? 'bg-teal-900/70 text-teal-200 hover:bg-teal-800'
                            : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white'
                        }`}
                        title={step.title}
                      >
                        {idx + 1}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isFirst}
                      onClick={() => {
                        setAutoPlay(false);
                        onSelectStep(Math.max(0, stepIndex - 1));
                      }}
                      className="px-3 py-1.5 text-xs font-semibold text-slate-200 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 rounded-lg inline-flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      Pichhla
                    </button>

                    {isLast ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setAutoPlay(false);
                            onSelectStep(0);
                          }}
                          className="px-3 py-1.5 text-xs font-semibold text-amber-300 bg-slate-800 hover:bg-slate-700 rounded-lg inline-flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Phir Se Dekhein
                        </button>
                        <button
                          type="button"
                          onClick={onClose}
                          className="px-4 py-1.5 text-xs font-bold text-white bg-gradient-to-r from-[#0F766E] to-[#0D9488] hover:from-[#0D655E] hover:to-[#0F766E] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                        >
                          Khud Explore Karein
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setAutoPlay(false);
                          onSelectStep(stepIndex + 1);
                        }}
                        className="px-4 py-1.5 text-xs font-bold text-white bg-gradient-to-r from-[#EA580C] to-[#F59E0B] hover:from-[#DC4E07] hover:to-[#D97706] rounded-lg inline-flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Agla Step
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
