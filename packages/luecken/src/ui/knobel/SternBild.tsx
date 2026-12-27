// Bild „stern“ über einem Zahlenfeld: vor dem Prüfen liegt die eigene Schablone einmal an, danach legt sie sich immer wieder an und die
// Enden der Linien werden verbunden. Der zuletzt geprüfte Stern bleibt blass stehen, wenn man eine neue Zahl tippt.
import { feldZahl, type Stand } from "../../content/knobel";
import { stern } from "../../content/knobel/art-faecher";
import type { ZahlenBildProps } from "./ansichten";
import { sektor } from "./FaecherAnsicht";
import { useAblauf, useLage } from "./lage";
import "./faecher.css";

const an = (w: number, r = 1): [number, number] => [r * Math.cos((w * Math.PI) / 180), -r * Math.sin((w * Math.PI) / 180)];

function Figur({ eigene, fest, t }: { eigene: number; fest?: number; t: number }) {
  const s = stern(eigene, fest), wege = s.zu ? [...s.linien.slice(1), 0] : s.linien.slice(1), weit = Math.min(1, t / 0.94) * wege.length, sehnen = wege.slice(0, Math.ceil(weit));
  return (
    <>
      {s.linien.slice(0, Math.floor(weit) + 1).map((w, i) => { const [x, y] = an(w); return <line key={i} className="strahl" x1={0} y1={0} x2={x} y2={y} />; })}
      {sehnen.map((w, i) => { const [x1, y1] = an(s.linien[i]), [x2, y2] = an(w), p = Math.min(1, weit - i); return <line key={i} className="sehne" x1={x1} y1={y1} x2={x1 + (x2 - x1) * p} y2={y1 + (y2 - y1) * p} />; })}
      {s.linien.slice(0, Math.floor(weit) + 1).map((w, i) => { const [x, y] = an(w); return <circle key={i} className="ecke" cx={x} cy={y} r={0.026} />; })}
    </>
  );
}

export default function SternBild({ bild, zahlen }: ZahlenBildProps<"stern">) {
  const t = useAblauf(), { geprueft, alt } = useLage(), w = zahlen[0], gueltig = w !== null && w >= 1 && w <= 179, vorher = alt && geprueft ? feldZahl((geprueft as Extract<Stand, { art: "zahlen" }>).texte[0]) : null, zeigt = t === null && gueltig, fest = bild.fest;
  const text = (von: number, um: number) => { const [x, y] = an(von + um / 2, um < 40 ? 0.62 : 0.34); return <text className="grad" x={x} y={y}>{`${um}°`}</text>; };
  return (
    <svg className="knb-svg kb-stern" viewBox="-1.12 -1.12 2.24 2.24" role="img" aria-label={t === null || !gueltig ? `Fächer${fest ? ` mit der Schablone ${fest}°` : ""}${gueltig ? `, deine Schablone hat ${w}°` : ""}` : `Figur mit ${stern(w, fest).ecken} Ecken`}>
      <circle className="scheibe" r={1.08} />
      {t === null && vorher !== null && <g className="zuletzt"><Figur eigene={vorher} fest={fest} t={1} /></g>}
      {t === null && fest !== undefined && <path className="feste" d={sektor(0, fest, 1)} />}
      {zeigt && <path className="eigene" d={sektor(fest ?? 0, w, 1)} />}
      {t !== null && gueltig && <Figur eigene={w} fest={fest} t={t} />}
      <line className="strahl anfang" x1={0} y1={0} x2={1} y2={0} />
      <circle className="mitte" r={0.032} />
      {t === null && fest !== undefined && text(0, fest)}
      {zeigt && text(fest ?? 0, w)}
    </svg>
  );
}
