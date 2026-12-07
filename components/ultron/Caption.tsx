"use client";

import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export interface CaptionProps {
  speaker: "YOU" | "ULTRON";
  text: string;
  primaryKeywords?: string[];
  secondaryKeywords?: string[];
  animateWords?: boolean;
  className?: string;
}

function renderHighlightedText(
  text: string,
  primaryKeywords: string[],
  secondaryKeywords: string[]
) {
  const allTerms = [
    ...primaryKeywords.map((k) => ({ term: k, kind: "primary" as const })),
    ...secondaryKeywords.map((k) => ({ term: k, kind: "secondary" as const })),
  ].filter((item) => item.term.trim().length > 0);

  if (allTerms.length === 0) return text;

  const escaped = allTerms
    .sort((a, b) => b.term.length - a.term.length)
    .map((t) => t.term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const regex = new RegExp(`(${escaped.join("|")})`, "gi");
  const parts = text.split(regex);

  return parts.map((part, idx) => {
    const lower = part.toLowerCase();
    const hit = allTerms.find((t) => t.term.toLowerCase() === lower);
    if (!hit) return <React.Fragment key={idx}>{part}</React.Fragment>;
    return (
      <span
        key={idx}
        className={
          hit.kind === "primary" ? "text-[#FF8A2E]" : "text-[#5CD3FF]"
        }
      >
        {part}
      </span>
    );
  });
}

export function Caption({
  speaker,
  text,
  primaryKeywords = [],
  secondaryKeywords = [],
  animateWords = false,
  className,
}: CaptionProps) {
  const words = useMemo(() => text.split(/\s+/).filter(Boolean), [text]);
  const [visibleCount, setVisibleCount] = useState(
    animateWords ? 1 : words.length
  );

  useEffect(() => {
    if (!animateWords) {
      return;
    }
    const interval = window.setInterval(() => {
      setVisibleCount((prev) => {
        if (prev >= words.length) {
          window.clearInterval(interval);
          return prev;
        }
        return prev + 1;
      });
    }, 45);
    return () => window.clearInterval(interval);
  }, [text, animateWords, words.length]);

  const effectiveCount = animateWords ? visibleCount : words.length;
  const displayedText = animateWords
    ? words.slice(0, effectiveCount).join(" ")
    : text;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.88, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{
        type: "spring",
        stiffness: 380,
        damping: 24,
        duration: 0.35,
      }}
      className={cn(
        "inline-flex max-w-2xl items-start gap-3 rounded-3xl border border-[var(--border)] bg-[#0E1424]/85 px-5 py-3.5 backdrop-blur-xl shadow-[0_14px_38px_rgba(4,6,13,0.55)]",
        className
      )}
    >
      <span
        className={cn(
          "mt-0.5 shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold tracking-[0.16em]",
          speaker === "ULTRON"
            ? "bg-[#FF7A1A]/20 text-[#FF8A2E] border border-[#FF7A1A]/40"
            : "bg-[#3CC8FF]/15 text-[#5CD3FF] border border-[#3CC8FF]/35"
        )}
      >
        {speaker}
      </span>
      <p className="font-heading text-sm font-bold leading-relaxed text-[#F7F8FC] sm:text-base">
        {renderHighlightedText(
          displayedText,
          primaryKeywords,
          secondaryKeywords
        )}
        {animateWords && visibleCount < words.length && (
          <span className="ml-1 inline-block h-4 w-1.5 animate-pulse bg-[#FF7A1A] align-middle" />
        )}
      </p>
    </motion.div>
  );
}
