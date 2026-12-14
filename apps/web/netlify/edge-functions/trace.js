// Same-origin country lookup for /js/ga-consent.js, which reads Cloudflare's
// /cdn-cgi/trace format. Netlify has no /cdn-cgi/trace, so this answers
// loc=<ISO country> from Netlify's geo data. Unknown is XX, which shows the
// consent banner. Same function as the owner's other Netlify sites.
export default async (request, context) => {
  const cc = (context.geo && context.geo.country && context.geo.country.code) || "XX";
  return new Response(`loc=${cc}\n`, {
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
  });
};
export const config = { path: "/cdn-cgi/trace" };
