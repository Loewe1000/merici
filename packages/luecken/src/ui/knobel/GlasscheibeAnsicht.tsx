// Ansicht der Brettart „glasscheibe“: Gitter mit 27 Punkten, Vögel auf einigen davon. Drei angetippte Punkte halten eine Scheibe. Nach „Prüfen“ dreht sich der Raum, bis
// die Scheibe nur noch ein Strich ist, und die Abstände der Vögel erscheinen. Sind alle Scheiben gesucht, wandert jede richtige als kleines Bild in die Ablage.
import { useMemo, useState } from "react";
import { abstand, type GlasscheibeBrett, GITTER, type Halter, seite, VOGEL, weit } from "../../content/knobel/art-glasscheibe";
import { ebeneDurch, gleich3, laenge3, mal3, minus3, ortKurz, ortLaut, schnittvieleck, skalar, type V, type V3 } from "../../content/knobel/raum";
import { teil, useAblauf, useLage } from "./lage";
import { Achsen, blick, EbeneImKasten, kanteVon, Kasten, RaumBrett, type RaumPunkt, useRaum, zwischen } from "./raum";
import { Leiste, Schild } from "./StangenTeile";
import type { BrettProps } from "./typen";
import "./glasscheibe.css";

const START = { dreh: 28, kipp: 14 }, VON: V = [-0.3, -0.3, -0.3], BIS: V = [2.3, 2.3, 2.3], PUNKTE: RaumPunkt[] = GITTER.map((bei, i) => ({ id: String(i), bei }));
const ebeneVon = (l: readonly V3[]) => (l.length === 3 ? ebeneDurch(l[0], l[1], l[2]) : null);

/** kleines Bild einer gefundenen Scheibe, in der Startsicht */
function Kleinbild({ halter, voegel }: { halter: Halter; voegel: readonly V3[] }) {
  const { r, hoch } = blick(START), P = (p: V) => { const q = minus3(p, [1, 1, 1]); return [skalar(q, r) * 11, -skalar(q, hoch) * 11].map((x) => x.toFixed(1)).join(" "); }, e = ebeneDurch(...halter)!;
  const kanten = [0, 1, 2].flatMap((a) => [0, 2].flatMap((u) => [0, 2].map((v) => { const p: V3 = [0, 0, 0], q: V3 = [0, 0, 0], [i, j] = [0, 1, 2].filter((k) => k !== a); p[i] = q[i] = u; p[j] = q[j] = v; q[a] = 2; return `M${P(p)}L${P(q)}`; }))).join("");
  return <svg viewBox="-21 -21 42 42" aria-hidden="true"><path className="kasten" d={kanten} /><path className="rw-ebene" d={`M${schnittvieleck(e, [0, 0, 0], [2, 2, 2]).map(P).join("L")}Z`} />{voegel.map((v) => { const [x, y] = P(v).split(" "); return <circle key={v.join()} cx={x} cy={y} r={2.4} className={seite(e, v) > 0 ? "hier" : "dort"} />; })}</svg>;
}
const Vogel = ({ name }: { name: string }) => <><path className="schwanz" d="M9 -9L18 -14L15 -5Z" /><path className="leib" d="M-11 -13C-11 -22 -2 -24 3 -20C10 -17 13 -11 11 -5C9 0 -2 1 -7 -3C-10 -6 -11 -9 -11 -13Z" /><path className="schnabel" d="M-10.6 -16.5L-16.5 -14L-10.6 -12Z" /><circle className="auge" cx={-6.4} cy={-16.4} r={1.4} /><text x={2.6} y={-9.6} fontSize={13}>{name}</text></>;

