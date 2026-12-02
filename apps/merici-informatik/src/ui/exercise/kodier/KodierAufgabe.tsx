import { createContext, useContext, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Lightbulb } from "lucide-react";
import { HelpBar, type HelpTab } from "@schule/kern/src/ui/kit/HelpBar";
import { TONE_ICON, type Tone } from "@schule/kern/src/ui/kit/DockStatus";
import type { ExerciseHost } from "@schule/kern/src/ui/player/types";
import type { Format, Info } from "../../../content/kodier/aufgaben";
import InfoKasten from "./Info";
import "./kodier.css";
import "./aufgabe.css";
import "./bausteine.css";

/** Der Rahmen der Runde (Kern) für die Aufgabe: Prüfen und Rückmeldung stehen im Bereich unten des Rahmens, wie in Mathe. Ohne Rahmen (Rückschau, Vorschau) gibt es keine Leiste. */
export const KodierHostContext = createContext<ExerciseHost | null>(null);

export type Stand = "offen" | "nochmal" | "richtig" | "gescheitert";

export interface Rueckmeldung {
  stand: Stand;
  /** Der Satz in der Leiste; bei „offen“ leer */
  text?: string;
}

export interface KodierAufgabeProps {
  format: Format;
  station: string;
  kompetenz: string;
  titel: string;
  auftrag: string;
  /** Erarbeitung: Info-Kasten über dem Auftrag */
  info?: Info;
  /** Kurzer Hinweis unter dem Auftrag, wenn die Art der Antwort sonst nicht klar ist (z. B. „Wähle alle richtigen aus“) */
  formatHinweis?: string;
  /** Regel oder Verfahren als nummerierte Schritte unter dem Auftrag */
  regel?: { titel: string; schritte: readonly string[] };
  tipps: readonly [string, string, string];
  /** Was nach dem Lösen steht */
  erklaerung: string;
  /** Die Bühne: Gerät oder Reiz, links (oben auf dem Handy) */
  buehne?: ReactNode;
  /** Kurze Beschriftung über der Bühne („Das Wort:“), damit klar ist, was dort steht */
  buehneLabel?: string;
  /** „untereinander“: Auftrag oben, Bühne in voller Breite darunter, dann die Antwort (für breite Geräte wie Stellentafel,
   *  Rechenfeld, Programme). Standard „nebeneinander“: auf breiten Bildschirmen Bühne links, Auftrag und Antwort rechts. */
  anordnung?: "nebeneinander" | "untereinander";
  /** Antwortbereich unter dem Auftrag */
  children?: ReactNode;
  /** Weitere Hilfe unter dem Auftrag, z. B. eine einklappbare Tafel */
  hilfe?: ReactNode;
  rueckmeldung: Rueckmeldung;
  /** Ob „Prüfen“ schon möglich ist */
  pruefbar: boolean;
  onPruefen: () => void;
  /** Format P: Das Programmierfeld hat seinen eigenen Knopf, hier gibt es kein „Prüfen“. */
  ohnePruefknopf?: boolean;
  /** Zusätzliche Anschauung im grünen Kasten nach dem Lösen (z. B. die gemischte Farbe) */
  abschluss?: ReactNode;
  /** Der gelöste Weg als kurze, sichtbare Schritte; ersetzt den langen Erklärungstext. */
  loesung?: ReactNode;
  /** Tippstufe, mit der die Aufgabe beginnt (1 bei „Mit Tipp“) */
  startTipp?: 0 | 1;
  /** Rückschau: Zeile über dem Lösungsweg (Ergebnis, Eingabe) */
  rueckschau?: ReactNode;
  /** Nur ansehen (Rückschau): kein Prüfen, die Lösung steht da */
  nurLesen?: boolean;
  /** Wird bei jedem Aufdecken eines Tipps gemeldet (Stufe 1 bis 3) */
  onTipp?: (stufe: 1 | 2 | 3) => void;
  /** Nach einem Fehlversuch bleibt der dritte Tipp verfügbar, auch wenn die Antwort geändert wird. */
  hatFehlversuch?: boolean;
}

