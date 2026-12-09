import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/SiteChrome";
import { SiteFooter } from "@/components/SiteFooter";
import { SubstackCTA } from "@/components/SubstackCTA";
import { getAllSeries, getSeriesBySlug, seriesUrl } from "@/lib/content";
import { JsonLd, abs, ogImageFor } from "@/lib/seo";
import { SECTIONS, pieceUrl } from "@/lib/types";

export const revalidate = 300;

export async function generateStaticParams() {
  return (await getAllSeries()).map((s) => ({ slug: s.slug }));
}

export async function generateMetadata(props: PageProps<"/series/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const s = await getSeriesBySlug(slug);
  if (!s) return { title: "Not found", robots: { index: false } };
  const description = `A ${s.parts.length}-part series on ThinkInProducts: ${s.parts.map((p) => p.title).join("; ")}`.slice(0, 155);
  return {
    title: `${s.name}: a ${s.parts.length}-part series`,
    description,
    alternates: { canonical: seriesUrl(s.name) },
    openGraph: { title: s.name, description, url: seriesUrl(s.name), images: [ogImageFor(s.name, `A ${s.parts.length}-part series`)] },
  };
}

export default async function SeriesPage(props: PageProps<"/series/[slug]">) {
  const { slug } = await props.params;
  const s = await getSeriesBySlug(slug);
  if (!s) notFound();
  const minutes = s.parts.reduce((n, p) => n + p.reading_minutes, 0);
  const section = SECTIONS[s.parts[0].type];

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: s.name,
          url: abs(seriesUrl(s.name)),
          itemListOrder: "https://schema.org/ItemListOrderAscending",
          itemListElement: s.parts.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: abs(pieceUrl(p)), name: p.title })),
        }}
      />
      <SiteHeader active={s.parts[0].type} />
      <main id="main">
        <section className="wrap index-hero">
          <div style={{ flex: "1 1 520px", minWidth: 0 }}>
            <span className="tag" style={{ background: section.color }}>A series</span>
            <h1 className="display" style={{ fontSize: "clamp(42px, 6vw, 80px)", margin: "16px 0 14px" }}>{s.name}</h1>
            <p className="lead" style={{ margin: 0 }}>
              {s.parts.length} {s.parts.length === 1 ? "part" : "parts"}, about {minutes} minutes in all. Read them in order; each one ends with a link to the next.
            </p>
            <p style={{ marginTop: 20 }}>
              <Link href={pieceUrl(s.parts[0])} className="btn btn-dark">Start with part 1</Link>
            </p>
          </div>
        </section>
        <section className="wrap" style={{ paddingBottom: 72 }} aria-label="Parts">
          <ol className="series-parts">
            {s.parts.map((p, i) => (
              <li key={p.id}>
                <Link href={pieceUrl(p)} className="series-part">
                  <span className="series-part-n" aria-hidden="true">{i + 1}</span>
                  <span className="series-part-main">
                    <span className="series-part-title">{p.title}</span>
                    {p.subtitle ? <span className="series-part-sub">{p.subtitle}</span> : null}
                  </span>
                  <span className="small">{p.reading_minutes} min</span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
        <section className="wrap" style={{ paddingBottom: 72 }}>
          <div className="taped" style={{ padding: "clamp(24px, 4vw, 40px)" }}>
            <h2 style={{ margin: "0 0 12px", fontSize: 30, fontWeight: 800, fontStretch: "78%" }}>Get new parts in your inbox</h2>
            <SubstackCTA />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
