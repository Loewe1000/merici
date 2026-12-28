// Ansicht der Brettart „zeltdach“: oben der Plan mit Pfosten, Tropfen und Fässern, darunter dasselbe Dach schräg von vorn, unten die Karten. Nach „Prüfen“
// laufen die Tropfen nacheinander in beiden Bildern. Solange noch keine Karte liegt, zeigt das untere Bild einmal an einem fremden Dach, wie Tropfen laufen.
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import type { Zelle } from "../../content/knobel";
import { bahnen, dachHoehen, dreieckEcken, imFass, tropfenbahn, tropfenOrt, type Bahn, type Dachdreieck, type ZeltdachBrett } from "../../content/knobel/art-zeltdach";
import { teil, useAblauf, wenigerBewegung } from "./lage";
import { masse, type BrettProps } from "./typen";
import { usePlaetze } from "./usePlaetze";
import "./zeltdach.css";

const RAND = 43, ACHSE = 13, KARTE = 46;
/** Maße des Bretts in Handypixeln */
const zeltMasse = (b: ZeltdachBrett) => {
  const g = b.zeilen > 3 ? 77 : b.spalten > 3 ? 88 : 86, weit = 2 * RAND + ACHSE + (b.spalten - 1) * g, hoch = 2 * RAND + ACHSE + (b.zeilen - 1) * g, zelt = b.zeilen > 3 ? 92 : 100;
  return { g, weit, hoch, zelt, breite: Math.max(weit, b.karten.length * (KARTE + 5) - 5, 300), hoehe: hoch + zelt + KARTE + 12 };
};
type Hoehen = readonly (number | null)[];
const alleDreiecke = (w: number, d: number): Dachdreieck[] => Array.from({ length: 2 * (w - 1) * (d - 1) }, (_, i): Dachdreieck => [(i >> 1) % (w - 1), Math.floor((i >> 1) / (w - 1)), i % 2]);
/** Ebene über einem Dreieck; null = eine Höhe fehlt */
const flaeche = (h: Hoehen, w: number, d: Dachdreieck) => { const e = dreieckEcken(d), z = e.map(([x, y]) => h[y * w + x]); if (z.includes(null)) return null; const [a, b, c] = z as number[]; return { z: z as number[], dx: d[2] ? b - c : b - a, dy: d[2] ? c - a : c - b }; };
/** Schatten auf einer Fläche: Licht von links hinten, 0 = hell */
const dunkel = ({ dx, dy }: { dx: number; dy: number }) => { const n = [-dx * 0.2, -dy * 0.2, 1], l = [-0.5, 0.55, 0.67]; return Math.max(0, Math.min(0.62, 0.72 - (0.72 * (n[0] * l[0] + n[1] * l[1] + n[2] * l[2])) / Math.hypot(...n))); };
/** Stelle auf der Bahn nach dem Anteil u ihrer Länge, dazu der gelaufene Weg */
function unterwegs(weg: readonly Zelle[], u: number): { bei: Zelle; weg: Zelle[] } {
  const l = weg.slice(1).map((p, i) => Math.hypot(p[0] - weg[i][0], p[1] - weg[i][1])), ziel = u * l.reduce((a, b) => a + b, 0), out: Zelle[] = [weg[0]];
  let da = 0;
  for (let i = 0; i < l.length; i++) { if (da + l[i] >= ziel - 1e-9) { const v = l[i] ? Math.max(0, (ziel - da) / l[i]) : 0; out.push([weg[i][0] + (weg[i + 1][0] - weg[i][0]) * v, weg[i][1] + (weg[i + 1][1] - weg[i][1]) * v]); break; } da += l[i]; out.push(weg[i + 1]); }
  return { bei: out.at(-1)!, weg: out };
}
const TROPFEN = "M0 -11C5 -5 8 -1 8 3A8 8 0 0 1 -8 3C-8 -1 -5 -5 0 -11Z";
const Tropfen = ({ nr, x, y, k = 1, klasse = "" }: { nr?: number; x: number; y: number; k?: number; klasse?: string }) => <g className={`tropfen t${nr ?? 1} ${klasse}`} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k})`}><path d={TROPFEN} />{nr !== undefined && <text y={2.6}>{nr}</text>}</g>;

/** Dach schräg von vorn, eingepasst in b mal h; lauf = Weg eines Tropfens darauf, u = Anteil */
function Zelt({ spalten: w, zeilen: d, hoehen, b, h, laeufe }: { spalten: number; zeilen: number; hoehen: Hoehen; b: number; h: number; laeufe: { nr?: number; weg: Zelle[]; u: number }[] }) {
  const roh = (x: number, y: number, z: number): [number, number] => [x + 0.36 * y, -0.42 * y - 0.115 * z], breit = w - 1 + 0.36 * (d - 1), hoch = 0.42 * (d - 1) + 0.115 * 9, s = Math.min((b - 34) / breit, (h - 16) / hoch), x0 = (b - breit * s) / 2, y0 = h - 7;
  const P = (x: number, y: number, z: number) => { const [p, q] = roh(x, y, z); return [x0 + p * s, y0 + q * s] as const; }, text = (l: readonly (readonly number[])[]) => l.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const aufDach = ([x, y]: Zelle): number => { const i = Math.min(w - 2, Math.max(0, Math.floor(x))), j = Math.min(d - 2, Math.max(0, Math.floor(y))), fx = x - i, fy = y - j, H = (a: number, c: number) => hoehen[c * w + a] ?? 0; return fx >= fy ? H(i, j) + fx * (H(i + 1, j) - H(i, j)) + fy * (H(i + 1, j + 1) - H(i + 1, j)) : H(i, j) + fy * (H(i, j + 1) - H(i, j)) + fx * (H(i + 1, j + 1) - H(i, j + 1)); };
  const tri = alleDreiecke(w, d).sort((a, c) => c[1] - a[1] || c[2] - a[2]);
  return (
    <>
      <polygon className="erde" points={text([P(-0.12, -0.18, 0), P(w - 0.88, -0.18, 0), P(w - 0.88, d - 0.82, 0), P(-0.12, d - 0.82, 0)])} />
      {Array.from({ length: w * d }, (_, i) => w * d - 1 - i).map((i) => { const x = i % w, y = Math.floor(i / w), z = hoehen[i], a = P(x, y, 0), c = P(x, y, z ?? 0); return z === null ? <ellipse key={i} className="stumpf" cx={a[0]} cy={a[1]} rx={3.4} ry={1.8} /> : <path key={i} className="mast" d={`M${a[0]} ${a[1]}L${c[0]} ${c[1]}`} />; })}
      {tri.map((t) => { const f = flaeche(hoehen, w, t); if (!f) return null; const p = text(dreieckEcken(t).map(([x, y], i) => P(x, y, f.z[i]))); return <g key={t.join()} className="dach"><polygon points={p} /><polygon className="dunkel" points={p} style={{ opacity: dunkel(f) }} /></g>; })}
      {laeufe.map(({ nr, weg, u }, i) => { const l = unterwegs(weg, u), p = l.weg.map((q) => P(q[0], q[1], aufDach(q))), e = p.at(-1)!; return <g key={i}><polyline className={`bahn t${nr ?? 1}`} points={text(p)} /><Tropfen nr={nr} x={e[0]} y={e[1] - 5} k={nr === undefined ? 0.8 : 0.82} /></g>; })}
    </>
  );
}

// fremdes Dach mit einer Rinne in der Mitte: Fläche, Rinne, Rand
const VORDACH = [6, 8, 8, 7, 6, 5, 4, 3, 8, 8, 9, 6], VORBAHN = tropfenbahn(4, 3, VORDACH, [0, 1, 1]).weg;
function Vorfuehrung({ b, h, spielt }: { b: number; h: number; spielt: boolean }) {
  const [n, setN] = useState(0), [u, setU] = useState(0);
  useEffect(() => {
    if (wenigerBewegung() || !spielt) { setU(1); return; }
    const start = performance.now() + (n ? 100 : 700);
    let bild = requestAnimationFrame(function weiter(jetzt) { const t = Math.max(0, Math.min(1, (jetzt - start) / 3300)); setU(t); if (t < 1) bild = requestAnimationFrame(weiter); });
    return () => cancelAnimationFrame(bild);
  }, [n, spielt]);
  return (
    <>
      <svg className="zd-zelt vor" viewBox={`0 0 ${b} ${h}`} aria-hidden="true" onClick={() => u < 1 && setU(1)}><Zelt spalten={4} zeilen={3} hoehen={VORDACH} b={b} h={h} laeufe={[{ weg: VORBAHN, u: u * u * (3 - 2 * u) }]} /></svg>
      {spielt && u === 1 && <button type="button" className="zd-nochmal" data-keep-enter aria-label="Noch einmal zeigen, wie ein Tropfen läuft" onClick={() => setN(n + 1)}><svg viewBox="-12 -12 24 24" aria-hidden="true"><path d="M-6.5 -3.4A7.4 7.4 0 1 1 -7 3M-7.4 -9V-3H-1.4" /></svg></button>}
    </>
  );
}

export default function ZeltdachAnsicht({ brett: b, stand, onStand }: BrettProps<ZeltdachBrett>) {
  const { spalten: w, zeilen: d } = b, m = zeltMasse(b), t = useAblauf(), hoehen = dachHoehen(b, stand.plaetze), leer = stand.plaetze.every((k) => k === null), schluessel = stand.plaetze.join();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const l = useMemo(() => (t === null ? null : bahnen(b, stand.plaetze)), [b, schluessel, t === null]);
  const kk = usePlaetze({ plaetze: stand.plaetze, karten: b.karten.length, onPlaetze: onStand && ((plaetze) => onStand({ art: "zeltdach", plaetze })), bild: (k) => b.karten[k], name: (k) => `Höhe ${b.karten[k]}` });
  const links = (m.breite - m.weit) / 2 + ACHSE + RAND, X = (x: number) => links + x * m.g, Y = (y: number) => RAND + (d - 1 - y) * m.g, text = (p: readonly Zelle[]) => p.map(([x, y]) => `${X(x).toFixed(1)},${Y(y).toFixed(1)}`).join(" ");
  // Randpfosten mit Fass; außen = Richtung vom Dach weg
  const rand = Array.from({ length: w * d }, (_, i): Zelle => [i % w, Math.floor(i / w)]).filter(([x, y]) => !x || !y || x === w - 1 || y === d - 1), aussen = ([x, y]: Zelle): Zelle => { const a = x === 0 ? -1 : x === w - 1 ? 1 : 0, c = y === 0 ? 1 : y === d - 1 ? -1 : 0, k = a && c ? 25 : 31; return [a * k, c * k]; };
  const fass = (p: Zelle): Zelle => { const [a, c] = aussen(p); return [X(p[0]) + a, Y(p[1]) + c]; };
  const n = b.tropfen.length, u = (i: number) => (t === null ? 0 : Math.max(0, Math.min(1, t * n * 1.02 - i))), ziele = (p: Zelle) => b.faesser.flatMap((f, i) => (f[0] === p[0] && f[1] === p[1] ? [i] : [])), voll = (p: Zelle) => (l ?? []).flatMap((q: Bahn, i) => (u(i) >= 0.98 && imFass(q, p) ? [i] : []));
  const laeufe = (l ?? []).map((q, i) => ({ nr: i + 1, weg: q.weg, u: teil(u(i), 0.04, 0.8) })).filter((_, i) => u(i) > 0);

  return (
    <div className="knb knb-zeltdach" style={{ ...masse(m.breite / 40, m.hoehe / 40), "--bb": m.breite, "--hh": m.hoch } as CSSProperties}>
      <div className="zd-plan">
        <svg viewBox={`0 0 ${m.breite} ${m.hoch}`} role="img" aria-label={`Plan des Dachs. ${b.fest.map(([x, y, z]) => `Pfosten (${x} | ${y}) hat Höhe ${z}`).join(", ")}. ${b.tropfen.map((q, i) => `Tropfen ${i + 1} fällt zwischen ${dreieckEcken(q).map((p) => `(${p.join(" | ")})`).join(", ")}, sein Fass steht bei (${b.faesser[i].join(" | ")})`).join(". ")}.${l ? ` ${l.map((q, i) => `Tropfen ${i + 1} ${typeof q.ende === "string" ? "kommt in kein Fass" : `läuft in das Fass bei (${q.ende.join(" | ")})`}`).join(", ")}.` : ""}`}>
          {alleDreiecke(w, d).map((q) => { const f = flaeche(hoehen, w, q), p = text(dreieckEcken(q)); return <g key={q.join()} className={f ? "dach" : "dach offen"}><polygon points={p} />{f && <polygon className="dunkel" points={p} style={{ opacity: dunkel(f) }} />}</g>; })}
          {rand.map((p) => { const [x, y] = [X(p[0]), Y(p[1])], h = m.g / 2 - 4, o = 5, [a, c] = p, senk = a === 0 ? -o : o, waag = c === 0 ? o : -o, teile: string[] = []; if (a === 0 || a === w - 1) teile.push(`M${x + senk} ${c === d - 1 ? y - o : y - h}V${c === 0 ? y + o : y + h}`); if (c === 0 || c === d - 1) teile.push(`M${a === 0 ? x - o : x - h} ${y + waag}H${a === w - 1 ? x + o : x + h}`); return <path key={p.join()} className="rinne" d={teile.join("")} />; })}
          {rand.map((p) => { const [x, y] = fass(p), z = ziele(p), v = voll(p), gut = v.length > 0 && v.every((i) => z.includes(i)), falsch = v.some((i) => !z.includes(i)), /* neben dem Dach ist nur Platz für ein schmales Fass: Zahlen untereinander */ hoch = z.length > 1 && p[1] > 0 && p[1] < d - 1, H = hoch ? 7.5 * z.length : 0; return (
            <g key={p.join()} className={"fass" + (z.length ? " ziel" : "") + (gut && v.length === z.length ? " gut" : falsch ? " falsch" : "")} transform={`translate(${x} ${y})`}>
              <path className="holz" d={hoch ? `M-9 ${-H}Q0 ${-H - 3} 9 ${-H}Q12 0 9 ${H}Q0 ${H + 3} -9 ${H}Q-12 0 -9 ${-H}Z` : z.length > 1 ? "M-15 -10Q0 -13 15 -10Q18 0 15 10Q0 13 -15 10Q-18 0 -15 -10Z" : "M-9 -10Q0 -13 9 -10Q12 0 9 10Q0 13 -9 10Q-12 0 -9 -10Z"} />{!z.length && <path className="reif" d="M-10.4 -4.6Q0 -2.6 10.4 -4.6M-10.4 4.6Q0 6.6 10.4 4.6" />}
              {hoch && z.map((i, k) => <text key={i} fontSize={13} y={14 * (k - (z.length - 1) / 2) + 0.6}>{i + 1}</text>)}
              {z.length > 0 && !hoch && <text fontSize={z.length > 1 ? 12 : 14.5} y={0.6}>{z.map((i) => i + 1).join(z.length > 2 ? " " : ", ")}</text>}
              {falsch && <path className="kreuz" d="M8 -12L16 -4M16 -12L8 -4" />}{gut && v.length === z.length && <path className="haken" transform={hoch ? `translate(-3 ${8 - H})` : z.length > 1 ? "translate(9 0)" : undefined} d="M7 -8L10.5 -4.5L17 -12" />}
            </g>
          ); })}
          <g className="zahlen" aria-hidden="true">{Array.from({ length: w }, (_, x) => <text key={x} x={X(x)} y={m.hoch - 6}>{x}</text>)}{Array.from({ length: d }, (_, y) => <text key={`y${y}`} x={links - RAND - 6} y={Y(y)}>{y}</text>)}</g>
          {b.fest.map(([x, y, z]) => <g key={`${x},${y}`} className="pfosten"><circle cx={X(x)} cy={Y(y)} r={18} /><text x={X(x)} y={Y(y) + 0.8}>{z}</text></g>)}
          {laeufe.map(({ nr, weg, u: v }) => { const s = unterwegs(weg, v), p = s.bei, bahn = l![nr - 1], ende = v >= 1 && typeof bahn.ende !== "string" ? bahn.ende : null, heim = teil(u(nr - 1), 0.8, 0.98), [ex, ey] = ende ? fass(ende) : [X(p[0]), Y(p[1])], drin = ende && heim === 1 && ziele(ende).includes(nr - 1); return <g key={nr}><polyline className={`bahn t${nr}`} points={text(s.weg)} />{!drin && <Tropfen nr={nr} x={X(p[0]) + (ex - X(p[0])) * heim} y={Y(p[1]) + (ey - Y(p[1])) * heim} />}</g>; })}
          {b.tropfen.map((q, i) => { const [x, y] = tropfenOrt(q); return u(i) > 0 && l ? <circle key={i} className={`anfang t${i + 1}`} cx={X(x)} cy={Y(y)} r={4} /> : <Tropfen key={i} nr={i + 1} x={X(x)} y={Y(y)} />; })}
        </svg>
        {b.frei.map(([x, y], i) => kk.platz(i, `Pfosten (${x} | ${y})`, { style: { left: `calc(var(--u) * ${(X(x) - 22) / 40})`, top: `calc(var(--u) * ${(Y(y) - 22) / 40})` } }))}
      </div>
      <div className="zd-unten" style={{ height: `calc(var(--u) * ${m.zelt / 40})` }}>
        {leer && t === null ? <Vorfuehrung b={m.breite} h={m.zelt} spielt={!!onStand} /> : <svg className="zd-zelt" data-unten viewBox={`0 0 ${m.breite} ${m.zelt}`} aria-hidden="true"><Zelt spalten={w} zeilen={d} hoehen={hoehen} b={m.breite} h={m.zelt} laeufe={laeufe} /></svg>}
      </div>
      <div className="pl-vorrat zd-karten" style={{ gridTemplateColumns: `repeat(${b.karten.length}, calc(var(--u) * ${KARTE / 40}))` }}>{b.karten.map((_, k) => kk.vorrat(k))}</div>
    </div>
  );
}
