export type IntegrationMode = "LIVE" | "DEMO";

export interface YouTubeChannelStats {
  mode: IntegrationMode;
  id: string;
  handle: string;
  name: string;
  description: string;
  subscriberCount: number;
  videoCount: number;
  viewCount: number;
  watchHoursLast90d: number;
  monetizationTargetSubs: number;
  monetizationTargetWatchHours: number;
  avatarInitials: string;
}

export type AnalyticsRange = "28d" | "60d" | "90d";

export interface YouTubeAnalyticsPoint {
  date: string;
  views: number;
  subscribers: number;
  watchHours: number;
}

export interface YouTubeAnalyticsSummary {
  mode: IntegrationMode;
  range: AnalyticsRange;
  views: number;
  watchHours: number;
  subscribersGained: number;
  avgViewDurationSec: number;
  viewsDeltaPct: number;
  watchHoursDeltaPct: number;
  subsDeltaPct: number;
  series: YouTubeAnalyticsPoint[];
}

export interface YouTubeVideo {
  id: string;
  title: string;
  publishedAt: string;
  duration: string;
  views: number;
  likes: number;
  commentsCount: number;
  ctrPct: number;
  avgViewDuration: string;
  status: "published" | "scheduled";
}

export interface YouTubeComment {
  id: string;
  videoId: string;
  videoTitle: string;
  author: string;
  text: string;
  publishedAt: string;
  likes: number;
  aiDraftReply: string;
  replied?: boolean;
}

export interface VideoIdea {
  id: string;
  title: string;
  hook: string;
  angle: string;
  estimatedPotential: "High" | "Breakout" | "Steady";
}

export interface ScriptLabOutput {
  titleOptions: string[];
  hook: string;
  scriptSections: { label: string; duration: string; content: string }[];
  description: string;
  tags: string[];
  thumbnailText: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  startIso: string;
  endIso: string;
  timeLabelIST: string;
  meetUrl?: string;
  guests: string[];
  location?: string;
  notes?: string;
}

export type MeetingBotStatus = "idle" | "joining" | "in_call" | "done" | "error";

export interface MeetingRecord {
  id: string;
  eventId: string;
  title: string;
  botName: string;
  botStatus: MeetingBotStatus;
  startedAtLabel: string;
  summary: string;
  decisions: string[];
  actionItems: { id: string; title: string; dueAt: string; added?: boolean }[];
  transcriptPreview: { speaker: string; text: string; time: string }[];
}

export type CallIntent = "Brand deal" | "Personal" | "Spam";

export interface CallRecord {
  id: string;
  callerName: string;
  callerNumber: string;
  startedAtIST: string;
  durationSec: number;
  intent: CallIntent;
  summary: string;
  callbackRequested: boolean;
}

export interface ReceptionistSettings {
  greetingText: string;
  businessHours: string;
  collectFields: string[];
  forwardUrgentTo: string;
}

export interface StockCandle {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  sma50?: number | null;
}

export interface StockNewsItem {
  id: string;
  headline: string;
  source: string;
  publishedAt: string;
}

export interface StockSnapshot {
  mode: IntegrationMode;
  ticker: string;
  exchange: "NSE" | "BSE" | "NASDAQ" | "NYSE";
  name: string;
  currency: "INR" | "USD";
  price: number;
  changePct: number;
  volume: number;
  sma50: number | null;
  sma200: number | null;
  rsi14: number | null;
  candles: StockCandle[];
  news: StockNewsItem[];
}

export interface StockResearchNote {
  ticker: string;
  trend: string;
  keyLevels: string[];
  risks: string[];
  whatToWatch: string[];
  generatedAtIST: string;
}

export interface MemoryItem {
  id: string;
  key: string;
  value: string;
  category: "Profile" | "Channel" | "Preference" | "Style";
  createdAt: string;
}

export interface MemorySuggestion {
  id: string;
  key: string;
  value: string;
  reason: string;
}

export interface TaskItem {
  id: string;
  title: string;
  dueAt: string;
  done: boolean;
  source: "meeting" | "chat" | "manual";
}

export interface PendingApproval {
  id: string;
  tool:
    | "post_comment_reply"
    | "schedule_upload"
    | "create_event"
    | "send_notetaker"
    | "start_callback";
  title: string;
  summary: string;
  payload: Record<string, string | string[] | number | boolean>;
  createdAtIST: string;
  status: "pending" | "approved" | "cancelled";
}

export interface ActionLogEntry {
  id: string;
  timeIST: string;
  tool: string;
  inputSummary: string;
  resultSummary: string;
  ok: boolean;
}
