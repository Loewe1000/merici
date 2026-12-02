/**
 * Rückmeldung für die Eintippübungen mit ASCII und Hex: ck3-hex-wort-lesen (Hex-Bytes mit der Tafel lesen),
 * ck3-hex-gross-klein (Groß und klein in Hex) und ck3-hex-text-schreiben (Text in Hex-Bytes schreiben).
 * `asciiHexHinweis` wird von `ckTHinweis` (unbekannteHilfen.ts) zuerst gefragt und kennt nur diese drei Übungen.
 * Ob die Antwort richtig ist, entscheidet weiter `pruefeT`; hier wird nur die Rückmeldung zu falschen Antworten besser.
 * Eine Ausnahme: Bei ck3-hex-wort-lesen ist ein fehlendes Leerzeichen (20) nicht richtig, obwohl `pruefeT` Leerzeichen ignoriert.
 * Dazu die kleinen Helfer, die auch die Generatoren (asciiHexGeneratoren.ts) nutzen: das Hex-Byte eines Zeichens und die
 * Bytes eines Textes. Alles ist Kodierung: Die Tafel ist öffentlich, es ist kein Schlüssel nötig.
 */
import type { AufgabeT, Pruefung } from "./aufgaben";
import { zuBasis } from "./zahlen";

/** Das Hex-Byte eines ASCII-Zeichens: immer zwei Ziffern, Großbuchstaben (H wird 48) */
export const hexByte = (zeichen: string): string => zuBasis(zeichen.charCodeAt(0), 16, 2);

/** Die Bytes eines Textes, Zeichen für Zeichen (nur ASCII) */
export const bytesVon = (text: string): string[] => [...text].map(hexByte);

/** Der Zeilenumbruch ist in allen Aufgaben LF, das Byte 0A */
export const ZEILENUMBRUCH = "0A";

const nein = (fehlercode: string, hinweis: string): Pruefung => ({ richtig: false, fehlercode, hinweis });
const text0 = (a: AufgabeT): string => (a.reiz[0]?.art === "text" ? a.reiz[0].text : "");
/** Eingabe vereinheitlicht: Großbuchstaben, Leerzeichen am Rand weg, mehrere Leerzeichen zu einem */
const sauber = (text: string): string => String(text ?? "").trim().replace(/\s+/g, " ").toUpperCase();
const wert = (byte: string): number => parseInt(byte, 16);
const hex2 = (n: number): string => (Number.isInteger(n) && n >= 0 && n <= 255 ? zuBasis(n, 16, 2) : "");
const istByte = (t: string): boolean => /^[0-9A-F]{2}$/.test(t);

/** Eingabe als Bytes: durch Leerzeichen getrennt; ohne Leerzeichen und mit gerader Länge in Zweierpäckchen zerlegt */
function bytesAusEingabe(eingabe: string): string[] {
  const teile = sauber(eingabe).split(" ").filter(Boolean);
  if (teile.length === 1 && teile[0].length > 2 && teile[0].length % 2 === 0) return teile[0].match(/../g) ?? teile;
  return teile;
}

/** ck3-hex-wort-lesen: Reiz „Bytes: 48 61 6C 6C 6F“, Antwort ist das Wort (oder beide Wörter mit Leerzeichen). */
function wortLesen(a: AufgabeT, eingabe: string, basis: Pruefung): Pruefung | null {
  const bytes = /^Bytes: ([0-9A-F]{2}(?: [0-9A-F]{2})*)$/.exec(text0(a).trim())?.[1].split(" ");
  if (!bytes) return null;
  const soll = sauber(String(a.erwartet[0] ?? ""));
  const ist = sauber(eingabe);
  const n = bytes.length;
  // `pruefeT` ignoriert Leerzeichen. Hier gehört das Leerzeichen (20) zur Nachricht.
  if (basis.richtig) {
    if (ist === soll || !soll.includes(" ")) return basis;
    return nein("ascii-leerzeichen-vergessen", "Die Zeichen stimmen. 20 ist ein Leerzeichen und gehört zur Nachricht. Tippe es zwischen die beiden Wörter.");
  }
  if (!ist) return basis;
  if (ist.replace(/ /g, "") === bytes.join(""))
    return nein("nummern-abgeschrieben", "Das sind noch die Bytes. Suche jedes Byte in der Tafel und schreibe das Zeichen darüber auf.");
  const sollZ = [...soll];
  const istZ = [...ist];
  if (istZ.length !== sollZ.length) {
    if (soll.includes(" ") && !ist.includes(" ") && istZ.length === sollZ.length - 1)
      return nein("ascii-leerzeichen-vergessen", "In den Bytes steht 20. Das ist ein Leerzeichen und gehört zur Nachricht. Tippe es an der richtigen Stelle ein.");
    return nein("laenge-falsch", `Zu den ${n} Bytes gehören ${n} Zeichen, ein Leerzeichen zählt mit. Du hast ${istZ.length} getippt.`);
  }
  const falsche = sollZ.map((_, i) => i).filter((i) => istZ[i] !== sollZ[i]);
  if (!falsche.length) return basis;
  const richtige = n - falsche.length;
  // Ein Byte aus Ziffern wie eine Dezimalzahl gelesen: 48 dezimal ist die „0“, in Hex ist 48 das H
  if (falsche.every((i) => /^\d{2}$/.test(bytes[i]) && istZ[i] === String.fromCharCode(parseInt(bytes[i], 10)).toUpperCase()))
    return nein("hex-als-dezimal-gelesen", "Du hast ein Byte wie eine Dezimalnummer gelesen. 48 in Hex ist nicht 48 dezimal. Suche das Byte in der Hex-Tafel.");
  if (falsche.every((i) => Math.abs(istZ[i].charCodeAt(0) - sollZ[i].charCodeAt(0)) === 1))
    return nein("ascii-nachbar", `${richtige} von ${n} Zeichen stimmen. Bei den falschen bist du in der Tafel neben dem richtigen Feld gelandet. Lies das Byte genau ab.`);
  return basis;
}

