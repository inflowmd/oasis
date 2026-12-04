// ============================================================
// ga4-consent / core — pure, dependency-free logic.
//
// No DOM, no React, no imports: this file is unit-tested
// directly by `node scripts/ga4-consent.test.mjs` (Node 22.18+
// strips the types) and is copied verbatim between sites.
// Site-specific values live in site-config.ts, never here.
// ============================================================

export type Ga4BannerTheme = {
  background: string; // card background
  text: string; // body text
  accent: string; // buttons + focus ring
  accentText: string; // text on buttons
  border: string;
  fontFamily: string;
};

export type Ga4SiteConfig = {
  /** GA4 web stream measurement ID, e.g. "G-XXXXXXXXXX". */
  measurementId: string;
  /** Origin every page_location is rewritten to, e.g. "https://example.com". */
  canonicalOrigin: string;
  /** Hostnames where analytics may load at all (apex + www). */
  productionHosts: string[];
  /** localStorage key for the visitor's choice. */
  storageKey: string;
  /**
   * Approved public paths. Each entry is either an exact path
   * ("/about"), "/prefix/*" (exactly one extra segment) or
   * "/prefix/**" (one or more extra segments). Anything not
   * matched is excluded.
   */
  allow: string[];
  /** Path prefixes that are always excluded; deny beats allow. */
  deny: string[];
  /** Link target for "Privacy policy" in the banner. */
  privacyPath: string;
  /** Banner copy. Keep it short and factual. */
  copy: {
    title: string;
    body: string;
    accept: string;
    decline: string;
    privacyLink: string;
    gpcNotice: string;
    disabledHostNotice: string;
    acceptedNotice: string;
    withdraw: string;
    close: string;
  };
  theme: Ga4BannerTheme;
};

/** Custom event param our manual page_view carries; the guard requires it and strips it. */
export const PV_NONCE_PARAM = "ga4c_pv";

// ---------- paths ----------

/**
 * Normalize a pathname: must start with "/", collapse repeated
 * slashes, drop trailing slashes (root stays "/"). Returns null
 * for anything that is not a plain path (query, hash, scheme,
 * dot segments, control characters).
 */
