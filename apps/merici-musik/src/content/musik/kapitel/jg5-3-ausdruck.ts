/**
 * Jahrgang 5, Kapitel 3 „Dynamik, Tempo und Ausdruck“: Dynamik (3.1), Tempo (3.2), Spielweise und Zeichen (3.3).
 * Übungs-ids stehen als String-Literal in dieser Datei (der Selbsttest ordnet so zu). Aufbau wie jg6-2-tonleiter.ts.
 *
 * Fehlercodes (eine Fehlerart heißt in allen Bereichen gleich, nur der Bereich wechselt; Stichwörter in zusammenfassung.ts):
 *   <bereich>-gegenteil              Gegenbedeutung gewählt (leise statt laut, langsam statt schnell; in Nr. 9 auch Gegenzustand)
 *   <bereich>-nachbar                Nachbarstufe oder nah liegender Begriff gewählt
 *   <bereich>-nachbarn-vertauscht    zwei benachbarte Plätze in der Reihe getauscht
 *   <bereich>-reihe-umgekehrt        ganze Reihe falsch herum
 *   <bereich>-extrem-vertauscht      gegenteiliges Ende gewählt
 *   <bereich>-nicht-extrem           mittlerer Wert statt Extrem
 *   <bereich>-richtung-vertauscht    Wandel in Gegenrichtung (crescendo statt decrescendo, accelerando statt ritardando)
 *   dynamik-statt-tempo, tempo-statt-lautstaerke   Option aus dem anderen Bereich gewählt
 *   <bereich>-zustand-statt-wandel   fester Wert gewählt, Veränderung gefragt
 *   <bereich>-wandel-statt-zustand   Veränderung gewählt, fester Wert gefragt
 *   <bereich>-sprung-statt-wandel    plötzliche statt allmähliche Veränderung gewählt
 *   <bereich>-wandel-ignoriert       Verlauf, der das Wandelwort ignoriert
 *   fachspezifisch (je nur einmal): dynamik-mezzo-verwechselt, tempo-a-tempo-falsch, artikulation-staccato-als-leise,
 *   artikulation-legato-als-langsam, artikulation-akzent-als-forte, artikulation-fermate-als-ende,
 *   artikulation-staccato-legato-vertauscht, artikulation-begriff-verwechselt, artikulation-andere-angabe,
 *   zeichen-punkt-akzent-vertauscht, zeichen-fermate-verwechselt, zeichen-punktierung-verwechselt, zeichen-fehlt,
 *   zeichen-position-daneben, ausdruck-bereich-vertauscht, ausdruck-mehrheit-gewaehlt
 *   (ausdruck-richtung-vertauscht, ausdruck-gegenteil und ausdruck-wandel-statt-zustand in Nr. 9)
 * Hinweise bei falschen Antworten sind neutrale Prüffragen: Sie nennen nie die Lösung, nie Form oder Lage des richtigen Zeichens,
 * nie die richtige Reihenfolge oder Kategorie. Konkrete Unterscheidungen stehen nur in Tipp 3 und in der Erklärung.
 *
 * Offene Punkte (bei der Freigabe prüfen):
 *  1. Der Plan sieht sfz nicht mehr vor (keine Dynamikstufe, nicht im KC Jg. 5/6): Der frühere sfz-Satz ist gestrichen, die
 *     Sätze in mu5-dynamik-bedeutung Stufe 3 gibt es nur an den Enden der Skala (pp, ff).
 *  2. Dynamik und Tempo kommen nur als Text und Zeichen vor, nie an Noten (Gabel unter Noten bewusst nicht; die Textmarke an der
 *     Rhythmuszeile, „Grundlage 5“, ist nicht gebaut). Wiederholungszeichen fehlen im Kapitel.
 *  3. Vokabeltraining und Anwendung: Reine Zuordnung (nicht herleitbar) sind mu5-dynamik-bedeutung und mu5-tempo-bedeutung
 *     (Stufe 1 und 2), mu5-ausdruck-angaben (Stufe 1 und 2) und die Zuordnen-Übungen. Anwendung: Sätze (Dynamik Stufe 3), Szenen
 *     (Tempo Stufe 3, Spielweise), Verläufe (Wandel Stufe 3), Mischzeilen (Zeichen Stufe 3). Bei der Freigabe prüfen, ob
 *     mu5-dynamik-bedeutung und mu5-ausdruck-angaben Stufe 3 genug Anwendungsanteil haben.
 *  4. Das Tempo-Unterkapitel (und mu5-ausdruck-angaben, das Tempobegriffe zeigt) setzt die Reihe Largo, Adagio, Andante, Moderato,
 *     Allegro, Presto samt Bedeutungswörtern voraus. Die Bestätigung durch das Schulbuch der Lehrkraft steht noch aus; Szenen
 *     (mu5-tempo-bedeutung Stufe 3) sind von der Lehrkraft gegenzulesen. Zusätzlich gebaut (Format Z): mu5-dynamik-zuordnen,
 *     mu5-tempo-zuordnen und mu5-zeichen-zuordnen.
 */
import { wertName, type RhythmusElement, type Wert } from "@schule/noten/src/rhythmus";
import type { Level } from "../../types";
import type { Anzeige, AufgabeS, AufgabeZ, FalschPaar, Option, ZeilenElement } from "../aufgaben";
import { elementText } from "../anzeige-text";
import type { Katalogeintrag } from "../katalog";
import { zufall, type Zufall } from "../zufall";
import { bauePaare, type PaarEntwurf } from "../zuordnen-bau";
import { eintrag, kopf, mischeOptionen } from "./hilfen";

export const ORT_DYNAMIK = "jg5-3-1";
export const ORT_TEMPO = "jg5-3-2";
export const ORT_ZEICHEN = "jg5-3-3";

// ---------------------------------------------------------------- gemeinsame Bausteine

type Opt = Omit<Option, "id">;
const opt = (text: string, hinweis?: string, fehlercode?: string, anzeige?: Anzeige): Opt => ({
  text,
  ...(anzeige ? { anzeige } : {}),
  ...(hinweis ? { hinweis } : {}),
  ...(fehlercode ? { fehlercode } : {}),
});
const text = (t: string): Anzeige => ({ art: "text", text: t });
const zeichenBild = (t: string): Anzeige => ({ art: "text", text: t, stil: "dynamik" });
const gross = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Wort am Satzende: nach einem Kürzel mit Punkt („dim.“) steht kein zweiter Punkt */
const satzEnde = (w: string) => (w.endsWith(".") ? w : `${w}.`);

/** Dynamikzeichen als Option: im Notensatz-Stil, der Text bleibt für den Bildschirmleser */
const zeichenOpt = (t: string, hinweis?: string, code?: string): Opt => opt(t, hinweis, code, zeichenBild(t));

/** Reihenfolge der Angaben im Reiz: weder aufsteigend noch absteigend sortiert */
function gemischt(z: Zufall, werte: readonly number[]): number[] {
  const auf = [...werte].sort((a, b) => a - b);
  const n = werte.length;
  const maxFehl = (n * (n - 1)) / 2;
  const fehlstellungen = (m: number[]) => m.reduce((sum, v, i) => sum + m.slice(i + 1).filter((w) => w < v).length, 0);
  for (let i = 0; i < 200; i++) {
    const m = z.mischen(werte);
    const gleich = (r: number[]) => r.every((v, k) => v === m[k]);
    // bei vier und mehr Angaben auch nicht fast sortiert und nicht fast umgekehrt
    const f = fehlstellungen(m);
    if (n >= 4 && (f < Math.ceil(maxFehl * 0.3) || f > Math.floor(maxFehl * 0.7))) continue;
    if (!gleich(auf) && !gleich([...auf].reverse())) return m;
  }
  return [...werte].slice(1).concat(werte[0]);
}

/**
 * Optionen für Aufgaben, in denen eine Reihe gewählt wird. Ablenker (Nachbarpaare an Stelle i getauscht = t_i, k mindestens
 * zwei Stellen von i entfernt):
 * - Muster A: t_i, dazu umgekehrt t_k und umgekehrt der Doppeltausch t_i und t_k,
 * - Muster B: t_i, ein Doppeltausch t_i und t_k, eine umgekehrte Reihe mit Tausch an Stelle k.
 * Liest man umgekehrte Reihen rückwärts, bilden die vier Optionen in beiden Mustern ein Viereck (L, t_i, t_i und t_k, t_k):
 * Jede Option hat genau zwei Nachbarn mit einem Tausch, die Lösung ist also weder die Mitte aller Optionen noch der Nachbar
 * aller anderen. Keine zwei Optionen sind Spiegelbilder voneinander. `hart` nennt Paare, von denen in vorwärts laufenden
 * Ablenkern höchstens eines vertauscht wird.
 */
function reihenOptionen(
  z: Zufall,
  reihe: readonly number[],
  label: (v: number) => string,
  trenner: string,
  bereich: "dynamik" | "tempo",
  tauschHinweis: (zweiStellen: boolean) => string,
  hart: (a: number, b: number) => boolean = () => false,
) {
  const zeige = (r: readonly number[]) => r.map(label).join(trenner);
  const tausche = (r: readonly number[], ...stellen: number[]) => {
    const neu = [...r];
    for (const i of stellen) [neu[i], neu[i + 1]] = [neu[i + 1], neu[i]];
    return neu;
  };
  const umgekehrt = (...st: number[]) => [...tausche(reihe, ...st)].reverse();
  const hRichtung = `Prüfe, ob deine Reihe am ${bereich === "dynamik" ? "leisen oder am lauten" : "langsamen oder am schnellen"} Ende beginnt.`;
  const istHart = (i: number) => hart(reihe[i], reihe[i + 1]);
  const stellen = reihe.slice(0, -1).map((_, i) => i);
  let falsche: Opt[] | null = null;
  for (let versuch = 0; versuch < 50 && !falsche; versuch++) {
    const i = z.pick(stellen);
    const weit = stellen.filter((x) => Math.abs(x - i) >= 2);
    if (weit.length === 0) continue;
    const k = z.pick(weit);
    if (z.next() < 0.5) {
      // Muster B: Doppeltausch vorwärts
      if (istHart(i) && istHart(k)) continue;
      falsche = [
        opt(zeige(tausche(reihe, i)), tauschHinweis(false), `${bereich}-nachbarn-vertauscht`),
        opt(zeige(tausche(reihe, i, k)), tauschHinweis(true), `${bereich}-nachbarn-vertauscht`),
        opt(zeige(umgekehrt(k)), hRichtung, `${bereich}-reihe-umgekehrt`),
      ];
    } else {
      // Muster A: Doppeltausch umgekehrt
      falsche = [
        opt(zeige(tausche(reihe, i)), tauschHinweis(false), `${bereich}-nachbarn-vertauscht`),
        opt(zeige(umgekehrt(k)), hRichtung, `${bereich}-reihe-umgekehrt`),
        opt(zeige(umgekehrt(i, k)), hRichtung, `${bereich}-reihe-umgekehrt`),
      ];
    }
  }
  return mischeOptionen(z, { text: zeige(reihe) }, falsche!);
}

// ---------------------------------------------------------------- Dynamik: Tabelle

interface Dyn {
  z: string;
  wort: string;
  bed: string;
  erkl: string;
}
/** pp, p, mp, mf, f, ff: Index 0 bis 5, vom leisesten zum lautesten */
const DYN: readonly Dyn[] = [
  { z: "pp", wort: "pianissimo", bed: "sehr leise", erkl: "pp steht für pianissimo: piano heißt leise, die Verdopplung des p macht es noch leiser. Du spielst also sehr leise." },
  { z: "p", wort: "piano", bed: "leise", erkl: "p steht für piano. Das italienische Wort piano heißt leise. Du spielst also leise." },
  { z: "mp", wort: "mezzopiano", bed: "mittelleise", erkl: "mp steht für mezzopiano: mezzo heißt mittel, piano heißt leise. Du spielst also mittelleise." },
  { z: "mf", wort: "mezzoforte", bed: "mittellaut", erkl: "mf steht für mezzoforte: mezzo heißt mittel, forte heißt laut. Du spielst also mittellaut." },
  { z: "f", wort: "forte", bed: "laut", erkl: "f steht für forte. Das italienische Wort forte heißt laut. Du spielst also laut." },
  { z: "ff", wort: "fortissimo", bed: "sehr laut", erkl: "ff steht für fortissimo: forte heißt laut, die Verdopplung des f macht es noch lauter. Du spielst also sehr laut." },
];
const NUR_LEISE_LAUT = [0, 1, 4, 5];
const ALLE_DYN = [0, 1, 2, 3, 4, 5];
/** p und mp, f und mf stehen nie zusammen in einem Optionssatz */
const dynKonflikt = (a: number, b: number) => (a === 1 && b === 2) || (a === 2 && b === 1) || (a === 3 && b === 4) || (a === 4 && b === 3);
const dynMezzo = (a: number, b: number) => (a === 2 && b === 3) || (a === 3 && b === 2);
const dynSeite = (i: number) => (i <= 2 ? 0 : 1);

type DynArt = "A" | "B" | "C" | "E" | "F";

/** Ablenker einer Dynamik-Aufgabe (Regeln 1 und 2 des Plans): Index und Fehlercode */
function dynAblenker(z: Zufall, v: number, pool: readonly number[], art: DynArt, stufe: Level): { c: number; code: string }[] {
  const bedeutungen = art === "A" || art === "E";
  const ausgeschlossen = (c: number) => {
    if (c === v || dynKonflikt(v, c)) return true;
    // „leise“ und „sehr leise“ (laut und sehr laut) lassen sich als Bedeutung nicht sauber trennen
    if (bedeutungen && ((v === 0 && c === 1) || (v === 5 && c === 4))) return true;
    return false;
  };
  let kandidaten = z.mischen(pool.filter((c) => !ausgeschlossen(c)));
  if (stufe >= 2) {
    const mezzo = kandidaten.filter((c) => dynMezzo(v, c));
    kandidaten = [...mezzo, ...kandidaten.filter((c) => !mezzo.includes(c))];
  }
  const gewaehlt: number[] = [];
  for (const c of kandidaten) {
    if (gewaehlt.length === 3) break;
    if (gewaehlt.some((g) => dynKonflikt(g, c))) continue;
    gewaehlt.push(c);
  }
  return gewaehlt.map((c) => ({ c, code: dynMezzo(v, c) ? "dynamik-mezzo-verwechselt" : dynSeite(c) === dynSeite(v) ? "dynamik-nachbar" : "dynamik-gegenteil" }));
}

/** Hinweis zu einer falsch gewählten Option: nennt, was die gewählte Antwort bedeutet, und gibt einen Denkanstoß (nie die Lösung) */
function dynHinweis(code: string, art: DynArt, c: number): string {
  const d = DYN[c];
  switch (code) {
    case "dynamik-statt-tempo":
      return "Sagt deine Antwort etwas über die Lautstärke oder über die Geschwindigkeit? Das Zeichen sagt, wie laut gespielt wird.";
    default:
      if (code === "dynamik-mezzo-verwechselt") {
        // mp gegen mf: Beide haben ein m bzw. „mezzo“, der Unterschied steckt im zweiten Buchstaben bzw. Wortteil
        const zweiter = d.z.charAt(1);
        const teil = d.wort.slice("mezzo".length);
        return {
          A: `Bei „${d.bed}“ steht hinter dem m ein ${zweiter}. Welcher Buchstabe steht im gezeigten Zeichen hinter dem m?`,
          E: `„${d.bed}“ gehört zu ${d.wort}, dort folgt auf „mezzo“ der Teil „${teil}“. Welcher Teil folgt im gezeigten Wort auf „mezzo“?`,
          B: `${d.z} heißt ${d.bed}, das ${zweiter} hinter dem m steht für ${teil}. Welcher Teil steht in der gegebenen Bedeutung hinter „mittel“?`,
          F: `${d.z} steht für ${d.wort}, dort folgt auf „mezzo“ der Teil „${teil}“. Welcher Teil folgt im gezeigten Wort auf „mezzo“?`,
          C: `„${d.wort}“ wird ${d.z} geschrieben, hinter dem m steht also ein ${zweiter}. Welcher Buchstabe steht im gezeigten Zeichen hinter dem m?`,
        }[art];
      }
      return {
        A: `„${d.bed}“ gehört zu ${d.z}. Vergleiche die Buchstaben von ${d.z} mit denen im gezeigten Zeichen.`,
        E: `„${d.bed}“ gehört zu ${d.wort}. Vergleiche dieses Wort mit dem gezeigten.`,
        B: `${d.z} steht für ${d.wort}, also ${d.bed}. Ist das die gesuchte Bedeutung?`,
        F: `${d.z} steht für ${d.wort}. Vergleiche das mit dem gezeigten Wort.`,
        C: `„${d.wort}“ wird ${d.z} geschrieben. Vergleiche mit dem gezeigten Zeichen.`,
      }[art];
  }
}

/** Sätze: Ziel ist pp (0) oder ff (5); je Satz steht die Szene im Reiz, nicht die Lautstärke */
const DYN_SAETZE_PP = ["Das Baby schläft, du schleichst am Bett vorbei.", "Ein Schlafender darf auf keinen Fall aufwachen.", "Du flüsterst ein Geheimnis, niemand sonst darf es hören.", "Die Katze schleicht lautlos durch das dunkle Zimmer.", "Im Wald fällt eine einzelne Schneeflocke auf den Boden.", "In der Bibliothek darf niemand gestört werden."];
const DYN_SAETZE_FF = ["Die Halle soll beben, alle sollen den Knall spüren.", "Das Feuerwerk donnert über die ganze Stadt.", "Der Donner kracht, dass die Fenster klirren.", "Die Trommeln dröhnen so, dass der ganze Saal bebt.", "Im Stadion jubeln alle, weil das Siegtor gefallen ist.", "Der Riese stampft durch das Dorf, alles wackelt."];

function dynBedeutungAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const pool = stufe === 1 ? NUR_LEISE_LAUT : ALLE_DYN;
  const art: DynArt | "D" = stufe === 1 ? z.pick(["A", "B"] as const) : stufe === 2 ? z.pick(["A", "B", "C"] as const) : z.pick(["E", "E", "F", "F", "D"] as const);
  const tippFest = "p heißt piano (leise), f heißt forte (laut), m heißt mezzo (mittel). Ein doppelter Buchstabe macht es noch extremer.";
  const tipp1 = (a: DynArt | "D"): string =>
    a === "E" || a === "F"
      ? "Die ausgeschriebenen Wörter bestehen aus Teilen: Ein Teil sagt, ob es laut oder leise ist, ein anderer, wie stark."
      : a === "D"
        ? "Lies, was im Satz geschieht: Ist es dort sehr leise, sehr laut oder etwas dazwischen?"
        : a === "B"
          ? "Die Zeichen bestehen aus den Buchstaben p, f und m. Jeder Buchstabe steht für ein italienisches Wort."
          : "Dynamikzeichen sind Abkürzungen italienischer Wörter. Schau dir die Buchstaben genau an.";
  const basis = { id: "mu5-dynamik-bedeutung", seed, format: "S" as const, ...kopf(ORT_DYNAMIK), titel: "Dynamikzeichen" };

  if (art === "D") {
    const leise = z.next() < 0.5;
    const satz = z.pick(leise ? DYN_SAETZE_PP : DYN_SAETZE_FF);
    const richtigIdx = leise ? 0 : 5;
    // Optionen pp, mp, mf, ff oder pp, ff und ein m-Zeichen von einer zufälligen Seite: So verrät das m-Zeichen nicht, welches Extrem stimmt
    const gegenIdx = leise ? 5 : 0;
    const eigenM = leise ? 2 : 3;
    const mZeichen = z.next() < 0.5 ? [2, 3] : [z.pick([2, 3])];
    const hSatz = (c: number) => `${DYN[c].z} heißt ${DYN[c].bed}. Passt das zu dem, was im Satz geschieht?`;
    const falsche = [
      ...mZeichen.map((c) =>
        c === eigenM ? zeichenOpt(DYN[c].z, `${DYN[c].z} heißt ${DYN[c].bed}. Ist es im Satz nur ein bisschen ${leise ? "leise" : "laut"} oder ganz besonders ${leise ? "leise" : "laut"}?`, "dynamik-nachbar") : zeichenOpt(DYN[c].z, hSatz(c), "dynamik-gegenteil"),
      ),
      zeichenOpt(DYN[gegenIdx].z, hSatz(gegenIdx), "dynamik-gegenteil"),
    ];
    const { optionen, richtig } = mischeOptionen(z, zeichenOpt(DYN[richtigIdx].z), falsche);
    return {
      ...basis,
      auftrag: "Welches Zeichen passt zu diesem Satz?",
      tipps: [tipp1("D"), tippFest, "Welches Geschehen im Satz sagt dir, wie laut gespielt wird?"],
      erklaerung: `${DYN[richtigIdx].erkl} Das passt zu dem, was im Satz geschieht.`,
      reiz: text(satz),
      optionen,
      richtig,
    };
  }

  // „Welches Zeichen passt?“: Bei „leise“ steht pp als Ablenker dabei, bei „laut“ ff; das Wort „sehr“ unterscheidet sie
  const v = z.pick(pool);
  const abl = dynAblenker(z, v, pool, art, stufe);
  const label = (c: number) => (art === "A" || art === "E" ? DYN[c].bed : art === "C" ? DYN[c].wort : DYN[c].z);
  const mach = (c: number, code?: string): Opt => {
    const hinweis = code ? dynHinweis(code, art, c) : undefined;
    return art === "B" || art === "F" ? zeichenOpt(label(c), hinweis, code) : opt(label(c), hinweis, code);
  };
  let falsche = abl.map((a) => mach(a.c, a.code));
  if (art === "A" && (stufe >= 2 || falsche.length < 3)) {
    const tempo = z.pick(["schnell", "langsam"]);
    const tempoOpt = opt(tempo, dynHinweis("dynamik-statt-tempo", art, 0), "dynamik-statt-tempo");
    falsche = falsche.length < 3 ? [...falsche, tempoOpt] : [...falsche.slice(0, 2), tempoOpt];
  }
  const { optionen, richtig } = mischeOptionen(z, mach(v), falsche);
  const reiz: Anzeige =
    art === "A" || art === "C"
      ? zeichenBild(DYN[v].z)
      : art === "B"
        ? text(z.pick([`Die Musik soll ${DYN[v].bed} gespielt werden.`, `Hier soll es ${DYN[v].bed} klingen.`, `Der Chor singt ${DYN[v].bed}.`, `Die Geige spielt ${DYN[v].bed}.`, `Das Klavier spielt diese Stelle ${DYN[v].bed}.`, `Die Flöte soll hier ${DYN[v].bed} klingen.`]))
        : text(DYN[v].wort);
  const auftrag = { A: "Was bedeutet dieses Zeichen?", B: "Welches Zeichen passt?", C: "Wie heißt das Zeichen ausgeschrieben?", E: "Was bedeutet dieses Wort?", F: "Welches Zeichen gehört zu diesem Wort?" }[art];
  const tipp3 = {
    A: "Welche Buchstaben siehst du im Zeichen, und wofür steht jeder?",
    B: "Welcher Buchstabe passt zu dieser Bedeutung, und wie oft muss er stehen?",
    C: "Aus welchen Buchstaben besteht das Zeichen?",
    E: "Aus welchen Teilen besteht das Wort, und was heißt jeder Teil?",
    F: "Aus welchen Teilen besteht das Wort, und welche Buchstaben gehören dazu?",
  }[art];
  return { ...basis, auftrag, tipps: [tipp1(art), tippFest, tipp3], erklaerung: DYN[v].erkl, reiz, optionen, richtig };
}

// ---------------------------------------------------------------- Dynamik: ordnen

const dynLabel = (v: number, wort: boolean) => (wort ? DYN[v].wort : DYN[v].z);
const dynTausch = (zwei: boolean) => (zwei ? "An zwei Stellen stehen Angaben vertauscht. Lies deine Reihe von links nach rechts: Wo wird es anders, als es sein soll?" : "Zwei Angaben stehen vertauscht. Lies deine Reihe von links nach rechts: An welcher Stelle wird es anders, als es sein soll?");

function dynOrdnenAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const basis = { id: "mu5-dynamik-ordnen", seed, format: "S" as const, ...kopf(ORT_DYNAMIK), titel: "Laut und leise ordnen" };
  const tipp1 = "Lies die Angaben einzeln und stell dir vor, wie laut du jede spielen würdest.";
  const tipp2 = "Zeichen mit p sind leise, Zeichen mit f sind laut, m steht dazwischen. Je mehr gleiche Buchstaben, desto extremer.";

  if (stufe === 1) {
    // Das gesuchte Zeichen ist gleich oft p, pp, f und ff: erst wählen, dann die zwei Gegenspieler auf der anderen Seite
    const lauteste = z.next() < 0.5;
    const richtigIdx = lauteste ? z.pick([4, 5]) : z.pick([0, 1]);
    const gegner = z.auswahl(NUR_LEISE_LAUT.filter((c) => (lauteste ? c < richtigIdx : c > richtigIdx)), 2).sort((a, b) => a - b);
    const drei = [...gegner, richtigIdx].sort((a, b) => a - b);
    const [gegenIdx, mitteIdx] = lauteste ? [gegner[0], gegner[1]] : [gegner[1], gegner[0]];
    const reihe = gemischt(z, drei);
    // vierte Option: ein Zeichen, das im Reiz gar nicht steht
    const fehlt = z.pick(ALLE_DYN.filter((v) => !drei.includes(v)));
    const { optionen, richtig } = mischeOptionen(z, zeichenOpt(DYN[richtigIdx].z), [
      zeichenOpt(DYN[gegenIdx].z, "Prüfe: Ist das Zeichen am leisen oder am lauten Ende? Was war gefragt?", "dynamik-extrem-vertauscht"),
      zeichenOpt(DYN[mitteIdx].z, "Stell dir die drei Zeichen von leise nach laut geordnet vor: Steht deins dann ganz außen oder in der Mitte?", "dynamik-nicht-extrem"),
      zeichenOpt(DYN[fehlt].z, "Dieses Zeichen steht gar nicht in der Aufgabe. Welche drei Zeichen stehen dort?", "dynamik-nicht-extrem"),
    ]);
    return {
      ...basis,
      auftrag: "Welches Zeichen ist gemeint?",
      tipps: [tipp1, tipp2, "Sortiere die drei Zeichen von leise nach laut: Welches steht ganz links, welches ganz rechts?"],
      erklaerung: `Von leise nach laut gilt: pp, p, mp, mf, f, ff. Von den drei Zeichen ist ${DYN[richtigIdx].z} das ${lauteste ? "lauteste" : "leiseste"}.`,
      reiz: text(`Das ${lauteste ? "lauteste" : "leiseste"} Zeichen:\n${reihe.map((v) => DYN[v].z).join(", ")}`),
      optionen,
      richtig,
    };
  }

  const n = stufe === 2 ? 4 : 5;
  let werte: number[] = [];
  let wort = new Set<number>();
  if (stufe === 2) werte = z.auswahl(ALLE_DYN, n).sort((a, b) => a - b);
  else {
    werte = z.auswahl(ALLE_DYN, n).sort((a, b) => a - b);
    // Zeichen und Wörter gemischt: mindestens ein Wort und ein Zeichen, jeder Wert nur in einer Schreibweise
    for (let i = 0; i < 20; i++) {
      wort = new Set(werte.filter(() => z.next() < 0.5));
      if (wort.size > 0 && wort.size < n) break;
    }
    if (wort.size === 0 || wort.size === n) wort = new Set([werte[1]]);
  }
  const aufsteigend = z.next() < 0.5;
  const reihe = aufsteigend ? werte : [...werte].reverse();
  const label = (v: number) => dynLabel(v, wort.has(v));
  const zeigeReiz = gemischt(z, werte);
  const { optionen, richtig } = reihenOptionen(z, reihe, label, ", ", "dynamik", dynTausch);
  const benutzt = werte.filter((v) => wort.has(v)).map((v) => `${DYN[v].wort} ist ${DYN[v].z}`);
  return {
    ...basis,
    auftrag: "Welche Reihe stimmt?",
    tipps: [tipp1, tipp2, aufsteigend ? "Welche Angabe ist am leisesten? Suche dann die nächste." : "Welche Angabe ist am lautesten? Suche dann die nächste."],
    erklaerung: `Von leise nach laut gilt: pp, p, mp, mf, f, ff. Hier also: ${reihe.map((v) => DYN[v].z).join(", ")}${aufsteigend ? "" : " (vom lautesten zum leisesten)"}.${benutzt.length ? ` ${gross(benutzt.join(", "))}.` : ""}`,
    reiz: text(`${aufsteigend ? "Vom leisesten zum lautesten" : "Vom lautesten zum leisesten"}:\n${zeigeReiz.map(label).join(", ")}`),
    optionen,
    richtig,
  };
}

// ---------------------------------------------------------------- Dynamik: Wandel

const WANDEL_LAUTER = ["Die Musik wird nach und nach lauter.", "Die Lautstärke nimmt allmählich zu.", "Die Musik wird immer lauter.", "Aus dem Flüstern wird langsam ein Rufen.", "Der Zug fährt in den Bahnhof ein, das Geräusch wird stärker.", "Die Trommel schwillt Schlag für Schlag an."];
const WANDEL_LEISER = ["Die Musik wird nach und nach leiser.", "Die Lautstärke nimmt allmählich ab.", "Die Musik wird immer leiser.", "Die Band entfernt sich, der Klang verklingt langsam.", "Der Zug fährt aus dem Bahnhof aus, das Geräusch wird schwächer.", "Die Trommel wird Schlag für Schlag sanfter."];
const ZUSTAND_LAUT = ["Die Musik ist laut.", "Das Stück wird laut gespielt.", "Die Blaskapelle spielt den ganzen Marsch über kräftig."];
const ZUSTAND_LEISE = ["Die Musik ist leise.", "Das Stück wird leise gespielt.", "Die Spieluhr klingt den ganzen Abend sanft."];

const H_ZUSTAND_STATT_WANDEL = "Wird es in der Beschreibung nach und nach anders? Prüfe, ob deine Angabe dazu passt.";
/** Hinweis für ein Wandelwort, das statt eines festen Werts gewählt wurde: nennt, was das Wort bedeutet */
const hWandelWort = (wort: string) => `„${wort}“ heißt: allmählich ${wort.startsWith("cresc") ? "lauter" : "leiser"} werden. Steht so eine Veränderung in der Beschreibung?`;

/** Wandelwörter im Reiz: Wort und Kürzel, richtungsgleich */
const WANDEL_CRESC = ["crescendo", "cresc."];
const WANDEL_DIM = ["decrescendo", "decresc.", "diminuendo", "dim."];

function dynWandelAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const basis = { id: "mu5-dynamik-wandel", seed, format: "S" as const, ...kopf(ORT_DYNAMIK), titel: "Lauter und leiser werden" };
  const tipp1 = "Lies genau, ob es um die Lautstärke oder um etwas anderes geht.";
  const tippWandel = "Crescendo kommt vom Wort für ‚wachsen‘. Decrescendo hat die Vorsilbe ‚de‘, die ‚weg‘ oder ‚ab‘ bedeutet. Diminuendo kommt von ‚diminuere‘, also ‚vermindern‘. Alle drei bedeuten ein allmähliches Ändern, keinen Sprung.";
  const tippFest = "Forte heißt laut, piano heißt leise. Beides sind feste Lautstärken, sie bleiben den ganzen Abschnitt gleich.";
  let tipp2 = stufe === 3 ? `${tippWandel} Auch das Zeichen am Anfang zählt: p heißt leise, f laut, m mittel, ein doppelter Buchstabe sehr.` : tippWandel;
  const erklWandel = "Crescendo bedeutet: Es wird allmählich lauter. Decrescendo und diminuendo bedeuten dasselbe: Es wird allmählich leiser.";

  if (stufe === 1) {
    const art = z.pick(["lauter", "leiser", "laut", "leise"] as const);
    const dimWort = z.pick(["decrescendo", "diminuendo"]);
    tipp2 = art === "laut" || art === "leise" ? tippFest : tippWandel;
    const reiz = z.pick({ lauter: WANDEL_LAUTER, leiser: WANDEL_LEISER, laut: ZUSTAND_LAUT, leise: ZUSTAND_LEISE }[art]);
    const o = {
      cresc: (h?: string, c?: string) => opt("crescendo", h, c),
      dim: (h?: string, c?: string) => opt(dimWort, h, c),
      forte: (h?: string, c?: string) => opt("forte", h, c),
      piano: (h?: string, c?: string) => opt("piano", h, c),
    };
    const { optionen, richtig } =
      art === "lauter"
        ? mischeOptionen(z, o.cresc(), [o.dim("Prüfe die Richtung: Wird es bei deiner Angabe lauter oder leiser, und was steht in der Beschreibung?", "dynamik-richtung-vertauscht"), o.forte(H_ZUSTAND_STATT_WANDEL, "dynamik-zustand-statt-wandel"), o.piano(H_ZUSTAND_STATT_WANDEL, "dynamik-zustand-statt-wandel")])
        : art === "leiser"
          ? mischeOptionen(z, o.dim(), [o.cresc("Prüfe die Richtung: Wird es bei deiner Angabe lauter oder leiser, und was steht in der Beschreibung?", "dynamik-richtung-vertauscht"), o.forte(H_ZUSTAND_STATT_WANDEL, "dynamik-zustand-statt-wandel"), o.piano(H_ZUSTAND_STATT_WANDEL, "dynamik-zustand-statt-wandel")])
          : art === "laut"
            ? mischeOptionen(z, o.forte(), [o.piano("Was heißt dein Wort auf Deutsch? Vergleiche das mit der Lautstärke in der Beschreibung.", "dynamik-gegenteil"), o.cresc(hWandelWort("crescendo"), "dynamik-wandel-statt-zustand"), o.dim(hWandelWort(dimWort), "dynamik-wandel-statt-zustand")])
            : mischeOptionen(z, o.piano(), [o.forte("Was heißt dein Wort auf Deutsch? Vergleiche das mit der Lautstärke in der Beschreibung.", "dynamik-gegenteil"), o.cresc(hWandelWort("crescendo"), "dynamik-wandel-statt-zustand"), o.dim(hWandelWort(dimWort), "dynamik-wandel-statt-zustand")]);
    const erklaerung = { lauter: "Crescendo bedeutet: Es wird allmählich lauter.", leiser: `${gross(dimWort)} bedeutet: Es wird allmählich leiser. Decrescendo und diminuendo bedeuten dasselbe.`, laut: "Forte bedeutet: laut. Die Lautstärke bleibt gleich, es verändert sich nichts.", leise: "Piano bedeutet: leise. Die Lautstärke bleibt gleich, es verändert sich nichts." }[art];
    return {
      ...basis,
      auftrag: "Welche Angabe steht dafür?",
      tipps: [tipp1, tipp2, art === "lauter" || art === "leiser" ? "Wächst oder schrumpft die Lautstärke in der Beschreibung?" : "Verändert sich die Lautstärke in der Beschreibung, oder bleibt sie, wie sie ist?"],
      erklaerung,
      reiz: text(reiz),
      optionen,
      richtig,
    };
  }

  if (stufe === 2) {
    const form = z.pick(["kuerzel", "kuerzel", "bedeutung", "gabel"] as const);
    const BED = { lauter: "allmählich lauter werden", leiser: "allmählich leiser werden", schneller: "allmählich schneller werden", langsamer: "allmählich langsamer werden" };
    if (form === "bedeutung") {
      const lauter = z.next() < 0.5;
      const kurz = lauter ? "cresc." : z.pick(["decresc.", "dim."]);
      const andere = lauter ? z.pick(["decresc.", "dim."]) : "cresc.";
      const { optionen, richtig } = mischeOptionen(z, opt(kurz), [
        opt(andere, "Prüfe die Richtung: Wohin zeigt die Beschreibung, und wohin dein Kürzel?", "dynamik-richtung-vertauscht"),
        opt("f", H_ZUSTAND_STATT_WANDEL, "dynamik-zustand-statt-wandel"),
        opt("p", H_ZUSTAND_STATT_WANDEL, "dynamik-zustand-statt-wandel"),
      ]);
      return {
        ...basis,
        auftrag: "Welche Angabe passt?",
        tipps: [tipp1, tipp2, "Wächst oder schrumpft die Lautstärke in der Beschreibung?"],
        erklaerung: `${erklWandel} Hier: ${kurz} steht für ${lauter ? "crescendo" : kurz === "dim." ? "diminuendo" : "decrescendo"}.`,
        reiz: text(z.pick(lauter ? ["Die Musik wird allmählich lauter.", "Die Lautstärke wächst Schritt für Schritt.", "Der Chor singt mit jeder Zeile kräftiger.", "Der Applaus schwillt langsam an."] : ["Die Musik wird allmählich leiser.", "Die Lautstärke nimmt Schritt für Schritt ab.", "Der Chor singt mit jeder Zeile zarter.", "Der Applaus ebbt langsam ab."])),
        optionen,
        richtig,
      };
    }
    const lauter = z.next() < 0.5;
    const reiz: Anzeige = form === "gabel" ? { art: "gabel", richtung: lauter ? "auf" : "zu" } : text(lauter ? "cresc." : z.pick(["decresc.", "dim."]));
    const hRichtung = form === "gabel" ? "Wie sieht das Zeichen am Anfang aus, wie am Ende?" : "Aus welchem Wort kommt das gezeigte Kürzel, und in welche Richtung geht dieses Wort?";
    const hTempo = "Deine Antwort spricht von der Geschwindigkeit. Geht es bei der gezeigten Angabe um das Tempo oder um die Lautstärke?";
    const { optionen, richtig } = mischeOptionen(z, opt(lauter ? BED.lauter : BED.leiser), [
      opt(lauter ? BED.leiser : BED.lauter, hRichtung, "dynamik-richtung-vertauscht"),
      opt(BED.schneller, hTempo, "dynamik-statt-tempo"),
      opt(BED.langsamer, hTempo, "dynamik-statt-tempo"),
    ]);
    return {
      ...basis,
      auftrag: form === "gabel" ? "Was bedeutet dieses Zeichen?" : "Was bedeutet diese Angabe?",
      tipps: [tipp1, tipp2, form === "gabel" ? "Wo ist das Zeichen weit, wo schmal?" : "Aus welchem Wort kommt das Kürzel, und was heißt dieses Wort?"],
      erklaerung: form === "gabel" ? `${erklWandel} Die Gabel < ist crescendo, die Gabel > ist decrescendo.` : erklWandel,
      reiz,
      optionen,
      richtig,
    };
  }

  // Stufe 3: Gebraucht werden die Anfangsdynamik und das Wandelwort (bzw. die Reihenfolge zweier Wandelwörter). Alle Optionen ändern
  // allmählich; sie bilden ein 2×2-Raster aus Anfang und Richtung, jedes Merkmal ist in zwei Optionen richtig und in zwei falsch
  const r = (l: boolean) => (l ? "lauter" : "leiser");
  const zweiteilig = z.next() >= 0.55;
  const lauter = z.next() < 0.5; // einteilig: Richtung; zweiteilig: Richtung des ersten Worts
  // Anfang: nie am Rand in Richtung des (ersten) Worts (kein „sehr laut, wird lauter“). Dasselbe gilt für den falschen Anfang, damit
  // weder ein „sehr“ am Anfang noch ein Weiterlaufen über den Rand die Option mit dem falschen Anfang verrät
  const startPool = lauter ? [0, 1, 2, 3, 4] : [1, 2, 3, 4, 5];
  const start = z.pick(startPool);
  // falscher Anfang: auf der anderen Seite (leise gegen laut) und mindestens zwei Stufen entfernt
  const startFalsch = z.pick(startPool.filter((v) => dynSeite(v) !== dynSeite(start) && Math.abs(v - start) >= 2));
  const w1 = z.pick(lauter ? WANDEL_CRESC : WANDEL_DIM);
  const w2 = z.pick(lauter ? WANDEL_DIM : WANDEL_CRESC);
  const beschreibung = (startOk: boolean, richtungOk: boolean) => {
    const b = DYN[startOk ? start : startFalsch].bed;
    const l = richtungOk === lauter;
    return zweiteilig ? `Die Musik beginnt ${b}, wird allmählich ${r(l)} und dann allmählich ${r(!l)}.` : `Die Musik beginnt ${b} und wird dann allmählich ${r(l)}.`;
  };
  const hRichtung = zweiteilig
    ? "Lies die beiden Wörter im Text noch einmal: Wird es jeweils lauter oder leiser, und in welcher Reihenfolge?"
    : "Lies das Wort im Text noch einmal: Wird es lauter oder leiser, und was sagt deine Beschreibung?";
  const hStart = `Wie laut ist ${DYN[start].z}? Prüfe, ob der Anfang deiner Beschreibung dazu passt.`;
  const { optionen, richtig } = mischeOptionen(z, opt(beschreibung(true, true)), [
    opt(beschreibung(true, false), hRichtung, "dynamik-richtung-vertauscht"),
    opt(beschreibung(false, true), hStart, "dynamik-gegenteil"),
    opt(beschreibung(false, false), hRichtung, "dynamik-richtung-vertauscht"),
  ]);
  const erklWort = (l: boolean) => (l ? "Crescendo bedeutet: Es wird allmählich lauter." : "Decrescendo und diminuendo bedeuten: Es wird allmählich leiser.");
  return {
    ...basis,
    auftrag: "Welche Beschreibung passt zum Text?",
    tipps: [
      tipp1,
      tipp2,
      zweiteilig
        ? `Wie laut ist ${DYN[start].z}? Und was bedeuten die beiden Wörter danach, in dieser Reihenfolge?`
        : `Wie laut ist ${DYN[start].z}? Und was bedeutet das Wort danach?`,
    ],
    erklaerung: zweiteilig
      ? `${DYN[start].z} heißt ${DYN[start].bed}. ${erklWort(lauter)} ${erklWort(!lauter)} Erst wird es also allmählich ${r(lauter)}, dann allmählich ${r(!lauter)}.`
      : `${DYN[start].z} heißt ${DYN[start].bed}. ${erklWort(lauter)}`,
    reiz: text(zweiteilig ? `Der Abschnitt beginnt ${DYN[start].z}. Dann steht ${w1}, danach ${satzEnde(w2)}` : `Der Abschnitt beginnt ${DYN[start].z}. Dann steht ${satzEnde(w1)}`),
    optionen,
    richtig,
  };
}

