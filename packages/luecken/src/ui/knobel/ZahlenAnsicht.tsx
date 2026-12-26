// Zahlen einstellen: große Felder, fester Ziffernblock im Brett, auf Wunsch ein Bild, das mitzeichnet.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Delete } from "lucide-react";
import { stellenVon, tippe, zahlAus, type ZahlenBrett } from "../../content/knobel";
import type { BrettProps } from "./typen";
import { Wuerfelbild } from "./Wuerfelbild";

/** Bild zu den Zahlen: feste Zeichenfläche (10 × 6), die Figur wird eingepasst. Ohne vollständige Zahlen bleibt sie leer. */
function Bild({ brett, zahlen }: { brett: ZahlenBrett; zahlen: (number | null)[] }): ReactNode {
  const b = brett.bild;
  if (!b) return null;
  const leer = (text: string) => <div className="knb-bild leer"><span>{text}</span></div>;
  if (b.art === "rechteck") {
    const breit = zahlen[b.breite], hoch = zahlen[b.hoehe];
    if (!breit || !hoch) return leer("Hier erscheint dein Rechteck.");
    const m = Math.min(9 / breit, 4.8 / hoch), w = breit * m, h = hoch * m, x0 = 5 - w / 2, y0 = 3 - h / 2;
    return (
      <div className="knb-bild">
        <svg className="knb-svg" viewBox="0 0 10 6" aria-hidden="true">
          <rect className="knb-rechteck" x={x0} y={y0} width={w} height={h} />
          {m >= 0.18 && Array.from({ length: breit - 1 }, (_, i) => <line key={`x${i}`} className="knb-fein" x1={x0 + (i + 1) * m} y1={y0} x2={x0 + (i + 1) * m} y2={y0 + h} />)}
          {m >= 0.18 && Array.from({ length: hoch - 1 }, (_, i) => <line key={`y${i}`} className="knb-fein" x1={x0} y1={y0 + (i + 1) * m} x2={x0 + w} y2={y0 + (i + 1) * m} />)}
          {b.mauer && <rect className="knb-mauer" x={0.2} y={y0 - 0.24} width={9.6} height={0.24} />}
        </svg>
      </div>
    );
  }
  const [x, y, z] = b.kanten.map((i) => zahlen[i]);
  if (!x || !y || !z) return leer("Hier erscheint dein Quader.");
  if (x * y * z > 400 || Math.max(x, y, z) > 60) return leer("Dieser Quader ist zu groß für das Bild.");
  return <div className="knb-bild"><Wuerfelbild spalten={x} zeilen={y} hoch={z} hoehe={() => z} boden={false} /></div>;
}

export function ZahlenAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<ZahlenBrett>) {
  const [aktiv, setAktiv] = useState(0);
  const spielt = !!onStand;
  const zahlen = stand.texte.map(zahlAus);
  /** neu angetipptes Feld: die nächste Ziffer ersetzt die alte Zahl */
  const frisch = useRef(true);
  const druecke = (taste: string) => {
    if (!onStand) return;
    const vorher = frisch.current && /^\d$/.test(taste) ? tippe(brett, stand, aktiv, "leer") : stand;
    frisch.current = false;
    onStand(tippe(brett, vorher, aktiv, taste));
  };
  const waehle = (i: number) => { setAktiv(i); frisch.current = true; };
  const taste = useRef<(e: KeyboardEvent) => void>(() => {});
  taste.current = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector("[role=dialog]")) return;
    if (/^\d$/.test(e.key)) druecke(e.key);
    else if (e.key === "Backspace") druecke("weg");
    else if (e.key === "ArrowRight" || e.key === "ArrowLeft") waehle((aktiv + (e.key === "ArrowRight" ? 1 : brett.felder.length - 1)) % brett.felder.length);
    else return;
    e.preventDefault();
  };
  useEffect(() => {
    if (!spielt) return;
    const hoere = (e: KeyboardEvent) => taste.current(e);
    window.addEventListener("keydown", hoere);
    return () => window.removeEventListener("keydown", hoere);
  }, [spielt]);

  return (
    <div className={"knb knb-zahlen" + (brett.bild ? " mit-bild" : "")}>
      <div className="knb-zahlenteil">
        <Bild brett={brett} zahlen={zahlen} />
        <div className="knb-felder" role="group" aria-label="Zahlen">
          {brett.felder.map((feld, i) => {
            const inhalt = <><span className="knb-ziffern" style={{ minWidth: `${stellenVon(brett, i) * 0.62}em` }}>{stand.texte[i]}</span>{feld.einheit && <span className="knb-einheit">{feld.einheit}</span>}</>;
            return (
              <div key={i} className="knb-feldgruppe">
                {i > 0 && <span className="knb-zwischen" aria-hidden="true">{brett.zwischen?.[i - 1] ?? ""}</span>}
                <div className="knb-feld">
                  {spielt
                    ? <button type="button" className={"knb-eingabe" + (aktiv === i ? " aktiv" : "")} aria-pressed={aktiv === i} aria-label={`${feld.titel ?? feld.name}: ${stand.texte[i] || "leer"}`} onClick={() => waehle(i)} data-keep-enter>{inhalt}</button>
                    : <div className="knb-eingabe">{inhalt}</div>}
                  <span className="knb-feldname">{feld.titel ?? feld.name}</span>
                </div>
              </div>
            );
          })}
          {brett.danach && <span className="knb-zwischen">{brett.danach}</span>}
        </div>
      </div>
      {(spielt || imSpiel) && (
        <div className={"knb-tasten" + (spielt ? "" : " aus")} role="group" aria-label="Ziffern">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"].map((z) => <button key={z} type="button" className={`knb-taste z${z}`} onClick={() => druecke(z)} data-keep-enter>{z}</button>)}
          <button type="button" className="knb-taste weg" aria-label="Letzte Ziffer löschen" onClick={() => druecke("weg")} data-keep-enter><Delete size={24} aria-hidden="true" /></button>
        </div>
      )}
    </div>
  );
}
