// Tonleiter-Treppe: Regeln (rein, ohne Oberfläche). Das Kind baut eine Dur-Tonleiter Stufe für Stufe: Bei jedem Ton wählt es das
// Vorzeichen (b, ohne, Kreuz), sodass Ganzton und Halbton stimmen. Stufe 2 und 3 bringen eine Detektiv-Treppe (ein Fehler in einer
// fertigen Treppe finden), einen Nebel (weiche Frist, bricht nie ab) und am Ende einer gebauten Treppe den Vorzeichen-Riegel.
// Die Oberfläche steht in ui/TonleiterTreppe.tsx. Geschafft hängt allein an den Fehlern; Tempo zählt nie.
import type { SpielAnmeldung } from "@schule/kern/src/spiele";
import { B_REIHE, DUR_SCHRITTE, KREUZ_REIHE, TONARTEN, durTonleiter, vorzeichenNamen, type Tonart } from "@schule/noten/src/tonleiter";
import { grundname, midi, type Stamm, type Ton, type Vorzeichen } from "@schule/noten/src/tonhoehe";
import { zufall, type Zufall } from "../content/musik/zufall";

export type Stufe = 1 | 2 | 3;

export const SPIEL_ID = "tonleiter-treppe";
export const BLOCK_ID = "spiel-tonleiter-treppe";

export const TONLEITER_TREPPE: SpielAnmeldung = {
  block: BLOCK_ID,
  solo: {
    id: SPIEL_ID,
    titel: "Tonleiter-Treppe",
    kurz: "Baue eine Dur-Tonleiter Stufe für Stufe. Wähle bei jedem Ton das richtige Vorzeichen, sodass Ganzton und Halbton stimmen.",
    stufen: {
      1: "Eine Probe in C-Dur, dann drei weitere Tonarten, die Schritte stehen als Hilfe an der Treppe.",
      2: "Neue Tonarten, Hilfe nur nach einem Fehler, der Nebel zieht auf, am Ende wählst du die Vorzeichen.",
      3: "Ohne Hilfe, du suchst Fehler in fertigen Treppen und steckst am Ende die Vorzeichen selbst.",
    },
    ziel: "Steige alle Treppen hinauf und mache nur wenige Fehler.",
    anleitung: "Tippe unter der Treppe den Ton, der als Nächstes kommt. Er muss genau einen Ganzton oder Halbton höher sein, so wie die Stufe es zeigt. Bei einer fertigen Treppe suchst du die Stufe, deren Name nicht zur Höhe passt. Der erste Fehltipp zählt einen Fehler, jeder weitere zwei. Am Rechner gehen auch die Tasten 1, 2 und 3, bei der Fehlersuche die Tasten 2 bis 7 für die Stufen.",
  },
};

/* ---------------------------------------------------------------------------------------------------------------------
 * Konstanten
 * ------------------------------------------------------------------------------------------------------------------- */

/** Erlaubte Fehler je Stufe (höchstens so viele, damit die Stufe geschafft ist) */
export const FEHLER_GRENZE: Record<Stufe, number> = { 1: 4, 2: 5, 3: 5 };
/** Frist des Nebels je Treppe in Sekunden (Stufe 1: kein Nebel) */
export const NEBEL_FRIST: Record<Stufe, number | null> = { 1: null, 2: 90, 3: 80 };
/** Jede fehlerfreie Stufe drängt den Nebel um so viele Sekunden zurück */
export const NEBEL_RUECK = 8;
/** Der Nebel kostet höchstens so viele Punkte je Treppe */
export const NEBEL_MAX_PUNKTE = 2;
/** Mindestzeit, die eine Meldung stehen bleibt (Sekunden); solange steht auch der Nebel */
export const MELDUNG_MIN: Record<Stufe, number> = { 1: 4, 2: 4, 3: 2.5 };
/** Tonarten der Treppen: die Probe, Stufe 1 und die Pools von Stufe 2 und 3 (TONARTEN von @schule/noten bleibt unberührt) */
export const TREPPEN_TONARTEN = {
  probe: "C-Dur",
  stufe1: ["G-Dur", "F-Dur", "D-Dur", "B-Dur"],
  stufe23: ["A-Dur", "Es-Dur", "B-Dur", "D-Dur", "G-Dur", "F-Dur"],
  /** aus diesen kommt in Stufe 2 und 3 mindestens eine (drei Vorzeichen) */
  schwer: ["A-Dur", "Es-Dur"],
} as const;
/** Startoktave: c′ = MIDI 60 */
const OKTAVE = 4;

export const FEHLERGRENZE_TEXT = (stufe: Stufe): string => `höchstens ${FEHLER_GRENZE[stufe]} Fehler`;

/* ---------------------------------------------------------------------------------------------------------------------
 * Töne, Tasten, Beschriftung
 * ------------------------------------------------------------------------------------------------------------------- */

/** Deutscher Name ohne Oktavzeichen: c, cis, es, as, b */
export const nameVon = (stamm: Stamm, vz: Vorzeichen): string => grundname(stamm, vz);

