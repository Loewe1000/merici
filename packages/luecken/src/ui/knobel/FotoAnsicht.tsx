// Ansicht der Brettart „foto“: unten die Karte mit den Türmen, darüber das gesuchte Foto und das eigene. Antippen oder Ziehen stellt die Kamera.
// „Prüfen“ löst aus: Es blitzt, und das eigene Foto entwickelt sich. Es bleibt blass liegen, bis das nächste gemacht ist.
import { useRef, useState } from "react";
import { gleicherPunkt, type Punkt } from "../../content/knobel";
import { alleTuerme, nimmAuf, turmName, type FotoBrett, type FotoStand } from "../../content/knobel/art-foto";
import { Ebene } from "./Ebene";
import { FUSS, MitFuss } from "./EbenenTeile";
import { Schrift } from "./FaerbenTeile";
import { teil, useAblauf, useLage } from "./lage";
import { Achsen } from "./SetzenBilder";
import type { BrettProps } from "./typen";
import "./foto.css";

const RAND = 0.74, FB = 5.64, FH = 2.72, FUG = 0.12;
/** Turm im Foto, Fuß bei (x | y), Höhe h in Kästchen */
function FotoTurm({ x, y, h, name, neu }: { x: number; y: number; h: number; name: string | null; neu: boolean }) {
  const b = 0.33, z = 0.17, d = b * 0.4;
  return (
    <g className={"fototurm" + (neu ? " neu" : "")}>
      <path d={`M${x - b} ${y}V${y - h + z}h${-0.05}V${y - h}h${d}v${z * 0.6}h${(2 * b + 0.1 - 3 * d) / 2}v${-z * 0.6}h${d}v${z * 0.6}h${(2 * b + 0.1 - 3 * d) / 2}v${-z * 0.6}h${d}V${y - h + z}h${-0.05}V${y}Z`} />
      {name && h > 0.55 && <Schrift x={x} y={y - h / 2 + 0.05} g={0.42}>{name}</Schrift>}{name && h <= 0.55 && <Schrift className="drueber" x={x} y={y - h - 0.2} g={0.38}>{name}</Schrift>}
    </g>
  );
}
interface Bildturm { turm: number; hoch: number }
/** Abzug mit weißem Rand; hoch in Strichen, striche = so viele Hilfslinien */
function Abzug({ x, y, titel, tuerme, striche, linien, namen, fehlt, leer, blass, sicht = 1 }: { x: number; y: number; titel: string; tuerme: readonly Bildturm[] | null; striche: number; linien: boolean; namen: boolean; fehlt: number; leer?: string; blass?: boolean; sicht?: number }) {
  const innen = { x: x + 0.1, y: y + 0.1, b: FB - 0.2, h: FH - 0.62 }, boden = innen.y + innen.h - 0.24, je = 1.56 / striche;
  return (
    <g className="abzug">
      <rect className="papier" x={x} y={y} width={FB} height={FH} rx={0.08} />
      <rect className={"himmel" + (tuerme ? "" : " leer")} x={innen.x} y={innen.y} width={innen.b} height={innen.h} />
      {tuerme && (
        <g opacity={sicht * (blass ? 0.45 : 1)}>
          {linien && Array.from({ length: striche }, (_, k) => <line key={k} className="strich" x1={innen.x} x2={innen.x + innen.b} y1={boden - (k + 1) * je} y2={boden - (k + 1) * je} />)}
          <rect className="rasen" x={innen.x} y={boden} width={innen.b} height={0.24} />
          {tuerme.map(({ turm, hoch }, i) => <FotoTurm key={turm} x={innen.x + (innen.b * (i + 0.5)) / tuerme.length} y={boden + 0.04} h={Math.max(0.12, hoch * je)} name={namen ? turmName(turm) : null} neu={turm === fehlt} />)}
        </g>
      )}
      {!tuerme && leer && <Schrift className="leertext" x={x + FB / 2} y={innen.y + innen.h / 2} g={0.4}>{leer}</Schrift>}
      <Schrift className="titel" x={x + FB / 2} y={y + FH - 0.26} g={0.38}>{titel}</Schrift>
    </g>
  );
}
/** Kamera auf dem Stativ, etwa 26 × 28, in Bildpunkten */
const Kamera = () => <g className="kamera"><path className="stativ" d="M0 3L-8 14M0 3V15M0 3L8 14" /><rect className="koerper" x={-13} y={-10} width={26} height={16} rx={3} /><rect className="koerper" x={-5} y={-14} width={10} height={6} rx={1.5} /><circle className="linse" cy={-2} r={5.4} /><circle className="glas" cy={-2} r={2.6} /></g>;
const KartenTurm = ({ name, neu }: { name: string; neu?: boolean }) => <g className={"kartenturm" + (neu ? " neu" : "")}><path d="M-9 11V-7H-11V-13H-6V-10H-2.5V-13H2.5V-10H6V-13H11V-7H9V11Z" /><text y={2} fontSize={14}>{name}</text></g>;

