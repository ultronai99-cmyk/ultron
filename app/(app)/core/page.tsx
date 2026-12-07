"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  BellRing,
  CalendarClock,
  CheckCircle2,
  Cpu,
  Mic,
  MicOff,
  PhoneMissed,
  Radio,
  Send,
  TrendingUp,
  Video,
  Volume2,
  VolumeX,
  Wrench,
} from "lucide-react";
import { ApprovalCard } from "@/components/ultron/ApprovalCard";
import { Caption } from "@/components/ultron/Caption";
import { GlassPanel } from "@/components/ultron/GlassPanel";
import { HudBar } from "@/components/ultron/HudBar";
import { StepChip } from "@/components/ultron/StepChip";
import { UltronButton } from "@/components/ultron/UltronButton";
import { UltronCore, type OrbState } from "@/components/ultron/UltronCore";
import {
  useUltron,
  type SpeechLangCode,
} from "@/components/ultron/UltronProvider";
import type { ChatStreamEvent } from "@/lib/integrations/gemini";
import { MOCK_CALENDAR_EVENTS } from "@/lib/integrations/mocks/calendar";
import { MOCK_CALL_LOGS } from "@/lib/integrations/mocks/calls";
import { buildMockStockSnapshot } from "@/lib/integrations/mocks/market";
import { MOCK_CHANNEL_STATS, MOCK_VIDEOS } from "@/lib/integrations/mocks/youtube";
import { cn } from "@/lib/utils";
import {
  splitCompletedSentences,
  useUltronVoice,
} from "@/lib/voice/useUltronVoice";

interface ToolTraceItem {
  tool: string;
  status: "running" | "done" | "error";
  summary?: string;
}

const QUICK_CHIPS = [
  "aajchi mahiti",
  "Channel analytics",
  "Next meeting",
  "Watchlist update",
  "Video idea de",
];

function extractKeywords(text: string): {
  primary: string[];
  secondary: string[];
} {
  const primaryMatches =
    text.match(
      /(?:₹[\d.,]+[KML]?|\+?[\d.,]+%|\b46[\d.,]*K?\b|\b7:00 PM IST\b|\b4:30 PM IST\b|Approval Card|Approve|DEMO MODE|ULTRON AI Note-Taker)/gi
    ) ?? [];
  const secondaryMatches =
    text.match(
      /(?:Beyond The Unknown|RELIANCE\.NS|TCS\.NS|NVDA|Gemini|ElevenLabs|NordVPN|Hostinger India|50-DMA|RSI\(14\)|SMA\(50\/200\)|@AaravSpace)/gi
    ) ?? [];
  return {
    primary: Array.from(new Set(primaryMatches)),
    secondary: Array.from(new Set(secondaryMatches)),
  };
}

