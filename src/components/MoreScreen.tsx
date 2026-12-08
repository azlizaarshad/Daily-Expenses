import React, { useState } from 'react';
import {
  AuditLogEntry,
  BudgetSettings,
  CategoryItem,
  Expense,
  FamilyMember,
  Language,
  MemberRole,
  ThemeMode,
} from '../types';
import { t } from '../data/i18n';
import { exportExpensesToCsv, formatRM } from '../utils/format';

interface MoreScreenProps {
  householdName: string;
  activeMember: FamilyMember;
  members: FamilyMember[];
  budget: BudgetSettings;
  categories: CategoryItem[];
  expenses: Expense[];
  auditLogs: AuditLogEntry[];
  lang: Language;
  theme: ThemeMode;
  onOpenReports: () => void;
  onChangeLang: (lang: Language) => void;
  onChangeTheme: (theme: ThemeMode) => void;
  onUpdateProfile: (name: string, email: string, householdName: string) => void;
  onAddMember: (name: string, email: string, role: MemberRole) => void;
  onRemoveMember: (memberId: string) => void;
  onUpdateBudget: (next: BudgetSettings) => void;
  onAddCategory: (cat: Omit<CategoryItem, 'id'>) => void;
  onDeleteCategory: (catId: string) => void;
  onExportAllLogged: (count: number) => void;
  onSignOut: () => void;
}

type ActiveModal = 'profile' | 'family' | 'budget' | 'categories' | 'audit' | 'signout' | null;

const ICON_OPTIONS = [
  'pets',
  'sports_esports',
  'fitness_center',
  'flight',
  'local_cafe',
  'home_repair_service',
  'child_care',
  'redeem',
];

