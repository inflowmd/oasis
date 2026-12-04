// Unit tests for src/lib/ga4-consent/core.ts (the transport-guard
// filter, path allowlist and request classifier).
// Run: node scripts/ga4-consent.test.mjs   (Node 22.18+ strips TS types;
// on older Node add --experimental-strip-types)
//
// Site-specific checks at the bottom read site-config.ts and the
// src/app route tree; set GA4_TEST_SKIP_SITE=1 to skip them when
// running the canonical copy outside a site repo.

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = process.env.GA4_SITE_ROOT || path.resolve(here, "..");
const libDir = process.env.GA4_LIB_DIR || path.join(root, "src/lib/ga4-consent");

const core = await import(path.join(libDir, "core.ts"));
const {
  normalizePath,
  isAllowedPath,
  isEnabledHost,
  parseTestHosts,
  classifyRequest,
  filterCollect,
  createNonceLedger,
  isGoogleCookieName,
  cookieDomainCandidates,
  PV_NONCE_PARAM,
} = core;

let passed = 0;
let failed = 0;
const failures = [];
function test(name, fn) {
  try {
    fn();
    passed++;
  } catch (e) {
    failed++;
    failures.push(`${name}\n    ${e && e.message ? e.message.split("\n").join("\n    ") : e}`);
  }
}

// A neutral config so the filter tests do not depend on any site.
const CFG = {
  measurementId: "G-TEST123",
  canonicalOrigin: "https://example.com",
  productionHosts: ["example.com", "www.example.com"],
  allow: ["/", "/about", "/services", "/services/*", "/blog/**"],
  deny: ["/forms", "/contact"],
};
const EP = "https://region1.google-analytics.com/g/collect";
const base = (extra = {}) =>
  new URLSearchParams({
    v: "2",
    tid: CFG.measurementId,
    gtm: "45je",
    _p: "123",
    cid: "111.222",
    ul: "en-us",
    sr: "390x844",
    sid: "1700000000",
    sct: "1",
    seg: "0",
    ...extra,
  });
const pv = (pathName, nonce, extra = {}) =>
  new URLSearchParams({
    en: "page_view",
    dl: CFG.canonicalOrigin + pathName,
    dt: "Title",
    [`ep.${PV_NONCE_PARAM}`]: nonce,
    ...extra,
  });
const parse = (u) => new URL(u).searchParams;

// ---------- paths ----------
test("normalizePath", () => {
  assert.equal(normalizePath("/"), "/");
  assert.equal(normalizePath("/about/"), "/about");
  assert.equal(normalizePath("/about///"), "/about");
  assert.equal(normalizePath("//about"), "/about");
  assert.equal(normalizePath("/a//b/"), "/a/b");
  assert.equal(normalizePath("/about?x=1"), null);
  assert.equal(normalizePath("/about#x"), null);
  assert.equal(normalizePath("/a/../b"), null);
  assert.equal(normalizePath("about"), null);
  assert.equal(normalizePath(""), null);
  assert.equal(normalizePath("https://x.com/"), null);
});

test("isAllowedPath: allow / deny / patterns", () => {
  for (const p of ["/", "/about", "/about/", "/services", "/services/x", "/services/x/", "/blog/a", "/blog/a/b"]) {
    assert.ok(isAllowedPath(p, CFG), p);
  }
  for (const p of ["/aboutx", "/services/x/y", "/blog", "/forms", "/forms/intake", "/contact", "/contact/", "/nope", "/about?x", "/About"]) {
    assert.ok(!isAllowedPath(p, CFG), p);
  }
  // deny beats allow
  assert.ok(!isAllowedPath("/forms", { allow: ["/forms"], deny: ["/forms"] }));
});

