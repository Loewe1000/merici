// Akkordeon für schmale Bedienspalten: Abschnitte mit Kopfzeile zum Auf- und Zuklappen, mehrere dürfen offen sein.
// Mit art="reiter" dieselben Abschnitte als Reiter (genau einer sichtbar), z. B. im Hochformat, wo die Höhe knapp ist.
// Fachneutral; die offenen Abschnitte merkt sich das Gerät, wenn ein Schlüssel angegeben ist.
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import "./teilung.css";

export interface AkkordeonAbschnitt {
  id: string;
  titel: ReactNode;
  /** kürzerer Titel für Reiter (wenig Platz nebeneinander) */
  kurz?: ReactNode;
  /** kurze Zusatzangabe rechts in der Kopfzeile (z. B. „5 Messwerte“) */
  zusatz?: ReactNode;
  inhalt: ReactNode;
  /** zu Beginn offen (ohne gespeicherte Wahl) */
  offen?: boolean;
  /** bleibt unter der Kopfzeile sichtbar, solange der Abschnitt zugeklappt ist (z. B. Titel und Denkfrage einer zugeklappten Aufgabe) */
  vorschau?: ReactNode;
  /** Hochformat (Laborplatz): zu Beginn zugeklappt, damit die Bedienung Platz hat (die Vorschau bleibt sichtbar) */
  hochZu?: boolean;
  /** Hochformat (und Tablet quer, wenn das Level die Anzeige braucht): steht ganz vorn */
  hochVorn?: boolean;
}

const lies = (schluessel: string | undefined): string[] | null => {
  if (!schluessel) return null;
  try { const v = JSON.parse(localStorage.getItem(schluessel) ?? "null"); return Array.isArray(v) ? v.filter((x) => typeof x === "string") : null; } catch { return null; }
};

