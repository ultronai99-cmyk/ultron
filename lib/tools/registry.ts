import type { FunctionDeclaration } from "@google/genai";
import { z } from "zod";
import { getCalendarAdapter } from "../integrations/calendar";
import { getCallsAdapter } from "../integrations/calls";
import { getMarketAdapter } from "../integrations/market";
import type { PendingApproval } from "../integrations/types";
import { getYouTubeAdapter } from "../integrations/youtube";
import {
  addServerMemory,
  addServerTask,
  appendActionLog,
  isServerPaused,
  listServerMemories,
  listServerTasks,
  queueServerApproval,
  removeServerMemory,
} from "../server-store";

export interface ToolContext {
  paused?: boolean;
  bypassApproval?: boolean;
}

export interface ToolDefinition<TSchema extends z.ZodTypeAny = z.ZodTypeAny> {
  name: string;
  description: string;
  schema: TSchema;
  untrustedOutput?: boolean;
  needsApproval: boolean | ((args: z.infer<TSchema>) => boolean);
  approvalMeta?: (
    args: z.infer<TSchema>
  ) => {
    tool: PendingApproval["tool"];
    title: string;
    summary: string;
    payload: PendingApproval["payload"];
  };
  handler: (args: z.infer<TSchema>) => Promise<unknown>;
}

const EmptySchema = z.object({});

const getChannelStatsTool: ToolDefinition = {
  name: "get_channel_stats",
  description:
    "Fetch YouTube channel subscriber count, total views, video count, and monetization watch-hour progress.",
  schema: EmptySchema,
  needsApproval: false,
  handler: async () => getYouTubeAdapter().getChannelStats(),
};

const getAnalyticsSchema = z.object({
  range: z
    .enum(["28d", "60d", "90d"])
    .default("28d")
    .describe("Time window: 28d, 60d, or 90d"),
});

const getAnalyticsTool: ToolDefinition<typeof getAnalyticsSchema> = {
  name: "get_analytics",
  description:
    "Get YouTube channel analytics (views, watch hours, subscribers gained, avg view duration) over 28d, 60d, or 90d.",
  schema: getAnalyticsSchema,
  needsApproval: false,
  handler: async (args) => getYouTubeAdapter().getAnalytics(args.range),
};

const listRecentVideosTool: ToolDefinition = {
  name: "list_recent_videos",
  description:
    "List recent published and scheduled YouTube videos with views, CTR, likes, and average view duration.",
  schema: EmptySchema,
  untrustedOutput: true,
  needsApproval: false,
  handler: async () => getYouTubeAdapter().listRecentVideos(),
};

const generateIdeasSchema = z.object({
  topic: z
    .string()
    .optional()
    .describe("Optional trend or topic to tailor video ideas around."),
});

const generateIdeasTool: ToolDefinition<typeof generateIdeasSchema> = {
  name: "generate_video_ideas",
  description:
    "Generate high-retention video ideas tailored to the creator's channel and an optional trend topic.",
  schema: generateIdeasSchema,
  needsApproval: false,
  handler: async (args) => getYouTubeAdapter().generateIdeas(args.topic),
};

const writeScriptSchema = z.object({
  idea: z.string().min(3).describe("Video idea or working title."),
  length: z
    .string()
    .optional()
    .describe("Target duration, e.g. '12 min' or '60 sec'."),
});

const writeScriptTool: ToolDefinition<typeof writeScriptSchema> = {
  name: "write_script",
  description:
    "Create a structured YouTube script with opening hook, title options, beats, SEO description, tags, and thumbnail text.",
  schema: writeScriptSchema,
  needsApproval: false,
  handler: async (args) =>
    getYouTubeAdapter().buildScript(args.idea, args.length),
};

const draftCommentsSchema = z.object({
  videoId: z
    .string()
    .optional()
    .describe("Optional YouTube video ID to filter comments."),
});

const draftCommentsTool: ToolDefinition<typeof draftCommentsSchema> = {
  name: "draft_comment_replies",
  description:
    "Fetch latest YouTube comments with AI reply drafts (read-only; does not post).",
  schema: draftCommentsSchema,
  untrustedOutput: true,
  needsApproval: false,
  handler: async (args) => {
    const all = await getYouTubeAdapter().listComments();
    return args.videoId
      ? all.filter((c) => c.videoId === args.videoId)
      : all;
  },
};

const postCommentReplySchema = z.object({
  commentId: z.string().default("cmt-1"),
  author: z.string().default("@AaravSpace"),
  replyText: z.string().min(2).describe("The reply text to post."),
});

