// Ansicht der Brettart „regression“: Messungen auf einem Gitter. neu: Platz antippen setzt einen Punkt, Punkt antippen nimmt ihn weg, Ziehen verschiebt ihn.
// schieben: Platz über oder unter einem Punkt antippen oder den Punkt ziehen. teilen: Punkt antippen wechselt Kreis, Quadrat, keiner.
// Die eigene Gerade kommt erst nach „Prüfen“, sie dreht sich aus der vorigen Lage hinein; frühere bleiben blass stehen.
import { useEffect, useRef, useState } from "react";
import type { Zelle } from "../../content/knobel";
import { gerade, punkteVon, regression, trifft, verschoben, XMAX, YMAX, ZWEI, type RegressionBrett, type RegressionStand } from "../../content/knobel/art-regression";
import { useHinweis } from "./EbenenTeile";
import { useFinger, type Stelle } from "./finger";
import { teil, useAblauf, useLage } from "./lage";
import { masse, type BrettProps } from "./typen";
import "./regression.css";

interface G { m: number; c: number }
const WEIT = 366, OBEN = 20, FUSS = 46, gleich = (p: readonly number[], q: readonly number[]) => p[0] === q[0] && p[1] === q[1];
const linie = (g: ReturnType<typeof regression>): G | null => g && { m: g.m / g.n, c: g.c / g.n };
/** Stück einer Geraden im Gitter; null = ganz außerhalb */
function stueck({ m, c }: G): [Zelle, Zelle] | null {
  const x = [0, XMAX, ...(m ? [(0 - c) / m, (YMAX - c) / m] : [])].filter((a) => a >= 0 && a <= XMAX && m * a + c >= -1e-9 && m * a + c <= YMAX + 1e-9).sort((a, b) => a - b);
  return x.length < 2 ? null : [[x[0], m * x[0] + c], [x.at(-1)!, m * x.at(-1)! + c]];
}

