import { type TurtleSeg, type TurtleState } from "../../../course/universes/turtle";

/**
 * Maße der Schildkrötenansicht (3D und 2D gleich): welcher Teil der Zeichenfläche zu sehen ist, wie viel Ufer rundherum bleibt und wo
 * die Schildkröte steht. Die Position der Schildkröte ist immer die SPITZE DES PINSELS. Sie läuft vor dem Pinsel her, so bleibt jede
 * gezeichnete Linie frei. Wird es vor ihr eng (Zaun, Bildrand), schwenkt der Pinsel an ihrer Seite vorbei nach vorn: Sie
 * selbst bleibt dadurch immer zu sehen.
 */
export interface Ausschnitt { minX: number; maxX: number; minY: number; maxY: number }
type Punkt = Pick<TurtleState, "x" | "y" | "lines">;

/** Umriss von Zielfigur, eigenen Linien, Zaun und Pinselspitze */
export function umriss(ziel: TurtleSeg[], s: Punkt, zaun?: number): Ausschnitt {
  const alle = [...ziel, ...s.lines];
  const rand = zaun === undefined ? [] : [-zaun, zaun];
  const xs = [s.x, ...rand, ...alle.flatMap((l) => [l.x1, l.x2])];
  const ys = [s.y, ...rand, ...alle.flatMap((l) => [l.y1, l.y2])];
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
}
/** Der Umriss, bei sehr kleinen Figuren auf eine Mindestgröße erweitert */
export function wunsch(a: Ausschnitt, mindest = 84): Ausschnitt {
  const [dx, dy] = [Math.max(0, mindest - (a.maxX - a.minX)) / 2, Math.max(0, mindest - (a.maxY - a.minY)) / 2];
  return { minX: a.minX - dx, maxX: a.maxX + dx, minY: a.minY - dy, maxY: a.maxY + dy };
}

/**
 * Ränder in Entwurfspunkten (dp, auf dem iPad 1 px): Ufer, Messlatten und Platz für die Schildkröte an der äußersten Ecke. Auf jeder
 * Seite passt die ganze Schildkröte (LAENGE) zwischen Ecke und Bildrand, oben kommt die Höhe des Kopfes dazu.
 */
export const RAND = { links: 22, rechts: 50, oben: 40, unten: 26, latteLinks: 49, latteUnten: 24, luft: 34, luftOben: 50, luftZaun: 38 };
/** So weit steht der Zaun außerhalb der Grenze (dp): Läuft der Pinsel auf der Grenze, passt der Panzer noch davor. */
export const ZAUN_ABSTAND = 33;
export interface Rahmen {
  /** px je dp */
  s: number;
  /** px je Schritt der Schildkröte */
  proSchritt: number;
  /** Schritte je dp: alles, was auf dem Schirm gleich groß bleiben soll, wird damit skaliert */
  dp: number;
  /** Mitte des sichtbaren Teils in Schritten (y nach oben) */
  mx: number;
  my: number;
  /** Sichtbarer Teil unter der Leiste in Schritten */
  breite: number;
  hoehe: number;
  /** Innere Sandfläche zwischen den Messlatten und dem Wasser */
  sand: Ausschnitt;
}
/**
 * `oben`: freizuhaltende Leiste in px. `stauch`: Verkürzung der Tiefe durch den Blick von schräg oben (2D: 1). `drin`: Ein Zaun hält die
 * Schildkröte im Umriss, oben braucht sie weniger Platz.
 */
