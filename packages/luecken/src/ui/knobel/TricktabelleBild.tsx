// Drei Kinder rechnen dieselben Karten: links jedes Kind mit seiner Startzahl, unter jeder Karte die Zahl, die es dann hat. Die Kinder unterscheiden
// sich in Farbe und Hut. Nach dem Lösen wandert ein Zauberstab über die Spalten.
import type { CSSProperties } from "react";
import { gelegt, rechenlauf } from "../../content/knobel/bild-rechenreihe";
import { bruchText } from "../../content/knobel/bruch";
import type { KartenBildProps } from "./ansichten";
import { Term } from "./Gesetzt";
import { teil, useAblauf, useLage } from "./lage";
import "./rechenreihe.css";

export default function TricktabelleBild({ bild, ort, v }: KartenBildProps<"tricktabelle">) {
  const { ablauf } = useLage(), t = useAblauf(), n = v.plaetze, karten = gelegt(v), laeufe = bild.kinder.map((k) => rechenlauf(k, karten)), da = laeufe[0].length - 1, voll = da === n;
  const zaubert = ablauf?.status === "ok" && t !== null && t < 1, weit = zaubert ? teil(t, 0.02, 0.9) * (n + 0.6) : null;
  return (
    <div className="knb-kbild kb-tricktabelle" style={{ ...ort, "--n": n } as CSSProperties} role="img" aria-label={laeufe.map((l, i) => `Kind ${i + 1}: ${l.map((z) => bruchText(z)).join(", ")}`).join(". ")}>
      {laeufe.map((l, i) => (
        <div key={i} className={`zeile k${i}`}>
          <span className="start"><Kind i={i} /><Term text={bruchText(l[0])} /></span>
          {Array.from({ length: n }, (_, s) => {
            const z = l[s + 1], text = z ? bruchText(z) : null;
            return <span key={s} className={"feld" + (z ? "" : " leer") + (s === n - 1 ? " ende" : "") + (weit !== null && Math.floor(weit) === s ? " jetzt" : "")} style={{ fontSize: `calc(var(--u) * ${text && text.includes("/") ? 0.27 : (text?.length ?? 0) > 3 ? 0.32 : 0.38})` }}>{text && <Term text={text} />}</span>;
          })}
        </div>
      ))}
      {weit !== null && <svg className="stab" viewBox="0 0 40 60" style={{ left: `calc(var(--u) * ${(1.2 + Math.min(weit, n - 0.3) * 1.08 + 0.35).toFixed(3)})` }}><path className="stiel" d="M14,18L34,56" /><path className="stern" d="M12,0l3.4,8 8.6,.7-6.6,5.6 2.1,8.4L12,18.2 4.5,22.7l2.1,-8.4L0,8.7l8.6,-.7Z" /></svg>}
      <span className={"zielfahne" + (voll ? " da" : "")}>{bild.ziel === undefined ? "Ziel: eigene Zahl" : <>Ziel: <Term text={String(bild.ziel).replace("-", "−")} /></>}</span>
    </div>
  );
}
/** Kopf mit Hut: rund, spitz, eckig */
const Kind = ({ i }: { i: number }) => (
  <svg className="kind" viewBox="0 0 40 46" aria-hidden="true">
    <path className="koerper" d="M7,46c0,-10 6,-14 13,-14s13,4 13,14Z" /><circle className="kopf" cx={20} cy={23} r={11} />
    {i === 0 ? <path className="hut" d="M7,18c1,-10 6,-15 13,-15s12,5 13,15Z" /> : i === 1 ? <path className="hut" d="M20,0L32,18H8Z" /> : <path className="hut" d="M11,3h18v12h6v4H5v-4h6Z" />}
    <circle className="auge" cx={16} cy={24} r={1.5} /><circle className="auge" cx={24} cy={24} r={1.5} /><path className="mund" d="M16,28.5q4,3 8,0" />
  </svg>
);
