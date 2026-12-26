// Schrägbild aus Einheitswürfeln: die Vorderseite unverzerrt, die Tiefe nach rechts oben. Unten im Plan = vorn im Bild.
import type { ReactNode } from "react";
import { Baum } from "./FaerbenTeile";

/** Versatz je Reihe in die Tiefe */
export const TIEFE_X = 0.44, TIEFE_Y = 0.36;

export const bildMasse = (spalten: number, zeilen: number, hoch: number) => ({ breite: spalten + zeilen * TIEFE_X + 0.1, hoehe: hoch + zeilen * TIEFE_Y + 0.1 });

const p = (...punkte: [number, number][]) => punkte.map(([x, y]) => `${x.toFixed(3)},${y.toFixed(3)}`).join(" ");

export function Wuerfelbild({ spalten, zeilen, hoch, hoehe, onTurm, zeige, baum, innen, hervor, className = "knb-svg" }: {
  spalten: number; zeilen: number; hoch: number;
  /** Höhe je Feld (Spalte, Zeile); Zeile 0 = hinten */
  hoehe: (x: number, y: number) => number;
  /** Tippen auf Würfel oder Boden */
  onTurm?: (x: number, y: number) => void;
  /** hervorgehobenes Feld */
  zeige?: [number, number] | null;
  /** Feld mit Baum */
  baum?: (x: number, y: number) => boolean;
  /** durchsichtig: nur diese Würfel sind voll zu sehen */
  innen?: (x: number, y: number, z: number) => boolean;
  /** Umriss eines Würfels, auch wenn er verdeckt ist */
  hervor?: readonly number[];
  className?: string;
}) {
  const { breite, hoehe: hoeheBild } = bildMasse(spalten, zeilen, hoch);
  const grund = hoeheBild - 0.05;
  /** linke vordere untere Ecke eines Feldes */
  const ecke = (x: number, y: number): [number, number] => [0.05 + x + (zeilen - 1 - y) * TIEFE_X, grund - (zeilen - 1 - y) * TIEFE_Y];
  const teile: ReactNode[] = [];
  for (let y = 0; y < zeilen; y++) for (let x = 0; x < spalten; x++) {
    const [ex, ey] = ecke(x, y);
    teile.push(<polygon key={`b${x}-${y}`} className={"knb-boden" + (zeige?.[0] === x && zeige[1] === y ? " zeige" : "")} points={p([ex, ey], [ex + 1, ey], [ex + 1 + TIEFE_X, ey - TIEFE_Y], [ex + TIEFE_X, ey - TIEFE_Y])} onClick={onTurm && (() => onTurm(x, y))} />);
  }
  for (let y = 0; y < zeilen; y++) for (let x = 0; x < spalten; x++) {
    const h = hoehe(x, y), [ex, ey] = ecke(x, y);
    if (baum?.(x, y)) teile.push(<Baum key={`a${x}-${y}`} x={ex + 0.5 + TIEFE_X / 2} y={ey - TIEFE_Y / 2 + 0.06} />);
    for (let z = 0; z < h; z++) {
      const u = ey - z, o = u - 1, holz = innen?.(x, y, z);
      teile.push(
        <g key={`w${x}-${y}-${z}`} className={"knb-wuerfel" + (holz ? " holz" : innen ? " glas" : "")} onClick={onTurm && (() => onTurm(x, y))}>
          <polygon className="vorn" points={p([ex, u], [ex + 1, u], [ex + 1, o], [ex, o])} />
          <polygon className="seite" points={p([ex + 1, u], [ex + 1 + TIEFE_X, u - TIEFE_Y], [ex + 1 + TIEFE_X, o - TIEFE_Y], [ex + 1, o])} />
          {(z === h - 1 || holz) && <polygon className="oben" points={p([ex, o], [ex + 1, o], [ex + 1 + TIEFE_X, o - TIEFE_Y], [ex + TIEFE_X, o - TIEFE_Y])} />}
        </g>,
      );
    }
  }
  if (hervor) {
    const [x, y, z = 0] = hervor, [ex, ey] = ecke(x, y), u = ey - z, o = u - 1, tx = TIEFE_X, ty = TIEFE_Y;
    teile.push(<path key="hervor" className="knb-hervor" d={`M${ex} ${u}H${ex + 1}L${ex + 1 + tx} ${u - ty}V${o - ty}H${ex + tx}L${ex} ${o}ZM${ex} ${o}H${ex + 1}V${u}M${ex + 1} ${o}L${ex + 1 + tx} ${o - ty}`} />);
  }
  return <svg className={className + (onTurm ? " tippbar" : "")} viewBox={`0 0 ${breite} ${hoeheBild}`} aria-hidden="true">{teile}</svg>;
}
