const SECRET_KEY_PATTERN =
  /(key|token|secret|password|auth|authorization|cookie|credential)/i;

const SECRET_VALUE_PATTERN =
  /(AIza[0-9A-Za-z_-]{20,}|sk-[0-9A-Za-z_-]{16,}|Bearer\s+[0-9A-Za-z._-]+)/g;

export function redactString(input: string): string {
  return input.replace(SECRET_VALUE_PATTERN, "[REDACTED]");
}

/**
 * Recursively masks sensitive keys and token-like values before logging.
 */
export function redactSecrets(value: unknown): unknown {
  if (typeof value === "string") {
    return redactString(value);
  }
  if (Array.isArray(value)) {
    return value.map(redactSecrets);
  }
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (SECRET_KEY_PATTERN.test(k)) {
        out[k] = "[REDACTED]";
      } else {
        out[k] = redactSecrets(v);
      }
    }
    return out;
  }
  return value;
}

export function summarizeForLog(value: unknown, maxLen: number = 140): string {
  try {
    const sanitized = redactSecrets(value);
    const raw =
      typeof sanitized === "string" ? sanitized : JSON.stringify(sanitized);
    return raw.length > maxLen ? `${raw.slice(0, maxLen - 1)}…` : raw;
  } catch {
    return "[unserializable]";
  }
}
