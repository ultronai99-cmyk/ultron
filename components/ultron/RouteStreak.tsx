"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";

export function RouteStreak() {
  const pathname = usePathname();

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={pathname}
        aria-hidden="true"
        initial={{ x: "-120%", opacity: 0.9 }}
        animate={{ x: "140%", opacity: 0 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none fixed inset-0 z-40 overflow-hidden"
      >
        <div
          className="h-full w-56 -skew-x-12 opacity-60 blur-md"
          style={{
            background:
              "linear-gradient(90deg, transparent 0%, rgba(255,122,26,0.32) 45%, rgba(60,200,255,0.42) 70%, transparent 100%)",
          }}
        />
      </motion.div>
    </AnimatePresence>
  );
}
