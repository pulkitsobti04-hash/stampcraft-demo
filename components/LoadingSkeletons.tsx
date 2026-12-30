"use client";

/**
 * Exact-dimension loading skeleton for the Stamp Designer workspace.
 * Mirrors the 48px top bar, 70px icon rail, 290px left panel, center canvas with rulers,
 * 300px right inspector, and 56px mobile bottom bar to prevent any layout shift (CLS = 0).
 */
export function DesignerSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading stamp designer workspace"
      data-testid="designer-skeleton"
      className="flex h-[calc(100dvh-64px)] min-h-[600px] w-full flex-col overflow-hidden bg-[#ECEEF1]"
    >
      {/* Slim 48px top bar */}
      <div className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-ink/15 bg-white px-3">
        <div className="flex items-center gap-2">
          <div className="h-7 w-28 animate-pulse rounded bg-ink/10 motion-reduce:animate-none" />
          <div className="hidden h-7 w-48 animate-pulse rounded bg-ink/8 motion-reduce:animate-none md:block" />
        </div>
        <div className="hidden items-center gap-2 lg:flex">
          <div className="h-7 w-32 animate-pulse rounded bg-ink/8 motion-reduce:animate-none" />
          <div className="h-7 w-44 animate-pulse rounded bg-ink/10 motion-reduce:animate-none" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-8 w-20 animate-pulse rounded bg-ink/8 motion-reduce:animate-none" />
          <div className="h-8 w-28 animate-pulse rounded bg-ink/15 motion-reduce:animate-none" />
        </div>
      </div>

      {/* Main 3-pane desktop / canvas-first mobile shell */}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Desktop left 70px icon rail */}
        <div className="hidden w-[70px] shrink-0 flex-col items-center gap-2 border-r border-ink/15 bg-white py-3 lg:flex">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-12 w-12 animate-pulse rounded bg-ink/8 motion-reduce:animate-none"
            />
          ))}
        </div>

        {/* Desktop left 290px template panel */}
        <div className="hidden w-[290px] shrink-0 flex-col gap-3 border-r border-ink/15 bg-white p-3 lg:flex">
          <div className="h-9 w-full animate-pulse rounded bg-ink/8 motion-reduce:animate-none" />
          <div className="flex flex-wrap gap-1.5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="h-6 w-16 animate-pulse rounded bg-ink/8 motion-reduce:animate-none"
              />
            ))}
          </div>
          <div className="space-y-3 pt-1">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="h-28 w-full animate-pulse rounded-lg border border-ink/10 bg-[#F7F7F9] motion-reduce:animate-none"
              />
            ))}
          </div>
        </div>

        {/* Center canvas with mm ruler strips & centered stamp sheet */}
        <div className="relative flex min-h-[380px] flex-1 flex-col overflow-hidden bg-[#ebe9e3]">
          <div className="h-6 w-full shrink-0 border-b border-ink/12 bg-[#f7f5f0]" />
          <div className="flex flex-1">
            <div className="w-6 shrink-0 border-r border-ink/12 bg-[#f7f5f0]" />
            <div className="flex flex-1 items-center justify-center p-6">
              <div className="flex h-[156px] w-[300px] max-w-[85%] flex-col items-center justify-center gap-2.5 rounded-lg bg-[#fffdf9] p-5 shadow-sm ring-1 ring-ink/10">
                <div className="h-4 w-44 animate-pulse rounded bg-ink/12 motion-reduce:animate-none" />
                <div className="h-3 w-32 animate-pulse rounded bg-ink/8 motion-reduce:animate-none" />
                <div className="h-3 w-28 animate-pulse rounded bg-ink/8 motion-reduce:animate-none" />
              </div>
            </div>
          </div>
        </div>

        {/* Desktop right 300px properties panel */}
        <div className="hidden w-[300px] shrink-0 flex-col gap-3 border-l border-ink/15 bg-white p-4 lg:flex">
          <div className="h-16 w-full animate-pulse rounded-lg bg-ink/8 motion-reduce:animate-none" />
          <div className="h-14 w-full animate-pulse rounded-lg bg-ink/8 motion-reduce:animate-none" />
          <div className="h-10 w-full animate-pulse rounded bg-ink/8 motion-reduce:animate-none" />
          <div className="h-10 w-full animate-pulse rounded bg-ink/8 motion-reduce:animate-none" />
        </div>
      </div>

      {/* Mobile 56px bottom toolbar skeleton */}
      <div className="grid h-14 shrink-0 grid-cols-7 items-center gap-1 border-t border-ink/15 bg-white px-2 lg:hidden">
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className="flex flex-col items-center gap-1">
            <div className="h-4 w-4 animate-pulse rounded bg-ink/12 motion-reduce:animate-none" />
            <div className="h-2 w-8 animate-pulse rounded bg-ink/8 motion-reduce:animate-none" />
          </div>
        ))}
      </div>
      <span className="sr-only">Loading stamp designer…</span>
    </div>
  );
}

/**
 * Zero-CLS loading skeleton for the 360° 3D stamp stage.
 * Reserves the exact heightClass of Hero3DStampStage so switching to 3D causes zero layout shift.
 */
export function Stage3DSkeleton({
  heightClass = "h-[310px] sm:h-[420px] lg:h-[500px]",
  label = "Loading 360° model…",
  surfaceClass = "",
}: {
  heightClass?: string;
  label?: string;
  surfaceClass?: string;
}) {
  return (
    <div
      role="status"
      aria-label={label}
      data-testid="stage-3d-skeleton"
      className={`relative flex w-full flex-col items-center justify-center ${heightClass} ${surfaceClass}`}
    >
      {/* Soft pulsing silhouette placeholder matching the 3D stamp footprint */}
      <div className="relative flex h-[180px] w-[180px] items-center justify-center sm:h-[220px] sm:w-[220px]">
        <div className="absolute inset-0 animate-pulse rounded-full border border-white/15 bg-white/6 motion-reduce:animate-none" />
        <div className="h-[110px] w-[110px] animate-pulse rounded-2xl border border-white/18 bg-white/10 motion-reduce:animate-none sm:h-[132px] sm:w-[132px]" />
      </div>
      <span className="mt-4 rounded-full border border-white/25 bg-black/50 px-4 py-1.5 font-mono text-[11px] tracking-widest text-white uppercase backdrop-blur-md">
        {label}
      </span>
    </div>
  );
}
