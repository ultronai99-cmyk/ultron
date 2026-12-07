"use client";

import React from "react";
import { cn } from "@/lib/utils";

export interface StepChipProps {
  label: string;
  variant?: "orange" | "cyan" | "success" | "danger" | "dark";
  className?: string;
}

export function StepChip({
  label,
  variant = "orange",
  className,
}: StepChipProps) {
  const variantStyles: Record<NonNullable<StepChipProps["variant"]>, string> = {
    orange: "bg-[#FF7A1A] text-[#060912]",
    cyan: "bg-[#3CC8FF] text-[#060912]",
    success: "bg-[#22C55E] text-[#060912]",
    danger: "bg-[#DC2626] text-white",
    dark: "border border-[var(--border)] bg-[#0E1424] text-[#F7F8FC]",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.18em]",
        variantStyles[variant],
        className
      )}
    >
      {label}
    </span>
  );
}