/** Vorzeichen, die es für einen Buchstaben als Taste gibt: nie fes, ces, eis, his. Reihenfolge immer b, ohne, Kreuz. */
export function optionenFuer(stamm: Stamm): Vorzeichen[] {
  const alle: Vorzeichen[] = [-1, 0, 1];
  return alle.filter((vz) => !((vz === -1 && (stamm === "f" || stamm === "c")) || (vz === 1 && (stamm === "e" || stamm === "h"))));
}

export interface TastenText {
  /** Buchstabe mit Vorzeichen-Symbol, groß: „h♭“, „f♯“, „h“ */
  gross: string;
  /** deutscher Name klein darunter: „(b)“, „(fis)“; ohne Vorzeichen leer */
  klein: string;
  /** Vorlesetext: „h b, auf Deutsch b“ */
  lesen: string;
}

const SYMBOL: Record<Vorzeichen, string> = { [-1]: "♭", 0: "", 1: "♯" };

/** Beschriftung einer Taste: Buchstabe mit Symbol, darunter der deutsche Name (nie „b“ ohne Symbol für den Buchstaben b) */
export function tastenText(stamm: Stamm, vz: Vorzeichen): TastenText {
  const gross = stamm + SYMBOL[vz];
  const name = nameVon(stamm, vz);
  const klein = vz === 0 ? "" : `(${name})`;
  const lesen = vz === 0 ? stamm : `${stamm}${vz === 1 ? " Kreuz" : " b"}, auf Deutsch ${name}`;
  return { gross, klein, lesen };
}

const zahlWort = (n: number): string => ["null", "ein", "zwei", "drei", "vier", "fünf", "sechs", "sieben"][n] ?? String(n);
const halbtoeneText = (d: number): string => (d === 1 ? "1 Halbton" : `${d} Halbtöne`);
const einheit = (art: "kreuz" | "b", n: number): string => (art === "b" ? "b" : n === 1 ? "Kreuz" : "Kreuze");
const zaehlText = (art: "kreuz" | "b", n: number): string => `${zahlWort(n)} ${einheit(art, n)}`;
const reihe = (art: "kreuz" | "b"): readonly Stamm[] => (art === "kreuz" ? KREUZ_REIHE : B_REIHE);
const aufzaehlung = (liste: readonly string[]): string => (liste.length <= 1 ? (liste[0] ?? "") : `${liste.slice(0, -1).join(", ")} und ${liste[liste.length - 1]}`);

/* ---------------------------------------------------------------------------------------------------------------------
 * Treppen und Runden
 * ------------------------------------------------------------------------------------------------------------------- */

export type TreppenModus = "probe" | "bauen" | "detektiv";
export type Hilfe = "immer" | "nachFehler" | "nie";

export interface Treppe {
  tonart: Tonart;
  modus: TreppenModus;
  /** die acht richtigen Töne (Stufe 1 bis 8, Oktave 4) */
  toene: Ton[];
  /** Höhe der sieben Schritte: 2 = Ganzton, 1 = Halbton */
  hoehen: (1 | 2)[];
  /** Stufenhöhen beim Bauen: immer, erst nach einem Fehler oder nie (beim Detektiv stehen sie immer) */
  hilfe: Hilfe;
  /** Detektiv: Stufen (Index 1 bis 6), deren Name ein falsches Vorzeichen trägt */
  falsch: number[];
  /** Detektiv: die angezeigten Vorzeichen der acht Töne */
  angezeigt: Vorzeichen[];
  /** Vorzeichen-Riegel nach der Treppe */
  riegel: null | "karten" | "stecken";
  /** Frist des Nebels in Sekunden (null: ohne Nebel) */
  nebelFrist: number | null;
  /** zählt für die Wertung (die Probetreppe nicht) */
  zaehlt: boolean;
}

/** Die Tonarten, die es in den Treppen gibt (Name → Tonart) */
function tonartMitName(name: string): Tonart {
  const t = TONARTEN.find((x) => x.name === name);
  if (!t) throw new Error(`Unbekannte Tonart: ${name}`);
  return t;
}

/** Eine Treppe aus Tonart und Einstellungen (Detektiv-Fehler gibt der Aufrufer vor) */
export function treppeBauen(tonart: Tonart, opts: { modus: TreppenModus; hilfe: Hilfe; falsch?: readonly { index: number; vz: Vorzeichen }[]; riegel?: Treppe["riegel"]; nebelFrist?: number | null }): Treppe {
  const toene = durTonleiter(tonart.grundton, OKTAVE);
  const hoehen = DUR_SCHRITTE.map((s) => s) as (1 | 2)[];
  const angezeigt = toene.map((t) => t.vz) as Vorzeichen[];
  for (const f of opts.falsch ?? []) angezeigt[f.index] = f.vz;
  return {
    tonart,
    modus: opts.modus,
    toene,
    hoehen,
    hilfe: opts.hilfe,
    falsch: (opts.falsch ?? []).map((f) => f.index).sort((a, b) => a - b),
    angezeigt,
    riegel: opts.riegel ?? null,
    nebelFrist: opts.nebelFrist ?? null,
    zaehlt: opts.modus !== "probe",
  };
}

