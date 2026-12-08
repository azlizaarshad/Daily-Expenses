import { useEffect, useMemo, useState } from 'react';
import {
  AppState,
  AppTab,
  AuditLogEntry,
  BudgetSettings,
  CategoryItem,
  Expense,
  Language,
  MemberRole,
  ThemeMode,
} from './types';
import { INITIAL_STATE } from './data/seedData';
import { TopAppBar, BottomNavBar } from './components/Navigation';
import { HomeScreen } from './components/HomeScreen';
import { TransactionsScreen } from './components/TransactionsScreen';
import { AddExpenseScreen } from './components/AddExpenseScreen';
import { ReportsScreen } from './components/ReportsScreen';
import { MoreScreen } from './components/MoreScreen';
import { ExpenseDetailModal } from './components/ExpenseDetailModal';
import { formatRM } from './utils/format';

const STORAGE_KEY = 'duitkeluarga_state_v1';

function loadInitialState(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    return {
      ...INITIAL_STATE,
      ...parsed,
      budget: { ...INITIAL_STATE.budget, ...(parsed.budget ?? {}) },
      members: parsed.members?.length ? parsed.members : INITIAL_STATE.members,
      categories: parsed.categories?.length ? parsed.categories : INITIAL_STATE.categories,
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : INITIAL_STATE.expenses,
      auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : INITIAL_STATE.auditLogs,
    };
  } catch {
    return INITIAL_STATE;
  }
}

function nowTimestamp(): string {
  const now = new Date();
  const d = String(now.getDate()).padStart(2, '0');
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const y = now.getFullYear();
  const time = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  return `${d}/${m}/${y}, ${time}`;
}

