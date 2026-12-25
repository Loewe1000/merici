// Weg vom Kurs zurück zum Trainingsplan: Wer einen Kurs aus einem Plan öffnet, bekommt auf der Kursübersicht oben den Rückweg.
// Gilt nur für den Kurs, der aus dem Plan geöffnet wurde, und nur in diesem Tab.
import { useEffect } from "react";
import { ArrowLeft } from "lucide-react";
import { leaveToPlan } from "@schule/kern/src/ui/returnTo";

const SCHLUESSEL = "kurse.plan";

/** beim Öffnen eines Kurs-Eintrags: die gerade offene Seite als Rückweg merken */
export function merkePlanWeg(kursId: string): void {
  try { sessionStorage.setItem(SCHLUESSEL, JSON.stringify({ kursId, href: window.location.hash })); } catch { /* privates Fenster */ }
}

function planWeg(kursId: string): string | null {
  try {
    const weg = JSON.parse(sessionStorage.getItem(SCHLUESSEL) ?? "null") as { kursId?: unknown; href?: unknown } | null;
    return weg?.kursId === kursId && typeof weg.href === "string" && weg.href.startsWith("#/") ? weg.href : null;
  } catch { return null; }
}

/** Adresse eines Kapitels (#/kurs/<kurs>/<kapitel>): die Kursübersicht an der Stelle des Kapitels öffnen */
export function useKapitelStelle(elementId: string | null): void {
  useEffect(() => {
    if (!elementId) return;
    // erst nach dem Bildaufbau: Der Seitenwechsel setzt die Scrollstelle sonst wieder an den Anfang
    const timer = window.setTimeout(() => document.getElementById(elementId)?.scrollIntoView({ block: "start" }), 60);
    return () => window.clearTimeout(timer);
  }, [elementId]);
}

export function PlanWeg({ kursId }: { kursId: string }) {
  const weg = planWeg(kursId);
  return weg && <a className="back-link" href={weg} onClick={(event) => { event.preventDefault(); leaveToPlan(weg); }}><ArrowLeft size={22} aria-hidden="true" /> Zurück zum Trainingsplan</a>;
}
