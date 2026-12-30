export function CropMarks() {
  return (
    <>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-2.5 left-2.5 h-2.5 w-2.5 border-t border-l border-ink/30"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-2.5 right-2.5 h-2.5 w-2.5 border-t border-r border-ink/30"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-2.5 left-2.5 h-2.5 w-2.5 border-b border-l border-ink/30"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-2.5 right-2.5 h-2.5 w-2.5 border-b border-r border-ink/30"
      />
    </>
  );
}

export function RulerStrip({
  maxMm = 90,
  stepMm = 10,
  className = "",
}: {
  maxMm?: number;
  stepMm?: number;
  className?: string;
}) {
  const ticks: number[] = [];
  for (let m = 0; m <= maxMm; m += stepMm / 2) {
    ticks.push(m);
  }

  return (
    <div
      aria-hidden="true"
      className={`flex items-end justify-between border-b border-line bg-[#F7F8FA] px-4 pt-1.5 pb-1 font-mono text-[9px] text-ink-muted select-none ${className}`}
    >
      {ticks.map((mm) => {
        const isMajor = mm % stepMm === 0;
        return (
          <div key={mm} className="flex flex-col items-center">
            {isMajor && <span className="leading-none">{mm}</span>}
            <span
              className={`mt-1 block w-[1px] bg-ink/40 ${
                isMajor ? "h-2" : "h-1 opacity-55"
              }`}
            />
          </div>
        );
      })}
    </div>
  );
}
