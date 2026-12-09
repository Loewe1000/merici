// Kleine Klaviatur zum Zählen von Halbtönen: zeigt nur (kein Antippen). Die markierten Töne tragen 1, 2, 3 (von unten nach oben),
// jede Taste, auch die schwarze, ist ein Halbton. Beschriftet wird nichts mit Notennamen.
import { istSchwarz } from "@schule/noten/src/tonhoehe";

const WEISS = 24;
const WEISS_HOEHE = 72;
const SCHWARZ = 15;
const SCHWARZ_HOEHE = 44;
/** Darstellung 1,5-fach größer (Tasten gut erkennbar für Kinder) */
const SKALA = 1.5;

export function MiniKlaviatur({ markiert, beschreibung }: { markiert: readonly number[]; beschreibung?: string }) {
  const tiefste = Math.min(...markiert);
  const hoechste = Math.max(...markiert);
  const von = istSchwarz(tiefste) ? tiefste - 1 : tiefste;
  const bis = istSchwarz(hoechste) ? hoechste + 1 : hoechste;
  const tasten: number[] = [];
  for (let m = von; m <= bis; m++) tasten.push(m);
  const weisse = tasten.filter((m) => !istSchwarz(m));
  const breite = weisse.length * WEISS;
  const xWeiss = (m: number) => weisse.indexOf(m) * WEISS;
  const nummer = (m: number) => markiert.indexOf(m) + 1;
  return (
    <svg className="sp-klaviatur" width={breite * SKALA} height={(WEISS_HOEHE + 2) * SKALA} viewBox={`0 0 ${breite} ${WEISS_HOEHE + 2}`} role="img" aria-label={beschreibung ?? "Klaviatur mit drei markierten Tasten"}>
      {weisse.map((m) => (
        <rect key={m} x={xWeiss(m) + 0.5} y={1} width={WEISS - 1} height={WEISS_HOEHE} rx={3} className={"sp-taste-weiss" + (nummer(m) ? " markiert" : "")} />
      ))}
      {tasten.filter(istSchwarz).map((m) => (
        <rect key={m} x={xWeiss(m - 1) + WEISS - SCHWARZ / 2} y={1} width={SCHWARZ} height={SCHWARZ_HOEHE} rx={2} className={"sp-taste-schwarz" + (nummer(m) ? " markiert" : "")} />
      ))}
      {markiert.map((m, i) => {
        const x = istSchwarz(m) ? xWeiss(m - 1) + WEISS : xWeiss(m) + WEISS / 2;
        const y = istSchwarz(m) ? SCHWARZ_HOEHE - 12 : WEISS_HOEHE - 13;
        return (
          <g key={m}>
            <circle cx={x} cy={y} r={9} className="sp-marke" />
            <text x={x} y={y + 4.5} textAnchor="middle" className="sp-marke-zahl">{i + 1}</text>
          </g>
        );
      })}
    </svg>
  );
}
