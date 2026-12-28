// Ansicht der Brettart „kaesewuerfel“: drei Marken auf den Kanten antippen, der Schnitt erscheint sofort im Würfel, ohne Maße. Darunter liegt die verlangte Scheibe.
// Nach „Prüfen“ geht der Würfel am Schnitt auseinander, und die eigene Scheibe legt sich auf die verlangte.
import { useMemo, useRef, useState } from "react";
import { cm, deckung, ebeneAus, flachGelegt, istFlaeche, type KaesewuerfelBrett, maasse, marken, orte, type Quadrat, schnittfigur, seiten } from "../../content/knobel/art-kaesewuerfel";
import { gleich3, laenge3, mal3, ortKurz, ortLaut, plus3, skalar, type V, type V3 } from "../../content/knobel/raum";
import { teil, useAblauf, useLage } from "./lage";
import { Achsen, Kasten, RaumBrett, type RaumPunkt, useRaum } from "./raum";
import { Leiste, Schild } from "./StangenTeile";
import type { BrettProps } from "./typen";
import "./kaesewuerfel.css";

const START = { dreh: 27, kipp: 20 }, ZIEL_H = 108;
type E = readonly [number, number];
/** Seite des Würfels: Achse a, Wert 0 oder 1; dazu Löcher im Käse (Mitte und Radius als Anteil der Kante) */
const SEITEN = [0, 1, 2].flatMap((a) => [0, 1].map((e) => ({ a, e, n: [0, 1, 2].map((i) => (i === a ? 2 * e - 1 : 0)) as unknown as V, loch: [[[0.3, 0.68, 0.1], [0.7, 0.3, 0.07]], [[0.66, 0.66, 0.11], [0.28, 0.3, 0.065], [0.42, 0.82, 0.04]]][e] })));
const aufSeite = (a: number, e: number, u: number, v: number): V3 => { const p: V3 = [0, 0, 0], [i, j] = [0, 1, 2].filter((k) => k !== a); p[a] = e; p[i] = u; p[j] = v; return p; };
/** Teil eines Vielecks auf der Seite v · (n · x − d) ≥ 0 */
function teilVon(ecken: readonly V[], n: V, d: number, v: number): V[] {
  const out: V[] = [];
  ecken.forEach((p, i) => { const q = ecken[(i + 1) % ecken.length], a = v * (skalar(n, p) - d), b = v * (skalar(n, q) - d); if (a >= -1e-9) out.push(p); if (a * b < -1e-12) out.push(plus3(p, mal3([q[0] - p[0], q[1] - p[1], q[2] - p[2]], a / (a - b)))); });
  return out;
}
/** Scheibe auf dem Tisch: längste Seite unten waagerecht, Mitte bei 0 | 0, y nach oben */
function aufTisch(m: readonly Quadrat[], n: number): E[] {
  const p = flachGelegt(m, n), l = p.map((q, i) => { const r = p[(i + 1) % n]; return Math.hypot(r[0] - q[0], r[1] - q[1]); }), i = l.indexOf(Math.max(...l)), a = p[i], b = p[(i + 1) % n], c = (b[0] - a[0]) / l[i], s = (b[1] - a[1]) / l[i];
  const g = p.map(([x, y]): E => [(x - a[0]) * c + (y - a[1]) * s, (y - a[1]) * c - (x - a[0]) * s]), um = g.some((q) => q[1] < -1e-6) ? -1 : 1, z = g.map(([x, y]): E => [x * um, y * um]), mm = [0, 1].map((k) => (Math.min(...z.map((q) => q[k])) + Math.max(...z.map((q) => q[k]))) / 2);
  return z.map(([x, y]) => [x - mm[0], y - mm[1]]);
}
const passt = (p: readonly E[]) => Math.min((366 - 90) / (2 * Math.max(...p.map((q) => Math.abs(q[0])))), (ZIEL_H - 38) / (2 * Math.max(...p.map((q) => Math.abs(q[1])))));

