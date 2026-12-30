export interface CustomerReview {
  id: string;
  /** Whole or half star rating from 1 to 5, from the original verified source */
  rating: number;
  /** Verbatim customer review text */
  text: string;
  customerName: string;
  business: string;
  city: string;
  /** ISO date string (YYYY-MM-DD) */
  dateIso: string;
  /** Stamp build purchased (e.g. "Emerald Flash · Pre-inked") */
  stampType: string;
  /** Optional customer-submitted photo path or URL */
  photoUrl?: string;
  photoAlt?: string;
  /** Label of original source platform (e.g. "Google Review") */
  sourceLabel: string;
  /** Direct link to the original published review */
  sourceUrl: string;
  /** Must be true for the review to appear on the site */
  approved: boolean;
  /** Explicit customer consent to display their name, business & quote */
  consent: boolean;
}

/**
 * Single source of truth for real customer reviews.
 * Keep empty until genuine, approved, consented reviews exist — NEVER add placeholder
 * or invented customer names, quotes, photos, star ratings, or counts.
 */
export const CUSTOMER_REVIEWS: CustomerReview[] = [];

export function getApprovedReviews(
  reviews: CustomerReview[] = CUSTOMER_REVIEWS
): CustomerReview[] {
  return reviews.filter(
    (r) =>
      r.approved === true &&
      r.consent === true &&
      r.sourceUrl.trim().length > 0 &&
      r.text.trim().length > 0 &&
      r.customerName.trim().length > 0 &&
      Number.isFinite(r.rating) &&
      r.rating >= 1 &&
      r.rating <= 5
  );
}

export interface ReviewStats {
  count: number;
  averageRating: number;
}

/** Calculates count and average strictly from approved + consented reviews. Returns null when empty. */
export function computeReviewStats(
  reviews: CustomerReview[] = CUSTOMER_REVIEWS
): ReviewStats | null {
  const valid = getApprovedReviews(reviews);
  if (valid.length === 0) return null;
  const total = valid.reduce((sum, r) => sum + r.rating, 0);
  return {
    count: valid.length,
    averageRating: Number((total / valid.length).toFixed(1)),
  };
}
