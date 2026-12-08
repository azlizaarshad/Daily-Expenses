export type AppTab = 'home' | 'transactions' | 'add' | 'more' | 'reports';

export type Language = 'EN' | 'BM';

export type ThemeMode = 'light' | 'dark';

export type MemberRole = 'Admin' | 'Parent' | 'Member' | 'Teen';

export type PaymentMethod =
  | 'DuitNow QR'
  | "Touch 'n Go eWallet"
  | 'GrabPay'
  | 'Cash'
  | 'Debit Card'
  | 'Bank transfer';

export interface FamilyMember {
  id: string;
  name: string;
  email: string;
  role: MemberRole;
  avatarColor: 'primary' | 'secondary' | 'tertiary' | 'surface';
  active: boolean;
}

export interface CategoryItem {
  id: string;
  name: string;
  nameBm: string;
  icon: string;
  tone: 'primary' | 'secondary' | 'tertiary' | 'surface';
  chartColor: string;
  isCustom?: boolean;
}

export interface Expense {
  id: string;
  merchant: string;
  note: string;
  amount: number;
  categoryId: string;
  paymentMethod: PaymentMethod;
  date: string; // YYYY-MM-DD
  memberId: string;
  createdAt: string;
}

export interface BudgetSettings {
  monthlyLimit: number;
  watchThreshold: number; // e.g., 70
  almostFullThreshold: number; // e.g., 90
  alertsEnabled: boolean;
}

export interface AuditLogEntry {
  id: string;
  action: string;
  detail: string;
  actorName: string;
  timestamp: string;
  type: 'expense' | 'budget' | 'family' | 'system' | 'export';
}

export interface AppState {
  householdName: string;
  activeMemberId: string;
  language: Language;
  theme: ThemeMode;
  budget: BudgetSettings;
  members: FamilyMember[];
  categories: CategoryItem[];
  expenses: Expense[];
  auditLogs: AuditLogEntry[];
  signedOut: boolean;
}
