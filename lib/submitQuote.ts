import { StampDesign } from "./stampTypes";
import { migrateLegacyDesignToEditorDoc } from "./editor/migration";

export interface QuoteSubmissionPayload {
  honeypot?: string;
  idempotencyKey?: string;
  customer: {
    name: string;
    email: string;
    phone: string;
    quantity: number;
    neededBy: string | null;
    notes: string;
  };
  design: StampDesign;
}

export interface QuoteSubmissionResult {
  ok: true;
  demoMode: boolean;
  referenceId: string;
  submittedAtIso: string;
  message: string;
  idempotentReplay?: boolean;
}

function utf8ToBase64(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  bytes.forEach((b) => {
    bin += String.fromCharCode(b);
  });
  return btoa(bin);
}

/**
 * Generates vector SVG + 300-DPI PNG proof attachments lazily on submit, then posts
 * to /api/quote (which runs server-side validation, rate limiting, honeypot protection,
 * email delivery when env keys are configured, or honest Demo Mode otherwise).
 */
export async function submitQuote(
  payload: QuoteSubmissionPayload
): Promise<QuoteSubmissionResult> {
  let attachments: { pngBase64?: string; svgBase64?: string } | undefined;

  if (typeof window !== "undefined") {
    try {
      const { buildOutlinedSvgString, renderStampToCanvas } = await import(
        "./editor/exportEngine"
      );
      const editorDoc = migrateLegacyDesignToEditorDoc(payload.design);
      const [{ svg }, canvas] = await Promise.all([
        buildOutlinedSvgString(editorDoc, {
          mirrored: false,
          transparent: true,
        }),
        renderStampToCanvas(editorDoc, {
          dpi: 300,
          transparent: false,
          mirrored: false,
        }),
      ]);
      const pngDataUrl = canvas.toDataURL("image/png");
      attachments = {
        pngBase64: pngDataUrl.split(",")[1],
        svgBase64: utf8ToBase64(svg),
      };
    } catch {
      // If offline or font outlining fails during quote submission, still submit specs cleanly
      attachments = undefined;
    }
  }

  const res = await fetch("/api/quote", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(payload.idempotencyKey
        ? { "Idempotency-Key": payload.idempotencyKey }
        : {}),
    },
    body: JSON.stringify({
      honeypot: payload.honeypot ?? "",
      idempotencyKey: payload.idempotencyKey,
      customer: payload.customer,
      design: payload.design,
      attachments,
    }),
  });

  const data = (await res.json().catch(() => null)) as
    | QuoteSubmissionResult
    | { ok: false; error?: string; fieldErrors?: Record<string, string> }
    | null;

  if (!res.ok || !data || !data.ok) {
    const errMsg =
      (data && "error" in data && data.error) ||
      "We could not submit your quote right now. Your details are safe—please try again.";
    throw new Error(errMsg);
  }

  return data;
}