const postCommentReplyTool: ToolDefinition<typeof postCommentReplySchema> = {
  name: "post_comment_reply",
  description:
    "Post a reply to a YouTube comment. Always requires explicit user approval before posting.",
  schema: postCommentReplySchema,
  needsApproval: true,
  approvalMeta: (args) => ({
    tool: "post_comment_reply",
    title: "Post YouTube Comment Reply",
    summary: `Reply to ${args.author}`,
    payload: {
      commentId: args.commentId,
      author: args.author,
      replyText: args.replyText,
    },
  }),
  handler: async (args) => ({
    posted: true,
    mode: "DEMO",
    commentId: args.commentId,
    author: args.author,
    replyText: args.replyText,
  }),
};

const scheduleUploadSchema = z.object({
  title: z.string().min(2),
  publishAt: z.string().min(2).describe("Publish time in IST."),
  fileName: z.string().default("ep150_final_4k.mp4"),
  description: z.string().default("Scheduled via ULTRON"),
});

const scheduleUploadTool: ToolDefinition<typeof scheduleUploadSchema> = {
  name: "schedule_upload",
  description:
    "Schedule a YouTube video upload and publish time. Always requires explicit user approval.",
  schema: scheduleUploadSchema,
  needsApproval: true,
  approvalMeta: (args) => ({
    tool: "schedule_upload",
    title: "Schedule YouTube Upload",
    summary: `Publish "${args.title}" at ${args.publishAt}`,
    payload: {
      fileName: args.fileName,
      title: args.title,
      publishAt: args.publishAt,
      description: args.description,
    },
  }),
  handler: async (args) => ({
    scheduled: true,
    mode: "DEMO",
    title: args.title,
    publishAt: args.publishAt,
  }),
};

const listEventsSchema = z.object({
  range: z.string().optional().describe("e.g. today, week"),
});

const listEventsTool: ToolDefinition<typeof listEventsSchema> = {
  name: "list_events",
  description:
    "List upcoming Google Calendar meetings and Google Meet links in IST.",
  schema: listEventsSchema,
  untrustedOutput: true,
  needsApproval: false,
  handler: async () => getCalendarAdapter().listEvents(),
};

const createEventSchema = z.object({
  title: z.string().min(2),
  timeIST: z.string().default("Tomorrow · 4:00 PM IST"),
  guests: z.array(z.string()).default([]),
});

const createEventTool: ToolDefinition<typeof createEventSchema> = {
  name: "create_event",
  description:
    "Create a Google Calendar event. Requires user approval whenever guests are invited.",
  schema: createEventSchema,
  needsApproval: (args) => args.guests.length > 0,
  approvalMeta: (args) => ({
    tool: "create_event",
    title: "Create Calendar Meeting with Guests",
    summary: `Invite ${args.guests.length} guest(s) to "${args.title}"`,
    payload: {
      title: args.title,
      timeIST: args.timeIST,
      guests: args.guests,
    },
  }),
  handler: async (args) => ({
    created: true,
    mode: "DEMO",
    title: args.title,
    timeIST: args.timeIST,
    guests: args.guests,
  }),
};

const sendNotetakerSchema = z.object({
  meetUrl: z.string().min(5),
  meetingTitle: z.string().default("Google Meet Session"),
});

const sendNotetakerTool: ToolDefinition<typeof sendNotetakerSchema> = {
  name: "send_notetaker",
  description:
    "Dispatch the ULTRON AI Note-Taker bot to join a Google Meet link. Always requires approval.",
  schema: sendNotetakerSchema,
  needsApproval: true,
  approvalMeta: (args) => ({
    tool: "send_notetaker",
    title: "Send AI Note-Taker to Meet",
    summary: `Bot "ULTRON AI Note-Taker" will join ${args.meetingTitle}`,
    payload: {
      botDisplayName: "ULTRON AI Note-Taker (Automated Assistant)",
      meetingTitle: args.meetingTitle,
      meetUrl: args.meetUrl,
    },
  }),
  handler: async (args) => ({
    dispatched: true,
    mode: "DEMO",
    botName: "ULTRON AI Note-Taker",
    meetUrl: args.meetUrl,
  }),
};

const getCallLogTool: ToolDefinition = {
  name: "get_call_log",
  description:
    "Fetch recent AI phone receptionist call logs, caller intents, and summaries.",
  schema: EmptySchema,
  untrustedOutput: true,
  needsApproval: false,
  handler: async () => getCallsAdapter().listCalls(),
};

const stockTickerSchema = z.object({
  ticker: z
    .string()
    .min(1)
    .describe("Stock ticker symbol, e.g. RELIANCE.NS, TCS.NS, NVDA, AAPL"),
});

