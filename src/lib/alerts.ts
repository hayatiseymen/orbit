import {
  Asset,
  CurrencyCode,
  Habit,
  RecurringRule,
  SmartAlert,
  TimeBlock,
  TimeRange,
  Transaction,
} from '@/types';

const CATEGORY_LABELS: Record<string, string> = {
  yazilim: 'Yazılım',
  ders: 'Ders',
  saglik: 'Sağlık',
  kisisel: 'Kişisel',
  genel: 'Genel',
};

export function getLocalDateStr(date: Date = new Date()): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function formatCategoryLabel(category: string): string {
  const key = category.toLocaleLowerCase('tr-TR');
  if (CATEGORY_LABELS[key]) return CATEGORY_LABELS[key];
  return category.charAt(0).toLocaleUpperCase('tr-TR') + category.slice(1);
}

export function getTimeRangeLabel(range: TimeRange): string {
  switch (range) {
    case 'day':
      return 'Bugün';
    case 'week':
      return 'Son 7 Gün';
    case 'month':
      return 'Son 30 Gün';
    case 'year':
      return 'Son 1 Yıl';
  }
}

export function filterTransactionsByRange(
  transactions: Transaction[],
  range: TimeRange
): Transaction[] {
  const now = new Date();
  const todayStr = getLocalDateStr(now);
  const todayStart = new Date(`${todayStr}T00:00:00`).getTime();
  const dayMs = 86_400_000;

  return [...transactions]
    .filter((tx) => {
      if (range === 'day') return tx.txDate === todayStr;
      const txTime = new Date(`${tx.txDate}T00:00:00`).getTime();
      const diffDays = Math.floor((todayStart - txTime) / dayMs);
      if (range === 'week') return diffDays >= 0 && diffDays < 7;
      if (range === 'month') return diffDays >= 0 && diffDays < 30;
      return diffDays >= 0 && diffDays < 365;
    })
    .sort((a, b) => b.txDate.localeCompare(a.txDate));
}

export function calculateFinanceSummary(params: {
  transactions: Transaction[];
  recurringRules: RecurringRule[];
  timeRange: TimeRange;
}) {
  const periodTransactions = filterTransactionsByRange(
    params.transactions,
    params.timeRange
  );

  const periodIncome = periodTransactions
    .filter((t) => t.type === 'income')
    .reduce((s, t) => s + t.amount, 0);

  const periodExpense = periodTransactions
    .filter((t) => t.type === 'expense')
    .reduce((s, t) => s + t.amount, 0);

  const periodNet = periodIncome - periodExpense;
  const periodSavingsRate =
    periodIncome > 0 ? Math.round((periodNet / periodIncome) * 100) : 0;

  const recurringIncome = params.recurringRules
    .filter((r) => r.isActive && r.type === 'income')
    .reduce((s, r) => s + r.amount, 0);

  const recurringExpense = params.recurringRules
    .filter((r) => r.isActive && r.type === 'expense')
    .reduce((s, r) => s + r.amount, 0);

  const recurringExpenseCategories = new Set(
    params.recurringRules
      .filter((r) => r.isActive && r.type === 'expense')
      .map((r) => r.category.toLocaleLowerCase('tr-TR'))
  );

  const last30Expenses = filterTransactionsByRange(params.transactions, 'month').filter(
    (t) => t.type === 'expense'
  );

  const variableMonthlyExpense = last30Expenses
    .filter((t) => !recurringExpenseCategories.has(t.category.toLocaleLowerCase('tr-TR')))
    .reduce((s, t) => s + t.amount, 0);

  const realisticMonthlySavings =
    recurringIncome - recurringExpense - variableMonthlyExpense;

  return {
    periodTransactions,
    periodIncome,
    periodExpense,
    periodNet,
    periodSavingsRate,
    recurringIncome,
    recurringExpense,
    variableMonthlyExpense,
    realisticMonthlySavings,
  };
}

export function calculateNetWorthTRY(
  assets: Asset[],
  rates: Record<CurrencyCode, number>
): number {
  return assets.reduce((total, asset) => {
    const rate = rates[asset.currency] ?? 1;
    return total + asset.amount * rate;
  }, 0);
}

