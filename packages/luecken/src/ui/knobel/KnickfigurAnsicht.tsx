// Ansicht der Brettart „knickfigur“: Viereck oder Fünfeck im Raum. Reiter für die Ecken, darunter die drei Koordinaten der gewählten Ecke mit − und +. Rechte Winkel
// bekommen ihr Zeichen erst nach „Prüfen“. Zählen gleich lange Seiten, steht dann an jeder Seite ihre Länge.
import { useState } from "react";
import { ECKNAMEN, seiten2, skalare, type KnickfigurBrett } from "../../content/knobel/art-knickfigur";
import { gleich3, laenge3, mal3, minus3, ortKurz, ortLaut, plus3, type V3 } from "../../content/knobel/raum";
import { teil, useAblauf, useLage } from "./lage";
import { Achsen, Kasten, RaumBrett, useRaum, type RaumPunkt } from "./raum";
import type { BrettProps } from "./typen";
import "./knickfigur.css";

const START = { dreh: 27, kipp: 17 };
const Schloss = () => <svg viewBox="0 0 12 14" aria-hidden="true"><path d="M3.2 6V4a2.8 2.8 0 0 1 5.6 0v2" /><rect x="1.4" y="6" width="9.2" height="7" rx="1.6" /></svg>;
/** Winkel in Grad; nie auf 90 gerundet, wenn er kein rechter ist */
const grad = (u: V3, v: V3): string => { const w = (Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / laenge3(u) / laenge3(v)))) * 180) / Math.PI; return `${Math.round(w) === 90 ? w.toFixed(1).replace(".", ",") : Math.round(w)}°`; };

/** Länge zu ihrem Quadrat: 4 → 2, 8 → √8 */
const wurzel = (q: number): string => (Number.isInteger(Math.sqrt(q)) ? String(Math.sqrt(q)) : `√${q}`);

