import type { NextConfig } from "next";

const dev = process.env.NODE_ENV !== "production";
const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const supabaseWs = supabase.replace(/^https:/, "wss:");

// Content Security Policy: which sources the browser may load from.
// Scripts need 'unsafe-inline' because Next.js inlines small boot scripts on static pages.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""} https://challenges.cloudflare.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "worker-src 'self' blob:",
  `connect-src 'self' ${supabase} ${supabaseWs} https://challenges.cloudflare.com${dev ? " ws:" : ""}`.trim(),
  "frame-src 'self' https://challenges.cloudflare.com",
  "frame-ancestors 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  ...(dev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ...(dev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" }]),
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Inline the small CSS files into the page so the first paint doesn't wait for them.
  experimental: { inlineCss: true },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "*.supabase.co" },
      { protocol: "https", hostname: "commons.wikimedia.org" },
      { protocol: "https", hostname: "upload.wikimedia.org" },
    ],
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 2678400,
  },
  // PostHog analytics through this site's own domain (see src/instrumentation-client.ts).
  skipTrailingSlashRedirect: true,
  async rewrites() {
    const host = process.env.POSTHOG_REGION === "eu" ? "eu" : "us";
    return [
      { source: "/ingest/static/:path*", destination: `https://${host}-assets.i.posthog.com/static/:path*` },
      { source: "/ingest/array/:path*", destination: `https://${host}-assets.i.posthog.com/array/:path*` },
      { source: "/ingest/:path*", destination: `https://${host}.i.posthog.com/:path*` },
    ];
  },
  // The newsletter moved to Substack. Old links go there.
  async redirects() {
    const substack = "https://thinkinproducts.substack.com";
    return [
      { source: "/newsletter", destination: substack, permanent: true },
      { source: "/newsletter/:slug*", destination: substack, permanent: true },
      { source: "/subscribe", destination: `${substack}/subscribe`, permanent: true },
      { source: "/welcome", destination: substack, permanent: true },
      { source: "/unsubscribe", destination: substack, permanent: true },
      { source: "/breakdowns/amazon-flywheel", destination: "/breakdowns/zomato-food-delivery", permanent: true },
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Uploaded files are served as plain downloads, never run as pages.
      { source: "/uploads/:path*", headers: [{ key: "Content-Security-Policy", value: "default-src 'none'; img-src 'self'; sandbox" }] },
    ];
  },
};

export default nextConfig;