export default function FotoAnsicht({ brett, stand, onStand }: BrettProps<FotoBrett>) {
  const { xMax, yMax, tuerme, bild, fehlt, namen } = brett, spielt = !!onStand, t = useAblauf(), { geprueft } = useLage(), [aktiv, setAktiv] = useState<"kamera" | "turm">("kamera"), zug = useRef<"kamera" | "turm" | null>(null);
  const nr = fehlt ? tuerme.length : -1, striche = Math.max(...bild.map((b) => b.striche)), linien = striche > 1, unten = yMax + RAND, name = turmName(tuerme.length);
  const setze = (was: "kamera" | "turm", p: Punkt, mit = false) => { if (!gleicherPunkt(stand[was], p)) onStand?.({ ...stand, [was]: [p[0], p[1]] }, mit); };
  const beiObjekt = (p: Punkt) => (fehlt && gleicherPunkt(p, stand.kamera) ? "kamera" : fehlt && gleicherPunkt(p, stand.turm) ? "turm" : null);
  const tippe = (p: Punkt) => {
    const da = beiObjekt(p);
    if (da) { setAktiv(da); return; }
    setze(aktiv, p);
    // nach dem ersten Setzen der Kamera ist der Turm dran
    if (fehlt && aktiv === "kamera" && !stand.kamera && !stand.turm) setAktiv("turm");
  };
  const ziehe = (von: Punkt, nach: Punkt, fertig: boolean) => {
    const neu = zug.current === null, was = zug.current ?? beiObjekt(von) ?? aktiv, anderer = was === "kamera" ? stand.turm : stand.kamera;
    zug.current = fertig ? null : was;
    if (was !== aktiv) setAktiv(was);
    if (!gleicherPunkt(nach, anderer)) setze(was, nach, !neu);
  };
  // eigenes Foto: der geprüfte Versuch
  const vom = (t !== null ? stand : geprueft?.art === "foto" ? geprueft : null) as FotoStand | null, a = vom?.kamera ? nimmAuf(vom.kamera, alleTuerme(brett, vom)) : undefined, gut = a && !Array.isArray(a) ? a : null;
  const hoechste = gut ? Math.max(...gut.gross) : 1, mein = gut && gut.reihe.map((n): Bildturm => ({ turm: n, hoch: (gut.gross[n] / hoechste) * striche }));
  const blitz = t === null || t === 0 || t >= 1 ? 0 : 1 - teil(t, 0.08, 0.4), entwickelt = t === null ? 1 : teil(t, 0.3, 0.9), k = stand.kamera;
  const strahlen = k && t !== null && gut ? [gut.reihe[0], gut.reihe.at(-1)!].map((n) => { const p = alleTuerme(brett, stand)[n].bei, w = Math.hypot(p[0] - k[0], p[1] - k[1]); return [k[0] + ((p[0] - k[0]) / w) * 14, k[1] + ((p[1] - k[1]) / w) * 14]; }) : null;
  const alleT = [...tuerme.map((q, i) => ({ ...q, i })), ...(fehlt && stand.turm ? [{ bei: stand.turm, hoehe: fehlt, i: nr }] : [])];
  return (
    <MitFuss
      klasse="knb-foto" spielt={spielt}
      mehr={fehlt ? (["kamera", "turm"] as const).map((was) => (
        <button key={was} type="button" className={"knb-wahl" + (aktiv === was ? " an" : "")} aria-pressed={aktiv === was} onClick={() => setAktiv(was)} data-keep-enter><svg viewBox="-17 -18 34 36" aria-hidden="true">{was === "kamera" ? <Kamera /> : <KartenTurm name={name} neu />}</svg>{was === "kamera" ? "Kamera" : `Turm ${name}, ${fehlt * 10} m`}</button>
      )) : <p className="knb-noch">{k ? "Tippe eine andere Stelle an, dann wandert die Kamera." : "Tippe an, wo die Kamera stand."}</p>}
      feld={
        <Ebene
          flaeche={{ xMin: 0, xMax, yMin: 0, yMax: yMax + FH + FUG, rand: RAND }} spielt={spielt} fuss={FUSS}
          erlaubt={{ gitter: 1, ausser: (p) => p[1] > yMax || tuerme.some((q) => gleicherPunkt(q.bei, p)) }}
          name={`Karte. ${tuerme.map((q, i) => `Turm ${turmName(i)} mit ${q.hoehe * 10} Metern bei ${q.bei.join(" | ")}`).join(", ")}. Kamera: ${k?.join(" | ") ?? "noch nicht gesetzt"}.${fehlt ? ` Turm ${name}: ${stand.turm?.join(" | ") ?? "noch nicht gesetzt"}.` : ""}${gut ? ` Dein Foto von links nach rechts: ${gut.reihe.map((n) => `Turm ${turmName(n)}`).join(", ")}.` : ""}`}
          onTipp={tippe} onAufziehen={ziehe}
        >
          {({ px }) => {
            const s = Math.max(1, px / 38) / px, oben = -(yMax + RAND + FUG + FH);
            return (
              <>
                <rect className="land" x={-RAND + 0.02} y={-unten + 0.02} width={xMax + 2 * RAND - 0.04} height={yMax + 2 * RAND - 0.04} rx={0.14} strokeWidth={1.5 / px} />
                <g className="punkte" aria-hidden="true">{Array.from({ length: (xMax + 1) * (yMax + 1) }, (_, i) => <circle key={i} cx={i % (xMax + 1)} cy={-Math.floor(i / (xMax + 1))} r={2.1 * s} />)}</g>
                <Achsen xMax={xMax} yMax={yMax} px={px} />
                {strahlen && k && <polygon className="blick" points={`${k[0]},${-k[1]} ${strahlen.map((p) => `${p[0]},${-p[1]}`).join(" ")}`} style={{ fillOpacity: 0.16 + 0.6 * blitz }} />}
                {alleT.map(({ bei, hoehe, i }) => <g key={i} transform={`translate(${bei[0]} ${-bei[1]}) scale(${s})`}><KartenTurm name={turmName(i)} neu={i === nr} /><text className="meter" y={bei[1] ? 20 : -21} fontSize={11.5} strokeWidth={3.5}>{hoehe * 10} m</text></g>)}
                {k && <g transform={`translate(${k[0]} ${-k[1]}) scale(${s})`}><circle className="platz" r={17.5} strokeWidth={2} />{blitz > 0 && <circle className="blitz" r={17 + 34 * (1 - blitz)} style={{ opacity: blitz }} />}<Kamera /></g>}
                <g onPointerDown={(e) => e.stopPropagation()}>
                  <Abzug x={-RAND} y={oben} titel="Gesucht" tuerme={bild.map((b): Bildturm => ({ turm: b.turm, hoch: b.striche }))} striche={striche} linien={linien} namen={namen} fehlt={nr} />
                  <Abzug x={xMax + RAND - FB} y={oben} titel={t === null && geprueft ? "Dein letztes Foto" : "Dein Foto"} tuerme={mein} striche={striche} linien={linien} namen fehlt={nr} leer={a === undefined ? "" : "Kein Foto möglich"} blass={t === null} sicht={entwickelt} />
                </g>
              </>
            );
          }}
        </Ebene>
      }
    />
  );
}