/**
 * Die Aufgabe der Codierwerkstatt, gebaut wie eine Übung in Mathe: eine Karte (step-box) mit Titel und Auftrag, links die
 * **Bühne** (das Gerät oder der Reiz), rechts Auftrag und Antwort, darunter die Hilfe-Leiste (Tipp, danach Lösungsweg).
 * „Prüfen“ und die Rückmeldung stehen im Bereich unten des Rahmens (host.setDock), das „Weiter“ gehört ebenfalls dem Rahmen.
 * Drei Tipps decken sich nacheinander auf, Tipp 3 erst nach einem Versuch. Nach dem Lösen (oder nach dem letzten
 * Fehlversuch) steht der Lösungsweg da. Ist die Karte schmal (Handy, Spalte), liegt die Bühne über dem Auftrag.
 */
/** „Hex-Code“, „Hex-Farbcode“: Der Bindestrich ist geschützt, so trennt eine Zeile nie hinter „Hex-“. */
const schutz = (t: string) => t.replace(/(Hex|Braille|Morse|RGB)-(?=[A-Za-zÄÖÜäöü])/g, "$1\u2011");

/** Ton der Rückmeldung in der Leiste unten (gleiche Farben und Zeichen wie in Mathe) */
const STAND_TON: Readonly<Record<Stand, Tone>> = { offen: "info", nochmal: "error", richtig: "good", gescheitert: "solution" };

