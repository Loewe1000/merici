// Ansicht der Brettart „sternbild“: drehbare Sternwolke am Nachthimmel. Tippen auf einen Stern oder in der Liste markiert ihn. Ist es gelöst, zeichnen sich
// die Würfelkanten, und die Wolke dreht sich, bis man genau längs einer Raumdiagonale schaut. Sonst verbinden sich die zwölf nächsten Paare der acht
// markierten Sterne, und die Wolke schwenkt einmal hin und her: So sieht der eigene Körper aus.
import { useMemo, useState } from "react";
import { mitFarbe, paare, STERNNAMEN, type SternbildBrett } from "../../content/knobel/art-sternbild";
import { abstand2, minus3, ortLaut, type V3 } from "../../content/knobel/raum";
import { teil, useAblauf, useLage } from "./lage";
import { Achsen, Kasten, laengs, listenHoehe, Punktliste, RaumBrett, useRaum, zwischen, type RaumPunkt } from "./raum";
import type { BrettProps } from "./typen";
import "./sternbild.css";

const START = { dreh: 27, kipp: 17 };
/** Marke eines Sterns, auch ohne Farbe zu erkennen: rot = Kreis, blau = Raute, beides = halb und halb */
const Marke = ({ f, r }: { f: number; r: number }) => {
  const kreis = `M0 ${-r}A${r} ${r} 0 0 0 0 ${r}`, q = r * 1.3;
  return f === 1 ? <circle className="rot" r={r} /> : f === 2 ? <path className="blau" d={`M0 ${-q}L${q} 0L0 ${q}L${-q} 0Z`} /> : f === 3 ? <><path className="rot" d={`${kreis}Z`} /><path className="blau" d={`M0 ${-q}L${q} 0L0 ${q}Z`} /></> : <circle className="frei" r={r} />;
};

export default function SternbildAnsicht({ brett, stand, onStand }: BrettProps<SternbildBrett>) {
  const spielt = !!onStand, t = useAblauf(), { ablauf } = useLage(), [farbe, setFarbe] = useState<1 | 2>(1), gut = ablauf?.status === "ok" && t !== null, { sterne, feld } = brett, zwei = brett.farben === 2;
  const punkte = useMemo((): RaumPunkt[] => sterne.map((bei, i) => ({ id: String(i), bei, name: STERNNAMEN[i] })), [sterne]);
  const koerper = t !== null ? ([1, 2] as const).map((f) => mitFarbe(stand.farben, f)).filter((l) => l.length === 8) : [];
  // Raumdiagonale, längs der am Ende geschaut wird: die flachste, damit die Wolke nicht umkippt
  const ziel = useMemo(() => { if (!gut) return START; const l = paare(mitFarbe(stand.farben, 1).map((i) => sterne[i])), weit = Math.max(...l.map(([a, b]) => abstand2(a, b))); return l.filter(([a, b]) => abstand2(a, b) === weit).map(([a, b]) => laengs(minus3(b, a))).sort((a, b) => Math.abs(a.kipp - 20) - Math.abs(b.kipp - 20))[0]; }, [gut, stand.farben, sterne]);
  const tippe = (id: string) => onStand?.({ art: "sternbild", farben: stand.farben.map((f, i) => (String(i) === id ? f ^ farbe : f)) });
  const raum = useRaum({ spielt, start: START, mitte: [feld / 2, feld / 2, feld / 2], radius: (feld * Math.sqrt(3)) / 2, punkte, hoehe: sterne.length > 12 ? 272 : 292, rand: 12, onTipp: tippe, fahrt: (u, ab) => (gut ? zwischen(ab, ziel, teil(u, 0.35, 0.95)) : { ...ab, dreh: ab.dreh + (u < 1 ? 42 * Math.sin(2 * Math.PI * teil(u, 0.3, 1)) : 0) }) });
  const zieh = t !== null ? teil(t, 0, 0.35) : 0, anzahl = ([1, 2] as const).map((f) => mitFarbe(stand.farben, f).length), alle = sterne.map((p, i) => ({ p, i, fern: raum.fern(p) })).sort((a, b) => b.fern - a.fern);
  const kanten = (l: number[]) => paare(l).map(([a, b]): [V3, V3] => [sterne[a], sterne[b]]).sort((p, q) => abstand2(...p) - abstand2(...q)).slice(0, 12);
  const wort = (f: number) => (zwei ? ["nicht gefärbt", "rot", "blau", "rot und blau"] : ["nicht markiert", "markiert"])[f];
  return (
    <RaumBrett
      raum={raum} klasse="knb-sternbild" name={`Wolke aus ${sterne.length} Sternen. ${sterne.map((p, i) => `${STERNNAMEN[i]}: ${ortLaut(p)}, ${wort(stand.farben[i])}`).join("; ")}.`}
      eng={listenHoehe(sterne.length, 6)} weit={listenHoehe(sterne.length, sterne.length > 12 ? 8 : 6)}
      links={zwei
        ? ([1, 2] as const).map((f) => <button key={f} type="button" className={"farbe" + (farbe === f && spielt ? " an" : "")} data-keep-enter aria-pressed={farbe === f} aria-label={`${f === 1 ? "Rot" : "Blau"} färben, bisher ${anzahl[f - 1]} von 8`} disabled={!spielt} onClick={() => setFarbe(f)}><svg viewBox="-11 -11 22 22" aria-hidden="true"><Marke f={f} r={7} /></svg><span>{anzahl[f - 1]}<small> von 8</small></span></button>)
        : <p className="zahl">{anzahl[0]}<small>von 8</small></p>}
      unten={<Punktliste punkte={punkte} zwei spalten={[6, sterne.length > 12 ? 8 : 6]} spielt={spielt} onTipp={tippe} an={(id) => stand.farben[+id] > 0} marke={(id) => <svg className="marke" viewBox="-11 -11 22 22" aria-hidden="true"><Marke f={stand.farben[+id]} r={7} /></svg>} />}
    >
      <rect className="himmel" width={366} height={raum.hoehe} rx={16} />
      <Kasten raum={raum} von={[0, 0, 0]} bis={[feld, feld, feld]} gitter />
      <Achsen raum={raum} bis={feld} schritt={feld > 6 ? 2 : 1} dazu={0.55} />
      {koerper.map((l, w) => <g key={w} className={`kanten w${w}${gut ? "" : " krumm"}`}>{kanten(l).map((k, i) => <path key={i} pathLength={1} strokeDasharray={`${zieh} 1`} d={`M${raum.weg(k)}`} opacity={1 - 0.45 * (raum.fern(k[0]) + raum.fern(k[1])) / 2} />)}</g>)}
      {alle.map(({ p, i, fern }) => {
        const [x, y] = raum.P(p), f = stand.farben[i], r = 9.6 - 1.8 * fern;
        return (
          <g key={i} className={`stern${f ? " an" : ""}`} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`} opacity={gut && !f ? 1 - 0.7 * zieh : 1 - 0.32 * fern}>
            {!f && <path className="strahl" d={`M0 ${-r - 6}L2.6 -2.6L${r + 6} 0L2.6 2.6L0 ${r + 6}L-2.6 2.6L${-r - 6} 0L-2.6 -2.6Z`} />}
            <Marke f={f} r={r} />
            <text fontSize={r * 1.35}>{STERNNAMEN[i]}</text>
          </g>
        );
      })}
    </RaumBrett>
  );
}
