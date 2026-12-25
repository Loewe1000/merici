// Rahmen aller Kurs-Level: links ein großes Bild mit Reitern darüber und den Reglern direkt darunter, rechts nur der aktuelle Schritt mit einem Hauptknopf.
// Seltenes (Beschriftungen, Schemabild, Ansichten, feste Einstellungen, Gerätedaten) steht unter „Mehr“. Hochkant: Bild, Regler, Aufgabe untereinander.
// Der Rahmen ordnet nur an; was darin steht, liefern SimPlayer (Bild, Regler) und LevelAnsicht (Schritte, Aufgabe, Knöpfe).
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, ChevronLeft, MoreHorizontal } from "lucide-react";
import "./rahmen.css";

export interface RahmenBild { id: string; name: string }
export interface RahmenSchritt { titel: string; stand: "fertig" | "da" | "offen"; erreichbar: boolean }

export function KursRahmen({ titel, zurueck, vorschau, mehr, bilder, bild, onBild, flaeche, leiste, schritte, schrittNr = 0, onSchritt, inhalt, meldung, fuss }: {
  titel: string;
  zurueck?: { href: string; text: string };
  /** Hinweis für Lehrkräfte neben dem Titel */
  vorschau?: string;
  /** Inhalt des Menüs „Mehr“; `zu` schließt es */
  mehr: (zu: () => void) => ReactNode;
  bilder: RahmenBild[];
  bild: string;
  onBild: (id: string) => void;
  flaeche: ReactNode;
  leiste: ReactNode;
  schritte?: RahmenSchritt[];
  schrittNr?: number;
  onSchritt?: (i: number) => void;
  inhalt: ReactNode;
  /** kurze Rückmeldung über dem Hauptknopf */
  meldung?: ReactNode;
  fuss?: ReactNode;
}) {
  const [auf, setAuf] = useState(false);
  const menue = useRef<HTMLDivElement>(null);
  const knopf = useRef<HTMLButtonElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const reiter = useRef<HTMLDivElement>(null);
  useEffect(() => {
    document.documentElement.classList.add("kr-offen");
    return () => document.documentElement.classList.remove("kr-offen");
  }, []);
  useEffect(() => {
    if (!auf) return;
    const aussen = (e: PointerEvent) => { const t = e.target as Node; if (!menue.current?.contains(t) && !knopf.current?.contains(t)) setAuf(false); };
    const taste = (e: KeyboardEvent) => { if (e.key === "Escape") { setAuf(false); knopf.current?.focus(); } };
    document.addEventListener("pointerdown", aussen, true);
    document.addEventListener("keydown", taste);
    return () => { document.removeEventListener("pointerdown", aussen, true); document.removeEventListener("keydown", taste); };
  }, [auf]);
  // Neuer Schritt: von oben lesen; der Fokus geht zum Text (Bildschirmleser lesen ihn vor)
  const vorher = useRef(schrittNr);
  useEffect(() => {
    if (vorher.current === schrittNr) return;
    vorher.current = schrittNr;
    if (text.current) { text.current.scrollTop = 0; text.current.focus({ preventScroll: true }); }
  }, [schrittNr]);
  // Hochkant sind lange Reiterleisten breiter als der Bildschirm: der gewählte Reiter bleibt sichtbar
  useEffect(() => { reiter.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest", inline: "nearest" }); }, [bild]);
  const pfeil = (e: React.KeyboardEvent) => {
    const i = bilder.findIndex((b) => b.id === bild), d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const n = (i + d + bilder.length) % bilder.length;
    onBild(bilder[n]!.id);
    (reiter.current?.children[n] as HTMLElement | undefined)?.focus();
  };
  return (
    <div className="kursrahmen">
      <header className="kr-kopf">
        {zurueck && <a className="kr-kopfknopf" href={zurueck.href}><ChevronLeft size={20} aria-hidden="true" />{zurueck.text}</a>}
        <h1>{titel}</h1>
        {vorschau && <span className="kr-vorschau" title={vorschau}>Vorschau</span>}
        <button ref={knopf} type="button" className="kr-kopfknopf" aria-expanded={auf} onClick={() => setAuf(!auf)}><MoreHorizontal size={20} aria-hidden="true" />Mehr</button>
      </header>
      {auf && <div ref={menue} className="kr-mehr" role="group" aria-label="Mehr">{mehr(() => setAuf(false))}</div>}
      <div className="kr-bild">
        {bilder.length > 1 && (
          <div ref={reiter} className="kr-reiter" role="tablist" aria-label="Bild wählen" onKeyDown={pfeil}>
            {bilder.map((b) => <button key={b.id} type="button" role="tab" aria-selected={b.id === bild} tabIndex={b.id === bild ? 0 : -1} onClick={() => onBild(b.id)}>{b.name}</button>)}
          </div>
        )}
        {flaeche}
      </div>
      <div className="kr-leiste">{leiste}</div>
      <section className="kr-aufgabe" aria-label="Aufgabe">
        {!!schritte?.length && (
          <ol className={"kr-schritte" + (schritte.length > 4 ? " viele" : "")}>
            {schritte.map((s, i) => (
              <li key={i}>
                <button type="button" className={s.stand} disabled={!s.erreichbar} aria-current={s.stand === "da" ? "step" : undefined} onClick={() => onSchritt?.(i)}>
                  {s.stand === "fertig" && <Check size={15} strokeWidth={3} aria-label="fertig:" />}<span>{s.titel}</span>
                </button>
              </li>
            ))}
          </ol>
        )}
        <div className="kr-inhalt" ref={text} tabIndex={-1}>{inhalt}</div>
        <div className="kr-meldung" role="status" aria-live="polite">{meldung}</div>
        {fuss && <div className="kr-fuss">{fuss}</div>}
      </section>
    </div>
  );
}
