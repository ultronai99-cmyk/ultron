import { MOCK_MEMORIES } from "./integrations/mocks/memory";
import {
  MOCK_ACTION_LOG,
  MOCK_PENDING_APPROVALS,
  MOCK_TASKS,
} from "./integrations/mocks/tasks";
import type {
  ActionLogEntry,
  MemoryItem,
  PendingApproval,
  TaskItem,
} from "./integrations/types";
import { summarizeForLog } from "./sanitize";
import { formatISTTime } from "./utils";

interface UltronServerState {
  paused: boolean;
  approvals: PendingApproval[];
  actionLog: ActionLogEntry[];
  tasks: TaskItem[];
  memories: MemoryItem[];
}

const globalForStore = globalThis as typeof globalThis & {
  __ultronServerState?: UltronServerState;
};

function getState(): UltronServerState {
  if (!globalForStore.__ultronServerState) {
    globalForStore.__ultronServerState = {
      paused: false,
      approvals: [...MOCK_PENDING_APPROVALS],
      actionLog: [...MOCK_ACTION_LOG],
      tasks: [...MOCK_TASKS],
      memories: [...MOCK_MEMORIES],
    };
  }
  return globalForStore.__ultronServerState;
}

export function isServerPaused(): boolean {
  return getState().paused;
}

export function setServerPaused(paused: boolean): void {
  getState().paused = paused;
}

export function listServerApprovals(): PendingApproval[] {
  return getState().approvals;
}

export function listPendingApprovals(): PendingApproval[] {
  return getState().approvals.filter((a) => a.status === "pending");
}

export function queueServerApproval(
  item: Omit<PendingApproval, "id" | "createdAtIST" | "status">
): PendingApproval {
  const created: PendingApproval = {
    ...item,
    id: `apr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    createdAtIST: formatISTTime(new Date()),
    status: "pending",
  };
  getState().approvals.unshift(created);
  return created;
}

export function getApprovalById(id: string): PendingApproval | undefined {
  return getState().approvals.find((a) => a.id === id);
}

export function updateApprovalStatus(
  id: string,
  status: PendingApproval["status"],
  payload?: PendingApproval["payload"]
): PendingApproval | null {
  const state = getState();
  const idx = state.approvals.findIndex((a) => a.id === id);
  if (idx === -1) return null;
  const updated: PendingApproval = {
    ...state.approvals[idx],
    status,
    payload: payload ?? state.approvals[idx].payload,
  };
  state.approvals[idx] = updated;
  return updated;
}

export function listServerActionLog(): ActionLogEntry[] {
  return getState().actionLog;
}

export function appendActionLog(entry: {
  tool: string;
  input: unknown;
  result: unknown;
  ok: boolean;
}): ActionLogEntry {
  const created: ActionLogEntry = {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timeIST: formatISTTime(new Date()),
    tool: entry.tool,
    inputSummary: summarizeForLog(entry.input, 120),
    resultSummary: summarizeForLog(entry.result, 140),
    ok: entry.ok,
  };
  getState().actionLog.unshift(created);
  if (getState().actionLog.length > 100) {
    getState().actionLog.length = 100;
  }
  return created;
}

export function listServerTasks(): TaskItem[] {
  return getState().tasks;
}

export function addServerTask(
  title: string,
  dueAt: string,
  source: TaskItem["source"] = "chat"
): TaskItem {
  const task: TaskItem = {
    id: `tsk-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    title: title.trim(),
    dueAt: dueAt.trim() || "Today · 8:00 PM IST",
    done: false,
    source,
  };
  getState().tasks.unshift(task);
  return task;
}

export function listServerMemories(): MemoryItem[] {
  return getState().memories;
}

export function addServerMemory(
  key: string,
  value: string,
  category: MemoryItem["category"] = "Preference"
): MemoryItem {
  const item: MemoryItem = {
    id: `mem-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    key: key.trim(),
    value: value.trim(),
    category,
    createdAt: new Date().toISOString().slice(0, 10),
  };
  getState().memories.unshift(item);
  return item;
}

export function removeServerMemory(id: string): boolean {
  const state = getState();
  const before = state.memories.length;
  state.memories = state.memories.filter((m) => m.id !== id);
  return state.memories.length < before;
}
