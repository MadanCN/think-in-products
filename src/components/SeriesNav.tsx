import Link from "next/link";
import { seriesUrl, type Series } from "@/lib/content";
import { pieceUrl, type Piece } from "@/lib/types";

const partLabel = (s: Series, p: Piece) => `Part ${s.parts.indexOf(p) + 1} of ${s.parts.length}`;

// Above the piece: which series this is part of, with every part listed.
export function SeriesBar({ series, piece }: { series: Series; piece: Piece }) {
  const current = series.parts.find((p) => p.id === piece.id) ?? piece;
  return (
    <nav className="col series-bar" aria-label={`Series: ${series.name}`}>
      <details className="series-bar-inner">
        <summary>
          <span className="series-bar-kicker">{partLabel(series, current)}</span>
          <span className="series-bar-name">
            A series: <Link href={seriesUrl(series.name)}>{series.name}</Link>
          </span>
          <span className="series-bar-toggle small">All parts</span>
        </summary>
        <ol className="series-list">
          {series.parts.map((p) => (
            <li key={p.id} aria-current={p.id === piece.id ? "page" : undefined}>
              {p.id === piece.id ? <strong>{p.title}</strong> : <Link href={pieceUrl(p)}>{p.title}</Link>}
              <span className="small"> · {p.reading_minutes} min</span>
            </li>
          ))}
        </ol>
      </details>
    </nav>
  );
}

// At the end of the piece: the next part, or a wrap-up on the last one.
export function SeriesNext({ series, piece }: { series: Series; piece: Piece }) {
  const i = series.parts.findIndex((p) => p.id === piece.id);
  const next = i >= 0 ? series.parts[i + 1] : undefined;
  return (
    <section className="col series-next-wrap" aria-labelledby="series-next-h">
      <div className="series-next">
        {next ? (
          <>
            <p className="series-next-kicker">
              Next in <Link href={seriesUrl(series.name)}>{series.name}</Link> · Part {i + 2} of {series.parts.length}
            </p>
            <h2 id="series-next-h" className="series-next-title">
              <Link href={pieceUrl(next)}>{next.title}</Link>
            </h2>
            {next.subtitle ? <p className="series-next-sub">{next.subtitle}</p> : null}
            <Link href={pieceUrl(next)} className="btn btn-dark">
              Continue to part {i + 2}
            </Link>
          </>
        ) : (
          <>
            <p className="series-next-kicker">
              You finished <Link href={seriesUrl(series.name)}>{series.name}</Link>
            </p>
            <h2 id="series-next-h" className="series-next-title">That was the last part.</h2>
            <p className="series-next-sub">
              {series.parts.length > 1 ? (
                <>
                  Missed one? Start again from <Link href={pieceUrl(series.parts[0])}>part 1</Link>, or see{" "}
                  <Link href={seriesUrl(series.name)}>all {series.parts.length} parts</Link>.
                </>
              ) : (
                <>More parts are on the way.</>
              )}
            </p>
          </>
        )}
      </div>
    </section>
  );
}
