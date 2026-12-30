import Image from "next/image";
import {
  CUSTOMER_REVIEWS,
  CustomerReview,
  computeReviewStats,
  getApprovedReviews,
} from "@/lib/reviews";
import { SITE_CONFIG, getSiteMode } from "@/lib/siteConfig";

function formatReviewDate(iso: string): string {
  const parsed = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function RatingStars({ rating }: { rating: number }) {
  const filled = Math.round(Math.max(1, Math.min(5, rating)));
  return (
    <span
      className="inline-flex items-center gap-0.5 text-amber-600"
      aria-label={`Rated ${rating} out of 5`}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <svg
          key={n}
          viewBox="0 0 20 20"
          aria-hidden="true"
          className="h-4 w-4"
          fill={n <= filled ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth="1.5"
        >
          <path d="M10 2.2l2.35 4.76 5.25.76-3.8 3.7.9 5.23L10 14.18l-4.7 2.47.9-5.23-3.8-3.7 5.25-.76L10 2.2z" />
        </svg>
      ))}
    </span>
  );
}

/**
 * Real Customer Reviews Section (Server-rendered, zero review-star JSON-LD).
 * - Shows ONLY entries where approved === true && consent === true && sourceUrl is set.
 * - With 0 reviews in LIVE mode: completely hidden (returns null).
 * - With 0 reviews in DEMO mode: shows one clearly labelled layout preview with
 *   NO fake name, quote, photo, star rating, or count.
 * - "Leave a review" button appears ONLY when NEXT_PUBLIC_GOOGLE_REVIEW_URL is configured.
 */
export function CustomerReviewsSection({
  reviews = CUSTOMER_REVIEWS,
  hideEmptyPreview = false,
}: {
  reviews?: CustomerReview[];
  hideEmptyPreview?: boolean;
}) {
  const siteMode = getSiteMode();
  const approved = getApprovedReviews(reviews);
  const stats = computeReviewStats(reviews);
  const reviewUrl = SITE_CONFIG.googleReviewUrl;

  if (approved.length === 0 && (siteMode === "live" || hideEmptyPreview)) {
    return null;
  }

  return (
    <section
      aria-labelledby="reviews-heading"
      data-testid="customer-reviews-section"
      className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 lg:pb-24"
    >
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-xs tracking-[0.18em] text-ink-muted uppercase">
            Customer feedback
          </p>
          <h2
            id="reviews-heading"
            className="font-editorial mt-2 text-3xl font-semibold text-ink sm:text-4xl"
          >
            Customer reviews
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {stats && (
            <div className="inline-flex items-center gap-2 rounded-full border border-line-strong bg-sheet px-4 py-2 font-mono text-xs font-semibold text-ink">
              <RatingStars rating={stats.averageRating} />
              <span>{stats.averageRating} / 5</span>
              <span className="text-ink-muted">
                ({stats.count} {stats.count === 1 ? "review" : "reviews"})
              </span>
            </div>
          )}

          {reviewUrl && (
            <a
              href={reviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="desk-btn inline-flex min-h-[44px] items-center justify-center rounded-full border border-ink bg-sheet px-5 py-2 text-xs font-semibold tracking-wider text-ink uppercase hover:bg-ink hover:text-white"
            >
              Leave a review
            </a>
          )}
        </div>
      </div>

      {approved.length === 0 ? (
        <div
          data-testid="reviews-demo-preview"
          className="mt-6 rounded-[20px] border border-dashed border-line-strong bg-sheet p-6 sm:p-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-full border border-line-strong bg-paper px-3 py-1 font-mono text-xs font-semibold tracking-wider text-ink uppercase">
              Demo layout preview
            </span>
            <span className="font-mono text-xs text-ink-muted">
              Hidden automatically in live mode until verified reviews are added
            </span>
          </div>

          <p className="mt-4 text-base font-semibold text-ink">
            Review layout preview. Real customer reviews will appear here.
          </p>

          {/* Structural wireframe slots — intentionally zero fake names, quotes, ratings, photos, or counts */}
          <div
            aria-hidden="true"
            className="mt-5 grid grid-cols-1 gap-4 rounded-xl border border-line bg-paper/60 p-5 md:grid-cols-3"
          >
            <div className="space-y-2 rounded-lg border border-dashed border-line-strong bg-sheet p-4">
              <p className="font-mono text-xs text-ink-muted">
                Slot 01 · Verified rating &amp; date
              </p>
              <p className="text-sm text-ink-muted">
                Customer quote, stamp build used, optional impression photo, and
                original source link.
              </p>
            </div>
            <div className="space-y-2 rounded-lg border border-dashed border-line-strong bg-sheet p-4">
              <p className="font-mono text-xs text-ink-muted">
                Slot 02 · Consent &amp; approval check
              </p>
              <p className="text-sm text-ink-muted">
                Only reviews marked approved with documented customer consent
                are rendered.
              </p>
            </div>
            <div className="space-y-2 rounded-lg border border-dashed border-line-strong bg-sheet p-4">
              <p className="font-mono text-xs text-ink-muted">
                Slot 03 · Customer name, business &amp; city
              </p>
              <p className="text-sm text-ink-muted">
                Average score and total count calculate strictly from published
                real entries.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <ul className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {approved.map((review) => (
            <li
              key={review.id}
              className="flex h-full flex-col justify-between rounded-[20px] border border-line-strong bg-sheet p-6"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <RatingStars rating={review.rating} />
                  <time
                    dateTime={review.dateIso}
                    className="font-mono text-xs text-ink-muted"
                  >
                    {formatReviewDate(review.dateIso)}
                  </time>
                </div>

                <p className="mt-3 text-base leading-relaxed text-ink">
                  &ldquo;{review.text}&rdquo;
                </p>

                {review.photoUrl && (
                  <div className="mt-4 overflow-hidden rounded-xl border border-line bg-paper">
                    <Image
                      src={review.photoUrl}
                      alt={
                        review.photoAlt ||
                        `Stamp impression photo shared by ${review.customerName}`
                      }
                      width={420}
                      height={240}
                      sizes="(max-width: 768px) 100vw, 360px"
                      className="h-40 w-full object-cover"
                    />
                  </div>
                )}
              </div>

              <div className="mt-5 border-t border-line pt-4">
                <p className="text-sm font-semibold text-ink">
                  {review.customerName}
                </p>
                <p className="text-xs text-ink-muted">
                  {review.business} · {review.city}
                </p>
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full border border-line bg-paper px-2.5 py-0.5 font-mono text-xs text-ink">
                    {review.stampType}
                  </span>
                  <a
                    href={review.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center font-mono text-xs font-semibold text-violet underline decoration-1 underline-offset-4 hover:text-ink"
                  >
                    View on {review.sourceLabel}
                  </a>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
