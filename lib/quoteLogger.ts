import crypto from "node:crypto";

export type QuoteErrorType =
  | "none"
  | "rate_limited"
  | "invalid_json"
  | "payload_too_large"
  | "forbidden_origin"
  | "method_not_allowed"
  | "honeypot"
  | "validation_error"
  | "invalid_design"
  | "email_timeout"
  | "email_provider_error"
  | "email_network_error";

export interface QuoteLogEntry {
  event: "api.quote";
  requestId: string;
  status: number;
  durationMs: number;
  errorType: QuoteErrorType;
  demoMode?: boolean;
  idempotentReplay?: boolean;
  timestamp: string;
}

export function createRequestId(): string {
  return `req_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
}

/**
 * Emits a strictly allowlisted single-line JSON log for /api/quote.
 * Structurally excludes all PII (never accepts name, email, phone, notes, IP, or design text).
 */
export function buildQuoteLogEntry(input: {
  requestId: string;
  status: number;
  startedAtMs: number;
  errorType: QuoteErrorType;
  demoMode?: boolean;
  idempotentReplay?: boolean;
  nowMs?: number;
}): QuoteLogEntry {
  const nowMs = input.nowMs ?? Date.now();
  const entry: QuoteLogEntry = {
    event: "api.quote",
    requestId: String(input.requestId),
    status: Number(input.status),
    durationMs: Math.max(0, Math.round(nowMs - input.startedAtMs)),
    errorType: input.errorType,
    timestamp: new Date(nowMs).toISOString(),
  };

  if (typeof input.demoMode === "boolean") {
    entry.demoMode = input.demoMode;
  }
  if (typeof input.idempotentReplay === "boolean") {
    entry.idempotentReplay = input.idempotentReplay;
  }

  return entry;
}

export function logQuoteEvent(
  input: Parameters<typeof buildQuoteLogEntry>[0],
  sink?: (line: string, level: "info" | "error") => void
): QuoteLogEntry {
  const entry = buildQuoteLogEntry(input);
  const line = JSON.stringify(entry);
  const level: "info" | "error" = entry.status >= 500 ? "error" : "info";

  if (sink) {
    sink(line, level);
  } else if (level === "error") {
    console.error(line);
  } else {
    console.info(line);
  }
  return entry;
}
