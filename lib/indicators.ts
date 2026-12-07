import type { StockCandle } from "./integrations/types";

/**
 * Simple Moving Average over the last `period` closing prices.
 */
export function computeSMA(closes: number[], period: number): number | null {
  if (closes.length < period || period <= 0) return null;
  const slice = closes.slice(closes.length - period);
  const sum = slice.reduce((acc, v) => acc + v, 0);
  return Number((sum / period).toFixed(2));
}

/**
 * Computes rolling SMA series aligned with candles.
 */
export function attachRollingSMA(
  candles: StockCandle[],
  period: number
): StockCandle[] {
  return candles.map((candle, idx) => {
    if (idx + 1 < period) {
      return { ...candle, sma50: null };
    }
    const window = candles.slice(idx + 1 - period, idx + 1);
    const avg = window.reduce((acc, c) => acc + c.close, 0) / period;
    return { ...candle, sma50: Number(avg.toFixed(2)) };
  });
}

/**
 * Wilder's Relative Strength Index (RSI) over `period` (default 14).
 */
export function computeRSI(closes: number[], period: number = 14): number | null {
  if (closes.length <= period || period <= 0) return null;

  let gains = 0;
  let losses = 0;
  for (let i = 1; i <= period; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff >= 0) gains += diff;
    else losses += Math.abs(diff);
  }

  let avgGain = gains / period;
  let avgLoss = losses / period;

  for (let i = period + 1; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    const gain = diff > 0 ? diff : 0;
    const loss = diff < 0 ? Math.abs(diff) : 0;
    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
  }

  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  const rsi = 100 - 100 / (1 + rs);
  return Number(rsi.toFixed(1));
}