test("hosts", () => {
  assert.ok(isEnabledHost("example.com", CFG));
  assert.ok(isEnabledHost("WWW.example.com", CFG));
  assert.ok(!isEnabledHost("example-git-main.vercel.app", CFG));
  assert.ok(!isEnabledHost("localhost", CFG));
  assert.ok(isEnabledHost("localhost", CFG, parseTestHosts(" localhost , 127.0.0.2")));
  assert.deepEqual(parseTestHosts(undefined), []);
  assert.deepEqual(parseTestHosts(""), []);
});

// ---------- classification ----------
test("classifyRequest", () => {
  const c = (u, kind = "beacon", active = true) => classifyRequest(u, kind, CFG.measurementId, active);
  assert.equal(c("https://region1.google-analytics.com/g/collect?v=2"), "filter");
  assert.equal(c("https://www.google-analytics.com/g/collect?v=2", "fetch"), "filter");
  assert.equal(c("https://region1.analytics.google.com/g/collect?v=2", "xhr"), "filter");
  assert.equal(c("https://www.google-analytics.com/g/collect?v=2", "image"), "filter");
  assert.equal(c("https://region1.google-analytics.com/g/collect?v=2", "beacon", false), "block");
  assert.equal(c("https://www.google-analytics.com/debug/bootstrap"), "block");
  assert.equal(c("https://www.google-analytics.com/analytics.js", "script"), "block");
  assert.equal(c("https://stats.g.doubleclick.net/g/collect?v=2"), "block");
  assert.equal(c("https://td.doubleclick.net/td/ga/rul", "iframe"), "block");
  assert.equal(c("https://www.googleadservices.com/pagead/conversion/1/"), "block");
  assert.equal(c("https://pagead2.googlesyndication.com/x", "script"), "block");
  assert.equal(c("https://www.google.com/ccm/collect?x", "image"), "block");
  assert.equal(c("https://www.google.com/ads/ga-audiences?x", "image"), "block");
  assert.equal(c("https://www.google.co.uk/pagead/1p-user-list/1/", "image"), "block");
  assert.equal(c("https://www.google.com/g/collect?v=2", "fetch"), "block");
  assert.equal(c(`https://www.googletagmanager.com/gtag/js?id=${CFG.measurementId}`, "script"), "pass");
  assert.equal(c(`https://www.googletagmanager.com/gtag/js?id=${CFG.measurementId}`, "script", false), "block");
  assert.equal(c("https://www.googletagmanager.com/gtag/js?id=AW-123", "script"), "block");
  assert.equal(c("https://www.googletagmanager.com/gtag/destination?id=AW-123", "script"), "block");
  assert.equal(c("https://www.googletagmanager.com/static/service_worker/5/sw_iframe.html", "iframe"), "block");
  assert.equal(c("https://www.googletagmanager.com/a?id=G-TEST123", "image"), "block");
  // not ours to judge
  assert.equal(c("https://maps.google.com/maps?q=x&output=embed", "iframe"), "pass");
  assert.equal(c("https://www.google.com/maps?q=x&output=embed", "iframe"), "pass");
  assert.equal(c("https://www.youtube.com/embed/abc", "iframe"), "pass");
  assert.equal(c("https://services.cognitoforms.com/f/x?id=38", "iframe"), "pass");
  assert.equal(c("/_next/static/chunks/app.js", "script", true), "pass");
  assert.equal(c("not a url at all", "fetch"), "pass");
});

// ---------- filterCollect ----------
test("single page_view in URL: kept, referrer/custom params stripped, dl canonical", () => {
  const L = createNonceLedger();
  const n = L.issue("/about");
  const p = base({ ...Object.fromEntries(pv("/about", n)), dr: "https://www.google.com/search?q=rash", uid: "patient-9", "up.plan": "x", "ep.form_name": "intake", em: "tv.1~em.abc", ecid: "e1", foo: "bar" });
  const r = filterCollect(`${EP}?${p}`, null, CFG, L);
  assert.equal(r.urls.length, 1);
  const out = parse(r.urls[0]);
  assert.equal(out.get("en"), "page_view");
  assert.equal(out.get("dl"), "https://example.com/about");
  assert.equal(out.get("tid"), CFG.measurementId);
  assert.equal(out.get("cid"), "111.222");
  for (const k of ["dr", "uid", "up.plan", "ep.form_name", `ep.${PV_NONCE_PARAM}`, "em", "ecid", "foo"]) {
    assert.ok(!out.has(k), `param ${k} should be stripped`);
  }
  assert.ok(r.urls[0].startsWith(EP + "?"));
});

