export interface UdhaarTransaction {
  id: string;
  type: 'credit' | 'payment';
  amount: number;
  note: string;
  date: string; // YYYY-MM-DD
}

export interface UdhaarCustomer {
  id: string;
  customerName: string;
  phone: string;
  address: string;
  dueDate: string; // YYYY-MM-DD
  lastRemindedDate: string | null; // YYYY-MM-DD
  isDemoAccount: boolean;
  transactions: UdhaarTransaction[];
}

export type UdhaarReminderStatus = 'overdue' | 'due_today' | 'upcoming' | 'settled';

const UDHAAR_STORAGE_KEY = 'vyapaarniti_udhaar_khata_v1';

function offsetDateStr(daysFromToday: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayDateStr(): string {
  return offsetDateStr(0);
}

export function createInitialUdhaarAccounts(): UdhaarCustomer[] {
  return [
    {
      id: 'udhaar_ramesh_verma',
      customerName: 'Ramesh Verma',
      phone: '+91 98112 34091',
      address: 'Flat 402, Shipra Suncity, Indirapuram',
      dueDate: offsetDateStr(-4),
      lastRemindedDate: null,
      isDemoAccount: true,
      transactions: [
        {
          id: 'tx_rv_1',
          type: 'credit',
          amount: 1450,
          note: 'Monthly Atta 10kg, Basmati Chawal aur Sarson Tel',
          date: offsetDateStr(-18),
        },
        {
          id: 'tx_rv_2',
          type: 'payment',
          amount: 500,
          note: 'Cash Jama Kiya',
          date: offsetDateStr(-10),
        },
        {
          id: 'tx_rv_3',
          type: 'credit',
          amount: 900,
          note: 'A2 Desi Ghee 500ml, Toor Dal aur Masala Chai',
          date: offsetDateStr(-6),
        },
      ],
    },
    {
      id: 'udhaar_anil_gupta',
      customerName: 'Anil Kumar Gupta',
      phone: '+91 99105 61208',
      address: 'House 28, Niti Khand-2, Indirapuram',
      dueDate: offsetDateStr(-7),
      lastRemindedDate: offsetDateStr(-2),
      isDemoAccount: true,
      transactions: [
        {
          id: 'tx_ag_1',
          type: 'credit',
          amount: 2420,
          note: 'Poore Mahine ka Parivar Ration (Atta, Dal, Oil, Chini, Masale)',
          date: offsetDateStr(-21),
        },
      ],
    },
    {
      id: 'udhaar_sunita_devi',
      customerName: 'Sunita Devi',
      phone: '+91 98180 77214',
      address: 'Gali No. 3, Sector 18 Main Market',
      dueDate: offsetDateStr(0),
      lastRemindedDate: null,
      isDemoAccount: true,
      transactions: [
        {
          id: 'tx_sd_1',
          type: 'credit',
          amount: 1240,
          note: 'Basmati Rice, Moong Dal, Haldi aur Badam Pack',
          date: offsetDateStr(-12),
        },
        {
          id: 'tx_sd_2',
          type: 'payment',
          amount: 300,
          note: 'UPI Jama Kiya',
          date: offsetDateStr(-5),
        },
      ],
    },
    {
      id: 'udhaar_kavita_sharma',
      customerName: 'Kavita Sharma',
      phone: '+91 97174 88320',
      address: 'Tower B-704, Vaibhav Khand',
      dueDate: offsetDateStr(3),
      lastRemindedDate: null,
      isDemoAccount: true,
      transactions: [
        {
          id: 'tx_ks_1',
          type: 'credit',
          amount: 620,
          note: 'Desi Gud, Forest Honey aur Roasted Makhana',
          date: offsetDateStr(-4),
        },
      ],
    },
    {
      id: 'udhaar_deepak_yadav',
      customerName: 'Deepak Yadav',
      phone: '+91 98711 50432',
      address: 'Shop 9 ke Peeche, Sector 18',
      dueDate: offsetDateStr(-2),
      lastRemindedDate: offsetDateStr(-3),
      isDemoAccount: true,
      transactions: [
        {
          id: 'tx_dy_1',
          type: 'credit',
          amount: 880,
          note: 'Chakki Atta, Toor Dal aur Chai Patti',
          date: offsetDateStr(-15),
        },
        {
          id: 'tx_dy_2',
          type: 'payment',
          amount: 880,
          note: 'Poora Udhaar Cash Chuka Diya',
          date: offsetDateStr(-2),
        },
      ],
    },
  ];
}

export function loadUdhaarAccounts(): UdhaarCustomer[] {
  try {
    const raw = window.localStorage.getItem(UDHAAR_STORAGE_KEY);
    if (!raw) {
      const initial = createInitialUdhaarAccounts();
      saveUdhaarAccounts(initial);
      return initial;
    }
    const parsed = JSON.parse(raw) as UdhaarCustomer[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const initial = createInitialUdhaarAccounts();
      saveUdhaarAccounts(initial);
      return initial;
    }
    return parsed;
  } catch {
    return createInitialUdhaarAccounts();
  }
}

export function saveUdhaarAccounts(accounts: UdhaarCustomer[]): void {
  try {
    window.localStorage.setItem(UDHAAR_STORAGE_KEY, JSON.stringify(accounts));
  } catch {
    // Ignore storage quota errors
  }
}

export function computeUdhaarBalance(account: UdhaarCustomer): number {
  const totalCredit = account.transactions
    .filter((t) => t.type === 'credit')
    .reduce((sum, t) => sum + t.amount, 0);
  const totalPaid = account.transactions
    .filter((t) => t.type === 'payment')
    .reduce((sum, t) => sum + t.amount, 0);
  return Math.max(0, Math.round((totalCredit - totalPaid) * 100) / 100);
}

export function computeTotalCollected(accounts: UdhaarCustomer[]): number {
  const sum = accounts.reduce(
    (acc, customer) =>
      acc +
      customer.transactions
        .filter((t) => t.type === 'payment')
        .reduce((s, t) => s + t.amount, 0),
    0
  );
  return Math.round(sum * 100) / 100;
}

export function getUdhaarReminderInfo(account: UdhaarCustomer): {
  balance: number;
  status: UdhaarReminderStatus;
  daysDelta: number;
  statusText: string;
} {
  const balance = computeUdhaarBalance(account);
  if (balance <= 0) {
    return {
      balance: 0,
      status: 'settled',
      daysDelta: 0,
      statusText: 'Poora Chuka Diya (Clear)',
    };
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(`${account.dueDate}T00:00:00`);
  const diffDays = Math.round((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    const overdueDays = Math.abs(diffDays);
    return {
      balance,
      status: 'overdue',
      daysDelta: diffDays,
      statusText: `${overdueDays} din se Overdue — Yaad Dilayein`,
    };
  }
  if (diffDays === 0) {
    return {
      balance,
      status: 'due_today',
      daysDelta: 0,
      statusText: 'Aaj Due Hai — Reminder Bhejein',
    };
  }
  return {
    balance,
    status: 'upcoming',
    daysDelta: diffDays,
    statusText: `${diffDays} din baad due (${account.dueDate})`,
  };
}

export function buildPoliteReminderMessage(
  shopName: string,
  shopPhone: string,
  account: UdhaarCustomer
): string {
  const balance = computeUdhaarBalance(account);
  return `Namaste ${account.customerName} ji, ${shopName} se vinamra yaad-dilana hai ki aapka ₹${balance.toLocaleString('en-IN')} ka udhaar balance pending hai (Due Date: ${account.dueDate}). Kripya suvidha anusar Cash ya UPI se jama kara dein. Dhanyavaad! — ${shopPhone}`;
}