const getStockSnapshotTool: ToolDefinition<typeof stockTickerSchema> = {
  name: "get_stock_snapshot",
  description:
    "Fetch stock price, % change, volume, code-computed RSI(14), SMA(50/200), and recent news (research only).",
  schema: stockTickerSchema,
  untrustedOutput: true,
  needsApproval: false,
  handler: async (args) => {
    const snap = await getMarketAdapter().getSnapshot(args.ticker);
    return {
      ticker: snap.ticker,
      exchange: snap.exchange,
      price: snap.price,
      currency: snap.currency,
      changePct: snap.changePct,
      rsi14: snap.rsi14,
      sma50: snap.sma50,
      sma200: snap.sma200,
      volume: snap.volume,
      news: snap.news,
    };
  },
};

const analyseStockTool: ToolDefinition<typeof stockTickerSchema> = {
  name: "analyse_stock",
  description:
    "Produce a neutral technical research note (trend, key levels, risks, what to watch) from computed indicators. Research only, never financial advice.",
  schema: stockTickerSchema,
  needsApproval: false,
  handler: async (args) => {
    const adapter = getMarketAdapter();
    const snap = await adapter.getSnapshot(args.ticker);
    return adapter.analyseSnapshot(snap);
  },
};

const rememberSchema = z.object({
  key: z.string().min(1).describe("Short label, e.g. 'Upload days' or 'Sponsor rate'"),
  value: z.string().min(1).describe("Fact to remember"),
  category: z
    .enum(["Profile", "Channel", "Preference", "Style"])
    .default("Preference"),
});

const rememberTool: ToolDefinition<typeof rememberSchema> = {
  name: "remember",
  description: "Save a long-term memory fact about the creator.",
  schema: rememberSchema,
  needsApproval: false,
  handler: async (args) =>
    addServerMemory(args.key, args.value, args.category),
};

const forgetSchema = z.object({
  id: z.string().min(1).describe("Memory item ID to remove."),
});

const forgetTool: ToolDefinition<typeof forgetSchema> = {
  name: "forget",
  description: "Delete a saved memory fact by ID.",
  schema: forgetSchema,
  needsApproval: false,
  handler: async (args) => ({ deleted: removeServerMemory(args.id), id: args.id }),
};

const addTaskSchema = z.object({
  title: z.string().min(2).describe("Task description"),
  dueAt: z.string().default("Today · 8:00 PM IST"),
});

const addTaskTool: ToolDefinition<typeof addTaskSchema> = {
  name: "add_task",
  description: "Add a task with a due date to the creator's task queue.",
  schema: addTaskSchema,
  needsApproval: false,
  handler: async (args) => addServerTask(args.title, args.dueAt, "chat"),
};

const dailyBriefingTool: ToolDefinition = {
  name: "daily_briefing",
  description:
    "Aggregate YouTube stats, upcoming meetings, recent calls, watchlist snapshot, and open tasks into a daily briefing.",
  schema: EmptySchema,
  untrustedOutput: true,
  needsApproval: false,
  handler: async () => {
    const yt = getYouTubeAdapter();
    const cal = getCalendarAdapter();
    const calls = getCallsAdapter();
    const mkt = getMarketAdapter();

    const [channel, analytics, videos, events, callLog, reliance, nvda] =
      await Promise.all([
        yt.getChannelStats(),
        yt.getAnalytics("28d"),
        yt.listRecentVideos(),
        cal.listEvents(),
        calls.listCalls(),
        mkt.getSnapshot("RELIANCE.NS"),
        mkt.getSnapshot("NVDA"),
      ]);

    const openTasks = listServerTasks().filter((t) => !t.done);

    return {
      channel: {
        name: channel.name,
        subscribers: channel.subscriberCount,
        views28d: analytics.views,
        viewsDeltaPct: analytics.viewsDeltaPct,
        scheduledVideo: videos.find((v) => v.status === "scheduled") ?? null,
      },
      nextMeeting: events[0] ?? null,
      recentCallsCount: callLog.length,
      latestBrandCall:
        callLog.find((c) => c.intent === "Brand deal") ?? callLog[0] ?? null,
      watchlistHighlights: [
        {
          ticker: reliance.ticker,
          price: reliance.price,
          currency: reliance.currency,
          changePct: reliance.changePct,
        },
        {
          ticker: nvda.ticker,
          price: nvda.price,
          currency: nvda.currency,
          changePct: nvda.changePct,
        },
      ],
      openTasksCount: openTasks.length,
      topTasks: openTasks.slice(0, 3),
      memoriesLoaded: listServerMemories().length,
    };
  },
};