export function normalizePath(input: string): string | null {
  if (typeof input !== "string" || input.length === 0 || input[0] !== "/") {
    return null;
  }
  if (/[?#\s\\]/.test(input) || /[\u0000-\u001f\u007f]/.test(input)) {
    return null;
  }
  let p = input.replace(/\/{2,}/g, "/");
  if (p.length > 1) p = p.replace(/\/+$/, "");
  const segs = p.split("/");
  if (segs.some((s) => s === "." || s === "..")) return null;
  return p || "/";
}

function matchesPattern(path: string, pattern: string): boolean {
  if (pattern.endsWith("/**")) {
    const base = pattern.slice(0, -3);
    return path.startsWith(base + "/") && path.length > base.length + 1;
  }
  if (pattern.endsWith("/*")) {
    const base = pattern.slice(0, -2);
    if (!path.startsWith(base + "/")) return false;
    const rest = path.slice(base.length + 1);
    return rest.length > 0 && !rest.includes("/");
  }
  return path === pattern;
}

function isDenied(path: string, deny: string[]): boolean {
  return deny.some((d) => {
    const base = d.length > 1 ? d.replace(/\/+$/, "") : d;
    return path === base || path.startsWith(base + "/");
  });
}

/** True only for an approved public path (after normalization). */
export function isAllowedPath(rawPath: string, cfg: Pick<Ga4SiteConfig, "allow" | "deny">): boolean {
  const path = normalizePath(rawPath);
  if (!path) return false;
  if (isDenied(path, cfg.deny)) return false;
  return cfg.allow.some((pattern) => matchesPattern(path, pattern));
}

// ---------- hosts ----------

/**
 * Production-host gate. `testHosts` comes from a build-time env
 * (NEXT_PUBLIC_GA4_TEST_HOSTS) that must be unset in production.
 */
export function isEnabledHost(hostname: string, cfg: Pick<Ga4SiteConfig, "productionHosts">, testHosts: string[] = []): boolean {
  const h = String(hostname || "").toLowerCase();
  if (!h) return false;
  return cfg.productionHosts.includes(h) || testHosts.includes(h);
}

export function parseTestHosts(raw: string | undefined | null): string[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

// ---------- request classification ----------

export type RequestKind = "beacon" | "fetch" | "xhr" | "image" | "script" | "iframe";
export type RequestVerdict = "pass" | "filter" | "block";

function hostOf(u: URL): string {
  return u.hostname.toLowerCase();
}

function hostIs(host: string, domain: string): boolean {
  return host === domain || host.endsWith("." + domain);
}

const AD_DOMAINS = [
  "doubleclick.net",
  "googleadservices.com",
  "googlesyndication.com",
  "googletagservices.com",
];

/** google.com / google.co.uk / google.com.au … */
function isGoogleSearchHost(host: string): boolean {
  return /(^|\.)google\.[a-z]{2,3}(\.[a-z]{2})?$/.test(host);
}

/**
 * Classify an outgoing request URL.
 *  - "filter": GA4 collect endpoint → run filterCollect()
 *  - "block":  any other analytics/ads endpoint → drop
 *  - "pass":   not ours to judge (site fetches, maps, fonts…)
 * `analyticsActive` false (no consent / withdrawn) turns every
 * "filter" and every Google tag script into "block".
 */
export function classifyRequest(
  rawUrl: string,
  kind: RequestKind,
  measurementId: string,
  analyticsActive: boolean,
  base?: string,
): RequestVerdict {
  let u: URL;
  try {
    u = new URL(String(rawUrl), base);
  } catch {
    return "pass";
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return "pass";
  const host = hostOf(u);
  const path = u.pathname;

  const isGaHost = hostIs(host, "google-analytics.com") || hostIs(host, "analytics.google.com");
  if (isGaHost) {
    if (/\/g\/collect$/.test(path) && kind !== "script" && kind !== "iframe") {
      return analyticsActive ? "filter" : "block";
    }
    return "block";
  }
  if (AD_DOMAINS.some((d) => hostIs(host, d))) return "block";

  if (hostIs(host, "googletagmanager.com")) {
    if (
      analyticsActive &&
      kind === "script" &&
      (path === "/gtag/js" || path === "/gtag/destination") &&
      u.searchParams.get("id") === measurementId
    ) {
      return "pass";
    }
    return "block";
  }

  // Ads / signals / conversion pings on google.<tld>. Leaves
  // ordinary google.com content (e.g. a Maps embed) alone.
  if (isGoogleSearchHost(host) && /^\/(ads|pagead|ccm|g|measurement|rmkt|gmp|travel\/clk)(\/|$)/.test(path)) {
    return "block";
  }
  return "pass";
}

// ---------- GA4 collect filtering ----------

/**
 * GA4 Measurement Protocol (web) parameters we let through.
 * Everything else — custom params (ep.* / epn.*), user
 * properties (up.*), user_id (uid), user-provided data (em,
 * ecid…), referrer (dr) and unknown future params — is dropped.
 */
const ALLOWED_PARAMS = new Set([
  "v", "tid", "gtm", "_p", "_gaz", "gcs", "gcd", "npa", "dma", "dma_cps",
  "cid", "ul", "sr", "uaa", "uab", "uafvl", "uamb", "uam", "uap", "uapv", "uaw",
  "are", "frm", "pscdl", "_eu", "_s", "sid", "sct", "seg",
  "dl", "dt", "en", "_fv", "_nsi", "_ss", "_ee", "tfd", "_et", "tag_exp", "ir", "_c",
]);

export type NonceLedger = {
  /** Consume a pending nonce issued for `path`; false if unknown/used/mismatched. */
  consume(nonce: string, path: string): boolean;
};

export type FilterResult = {
  /** Rebuilt collect URLs to send (one event per URL, no body). */
  urls: string[];
  /** Nonces consumed, so a failed transport can give them back. */
  consumed: string[];
  /** Count of events dropped (for tests / debugging). */
  dropped: number;
};

/** Split a GA4 collect request into one merged param set per event. */
export function splitEvents(rawUrl: string, body: string | null | undefined): { endpoint: string; events: URLSearchParams[] } | null {
  let u: URL;
  try {
    u = new URL(rawUrl);
  } catch {
    return null;
  }
  const endpoint = u.origin + u.pathname;
  const shared = u.searchParams;
  const lines = typeof body === "string" ? body.split(/\r?\n/).map((l) => l.trim()).filter(Boolean) : [];
  if (lines.length === 0) {
    return { endpoint, events: [new URLSearchParams(shared)] };
  }
  const events = lines.map((line) => {
    const merged = new URLSearchParams(shared);
    new URLSearchParams(line).forEach((value, key) => merged.set(key, value));
    return merged;
  });
  return { endpoint, events };
}

/**
 * Validate one merged event. Returns a sanitized param set, or
 * null to drop it. Only our own manual page_view survives:
 * en=page_view, a page location on the canonical origin with no
 * query/hash and an approved path, and an unused nonce issued
 * for that exact path (so Enhanced Measurement's history
 * page_view and any duplicate are dropped).
 */
export function sanitizeEvent(
  ev: URLSearchParams,
  cfg: Pick<Ga4SiteConfig, "canonicalOrigin" | "allow" | "deny" | "measurementId">,
  ledger: NonceLedger,
): { params: URLSearchParams; nonce: string } | null {
  if (ev.get("en") !== "page_view") return null;
  const tid = ev.get("tid");
  if (tid && tid !== cfg.measurementId) return null;
  const dl = ev.get("dl");
  if (!dl || dl.includes("?") || dl.includes("#")) return null;
  if (!dl.startsWith(cfg.canonicalOrigin + "/")) return null;
  let loc: URL;
  try {
    loc = new URL(dl);
  } catch {
    return null;
  }
  if (loc.origin !== cfg.canonicalOrigin || loc.search || loc.hash || loc.username || loc.password) return null;
  const path = normalizePath(loc.pathname);
  if (!path || path !== loc.pathname) return null;
  if (!isAllowedPath(path, cfg)) return null;
  const nonce = ev.get("ep." + PV_NONCE_PARAM);
  if (!nonce || !ledger.consume(nonce, path)) return null;

  const out = new URLSearchParams();
  ev.forEach((value, key) => {
    if (ALLOWED_PARAMS.has(key)) out.set(key, value);
  });
  out.set("dl", cfg.canonicalOrigin + path);
  return { params: out, nonce };
}

/** Filter one GA4 collect request (URL + optional batched body). */
export function filterCollect(
  rawUrl: string,
  body: string | null | undefined,
  cfg: Pick<Ga4SiteConfig, "canonicalOrigin" | "allow" | "deny" | "measurementId">,
  ledger: NonceLedger,
): FilterResult {
  const split = splitEvents(rawUrl, body);
  if (!split) return { urls: [], consumed: [], dropped: 1 };
  const urls: string[] = [];
  const consumed: string[] = [];
  let dropped = 0;
  for (const ev of split.events) {
    const ok = sanitizeEvent(ev, cfg, ledger);
    if (!ok) {
      dropped++;
      continue;
    }
    urls.push(split.endpoint + "?" + ok.params.toString());
    consumed.push(ok.nonce);
  }
  return { urls, consumed, dropped };
}

/** In-memory nonce ledger: issue() before gtag('event'), guard consumes. */
export function createNonceLedger(): NonceLedger & {
  issue(path: string): string;
  restore(nonces: string[]): void;
  pending(): number;
} {
  const open = new Map<string, string>();
  const used = new Map<string, string>();
  let n = 0;
  return {
    issue(path: string) {
      n += 1;
      const nonce = `${Date.now().toString(36)}${n.toString(36)}${Math.random().toString(36).slice(2, 8)}`;
      open.set(nonce, path);
      return nonce;
    },
    consume(nonce: string, path: string) {
      const p = open.get(nonce);
      if (p === undefined || p !== path) return false;
      open.delete(nonce);
      used.set(nonce, p);
      return true;
    },
    restore(nonces: string[]) {
      for (const x of nonces) {
        const p = used.get(x);
        if (p !== undefined) {
          used.delete(x);
          open.set(x, p);
        }
      }
    },
    pending() {
      return open.size;
    },
  };
}

// ---------- cookies ----------

/** Cookie names a Google tag may set; removed on withdrawal. */
export function isGoogleCookieName(name: string): boolean {
  return /^(_ga|_ga_[A-Za-z0-9_-]+|_gid|_gat(_.*)?|_gcl_[a-z]+|_gac_.*|__utm[a-z]+|FPID|FPLC)$/.test(name);
}

/** Domain values to try when deleting a cookie: host-only, the host, and each parent. */
export function cookieDomainCandidates(hostname: string): string[] {
  const parts = hostname.toLowerCase().split(".").filter(Boolean);
  const out: string[] = [""];
  if (/^\d+(\.\d+){3}$/.test(hostname) || parts.length < 2) {
    out.push(hostname);
    return out;
  }
  for (let i = 0; i <= parts.length - 2; i++) {
    const d = parts.slice(i).join(".");
    out.push(d, "." + d);
  }
  return out;
}
