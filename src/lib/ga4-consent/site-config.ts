// ============================================================
// ga4-consent / site-config — the ONLY file that changes per site.
// Oasis Vein & Vitality (oasisvv.com).
// ============================================================

import type { Ga4SiteConfig } from "./core";

export const GA4_SITE_CONFIG: Ga4SiteConfig = {
  // GA4 account 'Oasis Vein & Vitality', web stream 'Oasis Vein & Vitality
  // website' (https://oasisvv.com, stream 16474943426), created 2026-12-04
  // with Enhanced Measurement off.
  measurementId: "G-TKBXZYD3XQ",
  canonicalOrigin: "https://oasisvv.com",
  // www.oasisvv.com redirects to the apex at the Vercel domain level.
  productionHosts: ["oasisvv.com", "www.oasisvv.com"],
  storageKey: "oasis-analytics-consent",

  // Approved public pages (exact paths). Anything else — including
  // the not-found page for any unknown URL — is excluded.
  allow: [
    "/",
    "/about",
    "/program", // the longevity program overview, names no condition
    "/longevity-medicine-scottsdale", // practice-specialty overview
    "/locations/scottsdale", // address, hours, map embed only
    "/locations/prescott", // address, hours, map embed only
    "/aesthetics", // services hub
    "/aesthetics/exosomes", // cosmetic skin rejuvenation
    "/aesthetics/hand-rejuvenation", // cosmetic
    "/aesthetics/microneedling", // cosmetic RF microneedling
    "/blog", // article index (individual articles are not approved)
    "/accessibility-statement",
    "/privacy-policy",
  ],

  // Always excluded (prefix match; beats the allowlist).
  deny: [
    // Legal pages (privacy policy, terms): not counted
    "/terms-of-use",
    // Forms and payment hand-offs
    "/contact", // embeds the Cognito contact / new-patient form
    "/payment-plans", // embeds the Cherry financing application widget
    // Pages named for a condition, or a medical treatment or test
    "/aesthetics/varicose-veins",
    "/aesthetics/sclerotherapy", // treatment for venous disease
    "/aesthetics/hair-restoration", // treatment for hair loss
    "/preventive-cardiology-scottsdale", // cardiovascular-disease prevention
    "/services", // hormone optimization, peptide therapy, weight management, cardiovascular prevention, epigenetic evaluation
    // Articles about cardiovascular risk testing and treatment
    "/blog/why-your-longevity-doctor-should-be-a-cardiologist",
    "/blog/what-your-coronary-calcium-score-actually-means",
    "/blog/apob-vs-ldl-what-cardiologists-actually-measure",
    // Standalone review drafts (route handlers outside the site layout)
    "/v2",
    "/demo",
    "/blog-review",
  ],

  privacyPath: "/privacy-policy",

  copy: {
    title: "Cookies on this site",
    body:
      "With your OK, we use Google Analytics to count visits to our public pages. It sets a cookie to tell repeat visits apart. Nothing from forms is collected, medical treatment pages are never counted, and nothing loads unless you accept.",
    accept: "Accept",
    decline: "Decline",
    privacyLink: "Privacy policy",
    gpcNotice:
      "Your browser is sending a Global Privacy Control signal, so Google Analytics stays off on this site.",
    disabledHostNotice: "Google Analytics is not used on this version of the site.",
    acceptedNotice:
      "You have allowed Google Analytics to count visits to our public pages. You can turn it off at any time.",
    withdraw: "Turn off analytics",
    close: "Close",
  },

  // Site tokens (src/app/globals.css) and the Outfit sans.
  theme: {
    background: "var(--ow)",
    text: "var(--td)",
    accent: "var(--gd)",
    accentText: "var(--ow)",
    border: "var(--gl)",
    fontFamily: "var(--font-sans), system-ui, sans-serif",
  },
};
