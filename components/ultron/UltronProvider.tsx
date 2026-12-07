"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { IntegrationStatusInfo } from "@/lib/env";
import { MOCK_MEMORIES, MOCK_MEMORY_SUGGESTIONS } from "@/lib/integrations/mocks/memory";
import {
  MOCK_ACTION_LOG,
  MOCK_PENDING_APPROVALS,
  MOCK_TASKS,
} from "@/lib/integrations/mocks/tasks";
import type {
  ActionLogEntry,
  MemoryItem,
  MemorySuggestion,
  PendingApproval,
  TaskItem,
} from "@/lib/integrations/types";
import { formatISTTime } from "@/lib/utils";
import { ToastStack, type ToastMessage } from "./Toast";

export type SpeechLangCode = "en-IN" | "hi-IN" | "mr-IN";

export interface UltronSettingsState {
  pauseUltron: boolean;
  allowUploads: boolean;
  autoSpeak: boolean;
  wakeWord: boolean;
  longTermMemory: boolean;
  voiceSpeed: number;
  speechLang: SpeechLangCode;
}

interface UltronContextValue {
  integrations: IntegrationStatusInfo[];
  globalMode: "DEMO" | "LIVE";
  settings: UltronSettingsState;
  updateSetting: <K extends keyof UltronSettingsState>(
    key: K,
    value: UltronSettingsState[K]
  ) => void;
  approvals: PendingApproval[];
  pendingApprovals: PendingApproval[];
  queueApproval: (
    item: Omit<PendingApproval, "id" | "createdAtIST" | "status">
  ) => PendingApproval | null;
  approveAction: (id: string, editedPayload?: PendingApproval["payload"]) => void;
  cancelAction: (id: string) => void;
  tasks: TaskItem[];
  addTask: (title: string, dueAt: string, source?: TaskItem["source"]) => void;
  toggleTask: (id: string) => void;
  deleteTask: (id: string) => void;
  memories: MemoryItem[];
  suggestions: MemorySuggestion[];
  addMemory: (
    key: string,
    value: string,
    category?: MemoryItem["category"]
  ) => void;
  updateMemory: (id: string, key: string, value: string) => void;
  deleteMemory: (id: string) => void;
  acceptSuggestion: (id: string) => void;
  dismissSuggestion: (id: string) => void;
  watchlist: string[];
  addTicker: (ticker: string) => void;
  removeTicker: (ticker: string) => void;
  actionLog: ActionLogEntry[];
  logAction: (entry: Omit<ActionLogEntry, "id" | "timeIST">) => void;
  refreshServerState: () => Promise<void>;
  pushToast: (text: string, tone?: ToastMessage["tone"]) => void;
  approvalsOpen: boolean;
  setApprovalsOpen: (open: boolean) => void;
}

const UltronContext = createContext<UltronContextValue | null>(null);

const DEFAULT_SETTINGS: UltronSettingsState = {
  pauseUltron: false,
  allowUploads: false,
  autoSpeak: true,
  wakeWord: false,
  longTermMemory: true,
  voiceSpeed: 1.0,
  speechLang: "en-IN",
};

const DEFAULT_WATCHLIST = [
  "RELIANCE.NS",
  "TCS.NS",
  "TATAMOTORS.NS",
  "NVDA",
  "AAPL",
];

