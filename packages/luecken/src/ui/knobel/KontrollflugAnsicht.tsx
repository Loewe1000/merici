// Ansicht der Brettart „kontrollflug“: parallele Rohre in einem langen Raum. Ein Rohr antippen nimmt es in den Flug auf, der Treffpunkt lässt sich ziehen.
// Längs geschaut bleiben Punkte auf einem Gitter. Nach „Prüfen“ fliegt die Drohne den Flug ab. Ist er am kürzesten, klappen die Flächen danach flach: Er ist eine Strecke.
import { useMemo, useRef, useState } from "react";
import { FARBNAMEN } from "../../content/knobel/art-schnur";
import { type KontrollflugBrett, treffpunkte } from "../../content/knobel/art-kontrollflug";
import { laenge3, minus3, mal3, plus3, type V, type V3 } from "../../content/knobel/raum";
import type { Stelle } from "./finger";
import { teil, useAblauf, useLage } from "./lage";
import { Kasten, laengs, RaumBrett, type Sicht, useRaum, VON_OBEN, zwischen } from "./raum";
import { amStab, LAENGS, Leiste, namensorte, Schild, Stab } from "./StangenTeile";
import type { BrettProps } from "./typen";
import "./kontrollflug.css";

const START: Sicht = { dreh: -58, kipp: 24 }, FLACH: Sicht = { dreh: -90, kipp: 90 }, LANG = laengs([1, 0, 0]);
type Q = readonly number[];
/** Querschnitt des Wegs flach klappen: u = 0 wie im Raum, 1 = alle Stücke auf einer Geraden. mitte bleibt in der Mitte */
function geklappt(q: readonly Q[], u: number, mitte: Q): number[][] {
  let w = 0;
  const stuecke = q.slice(1).map((p, i) => { const l = Math.hypot(p[0] - q[i][0], p[1] - q[i][1]); let a = Math.atan2(p[1] - q[i][1], p[0] - q[i][0]); while (a - w > Math.PI) a -= 2 * Math.PI; while (a - w < -Math.PI) a += 2 * Math.PI; w = a; return { l, a: a * (1 - u) }; });
  const out = [[q[0][0], q[0][1]]];
  for (const { l, a } of stuecke) { const [x, y] = out.at(-1)!; out.push([x + l * Math.cos(a), y + l * Math.sin(a)]); }
  const m = [0, 1].map((k) => (Math.min(...out.map((p) => p[k])) + Math.max(...out.map((p) => p[k]))) / 2), m0 = [0, 1].map((k) => (Math.min(...q.map((p) => p[k])) + Math.max(...q.map((p) => p[k]))) / 2);
  return out.map((p) => p.map((x, k) => x - m[k] + m0[k] * (1 - u) + mitte[k] * u));
}