export default function KnickfigurAnsicht({ brett, stand, onStand }: BrettProps<KnickfigurBrett>) {
  const spielt = !!onStand, t = useAblauf(), { ablauf } = useLage(), gut = ablauf?.status === "ok" && t !== null, { feld, ecken } = brett;
  const [wahl, setWahl] = useState(2), alle: (V3 | null)[] = [...brett.fest, ...stand.frei], ganz = alle.every(Boolean) && alle.every((p, i) => alle.every((q, j) => i === j || !gleich3(p!, q!)));
  const punkte = alle.flatMap((p, i): RaumPunkt[] => (p && i > 1 ? [{ id: String(i), bei: p, name: ECKNAMEN[i] }] : []));
  // gelöst: Der Blick rückt an die fertige Figur heran und dreht sich um sie
  const nah = gut ? teil(t!, 0.36, 0.6) : 0, eckpunkte = alle.filter((p): p is V3 => !!p), kern = [0, 1, 2].map((k) => { const l = eckpunkte.map((p) => p[k]); return (Math.min(...l) + Math.max(...l)) / 2; }), weit = (feld * Math.sqrt(3)) / 2, eng = Math.min(weit, Math.max(...eckpunkte.map((p) => laenge3(minus3(p, kern)))) + 0.55);
  const raum = useRaum({ spielt, start: START, mitte: kern.map((x) => feld / 2 + (x - feld / 2) * nah), radius: weit * (eng / weit) ** nah, hoehe: 280, rand: 14, punkte, onTipp: (id) => setWahl(+id), fahrt: gut ? (u, ab) => ({ ...ab, dreh: ab.dreh + (u < 1 ? 360 * teil(u, 0.42, 1) : 0) }) : undefined });
  // noch nicht gesetzt: Die Ecke steht blass auf der vorigen
  const ort = (i: number): V3 => alle[i] ?? ort(i - 1), hier = ort(wahl), da = !!alle[wahl];
  const setze = (k: number, d: number) => { const p = hier.map((x, a) => (a === k ? x + d : x)) as V3; onStand?.({ art: "knickfigur", frei: stand.frei.map((x, i) => (i === wahl - 2 ? p : x)) }); };
  const zeichen = t !== null && ganz ? (i: number) => teil(t, (0.4 * i) / ecken, (0.4 * (i + 1)) / ecken) : null, werte = zeichen ? skalare(alle as V3[]) : [], laengen = zeichen && brett.gleich ? seiten2(alle as V3[]) : [];
  const seiten = alle.flatMap((p, i) => { const q = alle[(i + 1) % ecken]; return p && q ? [{ i, p, q }] : []; });
  const lot = spielt && da ? hier : null;
  return (
    <RaumBrett
      raum={raum} klasse="knb-knickfigur" eng={96} weit={104}
      name={`Koordinatensystem von 0 bis ${feld}. ${alle.map((p, i) => `${ECKNAMEN[i]}: ${p ? ortLaut(p) : "noch nicht gesetzt"}${zeichen && p ? `, Winkel ${werte[i] === 0 ? "90°" : grad(minus3(alle.at(i - 1)!, p), minus3(alle[(i + 1) % ecken]!, p))}` : ""}`).join("; ")}.`}
      unten={<>
        <div className="reiter" role="group" aria-label="Ecken">
          {alle.map((p, i) => <button key={i} type="button" data-keep-enter disabled={!spielt || i < 2} aria-pressed={i === wahl} className={(i < 2 ? "fest" : i === wahl && spielt ? "an" : "") + (p ? "" : " offen")} aria-label={`${ECKNAMEN[i]}: ${p ? ortLaut(p) : "noch nicht gesetzt"}${i < 2 ? ", steht fest" : ""}`} onClick={() => setWahl(i)}><b>{ECKNAMEN[i]}{i < 2 && <Schloss />}</b><span>{p ? ortKurz(p) : "?"}</span></button>)}
        </div>
        <div className="regler">
          {[0, 1, 2].map((k) => (
            <div key={k} role="group" aria-label={`${ECKNAMEN[wahl]}, x ${k + 1}`}>
              <button type="button" data-keep-enter aria-label={`${ECKNAMEN[wahl]}: x ${k + 1} kleiner`} disabled={!spielt || hier[k] <= 0} onClick={() => setze(k, -1)}>−</button>
              <span className={da ? "" : "blass"}><small>x<sub>{k + 1}</sub></small>{hier[k]}</span>
              <button type="button" data-keep-enter aria-label={`${ECKNAMEN[wahl]}: x ${k + 1} größer`} disabled={!spielt || hier[k] >= feld} onClick={() => setze(k, 1)}>+</button>
            </div>
          ))}
        </div>
      </>}
    >
      <Kasten raum={raum} von={[0, 0, 0]} bis={[feld, feld, feld]} teil="hinten" gitter />
      <Achsen raum={raum} bis={feld} dazu={0.55} />
      {lot && <g className="lot"><path d={`M${raum.weg([lot, [lot[0], lot[1], 0], [lot[0], 0, 0]])}`} /><path d={`M${raum.weg([[lot[0], lot[1], 0], [0, lot[1], 0]])}`} /><circle cx={raum.P([lot[0], lot[1], 0])[0]} cy={raum.P([lot[0], lot[1], 0])[1]} r={2.6} /></g>}
      {[...seiten].sort((a, b) => raum.fern(b.p) + raum.fern(b.q) - raum.fern(a.p) - raum.fern(a.q)).map(({ i, p, q }) => <g key={i} className="seite"><path className="rand" d={`M${raum.weg([p, q])}`} /><path d={`M${raum.weg([p, q])}`} /></g>)}
      {zeichen && alle.map((p, i) => {
        const u = minus3(alle.at(i - 1)!, p!), v = minus3(alle[(i + 1) % ecken]!, p!), e = mal3(u, 0.52 / laenge3(u)), f = mal3(v, 0.52 / laenge3(v)), a = plus3(p!, e), b = plus3(p!, f), recht = werte[i] === 0;
        const m = plus3(p!, mal3(plus3(e, f), recht ? 0.5 : 1)), [x, y] = raum.P(m);
        return (
          <g key={i} className={recht ? "recht" : "schief"} opacity={zeichen(i)}>
            {recht ? <><path d={`M${raum.weg([p!, a, plus3(a, f), b])}Z`} /><circle cx={x} cy={y} r={2} /></> : <text x={x} y={y} fontSize={13}>{grad(u, v)}</text>}
          </g>
        );
      })}
      {laengen.length > 0 && t !== null && seiten.map(({ i, p, q }) => {
        // Länge neben die Mitte der Seite, von der Figur weg
        const [ax, ay] = raum.P(p), [bx, by] = raum.P(q), l = Math.hypot(bx - ax, by - ay) || 1, [mx, my] = [(ax + bx) / 2, (ay + by) / 2], [nx, ny] = [-(by - ay) / l, (bx - ax) / l], [cx, cy] = raum.P(kern), s = (mx - cx) * nx + (my - cy) * ny < 0 ? -1 : 1;
        return <text key={i} className="lang" opacity={teil(t, 0.4, 0.55)} x={mx + 14 * s * nx} y={my + 12 * s * ny} fontSize={14}>{wurzel(laengen[i])}</text>;
      })}
      {alle.map((p, i) => {
        if (!p && !(spielt && i === wahl)) return null;
        const [x, y] = raum.P(ort(i)), a = 17, blass = !p;
        // Buchstabe auf die Seite, die von den beiden Seiten der Figur weg zeigt
        const nach = [alle.at(i - 1), alle[(i + 1) % ecken]].flatMap((q) => { const [u, v] = q ? raum.P(q) : [x, y], w = Math.hypot(u - x, v - y); return w > 1 ? [[(u - x) / w, (v - y) / w]] : []; }), sx = nach.reduce((q, n) => q - n[0], 0), sy = nach.reduce((q, n) => q - n[1], 0), l = Math.hypot(sx, sy);
        const [dx, dy] = l > 0.25 ? [sx / l, sy / l] : nach.length ? [-nach[0][1], nach[0][0]] : [0, -1];
        return blass ? <circle key={i} className="geist" cx={x} cy={y} r={11} /> : (
          <g key={i} className={`ecke${i < 2 ? " fest" : i === wahl && spielt ? " an" : ""}`}>
            {i < 2 ? <rect x={x - 5.5} y={y - 5.5} width={11} height={11} rx={2} /> : <circle cx={x} cy={y} r={6.4} />}
            <text x={x + dx * a} y={y + dy * a} fontSize={17}>{ECKNAMEN[i]}</text>
          </g>
        );
      })}
      <Kasten raum={raum} von={[0, 0, 0]} bis={[feld, feld, feld]} teil="vorn" />
    </RaumBrett>
  );
}
