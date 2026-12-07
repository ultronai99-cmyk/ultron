import type { ActionLogEntry, PendingApproval, TaskItem } from "../types";

export const MOCK_TASKS: TaskItem[] = [
  {
    id: "tsk-1",
    title: "Review Ep. 149 final colour grade before 7:00 PM IST premiere",
    dueAt: "Today · 5:30 PM IST",
    done: false,
    source: "manual",
  },
  {
    id: "tsk-2",
    title: "Reply to top 3 comments on Mars Anomaly video",
    dueAt: "Today · 8:30 PM IST",
    done: false,
    source: "chat",
  },
  {
    id: "tsk-3",
    title: "Send updated rate card to Ananya (Hostinger India)",
    dueAt: "Tomorrow · 11:00 AM IST",
    done: false,
    source: "chat",
  },
  {
    id: "tsk-4",
    title: "Approve 3 thumbnail mockups in Figma",
    dueAt: "Dec 07 · 12:00 PM IST",
    done: true,
    source: "meeting",
  },
];

export const MOCK_PENDING_APPROVALS: PendingApproval[] = [
  {
    id: "apr-1",
    tool: "post_comment_reply",
    title: "Post YouTube Comment Reply",
    summary: "Reply to @AaravSpace on 'ISRO's Hidden Signal?'",
    payload: {
      videoTitle: "ISRO's Hidden Signal? The 19-Minute Mars Anomaly Explained",
      author: "@AaravSpace",
      replyText:
        "Shukriya Aarav! Chandrayaan-4 ke south-pole landing zone par already research chal rahi hai — next week deep dive aa raha hai.",
    },
    createdAtIST: "2:15 PM IST",
    status: "pending",
  },
  {
    id: "apr-2",
    tool: "schedule_upload",
    title: "Schedule Video Publish",
    summary: "Set Ep. 149 ('3I/ATLAS & Interstellar Objects') live at 7:00 PM IST",
    payload: {
      title: "3I/ATLAS & Interstellar Objects: What NASA Isn't Putting on Headlines",
      publishAt: "Today · 7:00 PM IST",
      visibility: "Public",
    },
    createdAtIST: "1:40 PM IST",
    status: "pending",
  },
];

export const MOCK_ACTION_LOG: ActionLogEntry[] = [
  {
    id: "log-1",
    timeIST: "2:28 PM IST",
    tool: "get_channel_stats",
    inputSummary: "{ range: '28d' }",
    resultSummary: "46,420 subs · 28d views 248K (DEMO)",
    ok: true,
  },
  {
    id: "log-2",
    timeIST: "2:15 PM IST",
    tool: "draft_comment_replies",
    inputSummary: "{ videoId: 'vid-1', count: 3 }",
    resultSummary: "3 drafts queued · awaiting approval",
    ok: true,
  },
  {
    id: "log-3",
    timeIST: "1:20 PM IST",
    tool: "get_call_log",
    inputSummary: "{ limit: 10 }",
    resultSummary: "1 new brand deal inquiry logged",
    ok: true,
  },
  {
    id: "log-4",
    timeIST: "12:45 PM IST",
    tool: "analyse_stock",
    inputSummary: "{ ticker: 'RELIANCE.NS' }",
    resultSummary: "Computed RSI(14), SMA(50/200) · research note ready",
    ok: true,
  },
];
