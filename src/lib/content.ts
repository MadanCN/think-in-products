import "server-only";
import { cache } from "react";
import { slugify } from "./blocks";
import { getComingSoonBySlug, getPublishedBySlug, listComingSoon, listPieces, viewTotals } from "./repo";
import type { Access, Piece, PieceType } from "./types";

// Public, published-only reads used by the website.
export const getPublished = cache(async (type?: PieceType): Promise<Piece[]> => listPieces({ type, status: "published" }));

export const getPublishedPiece = cache(async (type: PieceType, slug: string) => getPublishedBySlug(type, slug));

// Published pieces plus coming-soon teasers (content removed), for lists and the home page.
export const getListed = cache(async (type?: PieceType): Promise<Piece[]> => {
  const [live, soon] = await Promise.all([getPublished(type), listComingSoon(type)]);
  return [...live, ...soon];
});

// A published piece, or else a coming-soon teaser. `soon` says which.
export const getPieceOrTeaser = cache(async (type: PieceType, slug: string): Promise<{ piece: Piece; soon: boolean } | null> => {
  const live = await getPublishedBySlug(type, slug);
  if (live) return { piece: live, soon: false };
  const teaser = await getComingSoonBySlug(type, slug);
  return teaser ? { piece: teaser, soon: true } : null;
});

// "Start here" on the home page: the pieces flagged for it, published first, newest first.
// With none flagged, the three newest published pieces.
export async function getHomePicks(): Promise<Piece[]> {
  const listed = await getListed();
  const flagged = listed.filter((p) => p.home_featured);
  if (!flagged.length) return (await getPublished()).slice(0, 3);
  const rank = (p: Piece) => (p.status === "published" ? 0 : 1);
  return flagged.sort((a, b) => rank(a) - rank(b) || (b.published_at ?? b.updated_at ?? "").localeCompare(a.published_at ?? a.updated_at ?? "")).slice(0, 6);
}

export async function getFeatured(type: PieceType): Promise<Piece[]> {
  return (await getPublished(type)).filter((p) => p.featured);
}

export async function getRelated(piece: Piece, count = 3): Promise<Piece[]> {
  const all = (await getPublished()).filter((p) => p.id !== piece.id);
  const score = (p: Piece) => (p.type === piece.type ? 2 : 0) + (p.category && p.category === piece.category ? 3 : 0) + p.tags.filter((t) => piece.tags.includes(t)).length;
  return all.sort((a, b) => score(b) - score(a)).slice(0, count);
}

const RANK: Record<Access, number> = { free: 0, plus: 1, pro: 2 };
export function canRead(pieceAccess: Access, plan: Access): boolean {
  return RANK[plan] >= RANK[pieceAccess];
}

// How many blocks a reader without the right plan sees before the upgrade card.
export const PREVIEW_BLOCKS = 4;

/* Sorting --------------------------------------------------------------- */

export const SORTS = {
  latest: "Latest",
  popular: "Most popular",
  trending: "Trending this month",
  quick: "Quickest reads",
  oldest: "Oldest first",
} as const;
export type SortKey = keyof typeof SORTS;
export const isSort = (s: unknown): s is SortKey => typeof s === "string" && s in SORTS;

export const getViewTotals = cache(viewTotals);

export async function sortPieces(list: Piece[], sort: SortKey): Promise<Piece[]> {
  // Coming-soon teasers always go after the published pieces.
  const soon = list.filter((p) => p.status === "coming_soon");
  const live = await sortLive(list.filter((p) => p.status !== "coming_soon"), sort);
  return [...live, ...soon];
}

async function sortLive(list: Piece[], sort: SortKey): Promise<Piece[]> {
  const time = (p: Piece) => (p.published_at ? Date.parse(p.published_at) : 0);
  const out = [...list];
  if (sort === "latest") return out.sort((a, b) => time(b) - time(a));
  if (sort === "oldest") return out.sort((a, b) => time(a) - time(b));
  if (sort === "quick") return out.sort((a, b) => a.reading_minutes - b.reading_minutes || time(b) - time(a));
  const v = await getViewTotals();
  const key = sort === "popular" ? "views" : "views_30d";
  return out.sort((a, b) => (v[b.id]?.[key] ?? 0) - (v[a.id]?.[key] ?? 0) || time(b) - time(a));
}

/* Series ----------------------------------------------------------------- */

export type Series = { name: string; slug: string; parts: Piece[] };

export const seriesSlug = (name: string) => slugify(name);
export const seriesUrl = (name: string) => `/series/${seriesSlug(name)}`;

const byPart = (a: Piece, b: Piece) =>
  (a.series_part ?? 999) - (b.series_part ?? 999) || (a.published_at ?? "").localeCompare(b.published_at ?? "");

export const getAllSeries = cache(async (): Promise<Series[]> => {
  const map = new Map<string, Series>();
  for (const p of await getPublished()) {
    if (!p.series) continue;
    const slug = seriesSlug(p.series);
    const s = map.get(slug) ?? { name: p.series, slug, parts: [] };
    s.parts.push(p);
    map.set(slug, s);
  }
  return [...map.values()].map((s) => ({ ...s, parts: s.parts.sort(byPart) }));
});

export async function getSeriesBySlug(slug: string): Promise<Series | null> {
  return (await getAllSeries()).find((s) => s.slug === slug) ?? null;
}

export async function getSeriesFor(piece: Piece): Promise<Series | null> {
  return piece.series ? getSeriesBySlug(seriesSlug(piece.series)) : null;
}