export default function KontrollflugAnsicht({ brett, stand, onStand }: BrettProps<KontrollflugBrett>) {
  const spielt = !!onStand, t = useAblauf(), { ablauf } = useLage(), [wahl, setWahl] = useState<number | null>(null), { laenge: L, A, B, rohre, beruehren } = brett, { folge } = stand;
  const gut = ablauf?.status === "ok" && t !== null, flug = gut ? teil(t!, 0.02, 0.42) : t !== null && t < 1 ? teil(t, 0.04, 0.84) : 0, klapp = gut ? teil(t!, 0.46, 0.88) : 0;
  const von = useMemo(() => [0, 1].map((k) => Math.min(A[k + 1], B[k + 1], ...rohre.map((r) => r[k])) - 1), [A, B, rohre]), bis = useMemo(() => [0, 1].map((k) => Math.max(A[k + 1], B[k + 1], ...rohre.map((r) => r[k])) + 1), [A, B, rohre]), mitte = [0, 1].map((k) => (von[k] + bis[k]) / 2);
  const weg = treffpunkte(brett, folge), quer = geklappt(weg.map((p) => p.slice(1)), klapp, mitte), orte = weg.map((p, i): V3 => [p[0], quer[i][0], quer[i][1]]), breit = quer.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - quer[i][0], p[1] - quer[i][1]), 0);
  const misch = (a: number, b: number) => a + (b - a) * klapp, ecke = (v: number, q: number[]): V3 => [v < 0 ? 0 : L, misch(q[0], mitte[0] + v * (breit / 2 + 1)), misch(q[1], mitte[1] + v)];
  const neuste = useRef(folge);
  neuste.current = folge;
  const nr = (r: number) => folge.findIndex((f) => f[0] === r), setze = (neu: [number, number][], mit = false) => onStand?.({ art: "kontrollflug", folge: neu }, mit), marke = (r: number, x: number, mit = false): boolean => { const n = Math.max(0, Math.min(L, x)), f0 = neuste.current, i = f0.findIndex((f) => f[0] === r), anders = i >= 0 && f0[i][1] !== n; if (anders) setze(f0.map((f, k) => (k === i ? [r, n] : f)), mit); return anders; };
  /** in den Flug nehmen; ist er voll, ersetzt das neue Rohr das letzte */
  const dazu = (r: number, x: number) => { setWahl(r); if (nr(r) < 0) setze([...(folge.length < beruehren ? folge : folge.slice(0, -1)), [r, x]]); };
  const stab = (r: number): [V, V] => { const i = nr(r), q = i < 0 ? rohre[r] : quer[i + 1]; return [[0, ...q], [L, ...q]]; };
  const unter = (p: Stelle) => {
    const nah = folge.map(([r], i) => { const [x, y] = raum.P(orte[i + 1]); return { r, d: Math.hypot(x - p.x, y - p.y) }; }).sort((a, b) => a.d - b.d)[0];
    if (nah && nah.d <= Math.max(22 * p.je, 13)) return { r: nah.r, punkt: true, u: 0, lang: amStab(raum, p, ...stab(nah.r)).lang };
    const s = rohre.map((_, r) => ({ r, ...amStab(raum, p, ...stab(r)) })).sort((a, b) => a.d - b.d)[0];
    return s.d <= Math.max(22 * p.je, 12) ? { r: s.r, punkt: false, u: s.u, lang: s.lang } : null;
  };
  const raum = useRaum({
    spielt, start: START, mitte: [L / 2, mitte[0], mitte[1]], radius: Math.hypot(L, bis[0] - von[0], bis[1] - von[1]) / 2, passend: [ecke(-1, von), ecke(1, bis)], hoehe: 288, rand: 16, oben: 50, punkte: [], onTipp: () => {},
    onLeer: (p) => { const g = unter(p); if (!g) return; const x = g.lang < 12 ? 0 : Math.round(g.u * L); if (nr(g.r) < 0) dazu(g.r, x); else { setWahl(g.r); if (!g.punkt && g.lang >= 12) marke(g.r, x); } },
    greif: (p) => { const g = unter(p); let mit = false; return g?.punkt && g.lang >= 12 ? (q) => { setWahl(g.r); mit = marke(g.r, Math.round(amStab(raum, q, ...stab(g.r)).u * L), mit) || mit; } : null; },
    fahrt: gut ? (u, ab) => zwischen(ab, FLACH, teil(u, 0.44, 0.9)) : undefined,
  });
  const gewaehlt = wahl !== null && nr(wahl) >= 0 ? wahl : null, jetzt = gewaehlt === null ? 0 : folge[nr(gewaehlt)][1], gitter = klapp ? 0 : Math.max(0, Math.min(1, (raum.zu([1, 0, 0]) - 0.93) / 0.06)), laengsAn = gitter === 1 && raum.zu([1, 0, 0]) > 0.9999;
  // Zahlen an der Kante des Bodens, die im Bild am tiefsten liegt
  const boden = [0, 1].flatMap((i) => [0, 1].map((k): V => [0, i ? bis[0] : von[0], k ? bis[1] : von[1]])).sort((a, b) => raum.P([L / 2, b[1], b[2]])[1] - raum.P([L / 2, a[1], a[2]])[1])[0], funf = raum.P([5, boden[1], boden[2]])[0] - raum.P([0, boden[1], boden[2]])[0];
  const reihe = rohre.map((_, r) => r).sort((a, b) => raum.fern(stab(b)[0]) + raum.fern(stab(b)[1]) - raum.fern(stab(a)[0]) - raum.fern(stab(a)[1]));
  const strecken = orte.slice(1).map((p, i) => laenge3(minus3(p, orte[i]))), drohne = (() => { let s = flug * strecken.reduce((x, y) => x + y, 0); for (const [i, l] of strecken.entries()) { if (s <= l || i === strecken.length - 1) return plus3(orte[i], mal3(minus3(orte[i + 1], orte[i]), l ? Math.min(1, s / l) : 0)); s -= l; } return orte[0]; })();
  const [dx, dy] = raum.P(drohne);
  return (
    <RaumBrett
      raum={raum} klasse="knb-kontrollflug knb-stangen" eng={104} weit={52} name={`Langer Raum mit ${rohre.length} parallelen Rohren, Start A und Ziel B. ${folge.length ? `Flug über ${folge.map(([r, x]) => `${FARBNAMEN[r]} bei Marke ${x}`).join(", dann ")}.` : "Der Flug berührt noch kein Rohr."}`}
      sichten={[{ name: "Von oben", sicht: { ...VON_OBEN, dreh: -90 }, bild: <path d="M0 -9V-1M-3.6 -4.2L0 -0.6L3.6 -4.2M-8 5L0 1.6L8 5L0 8.6Z" /> }]}
      links={<button type="button" className={`st-laengs${laengsAn ? " an" : ""}`} data-keep-enter onClick={() => raum.zeige(LANG)}><svg viewBox="-12 -12 24 24" aria-hidden="true">{LAENGS}</svg>Längs der Rohre</button>}
      unten={<Leiste
        zwei spielt={spielt} onWahl={(id) => dazu(+id, 0)} was={gewaehlt === null ? "" : `Treffpunkt ${FARBNAMEN[gewaehlt]}`} schritt={[gewaehlt !== null && jetzt > 0, gewaehlt !== null && jetzt < L]} onSchritt={(d) => gewaehlt !== null && marke(gewaehlt, jetzt + d)}
        teile={rohre.map((_, r) => { const i = nr(r), drin = i >= 0; return { id: String(r), f: r, name: drin && beruehren > 1 ? `${i + 1}. ${FARBNAMEN[r]}` : FARBNAMEN[r], wert: drin ? <><span className="st-wort">Marke </span>{folge[i][1]}</> : "frei", laut: `Rohr ${FARBNAMEN[r]}: ${drin ? `${i + 1}. im Flug, Marke ${folge[i][1]}` : "nicht im Flug"}`, an: r === gewaehlt && spielt, leer: !drin }; })}
        mehr={<button type="button" className="st-textknopf" data-keep-enter disabled={!spielt || gewaehlt === null} onClick={() => { setze(folge.filter((f) => f[0] !== gewaehlt)); setWahl(null); }}>Weglassen</button>}
      />}
    >
      <g opacity={1 - klapp}>
        <Kasten raum={raum} von={[0, von[0], von[1]]} bis={[L, bis[0], bis[1]]} />
        {gitter > 0 && <path className="gitter" opacity={gitter} d={[0, 1].flatMap((k) => Array.from({ length: bis[k] - von[k] + 1 }, (_, i) => { const e = [von, bis].map((g): V => (k ? [L, g[0], von[1] + i] : [L, von[0] + i, g[1]])); return `M${raum.weg(e)}`; })).join("")} />}
        {Math.abs(funf) > 20 && Array.from({ length: Math.floor(L / 5) + 1 }, (_, i) => { const [x, y] = raum.P([5 * i, boden[1], boden[2]]); return <Schild key={i} klasse="zahl klein" g={11} x={x} y={y + 9} text={String(5 * i)} />; })}
      </g>
      {klapp > 0 && orte.slice(1).map((_, i) => <path key={i} className={`flaeche n${i % 2}`} opacity={klapp} d={`M${raum.weg([[0, ...quer[i]], [L, ...quer[i]], [L, ...quer[i + 1]], [0, ...quer[i + 1]]])}Z`} />)}
      {reihe.map((r) => <g key={r} opacity={nr(r) < 0 ? 1 - klapp : 1}><Stab raum={raum} a={stab(r)[0]} b={stab(r)[1]} f={r} blass={nr(r) < 0 && folge.length === beruehren} marken={Array.from({ length: L + 1 }, (_, x): V => [x, ...stab(r)[0].slice(1)])} gross={(i) => i % 5 === 0} /></g>)}
      <path className="flug saum" d={`M${raum.weg(orte)}`} /><path className="flug" d={`M${raum.weg(orte)}`} />
      {folge.map(([r], i) => { const [x, y] = raum.P(orte[i + 1]); return <g key={r} className={`treff f${r}`} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>{r === gewaehlt && spielt && <circle className="ring" r={12.5} />}<circle className="kugel" r={8.2} />{beruehren > 1 && <text fontSize={11}>{i + 1}</text>}</g>; })}
      <g className="drohne" transform={`translate(${dx.toFixed(1)} ${(dy - (flug > 0 ? 0 : 17)).toFixed(1)})`} opacity={gitter > 0.5 || (gut && flug === 1) ? 0 : 1}><path className="arm" d="M-9 -3H9M-9 -3V-6M9 -3V-6" /><path className="blatt" d="M-14 -6.4H-4M4 -6.4H14" /><rect x={-5} y={-5} width={10} height={6.4} rx={2.6} /></g>
      {namensorte(raum, rohre.map((_, r) => stab(r)), orte, 52).map(([x, y], r) => <g key={r} className={`f${r}`} opacity={nr(r) < 0 ? 1 - klapp : 1}><Schild x={x} y={y} text={FARBNAMEN[r]} /></g>)}
      {(["A", "B"] as const).map((n, i) => { const [x, y] = raum.P(orte[i ? orte.length - 1 : 0]); return <g key={n} className="halt" transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}><rect x={-9.5} y={-9.5} width={19} height={19} rx={5} /><text fontSize={13}>{n}</text></g>; })}
    </RaumBrett>
  );
}
