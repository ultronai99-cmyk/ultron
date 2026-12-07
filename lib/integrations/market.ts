import { isMarketConfigured } from "../env";
import {
  buildMockStockSnapshot,
  buildNeutralResearchNote,
  DEFAULT_WATCHLIST_SEEDS,
} from "./mocks/market";
import type { StockResearchNote, StockSnapshot } from "./types";

export interface MarketAdapter {
  getDefaultTickers(): string[];
  getSnapshot(ticker: string): Promise<StockSnapshot>;
  analyseSnapshot(snapshot: StockSnapshot): Promise<StockResearchNote>;
}

class DemoMarketAdapter implements MarketAdapter {
  getDefaultTickers(): string[] {
    return DEFAULT_WATCHLIST_SEEDS.map((s) => s.ticker);
  }

  async getSnapshot(ticker: string): Promise<StockSnapshot> {
    return buildMockStockSnapshot(ticker);
  }

  async analyseSnapshot(snapshot: StockSnapshot): Promise<StockResearchNote> {
    return buildNeutralResearchNote(snapshot);
  }
}

export function getMarketAdapter(): MarketAdapter {
  if (isMarketConfigured()) {
    return new DemoMarketAdapter();
  }
  return new DemoMarketAdapter();
}
