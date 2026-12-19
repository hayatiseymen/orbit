import { describe, expect, it, vi } from 'vitest';
import { parseOrbitBackup, validateOrbitBackup, type OrbitBackupPayload } from './export';
import { getLocalDateStr } from './alerts';
import { useOrbitStore } from '@/store/useOrbitStore';

const valid = () => ({
  version: 1,
  exportedAt: '2026-12-18T00:00:00.000Z',
  rates: { TRY: 1, USD: 35, EUR: 37, XAU: 3000 },
  timeBlocks: [
    { id: 't1', title: 'Ders', category: 'okul', startTime: '2026-12-18T09:00:00.000Z', endTime: '2026-12-18T10:00:00.000Z', actualMinutes: 0, isCompleted: false },
  ],
  habits: [{ id: 'h1', name: 'Su', color: '#fff', targetPerWeek: 7, completedDates: ['2026-12-18'] }],
  checkins: [{ date: '2026-12-18', energyScore: 4 }],
  assets: [{ id: 'a1', name: 'Banka', assetType: 'cash', currency: 'TRY', amount: 100 }],
  transactions: [{ id: 'x1', type: 'expense', category: 'Yemek', amount: 50, txDate: '2026-12-18' }],
  recurringRules: [{ id: 'r1', title: 'Kira', type: 'expense', category: 'Barınma', amount: 5000, dayOfMonth: 5, isActive: true }],
  goals: [{ id: 'g1', title: 'Laptop', targetAmount: 1000, currentAmount: 10 }],
});

describe('validateOrbitBackup', () => {
  it('geçerli yedeği kabul eder', () => {
    expect(validateOrbitBackup(JSON.stringify(valid())).ok).toBe(true);
    expect(parseOrbitBackup(JSON.stringify(valid()))).not.toBeNull();
  });

  it('eski yedekte olmayan isteğe bağlı listeleri kabul eder', () => {
    const old: Record<string, unknown> = valid();
    delete old.checkins; delete old.goals; delete old.recurringRules; delete old.rates; delete old.version;
    expect(validateOrbitBackup(JSON.stringify(old)).ok).toBe(true);
  });

  it('JSON olmayan ve nesne olmayan dosyaları reddeder', () => {
    expect(validateOrbitBackup('{bozuk')).toMatchObject({ ok: false, error: 'Dosya geçerli bir JSON değil.' });
    expect(validateOrbitBackup('[1,2]').ok).toBe(false);
    expect(validateOrbitBackup('null').ok).toBe(false);
  });

  it('eksik zorunlu listeyi reddeder', () => {
    const b: Record<string, unknown> = valid();
    delete b.transactions;
    const r = validateOrbitBackup(JSON.stringify(b));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain('transactions');
  });

  it('null kaydı, yazı tutarı, bozuk tarih ve geçersiz türü reddeder', () => {
    type Backup = Record<string, unknown>;
    const row = (b: Backup, key: string) => (b[key] as Record<string, unknown>[])[0];
    const cases: Array<[string, (b: Backup) => void]> = [
      ['null', (b) => (b.transactions = [null])],
      ['yazı tutar', (b) => (row(b, 'transactions').amount = '1000')],
      ['NaN tutar', (b) => (row(b, 'transactions').amount = Number.NaN)],
      ['bozuk tarih', (b) => (row(b, 'transactions').txDate = '18.12.2026')],
      ['geçersiz tür', (b) => (row(b, 'transactions').type = 'transfer')],
      ['geçersiz para birimi', (b) => (row(b, 'assets').currency = 'BTC')],
      ['enerji aralığı', (b) => (row(b, 'checkins').energyScore = 9)],
      ['alışkanlık tarihi', (b) => (row(b, 'habits').completedDates = ['dün'])],
      ['zaman bloğu', (b) => (row(b, 'timeBlocks').startTime = 'x')],
      ['kur', (b) => ((b.rates as Record<string, number>).USD = -1)],
    ];
    for (const [name, mutate] of cases) {
      const b: Backup = valid();
      mutate(b);
      const r = validateOrbitBackup(JSON.stringify(b));
      expect(r.ok, name).toBe(false);
    }
  });

  it('hata mesajı kaçıncı kaydın bozuk olduğunu söyler', () => {
    const b = valid() as unknown as { transactions: unknown[] };
    b.transactions.push({ id: 'x2', type: 'income' });
    const r = validateOrbitBackup(JSON.stringify(b));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain('2. işlem');
  });
});

describe('importBackup arayüz tercihleri', () => {
  it('privacyBlur ve timeRange yedek yüklenince korunur', () => {
    useOrbitStore.setState({ privacyBlur: true, timeRange: 'year' });
    useOrbitStore.getState().importBackup(valid() as unknown as OrbitBackupPayload);
    const s = useOrbitStore.getState();
    expect(s.privacyBlur).toBe(true);
    expect(s.timeRange).toBe('year');
    expect(s.transactions).toHaveLength(1);
    expect(s.isDemoMode).toBe(false);
  });
});

describe('demo verisi yerel tarih kullanır', () => {
  it('gece 01:30 (UTC+3) iken en yeni demo işlemi yerel "bugün" ile uyumlu olur', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-18T22:30:00Z'));
    vi.resetModules();
    const { DEMO_TRANSACTIONS } = await import('./demo-data');
    const { getLocalDateStr: local } = await import('./alerts');
    const today = local(new Date());
    const dates = DEMO_TRANSACTIONS.map((t) => t.txDate);
    // Hiçbir demo işlemi, yerel bugünden 1 günden fazla geride "kaymış" olmamalı:
    // yerel güne göre hesaplanan ofsetler (ör. -1) tam o güne denk gelmeli.
    const expectedYesterday = local(new Date(Date.now() - 24 * 3600 * 1000));
    expect(dates).toContain(expectedYesterday);
    expect(dates.every((d) => d <= today)).toBe(true);
    vi.useRealTimers();
  });

  it('getLocalDateStr yerel günü verir', () => {
    expect(getLocalDateStr(new Date(2026, 11, 19, 1, 30))).toBe('2026-12-19');
  });
});
