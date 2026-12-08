import React, { useMemo, useState, useRef, useEffect } from 'react';
import { CategoryItem, Expense, FamilyMember, Language, PaymentMethod } from '../types';
import { PAYMENT_METHODS } from '../data/seedData';
import { t } from '../data/i18n';
import { formatDayHeading, formatMonthLabel, formatRM } from '../utils/format';

interface TransactionsScreenProps {
  expenses: Expense[];
  categories: CategoryItem[];
  members: FamilyMember[];
  householdName: string;
  lang: Language;
  onSelectExpense: (expense: Expense) => void;
}

const CAT_ICON_STYLES: Record<CategoryItem['tone'], string> = {
  primary: 'bg-primary-fixed/70 text-primary',
  secondary: 'bg-secondary-fixed/70 text-secondary',
  tertiary: 'bg-tertiary-fixed/70 text-tertiary',
  surface: 'bg-surface-container-high text-on-surface-variant',
};

const MEMBER_CHIP_STYLES: Record<FamilyMember['avatarColor'], string> = {
  primary: 'bg-primary-fixed/60 text-on-primary-fixed-variant',
  secondary: 'bg-secondary-fixed/75 text-on-secondary-fixed-variant',
  tertiary: 'bg-tertiary-fixed/75 text-on-tertiary-fixed-variant',
  surface: 'bg-surface-container-high text-on-surface-variant',
};

type OpenFilter = 'month' | 'category' | 'member' | 'payment' | null;

