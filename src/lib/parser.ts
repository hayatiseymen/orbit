import { TimeBlock, Transaction } from '@/types';
import { getLocalDateStr } from '@/lib/alerts';
import { parseLocalizedNumber } from '@/lib/parse-amount';

export type ParsedCommand =
  | {
      kind: 'transaction';
      payload: Omit<Transaction, 'id'>;
      preview: string;
    }
  | {
      kind: 'timeBlock';
      payload: Omit<TimeBlock, 'id'>;
      preview: string;
    };

function capitalize(str: string) {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export function parseQuickInput(raw: string): ParsedCommand | null {
  const input = raw.trim();
  if (!input) return null;

  const today = new Date();
  const todayStr = getLocalDateStr(today);

  // 1. Finans komutu: "+5000 freelance #gelir" veya "-1.250 kira #barınma"
  const financeMatch = input.match(/^([+-])\s*(\d+(?:[.,]\d+)*)\s*(.*)$/);
  if (financeMatch) {
    const sign = financeMatch[1];
    const amount = parseLocalizedNumber(financeMatch[2]);
    if (!amount || Number.isNaN(amount) || amount <= 0) return null;

    let rest = financeMatch[3].trim();
    const tagMatch = rest.match(/#([\p{L}\d_-]+)/u);
    const category = tagMatch
      ? capitalize(tagMatch[1])
      : sign === '+'
      ? 'Gelir'
      : 'Genel';

    if (tagMatch) {
      rest = rest.replace(tagMatch[0], '').trim();
    }

    const description = rest || category;
    const type = sign === '+' ? 'income' : 'expense';

    return {
      kind: 'transaction',
      payload: {
        type,
        category,
        amount,
        description,
        txDate: todayStr,
      },
      preview: `${type === 'income' ? 'Gelir' : 'Gider'}: ${sign}₺${amount.toLocaleString('tr-TR')} • ${description} (${category})`,
    };
  }

  // 2. Zaman Bloğu komutu: "Yarın 15:00 algoritma çalış 2s #ders"
  let text = input;
  const targetDate = new Date(today);
  let dayLabel = 'Bugün';

  if (/\byar[ıi]n\b/i.test(text)) {
    targetDate.setDate(targetDate.getDate() + 1);
    text = text.replace(/\byar[ıi]n\b/i, '').trim();
    dayLabel = 'Yarın';
  } else if (/\bbug[üu]n\b/i.test(text)) {
    text = text.replace(/\bbug[üu]n\b/i, '').trim();
  }

  // Kategori (#etiket)
  const tagMatch = text.match(/#([\p{L}\d_-]+)/u);
  const category = tagMatch ? tagMatch[1].toLowerCase() : 'genel';
  if (tagMatch) {
    text = text.replace(tagMatch[0], '').trim();
  }

  // Saat (15:00 veya 15.30)
  let startHour = targetDate.getHours() + 1;
  let startMin = 0;
  const timeMatch = text.match(/\b(\d{1,2})[:.](\d{2})\b/);
  if (timeMatch) {
    startHour = Math.min(23, Math.max(0, Number(timeMatch[1])));
    startMin = Math.min(59, Math.max(0, Number(timeMatch[2])));
    text = text.replace(timeMatch[0], '').trim();
  } else if (startHour >= 24) {
    startHour = 23;
  }

  // Süre (2s, 1.5s, 45dk)
  let durationMinutes = 60;
  const hourDurMatch = text.match(/\b(\d+(?:[.,]\d+)?)\s*(?:s|sa|saat)\b/i);
  const minDurMatch = text.match(/\b(\d+)\s*(?:dk|dakika)\b/i);

  if (hourDurMatch) {
    durationMinutes = Math.max(15, Math.round(Number(hourDurMatch[1].replace(',', '.')) * 60));
    text = text.replace(hourDurMatch[0], '').trim();
  } else if (minDurMatch) {
    durationMinutes = Math.max(10, Number(minDurMatch[1]));
    text = text.replace(minDurMatch[0], '').trim();
  }

  const title = text.replace(/\s+/g, ' ').trim();
  if (!title) return null;

  const start = new Date(targetDate);
  start.setHours(startHour, startMin, 0, 0);
  const end = new Date(start.getTime() + durationMinutes * 60000);

  const fmt = (d: Date) =>
    d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });

  return {
    kind: 'timeBlock',
    payload: {
      title,
      category,
      startTime: start.toISOString(),
      endTime: end.toISOString(),
      actualMinutes: 0,
      isCompleted: false,
    },
    preview: `Zaman Bloğu (${dayLabel} ${fmt(start)}–${fmt(end)}): ${title} [#${category}]`,
  };
}