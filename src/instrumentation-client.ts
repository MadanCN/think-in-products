import type { PostHog } from "posthog-js";
import { setPosthog } from "@/lib/analytics";

// Product analytics (PostHog). Runs in the browser before the app starts.
// Events go through /ingest on this site (see next.config.ts), so ad blockers don't
// drop them and no third-party domain is called from the page.
const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const inAdmin = typeof window !== "undefined" && (window.location.hostname.startsWith("admin.") || window.location.pathname.startsWith("/admin"));

// Loaded after the page is idle so analytics never slows the first paint.
function start(posthog: PostHog) {
  posthog.init(key!, {
    api_host: "/ingest",
    ui_host: process.env.NEXT_PUBLIC_POSTHOG_UI_HOST ?? "https://us.posthog.com",
    defaults: "2025-05-24",
    person_profiles: "identified_only",
    capture_pageview: "history_change",
    capture_pageleave: true,
    capture_performance: { web_vitals: true },
    autocapture: true,
    session_recording: { maskAllInputs: true },
    respect_dnt: true,
  });
  setPosthog(posthog);
  listen(posthog);
}

if (key && !inAdmin) {
  const go = () => void import("posthog-js").then((m) => start(m.default));
  if ("requestIdleCallback" in window) requestIdleCallback(go, { timeout: 3000 });
  else setTimeout(go, 1500);
}

// Clicks that leave the site (Substack subscribe, sources, social), tracked as named events.
function listen(posthog: PostHog) {
  document.addEventListener(
    "click",
    (e) => {
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.host === location.host) return;
      const substack = a.hostname.endsWith("substack.com");
      posthog.capture(substack ? "substack_subscribe_clicked" : "outbound_link_clicked", {
        href: a.href,
        text: a.textContent?.trim().slice(0, 80),
        from_path: location.pathname,
      });
    },
    { capture: true },
  );

  // Reading depth on pieces: 25/50/75/100 per page view.
  let marks = new Set<number>();
  let lastPath = location.pathname;
  const isPiece = () => /^\/(articles|case-studies|breakdowns)\/[^/]+/.test(location.pathname);
  const onScroll = () => {
    if (location.pathname !== lastPath) {
      lastPath = location.pathname;
      marks = new Set();
    }
    if (!isPiece()) return;
    const el = document.querySelector("main article") ?? document.querySelector("main");
    if (!el) return;
    const r = el.getBoundingClientRect();
    const pct = ((window.innerHeight - r.top) / Math.max(r.height, 1)) * 100;
    for (const m of [25, 50, 75, 100]) {
      if (pct >= m && !marks.has(m)) {
        marks.add(m);
        posthog.capture("piece_read_depth", { depth: m, path: location.pathname });
      }
    }
  };
  window.addEventListener("scroll", onScroll, { passive: true });
}
