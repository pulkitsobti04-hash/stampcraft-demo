import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center px-4 py-20 text-center sm:px-6">
      <div
        aria-hidden="true"
        className="inline-flex rounded-lg border-2 border-red-ink px-4 py-1.5 font-mono text-xs font-bold tracking-[0.2em] text-red-ink uppercase"
        style={{ transform: "rotate(-3deg)" }}
      >
        404 · Impression not found
      </div>
      <h1 className="font-editorial mt-5 text-4xl font-semibold text-ink sm:text-5xl">
        This page isn&apos;t on the stamp desk.
      </h1>
      <p className="mt-3 max-w-md text-base text-ink-muted">
        The link may have moved or been mistyped. Jump back to the studio home,
        browse all eight builds, or open the millimetre designer.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="desk-btn inline-flex min-h-[44px] items-center rounded-full bg-ink px-6 py-2.5 text-sm font-semibold text-white hover:bg-ink/85"
        >
          Home
        </Link>
        <Link
          href="/products"
          className="inline-flex min-h-[44px] items-center rounded-full border border-line-strong bg-sheet px-6 py-2.5 text-sm font-semibold text-ink hover:bg-paper"
        >
          Collection
        </Link>
        <Link
          href="/designer"
          className="inline-flex min-h-[44px] items-center rounded-full bg-violet px-6 py-2.5 text-sm font-semibold text-white hover:bg-violet/90"
        >
          Open Designer
        </Link>
      </div>
    </div>
  );
}