/** schliessen: Abschnitt von außen zuklappen; jede neue Nummer klappt ihn einmal zu (danach entscheidet wieder das Kind) */
export function Akkordeon({ abschnitte, art = "akkordeon", schluessel, className, schliessen, zeigen }: { abschnitte: AkkordeonAbschnitt[]; art?: "akkordeon" | "reiter"; schluessel?: string; className?: string; schliessen?: { id: string; nr: number }; /** Abschnitt von außen öffnen bzw. als Reiter wählen (neue Nummer = einmal zeigen) */ zeigen?: { id: string; nr: number } }) {
  const basis = useId();
  const [offen, setOffen] = useState<string[]>(() => lies(schluessel) ?? abschnitte.filter((a) => a.offen).map((a) => a.id));
  const [reiter, setReiter] = useState<string>(() => abschnitte.find((a) => a.offen)?.id ?? abschnitte[0]?.id ?? "");
  const schliessenNr = schliessen?.nr ?? 0;
  const schliessenId = schliessen?.id;
  // Beim Zuklappen von außen bleibt der Abschnitt darunter an seiner Stelle auf dem Bildschirm (nichts springt unter dem Finger weg)
  const wurzel = useRef<HTMLDivElement>(null);
  const anker = useRef<{ el: HTMLElement; top: number } | null>(null);
  useEffect(() => {
    if (!schliessenNr || !schliessenId) return;
    const abschnitt = wurzel.current?.querySelector<HTMLElement>(`[data-abschnitt="${schliessenId}"]`);
    const naechster = abschnitt?.nextElementSibling as HTMLElement | null;
    if (naechster) anker.current = { el: naechster, top: naechster.getBoundingClientRect().top };
    setOffen((alt) => alt.filter((x) => x !== schliessenId));
  }, [schliessenNr, schliessenId]);
  useLayoutEffect(() => {
    const a = anker.current;
    if (!a) return;
    anker.current = null;
    let scroller: HTMLElement | null = a.el.parentElement;
    while (scroller && !(scroller.scrollHeight > scroller.clientHeight && /auto|scroll/.test(getComputedStyle(scroller).overflowY))) scroller = scroller.parentElement;
    if (scroller) scroller.scrollTop += a.el.getBoundingClientRect().top - a.top;
  });
  const zeigenNr = zeigen?.nr ?? 0;
  const zeigenId = zeigen?.id;
  useEffect(() => {
    if (!zeigenNr || !zeigenId) return;
    setReiter(zeigenId);
    setOffen((alt) => (alt.includes(zeigenId) ? alt : [...alt, zeigenId]));
    // als Akkordeon: den Abschnitt ins Bild holen (nach dem Aufklappen)
    const t = window.setTimeout(() => wurzel.current?.querySelector<HTMLElement>(`[data-abschnitt="${zeigenId}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" }), 60);
    return () => window.clearTimeout(t);
  }, [zeigenNr, zeigenId]);
  const merke = (v: string[]) => { setOffen(v); if (schluessel) try { localStorage.setItem(schluessel, JSON.stringify(v)); } catch { /* privates Fenster */ } };

  if (art === "reiter") {
    const aktiv = abschnitte.find((a) => a.id === reiter) ?? abschnitte[0];
    const idx = abschnitte.findIndex((a) => a === aktiv);
    return (
      <div className={"reiter" + (className ? " " + className : "")}>
        <div className="reiter-leiste" role="tablist">
          {abschnitte.map((a, i) => (
            <button
              key={a.id} type="button" role="tab" id={`${basis}-t-${a.id}`} aria-controls={`${basis}-p-${a.id}`}
              aria-selected={a === aktiv} tabIndex={a === aktiv ? 0 : -1}
              className={"reiter-knopf" + (a === aktiv ? " aktiv" : "")}
              onClick={() => setReiter(a.id)}
              onKeyDown={(e) => {
                const n = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : null;
                if (n === null) return;
                const z = abschnitte[(n + abschnitte.length) % abschnitte.length]!;
                setReiter(z.id);
                document.getElementById(`${basis}-t-${z.id}`)?.focus();
              }}
            >
              {a.kurz ?? a.titel}{a.zusatz != null && <span className="reiter-zusatz">{a.zusatz}</span>}
            </button>
          ))}
        </div>
        {aktiv && <div className="reiter-inhalt" role="tabpanel" id={`${basis}-p-${aktiv.id}`} aria-labelledby={`${basis}-t-${aktiv.id}`} data-index={idx}>{aktiv.inhalt}</div>}
      </div>
    );
  }

  return (
    <div ref={wurzel} className={"akkordeon" + (className ? " " + className : "")}>
      {abschnitte.map((a) => {
        const auf = offen.includes(a.id);
        return (
          <section key={a.id} data-abschnitt={a.id} className={"akk-abschnitt" + (auf ? " offen" : "") + (a.hochVorn ? " akk-vorn" : "")}>
            <h2 className="akk-kopf">
              <button
                type="button" id={`${basis}-k-${a.id}`} aria-expanded={auf} aria-controls={`${basis}-i-${a.id}`}
                onClick={(e) => {
                  merke(auf ? offen.filter((x) => x !== a.id) : [...offen, a.id]);
                  // geöffneter Abschnitt am unteren Rand: ins Bild rollen (erst nach dem Aufklappen)
                  const abschnitt = e.currentTarget.closest("section");
                  if (!auf) window.setTimeout(() => abschnitt?.scrollIntoView({ block: "nearest", behavior: "smooth" }), 60);
                }}
              >
                <ChevronDown size={20} className="akk-pfeil" aria-hidden="true" />
                <span className="akk-titel">{a.titel}</span>
                {a.zusatz != null && <span className="akk-zusatz">{a.zusatz}</span>}
              </button>
            </h2>
            {!auf && a.vorschau != null && <div className="akk-vorschau">{a.vorschau}</div>}
            <div className="akk-inhalt" id={`${basis}-i-${a.id}`} role="region" aria-labelledby={`${basis}-k-${a.id}`} hidden={!auf}>{a.inhalt}</div>
          </section>
        );
      })}
    </div>
  );
}
