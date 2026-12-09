import type { PostHog } from "posthog-js";

// Small wrappers so components can record product events without loading PostHog
// themselves. PostHog is loaded lazily by src/instrumentation-client.ts; until then
// (or with no key configured) these do nothing.
let ph: PostHog | null = null;
let pendingIdentify: [string, { email?: string; name?: string }] | null = null;

export function setPosthog(p: PostHog) {
  ph = p;
  if (pendingIdentify) identifyReader(...pendingIdentify);
}

export function track(event: string, props?: Record<string, unknown>) {
  ph?.capture(event, props);
}

export function identifyReader(id: string, props: { email?: string; name?: string }) {
  if (!ph) {
    pendingIdentify = [id, props];
    return;
  }
  pendingIdentify = null;
  if (ph.get_distinct_id() !== id) ph.identify(id, props);
  const m = document.cookie.match(/(?:^|; )tip_auth_event=(signed_up|logged_in)/);
  if (m) {
    ph.capture(m[1]);
    document.cookie = "tip_auth_event=; Max-Age=0; path=/";
  }
}

export function resetReader() {
  ph?.reset();
}
