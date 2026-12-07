import type { CallRecord, ReceptionistSettings } from "../types";

export const MOCK_CALL_LOGS: CallRecord[] = [
  {
    id: "call-1",
    callerName: "Ananya Verma (Hostinger India)",
    callerNumber: "+91 98201 •••• 42",
    startedAtIST: "Today · 1:18 PM IST",
    durationSec: 142,
    intent: "Brand deal",
    summary:
      "Inquired about a dedicated tech-mystery integration in mid-December. Budget range ₹1.8L–₹2.2L. Requested rate card on email.",
    callbackRequested: true,
  },
  {
    id: "call-2",
    callerName: "Kabir (Audio Engineer)",
    callerNumber: "+91 99104 •••• 19",
    startedAtIST: "Today · 11:05 AM IST",
    durationSec: 78,
    intent: "Personal",
    summary:
      "Confirmed spatial SFX stems for Ep. 149 are uploaded to the shared Drive folder.",
    callbackRequested: false,
  },
  {
    id: "call-3",
    callerName: "Unknown Caller (Loan Desk)",
    callerNumber: "+91 14092 •••• 08",
    startedAtIST: "Yesterday · 6:41 PM IST",
    durationSec: 19,
    intent: "Spam",
    summary:
      "Automated credit-card pitch. Receptionist politely declined and ended the call.",
    callbackRequested: false,
  },
];

export const DEFAULT_RECEPTIONIST_SETTINGS: ReceptionistSettings = {
  greetingText:
    "Namaste, you've reached Om's studio desk. I'm ULTRON, an AI phone assistant. Please share your name and the purpose of your call so I can pass it along.",
  businessHours: "Mon–Sat · 10:00 AM – 7:00 PM IST",
  collectFields: ["Caller Name", "Organization / Brand", "Purpose / Budget", "Callback Window"],
  forwardUrgentTo: "Studio Personal Line (Only Brand Deals & Family)",
};
