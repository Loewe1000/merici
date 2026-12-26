// Bauen: links der Plan von oben (Tippen setzt oder nimmt einen Würfel), rechts das Gebäude.
import { useState, type KeyboardEvent } from "react";
import { Minus, Plus } from "lucide-react";
import { baue, istFest, type BauenBrett, type Zelle } from "../../content/knobel";
import { masse, type BrettProps } from "./typen";
import { bildMasse, Wuerfelbild } from "./Wuerfelbild";

/** Würfel im Bild etwas kleiner als die Felder im Plan */
const BILD = 0.86;

export function BauenAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<BauenBrett>) {
  const [um, setUm] = useState<1 | -1>(1);
  const [zeiger, setZeiger] = useState<Zelle>([0, 0]);
  const [zeige, setZeige] = useState<Zelle | null>(null);
  const spielt = !!onStand;
  const { spalten, zeilen, hoch } = brett;
  const bild = bildMasse(spalten, zeilen, hoch);
  const hoehe = (x: number, y: number) => stand.hoehen[y * spalten + x] ?? 0;
  const zug = (x: number, y: number, wie = um) => onStand?.(baue(brett, stand, x, y, wie));

  const taste = (e: KeyboardEvent, [x, y]: Zelle) => {
    const schritt = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, Zelle>)[e.key];
    if (schritt) {
      e.preventDefault();
      const neu: Zelle = [Math.max(0, Math.min(spalten - 1, x + schritt[0])), Math.max(0, Math.min(zeilen - 1, y + schritt[1]))];
      setZeiger(neu);
      e.currentTarget.parentElement?.querySelector<HTMLElement>(`[data-zelle="${neu.join("-")}"]`)?.focus();
    } else if (e.key === "+" || e.key === "-" || e.key === "Backspace") { e.preventDefault(); zug(x, y, e.key === "+" ? 1 : -1); }
  };

  return (
    <div
      className="knb knb-bauen"
      style={{ ...masse(spalten + 0.3 + 0.7 + bild.breite * BILD, Math.max(zeilen + 0.75, bild.hoehe * BILD), spielt || imSpiel ? 64 : 0), "--b2": Math.max(spalten + 0.3, bild.breite * BILD), "--h2": zeilen + 0.95 + bild.hoehe * BILD } as React.CSSProperties}
    >
      <div className="knb-bauplatz">
        <div className="knb-plan" style={{ width: `calc(var(--u) * ${spalten})` }}>
          <div className="knb-planfeld" role="group" aria-label="Plan von oben" style={{ gridTemplateColumns: `repeat(${spalten}, 1fr)` }}>
            {stand.hoehen.map((h, i) => {
              const x = i % spalten, y = Math.floor(i / spalten), fest = istFest(brett, x, y);
              const klasse = "knb-turm" + (h ? ` h${Math.min(h, 5)}` : "") + (fest ? " fest" : "");
              const inhalt = h > 0 && <span key={h} className="knb-zahl">{h}</span>;
              return spielt && !fest ? (
                <button
                  key={i} type="button" className={klasse} data-zelle={`${x}-${y}`} data-keep-enter tabIndex={zeiger[0] === x && zeiger[1] === y ? 0 : -1}
                  aria-label={`Reihe ${y + 1} von hinten, Spalte ${x + 1}: Höhe ${h}`} onClick={() => { setZeiger([x, y]); zug(x, y); }} onKeyDown={(e) => taste(e, [x, y])}
                  onPointerEnter={() => setZeige([x, y])} onPointerLeave={() => setZeige(null)}
                >{inhalt}</button>
              ) : <div key={i} className={klasse}>{inhalt}</div>;
            })}
          </div>
          <p className="knb-vorn" aria-hidden="true">vorn</p>
        </div>
        <div className="knb-gebaeude" style={{ width: `calc(var(--u) * ${bild.breite * BILD})`, height: `calc(var(--u) * ${bild.hoehe * BILD})` }}>
          <Wuerfelbild spalten={spalten} zeilen={zeilen} hoch={hoch} hoehe={hoehe} zeige={zeige} onTurm={spielt ? (x, y) => { if (!istFest(brett, x, y)) zug(x, y); } : undefined} />
        </div>
      </div>
      {(spielt || imSpiel) && (
        <div className={"knb-fuss" + (spielt ? "" : " aus")} role="group" aria-label="Was passiert beim Tippen?">
          <button type="button" className={"knb-wahl" + (um === 1 ? " an" : "")} aria-pressed={um === 1} onClick={() => setUm(1)} data-keep-enter><Plus size={20} aria-hidden="true" />Würfel dazu</button>
          <button type="button" className={"knb-wahl" + (um === -1 ? " an" : "")} aria-pressed={um === -1} onClick={() => setUm(-1)} data-keep-enter><Minus size={20} aria-hidden="true" />Würfel weg</button>
        </div>
      )}
    </div>
  );
}
