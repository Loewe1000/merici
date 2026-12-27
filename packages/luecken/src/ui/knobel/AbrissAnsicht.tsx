// Form „abriss“ des Zahlenbretts: oben der Zettel, von dem ein Stück fehlt, darunter der eigene Streifen. Nach „Prüfen“ druckt sich die Potenz Ziffer für
// Ziffer auf den Streifen, dann rutscht der Zettel heran: Passt er, liegt er genau auf den eigenen Ziffern.
import type { ZahlenBrett } from "../../content/knobel";
import { abrissPasst, grundzahl, gruppen, ziffernDer } from "../../content/knobel/form-abriss";
import { Satz } from "./Gesetzt";
import { teil, useAblauf } from "./lage";
import type { BrettProps } from "./typen";
import { Werteknopf } from "./Werteknopf";
import { useFeldwahl, Zeichnung, Ziffernpult } from "./ZahlenPult";
import "./abriss.css";

/** Risskante von oben nach unten: Ausschläge in Zehnteln der Höhe */
const RISS = [0.4, -0.7, 0.9, -0.3, 0.6, -0.9, 0.2, 0.8, -0.5];
const kante = (x: number, h: number, weit: number, zurueck = false): string => { const p = RISS.map((a, i) => `${x + a * weit} ${(i / (RISS.length - 1)) * h}`); return (zurueck ? p.reverse() : p).join("L"); };

export default function AbrissAnsicht({ brett, stand, onStand, imSpiel, zettel, formeln }: BrettProps<ZahlenBrett>) {
  const a = brett.abriss!, t = useAblauf(), wahl = useFeldwahl(brett, stand, onStand), n = grundzahl(stand), zeigt = !!onStand || !!imSpiel, selbst = a.hoch === "selbst";
  const da = t !== null && n !== null, passt = da && abrissPasst(a, n), eigene = da ? ziffernDer(a, n) : "", zeilen = [...(zettel?.zeilen ?? [])].reverse(), viele = a.anfang ? 4 : 8;
  return (
    <div className={"knb knb-mitpult knb-abriss" + (a.anfang ? " breit" : "")}>
      <Zeichnung lesen={150} start={{ b: 360, h: 150 }} name={`Zettel: ${a.anfang ? `${a.anfang}, dann ein Brandloch, dann ${a.ende}` : `nur das Ende ${a.ende} ist lesbar`}.${da ? ` Deine Potenz: ${selbst ? `… ${eigene}` : gruppen(eigene)}.` : ""}`}>
        {({ b, h }) => {
          const f = Math.max(0.9, Math.min(1.9, b / 380, h / 142)), g = 25 * f, z = g * 0.62, ph = 50 * f, vorn = 70 * f, breit = Math.min(b - vorn - 8, 300 * f), links = (b - vorn - breit) / 2 + vorn, rechts = links + breit, rand = 16 * f, oben = h / 2 - ph - 12 * f, unten = h / 2 + 12 * f;
          // Plätze der Ziffern: Ende immer rechtsbündig, Anfang (Stufe mit Brandloch) linksbündig, die Mitte gleichmäßig dazwischen
          const druck = t === null ? 0 : (t / 0.55) * eigene.length, faellt = t === null ? 0 : teil(t, 0.62, 0.92), hin = passt ? unten - oben : unten - oben - ph - 2 * f, y = oben + hin * faellt;
          const m = eigene.length, ort = (i: number): number => {
            if (!a.anfang) { const von = m - 1 - i; return rechts - rand - z / 2 - von * z - (selbst ? 0 : Math.floor(von / 3) * z * 0.4) - (von > 1 && passt ? 10 * f * faellt : 0); }
            if (i < 2) return links + rand + z / 2 + i * z;
            if (i >= m - 2) return rechts - rand - z / 2 - (m - 1 - i) * z;
            const p = links + rand + 2 * z + 21 * f, q = rechts - rand - 2 * z - 21 * f;
            return p + ((i - 1.5) / (m - 4)) * (q - p);
          };
          const riss = rechts - rand - 2 * z - (a.anfang ? 13 : 5) * f, rissVorn = links + rand + 2 * z + 13 * f, weit = (a.anfang ? 6 : 4) * f, ziffer = (wert: string, x: number, key: string) => <text key={key} x={x} y={ph / 2} fontSize={g}>{wert}</text>;
          const potenz = (basis: string, hoch: string, yy: number) => <g className="potenz" transform={`translate(${links - 12 * f} ${yy + ph / 2})`}><text x={-6 * f} fontSize={22 * f}>=</text><text x={-(selbst ? 34 : 22) * f} y={-11 * f} fontSize={14 * f} className="links">{hoch}</text><text x={-(selbst ? 36 : 24) * f} fontSize={23 * f} className="rechts">{basis}</text></g>;
          return (
            <g strokeWidth={1.5 * f}>
              {potenz("?", selbst ? "?" : String(a.hoch), oben)}
              {potenz(n ? String(n) : "?", selbst ? (n ? String(n) : "?") : String(a.hoch), unten)}
              <g className={"eigen" + (da ? "" : " leer")} transform={`translate(0 ${unten})`}>
                <rect x={links} width={breit} height={ph} rx={4 * f} />
                {selbst && da && <text x={ort(0) - 2.6 * z} y={ph / 2} fontSize={g}>…</text>}
                {[...eigene].map((q, i) => (i < druck ? ziffer(q, ort(i), String(i)) : null))}
              </g>
              <path className="fehlt" d={a.anfang ? `M${rissVorn + 5 * f} ${oben}H${riss - 5 * f}M${rissVorn + 5 * f} ${oben + ph}H${riss - 5 * f}` : `M${riss - 5 * f} ${oben}H${links}V${oben + ph}H${riss - 5 * f}`} opacity={1 - faellt} />
              <g className={"fetzen" + (passt && t! >= 0.92 ? " passt" : "")} transform={`translate(0 ${y})`}>
                <path className="papier" d={`M${rechts} 0V${ph}L${kante(riss, ph, weit, true)}Z`} />
                {a.anfang && <><path className="papier" d={`M${links} 0V${ph}L${kante(rissVorn, ph, weit, true)}Z`} /><path className="brand" d={`M${kante(riss, ph, weit)}M${kante(rissVorn, ph, weit)}`} strokeWidth={5 * f} /></>}
                {[...a.ende].map((q, i) => ziffer(q, rechts - rand - z / 2 - (1 - i) * z, `e${i}`))}
                {a.anfang && [...a.anfang].map((q, i) => ziffer(q, links + rand + z / 2 + i * z, `a${i}`))}
              </g>
            </g>
          );
        }}
      </Zeichnung>
      {zeigt && <div className="abr-unten">
        <Werteknopf brett={brett} stand={stand} feld={0} wahl={wahl} frei={!!onStand} titel="Deine Zahl" />
        <div className="abr-zettel" role="group" aria-label="Geprüfte Zahlen"><span>{zettel?.titel}</span><ol>{zeilen.slice(0, viele).map((q, i) => <li key={zeilen.length - i}><Satz text={q} formeln={formeln} /></li>)}</ol></div>
      </div>}
      {zeigt && <Ziffernpult wahl={wahl} aus={!onStand} name="deine Zahl" />}
    </div>
  );
}