/** ck3-hex-gross-klein: ein Byte umrechnen (Reiz „Zeichen K, Byte 4B“) oder ein ganzes Wort klein schreiben (Reiz „Bytes: …“). */
function grossKlein(a: AufgabeT, eingabe: string, basis: Pruefung): Pruefung | null {
  if (basis.richtig || basis.fehlercode === "leer") return basis;
  const reiz = text0(a).trim();
  const einzeln = /^Zeichen (.), Byte ([0-9A-F]{2})$/.exec(reiz);
  const folge = /^Bytes: ([0-9A-F]{2}(?: [0-9A-F]{2})*)$/.exec(reiz)?.[1].split(" ");
  const soll = sauber(String(a.erwartet[0] ?? ""));
  if (einzeln) {
    const gegeben = einzeln[2];
    const ist = sauber(eingabe).replace(/ /g, "").replace(/^(0X|#)(?=.)/, "");
    const g = wert(gegeben);
    const z = wert(soll);
    const hoch = z > g;
    if (!ist) return basis;
    // Eine einzelne Hex-Ziffer A bis F ist ein Zeichen nur dann, wenn es das Zeichen der Aufgabe ist
    if (/^[A-Z]$/.test(ist) && (!/^[A-F]$/.test(ist) || ist === einzeln[1].toUpperCase()))
      return nein("zeichen-statt-hex", "Gesucht ist das Byte aus zwei Hex-Ziffern, nicht das Zeichen selbst.");
    if (/^\d+$/.test(ist) && Number(ist) === z)
      return nein("noch-dezimal", "Das ist die Dezimalzahl. Hier ist ein Hex-Byte gefragt: zwei Ziffern aus 0 bis 9 und A bis F.");
    if (ist === gegeben)
      return nein("differenz-vergessen", "Das ist das Byte, das schon dasteht. Der andere Buchstabe hat ein anderes Byte. Der Unterschied ist 20 in Hex.");
    if (ist === hex2(g + (hoch ? 0x32 : -0x32)))
      return nein("differenz-dezimal", "Du hast 32 gerechnet, aber das sind dezimale Zahlen. In Hex ist der Unterschied 20, denn 20 hex sind 2 mal 16, also 32 dezimal.");
    if (ist === hex2(g + (hoch ? -0x20 : 0x20)))
      return nein("differenz-richtung", "Beim kleinen Buchstaben wird die Zahl größer, beim großen kleiner. Prüfe die Richtung.");
    if (soll[0] !== soll[1] && ist === `${soll[1]}${soll[0]}`)
      return nein("hex-ziffern-vertauscht", "Die beiden Ziffern stehen vertauscht. Die linke Ziffer ändert sich, die rechte bleibt.");
    if (istByte(ist) && Math.abs(wert(ist) - z) === 1)
      return nein("ascii-nachbar", "Das Byte ist um 1 daneben. Der Unterschied zwischen groß und klein ist 20 in Hex, die linke Ziffer ändert sich um 2.");
    return basis;
  }
  if (folge) {
    const tokens = bytesAusEingabe(eingabe);
    const ohne = tokens.join("");
    const wort = folge.map((b) => String.fromCharCode(wert(b))).join("").toUpperCase();
    if (!ohne) return basis;
    if (ohne === wort) return nein("zeichen-statt-hex", "Gesucht sind die Bytes aus zwei Hex-Ziffern, nicht die Zeichen selbst.");
    if (ohne === folge.join("")) return nein("differenz-vergessen", "Das sind die Bytes, die schon dastehen. Das Wort soll ganz klein sein: Bei einem großen Buchstaben ändert sich das Byte um 20 in Hex.");
    if (tokens.length === folge.length && tokens.every((t, i) => t === hex2(wert(folge[i]) + 0x20)))
      return nein("differenz-bei-allen", "Nur große Buchstaben bekommen 20 dazu. Die anderen sind schon klein.");
    const sollTokens = soll.split(" ");
    if (tokens.length === sollTokens.length && tokens.every((t, i) => /^\d+$/.test(t) && Number(t) === wert(sollTokens[i])))
      return nein("noch-dezimal", "Das sind Dezimalzahlen. Hier sind Hex-Bytes gefragt: zwei Ziffern aus 0 bis 9 und A bis F.");
    if (tokens.length !== folge.length)
      return nein("zahlenanzahl-falsch", `Du brauchst alle ${folge.length} Bytes des Wortes, für jeden Buchstaben eins.`);
  }
  return basis;
}

/** ck3-hex-text-schreiben: Reiz „Wort: Hund“ (ohne Zeilenumbruch) oder „Zeile: Hund Maus“ (mit 0A am Ende). */
function textSchreiben(a: AufgabeT, eingabe: string, basis: Pruefung): Pruefung | null {
  if (basis.richtig || basis.fehlercode === "leer") return basis;
  const m = /^(Wort|Zeile): ([A-Za-z !,.:?-]+)$/.exec(text0(a).trim());
  if (!m) return null;
  const mitUmbruch = m[1] === "Zeile";
  const text = m[2];
  const soll = [...bytesVon(text), ...(mitUmbruch ? [ZEILENUMBRUCH] : [])];
  const tokens = bytesAusEingabe(eingabe);
  if (!tokens.length) return basis;
  const gleich = (x: readonly string[], y: readonly string[]) => x.length === y.length && x.every((t, i) => t === y[i]);
  const n = soll.length;
  if (tokens.join("") === text.replace(/ /g, "").toUpperCase())
    return nein("wort-abgeschrieben", "Das ist noch das Wort selbst. Suche jedes Zeichen in der Tafel und schreibe sein Byte auf.");
  const dezimal = [...text].map((c) => String(c.charCodeAt(0)));
  if (mitUmbruch) dezimal.push("10");
  if (tokens.every((t, i) => i < dezimal.length && t === dezimal[i]) && tokens.length >= Math.min(2, dezimal.length))
    return nein("noch-dezimal", "Das sind Dezimalnummern. Hier sind Hex-Bytes gefragt: zwei Ziffern aus 0 bis 9 und A bis F. Die Tafel zeigt sie.");
  if (mitUmbruch && gleich(tokens, soll.slice(0, -1)))
    return nein("zeilenumbruch-vergessen", "Die Bytes der Zeichen stimmen. Am Ende der Zeile steht noch der Zeilenumbruch mit dem Byte 0A.");
  if (text.includes(" ") && gleich(tokens, soll.filter((b) => b !== "20")))
    return nein("ascii-leerzeichen-vergessen", "Die Bytes stimmen. Zwischen den Wörtern fehlt 20, das Byte des Leerzeichens.");
  if (tokens.length !== n)
    return nein("zahlenanzahl-falsch", "Du brauchst für jedes Zeichen ein Byte. Prüfe, ob Leerzeichen und Zeilenumbruch dabei sind.");
  const falsche = soll.map((_, i) => i).filter((i) => tokens[i] !== soll[i]);
  if (!falsche.length) return basis;
  const umgekehrt = (b: string) => [...b].reverse().join("");
  const wertAbstand = (i: number) => (istByte(tokens[i]) ? Math.abs(wert(tokens[i]) - wert(soll[i])) : -1);
  if (falsche.every((i) => soll[i][0] !== soll[i][1] && tokens[i] === umgekehrt(soll[i])))
    return nein("hex-ziffern-vertauscht", "Bei einem Byte stehen die Ziffern vertauscht. Die linke Ziffer kommt zuerst.");
  if (falsche.every((i) => wertAbstand(i) === 0x20))
    return nein("gross-klein", "Ein Byte ist um 20 daneben: Große Buchstaben haben links 4 oder 5, kleine 6 oder 7.");
  if (falsche.every((i) => wertAbstand(i) === 1))
    return nein("ascii-nachbar", `${n - falsche.length} von ${n} Bytes stimmen. Bei den falschen bist du in der Tafel neben dem richtigen Feld gelandet. Lies das Byte genau ab.`);
  const i = falsche[0];
  const zeichen = i < text.length ? (text[i] === " " ? "das Leerzeichen" : `das Zeichen ${text[i]}`) : "den Zeilenumbruch";
  return nein("zeichen-falsch", `${n - falsche.length} von ${n} Bytes stimmen. Prüfe das ${i + 1}. Byte noch einmal in der Tafel: Suche ${zeichen}.`);
}

/** Rückmeldung für `ck3-hex-wort-lesen`, `ck3-hex-gross-klein` und `ck3-hex-text-schreiben`; für alle anderen Übungen `null`. */
export function asciiHexHinweis(a: AufgabeT, eingabe: string, basis: Pruefung): Pruefung | null {
  switch (a.id) {
    case "ck3-hex-wort-lesen":
      return wortLesen(a, eingabe, basis) ?? basis;
    case "ck3-hex-gross-klein":
      return grossKlein(a, eingabe, basis) ?? basis;
    case "ck3-hex-text-schreiben":
      return textSchreiben(a, eingabe, basis) ?? basis;
    default:
      return null;
  }
}
