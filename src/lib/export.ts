import {
  Asset,
  CurrencyCode,
  DailyCheckin,
  Habit,
  RecurringRule,
  SavingsGoal,
  TimeBlock,
  Transaction,
} from '@/types';
import { getLocalDateStr } from '@/lib/alerts';

export interface OrbitBackupPayload {
  version: number;
  exportedAt: string;
  rates: Record<CurrencyCode, number>;
  timeBlocks: TimeBlock[];
  habits: Habit[];
  checkins: DailyCheckin[];
  assets: Asset[];
  transactions: Transaction[];
  recurringRules: RecurringRule[];
  goals: SavingsGoal[];
}

function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportOrbitJSON(data: Omit<OrbitBackupPayload, 'version' | 'exportedAt'>) {
  const todayStr = getLocalDateStr();
  const payload: OrbitBackupPayload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    ...data,
  };
  triggerDownload(
    `orbit-yedek-${todayStr}.json`,
    JSON.stringify(payload, null, 2),
    'application/json;charset=utf-8'
  );
}

export type BackupParseResult =
  | { ok: true; payload: OrbitBackupPayload }
  | { ok: false; error: string };

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === 'string';
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isIso = (v: unknown): v is string => isStr(v) && !Number.isNaN(Date.parse(v));
const isDay = (v: unknown): v is string => isStr(v) && DATE_RE.test(v) && !Number.isNaN(Date.parse(v));
const optStr = (v: unknown) => v === undefined || isStr(v);

const CURRENCIES = ['TRY', 'USD', 'EUR', 'XAU'];
const ASSET_TYPES = ['cash', 'fx', 'gold', 'investment'];

const VALIDATORS: Record<string, [string, (r: Record<string, unknown>) => boolean]> = {
  timeBlocks: ['zaman bloğu', (r) =>
    isStr(r.id) && isStr(r.title) && isStr(r.category) && isIso(r.startTime) &&
    isIso(r.endTime) && isNum(r.actualMinutes) && typeof r.isCompleted === 'boolean'],
  habits: ['alışkanlık', (r) =>
    isStr(r.id) && isStr(r.name) && isStr(r.color) && isNum(r.targetPerWeek) &&
    r.targetPerWeek >= 1 && Array.isArray(r.completedDates) && r.completedDates.every(isDay)],
  checkins: ['enerji kaydı', (r) =>
    isDay(r.date) && isNum(r.energyScore) && r.energyScore >= 1 && r.energyScore <= 5 &&
    optStr(r.note)],
  assets: ['varlık', (r) =>
    isStr(r.id) && isStr(r.name) && isStr(r.assetType) && ASSET_TYPES.includes(r.assetType) &&
    isStr(r.currency) && CURRENCIES.includes(r.currency) && isNum(r.amount)],
  transactions: ['işlem', (r) =>
    isStr(r.id) && (r.type === 'income' || r.type === 'expense') && isStr(r.category) &&
    isNum(r.amount) && isDay(r.txDate) && optStr(r.description) && optStr(r.accountId)],
  recurringRules: ['düzenli ödeme', (r) =>
    isStr(r.id) && isStr(r.title) && (r.type === 'income' || r.type === 'expense') &&
    isStr(r.category) && isNum(r.amount) && isNum(r.dayOfMonth) &&
    typeof r.isActive === 'boolean'],
  goals: ['birikim hedefi', (r) =>
    isStr(r.id) && isStr(r.title) && isNum(r.targetAmount) && isNum(r.currentAmount) &&
    (r.deadline === undefined || isStr(r.deadline))],
};

const REQUIRED = ['timeBlocks', 'habits', 'assets', 'transactions'];

export function validateOrbitBackup(rawText: string): BackupParseResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'Dosya geçerli bir JSON değil.' };
  }
  if (!isObj(parsed)) {
    return { ok: false, error: 'Dosya bir Orbit yedeği gibi görünmüyor.' };
  }

  for (const [key, [label, check]] of Object.entries(VALIDATORS)) {
    const list = parsed[key];
    if (list === undefined) {
      if (REQUIRED.includes(key)) {
        return { ok: false, error: `Yedekte "${key}" listesi eksik.` };
      }
      continue;
    }
    if (!Array.isArray(list)) {
      return { ok: false, error: `Yedekte "${key}" bir liste olmalı.` };
    }
    const badIndex = list.findIndex((item) => !isObj(item) || !check(item));
    if (badIndex !== -1) {
      return {
        ok: false,
        error: `Yedekte ${badIndex + 1}. ${label} kaydı bozuk veya eksik alan içeriyor.`,
      };
    }
  }

  if (parsed.rates !== undefined) {
    const rates = parsed.rates;
    if (!isObj(rates) || !Object.values(rates).every((v) => isNum(v) && v > 0)) {
      return { ok: false, error: 'Yedekteki kur bilgileri geçersiz.' };
    }
  }

  return { ok: true, payload: parsed as unknown as OrbitBackupPayload };
}

export function parseOrbitBackup(rawText: string): OrbitBackupPayload | null {
  const result = validateOrbitBackup(rawText);
  return result.ok ? result.payload : null;
}

function formatICSDate(iso: string): string {
  return new Date(iso).toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
}

export function exportTimeBlocksICS(blocks: TimeBlock[]) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Orbit Personal OS//TR',
    'CALSCALE:GREGORIAN',
  ];

  blocks.forEach((block) => {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${block.id}@orbit.local`,
      `DTSTAMP:${formatICSDate(new Date().toISOString())}`,
      `DTSTART:${formatICSDate(block.startTime)}`,
      `DTEND:${formatICSDate(block.endTime)}`,
      `SUMMARY:${block.title.replace(/[,;]/g, ' ')}`,
      `CATEGORIES:${block.category.toUpperCase()}`,
      `DESCRIPTION:Orbit Planlama (${block.actualMinutes} dk odaklanildi)`,
      'END:VEVENT'
    );
  });

  lines.push('END:VCALENDAR');

  const todayStr = getLocalDateStr();
  triggerDownload(
    `orbit-takvim-${todayStr}.ics`,
    lines.join('\r\n'),
    'text/calendar;charset=utf-8'
  );
}