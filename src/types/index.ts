export type TimeRange = 'day' | 'week' | 'month' | 'year';

export type AssetType = 'cash' | 'fx' | 'gold' | 'investment';
export type CurrencyCode = 'TRY' | 'USD' | 'EUR' | 'XAU';

export interface TimeBlock {
  id: string;
  title: string;
  category: string;
  startTime: string; // ISO string
  endTime: string;   // ISO string
  actualMinutes: number;
  isCompleted: boolean;
}

export interface Habit {
  id: string;
  name: string;
  color: string;
  targetPerWeek: number;
  completedDates: string[]; // 'YYYY-MM-DD'
}

export interface DailyCheckin {
  date: string; // 'YYYY-MM-DD'
  energyScore: 1 | 2 | 3 | 4 | 5;
  note?: string;
}

export interface Asset {
  id: string;
  name: string;
  assetType: AssetType;
  currency: CurrencyCode;
  amount: number;
}

export interface Transaction {
  id: string;
  type: 'income' | 'expense';
  category: string;
  amount: number;
  description?: string;
  txDate: string; // 'YYYY-MM-DD'
  accountId?: string;
}

export interface RecurringRule {
  id: string;
  title: string;
  type: 'income' | 'expense';
  category: string;
  amount: number;
  dayOfMonth: number;
  isActive: boolean;
}

export interface SavingsGoal {
  id: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  deadline?: string;
}

export interface SmartAlert {
  id: string;
  severity: 'info' | 'warning' | 'critical';
  module: 'finance' | 'planner' | 'habits';
  title: string;
  message: string;
}