function asTool<TSchema extends z.ZodTypeAny>(
  tool: ToolDefinition<TSchema>
): ToolDefinition<z.ZodTypeAny> {
  return tool as unknown as ToolDefinition<z.ZodTypeAny>;
}

export const TOOL_REGISTRY: Record<string, ToolDefinition<z.ZodTypeAny>> = {
  get_channel_stats: asTool(getChannelStatsTool),
  get_analytics: asTool(getAnalyticsTool),
  list_recent_videos: asTool(listRecentVideosTool),
  generate_video_ideas: asTool(generateIdeasTool),
  write_script: asTool(writeScriptTool),
  draft_comment_replies: asTool(draftCommentsTool),
  post_comment_reply: asTool(postCommentReplyTool),
  schedule_upload: asTool(scheduleUploadTool),
  list_events: asTool(listEventsTool),
  create_event: asTool(createEventTool),
  send_notetaker: asTool(sendNotetakerTool),
  get_call_log: asTool(getCallLogTool),
  get_stock_snapshot: asTool(getStockSnapshotTool),
  analyse_stock: asTool(analyseStockTool),
  remember: asTool(rememberTool),
  forget: asTool(forgetTool),
  add_task: asTool(addTaskTool),
  daily_briefing: asTool(dailyBriefingTool),
};

function cleanJsonSchemaForGemini(schema: Record<string, unknown>): Record<string, unknown> {
  const clone: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(schema)) {
    if (k === "$schema" || k === "additionalProperties") continue;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      clone[k] = cleanJsonSchemaForGemini(v as Record<string, unknown>);
    } else {
      clone[k] = v;
    }
  }
  return clone;
}

export function getGeminiFunctionDeclarations(): FunctionDeclaration[] {
  return Object.values(TOOL_REGISTRY).map((tool) => {
    const rawJson = z.toJSONSchema(tool.schema) as Record<string, unknown>;
    return {
      name: tool.name,
      description: tool.description,
      parametersJsonSchema: cleanJsonSchemaForGemini(rawJson),
    };
  });
}

export type ToolExecutionOutcome =
  | { status: "ok"; data: unknown; untrusted: boolean }
  | { status: "approval_required"; approval: PendingApproval }
  | { status: "blocked"; error: string };

export async function executeToolCall(
  name: string,
  rawArgs: unknown,
  ctx: ToolContext = {}
): Promise<ToolExecutionOutcome> {
  if (ctx.paused || isServerPaused()) {
    appendActionLog({
      tool: name,
      input: rawArgs,
      result: "Blocked: Pause Ultron switch is ON",
      ok: false,
    });
    return {
      status: "blocked",
      error: "ULTRON is paused. Unpause in Settings to run tools.",
    };
  }

  const def = TOOL_REGISTRY[name];
  if (!def) {
    appendActionLog({
      tool: name,
      input: rawArgs,
      result: "Unknown tool",
      ok: false,
    });
    return { status: "blocked", error: `Unknown tool: ${name}` };
  }

  const parsedResult = def.schema.safeParse(rawArgs ?? {});
  if (!parsedResult.success) {
    appendActionLog({
      tool: name,
      input: rawArgs,
      result: parsedResult.error.message,
      ok: false,
    });
    return {
      status: "blocked",
      error: `Invalid arguments for ${name}: ${parsedResult.error.issues
        .map((i: { message: string }) => i.message)
        .join("; ")}`,
    };
  }

  const parsedArgs = parsedResult.data;
  const requiresApproval =
    typeof def.needsApproval === "function"
      ? def.needsApproval(parsedArgs)
      : def.needsApproval;

  if (requiresApproval && !ctx.bypassApproval) {
    const meta = def.approvalMeta
      ? def.approvalMeta(parsedArgs)
      : {
          tool: "post_comment_reply" as const,
          title: `Approve ${name}`,
          summary: `Execute ${name}`,
          payload: parsedArgs as PendingApproval["payload"],
        };
    const approval = queueServerApproval(meta);
    appendActionLog({
      tool: name,
      input: parsedArgs,
      result: `Queued approval ${approval.id}`,
      ok: true,
    });
    return { status: "approval_required", approval };
  }

  try {
    const data = await def.handler(parsedArgs);
    appendActionLog({
      tool: name,
      input: parsedArgs,
      result: data,
      ok: true,
    });
    return { status: "ok", data, untrusted: Boolean(def.untrustedOutput) };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Tool execution failed";
    appendActionLog({
      tool: name,
      input: parsedArgs,
      result: message,
      ok: false,
    });
    return { status: "blocked", error: message };
  }
}
