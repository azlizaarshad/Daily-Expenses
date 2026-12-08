import React, { useState, useEffect, useCallback } from 'react';
import { CategoryItem, Expense, FamilyMember, Language, PaymentMethod } from '../types';
import { PAYMENT_METHODS } from '../data/seedData';
import { t } from '../data/i18n';

interface AddExpenseScreenProps {
  categories: CategoryItem[];
  members: FamilyMember[];
  activeMemberId: string;
  lang: Language;
  onAddExpense: (expense: Omit<Expense, 'id' | 'createdAt'>) => void;
  onClose: () => void;
}

export const AddExpenseScreen: React.FC<AddExpenseScreenProps> = ({
  categories,
  members,
  activeMemberId,
  lang,
  onAddExpense,
  onClose,
}) => {
  const copy = t(lang);
  const [amountStr, setAmountStr] = useState('24.50');
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? 'dining');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('DuitNow QR');
  const [date, setDate] = useState('2026-12-08');
  const [memberId, setMemberId] = useState(activeMemberId);
  const [note, setNote] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [showToast, setShowToast] = useState(false);

  const handleKeyPress = useCallback((key: string) => {
    setErrorMsg('');
    setAmountStr((prev) => {
      if (key === 'backspace') {
        return prev.length > 1 ? prev.slice(0, -1) : '0';
      }
      if (key === '.') {
        if (prev.includes('.')) return prev;
        return `${prev}.`;
      }
      if (/^[0-9]$/.test(key)) {
        if (prev === '0') return key;
        const parts = prev.split('.');
        if (parts.length === 2 && parts[1].length >= 2) return prev;
        if (prev.length >= 9) return prev;
        return `${prev}${key}`;
      }
      return prev;
    });
  }, []);

  // Support desktop keyboard numeric entry when not typing in an input
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA')
      ) {
        return;
      }
      if (/^[0-9]$/.test(e.key) || e.key === '.') {
        e.preventDefault();
        handleKeyPress(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleKeyPress('backspace');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleKeyPress]);

  const handleSave = () => {
    const parsed = parseFloat(amountStr);
    if (isNaN(parsed) || parsed <= 0) {
      setErrorMsg(copy.add.invalidAmount);
      return;
    }

    const cat = categories.find((c) => c.id === categoryId);
    const trimmedNote = note.trim();
    const merchant = trimmedNote || (cat ? (lang === 'BM' ? cat.nameBm : cat.name) : 'Expense');

    onAddExpense({
      merchant,
      note: trimmedNote,
      amount: Math.round(parsed * 100) / 100,
      categoryId,
      paymentMethod,
      date,
      memberId,
    });

    setShowToast(true);
    setAmountStr('0');
    setNote('');
    window.setTimeout(() => {
      setShowToast(false);
    }, 2200);
  };

  return (
    <div className="min-h-[calc(100dvh-4rem)] flex flex-col">
      {/* Focused Sub-Header */}
      <div className="max-w-2xl mx-auto w-full px-4 pt-4 pb-1 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-10 h-10 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container hover:text-on-surface active:scale-95 transition-all"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
          <h1 className="font-display text-[20px] font-bold text-primary tracking-tight">
            {copy.add.title}
          </h1>
        </div>
        <span className="inline-flex items-center px-3 py-1 rounded-full bg-primary-fixed/60 text-on-primary-fixed-variant text-[11px] font-semibold border border-primary/15">
          MYR
        </span>
      </div>

      {/* Main Content */}
      <main className="max-w-2xl mx-auto w-full px-4 pt-3 pb-24 md:pb-12 space-y-4">
        {/* Frosted Glass Amount Card */}
        <section className="glass-card rounded-2xl p-5 flex flex-col items-center justify-center text-center relative overflow-hidden">
          <div className="absolute -top-10 -right-10 w-32 h-32 rounded-full bg-primary-fixed/40 blur-2xl pointer-events-none" />
          <div className="absolute -bottom-10 -left-10 w-32 h-32 rounded-full bg-secondary-fixed/40 blur-2xl pointer-events-none" />
          <span className="text-[12px] font-medium text-on-surface-variant mb-1">
            {copy.add.amountSpent}
          </span>
          <div className="flex items-baseline justify-center gap-2">
            <span className="font-display text-[18px] text-primary font-bold">RM</span>
            <span className="font-display text-[32px] md:text-[36px] leading-11 font-bold text-on-surface tabular-nums tracking-tight">
              {amountStr}
            </span>
          </div>
          {errorMsg && (
            <p className="text-[12px] font-semibold text-error mt-1.5" role="alert">
              {errorMsg}
            </p>
          )}
        </section>

        {/* Category Chips */}
        <section className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-[14px] font-semibold text-on-surface">{copy.add.category}</h2>
            <span className="text-[11px] font-semibold text-on-surface-variant">
              {copy.add.swipeMore}
            </span>
          </div>
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {categories.map((cat) => {
              const selected = cat.id === categoryId;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryId(cat.id)}
                  className={`shrink-0 inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-[12px] font-medium active:scale-[0.98] transition-all duration-150 ${
                    selected
                      ? 'bg-primary-container text-on-primary-container shadow-sm'
                      : 'bg-surface-container-lowest/70 border border-outline-variant/60 text-on-surface-variant hover:bg-surface-container'
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]">{cat.icon}</span>
                  <span>{lang === 'BM' ? cat.nameBm : cat.name}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Payment Method Chips */}
        <section className="space-y-2">
          <div className="px-1">
            <h2 className="text-[14px] font-semibold text-on-surface">{copy.add.paymentMethod}</h2>
          </div>
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {PAYMENT_METHODS.map((pm) => {
              const selected = pm.id === paymentMethod;
              return (
                <button
                  key={pm.id}
                  type="button"
                  onClick={() => setPaymentMethod(pm.id)}
                  className={`shrink-0 inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-[12px] font-medium active:scale-[0.98] transition-all duration-150 ${
                    selected
                      ? 'bg-primary-container text-on-primary-container shadow-sm'
                      : 'bg-surface-container-lowest/70 border border-outline-variant/60 text-on-surface-variant hover:bg-surface-container'
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]">{pm.icon}</span>
                  <span>{pm.id}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Date, Spender & Note Card */}
        <section className="glass-card rounded-2xl p-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            {/* Date */}
            <div className="space-y-1">
              <label
                htmlFor="expense-date"
                className="block text-[11px] font-semibold text-on-surface-variant"
              >
                {copy.add.date}
              </label>
              <div className="relative flex items-center">
                <span className="material-symbols-outlined text-[18px] text-primary absolute left-3 pointer-events-none">
                  calendar_today
                </span>
                <input
                  id="expense-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full h-11 pl-9 pr-2.5 rounded-lg bg-surface-container-lowest/85 border border-outline-variant text-on-surface text-[13px] font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-primary-container"
                />
              </div>
            </div>

            {/* Spender */}
            <div className="space-y-1">
              <label
                htmlFor="expense-spender"
                className="block text-[11px] font-semibold text-on-surface-variant"
              >
                {copy.add.spender}
              </label>
              <div className="relative flex items-center">
                <span className="material-symbols-outlined text-[18px] text-primary absolute left-3 pointer-events-none">
                  person
                </span>
                <select
                  id="expense-spender"
                  value={memberId}
                  onChange={(e) => setMemberId(e.target.value)}
                  className="w-full h-11 pl-9 pr-8 rounded-lg bg-surface-container-lowest/85 border border-outline-variant text-on-surface text-[13px] font-medium focus:outline-none focus:ring-2 focus:ring-primary-container appearance-none cursor-pointer"
                >
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                      {m.id === activeMemberId ? (lang === 'BM' ? ' (Anda)' : ' (You)') : ''}
                    </option>
                  ))}
                </select>
                <span className="material-symbols-outlined text-[18px] text-on-surface-variant absolute right-2.5 pointer-events-none">
                  expand_more
                </span>
              </div>
            </div>
          </div>

          {/* Note / Merchant Input */}
          <div className="space-y-1">
            <label
              htmlFor="expense-note"
              className="block text-[11px] font-semibold text-on-surface-variant"
            >
              {copy.add.note}
            </label>
            <div className="relative flex items-center">
              <span className="material-symbols-outlined text-[18px] text-primary absolute left-3 pointer-events-none">
                edit_note
              </span>
              <input
                id="expense-note"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Nasi Lemak & Teh Tarik..."
                className="w-full h-11 pl-9 pr-3 rounded-lg bg-surface-container-lowest/85 border border-outline-variant text-on-surface text-[14px] placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary-container"
              />
            </div>
          </div>
        </section>

        {/* Custom Glassmorphism Numeric Keypad */}
        <section className="glass-card rounded-2xl p-3">
          <div className="grid grid-cols-3 gap-2">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0'].map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => handleKeyPress(key)}
                className="h-12 rounded-xl bg-surface-container-lowest/75 hover:bg-surface-container-lowest border border-outline-variant/25 font-display text-[18px] font-semibold text-on-surface tabular-nums active:scale-95 transition-all duration-100"
              >
                {key}
              </button>
            ))}
            <button
              type="button"
              aria-label="Backspace"
              onClick={() => handleKeyPress('backspace')}
              className="h-12 rounded-xl bg-surface-container-lowest/60 hover:bg-surface-container-lowest border border-outline-variant/25 text-on-surface-variant flex items-center justify-center active:scale-95 transition-all duration-100"
            >
              <span className="material-symbols-outlined text-[22px]">backspace</span>
            </button>
          </div>
        </section>

        {/* Full-Width Teal Save Expense Button */}
        <section className="pt-1">
          <button
            type="button"
            onClick={handleSave}
            className="w-full h-12 rounded-xl bg-primary-container hover:bg-primary text-on-primary text-[14px] font-semibold flex items-center justify-center gap-2 shadow-md active:scale-[0.98] transition-all duration-150"
          >
            <span className="material-symbols-outlined text-[20px]">check_circle</span>
            <span>{copy.add.saveExpense}</span>
          </button>
        </section>
      </main>

      {/* Save Confirmation Toast */}
      <div
        className={`pointer-events-none fixed top-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full bg-inverse-surface text-inverse-on-surface text-[12px] font-semibold shadow-lg flex items-center gap-2 transition-all duration-200 ${
          showToast ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
        }`}
        role="status"
      >
        <span className="material-symbols-outlined text-status-on-track text-[18px]">
          check_circle
        </span>
        <span>{copy.add.savedToast}</span>
      </div>
    </div>
  );
};
