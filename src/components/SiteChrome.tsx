import Link from "next/link";
import { pieceUrl, type Piece } from "@/lib/types";
import { Logo } from "./Logo";
import { SubstackCTA } from "./SubstackCTA";
import { SUBSTACK_URL, SUBSTACK_SUBSCRIBE_URL } from "@/lib/substack";
import { AccountMenu, MobileAccountLinks } from "./account/AccountMenu";

type NavKey = "article" | "case_study" | "breakdown" | "login" | undefined;

const NAV: { key: NavKey; href: string; label: string }[] = [
  { key: "article", href: "/articles", label: "Articles" },
  { key: "case_study", href: "/case-studies", label: "Case studies" },
  { key: "breakdown", href: "/breakdowns", label: "Breakdowns" },
];

export function SiteHeader({ active }: { active?: NavKey }) {
  return (
    <header className="site-header">
      <div className="wrap site-header-inner">
        <Logo height={30} />
        <nav className="site-nav" aria-label="Main">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className={active === n.key ? "active" : undefined} aria-current={active === n.key ? "page" : undefined}>
              {n.label}
            </Link>
          ))}
          <a href={SUBSTACK_URL} target="_blank" rel="noopener">Newsletter</a>
          <Link href="/search" aria-label="Search" className="nav-icon">
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><circle cx="10.5" cy="10.5" r="6.5" /><path d="M20 20l-4.6-4.6" /></svg>
          </Link>
          <a href={SUBSTACK_SUBSCRIBE_URL} target="_blank" rel="noopener" className="btn btn-dark btn-sm">Subscribe</a>
          <AccountMenu active={active === "login"} />
        </nav>
        <details className="mobile-nav">
          <summary aria-label="Menu">
            <svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
          </summary>
          <div className="mobile-panel">
            {NAV.map((n) => <Link key={n.href} href={n.href}>{n.label}</Link>)}
            <a href={SUBSTACK_URL} target="_blank" rel="noopener">Newsletter</a>
            <Link href="/search">Search</Link>
            <MobileAccountLinks />
            <a href={SUBSTACK_SUBSCRIBE_URL} target="_blank" rel="noopener" className="btn btn-red">Subscribe free</a>
          </div>
        </details>
      </div>
    </header>
  );
}

// The footer itself. Its "Start here" links come from SiteFooter (server) or are left out.
export function SiteFooterView({ picks = [] }: { picks?: Piece[] }) {
  const year = new Date().getFullYear();
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="footer-top">
          <div className="footer-brand">
            <Logo height={34} tone="light" />
            <p>A notebook for learning product management. Make the call first, then see how a PM would think it through.</p>
          </div>
          <div className="footer-sub">
            <p className="hand" style={{ margin: "0 0 10px", fontSize: 22, color: "var(--highlighter)" }}>one email a week, on Substack</p>
            <SubstackCTA cta="Subscribe" dark />
          </div>
        </div>
        <div className="footer-cols">
          <nav aria-label="Read">
            <h2>Read</h2>
            <Link href="/articles">Articles</Link>
            <Link href="/case-studies">Case studies</Link>
            <Link href="/breakdowns">Product breakdowns</Link>
            <a href={SUBSTACK_URL} target="_blank" rel="noopener">Newsletter (Substack)</a>
          </nav>
          {picks.length ? <nav aria-label="Start here">
            <h2>Start here</h2>
            {picks.map((p) => (
              <Link key={p.id} href={pieceUrl(p)}>{p.title}{p.status === "coming_soon" ? " (coming soon)" : ""}</Link>
            ))}
          </nav> : null}
          <nav aria-label="Account">
            <h2>Account</h2>
            <Link href="/plans">Plans</Link>
            <Link href="/account">Your profile</Link>
          </nav>
          <nav aria-label="About">
            <h2>About</h2>
            <Link href="/about">About ThinkInProducts</Link>
            <Link href="/contact">Contact</Link>
            <Link href="/write-for-us">Write for us</Link>
            <Link href="/privacy">Privacy</Link>
            <a href="/rss.xml">RSS feed</a>
            <a href="/sitemap.xml">Sitemap</a>
          </nav>
        </div>
        <div className="footer-bottom">
          <span>© {year} ThinkInProducts</span>
        </div>
      </div>
    </footer>
  );
}
