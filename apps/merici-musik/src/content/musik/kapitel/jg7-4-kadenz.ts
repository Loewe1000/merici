/**
 * Jahrgang 7, Kapitel 4 „Hauptdreiklänge und Kadenz“: Tonika, Subdominante, Dominante, volle Kadenz T, S, D, T und Begleitung.
 * Tonarten je Stufe: 1 = C, G, F; 2 = dazu D und B; 3 = dazu A und Es (die sieben Tonarten bis drei Vorzeichen aus Jg. 6).
 * E-Dur (Dominante von A-Dur) und As-Dur (Subdominante von Es-Dur) kommen nur als Akkord vor, nie als Tonart.
 * Übungs-ids stehen als String-Literal in dieser Datei (der Selbsttest ordnet so zu).
 */
import { midi, type Schluessel, type Ton } from "@schule/noten/src/tonhoehe";
import {
  NOTENBILD_MENGE,
  ablenkerPool,
  akkordName,
  dreiklangLage,
  fremdDur,
  hauptdreiklang,
  kadenz,
  stufendreiklang,
  STUFEN_FUNKTION,
  type Akkord,
  type Funktion,
  type DreiklangId,
} from "@schule/noten/src/akkord";
import { TONARTEN, tonartVon, tonleiterVon, vorzeichenNamen, type Tonart } from "@schule/noten/src/tonleiter";
import type { Level } from "../../types";
import type { AufgabeK, AufgabeS, FalschTaste } from "../aufgaben";
import type { Katalogeintrag } from "../katalog";
import { zufall } from "../zufall";
import {
  akkordAnzeige,
  ausgewaehlteDreiklaenge,
  ausgewogen,
  bSatz,
  dkName,
  endung,
  ersteTexte,
  halbtoeneText,
  lageLesbar,
  liste,
  nm,
  tastenFensterFrei,
  waehleTonAblenker,
  type DkKandidat,
  type Falsch,
  type TonKand,
} from "./dreiklang-hilfen";
import { eintrag, kopf, mischeOptionen, orientierung } from "./hilfen";

export const ORT_FUNKTIONEN = "jg7-4-1";
export const ORT_KADENZ = "jg7-4-2";

const TONARTEN_STUFE: Record<Level, readonly string[]> = {
  1: ["C-Dur", "G-Dur", "F-Dur"],
  2: ["C-Dur", "G-Dur", "F-Dur", "D-Dur", "B-Dur"],
  3: ["C-Dur", "G-Dur", "F-Dur", "D-Dur", "B-Dur", "A-Dur", "Es-Dur"],
};
const tonartenVon = (stufe: Level): Tonart[] => TONARTEN_STUFE[stufe].map(tonartVon);
const WORT: Record<Funktion, string> = { T: "Tonika", S: "Subdominante", D: "Dominante" };
const FUNKTIONEN: readonly Funktion[] = ["T", "S", "D"];
const idVon = (a: Akkord): DreiklangId => ({ grundton: a.grundton, art: a.art });
const vzText = (t: Tonart) => (t.vorzeichen.length ? `Die Vorzeichen der Tonart sind ${liste(vorzeichenNamen(t))}.` : "Die Tonart hat keine Vorzeichen.");
const ordinal = (n: number) => `${n}.`;
const grundtonDe = (a: Akkord) => nm(a.grundton);
const symbole = (akk: readonly Akkord[]) => akk.map((a) => a.symbol).join(", ");

/** Ton, dessen Name nur den Stammton nennt (für die Ablenker „Vorzeichen übersehen“) */
const OHNE_VZ = (a: Akkord) => nm({ stamm: a.grundton.stamm, vz: 0 });

/** Lage einer Folge von Tönen im Notensystem (Position −4 bis 12): erste Oktavlage, in der alle passen */
function lageFuer(baue: (oktave: number) => Ton[] | undefined, schluessel: Schluessel): Ton[] | null {
  const standard = schluessel === "violin" ? 4 : 3;
  for (const oktave of [standard, standard - 1]) {
    const toene = baue(oktave);
    if (!toene) continue;
    if (lageLesbar(toene, schluessel)) return toene;
  }
  return null;
}

/** Jeden Ton in die Oktave legen, in der er dem vorigen am nächsten liegt (keine Sprünge über eine Quarte hinaus, wo es sich vermeiden lässt) */
function glaetten(toene: readonly Ton[]): Ton[] {
  const aus: Ton[] = [toene[0]];
  for (let i = 1; i < toene.length; i++) {
    const t = toene[i];
    const v = midi(aus[i - 1]);
    let beste = t;
    for (const o of [t.oktave - 1, t.oktave, t.oktave + 1]) {
      const k: Ton = { ...t, oktave: o };
      if (Math.abs(midi(k) - v) < Math.abs(midi(beste) - v)) beste = k;
    }
    aus.push(beste);
  }
  return aus;
}

const hauptakkord = (t: Tonart, f: Funktion, oktave = 4) => hauptdreiklang(t, f, oktave);

// ---------------------------------------------------------------- 4.1 Tonika, Subdominante, Dominante

const STUFEN_ID = "mu7-hd-stufen";

/** Weitere Stufen für „Auf welchem Ton steht …?“ (nie der Grundton einer Hauptfunktion); gewählt wird so, dass die Lösung nicht zwischen zwei Nachbarstufen steht */
const STUFEN_RUECKFALL: readonly number[] = [2, 3, 6, 7];

const HD_T1 = "Die drei Hauptdreiklänge stehen auf der 1., 4. und 5. Stufe der Tonleiter: Tonika, Subdominante, Dominante.";
const HD_T2 = "Schreibe die Tonleiter vom Grundton der Tonart aus auf und zähle die Stufen. Beachte die Vorzeichen der Tonart.";

function stufenAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const t = z.pick(tonartenVon(stufe));
  const wunsch: Schluessel = z.pick(["violin", "bass"] as const);
  const mitNoten = stufe < 3;
  // Bassschlüssel nur, wenn die Tonleiter dort lesbar liegt (sonst zwei Oktaven zu hoch, viele Hilfslinien): sonst Violinschlüssel
  const baum = (o: number) => tonleiterVon(t, o);
  const imBass = wunsch === "bass" ? lageFuer(baum, "bass") : null;
  const schluessel: Schluessel = imBass ? "bass" : "violin";
  const toene = imBass ?? lageFuer(baum, "violin") ?? tonleiterVon(t, 4);
  const reizNoten = { art: "noten" as const, schluessel, toene, ...(stufe === 1 ? { beschriftung: toene.map((_, i) => String(i + 1)) } : {}) };
  const alle = FUNKTIONEN.map((f) => hauptakkord(t, f));
  const von = (f: Funktion) => alle[FUNKTIONEN.indexOf(f)];
  const richtungA = z.int(0, 4) < 2;
  const bSatzHaupt = (a: Akkord) => bSatz(idVon(a));

  if (richtungA) {
    const f = z.pick(["S", "D"] as const);
    const loesung = von(f);
    const andere = von(f === "S" ? "D" : "S");
    const ton = (a: Akkord) => nm(a.grundton);
    const vz = loesung.grundton.vz !== 0
      ? loesung.grundton.stamm === "h"
        ? { text: "h", hinweis: `h ist der Ton ohne Vorzeichen, b ist der Ton einen Halbton darunter. Prüfe in der Tonleiter von ${t.name}, welcher der beiden vorkommt.`, fehlercode: "b-h-verwechselt" }
        : { text: OHNE_VZ(loesung), hinweis: `${OHNE_VZ(loesung)} steht in der Tonleiter von ${t.name} nicht ohne Vorzeichen. Prüfe die Vorzeichen der Tonart.`, fehlercode: "vorzeichen-uebersehen" }
      : undefined;
    const fA: Funktion = f === "S" ? "D" : "S";
    // Ein Ton außerhalb der Tonleiter mit derselben Endung wie die Lösung (as neben es in B-Dur), damit die Endung nichts verrät
    const fremd = STUFEN_RUECKFALL.map((k) => toene[k - 1]).flatMap((x): TonKand[] => {
      const e = endung(loesung.grundton);
      if (!e || x.vz !== 0) return [];
      const y = { stamm: x.stamm, vz: e === "is" ? (1 as const) : (-1 as const) };
      if (["ces", "fes", "eis", "his"].includes(nm(y))) return [];
      return [{ text: nm(y), ton: y, hinweis: `${nm(y)} kommt in der Tonleiter von ${t.name} nicht vor. Prüfe die Vorzeichen der Tonart.`, fehlercode: "vorzeichen-der-tonart-uebersehen" }];
    });
    const kand: (TonKand | undefined)[] = [
      { text: ton(andere), ton: andere.grundton, hinweis: `${ton(andere)} ist der Grundton der ${WORT[fA]}. Prüfe, auf welcher Stufe die ${WORT[f]} steht.`, fehlercode: "s-d-vertauscht" },
      { text: ton(von("T")), ton: von("T").grundton, hinweis: `${ton(von("T"))} ist der Grundton der Tonart, darauf steht die Tonika. Zähle von dort aus Stufe für Stufe weiter.`, fehlercode: "tonika-statt-s-d" },
      vz && { ...vz, ton: { stamm: loesung.grundton.stamm, vz: 0 } },
      ...STUFEN_RUECKFALL.map((k) => ({ text: nm(toene[k - 1]), ton: toene[k - 1], hinweis: `Zähle in ${t.name} noch einmal Stufe für Stufe. Der Grundton der Tonart ist die 1. Stufe.`, fehlercode: "stufe-falsch-gezaehlt" })),
      ...fremd,
    ];
    const { optionen, richtig } = mischeOptionen(z, { text: ton(loesung) }, waehleTonAblenker(z, loesung.grundton, kand));
    const n = STUFEN_FUNKTION[f];
    return {
      id: STUFEN_ID,
      seed,
      format: "S",
      ...kopf(ORT_FUNKTIONEN),
      titel: "Die Grundtöne der Hauptdreiklänge",
      auftrag: `Auf welchem Ton steht die ${WORT[f]}?`,
      tipps: [HD_T1, HD_T2, `In ${t.name} zählst du bis zur ${ordinal(n)} Stufe. ${vzText(t)}`],
      erklaerung: `In ${t.name} steht die ${WORT[f]} auf der ${ordinal(n)} Stufe, das ist der Ton ${ton(loesung)}. Der Dreiklang heißt ${loesung.name}. Die Subdominante liegt eine Quinte unter der Tonika, die Dominante eine Quinte darüber.${bSatzHaupt(loesung)}`,
      reiz: mitNoten ? reizNoten : { art: "text", text: t.name },
      optionen,
      richtig,
    };
  }

  const f = z.pick(FUNKTIONEN);
  const akk = von(f);
  const ton = nm(akk.grundton);
  const falsche: Falsch[] = FUNKTIONEN.filter((g) => g !== f).map((g) => {
    const hinweis = `Die ${WORT[g]} von ${t.name} steht auf ${nm(von(g).grundton)}, der Dreiklang hier auf ${ton}. Zähle die Stufen noch einmal.`;
    if (f === "T") return { text: WORT[g], hinweis, fehlercode: "tonika-nicht-erkannt" };
    return g === "T" ? { text: WORT[g], hinweis, fehlercode: "tonika-statt-s-d" } : { text: WORT[g], hinweis, fehlercode: "s-d-vertauscht" };
  });
  const { optionen, richtig } = mischeOptionen(z, { text: WORT[f] }, falsche);
  const n = STUFEN_FUNKTION[f];
  return {
    id: STUFEN_ID,
    seed,
    format: "S",
    ...kopf(ORT_FUNKTIONEN),
    titel: "Die Grundtöne der Hauptdreiklänge",
    auftrag: `Welche Funktion hat der Dreiklang auf dem Ton ${ton}?`,
    tipps: [HD_T1, HD_T2, `In ${t.name} beginnt die Tonleiter auf ${nm(t.grundton)}. Zähle Stufe für Stufe bis zum Ton ${ton}. ${vzText(t)}`],
    erklaerung:
      f === "T"
        ? `In ${t.name} beginnt die Tonleiter auf ${ton}. Der Dreiklang auf der 1. Stufe ist die Tonika: ${akk.name}.${bSatzHaupt(akk)}`
        : `In ${t.name} ist ${ton} die ${ordinal(n)} Stufe, der Dreiklang darauf ist die ${WORT[f]}: ${akk.name}. Die Subdominante liegt eine Quinte unter der Tonika, die Dominante eine Quinte darüber.${bSatzHaupt(akk)}`,
    reiz: mitNoten ? reizNoten : { art: "text", text: `Tonart ${t.name}, Dreiklang auf ${ton}` },
    optionen,
    richtig,
  };
}

// ---------------------------------------------------------------- Hauptdreiklänge auf der Klaviatur (K)

const BILDEN_ID = "mu7-hd-bilden";

function hdBildenFalsch(t: Tonart, akk: Akkord, rolle: 0 | 1 | 2, von: number, bis: number, vorgabe: readonly number[]): FalschTaste[] {
  const ziel = akk.toene[rolle];
  const m = midi(ziel);
  const liste: FalschTaste[] = [];
  const dazu = (taste: number, fehlercode: string, hinweis: string) => {
    if (taste < von || taste > bis || taste === m || vorgabe.includes(taste) || liste.some((f) => f.taste === taste)) return;
    liste.push({ taste, fehlercode, hinweis });
  };
  const abstand = (taste: number) =>
    rolle === 0
      ? `Von deiner Taste bis ${nm(akk.toene[1])} sind es ${halbtoeneText(midi(akk.toene[1]) - taste)}. Wie viele braucht die Terz eines Hauptdreiklangs?`
      : `Von ${nm(akk.toene[0])} bis zu deiner Taste sind es ${halbtoeneText(taste - midi(akk.toene[0]))}. ${rolle === 1 ? "Wie viele braucht die Terz eines Hauptdreiklangs?" : "Wie viele braucht die Quinte?"}`;
  if (ziel.vz !== 0) dazu(m - ziel.vz, "vorzeichen-der-tonart-uebersehen", `Deine Taste ist ${nm({ stamm: ziel.stamm, vz: 0 })}. Welche Töne sind in ${t.name} erhöht oder erniedrigt?`);
  if (rolle === 1) dazu(m - 1, "dur-moll-vertauscht", abstand(m - 1));
  if (rolle === 2) for (const r of [1, -1]) dazu(m + r, "quinte-halbton-falsch", abstand(m + r));
  if (rolle === 0) {
    dazu(m + 1, "dur-moll-vertauscht", abstand(m + 1));
    dazu(midi(akk.toene[1]) + 7, "rolle-falsch", "Diese Taste liegt über den markierten Tönen. Bestimme zuerst, welche Rolle die markierten Tasten im Dreiklang haben.");
  }
  // Nachbartasten: eigener Halbton-Hinweis statt der allgemeinen Rückmeldung, die die Lage der gesuchten Taste beschreibt
  for (const r of [1, -1, 2, -2]) dazu(m + r, "nachbar-halbton-falsch", abstand(m + r));
  for (const r of [12, -12]) dazu(m + r, "oktave", "Der Dreiklang steht eng in Grundstellung. Deine Taste liegt eine Oktave von dem Platz entfernt, an den sie gehört.");
  return liste;
}