function safeReadStorage<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function UltronProvider({
  children,
  initialIntegrations,
}: {
  children: React.ReactNode;
  initialIntegrations: IntegrationStatusInfo[];
}) {
  const [settings, setSettings] = useState<UltronSettingsState>(DEFAULT_SETTINGS);
  const [approvals, setApprovals] = useState<PendingApproval[]>(
    MOCK_PENDING_APPROVALS
  );
  const [tasks, setTasks] = useState<TaskItem[]>(MOCK_TASKS);
  const [memories, setMemories] = useState<MemoryItem[]>(MOCK_MEMORIES);
  const [suggestions, setSuggestions] = useState<MemorySuggestion[]>(
    MOCK_MEMORY_SUGGESTIONS
  );
  const [watchlist, setWatchlist] = useState<string[]>(DEFAULT_WATCHLIST);
  const [actionLog, setActionLog] = useState<ActionLogEntry[]>(MOCK_ACTION_LOG);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [approvalsOpen, setApprovalsOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const refreshServerState = useCallback(async () => {
    try {
      const res = await fetch("/api/approvals", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        approvals?: PendingApproval[];
        actionLog?: ActionLogEntry[];
      };
      if (data.approvals) setApprovals(data.approvals);
      if (data.actionLog) setActionLog(data.actionLog);
    } catch {
      // Keep current local state if offline
    }
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => {
      setSettings({
        ...DEFAULT_SETTINGS,
        ...safeReadStorage("ultron_settings_v1", DEFAULT_SETTINGS),
      });
      setTasks(safeReadStorage("ultron_tasks_v1", MOCK_TASKS));
      const storedMemories = safeReadStorage("ultron_memories_v1", MOCK_MEMORIES).map(
        (m) => {
          if (m.id === "mem-1" && m.value === "Shivang") return { ...m, value: "Om" };
          if (m.id === "mem-5" && m.value.includes("Crisp Hinglish")) {
            return { ...m, value: "English, Hindi & Marathi · Warm, natural human tone" };
          }
          return m;
        }
      );
      setMemories(storedMemories);
      setWatchlist(safeReadStorage("ultron_watchlist_v1", DEFAULT_WATCHLIST));
      setHydrated(true);
      void refreshServerState();
    }, 0);
    return () => window.clearTimeout(id);
  }, [refreshServerState]);

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem("ultron_settings_v1", JSON.stringify(settings));
  }, [settings, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem("ultron_tasks_v1", JSON.stringify(tasks));
  }, [tasks, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem("ultron_memories_v1", JSON.stringify(memories));
  }, [memories, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem("ultron_watchlist_v1", JSON.stringify(watchlist));
  }, [watchlist, hydrated]);

  const pushToast = useCallback(
    (text: string, tone: ToastMessage["tone"] = "success") => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const logAction = useCallback(
    (entry: Omit<ActionLogEntry, "id" | "timeIST">) => {
      setActionLog((prev) => [
        {
          id: `log-${Date.now()}`,
          timeIST: formatISTTime(new Date()),
          ...entry,
        },
        ...prev,
      ]);
    },
    []
  );

  const updateSetting = useCallback(
    <K extends keyof UltronSettingsState>(
      key: K,
      value: UltronSettingsState[K]
    ) => {
      setSettings((prev) => ({ ...prev, [key]: value }));
      if (key === "pauseUltron") {
        void fetch("/api/approvals", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "set_paused", paused: Boolean(value) }),
        }).then(() => refreshServerState());
        pushToast(
          value ? "ULTRON paused · all tool actions halted" : "ULTRON resumed · tools active",
          value ? "warning" : "success"
        );
      }
    },
    [pushToast, refreshServerState]
  );

  const queueApproval = useCallback(
    (item: Omit<PendingApproval, "id" | "createdAtIST" | "status">) => {
      if (settings.pauseUltron) {
        pushToast("ULTRON is paused · unpause in Settings to run tools", "warning");
        return null;
      }
      const created: PendingApproval = {
        ...item,
        id: `apr-${Date.now()}`,
        createdAtIST: formatISTTime(new Date()),
        status: "pending",
      };
      setApprovals((prev) => [created, ...prev]);
      pushToast(`Approval queued · ${item.title}`, "warning");
      void fetch("/api/approvals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "queue", item }),
      }).then(() => refreshServerState());
      return created;
    },
    [settings.pauseUltron, pushToast, refreshServerState]
  );

  const approveAction = useCallback(
    (id: string, editedPayload?: PendingApproval["payload"]) => {
      if (settings.pauseUltron) {
        pushToast("ULTRON is paused · unpause in Settings first", "warning");
        return;
      }
      const target = approvals.find((a) => a.id === id);
      if (!target) return;

      setApprovals((prev) =>
        prev.map((a) =>
          a.id === id
            ? {
                ...a,
                payload: editedPayload ?? a.payload,
                status: "approved",
              }
            : a
        )
      );

      void fetch("/api/approvals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "approve", id, editedPayload }),
      }).then(() => refreshServerState());

      const toastLabel =
        target.tool === "schedule_upload"
          ? `Upload scheduled · ${String(
              (editedPayload ?? target.payload).publishAt ?? "7:00 PM"
            )}`
          : target.tool === "post_comment_reply"
          ? "Comment reply posted"
          : `${target.title} approved`;
      pushToast(toastLabel, "success");
    },
    [approvals, pushToast, refreshServerState, settings.pauseUltron]
  );

  const cancelAction = useCallback(
    (id: string) => {
      const target = approvals.find((a) => a.id === id);
      setApprovals((prev) =>
        prev.map((a) => (a.id === id ? { ...a, status: "cancelled" } : a))
      );
      void fetch("/api/approvals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cancel", id }),
      }).then(() => refreshServerState());

      if (target) {
        pushToast(`${target.title} cancelled`, "warning");
      }
    },
    [approvals, pushToast, refreshServerState]
  );

  const addTask = useCallback(
    (title: string, dueAt: string, source: TaskItem["source"] = "manual") => {
      if (!title.trim()) return;
      setTasks((prev) => [
        {
          id: `tsk-${Date.now()}`,
          title: title.trim(),
          dueAt: dueAt.trim() || "Today · 8:00 PM IST",
          done: false,
          source,
        },
        ...prev,
      ]);
      pushToast("Task added to queue", "success");
    },
    [pushToast]
  );

  const toggleTask = useCallback((id: string) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t))
    );
  }, []);

  const deleteTask = useCallback((id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addMemory = useCallback(
    (
      key: string,
      value: string,
      category: MemoryItem["category"] = "Preference"
    ) => {
      if (!key.trim() || !value.trim()) return;
      setMemories((prev) => [
        {
          id: `mem-${Date.now()}`,
          key: key.trim(),
          value: value.trim(),
          category,
          createdAt: new Date().toISOString().slice(0, 10),
        },
        ...prev,
      ]);
      pushToast(`Memory saved · ${key.trim()}`, "success");
    },
    [pushToast]
  );

  const updateMemory = useCallback(
    (id: string, key: string, value: string) => {
      setMemories((prev) =>
        prev.map((m) => (m.id === id ? { ...m, key, value } : m))
      );
      pushToast("Memory updated", "success");
    },
    [pushToast]
  );

  const deleteMemory = useCallback((id: string) => {
    setMemories((prev) => prev.filter((m) => m.id !== id));
  }, []);

  const acceptSuggestion = useCallback(
    (id: string) => {
      const sug = suggestions.find((s) => s.id === id);
      if (!sug) return;
      addMemory(sug.key, sug.value, "Preference");
      setSuggestions((prev) => prev.filter((s) => s.id !== id));
    },
    [addMemory, suggestions]
  );

  const dismissSuggestion = useCallback((id: string) => {
    setSuggestions((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const addTicker = useCallback(
    (ticker: string) => {
      const clean = ticker.trim().toUpperCase();
      if (!clean) return;
      setWatchlist((prev) => (prev.includes(clean) ? prev : [clean, ...prev]));
      pushToast(`${clean} added to watchlist`, "success");
    },
    [pushToast]
  );

  const removeTicker = useCallback((ticker: string) => {
    setWatchlist((prev) => prev.filter((t) => t !== ticker));
  }, []);

  const pendingApprovals = useMemo(
    () => approvals.filter((a) => a.status === "pending"),
    [approvals]
  );

  const globalMode = useMemo(
    () =>
      initialIntegrations.some((i) => i.mode === "LIVE") ? "LIVE" : "DEMO",
    [initialIntegrations]
  );

  const value: UltronContextValue = {
    integrations: initialIntegrations,
    globalMode,
    settings,
    updateSetting,
    approvals,
    pendingApprovals,
    queueApproval,
    approveAction,
    cancelAction,
    tasks,
    addTask,
    toggleTask,
    deleteTask,
    memories,
    suggestions,
    addMemory,
    updateMemory,
    deleteMemory,
    acceptSuggestion,
    dismissSuggestion,
    watchlist,
    addTicker,
    removeTicker,
    actionLog,
    logAction,
    refreshServerState,
    pushToast,
    approvalsOpen,
    setApprovalsOpen,
  };

  return (
    <UltronContext.Provider value={value}>
      {children}
      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </UltronContext.Provider>
  );
}

export function useUltron() {
  const ctx = useContext(UltronContext);
  if (!ctx) {
    throw new Error("useUltron must be used inside UltronProvider");
  }
  return ctx;
}
