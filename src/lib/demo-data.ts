import {
  Asset,
  DailyCheckin,
  Habit,
  RecurringRule,
  SavingsGoal,
  TimeBlock,
  Transaction,
} from '@/types';
import { getLocalDateStr } from '@/lib/alerts';

const today = new Date();
const isoDay = (offsetDays = 0) => {
  const d = new Date(today);
  d.setDate(d.getDate() + offsetDays);
  return getLocalDateStr(d);
};

const todayAt = (hour: number, minute = 0) => {
  const d = new Date(today);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
};

export const DEMO_RATES: Record<'TRY' | 'USD' | 'EUR' | 'XAU', number> = {
  TRY: 1,
  USD: 35.2,
  EUR: 37.1,
  XAU: 3050, // Gram altın (TL)
};

export const DEMO_TIME_BLOCKS: TimeBlock[] = [
  {
    id: 'tb-1',
    title: 'Orbit Frontend Mimarisi',
    category: 'yazilim',
    startTime: todayAt(9, 30),
    endTime: todayAt(11, 30),
    actualMinutes: 110,
    isCompleted: true,
  },
  {
    id: 'tb-2',
    title: 'Algoritma & Veri Yapıları Tekrarı',
    category: 'ders',
    startTime: todayAt(13, 30),
    endTime: todayAt(15, 0),
    actualMinutes: 45,
    isCompleted: false,
  },
  {
    id: 'tb-3',
    title: 'Spor / Esneme Rutini',
    category: 'saglik',
    startTime: todayAt(18, 0),
    endTime: todayAt(19, 0),
    actualMinutes: 0,
    isCompleted: false,
  },
  {
    id: 'tb-4',
    title: 'Kitap Okuma (30 dk)',
    category: 'kisisel',
    startTime: todayAt(22, 0),
    endTime: todayAt(22, 30),
    actualMinutes: 0,
    isCompleted: false,
  },
];

export const DEMO_HABITS: Habit[] = [
  {
    id: 'hb-1',
    name: 'Her Gün Kod Yaz',
    color: '#10b981',
    targetPerWeek: 7,
    completedDates: [isoDay(-6), isoDay(-5), isoDay(-4), isoDay(-3), isoDay(-2), isoDay(-1), isoDay(0)],
  },
  {
    id: 'hb-2',
    name: '2.5 Litre Su',
    color: '#3b82f6',
    targetPerWeek: 7,
    completedDates: [isoDay(-5), isoDay(-4), isoDay(-2), isoDay(-1)],
  },
  {
    id: 'hb-3',
    name: '20 Sayfa Okuma',
    color: '#8b5cf6',
    targetPerWeek: 5,
    completedDates: [isoDay(-6), isoDay(-3), isoDay(-1), isoDay(0)],
  },
];

export const DEMO_CHECKINS: DailyCheckin[] = [
  { date: isoDay(-2), energyScore: 4, note: 'Odak iyiydi, akşam yürüyüşü iyi geldi.' },
  { date: isoDay(-1), energyScore: 3, note: 'Biraz geç uyudum.' },
  { date: isoDay(0), energyScore: 5, note: 'Yeni projeye başladım, tempo yüksek.' },
];

export const DEMO_ASSETS: Asset[] = [
  { id: 'as-1', name: 'Vadesiz Banka Hesabı', assetType: 'cash', currency: 'TRY', amount: 18500 },
  { id: 'as-2', name: 'Dolar Birikimi', assetType: 'fx', currency: 'USD', amount: 450 },
  { id: 'as-3', name: 'Gram Altın', assetType: 'gold', currency: 'XAU', amount: 6.5 },
  { id: 'as-4', name: 'Teknoloji Fonu', assetType: 'investment', currency: 'TRY', amount: 14200 },
];

export const DEMO_TRANSACTIONS: Transaction[] = [
  { id: 'tx-1', type: 'income', category: 'Maaş / Burs', amount: 22000, description: 'Aylık gelir', txDate: isoDay(-10) },
  { id: 'tx-2', type: 'income', category: 'Freelance', amount: 6500, description: 'Landing page işi', txDate: isoDay(-4) },
  { id: 'tx-3', type: 'expense', category: 'Yemek', amount: 3400, description: 'Market & dışarıda yemek', txDate: isoDay(-6) },
  { id: 'tx-4', type: 'expense', category: 'Ulaşım', amount: 1150, description: 'Aylık ulaşım kartı', txDate: isoDay(-8) },
  { id: 'tx-5', type: 'expense', category: 'Abonelik', amount: 680, description: 'Spotify, bulut, internet', txDate: isoDay(-3) },
  { id: 'tx-6', type: 'expense', category: 'Eğlence', amount: 1450, description: 'Oyun & sinema', txDate: isoDay(-1) },
];

export const DEMO_RECURRING: RecurringRule[] = [
  { id: 'rc-1', title: 'Aylık Düzenli Gelir', type: 'income', category: 'Maaş / Burs', amount: 22000, dayOfMonth: 5, isActive: true },
  { id: 'rc-2', title: 'Kira / Yurt', type: 'expense', category: 'Barınma', amount: 4500, dayOfMonth: 1, isActive: true },
  { id: 'rc-3', title: 'Spotify & Dijital Abonelikler', type: 'expense', category: 'Abonelik', amount: 420, dayOfMonth: 20, isActive: true },
  { id: 'rc-4', title: 'Telefon Faturası', type: 'expense', category: 'Fatura', amount: 380, dayOfMonth: 24, isActive: true },
];

export const DEMO_GOALS: SavingsGoal[] = [
  { id: 'gl-1', title: 'Acil Durum Fonu', targetAmount: 50000, currentAmount: 32500, deadline: '2027-06-01' },
  { id: 'gl-2', title: 'Yeni Ekipman / SSD', targetAmount: 12000, currentAmount: 7800, deadline: '2027-03-01' },
];