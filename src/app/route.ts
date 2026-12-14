import html from "./home-html";

// Homepage. The approved redesign is served as a standalone document so the site
// layout's styles don't touch it. SEO tags, JSON-LD and the GA4 consent banner
// (public/ga4-consent-home.js, built from scripts/ga4-consent-home.entry.ts) are
// in the document itself, since the root layout doesn't wrap a route handler.
export const dynamic = "force-static";

export function GET() {
  return new Response(html, {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
