/**
 * Rückmeldungen der Bildkodierung (Pixelwand): Fehlerart und Hinweis einer falschen Antwort. Ob eine Antwort richtig ist,
 * entscheidet allein `pruefen.ts`; hier wird nur genauer gesagt, was schiefgelaufen ist. Die Hinweise nennen nie die Lösung
 * und nie ein einzelnes Pixel, nur Zeilen.
 */
import type { AufgabeB, AufgabeE, AufgabeF, AufgabeT, Pruefung } from "./aufgaben";
import { bildgroessePlan, stufenLuecken } from "./bildGeneratoren2";
import {
  bitsZuRaster,
  falscheZeilen,
  gleich,
  invertieren,
  nichtWeiss,
  rasterZuBits,
  spaltenweiseBits,
  spaltenweiseGemalt,
  type Raster,
} from "./raster";

const nein = (fehlercode: string, hinweis: string): Pruefung => ({ richtig: false, fehlercode, hinweis });

/** Satz über die falschen Zeilen: „Zeile 3 stimmt noch nicht.“, bei mehreren die Zahl und die erste */
function zeilenSatz(falsch: readonly number[]): string {
  if (falsch.length === 0) return "";
  if (falsch.length === 1) return `Zeile ${falsch[0] + 1} stimmt noch nicht.`;
  return `${falsch.length} Zeilen stimmen noch nicht. Die erste ist Zeile ${falsch[0] + 1}.`;
}

/**
 * Ist `ist` das Bild `soll` mit einem Pixel zu wenig oder zu viel ab einer Stelle (alle Pixel danach um eins verschoben)?
 * Das passiert, wenn man ein Pixel überspringt oder doppelt malt.
 */
function pixelVersatz(ist: readonly number[], soll: readonly number[]): boolean {
  const n = soll.length;
  const erste = ist.findIndex((w, i) => w !== soll[i]);
  if (erste < 0 || erste > n - 3) return false;
  const uebersprungen = ist.slice(erste, n - 1).every((w, k) => w === soll[erste + k + 1]);
  const doppelt = ist.slice(erste + 1).every((w, k) => w === soll[erste + k]);
  return uebersprungen || doppelt;
}

/** Zwei Bit je Pixel: Wer bei der zweiten Ziffer anfängt, liest lauter falsche Zweierblöcke */
function zweierblockVerrutscht(ist: readonly number[], r: Raster): boolean {
  if (r.bitProPixel !== 2) return false;
  const bits = rasterZuBits(r);
  const n = r.pixel.length;
  for (let i = 0; i < n - 1; i++) if (parseInt(bits.slice(2 * i + 1, 2 * i + 3), 2) !== ist[i]) return false;
  return !gleich(ist, r.pixel);
}

/** E · Bitfolge ausmalen */
export function pruefeRasterE(a: AufgabeE, pixel: readonly number[], basis: Pruefung): Pruefung {
  const r = a.raster;
  if (basis.richtig || !r) return basis;
  if (nichtWeiss(pixel) === 0) return nein("leer", "Male zuerst das Bild, dann prüfe.");
  const zwei = r.bitProPixel === 2;
  if (gleich(pixel, invertieren(r).pixel))
    return nein(
      "raster-vertauscht",
      zwei ? "00 ist weiß und 11 ist schwarz. Hast du hell und dunkel vertauscht?" : "Weiß ist 0 und schwarz ist 1. Hast du beides vertauscht?",
    );
  if (gleich(pixel, spaltenweiseGemalt(r).pixel))
    return nein("raster-spaltenweise", "Du hast die Folge senkrecht eingetragen. Lies sie Zeile für Zeile, von links nach rechts.");
  if (zweierblockVerrutscht(pixel, r))
    return nein("zweierblock-verrutscht", "Die Zweierblöcke sind verrutscht. Fange bei der ersten Ziffer an und nimm immer zwei Ziffern zusammen.");
  if (pixelVersatz(pixel, r.pixel))
    return nein("raster-versatz", `Ab einer Stelle passen die Zeilen nicht mehr. Zähle nach jeder Zeile genau ${r.breite} Pixel ab.`);
  return nein(zwei ? "stufe-falsch" : "bild-falsch", zeilenSatz(falscheZeilen(r, pixel)) || basis.hinweis || "Male das Bild noch einmal.");
}

