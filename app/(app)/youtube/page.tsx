"use client";

import React, { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Calendar,
  Clock,
  Eye,
  Film,
  Lightbulb,
  MessageSquare,
  Sparkles,
  ThumbsUp,
  UploadCloud,
  Users,
} from "lucide-react";
import { ApprovalCard } from "@/components/ultron/ApprovalCard";
import { HudBar } from "@/components/ultron/HudBar";
import { ScreenCard } from "@/components/ultron/ScreenCard";
import { StepChip } from "@/components/ultron/StepChip";
import { UltronButton } from "@/components/ultron/UltronButton";
import { useUltron } from "@/components/ultron/UltronProvider";
import type {
  AnalyticsRange,
  ScriptLabOutput,
  VideoIdea,
  YouTubeAnalyticsSummary,
  YouTubeChannelStats,
  YouTubeComment,
  YouTubeVideo,
} from "@/lib/integrations/types";
import { getYouTubeAdapter } from "@/lib/integrations/youtube";
import { cn, formatCompactNumber } from "@/lib/utils";

type YouTubeTab = "videos" | "ideas" | "script" | "comments" | "schedule";

export default function YouTubePage() {
  const {
    settings,
    pendingApprovals,
    queueApproval,
    approveAction,
    cancelAction,
    pushToast,
  } = useUltron();

  const [channel, setChannel] = useState<YouTubeChannelStats | null>(null);
  const [range, setRange] = useState<AnalyticsRange>("28d");
  const [analytics, setAnalytics] = useState<YouTubeAnalyticsSummary | null>(
    null
  );
  const [videos, setVideos] = useState<YouTubeVideo[]>([]);
  const [comments, setComments] = useState<YouTubeComment[]>([]);
  const [ideas, setIdeas] = useState<VideoIdea[]>([]);
  const [trendInput, setTrendInput] = useState("");
  const [scriptOutput, setScriptOutput] = useState<ScriptLabOutput | null>(
    null
  );
  const [scriptIdeaTitle, setScriptIdeaTitle] = useState(
    "Why Every Space Agency Is Racing to Moon's Dark Crater in 2027"
  );
  const [activeTab, setActiveTab] = useState<YouTubeTab>("videos");
  const [animatedSubs, setAnimatedSubs] = useState(0);

  // Schedule upload form state
  const [uploadTitle, setUploadTitle] = useState(
    "The Hidden Lunar Crater Signal: Full Breakdown"
  );
  const [uploadTime, setUploadTime] = useState("2026-12-06T19:00");
  const [uploadFileName, setUploadFileName] = useState("ep150_final_4k.mp4");
  const [uploadDesc, setUploadDesc] = useState(
    "Deep-dive space mystery documentary on Beyond The Unknown."
  );

  useEffect(() => {
    const adapter = getYouTubeAdapter();
    void (async () => {
      const [ch, vids, cmts, idList, scr] = await Promise.all([
        adapter.getChannelStats(),
        adapter.listRecentVideos(),
        adapter.listComments(),
        adapter.generateIdeas(),
        adapter.buildScript(scriptIdeaTitle, "12 min"),
      ]);
      setChannel(ch);
      setVideos(vids);
      setComments(cmts);
      setIdeas(idList);
      setScriptOutput(scr);
    })();
  }, [scriptIdeaTitle]);

  useEffect(() => {
    const adapter = getYouTubeAdapter();
    void adapter.getAnalytics(range).then(setAnalytics);
  }, [range]);

  // Animated subscriber count-up
  useEffect(() => {
    if (!channel) return;
    const target = channel.subscriberCount;
    const start = Math.max(0, target - 1400);
    const steps = 28;
    let currentStep = 0;
    const id = window.setInterval(() => {
      currentStep += 1;
      const eased = 1 - Math.pow(1 - currentStep / steps, 3);
      setAnimatedSubs(Math.round(start + (target - start) * eased));
      if (currentStep >= steps) window.clearInterval(id);
    }, 24);
    return () => window.clearInterval(id);
  }, [channel]);

  const handleGenerateIdeas = async (e: React.FormEvent) => {
    e.preventDefault();
    const adapter = getYouTubeAdapter();
    const nextIdeas = await adapter.generateIdeas(trendInput);
    setIdeas(nextIdeas);
    pushToast("Generated fresh video ideas", "success");
  };

  const handleSelectIdeaForScript = async (title: string) => {
    setScriptIdeaTitle(title);
    const adapter = getYouTubeAdapter();
    const scr = await adapter.buildScript(title, "12 min");
    setScriptOutput(scr);
    setActiveTab("script");
    pushToast("Loaded idea into Script Lab", "success");
  };

  const handleRequestReplyApproval = (comment: YouTubeComment) => {
    queueApproval({
      tool: "post_comment_reply",
      title: "Post YouTube Comment Reply",
      summary: `Reply to ${comment.author} on '${comment.videoTitle}'`,
      payload: {
        commentId: comment.id,
        author: comment.author,
        replyText: comment.aiDraftReply,
      },
    });
  };

  const handleScheduleUpload = (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings.allowUploads) {
      pushToast(
        "Enable 'Allow uploads' in Settings to unlock youtube.upload scope",
        "warning"
      );
      return;
    }
    queueApproval({
      tool: "schedule_upload",
      title: "Schedule YouTube Upload",
      summary: `Publish "${uploadTitle}" at ${uploadTime} IST`,
      payload: {
        fileName: uploadFileName,
        title: uploadTitle,
        publishAt: uploadTime,
        description: uploadDesc,
      },
    });
  };

  const youtubePendingApprovals = pendingApprovals.filter(
    (a) => a.tool === "post_comment_reply" || a.tool === "schedule_upload"
  );

  return (
    <div className="space-y-6">
      <ScreenCard
        urlOrTitle={`youtube.com/${channel?.handle ?? "@beyondtheunknown"}`}
        mode={channel?.mode ?? "DEMO"}
        stepLabel="STUDIO · 02 / 08"
      >
        {/* Channel Banner + Header */}
        <div className="overflow-hidden rounded-[22px] border border-[#E3E6EF] bg-white">
          <div
            className="relative h-28 w-full sm:h-36"
            style={{
              background:
                "linear-gradient(120deg, #060912 0%, #152242 52%, #FF7A1A 140%)",
            }}
          >
            <div className="absolute inset-0 opacity-30 bg-[radial-gradient(circle_at_80%_20%,#3CC8FF,transparent_55%)]" />
            <div className="absolute bottom-3 right-4 flex items-center gap-2">
              <StepChip label="CREATOR COMMAND" variant="dark" />
            </div>
          </div>

          <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="flex items-center gap-4">
              <div className="-mt-10 flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border-4 border-white bg-gradient-to-br from-[#FF7A1A] to-[#2E6BFF] font-display text-xl text-white shadow-lg sm:h-20 sm:w-20">
                {channel?.avatarInitials ?? "BU"}
              </div>
              <div>
                <h1 className="font-heading text-xl font-bold text-[#0E1424] sm:text-2xl">
                  {channel?.name ?? "Beyond The Unknown"}
                </h1>
                <p className="text-xs text-[#64748B] sm:text-sm">
                  {channel?.description}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-6 border-t border-[#E3E6EF] pt-3 sm:border-t-0 sm:pt-0">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#64748B]">
                  Subscribers
                </div>
                <div className="font-heading text-2xl font-bold text-[#0E1424]">
                  {animatedSubs.toLocaleString("en-IN")}
                </div>
              </div>
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#64748B]">
                  Videos
                </div>
                <div className="font-heading text-2xl font-bold text-[#0E1424]">
                  {channel?.videoCount ?? 148}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Range Selector + KPI Tiles */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-heading text-base font-bold text-[#0E1424]">
            Channel Performance
          </h2>
          <div className="inline-flex rounded-full border border-[#E3E6EF] bg-white p-1">
            {(["28d", "60d", "90d"] as AnalyticsRange[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={cn(
                  "rounded-full px-3 py-1 font-mono text-xs font-bold uppercase transition-all cursor-pointer",
                  range === r
                    ? "bg-[#0E1424] text-white"
                    : "text-[#64748B] hover:text-[#0E1424]"
                )}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#E3E6EF] bg-white p-4">
            <div className="flex items-center justify-between text-[#64748B]">
              <span className="font-mono text-[10px] uppercase tracking-wider">
                Views
              </span>
              <Eye className="h-4 w-4 text-[#FF7A1A]" />
            </div>
            <div className="mt-2 font-heading text-2xl font-bold">
              {analytics ? formatCompactNumber(analytics.views) : "—"}
            </div>
            <div className="mt-1 font-mono text-[11px] font-semibold text-[#16A34A]">
              +{analytics?.viewsDeltaPct ?? 0}% vs prior
            </div>
          </div>

          <div className="rounded-2xl border border-[#E3E6EF] bg-white p-4">
            <div className="flex items-center justify-between text-[#64748B]">
              <span className="font-mono text-[10px] uppercase tracking-wider">
                Watch Hours
              </span>
              <Clock className="h-4 w-4 text-[#2E6BFF]" />
            </div>
            <div className="mt-2 font-heading text-2xl font-bold">
              {analytics ? formatCompactNumber(analytics.watchHours) : "—"}
            </div>
            <div className="mt-1 font-mono text-[11px] font-semibold text-[#16A34A]">
              +{analytics?.watchHoursDeltaPct ?? 0}% vs prior
            </div>
          </div>

          <div className="rounded-2xl border border-[#E3E6EF] bg-white p-4">
            <div className="flex items-center justify-between text-[#64748B]">
              <span className="font-mono text-[10px] uppercase tracking-wider">
                Subs Gained
              </span>
              <Users className="h-4 w-4 text-[#3CC8FF]" />
            </div>
            <div className="mt-2 font-heading text-2xl font-bold">
              +{analytics ? formatCompactNumber(analytics.subscribersGained) : "—"}
            </div>
            <div className="mt-1 font-mono text-[11px] font-semibold text-[#16A34A]">
              +{analytics?.subsDeltaPct ?? 0}% velocity
            </div>
          </div>

          <div className="rounded-2xl border border-[#E3E6EF] bg-white p-4">
            <div className="flex items-center justify-between text-[#64748B]">
              <span className="font-mono text-[10px] uppercase tracking-wider">
                Avg View Dur.
              </span>
              <Film className="h-4 w-4 text-[#FF7A1A]" />
            </div>
            <div className="mt-2 font-heading text-2xl font-bold">
              {analytics
                ? `${Math.floor(analytics.avgViewDurationSec / 60)}:${String(
                    analytics.avgViewDurationSec % 60
                  ).padStart(2, "0")}`
                : "—"}
            </div>
            <div className="mt-1 font-mono text-[11px] text-[#64748B]">
              Target &gt; 05:00 min
            </div>
          </div>
        </div>

        {/* Analytics Chart + Monetization Card */}
        <div className="mt-5 grid gap-4 lg:grid-cols-3">
          <div className="rounded-2xl border border-[#E3E6EF] bg-white p-4 lg:col-span-2">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-heading text-sm font-bold text-[#0E1424]">
                  Views & Subscriber Growth ({range})
                </h3>
                <p className="text-xs text-[#64748B]">
                  Orange: Daily Views · Blue: Daily Subscribers
                </p>
              </div>
              <div className="flex items-center gap-3 font-mono text-[11px]">
                <span className="flex items-center gap-1.5 text-[#0E1424]">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#FF7A1A]" />
                  Views
                </span>
                <span className="flex items-center gap-1.5 text-[#0E1424]">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#2E6BFF]" />
                  Subs
                </span>
              </div>
            </div>

            <div className="h-[240px] w-full">
              {analytics && (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={analytics.series}>
                    <defs>
                      <linearGradient id="ytViewsFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#FF7A1A" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#FF7A1A" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E3E6EF" />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 11, fill: "#64748B" }}
                      tickLine={false}
                      axisLine={false}
                      minTickGap={22}
                    />
                    <YAxis
                      yAxisId="views"
                      tick={{ fontSize: 11, fill: "#64748B" }}
                      tickLine={false}
                      axisLine={false}
                      width={46}
                    />
                    <YAxis
                      yAxisId="subs"
                      orientation="right"
                      tick={{ fontSize: 11, fill: "#2E6BFF" }}
                      tickLine={false}
                      axisLine={false}
                      width={36}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0E1424",
                        border: "1px solid rgba(255,255,255,0.14)",
                        borderRadius: "14px",
                        color: "#FFFFFF",
                        fontSize: "12px",
                      }}
                    />
                    <Area
                      yAxisId="views"
                      type="monotone"
                      dataKey="views"
                      stroke="#FF7A1A"
                      strokeWidth={2.4}
                      fill="url(#ytViewsFill)"
                    />
                    <Area
                      yAxisId="subs"
                      type="monotone"
                      dataKey="subscribers"
                      stroke="#2E6BFF"
                      strokeWidth={2}
                      fillOpacity={0}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Monetization Progress Card */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#E3E6EF] bg-white p-4">
            <div>
              <div className="flex items-center justify-between">
                <h3 className="font-heading text-sm font-bold text-[#0E1424]">
                  Monetization Milestones
                </h3>
                <StepChip label="YPP ELIGIBLE" variant="success" />
              </div>
              <p className="mt-1 text-xs text-[#64748B]">
                Live thresholds tracked from YouTube Analytics.
              </p>

              <div className="mt-5 space-y-5">
                <HudBar
                  lightSurface
                  value={Math.min(
                    channel?.subscriberCount ?? 46420,
                    channel?.monetizationTargetSubs ?? 1000
                  )}
                  max={channel?.monetizationTargetSubs ?? 1000}
                  segments={12}
                  label="Subscribers (Target 1,000)"
                  rightLabel={`${(channel?.subscriberCount ?? 46420).toLocaleString(
                    "en-IN"
                  )} / 1,000`}
                />

                <HudBar
                  lightSurface
                  value={Math.min(
                    channel?.watchHoursLast90d ?? 18420,
                    channel?.monetizationTargetWatchHours ?? 4000
                  )}
                  max={channel?.monetizationTargetWatchHours ?? 4000}
                  segments={12}
                  label="Public Watch Hours (Target 4,000)"
                  rightLabel={`${(
                    channel?.watchHoursLast90d ?? 18420
                  ).toLocaleString("en-IN")} / 4,000`}
                />
              </div>
            </div>

            <div className="mt-5 rounded-xl border border-[#E3E6EF] bg-[#F7F8FC] p-3 text-xs text-[#475569]">
              Both YouTube Partner Program thresholds are exceeded. Focus metric:
              <strong> Avg View Duration &gt; 8:00</strong> to maximize mid-roll RPM.
            </div>
          </div>
        </div>

        {/* Studio Tabs */}
        <div className="mt-6 flex flex-wrap gap-2 border-b border-[#E3E6EF] pb-3">
          {(
            [
              { id: "videos", label: "Videos", icon: Film },
              { id: "ideas", label: "Ideas", icon: Lightbulb },
              { id: "script", label: "Script Lab", icon: Sparkles },
              { id: "comments", label: "Comments", icon: MessageSquare },
              { id: "schedule", label: "Schedule", icon: UploadCloud },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full px-4 py-2 font-heading text-xs font-bold transition-all cursor-pointer",
                  active
                    ? "bg-[#0E1424] text-white shadow-sm"
                    : "border border-[#E3E6EF] bg-white text-[#475569] hover:text-[#0E1424]"
                )}
              >
                <Icon
                  className={cn(
                    "h-3.5 w-3.5",
                    active ? "text-[#FF7A1A]" : "text-[#64748B]"
                  )}
                />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab Contents */}
        <div className="mt-4">
          {activeTab === "videos" && (
            <div className="space-y-3">
              {videos.map((v) => (
                <div
                  key={v.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-[#E3E6EF] bg-white p-4 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <StepChip
                        label={v.status === "scheduled" ? "SCHEDULED" : "PUBLISHED"}
                        variant={v.status === "scheduled" ? "orange" : "cyan"}
                      />
                      <span className="font-mono text-[11px] text-[#64748B]">
                        {v.publishedAt} · {v.duration}
                      </span>
                    </div>
                    <h4 className="font-heading text-sm font-bold text-[#0E1424] sm:text-base">
                      {v.title}
                    </h4>
                  </div>

                  <div className="grid grid-cols-4 gap-3 text-center sm:flex sm:items-center sm:gap-5">
                    <div>
                      <div className="font-mono text-[10px] uppercase text-[#64748B]">
                        Views
                      </div>
                      <div className="font-heading text-sm font-bold">
                        {formatCompactNumber(v.views)}
                      </div>
                    </div>
                    <div>
                      <div className="font-mono text-[10px] uppercase text-[#64748B]">
                        Likes
                      </div>
                      <div className="font-heading text-sm font-bold">
                        {formatCompactNumber(v.likes)}
                      </div>
                    </div>
                    <div>
                      <div className="font-mono text-[10px] uppercase text-[#64748B]">
                        CTR
                      </div>
                      <div className="font-heading text-sm font-bold text-[#FF7A1A]">
                        {v.ctrPct ? `${v.ctrPct}%` : "—"}
                      </div>
                    </div>
                    <div>
                      <div className="font-mono text-[10px] uppercase text-[#64748B]">
                        AVD
                      </div>
                      <div className="font-heading text-sm font-bold">
                        {v.avgViewDuration}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === "ideas" && (
            <div className="space-y-4">
              <form
                onSubmit={handleGenerateIdeas}
                className="flex flex-col gap-2 rounded-2xl border border-[#E3E6EF] bg-white p-3 sm:flex-row"
              >
                <input
                  type="text"
                  value={trendInput}
                  onChange={(e) => setTrendInput(e.target.value)}
                  placeholder="Enter a trend or topic (e.g. Chandrayaan-4, Quantum Chips, Deep Sea)..."
                  className="min-w-0 flex-1 rounded-xl border border-[#E3E6EF] bg-[#F7F8FC] px-3.5 py-2 text-sm text-[#0E1424] focus:border-[#2E6BFF] focus:outline-none"
                />
                <UltronButton type="submit" variant="primary">
                  <Sparkles className="h-4 w-4" />
                  Generate Ideas
                </UltronButton>
              </form>

              <div className="grid gap-3 md:grid-cols-3">
                {ideas.map((idea) => (
                  <div
                    key={idea.id}
                    className="flex flex-col justify-between rounded-2xl border border-[#E3E6EF] bg-white p-4"
                  >
                    <div>
                      <StepChip
                        label={`${idea.estimatedPotential} potential`}
                        variant={
                          idea.estimatedPotential === "Breakout"
                            ? "orange"
                            : "cyan"
                        }
                      />
                      <h4 className="mt-2 font-heading text-sm font-bold text-[#0E1424]">
                        {idea.title}
                      </h4>
                      <p className="mt-2 text-xs leading-relaxed text-[#475569]">
                        <strong>Hook:</strong> {idea.hook}
                      </p>
                      <p className="mt-1.5 text-xs text-[#64748B]">
                        {idea.angle}
                      </p>
                    </div>
                    <UltronButton
                      size="sm"
                      variant="secondary"
                      className="mt-4 w-full"
                      onClick={() => handleSelectIdeaForScript(idea.title)}
                    >
                      Open in Script Lab
                    </UltronButton>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "script" && scriptOutput && (
            <div className="grid gap-4 lg:grid-cols-3">
              <div className="space-y-4 rounded-2xl border border-[#E3E6EF] bg-white p-4 lg:col-span-2">
                <div>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#FF7A1A]">
                    Title Options
                  </span>
                  <ul className="mt-2 space-y-1.5">
                    {scriptOutput.titleOptions.map((t, i) => (
                      <li
                        key={i}
                        className="rounded-xl border border-[#E3E6EF] bg-[#F7F8FC] px-3 py-2 font-heading text-sm font-bold"
                      >
                        0{i + 1}. {t}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-2xl border border-[#FF7A1A]/35 bg-[#FF7A1A]/10 p-3.5">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#FF7A1A]">
                    Opening Hook
                  </span>
                  <p className="mt-1 text-sm font-medium text-[#0E1424]">
                    {scriptOutput.hook}
                  </p>
                </div>

                <div className="space-y-2.5">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#2E6BFF]">
                    Structured Script Beat Sheet
                  </span>
                  {scriptOutput.scriptSections.map((sec) => (
                    <div
                      key={sec.label}
                      className="rounded-xl border border-[#E3E6EF] bg-[#F7F8FC] p-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-heading text-xs font-bold text-[#0E1424]">
                          {sec.label}
                        </span>
                        <span className="font-mono text-[11px] text-[#64748B]">
                          {sec.duration}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#475569]">
                        {sec.content}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-4 rounded-2xl border border-[#E3E6EF] bg-white p-4">
                <div>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#64748B]">
                    Thumbnail Text
                  </span>
                  <div className="mt-2 rounded-2xl bg-[#060912] p-4 text-center font-display text-lg text-[#FF7A1A]">
                    {scriptOutput.thumbnailText}
                  </div>
                </div>

                <div>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#64748B]">
                    SEO Description
                  </span>
                  <pre className="mt-2 whitespace-pre-wrap rounded-xl border border-[#E3E6EF] bg-[#F7F8FC] p-3 font-sans text-xs text-[#475569]">
                    {scriptOutput.description}
                  </pre>
                </div>

                <div>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#64748B]">
                    Tags
                  </span>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {scriptOutput.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full border border-[#E3E6EF] bg-[#F7F8FC] px-2.5 py-1 font-mono text-[10px] text-[#0E1424]"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "comments" && (
            <div className="space-y-4">
              {youtubePendingApprovals.length > 0 && (
                <div className="space-y-2">
                  {youtubePendingApprovals.map((apr) => (
                    <ApprovalCard
                      key={apr.id}
                      approval={apr}
                      onApprove={approveAction}
                      onCancel={cancelAction}
                    />
                  ))}
                </div>
              )}

              <div className="space-y-3">
                {comments.map((cmt) => (
                  <div
                    key={cmt.id}
                    className="rounded-2xl border border-[#E3E6EF] bg-white p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-heading text-sm font-bold text-[#0E1424]">
                          {cmt.author}
                        </span>
                        <span className="ml-2 font-mono text-[11px] text-[#64748B]">
                          {cmt.publishedAt} · {cmt.videoTitle}
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 font-mono text-xs text-[#64748B]">
                        <ThumbsUp className="h-3.5 w-3.5" />
                        {cmt.likes}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-[#0E1424]">{cmt.text}</p>

                    <div className="mt-3 rounded-xl border border-[#2E6BFF]/25 bg-[#F7F8FC] p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#2E6BFF]">
                          Ultron AI Reply Draft
                        </span>
                        <UltronButton
                          size="sm"
                          variant="primary"
                          onClick={() => handleRequestReplyApproval(cmt)}
                        >
                          Queue Reply for Approval
                        </UltronButton>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
                        {cmt.aiDraftReply}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "schedule" && (
            <form
              onSubmit={handleScheduleUpload}
              className="space-y-4 rounded-2xl border border-[#E3E6EF] bg-white p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-heading text-base font-bold text-[#0E1424]">
                    Schedule Video Upload
                  </h3>
                  <p className="text-xs text-[#64748B]">
                    Requires explicit Approval Card + &quot;Allow uploads&quot; enabled in Settings.
                  </p>
                </div>
                <StepChip
                  label={
                    settings.allowUploads ? "UPLOAD SCOPE ON" : "UPLOAD SCOPE OFF"
                  }
                  variant={settings.allowUploads ? "success" : "orange"}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1 text-xs font-medium text-[#475569]">
                  <span>Video File (Demo Selector)</span>
                  <input
                    type="text"
                    value={uploadFileName}
                    onChange={(e) => setUploadFileName(e.target.value)}
                    className="w-full rounded-xl border border-[#E3E6EF] bg-[#F7F8FC] px-3 py-2 text-sm text-[#0E1424]"
                  />
                </label>

                <label className="space-y-1 text-xs font-medium text-[#475569]">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" /> Publish Date & Time (IST)
                  </span>
                  <input
                    type="datetime-local"
                    value={uploadTime}
                    onChange={(e) => setUploadTime(e.target.value)}
                    className="w-full rounded-xl border border-[#E3E6EF] bg-[#F7F8FC] px-3 py-2 text-sm text-[#0E1424]"
                  />
                </label>
              </div>

              <label className="block space-y-1 text-xs font-medium text-[#475569]">
                <span>Video Title</span>
                <input
                  type="text"
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  className="w-full rounded-xl border border-[#E3E6EF] bg-[#F7F8FC] px-3 py-2 text-sm text-[#0E1424]"
                />
              </label>

              <label className="block space-y-1 text-xs font-medium text-[#475569]">
                <span>Description</span>
                <textarea
                  rows={3}
                  value={uploadDesc}
                  onChange={(e) => setUploadDesc(e.target.value)}
                  className="w-full rounded-xl border border-[#E3E6EF] bg-[#F7F8FC] px-3 py-2 text-sm text-[#0E1424]"
                />
              </label>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="font-mono text-[11px] text-[#64748B]">
                  {settings.allowUploads
                    ? "Ready: submits to Approval Queue before upload."
                    : "Tip: Turn on 'Allow uploads' in Settings to enable scheduling."}
                </span>
                <UltronButton type="submit" variant="primary">
                  <UploadCloud className="h-4 w-4" />
                  Request Upload Approval
                </UltronButton>
              </div>
            </form>
          )}
        </div>
      </ScreenCard>
    </div>
  );
}
