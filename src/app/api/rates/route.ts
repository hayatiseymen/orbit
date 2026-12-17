import { NextResponse } from 'next/server';

const TROY_OUNCE_IN_GRAMS = 31.1034768;

const ENDPOINTS = [
  'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/try.min.json',
  'https://latest.currency-api.pages.dev/v1/currencies/try.min.json',
];

interface RawRatesResponse {
  date?: string;
  try?: {
    usd?: number;
    eur?: number;
    xau?: number;
  };
}

export async function GET() {
  for (const url of ENDPOINTS) {
    try {
      const res = await fetch(url, { next: { revalidate: 1800 } });
      if (!res.ok) continue;

      const data = (await res.json()) as RawRatesResponse;
      const usdPerTry = data.try?.usd;
      const eurPerTry = data.try?.eur;
      const xauPerTry = data.try?.xau;

      if (!usdPerTry || !eurPerTry || !xauPerTry) continue;

      const usdTry = Number((1 / usdPerTry).toFixed(2));
      const eurTry = Number((1 / eurPerTry).toFixed(2));
      const gramGoldTry = Number((1 / xauPerTry / TROY_OUNCE_IN_GRAMS).toFixed(0));

      return NextResponse.json({
        ok: true,
        date: data.date ?? new Date().toISOString().split('T')[0],
        rates: {
          TRY: 1,
          USD: usdTry,
          EUR: eurTry,
          XAU: gramGoldTry,
        },
      });
    } catch {
      // Birinci CDN yanıt vermezse yedek adrese geç
    }
  }

  return NextResponse.json(
    { ok: false, error: 'Canlı kur verisi alınamadı.' },
    { status: 502 }
  );
}