export default function KodierAufgabe(props: KodierAufgabeProps) {
  const { format, rueckmeldung, pruefbar } = props;
  const host = useContext(KodierHostContext);
  const hostRef = useRef(host);
  hostRef.current = host;
  const [tippStufe, setTippStufe] = useState<0 | 1 | 2 | 3>(props.startTipp ?? 0);
  // Gewählter Reiter der Hilfe-Leiste; gilt nur, solange sich „fertig“ nicht ändert (danach gilt wieder der Standard)
  const [wahl, setWahl] = useState<{ fertig: boolean; id: string | null } | null>(props.startTipp ? { fertig: false, id: "hint" } : null);
  const gerichtet = rueckmeldung.stand === "richtig";
  // Fertig: richtig gelöst oder nach allen Versuchen (zwei, bei Programmen drei) nicht gelöst. Dann steht der Lösungsweg da; „Weiter“ gehört dem Player.
  const fertig = gerichtet || rueckmeldung.stand === "gescheitert" || !!props.nurLesen;
  const naechsterTipp = (tippStufe + 1) as 1 | 2 | 3;
  // Der dritte Tipp ist der stärkste. Er erscheint erst nach einem eigenen Versuch.
  const tippGesperrt = naechsterTipp === 3 && !props.hatFehlversuch && rueckmeldung.stand !== "nochmal";
  const mehrTipp = () => {
    if (tippStufe < 3 && !tippGesperrt) {
      setTippStufe(naechsterTipp);
      props.onTipp?.(naechsterTipp);
    }
  };
  const pruefen = () => {
    if (fertig || !pruefbar) return;
    props.onPruefen();
  };
  // Enter prüft, wenn der Fokus in einem Eingabefeld steht. Knöpfe behalten ihr eigenes Enter (auswählen, schalten);
  // im Programmeditor bleibt Enter ein Zeilenumbruch. Im Rechenfeld springt Enter zuerst zum nächsten Feld.
  const tasteEnter = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key !== "Enter" || e.defaultPrevented) return;
    const ziel = e.target as HTMLElement;
    if (ziel.closest("textarea, button, a, select, [role='button'], [contenteditable='true']")) return;
    if (fertig || !pruefbar) return;
    e.preventDefault();
    props.onPruefen();
  };

  // Bereich unten im Rahmen: Rückmeldung links, „Prüfen“ rechts (wie in Mathe). Nach dem Ende übernimmt der Rahmen den Hauptknopf.
  const ton = STAND_TON[rueckmeldung.stand];
  const TonIcon = TONE_ICON[ton];
  const statusText = rueckmeldung.text;
  useLayoutEffect(() => {
    if (!host) return;
    host.setDock({
      status: (
        <div className={"dock-status kd-status" + (statusText ? " tone-" + ton : "")} role="status" aria-live="polite">
          {statusText && (
            <>
              <TonIcon className="dock-icon" size={22} aria-hidden="true" />
              <span className="dock-text">{statusText}</span>
            </>
          )}
        </div>
      ),
      primary: props.ohnePruefknopf ? null : { label: "Prüfen", onClick: pruefen, ariaDisabled: !pruefbar },
      ariaLabel: "Prüfen",
    });
  });
  useLayoutEffect(() => () => hostRef.current?.setDock(null), []);

  // Hilfe-Leiste unter den Feldern: Tipp (drei Stufen), nach dem Ende auch der Lösungsweg
  const reiter: HelpTab[] = [
    ...(!fertig || tippStufe > 0 ? [{ id: "hint", label: "Tipp" }] : []),
    ...(fertig ? [{ id: "way", label: "Lösungsweg" }] : []),
  ];
  const standard = fertig ? "way" : null;
  const gewaehlt = wahl && wahl.fertig === fertig ? wahl.id : standard;
  const offen = gewaehlt !== null && reiter.some((r) => r.id === gewaehlt) ? gewaehlt : null;
  const waehle = (id: string | null) => {
    setWahl({ fertig, id });
    if (id === "hint" && tippStufe === 0) mehrTipp();
  };
  const titelId = `kd-titel-${props.kompetenz.replace(/[^a-z0-9]+/gi, "-")}-${format}`;
  const hilfeInhalt =
    offen === "hint" ? (
      <>
        {props.tipps.slice(0, Math.max(tippStufe, 1)).map((t, i) => (
          <p key={i} className="note-line hint">
            <Lightbulb size={20} aria-hidden="true" />
            <span className="hint-body">
              <span>
                <strong>Tipp {i + 1}:</strong> {t}
              </span>
            </span>
          </p>
        ))}
        {!fertig && tippStufe < 3 &&
          (tippGesperrt ? (
            <p className="kd-klein">Tipp 3 gibt es nach dem ersten Versuch.</p>
          ) : (
            <button type="button" className="link-button hint-more" onClick={mehrTipp} data-keep-enter>
              Noch ein Tipp
            </button>
          ))}
      </>
    ) : offen === "way" ? (
      props.loesung ?? (
        <div className="kd-erklaerung" role="note">
          <strong>So geht es:</strong> {props.erklaerung}
          {props.abschluss && <div className="kd-erklaerung__bild">{props.abschluss}</div>}
        </div>
      )
    ) : null;

  return (
    <article
      className="step-box current kd-aufgabe kd-comp"
      data-format={format}
      aria-labelledby={titelId}
      onKeyDown={tasteEnter}
    >
      <div className="step-head">
        <h1 id={titelId} className="step-instruction kd-aufgabe__titel">
          {schutz(props.titel)}
        </h1>
      </div>

      <div className="kd-aufgabe__koerper" data-buehne={props.buehne ? "ja" : "nein"} data-anordnung={props.anordnung ?? "nebeneinander"}>
        {/* Reihenfolge im DOM: Auftrag, Bühne, Antwort. Nebeneinander stellt das Raster die Bühne links neben beide Teile. */}
        <section className="kd-aufgabe__auftragsteil">
          {props.info && <InfoKasten info={props.info} />}
          <p className="kd-aufgabe__auftrag">{schutz(props.auftrag)}</p>
          {props.formatHinweis && <p className="kd-klein kd-aufgabe__formathinweis">{props.formatHinweis}</p>}
          {props.regel && (
            <section className="kd-regel" aria-label={props.regel.titel}>
              <p className="kd-regel__titel">{props.regel.titel}</p>
              {props.regel.schritte.length === 1 ? (
                <p className="kd-regel__einzel">{props.regel.schritte[0]}</p>
              ) : (
                <ol className="kd-regel__schritte">
                  {props.regel.schritte.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ol>
              )}
            </section>
          )}
        </section>
        {props.buehne && (
          <section className="kd-aufgabe__buehne" aria-label={props.buehneLabel ? props.buehneLabel.replace(/:$/, "") : "Bühne"}>
            {props.buehneLabel && <p className="kd-aufgabe__buehnelabel">{props.buehneLabel}</p>}
            {props.buehne}
          </section>
        )}
        <section className="kd-aufgabe__antwort">
          {/* Erst die Antwort, dann die Tafel zum Nachsehen: Die Antwortknöpfe sollen ohne Scrollen sichtbar sein. */}
          {props.children}
          {props.hilfe}
          {fertig && props.rueckschau}
          {reiter.length > 0 && (
            <HelpBar tabs={reiter} selected={offen} onSelect={waehle} label="Hilfe zu dieser Aufgabe" collapsible panelId="kd-hilfe">
              {hilfeInhalt}
            </HelpBar>
          )}
        </section>
      </div>
    </article>
  );
}
