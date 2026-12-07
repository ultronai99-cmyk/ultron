import { NextResponse } from "next/server";
import { z } from "zod";
import { runGeminiChatTurn } from "@/lib/integrations/gemini";
import type { MemoryItem } from "@/lib/integrations/types";
import { checkRateLimit, getClientKey } from "@/lib/rate-limit";

const ChatRequestSchema = z.object({
  message: z.string().min(1).max(4000),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        text: z.string().max(4000),
      })
    )
    .max(12)
    .optional(),
  memories: z
    .array(
      z.object({
        id: z.string(),
        key: z.string(),
        value: z.string(),
        category: z.enum(["Profile", "Channel", "Preference", "Style"]),
        createdAt: z.string(),
      })
    )
    .optional(),
  longTermMemory: z.boolean().optional(),
  paused: z.boolean().optional(),
});

export async function POST(request: Request) {
  const rl = checkRateLimit(getClientKey(request, "chat"), 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      {
        error: "Rate limit exceeded (30 requests/minute). Please slow down.",
        retryAfterSec: rl.retryAfterSec,
      },
      {
        status: 429,
        headers: { "Retry-After": String(rl.retryAfterSec) },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = ChatRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid chat payload", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      try {
        for await (const event of runGeminiChatTurn({
          message: parsed.data.message,
          history: parsed.data.history,
          memories: parsed.data.memories as MemoryItem[] | undefined,
          longTermMemory: parsed.data.longTermMemory,
          paused: parsed.data.paused,
        })) {
          controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
        }
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Streaming chat failure";
        controller.enqueue(
          encoder.encode(
            `${JSON.stringify({
              type: "error",
              statusCode: 500,
              message,
            })}\n`
          )
        );
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
    },
  });
}
