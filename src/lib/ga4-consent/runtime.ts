// ============================================================
// ga4-consent / runtime — browser side. Dependency-free.
//
//  - Nothing Google loads until the visitor accepts.
//  - A transport guard (sendBeacon / fetch / XHR / img / script /
//    iframe src) is installed BEFORE gtag.js and lets only our
//    own manual page_view hits through, rewritten to a clean
//    canonical URL with no referrer. Enhanced Measurement events
//    (scroll, clicks, forms, search, video, downloads, history
//    page_views, user_engagement) never leave the browser.
//  - Withdrawal blocks every further Google request at once,
//    deletes _ga cookies (host + parent domains) and reloads.
// Site-specific values come in through the Ga4SiteConfig arg.
// ============================================================

import {
  PV_NONCE_PARAM,
  classifyRequest,
  cookieDomainCandidates,
  createNonceLedger,
  filterCollect,
  isAllowedPath,
  isEnabledHost,
  isGoogleCookieName,
  normalizePath,
  parseTestHosts,
  type Ga4SiteConfig,
  type RequestKind,
} from "./core";

export type ConsentChoice = "granted" | "denied";

type GtagFn = (...args: unknown[]) => void;

type RuntimeState = {
  cfg: Ga4SiteConfig;
  ledger: ReturnType<typeof createNonceLedger>;
  memChoice: ConsentChoice | null;
  analyticsActive: boolean;
  guardInstalled: boolean;
  scriptInjected: boolean;
  navId: number;
  sentNavId: number;
  lastPath: string | null;
};

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: GtagFn;
    __ga4Consent?: RuntimeState;
  }
  interface Navigator {
    globalPrivacyControl?: boolean;
  }
}

/** Build-time override for tests only. Must be unset in production. */
const TEST_HOSTS = parseTestHosts(process.env.NEXT_PUBLIC_GA4_TEST_HOSTS);

export const OPEN_SETTINGS_EVENT = "ga4-consent:open";

function state(cfg: Ga4SiteConfig): RuntimeState {
  // One state per document, shared by every module instance.
  if (!window.__ga4Consent) {
    window.__ga4Consent = {
      cfg,
      ledger: createNonceLedger(),
      memChoice: null,
      analyticsActive: false,
      guardInstalled: false,
      scriptInjected: false,
      navId: 0,
      sentNavId: -1,
      lastPath: null,
    };
  }
  return window.__ga4Consent;
}

// ---------- environment ----------

export function hostEnabled(cfg: Ga4SiteConfig): boolean {
  if (typeof window === "undefined") return false;
  return isEnabledHost(window.location.hostname, cfg, TEST_HOSTS);
}

export function gpcEnabled(): boolean {
  try {
    return typeof navigator !== "undefined" && navigator.globalPrivacyControl === true;
  } catch {
    return false;
  }
}

export function readChoice(cfg: Ga4SiteConfig): ConsentChoice | null {
  if (typeof window === "undefined") return null;
  const st = state(cfg);
  try {
    const raw = window.localStorage.getItem(cfg.storageKey);
    if (raw) {
      const parsed = JSON.parse(raw) as { choice?: unknown };
      if (parsed && (parsed.choice === "granted" || parsed.choice === "denied")) {
        return parsed.choice;
      }
    }
  } catch {
    /* storage blocked or corrupt: fall back to this page's memory */
  }
  return st.memChoice;
}

function writeChoice(cfg: Ga4SiteConfig, choice: ConsentChoice) {
  state(cfg).memChoice = choice;
  try {
    window.localStorage.setItem(cfg.storageKey, JSON.stringify({ v: 1, choice, ts: Date.now() }));
  } catch {
    /* storage unavailable: choice lasts for this page only */
  }
}

/** Analytics may run right now: production host, no GPC, consent granted. */
export function analyticsAllowed(cfg: Ga4SiteConfig): boolean {
  return hostEnabled(cfg) && !gpcEnabled() && readChoice(cfg) === "granted";
}

// ---------- transport guard ----------

function bodyToString(data: unknown): string | null | undefined {
  if (data == null) return null;
  if (typeof data === "string") return data;
  if (typeof URLSearchParams !== "undefined" && data instanceof URLSearchParams) return data.toString();
  return undefined; // Blob / FormData / stream: not inspectable synchronously → drop
}

