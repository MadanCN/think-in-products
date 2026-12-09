import type { MetadataRoute } from "next";
import { abs } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/login", "/auth/", "/search", "/ingest/"] }],
    sitemap: abs("/sitemap.xml"),
    host: abs("/"),
  };
}
