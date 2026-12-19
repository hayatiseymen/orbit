'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  AlertTriangle,
  Bell,
  Calendar,
  CalendarClock,
  Download,
  Eye,
  EyeOff,
  Flame,
  Info,
  LayoutDashboard,
  MoreHorizontal,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Undo2,
  Upload,
  Wallet,
  X,
} from 'lucide-react';
import { useOrbitStore } from '@/store/useOrbitStore';
import type { OrbitBackupPayload } from '@/lib/export';
import { getSmartAlerts } from '@/lib/alerts';
import { exportOrbitJSON, exportTimeBlocksICS, validateOrbitBackup } from '@/lib/export';
import { TimeRange } from '@/types';
import { CommandPalette } from '@/components/layout/CommandPalette';
import { OrbitLogo } from '@/components/layout/OrbitLogo';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';

const emptySubscribe = () => () => {};

const NAV_ITEMS = [
  { href: '/', label: 'Kokpit', shortLabel: 'Kokpit', icon: LayoutDashboard },
  { href: '/planner', label: 'Planlama & Odak', shortLabel: 'Plan', icon: CalendarClock },
  { href: '/habits', label: 'Alışkanlıklar', shortLabel: 'Rutin', icon: Flame },
  { href: '/finance', label: 'Birikimler', shortLabel: 'Finans', icon: Wallet },
];

