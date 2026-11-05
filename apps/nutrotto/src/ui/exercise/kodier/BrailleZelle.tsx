import { BRAILLE, BUCHSTABEN, punktNummern, type BraillePunkte } from "../../../content/kodier/codes";
import "./kodier.css";

export interface BrailleZelleProps {
  punkte: BraillePunkte;
  /** Mit `onChange` lassen sich die Punkte anklicken, und die Tasten 1 bis 6 schalten sie um. */
  onChange?: (punkte: BraillePunkte) => void;
  zeigeNummern?: boolean;
  breite?: number;
  beschriftung?: string;
  /** Größte erlaubte Breite als CSS-Wert (z. B. auf schmalen Handys); die Zelle schrumpft dann mit */
  maxBreite?: string;
}

/** Position der Punkte in der Zeichnung: Reihe für Reihe, links dann rechts (wie die Daten). */
const ORT = [
  [18, 16], [46, 16],
  [18, 44], [46, 44],
  [18, 72], [46, 72],
] as const;
/** Punktnummer (1 bis 6) zu jedem Eintrag der Daten: links oben nach unten 1 bis 3, rechts oben nach unten 4 bis 6 */
const NUMMER = [1, 4, 2, 5, 3, 6] as const;

/**
 * Eine Braille-Zelle mit sechs Punkten. Erhöhte Punkte sind groß und gefüllt, nicht erhöhte klein und blass (hell und dunkel
 * gelten für beide Farbschemata). Die Form unterscheidet sich, nicht nur die Farbe.
 */
export default function BrailleZelle({ punkte, onChange, zeigeNummern = true, breite = 64, beschriftung, maxBreite }: BrailleZelleProps) {
  const erhoeht = punktNummern(punkte);
  const beschreibung = `${beschriftung ? `${beschriftung}: ` : ""}${
    erhoeht.length ? `erhöhte Punkte ${erhoeht.join(", ")}` : "kein Punkt erhöht"
  }`;
  const umschalten = (i: number) => {
    if (!onChange) return;
    const neu = [...punkte] as unknown as [0 | 1, 0 | 1, 0 | 1, 0 | 1, 0 | 1, 0 | 1];
    neu[i] = neu[i] ? 0 : 1;
    onChange(neu);
  };
  return (
    <svg
      className={`kd-comp kd-braille${onChange ? " kd-braille--stellbar" : ""}`}
      viewBox="0 0 64 90"
      width={breite}
      height={(breite * 90) / 64}
      style={maxBreite ? { maxWidth: maxBreite, height: "auto" } : undefined}
      role={onChange ? "group" : "img"}
      aria-label={beschreibung}
      onKeyDown={(e) => {
        if (!onChange) return;
        const nummer = Number(e.key);
        if (nummer >= 1 && nummer <= 6) {
          e.preventDefault();
          umschalten(NUMMER.indexOf(nummer as 1 | 2 | 3 | 4 | 5 | 6));
        }
      }}
    >
      <rect x="2" y="2" width="60" height="86" rx="14" className="kd-braille__zelle" />
      {ORT.map(([x, y], i) => {
        const an = !!punkte[i];
        const punkt = (
          <>
            <circle cx={x} cy={y} r={onChange ? (an ? 10 : 9.5) : an ? 10 : zeigeNummern ? 8 : 3.6} className="kd-braille__punkt" data-erhoeht={an ? "ja" : "nein"} />
            {zeigeNummern && (
              <text x={x} y={y + 4} textAnchor="middle" className="kd-braille__nummer" data-erhoeht={an ? "ja" : "nein"}>
                {NUMMER[i]}
              </text>
            )}
          </>
        );
        return onChange ? (
          <g
            key={i}
            role="button"
            tabIndex={0}
            aria-pressed={an}
            aria-label={`Punkt ${NUMMER[i]}, ${an ? "erhöht" : "nicht erhöht"}`}
            className="kd-braille__griff"
            onClick={() => umschalten(i)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                umschalten(i);
              }
            }}
          >
            <circle cx={x} cy={y} r="14" className="kd-braille__trefferflaeche" />
            {punkt}
          </g>
        ) : (
          <g key={i}>{punkt}</g>
        );
      })}
    </svg>
  );
}

/** Mehrere Zellen nebeneinander, z. B. ein Wort. */
export function BrailleZeile({ folge, breite = 52, zeigeNummern }: { folge: readonly BraillePunkte[]; breite?: number; zeigeNummern?: boolean }) {
  return (
    <div className="kd-comp kd-braille-zeile" role="group" aria-label={`Braille-Schrift, ${folge.length} Zeichen`}>
      {folge.map((p, i) => (
        <BrailleZelle
          key={i}
          punkte={p}
          breite={breite}
          zeigeNummern={zeigeNummern}
          // fünf Zellen sollen auch auf einem schmalen Handy in einer Reihe stehen
          maxBreite={`calc((100vw - 72px - ${(folge.length - 1) * 8}px) / ${folge.length})`}
          beschriftung={`Zeichen ${i + 1}`}
        />
      ))}
    </div>
  );
}

/** Die Tafel A bis Z zum Nachsehen. */
export function BrailleTafel() {
  return (
    <div className="kd-comp kd-tafel kd-tafel--braille" role="list" aria-label="Braille-Schrift, Buchstaben A bis Z">
      {BUCHSTABEN.map((z) => (
        <figure key={z} role="listitem" className="kd-tafel__zelle">
          <BrailleZelle punkte={BRAILLE[z]} breite={48} zeigeNummern={false} beschriftung={z} />
          <figcaption className="kd-tafel__name">{z}</figcaption>
        </figure>
      ))}
    </div>
  );
}
