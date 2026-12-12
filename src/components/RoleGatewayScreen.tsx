import { motion } from 'motion/react';
import {
  ArrowRight,
  BarChart3,
  Check,
  Clock,
  IndianRupee,
  MapPin,
  Package,
  Phone,
  PlayCircle,
  ShoppingBag,
  Store,
  Tag,
  Truck,
} from 'lucide-react';
import { GATEWAY_IMAGES } from '../lib/demoSeed';
import { formatINR } from '../lib/pricingEngine';
import type { ActiveActor } from '../lib/useVyapaarStore';
import type { Product, ShopProfile } from '../types';
import { ProductVisual } from './ProductVisual';

interface RoleGatewayScreenProps {
  shopProfile: ShopProfile;
  products: Product[];
  activeActor: ActiveActor | null;
  onSelectShopkeeper: () => void;
  onSelectCustomer: () => void;
  onOpenAuthModal: (role: 'shopkeeper' | 'customer') => void;
  onStartDemoTour: () => void;
}

export function RoleGatewayScreen({
  shopProfile,
  products,
  activeActor,
  onSelectShopkeeper,
  onSelectCustomer,
  onOpenAuthModal,
  onStartDemoTour,
}: RoleGatewayScreenProps) {
  const activeProducts = products.filter((p) => p.isActive).slice(0, 12);

  return (
    <div className="min-h-screen bg-[#FFFDF8] text-slate-900 flex flex-col">
      {/* Subtle Festive Indian Tricolor-Inspired Marigold & Peacock Top Ribbon */}
      <div className="h-1.5 w-full bg-gradient-to-r from-[#EA580C] via-[#F59E0B] to-[#0F766E]" />

      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-orange-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Unmistakable VyapaarNiti AI Wordmark */}
          <a
            href="#vyapaarniti-top"
            className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            <span className="text-[#EA580C]">Vyapaar</span>
            <span className="text-[#0F766E]">Niti</span>{' '}
            <span className="text-slate-900">AI</span>
          </a>

          {/* Zone 2: Concise Single-Line Navigation Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-700">
            <a href="#role-cards" className="hover:text-[#EA580C] transition-colors whitespace-nowrap shrink-0">
              Dukaandar Portal
            </a>
            <a href="#role-cards" className="hover:text-[#0F766E] transition-colors whitespace-nowrap shrink-0">
              Customer Dukaan
            </a>
            <a href="#taaza-catalog" className="hover:text-[#EA580C] transition-colors whitespace-nowrap shrink-0">
              Taaza Products
            </a>
            <a href="#dukaan-pata" className="hover:text-[#0F766E] transition-colors whitespace-nowrap shrink-0">
              Dukaan Info
            </a>
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => onOpenAuthModal('shopkeeper')}
              className="px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-[#EA580C] to-[#D97706] hover:from-[#DC4E07] hover:to-[#C26705] rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            >
              {activeActor ? `${activeActor.name.split(' ')[0]} · Account` : 'Login Karein'}
            </button>
          </div>
        </div>
      </header>

      <main id="vyapaarniti-top" className="flex-1">
        {/* Hero Intro Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-6 text-center">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-3xl mx-auto"
          >
            <p className="text-sm font-semibold text-[#EA580C]">
              Namaste! Swagat hai VyapaarNiti AI par · {shopProfile.shopName}
            </p>
            <h1 className="mt-3 text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 leading-[1.12]">
              Apni Local Dukaan ke Liye Smart Pricing aur Digital Dukaan
            </h1>
            <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed">
              Bilkul zero confusion! Neeche batayein aap <strong className="text-[#0F766E]">Dukaandar</strong> hain ya{' '}
              <strong className="text-[#EA580C]">Customer</strong> — ya seedhe 1 click mein poora interactive live demo dekhein.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onStartDemoTour}
                className="px-6 py-3 text-sm sm:text-base font-bold text-white bg-[#131C2E] hover:bg-slate-800 rounded-2xl inline-flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md"
              >
                <PlayCircle className="w-5 h-5 text-amber-400" />
                Poora Live Product Demo Dekhein (7-Step Tour)
              </button>
            </div>
          </motion.div>
        </section>

        {/* Two Crystal-Clear Role Gateway Cards */}
        <section id="role-cards" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-7 items-stretch">
            {/* Role Card 1: Dukaandar (Shopkeeper) */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
              whileHover={{ y: -4 }}
              className="bg-white border-2 border-teal-200 hover:border-[#0F766E] rounded-3xl overflow-hidden flex flex-col shadow-sm hover:shadow-xl transition-all"
            >
              <div className="relative aspect-[16/9] overflow-hidden bg-teal-950">
                <img
                  src={GATEWAY_IMAGES.shopkeeper}
                  alt="Indian kirana shopkeeper using VyapaarNiti AI pricing tablet"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />
                <div className="absolute bottom-4 left-5 right-5 text-white">
                  <p className="text-xs font-semibold text-amber-300">
                    Sirf Dukaandar (Shop Owner) ke Liye · Login Zaroori
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-bold mt-0.5">
                    Main Dukaandar Hoon
                  </h2>
                </div>
              </div>

              <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between gap-6 bg-gradient-to-b from-white to-teal-50/40">
                <div className="space-y-4">
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Apni dukaan ka poora hisaab-kitaab, munafa aur competitor ke rates ek jagah samjhein.{' '}
                    <strong className="text-slate-900">Apna Bazaar ka poora data pehle se ready hai!</strong>
                  </p>

                  <ul className="space-y-2.5 text-sm text-slate-800">
                    <li className="flex items-start gap-2.5">
                      <IndianRupee className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" />
                      <span>
                        <strong>Smart Pricing &amp; Competitor Compare:</strong> Kharid daam, profit margin aur padosi rate comparison
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Package className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" />
                      <span>
                        <strong>Products, Stock &amp; CSV Upload:</strong> Low-stock alerts aur 1-click stock update
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <BarChart3 className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" />
                      <span>
                        <strong>Orders, Offers &amp; Demand Insights:</strong> Customer kya search kar raha hai aur kya zyada bik raha hai
                      </span>
                    </li>
                  </ul>
                </div>

                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={onSelectShopkeeper}
                    className="w-full py-3.5 px-5 text-sm sm:text-base font-bold text-white bg-gradient-to-r from-[#0F766E] to-[#0D9488] hover:from-[#0D655E] hover:to-[#0F766E] rounded-2xl inline-flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm"
                  >
                    <Store className="w-5 h-5" />
                    {activeActor?.role === 'shopkeeper'
                      ? 'Dukaandar Dashboard Kholo'
                      : 'Dukaandar Login & Dashboard Kholo'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <p className="text-center text-xs text-slate-500">
                    Quick Demo PIN <span className="font-mono font-bold text-slate-700">1234</span> pehle se bhara hai · Google Cloud Sync bhi uplabdh
                  </p>
                </div>
              </div>
            </motion.div>

            {/* Role Card 2: Customer (Grahak) */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
              whileHover={{ y: -4 }}
              className="bg-white border-2 border-orange-200 hover:border-[#EA580C] rounded-3xl overflow-hidden flex flex-col shadow-sm hover:shadow-xl transition-all"
            >
              <div className="relative aspect-[16/9] overflow-hidden bg-orange-950">
                <img
                  src={GATEWAY_IMAGES.customer}
                  alt="Vibrant Indian grocery basket with basmati rice, mustard oil, spices and fresh herbs"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />
                <div className="absolute bottom-4 left-5 right-5 text-white">
                  <p className="text-xs font-semibold text-amber-300">
                    Sirf Grahak (Customer) ke Liye · Bina Login Dekhein
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-bold mt-0.5">
                    Main Customer Hoon
                  </h2>
                </div>
              </div>

              <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between gap-6 bg-gradient-to-b from-white to-orange-50/45">
                <div className="space-y-4">
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Apne bharosemand local store <strong className="text-slate-900">{shopProfile.shopName}</strong> se rozana ka taaza rashan aur masale seedhe phone se mangwayein.
                  </p>

                  <ul className="space-y-2.5 text-sm text-slate-800">
                    <li className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" />
                      <span>
                        <strong>Bina Login Browse Karein:</strong> Saare products, photos aur taaza daam turant dekhein
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Tag className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" />
                      <span>
                        <strong>Special Offers &amp; Combos:</strong> Har rashan order par seedhi bachat aur coupon deals
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Truck className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" />
                      <span>
                        <strong>Fast Delivery ya Store Pickup:</strong> 10 second ka simple login sirf Cart mein add karte samay
                      </span>
                    </li>
                  </ul>
                </div>

                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={onSelectCustomer}
                    className="w-full py-3.5 px-5 text-sm sm:text-base font-bold text-white bg-gradient-to-r from-[#EA580C] to-[#F59E0B] hover:from-[#DC4E07] hover:to-[#D97706] rounded-2xl inline-flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm"
                  >
                    <ShoppingBag className="w-5 h-5" />
                    Digital Dukaan Dekhein (Shopping Shuru Karein)
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <p className="text-center text-xs text-slate-500">
                    Browse karne ke liye koi login nahi chahiye · Login sirf item Cart mein dalne par
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Live Photo Preview Strip of All 8 Indian Kirana Products */}
        <section id="taaza-catalog" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div>
              <p className="text-xs font-semibold text-[#0F766E]">
                VyapaarNiti AI · Live Store Showcase
              </p>
              <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-slate-900">
                Dukaan ke Taaza Products ki Jhalak
              </h2>
            </div>
            <button
              type="button"
              onClick={onSelectCustomer}
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#EA580C] hover:underline cursor-pointer self-start sm:self-auto"
            >
              Poori Digital Dukaan Dekhein
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {activeProducts.map((item, idx) => (
              <motion.button
                key={item.id}
                type="button"
                onClick={onSelectCustomer}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: idx * 0.03 }}
                whileHover={{ y: -4 }}
                className="bg-white border border-orange-100 hover:border-orange-300 rounded-2xl overflow-hidden text-left shadow-xs hover:shadow-md transition-all cursor-pointer group"
              >
                <div className="overflow-hidden">
                  <ProductVisual
                    imageUrl={item.imageUrl}
                    name={item.name}
                    category={item.category}
                    unit={item.unit}
                    className="aspect-[4/3] w-full group-hover:scale-[1.04] transition-transform duration-200"
                  />
                </div>
                <div className="p-3.5">
                  <p className="text-[11px] font-medium text-slate-500 truncate">
                    {item.category} · {item.unit}
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-slate-900 truncate">{item.name}</p>
                  <div className="mt-1.5 flex items-baseline gap-2">
                    <span className="text-base font-extrabold font-mono tabular-nums text-[#0F766E]">
                      {formatINR(item.sellingPrice)}
                    </span>
                    {item.mrp > item.sellingPrice && (
                      <span className="text-xs font-mono tabular-nums text-slate-400 line-through">
                        {formatINR(item.mrp)}
                      </span>
                    )}
                  </div>
                </div>
              </motion.button>
            ))}
          </div>
        </section>
      </main>

      {/* Clean Indian Store Info Footer */}
      <footer id="dukaan-pata" className="bg-white border-t border-orange-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <p className="font-display text-xl font-extrabold text-slate-900">
              <span className="text-[#EA580C]">Vyapaar</span>
              <span className="text-[#0F766E]">Niti</span> AI
            </p>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Local dukandaaron ke liye Smart Pricing Intelligence aur grahakon ke liye bharosemand Digital Dukaan platform.
            </p>
          </div>
          <div className="space-y-2 text-sm text-slate-600">
            <p className="font-bold text-slate-900">{shopProfile.shopName}</p>
            <p className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" />
              <span>{shopProfile.address}</span>
            </p>
            <p className="flex items-center gap-2 font-mono">
              <Phone className="w-4 h-4 text-[#0F766E] shrink-0" />
              <span>{shopProfile.phone}</span>
            </p>
          </div>
          <div className="space-y-2 text-sm text-slate-600">
            <p className="font-bold text-slate-900">Samay aur Delivery</p>
            <p className="flex items-start gap-2">
              <Clock className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" />
              <span>{shopProfile.openingHours}</span>
            </p>
            <p className="text-xs text-slate-500">{shopProfile.deliveryNote}</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
