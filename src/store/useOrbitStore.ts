'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  Asset,
  CurrencyCode,
  DailyCheckin,
  Habit,
  RecurringRule,
  SavingsGoal,
  TimeBlock,
  TimeRange,
  Transaction,
} from '@/types';
import {
  DEMO_ASSETS,
  DEMO_CHECKINS,
  DEMO_GOALS,
  DEMO_HABITS,
  DEMO_RATES,
  DEMO_RECURRING,
  DEMO_TIME_BLOCKS,
  DEMO_TRANSACTIONS,
} from '@/lib/demo-data';
import { OrbitBackupPayload } from '@/lib/export';

interface OrbitState {
  isDemoMode: boolean;
  privacyBlur: boolean;
  timeRange: TimeRange;
  rates: Record<CurrencyCode, number>;
  ratesUpdatedAt: string | null;

  timeBlocks: TimeBlock[];
  habits: Habit[];
  checkins: DailyCheckin[];
  assets: Asset[];
  transactions: Transaction[];
  recurringRules: RecurringRule[];
  goals: SavingsGoal[];

  // Arayüz & Kur aksiyonları
  togglePrivacyBlur: () => void;
  setTimeRange: (range: TimeRange) => void;
  updateRate: (currency: CurrencyCode, value: number) => void;
  setLiveRates: (rates: Record<CurrencyCode, number>, updatedAt: string) => void;

  // Planlama & Odak aksiyonları
  toggleBlockComplete: (id: string) => void;
  addTimeBlock: (block: Omit<TimeBlock, 'id'>) => void;
  deleteTimeBlock: (id: string) => void;
  addFocusMinutes: (id: string, minutes: number) => void;

  // Alışkanlık & Enerji aksiyonları
  addHabit: (habit: Omit<Habit, 'id' | 'completedDates'>) => void;
  deleteHabit: (id: string) => void;
  toggleHabitDate: (habitId: string, date: string) => void;
  setDailyEnergy: (date: string, score: 1 | 2 | 3 | 4 | 5, note?: string) => void;

  // Finans & Birikim aksiyonları
  addTransaction: (tx: Omit<Transaction, 'id'>) => void;
  addTransactionsBulk: (txs: Omit<Transaction, 'id'>[]) => void;
  deleteTransaction: (id: string) => void;
  addAsset: (asset: Omit<Asset, 'id'>) => void;
  deleteAsset: (id: string) => void;
  addRecurringRule: (rule: Omit<RecurringRule, 'id'>) => void;
  deleteRecurringRule: (id: string) => void;
  addSavingsGoal: (goal: Omit<SavingsGoal, 'id'>) => void;
  contributeGoal: (id: string, amount: number) => void;
  deleteSavingsGoal: (id: string) => void;

  // Yedekleme & Sıfırlama
  importBackup: (payload: OrbitBackupPayload) => void;
  resetDemoData: () => void;
}

