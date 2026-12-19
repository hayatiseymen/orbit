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

export const STORE_VERSION = 2;

export type UndoItem =
  | { kind: 'transaction'; item: Transaction; index: number; label: string }
  | { kind: 'timeBlock'; item: TimeBlock; index: number; label: string }
  | { kind: 'habit'; item: Habit; index: number; label: string };

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

function applyTransactionDelta(
  assets: Asset[],
  tx: Pick<Transaction, 'type' | 'amount' | 'accountId'>,
  multiplier: 1 | -1
): Asset[] {
  if (!tx.accountId) return assets;
  const delta = (tx.type === 'income' ? tx.amount : -tx.amount) * multiplier;
  if (!delta) return assets;

  return assets.map((asset) => {
    if (asset.id !== tx.accountId || asset.currency !== 'TRY') return asset;
    return { ...asset, amount: roundMoney(asset.amount + delta) };
  });
}

function insertAt<T>(list: T[], item: T, index: number): T[] {
  const safeIndex = Math.max(0, Math.min(index, list.length));
  return [...list.slice(0, safeIndex), item, ...list.slice(safeIndex)];
}

export function migrateOrbitState(persistedState: unknown,) {
  const state = (persistedState ?? {}) as Partial<OrbitState>;
  return {
    isDemoMode: state.isDemoMode ?? false,
    privacyBlur: state.privacyBlur ?? false,
    timeRange: state.timeRange ?? 'month',
    rates: { ...DEMO_RATES, ...(state.rates ?? {}) },
    ratesUpdatedAt: state.ratesUpdatedAt ?? null,
    timeBlocks: Array.isArray(state.timeBlocks) ? state.timeBlocks : [],
    habits: Array.isArray(state.habits) ? state.habits : [],
    checkins: Array.isArray(state.checkins) ? state.checkins : [],
    assets: Array.isArray(state.assets) ? state.assets : [],
    transactions: Array.isArray(state.transactions) ? state.transactions : [],
    recurringRules: Array.isArray(state.recurringRules) ? state.recurringRules : [],
    goals: Array.isArray(state.goals) ? state.goals : [],
  };
}

interface OrbitState {
  isDemoMode: boolean;
  privacyBlur: boolean;
  timeRange: TimeRange;
  rates: Record<CurrencyCode, number>;
  ratesUpdatedAt: string | null;
  undoItem: UndoItem | null;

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
  undoLastDelete: () => void;
  clearUndo: () => void;

  // Planlama & Odak aksiyonları
  toggleBlockComplete: (id: string) => void;
  addTimeBlock: (block: Omit<TimeBlock, 'id'>) => void;
  updateTimeBlock: (id: string, updates: Partial<Omit<TimeBlock, 'id'>>) => void;
  deleteTimeBlock: (id: string) => void;
  addFocusMinutes: (id: string, minutes: number) => void;

  // Alışkanlık & Enerji aksiyonları
  addHabit: (habit: Omit<Habit, 'id' | 'completedDates'>) => void;
  updateHabit: (
    id: string,
    updates: Partial<Pick<Habit, 'name' | 'color' | 'targetPerWeek'>>
  ) => void;
  deleteHabit: (id: string) => void;
  toggleHabitDate: (habitId: string, date: string) => void;
  setDailyEnergy: (date: string, score: 1 | 2 | 3 | 4 | 5, note?: string) => void;

  // Finans & Birikim aksiyonları
  addTransaction: (tx: Omit<Transaction, 'id'>) => void;
  addTransactionsBulk: (txs: Omit<Transaction, 'id'>[]) => void;
  updateTransaction: (id: string, updates: Partial<Omit<Transaction, 'id'>>) => void;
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
  clearAllData: () => void;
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
      undoItem: null,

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

      undoLastDelete: () =>
        set((s) => {
          const undo = s.undoItem;
          if (!undo) return s;

          if (undo.kind === 'transaction') {
            return {
              transactions: insertAt(s.transactions, undo.item, undo.index),
              assets: applyTransactionDelta(s.assets, undo.item, 1),
              undoItem: null,
            };
          }

          if (undo.kind === 'timeBlock') {
            return {
              timeBlocks: insertAt(s.timeBlocks, undo.item, undo.index),
              undoItem: null,
            };
          }

          return {
            habits: insertAt(s.habits, undo.item, undo.index),
            undoItem: null,
          };
        }),

      clearUndo: () => set({ undoItem: null }),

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

      updateTimeBlock: (id, updates) =>
        set((s) => ({
          timeBlocks: s.timeBlocks.map((b) => (b.id === id ? { ...b, ...updates, id } : b)),
        })),

