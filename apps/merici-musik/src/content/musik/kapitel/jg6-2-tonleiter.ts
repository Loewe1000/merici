/**
 * Jahrgang 6, Kapitel 2 „Tonleitern“: Aufbau der Dur-Tonleiter, Dur-Tonleitern bilden, Tonart und Vorzeichen.
 * Übungs-ids stehen als String-Literal in dieser Datei (der Selbsttest ordnet so zu).
 *
 * Tonarten je Stufe: Jede Übung hat eigene Listen (Stufe 3 reicht bis vier Vorzeichen: E-Dur und As-Dur); C-Dur kommt nur dort vor,
 * wo „keine Vorzeichen“ gefragt ist. Das Zeichen (♯, ♭) und der Ton b werden in den Texten getrennt: das Zeichen als Symbol, der Ton als „b“.
 *
 * Fehlercodes dieses Kapitels (Stichwörter in zusammenfassung.ts), bestehende Übungen unverändert:
 *   taste-dazwischen, vorzeichen-uebersehen, halbton-ganzton, halbton-stelle-falsch, muster-moll, falsch-gezaehlt        Bauplan
 *   vorzeichen-vergessen, vorzeichen-zuviel, vorzeichen-falsch, buchstabe-doppelt, schreibweise-falsch                 Tonleitern bilden
 *   kreuz-b-verwechselt, anzahl-falsch, grundton-falsch, grundton-einziges-b, reihenfolge-falsch, vorzeichen-zuwenig    Tonart und Vorzeichen
 *   vorzeichen-richtung, oktave, nachbartaste, vorzeichen-fehlt, ton-verwechselt                                          Tasten, Noten, Fehlersuche
 * Hinweise bei falschen Antworten sind Prüffragen zur gewählten Antwort und nennen nie die Lösung.
 */
import { ausDiatonisch, diatonisch, gleich as gleichTon, grundname, istSchwarz, midi, tonAusMidi, tonName, type Schluessel, type Ton } from "@schule/noten/src/tonhoehe";
import { B_REIHE, DUR_SCHRITTE, KREUZ_REIHE, tonartDM, tonleiterVon, vorzeichenName, vorzeichenNamen, type Tonart, type TonartDM } from "@schule/noten/src/tonleiter";
import type { Level } from "../../types";
import type { Anzeige, AufgabeC, AufgabeK, AufgabeN, AufgabeS, AufgabeZ, FalschPaar, FalschTaste, FalschTon, Option, Schritt } from "../aufgaben";
import type { Katalogeintrag } from "../katalog";
import { zufall, type Zufall } from "../zufall";
import { bauePaare, type PaarEntwurf } from "../zuordnen-bau";
import { eintrag, kopf, mischeOptionen, orientierung } from "./hilfen";

const AUFBAU = "jg6-2-1";
const BILDEN = "jg6-2-2";
const TONART = "jg6-2-3";

type Falsch = Omit<Option, "id">;

const STUFEN_TONARTEN: Record<Level, readonly string[]> = {
  1: ["C-Dur", "G-Dur", "F-Dur"],
  2: ["C-Dur", "G-Dur", "F-Dur", "D-Dur", "B-Dur"],
  3: ["C-Dur", "G-Dur", "F-Dur", "D-Dur", "B-Dur", "A-Dur", "Es-Dur", "E-Dur", "As-Dur"],
};
/** Tonarten ohne C-Dur für die Übungen, in denen die Tonleiter ohne Vorzeichen zu wenig fordert */
const OHNE_C: Record<Level, readonly string[]> = {
  1: ["G-Dur", "F-Dur", "D-Dur"],
  2: ["G-Dur", "F-Dur", "D-Dur", "B-Dur", "A-Dur"],
  3: ["G-Dur", "F-Dur", "D-Dur", "B-Dur", "A-Dur", "Es-Dur", "E-Dur", "As-Dur"],
};

