"use client";

import { useCallback, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";

interface CompareSliderProps {
  before: string;
  after: string;
  /** What the pair shows; read out with each side's label. */
  alt: string;
  beforeLabel?: string;
  afterLabel?: string;
  caption?: string;
  /** The size the screenshots were taken at, in CSS pixels: the figure is never drawn wider. */
  size?: { width: number; height: number };
  /** Fill the parent instead of breaking out of the text column (the gallery does this). */
  bare?: boolean;
}

const clamp = (value: number) => Math.min(100, Math.max(0, value));

/**
 * Two screenshots of the same view under one divider: drag it, or use the arrow
 * keys, to wipe between them. Both images must share an aspect ratio. Written in
 * Markdown as a fenced block (see {@link "@/components/Markdown"}):
 *
 *     ```compare
 *     before: /assets/images/blog/post/before.webp
 *     after: /assets/images/blog/post/after.webp
 *     alt: The board
 *     caption: Same window size.
 *     ```
 *
 * Optional fields: `beforeLabel` and `afterLabel`; `group`, the heading the pair
 * sits under in the gallery; `size` (`390x844`) for screenshots narrower than a
 * desktop window; `galleryOnly: true` to keep the pair out of the post's body.
 */
export function CompareSlider({
  before,
  after,
  alt,
  beforeLabel = "Before",
  afterLabel = "After",
  caption,
  size,
  bare = false,
}: CompareSliderProps) {
  const [position, setPosition] = useState(50);
  const frame = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const moveTo = useCallback((clientX: number) => {
    const rect = frame.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    setPosition(clamp(((clientX - rect.left) / rect.width) * 100));
  }, []);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    dragging.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    moveTo(event.clientX);
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (dragging.current) moveTo(event.clientX);
  };
  const onPointerUp = () => {
    dragging.current = false;
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 10 : 2;
    if (event.key === "ArrowLeft") setPosition((p) => clamp(p - step));
    else if (event.key === "ArrowRight") setPosition((p) => clamp(p + step));
    else if (event.key === "Home") setPosition(0);
    else if (event.key === "End") setPosition(100);
    else return;
    event.preventDefault();
  };

  const rounded = Math.round(position);

  return (
    <figure
      className={
        bare
          ? "not-prose m-0 w-full"
          : "not-prose relative left-1/2 my-10 w-[min(100vw-3rem,68rem)] -translate-x-1/2"
      }
      style={!bare && size ? { maxWidth: size.width } : undefined}
    >
      <div
        ref={frame}
        role="slider"
        tabIndex={0}
        aria-label={`${alt}: drag to compare ${beforeLabel.toLowerCase()} and ${afterLabel.toLowerCase()}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={rounded}
        aria-valuetext={`${rounded}% ${beforeLabel.toLowerCase()}, ${100 - rounded}% ${afterLabel.toLowerCase()}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
        className="relative cursor-ew-resize select-none overflow-hidden rounded-xl border-2 border-ink shadow-sketch-lg outline-none focus-visible:ring-4 focus-visible:ring-marker/60 dark:border-paper/80"
        style={{ touchAction: "pan-y" }}
      >
        <img src={after} alt={`${alt}: ${afterLabel.toLowerCase()}`} draggable={false} className="block w-full" />
        <img
          src={before}
          alt={`${alt}: ${beforeLabel.toLowerCase()}`}
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover"
          style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
        />
        <span aria-hidden className="chip pointer-events-none absolute bottom-3 left-3 shadow-sketch-sm">
          {beforeLabel}
        </span>
        <span aria-hidden className="chip pointer-events-none absolute bottom-3 right-3 shadow-sketch-sm">
          {afterLabel}
        </span>
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-marker"
          style={{ left: `${position}%` }}
        >
          <span className="absolute left-1/2 top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-ink bg-paper font-mono text-xs font-bold text-ink shadow-sketch-sm">
            ‹›
          </span>
        </span>
      </div>

      <figcaption className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 font-sans text-sm text-ink-soft dark:text-paper/70">
        <button type="button" className="chip" aria-pressed={position >= 99} onClick={() => setPosition(100)}>
          {beforeLabel}
        </button>
        <button type="button" className="chip" aria-pressed={position <= 1} onClick={() => setPosition(0)}>
          {afterLabel}
        </button>
        {caption && <span className="min-w-0 flex-1 basis-60">{caption}</span>}
        <span className="ml-auto whitespace-nowrap font-mono text-xs">
          Full size:{" "}
          <a href={before} target="_blank" rel="noopener noreferrer" className="underline">
            {beforeLabel.toLowerCase()}
          </a>
          {" · "}
          <a href={after} target="_blank" rel="noopener noreferrer" className="underline">
            {afterLabel.toLowerCase()}
          </a>
        </span>
      </figcaption>
    </figure>
  );
}
