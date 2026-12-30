import { NextRequest, NextResponse } from "next/server";
import {
  BORDER_LABELS,
  INK_COLORS,
  MAX_STAMP_MM,
  MIN_STAMP_MM,
  STAMP_SHAPE_LABELS,
  STAMP_TYPE_LABELS,
  StampDesign,
  formatDimensions,
  isValidStampType,
} from "@/lib/stampTypes";
import { getStampUniverseForDesign } from "@/lib/stampUniverses";
import { normalizeIndianPhone } from "@/lib/quoteValidation";
import {
  RATE_COOKIE_NAME,
  RATE_WINDOW_MS,
  checkAndConsumeQuoteRateLimit,
} from "@/lib/quoteRateLimit";
import {
  CachedQuoteResponse,
  getCompletedIdempotentResponse,
  normalizeIdempotencyKey,
  runWithIdempotency,
} from "@/lib/quoteIdempotency";
import {
  QuoteErrorType,
  createRequestId,
  logQuoteEvent,
} from "@/lib/quoteLogger";

export const EMAIL_TIMEOUT_MS = 10_000;
export const MAX_QUOTE_BODY_BYTES = 5 * 1024 * 1024; // 5 MB max JSON request body
export const MAX_QUOTE_QUANTITY = 500;
export const MAX_NOTES_LENGTH = 1000;

const HEADER_INJECTION_RE = /[\r\n\0]/;
const ALLOWED_SHAPES = new Set(["rectangle", "square", "round", "oval"]);
const ALLOWED_BORDERS = new Set(["none", "single", "double"]);
const BASE64_RE = /^[A-Za-z0-9+/=\s]+$/;

function getClientIp(req: NextRequest): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "local";
}

function hasHeaderInjection(val: string): boolean {
  return HEADER_INJECTION_RE.test(val);
}

function isValidEmail(email: string): boolean {
  const trimmed = email.trim();
  if (trimmed.length < 5 || trimmed.length > 254) return false;
  if (hasHeaderInjection(trimmed)) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}