export function calculateHabitStreak(completedDates: string[]): number {
  if (completedDates.length === 0) return 0;
  const dateSet = new Set(completedDates);
  const cursor = new Date();
  let streak = 0;

  const todayStr = getLocalDateStr(cursor);
  if (!dateSet.has(todayStr)) {
    cursor.setDate(cursor.getDate() - 1);
  }

  while (true) {
    const key = getLocalDateStr(cursor);
    if (dateSet.has(key)) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

export function getSmartAlerts(params: {
  transactions: Transaction[];
  recurringRules: RecurringRule[];
  habits: Habit[];
  timeBlocks: TimeBlock[];
}): SmartAlert[] {
  const alerts: SmartAlert[] = [];
  const now = new Date();
  const todayStr = getLocalDateStr(now);
  const currentDay = now.getDate();

  // 1. Yaklaşan sabit ödemeler (önümüzdeki 5 gün)
  params.recurringRules
    .filter((r) => r.isActive && r.type === 'expense')
    .forEach((rule) => {
      const diff = rule.dayOfMonth - currentDay;
      if (diff >= 0 && diff <= 5) {
        alerts.push({
          id: `rec-${rule.id}`,
          severity: diff <= 2 ? 'critical' : 'warning',
          module: 'finance',
          title: `Yaklaşan Ödeme: ${rule.title}`,
          message:
            diff === 0
              ? `Bugün ₺${rule.amount.toLocaleString('tr-TR')} ödeme günün.`
              : `${diff} gün içinde ₺${rule.amount.toLocaleString('tr-TR')} çıkışı olacak.`,
        });
      }
    });

  // 2. Aylık bütçe eşiği uyarısı (son 30 gün)
  const monthly = calculateFinanceSummary({
    transactions: params.transactions,
    recurringRules: params.recurringRules,
    timeRange: 'month',
  });

  if (monthly.recurringIncome > 0) {
    const totalMonthlyOutflow = monthly.recurringExpense + monthly.variableMonthlyExpense;
    const ratio = Math.round((totalMonthlyOutflow / monthly.recurringIncome) * 100);
    if (ratio > 70) {
      alerts.push({
        id: 'fin-ratio',
        severity: ratio >= 90 ? 'critical' : 'warning',
        module: 'finance',
        title: 'Bütçe Eşiği Yaklaştı',
        message: `Sabit ve değişken harcamaların düzenli gelirinin %${ratio} kadarını tüketti.`,
      });
    }
  }

  // 3. Bugün henüz tamamlanmamış alışkanlıklar
  const pendingHabits = params.habits.filter(
    (h) => !h.completedDates.includes(todayStr)
  );
  if (pendingHabits.length > 0) {
    alerts.push({
      id: 'hab-pending',
      severity: 'info',
      module: 'habits',
      title: `${pendingHabits.length} Alışkanlık Bekliyor`,
      message: `Serini korumak için bugün: ${pendingHabits.map((h) => h.name).join(', ')}.`,
    });
  }

  // 4. Saate göre devam eden, sıradaki veya geciken zaman bloğu
  const pendingBlocks = [...params.timeBlocks]
    .filter((b) => !b.isCompleted)
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

  if (pendingBlocks.length > 0) {
    const nowMs = now.getTime();
    const ongoing = pendingBlocks.find(
      (b) =>
        new Date(b.startTime).getTime() <= nowMs &&
        new Date(b.endTime).getTime() >= nowMs
    );
    const upcoming = pendingBlocks.find((b) => new Date(b.startTime).getTime() > nowMs);
    const target = ongoing ?? upcoming ?? pendingBlocks[pendingBlocks.length - 1];

    const startLabel = new Date(target.startTime).toLocaleTimeString('tr-TR', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const endLabel = new Date(target.endTime).toLocaleTimeString('tr-TR', {
      hour: '2-digit',
      minute: '2-digit',
    });

    alerts.push({
      id: 'plan-pending',
      severity: ongoing || upcoming ? 'info' : 'warning',
      module: 'planner',
      title: ongoing
        ? 'Şu An Devam Eden Blok'
        : `${pendingBlocks.length} Planlı Blok Kaldı`,
      message: ongoing
        ? `Şu an (${startLabel}–${endLabel}) "${target.title}" bloğundasın.`
        : upcoming
        ? `Sıradaki odak bloğun (${startLabel}): "${target.title}".`
        : `Saati geçen tamamlanmamış bloğun var (${startLabel}): "${target.title}".`,
    });
  }

  return alerts;
}

export function formatTRY(amount: number, masked = false): string {
  if (masked) return '₺ •••••';
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
    maximumFractionDigits: 0,
  }).format(amount);
}