// ============================================================
// ga4-consent browser test harness (headless Chromium).
//
// Runs against a production build served locally (`next start`)
// with the site's real production hostnames mapped to it via
// --host-resolver-rules, so the exact production bundle and host
// gate are exercised. EVERY other hostname resolves to nothing,
// and every Google request is answered locally — no request can
// reach Google. gtag.js is replaced by an adversarial stub that
// behaves like gtag with Enhanced Measurement fully on (history
// page_views, scroll, clicks, forms, search, video, downloads,
// user_engagement, linker decoration, Ads pings) so the
// transport guard is what decides what goes out.
//
// Usage (deps are NOT in the site's package.json on purpose):
//   npm i --prefix <tmp> playwright-core@1.49.1 @sparticuz/chromium@131.0.1
//   NODE_PATH=<tmp>/node_modules GA4_TEST_CONFIG=./ga4-test.config.json \
//     node scripts/ga4-consent.browser-test.mjs
// Config (JSON file or env GA4_TEST_CONFIG_JSON): see DEFAULTS.
// ============================================================

import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(path.join(process.env.NODE_PATH || process.cwd(), "noop.js"));
const { chromium } = require("playwright-core");

const DEFAULTS = {
  port: 3100, // where `next start` listens
  measurementId: "G-EQ6S7FQEJQ",
  canonicalOrigin: "https://dermandskincare.com",
  productionHosts: ["www.dermandskincare.com", "dermandskincare.com"],
  otherHosts: ["dermandskincare-git-main.vercel.app", "localhost"],
  storageKey: "dsca-analytics-consent",
  startPath: "/",
  // Approved pages reached by clicking links (selector scope below).
  navPaths: ["/about", "/medical", "/physicians", "/testimonials", "/whats-new"],
  // Excluded page reached by clicking a link.
  excludedNavPath: "/your-visit/office-policies-forms",
  // Excluded page loaded directly as the first page.
  excludedDirectPath: "/your-visit/patient-intake-form",
  // Approved page loaded with a query + hash in the address bar.
  queryTestPath: "/medical",
  linkScope: "footer",
  externalLinkSelector: 'footer a[href^="http"]',
  chromiumPath: process.env.CHROMIUM_PATH || "",
  settleMs: 900,
};

const cfgFile = process.env.GA4_TEST_CONFIG;
const C = {
  ...DEFAULTS,
  ...(cfgFile ? JSON.parse(fs.readFileSync(cfgFile, "utf8")) : {}),
  ...(process.env.GA4_TEST_CONFIG_JSON ? JSON.parse(process.env.GA4_TEST_CONFIG_JSON) : {}),
};

// ---------- classification of recorded requests ----------
const ANALYTICS_HOST = /(^|\.)(googletagmanager\.com|google-analytics\.com|analytics\.google\.com|doubleclick\.net|googleadservices\.com|googlesyndication\.com|googletagservices\.com)$/i;
const GOOGLE_TLD = /(^|\.)google\.[a-z]{2,3}(\.[a-z]{2})?$/i;
function isAnalytics(u) {
  if (ANALYTICS_HOST.test(u.hostname)) return true;
  if (GOOGLE_TLD.test(u.hostname) && /^\/(ads|pagead|ccm|g|measurement|rmkt|gmp)(\/|$)/.test(u.pathname)) return true;
  return false;
}
function isCollect(u) {
  return /(^|\.)(google-analytics\.com|analytics\.google\.com)$/i.test(u.hostname) && /\/g\/collect$/.test(u.pathname);
}
function eventsOf(entry) {
  const u = new URL(entry.url);
  const shared = u.searchParams;
  const lines = (entry.body || "").split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  if (!lines.length) return [new URLSearchParams(shared)];
  return lines.map((l) => {
    const m = new URLSearchParams(shared);
    new URLSearchParams(l).forEach((v, k) => m.set(k, v));
    return m;
  });
}

