// Ansicht der Brettart „rabe“: Bäume der Reihe nach antippen, der Weg wächst hinten oder vorn weiter. Nach „Prüfen“ fliegt der Rabe los und bleibt beim
// ersten Flug sitzen, der nicht länger ist als der davor.
import { useState } from "react";
import { gleicherPunkt, type Punkt } from "../../content/knobel";
import { baumName, ersterVerstoss, flugQuadrate, type RabeBrett } from "../../content/knobel/art-rabe";
import { aufStrecke, laengeText } from "../../content/knobel/laengen";
import { Ebene, Gitter } from "./Ebene";
import { FUSS, MitFuss, useHinweis } from "./EbenenTeile";
import { amBogen, massstab, Schild, schildMasse, schildOrte } from "./GitterTeile";
import { teil, useAblauf, useLage } from "./lage";
import type { BrettProps } from "./typen";
import "./rabe.css";

/** Mitte der Biegung: gerade Flüge gehen durch, liegt ein anderer Baum darunter, biegt der Flug aus */
const bogenPunkt = (a: Punkt, b: Punkt, bauch: number): Punkt => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(a[0] + b[0]) / 2 - ((b[1] - a[1]) / l) * bauch, (a[1] + b[1]) / 2 + ((b[0] - a[0]) / l) * bauch]; };
const aufBogen = (a: Punkt, m: Punkt, b: Punkt, s: number): Punkt => [0, 1].map((i) => (1 - s) ** 2 * a[i] + 2 * s * (1 - s) * m[i] + s * s * b[i]) as unknown as Punkt;

