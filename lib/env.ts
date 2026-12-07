export type IntegrationId =
  | "gemini"
  | "elevenlabs"
  | "google"
  | "supabase"
  | "recall"
  | "calls"
  | "market";

export type IntegrationMode = "LIVE" | "DEMO" | "ERROR";

export interface IntegrationStatusInfo {
  id: IntegrationId;
  name: string;
  description: string;
  mode: IntegrationMode;
  envVars: string[];
  details?: string;
}

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

export function getGeminiModel(): string {
  return process.env.GEMINI_MODEL?.trim() || "gemini-3.8-flash";
}

export function isElevenLabsConfigured(): boolean {
  return Boolean(
    process.env.ELEVENLABS_API_KEY?.trim() && process.env.ELEVENLABS_VOICE_ID?.trim()
  );
}

export function getElevenLabsVoiceId(): string {
  return process.env.ELEVENLABS_VOICE_ID?.trim() || "DEMO-MULTILINGUAL-V2";
}

export function getElevenLabsModelId(): string {
  return process.env.ELEVENLABS_MODEL_ID?.trim() || "eleven_multilingual_v2";
}

export function isGoogleConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID?.trim() &&
      process.env.GOOGLE_CLIENT_SECRET?.trim() &&
      process.env.AUTH_SECRET?.trim() &&
      process.env.ALLOWED_EMAIL?.trim()
  );
}

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.SUPABASE_URL?.trim() && process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  );
}

export function isRecallConfigured(): boolean {
  return Boolean(process.env.RECALL_API_KEY?.trim());
}

export function isCallsConfigured(): boolean {
  return Boolean(process.env.VAPI_API_KEY?.trim());
}

export function isMarketConfigured(): boolean {
  return Boolean(process.env.MARKET_API_KEY?.trim());
}

/**
 * Safe summary of integration statuses for UI rendering (never includes secrets).
 */
export function getIntegrationStatuses(): IntegrationStatusInfo[] {
  return [
    {
      id: "gemini",
      name: "Google Gemini",
      description: "AI brain, Hinglish conversation & tool calling",
      mode: isGeminiConfigured() ? "LIVE" : "DEMO",
      envVars: ["GEMINI_API_KEY", "GEMINI_MODEL"],
      details: `Model: ${getGeminiModel()}`,
    },
    {
      id: "elevenlabs",
      name: "ElevenLabs Voice",
      description: "Multilingual TTS audio stream & STT fallback",
      mode: isElevenLabsConfigured() ? "LIVE" : "DEMO",
      envVars: ["ELEVENLABS_API_KEY", "ELEVENLABS_VOICE_ID", "ELEVENLABS_MODEL_ID"],
      details: `Model: ${getElevenLabsModelId()}`,
    },
    {
      id: "google",
      name: "Google OAuth & APIs",
      description: "YouTube Data, YouTube Analytics & Google Calendar",
      mode: isGoogleConfigured() ? "LIVE" : "DEMO",
      envVars: [
        "AUTH_SECRET",
        "ALLOWED_EMAIL",
        "GOOGLE_CLIENT_ID",
        "GOOGLE_CLIENT_SECRET",
      ],
      details: "Scopes: YouTube, Analytics, Calendar",
    },
    {
      id: "supabase",
      name: "Supabase Memory",
      description: "Long-term memories, tasks, approvals & action logs",
      mode: isSupabaseConfigured() ? "LIVE" : "DEMO",
      envVars: ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"],
      details: isSupabaseConfigured()
        ? "Postgres connected"
        : "Using local browser storage",
    },
    {
      id: "recall",
      name: "Recall.ai Meeting Bot",
      description: "Autonomous Google Meet note-taker & transcripts",
      mode: isRecallConfigured() ? "LIVE" : "DEMO",
      envVars: ["RECALL_API_KEY", "RECALL_REGION"],
      details: `Region: ${process.env.RECALL_REGION?.trim() || "us-west-2"}`,
    },
    {
      id: "calls",
      name: "AI Phone Receptionist",
      description: "Inbound call logs, summaries & outbound callback",
      mode: isCallsConfigured() ? "LIVE" : "DEMO",
      envVars: ["CALLS_PROVIDER", "VAPI_API_KEY", "CALLS_WEBHOOK_SECRET"],
      details: `Provider: ${process.env.CALLS_PROVIDER?.trim() || "vapi"}`,
    },
    {
      id: "market",
      name: "Market Data Feed",
      description: "NSE/BSE & US equity quotes, candles & headlines",
      mode: isMarketConfigured() ? "LIVE" : "DEMO",
      envVars: ["MARKET_PROVIDER", "MARKET_API_KEY"],
      details: `Provider: ${process.env.MARKET_PROVIDER?.trim() || "alphavantage"}`,
    },
  ];
}
