"use client";

import React, { useEffect, useState } from "react";
import {
  Bot,
  CalendarPlus,
  CheckCircle2,
  ExternalLink,
  ListChecks,
  Plus,
  Users,
  Video,
} from "lucide-react";
import { ApprovalCard } from "@/components/ultron/ApprovalCard";
import { ScreenCard } from "@/components/ultron/ScreenCard";
import { StepChip } from "@/components/ultron/StepChip";
import { UltronButton } from "@/components/ultron/UltronButton";
import { useUltron } from "@/components/ultron/UltronProvider";
import { getCalendarAdapter } from "@/lib/integrations/calendar";
import { getRecallAdapter } from "@/lib/integrations/recall";
import type {
  CalendarEvent,
  MeetingBotStatus,
  MeetingRecord,
} from "@/lib/integrations/types";
import { cn } from "@/lib/utils";

export default function MeetingsPage() {
  const {
    pendingApprovals,
    queueApproval,
    approveAction,
    cancelAction,
    addTask,
    pushToast,
    logAction,
  } = useUltron();

  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [records, setRecords] = useState<MeetingRecord[]>([]);
  const [botStatuses, setBotStatuses] = useState<
    Record<string, MeetingBotStatus>
  >({});

  // Create meeting form
  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newTime, setNewTime] = useState("Tomorrow · 3:00 PM – 3:45 PM IST");
  const [newGuests, setNewGuests] = useState("");

  useEffect(() => {
    void getCalendarAdapter().listEvents().then(setEvents);
    void getRecallAdapter().listMeetingRecords().then(setRecords);
  }, []);

  const handleSendNoteTaker = (evt: CalendarEvent) => {
    const approval = queueApproval({
      tool: "send_notetaker",
      title: "Send AI Note-Taker to Meet",
      summary: `Bot "ULTRON AI Note-Taker" will join ${evt.title}`,
      payload: {
        botDisplayName: "ULTRON AI Note-Taker (Automated Assistant)",
        meetingTitle: evt.title,
        meetUrl: evt.meetUrl ?? "https://meet.google.com/demo-link",
      },
    });
    if (!approval) return;

    // Preview progression when demo-started directly on approval or simulated
    setBotStatuses((prev) => ({ ...prev, [evt.id]: "joining" }));
    window.setTimeout(() => {
      setBotStatuses((prev) => ({ ...prev, [evt.id]: "in_call" }));
    }, 1500);
    window.setTimeout(() => {
      setBotStatuses((prev) => ({ ...prev, [evt.id]: "done" }));
    }, 3600);
  };

  const handleCreateMeeting = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const guestList = newGuests
      .split(",")
      .map((g) => g.trim())
      .filter(Boolean);

    if (guestList.length > 0) {
      queueApproval({
        tool: "create_event",
        title: "Create Calendar Meeting with Guests",
        summary: `Invite ${guestList.length} guest(s) to "${newTitle.trim()}"`,
        payload: {
          title: newTitle.trim(),
          timeIST: newTime,
          guests: guestList,
        },
      });
    } else {
      const created: CalendarEvent = {
        id: `evt-${Date.now()}`,
        title: newTitle.trim(),
        startIso: new Date().toISOString(),
        endIso: new Date().toISOString(),
        timeLabelIST: newTime,
        meetUrl: "https://meet.google.com/ult-new-301",
        guests: [],
      };
      setEvents((prev) => [created, ...prev]);
      logAction({
        tool: "create_event",
        inputSummary: newTitle.trim(),
        resultSummary: "Created personal event (no guests)",
        ok: true,
      });
      pushToast("Personal calendar block created", "success");
    }

    setNewTitle("");
    setNewGuests("");
    setShowCreate(false);
  };

  const handleAddActionItemAsTask = (recordId: string, itemId: string) => {
    const rec = records.find((r) => r.id === recordId);
    const item = rec?.actionItems.find((a) => a.id === itemId);
    if (!item || item.added) return;
    addTask(item.title, item.dueAt, "meeting");
    setRecords((prev) =>
      prev.map((r) =>
        r.id === recordId
          ? {
              ...r,
              actionItems: r.actionItems.map((a) =>
                a.id === itemId ? { ...a, added: true } : a
              ),
            }
          : r
      )
    );
  };

  const meetingApprovals = pendingApprovals.filter(
    (a) => a.tool === "create_event" || a.tool === "send_notetaker"
  );

  return (
    <div className="space-y-6">
      <ScreenCard
        urlOrTitle="calendar.google.com · recall.ai"
        mode="DEMO"
        stepLabel="MEETINGS · 03 / 08"
        headerRight={
          <UltronButton
            size="sm"
            variant="primary"
            onClick={() => setShowCreate((v) => !v)}
          >
            <CalendarPlus className="h-3.5 w-3.5" />
            Create Meeting
          </UltronButton>
        }
      >
        {meetingApprovals.length > 0 && (
          <div className="mb-5 space-y-2.5">
            {meetingApprovals.map((apr) => (
              <ApprovalCard
                key={apr.id}
                approval={apr}
                onApprove={approveAction}
                onCancel={cancelAction}
              />
            ))}
          </div>
        )}

        {showCreate && (
          <form
            onSubmit={handleCreateMeeting}
            className="mb-5 space-y-3 rounded-2xl border border-[#2E6BFF]/30 bg-white p-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-sm font-bold text-[#0E1424]">
                Schedule Google Calendar Event
              </h3>
              <span className="font-mono text-[10px] text-[#64748B]">
                Adding guests triggers an Approval Card
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Meeting title..."
                required
                className="rounded-xl border border-[#E3E6EF] bg-[#F7F8FC] px-3 py-2 text-sm text-[#0E1424]"
              />
              <input
                type="text"
                value={newTime}
                onChange={(e) => setNewTime(e.target.value)}
                placeholder="Time in IST..."
                className="rounded-xl border border-[#E3E6EF] bg-[#F7F8FC] px-3 py-2 text-sm text-[#0E1424]"
              />
            </div>
            <input
              type="text"
              value={newGuests}
              onChange={(e) => setNewGuests(e.target.value)}
              placeholder="Guest emails (comma-separated, optional)..."
              className="w-full rounded-xl border border-[#E3E6EF] bg-[#F7F8FC] px-3 py-2 text-sm text-[#0E1424]"
            />
            <div className="flex justify-end gap-2">
              <UltronButton
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => setShowCreate(false)}
              >
                Cancel
              </UltronButton>
              <UltronButton type="submit" size="sm" variant="primary">
                Save Event
              </UltronButton>
            </div>
          </form>
        )}

        {/* Upcoming Events */}
        <div>
          <h2 className="font-heading text-base font-bold text-[#0E1424]">
            Today & Upcoming (IST)
          </h2>
          <div className="mt-3 grid gap-3 lg:grid-cols-3">
            {events.map((evt) => {
              const botState = botStatuses[evt.id] ?? "idle";
              return (
                <div
                  key={evt.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#E3E6EF] bg-white p-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold text-[#2E6BFF]">
                        {evt.timeLabelIST}
                      </span>
                      {botState !== "idle" && (
                        <StepChip
                          label={`BOT: ${botState.replace("_", " ")}`}
                          variant={
                            botState === "done"
                              ? "success"
                              : botState === "in_call"
                              ? "cyan"
                              : "orange"
                          }
                        />
                      )}
                    </div>
                    <h3 className="mt-2 font-heading text-sm font-bold text-[#0E1424]">
                      {evt.title}
                    </h3>
                    {evt.notes && (
                      <p className="mt-1.5 text-xs text-[#475569]">
                        {evt.notes}
                      </p>
                    )}
                    <div className="mt-3 flex items-center gap-1.5 text-xs text-[#64748B]">
                      <Users className="h-3.5 w-3.5" />
                      <span>
                        {evt.guests.length > 0
                          ? evt.guests.join(", ")
                          : "Solo block"}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#E3E6EF] pt-3">
                    {evt.meetUrl && (
                      <a
                        href={evt.meetUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#E3E6EF] bg-[#F7F8FC] px-3 text-xs font-semibold text-[#0E1424] hover:bg-[#E3E6EF]/60"
                      >
                        <Video className="h-3.5 w-3.5 text-[#2E6BFF]" />
                        Meet
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    <UltronButton
                      size="sm"
                      variant="primary"
                      onClick={() => handleSendNoteTaker(evt)}
                    >
                      <Bot className="h-3.5 w-3.5" />
                      Send Note-Taker
                    </UltronButton>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Post-Meeting Summaries & Action Items */}
        <div className="mt-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-heading text-base font-bold text-[#0E1424]">
              Meeting Notes & Extracted Action Items
            </h2>
            <span className="font-mono text-[11px] text-[#64748B]">
              Bot identity: &quot;ULTRON AI Note-Taker&quot;
            </span>
          </div>

          {records.map((rec) => (
            <div
              key={rec.id}
              className="rounded-2xl border border-[#E3E6EF] bg-white p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-heading text-base font-bold text-[#0E1424]">
                    {rec.title}
                  </h3>
                  <p className="font-mono text-[11px] text-[#64748B]">
                    {rec.startedAtLabel} · Recorded by {rec.botName}
                  </p>
                </div>
                <StepChip label="DONE" variant="success" />
              </div>

              <p className="mt-3 rounded-xl border border-[#E3E6EF] bg-[#F7F8FC] p-3.5 text-sm leading-relaxed text-[#0E1424]">
                {rec.summary}
              </p>

              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <div>
                  <h4 className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#2E6BFF]">
                    Key Decisions
                  </h4>
                  <ul className="mt-2 space-y-1.5">
                    {rec.decisions.map((d, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2 text-xs text-[#475569]"
                      >
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#22C55E]" />
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#FF7A1A]">
                    Action Items (One-Click Tasks)
                  </h4>
                  <div className="mt-2 space-y-2">
                    {rec.actionItems.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[#E3E6EF] bg-[#F7F8FC] px-3 py-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#0E1424]">
                            {item.title}
                          </p>
                          <p className="font-mono text-[10px] text-[#64748B]">
                            Due: {item.dueAt}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={item.added}
                          onClick={() =>
                            handleAddActionItemAsTask(rec.id, item.id)
                          }
                          className={cn(
                            "inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1 font-mono text-[10px] font-bold uppercase transition-all cursor-pointer",
                            item.added
                              ? "bg-[#22C55E]/20 text-[#15803D] cursor-default"
                              : "bg-[#0E1424] text-white hover:bg-[#FF7A1A] hover:text-[#060912]"
                          )}
                        >
                          {item.added ? (
                            <>
                              <ListChecks className="h-3 w-3" /> Added
                            </>
                          ) : (
                            <>
                              <Plus className="h-3 w-3" /> Add Task
                            </>
                          )}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </ScreenCard>
    </div>
  );
}