test("batched body: only our page_view survives (EM events dropped)", () => {
  const L = createNonceLedger();
  const n = L.issue("/services");
  const lines = [
    pv("/services", n),
    new URLSearchParams({ en: "scroll", "epn.percent_scrolled": "90", dl: CFG.canonicalOrigin + "/services" }),
    new URLSearchParams({ en: "click", "ep.link_url": "https://portal.example.org/login", "ep.outbound": "true" }),
    new URLSearchParams({ en: "form_start", "ep.form_id": "intake" }),
    new URLSearchParams({ en: "form_submit", "ep.form_id": "intake" }),
    new URLSearchParams({ en: "view_search_results", "ep.search_term": "eczema" }),
    new URLSearchParams({ en: "file_download", "ep.file_name": "/forms/intake.pdf" }),
    new URLSearchParams({ en: "video_start", "ep.video_title": "x" }),
    new URLSearchParams({ en: "video_progress", "epn.video_percent": "50" }),
    new URLSearchParams({ en: "video_complete" }),
    new URLSearchParams({ en: "user_engagement", _et: "5000" }),
    new URLSearchParams({ en: "page_view", dl: CFG.canonicalOrigin + "/services" }), // EM history page_view, no nonce
  ].map(String);
  const r = filterCollect(`${EP}?${base()}`, lines.join("\r\n"), CFG, L);
  assert.equal(r.urls.length, 1);
  assert.equal(r.dropped, lines.length - 1);
  const out = parse(r.urls[0]);
  assert.equal(out.get("en"), "page_view");
  assert.equal(out.get("dl"), "https://example.com/services");
});

test("batch of only EM events → nothing sent", () => {
  const L = createNonceLedger();
  const body = ["en=scroll&epn.percent_scrolled=90", "en=user_engagement&_et=12", "en=form_start"].join("\n");
  const r = filterCollect(`${EP}?${base({ dl: "https://example.com/about" })}`, body, CFG, L);
  assert.equal(r.urls.length, 0);
  assert.equal(r.dropped, 3);
});

test("page_view on excluded / unknown paths dropped (even with a nonce)", () => {
  const L = createNonceLedger();
  for (const p of ["/forms/intake", "/contact", "/nope", "/services/a/b", "/blog"]) {
    const n = L.issue(p);
    const r = filterCollect(`${EP}?${base(Object.fromEntries(pv(p, n)))}`, null, CFG, L);
    assert.equal(r.urls.length, 0, p);
  }
});

test("page_view with query or hash in dl dropped", () => {
  const L = createNonceLedger();
  const n1 = L.issue("/about");
  assert.equal(filterCollect(`${EP}?${base({ ...Object.fromEntries(pv("/about", n1)), dl: "https://example.com/about?email=a@b.c" })}`, null, CFG, L).urls.length, 0);
  assert.equal(filterCollect(`${EP}?${base({ ...Object.fromEntries(pv("/about", n1)), dl: "https://example.com/about#dob" })}`, null, CFG, L).urls.length, 0);
  assert.equal(filterCollect(`${EP}?${base({ ...Object.fromEntries(pv("/about", n1)), dl: "https://example.com/about?" })}`, null, CFG, L).urls.length, 0);
});

test("page_view on another origin dropped (www, preview, localhost, http)", () => {
  const L = createNonceLedger();
  for (const dl of ["https://www.example.com/about", "https://x.vercel.app/about", "http://localhost:3000/about", "http://example.com/about", "https://example.com.evil.io/about", "https://user@example.com/about"]) {
    const n = L.issue("/about");
    const r = filterCollect(`${EP}?${base({ ...Object.fromEntries(pv("/about", n)), dl })}`, null, CFG, L);
    assert.equal(r.urls.length, 0, dl);
  }
});

