// Ansicht der Brettart „ameise“: Quader mit Gitter in schräger Sicht. Ziehen dreht ihn, Tippen legt den Zucker auf den nächsten Gitterpunkt einer hellen
// Seite, die Pfeile rücken ihn um ein Kästchen. Nach „Prüfen“ läuft die Ameise ihren kürzesten Weg; ist es gelöst, klappen die Seiten des Wegs flach auf,
// und der Weg ist eine gerade Linie.
import { useMemo, useState } from "react";
import { hell, hellePunkte, kuerzesterWeg, laengeText, type AmeiseBrett, type Ort, type Seite, type Weg } from "../../content/knobel/art-ameise";
import { FUSS, MitFuss, useHinweis } from "./EbenenTeile";
import { useFinger } from "./finger";
import { teil, useAblauf, useLage } from "./lage";
import { masse, type BrettProps } from "./typen";
import { useTasten } from "./useZiehen";
import "./ameise.css";

const WEIT = 366, H = 298, GRAD = Math.PI / 180;
type V = readonly [number, number, number];
interface Sicht { dreh: number; kipp: number }
const START: Sicht = { dreh: 30, kipp: 27 };
const SEITEN: Seite[] = [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [2, 1]], NAMEN = ["links", "rechts", "vorn", "hinten", "unten", "oben"];
const nummer = ([a, e]: Seite) => 2 * a + e, normale = ([a, e]: Seite): V => [0, 1, 2].map((i) => (i === a ? (e ? 1 : -1) : 0)) as unknown as V;
const mal = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], kreuz = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const achsen = ({ dreh, kipp }: Sicht) => { const [c, s, d, k] = [Math.cos(dreh * GRAD), Math.sin(dreh * GRAD), Math.cos(kipp * GRAD), Math.sin(kipp * GRAD)]; return { r: [c, s, 0] as V, u: [-s * k, c * k, d] as V, zu: [s * d, -c * d, k] as V }; };
/** Ecken einer Seite der Reihe nach */
const ecken = (q: Ort, [a, e]: Seite): V[] => { const [i, j] = a === 0 ? [1, 2] : a === 1 ? [0, 2] : [0, 1]; return [[0, 0], [1, 0], [1, 1], [0, 1]].map(([m, n]) => { const p = [0, 0, 0]; p[a] = e ? q[a] : 0; p[i] = m * q[i]; p[j] = n * q[j]; return p as unknown as V; }); };
/** Blick gerade auf eine Seite, von der jetzigen Drehung aus auf dem kürzesten Weg */
const davor = ([a, e]: Seite, jetzt: Sicht): Sicht => { if (a === 2) return { dreh: Math.round(jetzt.dreh / 90) * 90, kipp: e ? 90 : -90 }; const soll = a === 1 ? (e ? 180 : 0) : e ? 90 : -90; return { dreh: soll + 360 * Math.round((jetzt.dreh - soll) / 360), kipp: 0 }; };
/** Seiten des Wegs um ihre gemeinsamen Kanten flach klappen: w = 0 Quader, 1 flach. Liefert für jede Seite, wohin ein Punkt kommt */
function klappen(q: Ort, seiten: readonly Seite[], w: number): ((p: V) => V)[] {
  const out: ((p: V) => V)[] = [(p) => p];
  for (let k = 1; k < seiten.length; k++) {
    const [f, g] = [seiten[k - 1], seiten[k]], achse = kreuz(normale(g), normale(f)), c = Math.cos((w * Math.PI) / 2), s = Math.sin((w * Math.PI) / 2), vor = out[k - 1], o = [0, 0, 0];
    o[f[0]] = f[1] ? q[f[0]] : 0; o[g[0]] = g[1] ? q[g[0]] : 0;
    out.push((p) => { const v: V = [p[0] - o[0], p[1] - o[1], p[2] - o[2]], x = kreuz(achse, v), l = mal(achse, v) * (1 - c); return vor([0, 1, 2].map((i) => o[i] + v[i] * c + x[i] * s + achse[i] * l) as unknown as V); });
  }
  return out;
}
const komm = (a: number, b: number, u: number) => a + (b - a) * u;

