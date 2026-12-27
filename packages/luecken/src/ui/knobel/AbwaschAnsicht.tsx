// Ansicht der Brettart „abwasch“: Beutel, darunter eine Zeile mit den Zügen. Antippen gibt den Zug dem nächsten Kind. Nach „Prüfen“ werden erst zwei
// Fälle einzeln gezogen, dann leuchten alle Lagen der roten Kugeln in der Farbe dessen, der abwäscht. Ein Lämpchen antippen zeigt seinen Fall.
import { useMemo, useState } from "react";
import { kuerzel, lagen, type AbwaschBrett } from "../../content/knobel/art-abwasch";
import { fallLauf, Lampenfeld } from "./Lampenfeld";
import { useAblauf } from "./lage";
import { masse, type BrettProps } from "./typen";
import { useZellen } from "./zellenzug";
import "./abwasch.css";

const B = 366, K = 61, BEUTEL = 82, REIHE = 94;
/** Felder je Zeile: bis 8 in einer, sonst zwei Zeilen */
const jeZeile = (n: number) => (n > 8 ? Math.ceil(n / 2) : n);
export const abwaschMasse = (zuege: number, faelle: number) => {
  const je = faelle <= 15 ? 8 : faelle <= 21 ? 11 : faelle <= 28 ? 14 : faelle <= 36 ? 12 : faelle <= 45 ? 15 : faelle <= 56 ? 14 : faelle === 84 ? 14 : 15, reihen = Math.ceil(faelle / je), zeilen = zuege > 8 ? 2 : 1;
  return { je, lampen: 8 + reihen * (reihen > 4 ? 21 : reihen > 3 ? 25 : 30), felder: zeilen * REIHE, zeilen };
};
const Kugel = ({ rot, r = 11 }: { rot: boolean; r?: number }) => <g className={"kugel" + (rot ? " rot" : "")}><circle r={r} strokeWidth={1.6} />{rot && <path d={`M${-r * 0.4} ${-r * 0.4}L${r * 0.4} ${r * 0.4}M${r * 0.4} ${-r * 0.4}L${-r * 0.4} ${r * 0.4}`} strokeWidth={r * 0.2} />}</g>;

