/**
 * Rückmeldungen der Farb-Übungen aus Welle 3: „Wie viele Farben gibt es?“ (RG1), „Drei Bit für ein Pixel“ (RG1) und
 * „Grau als Hex-Code“ (RG3). Ob eine Antwort richtig ist, entscheidet allein pruefen.ts; hier werden nur Fehlercode und
 * Hinweis einer falschen Antwort genauer.
 */
import { anzahlTHinweis } from "./anzahlHilfe";
import type { AufgabeT, AufgabeZ, Karte, Pruefung } from "./aufgaben";

const falsch = (fehlercode: string, hinweis: string): Pruefung => ({ richtig: false, fehlercode, hinweis });

/** rg1-wie-viele-farben: addiert, nur eine oder zwei Lampen gezählt, Stufe 0 vergessen; sonst die Hinweise der Muster-Übungen */
export function farbenZaehlenHinweis(a: AufgabeT, eingabe: string, basis: Pruefung): Pruefung {
  if (basis.richtig || basis.fehlercode === "leer") return basis;
  const text = String(eingabe ?? "").replace(/[.,;]+$/, "").replace(/[\s.  ]/g, "");
  if (/^\d{1,15}$/.test(text)) {
    const ist = Number(text);
    const soll = Number(a.erwartet[0]);
    const s = Math.round(Math.cbrt(soll));
    if (ist === 3 * s || ist === s + s + s)
      return falsch("farben-addiert", "Jede Stufe einer Lampe lässt sich mit jeder Stufe der anderen mischen. Da wird multipliziert, nicht addiert.");
    if (ist === s) return falsch("nur-eine-lampe", "Das sind die Stufen einer Lampe. Wie viele Farben gibt es mit allen drei?");
    if (ist === s * s) return falsch("nur-zwei-lampen", "Das sind die Farben von zwei Lampen. Die dritte Lampe kommt noch dazu.");
    if (ist === (s - 1) ** 3 || ist === s - 1)
      return falsch("stufe-null-vergessen", "Die Stufe 0 zählt mit. Von 0 bis zur höchsten Zahl ist es eine Stufe mehr, als die höchste Zahl sagt.");
  }
  return anzahlTHinweis(a, eingabe, basis);
}

/** Welche drei Lampen eine Karte meint: Farbfläche oder Bitgruppe als „101“ */
function kartenBits(karte: Karte | undefined): string | undefined {
  if (!karte) return undefined;
  if (karte.anzeige.art === "text") return karte.anzeige.text;
  if (karte.anzeige.art === "farbe") return karte.anzeige.rgb.map((w) => (w > 0 ? "1" : "0")).join("");
  return undefined;
}

/** rg1-drei-bit-pixel: Sind Rot und Blau gedreht (Reihenfolge Blau, Grün, Rot gelesen), bekommt das Kind den Hinweis zur Reihenfolge. */
export function dreiBitZHinweis(a: AufgabeZ, paare: Readonly<Record<string, string>>, basis: Pruefung): Pruefung {
  if (basis.richtig || a.id !== "rg1-drei-bit-pixel" || !a.links.every((k) => paare[k.id])) return basis;
  const gedreht = (bits: string): string => [...bits].reverse().join("");
  let verschieden = 0;
  for (const links of a.links) {
    const l = kartenBits(links);
    const r = kartenBits(a.rechts.find((k) => k.id === paare[links.id]));
    if (!l || !r) return basis;
    if (r !== l && r !== gedreht(l)) return basis;
    if (r !== l) verschieden++;
  }
  if (verschieden === 0) return basis;
  return falsch("bits-rueckwaerts", "Prüfe die Reihenfolge der Lampen: Rot steht links.");
}

/** rg3-grau-als-hex: ein Block, zwei Blöcke, Dezimalzahlen hintereinander, Ziffern vertauscht, Blöcke ungleich */
export function grauHexHinweis(a: AufgabeT, eingabe: string, basis: Pruefung): Pruefung {
  if (basis.richtig || basis.fehlercode === "leer") return basis;
  const ist = String(eingabe ?? "").replace(/\s+/g, "").replace(/^(0[xX]|#)(?=.)/, "").toUpperCase();
  const soll = a.erwartet[0].replace(/^#/, "").toUpperCase();
  const block = soll.slice(0, 2);
  const wert = parseInt(block, 16);
  const dreimal = (b: string): string => b.repeat(3);
  if (ist === block || ist === block + block)
    return falsch("block-nur-einmal", "Ein Hex-Code hat drei Blöcke. Grau hat dreimal denselben.");
  if (/^\d+$/.test(ist) && ist.length > 2 && (ist === dreimal(String(wert)) || ist === String(wert)))
    return falsch("block-dezimal", "Hex-Zeichen sind 0 bis F. Schreibe nicht die Dezimalzahl, sondern den Hex-Block.");
  if (/^[0-9A-F]{6}$/.test(ist)) {
    const blocks = [ist.slice(0, 2), ist.slice(2, 4), ist.slice(4, 6)];
    if (new Set(blocks).size > 1)
      return falsch("grau-bloecke-ungleich", "Bei Grau sind alle drei Blöcke gleich, denn Rot, Grün und Blau haben dieselbe Zahl.");
    if (block[0] !== block[1] && blocks[0] === block[1] + block[0])
      return falsch("ziffern-vertauscht", "Welche Ziffer zählt 16-mal? Die steht links.");
    const stimmen = [0, 1].filter((i) => blocks[0][i] === block[i]).length;
    return falsch(
      "block-falsch",
      stimmen === 1
        ? "Die drei Blöcke sind gleich, das stimmt. Eine der beiden Ziffern im Block stimmt schon. Rechne die andere noch einmal nach."
        : "Die drei Blöcke sind gleich, das stimmt. Rechne den Block noch einmal: Die Zahl geteilt durch 16 gibt die linke Ziffer und den Rest.",
    );
  }
  return basis;
}
