/**
 * Rückmeldung für die Eintippübungen ck3-ascii-schreiben (Groß und klein in ASCII) und ck4-dreifach-lesen (Wiederholungscode).
 * `ckNeuHinweis` wird von `ckTHinweis` (unbekannteHilfen.ts) zuerst gefragt und kennt nur diese beiden Übungen.
 * Ob die Antwort richtig ist, entscheidet weiter `pruefeT`; hier wird nur die Rückmeldung zu falschen Antworten besser.
 */
import type { AufgabeT, Pruefung } from "./aufgaben";

const nein = (fehlercode: string, hinweis: string): Pruefung => ({ richtig: false, fehlercode, hinweis });
const text0 = (a: AufgabeT) => (a.reiz[0]?.art === "text" ? a.reiz[0].text : "");

/** Nummer im Alphabet (A und a sind 1) eines Buchstabens, sonst 0 */
const alphabetNummer = (zeichen: string): number => (/^[A-Za-z]$/.test(zeichen) ? zeichen.toUpperCase().charCodeAt(0) - 64 : 0);

function asciiSchreiben(a: AufgabeT, eingabe: string): Pruefung | null {
  const wort = /^Wort: (\S+)$/.exec(text0(a).trim())?.[1];
  if (!wort) return null;
  const soll = [...wort].map((b) => b.charCodeAt(0));
  const teile = String(eingabe ?? "").trim().split(/\s+/).filter(Boolean);
  const n = soll.length;
  if (String(eingabe ?? "").replace(/\s+/g, "").toUpperCase() === wort.toUpperCase())
    return nein("wort-abgeschrieben", "Das ist noch das Wort selbst. Suche jeden Buchstaben in der Tafel und schreibe die Nummer darunter auf.");
  if (!teile.every((t) => /^\d+$/.test(t)))
    return nein("ascii-keine-nummer", "Tippe nur Nummern und setze zwischen die Nummern ein Leerzeichen. Die Nummer steht in der Tafel unter dem Buchstaben.");
  if (teile.length === 1 && n > 1) return nein("trennung-falsch", "Das sieht nach einer einzigen Zahl aus. Schreibe zu jedem Buchstaben eine Nummer und setze zwischen die Nummern ein Leerzeichen.");
  if (teile.length !== n) return nein("zahlenanzahl-falsch", `Das Wort hat ${n} Buchstaben, du hast ${teile.length} ${teile.length === 1 ? "Nummer" : "Nummern"} getippt. Jeder Buchstabe bekommt genau eine Nummer.`);
  const ist = teile.map(Number);
  const falsche = ist.map((_, i) => i).filter((i) => ist[i] !== soll[i]);
  const richtige = n - falsche.length;
  if (falsche.length === 0) return null;
  // Groß und klein verwechselt: Die Nummer ist um genau 32 daneben
  if (falsche.every((i) => Math.abs(ist[i] - soll[i]) === 32)) {
    const zuGross = falsche.every((i) => ist[i] === soll[i] - 32);
    return nein(
      "gross-klein",
      `${richtige} von ${n} Nummern stimmen. ${zuGross ? "Bei einem kleinen Buchstaben hast du die Nummer des großen genommen. Kleine Buchstaben stehen in der zweiten Zeile der Tafel." : "Bei einem großen Buchstaben hast du die Nummer des kleinen genommen. Große Buchstaben stehen in der ersten Zeile der Tafel."}`,
    );
  }
  // Die Nummer im Alphabet (A ist 1) statt der ASCII-Nummer
  if (falsche.every((i) => ist[i] === alphabetNummer(wort[i])))
    return nein("alphabetnummer-statt-ascii", "In ASCII ist A nicht 1. Jedes Zeichen hat in der Tafel eine eigene Nummer. Lies die Nummern in der Tafel ab.");
  if (falsche.every((i) => Math.abs(ist[i] - soll[i]) === 1))
    return nein("ascii-nachbar", `${richtige} von ${n} Nummern stimmen. Bei den falschen bist du in der Tafel neben dem richtigen Feld gelandet. Lies die Nummer genau ab.`);
  const i = falsche[0];
  return nein("zeichen-falsch", `${richtige} von ${n} Nummern stimmen. Prüfe die ${i + 1}. Nummer noch einmal in der Tafel: Suche den Buchstaben ${wort[i]}.`);
}

function dreifachLesen(a: AufgabeT, eingabe: string): Pruefung | null {
  const gruppen = /^Empfangen: ([01]{3}(?: [01]{3})*)$/.exec(text0(a).trim())?.[1].split(" ");
  if (!gruppen) return null;
  const soll = String(a.erwartet[0] ?? "");
  const ist = String(eingabe ?? "").replace(/\s+/g, "");
  const n = gruppen.length;
  if (/[^01]/.test(ist)) return nein("zeichen-falsch", "Tippe nur 0 und 1. Aus jeder Dreiergruppe wird ein Bit.");
  if (ist === gruppen.join("") || ist.length === 3 * n)
    return nein("nicht-zusammengefasst", "Aus einer Dreiergruppe wird nur ein Bit. Nimm bei jeder Gruppe das Zeichen, das mindestens zweimal vorkommt.");
  if (ist.length !== n) return nein("laenge-falsch", `Es sind ${n} Gruppen, also hast du ${n} Bits zu tippen. Du hast ${ist.length} getippt.`);
  if (ist === gruppen.map((g) => g[0]).join("") && ist !== soll)
    return nein("erstes-bit", "Du hast nur das erste Zeichen jeder Gruppe genommen. Eine gestörte Gruppe erkennst du daran, dass nicht alle drei gleich sind. Dort entscheidet die Mehrheit.");
  const richtige = [...ist].filter((c, i) => c === soll[i]).length;
  return nein("zeichen-falsch", `${richtige} von ${n} Bits stimmen. Prüfe noch einmal die Gruppen, in denen nicht alle drei Zeichen gleich sind.`);
}

/** Rückmeldung für `ck3-ascii-schreiben` und `ck4-dreifach-lesen`; für alle anderen Übungen `null`. */
export function ckNeuHinweis(a: AufgabeT, eingabe: string, basis: Pruefung): Pruefung | null {
  if (a.id !== "ck3-ascii-schreiben" && a.id !== "ck4-dreifach-lesen") return null;
  if (basis.richtig || basis.fehlercode === "leer") return basis;
  return (a.id === "ck3-ascii-schreiben" ? asciiSchreiben(a, eingabe) : dreifachLesen(a, eingabe)) ?? basis;
}
