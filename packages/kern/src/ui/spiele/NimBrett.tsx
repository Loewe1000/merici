// Brett für Nim auf dem Zahlenstrahl: Zielstelle antippen, darunter die Züge als Rechnungen („−15 + 3 = −12“).
import { useState } from "react";
import { zahlText, zugRechnung, type NimStand, type NimZug } from "../../spiele/nim";
import type { Partie } from "./partie";

const BREITE = 640;
const RAND = 28;

export function NimBrett({ partie }: { partie: Partie<NimStand, NimZug> }) {
  const { stand, sitz, amZug, sieger, gegner } = partie;
  const [meldung, setMeldung] = useState<string | null>(null);
  const [sendet, setSendet] = useState(false);
  const von = stand.start;
  const bis = stand.ziel;
  const n = bis - von;
  const x = (v: number) => RAND + ((v - von) / n) * (BREITE - 2 * RAND);
  const ichDran = amZug === sitz && !sendet;
  // Beschriftung nur an jeder fünften Stelle und am Ziel: die Stelle finden ist Teil des Spiels
  const beschriftet = (v: number) => v === bis || v === 0 || v % 5 === 0;

  const tippen = async (v: number) => {
    if (!ichDran) return;
    setSendet(true);
    const fehler = await partie.zug({ nach: v });
    setSendet(false);
    setMeldung(fehler);
  };

  const status = sieger !== null
    ? (sieger === sitz ? "Gewonnen! Du hast genau das Ziel erreicht." : `${gross(gegner)} hat das Ziel erreicht.`)
    : amZug === sitz ? `Du bist dran. Ziehe um ${stand.schritte.join(", ").replace(/, (\d+)$/, " oder $1")} nach rechts: Tippe die Stelle an.`
      : `${gross(gegner)} ist dran …`;

  return (
    <div className="spiel-nim">
      <p className={"spiel-status" + (sieger !== null ? (sieger === sitz ? " gut" : " schlecht") : "")} aria-live="polite">{status}</p>
      <div className="spiel-zahlenstrahl">
        <svg viewBox={`0 -6 ${BREITE} 116`} role="group" aria-label={`Zahlenstrahl von ${zahlText(von)} bis ${zahlText(bis)}, die Figur steht bei ${zahlText(stand.pos)}`}>
          <line x1={RAND - 14} x2={BREITE - RAND + 14} y1={60} y2={60} className="strahl" />
          {Array.from({ length: n + 1 }, (_, i) => von + i).map((v) => {
            const moeglich = ichDran && v > stand.pos && stand.schritte.includes(v - stand.pos);
            return (
              <g key={v} className={"stelle" + (ichDran && v > stand.pos ? " frei" : "")} onClick={() => void tippen(v)}>
                <rect x={x(v) - 12} y={30} width={24} height={60} className="treffer" />
                <line x1={x(v)} x2={x(v)} y1={beschriftet(v) ? 50 : 54} y2={beschriftet(v) ? 70 : 66} className={v === bis ? "ziel-strich" : "strich"} />
                {beschriftet(v) && <text x={x(v)} y={92} textAnchor="middle" className={"zahl" + (v === bis ? " ziel" : "")}>{zahlText(v)}</text>}
                {/* „moeglich“ nur für Bildschirmleser (die Augen sollen die Stelle selbst finden) */}
                {moeglich && <title>{zahlText(v)}</title>}
              </g>
            );
          })}
          <g className="figur" style={{ transform: `translateX(${x(stand.pos)}px)` }} aria-hidden="true">
            <circle cx={0} cy={34} r={13} />
            <path d="M -6 47 L 0 57 L 6 47 Z" />
          </g>
          <text x={x(bis)} y={12} textAnchor="middle" className="ziel-fahne" aria-hidden="true">Ziel</text>
        </svg>
      </div>
      {meldung && <p className="spiel-meldung" role="alert">{meldung}</p>}
      {stand.verlauf.length > 0 && (
        <ol className="spiel-verlauf">
          {stand.verlauf.map((z, i) => (
            <li key={i} className={z.sitz === sitz ? "ich" : "andere"}><span>{z.sitz === sitz ? "Du" : gross(gegner)}</span> {zugRechnung(z.von, z.nach)}</li>
          ))}
        </ol>
      )}
    </div>
  );
}

const gross = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