/** Falsche Stufen für die Detektiv-Treppe: nie Grundton und Oktave (Index 0 und 7), nie benachbart; das falsche Vorzeichen ist eine echte Taste */
function detektivFehler(tonart: Tonart, anzahl: number, rng: Zufall): { index: number; vz: Vorzeichen }[] {
  const toene = durTonleiter(tonart.grundton, OKTAVE);
  const indizes: number[] = [];
  while (indizes.length < anzahl) {
    const i = rng.int(1, 6);
    if (indizes.every((j) => Math.abs(j - i) >= 2)) indizes.push(i);
  }
  return indizes.map((index) => ({ index, vz: rng.pick(optionenFuer(toene[index].stamm).filter((vz) => vz !== toene[index].vz)) }));
}

/** Alle Treppen einer Runde, deterministisch aus dem Seed */
export function neueRunde(stufe: Stufe, seed: number): Treppe[] {
  const rng = zufall(seed * 7919 + stufe);
  if (stufe === 1) {
    const probe = treppeBauen(tonartMitName(TREPPEN_TONARTEN.probe), { modus: "probe", hilfe: "immer" });
    const gezaehlt = rng.auswahl(TREPPEN_TONARTEN.stufe1, 3).map((n) => treppeBauen(tonartMitName(n), { modus: "bauen", hilfe: "immer" }));
    return [probe, ...gezaehlt];
  }
  const schwer = rng.pick(TREPPEN_TONARTEN.schwer);
  const rest = rng.auswahl(TREPPEN_TONARTEN.stufe23.filter((n) => n !== schwer), 3);
  const namen = rng.mischen([schwer, ...rest]);
  return namen.map((n, i) => {
    const tonart = tonartMitName(n);
    if (i % 2 === 1) return treppeBauen(tonart, { modus: "detektiv", hilfe: "immer", falsch: detektivFehler(tonart, stufe === 2 ? 1 : 2, rng) });
    return treppeBauen(tonart, { modus: "bauen", hilfe: stufe === 2 ? "nachFehler" : "nie", riegel: stufe === 2 ? "karten" : "stecken", nebelFrist: NEBEL_FRIST[stufe] });
  });
}

/* ---------------------------------------------------------------------------------------------------------------------
 * Bauen: Tasten und Rückmeldung
 * ------------------------------------------------------------------------------------------------------------------- */

const name = (t: Pick<Ton, "stamm" | "vz">): string => nameVon(t.stamm, t.vz);

/**
 * Rückmeldung zu einer falschen Taste. Der Abstand der gewählten Taste zum Vorgänger wird immer genannt, die Lösung nur, wenn
 * `loesung` gesetzt ist (bei zwei Tasten gleich, bei drei Tasten erst beim zweiten Fehler).
 */
export function fehlerText(treppe: Treppe, schritt: number, gewaehlt: Vorzeichen, loesung: boolean): string {
  const davor = treppe.toene[schritt - 1];
  const richtig = treppe.toene[schritt];
  const soll = DUR_SCHRITTE[schritt - 1];
  const gew: Ton = { ...richtig, vz: gewaehlt };
  const d = midi(gew) - midi(davor);
  const sollText = soll === 1 ? "einen Halbton" : "einen Ganzton (2 Halbtöne)";
  const abstand = d === 0 ? `${name(gew)} klingt genauso hoch wie ${name(davor)}.` : `${name(gew)} ist ${halbtoeneText(Math.abs(d))} ${d > 0 ? "über" : "unter"} ${name(davor)}.`;
  if (!loesung) return `${abstand} Die Treppe braucht hier ${sollText}.`;
  const natuerlich = soll === 1 && richtig.vz === 0 && ((davor.stamm === "e" && richtig.stamm === "f") || (davor.stamm === "h" && richtig.stamm === "c"));
  const regel = natuerlich ? " e nach f und h nach c sind von Natur aus Halbtöne." : "";
  return `${abstand} Die Treppe braucht hier ${sollText}. Hier passt ${name(richtig)}: Von ${name(davor)} nach ${name(richtig)} ${soll === 1 ? "ist es ein Halbton" : "ist es ein Ganzton"}.${regel}`;
}

export interface BauZustand {
  /** Index des Tons, der als Nächstes gesetzt wird (1 bis 6; 7 = fertig, die Oktave setzt sich von selbst) */
  schritt: number;
  /** schon falsch gewählte Vorzeichen an dieser Stufe (die Taste ist weg) */
  versucht: Vorzeichen[];
  /** Fehler dieser Treppe (ohne Nebel) */
  fehler: number;
}

export const bauStart = (): BauZustand => ({ schritt: 1, versucht: [], fehler: 0 });
/** Die achte Stufe (Oktave) heißt wie der Grundton und wird nicht gefragt: nach Stufe 7 ist die Treppe fertig */
export const bauFertig = (z: BauZustand): boolean => z.schritt > 6;

export type WahlArt = "richtig" | "falsch" | "gesetzt" | "ignoriert";
export interface WahlErgebnis {
  art: WahlArt;
  /** Rückmeldung (null bei richtig) */
  meldung: string | null;
  /** neue Fehler: 0 oder 1 */
  fehler: 0 | 1;
}

/** Tasten, die an der aktuellen Stufe noch zur Wahl stehen */
export const freieTasten = (treppe: Treppe, z: BauZustand): Vorzeichen[] => optionenFuer(treppe.toene[z.schritt].stamm).filter((vz) => !z.versucht.includes(vz));

