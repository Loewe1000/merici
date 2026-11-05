/**
 * Bilder aus Pixeln (Unterkapitel Bildkodierung): Datenform und reine Hilfsfunktionen, ohne React.
 * Zählweise wie im Unterricht: weiß = 0, schwarz = 1; bei zwei Bit je Pixel weiß 00, hellgrau 01, dunkelgrau 10, schwarz 11.
 */

/** Ein Bild aus Pixeln. `pixel` läuft zeilenweise von links oben nach rechts unten. Jeder Wert liegt in 0 bis 2^bitProPixel − 1; 0 ist weiß. */
export interface Raster {
  breite: number;
  hoehe: number;
  bitProPixel: 1 | 2;
  pixel: readonly number[];
}

/** Namen der Stufen bei zwei Bit, in der Reihenfolge der Werte 0 bis 3 */
export const STUFEN_NAMEN = ["weiß", "hellgrau", "dunkelgrau", "schwarz"] as const;

/** Größter Wert eines Pixels */
export const maxWert = (bitProPixel: 1 | 2): number => (bitProPixel === 1 ? 1 : 3);

/** Die Bits eines Pixels als Text (ein Bit: „0“ oder „1“; zwei Bit: „00“ bis „11“) */
export const pixelBits = (wert: number, bitProPixel: 1 | 2): string => wert.toString(2).padStart(bitProPixel, "0");

/** Die Bitfolge des ganzen Bildes, Zeile für Zeile, ohne Leerzeichen */
export const rasterZuBits = (r: Raster): string => r.pixel.map((w) => pixelBits(w, r.bitProPixel)).join("");

/** Die Bitfolge je Zeile */
export function rasterZeilen(r: Raster): string[] {
  return Array.from({ length: r.hoehe }, (_, zeile) =>
    r.pixel
      .slice(zeile * r.breite, (zeile + 1) * r.breite)
      .map((w) => pixelBits(w, r.bitProPixel))
      .join(""),
  );
}

/** Aus einer Bitfolge und der Breite ein Bild machen; `null`, wenn die Länge nicht aufgeht oder ein anderes Zeichen als 0 und 1 vorkommt */
export function bitsZuRaster(bits: string, breite: number, bitProPixel: 1 | 2): Raster | null {
  if (!/^[01]+$/.test(bits) || breite < 1) return null;
  const proZeile = breite * bitProPixel;
  if (bits.length % proZeile !== 0) return null;
  const pixel: number[] = [];
  for (let i = 0; i < bits.length; i += bitProPixel) pixel.push(parseInt(bits.slice(i, i + bitProPixel), 2));
  return { breite, hoehe: bits.length / proZeile, bitProPixel, pixel };
}

/** Dieselbe Bitfolge mit einer anderen Breite gelesen (für die falschen Antworten bei „Breite wählen“) */
export const lesenMitBreite = (bits: string, breite: number, bitProPixel: 1 | 2): Raster | null => bitsZuRaster(bits, breite, bitProPixel);

/** Links und rechts vertauscht */
export function spiegeln(r: Raster): Raster {
  const pixel: number[] = [];
  for (let z = 0; z < r.hoehe; z++) for (let s = r.breite - 1; s >= 0; s--) pixel.push(r.pixel[z * r.breite + s]);
  return { ...r, pixel };
}

/** Hell und dunkel vertauscht (weiß wird schwarz, bei zwei Bit auch hellgrau und dunkelgrau) */
export function invertieren(r: Raster): Raster {
  const m = maxWert(r.bitProPixel);
  return { ...r, pixel: r.pixel.map((w) => m - w) };
}

/**
 * Das Bild, das entsteht, wenn man die Bitfolge von `r` Spalte für Spalte statt Zeile für Zeile einträgt
 * (Fehler beim Ausmalen). Es hat dieselbe Form wie `r`.
 */
export function spaltenweiseGemalt(r: Raster): Raster {
  const pixel = new Array<number>(r.pixel.length).fill(0);
  r.pixel.forEach((w, k) => {
    const spalte = Math.floor(k / r.hoehe);
    const zeile = k % r.hoehe;
    pixel[zeile * r.breite + spalte] = w;
  });
  return { ...r, pixel };
}

/** Die Bitfolge, die entsteht, wenn man das Bild Spalte für Spalte statt Zeile für Zeile abliest (Fehler beim Aufschreiben) */
export function spaltenweiseBits(r: Raster): string {
  const teile: string[] = [];
  for (let s = 0; s < r.breite; s++) for (let z = 0; z < r.hoehe; z++) teile.push(pixelBits(r.pixel[z * r.breite + s], r.bitProPixel));
  return teile.join("");
}

/** Zeilennummern (ab 0), in denen `pixel` vom Bild abweicht */
export function falscheZeilen(r: Raster, pixel: readonly number[]): number[] {
  const falsch: number[] = [];
  for (let z = 0; z < r.hoehe; z++) {
    for (let s = 0; s < r.breite; s++) {
      if (pixel[z * r.breite + s] !== r.pixel[z * r.breite + s]) {
        falsch.push(z);
        break;
      }
    }
  }
  return falsch;
}

/** Zwei Wertelisten gleich? */
export const gleich = (a: readonly number[], b: readonly number[]): boolean => a.length === b.length && a.every((w, i) => w === b[i]);

/** Wie viele Pixel nicht weiß sind */
export const nichtWeiss = (pixel: readonly number[]): number => pixel.filter((w) => w !== 0).length;

/** Ein leeres (weißes) Bild gleicher Form */
export const leeresPixelFeld = (r: Pick<Raster, "breite" | "hoehe">): number[] => new Array<number>(r.breite * r.hoehe).fill(0);
