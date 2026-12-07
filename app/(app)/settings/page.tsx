"use client";

import React, { useState } from "react";
import {
  Activity,
  PauseCircle,
  PlayCircle,
  RefreshCw,
  Shield,
  Volume2,
} from "lucide-react";
import { ScreenCard } from "@/components/ultron/ScreenCard";
import { StepChip } from "@/components/ultron/StepChip";
import { UltronButton } from "@/components/ultron/UltronButton";
import {
  useUltron,
  type SpeechLangCode,
} from "@/components/ultron/UltronProvider";
import type { IntegrationMode } from "@/lib/env";
import { cn } from "@/lib/utils";
import { useUltronVoice } from "@/lib/voice/useUltronVoice";

interface HealthCheckState {
  loading: boolean;
  mode?: IntegrationMode;
  message?: string;
}

export default function SettingsPage() {
  const {
    integrations,
    settings,
    updateSetting,
    actionLog,
    pushToast,
  } = useUltron();

  const [healthResults, setHealthResults] = useState<
    Record<string, HealthCheckState>
  >({});

  const voice = useUltronVoice({
    autoSpeak: true,
    wakeWordEnabled: false,
    voiceSpeed: settings.voiceSpeed,
    speechLang: settings.speechLang,
    onTranscript: () => undefined,
    onNotice: (msg, tone) => pushToast(msg, tone),
  });

  const elevenLabsInfo = integrations.find((i) => i.id === "elevenlabs");

  const handleTestConnection = async (serviceId: string) => {
    setHealthResults((prev) => ({
      ...prev,
      [serviceId]: { loading: true },
    }));
    try {
      const res = await fetch(`/api/health/${serviceId}`);
      const data = (await res.json()) as {
        ok: boolean;
        mode?: IntegrationMode;
        message?: string;
      };
      setHealthResults((prev) => ({
        ...prev,
        [serviceId]: {
          loading: false,
          mode: data.ok ? data.mode : "ERROR",
          message: data.message ?? "Checked",
        },
      }));
      pushToast(data.message ?? `${serviceId} checked`, "success");
    } catch {
      setHealthResults((prev) => ({
        ...prev,
        [serviceId]: {
          loading: false,
          mode: "ERROR",
          message: "Failed to reach /api/health endpoint",
        },
      }));
      pushToast(`Health check failed for ${serviceId}`, "error");
    }
  };

  return (
    <div className="space-y-6">
      <ScreenCard
        urlOrTitle="settings.ultron.local · integrations & safety"
        mode={integrations.some((i) => i.mode === "LIVE") ? "LIVE" : "DEMO"}
        stepLabel="SETTINGS · 08 / 08"
      >
        {/* Big Pause Ultron Kill Switch */}
        <div
          className={cn(
            "mb-6 flex flex-col justify-between gap-4 rounded-2xl border-2 p-4 sm:flex-row sm:items-center",
            settings.pauseUltron
              ? "border-[#DC2626] bg-[#DC2626]/10"
              : "border-[#0E1424]/15 bg-[#060912] text-white"
          )}
        >
          <div className="flex items-start gap-3">
            {settings.pauseUltron ? (
              <PauseCircle className="mt-0.5 h-7 w-7 shrink-0 text-[#DC2626]" />
            ) : (
              <Shield className="mt-0.5 h-7 w-7 shrink-0 text-[#22C55E]" />
            )}
            <div>
              <h2
                className={cn(
                  "font-heading text-base font-bold",
                  settings.pauseUltron ? "text-[#0E1424]" : "text-white"
                )}
              >
                Pause Ultron Master Switch
              </h2>
              <p
                className={cn(
                  "text-xs",
                  settings.pauseUltron ? "text-[#475569]" : "text-[var(--muted)]"
                )}
              >
                Immediately halts all tool calls, outbound callbacks, uploads, and automated actions across the app.
              </p>
            </div>
          </div>

          <UltronButton
            variant={settings.pauseUltron ? "primary" : "destructive"}
            onClick={() =>
              updateSetting("pauseUltron", !settings.pauseUltron)
            }
          >
            {settings.pauseUltron ? (
              <>
                <PlayCircle className="h-4 w-4" />
                Resume Ultron
              </>
            ) : (
              <>
                <PauseCircle className="h-4 w-4" />
                Pause Ultron
              </>
            )}
          </UltronButton>
        </div>

        {/* Integration Cards */}
        <h2 className="font-heading text-base font-bold text-[#0E1424]">
          API & Service Adapters
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {integrations.map((item) => {
            const checked = healthResults[item.id];
            const displayMode = checked?.mode ?? item.mode;
            return (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-[#E3E6EF] bg-white p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-heading text-sm font-bold text-[#0E1424]">
                      {item.name}
                    </h3>
                    <StepChip
                      label={displayMode}
                      variant={
                        displayMode === "LIVE"
                          ? "success"
                          : displayMode === "ERROR"
                          ? "danger"
                          : "orange"
                      }
                    />
                  </div>
                  <p className="mt-1.5 text-xs text-[#475569]">
                    {item.description}
                  </p>
                  {item.details && (
                    <p className="mt-1 font-mono text-[10px] text-[#64748B]">
                      {item.details}
                    </p>
                  )}
                  <div className="mt-2 flex flex-wrap gap-1">
                    {item.envVars.map((envName) => (
                      <code
                        key={envName}
                        className="rounded bg-[#F7F8FC] px-1.5 py-0.5 font-mono text-[10px] text-[#0E1424] border border-[#E3E6EF]"
                      >
                        {envName}
                      </code>
                    ))}
                  </div>
                  {checked?.message && (
                    <p className="mt-2 rounded-lg bg-[#F7F8FC] px-2.5 py-1.5 text-[11px] text-[#0E1424]">
                      {checked.message}
                    </p>
                  )}
                </div>

                <UltronButton
                  size="sm"
                  variant="secondary"
                  className="mt-4 w-full"
                  disabled={checked?.loading}
                  onClick={() => handleTestConnection(item.id)}
                >
                  <RefreshCw
                    className={cn(
                      "h-3.5 w-3.5",
                      checked?.loading && "animate-spin"
                    )}
                  />
                  {checked?.loading ? "Testing..." : "Test Connection"}
                </UltronButton>
              </div>
            );
          })}
        </div>

        {/* Voice Settings + Behavior Toggles */}
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="space-y-3 rounded-2xl border border-[#E3E6EF] bg-white p-4">
            <h3 className="font-heading text-sm font-bold text-[#0E1424]">
              Voice Configuration (ElevenLabs)
            </h3>

            <div className="rounded-xl border border-[#E3E6EF] bg-[#F7F8FC] p-3">
              <div className="font-mono text-[10px] uppercase text-[#64748B]">
                Voice ID (Read-only from env)
              </div>
              <div className="mt-1 font-mono text-xs font-bold text-[#0E1424]">
                {elevenLabsInfo?.mode === "LIVE"
                  ? "Configured via ELEVENLABS_VOICE_ID"
                  : "DEMO-MULTILINGUAL-V2 (set ELEVENLABS_VOICE_ID)"}
              </div>
            </div>

            <label className="block space-y-1.5 text-xs font-medium text-[#475569]">
              <div className="flex justify-between">
                <span>Playback Speed</span>
                <span className="font-mono font-bold text-[#0E1424]">
                  {settings.voiceSpeed.toFixed(1)}x
                </span>
              </div>
              <input
                type="range"
                min="0.8"
                max="1.4"
                step="0.1"
                value={settings.voiceSpeed}
                onChange={(e) =>
                  updateSetting("voiceSpeed", Number(e.target.value))
                }
                className="w-full accent-[#FF7A1A]"
              />
            </label>

            <div className="space-y-1.5 text-xs font-medium text-[#475569]">
              <span>Voice Language (English / Hindi / Marathi)</span>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { code: "en-IN", label: "English + Mix" },
                    { code: "hi-IN", label: "Hindi (hi-IN)" },
                    { code: "mr-IN", label: "Marathi (mr-IN)" },
                  ] as { code: SpeechLangCode; label: string }[]
                ).map((item) => (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => updateSetting("speechLang", item.code)}
                    className={cn(
                      "rounded-xl border px-2.5 py-2 font-mono text-[11px] font-bold transition-all cursor-pointer",
                      settings.speechLang === item.code
                        ? "border-[#FF7A1A] bg-[#FF7A1A]/15 text-[#0E1424]"
                        : "border-[#E3E6EF] bg-[#F7F8FC] text-[#64748B] hover:text-[#0E1424]"
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <UltronButton
              size="sm"
              variant="primary"
              onClick={() => {
                voice.unlockAudio();
                voice.stopSpeech();
                voice.enqueueSpeech(
                  "Namaste Om! Main English, Hindi, aur Marathi — teeno bhasha mein bilkul human jaise baat kar sakta hoon.",
                  true
                );
                pushToast(
                  elevenLabsInfo?.mode === "LIVE"
                    ? "Playing ElevenLabs voice sample"
                    : "Playing browser speech sample (DEMO MODE)",
                  "success"
                );
              }}
            >
              <Volume2 className="h-3.5 w-3.5" />
              {voice.isSpeaking ? "Speaking..." : "Test Voice"}
            </UltronButton>
          </div>

          <div className="space-y-3 rounded-2xl border border-[#E3E6EF] bg-white p-4">
            <h3 className="font-heading text-sm font-bold text-[#0E1424]">
              Safety & Assistant Toggles
            </h3>

            {(
              [
                {
                  key: "allowUploads",
                  title: "Allow YouTube Uploads",
                  desc: "Requests youtube.upload OAuth scope and unlocks Schedule tab.",
                },
                {
                  key: "autoSpeak",
                  title: "Auto-speak Replies",
                  desc: "Speak Ultron answers aloud automatically on the Core screen.",
                },
                {
                  key: "wakeWord",
                  title: 'Wake Word ("Hey Ultron")',
                  desc: "Listen continuously while tab is open for wake phrase.",
                },
              ] as const
            ).map((toggle) => {
              const on = settings[toggle.key];
              return (
                <div
                  key={toggle.key}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#E3E6EF] bg-[#F7F8FC] p-3"
                >
                  <div>
                    <div className="text-xs font-bold text-[#0E1424]">
                      {toggle.title}
                    </div>
                    <div className="text-[11px] text-[#64748B]">
                      {toggle.desc}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => updateSetting(toggle.key, !on)}
                    className={cn(
                      "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer",
                      on ? "bg-[#FF7A1A]" : "bg-[#CBD5E1]"
                    )}
                    aria-label={toggle.title}
                  >
                    <span
                      className={cn(
                        "inline-block h-4 w-4 rounded-full bg-white transition-transform",
                        on ? "translate-x-6" : "translate-x-1"
                      )}
                    />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Action Log */}
        <div className="mt-6 rounded-2xl border border-[#E3E6EF] bg-white p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-[#2E6BFF]" />
              <h3 className="font-heading text-sm font-bold text-[#0E1424]">
                Tool Action Log (Secrets Masked)
              </h3>
            </div>
            <span className="font-mono text-[10px] uppercase text-[#64748B]">
              {actionLog.length} entries
            </span>
          </div>

          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E3E6EF] font-mono text-[10px] uppercase text-[#64748B]">
                  <th className="py-2 pr-3">Time (IST)</th>
                  <th className="py-2 pr-3">Tool</th>
                  <th className="py-2 pr-3">Inputs</th>
                  <th className="py-2 pr-3">Result</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3E6EF]">
                {actionLog.map((entry) => (
                  <tr key={entry.id}>
                    <td className="whitespace-nowrap py-2.5 pr-3 font-mono text-[11px] text-[#64748B]">
                      {entry.timeIST}
                    </td>
                    <td className="whitespace-nowrap py-2.5 pr-3 font-mono font-bold text-[#0E1424]">
                      {entry.tool}
                    </td>
                    <td className="max-w-[240px] truncate py-2.5 pr-3 font-mono text-[11px] text-[#475569]">
                      {entry.inputSummary}
                    </td>
                    <td className="py-2.5 pr-3 text-[#0E1424]">
                      {entry.resultSummary}
                    </td>
                    <td className="py-2.5">
                      <StepChip
                        label={entry.ok ? "OK" : "CANCELLED"}
                        variant={entry.ok ? "success" : "danger"}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </ScreenCard>
    </div>
  );
}
