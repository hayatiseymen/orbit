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
  const todayStr = new Date().toISOString().split('T')[0];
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

export function parseOrbitBackup(rawText: string): OrbitBackupPayload | null {
  try {
    const parsed = JSON.parse(rawText) as Partial<OrbitBackupPayload>;
    if (
      !Array.isArray(parsed.timeBlocks) ||
      !Array.isArray(parsed.habits) ||
      !Array.isArray(parsed.assets) ||
      !Array.isArray(parsed.transactions)
    ) {
      return null;
    }
    return parsed as OrbitBackupPayload;
  } catch {
    return null;
  }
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

  const todayStr = new Date().toISOString().split('T')[0];
  triggerDownload(
    `orbit-takvim-${todayStr}.ics`,
    lines.join('\r\n'),
    'text/calendar;charset=utf-8'
  );
}