function hdBildenAufgabe(seed: number, stufe: Level): AufgabeK {
  const z = zufall(seed);
  const t = z.pick(tonartenVon(stufe));
  const f = z.pick(["S", "D", "S", "D", "T"] as const);
  const rolle = (stufe === 3 ? z.int(0, 2) : z.int(1, 2)) as 0 | 1 | 2;
  const oktave = z.pick([3, 4]);
  const akk = hauptakkord(t, f, oktave);
  const { von, bis } = tastenFensterFrei(z, akk.toene.map(midi));
  const ziel = akk.toene[rolle];
  const vorgabe = akk.toene.filter((_, i) => i !== rolle).map(midi);
  const halb = rolle === 0 ? midi(akk.toene[1]) - midi(akk.toene[0]) : midi(ziel) - midi(akk.toene[0]);
  const wer = ["der Grundton", "die Terz", "die Quinte"][rolle];
  const [g, tz, q] = akk.toene.map(nm);
  const n = rolle === 0 ? 4 : rolle === 1 ? 4 : 7;
  return {
    id: BILDEN_ID,
    seed,
    format: "K",
    ...kopf(ORT_FUNKTIONEN),
    titel: "Hauptdreiklänge auf der Klaviatur",
    auftrag: "Tippe die fehlende Taste. Der Dreiklang steht eng in Grundstellung.",
    tipps: [
      "Die Hauptdreiklänge sind Dur-Dreiklänge auf der 1., 4. und 5. Stufe der Tonart.",
      "Finde zuerst den Grundton der Funktion, dann die Terz (4 Halbtöne) und die Quinte (7 Halbtöne).",
      `${f === "T" ? `Die Tonika steht auf dem ersten Ton der Tonart, auf ${nm(t.grundton)}, und heißt ${akk.name}.` : `Die ${WORT[f]} von ${t.name} heißt ${akk.name}.`} ${
        rolle === 0 ? `Dir fehlt der Grundton: Zähle von der tieferen markierten Taste aus ${n} Tasten nach links.` : `Dir fehlt ${wer}: Zähle von ${g} aus ${n} Tasten nach rechts.`
      }`,
    ],
    erklaerung: `${WORT[f]} in ${t.name} ist ${akk.name}: ${g}, ${tz}, ${q}. Die gesuchte Taste ist ${nm(ziel)}. ${rolle === 0 ? `Von ${nm(ziel)} bis ${tz} sind es ${halb} Halbtöne.` : `Von ${g} aus sind es ${halb} Halbtöne.`}${bSatz(idVon(akk))}`,
    reiz: { art: "text", text: rolle === 0 && stufe === 3 ? `${WORT[f]} in ${t.name}, Terz und Quinte sind markiert` : `${WORT[f]} in ${t.name}` },
    von,
    bis,
    ziel: midi(ziel),
    zielTon: ziel,
    vorgabe,
    namen: orientierung(von, bis, [midi(ziel), ...vorgabe]),
    falsch: hdBildenFalsch(t, akk, rolle, von, bis, vorgabe),
  };
}

// ---------------------------------------------------------------- Welche Funktion hat der Dreiklang?

const FUNKTION_ID = "mu7-hd-funktion";
const KEINER = "keine von ihnen";

interface Fall {
  akk: Akkord;
  /** Lösung: Funktion oder „keiner“ */
  loesung: Funktion | "keiner";
  art: "haupt" | "moll" | "fremd";
  /** Stufe des Grundtons in der Tonleiter */
  stufe: number;
}

function funktionAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const t = z.pick(tonartenVon(stufe));
  const schluessel: Schluessel = z.pick(["violin", "bass"] as const);
  const erlaubt = (a: Akkord | undefined): a is Akkord => !!a && NOTENBILD_MENGE.some((d) => dkName(d) === a.name);
  const haupt = (): Fall[] => FUNKTIONEN.map((f) => ({ akk: hauptakkord(t, f), loesung: f, art: "haupt" as const, stufe: STUFEN_FUNKTION[f] }));
  const moll = (): Fall[] => ([2, 3, 6] as const).map((s) => ({ akk: stufendreiklang(t, s), loesung: "keiner" as const, art: "moll" as const, stufe: s }));
  const fremd = (): Fall[] => ([2, 3, 6] as const).flatMap((s) => (erlaubt(fremdDur(t, s)) ? [{ akk: fremdDur(t, s)!, loesung: "keiner" as const, art: "fremd" as const, stufe: s }] : []));
  const r = z.next();
  const reihenfolge: Fall[][] = stufe < 3 || r < 0.75 ? [haupt()] : r < 0.9 ? [moll(), haupt()] : [fremd(), haupt()];
  let gewaehlt: { fall: Fall; toene: Ton[] } | undefined;
  for (const gruppe of reihenfolge) {
    for (const fall of z.mischen(gruppe)) {
      const toene = dreiklangLage(fall.akk.grundton, fall.akk.art, 0, schluessel);
      if (toene && lageLesbar(toene, schluessel)) { gewaehlt = { fall, toene }; break; }
    }
    if (gewaehlt) break;
  }
  if (!gewaehlt) throw new Error("Keine Aufgabe gefunden");
  const { fall, toene } = gewaehlt;
  const { akk, loesung } = fall;
  const texte = [...FUNKTIONEN.map((f) => WORT[f]), ...(stufe === 3 ? [KEINER] : [])];
  const wort = loesung === "keiner" ? KEINER : WORT[loesung];
  const grund = grundtonDe(akk);
  const skala = new Set(tonleiterVon(t, 4).map((x) => ((midi(x) % 12) + 12) % 12));
  const fremdTon = akk.toene.find((x) => !skala.has(((midi(x) % 12) + 12) % 12));
  const falsche: Falsch[] = texte
    .filter((x) => x !== wort)
    .map((x) => {
      if (x === KEINER) {
        const hinweis = `Zähle in ${t.name} vom Grundton der Tonart bis zum Grundton des Dreiklangs. Prüfe, ob diese Stufe zu einem Hauptdreiklang gehört.`;
        return { text: x, hinweis, fehlercode: "hauptdreiklang-uebersehen" };
      }
      const g = x as string;
      const f = FUNKTIONEN.find((k) => WORT[k] === g)!;
      const sym = hauptakkord(t, f).symbol;
      const hinweis = `Die ${g} von ${t.name} ist ${sym}. Vergleiche ihren Grundton ${nm(hauptakkord(t, f).grundton)} mit dem Grundton ${grund} des Dreiklangs.`;
      if (loesung === "keiner") return { text: x, hinweis, fehlercode: fall.art === "moll" ? "moll-als-hauptdreiklang" : "fremd-dur-als-hauptdreiklang" };
      if (loesung === "T") return { text: x, hinweis, fehlercode: "tonika-verwechselt" };
      if (x === WORT.T) return { text: x, hinweis, fehlercode: "tonika-statt-s-d" };
      return { text: x, hinweis, fehlercode: "s-d-vertauscht" };
    });
  const { optionen, richtig } = mischeOptionen(z, { text: wort }, falsche);
  const erklaerung =
    loesung !== "keiner"
      ? `In ${t.name} ist ${grund} die ${ordinal(fall.stufe)} Stufe, der Dreiklang darauf ist die ${WORT[loesung]}.${bSatz(idVon(akk))}`
      : fall.art === "moll"
        ? `Der Dreiklang steht auf der ${ordinal(fall.stufe)} Stufe und ist ein Moll-Dreiklang. Die Hauptdreiklänge sind Dur und stehen auf der 1., 4. und 5. Stufe, deshalb gehört er nicht dazu.${bSatz(idVon(akk))}`
        : `Der Grundton liegt auf der ${ordinal(fall.stufe)} Stufe. Die Hauptdreiklänge stehen nur auf der 1., 4. und 5. Stufe${fremdTon ? `, und der Ton ${nm(fremdTon)} kommt in ${t.name} gar nicht vor` : ""}. Deshalb gehört dieser Dur-Dreiklang nicht zu ihnen.${bSatz(idVon(akk))}`;
  return {
    id: FUNKTION_ID,
    seed,
    format: "S",
    ...kopf(ORT_FUNKTIONEN),
    titel: "Welche Funktion hat der Dreiklang?",
    auftrag: stufe === 3 ? "Ist der Dreiklang Tonika, Subdominante oder Dominante dieser Tonart? Oder keine von ihnen?" : "Ist der Dreiklang Tonika, Subdominante oder Dominante dieser Tonart?",
    tipps: [
      "Die Hauptdreiklänge einer Dur-Tonart sind Dur-Dreiklänge auf der 1., 4. und 5. Stufe.",
      `Bestimme den Grundton des Dreiklangs, dann seine Stufe in der Tonleiter der Tonart.${stufe === 3 ? " Prüfe auch Dur oder Moll." : ""}`,
      `Der Grundton ist ${grund}. In ${t.name} zählst du von ${nm(t.grundton)} bis ${grund}.`,
    ],
    erklaerung,
    reiz: akkordAnzeige(toene, schluessel, `in ${t.name}`),
    optionen,
    richtig,
  };
}

