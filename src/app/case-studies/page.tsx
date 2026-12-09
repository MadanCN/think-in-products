import type { Metadata } from "next";
import { SectionIndex } from "@/components/SectionIndex";
import { ogImageFor } from "@/lib/seo";
import { SECTIONS } from "@/lib/types";

const s = SECTIONS.case_study;

export const metadata: Metadata = {
  title: s.plural,
  description: s.blurb,
  alternates: { canonical: s.path },
  openGraph: { title: `${s.plural} | ThinkInProducts`, description: s.blurb, url: s.path, images: [ogImageFor(s.plural, "ThinkInProducts")] },
};

export default async function Page(props: PageProps<"/case-studies">) {
  const sp = await props.searchParams;
  return <SectionIndex type="case_study" q={typeof sp.q === "string" ? sp.q : undefined} category={typeof sp.category === "string" ? sp.category : undefined} sort={typeof sp.sort === "string" ? sp.sort : undefined} />;
}
