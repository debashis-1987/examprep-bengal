import type { MetadataRoute } from "next";

// Falling back to localhost here put "Host: localhost:3000" in the VPS build's robots.txt, which is
// what the public site served. The default is the deployment that actually runs without the env var.
const BASE = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://chakrabortyenterprise.shop").replace(/\/+$/, "");

export default function robots(): MetadataRoute.Robots {
  // The legacy host (chakrabortyenterprise.shop) is a mirror of examprep.in.net: nginx already sends
  // X-Robots-Tag: noindex on every path, and this closes the other half - a crawler that honours
  // robots.txt should not spend a single request here at all.
  if (process.env.SITE_NOINDEX === "1") {
    return { rules: { userAgent: "*", disallow: "/" } };
  }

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
