import type {
  AnalyticsRange,
  ScriptLabOutput,
  VideoIdea,
  YouTubeAnalyticsPoint,
  YouTubeAnalyticsSummary,
  YouTubeChannelStats,
  YouTubeComment,
  YouTubeVideo,
} from "../types";

export const MOCK_CHANNEL_STATS: YouTubeChannelStats = {
  mode: "DEMO",
  id: "UC_BEYOND_THE_UNKNOWN_DEMO",
  handle: "@beyondtheunknown",
  name: "Beyond The Unknown",
  description:
    "Deep-dive mysteries, space anomalies, Indian tech lore & unexplained science.",
  subscriberCount: 46420,
  videoCount: 148,
  viewCount: 6840210,
  watchHoursLast90d: 18420,
  monetizationTargetSubs: 1000,
  monetizationTargetWatchHours: 4000,
  avatarInitials: "BU",
};

function buildAnalyticsSeries(days: number): YouTubeAnalyticsPoint[] {
  const points: YouTubeAnalyticsPoint[] = [];
  const baseDate = new Date("2026-12-05T00:00:00+05:30");
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(baseDate.getTime() - i * 86_400_000);
    const label = d.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
    });
    const wave = Math.sin(i * 0.42) * 2100 + Math.cos(i * 0.17) * 1400;
    const spike = i % 7 === 2 ? 4200 : 0;
    const views = Math.max(3200, Math.round(7800 + wave + spike));
    const subscribers = Math.max(18, Math.round(views / 145));
    const watchHours = Math.round(views * 0.085);
    points.push({ date: label, views, subscribers, watchHours });
  }
  return points;
}

export function getMockAnalytics(range: AnalyticsRange): YouTubeAnalyticsSummary {
  const days = range === "28d" ? 28 : range === "60d" ? 60 : 90;
  const series = buildAnalyticsSeries(days);
  const views = series.reduce((s, p) => s + p.views, 0);
  const watchHours = series.reduce((s, p) => s + p.watchHours, 0);
  const subscribersGained = series.reduce((s, p) => s + p.subscribers, 0);

  return {
    mode: "DEMO",
    range,
    views,
    watchHours,
    subscribersGained,
    avgViewDurationSec: range === "28d" ? 318 : range === "60d" ? 304 : 296,
    viewsDeltaPct: range === "28d" ? 18.4 : range === "60d" ? 14.2 : 22.9,
    watchHoursDeltaPct: range === "28d" ? 12.6 : range === "60d" ? 10.8 : 19.4,
    subsDeltaPct: range === "28d" ? 9.3 : range === "60d" ? 11.7 : 15.1,
    series,
  };
}

export const MOCK_VIDEOS: YouTubeVideo[] = [
  {
    id: "vid-1",
    title: "ISRO's Hidden Signal? The 19-Minute Mars Anomaly Explained",
    publishedAt: "2 days ago",
    duration: "14:22",
    views: 84210,
    likes: 6420,
    commentsCount: 418,
    ctrPct: 8.9,
    avgViewDuration: "07:45",
    status: "published",
  },
  {
    id: "vid-2",
    title: "Why Deep Ocean Maps Still Have Blacked-Out Zones in 2026",
    publishedAt: "9 days ago",
    duration: "16:08",
    views: 112450,
    likes: 8910,
    commentsCount: 625,
    ctrPct: 9.4,
    avgViewDuration: "08:30",
    status: "published",
  },
  {
    id: "vid-3",
    title: "The Forgotten Indian Mathematician Who Predicted Black Hole Noise",
    publishedAt: "16 days ago",
    duration: "12:51",
    views: 68900,
    likes: 5310,
    commentsCount: 304,
    ctrPct: 7.6,
    avgViewDuration: "06:52",
    status: "published",
  },
  {
    id: "vid-4",
    title: "3I/ATLAS & Interstellar Objects: What NASA Isn't Putting on Headlines",
    publishedAt: "Scheduled · Today 7:00 PM IST",
    duration: "15:10",
    views: 0,
    likes: 0,
    commentsCount: 0,
    ctrPct: 0,
    avgViewDuration: "00:00",
    status: "scheduled",
  },
];