function isRealCalendarDate(isoDate: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return false;
  const [yStr, mStr, dStr] = isoDate.split("-");
  const y = Number(yStr);
  const m = Number(mStr);
  const d = Number(dStr);
  if (y < 2024 || y > 2035 || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

function isOriginAllowed(req: NextRequest): boolean {
  const originHeader = req.headers.get("origin");
  const refererHeader = req.headers.get("referer");
  const candidate = originHeader || refererHeader;
  // Server-to-server / direct non-browser requests without Origin/Referer are allowed
  if (!candidate) return true;

  let candidateOrigin: string;
  try {
    candidateOrigin = new URL(candidate).origin.toLowerCase();
  } catch {
    return false;
  }

  const allowed = new Set<string>();
  try {
    allowed.add(new URL(req.url).origin.toLowerCase());
  } catch {
    // ignore
  }

  const host = (
    req.headers.get("x-forwarded-host") ||
    req.headers.get("host") ||
    ""
  )
    .split(",")[0]
    .trim()
    .toLowerCase();
  if (host) {
    const proto = (
      req.headers.get("x-forwarded-proto") ||
      (host.startsWith("localhost") || host.startsWith("127.0.0.1")
        ? "http"
        : "https")
    )
      .split(",")[0]
      .trim()
      .toLowerCase();
    allowed.add(`${proto}://${host}`);
    if (proto === "https") allowed.add(`http://${host}`);
  }

  const configuredSite = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configuredSite) {
    try {
      allowed.add(new URL(configuredSite).origin.toLowerCase());
    } catch {
      // ignore
    }
  }

  return allowed.has(candidateOrigin);
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizePngAttachment(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (trimmed.length < 100 || trimmed.length > 4_500_000) return null;
  if (!BASE64_RE.test(trimmed)) return null;
  try {
    const head = Buffer.from(trimmed.slice(0, 16), "base64");
    if (
      head.length < 8 ||
      head[0] !== 0x89 ||
      head[1] !== 0x50 ||
      head[2] !== 0x4e ||
      head[3] !== 0x47
    ) {
      return null;
    }
    return trimmed;
  } catch {
    return null;
  }
}

function sanitizeSvgAttachment(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (trimmed.length < 50 || trimmed.length > 2_500_000) return null;
  if (!BASE64_RE.test(trimmed)) return null;
  try {
    const text = Buffer.from(trimmed, "base64").toString("utf8");
    if (!/<svg\b/i.test(text)) return null;
    if (
      /<script\b|<foreignobject\b|\bon[a-z]+\s*=|javascript\s*:/i.test(text)
    ) {
      return null;
    }
    return trimmed;
  } catch {
    return null;
  }
}

class EmailDeliveryError extends Error {
  readonly status: number;
  readonly errorType: QuoteErrorType;

  constructor(message: string, status: number, errorType: QuoteErrorType) {
    super(message);
    this.status = status;
    this.errorType = errorType;
  }
}

interface QuoteRequestBody {
  honeypot?: string;
  idempotencyKey?: string;
  customer?: {
    name?: unknown;
    email?: unknown;
    phone?: unknown;
    quantity?: unknown;
    neededBy?: unknown;
    notes?: unknown;
  };
  design?: StampDesign;
  attachments?: {
    pngBase64?: unknown;
    svgBase64?: unknown;
  };
}

export interface HandleQuoteOptions {
  fetchFn?: typeof fetch;
  emailTimeoutMs?: number;
  logSink?: (line: string, level: "info" | "error") => void;
  env?: {
    resendApiKey?: string;
    quoteToEmail?: string;
    quoteFromEmail?: string;
  };
}

export async function handleQuotePost(
  request: NextRequest,
  options: HandleQuoteOptions = {}
): Promise<NextResponse> {
  const startedAtMs = Date.now();
  const requestId = createRequestId();
  const fetchImpl = options.fetchFn ?? fetch;
  const timeoutMs = options.emailTimeoutMs ?? EMAIL_TIMEOUT_MS;

  const respond = (
    body: Record<string, unknown>,
    status: number,
    errorType: QuoteErrorType,
    extra?: {
      headers?: Record<string, string>;
      cookieValue?: string;
      demoMode?: boolean;
      idempotentReplay?: boolean;
    }
  ) => {
    logQuoteEvent(
      {
        requestId,
        status,
        startedAtMs,
        errorType,
        demoMode: extra?.demoMode,
        idempotentReplay: extra?.idempotentReplay,
      },
      options.logSink
    );

    const res = NextResponse.json(body, {
      status,
      headers: {
        "X-Request-Id": requestId,
        "X-Content-Type-Options": "nosniff",
        ...(extra?.headers ?? {}),
      },
    });

    if (extra?.cookieValue) {
      res.cookies.set(RATE_COOKIE_NAME, extra.cookieValue, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/api/quote",
        maxAge: Math.ceil(RATE_WINDOW_MS / 1000),
      });
    }

    return res;
  };

  if (request.method !== "POST") {
    return respond(
      { ok: false, error: "Method not allowed. Use POST." },
      405,
      "method_not_allowed",
      { headers: { Allow: "POST" } }
    );
  }

  // Block cross-origin browser requests (CSRF protection)
  if (!isOriginAllowed(request)) {
    return respond(
      { ok: false, error: "Cross-origin quote requests are not allowed." },
      403,
      "forbidden_origin"
    );
  }

  // Fast reject oversized Content-Length before buffering body
  const declaredLen = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declaredLen) && declaredLen > MAX_QUOTE_BODY_BYTES) {
    return respond(
      { ok: false, error: "Request payload exceeds the 5 MB limit." },
      413,
      "payload_too_large"
    );
  }

  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return respond(
      { ok: false, error: "Invalid request format." },
      400,
      "invalid_json"
    );
  }

  if (Buffer.byteLength(rawText, "utf8") > MAX_QUOTE_BODY_BYTES) {
    return respond(
      { ok: false, error: "Request payload exceeds the 5 MB limit." },
      413,
      "payload_too_large"
    );
  }

  let body: QuoteRequestBody;
  try {
    const parsed: unknown = JSON.parse(rawText);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("Root must be JSON object");
    }
    body = parsed as QuoteRequestBody;
  } catch {
    return respond(
      { ok: false, error: "Invalid request format." },
      400,
      "invalid_json"
    );
  }

  const idempotencyKey = normalizeIdempotencyKey(
    request.headers.get("idempotency-key") ?? body.idempotencyKey
  );

  // Honeypot spam trap: silently reject automated bots filling hidden website field
  if (typeof body.honeypot === "string" && body.honeypot.trim().length > 0) {
    return respond(
      { ok: false, error: "Request could not be processed." },
      400,
      "honeypot"
    );
  }

  // If this exact idempotency key already completed, replay cleanly without consuming extra rate-limit quota
  const completedReplay = getCompletedIdempotentResponse(idempotencyKey);
  if (completedReplay) {
    return respond(completedReplay.body, completedReplay.status, "none", {
      demoMode: completedReplay.body.demoMode,
      idempotentReplay: true,
    });
  }

  const c = body.customer;
  const design = body.design;
  const fieldErrors: Record<string, string> = {};

  const rawName = typeof c?.name === "string" ? c.name : "";
  const rawEmail = typeof c?.email === "string" ? c.email : "";
  const rawPhone = typeof c?.phone === "string" ? c.phone : "";
  const rawNeededBy =
    c?.neededBy === null || c?.neededBy === undefined
      ? ""
      : typeof c.neededBy === "string"
        ? c.neededBy
        : "__invalid__";
  const rawNotes =
    c?.notes === null || c?.notes === undefined
      ? ""
      : typeof c.notes === "string"
        ? c.notes
        : "__invalid__";

  const name = rawName.trim();
  const email = rawEmail.trim();
  const normalizedPhone = normalizeIndianPhone(rawPhone.trim());
  const neededBy = rawNeededBy.trim() || null;
  const notes = rawNotes === "__invalid__" ? "__invalid__" : rawNotes.trim();

  // Strict whole-number quantity check (reject booleans, floats, NaN, out-of-range)
  const rawQty = c?.quantity;
  const quantity =
    typeof rawQty === "number" && Number.isInteger(rawQty)
      ? rawQty
      : typeof rawQty === "string" && /^\d+$/.test(rawQty.trim())
        ? Number.parseInt(rawQty.trim(), 10)
        : Number.NaN;

  if (name.length < 2 || name.length > 80 || hasHeaderInjection(rawName)) {
    fieldErrors.name = "Please enter your name (2–80 characters).";
  }
  if (!isValidEmail(rawEmail)) {
    fieldErrors.email = "Please enter a valid email address.";
  }
  if (!normalizedPhone || rawPhone.length > 24 || hasHeaderInjection(rawPhone)) {
    fieldErrors.phone = "Please enter a valid 10-digit Indian mobile number.";
  }
  if (
    !Number.isInteger(quantity) ||
    quantity < 1 ||
    quantity > MAX_QUOTE_QUANTITY
  ) {
    fieldErrors.quantity = `Quantity must be a whole number from 1 to ${MAX_QUOTE_QUANTITY}.`;
  }
  if (
    neededBy &&
    (hasHeaderInjection(neededBy) || !isRealCalendarDate(neededBy))
  ) {
    fieldErrors.neededBy = "Please pick a valid date.";
  }
  if (
    notes === "__invalid__" ||
    notes.length > MAX_NOTES_LENGTH ||
    notes.includes("\0")
  ) {
    fieldErrors.notes = `Notes must be ${MAX_NOTES_LENGTH} characters or fewer.`;
  }

  if (
    !design ||
    typeof design !== "object" ||
    !isValidStampType(design.stampType) ||
    !ALLOWED_SHAPES.has(design.shape) ||
    !(design.inkColor in INK_COLORS) ||
    !ALLOWED_BORDERS.has(design.border) ||
    !Number.isFinite(design.widthMm) ||
    !Number.isFinite(design.heightMm) ||
    design.widthMm < MIN_STAMP_MM ||
    design.widthMm > MAX_STAMP_MM ||
    design.heightMm < MIN_STAMP_MM ||
    design.heightMm > MAX_STAMP_MM ||
    (Array.isArray(design.lines) &&
      (design.lines.length > 25 ||
        design.lines.some(
          (l) => typeof l?.text !== "string" || l.text.length > 250
        )))
  ) {
    return respond(
      { ok: false, error: "Stamp specifications are missing or invalid." },
      400,
      "invalid_design"
    );
  }

  if (Object.keys(fieldErrors).length > 0) {
    return respond(
      {
        ok: false,
        error: "Please check the highlighted form fields and try again.",
        fieldErrors,
      },
      400,
      "validation_error"
    );
  }

  // Dual-layer rate limit (in-memory IP bucket + signed HttpOnly cookie across serverless instances)
  const ip = getClientIp(request);
  const limit = checkAndConsumeQuoteRateLimit({
    ip,
    cookieHeader: request.headers.get("cookie"),
  });

  if (!limit.allowed) {
    return respond(
      {
        ok: false,
        error: `Too many quote requests. Please wait ${limit.retryAfterSec} seconds and try again.`,
      },
      429,
      "rate_limited",
      {
        headers: { "Retry-After": String(limit.retryAfterSec) },
        cookieValue: limit.nextCookieValue,
      }
    );
  }

  const executeQuote = async (): Promise<CachedQuoteResponse> => {
    const shortRef = Math.random().toString(36).slice(2, 7).toUpperCase();
    const submittedAtIso = new Date().toISOString();
    const universe = getStampUniverseForDesign(design);

    const resendApiKey = (
      options.env?.resendApiKey ?? process.env.RESEND_API_KEY ?? ""
    ).trim();
    const quoteToEmail = (
      options.env?.quoteToEmail ?? process.env.QUOTE_TO_EMAIL ?? ""
    ).trim();
    const quoteFromEmail =
      (
        options.env?.quoteFromEmail ??
        process.env.QUOTE_FROM_EMAIL ??
        ""
      ).trim() || "StampCraft Quotes <onboarding@resend.dev>";

    // Honest demo mode when email env keys are NOT configured — NEVER fake email delivery!
    if (!resendApiKey || !quoteToEmail) {
      return {
        status: 200,
        body: {
          ok: true,
          demoMode: true,
          referenceId: `DEMO-${shortRef}`,
          submittedAtIso,
          message: "This is a demo, nothing was sent.",
        },
      };
    }

    // Live email delivery via Resend REST API with strict 10-second timeout
    const referenceId = `SC-${shortRef}`;
    const sizeLabel = formatDimensions(design);
    const inkLabel = universe.isInkless
      ? "No ink"
      : INK_COLORS[design.inkColor].label;

    const cleanSubject = `Quote Request ${referenceId} — ${universe.title} (${sizeLabel})`
      .replace(/[\r\n\0]+/g, " ")
      .slice(0, 180);

    const stampLinesHtml = Array.isArray(design.lines)
      ? design.lines
          .filter((l) => typeof l?.text === "string" && l.text.trim().length > 0)
          .slice(0, 20)
          .map((l) => `<li>${escapeHtml(l.text.trim())}</li>`)
          .join("")
      : "";

    const html = `
      <div style="font-family: sans-serif; color: #16161d; max-width: 600px;">
        <h2>New Stamp Quote Request · ${escapeHtml(referenceId)}</h2>
        <p><strong>Name:</strong> ${escapeHtml(name)}<br/>
        <strong>Email:</strong> ${escapeHtml(email)}<br/>
        <strong>Phone:</strong> ${escapeHtml(normalizedPhone ?? "")}<br/>
        <strong>Quantity:</strong> ${escapeHtml(String(quantity))}<br/>
        <strong>Needed by:</strong> ${escapeHtml(neededBy ?? "Not set")}<br/>
        <strong>Notes:</strong> ${escapeHtml(notes || "None")}</p>
        <hr/>
        <h3>Stamp Specifications</h3>
        <p><strong>Edition:</strong> ${escapeHtml(universe.title)} (${escapeHtml(STAMP_TYPE_LABELS[design.stampType])})<br/>
        <strong>Shape &amp; Size:</strong> ${escapeHtml(STAMP_SHAPE_LABELS[design.shape])} · ${escapeHtml(sizeLabel)}<br/>
        <strong>Ink:</strong> ${escapeHtml(inkLabel)} (${escapeHtml(universe.inkMethod)})<br/>
        <strong>Border:</strong> ${escapeHtml(BORDER_LABELS[design.border])}</p>
        ${stampLinesHtml ? `<h4>Stamp Text</h4><ul>${stampLinesHtml}</ul>` : ""}
      </div>
    `;

    const attachments: { filename: string; content: string }[] = [];
    const safePng = sanitizePngAttachment(body.attachments?.pngBase64);
    if (safePng) {
      attachments.push({
        filename: `stamp-${referenceId}.png`,
        content: safePng,
      });
    }
    const safeSvg = sanitizeSvgAttachment(body.attachments?.svgBase64);
    if (safeSvg) {
      attachments.push({
        filename: `stamp-${referenceId}.svg`,
        content: safeSvg,
      });
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const res = await fetchImpl("https://api.resend.com/emails", {
        method: "POST",
        signal: controller.signal,
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          "Content-Type": "application/json",
          ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
        },
        body: JSON.stringify({
          from: quoteFromEmail.replace(/[\r\n\0]+/g, ""),
          to: [quoteToEmail.replace(/[\r\n\0]+/g, "")],
          reply_to: email,
          subject: cleanSubject,
          html,
          ...(attachments.length > 0 ? { attachments } : {}),
        }),
      });

      if (!res.ok) {
        throw new EmailDeliveryError(
          "The quote email service returned an error. Your details are still saved—please retry.",
          502,
          "email_provider_error"
        );
      }

      return {
        status: 200,
        body: {
          ok: true,
          demoMode: false,
          referenceId,
          submittedAtIso,
          message:
            "Your quote request and proof files were sent to the print desk.",
        },
      };
    } catch (err) {
      if (err instanceof EmailDeliveryError) {
        throw err;
      }
      const isAbort =
        controller.signal.aborted ||
        (err instanceof Error &&
          (err.name === "AbortError" || err.name === "TimeoutError"));
      if (isAbort) {
        throw new EmailDeliveryError(
          "The quote email service timed out after 10 seconds. Your details are still saved—please try again.",
          504,
          "email_timeout"
        );
      }
      throw new EmailDeliveryError(
        "Could not reach the quote email service. Your form details are kept—please try again.",
        502,
        "email_network_error"
      );
    } finally {
      clearTimeout(timer);
    }
  };

  try {
    const { response, replayed } = await runWithIdempotency(
      idempotencyKey,
      executeQuote
    );
    return respond(response.body, response.status, "none", {
      cookieValue: limit.nextCookieValue,
      demoMode: response.body.demoMode,
      idempotentReplay: replayed,
    });
  } catch (err) {
    if (err instanceof EmailDeliveryError) {
      return respond(
        { ok: false, error: err.message, retryable: true },
        err.status,
        err.errorType,
        { cookieValue: limit.nextCookieValue }
      );
    }
    return respond(
      {
        ok: false,
        error:
          "Could not process your quote request. Your details are still saved—please retry.",
        retryable: true,
      },
      500,
      "email_network_error",
      { cookieValue: limit.nextCookieValue }
    );
  }
}