const RANGES: { value: TimeRange; label: string }[] = [
  { value: 'day', label: 'Bugün' },
  { value: 'week', label: 'Hafta' },
  { value: 'month', label: 'Ay' },
  { value: 'year', label: 'Yıl' },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [cmdOpen, setCmdOpen] = useState(false);
  const [clearDialogOpen, setClearDialogOpen] = useState(false);
  const [demoDialogOpen, setDemoDialogOpen] = useState(false);
  const [pendingImport, setPendingImport] = useState<OrbitBackupPayload | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const {
    isDemoMode,
    privacyBlur,
    togglePrivacyBlur,
    timeRange,
    setTimeRange,
    rates,
    transactions,
    recurringRules,
    habits,
    checkins,
    assets,
    goals,
    timeBlocks,
    undoItem,
    undoLastDelete,
    clearUndo,
    importBackup,
    clearAllData,
    resetDemoData,
  } = useOrbitStore();

  useEffect(() => {
    if (!undoItem) return;
    const timer = setTimeout(() => {
      clearUndo();
    }, 6000);
    return () => clearTimeout(timer);
  }, [undoItem, clearUndo]);

  useEffect(() => {
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  }, []);

  const alerts = mounted
    ? getSmartAlerts({ transactions, recurringRules, habits, timeBlocks })
    : [];

  const modeLabel = mounted
    ? isDemoMode
      ? 'Demo Modu'
      : 'Kişisel Veri'
    : 'Local-First';

  const demoActionLabel =
    mounted && !isDemoMode ? 'Demo Verilerini Yükle' : 'Demo Verilerini Sıfırla';

  const handleExportJSON = () => {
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
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = validateOrbitBackup(String(reader.result ?? ''));
      if (result.ok) {
        setPendingImport(result.payload);
      } else {
        setImportError(result.error);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleConfirmImport = () => {
    if (pendingImport) importBackup(pendingImport);
    setPendingImport(null);
  };

  const handleConfirmDemo = () => {
    resetDemoData();
    setDemoDialogOpen(false);
  };

  const handleConfirmClearAll = () => {
    clearAllData();
    setClearDialogOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-background text-foreground overflow-x-hidden">
      {/* Gizli JSON Yükleme Inputu */}
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json"
        className="hidden"
        onChange={handleImportFile}
      />

      {/* Masaüstü Sol Menü */}
      <aside className="hidden md:flex w-64 flex-col border-r border-border/60 bg-card/40 backdrop-blur-sm p-4">
        <div className="flex items-center gap-2.5 px-2 py-2 mb-6">
          <OrbitLogo className="h-9 w-9 shrink-0 shadow-sm" />
          <div>
            <h1 className="font-semibold tracking-tight leading-none">Orbit</h1>
            <p className="text-xs text-muted-foreground mt-1">Kişisel Kontrol Merkezi</p>
          </div>
        </div>

        <nav className="space-y-1 flex-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="pt-4 border-t border-border/60 space-y-1.5">
          <div className="flex items-center justify-between px-2 pb-1 text-xs text-muted-foreground">
            <span>Veri Modu</span>
            <Badge variant="secondary" className="text-[11px]">
              {modeLabel}
            </Badge>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleExportJSON}
            className="w-full justify-start text-xs text-muted-foreground hover:text-foreground h-8"
          >
            <Download className="h-3.5 w-3.5 mr-2" />
            JSON Yedek İndir
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            className="w-full justify-start text-xs text-muted-foreground hover:text-foreground h-8"
          >
            <Upload className="h-3.5 w-3.5 mr-2" />
            JSON Yedek Yükle
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => exportTimeBlocksICS(timeBlocks)}
            className="w-full justify-start text-xs text-muted-foreground hover:text-foreground h-8"
          >
            <Calendar className="h-3.5 w-3.5 mr-2" />
            Takvimi Dışa Aktar (.ics)
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setDemoDialogOpen(true)}
            className="w-full justify-start text-xs text-muted-foreground hover:text-foreground h-8"
          >
            <RotateCcw className="h-3.5 w-3.5 mr-2" />
            {demoActionLabel}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setClearDialogOpen(true)}
            className="w-full justify-start text-xs text-destructive/80 hover:text-destructive hover:bg-destructive/10 h-8"
          >
            <Trash2 className="h-3.5 w-3.5 mr-2" />
            Boş Başla (Tümünü Temizle)
          </Button>
        </div>
      </aside>

      {/* Sağ Ana İçerik Alanı */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Üst Bar */}
        <header className="sticky top-0 z-30 h-14 md:h-16 border-b border-border/60 bg-background/80 backdrop-blur-xl px-3.5 md:px-6 flex items-center justify-between gap-2">
          {/* Sol: Mobilde Orbit Logo + Masaüstünde Zaman Ölçeği */}
          <div className="flex items-center gap-2.5 min-w-0">
            <Link href="/" className="flex md:hidden items-center gap-2 shrink-0">
              <OrbitLogo className="h-8 w-8 shrink-0" />
              <span className="font-semibold text-sm tracking-tight">Orbit</span>
            </Link>

            <div className="hidden sm:flex items-center gap-1 bg-muted/50 p-1 rounded-lg">
              {RANGES.map((r) => (
                <button
                  key={r.value}
                  onClick={() => setTimeRange(r.value)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                    timeRange === r.value
                      ? 'bg-background text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          {/* Sağ: Hızlı Arama (Ctrl+K), Gizlilik Modu, Bildirimler ve Mobil Araçlar */}
          <div className="flex items-center gap-1.5 md:gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCmdOpen(true)}
              className="hidden md:flex items-center gap-2 text-muted-foreground text-xs h-8"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Hızlı ekle...</span>
              <kbd className="pointer-events-none inline-flex h-5 select-none items-center rounded border bg-muted px-1.5 font-mono text-[10px]">
                Ctrl K
              </kbd>
            </Button>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant={privacyBlur ? 'default' : 'outline'}
                  size="icon"
                  className="h-8 w-8"
                  onClick={togglePrivacyBlur}
                >
                  {privacyBlur ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                {privacyBlur ? 'Tutarları Göster' : 'Gizlilik Modu (Tutarları Gizle)'}
              </TooltipContent>
            </Tooltip>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon" className="h-8 w-8 relative">
                  <Bell className="h-4 w-4" />
                  {alerts.length > 0 && (
                    <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center">
                      {alerts.length}
                    </span>
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80">
                <DropdownMenuLabel className="flex items-center justify-between">
                  <span>Akıllı Uyarılar</span>
                  <Badge variant="outline" className="text-[10px]">
                    {alerts.length} aktif
                  </Badge>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {alerts.length === 0 ? (
                  <div className="p-4 text-center text-xs text-muted-foreground">
                    Her şey yolunda, bekleyen uyarı yok.
                  </div>
                ) : (
                  alerts.map((alert) => (
                    <DropdownMenuItem
                      key={alert.id}
                      className="flex items-start gap-2.5 p-3 cursor-default"
                    >
                      {alert.severity === 'info' ? (
                        <Info className="h-4 w-4 text-blue-400 shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle
                          className={`h-4 w-4 shrink-0 mt-0.5 ${
                            alert.severity === 'critical' ? 'text-red-400' : 'text-amber-400'
                          }`}
                        />
                      )}
                      <div className="space-y-0.5">
                        <p className="text-xs font-medium leading-none">{alert.title}</p>
                        <p className="text-xs text-muted-foreground">{alert.message}</p>
                      </div>
                    </DropdownMenuItem>
                  ))
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Mobil Araçlar Menüsü (JSON / ICS / Sıfırla / Boş Başla) */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon" className="h-8 w-8 md:hidden">
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="flex items-center justify-between text-xs">
                  <span>Veri & Yedekleme</span>
                  <Badge variant="secondary" className="text-[10px]">
                    {modeLabel}
                  </Badge>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleExportJSON} className="text-xs gap-2">
                  <Download className="h-3.5 w-3.5" />
                  JSON Yedek İndir
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => fileInputRef.current?.click()}
                  className="text-xs gap-2"
                >
                  <Upload className="h-3.5 w-3.5" />
                  JSON Yedek Yükle
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => exportTimeBlocksICS(timeBlocks)}
                  className="text-xs gap-2"
                >
                  <Calendar className="h-3.5 w-3.5" />
                  Takvimi Dışa Aktar (.ics)
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => setDemoDialogOpen(true)} className="text-xs gap-2">
                  <RotateCcw className="h-3.5 w-3.5" />
                  {demoActionLabel}
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => setClearDialogOpen(true)}
                  className="text-xs gap-2 text-destructive focus:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Boş Başla (Tümünü Temizle)
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Sayfa İçeriği */}
        <main className="flex-1 p-3.5 md:p-6 pb-28 md:pb-6 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Global Geri Al (Undo) Bildirimi */}
      {undoItem && (
        <div className="fixed bottom-24 md:bottom-6 right-4 left-4 md:left-auto z-50 flex justify-center md:justify-end pointer-events-none">
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-auto flex items-center gap-3 rounded-xl border border-border/80 bg-card/95 backdrop-blur-xl px-4 py-2.5 shadow-2xl shadow-black/40 max-w-md"
          >
            <span className="text-xs sm:text-sm font-medium truncate">
              {undoItem.label}
            </span>
            <Button
              size="sm"
              variant="secondary"
              onClick={undoLastDelete}
              className="h-7 px-2.5 text-xs gap-1.5 shrink-0"
            >
              <Undo2 className="h-3.5 w-3.5" />
              Geri Al
            </Button>
            <button
              type="button"
              onClick={clearUndo}
              aria-label="Bildirimi kapat"
              className="text-muted-foreground hover:text-foreground p-1 rounded-md transition-colors"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Tüm Verileri Temizle Onay Penceresi */}
      <Dialog open={clearDialogOpen} onOpenChange={setClearDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Tüm verileri temizleyip boş başla?</DialogTitle>
            <DialogDescription>
              Mevcut tüm işlemler, varlıklar, zaman blokları, alışkanlıklar ve birikim
              hedefleri silinecek. İstersen önce JSON yedek alabilir veya daha sonra
              Demo Verilerini Yükle seçeneğini kullanabilirsin.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setClearDialogOpen(false)}>
              Vazgeç
            </Button>
            <Button variant="destructive" onClick={handleConfirmClearAll}>
              Evet, Boş Başla
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Demo Verisi Onay Penceresi */}
      <Dialog open={demoDialogOpen} onOpenChange={setDemoDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Demo verileri yüklensin mi?</DialogTitle>
            <DialogDescription>
              Mevcut tüm verilerin silinip yerine örnek demo verileri yazılacak. Bu işlem
              geri alınamaz; istersen önce JSON yedek alabilirsin.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setDemoDialogOpen(false)}>
              Vazgeç
            </Button>
            <Button variant="destructive" onClick={handleConfirmDemo}>
              Evet, Demo Verilerini Yükle
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* JSON Yedek Yükleme Onay Penceresi */}
      <Dialog open={pendingImport !== null} onOpenChange={(open) => !open && setPendingImport(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Yedek yüklensin mi?</DialogTitle>
            <DialogDescription>
              Mevcut tüm verilerin silinip yerine yedek dosyasındaki veriler yazılacak. Bu
              işlem geri alınamaz.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setPendingImport(null)}>
              Vazgeç
            </Button>
            <Button variant="destructive" onClick={handleConfirmImport}>
              Evet, Yedeği Yükle
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Geçersiz Yedek Hata Penceresi */}
      <Dialog open={importError !== null} onOpenChange={(open) => !open && setImportError(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Yedek yüklenemedi</DialogTitle>
            <DialogDescription>
              {importError} Mevcut verilerine dokunulmadı.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button onClick={() => setImportError(null)}>Tamam</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Premium Yüzen Mobil Alt Dock */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-40 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 pointer-events-none">
        <nav className="pointer-events-auto mx-auto max-w-md rounded-2xl border border-border/70 bg-card/85 backdrop-blur-2xl shadow-2xl shadow-black/50 px-2 py-1.5 grid grid-cols-5 items-center">
          {NAV_ITEMS.slice(0, 2).map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl text-[10px] font-medium transition-all active:scale-95 ${
                  active ? 'text-foreground bg-muted/70' : 'text-muted-foreground'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'text-emerald-400' : ''}`} />
                <span>{item.shortLabel}</span>
              </Link>
            );
          })}

          {/* Orta Hızlı Ekle Butonu */}
          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              aria-label="Hızlı Ekle"
              className="h-11 w-11 -mt-5 rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/25 flex items-center justify-center transition-transform active:scale-90 ring-4 ring-background"
            >
              <Plus className="h-5 w-5" />
            </button>
          </div>

          {NAV_ITEMS.slice(2, 4).map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl text-[10px] font-medium transition-all active:scale-95 ${
                  active ? 'text-foreground bg-muted/70' : 'text-muted-foreground'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'text-emerald-400' : ''}`} />
                <span>{item.shortLabel}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Akıllı Komut Paleti */}
      <CommandPalette open={cmdOpen} onOpenChange={setCmdOpen} />
    </div>
  );
}