// ---------------------------------------------------------------- Tempo: Tabelle

interface Tempo {
  w: string;
  bed: string;
}
/** Largo, Adagio, Andante, Moderato, Allegro, Presto: Index 0 bis 5, vom langsamsten zum schnellsten (Reihe vom Lehrwerk zu bestätigen) */
const TEMPO: readonly Tempo[] = [
  { w: "Largo", bed: "sehr langsam und breit" },
  { w: "Adagio", bed: "langsam und getragen" },
  { w: "Andante", bed: "ruhig gehend" },
  { w: "Moderato", bed: "mäßig, in mittlerem Tempo" },
  { w: "Allegro", bed: "schnell und lebhaft" },
  { w: "Presto", bed: "sehr schnell" },
];
const ALLE_TEMPO = [0, 1, 2, 3, 4, 5];
const TEMPO_STUFE1 = [0, 2, 4, 5];
/** Regel 3: Largo/Adagio, Adagio/Andante und Andante/Moderato stehen nie zusammen in einem Optionssatz */
const tempoVerboten = (a: number, b: number) => Math.abs(a - b) === 1 && Math.min(a, b) <= 2;
const tempoCode = (v: number, c: number) => (Math.abs(v - c) <= 2 ? "tempo-nachbar" : "tempo-gegenteil");
const H_TEMPO_GEGENTEIL = "Passt die Option zu einem eiligen oder zu einem ruhigen Stück?";
const H_TEMPO_LAUTSTAERKE = "Geht es in deiner Antwort um Lautstärke oder um Geschwindigkeit? Was ist gefragt?";

/** Zwei Tempo-Ablenker, die zusammen mit dem Ziel keinen verbotenen Nachbarn enthalten */
function tempoPaar(z: Zufall, ziel: number, pool: readonly number[], naheBevorzugt = false): [number, number] {
  const rest = pool.filter((c) => c !== ziel && !tempoVerboten(ziel, c));
  const paare: [number, number][] = [];
  for (let i = 0; i < rest.length; i++) for (let j = i + 1; j < rest.length; j++) if (!tempoVerboten(rest[i], rest[j])) paare.push([rest[i], rest[j]]);
  // Stufe 2: mindestens ein Ablenker liegt zwei Plätze entfernt (Nachbarbegriff), sonst genügt „eilig oder ruhig“
  const nah = paare.filter(([a, b]) => Math.abs(a - ziel) === 2 || Math.abs(b - ziel) === 2);
  return z.pick(naheBevorzugt && nah.length > 0 ? nah : paare);
}

// ---------------------------------------------------------------- Tempo: Bedeutung

const SZENEN_TEMPO: Record<number, readonly string[]> = {
  0: ["Ein riesiges Schiff schiebt sich schwer aus dem Hafen.", "Die Nebelhörner klingen weit und schwer über das Wasser.", "Ein Gletscher schiebt sich kaum merklich ins Tal."],
  1: ["Ein Schwan gleitet würdevoll über den stillen See.", "Die Sonne sinkt friedlich hinter die Hügel.", "Ein Wiegenlied trägt das Kind sanft in den Schlaf."],
  2: ["Die Familie geht am Sonntag gemütlich spazieren.", "Du schlenderst entspannt zur Schule.", "Ein Wanderer geht im Gleichschritt durch den Wald."],
  3: ["Die Klasse marschiert im gleichmäßigen Schritt über den Hof.", "Der Zug rollt gleichmäßig über die Brücke.", "Die Radfahrer treten im Gleichtakt in die Pedale."],
  4: ["Kinder rennen fröhlich über die Wiese.", "Auf dem Dorffest wird ausgelassen getanzt.", "Ein munterer Hund springt hinter einem Ball her.", "Auf dem Markt herrscht lebhaftes Treiben."],
  5: ["Eine Verfolgungsjagd rast durch die ganze Stadt.", "Der Sturm peitscht atemlos über das Feld.", "Die Feuerwehr stürmt los, jede Sekunde zählt.", "Ein Rennwagen jagt über die Zielgerade."],
};
/** gültige Ablenkersätze je Szene (Regel 3: nebeneinanderliegende Begriffe bis Moderato und Allegro/Presto nie zusammen) */
const SZENEN_ABLENKER: Record<number, readonly (readonly [number, number])[]> = {
  0: [[2, 4], [2, 5], [3, 4], [3, 5]],
  1: [[3, 4], [3, 5]],
  2: [[0, 4], [0, 5]],
  3: [[0, 5], [1, 5], [0, 4], [1, 4]],
  4: [[0, 2], [0, 3], [1, 3]],
  5: [[0, 2], [0, 3], [1, 3]],
};

function tempoBedeutungAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const basis = { id: "mu5-tempo-bedeutung", seed, format: "S" as const, ...kopf(ORT_TEMPO), titel: "Tempobezeichnungen" };
  const tipp1 = "Tempobegriffe sind italienische Wörter, die sagen, wie schnell gespielt wird. Sie stehen am Anfang eines Stücks.";
  const tipp2 = "Teile die Begriffe zuerst grob ein: Gehört die Beschreibung zu den langsamen, den mittleren oder den schnellen Begriffen?";

  if (stufe === 3) {
    const v = z.pick(ALLE_TEMPO);
    const szene = z.pick(SZENEN_TEMPO[v]);
    const [a, b] = z.pick(SZENEN_ABLENKER[v]);
    const mach = (c: number): Opt => {
      const nichtExtrem = (v === 0 && (c === 2 || c === 3)) || (v === 5 && c === 3);
      if (nichtExtrem) {
        const h =
          c === 2
            ? "Andante heißt ruhig gehend. Ist die Szene so langsam wie Gehen oder noch viel langsamer und schwerer?"
            : v === 0
              ? "Moderato heißt mäßig, also ein mittleres Tempo. Ist die Szene mittel oder noch viel langsamer und schwerer?"
              : "Moderato heißt mäßig, also ein mittleres Tempo. Ist die Szene nur mittel oder noch viel schneller?";
        return opt(TEMPO[c].w, h, "tempo-nicht-extrem");
      }
      if (Math.abs(v - c) <= 2) return opt(TEMPO[c].w, `„${TEMPO[c].w}“ bedeutet ${TEMPO[c].bed}. Ist das schneller oder langsamer als das, was in der Szene geschieht?`, "tempo-nachbar");
      return opt(TEMPO[c].w, H_TEMPO_GEGENTEIL, "tempo-gegenteil");
    };
    // Bei Adagio gäbe es sonst nur langsamere Ablenker: In jeder Szene steht deshalb ein Wort für die Lautstärke dabei
    const extra = opt(z.pick(["piano", "forte"]), H_TEMPO_LAUTSTAERKE, "tempo-statt-lautstaerke");
    const { optionen, richtig } = mischeOptionen(z, opt(TEMPO[v].w), [mach(a), mach(b), extra]);
    return {
      ...basis,
      auftrag: "Welche Tempobezeichnung passt am besten?",
      tipps: [tipp1, tipp2, "Passt die Szene zu einem langsamen, mittleren oder schnellen Stück? Welche Option gehört zu dieser Gruppe?"],
      erklaerung: `„${TEMPO[v].w}“ bedeutet ${TEMPO[v].bed}. Das passt zu dieser Szene.`,
      reiz: text(szene),
      optionen,
      richtig,
    };
  }

  const pool = stufe === 1 ? TEMPO_STUFE1 : ALLE_TEMPO;
  const v = z.pick(pool);
  const [a, b] = tempoPaar(z, v, pool, stufe === 2);
  const beschreibung = z.next() < 0.5; // true: Reiz Begriff, Optionen Bedeutungen (A)
  const laut = z.next() < 0.5;
  const mach = (c: number): Opt => {
    const h = Math.abs(v - c) <= 2 ? (beschreibung ? `„${TEMPO[c].bed}“ gehört zu ${TEMPO[c].w}. Ist das schneller oder langsamer als die gezeigte Angabe?` : `„${TEMPO[c].w}“ bedeutet ${TEMPO[c].bed}. Ist das schneller oder langsamer als die Beschreibung?`) : H_TEMPO_GEGENTEIL;
    return opt(beschreibung ? TEMPO[c].bed : TEMPO[c].w, h, tempoCode(v, c));
  };
  const lautstaerke = beschreibung ? opt(laut ? "laut" : "leise", H_TEMPO_LAUTSTAERKE, "tempo-statt-lautstaerke") : opt(laut ? "forte" : "piano", H_TEMPO_LAUTSTAERKE, "tempo-statt-lautstaerke");
  const { optionen, richtig } = mischeOptionen(z, opt(beschreibung ? TEMPO[v].bed : TEMPO[v].w), [mach(a), mach(b), lautstaerke]);
  const reiz = beschreibung
    ? text(z.pick([`Über dem Stück steht „${TEMPO[v].w}“.`, `Zu Beginn des Stücks steht „${TEMPO[v].w}“.`]))
    : text(z.pick([`Das Stück soll ${TEMPO[v].bed} gespielt werden.`, `Gemeint ist ein Tempo, das so beschrieben wird: ${TEMPO[v].bed}.`]));
  return {
    ...basis,
    auftrag: beschreibung ? "Wie sollst du spielen?" : "Welche Angabe steht über dem Stück?",
    tipps: [tipp1, tipp2, beschreibung ? `Passt „${TEMPO[v].w}“ zu einem langsamen, mittleren oder schnellen Stück? Welche Option gehört zu dieser Gruppe?` : "Passt die Beschreibung zu einem langsamen, mittleren oder schnellen Stück? Welche Option gehört zu dieser Gruppe?"],
    erklaerung: `„${TEMPO[v].w}“ bedeutet ${TEMPO[v].bed}.`,
    reiz,
    optionen,
    richtig,
  };
}

// ---------------------------------------------------------------- Tempo: ordnen

const tempoTausch = (zwei: boolean) => `${zwei ? "An zwei Stellen stehen Begriffe" : "Zwei Begriffe stehen"} in der falschen Reihenfolge. Lies deine Reihe von links nach rechts: ${zwei ? "Wo" : "An welcher Stelle"} wird es anders, als es sein soll?`;
const tempoTauschBed = (zwei: boolean) => `${zwei ? "An zwei Stellen stehen Angaben" : "Zwei Angaben stehen"} in der falschen Reihenfolge. Lies deine Reihe von links nach rechts: ${zwei ? "Wo" : "An welcher Stelle"} wird es anders, als es sein soll?`;
/** Paare, die schwer zu trennen sind: höchstens eines je Optionssatz wird vertauscht */
const tempoHart = (a: number, b: number) => (a === 0 && b === 1) || (a === 1 && b === 0) || (a === 2 && b === 3) || (a === 3 && b === 2);

function tempoOrdnenAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const basis = { id: "mu5-tempo-ordnen", seed, format: "S" as const, ...kopf(ORT_TEMPO), titel: "Tempo ordnen" };
  const tipp1 = "Tempobegriffe sagen, wie schnell gespielt wird. Sortiere nach Geschwindigkeit, nicht nach dem Alphabet.";
  // Tipp 2 nennt nur die Gruppen, die Reihenfolge innerhalb einer Gruppe findet das Kind selbst
  const tippReihe = "Teile die Begriffe zuerst in Gruppen: Largo und Adagio sind langsam, Andante und Moderato mittel, Allegro und Presto schnell.";
  const tippBed = "Teile die Bedeutungen zuerst in Gruppen: Welche sind langsam, welche mittel, welche schnell? Innerhalb einer Gruppe hilft ein „sehr“ oder ein „etwas“ beim Ordnen.";
  const ganzeReihe = "Die ganze Reihe: Largo (sehr langsam und breit), Adagio (langsam und getragen), Andante (ruhig gehend), Moderato (mäßig), Allegro (schnell und lebhaft), Presto (sehr schnell).";

  if (stufe === 1) {
    const drei = z.auswahl(ALLE_TEMPO, 3).sort((a, b) => a - b);
    const schnellste = z.next() < 0.5;
    const [richtigIdx, gegenIdx, mitteIdx] = schnellste ? [drei[2], drei[0], drei[1]] : [drei[0], drei[2], drei[1]];
    const reihe = gemischt(z, drei);
    const { optionen, richtig } = mischeOptionen(z, opt(TEMPO[richtigIdx].w), [
      opt(TEMPO[gegenIdx].w, "Prüfe: Ist der Begriff am langsamen oder am schnellen Ende? Was war gefragt?", "tempo-extrem-vertauscht"),
      opt(TEMPO[mitteIdx].w, "Stell dir die drei Begriffe von langsam nach schnell geordnet vor: Steht deiner dann ganz außen oder in der Mitte?", "tempo-nicht-extrem"),
    ]);
    return {
      ...basis,
      auftrag: "Welcher Begriff ist gemeint?",
      tipps: [tipp1, tippReihe, "Ordne die drei Begriffe im Kopf von langsam nach schnell: Welcher steht am Anfang, welcher am Ende?"],
      erklaerung: `Von langsam nach schnell: ${drei.map((v) => TEMPO[v].w).join(", ")}. Der ${schnellste ? "schnellste" : "langsamste"} Begriff ist ${TEMPO[richtigIdx].w}. ${ganzeReihe}`,
      reiz: text(`Der ${schnellste ? "schnellste" : "langsamste"} Begriff:\n${reihe.map((v) => TEMPO[v].w).join(", ")}`),
      optionen,
      richtig,
    };
  }

  const bedeutung = stufe === 3 && z.next() < 0.5;
  const tipp2 = bedeutung ? tippBed : tippReihe;
  const n = stufe === 2 ? 4 : 5;
  const werte = z.auswahl(ALLE_TEMPO, n).sort((a, b) => a - b);
  const aufsteigend = z.next() < 0.5;
  const reihe = aufsteigend ? werte : [...werte].reverse();
  const label = (v: number) => (bedeutung ? TEMPO[v].bed : TEMPO[v].w);
  const zeigeReiz = gemischt(z, werte);
  const { optionen, richtig } = reihenOptionen(z, reihe, label, bedeutung ? "; " : ", ", "tempo", bedeutung ? tempoTauschBed : tempoTausch, tempoHart);
  return {
    ...basis,
    auftrag: "Welche Reihe stimmt?",
    tipps: [tipp1, tipp2, "Welcher Begriff deiner Auswahl ist am langsamsten, welcher am schnellsten?"],
    erklaerung: `Von langsam nach schnell: ${werte.map((v) => TEMPO[v].w).join(", ")}.${bedeutung ? ` Die Bedeutungen gehören der Reihe nach zu diesen Begriffen.` : ""} ${ganzeReihe}`,
    reiz: text(`${aufsteigend ? "Vom langsamsten zum schnellsten" : "Vom schnellsten zum langsamsten"}:\n${zeigeReiz.map(label).join(bedeutung ? "; " : ", ")}`),
    optionen,
    richtig,
  };
}

