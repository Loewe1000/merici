// knobel-teil-lampen: Kind k schaltet die Lampen k, 2k, 3k … um. Welche Kinder müssen drücken?
import { knobelAufgabe, lampenBild, type FaerbenBrett, type StandVon } from "@schule/luecken/src/content/knobel";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";
import { aufzaehlung, gross, gruppen, zahlwort } from "./suche-c";

const REGEL = "Kind 3 schaltet die Lampen 3, 6, 9 und so weiter um. An wird aus, aus wird an.";
const an = (anzahl: number, kinder: readonly number[]): number[] => lampenBild(anzahl, kinder).flatMap((leuchtet, i) => (leuchtet ? [i + 1] : []));
const stand = (kinder: readonly number[], anzahl: number): StandVon<FaerbenBrett> => ({ art: "faerben", farben: Array.from({ length: anzahl }, (_, i) => (kinder.includes(i + 1) ? 1 : 0)) });
const reihe = (kinder: number, lampen: FaerbenBrett["lampen"], zeilen = 1): FaerbenBrett => ({ art: "faerben", spalten: kinder / zeilen, zeilen, farben: 1, form: "kind", palette: ["gruen"], lampen });

// Stufe 1: zwölf Lampen, sechs Kinder, zwei oder drei drücken, 3 bis 8 Lampen leuchten (ohne Kind 1 und 2 allein)
const BILDER = [...gruppen(6, 2), ...gruppen(6, 3)].filter((kinder) => { const n = an(12, kinder).length; return n >= 3 && n <= 8 && kinder.join() !== "1,2"; });
function alleLampen(rng: Rng): Draft {
  const kinder = pick(rng, BILDER), ringe = an(12, kinder);
  // Lampe für Lampe: Ist sie falsch, muss ihr Kind drücken (alle kleineren bleiben dabei, wie sie sind)
  const saetze = kinder.map((k, i) => `${i === 0 ? "" : "Dann ist "}Lampe ${k}${i === 0 ? " ist die erste falsche" : " die nächste falsche"}, also drückt Kind ${k}.`);
  return knobelAufgabe({
    frage: "Alle Lampen sind aus. Welche Kinder müssen drücken, damit genau die Lampen mit Ring leuchten?",
    regelzeile: REGEL, brett: reihe(6, { anzahl: 12, ringe }), regeln: [{ r: "lampen", nennt: 3 }], anzeige: [{ name: "Lampen richtig", wert: { m: "lampenRichtig" }, ziel: 12 }], loesung: stand(kinder, 6),
    tipps: ["Lass ein Kind allein drücken und schau, was passiert.", "Schau auf die Lampe mit der kleinsten Nummer, die noch falsch ist.", `Kind ${kinder[1]} drückt. ${gross(zahlwort(kinder.length))} Kinder drücken insgesamt.`],
    weg: [
      { titel: "Vorn anfangen", text: "Kind 5 ändert keine Lampe vor der 5. Bei der kleinsten falschen Lampe hilft also nur das Kind mit derselben Nummer." },
      { titel: "Der Reihe nach", text: saetze.join(" ") },
      { titel: "Vergleichen", text: `Es drücken die Kinder ${aufzaehlung(kinder)}. Jetzt leuchten ${aufzaehlung(ringe)}.` },
    ],
    ueberraschung: "Die Reihenfolge der Kinder ist egal. Am Ende leuchten dieselben Lampen.",
  });
}

