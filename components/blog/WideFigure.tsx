/**
 * One screenshot drawn wider than the text column, linked to its full size.
 * Written in Markdown as a fenced block (see {@link "@/components/Markdown"}):
 *
 *     ```figure
 *     src: /assets/images/blog/post/shot.webp
 *     alt: The Design tab
 *     caption: Each piece by level.
 *     ```
 */
export function WideFigure({ src, alt, caption }: { src: string; alt: string; caption?: string }) {
  return (
    <figure className="not-prose relative left-1/2 my-10 w-[min(100vw-3rem,68rem)] -translate-x-1/2">
      <a href={src} target="_blank" rel="noopener noreferrer" className="block">
        <img
          src={src}
          alt={alt}
          loading="lazy"
          className="block w-full rounded-xl border-2 border-ink shadow-sketch-lg dark:border-paper/80"
        />
      </a>
      {caption && (
        <figcaption className="mt-3 font-sans text-sm text-ink-soft dark:text-paper/70">{caption}</figcaption>
      )}
    </figure>
  );
}
