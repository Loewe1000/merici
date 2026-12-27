// Form „beutel“ des Zahlenbretts: links und rechts je ein Beutel von Ida und Tom mit roten und weißen Kugeln. Die Chance je Beutel steht sofort da. Nach
// „Prüfen“ rollen die Kugeln in zwei Schüsseln, erst dann stehen dort die Chancen zusammen.
import { Lock } from "lucide-react";
import type { ZahlenBrett } from "../../content/knobel";
import { beutelNamen, beutelOffen, beutelVon, chance, kannKugeln, kugelRest, type Kugeln, vergleicheChance, zusammen } from "../../content/knobel/form-beutel";
import { SvgTerm, Term } from "./Gesetzt";
import { teil, useAblauf, useLage } from "./lage";
import type { BrettProps } from "./typen";
import { type Feldwahl, Stufen, useFeldwahl, Zeichnung } from "./ZahlenPult";
import "./beutel.css";

/** rote Kugel mit Punkt, weiße mit Ring: auch ohne Farbe zu unterscheiden */
const Kugel = ({ x, y, r, rot }: { x: number; y: number; r: number; rot: boolean }) => <g className={rot ? "rot" : "weiss"} transform={`translate(${x} ${y})`}><circle r={r} />{rot ? <circle className="punkt" r={r * 0.32} /> : <circle className="ring" r={r * 0.5} />}</g>;
const farben = ([r, w]: Kugeln): boolean[] => [...Array.from({ length: r }, () => true), ...Array.from({ length: w }, () => false)];

/** Beutel im Kasten 100 × 104, höchstens 16 Kugeln, unten die ersten */
function Beutel({ k }: { k: Kugeln }) {
  const alle = farben(k), je = alle.length > 9 ? 4 : 3, r = alle.length > 9 ? 8.6 : 10.5;
  return (
    <svg className="knb-beutel" viewBox="0 0 100 104" aria-hidden="true">
      <path className="stoff" d="M30 20C8 34 3 62 8 82C11 97 22 101 50 101C78 101 89 97 92 82C97 62 92 34 70 20Z" /><path className="rand" d="M27 8C36 14 64 14 73 8L69 21C60 25 40 25 31 21Z" /><path className="band" d="M30 21C40 25 60 25 70 21" />
      {alle.map((rot, i) => { const reihe = Math.floor(i / je), hier = Math.min(je, alle.length - reihe * je); return <Kugel key={i} rot={rot} r={r} x={50 + ((i % je) - (hier - 1) / 2) * r * 2.08} y={99 - r - reihe * r * 1.95} />; })}
    </svg>
  );
}

function Schuessel({ k, t, wer, b, h, vorn }: { k: Kugeln; t: number | null; wer: string; b: number; h: number; vorn: boolean }) {
  const alle = farben(k), w = Math.min(b * 0.6, h * 1.7), x = w / 2 + 4, unten = h - 5, je = Math.max(5, Math.ceil(alle.length / 3)), r = Math.min((w * 0.74) / je / 2, h * 0.13), rechts = x + w / 2 + (b - x - w / 2) / 2, da = t === null ? 0 : teil(t, 0.86, 1);
  return (
    <g className={vorn && da > 0.5 ? "vorn" : ""}>
      <path className="schuessel" d={`M${x - w / 2} ${unten - h * 0.52}H${x + w / 2}C${x + w * 0.47} ${unten - h * 0.06} ${x + w * 0.27} ${unten} ${x} ${unten}C${x - w * 0.27} ${unten} ${x - w * 0.47} ${unten - h * 0.06} ${x - w / 2} ${unten - h * 0.52}Z`} />
      {t !== null && alle.map((rot, i) => {
        const p = teil(t, (0.55 * i) / alle.length, 0.28 + (0.55 * i) / alle.length), reihe = Math.floor(i / je), hier = Math.min(je, alle.length - reihe * je), zx = x + ((i % je) - (hier - 1) / 2) * r * 2.05, zy = unten - 4 - r - reihe * r * 1.9;
        return p > 0 && <Kugel key={i} rot={rot} r={r} x={zx + (1 - p) * (i % 2 ? 26 : -26)} y={zy - (1 - p) ** 1.5 * (h + 10)} />;
      })}
      <path className="schuessel vorne" d={`M${x - w / 2} ${unten - h * 0.52}H${x + w / 2}`} />
      <text className="wer" x={rechts} y={h * 0.2 + 5} fontSize={Math.min(22, Math.max(15, h * 0.18))} textAnchor="middle">{wer}</text>
      {t === null ? <text className="offen" x={rechts} y={h * 0.62 + 8} fontSize={24} textAnchor="middle">?</text> : <g opacity={da}><SvgTerm text={chance(k) ?? "0"} x={rechts} y={h * 0.62} g={Math.min(28, Math.max(17, h * 0.2))} /></g>}
    </g>
  );
}

