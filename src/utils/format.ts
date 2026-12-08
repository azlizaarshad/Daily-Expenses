import { BudgetSettings, CategoryItem, Expense, FamilyMember, Language } from '../types';

export function formatRM(amount: number, showSign = false): string {
  const abs = Math.abs(amount);
  const formatted = abs.toLocaleString('en-MY', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (showSign) {
    return amount >= 0 ? `-RM ${formatted}` : `+RM ${formatted}`;
  }
  return `RM ${formatted}`;
}

export function formatRMCompact(amount: number): string {
  const rounded = Math.round(amount);
  return `RM ${rounded.toLocaleString('en-MY')}`;
}

export function formatDateDMY(isoDate: string): string {
  const [y, m, d] = isoDate.split('-');
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
}

export function formatDayHeading(isoDate: string, lang: Language, referenceToday = '2026-12-08'): string {
  const dmy = formatDateDMY(isoDate);
  if (isoDate === referenceToday) {
    return lang === 'BM' ? `Hari ini, ${dmy}` : `Today, ${dmy}`;
  }
  const ref = new Date(`${referenceToday}T00:00:00`);
  const yesterday = new Date(ref);
  yesterday.setDate(ref.getDate() - 1);
  const yIso = yesterday.toISOString().slice(0, 10);
  if (isoDate === yIso) {
    return lang === 'BM' ? `Semalam, ${dmy}` : `Yesterday, ${dmy}`;
  }
  return dmy;
}

export function formatMonthLabel(monthKey: string, lang: Language, short = false): string {
  if (monthKey === 'all') {
    return lang === 'BM' ? 'Semua Bulan' : 'All Months';
  }
  const [y, m] = monthKey.split('-');
  const monthIdx = Number(m) - 1;
  const enFull = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  const enShort = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const bmFull = [
    'Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun',
    'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember',
  ];
  const bmShort = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis'];

  if (monthIdx < 0 || monthIdx > 11) return monthKey;
  const label = lang === 'BM' ? (short ? bmShort[monthIdx] : bmFull[monthIdx]) : (short ? enShort[monthIdx] : enFull[monthIdx]);
  return `${label} ${y}`;
}

export type BudgetStatusLevel = 'on-track' | 'watch' | 'almost-full' | 'over-budget';

export function getBudgetStatus(
  spent: number,
  budget: BudgetSettings
): {
  pct: number;
  remaining: number;
  level: BudgetStatusLevel;
} {
  const limit = Math.max(budget.monthlyLimit, 1);
  const pct = (spent / limit) * 100;
  const remaining = budget.monthlyLimit - spent;

  let level: BudgetStatusLevel = 'on-track';
  if (pct >= 100) {
    level = 'over-budget';
  } else if (pct >= budget.almostFullThreshold) {
    level = 'almost-full';
  } else if (pct >= budget.watchThreshold) {
    level = 'watch';
  }

  return { pct, remaining, level };
}

export function exportExpensesToCsv(
  expenses: Expense[],
  categories: CategoryItem[],
  members: FamilyMember[],
  filename: string
): void {
  const catMap = new Map(categories.map((c) => [c.id, c.name]));
  const memMap = new Map(members.map((m) => [m.id, m.name]));

  const headers = ['Date', 'Merchant', 'Category', 'Payment Method', 'Member', 'Amount (RM)', 'Note'];
  const escapeCsv = (val: string) => {
    if (/[",\n]/.test(val)) {
      return `"${val.replace(/"/g, '""')}"`;
    }
    return val;
  };

  const rows = expenses
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((e) => [
      formatDateDMY(e.date),
      escapeCsv(e.merchant),
      escapeCsv(catMap.get(e.categoryId) ?? e.categoryId),
      escapeCsv(e.paymentMethod),
      escapeCsv(memMap.get(e.memberId) ?? e.memberId),
      e.amount.toFixed(2),
      escapeCsv(e.note),
    ]);

  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
