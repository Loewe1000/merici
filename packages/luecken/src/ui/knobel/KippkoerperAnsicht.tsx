// Ansicht der Brettart „kippkoerper“: ein Körper mit benannten Ecken, aus seiner Mitte ragt der eingestellte Pfeil. Nach „Prüfen“ kippt der Körper, bis der Pfeil
// senkrecht nach oben zeigt, und jede Ecke bekommt eine waagerechte Linie. Links steht, wie sich die Höhen von Linie zu Linie verhalten.
import { useEffect, useMemo, useRef, useState } from "react";
import { huelle, type Punkt3 } from "../../content/knobel/art-haut";
import { stufenhoehen, treppe, type KippkoerperBrett } from "../../content/knobel/art-kippkoerper";
import { istNull } from "../../content/knobel/art-sonden";
import { kreuz, laenge3, mal3, minus3, ortLaut, plus3, skalar, type V, type V3 } from "../../content/knobel/raum";
import { teil, useAblauf, useLage } from "./lage";
import { Achsen, listenHoehe, Punktliste, RaumBrett, useRaum, WEIT, zwischen, type Sicht } from "./raum";
import { klareSicht } from "./SondenAnsicht";
import type { BrettProps } from "./typen";
import { VektorSteller } from "./VektorSteller";
import "./kippkoerper.css";

/** Drehung, die n auf kürzestem Weg nach oben bringt, zum Anteil u */
function kippe(n: V, u: number): (v: V) => V3 {
  const e = mal3(n, 1 / laenge3(n)), a0 = kreuz(e, [0, 0, 1]), l = laenge3(a0), a: V3 = l > 1e-9 ? mal3(a0, 1 / l) : [1, 0, 0], w = u * Math.atan2(l, e[2]), c = Math.cos(w), s = Math.sin(w);
  return (v) => plus3(plus3(mal3(v, c), mal3(kreuz(a, v), s)), mal3(a, skalar(a, v) * (1 - c)));
}

