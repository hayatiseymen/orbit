import { Transaction } from '@/types';
import { parseLocalizedNumber } from '@/lib/parse-amount';

function guessCategory(description: string, isIncome: boolean): string {
  const lower = description.toLocaleLowerCase('tr-TR');

  if (isIncome) {
    if (lower.includes('burs') || lower.includes('kyk')) return 'Burs';
    if (lower.includes('maaş') || lower.includes('maas')) return 'Maaş';
    if (lower.includes('freelance') || lower.includes('proje')) return 'Freelance';
    return 'Gelir';
  }

  if (
    lower.includes('migros') ||
    lower.includes('bim') ||
    lower.includes('a101') ||
    lower.includes('şok') ||
    lower.includes('getir') ||
    lower.includes('yemek') ||
    lower.includes('kahve') ||
    lower.includes('starbucks') ||
    lower.includes('market')
  ) {
    return 'Yemek';
  }
  if (
    lower.includes('spotify') ||
    lower.includes('netflix') ||
    lower.includes('youtube') ||
    lower.includes('icloud') ||
    lower.includes('internet') ||
    lower.includes('turkcell') ||
    lower.includes('türk telekom') ||
    lower.includes('vodafone')
  ) {
    return 'Abonelik';
  }
  if (
    lower.includes('taksi') ||
    lower.includes('uber') ||
    lower.includes('otobüs') ||
    lower.includes('bilet') ||
    lower.includes('metro') ||
    lower.includes('ulaşım')
  ) {
    return 'Ulaşım';
  }
  if (lower.includes('kira') || lower.includes('yurt') || lower.includes('aidat')) {
    return 'Barınma';
  }
  if (
    lower.includes('steam') ||
    lower.includes('sinema') ||
    lower.includes('oyun') ||
    lower.includes('epic')
  ) {
    return 'Eğlence';
  }

  return 'Genel';
}

function buildValidDateStr(year: number, month: number, day: number): string | null {
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const check = new Date(year, month - 1, day);
  if (
    check.getFullYear() !== year ||
    check.getMonth() !== month - 1 ||
    check.getDate() !== day
  ) {
    return null;
  }
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function normalizeDate(raw: string): string | null {
  const trimmed = raw.trim().replace(/"/g, '');

  // D.M.YYYY, DD.MM.YYYY, D/M/YYYY veya DD-MM-YYYY -> YYYY-MM-DD
  const trMatch = trimmed.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
  if (trMatch) {
    return buildValidDateStr(Number(trMatch[3]), Number(trMatch[2]), Number(trMatch[1]));
  }

  // YYYY-M-D veya YYYY-MM-DD
  const isoMatch = trimmed.match(/^(\d{4})[./-](\d{1,2})[./-](\d{1,2})$/);
  if (isoMatch) {
    return buildValidDateStr(Number(isoMatch[1]), Number(isoMatch[2]), Number(isoMatch[3]));
  }

  return null;
}

export function parseBankStatementCSV(csvText: string): Omit<Transaction, 'id'>[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return [];

  const delimiter = lines[0].includes(';') ? ';' : ',';
  const results: Omit<Transaction, 'id'>[] = [];

  for (let i = 0; i < lines.length; i++) {
    const cols = lines[i].split(delimiter).map((c) => c.trim().replace(/^"|"$/g, ''));
    if (cols.length < 3) continue;

    // Başlık satırını atla
    if (i === 0 && /tarih|date|açıklama|tutar/i.test(lines[i])) continue;

    const txDate = normalizeDate(cols[0]);
    if (!txDate) continue;

    const description = cols[1] || 'Banka İşlemi';
    const rawAmount = parseLocalizedNumber(cols[2]);
    const customCategory = cols[3];

    if (!rawAmount || Number.isNaN(rawAmount)) continue;

    const isIncome = rawAmount > 0;
    results.push({
      type: isIncome ? 'income' : 'expense',
      category: customCategory || guessCategory(description, isIncome),
      amount: Math.abs(rawAmount),
      description,
      txDate,
    });
  }

  return results;
}

export function downloadSampleBankCSV() {
  const today = new Date();
  const fmt = (offset: number) => {
    const d = new Date(today);
    d.setDate(d.getDate() + offset);
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    return `${dd}.${mm}.${yyyy}`;
  };

  const sample = [
    'Tarih;Aciklama;Tutar',
    `${fmt(-5)};KYK Burs Odemesi;+3000,00`,
    `${fmt(-4)};Migros Market Alisverisi;-640,50`,
    `${fmt(-3)};Spotify Premium Abonelik;-99,99`,
    `${fmt(-2)};Steam Oyun Alimi;-420,00`,
    `${fmt(-1)};Kahve & Tatli;-195,00`,
  ].join('\r\n');

  const blob = new Blob([sample], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'ornek-banka-ekstresi.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}