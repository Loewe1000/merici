/**
 * Jahrgang 6, Kapitel 2 „Tonleitern“: Aufbau der Dur-Tonleiter, Dur-Tonleitern bilden, Tonart und Vorzeichen.
 * Tonarten je Stufe (Kapitel 2.2 und 2.3): 1 = C, G, F; 2 = dazu D und B; 3 = dazu A und Es.
 */
import { grundname, istSchwarz, midi, tonAusMidi, type Ton } from "@schule/noten/src/tonhoehe";
import { B_REIHE, DUR_SCHRITTE, KREUZ_REIHE, tonartVon, tonleiterVon, vorzeichenName, vorzeichenNamen, type Tonart } from "@schule/noten/src/tonleiter";
import type { Level } from "../../types";
import type { AufgabeK, AufgabeS, Option } from "../aufgaben";
import type { Katalogeintrag } from "../katalog";
import { zufall, type Zufall } from "../zufall";
import { eintrag, kopf, mischeOptionen } from "./hilfen";

const AUFBAU = "jg6-2-1";
const BILDEN = "jg6-2-2";
const TONART = "jg6-2-3";

type Falsch = Omit<Option, "id">;

const STUFEN_TONARTEN: Record<Level, readonly string[]> = {
  1: ["C-Dur", "G-Dur", "F-Dur"],
  2: ["C-Dur", "G-Dur", "F-Dur", "D-Dur", "B-Dur"],
  3: ["C-Dur", "G-Dur", "F-Dur", "D-Dur", "B-Dur", "A-Dur", "Es-Dur"],
};
const tonartenVon = (stufe: Level): Tonart[] => STUFEN_TONARTEN[stufe].map(tonartVon);

