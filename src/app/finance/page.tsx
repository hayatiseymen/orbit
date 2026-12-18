'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Coins,
  Download,
  FileSpreadsheet,
  Pencil,
  PiggyBank,
  Plus,
  RefreshCw,
  Repeat,
  ShieldCheck,
  Sparkles,
  Trash2,
  TrendingUp,
  Upload,
  Wallet,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useOrbitStore } from '@/store/useOrbitStore';
import {
  calculateFinanceSummary,
  calculateNetWorthTRY,
  formatTRY,
  getTimeRangeLabel,
  getLocalDateStr,
} from '@/lib/alerts';
import { downloadSampleBankCSV, parseBankStatementCSV } from '@/lib/csv-import';
import { AssetType, CurrencyCode, Transaction } from '@/types';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const emptySubscribe = () => () => {};

const ASSET_LABELS: Record<AssetType, string> = {
  cash: 'Nakit / Banka',
  fx: 'Döviz',
  gold: 'Altın',
  investment: 'Yatırım / Fon',
};

const ASSET_COLORS: Record<AssetType, string> = {
  cash: '#10b981',
  fx: '#3b82f6',
  gold: '#f59e0b',
  investment: '#8b5cf6',
};

const CURRENCY_SYMBOL: Record<CurrencyCode, string> = {
  TRY: '₺',
  USD: '$',
  EUR: '€',
  XAU: 'gr',
};

