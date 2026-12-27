// Zahlenstrahl mit Fahne an der Lösung. Die Fahne steht, sobald vier Karten liegen; gibt es keine Lösung, liegt sie neben dem Strahl. Der beste
// Versuch bleibt als graue Fahne. Nach „Prüfen“ wandert eine Figur von 0 zur Fahne; ohne Lösung läuft sie immer weiter, bis sie weg ist.
import { useRef } from "react";
import { alsZahl, bruchText, vergleiche, type Bruch } from "../../content/knobel/bruch";
import { loesungAb } from "../../content/knobel/bild-horizont";
import type { KartenBildProps } from "./ansichten";
import { gesprochen, SvgTerm } from "./Gesetzt";
import { teil, useAblauf, useLage } from "./lage";
import "./horizont.css";

export default function HorizontBild({ bild, b, h, ort, v, onStand }: KartenBildProps<"horizont">) {
  const W = b * 100, H = h * 100, boden = H - 52, x0 = 42, x1 = W - 46, eng = H < 200, X = (n: number) => x0 + (n / bild.bis) * (x1 - x0);
  const lage = useLage(), t = useAblauf(), loesung = loesungAb(v, bild.ab, !!bild.klammer), zahl = Array.isArray(loesung) ? (loesung as Bruch) : null;
  // bester Versuch, solange dieses Brett offen ist; nur bei der Gleichung, deren Lösung weit rechts liegen soll
  const best = useRef<Bruch | null>(null), alt = best.current;
  if (onStand && zahl && !bild.ohne && (!best.current || vergleiche(zahl, best.current) > 0)) best.current = zahl;
  const grau = alt && alsZahl(alt) >= 0 && (!zahl || vergleiche(alt, zahl) > 0) ? alsZahl(alt) : null;
  const wert = zahl ? alsZahl(zahl) : null, links = wert !== null && wert < 0, fx = wert === null ? null : links ? 20 : X(Math.min(wert, bild.bis * 1.03));
  const mast = eng ? 60 : 96, tuch = eng ? 40 : 54, schrift = eng ? 30 : 36, text = zahl ? `x = ${bruchText(zahl)}` : loesung === "keine" ? "keine Lösung" : "jede Zahl", halb = (text.length * schrift * 0.31);
  // im niedrigen Bild steht der Wert neben der Fahne, sonst darüber
  const seite = fx !== null && fx + tuch + 2 * halb + 20 < W;
  // Ragt die graue Fahne in den Text „x = …“, steht sie dort klein
  const textX = eng ? (fx ?? 0) + (seite ? 1 : -1) * (halb + (seite ? tuch : 0) + 12) : 0, grauX = grau === null ? 0 : X(Math.min(grau, bild.bis * 1.03)), klein = eng && zahl && grauX + tuch > textX - halb - 6 && grauX < textX + halb + 6;
  const teile = Array.from({ length: 21 }, (_, i) => (i * bild.bis) / 20);
  // Wanderer
  const laeuft = t !== null && loesung !== null && loesung !== "jede", weg = t === null ? 0 : teil(t, 0.04, 0.8), ziel = zahl ? (links ? 26 : fx! - 26) : W + 40, start = X(0), wx = start + (ziel - start) * weg, geht = laeuft && t! < 0.8;
  const schritt = geht ? Math.sin(wx * 0.16) : 0, froh = laeuft && !geht && lage.ablauf?.status === "ok" && zahl, sichtbar = laeuft && (zahl || t! < 1);
  const satz = loesung === null ? "noch keine Fahne" : zahl ? `Fahne bei x = ${gesprochen(bruchText(zahl))}` : loesung === "keine" ? "Die Fahne liegt neben dem Strahl: keine Lösung" : "Fahnen überall: stimmt für jede Zahl";
  return (
    <svg className={"knb-kbild kb-horizont" + (bild.ohne ? " ohne" : "")} style={ort} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Zahlenstrahl von 0 bis ${bild.bis}. ${satz}.`}>
      <path className="wiese" d={`M0,${boden}H${W}V${boden + 9}H0Z`} />
      <path className="strahl" d={`M10,${boden}H${W - 8}m-15,-9l15,9l-15,9`} />
      {teile.map((n, i) => <g key={i}><path className="strich" d={`M${X(n)},${boden - (i % 5 ? 7 : 12)}v${i % 5 ? 14 : 24}`} />{i % 5 === 0 && <text className="zahl" x={X(n)} y={boden + 33} fontSize={eng ? 25 : 28}>{n}</text>}</g>)}
      {grau !== null && <g className="fahne grau" transform={`translate(${grauX} ${boden}) scale(${klein ? 0.42 : 1})`}><path className="mast" d={`M0,0V${-mast}`} /><path className="tuch" d={`M0,${-mast}l${tuch},${tuch * 0.32}l${-tuch},${tuch * 0.32}Z`} /></g>}
      {loesung === "jede" && teile.map((n, i) => <g key={i} className="fahne" transform={`translate(${X(n)} ${boden})`}><path className="mast" d="M0,0V-44" /><path className="tuch" d="M0,-44l13,6l-13,6Z" /></g>)}
      {loesung === "keine" && <g className="fahne liegt" transform={`translate(${X(bild.bis * 0.625) - 38} ${boden + 40}) rotate(90)`}><path className="mast" d={`M0,0V-76`} /><path className="tuch" d={`M0,-76l-24,18l24,18Z`} /></g>}
      {fx !== null && (
        <g className="fahne" style={{ transform: `translate(${fx}px, ${boden}px)` }}>
          <path className="mast" d={`M0,0V${-mast}`} /><circle className="knauf" cy={-mast} r={4.5} />
          <path className="tuch" d={`M0,${-mast + 3}l${tuch * (fx > W - 70 ? -1 : 1)},${tuch * 0.32}l${tuch * (fx > W - 70 ? 1 : -1)},${tuch * 0.32}Z`} />
          {links && <path className="pfeil" d={`M-2,${-mast * 0.3}h-16m9,-8l-9,8l9,8`} />}
        </g>
      )}
      {loesung !== null && (zahl
        ? <SvgTerm klasse="wert" text={text} x={eng ? textX : Math.max(halb + 6, Math.min(W - halb - 6, fx!))} y={eng ? boden - mast * 0.72 : boden - mast - schrift * (zahl[1] > 1 ? 1.12 : 0.62)} g={schrift} />
        : <text className="wert" x={W / 2} y={boden - (loesung === "jede" ? 74 : 42)} fontSize={schrift * 0.9}>{text}</text>)}
      {sichtbar && (
        <g className="wanderer" transform={`translate(${wx} ${boden - 1 - Math.abs(schritt) * 2}) scale(${(links ? -1 : 1) * (eng ? 0.8 : 1.05)} ${eng ? 0.8 : 1.05})`} opacity={zahl ? 1 : Math.min(1, Math.max(0, (W - wx) / 60))}>
          <path d={`M0,-22L${7 * schritt},0M0,-22L${-7 * schritt},0`} /><path d="M0,-22V-40" /><path className="rucksack" d="M-3,-39h-8v14h8Z" />
          <path d={froh ? "M0,-37L-9,-52M0,-37L9,-52" : `M0,-37L${8 + 3 * schritt},-27`} /><circle cy={-47} r={7} />
        </g>
      )}
    </svg>
  );
}