/**
 * Eine Taste beim Bauen. Falsch: Die Taste ist weg, der Fehler zählt. Bleibt nur noch die richtige Taste übrig (bei zwei Tasten
 * gleich, bei drei Tasten beim zweiten Fehler), wird die Stufe gesetzt und die Rückmeldung nennt die Lösung.
 */
export function bauWahl(treppe: Treppe, z: BauZustand, vz: Vorzeichen): { zustand: BauZustand; ergebnis: WahlErgebnis } {
  if (bauFertig(z) || !freieTasten(treppe, z).includes(vz)) return { zustand: z, ergebnis: { art: "ignoriert", meldung: null, fehler: 0 } };
  const richtig = treppe.toene[z.schritt].vz;
  if (vz === richtig) return { zustand: { ...z, schritt: z.schritt + 1, versucht: [] }, ergebnis: { art: "richtig", meldung: null, fehler: 0 } };
  const versucht = [...z.versucht, vz];
  const bleibtNur = optionenFuer(treppe.toene[z.schritt].stamm).filter((x) => !versucht.includes(x)).length === 1;
  const meldung = fehlerText(treppe, z.schritt, vz, bleibtNur);
  if (bleibtNur) return { zustand: { schritt: z.schritt + 1, versucht: [], fehler: z.fehler + 1 }, ergebnis: { art: "gesetzt", meldung, fehler: 1 } };
  return { zustand: { ...z, versucht, fehler: z.fehler + 1 }, ergebnis: { art: "falsch", meldung, fehler: 1 } };
}

/** Stufenhöhen sichtbar? (beim Detektiv immer) */
export function hoehenSichtbar(treppe: Treppe, fehlerBisher: number): boolean {
  if (treppe.modus === "detektiv") return true;
  return treppe.hilfe === "immer" || (treppe.hilfe === "nachFehler" && fehlerBisher > 0);
}

/* ---------------------------------------------------------------------------------------------------------------------
 * Detektiv-Treppe
 * ------------------------------------------------------------------------------------------------------------------- */

export interface DetZustand {
  /** angezeigte Vorzeichen der acht Töne */
  angezeigt: Vorzeichen[];
  /** noch nicht gefundene falsche Stufen */
  offen: number[];
  /** getippte Stufen, die schon stimmten */
  geprueft: number[];
  /** die getippte falsche Stufe, zu der gerade das Vorzeichen gewählt wird */
  gewaehlt: number | null;
  versucht: Vorzeichen[];
  fehler: number;
  /** Fehltipps auf richtige Stufen (der erste zählt einen Fehler, jeder weitere zwei, damit Durchtippen nicht lohnt) */
  fehltipps: number;
}

export const detStart = (treppe: Treppe): DetZustand => ({ angezeigt: [...treppe.angezeigt], offen: [...treppe.falsch], geprueft: [], gewaehlt: null, versucht: [], fehler: 0, fehltipps: 0 });
export const detFertig = (z: DetZustand): boolean => z.offen.length === 0;

export type DetArt = "gewaehlt" | "richtig" | "falsch" | "gesetzt" | "stimmt" | "ignoriert";
export interface DetErgebnis {
  art: DetArt;
  meldung: string | null;
  fehler: 0 | 1 | 2;
}

/** Eine Stufe antippen: eine falsche wird gewählt (Vorzeichen folgt), eine richtige ist ein Fehltipp: der erste kostet einen Fehler, jeder weitere zwei */
export function detTippe(treppe: Treppe, z: DetZustand, index: number): { zustand: DetZustand; ergebnis: DetErgebnis } {
  const ignor = { zustand: z, ergebnis: { art: "ignoriert", meldung: null, fehler: 0 } as DetErgebnis };
  if (detFertig(z) || index < 0 || index > 7) return ignor;
  if (index === 0 || index === 7) return { zustand: z, ergebnis: { art: "ignoriert", meldung: index === 0 ? "Der Grundton ist richtig, an ihm fängt die Tonleiter an." : "Die Oktave heißt wie der Grundton und stimmt immer.", fehler: 0 } };
  if (z.offen.includes(index)) return { zustand: { ...z, gewaehlt: index, versucht: [z.angezeigt[index]] }, ergebnis: { art: "gewaehlt", meldung: null, fehler: 0 } };
  if (z.geprueft.includes(index)) return ignor;
  const ton = treppe.toene[index];
  const nachbarFalsch = z.offen.includes(index - 1) || z.offen.includes(index + 1);
  const meldung = nachbarFalsch
    ? `${name(ton)} stimmt. Der Fehler liegt direkt daneben: Bei der falschen Stufe passen der Schritt davor und der Schritt danach nicht zur Höhe.`
    : `${name(ton)} stimmt: Von ${name(treppe.toene[index - 1])} nach ${name(ton)} sind es ${halbtoeneText(DUR_SCHRITTE[index - 1])}, so hoch ist auch die Stufe.`;
  const kosten = z.fehltipps === 0 ? 1 : 2;
  const hinweis = z.fehltipps === 0 ? " Prüfe erst Name und Höhe: Weitere Fehltipps zählen doppelt." : " Dieser Fehltipp zählt doppelt.";
  return { zustand: { ...z, geprueft: [...z.geprueft, index], fehler: z.fehler + kosten, fehltipps: z.fehltipps + 1 }, ergebnis: { art: "stimmt", meldung: meldung + hinweis, fehler: kosten } };
}

