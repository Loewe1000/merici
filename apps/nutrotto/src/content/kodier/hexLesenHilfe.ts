/**
 * Rückmeldungen für die Hex-Übungen der Welle 1: Hex nach dezimal (hx3-hex-stellenwerte, hx3-hex-nach-dezimal), der
 * Hex-Farbcode zurückgerechnet (rg3-hex-zurueckrechnen) und Binär nach Hex (hx1-bits-nach-hex). Wie hexPruefen.ts
 * verbessern die Funktionen nur die Rückmeldung eines Fehlversuchs; ob eine Antwort richtig ist, entscheidet allein
 * pruefen.ts. Die Hinweise nennen nie die Lösung. Die Fehlercodes stehen mit Stichwort in TAGS (zusammenfassung.ts).
 */
import type { AufgabeR, AufgabeT, Pruefung } from "./aufgaben";
import type { Eingaben } from "./zusammenfassung";
import { ZIFFERN } from "./zahlen";

const sauber = (text: string): string => String(text ?? "").trim().replace(/\s+/g, "").toUpperCase();
const ohnePraefix = (text: string): string => text.replace(/^(0X|#)(?=.)/, "");
const ohneNullen = (text: string): string => text.replace(/^0+(?=.)/, "");
const nein = (fehlercode: string, hinweis: string): Pruefung => ({ richtig: false, fehlercode, hinweis });
const zahlVon = (text: string): number => (/^\d+$/.test(sauber(text)) ? Number(sauber(text)) : NaN);

/**
 * Hex-Stellenwerttabelle (R, art „stellen“, Basis 16, Modus „lesen“): verfeinert die Fehlerarten der Grundprüfung.
 * - Beitrag mit 10 statt 16 gerechnet (`mal-zehn`)
 * - Summe: die Zahlen hintereinander geschrieben (`summe-hintereinander`) oder größer als 255 (`summe-zu-gross`)
 */
export function hexLesenDiagnose(a: AufgabeR, e: Eingaben, basis: Pruefung): Pruefung {
  if (basis.richtig || a.zahl === undefined || a.basis !== 16 || a.modus !== "lesen") return basis;
  const werte = e.stellenWerte ?? [];
  const n = [0, 1, 2, 3].map((i) => zahlVon(werte[i] ?? ""));
  if (basis.fehlercode === "beitrag-falsch" && n[0] > 1 && n[1] === n[0] * 10)
    return nein("mal-zehn", "Hex hat 16 Ziffern. Deshalb zählt die linke Stelle 16 mal, nicht 10 mal.");
  if (basis.fehlercode === "summe-falsch") {
    const summe = sauber(e.stellenSumme ?? "");
    if (summe === `${n[0]}${n[2]}` || summe === `${n[1]}${n[3]}`)
      return nein("summe-hintereinander", "Die Zahlen werden nicht hintereinander geschrieben, sondern addiert. Addiere die beiden Beiträge.");
    if (Number(summe) > 255)
      return nein("summe-zu-gross", "Zwei Hex-Ziffern ergeben höchstens 255 (FF). Addiere die beiden Beiträge noch einmal.");
  }
  return basis;
}

/**
 * hx3-hex-nach-dezimal (T, Zahl): Ein Fehler, der aus einem typischen Denkfehler entsteht, bekommt seinen Hinweis. Die
 * Länge der Zahl wird nicht genannt (sie verriete das Ergebnis).
 */
export function hexNachDezimal(a: AufgabeT, eingabe: string, basis: Pruefung): Pruefung {
  if (basis.richtig || basis.fehlercode === "leer") return basis;
  const hex = a.reiz[0]?.art === "text" ? sauber(a.reiz[0].text) : "";
  if (!/^[0-9A-F]{2}$/.test(hex)) return basis;
  const l = parseInt(hex[0], 16);
  const r = parseInt(hex[1], 16);
  const soll = l * 16 + r;
  const text = ohnePraefix(sauber(eingabe)).replace(/[.,;]+$/, "");
  const mitBuchstaben = /[A-F]/.test(hex);
  // Das Byte selbst abgeschrieben (auch „95“ bei einem Byte ohne Buchstaben) oder andere Hex-Ziffern
  if ((text === hex && String(soll) !== hex) || (/[A-F]/.test(text) && /^[0-9A-F]+$/.test(text)))
    return nein(
      "hex-abgeschrieben",
      mitBuchstaben
        ? "Das ist das Hex-Byte selbst. Gesucht ist die Dezimalzahl."
        : "Das sieht aus wie das Hex-Byte selbst. Gesucht ist die Dezimalzahl. Die linke Ziffer zählt 16 mal, nicht 10 mal.",
    );
  if (!/^\d+$/.test(text)) return basis;
  const n = Number(text);
  if (n === l + r) return nein("quersumme", "Du hast die beiden Ziffernwerte nur addiert. Die linke Ziffer zählt 16 mal.");
  if (l !== r && n === r * 16 + l) return nein("ziffern-vertauscht", "Hast du die Ziffern vertauscht? Die linke steht an der 16er-Stelle.");
  if (text === `${l}${r}` && mitBuchstaben)
    return nein("werte-nebeneinander", "Du hast die Werte der Ziffern nebeneinander geschrieben. Rechne links mal 16 und addiere rechts.");
  if (r !== 0 && n === l * 16) return nein("nur-links", "Dir fehlt noch der Beitrag der rechten Ziffer.");
  if (n === l * 10 + r) return nein("mal-zehn", "Hex hat 16 Ziffern. Deshalb zählt die linke Stelle 16 mal, nicht 10 mal.");
  if ([1, -1, 16, -16].includes(n - soll)) return nein("ziffernwert-daneben", "Fast. Ein Ziffernwert ist um eins daneben. Prüfe die Werte in der Tafel.");
  if (n > 255) return nein("zu-gross", "Ein Hex-Byte mit zwei Ziffern ist höchstens 255 (FF). Rechne noch einmal nach.");
  return basis;
}

/**
 * hx1-bits-nach-hex (T, Hex): acht Bit als zwei Hex-Ziffern. Fehlerarten: Bits abgeschrieben, Blockwerte nebeneinander,
 * Blöcke vertauscht, ein Block rückwärts gelesen, führende Null fehlt, ein Block oder beide Blöcke falsch.
 */
export function bitsNachHex(a: AufgabeT, eingabe: string, basis: Pruefung): Pruefung {
  if (basis.richtig || basis.fehlercode === "leer") return basis;
  const reiz = a.reiz[0]?.art === "text" ? sauber(a.reiz[0].text) : "";
  const soll = sauber(a.erwartet[0] ?? "");
  if (!/^[01]{8}$/.test(reiz) || soll.length !== 2) return basis;
  const bloecke = [reiz.slice(0, 4), reiz.slice(4)];
  const werte = bloecke.map((b) => parseInt(b, 2));
  const text = ohnePraefix(sauber(eingabe));
  if (/^(0B)?[01]{8}$/.test(text))
    return nein("noch-bits", "Das sind die Bits. Gesucht sind zwei Hex-Ziffern, für jeden Viererblock eine.");
  if (text === `${werte[0]}${werte[1]}` && text !== soll)
    return nein("blockwerte-dezimal", "Du hast die Werte der Blöcke nebeneinander geschrieben. Ab 10 steht ein Buchstabe, eine Hex-Ziffer ist ein einziges Zeichen.");
  if (/[^0-9A-F]/.test(text)) return nein("hex-zeichen", "Im Hex-System gibt es nur die Ziffern 0 bis 9 und die Buchstaben A bis F. Schreibe jede Stelle als ein Zeichen.");
  if (text.length === 1 && ohneNullen(soll) === text)
    return nein("stelle-fehlt", "Ein Hex-Byte hat zwei Ziffern, auch mit führender Null. Setze eine 0 davor.");
  if (text.length !== 2) return basis;
  if (soll[0] !== soll[1] && text === `${soll[1]}${soll[0]}`)
    return nein("bloecke-vertauscht", "Die beiden Ziffern stehen vertauscht. Der linke Block ergibt die linke Ziffer.");
  const gespiegelt = bloecke.map((b) => ZIFFERN[parseInt([...b].reverse().join(""), 2)]);
  const rueckwaerts = [0, 1].filter((i) => text[i] !== soll[i] && text[i] === gespiegelt[i]);
  if (rueckwaerts.length)
    return nein(
      "block-gespiegelt",
      `Der ${rueckwaerts[0] === 0 ? "linke" : "rechte"} Block ist rückwärts gelesen. Der größte Stellenwert 8 steht links.`,
    );
  const falsch = [0, 1].filter((i) => text[i] !== soll[i]);
  if (falsch.length === 2)
    return nein("beide-bloecke-falsch", "Beide Blöcke stimmen noch nicht. Addiere in jedem Block die Stellenwerte 8, 4, 2 und 1 der Einsen.");
  const [seite, andere] = falsch[0] === 0 ? ["linke", "rechte"] : ["rechte", "linke"];
  return nein(
    falsch[0] === 0 ? "linker-block-falsch" : "rechter-block-falsch",
    `Der ${andere} Block stimmt, der ${seite} noch nicht. Addiere seine Stellenwerte noch einmal.`,
  );
}
