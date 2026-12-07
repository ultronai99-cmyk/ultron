import { NextResponse } from "next/server";
import { z } from "zod";
import { getElevenLabsAdapter } from "@/lib/integrations/elevenlabs";
import { checkRateLimit, getClientKey } from "@/lib/rate-limit";

const TtsRequestSchema = z.object({
  text: z.string().min(1).max(2000),
  speed: z.number().min(0.7).max(1.4).optional(),
});

export async function POST(request: Request) {
  const rl = checkRateLimit(getClientKey(request, "tts"), 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      {
        error: "TTS rate limit exceeded (30 requests/minute). Please slow down.",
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

  const parsed = TtsRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid TTS payload", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const adapter = getElevenLabsAdapter();
  const result = await adapter.synthesizeSpeech(
    parsed.data.text,
    parsed.data.speed ?? 1.0
  );

  if (result.mode === "DEMO") {
    return NextResponse.json(
      {
        mode: "DEMO",
        fallback: "browser_speech",
        reason: result.reason,
      },
      {
        status: 200,
        headers: { "X-Ultron-Voice-Mode": "DEMO" },
      }
    );
  }

  if (result.mode === "ERROR") {
    return NextResponse.json(
      { error: result.message },
      { status: result.statusCode || 502 }
    );
  }

  const headers: Record<string, string> = {
    "Content-Type": result.contentType,
    "Cache-Control": "no-store",
    "X-Ultron-Voice-Mode": "LIVE",
  };
  if (result.notice) {
    headers["X-Ultron-Voice-Notice"] = result.notice;
  }

  return new Response(result.stream, {
    status: 200,
    headers,
  });
}