export const useOrbitStore = create<OrbitState>()(
  persist(
    (set) => ({
      isDemoMode: true,
      privacyBlur: false,
      timeRange: 'month',
      rates: DEMO_RATES,
      ratesUpdatedAt: null,

      timeBlocks: DEMO_TIME_BLOCKS,
      habits: DEMO_HABITS,
      checkins: DEMO_CHECKINS,
      assets: DEMO_ASSETS,
      transactions: DEMO_TRANSACTIONS,
      recurringRules: DEMO_RECURRING,
      goals: DEMO_GOALS,

      togglePrivacyBlur: () => set((s) => ({ privacyBlur: !s.privacyBlur })),
      setTimeRange: (timeRange) => set({ timeRange }),
      updateRate: (currency, value) =>
        set((s) => ({
          rates: { ...s.rates, [currency]: value > 0 ? value : s.rates[currency] },
        })),
      setLiveRates: (rates, ratesUpdatedAt) => set({ rates, ratesUpdatedAt }),

      toggleBlockComplete: (id) =>
        set((s) => ({
          timeBlocks: s.timeBlocks.map((b) =>
            b.id === id ? { ...b, isCompleted: !b.isCompleted } : b
          ),
        })),

      addTimeBlock: (block) =>
        set((s) => ({
          timeBlocks: [...s.timeBlocks, { ...block, id: crypto.randomUUID() }],
        })),

      deleteTimeBlock: (id) =>
        set((s) => ({
          timeBlocks: s.timeBlocks.filter((b) => b.id !== id),
        })),

      addFocusMinutes: (id, minutes) =>
        set((s) => ({
          timeBlocks: s.timeBlocks.map((b) =>
            b.id === id ? { ...b, actualMinutes: b.actualMinutes + minutes } : b
          ),
        })),

      addHabit: (habit) =>
        set((s) => ({
          habits: [...s.habits, { ...habit, id: crypto.randomUUID(), completedDates: [] }],
        })),

      deleteHabit: (id) =>
        set((s) => ({
          habits: s.habits.filter((h) => h.id !== id),
        })),

      toggleHabitDate: (habitId, date) =>
        set((s) => ({
          habits: s.habits.map((h) => {
            if (h.id !== habitId) return h;
            const exists = h.completedDates.includes(date);
            return {
              ...h,
              completedDates: exists
                ? h.completedDates.filter((d) => d !== date)
                : [...h.completedDates, date],
            };
          }),
        })),

      setDailyEnergy: (date, energyScore, note) =>
        set((s) => {
          const rest = s.checkins.filter((c) => c.date !== date);
          return { checkins: [...rest, { date, energyScore, note }] };
        }),

      addTransaction: (tx) =>
        set((s) => ({
          transactions: [{ ...tx, id: crypto.randomUUID() }, ...s.transactions],
        })),

      addTransactionsBulk: (txs) =>
        set((s) => ({
          transactions: [
            ...txs.map((tx) => ({ ...tx, id: crypto.randomUUID() })),
            ...s.transactions,
          ],
        })),

      deleteTransaction: (id) =>
        set((s) => ({
          transactions: s.transactions.filter((t) => t.id !== id),
        })),

      addAsset: (asset) =>
        set((s) => ({
          assets: [...s.assets, { ...asset, id: crypto.randomUUID() }],
        })),

      deleteAsset: (id) =>
        set((s) => ({
          assets: s.assets.filter((a) => a.id !== id),
        })),

      addRecurringRule: (rule) =>
        set((s) => ({
          recurringRules: [...s.recurringRules, { ...rule, id: crypto.randomUUID() }],
        })),

      deleteRecurringRule: (id) =>
        set((s) => ({
          recurringRules: s.recurringRules.filter((r) => r.id !== id),
        })),

      addSavingsGoal: (goal) =>
        set((s) => ({
          goals: [...s.goals, { ...goal, id: crypto.randomUUID() }],
        })),

      contributeGoal: (id, amount) =>
        set((s) => ({
          goals: s.goals.map((g) =>
            g.id === id
              ? { ...g, currentAmount: Math.max(0, g.currentAmount + amount) }
              : g
          ),
        })),

      deleteSavingsGoal: (id) =>
        set((s) => ({
          goals: s.goals.filter((g) => g.id !== id),
        })),

      importBackup: (payload) =>
        set({
          rates: payload.rates ?? DEMO_RATES,
          timeBlocks: payload.timeBlocks ?? [],
          habits: payload.habits ?? [],
          checkins: payload.checkins ?? [],
          assets: payload.assets ?? [],
          transactions: payload.transactions ?? [],
          recurringRules: payload.recurringRules ?? [],
          goals: payload.goals ?? [],
        }),

      resetDemoData: () =>
        set({
          rates: DEMO_RATES,
          ratesUpdatedAt: null,
          timeBlocks: DEMO_TIME_BLOCKS,
          habits: DEMO_HABITS,
          checkins: DEMO_CHECKINS,
          assets: DEMO_ASSETS,
          transactions: DEMO_TRANSACTIONS,
          recurringRules: DEMO_RECURRING,
          goals: DEMO_GOALS,
        }),
    }),
    { name: 'orbit-local-store-v1' }
  )
);