/** T · Bild als Bitfolge aufschreiben (Eingabe: die Zeilenfelder, durch ein Leerzeichen verbunden) */
export function pruefeRasterT(a: AufgabeT, text: string, basis: Pruefung): Pruefung {
  if (basis.richtig || basis.fehlercode === "leer") return basis;
  const breite = a.eingabe.breite ?? 0;
  const zeilen = a.eingabe.zeilen ?? 0;
  const bpp = a.eingabe.bitProPixel ?? 1;
  const r = bitsZuRaster(a.erwartet[0] ?? "", breite, bpp);
  if (!r || !breite || !zeilen) return basis;
  const norm = text.replace(/\s+/g, "");
  if (/[^01]/.test(norm)) return nein("bit-zeichen", "Ein Bild besteht hier nur aus Nullen und Einsen. Schreibe keine anderen Zeichen.");
  const proZeile = breite * bpp;
  const soll = proZeile * zeilen;
  const teile = text.split(" ");
  if (teile.length === zeilen) {
    const k = teile.findIndex((t) => t.length !== proZeile);
    if (k >= 0)
      return nein(
        "laenge-falsch",
        `Zeile ${k + 1} hat ${teile[k].length} ${teile[k].length === 1 ? "Ziffer" : "Ziffern"}, es müssen ${proZeile} sein.${bpp === 2 ? " Jedes Pixel hat zwei Ziffern." : ""}`,
      );
  } else if (norm.length !== soll) {
    return nein(
      "laenge-falsch",
      `Das Bild hat ${breite} mal ${zeilen} Pixel${bpp === 2 ? ", jedes Pixel braucht zwei Ziffern" : ""}, also ${soll} Ziffern. Du hast ${norm.length} geschrieben.`,
    );
  }
  if (norm.length !== soll) return basis;
  if (norm === rasterZuBits(invertieren(r)))
    return nein(
      "raster-vertauscht",
      bpp === 2 ? "00 ist weiß und 11 ist schwarz. Hast du hell und dunkel vertauscht?" : "Weiß ist 0 und schwarz ist 1. Hast du beides vertauscht?",
    );
  if (norm === spaltenweiseBits(r))
    return nein("raster-spaltenweise", "Du hast das Bild senkrecht gelesen. Schreibe Zeile für Zeile, von links nach rechts.");
  if (bpp === 2 && norm === rasterZuBits({ ...r, pixel: r.pixel.map((w) => (w === 1 ? 2 : w === 2 ? 1 : w)) }))
    return nein("grautoene-vertauscht", "Hellgrau ist 01 und dunkelgrau ist 10. Hast du die beiden Grautöne vertauscht?");
  const sollZeilen = Array.from({ length: zeilen }, (_, k) => rasterZuBits(r).slice(k * proZeile, (k + 1) * proZeile));
  const istZeilen = Array.from({ length: zeilen }, (_, k) => norm.slice(k * proZeile, (k + 1) * proZeile));
  const falsch = sollZeilen.flatMap((s, k) => (s === istZeilen[k] ? [] : [k]));
  const richtige = zeilen - falsch.length;
  return nein(
    bpp === 2 ? "stufe-falsch" : "zeile-falsch",
    `Zeile ${falsch[0] + 1} stimmt noch nicht. ${richtige} von ${zeilen} Zeilen stimmen.`,
  );
}

/** B · Bildgröße: die typischen Denkfehler beim Rechnen (Summe, Bit je Pixel vergessen, Byte und Bit verwechselt) */
export function pruefeBildB(a: AufgabeB, antworten: readonly string[], basis: Pruefung): Pruefung {
  if (basis.richtig || basis.fehlercode !== "luecke-falsch") return basis;
  if (a.id === "bk2-stufen-und-bit") return pruefeStufenB(a, antworten, basis);
  if (a.id !== "bk3-bildgroesse-luecken") return basis;
  const zahl = (i: number): number => Number(String(antworten[i] ?? "").replace(/\s| /g, ""));
  const wert = (i: number): number => Number(String(a.loesung[i] ?? "").replace(/\s| /g, ""));
  const breite = wert(0);
  const hoehe = wert(1);
  const pixel = wert(2);
  const bit = wert(3);
  const mitByte = a.loesung.length > 4;
  const kopf = (basis.hinweis ?? "").replace(/ Lies den Satz noch einmal\.$/, "");
  const mit = (code: string, satz: string): Pruefung => nein(code, `${kopf} ${satz}`.trim());
  if (zahl(2) === breite + hoehe && pixel !== breite + hoehe)
    return mit("summe-statt-produkt", "Breite und Höhe werden multipliziert, nicht addiert.");
  if (bit !== pixel && antworten[3] !== undefined && zahl(3) === pixel)
    return mit("bit-pro-pixel-vergessen", `Jedes Pixel braucht ${bit / pixel} Bit. Das Bild braucht mehr Bit als Pixel.`);
  if (mitByte) {
    const byte = wert(4);
    if (zahl(4) === bit) return mit("byte-statt-bit", "Ein Byte sind 8 Bit. Teile die Zahl der Bit durch 8.");
    if (zahl(3) === byte) return mit("byte-statt-bit", "Das sind schon Byte. In dieser Lücke fehlen die Bit.");
  }
  return basis;
}

