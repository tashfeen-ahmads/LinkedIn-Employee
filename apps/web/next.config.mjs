/*
 * The marketing pages are the same for every visitor and hold no session (the
 * middleware never runs on them), so the CDN may keep them. Without this the
 * audit of 14 Dec 2026 saw the Netlify edge miss on 47 of 50 pages, with
 * first bytes up to 5.8 seconds: a slow or failed fetch is what throttles a
 * young domain's crawl rate. A deploy purges Netlify's cache, so a day at the
 * edge never serves a page older than the last deploy; stale-while-revalidate
 * lets a visitor get the kept copy while a fresh one is fetched behind them.
 *
 * Only the marketing paths. Nothing under /app, /admin, /login and the rest
 * is listed, because those pages are per person.
 */
const MARKETING_PATHS = [
  "/",
  "/how-it-works",
  "/linkedin-automation-limits",
  "/pricing",
  "/security",
  "/about",
  "/privacy",
  "/terms",
  "/free-linkedin-automation-tool",
  "/guides",
  "/guides/:path*",
  "/alternatives",
  "/alternatives/:path*",
  "/tools",
  "/tools/:path*",
  "/for",
  "/for/:path*",
];

const MARKETING_CDN_CACHE = "public, durable, s-maxage=86400, stale-while-revalidate=604800";

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ["@le/shared", "@le/db", "@le/billing"],
  async headers() {
    return MARKETING_PATHS.map((source) => ({
      source,
      headers: [{ key: "Netlify-CDN-Cache-Control", value: MARKETING_CDN_CACHE }],
    }));
  },
};

export default nextConfig;