// ---------- gtag.js stub (adversarial, EM fully on) ----------
const STUB = String.raw`(function(){
  var cs = document.currentScript; var ID = cs ? new URL(cs.src).searchParams.get('id') : 'G-UNKNOWN';
  var dl = window.dataLayer = window.dataLayer || [];
  var consent = {}; var cid = null; var sid = String(Math.floor(Date.now()/1000)); var seq = 0;
  var EPS = ['https://region1.google-analytics.com/g/collect','https://www.google-analytics.com/g/collect','https://region1.analytics.google.com/g/collect'];
  window.__stub = { loads: (window.__stub && window.__stub.loads || 0) + 1, sent: [] };
  function shared(extra){ var p = new URLSearchParams({v:'2',tid:ID,gtm:'45stub',_p:String(Math.random()).slice(2,10),cid:cid||'0.0',ul:(navigator.language||'en').toLowerCase(),sr:screen.width+'x'+screen.height,sid:sid,sct:'1',seg:'1',_s:String(++seq),dl:location.href,dt:document.title,dr:document.referrer||location.href,uid:'should-be-stripped'}); for (var k in (extra||{})) p.set(k, extra[k]); return p; }
  function ensureCookies(){
    if (consent.analytics_storage !== 'granted') return;
    if (cid) return;
    var m = document.cookie.match(/(?:^|; )_ga=GA1\.\d\.([^;]+)/);
    cid = m ? m[1] : (Math.floor(Math.random()*1e9)+'.'+Math.floor(Date.now()/1000));
    var h = location.hostname, dom = '';
    if (/\./.test(h) && !/^[\d.]+$/.test(h)) dom = '; domain=.' + h.split('.').slice(-2).join('.');
    document.cookie = '_ga=GA1.1.'+cid+'; path=/; max-age=63072000'+dom;
    document.cookie = '_ga_'+ID.replace(/^G-/,'')+'=GS1.1.'+sid+'.1.0.'+sid+'.0.0.0; path=/; max-age=63072000'+dom;
  }
  function ev(en, params){ var p = new URLSearchParams({en:en}); for (var k in (params||{})) { var v = params[k]; if (k==='page_location') p.set('dl', v); else if (k==='page_title') p.set('dt', v); else if (k==='page_referrer') p.set('dr', v); else if (k==='send_to') {} else p.set((typeof v==='number'?'epn.':'ep.')+k, String(v)); } return p; }
  function beacon(url, body){ try { navigator.sendBeacon(url, body); } catch(e){} }
  function burst(tag){
    // Enhanced Measurement + Ads, fired through every transport.
    var lines = [
      ev('scroll',{percent_scrolled:90}), ev('click',{link_url:'https://patientgateway.example.org/mychart', outbound:'true'}),
      ev('form_start',{form_id:'intake', form_destination:'https://services.cognitoforms.com/f/x'}), ev('form_submit',{form_id:'intake'}),
      ev('view_search_results',{search_term:'rash'}), ev('file_download',{file_name:'/forms/intake.pdf'}),
      ev('video_start',{video_title:'x'}), ev('video_progress',{video_percent:50}), ev('video_complete',{}),
      ev('user_engagement',{engagement_time_msec:1234}), ev('page_view',{page_location:location.href})
    ].map(String).join('\r\n');
    beacon(EPS[0]+'?'+shared(), lines);
    try { fetch(EPS[1]+'?'+shared({en:'page_view', _ee:'1'}), {method:'POST', keepalive:true, mode:'no-cors', credentials:'include'}).catch(function(){}); } catch(e){}
    try { var x = new XMLHttpRequest(); x.open('POST', EPS[2]+'?'+shared()); x.send(String(ev('form_start',{form_id:'x'}))); } catch(e){}
    try { new Image().src = EPS[1]+'?'+shared({en:'click', 'ep.link_url':'https://portal.example.org'}); } catch(e){}
    try { var im = document.createElement('img'); im.setAttribute('src', 'https://stats.g.doubleclick.net/g/collect?v=2&tid='+ID); } catch(e){}
    try { new Image().src = 'https://googleads.g.doubleclick.net/pagead/viewthroughconversion/123/?x=1'; } catch(e){}
    try { fetch('https://www.google.com/ccm/collect?en=page_view&dl='+encodeURIComponent(location.href), {mode:'no-cors'}).catch(function(){}); } catch(e){}
    try { beacon('https://www.googleadservices.com/pagead/conversion/123/?x=1'); } catch(e){}
    try { var s = document.createElement('script'); s.src = 'https://www.googletagmanager.com/gtag/js?id=AW-123456'; document.head.appendChild(s); } catch(e){}
    try { var f = document.createElement('iframe'); f.style.display='none'; f.src = 'https://www.googletagmanager.com/static/service_worker/5/sw_iframe.html?origin='+encodeURIComponent(location.origin); document.body.appendChild(f); } catch(e){}
    try { var s2 = document.createElement('script'); s2.setAttribute('src','https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js'); document.head.appendChild(s2); } catch(e){}
  }
  function handle(a){
    var cmd = a[0];
    if (cmd === 'consent') { for (var k in a[2]) consent[k] = a[2][k]; if (consent.analytics_storage === 'granted') ensureCookies(); return; }
    if (cmd === 'config') { ensureCookies(); // pretend admin forces an automatic page_view anyway
      beacon(EPS[0]+'?'+shared(), String(ev('page_view',{page_location:location.href}))); burst('config'); return; }
    if (cmd === 'event') { ensureCookies(); var name = a[1], params = a[2] || {};
      if (name === 'page_view') {
        // Real-gtag-like: dl/dt/dr in the shared URL, event line in body, batched with a scroll.
        var sh = shared({dl: params.page_location || location.href, dt: params.page_title || document.title, dr: location.href});
        var line = ev('page_view', params); line.delete('dl'); line.delete('dt'); line.delete('dr');
        beacon(EPS[0]+'?'+sh, [String(line), String(ev('scroll',{percent_scrolled:90}))].join('\r\n'));
        // ...and a duplicate copy of the same hit via fetch (retry-like).
        try { fetch(EPS[1]+'?'+sh+'&'+line, {method:'POST', keepalive:true, mode:'no-cors'}).catch(function(){}); } catch(e){}
      } else { beacon(EPS[0]+'?'+shared(), String(ev(name, params))); }
      return; }
  }
  // Drain queue, then intercept future pushes.
  for (var i = 0; i < dl.length; i++) try { handle(dl[i]); } catch(e){}
  var origPush = dl.push.bind(dl);
  dl.push = function(){ for (var j = 0; j < arguments.length; j++) try { handle(arguments[j]); } catch(e){} return origPush.apply(null, arguments); };
  // EM: history-based page_view on every history change.
  ['pushState','replaceState'].forEach(function(m){ var o = history[m]; history[m] = function(){ var r = o.apply(this, arguments); setTimeout(function(){ if (consent.analytics_storage==='granted') { try { fetch(EPS[1]+'?'+shared({en:'page_view'}), {method:'POST', keepalive:true, mode:'no-cors'}).catch(function(){}); } catch(e){} } }, 5); return r; }; });
  addEventListener('popstate', function(){ beacon(EPS[0]+'?'+shared({en:'page_view'})); });
  // EM: scroll, outbound clicks (+ linker decoration), forms, engagement.
  addEventListener('scroll', function(){ beacon(EPS[0]+'?'+shared({en:'scroll','epn.percent_scrolled':'90'})); }, {passive:true});
  document.addEventListener('mousedown', function(e){ var a = e.target && e.target.closest && e.target.closest('a[href]'); if (!a) return; try { var u = new URL(a.href); if (u.host !== location.host) { u.searchParams.set('_gl', '1*stub*_ga*'+(cid||'x')); a.setAttribute('href', u.href); beacon(EPS[0]+'?'+shared({en:'click','ep.link_url':u.href,'ep.outbound':'true'})); } } catch(err){} }, true);
  document.addEventListener('focusin', function(e){ var t = e.target; if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) beacon(EPS[0]+'?'+shared({en:'form_start'})); }, true);
  document.addEventListener('submit', function(){ beacon(EPS[0]+'?'+shared({en:'form_submit'})); }, true);
  addEventListener('pagehide', function(){ beacon(EPS[0]+'?'+shared({en:'user_engagement', _et:'999'})); });
  document.addEventListener('visibilitychange', function(){ beacon(EPS[0]+'?'+shared({en:'user_engagement', _et:'500'})); });
})();`;