function installGuard(cfg: Ga4SiteConfig) {
  const st = state(cfg);
  if (st.guardInstalled) return;
  st.guardInstalled = true;

  const verdict = (url: string, kind: RequestKind) =>
    classifyRequest(url, kind, cfg.measurementId, st.analyticsActive, window.location.href);
  const absolute = (url: string) => {
    try {
      return new URL(url, window.location.href).href;
    } catch {
      return url;
    }
  };
  const filter = (url: string, body: string | null) => filterCollect(absolute(url), body, cfg, st.ledger);

  const nav = window.navigator;
  const origBeacon = typeof nav.sendBeacon === "function" ? nav.sendBeacon.bind(nav) : null;
  const origFetch = typeof window.fetch === "function" ? window.fetch.bind(window) : null;
  const xhrProto = window.XMLHttpRequest && window.XMLHttpRequest.prototype;
  const origOpen = xhrProto ? xhrProto.open : null;
  const origSend = xhrProto ? xhrProto.send : null;

  // Sends already-filtered URLs without re-entering the guard.
  const sendRaw = (url: string): boolean => {
    if (origBeacon) return origBeacon(url);
    if (origFetch) {
      void origFetch(url, { method: "POST", keepalive: true, mode: "no-cors", credentials: "include" }).catch(() => {});
      return true;
    }
    return false;
  };

  // navigator.sendBeacon
  if (origBeacon) {
    nav.sendBeacon = function guardedBeacon(url: string | URL, data?: BodyInit | null): boolean {
      const href = String(url);
      const v = verdict(href, "beacon");
      if (v === "pass") return origBeacon(url, data);
      if (v === "block") return true; // claim success so no fallback transport retries it
      const body = bodyToString(data);
      if (body === undefined) return true;
      const r = filter(href, body);
      if (r.urls.length === 0) return true;
      let ok = true;
      for (const u of r.urls) ok = origBeacon(u) && ok;
      if (!ok) st.ledger.restore(r.consumed); // let gtag's fallback carry it
      return ok;
    };
  }

  // window.fetch
  if (origFetch) {
    window.fetch = function guardedFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
      const href =
        typeof input === "string" ? input : input instanceof URL ? input.href : (input as Request).url;
      const v = verdict(href, "fetch");
      if (v === "pass") return origFetch(input, init);
      const empty = () => Promise.resolve(new Response(null, { status: 204 }));
      if (v === "block") return empty();
      if (typeof Request !== "undefined" && input instanceof Request && input.body) return empty();
      const body = bodyToString(init ? init.body : null);
      if (body === undefined) return empty();
      const r = filter(href, body);
      if (r.urls.length === 0) return empty();
      const rest: RequestInit = { ...(init || {}), body: undefined };
      const [first, ...others] = r.urls;
      for (const u of others) void origFetch(u, rest).catch(() => {});
      return origFetch(first, rest);
    };
  }

  // XMLHttpRequest
  if (xhrProto && origOpen && origSend) {
    const urls = new WeakMap<XMLHttpRequest, { method: string; url: string }>();
    xhrProto.open = function guardedOpen(this: XMLHttpRequest, method: string, url: string | URL, ...rest: unknown[]) {
      urls.set(this, { method, url: String(url) });
      return (origOpen as (...a: unknown[]) => void).apply(this, [method, url, ...rest]);
    } as typeof xhrProto.open;
    xhrProto.send = function guardedSend(this: XMLHttpRequest, data?: Document | XMLHttpRequestBodyInit | null) {
      const meta = urls.get(this);
      if (!meta) return origSend.call(this, data);
      const v = verdict(meta.url, "xhr");
      if (v === "pass") return origSend.call(this, data);
      if (v === "block") return;
      const body = bodyToString(data);
      if (body === undefined) return;
      const r = filter(meta.url, body);
      if (r.urls.length === 0) return;
      const [first, ...others] = r.urls;
      for (const u of others) sendRaw(u);
      origOpen.call(this, meta.method, first, true);
      return origSend.call(this, null);
    };
  }

  // src setters (img pixels, injected scripts, iframes)
  const patchSrc = (proto: { prototype: object } | undefined, kind: RequestKind) => {
    if (!proto) return;
    const desc = Object.getOwnPropertyDescriptor(proto.prototype, "src");
    if (!desc || !desc.set || !desc.get) return;
    const origSet = desc.set;
    Object.defineProperty(proto.prototype, "src", {
      configurable: true,
      enumerable: desc.enumerable,
      get: desc.get,
      set(this: HTMLElement, value: string) {
        const href = String(value);
        const v = verdict(href, kind);
        if (v === "pass") return origSet.call(this, value);
        if (v === "block") return;
        const r = filter(href, null);
        if (r.urls.length === 0) return;
        const [first, ...others] = r.urls;
        for (const u of others) sendRaw(u);
        origSet.call(this, first);
      },
    });
  };
  patchSrc(window.HTMLImageElement, "image");
  patchSrc(window.HTMLScriptElement, "script");
  patchSrc(window.HTMLIFrameElement, "iframe");

  const origSetAttr = Element.prototype.setAttribute;
  Element.prototype.setAttribute = function guardedSetAttribute(this: Element, name: string, value: string) {
    if (
      String(name).toLowerCase() === "src" &&
      (this instanceof HTMLImageElement || this instanceof HTMLScriptElement || this instanceof HTMLIFrameElement)
    ) {
      (this as HTMLImageElement).src = value; // routes through the patched setter
      return;
    }
    return origSetAttr.call(this, name, value);
  };

  // If a GA4 admin cross-domain (linker) setting is ever turned on,
  // gtag appends _gl=… (client ID) to outbound links such as the
  // patient portal. Strip it before the browser follows the link.
  const scrubLinker = (e: Event) => {
    const t = e.target as Element | null;
    const a = t && typeof t.closest === "function" ? (t.closest("a[href]") as HTMLAnchorElement | null) : null;
    if (!a || a.href.indexOf("_gl=") === -1) return;
    try {
      const u = new URL(a.href);
      u.searchParams.delete("_gl");
      origSetAttr.call(a, "href", u.href);
    } catch {
      /* ignore */
    }
  };
  for (const type of ["mousedown", "mouseup", "click", "auxclick", "contextmenu", "keyup", "touchend"]) {
    window.addEventListener(type, scrubLinker, false);
  }
}