export default function AmeiseAnsicht({ brett, stand, onStand }: BrettProps<AmeiseBrett>) {
  const { quader: q, ameisen, namen } = brett, { zucker } = stand, spielt = !!onStand;
  const t = useAblauf(), { ablauf, geprueft } = useLage(), alt = t === null, [hinweis] = useHinweis(JSON.stringify(zucker)), [sicht, setSicht] = useState<Sicht>(START), [dreht, setDreht] = useState<{ x: number; y: number; ab: Sicht } | null>(null);
  const punkte = useMemo(() => hellePunkte(q), [q]);
  const war = t !== null ? zucker : geprueft?.art === "ameise" ? geprueft.zucker : null, wege = useMemo((): Weg[] => (war ? ameisen.map((a) => kuerzesterWeg(q, a, war)) : []), [q, ameisen, war]);
  const gut = ablauf?.status === "ok" && t !== null, laeuft = t !== null, u = gut && ameisen.length === 1 ? teil(t!, 0.52, 0.9) : 0, lauf = !laeuft ? 1 : teil(t!, 0.02, gut && ameisen.length === 1 ? 0.48 : 0.86);

  // ---- Sicht: beim Aufklappen dreht sie sich gerade vor die erste Seite, der Ausschnitt fasst dann das Netz ----
  const einzeln = ameisen.length === 1 ? wege[0] : undefined, platt = einzeln && u > 0 ? davor(einzeln.seiten[0], sicht) : sicht, blick: Sicht = { dreh: komm(sicht.dreh, platt.dreh, u), kipp: komm(sicht.kipp, platt.kipp, u) }, { r, u: hoch, zu } = achsen(blick);
  const schraeg = Math.hypot(q[0], q[1]), ganz = Math.hypot(...q), fest = Math.min((WEIT - 26) / schraeg, (H - 26) / Math.max(ganz * 0.94, q[2] + 1)), mitte: V = [q[0] / 2, q[1] / 2, q[2] / 2];
  const roh = (p: V): [number, number] => [mal(p, r), -mal(p, hoch)];
  const netz = useMemo(() => {
    if (!einzeln || !u) return null;
    const a = achsen(platt), flach = klappen(q, einzeln.seiten, 1), l = einzeln.seiten.flatMap((s, k) => ecken(q, s).map((p) => { const v = flach[k](p); return [mal(v, a.r), -mal(v, a.u)]; })), xs = l.map((p) => p[0]), ys = l.map((p) => p[1]), [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    return { S: Math.min(46, (WEIT - 40) / (x1 - x0), (H - 40) / (y1 - y0)), x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [einzeln, !u, platt.dreh, platt.kipp, q]);
  const m = roh(mitte), S = netz ? komm(fest, netz.S, u) : fest, mx = netz ? komm(m[0], netz.x, u) : m[0], my = netz ? komm(m[1], netz.y, u) : m[1];
  const P = (p: V): [number, number] => { const [x, y] = roh(p); return [WEIT / 2 + (x - mx) * S, H / 2 + (y - my) * S]; }, pf = (l: readonly V[]) => l.map((p) => P(p).join(",")).join("L");
  const vorn = (s: Seite) => mal(normale(s), zu) > 0.02, istHell = (s: Seite) => (s[0] === 1 ? s[1] === 0 : s[1] === 1), sichtbar = (p: V) => SEITEN.some((s) => p[s[0]] === (s[1] ? q[s[0]] : 0) && vorn(s));

  const lege = (p: Ort) => onStand?.({ art: "ameise", zucker: p });
  const { svg, griff } = useFinger(spielt, {
    runter: (p) => setDreht({ x: p.x / p.je, y: p.y / p.je, ab: sicht }),
    fahr: (p) => { if (p.weit && dreht) setSicht({ dreh: dreht.ab.dreh - (p.x / p.je - dreht.x) * 0.55, kipp: Math.max(-84, Math.min(84, dreht.ab.kipp + (p.y / p.je - dreht.y) * 0.45)) }); },
    hoch: (p) => {
      setDreht(null);
      if (p.weit) return;
      const nah = punkte.filter((o) => SEITEN.some((s) => istHell(s) && vorn(s) && o[s[0]] === (s[1] ? q[s[0]] : 0))).map((o) => { const [x, y] = P(o); return { o, d: Math.hypot(x - p.x, y - p.y) }; }).sort((a, b) => a.d - b.d)[0];
      if (nah && nah.d <= Math.max(26 * p.je, 0.8 * S)) lege(nah.o);
    },
    ab: () => setDreht(null),
  });
  const schritt = (a: 0 | 1 | 2, d: number): Ort | null => { if (!zucker) return null; const n = [...zucker] as Ort; n[a] += d; return hell(q, n) ? n : null; };
  useTasten(spielt, (taste) => { const w = ({ ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [2, 1], ArrowDown: [2, -1], PageUp: [1, 1], PageDown: [1, -1] } as Record<string, [0 | 1 | 2, number]>)[taste]; if (!w) return false; const n = zucker ? schritt(...w) : ([q[0], 0, q[2]] as Ort); if (n) lege(n); return true; });

  // ---- Wege ----
  const faltung = einzeln && u > 0 ? klappen(q, einzeln.seiten, u) : null, imWeg = new Set(einzeln && u > 0 ? einzeln.seiten.map(nummer) : []);
  /** Weg bis zum Anteil w: Stücke [von, bis, Nummer im Weg] und wo die Ameise gerade ist */
  const bis = (weg: Weg, w: number) => {
    const l = weg.punkte.slice(1).map((p, i) => Math.hypot(...p.map((n, k) => n - weg.punkte[i][k]))), alles = l.reduce((a, b) => a + b, 0);
    let rest = w * alles;
    const stuecke: [V, V, number][] = [];
    for (let i = 0; i < l.length; i++) { if (l[i] < 1e-9) continue; const a = Math.min(1, rest / l[i]); stuecke.push([weg.punkte[i], weg.punkte[i].map((n, k) => n + (weg.punkte[i + 1][k] - n) * a) as unknown as V, i]); rest -= l[i]; if (rest <= 1e-9) break; }
    return stuecke;
  };
  const gefaltet = (p: V, k: number) => (faltung ? faltung[k](p) : p);
  const gelaufen = wege.map((w) => bis(w, lauf));
  const flaeche = (s: Seite, i?: number) => {
    const e = ecken(q, s).map((p) => (i === undefined ? p : gefaltet(p, i))), [o, a, , b] = e, [m1, n1] = [0, 1, 2].filter((k) => k !== s[0]).map((k) => q[k]), v = (x: number, y: number): V => [0, 1, 2].map((k) => o[k] + ((a[k] - o[k]) * x) / m1 + ((b[k] - o[k]) * y) / n1) as unknown as V;
    const gitter = [...Array.from({ length: m1 - 1 }, (_, k) => [v(k + 1, 0), v(k + 1, n1)]), ...Array.from({ length: n1 - 1 }, (_, k) => [v(0, k + 1), v(m1, k + 1)])], h = istHell(s);
    // Name der Seite, in der Ebene der Seite geschrieben, oben links von außen gesehen
    const [p0, p1, p2] = [v(0, 0), v(1, 0), v(0, 1)].map(P), kopf = s[0] === 1 ? s[1] === 1 : s[0] === 0 ? s[1] === 0 : s[1] === 0, mat = [p1[0] - p0[0], p1[1] - p0[1], p2[0] - p0[0], p2[1] - p0[1]], sx = kopf ? -1 : 1, bx = kopf ? m1 - 0.16 : 0.16, by = n1 - 0.36;
    return (
      <g key={`${nummer(s)}${i ?? ""}`} className={"seite" + (h ? " hell" : "")} opacity={i === undefined ? 1 - u : 1}>
        <path className="platte" d={`M${pf(e)}Z`} />
        <path className="gitter" d={gitter.map((l) => `M${pf(l)}`).join("")} />
        <text className="name" transform={`matrix(${(sx * mat[0]) / 30} ${(sx * mat[1]) / 30} ${-mat[2] / 30} ${-mat[3] / 30} ${p0[0] + bx * mat[0] + by * mat[2]} ${p0[1] + bx * mat[1] + by * mat[3]})`}>{NAMEN[nummer(s)]}</text>
        <path className="kante" d={`M${pf(e)}Z`} />
      </g>
    );
  };
  const pfad = (stuecke: [V, V, number][], i: number, klasse: string) => stuecke.map(([a, b, k]) => <path key={`${i}${k}`} className={`weg w${i} ${klasse}` + (faltung || vorn(wege[i].seiten[k]) ? "" : " hinten")} d={`M${pf([gefaltet(a, k), gefaltet(b, k)])}`} />);
  const tier = (i: number) => {
    const halt = laeuft && wege[i] ? Math.max(0.3, 1 - 15 / S / Math.sqrt(wege[i].quadrat || 1)) : 1, l = laeuft && wege[i] ? bis(wege[i], Math.min(lauf, halt)) : [], s = l.at(-1) ?? null, da: V = s ? gefaltet(s[1], s[2]) : ameisen[i], [x, y] = P(da), von = s ? P(gefaltet(s[0], s[2])) : null, w = von && Math.hypot(x - von[0], y - von[1]) > 0.5 ? (Math.atan2(y - von[1], x - von[0]) * 180) / Math.PI : -20;
    const zuSehen = u > 0 || (s ? vorn(wege[i].seiten[s[2]]) : sichtbar(da));
    return <g key={i} className={`tier w${i}` + (zuSehen ? "" : " hinten")} transform={`translate(${x} ${y})`}><g transform={`rotate(${w})`}><Ameise schritt={laeuft && lauf < 1 ? lauf * 60 : 0} /></g>{namen && <g className="schild"><circle cx={0} cy={-19} r={10} /><text y={-18.5}>{namen[i][0]}</text></g>}</g>;
  };
  const zuckerOrt = zucker && (u > 0 && einzeln ? gefaltet(zucker, einzeln.seiten.length - 1) : zucker), zeigeLaenge = laeuft && lauf === 1 && (u === 0 || u === 1);
  const schilder = zeigeLaenge ? wege.map((w, i) => { if (!w.quadrat) return null; const halb = bis(w, 0.5).at(-1)!, [x, y] = P(gefaltet(halb[1], halb[2])), [ax, ay] = P(gefaltet(halb[0], halb[2])), l = Math.hypot(x - ax, y - ay) || 1, text = laengeText(w.quadrat), b = text.length * 7.6 + 16, n = [(y - ay) / l, (ax - x) / l], s = n[1] > 0 || (n[1] === 0 && n[0] < 0) ? -1 : 1, ab = 5 + Math.abs(n[0]) * b / 2 + Math.abs(n[1]) * 13; return { i, text, b, x: x + s * n[0] * ab, y: y + s * n[1] * ab }; }).filter((s) => s !== null) : [];
  if (schilder.length === 2 && Math.abs(schilder[0].y - schilder[1].y) < 28 && Math.abs(schilder[0].x - schilder[1].x) < 100) { const o = schilder[0].y <= schilder[1].y ? 0 : 1, m2 = (schilder[0].y + schilder[1].y) / 2; schilder[o].y = m2 - 15; schilder[1 - o].y = m2 + 15; }
  const wohin: [0 | 1 | 2, number, string][] = [[0, -1, "links"], [0, 1, "rechts"], [2, 1, "oben"], [2, -1, "unten"], [1, -1, "vorn"], [1, 1, "hinten"]], gedreht = Math.abs(sicht.dreh - START.dreh) + Math.abs(sicht.kipp - START.kipp) > 2, ort = (p: Ort) => `${p[0]} von links, ${p[1]} nach hinten, ${p[2]} hoch`;
  return (
    <MitFuss
      klasse="knb-krabbeln" spielt={spielt} hinweis={hinweis}
      mehr={
        <div className="am-knoepfe" role="group" aria-label="Zucker ein Kästchen rücken">
          {zucker ? wohin.map(([a, d, name]) => { const n = schritt(a, d), v = [0, 0, 0]; v[a] = d; const [x, y] = roh(v as unknown as V), l = Math.hypot(x, y) || 1; return <button key={name} type="button" data-keep-enter disabled={!n || !spielt} aria-label={`Zucker nach ${name}`} onClick={() => n && lege(n)}><svg viewBox="-12 -12 24 24" aria-hidden="true"><path d="M-7.5,0H7M1,-6L7.5,0L1,6" transform={`rotate(${(Math.atan2(y / l, x / l) * 180) / Math.PI})`} /></svg></button>; }) : <p className="knb-noch">Tippen legt den Zucker, Ziehen dreht.</p>}
          {(zucker || gedreht) && <button type="button" className="heim" disabled={!gedreht || !spielt} aria-label="Quader zurückdrehen" onClick={() => setSicht(START)}><svg viewBox="-12 -12 24 24" aria-hidden="true"><path d="M-6.5,-3.4A7.4,7.4 0 1 1 -7,3M-7.4,-9V-3H-1.4" /></svg></button>}
        </div>
      }
      feld={
        <div className="knb" style={masse(WEIT / 40, H / 40, FUSS)}>
          <svg ref={svg} className="knb-svg" viewBox={`0 0 ${WEIT} ${H}`} role="group" aria-label={`Quader ${q.join(" mal ")}. ${ameisen.map((a, i) => `${namen ? `Ameise ${namen[i]}` : "Ameise"}: ${ort(a)}`).join("; ")}. ${zucker ? `Zucker: ${ort(zucker)}.` : "Noch kein Zucker."}`} {...griff}>
            <rect className="himmel" x={1} y={1} width={WEIT - 2} height={H - 2} rx={14} />
            {u < 1 && SEITEN.filter((s) => vorn(s) && !imWeg.has(nummer(s))).map((s) => flaeche(s))}
            {einzeln && u > 0 && einzeln.seiten.map((s, i) => ({ s, i, tief: ecken(q, s).reduce((a, p) => a + mal(gefaltet(p, i), zu), 0) })).sort((a, b) => a.tief - b.tief).map(({ s, i }) => flaeche(s, i))}
            {alt && war && <g className="frueher">{wege.map((w, i) => pfad(bis(w, 1), i, "alt"))}{(() => { const [x, y] = P(war); return <rect x={x - 7} y={y - 7} width={14} height={14} rx={3} />; })()}</g>}
            {laeuft && gelaufen.map((l, i) => pfad(l, i, ""))}
            {zuckerOrt && <Zucker ort={P(zuckerOrt)} hinten={!u && !sichtbar(zuckerOrt)} />}
            {ameisen.map((_, i) => tier(i))}
            {schilder.map(({ i, text, b, x, y }) => { const qx = Math.max(b / 2 + 4, Math.min(WEIT - b / 2 - 4, x)); return <g key={i} className={`laenge w${i}`} transform={`translate(${qx} ${Math.max(16, Math.min(H - 16, y))})`}><rect x={-b / 2} y={-13} width={b} height={26} rx={8} /><text>{text}</text></g>; })}
          </svg>
        </div>
      }
    />
  );
}

/** Zuckerwürfel, seine Unterkante liegt auf dem Gitterpunkt */
const Zucker = ({ ort: [x, y], hinten }: { ort: [number, number]; hinten: boolean }) => <g className={"zucker" + (hinten ? " hinten" : "")} transform={`translate(${x} ${y})`}><circle className="punkt" r={3} /><path className="oben" d="M0,-20L10,-15L0,-10L-10,-15Z" /><path className="links" d="M-10,-15L0,-10V1L-10,-4Z" /><path className="rechts" d="M10,-15L0,-10V1L10,-4Z" /></g>;
/** von oben gesehen, Kopf nach rechts */
function Ameise({ schritt }: { schritt: number }) {
  const s = Math.sin(schritt) * 2.4;
  return <g className="ameise"><path className="beine" d={`M3,0L${7 + s},-9M0,0L${-s},-10M-3,0L${-7 + s},-9M3,0L${7 - s},9M0,0L${s},10M-3,0L${-7 - s},9M11,-2L16,-6M11,2L16,6`} /><ellipse cx={-8.5} rx={6.5} ry={4.6} /><ellipse cx={0} rx={4} ry={3} /><circle cx={8.5} r={3.8} /></g>;
}
