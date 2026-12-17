'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  CalendarClock,
  Download,
  Eye,
  Flame,
  LayoutDashboard,
  Search,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { useOrbitStore } from '@/store/useOrbitStore';
import { parseQuickInput } from '@/lib/parser';
import { exportOrbitJSON, exportTimeBlocksICS } from '@/lib/export';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const {
    rates,
    timeBlocks,
    habits,
    checkins,
    assets,
    transactions,
    recurringRules,
    goals,
    addTimeBlock,
    addTransaction,
    togglePrivacyBlur,
  } = useOrbitStore();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onOpenChange]);

  const parsed = open && query.trim() ? parseQuickInput(query) : null;

  const handleClose = (nextOpen: boolean) => {
    if (!nextOpen) {
      setQuery('');
      setFeedback(null);
    }
    onOpenChange(nextOpen);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!parsed) return;

    if (parsed.kind === 'transaction') {
      addTransaction(parsed.payload);
      setFeedback(`Eklendi: ${parsed.preview}`);
    } else {
      addTimeBlock(parsed.payload);
      setFeedback(`Eklendi: ${parsed.preview}`);
    }

    setQuery('');
    setTimeout(() => {
      handleClose(false);
    }, 650);
  };

  const goTo = (href: string) => {
    router.push(href);
    handleClose(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-lg p-0 overflow-hidden gap-0">
        <DialogHeader className="sr-only">
          <DialogTitle>Orbit Akıllı Komut Paleti</DialogTitle>
          <DialogDescription>Doğal dilde hızlı görev veya harcama ekle</DialogDescription>
        </DialogHeader>

        {/* Arama / Akıllı Giriş Satırı */}
        <form onSubmit={handleSubmit} className="flex items-center border-b border-border/60 px-3">
          <Search className="h-4 w-4 text-muted-foreground shrink-0 mr-2" />
          <Input
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setFeedback(null);
            }}
            placeholder='Örn: "-250 kahve #yemek" veya "Yarın 15:00 React çalış 2s #yazilim"'
            className="border-0 shadow-none focus-visible:ring-0 h-12 text-sm bg-transparent px-0"
          />
          <kbd className="hidden sm:inline-flex h-5 items-center rounded border bg-muted px-1.5 font-mono text-[10px] text-muted-foreground">
            ESC
          </kbd>
        </form>

        {/* Canlı Ayrıştırıcı Önizlemesi */}
        <div className="p-3 space-y-3 max-h-[65vh] overflow-y-auto">
          {feedback && (
            <div className="p-3 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-xs text-emerald-300 font-medium">
              {feedback}
            </div>
          )}

          {parsed && (
            <button
              type="button"
              onClick={handleSubmit}
              className="w-full text-left p-3 rounded-lg bg-primary/10 border border-primary/30 hover:bg-primary/15 transition-colors flex items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Sparkles className="h-4 w-4 text-primary shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate">{parsed.preview}</p>
                  <p className="text-[11px] text-muted-foreground">
                    Eklemek için Enter tuşuna bas
                  </p>
                </div>
              </div>
              <Badge variant="default" className="text-[10px] shrink-0">
                Enter
              </Badge>
            </button>
          )}

          {/* Kullanım İpuçları */}
          {!query.trim() && (
            <div className="space-y-2">
              <p className="text-[11px] font-medium text-muted-foreground px-2">
                Hızlı Ekleme Örnekleri
              </p>
              <div className="grid gap-1.5">
                {[
                  '-180 kahve #yemek',
                  '+4500 freelance iş #gelir',
                  'Yarın 14:00 algoritma çalış 2s #ders',
                ].map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => setQuery(sample)}
                    className="w-full text-left px-2.5 py-2 rounded-md text-xs text-muted-foreground hover:text-foreground hover:bg-muted/50 flex items-center justify-between"
                  >
                    <span className="font-mono">{sample}</span>
                    <ArrowRight className="h-3.5 w-3.5 opacity-60" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Hızlı Geçiş & Araçlar */}
          <div className="pt-2 border-t border-border/60 space-y-1">
            <p className="text-[11px] font-medium text-muted-foreground px-2 mb-1">
              Sayfalar & Hızlı İşlemler
            </p>
            <button
              type="button"
              onClick={() => goTo('/')}
              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-xs hover:bg-muted/60"
            >
              <LayoutDashboard className="h-3.5 w-3.5 text-muted-foreground" />
              Kokpit (Genel Bakış)
            </button>
            <button
              type="button"
              onClick={() => goTo('/planner')}
              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-xs hover:bg-muted/60"
            >
              <CalendarClock className="h-3.5 w-3.5 text-muted-foreground" />
              Planlama & Odak Modu
            </button>
            <button
              type="button"
              onClick={() => goTo('/habits')}
              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-xs hover:bg-muted/60"
            >
              <Flame className="h-3.5 w-3.5 text-muted-foreground" />
              Alışkanlıklar & Enerji
            </button>
            <button
              type="button"
              onClick={() => goTo('/finance')}
              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-xs hover:bg-muted/60"
            >
              <Wallet className="h-3.5 w-3.5 text-muted-foreground" />
              Birikimler & Nakit Akışı
            </button>
            <button
              type="button"
              onClick={() => {
                togglePrivacyBlur();
                handleClose(false);
              }}
              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-xs hover:bg-muted/60"
            >
              <Eye className="h-3.5 w-3.5 text-muted-foreground" />
              Gizlilik Modunu Aç / Kapat
            </button>
            <button
              type="button"
              onClick={() => {
                exportOrbitJSON({
                  rates,
                  timeBlocks,
                  habits,
                  checkins,
                  assets,
                  transactions,
                  recurringRules,
                  goals,
                });
                handleClose(false);
              }}
              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-xs hover:bg-muted/60"
            >
              <Download className="h-3.5 w-3.5 text-muted-foreground" />
              Tüm Verileri JSON Olarak Yedekle
            </button>
            <button
              type="button"
              onClick={() => {
                exportTimeBlocksICS(timeBlocks);
                handleClose(false);
              }}
              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-xs hover:bg-muted/60"
            >
              <CalendarClock className="h-3.5 w-3.5 text-muted-foreground" />
              Takvimi .ics Olarak Dışa Aktar
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}