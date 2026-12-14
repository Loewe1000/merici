/** @jsxRuntime automatic */
/** @jsxImportSource react */
import { useEffect, useState } from "react";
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
  if (!text) return null;
  return (
    <div className="testsystem-hinweis" role="status" data-testsystem="">
      <strong>Testsystem</strong>
      <span>{text.replace(/^Testsystem:?\s*/i, "")}</span>
    </div>
  );
}
