// ============================================================
// ga4-consent / homepage entry.
//
// The homepage ("/") is a standalone HTML document served by
// src/app/route.ts, outside the root layout, so the React
// <ConsentGA4 /> never mounts there. This entry gives that page
// the same consent flow: it reuses the audited runtime (no
// Google request before Accept, transport guard, withdrawal)
// and draws the same banner, copy and buttons in plain DOM.
//
// Build (writes public/ga4-consent-home.js; commit the output):
//   npx esbuild scripts/ga4-consent-home.entry.ts --bundle --minify \
//     --format=iife --target=es2018 \
//     --define:process.env.NEXT_PUBLIC_GA4_TEST_HOSTS=undefined \
//     --outfile=public/ga4-consent-home.js
// Rebuild whenever src/lib/ga4-consent/* changes.
// ============================================================

import { GA4_SITE_CONFIG } from "../src/lib/ga4-consent/site-config";
import type { Ga4SiteConfig } from "../src/lib/ga4-consent/core";
import {
  OPEN_SETTINGS_EVENT,
  acceptAnalytics,
  declineAnalytics,
  gpcEnabled,
  hostEnabled,
  onRouteChange,
  readChoice,
  shutDown,
  withdrawAnalytics,
} from "../src/lib/ga4-consent/runtime";

type BannerMode = "ask" | "accepted" | "gpc" | "disabled";

// The site's CSS tokens (globals.css) aren't on this page, so use
// their literal values: --ow, --td, --gd, --gl and the Outfit sans.
const cfg: Ga4SiteConfig = {
  ...GA4_SITE_CONFIG,
  theme: {
    background: "#FAFAF7",
    text: "#1C3538",
    accent: "#1C3538",
    accentText: "#FAFAF7",
    border: "#E8EDE8",
    fontFamily: "Outfit, system-ui, sans-serif",
  },
};

let banner: HTMLDivElement | null = null;
let cleanup: (() => void) | null = null;

function close() {
  if (cleanup) cleanup();
  cleanup = null;
  if (banner) banner.remove();
  banner = null;
}

function open(mode: BannerMode, fromSettings: boolean) {
  close();
  const t = cfg.theme;
  const c = cfg.copy;

  const el = document.createElement("div");
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-modal", "false");
  el.setAttribute("aria-labelledby", "ga4c-title");
  el.setAttribute("aria-describedby", "ga4c-body");
  el.className = "ga4c-banner";
  Object.assign(el.style, {
    position: "fixed",
    left: "16px",
    right: "16px",
    bottom: "16px",
    zIndex: "45", // below the fixed nav (50), so the mobile menu opens over it
    maxWidth: "520px",
    boxSizing: "border-box",
    padding: "18px 18px 16px",
    background: t.background,
    color: t.text,
    border: `1px solid ${t.border}`,
    borderRadius: "14px",
    boxShadow: "0 12px 32px rgba(15, 4, 10, 0.18)",
    fontFamily: t.fontFamily,
    textAlign: "left",
  } as Partial<CSSStyleDeclaration>);

  const style = document.createElement("style");
  style.textContent =
    `.ga4c-banner button:focus-visible, .ga4c-banner a:focus-visible { outline: 3px solid ${t.accent}; outline-offset: 2px; }` +
    `@media print { .ga4c-banner { display: none !important; } }`;
  el.appendChild(style);

  const title = document.createElement("p");
  title.id = "ga4c-title";
  title.textContent = c.title;
  Object.assign(title.style, { margin: "0", fontSize: "15px", fontWeight: "600", lineHeight: "1.3", color: t.accent });
  el.appendChild(title);

  const message =
    mode === "gpc" ? c.gpcNotice : mode === "disabled" ? c.disabledHostNotice : mode === "accepted" ? c.acceptedNotice : c.body;
  const body = document.createElement("p");
  body.id = "ga4c-body";
  Object.assign(body.style, { margin: "8px 0 0", fontSize: "14px", lineHeight: "1.5", color: t.text });
  body.appendChild(document.createTextNode(message + " "));
  const link = document.createElement("a");
  link.href = cfg.privacyPath;
  link.textContent = c.privacyLink;
  Object.assign(link.style, { color: t.accent, textDecoration: "underline", textUnderlineOffset: "2px" });
  body.appendChild(link);
  el.appendChild(body);

  const row = document.createElement("div");
  Object.assign(row.style, { display: "flex", flexWrap: "wrap", gap: "10px", marginTop: "14px" });
  const addButton = (label: string, key: string, onClick: () => void) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = label;
    b.setAttribute("data-ga4c", key);
    Object.assign(b.style, {
      minHeight: "44px",
      minWidth: "112px",
      padding: "10px 18px",
      borderRadius: "999px",
      border: `1.5px solid ${t.accent}`,
      background: t.accent,
      color: t.accentText,
      fontFamily: t.fontFamily,
      fontSize: "14px",
      fontWeight: "600",
      lineHeight: "1.2",
      cursor: "pointer",
      flex: "1 1 0",
    } as Partial<CSSStyleDeclaration>);
    b.addEventListener("click", onClick);
    row.appendChild(b);
  };
  if (mode === "ask") {
    addButton(c.accept, "accept", () => {
      close();
      acceptAnalytics(cfg);
    });
    addButton(c.decline, "decline", () => {
      close();
      declineAnalytics(cfg);
    });
  } else if (mode === "accepted") {
    addButton(c.withdraw, "withdraw", () => {
      close();
      withdrawAnalytics(cfg);
    });
    addButton(c.close, "close", close);
  } else {
    addButton(c.close, "close", close);
  }
  el.appendChild(row);

  document.body.appendChild(el);
  banner = el;

  // Opened from "Cookie settings": move focus in, Escape closes,
  // focus returns to the opener. A first-visit banner does not
  // steal focus.
  if (fromSettings) {
    const opener = document.activeElement as HTMLElement | null;
    el.querySelector<HTMLElement>("button, a[href]")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    cleanup = () => {
      document.removeEventListener("keydown", onKey);
      if (opener && typeof opener.focus === "function" && document.contains(opener)) opener.focus();
    };
  }
}

function start() {
  if (hostEnabled(cfg) && !gpcEnabled() && readChoice(cfg) === null) open("ask", false);

  onRouteChange(cfg, window.location.pathname || "/");

  window.addEventListener(OPEN_SETTINGS_EVENT, () => {
    const m: BannerMode = !hostEnabled(cfg)
      ? "disabled"
      : gpcEnabled()
        ? "gpc"
        : readChoice(cfg) === "granted"
          ? "accepted"
          : "ask";
    open(m, true);
  });

  // Withdrawn in another tab: stop here too.
  window.addEventListener("storage", (e) => {
    if (e.key !== cfg.storageKey) return;
    if (readChoice(cfg) !== "granted" && window.__ga4Consent?.scriptInjected) shutDown(cfg, true);
  });
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
else start();
