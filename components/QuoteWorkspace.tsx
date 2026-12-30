"use client";

import Link from "next/link";
import { useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { CropMarks } from "@/components/DeskMarks";
import { StampPreview } from "@/components/StampPreview";
import { playUniqueStampSound } from "@/lib/stampAudio";
import { SITE_CONFIG } from "@/lib/siteConfig";
import {
  QuoteFormErrors,
  QuoteFormValues,
  getTodayIsoLocal,
  normalizeIndianPhone,
  validateQuoteForm,
} from "@/lib/quoteValidation";
import {
  getDesignSnapshot,
  getServerDesignSnapshot,
  subscribeDesignStore,
} from "@/lib/stampStorage";
import { getFontById } from "@/lib/editor/fonts";
import { runPrintCheck } from "@/lib/editor/printLimits";
import {
  getStampUniverseById,
  getStampUniverseForDesign,
} from "@/lib/stampUniverses";
import {
  BORDER_LABELS,
  INK_COLORS,
  STAMP_SHAPE_LABELS,
  STAMP_TYPE_LABELS,
  StampDesign,
  formatDimensions,
} from "@/lib/stampTypes";
import { validateStampDesign } from "@/lib/stampValidation";
import { QuoteSubmissionResult, submitQuote } from "@/lib/submitQuote";

const emptySubscribe = () => () => {};
const DRAFT_KEY = "stampcraft_quote_draft_v1";
const QUICK_QUANTITIES = [1, 5, 10, 25] as const;

const INITIAL_VALUES: QuoteFormValues = {
  name: "",
  email: "",
  phone: "",
  quantity: "1",
  neededBy: "",
  notes: "",
};

const draftListeners = new Set<() => void>();
let cachedDraftRaw: string | null | undefined = undefined;
let cachedDraftVal: QuoteFormValues = INITIAL_VALUES;

function readDraftSnapshot(): QuoteFormValues {
  if (typeof window === "undefined") return INITIAL_VALUES;
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    if (raw === cachedDraftRaw) return cachedDraftVal;
    cachedDraftRaw = raw;
    if (!raw) {
      cachedDraftVal = INITIAL_VALUES;
      return cachedDraftVal;
    }
    const parsed = JSON.parse(raw) as Partial<QuoteFormValues>;
    cachedDraftVal = {
      name: typeof parsed.name === "string" ? parsed.name : "",
      email: typeof parsed.email === "string" ? parsed.email : "",
      phone: typeof parsed.phone === "string" ? parsed.phone : "",
      quantity: typeof parsed.quantity === "string" ? parsed.quantity : "1",
      neededBy: typeof parsed.neededBy === "string" ? parsed.neededBy : "",
      notes: typeof parsed.notes === "string" ? parsed.notes : "",
    };
    return cachedDraftVal;
  } catch {
    return INITIAL_VALUES;
  }
}

function writeDraft(next: QuoteFormValues): void {
  cachedDraftVal = next;
  if (typeof window !== "undefined") {
    try {
      const serialized = JSON.stringify(next);
      window.localStorage.setItem(DRAFT_KEY, serialized);
      cachedDraftRaw = serialized;
    } catch {
      // Ignore storage errors
    }
  }
  draftListeners.forEach((fn) => fn());
}

function clearDraft(): void {
  cachedDraftVal = INITIAL_VALUES;
  cachedDraftRaw = null;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(DRAFT_KEY);
    } catch {
      // Ignore
    }
  }
  draftListeners.forEach((fn) => fn());
}

function subscribeDraft(cb: () => void): () => void {
  draftListeners.add(cb);
  return () => {
    draftListeners.delete(cb);
  };
}

