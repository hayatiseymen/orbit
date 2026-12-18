'use client';

import { useState, useSyncExternalStore } from 'react';
import {
  Calendar,
  Check,
  Flame,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  Trophy,
  Zap,
} from 'lucide-react';
import { useOrbitStore } from '@/store/useOrbitStore';
import { calculateHabitStreak, getLocalDateStr } from '@/lib/alerts';
import { Habit } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';

const emptySubscribe = () => () => {};

const COLOR_PRESETS = [
  '#10b981', // Emerald
  '#3b82f6', // Blue
  '#8b5cf6', // Violet
  '#f59e0b', // Amber
  '#ec4899', // Pink
  '#06b6d4', // Cyan
];

function getLastNDays(n: number): string[] {
  const days: string[] = [];
  const today = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    days.push(getLocalDateStr(d));
  }
  return days;
}

function shortDayLabel(iso: string): string {
  return new Date(`${iso}T12:00:00`).toLocaleDateString('tr-TR', { weekday: 'short' });
}

function HabitsContent() {
  const {
    habits,
    checkins,
    addHabit,
    updateHabit,
    deleteHabit,
    toggleHabitDate,
    setDailyEnergy,
  } = useOrbitStore();

  const todayStr = getLocalDateStr();
  const todayCheckin = checkins.find((c) => c.date === todayStr);

  // Yeni alışkanlık formu
  const [name, setName] = useState('');
  const [color, setColor] = useState(COLOR_PRESETS[0]);
  const [targetPerWeek, setTargetPerWeek] = useState(7);

  // Düzenleme penceresi state
  const [editingHabitId, setEditingHabitId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editColor, setEditColor] = useState(COLOR_PRESETS[0]);
  const [editTargetPerWeek, setEditTargetPerWeek] = useState(7);

  // Enerji notu formu
  const [energyScore, setEnergyScore] = useState<1 | 2 | 3 | 4 | 5>(
    todayCheckin?.energyScore ?? 4
  );
  const [energyNote, setEnergyNote] = useState(todayCheckin?.note ?? '');

  const last7Days = getLastNDays(7);
  const heatmapDays = getLastNDays(84); // 12 hafta

  const totalCompletedToday = habits.filter((h) => h.completedDates.includes(todayStr)).length;
  const bestStreak = Math.max(0, ...habits.map((h) => calculateHabitStreak(h.completedDates)));
  const avgEnergy =
    checkins.length > 0
      ? (checkins.reduce((s, c) => s + c.energyScore, 0) / checkins.length).toFixed(1)
      : '—';

  const handleAddHabit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    addHabit({
      name: name.trim(),
      color,
      targetPerWeek,
    });
    setName('');
  };

  const openEditHabit = (habit: Habit) => {
    setEditingHabitId(habit.id);
    setEditName(habit.name);
    setEditColor(habit.color);
    setEditTargetPerWeek(habit.targetPerWeek);
  };

  const handleSaveEditHabit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingHabitId || !editName.trim()) return;
    updateHabit(editingHabitId, {
      name: editName.trim(),
      color: editColor,
      targetPerWeek: editTargetPerWeek,
    });
    setEditingHabitId(null);
  };

  const handleSaveEnergy = (e: React.FormEvent) => {
    e.preventDefault();
    setDailyEnergy(todayStr, energyScore, energyNote.trim() || undefined);
  };

  const getHeatmapColor = (date: string) => {
    if (habits.length === 0) return 'bg-muted/40';
    const doneCount = habits.filter((h) => h.completedDates.includes(date)).length;
    const ratio = doneCount / habits.length;
    if (ratio === 0) return 'bg-muted/40';
    if (ratio <= 0.34) return 'bg-emerald-950 border border-emerald-800/60';
    if (ratio <= 0.67) return 'bg-emerald-700/80';
    return 'bg-emerald-400';
  };

  const sortedCheckins = [...checkins].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Başlık */}
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Alışkanlıklar & Enerji</h2>
        <p className="text-sm text-muted-foreground">
          Günlük rutinlerini ısı haritasıyla takip et, enerjini ve serilerini canlı gör.
        </p>
      </div>

      {/* Üst 3 Özet Kartı */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="bg-card/60">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Bugünkü İlerleme
            </CardTitle>
            <Flame className="h-4 w-4 text-emerald-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {totalCompletedToday} / {habits.length}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {habits.length > 0
                ? `%${Math.round((totalCompletedToday / habits.length) * 100)} tamamlandı`
                : 'Alışkanlık ekle'}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-card/60">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              En Uzun Aktif Seri
            </CardTitle>
            <Trophy className="h-4 w-4 text-amber-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{bestStreak} Gün</div>
            <p className="text-xs text-muted-foreground mt-1">Zinciri kırmadan devam et</p>
          </CardContent>
        </Card>

        <Card className="bg-card/60">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Ortalama Enerji Skoru
            </CardTitle>
            <Zap className="h-4 w-4 text-yellow-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{avgEnergy} / 5</div>
            <p className="text-xs text-muted-foreground mt-1">{checkins.length} günlük kayıt</p>
          </CardContent>
        </Card>
      </div>

      {/* 12 Haftalık Aktivite Isı Haritası */}
      <Card className="bg-card/60">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <Calendar className="h-4 w-4 text-emerald-400" />
              Son 12 Haftalık Aktivite Isı Haritası
            </CardTitle>
            <CardDescription>
              Her kare bir günü, renk yoğunluğu o gün tamamlanan alışkanlık oranını gösterir
            </CardDescription>
          </div>
          <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <span>Az</span>
            <span className="h-3 w-3 rounded-[3px] bg-muted/40" />
            <span className="h-3 w-3 rounded-[3px] bg-emerald-950 border border-emerald-800/60" />
            <span className="h-3 w-3 rounded-[3px] bg-emerald-700/80" />
            <span className="h-3 w-3 rounded-[3px] bg-emerald-400" />
            <span>Çok</span>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto pb-1">
            <div className="inline-grid grid-flow-col grid-rows-7 gap-1.5">
              {heatmapDays.map((date) => {
                const count = habits.filter((h) => h.completedDates.includes(date)).length;
                return (
                  <div
                    key={date}
                    title={`${date} — ${count}/${habits.length} alışkanlık`}
                    className={`h-4 w-4 rounded-[3px] transition-colors ${getHeatmapColor(date)} ${
                      date === todayStr ? 'ring-1 ring-foreground/70' : ''
                    }`}
                  />
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Ana Grid: Alışkanlık Listesi (8 kolon) + Ekle & Enerji (4 kolon) */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Alışkanlık Kartları */}
        <div className="lg:col-span-8 space-y-4">
          {habits.length === 0 ? (
            <Card className="bg-card/60">
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                Henüz takip ettiğin bir alışkanlık yok. Sağdaki formdan ilk alışkanlığını ekle.
              </CardContent>
            </Card>
          ) : (
            habits.map((habit) => {
              const streak = calculateHabitStreak(habit.completedDates);
              const doneThisWeek = last7Days.filter((d) =>
                habit.completedDates.includes(d)
              ).length;
              const weekPct = Math.min(100, Math.round((doneThisWeek / habit.targetPerWeek) * 100));

              return (
                <Card key={habit.id} className="bg-card/60">
                  <CardContent className="pt-5 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span
                          className="h-3.5 w-3.5 rounded-full shrink-0"
                          style={{ backgroundColor: habit.color }}
                        />
                        <div>
                          <h3 className="font-semibold text-sm">{habit.name}</h3>
                          <p className="text-xs text-muted-foreground">
                            Haftalık hedef: {doneThisWeek} / {habit.targetPerWeek} gün
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <Badge variant="outline" className="gap-1 text-xs mr-1">
                          <Flame className="h-3 w-3 text-amber-400" />
                          {streak} gün
                        </Badge>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => openEditHabit(habit)}
                          aria-label="Alışkanlığı düzenle"
                          className="h-8 w-8 text-muted-foreground hover:text-foreground"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => deleteHabit(habit.id)}
                          aria-label="Alışkanlığı sil"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    {/* Son 7 Gün Hızlı İşaretleme */}
                    <div className="grid grid-cols-7 gap-2">
                      {last7Days.map((date) => {
                        const done = habit.completedDates.includes(date);
                        const isToday = date === todayStr;
                        return (
                          <button
                            key={date}
                            onClick={() => toggleHabitDate(habit.id, date)}
                            className={`flex flex-col items-center justify-center py-2 rounded-lg border text-xs transition-all ${
                              done
                                ? 'border-transparent text-white font-medium'
                                : 'border-border/60 bg-background/40 text-muted-foreground hover:bg-muted/50'
                            } ${isToday && !done ? 'border-primary/60' : ''}`}
                            style={done ? { backgroundColor: habit.color } : undefined}
                          >
                            <span className="text-[10px] opacity-85">{shortDayLabel(date)}</span>
                            <span className="mt-1">
                              {done ? <Check className="h-3.5 w-3.5" /> : date.slice(8)}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <Progress value={weekPct} className="h-1.5" />
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>

        {/* Sağ Kolon: Yeni Alışkanlık + Günlük Enerji */}
        <div className="lg:col-span-4 space-y-6">
          {/* Yeni Alışkanlık Formu */}
          <Card className="bg-card/60">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Plus className="h-4 w-4 text-emerald-400" />
                Yeni Alışkanlık
              </CardTitle>
              <CardDescription>Rutin listene yeni hedef ekle</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAddHabit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs text-muted-foreground">Alışkanlık Adı</label>
                  <Input
                    placeholder="Örn: 30 dk yürüyüş"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs text-muted-foreground">
                    Haftalık Hedef: {targetPerWeek} gün
                  </label>
                  <input
                    type="range"
                    min={1}
                    max={7}
                    value={targetPerWeek}
                    onChange={(e) => setTargetPerWeek(Number(e.target.value))}
                    className="w-full accent-primary h-1.5 cursor-pointer"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs text-muted-foreground">Renk</label>
                  <div className="flex items-center gap-2">
                    {COLOR_PRESETS.map((c) => (
                      <button
                        type="button"
                        key={c}
                        onClick={() => setColor(c)}
                        className={`h-6 w-6 rounded-full transition-transform ${
                          color === c
                            ? 'scale-110 ring-2 ring-foreground ring-offset-2 ring-offset-background'
                            : ''
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>

                <Button type="submit" className="w-full">
                  Alışkanlığı Ekle
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Günlük Enerji & Not */}
          <Card className="bg-card/60">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-yellow-400" />
                Günlük Enerji Kaydı
              </CardTitle>
              <CardDescription>Bugün nasıl hissediyorsun?</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <form onSubmit={handleSaveEnergy} className="space-y-3">
                <div className="grid grid-cols-5 gap-1.5">
                  {([1, 2, 3, 4, 5] as const).map((score) => (
                    <button
                      type="button"
                      key={score}
                      onClick={() => setEnergyScore(score)}
                      className={`h-9 rounded-md text-xs font-semibold border transition-colors ${
                        energyScore === score
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'border-border/60 text-muted-foreground hover:bg-muted/60'
                      }`}
                    >
                      {score}
                    </button>
                  ))}
                </div>
                <Input
                  placeholder="Kısa gün sonu notu (opsiyonel)"
                  value={energyNote}
                  onChange={(e) => setEnergyNote(e.target.value)}
                />
                <Button type="submit" variant="secondary" className="w-full">
                  Bugünü Kaydet
                </Button>
              </form>

              {sortedCheckins.length > 0 && (
                <div className="pt-3 border-t border-border/60 space-y-2">
                  <p className="text-xs font-medium text-muted-foreground">Son Kayıtlar</p>
                  {sortedCheckins.map((c) => (
                    <div
                      key={c.date}
                      className="text-xs p-2.5 rounded-lg bg-background/50 border border-border/50 space-y-0.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">{c.date}</span>
                        <Badge variant="outline" className="text-[10px]">
                          Enerji: {c.energyScore}/5
                        </Badge>
                      </div>
                      {c.note && <p className="text-foreground/90">{c.note}</p>}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Alışkanlık Düzenleme Penceresi */}
      <Dialog
        open={editingHabitId !== null}
        onOpenChange={(open) => {
          if (!open) setEditingHabitId(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Alışkanlığı Düzenle</DialogTitle>
            <DialogDescription>
              Alışkanlığın adını, haftalık hedefini veya rengini güncelle.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveEditHabit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs text-muted-foreground">Alışkanlık Adı</label>
              <Input
                placeholder="Alışkanlık adı"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-muted-foreground">
                Haftalık Hedef: {editTargetPerWeek} gün
              </label>
              <input
                type="range"
                min={1}
                max={7}
                value={editTargetPerWeek}
                onChange={(e) => setEditTargetPerWeek(Number(e.target.value))}
                className="w-full accent-primary h-1.5 cursor-pointer"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-muted-foreground">Renk</label>
              <div className="flex items-center gap-2">
                {COLOR_PRESETS.map((c) => (
                  <button
                    type="button"
                    key={c}
                    onClick={() => setEditColor(c)}
                    className={`h-6 w-6 rounded-full transition-transform ${
                      editColor === c
                        ? 'scale-110 ring-2 ring-foreground ring-offset-2 ring-offset-background'
                        : ''
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingHabitId(null)}
              >
                Vazgeç
              </Button>
              <Button type="submit">Değişiklikleri Kaydet</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function HabitsPage() {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (!mounted) return null;
  return <HabitsContent />;
}