export default function CorePage() {
  const {
    integrations,
    settings,
    updateSetting,
    memories,
    pendingApprovals,
    approveAction,
    cancelAction,
    refreshServerState,
    pushToast,
  } = useUltron();

  const geminiStatus = integrations.find((i) => i.id === "gemini");
  const voiceStatus = integrations.find((i) => i.id === "elevenlabs");

  const [manualOrbState, setManualOrbState] = useState<OrbState | null>(null);
  const [inputText, setInputText] = useState("");
  const [userUtterance, setUserUtterance] = useState(
    "Hey Ultron, aaj chi mahiti ani channel status sang"
  );
  const [ultronText, setUltronText] = useState(
    "Namaste om! Aaj chi mahiti tayar aahe midnight mystery var 14 subscriber aahet ani navin vedio aaj 9 PM ist la schedule ahe"
  );
  const [brainMeta, setBrainMeta] = useState<{
    mode: "LIVE" | "DEMO";
    model: string;
  }>({
    mode: geminiStatus?.mode === "LIVE" ? "LIVE" : "DEMO",
    model:
      geminiStatus?.details?.replace("Model: ", "") || "gemini-3.8-flash",
  });
  const [toolTrace, setToolTrace] = useState<ToolTraceItem[]>([]);
  const [history, setHistory] = useState<
    { role: "user" | "assistant"; text: string }[]
  >([]);
  const [isThinking, setIsThinking] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const runCommandRef = useRef<(prompt: string) => Promise<void>>(async () => {});

  const voice = useUltronVoice({
    autoSpeak: settings.autoSpeak,
    wakeWordEnabled: settings.wakeWord,
    voiceSpeed: settings.voiceSpeed,
    speechLang: settings.speechLang,
    onTranscript: (spoken) => {
      void runCommandRef.current(spoken);
    },
    onNotice: (msg, tone) => pushToast(msg, tone),
  });

  const runCommand = async (prompt: string) => {
      const clean = prompt.trim();
      if (!clean) return;
      if (settings.pauseUltron) {
        pushToast(
          "ULTRON is paused · unpause in Settings to execute commands",
          "warning"
        );
        return;
      }

      voice.unlockAudio();
      voice.stopSpeech();
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setManualOrbState(null);
      setUserUtterance(clean);
      setInputText("");
      setUltronText("");
      setToolTrace([]);
      setIsThinking(true);

      let fullReply = "";
      let spokenUpToIndex = 0;

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            message: clean,
            history,
            memories,
            longTermMemory: settings.longTermMemory,
            paused: settings.pauseUltron,
          }),
        });

        if (res.status === 429) {
          const errData = (await res.json().catch(() => ({}))) as {
            error?: string;
          };
          pushToast(
            errData.error ?? "Rate limit reached (429). Please wait a moment.",
            "warning"
          );
          setIsThinking(false);
          return;
        }

        if (!res.ok || !res.body) {
          pushToast(`Chat request failed (${res.status})`, "error");
          setIsThinking(false);
          return;
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed) continue;
            const event = JSON.parse(trimmed) as ChatStreamEvent;

            if (event.type === "meta") {
              setBrainMeta({ mode: event.mode, model: event.model });
            } else if (event.type === "tool_call") {
              setToolTrace((prev) => [
                ...prev,
                { tool: event.tool, status: "running" },
              ]);
            } else if (event.type === "tool_result") {
              setToolTrace((prev) =>
                prev.map((item) =>
                  item.tool === event.tool && item.status === "running"
                    ? {
                        ...item,
                        status: event.ok ? "done" : "error",
                        summary: event.summary,
                      }
                    : item
                )
              );
            } else if (event.type === "approval_required") {
              setToolTrace((prev) =>
                prev.map((item) =>
                  item.status === "running"
                    ? { ...item, status: "done", summary: "Approval required" }
                    : item
                )
              );
              pushToast(`Approval required · ${event.approval.title}`, "warning");
              void refreshServerState();
            } else if (event.type === "text_delta") {
              setIsThinking(false);
              fullReply += event.delta;
              setUltronText(fullReply);

              if (settings.autoSpeak) {
                const { sentences, nextIndex } = splitCompletedSentences(
                  fullReply,
                  spokenUpToIndex
                );
                spokenUpToIndex = nextIndex;
                for (const s of sentences) {
                  voice.enqueueSpeech(s);
                }
              }
            } else if (event.type === "error") {
              pushToast(
                event.message,
                event.statusCode === 429 ? "warning" : "error"
              );
              if (!fullReply) {
                setUltronText(event.message);
              }
            }
          }
        }

        // Flush any remaining trailing sentence fragment to TTS
        if (settings.autoSpeak && fullReply.length > spokenUpToIndex) {
          const remainder = fullReply.slice(spokenUpToIndex).trim();
          if (remainder) {
            voice.enqueueSpeech(remainder);
          }
        }

        if (fullReply.trim()) {
          setHistory((prev) => [
            ...prev.slice(-8),
            { role: "user", text: clean },
            { role: "assistant", text: fullReply.trim() },
          ]);
        }

        void refreshServerState();
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          pushToast("Network error while reaching /api/chat", "error");
        }
      } finally {
        setIsThinking(false);
      }
    };

  useEffect(() => {
    runCommandRef.current = runCommand;
  });

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const derivedOrbState: OrbState = voice.isListening
    ? "listening"
    : isThinking
    ? "thinking"
    : voice.isSpeaking
    ? "speaking"
    : manualOrbState ?? "idle";

  const derivedAudioLevel =
    derivedOrbState === "speaking"
      ? voice.ttsLevel || 0.32
      : derivedOrbState === "listening"
      ? voice.micLevel || 0.22
      : 0;

  const { primary, secondary } = extractKeywords(ultronText);
  const nextMeeting = MOCK_CALENDAR_EVENTS[0];
  const scheduledVideo = MOCK_VIDEOS.find((v) => v.status === "scheduled");
  const latestBrandCall = MOCK_CALL_LOGS[0];
  const topStock = buildMockStockSnapshot("RELIANCE.NS");

  return (
    <div className="space-y-6">
      {/* Hero HUD Core Stage */}
      <GlassPanel className="relative overflow-hidden px-4 py-6 sm:px-8 sm:py-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <StepChip label="PHASE 03 · VOICE" variant="orange" />
            <StepChip
              label={`${brainMeta.mode} · ${brainMeta.model}`}
              variant={brainMeta.mode === "LIVE" ? "success" : "dark"}
            />
            <StepChip
              label={`TTS: ${voiceStatus?.mode ?? "DEMO"}`}
              variant={voiceStatus?.mode === "LIVE" ? "success" : "cyan"}
            />
            {voice.isWakeListening && (
              <StepChip label='LISTENING · "HEY ULTRON"' variant="cyan" />
            )}
          </div>

          <div className="w-full max-w-[220px]">
            <HudBar
              value={pendingApprovals.length > 0 ? 7 : 8}
              max={8}
              segments={8}
              label="ULTRON · CORE"
              rightLabel="01 / 08"
            />
          </div>
        </div>

        {/* Centered Orb + Captions */}
        <div className="flex flex-col items-center text-center">
          <UltronCore
            state={derivedOrbState}
            size={240}
            audioLevel={derivedAudioLevel}
            onClick={() => {
              setManualOrbState(null);
              if (voice.isListening) {
                voice.stopListening();
              } else {
                voice.startListening();
              }
            }}
            label="Tap orb to speak to Ultron"
          />

          <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
            {(["idle", "listening", "thinking", "speaking"] as OrbState[]).map(
              (s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setManualOrbState(s)}
                  className={cn(
                    "rounded-full px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] transition-all cursor-pointer",
                    derivedOrbState === s
                      ? "bg-[#3CC8FF] text-[#060912] font-bold"
                      : "border border-white/15 bg-white/5 text-[var(--muted)] hover:text-white"
                  )}
                >
                  {s}
                </button>
              )
            )}
          </div>

          {/* Live Tool Trace Chips */}
          {toolTrace.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {toolTrace.map((t, idx) => (
                <span
                  key={`${t.tool}-${idx}`}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[10px] uppercase tracking-wider",
                    t.status === "running"
                      ? "border-[#FF7A1A]/60 bg-[#FF7A1A]/15 text-[#FFB067]"
                      : t.status === "error"
                      ? "border-[#DC2626]/60 bg-[#DC2626]/15 text-[#FCA5A5]"
                      : "border-[#22C55E]/40 bg-[#22C55E]/10 text-[#86EFAC]"
                  )}
                >
                  {t.status === "running" ? (
                    <Cpu className="h-3 w-3 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-3 w-3" />
                  )}
                  <Wrench className="h-3 w-3 opacity-75" />
                  {t.tool}
                  {t.summary ? ` · ${t.summary}` : ""}
                </span>
              ))}
            </div>
          )}

          {/* Live Transcript Captions */}
          <div className="mt-4 flex w-full flex-col items-center gap-2.5">
            <Caption
              speaker="YOU"
              text={
                voice.interimTranscript
                  ? `${voice.interimTranscript} …`
                  : userUtterance
              }
              secondaryKeywords={["Ultron", "briefing", "channel", "meeting"]}
            />
            <Caption
              speaker="ULTRON"
              text={
                ultronText ||
                (isThinking ? "Thinking & checking tools..." : "")
              }
              primaryKeywords={primary}
              secondaryKeywords={secondary}
            />
          </div>

          {/* Voice + Wake Word + Mute Controls */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <UltronButton
              variant={voice.isListening ? "secondary" : "primary"}
              onClick={() => {
                setManualOrbState(null);
                if (voice.isListening) {
                  voice.stopListening();
                } else {
                  voice.startListening();
                }
              }}
            >
              {voice.isListening ? (
                <>
                  <MicOff className="h-4 w-4 text-[#DC2626]" />
                  {voice.isRecordingFallback
                    ? "Stop & Transcribe"
                    : "Stop Listening"}
                </>
              ) : (
                <>
                  <Mic className="h-4 w-4" />
                  {voice.speechSupported
                    ? `Speak (${settings.speechLang})`
                    : "Record Voice (STT)"}
                </>
              )}
            </UltronButton>

            <button
              type="button"
              onClick={() => updateSetting("wakeWord", !settings.wakeWord)}
              className={cn(
                "inline-flex h-10 items-center gap-2 rounded-full border px-4 text-xs font-semibold transition-all cursor-pointer",
                settings.wakeWord
                  ? "border-[#3CC8FF] bg-[#3CC8FF]/15 text-[#3CC8FF] shadow-[0_0_20px_rgba(60,200,255,0.22)]"
                  : "border-[var(--border)] bg-white/5 text-[var(--muted)] hover:text-white"
              )}
            >
              <Radio
                className={cn(
                  "h-3.5 w-3.5",
                  settings.wakeWord && "animate-pulse"
                )}
              />
              &quot;Hey Ultron&quot; {settings.wakeWord ? "ON" : "OFF"}
            </button>

            <button
              type="button"
              onClick={() => {
                const next = !settings.autoSpeak;
                updateSetting("autoSpeak", next);
                if (!next) voice.stopSpeech();
              }}
              className={cn(
                "inline-flex h-10 items-center gap-2 rounded-full border px-4 text-xs font-semibold transition-all cursor-pointer",
                settings.autoSpeak
                  ? "border-[var(--border)] bg-white/5 text-white hover:bg-white/10"
                  : "border-[#FF7A1A]/40 bg-[#FF7A1A]/10 text-[#FFB067]"
              )}
              aria-label="Toggle auto-speak"
            >
              {settings.autoSpeak ? (
                <>
                  <Volume2 className="h-4 w-4 text-[#3CC8FF]" />
                  Voice ON
                </>
              ) : (
                <>
                  <VolumeX className="h-4 w-4 text-[#FF7A1A]" />
                  Muted
                </>
              )}
            </button>

            {voice.isSpeaking && (
              <UltronButton
                size="sm"
                variant="destructive"
                onClick={voice.stopSpeech}
              >
                Stop Speaking
              </UltronButton>
            )}

            <div className="inline-flex h-10 items-center gap-1 rounded-full border border-[var(--border)] bg-white/5 p-1">
              {(
                [
                  { code: "en-IN", label: "EN" },
                  { code: "hi-IN", label: "HI" },
                  { code: "mr-IN", label: "MR" },
                ] as { code: SpeechLangCode; label: string }[]
              ).map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => updateSetting("speechLang", lang.code)}
                  className={cn(
                    "rounded-full px-2.5 py-1 font-mono text-[10px] font-bold transition-all cursor-pointer",
                    settings.speechLang === lang.code
                      ? "bg-[#FF7A1A] text-[#060912]"
                      : "text-[var(--muted)] hover:text-white"
                  )}
                  title={`Voice recognition language: ${lang.code}`}
                >
                  {lang.label}
                </button>
              ))}
            </div>
          </div>

          {/* Command Text Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runCommand(inputText);
            }}
            className="mt-4 flex w-full max-w-2xl items-center gap-2 rounded-full border border-[var(--border)] bg-[#060912]/80 p-1.5 pl-4 shadow-inner"
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Ask Ultron in English or Hinglish... (e.g. 'Aaj ka briefing' or 'Reply to comment')"
              className="min-w-0 flex-1 bg-transparent text-sm text-white placeholder:text-[var(--muted)]/70 focus:outline-none"
            />
            <UltronButton
              type="submit"
              size="sm"
              variant="primary"
              disabled={isThinking}
            >
              <Send className="h-3.5 w-3.5" />
              {isThinking ? "Running" : "Send"}
            </UltronButton>
          </form>

          {/* Quick-Action Chips */}
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            {QUICK_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                disabled={isThinking}
                onClick={() => void runCommand(chip)}
                className="rounded-full border border-[var(--border)] bg-white/5 px-3.5 py-1.5 font-heading text-xs font-medium text-[var(--muted)] transition-all hover:border-[#FF7A1A]/60 hover:bg-[#FF7A1A]/15 hover:text-white disabled:opacity-45 cursor-pointer"
              >
                {chip}
              </button>
            ))}
          </div>
        </div>
      </GlassPanel>

      {/* Inline Pending Approval Spotlight */}
      {pendingApprovals.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <span className="font-hud text-[11px] font-bold text-[#FFB067]">
              Action Confirmation Queue
            </span>
            <span className="font-mono text-xs text-[var(--muted)]">
              Risky writes require explicit approval
            </span>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {pendingApprovals.slice(0, 2).map((apr) => (
              <ApprovalCard
                key={apr.id}
                approval={apr}
                onApprove={approveAction}
                onCancel={cancelAction}
              />
            ))}
          </div>
        </div>
      )}

      {/* "Today" Strip of Light Cards */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="font-display text-sm tracking-tight text-gradient-signature sm:text-base">
            TODAY AT A GLANCE
          </h2>
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--muted)]">
            {MOCK_CHANNEL_STATS.name} · IST
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Link href="/meetings" className="group">
            <motion.div
              whileHover={{ y: -3 }}
              className="flex h-full flex-col justify-between rounded-[22px] border border-[#E3E6EF] bg-[#F7F8FC] p-4 text-[#0E1424] shadow-[0_14px_34px_rgba(4,6,13,0.45)]"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#64748B]">
                  Next Meeting
                </span>
                <CalendarClock className="h-4 w-4 text-[#2E6BFF]" />
              </div>
              <div className="mt-3">
                <p className="font-heading text-sm font-bold leading-snug group-hover:text-[#2E6BFF]">
                  {nextMeeting.title}
                </p>
                <p className="mt-1 font-mono text-[11px] text-[#475569]">
                  {nextMeeting.timeLabelIST}
                </p>
              </div>
            </motion.div>
          </Link>

          <Link href="/youtube" className="group">
            <motion.div
              whileHover={{ y: -3 }}
              className="flex h-full flex-col justify-between rounded-[22px] border border-[#E3E6EF] bg-[#F7F8FC] p-4 text-[#0E1424] shadow-[0_14px_34px_rgba(4,6,13,0.45)]"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#64748B]">
                  Scheduled Video
                </span>
                <Video className="h-4 w-4 text-[#FF7A1A]" />
              </div>
              <div className="mt-3">
                <p className="font-heading text-sm font-bold leading-snug line-clamp-2 group-hover:text-[#FF7A1A]">
                  {scheduledVideo?.title ?? "No scheduled upload"}
                </p>
                <p className="mt-1 font-mono text-[11px] text-[#475569]">
                  {scheduledVideo?.publishedAt ?? "Set in YouTube Lab"}
                </p>
              </div>
            </motion.div>
          </Link>

          <Link href="/calls" className="group">
            <motion.div
              whileHover={{ y: -3 }}
              className="flex h-full flex-col justify-between rounded-[22px] border border-[#E3E6EF] bg-[#F7F8FC] p-4 text-[#0E1424] shadow-[0_14px_34px_rgba(4,6,13,0.45)]"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#64748B]">
                  Calls Desk
                </span>
                <PhoneMissed className="h-4 w-4 text-[#FF7A1A]" />
              </div>
              <div className="mt-3">
                <p className="font-heading text-sm font-bold leading-snug group-hover:text-[#2E6BFF]">
                  {latestBrandCall.callerName}
                </p>
                <p className="mt-1 font-mono text-[11px] text-[#475569]">
                  {latestBrandCall.intent} · Callback requested
                </p>
              </div>
            </motion.div>
          </Link>

          <Link href="/stocks" className="group">
            <motion.div
              whileHover={{ y: -3 }}
              className="flex h-full flex-col justify-between rounded-[22px] border border-[#E3E6EF] bg-[#F7F8FC] p-4 text-[#0E1424] shadow-[0_14px_34px_rgba(4,6,13,0.45)]"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#64748B]">
                  Top Watchlist
                </span>
                <TrendingUp className="h-4 w-4 text-[#22C55E]" />
              </div>
              <div className="mt-3">
                <p className="font-heading text-sm font-bold leading-snug">
                  {topStock.ticker}{" "}
                  <span
                    className={
                      topStock.changePct >= 0
                        ? "text-[#16A34A]"
                        : "text-[#DC2626]"
                    }
                  >
                    {topStock.changePct >= 0 ? "+" : ""}
                    {topStock.changePct}%
                  </span>
                </p>
                <p className="mt-1 font-mono text-[11px] text-[#475569]">
                  ₹{topStock.price.toLocaleString("en-IN")} · Research only
                </p>
              </div>
            </motion.div>
          </Link>

          <button
            type="button"
            onClick={() =>
              pendingApprovals.length > 0
                ? pushToast(
                    `${pendingApprovals.length} approval(s) queued above`,
                    "warning"
                  )
                : pushToast("All actions approved & clear", "success")
            }
            className="text-left cursor-pointer"
          >
            <motion.div
              whileHover={{ y: -3 }}
              className="flex h-full flex-col justify-between rounded-[22px] border border-[#E3E6EF] bg-[#F7F8FC] p-4 text-[#0E1424] shadow-[0_14px_34px_rgba(4,6,13,0.45)]"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#64748B]">
                  Pending Approvals
                </span>
                <BellRing className="h-4 w-4 text-[#FF7A1A]" />
              </div>
              <div className="mt-3">
                <p className="font-heading text-2xl font-bold text-[#0E1424]">
                  {pendingApprovals.length}
                </p>
                <p className="mt-0.5 font-mono text-[11px] text-[#475569]">
                  {pendingApprovals.length > 0
                    ? "Tap Approve / Edit above"
                    : "Queue clear"}
                </p>
              </div>
            </motion.div>
          </button>
        </div>
      </section>
    </div>
  );
}
