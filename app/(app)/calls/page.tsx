"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  PhoneCall,
  PhoneForwarded,
  PhoneIncoming,
  Radio,
  ShieldCheck,
} from "lucide-react";
import { ApprovalCard } from "@/components/ultron/ApprovalCard";
import { ScreenCard } from "@/components/ultron/ScreenCard";
import { StepChip } from "@/components/ultron/StepChip";
import { UltronButton } from "@/components/ultron/UltronButton";
import { useUltron } from "@/components/ultron/UltronProvider";
import { getCallsAdapter } from "@/lib/integrations/calls";
import type { CallRecord, ReceptionistSettings } from "@/lib/integrations/types";

const WAVE_BARS = [18, 34, 52, 28, 64, 44, 24, 58, 38, 46, 26, 54, 30, 42];

export default function CallsPage() {
  const {
    pendingApprovals,
    queueApproval,
    approveAction,
    cancelAction,
    pushToast,
  } = useUltron();

  const [calls, setCalls] = useState<CallRecord[]>([]);
  const [receptionist, setReceptionist] =
    useState<ReceptionistSettings | null>(null);
  const [liveCallActive, setLiveCallActive] = useState(false);

  useEffect(() => {
    const adapter = getCallsAdapter();
    void adapter.listCalls().then(setCalls);
    void adapter.getReceptionistSettings().then(setReceptionist);
  }, []);

  const handleRequestCallback = (call: CallRecord) => {
    queueApproval({
      tool: "start_callback",
      title: "Start Outbound Callback",
      summary: `Place AI-assisted call back to ${call.callerName} (${call.callerNumber})`,
      payload: {
        callerName: call.callerName,
        callerNumber: call.callerNumber,
        context: call.summary,
      },
    });
  };

  const handleSaveReceptionist = (e: React.FormEvent) => {
    e.preventDefault();
    pushToast("Receptionist greeting & rules saved (DEMO)", "success");
  };

  const callApprovals = pendingApprovals.filter(
    (a) => a.tool === "start_callback"
  );

  return (
    <div className="space-y-6">
      <ScreenCard
        urlOrTitle="voice.ultron.local · vapi + twilio"
        mode="DEMO"
        stepLabel="CALLS · 04 / 08"
        headerRight={
          <UltronButton
            size="sm"
            variant={liveCallActive ? "destructive" : "secondary"}
            onClick={() => setLiveCallActive((v) => !v)}
          >
            <Radio className="h-3.5 w-3.5" />
            {liveCallActive ? "End Demo Call" : "Simulate Live Call"}
          </UltronButton>
        }
      >
        {/* Live Call Card with Animated Waveform */}
        {liveCallActive && (
          <div className="mb-5 rounded-2xl border border-[#3CC8FF]/45 bg-[#060912] p-5 text-white shadow-[0_14px_38px_rgba(60,200,255,0.2)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#22C55E]/20 text-[#22C55E]">
                  <PhoneIncoming className="h-5 w-5 animate-pulse" />
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-heading text-sm font-bold">
                      Incoming Call · Brand Partnerships Desk
                    </span>
                    <StepChip label="LIVE AUDIO" variant="success" />
                  </div>
                  <p className="font-mono text-xs text-[var(--muted)]">
                    ULTRON AI Receptionist speaking · +91 98112 •••• 76
                  </p>
                </div>
              </div>

              {/* Animated Waveform */}
              <div className="flex h-10 items-center gap-1" aria-hidden="true">
                {WAVE_BARS.map((height, idx) => (
                  <motion.span
                    key={idx}
                    className="w-1.5 rounded-full bg-gradient-to-t from-[#FF7A1A] to-[#3CC8FF]"
                    animate={{
                      height: [
                        `${Math.max(12, height * 0.35)}%`,
                        `${height}%`,
                        `${Math.max(14, height * 0.45)}%`,
                      ],
                    }}
                    transition={{
                      duration: 0.65 + (idx % 4) * 0.14,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {callApprovals.length > 0 && (
          <div className="mb-5 space-y-2.5">
            {callApprovals.map((apr) => (
              <ApprovalCard
                key={apr.id}
                approval={apr}
                onApprove={approveAction}
                onCancel={cancelAction}
              />
            ))}
          </div>
        )}

        <div className="grid gap-5 lg:grid-cols-3">
          {/* Call Log */}
          <div className="space-y-3 lg:col-span-2">
            <h2 className="font-heading text-base font-bold text-[#0E1424]">
              Recent AI Receptionist Call Log
            </h2>
            {calls.map((c) => (
              <div
                key={c.id}
                className="rounded-2xl border border-[#E3E6EF] bg-white p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-heading text-sm font-bold text-[#0E1424]">
                        {c.callerName}
                      </h3>
                      <StepChip
                        label={c.intent}
                        variant={
                          c.intent === "Brand deal"
                            ? "orange"
                            : c.intent === "Spam"
                            ? "danger"
                            : "cyan"
                        }
                      />
                    </div>
                    <p className="mt-0.5 font-mono text-[11px] text-[#64748B]">
                      {c.callerNumber} · {c.startedAtIST} ·{" "}
                      {Math.floor(c.durationSec / 60)}m {c.durationSec % 60}s
                    </p>
                  </div>

                  <UltronButton
                    size="sm"
                    variant={c.intent === "Spam" ? "secondary" : "primary"}
                    onClick={() => handleRequestCallback(c)}
                  >
                    <PhoneCall className="h-3.5 w-3.5" />
                    Call Back
                  </UltronButton>
                </div>

                <p className="mt-3 rounded-xl border border-[#E3E6EF] bg-[#F7F8FC] p-3 text-xs leading-relaxed text-[#475569]">
                  {c.summary}
                </p>
              </div>
            ))}
          </div>

          {/* Receptionist Settings */}
          {receptionist && (
            <form
              onSubmit={handleSaveReceptionist}
              className="space-y-4 rounded-2xl border border-[#E3E6EF] bg-white p-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-base font-bold text-[#0E1424]">
                  Receptionist Rules
                </h2>
                <ShieldCheck className="h-4 w-4 text-[#22C55E]" />
              </div>

              <label className="block space-y-1 text-xs font-medium text-[#475569]">
                <span>Greeting (Must disclose AI identity)</span>
                <textarea
                  rows={4}
                  value={receptionist.greetingText}
                  onChange={(e) =>
                    setReceptionist({
                      ...receptionist,
                      greetingText: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-[#E3E6EF] bg-[#F7F8FC] p-2.5 text-xs text-[#0E1424]"
                />
              </label>

              <label className="block space-y-1 text-xs font-medium text-[#475569]">
                <span>Business Hours (IST)</span>
                <input
                  type="text"
                  value={receptionist.businessHours}
                  onChange={(e) =>
                    setReceptionist({
                      ...receptionist,
                      businessHours: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-[#E3E6EF] bg-[#F7F8FC] px-3 py-2 text-xs text-[#0E1424]"
                />
              </label>

              <div>
                <span className="text-xs font-medium text-[#475569]">
                  Fields to Collect
                </span>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {receptionist.collectFields.map((f) => (
                    <span
                      key={f}
                      className="rounded-full border border-[#E3E6EF] bg-[#F7F8FC] px-2.5 py-1 font-mono text-[10px] text-[#0E1424]"
                    >
                      {f}
                    </span>
                  ))}
                </div>
              </div>

              <label className="block space-y-1 text-xs font-medium text-[#475569]">
                <span className="inline-flex items-center gap-1">
                  <PhoneForwarded className="h-3.5 w-3.5" /> Escalation / Forward
                </span>
                <input
                  type="text"
                  value={receptionist.forwardUrgentTo}
                  onChange={(e) =>
                    setReceptionist({
                      ...receptionist,
                      forwardUrgentTo: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-[#E3E6EF] bg-[#F7F8FC] px-3 py-2 text-xs text-[#0E1424]"
                />
              </label>

              <UltronButton type="submit" size="sm" variant="primary" className="w-full">
                Save Receptionist Config
              </UltronButton>
            </form>
          )}
        </div>
      </ScreenCard>
    </div>
  );
}