// ---------------------------------------------------------------- Tempo: Wandel

const T_SCHNELLER = ["Die Musik wird nach und nach schneller.", "Das Tempo zieht allmählich an.", "Das Stück wird schneller.", "Der Läufer legt auf der Zielgeraden zu.", "Die Rakete beschleunigt immer weiter.", "Der Tanz nimmt Runde für Runde Fahrt auf."];
const T_LANGSAMER = ["Die Musik wird nach und nach langsamer.", "Die Musik bremst allmählich ab.", "Das Tempo wird allmählich langsamer.", "Der müde Wanderer wird mit jedem Schritt langsamer.", "Der Zug rollt aus und hält am Ende an.", "Das Karussell dreht sich Runde für Runde langsamer."];
const H_T_RICHTUNG = "Prüfe, ob deine Angabe das Tempo anzieht oder bremst. Was steht in der Beschreibung?";
const H_T_LAUTSTAERKE = "Deine Angabe ändert die Lautstärke. Geht es hier um die Lautstärke oder um das Tempo?";
const T_WORT_BED = (w: string) => (w === "accelerando" ? "allmählich schneller werden" : w === "a tempo" ? A_TEMPO_BED : "allmählich langsamer werden");
/** Hinweis zu einer gewählten Tempo-Angabe: nennt, was sie bedeutet, und fragt nach der Beschreibung */
const hTempoWort = (w: string, frage: string) => `„${w}“ heißt: ${T_WORT_BED(w)}. ${frage}`;
const H_A_TEMPO_BED = "Was heißt ‚tempo‘, und was könnte das ‚a‘ davor bedeuten?";
const H_A_TEMPO_VERLAUF = "Was geschieht nach „a tempo“ mit dem Tempo? Vergleiche das Ende deiner Beschreibung mit dem Anfang.";
const A_TEMPO_BED = "wieder im Tempo von vorher";

/** Gradwort je Starttempo in Stufe 3 */
const T_GRAD: Record<number, string> = { 0: "sehr langsam", 1: "langsam", 2: "ruhig", 3: "mittelschnell", 4: "schnell", 5: "sehr schnell" };

function tempoWandelAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const basis = { id: "mu5-tempo-wandel", seed, format: "S" as const, ...kopf(ORT_TEMPO), titel: "Schneller und langsamer werden" };
  const tipp1 = "Lies, ob es um Lautstärke oder um Tempo geht. Diese Übung fragt nach dem Tempo.";
  const tippRichtung = "Accelerando: Das Tempo zieht an. Ritardando oder rallentando: Das Tempo wird langsamer.";
  const tipp2 = stufe === 1 ? tippRichtung : stufe === 2 ? `${tippRichtung} ‚A tempo‘ heißt ‚wieder im Zeitmaß von vorher‘.` : `${tippRichtung} ‚A tempo‘ heißt ‚wieder im Zeitmaß von vorher‘. Auch der Tempobegriff am Anfang zählt: Largo und Adagio sind langsam, Andante und Moderato mittel, Allegro und Presto schnell.`;
  const erkl = "Accelerando heißt: allmählich schneller werden. Ritardando oder rallentando heißt: allmählich langsamer werden. ‚A tempo‘ heißt: wieder im Zeitmaß von vorher, im ursprünglichen Tempo.";

  if (stufe === 1) {
    const schneller = z.next() < 0.5;
    const rit = z.pick(["ritardando", "rallentando"]);
    const dim = z.pick(["decrescendo", "diminuendo"]);
    const richtigText = schneller ? "accelerando" : rit;
    const gegen = schneller ? rit : "accelerando";
    const { optionen, richtig } = mischeOptionen(z, opt(richtigText), [
      opt(gegen, hTempoWort(gegen, "Zieht das Tempo in der Beschreibung an oder bremst es?"), "tempo-richtung-vertauscht"),
      opt("crescendo", H_T_LAUTSTAERKE, "tempo-statt-lautstaerke"),
      opt(dim, H_T_LAUTSTAERKE, "tempo-statt-lautstaerke"),
    ]);
    return {
      ...basis,
      auftrag: "Welche Angabe steht dafür?",
      tipps: [tipp1, tipp2, "Wird das Stück in der Beschreibung schneller oder langsamer?"],
      erklaerung: schneller ? "Accelerando heißt: allmählich schneller werden." : "Ritardando und rallentando heißen: allmählich langsamer werden.",
      reiz: text(z.pick(schneller ? T_SCHNELLER : T_LANGSAMER)),
      optionen,
      richtig,
    };
  }

  if (stufe === 2) {
    // Jeder Optionssatz enthält dieselben Bausteine (schneller, langsamer, wieder wie vorher, eine Lautstärke): so verrät weder
    // Form noch Satzbau, ob „a tempo“ gesucht ist
    const reizArt = z.pick(["accel", "rit", "atempo"] as const);
    const kuerzelReiz = z.next() < 0.6; // Reiz Kürzel, Optionen Bedeutungen
    const lautAngabe = z.pick(["crescendo", "decrescendo", "diminuendo"]);
    const hZurueck = "Dieser Text beschreibt die Rückkehr zum alten Tempo. Sagt die gezeigte Angabe das?";
    const hNachNachUndNach = "Deine Option meint ein Ändern nach und nach. Was heißt „a tempo“ dagegen?";
    if (kuerzelReiz) {
      const reiz = reizArt === "accel" ? "accel." : reizArt === "rit" ? z.pick(["rit.", "rall."]) : "a tempo";
      const bed = { accel: "allmählich schneller werden", rit: "allmählich langsamer werden", atempo: A_TEMPO_BED };
      const lautBed = lautAngabe === "crescendo" ? "allmählich lauter werden" : "allmählich leiser werden";
      const falsche: Opt[] = [
        reizArt !== "accel" ? opt(bed.accel, reizArt === "atempo" ? hNachNachUndNach : H_T_RICHTUNG, reizArt === "atempo" ? "tempo-a-tempo-falsch" : "tempo-richtung-vertauscht") : null,
        reizArt !== "rit" ? opt(bed.rit, reizArt === "atempo" ? hNachNachUndNach : H_T_RICHTUNG, reizArt === "atempo" ? "tempo-a-tempo-falsch" : "tempo-richtung-vertauscht") : null,
        reizArt !== "atempo" ? opt(bed.atempo, hZurueck, "tempo-a-tempo-falsch") : null,
        opt(lautBed, H_T_LAUTSTAERKE, "tempo-statt-lautstaerke"),
      ].filter((o): o is Opt => o !== null);
      const { optionen, richtig } = mischeOptionen(z, opt(bed[reizArt]), falsche);
      return {
        ...basis,
        auftrag: "Was bedeutet diese Angabe?",
        tipps: [tipp1, tipp2, reizArt === "atempo" ? "Was heißt „tempo“ hier? Und wohin führt das „a“, zurück oder vorwärts?" : `Aus welchem Wort kommt „${reiz}“, und was heißt dieses Wort?`],
        erklaerung: erkl,
        reiz: text(reiz),
        optionen,
        richtig,
      };
    }
    const reiz = { accel: z.pick(T_SCHNELLER), rit: z.pick(T_LANGSAMER), atempo: z.pick(["Danach soll das Stück wieder im ursprünglichen Tempo weitergehen.", "Nach der Mitte geht es wieder so weiter wie am Anfang.", "Das Stück kehrt zum Tempo vom Anfang zurück.", "Der Abschnitt soll im alten Tempo weiterlaufen."]) }[reizArt];
    const ritW = z.pick(["ritardando", "rallentando"]);
    const ang = { accel: "accelerando", rit: ritW, atempo: "a tempo" };
    const falsche: Opt[] = [
      reizArt !== "accel" ? opt("accelerando", hTempoWort("accelerando", reizArt === "atempo" ? "Soll sich das Tempo hier nach und nach ändern oder zum alten Tempo zurückkehren?" : "Zieht das Tempo in der Beschreibung an oder bremst es?"), reizArt === "atempo" ? "tempo-a-tempo-falsch" : "tempo-richtung-vertauscht") : null,
      reizArt !== "rit" ? opt(ritW, hTempoWort(ritW, reizArt === "atempo" ? "Soll sich das Tempo hier nach und nach ändern oder zum alten Tempo zurückkehren?" : "Zieht das Tempo in der Beschreibung an oder bremst es?"), reizArt === "atempo" ? "tempo-a-tempo-falsch" : "tempo-richtung-vertauscht") : null,
      reizArt !== "atempo" ? opt("a tempo", hTempoWort("a tempo", "Steht in der Beschreibung etwas vom alten Tempo?"), "tempo-a-tempo-falsch") : null,
      opt(lautAngabe, H_T_LAUTSTAERKE, "tempo-statt-lautstaerke"),
    ].filter((o): o is Opt => o !== null);
    const { optionen, richtig } = mischeOptionen(z, opt(ang[reizArt]), falsche);
    return {
      ...basis,
      auftrag: "Welche Angabe passt?",
      tipps: [tipp1, tipp2, "Wird das Stück in der Beschreibung schneller, langsamer oder wieder wie vorher?"],
      erklaerung: erkl,
      reiz: text(reiz),
      optionen,
      richtig,
    };
  }

  // Stufe 3: Verlauf. Gebraucht werden das Anfangstempo und das Wandelwort (bei „a tempo“ auch der Schluss). Alle Optionen ändern
  // allmählich; sie bilden ein 2×2-Raster aus zwei dieser Merkmale, jedes Merkmal ist in zwei Optionen richtig und in zwei falsch
  const muster = z.pick(["a", "b", "c"] as const);
  const startPool = muster === "a" ? [0, 1, 2, 3, 4] : [1, 2, 3, 4, 5];
  const start = z.pick(startPool);
  // falscher Anfang: mindestens drei Plätze entfernt, also klar aus einer anderen Gruppe
  const startFalsch = z.pick(ALLE_TEMPO.filter((v) => Math.abs(v - start) >= 3));
  const wortAcc = z.pick(["accel.", "accelerando"]);
  const wortRit = z.pick(["rit.", "rall.", "ritardando", "rallentando"]);
  const reizSatz = z.pick([`Das Stück beginnt ${TEMPO[start].w}.`, `Der Abschnitt startet im Tempo ${TEMPO[start].w}.`, `Zu Beginn steht ${TEMPO[start].w}.`]);
  const dann = z.pick(["Dann steht", "Danach steht", "Später steht"]);
  const schneller = muster === "a";
  const atempo = muster === "c";
  const reiz = atempo ? `${reizSatz} ${dann} ${satzEnde(wortRit)} Anschließend steht a tempo` : `${reizSatz} ${dann} ${schneller ? wortAcc : wortRit}`;
  const hTRichtung = "Lies das Wort im Text noch einmal: Wird das Tempo schneller oder langsamer, und was sagt deine Beschreibung?";
  const hTStart = `Wie schnell ist ${TEMPO[start].w}? Prüfe, ob der Anfang deiner Beschreibung dazu passt.`;
  type Merkmal = "start" | "richtung" | "ende";
  const beschreibung = (falsch: readonly Merkmal[]) => {
    const g = T_GRAD[falsch.includes("start") ? startFalsch : start];
    const mitte = falsch.includes("richtung") !== schneller;
    const r = mitte ? "schneller" : "langsamer";
    if (!atempo) return `Erst ${g}, dann allmählich ${r}.`;
    return `Erst ${g}, dann allmählich ${r}, ${falsch.includes("ende") ? `dann bleibt es so ${mitte ? "schnell" : "langsam"}` : `dann wieder ${g}`}.`;
  };
  const achsen: readonly [Merkmal, Merkmal] = atempo ? z.pick([["start", "richtung"], ["start", "ende"], ["richtung", "ende"]] as const) : ["start", "richtung"];
  const richtigText = beschreibung([]);
  const falsche = [[achsen[0]], [achsen[1]], [achsen[0], achsen[1]]].map((f) =>
    f.includes("richtung")
      ? opt(beschreibung(f), hTRichtung, "tempo-richtung-vertauscht")
      : f.includes("start")
        ? opt(beschreibung(f), hTStart, "tempo-gegenteil")
        : opt(beschreibung(f), H_A_TEMPO_VERLAUF, "tempo-a-tempo-falsch"),
  );
  const erklaerung = atempo
    ? `Ritardando und rallentando heißen: allmählich langsamer werden. „A tempo“ heißt: wieder im ursprünglichen Tempo. ${TEMPO[start].w} heißt ${TEMPO[start].bed}, dann wird es allmählich langsamer und kehrt danach zum Anfangstempo zurück.`
    : schneller
      ? `Accelerando heißt: allmählich schneller werden. ${TEMPO[start].w} heißt ${TEMPO[start].bed}, danach wird es allmählich schneller.`
      : `Ritardando und rallentando heißen: allmählich langsamer werden. ${TEMPO[start].w} heißt ${TEMPO[start].bed}, danach wird es allmählich langsamer.`;
  const { optionen, richtig } = mischeOptionen(z, opt(richtigText), falsche);
  return {
    ...basis,
    auftrag: "Welche Beschreibung passt zum Text?",
    tipps: [tipp1, tipp2, `Wie schnell ist ${TEMPO[start].w}? Und was geschieht nach ${atempo ? "dem Wort, das das Tempo ändert, und nach „a tempo“" : "dem Wort, das das Tempo ändert"}?`],
    erklaerung,
    reiz: text(satzEnde(reiz)),
    optionen,
    richtig,
  };
}

// ---------------------------------------------------------------- Spielweise: Tabelle

interface Artik {
  w: string;
  bed: string;
  /** Bedeutung als Antwortoption: ähnlich lang wie die der anderen, damit die Länge die Lösung nicht verrät */
  opt: string;
  /** Fehlbedeutung (Richtung A) mit Fehlercode */
  fehl: string;
  fehlCode: string;
  fehlHinweis: string;
  szenen: readonly string[];
}
/** staccato, legato, Akzent, Fermate: Index 0 bis 3 */
const ARTIK: readonly Artik[] = [
  {
    w: "staccato",
    bed: "kurz und abgesetzt",
    opt: "kurz und abgesetzt gespielt",
    fehl: "leise und zart gespielt",
    fehlCode: "artikulation-staccato-als-leise",
    fehlHinweis: "Sagt „staccato“ etwas über die Lautstärke oder darüber, wie die Töne aufeinander folgen?",
    szenen: ["Ein Hüpfspiel: Jeder Ton soll federn.", "Die Töne sollen wie kleine Hüpfer klingen, mit Luft dazwischen.", "Die Töne sollen einzeln und kurz klingen, wie Wassertropfen auf Stein.", "Die Töne springen wie Gummibälle über den Boden."],
  },
  {
    w: "legato",
    bed: "gebunden, ohne Lücke zwischen den Tönen",
    opt: "gebunden, ohne Lücke zwischen den Tönen",
    fehl: "langsam und ruhig gespielt",
    fehlCode: "artikulation-legato-als-langsam",
    fehlHinweis: "Sagt „legato“ etwas über das Tempo oder darüber, wie die Töne zusammenhängen?",
    szenen: ["Ein Lied soll wie gesungen fließen, die Stimme setzt nie ab.", "Die Melodie soll singend ineinander übergehen.", "Wellen gleiten ohne Pause ineinander.", "Die Töne sollen wie ein Fluss ohne Unterbrechung ineinanderfließen."],
  },
  {
    w: "Akzent",
    bed: "ein einzelner Ton wird hervorgehoben",
    opt: "ein einzelner Ton wird hervorgehoben",
    fehl: "der ganze Abschnitt wird laut gespielt",
    fehlCode: "artikulation-akzent-als-forte",
    fehlHinweis: "Wie viele Töne betrifft deine Bedeutung: einen, mehrere oder alle? Und wie viele betrifft wohl das gezeigte Wort?",
    szenen: ["Ein einzelner Ton soll wie ein Ausrufezeichen klingen.", "Auf dem Wort „Hurra!“ bekommt ein einzelner Ton Nachdruck.", "In der Melodie soll ein einzelner Ton deutlich auffallen.", "Einer der Töne soll kräftig herausstechen."],
  },
  {
    w: "Fermate",
    bed: "der Ton oder die Pause wird länger gehalten als notiert",
    opt: "der Ton wird länger gehalten als notiert",
    fehl: "der Ton oder das Stück ist hier zu Ende",
    fehlCode: "artikulation-fermate-als-ende",
    fehlHinweis: "Endet die Musik an dieser Stelle wirklich, oder geschieht etwas mit dem Ton?",
    szenen: ["Der Dirigent hält die Hand oben: Der Ton bleibt, bis er das Zeichen gibt.", "Das Orchester darf an dieser Stelle einen Moment verweilen.", "Der Schlusston darf länger klingen, als er notiert ist.", "Auf dem letzten Ton bleibt der Chor stehen, bis der Dirigent abwinkt."],
  },
];
const ARTIK_ERKLAERUNG =
  "Staccato heißt kurz und abgesetzt: Zwischen den Tönen entsteht eine Lücke. Legato heißt gebunden: Der Klang bleibt verbunden. Ein Akzent hebt einen einzelnen Ton hervor, eine Fermate verlängert den Ton oder die Pause.";
