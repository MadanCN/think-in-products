import { PiecePage, pieceMeta } from "@/components/PiecePage";

// Rendered per request: the page checks the reader's login to decide what the paywall shows.
// (Pre-building it broke pieces published after a deploy.)
export const dynamic = "force-dynamic";

export async function generateMetadata(props: PageProps<"/case-studies/[slug]">) {
  const { slug } = await props.params;
  return pieceMeta("case_study", slug);
}

export default async function Page(props: PageProps<"/case-studies/[slug]">) {
  const { slug } = await props.params;
  return <PiecePage type="case_study" slug={slug} />;
}
