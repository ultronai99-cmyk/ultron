"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, Check, X } from "lucide-react";

export interface ToastMessage {
  id: string;
  text: string;
  tone?: "success" | "warning" | "error";
}

export function ToastStack({
  toasts,
  onDismiss,
}: {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}) {
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-24 right-4 z-50 flex flex-col items-end gap-2 md:bottom-6 md:right-6"
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const tone = toast.tone ?? "success";
          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, scale: 0.88, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 8 }}
              transition={{
                type: "spring",
                stiffness: 420,
                damping: 24,
              }}
              className="pointer-events-auto flex items-center gap-2.5 rounded-full border border-[var(--border)] bg-[#0E1424]/95 px-4 py-2 text-xs font-medium text-white shadow-[0_14px_34px_rgba(4,6,13,0.65)] backdrop-blur-xl sm:text-sm"
            >
              {tone === "success" && (
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#22C55E] text-[#060912]">
                  <Check className="h-3.5 w-3.5 stroke-[3]" />
                </span>
              )}
              {tone === "warning" && (
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#FF7A1A] text-[#060912]">
                  <AlertTriangle className="h-3 w-3 stroke-[2.5]" />
                </span>
              )}
              {tone === "error" && (
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#DC2626] text-white">
                  <X className="h-3.5 w-3.5 stroke-[3]" />
                </span>
              )}
              <span>{toast.text}</span>
              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                className="ml-1 rounded-full p-0.5 text-[var(--muted)] hover:text-white cursor-pointer"
                aria-label="Dismiss notification"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
