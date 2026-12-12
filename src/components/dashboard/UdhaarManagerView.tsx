import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  IndianRupee,
  MapPin,
  Phone,
  Plus,
  Search,
  UserPlus,
  Wallet,
  X,
} from 'lucide-react';
import { formatINR } from '../../lib/pricingEngine';
import {
  buildPoliteReminderMessage,
  computeTotalCollected,
  getTodayDateStr,
  getUdhaarReminderInfo,
  type UdhaarCustomer,
  type UdhaarReminderStatus,
} from '../../lib/udhaarStore';
import type { ShopProfile } from '../../types';

interface UdhaarManagerViewProps {
  shopProfile: ShopProfile;
  accounts: UdhaarCustomer[];
  onAddCustomer: (input: {
    customerName: string;
    phone: string;
    address: string;
    initialAmount: number;
    note: string;
    dueDate: string;
  }) => void;
  onAddTransaction: (
    accountId: string,
    type: 'credit' | 'payment',
    amount: number,
    note: string,
    nextDueDate?: string
  ) => void;
  onMarkReminded: (accountId: string) => void;
  onNotify: (message: string, tone?: 'success' | 'error') => void;
}

type FilterMode = 'all' | 'urgent' | 'due_today' | 'pending' | 'settled';

export function UdhaarManagerView({
  shopProfile,
  accounts,
  onAddCustomer,
  onAddTransaction,
  onMarkReminded,
  onNotify,
}: UdhaarManagerViewProps) {
  const [filter, setFilter] = useState<FilterMode>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Add new customer modal state
  const [newModalOpen, setNewModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newNote, setNewNote] = useState('');
  const [newDueDate, setNewDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().slice(0, 10);
  });

  // Quick Credit / Payment entry modal state
  const [txModal, setTxModal] = useState<{
    account: UdhaarCustomer;
    type: 'credit' | 'payment';
    currentBalance: number;
  } | null>(null);
  const [txAmount, setTxAmount] = useState('');
  const [txNote, setTxNote] = useState('');
  const [txDueDate, setTxDueDate] = useState('');

  const enriched = useMemo(() => {
    const priorityRank: Record<UdhaarReminderStatus, number> = {
      overdue: 0,
      due_today: 1,
      upcoming: 2,
      settled: 3,
    };
    return accounts
      .map((acc) => ({
        account: acc,
        info: getUdhaarReminderInfo(acc),
      }))
      .sort((a, b) => {
        const rankDiff = priorityRank[a.info.status] - priorityRank[b.info.status];
        if (rankDiff !== 0) return rankDiff;
        return b.info.balance - a.info.balance;
      });
  }, [accounts]);

  const stats = useMemo(() => {
    const totalPending = enriched.reduce((sum, x) => sum + x.info.balance, 0);
    const urgentList = enriched.filter(
      (x) => x.info.status === 'overdue' || x.info.status === 'due_today'
    );
    const urgentTotal = urgentList.reduce((sum, x) => sum + x.info.balance, 0);
    const activeDebtors = enriched.filter((x) => x.info.balance > 0).length;
    const totalCollected = computeTotalCollected(accounts);
    return {
      totalPending,
      urgentList,
      urgentTotal,
      activeDebtors,
      totalCollected,
    };
  }, [enriched, accounts]);

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enriched.filter(({ account, info }) => {
      if (filter === 'urgent' && info.status !== 'overdue' && info.status !== 'due_today') return false;
      if (filter === 'due_today' && info.status !== 'due_today') return false;
      if (filter === 'pending' && info.balance <= 0) return false;
      if (filter === 'settled' && info.balance > 0) return false;

      if (q) {
        return (
          account.customerName.toLowerCase().includes(q) ||
          account.phone.toLowerCase().includes(q) ||
          account.address.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [enriched, filter, searchQuery]);

  async function handleCopyReminder(account: UdhaarCustomer) {
    const msg = buildPoliteReminderMessage(shopProfile.shopName, shopProfile.phone, account);
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(msg);
      }
      onMarkReminded(account.id);
      onNotify(
        `${account.customerName} ke liye WhatsApp/SMS Reminder copy ho gaya aur aaj ke liye mark ho gaya!`,
        'success'
      );
    } catch {
      onMarkReminded(account.id);
      onNotify(`${account.customerName} ko reminder mark kar diya gaya.`, 'success');
    }
  }

  function openTxModal(account: UdhaarCustomer, type: 'credit' | 'payment', currentBalance: number) {
    setTxModal({ account, type, currentBalance });
    setTxAmount(type === 'payment' && currentBalance > 0 ? String(currentBalance) : '');
    setTxNote(type === 'payment' ? 'Cash / UPI Jama Kiya' : '');
    setTxDueDate(account.dueDate);
  }

  function handleSaveTransaction(e: React.FormEvent) {
    e.preventDefault();
    if (!txModal) return;
    const amt = Number(txAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      onNotify('Kripya sahi ₹ amount darj karein.', 'error');
      return;
    }
    const cleanNote =
      txNote.trim() || (txModal.type === 'credit' ? 'Kirana Samaan Udhaar' : 'Udhaar Payment Jama');
    onAddTransaction(
      txModal.account.id,
      txModal.type,
      Math.round(amt * 100) / 100,
      cleanNote,
      txModal.type === 'credit' && txDueDate ? txDueDate : undefined
    );
    setTxModal(null);
  }

  function handleCreateCustomer(e: React.FormEvent) {
    e.preventDefault();
    const name = newName.trim();
    const phone = newPhone.trim();
    const amt = Number(newAmount);
    if (name.length < 2) {
      onNotify('Customer ka naam darj karein.', 'error');
      return;
    }
    if (phone.length < 6) {
      onNotify('Valid mobile number darj karein.', 'error');
      return;
    }
    if (!Number.isFinite(amt) || amt < 0) {
      onNotify('Sahi udhaar amount darj karein.', 'error');
      return;
    }
    onAddCustomer({
      customerName: name,
      phone,
      address: newAddress.trim() || 'Local Area Customer',
      initialAmount: Math.round(amt * 100) / 100,
      note: newNote.trim() || 'Initial Udhaar Khata Entry',
      dueDate: newDueDate || getTodayDateStr(),
    });
    setNewModalOpen(false);
    setNewName('');
    setNewPhone('');
    setNewAddress('');
    setNewAmount('');
    setNewNote('');
  }

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold text-[#EA580C]">
            Dukaandar Khata Book · Automatic Udhaar Reminders
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Udhaar Manager
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Dukaan mein kiska kitna udhaar baki hai, kab tak wapas aana hai aur kisko aaj yaad dilana hai — sab ek hi jagah manage karein.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setNewModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-gradient-to-r from-[#EA580C] to-[#F59E0B] hover:from-[#DC4E07] hover:to-[#D97706] rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
        >
          <UserPlus className="w-4 h-4" />
          Naya Udhaar Customer Jodein
        </button>
      </div>

      {/* Urgent Reminder Strip for Shopkeeper */}
      {stats.urgentList.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="bg-gradient-to-r from-rose-50 via-orange-50/90 to-amber-50/80 border border-rose-200 rounded-2xl p-5 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <Bell className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  Aaj ke Udhaar Reminders ({stats.urgentList.length} Customers ·{' '}
                  <span className="font-mono tabular-nums text-rose-700">
                    {formatINR(stats.urgentTotal)}
                  </span>{' '}
                  Pending)
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  In customers ki due date aa gayi hai ya nikal chuki hai — 1 click mein polite WhatsApp/SMS reminder copy karein ya jama entry darj karein.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {stats.urgentList.slice(0, 3).map(({ account, info }) => (
              <div
                key={`rem_${account.id}`}
                className="bg-white border border-rose-200/80 rounded-xl p-3.5 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-slate-900 truncate">{account.customerName}</p>
                    <span className="text-sm font-mono font-extrabold tabular-nums text-rose-700 shrink-0">
                      {formatINR(info.balance)}
                    </span>
                  </div>
                  <p className="text-xs text-rose-700 font-semibold mt-0.5">{info.statusText}</p>
                  <p className="text-[11px] text-slate-500 font-mono mt-0.5">{account.phone}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopyReminder(account)}
                    className="flex-1 py-1.5 px-2.5 text-xs font-bold text-white bg-[#131C2E] hover:bg-slate-800 rounded-lg inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Reminder Copy
                  </button>
                  <button
                    type="button"
                    onClick={() => openTxModal(account, 'payment', info.balance)}
                    className="py-1.5 px-2.5 text-xs font-bold text-white bg-[#0F766E] hover:bg-[#0D655E] rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    ₹ Jama
                  </button>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-rose-50/90 to-orange-50/40 border border-rose-200 rounded-2xl p-5">
          <div className="flex items-center justify-between text-rose-800">
            <span className="text-xs font-semibold">Kul Baki Udhaar (Total Pending)</span>
            <Wallet className="w-4 h-4" />
          </div>
          <p className="mt-2.5 text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-rose-950">
            {formatINR(stats.totalPending)}
          </p>
          <p className="mt-1 text-xs text-rose-800/80">
            {stats.activeDebtors} customers ka khata chal raha hai
          </p>
        </div>

        <div className="bg-gradient-to-br from-amber-50/90 to-white border border-amber-200 rounded-2xl p-5">
          <div className="flex items-center justify-between text-amber-800">
            <span className="text-xs font-semibold">Urgent Reminders (Overdue + Aaj)</span>
            <AlertTriangle className="w-4 h-4" />
          </div>
          <p className="mt-2.5 text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-amber-950">
            {stats.urgentList.length} log
          </p>
          <p className="mt-1 text-xs text-amber-900/80 font-mono tabular-nums">
            Urgent Vasooli: {formatINR(stats.urgentTotal)}
          </p>
        </div>

        <div className="bg-gradient-to-br from-emerald-50 to-teal-50/40 border border-emerald-200 rounded-2xl p-5">
          <div className="flex items-center justify-between text-emerald-800">
            <span className="text-xs font-semibold">Total Jama / Vasooli Hua</span>
            <IndianRupee className="w-4 h-4" />
          </div>
          <p className="mt-2.5 text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-emerald-950">
            {formatINR(stats.totalCollected)}
          </p>
          <p className="mt-1 text-xs text-emerald-800/80">Cash aur UPI payment entries</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="flex items-center justify-between text-slate-600">
            <span className="text-xs font-semibold">Total Khata Accounts</span>
            <BookOpen className="w-4 h-4 text-[#0F766E]" />
          </div>
          <p className="mt-2.5 text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-slate-900">
            {accounts.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Pre-loaded Demo Khata + Aapke Naye Entries
          </p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-white border border-orange-200 rounded-2xl">
          {(
            [
              { id: 'all', label: `Sabhi (${accounts.length})` },
              { id: 'urgent', label: `Urgent Reminder (${stats.urgentList.length})` },
              { id: 'pending', label: `Pending (${stats.activeDebtors})` },
              { id: 'settled', label: `Clear (${accounts.length - stats.activeDebtors})` },
            ] as { id: FilterMode; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3.5 py-2 text-xs font-bold rounded-xl transition-colors whitespace-nowrap cursor-pointer ${
                filter === tab.id
                  ? 'bg-[#0F766E] text-white'
                  : 'text-slate-700 hover:text-[#0F766E]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Naam, mobile ya address khojein..."
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:border-[#0F766E] focus:outline-none"
          />
        </div>
      </div>

      {/* Customer Udhaar Khata Cards */}
      {filteredList.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
          <p className="text-sm font-bold text-slate-900">Is filter mein koi udhaar khata nahi mila</p>
          <p className="text-xs text-slate-500 mt-1">
            Naya udhaar customer add karein ya &ldquo;Sabhi&rdquo; tab dekhein.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredList.map(({ account, info }) => {
            const isExpanded = expandedId === account.id;
            const statusColorClass =
              info.status === 'overdue'
                ? 'text-rose-700'
                : info.status === 'due_today'
                ? 'text-[#EA580C]'
                : info.status === 'settled'
                ? 'text-emerald-700'
                : 'text-slate-600';

            return (
              <div
                key={account.id}
                className="bg-white border border-slate-200 hover:border-orange-300 rounded-2xl overflow-hidden transition-colors"
              >
                <div className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Customer Info */}
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
                        {account.customerName}
                      </h3>
                      {account.isDemoAccount && (
                        <>
                          <span aria-hidden="true" className="text-slate-300">·</span>
                          <span className="text-xs font-medium text-slate-500">Demo Khata</span>
                        </>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1 font-mono">
                        <Phone className="w-3.5 h-3.5 text-[#0F766E]" />
                        {account.phone}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#EA580C]" />
                        {account.address}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        Due: {account.dueDate}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 text-xs">
                      <span className={`font-bold inline-flex items-center gap-1 ${statusColorClass}`}>
                        {info.status === 'settled' ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <Bell className="w-3.5 h-3.5" />
                        )}
                        {info.statusText}
                      </span>
                      {account.lastRemindedDate && (
                        <>
                          <span aria-hidden="true" className="text-slate-300">·</span>
                          <span className="text-slate-500">
                            Aakhiri Reminder:{' '}
                            <strong className="font-mono text-slate-700">
                              {account.lastRemindedDate === getTodayDateStr()
                                ? 'Aaj bheja'
                                : account.lastRemindedDate}
                            </strong>
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Balance + Actions */}
                  <div className="flex flex-col sm:flex-row sm:items-center gap-4 shrink-0">
                    <div className="sm:text-right">
                      <p className="text-[11px] font-semibold text-slate-500">Baki Udhaar</p>
                      <p
                        className={`text-2xl font-extrabold font-mono tabular-nums ${
                          info.balance > 0 ? 'text-rose-700' : 'text-emerald-700'
                        }`}
                      >
                        {formatINR(info.balance)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openTxModal(account, 'credit', info.balance)}
                        className="px-3 py-2 text-xs font-bold text-orange-950 bg-orange-100 hover:bg-orange-200 rounded-xl inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Udhaar Likhein
                      </button>

                      {info.balance > 0 && (
                        <>
                          <button
                            type="button"
                            onClick={() => openTxModal(account, 'payment', info.balance)}
                            className="px-3 py-2 text-xs font-bold text-white bg-[#0F766E] hover:bg-[#0D655E] rounded-xl inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                          >
                            <IndianRupee className="w-3.5 h-3.5" />
                            Jama Karein
                          </button>

                          <button
                            type="button"
                            onClick={() => handleCopyReminder(account)}
                            className="px-3 py-2 text-xs font-bold text-white bg-[#131C2E] hover:bg-slate-800 rounded-xl inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            Reminder
                          </button>
                        </>
                      )}

                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : account.id)}
                        className="px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                      >
                        History ({account.transactions.length})
                        {isExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Expandable Khata Passbook History */}
                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.16 }}
                      className="border-t border-slate-100 bg-slate-50/70 px-5 py-4"
                    >
                      <p className="text-xs font-bold text-slate-700 mb-2.5">
                        Khata Passbook — Poora Len-Den Hisaab
                      </p>
                      <div className="divide-y divide-slate-200/70 bg-white border border-slate-200 rounded-xl overflow-hidden">
                        {[...account.transactions].reverse().map((tx) => (
                          <div
                            key={tx.id}
                            className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm"
                          >
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-900 truncate">{tx.note}</p>
                              <p className="text-[11px] text-slate-500 font-mono">
                                {tx.date} · {tx.type === 'credit' ? 'Udhaar Diya' : 'Payment Jama Hua'}
                              </p>
                            </div>
                            <span
                              className={`font-mono font-extrabold tabular-nums shrink-0 ${
                                tx.type === 'credit' ? 'text-rose-700' : 'text-emerald-700'
                              }`}
                            >
                              {tx.type === 'credit' ? '+' : '−'}
                              {formatINR(tx.amount)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      )}

      {/* Add New Udhaar Customer Modal */}
      <AnimatePresence>
        {newModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.18 }}
              className="bg-white border border-orange-200 rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl"
            >
              <div className="p-5 border-b border-orange-100 flex items-center justify-between bg-gradient-to-r from-orange-50 to-amber-50/70">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">Naya Udhaar Khata Kholein</h2>
                  <p className="text-xs text-slate-600">Customer ki details aur due date set karein taaki reminder milta rahe.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setNewModalOpen(false)}
                  className="p-1.5 text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateCustomer} className="p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Customer ka Naam *
                    </label>
                    <input
                      type="text"
                      required
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder="e.g. Suresh Tiwari"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:border-[#0F766E] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Mobile Number *
                    </label>
                    <input
                      type="tel"
                      required
                      value={newPhone}
                      onChange={(e) => setNewPhone(e.target.value)}
                      placeholder="+91 98XXX XXXXX"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:border-[#0F766E] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Pata / Gali / Flat Number
                  </label>
                  <input
                    type="text"
                    value={newAddress}
                    onChange={(e) => setNewAddress(e.target.value)}
                    placeholder="e.g. Sector 18, Gali No. 2"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:border-[#0F766E] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Udhaar Amount (₹) *
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="0.01"
                      required
                      value={newAmount}
                      onChange={(e) => setNewAmount(e.target.value)}
                      placeholder="e.g. 750"
                      className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-200 rounded-xl focus:border-[#0F766E] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Wapsi Reminder Date *
                    </label>
                    <input
                      type="date"
                      required
                      value={newDueDate}
                      onChange={(e) => setNewDueDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-200 rounded-xl focus:border-[#0F766E] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Samaan ka Vivaran (Note)
                  </label>
                  <input
                    type="text"
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    placeholder="e.g. 5kg Atta, 1L Sarson Tel aur Chai"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:border-[#0F766E] focus:outline-none"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setNewModalOpen(false)}
                    className="px-4 py-2.5 text-sm font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 text-sm font-bold text-white bg-gradient-to-r from-[#EA580C] to-[#F59E0B] hover:from-[#DC4E07] hover:to-[#D97706] rounded-xl cursor-pointer"
                  >
                    Khata Save Karein
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Quick Udhaar / Payment Transaction Modal */}
      <AnimatePresence>
        {txModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.18 }}
              className="bg-white border border-slate-200 rounded-3xl max-w-md w-full overflow-hidden shadow-2xl"
            >
              <div className="p-5 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-[#0F766E]">
                    {txModal.account.customerName} · Baki {formatINR(txModal.currentBalance)}
                  </p>
                  <h2 className="text-lg font-extrabold text-slate-900">
                    {txModal.type === 'credit' ? 'Naya Udhaar Likhein' : 'Payment Jama (Vasooli) Karein'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setTxModal(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-900 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveTransaction} className="p-5 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Amount (₹) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    required
                    value={txAmount}
                    onChange={(e) => setTxAmount(e.target.value)}
                    placeholder="₹ Amount daalein"
                    className="w-full px-3.5 py-2.5 text-base font-mono font-bold border border-slate-200 rounded-xl focus:border-[#0F766E] focus:outline-none"
                  />
                  {txModal.type === 'payment' && txModal.currentBalance > 0 && (
                    <div className="mt-2 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setTxAmount(String(txModal.currentBalance))}
                        className="px-2.5 py-1 text-xs font-bold text-[#0F766E] bg-teal-50 hover:bg-teal-100 rounded-lg cursor-pointer"
                      >
                        Poora Jama ({formatINR(txModal.currentBalance)})
                      </button>
                      <button
                        type="button"
                        onClick={() => setTxAmount(String(Math.round(txModal.currentBalance / 2)))}
                        className="px-2.5 py-1 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                      >
                        Aadha ({formatINR(Math.round(txModal.currentBalance / 2))})
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Note / Samaan Details
                  </label>
                  <input
                    type="text"
                    value={txNote}
                    onChange={(e) => setTxNote(e.target.value)}
                    placeholder={
                      txModal.type === 'credit'
                        ? 'e.g. 2kg Chawal aur 1kg Dal'
                        : 'e.g. Cash / UPI Jama Kiya'
                    }
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:border-[#0F766E] focus:outline-none"
                  />
                </div>

                {txModal.type === 'credit' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Agli Reminder Due Date
                    </label>
                    <input
                      type="date"
                      value={txDueDate}
                      onChange={(e) => setTxDueDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-200 rounded-xl focus:border-[#0F766E] focus:outline-none"
                    />
                  </div>
                )}

                <div className="pt-2 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setTxModal(null)}
                    className="px-4 py-2.5 text-sm font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className={`px-6 py-2.5 text-sm font-bold text-white rounded-xl cursor-pointer ${
                      txModal.type === 'credit'
                        ? 'bg-[#EA580C] hover:bg-[#DC4E07]'
                        : 'bg-[#0F766E] hover:bg-[#0D655E]'
                    }`}
                  >
                    {txModal.type === 'credit' ? 'Udhaar Save Karein' : 'Payment Jama Karein'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
