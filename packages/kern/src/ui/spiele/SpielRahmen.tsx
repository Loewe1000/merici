// Rahmen eines laufenden Spiels, gleich für Einzel- und Zugspiele: EINE Kopfzeile (← zurück · Chip · „So geht’s“ · Platz rechts für
// die Kennzahlen des Spiels), darunter die aufklappbare Anleitung (beim ersten Besuch des Spiels offen) und das Spielfeld.
// Die Beschreibung der Übung über dem Spiel blendet spiele.css aus, solange `.spiel-laeuft` auf der Seite ist.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, CircleHelp } from "lucide-react";
import { SpielKopfSlot } from "./kopfSlot";
import { profil } from "../../shared/profil";

/** Mit Fachpräfix: unter einer Domain mit Pfaden sehen alle Fächer denselben Speicher */
export const gesehenKey = (spiel: string) => `${profil.storage.dot}.spiel-anleitung:${spiel}`;
/** früherer Schlüssel ohne Fachpräfix: gilt weiter als „gesehen“, damit die Anleitung nicht noch einmal aufgeht */
const alterGesehenKey = (spiel: string) => `spiel-anleitung:${spiel}`;
function schonGesehen(spiel: string): boolean {
  try { return localStorage.getItem(gesehenKey(spiel)) === "1" || localStorage.getItem(alterGesehenKey(spiel)) === "1"; } catch { return false; }
}
function merkeGesehen(spiel: string) {
  try { localStorage.setItem(gesehenKey(spiel), "1"); } catch { /* ohne Speicher: beim nächsten Mal wieder offen */ }
}

export function SpielRahmen({ spiel, zurueck, onZurueck, chip, anleitung, children }: {
  /** Kennung des Spiels (merkt sich, ob die Anleitung schon einmal gezeigt wurde) */
  spiel: string;
  zurueck: string;
  onZurueck: () => void;
  chip: ReactNode;
  /** Text für „So geht’s“ (kurz, 1 bis 3 Sätze) */
  anleitung?: ReactNode;
  children: ReactNode;
}) {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const [offen, setOffen] = useState(() => !!anleitung && !schonGesehen(spiel));
  const kopf = useRef<HTMLDivElement>(null);
  // Spielfeld beim Start nach oben holen (iPad hoch: Titel der Übung braucht sonst den Platz)
  useEffect(() => { kopf.current?.scrollIntoView({ block: "start", behavior: "smooth" }); }, []);
  useEffect(() => { if (anleitung) merkeGesehen(spiel); }, [spiel, anleitung]);
  return (
    <section className="spiel-bereich spiel-laeuft">
      <div className="spiel-kopfzeile" ref={kopf}>
        <button type="button" className="spiel-zurueck" onClick={onZurueck}><ArrowLeft size={18} aria-hidden="true" /> {zurueck}</button>
        <span className="spiel-chip">{chip}</span>
        {anleitung && (
          <button type="button" className={"spiel-hilfe" + (offen ? " offen" : "")} aria-expanded={offen} onClick={() => setOffen(!offen)}>
            <CircleHelp size={18} aria-hidden="true" /> So geht’s
          </button>
        )}
        <span className="spiel-kopf-rechts" ref={setSlot} />
      </div>
      {anleitung && offen && <div className="spiel-anleitung">{anleitung}</div>}
      <SpielKopfSlot.Provider value={slot}>{children}</SpielKopfSlot.Provider>
    </section>
  );
}
