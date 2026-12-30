export interface CachedQuoteResponse {
  status: number;
  body: {
    ok: true;
    demoMode: boolean;
    referenceId: string;
    submittedAtIso: string;
    message: string;
    idempotentReplay?: boolean;
  };
}

interface CompletedEntry {
  status: "completed";
  response: CachedQuoteResponse;
  expiresAt: number;
}

interface InFlightEntry {
  status: "in-flight";
  promise: Promise<CachedQuoteResponse>;
  expiresAt: number;
}

type IdempotencyEntry = CompletedEntry | InFlightEntry;

const IDEMPOTENCY_TTL_MS = 15 * 60 * 1000; // 15 minutes
const MAX_ENTRIES = 500;
const idempotencyStore = new Map<string, IdempotencyEntry>();

/**
 * Validates and normalizes an Idempotency-Key (8–128 URL-safe characters).
 * Returns null if missing or malformed so callers ignore unsafe keys.
 */
export function normalizeIdempotencyKey(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (trimmed.length < 8 || trimmed.length > 128) return null;
  if (!/^[A-Za-z0-9._:-]+$/.test(trimmed)) return null;
  return trimmed;
}

function pruneExpired(now: number): void {
  if (idempotencyStore.size <= MAX_ENTRIES) return;
  for (const [key, entry] of idempotencyStore.entries()) {
    if (now >= entry.expiresAt) idempotencyStore.delete(key);
  }
  if (idempotencyStore.size > MAX_ENTRIES) {
    const oldestKey = idempotencyStore.keys().next().value;
    if (oldestKey !== undefined) idempotencyStore.delete(oldestKey);
  }
}

/**
 * Deduplicates concurrent double-clicks AND completed retries using the same idempotency key.
 * - If a request with the same key is currently in flight, awaits the exact same promise (1 email sent).
 * - If a request with the same key already succeeded, replays the cached response without resending.
 * - If the runner rejects (e.g. 10s email timeout or 502 error), clears the key so explicit retries work.
 */
export async function runWithIdempotency(
  key: string | null,
  runner: () => Promise<CachedQuoteResponse>,
  now = Date.now()
): Promise<{ response: CachedQuoteResponse; replayed: boolean }> {
  if (!key) {
    const response = await runner();
    return { response, replayed: false };
  }

  pruneExpired(now);

  const existing = idempotencyStore.get(key);
  if (existing && now < existing.expiresAt) {
    if (existing.status === "completed") {
      return {
        response: {
          status: existing.response.status,
          body: { ...existing.response.body, idempotentReplay: true },
        },
        replayed: true,
      };
    }
    const awaited = await existing.promise;
    return {
      response: {
        status: awaited.status,
        body: { ...awaited.body, idempotentReplay: true },
      },
      replayed: true,
    };
  }

  const expiresAt = now + IDEMPOTENCY_TTL_MS;
  const promise = runner();
  idempotencyStore.set(key, { status: "in-flight", promise, expiresAt });

  try {
    const response = await promise;
    idempotencyStore.set(key, { status: "completed", response, expiresAt });
    return { response, replayed: false };
  } catch (err) {
    // Only delete if we still own the in-flight entry — allows clean manual retry after timeout/502!
    const current = idempotencyStore.get(key);
    if (current?.status === "in-flight" && current.promise === promise) {
      idempotencyStore.delete(key);
    }
    throw err;
  }
}

export function getCompletedIdempotentResponse(
  key: string | null,
  now = Date.now()
): CachedQuoteResponse | null {
  if (!key) return null;
  const existing = idempotencyStore.get(key);
  if (existing && now < existing.expiresAt && existing.status === "completed") {
    return {
      status: existing.response.status,
      body: { ...existing.response.body, idempotentReplay: true },
    };
  }
  return null;
}

export function clearIdempotencyStoreForTest(): void {
  idempotencyStore.clear();
}