// ---------- harness ----------
const results = [];
let currentPhase = "init";
function check(name, ok, detail = "") {
  results.push({ name, ok: !!ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`);
}

const mappedHosts = [...C.productionHosts, ...C.otherHosts.filter((h) => h !== "localhost")];
const resolverRules = [
  ...mappedHosts.map((h) => `MAP ${h} 127.0.0.1:${C.port}`),
  "MAP * ~NOTFOUND",
  "EXCLUDE localhost",
  "EXCLUDE 127.0.0.1",
].join(", ");

async function exePath() {
  if (C.chromiumPath) return C.chromiumPath;
  try {
    const sp = require("@sparticuz/chromium");
    return await (sp.default || sp).executablePath();
  } catch {
    return undefined; // playwright's own download, if installed
  }
}

const browser = await chromium.launch({
  executablePath: await exePath(),
  headless: true,
  args: [`--host-resolver-rules=${resolverRules}`, "--no-proxy-server", "--no-sandbox", "--disable-dev-shm-usage"],
});

function originFor(host) {
  return host === "localhost" ? `http://localhost:${C.port}` : `http://${host}`;
}
const PROD = originFor(C.productionHosts[0]);

async function newCtx(viewport, opts = {}) {
  const context = await browser.newContext({
    viewport: viewport.size,
    isMobile: viewport.mobile,
    hasTouch: viewport.mobile,
    deviceScaleFactor: viewport.mobile ? 3 : 1,
    serviceWorkers: "block",
  });
  const log = { analytics: [], external: [], all: [] };
  if (opts.gpc) {
    await context.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, "globalPrivacyControl", { get: () => true, configurable: true });
    });
  }
  const local = new Set([...mappedHosts, "localhost", "127.0.0.1"]);
  // Record every request the browser makes (pings/beacons included).
  context.on("request", (req) => {
    let u;
    try {
      u = new URL(req.url());
    } catch {
      return;
    }
    if (u.protocol === "data:" || u.protocol === "blob:") return;
    const entry = { phase: currentPhase, url: req.url(), method: req.method(), type: req.resourceType(), body: req.postData() || "" };
    log.all.push(entry);
    if (local.has(u.hostname)) return;
    if (isAnalytics(u)) log.analytics.push(entry);
    else log.external.push(entry);
  });
  // Answer everything non-local here; nothing leaves the machine.
  await context.route("**/*", async (route) => {
    const req = route.request();
    let u;
    try {
      u = new URL(req.url());
    } catch {
      return route.abort();
    }
    if (local.has(u.hostname)) return route.continue();
    if (/(^|\.)googletagmanager\.com$/.test(u.hostname) && u.pathname === "/gtag/js") {
      return route.fulfill({ status: 200, contentType: "application/javascript", body: STUB });
    }
    const t = req.resourceType();
    if (t === "document") return route.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><title>stub</title>" });
    if (t === "script") return route.fulfill({ status: 200, contentType: "application/javascript", body: "" });
    if (t === "stylesheet") return route.fulfill({ status: 200, contentType: "text/css", body: "" });
    return route.fulfill({ status: 204, body: "" });
  });
  return { context, log };
}

