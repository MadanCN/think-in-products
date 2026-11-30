import type { Author, Piece } from "./types";
import article from "./content-src/article-what-is-pm.json";
import zomato from "./content-src/breakdown-zomato.json";
import netflix from "./content-src/casestudy-netflix.json";
import issue1 from "./content-src/issue-1.json";

// The four launch pieces, kept as JSON in content-src/. Shown while Supabase
// isn't connected, and importable into the database from the admin. Facts
// carry sources at the end of each piece.
export const SEED_PIECES: Piece[] = [article, netflix, zomato, issue1] as unknown as Piece[];

/* ------------------------------------------------------------------ */
/* AUTHORS                                                             */
/* ------------------------------------------------------------------ */
export const SEED_AUTHORS: Author[] = [
  {
    slug: "madan",
    name: "Madan",
    role: "Product Manager, healthcare SaaS",
    short_bio: "Product manager who started as a Salesforce developer. I write ThinkInProducts to learn product management in public.",
    bio: `I'm a product manager in healthcare SaaS, working on practice management and EHR software used by clinics.

I started my career in July 2024 as a Salesforce developer, and moved into product management in 2025. Building things first taught me that the hard part is rarely *how* to build. It's deciding *what* is worth building, and why.

ThinkInProducts is my notebook for that question. Every week I write an article and a product breakdown, every month a long case study, and a newsletter that ties it together. I write to learn, so if you spot something I got wrong, tell me.`,
    photo: "/images/authors/madan.jpg",
    avatar: "/images/authors/madan-avatar.jpg",
    links: [],
  },
];