const nm = (t: Ton) => grundname(t.stamm, t.vz);
const liste = (xs: readonly string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} und ${xs[xs.length - 1]}`);
const schrittWort = (s: number) => (s === 1 ? "ein Halbton" : s === 2 ? "ein Ganzton" : s === 0 ? "gar kein Schritt" : "mehr als ein Ganzton");
const ZAHLWORT = ["kein", "ein", "zwei", "drei"] as const;
const kreuzWort = (n: number) => (n === 1 ? "Kreuz" : "Kreuze");
/** Namen, die in Noten wirklich vorkommen (kein eis, his, fes, ces); Ablenker bleiben bei diesen */
const GEBRAEUCHLICH = new Set(["cis", "dis", "fis", "gis", "ais", "des", "es", "ges", "as", "b"]);
const gebraeuchlich = (t: Ton) => t.vz === 0 || GEBRAEUCHLICH.has(nm(t));
/** Dieselbe Taste anders geschrieben (fis wird ges) */
const andersGeschrieben = (t: Ton): Ton => tonAusMidi(midi(t), t.vz === 1 ? -1 : 1);

/** Erster Schritt der Tonfolge, der nicht zur Dur-Tonleiter passt, als Hinweis */
function fehlerschrittHinweis(toene: readonly Ton[]): string {
  for (let i = 0; i < 7; i++) {
    const s = midi(toene[i + 1]) - midi(toene[i]);
    if (s !== DUR_SCHRITTE[i]) return `Prüfe die Schritte: Zwischen Stufe ${i + 1} und ${i + 2} liegt hier ${schrittWort(s)}. In einer Dur-Tonleiter ist dort ${schrittWort(DUR_SCHRITTE[i])}.`;
  }
  return "Prüfe die Schritte von Stufe zu Stufe.";
}

// ---------------------------------------------------------------- 2.1 Aufbau der Dur-Tonleiter

const SCHRITT_ID = "mu6-dur-schritt";
const SCHRITT_TONARTEN: Record<Level, readonly string[]> = { 1: ["C-Dur"], 2: ["C-Dur", "G-Dur", "F-Dur"], 3: STUFEN_TONARTEN[3] };

function schrittAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const t = tonartVon(z.pick(SCHRITT_TONARTEN[stufe]));
  const toene = tonleiterVon(t, 4);
  // Halbtonschritte (3 zu 4, 7 zu 8) kommen oft vor, damit beide Antworten gleich geübt werden
  const j = z.next() < 0.4 ? z.pick([3, 7]) : z.pick([1, 2, 4, 5, 6]);
  const a = toene[j - 1];
  const b = toene[j];
  const halb = DUR_SCHRITTE[j - 1] === 1;
  const mitVz = a.vz !== 0 || b.vz !== 0;
  const falsch: Falsch = halb
    ? mitVz
      ? { text: "Ganzton", hinweis: `Beachte das Vorzeichen: Es verschiebt den Ton um einen Halbton und ändert damit den Abstand. Zähle die Tasten zwischen ${nm(a)} und ${nm(b)} noch einmal.`, fehlercode: "vorzeichen-uebersehen" }
      : { text: "Ganzton", hinweis: `Schau auf die Klaviatur: Liegt zwischen ${nm(a)} und ${nm(b)} eine Taste? Schwarze Tasten zählen mit.`, fehlercode: "taste-dazwischen" }
    : mitVz
      ? { text: "Halbton", hinweis: `Beachte das Vorzeichen: Es verschiebt den Ton um einen Halbton und ändert damit den Abstand. Zähle die Tasten zwischen ${nm(a)} und ${nm(b)} noch einmal.`, fehlercode: "vorzeichen-uebersehen" }
      : { text: "Halbton", hinweis: `Schau auf die Klaviatur: Liegt zwischen ${nm(a)} und ${nm(b)} eine Taste? Schwarze Tasten zählen mit.`, fehlercode: "taste-dazwischen" };
  const { optionen, richtig } = mischeOptionen(z, { text: halb ? "Halbton" : "Ganzton" }, [falsch]);
  return {
    id: SCHRITT_ID,
    seed,
    format: "S",
    ...kopf(AUFBAU),
    titel: "Schritte der Tonleiter",
    auftrag: "Ist der Schritt zwischen den beiden Noten ein Halbton oder ein Ganzton?",
    tipps: [
      "Stell dir die Klaviatur vor: Liegt zwischen den beiden Tönen eine Taste, auch eine schwarze?",
      "Eine Taste dazwischen: Ganzton. Keine Taste dazwischen: Halbton. Zwischen e und f sowie zwischen h und c liegt keine schwarze Taste.",
      `Es geht um die Töne ${nm(a)} und ${nm(b)}. Stell dir diese beiden Tasten vor und zähle, wie viele Tasten zwischen ihnen liegen.`,
    ],
    erklaerung: `Von Stufe ${j} (${nm(a)}) zu Stufe ${j + 1} (${nm(b)}) ${halb ? "liegt keine Taste dazwischen: Das ist ein Halbton" : "liegt eine Taste dazwischen: Das ist ein Ganzton"}. In jeder Dur-Tonleiter liegen die Halbtonschritte zwischen Stufe 3 und 4 sowie zwischen Stufe 7 und 8.`,
    // Nur die beiden gefragten Noten (mit ihrer Stufenzahl): Beschriftungen zählen nicht zum Fingerabdruck, die Töne schon
    reiz: { art: "noten", schluessel: "violin", toene: [a, b], beschriftung: [String(j), String(j + 1)] },
    optionen,
    richtig,
  };
}

const AUFBAU_ID = "mu6-dur-aufbau";

interface Frage {
  auftrag: string;
  richtig: string;
  falsche: Falsch[];
  tipps: readonly [string, string, string];
  erklaerung: string;
  /** Gegebenes, das zur Aufgabe gehört (zählt zum Fingerabdruck, der Auftrag nicht) */
  reiz?: string;
}

const HALBTON_STELLE = "Ein Halbtonschritt liegt hier an der falschen Stelle. Prüfe an C-Dur: Zwischen welchen Tönen liegt keine schwarze Taste?";
const MOLL_MUSTER = "Dieses Muster gehört zu einer anderen Tonleiter, nicht zu Dur. Prüfe an C-Dur: Zwischen welchen Tönen liegt keine schwarze Taste?";

function halbtonStellen(z: Zufall): Frage {
  const text = ([a, b]: readonly [number, number]) => `zwischen ${a} und ${a + 1} sowie zwischen ${b} und ${b + 1}`;
  const falsche: Falsch[] = z.auswahl(
    [
      { text: text([2, 5]), hinweis: MOLL_MUSTER, fehlercode: "muster-moll" },
      { text: text([4, 7]), hinweis: HALBTON_STELLE, fehlercode: "halbton-stelle-falsch" },
      { text: text([3, 6]), hinweis: HALBTON_STELLE, fehlercode: "halbton-stelle-falsch" },
      { text: text([1, 5]), hinweis: HALBTON_STELLE, fehlercode: "halbton-stelle-falsch" },
    ],
    3,
  );
  return {
    auftrag: "Zwischen welchen Stufen liegen in jeder Dur-Tonleiter die Halbtonschritte?",
    richtig: text([3, 7]),
    falsche,
    tipps: [
      "Denke an die Klaviatur: Wo liegt zwischen zwei weißen Tasten keine schwarze Taste?",
      "Zwischen e und f sowie zwischen h und c gibt es keine schwarze Taste. In C-Dur sind das die Halbtonschritte.",
      "In C-Dur ist e die 3. Stufe und h die 7. Stufe. Das gilt in jeder Dur-Tonleiter genauso.",
    ],
    erklaerung: "Die Halbtonschritte liegen zwischen Stufe 3 und 4 sowie zwischen Stufe 7 und 8. In C-Dur sind das e zu f und h zu c. Alle anderen Schritte sind Ganztonschritte.",
  };
}

function schrittfolge(z: Zufall): Frage {
  const wort = (m: string) => [...m].map((c) => (c === "G" ? "Ganzton" : "Halbton")).join(", ");
  const richtig = "GGHGGGH";
  const muster: readonly [string, boolean][] = [
    ["GHGGHGG", true],
    ["GGGHGGH", false],
    ["GGHGGHG", false],
    ["HGGGHGG", false],
  ];
  const falsche: Falsch[] = z.auswahl(muster, 3).map(([m, moll]) => {
    const i = [...m].findIndex((c, k) => c !== richtig[k]);
    return {
      text: wort(m),
      hinweis: moll ? `${MOLL_MUSTER} Schon der ${i + 1}. Schritt stimmt nicht.` : `Schon der ${i + 1}. Schritt stimmt nicht. Prüfe an C-Dur: c zu d, d zu e, e zu f. Wo liegt keine schwarze Taste dazwischen?`,
      fehlercode: moll ? "muster-moll" : "halbton-stelle-falsch",
    };
  });
  return {
    auftrag: "Welche Schrittfolge hat jede Dur-Tonleiter?",
    richtig: wort(richtig),
    falsche,
    tipps: [
      "Eine Dur-Tonleiter hat sieben Schritte von Stufe 1 bis Stufe 8.",
      "Zwei dieser Schritte sind Halbtonschritte, alle anderen sind Ganztonschritte. Prüfe an C-Dur, wo die Halbtonschritte liegen.",
      "In C-Dur sind e zu f und h zu c die Halbtonschritte. Das ist der 3. und der 7. Schritt.",
    ],
    erklaerung: `Die Schrittfolge ist ${wort(richtig)}. Die beiden Halbtonschritte liegen am 3. und am 7. Schritt.`,
  };
}

const zahlOptionen = (richtig: string, hinweise: Record<string, [string, string]>): { richtig: string; falsche: Falsch[] } => ({
  richtig,
  falsche: Object.entries(hinweise).map(([text, [hinweis, fehlercode]]) => ({ text, hinweis, fehlercode })),
});

function anzahlHalbtonschritte(): Frage {
  return {
    auftrag: "Wie viele der Schritte von Stufe 1 bis Stufe 8 sind ein Halbton?",
    ...zahlOptionen("zwei", {
      fünf: ["Das sind die Ganztonschritte. Gefragt sind die Halbtonschritte.", "ganzton-statt-halbton"],
      sieben: ["Sieben ist die Zahl aller Schritte. Gefragt sind nur die Halbtonschritte.", "alle-schritte"],
      eins: ["Es sind mehr. Prüfe an C-Dur: e zu f ist ein Halbton. Gibt es noch einen?", "halbton-uebersehen"],
    }),
    tipps: [
      "Zähle in C-Dur: Wo liegt zwischen zwei Tönen keine Taste?",
      "Das ist zwischen e und f sowie zwischen h und c der Fall.",
      "Es sind zwei Stellen. Das gilt für jede Dur-Tonleiter.",
    ],
    erklaerung: "Eine Dur-Tonleiter hat sieben Schritte. Zwei davon sind Halbtonschritte, nämlich von Stufe 3 zu 4 und von Stufe 7 zu 8.",
  };
}

function anzahlGanztonschritte(): Frage {
  return {
    auftrag: "Wie viele der Schritte von Stufe 1 bis Stufe 8 sind ein Ganzton?",
    ...zahlOptionen("fünf", {
      zwei: ["Das sind die Halbtonschritte. Gefragt sind die Ganztonschritte.", "ganzton-statt-halbton"],
      sieben: ["Sieben ist die Zahl aller Schritte. Zwei davon sind keine Ganztöne.", "alle-schritte"],
      vier: ["Ein Ganztonschritt fehlt. Zähle noch einmal: Sieben Schritte, davon zwei Halbtonschritte.", "falsch-gezaehlt"],
    }),
    tipps: [
      "Eine Dur-Tonleiter hat sieben Schritte.",
      "Zwei dieser Schritte sind Halbtonschritte.",
      "Sieben Schritte, zwei davon Halbtonschritte: Wie viele Ganztonschritte bleiben?",
    ],
    erklaerung: "Eine Dur-Tonleiter hat sieben Schritte. Zwei davon sind Halbtonschritte, die übrigen fünf sind Ganztonschritte.",
  };
}

function anzahlToene(): Frage {
  return {
    auftrag: "Wie viele Töne hat eine Dur-Tonleiter von Stufe 1 bis zur Oktave?",
    ...zahlOptionen("acht", {
      sieben: ["Grundton und Oktavton sind zwei Töne mit demselben Namen. Zähle beide mit.", "oktavton-vergessen"],
      sechs: ["Das sind zu wenige. Zähle die Stufen 1 bis 8 laut mit.", "falsch-gezaehlt"],
      zwölf: ["Zwölf ist die Zahl der Tastenschritte bis zum Oktavton. Nicht jede Taste gehört zur Tonleiter.", "tasten-statt-toene"],
    }),
    tipps: [
      "Zähle die Stufen einer Tonleiter laut mit: 1, 2, 3 und so weiter.",
      "Der Oktavton ist der Grundton eine Oktave höher. Er ist die Stufe 8 und wird mitgezählt.",
      "In C-Dur sind es die Töne c d e f g a h c. Zähle sie.",
    ],
    erklaerung: "Die Stufen laufen von 1 bis 8. Stufe 8 ist der Oktavton, er heißt wie der Grundton. Das sind acht Töne.",
  };
}

function halbtoeneOktave(): Frage {
  return {
    auftrag: "Wie viele Halbtöne (Tastenschritte) liegen zwischen Grundton und Oktavton?",
    ...zahlOptionen("zwölf", {
      acht: ["Acht ist die Zahl der Töne in der Tonleiter. Gefragt ist, um wie viele Tasten du insgesamt weiterrückst.", "toene-statt-schritte"],
      sieben: ["Sieben ist die Zahl der Schritte der Tonleiter. Ein Ganzton rückt aber um zwei Tasten weiter.", "alle-schritte"],
      zehn: ["Rechne noch einmal: Zähle bei jedem Schritt der Tonleiter, um wie viele Tasten du weiterrückst.", "falsch-gerechnet"],
    }),
    tipps: [
      "Ein Halbton geht von einer Taste zur nächsten. Schwarze Tasten zählen mit.",
      "Ein Ganzton besteht aus zwei Halbtönen.",
      "In der Dur-Tonleiter gibt es fünf Ganztonschritte und zwei Halbtonschritte. Rechne zusammen.",
    ],
    erklaerung: "Fünf Ganztonschritte sind zehn Halbtöne, dazu kommen zwei Halbtonschritte. Das sind zwölf Halbtöne, also zwölf Tastenschritte vom Grundton bis zum Oktavton.",
  };
}

function einzelSchritt(z: Zufall): Frage {
  const j = z.next() < 0.4 ? z.pick([3, 7]) : z.pick([1, 2, 4, 5, 6]);
  const halb = j === 3 || j === 7;
  const falschText = halb ? "Ganzton" : "Halbton";
  return {
    auftrag: "Welcher Schritt liegt in jeder Dur-Tonleiter an dieser Stelle?",
    reiz: `Zwischen Stufe ${j} und Stufe ${j + 1}`,
    richtig: halb ? "Halbton" : "Ganzton",
    falsche: [
      { text: falschText, hinweis: "Prüfe an C-Dur: Liegt zwischen den beiden Tönen eine Taste? Schwarze Tasten zählen mit.", fehlercode: "halbton-ganzton" },
      { text: "Das hängt von der Tonart ab", hinweis: "Der Bauplan ist in jeder Dur-Tonleiter gleich. Darum kannst du ihn an C-Dur ablesen.", fehlercode: "bauplan-tonartabhaengig" },
    ],
    tipps: [
      "Denke an C-Dur: Dort kannst du den Schritt an den Tasten ablesen.",
      "In C-Dur ist ein Schritt ein Halbton, wenn keine Taste dazwischen liegt: bei e zu f und bei h zu c.",
      "Das sind die Stufen 3 zu 4 und 7 zu 8. Der Bauplan ist in jeder Dur-Tonleiter gleich.",
    ],
    erklaerung: `Von Stufe ${j} zu Stufe ${j + 1} ist es in jeder Dur-Tonleiter ${halb ? "ein Halbton" : "ein Ganzton"}. In C-Dur ist das ${["c zu d", "d zu e", "e zu f", "f zu g", "g zu a", "a zu h", "h zu c"][j - 1]}.`,
  };
}

function aufbauAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const fragen = stufe === 1 ? [halbtonStellen, einzelSchritt, anzahlHalbtonschritte, anzahlToene] : [halbtonStellen, einzelSchritt, schrittfolge, anzahlGanztonschritte, halbtoeneOktave];
  const f = z.pick(fragen)(z);
  const { optionen, richtig } = mischeOptionen(z, { text: f.richtig }, f.falsche);
  return {
    id: AUFBAU_ID,
    seed,
    format: "S",
    ...kopf(AUFBAU),
    titel: "Der Bauplan von Dur",
    auftrag: f.auftrag,
    ...(f.reiz ? { reiz: { art: "text" as const, text: f.reiz } } : {}),
    tipps: f.tipps,
    erklaerung: f.erklaerung,
    optionen,
    richtig,
  };
}

// ---------------------------------------------------------------- 2.2 Dur-Tonleitern bilden

/** Fehlende Stufe 2 bis 7 (Index 1 bis 6); auf Stufe 1 öfter eine mit Vorzeichen */
function fehlendeStufe(z: Zufall, toene: readonly Ton[], stufe: Level): number {
  const alle = [1, 2, 3, 4, 5, 6];
  const mitVz = alle.filter((i) => toene[i].vz !== 0);
  return stufe === 1 && mitVz.length > 0 && z.next() < 0.7 ? z.pick(mitVz) : z.pick(alle);
}

const LUECKE_TIPPS = (toene: readonly Ton[], k: number): readonly [string, string, string] => [
  toene[k].stamm === "h" ? "Jeder Stammton kommt in einer Tonleiter genau einmal vor: c d e f g a h. Welcher fehlt in der Reihe?" : "Jeder Buchstabe kommt in einer Tonleiter genau einmal vor. Welcher Buchstabe fehlt in der Reihe?",
  "Prüfe dann den Schritt vom Ton davor zum gesuchten Ton: Ganzton oder Halbton? Die Halbtonschritte liegen zwischen Stufe 3 und 4 sowie zwischen Stufe 7 und 8.",
  `Der gesuchte Ton ${toene[k].stamm === "h" ? "ist der Stammton h" : `hat den Buchstaben ${toene[k].stamm}`}. Prüfe, ob er ein Vorzeichen braucht, damit der Schritt vom Ton davor ${DUR_SCHRITTE[k - 1] === 1 ? "ein Halbton" : "ein Ganzton"} ist.`,
];

/** Begründung der Schreibweise; der Stammton h heißt mit b davor „b“ und braucht eine eigene Formulierung */
function stammSatz(ziel: Ton): string {
  if (ziel.stamm === "h") return ziel.vz === -1 ? "Der Stammton h fehlt in der Reihe. Mit einem b davor heißt er b." : "Der Stammton h fehlt in der Reihe, also muss er hier stehen.";
  return `Der Buchstabe ${ziel.stamm} fehlt in der Reihe, also darf kein anderer Buchstabe stehen.`;
}

function lueckeErklaerung(toene: readonly Ton[], k: number): string {
  const ziel = toene[k];
  const schritt = DUR_SCHRITTE[k - 1] === 1 ? "ein Halbton" : "ein Ganzton";
  return `Der fehlende Ton ist ${nm(ziel)}, die ${k + 1}. Stufe. ${
    ziel.vz === 0 ? `Ohne Vorzeichen ist der Schritt von ${nm(toene[k - 1])} zu ${nm(ziel)} ${schritt}.` : `Er braucht ${ziel.vz === 1 ? "ein Kreuz" : "ein b"}, damit der Schritt von ${nm(toene[k - 1])} zu ${nm(ziel)} ${schritt} wird.`
  } ${stammSatz(ziel)}`;
}

const FEHLT_ID = "mu6-tonleiter-fehlender-ton";

function fehlenderTonAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const t = tonartVon(z.pick(STUFEN_TONARTEN[stufe]));
  const toene = tonleiterVon(t, 4);
  const k = fehlendeStufe(z, toene, stufe);
  const ziel = toene[k];
  const doppelt = (n: string): Falsch => ({ text: n, hinweis: `Der Buchstabe von ${n} steht schon in der Reihe. In einer Tonleiter kommt jeder Buchstabe genau einmal vor.`, fehlercode: "buchstabe-doppelt" });
  const nachbarn = [nm(toene[k - 1]), nm(toene[k + 1])];
  const kandidaten: Falsch[] = [];
  if (ziel.vz !== 0) {
    kandidaten.push({ text: ziel.stamm, hinweis: "Der Buchstabe stimmt, aber es fehlt etwas. Prüfe den Schritt vom Ton davor: Ist er ein Ganzton oder ein Halbton?", fehlercode: "vorzeichen-vergessen" });
    kandidaten.push({ text: nm(andersGeschrieben(ziel)), hinweis: "Das ist dieselbe Taste, aber anders geschrieben. In einer Tonleiter kommt jeder Buchstabe genau einmal vor. Welcher Buchstabe fehlt in der Reihe?", fehlercode: "schreibweise-falsch" });
    const gegenteil: Ton = { ...ziel, vz: ziel.vz === 1 ? -1 : 1 };
    const zusatz: Falsch[] = [];
    if (stufe > 1 && gebraeuchlich(gegenteil)) zusatz.push({ text: nm(gegenteil), hinweis: "Kreuz und b sind verwechselt: Ein Kreuz erhöht den Ton, ein b erniedrigt ihn. Prüfe den Abstand zum Ton davor.", fehlercode: "vorzeichen-falsch" });
    zusatz.push(...nachbarn.map(doppelt));
    kandidaten.push(...z.mischen(zusatz));
  } else {
    const mehr: Ton = { ...ziel, vz: 1 };
    const weniger: Ton = { ...ziel, vz: -1 };
    const mitVz: Falsch[] = [];
    if (gebraeuchlich(mehr)) mitVz.push({ text: nm(mehr), hinweis: "Dieser Ton wäre einen Halbton zu hoch. Prüfe den Schritt vom Ton davor.", fehlercode: "vorzeichen-zuviel" });
    if (gebraeuchlich(weniger)) mitVz.push({ text: nm(weniger), hinweis: "Dieser Ton wäre einen Halbton zu tief. Prüfe den Schritt vom Ton davor.", fehlercode: "vorzeichen-zuviel" });
    kandidaten.push(...z.mischen([...mitVz.slice(0, 1), ...nachbarn.map(doppelt), ...mitVz.slice(1)]));
  }
  const gesehen = new Set([nm(ziel)]);
  const falsche: Falsch[] = [];
  for (const f of kandidaten) {
    if (gesehen.has(f.text)) continue;
    gesehen.add(f.text);
    falsche.push(f);
    if (falsche.length === 3) break;
  }
  const { optionen, richtig } = mischeOptionen(z, { text: nm(ziel) }, falsche);
  return {
    id: FEHLT_ID,
    seed,
    format: "S",
    ...kopf(BILDEN),
    titel: "Die Lücke in der Tonleiter",
    auftrag: `Welcher Ton fehlt in der ${t.name}-Tonleiter?`,
    tipps: LUECKE_TIPPS(toene, k),
    erklaerung: lueckeErklaerung(toene, k),
    reiz: { art: "text", text: toene.map((x, i) => (i === k ? "?" : nm(x))).join(" ") },
    optionen,
    richtig,
  };
}

const TASTE_ID = "mu6-tonleiter-taste";

function tasteAufgabe(seed: number, stufe: Level): AufgabeK {
  const z = zufall(seed);
  const t = tonartVon(z.pick(STUFEN_TONARTEN[stufe]));
  const toene = tonleiterVon(t, 4);
  const k = fehlendeStufe(z, toene, stufe);
  const ziel = toene[k];
  const grund = midi(toene[0]);
  // Die Klaviatur beginnt und endet auf einer weißen Taste, damit alle Töne der Tonleiter Platz haben
  const von = istSchwarz(grund) ? grund - 1 : grund;
  const oben = grund + 12;
  const bis = istSchwarz(oben) ? oben + 1 : oben;
  const schritt = DUR_SCHRITTE[k - 1] === 1 ? "ein Halbton" : "ein Ganzton";
  return {
    id: TASTE_ID,
    seed,
    format: "K",
    ...kopf(BILDEN),
    titel: "Die fehlende Taste",
    auftrag: `Eine Taste der ${t.name}-Tonleiter fehlt noch. Tippe sie.`,
    tipps: [
      "Schau auf die Reihe der markierten Tasten. Zwischen welchen zwei markierten Tasten fehlt eine Stufe?",
      "Die Schritte einer Dur-Tonleiter sind Ganzton, Ganzton, Halbton, Ganzton, Ganzton, Ganzton, Halbton. Prüfe, wie weit die Lücke von der Taste davor entfernt ist.",
      `Die fehlende Taste ist die ${k + 1}. Stufe. Von der Taste davor (${nm(toene[k - 1])}) geht es ${schritt} nach oben.`,
    ],
    erklaerung: `Die fehlende Taste ist ${nm(ziel)}, die ${k + 1}. Stufe. Von ${nm(toene[k - 1])} zu ${nm(ziel)} ist es ${schritt}. ${
      ziel.vz === 0 ? "" : `${ziel.stamm === "h" ? "Der Stammton h" : `Der Buchstabe ${ziel.stamm}`} fehlt in der Reihe, deshalb schreibt man ${nm(ziel)} und nicht ${nm(andersGeschrieben(ziel))}.`
    }`.trim(),
    reiz: { art: "text", text: t.name },
    von,
    bis,
    ziel: midi(ziel),
    zielTon: ziel,
    vorgabe: toene.filter((_, i) => i !== k).map(midi),
  };
}

const PRUEFEN_ID = "mu6-tonleiter-pruefen";

interface Variante {
  toene: Ton[];
  hinweis: string;
  fehlercode: string;
  gruppe: "vergessen" | "doppelt" | "vertauscht" | "wiederholt" | "sonst";
}

function pruefenAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const t = tonartVon(z.pick(STUFEN_TONARTEN[stufe]));
  const toene = tonleiterVon(t, 4);
  const text = (ts: readonly Ton[]) => ts.map(nm).join(" ");
  const mitVz = [0, 1, 2, 3, 4, 5, 6].filter((i) => toene[i].vz !== 0);
  const ohneVz = [1, 2, 3, 4, 5, 6].filter((i) => toene[i].vz === 0);
  // Stufe 8 ist der Oktavton von Stufe 1: Wird Stufe 1 geändert, ändert sich Stufe 8 mit, sonst verriete der gleiche Anfang und Schluss die Lösung
  const ersetze = (i: number, neu: Ton) => toene.map((x, k) => (k === i || (i === 0 && k === 7) ? neu : x));
  const varianten: Variante[] = [];
  for (const i of mitVz) {
    const v = ersetze(i, { ...toene[i], vz: 0 });
    varianten.push({ toene: v, hinweis: fehlerschrittHinweis(v), fehlercode: "vorzeichen-vergessen", gruppe: "vergessen" });
    const anders = andersGeschrieben(toene[i]);
    if (gebraeuchlich(anders)) {
      varianten.push({
        toene: ersetze(i, anders),
        hinweis: "In dieser Tonfolge kommt ein Buchstabe doppelt vor. In einer Tonleiter kommt jeder Buchstabe genau einmal vor.",
        fehlercode: "buchstabe-doppelt",
        gruppe: "doppelt",
      });
    }
  }
  for (const i of ohneVz) {
    for (const vz of [1, -1] as const) {
      const neu: Ton = { ...toene[i], vz };
      if (!gebraeuchlich(neu)) continue;
      const v = ersetze(i, neu);
      varianten.push({ toene: v, hinweis: fehlerschrittHinweis(v), fehlercode: "vorzeichen-zuviel", gruppe: "sonst" });
    }
    // Vorzeichen der Tonart an die falsche Stufe gesetzt
    if (mitVz.length > 0) {
      const von = z.pick(mitVz);
      const neu: Ton = { ...toene[i], vz: toene[von].vz };
      if (!gebraeuchlich(neu)) continue;
      const v = ersetze(von, { ...toene[von], vz: 0 }).map((x, k) => (k === i ? neu : x));
      varianten.push({ toene: v, hinweis: fehlerschrittHinweis(v), fehlercode: "vorzeichen-falsche-stufe", gruppe: "sonst" });
    }
  }
  // Ablenker ohne Vorzeichen-Fehler: zwei Töne vertauscht oder ein Buchstabe doppelt (bei C-Dur sonst die einzige Folge ohne Vorzeichen)
  for (let i = 1; i <= 5; i++) {
    const v = [...toene];
    [v[i], v[i + 1]] = [v[i + 1], v[i]];
    varianten.push({ toene: v, hinweis: "Zwei Töne stehen in der falschen Reihenfolge. In einer Tonleiter folgen die Buchstaben der Reihe nach.", fehlercode: "reihenfolge-vertauscht", gruppe: "vertauscht" });
  }
  for (let i = 2; i <= 6; i++) {
    varianten.push({ toene: ersetze(i, toene[i - 1]), hinweis: "In dieser Tonfolge kommt ein Buchstabe doppelt vor. In einer Tonleiter kommt jeder Buchstabe genau einmal vor.", fehlercode: "buchstabe-doppelt", gruppe: "wiederholt" });
  }
  const richtigText = text(toene);
  const gesehen = new Set([richtigText]);
  const falsche: Falsch[] = [];
  const nimm = (v: Variante | undefined) => {
    if (!v || gesehen.has(text(v.toene))) return;
    gesehen.add(text(v.toene));
    falsche.push({ text: text(v.toene), hinweis: v.hinweis, fehlercode: v.fehlercode });
  };
  for (const gruppe of (mitVz.length > 0 ? ["vergessen", "doppelt"] : ["vertauscht", "wiederholt"]) as ("vergessen" | "doppelt" | "vertauscht" | "wiederholt")[]) {
    const g = varianten.filter((v) => v.gruppe === gruppe);
    if (g.length > 0) nimm(z.pick(g));
  }
  for (const v of z.mischen(varianten)) {
    if (falsche.length === 3) break;
    nimm(v);
  }
  const { optionen, richtig } = mischeOptionen(z, { text: richtigText }, falsche);
  const anzahl = t.vorzeichen.length;
  return {
    id: PRUEFEN_ID,
    seed,
    format: "S",
    ...kopf(BILDEN),
    titel: "Welche Tonfolge stimmt?",
    auftrag: `Welche Tonfolge ist die ${t.name}-Tonleiter?`,
    tipps: [
      "Jeder Buchstabe kommt in einer Tonleiter genau einmal vor. Streiche die Folgen, in denen ein Buchstabe doppelt steht.",
      "Prüfe bei den übrigen Folgen die Schritte: Halbtonschritte gibt es nur zwischen Stufe 3 und 4 sowie zwischen Stufe 7 und 8.",
      anzahl === 0 ? `${t.name} hat gar kein Vorzeichen. Prüfe, welche Folge ohne Vorzeichen auskommt.` : `${t.name} hat ${ZAHLWORT[anzahl]} ${anzahl === 1 ? "Vorzeichen" : "Vorzeichen"}. Zähle in jeder Folge die Vorzeichen.`,
    ],
    erklaerung:
      anzahl === 0
        ? `Richtig ist ${richtigText}. C-Dur braucht kein Vorzeichen: Die Halbtonschritte e zu f und h zu c liegen von selbst an der richtigen Stelle.`
        : `Richtig ist ${richtigText}. ${liste(vorzeichenNamen(t))} sorgt dafür, dass die Halbtonschritte zwischen Stufe 3 und 4 sowie zwischen Stufe 7 und 8 liegen. Jeder Buchstabe kommt genau einmal vor.`,
    optionen,
    richtig,
  };
}

// ---------------------------------------------------------------- 2.3 Tonart und Vorzeichen

const KREUZE = KREUZ_REIHE.slice(0, 3).map((s) => vorzeichenName(s, 1));
const BES = B_REIHE.slice(0, 3).map((s) => vorzeichenName(s, -1));
const reiheVon = (t: Tonart) => (t.art === "b" ? BES : KREUZE);
const MAX_VZ: Record<Level, number> = { 1: 1, 2: 2, 3: 3 };

const VZ_ID = "mu6-tonart-vorzeichen";

function vorzeichenFragen(z: Zufall, stufe: Level): Frage {
  const mitVz = tonartenVon(stufe).filter((t) => t.vorzeichen.length > 0);
  const t = z.pick(mitVz);
  const n = t.vorzeichen.length;
  const eigene = reiheVon(t);
  const andere = t.art === "b" ? KREUZE : BES;
  const richtig = eigene.slice(0, n);
  const pool: Falsch[] = [];
  pool.push({ text: liste(andere.slice(0, n)), hinweis: "Kreuze und b sind verwechselt. Überlege: Welche Tonarten haben Kreuze und welche haben b?", fehlercode: "kreuz-b-verwechselt" });
  const rest: Falsch[] = [];
  if (n >= 2) rest.push({ text: liste(eigene.slice(0, n - 1)), hinweis: `Hier fehlt ein Vorzeichen. Zähle noch einmal, wie viele ${t.art === "b" ? "b" : "Kreuze"} die Tonart hat.`, fehlercode: "vorzeichen-zuwenig" });
  if (n + 1 <= MAX_VZ[stufe]) rest.push({ text: liste(eigene.slice(0, n + 1)), hinweis: `Hier steht ein Vorzeichen zu viel. Zähle noch einmal, wie viele ${t.art === "b" ? "b" : "Kreuze"} die Tonart hat.`, fehlercode: "vorzeichen-zuviel" });
  rest.push({
    text: liste(eigene.slice(1, Math.min(n + 1, 3))),
    hinweis: n === 1 ? `Das ist erst das zweite ${t.art === "b" ? "b" : "Kreuz"}. Welches kommt als erstes?` : "Die Vorzeichen kommen immer in derselben Reihenfolge dazu. Hier stimmt die Reihenfolge nicht.",
    fehlercode: "reihenfolge-falsch",
  });
  rest.push({ text: "keine Vorzeichen", hinweis: "Diese Tonart hat Vorzeichen. Nur eine Dur-Tonart hat gar keine.", fehlercode: "vorzeichen-vergessen" });
  const gesehen = new Set([liste(richtig)]);
  const falsche: Falsch[] = [];
  for (const f of [...pool, ...z.mischen(rest)]) {
    if (gesehen.has(f.text)) continue;
    gesehen.add(f.text);
    falsche.push(f);
    if (falsche.length === 3) break;
  }
  const kreuzArt = t.art === "kreuz";
  return {
    auftrag: "Welche Vorzeichen hat diese Tonart?",
    reiz: t.name,
    richtig: liste(richtig),
    falsche,
    tipps: [
      "Überlege zuerst: Hat die Tonart Kreuze oder b?",
      "Die Vorzeichen kommen in einer festen Reihenfolge dazu. Bei den Kreuzen sind die Buchstaben f, c, g, bei den b sind es h, e, a.",
      kreuzArt
        ? `Das letzte Kreuz liegt einen Halbton unter dem Grundton. ${t.name} hat ${ZAHLWORT[n]} ${kreuzWort(n)}.`
        : `Bei Tonarten mit b ist der Grundton das vorletzte b. Nur F-Dur hat ein einzelnes b. ${t.name} hat ${ZAHLWORT[n]} b.`,
    ],
    erklaerung: `${t.name} hat ${ZAHLWORT[n]} ${kreuzArt ? kreuzWort(n) : "b"}: ${liste(richtig)}. Die ${kreuzArt ? "Kreuze" : "b"} kommen immer in der Reihenfolge ${liste(eigene)} dazu.`,
  };
}

function beschreibung(t: Tonart, mitNamen: boolean): string {
  const n = t.vorzeichen.length;
  if (n === 0) return "keine Vorzeichen";
  const wort = t.art === "kreuz" ? `${ZAHLWORT[n]} ${kreuzWort(n)}` : `${ZAHLWORT[n]} b`;
  const namen = vorzeichenNamen(t);
  return mitNamen && !(t.art === "b" && n === 1) ? `${wort}, nämlich ${liste(namen)}` : wort;
}

function tonartFrage(z: Zufall, stufe: Level): Frage {
  const alle = tonartenVon(stufe);
  const t = z.pick(alle);
  const n = t.vorzeichen.length;
  const namen = vorzeichenNamen(t);
  const falsche: Falsch[] = z.auswahl(alle.filter((x) => x.name !== t.name), 3).map((x) => {
    const m = x.vorzeichen.length;
    if (n === 0) return { text: x.name, hinweis: `${x.name} hat ${ZAHLWORT[m]} ${x.art === "kreuz" ? kreuzWort(m) : "b"}. Gesucht ist die Tonart ohne Vorzeichen.`, fehlercode: "anzahl-falsch" };
    if (m === 0) return { text: x.name, hinweis: "C-Dur hat gar keine Vorzeichen. Hier sind welche gefragt.", fehlercode: "vorzeichen-vergessen" };
    if (x.art !== t.art) {
      return { text: x.name, hinweis: `Das ist eine Tonart mit ${x.art === "kreuz" ? "Kreuzen" : "b"}. Gesucht ist eine Tonart mit ${t.art === "kreuz" ? "Kreuzen" : "b"}.`, fehlercode: "kreuz-b-verwechselt" };
    }
    if (t.art === "b" && nm({ ...x.grundton, oktave: 4 }) === namen[n - 1]) {
      return n === 1
        ? { text: x.name, hinweis: `${x.name} hat ${ZAHLWORT[m]} b. Mit nur einem b heißt die Tonart nicht nach diesem b. Das ist die Ausnahme.`, fehlercode: "grundton-einziges-b" }
        : { text: x.name, hinweis: "Du hast den Grundton am falschen b abgelesen. Bei Tonarten mit b ist der Grundton das vorletzte b.", fehlercode: "grundton-falsch" };
    }
    return { text: x.name, hinweis: `${x.name} hat ${ZAHLWORT[m]} ${t.art === "kreuz" ? kreuzWort(m) : "b"}. Gezeigt ist eine andere Anzahl. Zähle noch einmal.`, fehlercode: "anzahl-falsch" };
  });
  const letzte = namen[n - 1];
  const tipp3 =
    n === 0
      ? "Diese Tonleiter beginnt auf dem Ton c."
      : t.art === "kreuz"
        ? `Das letzte Kreuz ist ${letzte}. Der Grundton liegt einen Halbton darüber.`
        : n === 1
          ? "Mit einem einzigen b gibt es kein vorletztes b. Das ist die Ausnahme: Merke dir die Tonart F-Dur."
          : `Das vorletzte b ist ${namen[n - 2]}. Das ist der Grundton.`;
  return {
    auftrag: "Welche Dur-Tonart hat diese Vorzeichen?",
    reiz: beschreibung(t, z.next() < 0.5).replace(/^./, (c) => c.toUpperCase()),
    richtig: t.name,
    falsche,
    tipps: [
      "Überlege zuerst: Welche Tonarten haben Kreuze, welche haben b, welche keine Vorzeichen?",
      n === 0
        ? "Die Tonleiter besteht nur aus den weißen Tasten c d e f g a h."
        : t.art === "kreuz"
          ? "Bei Tonarten mit Kreuzen liegt der Grundton einen Halbton über dem letzten Kreuz."
          : n === 1
            ? "Bei Tonarten mit b ist der Grundton das vorletzte b. Mit nur einem b gibt es eine Ausnahme."
            : "Bei Tonarten mit b ist der Grundton das vorletzte b.",
      tipp3,
    ],
    erklaerung:
      n === 0
        ? "C-Dur kommt ohne Vorzeichen aus: Alle Töne sind weiße Tasten."
        : `${t.name} hat ${beschreibung(t, false)}: ${liste(namen)}. ${t.art === "kreuz" ? `Der Grundton ${nm({ ...t.grundton, oktave: 4 })} liegt einen Halbton über dem letzten Kreuz ${letzte}.` : n === 1 ? "Die Tonart mit einem einzigen b ist F-Dur." : `Der Grundton ${nm({ ...t.grundton, oktave: 4 })} ist das vorletzte b.`}`,
  };
}

function vorzeichenAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const f = z.next() < 0.5 ? vorzeichenFragen(z, stufe) : tonartFrage(z, stufe);
  const { optionen, richtig } = mischeOptionen(z, { text: f.richtig }, f.falsche);
  return {
    id: VZ_ID,
    seed,
    format: "S",
    ...kopf(TONART),
    titel: "Tonarten und ihre Vorzeichen",
    auftrag: f.auftrag,
    ...(f.reiz ? { reiz: { art: "text" as const, text: f.reiz } } : {}),
    tipps: f.tipps,
    erklaerung: f.erklaerung,
    optionen,
    richtig,
  };
}

const REIHE_ID = "mu6-vorzeichen-reihenfolge";
const ORDINAL = ["", "erstes", "zweites", "drittes"] as const;

function reihenfolgeAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const art = z.pick(["kreuz", "b"] as const);
  const eigene = art === "kreuz" ? KREUZE : BES;
  const andere = art === "kreuz" ? BES : KREUZE;
  const wort = art === "kreuz" ? "Kreuz" : "b";
  // Stufe 1: nur die ersten beiden und der Schritt von C-Dur; Stufe 2: alle drei und „kommt dazu“ bei G, D und F, B; Stufe 3: alle Schritte
  const schritte: { von: string; nach: string; index: number }[] =
    stufe === 3
      ? art === "kreuz"
        ? [{ von: "C-Dur", nach: "G-Dur", index: 0 }, { von: "G-Dur", nach: "D-Dur", index: 1 }, { von: "D-Dur", nach: "A-Dur", index: 2 }]
        : [{ von: "C-Dur", nach: "F-Dur", index: 0 }, { von: "F-Dur", nach: "B-Dur", index: 1 }, { von: "B-Dur", nach: "Es-Dur", index: 2 }]
      : stufe === 2
        ? art === "kreuz"
          ? [{ von: "C-Dur", nach: "G-Dur", index: 0 }, { von: "G-Dur", nach: "D-Dur", index: 1 }]
          : [{ von: "C-Dur", nach: "F-Dur", index: 0 }, { von: "F-Dur", nach: "B-Dur", index: 1 }]
        : art === "kreuz"
          ? [{ von: "C-Dur", nach: "G-Dur", index: 0 }]
          : [{ von: "C-Dur", nach: "F-Dur", index: 0 }];
  // Stufe 1 fragt nur nach den ersten beiden Gliedern der Reihe, auch in den Ablenkern
  const grenze = stufe === 1 ? 2 : 3;
  const frageArt = z.pick(["platz", "nachbar", ...(schritte.length > 0 ? ["dazu"] : [])] as const);
  const schritt = frageArt === "dazu" ? z.pick(schritte) : undefined;
  const index = schritt ? schritt.index : z.int(0, grenze - 1);
  const richtig = eigene[index];
  const falsche: Falsch[] = eigene
    .slice(0, grenze)
    .map((n, i) => ({ n, i }))
    .filter(({ i }) => i !== index)
    .map(({ n, i }) => ({
      text: n,
      hinweis: i < index ? `Dieses ${wort} kommt schon früher in der Reihe${schritt ? ` und ${schritt.von} hat es schon` : ""}.` : `Dieses ${wort} kommt erst später in der Reihe.`,
      fehlercode: i < index ? "reihenfolge-zu-frueh" : "reihenfolge-zu-spaet",
    }));
  falsche.push({
    text: andere[index],
    hinweis: schritt
      ? `${schritt.nach} hat ${art === "kreuz" ? "Kreuze, keine b" : "b, keine Kreuze"}. Dieses Vorzeichen passt nicht dazu.`
      : `Das ist ${art === "kreuz" ? "ein b" : "ein Kreuz"}. Gefragt ist nach ${art === "kreuz" ? "Kreuzen" : "b"}.`,
    fehlercode: "kreuz-b-verwechselt",
  });
  const platzReiz = `Das ${ORDINAL[index + 1].replace(/s$/, "")} ${wort}`;
  const nachbarReiz = (): string => {
    const nach = index >= 1 && (index + 1 >= grenze || z.next() < 0.5);
    return `Reihe der ${art === "kreuz" ? "Kreuze" : "b"}: ${nach ? `${eigene[index - 1]}, ?` : `?, ${eigene[index + 1]}`}`;
  };
  const { optionen, richtig: richtigId } = mischeOptionen(z, { text: richtig }, falsche);
  return {
    id: REIHE_ID,
    seed,
    format: "S",
    ...kopf(TONART),
    titel: "Vorzeichen der Reihe nach",
    auftrag: schritt ? "Welches Vorzeichen kommt dazu?" : frageArt === "nachbar" ? "Welches Vorzeichen fehlt in der Reihe?" : "Welches Vorzeichen ist gemeint?",
    reiz: { art: "text", text: schritt ? `Von ${schritt.von} zu ${schritt.nach}` : frageArt === "nachbar" ? nachbarReiz() : platzReiz },
    tipps: [
      "Die Vorzeichen kommen in jeder Tonart in derselben Reihenfolge dazu.",
      art === "kreuz" ? "Jede neue Tonart mit Kreuzen bekommt ein Kreuz mehr. G-Dur hat ein Kreuz, D-Dur hat zwei." : "Jede neue Tonart mit b bekommt ein b mehr. F-Dur hat ein b, B-Dur hat zwei.",
      `Die Buchstaben der ${art === "kreuz" ? "Kreuze sind f, c, g" : "b sind h, e, a"}. Zähle bis zur gesuchten Stelle und setze die richtige Endung.`,
    ],
    erklaerung: `Die ${art === "kreuz" ? "Kreuze" : "b"} kommen in der Reihenfolge ${liste(eigene)} dazu. ${index + 1 === 1 ? "Das erste" : `Das ${index + 1}.`} ist ${richtig}.`,
    optionen,
    richtig: richtigId,
  };
}

// ---------------------------------------------------------------- Einträge

const SCHRITT_STUFEN = { 1: "Nur C-Dur im Violinschlüssel.", 2: "Dazu G-Dur und F-Dur.", 3: "Alle Tonarten bis drei Vorzeichen." } as const;
const TONART_STUFEN = { 1: "C-Dur, G-Dur und F-Dur.", 2: "Dazu D-Dur und B-Dur (bis zwei Vorzeichen).", 3: "Dazu A-Dur und Es-Dur (bis drei Vorzeichen)." } as const;

export const JG6_2_EINTRAEGE: Katalogeintrag[] = [
  eintrag(AUFBAU, { id: "mu6-dur-schritt", format: "S", titel: "Schritte der Tonleiter", beschreibung: "Bestimmen, ob ein Schritt in einer Dur-Tonleiter ein Halbton oder ein Ganzton ist.", stufen: SCHRITT_STUFEN, generator: schrittAufgabe }),
  eintrag(AUFBAU, { id: "mu6-dur-aufbau", format: "S", titel: "Der Bauplan von Dur", beschreibung: "Den Bauplan der Dur-Tonleiter mit Halbton- und Ganztonschritten kennen.", stufen: { 1: "Lage der Halbtonschritte und Anzahlen.", 2: "Auch die ganze Schrittfolge." }, generator: aufbauAufgabe }),
  eintrag(BILDEN, { id: "mu6-tonleiter-fehlender-ton", format: "S", titel: "Die Lücke in der Tonleiter", beschreibung: "Den fehlenden Ton einer Dur-Tonleiter mit der richtigen Schreibweise finden.", stufen: TONART_STUFEN, generator: fehlenderTonAufgabe }),
  eintrag(BILDEN, { id: "mu6-tonleiter-taste", format: "K", titel: "Die fehlende Taste", beschreibung: "Die fehlende Taste einer Dur-Tonleiter auf der Klaviatur tippen.", stufen: TONART_STUFEN, generator: tasteAufgabe }),
  eintrag(BILDEN, { id: "mu6-tonleiter-pruefen", format: "S", titel: "Welche Tonfolge stimmt?", beschreibung: "Die richtig geschriebene Dur-Tonleiter unter ähnlichen Tonfolgen erkennen.", stufen: TONART_STUFEN, generator: pruefenAufgabe }),
  eintrag(TONART, { id: "mu6-tonart-vorzeichen", format: "S", titel: "Tonarten und ihre Vorzeichen", beschreibung: "Zu einer Dur-Tonart die Vorzeichen und zu Vorzeichen die Dur-Tonart finden.", stufen: TONART_STUFEN, generator: vorzeichenAufgabe }),
  eintrag(TONART, { id: "mu6-vorzeichen-reihenfolge", format: "S", titel: "Vorzeichen der Reihe nach", beschreibung: "Die Reihenfolge der Kreuze und der b kennen.", stufen: { 1: "Das erste und zweite Kreuz und b, auch von C-Dur aus.", 2: "Auch das dritte und was von Tonart zu Tonart dazukommt.", 3: "Alle Tonarten bis drei Vorzeichen." }, generator: reihenfolgeAufgabe }),
];
