// Form „gaeste“ des Zahlenbretts: zwölf Gäste, darunter die Eintrittskarten. Nach „Prüfen“ färbt sich jeder Gast in der Farbe der Karte, die für ihn am
// billigsten ist. Erst wenn es gelöst ist, erscheinen über den Gästen die Geraden der Kosten.
import { Lock } from "lucide-react";
import type { ZahlenBrett } from "../../content/knobel";
import { GAESTE, KARTENNAME, kosten, tarife, wahlen } from "../../content/knobel/form-gaeste";
import { teil, useAblauf, useLage } from "./lage";
import type { BrettProps } from "./typen";
import { Werteknopf } from "./Werteknopf";
import { useFeldwahl, Zeichnung, Zettel, Ziffernpult } from "./ZahlenPult";
import "./gaeste.css";

export default function GaesteAnsicht({ brett, stand, onStand, imSpiel, stellen, zettel, formeln, geloest }: BrettProps<ZahlenBrett>) {
  const t = useAblauf(), lage = useLage(), wahl = useFeldwahl(brett, stand, onStand), { karten, ringe, ziel } = brett.gaeste!, alle = tarife(stand), zeigt = !!onStand || !!imSpiel, gelb = karten.indexOf("gelb");
  // Farben gehören zum zuletzt geprüften Versuch und werden blass, sobald sich etwas ändert
  const stimmt = lage.ablauf?.status === "ok" || (!!geloest && t !== null), geprueft = t === null ? lage.geprueft : stand, alt = t === null && lage.alt, w = geprueft ? wahlen(brett, geprueft) : null, ihre = geprueft ? tarife(geprueft) : alle;
  const dran = t === null ? GAESTE : Math.min(GAESTE, (t / (stimmt ? 0.5 : 0.85)) * (GAESTE + 0.5)), bild = t !== null && stimmt ? teil(t, 0.55, 0.72) : 0, linien = t !== null && stimmt ? teil(t, 0.68, 1) : 0, markiert = (i: number) => !!stellen?.some(([s]) => s === i);
  const farbeVon = (i: number) => (w && i < dran ? (w[i] === null ? "gleich" : karten[w[i]!]) : "offen");
  return (
    <div className={"knb knb-mitpult knb-gaeste" + (karten.length > 3 ? " vier" : "")}>
      <Zeichnung lesen={230} start={{ b: 366, h: 150 }} name={`Zwölf Gäste, der erste kommt 1-mal im Monat, der zwölfte 12-mal.${ringe ? ` Ringe: ${ringe.map((r, i) => `Gast ${i + 1} ${r === null ? "ohne" : KARTENNAME[karten[r]]}`).join(", ")}.` : ""}${w && t !== null ? ` Karten: ${w.map((k, i) => `Gast ${i + 1} ${k === null ? "gleich teuer" : KARTENNAME[karten[k]]}`).join(", ")}.` : ""}`}>
        {({ b, h }) => {
          const einzeilig = b > 560, zeilen = einzeilig ? 1 : 2, je = GAESTE / zeilen, gross = b > 900, kopf = gross ? 38 : 25, zw = Math.min(b / je, gross ? 104 : 74), zh = Math.min((h - kopf) / zeilen, zw * 1.5), x0 = (b - je * zw) / 2, y0 = kopf + (h - kopf - zeilen * zh) / 2;
          // Endbild: alle in einer Reihe unten, darüber das Bild der Kosten
          const links = gross ? 50 : 34, zw2 = (b - links - 14) / GAESTE, zh2 = Math.min(zw2 * 1.5, gross ? 92 : 62), unten = h - zh2 - 2, hoch = unten - 26, max = Math.ceil(Math.max(...alle.map((k) => (k[0] === null || k[1] === null ? 0 : Math.min(kosten(k, 12), 130)))) / 20) * 20 || 20, X = (n: number) => links + (n - 0.5) * zw2, Y = (e: number) => unten - 6 - (e / max) * hoch, schritt = (hoch * 20) / max < (gross ? 24 : 16) ? 40 : 20;
          return (
            <>
              <text className="kopf" x={b / 2} y={Math.max(gross ? 26 : einzeilig ? 17 : 14.5, y0 - 10 - (ziel === undefined ? 0 : zh * 0.12))} fontSize={gross ? 26 : einzeilig ? 17 : 14.5} textAnchor="middle" opacity={1 - bild}>Zahl am Gast: so oft kommt er im Monat</text>
              {bild > 0 && (
                <g className="bild" opacity={bild}>
                  {Array.from({ length: Math.floor(max / schritt) + 1 }, (_, i) => <g key={i}><path className="gitter" d={`M${links} ${Y(schritt * i)}H${b - 8}`} /><text className="achse" x={links - 5} y={Y(schritt * i) + (gross ? 7 : 4.5)} fontSize={gross ? 20 : 13} textAnchor="end">{schritt * i}</text></g>)}
                  <text className="achse" x={links + 4} y={gross ? 20 : 13} fontSize={gross ? 20 : 13}>Kosten im Monat in €</text>
                  {karten.map((k, i) => {
                    if (alle[i].some((z) => z === null)) return null;
                    const bei = (n: number) => kosten(alle[i], n), ende = Math.min(12.4, bei(12.4) > max ? (max - alle[i][0]!) / alle[i][1]! : 12.4), bis = 0.5 + (ende - 0.5) * linien;
                    return <g key={k}><path className={`linie ${k}`} d={`M${X(0.5)} ${Y(bei(0.5))}L${X(bis)} ${Y(bei(bis))}`} />{Array.from({ length: GAESTE }, (_, g) => w?.[g] === i && g + 1 <= bis && <circle key={g} className={`punkt ${k}`} cx={X(g + 1)} cy={Y(bei(g + 1))} r={Math.min(6.5, zw2 * 0.17)} />)}</g>;
                  })}
                </g>
              )}
              {Array.from({ length: GAESTE }, (_, i) => {
                const r = Math.floor(i / je), xa = x0 + (i - r * je + 0.5) * zw, ya = y0 + r * zh, x = xa + (X(i + 1) - xa) * bild, y = ya + (unten - ya) * bild, g = (zh + (zh2 - zh) * bild) / 90, ring = ringe?.[i], farbe = farbeVon(i), preis = ziel !== undefined && w?.[i] === gelb && i < dran ? kosten(ihre[gelb], i + 1) : null;
                return (
                  <g key={i} className={`gast ${farbe}${alt ? " alt" : ""}`} transform={`translate(${x} ${y}) scale(${g})`}>
                    {markiert(i) && t === 1 && !stimmt && <rect className="stelle" x={-29} y={0} width={58} height={88} rx={12} />}
                    {ring !== null && ring !== undefined && <circle className={`ring ${karten[ring]}`} cx={0} cy={31} r={26} />}
                    <path className="leib" d="M-17 53C-17 41 -10 36 0 36C10 36 17 41 17 53Z" /><circle className="kopfkreis" cx={0} cy={24} r={11} />
                    {farbe !== "offen" && <text className="buchstabe" x={0} y={50.5} fontSize={15} textAnchor="middle">{farbe === "gleich" ? "=" : KARTENNAME[farbe][0]}</text>}
                    {ring !== null && ring !== undefined && <g className={`marke ${karten[ring]}`}><circle cx={20} cy={12} r={9.5} /><text x={20} y={17} fontSize={14} textAnchor="middle">{KARTENNAME[karten[ring]][0]}</text></g>}
                    <text className="nr" x={0} y={76} fontSize={20} textAnchor="middle">{i + 1}</text>
                    {preis !== null && bild < 0.5 && <text className="preis" x={0} y={10} fontSize={18} textAnchor="middle">{preis} €</text>}
                  </g>
                );
              })}
            </>
          );
        }}
      </Zeichnung>
      <div className="knb-eintritt" style={{ "--n": karten.length } as React.CSSProperties}>
        {karten.map((k, i) => (
          <div key={k} className={`knb-eintrittskarte ${k}`} role="group" aria-label={`Karte ${KARTENNAME[k]}`}>
            <span className="name">{KARTENNAME[k]}{brett.felder[2 * i].fest !== undefined && <Lock aria-hidden="true" />}</span>
            <Werteknopf brett={brett} stand={stand} feld={2 * i} wahl={wahl} frei={!!onStand} titel="Beitrag" nach="€" /><Werteknopf brett={brett} stand={stand} feld={2 * i + 1} wahl={wahl} frei={!!onStand} titel="je Besuch" nach="€" />
          </div>
        ))}
      </div>
      {zeigt && <Ziffernpult wahl={wahl} aus={!onStand} name={brett.felder[wahl.aktiv]?.titel ?? ""} />}
      {zettel && <Zettel zettel={zettel} formeln={formeln} spalten={2} reihen={2} />}
    </div>
  );
}
