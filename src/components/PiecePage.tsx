import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PieceView } from "@/components/blocks/PieceView";
import { PieceCard } from "@/components/PieceCard";
import { SiteHeader } from "@/components/SiteChrome";
import { SiteFooter } from "@/components/SiteFooter";
import { SubstackCTA } from "@/components/SubstackCTA";
import { ViewBeacon } from "@/components/ViewBeacon";
import { Comments } from "@/components/account/Comments";
import { ReadTracker } from "@/components/account/ReadTracker";
import Link from "next/link";
import { PREVIEW_BLOCKS, canRead, getPieceOrTeaser, getRelated, getSeriesFor } from "@/lib/content";
import { SeriesBar, SeriesNext } from "@/components/SeriesNav";
import { getAuthor } from "@/lib/repo";
import { JsonLd, pieceJsonLd, pieceMetadata } from "@/lib/seo";
import { getViewer } from "@/lib/supabase/server";
import { SECTIONS, pieceUrl, type PieceType } from "@/lib/types";

export async function pieceMeta(type: PieceType, slug: string): Promise<Metadata> {
  const found = await getPieceOrTeaser(type, slug);
  if (!found) return { title: "Not found", robots: { index: false } };
  const meta = pieceMetadata(found.piece, await getAuthor(found.piece.author));
  // A teaser has no content yet: keep it out of search results until it's published.
  return found.soon ? { ...meta, robots: { index: false, follow: true } } : meta;
}

export async function PiecePage({ type, slug }: { type: PieceType; slug: string }) {
  const found = await getPieceOrTeaser(type, slug);
  if (!found) notFound();
  if (found.soon) return <ComingSoonPage piece={found.piece} />;
  const piece = found.piece;

  const viewer = await getViewer();
  const allowed = piece.access === "free" || viewer?.isAdmin || canRead(piece.access, viewer?.plan ?? "free");
  const shown = allowed ? piece : { ...piece, blocks: piece.blocks.slice(0, PREVIEW_BLOCKS) };
  const series = await getSeriesFor(piece);
  const inSeries = new Set(series?.parts.map((p) => p.id) ?? []);
  const related = (await getRelated(piece, 6)).filter((p) => !inSeries.has(p.id)).slice(0, 3);
  const author = await getAuthor(piece.author);

  return (
    <>
      <JsonLd data={pieceJsonLd(piece, author)} />
      <ViewBeacon id={piece.id} />
      {allowed ? <ReadTracker pieceId={piece.id} /> : null}
      <SiteHeader active={type} />
      <main id="main">
        <PieceView piece={shown} author={author} locked={!allowed} lockedPlan={piece.access} top={series ? <SeriesBar series={series} piece={piece} /> : null} bottom={series ? <SeriesNext series={series} piece={piece} /> : null} />
        <section className="wrap" style={{ paddingBottom: 56 }}>
          <div className="col taped" style={{ padding: "clamp(24px, 4vw, 40px)" }}>
            <h2 style={{ margin: "0 0 8px", fontSize: 30, fontWeight: 800, fontStretch: "78%" }}>
              Liked this? Get the weekly newsletter
            </h2>
            <p style={{ margin: "0 0 18px", color: "var(--ink-2)" }}>One email a week on Substack, with what&apos;s new, a practical tip, and links to the week&apos;s pieces.</p>
            <SubstackCTA />
          </div>
        </section>
        <Comments pieceId={piece.id} pieceUrl={pieceUrl(piece)} />
        <section className="wrap" style={{ paddingBottom: 72 }}>
          <p className="col write-for-us-line">
            Would you like to publish your piece in ThinkInProducts? <Link href="/write-for-us">Pitch your idea</Link>
          </p>
        </section>
        {related.length ? (
          <section className="wrap" style={{ paddingBottom: 80 }} aria-labelledby="related-h">
            <h2 id="related-h" className="h2" style={{ fontSize: 32, marginBottom: 20 }}>Read next</h2>
            <div className="grid-3">{related.map((p) => <PieceCard key={p.id} piece={p} />)}</div>
          </section>
        ) : null}
      </main>
      <SiteFooter />
    </>
  );
}

export { SECTIONS };

// A piece marked "Coming soon": its header, cover and author, but none of its content.
async function ComingSoonPage({ piece }: { piece: import("@/lib/types").Piece }) {
  const author = await getAuthor(piece.author);
  const s = SECTIONS[piece.type];
  return (
    <>
      <SiteHeader active={piece.type} />
      <main id="main">
        <PieceView
          piece={piece}
          author={author}
          comingSoon
          bottom={
            <section className="col coming-soon" aria-labelledby="soon-h">
              <p className="hand coming-soon-kicker">being written</p>
              <h2 id="soon-h" className="coming-soon-title">Coming soon</h2>
              <p className="coming-soon-text">This {s.label.toLowerCase()} isn&apos;t out yet. Subscribe on Substack and you&apos;ll get it the week it&apos;s published.</p>
              <SubstackCTA />
              <p className="small" style={{ marginTop: 18 }}>
                Meanwhile, <Link href={s.path}>read the other {s.plural.toLowerCase()}</Link>.
              </p>
            </section>
          }
        />
      </main>
      <SiteFooter />
    </>
  );
}
