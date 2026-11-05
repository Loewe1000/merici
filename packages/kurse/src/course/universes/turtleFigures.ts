import { drawFigure, type FigurePen, type TurtleSetup } from "./turtle.ts";
import type { TurtleSeg } from "./turtle.ts";

/** Gemeinsame Hilfen für die Aufgaben der Zeichenschildkröte: Zielfiguren und Welten. */
export type Pen = FigurePen;

/** Reguläres Vieleck mit n Ecken, Seitenlänge `side`, nach rechts gedreht (Start und Ende: Eckpunkt, gleiche Richtung). */
export const polygonPath = (n: number, side: number) => (pen: Pen) => {
  for (let i = 0; i < n; i++) {
    pen.forward(side);
    pen.right(360 / n);
  }
};

export const figure = drawFigure;

/**
 * Die eine feste Welt einer Aufgabe: Die Schildkröte startet in der Mitte und schaut nach oben,
 * die Zielfigur liegt genau so, wie die Aufgabe sie beschreibt.
 */
export function fixed(
  target: TurtleSeg[],
  extra: Partial<TurtleSetup> = {},
): TurtleSetup[] {
  return [{ ...extra, target }];
}
