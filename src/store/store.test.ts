import { beforeEach, describe, expect, it } from 'vitest';
import { migrateOrbitState, useOrbitStore } from './useOrbitStore';
import { OrbitBackupPayload } from '@/lib/export';

describe('useOrbitStore finans & bakiye motoru', () => {
  beforeEach(() => {
    useOrbitStore.getState().clearAllData();
    useOrbitStore.setState({
      assets: [
        { id: 'try-1', name: 'Vadesiz TL', assetType: 'cash', currency: 'TRY', amount: 10000 },
        { id: 'try-2', name: 'Nakit', assetType: 'cash', currency: 'TRY', amount: 2000 },
        { id: 'usd-1', name: 'Dolar', assetType: 'fx', currency: 'USD', amount: 500 },
      ],
    });
  });

  it('TL hesabına gelir/gider ekleyip silince bakiye doğru güncellenir', () => {
    const store = useOrbitStore.getState();

    store.addTransaction({
      type: 'expense',
      category: 'Yemek',
      amount: 1250,
      description: 'Market',
      txDate: '2026-12-18',
      accountId: 'try-1',
    });
    expect(useOrbitStore.getState().assets.find((a) => a.id === 'try-1')?.amount).toBe(8750);

    const txId = useOrbitStore.getState().transactions[0].id;
    useOrbitStore.getState().deleteTransaction(txId);
    expect(useOrbitStore.getState().assets.find((a) => a.id === 'try-1')?.amount).toBe(10000);

    // Geri alınca işlem ve bakiye tekrar uygulanır
    useOrbitStore.getState().undoLastDelete();
    expect(useOrbitStore.getState().transactions).toHaveLength(1);
    expect(useOrbitStore.getState().assets.find((a) => a.id === 'try-1')?.amount).toBe(8750);
  });

  it('işlem düzenlerken tutar, tür ve hesap değişse de bakiye çift sayılmaz', () => {
    useOrbitStore.getState().addTransaction({
      type: 'expense',
      category: 'Ulaşım',
      amount: 500,
      description: 'Bilet',
      txDate: '2026-12-18',
      accountId: 'try-1',
    });
    const txId = useOrbitStore.getState().transactions[0].id;

    // 500 gider (try-1) -> 800 gelir (try-2) olarak güncelle
    useOrbitStore.getState().updateTransaction(txId, {
      type: 'income',
      amount: 800,
      accountId: 'try-2',
    });

    const assets = useOrbitStore.getState().assets;
    expect(assets.find((a) => a.id === 'try-1')?.amount).toBe(10000);
    expect(assets.find((a) => a.id === 'try-2')?.amount).toBe(2800);
  });

  it('hesapsız veya döviz hesabına bağlı işlemler bakiyeyi değiştirmez', () => {
    useOrbitStore.getState().addTransaction({
      type: 'expense',
      category: 'Genel',
      amount: 300,
      description: 'Eski kayıt',
      txDate: '2026-12-10',
    });
    useOrbitStore.getState().addTransaction({
      type: 'expense',
      category: 'Genel',
      amount: 100,
      description: 'Döviz deneme',
      txDate: '2026-12-10',
      accountId: 'usd-1',
    });

    const assets = useOrbitStore.getState().assets;
    expect(assets.find((a) => a.id === 'try-1')?.amount).toBe(10000);
    expect(assets.find((a) => a.id === 'usd-1')?.amount).toBe(500);
  });

  it('zaman bloğu ve alışkanlık düzenleme + silme + geri alma çalışır', () => {
    useOrbitStore.getState().addHabit({ name: 'Su iç', color: '#22c55e', targetPerWeek: 7 });
    const habitId = useOrbitStore.getState().habits[0].id;

    useOrbitStore.getState().updateHabit(habitId, { name: '3L Su iç', targetPerWeek: 6 });
    expect(useOrbitStore.getState().habits[0].name).toBe('3L Su iç');

    useOrbitStore.getState().deleteHabit(habitId);
    expect(useOrbitStore.getState().habits).toHaveLength(0);

    useOrbitStore.getState().undoLastDelete();
    expect(useOrbitStore.getState().habits).toHaveLength(1);
    expect(useOrbitStore.getState().habits[0].name).toBe('3L Su iç');
  });

  it('eski v1 JSON yedeği ve persisted state sorunsuz migrate edilir', () => {
    const legacyState = migrateOrbitState(
      {
        transactions: [
          {
            id: 'old-1',
            type: 'expense',
            category: 'Yemek',
            amount: 200,
            description: 'Kahve',
            txDate: '2026-12-01',
          },
        ],
      }
    );

    expect(legacyState.transactions).toHaveLength(1);
    expect(legacyState.transactions[0].accountId).toBeUndefined();
    expect(legacyState.rates.USD).toBeGreaterThan(0);

    const oldBackup = {
      exportedAt: '2026-12-17T00:00:00.000Z',
      app: 'Orbit',
      rates: { TRY: 1, USD: 51, EUR: 54, XAU: 6000 },
      timeBlocks: [],
      habits: [],
      checkins: [],
      assets: [{ id: 'a1', name: 'Banka', assetType: 'cash', currency: 'TRY', amount: 5000 }],
      transactions: legacyState.transactions,
      recurringRules: [],
      goals: [],
    } as unknown as OrbitBackupPayload;

    useOrbitStore.getState().importBackup(oldBackup);
    expect(useOrbitStore.getState().assets).toHaveLength(1);
    expect(useOrbitStore.getState().transactions[0].id).toBe('old-1');
  });
});