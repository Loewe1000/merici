// Form „rundbahn“ des Zahlenbretts: Rundbahn von oben, jeder Läufer in seiner Spur, innen je Paar ein Ring für die Lampen. Nach „Prüfen“ läuft eine Stunde
// ab, bei jedem Treffen geht an dieser Stelle eine Lampe an. Vorher stehen nur die Runden und die gesuchten Zahlen da.
import type { ZahlenBrett } from "../../content/knobel";
import { LAEUFER, type LaufPaar, rundenVon, treffen } from "../../content/knobel/form-rundbahn";
import { useAblauf } from "./lage";
import type { BrettProps } from "./typen";
import { Stufen, useFeldwahl, Zeichnung } from "./ZahlenPult";
import "./rundbahn.css";

const FARBE = ["rot", "blau", "gruen"] as const;
/** Punkt auf der Bahn: 0 = oben, im Uhrzeigersinn */
const ort = (m: number, r: number, wo: number): [number, number] => [m + r * Math.sin(2 * Math.PI * wo), m - r * Math.cos(2 * Math.PI * wo)];
/** halbe Lampen in den Farben der zwei Läufer; Kreis, Raute oder Quadrat je Paar, damit die Ringe auch ohne Farbe zu unterscheiden sind */
const FORM = [["M0 -1A1 1 0 0 0 0 1Z", "M0 -1A1 1 0 0 1 0 1Z"], ["M0 -1.2L-1.2 0L0 1.2Z", "M0 -1.2L1.2 0L0 1.2Z"], ["M0 -.95H-.95V.95H0Z", "M0 -.95H.95V.95H0Z"]] as const;
const Lampe = ({ paar, form, x, y, r, an = true }: { paar: LaufPaar; form: number; x: number; y: number; r: number; an?: boolean }) => (
  <g className={"lampe" + (an ? "" : " aus")} transform={`translate(${x} ${y}) scale(${r})`}>{an && <circle className="schein" r={1.75} />}<path className={FARBE[paar.a]} d={FORM[form][0]} /><path className={FARBE[paar.b]} d={FORM[form][1]} /></g>
);

