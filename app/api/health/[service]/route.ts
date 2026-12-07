import { NextResponse } from "next/server";
import {
  getIntegrationStatuses,
  isElevenLabsConfigured,
  isGeminiConfigured,
  type IntegrationId,
} from "@/lib/env";
import { getElevenLabsAdapter } from "@/lib/integrations/elevenlabs";

const VALID_SERVICES: IntegrationId[] = [
  "gemini",
  "elevenlabs",
  "google",
  "supabase",
  "recall",
  "calls",
  "market",
];

export async function GET(
  _request: Request,
  context: { params: Promise<{ service: string }> }
) {
  const { service } = await context.params;
  if (!VALID_SERVICES.includes(service as IntegrationId)) {
    return NextResponse.json(
      { ok: false, error: "Unknown integration service" },
      { status: 404 }
    );
  }

  const statuses = getIntegrationStatuses();
  const info = statuses.find((s) => s.id === service);

  if (service === "elevenlabs" && isElevenLabsConfigured()) {
    const tts = await getElevenLabsAdapter().synthesizeSpeech("Ok");
    if (tts.mode === "ERROR") {
      return NextResponse.json({
        ok: false,
        service,
        mode: "ERROR",
        message: tts.message,
        details: info?.details,
        checkedAt: new Date().toISOString(),
      });
    }
    return NextResponse.json({
      ok: true,
      service,
      mode: "LIVE",
      message:
        tts.mode === "LIVE" && tts.notice
          ? tts.notice
          : "ElevenLabs TTS connected and active voice verified.",
      details: info?.details,
      checkedAt: new Date().toISOString(),
    });
  }

  if (service === "gemini" && isGeminiConfigured()) {
    return NextResponse.json({
      ok: true,
      service,
      mode: "LIVE",
      message: `Google Gemini configured (${info?.details}).`,
      details: info?.details,
      checkedAt: new Date().toISOString(),
    });
  }

  return NextResponse.json({
    ok: true,
    service,
    mode: info?.mode ?? "DEMO",
    message:
      info?.mode === "LIVE"
        ? `${info.name} environment variables detected.`
        : `${info?.name ?? service} running in DEMO MODE (add env vars in .env.local to go LIVE).`,
    details: info?.details,
    checkedAt: new Date().toISOString(),
  });
}