export const TransactionsScreen: React.FC<TransactionsScreenProps> = ({
  expenses,
  categories,
  members,
  householdName,
  lang,
  onSelectExpense,
}) => {
  const copy = t(lang);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMonth, setSelectedMonth] = useState<string>('2026-12');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedMember, setSelectedMember] = useState<string>('all');
  const [selectedPayment, setSelectedPayment] = useState<PaymentMethod | 'all'>('all');
  const [openFilter, setOpenFilter] = useState<OpenFilter>(null);

  const filterBarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (filterBarRef.current && !filterBarRef.current.contains(e.target as Node)) {
        setOpenFilter(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const memberMap = useMemo(() => new Map(members.map((m) => [m.id, m])), [members]);

  const availableMonths = useMemo(() => {
    const set = new Set<string>(['2026-12', '2026-11']);
    expenses.forEach((e) => set.add(e.date.slice(0, 7)));
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [expenses]);

  const filteredExpenses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return expenses
      .filter((e) => {
        if (selectedMonth !== 'all' && !e.date.startsWith(selectedMonth)) return false;
        if (selectedCategory !== 'all' && e.categoryId !== selectedCategory) return false;
        if (selectedMember !== 'all' && e.memberId !== selectedMember) return false;
        if (selectedPayment !== 'all' && e.paymentMethod !== selectedPayment) return false;
        if (q) {
          const cat = categoryMap.get(e.categoryId);
          const mem = memberMap.get(e.memberId);
          const haystack = [
            e.merchant,
            e.note,
            e.paymentMethod,
            cat?.name ?? '',
            cat?.nameBm ?? '',
            mem?.name ?? '',
          ]
            .join(' ')
            .toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  }, [
    expenses,
    selectedMonth,
    selectedCategory,
    selectedMember,
    selectedPayment,
    searchQuery,
    categoryMap,
    memberMap,
  ]);

  const groupedByDay = useMemo(() => {
    const groups: { date: string; total: number; items: Expense[] }[] = [];
    for (const exp of filteredExpenses) {
      const last = groups[groups.length - 1];
      if (last && last.date === exp.date) {
        last.items.push(exp);
        last.total += exp.amount;
      } else {
        groups.push({ date: exp.date, total: exp.amount, items: [exp] });
      }
    }
    return groups;
  }, [filteredExpenses]);

  const filteredTotal = useMemo(
    () => filteredExpenses.reduce((sum, e) => sum + e.amount, 0),
    [filteredExpenses]
  );

  const uniqueDaysCount = Math.max(groupedByDay.length, 1);
  const dailyAvg = filteredExpenses.length > 0 ? filteredTotal / uniqueDaysCount : 0;

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedCategory !== 'all' ||
    selectedMember !== 'all' ||
    selectedPayment !== 'all' ||
    selectedMonth !== '2026-12';

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedMonth('2026-12');
    setSelectedCategory('all');
    setSelectedMember('all');
    setSelectedPayment('all');
    setOpenFilter(null);
  };

  const shortMonthLabel =
    selectedMonth === 'all'
      ? lang === 'BM'
        ? 'Semua'
        : 'All'
      : formatMonthLabel(selectedMonth, lang, true).split(' ')[0];

  const activeCategoryLabel =
    selectedCategory === 'all'
      ? copy.transactions.allCategories
      : (() => {
          const c = categoryMap.get(selectedCategory);
          return c ? (lang === 'BM' ? c.nameBm : c.name) : selectedCategory;
        })();

  const activeMemberLabel =
    selectedMember === 'all'
      ? copy.transactions.allMembers
      : memberMap.get(selectedMember)?.name ?? selectedMember;

  const activePaymentLabel =
    selectedPayment === 'all' ? copy.transactions.paymentMethod : selectedPayment;

  return (
    <main className="max-w-5xl mx-auto px-4 pt-5 pb-24 md:pb-12 space-y-5">
      {/* Page Title & Monthly Summary Bento */}
      <section className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
        <div className="md:col-span-5 flex flex-col justify-center">
          <h1 className="font-display text-[24px] leading-8 font-bold text-on-surface tracking-tight">
            {copy.transactions.title}
          </h1>
          <p className="text-[14px] text-on-surface-variant mt-0.5">
            {copy.transactions.subtitle(householdName)}
          </p>
        </div>

        <div className="md:col-span-7 grid grid-cols-3 gap-3">
          <div className="glass-card rounded-xl p-3.5 flex flex-col justify-between">
            <span className="text-[11px] font-semibold text-on-surface-variant">
              {copy.transactions.monthTotal(shortMonthLabel)}
            </span>
            <span className="font-display text-[16px] font-semibold text-on-surface tabular-nums mt-1">
              {formatRM(filteredTotal)}
            </span>
          </div>
          <div className="glass-card rounded-xl p-3.5 flex flex-col justify-between">
            <span className="text-[11px] font-semibold text-on-surface-variant">
              {copy.transactions.entries}
            </span>
            <span className="font-display text-[16px] font-semibold text-primary tabular-nums mt-1">
              {copy.transactions.itemsCount(filteredExpenses.length)}
            </span>
          </div>
          <div className="glass-card rounded-xl p-3.5 flex flex-col justify-between">
            <span className="text-[11px] font-semibold text-on-surface-variant">
              {copy.transactions.dailyAvg}
            </span>
            <span className="font-display text-[16px] font-semibold text-status-on-track tabular-nums mt-1">
              {formatRM(dailyAvg)}
            </span>
          </div>
        </div>
      </section>

      {/* Search Bar & Horizontal Filter Chips */}
      <section className="space-y-3" ref={filterBarRef}>
        <div className="relative flex items-center">
          <span className="material-symbols-outlined absolute left-3.5 text-on-surface-variant pointer-events-none">
            search
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={copy.transactions.searchPlaceholder}
            className="w-full h-12 pl-11 pr-10 rounded-xl bg-surface-container-lowest/85 backdrop-blur-md border border-outline-variant/60 text-[14px] text-on-surface placeholder:text-on-surface-variant/70 focus:outline-none focus:ring-2 focus:ring-primary-container focus:border-transparent shadow-sm transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setSearchQuery('')}
              className="absolute right-3 w-7 h-7 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
          )}
        </div>

        {/* Horizontal Filter Chips */}
        <div className="relative">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {/* Month Chip */}
            <button
              type="button"
              onClick={() => setOpenFilter(openFilter === 'month' ? null : 'month')}
              className={`shrink-0 h-9 px-3.5 rounded-full text-[12px] font-medium inline-flex items-center gap-1.5 transition-all active:scale-[0.98] ${
                selectedMonth !== 'all' || openFilter === 'month'
                  ? 'bg-primary-container text-on-primary-container shadow-sm'
                  : 'bg-surface-container-lowest/75 border border-outline-variant/50 text-on-surface-variant hover:bg-surface-container'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]">calendar_month</span>
              <span>{formatMonthLabel(selectedMonth, lang, true)}</span>
              <span className="material-symbols-outlined text-[16px]">expand_more</span>
            </button>

            {/* Category Chip */}
            <button
              type="button"
              onClick={() => setOpenFilter(openFilter === 'category' ? null : 'category')}
              className={`shrink-0 h-9 px-3.5 rounded-full text-[12px] font-medium inline-flex items-center gap-1.5 transition-all active:scale-[0.98] ${
                selectedCategory !== 'all' || openFilter === 'category'
                  ? 'bg-primary-container text-on-primary-container shadow-sm'
                  : 'bg-surface-container-lowest/75 border border-outline-variant/50 text-on-surface-variant hover:bg-surface-container'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]">category</span>
              <span>{activeCategoryLabel}</span>
              <span className="material-symbols-outlined text-[16px]">expand_more</span>
            </button>

            {/* Member Chip */}
            <button
              type="button"
              onClick={() => setOpenFilter(openFilter === 'member' ? null : 'member')}
              className={`shrink-0 h-9 px-3.5 rounded-full text-[12px] font-medium inline-flex items-center gap-1.5 transition-all active:scale-[0.98] ${
                selectedMember !== 'all' || openFilter === 'member'
                  ? 'bg-primary-container text-on-primary-container shadow-sm'
                  : 'bg-surface-container-lowest/75 border border-outline-variant/50 text-on-surface-variant hover:bg-surface-container'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]">group</span>
              <span>{activeMemberLabel}</span>
              <span className="material-symbols-outlined text-[16px]">expand_more</span>
            </button>

            {/* Payment Chip */}
            <button
              type="button"
              onClick={() => setOpenFilter(openFilter === 'payment' ? null : 'payment')}
              className={`shrink-0 h-9 px-3.5 rounded-full text-[12px] font-medium inline-flex items-center gap-1.5 transition-all active:scale-[0.98] ${
                selectedPayment !== 'all' || openFilter === 'payment'
                  ? 'bg-primary-container text-on-primary-container shadow-sm'
                  : 'bg-surface-container-lowest/75 border border-outline-variant/50 text-on-surface-variant hover:bg-surface-container'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]">payments</span>
              <span>{activePaymentLabel}</span>
              <span className="material-symbols-outlined text-[16px]">expand_more</span>
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="shrink-0 h-9 px-3 rounded-full text-[12px] font-semibold text-primary hover:bg-primary-fixed/40 transition-colors"
              >
                {copy.transactions.clearFilters}
              </button>
            )}
          </div>

          {/* Filter Dropdown Panel */}
          {openFilter && (
            <div className="mt-2 p-3 rounded-2xl glass-card-elevated border border-outline-variant/40 flex flex-wrap gap-2 z-30">
              {openFilter === 'month' && (
                <>
                  {availableMonths.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        setSelectedMonth(m);
                        setOpenFilter(null);
                      }}
                      className={`px-3 py-1.5 rounded-full text-[12px] font-semibold transition-colors ${
                        selectedMonth === m
                          ? 'bg-primary-container text-on-primary-container'
                          : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      {formatMonthLabel(m, lang, false)}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedMonth('all');
                      setOpenFilter(null);
                    }}
                    className={`px-3 py-1.5 rounded-full text-[12px] font-semibold transition-colors ${
                      selectedMonth === 'all'
                        ? 'bg-primary-container text-on-primary-container'
                        : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    {formatMonthLabel('all', lang, false)}
                  </button>
                </>
              )}

              {openFilter === 'category' && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('all');
                      setOpenFilter(null);
                    }}
                    className={`px-3 py-1.5 rounded-full text-[12px] font-semibold transition-colors ${
                      selectedCategory === 'all'
                        ? 'bg-primary-container text-on-primary-container'
                        : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    {copy.transactions.allCategories}
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(cat.id);
                        setOpenFilter(null);
                      }}
                      className={`px-3 py-1.5 rounded-full text-[12px] font-semibold inline-flex items-center gap-1.5 transition-colors ${
                        selectedCategory === cat.id
                          ? 'bg-primary-container text-on-primary-container'
                          : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[15px]">{cat.icon}</span>
                      <span>{lang === 'BM' ? cat.nameBm : cat.name}</span>
                    </button>
                  ))}
                </>
              )}

              {openFilter === 'member' && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedMember('all');
                      setOpenFilter(null);
                    }}
                    className={`px-3 py-1.5 rounded-full text-[12px] font-semibold transition-colors ${
                      selectedMember === 'all'
                        ? 'bg-primary-container text-on-primary-container'
                        : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    {copy.transactions.allMembers}
                  </button>
                  {members.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setSelectedMember(m.id);
                        setOpenFilter(null);
                      }}
                      className={`px-3 py-1.5 rounded-full text-[12px] font-semibold transition-colors ${
                        selectedMember === m.id
                          ? 'bg-primary-container text-on-primary-container'
                          : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      {m.name}
                    </button>
                  ))}
                </>
              )}

              {openFilter === 'payment' && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPayment('all');
                      setOpenFilter(null);
                    }}
                    className={`px-3 py-1.5 rounded-full text-[12px] font-semibold transition-colors ${
                      selectedPayment === 'all'
                        ? 'bg-primary-container text-on-primary-container'
                        : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    {copy.transactions.allPayments}
                  </button>
                  {PAYMENT_METHODS.map((pm) => (
                    <button
                      key={pm.id}
                      type="button"
                      onClick={() => {
                        setSelectedPayment(pm.id);
                        setOpenFilter(null);
                      }}
                      className={`px-3 py-1.5 rounded-full text-[12px] font-semibold inline-flex items-center gap-1.5 transition-colors ${
                        selectedPayment === pm.id
                          ? 'bg-primary-container text-on-primary-container'
                          : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[15px]">{pm.icon}</span>
                      <span>{pm.id}</span>
                    </button>
                  ))}
                </>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Grouped-by-Day Expense List */}
      {groupedByDay.length === 0 ? (
        <div className="glass-card rounded-xl p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-surface-container text-on-surface-variant flex items-center justify-center mx-auto">
            <span className="material-symbols-outlined">search_off</span>
          </div>
          <p className="font-display text-[16px] font-semibold text-on-surface">
            {copy.transactions.noMatchTitle}
          </p>
          <p className="text-[14px] text-on-surface-variant">{copy.transactions.noMatchDesc}</p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-1 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary-container text-on-primary text-[13px] font-semibold"
            >
              {copy.transactions.clearFilters}
            </button>
          )}
        </div>
      ) : (
        <section className="space-y-5">
          {groupedByDay.map((group) => (
            <div key={group.date} className="space-y-2.5">
              <div className="sticky top-16 z-20 flex items-center justify-between py-1.5 px-1 bg-background/85 backdrop-blur-sm">
                <h2 className="text-[14px] font-semibold text-on-surface">
                  {formatDayHeading(group.date, lang)}
                </h2>
                <span className="text-[12px] font-medium text-on-surface-variant tabular-nums">
                  {formatRM(group.total)}
                </span>
              </div>

              <div className="glass-card rounded-xl divide-y divide-outline-variant/30 overflow-hidden">
                {group.items.map((exp) => {
                  const cat = categoryMap.get(exp.categoryId);
                  const member = memberMap.get(exp.memberId);
                  const catName = cat ? (lang === 'BM' ? cat.nameBm : cat.name) : exp.categoryId;
                  const iconStyle = cat ? CAT_ICON_STYLES[cat.tone] : CAT_ICON_STYLES.surface;
                  const memberChipStyle = member
                    ? MEMBER_CHIP_STYLES[member.avatarColor]
                    : MEMBER_CHIP_STYLES.surface;

                  return (
                    <button
                      key={exp.id}
                      type="button"
                      onClick={() => onSelectExpense(exp)}
                      className="w-full text-left flex items-center justify-between gap-3 p-3.5 sm:p-4 min-h-[68px] hover:bg-surface-container-lowest/80 active:scale-[0.995] transition-all duration-150"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-full ${iconStyle} flex items-center justify-center shrink-0`}
                        >
                          <span className="material-symbols-outlined text-[20px]">
                            {cat?.icon ?? 'receipt'}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-[14px] font-semibold text-on-surface truncate">
                              {exp.merchant}
                            </p>
                            {member && (
                              <span
                                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${memberChipStyle}`}
                              >
                                {member.name}
                              </span>
                            )}
                          </div>
                          <p className="text-[12px] text-on-surface-variant truncate mt-0.5">
                            {catName} • {exp.paymentMethod}
                            {exp.note ? ` • ${exp.note}` : ''}
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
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
        </section>
      )}
    </main>
  );
};
