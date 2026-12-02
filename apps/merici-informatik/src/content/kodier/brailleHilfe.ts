/**
 * Braille: genauere Rückmeldungen als die allgemeinen Prüfregeln (Punkte zu viel oder zu wenig, welche Zelle nicht stimmt)
 * und Hilfen für die Ablenker. Die Funktionen rufen die allgemeine Prüfung auf und ersetzen nur Fehlercode und Hinweis
 * einer falschen Antwort.
 */
import type { AufgabeE, AufgabeF, AufgabeS, AufgabeT, AufgabeZ, Pruefung } from "./aufgaben";
import { BRAILLE, BUCHSTABEN, punktNummern, type BraillePunkte } from "./codes";
import { pruefeE, pruefeF, pruefeS, pruefeZ } from "./pruefen";

const anzahlText = (n: number) => (n === 1 ? "Ein Punkt" : `${n} Punkte`);

/** E: sagt, ob Punkte fehlen oder zu viele erhöht sind, nennt aber nur die Anzahl (die Punkte findet das Kind selbst). */
export function pruefeBrailleE(a: AufgabeE, antwort: readonly (0 | 1)[]): Pruefung {
  const roh = pruefeE(a, [...antwort]);
  if (roh.richtig || !a.zielPunkte) return roh;
  const soll = a.zielPunkte;
  const zuViele = soll.filter((s, i) => antwort[i] && !s).length;
  const fehlen = soll.filter((s, i) => !antwort[i] && s).length;
  const zaehler = `${6 - zuViele - fehlen} von 6 Punkten stimmen.`;
  if (!antwort.some(Boolean))
    return { richtig: false, fehlercode: "braille-zu-wenige", hinweis: "Noch ist kein Punkt erhöht. Suche den Buchstaben in der Tafel." };
  if (zuViele && fehlen)
    return {
      richtig: false,
      fehlercode: "braille-gemischt",
      hinweis: `${zaehler} Es sind Punkte zu viel erhöht und andere fehlen noch.`,
    };
  if (zuViele)
    return {
      richtig: false,
      fehlercode: "braille-zu-viele",
      hinweis: `${zaehler} ${anzahlText(zuViele)} ${zuViele === 1 ? "ist" : "sind"} zu viel erhöht.`,
    };
  return {
    richtig: false,
    fehlercode: "braille-zu-wenige",
    hinweis: `${zaehler} ${anzahlText(fehlen)} ${fehlen === 1 ? "fehlt" : "fehlen"} noch.`,
  };
}

const gleich = (x: BraillePunkte, y: BraillePunkte) => x.every((p, i) => p === y[i]);
const buchstabeVon = (zelle: BraillePunkte): string | undefined => BUCHSTABEN.find((b) => gleich(BRAILLE[b], zelle));

/** F (Braille-Reihe): sagt, welchen Buchstaben die gewählte Zelle zeigt, und nennt die Richtung der Fehlersuche nicht. */
export function pruefeBrailleF(a: AufgabeF, gewaehlt: number | undefined): Pruefung {
  const roh = pruefeF(a, gewaehlt);
  if (roh.richtig || gewaehlt === undefined || !a.punkte) return roh;
  const buchstabe = buchstabeVon(a.punkte[gewaehlt]);
  return {
    richtig: false,
    fehlercode: gewaehlt < a.fehlerIndex ? "falsche-stelle-links" : "falsche-stelle-rechts",
    hinweis: `Die Zelle an Stelle ${gewaehlt + 1} stimmt${buchstabe ? ` und zeigt ${buchstabe}` : ""}. Prüfe die anderen Zellen.`,
  };
}

/** S (Braille-Reihe wählen): nennt die erste Zelle der gewählten Reihe, die nicht zum Wort passt. */
export function pruefeBrailleS(a: AufgabeS, gewaehlt: string | undefined): Pruefung {
  const roh = pruefeS(a, gewaehlt);
  const wort = a.reiz.art === "text" ? a.reiz.text : "";
  const option = a.optionen.find((o) => o.id === gewaehlt);
  if (roh.richtig || !option || option.anzeige.art !== "braille" || !wort) return roh;
  const folge = option.anzeige.folge;
  const stelle = folge.findIndex((zelle, i) => !BRAILLE[wort[i]] || !gleich(zelle, BRAILLE[wort[i]]));
  if (stelle < 0) return roh;
  return {
    richtig: false,
    fehlercode: "braille-reihe-falsch",
    hinweis: `In der Reihe, die du gewählt hast, passt die ${stelle + 1}. Zelle nicht zum Buchstaben ${wort[stelle]}.`,
  };
}

/** Anzahl der Punkte, in denen sich zwei Zellen unterscheiden. */
const abstand = (x: BraillePunkte, y: BraillePunkte) => x.filter((p, i) => p !== y[i]).length;

/** Echte Buchstaben, deren Zelle sich in genau einem Punkt von dieser unterscheidet (typische Lesefehler). */
export function nachbarZellen(zelle: BraillePunkte): BraillePunkte[] {
  return BUCHSTABEN.map((b) => BRAILLE[b]).filter((p) => abstand(p, zelle) === 1);
}

/**
 * T (Braille-Zahlen lesen): Wer nach dem Zahlzeichen Buchstaben statt Ziffern tippt, oder für J eine 10 schreibt, bekommt
 * einen eigenen Hinweis. Alles andere regelt die allgemeine Zahlprüfung.
 */
