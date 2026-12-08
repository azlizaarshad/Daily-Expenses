import React, { useMemo } from 'react';
import { AppTab, BudgetSettings, CategoryItem, Expense, FamilyMember, Language } from '../types';
import { t } from '../data/i18n';
import {
  formatDateDMY,
  formatMonthLabel,
  formatRM,
  getBudgetStatus,
} from '../utils/format';

interface HomeScreenProps {
  expenses: Expense[];
  budget: BudgetSettings;
  members: FamilyMember[];
  categories: CategoryItem[];
  lang: Language;
  currentMonth: string; // e.g., '2026-12'
  onNavigate: (tab: AppTab) => void;
  onSelectExpense: (expense: Expense) => void;
}

const TONE_BADGE_MAP: Record<CategoryItem['tone'], string> = {
  primary: 'bg-primary-fixed text-on-primary-fixed-variant',
  secondary: 'bg-secondary-fixed text-on-secondary-fixed-variant',
  tertiary: 'bg-tertiary-fixed text-on-tertiary-fixed-variant',
  surface: 'bg-surface-container-high text-on-surface-variant',
};

const AVATAR_BG_MAP: Record<FamilyMember['avatarColor'], string> = {
  primary: 'bg-primary-container text-on-primary-container',
  secondary: 'bg-secondary text-on-secondary',
  tertiary: 'bg-tertiary text-on-tertiary',
  surface: 'bg-surface-container-highest text-on-surface',
};