export default function AbwaschAnsicht({ brett, stand, onStand }: BrettProps<AbwaschBrett>) {
  const t = useAblauf(), spielt = !!onStand, { zuege } = stand, n = zuege.length, je = jeZeile(n), breit = Math.min(60, B / je), links = (B - breit * je) / 2, buchstabe = kuerzel(brett.namen), stelle = zuege.join("");
  const alle = useMemo(() => lagen(brett), [brett]), mass = abwaschMasse(n, alle.length), voll = zuege.every(Boolean);
  // Lämpchen nach Kindern geordnet, darin nach der ersten roten
  const sortiert = useMemo(() => [...alle].sort((a, b) => (zuege[a[0]] ?? 0) - (zuege[b[0]] ?? 0) || a[0] - b[0] || a[1] - b[1]), [alle, zuege]);
  const [wahl, setWahl] = useState<{ nr: number; zu: string } | null>(null), lesbar = t !== null && t >= 1 && voll, lauf = fallLauf(voll ? t : null, alle.length, 2), einzeln = lauf.fall !== null;
  // die zwei gezeigten Fälle: rot früh und rot später
  const vorne = useMemo(() => [Math.floor(alle.length * 0.45), Math.floor(alle.length * 0.8)].map((k) => sortiert.indexOf(alle[k])), [alle, sortiert]);
  const nr = lesbar ? (wahl?.zu === stelle ? wahl.nr : null) : einzeln ? vorne[lauf.fall!] : null, fall = nr === null ? null : sortiert[nr], gezogen = fall === null ? -1 : einzeln ? Math.floor((lauf.weit / 0.65) * (fall[0] + 1)) - 1 : n - 1;
  const wo = (x: number, y: number) => { const z = Math.floor(y / REIHE), s = Math.floor((x - links) / breit), i = z * je + s; return s < 0 || s >= je || i >= n || i < 0 ? null : i; };
  const { svg, zeiger, feld } = useZellen({ spalten: je, zeilen: mass.zeilen, spielt, wo, erstes: brett.fest[0] === 0 ? 1 : 0, beginn: (i) => { if (i !== brett.fest[0]) onStand?.({ art: "abwasch", zuege: zuege.map((k, j) => (j === i ? (k % brett.namen.length) + 1 : k)) }); return false; } });
  const kugeln = brett.rot + brett.weiss, lage = Array.from({ length: kugeln }, (_, i) => { const reihe = i < 4 ? 0 : i < 9 ? 1 : 2, in0 = reihe === 0 ? i : reihe === 1 ? i - 4 : i - 9, zahl = reihe === 0 ? Math.min(4, kugeln) : reihe === 1 ? Math.min(5, kugeln - 4) : kugeln - 9; return [58 + (in0 - (zahl - 1) / 2) * 17, 66 - reihe * 15]; });
  const rotImBeutel = brett.rot === 2 ? [1, 6] : [1, 5, 7], satz = !lesbar ? zuege.filter(Boolean).length > 1 ? `${alle.length} mögliche Lagen für die roten Kugeln.` : "Tippe auf einen Zug: Wer greift dann?" : fall === null ? "Tippe ein Lämpchen an, es zeigt seinen Fall." : `Die erste rote kommt im ${fall[0] + 1}. Zug. ${brett.namen[zuege[fall[0]] - 1]} wäscht ab.`;
  return (
    <div className="knb knb-abwasch" style={masse(B / K, (BEUTEL + mass.felder + mass.lampen) / K, 30)}>
      <svg className="knb-svg" viewBox={`0 0 ${B} ${BEUTEL}`} style={{ height: `calc(var(--u) * ${BEUTEL / K})` }} role="img" aria-label={`Beutel mit ${brett.rot} roten und ${brett.weiss} weißen Kugeln`}>
        <path className="beutel" strokeWidth={2.2} d="M34 13Q58 21 82 13Q79 22 86 30Q112 50 101 70Q97 78 88 78H28Q19 78 15 70Q4 50 30 30Q37 22 34 13Z" /><path className="band" strokeWidth={4} d="M33 25Q58 33 83 25" />
        {lage.map(([x, y], i) => <g key={i} transform={`translate(${x} ${y})`}><Kugel rot={rotImBeutel.includes(i)} r={7.6} /></g>)}
        <g className="zahl" transform="translate(128 28)"><Kugel rot r={9} /><text x={16}>{brett.rot}</text></g><g className="zahl" transform="translate(128 56)"><Kugel rot={false} r={9} /><text x={16}>{brett.weiss}</text></g>
        {brett.namen.map((name, k) => <g key={name} className="kind" transform={`translate(200 ${brett.namen.length === 2 ? 26 + k * 32 : 15 + k * 26})`}><rect className={`k${k + 1}`} x={-12} y={-11} width={24} height={22} rx={6} strokeWidth={1.6} /><text className="im" fontSize={15}>{buchstabe[k]}</text><text className="name" x={20} fontSize={16}>{name}{brett.gleichOft ? `: ${zuege.filter((z) => z === k + 1).length} Züge`.replace(/^(: 1) Züge/, "$1 Zug") : ""}</text></g>)}
      </svg>
      <svg ref={svg} className="knb-svg zuege" viewBox={`0 0 ${B} ${mass.felder}`} style={{ height: `calc(var(--u) * ${mass.felder / K})` }} role="group" aria-label="Züge der Reihe nach" {...zeiger}>
        {zuege.map((k, i) => {
          const x = links + ((i % je) + 0.5) * breit, y = Math.floor(i / je) * REIHE, fest = i === brett.fest[0], da = fall !== null && i <= gezogen, rot = !!fall?.includes(i), erste = fall?.[0] === i && da;
          return (
            <g key={i} {...(fest ? { role: "img" } : feld(i))} className={"zug" + (erste ? " trifft" : "") + (fall && i > fall[0] ? " danach" : "")} transform={`translate(${x} ${y})`} aria-label={`Zug ${i + 1}, ${k ? brett.namen[k - 1] : "offen"}${fest ? ", fest" : ""}${da ? (rot ? ", rote Kugel" : ", weiße Kugel") : ""}`}>
              <rect className="fang" x={-breit / 2} y={0} width={breit} height={REIHE} />
              <g transform="translate(0 15)">{da ? <Kugel rot={rot} /> : <circle className="mulde" r={9} strokeWidth={1.6} strokeDasharray="3.5 3.5" />}</g>
              <rect className={"feld" + (k ? ` k${k}` : "")} x={-breit / 2 + 2.5} y={31} width={breit - 5} height={42} rx={9} strokeWidth={erste ? 4 : 2} />
              {k > 0 && <text className="im" y={52} fontSize={21}>{buchstabe[k - 1]}</text>}
              {fest && <g className="schloss" transform={`translate(${breit / 2 - 9} 69)`}><circle r={8.5} strokeWidth={1.2} /><path d="M-2.6 -.8V-2.6a2.6 2.6 0 0 1 5.2 0V-.8" strokeWidth={1.5} /><rect x={-4} y={-1} width={8} height={5.6} rx={1.2} /></g>}
              <text className="nr" y={83} fontSize={13.5}>{i + 1}.</text>
            </g>
          );
        })}
      </svg>
      <Lampenfeld
        lampen={sortiert.map((f) => { const k = voll ? zuege[f[0]] : 0; return { art: `k${k}`, zeichen: buchstabe[k - 1], name: `Erste rote im ${f[0] + 1}. Zug, ${brett.namen[k - 1] ?? ""}` }; })}
        je={mass.je} breite={B} hoehe={mass.lampen} einheit={`var(--u) / ${K}`} lauf={lesbar ? alle.length : einzeln ? 0 : lauf.lauf} lesbar={lesbar} gewaehlt={lesbar || (einzeln && lauf.weit > 0.65) ? nr : null} onWahl={(w) => setWahl({ nr: w, zu: stelle })} name={`${alle.length} Fälle als Lämpchen`}
      />
      <p className="knb-lampensatz" aria-live="polite">{satz}</p>
    </div>
  );
}
