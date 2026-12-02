import { format, parseISO } from 'date-fns';

export function formatMoney(minor, currency = 'UZS') {
  const n = Math.round(Number(minor) || 0);
  const formatted = n.toLocaleString('uz-UZ');
  return currency === 'UZS' ? `${formatted} so'm` : `${formatted} ${currency}`;
}

export function formatDate(value, pattern = 'dd.MM.yyyy') {
  if (!value) return '—';
  const date = typeof value === 'string' ? parseISO(value) : value;
  try {
    return format(date, pattern);
  } catch {
    return '—';
  }
}

export const STATUS_LABELS_UZ = {
  draft: 'Qoralama',
  unpaid: "To'lanmagan",
  partially_paid: 'Qisman to\'langan',
  paid: "To'langan",
  overdue: 'Muddati o\'tgan',
  cancelled: 'Bekor qilingan',
};

export const STATUS_COLORS = {
  draft: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
  unpaid: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  partially_paid: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  paid: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  overdue: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
  cancelled: 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400',
};

export const PAYMENT_METHOD_LABELS_UZ = {
  cash: 'Naqd',
  bank_transfer: 'Bank o\'tkazmasi',
  click: 'Click',
  payme: 'Payme',
  card: 'Karta',
  other: 'Boshqa',
};
