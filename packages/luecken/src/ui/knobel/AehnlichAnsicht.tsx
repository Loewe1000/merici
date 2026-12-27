// Ansicht der Brettart „aehnlich“: Papier zerschneiden. Von einem Randpunkt zum anderen ziehen oder beide antippen; nach dem ersten leuchten die Punkte, zu
// denen ein Schnitt möglich ist. Nach dem Lösen drehen und klappen sich die Dreiecke und legen sich ineinander.
import { useMemo, useState } from "react";
import { randpunkte, teile2, teileVon, type AehnlichBrett, type Schnitt } from "../../content/knobel/art-aehnlich";
import type { Zelle } from "../../content/knobel";
import { FUSS, MitFuss, useHinweis } from "./EbenenTeile";
import { useFinger, type Stelle } from "./finger";
import { teil, useAblauf, useLage } from "./lage";
import { masse, type BrettProps } from "./typen";
import "./aehnlich.css";

const WEIT = 366;
type P = readonly [number, number];
const gleich = (a: P | null, b: P | null) => !!a && !!b && a[0] === b[0] && a[1] === b[1];
/** Dreieck als [Ecke am kleinsten Winkel, Richtung der längsten Seite, Länge, dritte Ecke längs, quer]; quer kann negativ sein (gespiegelt) */
function zerlegt(d: readonly P[]) {
  const l = (i: number) => Math.hypot(d[(i + 1) % 3][0] - d[(i + 2) % 3][0], d[(i + 1) % 3][1] - d[(i + 2) % 3][1]), reihe = [0, 1, 2].sort((i, j) => l(i) - l(j)), [a, b, c] = reihe.map((i) => d[i]);
  const w = Math.atan2(b[1] - a[1], b[0] - a[0]), u = Math.cos(w), v = Math.sin(w), lang = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return { a, w, lang, laengs: (c[0] - a[0]) * u + (c[1] - a[1]) * v, quer: -(c[0] - a[0]) * v + (c[1] - a[1]) * u };
}

