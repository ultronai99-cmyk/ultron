import { NextResponse } from "next/server";
import { z } from "zod";
import {
  appendActionLog,
  getApprovalById,
  isServerPaused,
  listPendingApprovals,
  listServerActionLog,
  listServerApprovals,
  queueServerApproval,
  setServerPaused,
  updateApprovalStatus,
} from "@/lib/server-store";
import { executeToolCall, TOOL_REGISTRY } from "@/lib/tools/registry";

const ApprovalActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("queue"),
    item: z.object({
      tool: z.enum([
        "post_comment_reply",
        "schedule_upload",
        "create_event",
        "send_notetaker",
        "start_callback",
      ]),
      title: z.string().min(1),
      summary: z.string().min(1),
      payload: z.record(
        z.string(),
        z.union([z.string(), z.array(z.string()), z.number(), z.boolean()])
      ),
    }),
  }),
  z.object({
    action: z.literal("approve"),
    id: z.string().min(1),
    editedPayload: z
      .record(
        z.string(),
        z.union([z.string(), z.array(z.string()), z.number(), z.boolean()])
      )
      .optional(),
  }),
  z.object({
    action: z.literal("cancel"),
    id: z.string().min(1),
  }),
  z.object({
    action: z.literal("set_paused"),
    paused: z.boolean(),
  }),
]);

export async function GET() {
  return NextResponse.json({
    approvals: listServerApprovals(),
    pendingCount: listPendingApprovals().length,
    actionLog: listServerActionLog(),
    paused: isServerPaused(),
  });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = ApprovalActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid approval request", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const data = parsed.data;

  if (data.action === "set_paused") {
    setServerPaused(data.paused);
    appendActionLog({
      tool: "system_pause_switch",
      input: { paused: data.paused },
      result: data.paused ? "All tools paused" : "Tools resumed",
      ok: true,
    });
    return NextResponse.json({
      ok: true,
      paused: isServerPaused(),
      approvals: listServerApprovals(),
      actionLog: listServerActionLog(),
    });
  }

  if (data.action === "queue") {
    if (isServerPaused()) {
      return NextResponse.json(
        { error: "ULTRON is paused. Unpause in Settings to queue actions." },
        { status: 409 }
      );
    }
    const created = queueServerApproval(data.item);
    return NextResponse.json({
      ok: true,
      approval: created,
      approvals: listServerApprovals(),
      actionLog: listServerActionLog(),
    });
  }

  if (data.action === "cancel") {
    const existing = getApprovalById(data.id);
    if (!existing) {
      return NextResponse.json({ error: "Approval not found" }, { status: 404 });
    }
    const updated = updateApprovalStatus(data.id, "cancelled");
    appendActionLog({
      tool: existing.tool,
      input: existing.payload,
      result: "Cancelled by user",
      ok: false,
    });
    return NextResponse.json({
      ok: true,
      approval: updated,
      approvals: listServerApprovals(),
      actionLog: listServerActionLog(),
    });
  }

  // Approve & execute
  if (isServerPaused()) {
    return NextResponse.json(
      { error: "ULTRON is paused. Resume ULTRON before approving actions." },
      { status: 409 }
    );
  }

  const target = getApprovalById(data.id);
  if (!target) {
    return NextResponse.json({ error: "Approval not found" }, { status: 404 });
  }

  const finalPayload = data.editedPayload ?? target.payload;
  const updated = updateApprovalStatus(data.id, "approved", finalPayload);

  if (target.tool in TOOL_REGISTRY) {
    await executeToolCall(target.tool, finalPayload, { bypassApproval: true });
  } else {
    appendActionLog({
      tool: target.tool,
      input: finalPayload,
      result: "Approved & executed (DEMO)",
      ok: true,
    });
  }

  return NextResponse.json({
    ok: true,
    approval: updated,
    approvals: listServerApprovals(),
    actionLog: listServerActionLog(),
  });
}