export default function KaesewuerfelAnsicht({ brett, stand, onStand }: BrettProps<KaesewuerfelBrett>) {
  const spielt = !!onStand, t = useAblauf(), { ablauf } = useLage(), { kante: k, ecken: n } = brett, { punkte } = stand, [wahl, setWahl] = useState(0), [achse, setAchse] = useState(0);
  const alle = useMemo(() => marken(k), [k]), ebene = useMemo(() => (punkte.length === 3 ? ebeneAus(punkte) : null), [punkte]), schnitt = useMemo(() => (ebene && !istFlaeche(ebene, k) ? schnittfigur(k, ebene) : null), [ebene, k]), ecken = useMemo(() => (schnitt ? orte(schnitt) : []), [schnitt]);
  const gut = ablauf?.status === "ok" && t !== null, neuste = useRef(punkte), aktiv = Math.min(wahl, punkte.length - 1), punkt = punkte[aktiv];
  neuste.current = punkte;
  const setze = (neu: V3[], mit = false) => onStand?.({ art: "kaesewuerfel", punkte: neu }, mit), da = (p: V) => neuste.current.some((q) => gleich3(p, q));
  /** Achsen, auf denen man diesen Punkt längs einer Kante schieben kann */
  const achsen = (p: V) => [0, 1, 2].filter((a) => [0, 1, 2].every((i) => i === a || p[i] === 0 || p[i] === k));
  const schiebe = (d: number): V3 | null => { if (!punkt) return null; const m = achsen(punkt), a = m.includes(achse) ? achse : m[0], q = punkt.map((x, i) => (i === a ? x + d : x)) as V3; return q[a] < 0 || q[a] > k || da(q) ? null : q; };
  const verlege = (i: number, q: V3, mit = false) => { const von = neuste.current[i]; setAchse([0, 1, 2].find((a) => von[a] !== q[a]) ?? achse); setWahl(i); setze(neuste.current.map((p, j) => (j === i ? q : p)), mit); };
  const tippe = (id: string) => {
    const p = alle[+id], i = punkte.findIndex((q) => gleich3(p, q));
    if (i >= 0) { if (i === aktiv) { setze(punkte.filter((_, j) => j !== i)); setWahl(Math.max(0, punkte.length - 2)); } else setWahl(i); return; }
    // der vierte Punkt ersetzt den ältesten
    const neu = [...punkte.slice(punkte.length === 3 ? 1 : 0), p];
    setAchse(achsen(p)[0]); setWahl(neu.length - 1); setze(neu);
  };
  const tippbar = useMemo((): RaumPunkt[] => alle.map((bei, i) => ({ id: String(i), bei })), [alle]);
  const raum = useRaum({
    spielt, start: START, mitte: [k / 2, k / 2, k / 2], radius: (k * Math.sqrt(3)) / 2, hoehe: 232, rand: 5, oben: 9, punkte: tippbar, onTipp: tippe,
    greif: (p) => {
      const nah = punkte.map((o, i) => { const [x, y] = raum.P(o); return { i, d: Math.hypot(x - p.x, y - p.y) }; }).sort((a, b) => a.d - b.d)[0];
      let mit = false;
      return !nah || nah.d > Math.max(22 * p.je, 12) ? null : (q) => {
        const von = neuste.current[nah.i], z = alle.filter((m) => gleich3(m, von) || (!da(m) && achsen(von).some((a) => m.every((x, i) => i === a || x === von[i])))).map((m) => { const [x, y] = raum.P(m); return { m, d: Math.hypot(x - q.x, y - q.y) }; }).sort((a, b) => a.d - b.d)[0];
        if (!gleich3(z.m, von)) { verlege(nah.i, z.m, mit); mit = true; }
      };
    },
  });
  const auf = t === null || !schnitt ? 0 : gut ? teil(t, 0, 0.4) : teil(t, 0, 0.35) - teil(t, 0.75, 1), leg = t === null || !schnitt ? 0 : teil(t, 0.35, 0.8);
  const naeher = ebene ? (raum.zu(ebene.n) >= 0 ? 1 : -1) : 1, laib = (v: 0 | 1 | -1) => {
    const schub = v ? mal3(ebene!.n, (v * auf * 0.16 * k) / laenge3(ebene!.n)) : [0, 0, 0], M = (l: readonly V[]) => `M${raum.weg(l.map((p) => plus3(p, schub)))}Z`, stueck = (l: V[]) => (v ? teilVon(l, ebene!.n, ebene!.d, v) : l);
    return (
      <g key={v} className="laib" style={{ fillOpacity: 0.3 + 0.62 * auf }}>
        {SEITEN.filter((s) => raum.zu(s.n) > 0.001).map((s) => {
          const f = stueck([[0, 0], [k, 0], [k, k], [0, k]].map(([u, w]) => aufSeite(s.a, s.e * k, u, w)));
          return f.length > 2 && <g key={`${s.a}${s.e}`}><path className={`seite s${s.a}`} d={M(f)} />{s.loch.map(([u, w, r], i) => { const l = stueck(Array.from({ length: 18 }, (_, j) => aufSeite(s.a, s.e * k, (u + r * Math.cos((j * Math.PI) / 9)) * k, (w + r * Math.sin((j * Math.PI) / 9)) * k))); return l.length > 2 && <path key={i} className="loch" d={M(l)} />; })}</g>;
        })}
        {v === -naeher && <path className="schnitt" d={M(ecken)} />}
      </g>
    );
  };
  const soll = useMemo(() => aufTisch(brett.maasse, n), [brett, n]), mein = useMemo(() => (schnitt ? maasse(schnitt) : null), [schnitt]), lage = mein && ecken.length === n ? deckung(mein, brett.maasse, n) : null;
  const eigen = !mein ? null : lage ? lage.map((i) => soll[i]) : aufTisch(mein, ecken.length), s0 = passt(soll), mass = eigen && !lage ? s0 + (Math.min(s0, passt(eigen)) - s0) * leg : s0;
  const M2 = (l: readonly E[], hoch = 0) => `M${l.map(([x, y]) => `${(183 + x * mass).toFixed(1)} ${(ZIEL_H / 2 - y * mass - hoch).toFixed(1)}`).join("L")}Z`, zahlen = seiten(brett.maasse, n).map(cm);
  const sortiert = alle.map((p) => ({ p, fern: raum.fern(p) })).sort((a, b) => b.fern - a.fern);
  return (
    <RaumBrett
      raum={raum} klasse="knb-kaese knb-stangen" eng={ZIEL_H + 58} weit={ZIEL_H + 98} name={`Käsewürfel mit ${k} cm langen Kanten und Marken im Abstand 1 cm. ${punkte.length ? `Gesetzt: ${punkte.map(ortLaut).join("; ")}.` : "Noch kein Punkt gesetzt."}${ecken.length ? ` Der Schnitt hat ${ecken.length} Ecken.` : ""}`}
      unten={<>
        <svg className="tisch" viewBox={`0 0 366 ${ZIEL_H}`} role="img" aria-label={`Gesuchte Scheibe mit ${n} Ecken, Seiten in cm: ${zahlen.join("; ")}`}>
          <path className="soll" d={M2(soll)} />
          {leg > 0 && eigen && <path className={`mein${lage ? " passt" : ""}`} d={M2(eigen, 46 * (1 - leg))} opacity={leg} />}
          {soll.map((p, i) => { const q = soll[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], v = [(q[1] - p[1]) / l, (p[0] - q[0]) / l], r = v[0] * m[0] + v[1] * m[1] >= 0 ? 1 : -1; return <Schild key={i} klasse="zahl" g={13.5} x={183 + m[0] * mass + 14 * r * v[0]} y={ZIEL_H / 2 - m[1] * mass - 10.5 * r * v[1]} text={zahlen[i]} />; })}
          <text className="wort" x={2} y={12} fontSize={13}>Gesucht, in cm</text>
        </svg>
        <Leiste spielt={spielt} teile={[0, 1, 2].map((i) => ({ id: String(i), name: `Punkt ${i + 1}`, wert: punkte[i] ? ortKurz(punkte[i]) : "frei", laut: `Punkt ${i + 1}: ${punkte[i] ? ortLaut(punkte[i]) : "noch frei"}`, an: spielt && i === aktiv && !!punkte[i], leer: !punkte[i] }))} onWahl={(id) => punkte[+id] && setWahl(+id)}
          was={`Punkt ${aktiv + 1}`} schritt={[!!schiebe(-1), !!schiebe(1)]} onSchritt={(d) => { const q = schiebe(d); if (q) verlege(aktiv, q); }} />
      </>}
    >
      <Kasten raum={raum} von={[0, 0, 0]} bis={[k, k, k]} teil="hinten" />
      {auf > 0 ? ([-naeher, naeher] as (1 | -1)[]).map(laib) : <>{ecken.length > 0 && <path className="schnitt" d={`M${raum.weg(ecken)}Z`} />}{laib(0)}{ecken.length > 0 && <path className="schnitt umriss" d={`M${raum.weg(ecken)}Z`} />}</>}
      <g opacity={1 - auf}>
        <Achsen raum={raum} bis={k} dazu={0.7} />
        {sortiert.map(({ p, fern }) => { const [x, y] = raum.P(p); return <circle key={p.join()} className="marke" cx={x} cy={y} r={3.1 - 0.8 * fern} opacity={1 - 0.45 * fern} />; })}
        {punkte.map((p, i) => { const [x, y] = raum.P(p); return <g key={p.join()} className={"nadel" + (i === aktiv && spielt ? " an" : "")} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>{i === aktiv && spielt && <circle className="ring" r={12.5} />}<circle className="kopf" r={8.4} /><text fontSize={11}>{i + 1}</text></g>; })}
      </g>
    </RaumBrett>
  );
}
