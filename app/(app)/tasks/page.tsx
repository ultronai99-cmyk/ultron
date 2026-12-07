"use client";

import React, { useMemo, useState } from "react";
import {
  CheckSquare,
  Plus,
  Sparkles,
  Square,
  Trash2,
  Volume2,
} from "lucide-react";
import { ScreenCard } from "@/components/ultron/ScreenCard";
import { StepChip } from "@/components/ultron/StepChip";
import { UltronButton } from "@/components/ultron/UltronButton";
import { useUltron } from "@/components/ultron/UltronProvider";
import { MOCK_CALENDAR_EVENTS } from "@/lib/integrations/mocks/calendar";
import { MOCK_CALL_LOGS } from "@/lib/integrations/mocks/calls";
import { buildMockStockSnapshot } from "@/lib/integrations/mocks/market";
import { MOCK_CHANNEL_STATS } from "@/lib/integrations/mocks/youtube";
import { cn } from "@/lib/utils";
import { useUltronVoice } from "@/lib/voice/useUltronVoice";

export default function TasksPage() {
  const { tasks, addTask, toggleTask, deleteTask, watchlist, pushToast, settings } =
    useUltron();

  const [title, setTitle] = useState("");
  const [dueAt, setDueAt] = useState("Today · 8:00 PM IST");
  const [briefingOpen, setBriefingOpen] = useState(true);

  const voice = useUltronVoice({
    autoSpeak: true,
    wakeWordEnabled: false,
    voiceSpeed: settings.voiceSpeed,
    onTranscript: () => undefined,
    onNotice: (msg, tone) => pushToast(msg, tone),
  });

  const openTasks = useMemo(() => tasks.filter((t) => !t.done), [tasks]);

  const briefingScript = useMemo(() => {
    const nextEvt = MOCK_CALENDAR_EVENTS[0];
    const brandCall = MOCK_CALL_LOGS.find((c) => c.intent === "Brand deal");
    const firstTicker = buildMockStockSnapshot(watchlist[0] ?? "RELIANCE.NS");
    return `Good afternoon Om. Beyond The Unknown is currently at ${MOCK_CHANNEL_STATS.subscriberCount.toLocaleString(
      "en-IN"
    )} subscribers with Ep. 149 queued for 7:00 PM IST. Your next meeting is "${
      nextEvt.title
    }" (${nextEvt.timeLabelIST}). On the calls desk, ${
      brandCall?.callerName ?? "a sponsor"
    } requested a callback regarding a brand integration. Watchlist check (research only): ${
      firstTicker.ticker
    } is at ${firstTicker.currency === "INR" ? "₹" : "$"}${
      firstTicker.price
    } (${firstTicker.changePct >= 0 ? "+" : ""}${
      firstTicker.changePct
    }%). You have ${openTasks.length} open task(s) on your queue today.`;
  }, [openTasks.length, watchlist]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addTask(title, dueAt, "manual");
    setTitle("");
  };

  return (
    <div className="space-y-6">
      <ScreenCard
        urlOrTitle="tasks.ultron.local · daily briefing"
        mode="LOCAL"
        stepLabel="TASKS · 07 / 08"
      >
        <div className="grid gap-5 lg:grid-cols-5">
          {/* Task Queue */}
          <div className="space-y-4 lg:col-span-3">
            <form
              onSubmit={handleAdd}
              className="grid gap-2 rounded-2xl border border-[#E3E6EF] bg-white p-3 sm:grid-cols-12"
            >
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Add a creator task..."
                className="rounded-xl border border-[#E3E6EF] bg-[#F7F8FC] px-3 py-2 text-sm text-[#0E1424] sm:col-span-6"
              />
              <input
                type="text"
                value={dueAt}
                onChange={(e) => setDueAt(e.target.value)}
                placeholder="Due time (IST)"
                className="rounded-xl border border-[#E3E6EF] bg-[#F7F8FC] px-3 py-2 text-xs font-mono text-[#0E1424] sm:col-span-4"
              />
              <UltronButton
                type="submit"
                size="md"
                variant="primary"
                className="sm:col-span-2"
              >
                <Plus className="h-4 w-4" />
                Add
              </UltronButton>
            </form>

            <div className="space-y-2.5">
              {tasks.map((task) => (
                <div
                  key={task.id}
                  className={cn(
                    "flex items-center justify-between gap-3 rounded-2xl border border-[#E3E6EF] bg-white p-3.5 transition-opacity",
                    task.done && "opacity-60"
                  )}
                >
                  <button
                    type="button"
                    onClick={() => toggleTask(task.id)}
                    className="flex min-w-0 flex-1 items-start gap-3 text-left cursor-pointer"
                  >
                    {task.done ? (
                      <CheckSquare className="mt-0.5 h-5 w-5 shrink-0 text-[#22C55E]" />
                    ) : (
                      <Square className="mt-0.5 h-5 w-5 shrink-0 text-[#FF7A1A]" />
                    )}
                    <div className="min-w-0">
                      <p
                        className={cn(
                          "text-sm font-semibold text-[#0E1424]",
                          task.done && "line-through"
                        )}
                      >
                        {task.title}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] text-[#64748B]">
                          {task.dueAt}
                        </span>
                        <StepChip
                          label={task.source}
                          variant={
                            task.source === "meeting"
                              ? "cyan"
                              : task.source === "chat"
                              ? "orange"
                              : "dark"
                          }
                        />
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => deleteTask(task.id)}
                    className="rounded-full p-1.5 text-[#94A3B8] hover:bg-[#FEE2E2] hover:text-[#DC2626] cursor-pointer"
                    aria-label="Delete task"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Daily Briefing Generator */}
          <div className="lg:col-span-2">
            <div className="rounded-2xl border border-[#E3E6EF] bg-[#060912] p-5 text-white shadow-[0_18px_48px_rgba(4,6,13,0.4)]">
              <div className="flex items-center justify-between gap-2">
                <span className="font-heading text-base font-bold text-gradient-signature">
                  Daily Briefing
                </span>
                <StepChip label="5 SOURCES" variant="orange" />
              </div>

              <p className="mt-1 font-mono text-[10px] uppercase tracking-widest text-[var(--muted)]">
                Calendar + YouTube + Calls + Watchlist + Tasks
              </p>

              {briefingOpen && (
                <p className="mt-4 rounded-2xl border border-white/10 bg-white/5 p-3.5 text-xs leading-relaxed text-[#F7F8FC]">
                  {briefingScript}
                </p>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                <UltronButton
                  size="sm"
                  variant="primary"
                  onClick={() => {
                    voice.unlockAudio();
                    setBriefingOpen(true);
                    if (voice.isSpeaking) {
                      voice.stopSpeech();
                    } else {
                      voice.enqueueSpeech(briefingScript, true);
                    }
                  }}
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  {voice.isSpeaking ? "Stop Briefing" : "Speak Briefing"}
                </UltronButton>
                <UltronButton
                  size="sm"
                  variant="glass"
                  onClick={() => {
                    setBriefingOpen(true);
                    pushToast("Refreshed briefing from all 5 modules", "success");
                  }}
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#3CC8FF]" />
                  Regenerate
                </UltronButton>
              </div>
            </div>
          </div>
        </div>
      </ScreenCard>
    </div>
  );
}
