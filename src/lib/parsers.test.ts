import { describe, expect, it } from 'vitest';
import { parseLocalizedNumber } from './parse-amount';
import { normalizeDate, parseBankStatementCSV } from './csv-import';
import { parseQuickInput } from './parser';

describe('parseLocalizedNumber', () => {
  it('Türkçe binlik nokta ve ondalık virgülü doğru ayrıştırır', () => {
    expect(parseLocalizedNumber('-1.250')).toBe(-1250);
    expect(parseLocalizedNumber('-12.000')).toBe(-12000);
    expect(parseLocalizedNumber('1.250.000')).toBe(1250000);
    expect(parseLocalizedNumber('-1.250,50')).toBe(-1250.5);
    expect(parseLocalizedNumber('+3000,00')).toBe(3000);
    expect(parseLocalizedNumber('₺1.250,75 TL')).toBe(1250.75);
  });

  it('ondalık nokta ve uluslararası formatları doğru ayrıştırır', () => {
    expect(parseLocalizedNumber('-99.99')).toBe(-99.99);
    expect(parseLocalizedNumber('1,250.50')).toBe(1250.5);
    expect(parseLocalizedNumber('0.125')).toBe(0.125);
  });
});

describe('parseQuickInput', () => {
  it('-1.250 kira komutunu 1250 TL gider olarak ayrıştırır', () => {
    const res = parseQuickInput('-1.250 kira');
    expect(res?.kind).toBe('transaction');
    if (res?.kind === 'transaction') {
      expect(res.payload.type).toBe('expense');
      expect(res.payload.amount).toBe(1250);
      expect(res.payload.description).toBe('kira');
    }
  });

  it('+12.500,50 freelance #gelir komutunu doğru ayrıştırır', () => {
    const res = parseQuickInput('+12.500,50 freelance #gelir');
    expect(res?.kind).toBe('transaction');
    if (res?.kind === 'transaction') {
      expect(res.payload.type).toBe('income');
      expect(res.payload.amount).toBe(12500.5);
      expect(res.payload.category).toBe('Gelir');
    }
  });
});

describe('parseBankStatementCSV & normalizeDate', () => {
  it('tek haneli gün ve ayları YYYY-MM-DD formatına çevirir', () => {
    expect(normalizeDate('1.12.2026')).toBe('2026-12-01');
    expect(normalizeDate('5/3/2026')).toBe('2026-03-05');
    expect(normalizeDate('2026-1-9')).toBe('2026-01-09');
    expect(normalizeDate('32.13.2026')).toBeNull();
    expect(normalizeDate('gecersiz')).toBeNull();
  });

  it('CSV içindeki -12.000 tutarını ve 1.12.2026 tarihini doğru okur, geçersiz tarihi atlar', () => {
    const csv = [
      'Tarih;Aciklama;Tutar',
      '1.12.2026;Kira Odemesi;-12.000',
      '15.12.2026;Migros Market;-640,50',
      'bozuk-tarih;Hatali Satir;-100',
    ].join('\n');

    const rows = parseBankStatementCSV(csv);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      txDate: '2026-12-01',
      amount: 12000,
      type: 'expense',
      category: 'Barınma',
    });
    expect(rows[1]).toMatchObject({
      txDate: '2026-12-15',
      amount: 640.5,
      type: 'expense',
      category: 'Yemek',
    });
  });
});