// ---------------------------------------------------------------- 4.2 Kadenz und Begleitung

const KADENZ_ID = "mu7-kad-akkorde";

/** Die sieben Tonarten im Quintenzirkel von b nach Kreuz */
const ZIRKEL = ["Es-Dur", "B-Dur", "F-Dur", "C-Dur", "G-Dur", "D-Dur", "A-Dur"] as const;

const kadText = (t: Tonart) => symbole(kadenz(t));
const KAD_T1 = "Die volle Kadenz heißt T, S, D, T: Tonika, Subdominante, Dominante, Tonika. Die Dreiklänge stehen auf der 1., 4., 5. und wieder 1. Stufe der Tonart.";

/** Tonart `schritte` Schritte im Quintenzirkel Richtung Kreuze beziehungsweise Richtung b, nur aus den sieben Tonarten */
const zirkelKreuze = (t: Tonart, schritte: number) => (ZIRKEL[ZIRKEL.indexOf(t.name as (typeof ZIRKEL)[number]) + schritte] ? tonartVon(ZIRKEL[ZIRKEL.indexOf(t.name as (typeof ZIRKEL)[number]) + schritte]) : undefined);
const zirkelB = (t: Tonart, schritte: number) => (ZIRKEL[ZIRKEL.indexOf(t.name as (typeof ZIRKEL)[number]) - schritte] ? tonartVon(ZIRKEL[ZIRKEL.indexOf(t.name as (typeof ZIRKEL)[number]) - schritte]) : undefined);

type KForm = "A" | "B" | "C" | "R" | "D";

function kadenzAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const t = z.pick(tonartenVon(stufe));
  const akk = kadenz(t);
  const [T, S, D] = akk;
  const formen: KForm[] = stufe === 1 ? ["A", "B", "B", "R"] : stufe === 2 ? ["A", "B", "B", "R", "C"] : ["A", "B", "B", "R", "C", "D", "D"];
  const form = z.pick(formen);
  const st = stufe;
  const basis = { id: KADENZ_ID, seed, format: "S" as const, ...kopf(ORT_KADENZ), titel: "Die Kadenz in einer Tonart" };
  const bs = bSatz(idVon(T));
  const erkl = `Die Kadenz in ${t.name} ist ${kadText(t)}. Die Tonika ${T.symbol} steht auf der 1. Stufe, die Subdominante ${S.symbol} auf der 4., die Dominante ${D.symbol} auf der 5. Die Kadenz beginnt und endet auf der Tonika.${bs}`;
  const tipps2 = "Finde die Grundtöne: 1., 4. und 5. Stufe von der Tonika aus. Alle Hauptdreiklänge sind Dur.";
  const grundt = (a: Akkord) => grundtonDe(a);
  const skala = new Set(tonleiterVon(t, 4).map((x) => ((midi(x) % 12) + 12) % 12));
  /** Hinweis zu einem Akkord, der an der Lücke nicht passt: nennt, was an genau diesem Akkord nicht stimmt */
  const fremdHinweis = (a: Akkord, gesucht: string) => {
    const fremd = a.toene.find((x) => !skala.has(((midi(x) % 12) + 12) % 12));
    if (fremd) return `${a.symbol} enthält den Ton ${nm(fremd)}, der in ${t.name} nicht vorkommt. Gesucht ist der Dreiklang auf der ${gesucht} Stufe.`;
    if (a.art === "moll") return `${a.symbol} ist ein Moll-Akkord. Die Hauptdreiklänge sind alle Dur.`;
    return `${a.symbol} steht nicht auf der ${gesucht} Stufe von ${t.name}.`;
  };
  const stellenMerkmale = (x: { text: string }) => x.text.split(", ").map((e, i) => `${i}:${e}`);

  if (form === "A") {
    const eigene = kadText(t);
    const tonartFolge = (x: Tonart | undefined): Falsch | undefined => (x ? { text: kadText(x), hinweis: `${kadText(x)} ist die Kadenz von ${x.name}, nicht von ${t.name}. Vergleiche die Grundtöne.`, fehlercode: "tonart-falsch" } : undefined);
    // Alle Ablenker außer höchstens einem beginnen und enden ebenfalls auf der Tonika, sonst fände man die Lösung am ersten und
    // letzten Buchstaben. Der Moll-Ablenker steht einmal an der richtigen und einmal an der vertauschten Stelle, so ist die Lösung
    // auch nicht die Folge, die mit den anderen am meisten gemeinsam hat.
    const mollStatt = z.pick(["S", "D"] as const);
    const m = stufendreiklang(t, mollStatt === "S" ? 2 : 3);
    const mollHinweis = `${m.symbol} ist ein Moll-Akkord auf der ${mollStatt === "S" ? 2 : 3}. Stufe. Die Hauptdreiklänge der Kadenz sind alle Dur.`;
    const vertauscht: Falsch = { text: symbole([T, D, S, T]), hinweis: "Prüfe die Reihenfolge der beiden mittleren Akkorde. Welcher steht auf der 4. Stufe, welcher auf der 5.?", fehlercode: "s-d-vertauscht" };
    const moll: Falsch = { text: symbole(mollStatt === "S" ? [T, m, D, T] : [T, S, m, T]), hinweis: mollHinweis, fehlercode: "moll-statt-dur" };
    const mollVertauscht: Falsch = {
      text: symbole(mollStatt === "S" ? [T, D, m, T] : [T, m, S, T]),
      hinweis: `${m.symbol} ist ein Moll-Akkord, die Hauptdreiklänge sind alle Dur. Prüfe außerdem die Reihenfolge von Subdominante und Dominante.`,
      fehlercode: "moll-statt-dur",
    };
    const dritter = z.next() < 0.6 ? mollVertauscht : (tonartFolge(z.pick([zirkelKreuze(t, 1), zirkelB(t, 1)])) ?? tonartFolge(zirkelKreuze(t, 1) ?? zirkelB(t, 1)) ?? mollVertauscht);
    const falsche = [vertauscht, moll, dritter];
    const { optionen, richtig } = mischeOptionen(z, { text: eigene }, falsche);
    return {
      ...basis,
      auftrag: "Welche Akkordfolge ist die Kadenz?",
      tipps: [KAD_T1, tipps2, `In ${t.name} sind die Grundtöne ${grundt(T)}, ${grundt(S)} und ${grundt(D)}.`],
      erklaerung: erkl,
      reiz: { art: "text", text: `Kadenz in ${t.name}` },
      optionen,
      richtig,
    };
  }

  if (form === "B") {
    const luecke = z.pick([1, 2] as const);
    const loesung = akk[luecke];
    const gesucht = luecke === 1 ? "4." : "5.";
    const duren = z.mischen([2, 3, 6] as const).map((x) => fremdDur(t, x)).filter((a): a is Akkord => !!a);
    const molle = z.mischen([2, 3, 6] as const).map((x) => stufendreiklang(t, x));
    const kz = (a: Akkord, code: string): DkKandidat => ({ grundton: a.grundton, art: a.art, code, hinweis: fremdHinweis(a, gesucht) });
    const kandidaten: (DkKandidat | undefined)[] = [
      duren[0] && kz(duren[0], "stufe-falsch-gezaehlt"),
      duren[1] && kz(duren[1], "stufe-falsch-gezaehlt"),
      kz(molle[0], "moll-statt-dur"),
      duren[2] && kz(duren[2], "stufe-falsch-gezaehlt"),
      kz(molle[1], "moll-statt-dur"),
      kz(molle[2], "moll-statt-dur"),
    ];
    const falsche = ausgewaehlteDreiklaenge(z, idVon(loesung), st, kandidaten, true);
    const { optionen, richtig } = mischeOptionen(z, { text: loesung.symbol }, falsche);
    const zeile = akk.map((a, i) => (i === luecke ? "?" : a.symbol)).join(", ");
    return {
      ...basis,
      auftrag: "Welcher Akkord fehlt?",
      tipps: [KAD_T1, tipps2, `In ${t.name} ist der Grundton der ${luecke === 1 ? "Subdominante" : "Dominante"} der Ton auf der ${gesucht} Stufe.`],
      erklaerung: erkl,
      reiz: { art: "text", text: `Kadenz in ${t.name}: ${zeile}` },
      optionen,
      richtig,
    };
  }

  if (form === "C") {
    const pool = ablenkerPool(st, idVon(S));
    const imPool = (a: Akkord) => pool.includes(akkordName(a.grundton, a.art));
    const m2 = stufendreiklang(t, 2);
    const m6 = stufendreiklang(t, 6);
    const paar = (a: Akkord, b: Akkord, code: string, hinweis: string): Falsch | undefined => (imPool(a) && imPool(b) ? { text: symbole([a, b]), hinweis, fehlercode: code } : undefined);
    // Benachbarte Tonarten liefern Paare aus Nachbarbuchstaben (B, C in F-Dur), der Zwilling D, S kommt nur manchmal:
    // So markieren weder der Zwilling noch aufsteigende Nachbarbuchstaben die Lösung.
    const nachbarPaar = (x: Tonart | undefined): Falsch | undefined => {
      if (!x) return undefined;
      const [, xs, xd] = kadenz(x);
      return paar(xs, xd, "tonart-falsch", `${symbole([xs, xd])} sind Subdominante und Dominante von ${x.name}. Zähle in ${t.name} von der Tonika aus die Stufen.`);
    };
    const zwilling = z.next() < 0.35;
    const kand: (Falsch | undefined)[] = [
      nachbarPaar(zirkelKreuze(t, 1)),
      nachbarPaar(zirkelB(t, 1)),
      zwilling ? paar(D, S, "s-d-vertauscht", `Bei ${symbole([D, S])} steht die Dominante vor der Subdominante. Zähle die Stufen: erst die 4., dann die 5.`) : undefined,
      paar(S, T, "tonika-statt-s-d", `Bei ${symbole([S, T])} steht ${T.symbol} an dritter Stelle. Die Tonika kommt erst am Ende der Kadenz.`),
      paar(T, D, "tonika-statt-s-d", `Bei ${symbole([T, D])} steht ${T.symbol} an zweiter Stelle. Die Tonika steht nur am Anfang und am Ende.`),
      paar(m6, D, "stufe-falsch-gezaehlt", `${m6.symbol} ist ein Moll-Akkord auf der 6. Stufe. Gesucht sind Dur-Akkorde auf der 4. und 5. Stufe.`),
      paar(S, m2, "stufe-falsch-gezaehlt", `${m2.symbol} ist ein Moll-Akkord auf der 2. Stufe. Gesucht sind Dur-Akkorde auf der 4. und 5. Stufe.`),
      paar(m2, D, "stufe-falsch-gezaehlt", `${m2.symbol} ist ein Moll-Akkord auf der 2. Stufe. Gesucht sind Dur-Akkorde auf der 4. und 5. Stufe.`),
      nachbarPaar(zirkelKreuze(t, 2)),
      nachbarPaar(zirkelB(t, 2)),
    ];
    const rein = kand.filter((k): k is Falsch => !!k);
    const loes = { text: symbole([S, D]) };
    // Pflichtmerkmal: Auch ein Ablenker kommt ohne die Tonika aus, sonst wäre die Lösung das einzige Paar ohne sie
    const mitT = (x: { text: string }) => [...stellenMerkmale(x), `!t:${x.text.split(", ").includes(T.symbol)}`];
    const falsche = ausgewogen(z, loes, rein, mitT);
    const { optionen, richtig } = mischeOptionen(z, loes, falsche);
    return {
      ...basis,
      auftrag: "Welche Akkorde fehlen?",
      tipps: [KAD_T1, tipps2, `In ${t.name} sind die Grundtöne der beiden gesuchten Akkorde ${grundt(S)} und ${grundt(D)}. Die Reihenfolge ist Subdominante, dann Dominante.`],
      erklaerung: erkl,
      reiz: { art: "text", text: `Kadenz in ${t.name}: ${T.symbol}, ?, ?, ${T.symbol}` },
      optionen,
      richtig,
    };
  }

  if (form === "R") {
    const ausTonika = (a: Akkord) => TONARTEN.find((x) => x.grundton.stamm === a.grundton.stamm && x.grundton.vz === a.grundton.vz && ZIRKEL.includes(x.name as (typeof ZIRKEL)[number]));
    const rolle = (x: Tonart, a: Akkord) => {
      const f = FUNKTIONEN.find((k) => {
        const h = hauptakkord(x, k);
        return h.grundton.stamm === a.grundton.stamm && h.grundton.vz === a.grundton.vz;
      });
      return f ? `die ${WORT[f]}` : "kein Hauptdreiklang";
    };
    const tonartOption = (x: Tonart | undefined): Falsch | undefined =>
      x && x.name !== t.name
        ? { text: x.name, hinweis: `In ${x.name} ist ${S.symbol} ${rolle(x, S)} und ${D.symbol} ${rolle(x, D)}. Gesucht ist die Tonart, in der ${S.symbol} die 4. und ${D.symbol} die 5. Stufe ist.`, fehlercode: "tonika-falsch-erkannt" }
        : undefined;
    const nah = z.mischen([ausTonika(S), ausTonika(D), zirkelKreuze(t, 1), zirkelB(t, 1)]);
    const fern = z.mischen([zirkelKreuze(t, 2), zirkelB(t, 2), zirkelKreuze(t, 3), zirkelB(t, 3)]);
    const { optionen, richtig } = mischeOptionen(z, { text: t.name }, ersteTexte(t.name, [...nah, ...fern].map(tonartOption)));
    return {
      ...basis,
      auftrag: "In welcher Tonart steht die Kadenz?",
      tipps: [
        KAD_T1,
        "Von der Tonika aus liegt die Subdominante eine Quarte höher und die Dominante eine Quinte höher. Die Tonika ist der Akkord, von dem aus beide so liegen.",
        `${grundt(S)} ist die 4. Stufe. Zähle von dort abwärts bis zur 1. Stufe, dort liegt die Tonika.`,
      ],
      erklaerung: `Die Kadenz gehört zu ${t.name}: Die Tonika ${T.symbol} liegt eine Quarte unter der Subdominante ${S.symbol} und eine Quinte unter der Dominante ${D.symbol}.${bs}`,
      reiz: { art: "text", text: `Kadenz: ?, ${S.symbol}, ${D.symbol}, ?` },
      optionen,
      richtig,
    };
  }

  // Form D: Toms Kadenz prüfen (Stufe 3)
  const pool = ablenkerPool(3);
  const mollMoeglich = [0, 1, 2, 3].filter((i) => pool.includes(akkordName(akk[i].grundton, "moll")));
  const typen = ["vertauscht", "schluss", "art", "richtig"] as const;
  const typ = z.pick(typen);
  let folge: Akkord[] = akk;
  let loesungText: string;
  if (typ === "vertauscht") {
    folge = [T, D, S, T];
    loesungText = "Subdominante und Dominante sind vertauscht";
  } else if (typ === "schluss") {
    folge = [T, S, D, z.pick([S, D])];
    loesungText = "Die Kadenz endet nicht auf der Tonika";
  } else if (typ === "art") {
    const i = z.pick(mollMoeglich);
    folge = akk.map((a, k) => (k === i ? { ...a, symbol: `${a.symbol}m` } : a));
    loesungText = "Ein Akkord hat die falsche Art (Dur oder Moll)";
  } else {
    loesungText = "Die Kadenz ist richtig aufgeschrieben";
  }
  const aussagen: { text: string; code: string; hinweis: string }[] = [
    { text: "Subdominante und Dominante sind vertauscht", code: "s-d-vertauscht", hinweis: `Vergleiche den 2. und 3. Akkord (${folge[1].symbol}, ${folge[2].symbol}) mit der Reihenfolge Subdominante, Dominante.` },
    { text: "Die Kadenz endet nicht auf der Tonika", code: "schluss-nicht-tonika", hinweis: `Vergleiche den letzten Akkord mit dem Akkord auf der 1. Stufe von ${t.name}. Stehen beide gleich da?` },
    { text: "Ein Akkord hat die falsche Art (Dur oder Moll)", code: "moll-statt-dur", hinweis: `Prüfe die vier Akkorde ${symbole(folge)} einzeln: Welche Art haben sie, und welche Art haben die Hauptdreiklänge?` },
    { text: "Die Kadenz ist richtig aufgeschrieben", code: "fehler-uebersehen", hinweis: `Vergleiche ${symbole(folge)} Akkord für Akkord mit der 1., 4., 5. und 1. Stufe von ${t.name}. Welcher Akkord passt an seiner Stelle nicht?` },
  ];
  const falsche: Falsch[] = aussagen
    .filter((a) => a.text !== loesungText)
    .map((a) => {
      if (typ !== "richtig") return { text: a.text, hinweis: a.hinweis, fehlercode: a.code };
      const frage =
        a.code === "s-d-vertauscht"
          ? `Vergleiche die zweite und die dritte Stelle: Welche Funktion gehört dorthin? Stimmen ${folge[1].symbol} und ${folge[2].symbol}?`
          : a.code === "schluss-nicht-tonika"
            ? `Vergleiche den letzten Akkord ${folge[3].symbol} mit der Tonika ${T.symbol}. Stimmen sie überein?`
            : `Prüfe, ob alle vier Akkorde ${symbole(folge)} Dur sind, wie es bei Hauptdreiklängen sein muss.`;
      return { text: a.text, hinweis: frage, fehlercode: "fehler-erfunden" };
    });
  const { optionen, richtig } = mischeOptionen(z, { text: loesungText }, falsche);
  const fehlerSatz =
    typ === "richtig"
      ? `Die Folge ${symbole(folge)} ist die volle Kadenz in ${t.name}: Tonika, Subdominante, Dominante, Tonika.`
      : typ === "vertauscht"
        ? `In ${t.name} steht die Subdominante ${S.symbol} an zweiter und die Dominante ${D.symbol} an dritter Stelle, nicht umgekehrt.`
        : typ === "schluss"
          ? `Die Kadenz muss auf der Tonika ${T.symbol} enden, nicht auf ${folge[3].symbol}.`
          : (() => {
              const k = folge.findIndex((a, n) => a.symbol !== akk[n].symbol);
              const fn = (["T", "S", "D", "T"] as const)[k];
              return `${folge[k].symbol} ist ein Moll-Akkord. Die ${WORT[fn]} in ${t.name} ist ${akk[k].symbol}, denn Hauptdreiklänge sind Dur.`;
            })();
  return {
    ...basis,
    auftrag: "Welche Aussage über Toms Kadenz stimmt?",
    tipps: [
      KAD_T1,
      "Schreibe die Kadenz in der Tonart selbst auf (1., 4., 5. und wieder 1. Stufe) und vergleiche sie Akkord für Akkord mit Toms Folge.",
      `Vergleiche Toms Folge mit den Grundtönen ${grundt(T)}, ${grundt(S)}, ${grundt(D)} und ${grundt(T)}: Stimmt jeder Akkord?`,
    ],
    erklaerung: `${fehlerSatz} ${erkl}`,
    reiz: { art: "text", text: `Tom will die volle Kadenz T, S, D, T in ${t.name} aufschreiben: ${symbole(folge)}` },
    optionen,
    richtig,
  };
}

