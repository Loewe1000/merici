/**
 * Hilfen für die Codieren-Übungen (Wort → Code) und die ASCII-Übung: Zählwege, Tipps und die Rückmeldung beim Eintippen.
 * `codebuchSchreibenHinweis` wird von `ckTHinweis` (unbekannteHilfen.ts) zuerst gefragt und kennt nur diese Übungen.
 * Alles ist öffentlich: Ein Codebuch oder eine Tafel dient der Darstellung, nicht der Geheimhaltung.
 */
import type { AufgabeT, Pruefung } from "./aufgaben";
import { ASCII_ZEICHEN } from "./tafeln";
import { ck2Verfahren, liesCodebuch, nummerVon } from "./unbekannteHilfen";

const nein = (fehlercode: string, hinweis: string): Pruefung => ({ richtig: false, fehlercode, hinweis });
const text0 = (a: AufgabeT) => (a.reiz[0]?.art === "text" ? a.reiz[0].text : "");
/** Leerzeichen zusammenfassen, Großschreibung (für Antworten, in denen ein Leerzeichen zählt) */
const sauber = (t: string) => String(t ?? "").trim().replace(/\s+/g, " ").toUpperCase();

/** Stützpunkte zum Zählen im Alphabet (Buchstabe, Nummer) */
const STUETZEN: readonly (readonly [string, number])[] = [["A", 1], ["E", 5], ["J", 10], ["O", 15], ["T", 20], ["Z", 26]];

/** Ein Zählweg zu einem Buchstaben, ohne seine Nummer zu nennen: „Starte bei T=20 und zähle 3 Buchstaben weiter.“ */
export function zaehlwegBuchstabe(buchstabe: string): string {
  const n = nummerVon(buchstabe);
  const [b, start] = [...STUETZEN].sort((x, y) => Math.abs(x[1] - n) - Math.abs(y[1] - n))[0];
  const d = n - start;
  if (d === 0) return `${buchstabe} ist selbst ein Stützpunkt, du kannst seine Nummer ablesen.`;
  return `Starte bei ${b}=${start} und zähle ${Math.abs(d)} Buchstaben ${d > 0 ? "weiter" : "zurück"}.`;
}

/** Ein Orientierungssatz zu einer ASCII-Nummer, ohne das Zeichen zu nennen */
export function asciiZaehlweg(nummer: number): string {
  if (nummer === 32) return "Die 32 ist das Leerzeichen.";
  if (nummer >= 48 && nummer <= 57) return `Die Ziffern beginnen bei 48 (die Ziffer 0). Von der 48 bis zur ${nummer} zählst du ${nummer - 48} weiter.`;
  return `Die Großbuchstaben beginnen bei 65 (der Buchstabe A). Von der 65 bis zur ${nummer} zählst du ${nummer - 65} weiter.`;
}

// ---------- Rückmeldung ----------

function ck1Schreiben(a: AufgabeT, eingabe: string): Pruefung | null {
  const buch = liesCodebuch(text0(a));
  const wort = buch?.wort;
  if (!buch || !wort) return null;
  const soll = String(a.erwartet[0] ?? "").toUpperCase();
  const ist = sauber(eingabe).replace(/ /g, "");
  if (ist === wort) return nein("wort-abgeschrieben", "Das ist noch das Wort selbst. Suche jeden Buchstaben des Wortes im Codebuch und schreibe das Zeichen darüber auf.");
  if (ist.length !== soll.length)
    return nein("laenge-falsch", `Das Wort hat ${soll.length} Buchstaben. Dein Code hat ${ist.length} Zeichen. Jeder Buchstabe bekommt genau ein Zeichen.`);
  const richtige = [...ist].filter((c, i) => c === soll[i]).length;
  const codeZuKlar = new Map(buch.eintraege.map(([k, c]) => [c, k] as const));
  const verkehrt = [...ist].filter((c, i) => codeZuKlar.get(wort[i]) === c).length;
  if (verkehrt >= Math.min(2, ist.length) && verkehrt > richtige)
    return nein("richtung-verkehrt", "Du hast das Codebuch in der falschen Richtung benutzt. Suche den Buchstaben des Wortes in der Zeile „Klartext“. Das Zeichen darüber gehört in den Code.");
  const falsche = [...ist].map((_, i) => i).filter((i) => ist[i] !== soll[i]);
  const nachbar = (i: number) => {
    const idx = buch.eintraege.findIndex(([k]) => k === wort[i]);
    return [buch.eintraege[idx - 1]?.[1], buch.eintraege[idx + 1]?.[1]].includes(ist[i]);
  };
  if (falsche.length > 0 && falsche.every(nachbar))
    return nein("nachbarspalte", `${richtige} von ${soll.length} Zeichen stimmen. Bei den falschen hast du das Zeichen aus der Nachbarspalte abgelesen. Lies genau über dem Buchstaben ab.`);
  const i = falsche[0];
  return nein("zeichen-falsch", `${richtige} von ${soll.length} Zeichen stimmen. Prüfe das ${i + 1}. Zeichen: Suche den Buchstaben ${wort[i]} in der Zeile „Klartext“.`);
}

