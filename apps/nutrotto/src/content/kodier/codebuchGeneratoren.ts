/**
 * Generatoren für „Codieren statt nur decodieren“ (CK1, CK2) und für ASCII (CK3): ck1-codebuch-schreiben,
 * ck2-zahlen-schreiben, ck3-ascii-lesen. Kodierung, keine Verschlüsselung: Das Codebuch und die Tafel sind öffentlich,
 * ein Wort wird codiert und wieder decodiert. Die Rückmeldung zu falschen Antworten steht in codebuchHilfen.ts.
 */
import type { AufgabeT } from "./aufgaben";
import type { Katalogeintrag } from "./katalog";
import { asciiZaehlweg, zaehlwegBuchstabe } from "./codebuchHilfen";
import { asciiNummer } from "./tafeln";
import { baueCodebuch, ck2Art, ck2Verfahren, codebuchText, nummerVon } from "./unbekannteHilfen";
import { CODE_WOERTER } from "./weitereGeneratoren";
import { zufall } from "./zufall";

/** CK1 · T: Mit dem Codebuch codieren (die Tabelle in der Gegenrichtung benutzen). */
export function ck1CodebuchSchreiben(seed: number): AufgabeT {
  const z = zufall(seed);
  const wort = z.pick(CODE_WOERTER);
  // Nach dem Klartext sortiert (wie ein Wörterbuch): Der Buchstabe des Wortes lässt sich in der Zeile „Klartext“ suchen.
  const buch = baueCodebuch(wort, z, { extra: 2, ordnung: "klar" });
  const rahmen = z.pick([
    "Nutrotto will dem Boten ein Wort schicken.",
    "Nutrotto schreibt eine Nachricht für seinen Freund.",
    "Nutrotto packt ein Wort in einen Brief für die Hütte.",
  ]);
  return {
    id: "ck1-codebuch-schreiben",
    seed,
    format: "T",
    station: "Codeknacker",
    kompetenz: "CK1",
    titel: "Mit dem Codebuch codieren",
    auftrag: `${rahmen} Codiere das Wort mit dem Codebuch und tippe den Code.`,
    tipps: [
      "Suche jeden Buchstaben des Wortes in der Zeile „Klartext“. Das Zeichen darüber gehört in den Code.",
      `Der erste Buchstabe des Wortes ist ${wort[0]}. Suche ihn in der Zeile „Klartext“. Das Zeichen darüber ist das erste Zeichen deines Codes.`,
      `Das Wort hat ${wort.length} Buchstaben, dein Code hat auch ${wort.length} Zeichen. Arbeite von links nach rechts.`,
    ],
    erklaerung: "Zum Codieren suchst du den Buchstaben in der Zeile Klartext und nimmst das Zeichen darüber. Beim Decodieren ist es umgekehrt.",
    reiz: [{ art: "text", text: `${codebuchText(buch.eintraege)}\nWort: ${wort}` }],
    eingabe: { label: "Der Code", platzhalter: "", art: "text" },
    erwartet: [buch.code],
    hinweis: "Suche jeden Buchstaben des Wortes in der Zeile „Klartext“ des Codebuchs.",
  };
}

/** Wörter mit mindestens einem Buchstaben ab N: sonst zählt das Kind nur kurz im Alphabet. */
const WOERTER_MIT_HOHEM_BUCHSTABEN = CODE_WOERTER.filter((w) => [...w].some((b) => nummerVon(b) >= 14));

/** CK2 · T: Ein Wort nach der beschriebenen Regel (Alphabetnummer) in Zahlen codieren. */
export function ck2ZahlenSchreiben(seed: number): AufgabeT {
  const z = zufall(seed);
  const wort = z.pick(WOERTER_MIT_HOHEM_BUCHSTABEN);
  const v = ck2Verfahren(wort, ck2Art(z));
  const rahmen = z.pick(["Nutrotto funkt in Zahlen.", "Nutrotto schreibt seine Nachricht mit Zahlen.", "Nutrotto tippt eine Nachricht in Zahlen."]);
  return {
    id: "ck2-zahlen-schreiben",
    seed,
    format: "T",
    station: "Codeknacker",
    kompetenz: "CK2",
    titel: "Wort in Zahlen verwandeln",
    auftrag: `${rahmen} Codiere das Wort und tippe den Code.`,
    regel: v.regel,
    tipps: [
      "Suche für jeden Buchstaben die Nummer im Alphabet: A=1, B=2, C=3 …",
      `Stützpunkte zum Zählen: A=1, E=5, J=10, O=15, T=20, Z=26. Der erste Buchstabe ist ${wort[0]}. ${zaehlwegBuchstabe(wort[0])}`,
      `Das Wort hat ${wort.length} Buchstaben, also bekommst du ${wort.length} Zahlen. Schreibe eine Zahl nach der anderen auf und denke ${v.art === "paare" ? "an die zwei Stellen" : "an den Strich dazwischen"}.`,
    ],
    erklaerung:
      v.art === "paare"
        ? "Jede Nummer hat zwei Stellen, darum steht vor den Nummern 1 bis 9 eine 0."
        : "Die Striche trennen die Nummern. Ohne sie wüsste man nicht, wo eine Nummer endet.",
    reiz: [{ art: "text", text: `Wort: ${wort}` }],
    eingabe: { label: "Der Code", platzhalter: v.art === "paare" ? "z. B. 020104" : "z. B. 2-1-4", art: "text" },
    erwartet: [v.code],
    hinweis: "Zähle jeden Buchstaben im Alphabet nach.",
  };
}

