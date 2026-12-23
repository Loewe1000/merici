// Aufklappbarer Kasten (Gerätedaten, Erklärung, Fehlerquellen): Der Inhalt steht als Karte im Fluss der Bedienspalte und überdeckt nichts
// (eine darübergelegte Karte verdeckte Regler und Versuchswahl).
// Die Karte hat einen eigenen Knopf „Schließen“ (Fokus geht zur Überschrift zurück).
import { useEffect, useRef, type ReactNode } from "react";

export function Aufklapp({ klasse, titel, children }: { klasse: string; titel: ReactNode; children: ReactNode }) {
  const wurzel = useRef<HTMLDetailsElement>(null);
  const schliessen = () => {
    const d = wurzel.current;
    if (!d) return;
    d.open = false;
    d.querySelector("summary")?.focus();
  };
  // Immer nur eine Karte offen: Öffnet sich eine, schließen sich die anderen (hält die Bedienspalte kurz)
  useEffect(() => {
    const d = wurzel.current;
    if (!d) return;
    const beiToggle = () => {
      if (!d.open) return;
      window.dispatchEvent(new CustomEvent("sim-aufklapp", { detail: d }));
      // den geöffneten Inhalt ins Bild holen (er liegt oft unter der Kante)
      d.scrollIntoView({ block: "nearest", behavior: "smooth" });
    };
    const beiAnderer = (e: Event) => { if ((e as CustomEvent).detail !== d) d.open = false; };
    d.addEventListener("toggle", beiToggle);
    window.addEventListener("sim-aufklapp", beiAnderer);
    return () => { d.removeEventListener("toggle", beiToggle); window.removeEventListener("sim-aufklapp", beiAnderer); };
  }, []);
  return (
    <details className={klasse + " sim-aufklapp"} ref={wurzel}>
      <summary>{titel}</summary>
      <div className="sim-aufklapp-karte">
        {children}
        <button type="button" className="sim-aufklapp-zu" onClick={schliessen}>Schließen</button>
      </div>
    </details>
  );
}