export const MoreScreen: React.FC<MoreScreenProps> = ({
  householdName,
  activeMember,
  members,
  budget,
  categories,
  expenses,
  auditLogs,
  lang,
  theme,
  onOpenReports,
  onChangeLang,
  onChangeTheme,
  onUpdateProfile,
  onAddMember,
  onRemoveMember,
  onUpdateBudget,
  onAddCategory,
  onDeleteCategory,
  onExportAllLogged,
  onSignOut,
}) => {
  const copy = t(lang);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [toastMsg, setToastMsg] = useState('');

  // Profile form
  const [profileName, setProfileName] = useState(activeMember.name);
  const [profileEmail, setProfileEmail] = useState(activeMember.email);
  const [profileHousehold, setProfileHousehold] = useState(householdName);

  // Family invite form
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<MemberRole>('Member');
  const [copiedCode, setCopiedCode] = useState(false);

  // Budget form
  const [limitInput, setLimitInput] = useState(String(budget.monthlyLimit));
  const [watchInput, setWatchInput] = useState(String(budget.watchThreshold));
  const [almostInput, setAlmostInput] = useState(String(budget.almostFullThreshold));
  const [alertsEnabled, setAlertsEnabled] = useState(budget.alertsEnabled);

  // Category form
  const [newCatName, setNewCatName] = useState('');
  const [newCatIcon, setNewCatIcon] = useState('local_cafe');

  const triggerToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(''), 2200);
  };

  const openProfileModal = () => {
    setProfileName(activeMember.name);
    setProfileEmail(activeMember.email);
    setProfileHousehold(householdName);
    setActiveModal('profile');
  };

  const openBudgetModal = () => {
    setLimitInput(String(budget.monthlyLimit));
    setWatchInput(String(budget.watchThreshold));
    setAlmostInput(String(budget.almostFullThreshold));
    setAlertsEnabled(budget.alertsEnabled);
    setActiveModal('budget');
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileName.trim()) return;
    onUpdateProfile(
      profileName.trim(),
      profileEmail.trim() || activeMember.email,
      profileHousehold.trim() || householdName
    );
    setActiveModal(null);
    triggerToast(lang === 'BM' ? 'Profil dikemas kini!' : 'Profile updated!');
  };

  const handleInviteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteName.trim()) return;
    onAddMember(
      inviteName.trim(),
      inviteEmail.trim() || `${inviteName.trim().toLowerCase().replace(/\s+/g, '')}@keluarga.my`,
      inviteRole
    );
    setInviteName('');
    setInviteEmail('');
    setInviteRole('Member');
    triggerToast(lang === 'BM' ? 'Ahli keluarga ditambah!' : 'Family member added!');
  };

  const handleSaveBudget = (e: React.FormEvent) => {
    e.preventDefault();
    const limit = Math.max(100, Number(limitInput) || budget.monthlyLimit);
    const watch = Math.min(Math.max(30, Number(watchInput) || 70), 95);
    const almost = Math.min(Math.max(watch + 5, Number(almostInput) || 90), 99);
    onUpdateBudget({
      monthlyLimit: limit,
      watchThreshold: watch,
      almostFullThreshold: almost,
      alertsEnabled,
    });
    setActiveModal(null);
    triggerToast(lang === 'BM' ? 'Tetapan bajet disimpan!' : 'Budget settings saved!');
  };

  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    onAddCategory({
      name: newCatName.trim(),
      nameBm: newCatName.trim(),
      icon: newCatIcon,
      tone: 'primary',
      chartColor: '#0f766e',
      isCustom: true,
    });
    setNewCatName('');
    triggerToast(lang === 'BM' ? 'Kategori ditambah!' : 'Category added!');
  };

  const handleExportAll = () => {
    exportExpensesToCsv(expenses, categories, members, 'DuitKeluarga_All_Transactions.csv');
    onExportAllLogged(expenses.length);
    triggerToast(
      lang === 'BM'
        ? `${expenses.length} transaksi dieksport ke CSV!`
        : `Exported ${expenses.length} transactions to CSV!`
    );
  };

  const handleCopyInvite = () => {
    const code = 'DUIT-AHMAD-2026';
    if (navigator.clipboard) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 1800);
  };

  return (
    <main className="max-w-3xl mx-auto px-4 pt-5 pb-24 md:pb-12 space-y-6">
      {/* User Profile Frosted Glass Card */}
      <section className="glass-card rounded-2xl p-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-12 h-12 rounded-full bg-primary-container text-on-primary flex items-center justify-center font-display text-[18px] font-semibold shrink-0 shadow-sm">
            {activeMember.name.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-display text-[16px] font-semibold text-on-surface truncate">
                {activeMember.name}
              </h1>
              <span className="text-on-surface-variant text-[12px]">•</span>
              <span className="text-[11px] font-semibold text-primary bg-primary-fixed/65 px-2 py-0.5 rounded-full">
                {activeMember.role}
              </span>
            </div>
            <p className="text-[14px] text-on-surface-variant truncate mt-0.5">
              {activeMember.email}
            </p>
          </div>
        </div>
        <button
          type="button"
          aria-label="Edit profile"
          onClick={openProfileModal}
          className="w-11 h-11 rounded-xl flex items-center justify-center text-on-surface-variant hover:bg-surface-container active:scale-[0.98] transition-all shrink-0"
        >
          <span className="material-symbols-outlined">chevron_right</span>
        </button>
      </section>

      {/* Insights & Household */}
      <section className="space-y-2.5">
        <h2 className="px-1 text-[12px] font-medium text-on-surface-variant">
          {copy.more.insightsHousehold}
        </h2>
        <div className="glass-card rounded-2xl divide-y divide-outline-variant/40 overflow-hidden">
          <button
            type="button"
            onClick={onOpenReports}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-surface-container/50 active:scale-[0.99] transition-all text-left"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-primary-container/12 text-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined">bar_chart</span>
              </div>
              <div>
                <p className="text-[14px] font-semibold text-on-surface">{copy.more.reportsTitle}</p>
                <p className="text-[12px] text-on-surface-variant">{copy.more.reportsSub}</p>
              </div>
            </div>
            <span className="material-symbols-outlined text-on-surface-variant">chevron_right</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveModal('family')}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-surface-container/50 active:scale-[0.99] transition-all text-left"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-secondary-fixed/75 text-secondary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined">group_add</span>
              </div>
              <div>
                <p className="text-[14px] font-semibold text-on-surface">{copy.more.familyTitle}</p>
                <p className="text-[12px] text-on-surface-variant">
                  {copy.more.familySub(members.length)}
                </p>
              </div>
            </div>
            <span className="material-symbols-outlined text-on-surface-variant">chevron_right</span>
          </button>

          <button
            type="button"
            onClick={openBudgetModal}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-surface-container/50 active:scale-[0.99] transition-all text-left"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-tertiary-fixed/75 text-tertiary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined">notifications_active</span>
              </div>
              <div>
                <p className="text-[14px] font-semibold text-on-surface">{copy.more.budgetTitle}</p>
                <p className="text-[12px] text-on-surface-variant tabular-nums">
                  {formatRM(budget.monthlyLimit)} • {budget.watchThreshold}% /{' '}
                  {budget.almostFullThreshold}%
                </p>
              </div>
            </div>
            <span className="material-symbols-outlined text-on-surface-variant">chevron_right</span>
          </button>
        </div>
      </section>

      {/* Preferences */}
      <section className="space-y-2.5">
        <h2 className="px-1 text-[12px] font-medium text-on-surface-variant">
          {copy.more.preferences}
        </h2>
        <div className="glass-card rounded-2xl divide-y divide-outline-variant/40 overflow-hidden">
          <button
            type="button"
            onClick={() => setActiveModal('categories')}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-surface-container/50 active:scale-[0.99] transition-all text-left"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-primary-container/12 text-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined">category</span>
              </div>
              <div>
                <p className="text-[14px] font-semibold text-on-surface">
                  {copy.more.categoriesTitle}
                </p>
                <p className="text-[12px] text-on-surface-variant">{copy.more.categoriesSub}</p>
              </div>
            </div>
            <span className="material-symbols-outlined text-on-surface-variant">chevron_right</span>
          </button>

          {/* Language Toggle */}
          <div className="w-full px-4 py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-secondary-fixed/75 text-secondary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined">translate</span>
              </div>
              <div>
                <p className="text-[14px] font-semibold text-on-surface">
                  {copy.more.languageTitle}
                </p>
                <p className="text-[12px] text-on-surface-variant">{copy.more.languageSub}</p>
              </div>
            </div>
            <div
              aria-label="Language selection"
              className="inline-flex items-center p-1 rounded-full glass-pill shrink-0"
              role="group"
            >
              <button
                type="button"
                onClick={() => onChangeLang('EN')}
                className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-all ${
                  lang === 'EN'
                    ? 'bg-primary-container text-on-primary'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => onChangeLang('BM')}
                className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-all ${
                  lang === 'BM'
                    ? 'bg-primary-container text-on-primary'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                BM
              </button>
            </div>
          </div>

          {/* Appearance Toggle */}
          <div className="w-full px-4 py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-tertiary-fixed/75 text-tertiary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined">contrast</span>
              </div>
              <div>
                <p className="text-[14px] font-semibold text-on-surface">
                  {copy.more.appearanceTitle}
                </p>
                <p className="text-[12px] text-on-surface-variant">{copy.more.appearanceSub}</p>
              </div>
            </div>
            <div
              aria-label="Appearance selection"
              className="inline-flex items-center p-1 rounded-full glass-pill shrink-0"
              role="group"
            >
              <button
                type="button"
                onClick={() => onChangeTheme('light')}
                className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-all ${
                  theme === 'light'
                    ? 'bg-primary-container text-on-primary'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {copy.more.light}
              </button>
              <button
                type="button"
                onClick={() => onChangeTheme('dark')}
                className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-all ${
                  theme === 'dark'
                    ? 'bg-primary-container text-on-primary'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {copy.more.dark}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Security & Data */}
      <section className="space-y-2.5">
        <h2 className="px-1 text-[12px] font-medium text-on-surface-variant">
          {copy.more.securityData}
        </h2>
        <div className="glass-card rounded-2xl divide-y divide-outline-variant/40 overflow-hidden">
          <button
            type="button"
            onClick={() => setActiveModal('audit')}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-surface-container/50 active:scale-[0.99] transition-all text-left"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-primary-container/12 text-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined">history</span>
              </div>
              <div>
                <p className="text-[14px] font-semibold text-on-surface">{copy.more.auditTitle}</p>
                <p className="text-[12px] text-on-surface-variant">{copy.more.auditSub}</p>
              </div>
            </div>
            <span className="material-symbols-outlined text-on-surface-variant">chevron_right</span>
          </button>

          <button
            type="button"
            onClick={handleExportAll}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-surface-container/50 active:scale-[0.99] transition-all text-left"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-secondary-fixed/75 text-secondary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined">download</span>
              </div>
              <div>
                <p className="text-[14px] font-semibold text-on-surface">{copy.more.exportTitle}</p>
                <p className="text-[12px] text-on-surface-variant">{copy.more.exportSub}</p>
              </div>
            </div>
            <span className="material-symbols-outlined text-on-surface-variant">chevron_right</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveModal('signout')}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-error-container/30 active:scale-[0.99] transition-all text-left"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-error-container/75 text-error flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined">logout</span>
              </div>
              <div>
                <p className="text-[14px] font-semibold text-error">{copy.more.signOutTitle}</p>
                <p className="text-[12px] text-on-surface-variant">{copy.more.signOutSub}</p>
              </div>
            </div>
            <span className="material-symbols-outlined text-error">chevron_right</span>
          </button>
        </div>
      </section>

      {/* Feedback Toast */}
      {toastMsg && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full bg-inverse-surface text-inverse-on-surface text-[12px] font-semibold shadow-lg flex items-center gap-2">
          <span className="material-symbols-outlined text-status-on-track text-[18px]">
            check_circle
          </span>
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Modals */}
      {activeModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-0 sm:p-4"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl glass-card-elevated p-5 sm:p-6 max-h-[88vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Profile Modal */}
            {activeModal === 'profile' && (
              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-[18px] font-bold text-on-surface">
                    {lang === 'BM' ? 'Sunting Profil & Isi Rumah' : 'Edit Profile & Household'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-surface-container"
                  >
                    <span className="material-symbols-outlined">close</span>
                  </button>
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-on-surface-variant mb-1">
                    {lang === 'BM' ? 'Nama Isi Rumah' : 'Household Name'}
                  </label>
                  <input
                    type="text"
                    value={profileHousehold}
                    onChange={(e) => setProfileHousehold(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl bg-surface-container-lowest border border-outline-variant text-on-surface focus:outline-none focus:ring-2 focus:ring-primary-container"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-on-surface-variant mb-1">
                    {lang === 'BM' ? 'Nama Penuh' : 'Display Name'}
                  </label>
                  <input
                    type="text"
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl bg-surface-container-lowest border border-outline-variant text-on-surface focus:outline-none focus:ring-2 focus:ring-primary-container"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-on-surface-variant mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={profileEmail}
                    onChange={(e) => setProfileEmail(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl bg-surface-container-lowest border border-outline-variant text-on-surface focus:outline-none focus:ring-2 focus:ring-primary-container"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full h-11 rounded-xl bg-primary-container hover:bg-primary text-on-primary font-semibold text-[14px]"
                >
                  {copy.transactions.saveChanges}
                </button>
              </form>
            )}

            {/* Family & Invites Modal */}
            {activeModal === 'family' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-[18px] font-bold text-on-surface">
                    {copy.more.familyTitle}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-surface-container"
                  >
                    <span className="material-symbols-outlined">close</span>
                  </button>
                </div>

                {/* Invite Code Card */}
                <div className="p-3.5 rounded-xl bg-primary-fixed/40 border border-primary/20 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-semibold text-primary">
                      {lang === 'BM' ? 'Kod Jemputan Isi Rumah' : 'Household Invite Code'}
                    </p>
                    <p className="font-mono text-[15px] font-bold text-on-surface tracking-wider">
                      DUIT-AHMAD-2026
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyInvite}
                    className="px-3 py-1.5 rounded-lg bg-primary-container text-on-primary text-[12px] font-semibold"
                  >
                    {copiedCode
                      ? lang === 'BM'
                        ? 'Disalin!'
                        : 'Copied!'
                      : lang === 'BM'
                      ? 'Salin'
                      : 'Copy'}
                  </button>
                </div>

                {/* Member List */}
                <div className="divide-y divide-outline-variant/30 border border-outline-variant/30 rounded-xl overflow-hidden">
                  {members.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between px-3.5 py-2.5 bg-surface-container-lowest/70"
                    >
                      <div className="min-w-0">
                        <p className="text-[14px] font-semibold text-on-surface truncate">
                          {m.name}{' '}
                          <span className="text-[11px] font-medium text-primary ml-1">
                            ({m.role})
                          </span>
                        </p>
                        <p className="text-[12px] text-on-surface-variant truncate">{m.email}</p>
                      </div>
                      {m.role !== 'Admin' && m.id !== activeMember.id && (
                        <button
                          type="button"
                          onClick={() => onRemoveMember(m.id)}
                          aria-label={`Remove ${m.name}`}
                          className="w-8 h-8 rounded-lg text-error hover:bg-error-container/50 flex items-center justify-center"
                        >
                          <span className="material-symbols-outlined text-[18px]">person_remove</span>
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {/* Add Member Form */}
                <form onSubmit={handleInviteSubmit} className="space-y-3 pt-1">
                  <p className="text-[12px] font-semibold text-on-surface-variant">
                    {lang === 'BM' ? 'Tambah Ahli Keluarga Baharu' : 'Add New Family Member'}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={inviteName}
                      onChange={(e) => setInviteName(e.target.value)}
                      placeholder={lang === 'BM' ? 'Nama (cth. Hakim)' : 'Name (e.g. Hakim)'}
                      className="h-10 px-3 rounded-xl bg-surface-container-lowest border border-outline-variant text-[13px] text-on-surface"
                    />
                    <select
                      value={inviteRole}
                      onChange={(e) => setInviteRole(e.target.value as MemberRole)}
                      className="h-10 px-3 rounded-xl bg-surface-container-lowest border border-outline-variant text-[13px] text-on-surface"
                    >
                      <option value="Parent">Parent</option>
                      <option value="Member">Member</option>
                      <option value="Teen">Teen</option>
                    </select>
                  </div>
                  <input
                    type="email"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="email@keluarga.my"
                    className="w-full h-10 px-3 rounded-xl bg-surface-container-lowest border border-outline-variant text-[13px] text-on-surface"
                  />
                  <button
                    type="submit"
                    className="w-full h-10 rounded-xl bg-primary-container hover:bg-primary text-on-primary text-[13px] font-semibold"
                  >
                    {lang === 'BM' ? 'Tambah ke Keluarga' : 'Add to Household'}
                  </button>
                </form>
              </div>
            )}

            {/* Budget Limits & Alerts Modal */}
            {activeModal === 'budget' && (
              <form onSubmit={handleSaveBudget} className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-[18px] font-bold text-on-surface">
                    {copy.more.budgetTitle}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-surface-container"
                  >
                    <span className="material-symbols-outlined">close</span>
                  </button>
                </div>

                <div>
                  <label className="block text-[12px] font-semibold text-on-surface-variant mb-1">
                    {lang === 'BM' ? 'Had Bajet Bulanan (RM)' : 'Monthly Budget Limit (RM)'}
                  </label>
                  <input
                    type="number"
                    min="100"
                    step="50"
                    value={limitInput}
                    onChange={(e) => setLimitInput(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl bg-surface-container-lowest border border-outline-variant text-on-surface font-semibold tabular-nums"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[12px] font-semibold text-on-surface-variant mb-1">
                      {lang === 'BM' ? 'Amaran Kuning (%)' : 'Watch Alert (%)'}
                    </label>
                    <input
                      type="number"
                      min="30"
                      max="95"
                      value={watchInput}
                      onChange={(e) => setWatchInput(e.target.value)}
                      className="w-full h-11 px-3 rounded-xl bg-surface-container-lowest border border-outline-variant text-on-surface tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-semibold text-on-surface-variant mb-1">
                      {lang === 'BM' ? 'Hampir Penuh (%)' : 'Almost Full (%)'}
                    </label>
                    <input
                      type="number"
                      min="50"
                      max="99"
                      value={almostInput}
                      onChange={(e) => setAlmostInput(e.target.value)}
                      className="w-full h-11 px-3 rounded-xl bg-surface-container-lowest border border-outline-variant text-on-surface tabular-nums"
                    />
                  </div>
                </div>

                <label className="flex items-center justify-between p-3 rounded-xl bg-surface-container/60 cursor-pointer">
                  <span className="text-[13px] font-semibold text-on-surface">
                    {lang === 'BM'
                      ? 'Papar sepanduk amaran di Utama'
                      : 'Show frosted alert banner on Home'}
                  </span>
                  <input
                    type="checkbox"
                    checked={alertsEnabled}
                    onChange={(e) => setAlertsEnabled(e.target.checked)}
                    className="w-5 h-5 accent-primary-container rounded"
                  />
                </label>

                <button
                  type="submit"
                  className="w-full h-11 rounded-xl bg-primary-container hover:bg-primary text-on-primary font-semibold text-[14px]"
                >
                  {copy.transactions.saveChanges}
                </button>
              </form>
            )}

            {/* Categories Modal */}
            {activeModal === 'categories' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-[18px] font-bold text-on-surface">
                    {copy.more.categoriesTitle}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-surface-container"
                  >
                    <span className="material-symbols-outlined">close</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
                  {categories.map((cat) => (
                    <div
                      key={cat.id}
                      className="flex items-center justify-between px-3 py-2 rounded-xl bg-surface-container-lowest/80 border border-outline-variant/30"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="material-symbols-outlined text-[18px] text-primary">
                          {cat.icon}
                        </span>
                        <span className="text-[13px] font-medium text-on-surface truncate">
                          {lang === 'BM' ? cat.nameBm : cat.name}
                        </span>
                      </div>
                      {cat.isCustom && (
                        <button
                          type="button"
                          onClick={() => onDeleteCategory(cat.id)}
                          aria-label={`Delete ${cat.name}`}
                          className="text-error hover:bg-error-container/50 rounded-lg p-1"
                        >
                          <span className="material-symbols-outlined text-[16px]">delete</span>
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                <form onSubmit={handleCreateCategory} className="space-y-3 pt-2 border-t border-outline-variant/30">
                  <p className="text-[12px] font-semibold text-on-surface-variant">
                    {lang === 'BM' ? 'Cipta Kategori Baharu' : 'Create Custom Category'}
                  </p>
                  <input
                    type="text"
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    placeholder={lang === 'BM' ? 'cth. Haiwan Peliharaan' : 'e.g. Pets, Coffee, Travel'}
                    className="w-full h-10 px-3 rounded-xl bg-surface-container-lowest border border-outline-variant text-[13px] text-on-surface"
                  />
                  <div className="flex flex-wrap gap-2">
                    {ICON_OPTIONS.map((icon) => (
                      <button
                        key={icon}
                        type="button"
                        onClick={() => setNewCatIcon(icon)}
                        className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
                          newCatIcon === icon
                            ? 'bg-primary-container text-on-primary'
                            : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[18px]">{icon}</span>
                      </button>
                    ))}
                  </div>
                  <button
                    type="submit"
                    className="w-full h-10 rounded-xl bg-primary-container hover:bg-primary text-on-primary text-[13px] font-semibold"
                  >
                    {lang === 'BM' ? 'Tambah Kategori' : 'Add Category'}
                  </button>
                </form>
              </div>
            )}

            {/* Audit Log Modal */}
            {activeModal === 'audit' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-[18px] font-bold text-on-surface">
                    {copy.more.auditTitle}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-surface-container"
                  >
                    <span className="material-symbols-outlined">close</span>
                  </button>
                </div>

                <div className="divide-y divide-outline-variant/30 max-h-80 overflow-y-auto pr-1">
                  {auditLogs.map((log) => (
                    <div key={log.id} className="py-3 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold text-on-surface">{log.action}</p>
                        <p className="text-[12px] text-on-surface-variant mt-0.5">{log.detail}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-[11px] font-semibold text-primary">{log.actorName}</p>
                        <p className="text-[11px] text-on-surface-variant tabular-nums">
                          {log.timestamp}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Sign Out Confirm Modal */}
            {activeModal === 'signout' && (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-error-container text-error flex items-center justify-center">
                    <span className="material-symbols-outlined">logout</span>
                  </div>
                  <div>
                    <h3 className="font-display text-[18px] font-bold text-on-surface">
                      {copy.more.signOutTitle}
                    </h3>
                    <p className="text-[13px] text-on-surface-variant">
                      {lang === 'BM'
                        ? 'Data tempatan anda kekal selamat pada peranti ini.'
                        : 'Your local household ledger stays saved on this device.'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    className="h-10 px-4 rounded-xl bg-surface-container text-on-surface text-[13px] font-semibold"
                  >
                    {lang === 'BM' ? 'Batal' : 'Cancel'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveModal(null);
                      onSignOut();
                    }}
                    className="h-10 px-4 rounded-xl bg-error text-on-error text-[13px] font-semibold"
                  >
                    {copy.more.signOutTitle}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
};
