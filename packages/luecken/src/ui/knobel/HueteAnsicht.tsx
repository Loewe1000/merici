// Ansicht der Brettart „huete“: oben die möglichen Fälle, darunter je Person eine Zeile mit den Ansichten, die sie haben kann. Tippen auf eine Kachel
// wechselt nichts, Rot, Blau. Nach „Prüfen“ gehen die Fälle einzeln durch: Die Kacheln, die dann gelten, treten hervor, und je Fall geht ein Lämpchen an.
import { useState } from "react";
import { andere, ansichtText, fallGewonnen, gesamt, gewicht, type HueteBrett, kachelDa, kachelIm, rufIm } from "../../content/knobel/art-huete";
import { SvgTerm } from "./Gesetzt";
import { useAblauf } from "./lage";
import { masse, type BrettProps } from "./typen";
import { useZellen } from "./zellenzug";
import "./huete.css";

const B = 366, FH = 40, FB = 89, KB = 74, KH = 77, LINKS = 66, HAUT = ["#f3cfae", "#d9a273", "#e9b98f"], HAAR = ["#8a4a2b", "#3a2a22", "#c98a3c"], RUF = ["nichts", "Rot", "Blau"];
/** Hut mit Buchstaben; farbe null = unbekannt */
const Hut = ({ rot, x, y, s = 1 }: { rot: boolean | null; x: number; y: number; s?: number }) => (
  <g className={"hut" + (rot === null ? " offen" : rot ? " r" : " b")} transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-9.5 6L-8 -8Q-7.6 -10 -5.6 -10H5.6Q7.6 -10 8 -8L9.5 6Z" strokeWidth={1.2} /><rect x={-14} y={5} width={28} height={5} rx={2.5} strokeWidth={1.2} />
    <text y={-1.6} fontSize={13}>{rot === null ? "?" : rot ? "r" : "b"}</text>
  </g>
);
function Kopf({ p, rot, x, y, s = 1 }: { p: number; rot: boolean | null; x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {p !== 1 && <path d={p === 0 ? "M-11 0C-12 9 -13 13 -14 17H-7V2H7V17H14C13 13 12 9 11 0Z" : "M-11 0C-14 5 -12 10 -10 12L-7 8V0H7V8L10 12C12 10 14 5 11 0Z"} style={{ fill: HAAR[p] }} />}
      <circle className="gesicht" cy={5} r={10} style={{ fill: HAUT[p] }} strokeWidth={0.8} />{p === 1 && <path d="M-10.4 5V-2H10.4V5L8 1H-8Z" style={{ fill: HAAR[p] }} />}
      <circle className="auge" cx={-3.6} cy={6} r={1.2} /><circle className="auge" cx={3.6} cy={6} r={1.2} /><path className="mund" strokeWidth={1.1} d="M-3 10Q0 12.2 3 10" />
      <Hut rot={rot} x={0} y={-9} />
    </g>
  );
}