const KURZE_WOERTER = CODE_WOERTER.filter((w) => w.length <= 4);
const ASCII_REGEL = (zusatz: string) => ({
  titel: "So liest du die Nummern:",
  schritte: [
    "Suche jede Nummer in der Tafel. Über der Nummer steht das Zeichen.",
    ...(zusatz ? [zusatz] : []),
  ],
});

/** CK3 · T: Nummern mit der ASCII-Tafel in Zeichen umwandeln (Wort, zwei Wörter mit Leerzeichen, Wort mit Ziffern). */
export function ck3AsciiLesen(seed: number): AufgabeT {
  const z = zufall(seed);
  const art = z.int(0, 2);
  let antwort: string;
  let auftrag: string;
  let label = "Das Wort";
  let regel = ASCII_REGEL("");
  if (art === 0) {
    antwort = z.pick(CODE_WOERTER);
    auftrag = "Nutrotto hat dir Nummern geschickt. Lies sie mit der Tafel und tippe das Wort.";
  } else if (art === 1) {
    const erstes = z.pick(KURZE_WOERTER);
    const zweites = z.pick(KURZE_WOERTER.filter((w) => w !== erstes));
    antwort = `${erstes} ${zweites}`;
    label = "Die Wörter";
    auftrag = "Nutrotto hat dir Nummern geschickt. Lies sie mit der Tafel und tippe beide Wörter.";
    regel = ASCII_REGEL("Zwischen den Wörtern tippst du ein Leerzeichen.");
  } else {
    const ziffern = z.int(0, 1) === 0 ? String(z.int(1, 9)) : `${z.int(1, 9)}${z.int(1, 9)}`;
    antwort = `${z.pick(CODE_WOERTER.filter((w) => w.length <= 5))} ${ziffern}`;
    label = "Die Nachricht";
    auftrag = "Nutrotto hat dir Nummern geschickt. Lies sie mit der Tafel und tippe die Nachricht.";
    regel = ASCII_REGEL("Ziffern tippst du als Ziffern.");
  }
  const nummern = [...antwort].map((c) => asciiNummer(c));
  const mitLeer = antwort.includes(" ");
  const erste = nummern[0];
  return {
    id: "ck3-ascii-lesen",
    seed,
    format: "T",
    station: "Codeknacker",
    kompetenz: "CK3",
    titel: "Die ASCII-Tafel lesen",
    auftrag,
    regel,
    tipps: [
      "Suche jede Nummer in der Tafel. Über der Nummer steht das Zeichen.",
      `Die erste Nummer ist ${erste}. ${asciiZaehlweg(erste)}`,
      `Es sind ${nummern.length} Nummern, also hat die Nachricht ${nummern.length} Zeichen.${mitLeer ? " Die 32 ist das Leerzeichen." : ""}`,
    ],
    erklaerung: `Jedes Zeichen hat genau eine Nummer, für alle Computer gleich.${mitLeer ? " Auch das Leerzeichen hat eine: die 32." : ""}`,
    reiz: [{ art: "text", text: `Nummern: ${nummern.join(" ")}` }],
    eingabe: { label, platzhalter: "", art: "text" },
    erwartet: [antwort],
    tafel: "ascii",
    tafelOffen: true,
    hinweis: "Suche jede Nummer in der ASCII-Tafel.",
  };
}

export const CODEBUCH_EINTRAEGE: readonly Katalogeintrag[] = [
  { id: "ck1-codebuch-schreiben", format: "T", kompetenz: "CK1", station: "Codeknacker", titel: "Mit dem Codebuch codieren", generator: ck1CodebuchSchreiben, reihenfolge: 5.5 },
  { id: "ck2-zahlen-schreiben", format: "T", kompetenz: "CK2", station: "Codeknacker", titel: "Wort in Zahlen verwandeln", generator: ck2ZahlenSchreiben, reihenfolge: 5.5 },
  { id: "ck3-ascii-lesen", format: "T", kompetenz: "CK3", station: "Codeknacker", titel: "Die ASCII-Tafel lesen", generator: ck3AsciiLesen },
];