export function pruefeBrailleZahl(a: AufgabeT, eingabe: string, basis: Pruefung): Pruefung {
  if (basis.richtig || basis.fehlercode === "leer") return basis;
  const soll = String(a.erwartet[0] ?? "");
  const ist = String(eingabe ?? "").replace(/\s+/g, "").toUpperCase();
  if (/[A-Z]/.test(ist))
    return {
      richtig: false,
      fehlercode: "braille-buchstaben-statt-ziffern",
      hinweis: "Das sind Buchstaben. Die erste Zelle ist das Zahlzeichen, danach bedeuten die Zellen Ziffern. Lies die Ziffer ab, die in der Tafel über dem Muster steht.",
    };
  if (soll.includes("0") && ist === [...soll].map((z) => (z === "0" ? "10" : z)).join(""))
    return {
      richtig: false,
      fehlercode: "braille-null-als-zehn",
      hinweis: "Jede Zelle ist genau eine Ziffer. Das Muster von J ist die Ziffer 0, nicht die Zahl 10.",
    };
  return basis;
}

// ---------------------------------------------------------------------------
// Welle 2: Punktnummern und Bitfolge (zc1-braille-nummern-einstellen, zc3-braille-bitfolge-einstellen, zc3-braille-bild-zuordnen)

/** Platz in den Daten (Reihe für Reihe) zu jeder Punktnummer 1 bis 6 */
const PLATZ_VON_NUMMER = [0, 2, 4, 1, 3, 5] as const;

/** Die Folge, die entsteht, wenn man die Zelle spaltenweise liest (Punkt 1 bis 6) statt zeilenweise (so liegen die Daten) */
export const spaltenFolge = (zelle: BraillePunkte): string => PLATZ_VON_NUMMER.map((platz) => zelle[platz]).join("");

/** Die Folge, die entsteht, wenn man die Zelle zeilenweise liest (Bild aus 2 mal 3 Pixeln, erhöht = 1) */
export const zeilenFolge = (zelle: BraillePunkte): string => zelle.join("");

/** Wer die Nummern Reihe für Reihe zählt, legt Nummer n auf den n-ten Platz der Daten. */
export function nummernZeilenweise(ziel: BraillePunkte): BraillePunkte {
  const falsch = [0, 0, 0, 0, 0, 0];
  for (const n of punktNummern(ziel)) falsch[n - 1] = 1;
  return falsch as unknown as BraillePunkte;
}

/** Wer die Bitfolge spaltenweise auf die Punkte 1 bis 6 legt, bekommt diese Zelle. */
export function bitsSpaltenweise(folge: BraillePunkte): BraillePunkte {
  const falsch = [0, 0, 0, 0, 0, 0];
  folge.forEach((bit, i) => {
    falsch[PLATZ_VON_NUMMER[i]] = bit;
  });
  return falsch as unknown as BraillePunkte;
}

const stimmen = (a: BraillePunkte, antwort: readonly (0 | 1)[]) => a.filter((p, i) => p === antwort[i]).length;

/** E (Punkte nach Nummern): erkennt die Nummern, die Reihe für Reihe gezählt wurden. */
export function pruefeBrailleNummern(a: AufgabeE, antwort: readonly (0 | 1)[]): Pruefung {
  const roh = pruefeBrailleE(a, antwort);
  if (roh.richtig || !a.zielPunkte || !antwort.some(Boolean)) return roh;
  const falsch = nummernZeilenweise(a.zielPunkte);
  if (!falsch.every((p, i) => p === antwort[i])) return roh;
  return {
    richtig: false,
    fehlercode: "braille-nummern-zeilenweise",
    hinweis: `${stimmen(a.zielPunkte, antwort)} von 6 Punkten stimmen. Die Nummern laufen nicht Reihe für Reihe. Zähle zuerst die linke Spalte von oben nach unten.`,
  };
}

/** E (Bitfolge einstellen): erkennt die Folge, die spaltenweise statt zeilenweise gelesen wurde. */
export function pruefeBrailleBits(a: AufgabeE, antwort: readonly (0 | 1)[]): Pruefung {
  const roh = pruefeBrailleE(a, antwort);
  if (roh.richtig || !a.zielPunkte || !antwort.some(Boolean)) return roh;
  const falsch = bitsSpaltenweise(a.zielPunkte);
  if (!falsch.every((p, i) => p === antwort[i])) return roh;
  return {
    richtig: false,
    fehlercode: "braille-bits-spaltenweise",
    hinweis: `${stimmen(a.zielPunkte, antwort)} von 6 Punkten stimmen. Die Folge wird Zeile für Zeile gelesen. Die ersten zwei Ziffern gehören in die oberste Reihe.`,
  };
}

/** Z (Zelle zur Bitfolge): erkennt, wenn die falschen Paare genau zur spaltenweisen Lesart passen. */
export function pruefeBrailleBild(a: AufgabeZ, paare: Readonly<Record<string, string>>): Pruefung {
  const roh = pruefeZ(a, paare);
  if (roh.richtig || roh.fehlercode !== "paar-falsch") return roh;
  const text = (id: string | undefined) => {
    const anzeige = a.rechts.find((r) => r.id === id)?.anzeige;
    return anzeige?.art === "text" ? anzeige.text : undefined;
  };
  const falsche = a.links.filter((k) => paare[k.id] !== a.loesung[k.id]);
  const spaltenweise = falsche.every((k) => {
    const anzeige = k.anzeige;
    return anzeige.art === "braille" && anzeige.folge.length === 1 && text(paare[k.id]) === spaltenFolge(anzeige.folge[0]);
  });
  if (!spaltenweise) return roh;
  return {
    richtig: false,
    fehlercode: "braille-bits-spaltenweise",
    hinweis: `${a.links.length - falsche.length} von ${a.links.length} Zuordnungen stimmen. Lies jede Zelle Zeile für Zeile: erst die oberste Reihe von links nach rechts, dann die mittlere, dann die untere.`,
  };
}