export default function HueteAnsicht({ brett, stand, onStand, imSpiel, stellen }: BrettProps<HueteBrett>) {
  const { faelle, namen } = brett, { rufe } = stand, t = useAblauf(), spielt = !!onStand, n = faelle.length, laeuft = t !== null && t < 1, geprueft = t === 1;
  const reihen = Math.ceil(n / 4), oben = 19 + reihen * (FH + 5) + 5, unten = imSpiel || spielt || t !== null ? 28 : 0, H = oben + 3 * (KH + 6) + unten, fest = new Map(brett.fest);
  const [wahl, setWahl] = useState<{ nr: number; zu: unknown } | null>(null), eigen = wahl && wahl.zu === stellen ? wahl.nr : null, gemeint = stellen?.[0] ? faelle.indexOf(stellen[0][0]) : null;
  const lauf = laeuft ? Math.min(n - 1, Math.floor((t / 0.97) * n)) : null, weit = laeuft ? (t / 0.97) * n : geprueft ? n + 1 : 0, zeigt = laeuft ? lauf : geprueft ? eigen ?? gemeint : null, fall = zeigt === null ? null : faelle[zeigt];
  const fx = (i: number) => 1 + (i % 4) * (FB + 2.5), fy = (i: number) => 18 + Math.floor(i / 4) * (FH + 5), kx = (k: number) => LINKS + (k % 4) * (KB + 1), ky = (k: number) => oben + (k >> 2) * (KH + 6);
  const { svg, zeiger, feld } = useZellen({
    spalten: 4, zeilen: 3 + reihen, spielt: spielt || geprueft,
    wo: (x, y) => { if (y < oben) { const i = Math.floor((x - 1) / (FB + 2.5)) + 4 * Math.floor((y - 18) / (FH + 5)); return geprueft && y > 18 && i < n ? 12 + i : null; } const a = Math.floor((x - LINKS) / (KB + 1)), c = Math.floor((y - oben) / (KH + 6)); return a < 0 || a > 3 || c > 2 ? null : c * 4 + a; },
    beginn: (i) => { if (i > 11) setWahl({ nr: i - 12, zu: stellen }); else if (onStand && kachelDa(brett, i) && !fest.has(i)) onStand({ art: "huete", rufe: rufe.map((r, k) => (k === i ? (r + 1) % 3 : r)) }); return false; },
  });
  const satz = fall === null ? (geprueft ? "Tippe einen Fall an." : "") : `${brett.rot ? `${gewicht(brett, fall)} von ${gesamt(brett)}: ` : ""}${[0, 1, 2].flatMap((p) => { const r = rufIm(rufe, fall, p); return r ? [`${namen[p]} ruft ${r > 0 ? "richtig" : "falsch"}`] : []; }).join(", ") || "Keiner ruft"}.`;
  return (
    <div className="knb knb-huete" style={masse(B / 40, H / 40)}>
      <svg ref={svg} className="knb-svg" viewBox={`0 0 ${B} ${H}`} role="group" aria-label={`Drei Leute mit Hüten, ${n} mögliche Fälle`} {...zeiger}>
        <text className="titel" x={2} y={8} fontSize={14}>{n === 8 ? "Alle acht Fälle" : `Nur diese ${["fünf", "sechs", "sieben"][n - 5] ?? n} Fälle kommen vor`}</text>
        {faelle.map((f, i) => {
          const fertig = weit >= i + 0.6, gut = fertig && fallGewonnen(rufe, f), r = brett.rot ? Math.max(5, 15 * Math.sqrt(gewicht(brett, f) / Math.max(...faelle.map((q) => gewicht(brett, q))))) : 9, lx = FB - 14.5;
          return (
            <g key={f} {...(geprueft ? feld(12 + i) : { role: "img" })} className={"fall" + (zeigt === i ? " jetzt" : "")} transform={`translate(${fx(i)} ${fy(i)})`} aria-label={`Fall ${i + 1}: ${namen.map((q, p) => `${q} ${(f >> p) & 1 ? "rot" : "blau"}`).join(", ")}${fertig ? (gut ? ", gewonnen" : ", verloren") : ""}`}>
              <rect className="feld" width={FB} height={FH} rx={8} strokeWidth={zeigt === i ? 3 : 1.4} />
              {[0, 1, 2].map((p) => <g key={p}><Hut rot={((f >> p) & 1) === 1} x={12.5 + p * 21} y={13} s={0.76} /><text className="anfang" x={12.5 + p * 21} y={30.5} fontSize={13}>{namen[p][0]}</text></g>)}
              <circle className={"lampe" + (fertig ? (gut ? " gut" : " aus") : "")} cx={lx} cy={FH / 2} r={fertig ? Math.min(13, r) : 9} strokeWidth={1.4} />
              {gut && <path className="haken" strokeWidth={2} d={`M${lx - 3.6} ${FH / 2 + 0.2}l2.6 2.8l4.8 -5.8`} />}
              {fertig && !gut && <path className="kreuzchen" strokeWidth={2} d={`M${lx - 3} ${FH / 2 - 3}l6 6m0 -6l-6 6`} />}
            </g>
          );
        })}
        {namen.map((q, p) => (
          <g key={q} transform={`translate(30 ${ky(4 * p) + 27})`} role="img" aria-label={`${q}${brett.rot ? `, Rot mit ${brett.rot[p].join(" durch ")}` : ""}`}>
            <Kopf p={p} rot={fall === null ? null : ((fall >> p) & 1) === 1} x={brett.rot ? -16 : 0} y={brett.rot ? 10 : 0} s={brett.rot ? 0.95 : 1.15} /><text className="name" x={brett.rot ? 17 : 0} y={brett.rot ? -7 : 36} fontSize={15}>{q}</text>
            {brett.rot && <><text className="mit" x={9} y={20} fontSize={14}>rot</text><SvgTerm text={brett.rot[p].join("/")} x={26} y={20} g={14} /></>}
          </g>
        ))}
        {Array.from({ length: 12 }, (_, k) => {
          const p = k >> 2, da = kachelDa(brett, k), zu = fest.has(k), gilt = fall !== null && kachelIm(fall, p) === k, r = rufe[k], stimmt = gilt ? rufIm(rufe, fall, p) : 0;
          if (!da) return null;
          return (
            <g key={k} {...(zu || !spielt ? { role: "img" } : feld(k))} className={"kachel" + (zu ? " fest" : "") + (gilt ? " gilt" : "") + (stimmt < 0 ? " falsch" : "")} transform={`translate(${kx(k)} ${ky(k)})`} aria-label={`${namen[p]} sieht ${ansichtText(brett, k)} und ruft ${RUF[r]}${zu ? ", fest" : ""}`}>
              <rect className="feld" x={1} y={1} width={KB - 2} height={KH - 2} rx={10} strokeWidth={gilt ? 3 : 1.5} />
              {andere(p).map((q, i) => <g key={q}><Kopf p={q} rot={((k >> i) & 1) === 1} x={20 + i * 34} y={21} s={0.9} /><text className="anfang" x={20 + i * 34} y={44} fontSize={13}>{namen[q][0]}</text></g>)}
              {r === 0 ? <text className="nichts" x={KB / 2} y={62.5} fontSize={15}>nichts</text> : r === 1 ? <g className="ruf r"><rect x={13} y={51} width={KB - 26} height={22} rx={11} /><text x={KB / 2} y={62.5} fontSize={16}>Rot</text></g> : <g className="ruf b"><rect x={13} y={51} width={KB - 26} height={22} rx={3} /><text x={KB / 2} y={62.5} fontSize={16}>Blau</text></g>}
              {zu && <path className="schloss" strokeWidth={1.8} transform={`translate(${KB - 9} ${KH - 12})`} d="M-4 -1.2H4V5.4H-4ZM-2.6 -1.2V-3.6A2.6 2.6 0 0 1 2.6 -3.6V-1.2" />}
              {stimmt !== 0 && <g className="urteil" transform={`translate(${KB - 9} 9)`}><circle r={8.5} strokeWidth={1.4} /><path strokeWidth={2.2} d={stimmt > 0 ? "M-3.8 .2L-1.2 3L3.8 -3" : "M-3 -3L3 3M3 -3L-3 3"} /></g>}
            </g>
          );
        })}
        {unten > 0 && satz && <text className="satz" x={B / 2} y={H - 12} fontSize={15}>{satz}</text>}
      </svg>
    </div>
  );
}