/** F · Welche Zeile stimmt nicht? Wer eine richtige Zeile antippt, sieht, dass sie zum Bild passt (ohne die Fehlerzeile zu verraten) */
export function pruefeRasterF(a: AufgabeF, gewaehlt: number | undefined, basis: Pruefung): Pruefung {
  if (basis.richtig || gewaehlt === undefined || a.fehlerCode !== "bildzeile-falsch") return basis;
  const zeile = a.tokens?.[gewaehlt];
  if (zeile === undefined || zeile !== a.richtig?.[gewaehlt]) return basis;
  return { ...basis, hinweis: `Zeile ${gewaehlt + 1} passt zum Bild: ${zeile}. Suche weiter.` };
}

/** bk2-stufen-und-bit: Bit und Stufen verwechselt, Bit mal 2 statt verdoppelt, Byte und Bit verwechselt */
function pruefeStufenB(a: AufgabeB, antworten: readonly string[], basis: Pruefung): Pruefung {
  const luecken = stufenLuecken(a.seed);
  const kopf = (basis.hinweis ?? "").replace(/ Lies den Satz noch einmal\.$/, "");
  const mit = (code: string, satz: string): Pruefung => nein(code, `${kopf} ${satz}`.trim());
  for (let i = 0; i < luecken.length; i++) {
    const l = luecken[i];
    const soll = a.loesung[i];
    const ist = antworten[i];
    if (!ist || ist === soll) continue;
    const zahl = Number(ist);
    const sollZahl = Number(soll);
    if (l.art === "wort") return mit("verdoppeln-falsch", "Was passiert mit der Zahl der Stufen, wenn ein Bit dazukommt?");
    if (!Number.isFinite(zahl)) continue;
    if (l.art === "stufen") {
      if (zahl === l.bit) return mit("bit-statt-stufen", `Lücke ${i + 1}: ${l.bit} ist die Zahl der Bit. Gefragt ist, wie viele Stufen es gibt.`);
      if (zahl === 2 * l.bit) return mit("bit-mal-zwei", `Lücke ${i + 1}: Nicht ${l.bit} mal 2. Jedes Bit mehr verdoppelt die Stufen.`);
      if (zahl === sollZahl / 2 || zahl === sollZahl * 2) return mit("einmal-falsch-verdoppelt", `Lücke ${i + 1}: Du hast einmal zu selten oder zu oft verdoppelt. Zähle die Bit noch einmal.`);
    } else if (l.art === "bit") {
      if (zahl === l.stufen) return mit("stufen-statt-bit", `Lücke ${i + 1}: Das ist die Zahl der Stufen. Gefragt ist, wie viele Bit ein Pixel dafür braucht.`);
    } else if (l.art === "byte") {
      if (zahl === l.bit) return mit("byte-statt-bit", `Lücke ${i + 1}: Das sind die Bit. Ein Byte sind 8 Bit.`);
    }
  }
  return basis;
}

/** bk3-bildgroesse-bits: Summe statt Produkt, Bit je Pixel vergessen, Bit und Byte verwechselt */
export function pruefeBildT(a: AufgabeT, text: string, basis: Pruefung): Pruefung {
  if (basis.richtig || basis.fehlercode === "leer" || a.id !== "bk3-bildgroesse-bits") return basis;
  const ist = Number(text.replace(/[.,;]+$/, "").replace(/[\s.  ]/g, ""));
  if (!Number.isFinite(ist) || text.trim() === "") return basis;
  const { breite, hoehe, bitProPixel, frage } = bildgroessePlan(a.seed);
  const pixel = breite * hoehe;
  const bit = pixel * bitProPixel;
  if (ist === breite + hoehe || ist === (breite + hoehe) * bitProPixel)
    return nein("summe-statt-produkt", "Breite und Höhe werden multipliziert, nicht addiert.");
  if (frage === "bit") {
    if (bitProPixel === 2 && ist === pixel) return nein("bit-pro-pixel-vergessen", "Das sind die Pixel. Jedes Pixel braucht 2 Bit, das Bild braucht mehr Bit als Pixel.");
    if (bitProPixel === 1 && ist === 2 * pixel) return nein("bit-pro-pixel-falsch", "Bei Schwarzweiß braucht jedes Pixel nur 1 Bit.");
    if (ist === bit / 8) return nein("byte-statt-bit", "Das sind schon Byte. Gefragt sind die Bit.");
  } else {
    if (ist === bit) return nein("byte-statt-bit", "Das sind die Bit. Ein Byte sind 8 Bit: Teile die Zahl der Bit durch 8.");
    if (ist === bit * 8) return nein("mal-statt-durch-acht", "Ein Byte sind 8 Bit, also gibt es weniger Byte als Bit. Teile durch 8, multipliziere nicht.");
  }
  return nein(basis.fehlercode ?? "inhalt-falsch", "Rechne noch einmal: erst die Pixel, dann die Bit.");
}
