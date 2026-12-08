import React, { useState, useRef, useEffect } from 'react';
import { AppTab, FamilyMember, Language } from '../types';
import { t } from '../data/i18n';

interface TopAppBarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  householdName: string;
  activeMember: FamilyMember;
  members: FamilyMember[];
  onSwitchMember: (memberId: string) => void;
  lang: Language;
}

export const TopAppBar: React.FC<TopAppBarProps> = ({
  activeTab,
  onSelectTab,
  householdName,
  activeMember,
  members,
  onSwitchMember,
  lang,
}) => {
  const copy = t(lang);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const navItems: { id: AppTab; label: string; icon: string }[] = [
    { id: 'home', label: copy.nav.home, icon: 'home' },
    { id: 'transactions', label: copy.nav.transactions, icon: 'receipt_long' },
    { id: 'add', label: copy.nav.add, icon: 'add_circle' },
    { id: 'more', label: copy.nav.more, icon: 'more_horiz' },
  ];

  const isNavActive = (id: AppTab) => {
    if (id === 'more' && activeTab === 'reports') return true;
    return activeTab === id;
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-surface/85 backdrop-blur-md shadow-sm border-b border-outline-variant/25">
      <div className="max-w-5xl mx-auto flex justify-between items-center w-full px-4 h-16 gap-4">
        {/* Brand */}
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className="flex items-center gap-3 text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-xl shrink-0"
        >
          <div className="w-10 h-10 rounded-xl bg-primary-fixed/65 flex items-center justify-center text-primary transition-transform group-hover:scale-105">
            <span className="material-symbols-outlined">family_restroom</span>
          </div>
          <div className="flex flex-col">
            <span className="font-display text-[20px] leading-tight font-bold text-primary tracking-tight whitespace-nowrap">
              DuitKeluarga
            </span>
            <span className="text-[12px] leading-4 font-medium text-on-surface-variant whitespace-nowrap">
              {householdName}
            </span>
          </div>
        </button>

        {/* Desktop Navigation Cluster */}
        <nav aria-label="Main navigation" className="hidden md:flex items-center gap-1">
          {navItems.map((item) => {
            const active = isNavActive(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[14px] font-semibold whitespace-nowrap shrink-0 active:scale-[0.98] transition-all duration-200 ${
                  active
                    ? 'bg-primary-container text-on-primary-container shadow-sm'
                    : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                }`}
              >
                <span
                  className={`material-symbols-outlined text-[20px] ${
                    active ? 'material-symbols-filled' : ''
                  }`}
                >
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Trailing Member / Role Switcher */}
        <div className="relative shrink-0" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary-container/10 border border-primary-container/25 text-primary text-[12px] font-semibold hover:bg-primary-container/15 active:scale-[0.98] transition-all whitespace-nowrap"
            title={lang === 'BM' ? 'Tukar profil ahli' : 'Switch active family profile'}
          >
            <span className="material-symbols-outlined text-[15px]">verified_user</span>
            <span>{activeMember.role}</span>
            <span className="material-symbols-outlined text-[15px] opacity-75">expand_more</span>
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-60 rounded-2xl glass-card-elevated p-2 z-50 border border-outline-variant/40">
              <div className="px-3 py-2 border-b border-outline-variant/30 mb-1">
                <p className="text-[11px] font-semibold text-on-surface-variant">
                  {lang === 'BM' ? 'Profil Aktif' : 'Active Profile'}
                </p>
                <p className="text-[13px] font-semibold text-on-surface truncate">
                  {activeMember.name} ({activeMember.role})
                </p>
              </div>
              <div className="space-y-0.5">
                {members.map((m) => {
                  const selected = m.id === activeMember.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        onSwitchMember(m.id);
                        setMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left text-[13px] transition-colors ${
                        selected
                          ? 'bg-primary-fixed/60 text-on-primary-fixed font-semibold'
                          : 'text-on-surface hover:bg-surface-container'
                      }`}
                    >
                      <span className="truncate">{m.name}</span>
                      <span className="text-[11px] text-on-surface-variant shrink-0 ml-2">
                        {m.role}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

interface BottomNavBarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  lang: Language;
}

export const BottomNavBar: React.FC<BottomNavBarProps> = ({ activeTab, onSelectTab, lang }) => {
  const copy = t(lang);
  const items: { id: AppTab; label: string; icon: string }[] = [
    { id: 'home', label: copy.nav.home, icon: 'home' },
    { id: 'transactions', label: copy.nav.transactions, icon: 'receipt_long' },
    { id: 'add', label: copy.nav.add, icon: 'add_circle' },
    { id: 'more', label: copy.nav.more, icon: 'more_horiz' },
  ];

  const isNavActive = (id: AppTab) => {
    if (id === 'more' && activeTab === 'reports') return true;
    return activeTab === id;
  };

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 left-0 w-full z-50 flex justify-around items-center h-16 px-2 bg-surface/92 backdrop-blur-lg shadow-[0_-2px_16px_rgba(0,0,0,0.06)] border-t border-outline-variant/25"
    >
      {items.map((item) => {
        const active = isNavActive(item.id);
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectTab(item.id)}
            aria-current={active ? 'page' : undefined}
            className={`flex flex-col items-center justify-center rounded-full px-3 py-1.5 min-w-[56px] active:scale-[0.96] transition-all duration-200 ${
              active
                ? 'bg-primary-container text-on-primary-container'
                : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
            }`}
          >
            <span
              className={`material-symbols-outlined ${
                item.id === 'add' && !active ? 'text-[24px] text-primary' : 'text-[22px]'
              } ${active ? 'material-symbols-filled' : ''}`}
            >
              {item.icon}
            </span>
            <span className="text-[11px] leading-[14px] font-semibold mt-0.5 whitespace-nowrap">
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
};
