// Content model. Every piece (article, case study, product breakdown) is a list of
// blocks. Blocks are plain data: the website, the admin preview and the MCP tools all
// work from the same data.

export type PieceType = "article" | "case_study" | "breakdown";
export type Access = "free" | "plus" | "pro";
/** draft: hidden from the site. coming_soon: listed as a teaser, content hidden. published: live. */
export type PieceStatus = "draft" | "coming_soon" | "published";
export type Pen = "red" | "blue";

export type Option = { id: string; label: string; feedback: string; correct: boolean };
export type Credit = { credit: string; creditUrl: string };

export type TextBlock = { id: string; type: "text"; markdown: string };
/** Width of a picture as a share of the widest space the page gives it (20–100). Unset means 100. */
export type ImageWidth = number;
/** Where a picture sits: the wide area (default, runs past the text) or the text column. */
export type ImageArea = "wide" | "text";
export type ImageAlign = "left" | "center" | "right";
export type ImagePlacement = { width?: ImageWidth; area?: ImageArea; align?: ImageAlign };
export type ImageBlock = { id: string; type: "image"; src: string; alt: string; caption: string } & ImagePlacement & Credit;
export type GalleryImage = { id: string; src: string; alt: string; caption: string } & Credit;
/** Several pictures shown as a mosaic; clicking opens a full-screen viewer with previous/next. */
export type GalleryBlock = { id: string; type: "gallery"; images: GalleryImage[]; caption: string } & ImagePlacement & Credit;
export type MakeTheCallBlock = { id: string; type: "make_the_call"; scenario: string; question: string; options: Option[] };
export type CheckYourselfBlock = {
  id: string;
  type: "check_yourself";
  question: string;
  options: Option[];
  rightMessage: string;
  rightLinkLabel: string;
  rightLinkHref: string;
  wrongMessage: string;
  wrongLinkLabel: string;
  wrongLinkHref: string;
};
export type Annotation = { id: string; x: number; y: number; text: string; pen: Pen; side: "left" | "right" };
export type MarkedUpImageBlock = { id: string; type: "marked_up_image"; src: string; alt: string; caption: string; notes: Annotation[] } & Credit;
export type ChartRow = { label: string; value: number };
export type ChartBlock = { id: string; type: "chart"; title: string; unit: string; note: string; sourceUrl: string; rows: ChartRow[] };
export type CauseArrowsBlock = { id: string; type: "cause_arrows"; problem: string; reasons: string[] };
export type VennCircle = { label: string; detail: string };
export type VennBlock = { id: string; type: "venn"; title: string; circles: VennCircle[]; overlap: string };
export type CycleBlock = { id: string; type: "cycle"; title: string; steps: string[] };
export type MarginNoteBlock = { id: string; type: "margin_note"; text: string; pen: Pen };
export type CalloutBlock = { id: string; type: "callout"; text: string; tone: "highlight" | "dark" };
export type TipBlock = { id: string; type: "tip"; title: string; text: string };
export type TimelineEvent = { date: string; title: string; text: string; highlight?: boolean };
export type TimelineBlock = { id: string; type: "timeline"; title: string; events: TimelineEvent[] };
export type Stat = { value: string; label: string };
export type StatsBlock = { id: string; type: "stats"; items: Stat[]; source: string; sourceUrl: string };
export type SourceItem = { label: string; url: string };
export type SourcesBlock = { id: string; type: "sources"; items: SourceItem[] };
/** original keeps the picture's own proportions; the rest crop to fit. portrait = 3:4. */
export type ImageShape = "original" | "square" | "portrait" | "landscape" | "wide" | "circle";
export type ColumnImage = { src: string; alt: string; caption: string; credit?: string; creditUrl?: string; width?: ImageWidth; shape?: ImageShape };
export type Column = { id: string; label: string; markdown: string; image: ColumnImage | null };
/** halves: 2 equal. thirds: 3 equal. wide-left: 2/3 + 1/3. wide-right: 1/3 + 2/3. narrow-left: 1/4 + 3/4. narrow-right: 3/4 + 1/4. */
export type ColumnsLayout = "halves" | "thirds" | "wide-left" | "wide-right" | "narrow-left" | "narrow-right";
export type ColumnsBlock = {
  id: string;
  type: "columns";
  layout: ColumnsLayout;
  style: "plain" | "cards";
  columns: Column[];
  /** Two-column layouts only: width of the first column in % (15–85), set by dragging. Overrides the layout's split. */
  split?: number;
  /** Line columns up at the top (default) or centre them against each other. */
  align?: "top" | "center";
};

