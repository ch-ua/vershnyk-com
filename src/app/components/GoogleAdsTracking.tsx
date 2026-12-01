"use client";
import {useCallback, useEffect, useRef, useState} from "react";

/*
 * Google Ads conversion tracking with a consent banner (DSGVO / TDDDG §25).
 * - Nothing from Google is loaded until the visitor accepts.
 * - Renders nothing at all when NEXT_PUBLIC_GADS_ID is not set.
 * Env (Vercel, Preview + Production):
 *   NEXT_PUBLIC_GADS_ID              e.g. AW-1234567890
 *   NEXT_PUBLIC_GADS_LABEL_WHATSAPP  conversion label for WhatsApp clicks
 *   NEXT_PUBLIC_GADS_LABEL_REQUEST   conversion label for submitted requests
 */
const ID = process.env.NEXT_PUBLIC_GADS_ID;
const LABEL_WA = process.env.NEXT_PUBLIC_GADS_LABEL_WHATSAPP;
const LABEL_REQ = process.env.NEXT_PUBLIC_GADS_LABEL_REQUEST;
const KEY = "vershnyk-consent";

type Consent = "granted" | "denied" | null;
type GtagWindow = Window & {dataLayer?: unknown[]; gtag?: (...a: unknown[]) => void};

function loadGtag() {
  const w = window as GtagWindow;
  if (!ID || w.gtag) return;
  w.dataLayer = w.dataLayer || [];
  w.gtag = function () {
    // gtag.js requires the real `arguments` object
    // eslint-disable-next-line prefer-rest-params
    w.dataLayer!.push(arguments);
  };
  w.gtag("consent", "default", {ad_storage: "granted", ad_user_data: "granted", ad_personalization: "granted", analytics_storage: "denied"});
  w.gtag("js", new Date());
  w.gtag("config", ID, {allow_enhanced_conversions: false});
  const s = document.createElement("script");
  s.async = true;
  s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(ID);
  document.head.appendChild(s);
}

function conversion(label?: string) {
  const w = window as GtagWindow;
  if (!ID || !label || !w.gtag) return;
  w.gtag("event", "conversion", {send_to: ID + "/" + label});
}

export default function GoogleAdsTracking() {
  const [consent, setConsent] = useState<Consent>(null);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const requestSent = useRef(false);

  const decide = useCallback((value: "granted" | "denied") => {
    try { localStorage.setItem(KEY, value); } catch {}
    setConsent(value);
    setOpen(false);
  }, []);

  useEffect(() => {
    let stored: string | null = null;
    try { stored = localStorage.getItem(KEY); } catch {}
    if (stored === "granted" || stored === "denied") setConsent(stored);
    else setOpen(true);
    setReady(true);
    const reopen = () => setOpen(true);
    window.addEventListener("vershnyk:cookie-settings", reopen);
    return () => window.removeEventListener("vershnyk:cookie-settings", reopen);
  }, []);

  useEffect(() => {
    if (!ID || consent !== "granted") return;
    loadGtag();
    if (!requestSent.current && location.pathname === "/konto" && new URLSearchParams(location.search).get("sent") === "1") {
      requestSent.current = true;
      let done = false;
      try { done = sessionStorage.getItem("vershnyk-req-conv") === "1"; sessionStorage.setItem("vershnyk-req-conv", "1"); } catch {}
      if (!done) conversion(LABEL_REQ);
    }
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a");
      const href = a?.getAttribute("href") || "";
      if (href.includes("wa.me/")) conversion(LABEL_WA);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [consent]);

  useEffect(() => {
    if (consent === "denied") {
      try { sessionStorage.removeItem("vershnyk-req-conv"); } catch {}
    }
  }, [consent]);

  if (!ID || !ready || !open) return null;
  return (
    <div className="cookieBanner" role="dialog" aria-live="polite" aria-label="Cookie-Einstellungen">
      <p>
        Wir möchten mit Google Ads messen, ob Anzeigen zu Anfragen führen (Klick auf WhatsApp, gesendete Anfrage).
        Dafür setzt Google erst nach Ihrer Einwilligung Cookies. Ohne Einwilligung wird nichts von Google geladen.
        Details in der <a href="/datenschutz">Datenschutzerklärung</a>. Sie können dies jederzeit unten im Footer ändern.
      </p>
      <div className="cookieActions">
        <button type="button" className="cookieDecline" onClick={() => decide("denied")}>Ablehnen</button>
        <button type="button" className="cookieAccept" onClick={() => decide("granted")}>Zustimmen</button>
      </div>
    </div>
  );
}

export function CookieSettingsLink() {
  if (!ID) return null;
  return <button type="button" className="cookieSettingsLink" onClick={() => window.dispatchEvent(new Event("vershnyk:cookie-settings"))}>Cookie-Einstellungen</button>;
}