export const MOCK_COMMENTS: YouTubeComment[] = [
  {
    id: "cmt-1",
    videoId: "vid-1",
    videoTitle: "ISRO's Hidden Signal? The 19-Minute Mars Anomaly Explained",
    author: "@AaravSpace",
    text: "Bhai the pacing in the first 3 minutes was insane! Can you make a follow-up on Chandrayaan-4's landing zone?",
    publishedAt: "3 hours ago",
    likes: 142,
    aiDraftReply:
      "Shukriya Aarav! Chandrayaan-4 ke south-pole landing zone par already research chal rahi hai — next week deep dive aa raha hai.",
  },
  {
    id: "cmt-2",
    videoId: "vid-1",
    videoTitle: "ISRO's Hidden Signal? The 19-Minute Mars Anomaly Explained",
    author: "@Neha_K",
    text: "Wait, was that telemetry drop caused by solar conjunction or antenna handoff?",
    publishedAt: "5 hours ago",
    likes: 58,
    aiDraftReply:
      "Great catch Neha! It was mainly a Deep Space Network handoff window combined with plasma interference near solar conjunction.",
  },
  {
    id: "cmt-3",
    videoId: "vid-2",
    videoTitle: "Why Deep Ocean Maps Still Have Blacked-Out Zones in 2026",
    author: "@RohanTechLore",
    text: "That Mariana Trench sonar visual blew my mind. What software did you use for the 3D terrain?",
    publishedAt: "1 day ago",
    likes: 89,
    aiDraftReply:
      "Thanks Rohan! Humne Blender + NOAA bathymetry heightmaps use kiye the for that 3D sonar pass.",
  },
];

export const MOCK_IDEAS: VideoIdea[] = [
  {
    id: "idea-1",
    title: "Why Every Space Agency Is Racing to Moon's Dark Crater in 2027",
    hook: "There is a crater on the Moon where the Sun hasn't shone in 2 billion years — and 4 countries want the exact same ridge.",
    angle: "Combines your top-performing space mystery format with upcoming Artemis & Chandrayaan milestones.",
    estimatedPotential: "Breakout",
  },
  {
    id: "idea-2",
    title: "The Subsea Cable Mystery: How 98% of India's Internet Crosses 1 Chokepoint",
    hook: "If three anchors drag in one narrow sea lane tonight, half of Mumbai's cloud traffic stalls in 40 milliseconds.",
    angle: "Bridges ocean exploration (your 112K video) with Indian tech infrastructure.",
    estimatedPotential: "High",
  },
  {
    id: "idea-3",
    title: "5 Signals Recorded by Radio Telescopes That Still Have No Natural Explanation",
    hook: "Not every signal from deep space repeats — one lasted 72 seconds in 1977 and changed SETI forever.",
    angle: "High-retention countdown documentary with atmospheric sound design.",
    estimatedPotential: "High",
  },
];

export function buildMockScript(ideaTitle: string, length: string = "12 min"): ScriptLabOutput {
  return {
    titleOptions: [
      ideaTitle,
      `The Truth Behind: ${ideaTitle.slice(0, 42)}`,
      `Why Scientists Still Can't Explain ${ideaTitle.slice(0, 32)}`,
    ],
    hook:
      "00:00–00:35 — Imagine looking at a radar screen at 2:14 AM IST and seeing an object move against every law of orbital mechanics. In the next 12 minutes, we trace the raw telemetry that almost got buried.",
    scriptSections: [
      {
        label: "01 · Cold Open & Mystery Setup",
        duration: "0:00 – 1:45",
        content:
          "Start with ambient telemetry beeps and the timestamp. Introduce the anomaly in crisp Hinglish/English contrast so viewers feel inside a control room.",
      },
      {
        label: "02 · The Data & First Hypothesis",
        duration: "1:45 – 5:30",
        content:
          "Break down the baseline numbers visually. Rule out instrument glitch and atmospheric noise with clear 3D diagram callouts.",
      },
      {
        label: "03 · The Turning Point Discovery",
        duration: `5:30 – 9:30 (${length})`,
        content:
          "Reveal the overlooked archival log from 2024 that connects the pattern across two independent observatories.",
      },
      {
        label: "04 · Open Question & Outro CTA",
        duration: "9:30 – End",
        content:
          "Summarize what is verified vs speculative, and ask viewers which anomaly to investigate in next Saturday's drop.",
      },
    ],
    description: `${ideaTitle}\n\nIn today's episode of Beyond The Unknown, we unpack the verified telemetry, open questions, and what researchers are watching next.\n\nChapters:\n00:00 The Anomaly\n01:45 Raw Telemetry\n05:30 The Archive Clue\n09:30 What Happens Next`,
    tags: [
      "beyond the unknown",
      "space mystery",
      "science documentary",
      "unexplained phenomena",
      "hindi english explainer",
    ],
    thumbnailText: "THEY MISSED THIS",
  };
}
