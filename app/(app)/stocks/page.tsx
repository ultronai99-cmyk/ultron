"use client";

import React, { useEffect, useState } from "react";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  BarChart3,
  Newspaper,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { ScreenCard } from "@/components/ultron/ScreenCard";
import { StepChip } from "@/components/ultron/StepChip";
import { UltronButton } from "@/components/ultron/UltronButton";
import { useUltron } from "@/components/ultron/UltronProvider";
import { getMarketAdapter } from "@/lib/integrations/market";
import type {
  StockResearchNote,
  StockSnapshot,
} from "@/lib/integrations/types";
import { cn, formatCompactNumber } from "@/lib/utils";

export default function StocksPage() {
  const { watchlist, addTicker, removeTicker, pushToast } = useUltron();

  const [selectedTicker, setSelectedTicker] = useState<string>(
    watchlist[0] ?? "RELIANCE.NS"
  );
  const [snapshots, setSnapshots] = useState<Record<string, StockSnapshot>>({});
  const [newTicker, setNewTicker] = useState("");
  const [researchNote, setResearchNote] = useState<StockResearchNote | null>(
    null
  );

  const effectiveTicker = watchlist.includes(selectedTicker)
    ? selectedTicker
    : watchlist[0] ?? "RELIANCE.NS";

  useEffect(() => {
    const adapter = getMarketAdapter();
    void Promise.all(
      watchlist.map(async (t) => [t, await adapter.getSnapshot(t)] as const)
    ).then((entries) => {
      setSnapshots(Object.fromEntries(entries));
    });
  }, [watchlist]);

  const active = snapshots[effectiveTicker];

  const handleAnalyse = async () => {
    if (!active) return;
    const note = await getMarketAdapter().analyseSnapshot(active);
    setResearchNote(note);
    pushToast(`Generated neutral research note for ${active.ticker}`, "success");
  };

  const handleAddTicker = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTicker.trim()) return;
    addTicker(newTicker);
    setSelectedTicker(newTicker.trim().toUpperCase());
    setResearchNote(null);
    setNewTicker("");
  };

  const chartData =
    active?.candles.map((c) => ({
      ...c,
      range: [c.low, c.high] as [number, number],
    })) ?? [];

  const currencySymbol = active?.currency === "INR" ? "₹" : "$";

  return (
    <div className="space-y-6">
      <ScreenCard
        urlOrTitle="research.ultron.local · NSE / BSE / US"
        mode={active?.mode ?? "DEMO"}
        stepLabel="STOCKS · 05 / 08"
        headerRight={<StepChip label="RESEARCH ONLY" variant="cyan" />}
      >
        <div className="grid gap-5 lg:grid-cols-3">
          {/* Editable Watchlist */}
          <div className="space-y-3">
            <form onSubmit={handleAddTicker} className="flex gap-2">
              <input
                type="text"
                value={newTicker}
                onChange={(e) => setNewTicker(e.target.value)}
                placeholder="Add ticker (e.g. INFY.NS, MSFT)"
                className="min-w-0 flex-1 rounded-full border border-[#E3E6EF] bg-white px-3.5 py-2 font-mono text-xs uppercase text-[#0E1424] focus:border-[#2E6BFF] focus:outline-none"
              />
              <UltronButton type="submit" size="sm" variant="primary">
                <Plus className="h-3.5 w-3.5" />
                Add
              </UltronButton>
            </form>

            <div className="space-y-2">
              {watchlist.map((t) => {
                const snap = snapshots[t];
                const isSelected = t === effectiveTicker;
                const sym = snap?.currency === "INR" ? "₹" : "$";
                return (
                  <div
                    key={t}
                    onClick={() => {
                      setSelectedTicker(t);
                      setResearchNote(null);
                    }}
                    className={cn(
                      "flex items-center justify-between rounded-2xl border p-3.5 transition-all cursor-pointer",
                      isSelected
                        ? "border-[#2E6BFF] bg-[#0E1424] text-white shadow-md"
                        : "border-[#E3E6EF] bg-white text-[#0E1424] hover:border-[#2E6BFF]/50"
                    )}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold">
                          {t}
                        </span>
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 font-mono text-[9px]",
                            isSelected
                              ? "bg-white/10 text-[#3CC8FF]"
                              : "bg-[#F7F8FC] text-[#64748B]"
                          )}
                        >
                          {snap?.exchange ?? "NSE"}
                        </span>
                      </div>
                      <p
                        className={cn(
                          "mt-0.5 truncate text-[11px]",
                          isSelected ? "text-[var(--muted)]" : "text-[#64748B]"
                        )}
                      >
                        {snap?.name ?? "Loading..."}
                      </p>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <div className="text-right">
                        <div className="font-heading text-sm font-bold">
                          {snap ? `${sym}${snap.price.toLocaleString("en-IN")}` : "—"}
                        </div>
                        {snap && (
                          <div
                            className={cn(
                              "font-mono text-[11px] font-bold",
                              snap.changePct >= 0
                                ? "text-[#22C55E]"
                                : "text-[#DC2626]"
                            )}
                          >
                            {snap.changePct >= 0 ? "+" : ""}
                            {snap.changePct}%
                          </div>
                        )}
                      </div>
                      {watchlist.length > 1 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeTicker(t);
                          }}
                          className={cn(
                            "rounded-full p-1 transition-colors cursor-pointer",
                            isSelected
                              ? "text-white/50 hover:text-[#DC2626]"
                              : "text-[#94A3B8] hover:text-[#DC2626]"
                          )}
                          aria-label={`Remove ${t}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Selected Ticker Chart + Indicators + AI Research Note */}
          <div className="space-y-4 lg:col-span-2">
            {active && (
              <>
                <div className="rounded-2xl border border-[#E3E6EF] bg-white p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="font-heading text-xl font-bold text-[#0E1424]">
                          {active.ticker}
                        </h2>
                        <StepChip label={active.exchange} variant="dark" />
                      </div>
                      <p className="text-xs text-[#64748B]">{active.name}</p>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <div className="font-heading text-2xl font-bold text-[#0E1424]">
                          {currencySymbol}
                          {active.price.toLocaleString("en-IN")}
                        </div>
                        <div
                          className={cn(
                            "font-mono text-xs font-bold",
                            active.changePct >= 0
                              ? "text-[#16A34A]"
                              : "text-[#DC2626]"
                          )}
                        >
                          {active.changePct >= 0 ? "+" : ""}
                          {active.changePct}% · Vol {formatCompactNumber(active.volume)}
                        </div>
                      </div>

                      <UltronButton variant="primary" onClick={handleAnalyse}>
                        <Sparkles className="h-4 w-4" />
                        Analyse
                      </UltronButton>
                    </div>
                  </div>

                  {/* Code-calculated Technical Indicators */}
                  <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    <div className="rounded-xl border border-[#E3E6EF] bg-[#F7F8FC] p-3">
                      <div className="font-mono text-[10px] uppercase text-[#64748B]">
                        RSI (14)
                      </div>
                      <div className="mt-1 font-heading text-lg font-bold text-[#0E1424]">
                        {active.rsi14 ?? "—"}
                      </div>
                    </div>
                    <div className="rounded-xl border border-[#E3E6EF] bg-[#F7F8FC] p-3">
                      <div className="font-mono text-[10px] uppercase text-[#64748B]">
                        SMA (50)
                      </div>
                      <div className="mt-1 font-heading text-lg font-bold text-[#FF7A1A]">
                        {active.sma50
                          ? `${currencySymbol}${active.sma50}`
                          : "—"}
                      </div>
                    </div>
                    <div className="rounded-xl border border-[#E3E6EF] bg-[#F7F8FC] p-3">
                      <div className="font-mono text-[10px] uppercase text-[#64748B]">
                        SMA (200)
                      </div>
                      <div className="mt-1 font-heading text-lg font-bold text-[#2E6BFF]">
                        {active.sma200
                          ? `${currencySymbol}${active.sma200}`
                          : "—"}
                      </div>
                    </div>
                    <div className="rounded-xl border border-[#E3E6EF] bg-[#F7F8FC] p-3">
                      <div className="font-mono text-[10px] uppercase text-[#64748B]">
                        Volume
                      </div>
                      <div className="mt-1 font-heading text-lg font-bold text-[#0E1424]">
                        {formatCompactNumber(active.volume)}
                      </div>
                    </div>
                  </div>

                  {/* Candles High/Low Range + Close + 50-DMA Line */}
                  <div className="mt-4 h-[240px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E3E6EF" />
                        <XAxis
                          dataKey="date"
                          tick={{ fontSize: 10, fill: "#64748B" }}
                          tickLine={false}
                          axisLine={false}
                          minTickGap={20}
                        />
                        <YAxis
                          domain={["auto", "auto"]}
                          tick={{ fontSize: 10, fill: "#64748B" }}
                          tickLine={false}
                          axisLine={false}
                          width={54}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#0E1424",
                            border: "1px solid rgba(255,255,255,0.14)",
                            borderRadius: "14px",
                            color: "#FFFFFF",
                            fontSize: "12px",
                          }}
                        />
                        <Bar
                          dataKey="range"
                          name="High-Low Candle"
                          fill="#2E6BFF"
                          fillOpacity={0.32}
                          radius={[3, 3, 3, 3]}
                          barSize={6}
                        />
                        <Line
                          type="monotone"
                          dataKey="close"
                          name="Close"
                          stroke="#0E1424"
                          strokeWidth={2}
                          dot={false}
                        />
                        <Line
                          type="monotone"
                          dataKey="sma50"
                          name="50-DMA"
                          stroke="#FF7A1A"
                          strokeWidth={2.2}
                          dot={false}
                        />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Neutral AI Research Note */}
                {researchNote && (
                  <div className="rounded-2xl border border-[#2E6BFF]/35 bg-white p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-heading text-sm font-bold text-[#0E1424]">
                        <Activity className="h-4 w-4 text-[#2E6BFF]" />
                        Neutral Research Note · {researchNote.ticker}
                      </span>
                      <span className="font-mono text-[10px] text-[#64748B]">
                        Computed {researchNote.generatedAtIST} IST
                      </span>
                    </div>

                    <p className="mt-2.5 rounded-xl bg-[#F7F8FC] p-3 text-xs font-medium text-[#0E1424]">
                      <strong>Trend:</strong> {researchNote.trend}
                    </p>

                    <div className="mt-3 grid gap-3 sm:grid-cols-3">
                      <div>
                        <h4 className="font-mono text-[10px] font-bold uppercase text-[#2E6BFF]">
                          Key Levels
                        </h4>
                        <ul className="mt-1 space-y-1 text-xs text-[#475569]">
                          {researchNote.keyLevels.map((k, i) => (
                            <li key={i}>• {k}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <h4 className="font-mono text-[10px] font-bold uppercase text-[#DC2626]">
                          Risks
                        </h4>
                        <ul className="mt-1 space-y-1 text-xs text-[#475569]">
                          {researchNote.risks.map((r, i) => (
                            <li key={i}>• {r}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <h4 className="font-mono text-[10px] font-bold uppercase text-[#FF7A1A]">
                          What to Watch
                        </h4>
                        <ul className="mt-1 space-y-1 text-xs text-[#475569]">
                          {researchNote.whatToWatch.map((w, i) => (
                            <li key={i}>• {w}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                )}

                {/* Recent News Headlines */}
                <div className="rounded-2xl border border-[#E3E6EF] bg-white p-4">
                  <div className="flex items-center gap-2">
                    <Newspaper className="h-4 w-4 text-[#FF7A1A]" />
                    <h3 className="font-heading text-sm font-bold text-[#0E1424]">
                      Recent Headlines
                    </h3>
                  </div>
                  <div className="mt-2.5 space-y-2">
                    {active.news.map((n) => (
                      <div
                        key={n.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E3E6EF] bg-[#F7F8FC] px-3 py-2"
                      >
                        <span className="text-xs font-medium text-[#0E1424]">
                          {n.headline}
                        </span>
                        <span className="font-mono text-[10px] text-[#64748B]">
                          {n.source} · {n.publishedAt}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Permanent Financial Disclaimer Footer */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E3E6EF] bg-white px-4 py-3 text-xs text-[#475569]">
          <span className="inline-flex items-center gap-2 font-mono font-bold uppercase tracking-wider text-[#0E1424]">
            <BarChart3 className="h-4 w-4 text-[#FF7A1A]" />
            Research only · Not financial advice
          </span>
          <span>
            Technical indicators computed deterministically in code. No order execution or broker APIs connected.
          </span>
        </div>
      </ScreenCard>
    </div>
  );
}
