import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { EMAIL_TIMEOUT_MS, handleQuotePost } from "./quoteHandler";
import { clearIdempotencyStoreForTest } from "./quoteIdempotency";
import {
  RATE_COOKIE_NAME,
  decodeRateLimitCookie,
  resetQuoteRateLimitForTest,
} from "./quoteRateLimit";
import { createDefaultDesign } from "./stampTypes";

function makeValidPayload(overrides?: Record<string, unknown>) {
  const design = createDefaultDesign("self-inking", "CONFIDENTIAL SEAL TEXT");
  return {
    customer: {
      name: "Rohan Verma",
      email: "rohan.secret@company.example",
      phone: "9876543210",
      quantity: 3,
      neededBy: "2026-12-31",
      notes: "Deliver to Indiranagar flat 402",
    },
    design,
    ...overrides,
  };
}

function makeRequest(
  body: unknown,
  headers: Record<string, string> = {}
): NextRequest {
  return new NextRequest("http://localhost:3001/api/quote", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-forwarded-for": "203.0.113.42",
      ...headers,
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("POST /api/quote production hardening (items 2-5)", () => {
  beforeEach(() => {
    resetQuoteRateLimitForTest();
    clearIdempotencyStoreForTest();
  });

  // ITEM 2: RATE LIMIT (in-memory + stateless signed cookie across cold starts)
  it("rate limits after 5 requests and persists window across simulated cold starts via signed cookie", async () => {
    const logs: string[] = [];
    let cookieHeader = "";

    for (let i = 0; i < 5; i++) {
      const res = await handleQuotePost(
        makeRequest(makeValidPayload(), cookieHeader ? { cookie: cookieHeader } : {}),
        {
          logSink: (line) => logs.push(line),
          env: { resendApiKey: "", quoteToEmail: "" },
        }
      );
      expect(res.status).toBe(200);
      const setCookie = res.cookies.get(RATE_COOKIE_NAME)?.value;
      expect(setCookie).toBeTruthy();
      cookieHeader = `${RATE_COOKIE_NAME}=${setCookie}`;
    }

    // Simulate Vercel cold start / new serverless instance by wiping process memory!
    resetQuoteRateLimitForTest();

    // 6th request carrying the signed cookie must STILL be blocked with 429
    const blocked = await handleQuotePost(
      makeRequest(makeValidPayload(), {
        "x-forwarded-for": "198.51.100.77", // even if IP changes or memory is wiped
        cookie: cookieHeader,
      }),
      {
        logSink: (line) => logs.push(line),
        env: { resendApiKey: "", quoteToEmail: "" },
      }
    );

    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers.get("retry-after"))).toBeGreaterThan(0);
    const json = await blocked.json();
    expect(json.ok).toBe(false);

    const lastLog = JSON.parse(logs[logs.length - 1]);
    expect(lastLog.status).toBe(429);
    expect(lastLog.errorType).toBe("rate_limited");
  });

  it("ignores tampered rate-limit cookies", () => {
    const decoded = decodeRateLimitCookie("eyJjIjowLCJyIjo5OTk5OTk5OTk5OTk5fQ.invalidsig");
    expect(decoded).toBeNull();
  });

  // ITEM 3: DOUBLE SUBMIT (idempotency key for concurrent double-clicks & retries)
  it("sends only ONE email on concurrent double-clicks and replays cached result on retry", async () => {
    const logs: string[] = [];
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(
      () =>
        new Promise((resolve) => {
          setTimeout(() => {
            resolve(
              new Response(JSON.stringify({ id: "email_123" }), {
                status: 200,
                headers: { "content-type": "application/json" },
              })
            );
          }, 30);
        })
    );

    const key = "quote_double_click_test_key_001";
    const opts = {
      fetchFn: fetchMock,
      logSink: (line: string) => logs.push(line),
      env: {
        resendApiKey: "re_test_dummy_key_for_unit_test",
        quoteToEmail: "desk@example.com",
      },
    };

    // Simulate rapid double-click (two concurrent requests with the same Idempotency-Key)
    const [res1, res2] = await Promise.all([
      handleQuotePost(makeRequest(makeValidPayload(), { "idempotency-key": key }), opts),
      handleQuotePost(makeRequest(makeValidPayload(), { "idempotency-key": key }), opts),
    ]);

    expect(res1.status).toBe(200);
    expect(res2.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const body1 = await res1.json();
    const body2 = await res2.json();
    expect(body1.referenceId).toBe(body2.referenceId);
    expect(body2.idempotentReplay).toBe(true);

    // Subsequent sequential retry with the same key must ALSO replay without calling Resend again
    const res3 = await handleQuotePost(
      makeRequest(makeValidPayload(), { "idempotency-key": key }),
      opts
    );
    expect(res3.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const body3 = await res3.json();
    expect(body3.referenceId).toBe(body1.referenceId);
    expect(body3.idempotentReplay).toBe(true);
  });

  // ITEM 4: 10-SECOND EMAIL TIMEOUT + RETRYABLE FAILURE
  it("enforces a 10s default timeout, returns 504 on slow provider, and allows retry with same key", async () => {
    expect(EMAIL_TIMEOUT_MS).toBe(10_000);

    const logs: string[] = [];
    const hangingFetch = vi.fn<typeof fetch>().mockImplementation(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            const abortErr = new Error("The operation was aborted");
            abortErr.name = "AbortError";
            reject(abortErr);
          });
        })
    );

    const key = "quote_timeout_retry_key_002";
    const timedOut = await handleQuotePost(
      makeRequest(makeValidPayload(), { "idempotency-key": key }),
      {
        fetchFn: hangingFetch,
        emailTimeoutMs: 40, // deterministic fast timeout for test execution
        logSink: (line) => logs.push(line),
        env: {
          resendApiKey: "re_test_dummy_key_for_unit_test",
          quoteToEmail: "desk@example.com",
        },
      }
    );

    expect(timedOut.status).toBe(504);
    const errBody = await timedOut.json();
    expect(errBody.ok).toBe(false);
    expect(errBody.retryable).toBe(true);
    expect(errBody.error).toMatch(/10 seconds/i);

    const timeoutLog = JSON.parse(logs[logs.length - 1]);
    expect(timeoutLog.status).toBe(504);
    expect(timeoutLog.errorType).toBe("email_timeout");

    // Explicit retry with the SAME key after failure must succeed (key was released on failure!)
    const okFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response(JSON.stringify({ id: "email_ok" }), { status: 200 }));
    const retried = await handleQuotePost(
      makeRequest(makeValidPayload(), { "idempotency-key": key }),
      {
        fetchFn: okFetch,
        logSink: (line) => logs.push(line),
        env: {
          resendApiKey: "re_test_dummy_key_for_unit_test",
          quoteToEmail: "desk@example.com",
        },
      }
    );

    expect(retried.status).toBe(200);
    expect(okFetch).toHaveBeenCalledTimes(1);
  });

  // ITEM 5: STRUCTURED JSON LOGGING WITH ZERO PII
  it("logs requestId, status, durationMs and errorType as JSON and NEVER logs PII", async () => {
    const logs: string[] = [];
    const res = await handleQuotePost(makeRequest(makeValidPayload()), {
      logSink: (line) => logs.push(line),
      env: { resendApiKey: "", quoteToEmail: "" },
    });

    expect(res.status).toBe(200);
    expect(logs.length).toBe(1);

    const rawLine = logs[0];
    const parsed = JSON.parse(rawLine);

    expect(parsed.event).toBe("api.quote");
    expect(parsed.requestId).toMatch(/^req_[a-f0-9]{16}$/);
    expect(res.headers.get("x-request-id")).toBe(parsed.requestId);
    expect(parsed.status).toBe(200);
    expect(typeof parsed.durationMs).toBe("number");
    expect(parsed.durationMs).toBeGreaterThanOrEqual(0);
    expect(parsed.errorType).toBe("none");

    // Strict PII leak check: none of customer name, email, phone, notes, IP, or stamp text may appear!
    const forbiddenPii = [
      "Rohan",
      "Verma",
      "rohan.secret@company.example",
      "9876543210",
      "Indiranagar",
      "CONFIDENTIAL SEAL TEXT",
      "203.0.113.42",
    ];
    for (const secret of forbiddenPii) {
      expect(rawLine).not.toContain(secret);
    }
  });
});