function ProgressStrip({ stage }: { stage: "details" | "ready" }) {
  const steps = [
    { id: "design", label: "Design", done: true, active: false },
    {
      id: "details",
      label: "Details",
      done: stage === "ready",
      active: stage === "details",
    },
    { id: "ready", label: "Ready", done: false, active: stage === "ready" },
  ];

  return (
    <nav aria-label="Quote progress" className="mb-6">
      <ol className="flex items-center justify-between gap-2 rounded-2xl border border-line-strong bg-sheet px-4 py-3 sm:px-6">
        {steps.map((s, idx) => (
          <li key={s.id} className="flex flex-1 items-center gap-2 last:flex-none">
            <span
              className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold ${
                s.done
                  ? "bg-emerald-700 text-white"
                  : s.active
                    ? "bg-ink text-white"
                    : "border border-line-strong bg-paper text-ink-muted"
              }`}
            >
              {s.done ? "✓" : idx + 1}
            </span>
            <span
              className={`font-mono text-xs font-semibold uppercase ${
                s.active || s.done ? "text-ink" : "text-ink-muted"
              }`}
            >
              {s.label}
            </span>
            {idx < steps.length - 1 && (
              <span
                aria-hidden="true"
                className={`mx-1 h-px flex-1 border-t border-dashed ${
                  s.done ? "border-emerald-700" : "border-line-strong"
                }`}
              />
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

function ValidTick({ visible }: { visible: boolean }) {
  if (!visible) return null;
  return (
    <span
      aria-label="Valid"
      className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-100 font-mono text-[11px] font-bold text-emerald-800"
    >
      &#10003;
    </span>
  );
}

/** Authentic rubber-stamped "REQUEST READY" ink seal — stamps down once after server confirmation. */
function RequestReadySeal({ referenceId }: { referenceId: string }) {
  const uid = useId().replace(/:/g, "");
  return (
    <svg
      viewBox="0 0 220 84"
      role="img"
      data-testid="request-ready-stamp"
      aria-label={`Request ready stamp, reference ${referenceId}`}
      className="animate-request-stamp-once h-auto w-[184px] shrink-0 select-none"
    >
      <defs>
        <filter
          id={`ready-rough-${uid}`}
          x="-5%"
          y="-5%"
          width="110%"
          height="110%"
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.08"
            numOctaves="2"
            seed="11"
            result="n"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="n"
            scale="1.5"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
      <g filter={`url(#ready-rough-${uid})`} opacity="0.92">
        <rect
          x="6"
          y="6"
          width="208"
          height="72"
          rx="5"
          fill="none"
          stroke="#2b4594"
          strokeWidth="3.5"
        />
        <rect
          x="12"
          y="12"
          width="196"
          height="60"
          rx="3"
          fill="none"
          stroke="#2b4594"
          strokeWidth="1.2"
        />
        <text
          x="110"
          y="40"
          textAnchor="middle"
          fill="#2b4594"
          fontFamily="Arial, Helvetica, sans-serif"
          fontSize="18"
          fontWeight="800"
          letterSpacing="1.8"
        >
          REQUEST READY
        </text>
        <line
          x1="34"
          y1="49"
          x2="186"
          y2="49"
          stroke="#2b4594"
          strokeWidth="1"
          opacity="0.65"
        />
        <text
          x="110"
          y="63"
          textAnchor="middle"
          fill="#2b4594"
          fontFamily="Courier New, monospace"
          fontSize="11"
          fontWeight="700"
          letterSpacing="1.2"
        >
          {referenceId}
        </text>
      </g>
    </svg>
  );
}

function OrderSpecStrip({
  design,
  topRule = false,
}: {
  design: StampDesign;
  topRule?: boolean;
}) {
  const nonEmptyLines = design.lines.filter((l) => l.text.trim().length > 0);
  const universe = getStampUniverseForDesign(design);

  return (
    <dl
      className={`grid grid-cols-1 gap-x-5 gap-y-3.5 text-sm sm:grid-cols-2 ${
        topRule ? "border-t border-line pt-6" : ""
      }`}
    >
      <div>
        <dt className="font-mono text-xs text-ink-muted">Stamp type</dt>
        <dd className="mt-0.5 text-sm font-semibold text-ink">
          <span>{universe.title}</span>
          <span aria-hidden="true" className="mx-1.5 text-ink-muted">
            &middot;
          </span>
          <span>{STAMP_TYPE_LABELS[design.stampType]}</span>
        </dd>
      </div>
      <div>
        <dt className="font-mono text-xs text-ink-muted">Shape and size</dt>
        <dd className="mt-0.5 font-mono text-xs font-semibold text-ink">
          {STAMP_SHAPE_LABELS[design.shape]} · {formatDimensions(design)}
        </dd>
      </div>
      <div>
        <dt className="font-mono text-xs text-ink-muted">Ink colour</dt>
        <dd
          data-testid="quote-ink-colour"
          className="mt-0.5 flex items-center gap-2 text-sm font-semibold text-ink"
        >
          {universe.isInkless ? (
            <span>No ink</span>
          ) : (
            <>
              <span
                aria-hidden="true"
                className="inline-block h-3.5 w-3.5 rounded-[2px]"
                style={{ backgroundColor: INK_COLORS[design.inkColor].hex }}
              />
              {INK_COLORS[design.inkColor].label}
            </>
          )}
        </dd>
      </div>
      <div>
        <dt className="font-mono text-xs text-ink-muted">Ink method</dt>
        <dd
          data-testid="quote-ink-method"
          className="mt-0.5 text-sm font-semibold text-ink"
        >
          {universe.inkMethod}
        </dd>
      </div>
      <div>
        <dt className="font-mono text-xs text-ink-muted">Border</dt>
        <dd className="mt-0.5 text-sm font-semibold text-ink">
          {BORDER_LABELS[design.border]}
        </dd>
      </div>
      <div className="sm:col-span-2">
        <dt className="font-mono text-xs text-ink-muted">
          Text lines ({nonEmptyLines.length})
        </dt>
        <dd className="mt-2 space-y-1.5">
          {nonEmptyLines.length === 0 ? (
            <span className="text-ink-muted">No text lines entered</span>
          ) : (
            nonEmptyLines.map((line, idx) => {
              const editorMatch = design.editorDoc?.objects.find(
                (o) =>
                  o.id === line.id &&
                  (o.type === "text" || o.type === "curved-text")
              );
              const legacyToEditorFontId: Record<string, string> = {
                serif: "playfair-display",
                roman: "libre-baskerville",
                heavy: "oswald",
                mono: "courier-prime",
                sans: "inter",
              };
              const fontLabel =
                editorMatch &&
                (editorMatch.type === "text" ||
                  editorMatch.type === "curved-text")
                  ? getFontById(editorMatch.fontId).label
                  : getFontById(legacyToEditorFontId[line.font] ?? "inter").label;

              return (
                <div
                  key={line.id}
                  className="flex flex-wrap items-baseline justify-between gap-2 rounded-lg border border-line bg-[#faf8f4] px-3 py-1.5 text-xs"
                >
                  <span className="font-medium text-ink">
                    <span className="mr-1.5 font-mono text-xs text-ink-muted">
                      0{idx + 1}
                    </span>
                    {line.text}
                  </span>
                  <span className="font-mono text-xs text-ink-muted">
                    {fontLabel}, {line.sizePt} pt
                    {line.bold ? ", bold" : ""}
                  </span>
                </div>
              );
            })
          )}
        </dd>
      </div>
      <div className="sm:col-span-2">
        <dt className="font-mono text-xs text-ink-muted">Logo file</dt>
        <dd className="mt-0.5 text-xs font-medium text-ink">
          {design.logo
            ? `${design.logo.fileName} (${design.logo.sizePercent}% size, ${design.logo.position})`
            : "None attached"}
        </dd>
      </div>
    </dl>
  );
}

function getEditionQueryParam(): string | null {
  if (typeof window === "undefined") return null;
  return new URLSearchParams(window.location.search).get("edition");
}

export function QuoteWorkspace() {
  const editionParam = useSyncExternalStore(
    emptySubscribe,
    getEditionQueryParam,
    () => null
  );

  const snapshot = useSyncExternalStore(
    subscribeDesignStore,
    getDesignSnapshot,
    getServerDesignSnapshot
  );
  const loadedFromStorage = snapshot.hasSavedDesign;
  const design = useMemo(() => {
    if (loadedFromStorage) return snapshot.design;
    const requested = getStampUniverseById(editionParam);
    return requested ? requested.buildDesign() : snapshot.design;
  }, [loadedFromStorage, snapshot.design, editionParam]);

  const values = useSyncExternalStore(
    subscribeDraft,
    readDraftSnapshot,
    () => INITIAL_VALUES
  );

  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const todayIso = isClient ? getTodayIsoLocal() : "";

  const [errors, setErrors] = useState<QuoteFormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [honeypot, setHoneypot] = useState("");
  const [copiedSummary, setCopiedSummary] = useState(false);
  const submittingRef = useRef(false);
  const idempotencyKeyRef = useRef<string | null>(null);

  const getOrCreateIdempotencyKey = () => {
    if (!idempotencyKeyRef.current) {
      const uuid =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
      idempotencyKeyRef.current = `quote_${uuid}`;
    }
    return idempotencyKeyRef.current;
  };

  const resetIdempotencyKey = () => {
    idempotencyKeyRef.current = null;
  };
  const [result, setResult] = useState<{
    response: QuoteSubmissionResult;
    submittedCustomer: {
      name: string;
      email: string;
      phone: string;
      quantity: number;
      neededBy: string | null;
      notes: string;
    };
  } | null>(null);

  const warnings = useMemo(() => {
    if (design.editorDoc && design.editorDoc.version === 2) {
      return runPrintCheck(design.editorDoc).issues.map((issue) => ({
        id: issue.id,
        message: `${issue.title}: ${issue.detail}`,
      }));
    }
    return validateStampDesign(design);
  }, [design]);

  // Live validity checks for green ticks beside each valid field
  const liveFieldValid = useMemo(() => {
    const liveErrs = validateQuoteForm(values);
    return {
      name: values.name.trim().length >= 2 && !liveErrs.name,
      email: values.email.trim().length > 0 && !liveErrs.email,
      phone: values.phone.trim().length > 0 && !liveErrs.phone,
      quantity: values.quantity.trim().length > 0 && !liveErrs.quantity,
      neededBy: values.neededBy.trim().length > 0 && !liveErrs.neededBy,
    };
  }, [values]);

  const hasDraftInput =
    values.name.length > 0 ||
    values.email.length > 0 ||
    values.phone.length > 0 ||
    values.quantity !== "1" ||
    values.neededBy.length > 0 ||
    values.notes.length > 0;

  const handleFieldChange = (field: keyof QuoteFormValues, value: string) => {
    resetIdempotencyKey();
    writeDraft({ ...values, [field]: value });
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const adjustQuantity = (delta: number) => {
    const curr = Number(values.quantity) || 1;
    const next = Math.max(1, Math.min(10000, Math.round(curr + delta)));
    handleFieldChange("quantity", String(next));
  };

  const handleClearDetails = () => {
    resetIdempotencyKey();
    clearDraft();
    setErrors({});
  };

  const performSubmit = async () => {
    if (submittingRef.current) return;

    const validationErrors = validateQuoteForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setSubmitError(null);
      const firstErrorField = Object.keys(validationErrors)[0];
      document.getElementById(`quote-${firstErrorField}`)?.focus();
      return;
    }

    const normalizedPhone =
      normalizeIndianPhone(values.phone) ?? values.phone.trim();
    const customer = {
      name: values.name.trim(),
      email: values.email.trim(),
      phone: normalizedPhone,
      quantity: Number(values.quantity),
      neededBy: values.neededBy.trim() || null,
      notes: values.notes.trim(),
    };

    submittingRef.current = true;
    setSubmitting(true);
    setSubmitError(null);
    const idempotencyKey = getOrCreateIdempotencyKey();
    try {
      const response = await submitQuote({
        honeypot,
        idempotencyKey,
        customer,
        design,
      });
      const stampUniverse = getStampUniverseForDesign(design);
      playUniqueStampSound(stampUniverse.id, design.stampType);
      setResult({ response, submittedCustomer: customer });
      clearDraft();
      resetIdempotencyKey();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      // Keep every entered form value intact on failure so the user can retry cleanly
      setSubmitError(
        err instanceof Error && err.message
          ? err.message
          : "We could not submit your quote right now. Your details are still saved below — please try again."
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    await performSubmit();
  };

  // SUCCESS ORDER SLIP — stamped "Request ready" with reference, Download PDF, Copy summary & optional WhatsApp
  if (result) {
    const { response, submittedCustomer } = result;
    const universe = getStampUniverseForDesign(design);
    const inkLabel = universe.isInkless
      ? "No ink (raised impression)"
      : INK_COLORS[design.inkColor].label;
    const nonEmptyLines = design.lines
      .map((l) => l.text.trim())
      .filter(Boolean);

    const whatsappHref = SITE_CONFIG.whatsappNumber
      ? `https://wa.me/${SITE_CONFIG.whatsappNumber}?text=${encodeURIComponent(
          [
            `Hello ${SITE_CONFIG.brandName},`,
            `Quote ref: ${response.referenceId}`,
            `Stamp: ${universe.title} (${STAMP_TYPE_LABELS[design.stampType]})`,
            `Size: ${formatDimensions(design)}`,
            `Ink: ${inkLabel}`,
            `Quantity: ${submittedCustomer.quantity}`,
          ].join("\n")
        )}`
      : null;

    const handleCopySummary = async () => {
      const summaryText = [
        `${SITE_CONFIG.brandName} — Quote Summary (${response.referenceId})`,
        response.demoMode
          ? `Note: This is a demo — nothing was sent.`
          : `Status: Submitted to ${SITE_CONFIG.brandName}.`,
        `---`,
        `Name: ${submittedCustomer.name}`,
        `Email: ${submittedCustomer.email}`,
        `Phone: ${submittedCustomer.phone}`,
        `Quantity: ${submittedCustomer.quantity}`,
        `Needed by: ${submittedCustomer.neededBy ?? "Not set"}`,
        `Notes: ${submittedCustomer.notes || "None"}`,
        `---`,
        `Stamp: ${universe.title} · ${STAMP_TYPE_LABELS[design.stampType]} · ${STAMP_SHAPE_LABELS[design.shape]} · ${formatDimensions(design)}`,
        `Ink: ${inkLabel} · Border: ${BORDER_LABELS[design.border]}`,
        `Lines: ${nonEmptyLines.join(" / ") || "None"}`,
      ].join("\n");

      try {
        await navigator.clipboard.writeText(summaryText);
        setCopiedSummary(true);
        window.setTimeout(() => setCopiedSummary(false), 2200);
      } catch {
        // Ignore restricted clipboard
      }
    };

    return (
      <div className="mx-auto max-w-4xl px-4 pt-10 pb-20 sm:px-6 lg:pt-14 lg:pb-24">
        <ProgressStrip stage="ready" />

        <article
          role="status"
          className="relative rounded-[20px] border border-line-strong bg-sheet p-6 shadow-sm sm:p-10"
        >
          <CropMarks />

          <div className="flex flex-col justify-between gap-6 border-b border-line pb-7 sm:flex-row sm:items-center">
            <div>
              <p className="font-mono text-xs text-ink-muted">
                {response.demoMode ? "Sample reference" : "Quote reference"} ·{" "}
                {response.referenceId}
              </p>
              <h1 className="font-editorial mt-1.5 text-3xl font-semibold text-ink sm:text-4xl">
                Quote summary
              </h1>
              <p className="mt-1.5 text-base text-ink-muted">
                Review your stamped order slip below.
              </p>
            </div>

            <RequestReadySeal referenceId={response.referenceId} />
          </div>

          {response.demoMode ? (
            <div
              data-testid="quote-demo-notice"
              className="mt-6 rounded-xl border border-[#e6c34d] border-l-4 border-l-butter bg-butter-soft px-4 py-3.5 text-sm text-ink"
            >
              <p className="font-semibold">
                This is a demo, nothing was sent.
              </p>
              <p className="mt-1 text-ink-muted">
                No email was delivered and no order was placed. You can copy
                this summary or download it as a PDF for your own records.
              </p>
            </div>
          ) : (
            <div
              data-testid="quote-sent-notice"
              className="mt-6 rounded-xl border border-emerald-700/30 border-l-4 border-l-emerald-700 bg-emerald-50 px-4 py-3.5 text-sm text-emerald-950"
            >
              <p className="font-semibold">Quote request sent.</p>
              <p className="mt-1 text-emerald-900">{response.message}</p>
            </div>
          )}

          <div className="mt-8 grid grid-cols-1 gap-8 sm:grid-cols-12 sm:items-center">
            <div className="sm:col-span-7">
              <h2 className="font-editorial text-2xl font-semibold text-ink">
                Contact details
              </h2>
              <dl className="mt-4 space-y-3 text-base">
                <div>
                  <dt className="font-mono text-[11px] text-ink-muted">Name</dt>
                  <dd className="font-medium text-ink">
                    {submittedCustomer.name}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[11px] text-ink-muted">
                    Email
                  </dt>
                  <dd className="break-all font-medium text-ink">
                    {submittedCustomer.email}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[11px] text-ink-muted">
                    Phone
                  </dt>
                  <dd className="font-mono text-sm font-medium text-ink">
                    {submittedCustomer.phone}
                  </dd>
                </div>
                <div className="flex flex-wrap gap-8 pt-1">
                  <div>
                    <dt className="font-mono text-[11px] text-ink-muted">
                      Quantity
                    </dt>
                    <dd className="font-mono text-sm font-semibold text-ink">
                      {submittedCustomer.quantity}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-mono text-[11px] text-ink-muted">
                      Needed by
                    </dt>
                    <dd className="font-mono text-sm font-medium text-ink">
                      {submittedCustomer.neededBy ?? "Not set"}
                    </dd>
                  </div>
                </div>
                <div>
                  <dt className="font-mono text-[11px] text-ink-muted">
                    Notes
                  </dt>
                  <dd className="whitespace-pre-wrap text-sm text-ink-muted">
                    {submittedCustomer.notes || "None"}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="sm:col-span-5">
              <p className="font-mono text-[11px] text-ink-muted">
                Printed stamp proof
              </p>
              <div
                className="mt-3 flex h-[160px] items-center justify-center rounded-xl border border-dashed border-line-strong bg-[#faf8f4] p-4"
                style={{ transform: "rotate(-1.5deg)" }}
              >
                <StampPreview
                  design={design}
                  showGuideWhenNoBorder={false}
                  roughInk={design.stampType !== "embosser"}
                  embossed={design.stampType === "embosser"}
                  className="h-full w-full"
                />
              </div>
            </div>
          </div>

          <div className="mt-8">
            <OrderSpecStrip design={design} topRule={true} />
          </div>

          <div className="no-print mt-8 flex flex-wrap gap-3 border-t border-line pt-6">
            {whatsappHref && (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="desk-btn inline-flex min-h-[46px] items-center justify-center rounded-full bg-[#1f7a4a] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#19633c]"
              >
                Send on WhatsApp
              </a>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="desk-btn inline-flex min-h-[46px] items-center justify-center rounded-full bg-ink px-6 py-2.5 text-sm font-semibold text-white hover:bg-ink/85"
            >
              Download PDF
            </button>
            <button
              type="button"
              onClick={handleCopySummary}
              className="desk-btn inline-flex min-h-[46px] items-center justify-center rounded-full border border-line-strong bg-sheet px-5 py-2.5 text-sm font-semibold text-ink hover:border-ink"
            >
              {copiedSummary ? "Copied summary ✓" : "Copy summary"}
            </button>
            <Link
              href="/designer"
              className="inline-flex min-h-[46px] items-center justify-center rounded-full border border-line-strong bg-sheet px-5 py-2.5 text-sm font-semibold text-ink hover:bg-paper"
            >
              Back to designer
            </Link>
            <button
              type="button"
              onClick={() => setResult(null)}
              className="inline-flex min-h-[46px] items-center justify-center rounded-full border border-line-strong bg-sheet px-5 py-2.5 text-sm font-medium text-ink-muted hover:bg-paper hover:text-ink"
            >
              Start another slip
            </button>
          </div>
        </article>
      </div>
    );
  }

  // QUOTE FORM — Desktop: sticky stamp preview beside form; Mobile: stamp + form first, specs inside "View details"
  return (
    <div className="mx-auto max-w-6xl px-4 pt-8 pb-20 sm:px-6 lg:pt-12 lg:pb-24">
      <ProgressStrip stage="details" />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* MOBILE FIRST / DESKTOP STICKY RIGHT: Carried-over Stamp Proof + Specs */}
        <aside
          aria-label="Carried stamp summary"
          className="order-1 lg:sticky lg:top-[84px] lg:order-2 lg:col-span-5"
        >
          <div className="relative overflow-hidden rounded-[20px] border border-line-strong bg-sheet p-5 sm:p-6">
            <CropMarks />

            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
                {loadedFromStorage ? "Your stamp proof" : "Sample layout"}
              </span>
              <Link
                href="/designer"
                className="font-mono text-xs font-semibold text-violet underline decoration-1 underline-offset-4 hover:text-ink"
              >
                Edit stamp &rarr;
              </Link>
            </div>

            <div
              className="mt-3 flex h-[142px] w-full items-center justify-center rounded-xl border border-dashed border-line-strong bg-[#faf8f4] p-3"
              style={{ transform: "rotate(-1.2deg)" }}
            >
              <StampPreview
                design={design}
                showGuideWhenNoBorder={false}
                roughInk={design.stampType !== "embosser"}
                embossed={design.stampType === "embosser"}
                className="h-full w-full"
              />
            </div>

            <p className="mt-2.5 text-center font-mono text-xs font-semibold text-ink">
              {STAMP_TYPE_LABELS[design.stampType]} · {formatDimensions(design)}
            </p>

            {/* Mobile collapsible "View details" so form starts immediately; always visible on desktop */}
            <details className="mt-4 rounded-xl border border-line bg-[#faf8f4] p-3.5 lg:hidden">
              <summary className="flex min-h-[36px] cursor-pointer list-none items-center justify-between font-mono text-xs font-semibold text-ink uppercase">
                <span>View details</span>
                <span aria-hidden="true">+</span>
              </summary>
              <div className="mt-3 border-t border-line pt-3">
                <OrderSpecStrip design={design} />
              </div>
            </details>

            <div className="mt-5 hidden border-t border-dashed border-line-strong pt-5 lg:block">
              <OrderSpecStrip design={design} />
            </div>

            {warnings.length > 0 && (
              <div
                role="status"
                className="mt-4 rounded-xl border border-[#e6c34d] border-l-4 border-l-butter bg-butter-soft p-3 text-xs text-ink"
              >
                <p className="font-mono font-semibold">
                  Design notes carried over ({warnings.length})
                </p>
                <ul className="mt-1 list-disc space-y-1 pl-4">
                  {warnings.map((w) => (
                    <li key={w.id}>{w.message}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </aside>

        {/* FORM COLUMN */}
        <div className="order-2 lg:order-1 lg:col-span-7">
          <div className="relative rounded-[20px] border border-line-strong bg-sheet p-6 sm:p-8">
            <CropMarks />

            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-dashed border-line-strong pb-5">
              <div>
                <p className="font-mono text-xs text-ink-muted">
                  StampCraft Demo · Quote order slip
                </p>
                <h1 className="font-editorial mt-1 text-3xl font-semibold text-ink sm:text-4xl">
                  Request a quote
                </h1>
                <p className="mt-1.5 text-sm text-ink-muted sm:text-base">
                  Your details auto-save as you type.
                </p>
              </div>

              {hasDraftInput && (
                <button
                  type="button"
                  onClick={handleClearDetails}
                  className="font-mono text-xs font-medium text-ink-muted underline decoration-1 underline-offset-4 hover:text-ink"
                >
                  Clear details
                </button>
              )}
            </div>

            <form
              onSubmit={handleSubmit}
              noValidate
              className="mt-6 space-y-5"
            >
              {/* Hidden honeypot input to block automated spam bots */}
              <div className="sr-only" aria-hidden="true">
                <label htmlFor="quote-website">Leave this field empty</label>
                <input
                  id="quote-website"
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </div>
              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="quote-name"
                    className="block text-sm font-semibold text-ink"
                  >
                    Full name
                  </label>
                  <ValidTick visible={liveFieldValid.name} />
                </div>
                <input
                  id="quote-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  required
                  value={values.name}
                  onChange={(e) => handleFieldChange("name", e.target.value)}
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={
                    errors.name ? "quote-name-error" : undefined
                  }
                  placeholder="Your name or business contact"
                  className={`mt-1.5 block min-h-[48px] w-full rounded-xl border bg-[#faf8f4] px-3.5 py-2.5 text-base text-ink placeholder:text-ink-muted focus:border-violet focus:bg-sheet ${
                    errors.name ? "border-red-text" : "border-line-strong"
                  }`}
                />
                {errors.name && (
                  <p
                    id="quote-name-error"
                    role="alert"
                    className="mt-1.5 text-sm font-medium text-red-text"
                  >
                    {errors.name}
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="quote-email"
                    className="block text-sm font-semibold text-ink"
                  >
                    Email address
                  </label>
                  <ValidTick visible={liveFieldValid.email} />
                </div>
                <input
                  id="quote-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={values.email}
                  onChange={(e) => handleFieldChange("email", e.target.value)}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={
                    errors.email ? "quote-email-error" : undefined
                  }
                  placeholder="name@company.example"
                  className={`mt-1.5 block min-h-[48px] w-full rounded-xl border bg-[#faf8f4] px-3.5 py-2.5 text-base text-ink placeholder:text-ink-muted focus:border-violet focus:bg-sheet ${
                    errors.email ? "border-red-text" : "border-line-strong"
                  }`}
                />
                {errors.email && (
                  <p
                    id="quote-email-error"
                    role="alert"
                    className="mt-1.5 text-sm font-medium text-red-text"
                  >
                    {errors.email}
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="quote-phone"
                    className="block text-sm font-semibold text-ink"
                  >
                    Indian mobile number
                  </label>
                  <ValidTick visible={liveFieldValid.phone} />
                </div>
                <input
                  id="quote-phone"
                  name="phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  required
                  value={values.phone}
                  onChange={(e) => handleFieldChange("phone", e.target.value)}
                  aria-invalid={Boolean(errors.phone)}
                  aria-describedby={
                    errors.phone ? "quote-phone-error" : "quote-phone-hint"
                  }
                  placeholder="98765 43210"
                  className={`mt-1.5 block min-h-[48px] w-full rounded-xl border bg-[#faf8f4] px-3.5 py-2.5 font-mono text-base text-ink placeholder:text-ink-muted focus:border-violet focus:bg-sheet ${
                    errors.phone ? "border-red-text" : "border-line-strong"
                  }`}
                />
                {errors.phone ? (
                  <p
                    id="quote-phone-error"
                    role="alert"
                    className="mt-1.5 text-sm font-medium text-red-text"
                  >
                    {errors.phone}
                  </p>
                ) : (
                  <p
                    id="quote-phone-hint"
                    className="mt-1.5 font-mono text-xs text-ink-muted"
                  >
                    10 digits starting with 6–9, with or without +91.
                  </p>
                )}
              </div>

              {/* Quantity stepper + quick presets 1, 5, 10, 25 */}
              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="quote-quantity"
                    className="block text-sm font-semibold text-ink"
                  >
                    Quantity
                  </label>
                  <ValidTick visible={liveFieldValid.quantity} />
                </div>

                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center overflow-hidden rounded-xl border border-line-strong bg-[#faf8f4]">
                    <button
                      type="button"
                      aria-label="Decrease quantity"
                      onClick={() => adjustQuantity(-1)}
                      className="inline-flex min-h-[46px] min-w-[44px] items-center justify-center font-mono text-lg font-bold text-ink hover:bg-paper"
                    >
                      &minus;
                    </button>
                    <input
                      id="quote-quantity"
                      name="quantity"
                      type="number"
                      min={1}
                      max={10000}
                      step={1}
                      required
                      value={values.quantity}
                      onChange={(e) =>
                        handleFieldChange("quantity", e.target.value)
                      }
                      aria-invalid={Boolean(errors.quantity)}
                      aria-describedby={
                        errors.quantity ? "quote-quantity-error" : undefined
                      }
                      className="min-h-[46px] w-[72px] border-x border-line bg-sheet px-2 py-2 text-center font-mono text-base font-semibold text-ink"
                    />
                    <button
                      type="button"
                      aria-label="Increase quantity"
                      onClick={() => adjustQuantity(1)}
                      className="inline-flex min-h-[46px] min-w-[44px] items-center justify-center font-mono text-lg font-bold text-ink hover:bg-paper"
                    >
                      +
                    </button>
                  </div>

                  <div
                    className="flex flex-wrap items-center gap-1.5"
                    role="group"
                    aria-label="Quick quantity presets"
                  >
                    {QUICK_QUANTITIES.map((qty) => {
                      const selected = Number(values.quantity) === qty;
                      return (
                        <button
                          key={qty}
                          type="button"
                          aria-pressed={selected}
                          onClick={() =>
                            handleFieldChange("quantity", String(qty))
                          }
                          className={`min-h-[42px] min-w-[44px] rounded-full border px-3 py-1 font-mono text-xs font-semibold transition-colors ${
                            selected
                              ? "border-ink bg-ink text-white"
                              : "border-line-strong bg-sheet text-ink hover:border-ink/50"
                          }`}
                        >
                          {qty}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {errors.quantity && (
                  <p
                    id="quote-quantity-error"
                    role="alert"
                    className="mt-1.5 text-sm font-medium text-red-text"
                  >
                    {errors.quantity}
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="quote-neededBy"
                    className="block text-sm font-semibold text-ink"
                  >
                    Needed by date (optional)
                  </label>
                  <ValidTick visible={liveFieldValid.neededBy} />
                </div>
                <input
                  id="quote-neededBy"
                  name="neededBy"
                  type="date"
                  min={todayIso || undefined}
                  value={values.neededBy}
                  onChange={(e) =>
                    handleFieldChange("neededBy", e.target.value)
                  }
                  aria-invalid={Boolean(errors.neededBy)}
                  aria-describedby={
                    errors.neededBy ? "quote-neededBy-error" : undefined
                  }
                  className={`mt-1.5 block min-h-[48px] w-full rounded-xl border bg-[#faf8f4] px-3.5 py-2.5 font-mono text-base text-ink focus:border-violet focus:bg-sheet ${
                    errors.neededBy ? "border-red-text" : "border-line-strong"
                  }`}
                />
                {errors.neededBy && (
                  <p
                    id="quote-neededBy-error"
                    role="alert"
                    className="mt-1.5 text-sm font-medium text-red-text"
                  >
                    {errors.neededBy}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="quote-notes"
                  className="block text-sm font-semibold text-ink"
                >
                  Notes (optional)
                </label>
                <textarea
                  id="quote-notes"
                  name="notes"
                  rows={4}
                  maxLength={1000}
                  value={values.notes}
                  onChange={(e) => handleFieldChange("notes", e.target.value)}
                  aria-invalid={Boolean(errors.notes)}
                  aria-describedby={
                    errors.notes ? "quote-notes-error" : undefined
                  }
                  placeholder="Delivery city, extra ink bottles, or artwork notes."
                  className={`mt-1.5 block w-full rounded-xl border bg-[#faf8f4] px-3.5 py-2.5 text-base text-ink placeholder:text-ink-muted focus:border-violet focus:bg-sheet ${
                    errors.notes ? "border-red-text" : "border-line-strong"
                  }`}
                />
                {errors.notes && (
                  <p
                    id="quote-notes-error"
                    role="alert"
                    className="mt-1.5 text-sm font-medium text-red-text"
                  >
                    {errors.notes}
                  </p>
                )}
              </div>

              {submitError && (
                <div
                  role="alert"
                  data-testid="quote-submit-error"
                  className="rounded-xl border border-red-text/40 bg-red-50 px-4 py-3.5 text-sm text-red-900"
                >
                  <p className="font-semibold">Could not submit your quote</p>
                  <p className="mt-1 text-red-800">{submitError}</p>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void performSubmit()}
                    className="mt-3 inline-flex min-h-[44px] items-center justify-center rounded-full border border-red-900/30 bg-white px-4 py-1.5 text-xs font-semibold text-red-900 hover:bg-red-100 disabled:opacity-60"
                  >
                    Try again
                  </button>
                </div>
              )}

              <div className="rounded-xl border border-line bg-[#faf8f4] px-4 py-3 text-xs leading-relaxed text-ink-muted">
                Your design and draft stay in this browser until you submit. In
                demo mode, nothing is emailed or stored on a server.{" "}
                <Link
                  href="/privacy"
                  className="font-semibold text-ink underline decoration-1 underline-offset-4 hover:text-violet"
                >
                  Privacy &amp; data handling
                </Link>
              </div>

              <button
                type="submit"
                disabled={submitting}
                aria-busy={submitting}
                className="desk-btn inline-flex min-h-[52px] w-full items-center justify-center rounded-full bg-ink px-6 py-3 text-base font-semibold text-white hover:bg-ink/85 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? "Preparing your quote slip…" : "Stamp quote request"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
