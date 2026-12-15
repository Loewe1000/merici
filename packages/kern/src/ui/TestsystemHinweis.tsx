/** @jsxRuntime automatic */
/** @jsxImportSource react */
import { useEffect, useRef, useState } from "react";
import "./testsystem-hinweis.css";

/**
 * Banner „Testsystem“ ganz oben auf jeder Seite einer Testinstallation. Der Text kommt vom Server (GET /api/config, Feld
 * testsystemHinweis, gesetzt über die Umgebungsvariable TESTSYSTEM_HINWEIS). Ohne den Wert erscheint nichts und die Komponente rendert null,
 * die Produktion bleibt also unverändert. Hintergrund: eine Testinstallation hat eine Kopie der Kinderdaten und eine echte Anmeldung,
 * Kinder und Lehrkräfte dürfen sie nicht für das echte System halten.
 * `laden` ist die config-Funktion der App (api.config); ein Fehler bleibt still (kein Banner, kein Absturz).
 */
export function TestsystemHinweis({ laden }: { laden: () => Promise<{ testsystemHinweis?: string }> }) {
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    laden().then((c) => { if (live && typeof c?.testsystemHinweis === "string" && c.testsystemHinweis.trim()) setText(c.testsystemHinweis.trim()); }).catch(() => undefined);
    return () => { live = false; };
    // einmal je Seitenaufruf genügt: der Wert ändert sich nur mit einem Neustart des Servers
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <TestsystemHinweisAnzeige text={text} />;
}

/** Nur die Darstellung (ohne Laden): ohne Text nichts */
export function TestsystemHinweisAnzeige({ text }: { text: string | null | undefined }) {
  const ref = useRef<HTMLDivElement>(null);
  // Höhe des Banners als Variable --testsystem-hoehe: die Kopfleiste der App kann sich damit darunter anheften (top: var(--testsystem-hoehe, 0px))
  useEffect(() => {
    const wurzel = document.documentElement;
    const el = ref.current;
    if (!text || !el) { wurzel.style.removeProperty("--testsystem-hoehe"); return; }
    const setzen = () => wurzel.style.setProperty("--testsystem-hoehe", `${el.offsetHeight}px`);
    setzen();
    if (typeof ResizeObserver === "undefined") return () => wurzel.style.removeProperty("--testsystem-hoehe");
    const beobachter = new ResizeObserver(setzen);
    beobachter.observe(el);
    return () => { beobachter.disconnect(); wurzel.style.removeProperty("--testsystem-hoehe"); };
  }, [text]);
  if (!text) return null;
  return (
    <div ref={ref} className="testsystem-hinweis" role="status" data-testsystem="">
      <strong>Testsystem</strong>
      <span>{text.replace(/^Testsystem:?\s*/i, "")}</span>
    </div>
  );
}
