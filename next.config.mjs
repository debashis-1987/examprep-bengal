/** @type {import('next').NextConfig} */
const nextConfig = {
  // No next/image anywhere in the app, so the optimizer has nothing to serve: turning it off removes
  // the endpoint's parsing path (several 2026 advisories are RCE/DoS inside it) and the per-image
  // transformation quota along with it.
  images: { unoptimized: true },

  experimental: {
    serverActions: {
      bodySizeLimit: "2mb",
    },
  },

  /**
   * Security headers live here as well as in nginx.
   *
   * nginx adds them on the VPS, but the Vercel deployment has no nginx in front of it, so the same
   * set is declared once for the framework to emit on every response. Deliberately no CSP: Next
   * injects inline bootstrap scripts and a wrong policy breaks the app silently.
   */
  async headers() {
    return [
      // Crawlers fetch these two first and give up on slow answers; the routes stay dynamic (a
      // build-time prerender would bake an empty catalogue in CI), so the edge cache does the work.
      {
        source: "/sitemap.xml",
        headers: [{ key: "Cache-Control", value: "public, s-maxage=600, stale-while-revalidate=86400" }],
      },
      {
        source: "/robots.txt",
        headers: [{ key: "Cache-Control", value: "public, s-maxage=600, stale-while-revalidate=86400" }],
      },
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), payment=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
