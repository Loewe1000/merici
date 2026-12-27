// Form „beet“ des Zahlenbretts: ein oder zwei Beete von oben, der Weg aus Platten daran. Die Zeichnung folgt den eingestellten Seiten, lange schmale Beete
// werden mit einer Bruchlinie gekürzt. Wie viele Felder und Platten es sind, wird erst nach „Prüfen“ gezählt.
import { useId } from "react";
import type { ZahlenBrett } from "../../content/knobel";
import { type BeetAngabe, beeteVon, platten } from "../../content/knobel/form-beet";
import { teil, useAblauf, useLage } from "./lage";
import type { BrettProps } from "./typen";
import { Werteknopf } from "./Werteknopf";
import { useFeldwahl, Zeichnung, Zettel, Ziffernpult } from "./ZahlenPult";
import "./beet.css";

/** so viele Felder werden von einer Seite gezeichnet; der Rest fällt in die Bruchlinie */
const gezeigt = (n: number, andere: number) => { const max = Math.max(14, Math.ceil(andere * 2.2)); return n > max ? max : n; };
const zacken = (laenge: number, hoehe: number): string => { const n = Math.max(2, 2 * Math.round(laenge / hoehe / 2.4)), s = laenge / n; return Array.from({ length: n }, (_, i) => `l${s} ${i % 2 ? -hoehe : hoehe}`).join(""); };

function Beet({ beet, a, b, breite, hoehe, t, id }: { beet: BeetAngabe; a: number; b: number; breite: number; hoehe: number; t: number | null; id: string }) {
  const { lage, weg: w } = beet, links = lage === "ecke" ? 0 : w, oben = lage === "ring" ? w : 0, za = gezeigt(a, b), zb = gezeigt(b, a), breit = za + links + w, tief = zb + oben + w;
  const mauer = lage === "ring" ? 0 : 9, rand = breite > 900 ? 42 : 27, u = Math.min((breite - rand - (lage === "ecke" ? mauer : lage === "wand" ? 9 : 0) - 2) / breit, (hoehe - rand - mauer - 2) / tief, breite > 900 ? 66 : breite > 500 ? 44 : 34), W = breit * u, H = tief * u;
  const x0 = (breite - rand - W + (lage === "ring" ? 0 : 9)) / 2, y0 = (hoehe - rand - H + mauer) / 2, bx = x0 + links * u, by = y0 + oben * u, bw = za * u, bh = zb * u, raster = u >= 5.5, schrift = Math.min(breite > 900 ? 32 : 22, Math.max(16, hoehe * 0.07));
  const zug = t !== null && t < 1 ? teil(t, 0, 0.92) : null, zick = Math.max(4, Math.min(9, u * 0.6));
  return (
    <g>
      {raster && <defs>
        <pattern id={`${id}p`} patternUnits="userSpaceOnUse" width={u} height={u} x={x0} y={y0}><rect className="platte" x={u * 0.05} y={u * 0.05} width={u * 0.9} height={u * 0.9} rx={u * 0.12} /></pattern>
        <pattern id={`${id}b`} patternUnits="userSpaceOnUse" width={u} height={u} x={bx} y={by}><rect className="erde" x={u * 0.03} y={u * 0.03} width={u * 0.94} height={u * 0.94} rx={u * 0.08} /><path className="kraut" transform={`translate(${u / 2} ${u * 0.56}) scale(${u / 24})`} d="M0 6C0 0 -2 -3 -7 -4C-6 1 -3 3 0 3C3 3 6 1 7 -4C2 -3 0 0 0 6" /></pattern>
      </defs>}
      <rect className="weg" x={x0} y={y0} width={W} height={H} /><rect fill={raster ? `url(#${id}p)` : "none"} x={x0} y={y0} width={W} height={H} />
      <rect className="beet" x={bx} y={by} width={bw} height={bh} /><rect fill={raster ? `url(#${id}b)` : "none"} x={bx} y={by} width={bw} height={bh} />
      {/* gezählt wird von links nach rechts */}
      {zug !== null && <rect className="zaehlt" x={x0} y={y0} width={W * zug} height={H} />}
      {za < a && <g className="bruch" transform={`translate(${bx + bw * 0.62} ${y0 - 3}) rotate(90)`}><path className="luecke" d={`M0 0${zacken(H + 6, zick)}`} strokeWidth={zick * 1.5} /></g>}
      {zb < b && <g className="bruch" transform={`translate(${x0 - 3} ${by + bh * 0.62})`}><path className="luecke" d={`M0 0${zacken(W + 6, zick)}`} strokeWidth={zick * 1.5} /></g>}
      {lage !== "ring" && <path className="mauer" d={lage === "wand" ? `M${x0 - 8} ${y0 - mauer / 2}H${x0 + W + 8}` : `M${x0 + W + 8} ${y0 - mauer / 2}H${x0 - mauer / 2}V${y0 + H + 8}`} strokeWidth={mauer - 2} />}
      <text x={bx + bw / 2} y={y0 + H + 6 + schrift * 0.82} fontSize={schrift} textAnchor="middle">{a}</text>
      <text x={x0 + W + 7} y={by + bh / 2 + schrift * 0.36} fontSize={schrift}>{b}</text>
    </g>
  );
}