// ---------------------------------------------------------------- Welcher Akkord begleitet die Tonfolge?

const BEGLEITUNG_ID = "mu7-kad-begleitung";

/** Hinweis zu einem gewählten Akkord: nennt einen Ton der Tonfolge, der nicht zu diesem Akkord gehört (oder den mittleren Ton, der nicht zählt) */
function begleitHinweis(ablenker: Akkord, folge: readonly Ton[], mitte: boolean): { hinweis: string; code: string } {
  const klasse = (x: Ton) => ((midi(x) % 12) + 12) % 12;
  const enthalten = new Set(ablenker.toene.map(klasse));
  const dreiklang = `${ablenker.symbol} (${ablenker.toene.map(nm).join(", ")})`;
  if (mitte && enthalten.has(klasse(folge[1]))) {
    return { code: "mittelton-als-akkordton", hinweis: `${dreiklang} enthält den mittleren Ton ${nm(folge[1])}, aber der gehört nicht zum Akkord. Prüfe nur den ersten und den letzten Ton.` };
  }
  const fehlt = folge.find((x, i) => !(mitte && i === 1) && !enthalten.has(klasse(x)));
  const hinweis = fehlt ? `Der Ton ${nm(fehlt)} gehört nicht zu ${dreiklang}. Prüfe jeden Ton der Tonfolge gegen den Dreiklang.` : `Prüfe jeden Ton der Tonfolge gegen ${dreiklang}.`;
  const nurRand = enthalten.has(klasse(folge[0])) || enthalten.has(klasse(folge[folge.length - 1]));
  return { code: nurRand ? "nur-ein-ton-beachtet" : "melodieton-nicht-im-akkord", hinweis };
}

