import { SITE_URL } from "@/lib/supabase/env";

// The admin runs on its own subdomain, so links to public pages must name the main site.
export const siteLink = (path: string) => `${SITE_URL.replace(/\/$/, "")}${path}`;
