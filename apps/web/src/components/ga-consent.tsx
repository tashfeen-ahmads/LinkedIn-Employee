"use client";

import { useEffect } from "react";

/**
 * GA4 with Consent Mode v2, through the shared module the owner's other sites
 * run (public/js/ga-consent.js, copied byte for byte from
 * ~/Documents/Blogging/_shared/analytics, v2.1). Visitors in the EEA, the UK
 * and Switzerland, and anybody whose country cannot be read, get a banner and
 * nothing loads from Google until they accept; ads storage is always denied.
 * The country comes from the same-origin edge function at /cdn-cgi/trace
 * (netlify/edge-functions/trace.js).
 *
 * Marketing pages only. It is rendered by the (marketing) layout and nowhere
 * else, and it refuses to load on any host but the marketing one or on a
 * product path, so nothing inside /app is ever measured (rule 15: what a
 * customer does in the product is not analytics). With no measurement id set
 * (NEXT_PUBLIC_GA4_ID) the layout does not render this at all.
 */
const PRODUCT = /^\/(app|admin|onboarding|invite|auth|book|unsubscribe|login|signup|forgot|reset-password)(\/|$)/;

export function GaConsent({ id, host }: { id: string; host: string }) {
  useEffect(() => {
    if (!/^G-[A-Z0-9]{4,}$/.test(id)) return;
    if (location.hostname !== host) return;
    if (PRODUCT.test(location.pathname)) return;
    if (document.getElementById("ga-consent")) return;
    const s = document.createElement("script");
    s.id = "ga-consent";
    s.src = "/js/ga-consent.js?v=2.1";
    s.setAttribute("data-ga", id);
    document.head.appendChild(s);
  }, [id, host]);
  return null;
}
