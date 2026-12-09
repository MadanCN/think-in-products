import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Google sign-in, login links and email confirmations all land here.
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const rawNext = url.searchParams.get("next") ?? "/account";
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/";
  const supabase = await createClient();
  if (code && supabase) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const res = NextResponse.redirect(new URL(next, url.origin));
      // Tell the analytics script once whether this was a new account or a returning login.
      const created = data.user?.created_at ? Date.parse(data.user.created_at) : 0;
      const isNew = Date.now() - created < 10 * 60_000;
      res.cookies.set("tip_auth_event", isNew ? "signed_up" : "logged_in", { maxAge: 120, path: "/", sameSite: "lax", secure: url.protocol === "https:" });
      return res;
    }
  }
  return NextResponse.redirect(new URL("/login?error=link", url.origin));
}