function FinanceContent() {
  const csvInputRef = useRef<HTMLInputElement>(null);

  const {
    privacyBlur,
    timeRange,
    rates,
    ratesUpdatedAt,
    assets,
    transactions,
    recurringRules,
    goals,
    updateRate,
    setLiveRates,
    addAsset,
    deleteAsset,
    addTransaction,
    addTransactionsBulk,
    updateTransaction,
    deleteTransaction,
    addRecurringRule,
    deleteRecurringRule,
    addSavingsGoal,
    contributeGoal,
    deleteSavingsGoal,
  } = useOrbitStore();

  const [rateLoading, setRateLoading] = useState(false);
  const [rateError, setRateError] = useState<string | null>(null);
  const [csvMessage, setCsvMessage] = useState<string | null>(null);

  const [assetName, setAssetName] = useState('');
  const [assetType, setAssetType] = useState<AssetType>('cash');
  const [assetCurrency, setAssetCurrency] = useState<CurrencyCode>('TRY');
  const [assetAmount, setAssetAmount] = useState('');

  const [txType, setTxType] = useState<'income' | 'expense'>('expense');
  const [txCategory, setTxCategory] = useState('Yemek');
  const [txAmount, setTxAmount] = useState('');
  const [txDesc, setTxDesc] = useState('');
  const [txDate, setTxDate] = useState(() => getLocalDateStr());
  const [txAccountId, setTxAccountId] = useState<string>('none');
  const [txFilter, setTxFilter] = useState<'all' | 'income' | 'expense'>('all');

  const [editingTxId, setEditingTxId] = useState<string | null>(null);
  const [editType, setEditType] = useState<'income' | 'expense'>('expense');
  const [editCategory, setEditCategory] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editAccountId, setEditAccountId] = useState<string>('none');

  const [recTitle, setRecTitle] = useState('');
  const [recType, setRecType] = useState<'income' | 'expense'>('expense');
  const [recCategory, setRecCategory] = useState('Abonelik');
  const [recAmount, setRecAmount] = useState('');
  const [recDay, setRecDay] = useState('15');

  const [goalTitle, setGoalTitle] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [extraMonthlySave, setExtraMonthlySave] = useState(2000);

  const fetchLiveRates = useCallback(async () => {
    setRateLoading(true);
    setRateError(null);
    try {
      const res = await fetch('/api/rates');
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Kur alınamadı');
      }
      setLiveRates(data.rates, data.date);
    } catch {
      setRateError('Canlı kura ulaşılamadı, manuel değerler kullanılıyor.');
    } finally {
      setRateLoading(false);
    }
  }, [setLiveRates]);

  useEffect(() => {
    if (ratesUpdatedAt) return;
    let active = true;
    fetch('/api/rates')
      .then((res) => res.json())
      .then((data) => {
        if (active && data?.ok && data.rates) {
          setLiveRates(data.rates, data.date);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [ratesUpdatedAt, setLiveRates]);

  const tryAccounts = assets.filter((a) => a.currency === 'TRY');
  const assetNameMap = new Map(assets.map((a) => [a.id, a.name]));

  const effectiveTxAccountId =
    txAccountId !== 'none' && tryAccounts.some((a) => a.id === txAccountId)
      ? txAccountId
      : 'none';

  const effectiveEditAccountId =
    editAccountId !== 'none' && tryAccounts.some((a) => a.id === editAccountId)
      ? editAccountId
      : 'none';

  // Ortak finans özeti (Kokpit ile birebir aynı hesaplama)
  const netWorth = calculateNetWorthTRY(assets, rates);
  const summary = calculateFinanceSummary({ transactions, recurringRules, timeRange });
  const rangeLabel = getTimeRangeLabel(timeRange);

  // Varlık dağılımı grafiği (TL bazında)
  const assetChartData = (Object.keys(ASSET_LABELS) as AssetType[])
    .map((type) => {
      const value = assets
        .filter((a) => a.assetType === type)
        .reduce((s, a) => s + a.amount * (rates[a.currency] ?? 1), 0);
      return {
        type,
        name: ASSET_LABELS[type],
        value: Math.round(value),
        color: ASSET_COLORS[type],
      };
    })
    .filter((d) => d.value > 0);

  // Gerçekçi 12 Aylık Projeksiyon (sadece düzenli gelir - sabit gider - değişken aylık harcama)
  const baseMonthlySave = Math.max(0, summary.realisticMonthlySavings);
  const projectionData = Array.from({ length: 13 }, (_, month) => ({
    month: month === 0 ? 'Bugün' : `${month}. Ay`,
    mevcut: Math.round(netWorth + baseMonthlySave * month),
    hedef: Math.round(netWorth + (baseMonthlySave + extraMonthlySave) * month),
  }));

  // Kumbara hedefleri arasında bölüştürülmüş aylık tasarruf
  const activeGoalsCount = goals.filter((g) => g.currentAmount < g.targetAmount).length;
  const perGoalMonthlySave =
    activeGoalsCount > 0 && baseMonthlySave > 0 ? baseMonthlySave / activeGoalsCount : 0;

  const handleAddAsset = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(assetAmount);
    if (!assetName.trim() || !num || num <= 0) return;
    addAsset({
      name: assetName.trim(),
      assetType,
      currency: assetCurrency,
      amount: num,
    });
    setAssetName('');
    setAssetAmount('');
  };

  const handleAddTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(txAmount);
    if (!txCategory.trim() || !num || num <= 0) return;
    addTransaction({
      type: txType,
      category: txCategory.trim(),
      amount: num,
      description: txDesc.trim() || undefined,
      txDate: txDate || getLocalDateStr(),
      accountId: effectiveTxAccountId === 'none' ? undefined : effectiveTxAccountId,
    });
    setTxAmount('');
    setTxDesc('');
  };

  const openEditTransaction = (tx: Transaction) => {
    setEditingTxId(tx.id);
    setEditType(tx.type);
    setEditCategory(tx.category);
    setEditAmount(String(tx.amount));
    setEditDesc(tx.description ?? '');
    setEditDate(tx.txDate);
    setEditAccountId(tx.accountId ?? 'none');
  };

  const handleSaveEditTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTxId) return;
    const num = Number(editAmount);
    if (!editCategory.trim() || !num || num <= 0) return;

    updateTransaction(editingTxId, {
      type: editType,
      category: editCategory.trim(),
      amount: num,
      description: editDesc.trim() || undefined,
      txDate: editDate || getLocalDateStr(),
      accountId: effectiveEditAccountId === 'none' ? undefined : effectiveEditAccountId,
    });
    setEditingTxId(null);
  };

  const handleCSVUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseBankStatementCSV(String(reader.result ?? ''));
      if (parsed.length === 0) {
        setCsvMessage('Dosyada uygun işlem satırı bulunamadı. Format: Tarih;Açıklama;Tutar');
      } else {
        addTransactionsBulk(parsed);
        setCsvMessage(`${parsed.length} banka işlemi güvenle tarayıcıda işlendi ve eklendi.`);
      }
    };
    reader.readAsText(file, 'UTF-8');
    e.target.value = '';
  };

  const handleAddRecurring = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(recAmount);
    const day = Math.min(31, Math.max(1, Number(recDay) || 1));
    if (!recTitle.trim() || !num || num <= 0) return;
    addRecurringRule({
      title: recTitle.trim(),
      type: recType,
      category: recCategory.trim() || 'Genel',
      amount: num,
      dayOfMonth: day,
      isActive: true,
    });
    setRecTitle('');
    setRecAmount('');
  };

  const handleAddGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(goalTarget);
    if (!goalTitle.trim() || !num || num <= 0) return;
    addSavingsGoal({
      title: goalTitle.trim(),
      targetAmount: num,
      currentAmount: 0,
    });
    setGoalTitle('');
    setGoalTarget('');
  };

  // Seçili zaman aralığına göre filtrelenmiş ve tarihe göre yeniden eskiye sıralı işlemler
  const filteredTransactions = summary.periodTransactions.filter((t) =>
    txFilter === 'all' ? true : t.type === txFilter
  );

  return (
    <div className="space-y-6">
      <input
        ref={csvInputRef}
        type="file"
        accept=".csv,text/csv"
        className="hidden"
        onChange={handleCSVUpload}
      />

      {/* Başlık + Canlı Kur Yenileme */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Birikimler & Nakit Akışı</h2>
          <p className="text-sm text-muted-foreground">
            Canlı kurlarla net varlığını ve tarayıcı içi banka ekstrelerini yönet ({rangeLabel}).
          </p>
        </div>
        <div className="flex items-center gap-2">
          {ratesUpdatedAt && (
            <Badge variant="outline" className="text-xs gap-1.5 py-1">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Canlı Kur ({ratesUpdatedAt})
            </Badge>
          )}
          <Button
            size="sm"
            variant="outline"
            onClick={fetchLiveRates}
            disabled={rateLoading}
            className="gap-1.5 text-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${rateLoading ? 'animate-spin' : ''}`} />
            Kurları Güncelle
          </Button>
        </div>
      </div>

      {rateError && (
        <div className="text-xs text-amber-400 bg-amber-500/10 border border-amber-500/30 rounded-lg px-3 py-2">
          {rateError}
        </div>
      )}

      {/* Üst 4 KPI Kartı */}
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
              {assets.length} hesap (TL, döviz, altın, fon)
            </p>
          </CardContent>
        </Card>

        <Card className="bg-card/60">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Gelir ({rangeLabel})
            </CardTitle>
            <ArrowDownLeft className="h-4 w-4 text-blue-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatTRY(summary.periodIncome, privacyBlur)}
            </div>
            <p className="text-xs text-emerald-400 mt-1">
              %{summary.periodSavingsRate} dönem tasarruf oranı
            </p>
          </CardContent>
        </Card>

        <Card className="bg-card/60">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Harcama ({rangeLabel})
            </CardTitle>
            <ArrowUpRight className="h-4 w-4 text-rose-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatTRY(summary.periodExpense, privacyBlur)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Dönem net: {formatTRY(summary.periodNet, privacyBlur)}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-card/60">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Aylık Serbest Bütçe
            </CardTitle>
            <Repeat className="h-4 w-4 text-amber-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatTRY(summary.realisticMonthlySavings, privacyBlur)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Sabit ({formatTRY(summary.recurringExpense, privacyBlur)}) + değişken gider sonrası
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Sekmeli Ana Alan */}
      <Tabs defaultValue="assets" className="space-y-4">
        <TabsList className="grid w-full grid-cols-2 sm:w-auto sm:inline-grid sm:grid-cols-4">
          <TabsTrigger value="assets">Varlıklar & Kur</TabsTrigger>
          <TabsTrigger value="transactions">Nakit Akışı & Ekstre</TabsTrigger>
          <TabsTrigger value="recurring">Düzenli Ödemeler</TabsTrigger>
          <TabsTrigger value="goals">Kumbara & Projeksiyon</TabsTrigger>
        </TabsList>

        {/* 1. SEKME: VARLIKLAR & KUR */}
        <TabsContent value="assets" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-5 bg-card/60">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Coins className="h-4 w-4 text-amber-400" />
                  Portföy Dağılımı
                </CardTitle>
                <CardDescription>Tüm varlıkların canlı TL karşılığı</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={assetChartData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={52}
                        outerRadius={80}
                        paddingAngle={4}
                      >
                        {assetChartData.map((entry) => (
                          <Cell key={entry.type} fill={entry.color} />
                        ))}
                      </Pie>
                      <RechartsTooltip
                        formatter={(val) => formatTRY(Number(val ?? 0), privacyBlur)}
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

                <div className="space-y-2">
                  {assetChartData.map((d) => {
                    const pct = netWorth > 0 ? Math.round((d.value / netWorth) * 100) : 0;
                    return (
                      <div key={d.type} className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-2 text-muted-foreground">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: d.color }}
                          />
                          {d.name} (%{pct})
                        </span>
                        <span className="font-medium">{formatTRY(d.value, privacyBlur)}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="pt-4 border-t border-border/60 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-medium text-muted-foreground">
                      Anlık Kur Çarpanları (TL)
                    </p>
                    <span className="text-[11px] text-emerald-400">Otomatik + Düzenlenebilir</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(['USD', 'EUR', 'XAU'] as CurrencyCode[]).map((cur) => (
                      <div key={cur} className="space-y-1">
                        <label className="text-[11px] text-muted-foreground">
                          {cur === 'XAU' ? 'Gr Altın' : cur}
                        </label>
                        <Input
                          type="number"
                          step="0.01"
                          value={rates[cur]}
                          onChange={(e) => updateRate(cur, Number(e.target.value))}
                          className="h-8 text-xs"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="lg:col-span-7 space-y-6">
              <Card className="bg-card/60">
                <CardHeader>
                  <CardTitle className="text-base">Hesaplarım & Varlıklarım</CardTitle>
                  <CardDescription>Tüm nakit, döviz, altın ve yatırım kalemlerin</CardDescription>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  {assets.map((asset) => {
                    const tryVal = asset.amount * (rates[asset.currency] ?? 1);
                    return (
                      <div
                        key={asset.id}
                        className="flex items-center justify-between p-3 rounded-lg border border-border/60 bg-background/50"
                      >
                        <div>
                          <p className="text-sm font-medium">{asset.name}</p>
                          <div className="flex items-center gap-2 mt-0.5 text-xs text-muted-foreground">
                            <Badge variant="secondary" className="text-[10px]">
                              {ASSET_LABELS[asset.assetType]}
                            </Badge>
                            <span>
                              {privacyBlur
                                ? '••••'
                                : `${asset.amount.toLocaleString('tr-TR')} ${CURRENCY_SYMBOL[asset.currency]}`}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="text-sm font-semibold">
                            {formatTRY(tryVal, privacyBlur)}
                          </span>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => deleteAsset(asset.id)}
                            className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>

              <Card className="bg-card/60">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Plus className="h-4 w-4 text-emerald-400" />
                    Yeni Varlık Ekle
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleAddAsset} className="grid gap-3 sm:grid-cols-2">
                    <Input
                      placeholder="Örn: Euro Birikim / BIST Fon"
                      value={assetName}
                      onChange={(e) => setAssetName(e.target.value)}
                    />
                    <Input
                      type="number"
                      step="0.01"
                      placeholder="Miktar (Örn: 250)"
                      value={assetAmount}
                      onChange={(e) => setAssetAmount(e.target.value)}
                    />
                    <Select
                      value={assetType}
                      onValueChange={(v) => setAssetType(v as AssetType)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="cash">Nakit / Banka</SelectItem>
                        <SelectItem value="fx">Döviz</SelectItem>
                        <SelectItem value="gold">Altın</SelectItem>
                        <SelectItem value="investment">Yatırım / Fon</SelectItem>
                      </SelectContent>
                    </Select>
                    <Select
                      value={assetCurrency}
                      onValueChange={(v) => setAssetCurrency(v as CurrencyCode)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="TRY">TL (₺)</SelectItem>
                        <SelectItem value="USD">Dolar ($)</SelectItem>
                        <SelectItem value="EUR">Euro (€)</SelectItem>
                        <SelectItem value="XAU">Gram Altın (gr)</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button type="submit" className="sm:col-span-2">
                      Varlığı Portföye Ekle
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        {/* 2. SEKME: NAKİT AKIŞI & GÜVENLİ BANKA EKSTRESİ */}
        <TabsContent value="transactions" className="space-y-6">
          <Card className="bg-card/60 border-emerald-500/25">
            <CardContent className="pt-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <FileSpreadsheet className="h-4 w-4 text-emerald-400" />
                  <h3 className="text-sm font-semibold">Güvenli Banka Ekstresi İçe Aktar (.csv)</h3>
                  <Badge variant="outline" className="text-[10px] gap-1 text-emerald-400 border-emerald-500/40">
                    <ShieldCheck className="h-3 w-3" />
                    %100 Tarayıcı İçi
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  Banka şifresi istemez. İndirdiğin CSV ekstresi sunucuya gönderilmeden cihazında ayrıştırılıp otomatik kategorize edilir.
                </p>
                {csvMessage && (
                  <p className="text-xs text-emerald-400 font-medium pt-1">{csvMessage}</p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={downloadSampleBankCSV}
                  className="text-xs gap-1.5"
                >
                  <Download className="h-3.5 w-3.5" />
                  Örnek Ekstre İndir
                </Button>
                <Button
                  size="sm"
                  onClick={() => csvInputRef.current?.click()}
                  className="text-xs gap-1.5"
                >
                  <Upload className="h-3.5 w-3.5" />
                  CSV Ekstre Yükle
                </Button>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-4 bg-card/60 h-fit">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Plus className="h-4 w-4 text-emerald-400" />
                  Yeni Gelir / Gider
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleAddTransaction} className="space-y-3.5">
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      type="button"
                      variant={txType === 'expense' ? 'default' : 'outline'}
                      onClick={() => setTxType('expense')}
                      className="text-xs"
                    >
                      Gider (-)
                    </Button>
                    <Button
                      type="button"
                      variant={txType === 'income' ? 'default' : 'outline'}
                      onClick={() => setTxType('income')}
                      className="text-xs"
                    >
                      Gelir (+)
                    </Button>
                  </div>

                  <Input
                    placeholder="Kategori (Örn: Yemek, Freelance)"
                    value={txCategory}
                    onChange={(e) => setTxCategory(e.target.value)}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      type="number"
                      step="0.01"
                      placeholder="Tutar (₺)"
                      value={txAmount}
                      onChange={(e) => setTxAmount(e.target.value)}
                    />
                    <Input
                      type="date"
                      value={txDate}
                      onChange={(e) => setTxDate(e.target.value)}
                    />
                  </div>
                  <Select value={effectiveTxAccountId} onValueChange={setTxAccountId}>
                    <SelectTrigger>
                      <SelectValue placeholder="TL Hesabı (opsiyonel)" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Hesap bağlama (bakiyeyi etkileme)</SelectItem>
                      {tryAccounts.map((acc) => (
                        <SelectItem key={acc.id} value={acc.id}>
                          {acc.name} ({formatTRY(acc.amount, privacyBlur)})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input
                    placeholder="Açıklama (opsiyonel)"
                    value={txDesc}
                    onChange={(e) => setTxDesc(e.target.value)}
                  />
                  <Button type="submit" className="w-full">
                    İşlemi Kaydet
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card className="lg:col-span-8 bg-card/60">
              <CardHeader className="flex flex-row items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base">Son İşlemler ({rangeLabel})</CardTitle>
                  <CardDescription>
                    {filteredTransactions.length} kayıt • yeniden eskiye sıralı
                  </CardDescription>
                </div>
                <div className="flex items-center gap-1 bg-muted/50 p-1 rounded-lg">
                  {(['all', 'income', 'expense'] as const).map((f) => (
                    <button
                      key={f}
                      onClick={() => setTxFilter(f)}
                      className={`px-2.5 py-1 rounded-md text-xs transition-colors ${
                        txFilter === f
                          ? 'bg-background text-foreground shadow-sm'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {f === 'all' ? 'Tümü' : f === 'income' ? 'Gelir' : 'Gider'}
                    </button>
                  ))}
                </div>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {filteredTransactions.length === 0 ? (
                  <p className="text-xs text-muted-foreground text-center py-8">
                    Seçili aralıkta ({rangeLabel}) işlem kaydı bulunmuyor.
                  </p>
                ) : (
                  filteredTransactions.map((tx) => {
                    const linkedAccountName = tx.accountId
                      ? assetNameMap.get(tx.accountId)
                      : undefined;

                    return (
                      <div
                        key={tx.id}
                        className="flex items-center justify-between p-3 rounded-lg border border-border/60 bg-background/50 gap-2"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 ${
                              tx.type === 'income'
                                ? 'bg-emerald-500/15 text-emerald-400'
                                : 'bg-rose-500/15 text-rose-400'
                            }`}
                          >
                            {tx.type === 'income' ? (
                              <ArrowDownLeft className="h-4 w-4" />
                            ) : (
                              <ArrowUpRight className="h-4 w-4" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium truncate">
                              {tx.description || tx.category}
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                              <span>
                                {tx.category} • {tx.txDate}
                              </span>
                              {linkedAccountName && (
                                <Badge variant="secondary" className="text-[10px] py-0 h-4">
                                  {linkedAccountName}
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <span
                            className={`text-sm font-semibold mr-1 ${
                              tx.type === 'income' ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {tx.type === 'income' ? '+' : '-'}
                            {formatTRY(tx.amount, privacyBlur)}
                          </span>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => openEditTransaction(tx)}
                            aria-label="İşlemi düzenle"
                            className="h-8 w-8 text-muted-foreground hover:text-foreground"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => deleteTransaction(tx.id)}
                            aria-label="İşlemi sil"
                            className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    );
                  })
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* 3. SEKME: DÜZENLİ GELİR & SABİT GİDERLER */}
        <TabsContent value="recurring" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-4 bg-card/60 h-fit">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Repeat className="h-4 w-4 text-amber-400" />
                  Yeni Düzenli Kural
                </CardTitle>
                <CardDescription>Her ay tekrar eden gelir veya abonelik ekle</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleAddRecurring} className="space-y-3.5">
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      type="button"
                      variant={recType === 'expense' ? 'default' : 'outline'}
                      onClick={() => setRecType('expense')}
                      className="text-xs"
                    >
                      Sabit Gider
                    </Button>
                    <Button
                      type="button"
                      variant={recType === 'income' ? 'default' : 'outline'}
                      onClick={() => setRecType('income')}
                      className="text-xs"
                    >
                      Düzenli Gelir
                    </Button>
                  </div>
                  <Input
                    placeholder="Başlık (Örn: Spotify / Burs)"
                    value={recTitle}
                    onChange={(e) => setRecTitle(e.target.value)}
                  />
                  <Input
                    placeholder="Kategori"
                    value={recCategory}
                    onChange={(e) => setRecCategory(e.target.value)}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      type="number"
                      placeholder="Tutar (₺)"
                      value={recAmount}
                      onChange={(e) => setRecAmount(e.target.value)}
                    />
                    <Input
                      type="number"
                      min={1}
                      max={31}
                      placeholder="Ayın günü"
                      value={recDay}
                      onChange={(e) => setRecDay(e.target.value)}
                    />
                  </div>
                  <Button type="submit" className="w-full">
                    Kuralı Ekle
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card className="lg:col-span-8 bg-card/60">
              <CardHeader>
                <CardTitle className="text-base">Aylık Düzenli Akış</CardTitle>
                <CardDescription>
                  Düzenli gelir: {formatTRY(summary.recurringIncome, privacyBlur)} • Sabit gider:{' '}
                  {formatTRY(summary.recurringExpense, privacyBlur)}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {recurringRules.map((rule) => (
                  <div
                    key={rule.id}
                    className="flex items-center justify-between p-3 rounded-lg border border-border/60 bg-background/50"
                  >
                    <div>
                      <p className="text-sm font-medium">{rule.title}</p>
                      <p className="text-xs text-muted-foreground">
                        Her ayın {rule.dayOfMonth}. günü • {rule.category}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span
                        className={`text-sm font-semibold ${
                          rule.type === 'income' ? 'text-emerald-400' : 'text-amber-400'
                        }`}
                      >
                        {rule.type === 'income' ? '+' : '-'}
                        {formatTRY(rule.amount, privacyBlur)}
                      </span>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => deleteRecurringRule(rule.id)}
                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* 4. SEKME: KUMBARA HEDEFLERİ & GERÇEKÇİ 12 AYLIK PROJEKSİYON */}
        <TabsContent value="goals" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-8 space-y-4">
              {goals.map((goal) => {
                const pct = Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100));
                const remaining = Math.max(0, goal.targetAmount - goal.currentAmount);
                const estMonths =
                  perGoalMonthlySave > 0 ? Math.ceil(remaining / perGoalMonthlySave) : null;

                return (
                  <Card key={goal.id} className="bg-card/60">
                    <CardContent className="pt-5 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="font-semibold text-sm flex items-center gap-2">
                            <PiggyBank className="h-4 w-4 text-emerald-400" />
                            {goal.title}
                          </h3>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {remaining === 0
                              ? 'Hedef tamamlandı!'
                              : estMonths
                              ? `${activeGoalsCount} hedefe eşit payla tahmini ${estMonths} ay (${formatTRY(Math.round(perGoalMonthlySave), privacyBlur)}/ay)`
                              : 'Aylık serbest bütçe artıya geçince süre hesaplanır'}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => contributeGoal(goal.id, 1000)}
                            className="h-7 text-xs"
                          >
                            +1.000 ₺
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => deleteSavingsGoal(goal.id)}
                            className="h-7 w-7 text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">
                          {formatTRY(goal.currentAmount, privacyBlur)} /{' '}
                          {formatTRY(goal.targetAmount, privacyBlur)}
                        </span>
                        <span className="font-semibold">%{pct}</span>
                      </div>
                      <Progress value={pct} className="h-2" />
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            <Card className="lg:col-span-4 bg-card/60 h-fit">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Plus className="h-4 w-4 text-emerald-400" />
                  Yeni Kumbara Hedefi
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleAddGoal} className="space-y-3.5">
                  <Input
                    placeholder="Örn: Japonya Seyahati / Yeni Klavye"
                    value={goalTitle}
                    onChange={(e) => setGoalTitle(e.target.value)}
                  />
                  <Input
                    type="number"
                    placeholder="Hedef Tutar (₺)"
                    value={goalTarget}
                    onChange={(e) => setGoalTarget(e.target.value)}
                  />
                  <Button type="submit" className="w-full">
                    Hedef Oluştur
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>

          <Card className="bg-card/60">
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-violet-400" />
                    &ldquo;Ne Olurdu?&rdquo; 12 Aylık Varlık Projeksiyonu
                  </CardTitle>
                  <CardDescription>
                    Düzenli baz ({formatTRY(baseMonthlySave, privacyBlur)}/ay) üstüne ekstra{' '}
                    <strong className="text-foreground">
                      {formatTRY(extraMonthlySave, privacyBlur)}
                    </strong>{' '}
                    eklersen 1 yıl sonunda:{' '}
                    <strong className="text-emerald-400">
                      {formatTRY(projectionData[12].hedef, privacyBlur)}
                    </strong>{' '}
                    (ekstrasız: {formatTRY(projectionData[12].mevcut, privacyBlur)})
                  </CardDescription>
                </div>
                <Badge variant="outline" className="w-fit gap-1.5">
                  <TrendingUp className="h-3.5 w-3.5 text-emerald-400" />+
                  {formatTRY(extraMonthlySave * 12, privacyBlur)} / yıl fark
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-4">
                <span className="text-xs text-muted-foreground shrink-0">Ekstra Aylık:</span>
                <input
                  type="range"
                  min={500}
                  max={25000}
                  step={500}
                  value={extraMonthlySave}
                  onChange={(e) => setExtraMonthlySave(Number(e.target.value))}
                  className="w-full accent-primary h-1.5 cursor-pointer"
                />
                <span className="text-xs font-semibold w-24 text-right shrink-0">
                  {formatTRY(extraMonthlySave, privacyBlur)}
                </span>
              </div>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={projectionData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                    <XAxis dataKey="month" stroke="#71717a" fontSize={11} />
                    <YAxis
                      stroke="#71717a"
                      fontSize={11}
                      tickFormatter={(v) => (privacyBlur ? '••' : `${Math.round(v / 1000)}k`)}
                    />
                    <RechartsTooltip
                      formatter={(val, name) => [
                        formatTRY(Number(val ?? 0), privacyBlur),
                        name === 'hedef' ? 'Ekstra Birikimle' : 'Düzenli Hızla',
                      ]}
                      contentStyle={{
                        backgroundColor: '#18181b',
                        border: '1px solid #27272a',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="hedef"
                      stroke="#10b981"
                      fill="#10b981"
                      fillOpacity={0.18}
                      strokeWidth={2}
                    />
                    <Area
                      type="monotone"
                      dataKey="mevcut"
                      stroke="#3b82f6"
                      fill="#3b82f6"
                      fillOpacity={0.1}
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* İşlem Düzenleme Penceresi */}
      <Dialog
        open={editingTxId !== null}
        onOpenChange={(open) => {
          if (!open) setEditingTxId(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>İşlemi Düzenle</DialogTitle>
            <DialogDescription>
              Tutar, tür veya bağlı TL hesabı değişirse hesap bakiyesi otomatik güncellenir.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveEditTransaction} className="space-y-3.5">
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant={editType === 'expense' ? 'default' : 'outline'}
                onClick={() => setEditType('expense')}
                className="text-xs"
              >
                Gider (-)
              </Button>
              <Button
                type="button"
                variant={editType === 'income' ? 'default' : 'outline'}
                onClick={() => setEditType('income')}
                className="text-xs"
              >
                Gelir (+)
              </Button>
            </div>
            <Input
              placeholder="Kategori"
              value={editCategory}
              onChange={(e) => setEditCategory(e.target.value)}
            />
            <div className="grid grid-cols-2 gap-2">
              <Input
                type="number"
                step="0.01"
                placeholder="Tutar (₺)"
                value={editAmount}
                onChange={(e) => setEditAmount(e.target.value)}
              />
              <Input
                type="date"
                value={editDate}
                onChange={(e) => setEditDate(e.target.value)}
              />
            </div>
            <Select value={effectiveEditAccountId} onValueChange={setEditAccountId}>
              <SelectTrigger>
                <SelectValue placeholder="TL Hesabı (opsiyonel)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Hesap bağlama (bakiyeyi etkileme)</SelectItem>
                {tryAccounts.map((acc) => (
                  <SelectItem key={acc.id} value={acc.id}>
                    {acc.name} ({formatTRY(acc.amount, privacyBlur)})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              placeholder="Açıklama (opsiyonel)"
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
            />
            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingTxId(null)}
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

export default function FinancePage() {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (!mounted) return null;
  return <FinanceContent />;
}