export default function KippkoerperAnsicht({ brett: b, stand, onStand }: BrettProps<KippkoerperBrett>) {
  const spielt = !!onStand, t = useAblauf(), { ablauf } = useLage(), [zeig, setZeig] = useState<number | null>(null), { ecken } = b, n = stand.pfeil, leer = istNull(n);
  const { mitte, radius, flaechen, kanten } = useMemo(() => {
    const grenzen = [0, 1, 2].map((k) => { const l = ecken.map((p) => p[k]); return [Math.min(...l), Math.max(...l)]; }), mitte = grenzen.map(([u, o]) => (u + o) / 2) as V3, flaechen = huelle(ecken as Punkt3[]), kanten = new Map<string, { a: number; b: number; an: number[] }>();
    flaechen.forEach((f, i) => f.ecken.forEach((p, k) => { const q = f.ecken[(k + 1) % f.ecken.length], id = [Math.min(p, q), Math.max(p, q)].join(), da = kanten.get(id); if (da) da.an.push(i); else kanten.set(id, { a: p, b: q, an: [i] }); }));
    return { mitte, radius: Math.max(...ecken.map((p) => laenge3(minus3(p, mitte)))), flaechen, kanten: [...kanten.values()] };
  }, [ecken]);
  const start = useMemo(() => klareSicht(ecken, [14, 20, 26], { schraeg: true }), [ecken]), vorher = useRef<Sicht | null>(null);
  // nach dem Kippen darf der Blick um die Senkrechte frei wandern: dorthin, wo die Ecken gut zu unterscheiden sind
  const ende = useMemo(() => (leer ? start : klareSicht(ecken.map((p) => kippe(n, 1)(minus3(p, mitte))), [0], { nah: start.dreh })), [ecken, leer, mitte, n, start]);
  const raum = useRaum({
    spielt, start, mitte, radius: radius * 1.12, hoehe: 300, rand: 20, punkte: t === null ? ecken.map((bei, i) => ({ id: String(i), bei, name: b.namen[i] })) : [], onTipp: (id) => setZeig(zeig === +id ? null : +id),
    // waagerecht von vorn, damit gleiche Höhe auch im Bild gleiche Höhe ist
    fahrt: leer ? undefined : (u, ab) => { vorher.current ??= ab; return zwischen(ab, ende, teil(u, 0, 0.6)); },
  });
  // nach dem Prüfen verändert: zurück zur eigenen Sicht von vorher
  const geprueft = t !== null;
  useEffect(() => { if (!geprueft && vorher.current) { raum.zeige(vorher.current); vorher.current = null; } /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [geprueft]);

  const gekippt = t === null || leer ? 0 : teil(t, 0.1, 0.62), dreh = useMemo(() => (leer || !gekippt ? (v: V) => v as V3 : kippe(n, gekippt)), [leer, gekippt, n]), um = (p: V): V3 => plus3(dreh(minus3(p, mitte)), mitte), P = (p: V) => raum.P(um(p));
  const M = raum.P(mitte), orte = ecken.map(P), vorn = flaechen.map((f) => raum.zu(dreh(f.normale)) > 1e-6), stufen = treppe(ecken, leer ? [0, 0, 1] : n), d = stufenhoehen(stufen), linie = t === null || leer || Math.abs(raum.sicht.kipp) > 0.6 ? 0 : t, m = stufen.length, unten = Math.max(...orte.map((p) => p[1]));
  const zeigt = (i: number) => teil(linie, 0.62 + (0.3 * i) / m, 0.7 + (0.3 * i) / m), hoch = (i: number) => orte[stufen[i].ecken[0]][1], gut = ablauf?.status === "ok", X0 = 40;
  const spitze = leer ? null : P(plus3(mitte, mal3(n, (radius * 1.1) / laenge3(n)))), L = spitze ? Math.hypot(spitze[0] - M[0], spitze[1] - M[1]) : 0, [ux, uy] = spitze && L ? [(spitze[0] - M[0]) / L, (spitze[1] - M[1]) / L] : [0, 0];
  const spalten = ecken.length > 8 ? 5 : ecken.length > 6 ? 4 : ecken.length, reihen = listenHoehe(ecken.length, spalten), sechs = ecken.length === 6 ? 6 : spalten;

  return (
    <RaumBrett
      raum={raum} klasse="knb-kippkoerper" eng={reihen + 54} weit={(ecken.length > 8 ? 92 : 44) + 58}
      name={`Körper mit den Ecken ${ecken.map((p, i) => `${b.namen[i]}: ${ortLaut(p)}`).join("; ")}.${t === 1 && !leer ? ` Nach dem Kippen von unten nach oben: ${stufen.map((s) => s.ecken.map((i) => b.namen[i]).join(" und ")).join(", ")}.` : ""}`}
      unten={<>
        <Punktliste punkte={ecken.map((bei, i) => ({ id: String(i), bei, name: b.namen[i] }))} zwei={ecken.length > 8 || ecken.length === 6 || ecken.length === 5} spalten={[sechs, ecken.length > 8 ? 5 : ecken.length]} spielt={spielt} onTipp={(id) => setZeig(zeig === +id ? null : +id)} an={(id) => zeig === +id} />
        <VektorSteller wert={n} bis={b.bis} spielt={spielt} name="Pfeil, " onWert={(pfeil) => onStand?.({ art: "kippkoerper", pfeil })} />
      </>}
    >
      <g opacity={gekippt ? 1 - gekippt : 1}>{gekippt < 1 && <Achsen raum={raum} bis={[0, 1, 2].map((k) => Math.max(...ecken.map((p) => p[k])))} schritt={Math.max(...ecken.flat()) > 4 ? 2 : 1} dazu={0.25 + 0.11 * Math.max(...ecken.flat())} />}</g>
      {gekippt > 0 && <path className="boden" opacity={gekippt} d={`M20 ${unten + 1}H${WEIT - 20}`} />}
      {kanten.filter((k) => !k.an.some((i) => vorn[i])).map((k) => <path key={`${k.a},${k.b}`} className="kante hinten" d={`M${orte[k.a].join(" ")}L${orte[k.b].join(" ")}`} />)}
      {flaechen.map((f, i) => vorn[i] && <path key={i} className="seite" d={`M${f.ecken.map((e) => orte[e].map((x) => x.toFixed(1)).join(" ")).join("L")}Z`} style={{ fillOpacity: 0.2 + 0.34 * Math.max(0, raum.zu(dreh(f.normale)) / laenge3(f.normale)) }} />)}
      {kanten.filter((k) => k.an.some((i) => vorn[i])).map((k) => <path key={`${k.a},${k.b}`} className="kante" d={`M${orte[k.a].join(" ")}L${orte[k.b].join(" ")}`} />)}
      {spitze && L > 1 && <g className="zeiger"><path className="schaft" d={`M${M[0]} ${M[1]}L${spitze[0] - 10 * ux} ${spitze[1] - 10 * uy}`} /><path className="kopf" d={`M${spitze[0]} ${spitze[1]}L${spitze[0] - 15 * ux - 6.5 * uy} ${spitze[1] - 15 * uy + 6.5 * ux}L${spitze[0] - 15 * ux + 6.5 * uy} ${spitze[1] - 15 * uy - 6.5 * ux}Z`} /></g>}
      <circle className="mitte" cx={M[0]} cy={M[1]} r={3.4} />
      {linie > 0.6 && stufen.map((s, i) => { const y = hoch(i), u = zeigt(i), rechts = Math.max(...s.ecken.map((e) => orte[e][0])), doppelt = s.ecken.length > 1; return u > 0 && <g key={i} opacity={u} className={`hoehe${doppelt ? " gleich" : gut ? " gut" : ""}`}><path d={`M${X0} ${y}H${X0 + (rechts - X0) * u}`} /><path className="strich" d={`M${X0 - 5} ${y}H${X0 + 5}`} /></g>; })}
      {linie > 0.6 && <g className="mass"><path d={`M${X0} ${hoch(0)}V${hoch(0) + (hoch(m - 1) - hoch(0)) * teil(linie, 0.62, 0.95)}`} />{d.map((w, i) => { const y = (hoch(i) + hoch(i + 1)) / 2; return hoch(i) - hoch(i + 1) >= 9 && <text key={i} opacity={zeigt(i + 1)} x={X0 - 14} y={y} fontSize={Math.min(16, hoch(i) - hoch(i + 1))}>{w}</text>; })}</g>}
      {orte.map(([x, y], i) => { const a = Math.hypot(x - M[0], y - M[1]) || 1, w = 13; return <g key={i} className={`ecke${zeig === i ? " zeig" : ""}`}><circle cx={x} cy={y} r={zeig === i ? 7 : 4.4} /><text x={x + ((x - M[0]) / a) * w} y={y + ((y - M[1]) / a) * w}>{b.namen[i]}</text></g>; })}
    </RaumBrett>
  );
}