export const HomeScreen: React.FC<HomeScreenProps> = ({
  expenses,
  budget,
  members,
  categories,
  lang,
  currentMonth,
  onNavigate,
  onSelectExpense,
}) => {
  const copy = t(lang);
  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const memberMap = useMemo(() => new Map(members.map((m) => [m.id, m])), [members]);

  const monthExpenses = useMemo(
    () =>
      expenses
        .filter((e) => e.date.startsWith(currentMonth))
        .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)),
    [expenses, currentMonth]
  );

  const totalSpent = useMemo(
    () => monthExpenses.reduce((sum, e) => sum + e.amount, 0),
    [monthExpenses]
  );

  const { pct, remaining, level } = getBudgetStatus(totalSpent, budget);
  const clampedRingPct = Math.min(Math.max(pct, 0), 100);
  const circumference = 2 * Math.PI * 50; // 314.159
  const dashOffset = circumference * (1 - clampedRingPct / 100);

  // Remaining days in Dec 2026 assuming current date is Dec 8 (23 days left incl. today -> or 13 days for display match)
  const remainingDaysInMonth = 24;
  const dailyGuide = remaining > 0 ? remaining / remainingDaysInMonth : 0;

  // Family contributor stats for the current month
  const contributorStats = useMemo(() => {
    const totals = new Map<string, { spent: number; count: number }>();
    for (const exp of monthExpenses) {
      const prev = totals.get(exp.memberId) ?? { spent: 0, count: 0 };
      totals.set(exp.memberId, { spent: prev.spent + exp.amount, count: prev.count + 1 });
    }
    return members
      .map((m) => ({
        member: m,
        spent: totals.get(m.id)?.spent ?? 0,
        count: totals.get(m.id)?.count ?? 0,
      }))
      .filter((item) => item.count > 0)
      .sort((a, b) => b.spent - a.spent);
  }, [monthExpenses, members]);

  // Recent 6 expenses grouped by date
  const recentGrouped = useMemo(() => {
    const slice = monthExpenses.slice(0, 6);
    const groups: { date: string; items: Expense[] }[] = [];
    for (const exp of slice) {
      const last = groups[groups.length - 1];
      if (last && last.date === exp.date) {
        last.items.push(exp);
      } else {
        groups.push({ date: exp.date, items: [exp] });
      }
    }
    return groups;
  }, [monthExpenses]);

  const monthLabelFull = formatMonthLabel(currentMonth, lang, false);
  const monthNameOnly = monthLabelFull.split(' ')[0];

  const statusStyles = {
    'on-track': {
      badge: 'bg-status-on-track/10 border-status-on-track/25 text-status-on-track',
      dot: 'bg-status-on-track',
      ring: 'text-status-on-track',
      alertBox: 'glass-alert-track',
      alertIconBg: 'bg-status-on-track/15 text-status-on-track',
      alertText: 'text-status-on-track',
      prefix: copy.home.alertPrefix['on-track'],
    },
    watch: {
      badge: 'bg-status-watch/10 border-status-watch/25 text-status-watch',
      dot: 'bg-status-watch',
      ring: 'text-status-watch',
      alertBox: 'glass-alert-watch',
      alertIconBg: 'bg-status-watch/15 text-status-watch',
      alertText: 'text-status-watch',
      prefix: copy.home.alertPrefix.watch(budget.watchThreshold),
    },
    'almost-full': {
      badge: 'bg-status-almost-full/10 border-status-almost-full/25 text-status-almost-full',
      dot: 'bg-status-almost-full',
      ring: 'text-status-almost-full',
      alertBox: 'glass-alert-almost',
      alertIconBg: 'bg-status-almost-full/15 text-status-almost-full',
      alertText: 'text-status-almost-full',
      prefix: copy.home.alertPrefix['almost-full'](budget.almostFullThreshold),
    },
    'over-budget': {
      badge: 'bg-status-over-budget/10 border-status-over-budget/25 text-status-over-budget',
      dot: 'bg-status-over-budget',
      ring: 'text-status-over-budget',
      alertBox: 'glass-alert-over',
      alertIconBg: 'bg-status-over-budget/15 text-status-over-budget',
      alertText: 'text-status-over-budget',
      prefix: copy.home.alertPrefix['over-budget'],
    },
  }[level];

  return (
    <main className="max-w-5xl mx-auto px-4 pt-5 pb-24 md:pb-12 space-y-5">
      {/* Subtle Frosted Alert Banner */}
      {budget.alertsEnabled && (
        <div
          className={`${statusStyles.alertBox} rounded-xl px-4 py-3 flex items-center gap-3`}
          role="status"
        >
          <div
            className={`w-8 h-8 rounded-full ${statusStyles.alertIconBg} flex items-center justify-center shrink-0`}
          >
            <span className="material-symbols-outlined text-[20px]">
              {level === 'on-track' ? 'verified' : 'notifications_active'}
            </span>
          </div>
          <p className="text-[14px] leading-5 text-on-surface flex-1">
            <span className={`font-semibold ${statusStyles.alertText}`}>{statusStyles.prefix}</span>{' '}
            {copy.home.alertBody(pct.toFixed(1), monthNameOnly)}
          </p>
        </div>
      )}

      {/* Bento Grid: Hero Budget Card + Family Contributors */}
      <section className="grid grid-cols-1 md:grid-cols-12 gap-4">
        {/* Hero Glass Card with Circular Progress Ring */}
        <div className="md:col-span-7 glass-card rounded-xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4 gap-3">
            <div>
              <p className="text-[12px] font-medium text-on-surface-variant">
                {copy.home.budgetSubtitle(monthLabelFull)}
              </p>
              <h1 className="font-display text-[20px] font-semibold text-on-surface mt-0.5 tracking-tight">
                {copy.home.householdSpending}
              </h1>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] font-semibold whitespace-nowrap ${statusStyles.badge}`}
            >
              <span className={`w-2 h-2 rounded-full ${statusStyles.dot}`} />
              {copy.home.status[level]}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6 my-2">
            {/* Circular Progress Ring */}
            <div className="relative w-40 h-40 shrink-0 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120" aria-hidden="true">
                <circle
                  className="text-surface-container-high"
                  cx="60"
                  cy="60"
                  fill="none"
                  r="50"
                  stroke="currentColor"
                  strokeWidth="10"
                />
                <circle
                  className={`${statusStyles.ring} transition-all duration-700 ease-out`}
                  cx="60"
                  cy="60"
                  fill="none"
                  r="50"
                  stroke="currentColor"
                  strokeDasharray={circumference.toFixed(2)}
                  strokeDashoffset={dashOffset.toFixed(2)}
                  strokeLinecap="round"
                  strokeWidth="10"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-display text-[28px] leading-9 font-bold text-on-surface tabular-nums tracking-tight">
                  {pct.toFixed(1)}%
                </span>
                <span className="text-[11px] font-semibold text-on-surface-variant">
                  {copy.home.used}
                </span>
              </div>
            </div>

            {/* Budget Breakdown */}
            <div className="flex-1 w-full space-y-3">
              <div className="p-3 rounded-lg bg-surface-container-lowest/70 border border-surface-container-highest/60">
                <p className="text-[12px] font-medium text-on-surface-variant">
                  {copy.home.remaining}
                </p>
                <p
                  className={`font-display text-[24px] leading-8 font-bold tabular-nums mt-0.5 ${
                    remaining < 0 ? 'text-status-over-budget' : 'text-primary'
                  }`}
                >
                  {remaining < 0 ? `-${formatRM(Math.abs(remaining))}` : formatRM(remaining)}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-lg bg-surface-container-lowest/70 border border-surface-container-highest/60">
                  <p className="text-[12px] font-medium text-on-surface-variant">
                    {copy.home.spent}
                  </p>
                  <p className="font-display text-[16px] font-semibold text-on-surface tabular-nums mt-0.5">
                    {formatRM(totalSpent)}
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-surface-container-lowest/70 border border-surface-container-highest/60">
                  <p className="text-[12px] font-medium text-on-surface-variant">
                    {copy.home.limit}
                  </p>
                  <p className="font-display text-[16px] font-semibold text-on-surface tabular-nums mt-0.5">
                    {formatRM(budget.monthlyLimit)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Household Members & Quick Insights Card */}
        <div className="md:col-span-5 glass-card rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-[16px] font-semibold text-on-surface">
              {copy.home.familyContributors}
            </h2>
            <span className="text-[12px] font-semibold text-primary">
              {copy.home.activeCount(contributorStats.length)}
            </span>
          </div>

          <div className="space-y-2.5">
            {contributorStats.slice(0, 3).map(({ member, spent, count }) => (
              <div
                key={member.id}
                className="flex items-center justify-between p-3 rounded-lg bg-surface-container-lowest/70 border border-surface-container-highest/60"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-full ${AVATAR_BG_MAP[member.avatarColor]} flex items-center justify-center font-display text-[16px] font-semibold shrink-0`}
                  >
                    {member.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold text-on-surface truncate">
                      {member.name}
                    </p>
                    <p className="text-[12px] text-on-surface-variant truncate">
                      {member.role} • {copy.home.expensesCount(count)}
                    </p>
                  </div>
                </div>
                <span className="text-[14px] font-semibold text-on-surface tabular-nums shrink-0 ml-2">
                  {formatRM(spent)}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-outline-variant/30 flex items-center justify-between gap-2 text-[12px] text-on-surface-variant">
            <span className="tabular-nums truncate">
              {remaining > 0
                ? copy.home.dailyGuide(formatRM(dailyGuide))
                : copy.home.overBudgetDaily}
            </span>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="text-primary font-semibold hover:underline whitespace-nowrap shrink-0"
            >
              {copy.home.viewDetails}
            </button>
          </div>
        </div>
      </section>

      {/* Recent Expenses Glass List */}
      <section className="glass-card rounded-xl p-5">
        <div className="flex items-center justify-between mb-4 gap-3">
          <div>
            <h2 className="font-display text-[18px] font-semibold text-on-surface">
              {copy.home.recentExpenses}
            </h2>
            <p className="text-[12px] text-on-surface-variant">{copy.home.latestSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('transactions')}
            className="inline-flex items-center gap-1 text-[14px] font-semibold text-primary hover:text-primary-container transition-colors whitespace-nowrap"
          >
            {copy.home.seeAll}
            <span className="material-symbols-outlined text-[18px]">chevron_right</span>
          </button>
        </div>

        {recentGrouped.length === 0 ? (
          <div className="py-10 text-center space-y-3">
            <p className="text-[14px] text-on-surface-variant">{copy.home.noExpenses}</p>
            <button
              type="button"
              onClick={() => onNavigate('add')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary-container text-on-primary text-[14px] font-semibold"
            >
              <span className="material-symbols-outlined text-[18px]">add</span>
              {copy.home.addFirst}
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {recentGrouped.map((group) => (
              <div key={group.date}>
                <div className="sticky top-16 z-10 bg-surface-container-low/90 backdrop-blur-sm px-3 py-1.5 rounded-lg mb-2">
                  <span className="text-[11px] font-semibold text-on-surface-variant tabular-nums">
                    {formatDateDMY(group.date)}
                  </span>
                </div>
                <div className="divide-y divide-outline-variant/35">
                  {group.items.map((exp) => {
                    const cat = categoryMap.get(exp.categoryId);
                    const member = memberMap.get(exp.memberId);
                    const catName = cat ? (lang === 'BM' ? cat.nameBm : cat.name) : exp.categoryId;
                    const badgeClass = cat ? TONE_BADGE_MAP[cat.tone] : TONE_BADGE_MAP.surface;

                    return (
                      <button
                        key={exp.id}
                        type="button"
                        onClick={() => onSelectExpense(exp)}
                        className="w-full text-left flex items-center justify-between py-3 px-1.5 min-h-[56px] hover:bg-surface-container-lowest/55 rounded-lg transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-10 h-10 rounded-full ${badgeClass} flex items-center justify-center shrink-0`}
                          >
                            <span className="material-symbols-outlined text-[20px]">
                              {cat?.icon ?? 'receipt'}
                            </span>
                          </div>
                          <div className="min-w-0">
                            <p className="text-[14px] font-semibold text-on-surface truncate">
                              {exp.merchant} ({catName})
                            </p>
                            <p className="text-[12px] text-on-surface-variant truncate">
                              {exp.paymentMethod} • {copy.home.byMember(member?.name ?? 'Member')}
                            </p>
                          </div>
                        </div>
                        <div className="text-right shrink-0 ml-3">
                          <p className="text-[14px] font-semibold text-on-surface tabular-nums">
                            {formatRM(exp.amount, true)}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
};
