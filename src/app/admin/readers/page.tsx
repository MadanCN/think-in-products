import { notFound } from "next/navigation";
import { isAdmin } from "@/lib/admin-auth";
import { serviceClient } from "@/lib/repo";

export const metadata = { title: "Readers" };
export const dynamic = "force-dynamic";

type Row = { id: string; name: string; email: string; provider: string; joined: string; lastSignIn: string | null; read: number; comments: number };

const fmt = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" }) : "–";

// Everyone who has created an account (email or Google), newest first.
async function loadReaders(): Promise<Row[] | null> {
  const db = serviceClient();
  if (!db) return null;
  const users: { id: string; email?: string; created_at: string; last_sign_in_at?: string | null; app_metadata: { provider?: string }; user_metadata: { name?: string; full_name?: string } }[] = [];
  for (let page = 1; page < 50; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
    if (error || !data) break;
    users.push(...data.users);
    if (data.users.length < 200) break;
  }
  const [profiles, progress, comments] = await Promise.all([
    db.from("profiles").select("id, name"),
    db.from("reading_progress").select("user_id"),
    db.from("comments").select("user_id"),
  ]);
  const names = new Map((profiles.data ?? []).map((p) => [p.id, p.name as string | null]));
  const count = (rows: { user_id: string }[] | null) => {
    const m = new Map<string, number>();
    for (const r of rows ?? []) m.set(r.user_id, (m.get(r.user_id) ?? 0) + 1);
    return m;
  };
  const reads = count(progress.data);
  const said = count(comments.data);
  return users
    .map((u) => ({
      id: u.id,
      name: names.get(u.id) || u.user_metadata?.name || u.user_metadata?.full_name || "",
      email: u.email ?? "",
      provider: u.app_metadata?.provider === "google" ? "Google" : "Email",
      joined: u.created_at,
      lastSignIn: u.last_sign_in_at ?? null,
      read: reads.get(u.id) ?? 0,
      comments: said.get(u.id) ?? 0,
    }))
    .sort((a, b) => b.joined.localeCompare(a.joined));
}

export default async function ReadersPage() {
  if (!(await isAdmin())) notFound();
  const rows = await loadReaders();
  return (
    <main className="admin-page">
      <div className="page-head">
        <div>
          <h1>Readers</h1>
          <p className="small" style={{ margin: 0 }}>Everyone who has signed in to the site. Newsletter subscribers are on Substack.</p>
        </div>
        <a className="btn btn-sm" href="https://thinkinproducts.substack.com/publish/subscribers" target="_blank" rel="noopener">Substack subscribers ↗</a>
      </div>
      {rows === null ? (
        <p>Readers appear once Supabase is connected.</p>
      ) : rows.length === 0 ? (
        <p>No one has signed in yet.</p>
      ) : (
        <>
          <p className="small" style={{ margin: "0 0 10px" }}>{rows.length} {rows.length === 1 ? "account" : "accounts"}</p>
          <table className="table list-table">
            <thead>
              <tr><th>Name</th><th>Email</th><th>Signed up with</th><th>Joined</th><th>Last signed in</th><th>Pieces read</th><th>Comments</th></tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="title-cell">{r.name || <span className="small">No name</span>}</td>
                  <td><a href={`mailto:${r.email}`}>{r.email}</a></td>
                  <td>{r.provider}</td>
                  <td className="small">{fmt(r.joined)}</td>
                  <td className="small">{fmt(r.lastSignIn)}</td>
                  <td>{r.read}</td>
                  <td>{r.comments}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </main>
  );
}