function ck2Schreiben(a: AufgabeT, eingabe: string): Pruefung | null {
  const wort = /^Wort: (\S+)$/.exec(text0(a).trim())?.[1];
  if (!wort) return null;
  const paare = (a.regel?.schritte ?? []).join(" ").includes("zwei Stellen");
  const v = ck2Verfahren(wort, paare ? "paare" : "strich");
  const n = v.stuecke.length;
  const roh = String(eingabe ?? "").trim();
  // Andere Striche (Gedankenstrich, Minus) und Leerzeichen um den Strich sind dasselbe wie der Strich
  if (!paare && roh.replace(/[‐-―−]/g, "-").replace(/\s*-\s*/g, "-") === v.code) return { richtig: true };
  const ziffern = roh.replace(/\D/g, "");
  const teile = roh.split(/[^0-9]+/).filter(Boolean);
  if (ziffern === v.stuecke.join(""))
    return paare
      ? nein("trennung-falsch", "Die Zahlen stimmen. Es gibt keine Trennzeichen, schreibe alle Ziffern ohne Strich und ohne Leerzeichen.")
      : nein("trennung-falsch", "Die Zahlen stimmen. Setze zwischen zwei Zahlen einen Strich.");
  const stueckeSoll = v.stuecke.map(Number);
  if (paare && ziffern === stueckeSoll.map(String).join("")) return nein("zahlenformat-falsch", "Die Zahlen stimmen. Jede Zahl hat zwei Stellen, bei E also 05.");
  if (teile.length === n && teile.every((t, i) => Number(t) === stueckeSoll[i]))
    return nein("zahlenformat-falsch", paare ? "Die Zahlen stimmen. Jede Zahl hat zwei Stellen, bei E also 05, und es gibt keine Trennzeichen." : "Die Zahlen stimmen. Schreibe sie ohne Null davor und mit einem Strich dazwischen.");
  // Die Zahlen des Kindes: bei zweistelligen Paaren ohne Trennzeichen in Päckchen zu zwei Ziffern
  const kind = paare && teile.length === 1 && ziffern.length % 2 === 0 ? ziffern.match(/../g)!.map(Number) : teile.map(Number);
  if (!paare && teile.length === 1 && n > 1) return nein("trennung-falsch", "Das sieht nach einer einzigen Zahl aus. Schreibe zu jedem Buchstaben eine Zahl und setze zwischen zwei Zahlen einen Strich.");
  if (kind.length !== n) return nein("zahlenanzahl-falsch", `Das Wort hat ${n} Buchstaben, du hast ${kind.length} ${kind.length === 1 ? "Zahl" : "Zahlen"} geschrieben. Jeder Buchstabe bekommt genau eine Zahl.`);
  const richtige = kind.filter((k, i) => k === stueckeSoll[i]).length;
  if (kind.every((k, i) => k === stueckeSoll[i] - 1)) return nein("ab-null", "Alle Zahlen sind um eins zu klein. Bei A fängst du mit 1 an.");
  if (kind.every((k, i) => Math.abs(k - stueckeSoll[i]) <= 1))
    return nein("verzaehlt", `${richtige} von ${n} Zahlen stimmen. Bei den falschen bist du im Alphabet nur um eins daneben. Zähle dort noch einmal genau, am besten von einem Stützpunkt aus.`);
  const i = kind.findIndex((k, j) => k !== stueckeSoll[j]);
  return nein("buchstabenzahl-falsch", `${richtige} von ${n} Zahlen stimmen. Prüfe die ${i + 1}. Zahl, sie gehört zum Buchstaben ${wort[i]}. Zähle im Alphabet nach.`);
}

