import type { MeetingRecord } from "../types";

export const MOCK_MEETING_RECORDS: MeetingRecord[] = [
  {
    id: "mtg-1",
    eventId: "evt-prev-1",
    title: "Q4 Sponsorship & Production Pipeline Review",
    botName: "ULTRON AI Note-Taker",
    botStatus: "done",
    startedAtLabel: "Yesterday · 5:00 PM IST",
    summary:
      "Aligned on 2 long-form documentary uploads per week (Wed & Sat 7:00 PM IST). Brand sponsor approved the 60-second mid-roll script with custom tracking link.",
    decisions: [
      "Lock Wednesday & Saturday 7:00 PM IST upload cadence for December.",
      "Use 3-variant A/B thumbnail testing on every new release for the first 6 hours.",
      "Send sponsor invoice #INV-2026-19 upon rough-cut approval.",
    ],
    actionItems: [
      {
        id: "act-1",
        title: "Export 60s mid-roll sponsor read for Ep. 149",
        dueAt: "2026-12-06 14:00 IST",
        added: false,
      },
      {
        id: "act-2",
        title: "Share UTM tracking link with editor before final render",
        dueAt: "2026-12-06 18:00 IST",
        added: false,
      },
      {
        id: "act-3",
        title: "Approve 3 thumbnail mockups in Figma",
        dueAt: "2026-12-07 12:00 IST",
        added: true,
      },
    ],
    transcriptPreview: [
      {
        speaker: "ULTRON AI Note-Taker",
        time: "00:02",
        text: "Joined call. Recording and transcribing as an AI note-taker.",
      },
      {
        speaker: "Om (Host)",
        time: "04:18",
        text: "Let's keep the hook under 32 seconds and push the sponsor integration right after the first curiosity loop.",
      },
      {
        speaker: "Riya (Brand Lead)",
        time: "09:42",
        text: "Works for us! Just include the creator code BEYOND20 on screen for 10 seconds.",
      },
    ],
  },
];
