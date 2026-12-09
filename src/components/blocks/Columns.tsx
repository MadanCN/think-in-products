import { imgProps } from "@/lib/img";
import { renderMarkdown } from "@/lib/markdown";
import { columnCount } from "@/lib/blocks";
import type { ColumnsBlock } from "@/lib/types";

// Two or three columns side by side. Stacks into one column on narrow screens.
export function Columns({ block }: { block: ColumnsBlock }) {
  const cols = block.columns.slice(0, columnCount(block.layout));
  return (
    <div className={`cols cols-${block.layout} cols-${block.style}`}>
      {cols.map((c) => (
        <section key={c.id} className="col-cell" aria-label={c.label || undefined}>
          {block.style === "cards" && c.label ? <p className="col-label">{c.label}</p> : null}
          {c.image?.src ? (
            <figure className="figure col-fig">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img {...imgProps(c.image.src, { sizes: "(max-width: 760px) 100vw, 520px", max: 1200 })} alt={c.image.alt} loading="lazy" decoding="async" />
              {c.image.caption ? <figcaption>{c.image.caption}</figcaption> : null}
            </figure>
          ) : null}
          {c.markdown ? <div className="prose" dangerouslySetInnerHTML={{ __html: renderMarkdown(c.markdown) }} /> : null}
        </section>
      ))}
    </div>
  );
}
