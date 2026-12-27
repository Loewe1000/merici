// Brettart „haut“: Glaswürfel mit 26 Plätzen, den man mit dem Finger dreht. Tippen setzt oder entfernt einen Punkt; ab drei Punkten spannt sich die Haut
// sofort mit. Ist es gelöst, dreht sich der Würfel einmal, und die Haut zerfällt in Pyramiden mit ihren Anteilen.
import { useMemo, useState } from "react";
import { allePunkte, anteil, ecke, erlaubt, flach, gleich3, huelle, PLAETZE, pyramiden, volumen, type HautBrett, type Punkt3 } from "../../content/knobel/art-haut";
import { FUSS, MitFuss, useHinweis } from "./EbenenTeile";
import { useFinger } from "./finger";
import { SvgTerm } from "./Gesetzt";
import { teil, useAblauf, useLage } from "./lage";
import { masse, type BrettProps } from "./typen";
import "./haut.css";

const WEIT = 366, H = 306, S = 101, GRAD = Math.PI / 180;
type V = readonly [number, number, number];
interface Sicht { dreh: number; kipp: number }
/** so liegen alle 26 Plätze mindestens 45 px auseinander */
const START: Sicht = { dreh: 28.5, kipp: 12.5 };
const mal = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const SEITEN = [0, 1, 2].flatMap((a) => [0, 2].map((e) => ({ a, e, n: [0, 1, 2].map((i) => (i === a ? e - 1 : 0)) as unknown as V })));
const aufSeite = (a: number, e: number, m: number, n: number): V => { const p = [0, 0, 0], [i, j] = [0, 1, 2].filter((k) => k !== a); p[a] = e; p[i] = m; p[j] = n; return p as unknown as V; };
/** Würfelkanten mit ihren beiden Seiten */
const KANTEN = [0, 1, 2].flatMap((a) => { const [i, j] = [0, 1, 2].filter((k) => k !== a); return [0, 2].flatMap((m) => [0, 2].map((n) => { const p = [0, 0, 0], q = [0, 0, 0]; p[i] = q[i] = m; p[j] = q[j] = n; q[a] = 2; return { von: p as unknown as V, bis: q as unknown as V, an: [[i, m], [j, n]] }; })); });