function ck3AsciiLesen(a: AufgabeT, eingabe: string, basis: Pruefung): Pruefung | null {
  const nummern = (/^Nummern: ([\d ]+)$/.exec(text0(a).trim())?.[1] ?? "").split(" ").filter(Boolean).map(Number);
  if (!nummern.length) return null;
  const soll = sauber(String(a.erwartet[0] ?? ""));
  const ist = sauber(eingabe);
  const ohne = ist.replace(/ /g, "");
  // Mit Leerzeichen an der richtigen Stelle ist die Antwort richtig; ohne bleibt sie unvollständig (die 32 ist ein Zeichen)
  if (basis.richtig) {
    if (ist === soll) return basis;
    return nein("ascii-leerzeichen-vergessen", "Die Zeichen stimmen. Die 32 ist ein Leerzeichen und gehört zur Nachricht. Tippe es an der richtigen Stelle ein.");
  }
  if (!ist) return basis;
  if (ohne === nummern.join("")) return nein("nummern-abgeschrieben", "Das sind noch die Nummern. Suche jede Nummer in der Tafel und schreibe das Zeichen auf.");
  const sollOhne = soll.replace(/ /g, "");
  const vorkommen = (n: number) => ohne.includes(String(n)) && !sollOhne.includes(String(n));
  if (nummern.includes(32) && vorkommen(32)) return nein("ascii-nummer-statt-zeichen", "Die 32 gehört nicht als Zahl in deine Antwort. Sie steht für ein Leerzeichen. Tippe ein Leerzeichen.");
  const ziffernNummer = nummern.find((n) => n >= 48 && n <= 57 && vorkommen(n));
  if (ziffernNummer !== undefined)
    return nein("ascii-nummer-statt-zeichen", `Du hast die Nummer ${ziffernNummer} getippt. Tippe das Zeichen, das zu ihr gehört. Es steht in der Tafel über der Nummer.`);
  if (ist.length !== soll.length) {
    const hatLeer = soll.includes(" ");
    if (hatLeer && !ist.includes(" ")) return nein("ascii-leerzeichen-vergessen", "In der Nachricht steht die 32. Das ist ein Leerzeichen und gehört dazu. Tippe es an der richtigen Stelle ein.");
    return nein("laenge-falsch", `Zu den ${nummern.length} Nummern gehören ${nummern.length} Zeichen, ein Leerzeichen zählt mit. Du hast ${ist.length} getippt.`);
  }
  const falsche = [...ist].map((_, i) => i).filter((i) => ist[i] !== soll[i]);
  const richtige = soll.length - falsche.length;
  const tafelIndex = (z: string) => ASCII_ZEICHEN.indexOf(z);
  if (falsche.every((i) => tafelIndex(ist[i]) >= 0 && Math.abs(tafelIndex(ist[i]) - tafelIndex(soll[i])) === 1))
    return nein("ascii-nachbar", `${richtige} von ${soll.length} Zeichen stimmen. Bei den falschen bist du in der Tafel neben dem richtigen Feld gelandet. Lies die Nummer genau ab.`);
  if (falsche.every((i) => /\d/.test(ist[i]) && /[A-Z]/.test(soll[i])))
    return nein("ascii-ziffer-statt-buchstabe", "Bei einer Nummer ab 65 steht ein Buchstabe. Tippe den Buchstaben aus der Tafel, keine Ziffer.");
  if (falsche.every((i) => /[A-Z]/.test(ist[i]) && /\d/.test(soll[i])))
    return nein("ascii-buchstabe-statt-ziffer", "Die Nummern 48 bis 57 gehören zu den Ziffern, nicht zu Buchstaben. Tippe die Ziffer aus der Tafel.");
  const i = falsche[0];
  return nein("zeichen-falsch", `${richtige} von ${soll.length} Zeichen stimmen (ein Leerzeichen zählt mit). Prüfe die ${i + 1}. Nummer noch einmal in der Tafel.`);
}

/** Rückmeldung für `ck1-codebuch-schreiben`, `ck2-zahlen-schreiben`, `ck3-ascii-lesen`; für alle anderen Übungen `null`. */
export function codebuchSchreibenHinweis(a: AufgabeT, eingabe: string, basis: Pruefung): Pruefung | null {
  if (a.id !== "ck1-codebuch-schreiben" && a.id !== "ck2-zahlen-schreiben" && a.id !== "ck3-ascii-lesen") return null;
  if (a.id === "ck3-ascii-lesen") return basis.fehlercode === "leer" ? basis : ck3AsciiLesen(a, eingabe, basis);
  if (basis.richtig || basis.fehlercode === "leer") return basis;
  return (a.id === "ck1-codebuch-schreiben" ? ck1Schreiben(a, eingabe) : ck2Schreiben(a, eingabe)) ?? basis;
}