// ---------- gtag ----------

function loadGtag(cfg: Ga4SiteConfig) {
  const st = state(cfg);
  installGuard(cfg); // guard first, always
  if (st.scriptInjected) return;
  if (document.querySelector("script[data-ga4-consent]")) {
    st.scriptInjected = true;
    return;
  }
  st.scriptInjected = true;

  window.dataLayer = window.dataLayer || [];
  const gtag: GtagFn = function gtag() {
    // gtag.js requires the arguments object itself.
    window.dataLayer!.push(arguments);
  };
  window.gtag = gtag;

  gtag("consent", "default", {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: "granted",
  });
  gtag("set", "ads_data_redaction", true);
  gtag("set", "url_passthrough", false);
  gtag("js", new Date());
  gtag("config", cfg.measurementId, {
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    page_referrer: "",
  });

  const s = document.createElement("script");
  s.async = true;
  s.setAttribute("data-ga4-consent", "1");
  s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(cfg.measurementId)}`;
  document.head.appendChild(s);
}

function sendPageView(cfg: Ga4SiteConfig, path: string) {
  const st = state(cfg);
  const fire = () => {
    if (!st.analyticsActive || !window.gtag) return;
    // Title is read after the route's metadata has committed. If
    // the visitor already moved on, send no title rather than the
    // wrong one.
    const current = normalizePath(window.location.pathname);
    const title = current === path ? document.title : "";
    const nonce = st.ledger.issue(path);
    window.gtag("event", "page_view", {
      send_to: cfg.measurementId,
      page_location: cfg.canonicalOrigin + path,
      page_title: title,
      page_referrer: "",
      [PV_NONCE_PARAM]: nonce,
    });
  };
  if (typeof window.requestAnimationFrame === "function") {
    window.requestAnimationFrame(() => window.setTimeout(fire, 50));
  } else {
    window.setTimeout(fire, 50);
  }
}

/** Send at most one page_view for the current navigation, if everything allows it. */
function maybeSend(cfg: Ga4SiteConfig) {
  const st = state(cfg);
  if (st.sentNavId === st.navId) return;
  const path = st.lastPath;
  if (!path || !analyticsAllowed(cfg) || !isAllowedPath(path, cfg)) return;
  st.analyticsActive = true;
  st.sentNavId = st.navId;
  loadGtag(cfg); // no-op after the first time
  sendPageView(cfg, path);
}

// ---------- public API ----------

/** Call on every App Router pathname (initial + changes). Idempotent per path. */
export function onRouteChange(cfg: Ga4SiteConfig, rawPathname: string) {
  if (typeof window === "undefined") return;
  const st = state(cfg);
  const path = normalizePath(rawPathname || "/");
  if (path === st.lastPath) return; // Strict Mode double effects / re-renders
  st.lastPath = path;
  st.navId += 1;
  maybeSend(cfg);
}

export function acceptAnalytics(cfg: Ga4SiteConfig) {
  if (!hostEnabled(cfg) || gpcEnabled()) return;
  writeChoice(cfg, "granted");
  maybeSend(cfg);
}

export function declineAnalytics(cfg: Ga4SiteConfig) {
  const st = state(cfg);
  const wasRunning = st.scriptInjected || st.analyticsActive;
  writeChoice(cfg, "denied");
  if (wasRunning) shutDown(cfg, true);
}

/** Withdraw consent: block everything now, delete cookies, reload. */
export function withdrawAnalytics(cfg: Ga4SiteConfig) {
  writeChoice(cfg, "denied");
  shutDown(cfg, true);
}

/** Stop all Google traffic in this document (e.g. withdrawn in another tab). */
export function shutDown(cfg: Ga4SiteConfig, reload: boolean) {
  const st = state(cfg);
  st.analyticsActive = false; // guard now blocks every Google request
  try {
    window.gtag?.("consent", "update", { analytics_storage: "denied" });
  } catch {
    /* ignore */
  }
  deleteGoogleCookies();
  if (reload) window.location.reload();
}

export function deleteGoogleCookies() {
  let names: string[] = [];
  try {
    names = document.cookie
      .split(";")
      .map((c) => c.split("=")[0].trim())
      .filter((n) => n && isGoogleCookieName(n));
  } catch {
    return;
  }
  const domains = cookieDomainCandidates(window.location.hostname);
  for (const name of names) {
    for (const d of domains) {
      const domainAttr = d ? `; domain=${d}` : "";
      try {
        document.cookie = `${name}=; Max-Age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domainAttr}`;
      } catch {
        /* ignore */
      }
    }
  }
}

export function openConsentSettings() {
  window.dispatchEvent(new CustomEvent(OPEN_SETTINGS_EVENT));
}
