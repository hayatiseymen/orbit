import { describe, expect, it } from 'vitest';
import {
  calculateFinanceSummary,
  calculateHabitStreak,
  calculateNetWorthTRY,
  formatCategoryLabel,
  getLocalDateStr,
} from '@/lib/alerts';
import { Asset, RecurringRule, Transaction } from '@/types';

describe('Orbit Finans & Tarih Motoru', () => {
  const today = getLocalDateStr(new Date());

  const sampleRecurring: RecurringRule[] = [
    {
      id: 'r1',
      title: 'Maaş / Burs',
      type: 'income',
      category: 'Gelir',
      amount: 30000,
      dayOfMonth: 1,
      isActive: true,
    },
    {
      id: 'r2',
      title: 'Kira',
      type: 'expense',
      category: 'Kira',
      amount: 12000,
      dayOfMonth: 5,
      isActive: true,
    },
    {
      id: 'r3',
      title: 'Spotify',
      type: 'expense',
      category: 'Abonelik',
      amount: 100,
      dayOfMonth: 15,
      isActive: true,
    },
  ];

  const sampleTransactions: Transaction[] = [
    {
      id: 't1',
      type: 'income',
      category: 'Freelance',
      amount: 15000,
      description: 'Tek seferlik proje',
      txDate: today,
    },
    {
      id: 't2',
      type: 'expense',
      category: 'Kira',
      amount: 12000,
      description: 'Kira ödemesi (çifte sayılmamalı)',
      txDate: today,
    },
    {
      id: 't3',
      type: 'expense',
      category: 'Yemek',
      amount: 4000,
      description: 'Market & yemek',
      txDate: today,
    },
  ];

  it('tek seferlik geliri projeksiyondan hariç tutar ve sabit gideri çifte saymaz', () => {
    const summary = calculateFinanceSummary({
      transactions: sampleTransactions,
      recurringRules: sampleRecurring,
      timeRange: 'month',
    });

    // 30.000 (düzenli gelir) - 12.100 (sabit gider) - 4.000 (değişken harcama) = 13.900
    expect(summary.recurringIncome).toBe(30000);
    expect(summary.recurringExpense).toBe(12100);
    expect(summary.variableMonthlyExpense).toBe(4000);
    expect(summary.realisticMonthlySavings).toBe(13900);
  });

  it('Bugün ve Yıl filtresi değiştiğinde aylık serbest bütçe sabit kalır', () => {
    const daySummary = calculateFinanceSummary({
      transactions: sampleTransactions,
      recurringRules: sampleRecurring,
      timeRange: 'day',
    });
    const yearSummary = calculateFinanceSummary({
      transactions: sampleTransactions,
      recurringRules: sampleRecurring,
      timeRange: 'year',
    });

    expect(daySummary.realisticMonthlySavings).toBe(yearSummary.realisticMonthlySavings);
  });

  it('farklı para birimlerini canlı kurla TL net varlığa çevirir', () => {
    const assets: Asset[] = [
      { id: 'a1', name: 'Banka', assetType: 'cash', currency: 'TRY', amount: 10000 },
      { id: 'a2', name: 'Dolar', assetType: 'fx', currency: 'USD', amount: 100 },
      { id: 'a3', name: 'Altın', assetType: 'gold', currency: 'XAU', amount: 2 },
    ];

    const total = calculateNetWorthTRY(assets, {
      TRY: 1,
      USD: 35,
      EUR: 38,
      XAU: 3000,
    });

    // 10.000 + 3.500 + 6.000 = 19.500
    expect(total).toBe(19500);
  });

  it('yerel tarihi UTC kayması olmadan YYYY-AA-GG formatında üretir', () => {
    const date = new Date(2026, 11, 18, 0, 15, 0); // 18 Aralık 2026 00:15 yerel saat
    expect(getLocalDateStr(date)).toBe('2026-12-18');
  });

  it('kategori etiketlerindeki Türkçe karakterleri doğru biçimlendirir', () => {
    expect(formatCategoryLabel('yazilim')).toBe('Yazılım');
    expect(formatCategoryLabel('saglik')).toBe('Sağlık');
    expect(formatCategoryLabel('kisisel')).toBe('Kişisel');
  });

  it('alışkanlık serisini (streak) doğru hesaplar', () => {
    const d0 = getLocalDateStr(new Date());
    const d1Date = new Date();
    d1Date.setDate(d1Date.getDate() - 1);
    const d1 = getLocalDateStr(d1Date);

    expect(calculateHabitStreak([d1, d0])).toBe(2);
    expect(calculateHabitStreak([])).toBe(0);
  });
});