// Stufe 2: Lampen/Kinder, die drücken/Lampen, die leuchten sollen
const VORGABEN = "10/4/2 10/5/2 10/6/2 10/8/2 12/3/2 12/3/1 12/4/2 12/5/3 12/6/3 12/6/2 12/7/2 12/7/3 12/8/3 14/3/2 14/4/2 14/5/3 14/6/4 14/6/3 14/7/4 14/7/3 14/8/3 14/8/4".split(" ");
/** die einzige Gruppe von Kindern, nach der nur diese Lampe leuchtet */
function fuerEine(lampe: number, anzahl: number): number[] {
  const kinder: number[] = [];
  for (let l = 1; l <= anzahl; l++) if (an(anzahl, kinder).includes(l) !== (l === lampe)) kinder.push(l);
  return kinder;
}
function wenigeLampen(rng: Rng): Draft {
  const [anzahl, druecken, leuchten] = pick(rng, VORGABEN).split("/").map(Number);
  // Musterlösung: die, bei der sich die kleinen Gruppen am wenigsten überschneiden
  const ueberschuss = (kinder: number[]) => an(anzahl, kinder).reduce((s, l) => s + fuerEine(l, anzahl).length, 0);
  const kinder = gruppen(anzahl, druecken).filter((g) => an(anzahl, g).length === leuchten).sort((a, b) => ueberschuss(a) - ueberschuss(b))[0], lampen = an(anzahl, kinder);
  const teile = lampen.map((l) => { const g = fuerEine(l, anzahl); return `Nur Lampe ${l} leuchtet, wenn ${g.length === 1 ? `nur Kind ${l} drückt` : `die Kinder ${aufzaehlung(g)} drücken`}.`; });
  return knobelAufgabe({
    frage: `Genau ${zahlwort(druecken)} Kinder sollen drücken. Danach ${leuchten === 1 ? "soll genau eine Lampe" : `sollen genau ${zahlwort(leuchten)} Lampen`} leuchten, egal welche.`,
    regelzeile: REGEL, brett: reihe(anzahl, { anzahl }, 2),
    regeln: [
      { r: "soll", wert: { m: "kaestchen" }, ziel: druecken, satz: "Es {drückt|drücken} {ist} {Kind|Kinder}, es sollen {soll} sein." },
      { r: "soll", wert: { m: "lampenAn" }, ziel: leuchten, satz: `${gross(zahlwort(druecken))} Kinder drücken. Es {leuchtet|leuchten} aber {ist} {Lampe|Lampen}, nicht {soll}.` },
    ],
    anzeige: [{ name: "Kinder drücken", wert: { m: "kaestchen" }, ziel: druecken }, { name: "Lampen leuchten", wert: { m: "lampenAn" }, ziel: leuchten }], loesung: stand(kinder, anzahl),
    tipps: [
      "Lass Kind 5 drücken und danach Kind 10. Was passiert mit den Lampen?",
      "Nach Kind 5 und Kind 10 leuchtet nur eine Lampe. Such mehr solche Gruppen und setz sie zusammen.",
      `In einer Lösung drücken Kind ${kinder[0]} und Kind ${kinder[1]}.`,
    ],
    weg: [
      { titel: "Kleine Gruppen", text: "Kind 10 macht aus, was Kind 5 gerade angemacht hat. Übrig bleibt nur Lampe 5." },
      { titel: "Für jede Lampe eine Gruppe", text: teile.join(" ") },
      { titel: "Zusammensetzen", text: `Drückt ein Kind zweimal, hebt sich das auf. ${leuchten > 1 ? "Zusammen" : "Hier"} drücken die Kinder ${aufzaehlung(kinder)}. Dann ${leuchten === 1 ? "leuchtet" : "leuchten"} ${aufzaehlung(lampen)}.` },
    ],
    ueberraschung: `Drücken bei ${anzahl} Lampen alle ${anzahl} Kinder, leuchten nur 1, 4 und 9. Das sind die Quadratzahlen.`,
  });
}

// Stufe 3: Kinder 1 bis 8, zu sehen sind nur die Lampen 9 bis 20
const GEHEIM = "2347 2368 2345 128 1357 1467 1257 347 3458 1237 12458 467 257 13456 12368 23678 2346 2356 5678 346 12367 157 245 678 13568 23468 278 13567 3468 124".split(" ");
/** Lampen in der Reihenfolge, in der jede nur noch über ein neues Kind entscheidet: [Lampe, Kind] */
const KETTE = [[11, 1], [9, 3], [15, 5], [10, 2], [14, 7], [20, 4], [16, 8], [18, 6]] as const;
function mitVorhang(rng: Rng): Draft {
  const kinder = [...pick(rng, GEHEIM)].map(Number), ringe = an(20, kinder).filter((l) => l > 8), da = (k: number) => kinder.includes(k);
  const drei = da(3) ? (da(1) ? "drückt auch" : "drückt") : da(1) ? "drückt nicht" : "drückt auch nicht";
  return knobelAufgabe({
    frage: "Vor den Lampen 1 bis 8 hängt ein Vorhang. Welche Kinder müssen drücken, damit von den Lampen 9 bis 20 genau die mit Ring leuchten?",
    regelzeile: REGEL, brett: reihe(8, { anzahl: 20, ringe, verdeckt: 8 }), regeln: [{ r: "lampen", zusammen: [11, 13, 17, 19] }], anzeige: [{ name: "Lampen richtig", wert: { m: "lampenRichtig" }, ziel: 12 }], loesung: stand(kinder, 8),
    tipps: [
      "Manche Lampen werden von vielen Kindern geschaltet, manche nur von einem. Such die mit nur einem.",
      "Die Lampen 11, 13, 17 und 19 gehorchen nur Kind 1. Danach verrät dir die 9 etwas über Kind 3.",
      `Kind 1 ${da(1) ? "drückt" : "drückt nicht"}. Kind 3 ${drei}. Schau jetzt auf 10 und 15.`,
    ],
    weg: [
      { titel: "Lampen mit nur einem Kind", text: `Die Lampen 11, 13, 17 und 19 schaltet nur Kind 1. Sie sollen ${da(1) ? "leuchten, also drückt es" : "dunkel bleiben, also drückt es nicht"}.` },
      { titel: "Immer nur ein Kind offen", text: `Die 9 schalten Kind 1 und Kind 3. Kind 1 kennst du schon, also weißt du jetzt auch: Kind 3 ${da(3) ? "drückt" : "drückt nicht"}. So geht es weiter mit 15, 10, 14, 20, 16 und 18.` },
      { titel: "Ergebnis", text: KETTE.slice(2).map(([lampe, kind]) => `Lampe ${lampe} zeigt: Kind ${kind} ${da(kind) ? "drückt" : "drückt nicht"}.`).join(" ") + ` Es drücken die Kinder ${aufzaehlung(kinder)}.` },
    ],
    ueberraschung: "Acht Kinder können 256 verschiedene Bilder machen. Deins war genau eines davon.",
  });
}

export const lampen = raetselBlock("knobel-teil-lampen", (level: Level, rng: Rng) => (level === 1 ? alleLampen(rng) : level === 2 ? wenigeLampen(rng) : mitVorhang(rng)));
