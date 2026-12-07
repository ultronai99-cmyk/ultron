"use client";

import React from "react";
import { motion, type HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils";

interface GlassPanelProps extends HTMLMotionProps<"div"> {
  children: React.ReactNode;
  delay?: number;
}

export function GlassPanel({
  children,
  className,
  delay = 0,
  ...props
}: GlassPanelProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.38, delay, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "rounded-[22px] border-[1.5px] border-[var(--border)] bg-[var(--panel)] backdrop-blur-xl",
        "shadow-[0_18px_50px_rgba(4,6,13,0.45)]",
        className
      )}
      {...props}
    >
      {children}
    </motion.div>
  );
}
