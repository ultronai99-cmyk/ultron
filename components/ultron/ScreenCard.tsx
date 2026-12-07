"use client";

import React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { StepChip } from "./StepChip";

export interface ScreenCardProps {
  urlOrTitle: string;
  mode?: "DEMO" | "LIVE" | "LOCAL";
  stepLabel?: string;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  delay?: number;
}

export function ScreenCard({
  urlOrTitle,
  mode = "DEMO",
  stepLabel,
  headerRight,
  children,
  className,
  delay = 0,
}: ScreenCardProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 30, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.38, delay, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "overflow-hidden rounded-[28px] border border-[#E3E6EF] bg-[#F7F8FC] text-[#0E1424]",
        "shadow-[0_24px_64px_rgba(4,6,13,0.55),0_0_54px_rgba(46,107,255,0.18)]",
        className
      )}
    >
      {/* Browser-window top bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E3E6EF] bg-white/85 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
            <span className="h-3 w-3 rounded-full bg-[#FF5F56]" />
            <span className="h-3 w-3 rounded-full bg-[#FFBD2E]" />
            <span className="h-3 w-3 rounded-full bg-[#27C93F]" />
          </div>
          <div className="truncate rounded-full border border-[#E3E6EF] bg-[#F7F8FC] px-3.5 py-1 font-mono text-[11px] font-medium tracking-wider text-[#475569]">
            {urlOrTitle}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {stepLabel && <StepChip label={stepLabel} variant="orange" />}
          <StepChip
            label={mode}
            variant={mode === "LIVE" ? "success" : "orange"}
          />
          {headerRight}
        </div>
      </div>

      <div className="p-4 sm:p-6">{children}</div>
    </motion.section>
  );
}
