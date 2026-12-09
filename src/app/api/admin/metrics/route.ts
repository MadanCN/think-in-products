import { NextResponse } from "next/server";
import { denyUnlessAdmin } from "@/lib/admin-auth";
import { listInbox, listPieces, serviceClient, viewsSince } from "@/lib/repo";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { unseenCommentCount } from "@/lib/reader";
import type { PieceType } from "@/lib/types";

const DAYS = 30;

function lastDays(n: number) {
  return Array.from({ length: n }, (_, i) => new Date(Date.now() - (n - 1 - i) * 864e5).toISOString().slice(0, 10));
}

// Everything the dashboard shows.
export async function GET(request: Request) {
  const denied = await denyUnlessAdmin(request);
  if (denied) return denied;
  const days = lastDays(DAYS);
  const pieces = await listPieces({});
  const views = await viewsSince(DAYS);
  const byPiece = new Map<string, number>();
  const viewsByDay = new Map<string, number>(days.map((d) => [d, 0]));
  for (const v of views) {
    byPiece.set(v.piece_id, (byPiece.get(v.piece_id) ?? 0) + v.views);
    if (viewsByDay.has(v.day)) viewsByDay.set(v.day, (viewsByDay.get(v.day) ?? 0) + v.views);
  }
  const types: PieceType[] = ["article", "case_study", "breakdown"];
  const content = Object.fromEntries(
    types.map((t) => {
      const ofType = pieces.filter((p) => p.type === t);
      return [t, {
        published: ofType.filter((p) => p.status === "published").length,
        drafts: ofType.filter((p) => p.status === "draft").length,
        comingSoon: ofType.filter((p) => p.status === "coming_soon").length,
        featured: ofType.filter((p) => p.featured).length,
        views30: ofType.reduce((n, p) => n + (byPiece.get(p.id) ?? 0), 0),
      }];
    }),
  );
  const topPieces = pieces
    .map((p) => ({ id: p.id, title: p.title, type: p.type, views: byPiece.get(p.id) ?? 0 }))
    .filter((p) => p.views > 0)
    .sort((a, b) => b.views - a.views)
    .slice(0, 8);
  const pieceViews = Object.fromEntries([...byPiece.entries()]);

  const base = {
    local: !isSupabaseConfigured,
    days,
    views: { total30: views.reduce((n, v) => n + v.views, 0), byDay: days.map((d) => viewsByDay.get(d) ?? 0) },
    content,
    topPieces,
    pieceViews,
  };

  const db = serviceClient();
  if (!db) {
    return NextResponse.json({
      inbox: await inboxCounts(),
      comments: { unseen: 0, week: 0 },
      activeReaders7: 0,
      ...base,
      accounts: { total: 0, plus: 0, pro: 0, new30: 0, byDay: days.map(() => 0) },
    });
  }

  const since = new Date(Date.now() - DAYS * 864e5).toISOString();
  const [profiles, members] = await Promise.all([
    db.from("profiles").select("created_at"),
    db.from("memberships").select("plan").eq("status", "active"),
  ]);
  const profileRows = profiles.data ?? [];
  const joinsByDay = new Map<string, number>(days.map((d) => [d, 0]));
  for (const p of profileRows) {
    const d = (p.created_at ?? "").slice(0, 10);
    if (joinsByDay.has(d)) joinsByDay.set(d, (joinsByDay.get(d) ?? 0) + 1);
  }

  const since7 = new Date(Date.now() - 7 * 864e5).toISOString();
  const [inbox, unseen, week, readers] = await Promise.all([
    inboxCounts(),
    unseenCommentCount(),
    db.from("comments").select("id", { count: "exact", head: true }).gte("created_at", since7),
    db.from("reading_progress").select("user_id").gte("last_read_at", since7),
  ]);
  return NextResponse.json({
    ...base,
    inbox,
    comments: { unseen, week: week.count ?? 0 },
    activeReaders7: new Set((readers.data ?? []).map((r) => r.user_id)).size,
    accounts: {
      total: profileRows.length,
      plus: (members.data ?? []).filter((m) => m.plan === "plus").length,
      pro: (members.data ?? []).filter((m) => m.plan === "pro").length,
      new30: profileRows.filter((p) => (p.created_at ?? "") >= since).length,
      byDay: days.map((d) => joinsByDay.get(d) ?? 0),
    },
  });
}

async function inboxCounts() {
  const fresh = await listInbox({ status: "new" });
  return { contact: fresh.filter((x) => x.kind === "contact").length, pitch: fresh.filter((x) => x.kind === "pitch").length };
}
