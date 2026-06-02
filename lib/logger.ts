// ─── Safe Logger ─────────────────────────────────────────────────────────────
// Never logs private keys, JWT secrets, or other sensitive env vars.
// In production, replace console.* with your preferred logging service (e.g. Datadog).

const SENSITIVE_PATTERNS = [
  /private.?key/i,
  /password/i,
  /secret/i,
  /jwt/i,
  /authorization/i,
  /0x[0-9a-fA-F]{64}/, // raw private key hex
];

function redact(value: unknown): unknown {
  if (typeof value === "string") {
    // Redact any 64-char hex string (private key format)
    return value.replace(/0x[0-9a-fA-F]{64}/g, "[REDACTED_PRIVATE_KEY]");
  }
  if (typeof value === "object" && value !== null) {
    const result: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      const isSensitive = SENSITIVE_PATTERNS.some((p) => p.test(k));
      result[k] = isSensitive ? "[REDACTED]" : redact(v);
    }
    return result;
  }
  return value;
}

function formatMessage(level: string, message: string, meta?: unknown): string {
  const timestamp = new Date().toISOString();
  const metaStr = meta !== undefined ? ` ${JSON.stringify(redact(meta))}` : "";
  return `[${timestamp}] ${level.toUpperCase()} ${message}${metaStr}`;
}

export const logger = {
  info: (message: string, meta?: unknown) => {
    console.log(formatMessage("info", message, meta));
  },
  warn: (message: string, meta?: unknown) => {
    console.warn(formatMessage("warn", message, meta));
  },
  error: (message: string, meta?: unknown) => {
    // In production, never include stack traces or raw error objects in response
    const safeMeta =
      meta instanceof Error
        ? { message: meta.message, name: meta.name }
        : meta;
    console.error(formatMessage("error", message, safeMeta));
  },
  debug: (message: string, meta?: unknown) => {
    if (process.env.NODE_ENV === "development") {
      console.debug(formatMessage("debug", message, meta));
    }
  },
};