test("non-normalized dl (trailing slash / double slash) dropped", () => {
  const L = createNonceLedger();
  const n = L.issue("/about");
  assert.equal(filterCollect(`${EP}?${base(Object.fromEntries(pv("/about/", n)))}`, null, CFG, L).urls.length, 0);
  assert.equal(filterCollect(`${EP}?${base(Object.fromEntries(pv("//about", n)))}`, null, CFG, L).urls.length, 0);
});

test("duplicate page_view for the same navigation dropped", () => {
  const L = createNonceLedger();
  const n = L.issue("/about");
  const url = `${EP}?${base(Object.fromEntries(pv("/about", n)))}`;
  assert.equal(filterCollect(url, null, CFG, L).urls.length, 1);
  assert.equal(filterCollect(url, null, CFG, L).urls.length, 0);
  // two copies in one batch
  const n2 = L.issue("/about");
  const line = pv("/about", n2).toString();
  assert.equal(filterCollect(`${EP}?${base()}`, `${line}\n${line}`, CFG, L).urls.length, 1);
});

test("nonce issued for one path cannot be used for another", () => {
  const L = createNonceLedger();
  const n = L.issue("/about");
  assert.equal(filterCollect(`${EP}?${base(Object.fromEntries(pv("/services", n)))}`, null, CFG, L).urls.length, 0);
  // still usable for its own path
  assert.equal(filterCollect(`${EP}?${base(Object.fromEntries(pv("/about", n)))}`, null, CFG, L).urls.length, 1);
});

test("forged / missing nonce dropped; wrong tid dropped", () => {
  const L = createNonceLedger();
  assert.equal(filterCollect(`${EP}?${base(Object.fromEntries(pv("/about", "forged")))}`, null, CFG, L).urls.length, 0);
  const n = L.issue("/about");
  assert.equal(filterCollect(`${EP}?${base({ ...Object.fromEntries(pv("/about", n)), tid: "G-OTHER" })}`, null, CFG, L).urls.length, 0);
});

test("one navigation each: A, B, back to A → three page_views", () => {
  const L = createNonceLedger();
  let sent = 0;
  for (const p of ["/about", "/services", "/about"]) {
    const n = L.issue(p);
    sent += filterCollect(`${EP}?${base(Object.fromEntries(pv(p, n)))}`, null, CFG, L).urls.length;
  }
  assert.equal(sent, 3);
});

test("restore after a failed transport lets the retry through exactly once", () => {
  const L = createNonceLedger();
  const n = L.issue("/about");
  const url = `${EP}?${base(Object.fromEntries(pv("/about", n)))}`;
  const r1 = filterCollect(url, null, CFG, L);
  assert.equal(r1.urls.length, 1);
  L.restore(r1.consumed);
  assert.equal(filterCollect(url, null, CFG, L).urls.length, 1);
  assert.equal(filterCollect(url, null, CFG, L).urls.length, 0);
});

test("shared URL dl of an excluded page never leaks into the rebuilt hit", () => {
  const L = createNonceLedger();
  const n = L.issue("/about");
  const shared = base({ dl: "https://example.com/forms/intake", dr: "https://example.com/forms/intake", dt: "Patient Intake" });
  const body = [pv("/about", n).toString(), "en=form_submit&ep.form_id=intake"].join("\n");
  const r = filterCollect(`${EP}?${shared}`, body, CFG, L);
  assert.equal(r.urls.length, 1);
  assert.ok(!r.urls[0].includes("forms"), r.urls[0]);
  assert.ok(!r.urls[0].includes("Intake"), r.urls[0]);
  assert.equal(parse(r.urls[0]).get("dl"), "https://example.com/about");
});

test("malformed collect URL → nothing sent", () => {
  const L = createNonceLedger();
  assert.equal(filterCollect("::::", null, CFG, L).urls.length, 0);
});