export default function AehnlichAnsicht({ brett, stand, onStand, stellen }: BrettProps<AehnlichBrett>) {
  const { blatt } = brett, { schnitte } = stand, spielt = !!onStand, xMax = Math.max(...blatt.map((p) => p[0])), yMax = Math.max(...blatt.map((p) => p[1]));
  const S = Math.min(80, WEIT / (xMax + 1), 358 / (yMax + 1)), B = Math.max(WEIT * 0.8, (xMax + 1) * S), H = (yMax + 1) * S, links = (B - xMax * S) / 2, X = (x: number) => links + x * S, Y = (y: number) => H - (y + 0.5) * S;
  const stelle = JSON.stringify(schnitte), [hinweis, sag] = useHinweis(stelle), noch = brett.teile - 1 - schnitte.length, t = useAblauf(), { ablauf } = useLage(), gut = ablauf?.status === "ok" && t !== null;
  const teile = useMemo(() => teileVon(brett, schnitte) ?? [blatt], [brett, blatt, schnitte]);
  const punkte = useMemo(() => { const alle = new Map<string, Zelle>(); teile.forEach((d) => randpunkte(d).forEach((p) => alle.set(p.join(), p))); return [...alle.values()]; }, [teile]);
  const [gewaehlt, setGewaehlt] = useState<Zelle | null>(null), [zug, setZug] = useState<{ /** hier aufgesetzt */ druck: Zelle; von: Zelle; frei: P; nach: Zelle | null; weit: boolean } | null>(null);
  const von = zug?.von ?? (gewaehlt && punkte.some((p) => gleich(p, gewaehlt)) ? gewaehlt : null), ziele = useMemo(() => (von ? punkte.filter((p) => teile.some((d) => teile2(d, von, p))) : []), [von, punkte, teile]);

  const nah = (p: Stelle, liste: readonly Zelle[], hoechstens = 30): Zelle | null => { const o = liste.map((q) => ({ q, d: Math.hypot(X(q[0]) - p.x, Y(q[1]) - p.y) })).sort((a, b) => a.d - b.d)[0]; return o && o.d <= Math.max(0.55 * S, hoechstens * p.je) ? o.q : null; };
  const schneide = (a: Zelle, b: Zelle) => {
    setGewaehlt(null);
    if (noch <= 0) sag(`Es sind schon ${brett.teile} Teile. „Zurück“ nimmt den letzten Schnitt weg.`);
    else if (teile.some((d) => teile2(d, a, b))) onStand?.({ art: "aehnlich", schnitte: [...schnitte, [a[0], a[1], b[0], b[1]] satisfies Schnitt] });
    else sag("Dort geht kein gerader Schnitt durch ein einziges Teil.");
  };
  const { svg, griff } = useFinger(spielt, {
    runter: (p) => { const q = nah(p, punkte); const passt = !!q && !!gewaehlt && ziele.some((z) => gleich(z, q)); if (q) setZug({ druck: q, von: passt ? gewaehlt! : q, frei: [p.x, p.y], nach: passt ? q : null, weit: false }); else setGewaehlt(null); },
    fahr: (p) => setZug((z) => { if (!z || (!p.weit && !z.weit)) return z; const da = nah(p, punkte.filter((q) => teile.some((d) => teile2(d, z.druck, q)))); return { ...z, von: z.druck, weit: true, frei: [p.x, p.y], nach: da }; }),
    hoch: (p) => {
      if (!zug) return;
      setZug(null);
      if (zug.weit) { const q = zug.nach ?? nah(p, punkte); if (q && !gleich(q, zug.von)) schneide(zug.von, q); else setGewaehlt(null); return; }
      if (zug.nach && gewaehlt) { schneide(gewaehlt, zug.nach); return; }
      if (noch <= 0) { schneide(zug.von, zug.von); return; }
      setGewaehlt(gleich(gewaehlt, zug.von) ? null : zug.von);
    },
    ab: () => setZug(null),
  });

  // ---- Endbild: alle ineinander, die Ecke mit dem kleinsten Winkel liegt überall gleich ----
  const u = gut ? teil(t!, 0.06, 0.94) : 0, markiert = new Set((stellen ?? []).map((l) => l[0]));
  const familie = useMemo(() => {
    if (!gut || teile.some((d) => d.length !== 3)) return null;
    const alle = teile.map((d, i) => ({ i, ...zerlegt(d) })).sort((a, b) => b.lang - a.lang), gross = alle[0], passt = Math.min(1.5, (xMax + 0.5) / gross.lang, (yMax + 0.5) / Math.abs(gross.quer)), ecke: P = [(xMax - gross.lang * passt) / 2, (yMax - Math.abs(gross.quer) * passt) / 2];
    return { alle, passt, ecke };
  }, [gut, teile, xMax, yMax]);
  const dreieck = (f: ReturnType<typeof zerlegt>): string => {
    const { ecke, passt } = familie!, w = Math.atan2(Math.sin(f.w), Math.cos(f.w)) * (1 - u), k = 1 + (passt - 1) * u - 0.4 * Math.sin(Math.PI * u), s = f.quer < 0 ? 1 - 2 * u : 1;
    // um den Schwerpunkt drehen, der geradeaus wandert; gespiegelte Dreiecke klappen dabei um: die dritte Ecke geht durch die längste Seite
    const mx = (f.lang + f.laengs) / 3, my = f.quer / 3, [c, d] = [Math.cos(f.w), Math.sin(f.w)], von: P = [f.a[0] + mx * c - my * d, f.a[1] + mx * d + my * c], nach: P = [ecke[0] + passt * mx, ecke[1] + passt * Math.abs(my)], m: P = [von[0] + (nach[0] - von[0]) * u, von[1] + (nach[1] - von[1]) * u];
    const punkte = [[0, 0], [f.lang, 0], [f.laengs, f.quer * s]].map(([x, y]) => { const p = x - mx, q = y - my * s; return [X(m[0] + k * (p * Math.cos(w) - q * Math.sin(w))), Y(m[1] + k * (p * Math.sin(w) + q * Math.cos(w)))]; });
    // unterwegs nie über den Rand hinaus: was zu groß ist, kurz kleiner, dann hineinrücken
    const enden = [0, 1].map((a) => { const l = punkte.map((p) => p[a]); return [Math.min(...l), Math.max(...l)]; }), f1 = Math.min(1, (B - 8) / (enden[0][1] - enden[0][0]), (H - 8) / (enden[1][1] - enden[1][0]));
    const hinein = [B, H].map((g, a) => { const m0 = (enden[a][0] + enden[a][1]) / 2, halb = ((enden[a][1] - enden[a][0]) / 2) * f1, mitte = Math.max(4 + halb, Math.min(g - 4 - halb, m0)); return (v: number) => mitte + (v - m0) * f1; });
    return punkte.map(([x, y]) => `${hinein[0](x)},${hinein[1](y)}`).join(" ");
  };
  const schrumpf = (d: readonly P[]) => { const m = [0, 1].map((k) => d.reduce((s, p) => s + p[k], 0) / d.length), eng = schnitte.length ? 1 : 0; return d.map(([x, y]) => { const l = Math.hypot(x - m[0], y - m[1]) || 1, f = 1 - (eng * 1.6) / (l * S); return `${X(m[0] + (x - m[0]) * f)},${Y(m[1] + (y - m[1]) * f)}`; }).join(" "); };
  const strecke = zug?.weit ? [zug.von, zug.nach ? [X(zug.nach[0]), Y(zug.nach[1])] : zug.frei] as const : null, ort = (p: P) => p.join(" | ");
  return (
    <MitFuss
      klasse="knb-familie" spielt={spielt} hinweis={hinweis} noch={noch} von={brett.teile - 1} wort={["Schnitt", "Schnitte"]}
      feld={
        <div className="knb" style={masse(B / 40, H / 40, FUSS)}>
          <svg ref={svg} className="knb-svg" viewBox={`0 0 ${B} ${H}`} role="group" aria-label={`Blatt mit den Ecken ${blatt.map(ort).join(", ")}. ${schnitte.length ? `Schnitte ${schnitte.map(([a, b, c, d]) => `von ${a} | ${b} nach ${c} | ${d}`).join("; ")}.` : "Noch kein Schnitt."}`} {...griff}>
            <rect className="himmel" x={1} y={1} width={B - 2} height={H - 2} rx={14} />
            <g className="gitter" opacity={1 - u}>{Array.from({ length: xMax + 1 }, (_, x) => <path key={`x${x}`} d={`M${X(x)},${Y(0)}V${Y(yMax)}`} />)}{Array.from({ length: yMax + 1 }, (_, y) => <path key={`y${y}`} d={`M${X(0)},${Y(y)}H${X(xMax)}`} />)}</g>
            {familie ? familie.alle.map((f, k) => <polygon key={f.i} className={`teil da f${k % 5}`} points={dreieck(f)} />) : (
              <>
                {teile.map((d, i) => <polygon key={i} className={"teil" + (markiert.has(i) ? " falsch" : "")} points={schrumpf(d)} />)}
                <g className="kaestchen">{Array.from({ length: xMax + 1 }, (_, x) => Array.from({ length: yMax + 1 }, (_, y) => <circle key={`${x}|${y}`} cx={X(x)} cy={Y(y)} r={1.7} />))}</g>
                {spielt && noch > 0 && punkte.map((p) => { const an = gleich(p, von), offen = ziele.some((q) => gleich(q, p)); return <circle key={p.join()} className={"marke" + (an ? " an" : offen ? " offen" : von ? " leise" : "")} cx={X(p[0])} cy={Y(p[1])} r={an ? 9 : offen ? 6.5 : 4.6} />; })}
                {strecke && <path className={"schnitt" + (zug!.nach ? " fest" : "")} d={`M${X(strecke[0][0])},${Y(strecke[0][1])}L${strecke[1][0]},${strecke[1][1]}`} />}
              </>
            )}
          </svg>
        </div>
      }
    />
  );
}