export default function RegressionAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<RegressionBrett>) {
  const { form, punkte, ziele } = brett, namen = brett.namen ?? [], spielt = !!onStand, t = useAblauf(), { ablauf, geprueft } = useLage(), lauf = t !== null && t < 1;
  const LINKS = 25, E = (WEIT - LINKS - (form === "teilen" ? Math.max(46, ...namen.map((n) => 15 + n.length * 7.8)) : 14)) / XMAX, HOCH = OBEN + YMAX * E + 30, X = (x: number) => LINKS + x * E, Y = (y: number) => OBEN + (YMAX - y) * E;
  const [hinweis, sag] = useHinweis(JSON.stringify(stand)), [zeiger, setZeiger] = useState<Zelle | null>(null), zug = useRef<{ i: number; dazu: boolean; ort: Zelle } | null>(null);
  const setze = (s: Partial<RegressionStand>, mit = false) => onStand?.({ ...stand, ...s }, mit), wert = (i: number, w: number, mit = false) => setze({ wert: stand.wert.map((v, k) => (k === i ? w : v)) }, mit);
  const platz = (p: Stelle): Zelle => [Math.max(0, Math.min(XMAX, Math.round((p.x - LINKS) / E))), Math.max(0, Math.min(YMAX, Math.round(YMAX - (p.y - OBEN) / E)))];
  const hier = (i: number): Zelle => (form === "schieben" ? [punkte[i][0], punkte[i][1] + stand.wert[i]] : punkte[i]);
  const nah = (liste: readonly (readonly number[])[], p: Stelle, weit: number) => liste.map(([x, y], i) => ({ i, d: Math.hypot(X(x) - p.x, Y(y) - p.y) })).filter((q) => q.d <= weit).sort((a, b) => a.d - b.d)[0]?.i ?? -1;
  const antippen = (q: Zelle) => {
    if (form === "neu") {
      if (stand.neu.some((r) => gleich(r, q))) setze({ neu: stand.neu.filter((r) => !gleich(r, q)) });
      else if (punkte.some((r) => gleich(r, q))) sag("Hier liegt schon eine Messung.");
      else if (stand.neu.length >= ZWEI) sag("Es sollen genau zwei sein. Verschieb einen oder tippe ihn weg.");
      else setze({ neu: [...stand.neu, q] });
    } else if (form === "schieben") {
      const i = punkte.findIndex((p) => p[0] === q[0]), d = q[1] - punkte[i][1];
      if (gleich(hier(i), q)) { if (stand.wert[i]) wert(i, 0); else sag("Tippe auf den Platz darüber oder darunter."); } else if (Math.abs(d) > 1) sag("Weiter als 1 lässt sich dieser Punkt nicht verschieben."); else wert(i, d);
    } else { const i = punkte.findIndex((p) => gleich(p, q)); if (i >= 0) wert(i, (stand.wert[i] + 1) % 3); }
  };
  const { svg, griff } = useFinger(spielt, {
    runter: (p) => {
      const weit = Math.max(22, 22 * p.je), i = form === "neu" ? nah(stand.neu, p, weit) : nah(punkte.map((_, k) => hier(k)), p, weit);
      zug.current = { i, dazu: false, ort: platz(p) };
      if (form === "neu" && i < 0) setZeiger(platz(p));
    },
    fahr: (p) => {
      const z = zug.current, q = platz(p);
      if (!z) return;
      if (form === "neu" && z.i < 0) setZeiger(q);
      if (!p.weit || z.i < 0) return;
      if (form === "neu" && !gleich(stand.neu[z.i], q) && ![...punkte, ...stand.neu].some((r) => gleich(r, q))) { setze({ neu: stand.neu.map((r, k) => (k === z.i ? q : r)) }, z.dazu); z.dazu = true; }
      if (form === "schieben") { const d = Math.max(-1, Math.min(1, q[1] - punkte[z.i][1])); if (d !== stand.wert[z.i]) { wert(z.i, d, z.dazu); z.dazu = true; } }
    },
    hoch: (p) => {
      const z = zug.current;
      zug.current = null; setZeiger(null);
      if (!z || z.dazu) return;
      if (form === "teilen") { if (z.i >= 0) antippen(punkte[z.i]); } else if (form === "neu") { if (z.i < 0 || !p.weit) antippen(z.i < 0 ? platz(p) : stand.neu[z.i]); } else if (!p.weit) antippen(platz(p));
    },
    ab: () => { zug.current = null; setZeiger(null); },
  });

  // ---- eigene Geraden ----
  const eigene = (s: RegressionStand) => ziele.map((_, i) => linie(regression(punkteVon(brett, s, i)))), jetzt = eigene(stand), alteStand = geprueft?.art === "regression" ? geprueft : null;
  const [frueher, setFrueher] = useState<{ n: string; g: (G | null)[] }[]>([]), schluessel = alteStand ? JSON.stringify([alteStand.neu, alteStand.wert]) : "";
  useEffect(() => { if (alteStand && !lauf) setFrueher((f) => (f.some((q) => q.n === schluessel) ? f : [...f.slice(-3), { n: schluessel, g: eigene(alteStand) }])); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [schluessel, lauf]);
  const selbst = JSON.stringify([stand.neu, stand.wert]), blass = frueher.filter((q) => t === null || q.n !== selbst), davor = blass.at(-1)?.g;
  const teile = ziele.length, uhr = (i: number) => (t === null ? 0 : teil(t, (i / teile) * 0.94, ((i + 0.66) / teile) * 0.94)), strich = (i: number) => (t === null ? 0 : teil(t, ((i + 0.6) / teile) * 0.94, ((i + 1) / teile) * 0.94));
  const gedreht = (i: number): G | null => {
    const g = jetzt[i];
    if (!g || t === null || uhr(i) === 0) return null;
    // gedreht wird um den Schwerpunkt der Messungen
    const alle = punkteVon(brett, stand, i), sx = alle.reduce((s, p) => s + p[0], 0) / alle.length, v = davor?.[i] ?? { m: 0, c: g.m * sx + g.c }, u = uhr(i), w = Math.atan(v.m) + (Math.atan(g.m) - Math.atan(v.m)) * u, h = v.m * sx + v.c + (g.m * sx + g.c - v.m * sx - v.c) * u;
    return { m: Math.tan(w), c: h - Math.tan(w) * sx };
  };
  const zeichne = (g: G | null, klasse: string, key: string) => { const s = g && stueck(g); return s && <line key={key} className={klasse} x1={X(s[0][0])} y1={Y(s[0][1])} x2={X(s[1][0])} y2={Y(s[1][1])} />; };
  const seite = (i: number) => (form === "teilen" ? ` s${i + 1}` : ""), gut = ablauf?.status === "ok";
  const zahl = (w: number) => stand.wert.filter((v) => v === w).length;
  return (
    <div className="knb knb-regression" style={masse(WEIT / 40, (HOCH + FUSS) / 40)}>
      <svg ref={svg} className="knb-svg" viewBox={`0 0 ${WEIT} ${HOCH}`} style={{ width: `calc(var(--u) * ${WEIT / 40})`, height: `calc(var(--u) * ${HOCH / 40})` }} role="group" aria-label={`Messungen. Gestrichelt: ${ziele.map((z, i) => `${namen[i] ? `${namen[i]} ` : ""}${gerade(z.m, z.c)}`).join("; ")}`} {...griff}>
        <rect className="grund" x={X(0)} y={Y(YMAX)} width={XMAX * E} height={YMAX * E} />
        <path className="netz" d={Array.from({ length: XMAX + 1 }, (_, x) => `M${X(x)},${Y(0)}V${Y(YMAX)}`).join("") + Array.from({ length: YMAX + 1 }, (_, y) => `M${X(0)},${Y(y)}H${X(XMAX)}`).join("")} />
        <path className="achse" d={`M${X(0)},${Y(YMAX) - 9}V${Y(0)}H${X(XMAX) + 9}`} />
        {Array.from({ length: XMAX + 1 }, (_, x) => <text key={x} className="zahl" x={X(x)} y={Y(0) + 20}>{x}</text>)}
        {Array.from({ length: YMAX }, (_, y) => <text key={y} className="zahl" x={X(0) - 16} y={Y(y + 1)}>{y + 1}</text>)}
        {form === "schieben" && t === null && spielt && punkte.map((p, i) => [-1, 1].map((d) => p[1] + d >= 0 && p[1] + d <= YMAX && stand.wert[i] !== d && <circle key={`${i}${d}`} className="kann" cx={X(p[0])} cy={Y(p[1] + d)} r={4.6} />))}
        {blass.flatMap((q, k) => q.g.map((g, i) => zeichne(g, `frueher${seite(i)}`, `${k}-${i}`)))}
        {ziele.map((z, i) => zeichne(z, `ziel${seite(i)}`, `z${i}`))}
        {ziele.map((z, i) => { const s = namen[i] && stueck(z); if (!s) return null; const r = s[1][0] === XMAX, [x, y] = r ? s[1] : s[z.m > 0 ? 1 : 0]; return <text key={i} className={`name${seite(i)} links`} x={X(x) + (r ? 14 : 12)} y={Y(y) - (r ? 0 : 12)}>{namen[i]}</text>; })}
        {t !== null && ziele.map((_, i) => { const g = jetzt[i]; return g && strich(i) > 0 && punkteVon(brett, stand, i).map(([x, y]) => { const h = g.m * x + g.c; return <line key={`${i}-${x}-${y}`} className={`abstand${seite(i)}`} x1={X(x)} y1={Y(y)} x2={X(x)} y2={Y(y + (h - y) * strich(i))} />; }); })}
        {ziele.map((z, i) => zeichne(gedreht(i), `eigen${seite(i)}${t === 1 && (gut || trifft(regression(punkteVon(brett, stand, i)), z)) ? " gut" : ""}`, `e${i}`))}
        {punkte.map((p, i) => {
          const w = stand.wert[i] ?? 0, [x, y] = hier(i), k = form === "teilen" ? w : 0, was = form === "teilen" ? (w ? namen[w - 1] : "nicht verteilt") : w ? (w > 0 ? "um 1 nach oben" : "um 1 nach unten") : "";
          const taste = spielt && form !== "neu" ? { role: "button", tabIndex: 0, "aria-label": `Messung (${p.join(" | ")})${was && `, ${was}`}`, onKeyDown: (e: React.KeyboardEvent) => { const d = e.key === "ArrowUp" ? 1 : e.key === "ArrowDown" ? -1 : 0, los = e.key === "Enter" || e.key === " "; if (!(form === "schieben" ? d : los)) return; e.preventDefault(); e.stopPropagation(); if (form === "teilen") antippen(p); else { const z = Math.max(-1, Math.min(1, w + d)); if (p[1] + z >= 0 && p[1] + z <= YMAX) wert(i, z); } } } : {};
          return (
            <g key={i} className="messung" {...taste}>
              {form === "schieben" && w !== 0 && <><circle className="alt" cx={X(p[0])} cy={Y(p[1])} r={8} /><path className="pfeil" d={`M${X(x)},${Y(p[1]) - w * 9}V${Y(y) + w * 10}`} /></>}
              {form !== "teilen" ? <circle className={"punkt" + (w ? " um" : "")} cx={X(x)} cy={Y(y)} r={8.5} /> : k === 2 ? <rect className="punkt s2" x={X(x) - 9} y={Y(y) - 9} width={18} height={18} rx={2.5} /> : <circle className={k ? "punkt s1" : "punkt frei"} cx={X(x)} cy={Y(y)} r={k ? 9.8 : 7.4} />}
            </g>
          );
        })}
        {stand.neu.map((p) => <g key={p.join()} className="messung neu" {...(spielt ? { role: "button", tabIndex: 0, "aria-label": `Dein Punkt (${p.join(" | ")})`, onKeyDown: (e) => {
          const d = ({ ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] } as Record<string, Zelle>)[e.key];
          if (d) { const q: Zelle = [p[0] + d[0], p[1] + d[1]]; e.preventDefault(); e.stopPropagation(); if (q[0] >= 0 && q[0] <= XMAX && q[1] >= 0 && q[1] <= YMAX && ![...punkte, ...stand.neu].some((r) => gleich(r, q))) setze({ neu: stand.neu.map((r) => (gleich(r, p) ? q : r)) }); } else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); antippen(p); }
        } } : {})}><circle className="punkt" cx={X(p[0])} cy={Y(p[1])} r={9.4} /><circle className="kern" cx={X(p[0])} cy={Y(p[1])} r={3} /></g>)}
        {zeiger && <g className="zeiger"><path d={`M${X(zeiger[0])},${Y(0)}V${Y(YMAX)}M${X(0)},${Y(zeiger[1])}H${X(XMAX)}`} /><circle cx={X(zeiger[0])} cy={Y(zeiger[1])} r={12} /></g>}
      </svg>
      <div className={"rg-fuss" + (spielt || !imSpiel || form === "teilen" ? "" : " ruht")} style={{ height: `calc(var(--u) * ${FUSS / 40})` }}>
        {hinweis ? <p key={hinweis.n} className="knb-einwand" role="status">{hinweis.text}</p>
          : form === "neu" ? <p>{stand.neu.length} von {ZWEI} Punkten gesetzt</p>
          : form === "schieben" ? <p>{verschoben(stand) === 1 ? "1 Punkt" : `${verschoben(stand)} Punkte`} verschoben</p>
          : <p className="rg-seiten">{namen.map((name, i) => <span key={name} className={`s${i + 1}`}><svg viewBox="0 0 20 20" aria-hidden="true">{i ? <rect x={1.5} y={1.5} width={17} height={17} rx={2.5} /> : <circle cx={10} cy={10} r={8.8} />}</svg>{name} {zahl(i + 1)}</span>)}<span>übrig {zahl(0)}</span></p>}
      </div>
    </div>
  );
}
