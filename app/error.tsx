"use client";

import Link from "next/link";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center px-4 py-20 text-center sm:px-6">
      <div
        aria-hidden="true"
        className="inline-flex rounded-lg border-2 border-red-ink px-4 py-1.5 font-mono text-xs font-bold tracking-[0.2em] text-red-ink uppercase"
      >
        Studio error
      </div>
      <h1 className="font-editorial mt-5 text-3xl font-semibold text-ink sm:text-4xl">
        Something went wrong on this page.
      </h1>
      <p className="mt-3 max-w-md text-base text-ink-muted">
        Your saved stamp design in the browser is still safe. You can retry
        loading this page or return to the studio.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="desk-btn inline-flex min-h-[44px] items-center rounded-full bg-ink px-6 py-2.5 text-sm font-semibold text-white hover:bg-ink/85"
        >
          Try again
        </button>
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center rounded-full border border-line-strong bg-sheet px-6 py-2.5 text-sm font-semibold text-ink hover:bg-paper"
        >
          Back to Home
        </Link>
        <Link
          href="/products"
          className="inline-flex min-h-[44px] items-center rounded-full border border-line-strong bg-sheet px-6 py-2.5 text-sm font-semibold text-ink hover:bg-paper"
        >
          Collection
        </Link>
      </div>
    </div>
  );
}
