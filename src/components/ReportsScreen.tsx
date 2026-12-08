import React, { useMemo, useState, useRef, useEffect } from 'react';
import { BudgetSettings, CategoryItem, Expense, FamilyMember, Language } from '../types';
import { t } from '../data/i18n';
import {
  exportExpensesToCsv,
  formatMonthLabel,
  formatRM,
  formatRMCompact,
  getBudgetStatus,
} from '../utils/format';

interface ReportsScreenProps {
  expenses: Expense[];
  budget: BudgetSettings;
  categories: CategoryItem[];
  members: FamilyMember[];
  lang: Language;
  onBack: () => void;
  onExportLogged: (monthLabel: string, count: number) => void;
}

const MEMBER_BAR_BG: Record<FamilyMember['avatarColor'], { avatar: string; bar: string }> = {
  primary: { avatar: 'bg-primary-container text-on-primary', bar: 'bg-primary' },
  secondary: { avatar: 'bg-secondary text-on-secondary', bar: 'bg-secondary' },
  tertiary: { avatar: 'bg-tertiary text-on-tertiary', bar: 'bg-tertiary' },
  surface: { avatar: 'bg-surface-container-highest text-on-surface', bar: 'bg-outline' },
};

export const ReportsScreen: React.FC<ReportsScreenProps> = ({
  expenses,
  budget,
  categories,
  members,
  lang,
  onBack,
  onExportLogged,
}) => {
  const copy = t(lang);
  const [selectedMonth, setSelectedMonth] = useState('2026-12');
  const [monthMenuOpen, setMonthMenuOpen] = useState(false);
  const [exportedFeedback, setExportedFeedback] = useState(false);
  const [hoveredCatId, setHoveredCatId] = useState<string | null>(null);
  const [hoveredDayIdx, setHoveredDayIdx] = useState<number | null>(null);

  const monthMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (monthMenuRef.current && !monthMenuRef.current.contains(e.target as Node)) {
        setMonthMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const availableMonths = useMemo(() => {
    const set = new Set<string>(['2026-12', '2026-11']);
    expenses.forEach((e) => set.add(e.date.slice(0, 7)));
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [expenses]);

  const monthExpenses = useMemo(
    () => expenses.filter((e) => e.date.startsWith(selectedMonth)),
    [expenses, selectedMonth]
  );

  const totalSpent = useMemo(
    () => monthExpenses.reduce((sum, e) => sum + e.amount, 0),
    [monthExpenses]
  );

  const { pct, remaining, level } = getBudgetStatus(totalSpent, budget);
  const clampedPct = Math.min(Math.max(pct, 0), 100);
  const monthLabel = formatMonthLabel(selectedMonth, lang, false);

  const statusMeta = {
    'on-track': {
      badge: 'bg-status-on-track/10 border-status-on-track/25 text-status-on-track',
      dot: 'bg-status-on-track',
      bar: 'bg-status-on-track',
    },
    watch: {
      badge: 'bg-status-watch/10 border-status-watch/25 text-status-watch',
      dot: 'bg-status-watch',
      bar: 'bg-status-watch',
    },
    'almost-full': {
      badge: 'bg-status-almost-full/10 border-status-almost-full/25 text-status-almost-full',
      dot: 'bg-status-almost-full',
      bar: 'bg-status-almost-full',
    },
    'over-budget': {
      badge: 'bg-status-over-budget/10 border-status-over-budget/25 text-status-over-budget',
      dot: 'bg-status-over-budget',
      bar: 'bg-status-over-budget',
    },
  }[level];

  // Category Breakdown (top 4 + Others bucket)
  const categorySlices = useMemo(() => {
    const totals = new Map<string, number>();
    for (const exp of monthExpenses) {
      totals.set(exp.categoryId, (totals.get(exp.categoryId) ?? 0) + exp.amount);
    }

    const catMap = new Map(categories.map((c) => [c.id, c]));
    const raw = Array.from(totals.entries())
      .map(([id, amount]) => {
        const cat = catMap.get(id);
        return {
          id,
          label: cat ? (lang === 'BM' ? cat.nameBm : cat.name) : id,
          color: cat?.chartColor ?? '#7f4025',
          amount,
        };
      })
      .sort((a, b) => b.amount - a.amount);

    const palette = ['#005c55', '#006398', '#5bb8fe', '#D97706', '#7f4025'];
    let grouped = raw;
    if (raw.length > 4) {
      const top4 = raw.slice(0, 4);
      const restSum = raw.slice(4).reduce((s, r) => s + r.amount, 0);
      grouped = [
        ...top4,
        {
          id: 'others-bucket',
          label: lang === 'BM' ? 'Lain-lain' : 'Others',
          color: '#7f4025',
          amount: restSum,
        },
      ];
    }

    const circumference = 2 * Math.PI * 38; // ~238.76
    let offset = 0;
    return grouped.map((slice, idx) => {
      const share = totalSpent > 0 ? (slice.amount / totalSpent) * 100 : 0;
      const segLength = (share / 100) * circumference;
      const currentOffset = offset;
      offset += segLength;
      return {
        ...slice,
        color: palette[idx % palette.length],
        share,
        segLength,
        dashOffset: -currentOffset,
        circumference,
      };
    });
  }, [monthExpenses, categories, lang, totalSpent]);

  // Daily Spending Trend Data
  const dailyTrend = useMemo(() => {
    const byDate = new Map<string, number>();
    for (const exp of monthExpenses) {
      byDate.set(exp.date, (byDate.get(exp.date) ?? 0) + exp.amount);
    }
    const entries = Array.from(byDate.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([date, amount]) => {
        const dayNum = Number(date.slice(8, 10));
        const shortM = formatMonthLabel(selectedMonth, lang, true).split(' ')[0];
        return { date, label: `${dayNum} ${shortM}`, amount };
      });

    if (entries.length === 0) {
      return {
        points: [] as { x: number; y: number; label: string; amount: number }[],
        linePath: '',
        areaPath: '',
        maxVal: 200,
        avg: 0,
        peak: null as { label: string; amount: number } | null,
        lowest: null as { label: string; amount: number } | null,
      };
    }

    const rawMax = Math.max(...entries.map((e) => e.amount), 50);
    const maxVal = Math.ceil(rawMax / 50) * 50;
    const minX = 52;
    const maxX = 578;
    const topY = 28;
    const bottomY = 180;

    const points = entries.map((e, i) => {
      const x =
        entries.length === 1
          ? (minX + maxX) / 2
          : minX + (i / (entries.length - 1)) * (maxX - minX);
      const y = bottomY - (e.amount / maxVal) * (bottomY - topY);
      return { x, y, label: e.label, amount: e.amount };
    });

    // Smooth cubic bezier path through points
    let linePath = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i];
      const p1 = points[i + 1];
      const midX = (p0.x + p1.x) / 2;
      linePath += ` C ${midX.toFixed(1)} ${p0.y.toFixed(1)}, ${midX.toFixed(1)} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
    }

    const last = points[points.length - 1];
    const first = points[0];
    const areaPath = `${linePath} L ${last.x.toFixed(1)} ${bottomY} L ${first.x.toFixed(1)} ${bottomY} Z`;

    const avg = totalSpent / entries.length;
    const peak = entries.reduce((a, b) => (b.amount > a.amount ? b : a));
    const lowest = entries.reduce((a, b) => (b.amount < a.amount ? b : a));

    return { points, linePath, areaPath, maxVal, avg, peak, lowest };
  }, [monthExpenses, selectedMonth, lang, totalSpent]);

  // Member breakdown
  const memberBreakdown = useMemo(() => {
    const totals = new Map<string, number>();
    for (const exp of monthExpenses) {
      totals.set(exp.memberId, (totals.get(exp.memberId) ?? 0) + exp.amount);
    }
    return members
      .map((m) => {
        const spent = totals.get(m.id) ?? 0;
        const share = totalSpent > 0 ? (spent / totalSpent) * 100 : 0;
        return { member: m, spent, share };
      })
      .filter((x) => x.spent > 0)
      .sort((a, b) => b.spent - a.spent);
  }, [monthExpenses, members, totalSpent]);

  const handleExport = () => {
    exportExpensesToCsv(
      monthExpenses,
      categories,
      members,
      `DuitKeluarga_${selectedMonth}.csv`
    );
    onExportLogged(monthLabel, monthExpenses.length);
    setExportedFeedback(true);
    window.setTimeout(() => setExportedFeedback(false), 2000);
  };

  const activeSlice = categorySlices.find((s) => s.id === hoveredCatId);

  return (
    <main className="max-w-5xl mx-auto px-4 pt-5 pb-24 md:pb-12 space-y-6">
      {/* Page Header: Reports + Month Selector + Export CSV */}
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1 text-[12px] font-semibold text-primary hover:underline mb-1"
          >
            <span className="material-symbols-outlined text-[16px]">arrow_back</span>
            <span>{copy.reports.backToMore}</span>
          </button>
          <h1 className="font-display text-[24px] leading-8 font-bold text-on-surface tracking-tight">
            {copy.reports.title}
          </h1>
          <p className="text-[12px] text-on-surface-variant mt-0.5">{copy.reports.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Month Selector */}
          <div className="relative" ref={monthMenuRef}>
            <button
              type="button"
              onClick={() => setMonthMenuOpen((o) => !o)}
              className="glass-btn flex items-center gap-2 px-4 h-11 rounded-lg text-primary text-[14px] font-semibold active:scale-[0.98] transition-all"
            >
              <span className="material-symbols-outlined text-[20px]">calendar_month</span>
              <span>{monthLabel}</span>
              <span className="material-symbols-outlined text-[18px]">expand_more</span>
            </button>
            {monthMenuOpen && (
              <div className="absolute right-0 mt-2 w-48 rounded-2xl glass-card-elevated p-1.5 z-30 border border-outline-variant/40">
                {availableMonths.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setSelectedMonth(m);
                      setMonthMenuOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-xl text-[13px] font-semibold transition-colors ${
                      selectedMonth === m
                        ? 'bg-primary-container text-on-primary-container'
                        : 'text-on-surface hover:bg-surface-container'
                    }`}
                  >
                    {formatMonthLabel(m, lang, false)}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Export CSV Glass Button */}
          <button
            type="button"
            onClick={handleExport}
            className="glass-btn flex items-center gap-2 px-4 h-11 rounded-lg text-primary text-[14px] font-semibold hover:bg-surface-container-lowest active:scale-[0.98] transition-all"
          >
            <span className="material-symbols-outlined text-[20px]">
              {exportedFeedback ? 'check_circle' : 'download'}
            </span>
            <span>{exportedFeedback ? copy.reports.exported : copy.reports.exportCsv}</span>
          </button>
        </div>
      </section>

      {/* Summary Glass Card */}
      <section className="glass-card rounded-xl p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-primary-container/12 flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-[24px]">account_balance_wallet</span>
            </div>
            <div>
              <p className="text-[12px] font-medium text-on-surface-variant">
                {copy.reports.monthlyBudgetSummary}
              </p>
              <h2 className="font-display text-[18px] font-semibold text-on-surface">
                {monthLabel}
              </h2>
            </div>
          </div>

          <div
            className={`inline-flex items-center gap-1.5 self-start md:self-auto px-3 py-1.5 rounded-full border ${statusMeta.badge}`}
          >
            <span className={`w-2 h-2 rounded-full ${statusMeta.dot}`} />
            <span className="text-[11px] font-semibold tabular-nums">
              {copy.home.status[level]} • {pct.toFixed(1)}% {copy.home.used.toLowerCase()}
            </span>
          </div>
        </div>

        {/* 3 Key Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
          <div className="bg-surface-container-lowest/75 rounded-xl p-4 border border-outline-variant/30">
            <p className="text-[12px] font-medium text-on-surface-variant">{copy.home.spent}</p>
            <p className="font-display text-[24px] leading-8 font-bold text-on-surface tabular-nums mt-1">
              {formatRM(totalSpent)}
            </p>
          </div>
          <div className="bg-surface-container-lowest/75 rounded-xl p-4 border border-outline-variant/30">
            <p className="text-[12px] font-medium text-on-surface-variant">{copy.home.limit}</p>
            <p className="font-display text-[24px] leading-8 font-bold text-on-surface tabular-nums mt-1">
              {formatRM(budget.monthlyLimit)}
            </p>
          </div>
          <div className="bg-surface-container-lowest/75 rounded-xl p-4 border border-outline-variant/30">
            <p className="text-[12px] font-medium text-on-surface-variant">{copy.home.remaining}</p>
            <p
              className={`font-display text-[24px] leading-8 font-bold tabular-nums mt-1 ${
                remaining < 0 ? 'text-status-over-budget' : 'text-primary'
              }`}
            >
              {remaining < 0 ? `-${formatRM(Math.abs(remaining))}` : formatRM(remaining)}
            </p>
          </div>
        </div>

        {/* Linear Progress Bar */}
        <div>
          <div className="flex justify-between items-center mb-2">
            <span className="text-[12px] font-medium text-on-surface-variant">
              {copy.reports.budgetUtilization}
            </span>
            <span className="text-[14px] font-semibold text-on-surface tabular-nums">
              {pct.toFixed(1)}%
            </span>
          </div>
          <div className="w-full h-3 bg-surface-container-high rounded-full overflow-hidden">
            <div
              className={`h-full ${statusMeta.bar} rounded-full transition-all duration-500`}
              style={{ width: `${clampedPct}%` }}
            />
          </div>
        </div>
      </section>

      {/* Bento Grid: Category Breakdown + Daily Spending Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Category Breakdown Glass Card (5 cols) */}
        <section className="glass-card rounded-xl p-5 sm:p-6 lg:col-span-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-display text-[18px] font-semibold text-on-surface">
                  {copy.reports.categoryBreakdown}
                </h2>
                <p className="text-[12px] text-on-surface-variant">
                  {copy.reports.shareOf(formatRM(totalSpent))}
                </p>
              </div>
              <span className="material-symbols-outlined text-primary">pie_chart</span>
            </div>

            {/* Donut Chart */}
            <div className="flex items-center justify-center my-4">
              <div className="relative w-48 h-48">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    fill="none"
                    r="38"
                    className="stroke-surface-container-high"
                    strokeWidth="14"
                  />
                  {categorySlices.map((slice) => (
                    <circle
                      key={slice.id}
                      cx="50"
                      cy="50"
                      fill="none"
                      r="38"
                      stroke={slice.color}
                      strokeDasharray={`${slice.segLength.toFixed(2)} ${slice.circumference.toFixed(2)}`}
                      strokeDashoffset={slice.dashOffset.toFixed(2)}
                      strokeWidth={hoveredCatId === slice.id ? '16' : '14'}
                      className="transition-all duration-200 cursor-pointer"
                      onMouseEnter={() => setHoveredCatId(slice.id)}
                      onMouseLeave={() => setHoveredCatId(null)}
                    />
                  ))}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
                  <span className="text-[11px] font-semibold text-on-surface-variant truncate max-w-full">
                    {activeSlice ? activeSlice.label : copy.reports.total}
                  </span>
                  <span className="font-display text-[16px] font-bold text-on-surface tabular-nums">
                    {activeSlice ? formatRMCompact(activeSlice.amount) : formatRMCompact(totalSpent)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Legend */}
          <div className="space-y-2.5 mt-2">
            {categorySlices.map((slice) => (
              <button
                key={slice.id}
                type="button"
                onMouseEnter={() => setHoveredCatId(slice.id)}
                onMouseLeave={() => setHoveredCatId(null)}
                onClick={() => setHoveredCatId(hoveredCatId === slice.id ? null : slice.id)}
                className={`w-full flex items-center justify-between text-[14px] px-2 py-1 rounded-lg transition-colors ${
                  hoveredCatId === slice.id ? 'bg-surface-container/70' : ''
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: slice.color }}
                  />
                  <span className="text-on-surface truncate">{slice.label}</span>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-[12px] text-on-surface-variant tabular-nums">
                    {formatRM(slice.amount)}
                  </span>
                  <span className="font-semibold text-on-surface tabular-nums w-10 text-right">
                    {Math.round(slice.share)}%
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Daily Spending Trend Glass Card (7 cols) */}
        <section className="glass-card rounded-xl p-5 sm:p-6 lg:col-span-7 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-[18px] font-semibold text-on-surface">
                {copy.reports.dailySpendingTrend}
              </h2>
              <p className="text-[12px] text-on-surface-variant tabular-nums">
                {monthLabel} ({copy.reports.avgPerDay(formatRM(dailyTrend.avg))})
              </p>
            </div>
            <span className="material-symbols-outlined text-primary">monitoring</span>
          </div>

          {/* Smooth Area / Line Chart SVG */}
          <div className="w-full overflow-hidden my-2">
            {dailyTrend.points.length === 0 ? (
              <div className="h-56 flex items-center justify-center text-[14px] text-on-surface-variant">
                {copy.home.noExpenses}
              </div>
            ) : (
              <svg className="w-full h-56 overflow-visible" viewBox="0 0 600 220">
                <defs>
                  <linearGradient id="dkTrendGradient" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="#0f766e" stopOpacity="0.28" />
                    <stop offset="100%" stopColor="#0f766e" stopOpacity="0.0" />
                  </linearGradient>
                </defs>

                {/* Horizontal Gridlines & Y-Axis Labels */}
                {[0, 1, 2, 3].map((step) => {
                  const y = 28 + step * 50.66;
                  const val = Math.round(dailyTrend.maxVal * (1 - step / 3));
                  return (
                    <g key={step}>
                      <line
                        className="stroke-outline-variant"
                        strokeDasharray={step === 3 ? undefined : '4 4'}
                        strokeWidth="1"
                        x1="48"
                        x2="585"
                        y1={y}
                        y2={y}
                      />
                      <text
                        className="fill-on-surface-variant"
                        fontSize="11"
                        x="0"
                        y={y + 4}
                      >
                        RM {val}
                      </text>
                    </g>
                  );
                })}

                {/* Area Fill */}
                <path d={dailyTrend.areaPath} fill="url(#dkTrendGradient)" />

                {/* Smooth Line */}
                <path
                  d={dailyTrend.linePath}
                  fill="none"
                  className="stroke-primary"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="3"
                />

                {/* Interactive Data Points */}
                {dailyTrend.points.map((pt, idx) => {
                  const isHovered = hoveredDayIdx === idx;
                  const isPeak = dailyTrend.peak && pt.label === dailyTrend.peak.label;
                  return (
                    <g
                      key={pt.label}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredDayIdx(idx)}
                      onMouseLeave={() => setHoveredDayIdx(null)}
                    >
                      <circle cx={pt.x} cy={pt.y} r="14" fill="transparent" />
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isHovered || isPeak ? 5.5 : 4}
                        className={
                          isHovered || isPeak
                            ? 'fill-primary-container stroke-surface-container-lowest'
                            : 'fill-surface-container-lowest stroke-primary'
                        }
                        strokeWidth="2.5"
                      />
                      {isHovered && (
                        <g transform={`translate(${Math.min(Math.max(pt.x, 70), 530)}, ${Math.max(pt.y - 36, 12)})`}>
                          <rect
                            x="-48"
                            y="-12"
                            width="96"
                            height="26"
                            rx="8"
                            className="fill-inverse-surface"
                          />
                          <text
                            textAnchor="middle"
                            y="5"
                            fontSize="11"
                            fontWeight="600"
                            className="fill-inverse-on-surface"
                          >
                            {pt.label}: {formatRMCompact(pt.amount)}
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}

                {/* X-Axis Labels */}
                {dailyTrend.points.map((pt, idx) => {
                  const step = Math.max(Math.floor(dailyTrend.points.length / 5), 1);
                  const show = idx === 0 || idx === dailyTrend.points.length - 1 || idx % step === 0;
                  if (!show) return null;
                  return (
                    <text
                      key={`x-${pt.label}`}
                      className="fill-on-surface-variant"
                      fontSize="11"
                      textAnchor="middle"
                      x={pt.x}
                      y="204"
                    >
                      {pt.label}
                    </text>
                  );
                })}
              </svg>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-outline-variant/40 text-[12px] text-on-surface-variant">
            <span>
              {copy.reports.peakDay}{' '}
              <strong className="text-on-surface tabular-nums">
                {dailyTrend.peak
                  ? `${dailyTrend.peak.label} (${formatRM(dailyTrend.peak.amount)})`
                  : '—'}
              </strong>
            </span>
            <span>
              {copy.reports.lowestDay}{' '}
              <strong className="text-on-surface tabular-nums">
                {dailyTrend.lowest
                  ? `${dailyTrend.lowest.label} (${formatRM(dailyTrend.lowest.amount)})`
                  : '—'}
              </strong>
            </span>
          </div>
        </section>
      </div>

      {/* Spending by Member Glass Card */}
      <section className="glass-card rounded-xl p-5 sm:p-6">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="font-display text-[18px] font-semibold text-on-surface">
              {copy.reports.spendingByMember}
            </h2>
            <p className="text-[12px] text-on-surface-variant">
              {copy.reports.contributionsFor(monthLabel)}
            </p>
          </div>
          <span className="material-symbols-outlined text-primary">group</span>
        </div>

        <div className="space-y-5">
          {memberBreakdown.map(({ member, spent, share }) => {
            const colors = MEMBER_BAR_BG[member.avatarColor];
            return (
              <div key={member.id}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-9 h-9 rounded-full ${colors.avatar} flex items-center justify-center text-[14px] font-semibold`}
                    >
                      {member.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-display text-[16px] font-semibold text-on-surface">
                        {member.name}
                      </p>
                      <p className="text-[12px] text-on-surface-variant tabular-nums">
                        {member.role} • {copy.reports.ofTotal(share.toFixed(1))}
                      </p>
                    </div>
                  </div>
                  <p className="font-display text-[16px] font-semibold text-on-surface tabular-nums">
                    {formatRM(spent)}
                  </p>
                </div>
                <div className="w-full h-2.5 bg-surface-container-high rounded-full overflow-hidden">
                  <div
                    className={`h-full ${colors.bar} rounded-full transition-all duration-500`}
                    style={{ width: `${Math.min(share, 100)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
};
