// Form „schloss“ des Zahlenbretts: Zahlenschloss mit Ziffernwalzen, darunter je Hebel ein großer Knopf. Ein Zug dreht die Walzen sofort. Nach „Prüfen“
// ruckt der Bügel und springt nur auf, wenn überall die 0 steht.
import { useId } from "react";
import type { ZahlenBrett } from "../../content/knobel";
import { HEBEL, ringStand, zuegeVon } from "../../content/knobel/form-schloss";
import { useGleiten } from "./gleiten";
import { teil, useAblauf } from "./lage";
import type { BrettProps } from "./typen";
import { useTastatur, Zeichnung } from "./ZahlenPult";
import "./schloss.css";

const ziffer = (k: number) => ((k % 10) + 10) % 10;

export default function SchlossAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<ZahlenBrett>) {
  const t = useAblauf(), s = brett.schloss!, zuege = zuegeVon(stand), ringe = ringStand(s, zuege), id = useId();
  const walzen = useGleiten(ringe, 0.34), auf = t !== null && ringe.every((r) => r % 10 === 0), summe = zuege.reduce((a, b) => a + b, 0), zeigt = !!onStand || !!imSpiel;
  const ziehen = (i: number) => { const bis = brett.felder[i].bis ?? 99; if (onStand && zuege[i] < bis) onStand({ art: "zahlen", texte: stand.texte.map((x, k) => (k === i ? String(zuege[i] + 1) : x)) }); };
  useTastatur(!!onStand, (e) => { const i = HEBEL.findIndex((h) => h === e.key.toUpperCase()); if (i < 0 || i >= zuege.length) return false; ziehen(i); return true; });
  // Bügel: ruckt zweimal, dann springt er auf (oder bleibt zu)
  const ruck = t === null || t >= 1 ? 0 : Math.sin(teil(t, 0.05, 0.55) * Math.PI * 4) * 4, hoch = auf ? teil(t!, 0.55, 0.9) : 0;
  return (
    <div className="knb knb-mitpult knb-schlossbrett">
      <Zeichnung lesen={190} start={{ b: 366, h: 210 }} name={`Zahlenschloss, die Ringe zeigen ${ringe.map((r) => r % 10).join(", ")}.${auf ? " Es ist offen." : ""}`}>
        {({ b, h }) => {
          const n = ringe.length, k = Math.min(h / 238, b / (n * 92 + 70), b > 900 ? 2.5 : 1.75), w = n * 92 + 34, koerper = 128, x0 = b / 2, y0 = h / 2 + 41 * k;
          return (
            <g transform={`translate(${x0} ${y0}) scale(${k})`} className={"schloss" + (hoch > 0.5 ? " offen" : "")}>
              <path className="buegel" d={`M${-w * 0.27} ${-koerper / 2 + 40}V-86A${w * 0.27} 44 0 0 1 ${w * 0.27} -86V${-koerper / 2 + (hoch ? 2 : 14)}`} transform={`translate(0 ${-Math.abs(ruck) - 19 * hoch}) rotate(${-7 * hoch} ${-w * 0.27} -60)`} />
              <rect className="koerper" x={-w / 2} y={-koerper / 2} width={w} height={koerper} rx={22} /><rect className="glanz" x={-w / 2 + 7} y={-koerper / 2 + 7} width={w - 14} height={koerper - 14} rx={16} />
              {walzen.map((p, j) => {
                const x = (j - (n - 1) / 2) * 92, unten = Math.floor(p);
                return (
                  <g key={j} transform={`translate(${x} 0)`} className="walze">
                    <clipPath id={`${id}w${j}`}><rect x={-34} y={-49} width={68} height={98} rx={12} /></clipPath>
                    <rect className="fenster" x={-34} y={-49} width={68} height={98} rx={12} />
                    <g clipPath={`url(#${id}w${j})`}>
                      {[-1, 0, 1, 2].map((d) => { const y = (unten + d - p) * 50, nah = Math.max(0, 1 - Math.abs(y) / 50); return <text key={unten + d} x={0} y={y + 16 + 4 * nah} fontSize={36 + 16 * nah} opacity={0.32 + 0.68 * nah} textAnchor="middle">{ziffer(unten + d)}</text>; })}
                      <path className="schatten" d="M-34 -25H34M-34 27H34" />
                    </g>
                    <path className="marke" d="M-41 -6L-35 0L-41 6ZM41 -6L35 0L41 6Z" />
                  </g>
                );
              })}
            </g>
          );
        }}
      </Zeichnung>
      {s.hoechstens !== undefined && <p className="knb-zugsumme">Züge zusammen <b>{summe}</b>, höchstens {s.hoechstens}</p>}
      <div className="knb-hebelreihe" style={{ "--n": s.hebel.length } as React.CSSProperties}>
        {s.hebel.map((h, i) => {
          const sagt = `Hebel ${HEBEL[i]}, dreht ${h.flatMap((d, j) => (d ? [`Ring ${j + 1} um ${d}`] : [])).join(", ")}. ${zuege[i]}-mal gezogen`;
          const inhalt = (
            <><span className="kopf"><b className="name">{HEBEL[i]}</b><span className="mal">{zuege[i]}-mal</span></span>
              <span className="drehung">{h.map((d, j) => <i key={j} className={d ? "" : "nicht"}>{d ? `+${d}` : ""}</i>)}</span></>
          );
          return onStand ? <button key={i} type="button" className="knb-hebel" aria-label={sagt} onClick={() => ziehen(i)} data-keep-enter>{inhalt}</button> : <span key={i} className={"knb-hebel" + (zeigt ? " ruht" : "")} role="img" aria-label={sagt}>{inhalt}</span>;
        })}
      </div>
    </div>
  );
}
