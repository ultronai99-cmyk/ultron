import { attachRollingSMA, computeRSI, computeSMA } from "../../indicators";
import type {
  StockCandle,
  StockNewsItem,
  StockResearchNote,
  StockSnapshot,
} from "../types";

interface SeedTickerConfig {
  ticker: string;
  exchange: StockSnapshot["exchange"];
  name: string;
  currency: StockSnapshot["currency"];
  basePrice: number;
  drift: number;
  volatility: number;
  seedOffset: number;
  news: StockNewsItem[];
}

export const DEFAULT_WATCHLIST_SEEDS: SeedTickerConfig[] = [
  {
    ticker: "RELIANCE.NS",
    exchange: "NSE",
    name: "Reliance Industries Ltd.",
    currency: "INR",
    basePrice: 1265,
    drift: 0.48,
    volatility: 14,
    seedOffset: 11,
    news: [
      {
        id: "rel-1",
        headline: "Jio expands 5G FWA footprint across 180 additional Tier-2 cities",
        source: "Mint Markets",
        publishedAt: "2 hours ago",
      },
      {
        id: "rel-2",
        headline: "New energy gigafactory commissioning remains on Q1 timeline",
        source: "Economic Times",
        publishedAt: "Yesterday",
      },
    ],
  },
  {
    ticker: "TCS.NS",
    exchange: "NSE",
    name: "Tata Consultancy Services",
    currency: "INR",
    basePrice: 3940,
    drift: 0.62,
    volatility: 28,
    seedOffset: 23,
    news: [
      {
        id: "tcs-1",
        headline: "TCS wins multi-year European banking cloud modernization mandate",
        source: "Business Standard",
        publishedAt: "4 hours ago",
      },
      {
        id: "tcs-2",
        headline: "IT index holds steady ahead of US macro payroll commentary",
        source: "Moneycontrol",
        publishedAt: "Yesterday",
      },
    ],
  },
  {
    ticker: "TATAMOTORS.NS",
    exchange: "NSE",
    name: "Tata Motors Ltd.",
    currency: "INR",
    basePrice: 825,
    drift: -0.14,
    volatility: 11,
    seedOffset: 37,
    news: [
      {
        id: "tm-1",
        headline: "EV passenger bookings rise 16% YoY during festive delivery cycle",
        source: "Autocar Pro",
        publishedAt: "5 hours ago",
      },
      {
        id: "tm-2",
        headline: "JLR wholesale volume guidance maintained for FY27",
        source: "Reuters India",
        publishedAt: "2 days ago",
      },
    ],
  },
  {
    ticker: "NVDA",
    exchange: "NASDAQ",
    name: "NVIDIA Corporation",
    currency: "USD",
    basePrice: 132,
    drift: 0.16,
    volatility: 2.6,
    seedOffset: 53,
    news: [
      {
        id: "nvda-1",
        headline: "Hyperscaler capex trackers indicate sustained Blackwell rack demand",
        source: "Bloomberg",
        publishedAt: "3 hours ago",
      },
      {
        id: "nvda-2",
        headline: "Data center networking attach rates climb in latest quarter",
        source: "CNBC",
        publishedAt: "1 day ago",
      },
    ],
  },
  {
    ticker: "AAPL",
    exchange: "NASDAQ",
    name: "Apple Inc.",
    currency: "USD",
    basePrice: 228,
    drift: 0.08,
    volatility: 2.1,
    seedOffset: 71,
    news: [
      {
        id: "aapl-1",
        headline: "India localized assembly share crosses new milestone in Q4",
        source: "Financial Times",
        publishedAt: "6 hours ago",
      },
      {
        id: "aapl-2",
        headline: "Services gross margin stays above 73% benchmark",
        source: "MarketWatch",
        publishedAt: "2 days ago",
      },
    ],
  },
];

function generateCandles(cfg: SeedTickerConfig, count: number = 220): StockCandle[] {
  const raw: StockCandle[] = [];
  const end = new Date("2026-12-05T15:30:00+05:30");
  let price = cfg.basePrice;

  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(end.getTime() - i * 86_400_000);
    const wave =
      Math.sin((i + cfg.seedOffset) * 0.23) * cfg.volatility * 0.55 +
      Math.cos((i + cfg.seedOffset) * 0.09) * cfg.volatility * 0.45;
    const open = Number(price.toFixed(2));
    const close = Number(Math.max(10, price + cfg.drift + wave * 0.25).toFixed(2));
    const spread = Math.abs(wave) * 0.5 + cfg.volatility * 0.22;
    const high = Number((Math.max(open, close) + spread * 0.6).toFixed(2));
    const low = Number(Math.max(5, Math.min(open, close) - spread * 0.55).toFixed(2));
    const volume = Math.round(
      1_400_000 + Math.abs(Math.sin(i + cfg.seedOffset)) * 2_800_000
    );

    raw.push({
      date: d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }),
      open,
      high,
      low,
      close,
      volume,
    });
    price = close;
  }

  return attachRollingSMA(raw, 50);
}