/** Tasten für die gewählte falsche Stufe (alle Vorzeichen des Buchstabens außer dem angezeigten und den schon falsch gewählten) */
export function detFreieTasten(treppe: Treppe, z: DetZustand): Vorzeichen[] {
  if (z.gewaehlt === null) return [];
  return optionenFuer(treppe.toene[z.gewaehlt].stamm).filter((vz) => !z.versucht.includes(vz));
}

/** Das richtige Vorzeichen für die gewählte falsche Stufe wählen. Wie beim Bauen: bleibt nur die richtige Taste, wird gesetzt. */
export function detWahl(treppe: Treppe, z: DetZustand, vz: Vorzeichen): { zustand: DetZustand; ergebnis: DetErgebnis } {
  const index = z.gewaehlt;
  if (index === null || !detFreieTasten(treppe, z).includes(vz)) return { zustand: z, ergebnis: { art: "ignoriert", meldung: null, fehler: 0 } };
  const richtig = treppe.toene[index].vz;
  const setzen = (fehler: number): DetZustand => {
    const angezeigt = [...z.angezeigt];
    angezeigt[index] = richtig;
    return { ...z, angezeigt, offen: z.offen.filter((i) => i !== index), gewaehlt: null, versucht: [], fehler: z.fehler + fehler };
  };
  if (vz === richtig) return { zustand: setzen(0), ergebnis: { art: "richtig", meldung: null, fehler: 0 } };
  const versucht = [...z.versucht, vz];
  const bleibtNur = optionenFuer(treppe.toene[index].stamm).filter((x) => !versucht.includes(x)).length === 1;
  const meldung = fehlerText(treppe, index, vz, bleibtNur);
  if (bleibtNur) return { zustand: setzen(1), ergebnis: { art: "gesetzt", meldung, fehler: 1 } };
  return { zustand: { ...z, versucht, fehler: z.fehler + 1 }, ergebnis: { art: "falsch", meldung, fehler: 1 } };
}

/**
 * Die Korrekturen, die die angezeigte Treppe zur Dur-Tonleiter machen, mit genau so vielen Änderungen wie falschen Stufen
 * (Brute-Force über Grundton und Oktave fest). Für den Eindeutigkeitstest: Es darf nur eine Menge geben.
 */
export function detKorrekturen(treppe: Treppe): { index: number; vz: Vorzeichen }[][] {
  const k = treppe.falsch.length;
  const grundton = treppe.toene[0];
  const gueltig = (vzs: Vorzeichen[]): boolean => treppe.toene.every((t, i) => midi({ ...t, vz: vzs[i] }) - midi({ ...grundton, vz: vzs[0] }) === [0, 2, 4, 5, 7, 9, 11, 12][i]);
  const treffer: { index: number; vz: Vorzeichen }[][] = [];
  const mitte = [1, 2, 3, 4, 5, 6];
  const auswahl = (start: number, rest: number, gewaehlt: number[]) => {
    if (rest === 0) {
      const optionen = gewaehlt.map((i) => optionenFuer(treppe.toene[i].stamm));
      const probe = (n: number, vzs: Vorzeichen[]) => {
        if (n === gewaehlt.length) {
          if (gueltig(vzs)) treffer.push(gewaehlt.map((index) => ({ index, vz: vzs[index] })));
          return;
        }
        for (const vz of optionen[n]) {
          if (vz === treppe.angezeigt[gewaehlt[n]]) continue; // eine Änderung muss etwas ändern
          const neu = [...vzs];
          neu[gewaehlt[n]] = vz;
          probe(n + 1, neu);
        }
      };
      probe(0, [...treppe.angezeigt]);
      return;
    }
    for (let i = start; i < mitte.length; i++) auswahl(i + 1, rest - 1, [...gewaehlt, mitte[i]]);
  };
  auswahl(0, k, []);
  return treffer;
}

/* ---------------------------------------------------------------------------------------------------------------------
 * Nebel (weiche Frist: bricht nie ab)
 * ------------------------------------------------------------------------------------------------------------------- */

export interface Nebel {
  frist: number;
  /** wie weit der Nebel schon aufgezogen ist (Sekunden, 0 bis frist) */
  verbraucht: number;
  /** Punkte, die der Nebel schon gekostet hat */
  punkte: number;
}

export const nebelNeu = (frist: number): Nebel => ({ frist, verbraucht: 0, punkte: 0 });
export const nebelAnteil = (n: Nebel): number => Math.max(0, Math.min(1, n.verbraucht / n.frist));

/** Zeit vergeht (nur, wenn nichts angehalten ist und keine Meldung steht). Erreicht der Nebel den Gipfel: ein Punkt, der Nebel weicht auf die Hälfte (höchstens zweimal). */
export function nebelTick(n: Nebel, dtSek: number): { nebel: Nebel; punkt: boolean } {
  const verbraucht = n.verbraucht + Math.max(0, dtSek);
  if (verbraucht < n.frist) return { nebel: { ...n, verbraucht }, punkt: false };
  if (n.punkte >= NEBEL_MAX_PUNKTE) return { nebel: { ...n, verbraucht: n.frist }, punkt: false };
  return { nebel: { ...n, verbraucht: n.frist / 2, punkte: n.punkte + 1 }, punkt: true };
}