/** Erklärung zum gefragten Begriff (Stufe 1 und 2) */
const ARTIK_ERKL_EINZEL: readonly string[] = [
  "Staccato heißt kurz und abgesetzt: Zwischen den Tönen entsteht eine Lücke.",
  "Legato heißt gebunden: Der Klang bleibt verbunden, zwischen den Tönen ist keine Lücke.",
  "Ein Akzent hebt einen einzelnen Ton hervor.",
  "Eine Fermate verlängert den Ton oder die Pause über die notierte Länge hinaus.",
];
/** Beschreibungen für Stufe 1 (Bedeutung zu Begriff): anders formuliert als die Kurzbedeutungen in Tipp 2 */
const ARTIK_BESCHREIBUNG: readonly (readonly string[])[] = [
  ["Zwischen den Tönen entstehen kleine Pausen.", "Jeder Ton klingt nur ganz kurz."],
  ["Die Töne hängen ohne Unterbrechung zusammen.", "Ein Ton geht fließend in den nächsten über."],
  ["Ein Ton soll besonders auffallen.", "Ein Ton bekommt Nachdruck."],
  ["Ein Ton darf über seine Notenlänge hinaus klingen.", "Der Ton bleibt stehen, bis es weitergeht."],
];
/** Wörter aus anderen Bereichen als zusätzliche Ablenker (Stufe 2) */
const ARTIK_FREMD: readonly { w: string; hinweis: string }[] = [
  { w: "piano", hinweis: "„piano“ heißt leise und sagt etwas über die Lautstärke. Geht es in der Szene darum?" },
  { w: "crescendo", hinweis: "„crescendo“ heißt allmählich lauter werden. Geht es in der Szene um die Lautstärke?" },
  { w: "allegro", hinweis: "„allegro“ heißt schnell und sagt etwas über das Tempo. Geht es in der Szene darum?" },
];
const ARTIK_TIPP1 = "Diese Wörter sagen, wie einzelne Töne gespielt werden, nicht wie laut oder wie schnell.";
const ARTIK_TIPP2 = "Kurz gesagt: staccato heißt abgesetzt, legato heißt gebunden, ein Akzent betont einen Ton, eine Fermate hält einen Ton länger.";
/** kurze Bedeutung je Begriff für die Rückmeldung (ohne Bezug zur gesuchten Antwort) */
const ARTIK_KURZ: Record<string, string> = { staccato: "abgesetzt, mit einer Lücke zwischen den Tönen", legato: "gebunden, ohne Lücke zwischen den Tönen", Akzent: "ein Ton wird betont", Fermate: "ein Ton wird länger gehalten" };
const artikBegriffHinweis = (gewaehlt: string) => `„${gewaehlt}“ heißt: ${ARTIK_KURZ[gewaehlt]}. Passt das zu dem, was in der Aufgabe mit den Tönen geschieht?`;

/** Szene mit zwei Teilen, die verschiedene Töne betreffen (Stufe 3): Stelle und Angabe (Index in ARTIK) je Teil */
type ArtikStelle = "erster" | "letzter" | "dritter" | "uebrige";
interface ZweiTeile {
  satz: string;
  teile: readonly [readonly [ArtikStelle, number], readonly [ArtikStelle, number]];
}
const ARTIK_STELLE_FRAGE: Record<ArtikStelle, string> = { erster: "nur zum ersten Ton", letzter: "nur zum letzten Ton", dritter: "nur zum dritten Ton", uebrige: "zu den übrigen Tönen" };
const ARTIK_STELLE_DATIV: Record<ArtikStelle, string> = { erster: "dem ersten Ton", letzter: "dem letzten Ton", dritter: "dem dritten Ton", uebrige: "den übrigen Tönen" };
/**
 * Je Stelle (erster, letzter, dritter Ton) dieselben sechs Paare: einzelner Ton staccato, Akzent oder Fermate, übrige Töne
 * staccato, legato oder Akzent. So kommt zu jeder Frage jede mögliche Lösung gleich oft vor, und die Frage verrät die Lösung nicht
 * (auch nicht „letzter Ton gleich Fermate“).
 */
const ZWEI_TEILE: readonly ZweiTeile[] = [
  { satz: "Der erste Ton ist kurz und abgesetzt, die übrigen Töne gleiten ohne Lücke ineinander.", teile: [["erster", 0], ["uebrige", 1]] },
  { satz: "Der erste Ton wird nur kurz angetippt, danach bekommt jeder der übrigen Töne kräftigen Nachdruck.", teile: [["erster", 0], ["uebrige", 2]] },
  { satz: "Der erste Ton soll hervorstechen, die übrigen Töne federn mit Luft dazwischen.", teile: [["erster", 2], ["uebrige", 0]] },
  { satz: "Der erste Ton bekommt kräftigen Nachdruck, danach fließen die übrigen Töne ruhig ineinander.", teile: [["erster", 2], ["uebrige", 1]] },
  { satz: "Auf dem ersten Ton bleibt das Orchester stehen, bis der Dirigent weitergibt, danach hüpfen die übrigen Töne kurz und leicht.", teile: [["erster", 3], ["uebrige", 0]] },
  { satz: "Der erste Ton darf länger klingen, als er notiert ist, danach wird jeder der übrigen Töne kräftig hervorgehoben.", teile: [["erster", 3], ["uebrige", 2]] },
  { satz: "Alle Töne bis auf den letzten gleiten ohne Lücke ineinander, der letzte Ton ist kurz und abgesetzt.", teile: [["uebrige", 1], ["letzter", 0]] },
  { satz: "Jeder Ton bis auf den letzten bekommt kräftigen Nachdruck, der letzte Ton wird nur kurz angetippt.", teile: [["uebrige", 2], ["letzter", 0]] },
  { satz: "Alle Töne außer dem letzten hüpfen mit Luft dazwischen, der letzte Ton bekommt Nachdruck.", teile: [["uebrige", 0], ["letzter", 2]] },
  { satz: "Die Melodie fließt ohne Lücke dahin, nur der letzte Ton soll wie ein Ausrufezeichen hervorstechen.", teile: [["uebrige", 1], ["letzter", 2]] },
  { satz: "Die übrigen Töne federn kurz, nur der letzte Ton darf länger klingen, als er notiert ist.", teile: [["uebrige", 0], ["letzter", 3]] },
  { satz: "Jeder Ton außer dem letzten wird kräftig hervorgehoben, auf dem letzten Ton ruht der Chor länger als notiert.", teile: [["uebrige", 2], ["letzter", 3]] },
  { satz: "Die übrigen Töne fließen ohne Lücke ineinander, nur der dritte Ton ist kurz abgesetzt.", teile: [["uebrige", 1], ["dritter", 0]] },
  { satz: "Jeder Ton außer dem dritten wird kräftig hervorgehoben, der dritte Ton wird nur kurz angetippt.", teile: [["uebrige", 2], ["dritter", 0]] },
  { satz: "Die übrigen Töne hüpfen kurz mit Luft dazwischen, der dritte Ton bekommt kräftigen Nachdruck.", teile: [["uebrige", 0], ["dritter", 2]] },
  { satz: "Der dritte Ton soll hervorstechen, die übrigen Töne gleiten ineinander.", teile: [["dritter", 2], ["uebrige", 1]] },
  { satz: "Die übrigen Töne federn einzeln, auf dem dritten Ton bleibt die Sängerin stehen, bis es weitergeht.", teile: [["uebrige", 0], ["dritter", 3]] },
  { satz: "Den dritten Ton hält der Chor länger als notiert, jeder der übrigen Töne bekommt kräftigen Nachdruck.", teile: [["dritter", 3], ["uebrige", 2]] },
];

function artikulationAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const basis = { id: "mu5-artikulation-begriffe", seed, format: "S" as const, ...kopf(ORT_ZEICHEN), titel: "Spielweise benennen" };
  const alleBegriffe = [0, 1, 2, 3];

  if (stufe === 3) {
    const t = z.pick(ZWEI_TEILE);
    const gefragt = z.next() < 0.5 ? 0 : 1;
    const [stelle, v] = t.teile[gefragt];
    const anderer = t.teile[1 - gefragt][1];
    const uebrige = alleBegriffe.filter((b) => b !== v && b !== anderer);
    const hAnderer = "Das passt zu einem anderen Teil der Beschreibung. Welcher Teil ist gefragt?";
    const falsche = [opt(ARTIK[anderer].w, hAnderer, "artikulation-andere-angabe"), ...uebrige.map((b) => opt(ARTIK[b].w, artikBegriffHinweis(ARTIK[b].w), "artikulation-begriff-verwechselt"))];
    const { optionen, richtig } = mischeOptionen(z, opt(ARTIK[v].w), falsche);
    const frage = `Welche Angabe gehört ${ARTIK_STELLE_FRAGE[stelle]}?`;
    return {
      ...basis,
      auftrag: "Welche Angabe passt?",
      tipps: [ARTIK_TIPP1, ARTIK_TIPP2, `Was geschieht in der Beschreibung mit ${ARTIK_STELLE_DATIV[stelle]}?`],
      erklaerung: ARTIK_ERKLAERUNG,
      reiz: text(`${t.satz}\n${frage}`),
      optionen,
      richtig,
    };
  }

  if (stufe === 2) {
    const v = seed % 4; // jeder Begriff gleich oft gesucht
    const szene = z.pick(ARTIK[v].szenen);
    const fremd = z.pick(ARTIK_FREMD);
    const falsche = [
      ...z.auswahl(alleBegriffe.filter((b) => b !== v), 2).map((b) => opt(ARTIK[b].w, artikBegriffHinweis(ARTIK[b].w), "artikulation-begriff-verwechselt")),
      opt(fremd.w, fremd.hinweis, "ausdruck-bereich-vertauscht"),
    ];
    const { optionen, richtig } = mischeOptionen(z, opt(ARTIK[v].w), falsche);
    return {
      ...basis,
      auftrag: "Welche Angabe passt?",
      tipps: [ARTIK_TIPP1, ARTIK_TIPP2, "Was geschieht in der Szene mit den Tönen: Gibt es Lücken, sind sie verbunden, fällt einer auf oder bleibt einer stehen?"],
      erklaerung: ARTIK_ERKL_EINZEL[v],
      reiz: text(szene),
      optionen,
      richtig,
    };
  }

  // Stufe 1: A Begriff zu Bedeutung, B Bedeutung zu Begriff
  const v = z.pick(alleBegriffe);
  if (z.next() < 0.5) {
    const fehlbedeutungen: Record<number, [number, string][]> = {
      0: [[1, "artikulation-staccato-legato-vertauscht"], [2, "artikulation-begriff-verwechselt"]],
      1: [[0, "artikulation-staccato-legato-vertauscht"], [3, "artikulation-begriff-verwechselt"]],
      2: [[3, "artikulation-begriff-verwechselt"], [0, "artikulation-begriff-verwechselt"]],
      3: [[2, "artikulation-begriff-verwechselt"], [1, "artikulation-begriff-verwechselt"]],
    };
    const mach = ([b, code]: [number, string]): Opt =>
      opt(ARTIK[b].opt, `Deine Bedeutung gehört zu „${ARTIK[b].w}“, nicht zum gezeigten Wort. Was heißt das gezeigte Wort?`, code);
    const falsche = [opt(ARTIK[v].fehl, ARTIK[v].fehlHinweis, ARTIK[v].fehlCode), ...fehlbedeutungen[v].map(mach)];
    const { optionen, richtig } = mischeOptionen(z, opt(ARTIK[v].opt), falsche);
    return {
      ...basis,
      auftrag: "Was bedeutet diese Angabe?",
      tipps: [ARTIK_TIPP1, ARTIK_TIPP2, `Welche der vier Kurzbedeutungen passt zu „${ARTIK[v].w}“: abgesetzt, gebunden, betont oder gehalten?`],
      erklaerung: ARTIK_ERKL_EINZEL[v],
      reiz: text(z.pick([`In den Noten steht „${ARTIK[v].w}“.`, `Gegeben ist die Angabe „${ARTIK[v].w}“.`])),
      optionen,
      richtig,
    };
  }
  const falsche = alleBegriffe.filter((b) => b !== v).map((b) => opt(ARTIK[b].w, artikBegriffHinweis(ARTIK[b].w), "artikulation-begriff-verwechselt"));
  const { optionen, richtig } = mischeOptionen(z, opt(ARTIK[v].w), falsche);
  return {
    ...basis,
    auftrag: "Welche Angabe gehört zu dieser Beschreibung?",
    tipps: [ARTIK_TIPP1, ARTIK_TIPP2, "Welche der vier Kurzbedeutungen passt zur Beschreibung: abgesetzt, gebunden, betont oder gehalten?"],
    erklaerung: ARTIK_ERKL_EINZEL[v],
    reiz: text(z.pick(ARTIK_BESCHREIBUNG[v])),
    optionen,
    richtig,
  };
}

// ---------------------------------------------------------------- Zeichen erkennen

type ZK = "staccato" | "akzent" | "fermate";
const ZK_ALLE: readonly ZK[] = ["staccato", "akzent", "fermate"];
const ZK_NAME: Record<ZK, string> = { staccato: "staccato", akzent: "Akzent", fermate: "Fermate" };
const ZK_WIRKUNG: Record<ZK, string> = { staccato: "kurz und abgesetzt", akzent: "ein einzelner Ton wird hervorgehoben", fermate: "der Ton oder die Pause wird länger gehalten als notiert" };
/** Wirkung als Antwortoption: ähnlich lang, damit die Länge die Lösung nicht verrät */
const ZK_WIRK_OPT: Record<ZK, string> = { staccato: "die Töne klingen kurz und abgesetzt", akzent: "ein einzelner Ton wird hervorgehoben", fermate: "der Ton klingt länger als notiert" };
const PUNKTIERUNG = "Punktierung";
const PUNKTIERUNG_WIRKUNG = "die Note wird um die Hälfte länger";
/** Wirkung im Satz über eine Note der Zeile (Stufe 3) */
const ZK_SATZ: Record<ZK | "punktierung", string> = { staccato: "ist kurz und abgesetzt", akzent: "wird hervorgehoben", fermate: "wird länger gehalten als notiert", punktierung: "wird um die Hälfte länger" };
/** Aussehen der Zeichen, für Tipps und Hinweise (immer die Form des genannten Zeichens, nie die des gesuchten) */
// Staccato und Akzent stehen am Kopf auf der Seite ohne Hals (Hals oben: darunter, Hals unten: darüber), die Fermate steht über der Note
const ZK_FORM: Record<ZK, string> = { staccato: "ein Punkt am Notenkopf auf der Seite ohne Hals", akzent: "ein liegender Winkel am Notenkopf auf der Seite ohne Hals", fermate: "ein Bogen über der Note mit einem Punkt darin" };
const ZK_FORM_TIPP = "Ein Punkt am Notenkopf (auf der Seite ohne Hals) heißt staccato, ein liegender Winkel an derselben Stelle heißt Akzent, ein Bogen über der Note mit einem Punkt darin heißt Fermate. Ein Punkt hinter der Note ist eine Punktierung.";
const ZK_FORM_WIRKUNG_TIPP = "Ein Punkt am Notenkopf (auf der Seite ohne Hals) macht den Ton kurz (staccato), ein liegender Winkel dort hebt ihn hervor (Akzent), ein Bogen über der Note mit einem Punkt darin verlängert ihn (Fermate). Ein Punkt hinter der Note macht die Note länger (Punktierung).";
/** Tipp 3: lenkt auf das Hinsehen, nennt aber keine Form */
const ZK_HINSEHEN = "Steht das Zeichen am Notenkopf, über der ganzen Note oder hinter ihr? Ist es ein Punkt, ein Winkel oder ein Bogen?";
/** Hinweis, wenn ein Zeichen oder eine Wirkung gewählt wurde, die nicht zum Bild passt */
const hZeichenGewaehlt = (x: ZK, alsWirkung: boolean) =>
  alsWirkung ? `„${ZK_WIRK_OPT[x]}“ gehört zu ${ZK_NAME[x]}: ${ZK_FORM[x]}. Sieht das gezeigte Zeichen so aus?` : `${gross(ZK_NAME[x])} ist ${ZK_FORM[x]}. Sieht das Zeichen im Bild so aus?`;
const hPunktierungGewaehlt = (alsWirkung: boolean) =>
  alsWirkung ? "„Die Note wird um die Hälfte länger“ gehört zu einem Punkt hinter der Note. Steht im Bild so ein Punkt?" : "Eine Punktierung ist ein Punkt hinter der Note. Steht im Bild ein Punkt hinter einer Note?";
const H_FEHLT = "Prüfe, ob in deinem Bild ein Zeichen zu sehen ist.";
const H_TEIL = "Prüfe jeden Teil der Beschreibung einzeln gegen das Bild: Welcher Teil passt nicht?";
const H_POSITION = "Zähle die Noten von links noch einmal ab: An welcher Note steht das Zeichen?";

/** Fehlercode, wenn `gewaehlt` statt `richtig` gewählt wurde (zwei Zeichen) */
const zeichenCode = (richtig: ZK, gewaehlt: ZK) => (richtig === "fermate" || gewaehlt === "fermate" ? "zeichen-fermate-verwechselt" : "zeichen-punkt-akzent-vertauscht");

/** Jedes Muster füllt vier Schläge (ein Takt im 4/4-Takt), damit die Zeile nicht wie ein unfertiger Takt wirkt */
const MUSTER: readonly (readonly Wert[])[] = [[4, 4, 4, 4], [8, 8, 4, 4, 4], [4, 4, 8, 8, 4], [4, 8, 8, 4, 4], [8, 8, 8, 8, 4, 4], [4, 8, 8, 8, 8, 4]];

/** Zeile mit Zeichen an den genannten Stellen (Index in der Zeile); Fermate nur auf Viertel */
function zeichenZeile(muster: readonly Wert[], marken: readonly { pos: number; zeichen: ZK }[]): { art: "rhythmus"; elemente: ZeilenElement[] } {
  return {
    art: "rhythmus",
    elemente: muster.map((wert, i) => {
      const m = marken.find((x) => x.pos === i);
      return m ? { wert, zeichen: m.zeichen } : { wert };
    }),
  };
}

