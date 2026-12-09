import { imgProps } from "@/lib/img";
import { renderMarkdown } from "@/lib/markdown";
import { columnCount } from "@/lib/blocks";
import type { ColumnsBlock } from "@/lib/types";
import { CreditLine } from "./Extras";

// Two or three columns side by side. Stacks into one column on narrow screens.
export function Columns({ block }: { block: ColumnsBlock }) {
  const count = columnCount(block.layout);
  const cols = block.columns.slice(0, count);
  const split = count === 2 && block.split ? Math.min(85, Math.max(15, block.split)) : null;
  // A slim column (a quarter or a third) stays beside the wide one on phones, like a profile card.
  const first = split ?? (block.layout === "narrow-left" ? 25 : block.layout === "narrow-right" ? 75 : block.layout === "wide-right" ? 33 : block.layout === "wide-left" ? 67 : 50);
  const keep = count === 2 && (first <= 35 ? " cols-keep-a" : first >= 65 ? " cols-keep-b" : "");
  const style = split ? ({ "--col-a": `${split}fr`, "--col-b": `${100 - split}fr` } as React.CSSProperties) : undefined;
  return (
    <div className={`cols cols-${block.layout} cols-${block.style}${split ? " cols-split" : ""}${block.align === "center" ? " cols-center" : ""}${keep || ""}`} style={style}>
      {cols.map((c) => (
        <section key={c.id} className="col-cell" aria-label={c.label || undefined}>
          {block.style === "cards" && c.label ? <p className="col-label">{c.label}</p> : null}
          {c.image?.src ? (
            <figure
              className={`figure col-fig shape-${c.image.shape ?? "original"}`}
              style={c.image.width && c.image.width < 100 ? { maxWidth: `${Math.max(20, c.image.width)}%` } : undefined}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img {...imgProps(c.image.src, { sizes: "(max-width: 760px) 100vw, 520px", max: 1200 })} alt={c.image.alt} loading="lazy" decoding="async" />
              {c.image.caption || c.image.credit ? (
                <figcaption>
                  {c.image.caption}
                  <CreditLine credit={c.image.credit} creditUrl={c.image.creditUrl} />
                </figcaption>
              ) : null}
            </figure>
          ) : null}
          {c.markdown ? <div className="prose" dangerouslySetInnerHTML={{ __html: renderMarkdown(c.markdown) }} /> : null}
        </section>
      ))}
    </div>
  );
}
