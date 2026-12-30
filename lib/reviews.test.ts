import { describe, expect, it } from "vitest";
import {
  CUSTOMER_REVIEWS,
  CustomerReview,
  computeReviewStats,
  getApprovedReviews,
} from "./reviews";

const SAMPLE_ENTRY: CustomerReview = {
  id: "rev-1",
  rating: 5,
  text: "Crisp seal impression.",
  customerName: "Test Buyer",
  business: "Test Press",
  city: "Pune",
  dateIso: "2026-10-12",
  stampType: "Emerald Flash · Pre-inked",
  sourceLabel: "Google",
  sourceUrl: "https://example.com/review/1",
  approved: true,
  consent: true,
};

describe("Customer review filtering & stats", () => {
  it("starts with zero fake reviews in CUSTOMER_REVIEWS", () => {
    expect(CUSTOMER_REVIEWS).toHaveLength(0);
    expect(getApprovedReviews()).toHaveLength(0);
    expect(computeReviewStats()).toBeNull();
  });

  it("excludes reviews lacking approval, consent, or sourceUrl", () => {
    const mixed: CustomerReview[] = [
      SAMPLE_ENTRY,
      { ...SAMPLE_ENTRY, id: "rev-2", approved: false },
      { ...SAMPLE_ENTRY, id: "rev-3", consent: false },
      { ...SAMPLE_ENTRY, id: "rev-4", sourceUrl: "" },
      { ...SAMPLE_ENTRY, id: "rev-5", rating: 4 },
    ];
    const approved = getApprovedReviews(mixed);
    expect(approved.map((r) => r.id)).toEqual(["rev-1", "rev-5"]);
    expect(computeReviewStats(mixed)).toEqual({ count: 2, averageRating: 4.5 });
  });
});
