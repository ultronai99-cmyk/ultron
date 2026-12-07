"use client";

import React, { useId } from "react";
import { cn } from "@/lib/utils";

export type OrbState = "idle" | "listening" | "thinking" | "speaking";

export interface UltronCoreProps {
  state?: OrbState;
  size?: number;
  audioLevel?: number;
  className?: string;
  onClick?: () => void;
  label?: string;
}

const TICKS = Array.from({ length: 72 }, (_, idx) => {
  const angleRad = (idx * 5 * Math.PI) / 180;
  const isMajor = idx % 6 === 0;
  const rInner = isMajor ? 102 : 107;
  const rOuter = 114;
  const x1 = Number((150 + Math.cos(angleRad) * rInner).toFixed(2));
  const y1 = Number((150 + Math.sin(angleRad) * rInner).toFixed(2));
  const x2 = Number((150 + Math.cos(angleRad) * rOuter).toFixed(2));
  const y2 = Number((150 + Math.sin(angleRad) * rOuter).toFixed(2));
  return { idx, isMajor, x1, y1, x2, y2 };
});

export function UltronCore({
  state = "idle",
  size = 260,
  audioLevel = 0,
  className,
  onClick,
  label,
}: UltronCoreProps) {
  const uid = useId().replace(/:/g, "");
  const clampedLevel = Math.max(0, Math.min(1, audioLevel));

  const ring1Duration =
    state === "listening"
      ? "8s"
      : state === "thinking"
      ? "5s"
      : state === "speaking"
      ? "10s"
      : "24s";

  const ring2Duration =
    state === "listening"
      ? "5.5s"
      : state === "thinking"
      ? "3.8s"
      : state === "speaking"
      ? "7s"
      : "14s";

  const ring4Duration =
    state === "listening"
      ? "3.5s"
      : state === "thinking"
      ? "2.6s"
      : state === "speaking"
      ? "4s"
      : "8s";

  const dynamicScale =
    state === "listening"
      ? 1 + clampedLevel * 0.16
      : state === "speaking"
      ? 1 + clampedLevel * 0.24
      : 1;

  const isLoudSyllable = state === "speaking" && clampedLevel > 0.35;

  return (
    <div
      className={cn(
        "relative inline-flex select-none items-center justify-center",
        onClick && "cursor-pointer",
        className
      )}
      style={{ width: size, height: size }}
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      aria-label={label ?? `Ultron Core (${state})`}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
    >
      {/* Outer soft blue radial glow */}
      <div
        className="pointer-events-none absolute inset-[-18%] rounded-full transition-all duration-300"
        style={{
          background:
            state === "listening"
              ? "radial-gradient(circle, rgba(60,200,255,0.44) 0%, rgba(46,107,255,0.22) 45%, transparent 72%)"
              : state === "thinking"
              ? "radial-gradient(circle, rgba(255,122,26,0.34) 0%, rgba(46,107,255,0.22) 48%, transparent 74%)"
              : state === "speaking"
              ? `radial-gradient(circle, rgba(255,122,26,${0.28 + clampedLevel * 0.3}) 0%, rgba(60,200,255,0.24) 50%, transparent 74%)`
              : "radial-gradient(circle, rgba(46,107,255,0.26) 0%, rgba(60,200,255,0.12) 48%, transparent 72%)",
          filter: "blur(18px)",
        }}
      />

      {/* Shockwave rings expanding outward on loud syllables in speaking state */}
      {state === "speaking" && (
        <>
          <span
            className="orb-anim pointer-events-none absolute inset-[14%] rounded-full border border-[#FF7A1A]/60"
            style={{
              animation: isLoudSyllable
                ? "shockwave 0.9s cubic-bezier(0.16, 1, 0.3, 1) infinite"
                : "shockwave 1.8s ease-out infinite",
            }}
          />
          <span
            className="orb-anim pointer-events-none absolute inset-[14%] rounded-full border border-[#3CC8FF]/50"
            style={{
              animation: isLoudSyllable
                ? "shockwave 0.9s cubic-bezier(0.16, 1, 0.3, 1) 0.45s infinite"
                : "shockwave 1.8s ease-out 0.9s infinite",
            }}
          />
        </>
      )}

      <svg
        viewBox="0 0 300 300"
        className="relative h-full w-full overflow-visible"
      >
        <defs>
          <linearGradient
            id={`${uid}-ring-grad`}
            x1="0%"
            y1="0%"
            x2="100%"
            y2="100%"
          >
            <stop offset="0%" stopColor="#FF7A1A" />
            <stop offset="45%" stopColor="#FFB067" />
            <stop offset="100%" stopColor="#3CC8FF" />
          </linearGradient>

          <radialGradient id={`${uid}-core-grad`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
            <stop offset="28%" stopColor="#FFE0C2" stopOpacity="0.96" />
            <stop offset="62%" stopColor="#FF7A1A" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#FF7A1A" stopOpacity="0" />
          </radialGradient>

          <filter id={`${uid}-glow`} x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Ring 1: thin orange dashed circle (46 18 8 18), rotating clockwise */}
        <g
          className="orb-anim"
          style={{
            transformOrigin: "150px 150px",
            animation: `orbSpinCW ${ring1Duration} linear infinite`,
          }}
        >
          <circle
            cx="150"
            cy="150"
            r="138"
            fill="none"
            stroke="#FF7A1A"
            strokeOpacity={state === "thinking" ? 0.95 : 0.78}
            strokeWidth="1.75"
            strokeDasharray="46 18 8 18"
            strokeLinecap="round"
          />
        </g>

        {/* Ring 2: thick cyan segmented ring (130 70), rotating counter-clockwise */}
        <g
          className="orb-anim"
          style={{
            transformOrigin: "150px 150px",
            animation: `orbSpinCCW ${ring2Duration} linear infinite`,
          }}
        >
          <circle
            cx="150"
            cy="150"
            r="125"
            fill="none"
            stroke="#3CC8FF"
            strokeOpacity={state === "listening" ? 0.95 : 0.72}
            strokeWidth="5.5"
            strokeDasharray="130 70"
            strokeLinecap="round"
            filter={`url(#${uid}-glow)`}
          />
        </g>

        {/* Ring 3: thin orange->cyan gradient ring + 72 tick marks (every 6th longer & orange) */}
        <g
          className="orb-anim"
          style={{
            transformOrigin: "150px 150px",
            animation:
              state === "thinking"
                ? `orbShimmer 1.2s ease-in-out infinite`
                : undefined,
          }}
        >
          <circle
            cx="150"
            cy="150"
            r="109"
            fill="none"
            stroke={`url(#${uid}-ring-grad)`}
            strokeWidth="1.25"
            strokeOpacity="0.82"
          />
          {TICKS.map((t) => (
            <line
              key={t.idx}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              stroke={t.isMajor ? "#FF7A1A" : "#3CC8FF"}
              strokeOpacity={t.isMajor ? 0.95 : 0.55}
              strokeWidth={t.isMajor ? 2 : 1.1}
              strokeLinecap="round"
            />
          ))}
        </g>

        {/* Ring 4: dotted white ring rotating fast */}
        <g
          className="orb-anim"
          style={{
            transformOrigin: "150px 150px",
            animation: `${
              state === "thinking" ? "orbSpinCW" : "orbSpinCW"
            } ${ring4Duration} linear infinite`,
          }}
        >
          <circle
            cx="150"
            cy="150"
            r="90"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.65"
            strokeWidth="1.6"
            strokeDasharray="2 9"
            strokeLinecap="round"
          />
        </g>

        {/* Core: radial gradient breathing / audio-reactive scale */}
        <g
          style={{
            transformOrigin: "150px 150px",
            transform: `scale(${dynamicScale})`,
            transition: "transform 90ms ease-out",
          }}
        >
          <g
            className="orb-anim"
            style={{
              transformOrigin: "150px 150px",
              animation:
                state === "idle"
                  ? "orbBreathe 3.4s ease-in-out infinite"
                  : state === "thinking"
                  ? "orbBreathe 1.4s ease-in-out infinite"
                  : undefined,
            }}
          >
            <circle
              cx="150"
              cy="150"
              r="76"
              fill={`url(#${uid}-core-grad)`}
            />
            {state === "thinking" && (
              <circle
                cx="150"
                cy="150"
                r="62"
                fill="none"
                stroke="#FFB067"
                strokeWidth="2"
                strokeOpacity="0.7"
                strokeDasharray="24 16"
              />
            )}
          </g>
        </g>

        {/* White "eye" in the center: ring + dot */}
        <circle
          cx="150"
          cy="150"
          r="14"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="2.2"
          strokeOpacity="0.95"
        />
        <circle cx="150" cy="150" r="5" fill="#FFFFFF" />
      </svg>
    </div>
  );
}