export default function App() {
  const [state, setState] = useState<AppState>(loadInitialState);
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [previousTab, setPreviousTab] = useState<AppTab>('home');
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);

  // Persist to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.theme]);

  const activeMember = useMemo(
    () => state.members.find((m) => m.id === state.activeMemberId) ?? state.members[0],
    [state.members, state.activeMemberId]
  );

  const appendAudit = (
    prevLogs: AuditLogEntry[],
    action: string,
    detail: string,
    type: AuditLogEntry['type'],
    actorName = activeMember.name
  ): AuditLogEntry[] => {
    const entry: AuditLogEntry = {
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      action,
      detail,
      actorName,
      timestamp: nowTimestamp(),
      type,
    };
    return [entry, ...prevLogs].slice(0, 40);
  };

  const navigateTo = (tab: AppTab) => {
    if (tab !== activeTab) {
      if (activeTab !== 'add') {
        setPreviousTab(activeTab);
      }
      setActiveTab(tab);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleAddExpense = (payload: Omit<Expense, 'id' | 'createdAt'>) => {
    const newExp: Expense = {
      ...payload,
      id: `exp-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    const spender = state.members.find((m) => m.id === payload.memberId)?.name ?? activeMember.name;
    setState((prev) => ({
      ...prev,
      expenses: [newExp, ...prev.expenses],
      auditLogs: appendAudit(
        prev.auditLogs,
        'Expense added',
        `${newExp.merchant} (${formatRM(newExp.amount)} • ${newExp.paymentMethod})`,
        'expense',
        spender
      ),
    }));
  };

  const handleUpdateExpense = (updated: Expense) => {
    setState((prev) => ({
      ...prev,
      expenses: prev.expenses.map((e) => (e.id === updated.id ? updated : e)),
      auditLogs: appendAudit(
        prev.auditLogs,
        'Expense updated',
        `${updated.merchant} (${formatRM(updated.amount)})`,
        'expense'
      ),
    }));
    setEditingExpense(null);
  };

  const handleDeleteExpense = (expenseId: string) => {
    const target = state.expenses.find((e) => e.id === expenseId);
    setState((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((e) => e.id !== expenseId),
      auditLogs: target
        ? appendAudit(
            prev.auditLogs,
            'Expense deleted',
            `${target.merchant} (${formatRM(target.amount)})`,
            'expense'
          )
        : prev.auditLogs,
    }));
    setEditingExpense(null);
  };

  const handleChangeLang = (lang: Language) => {
    setState((prev) => ({ ...prev, language: lang }));
  };

  const handleChangeTheme = (theme: ThemeMode) => {
    setState((prev) => ({ ...prev, theme }));
  };

  const handleUpdateProfile = (name: string, email: string, householdName: string) => {
    setState((prev) => ({
      ...prev,
      householdName,
      members: prev.members.map((m) =>
        m.id === prev.activeMemberId ? { ...m, name, email } : m
      ),
      auditLogs: appendAudit(
        prev.auditLogs,
        'Profile updated',
        `${name} • ${householdName}`,
        'family',
        name
      ),
    }));
  };

  const handleAddMember = (name: string, email: string, role: MemberRole) => {
    const colors: ('primary' | 'secondary' | 'tertiary' | 'surface')[] = [
      'secondary',
      'tertiary',
      'primary',
      'surface',
    ];
    const newId = `mem-${Date.now()}`;
    setState((prev) => ({
      ...prev,
      members: [
        ...prev.members,
        {
          id: newId,
          name,
          email,
          role,
          avatarColor: colors[prev.members.length % colors.length],
          active: true,
        },
      ],
      auditLogs: appendAudit(prev.auditLogs, 'Member added', `${name} (${role})`, 'family'),
    }));
  };

  const handleRemoveMember = (memberId: string) => {
    const target = state.members.find((m) => m.id === memberId);
    setState((prev) => ({
      ...prev,
      members: prev.members.filter((m) => m.id !== memberId),
      auditLogs: target
        ? appendAudit(prev.auditLogs, 'Member removed', `${target.name}`, 'family')
        : prev.auditLogs,
    }));
  };

  const handleUpdateBudget = (next: BudgetSettings) => {
    setState((prev) => ({
      ...prev,
      budget: next,
      auditLogs: appendAudit(
        prev.auditLogs,
        'Monthly budget updated',
        `Limit ${formatRM(next.monthlyLimit)} • Watch ${next.watchThreshold}%`,
        'budget'
      ),
    }));
  };

  const handleAddCategory = (cat: Omit<CategoryItem, 'id'>) => {
    const id = `cat-${Date.now()}`;
    setState((prev) => ({
      ...prev,
      categories: [...prev.categories, { ...cat, id }],
      auditLogs: appendAudit(prev.auditLogs, 'Category added', cat.name, 'system'),
    }));
  };

  const handleDeleteCategory = (catId: string) => {
    const target = state.categories.find((c) => c.id === catId);
    setState((prev) => ({
      ...prev,
      categories: prev.categories.filter((c) => c.id !== catId),
      auditLogs: target
        ? appendAudit(prev.auditLogs, 'Category removed', target.name, 'system')
        : prev.auditLogs,
    }));
  };

  const handleResetDemo = () => {
    window.localStorage.removeItem(STORAGE_KEY);
    setState({ ...INITIAL_STATE, signedOut: false });
    setActiveTab('home');
  };

  // Sign-out lock/profile chooser screen
  if (state.signedOut) {
    return (
      <div className="min-h-screen dk-app-bg flex items-center justify-center p-4">
        <div className="w-full max-w-md glass-card-elevated rounded-2xl p-6 sm:p-8 space-y-6 text-center">
          <div className="w-14 h-14 rounded-2xl bg-primary-fixed/70 text-primary flex items-center justify-center mx-auto">
            <span className="material-symbols-outlined text-[30px]">family_restroom</span>
          </div>
          <div>
            <h1 className="font-display text-[24px] font-bold text-primary">DuitKeluarga</h1>
            <p className="text-[14px] text-on-surface-variant mt-1">
              {state.language === 'BM'
                ? `Pilih profil untuk masuk semula ke ${state.householdName}`
                : `Choose a profile to sign back into ${state.householdName}`}
            </p>
          </div>
          <div className="space-y-2.5 text-left">
            {state.members.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() =>
                  setState((prev) => ({ ...prev, activeMemberId: m.id, signedOut: false }))
                }
                className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-surface-container-lowest/80 border border-outline-variant/40 hover:bg-primary-fixed/40 transition-colors"
              >
                <div>
                  <p className="text-[14px] font-semibold text-on-surface">{m.name}</p>
                  <p className="text-[12px] text-on-surface-variant">{m.email}</p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-primary-container/12 text-primary text-[11px] font-semibold">
                  {m.role}
                </span>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={handleResetDemo}
            className="text-[12px] font-semibold text-on-surface-variant hover:text-primary underline"
          >
            {state.language === 'BM' ? 'Set semula data demo' : 'Reset demo data'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen dk-app-bg text-on-surface selection:bg-primary-fixed selection:text-on-primary-fixed">
      <TopAppBar
        activeTab={activeTab}
        onSelectTab={navigateTo}
        householdName={state.householdName}
        activeMember={activeMember}
        members={state.members}
        onSwitchMember={(id) => setState((prev) => ({ ...prev, activeMemberId: id }))}
        lang={state.language}
      />

      {activeTab === 'home' && (
        <HomeScreen
          expenses={state.expenses}
          budget={state.budget}
          members={state.members}
          categories={state.categories}
          lang={state.language}
          currentMonth="2026-12"
          onNavigate={navigateTo}
          onSelectExpense={setEditingExpense}
        />
      )}

      {activeTab === 'transactions' && (
        <TransactionsScreen
          expenses={state.expenses}
          categories={state.categories}
          members={state.members}
          householdName={state.householdName}
          lang={state.language}
          onSelectExpense={setEditingExpense}
        />
      )}

      {activeTab === 'add' && (
        <AddExpenseScreen
          categories={state.categories}
          members={state.members}
          activeMemberId={state.activeMemberId}
          lang={state.language}
          onAddExpense={handleAddExpense}
          onClose={() => navigateTo(previousTab)}
        />
      )}

      {activeTab === 'reports' && (
        <ReportsScreen
          expenses={state.expenses}
          budget={state.budget}
          categories={state.categories}
          members={state.members}
          lang={state.language}
          onBack={() => navigateTo('more')}
          onExportLogged={(monthLabel, count) =>
            setState((prev) => ({
              ...prev,
              auditLogs: appendAudit(
                prev.auditLogs,
                'CSV exported',
                `${monthLabel} (${count} entries)`,
                'export'
              ),
            }))
          }
        />
      )}

      {activeTab === 'more' && (
        <MoreScreen
          householdName={state.householdName}
          activeMember={activeMember}
          members={state.members}
          budget={state.budget}
          categories={state.categories}
          expenses={state.expenses}
          auditLogs={state.auditLogs}
          lang={state.language}
          theme={state.theme}
          onOpenReports={() => navigateTo('reports')}
          onChangeLang={handleChangeLang}
          onChangeTheme={handleChangeTheme}
          onUpdateProfile={handleUpdateProfile}
          onAddMember={handleAddMember}
          onRemoveMember={handleRemoveMember}
          onUpdateBudget={handleUpdateBudget}
          onAddCategory={handleAddCategory}
          onDeleteCategory={handleDeleteCategory}
          onExportAllLogged={(count) =>
            setState((prev) => ({
              ...prev,
              auditLogs: appendAudit(
                prev.auditLogs,
                'CSV exported',
                `All family transactions (${count} entries)`,
                'export'
              ),
            }))
          }
          onSignOut={() => setState((prev) => ({ ...prev, signedOut: true }))}
        />
      )}

      <BottomNavBar activeTab={activeTab} onSelectTab={navigateTo} lang={state.language} />

      {editingExpense && (
        <ExpenseDetailModal
          expense={editingExpense}
          categories={state.categories}
          members={state.members}
          lang={state.language}
          onClose={() => setEditingExpense(null)}
          onSave={handleUpdateExpense}
          onDelete={handleDeleteExpense}
        />
      )}
    </div>
  );
}