export default function BeetAnsicht({ brett, stand, onStand, imSpiel, zettel, stellen }: BrettProps<ZahlenBrett>) {
  const t = useAblauf(), lage = useLage(), wahl = useFeldwahl(brett, stand, onStand), id = useId(), beet = brett.beet!, alle = beeteVon(stand), viele = alle.length > 1, zeigt = !!onStand || !!imSpiel;
  const geprueft = t === null ? lage.geprueft : stand, alt = t === null && lage.alt, gezaehlt = geprueft ? beeteVon(geprueft) : null, weit = t === null ? 1 : teil(t, 0, 0.92);
  const namen = beet.lage === "wand" ? ["an der Wand", "nach vorn"] : ["Breite", "Länge"], markiert = (i: number) => !!stellen?.some(([s]) => s === i);
  const zahl = (i: number) => { const [a, b] = gezaehlt?.[i] ?? []; return a && b ? [a * b, platten(beet, a, b)].map((n) => Math.round(n * weit)) : null; };
  return (
    <div className={"knb knb-mitpult knb-beetbrett" + (viele ? " zwei" : "")}>
      <div className="knb-beete">
        {alle.map(([a, b], i) => {
          const z = zahl(i), wort = viele ? `Beet ${i + 1}` : "Beet";
          return (
            <div key={i} className={"knb-beetplatz" + (markiert(i) ? " markiert" : "")}>
              <Zeichnung lesen={viele ? 150 : 190} start={{ b: viele ? 180 : 366, h: 150 }} name={`${wort} ${a ?? "?"} mal ${b ?? "?"} Felder, Weg ${beet.weg} ${beet.weg === 1 ? "Platte" : "Platten"} breit, ${beet.lage === "ring" ? "ringsum" : beet.lage === "wand" ? "an drei Seiten, hinten die Hauswand" : "an zwei Seiten, sonst Mauer"}`}>
                {(m) => (a && b ? <Beet beet={beet} a={a} b={b} breite={m.b} hoehe={m.h} t={t} id={`${id}${i}`} /> : <Skizze beet={beet} b={m.b} h={m.h} />)}
              </Zeichnung>
              <p className={"knb-beetzahlen" + (alt ? " alt" : "")}><span><i className="feld" aria-hidden="true" />Felder <b>{z ? z[0] : "?"}</b></span><span><i className="platte" aria-hidden="true" />Platten <b>{z ? z[1] : "?"}</b></span></p>
              <div className="knb-beetfelder" role="group" aria-label={wort}>
                <Werteknopf brett={brett} stand={stand} feld={2 * i} wahl={wahl} frei={!!onStand} titel={namen[0]} /><span className="mal" aria-hidden="true">·</span><Werteknopf brett={brett} stand={stand} feld={2 * i + 1} wahl={wahl} frei={!!onStand} titel={namen[1]} />
              </div>
            </div>
          );
        })}
      </div>
      {zeigt && <Ziffernpult wahl={wahl} aus={!onStand} name={brett.felder[wahl.aktiv]?.titel ?? ""} />}
      {zettel && <Zettel zettel={zettel} spalten={viele ? 1 : 2} reihen={2} />}
    </div>
  );
}
/** noch keine Seiten eingestellt: nur wo Weg und Mauer liegen */
function Skizze({ beet: { lage, weg }, b, h }: { beet: BeetAngabe; b: number; h: number }) {
  const g = Math.min(b * 0.6, h * 1.05), w = g, k = Math.min(h - 44, g * 0.66), x = (b - w) / 2, y = (h - k) / 2, d = 8 + 6 * weg, links = lage === "ecke" ? 0 : d, oben = lage === "ring" ? d : 0;
  return (
    <g className="skizze"><rect className="weg" x={x} y={y} width={w} height={k} /><rect className="beet" x={x + links} y={y + oben} width={w - links - d} height={k - oben - d} />
      {lage !== "ring" && <path className="mauer" d={lage === "wand" ? `M${x - 8} ${y - 4}H${x + w + 8}` : `M${x + w + 8} ${y - 4}H${x - 4}V${y + k + 8}`} strokeWidth={7} />}
      <text x={x + links + (w - links - d) / 2} y={y + oben + (k - oben - d) / 2 + 8} fontSize={b > 900 ? 44 : 24} textAnchor="middle">?</text></g>
  );
}
