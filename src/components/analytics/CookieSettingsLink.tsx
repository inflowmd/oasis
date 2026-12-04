"use client";

// Persistent "Cookie settings" control (footer). Always rendered,
// so it never shifts the footer layout after hydration.

import { openConsentSettings } from "@/lib/ga4-consent/runtime";

export function CookieSettingsLink({ className, label = "Cookie settings" }: { className?: string; label?: string }) {
  return (
    <button
      type="button"
      onClick={openConsentSettings}
      className={className}
      style={{ background: "none", border: 0, padding: 0, font: "inherit", cursor: "pointer" }}
      data-ga4c="settings"
    >
      {label}
    </button>
  );
}
