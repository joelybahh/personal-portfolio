"use client";

import { useMemo, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { CompareSlider } from "./CompareSlider";

export interface ComparePair {
  before: string;
  after: string;
  alt: string;
  beforeLabel?: string;
  afterLabel?: string;
  caption?: string;
  /** The heading this pair sits under in the gallery, e.g. "Phone". */
  group?: string;
  /** The size the screenshots were taken at, in CSS pixels. Without it: a 1440 by 900 window. */
  size?: { width: number; height: number };
}

type Mode = "all" | "slide" | "side";

const DEFAULT_RATIO = 1440 / 900;
const ratioOf = (pair: ComparePair) => (pair.size ? pair.size.width / pair.size.height : DEFAULT_RATIO);

/** A small copy saved beside the image as `name.thumb.webp`; the image itself when there is none. */
const thumbOf = (src: string) => src.replace(/\.webp$/, ".thumb.webp");

/** A chip that reads as chosen while pressed. */
const choice =
  "chip aria-pressed:bg-ink aria-pressed:text-paper dark:aria-pressed:bg-paper dark:aria-pressed:text-ink";

const frame = "block w-full rounded-xl border-2 border-ink shadow-sketch dark:border-paper/80";

function Thumb({ src, ratio }: { src: string; ratio: number }) {
  return (
    <img
      src={thumbOf(src)}
      alt=""
      loading="lazy"
      decoding="async"
      onError={(event) => {
        const img = event.currentTarget;
        if (!img.src.endsWith(src)) img.src = src;
      }}
      className="block w-full rounded-md border border-ink/40 object-cover object-top dark:border-paper/40"
      style={{ aspectRatio: ratio }}
    />
  );
}

/**
 * A button that opens every comparison in the post in one full-screen dialog. It
 * opens on a grid of all of them, under their group headings; choosing one shows
 * it as a slider or with both images side by side, with previous and next.
 * Written in Markdown as a fenced block; the pairs are the post's own `compare`
 * blocks (see {@link "@/components/Markdown"}):
 *
 *     ```gallery
 *     label: See the full comparison gallery
 *     ```
 */
export function ComparisonGallery({
  pairs,
  label = "See the full comparison gallery",
}: {
  pairs: ComparePair[];
  label?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const [mode, setMode] = useState<Mode>("all");

  /** Pairs under their group, groups in the order the post first names them. */
  const groups = useMemo(() => {
    const byName = new Map<string, { pair: ComparePair; at: number }[]>();
    pairs.forEach((pair, at) => {
      const name = pair.group ?? "Comparisons";
      byName.set(name, [...(byName.get(name) ?? []), { pair, at }]);
    });
    return [...byName.entries()].map(([name, items]) => ({ name, items }));
  }, [pairs]);

  /** The order previous and next walk: the order the grid shows. */
  const order = useMemo(() => groups.flatMap((g) => g.items.map((item) => item.at)), [groups]);

  if (pairs.length === 0) return null;
  const pair = pairs[index];
  const beforeLabel = pair.beforeLabel ?? "Before";
  const afterLabel = pair.afterLabel ?? "After";
  const place = order.indexOf(index);

  const step = (by: number) => setIndex(order[(place + by + order.length) % order.length]);
  const show = () => {
    setOpen(true);
    dialog.current?.showModal();
  };
  const close = () => dialog.current?.close();
  const choose = (at: number) => {
    setIndex(at);
    setMode("slide");
    dialog.current?.scrollTo({ top: 0 });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (mode === "all") return;
    const target = event.target as HTMLElement;
    // The slider and the jump list keep the arrow keys while they have focus.
    if (target.getAttribute("role") === "slider" || target.tagName === "SELECT") return;
    if (event.key === "ArrowLeft") step(-1);
    else if (event.key === "ArrowRight") step(1);
  };

  return (
    <div className="not-prose my-8">
      <button type="button" className="btn-ghost-sketch" onClick={show}>
        {label}
        <span className="font-mono text-xs font-medium opacity-70">{pairs.length}</span>
      </button>

      <dialog
        ref={dialog}
        aria-label="Comparison gallery"
        onClose={() => setOpen(false)}
        onKeyDown={onKeyDown}
        className="m-0 h-dvh max-h-none w-screen max-w-none overflow-y-auto bg-[var(--bg)] p-0 text-[var(--text)]"
      >
        {open && (
          <div className="mx-auto flex min-h-full w-full max-w-[96rem] flex-col gap-4 px-4 py-4 sm:px-6">
            <header className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
              {/* Not an h2 element: the post's heading styles would underline it. */}
              <div role="heading" aria-level={2} className="font-sans text-xl font-extrabold tracking-tight sm:text-2xl">
                {mode === "all" ? "Comparison gallery" : pair.alt}
              </div>
              <span className="font-mono text-sm opacity-70" aria-live="polite">
                {mode === "all"
                  ? `${pairs.length} comparisons`
                  : `${pair.group ? `${pair.group} · ` : ""}${place + 1} of ${pairs.length}`}
              </span>
              <div className="ml-auto flex flex-wrap items-center gap-2">
                <div role="group" aria-label="View" className="flex gap-1.5">
                  <button type="button" className={choice} aria-pressed={mode === "all"} onClick={() => setMode("all")}>
                    All
                  </button>
                  <button type="button" className={choice} aria-pressed={mode === "slide"} onClick={() => setMode("slide")}>
                    Slide
                  </button>
                  <button type="button" className={choice} aria-pressed={mode === "side"} onClick={() => setMode("side")}>
                    Side by side
                  </button>
                </div>
                <button type="button" className="btn-ghost-sketch !px-3 !py-1.5" onClick={close} autoFocus>
                  Close
                </button>
              </div>
            </header>

            {mode === "all" && (
              <div className="flex flex-col gap-8 pb-6">
                {groups.map((group) => {
                  const tall = ratioOf(group.items[0].pair) < 1;
                  return (
                    <section key={group.name} aria-label={group.name}>
                      <div role="heading" aria-level={3} className="mb-3 flex items-baseline gap-2 font-sans text-base font-bold">
                        {group.name}
                        <span className="font-mono text-xs font-medium opacity-70">{group.items.length}</span>
                      </div>
                      <ul
                        className="m-0 grid list-none gap-3 p-0"
                        style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${tall ? "11rem" : "17rem"}, 1fr))` }}
                      >
                        {group.items.map(({ pair: p, at }) => (
                          <li key={p.before + p.after} className="m-0 p-0">
                            <button
                              type="button"
                              onClick={() => choose(at)}
                              className="block h-full w-full rounded-xl border-2 border-ink bg-[var(--bg)] p-2 text-left align-top shadow-sketch-sm transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-marker/60 dark:border-paper/80"
                            >
                              <span className="grid grid-cols-2 gap-1.5">
                                <Thumb src={p.before} ratio={ratioOf(p)} />
                                <Thumb src={p.after} ratio={ratioOf(p)} />
                              </span>
                              <span className="mt-2 block font-sans text-sm font-semibold leading-snug">{p.alt}</span>
                              <span className="block font-mono text-[0.7rem] opacity-70">
                                {p.beforeLabel ?? "Before"} / {p.afterLabel ?? "After"}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </section>
                  );
                })}
              </div>
            )}

            {mode !== "all" && (
              <div className="flex-1">
                {mode === "slide" ? (
                  // Never wider than the screenshot, never taller than the window leaves room for.
                  <div
                    className="mx-auto"
                    style={{
                      maxWidth: `min(${pair.size ? `${pair.size.width}px` : "100%"}, max(14rem, calc((100dvh - 14rem) * ${ratioOf(pair)})))`,
                    }}
                  >
                    <CompareSlider key={index} {...pair} bare />
                  </div>
                ) : (
                  <div>
                    <div
                      className={pair.size ? "mx-auto grid grid-cols-2 gap-4" : "grid gap-4 lg:grid-cols-2"}
                      style={pair.size ? { maxWidth: `calc(${pair.size.width * 2}px + 1rem)` } : undefined}
                    >
                      {[
                        [beforeLabel, pair.before],
                        [afterLabel, pair.after],
                      ].map(([name, src]) => (
                        <figure key={name} className="m-0">
                          <figcaption className="mb-2">
                            <span className="chip">{name}</span>
                          </figcaption>
                          <a href={src} target="_blank" rel="noopener noreferrer" className="block">
                            <img src={src} alt={`${pair.alt}: ${name.toLowerCase()}`} className={frame} />
                          </a>
                        </figure>
                      ))}
                    </div>
                    {pair.caption && (
                      <p className="mt-3 font-sans text-sm text-ink-soft dark:text-paper/70">{pair.caption}</p>
                    )}
                  </div>
                )}
              </div>
            )}

            {mode !== "all" && (
              <nav aria-label="Comparisons" className="flex flex-wrap items-center gap-2 pb-2">
                <button type="button" className="btn-ghost-sketch !px-3 !py-1.5" onClick={() => step(-1)}>
                  ‹ Previous
                </button>
                <button type="button" className="btn-ghost-sketch !px-3 !py-1.5" onClick={() => step(1)}>
                  Next ›
                </button>
                <label className="flex items-center gap-2 font-sans text-sm sm:ml-3">
                  <span className="opacity-70">Jump to</span>
                  <select
                    value={index}
                    onChange={(event) => setIndex(Number(event.target.value))}
                    className="max-w-[60vw] rounded-lg border-2 border-ink bg-[var(--bg)] px-2 py-1.5 font-sans text-sm text-[var(--text)] dark:border-paper/80"
                  >
                    {groups.map((group) => (
                      <optgroup key={group.name} label={group.name}>
                        {group.items.map(({ pair: p, at }) => (
                          <option key={at} value={at}>
                            {p.alt}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </label>
                <button type="button" className="chip sm:ml-auto" onClick={() => setMode("all")}>
                  All {pairs.length}
                </button>
              </nav>
            )}
          </div>
        )}
      </dialog>
    </div>
  );
}