      deleteTimeBlock: (id) =>
        set((s) => {
          const index = s.timeBlocks.findIndex((b) => b.id === id);
          if (index === -1) return s;
          const target = s.timeBlocks[index];
          return {
            timeBlocks: s.timeBlocks.filter((b) => b.id !== id),
            undoItem: {
              kind: 'timeBlock',
              item: target,
              index,
              label: `"${target.title}" zaman bloğu silindi`,
            },
          };
        }),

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

      updateHabit: (id, updates) =>
        set((s) => ({
          habits: s.habits.map((h) => (h.id === id ? { ...h, ...updates, id } : h)),
        })),

      deleteHabit: (id) =>
        set((s) => {
          const index = s.habits.findIndex((h) => h.id === id);
          if (index === -1) return s;
          const target = s.habits[index];
          return {
            habits: s.habits.filter((h) => h.id !== id),
            undoItem: {
              kind: 'habit',
              item: target,
              index,
              label: `"${target.name}" alışkanlığı silindi`,
            },
          };
        }),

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
        set((s) => {
          const created: Transaction = { ...tx, id: crypto.randomUUID() };
          return {
            transactions: [created, ...s.transactions],
            assets: applyTransactionDelta(s.assets, created, 1),
          };
        }),

      addTransactionsBulk: (txs) =>
        set((s) => {
          const created = txs.map((tx) => ({ ...tx, id: crypto.randomUUID() }));
          let nextAssets = s.assets;
          for (const tx of created) {
            nextAssets = applyTransactionDelta(nextAssets, tx, 1);
          }
          return {
            transactions: [...created, ...s.transactions],
            assets: nextAssets,
          };
        }),

      updateTransaction: (id, updates) =>
        set((s) => {
          const existing = s.transactions.find((t) => t.id === id);
          if (!existing) return s;
          const updated: Transaction = { ...existing, ...updates, id };
          const revertedAssets = applyTransactionDelta(s.assets, existing, -1);
          const nextAssets = applyTransactionDelta(revertedAssets, updated, 1);

          return {
            transactions: s.transactions.map((t) => (t.id === id ? updated : t)),
            assets: nextAssets,
          };
        }),

      deleteTransaction: (id) =>
        set((s) => {
          const index = s.transactions.findIndex((t) => t.id === id);
          if (index === -1) return s;
          const target = s.transactions[index];
          return {
            transactions: s.transactions.filter((t) => t.id !== id),
            assets: applyTransactionDelta(s.assets, target, -1),
            undoItem: {
              kind: 'transaction',
              item: target,
              index,
              label: `"${target.description || target.category}" işlemi silindi`,
            },
          };
        }),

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
        set((s) => {
          // Arayüz tercihleri (gizlilik maskesi, zaman aralığı) yedekten etkilenmez
          const { privacyBlur: _blur, timeRange: _range, ...data } =
            migrateOrbitState(payload);
          void _blur;
          void _range;
          return {
            ...data,
            isDemoMode: false,
            rates: { ...DEMO_RATES, ...(payload.rates ?? s.rates) },
            undoItem: null,
          };
        }),

      clearAllData: () =>
        set((s) => ({
          isDemoMode: false,
          rates: s.rates,
          ratesUpdatedAt: s.ratesUpdatedAt,
          timeBlocks: [],
          habits: [],
          checkins: [],
          assets: [],
          transactions: [],
          recurringRules: [],
          goals: [],
          undoItem: null,
        })),

      resetDemoData: () =>
        set((s) => ({
          isDemoMode: true,
          rates: s.ratesUpdatedAt ? s.rates : DEMO_RATES,
          ratesUpdatedAt: s.ratesUpdatedAt,
          timeBlocks: DEMO_TIME_BLOCKS,
          habits: DEMO_HABITS,
          checkins: DEMO_CHECKINS,
          assets: DEMO_ASSETS,
          transactions: DEMO_TRANSACTIONS,
          recurringRules: DEMO_RECURRING,
          goals: DEMO_GOALS,
          undoItem: null,
        })),
    }),
    {
      name: 'orbit-local-store-v1',
      version: STORE_VERSION,
      migrate: migrateOrbitState,
      partialize: (state) => ({
     isDemoMode: state.isDemoMode,
     privacyBlur: state.privacyBlur,
     timeRange: state.timeRange,
     rates: state.rates,
     ratesUpdatedAt: state.ratesUpdatedAt,
     timeBlocks: state.timeBlocks,
     habits: state.habits,
     checkins: state.checkins,
     assets: state.assets,
     transactions: state.transactions,
     recurringRules: state.recurringRules,
     goals: state.goals,
   }),
    }
  )
);