'use client';

import { useSyncExternalStore } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  Check,
  CheckCircle2,
  Circle,
  Flame,
  Sparkles,
  TrendingUp,
  Wallet,
  Zap,
} from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip as RechartsTooltip } from 'recharts';
import { useOrbitStore } from '@/store/useOrbitStore';
import {
  calculateFinanceSummary,
  calculateHabitStreak,
  calculateNetWorthTRY,
  formatCategoryLabel,
  formatTRY,
  getSmartAlerts,
  getTimeRangeLabel,
  getLocalDateStr,
} from '@/lib/alerts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';

const emptySubscribe = () => () => {};
const CHART_COLORS = ['#10b981', '#3b82f6', '#8b5cf6', '#f59e0b', '#ec4899'];

function CockpitContent() {
  const {
    privacyBlur,
    timeRange,
    rates,
    timeBlocks,
    habits,
    checkins,
    assets,
    transactions,
    recurringRules,
    goals,
    toggleBlockComplete,
    toggleHabitDate,
    setDailyEnergy,
  } = useOrbitStore();

  const todayStr = getLocalDateStr();

  // Ortak finans özeti (timeRange'e göre filtrelenmiş + gerçekçi aylık serbest bütçe)
  const netWorth = calculateNetWorthTRY(assets, rates);
  const summary = calculateFinanceSummary({ transactions, recurringRules, timeRange });
  const rangeLabel = getTimeRangeLabel(timeRange);

  // Kategori bazlı harcama grafiği (seçili zaman aralığına göre)
  const expenseByCategory = Object.entries(
    summary.periodTransactions
      .filter((t) => t.type === 'expense')
      .reduce<Record<string, number>>((acc, tx) => {
        acc[tx.category] = (acc[tx.category] ?? 0) + tx.amount;
        return acc;
      }, {})
  ).map(([name, value]) => ({ name, value }));

  // Zaman blokları başlangıç saatine göre sıralı
  const sortedBlocks = [...timeBlocks].sort(
    (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
  );

  const completedBlocks = sortedBlocks.filter((b) => b.isCompleted).length;
  const totalFocusMinutes = sortedBlocks.reduce((s, b) => s + b.actualMinutes, 0);
  const maxStreak = Math.max(0, ...habits.map((h) => calculateHabitStreak(h.completedDates)));
  const todayCheckin = checkins.find((c) => c.date === todayStr);

  const alerts = getSmartAlerts({ transactions, recurringRules, habits, timeBlocks });

  const formatTime = (iso: string) =>
    new Date(iso).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });

  return (
    <div className="space-y-6">
      {/* Başlık */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Genel Bakış</h2>
          <p className="text-sm text-muted-foreground">
            Zaman, alışkanlık ve finans metriklerin tek ekranda canlı olarak senkronize.
          </p>
        </div>
        <Badge variant="outline" className="w-fit gap-1.5 py-1 px-3">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          Canlı Kokpit • {rangeLabel}
        </Badge>
      </div>

      {/* Üst 4 Canlı KPI Kartı */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="bg-card/60">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Toplam Net Varlık
            </CardTitle>
            <Wallet className="h-4 w-4 text-emerald-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatTRY(netWorth, privacyBlur)}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {assets.length} varlık hesabı (canlı kur)
            </p>
          </CardContent>
        </Card>

        <Card className="bg-card/60">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Aylık Serbest Bütçe
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-blue-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatTRY(summary.realisticMonthlySavings, privacyBlur)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Sabit + değişken gider sonrası • {rangeLabel}: {formatTRY(summary.periodNet, privacyBlur)}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-card/60">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Bugünkü Odak & Bloklar
            </CardTitle>
            <CalendarClock className="h-4 w-4 text-violet-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {completedBlocks} / {sortedBlocks.length}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {Math.floor(totalFocusMinutes / 60)} sa {totalFocusMinutes % 60} dk odaklanıldı
            </p>
          </CardContent>
        </Card>

        <Card className="bg-card/60">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              En Uzun Alışkanlık Serisi
            </CardTitle>
            <Flame className="h-4 w-4 text-amber-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{maxStreak} Gün</div>
            <p className="text-xs text-muted-foreground mt-1">
              {habits.filter((h) => h.completedDates.includes(todayStr)).length}/{habits.length}{' '}
              bugün tamamlandı
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Bento Grid: Orta Katman */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Bugünün Zaman Akışı (5 kolon) */}
        <Card className="lg:col-span-5 bg-card/60">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-violet-400" />
              Bugünün Zaman Blokları
            </CardTitle>
            <CardDescription>Saat sırasına göre dizili • tek tıkla tamamla</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {sortedBlocks.map((block) => (
              <button
                key={block.id}
                onClick={() => toggleBlockComplete(block.id)}
                className="w-full flex items-center justify-between p-3 rounded-lg border border-border/60 bg-background/50 hover:bg-muted/50 transition-colors text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {block.isCompleted ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  ) : (
                    <Circle className="h-4 w-4 text-muted-foreground shrink-0" />
                  )}
                  <div className="truncate">
                    <p
                      className={`text-sm font-medium truncate ${
                        block.isCompleted ? 'line-through text-muted-foreground' : ''
                      }`}
                    >
                      {block.title}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatTime(block.startTime)} – {formatTime(block.endTime)}
                    </p>
                  </div>
                </div>
                <Badge variant="secondary" className="text-[11px] ml-2 shrink-0">
                  {formatCategoryLabel(block.category)}
                </Badge>
              </button>
            ))}
          </CardContent>
        </Card>

        {/* Harcama Dağılımı Grafiği (4 kolon) */}
        <Card className="lg:col-span-4 bg-card/60">
          <CardHeader>
            <CardTitle className="text-base">Harcama Dağılımı ({rangeLabel})</CardTitle>
            <CardDescription>
              Toplam çıkış: {formatTRY(summary.periodExpense, privacyBlur)}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {expenseByCategory.length === 0 ? (
              <div className="h-48 flex items-center justify-center text-xs text-muted-foreground">
                Seçili aralıkta ({rangeLabel}) harcama kaydı yok.
              </div>
            ) : (
              <>
                <div className="h-48 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={expenseByCategory}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={48}
                        outerRadius={74}
                        paddingAngle={4}
                      >
                        {expenseByCategory.map((_, idx) => (
                          <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <RechartsTooltip
                        formatter={(value) => formatTRY(Number(value ?? 0), privacyBlur)}
                        contentStyle={{
                          backgroundColor: '#18181b',
                          border: '1px solid #27272a',
                          borderRadius: '8px',
                          fontSize: '12px',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  {expenseByCategory.map((item, idx) => (
                    <div key={item.name} className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1.5 text-muted-foreground truncate">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                        />
                        {item.name}
                      </span>
                      <span className="font-medium">{formatTRY(item.value, privacyBlur)}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Alışkanlıklar & Enerji (3 kolon) */}
        <Card className="lg:col-span-3 bg-card/60 flex flex-col">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Flame className="h-4 w-4 text-amber-400" />
              Bugünkü Rutin
            </CardTitle>
            <CardDescription>Hızlı işaretleme</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              {habits.map((habit) => {
                const done = habit.completedDates.includes(todayStr);
                const streak = calculateHabitStreak(habit.completedDates);
                return (
                  <button
                    key={habit.id}
                    onClick={() => toggleHabitDate(habit.id, todayStr)}
                    className={`w-full flex items-center justify-between p-2.5 rounded-lg border transition-colors ${
                      done
                        ? 'border-emerald-500/35 bg-emerald-500/10'
                        : 'border-border/60 hover:bg-muted/50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="h-4 w-4 rounded-full shrink-0 flex items-center justify-center"
                        style={{ backgroundColor: done ? habit.color : '#27272a' }}
                      >
                        {done && <Check className="h-2.5 w-2.5 text-white stroke-[3]" />}
                      </span>
                      <span
                        className={`text-xs font-medium truncate ${
                          done ? 'text-foreground' : 'text-muted-foreground'
                        }`}
                      >
                        {habit.name}
                      </span>
                    </div>
                    <Badge variant="outline" className="text-[10px]">
                      {streak}g
                    </Badge>
                  </button>
                );
              })}
            </div>

            <div className="pt-3 border-t border-border/60">
              <p className="text-xs text-muted-foreground flex items-center gap-1.5 mb-2">
                <Zap className="h-3.5 w-3.5 text-yellow-400" />
                Bugünkü Enerji Skorun
              </p>
              <div className="grid grid-cols-5 gap-1.5">
                {([1, 2, 3, 4, 5] as const).map((score) => (
                  <button
                    key={score}
                    onClick={() => setDailyEnergy(todayStr, score)}
                    className={`h-8 rounded-md text-xs font-semibold border transition-colors ${
                      todayCheckin?.energyScore === score
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'border-border/60 text-muted-foreground hover:bg-muted/60'
                    }`}
                  >
                    {score}
                  </button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Alt Katman: Birikim Hedefleri & Proaktif Uyarılar */}
      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-6 bg-card/60">
          <CardHeader>
            <CardTitle className="text-base">Birikim Hedefleri (Kumbara)</CardTitle>
            <CardDescription>Hedeflerine kalan tutar ve ilerleme durumu</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {goals.map((goal) => {
              const pct = Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100));
              return (
                <div key={goal.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">{goal.title}</span>
                    <span className="text-xs text-muted-foreground">
                      {formatTRY(goal.currentAmount, privacyBlur)} /{' '}
                      {formatTRY(goal.targetAmount, privacyBlur)} (%{pct})
                    </span>
                  </div>
                  <Progress value={pct} className="h-2" />
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card className="lg:col-span-6 bg-card/60">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-emerald-400" />
              Akıllı Uyarılar & İçgörüler
            </CardTitle>
            <CardDescription>Verilerine göre anlık üretilen bildirimler</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {alerts.map((alert) => (
              <div
                key={alert.id}
                className="flex items-start gap-3 p-3 rounded-lg border border-border/60 bg-background/50"
              >
                <AlertTriangle
                  className={`h-4 w-4 shrink-0 mt-0.5 ${
                    alert.severity === 'critical'
                      ? 'text-red-400'
                      : alert.severity === 'warning'
                      ? 'text-amber-400'
                      : 'text-blue-400'
                  }`}
                />
                <div>
                  <p className="text-xs font-semibold">{alert.title}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{alert.message}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function CockpitPage() {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (!mounted) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 animate-pulse">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-28 rounded-xl bg-muted/40" />
        ))}
      </div>
    );
  }

  return <CockpitContent />;
}