export default function RabeAnsicht({ brett, stand, onStand }: BrettProps<RabeBrett>) {
  const { xMax, yMax, baeume } = brett, flaeche = { xMin: 0, xMax, yMin: 0, yMax, rand: 0.62 }, weg = stand.weg, [hinweis, sag] = useHinweis(weg.join()), t = useAblauf(), { ablauf } = useLage(), [vorn, setVorn] = useState(false);
  const n = baeume.length, q = flugQuadrate(baeume, weg), m = q.length, vorne = vorn && weg.length > 1, ende = vorne ? weg[0] : weg.at(-1), anfang = vorne ? weg.at(-1) : weg[0];
  const stop = ablauf && ablauf.status !== "ok" ? ersterVerstoss(q) : -1, fluege = stop < 0 ? m : stop + 1, f = t === null ? 0 : Math.min(fluege, Math.max(0, (t - 0.03) / 0.92) * fluege), im = Math.min(Math.max(0, fluege - 1), Math.floor(f));
  const gib = (neu: number[]) => onStand?.({ art: "rabe", weg: neu });
  const tippe = (p: Punkt) => {
    const i = baeume.findIndex((b) => gleicherPunkt(b, p));
    if (!weg.includes(i)) { gib(vorne ? [i, ...weg] : [...weg, i]); return; }
    if (i === ende) { gib(vorne ? weg.slice(1) : weg.slice(0, -1)); return; }
    if (i === anfang) setVorn(!vorne);
    else sag(`${baumName(i)} liegt mitten im Weg. Nimm zuerst die Bäume dahinter weg.`);
  };
  const kontur = weg.slice(1).map((b, i) => { const A = baeume[weg[i]], B = baeume[b], quer = baeume.some((p) => !gleicherPunkt(p, A) && !gleicherPunkt(p, B) && aufStrecke(p, A, B)); return { a: A, b: B, m: bogenPunkt(A, B, quer ? 0.62 : 0) }; });
  const zeigt = (i: number) => (brett.laengen ? true : t !== null && f >= i + 0.6), geflogen = (i: number) => (t === null ? 0 : Math.max(0, Math.min(1, f - i)));
  const sitzt: Punkt | null = !weg.length ? null : t === null || !m ? baeume[weg[0]] : aufBogen(kontur[im].a, kontur[im].m, kontur[im].b, teil(f - im, 0.04, 0.86)), fliegt = t !== null && m > 0 && f - im > 0.04 && f - im < 0.86, links = m > 0 && t !== null && kontur[im].b[0] < kontur[im].a[0];
  const text = weg.length === 0 ? "Tippe den ersten Baum an." : weg.length === n ? `Nochmals ${baumName(ende!)} antippen nimmt den Baum weg.` : weg.length === 1 ? "Tippe den nächsten Baum an." : `Weiter ${vorne ? "vor" : "nach"} ${baumName(ende!)}. Oder tippe ${baumName(anfang!)} an und baue ${vorne ? "hinten" : "vorn"} an.`;
  return (
    <MitFuss
      klasse="knb-gitterbrett knb-rabe" spielt={!!onStand} hinweis={hinweis} mehr={<p className="knb-noch">{text}</p>}
      feld={
        <Ebene
          flaeche={flaeche} erlaubt={baeume} spielt={!!onStand} fuss={FUSS} zeigeGriffe={false} onTipp={tippe} sag={(p) => { const i = baeume.findIndex((b) => gleicherPunkt(b, p)), k = weg.indexOf(i); return `Baum ${baumName(i)}${k < 0 ? "" : `, ${k + 1}. im Weg`}`; }}
          name={`Bäume auf dem Gitter: ${baeume.map((p, i) => `${baumName(i)} bei ${p.join(" | ")}`).join(", ")}. Weg: ${weg.map(baumName).join(", ") || "noch leer"}.${brett.laengen && m ? ` Längen: ${q.map(laengeText).join(", ")}.` : ""}`}
        >
          {({ px }) => {
            const k = massstab(px, 72), schilder = schildOrte(kontur.map(({ a, b, m: c }) => amBogen(a, aufBogen(a, c, b, 0.5), b)), q.map((x) => schildMasse(laengeText(x), k, 14, true)), baeume.map(([x, y]) => ({ bei: [x, y - 2 * k] as const, b: 34 * k, h: 38 * k })), { xMin: -0.6, xMax: xMax + 0.6, yMin: -0.6, yMax: yMax + 0.6 });
            const schlimm = (i: number) => stop >= 0 && t !== null && f >= stop + 0.6 && (i === stop || i === stop - 1);
            return (
              <>
                <rect className="wiese" x={-0.62} y={-yMax - 0.62} width={xMax + 1.24} height={yMax + 1.24} />
                <Gitter flaeche={flaeche} />
                {kontur.map(({ a, b, m: c }, i) => {
                  const s = 1 - (27 * k) / Math.hypot(b[0] - a[0], b[1] - a[1]), [x, y] = aufBogen(a, c, b, s), [u, v] = aufBogen(a, c, b, s - 0.05), w = (Math.atan2(v - y, x - u) * 180) / Math.PI, d = `M${a[0]} ${-a[1]}Q${c[0]} ${-c[1]} ${b[0]} ${-b[1]}`;
                  return <g key={`${weg[i]} ${weg[i + 1]}`} className={"flug" + (schlimm(i) ? " schlimm" : geflogen(i) > 0.8 ? " gut" : "")}><path d={d} strokeWidth={3 * k} />{geflogen(i) > 0 && !schlimm(i) && <path className="spur" d={d} strokeWidth={4.5 * k} pathLength={1} strokeDasharray={`${teil(geflogen(i), 0.04, 0.86)} 2`} />}{Math.hypot(b[0] - a[0], b[1] - a[1]) > 78 * k && <path className="pfeil" transform={`translate(${x} ${-y}) rotate(${w}) scale(${k})`} d="M7 0L-5 -6L-2 0L-5 6Z" />}</g>;
                })}
                {baeume.map(([x, y], i) => {
                  const nr = weg.indexOf(i);
                  return (
                    <g key={i} className={"baum" + (nr >= 0 ? " drin" : "")} transform={`translate(${x} ${-y}) scale(${k})`}>
                      <path className="stamm" d="M-3 10L-4 23H4L3 10Z" />
                      <path className="krone" d="M0 -17C7 -18 11 -13 11 -10C17 -8 18 0 14 4C14 10 7 13 3 11C-2 14 -9 12 -11 8C-17 6 -18 -3 -12 -7C-12 -13 -6 -18 0 -17Z" strokeWidth={nr >= 0 ? 2.6 : 1.6} />
                      <text y={-2.5} fontSize={16}>{baumName(i)}</text>
                      {onStand && weg.length > 0 && i === ende && weg.length < n && <circle className="wahl" cy={-2} r={22} strokeWidth={2.4} strokeDasharray="5 4" />}
                    </g>
                  );
                })}
                {q.map((x, i) => <Schild key={i} nr={i + 1} text={zeigt(i) ? laengeText(x) : ""} bei={schilder[i]} k={k} g={14} klasse={schlimm(i) ? "rot" : geflogen(i) > 0.8 ? "gut" : ""} />)}
                {sitzt && (
                  <g className={"rabe" + (fliegt ? " fliegt" : "")} transform={`translate(${sitzt[0]} ${-sitzt[1]}) scale(${links ? -k : k} ${k}) translate(${fliegt ? 0 : 14} ${fliegt ? -4 : -25})`}>
                    {fliegt ? <><path d="M-15 2C-8 -3 4 -5 10 -2L17 0L10 3C3 7 -6 6 -10 5L-17 7Z" /><path className="fluegel" d={Math.floor(f * 6) % 2 ? "M4 -2C0 -13 -9 -17 -15 -16C-12 -10 -9 -4 -6 -1Z" : "M4 1C0 11 -9 14 -15 13C-12 8 -9 3 -6 0Z"} /></> : <path d="M-9 9L-15 14L-11 6C-10 -3 -5 -9 1 -9C5 -9 7 -7 8 -5L13 -3L8 -2C8 5 3 9 -3 9L-2 12H-4L-5 9Z" />}
                    <circle className="auge" cx={fliegt ? 9 : 4} cy={fliegt ? -1 : -5} r={1.4} />
                  </g>
                )}
              </>
            );
          }}
        </Ebene>
      }
    />
  );
}
