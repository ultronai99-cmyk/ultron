import type { MemoryItem, MemorySuggestion } from "../types";

export const MOCK_MEMORIES: MemoryItem[] = [
  {
    id: "mem-1",
    key: "Naam",
    value: "Om",
    category: "Profile",
    createdAt: "2026-11-20",
  },
  {
    id: "mem-2",
    key: "Channel",
    value: "Beyond The Unknown (46K+ subs)",
    category: "Channel",
    createdAt: "2026-11-20",
  },
  {
    id: "mem-3",
    key: "Niche",
    value: "Space anomalies, deep mysteries & Indian tech lore",
    category: "Channel",
    createdAt: "2026-11-22",
  },
  {
    id: "mem-4",
    key: "Upload days",
    value: "Wednesday & Saturday · 7:00 PM IST",
    category: "Channel",
    createdAt: "2026-11-24",
  },
  {
    id: "mem-5",
    key: "Voice & Language",
    value: "English, Hindi & Marathi · Warm, natural human tone",
    category: "Style",
    createdAt: "2026-11-26",
  },
  {
    id: "mem-6",
    key: "Likes",
    value: "High-retention 30s hooks, ISRO/astronomy topics, NSE large-cap tracking",
    category: "Preference",
    createdAt: "2026-12-01",
  },
];

export const MOCK_MEMORY_SUGGESTIONS: MemorySuggestion[] = [
  {
    id: "sug-1",
    key: "Sponsor floor rate",
    value: "₹1.8L minimum for dedicated 60s mid-roll integration",
    reason: "Mentioned during Q4 Sponsorship Sync",
  },
  {
    id: "sug-2",
    key: "Thumbnail rule",
    value: "Max 3 words on thumbnail, high-contrast orange/cyan rim light",
    reason: "Top 3 videos averaged 8.9% CTR with this style",
  },
];
