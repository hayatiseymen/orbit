# Orbit — Kişisel Kontrol Merkezi

[![CI](https://github.com/hayatiseymen/orbit/actions/workflows/ci.yml/badge.svg)](https://github.com/hayatiseymen/orbit/actions/workflows/ci.yml)

Planlama, alışkanlık takibi ve kişisel finans yönetimini tek bir karanlık mod kokpitinde birleştiren **Local-First** ve **PWA** destekli kişisel işletim sistemi.

🔗 **Canlı Demo:** [https://orbit-wheat-five.vercel.app](https://orbit-wheat-five.vercel.app)

---

## Öne Çıkan Özellikler

* **Bento Kokpit (`/`):** Toplam net varlık, gerçekçi aylık serbest bütçe, saat sırasına göre dizili günün blokları, kategori bazlı harcama dağılımı, günlük rutinler, enerji skoru ve akıllı uyarılar.
* **Planlama & Odak (`/planner`):** Zaman bloğu oluşturma/tamamlama, planlanan ve gerçekleşen odak takibi ile Web Audio API (yağmur, beyaz gürültü vb.) destekli tam ekran odak sayacı.
* **Alışkanlıklar & Enerji (`/habits`):** 12 haftalık aktivite ısı haritası (heatmap), son 7 gün hızlı işaretleme, seri (streak) sayacı ve günlük enerji kaydı.
* **Birikimler & Nakit Akışı (`/finance`):**
  * **Canlı Kurlar (`/api/rates`):** USD, EUR ve Gram Altın kurlarını API anahtarı gerektirmeden çeker ve net varlığı anlık günceller.
  * **Güvenli CSV Banka Ekstresi İçe Aktarma:** Banka şifresi istemez; yüklenen `.csv` ekstresini %100 tarayıcı içinde ayrıştırıp otomatik kategorize eder.
  * **Düzenli Ödemeler & Kumbara:** Sabit giderler, kumbara hedefleri ve *"Ne Olurdu?"* 12 aylık gerçekçi varlık projeksiyonu.
* **Doğal Dil Komut Paleti (`Ctrl + K`):** `-250 kahve #yemek` veya `Yarın 15:00 React çalış 2s #yazilim` gibi doğal dil komutlarıyla saniyeler içinde kayıt ekleme.
* **Gizlilik & Veri Taşınabilirliği:** Tek tıkla tüm tutarları maskeleme (`₺ •••••`), JSON tam yedekleme/geri yükleme ve `.ics` takvim dışa aktarma.
* **Mobil & PWA Desteği:** Yüzen mobil alt dock, ortada hızlı ekle (`+`) butonu, telefona kurulabilme (`manifest.ts`) ve Service Worker (`public/sw.js`) ile çevrimdışı açılma desteği.

* **Günlük Kullanım & Veri Bütünlüğü (v1.1):** İşlemlerde tarih ve TL hesap bağlantısı (otomatik bakiye senkronizasyonu), işlem/zaman bloğu/alışkanlık düzenleme pencereleri, global **Geri Al (Undo)** ve **Boş Başla / Demo Modu** ayrımı.
---

## Ekran Görüntüleri

<!-- Canlı siteden görselleri public/screenshots/ klasörüne ekleyince yorum satırını kaldır -->
![Orbit Kokpit](public/screenshots/cockpit.png) 
![Orbit Birikimler](public/screenshots/finance.png) 

---

## Mimari & Güvenlik Yaklaşımı

* **Local-First:** Tüm veriler `Zustand` + `localStorage` üzerinden yalnızca kullanıcının cihazında saklanır. Üyelik gerektirmeden sıfır gecikmeyle çalışır.
* **Tarayıcı İçi İşleme:** Banka ekstreleri (`.csv`) ve yedek dosyaları (`.json`) hiçbir sunucuya gönderilmeden doğrudan tarayıcıda işlenir.
* **Yerel Saat & Doğrulanmış Hesaplama:** Gece yarısı UTC kaymalarını önlemek için yerel tarih yardımcıları, tek merkezi finans motoru ve Vitest birim testleri kullanılır.

---

## Teknoloji Yığını

* **Framework:** Next.js 16 (App Router) & React 19
* **Dil:** TypeScript
* **Stil & UI:** Tailwind CSS v4, shadcn/ui, Lucide React
* **Durum Yönetimi:** Zustand (`persist`)
* **Grafikler:** Recharts
* **Test:** Vitest
* **Ses:** Web Audio API
* **PWA / Offline:** Service Worker (`public/sw.js`) & Web App Manifest
* **CI:** GitHub Actions (`lint`, `test`, `build`)

---

## Kurulum, Test ve Çalıştırma

```bash
git clone https://github.com/hayatiseymen/orbit.git
cd orbit
npm install
npm test
npm run dev