export default function GlasscheibeAnsicht({ brett, stand, onStand }: BrettProps<GlasscheibeBrett>) {
  const spielt = !!onStand, t = useAblauf(), { ablauf } = useLage(), [zeig, setZeig] = useState<number | null>(null), { voegel, alle } = brett, { punkte } = stand, gefunden = stand.gefunden ?? [], fertig = ablauf?.status === "mehr", gut = ablauf?.status === "ok";
  const ebene = useMemo(() => ebeneVon(punkte), [punkte]), alt = zeig !== null && gefunden[zeig] ? ebeneVon(gefunden[zeig]) : null, ablage: Halter[] = (fertig || ablauf?.status === "ok") && alle ? [...gefunden, punkte as Halter] : gefunden;
  const tippe = (id: string) => {
    const p = GITTER[+id], da = punkte.some((q) => gleich3(p, q));
    setZeig(null);
    // nach einer richtigen Scheibe beginnt die nächste, die richtige kommt in die Ablage
    if (fertig) onStand?.({ art: "glasscheibe", gefunden: ablage, punkte: [p] });
    else onStand?.({ ...stand, punkte: da ? punkte.filter((q) => !gleich3(p, q)) : [...punkte.slice(punkte.length === 3 ? 1 : 0), p] });
  };
  const raum = useRaum({ spielt, start: START, mitte: [1, 1, 1], radius: Math.sqrt(3), hoehe: alle ? 288 : 336, rand: 22, punkte: PUNKTE, onTipp: tippe, fahrt: ebene ? (u, ab) => zwischen(ab, kanteVon(ebene.n, ab), teil(u, 0, 0.35) - (gut ? 0 : teil(u, 0.8, 1))) : undefined });
  const lot = t !== null && ebene ? teil(t, 0.36, 0.6) : 0, vorn = (p: V) => !!ebene && seite(ebene, p) * raum.zu(ebene.n) > 0, sortiert = GITTER.map((p, i) => ({ p, i, fern: raum.fern(p) })).sort((a, b) => b.fern - a.fern);
  const punktbild = ({ p, i: nr, fern }: { p: V3; i: number; fern: number }) => {
    const [x, y] = raum.P(p), i = punkte.findIndex((q) => gleich3(p, q)), v = voegel.findIndex((q) => gleich3(p, q));
    return <g key={nr} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}><circle {...(i < 0 ? { className: "platz", r: 4.6 - 1.4 * fern } : { className: "halter", r: 8 })} opacity={1 - 0.4 * fern} />{v >= 0 && <g className="vogel" opacity={1 - 0.12 * fern} transform={`translate(0 ${i < 0 ? -2 : -6}) scale(${1.12 - 0.22 * fern})`}><Vogel name={VOGEL[v]} /></g>}</g>;
  };
  // Zahlen neben die Lote, möglichst ohne Vogel oder andere Zahl darunter; während der Raum zurückdreht, sind sie weg
  const zahlen: { x: number; y: number; text: string }[] = [];
  if (ebene && lot > 0.9 && (gut || t === 1 || t! < 0.8)) {
    const koerper = voegel.map((p) => { const [x, y] = raum.P(p); return [x, y - 11]; });
    for (const p of voegel) if (abstand(ebene, p) > 1e-9) {
      const [ax, ay] = raum.P(p), [bx, by] = raum.P(minus3(p, mal3(ebene.n, seite(ebene, p) / skalar(ebene.n, ebene.n)))), l = Math.hypot(bx - ax, by - ay) || 1, [u, v] = [(bx - ax) / l, (by - ay) / l], mitte = [(ax + bx) / 2, (ay + by) / 2], quer = 9 + 9 * Math.abs(v);
      const plaetze = [[mitte[0] - v * quer, mitte[1] + u * quer], [mitte[0] + v * quer, mitte[1] - u * quer], [bx + u * 20, by + v * 14], [bx + (u - v) * 18, by + (u + v) * 13], [bx + (u + v) * 18, by + (v - u) * 13], mitte];
      const kosten = ([x, y]: number[], i: number) => i * 2 + koerper.reduce((s, [vx, vy]) => s + Math.max(0, 30 - Math.hypot(x - vx, (y - vy) * 1.3)), 0) + zahlen.reduce((s, z) => s + 2 * Math.max(0, 32 - Math.hypot(x - z.x, (y - z.y) * 2)), 0) + (x < 16 || x > 350 || y < 10 || y > raum.hoehe - 8 ? 90 : 0);
      const [x, y] = plaetze.map((q, i) => ({ q, k: kosten(q, i) })).reduce((a, b) => (b.k < a.k ? b : a)).q;
      zahlen.push({ x, y, text: weit(abstand(ebene, p)) });
    }
  }
  return (
    <RaumBrett
      raum={raum} klasse="knb-glas knb-stangen" eng={alle ? 104 : 52} name={`Gitter mit 27 Punkten. ${voegel.map((p, i) => `Vogel ${VOGEL[i]}: ${ortLaut(p)}`).join("; ")}. ${punkte.length ? `Gesetzt: ${punkte.map(ortLaut).join("; ")}.` : "Noch kein Punkt gesetzt."}`}
      unten={<>
        <Leiste spielt={spielt} teile={[0, 1, 2].map((i) => ({ id: String(i), name: `Punkt ${i + 1}`, wert: punkte[i] ? ortKurz(punkte[i]) : "frei", laut: `Punkt ${i + 1}: ${punkte[i] ? `${ortLaut(punkte[i])}, wegnehmen` : "noch frei"}`, an: false, leer: !punkte[i] }))} onWahl={(id) => { const p = punkte[+id]; if (p) tippe(String(GITTER.findIndex((q) => gleich3(p, q)))); }} />
        {alle && <div className="ablage" role="group" aria-label="Gefundene Scheiben">{ablage.length ? ablage.map((h, i) => <button key={i} type="button" data-keep-enter aria-pressed={zeig === i} aria-label={`Scheibe ${i + 1} durch ${h.map(ortLaut).join("; ")}`} className={zeig === i ? "an" : ""} onClick={() => setZeig(zeig === i ? null : i)}><Kleinbild halter={h} voegel={voegel} /></button>) : <p>Gefundene Scheiben kommen hierher.</p>}</div>}
      </>}
    >
      <Kasten raum={raum} von={[0, 0, 0]} bis={[2, 2, 2]} />
      <Achsen raum={raum} bis={2} dazu={0.35} />
      {sortiert.filter((o) => ebene && !vorn(o.p)).map(punktbild)}
      {alt && <EbeneImKasten raum={raum} ebene={alt} von={VON} bis={BIS} klasse="alt" />}
      {ebene && <EbeneImKasten raum={raum} ebene={ebene} von={VON} bis={BIS} klasse={Math.abs(raum.zu(ebene.n)) < 0.05 * laenge3(ebene.n) ? "strich" : ""} />}
      {ebene && lot > 0 && voegel.map((p, i) => { const f = minus3(p, mal3(ebene.n, seite(ebene, p) / skalar(ebene.n, ebene.n))), q: V = p.map((x, k) => x + (f[k] - x) * lot); return <path key={i} className="lot" d={`M${raum.weg([p, q])}`} />; })}
      {sortiert.filter((o) => !ebene || vorn(o.p)).map(punktbild)}
      {zahlen.map((z, i) => <Schild key={i} klasse="zahl" g={14} {...z} />)}
    </RaumBrett>
  );
}