export type Block =
  | TextBlock
  | ImageBlock
  | GalleryBlock
  | MakeTheCallBlock
  | CheckYourselfBlock
  | MarkedUpImageBlock
  | ChartBlock
  | CauseArrowsBlock
  | VennBlock
  | CycleBlock
  | MarginNoteBlock
  | CalloutBlock
  | TipBlock
  | TimelineBlock
  | StatsBlock
  | SourcesBlock
  | ColumnsBlock;

export type BlockType = Block["type"];

export type Cover = { src: string; alt: string } & Credit;

export type Piece = {
  id: string;
  type: PieceType;
  title: string;
  slug: string;
  subtitle: string;
  category: string;
  tags: string[];
  featured: boolean;
  /** Shown in "Start here" on the home page (up to MAX_HOME_FEATURED pieces). */
  home_featured: boolean;
  cover: Cover | null;
  seo_title: string;
  seo_description: string;
  reading_minutes: number;
  issue_number: number | null;
  /** Series name, e.g. "Pricing 101". Empty when the piece isn't part of a series. */
  series: string;
  /** Part number within the series (1, 2, 3...). */
  series_part: number | null;
  /** Slug of the author, e.g. "madan". */
  author: string;
  blocks: Block[];
  access: Access;
  status: PieceStatus;
  published_at: string | null;
  updated_at?: string;
};

export type Section = {
  type: PieceType;
  label: string;
  plural: string;
  path: string;
  adminPath: string;
  color: string;
  blurb: string;
  categories: string[];
};

export const SECTIONS: Record<PieceType, Section> = {
  article: {
    type: "article",
    label: "Article",
    plural: "Articles",
    path: "/articles",
    adminPath: "/articles",
    color: "var(--highlighter)",
    blurb: "One product management idea a week, explained by making you decide first.",
    categories: ["Fundamentals", "Discovery", "Strategy", "Metrics", "Execution", "Career"],
  },
  case_study: {
    type: "case_study",
    label: "Case study",
    plural: "Case studies",
    path: "/case-studies",
    adminPath: "/case-studies",
    color: "var(--tab-blue)",
    blurb: "A deep dive into the product decisions that shaped great products, explained in enough detail to really learn from.",
    categories: ["Pivots", "Growth", "Pricing", "Platforms", "Failures"],
  },
  breakdown: {
    type: "breakdown",
    label: "Product breakdown",
    plural: "Product breakdowns",
    path: "/breakdowns",
    adminPath: "/breakdowns",
    color: "var(--tab-pink)",
    blurb: "A product, an app, a business model or a single screen taken apart, with every decision answering one question: why?",
    categories: ["Business models", "Growth loops", "Marketplaces", "UX", "Pricing"],
  },
};

export const SECTION_LIST: Section[] = [SECTIONS.article, SECTIONS.case_study, SECTIONS.breakdown];
export const PIECE_TYPE_LABEL: Record<PieceType, string> = {
  article: "Article",
  case_study: "Case study",
  breakdown: "Breakdown",
};
export const PIECE_TYPE_COLOR: Record<PieceType, string> = {
  article: SECTIONS.article.color,
  case_study: SECTIONS.case_study.color,
  breakdown: SECTIONS.breakdown.color,
};

export function pieceUrl(p: Pick<Piece, "type" | "slug">): string {
  return `${SECTIONS[p.type].path}/${p.slug}`;
}

export function sectionFromAdminSlug(slug: string): Section | undefined {
  return SECTION_LIST.find((s) => s.adminPath === `/${slug}`);
}

// How many pieces can be on the home page's "Start here" at once.
export const MAX_HOME_FEATURED = 6;

// How many pieces of one type can be featured at once.
export const MAX_FEATURED = 3;

/* Authors ---------------------------------------------------------------- */

export type Author = {
  slug: string;
  name: string;
  /** Short line under the name, e.g. "Product Manager, healthcare SaaS". */
  role: string;
  /** One or two sentences, shown on bylines and cards. */
  short_bio: string;
  /** Markdown, shown on the author page. */
  bio: string;
  photo: string;
  avatar: string;
  links: { label: string; url: string }[];
};

export const DEFAULT_AUTHOR = "madan";
export const authorUrl = (slug: string) => `/authors/${slug}`;

/* Inbox: contact messages and "write for us" pitches ---------------------- */

export type InboxKind = "contact" | "pitch";
export type InboxStatus = "new" | "read" | "archived";

export type InboxItem = {
  id: string;
  kind: InboxKind;
  status: InboxStatus;
  name: string;
  email: string;
  phone: string;
  /** Contact: the topic. Pitch: the working title. */
  subject: string;
  message: string;
  /** Pitch only: article, case_study, breakdown. */
  piece_type: string;
  /** Pitch only: a link to earlier writing. */
  link: string;
  consent: boolean;
  created_at: string;
};
