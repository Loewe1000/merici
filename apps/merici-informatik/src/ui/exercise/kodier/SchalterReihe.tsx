import { useId } from "react";
import "./kodier.css";
import "./zahlen.css";

/** Eine Glühlampe als Zeichnung: aus = graues Glas, an = warmes Licht mit Schein. Die Farbe ist nie allein (Text steht dabei). */
export function Gluehlampe({ an, klein }: { an: boolean; klein?: boolean }) {
  return (
    <svg
      className={`kd-lampe${klein ? " kd-lampe--klein" : ""}`}
      data-an={an ? "ja" : "nein"}
      viewBox="0 0 48 64"
      aria-hidden="true"
    >
      <circle className="kd-lampe__schein" cx="24" cy="24" r="23" />
      <path className="kd-lampe__glas" d="M24 4a16 16 0 0 1 9.5 28.9V38H14.5v-5.1A16 16 0 0 1 24 4z" />
      <path className="kd-lampe__faden" d="M18.5 38V29l5.5-6 5.5 6v9" />
      <rect className="kd-lampe__sockel" x="15" y="38" width="18" height="14" rx="3" />
      <path className="kd-lampe__gewinde" d="M15.5 43.5h17M15.5 48h17" />
    </svg>
  );
}

export interface SchalterReiheProps {
  /** Der Zustand, links das größte Bit */
  bits: readonly number[];
  /** Fehlt `onChange`, ist die Reihe nur zum Ansehen. */
  onChange?: (bits: number[]) => void;
  zeigeStellenwerte?: boolean;
  zeigeLampen?: boolean;
  /** Die große Dezimalanzeige */
  zeigeDezimal?: boolean;
  /** Die Rechnung „128 + 32 + 4 = 164“ */
  zeigeSumme?: boolean;
  /** Stellen, die kurz hervorgehoben werden (z. B. Fehler) */
  markiert?: readonly number[];
  /** Blasse Zielzahl neben der Anzeige */
  ziel?: number;
  /** Ziel groß über der Reihe zeigen (ohne laufende Dezimalanzeige) */
  zielGross?: boolean;
  /** Die Bit-Ziffern unter den Lampen groß und betont zeigen */
  bitsGross?: boolean;
  /** „Noch n bis zum Ziel“ zeigen (nur mit `ziel`); in Übungen aus, weil es sonst zum Zahlenraten einlädt */
  zeigeAbstand?: boolean;
  /** Nur zum Lesen: Die Schalterkörper entfallen, es bleiben Stellenwert, Lampe und Bit. Sonst tippen Kinder auf Schalter, die nichts tun. */
  reineAnzeige?: boolean;
  /** Sprechender Name für Screenreader */
  beschriftung?: string;
}

export const stellenwert = (stellen: number, index: number) => 2 ** (stellen - 1 - index);

/** Schalterreihe mit Glühlampen: jeder Schalter ist ein Bit, darüber steht sein Stellenwert. */
export default function SchalterReihe({
  bits,
  onChange,
  zeigeStellenwerte = true,
  zeigeLampen = true,
  zeigeDezimal = true,
  zeigeSumme = false,
  markiert = [],
  ziel,
  zielGross = false,
  bitsGross = false,
  zeigeAbstand = true,
  reineAnzeige = false,
  beschriftung = "Schalterreihe",
}: SchalterReiheProps) {
  const uid = useId().replace(/:/g, "");
  const n = bits.length;
  const wert = bits.reduce((s, b, i) => s + (b ? stellenwert(n, i) : 0), 0);
  const aktive = bits.flatMap((b, i) => (b ? [stellenwert(n, i)] : []));
  const umschalten = (i: number) => {
    if (!onChange) return;
    const neu = [...bits];
    neu[i] = neu[i] ? 0 : 1;
    onChange(neu);
  };
  return (
    <figure className={`kd-comp kd-schalter-reihe${reineAnzeige ? " kd-schalter-reihe--anzeige" : ""}`} aria-label={beschriftung}>
      {zielGross && ziel !== undefined && (
        <div className="kd-zielanzeige" role="img" aria-label={`Ziel: ${ziel}`}>
          <span className="kd-zielanzeige__label">Ziel</span>
          <strong className="kd-zielanzeige__zahl kd-num">{ziel}</strong>
        </div>
      )}
      <div className="kd-schalter-reihe__spalten" role="group" aria-label={beschriftung}>
        {bits.map((bit, i) => {
          const w = stellenwert(n, i);
          const an = !!bit;
          return (
            <div
              key={i}
              className="kd-schalter-spalte"
              data-markiert={markiert.includes(i) ? "ja" : undefined}
            >
              {zeigeStellenwerte && <span className="kd-schalter-spalte__wert kd-num">{w}</span>}
              {zeigeLampen && <Gluehlampe an={an} />}
              {reineAnzeige ? (
                <span className="kd-visually-hidden">{`Stelle ${i + 1} von ${n}, Stellenwert ${w}: ${bit}`}</span>
              ) : (
              <button
                type="button"
                role="switch"
                aria-checked={an}
                aria-label={`Schalter ${i + 1} von ${n}, Stellenwert ${w}, ${an ? "an" : "aus"}`}
                className="kd-schalter"
                data-an={an ? "ja" : "nein"}
                disabled={!onChange}
                onClick={() => umschalten(i)}
              >
                <span className="kd-schalter__knopf" />
              </button>
              )}
              <span
                className="kd-schalter-spalte__bit kd-num"
                data-gross={bitsGross ? "ja" : undefined}
                data-an={an ? "ja" : "nein"}
                aria-hidden="true"
              >
                {bit}
              </span>
            </div>
          );
        })}
      </div>
      {(zeigeDezimal || zeigeSumme) && (
        <figcaption className="kd-schalter-reihe__anzeige">
          {zeigeSumme && (
            <span className="kd-schalter-reihe__summe kd-num" id={`${uid}-summe`}>
              {aktive.length ? `${aktive.join(" + ")} = ${wert}` : "nichts an = 0"}
            </span>
          )}
          {zeigeDezimal && (
            <span className="kd-anzeige" aria-hidden="true">
              <span className="kd-anzeige__zahl kd-num">{wert}</span>
              {ziel !== undefined && (
                <span className="kd-anzeige__ziel kd-num">
                  Ziel: <strong>{ziel}</strong>
                </span>
              )}
            </span>
          )}
          {zeigeDezimal && ziel !== undefined && zeigeAbstand && (
            <span className="kd-schalter-reihe__abstand" data-genau={wert === ziel ? "ja" : "nein"}>
              {wert === ziel ? "✓ Genau getroffen" : wert < ziel ? `Noch ${ziel - wert} bis zum Ziel` : `${wert - ziel} zu viel`}
            </span>
          )}
          <span className="kd-visually-hidden" role="status" aria-live="polite">
            {`Anzeige ${wert}${ziel !== undefined ? `, Ziel ${ziel}` : ""}${
              ziel !== undefined && zeigeAbstand ? (wert === ziel ? ", genau getroffen" : wert < ziel ? `, noch ${ziel - wert} bis zum Ziel` : `, ${wert - ziel} zu viel`) : ""
            }`}
          </span>
        </figcaption>
      )}
    </figure>
  );
}
