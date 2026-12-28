// Ansicht der Brettart „sonden“: Pfeile im Raum, dazu zwei Sonden, jede mit einer Scheibe senkrecht dazu. Nach „Prüfen“ dreht sich der Raum, bis die Scheibe der ersten
// Sonde nur noch ein Strich ist: Vor ihr liegen die spitzen, in ihr die rechten, dahinter die stumpfen Winkel. Die Lampen gehen an, dann kommt die zweite Sonde.
// Ist es gelöst, ordnen sich die Pfeile nach ihren Meldungen in ein Raster aus neun Feldern.
import { useMemo, useState, type CSSProperties } from "react";
import { gleicheBilder, istNull, pfeilName, winkelart, WINKELWORT, type SondenBrett } from "../../content/knobel/art-sonden";
import { kreuz, laenge3, mal3, ortKurz, ortLaut, ortText, plus3, type V, type V3 } from "../../content/knobel/raum";
import { teil, useAblauf, useLage } from "./lage";
import { Achsen, blick, kanteVon, RaumBrett, useRaum, zwischen, type Sicht } from "./raum";
import type { BrettProps } from "./typen";
import { VektorSteller } from "./VektorSteller";
import "./sonden.css";

/** Sicht, in der die Punkte möglichst weit auseinander liegen. schraeg: nie genau auf eine Seite eines Quaders. nah: lieber wenig drehen, solange sie noch gut zu trennen sind */
export function klareSicht(punkte: readonly V[], kipps: readonly number[], { schraeg, nah }: { schraeg?: boolean; nah?: number } = {}): Sicht {
  const alle: { sicht: Sicht; d: number }[] = [];
  for (const kipp of kipps) for (let dreh = -80; dreh < 100; dreh += 6) {
    if (schraeg && Math.abs(Math.abs(((dreh + 180) % 90) - 45)) > 22) continue;
    const { r, hoch } = blick({ dreh, kipp }), q = punkte.map((p) => [p[0] * r[0] + p[1] * r[1] + p[2] * r[2], p[0] * hoch[0] + p[1] * hoch[1] + p[2] * hoch[2]]);
    let d = Infinity;
    for (let i = 0; i < q.length; i++) for (let j = 0; j < i; j++) d = Math.min(d, Math.hypot(q[i][0] - q[j][0], q[i][1] - q[j][1]));
    alle.push({ sicht: { dreh, kipp }, d });
  }
  const beste = Math.max(...alle.map((s) => s.d)), weg = (s: Sicht) => Math.abs(((s.dreh - nah! + 540) % 360) - 180);
  return nah === undefined ? alle.find((s) => s.d >= beste - 1e-9)!.sicht : alle.filter((s) => s.d >= beste * 0.62).sort((a, b) => weg(a.sicht) - weg(b.sicht))[0].sicht;
}
const einheit = (v: V, l: number): V3 => mal3(v, l / laenge3(v));
/** Pfeil von a nach b mit gefüllter Spitze */
const Pfeil = ({ a, b, k = 1 }: { a: readonly number[]; b: readonly number[]; k?: number }) => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), [u, w] = l ? [(b[0] - a[0]) / l, (b[1] - a[1]) / l] : [0, 0], s = Math.min(l, 11 * k), q = 4.6 * k * Math.min(1, l / (11 * k));
  return <><path className="schaft" d={`M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${(b[0] - u * s * 0.8).toFixed(1)} ${(b[1] - w * s * 0.8).toFixed(1)}`} /><path className="kopf" d={`M${b[0].toFixed(1)} ${b[1].toFixed(1)}L${(b[0] - u * s - w * q).toFixed(1)} ${(b[1] - w * s + u * q).toFixed(1)}L${(b[0] - u * s + w * q).toFixed(1)} ${(b[1] - w * s - u * q).toFixed(1)}Z`} /></>;
};
/** Lampe: aus, spitzer, rechter oder stumpfer Winkel; an der Form zu erkennen */
export const Lampe = ({ art }: { art: number | null }) => (
  <svg className={`lampe${art === null ? "" : ` an ${WINKELWORT(art)}`}`} viewBox="-11 -11 22 22" aria-hidden="true"><circle r={9.6} />{art !== null && <path d={art > 0 ? "M4.5 -5.6L-5 4.2H6" : art < 0 ? "M-6.6 -5L-1.6 4.2H6.6" : "M-4.4 -6V4.4H6M-4.4 0.4H-0.4V4.4"} />}</svg>
);
const MELDUNG = [-1, 0, 1];