export function buildMockStockSnapshot(tickerInput: string): StockSnapshot {
  const normalized = tickerInput.trim().toUpperCase();
  const matched = DEFAULT_WATCHLIST_SEEDS.find((s) => s.ticker === normalized);
  const cfg: SeedTickerConfig = matched ?? {
    ticker: normalized,
    exchange: normalized.endsWith(".NS")
      ? "NSE"
      : normalized.endsWith(".BO")
      ? "BSE"
      : "NASDAQ",
    name: `${normalized} Equity`,
    currency: normalized.endsWith(".NS") || normalized.endsWith(".BO") ? "INR" : "USD",
    basePrice: 150 + (normalized.charCodeAt(0) % 40) * 12,
    drift: 0.12,
    volatility: 3.4,
    seedOffset: normalized.length * 13,
    news: [
      {
        id: `${normalized}-n1`,
        headline: `${normalized} trading within recent 20-session range in DEMO feed`,
        source: "ULTRON Research Mock",
        publishedAt: "Today",
      },
    ],
  };

  const candles = generateCandles(cfg, 220);
  const closes = candles.map((c) => c.close);
  const latest = candles[candles.length - 1];
  const prev = candles[candles.length - 2];
  const changePct = Number(
    (((latest.close - prev.close) / prev.close) * 100).toFixed(2)
  );

  return {
    mode: "DEMO",
    ticker: cfg.ticker,
    exchange: cfg.exchange,
    name: cfg.name,
    currency: cfg.currency,
    price: latest.close,
    changePct,
    volume: latest.volume,
    sma50: computeSMA(closes, 50),
    sma200: computeSMA(closes, 200),
    rsi14: computeRSI(closes, 14),
    candles: candles.slice(-60),
    news: cfg.news,
  };
}

export function buildNeutralResearchNote(snapshot: StockSnapshot): StockResearchNote {
  const above50 = snapshot.sma50 !== null && snapshot.price > snapshot.sma50;
  const above200 = snapshot.sma200 !== null && snapshot.price > snapshot.sma200;
  const rsi = snapshot.rsi14 ?? 50;

  let trend = "Sideways consolidation near moving averages.";
  if (above50 && above200) {
    trend = `Constructive medium-term structure: price trades above both SMA(50) (${snapshot.sma50}) and SMA(200) (${snapshot.sma200}).`;
  } else if (!above50 && above200) {
    trend = `Pullback within longer-term structure: below SMA(50) (${snapshot.sma50}) while holding above SMA(200) (${snapshot.sma200}).`;
  } else if (!above50 && !above200) {
    trend = `Soft technical posture: trading below SMA(50) (${snapshot.sma50}) and SMA(200) (${snapshot.sma200}).`;
  }

  const recentHigh = Math.max(...snapshot.candles.slice(-20).map((c) => c.high));
  const recentLow = Math.min(...snapshot.candles.slice(-20).map((c) => c.low));

  return {
    ticker: snapshot.ticker,
    trend,
    keyLevels: [
      `20-session range high: ${snapshot.currency === "INR" ? "₹" : "$"}${recentHigh.toFixed(2)}`,
      `20-session range low: ${snapshot.currency === "INR" ? "₹" : "$"}${recentLow.toFixed(2)}`,
      snapshot.sma50 ? `50-DMA reference: ${snapshot.sma50}` : "50-DMA: insufficient history",
    ],
    risks: [
      rsi >= 70
        ? `RSI(14) at ${rsi} sits in elevated territory, increasing mean-reversion risk.`
        : rsi <= 30
        ? `RSI(14) at ${rsi} reflects heavy recent selling pressure and volatility.`
        : `RSI(14) at ${rsi} is neutral; sector rotation or macro prints can shift momentum quickly.`,
      "Earnings revisions, FX swings, or sector regulatory headlines can invalidate technical levels.",
    ],
    whatToWatch: [
      `Daily close relative to the 50-DMA (${snapshot.sma50 ?? "N/A"}) on above-average volume.`,
      "Upcoming quarterly guidance commentary and margin stability.",
    ],
    generatedAtIST: new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    }).format(new Date()),
  };
}
