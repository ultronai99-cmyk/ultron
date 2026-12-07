"use client";

import React from "react";

interface ParticleSpec {
  id: number;
  leftPct: number;
  sizePx: number;
  durationSec: number;
  delaySec: number;
  color: "orange" | "cyan";
}

// Deterministic particle layout so SSR and client hydration match identically
const PARTICLES: ParticleSpec[] = Array.from({ length: 40 }, (_, i) => {
  const leftPct = Number((((i * 37 + 13) % 97) + 1.5).toFixed(2));
  const sizePx = i % 5 === 0 ? 4 : i % 2 === 0 ? 3 : 2;
  const durationSec = Number((9 + ((i * 7) % 11)).toFixed(1));
  const delaySec = Number((-((i * 1.35) % 14)).toFixed(2));
  const color = i % 2 === 0 ? "orange" : "cyan";
  return { id: i, leftPct, sizePx, durationSec, delaySec, color };
});

export function HudBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[var(--bg)]"
    >
      {/* Layer 2: Drifting radial glows (30% opacity) */}
      <div
        className="hud-glow-orange absolute -top-36 -right-32 h-[540px] w-[540px] rounded-full opacity-30 blur-[120px]"
        style={{
          background:
            "radial-gradient(circle, rgba(255,122,26,0.95) 0%, rgba(255,176,103,0.35) 45%, transparent 72%)",
        }}
      />
      <div
        className="hud-glow-blue absolute -bottom-40 -left-32 h-[580px] w-[580px] rounded-full opacity-30 blur-[130px]"
        style={{
          background:
            "radial-gradient(circle, rgba(46,107,255,0.95) 0%, rgba(60,200,255,0.35) 45%, transparent 72%)",
        }}
      />

      {/* Layer 3: Perspective grid floor in bottom 40% */}
      <div className="absolute inset-x-0 bottom-0 h-[42vh] overflow-hidden">
        <div className="hud-grid-floor mx-auto h-[220%] w-[160%] -ml-[30%]" />
      </div>

      {/* Layer 4: 40 tiny glowing particles floating upward */}
      <div className="absolute inset-0">
        {PARTICLES.map((p) => (
          <span
            key={p.id}
            className="hud-particle absolute bottom-0 rounded-full"
            style={{
              left: `${p.leftPct}%`,
              width: `${p.sizePx}px`,
              height: `${p.sizePx}px`,
              backgroundColor: p.color === "orange" ? "#FF7A1A" : "#3CC8FF",
              boxShadow:
                p.color === "orange"
                  ? "0 0 10px rgba(255,122,26,0.9)"
                  : "0 0 10px rgba(60,200,255,0.9)",
              animationDuration: `${p.durationSec}s`,
              animationDelay: `${p.delaySec}s`,
            }}
          />
        ))}
      </div>

      {/* Layer 5: Vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 45%, transparent 45%, rgba(4, 6, 13, 0.72) 100%)",
        }}
      />
    </div>
  );
}
