import Link from "next/link";
import { Heading } from "@/components/ui/heading";
import type { PublicContent } from "@/lib/db/catalogue";

/** URL-safe anchor id for a markdown heading — shared by TOC and renderer. */
export function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);
}

/** Extracts h2/h3 headings for the table of contents. */
export function extractToc(markdown: string): { id: string; text: string; level: number }[] {
  const seen = new Map<string, number>();
  const out: { id: string; text: string; level: number }[] = [];
  for (const line of markdown.split("\n")) {
    const m = line.match(/^(#{2,3})\s+(.+)$/);
    if (!m) continue;
    const raw = m[2]!.replace(/\*\*|\*/g, "").trim();
    const base = slugifyHeading(raw) || "section";
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    out.push({ id: n === 0 ? base : `${base}-${n + 1}`, text: raw, level: m[1]!.length });
  }
  return out;
}

/**
 * Renders a published content item's body. Markdown is rendered as safe
 * structured text (no raw HTML) until a full renderer is adopted.
 */
export function renderMarkdownBlocks(markdown: string) {
  const blocks = markdown.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  return blocks.map((block, i) => {
    const lines = block.split("\n");
    if (lines.every((l) => /^#{1,4}\s+/.test(l))) {
      return lines.map((l, j) => {
        const level = Math.min(l.match(/^#+/)![0].length + 1, 4) as 2 | 3 | 4;
        const text = l.replace(/^#+\s+/, "");
        return (
          <Heading key={`${i}-${j}`} level={level} className="mt-8" id={slugifyHeading(text.replace(/\*\*|\*/g, ""))}>
            {inline(text)}
          </Heading>
        );
      });
    }
    if (lines.every((l) => /^>\s?/.test(l))) {
      return (
        <aside key={i} className="mt-5 rounded-[var(--radius-card)] border border-primary/25 bg-primary-soft/50 px-5 py-4">
          {lines.map((l, j) => (
            <p key={j} className="text-sm leading-relaxed text-charcoal/85">
              {inline(l.replace(/^>\s?/, ""))}
            </p>
          ))}
        </aside>
      );
    }
    if (lines.every((l) => /^[-*]\s+/.test(l))) {
      return (
        <ul key={i} className="mt-4 list-disc space-y-2 pl-6 text-muted-foreground">
          {lines.map((l, j) => (
            <li key={j}>{inline(l.replace(/^[-*]\s+/, ""))}</li>
          ))}
        </ul>
      );
    }
    return (
      <p key={i} className="mt-4 leading-relaxed text-muted-foreground">
        {lines.map((l, j) => (
          <span key={j}>
            {j > 0 && <br />}
            {inline(l)}
          </span>
        ))}
      </p>
    );
  });
}

/** Minimal inline markdown: [links](url), **bold** and *italic* — text is escaped by JSX. */
function inline(text: string) {
  // Split out markdown links first so bold/italic never sees the URL portion.
  const linkParts = text.split(/(\[[^\]]+\]\([^)\s]+\))/g).filter(Boolean);
  return linkParts.map((part, i) => {
    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    const label = linkMatch?.[1];
    const href = linkMatch?.[2];
    if (linkMatch && label !== undefined && href !== undefined) {
      if (isSafeHref(href)) {
        const inner = renderEmphasis(label);
        if (href.startsWith("/")) {
          return (
            <Link key={i} href={href} className="font-semibold text-primary hover:underline">
              {inner}
            </Link>
          );
        }
        return (
          <a
            key={i}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-primary hover:underline"
          >
            {inner}
          </a>
        );
      }
      return <span key={i}>{label}</span>;
    }
    return <span key={i}>{renderEmphasis(part)}</span>;
  });
}

function isSafeHref(href: string): boolean {
  return /^(\/|https?:\/\/|mailto:)/i.test(href) && !href.includes("javascript:");
}

function renderEmphasis(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).filter(Boolean);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return <em key={i}>{part.slice(1, -1)}</em>;
    }
    return <span key={i}>{part}</span>;
  });
}

export function ContentArticle({ content }: { content: PublicContent }) {
  return (
    <article className="mx-auto max-w-6xl">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
          {content.kind?.replace(/_/g, " ")}
        </p>
        <Heading level={1} className="mt-3">
          {content.title}
        </Heading>
        {content.excerpt && (
          <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{content.excerpt}</p>
        )}
        <p className="mt-4 text-xs text-muted-foreground">
          {content.last_substantive_update_at &&
            `Updated ${new Date(content.last_substantive_update_at).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}`}
          {content.version_number !== null &&
            ` · Editorial version ${content.version_number}`}
        </p>
      </header>
      {content.body_markdown && (() => {
        const toc = extractToc(content.body_markdown);
        return (
          <>
            {toc.length >= 3 && (
              <nav aria-label="Table of contents" className="mt-8 rounded-[var(--radius-card)] border border-border bg-white p-5">
                <p className="text-xs font-bold uppercase tracking-wider text-primary">In this article</p>
                <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
                  {toc.map((h) => (
                    <li key={h.id}>
                      <a
                        href={`#${h.id}`}
                        className={`block text-sm text-charcoal/80 hover:text-primary hover:underline ${h.level === 3 ? "pl-4" : "font-semibold"}`}
                      >
                        {h.text}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
            <div className="mt-8">{renderMarkdownBlocks(content.body_markdown)}</div>
          </>
        );
      })()}
    </article>
  );
}
