import MarkdownIt from "markdown-it";

// HTML is disabled, so authors can't inject scripts; links open safely.
const md = new MarkdownIt({ html: false, linkify: true, typographer: true, breaks: false });

// ==text== renders as a highlighter mark.
md.inline.ruler.before("emphasis", "highlight", (state, silent) => {
  const start = state.pos;
  const src = state.src;
  if (src.charCodeAt(start) !== 0x3d || src.charCodeAt(start + 1) !== 0x3d) return false;
  const end = src.indexOf("==", start + 2);
  if (end < 0 || end === start + 2) return false;
  if (!silent) {
    const open = state.push("mark_open", "mark", 1);
    open.markup = "==";
    const text = state.push("text", "", 0);
    text.content = src.slice(start + 2, end);
    const close = state.push("mark_close", "mark", -1);
    close.markup = "==";
  }
  state.pos = end + 2;
  return true;
});

// Headings get an id (from their text) so the table of contents can link to them.
export function headingId(text: string): string {
  return (
    "h-" +
    text
      .toLowerCase()
      .replace(/[*_=`[\]()#]/g, "")
      .replace(/[^a-z0-9\s-]/g, "")
      .trim()
      .replace(/\s+/g, "-")
      .slice(0, 60)
  );
}
md.core.ruler.push("heading_ids", (state) => {
  const t = state.tokens;
  for (let i = 0; i < t.length; i++) {
    if (t[i].type === "heading_open" && (t[i].tag === "h2" || t[i].tag === "h3")) {
      const inline = t[i + 1];
      if (inline?.type === "inline") t[i].attrSet("id", headingId(inline.content));
    }
  }
});

export function renderMarkdown(src: string): string {
  return md.render(src || "");
}

export function renderInline(src: string): string {
  return md.renderInline(src || "");
}