const BEG_T1 = "Ein Akkord passt, wenn die Töne der Tonfolge zu seinem Dreiklang gehören.";
const tonNamen = (toene: readonly Ton[]) => liste([...new Set(toene.map(nm))]);

function begleitungAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const t = z.pick(tonartenVon(stufe));
  const schluessel: Schluessel = stufe === 3 ? z.pick(["violin", "bass"] as const) : "violin";
  const funktionen = FUNKTIONEN;
  const sym = (f: Funktion) => hauptakkord(t, f).symbol;
  const basis = { id: BEGLEITUNG_ID, seed, format: "S" as const, ...kopf(ORT_KADENZ), titel: "Welcher Akkord begleitet die Tonfolge?" };
  const tonartBS = bSatz(idVon(hauptakkord(t, "T")));
  const inhalte = (f: Funktion) => `${sym(f)} (${hauptakkord(t, f).toene.map(nm).join(", ")})`;
  const alleInhalte = `${inhalte("T")}, ${inhalte("S")} und ${inhalte("D")}`;

  if (stufe === 1) {
    const f = z.pick(funktionen);
    const akk = hauptakkord(t, f);
    // Oft ohne den Grundton (nur Terz und Quinte): Sonst fände man die Lösung am Buchstaben, der in der Tonfolge vorkommt.
    const idx = z.next() < 0.6 ? z.pick([[1, 2, 1], [2, 1, 2]]) : [z.int(0, 2)];
    if (idx.length === 1) {
      idx.push(z.pick([0, 1, 2].filter((i) => i !== idx[0])));
      idx.push(z.pick([0, 1, 2].filter((i) => i !== idx[1])));
    }
    const toene = lageFuer((o) => glaetten(idx.map((i) => hauptakkord(t, f, o).toene[i])), schluessel) ?? glaetten(idx.map((i) => akk.toene[i]));
    const falsche: Falsch[] = funktionen.filter((g) => g !== f).map((g) => {
      const h = begleitHinweis(hauptakkord(t, g), toene, false);
      return { text: sym(g), hinweis: h.hinweis, fehlercode: h.code };
    });
    const { optionen, richtig } = mischeOptionen(z, { text: akk.symbol }, falsche);
    return {
      ...basis,
      auftrag: `Die Tonfolge steht in ${t.name}. Welcher Akkord passt zur Tonfolge?`,
      tipps: [BEG_T1, "Schreibe die Töne auf und vergleiche sie mit den Tönen von Tonika, Subdominante und Dominante der Tonart.", `Die Tonfolge enthält die Töne ${tonNamen(toene)}. Prüfe, welcher der drei Dreiklänge alle diese Töne hat.`],
      erklaerung: `In ${t.name} bestehen die Hauptdreiklänge aus ${alleInhalte}. Alle Töne der Tonfolge gehören zu ${akk.symbol}. Deshalb begleitet ${akk.symbol} die Tonfolge.${tonartBS}`,
      reiz: { art: "noten", schluessel, toene },
      optionen,
      richtig,
    };
  }

  if (stufe === 2) {
    const [x, y] = z.mischen([...funktionen]).slice(0, 2);
    const zz = funktionen.find((f) => f !== x && f !== y)!;
    const paar = () => {
      const a = z.int(0, 2);
      return [a, z.pick([0, 1, 2].filter((i) => i !== a))];
    };
    const [x1, x2] = paar();
    const [y1, y2] = paar();
    const toene = lageFuer((o) => glaetten([hauptakkord(t, x, o).toene[x1], hauptakkord(t, x, o).toene[x2], hauptakkord(t, y, o).toene[y1], hauptakkord(t, y, o).toene[y2]]), schluessel) ??
      glaetten([hauptakkord(t, x).toene[x1], hauptakkord(t, x).toene[x2], hauptakkord(t, y).toene[y1], hauptakkord(t, y).toene[y2]]);
    const folge = (a: Funktion, b: Funktion) => `${sym(a)}, ${sym(b)}`;
    const paarText = (i: number) => toene.slice(i, i + 2).map(nm).join(", ");
    const erste = `${tonNamen(toene.slice(0, 2))}`;
    const letzte = `${tonNamen(toene.slice(2))}`;
    const toeneVon = (f: Funktion) => hauptakkord(t, f).toene.map(nm).join(", ");
    const kand: (Falsch & { paar: readonly [Funktion, Funktion] })[] = [
      { paar: [x, zz], text: folge(x, zz), hinweis: `Die letzten zwei Töne ${letzte} gehören nicht beide zu ${sym(zz)} (${toeneVon(zz)}). Prüfe das zweite Tonpaar.`, fehlercode: "zweite-haelfte-falsch" },
      { paar: [zz, y], text: folge(zz, y), hinweis: `Die ersten zwei Töne ${erste} gehören nicht beide zu ${sym(zz)} (${toeneVon(zz)}). Prüfe das erste Tonpaar.`, fehlercode: "erste-haelfte-falsch" },
      { paar: [y, x], text: folge(y, x), hinweis: `Zu welchem Akkord gehören die ersten zwei Töne ${erste}? Prüfe das erste Paar allein.`, fehlercode: "akkorde-vertauscht" },
      { paar: [zz, x], text: folge(zz, x), hinweis: `Prüfe die Paare einzeln: (${paarText(0)}) und (${paarText(2)}). Gehört das erste Paar zu ${sym(zz)}, das zweite zu ${sym(x)}?`, fehlercode: "melodieton-nicht-im-akkord" },
      { paar: [y, zz], text: folge(y, zz), hinweis: `Prüfe die Paare einzeln: (${paarText(0)}) und (${paarText(2)}). Gehört das erste Paar zu ${sym(y)}, das zweite zu ${sym(zz)}?`, fehlercode: "melodieton-nicht-im-akkord" },
    ];
    const loes = { text: folge(x, y), paar: [x, y] as const };
    const falsche = ausgewogen(z, loes, kand, (o) => [`0:${o.paar[0]}`, `1:${o.paar[1]}`]).map(({ paar: _p, ...f }) => f);
    const { optionen, richtig } = mischeOptionen(z, { text: loes.text }, falsche);
    return {
      ...basis,
      auftrag: `Die Tonfolge steht in ${t.name}. Welche Akkorde begleiten die ersten zwei und die letzten zwei Töne?`,
      tipps: [
        BEG_T1,
        "Nach den ersten zwei Tönen wechselt der Akkord. Vergleiche je zwei Töne mit den Tönen von Tonika, Subdominante und Dominante der Tonart.",
        `Die ersten zwei Töne sind ${erste}, die letzten zwei ${letzte}. Prüfe für jedes Paar, welcher Dreiklang beide Töne hat.`,
      ],
      erklaerung: `In ${t.name} bestehen die Hauptdreiklänge aus ${alleInhalte}. Die ersten zwei Töne gehören zu ${sym(x)}, die letzten zwei zu ${sym(y)}. Deshalb begleiten ${sym(x)} und ${sym(y)} die Tonfolge.${tonartBS}`,
      reiz: { art: "noten", schluessel, toene },
      optionen,
      richtig,
    };
  }

  // Stufe 3: drei Töne, der mittlere gehört nicht zum Akkord
  const f = z.pick(funktionen);
  // Öfter Terz und Quinte als Grundton und Terz, damit der Buchstabe des ersten oder letzten Tons die Lösung nicht verrät
  const paarStelle = z.next() < 0.6 ? 1 : 0;
  const aufwaerts = z.next() < 0.5;
  const skala = tonleiterVon(t, 4);
  const vzDerTonart = (stamm: Ton["stamm"]) => skala.find((x) => x.stamm === stamm)?.vz ?? 0;
  const toene = lageFuer((oktave) => {
    const akk = hauptakkord(t, f, oktave);
    const a = akk.toene[paarStelle];
    const b = akk.toene[paarStelle + 1];
    const stammen = ["c", "d", "e", "f", "g", "a", "h"] as const;
    const mitte: Ton = { stamm: stammen[(stammen.indexOf(a.stamm) + 1) % 7], oktave: a.stamm === "h" ? a.oktave + 1 : a.oktave, vz: 0 };
    mitte.vz = vzDerTonart(mitte.stamm);
    return aufwaerts ? [a, mitte, b] : [b, mitte, a];
  }, schluessel);
  if (!toene) throw new Error("Keine Lage für die Tonfolge");
  const akk = hauptakkord(t, f);
  const mittelNm = nm(toene[1]);
  const funktionText = (g: Funktion) => `${WORT[g]} (${sym(g)})`;
  const falsche: Falsch[] = funktionen.filter((g) => g !== f).map((g) => {
    const h = begleitHinweis(hauptakkord(t, g), toene, true);
    return { text: funktionText(g), hinweis: h.hinweis, fehlercode: h.code };
  });
  const { optionen, richtig } = mischeOptionen(z, { text: funktionText(f) }, falsche);
  const erstNm = nm(toene[0]);
  const letztNm = nm(toene[2]);
  return {
    ...basis,
    auftrag: `Die Tonfolge steht in ${t.name}. Der mittlere Ton gehört nicht zum Akkord. Welche Funktion hat der passende Akkord?`,
    tipps: [
      `${BEG_T1} Ein Ton, der nicht zum Akkord gehört, verbindet zwei Akkordtöne.`,
      "Schreibe die Töne auf und vergleiche sie mit den Tönen von Tonika, Subdominante und Dominante der Tonart. Gehört ein Ton nicht zum Akkord, prüfst du nur den ersten und den letzten Ton.",
      `Die Tonfolge enthält die Töne ${erstNm}, ${mittelNm} und ${letztNm}. Prüfe, welcher der drei Dreiklänge den ersten und den letzten Ton hat.`,
    ],
    erklaerung: `In ${t.name} bestehen die Hauptdreiklänge aus ${alleInhalte}. Der mittlere Ton ${mittelNm} gehört nicht zum Akkord. Er liegt auf der Tonleiter zwischen ${aufwaerts ? erstNm : letztNm} und ${aufwaerts ? letztNm : erstNm}, den beiden Akkordtönen von ${akk.symbol}, und verbindet sie: Man nennt ihn Durchgangston. Der Akkord ist die ${WORT[f]}.${tonartBS}`,
    reiz: { art: "noten", schluessel, toene },
    optionen,
    richtig,
  };
}