/** Eine fehlerfreie Stufe drängt den Nebel zurück */
export const nebelZurueck = (n: Nebel): Nebel => ({ ...n, verbraucht: Math.max(0, n.verbraucht - NEBEL_RUECK) });

/** Steht der Nebel still, weil eine Meldung noch gelesen wird? (alter: Sekunden seit der Meldung) */
export const meldungHaelt = (stufe: Stufe, alterSek: number): boolean => alterSek < MELDUNG_MIN[stufe];

export const nebelText = (n: Nebel): string => `Der Nebel steigt. Jede richtige Stufe schiebt ihn ${NEBEL_RUECK} Sekunden zurück.${n.punkte > 0 ? ` Er hat schon ${n.punkte === 1 ? "einen Punkt" : `${n.punkte} Punkte`} gekostet.` : ""}`;
export const NEBEL_PUNKT_TEXT = "Der Nebel hat den Gipfel erreicht und kostet einen Punkt. Er weicht zurück, die Treppe geht weiter.";

/* ---------------------------------------------------------------------------------------------------------------------
 * Vorzeichen-Riegel
 * ------------------------------------------------------------------------------------------------------------------- */

export type RiegelKategorie = "richtig" | "reihenfolge" | "anzahl" | "art" | "ton";

export interface RiegelKarte {
  art: "kreuz" | "b";
  staemme: Stamm[];
  kategorie: RiegelKategorie;
}

/** Namen der Vorzeichen einer Karte: „fis, cis“ bzw. „b, es“ */
export function karteNamen(k: Pick<RiegelKarte, "art" | "staemme">): string[] {
  return k.staemme.map((s) => nameVon(s, k.art === "kreuz" ? 1 : -1));
}

const gleicheFolge = (a: readonly Stamm[], b: readonly Stamm[]) => a.length === b.length && a.every((s, i) => s === b[i]);

/**
 * Vier Karten zu einer Tonart: eine richtige und drei falsche aus verschiedenen Kategorien (Reihenfolge bei zwei und mehr
 * Vorzeichen, bei einem Vorzeichen stattdessen ein anderer Ton; falsche Anzahl; falsche Art).
 */
export function riegelKarten(tonart: Tonart, rng: Zufall): RiegelKarte[] {
  if (tonart.art === "keine") throw new Error("Der Vorzeichen-Riegel braucht eine Tonart mit Vorzeichen");
  const art = tonart.art;
  const andere = art === "kreuz" ? "b" : "kreuz";
  const n = tonart.vorzeichen.length;
  const richtig: RiegelKarte = { art, staemme: [...tonart.vorzeichen], kategorie: "richtig" };
  const anzahlN = n === 1 ? 2 : rng.pick([n - 1, n + 1]);
  const anzahl: RiegelKarte = { art, staemme: reihe(art).slice(0, anzahlN), kategorie: "anzahl" };
  const falschArt: RiegelKarte = { art: andere, staemme: reihe(andere).slice(0, n), kategorie: "art" };
  /** gleiche Art und Anzahl, aber andere Buchstaben: Wer nur Muster sieht, kann sie nicht aussortieren */
  const andereBuchstaben = (vorhanden: readonly Stamm[]): RiegelKarte => {
    const frei = reihe(art).filter((s) => !richtig.staemme.includes(s) && !vorhanden.includes(s));
    const ersetze = rng.int(0, n - 1);
    const staemme = [...richtig.staemme];
    staemme[ersetze] = rng.pick(frei);
    return { art, staemme, kategorie: "ton" };
  };
  const erste = andereBuchstaben([]);
  let zweite: RiegelKarte;
  if (n === 1) {
    zweite = andereBuchstaben(erste.staemme);
  } else {
    let folge = rng.mischen(richtig.staemme);
    while (gleicheFolge(folge, richtig.staemme)) folge = rng.mischen(richtig.staemme);
    zweite = { art, staemme: folge, kategorie: "reihenfolge" };
  }
  // vierte Karte: falsche Anzahl oder falsche Art (jede zweite Karte weicht im Muster ab, die anderen beiden nicht)
  const muster = rng.next() < 0.5 ? anzahl : falschArt;
  return rng.mischen([richtig, erste, zweite, muster]);
}

/** Rückmeldung zu einer falschen Karte (nennt die Kategorie, nicht die richtige Karte) */
export function karteText(tonart: Tonart, karte: RiegelKarte): string {
  const n = tonart.vorzeichen.length;
  const art = tonart.art === "b" ? "b" : "kreuz";
  switch (karte.kategorie) {
    case "anzahl": {
      const k = karte.staemme.length;
      return `Das ${k === 1 ? "ist" : "sind"} ${zaehlText(karte.art, k)}, ${tonart.name} hat aber ${zaehlText(art, n)}.`;
    }
    case "art":
      return `${tonart.name} hat ${art === "kreuz" ? "Kreuze" : "b"}, die Karte zeigt ${karte.art === "kreuz" ? "Kreuze" : "b"}.`;
    case "reihenfolge":
      return `Die Anzahl stimmt, aber die Reihenfolge nicht. ${reiheText(art)}`;
    case "ton":
      return `${tonart.name} hat ${zaehlText(art, n)}, aber ${n === 1 ? "nicht dieses" : "nicht diese"}. ${reiheText(art)}`;
    default:
      return "";
  }
}

