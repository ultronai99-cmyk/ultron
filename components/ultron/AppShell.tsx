"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bell,
  Brain,
  CalendarClock,
  CheckSquare,
  LayoutGrid,
  PauseCircle,
  PhoneCall,
  Settings,
  TrendingUp,
  X,
  Tv,
} from "lucide-react";
import { cn, formatISTDate, formatISTTime } from "@/lib/utils";
import { ApprovalCard } from "./ApprovalCard";
import { HudBackground } from "./HudBackground";
import { RouteStreak } from "./RouteStreak";
import { StepChip } from "./StepChip";
import { UltronCore } from "./UltronCore";
import { useUltron } from "./UltronProvider";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/core", label: "Core", icon: LayoutGrid },
  { href: "/youtube", label: "YouTube", icon: Tv },
  { href: "/meetings", label: "Meetings", icon: CalendarClock },
  { href: "/calls", label: "Calls", icon: PhoneCall },
  { href: "/stocks", label: "Stocks", icon: TrendingUp },
  { href: "/memory", label: "Memory", icon: Brain },
  { href: "/tasks", label: "Tasks", icon: CheckSquare },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    globalMode,
    settings,
    pendingApprovals,
    approveAction,
    cancelAction,
    approvalsOpen,
    setApprovalsOpen,
  } = useUltron();

  const [istTime, setIstTime] = useState<string>("--:--:-- --");
  const [istDate, setIstDate] = useState<string>("IST");
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);

  useEffect(() => {
    const update = () => {
      const now = new Date();
      setIstTime(formatISTTime(now));
      setIstDate(formatISTDate(now));
    };
    const initId = window.setTimeout(update, 0);
    const id = window.setInterval(update, 1000);
    return () => {
      window.clearTimeout(initId);
      window.clearInterval(id);
    };
  }, []);

  return (
    <div className="relative min-h-screen w-full text-white">
      <HudBackground />
      <RouteStreak />

      <div className="relative z-10 flex min-h-screen flex-col md:flex-row">
        {/* Desktop slim left icon rail */}
        <aside
          aria-label="Primary Navigation"
          className="hidden md:flex md:w-[82px] md:shrink-0 md:flex-col md:items-center md:justify-between md:border-r md:border-[var(--border)] md:bg-[#060912]/70 md:py-5 md:backdrop-blur-xl"
        >
          <div className="flex flex-col items-center gap-5">
            <Link
              href="/core"
              className="group flex flex-col items-center gap-1"
              title="ULTRON Core"
            >
              <UltronCore
                state={settings.pauseUltron ? "idle" : "idle"}
                size={46}
              />
            </Link>

            <nav className="flex flex-col items-center gap-1.5">
              {NAV_ITEMS.map((item) => {
                const active =
                  pathname === item.href ||
                  (item.href === "/core" && pathname === "/");
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={item.label}
                    className={cn(
                      "group relative flex w-[62px] flex-col items-center gap-1 rounded-2xl py-2.5 text-[10px] font-medium transition-all",
                      active
                        ? "bg-white/10 text-white shadow-[0_0_24px_rgba(255,122,26,0.22)] border border-[var(--border)]"
                        : "text-[var(--muted)] hover:bg-white/5 hover:text-white"
                    )}
                  >
                    {active && (
                      <span className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-r-full bg-gradient-to-b from-[#FF7A1A] to-[#3CC8FF]" />
                    )}
                    <Icon
                      className={cn(
                        "h-4.5 w-4.5 transition-colors",
                        active ? "text-[#FF7A1A]" : "group-hover:text-[#3CC8FF]"
                      )}
                    />
                    <span className="font-mono text-[9px] tracking-wider uppercase">
                      {item.label}
                    </span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex flex-col items-center gap-2 px-2 text-center">
            <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-[var(--muted)]">
              v1.0
            </span>
          </div>
        </aside>

        {/* Main right column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top Bar */}
          <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-[var(--border)] bg-[#060912]/72 px-4 py-3 backdrop-blur-xl sm:px-6">
            <div className="flex items-center gap-3 min-w-0">
              <Link
                href="/core"
                className="font-display text-lg tracking-tight text-gradient-signature sm:text-xl"
              >
                ULTRON
              </Link>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[#0E1424]/90 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.16em]">
                <span
                  className={cn(
                    "h-2 w-2 rounded-full",
                    settings.pauseUltron
                      ? "bg-[#DC2626]"
                      : globalMode === "LIVE"
                      ? "bg-[#22C55E] animate-pulse"
                      : "bg-[#FF7A1A] animate-pulse"
                  )}
                />
                {settings.pauseUltron
                  ? "PAUSED"
                  : globalMode === "LIVE"
                  ? "ONLINE"
                  : "DEMO MODE"}
              </span>
              {settings.pauseUltron && (
                <span className="hidden sm:inline-flex items-center gap-1 text-xs text-[#DC2626] font-mono">
                  <PauseCircle className="h-3.5 w-3.5" />
                  TOOLS HALTED
                </span>
              )}
            </div>

            <div className="flex items-center gap-2.5 sm:gap-4 shrink-0">
              <div className="hidden text-right sm:block">
                <div className="font-mono text-xs font-bold tracking-[0.16em] text-white">
                  {istTime}{" "}
                  <span className="text-[#3CC8FF]">IST</span>
                </div>
                <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--muted)]">
                  {istDate} · Asia/Kolkata
                </div>
              </div>

              <button
                type="button"
                onClick={() => setApprovalsOpen(!approvalsOpen)}
                className={cn(
                  "relative flex h-10 items-center gap-2 rounded-full border px-3 transition-all cursor-pointer",
                  pendingApprovals.length > 0
                    ? "border-[#FF7A1A]/60 bg-[#FF7A1A]/15 text-white hover:bg-[#FF7A1A]/25"
                    : "border-[var(--border)] bg-white/5 text-[var(--muted)] hover:text-white"
                )}
                aria-label={`Pending approvals: ${pendingApprovals.length}`}
              >
                <Bell className="h-4 w-4 text-[#FF8A2E]" />
                <span className="hidden font-mono text-[10px] uppercase tracking-[0.14em] sm:inline">
                  Approvals
                </span>
                <span
                  className={cn(
                    "flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 font-mono text-[10px] font-bold",
                    pendingApprovals.length > 0
                      ? "bg-[#FF7A1A] text-[#060912]"
                      : "bg-white/15 text-white"
                  )}
                >
                  {pendingApprovals.length}
                </span>
              </button>
            </div>
          </header>

          {/* Approvals Popover Drawer */}
          <AnimatePresence>
            {approvalsOpen && (
              <motion.div
                initial={{ opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                className="fixed right-3 top-16 z-50 w-[calc(100vw-24px)] max-w-lg rounded-[24px] border-[1.5px] border-[var(--border)] bg-[#060912]/95 p-4 shadow-[0_24px_64px_rgba(0,0,0,0.75)] backdrop-blur-2xl sm:right-6"
              >
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-heading text-sm font-bold text-white">
                      Pending Approvals
                    </span>
                    <StepChip
                      label={`${pendingApprovals.length} QUEUED`}
                      variant="orange"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setApprovalsOpen(false)}
                    className="rounded-full p-1 text-[var(--muted)] hover:bg-white/10 hover:text-white cursor-pointer"
                    aria-label="Close approvals drawer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {pendingApprovals.length === 0 ? (
                  <p className="rounded-2xl border border-white/10 bg-white/5 p-4 text-center text-xs text-[var(--muted)]">
                    No risky actions waiting for approval. Read-only queries run automatically.
                  </p>
                ) : (
                  <div className="max-h-[65vh] space-y-3 overflow-y-auto pr-1">
                    {pendingApprovals.map((apr) => (
                      <ApprovalCard
                        key={apr.id}
                        approval={apr}
                        onApprove={approveAction}
                        onCancel={cancelAction}
                      />
                    ))}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Main Stage */}
          <main className="mx-auto w-full max-w-7xl flex-1 px-3 pb-28 pt-5 sm:px-6 md:pb-10">
            {children}
          </main>
        </div>
      </div>

      {/* Mobile "More" Drawer */}
      <AnimatePresence>
        {mobileMoreOpen && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            className="fixed bottom-20 left-3 right-3 z-40 rounded-[22px] border-[1.5px] border-[var(--border)] bg-[#0E1424]/95 p-3 backdrop-blur-2xl shadow-2xl md:hidden"
          >
            <div className="grid grid-cols-4 gap-2">
              {NAV_ITEMS.filter((i) =>
                ["/calls", "/memory", "/tasks", "/settings"].includes(i.href)
              ).map((item) => {
                const active = pathname === item.href;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMoreOpen(false)}
                    className={cn(
                      "flex flex-col items-center gap-1 rounded-2xl py-2.5 text-[10px]",
                      active
                        ? "bg-[#FF7A1A]/20 text-white border border-[#FF7A1A]/50"
                        : "text-[var(--muted)] hover:bg-white/5 hover:text-white"
                    )}
                  >
                    <Icon className="h-4 w-4 text-[#3CC8FF]" />
                    <span className="font-mono uppercase tracking-wider">
                      {item.label}
                    </span>
                  </Link>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile bottom tab bar with big central orb button (responsive down to 375px) */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-[var(--border)] bg-[#060912]/90 px-2 pb-2 pt-1.5 backdrop-blur-2xl md:hidden"
      >
        <Link
          href="/youtube"
          className={cn(
            "flex flex-col items-center gap-0.5 px-2 py-1 text-[10px]",
            pathname === "/youtube" ? "text-[#FF7A1A]" : "text-[var(--muted)]"
          )}
        >
          <Tv className="h-4.5 w-4.5" />
          <span className="font-mono text-[9px] uppercase">YouTube</span>
        </Link>

        <Link
          href="/meetings"
          className={cn(
            "flex flex-col items-center gap-0.5 px-2 py-1 text-[10px]",
            pathname === "/meetings" ? "text-[#FF7A1A]" : "text-[var(--muted)]"
          )}
        >
          <CalendarClock className="h-4.5 w-4.5" />
          <span className="font-mono text-[9px] uppercase">Meetings</span>
        </Link>

        <Link
          href="/core"
          aria-label="ULTRON Core"
          className="-mt-7 flex flex-col items-center"
        >
          <div className="rounded-full border border-[var(--border)] bg-[#060912] p-1 shadow-[0_0_24px_rgba(60,200,255,0.35)]">
            <UltronCore state="idle" size={54} />
          </div>
        </Link>

        <Link
          href="/stocks"
          className={cn(
            "flex flex-col items-center gap-0.5 px-2 py-1 text-[10px]",
            pathname === "/stocks" ? "text-[#FF7A1A]" : "text-[var(--muted)]"
          )}
        >
          <TrendingUp className="h-4.5 w-4.5" />
          <span className="font-mono text-[9px] uppercase">Stocks</span>
        </Link>

        <button
          type="button"
          onClick={() => setMobileMoreOpen((v) => !v)}
          className={cn(
            "flex flex-col items-center gap-0.5 px-2 py-1 text-[10px] cursor-pointer",
            mobileMoreOpen ? "text-[#3CC8FF]" : "text-[var(--muted)]"
          )}
        >
          <LayoutGrid className="h-4.5 w-4.5" />
          <span className="font-mono text-[9px] uppercase">More</span>
        </button>
      </nav>
    </div>
  );
}