export default function BeutelAnsicht({ brett, stand, onStand, imSpiel, stellen }: BrettProps<ZahlenBrett>) {
  const namen = brett.beutel!.namen, titel = beutelNamen(namen);
  const t = useAblauf(), lage = useLage(), alle = beutelVon(stand), rest = kugelRest(brett, stand), zeigt = !!onStand || !!imSpiel, aus = !onStand;
  const grund = useFeldwahl(brett, stand, onStand), kann = (um: 1 | -1, i = grund.aktiv) => !!onStand && kannKugeln(brett, stand, i, Number(stand.texte[i]) + um), wahl: Feldwahl = { ...grund, kann };
  const geprueft = t === null ? lage.geprueft : stand, alt = t === null && lage.alt, schuesseln = geprueft ? zusammen(beutelVon(geprueft)) : null, weit = !schuesseln ? null : t ?? 1, d = schuesseln ? vergleicheChance(schuesseln[0], schuesseln[1]) : 0;
  const markiert = (i: number) => !!stellen?.some(([s]) => s === i);
  const zelle = (i: number) => {
    const k = alle[i], offen = beutelOffen(brett, i), wer = namen[i < 2 ? 0 : 1], c = chance(k);
    return (
      <div key={i} className={"knb-beutelfeld" + (offen ? "" : " fest") + (markiert(i) ? " markiert" : "")} role="group" aria-label={`${titel[i]}: ${k[0]} rot, ${k[1]} weiß${offen ? "" : ", fest"}`}>
        <span className="wer">{wer}</span>
        <Beutel k={k} />
        <span className="chance">{c ? <Term text={c} /> : <i>leer</i>}</span>
        <div className="zahlen">{([0, 1] as const).map((f) => {
          const farbe = <svg viewBox="-11 -11 22 22" className="farbe" aria-hidden="true"><Kugel x={0} y={0} r={9.5} rot={!f} /></svg>;
          return offen ? <Stufen key={f} name={`${titel[i]}, ${f ? "weiß" : "rot"}`} wahl={wahl} feld={2 * i + f} zeigt={zeigt} aus={aus}><span className="wert">{farbe}<b>{k[f]}</b></span></Stufen> : <span key={f} className="wert">{farbe}<b>{k[f]}</b></span>;
        })}</div>
        {!offen && <Lock aria-hidden="true" />}
      </div>
    );
  };
  return (
    <div className="knb knb-mitpult knb-beutelbrett">
      <div className="knb-beutelgitter"><span className="seite">links</span><span className="seite">rechts</span>{[0, 1, 2, 3].map(zelle)}</div>
      {rest && <p className="knb-uebrig" aria-live="off">{rest[0] + rest[1] ? <>Übrig: <b>{rest[0]}</b> rote, <b>{rest[1]}</b> weiße</> : "Alle Kugeln sind verteilt."}</p>}
      <div className={"knb-schuesseln" + (alt ? " alt" : "")}>
        <span>zusammen</span>
        {namen.map((wer, i) => <Zeichnung key={wer} lesen={96} start={{ b: 176, h: 92 }} klasse={markiert(4 + i) ? "markiert" : ""} name={!schuesseln ? `Schüssel von ${wer}, noch leer` : `Schüssel von ${wer}: Chance auf Rot ${chance(schuesseln[i])}`}>{({ b, h }) => <Schuessel wer={wer} k={schuesseln?.[i] ?? [0, 0]} t={weit} b={b} h={h} vorn={i ? d < 0 : d > 0} />}</Zeichnung>)}
      </div>
    </div>
  );
}