// ---------- cookies ----------
test("cookie helpers", () => {
  for (const n of ["_ga", "_ga_EQ6S7FQEJQ", "_gid", "_gat", "_gat_UA1", "_gcl_au", "_gcl_aw", "FPID"]) assert.ok(isGoogleCookieName(n), n);
  for (const n of ["dsa-a11y-prefs", "session", "_gaz", "ga", "__Host-next"]) assert.ok(!isGoogleCookieName(n), n);
  const d = cookieDomainCandidates("www.dermandskincare.com");
  for (const x of ["", "www.dermandskincare.com", ".www.dermandskincare.com", "dermandskincare.com", ".dermandskincare.com"]) assert.ok(d.includes(x), x);
  assert.ok(!d.includes("com") && !d.includes(".com"));
  assert.deepEqual(cookieDomainCandidates("localhost"), ["", "localhost"]);
});

// ---------- site-specific ----------
if (!process.env.GA4_TEST_SKIP_SITE) {
  const { GA4_SITE_CONFIG: S } = await import(path.join(libDir, "site-config.ts"));
  const appDir = path.join(root, "src/app");

  // Enumerate routes from src/app (page.tsx files; route groups and
  // dynamic segments noted).
  const routes = [];
  (function walk(dir, segs) {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      if (ent.isDirectory()) {
        if (ent.name.startsWith("_") || ent.name.startsWith("@")) continue;
        const seg = /^\(.*\)$/.test(ent.name) ? null : ent.name;
        walk(path.join(dir, ent.name), seg ? [...segs, seg] : segs);
      } else if (/^page\.(tsx|ts|jsx|js|mdx)$/.test(ent.name)) {
        routes.push("/" + segs.join("/"));
      }
    }
  })(appDir, []);
  routes.sort();

  test("site: config basics", () => {
    assert.match(S.measurementId, /^G-[A-Z0-9]+$/);
    assert.ok(/^https:\/\/[^/]+$/.test(S.canonicalOrigin));
    assert.ok(S.productionHosts.includes(new URL(S.canonicalOrigin).hostname));
    assert.ok(!S.productionHosts.some((h) => h.endsWith("vercel.app") || h === "localhost"));
  });

  test("site: every route is either approved or excluded on purpose", () => {
    const unknown = [];
    for (const r of routes) {
      if (r.includes("[")) continue; // dynamic, checked below
      if (!isAllowedPath(r, S) && !S.deny.some((d) => r === d || r.startsWith(d + "/"))) unknown.push(r);
    }
    assert.deepEqual(unknown, [], "routes neither allowed nor denied");
  });

  test("site: not-found and unknown slugs excluded", () => {
    assert.ok(!isAllowedPath("/this-page-does-not-exist", S));
    assert.ok(!isAllowedPath("/physicians/not-a-real-doctor", S));
  });

  const physiciansFile = path.join(root, "src/lib/physicians.ts");
  if (fs.existsSync(physiciansFile)) {
    test("site: physician slugs in config match src/lib/physicians.ts", () => {
      const src = fs.readFileSync(physiciansFile, "utf8");
      const slugs = [...src.matchAll(/^\s*slug:\s*"([^"]+)"/gm)].map((m) => m[1]).sort();
      const configured = S.allow.filter((p) => p.startsWith("/physicians/")).map((p) => p.slice(12)).sort();
      assert.deepEqual(configured, slugs);
    });
  }

  console.log("\nRoute inventory (src/app):");
  for (const r of routes) {
    const status = r.includes("[") ? "dynamic (exact slugs allowlisted)" : isAllowedPath(r, S) ? "APPROVED" : "excluded";
    console.log(`  ${status.padEnd(34)} ${r}`);
  }
}

console.log(`\nga4-consent unit tests: ${passed} passed, ${failed} failed`);
if (failed) {
  for (const f of failures) console.log("  FAIL " + f);
  process.exit(1);
}