export default function RundbahnAnsicht({ brett, stand, onStand, imSpiel, stellen }: BrettProps<ZahlenBrett>) {
  const t = useAblauf(), wahl = useFeldwahl(brett, stand, onStand), { paare, gegen } = brett.rundbahn!, runden = rundenVon(stand), zeigt = !!onStand || !!imSpiel, aus = !onStand;
  const laeufe = gegen.length, dran = t === null ? 0 : Math.min(laeufe - 1, Math.floor(t * laeufe)), zeit = t === null ? 0 : t >= 1 ? 1 : t * laeufe - dran, rueck = (i: number, lauf: number) => gegen[lauf] === i;
  // Zeit des Laufs, zu dem ein Paar gehört: 0 = noch nicht dran, 1 = vorbei
  const lampen = paare.map((p) => {
    const lauf = p.lauf ?? 0, jetzt = t === null ? -1 : lauf < dran ? 1 : lauf > dran ? -1 : zeit, orte = treffen(runden[p.a], runden[p.b], !!p.gegen, rueck(p.a, lauf)), d = p.gegen ? runden[p.a] + runden[p.b] : Math.abs(runden[p.a] - runden[p.b]);
    // gerade zusammen: leuchtet kurz größer
    const k = Math.floor(jetzt * d + 1e-9), eben = orte && jetzt >= 0 && jetzt < 1 ? { wo: orte.find((o) => Math.abs((((runden[p.a] * k) / d) * (rueck(p.a, lauf) ? -1 : 1) - o.wo) % 1) < 1e-6 || Math.abs(Math.abs((((runden[p.a] * k) / d) * (rueck(p.a, lauf) ? -1 : 1) - o.wo) % 1) - 1) < 1e-6)?.wo, wie: Math.max(0, 1 - (jetzt * d - k) / Math.max(0.35, d * 0.05)) } : null;
    return { immer: orte === null && jetzt >= 0, an: (orte ?? []).filter((o) => jetzt >= 0 && o.wann <= jetzt + 1e-9), eben };
  });
  const fertig = t !== null && t >= 1, wort = (p: LaufPaar) => `${LAEUFER[p.a]} und ${LAEUFER[p.b]}`;
  return (
    <div className={"knb knb-mitpult knb-rundbahn" + (runden.length > 2 ? " drei" : "")}>
      <div className="knb-bahnzeile">
        <Zeichnung lesen={210} start={{ b: 214, h: 214 }} name={`Rundbahn mit Start oben. ${runden.map((r, i) => `${LAEUFER[i]} ${r} ${r === 1 ? "Runde" : "Runden"}${laeufe === 1 && gegen[0] === i ? ", andersherum" : ""}`).join(", ")}.${fertig ? ` Treffpunkte: ${paare.map((p, i) => `${wort(p)}${laeufe > 1 ? (p.gegen ? " gegeneinander" : " in dieselbe Richtung") : ""} ${lampen[i].immer ? "immer nebeneinander" : lampen[i].an.length}`).join("; ")}.` : ""}`}>
          {({ b, h }) => {
            const g = Math.min(b, h), m = g / 2, n = runden.length, spur = g * (n > 2 ? 0.06 : 0.07), aussen = m - 2, innen = aussen - n * spur, ringe = paare.length, ring = (i: number) => innen * (0.86 - (0.86 - (ringe > 2 ? 0.36 : 0.5)) * ((ringe - 1 - i) / (ringe - 1))), lr = Math.min(g * 0.023, 11), wo = (i: number) => runden[i] * zeit * (rueck(i, dran) ? -1 : 1);
            return (
              <g transform={`translate(${(b - g) / 2} ${(h - g) / 2})`}>
                <circle className="bahn" cx={m} cy={m} r={aussen - (n * spur) / 2} strokeWidth={n * spur} />
                {Array.from({ length: n - 1 }, (_, i) => <circle key={i} className="linie" cx={m} cy={m} r={aussen - (i + 1) * spur} />)}
                <circle className="wiese" cx={m} cy={m} r={innen} />
                <path className="startlinie" d={`M${m} ${m - aussen}V${m - innen}`} strokeWidth={Math.max(2.5, g * 0.012)} />
                {runden.map((_, i) => { const r = aussen - (i + 0.5) * spur, um = spur * 0.3, beide = laeufe > 1 && gegen.includes(i) && !(t !== null && t < 1), pfeil = (s: 1 | -1) => { const [x1, y1] = ort(m, r, s * 0.075), [x2, y2] = ort(m, r, s * 0.115), [x, y] = ort(m, r, s * 0.128); const w = Math.atan2(y - y2, x - x2); return <path key={s} className="pfeil" strokeWidth={Math.max(1.6, spur * 0.13)} d={`M${x1} ${y1}A${r} ${r} 0 0 ${s > 0 ? 1 : 0} ${x} ${y}M${x + um * Math.cos(w + 2.5)} ${y + um * Math.sin(w + 2.5)}L${x} ${y}L${x + um * Math.cos(w - 2.5)} ${y + um * Math.sin(w - 2.5)}`} />; }; return <g key={i}>{beide ? [pfeil(1), pfeil(-1)] : pfeil(rueck(i, dran) ? -1 : 1)}</g>; })}
                {paare.map((_, i) => <circle key={i} className={"ring" + (lampen[i].immer ? " immer" : "")} cx={m} cy={m} r={ring(i)} />)}
                {lampen.map((l, i) => l.an.map((o) => { const [x, y] = ort(m, ring(i), o.wo); return <Lampe key={`${i}-${o.wo}`} paar={paare[i]} form={i} x={x} y={y} r={lr * (l.eben?.wo === o.wo ? 1 + 0.55 * l.eben.wie : 1)} />; }))}
                {runden.map((_, i) => { const [x, y] = ort(m, aussen - (i + 0.5) * spur, wo(i)), r = spur * 0.6; return <g key={i} className={`laeufer ${FARBE[i]}`} transform={`translate(${x} ${y})`}><circle r={r} /><text y={r * 0.42} fontSize={r * 1.25} textAnchor="middle">{LAEUFER[i][0]}</text></g>; })}
              </g>
            );
          }}
        </Zeichnung>
        <ul className="knb-paare" aria-label="Gesuchte Treffpunkte">
          {paare.map((p, i) => (
            <li key={i} className={(stellen?.some(([s]) => s === i) ? "markiert" : "") + (laeufe > 1 && t !== null && t < 1 && dran === (p.lauf ?? 0) ? " dran" : "")}>
              <span className="wer"><svg viewBox="-1.4 -1.4 2.8 2.8" aria-hidden="true"><Lampe paar={p} form={i} x={0} y={0} r={1} an={false} /></svg><span>{laeufe > 1 ? (p.gegen ? "andersherum" : "gleich herum") : <>{LAEUFER[p.a]}, {LAEUFER[p.b]}</>}</span></span>
              <span className="soll">gesucht <b>{p.soll}</b></span>
              <span className="ist">{t === null ? "" : lampen[i].immer ? "immer zusammen" : <>hast <b>{lampen[i].an.length}</b></>}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="knb-laeuferreihe" style={{ "--n": runden.length } as React.CSSProperties}>
        {runden.map((r, i) => (
          <div key={i} className="knb-laeuferfeld" role="group" aria-label={`${LAEUFER[i]}: ${r} ${r === 1 ? "Runde" : "Runden"} in einer Stunde`}>
            <span className={`wer ${FARBE[i]}`}><i aria-hidden="true">{LAEUFER[i][0]}</i>{LAEUFER[i]}</span>
            <Stufen name={LAEUFER[i]} wahl={wahl} feld={i} zeigt={zeigt} aus={aus}><span className="zahl"><b>{r}</b><small>{r === 1 ? "Runde" : "Runden"}</small></span></Stufen>
          </div>
        ))}
      </div>
    </div>
  );
}