const CTON = ["c", "d", "e", "f", "g", "a", "h", "c"] as const;
const nm = (t: Ton) => grundname(t.stamm, t.vz);
const liste = (xs: readonly string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} und ${xs[xs.length - 1]}`);
const schrittWort = (s: number) =>
  s < 0 ? "ein Schritt abwärts" : s === 0 ? "gar kein Schritt nach oben" : s === 1 ? "ein Halbton" : s === 2 ? "ein Ganzton" : "mehr als ein Ganzton";
const ZAHLWORT = ["kein", "ein", "zwei", "drei", "vier", "fünf"] as const;
const kreuzWort = (n: number) => (n === 1 ? "Kreuz" : "Kreuze");
const zeichenVon = (art: Tonart["art"]) => (art === "b" ? "♭" : "♯");
const grossAnfang = (s: string) => s.replace(/^./, (c) => c.toUpperCase());
/** „zwei ♯“, „ein ♭“ (Zahl und Zeichen) */
const zahlZeichen = (art: Tonart["art"], n: number) => (n === 0 ? "keine Vorzeichen" : `${ZAHLWORT[n]} ${zeichenVon(art)}`);
/** Namen, die in Noten wirklich vorkommen (kein eis, his, fes, ces); Ablenker bleiben bei diesen */
const GEBRAEUCHLICH = new Set(["cis", "dis", "fis", "gis", "ais", "des", "es", "ges", "as", "b"]);
const gebraeuchlich = (t: Ton) => t.vz === 0 || GEBRAEUCHLICH.has(nm(t));
/** Dieselbe Taste anders geschrieben (fis wird ges) */
const andersGeschrieben = (t: Ton): Ton => tonAusMidi(midi(t), t.vz === 1 ? -1 : 1);
const vorzeichenNamenVon = (t: Tonart) => vorzeichenNamen(t);

/** Merkregel zum Grundton; sie nennt nie eine Tonart und nie ein Vorzeichen */
function merkregel(t: Tonart): string {
  if (t.art === "keine") return "Ohne Vorzeichen stehen alle Töne auf weißen Tasten.";
  if (t.art === "kreuz") return "Der Grundton liegt einen Halbton über dem letzten ♯.";
  if (t.vorzeichen.length === 1) return "Bei nur einem ♭ gilt die Regel vom vorletzten ♭ nicht, das ist eine Ausnahme.";
  return "Der Grundton ist das vorletzte ♭.";
}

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
  const t = tonartDM(z.pick(SCHRITT_TONARTEN[stufe]));
  const toene = tonleiterVon(t, 4);
  // Mindestens die Hälfte Halbtonschritte; ab Stufe 2 öfter Schritte, an denen ein Vorzeichen beteiligt ist
  const gewollt = z.next() < 0.5 ? 1 : 2;
  const klasse = [1, 2, 3, 4, 5, 6, 7].filter((i) => DUR_SCHRITTE[i - 1] === gewollt);
  const mitVorzeichen = stufe > 1 ? klasse.filter((i) => toene[i - 1].vz !== 0 || toene[i].vz !== 0) : [];
  const j = mitVorzeichen.length > 0 && z.next() < 0.6 ? z.pick(mitVorzeichen) : z.pick(klasse);
  const a = toene[j - 1];
  const b = toene[j];
  const halb = gewollt === 1;
  const beide = a.vz !== 0 && b.vz !== 0;
  const eins = (a.vz !== 0) !== (b.vz !== 0);
  const zeichen = (a.vz || b.vz) === 1 ? "♯" : "♭";
  const vorstellen = `Stell dir ${nm(a)} und ${nm(b)} auf der Klaviatur vor`;
  const vzHinweis = eins
    ? `Eine der beiden Noten hat ein Vorzeichen, es verschiebt die Taste um einen Halbton. ${vorstellen}: Wie viele Tasten liegen jetzt dazwischen?`
    : `Beide Noten tragen ein ${zeichen}, das verschiebt beide Tasten gleich weit. ${vorstellen}: Wie viele Tasten liegen dazwischen?`;
  const falsch: Falsch = halb
    ? eins || beide
      ? { text: "Ganzton", hinweis: vzHinweis, fehlercode: "vorzeichen-uebersehen" }
      : { text: "Ganzton", hinweis: `Bei einem Ganzton liegt genau eine Taste dazwischen. ${vorstellen}: Findest du dazwischen eine, auch eine schwarze?`, fehlercode: "taste-dazwischen" }
    : eins || beide
      ? { text: "Halbton", hinweis: vzHinweis, fehlercode: "vorzeichen-uebersehen" }
      : { text: "Halbton", hinweis: `Bei einem Halbton liegt gar keine Taste dazwischen. ${vorstellen}: Liegt dort wirklich keine, auch keine schwarze?`, fehlercode: "taste-dazwischen" };
  const { optionen, richtig } = mischeOptionen(z, { text: halb ? "Halbton" : "Ganzton" }, [falsch]);
  return {
    id: SCHRITT_ID,
    seed,
    format: "S",
    ...kopf(AUFBAU),
    titel: "Schritte der Tonleiter",
    auftrag: stufe > 1 ? `Die Noten gehören zu ${t.name}. Ist der Schritt zwischen ihnen ein Halbton oder ein Ganzton?` : "Ist der Schritt zwischen den beiden Noten ein Halbton oder ein Ganzton?",
    tipps: [
      "Stell dir die Klaviatur vor: Liegt zwischen den beiden Tönen eine Taste, auch eine schwarze?",
      "Eine Taste dazwischen: Ganzton. Keine Taste dazwischen: Halbton. Zwischen e und f sowie zwischen h und c liegt keine schwarze Taste.",
      a.vz !== 0 || b.vz !== 0
        ? `Ein ♯ rückt die Taste einen Halbton nach rechts, ein ♭ einen Halbton nach links. Stell dir danach ${nm(a)} und ${nm(b)} vor und zähle die Tasten dazwischen.`
        : `Es geht um die Töne ${nm(a)} und ${nm(b)}. Stell dir diese beiden Tasten vor und zähle, wie viele Tasten zwischen ihnen liegen.`,
    ],
    erklaerung: `Von Stufe ${j} (${nm(a)}) zu Stufe ${j + 1} (${nm(b)}) ${halb ? "liegt keine Taste dazwischen: Das ist ein Halbton" : "liegt eine Taste dazwischen: Das ist ein Ganzton"}. In jeder Dur-Tonleiter liegen die Halbtonschritte zwischen Stufe 3 und 4 sowie zwischen Stufe 7 und 8.`,
    // Nur die beiden gefragten Noten (mit ihrer Stufenzahl in Stufe 1): Beschriftungen zählen nicht zum Fingerabdruck, die Töne schon
    reiz: { art: "noten", schluessel: "violin", toene: [a, b], ...(stufe === 1 ? { beschriftung: [String(j), String(j + 1)] } : {}) },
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
  reiz?: Anzeige;
}

/** C-Dur auf der Klaviatur: Grundton und Oktavton markiert, alle weißen Tasten mit Namen */
const C_KLAVIATUR: Anzeige = { art: "klaviatur", von: 60, bis: 72, markiert: [60, 72], namen: [60, 62, 64, 65, 67, 69, 71, 72] };

/** Prüffrage zu einem Schritt der C-Dur-Tonleiter (x = Stufe, von der der Schritt ausgeht) */
const stufenPruefung = (x: number) => `Prüfe zwischen Stufe ${x} und ${x + 1} an C-Dur: ${CTON[x - 1]} zu ${CTON[x]}. Liegt dort wirklich keine schwarze Taste dazwischen?`;

/**
 * Halbtonstellen der Ablenker (Stufe, von der der Halbton ausgeht) als Würfel um die Lösung {3, 7}: {a, 7}, {3, b} und {a, b}.
 * So kommt jede Stelle in genau zwei Optionen vor, und weder die häufigsten Teile noch die „Mitte“ führen zur Lösung.
 * Keine zwei Halbtöne direkt hintereinander.
 */
function halbtonWuerfel(z: Zufall): [number, number][] {
  const kombis: [number, number][] = [];
  for (const a of [1, 2, 4, 5]) for (const b of [1, 2, 5, 6]) if (Math.abs(a - b) >= 2) kombis.push([a, b]);
  const [a, b] = z.pick(kombis);
  const sortiert = (p: [number, number]): [number, number] => (p[0] < p[1] ? p : [p[1], p[0]]);
  return [sortiert([a, 7]), sortiert([3, b]), sortiert([a, b])];
}

/** Stufe 1, erste Fassung: Halbtonschritte als Stufenpaare */
function halbtonStufen(z: Zufall): Frage {
  const text = ([a, b]: readonly [number, number]) => `zwischen ${a} und ${a + 1} sowie zwischen ${b} und ${b + 1}`;
  const falsche: Falsch[] = halbtonWuerfel(z).map((paar) => ({
    text: text(paar),
    hinweis: stufenPruefung(paar.find((p) => p !== 3 && p !== 7)!),
    fehlercode: paar[0] === 2 && paar[1] === 5 ? "muster-moll" : "halbton-stelle-falsch",
  }));
  return {
    auftrag: "Hier ist die C-Dur-Tonleiter. Zwischen welchen Stufen liegen die Halbtonschritte?",
    reiz: C_KLAVIATUR,
    richtig: text([3, 7]),
    falsche,
    tipps: [
      "Schau auf die Klaviatur: Wo liegt zwischen zwei weißen Tasten keine schwarze Taste?",
      "Zwischen e und f sowie zwischen h und c gibt es keine schwarze Taste. In C-Dur sind das die Halbtonschritte.",
      "In C-Dur ist e die 3. Stufe und h die 7. Stufe. Das gilt in jeder Dur-Tonleiter genauso.",
    ],
    erklaerung: "Die Halbtonschritte liegen zwischen Stufe 3 und 4 sowie zwischen Stufe 7 und 8. In C-Dur sind das e zu f und h zu c. Alle anderen Schritte sind Ganztonschritte.",
  };
}

/**
 * Drei Ganzton-Paare (Index der unteren Stufe) als Ablenker zum Halbtonpaar richtigI. Hat das richtige Paar einen Ton mit Vorzeichen,
 * hat auch mindestens ein Ablenker einen, und umgekehrt: Die Lösung ist nie die einzige Option mit (oder ohne) ♯/♭.
 */
function ganztonPaare(z: Zufall, toene: readonly Ton[], richtigI: number): number[] {
  const mitVz = (i: number) => toene[i].vz !== 0 || toene[i + 1].vz !== 0;
  const ganze = [0, 1, 3, 4, 5];
  const gewaehlt = z.auswahl(ganze, 3);
  if (gewaehlt.some((i) => mitVz(i) === mitVz(richtigI))) return gewaehlt;
  const ersatz = ganze.filter((i) => mitVz(i) === mitVz(richtigI));
  return ersatz.length > 0 ? [...gewaehlt.slice(0, 2), z.pick(ersatz)].sort((x, y) => x - y) : gewaehlt;
}

/** Stufe 1, zweite Fassung: Halbtonschritte als Tonpaare von C-Dur */
function halbtonTonpaare(z: Zufall): Frage {
  const t = tonartDM(z.pick(["C-Dur", "C-Dur", "G-Dur", "F-Dur"]));
  const toene = tonleiterVon(t, 4);
  const paar = (i: number) => `${nm(toene[i])} und ${nm(toene[i + 1])}`;
  const grund = midi(toene[0]);
  const von = istSchwarz(grund) ? grund - 1 : grund;
  const bis = istSchwarz(grund + 12) ? grund + 13 : grund + 12;
  const klaviatur: Anzeige = t.vorzeichen.length === 0 ? C_KLAVIATUR : { art: "klaviatur", von, bis, markiert: toene.map(midi), namen: orientierung(von, bis, []) };
  const richtigI = z.pick([2, 6]);
  const falsche: Falsch[] = ganztonPaare(z, toene, richtigI).map((i) => ({
    text: paar(i),
    hinweis:
      t.vorzeichen.length === 0
        ? `Zwischen ${nm(toene[i])} und ${nm(toene[i + 1])} liegt eine schwarze Taste, das ist ein Ganzton. Suche zwei weiße Tasten ohne schwarze Taste dazwischen.`
        : `Zwischen ${nm(toene[i])} und ${nm(toene[i + 1])} liegt eine Taste, das ist ein Ganzton. Suche zwei markierte Tasten, zwischen denen keine Taste liegt.`,
    fehlercode: "halbton-ganzton",
  }));
  return {
    auftrag: `Zwischen welchen Tönen der ${t.name}-Tonleiter liegt ein Halbton?`,
    reiz: klaviatur,
    richtig: paar(richtigI),
    falsche,
    tipps: [
      "Ein Halbton ist der Schritt zur nächsten Taste. Dazwischen liegt keine weitere Taste.",
      t.vorzeichen.length === 0 ? "Schau auf die Klaviatur: Wo liegen zwei weiße Tasten direkt nebeneinander?" : "Schau auf die markierten Tasten: Welche zwei markierten Tasten grenzen direkt aneinander?",
      t.vorzeichen.length === 0
        ? "Dort, wo zwischen der Zweiergruppe und der Dreiergruppe der schwarzen Tasten eine Lücke ist, liegen zwei weiße Tasten direkt nebeneinander."
        : "Die markierten Tasten steigen Taste für Taste auf. Suche zwei markierte Tasten, zwischen denen kein Zwischenraum ist, auch kein schwarzer.",
    ],
    erklaerung: `Zwischen ${paar(richtigI)} liegt keine Taste dazwischen, das ist ein Halbton. In ${t.name} gibt es das zweimal, immer an denselben Stufen: zwischen Stufe 3 und 4 sowie zwischen Stufe 7 und 8.`,
  };
}

const SCHRITT_WORT = (c: string) => (c === "G" ? "Ganzton" : "Halbton");

/** Stufe 2, erste Fassung: die ganze Schrittfolge wählen */
function schrittfolge(z: Zufall): Frage {
  const wort = (m: string) => [...m].map(SCHRITT_WORT).join(", ");
  const richtig = "GGHGGGH";
  const muster = (p: readonly [number, number]) => [1, 2, 3, 4, 5, 6, 7].map((k) => (p.includes(k) ? "H" : "G")).join("");
  const falsche: Falsch[] = halbtonWuerfel(z).map((paar) => {
    const m = muster(paar);
    const i = [...m].findIndex((c, k) => c !== richtig[k]);
    return {
      text: wort(m),
      hinweis: `Der ${i + 1}. Schritt stimmt nicht, prüfe ihn an C-Dur: ${CTON[i]} zu ${CTON[i + 1]}. Liegt dort eine schwarze Taste dazwischen?`,
      fehlercode: paar[0] === 2 && paar[1] === 5 ? "muster-moll" : "halbton-stelle-falsch",
    };
  });
  return {
    auftrag: "Welche Schrittfolge hat jede Dur-Tonleiter?",
    reiz: C_KLAVIATUR,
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

/**
 * Stufe 2, zweite Fassung: drei fehlende Schritte der Schrittfolge ergänzen. Ein Halbtonschritt ist sichtbar, der andere fehlt mit zwei
 * Ganztönen. Die Lösung ist gleich oft „H, G, G“, „G, H, G“ und „G, G, H“, und drei Optionen haben wie sie genau einen Halbton:
 * Zählen schließt nur die vierte aus, entscheidend ist die Lage des fehlenden Halbtons.
 */
function schrittfolgeErgaenzen(z: Zufall): Frage {
  const folge = "GGHGGGH";
  const richtigM = z.pick(["HGG", "GHG", "GGH"]);
  const vorn = [0, 1], mitte = [3, 4, 5];
  // Lücken (Index des Schritts): Der fehlende Halbton ist der 3. Schritt (Index 2) oder der 7. (Index 6), die Ganztöne liegen passend davor und danach
  const luecken = (
    richtigM === "HGG" ? [2, ...z.auswahl(mitte, 2)]
    : richtigM === "GHG" ? [z.pick(vorn), 2, z.pick(mitte)]
    : z.next() < 0.5 ? [...z.auswahl([...vorn, ...mitte], 2), 6]
    : [...vorn, 2]
  ).sort((x, y) => x - y);
  const reiz = [...folge].map((c, k) => (luecken.includes(k) ? "?" : SCHRITT_WORT(c))).join(", ");
  const kombi = (m: string) => [...m].map(SCHRITT_WORT).join(", ");
  const einH = ["HGG", "GHG", "GGH"].filter((m) => m !== richtigM);
  const gezaehlt = z.next() < 0.5 ? "GGG" : z.pick(["HHG", "HGH", "GHH"]);
  const ORD = ["erste", "zweite", "dritte"];
  const falsche: Falsch[] = einH.map((m) => {
    const n = [...m].findIndex((c, x) => c !== richtigM[x]);
    const k = luecken[n];
    return {
      text: kombi(m),
      hinweis: `Der ${ORD[n]} fehlende Schritt stimmt nicht, prüfe ihn an C-Dur: ${CTON[k]} zu ${CTON[k + 1]}. Liegt dort eine schwarze Taste dazwischen?`,
      fehlercode: "halbton-stelle-falsch",
    };
  });
  falsche.push({
    text: kombi(gezaehlt),
    hinweis:
      gezaehlt === "GGG"
        ? "Eine Dur-Tonleiter hat zwei Halbtonschritte, zu sehen ist nur einer. Einer der fehlenden Schritte muss also ein Halbton sein."
        : "Eine Dur-Tonleiter hat genau zwei Halbtonschritte, und einer ist schon zu sehen. Unter den fehlenden Schritten ist also nur noch ein Halbton.",
    fehlercode: "falsch-gezaehlt",
  });
  const art = (k: number) => (folge[k] === "G" ? "ein Ganzton" : "ein Halbton");
  return {
    auftrag: "Drei Schritte der Dur-Tonleiter fehlen. Welche sind es, der Reihe nach?",
    reiz: { art: "text", text: reiz },
    richtig: kombi(richtigM),
    falsche,
    tipps: [
      "Eine Dur-Tonleiter hat sieben Schritte, zwei davon sind Halbtonschritte. Entscheidend ist, an welchen Stellen sie liegen.",
      "Prüfe an C-Dur, zwischen welchen Tönen keine schwarze Taste liegt: c zu d, d zu e, e zu f und so weiter.",
      `Die fehlenden Schritte sind der ${luecken[0] + 1}., der ${luecken[1] + 1}. und der ${luecken[2] + 1}. Schritt. Prüfe sie an C-Dur: ${luecken.map((k) => `${CTON[k]} zu ${CTON[k + 1]}`).join(", ")}.`,
    ],
    erklaerung: `Die Schrittfolge heißt ${kombi(folge)}. Der ${luecken[0] + 1}. Schritt ist ${art(luecken[0])}, der ${luecken[1] + 1}. Schritt ist ${art(luecken[1])} und der ${luecken[2] + 1}. Schritt ist ${art(luecken[2])}.`,
  };
}

/** Stufe 3: In einer anderen Tonleiter das Tonpaar mit Halbton finden */
function halbtonInTonart(z: Zufall, t: TonartDM): Frage {
  const toene = tonleiterVon(t, 4);
  const paar = (i: number) => `${nm(toene[i])} und ${nm(toene[i + 1])}`;
  const richtigI = z.pick([2, 6]);
  const falsche: Falsch[] = ganztonPaare(z, toene, richtigI).map((i) => ({
    text: paar(i),
    hinweis: `Zwischen ${nm(toene[i])} und ${nm(toene[i + 1])} liegt eine Taste, das ist ein Ganzton. Suche ein Paar, bei dem keine Taste dazwischen liegt.`,
    fehlercode: "halbton-ganzton",
  }));
  return {
    auftrag: `Das ist die ${t.name}-Tonleiter. Zwischen welchen Tönen liegt ein Halbton?`,
    reiz: { art: "noten", schluessel: "violin", toene, beschriftung: toene.map((_, i) => String(i + 1)) },
    richtig: paar(richtigI),
    falsche,
    tipps: [
      "Stell dir die Tasten vor: Bei einem Halbton liegt keine Taste zwischen den beiden Tönen, auch keine schwarze.",
      "In jeder Dur-Tonleiter liegen die Halbtonschritte zwischen Stufe 3 und 4 sowie zwischen Stufe 7 und 8.",
      `Die Stufen sind unter den Noten beschriftet. Lies die Töne der Stufen 3 und 4 sowie 7 und 8 ab.`,
    ],
    erklaerung: `In ${t.name} liegen die Halbtonschritte zwischen ${paar(2)} (Stufe 3 und 4) und zwischen ${paar(6)} (Stufe 7 und 8). Der Bauplan gilt in jeder Dur-Tonleiter.`,
  };
}

function aufbauAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const f = stufe === 1 ? z.pick([halbtonStufen, halbtonTonpaare])(z) : stufe === 2 ? z.pick([schrittfolge, schrittfolgeErgaenzen])(z) : halbtonInTonart(z, tonartDM(z.pick(OHNE_C[3].filter((n) => n !== "E-Dur" && n !== "As-Dur"))));
  const { optionen, richtig } = mischeOptionen(z, { text: f.richtig }, f.falsche);
  return {
    id: AUFBAU_ID,
    seed,
    format: "S",
    ...kopf(AUFBAU),
    titel: "Der Bauplan von Dur",
    auftrag: f.auftrag,
    ...(f.reiz ? { reiz: f.reiz } : {}),
    tipps: f.tipps,
    erklaerung: f.erklaerung,
    optionen,
    richtig,
  };
}

// ---------------------------------------------------------------- 2.2 Dur-Tonleitern bilden

/** Begründung der Schreibweise; der Stammton h heißt mit ♭ davor „b“ und braucht eine eigene Formulierung */
function stammSatz(ziel: Ton): string {
  if (ziel.stamm === "h") return ziel.vz === -1 ? "In der Reihe fehlt der Buchstabe h. Ein ♭ vor h macht daraus den Ton b." : "In der Reihe fehlt der Buchstabe h, also muss er hier stehen.";
  return `In der Reihe fehlt der Buchstabe ${ziel.stamm}, also darf kein anderer Buchstabe stehen.`;
}

function lueckeErklaerung(toene: readonly Ton[], k: number): string {
  const ziel = toene[k];
  const schritt = DUR_SCHRITTE[k - 1] === 1 ? "ein Halbton" : "ein Ganzton";
  return `Der fehlende Ton ist ${nm(ziel)}, die ${k + 1}. Stufe. ${
    ziel.vz === 0 ? `Ohne Vorzeichen ist der Schritt von ${nm(toene[k - 1])} zu ${nm(ziel)} ${schritt}.` : `Er braucht ${ziel.vz === 1 ? "ein ♯" : "ein ♭"}, damit der Schritt von ${nm(toene[k - 1])} zu ${nm(ziel)} ${schritt} wird.`
  } ${stammSatz(ziel)}`;
}

/** Prüffrage zu einem falschen Ton x in der Lücke k: der Schritt vom Ton davor */
function schrittPruefung(toene: readonly Ton[], k: number, x: Ton): string {
  const vor = nm(toene[k - 1]);
  const d = midi(x) - midi(toene[k - 1]);
  return d <= 0
    ? `${nm(x)} liegt nicht höher als ${vor}. Jede Stufe der Tonleiter liegt über der Stufe davor.`
    : d === 1 || d === 2
      ? `Prüfe den Schritt von ${vor} zu ${nm(x)}: Ist er ein Ganzton oder ein Halbton, und was verlangt der Bauplan?`
      : `Von ${vor} zu ${nm(x)} ist es mehr als ein Ganzton: Passt das zum Bauplan an dieser Stelle?`;
}

/** Hinweis zu einem Ton x, dessen Buchstabe in der Reihe schon steht */
function buchstabeVergeben(toene: readonly Ton[], x: Ton): string {
  const j = toene.slice(0, 7).findIndex((y) => y.stamm === x.stamm);
  return nm(x) === nm(toene[j])
    ? `${nm(x)} steht schon bei Stufe ${j + 1}, und jede Stufe von 1 bis 7 hat einen eigenen Buchstaben.`
    : `${nm(x)} hat denselben Buchstaben wie ${nm(toene[j])} bei Stufe ${j + 1}, und jede Stufe von 1 bis 7 hat einen eigenen Buchstaben.`;
}

/**
 * Falsche Töne mit dem Buchstaben der Lösung: `eigen` hat ein Vorzeichen der Tonart-Art oder keins, `fremd` eins der anderen Art.
 * Nur `eigen` lässt sich nicht schon an der Art des Zeichens ausschließen.
 */
function gleicherBuchstabe(t: Tonart, toene: readonly Ton[], k: number): { eigen?: Falsch; fremd?: Falsch } {
  const ziel = toene[k];
  const eigenVz = t.art === "b" ? -1 : 1;
  const eigen: Ton = ziel.vz === 0 ? { ...ziel, vz: eigenVz } : { ...ziel, vz: 0 };
  const fremd: Ton = { ...ziel, vz: ziel.vz === 0 ? (t.art === "b" ? 1 : -1) : ziel.vz === 1 ? -1 : 1 };
  const code = (x: Ton) => (x.vz === 0 ? "vorzeichen-vergessen" : ziel.vz === 0 ? "vorzeichen-zuviel" : "vorzeichen-falsch");
  const als = (x: Ton): Falsch => ({ text: nm(x), hinweis: schrittPruefung(toene, k, x), fehlercode: code(x) });
  return { ...(gebraeuchlich(eigen) ? { eigen: als(eigen) } : {}), ...(gebraeuchlich(fremd) ? { fremd: als(fremd) } : {}) };
}

/**
 * Töne mit dem Buchstaben eines Nachbarn der Lücke k, gemischt, nur mit Zeichen der Tonart-Art: der Nachbar selbst oder seine Variante
 * (nicht bei h und b, die für Kinder verschiedene Namen haben)
 */
function nachbarBuchstaben(z: Zufall, t: Tonart, toene: readonly Ton[], k: number): Falsch[] {
  const eigenVz = t.art === "b" ? -1 : 1;
  const kand = [toene[k - 1], toene[k + 1]].flatMap((n) => (n.stamm === "h" ? [n] : [n, { ...n, vz: n.vz === 0 ? eigenVz : 0 } as Ton])).filter(gebraeuchlich);
  return z.mischen(kand).map((x) => ({ text: nm(x), hinweis: buchstabeVergeben(toene, x), fehlercode: "buchstabe-doppelt" }));
}

/** Tonnamen ohne Vorzeichen */
const STAMMNAMEN = new Set(["c", "d", "e", "f", "g", "a", "h"]);

/**
 * Drei falsche Töne für die Lücke k, ohne die Lösung zu nennen: der gleiche Buchstabe mit Zeichen der Tonart-Art (die Lücke hat immer einen),
 * dazu Nachbarbuchstaben. Ab Stufe 2 auch der gleiche Buchstabe mit Zeichen der anderen Art, aber nur bei einer Lösung mit Vorzeichen:
 * Drei Varianten eines Buchstabens mit der Lösung ohne Zeichen in der Mitte verrieten sie. Die Nachbarn werden so gewählt, dass unter den
 * vier Optionen möglichst zwei mit und zwei ohne Vorzeichen stehen, die Lösung ist also nie die einzige ihrer Form.
 */
function lueckenFalsche(z: Zufall, t: Tonart, toene: readonly Ton[], k: number, stufe: Level): Falsch[] {
  const { eigen, fremd } = gleicherBuchstabe(t, toene, k);
  const zielMitVz = toene[k].vz !== 0;
  const falsche: Falsch[] = [...(eigen ? [eigen] : []), ...(fremd && stufe > 1 && zielMitVz ? [fremd] : [])];
  const mitVz = (f: Falsch) => !STAMMNAMEN.has(f.text);
  const zahl = (m: boolean) => [zielMitVz, ...falsche.map(mitVz)].filter((x) => x === m).length;
  const gesehen = new Set([nm(toene[k]), ...falsche.map((f) => f.text)]);
  const kand = nachbarBuchstaben(z, t, toene, k).filter((f) => !gesehen.has(f.text));
  // Erst Nachbarn, deren Form unter den Optionen noch fehlt (Ziel: je zwei), dann die übrigen
  for (const runde of [true, false]) {
    for (const f of kand) {
      if (falsche.length >= 3 || gesehen.has(f.text)) continue;
      if (runde && zahl(mitVz(f)) >= 2) continue;
      gesehen.add(f.text);
      falsche.push(f);
    }
  }
  return falsche;
}

const FEHLT_ID = "mu6-tonleiter-fehlender-ton";
const FEHLT_TONARTEN: Record<Level, readonly string[]> = {
  1: ["G-Dur", "F-Dur", "D-Dur", "B-Dur"],
  2: ["G-Dur", "F-Dur", "D-Dur", "B-Dur", "A-Dur"],
  3: ["G-Dur", "F-Dur", "D-Dur", "B-Dur", "A-Dur", "Es-Dur", "E-Dur", "As-Dur"],
};

function lueckenTipps(toene: readonly Ton[], k: number): readonly [string, string, string] {
  const schritt = DUR_SCHRITTE[k - 1] === 1 ? "ein Halbton" : "ein Ganzton";
  return [
    "Stammtöne zuerst: Von Stufe 1 bis 7 hat jede Stufe einen eigenen Buchstaben, Stufe 8 wiederholt den Grundton. Welcher Buchstabe fehlt?",
    "Dann der Bauplan: Prüfe den Schritt vom Ton davor zum gesuchten Ton, Ganzton oder Halbton? Die Halbtonschritte liegen zwischen Stufe 3 und 4 sowie zwischen Stufe 7 und 8.",
    `Zuletzt die Klaviatur: Die ${k + 1}. Stufe hat den Buchstaben ${toene[k].stamm}. Von ${nm(toene[k - 1])} dorthin ist der Schritt ${schritt}: Passt das ohne Vorzeichen, oder braucht der Ton ein ♯ oder ♭?`,
  ];
}

/** Stufe 3: Zwei Lücken, die Antworten sind Paare */
function zweiLuecken(z: Zufall, seed: number, t: Tonart): AufgabeS {
  const toene = tonleiterVon(t, 4);
  // Je Lücke ein falscher Ton. Gleicher Buchstabe mit Zeichen der Tonart-Art, damit weder die Buchstabenregel noch die Art des Zeichens
  // die Lösung verrät. Höchstens eine Lücke bekommt einen doppelten Buchstaben (immer dann, wenn sie keinen solchen Ton hat, etwa h in A-Dur).
  let k1 = 1;
  let k2 = 3;
  for (let n = 0; n < 50; n++) {
    k1 = z.int(1, 4);
    k2 = z.int(k1 + 2, 6);
    if (gleicherBuchstabe(t, toene, k1).eigen || gleicherBuchstabe(t, toene, k2).eigen) break;
  }
  const e1 = gleicherBuchstabe(t, toene, k1).eigen;
  const e2 = gleicherBuchstabe(t, toene, k2).eigen;
  const doppelt = !e1 ? 1 : !e2 ? 2 : z.next() < 0.3 ? z.pick([1, 2] as const) : 0;
  const a = doppelt === 1 || !e1 ? nachbarBuchstaben(z, t, toene, k1)[0] : e1;
  const b = doppelt === 2 || !e2 ? nachbarBuchstaben(z, t, toene, k2)[0] : e2;
  const paar = (x: string, y: string) => `${x} und ${y}`;
  const r1 = nm(toene[k1]);
  const r2 = nm(toene[k2]);
  // Würfel um die Lösung: (a, r2), (r1, b), (a, b). Jeder Ton steht in genau zwei Optionen, das Kind muss beide Lücken lösen.
  const falsche: Falsch[] = [
    { text: paar(a.text, r2), hinweis: `Der erste fehlende Ton passt nicht. ${a.hinweis}`, fehlercode: a.fehlercode },
    { text: paar(r1, b.text), hinweis: `Der zweite fehlende Ton passt nicht. ${b.hinweis}`, fehlercode: b.fehlercode },
    { text: paar(a.text, b.text), hinweis: `Der erste fehlende Ton passt nicht. ${a.hinweis}`, fehlercode: a.fehlercode },
  ];
  const { optionen, richtig } = mischeOptionen(z, { text: paar(r1, r2) }, falsche);
  return {
    id: FEHLT_ID,
    seed,
    format: "S",
    ...kopf(BILDEN),
    titel: "Die Lücken in der Tonleiter",
    auftrag: `Welche zwei Töne fehlen in der ${t.name}-Tonleiter, der Reihe nach?`,
    tipps: [
      "Von Stufe 1 bis 7 hat jede Stufe einen eigenen Buchstaben, Stufe 8 wiederholt den Grundton. Welche zwei Buchstaben fehlen?",
      "Prüfe für jede Lücke den Schritt vom Ton davor: Die Halbtonschritte liegen zwischen Stufe 3 und 4 sowie zwischen Stufe 7 und 8.",
      `Die Lücken sind Stufe ${k1 + 1} und Stufe ${k2 + 1}. Prüfe sie nacheinander: Passt der Buchstabe, und braucht der Ton ein ♯ oder ♭?`,
    ],
    erklaerung: `${lueckeErklaerung(toene, k1)} ${lueckeErklaerung(toene, k2)}`,
    reiz: { art: "text", text: toene.map((x, i) => (i === k1 || i === k2 ? "?" : nm(x))).join(" ") },
    optionen,
    richtig,
  };
}

function fehlenderTonAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const t = tonartDM(z.pick(FEHLT_TONARTEN[stufe]));
  if (stufe === 3) return zweiLuecken(z, seed, t);
  const toene = tonleiterVon(t, 4);
  // Nur Lücken, zu denen es einen falschen Ton mit gleichem Buchstaben und Zeichen der Tonart-Art gibt; auf Stufe 1 öfter eine mit Vorzeichen
  const erlaubt = [1, 2, 3, 4, 5, 6].filter((i) => gleicherBuchstabe(t, toene, i).eigen);
  const mitVz = erlaubt.filter((i) => toene[i].vz !== 0);
  const k = stufe === 1 && mitVz.length > 0 && z.next() < 0.5 ? z.pick(mitVz) : z.pick(erlaubt);
  const ziel = toene[k];
  const falsche = lueckenFalsche(z, t, toene, k, stufe).slice(0, 3);
  const { optionen, richtig } = mischeOptionen(z, { text: nm(ziel) }, falsche);
  // Stufe 1: Namen der Reihe mit Lücke. Stufe 2: dieselbe Reihe als Notenbild mit Lücke, die Stufen stehen darunter
  const reiz: Anzeige =
    stufe === 1
      ? { art: "text", text: toene.map((x, i) => (i === k ? "?" : nm(x))).join(" ") }
      : { art: "noten", schluessel: "violin", toene: toene.filter((_, i) => i !== k), beschriftung: toene.map((_, i) => String(i + 1)).filter((_, i) => i !== k) };
  return {
    id: FEHLT_ID,
    seed,
    format: "S",
    ...kopf(BILDEN),
    titel: "Die Lücke in der Tonleiter",
    auftrag: stufe === 2 ? `Welcher Ton fehlt in der ${t.name}-Tonleiter? Es ist die ${k + 1}. Stufe.` : `Welcher Ton fehlt in der ${t.name}-Tonleiter?`,
    tipps: lueckenTipps(toene, k),
    erklaerung: lueckeErklaerung(toene, k),
    reiz,
    optionen,
    richtig,
  };
}

const TASTE_ID = "mu6-tonleiter-taste";

/** Gezielte Rückmeldungen für Tasten rund um die gesuchten Tasten (Stammtaste, falsche Richtung, Oktave, Nachbarn) */
function tastenFalsch(toene: readonly Ton[], indizes: readonly number[], von: number, bis: number, vorgabe: readonly number[], folge: boolean, mitVorgabe: boolean, abwaerts: boolean): FalschTaste[] {
  const ziele = indizes.map((i) => midi(toene[i]));
  const sperre = new Set<number>([...vorgabe, ...ziele]);
  const eintraege: FalschTaste[] = [];
  const belegt = new Set<string>();
  const neu = (taste: number, schritt: number, fehlercode: string, hinweis: string) => {
    const schl = `${taste}/${folge ? schritt : -1}`;
    if (taste < von || taste > bis || sperre.has(taste) || belegt.has(schl)) return;
    belegt.add(schl);
    eintraege.push({ taste, fehlercode, hinweis, ...(folge ? { schritt } : {}) });
  };
  indizes.forEach((idx, schritt) => {
    const ton = toene[idx];
    const m = ziele[schritt];
    // Erster Ton ohne Vorgabe: Es gibt noch keinen Ton davor, der Hinweis geht vom Namen der Tonart aus
    const anfang = !mitVorgabe && schritt === 0;
    const anfangsHinweis = abwaerts
      ? "Die Tonleiter beginnt oben mit dem Oktavton, der so heißt wie die Tonart. Wie heißt er genau, und liegt er auf einer weißen Taste?"
      : "Die Tonleiter beginnt auf dem Grundton, der so heißt wie die Tonart. Wie heißt er genau, und liegt er auf einer weißen Taste?";
    if (ton.vz !== 0) {
      neu(m - ton.vz, schritt, "vorzeichen-vergessen", anfang ? anfangsHinweis : `Das ist die weiße Taste ${ton.stamm}. Passt der Schritt vom Ton davor zu dieser Taste?`);
      neu(m - 2 * ton.vz, schritt, "vorzeichen-richtung", "Prüfe die Richtung: Erhöht oder erniedrigt das Vorzeichen den Ton? Und liegen höhere Töne links oder rechts?");
    }
    for (const d of [12, -12]) {
      neu(
        m + d,
        schritt,
        "oktave",
        mitVorgabe
          ? "Der Ton stimmt, aber deine Taste liegt in der falschen Oktave. Die gesuchte Taste liegt zwischen den markierten Tasten."
          : "Der Ton stimmt, aber deine Taste liegt in der falschen Oktave. Die Tonleiter reicht vom Grundton nur eine Oktave weit bis zum Oktavton.",
      );
    }
    const nachbarHinweis = anfang
      ? abwaerts
        ? "Du beginnst oben mit dem Oktavton, der so heißt wie der Grundton der Tonart. Welche Taste ist das?"
        : "Die Tonleiter beginnt auf dem Grundton der Tonart. Welche Taste ist das?"
      : mitVorgabe && !folge
        ? "Gehe von der markierten Taste davor Taste für Taste weiter. Ist hier ein Halbton oder ein Ganzton dran?"
        : `Gehe von der Taste davor Taste für Taste ${abwaerts ? "nach unten" : "weiter"}. Ist hier ein Halbton oder ein Ganzton dran?`;
    for (const d of [-2, -1, 1, 2]) neu(m + d, schritt, "nachbartaste", nachbarHinweis);
  });
  return eintraege;
}

/** Stufe 1 hat nur drei mögliche Lücken (Halbton nahe), daher mehr Tonarten */
const TASTE_TONARTEN: Record<Level, readonly string[]> = { ...OHNE_C, 1: [...OHNE_C[1], "B-Dur", "A-Dur"] };

function tasteAufgabe(seed: number, stufe: Level): AufgabeK {
  const z = zufall(seed);
  const t = tonartDM(z.pick(TASTE_TONARTEN[stufe]));
  const abwaerts = stufe === 3 && z.next() < 0.5;
  const toene = tonleiterVon(t, 4);
  const grund = midi(toene[0]);
  // Die Klaviatur beginnt und endet auf einer weißen Taste, damit alle Töne der Tonleiter Platz haben.
  // Stufe 3 (ohne Vorgabe): eine weiße Taste mehr an jedem Rand, sonst stünden Grundton und Oktavton schon an den Rändern fest
  const weissUnter = (x: number) => (istSchwarz(x - 1) ? x - 2 : x - 1);
  const weissUeber = (x: number) => (istSchwarz(x + 1) ? x + 2 : x + 1);
  const von0 = istSchwarz(grund) ? grund - 1 : grund;
  const oben = grund + 12;
  const bis0 = istSchwarz(oben) ? oben + 1 : oben;
  const von = stufe === 3 ? weissUnter(von0) : von0;
  const bis = stufe === 3 ? weissUeber(bis0) : bis0;
  let luecken: number[];
  if (stufe === 1) {
    // Nur Stufen, bei denen ein Halbton an der Lücke liegt (3, 4, 7): Bei Ganzton plus Ganzton läge die Lösung genau in der Mitte der Lücke
    luecken = [z.pick([2, 3, 6])];
  }
  else if (stufe === 2) {
    const mitVz = [1, 2, 3, 4, 5, 6].filter((i) => toene[i].vz !== 0);
    const a = mitVz.length > 0 && z.next() < 0.7 ? z.pick(mitVz) : z.int(1, 6);
    const b = z.pick([1, 2, 3, 4, 5, 6].filter((i) => i !== a));
    luecken = [a, b].sort((x, y) => x - y);
  } else luecken = abwaerts ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
  const folge = stufe > 1;
  const ziele = luecken.map((i) => midi(toene[i]));
  const vorgabe = stufe === 3 ? [] : toene.filter((_, i) => !luecken.includes(i)).map(midi);
  const schritt = (k: number) => (DUR_SCHRITTE[k - 1] === 1 ? "ein Halbton" : "ein Ganzton");
  const falsch = tastenFalsch(toene, luecken, von, bis, vorgabe, folge, stufe !== 3, abwaerts);
  const k = luecken[0];
  const ziel = toene[k];
  const kasten = `${t.name}: ${toene.map(nm).join(" ")}`;
  const tipps: readonly [string, string, string] =
    stufe === 1
      ? [
          "Schau auf die Reihe der markierten Tasten. Zwischen welchen zwei markierten Tasten fehlt eine Stufe?",
          "Der Bauplan der Dur-Tonleiter: Ganzton, Ganzton, Halbton, Ganzton, Ganzton, Ganzton, Halbton. Ein Ganzton ist die übernächste Taste, ein Halbton die nächste.",
          `Die fehlende Taste ist die ${k + 1}. Stufe. Von der Taste davor (${nm(toene[k - 1])}) geht es ${schritt(k)} nach oben.`,
        ]
      : stufe === 2
        ? [
            "Schau auf die Reihe der markierten Tasten. Zwischen welchen markierten Tasten fehlt etwas?",
            "Der Bauplan der Dur-Tonleiter: Ganzton, Ganzton, Halbton, Ganzton, Ganzton, Ganzton, Halbton. Ein Ganzton ist die übernächste Taste, ein Halbton die nächste.",
            `Gesucht sind die Stufen ${luecken[0] + 1} und ${luecken[1] + 1}. Die Stufe ${luecken[0] + 1} liegt ${schritt(luecken[0])} über der Stufe davor, die Stufe ${luecken[1] + 1} liegt ${schritt(luecken[1])} über der Stufe davor.`,
          ]
        : [
            "Die Tonleiter hat acht Töne vom Grundton bis zum Oktavton. Der Name der Tonart sagt dir, wo sie beginnt.",
            `Der Bauplan: Ganzton, Ganzton, Halbton, Ganzton, Ganzton, Ganzton, Halbton. Ein Ganzton ist die übernächste Taste, ein Halbton die nächste.${abwaerts ? " Von oben nach unten gehst du die Schritte rückwärts." : ""}`,
            t.vorzeichen.length > 0 ? `${t.name} hat ${zahlZeichen(t.art, t.vorzeichen.length)}: ${liste(vorzeichenNamenVon(t))}. Diese Töne liegen auf schwarzen Tasten.` : "Diese Tonleiter besteht nur aus weißen Tasten.",
          ];
  // Stufe 3: Liegt jede c-Taste in der Tonleiter (G-Dur, F-Dur), wird trotzdem das c beschriftet, damit die Klaviatur eine Orientierung hat
  const cTaste = Array.from({ length: bis - von + 1 }, (_, i) => von + i).find((m) => m % 12 === 0);
  const orientNormal = orientierung(von, bis, ziele);
  const orient = orientNormal.length === 0 && stufe === 3 && cTaste !== undefined ? [cTaste] : orientNormal;
  return {
    id: TASTE_ID,
    seed,
    format: "K",
    ...kopf(BILDEN),
    titel: stufe === 1 ? "Die fehlende Taste" : stufe === 2 ? "Die fehlenden Tasten" : "Die Tonleiter tippen",
    auftrag:
      stufe === 1
        ? `Eine Taste der ${t.name}-Tonleiter fehlt noch. Tippe sie.`
        : stufe === 2
          ? `Zwei Tasten der ${t.name}-Tonleiter fehlen noch. Tippe sie von unten nach oben.`
          : `Tippe die ${t.name}-Tonleiter von ${abwaerts ? "oben nach unten" : "unten nach oben"}, alle acht Töne.`,
    tipps,
    erklaerung:
      stufe === 1
        ? `Die fehlende Taste ist ${nm(ziel)}, die ${k + 1}. Stufe. Von ${nm(toene[k - 1])} zu ${nm(ziel)} ist es ${schritt(k)}.`
        : stufe === 2
          ? `${kasten}. Gesucht waren ${nm(toene[luecken[0]])} (Stufe ${luecken[0] + 1}) und ${nm(toene[luecken[1]])} (Stufe ${luecken[1] + 1}).`
          : `${kasten}. Ein Ganzton ist die übernächste Taste, ein Halbton die nächste.`,
    reiz: { art: "text", text: t.name },
    von,
    bis,
    ziel: ziele[0],
    ...(folge ? { ziele, zielToene: luecken.map((i) => toene[i]) } : { zielTon: ziel }),
    ...(vorgabe.length ? { vorgabe } : {}),
    ...(orient.length ? { namen: orient } : {}),
    falsch,
    hinweis:
      stufe === 1
        ? "Das ist nicht die fehlende Taste. Welche Stufe fehlt in der Reihe der markierten Tasten, und welcher Schritt gehört nach dem Bauplan dorthin?"
        : stufe === 2
          ? "Das ist nicht die gesuchte Taste. Prüfe an der Reihe der markierten Tasten, welcher Schritt dort fehlt."
          : "Das ist nicht die gesuchte Taste. Gehe Schritt für Schritt nach dem Bauplan weiter: Ein Ganzton ist die übernächste Taste, ein Halbton die nächste.",
  };
}

const PRUEFEN_ID = "mu6-tonleiter-pruefen";
const PRUEFEN_TONARTEN: Record<Level, readonly string[]> = { ...OHNE_C, 1: [...OHNE_C[1], "B-Dur"] };

interface Variante {
  toene: Ton[];
  hinweis: string;
  fehlercode: string;
  gruppe: "vergessen" | "doppelt" | "sonst";
}

/** Hinweis zu zwei Stufen mit demselben Buchstaben */
function doppeltHinweis(toene: readonly Ton[]): string {
  for (let i = 0; i < 7; i++) {
    for (let j = i + 1; j < 7; j++) {
      if (toene[i].stamm === toene[j].stamm) return `Die Töne ${nm(toene[i])} und ${nm(toene[j])} haben denselben Buchstaben. Jede Stufe einer Tonleiter hat einen eigenen Buchstaben, nur der letzte Ton wiederholt den ersten.`;
    }
  }
  return "In dieser Tonfolge kommt ein Buchstabe doppelt vor. Jede Stufe einer Tonleiter hat einen eigenen Buchstaben.";
}

function pruefenAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const t = tonartDM(z.pick(PRUEFEN_TONARTEN[stufe]));
  const toene = tonleiterVon(t, 4);
  const text = (ts: readonly Ton[]) => ts.map(nm).join(" ");
  const mitVz = [0, 1, 2, 3, 4, 5, 6].filter((i) => toene[i].vz !== 0);
  const ohneVz = [1, 2, 3, 4, 5, 6].filter((i) => toene[i].vz === 0);
  // Stufe 8 ist der Oktavton von Stufe 1: Wird Stufe 1 geändert, ändert sich Stufe 8 mit, sonst verriete der gleiche Anfang und Schluss die Lösung
  const ersetze = (i: number, neu: Ton) => toene.map((x, k) => (k === i || (i === 0 && k === 7) ? neu : x));
  const varianten: Variante[] = [];
  // Echte Fehler: Vorzeichen vergessen, Buchstabe doppelt (andere Schreibweise), Vorzeichen zu viel, Vorzeichen an der falschen Stufe
  for (const i of mitVz) {
    const v = ersetze(i, { ...toene[i], vz: 0 });
    varianten.push({ toene: v, hinweis: fehlerschrittHinweis(v), fehlercode: "vorzeichen-vergessen", gruppe: "vergessen" });
    const anders = andersGeschrieben(toene[i]);
    if (gebraeuchlich(anders)) {
      const vd = ersetze(i, anders);
      varianten.push({ toene: vd, hinweis: doppeltHinweis(vd), fehlercode: "buchstabe-doppelt", gruppe: "doppelt" });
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
  // Würfel um die Lösung: zwei Fehler A und B an verschiedenen Stellen, die Ablenker sind A, B und A mit B. So steht an jeder Stelle
  // der richtige Ton in genau so vielen Optionen wie der falsche: Weder die Mehrheit je Stelle noch die Folge mit den meisten
  // Gemeinsamkeiten führt zur Lösung. Stufe 1: Vorzeichen vergessen, zu viel oder an der falschen Stufe; Stufe 2 genauso;
  // Stufe 3: in zwei von fünf Aufgaben ist einer der beiden Fehler eine falsche Schreibweise (Buchstabe doppelt).
  const abweichung = (v: Variante) => v.toene.map((x, k) => (nm(x) === nm(toene[k]) ? -1 : k)).filter((k) => k >= 0);
  // Kein Fehler am Grundton: Der Auftrag nennt die Tonart, eine Folge mit anderem Anfangston fiele ohne Nachdenken heraus
  const pool = z.mischen(varianten.filter((v) => !abweichung(v).includes(0)));
  // Fremdes Vorzeichen (♯ in einer ♭-Tonart oder umgekehrt) nur bei der falschen Schreibweise: Sonst fielen Folgen ohne Bauplan heraus,
  // schon weil „D-Dur hat ♯“ reicht. Die Schreibweise bringt immer eines mit (fis → ges), ihre Folge und die Würfelecke mit beiden
  // Fehlern also auch; deshalb nur in zwei von fünf Aufgaben, sonst behielte „fremde streichen“ immer genau zwei Folgen übrig.
  const art = mitVz.length > 0 ? Math.sign(toene[mitVz[0]].vz) : 0;
  const fremd = (v: Variante) => v.toene.some((x) => x.vz !== 0 && Math.sign(x.vz) !== art);
  // Fehlerarten von A und B mit Gewicht. Die Zahl der Vorzeichen verrät so nichts: Mal hat die Lösung die meisten (zweimal vergessen),
  // mal die wenigsten (zweimal zu viel), mal liegt sie mit einer anderen Folge in der Mitte oder gleichauf mit der falschen Stufe.
  const V = "vorzeichen-vergessen", Z = "vorzeichen-zuviel", F = "vorzeichen-falsche-stufe", D = "buchstabe-doppelt";
  const mitSchreibweise = stufe === 3 && z.next() < 0.4;
  const arten: [string, string, number][] = mitSchreibweise
    ? [[D, V, 1], [D, Z, 1]]
    : [[V, V, 2], [V, Z, 3], [Z, Z, 1], [V, F, 2], [Z, F, 1]];
  const reihe: [string, string][] = [];
  while (arten.length > 0) {
    let r = z.next() * arten.reduce((s, x) => s + x[2], 0);
    const i = arten.findIndex((x) => (r -= x[2]) < 0);
    const [[c1, c2]] = arten.splice(i < 0 ? arten.length - 1 : i, 1);
    reihe.push([c1, c2]);
  }
  const getrennt = (v1: Variante, v2: Variante) => v2 !== v1 && abweichung(v2).every((k) => !abweichung(v1).includes(k));
  let wuerfel: [Variante, Variante] | undefined;
  for (const [c1, c2] of reihe) {
    for (const v1 of pool.filter((v) => v.fehlercode === c1 && (c1 === D || !fremd(v)))) {
      const w = pool.find((v2) => v2.fehlercode === c2 && !fremd(v2) && getrennt(v1, v2));
      if (w) {
        wuerfel = [v1, w];
        break;
      }
    }
    if (wuerfel) break;
  }
  // Rückfall (kommt bei den Tonarten der Übung nicht vor): beliebige zwei getrennte Fehler ohne falsche Schreibweise als B
  for (const v1 of wuerfel ? [] : pool) {
    const w = pool.find((v2) => v2.gruppe !== "doppelt" && getrennt(v1, v2));
    if (w) {
      wuerfel = [v1, w];
      break;
    }
  }
  const richtigText = text(toene);
  const falsche: Falsch[] = [];
  if (wuerfel) {
    const [va, vb] = wuerfel;
    const beide = va.toene.map((x, k) => (abweichung(vb).includes(k) ? vb.toene[k] : x));
    const hinweisBeide = va.gruppe === "doppelt" ? doppeltHinweis(beide) : fehlerschrittHinweis(beide);
    falsche.push(
      { text: text(va.toene), hinweis: va.hinweis, fehlercode: va.fehlercode },
      { text: text(vb.toene), hinweis: vb.hinweis, fehlercode: vb.fehlercode },
      { text: text(beide), hinweis: hinweisBeide, fehlercode: va.fehlercode },
    );
  } else {
    // Rückfall (kommt bei den Tonarten der Übung nicht vor): drei verschiedene einzelne Fehler
    const gesehen = new Set([richtigText]);
    for (const v of pool) {
      if (gesehen.has(text(v.toene)) || falsche.length === 3) continue;
      gesehen.add(text(v.toene));
      falsche.push({ text: text(v.toene), hinweis: v.hinweis, fehlercode: v.fehlercode });
    }
  }
  const anzahl = t.vorzeichen.length;
  const { optionen, richtig } = mischeOptionen(z, { text: richtigText }, falsche);
  const namen = vorzeichenNamenVon(t);
  return {
    id: PRUEFEN_ID,
    seed,
    format: "S",
    ...kopf(BILDEN),
    titel: "Welche Tonfolge stimmt?",
    auftrag: `Welche Tonfolge ist die ${t.name}-Tonleiter?`,
    tipps: [
      `Stammtöne zuerst: Von ${nm(toene[0])} bis zum nächsten ${nm(toene[0])} kommt jeder Buchstabe genau einmal vor. Streiche die Folgen, in denen ein Buchstabe doppelt steht.`,
      "Dann der Bauplan: Prüfe bei den übrigen Folgen die Schritte. Halbtonschritte gibt es nur zwischen Stufe 3 und 4 sowie zwischen Stufe 7 und 8.",
      "Zuletzt die Klaviatur: Lies in jeder Folge die Töne bei Stufe 3 und 4 sowie bei Stufe 7 und 8 ab. Liegt zwischen ihnen wirklich keine Taste, und stimmen auch alle anderen Schritte?",
    ],
    erklaerung: `Richtig ist ${richtigText}. ${liste(namen)} ${anzahl === 1 ? "sorgt" : "sorgen"} dafür, dass die Halbtonschritte zwischen Stufe 3 und 4 sowie zwischen Stufe 7 und 8 liegen. Jeder Buchstabe kommt genau einmal vor.`,
    optionen,
    richtig,
  };
}

const FEHLER_ID = "mu6-tonleiter-fehler";
const FEHLER_TONARTEN: Record<Level, readonly string[]> = {
  1: ["G-Dur", "F-Dur", "D-Dur", "B-Dur", "A-Dur"],
  2: ["G-Dur", "F-Dur", "D-Dur", "B-Dur", "A-Dur"],
  3: ["G-Dur", "F-Dur", "D-Dur", "B-Dur", "A-Dur", "Es-Dur", "E-Dur", "As-Dur"],
};

/** Eine Tonleiter mit einem falschen Ton: Welcher ist es? (Stufe 1: Vorzeichen fehlt oder zu viel; 2: dasselbe als Notenbild; 3: auch falsche Schreibweise) */
function tonleiterFehlerAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const stellen = [1, 2, 3, 4, 5, 6];
  type Art = "vergessen" | "zuviel" | "schreibweise";
  // Erst die falsche Stufe gleichverteilt würfeln, dann eine Tonart mit einem passenden Fehler dort: Sonst wäre der falsche Ton meist der 4.
  // oder 7. (dort liegen die Vorzeichen von G, F, D und B), und „nimm die 4“ träfe ohne Prüfen. Die Schreibweise bringt immer ein Zeichen
  // der anderen Art mit (fis wird ges), sie bleibt selten, damit „die Note mit dem fremden Zeichen“ nicht trägt.
  const gewicht: Record<Art, number> = stufe === 3 ? { vergessen: 2, zuviel: 2, schreibweise: 1 } : stufe === 2 ? { vergessen: 2, zuviel: 1, schreibweise: 0 } : { vergessen: 1, zuviel: 1, schreibweise: 0 };
  // Zu viel nur mit Vorzeichen der eigenen Art (Es-Dur des statt d, D-Dur gis statt g): Ein fremdes Zeichen verriete den falschen Ton
  const fehlerAn = (t: Tonart, s: number): { art: Art; ton: Ton }[] => {
    const r = tonleiterVon(t, 4)[s];
    const eigen: Ton = { ...r, vz: t.art === "b" ? -1 : 1 };
    const m: { art: Art; ton: Ton }[] = [];
    if (r.vz !== 0 && gewicht.vergessen) m.push({ art: "vergessen", ton: { ...r, vz: 0 } });
    if (r.vz === 0 && gewicht.zuviel && gebraeuchlich(eigen)) m.push({ art: "zuviel", ton: eigen });
    if (r.vz !== 0 && gewicht.schreibweise && gebraeuchlich(andersGeschrieben(r))) m.push({ art: "schreibweise", ton: andersGeschrieben(r) });
    return m;
  };
  const i = z.pick(stellen);
  const t = tonartDM(z.pick(FEHLER_TONARTEN[stufe].filter((n) => fehlerAn(tonartDM(n), i).length > 0)));
  const richtigeFolge = tonleiterVon(t, 4);
  const moeglich = fehlerAn(t, i).flatMap((f) => Array.from({ length: gewicht[f.art] }, () => f));
  const { art, ton: falschTon } = z.pick(moeglich);
  const gezeigt = richtigeFolge.map((x, k) => (k === i ? falschTon : x));
  const richtigerTon = richtigeFolge[i];
  const diff = midi(falschTon) - midi(richtigerTon);
  // Falsch geschrieben: Der Ton mit demselben Buchstaben steht immer mit zur Wahl, sonst wäre der doppelte Buchstabe unter den Optionen schon die Lösung
  const zwilling = art === "schreibweise" ? stellen.find((s) => s !== i && gezeigt[s].stamm === falschTon.stamm) : undefined;
  const anderen = zwilling === undefined ? z.auswahl(stellen.filter((s) => s !== i), 3) : [zwilling, ...z.auswahl(stellen.filter((s) => s !== i && s !== zwilling), 2)];
  const stellenOptionen = [i, ...anderen].sort((a, b) => a - b);
  const wort = (s: number) => `der ${s + 1}. Ton`;
  const falsche: Falsch[] = stellenOptionen
    .filter((s) => s !== i)
    .map((s) => {
      const schrittVor = midi(gezeigt[s]) - midi(gezeigt[s - 1]) === DUR_SCHRITTE[s - 1];
      const schrittNach = midi(gezeigt[s + 1]) - midi(gezeigt[s]) === DUR_SCHRITTE[s];
      if (art === "schreibweise") {
        return gezeigt[s].stamm === falschTon.stamm
          ? { text: wort(s), hinweis: "Zwei Töne haben hier denselben Buchstaben. Welcher Buchstabe fehlt in der Reihe?", fehlercode: "ton-verwechselt" }
          : { text: wort(s), hinweis: "Bei diesem Ton stimmen Buchstabe und Schritte. Prüfe die Buchstaben der übrigen Stufen.", fehlercode: "ton-verwechselt" };
      }
      // Nachbar des falschen Tons: nur einer seiner beiden Schritte passt nicht. Der Hinweis nennt nicht, welcher
      if (!schrittNach || !schrittVor) return { text: wort(s), hinweis: "Hier ist ein Schritt falsch, aber nicht wegen dieses Tons. Prüfe, welcher Ton bei beiden falschen Schritten dabei ist.", fehlercode: "ton-verwechselt" };
      return { text: wort(s), hinweis: "Bei diesem Ton stimmen beide Schritte, zum Ton davor und zum Ton danach. Prüfe die Schritte an den anderen Stellen.", fehlercode: "ton-verwechselt" };
    });
  const { optionen, richtig } = mischeOptionen(z, { text: wort(i) }, falsche);
  const reiz: Anzeige =
    stufe === 1
      ? { art: "text", text: gezeigt.map(nm).join(" ") }
      : { art: "noten", schluessel: "violin", toene: gezeigt, beschriftung: gezeigt.map((_, k) => String(k + 1)) };
  const warum =
    art === "schreibweise"
      ? `${nm(falschTon)} ist dieselbe Taste wie ${nm(richtigerTon)}, aber falsch geschrieben: In der Reihe fehlt der Buchstabe ${richtigerTon.stamm}.`
      : `${nm(falschTon)} ist einen Halbton zu ${diff < 0 ? "tief" : "hoch"}: ${richtigerTon.vz === 0 ? `${nm(richtigerTon)} braucht hier kein Vorzeichen.` : `Hier fehlt ${richtigerTon.vz === 1 ? "ein ♯" : "ein ♭"}.`}`;
  return {
    id: FEHLER_ID,
    seed,
    format: "S",
    ...kopf(BILDEN),
    titel: "Der falsche Ton",
    auftrag: `In dieser ${t.name}-Tonleiter ist ein Ton falsch. Welcher?`,
    tipps:
      art === "schreibweise"
        ? [
            "Bauplan: Prüfe jeden Schritt von Stufe zu Stufe, Ganzton, Ganzton, Halbton, Ganzton, Ganzton, Ganzton, Halbton. Prüfe auch die Stammtöne, also die Buchstaben.",
            "Halbtonschritte gibt es nur zwischen Stufe 3 und 4 sowie zwischen Stufe 7 und 8. Prüfe auch die Buchstaben: Von Stufe 1 bis 7 hat jede Stufe einen eigenen.",
            "Zwei Töne haben denselben Buchstaben. Einer davon ist falsch geschrieben, obwohl er auf der richtigen Taste liegt.",
          ]
        : [
            "Bauplan: Prüfe jeden Schritt von Stufe zu Stufe, Ganzton, Ganzton, Halbton, Ganzton, Ganzton, Ganzton, Halbton. Prüfe auch die Stammtöne, also die Buchstaben.",
            "Halbtonschritte gibt es nur zwischen Stufe 3 und 4 sowie zwischen Stufe 7 und 8. Prüfe auch die Buchstaben: Von Stufe 1 bis 7 hat jede Stufe einen eigenen.",
            "Ein falscher Ton macht zwei Schritte falsch, den davor und den danach. Der falsche Ton ist der, den beide Schritte gemeinsam haben.",
          ],
    erklaerung: `Die ${t.name}-Tonleiter heißt ${richtigeFolge.map(nm).join(" ")}. Der ${i + 1}. Ton ist falsch: ${warum}`,
    reiz,
    optionen,
    richtig,
  };
}

const STUFE_SETZEN_ID = "mu6-tonleiter-stufe-setzen";
const SETZEN_TONARTEN: Record<Level, readonly string[]> = { ...OHNE_C, 1: [...OHNE_C[1], "B-Dur"] };

/** Eine Stufe einer Tonleiter ins Notensystem setzen (mit Vorzeichen) */
function stufeSetzenAufgabe(seed: number, stufe: Level): AufgabeN {
  const z = zufall(seed);
  const schl: Schluessel = stufe === 3 && z.next() < 0.5 ? "bass" : "violin";
  const t = tonartDM(z.pick(SETZEN_TONARTEN[stufe]));
  // Bassschlüssel: Tonleitern ab e beginnen eine Oktave tiefer (G-Dur auf G), damit alle acht Töne höchstens eine Hilfslinie brauchen
  const toene = tonleiterVon(t, schl === "bass" ? (t.grundton.stamm === "c" || t.grundton.stamm === "d" ? 3 : 2) : 4);
  const stellen = [1, 2, 3, 4, 5, 6];
  const mitVz = stellen.filter((i) => toene[i].vz !== 0);
  const k = stufe === 3 || mitVz.length === 0 || z.next() < (stufe === 2 ? 0.3 : 0.5) ? z.pick(stellen) : z.pick(mitVz);
  const ziel = toene[k];
  const nurName = stufe !== 3;
  const falsch: FalschTon[] = [];
  if (ziel.vz !== 0) {
    falsch.push({ ton: { ...ziel, vz: 0 }, fehlercode: "vorzeichen-fehlt", hinweis: "Der Buchstabe stimmt. Prüfe den Schritt vom Ton davor zu dieser Note: Passt er zum Bauplan?" });
    const anders = andersGeschrieben(ziel);
    if (gebraeuchlich(anders)) falsch.push({ ton: anders, fehlercode: "schreibweise-falsch", hinweis: "Jede Stufe einer Tonleiter hat einen eigenen Buchstaben. Welcher Buchstabe ist an der Reihe?" });
    const gegenteil: Ton = { ...ziel, vz: ziel.vz === 1 ? -1 : 1 };
    if (gebraeuchlich(gegenteil)) falsch.push({ ton: gegenteil, fehlercode: "vorzeichen-falsch", hinweis: "Prüfe den Abstand zum Ton davor: Liegt die Note mit Vorzeichen höher oder tiefer als ohne, und was verlangt der Bauplan?" });
  } else {
    for (const vz of [1, -1] as const) {
      falsch.push({ ton: { ...ziel, vz }, fehlercode: "vorzeichen-zuviel", hinweis: "Der Buchstabe stimmt. Prüfe den Schritt vom Ton davor zu dieser Note: Passt er zum Bauplan?" });
    }
  }
  // Falscher Buchstabe: Der Denkanstoß nennt weder die Richtung noch die Lösung
  const buchstabenHinweis = `Das ist nicht der Buchstabe der ${k + 1}. Stufe. Zähle von ${nm(toene[0])} aus die Buchstaben der Reihe nach.`;
  for (const d of [-2, -1, 1, 2]) {
    const nachbar = ausDiatonisch(diatonisch(ziel) + d);
    for (const vz of [0, 1, -1] as const) {
      const ton: Ton = { ...nachbar, vz };
      if ((vz === 0 || gebraeuchlich(ton)) && !falsch.some((f) => gleichTon(f.ton, ton))) falsch.push({ ton, fehlercode: "buchstabe-falsch", hinweis: buchstabenHinweis });
    }
  }
  return {
    id: STUFE_SETZEN_ID,
    seed,
    format: "N",
    ...kopf(BILDEN),
    titel: "Eine Stufe der Tonleiter setzen",
    auftrag:
      stufe === 1
        ? `Die ${k}. Stufe der ${t.name}-Tonleiter steht schon im Notensystem. Setze die ${k + 1}. Stufe.`
        : `Setze die ${k + 1}. Stufe der ${t.name}-Tonleiter ins Notensystem.${nurName ? "" : ` Sie beginnt auf ${tonName(toene[0])}.`}`,
    tipps: [
      `Stammtöne zuerst: Von ${nm(toene[0])} aus folgen die Buchstaben der Reihe nach, jeder genau einmal.`,
      "Dann der Bauplan: Ganzton, Ganzton, Halbton, Ganzton, Ganzton, Ganzton, Halbton. Welche Stufen brauchen dafür ein ♯ oder ♭?",
      `Zuletzt die Klaviatur: Die ${k + 1}. Stufe hat den Buchstaben ${ziel.stamm}. Prüfe den Schritt vom Ton davor: Brauchst du ein ♯, ein ♭ oder kein Vorzeichen?`,
    ],
    erklaerung: `Die ${t.name}-Tonleiter heißt ${toene.map(nm).join(" ")}. Die ${k + 1}. Stufe ist ${nm(ziel)}.`,
    schluessel: schl,
    ziel,
    ...(stufe === 1 ? { gegeben: [toene[k - 1]] } : {}),
    ...(nurName ? { nurName: true } : {}),
    vorzeichen: true,
    ...(falsch.length ? { falsch } : {}),
    // Rückfall für alle übrigen Noten (weiter entfernte Buchstaben, falsche Oktave mit falschem Vorzeichen): ohne Richtung und Lösung
    hinweis: nurName
      ? buchstabenHinweis
      : `Zähle von ${tonName(toene[0])} aus die Stufen der Reihe nach ab: Jede Stufe steht eine Linie oder einen Zwischenraum höher.`,
  };
}

// ---------------------------------------------------------------- 2.3 Tonart und Vorzeichen

const KREUZE = KREUZ_REIHE.slice(0, 5).map((s) => vorzeichenName(s, 1));
const BES = B_REIHE.slice(0, 5).map((s) => vorzeichenName(s, -1));
const reiheVon = (t: Tonart) => (t.art === "b" ? BES : KREUZE);

const VZ_ID = "mu6-tonart-vorzeichen";
const VZ_TONARTEN: Record<Level, readonly string[]> = {
  1: ["C-Dur", "G-Dur", "F-Dur", "D-Dur", "B-Dur", "A-Dur"],
  2: ["G-Dur", "F-Dur", "D-Dur", "B-Dur", "A-Dur", "Es-Dur"],
  3: ["G-Dur", "F-Dur", "D-Dur", "B-Dur", "A-Dur", "Es-Dur", "E-Dur", "As-Dur"],
};
/** Tonarten, aus denen falsche Tonarten als Ablenker kommen (bis vier Vorzeichen, immer genug) */
const ABLENKER_TONARTEN = ["C-Dur", "G-Dur", "F-Dur", "D-Dur", "B-Dur", "A-Dur", "Es-Dur", "E-Dur", "As-Dur"].map(tonartDM);

/** Stufe 1: Zu einer Tonart die Vorzeichen wählen */
function vorzeichenFragen(z: Zufall, stufe: Level): Frage {
  const t = tonartDM(z.pick(VZ_TONARTEN[stufe]));
  const n = t.vorzeichen.length;
  if (n === 0) {
    const falsche: Falsch[] = [
      { text: "fis", hinweis: "fis ist eine schwarze Taste. Braucht die Tonleiter von c aus eine schwarze Taste?", fehlercode: "vorzeichen-zuviel" },
      { text: "b", hinweis: "b ist eine schwarze Taste. Braucht die Tonleiter von c aus eine schwarze Taste?", fehlercode: "vorzeichen-zuviel" },
      { text: "fis und cis", hinweis: "fis und cis sind schwarze Tasten. Braucht die Tonleiter von c aus eine schwarze Taste?", fehlercode: "vorzeichen-zuviel" },
    ];
    return {
      auftrag: "Welche Vorzeichen hat diese Tonart?",
      reiz: { art: "text", text: t.name },
      richtig: "keine Vorzeichen",
      falsche,
      tipps: [
        "Überlege: Auf welchem Ton beginnt die Tonleiter, und welche Tasten braucht sie?",
        "Die Tonleiter von c aus besteht nur aus weißen Tasten: c d e f g a h.",
        "Vorzeichen stehen vor schwarzen Tasten. Hier braucht die Tonleiter keine.",
      ],
      erklaerung: "C-Dur kommt ohne Vorzeichen aus: Alle Töne sind weiße Tasten.",
    };
  }
  const eigene = reiheVon(t);
  const andere = t.art === "b" ? KREUZE : BES;
  const richtig = eigene.slice(0, n);
  // Hinweise nennen nur den Denkfehler und eine Prüffrage, nie die Art oder die Zahl der gesuchten Vorzeichen (die Merkregel steht in den Tipps)
  const zahlFrage = `Bilde die ${t.name}-Tonleiter im Kopf: Wie viele ihrer Töne brauchen ein Vorzeichen?`;
  const artFalsch = (k: number): Falsch => ({ text: liste(andere.slice(0, k)), hinweis: `Prüfe zuerst die Art der Vorzeichen. Hat ${t.name} Kreuze oder ♭?`, fehlercode: "kreuz-b-verwechselt" });
  // Art und Zahl als Würfel: (andere Art, n), (Art, m), (andere Art, m). Oder: falscher Anfang der Reihe (Art, n) mit (andere Art, n)
  // und (andere Art, m). In beiden Fassungen führt die häufigste Art und die häufigste Zahl nicht eindeutig zur Lösung.
  const m = z.pick([n - 1, n + 1].filter((x) => x >= 1 && x <= 4));
  const falsche: Falsch[] =
    z.next() < 0.5
      ? [artFalsch(n), { text: liste(eigene.slice(0, m)), hinweis: `Die Zahl der Vorzeichen passt nicht. ${zahlFrage}`, fehlercode: m < n ? "vorzeichen-zuwenig" : "vorzeichen-zuviel" }, artFalsch(m)]
      : [{ text: liste(eigene.slice(1, n + 1)), hinweis: "Die Vorzeichen kommen immer in derselben Reihenfolge dazu. Mit welchem Vorzeichen beginnt die Reihe?", fehlercode: "reihenfolge-falsch" }, artFalsch(n), artFalsch(m)];
  const kreuzArt = t.art === "kreuz";
  return {
    auftrag: "Welche Vorzeichen hat diese Tonart?",
    reiz: { art: "text", text: t.name },
    richtig: liste(richtig),
    falsche,
    tipps: [
      "Überlege zuerst: Hat die Tonart Kreuze (♯) oder ♭?",
      kreuzArt
        ? "Die Kreuze kommen in einer festen Reihenfolge dazu. Sie beginnen bei f, dann c, dann g. Das letzte ♯ liegt einen Halbton unter dem Grundton."
        : n === 1
          ? "Die ♭ kommen in einer festen Reihenfolge dazu. Sie beginnen mit b, dann es, dann as."
          : "Die ♭ kommen in einer festen Reihenfolge dazu. Sie beginnen bei b, dann es, dann as. Der Grundton ist das vorletzte ♭.",
      kreuzArt
        ? `Der Grundton ${nm({ ...t.grundton, oktave: 4 })} liegt einen Halbton über dem letzten ♯. ${n === 1 ? "Es ist das einzige ♯." : n === 2 ? "Das ♯ davor gehört auch dazu." : "Die ♯ davor gehören auch dazu."} ${t.name} hat ${ZAHLWORT[n]} ${kreuzWort(n)}.`
        : n === 1
          ? "Mit einem einzigen ♭ gibt es kein vorletztes ♭. Das ist die Ausnahme: Die Tonart hat nur das ♭ b."
          : `Der Grundton ${nm({ ...t.grundton, oktave: 4 })} ist das vorletzte ♭. Dahinter steht noch ein ♭. ${t.name} hat ${ZAHLWORT[n]} ♭.`,
    ],
    erklaerung: `${t.name} hat ${zahlZeichen(t.art, n)}: ${liste(richtig)}. Die ${kreuzArt ? "Kreuze" : "♭"} kommen immer in der Reihenfolge ${liste(eigene.slice(0, 4))} dazu.`,
  };
}

/** Hinweis zu einer falschen Tonart x, wenn t gesucht ist; `zeigt` beschreibt, was gezeigt ist (Text oder Bild) */
function tonartAblenker(t: TonartDM, x: TonartDM, zeigt: string): Falsch {
  const n = t.vorzeichen.length;
  const m = x.vorzeichen.length;
  const namen = vorzeichenNamenVon(t);
  const wortDativ = (art: Tonart["art"]) => (art === "kreuz" ? "Kreuzen" : "♭");
  if (n === 0) return { text: x.name, hinweis: `${x.name} hat ${zahlZeichen(x.art, m)}. Gesucht ist die Tonart ohne Vorzeichen.`, fehlercode: "anzahl-falsch" };
  if (m === 0) return { text: x.name, hinweis: `C-Dur kommt ohne Vorzeichen aus, ${zeigt}. Welche Tonart gehört zu diesen Zeichen?`, fehlercode: "vorzeichen-vergessen" };
  if (x.art !== t.art) return { text: x.name, hinweis: `Das ist eine Tonart mit ${wortDativ(x.art)}. Gesucht ist eine Tonart mit ${wortDativ(t.art)}.`, fehlercode: "kreuz-b-verwechselt" };
  if (t.art === "b" && nm({ ...x.grundton, oktave: 4 }) === namen[n - 1]) {
    return n === 1
      ? { text: x.name, hinweis: `${x.name} hat ${zahlZeichen(x.art, m)}. Mit nur einem ♭ heißt die Tonart nicht nach diesem ♭, das ist die Ausnahme.`, fehlercode: "grundton-einziges-b" }
      : { text: x.name, hinweis: "Du hast den Grundton am falschen ♭ abgelesen. Bei Tonarten mit ♭ ist der Grundton das vorletzte ♭.", fehlercode: "grundton-falsch" };
  }
  return { text: x.name, hinweis: `${x.name} hat ${zahlZeichen(x.art, m)}, gesucht sind ${m < n ? "mehr" : "weniger"}. ${merkregel(t)}`, fehlercode: "anzahl-falsch" };
}

/** Falsche Tonarten für t: nahe Tonarten (andere Art mit gleicher Zahl, Nachbarn in der Zahl) zuerst, immer drei */
function falscheTonarten(z: Zufall, t: TonartDM): TonartDM[] {
  const n = t.vorzeichen.length;
  const nah = ABLENKER_TONARTEN.filter((x) => x.name !== t.name && (x.vorzeichen.length === n || Math.abs(x.vorzeichen.length - n) === 1 || x.vorzeichen.length === 0));
  let gewaehlt = z.auswahl(nah, 3);
  // Mindestens ein Ablenker mit derselben Art und anderer Zahl, sonst prüft keine Option die Zahl der Vorzeichen
  const gleicheArt = ABLENKER_TONARTEN.filter((x) => x.name !== t.name && x.art === t.art && x.vorzeichen.length > 0 && x.vorzeichen.length <= 4);
  if (n > 0 && gleicheArt.length > 0 && !gewaehlt.some((x) => x.art === t.art && x.vorzeichen.length > 0)) gewaehlt = [...gewaehlt.slice(0, 2), z.pick(gleicheArt)];
  const rest = z.mischen(ABLENKER_TONARTEN.filter((x) => x.name !== t.name && !gewaehlt.includes(x)));
  return [...gewaehlt, ...rest].slice(0, 3);
}

/** Stufen 2 und 3: Zu Vorzeichen die Tonart wählen (Stufe 2 mit den Namen der Vorzeichen, Stufe 3 nur Art und Zahl) */
function tonartFrage(z: Zufall, stufe: Level): Frage {
  const t = tonartDM(z.pick(VZ_TONARTEN[stufe].filter((n) => n !== "C-Dur")));
  const n = t.vorzeichen.length;
  const namen = vorzeichenNamenVon(t);
  const kreuzArt = t.art === "kreuz";
  const zeichen = zahlZeichen(t.art, n);
  const reizText = stufe === 2 ? `${grossAnfang(zeichen)}: ${liste(namen)}` : `${grossAnfang(zeichen)}`;
  const zeigt = `${n === 1 ? "gezeigt ist" : "gezeigt sind"} aber ${zeichen}`;
  const falsche = falscheTonarten(z, t).map((x) => tonartAblenker(t, x, zeigt));
  const letzte = namen[n - 1];
  const tipp3 = kreuzArt
    ? `Das letzte ♯ ist ${letzte}. Der Grundton liegt einen Halbton darüber.`
    : n === 1
      ? "Mit einem einzigen ♭ gibt es kein vorletztes ♭. Das ist die Ausnahme: Hier musst du die Tonart kennen."
      : `Das vorletzte ♭ ist ${namen[n - 2]}. Das ist der Grundton.`;
  return {
    auftrag: "Welche Dur-Tonart hat diese Vorzeichen?",
    reiz: { art: "text", text: reizText },
    richtig: t.name,
    falsche,
    tipps: [
      stufe === 2 ? "Überlege zuerst: Welche Tonarten haben Kreuze, welche haben ♭?" : "Überlege zuerst: Welche Tonarten haben Kreuze, welche ♭? Nenne dir dann die Vorzeichen der Reihe nach.",
      kreuzArt ? "Bei Tonarten mit Kreuzen liegt der Grundton einen Halbton über dem letzten ♯." : n === 1 ? "Bei Tonarten mit ♭ ist der Grundton das vorletzte ♭. Mit nur einem ♭ gibt es eine Ausnahme." : "Bei Tonarten mit ♭ ist der Grundton das vorletzte ♭.",
      tipp3,
    ],
    erklaerung: `${t.name} hat ${zeichen}: ${liste(namen)}. ${kreuzArt ? `Der Grundton ${nm({ ...t.grundton, oktave: 4 })} liegt einen Halbton über dem letzten ♯ ${letzte}.` : n === 1 ? "Die Tonart mit einem einzigen ♭ ist F-Dur." : `Der Grundton ${nm({ ...t.grundton, oktave: 4 })} ist das vorletzte ♭.`}`,
  };
}

function vorzeichenAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const f = stufe === 1 ? vorzeichenFragen(z, stufe) : tonartFrage(z, stufe);
  const { optionen, richtig } = mischeOptionen(z, { text: f.richtig }, f.falsche);
  return {
    id: VZ_ID,
    seed,
    format: "S",
    ...kopf(TONART),
    titel: "Tonarten und ihre Vorzeichen",
    auftrag: f.auftrag,
    ...(f.reiz ? { reiz: f.reiz } : {}),
    tipps: f.tipps,
    erklaerung: f.erklaerung,
    optionen,
    richtig,
  };
}

// ---- Vorzeichnung im Notensystem

const VZNG_ID = "mu6-tonart-vorzeichnung";
const VZNG_TONARTEN: Record<Level, readonly string[]> = {
  1: ["C-Dur", "G-Dur", "F-Dur", "D-Dur", "B-Dur"],
  2: ["C-Dur", "G-Dur", "F-Dur", "D-Dur", "B-Dur", "A-Dur", "Es-Dur"],
  3: STUFEN_TONARTEN[3],
};
const vzArt = (t: Tonart): "kreuz" | "b" => (t.art === "b" ? "b" : "kreuz");
const vorzeichnungBild = (schluessel: Schluessel, art: "kreuz" | "b", anzahl: number): Anzeige => ({ art: "vorzeichnung", schluessel, vorzeichnung: { art, anzahl } });

/** Tonart gesucht, Notensystem mit Vorzeichnung gezeigt (Stufe 1) oder umgekehrt (Stufe 2, Stufe 3 beides) */
function vorzeichnungAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const schluessel: Schluessel = stufe === 3 && z.next() < 0.5 ? "bass" : "violin";
  const t = tonartDM(z.pick(VZNG_TONARTEN[stufe]));
  const n = t.vorzeichen.length;
  const art = vzArt(t);
  const bildZuTonart = stufe === 1 || (stufe === 3 && z.next() < 0.5);
  const namen = vorzeichenNamenVon(t);
  const erklaerung = `${t.name} hat ${zahlZeichen(t.art, n)}${n > 0 ? `: ${liste(namen)}` : ""}. Im Notensystem stehen die Zeichen hinter dem Schlüssel, jedes an der Linie oder im Zwischenraum seines Tons.`;
  if (bildZuTonart) {
    const falsche = falscheTonarten(z, t).map((x) => {
      const f = tonartAblenker(t, x, "im Notensystem stehen aber Vorzeichen");
      return n === 0 ? { ...f, hinweis: `${x.name} hat ${zahlZeichen(x.art, x.vorzeichen.length)}. Im Notensystem stehen gar keine Zeichen.` } : f;
    });
    const { optionen, richtig } = mischeOptionen(z, { text: t.name }, falsche);
    return {
      id: VZNG_ID,
      seed,
      format: "S",
      ...kopf(TONART),
      titel: "Vorzeichen im Notensystem",
      auftrag: "Welche Dur-Tonart gehört zu den Vorzeichen im Notensystem?",
      tipps: [
        "Zähle die Zeichen hinter dem Schlüssel: Sind es ♯ oder ♭, und wie viele?",
        merkregel(t),
        n === 0 ? "Ohne Zeichen ist die Tonleiter nur auf weißen Tasten gebaut: Sie beginnt auf c." : `Die Vorzeichen stehen in fester Reihenfolge: ${liste(reiheVon(t).slice(0, 4))}. Das letzte hier ist ${namen[n - 1]}.`,
      ],
      erklaerung,
      reiz: vorzeichnungBild(schluessel, art, n),
      optionen,
      richtig,
    };
  }
  // Tonart gegeben, Notensysteme als Antworten. Mit Vorzeichen: Würfel aus Art und Zahl, (andere Art, n), (Art, m), (andere Art, m)
  // mit zufälligem m. Jede Art und jede Zahl steht in genau zwei Optionen, die Lösung ist nicht der Kreuzungspunkt.
  // C-Dur: das leere Notensystem gegen drei Systeme mit Zeichen.
  type Bild = { art: "kreuz" | "b"; anzahl: number };
  const andereArt = art === "kreuz" ? "b" : "kreuz";
  const falschBilder: Bild[] =
    n === 0
      ? z.auswahl<Bild>([{ art: "kreuz", anzahl: 1 }, { art: "b", anzahl: 1 }, { art: "kreuz", anzahl: 2 }, { art: "b", anzahl: 2 }], 3)
      : (() => {
          const m = z.pick([n - 2, n - 1, n + 1, n + 2].filter((x) => x >= 1 && x <= 4));
          return [{ art: andereArt, anzahl: n }, { art, anzahl: m }, { art: andereArt, anzahl: m }];
        })();
  const optionVon = (v: { art: "kreuz" | "b"; anzahl: number }): Omit<Option, "id"> => ({ text: zahlZeichen(v.art, v.anzahl), anzeige: vorzeichnungBild(schluessel, v.art, v.anzahl) });
  // Hinweise bestätigen kein Merkmal der Lösung: Sie nennen nur, was an der gewählten Vorzeichnung nicht passt, und eine Prüffrage
  const falsche: Falsch[] = falschBilder.map((v) => {
    const o = optionVon(v);
    if (n === 0) return { ...o, hinweis: `Hier ${v.anzahl === 1 ? "steht" : "stehen"} ${zahlZeichen(v.art, v.anzahl)}. Braucht die Tonleiter von c aus schwarze Tasten?`, fehlercode: "anzahl-falsch" };
    if (v.anzahl === 0) return { ...o, hinweis: `Hier stehen gar keine Vorzeichen, und nur C-Dur kommt ohne aus. Welche Töne der ${t.name}-Tonleiter brauchen ein Vorzeichen?`, fehlercode: "vorzeichen-vergessen" };
    if (v.art !== art) return { ...o, hinweis: `Die Art der Zeichen passt nicht zu ${t.name}. Bilde die Tonleiter im Kopf: Brauchen ihre Töne Kreuze oder ♭?`, fehlercode: "kreuz-b-verwechselt" };
    return { ...o, hinweis: `Die Zahl der Zeichen passt nicht zu ${t.name}. Bilde die Tonleiter im Kopf: Wie viele ihrer Töne brauchen ein Vorzeichen?`, fehlercode: "anzahl-falsch" };
  });
  const { optionen, richtig } = mischeOptionen(z, optionVon({ art, anzahl: n }), falsche);
  return {
    id: VZNG_ID,
    seed,
    format: "S",
    ...kopf(TONART),
    titel: "Vorzeichen im Notensystem",
    auftrag: "Welche Vorzeichen stehen zu dieser Tonart im Notensystem?",
    tipps: [
      "Überlege zuerst: Hat die Tonart Kreuze (♯) oder ♭, und wie viele?",
      merkregel(t),
      n === 0 ? "C-Dur braucht kein Zeichen: Suche das leere Notensystem." : `${t.name} hat ${zahlZeichen(t.art, n)}: ${liste(namen)}. Suche das Notensystem mit genau diesen Zeichen.`,
    ],
    erklaerung,
    reiz: { art: "text", text: t.name },
    optionen,
    richtig,
  };
}

// ---- Zuordnen: Tonart und Vorzeichen

const ZUORD_NAMEN_ID = "mu6-tonart-zuordnen";
const ZUORD_BILD_ID = "mu6-tonart-zuordnen-bild";
const ZUORD_TONARTEN: Record<Level, readonly string[]> = {
  1: ["G-Dur", "D-Dur", "A-Dur", "F-Dur", "B-Dur", "Es-Dur"],
  2: ["G-Dur", "D-Dur", "A-Dur", "E-Dur", "F-Dur", "B-Dur", "Es-Dur", "As-Dur"],
  3: ["C-Dur", "G-Dur", "D-Dur", "A-Dur", "E-Dur", "F-Dur", "B-Dur", "Es-Dur", "As-Dur"],
};

/** Hinweis zur Fehlpaarung: Tonart l mit den Vorzeichen der Tonart r */
function paarHinweis(l: TonartDM, r: TonartDM, wie: "namen" | "bild"): { fehlercode: string; hinweis: string } {
  const n = l.vorzeichen.length;
  const m = r.vorzeichen.length;
  const dativ = (a: Tonart["art"]) => (a === "kreuz" ? "Kreuze" : "♭");
  const karte = wie === "bild" ? "Im Bild stehen" : "Diese Karte zeigt";
  if (n === 0) return { fehlercode: "anzahl-falsch", hinweis: `C-Dur kommt ohne Vorzeichen aus. ${karte} aber ${r.art === "kreuz" ? "Kreuze" : "♭"}.` };
  if (m === 0) return { fehlercode: "vorzeichen-vergessen", hinweis: `${l.name} braucht Vorzeichen. ${karte} keine.` };
  if (l.art !== r.art) return { fehlercode: "kreuz-b-verwechselt", hinweis: `${karte} ${dativ(r.art)}. Überlege: Hat ${l.name} Kreuze oder ♭?` };
  return { fehlercode: "anzahl-falsch", hinweis: `Die Zahl der Vorzeichen passt nicht zu ${l.name}. Wie viele Töne der Tonleiter brauchen ein Vorzeichen?` };
}

function zuordnenAufgabe(seed: number, stufe: Level, wie: "namen" | "bild"): AufgabeZ {
  const z = zufall(seed);
  const anzahl = stufe === 1 ? 3 : 4;
  const schluessel: Schluessel = wie === "bild" && stufe === 3 && z.next() < 0.5 ? "bass" : "violin";
  const alle = ZUORD_TONARTEN[stufe].map(tonartDM);
  const gewaehlt = z.auswahl(alle, anzahl);
  const uebrig = alle.filter((t) => !gewaehlt.includes(t));
  // Die übrige Karte hat dieselbe Art wie mindestens eine Tonart, damit sie nicht an der Art auffällt
  const passend = uebrig.filter((t) => t.vorzeichen.length > 0 && gewaehlt.some((g) => g.art === t.art));
  const zusatz = uebrig.length > 0 ? [z.pick(passend.length > 0 ? passend : uebrig)] : [];
  const kartenVon = (t: TonartDM): PaarEntwurf["rechts"] =>
    wie === "namen"
      ? { anzeige: { art: "text", text: t.vorzeichen.length ? liste(vorzeichenNamenVon(t)) : "keine Vorzeichen" }, text: t.vorzeichen.length ? liste(vorzeichenNamenVon(t)) : "keine Vorzeichen" }
      : { anzeige: vorzeichnungBild(schluessel, vzArt(t), t.vorzeichen.length), text: zahlZeichen(t.art, t.vorzeichen.length) };
  const paare: PaarEntwurf[] = gewaehlt.map((t) => ({ links: { anzeige: { art: "text", text: t.name }, text: t.name }, rechts: kartenVon(t) }));
  const { links, rechts, loesung } = bauePaare(z, paare, zusatz.map(kartenVon));
  const tonartVonKarte = new Map<string, TonartDM>();
  [...gewaehlt, ...zusatz].forEach((t) => tonartVonKarte.set(kartenVon(t).text, t));
  const falsch: FalschPaar[] = [];
  links.forEach((l, i) => {
    for (const r of rechts) {
      if (loesung[l.id] === r.id) continue;
      const rt = tonartVonKarte.get(r.text);
      if (!rt) continue;
      falsch.push({ links: l.id, rechts: r.id, ...paarHinweis(gewaehlt[i], rt, wie) });
    }
  });
  const hinweise: Record<string, string> = {};
  links.forEach((l, i) => {
    const t = gewaehlt[i];
    hinweise[l.id] = t.vorzeichen.length === 0 ? "Bilde die Tonleiter von c aus im Kopf. Braucht sie schwarze Tasten?" : `Bilde die ${t.name}-Tonleiter im Kopf. Welche Töne brauchen ein Vorzeichen, Kreuz oder ♭?`;
  });
  const beschreibe = (t: TonartDM) => (t.vorzeichen.length ? `${t.name}: ${wie === "namen" ? liste(vorzeichenNamenVon(t)) : zahlZeichen(t.art, t.vorzeichen.length)}` : `${t.name}: keine Vorzeichen`);
  return {
    id: wie === "namen" ? ZUORD_NAMEN_ID : ZUORD_BILD_ID,
    seed,
    format: "Z",
    ...kopf(TONART),
    titel: wie === "namen" ? "Tonart und Vorzeichen zuordnen" : "Tonart und Vorzeichnung zuordnen",
    auftrag: wie === "namen" ? "Ordne jeder Tonart ihre Vorzeichen zu. Eine Karte bleibt übrig." : "Ordne jeder Tonart ihre Vorzeichnung im Notensystem zu. Eine Karte bleibt übrig.",
    tipps: [
      "Überlege bei jeder Tonart: Hat sie Kreuze (♯) oder ♭?",
      wie === "namen"
        ? "Sortiere zuerst: Welche Tonarten haben Kreuze, welche ♭? Dann vergleichst du in jeder Gruppe, wie viele Vorzeichen es sind."
        : "Zähle die Zeichen im Notensystem. Beginne mit der Tonart, bei der du dir am sichersten bist.",
      "Bei Kreuzen liegt der Grundton einen Halbton über dem letzten ♯. Bei ♭ ist der Grundton das vorletzte ♭. Mit nur einem ♭ gibt es eine Ausnahme.",
    ],
    erklaerung: `${gewaehlt.map(beschreibe).join("; ")}.`,
    links,
    rechts,
    loesung,
    koepfe: ["Tonart", wie === "namen" ? "Vorzeichen" : "Vorzeichnung"],
    falsch,
    hinweise,
  };
}

const zuordnenNamen = (seed: number, stufe: Level) => zuordnenAufgabe(seed, stufe, "namen");
const zuordnenBild = (seed: number, stufe: Level) => zuordnenAufgabe(seed, stufe, "bild");

// ---- Reihenfolge der Vorzeichen

const REIHE_ID = "mu6-vorzeichen-reihenfolge";
const ORDINAL = ["", "erstes", "zweites", "drittes", "viertes"] as const;
const KREUZ_SCHRITTE = [
  { von: "C-Dur", nach: "G-Dur", index: 0 },
  { von: "G-Dur", nach: "D-Dur", index: 1 },
  { von: "D-Dur", nach: "A-Dur", index: 2 },
  { von: "A-Dur", nach: "E-Dur", index: 3 },
];
const B_SCHRITTE = [
  { von: "C-Dur", nach: "F-Dur", index: 0 },
  { von: "F-Dur", nach: "B-Dur", index: 1 },
  { von: "B-Dur", nach: "Es-Dur", index: 2 },
  { von: "Es-Dur", nach: "As-Dur", index: 3 },
];

function reihenfolgeAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const art = z.pick(["kreuz", "b"] as const);
  const eigene = art === "kreuz" ? KREUZE : BES;
  const andere = art === "kreuz" ? BES : KREUZE;
  const wort = art === "kreuz" ? "Kreuz" : "♭";
  const alleSchritte = art === "kreuz" ? KREUZ_SCHRITTE : B_SCHRITTE;
  // Stufe 1: die ersten beiden Zeichen, auch von C-Dur aus; Stufe 2: die ersten drei und was bei G, D, F, B dazukommt;
  // Stufe 3: das 3. und 4. Zeichen und die Schritte, die vorher nicht vorkamen
  const schritte = stufe === 3 ? alleSchritte.slice(2) : stufe === 2 ? alleSchritte.slice(1, 3) : alleSchritte.slice(0, 2);
  const grenze = stufe === 1 ? 2 : stufe === 2 ? 3 : 4;
  const frageArt = z.pick(["platz", "nachbar", "dazu"] as const);
  const schritt = frageArt === "dazu" ? z.pick(schritte) : undefined;
  const index = schritt ? schritt.index : stufe === 3 ? z.int(2, 3) : z.int(0, grenze - 1);
  const richtig = eigene[index];
  // Bei „Welches Vorzeichen fehlt?“ steht ein Nachbar schon im Reiz: Er ist kein Ablenker, dafür kommen weitere Zeichen der Reihe infrage
  const nachbarNach = frageArt === "nachbar" && !schritt && index >= 1 && (index + 1 >= grenze || z.next() < 0.5);
  const nachbarIndex = nachbarNach ? index - 1 : index + 1;
  const quelle = eigene
    .slice(0, frageArt === "nachbar" && !schritt ? Math.max(grenze, 4) : grenze)
    .map((n, i) => ({ n, i }))
    .filter(({ i }) => i !== index && !(frageArt === "nachbar" && !schritt && i === nachbarIndex));
  // Ab vier Zeichen und bei der Nachbar-Frage nur zwei der übrigen Zeichen als Ablenker, damit es höchstens vier Optionen gibt
  const gewaehlt = stufe === 3 || (frageArt === "nachbar" && !schritt) ? z.auswahl(quelle, 2) : quelle;
  const falsche: Falsch[] = gewaehlt.map(({ n, i }) => ({
    text: n,
    hinweis: i < index ? `Dieses ${wort} kommt schon früher in der Reihe${schritt ? `, und ${schritt.von} hat dieses Vorzeichen schon` : ""}.` : `Dieses ${wort} kommt erst später in der Reihe.`,
    fehlercode: i < index ? "reihenfolge-zu-frueh" : "reihenfolge-zu-spaet",
  }));
  // Die Art-Verwechslung darf mit keiner Option einen Zwilling bilden (gleicher Buchstabe wie dis/des oder gleiche Taste wie gis/as),
  // sonst zeigt das Paar auf die Lösung
  const TASTE: Record<string, number> = { fis: 6, cis: 1, gis: 8, dis: 3, ais: 10, b: 10, es: 3, as: 8, des: 1, ges: 6 };
  const eigeneOptionen = [richtig, ...gewaehlt.map(({ n }) => n)];
  const zwilling = (x: string) => eigeneOptionen.some((o) => o[0] === x[0] || TASTE[o] === TASTE[x]);
  const freieAndere = andere.slice(0, 4).filter((x) => !zwilling(x));
  const verwechselt = zwilling(andere[index]) && freieAndere.length > 0 ? z.pick(freieAndere) : andere[index];
  falsche.push({
    text: verwechselt,
    hinweis: schritt
      ? `${schritt.nach} hat ${art === "kreuz" ? "Kreuze, keine ♭" : "♭, keine Kreuze"}. Dieses Vorzeichen passt nicht dazu.`
      : `Das ist ${art === "kreuz" ? "ein ♭" : "ein Kreuz"}. Gefragt ist nach ${art === "kreuz" ? "Kreuzen" : "♭"}.`,
    fehlercode: "kreuz-b-verwechselt",
  });
  const platzReiz = `Das ${ORDINAL[index + 1].replace(/s$/, "")} ${wort}`;
  const nachbarReiz = (): string => {
    return `Reihe der ${art === "kreuz" ? "Kreuze" : "♭"}: ${nachbarNach ? `${eigene[index - 1]}, ?` : `?, ${eigene[index + 1]}`}`;
  };
  const { optionen, richtig: richtigId } = mischeOptionen(z, { text: richtig }, falsche);
  // Beispiel für die Merkregel: eine Tonart mit der passenden Zahl von Vorzeichen, die weder die gefragte noch eine genannte ist
  // und deren Grundton und letztes Vorzeichen nicht die Lösung sind
  const beispiele = (art === "kreuz" ? KREUZ_SCHRITTE : B_SCHRITTE)
    .map((x) => tonartDM(x.nach))
    .filter((x) => art === "kreuz" || x.vorzeichen.length >= 2);
  const verraet = (x: TonartDM) => nm({ ...x.grundton, oktave: 4 }) === richtig || vorzeichenNamenVon(x)[x.vorzeichen.length - 1] === richtig;
  const beispiel =
    beispiele.find((x) => !verraet(x) && x.name !== schritt?.nach && x.name !== schritt?.von) ?? beispiele.find((x) => !verraet(x)) ?? beispiele[beispiele.length - 1];
  const beispielLetztes = vorzeichenNamenVon(beispiel)[beispiel.vorzeichen.length - 1];
  const beispielText =
    art === "kreuz"
      ? `Merkregel: Das letzte ♯ einer Tonart liegt einen Halbton unter dem Grundton. Beispiel: ${beispiel.name} hat den Grundton ${nm({ ...beispiel.grundton, oktave: 4 })}, das letzte ♯ ist ${beispielLetztes}.`
      : `Merkregel: Bei Tonarten mit mehreren ♭ ist der Grundton das vorletzte ♭. Beispiel: ${beispiel.name} hat den Grundton ${nm({ ...beispiel.grundton, oktave: 4 })}, das letzte ♭ ist ${beispielLetztes}.`;
  return {
    id: REIHE_ID,
    seed,
    format: "S",
    ...kopf(TONART),
    titel: "Vorzeichen der Reihe nach",
    auftrag: schritt ? "Eine Tonart weiter: Welches Vorzeichen kommt neu dazu?" : frageArt === "nachbar" ? "Welches Vorzeichen fehlt in der Reihe?" : "Welches Vorzeichen ist gemeint?",
    reiz: { art: "text", text: schritt ? `Von ${schritt.von} zu ${schritt.nach}` : frageArt === "nachbar" ? nachbarReiz() : platzReiz },
    tipps: [
      "Die Vorzeichen kommen in jeder Tonart in derselben Reihenfolge dazu.",
      art === "kreuz" ? `Jede neue Tonart mit Kreuzen bekommt ein Kreuz mehr: G-Dur hat eins, D-Dur zwei.${schritt ? " Welche Kreuze hat die Tonart davor schon?" : ""}` : `Jede neue Tonart mit ♭ bekommt ein ♭ mehr: F-Dur hat eins, B-Dur zwei.${schritt ? " Welche ♭ hat die Tonart davor schon?" : ""}`,
      index >= 1
        ? `Die Reihe beginnt so: ${liste(eigene.slice(0, index))}, und dann? Das gesuchte Vorzeichen steht direkt dahinter.`
        : art === "b"
          ? "F-Dur hat genau ein ♭. Es steht in der Tonleiter an der Stelle, wo bei C-Dur das h steht."
          : beispielText,
    ],
    erklaerung: `Die ${art === "kreuz" ? "Kreuze" : "♭"} kommen in der Reihenfolge ${liste(eigene.slice(0, 4))} dazu. ${index + 1 === 1 ? "Das erste" : `Das ${index + 1}.`} ist ${richtig}.`,
    optionen,
    richtig: richtigId,
  };
}

// ---------------------------------------------------------------- Tonleiter in drei Schritten (Kette)

const KETTE_ID = "mu6-tonleiter-drei-schritte";
const KETTE_TONARTEN: Record<Level, readonly string[]> = {
  1: ["G-Dur", "F-Dur", "D-Dur", "A-Dur", "B-Dur", "Es-Dur"],
  2: ["G-Dur", "F-Dur", "D-Dur", "A-Dur", "B-Dur", "Es-Dur", "E-Dur"],
  3: ["G-Dur", "F-Dur", "D-Dur", "A-Dur", "B-Dur", "Es-Dur", "E-Dur", "As-Dur"],
};

const weissAb = (m: number) => {
  while (istSchwarz(m)) m--;
  return m;
};
const weissAuf = (m: number) => {
  while (istSchwarz(m)) m++;
  return m;
};

/** Eine Reihe von Stammtönen als Option: Namen mit Oktavstrichen, wahlweise als Notenbild */
function reihenOption(toene: readonly Ton[], schluessel: Schluessel, bild: boolean, extra: Omit<Falsch, "text" | "anzeige">): Falsch {
  const text = toene.map((t) => tonName(t)).join(" ");
  return { text, ...(bild ? { anzeige: { art: "noten", schluessel, toene: [...toene] } as Anzeige } : {}), ...extra };
}

/** Wie oft eine Wahl bleibt, bei der die richtige Reihe zur „Mitte“ der Optionen gehört (sonst wäre „nimm die Mitte“ zu oft richtig) */
const MITTE_ERLAUBT = 0.15;

/** Abstand zweier Reihen: Länge und Töne an verschiedenen Stellen */
const reihenAbstand = (x: readonly string[], y: readonly string[]) => Math.abs(x.length - y.length) + x.reduce((n, t, i) => n + (i < y.length && t !== y[i] ? 1 : 0), 0);

/** Trefferquote von „nimm die Mitte“ für die erste Reihe: 1 durch die Zahl der Reihen mit dem kleinsten Gesamtabstand, wenn sie dazugehört, sonst 0 */
function mitteAnteil(reihen: readonly (readonly string[])[]): number {
  const summen = reihen.map((x) => reihen.reduce((n, y) => n + reihenAbstand(x, y), 0));
  const min = Math.min(...summen);
  return summen[0] === min ? 1 / summen.filter((v) => v === min).length : 0;
}

/**
 * Stammtonreihen mit Fehlern, wie Kinder sie machen. Alle haben acht Töne und den richtigen Starton, damit schon der Auftrag
 * keine Reihe ausschließt: ein Buchstabe fehlt und ein anderer steht doppelt, die Reihe springt über einen Buchstaben, der
 * Oktavstrich wechselt zu früh oder zu spät, gar nicht oder der Grundton oben bleibt in der unteren Oktave.
 */
function reihenAblenker(z: Zufall, stamm: readonly Ton[], schluessel: Schluessel, bild: boolean): Falsch[] {
  // Der Hinweis zu Oktavfehlern nennt, woran das Kind die Oktave in dieser Darstellung erkennt: Notenbild, Großbuchstaben oder Striche
  const wo = bild ? "bild" : schluessel === "bass" ? "bass" : "striche";
  const OKT: Record<string, Record<string, string>> = {
    "oktave-zu-frueh": { bild: "Wo steigt die Reihe in die nächste Oktave? Prüfe, ob die Töne ohne Sprung Stufe für Stufe steigen.", bass: "Prüfe die Groß- und Kleinbuchstaben und die Striche: Wo wechselt die Reihe in die nächste Oktave?", striche: "Prüfe die Oktavstriche: Wo wechselt die Reihe in die nächste Oktave?" },
    "oktave-zu-spaet": { bild: "Wo steigt die Reihe in die nächste Oktave? Prüfe, ob die Töne ohne Sprung Stufe für Stufe steigen.", bass: "Prüfe die Groß- und Kleinbuchstaben und die Striche: Wo wechselt die Reihe in die nächste Oktave?", striche: "Prüfe die Oktavstriche: Wo wechselt die Reihe in die nächste Oktave?" },
    "oktave-nie-gewechselt": { bild: "Eine Tonleiter steigt acht Töne auf. Prüfe, ob die Töne ohne Sprung Stufe für Stufe steigen.", bass: "Eine Tonleiter steigt acht Töne auf. Prüfe die Groß- und Kleinbuchstaben und die Striche: Irgendwo muss die Oktave wechseln.", striche: "Eine Tonleiter steigt acht Töne auf. Prüfe die Oktavstriche: Irgendwo muss die Oktave wechseln." },
    "oktave-grundton-oben": { bild: "Der Grundton oben steht eine Oktave höher als unten. Prüfe den letzten Ton im Notenbild.", bass: "Der Grundton oben steht eine Oktave höher als unten. Prüfe die Schreibung des letzten Tons.", striche: "Der Grundton oben steht eine Oktave höher als unten. Prüfe den Strich am letzten Ton." },
  };
  const tief = (t: Ton, d: number): Ton => ({ ...t, oktave: t.oktave + d });
  const cI = stamm.findIndex((t, i) => i > 0 && t.stamm === "c");
  const kand: { reihe: Ton[]; hinweis: string; fehlercode: string }[] = [];
  // ein Buchstabe fehlt, der nächste steht doppelt
  const i = z.int(1, 6);
  kand.push({
    reihe: stamm.map((t, k) => (k === i ? stamm[i + 1] : t)),
    hinweis: "Gehe die Buchstaben dieser Reihe nacheinander durch. Ein Buchstabe steht doppelt, dafür fehlt ein anderer.",
    fehlercode: "buchstabe-doppelt",
  });
  // die Reihe springt über einen Buchstaben und endet zu hoch
  const j = z.int(2, 6);
  kand.push({
    reihe: stamm.map((t, k) => (k >= j ? ausDiatonisch(diatonisch(t) + 1) : t)),
    hinweis: "Gehe die Buchstaben dieser Reihe nacheinander durch. Irgendwo springt sie über einen Buchstaben.",
    fehlercode: "buchstabe-uebersprungen",
  });
  // Oktavstrich wechselt zu früh (schon beim Ton davor)
  if (cI >= 2) kand.push({ reihe: stamm.map((t, k) => (k >= cI - 1 ? tief(t, 1) : t)), hinweis: OKT["oktave-zu-frueh"][wo], fehlercode: "oktave-zu-frueh" });
  // und zu spät: das c bleibt in der unteren Oktave
  kand.push({ reihe: stamm.map((t, k) => (k === cI ? tief(t, -1) : t)), hinweis: OKT["oktave-zu-spaet"][wo], fehlercode: "oktave-zu-spaet" });
  // gar kein Oktavwechsel
  kand.push({ reihe: stamm.map((t) => ({ ...t, oktave: stamm[0].oktave })), hinweis: OKT["oktave-nie-gewechselt"][wo], fehlercode: "oktave-nie-gewechselt" });
  // nur der Grundton oben bleibt unten
  kand.push({ reihe: stamm.map((t, k) => (k === 7 ? tief(t, -1) : t)), hinweis: OKT["oktave-grundton-oben"][wo], fehlercode: "oktave-grundton-oben" });
  const namen = (r: readonly Ton[]) => r.map((t) => tonName(t));
  const richtigNamen = namen(stamm);
  const eindeutig = kand.filter((k, n) => namen(k.reihe).join(" ") !== richtigNamen.join(" ") && kand.findIndex((o) => namen(o.reihe).join(" ") === namen(k.reihe).join(" ")) === n);
  // drei verschiedene Fehlerarten; die richtige Reihe soll nicht „die Mitte“ der Optionen sein
  let wahl = z.auswahl(eindeutig, 3);
  for (let v = 0; v < 30; v++) {
    wahl = z.auswahl(eindeutig, 3);
    if (mitteAnteil([richtigNamen, ...wahl.map((w) => namen(w.reihe))]) === 0 || z.next() < MITTE_ERLAUBT) break;
  }
  return wahl.map((w) => reihenOption(w.reihe, schluessel, bild, { hinweis: w.hinweis, fehlercode: w.fehlercode }));
}

function ketteAufgabe(seed: number, stufe: Level): AufgabeC {
  const z = zufall(seed);
  const t = tonartDM(z.pick(KETTE_TONARTEN[stufe]));
  const schluessel: Schluessel = stufe === 3 && z.next() < 0.5 ? "bass" : "violin";
  const oktave = schluessel === "bass" ? (t.grundton.stamm === "c" || t.grundton.stamm === "d" ? 3 : 2) : 4;
  const toene = tonleiterVon(t, oktave);
  const stamm = toene.map((x): Ton => ({ ...x, vz: 0 }));
  // Stufe 1 immer als Notenbild: Namen mit c′ und c″ unterscheiden sich nur durch einen Strich
  const zufallBild = z.next() < 0.5;
  const bild = stufe === 1 || zufallBild;
  const reihen = mischeOptionen(z, reihenOption(stamm, schluessel, bild, {}), reihenAblenker(z, stamm, schluessel, bild));

  const grund = toene[0];
  const mitZeichen = grund.vz !== 0;
  const grundText = nm(grund);
  const gewechselt = toene.map((x, i) => (x.vz !== 0 ? `${tonName(stamm[i])} zu ${tonName(x)}` : "")).filter(Boolean);
  const m = toene.map(midi);
  const von = weissAb(Math.min(...m) - 1);
  const bis = weissAuf(Math.max(...m) + 1);
  const weisse = Array.from({ length: bis - von + 1 }, (_, i) => von + i).filter((x) => !istSchwarz(x));
  const klaviatur: Anzeige = { art: "klaviatur", von, bis, markiert: [], namen: weisse };

  const schritte: Schritt[] = [
    {
      format: "S",
      titel: "Stammtöne aufschreiben",
      auftrag: mitZeichen
        ? `Die Tonleiter beginnt auf ${grundText}. Stammtöne haben kein Vorzeichen: Bei ${grundText} zählt das ${stamm[0].stamm}. Welche Reihe zeigt die acht Stammtöne?`
        : `Die Tonleiter beginnt auf ${grundText}. Welche Reihe zeigt die acht Stammtöne dazu? Vorzeichen setzt du erst im dritten Schritt.`,
      tipps: [
        "Stammtöne sind Töne ohne Vorzeichen. Eine Tonleiter hat acht Töne, der Grundton steht oben noch einmal.",
        mitZeichen
          ? `Der Grundton hat ein Vorzeichen, aber Stammtöne haben keins: Es zählt nur der Buchstabe.${grund.stamm === "h" ? " Das b ist ein h mit ♭." : ""} Gehe von diesem Buchstaben aus durch die Reihe c d e f g a h.`
          : "Gehe von diesem Buchstaben aus durch die Reihe c d e f g a h. Nach dem h geht es mit c eine Oktave höher weiter.",
        `Der erste Ton ist ${tonName(stamm[0])}, der achte ist wieder ${stamm[0].stamm}, eine Oktave höher.`,
      ],
      erklaerung: `Von ${tonName(stamm[0])} aus folgen acht Stammtöne: ${stamm.map((x) => tonName(x)).join(", ")}. Jeder Buchstabe kommt einmal vor, nur der erste steht oben noch einmal.${mitZeichen ? ` Der Ton ${grundText} ist der Stammton ${stamm[0].stamm} mit einem Vorzeichen.` : ""}`,
      optionen: reihen.optionen,
      richtig: reihen.richtig,
    },
    {
      format: "H",
      titel: "Halbtonschritte markieren",
      auftrag: "Markiere die zwei Halbtonschritte der Dur-Tonleiter. Tippe dazu auf die Stelle zwischen zwei Noten.",
      schluessel,
      toene: stamm,
      halbtoene: [2, 6],
      tipps: [
        "Eine Dur-Tonleiter hat sieben Schritte. Zwei davon sind Halbtonschritte, alle anderen sind Ganztonschritte.",
        "In jeder Dur-Tonleiter liegen die Halbtonschritte an denselben Stellen, auch wenn sie nicht auf c beginnt. Wo e und f oder h und c stehen, ist dafür nicht wichtig.",
        "Nummeriere die Töne von 1 bis 8. Die Halbtonschritte liegen zwischen dem 3. und 4. Ton und zwischen dem 7. und 8. Ton.",
      ],
      erklaerung: "Die Halbtonschritte liegen zwischen Ton 3 und 4 und zwischen Ton 7 und 8. Alle anderen Schritte sind Ganztonschritte. Das gilt in jeder Dur-Tonleiter.",
    },
    {
      format: "V",
      titel: "Vorzeichen setzen",
      auftrag: "Prüfe jeden Schritt mit der Klaviatur. Tippe die Noten an, die ein ♯ oder ♭ brauchen, und prüfe dann.",
      reiz: klaviatur,
      schluessel,
      toene: stamm,
      ziel: toene.map((x) => x.vz),
      tipps: [
        "Vergleiche jeden Schritt auf der Klaviatur: Zwischen Ton 3 und 4 und zwischen Ton 7 und 8 muss ein Halbtonschritt liegen, sonst ein Ganztonschritt.",
        "Ein ♯ erhöht den Ton um einen Halbton, ein ♭ erniedrigt ihn. Tippe eine Note mehrmals an, dann wechseln ♯, ♭ und kein Zeichen.",
        `${grossAnfang(t.name)} hat ${zahlZeichen(t.art, t.vorzeichen.length)}. Welche Töne der Reihe sind davon betroffen?`,
      ],
      erklaerung: `In ${t.name} ${gewechselt.length === 1 ? "wird" : "werden"} ${liste(gewechselt)}. So liegen die Halbtonschritte an den richtigen Stellen.`,
    },
  ];
  return {
    id: KETTE_ID,
    seed,
    format: "C",
    ...kopf(BILDEN),
    titel: "Tonleiter in drei Schritten",
    auftrag: `Bilde die ${t.name}-Tonleiter in drei Schritten.`,
    tipps: [
      "Die Tonleiter entsteht in drei Schritten: Stammtöne aufschreiben, die zwei Halbtonschritte markieren, Vorzeichen setzen.",
      "Die Halbtonschritte einer Dur-Tonleiter liegen zwischen Ton 3 und 4 und zwischen Ton 7 und 8. Alle anderen Schritte sind Ganztonschritte.",
      "Die Klaviatur zeigt, ob ein Schritt ein Halbton oder ein Ganzton ist und ob ein Vorzeichen nötig ist.",
    ],
    erklaerung: `Die ${t.name}-Tonleiter heißt ${toene.map(nm).join(" ")}.`,
    schritte,
    inhalt: t.name,
    // Lösungsweg: die fertige Tonleiter im Notenbild und ihre Tasten
    loesungsbild: [{ art: "noten", schluessel, toene } as Anzeige, { ...klaviatur, markiert: [...new Set(m)] }],
  };
}

// ---------------------------------------------------------------- Einträge

const SCHRITT_STUFEN = { 1: "Nur C-Dur im Violinschlüssel.", 2: "Dazu G-Dur und F-Dur.", 3: "Alle Tonarten bis vier Vorzeichen." } as const;

export const JG6_2_EINTRAEGE: Katalogeintrag[] = [
  eintrag(AUFBAU, { id: "mu6-dur-schritt", format: "S", titel: "Schritte der Tonleiter", beschreibung: "Bestimmen, ob ein Schritt in einer Dur-Tonleiter ein Halbton oder ein Ganzton ist.", stufen: SCHRITT_STUFEN, generator: schrittAufgabe }),
  eintrag(AUFBAU, {
    id: "mu6-dur-aufbau",
    format: "S",
    titel: "Der Bauplan von Dur",
    beschreibung: "Den Bauplan der Dur-Tonleiter mit Halbton- und Ganztonschritten kennen.",
    stufen: { 1: "Halbtonstellen an der C-Dur-Klaviatur finden.", 2: "Die Schrittfolge wählen und ergänzen.", 3: "Den Halbton in einer anderen Dur-Tonleiter im Notenbild finden." },
    generator: aufbauAufgabe,
  }),
  eintrag(BILDEN, {
    id: KETTE_ID,
    format: "C",
    titel: "Tonleiter in drei Schritten",
    beschreibung: "Eine Dur-Tonleiter Schritt für Schritt bilden: Stammtöne aufschreiben, Halbtonschritte markieren, Vorzeichen setzen.",
    stufen: { 1: "G-, F-, D-, A-, B- und Es-Dur.", 2: "Dazu E-Dur.", 3: "Dazu As-Dur, auch im Bassschlüssel." },
    generator: ketteAufgabe,
  }),
  eintrag(BILDEN, {
    id: "mu6-tonleiter-fehlender-ton",
    format: "S",
    titel: "Die Lücke in der Tonleiter",
    beschreibung: "Den fehlenden Ton einer Dur-Tonleiter mit der richtigen Schreibweise finden.",
    stufen: { 1: "G-, F-, D- und B-Dur: ein Ton fehlt in der Reihe der Namen.", 2: "Dazu A-Dur, die Reihe als Notenbild.", 3: "Zwei Töne fehlen, bis vier Vorzeichen." },
    generator: fehlenderTonAufgabe,
  }),
  eintrag(BILDEN, {
    id: "mu6-tonleiter-taste",
    format: "K",
    titel: "Die Tonleiter auf der Klaviatur",
    beschreibung: "Fehlende Tasten einer Dur-Tonleiter auf der Klaviatur tippen.",
    stufen: { 1: "Eine Taste fehlt (G-, F- und D-Dur).", 2: "Zwei Tasten fehlen, der Reihe nach tippen.", 3: "Die ganze Tonleiter tippen, auch von oben nach unten." },
    generator: tasteAufgabe,
  }),
  eintrag(BILDEN, {
    id: "mu6-tonleiter-pruefen",
    format: "S",
    titel: "Welche Tonfolge stimmt?",
    beschreibung: "Die richtig geschriebene Dur-Tonleiter unter ähnlichen Tonfolgen erkennen.",
    stufen: { 1: "G-, F-, D- und B-Dur.", 2: "Dazu A-Dur.", 3: "Dazu Es-Dur, E-Dur und As-Dur." },
    generator: pruefenAufgabe,
  }),
  eintrag(BILDEN, {
    id: "mu6-tonleiter-fehler",
    format: "S",
    titel: "Der falsche Ton",
    beschreibung: "In einer Dur-Tonleiter den Ton finden, der nicht stimmt.",
    stufen: { 1: "Ein Vorzeichen fehlt oder ist zu viel, die Tonleiter als Namen.", 2: "Dasselbe als Notenbild.", 3: "Auch falsch geschriebene Töne, bis vier Vorzeichen." },
    generator: tonleiterFehlerAufgabe,
  }),
  eintrag(BILDEN, {
    id: "mu6-tonleiter-stufe-setzen",
    format: "N",
    titel: "Eine Stufe der Tonleiter setzen",
    beschreibung: "Eine Stufe einer Dur-Tonleiter mit ihrem Vorzeichen ins Notensystem setzen.",
    stufen: { 1: "G-, F-, D- und B-Dur, meist Stufen mit Vorzeichen, nur der Name zählt.", 2: "Dazu B-Dur und A-Dur, auch Stufen ohne Vorzeichen.", 3: "Bis vier Vorzeichen, auch im Bassschlüssel, mit genauer Oktave." },
    generator: stufeSetzenAufgabe,
  }),
  eintrag(TONART, { id: "mu6-tonart-vorzeichen", format: "S", titel: "Tonarten und ihre Vorzeichen", beschreibung: "Zu einer Dur-Tonart die Vorzeichen und zu Vorzeichen die Dur-Tonart finden.", stufen: { 1: "Zur Tonart die Vorzeichen: C-, G-, F-, D-, B- und A-Dur.", 2: "Zu Vorzeichen mit Namen die Tonart.", 3: "Zu Art und Zahl der Vorzeichen die Tonart, bis vier Vorzeichen." }, generator: vorzeichenAufgabe }),
  eintrag(TONART, {
    id: "mu6-tonart-vorzeichnung",
    format: "S",
    titel: "Vorzeichen im Notensystem",
    beschreibung: "Die Vorzeichen im Notensystem lesen und zu einer Dur-Tonart passend wählen.",
    stufen: { 1: "Vom Notensystem zur Tonart (Violinschlüssel).", 2: "Von der Tonart zum Notensystem.", 3: "Beide Richtungen, auch im Bassschlüssel, bis vier Vorzeichen." },
    generator: vorzeichnungAufgabe,
  }),
  eintrag(TONART, {
    id: "mu6-tonart-zuordnen",
    format: "Z",
    titel: "Tonart und Vorzeichen zuordnen",
    beschreibung: "Dur-Tonarten ihren Vorzeichen zuordnen.",
    stufen: { 1: "Drei Tonarten, eine Karte ist übrig.", 2: "Vier Tonarten bis vier Vorzeichen, eine Karte ist übrig.", 3: "Vier Tonarten, auch C-Dur, eine Karte ist übrig." },
    generator: zuordnenNamen,
  }),
  eintrag(TONART, {
    id: "mu6-tonart-zuordnen-bild",
    format: "Z",
    titel: "Tonart und Vorzeichnung zuordnen",
    beschreibung: "Dur-Tonarten ihrer Vorzeichnung im Notensystem zuordnen.",
    stufen: { 1: "Drei Tonarten, eine Karte ist übrig.", 2: "Vier Tonarten bis vier Vorzeichen, eine Karte ist übrig.", 3: "Vier Tonarten, auch im Bassschlüssel, eine Karte ist übrig." },
    generator: zuordnenBild,
  }),
  eintrag(TONART, { id: "mu6-vorzeichen-reihenfolge", format: "S", titel: "Vorzeichen der Reihe nach", beschreibung: "Die Reihenfolge der Kreuze und der ♭ kennen.", stufen: { 1: "Das erste und zweite Kreuz und ♭, auch von C-Dur und G-Dur oder F-Dur aus.", 2: "Auch das dritte und was von Tonart zu Tonart dazukommt.", 3: "Das dritte und vierte Vorzeichen, bis As-Dur und E-Dur." }, generator: reihenfolgeAufgabe }),
];
