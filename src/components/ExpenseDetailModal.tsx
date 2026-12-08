import React, { useState } from 'react';
import { CategoryItem, Expense, FamilyMember, Language, PaymentMethod } from '../types';
import { PAYMENT_METHODS } from '../data/seedData';
import { t } from '../data/i18n';

interface ExpenseDetailModalProps {
  expense: Expense;
  categories: CategoryItem[];
  members: FamilyMember[];
  lang: Language;
  onClose: () => void;
  onSave: (updated: Expense) => void;
  onDelete: (id: string) => void;
}

export const ExpenseDetailModal: React.FC<ExpenseDetailModalProps> = ({
  expense,
  categories,
  members,
  lang,
  onClose,
  onSave,
  onDelete,
}) => {
  const copy = t(lang);
  const [merchant, setMerchant] = useState(expense.merchant);
  const [note, setNote] = useState(expense.note);
  const [amountStr, setAmountStr] = useState(expense.amount.toFixed(2));
  const [categoryId, setCategoryId] = useState(expense.categoryId);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(expense.paymentMethod);
  const [date, setDate] = useState(expense.date);
  const [memberId, setMemberId] = useState(expense.memberId);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(amountStr);
    if (isNaN(parsed) || parsed <= 0) {
      setError(copy.add.invalidAmount);
      return;
    }
    onSave({
      ...expense,
      merchant: merchant.trim() || categories.find((c) => c.id === categoryId)?.name || 'Expense',
      note: note.trim(),
      amount: Math.round(parsed * 100) / 100,
      categoryId,
      paymentMethod,
      date,
      memberId,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl glass-card-elevated p-5 sm:p-6 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-[20px] font-bold text-on-surface">
            {copy.transactions.editExpense}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-10 h-10 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container transition-colors"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-semibold text-on-surface-variant mb-1">
                {copy.add.amountSpent} (RM)
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={amountStr}
                onChange={(e) => {
                  setAmountStr(e.target.value);
                  setError('');
                }}
                className="w-full h-11 px-3 rounded-xl bg-surface-container-lowest border border-outline-variant text-on-surface font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-primary-container"
              />
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-on-surface-variant mb-1">
                {copy.add.date}
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-surface-container-lowest border border-outline-variant text-on-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-primary-container"
              />
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-on-surface-variant mb-1">
              {copy.add.merchant}
            </label>
            <input
              type="text"
              value={merchant}
              onChange={(e) => setMerchant(e.target.value)}
              placeholder={copy.add.merchantPlaceholder}
              className="w-full h-11 px-3 rounded-xl bg-surface-container-lowest border border-outline-variant text-on-surface focus:outline-none focus:ring-2 focus:ring-primary-container"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-semibold text-on-surface-variant mb-1">
                {copy.add.category}
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-surface-container-lowest border border-outline-variant text-on-surface focus:outline-none focus:ring-2 focus:ring-primary-container"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {lang === 'BM' ? c.nameBm : c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-on-surface-variant mb-1">
                {copy.add.spender}
              </label>
              <select
                value={memberId}
                onChange={(e) => setMemberId(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-surface-container-lowest border border-outline-variant text-on-surface focus:outline-none focus:ring-2 focus:ring-primary-container"
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.role})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-on-surface-variant mb-1">
              {copy.add.paymentMethod}
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              className="w-full h-11 px-3 rounded-xl bg-surface-container-lowest border border-outline-variant text-on-surface focus:outline-none focus:ring-2 focus:ring-primary-container"
            >
              {PAYMENT_METHODS.map((pm) => (
                <option key={pm.id} value={pm.id}>
                  {pm.id}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-on-surface-variant mb-1">
              {copy.add.note}
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={copy.add.notePlaceholder}
              className="w-full h-11 px-3 rounded-xl bg-surface-container-lowest border border-outline-variant text-on-surface focus:outline-none focus:ring-2 focus:ring-primary-container"
            />
          </div>

          {error && <p className="text-[13px] font-medium text-error">{error}</p>}

          <div className="flex items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => onDelete(expense.id)}
              className="h-11 px-4 rounded-xl bg-error-container/70 text-error font-semibold text-[14px] hover:bg-error-container flex items-center gap-1.5 transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">delete</span>
              <span>{copy.transactions.deleteConfirm}</span>
            </button>

            <button
              type="submit"
              className="h-11 px-5 rounded-xl bg-primary-container hover:bg-primary text-on-primary font-semibold text-[14px] flex items-center gap-1.5 shadow-sm transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">check</span>
              <span>{copy.transactions.saveChanges}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
