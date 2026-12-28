// Ansicht der Brettart „fairlos“: Person wählen, Ergebnisse antippen oder darüberwischen. Nach „Prüfen“ verbeult sich die Münze immer weiter (bzw. ein Rad
// rutscht auf jedem Feld fest), je Person zeigt ein Balken die Chance. Beim Fehlversuch bleibt die Lage mit dem größten Unterschied stehen.
import { useMemo, useRef, useState } from "react";
import { chancen, ergebnisName, type FairlosBrett, freie, losLagen, schlimmste } from "../../content/knobel/art-fairlos";
import { useAblauf } from "./lage";
import { masse, type BrettProps } from "./typen";
import { useZellen } from "./zellenzug";
import "./fairlos.css";

const B = 366, K = 40;
export const losMasse = (b: FairlosBrett) => { const rad = b.quelle === "raeder", kh = b.fest.length > 8 ? 50 : 60, links = rad ? 24 : 0, oben = rad ? 22 : 0; return { rad, kh, links, oben, kb: (B - links) / 4, karten: oben + (b.fest.length / 4) * kh, balken: 28 + b.namen.length * 23 }; };

export default function FairlosAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<FairlosBrett>) {
  const { namen, fest, quelle } = brett, { wem } = stand, t = useAblauf(), spielt = !!onStand, { rad, kh, links, oben, kb, karten, balken } = losMasse(brett), n = fest.length, da = spielt || !!imSpiel || t !== null;
  const [person, setPerson] = useState(1), malt = useRef(0);
  const lagen = useMemo(() => losLagen(brett), [brett]), arg = useMemo(() => schlimmste(brett, wem), [brett, wem]), lage = t === null ? null : t < 0.84 ? lagen[Math.min(lagen.length - 1, Math.floor((t / 0.84) * lagen.length))] : arg ?? lagen.at(-1)!, c = lage && chancen(brett, wem, lage), frei = freie(wem);
  const setze = (i: number, mit?: boolean) => { if (onStand && fest[i] === "." && wem[i] !== malt.current) onStand({ art: "fairlos", wem: wem.map((w, k) => (k === i ? malt.current : w)) }, mit); };
  const { svg, zeiger, feld } = useZellen({
    spalten: 4, zeilen: n / 4, spielt, erstes: fest.indexOf("."),
    wo: (x, y) => { const a = Math.floor((x - links) / kb), z = Math.floor((y - oben) / kh); return a < 0 || a > 3 || z < 0 || z >= n / 4 ? null : z * 4 + a; },
    beginn: (i) => { if (fest[i] !== ".") return false; malt.current = wem[i] === person ? 0 : person; setze(i); }, weiter: (i) => setze(i, true),
  });
  const wort = (i: number) => (wem[i] ? namen[wem[i] - 1] : "frei"), bb = 210, bx = 58;
  return (
    <div className="knb knb-fairlos" style={masse(B / K, (karten + (da ? balken : 0)) / K, da ? 60 : 0)}>
      <svg ref={svg} className="knb-svg" viewBox={`0 0 ${B} ${karten}`} style={{ height: `calc(var(--u) * ${karten / K})` }} role="group" aria-label={`${n} Ergebnisse, davon ${frei} frei`} {...zeiger}>
        {rad && <>{[1, 2, 3, 4].map((z) => <text key={z} className="rand" x={links + (z - 0.5) * kb} y={11} fontSize={17}>{z}</text>)}{[..."ABCD"].map((z, i) => <text key={z} className="rand" x={11} y={oben + (i + 0.5) * kh} fontSize={17}>{z}</text>)}</>}
        {wem.map((w, i) => {
          const name = ergebnisName(brett, i), zu = fest[i] !== ".", folge = [...name.replace(" ", "")], r = folge.length > 3 ? 9.5 : 11.5, schritt = r * 2 + 1.5, x0 = kb / 2 - ((folge.length - 1) * schritt) / 2, weg = !!lage?.nur && !lage.nur.includes(i);
          return (
            <g key={i} {...(zu ? { role: "img" } : feld(i))} className={"los" + (w ? ` p${w}` : "") + (zu ? " fest" : "") + (weg ? " weg" : "")} transform={`translate(${links + (i % 4) * kb} ${oben + Math.floor(i / 4) * kh})`} aria-label={`${name}: ${wort(i)}${zu ? ", fest" : ""}`}>
              <rect className="feld" x={2} y={2} width={kb - 4} height={kh - 4} rx={8} strokeWidth={1.6} />
              {rad ? <text className="name" x={kb / 2} y={kh * 0.31} fontSize={17}>{name}</text> : folge.map((z, j) => <g key={j} className={"muenze" + (quelle === "zwei" ? (j < brett.blau! ? " blau" : " rot") : "")} transform={`translate(${x0 + j * schritt} ${kh * 0.31})`}><circle r={r} strokeWidth={1.2} /><text fontSize={r * 1.45}>{z}</text></g>)}
              <text className={"wem" + (w ? "" : " frei")} x={kb / 2} y={kh * 0.74} fontSize={15}>{wort(i)}</text>
              {zu && <path className="schloss" strokeWidth={1.7} transform={`translate(${kb - 12} ${kh * 0.74 - 1})`} d="M-4 -1.2H4V5H-4ZM-2.6 -1.2V-3.4A2.6 2.6 0 0 1 2.6 -3.4V-1.2" />}
            </g>
          );
        })}
      </svg>
      {da && <>
        <div className={"leutewahl" + (spielt ? "" : " aus")}>{namen.map((q, p) => <button key={q} type="button" className={"knb-wahl" + (person === p + 1 ? " an" : "")} aria-pressed={person === p + 1} aria-label={`${q}, bisher ${wem.filter((w) => w === p + 1).length} Ergebnisse`} onClick={() => setPerson(p + 1)} data-keep-enter><i className={`p${p + 1}`} />{q} <b>{wem.filter((w) => w === p + 1).length}</b></button>)}{brett.frei > 0 && <span>frei <b>{frei}</b></span>}</div>
        <svg className="knb-svg" viewBox={`0 0 ${B} ${balken}`} style={{ height: `calc(var(--u) * ${balken / K})` }} role="img" aria-label={c ? `${lage!.text}: ${namen.map((q, p) => `${q} ${Math.round(c[p] * 100)} Prozent`).join(", ")}` : "Chancen, noch nicht geprüft"}>
          <text className="lagetext" x={B / 2} y={14} fontSize={lage && lage.text.length > 42 ? 14 : 15.5}>{lage ? lage.text : "Chancen nach dem Prüfen"}</text>
          {namen.map((q, p) => <g key={q} transform={`translate(0 ${28 + p * 23})`} className={`p${p + 1}`}><text className="wer" x={bx - 8} y={10} fontSize={15}>{q}</text><rect className="spur" x={bx} y={1.5} width={bb} height={17} rx={3} strokeWidth={1.2} />{c && c[p] > 0.004 && <rect className="chance" x={bx} y={1.5} width={bb * c[p]} height={17} rx={3} />}{c && <text className="prozent" x={bx + bb + 58} y={10} fontSize={16}>{Math.round(c[p] * 100)} %</text>}</g>)}
        </svg>
      </>}
    </div>
  );
}
