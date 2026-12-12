export const CURRENCY_CONFIG = {
  INR: { symbol: '₹', locale: 'en-IN', label: 'INR (₹)' },
  USD: { symbol: '$', locale: 'en-US', label: 'USD ($)' },
  EUR: { symbol: '€', locale: 'de-DE', label: 'EUR (€)' },
  GBP: { symbol: '£', locale: 'en-GB', label: 'GBP (£)' },
  CAD: { symbol: 'C$', locale: 'en-CA', label: 'CAD (C$)' },
  AUD: { symbol: 'A$', locale: 'en-AU', label: 'AUD (A$)' },
};

export const formatCurrency = (amount, currency = 'INR', { compact = false } = {}) => {
  const cfg = CURRENCY_CONFIG[currency] || CURRENCY_CONFIG.INR;
  const num = Number(amount || 0);
  const abs = Math.abs(num);
  const formatted = compact
    ? new Intl.NumberFormat(cfg.locale, {
        notation: 'compact',
        maximumFractionDigits: 1,
      }).format(abs)
    : new Intl.NumberFormat(cfg.locale, {
        maximumFractionDigits: 2,
      }).format(abs);
  return `${num < 0 ? '-' : ''}${cfg.symbol}${formatted}`;
};

export const formatShortDate = (dateInput) => {
  if (!dateInput) return '—';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  });
};

export const toDateInputValue = (dateInput) => {
  const d = dateInput ? new Date(dateInput) : new Date();
  if (Number.isNaN(d.getTime())) return new Date().toISOString().slice(0, 10);
  return d.toISOString().slice(0, 10);
};

export const TRANSACTION_CATEGORIES = [
  'Food',
  'Travel',
  'Shopping',
  'Education',
  'Housing',
  'Utilities',
  'Entertainment',
  'Health',
  'Salary',
  'Freelance',
  'Pocket Money',
  'Scholarship',
  'Family Support',
  'Investment',
  'Other',
];

export const EXPENSE_CATEGORIES = [
  'Food',
  'Travel',
  'Shopping',
  'Education',
  'Housing',
  'Utilities',
  'Entertainment',
  'Health',
  'Other',
];

export const INCOME_CATEGORIES = [
  'Salary',
  'Freelance',
  'Pocket Money',
  'Scholarship',
  'Family Support',
  'Investment',
  'Other',
];

export const PAYMENT_METHODS = [
  'UPI',
  'Cash',
  'Debit Card',
  'Credit Card',
  'Bank Transfer',
  'Wallet',
  'Other',
];

export const CATEGORY_COLORS = {
  Food: '#ec4899',
  Travel: '#3b82f6',
  Shopping: '#f59e0b',
  Education: '#7c3aed',
  Housing: '#8b5cf6',
  Utilities: '#06b6d4',
  Entertainment: '#f43f5e',
  Health: '#10b981',
  Salary: '#10b981',
  Freelance: '#6366f1',
  'Pocket Money': '#a855f7',
  Scholarship: '#14b8a6',
  'Family Support': '#3b82f6',
  Investment: '#0ea5e9',
  Other: '#64748b',
};

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