export function rahmen(a: Ausschnitt, b: number, h: number, oben: number, stauch: number, drin = false): Rahmen {
  const frei = Math.max(h - oben, h * 0.35);
  const s = Math.min(1.7, Math.max(0.68, Math.min(b, frei * 1.15) / 540));
  const px = (v: number) => v * s;
  const luft = drin ? RAND.luftZaun : RAND.luft;
  const luftOben = drin ? luft : RAND.luftOben;
  const strand = drin ? 22 : RAND.oben;
  const [links, rechts] = [px(RAND.links + RAND.latteLinks + luft), px(RAND.rechts + luft)];
  const [hoch, tief] = [px(strand + luftOben), px(RAND.unten + RAND.latteUnten + luft)];
  const proSchritt = Math.min((b - links - rechts) / (a.maxX - a.minX), (frei - hoch - tief) / ((a.maxY - a.minY) * stauch));
  const [breite, hoehe] = [b / proSchritt, frei / (proSchritt * stauch)];
  const mx = (a.minX + a.maxX) / 2 + (rechts - links) / 2 / proSchritt;
  const my = (a.minY + a.maxY) / 2 + (hoch - tief) / 2 / (proSchritt * stauch);
  return {
    s, proSchritt, dp: s / proSchritt, mx, my, breite, hoehe,
    sand: {
      minX: mx - breite / 2 + px(RAND.links + RAND.latteLinks) / proSchritt,
      maxX: mx + breite / 2 - px(RAND.rechts) / proSchritt,
      minY: my - hoehe / 2 + px(RAND.unten + RAND.latteUnten) / (proSchritt * stauch),
      maxY: my + hoehe / 2 - px(strand) / (proSchritt * stauch),
    },
  };
}
/** Breite der Messlatten in dp */
export const LATTE = { links: RAND.latteLinks, unten: RAND.latteUnten };
/** Länge des Endstücks mit dem Achsennamen (dp): Es ragt über den Sand hinaus. */
export const KOPF = { hoch: 21, quer: 40 };

/** Länge der Schildkröte von der Pinselspitze bis zur Nase in dp */
export const LAENGE = 82;
/**
 * Winkel des Pinsels um die Schildkröte: π = hinter ihr (üblich), 0 = vor ihr (Nase am Zaun). `laenge`: Schildkröte samt Pinsel in
 * Schritten, `feld`: Hier soll sie ganz hineinpassen. Ist auch rechts kein Platz (Ecke), bleibt der Pinsel rechts vorn und sie selbst links davon.
 */
export function schwenk(x: number, y: number, blick: number, laenge: number, feld: Ausschnitt): number {
  const r = (blick * Math.PI) / 180;
  const platz = (dx: number, dy: number) => {
    const weit = (p: number, d: number, von: number, bis: number) => (Math.abs(d) < 1e-6 ? Infinity : ((d > 0 ? bis : von) - p) / d);
    return Math.max(0, Math.min(weit(x, dx, feld.minX, feld.maxX), weit(y, dy, feld.minY, feld.maxY)));
  };
  const vorn = Math.PI * Math.min(1, platz(Math.sin(r), Math.cos(r)) / laenge);
  const ecke = 0.75 * (1 - Math.min(1, platz(Math.cos(r), -Math.sin(r)) / (laenge * 0.45)));
  return Math.max(vorn, ecke);
}
/** Feld, in dem die Schildkröte bleibt: innerhalb des Zauns, falls es einen gibt, dazu der sichtbare Teil `sicht`, solange der Pinsel darin ist */
export function laufFeld(x: number, y: number, dp: number, zaun?: number, sicht?: Ausschnitt): Ausschnitt {
  const v = zaun === undefined ? Infinity : zaun + (ZAUN_ABSTAND - 5) * dp;
  const t = 16 * dp; // knapp am Bildrand zählt noch als drin
  const drin = sicht && x >= sicht.minX - t && x <= sicht.maxX + t && y >= sicht.minY - t && y <= sicht.maxY + t;
  return drin
    ? { minX: Math.max(-v, sicht.minX), maxX: Math.min(v, sicht.maxX), minY: Math.max(-v, sicht.minY), maxY: Math.min(v, sicht.maxY) }
    : { minX: -v, maxX: v, minY: -v, maxY: v };
}
/** Höhe des Kopfes im Bild (dp): So viel ragt die Schildkröte durch den schrägen Blick weiter nach oben. */
export const KOPFHOEHE = 9;
/** Breite der eigenen Linien in Schritten: 8 dp, bei winzigen Stufen schmaler, damit sie nicht zusammenlaufen */
export function strichbreite(ziel: TurtleSeg[], dp: number): number {
  const kurz = Math.min(...ziel.map((s) => Math.hypot(s.x2 - s.x1, s.y2 - s.y1)).filter((l) => l > 1e-6), Infinity);
  return Math.max(3 * dp, Math.min(8 * dp, kurz * 0.3));
}
/** Schrittweite der Zahlen auf den Messlatten: so eng, wie sie gut lesbar sind */
export const zahlenschritt = (proSchritt: number, s: number): number => (50 * proSchritt >= 40 * s ? 50 : 100);
/** Zahl mit echtem Minuszeichen */
export const zahl = (v: number): string => (v < 0 ? `−${-v}` : String(v));
