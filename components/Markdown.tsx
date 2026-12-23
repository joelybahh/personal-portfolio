import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import rehypeSlug from "rehype-slug";
import { rehypeTextEffects } from "@/lib/markdown-effects";
import { TextEffect } from "@/components/sketch/TextEffect";
import { CompareSlider } from "@/components/blog/CompareSlider";
import { WideFigure } from "@/components/blog/WideFigure";
import { ComparisonGallery, type ComparePair } from "@/components/blog/ComparisonGallery";

/** The text inside a hast node, whatever highlighting did to it. */
function textOf(node: any): string {
  if (!node) return "";
  if (node.type === "text") return node.value ?? "";
  return Array.isArray(node.children) ? node.children.map(textOf).join("") : "";
}

/**
 * A fenced block whose language is `compare`, `figure` or `gallery` is not code: its
 * lines are `key: value` fields for {@link CompareSlider}, {@link WideFigure} or
 * {@link ComparisonGallery}. A `compare` block with `galleryOnly: true` draws nothing
 * in place and appears only in the gallery. Returns the
 * block's kind and fields, or null for an ordinary code block.
 */
function mediaBlock(pre: any): { kind: string; fields: Record<string, string> } | null {
  const code = pre?.children?.find((c: any) => c.tagName === "code");
  const classes: string[] = [].concat(code?.properties?.className ?? []).map(String);
  const kind = classes.find((c) => MEDIA_LANGUAGES.includes(c));
  if (!kind) return null;
  return { kind: kind.slice("language-".length), fields: fieldsOf(textOf(code)) };
}

const MEDIA_LANGUAGES = ["language-compare", "language-figure", "language-gallery"];

/** `key: value` lines as an object; a value may itself contain colons. */
function fieldsOf(text: string): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const line of text.split("\n")) {
    const at = line.indexOf(":");
    if (at > 0) fields[line.slice(0, at).trim()] = line.slice(at + 1).trim();
  }
  return fields;
}

/** `390x844` as a size in CSS pixels; undefined when the field is absent or malformed. */
function sizeOf(text: string | undefined): { width: number; height: number } | undefined {
  const match = /^(\d+)\s*x\s*(\d+)$/.exec(text ?? "");
  return match ? { width: Number(match[1]), height: Number(match[2]) } : undefined;
}

/** Every `compare` block in a post, in order: what a `gallery` block opens. */
function comparePairs(markdown: string): ComparePair[] {
  const pairs: ComparePair[] = [];
  for (const match of markdown.matchAll(/^\`\`\`compare[ \t]*\n([\s\S]*?)^\`\`\`/gm)) {
    const f = fieldsOf(match[1]);
    if (f.before && f.after) {
      pairs.push({
        before: f.before,
        after: f.after,
        alt: f.alt ?? "",
        beforeLabel: f.beforeLabel,
        afterLabel: f.afterLabel,
        caption: f.caption,
        group: f.group,
        size: sizeOf(f.size),
      });
    }
  }
  return pairs;
}

export function Markdown({ children }: { children: string }) {
  const pairs = comparePairs(children);
  return (
    <div className="prose-sketch prose prose-lg max-w-none">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[
          rehypeTextEffects,
          rehypeSlug,
          [rehypeHighlight, { detect: true, ignoreMissing: true }],
        ]}
        components={{
          a: ({ href, children, ...props }) => {
            const external = href?.startsWith("http");
            return (
              <a
                href={href}
                {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                {...props}
              >
                {children}
              </a>
            );
          },
          pre: ({ node, children, ...props }) => {
            const block = mediaBlock(node);
            if (block?.kind === "gallery") {
              return <ComparisonGallery pairs={pairs} label={block.fields.label} />;
            }
            if (block?.kind === "compare" && block.fields.before && block.fields.after) {
              const f = block.fields;
              if (f.galleryOnly === "true") return null;
              return (
                <CompareSlider
                  before={f.before}
                  after={f.after}
                  alt={f.alt ?? ""}
                  beforeLabel={f.beforeLabel}
                  afterLabel={f.afterLabel}
                  caption={f.caption}
                  size={sizeOf(f.size)}
                />
              );
            }
            if (block?.kind === "figure" && block.fields.src) {
              const f = block.fields;
              return <WideFigure src={f.src} alt={f.alt ?? ""} caption={f.caption} />;
            }
            return <pre {...props}>{children}</pre>;
          },
          span: ({ className, children, ...props }) => {
            const classes = typeof className === "string" ? className.split(" ") : [];
            if (classes.includes("md-effect")) {
              const effect =
                classes.find((c) => c.startsWith("effect-"))?.slice("effect-".length) ?? "";
              return <TextEffect effect={effect}>{children}</TextEffect>;
            }
            return (
              <span className={className} {...props}>
                {children}
              </span>
            );
          },
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
