import type { CalendarEvent } from "../types";

export const MOCK_CALENDAR_EVENTS: CalendarEvent[] = [
  {
    id: "evt-1",
    title: "NordVPN / Creator Tech Sponsorship Sync",
    startIso: "2026-12-05T16:30:00+05:30",
    endIso: "2026-12-05T17:15:00+05:30",
    timeLabelIST: "Today · 4:30 PM – 5:15 PM IST",
    meetUrl: "https://meet.google.com/ult-sync-402",
    guests: ["partnerships@nordcreator.io", "editor@beyondunknown.in"],
    notes: "Discuss Q1 2027 4-video integration package and CPM rates.",
  },
  {
    id: "evt-2",
    title: "Thumbnail & Hook Review — Ep. 149",
    startIso: "2026-12-05T19:30:00+05:30",
    endIso: "2026-12-05T20:00:00+05:30",
    timeLabelIST: "Today · 7:30 PM – 8:00 PM IST",
    meetUrl: "https://meet.google.com/btu-edit-918",
    guests: ["designer@beyondunknown.in"],
    notes: "Lock A/B thumbnail variants before Saturday upload.",
  },
  {
    id: "evt-3",
    title: "Podcast Guest Prep: Dr. Vikram Menon (Astrophysics)",
    startIso: "2026-12-06T11:00:00+05:30",
    endIso: "2026-12-06T11:45:00+05:30",
    timeLabelIST: "Tomorrow · 11:00 AM – 11:45 AM IST",
    meetUrl: "https://meet.google.com/ast-pod-774",
    guests: ["v.menon@iia-astro.org"],
    notes: "Pre-interview mic check and question rundown.",
  },
];