export default function SondenAnsicht({ brett: b, stand, onStand }: BrettProps<SondenBrett>) {
  const spielt = !!onStand, t = useAblauf(), { ablauf } = useLage(), [an, setAn] = useState(0), [zeig, setZeig] = useState<number | null>(null), gut = ablauf?.status === "ok" && t !== null, { pfeile } = b, { sonden } = stand, R = Math.max(...pfeile.map(laenge3));
  const start = useMemo(() => klareSicht([...pfeile, [0, 0, 0]], [12, 20, 28]), [pfeile]);
  const raum = useRaum({
    spielt, start, mitte: [0, 0, 0], radius: R, hoehe: 236, rand: 17, punkte: pfeile.map((bei, i) => ({ id: String(i), bei, name: pfeilName(i) })), onTipp: (id) => setZeig(zeig === +id ? null : +id),
    fahrt: sonden.some(istNull) ? undefined : (u, ab) => { const e1 = kanteVon(sonden[0], ab), e2 = kanteVon(sonden[1], e1); return u < 0.5 ? zwischen(ab, e1, teil(u, 0, 0.22)) : zwischen(zwischen(e1, e2, teil(u, 0.5, 0.7)), ab, teil(u, 0.92, 1)); },
  });
  // welche Sonde gerade misst: im Ablauf erst die eine, dann die andere
  const misst = t === null || t === 1 ? null : t < 0.5 ? 0 : 1, zeit = [0.24, 0.72], sieht = (s: number, i: number) => t !== null && t >= zeit[s] + (0.16 * i) / pfeile.length, bild = pfeile.map((p) => sonden.map((s) => winkelart(s, p)));
  const doppelt = t === 1 && !gut ? gleicheBilder(pfeile, sonden).filter((g) => g.pfeile.length > 1) : [], paar = (i: number) => doppelt.findIndex((g) => g.pfeile.includes(i)), raster = gut && t! >= 0.93, n = pfeile.length, spalten = n > 5 ? 5 : n;
  const stelle = (v: V3) => onStand?.({ art: "sonden", sonden: sonden.map((s, i) => (i === an ? v : s)) as [V3, V3] });
  const scheibe = (s: V3) => { const e = Math.abs(s[2]) < laenge3(s) * 0.9 ? ([0, 0, 1] as V3) : ([1, 0, 0] as V3), u = einheit(kreuz(s, e), R * 0.96), v = einheit(kreuz(s, u), R * 0.96); return Array.from({ length: 48 }, (_, i): V3 => plus3(mal3(u, Math.cos((i * Math.PI) / 24)), mal3(v, Math.sin((i * Math.PI) / 24)))); };
  const [ox, oy] = raum.P([0, 0, 0]), alle = pfeile.map((p, i) => ({ p, i, fern: raum.fern(p) })).sort((x, y) => y.fern - x.fern);

  return (
    <RaumBrett
      raum={raum} klasse={`knb-sonden${raster ? " raster" : ""}`} eng={(n > 5 ? 100 : 48) + 104} weit={124}
      name={`Pfeile im Raum. ${pfeile.map((p, i) => `${pfeilName(i)}: ${ortLaut(p)}${t === 1 ? `, Meldungen ${bild[i].map(WINKELWORT).join(" und ")}` : ""}`).join("; ")}.`}
      unten={<>
        <div className="so-tafel" role="group" aria-label="Pfeile und Lampen" style={{ "--sp": spalten, "--n": n } as CSSProperties}>
          {raster && <div className="so-kopf" aria-hidden="true">{MELDUNG.map((m) => <span key={`o${m}`} className="s1" style={{ left: `${22 + 26 * (m + 1)}%` }}><i>1</i><Lampe art={m} /></span>)}{MELDUNG.map((m) => <span key={`l${m}`} className="s2" style={{ "--z": m + 1 } as CSSProperties}><i>2</i><Lampe art={m} /></span>)}{MELDUNG.flatMap((m) => MELDUNG.map((k) => <b key={`${m}${k}`} style={{ left: `${22 + 26 * (m + 1)}%`, "--z": k + 1 } as CSSProperties} />))}</div>}
          {pfeile.map((p, i) => (
            <button
              key={i} type="button" data-keep-enter disabled={!spielt} aria-pressed={zeig === i} aria-label={`Pfeil ${pfeilName(i)} ${ortLaut(p)}${sieht(1, i) ? `, Meldungen ${bild[i].map(WINKELWORT).join(" und ")}` : ""}`} onClick={() => setZeig(zeig === i ? null : i)}
              className={`so-pfeil${zeig === i ? " zeig" : ""}${paar(i) >= 0 ? ` gleich g${paar(i) % 3}` : ""}`} style={{ "--sx": i % spalten, "--sz": Math.floor(i / spalten), "--i": i, "--rx": bild[i][0] + 1, "--rz": bild[i][1] + 1 } as CSSProperties}
            ><span className="kopfzeile"><b>{pfeilName(i)}</b><span className="lampen">{[0, 1].map((s) => <Lampe key={s} art={sieht(s, i) ? bild[i][s] : null} />)}</span></span><span className="rw-ort">{ortKurz(p)}</span></button>
          ))}
        </div>
        <div className="so-pult">
          <div className="so-reiter" role="group" aria-label="Welche Sonde wird eingestellt?">{sonden.map((s, i) => <button key={i} type="button" data-keep-enter disabled={!spielt} aria-pressed={an === i} className={`s${i + 1}${an === i ? " an" : ""}`} aria-label={`Sonde ${i + 1}: ${ortLaut(s)}`} onClick={() => setAn(i)}><span>Sonde {i + 1}</span><span className="rw-ort">{ortText(s)}</span></button>)}</div>
          <VektorSteller wert={sonden[an]} bis={b.bis} spielt={spielt} name={`Sonde ${an + 1}, `} onWert={stelle} />
        </div>
      </>}
    >
      <Achsen raum={raum} bis={Math.floor(R)} dazu={Math.min(0.35, R - Math.floor(R) + 0.12)} />
      {sonden.map((s, i) => !istNull(s) && (misst === null || misst === i) && <path key={i} className={`scheibe s${i + 1}${misst === i ? " misst" : an === i || t === 1 ? "" : " blass"}`} d={`M${raum.weg(scheibe(s))}Z`} />)}
      {alle.map(({ p, i, fern }) => {
        const e = raum.P(p), l = Math.hypot(e[0] - ox, e[1] - oy) || 1, art = misst !== null && sieht(misst, i) ? bild[i][misst] : null;
        return <g key={i} className={`pfeil${zeig === i ? " zeig" : ""}${art === null ? "" : ` ${WINKELWORT(art)}`}${paar(i) >= 0 ? ` gleich g${paar(i) % 3}` : ""}`} opacity={1 - 0.35 * fern}><Pfeil a={[ox, oy]} b={e} /><text x={e[0] + (10.5 * (e[0] - ox)) / l} y={e[1] + (10.5 * (e[1] - oy)) / l}>{pfeilName(i)}</text></g>;
      })}
      {sonden.map((s, i) => { if (istNull(s) || (misst !== null && misst !== i)) return null; const e = raum.P(einheit(s, R)), l = Math.hypot(e[0] - ox, e[1] - oy) || 1; return <g key={i} className={`sonde s${i + 1}`}><Pfeil a={[ox, oy]} b={e} k={1.35} /><g transform={`translate(${(e[0] + (8 * (e[0] - ox)) / l).toFixed(1)} ${(e[1] + (8 * (e[1] - oy)) / l).toFixed(1)})`}><rect x={-8} y={-8} width={16} height={16} rx={4.5} /><text>{i + 1}</text></g></g>; })}
    </RaumBrett>
  );
}
