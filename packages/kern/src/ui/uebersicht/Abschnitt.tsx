// Ein Abschnitt der Ansichten, den jede Person ausblenden kann (Plan 8.3, Standardansicht „Hinweise der Woche“: Abschnitte lassen sich je Person
// ausblenden, nicht nur für Admins, und werden im Browser gemerkt; nichts davon liegt auf dem Server). Der Speicherschlüssel trägt den Fachpräfix.
import { useCallback, useState, useSyncExternalStore, type ReactNode } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { profil } from "../../shared/profil";

const SCHLUESSEL = `${profil.storage.dot}.alle-faecher.aus.`;

/** Wahl dieser Sitzung, falls der Browser nichts merkt (privates Fenster) */
const gemerkt = new Map<string, boolean>();
const hoerer = new Set<() => void>();
const abonniere = (f: () => void) => { hoerer.add(f); return () => { hoerer.delete(f); }; };

function ausgeblendeteAbschnitte(): string {
  const ids = new Set<string>();
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k?.startsWith(SCHLUESSEL)) ids.add(k.slice(SCHLUESSEL.length)); } } catch { /* nur diese Sitzung */ }
  for (const [id, aus] of gemerkt) if (aus) ids.add(id); else ids.delete(id);
  return [...ids].sort().join("\n");
}
/** Schlüssel der ausgeblendeten Abschnitte: Sie stehen auch nicht im PDF */
export function useAusgeblendeteAbschnitte(): string[] {
  const ids = useSyncExternalStore(abonniere, ausgeblendeteAbschnitte, () => "");
  return ids ? ids.split("\n") : [];
}

/** Ist der Abschnitt ausgeblendet? Ohne Speicher (privates Fenster) nur für jetzt. */
export function useAusgeblendet(id: string): [boolean, (aus: boolean) => void] {
  const [aus, setAus] = useState(() => { try { return localStorage.getItem(SCHLUESSEL + id) === "1"; } catch { return false; } });
  const setze = useCallback((neu: boolean) => {
    setAus(neu);
    gemerkt.set(id, neu);
    try { if (neu) localStorage.setItem(SCHLUESSEL + id, "1"); else localStorage.removeItem(SCHLUESSEL + id); } catch { /* nur für jetzt */ }
    for (const f of hoerer) f();
  }, [id]);
  return [aus, setze];
}

export function Abschnitt({ id, titel, children }: { id: string; titel: string; children: ReactNode }) {
  const [aus, setAus] = useAusgeblendet(id);
  const kopf = `ue-a-${id}`;
  return (
    <section aria-labelledby={kopf} id={`ue-abschnitt-${id}`} className="ue-abschnitt">
      <div className="ue-abschnitt-kopf">
        <h2 id={kopf} className="ue-h2">{titel}</h2>
        <button type="button" className="ue-ausblenden" aria-expanded={!aus} aria-controls={`ue-inhalt-${id}`} aria-label={`${titel}: ${aus ? "einblenden" : "ausblenden"}`} title={aus ? "Einblenden" : "Ausblenden"} onClick={() => setAus(!aus)}>
          {aus ? <ChevronDown size={18} aria-hidden="true" /> : <ChevronUp size={18} aria-hidden="true" />}
        </button>
      </div>
      {!aus && <div id={`ue-inhalt-${id}`} className="ue-inhalt">{children}</div>}
    </section>
  );
}