/** Muster und Stellen für die gewünschten Zeichen: Fermate steht nur an Vierteln */
function waehleMarken(z: Zufall, zeichen: readonly ZK[]): { muster: readonly Wert[]; marken: { pos: number; zeichen: ZK }[] } {
  for (let i = 0; i < 100; i++) {
    const muster = z.pick(MUSTER);
    const stellen = z.auswahl([0, 1, 2, 3], zeichen.length);
    const marken = zeichen.map((zk, k) => ({ pos: stellen[k], zeichen: zk }));
    if (marken.every((m) => m.zeichen !== "fermate" || muster[m.pos] === 4)) return { muster, marken };
  }
  return { muster: MUSTER[0], marken: zeichen.map((zk, k) => ({ pos: k, zeichen: zk })) };
}

const einzelElement = (wert: Wert, zk?: ZK, punkt = false): RhythmusElement => ({ wert, ...(punkt ? { punkt: true } : {}), ...(zk ? { zeichen: zk } : {}) });
const einzelBild = (e: RhythmusElement): Anzeige => ({ art: "rhythmus", elemente: [e] });
const ordinal = (pos: number) => `${pos + 1}. Note`;

function zeichenAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const basis = { id: "mu5-zeichen-erkennen", seed, format: "S" as const, ...kopf(ORT_ZEICHEN), titel: "Zeichen erkennen" };
  const tipp1 = "Schau, wo das Zeichen steht und welche Form es hat.";
  const punktHinweis = "Der Punkt beim Staccato steht am Notenkopf, der Punkt hinter der Note macht sie länger.";
  const erklZeichen = (zk: ZK) =>
    `Das Zeichen im Bild heißt ${ZK_NAME[zk]}. Es bedeutet: ${ZK_WIRKUNG[zk]}.${zk === "staccato" ? ` ${punktHinweis}` : zk === "akzent" ? " Das Akzentzeichen ist ein liegender Winkel mit der Spitze nach rechts." : ""}`;

  if (stufe === 3) {
    const k = z.next() < 0.5 ? 2 : 3;
    // Zeichen dürfen sich wiederholen (die Fermate höchstens einmal): Sonst verriete eine doppelte Wirkung einen Ablenker
    let zeichen: ZK[] = z.auswahl(ZK_ALLE, k);
    if (z.next() < 0.5) {
      const doppelt = z.pick(["staccato", "akzent"] as const);
      zeichen = k === 2 ? [doppelt, doppelt] : [doppelt, doppelt, z.pick(ZK_ALLE.filter((x) => x !== doppelt))];
    }
    const { muster, marken } = waehleMarken(z, zeichen);
    const sortiert = [...marken].sort((a, b) => a.pos - b.pos);
    const beschreibe = (teile: { pos: number; w: ZK | "punktierung" }[]) => {
      const s = [...teile].sort((a, b) => a.pos - b.pos).map((t, i) => `${i === 0 ? "Die" : "die"} ${ordinal(t.pos)} ${ZK_SATZ[t.w]}`);
      return `${s.join(", ")}.`;
    };
    const original = sortiert.map((m) => ({ pos: m.pos, w: m.zeichen as ZK | "punktierung" }));
    const richtigText = beschreibe(original);
    // Jeder Teil der Lösung bekommt eine falsche Fassung (Wirkung getauscht oder an eine freie Note verschoben). Die Optionen nehmen
    // die Fassungen nach dem Muster eines lateinischen Quadrats: bei zwei Teilen alle vier Kombinationen, bei drei Teilen die Lösung und
    // die drei Kombinationen mit genau zwei falschen Teilen. So kommt jede richtige und jede falsche Fassung gleich oft vor, und keine
    // Option teilt mehr Satzteile mit den anderen als die übrigen.
    const kandidaten: Opt[] = [];
    for (let versuch = 0; versuch < 200 && kandidaten.length < 3; versuch++) {
      kandidaten.length = 0;
      const belegt = new Set(original.map((t) => t.pos));
      const falsch = original.map((t) => {
        const frei = [0, 1, 2, 3].filter((p) => !belegt.has(p));
        if (frei.length > 0 && z.next() < 0.4) {
          const p = z.pick(frei);
          belegt.add(p);
          return { pos: p, w: t.w, verschoben: true, code: "zeichen-position-daneben" };
        }
        const neu = z.pick(ZK_ALLE.filter((x) => x !== t.w));
        return { pos: t.pos, w: neu as ZK | "punktierung", verschoben: false, code: zeichenCode(t.w as ZK, neu) };
      });
      const muster: boolean[][] = k === 2 ? [[true, false], [false, true], [true, true]] : [[false, true, true], [true, false, true], [true, true, false]];
      for (const m of muster) {
        const teile = original.map((t, i) => (m[i] ? falsch[i] : t));
        const t = beschreibe(teile);
        if (t === richtigText || kandidaten.some((c) => c.text === t)) break;
        const erster = falsch.find((_, i) => m[i])!;
        const verschoben = falsch.some((f, i) => m[i] && f.verschoben);
        kandidaten.push(opt(t, verschoben ? H_POSITION : H_TEIL, verschoben ? "zeichen-position-daneben" : erster.code));
      }
    }
    const { optionen, richtig } = mischeOptionen(z, opt(richtigText), kandidaten);
    return {
      ...basis,
      auftrag: "Welche Beschreibung passt zur Zeile?",
      tipps: [tipp1, ZK_FORM_WIRKUNG_TIPP, "Gehe die Noten von links nach rechts durch: Welche Note trägt ein Zeichen, und welche Form hat es?"],
      erklaerung: `${sortiert.map((m) => `An der ${ordinal(m.pos)} steht ${m.zeichen === "staccato" ? "ein Staccato-Punkt" : m.zeichen === "akzent" ? "ein Akzentzeichen" : "eine Fermate"}: ${ZK_WIRKUNG[m.zeichen]}.`).join(" ")} ${punktHinweis}`,
      reiz: zeichenZeile(muster, marken),
      optionen,
      richtig,
    };
  }

  const richtung = stufe === 1 ? "A" : z.pick(["A", "B", "C"] as const);
  const zk = z.pick(ZK_ALLE);

  if (richtung === "B") {
    const wert: Wert = zk === "fermate" ? 4 : z.pick([4, 8] as const);
    const andere = z.pick(ZK_ALLE.filter((x) => x !== zk));
    const bilder: [string, RhythmusElement, string, string?][] = [
      [elementText(einzelElement(wert, andere)), einzelElement(wert, andere), `In diesem Bild steht ${ZK_FORM[andere]}, das heißt ${ZK_NAME[andere]}. Wie sieht das gesuchte Zeichen aus?`, zeichenCode(zk, andere)],
      [wertName({ wert, punkt: true }), einzelElement(wert, undefined, true), "In diesem Bild steht ein Punkt hinter der Note: Das ist eine Punktierung. Wie sieht das gesuchte Zeichen aus?", "zeichen-punktierung-verwechselt"],
      [elementText(einzelElement(wert)), einzelElement(wert), H_FEHLT, "zeichen-fehlt"],
    ];
    const falsche = bilder.map(([t, e, h, c]) => opt(t, h, c, einzelBild(e)));
    const richtigE = einzelElement(wert, zk);
    const { optionen, richtig } = mischeOptionen(z, opt(elementText(richtigE), undefined, undefined, einzelBild(richtigE)), falsche);
    return {
      ...basis,
      auftrag: "Welches Bild gehört zu diesem Begriff?",
      tipps: [tipp1, ZK_FORM_TIPP, "Prüfe die vier Bilder nacheinander: Welches hat überhaupt ein Zeichen, und wo steht es?"],
      erklaerung: erklZeichen(zk),
      reiz: text(ZK_NAME[zk]),
      optionen,
      richtig,
    };
  }

  // A und C: Zeile mit genau einem Zeichen, keine punktierte Note
  const { muster, marken } = waehleMarken(z, [zk]);
  const pos = marken[0].pos;
  const reiz = zeichenZeile(muster, marken);
  const tipp3 = `Schau dir die ${ordinal(pos)} genau an. ${ZK_HINSEHEN}`;
  const andere = ZK_ALLE.filter((x) => x !== zk);
  const text_ = richtung === "A" ? (x: ZK) => ZK_NAME[x] : (x: ZK) => ZK_WIRK_OPT[x];
  const punkt = richtung === "A" ? PUNKTIERUNG : PUNKTIERUNG_WIRKUNG;
  const falsche = [
    ...andere.map((x) => opt(text_(x), hZeichenGewaehlt(x, richtung === "C"), zeichenCode(zk, x))),
    opt(punkt, hPunktierungGewaehlt(richtung === "C"), "zeichen-punktierung-verwechselt"),
  ];
  const { optionen, richtig } = mischeOptionen(z, opt(text_(zk)), falsche);
  return {
    ...basis,
    auftrag: richtung === "A" ? "Welche Angabe gehört zu diesem Zeichen?" : "Was bewirkt das Zeichen?",
    tipps: [tipp1, richtung === "A" ? ZK_FORM_TIPP : ZK_FORM_WIRKUNG_TIPP, tipp3],
    erklaerung: erklZeichen(zk),
    reiz,
    optionen,
    richtig,
  };
}

// ---------------------------------------------------------------- Angaben sortieren

type Bereich = "Dynamik" | "Tempo" | "Artikulation";
const BEREICHE: readonly Bereich[] = ["Dynamik", "Tempo", "Artikulation"];
const AUSGESCHRIEBEN: Record<Bereich, readonly string[]> = {
  Dynamik: ["pianissimo", "piano", "mezzopiano", "mezzoforte", "forte", "fortissimo", "crescendo", "decrescendo", "diminuendo"],
  Tempo: ["largo", "adagio", "andante", "moderato", "allegro", "presto", "accelerando", "ritardando", "rallentando", "a tempo"],
  Artikulation: ["staccato", "legato"],
};
const ZEICHEN_UND_KUERZEL: Record<Bereich, readonly string[]> = {
  Dynamik: ["pp", "p", "mp", "mf", "f", "ff", "cresc.", "decresc.", "dim."],
  Tempo: ["accel.", "rit.", "rall."],
  Artikulation: ["Die Töne sollen kurz und abgesetzt klingen.", "Die Töne sollen gebunden klingen."],
};
const DYN_ZEICHEN = new Set(["pp", "p", "mp", "mf", "f", "ff"]);
/** Alle Tempobegriffe stehen in dieser Übung klein, sonst verriete die Großschreibung den Bereich. */
const BEREICH_ZU: Record<Bereich, string> = { Dynamik: "zur Dynamik", Tempo: "zum Tempo", Artikulation: "zur Artikulation" };
const BEREICH_WAS: Record<Bereich, string> = { Dynamik: "wie laut gespielt wird", Tempo: "wie schnell gespielt wird", Artikulation: "wie die einzelnen Töne gespielt werden" };
const BEREICH_ERKLAERUNG = (b: Bereich, wer: string) => `${wer} gehört ${BEREICH_ZU[b]}: Sie sagt, ${BEREICH_WAS[b]}.`;
const AUSDRUCK_TIPP1 = "Frag dich: Sagt die Angabe, wie laut, wie schnell oder wie die einzelnen Töne gespielt werden?";
const AUSDRUCK_TIPP2 = "Dynamik betrifft die Lautstärke, Tempo die Geschwindigkeit und Artikulation die Art, wie einzelne Töne gespielt werden.";
const AUSDRUCK_BEISPIELE: Record<Bereich, readonly string[]> = { Tempo: ["allegro", "ritardando", "presto"], Dynamik: ["forte", "crescendo", "piano"], Artikulation: ["staccato", "legato"] };
/** Erklärung mit Beispielwörtern: das gezeigte Wort ist nicht dabei, sonst wird sie zur Lösungsliste */
const ausdruckErkl = (ausgenommen: string) => {
  const wahl = (b: Bereich, n: number) => AUSDRUCK_BEISPIELE[b].filter((w) => w !== ausgenommen).slice(0, n).join(" und ");
  return `Zum Tempo gehören Wörter wie ${wahl("Tempo", 2)}, zur Dynamik ${wahl("Dynamik", 2)}, zur Artikulation ${wahl("Artikulation", 1) || "staccato"}.`;
};

/** Wandelangaben je Bereich für Stufe 3 (Beschreibung zu Angabe) */
const AUSDRUCK_WANDEL = [
  { w: "accelerando", bereich: "Tempo", gegenrichtung: "ritardando", beschr: ["Die Musik soll allmählich schneller werden.", "Das Tempo soll nach und nach anziehen."] },
  { w: "ritardando", bereich: "Tempo", gegenrichtung: "accelerando", beschr: ["Die Musik soll allmählich langsamer werden.", "Das Tempo soll nach und nach nachlassen."] },
  { w: "crescendo", bereich: "Dynamik", gegenrichtung: "decrescendo", beschr: ["Die Musik soll allmählich lauter werden.", "Die Lautstärke soll nach und nach wachsen."] },
  { w: "decrescendo", bereich: "Dynamik", gegenrichtung: "crescendo", beschr: ["Die Musik soll allmählich leiser werden.", "Die Lautstärke soll nach und nach abnehmen."] },
] as const;

/** feste Tabelle der Zustände (Stufe 3b): Wortlaut und Kürzel der Angaben */
const AUSDRUCK_ZUSTAND = [
  { saetze: ["Der Abschnitt soll durchgehend laut sein.", "Der Abschnitt soll durchgehend laut gespielt werden."], richtig: ["forte", "f"], gegen: ["piano", "p"], wandel: ["decrescendo", "decresc."], anderer: ["allegro", "allegro"] },
  { saetze: ["Der Abschnitt soll durchgehend leise sein.", "Der Abschnitt soll durchgehend leise gespielt werden."], richtig: ["piano", "p"], gegen: ["forte", "f"], wandel: ["crescendo", "cresc."], anderer: ["presto", "presto"] },
  { saetze: ["Der Abschnitt soll durchgehend schnell sein.", "Der Abschnitt soll durchgehend schnell gespielt werden."], richtig: ["allegro", "allegro"], gegen: ["largo", "largo"], wandel: ["ritardando", "rit."], anderer: ["forte", "f"] },
  { saetze: ["Der Abschnitt soll durchgehend sehr langsam sein.", "Der Abschnitt soll durchgehend sehr langsam gespielt werden."], richtig: ["largo", "largo"], gegen: ["presto", "presto"], wandel: ["accelerando", "accel."], anderer: ["piano", "p"] },
] as const;

/** Wörter für den Außenseiter (alles klein geschrieben, sonst verriete die Großschreibung das Tempo) */
const AUSSEN: Record<Bereich, { zustand: readonly string[]; wandel: readonly string[] }> = {
  Dynamik: { zustand: ["pianissimo", "piano", "mezzopiano", "mezzoforte", "forte", "fortissimo"], wandel: ["crescendo", "decrescendo", "diminuendo"] },
  Tempo: { zustand: ["largo", "adagio", "andante", "moderato", "allegro", "presto"], wandel: ["accelerando", "ritardando", "rallentando"] },
  Artikulation: { zustand: ["staccato", "legato"], wandel: [] },
};
/** Bedeutungsgleiche Begriffe stehen nie zusammen (Regel 1) */
const AUSSEN_PAARE: readonly (readonly [string, string])[] = [["decrescendo", "diminuendo"], ["ritardando", "rallentando"]];
const gleichbedeutend = (menge: readonly string[]) => AUSSEN_PAARE.some(([a, b]) => menge.includes(a) && menge.includes(b));

function ausdruckAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const basis = { id: "mu5-ausdruck-angaben", seed, format: "S" as const, ...kopf(ORT_ZEICHEN), titel: "Angaben sortieren" };
  const bereichOptionen = (richtigB: Bereich, hinweisFn: (b: Bereich) => string) =>
    mischeOptionen(z, opt(richtigB), BEREICHE.filter((b) => b !== richtigB).map((b) => opt(b, hinweisFn(b), "ausdruck-bereich-vertauscht")));

  if (stufe <= 2) {
    // die drei Bereiche gleich oft als Lösung
    const bereich = z.pick(BEREICHE);
    const liste = stufe === 1 ? AUSGESCHRIEBEN[bereich] : [...AUSGESCHRIEBEN[bereich], ...ZEICHEN_UND_KUERZEL[bereich]];
    const angabe = z.pick(liste);
    const hinweis = (b: Bereich) => `${b} legt fest, ${BEREICH_WAS[b]}. Sagt die gezeigte Angabe das?`;
    const { optionen, richtig } = bereichOptionen(bereich, hinweis);
    const reiz: Anzeige = DYN_ZEICHEN.has(angabe) ? zeichenBild(angabe) : text(angabe);
    return {
      ...basis,
      auftrag: "Zu welchem Bereich gehört diese Angabe?",
      tipps: [AUSDRUCK_TIPP1, AUSDRUCK_TIPP2, angabe.endsWith("klingen.") ? "Geht es in dem Satz darum, wie laut, wie schnell oder wie die Töne selbst gespielt werden?" : "Würde ein Dirigent mit dieser Angabe die Lautstärke, die Geschwindigkeit oder die Spielweise der einzelnen Töne ändern?"],
      erklaerung: `${BEREICH_ERKLAERUNG(bereich, angabe.endsWith("klingen.") ? "Die Beschreibung" : `„${angabe}“`)} ${ausdruckErkl(angabe)}`,
      reiz,
      optionen,
      richtig,
    };
  }

  const form = z.pick(["a", "a", "b", "b", "c", "c", "c"] as const);
  if (form === "a") {
    const w = z.pick(AUSDRUCK_WANDEL);
    const rit = z.pick(["ritardando", "rallentando"]);
    const dim = z.pick(["decrescendo", "diminuendo"]);
    const variant = (s: string) => (s === "ritardando" ? rit : s === "decrescendo" ? dim : s);
    const anderer = AUSDRUCK_WANDEL.filter((x) => x.bereich !== w.bereich);
    const falsche = [
      opt(variant(w.gegenrichtung), "Prüfe, in welche Richtung sich in der Beschreibung etwas ändert, und in welche deine Angabe.", "ausdruck-richtung-vertauscht"),
      ...anderer.map((x) => opt(variant(x.w), "Geht es in der Beschreibung um laut oder um schnell?", "ausdruck-bereich-vertauscht")),
    ];
    const { optionen, richtig } = mischeOptionen(z, opt(variant(w.w)), falsche);
    return {
      ...basis,
      auftrag: "Welche Angabe passt zur Beschreibung?",
      tipps: [AUSDRUCK_TIPP1, AUSDRUCK_TIPP2, "Was verändert sich in der Beschreibung: die Lautstärke oder das Tempo? In welche Richtung?"],
      erklaerung: `${BEREICH_ERKLAERUNG(w.bereich, `„${variant(w.w)}“`)} Sie beschreibt eine allmähliche Veränderung.`,
      reiz: text(z.pick(w.beschr)),
      optionen,
      richtig,
    };
  }
  if (form === "b") {
    const row = z.pick(AUSDRUCK_ZUSTAND);
    const k = z.pick([0, 1] as const);
    const hGegen = row.richtig[0] === "forte" || row.richtig[0] === "piano" ? "Passt die Angabe zu laut oder zu leise?" : "Passt die Angabe zu schnell oder zu langsam?";
    const { optionen, richtig } = mischeOptionen(z, opt(row.richtig[k]), [
      opt(row.gegen[k], hGegen, "ausdruck-gegenteil"),
      opt(row.wandel[k], "Diese Angabe beschreibt eine Veränderung. Verändert sich in der Beschreibung etwas?", "ausdruck-wandel-statt-zustand"),
      opt(row.anderer[k], "Geht es in der Beschreibung um Lautstärke oder um Tempo?", "ausdruck-bereich-vertauscht"),
    ]);
    const bereich: Bereich = ["allegro", "largo"].includes(row.richtig[0]) ? "Tempo" : "Dynamik";
    return {
      ...basis,
      auftrag: "Welche Angabe passt zur Beschreibung?",
      tipps: [AUSDRUCK_TIPP1, AUSDRUCK_TIPP2, "Das Wort „durchgehend“ steht in der Beschreibung: Verändert sich dann etwas oder nicht?"],
      erklaerung: `${BEREICH_ERKLAERUNG(bereich, `„${row.richtig[k]}“`)} Sie beschreibt einen festen Wert, keine Veränderung.`,
      reiz: text(z.pick(row.saetze)),
      optionen,
      richtig,
    };
  }
  // c: Außenseiter (auch aus der Artikulation)
  const mehrheit = z.pick(["Dynamik", "Tempo"] as const);
  const aussen: Bereich = z.pick(mehrheit === "Dynamik" ? (["Tempo", "Tempo", "Artikulation"] as const) : (["Dynamik", "Dynamik", "Artikulation"] as const));
  let drei: string[] = [];
  for (let i = 0; i < 60; i++) {
    const wandel = z.pick(AUSSEN[mehrheit].wandel);
    const rest = z.auswahl([...AUSSEN[mehrheit].zustand, ...AUSSEN[mehrheit].wandel].filter((w) => w !== wandel), 2);
    const kandidat = [wandel, ...rest];
    if (!gleichbedeutend(kandidat)) {
      drei = kandidat;
      break;
    }
  }
  if (drei.length !== 3) drei = [AUSSEN[mehrheit].wandel[0], AUSSEN[mehrheit].zustand[0], AUSSEN[mehrheit].zustand[1]];
  const aussenWort = z.pick([...AUSSEN[aussen].zustand, ...AUSSEN[aussen].wandel]);
  const { optionen, richtig } = mischeOptionen(
    z,
    opt(aussenWort),
    drei.map((w) => opt(w, `„${w}“ sagt, ${BEREICH_WAS[mehrheit]}. Welche der anderen Angaben sagt dasselbe?`, "ausdruck-mehrheit-gewaehlt")),
  );
  return {
    ...basis,
    auftrag: "Finde den Außenseiter.",
    tipps: [AUSDRUCK_TIPP1, AUSDRUCK_TIPP2, "Ordne jede der vier Angaben einem Bereich zu: Welcher Bereich kommt dreimal vor?"],
    erklaerung: `${BEREICH_ERKLAERUNG(aussen, `„${aussenWort}“`)} Die anderen drei gehören ${BEREICH_ZU[mehrheit]}: Sie sagen, ${BEREICH_WAS[mehrheit]}.`,
    reiz: text("Welche Angabe gehört zu einem anderen Bereich als die übrigen drei?"),
    optionen,
    richtig,
  };
}

// ---------------------------------------------------------------- Zuordnen (Format Z)

interface ZEntwurf {
  id: string;
  ort: string;
  titel: string;
  auftrag: string;
  koepfe: readonly [string, string];
  paare: PaarEntwurf[];
  ueberzaehlig?: PaarEntwurf["rechts"][];
  /** Hinweis je linker Karte (in der Reihenfolge von `paare`) */
  hinweis: readonly string[];
  /** Fehlercode und Hinweis, wenn linke Karte i mit der rechten Karte k verbunden wird (k < Zahl der Paare: Paar k, sonst Ablenker k - n) */
  falsch: (i: number, k: number) => { code: string; hinweis: string };
  tipps: readonly [string, string, string];
  erklaerung: string;
}

function zAufgabe(seed: number, z: Zufall, e: ZEntwurf): AufgabeZ {
  const rechtsTexte = [...e.paare.map((p) => p.rechts.text), ...(e.ueberzaehlig ?? []).map((r) => r.text)];
  const { links, rechts, loesung } = bauePaare(z, e.paare, e.ueberzaehlig ?? []);
  const falsch: FalschPaar[] = [];
  links.forEach((l, i) =>
    rechts.forEach((r) => {
      if (loesung[l.id] === r.id) return;
      const f = e.falsch(i, rechtsTexte.indexOf(r.text));
      falsch.push({ links: l.id, rechts: r.id, fehlercode: f.code, hinweis: f.hinweis });
    }),
  );
  return {
    id: e.id,
    seed,
    format: "Z",
    ...kopf(e.ort),
    titel: e.titel,
    auftrag: e.auftrag,
    tipps: e.tipps,
    erklaerung: e.erklaerung,
    links,
    rechts,
    loesung,
    koepfe: e.koepfe,
    falsch,
    hinweise: Object.fromEntries(links.map((l, i) => [l.id, e.hinweis[i]])),
  };
}

const karte = (t: string, anzeige?: Anzeige) => ({ anzeige: anzeige ?? text(t), text: t });

// Dynamik zuordnen

const H_Z_DYN_ZEICHEN = "Welche Buchstaben stehen in diesem Zeichen, und wofür steht jeder?";
const H_Z_DYN_WORT = "Aus welchen Teilen besteht das Wort, und was heißt jeder Teil?";

function dynZuordnenAufgabe(seed: number, stufe: Level): AufgabeZ {
  const z = zufall(seed);
  const tipp1 = stufe <= 2 ? "Dynamikzeichen sind Abkürzungen italienischer Wörter. Schau dir die Buchstaben genau an." : "Ausgeschriebene Dynamikwörter lassen sich in Teile zerlegen, zum Beispiel in ein Wort für laut oder leise und eine Silbe für den Grad.";
  const tipp2 = "p heißt piano (leise), f heißt forte (laut), m heißt mezzo (mittel). Ein doppelter Buchstabe macht es noch extremer.";
  const code = (a: number, b: number) => (dynMezzo(a, b) ? "dynamik-mezzo-verwechselt" : dynSeite(a) === dynSeite(b) ? "dynamik-nachbar" : "dynamik-gegenteil");
  /** Hinweise nennen nur die beiden Karten des gewählten Paares (sonst verrieten sie den Partner einer anderen Zeile) */
  const hGewaehlt = (l: number, c: number, wort: boolean) =>
    wort
      ? `Zerlege „${DYN[c].wort}“ in seine Teile: Welche Buchstaben gehören dazu? Vergleiche sie mit ${DYN[l].z}.`
      : dynSeite(l) === dynSeite(c)
        ? `Achte bei ${DYN[l].z} auf jeden Buchstaben: Wie oft steht er, und steht ein m dabei? Passt „${DYN[c].bed}“ dazu?`
        : `Wofür steht der Buchstabe in ${DYN[l].z}? Prüfe, ob „${DYN[c].bed}“ dazu passt.`;
  const hWortGewaehlt = (l: number, c: number) => `Zerlege „${DYN[l].wort}“ in seine Teile: Was heißt jeder Teil? Passt „${DYN[c].bed}“ dazu?`;

  if (stufe <= 2) {
    const wort = stufe === 2;
    const idx = stufe === 1 ? z.auswahl(NUR_LEISE_LAUT, 3) : z.auswahl(ALLE_DYN, 4);
    const rest = ALLE_DYN.filter((v) => !idx.includes(v));
    const ablenker = z.auswahl(rest, z.pick([1, 2]));
    const rechtsVon = (v: number) => (wort ? DYN[v].wort : DYN[v].bed);
    const werteRechts = [...idx, ...ablenker];
    return zAufgabe(seed, z, {
      id: "mu5-dynamik-zuordnen",
      ort: ORT_DYNAMIK,
      titel: wort ? "Zeichen und Wörter zuordnen" : "Zeichen und Bedeutungen zuordnen",
      auftrag: wort ? "Ordne jedem Zeichen das ausgeschriebene Wort zu." : "Ordne jedem Zeichen seine Bedeutung zu.",
      koepfe: ["Zeichen", wort ? "Wort" : "Bedeutung"],
      paare: idx.map((v) => ({ links: karte(DYN[v].z, zeichenBild(DYN[v].z)), rechts: karte(rechtsVon(v)) })),
      ueberzaehlig: ablenker.map((v) => karte(rechtsVon(v))),
      hinweis: idx.map(() => H_Z_DYN_ZEICHEN),
      falsch: (i, k) => {
        return { code: code(idx[i], werteRechts[k]), hinweis: hGewaehlt(idx[i], werteRechts[k], wort) };
      },
      tipps: [tipp1, tipp2, wort ? "Aus welchen Buchstaben besteht das Zeichen, und welchem Wort sieht es ähnlich?" : "Welche Buchstaben siehst du in jedem Zeichen, und wofür steht jeder?"],
      erklaerung: `${idx.map((v) => DYN[v].erkl).join(" ")}`,
    });
  }

  // Stufe 3: ausgeschriebene Wörter und Wandelwörter zu Bedeutungen
  const dimWort = z.pick(["decrescendo", "diminuendo"]);
  type Zeile = { w: string; bed: string; art: "z" | "auf" | "zu"; v: number };
  const cresc: Zeile = { w: "crescendo", bed: "allmählich lauter werden", art: "auf", v: -1 };
  const dimZ: Zeile = { w: dimWort, bed: "allmählich leiser werden", art: "zu", v: -1 };
  // zwei Wandelwörter und zwei feste Wörter, oder ein Wandelwort und drei feste Wörter
  const wandelZeilen: Zeile[] = z.next() < 0.5 ? [cresc, dimZ] : [z.pick([cresc, dimZ])];
  const statisch = z.auswahl(ALLE_DYN, wandelZeilen.length === 2 ? 2 : 3);
  // gemischt, damit die Wörter für Veränderungen nicht immer unten stehen
  const zeilen: Zeile[] = z.mischen([...statisch.map((v): Zeile => ({ w: DYN[v].wort, bed: DYN[v].bed, art: "z", v })), ...wandelZeilen]);
  // zwei Ablenker: eine feste Lautstärke, die nicht vorkommt, und eine plötzliche Veränderung
  const festAbl = z.pick(ALLE_DYN.filter((v) => !statisch.includes(v) && !statisch.some((s) => dynKonflikt(s, v))));
  const sprung = z.pick(["plötzlich lauter werden", "plötzlich leiser werden"]);
  return zAufgabe(seed, z, {
    id: "mu5-dynamik-zuordnen",
    ort: ORT_DYNAMIK,
    titel: "Wörter und Bedeutungen zuordnen",
    auftrag: "Ordne jedem Wort seine Bedeutung zu.",
    koepfe: ["Wort", "Bedeutung"],
    paare: zeilen.map((r) => ({ links: karte(r.w), rechts: karte(r.bed) })),
    ueberzaehlig: [karte(DYN[festAbl].bed), karte(sprung)],
    hinweis: zeilen.map((r) => (r.art === "z" ? H_Z_DYN_WORT : "Wovon kommt das Wort, und was heißt das?")),
    falsch: (i, k) => {
      const l = zeilen[i];
      const rText = k < zeilen.length ? zeilen[k].bed : k === zeilen.length ? DYN[festAbl].bed : sprung;
      const hArt = `Ändert sich bei „${l.w}“ die Lautstärke, oder bleibt sie gleich? Und bei „${rText}“?`;
      if (k === zeilen.length) {
        // feste Lautstärke als Ablenker
        if (l.art === "z") {
          return { code: code(l.v, festAbl), hinweis: hWortGewaehlt(l.v, festAbl) };
        }
        return { code: "dynamik-zustand-statt-wandel", hinweis: hArt };
      }
      if (k === zeilen.length + 1) return l.art === "z" ? { code: "dynamik-wandel-statt-zustand", hinweis: hArt } : { code: "dynamik-sprung-statt-wandel", hinweis: `„${sprung}“ geschieht auf einmal. Wie ist es bei „${l.w}“?` };
      const r = zeilen[k];
      if (l.art === "z" && r.art === "z") {
        return { code: code(l.v, r.v), hinweis: hWortGewaehlt(l.v, r.v) };
      }
      if (l.art !== "z" && r.art !== "z") return { code: "dynamik-richtung-vertauscht", hinweis: `Prüfe die Richtung: Wovon kommt das Wort „${l.w}“, und wohin zeigt „${rText}“?` };
      if (l.art === "z") return { code: "dynamik-wandel-statt-zustand", hinweis: hArt };
      return { code: "dynamik-zustand-statt-wandel", hinweis: hArt };
    },
    tipps: [tipp1, "Manche Wörter nennen eine feste Lautstärke, andere eine Veränderung. Überlege bei jedem Wort, zu welcher Art es gehört.", "Welche Wörter beschreiben eine Veränderung, und in welche Richtung geht sie?"],
    erklaerung: `${statisch.map((v) => `${DYN[v].wort} heißt ${DYN[v].bed}.`).join(" ")} ${erklWandelKurz}`,
  });
}
const erklWandelKurz = "Crescendo bedeutet: allmählich lauter werden. Decrescendo und diminuendo bedeuten: allmählich leiser werden.";

// Tempo zuordnen

const TEMPO_SAETZE4: readonly (readonly number[])[] = [[0, 2, 4, 5], [0, 3, 4, 5], [1, 3, 4, 5]];

function tempoZuordnenAufgabe(seed: number, stufe: Level): AufgabeZ {
  const z = zufall(seed);
  const tipp1 = stufe <= 2 ? "Tempobegriffe sind italienische Wörter, die sagen, wie schnell gespielt wird. Sie stehen am Anfang eines Stücks." : "Diese Angaben stehen mitten im Stück und sagen, wie sich das Tempo ändert.";
  const tipp2Grob = "Teile die Begriffe zuerst grob ein: Gehört die Beschreibung zu den langsamen, den mittleren oder den schnellen Begriffen?";
  /** Unterschied benachbarter langsamer Begriffe, wenn beide auf den Karten stehen */
  const abstufung = (werte: readonly number[]) =>
    [
      werte.includes(0) && werte.includes(1) ? "Largo ist noch langsamer und breiter als Adagio." : "",
      werte.includes(1) && werte.includes(2) ? "Adagio ist langsamer und getragener als Andante." : "",
      werte.includes(2) && werte.includes(3) ? "Andante geht ruhig, Moderato ist etwas zügiger." : "",
    ]
      .filter(Boolean)
      .join(" ");

  if (stufe <= 2) {
    let idx: number[];
    let ablenker: number[] = [];
    if (stufe === 1) {
      idx = z.auswahl(TEMPO_STUFE1, 3);
      // „mäßig“ (Moderato) kommt in Stufe 1 nur als Ablenker vor, dazu manchmal der vierte Begriff
      ablenker = z.next() < 0.5 ? [3] : [TEMPO_STUFE1.find((v) => !idx.includes(v))!, 3];
    } else {
      const satz = z.pick(TEMPO_SAETZE4);
      // immer fünf rechte Karten: bei vier Begriffen ein Ablenker, bei drei Begriffen zwei
      // Begriffe links gemischt: Die Sätze sind aufsteigend notiert, die Stelle soll das Tempo nicht verraten
      if (z.next() < 0.5) {
        idx = z.mischen(satz);
        ablenker = [z.pick(ALLE_TEMPO.filter((v) => !satz.includes(v)))];
      } else {
        const aus = z.pick(satz);
        idx = z.mischen(satz.filter((v) => v !== aus));
        ablenker = [aus, z.pick(ALLE_TEMPO.filter((v) => !satz.includes(v)))];
      }
    }
    const rechtsWerte = [...idx, ...ablenker];
    const tipp2 = [tipp2Grob, abstufung(rechtsWerte)].filter(Boolean).join(" ");
    // Richtung wechselt: Begriffe links und Bedeutungen rechts, oder umgekehrt
    const begriffLinks = z.next() < 0.5;
    const links = (v: number) => karte(begriffLinks ? TEMPO[v].w : TEMPO[v].bed);
    const rechts = (v: number) => karte(begriffLinks ? TEMPO[v].bed : TEMPO[v].w);
    return zAufgabe(seed, z, {
      id: "mu5-tempo-zuordnen",
      ort: ORT_TEMPO,
      titel: begriffLinks ? "Begriffe und Bedeutungen zuordnen" : "Bedeutungen und Begriffe zuordnen",
      auftrag: begriffLinks ? "Ordne jedem Tempobegriff seine Bedeutung zu." : "Ordne jeder Bedeutung den passenden Tempobegriff zu.",
      koepfe: begriffLinks ? ["Begriff", "Bedeutung"] : ["Bedeutung", "Begriff"],
      paare: idx.map((v) => ({ links: links(v), rechts: rechts(v) })),
      ueberzaehlig: ablenker.map(rechts),
      hinweis: idx.map(() => (begriffLinks ? "Denk an ein Stück, das mit diesem Begriff beginnt: Wäre es eher eilig oder eher ruhig?" : "Ist diese Beschreibung eher eilig, mittel oder eher ruhig? Welche Begriffe gehören in diese Gruppe?")),
      falsch: (i, k) => {
        const l = idx[i];
        const r = rechtsWerte[k];
        const c = tempoCode(l, r);
        const [w, bed] = begriffLinks ? [TEMPO[l].w, TEMPO[r].bed] : [TEMPO[r].w, TEMPO[l].bed];
        return { code: c, hinweis: c === "tempo-nachbar" ? `Stell dir ein Stück mit ${w} vor: Klingt es „${bed}“, oder schneller oder langsamer?` : `Ist ein Stück mit ${w} eher eilig oder eher ruhig? Und „${bed}“?` };
      },
      tipps: [tipp1, tipp2, begriffLinks ? "Passt jeder Begriff zu einem langsamen, mittleren oder schnellen Stück? Welche Bedeutung gehört zu derselben Gruppe?" : "Passt jede Bedeutung zu einem langsamen, mittleren oder schnellen Stück? Welcher Begriff gehört zu derselben Gruppe?"],
      erklaerung: `${idx.map((v) => `„${TEMPO[v].w}“ bedeutet ${TEMPO[v].bed}.`).join(" ")}`,
    });
  }

  // Stufe 3: Wandelangaben
  const acc = z.pick(["accel.", "accelerando"]);
  const rit = z.pick(["rit.", "rall.", "ritardando", "rallentando"]);
  // linke Reihenfolge gemischt, sonst ließe sich die Aufgabe nach der Stelle lösen
  const zeilen = z.mischen([
    { w: acc, bed: "allmählich schneller werden", art: "schneller" },
    { w: rit, bed: "allmählich langsamer werden", art: "langsamer" },
    { w: "a tempo", bed: A_TEMPO_BED, art: "atempo" },
  ] as const);
  const lauter = "allmählich lauter werden";
  const sprungText = z.pick(["plötzlich schneller werden", "plötzlich langsamer werden"]);
  return zAufgabe(seed, z, {
    id: "mu5-tempo-zuordnen",
    ort: ORT_TEMPO,
    titel: "Begriffe und Bedeutungen zuordnen",
    auftrag: "Ordne jeder Angabe ihre Bedeutung zu.",
    koepfe: ["Angabe", "Bedeutung"],
    paare: zeilen.map((r) => ({ links: karte(r.w), rechts: karte(r.bed) })),
    ueberzaehlig: [karte(lauter), karte(sprungText)],
    hinweis: zeilen.map(() => "Aus welchem Wort kommt die Angabe, und was heißt dieses Wort?"),
    // Hinweise nennen nur die beiden Karten des gewählten Paares
    falsch: (i, k) => {
      const l = zeilen[i];
      if (k === zeilen.length) return { code: "tempo-statt-lautstaerke", hinweis: H_T_LAUTSTAERKE };
      if (k > zeilen.length) return { code: "tempo-sprung-statt-wandel", hinweis: l.art === "atempo" ? `${H_A_TEMPO_BED} Passt „${sprungText}“ dazu?` : `„${sprungText}“ geschieht auf einmal. Wie ist es bei „${l.w}“?` };
      const r = zeilen[k];
      if (l.art === "atempo") return { code: "tempo-a-tempo-falsch", hinweis: `${H_A_TEMPO_BED} Passt „${r.bed}“ dazu?` };
      if (r.art === "atempo") return { code: "tempo-a-tempo-falsch", hinweis: `„${r.bed}“ meint eine Rückkehr. Ändert „${l.w}“ das Tempo nach und nach, oder führt es zurück?` };
      return { code: "tempo-richtung-vertauscht", hinweis: `Zieht „${l.w}“ das Tempo an, oder bremst es? Vergleiche mit „${r.bed}“.` };
    },
    tipps: [tipp1, "In accelerando steckt ‚accelerare‘, also beschleunigen, in ritardando ‚ritardare‘, also verzögern, in rallentando ‚lento‘, also langsam. ‚Tempo‘ heißt Zeitmaß.", "Welche Angabe verändert das Tempo nach und nach, und in welche Richtung? Welche der drei ist keine allmähliche Veränderung?"],
    erklaerung: "Accelerando heißt: allmählich schneller werden. Ritardando oder rallentando heißt: allmählich langsamer werden. ‚A tempo‘ heißt: wieder im Zeitmaß von vorher, im ursprünglichen Tempo.",
  });
}

