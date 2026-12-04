"use client";

// Mount once in the root layout. Sends one GA4 page_view per App
// Router pathname change on approved public pages, and only after
// the visitor accepts. Renders the consent banner when needed.

import { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { GA4_SITE_CONFIG as cfg } from "@/lib/ga4-consent/site-config";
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
} from "@/lib/ga4-consent/runtime";
import { ConsentBanner, type BannerMode } from "./ConsentBanner";

export function ConsentGA4() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [fromSettings, setFromSettings] = useState(false);
  const [mode, setMode] = useState<BannerMode>("ask");

  // First visit: show the banner only on a production host, with
  // no GPC signal and no stored choice.
  useEffect(() => {
    if (hostEnabled(cfg) && !gpcEnabled() && readChoice(cfg) === null) {
      setMode("ask");
      setFromSettings(false);
      setOpen(true);
    }
  }, []);

  useEffect(() => {
    onRouteChange(cfg, pathname || "/");
  }, [pathname]);

  // "Cookie settings" link anywhere on the page.
  useEffect(() => {
    const onOpen = () => {
      const m: BannerMode = !hostEnabled(cfg)
        ? "disabled"
        : gpcEnabled()
          ? "gpc"
          : readChoice(cfg) === "granted"
            ? "accepted"
            : "ask";
      setMode(m);
      setFromSettings(true);
      setOpen(true);
    };
    window.addEventListener(OPEN_SETTINGS_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_SETTINGS_EVENT, onOpen);
  }, []);

  // Withdrawn in another tab: stop here too.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== cfg.storageKey) return;
      if (readChoice(cfg) !== "granted" && window.__ga4Consent?.scriptInjected) shutDown(cfg, true);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const close = useCallback(() => setOpen(false), []);

  if (!open) return null;
  return (
    <ConsentBanner
      cfg={cfg}
      mode={mode}
      fromSettings={fromSettings}
      onAccept={() => {
        setOpen(false);
        acceptAnalytics(cfg);
      }}
      onDecline={() => {
        setOpen(false);
        declineAnalytics(cfg);
      }}
      onWithdraw={() => {
        setOpen(false);
        withdrawAnalytics(cfg);
      }}
      onClose={close}
    />
  );
}
