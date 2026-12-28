// Ansicht der Brettart „schnur“: Stangen im Raum, auf jeder eine Perle, durch alle eine Schnur. Perle ziehen, Stange antippen oder − und +. Nach „Prüfen“
// läuft ein Lichtstrahl geradeaus weiter und zeigt den Knick; ist die Schnur gerade, dreht sich der Raum, bis man genau an ihr entlangschaut.
import { useMemo, useRef, useState } from "react";
import { FARBNAMEN, faden, knicke, perle, perlen, type SchnurBrett } from "../../content/knobel/art-schnur";
import { laenge3, mal3, minus3, ortKurz, ortLaut, plus3, type V } from "../../content/knobel/raum";
import type { Stelle } from "./finger";
import { teil, useAblauf, useLage } from "./lage";
import { Achsen, Kasten, laengs, RaumBrett, useRaum, zwischen } from "./raum";
import { amStab, LAENGS, Leiste, namensorte, Schild, Stab } from "./StangenTeile";
import type { BrettProps } from "./typen";
import "./schnur.css";

const START = { dreh: 32, kipp: 20 };
export default function SchnurAnsicht({ brett, stand, onStand }: BrettProps<SchnurBrett>) {
  const spielt = !!onStand, t = useAblauf(), { ablauf } = useLage(), [wahl, setWahl] = useState(0), { feld, marken, stangen } = brett, { lagen } = stand;
  const orte = useMemo(() => perlen(brett, lagen), [brett, lagen]), folge = useMemo(() => faden(orte), [orte]), knick = useMemo(() => knicke(orte), [orte]), gut = ablauf?.status === "ok" && t !== null, ziel = laengs(minus3(orte[folge.at(-1)!], orte[folge[0]]));
  const neu = useRef(lagen);
  neu.current = lagen;
  /** mit = gehört noch zum selben Ziehen (ein Schritt für „Rückgängig“); true, wenn sich etwas geändert hat */
  const setze = (i: number, m: number, mit = false): boolean => { const n = Math.max(0, Math.min(marken - 1, m)), anders = n !== neu.current[i]; if (anders) onStand?.({ art: "schnur", lagen: neu.current.map((x, k) => (k === i ? n : x)) }, mit); return anders; };
  const enden = stangen.map((s): [V, V] => [s.p, perle(s, marken - 1)]);
  /** Perle unter dem Finger, sonst Stange unter dem Finger */
  const unter = (p: Stelle) => {
    const nah = orte.map((o, i) => { const [x, y] = raum.P(o); return { i, d: Math.hypot(x - p.x, y - p.y) }; }).sort((a, b) => a.d - b.d)[0];
    if (nah.d <= Math.max(24 * p.je, 13)) return { i: nah.i, perle: true, u: 0 };
    const stab = enden.map(([a, b], i) => ({ i, ...amStab(raum, p, a, b) })).sort((a, b) => a.d - b.d)[0];
    return stab.d <= Math.max(20 * p.je, 10) ? { i: stab.i, perle: stab.lang < 12, u: stab.u } : null;
  };
  const raum = useRaum({
    spielt, start: START, mitte: [feld / 2, feld / 2, feld / 2], radius: (feld * Math.sqrt(3)) / 2, hoehe: 340, rand: 17, oben: 50, punkte: [], onTipp: () => {},
    onLeer: (p) => { const g = unter(p); if (!g) return; setWahl(g.i); if (!g.perle) setze(g.i, Math.round(g.u * (marken - 1))); },
    greif: (p) => {
      const g = unter(p);
      if (!g?.perle || amStab(raum, p, ...enden[g.i]).lang < 12) return null;
      let mit = false;
      return (q) => { setWahl(g.i); mit = setze(g.i, Math.round(amStab(raum, q, ...enden[g.i]).u * (marken - 1)), mit) || mit; };
    },
    fahrt: gut ? (u, ab) => zwischen(ab, ziel, teil(u, 0.1, 0.8)) : undefined,
  });
  const strahl = t !== null && !gut ? teil(t, 0, 0.7) : 0, blick = laengs(stangen[wahl].u), laengsAn = Math.abs(zwischen(blick, raum.sicht, 1).dreh - blick.dreh) + Math.abs(blick.kipp - raum.sicht.kipp) < 1;
  const sortiert = stangen.map((_, i) => i).sort((a, b) => raum.fern(perle(stangen[b], (marken - 1) / 2)) - raum.fern(perle(stangen[a], (marken - 1) / 2)));
  // Winkel an den Knicken, auf der Außenseite
  const winkel = strahl > 0.6 ? knick.map(({ stange, grad }) => { const k = folge.indexOf(stange), [x, y] = raum.P(orte[stange]), [p, q] = [folge[k - 1], folge[k + 1]].map((i) => raum.P(orte[i])), m = [(p[0] + q[0]) / 2 - x, (p[1] + q[1]) / 2 - y], l = Math.hypot(m[0], m[1]) || 1; return { stange, grad, x: x - (26 * m[0]) / l, y: y - (22 * m[1]) / l }; }) : [];
  return (
    <RaumBrett
      raum={raum} klasse="knb-schnur knb-stangen" eng={52} name={`${stangen.length} Stangen im Raum. ${orte.map((o, i) => `Perle ${FARBNAMEN[i]}: ${ortLaut(o)}`).join("; ")}.`}
      links={<button type="button" className={`st-laengs f${wahl}${laengsAn ? " an" : ""}`} data-keep-enter onClick={() => raum.zeige(blick)}><svg viewBox="-12 -12 24 24" aria-hidden="true">{LAENGS}</svg>Längs der Stange</button>}
      unten={<Leiste spielt={spielt} teile={orte.map((o, i) => ({ id: String(i), f: i, name: FARBNAMEN[i], wert: ortKurz(o), laut: `Perle ${FARBNAMEN[i]}: ${ortLaut(o)}`, an: i === wahl && spielt }))} onWahl={(id) => setWahl(+id)}
        was={`Perle ${FARBNAMEN[wahl]}`} schritt={[lagen[wahl] > 0, lagen[wahl] < marken - 1]} onSchritt={(d) => setze(wahl, lagen[wahl] + d)} />}
    >
      <Kasten raum={raum} von={[0, 0, 0]} bis={[feld, feld, feld]} gitter />
      <Achsen raum={raum} bis={feld} schritt={2} dazu={0.6} />
      {sortiert.map((i) => <Stab key={i} raum={raum} a={enden[i][0]} b={enden[i][1]} f={i} marken={Array.from({ length: marken }, (_, m) => perle(stangen[i], m))} />)}
      <path className="schnur saum" d={`M${raum.weg(folge.map((i) => orte[i]))}`} /><path className={`schnur${gut ? " gut" : ""}`} d={`M${raum.weg(folge.map((i) => orte[i]))}`} />
      {strahl > 0 && knick.map(({ stange }) => { const k = folge.indexOf(stange), v = minus3(orte[stange], orte[folge[k - 1]]); return <path key={stange} className="strahl" d={`M${raum.weg([orte[stange], plus3(orte[stange], mal3(v, (strahl * feld * 0.42) / laenge3(v)))])}`} />; })}
      {[...sortiert].map((i) => { const [x, y] = raum.P(orte[i]); return <g key={i} className={`perle f${i}${i === wahl && spielt ? " an" : ""}`} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>{i === wahl && spielt && <circle className="ring" r={13} />}<circle className="kugel" r={8.4} /><circle className="glanz" cx={-2.6} cy={-2.8} r={2.1} /></g>; })}
      {namensorte(raum, enden, orte, 52, [...winkel.map((w) => [w.x, w.y]), ...[[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((e) => raum.P(mal3(e as unknown as V, feld * 1.1)))]).map(([x, y], i) => <g key={i} className={`f${i}`}><Schild x={x} y={y} text={FARBNAMEN[i]} /></g>)}
      {winkel.map(({ stange, grad, x, y }) => <Schild key={stange} klasse="zahl" g={15} x={x} y={y} text={`${grad}°`} />)}
    </RaumBrett>
  );
}
