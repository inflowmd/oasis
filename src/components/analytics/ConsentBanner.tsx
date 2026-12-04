"use client";

// Consent banner — fixed overlay at the bottom-left, so it never
// pushes page content (no layout shift).
// Oasis: no accessibility tab or bottom widgets, so no right gutter;
// sits below the fixed Navbar (z 100) so the mobile menu opens over it.
// Accept and Decline are styled identically (equal prominence).

import { useEffect, useRef } from "react";
import type { Ga4SiteConfig } from "@/lib/ga4-consent/core";

export type BannerMode = "ask" | "accepted" | "gpc" | "disabled";

export function ConsentBanner({
  cfg,
  mode,
  fromSettings,
  onAccept,
  onDecline,
  onWithdraw,
  onClose,
}: {
  cfg: Ga4SiteConfig;
  mode: BannerMode;
  fromSettings: boolean;
  onAccept: () => void;
  onDecline: () => void;
  onWithdraw: () => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const t = cfg.theme;
  const c = cfg.copy;

  // Opened from "Cookie settings": move focus in, Escape closes,
  // and focus returns to the opener on close. A first-visit
  // banner does not steal focus.
  useEffect(() => {
    if (!fromSettings) return;
    const opener = document.activeElement as HTMLElement | null;
    const first = ref.current?.querySelector<HTMLElement>("button, a[href]");
    first?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      if (opener && typeof opener.focus === "function" && document.contains(opener)) opener.focus();
    };
  }, [fromSettings, onClose]);

  const button: React.CSSProperties = {
    minHeight: 44,
    minWidth: 112,
    padding: "10px 18px",
    borderRadius: 999,
    border: `1.5px solid ${t.accent}`,
    background: t.accent,
    color: t.accentText,
    fontFamily: t.fontFamily,
    fontSize: 14,
    fontWeight: 600,
    lineHeight: 1.2,
    cursor: "pointer",
    flex: "1 1 0",
  };

  const message =
    mode === "gpc"
      ? c.gpcNotice
      : mode === "disabled"
        ? c.disabledHostNotice
        : mode === "accepted"
          ? c.acceptedNotice
          : c.body;

  return (
    <div
      ref={ref}
      role="dialog"
      aria-modal="false"
      aria-labelledby="ga4c-title"
      aria-describedby="ga4c-body"
      className="ga4c-banner"
      style={{
        position: "fixed",
        left: 16,
        right: 16,
        bottom: 16,
        zIndex: 90, // below the fixed Navbar (100)
        maxWidth: 520,
        boxSizing: "border-box",
        padding: "18px 18px 16px",
        background: t.background,
        color: t.text,
        border: `1px solid ${t.border}`,
        borderRadius: 14,
        boxShadow: "0 12px 32px rgba(15, 4, 10, 0.18)",
        fontFamily: t.fontFamily,
      }}
    >
      <style>{`
        .ga4c-banner button:focus-visible, .ga4c-banner a:focus-visible {
          outline: 3px solid ${t.accent};
          outline-offset: 2px;
        }
        @media print { .ga4c-banner { display: none !important; } }
      `}</style>
      <p
        id="ga4c-title"
        style={{ margin: 0, fontSize: 15, fontWeight: 600, lineHeight: 1.3, color: t.accent }}
      >
        {c.title}
      </p>
      <p id="ga4c-body" style={{ margin: "8px 0 0", fontSize: 14, lineHeight: 1.5 }}>
        {message}{" "}
        <a
          href={cfg.privacyPath}
          style={{ color: t.accent, textDecoration: "underline", textUnderlineOffset: 2 }}
        >
          {c.privacyLink}
        </a>
      </p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 14 }}>
        {mode === "ask" && (
          <>
            <button type="button" style={button} onClick={onAccept} data-ga4c="accept">
              {c.accept}
            </button>
            <button type="button" style={button} onClick={onDecline} data-ga4c="decline">
              {c.decline}
            </button>
          </>
        )}
        {mode === "accepted" && (
          <>
            <button type="button" style={button} onClick={onWithdraw} data-ga4c="withdraw">
              {c.withdraw}
            </button>
            <button type="button" style={button} onClick={onClose} data-ga4c="close">
              {c.close}
            </button>
          </>
        )}
        {(mode === "gpc" || mode === "disabled") && (
          <button type="button" style={button} onClick={onClose} data-ga4c="close">
            {c.close}
          </button>
        )}
      </div>
    </div>
  );
}
