import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { IDLE_MS, MAX_MS, SESSION_COOKIE, checkSession, cookieOptions, clearCookie } from "@/lib/security/admin-session";

// Open without a session: the login page and the login steps themselves.
const PUBLIC_ADMIN = ["/admin/login", "/api/admin/login", "/api/admin/login/verify", "/api/admin/logout"];

function adminHeaders(res: NextResponse) {
  res.headers.set("Cache-Control", "no-store, max-age=0");
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  return res;
}

// 1. Guards the admin: every /admin page and /api/admin route needs a valid session.
//    Activity keeps the session alive; idle or too-old sessions are sent to the login.
// 2. Keeps the readers' Supabase login fresh.
// The admin lives on its own subdomain (admin.thinkinproducts.com; admin.localhost in
// development). Its pages are the /admin routes, served without the /admin prefix.
const ADMIN_HOST = process.env.ADMIN_HOST ?? "admin.thinkinproducts.com";
const MAIN_HOSTS = ["www.thinkinproducts.com", "thinkinproducts.com"];
const hostOf = (request: NextRequest) => (request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "").split(":")[0].toLowerCase();
const isAdminHost = (host: string) => host === ADMIN_HOST || host.startsWith("admin.");
const stripAdmin = (p: string) => p.replace(/^\/admin(?=\/|$)/, "") || "/";

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const host = hostOf(request);
  const adminHost = isAdminHost(host);
  const isAdminPath = pathname === "/admin" || pathname.startsWith("/admin/");

  // Old addresses on the main site move to the admin subdomain.
  if (!adminHost && isAdminPath && MAIN_HOSTS.includes(host)) {
    return adminHeaders(NextResponse.redirect(`https://${ADMIN_HOST}${stripAdmin(pathname)}${search}`, 308));
  }

  if (adminHost) {
    if (pathname === "/robots.txt") return adminHeaders(new NextResponse("User-agent: *\nDisallow: /\n", { headers: { "content-type": "text/plain" } }));
    // Tidy addresses: /admin/x on the subdomain becomes /x.
    if (isAdminPath) {
      const url = request.nextUrl.clone();
      url.pathname = stripAdmin(pathname);
      return adminHeaders(NextResponse.redirect(url, 308));
    }
    // Everything that isn't an API call, an asset or analytics is an admin page.
    const passThrough = pathname.startsWith("/api/") || pathname.startsWith("/_next/") || pathname.startsWith("/ingest/") || pathname.startsWith("/og");
    if (!passThrough) return guardAdmin(request, pathname, "/admin" + (pathname === "/" ? "" : pathname), search);
  }

  if (pathname.startsWith("/api/admin/")) return guardAdmin(request, pathname, pathname, search);
  // In development without the subdomain, /admin still works directly.
  if (isAdminPath && !MAIN_HOSTS.includes(host)) return guardAdmin(request, stripAdmin(pathname), pathname, search, false);

  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return response;

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(toSet) {
        toSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  await supabase.auth.getUser();
  return response;
}

// Checks the admin session. `visible` is the address the browser shows; `internal` is the route.
async function guardAdmin(request: NextRequest, visible: string, internal: string, search: string, rewrite = true) {
  // Tell the admin layout which page this is (login and preview have no sidebar).
  // Set here, so a browser can't fake it.
  const forwarded = new Headers(request.headers);
  forwarded.set("x-admin-path", visible);
  const pass = () => {
    if (!rewrite || internal === request.nextUrl.pathname) return NextResponse.next({ request: { headers: forwarded } });
    const url = request.nextUrl.clone();
    url.pathname = internal;
    return NextResponse.rewrite(url, { request: { headers: forwarded } });
  };
  if (PUBLIC_ADMIN.includes(internal)) return adminHeaders(pass());
  const check = await checkSession(request.cookies.get(SESSION_COOKIE)?.value);
  if (!check.ok) {
    if (internal.startsWith("/api/")) {
      return adminHeaders(NextResponse.json({ error: "Your session ended. Sign in again.", reason: check.reason }, { status: 401 }));
    }
    const url = request.nextUrl.clone();
    url.pathname = rewrite ? "/login" : "/admin/login";
    url.search = "";
    url.searchParams.set("next", (rewrite ? visible : request.nextUrl.pathname) + search);
    if (check.reason === "idle" || check.reason === "expired") url.searchParams.set("ended", check.reason);
    const res = NextResponse.redirect(url);
    if (check.reason !== "missing") clearCookie(res, SESSION_COOKIE);
    return adminHeaders(res);
  }
  const res = pass();
  if (check.refreshed) res.cookies.set(SESSION_COOKIE, check.refreshed, cookieOptions(Math.min(IDLE_MS * 4, MAX_MS)));
  return adminHeaders(res);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|images|brand|uploads|favicon.ico|icon.svg|apple-icon.png).*)"],
};
