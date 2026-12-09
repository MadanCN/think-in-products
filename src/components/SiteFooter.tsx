import { getHomePicks } from "@/lib/content";
import { SiteFooterView } from "./SiteChrome";

// Site footer, with the same "Start here" pieces as the home page.
export async function SiteFooter() {
  const picks = (await getHomePicks().catch(() => [])).slice(0, 4);
  return <SiteFooterView picks={picks} />;
}
