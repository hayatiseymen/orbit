'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import {
  CalendarClock,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useOrbitStore } from '@/store/useOrbitStore';
import { AmbientSound, focusAudio } from '@/lib/audio';
import { formatCategoryLabel } from '@/lib/alerts';
import { TimeBlock } from '@/types';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const emptySubscribe = () => () => {};

const CATEGORIES = [
  { value: 'yazilim', label: 'Yazılım' },
  { value: 'ders', label: 'Ders' },
  { value: 'saglik', label: 'Sağlık' },
  { value: 'kisisel', label: 'Kişisel' },
  { value: 'genel', label: 'Genel' },
];

const SOUND_OPTIONS: { value: AmbientSound; label: string }[] = [
  { value: 'off', label: 'Kapalı' },
  { value: 'rain', label: 'Yağmur' },
  { value: 'deep', label: 'Derin Odak' },
  { value: 'ambient', label: 'Uzay / Pad' },
];

function toTimeInputValue(iso: string): string {
  const d = new Date(iso);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export default function PlannerPage() {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const {
    timeBlocks,
    addTimeBlock,
    updateTimeBlock,
    toggleBlockComplete,
    deleteTimeBlock,
    addFocusMinutes,
  } = useOrbitStore();

  // Yeni blok formu
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('yazilim');
  const [startHour, setStartHour] = useState('16:00');
  const [endHour, setEndHour] = useState('17:30');

  // Düzenleme penceresi state
  const [editingBlock, setEditingBlock] = useState<TimeBlock | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState('yazilim');
  const [editStartHour, setEditStartHour] = useState('16:00');
  const [editEndHour, setEditEndHour] = useState('17:30');

  // Odak modu state
  const [activeBlock, setActiveBlock] = useState<TimeBlock | null>(null);
  const [durationMin, setDurationMin] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [ambient, setAmbient] = useState<AmbientSound>('off');
  const [volume, setVolume] = useState(45);

  useEffect(() => {
    if (!isRunning) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          focusAudio.stop();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isRunning]);

  useEffect(() => {
    return () => focusAudio.stop();
  }, []);

  if (!mounted) return null;

  const sortedBlocks = [...timeBlocks].sort(
    (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
  );

  const plannedMinutes = sortedBlocks.reduce((sum, b) => {
    const diff = (new Date(b.endTime).getTime() - new Date(b.startTime).getTime()) / 60000;
    return sum + Math.max(0, Math.round(diff));
  }, 0);

  const actualMinutes = sortedBlocks.reduce((sum, b) => sum + b.actualMinutes, 0);
  const focusRatio =
    plannedMinutes > 0 ? Math.min(100, Math.round((actualMinutes / plannedMinutes) * 100)) : 0;

  const handleAddBlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const today = new Date();
    const [sh, sm] = startHour.split(':').map(Number);
    const [eh, em] = endHour.split(':').map(Number);

    const start = new Date(today);
    start.setHours(sh, sm, 0, 0);
    const end = new Date(today);
    end.setHours(eh, em, 0, 0);

    if (end <= start) {
      end.setHours(start.getHours() + 1);
    }

    addTimeBlock({
      title: title.trim(),
      category,
      startTime: start.toISOString(),
      endTime: end.toISOString(),
      actualMinutes: 0,
      isCompleted: false,
    });

    setTitle('');
  };

  const openEditBlock = (block: TimeBlock) => {
    setEditingBlock(block);
    setEditTitle(block.title);
    setEditCategory(
      CATEGORIES.some((c) => c.value === block.category) ? block.category : 'genel'
    );
    setEditStartHour(toTimeInputValue(block.startTime));
    setEditEndHour(toTimeInputValue(block.endTime));
  };

  const handleSaveEditBlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBlock || !editTitle.trim()) return;

    const [sh, sm] = editStartHour.split(':').map(Number);
    const [eh, em] = editEndHour.split(':').map(Number);

    const baseDate = new Date(editingBlock.startTime);
    const start = new Date(baseDate);
    start.setHours(sh, sm, 0, 0);
    const end = new Date(baseDate);
    end.setHours(eh, em, 0, 0);

    if (end <= start) {
      end.setHours(start.getHours() + 1);
    }

    updateTimeBlock(editingBlock.id, {
      title: editTitle.trim(),
      category: editCategory,
      startTime: start.toISOString(),
      endTime: end.toISOString(),
    });
    setEditingBlock(null);
  };

  const openFocusMode = (block: TimeBlock) => {
    setActiveBlock(block);
    setDurationMin(25);
    setSecondsLeft(25 * 60);
    setIsRunning(false);
    setAmbient('off');
    focusAudio.stop();
  };

  const closeFocusMode = () => {
    setIsRunning(false);
    focusAudio.stop();
    setAmbient('off');
    setActiveBlock(null);
  };

  const handleSoundChange = (mode: AmbientSound) => {
    setAmbient(mode);
    focusAudio.setVolume(volume / 100);
    focusAudio.start(mode);
  };

  const handleVolumeChange = (val: number) => {
    setVolume(val);
    focusAudio.setVolume(val / 100);
  };

  const handleSelectDuration = (mins: number) => {
    setIsRunning(false);
    setDurationMin(mins);
    setSecondsLeft(mins * 60);
  };

  const handleSaveSession = () => {
    if (!activeBlock) return;
    const elapsedMin = Math.max(1, Math.round((durationMin * 60 - secondsLeft) / 60));
    addFocusMinutes(activeBlock.id, elapsedMin);
    closeFocusMode();
  };

  const formatTime = (iso: string) =>
    new Date(iso).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });

  const formatClock = (totalSec: number) => {
    const m = Math.floor(totalSec / 60)
      .toString()
      .padStart(2, '0');
    const s = (totalSec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <div className="space-y-6">
      {/* Başlık */}
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Planlama & Odak Modu</h2>
        <p className="text-sm text-muted-foreground">
          Gününü zaman bloklarına böl, istediğin blokta tam ekran odak oturumu başlat.
        </p>
      </div>

      {/* Planlanan vs Gerçekleşen Özeti */}
      <Card className="bg-card/60">
        <CardContent className="pt-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="font-medium flex items-center gap-2">
              <Clock className="h-4 w-4 text-violet-400" />
              Planlanan vs. Gerçekleşen Odak
            </span>
            <span className="text-xs text-muted-foreground">
              {Math.floor(actualMinutes / 60)} sa {actualMinutes % 60} dk /{' '}
              {Math.floor(plannedMinutes / 60)} sa {plannedMinutes % 60} dk (%{focusRatio})
            </span>
          </div>
          <Progress value={focusRatio} className="h-2.5" />
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Yeni Zaman Bloğu Ekle (4 kolon) */}
        <Card className="lg:col-span-4 bg-card/60 h-fit">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Plus className="h-4 w-4 text-emerald-400" />
              Yeni Zaman Bloğu
            </CardTitle>
            <CardDescription>Bugünün akışına yeni görev yerleştir</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddBlock} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs text-muted-foreground">Başlık</label>
                <Input
                  placeholder="Örn: Next.js API Route çalış"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-muted-foreground">Kategori</label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((c) => (
                      <SelectItem key={c.value} value={c.value}>
                        {c.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs text-muted-foreground">Başlangıç</label>
                  <Input
                    type="time"
                    value={startHour}
                    onChange={(e) => setStartHour(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs text-muted-foreground">Bitiş</label>
                  <Input
                    type="time"
                    value={endHour}
                    onChange={(e) => setEndHour(e.target.value)}
                  />
                </div>
              </div>

              <Button type="submit" className="w-full">
                Bloğu Ekle
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Günlük Zaman Akışı (8 kolon) */}
        <Card className="lg:col-span-8 bg-card/60">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-violet-400" />
              Günlük Zaman Çizelgesi ({sortedBlocks.length})
            </CardTitle>
            <CardDescription>
              Odaklan butonuna basarak kesintisiz çalışma modunu açabilirsin
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {sortedBlocks.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                Henüz zaman bloğu yok. Soldan ilk bloğunu ekle.
              </p>
            ) : (
              sortedBlocks.map((block) => (
                <div
                  key={block.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-border/60 bg-background/50"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <button
                      onClick={() => toggleBlockComplete(block.id)}
                      className="mt-0.5 shrink-0"
                    >
                      {block.isCompleted ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                      ) : (
                        <Circle className="h-5 w-5 text-muted-foreground hover:text-foreground" />
                      )}
                    </button>
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-medium ${
                          block.isCompleted ? 'line-through text-muted-foreground' : ''
                        }`}
                      >
                        {block.title}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-muted-foreground">
                        <span>
                          {formatTime(block.startTime)} – {formatTime(block.endTime)}
                        </span>
                        <span>•</span>
                        <Badge variant="secondary" className="text-[10px] capitalize">
                          {formatCategoryLabel(block.category)}
                        </Badge>
                        {block.actualMinutes > 0 && (
                          <span className="text-emerald-400 font-medium">
                            {block.actualMinutes} dk odaklanıldı
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openFocusMode(block)}
                      className="h-8 text-xs gap-1.5"
                    >
                      <Play className="h-3.5 w-3.5 text-emerald-400" />
                      Odaklan
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => openEditBlock(block)}
                      aria-label="Zaman bloğunu düzenle"
                      className="h-8 w-8 text-muted-foreground hover:text-foreground"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => deleteTimeBlock(block.id)}
                      aria-label="Zaman bloğunu sil"
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Zaman Bloğu Düzenleme Penceresi */}
      <Dialog
        open={editingBlock !== null}
        onOpenChange={(open) => {
          if (!open) setEditingBlock(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Zaman Bloğunu Düzenle</DialogTitle>
            <DialogDescription>
              Bloğun başlığını, kategorisini veya saat aralığını güncelle.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveEditBlock} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs text-muted-foreground">Başlık</label>
              <Input
                placeholder="Görev başlığı"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-muted-foreground">Kategori</label>
              <Select value={editCategory} onValueChange={setEditCategory}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs text-muted-foreground">Başlangıç</label>
                <Input
                  type="time"
                  value={editStartHour}
                  onChange={(e) => setEditStartHour(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs text-muted-foreground">Bitiş</label>
                <Input
                  type="time"
                  value={editEndHour}
                  onChange={(e) => setEditEndHour(e.target.value)}
                />
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingBlock(null)}
              >
                Vazgeç
              </Button>
              <Button type="submit">Değişiklikleri Kaydet</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Tam Ekran Odak Modu (Focus Overlay) */}
      {activeBlock && (
        <div className="fixed inset-0 z-50 bg-background/95 backdrop-blur-xl flex flex-col items-center justify-center p-6">
          <Button
            variant="ghost"
            size="icon"
            onClick={closeFocusMode}
            className="absolute top-6 right-6"
          >
            <X className="h-5 w-5" />
          </Button>

          <div className="max-w-lg w-full text-center space-y-8">
            <div className="space-y-2">
              <Badge variant="outline" className="capitalize">
                {formatCategoryLabel(activeBlock.category)}
              </Badge>
              <h3 className="text-2xl font-bold tracking-tight">{activeBlock.title}</h3>
              <p className="text-xs text-muted-foreground">
                Dikkat dağıtıcılar kapalı. Bitirdiğinde süreyi kaydedebilirsin.
              </p>
            </div>

            {/* Süre Seçenekleri */}
            <div className="flex items-center justify-center gap-2">
              {[15, 25, 45, 60].map((m) => (
                <Button
                  key={m}
                  size="sm"
                  variant={durationMin === m ? 'default' : 'outline'}
                  onClick={() => handleSelectDuration(m)}
                  className="text-xs"
                >
                  {m} dk
                </Button>
              ))}
            </div>

            {/* Sayaç */}
            <div className="text-7xl font-mono font-bold tracking-tighter tabular-nums">
              {formatClock(secondsLeft)}
            </div>

            {/* Kontroller */}
            <div className="flex items-center justify-center gap-3">
              <Button
                size="lg"
                onClick={() => setIsRunning((r) => !r)}
                className="w-36 gap-2"
              >
                {isRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {isRunning ? 'Duraklat' : 'Başlat'}
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={() => {
                  setIsRunning(false);
                  setSecondsLeft(durationMin * 60);
                }}
              >
                <RotateCcw className="h-4 w-4" />
              </Button>
              <Button
                size="lg"
                variant="secondary"
                onClick={handleSaveSession}
                className="gap-1.5"
              >
                <Check className="h-4 w-4 text-emerald-400" />
                Kaydet
              </Button>
            </div>

            {/* Web Audio API Arka Plan Sesi & Ses Seviyesi */}
            <div className="pt-5 border-t border-border/60 space-y-4">
              <div className="flex flex-wrap items-center justify-center gap-2">
                {ambient === 'off' ? (
                  <VolumeX className="h-4 w-4 text-muted-foreground" />
                ) : (
                  <Volume2 className="h-4 w-4 text-emerald-400" />
                )}
                <span className="text-xs text-muted-foreground mr-1">Odak Sesi:</span>
                {SOUND_OPTIONS.map((opt) => (
                  <Button
                    key={opt.value}
                    size="sm"
                    variant={ambient === opt.value ? 'default' : 'ghost'}
                    onClick={() => handleSoundChange(opt.value)}
                    className="h-7 text-xs"
                  >
                    {opt.label}
                  </Button>
                ))}
              </div>

              {ambient !== 'off' && (
                <div className="flex items-center justify-center gap-3 max-w-xs mx-auto">
                  <span className="text-[11px] text-muted-foreground w-8">Ses</span>
                  <input
                    type="range"
                    min={5}
                    max={100}
                    value={volume}
                    onChange={(e) => handleVolumeChange(Number(e.target.value))}
                    className="w-full accent-primary h-1.5 cursor-pointer"
                  />
                  <span className="text-[11px] text-muted-foreground w-8 text-right">
                    %{volume}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}