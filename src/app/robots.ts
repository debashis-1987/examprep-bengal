import type { MetadataRoute } from "next";

// Falling back to localhost here put "Host: localhost:3000" in the VPS build's robots.txt, which is
// what the public site served. The default is the deployment that actually runs without the env var.
const BASE = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://chakrabortyenterprise.shop").replace(/\/+$/, "");

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/dashboard", "/bookmarks", "/attempts", "/api"],
    },
    sitemap: `${BASE}/sitemap.xml`,
    host: BASE.replace(/^https?:\/\//, ""),
  };
}