const reiheText = (art: "kreuz" | "b"): string => `${art === "kreuz" ? "Die Kreuze" : "Die b"} kommen immer in dieser Reihe: ${reihe(art).join(", ")}.`;

/** Die Lösung als Satz: „D-Dur hat zwei Kreuze: fis und cis.“ */
export function loesungText(tonart: Tonart): string {
  const art = tonart.art === "b" ? "b" : "kreuz";
  return `${tonart.name} hat ${zaehlText(art, tonart.vorzeichen.length)}: ${aufzaehlung(vorzeichenNamen(tonart))}.`;
}

export interface RiegelZustand {
  /** Karten, die schon falsch gewählt wurden (Index) */
  versucht: number[];
  fehler: number;
  fertig: boolean;
}

export const riegelStart = (): RiegelZustand => ({ versucht: [], fehler: 0, fertig: false });

/** Eine Karte wählen: richtig beendet den Riegel; falsch kostet einen Fehler, die Karte ist weg */
export function riegelKarte(tonart: Tonart, karten: readonly RiegelKarte[], z: RiegelZustand, index: number): { zustand: RiegelZustand; meldung: string | null; fehler: 0 | 1; richtig: boolean } {
  const karte = karten[index];
  if (z.fertig || !karte || z.versucht.includes(index)) return { zustand: z, meldung: null, fehler: 0, richtig: false };
  if (karte.kategorie === "richtig") return { zustand: { ...z, fertig: true }, meldung: null, fehler: 0, richtig: true };
  return { zustand: { ...z, versucht: [...z.versucht, index], fehler: z.fehler + 1 }, meldung: karteText(tonart, karte), fehler: 1, richtig: false };
}

/** Prüfung beim Stecken: Art, Anzahl und Reihenfolge als getrennte Kategorien */
export function steckPruefen(tonart: Tonart, art: "kreuz" | "b", folge: readonly Stamm[]): { ok: boolean; kategorie: RiegelKategorie; meldung: string | null } {
  const soll = tonart.art === "b" ? "b" : "kreuz";
  const n = tonart.vorzeichen.length;
  if (art !== soll) return { ok: false, kategorie: "art", meldung: `${tonart.name} hat ${soll === "kreuz" ? "Kreuze" : "b"}, nicht ${art === "kreuz" ? "Kreuze" : "b"}.` };
  if (folge.length !== n) {
    const k = folge.length;
    const text = k === 0 ? `Du hast noch nichts gesteckt. ${tonart.name} hat ${zaehlText(soll, n)}.` : `Das ${k === 1 ? "ist" : "sind"} ${zaehlText(art, k)}, ${tonart.name} hat aber ${zaehlText(soll, n)}.`;
    return { ok: false, kategorie: "anzahl", meldung: text };
  }
  if (!gleicheFolge(folge, tonart.vorzeichen)) return { ok: false, kategorie: "reihenfolge", meldung: `Die Anzahl stimmt, aber die Reihenfolge nicht. ${reiheText(soll)}` };
  return { ok: true, kategorie: "richtig", meldung: null };
}

/** Stecken: der erste falsche Versuch nennt nur die Kategorie, der zweite die Lösung und beendet den Riegel (jeder falsche Versuch ein Fehler) */
export function steckVersuch(tonart: Tonart, art: "kreuz" | "b", folge: readonly Stamm[], vorher: number): { ok: boolean; fertig: boolean; fehler: 0 | 1; meldung: string | null } {
  const p = steckPruefen(tonart, art, folge);
  if (p.ok) return { ok: true, fertig: true, fehler: 0, meldung: null };
  if (vorher >= 1) return { ok: false, fertig: true, fehler: 1, meldung: `${p.meldung} ${loesungText(tonart)}` };
  return { ok: false, fertig: false, fehler: 1, meldung: p.meldung };
}

/* ---------------------------------------------------------------------------------------------------------------------
 * Wertung
 * ------------------------------------------------------------------------------------------------------------------- */

export const geschafft = (stufe: Stufe, fehler: number): boolean => fehler <= FEHLER_GRENZE[stufe];

/** Flagge am Gipfel: nur bei einer fehlerfreien Treppe (Nebelpunkte zählen mit) */
export const flaggeVerdient = (fehlerDerTreppe: number, nebelPunkte: number): boolean => fehlerDerTreppe === 0 && nebelPunkte === 0;

/* ---------------------------------------------------------------------------------------------------------------------
 * Rundenlängen-Test: simulierte Spieler (Zeitmodell: je Element kommt 1 s für Animation und Nachrücken dazu)
 * ------------------------------------------------------------------------------------------------------------------- */

