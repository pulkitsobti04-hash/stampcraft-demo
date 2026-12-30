"use client";

import { useRef, useState } from "react";
import { LogoPresetPosition, StampLogo } from "@/lib/stampTypes";
import {
  validateAndSanitizeUploadedFile,
  validateImagePixelLimits,
} from "@/lib/security/uploadSecurity";

const POSITION_OPTIONS: { value: LogoPresetPosition; label: string }[] = [
  { value: "left", label: "Left" },
  { value: "center", label: "Center" },
  { value: "right", label: "Right" },
  { value: "top", label: "Top" },
  { value: "bottom", label: "Bottom" },
];

interface LogoUploaderProps {
  logo: StampLogo | null;
  onChange: (logo: StampLogo | null) => void;
  logoWarning?: string | null;
}

export function LogoUploader({
  logo,
  onChange,
  logoWarning,
}: LogoUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileSelect = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    setError(null);
    const file = event.target.files?.[0];
    if (!file) return;

    const checked = await validateAndSanitizeUploadedFile(file);
    if (!checked.ok) {
      setError(checked.error);
      event.target.value = "";
      return;
    }

    // Safe sandboxed image decode — SVG is sanitized & NEVER injected as inline HTML
    const testImg = new Image();
    testImg.onload = () => {
      const pxCheck = validateImagePixelLimits(
        testImg.naturalWidth,
        testImg.naturalHeight
      );
      if (!pxCheck.ok) {
        setError(pxCheck.error);
        return;
      }
      onChange({
        fileName: file.name.slice(0, 120),
        originalDataUrl: checked.safeDataUrl,
        sizePercent: logo?.sizePercent ?? 55,
        position: logo?.position ?? "left",
        offsetXPercent: 0,
        offsetYPercent: 0,
      });
    };
    testImg.onerror = () => {
      setError("This file could not be rendered as an image.");
    };
    testImg.src = checked.safeDataUrl;
  };

  const handleRemove = () => {
    setError(null);
    onChange(null);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-dashed border-line-strong bg-[#faf8f4] p-4 transition-colors hover:border-ink/40">
        <div className="flex items-start justify-between gap-3">
          <div>
            <label
              htmlFor="stamp-logo-upload"
              className="block text-sm font-semibold text-ink"
            >
              Upload brand mark or emblem
            </label>
            <p className="mt-1 font-mono text-[11px] text-ink-muted">
              PNG, JPG, or SVG · Max 2 MB · Auto-tinted to active ink
            </p>
          </div>
          {logo && (
            <button
              type="button"
              onClick={handleRemove}
              className="inline-flex min-h-[36px] shrink-0 items-center rounded-full border border-line-strong bg-sheet px-3 py-1 text-xs font-semibold text-ink hover:border-ink hover:bg-paper"
            >
              Remove
            </button>
          )}
        </div>

        <div className="mt-3">
          <input
            ref={inputRef}
            id="stamp-logo-upload"
            type="file"
            accept=".png,.jpg,.jpeg,.svg,image/png,image/jpeg,image/svg+xml"
            onChange={handleFileSelect}
            aria-describedby={error ? "logo-upload-error" : undefined}
            className="block min-h-[44px] w-full max-w-full cursor-pointer rounded-xl border border-line bg-sheet px-3 py-2 text-sm text-ink file:mr-3 file:cursor-pointer file:rounded-full file:border-0 file:bg-ink file:px-3.5 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-ink/85"
          />
        </div>

        {error && (
          <p
            id="logo-upload-error"
            role="alert"
            className="mt-3 rounded-xl border border-red-text/40 bg-red-50 px-3 py-2 text-xs font-medium text-red-text"
          >
            {error}
          </p>
        )}
      </div>

      {logoWarning && !error && (
        <div
          role="status"
          className="rounded-xl border border-[#e6c34d] border-l-4 border-l-butter bg-butter-soft px-3.5 py-2.5 text-sm text-ink"
        >
          {logoWarning}
        </div>
      )}

      {logo && (
        <div className="space-y-4 rounded-2xl border border-line bg-[#faf8f4] p-4">
          <div className="flex items-center justify-between gap-2 border-b border-line pb-3">
            <span className="font-mono text-[10px] tracking-[0.14em] text-ink-muted uppercase">
              Active artwork
            </span>
            <p className="truncate font-mono text-xs font-semibold text-ink">
              {logo.fileName}
            </p>
          </div>

          <div>
            <span className="block font-mono text-[10px] tracking-[0.14em] text-ink-muted uppercase">
              Placement
            </span>
            <div className="mt-2 grid grid-cols-3 gap-1.5 sm:grid-cols-5">
              {POSITION_OPTIONS.map((opt) => {
                const active = logo.position === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      onChange({
                        ...logo,
                        position: opt.value,
                        offsetXPercent: 0,
                        offsetYPercent: 0,
                      })
                    }
                    className={`min-h-[40px] rounded-full border px-2 py-1.5 text-xs font-semibold transition-all ${
                      active
                        ? "border-ink bg-ink text-white"
                        : "border-line-strong bg-sheet text-ink hover:border-ink/40"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="logo-size-slider"
                className="font-mono text-[11px] font-medium text-ink"
              >
                Logo scale
              </label>
              <span className="rounded-full bg-sheet px-2.5 py-0.5 font-mono text-xs font-semibold text-ink shadow-xs">
                {logo.sizePercent}%
              </span>
            </div>
            <input
              id="logo-size-slider"
              type="range"
              min={15}
              max={85}
              step={1}
              value={logo.sizePercent}
              onChange={(e) =>
                onChange({ ...logo, sizePercent: Number(e.target.value) })
              }
              className="ruler-slider mt-2.5 w-full"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="logo-offset-x"
                  className="font-mono text-[11px] text-ink-muted"
                >
                  Horizontal nudge
                </label>
                <span className="font-mono text-xs font-semibold text-ink">
                  {logo.offsetXPercent > 0
                    ? `+${logo.offsetXPercent}%`
                    : `${logo.offsetXPercent}%`}
                </span>
              </div>
              <input
                id="logo-offset-x"
                type="range"
                min={-40}
                max={40}
                step={1}
                value={logo.offsetXPercent}
                onChange={(e) =>
                  onChange({ ...logo, offsetXPercent: Number(e.target.value) })
                }
                className="ruler-slider mt-2 w-full"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="logo-offset-y"
                  className="font-mono text-[11px] text-ink-muted"
                >
                  Vertical nudge
                </label>
                <span className="font-mono text-xs font-semibold text-ink">
                  {logo.offsetYPercent > 0
                    ? `+${logo.offsetYPercent}%`
                    : `${logo.offsetYPercent}%`}
                </span>
              </div>
              <input
                id="logo-offset-y"
                type="range"
                min={-40}
                max={40}
                step={1}
                value={logo.offsetYPercent}
                onChange={(e) =>
                  onChange({ ...logo, offsetYPercent: Number(e.target.value) })
                }
                className="ruler-slider mt-2 w-full"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