// ---------------------------------------------------------------- Einträge

const HD_STUFEN = {
  1: "C-, G- und F-Dur mit Tonleiter und Stufenzahlen (zum Ablesen).",
  2: "Dazu D- und B-Dur, die Tonleiter ohne Zahlen.",
  3: "(Herausforderung) Dazu A- und Es-Dur, nur als Text.",
} as const;
const HD_TASTE_STUFEN = {
  1: "C-, G- und F-Dur, Terz oder Quinte fehlt.",
  2: "Dazu D- und B-Dur.",
  3: "(Herausforderung) Dazu A- und Es-Dur, auch der Grundton kann fehlen.",
} as const;

export const JG7_4_EINTRAEGE: Katalogeintrag[] = [
  eintrag(ORT_FUNKTIONEN, {
    id: "mu7-hd-stufen",
    format: "S",
    titel: "Die Grundtöne der Hauptdreiklänge",
    beschreibung: "Den Grundton von Subdominante und Dominante in einer Dur-Tonart finden und umgekehrt die Funktion eines Grundtons bestimmen.",
    stufen: HD_STUFEN,
    generator: stufenAufgabe,
  }),
  eintrag(ORT_FUNKTIONEN, {
    id: "mu7-hd-bilden",
    format: "K",
    titel: "Hauptdreiklänge auf der Klaviatur",
    beschreibung: "Einen Hauptdreiklang einer Dur-Tonart auf der Klaviatur durch die fehlende Taste vervollständigen.",
    stufen: HD_TASTE_STUFEN,
    generator: hdBildenAufgabe,
  }),
  eintrag(ORT_FUNKTIONEN, {
    id: "mu7-hd-funktion",
    format: "S",
    titel: "Welche Funktion hat der Dreiklang?",
    beschreibung: "Zu einem Dreiklang im Notenbild bestimmen, ob er Tonika, Subdominante oder Dominante der Tonart ist.",
    stufen: {
      1: "C-, G- und F-Dur, Hauptdreiklänge, Violin- und Bassschlüssel.",
      2: "Dazu D- und B-Dur.",
      3: "(Herausforderung) Dazu A- und Es-Dur, auch Moll-Dreiklänge und Dur-Dreiklänge, die keine Hauptdreiklänge sind.",
    },
    generator: funktionAufgabe,
  }),
  eintrag(ORT_KADENZ, {
    id: "mu7-kad-akkorde",
    format: "S",
    titel: "Die Kadenz in einer Tonart",
    beschreibung: "Die volle Kadenz T, S, D, T einer Dur-Tonart mit Akkordsymbolen angeben, ergänzen, erkennen und prüfen.",
    stufen: {
      1: "C-, G- und F-Dur: Kadenz wählen, einen Akkord ergänzen, die Tonart erkennen.",
      2: "Dazu D- und B-Dur und zwei fehlende Akkorde.",
      3: "(Herausforderung) Dazu A- und Es-Dur und eine Kadenz auf Fehler prüfen.",
    },
    generator: kadenzAufgabe,
  }),
  eintrag(ORT_KADENZ, {
    id: "mu7-kad-begleitung",
    format: "S",
    titel: "Welcher Akkord begleitet die Tonfolge?",
    beschreibung: "Zu einer kurzen Tonfolge den passenden Hauptdreiklang finden, auch bei Akkordwechsel und mit einem Ton, der nicht zum Akkord gehört.",
    stufen: {
      1: "Drei Akkordtöne eines Akkords in C-, G- oder F-Dur.",
      2: "Vier Töne mit Akkordwechsel nach zwei Tönen, fünf Tonarten.",
      3: "(Herausforderung) Der mittlere Ton gehört nicht zum Akkord, sieben Tonarten, beide Schlüssel.",
    },
    generator: begleitungAufgabe,
  }),
];
