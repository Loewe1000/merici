import { useState, type KeyboardEvent, type ReactNode } from "react";
import {
  Calculator,
  Check,
  Keyboard,
  Lightbulb,
  Link2,
  MousePointerClick,
  Search,
  TextCursorInput,
  ToggleRight,
} from "lucide-react";
import { FORMAT_NAMEN, type Format } from "../../../content/kodier/aufgaben";
import "./kodier.css";
import "./aufgabe.css";

const FORMAT_ICON: Readonly<Record<Format, typeof Check>> = {
  Z: Link2,
  E: ToggleRight,
  T: Keyboard,
  F: Search,
  S: MousePointerClick,
  R: Calculator,
  B: TextCursorInput,
  P: Check,
};

/** Die Aufgabenart als kurzer Hinweis an das Kind („Wähle aus“), nicht als Fachwort. */
const FORMAT_HINWEIS: Readonly<Record<Format, string>> = {
  Z: "Ordne zu",
  E: "Stelle ein",
  T: "Tippe ein",
  F: "Finde den Fehler",
  S: "Wähle aus",
  R: "Rechne",
  B: "Fülle die Lücken",
  P: "Programmiere",
};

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
 * Der Rahmen jeder Aufgabe der Codierwerkstatt: Kopf mit Weg und Format, links die **Bühne** (das Gerät oder der Reiz),
 * rechts Titel, Auftrag und Antwort, unten die **Leiste** mit Rückmeldung und „Prüfen“. Drei Tipps decken sich
 * nacheinander auf. Nach dem Lösen (oder nach dem letzten Fehlversuch) steht der Lösungsweg da. Das „Weiter“ gehört
 * zum Player der Plattform. Ist der Rahmen schmal (Handy, Spalte), liegt die Bühne über dem Auftrag.
 */
/** „Hex-Code“, „Hex-Farbcode“: Der Bindestrich ist geschützt, so trennt eine Zeile nie hinter „Hex-“. */
const schutz = (t: string) => t.replace(/(Hex|Braille|Morse|RGB)-(?=[A-Za-zÄÖÜäöü])/g, "$1\u2011");

export default function KodierAufgabe(props: KodierAufgabeProps) {
  const { format, rueckmeldung, pruefbar } = props;
  const [tippStufe, setTippStufe] = useState<0 | 1 | 2 | 3>(props.startTipp ?? 0);
  const Icon = FORMAT_ICON[format];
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
  return (
    <article
      className="kd-aufgabe kd-comp"
      data-format={format}
      aria-labelledby={`kd-titel-${props.kompetenz.replace(/[^a-z0-9]+/gi, "-")}-${format}`}
      onKeyDown={tasteEnter}
    >
      <header className="kd-aufgabe__kopf">
        <p className="kd-aufgabe__weg">
          {/* Das › hängt mit festem Leerzeichen am Ende der Station: Es steht nie am Zeilenanfang */}
          <span>
            {props.station}
            {"\u00a0"}
            <span aria-hidden="true">›</span>
          </span>
          <span>{props.kompetenz}</span>
        </p>
        <span className="kd-aufgabe__format" title={`Aufgabenart: ${FORMAT_NAMEN[format]}`}>
          <Icon size={16} aria-hidden="true" />
          {FORMAT_HINWEIS[format]}
        </span>
      </header>

      <div className="kd-aufgabe__koerper" data-buehne={props.buehne ? "ja" : "nein"} data-anordnung={props.anordnung ?? "nebeneinander"}>
        {/* Reihenfolge im DOM: Auftrag, Bühne, Antwort. Nebeneinander stellt das Raster die Bühne links neben beide Teile. */}
        <section className="kd-aufgabe__auftragsteil">
          <h2 id={`kd-titel-${props.kompetenz.replace(/[^a-z0-9]+/gi, "-")}-${format}`} className="kd-aufgabe__titel">
            {schutz(props.titel)}
          </h2>
          <p className="kd-aufgabe__auftrag">{schutz(props.auftrag)}</p>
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
          <div className="kd-tipps">
            {tippStufe > 0 && (
              <ol className="kd-tipps__liste" aria-label="Tipps">
                {props.tipps.slice(0, tippStufe).map((t, i) => (
                  <li key={i} className="kd-tipp">
                    <Lightbulb size={16} aria-hidden="true" />
                    <span>
                      <strong>Tipp {i + 1}:</strong> {t}
                    </span>
                  </li>
                ))}
              </ol>
            )}
            {!fertig && tippStufe < 3 && (
              tippGesperrt ? (
                <p className="kd-klein">Tipp 3 gibt es nach dem ersten Versuch.</p>
              ) : (
                <button type="button" className="kd-knopf kd-knopf--leise" onClick={mehrTipp}>
                  <Lightbulb size={16} aria-hidden="true" />
                  {tippStufe === 0 ? "Ich brauche einen Tipp" : "Noch ein Tipp"}
                </button>
              )
            )}
          </div>
          {fertig && props.rueckschau}
          {fertig &&
            (props.loesung ?? (
              <div className="kd-erklaerung" role="note">
                <strong>So geht es:</strong> {props.erklaerung}
                {props.abschluss && <div className="kd-erklaerung__bild">{props.abschluss}</div>}
              </div>
            ))}
        </section>
      </div>

      <footer className="kd-dock" data-stand={rueckmeldung.stand}>
        <p className="kd-dock__text" role="status" aria-live="polite">
          {rueckmeldung.stand === "richtig" && <Check size={20} aria-hidden="true" />}
          {rueckmeldung.text}
        </p>
        {!fertig && !props.ohnePruefknopf && (
          <button type="button" className="button primary big kd-pruefen" disabled={!pruefbar} onClick={props.onPruefen}>
            Prüfen
          </button>
        )}
      </footer>
    </article>
  );
}