const settle = (page, ms = C.settleMs) => page.waitForTimeout(ms);

function analyticsIn(log, phases) {
  return log.analytics.filter((e) => !phases || phases.includes(e.phase));
}
function pageViews(log, phases) {
  const out = [];
  for (const e of analyticsIn(log, phases)) {
    const u = new URL(e.url);
    if (!isCollect(u)) continue;
    for (const ev of eventsOf(e)) if (ev.get("en") === "page_view") out.push({ ev, entry: e });
  }
  return out;
}
function nonPageViewAnalytics(log, phases) {
  // Anything other than (a) our gtag.js load or (b) a clean page_view hit.
  const bad = [];
  for (const e of analyticsIn(log, phases)) {
    const u = new URL(e.url);
    if (/googletagmanager\.com$/.test(u.hostname) && u.pathname === "/gtag/js" && u.searchParams.get("id") === C.measurementId) continue;
    if (isCollect(u)) {
      const evs = eventsOf(e);
      if (evs.every((ev) => ev.get("en") === "page_view")) continue;
    }
    bad.push(e.url.slice(0, 140));
  }
  return bad;
}
async function gaCookies(context) {
  return (await context.cookies()).filter((c) => /^(_ga|_ga_.*|_gid|_gat.*|_gcl_.*)$/.test(c.name));
}
async function clickLink(page, href) {
  const loc = page.locator(`${C.linkScope} a[href="${href}"]`).first();
  await loc.scrollIntoViewIfNeeded();
  await Promise.all([page.waitForURL((u) => new URL(u).pathname === href, { timeout: 15000 }), loc.click()]);
}
// Sites with trailingSlash: true link to "/about/"; the runtime
// normalizes the path, so the hit's dl is ".../about".
const normPath = (p) => (p.length > 1 ? p.replace(/\/+$/, "") : p);
function cleanHit(ev, expectPath) {
  const problems = [];
  const dl = ev.get("dl");
  if (dl !== C.canonicalOrigin + normPath(expectPath)) problems.push(`dl=${dl}`);
  if (ev.has("dr")) problems.push(`dr=${ev.get("dr")}`);
  for (const k of ev.keys()) if (/^(ep|epn|up)\.|^uid$|^em$/.test(k)) problems.push(`param ${k}`);
  if (ev.get("tid") !== C.measurementId) problems.push(`tid=${ev.get("tid")}`);
  return problems;
}

// Harness self-check: with NO guard (a non-production host, stub
// injected by hand), the same stub must be seen leaking through every
// transport. Proves the recorder catches beacons, fetch, XHR, images,
// scripts and iframes — so the zero counts below mean something.
async function selfCheck() {
  const { context, log } = await newCtx({ size: { width: 1280, height: 800 }, mobile: false });
  const page = await context.newPage();
  currentPhase = "selfcheck";
  await page.goto(`http://localhost:${C.port}${C.startPath}`, { waitUntil: "networkidle" });
  await page.evaluate(() => {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(["consent", "default", { analytics_storage: "granted" }]);
    window.dataLayer.push(["config", "G-CONTROL"]);
    const s = document.createElement("script");
    s.src = "https://www.googletagmanager.com/gtag/js?id=G-CONTROL";
    document.head.appendChild(s);
  });
  await page.mouse.wheel(0, 1500);
  await settle(page, 1500);
  const types = new Set(log.analytics.map((e) => e.type));
  const hosts = new Set(log.analytics.map((e) => new URL(e.url).hostname));
  const nonPv = log.analytics.filter((e) => isCollect(new URL(e.url)) && eventsOf(e).some((ev) => ev.get("en") !== "page_view"));
  check(
    "[self-check] unguarded stub IS seen leaking (recorder works)",
    log.analytics.length >= 8 && nonPv.length >= 2 && [...hosts].some((h) => /doubleclick|googleadservices/.test(h)),
    `${log.analytics.length} requests; types=${[...types].join(",")}; hosts=${[...hosts].join(",")}`,
  );
  await context.close();
}
await selfCheck();