// Zeichen zuordnen

function zeichenZuordnenAufgabe(seed: number, stufe: Level): AufgabeZ {
  const z = zufall(seed);
  const tipp1 = "Schau, wo das Zeichen steht und welche Form es hat.";
  // Alle Bilder einer Aufgabe zeigen denselben Notenwert (Viertel oder halbe Note), damit nicht schon der Notenwert verrät, welches Zeichen gemeint ist
  const W: Wert = z.pick([4, 4, 2] as const);
  const elemente = ZK_ALLE.map((zk) => einzelElement(W, zk));
  // Jedes Bild zeigt die Note mit dem Zeichen und ein oder zwei Noten ohne Zeichen; Stelle und Notenwerte der übrigen Noten wechseln je Bild
  const bild = (e: RhythmusElement): { anzeige: Anzeige; text: string } => {
    // Punktierte Note plus passende Ergänzung (punktierte Viertel + Achtel, punktierte halbe + Viertel)
    const ergaenzung: Wert = e.punkt ? (W === 4 ? 8 : 4) : z.pick([4, 2] as const);
    const partner: RhythmusElement[] = !e.punkt && z.next() < 0.4 ? [{ wert: ergaenzung }, { wert: 4 }] : [{ wert: ergaenzung }];
    const pos = z.int(0, partner.length);
    const elemente = [...partner.slice(0, pos), e, ...partner.slice(pos)];
    return { anzeige: { art: "rhythmus", elemente }, text: `${elementText(e)}, daneben ${partner.length === 1 ? "eine Note" : "zwei Noten"} ohne Zeichen` };
  };
  const hinweisZeichen = "Wie sieht das Zeichen am Notenkopf aus, und wo steht es?";

  if (stufe === 1) {
    const mitAblenker = z.next() < 0.5;
    // linke Bilder in zufälliger Reihenfolge (bauePaare mischt nur die rechte Seite)
    const rechtsZk = z.mischen(ZK_ALLE);
    return zAufgabe(seed, z, {
      id: "mu5-zeichen-zuordnen",
      ort: ORT_ZEICHEN,
      titel: "Zeichen und Begriffe zuordnen",
      auftrag: "Ordne jedem Bild den Begriff zu.",
      koepfe: ["Bild", "Begriff"],
      paare: rechtsZk.map((zk) => ({ links: bild(einzelElement(W, zk)), rechts: karte(ZK_NAME[zk]) })),
      ueberzaehlig: mitAblenker ? [karte(PUNKTIERUNG)] : [],
      hinweis: ZK_ALLE.map(() => hinweisZeichen),
      falsch: (i, k) =>
        k >= rechtsZk.length
          ? { code: "zeichen-punktierung-verwechselt", hinweis: hPunktierungGewaehlt(false) }
          : { code: zeichenCode(rechtsZk[i], rechtsZk[k]), hinweis: hZeichenGewaehlt(rechtsZk[k], false) },
      tipps: [tipp1, ZK_FORM_TIPP, `Schau die Bilder einzeln an. ${ZK_HINSEHEN}`],
      erklaerung: `Der Punkt am Notenkopf heißt staccato: ${ZK_WIRKUNG.staccato}. Das Akzentzeichen ist ein liegender Winkel mit der Spitze nach rechts: ${ZK_WIRKUNG.akzent}. Die Fermate ist ein Bogen über der Note mit einem Punkt darin: ${ZK_WIRKUNG.fermate}.`,
    });
  }

  if (stufe === 3) {
    // Stufe 3: Zeilen mit je einem Zeichen, alle an derselben Stelle und immer auf einer Viertel. Sonst ließe sich allein nach der
    // Nummer in der Aussage zuordnen, ohne das Zeichen zu kennen.
    const folge = z.mischen([...ZK_ALLE]);
    const stelle = z.pick([0, 1, 2, 3]);
    const passend = MUSTER.filter((m) => m[stelle] === 4);
    const zeilenS = folge.map((zk) => {
      const marken = [{ pos: stelle, zeichen: zk }];
      const anzeige = zeichenZeile(z.pick(passend), marken);
      return { zk, pos: stelle, anzeige: anzeige as Anzeige, element: anzeige.elemente[stelle] };
    });
    const aussage = (pos: number, zk: ZK) => `Die ${pos + 1}. Note ${ZK_SATZ[zk]}.`;
    const punktPos = stelle;
    const mitAblenker = z.next() < 0.6;
    const aussagen = zeilenS.map((zl) => aussage(zl.pos, zl.zk));
    const ablenkerText = `Die ${punktPos + 1}. Note ${ZK_SATZ.punktierung}.`;
    return zAufgabe(seed, z, {
      id: "mu5-zeichen-zuordnen",
      ort: ORT_ZEICHEN,
      titel: "Zeichen in der Zeile zuordnen",
      auftrag: "Ordne jeder Zeile die passende Aussage zu.",
      koepfe: ["Zeile", "Aussage"],
      // Bildschirmleser: nur, was zu sehen ist (Form des Zeichens), nie sein Name oder seine Wirkung
      paare: zeilenS.map((zl, i) => ({ links: { anzeige: zl.anzeige, text: `Notenzeile, ${zl.pos + 1}. Note: ${elementText(zl.element)}` }, rechts: karte(aussagen[i]) })),
      ueberzaehlig: mitAblenker && !aussagen.includes(ablenkerText) ? [karte(ablenkerText)] : [],
      hinweis: zeilenS.map(() => "Welches Zeichen steht in dieser Zeile, und was bewirkt es?"),
      falsch: (i, k) =>
        k >= zeilenS.length
          ? { code: "zeichen-punktierung-verwechselt", hinweis: "Eine Punktierung ist ein Punkt hinter der Note. Steht in der Zeile ein Punkt hinter einer Note?" }
          : { code: zeichenCode(zeilenS[i].zk, zeilenS[k].zk), hinweis: hZeichenGewaehlt(zeilenS[k].zk, false) },
      tipps: [tipp1, ZK_FORM_TIPP, "Die Zeichen stehen in allen Zeilen an derselben Note. Schau in jeder Zeile genau hin, welche Form das Zeichen hat."],
      erklaerung: `${zeilenS.map((zl) => `${gross(ZK_NAME[zl.zk])}: ${aussage(zl.pos, zl.zk)}`).join(" ")}`,
    });
  }

  // Stufe 2: Bilder zu Wirkungen, dazu die punktierte Note
  const punktE = einzelElement(W, undefined, true);
  const alle: { e: RhythmusElement; wirkung: string; zk: ZK | null }[] = [
    ...ZK_ALLE.map((zk, i) => ({ e: elemente[i], wirkung: ZK_WIRK_OPT[zk], zk: zk as ZK | null })),
    { e: punktE, wirkung: PUNKTIERUNG_WIRKUNG, zk: null },
  ];
  // Mal alle vier Bilder, mal drei: dann steht die Wirkung des fehlenden Bildes als überzählige Karte da, und die letzte Zuordnung ergibt sich nicht von selbst
  const weg = z.next() < 0.6 ? z.int(0, alle.length - 1) : -1;
  const zeilen = z.mischen(alle.filter((_, i) => i !== weg));
  const extra = weg >= 0 ? alle[weg] : null;
  return zAufgabe(seed, z, {
    id: "mu5-zeichen-zuordnen",
    ort: ORT_ZEICHEN,
    titel: "Zeichen und Wirkungen zuordnen",
    auftrag: "Ordne jedem Bild zu, was es bewirkt.",
    koepfe: ["Bild", "Wirkung"],
    paare: zeilen.map((r) => ({ links: bild(r.e), rechts: karte(r.wirkung) })),
    ueberzaehlig: extra ? [karte(extra.wirkung)] : [],
    hinweis: zeilen.map((zl) => (zl.zk === null ? "Wo steht der Punkt: am Notenkopf oder hinter der Note?" : hinweisZeichen)),
    falsch: (i, k) => {
      const l = zeilen[i].zk;
      const r = k < zeilen.length ? zeilen[k].zk : extra!.zk;
      if (l === null || r === null) return { code: "zeichen-punktierung-verwechselt", hinweis: r === null ? hPunktierungGewaehlt(true) : hZeichenGewaehlt(r, true) };
      return { code: zeichenCode(l, r), hinweis: hZeichenGewaehlt(r, true) };
    },
    tipps: [tipp1, ZK_FORM_WIRKUNG_TIPP, `Schau die Bilder einzeln an. ${ZK_HINSEHEN}`],
    erklaerung: `Staccato (Punkt am Kopf): ${ZK_WIRKUNG.staccato}. Akzentzeichen: ${ZK_WIRKUNG.akzent}. Fermate: ${ZK_WIRKUNG.fermate}. ${punktHinweisZ}`,
  });
}
const punktHinweisZ = "Der Punkt hinter der Note macht sie um die Hälfte länger, der Punkt beim Staccato steht am Notenkopf.";

// ---------------------------------------------------------------- Einträge

export const JG5_3_EINTRAEGE: Katalogeintrag[] = [
  eintrag(ORT_DYNAMIK, {
    id: "mu5-dynamik-bedeutung",
    format: "S",
    titel: "Dynamikzeichen",
    beschreibung: "Dynamikzeichen und ihre Bedeutung einander zuordnen.",
    stufen: { 1: "pp, p, f und ff: Zeichen und Bedeutung.", 2: "Alle sechs Zeichen, dazu das ausgeschriebene Wort.", 3: "Wörter, Bedeutungen und Sätze an den Enden der Skala." },
    generator: dynBedeutungAufgabe,
  }),
  eintrag(ORT_DYNAMIK, {
    id: "mu5-dynamik-ordnen",
    format: "S",
    titel: "Laut und leise ordnen",
    beschreibung: "Dynamikzeichen nach ihrer Lautstärke vergleichen und in die richtige Reihe bringen.",
    stufen: { 1: "Das lauteste oder leiseste von drei Zeichen.", 2: "Vier Zeichen in eine Reihe bringen.", 3: "Fünf Angaben, Zeichen und Wörter gemischt." },
    generator: dynOrdnenAufgabe,
  }),
  eintrag(ORT_DYNAMIK, {
    id: "mu5-dynamik-wandel",
    format: "S",
    titel: "Lauter und leiser werden",
    beschreibung: "Wie sich die Lautstärke verändert (crescendo, decrescendo, diminuendo, Gabel) und wie ein Verlauf beschrieben wird.",
    stufen: { 1: "Beschreibung und Begriff.", 2: "Kürzel und Gabelzeichen.", 3: "Den Verlauf nach crescendo oder decrescendo beschreiben." },
    generator: dynWandelAufgabe,
  }),
  eintrag(ORT_DYNAMIK, {
    id: "mu5-dynamik-zuordnen",
    format: "Z",
    titel: "Zeichen zuordnen",
    beschreibung: "Dynamikzeichen und Wörter ihren Bedeutungen zuordnen.",
    stufen: { 1: "Zeichen zu Bedeutungen (pp, p, f, ff).", 2: "Zeichen zu ausgeschriebenen Wörtern.", 3: "Wörter für feste und sich ändernde Lautstärke zu Bedeutungen." },
    generator: dynZuordnenAufgabe,
  }),
  eintrag(ORT_TEMPO, {
    id: "mu5-tempo-bedeutung",
    format: "S",
    titel: "Tempobezeichnungen",
    beschreibung: "Tempobegriffe von Largo bis Presto und ihre Bedeutung einander zuordnen.",
    stufen: { 1: "Largo, Andante, Allegro und Presto.", 2: "Alle sechs Tempobegriffe.", 3: "Szenen dem passenden Tempo zuordnen." },
    generator: tempoBedeutungAufgabe,
  }),
  eintrag(ORT_TEMPO, {
    id: "mu5-tempo-ordnen",
    format: "S",
    titel: "Tempo ordnen",
    beschreibung: "Tempobegriffe nach ihrer Geschwindigkeit vergleichen und sortieren.",
    stufen: { 1: "Den schnellsten oder langsamsten von drei Begriffen.", 2: "Vier Begriffe in eine Reihe bringen.", 3: "Fünf Begriffe oder ihre Bedeutungen ordnen." },
    generator: tempoOrdnenAufgabe,
  }),
  eintrag(ORT_TEMPO, {
    id: "mu5-tempo-wandel",
    format: "S",
    titel: "Schneller und langsamer werden",
    beschreibung: "Wie sich das Tempo ändert (accelerando, ritardando, a tempo) und wie ein Verlauf beschrieben wird.",
    stufen: { 1: "Beschreibung und Begriff.", 2: "Kürzel und „a tempo“.", 3: "Den Verlauf nach accelerando oder ritardando beschreiben." },
    generator: tempoWandelAufgabe,
  }),
  eintrag(ORT_TEMPO, {
    id: "mu5-tempo-zuordnen",
    format: "Z",
    titel: "Tempo zuordnen",
    beschreibung: "Tempobegriffe und Angaben für Tempoänderungen ihren Bedeutungen zuordnen.",
    stufen: { 1: "Largo, Andante, Allegro und Presto, in beide Richtungen.", 2: "Vier der sechs Tempobegriffe.", 3: "accelerando, ritardando und a tempo." },
    generator: tempoZuordnenAufgabe,
  }),
  eintrag(ORT_ZEICHEN, {
    id: "mu5-artikulation-begriffe",
    format: "S",
    titel: "Spielweise benennen",
    beschreibung: "Staccato, legato, Akzent und Fermate ihrer Bedeutung zuordnen.",
    stufen: { 1: "Begriff und Bedeutung.", 2: "Szenen der richtigen Angabe zuordnen.", 3: "Szenen mit zwei Teilen: die Angabe für einen Teil finden." },
    generator: artikulationAufgabe,
  }),
  eintrag(ORT_ZEICHEN, {
    id: "mu5-zeichen-erkennen",
    format: "S",
    titel: "Zeichen erkennen",
    beschreibung: "Zeichen im Notenbild (Punkt, Akzentzeichen, Fermate) erkennen und ihre Wirkung nennen.",
    stufen: { 1: "Das Zeichen in einer Zeile benennen.", 2: "Dazu Begriff zu Bild und Bild zu Wirkung.", 3: "Zeilen mit mehreren Zeichen beschreiben." },
    generator: zeichenAufgabe,
  }),
  eintrag(ORT_ZEICHEN, {
    id: "mu5-ausdruck-angaben",
    format: "S",
    titel: "Angaben sortieren",
    beschreibung: "Ausdrucksangaben dem richtigen Bereich zuordnen und zu einer Beschreibung die passende Angabe finden.",
    stufen: { 1: "Ausgeschriebene Wörter einem Bereich zuordnen.", 2: "Dazu Zeichen und Kürzel.", 3: "Beschreibungen, feste Werte und Außenseiter." },
    generator: ausdruckAufgabe,
  }),
  eintrag(ORT_ZEICHEN, {
    id: "mu5-zeichen-zuordnen",
    format: "Z",
    titel: "Zeichen im Notenbild zuordnen",
    beschreibung: "Bilder mit Punkt, Akzentzeichen, Fermate und Punktierung ihren Begriffen und Wirkungen zuordnen.",
    stufen: { 1: "Bild und Begriff.", 2: "Bild und Wirkung, dazu die punktierte Note.", 3: "Zeilen mit einem Zeichen und Aussagen über die Note." },
    generator: zeichenZuordnenAufgabe,
  }),
];