export type SpielerTyp = "A" | "B" | "C" | "D" | "E" | "L" | "T" | "X";
/** Sekunden je Antwort: A 2, B 4, C 6, D 4 (20 Prozent Fehler), E raet, L langsam (12), X Ausschluss (raet, wählt nach einem Fehler eine andere Taste), T Durchtipper (baut und wählt Karten fehlerfrei, sucht in Detektiv-Treppen aber nur durch Antippen der Stufen 2 bis 7 der Reihe nach) */
const ANTWORT: Record<SpielerTyp, number> = { A: 2, B: 4, C: 6, D: 4, E: 4, L: 12, T: 4, X: 4 };
/** Wie viele Elemente das Prüfen einer Detektiv-Treppe kostet (acht Namen gegen die Höhen vergleichen) */
export const DETEKTIV_PRUEFEN = 4;

export interface Simulation {
  fehler: number;
  nebelPunkte: number;
  sekunden: number;
  geschafft: boolean;
  /** Fehler je gezählter Treppe */
  proTreppe: number[];
}

export function simuliere(typ: SpielerTyp, stufe: Stufe, seed: number): Simulation {
  const rng = zufall(seed * 104729 + stufe * 31 + typ.charCodeAt(0));
  const dauer = ANTWORT[typ] + 1;
  const raet = typ === "E" || typ === "X";
  const irrt = () => (typ === "D" ? rng.next() < 0.2 : false);
  let sekunden = 0;
  let fehler = 0;
  let nebelPunkte = 0;
  const proTreppe: number[] = [];
  const runde = neueRunde(stufe, seed);
  for (const t of runde) {
    let fT = 0;
    const zaehle = (f: number) => { fT += f; if (t.zaehlt) fehler += f; };
    let nebel = t.nebelFrist ? nebelNeu(t.nebelFrist) : null;
    const zeit = (elemente: number) => {
      const dt = elemente * dauer;
      sekunden += dt;
      if (nebel && t.zaehlt) {
        const r = nebelTick(nebel, dt);
        nebel = r.nebel;
        if (r.punkt) { nebelPunkte++; fehler++; fT++; }
      }
    };
    if (t.modus === "detektiv") {
      let z = detStart(t);
      sekunden += DETEKTIV_PRUEFEN * dauer;
      while (!detFertig(z)) {
        const geprueft = new Set(z.geprueft);
        let ziel: number;
        if (raet || irrt()) {
          const kandidaten = [1, 2, 3, 4, 5, 6].filter((i) => !geprueft.has(i) && !(t.falsch.includes(i) && !z.offen.includes(i)));
          ziel = rng.pick(kandidaten);
        } else if (typ === "T") {
          ziel = [1, 2, 3, 4, 5, 6].find((i) => !geprueft.has(i) && !(t.falsch.includes(i) && !z.offen.includes(i)))!;
        } else ziel = z.offen[0];
        sekunden += dauer;
        const a = detTippe(t, z, ziel);
        z = a.zustand;
        zaehle(a.ergebnis.fehler);
        while (z.gewaehlt !== null) {
          const frei = detFreieTasten(t, z);
          const richtig = t.toene[z.gewaehlt].vz;
          const wahl = raet || typ === "T" || irrt() ? rng.pick(frei) : richtig;
          sekunden += dauer;
          const w = detWahl(t, z, wahl);
          z = w.zustand;
          zaehle(w.ergebnis.fehler);
        }
      }
    } else {
      let z = bauStart();
      while (!bauFertig(z)) {
        const frei = freieTasten(t, z);
        const richtig = t.toene[z.schritt].vz;
        const wahl = raet || irrt() ? rng.pick(frei) : richtig;
        zeit(1);
        const r = bauWahl(t, z, wahl);
        z = r.zustand;
        zaehle(r.ergebnis.fehler);
        if (nebel && r.ergebnis.fehler === 0 && r.ergebnis.art === "richtig") nebel = nebelZurueck(nebel);
      }
      if (t.riegel === "karten") {
        const karten = riegelKarten(t.tonart, rng);
        let rz = riegelStart();
        sekunden += 2 * dauer;
        while (!rz.fertig) {
          const frei = karten.map((_, i) => i).filter((i) => !rz.versucht.includes(i));
          const richtigIndex = karten.findIndex((k) => k.kategorie === "richtig");
          const wahl = raet || irrt() ? rng.pick(frei) : richtigIndex;
          const r = riegelKarte(t.tonart, karten, rz, wahl);
          rz = r.zustand;
          zaehle(r.fehler);
          if (!rz.fertig) sekunden += dauer;
        }
      } else if (t.riegel === "stecken") {
        let vorher = 0;
        for (;;) {
          sekunden += (t.tonart.vorzeichen.length + 2) * dauer;
          let art: "kreuz" | "b" = t.tonart.art === "b" ? "b" : "kreuz";
          let folge: Stamm[] = [...t.tonart.vorzeichen];
          if (raet || irrt()) {
            art = rng.pick(["kreuz", "b"] as const);
            folge = rng.auswahl(KREUZ_REIHE, rng.int(1, 4));
          }
          const r = steckVersuch(t.tonart, art, folge, vorher);
          zaehle(r.fehler);
          vorher++;
          if (r.fertig) break;
        }
      }
    }
    if (t.zaehlt) proTreppe.push(fT);
  }
  return { fehler, nebelPunkte, sekunden, geschafft: geschafft(stufe, fehler), proTreppe };
}
