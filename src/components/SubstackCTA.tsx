import { SUBSTACK_SUBSCRIBE_URL } from "@/lib/substack";

// A plain link to the Substack subscribe page. The newsletter, its list and its emails
// are all handled by Substack; nothing is stored here.
export function SubstackCTA({ cta = "Subscribe on Substack", dark = false, note = true }: { cta?: string; dark?: boolean; note?: boolean }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "10px 16px" }}>
      <a className="btn btn-red" href={SUBSTACK_SUBSCRIBE_URL} target="_blank" rel="noopener" style={{ minHeight: 56 }}>
        {cta}
      </a>
      {note ? (
        <span className="small" style={{ color: dark ? "rgba(247,250,244,.75)" : "var(--ink-3)" }}>
          Free. One email a week. Opens Substack in a new tab.
        </span>
      ) : null}
    </div>
  );
}
