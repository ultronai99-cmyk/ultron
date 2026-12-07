"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { ShieldAlert, Sparkles } from "lucide-react";
import type { PendingApproval } from "@/lib/integrations/types";
import { StepChip } from "./StepChip";
import { UltronButton } from "./UltronButton";

export interface ApprovalCardProps {
  approval: PendingApproval;
  onApprove: (id: string, editedPayload?: PendingApproval["payload"]) => void;
  onCancel: (id: string) => void;
  compact?: boolean;
}

export function ApprovalCard({
  approval,
  onApprove,
  onCancel,
  compact = false,
}: ApprovalCardProps) {
  const [editing, setEditing] = useState(false);
  const editableKey = Object.keys(approval.payload).find(
    (k) => typeof approval.payload[k] === "string" && k.toLowerCase().includes("text")
  ) ?? Object.keys(approval.payload).find((k) => typeof approval.payload[k] === "string");

  const [draftValue, setDraftValue] = useState(
    editableKey ? String(approval.payload[editableKey] ?? "") : ""
  );

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.88, y: 16 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 360, damping: 24 }}
      className="rounded-[22px] border-[1.5px] border-[#FF7A1A]/50 bg-[#0E1424]/92 p-4 text-white shadow-[0_14px_40px_rgba(255,122,26,0.16)] backdrop-blur-xl"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FF7A1A]/20 text-[#FF7A1A]">
            <ShieldAlert className="h-4 w-4" />
          </span>
          <div>
            <h4 className="font-heading text-sm font-bold text-white">
              {approval.title}
            </h4>
            <p className="text-xs text-[var(--muted)]">{approval.summary}</p>
          </div>
        </div>
        <StepChip label="APPROVAL REQUIRED" variant="orange" />
      </div>

      {!compact && (
        <div className="mt-3 space-y-2 rounded-2xl border border-white/10 bg-black/30 p-3 text-xs">
          {Object.entries(approval.payload).map(([key, val]) => {
            if (editing && key === editableKey) {
              return (
                <div key={key} className="space-y-1">
                  <span className="font-mono text-[10px] uppercase tracking-widest text-[#FF8A2E]">
                    {key}
                  </span>
                  <textarea
                    value={draftValue}
                    onChange={(e) => setDraftValue(e.target.value)}
                    rows={3}
                    className="w-full rounded-xl border border-[#FF7A1A]/50 bg-[#060912] px-3 py-2 text-xs text-white focus:outline-none"
                  />
                </div>
              );
            }
            return (
              <div key={key} className="flex flex-col gap-0.5 sm:flex-row sm:gap-2">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted)] sm:min-w-[110px]">
                  {key}:
                </span>
                <span className="text-white/90 break-words">
                  {Array.isArray(val) ? val.join(", ") : String(val)}
                </span>
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-widest text-[var(--muted)]">
          <Sparkles className="h-3 w-3 text-[#3CC8FF]" />
          {approval.createdAtIST}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <UltronButton
            size="sm"
            variant="primary"
            onClick={() => {
              if (editing && editableKey) {
                onApprove(approval.id, {
                  ...approval.payload,
                  [editableKey]: draftValue,
                });
                setEditing(false);
              } else {
                onApprove(approval.id);
              }
            }}
          >
            Approve
          </UltronButton>
          {editableKey && (
            <UltronButton
              size="sm"
              variant="secondary"
              onClick={() => setEditing((v) => !v)}
            >
              {editing ? "Preview" : "Edit"}
            </UltronButton>
          )}
          <UltronButton
            size="sm"
            variant="destructive"
            onClick={() => onCancel(approval.id)}
          >
            Cancel
          </UltronButton>
        </div>
      </div>
    </motion.div>
  );
}