const VIEWPORTS = [
  { name: "desktop", size: { width: 1366, height: 900 }, mobile: false },
  { name: "mobile390", size: { width: 390, height: 844 }, mobile: true },
];

for (const vp of VIEWPORTS) {
  const V = `[${vp.name}]`;

  // 1. No choice → nothing.
  {
    const { context, log } = await newCtx(vp);
    const page = await context.newPage();
    currentPhase = "nochoice";
    await page.goto(PROD + C.startPath, { waitUntil: "networkidle" });
    const banner = page.locator(".ga4c-banner");
    await banner.waitFor({ state: "visible", timeout: 10000 }).catch(() => {});
    check(`${V} no choice: banner visible`, await banner.isVisible());
    // Banner geometry: inside viewport, clear of the a11y tab, no layout shift.
    const geo = await page.evaluate(() => {
      const b = document.querySelector(".ga4c-banner")?.getBoundingClientRect();
      const fab = document.querySelector(".a11y-toolbar button")?.getBoundingClientRect();
      const main = () => {
        const m = (document.querySelector("main") || document.body).getBoundingClientRect();
        const h = document.querySelector("header")?.getBoundingClientRect();
        return JSON.stringify([m.top, m.left, m.width, m.height, h?.top, h?.height, document.documentElement.scrollHeight]);
      };
      const before = main();
      const el = document.querySelector(".ga4c-banner");
      const prev = el.style.display;
      el.style.display = "none";
      const without = main();
      el.style.display = prev;
      const hit = (r) => !(b.right <= r.left || b.left >= r.right || b.bottom <= r.top || b.top >= r.bottom);
      // No accessibility tab on this site → nothing to overlap.
      const overlap = b && fab ? hit(fab) : b ? false : null;
      // Any other visible fixed/sticky widget (call bar, chat, a11y) the banner covers.
      const others = [];
      if (b) {
        for (const n of document.querySelectorAll("body *")) {
          if (n === el || el.contains(n) || n.contains(el)) continue;
          const cs = getComputedStyle(n);
          if (cs.position !== "fixed" && cs.position !== "sticky") continue;
          if (cs.display === "none" || cs.visibility === "hidden" || cs.opacity === "0") continue;
          const r = n.getBoundingClientRect();
          if (r.width < 2 || r.height < 2 || r.bottom <= 0 || r.top >= innerHeight) continue;
          if (hit(r)) others.push(`${n.tagName.toLowerCase()}.${String(n.className).slice(0, 40)} ${Math.round(r.top)}-${Math.round(r.bottom)}`);
        }
      }
      return { b: b && { top: b.top, left: b.left, right: b.right, bottom: b.bottom }, vw: innerWidth, vh: innerHeight, sameLayout: before === without, overlap, others, position: getComputedStyle(el).position };
    });
    check(`${V} banner is a fixed overlay (no layout shift of page content)`, geo.position === "fixed" && geo.sameLayout, JSON.stringify({ position: geo.position, sameLayout: geo.sameLayout }));
    check(`${V} banner fully inside viewport`, geo.b && geo.b.left >= 0 && geo.b.top >= 0 && geo.b.right <= geo.vw && geo.b.bottom <= geo.vh, JSON.stringify(geo.b) + ` vw=${geo.vw} vh=${geo.vh}`);
    check(`${V} banner does not overlap accessibility tab`, geo.overlap === false);
    check(`${V} banner does not overlap other fixed/sticky widgets`, geo.others && geo.others.length === 0, (geo.others || []).join(" | "));
    const cls = await page.evaluate(
      () =>
        new Promise((res) => {
          let banner = 0;
          let total = 0;
          new PerformanceObserver((l) => {
            for (const e of l.getEntries()) {
              total += e.value;
              if ((e.sources || []).some((s) => s.node && s.node.closest && s.node.closest(".ga4c-banner"))) banner += e.value;
            }
          }).observe({ type: "layout-shift", buffered: true });
          setTimeout(() => res({ banner, total }), 300);
        }),
    );
    check(`${V} no layout-shift entries attributed to the banner`, cls.banner === 0, `page CLS so far ${cls.total.toFixed(4)} (site, not banner)`);
    await page.mouse.wheel(0, 3000);
    await settle(page);
    await clickLink(page, C.navPaths[0]);
    await settle(page);
    check(`${V} no choice: zero Google analytics/ads requests`, analyticsIn(log).length === 0, `${analyticsIn(log).length} requests`);
    check(`${V} no choice: zero GA cookies`, (await gaCookies(context)).length === 0);
    await context.close();
  }

  // 2. Decline → nothing, choice persists across reload.
  {
    const { context, log } = await newCtx(vp);
    const page = await context.newPage();
    currentPhase = "decline";
    await page.goto(PROD + C.startPath, { waitUntil: "networkidle" });
    // keyboard: Shift+Tab from the top lands on the banner's last button (Decline)
    await page.locator("body").focus();
    await page.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur());
    await page.keyboard.press("Shift+Tab");
    const focused = await page.evaluate(() => document.activeElement?.getAttribute("data-ga4c"));
    check(`${V} banner reachable by keyboard (Shift+Tab → Decline)`, focused === "decline", `focused=${focused}`);
    if (focused === "decline") await page.keyboard.press("Enter");
    else await page.locator('[data-ga4c="decline"]').click();
    await settle(page, 300);
    check(`${V} decline: banner closes`, !(await page.locator(".ga4c-banner").isVisible()));
    for (const p of C.navPaths.slice(0, 3)) {
      await clickLink(page, p);
      await page.mouse.wheel(0, 2000);
    }
    await page.reload({ waitUntil: "networkidle" });
    await settle(page);
    check(`${V} decline: banner stays closed after reload`, !(await page.locator(".ga4c-banner").isVisible()));
    const stored = await page.evaluate((k) => localStorage.getItem(k), C.storageKey);
    check(`${V} decline: choice stored`, /"denied"/.test(stored || ""), stored);
    check(`${V} decline: zero Google analytics/ads requests`, analyticsIn(log).length === 0, `${analyticsIn(log).length}`);
    check(`${V} decline: zero GA cookies`, (await gaCookies(context)).length === 0);
    await context.close();
  }

  // 3. GPC → nothing, no banner; settings explains why.
  {
    const { context, log } = await newCtx(vp, { gpc: true });
    const page = await context.newPage();
    currentPhase = "gpc";
    await page.goto(PROD + C.startPath, { waitUntil: "networkidle" });
    await settle(page);
    check(`${V} GPC: no banner`, !(await page.locator(".ga4c-banner").isVisible()));
    await clickLink(page, C.navPaths[0]);
    await page.locator('[data-ga4c="settings"]').first().click();
    const txt = await page.locator(".ga4c-banner").innerText().catch(() => "");
    check(`${V} GPC: Cookie settings shows GPC notice, no Accept`, /Global Privacy Control/.test(txt) && (await page.locator('[data-ga4c="accept"]').count()) === 0);
    check(`${V} GPC: zero Google analytics/ads requests`, analyticsIn(log).length === 0, `${analyticsIn(log).length}`);
    check(`${V} GPC: zero GA cookies`, (await gaCookies(context)).length === 0);
    await context.close();
  }

  // 4. Accept → one clean page_view per approved navigation.
  {
    const { context, log } = await newCtx(vp);
    const page = await context.newPage();
    currentPhase = "accept-home";
    await page.goto(PROD + C.startPath, { waitUntil: "networkidle" });
    check(`${V} before accept: zero analytics requests`, analyticsIn(log).length === 0);
    await page.locator('[data-ga4c="accept"]').click();
    await settle(page);
    let pv = pageViews(log, ["accept-home"]);
    check(`${V} accept on home: exactly 1 page_view`, pv.length === 1, `${pv.length}`);
    if (pv[0]) check(`${V} accept on home: hit is clean`, cleanHit(pv[0].ev, C.startPath).length === 0, cleanHit(pv[0].ev, C.startPath).join(", "));
    const scripts = analyticsIn(log).filter((e) => /\/gtag\/js/.test(e.url));
    check(`${V} gtag.js requested once, for our ID only`, scripts.length === 1 && scripts[0].url.includes(`id=${C.measurementId}`), scripts.map((s) => s.url).join(" "));
    const stubLoads = await page.evaluate(() => window.__stub && window.__stub.loads);
    check(`${V} gtag.js executed once`, stubLoads === 1, `${stubLoads}`);
    check(`${V} GA cookies set after accept`, (await gaCookies(context)).length >= 1);

    const visited = [C.startPath];
    for (const p of C.navPaths) {
      currentPhase = `nav:${p}`;
      await clickLink(page, p);
      await page.mouse.wheel(0, 2500);
      await settle(page);
      visited.push(p);
      const hits = pageViews(log, [currentPhase]);
      const title = await page.title();
      const problems = hits[0] ? cleanHit(hits[0].ev, p) : ["none"];
      if (hits[0] && hits[0].ev.get("dt") !== title) problems.push(`dt="${hits[0].ev.get("dt")}" vs title="${title}"`);
      check(`${V} client nav ${p}: exactly 1 clean page_view`, hits.length === 1 && problems.length === 0, `${hits.length} hit(s) ${problems.join("; ")}`);
    }

    currentPhase = "nav:excluded";
    await clickLink(page, C.excludedNavPath);
    await page.mouse.wheel(0, 2500);
    await page.locator("iframe").first().focus().catch(() => {});
    await settle(page);
    check(`${V} client nav to excluded ${C.excludedNavPath}: zero collect hits`, pageViews(log, ["nav:excluded"]).length === 0 && analyticsIn(log, ["nav:excluded"]).length === 0, `${analyticsIn(log, ["nav:excluded"]).length} req`);

    // Back / forward
    currentPhase = "back1";
    await page.goBack();
    await settle(page);
    const back1Path = new URL(page.url()).pathname;
    check(`${V} back to ${back1Path}: exactly 1 page_view`, pageViews(log, ["back1"]).length === 1 && cleanHit(pageViews(log, ["back1"])[0].ev, back1Path).length === 0, `${pageViews(log, ["back1"]).length}`);
    currentPhase = "back2";
    await page.goBack();
    await settle(page);
    const back2Path = new URL(page.url()).pathname;
    check(`${V} back to ${back2Path}: exactly 1 page_view`, pageViews(log, ["back2"]).length === 1, `${pageViews(log, ["back2"]).length}`);
    currentPhase = "fwd1";
    await page.goForward();
    await settle(page);
    check(`${V} forward to ${new URL(page.url()).pathname}: exactly 1 page_view`, pageViews(log, ["fwd1"]).length === 1, `${pageViews(log, ["fwd1"]).length}`);
    currentPhase = "fwd2";
    await page.goForward();
    await settle(page);
    check(`${V} forward to excluded ${new URL(page.url()).pathname}: zero`, pageViews(log, ["fwd2"]).length === 0 && analyticsIn(log, ["fwd2"]).length === 0);

    // Reload on an approved page
    currentPhase = "reload";
    await page.goto(PROD + C.navPaths[1], { waitUntil: "networkidle" });
    await settle(page);
    check(`${V} full load ${C.navPaths[1]}: exactly 1 page_view`, pageViews(log, ["reload"]).length === 1);
    currentPhase = "reload2";
    await page.reload({ waitUntil: "networkidle" });
    await settle(page);
    check(`${V} reload: exactly 1 page_view`, pageViews(log, ["reload2"]).length === 1, `${pageViews(log, ["reload2"]).length}`);

    // Query string + hash in the address bar never reach GA
    currentPhase = "query";
    await page.goto(`${PROD}${C.queryTestPath}?email=jane%40example.com&q=psoriasis#dob=1990-01-01`, { waitUntil: "networkidle" });
    await settle(page);
    const qv = pageViews(log, ["query"]);
    check(`${V} page with ?query#hash: 1 page_view with path-only dl`, qv.length === 1 && cleanHit(qv[0].ev, C.queryTestPath).length === 0, qv[0] ? qv[0].ev.get("dl") : "none");
    const leaked = log.analytics.filter((e) => /email|jane|psoriasis|dob|1990/i.test(decodeURIComponent(e.url + " " + e.body)));
    check(`${V} query/hash values never in any Google request`, leaked.length === 0, leaked.map((e) => e.url.slice(0, 100)).join(" "));

    // Linker decoration stripped from outbound links
    if (!vp.mobile) {
      currentPhase = "outbound";
      const ext = page.locator(C.externalLinkSelector).first();
      if (await ext.count()) {
        await ext.scrollIntoViewIfNeeded();
        const [popup] = await Promise.all([context.waitForEvent("page", { timeout: 8000 }).catch(() => null), ext.click()]);
        await settle(page, 600);
        const outboundUrls = log.external.filter((e) => e.phase === "outbound" && e.type === "document").map((e) => e.url);
        check(`${V} outbound link carries no _gl linker param`, outboundUrls.length > 0 && outboundUrls.every((u) => !u.includes("_gl=")), outboundUrls.join(" "));
        if (popup) await popup.close();
      }
    }

    // Whole-session invariants
    const bad = nonPageViewAnalytics(log);
    check(`${V} accepted session: no EM/Ads/other Google requests at all`, bad.length === 0, bad.slice(0, 5).join(" | "));
    const allPv = pageViews(log);
    const dirty = allPv.filter((h) => cleanHit(h.ev, new URL(h.ev.get("dl")).pathname).length || /[?#]/.test(h.ev.get("dl")));
    check(`${V} accepted session: every page_view clean (canonical dl, no dr/ep/uid)`, dirty.length === 0, `${allPv.length} page_views total`);
    const expectedTotal = 1 + C.navPaths.length + 2 /*back*/ + 1 /*fwd1*/ + 2 /*reload*/ + 1 /*query*/;
    check(`${V} accepted session: total page_views = navigations to approved pages`, allPv.length === expectedTotal, `${allPv.length} vs expected ${expectedTotal}`);
    const stubAttempts = await page.evaluate(() => (window.__stub ? 1 : 0));
    console.log(`      ${V} Google-bound requests on the network this session: ${log.analytics.length} (gtag.js loads + ${allPv.length} page_view hits; stub active=${stubAttempts})`);

    // 6. Withdraw via Cookie settings
    currentPhase = "pre-withdraw";
    await page.goto(PROD + C.startPath, { waitUntil: "networkidle" });
    await settle(page);
    const before = await gaCookies(context);
    await page.evaluate(() => {
      // At unload, try to sneak hits out through every transport.
      addEventListener("beforeunload", () => {
        try {
          navigator.sendBeacon("https://region1.google-analytics.com/g/collect?v=2&en=page_view&dl=x");
          new Image().src = "https://www.google-analytics.com/g/collect?v=2&en=scroll";
          window.dataLayer && window.dataLayer.push(["event", "page_view", { page_location: location.href }]);
        } catch (e) {}
      });
    });
    await page.locator('[data-ga4c="settings"]').first().click();
    const acceptedTxt = await page.locator(".ga4c-banner").innerText();
    check(`${V} settings after accept offers withdrawal`, (await page.locator('[data-ga4c="withdraw"]').count()) === 1, acceptedTxt.slice(0, 60));
    currentPhase = "withdraw";
    await Promise.all([page.waitForEvent("load"), page.locator('[data-ga4c="withdraw"]').click()]);
    await settle(page);
    const after = await gaCookies(context);
    check(`${V} withdraw: GA cookies deleted (host + parent domain)`, before.length >= 2 && after.length === 0, `before=${before.map((c) => c.name + "@" + c.domain).join(",")} after=${after.map((c) => c.name + "@" + c.domain).join(",")}`);
    for (const p of C.navPaths.slice(0, 3)) {
      await clickLink(page, p);
      await page.mouse.wheel(0, 2000);
    }
    await settle(page);
    check(`${V} withdraw: zero Google requests from the click onward`, analyticsIn(log, ["withdraw"]).length === 0, analyticsIn(log, ["withdraw"]).map((e) => e.url.slice(0, 90)).join(" | "));
    check(`${V} withdraw: banner not re-shown, choice = denied`, !(await page.locator(".ga4c-banner").isVisible()) && /"denied"/.test((await page.evaluate((k) => localStorage.getItem(k), C.storageKey)) || ""));
    await context.close();
  }

  // 5. First page excluded → accept → gtag not loaded; later approved nav loads it.
  {
    const { context, log } = await newCtx(vp);
    const page = await context.newPage();
    currentPhase = "excluded-first";
    await page.goto(PROD + C.excludedDirectPath, { waitUntil: "networkidle" });
    await page.locator('[data-ga4c="accept"]').click();
    await page.mouse.wheel(0, 2000);
    await settle(page);
    const loaded = await page.evaluate(() => !!document.querySelector("script[data-ga4-consent]") || typeof window.gtag === "function");
    check(`${V} first load on excluded page + accept: gtag not loaded, zero requests`, !loaded && analyticsIn(log).length === 0, `loaded=${loaded} req=${analyticsIn(log).length}`);
    check(`${V} excluded page + accept: no GA cookies`, (await gaCookies(context)).length === 0);
    currentPhase = "excluded-then-approved";
    await clickLink(page, C.navPaths[0]);
    await settle(page);
    const pv = pageViews(log, ["excluded-then-approved"]);
    check(`${V} then client nav to approved ${C.navPaths[0]}: gtag loads, exactly 1 page_view`, pv.length === 1 && cleanHit(pv[0].ev, C.navPaths[0]).length === 0, `${pv.length}`);
    await context.close();
  }

  // 7. Other hosts (preview / localhost) → nothing loads, no banner.
  for (const host of C.otherHosts) {
    const { context, log } = await newCtx(vp);
    const page = await context.newPage();
    currentPhase = `host:${host}`;
    await page.goto(originFor(host) + C.startPath, { waitUntil: "networkidle" });
    await settle(page);
    const bannerShown = await page.locator(".ga4c-banner").isVisible();
    await page.evaluate((k) => localStorage.setItem(k, JSON.stringify({ v: 1, choice: "granted" })), C.storageKey);
    await page.reload({ waitUntil: "networkidle" });
    await clickLink(page, C.navPaths[0]);
    await settle(page);
    check(`${V} host ${host}: no banner, zero Google requests even with stored consent`, !bannerShown && analyticsIn(log).length === 0, `banner=${bannerShown} req=${analyticsIn(log).length}`);
    await context.close();
  }
}

await browser.close();

const failed = results.filter((r) => !r.ok);
console.log(`\nga4-consent browser tests: ${results.length - failed.length} passed, ${failed.length} failed`);
if (failed.length) {
  for (const f of failed) console.log(`  FAIL ${f.name} ${f.detail}`);
  process.exit(1);
}
