import { NextResponse } from "next/server";
import { getElevenLabsAdapter } from "@/lib/integrations/elevenlabs";
import { checkRateLimit, getClientKey } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const rl = checkRateLimit(getClientKey(request, "stt"), 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "STT rate limit exceeded (30 requests/minute)." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Expected multipart form-data with audio file" },
      { status: 400 }
    );
  }

  const file = formData.get("file");
  if (!(file instanceof Blob)) {
    return NextResponse.json(
      { error: "Missing 'file' audio field" },
      { status: 400 }
    );
  }

  const fileName = file instanceof File ? file.name : "recording.webm";
  const result = await getElevenLabsAdapter().transcribeAudio(file, fileName);

  if (result.mode === "DEMO") {
    return NextResponse.json(
      { mode: "DEMO", text: result.text, message: result.reason },
      { status: 200 }
    );
  }

  if (result.mode === "ERROR") {
    return NextResponse.json(
      { error: result.message },
      { status: result.statusCode || 502 }
    );
  }

  return NextResponse.json({ mode: "LIVE", text: result.text });
}
