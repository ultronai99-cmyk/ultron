import {
  getElevenLabsModelId,
  getElevenLabsVoiceId,
  isElevenLabsConfigured,
} from "../env";

export interface ElevenLabsStatus {
  mode: "LIVE" | "DEMO";
  voiceId: string;
  modelId: string;
}

export type TtsResult =
  | { mode: "DEMO"; reason: string }
  | {
      mode: "LIVE";
      stream: ReadableStream<Uint8Array>;
      contentType: string;
      notice?: string;
    }
  | { mode: "ERROR"; statusCode: number; message: string };

export type SttResult =
  | { mode: "DEMO"; text: string; reason: string }
  | { mode: "LIVE"; text: string }
  | { mode: "ERROR"; statusCode: number; message: string };

export interface ElevenLabsAdapter {
  getStatus(): ElevenLabsStatus;
  synthesizeSpeech(text: string, speed?: number): Promise<TtsResult>;
  transcribeAudio(audioBlob: Blob, fileName?: string): Promise<SttResult>;
}

// Casual, warm conversational premade ElevenLabs voice (works on free tier API keys)
const FREE_TIER_PREMADE_VOICE_ID = "iP95p4xoKVk53GoZ742B";

function classifyElevenLabsError(status: number, bodyText: string): string {
  const lower = bodyText.toLowerCase();
  if (status === 401) {
    return "ElevenLabs API key is invalid (401). Check ELEVENLABS_API_KEY in .env.local.";
  }
  if (status === 402 || (lower.includes("free") && lower.includes("voice"))) {
    return "ElevenLabs: this Voice Library ID requires a paid plan. Switch ELEVENLABS_VOICE_ID to a premade voice ID.";
  }
  if (status === 403) {
    return "ElevenLabs access denied (403). Check your API key permissions or voice ID.";
  }
  if (status === 429) {
    return "ElevenLabs quota or rate limit exceeded (429). Falling back to browser speech.";
  }
  return `ElevenLabs error (${status}): ${bodyText.slice(0, 160)}`;
}

async function requestElevenLabsTts(
  apiKey: string,
  voiceId: string,
  modelId: string,
  text: string,
  speed: number
): Promise<Response> {
  const clampedSpeed = Math.max(0.7, Math.min(1.2, speed));
  return fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(
      voiceId
    )}?output_format=mp3_44100_128`,
    {
      method: "POST",
      headers: {
        "xi-api-key": apiKey,
        "Content-Type": "application/json",
        Accept: "audio/mpeg",
      },
      body: JSON.stringify({
        text,
        model_id: modelId,
        voice_settings: {
          stability: 0.35,
          similarity_boost: 0.72,
          style: 0.45,
          use_speaker_boost: true,
          speed: clampedSpeed,
        },
      }),
    }
  );
}

class DefaultElevenLabsAdapter implements ElevenLabsAdapter {
  getStatus(): ElevenLabsStatus {
    return {
      mode: isElevenLabsConfigured() ? "LIVE" : "DEMO",
      voiceId: getElevenLabsVoiceId(),
      modelId: getElevenLabsModelId(),
    };
  }

  async synthesizeSpeech(text: string, speed: number = 1.0): Promise<TtsResult> {
    if (!isElevenLabsConfigured()) {
      return {
        mode: "DEMO",
        reason: "ELEVENLABS_API_KEY or ELEVENLABS_VOICE_ID not set",
      };
    }

    const apiKey = process.env.ELEVENLABS_API_KEY!.trim();
    const configuredVoiceId = getElevenLabsVoiceId();
    const modelId = getElevenLabsModelId();

    try {
      const primary = await requestElevenLabsTts(
        apiKey,
        configuredVoiceId,
        modelId,
        text,
        speed
      );

      if (primary.ok && primary.body) {
        return {
          mode: "LIVE",
          stream: primary.body,
          contentType: primary.headers.get("content-type") || "audio/mpeg",
        };
      }

      const errText = await primary.text().catch(() => "");

      // If the configured Voice Library ID hits 402 on a free key, fall back to a premade ElevenLabs voice
      if (
        primary.status === 402 &&
        configuredVoiceId !== FREE_TIER_PREMADE_VOICE_ID
      ) {
        const fallback = await requestElevenLabsTts(
          apiKey,
          FREE_TIER_PREMADE_VOICE_ID,
          modelId,
          text,
          speed
        );
        if (fallback.ok && fallback.body) {
          return {
            mode: "LIVE",
            stream: fallback.body,
            contentType: fallback.headers.get("content-type") || "audio/mpeg",
            notice: `Voice ${configuredVoiceId} (Bunty / Library) requires a paid ElevenLabs plan; using conversational premade voice Chris.`,
          };
        }
      }

      return {
        mode: "ERROR",
        statusCode: primary.status,
        message: classifyElevenLabsError(primary.status, errText),
      };
    } catch (err) {
      return {
        mode: "ERROR",
        statusCode: 502,
        message:
          err instanceof Error
            ? `Network error contacting ElevenLabs: ${err.message}`
            : "Network error contacting ElevenLabs",
      };
    }
  }

  async transcribeAudio(
    audioBlob: Blob,
    fileName: string = "recording.webm"
  ): Promise<SttResult> {
    const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
    if (!apiKey) {
      return {
        mode: "DEMO",
        text: "",
        reason:
          "ELEVENLABS_API_KEY not set — Web Speech API is primary input in DEMO MODE.",
      };
    }

    try {
      const form = new FormData();
      form.append("file", audioBlob, fileName);
      form.append("model_id", "scribe_v1");

      const response = await fetch(
        "https://api.elevenlabs.io/v1/speech-to-text",
        {
          method: "POST",
          headers: {
            "xi-api-key": apiKey,
          },
          body: form,
        }
      );

      if (!response.ok) {
        const errText = await response.text().catch(() => "");
        return {
          mode: "ERROR",
          statusCode: response.status,
          message: classifyElevenLabsError(response.status, errText),
        };
      }

      const data = (await response.json()) as { text?: string };
      return {
        mode: "LIVE",
        text: data.text?.trim() ?? "",
      };
    } catch (err) {
      return {
        mode: "ERROR",
        statusCode: 502,
        message:
          err instanceof Error
            ? `Network error contacting ElevenLabs STT: ${err.message}`
            : "Network error contacting ElevenLabs STT",
      };
    }
  }
}

export function getElevenLabsAdapter(): ElevenLabsAdapter {
  return new DefaultElevenLabsAdapter();
}
