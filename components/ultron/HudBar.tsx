"use client";

import React from "react";
import { cn } from "@/lib/utils";

export interface HudBarProps {
  value: number;
  max?: number;
  segments?: number;
  label?: string;
  rightLabel?: string;
  lightSurface?: boolean;
  className?: string;
}

export function HudBar({
  value,
  max = 100,
  segments = 16,
  label,
  rightLabel,
  lightSurface = false,
  className,
}: HudBarProps) {
  const ratio = Math.max(0, Math.min(1, max > 0 ? value / max : 0));
  const filledSegments = Math.round(ratio * segments);

  return (
    <div className={cn("space-y-2", className)}>
      {(label || rightLabel) && (
        <div className="flex items-center justify-between gap-2">
          {label && (
            <span
              className={cn(
                "font-mono text-[11px] font-semibold uppercase tracking-[0.16em]",
                lightSurface ? "text-[#475569]" : "text-[var(--muted)]"
              )}
            >
              {label}
            </span>
          )}
          {rightLabel && (
            <span
              className={cn(
                "font-mono text-[11px] font-bold uppercase tracking-[0.16em]",
                lightSurface ? "text-[#0E1424]" : "text-white"
              )}
            >
              {rightLabel}
            </span>
          )}
        </div>
      )}

      <div
        className="grid gap-1"
        style={{ gridTemplateColumns: `repeat(${segments}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: segments }, (_, idx) => {
          const active = idx < filledSegments;
          const pct = Math.round((idx / Math.max(1, segments - 1)) * 100);
          return (
            <span
              key={idx}
              className={cn(
                "h-2 rounded-full transition-all duration-300",
                !active &&
                  (lightSurface ? "bg-[#E3E6EF]" : "bg-white/10")
              )}
              style={
                active
                  ? {
                      background: `linear-gradient(90deg, #FF7A1A 0%, #FFB067 40%, #3CC8FF 100%)`,
                      backgroundSize: `${segments * 100}% 100%`,
                      backgroundPosition: `${pct}% 0%`,
                    }
                  : undefined
              }
            />
          );
        })}
      </div>
    </div>
  );
}