export default function HautAnsicht({ brett, stand, onStand }: BrettProps<HautBrett>) {
  const spielt = !!onStand, t = useAblauf(), { ablauf, tipps, geprueft, alt } = useLage(), [hinweis, sage] = useHinweis(JSON.stringify(stand.punkte)), [sicht, setSicht] = useState<Sicht>(START), [dreht, setDreht] = useState<{ x: number; y: number; ab: Sicht } | null>(null);
  const alle = useMemo(() => allePunkte(brett, stand), [brett, stand]), flaechen = useMemo(() => huelle(alle), [alle]), platt = useMemo(() => (flaechen.length ? null : flach(alle)), [flaechen, alle]), fehlen = brett.punkte - alle.length;
  const gut = ablauf?.status === "ok" && t !== null, rund = gut ? 360 * teil(t!, 0, 0.75) : 0, auf = gut ? teil(t!, 0.45, 0.9) : 0;
  const dreh = (sicht.dreh + rund) * GRAD, kipp = (sicht.kipp + (gut ? (20 - sicht.kipp) * teil(t!, 0, 0.5) : 0)) * GRAD, [c, s, ck, sk] = [Math.cos(dreh), Math.sin(dreh), Math.cos(kipp), Math.sin(kipp)], r: V = [c, s, 0], hoch: V = [-s * sk, c * sk, ck], zu: V = [s * ck, -c * ck, sk];
  const P = (p: V): [number, number] => { const q: V = [p[0] - 1, p[1] - 1, p[2] - 1]; return [WEIT / 2 + mal(q, r) * S * gross, H / 2 - mal(q, hoch) * S * gross]; }, tief = (p: V) => mal([p[0] - 1, p[1] - 1, p[2] - 1], zu), pf = (l: readonly V[]) => l.map((p) => P(p).map((x) => x.toFixed(1)).join(" ")).join("L");
  const vorn = (n: V) => mal(n, zu) > 0.01, sichtbar = (p: V) => SEITEN.some((f) => p[f.a] === f.e && vorn(f.n));

  const setze = (p: Punkt3) => {
    const da = stand.punkte.findIndex((q) => gleich3(p, q));
    if (da >= 0) { onStand?.({ art: "haut", punkte: stand.punkte.filter((_, i) => i !== da) }); return; }
    if (!erlaubt(brett, p)) { sage(brett.fest.some((f) => gleich3(f, p)) ? "Dieser Punkt ist fest." : "Die Ecken des Würfels sind gesperrt."); return; }
    // sind alle gesetzt, wandert der zuletzt gesetzte Punkt
    onStand?.({ art: "haut", punkte: [...(fehlen ? stand.punkte : stand.punkte.slice(0, -1)), p] });
  };
  const { svg, griff } = useFinger(spielt, {
    runter: (p) => setDreht({ x: p.x / p.je, y: p.y / p.je, ab: sicht }),
    fahr: (p) => { if (p.weit && dreht) setSicht({ dreh: dreht.ab.dreh - (p.x / p.je - dreht.x) * 0.55, kipp: Math.max(-84, Math.min(84, dreht.ab.kipp + (p.y / p.je - dreht.y) * 0.45)) }); },
    hoch: (p) => {
      setDreht(null);
      if (p.weit) return;
      // der nächste Platz; liegen zwei fast übereinander, zählt der vordere
      const nah = PLAETZE.map((o) => { const [x, y] = P(o); return { o, d: Math.hypot(x - p.x, y - p.y) }; }).filter((o) => o.d <= Math.max(26 * p.je, 26)).sort((a, b) => (Math.abs(a.d - b.d) < 9 ? tief(b.o) - tief(a.o) : a.d - b.d))[0];
      if (nah) setze(nah.o);
    },
    ab: () => setDreht(null),
  });
  const gedreht = Math.abs(sicht.dreh - START.dreh) + Math.abs(sicht.kipp - START.kipp) > 2, letzter = stand.punkte.at(-1), was = (p: V) => ["Würfelecke", "Kantenmitte", "Seitenmitte"][p.filter((n) => n === 1).length];

  // ---- Haut: ganz oder in Pyramiden zerlegt ----
  const teile = gut ? pyramiden(alle, flaechen) : [], schwer = (l: readonly V[]): V => [0, 1, 2].map((k) => l.reduce((a, p) => a + p[k], 0) / l.length) as unknown as V, mitte = schwer(alle), weit = teile.length > 1 ? auf * 0.62 : 0, gross = 1 - 0.24 * (teile.length > 1 ? auf : 0);
  const koerper = (gut ? teile.map((e) => { const p = e.map((i) => alle[i]), m = schwer(p); return { p, f: huelle(p), weg: ((d) => d.map((x) => (x * weit) / (Math.hypot(...d) || 1)))(m.map((x, k) => x - mitte[k])) as unknown as V, wert: anteil(volumen(p)) }; }) : [{ p: alle, f: flaechen, weg: [0, 0, 0] as V, wert: "" }]).sort((a, b) => tief(schwer(a.p)) - tief(schwer(b.p)));
  const haut = (k: (typeof koerper)[number], i: number) => {
    const p = k.p.map((q) => [q[0] + k.weg[0], q[1] + k.weg[1], q[2] + k.weg[2]] as unknown as V), kanten = new Map<string, { l: [V, V]; auf: boolean }>();
    for (const f of k.f) f.ecken.forEach((a, j) => { const b = f.ecken[(j + 1) % f.ecken.length], name = a < b ? `${a} ${b}` : `${b} ${a}`; kanten.set(name, { l: [p[a], p[b]], auf: vorn(f.normale) || !!kanten.get(name)?.auf }); });
    return (
      <g key={i} className="haut">
        {k.f.filter((f) => !vorn(f.normale)).map((f, j) => <path key={`h${j}`} className="innen" d={`M${pf(f.ecken.map((e) => p[e]))}Z`} />)}
        {[...kanten].map(([name, { l, auf: v }]) => !v && <path key={name} className="naht hinten" d={`M${pf(l)}`} />)}
        {k.f.filter((f) => vorn(f.normale)).map((f, j) => { const l = Math.hypot(...f.normale); return <path key={`v${j}`} className="aussen" style={{ fillOpacity: 0.34 + 0.3 * Math.max(0, mal(f.normale, [-0.35 * c + 0.4 * s, -0.35 * s - 0.4 * c, 0.85]) / l) }} d={`M${pf(f.ecken.map((e) => p[e]))}Z`} />; })}
        {[...kanten].map(([name, { l, auf: v }]) => v && <path key={name} className="naht" d={`M${pf(l)}`} />)}
      </g>
    );
  };
  // Schilder mit den Anteilen auf den Teilen, so weit auseinandergeschoben, dass sich keine zwei decken
  const schilder = koerper.map((k) => { const m = schwer(k.p); return P([m[0] + k.weg[0], m[1] + k.weg[1], m[2] + k.weg[2]]); });
  for (let n = 0; n < 30; n++) for (let i = 0; i < schilder.length; i++) for (let j = 0; j < i; j++) { const [a, b] = [schilder[i], schilder[j]], dx = a[0] - b[0], dy = a[1] - b[1]; if (Math.abs(dx) < 34 && Math.abs(dy) < 42) { const s = dx < 0 ? -2 : 2; a[0] += s; b[0] -= s; } }
  const punkt = (p: V) => {
    const [x, y] = P(p), v = sichtbar(p), fest = brett.fest.some((f) => gleich3(f, p)), gesetzt = stand.punkte.some((q) => gleich3(p, q)), zu3 = !!brett.ohneEcken && ecke(p), nr = alle.findIndex((q) => gleich3(q, p)), stumpf = !!geprueft && !alt && !gut && !fehlen && nr >= 0 && flaechen.length > 0 && !flaechen.some((f) => f.ecken.includes(nr));
    if (gut && nr < 0) return null;
    return (
      <g key={p.join("")} className={`platz${v ? "" : " hinten"}${fest ? " fest" : gesetzt ? " gesetzt" : ""}${stumpf ? " stumpf" : ""}`} transform={`translate(${x} ${y})`} opacity={gut ? 1 - auf : 1}>
        {(tipps ?? 0) >= 3 && brett.tipp && gleich3(brett.tipp, p) && !gut && <><circle className="tipp aussenrand" r={14} /><circle className="tipp" r={14} /></>}
        {spielt && letzter && gleich3(letzter, p) && !fehlen && <circle className="letzter" r={14} />}
        {stumpf && <circle className="einwand" r={17} />}
        {fest ? <rect x={-8} y={-8} width={16} height={16} rx={3} /> : gesetzt ? <circle r={9} /> : zu3 ? <path className="gesperrt" d="M-4 -4L4 4M4 -4L-4 4" /> : <circle r={v ? 5 : 3.8} />}
        {fest && <path className="schloss" d="M-3 0V-2.2A3 3 0 0 1 3 -2.2V0M-4 0H4V4.4H-4Z" />}
      </g>
    );
  };
  const hinten = PLAETZE.filter((p) => !sichtbar(p)), da = PLAETZE.filter((p) => sichtbar(p)), wichtig = (p: V) => alle.some((q) => gleich3(p, q));
  return (
    <MitFuss
      klasse="knb-haut" spielt={spielt} hinweis={hinweis}
      mehr={
        <div className="haut-fuss">
          <p className="knb-noch">{fehlen ? `Noch ${fehlen} ${fehlen === 1 ? "Punkt" : "Punkte"}. Tippen setzt, Ziehen dreht.` : letzter ? "Weiter tippen versetzt den letzten Punkt." : ""}</p>
          <button type="button" className="heim" data-keep-enter disabled={!gedreht || !spielt} aria-label="Würfel zurückdrehen" onClick={() => setSicht(START)}><svg viewBox="-12 -12 24 24" aria-hidden="true"><path d="M-6.5,-3.4A7.4,7.4 0 1 1 -7,3M-7.4,-9V-3H-1.4" /></svg></button>
        </div>
      }
      feld={
        <div className="knb" style={masse(WEIT / 40, H / 40, FUSS)}>
          <svg ref={svg} className="knb-svg" viewBox={`0 0 ${WEIT} ${H}`} role="group" aria-label={`Würfel mit ${brett.fest.length} festen und ${stand.punkte.length} eigenen Punkten.${stand.punkte.length ? ` Eigene: ${stand.punkte.map(was).join(", ")}.` : ""}${gut ? ` Die Haut besteht aus ${koerper.map((k) => k.wert).join(" und ")} des Würfels.` : ""}`} {...griff}>
            <g className="wuerfel" opacity={1 - 0.6 * (weit / 0.62)}>
              {SEITEN.filter((f) => !vorn(f.n)).map((f) => <path key={`${f.a}${f.e}`} className="wand" d={`M${pf([[0, 0], [2, 0], [2, 2], [0, 2]].map(([m, n]) => aufSeite(f.a, f.e, m, n)))}Z`} />)}
              {KANTEN.map((k, i) => !k.an.some(([a, e]) => vorn(SEITEN.find((f) => f.a === a && f.e === e)!.n)) && <path key={i} className="kante hinten" d={`M${pf([k.von, k.bis])}`} />)}
            </g>
            {hinten.filter((p) => !wichtig(p)).map(punkt)}
            {platt ? <path className="aussen flach" d={`M${pf(platt.map((i) => alle[i]))}Z`} /> : koerper.map(haut)}
            <g className="wuerfel" opacity={1 - 0.6 * (weit / 0.62)}>
              {SEITEN.filter((f) => vorn(f.n)).map((f) => <path key={`${f.a}${f.e}`} className="hilfe" d={`M${pf([aufSeite(f.a, f.e, 1, 0), aufSeite(f.a, f.e, 1, 2)])}M${pf([aufSeite(f.a, f.e, 0, 1), aufSeite(f.a, f.e, 2, 1)])}`} />)}
              {KANTEN.map((k, i) => k.an.some(([a, e]) => vorn(SEITEN.find((f) => f.a === a && f.e === e)!.n)) && <path key={i} className="kante" d={`M${pf([k.von, k.bis])}`} />)}
            </g>
            {hinten.filter(wichtig).map(punkt)}{da.map(punkt)}
            {auf > 0 && koerper.map((k, i) => { const [x, y] = schilder[i], b = Math.max(24, k.wert.length * 6 + 8); return <g key={i} className="anteil" opacity={auf}><rect x={x - b / 2} y={y - 19} width={b} height={38} rx={8} /><SvgTerm text={k.wert} x={x} y={y} g={15} /></g>; })}
          </svg>
        </div>
      }
    />
  );
}
