// Rückfrage vor dem Verlassen einer Seite, deren Eingaben nirgends gespeichert werden (Gesprächsbögen): beim Schließen oder Neuladen fragt der Browser
// (beforeunload), beim Wechsel der Hash-Adresse (Link, Zurück-Taste, getippte Adresse) ein eigener Dialog. Ohne Änderungen passiert nichts.
// Die Werkstatt hat einen eigenen Schutz, der am Router der Fächer hängt (packages/luecken/…/leaveGuard.tsx); die Verwaltung hat keinen Router.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ConfirmDialog } from "../common";
import { useUngespeichert } from "../ungespeichert";

export function useVerlassenSchutz(aktiv: boolean, text: string): ReactNode {
  const [ziel, setZiel] = useState<string | null>(null);
  // Abmelden: Hinweis in „Sind Sie noch da?“ und Rückfrage am Knopf. Beides hängt die Seite aus, dann fragt der Browser nicht mehr.
  useUngespeichert(aktiv, text);
  const aktivRef = useRef(aktiv);
  aktivRef.current = aktiv;
  const gewollt = useRef(false);

  useEffect(() => {
    if (!aktiv) return;
    const warne = (e: BeforeUnloadEvent) => { if (!gewollt.current) e.preventDefault(); };
    window.addEventListener("beforeunload", warne);
    return () => window.removeEventListener("beforeunload", warne);
  }, [aktiv]);

  useEffect(() => {
    const hier = window.location.hash;
    const frei = () => !aktivRef.current || gewollt.current;
    const klick = (e: MouseEvent) => {
      if (frei() || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const href = e.target instanceof Element ? e.target.closest("a[href^='#']")?.getAttribute("href") : null;
      if (!href || href === hier) return;
      e.preventDefault();
      setZiel(href);
    };
    // Zurück-Taste und getippte Adresse: „popstate“ kommt vor „hashchange“. Die Adresse der Bögen kommt sofort wieder, der Seitenwechsel liest sie unverändert.
    const wechsel = (e: Event) => {
      const neu = window.location.hash;
      if (frei() || neu === hier) return;
      e.stopImmediatePropagation();
      window.history.pushState(null, "", hier);
      setZiel(neu || "#/");
    };
    document.addEventListener("click", klick, true);
    window.addEventListener("popstate", wechsel, true);
    window.addEventListener("hashchange", wechsel, true);
    return () => {
      document.removeEventListener("click", klick, true);
      window.removeEventListener("popstate", wechsel, true);
      window.removeEventListener("hashchange", wechsel, true);
    };
  }, []);

  if (!ziel) return null;
  return (
    <ConfirmDialog
      title="Seite verlassen?" text={text} confirmLabel="Verlassen" cancelLabel="Hier bleiben" safeDefault danger
      onCancel={() => setZiel(null)}
      onConfirm={() => { gewollt.current = true; setZiel(null); window.location.hash = ziel; }}
    />
  );
}
