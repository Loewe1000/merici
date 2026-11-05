/**
 * Morse-Nachricht lesen (zc2-morse-satz-lesen): genauere Rückmeldung als die allgemeine Textprüfung.
 * Sie ersetzt nur Fehlercode und Hinweis einer falschen Antwort. Die Wörter der Lösung kommen aus der Morsefolge
 * der Aufgabe (große Lücke „/“ trennt Wörter); die Lösung selbst wird nie genannt.
 */
import type { AufgabeT, Pruefung } from "./aufgaben";

const nummer = (i: number) => `${i + 1}.`;

/** Die Wörter der Lösung (großgeschrieben, ohne Leerzeichen innerhalb eines Worts). */
function loesungsWoerter(a: AufgabeT): string[] {
  return String(a.erwartet[0] ?? "").trim().toUpperCase().split(/\s+/).filter(Boolean);
}

export function pruefeMorseSatz(a: AufgabeT, eingabe: string, basis: Pruefung): Pruefung {
  if (basis.richtig || basis.fehlercode === "leer") return basis;
  const soll = loesungsWoerter(a);
  const ist = String(eingabe ?? "").trim().toUpperCase().split(/\s+/).filter(Boolean);
  if (!ist.length) return basis;
  const mitLeerzeichen = ist.length > 1;
  if (mitLeerzeichen && ist.length !== soll.length)
    return {
      richtig: false,
      fehlercode: "wortzahl-falsch",
      hinweis: `Die Nachricht hat ${soll.length} Wörter. Du hast ${ist.length} geschrieben. Die große Lücke zeigt, wo ein Wort endet.`,
    };
  // Ohne Leerzeichen getippt: nach Buchstaben vergleichen, die Wortgrenzen ergeben sich aus der Lösung.
  const sollBuchstaben = soll.join("");
  const istBuchstaben = ist.join("");
  if (istBuchstaben.length !== sollBuchstaben.length)
    return {
      richtig: false,
      fehlercode: "laenge-falsch",
      hinweis: `Die Nachricht hat ${sollBuchstaben.length} Buchstaben, du hast ${istBuchstaben.length} getippt. Zähle die Gruppen noch einmal.`,
    };
  let wortIndex = -1;
  if (mitLeerzeichen) {
    wortIndex = ist.findIndex((w, i) => w !== soll[i]);
  } else {
    const stelle = [...istBuchstaben].findIndex((b, i) => b !== sollBuchstaben[i]);
    if (stelle < 0) return basis;
    let bis = 0;
    wortIndex = soll.findIndex((w) => (bis += w.length) > stelle);
  }
  if (wortIndex < 0) return basis;
  const gemeinsam = (x: string, y: string) => {
    let n = 0;
    while (n < x.length && n < y.length && x[n] === y[n]) n++;
    return n;
  };
  const anfang = mitLeerzeichen ? gemeinsam(ist[wortIndex], soll[wortIndex]) : 0;
  const teilSatz = anfang > 0 ? ` Die ersten ${anfang} Buchstaben davon stimmen.` : "";
  const vorher = wortIndex === 0 ? "" : wortIndex === 1 ? " Das 1. Wort stimmt." : ` Die ersten ${wortIndex} Wörter stimmen.`;
  return {
    richtig: false,
    fehlercode: "satz-wort-falsch",
    hinweis: `Das ${nummer(wortIndex)} Wort passt noch nicht.${vorher}${teilSatz} Lies seine Gruppen noch einmal mit der Tafel.`,
  };
}
