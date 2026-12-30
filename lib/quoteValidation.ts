export interface QuoteFormValues {
  name: string;
  email: string;
  phone: string;
  quantity: string;
  neededBy: string;
  notes: string;
}

export type QuoteFormErrors = Partial<Record<keyof QuoteFormValues, string>>;

/**
 * Validates Indian mobile numbers:
 * Accepts 10 digits starting with 6, 7, 8, or 9, optionally preceded by +91, 91, or 0,
 * ignoring spaces, hyphens, and parentheses.
 */
export function normalizeIndianPhone(raw: string): string | null {
  const cleaned = raw.replace(/[\s\-().]/g, "");
  let digits = cleaned;

  if (digits.startsWith("+91")) {
    digits = digits.slice(3);
  } else if (digits.startsWith("91") && digits.length === 12) {
    digits = digits.slice(2);
  } else if (digits.startsWith("0") && digits.length === 11) {
    digits = digits.slice(1);
  }

  if (!/^[6-9]\d{9}$/.test(digits)) {
    return null;
  }

  return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
}

export function isValidEmail(raw: string): boolean {
  const trimmed = raw.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}

export function getTodayIsoLocal(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function validateQuoteForm(values: QuoteFormValues): QuoteFormErrors {
  const errors: QuoteFormErrors = {};

  if (values.name.trim().length < 2) {
    errors.name = "Please enter your name (at least 2 characters).";
  }

  if (!values.email.trim()) {
    errors.email = "Please enter your email address.";
  } else if (!isValidEmail(values.email)) {
    errors.email = "Please enter a valid email address (for example, name@domain.com).";
  }

  if (!values.phone.trim()) {
    errors.phone = "Please enter your Indian mobile number.";
  } else if (!normalizeIndianPhone(values.phone)) {
    errors.phone =
      "Enter a valid 10-digit Indian mobile number starting with 6–9 (optional +91).";
  }

  const qty = Number(values.quantity);
  if (!values.quantity.trim() || !Number.isInteger(qty) || qty < 1) {
    errors.quantity = "Enter a whole number quantity of at least 1.";
  } else if (qty > 10000) {
    errors.quantity = "For orders over 10,000 stamps, enter 10000 and mention the total in notes.";
  }

  if (values.neededBy.trim()) {
    const today = getTodayIsoLocal();
    if (values.neededBy < today) {
      errors.neededBy = "Needed-by date cannot be in the past.";
    }
  }

  if (values.notes.length > 1000) {
    errors.notes = "Notes must be 1,000 characters or fewer.";
  }

  return errors;
}
