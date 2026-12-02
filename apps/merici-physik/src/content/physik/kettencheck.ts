// Prüfung der Übung „Baue eine Energiekette“ (Lückenart kettenbau): Regeln statt fester Lösung. Jede Karte trägt in der Aufgabe selbst,
// was sie aufnimmt und abgibt (Wandler: nimmt/gibt, Speicher: zwei Phasen auf zwei Plätzen). Eine Kette stimmt, wenn jedes Gerät aufnimmt,
// was davor ankommt, und das letzte die Zielenergie abgibt; deshalb können mehrere Ketten richtig sein. Reine Logik ohne React
// (auch vom Generator, vom Selbsttest und von den Textfassungen genutzt).
//
// Begriffe: Platz i liegt zwischen Pfeil i (davor) und Pfeil i + 1 (danach); der erste Pfeil zeigt den Anfang, der letzte das Ziel.
// Ein leerer Platz wird übersprungen: die Pfeile davor und danach verbinden sich zu einem Pfeil (gezeigt wird der erste davon, bei Anfang
// und Ziel der feste). Ein Speicher belegt zwei Plätze, der Pfeil dazwischen zeigt die gespeicherte Energieart.
import type { EnergyForm, GapVerdict, KettenbauGap, KettenKarte } from "../types";
import { energyName } from "./energie";

const E = energyName;
const cap = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const DET = { der: "Der", die: "Die", das: "Das" } as const;
/** „Der Elektromotor“ */
const derName = (karte: KettenKarte) => `${DET[karte.det]} ${karte.name}`;

export type Arrows = readonly (EnergyForm | null | undefined)[];
export type Slots = readonly (string | null | undefined)[];

/** Ein Glied der gelegten Kette: eine Karte (Speicher auf zwei Plätzen) mit dem, was sie aufnimmt und abgibt */
export interface KettenGlied {
  karte: KettenKarte;
  /** erster und letzter Platz */
  von: number;
  bis: number;
  nimmt: EnergyForm;
  gibt: EnergyForm;
  /** Speicher auf zwei Plätzen */
  paar: boolean;
  /** Speicher auf einem Platz (Batterie) oder auf zwei Plätzen */
  speicher: boolean;
}

/** Befund zu einem Platz (platz), einem Pfeil (pfeil) oder zur ganzen Kette (beides fehlt) */
export interface KettenProblem {
  platz?: number;
  pfeil?: number;
  message: string;
  tag: string;
  code: string;
}

export const karteVon = (gap: KettenbauGap, id: string | null | undefined): KettenKarte | undefined => (id ? gap.karten.find((karte) => karte.id === id) : undefined);

/** Alle Karten, die auf den Plätzen liegen: feste (aus der Aufgabe) und die vom Kind gelegten (slots enthält nur die vom Kind gelegten) */
export const kettenVoll = (gap: KettenbauGap, slots: Slots): (string | null)[] => Array.from({ length: gap.places }, (_, i) => slots[i] ?? gap.fest?.[i] ?? null);

/** Anfangszustand: nichts gelegt (feste Karten stehen in der Aufgabe, nicht in slots), Anfang und Ziel stehen an den Enden, alle anderen Pfeile sind leer */
export function kettenLeer(gap: KettenbauGap): { slots: (string | null)[]; arrows: (EnergyForm | null)[] } {
  const slots = Array.from({ length: gap.places }, () => null);
  const arrows: (EnergyForm | null)[] = Array.from({ length: gap.places + 1 }, () => null);
  arrows[0] = gap.start;
  arrows[gap.places] = gap.ziel;
  return { slots, arrows };
}

/** Hat das Kind noch nichts gelegt (nur feste Karten liegen)? */
export const kettenUnberuehrt = (gap: KettenbauGap, slots: Slots): boolean => Array.from({ length: gap.places }, (_, i) => i).every((i) => !slots[i] || slots[i] === gap.fest?.[i]);

/** Wie viele Plätze sind belegt? */
export function kettenBelegt(gap: KettenbauGap, slots: Slots): number {
  return kettenVoll(gap, slots).filter(Boolean).length;
}

/** Sind so viele Plätze belegt, dass die Kette fertig sein kann (höchstens `leer` Plätze leer)? Dann erscheinen die Chips zum Beschriften. */
export const kettenEntschieden = (gap: KettenbauGap, slots: Slots): boolean => gap.places - kettenBelegt(gap, slots) <= (gap.leer ?? 0);

// ---------------------------------------------------------------------------
// Karten legen und nehmen (Antippen und Ziehen): reine Funktionen auf der Platzliste

const frei = (gap: KettenbauGap, i: number) => i >= 0 && i < gap.places && !gap.fest?.[i];

/** Karte (samt zweiter Hälfte eines Speichers) von allen Plätzen nehmen, auf denen die Kennung liegt und die nicht fest sind */
function nehmen(gap: KettenbauGap, slots: (string | null)[], id: string | null) {
  if (!id) return;
  slots.forEach((value, i) => { if (value === id && frei(gap, i)) slots[i] = null; });
}

/** Wohin kommt ein Speicher, wenn das Kind `platz` antippt? (erster seiner zwei Plätze, oder null) */
export function kettenPaarStart(gap: KettenbauGap, platz: number): number | null {
  if (gap.doppel !== undefined) return platz === gap.doppel || platz === gap.doppel + 1 ? gap.doppel : null;
  const start = platz + 1 < gap.places ? platz : platz - 1;
  return frei(gap, start) && frei(gap, start + 1) ? start : null;
}

/** Karte auf einen Platz legen. Was dort lag, kommt zurück in den Vorrat. null = geht nicht (fester Platz, Doppelplatz gehört dem Speicher). */
export function kettenPlatzieren(gap: KettenbauGap, slots: Slots, id: string, platz: number): (string | null)[] | null {
  const karte = karteVon(gap, id);
  if (!karte) return null;
  const next = Array.from({ length: gap.places }, (_, i) => slots[i] ?? null);
  if (karte.phasen) {
    const start = kettenPaarStart(gap, platz);
    if (start === null || !frei(gap, start) || !frei(gap, start + 1)) return null;
    nehmen(gap, next, id);
    nehmen(gap, next, next[start]);
    nehmen(gap, next, next[start + 1]);
    next[start] = id;
    next[start + 1] = id;
    return next;
  }
  if (!frei(gap, platz)) return null;
  if (gap.doppel !== undefined && (platz === gap.doppel || platz === gap.doppel + 1)) return null;
  nehmen(gap, next, id);
  nehmen(gap, next, next[platz]);
  next[platz] = id;
  return next;
}

/** Karte vom Platz nehmen (ein Speicher geht ganz). null = nichts zu nehmen oder fest. */
export function kettenEntfernen(gap: KettenbauGap, slots: Slots, platz: number): (string | null)[] | null {
  const id = slots[platz] ?? null;
  if (!id || !frei(gap, platz)) return null;
  const next = Array.from({ length: gap.places }, (_, i) => slots[i] ?? null);
  nehmen(gap, next, id);
  return next;
}

/** Darf `id` auf `platz`? (für die Hervorhebung der Plätze, die eine Karte annehmen) */
export const kettenKannPlatz = (gap: KettenbauGap, slots: Slots, id: string, platz: number): boolean => kettenPlatzieren(gap, slots, id, platz) !== null;

// ---------------------------------------------------------------------------
// Die gelegte Kette lesen

interface Gelesen { glieder: KettenGlied[]; probleme: KettenProblem[] }

/** Plätze von links nach rechts zu Gliedern zusammenfassen (ein Speicher = zwei gleiche Karten nebeneinander); Formfehler werden Probleme */
function lesen(gap: KettenbauGap, eigene: Slots): Gelesen {
  const slots = kettenVoll(gap, eigene);
  const glieder: KettenGlied[] = [];
  const probleme: KettenProblem[] = [];
  const benutzt = new Set<string>();
  const n = gap.places;
  let i = 0;
  while (i < n) {
    const id = slots[i] ?? null;
    if (!id) { i++; continue; }
    const karte = karteVon(gap, id);
    if (!karte) { probleme.push({ platz: i, message: "Diese Karte gehört nicht zur Aufgabe.", tag: "unbekannte Karte", code: "kette.unbekannt" }); i++; continue; }
    if (benutzt.has(id)) {
      probleme.push({ platz: i, message: "Jede Karte gibt es nur einmal.", tag: "Karte doppelt", code: "kette.doppelt" });
      while (i < n && slots[i] === id) i++;
      continue;
    }
    if (karte.phasen) {
      if (i + 1 < n && slots[i + 1] === id) {
        benutzt.add(id);
        glieder.push({ karte, von: i, bis: i + 1, nimmt: karte.phasen[0].nimmt, gibt: karte.phasen[1].gibt, paar: true, speicher: true });
        i += 2;
      } else {
        probleme.push({ platz: i, message: `${derName(karte)} braucht zwei Plätze nebeneinander: einen zum Laden und einen zum Abgeben.`, tag: "Speicher auf einem Platz", code: "kette.speicher-paar" });
        i++;
      }
      continue;
    }
    if (!karte.nimmt || !karte.gibt) { probleme.push({ platz: i, message: "Diese Karte kann nicht in die Kette.", tag: "Karte ohne Eingang", code: "kette.unbekannt" }); i++; continue; }
    benutzt.add(id);
    glieder.push({ karte, von: i, bis: i, nimmt: karte.nimmt, gibt: karte.gibt, paar: false, speicher: !!karte.speicher });
    i++;
  }
  return { glieder, probleme };
}

/** Die gelegten Glieder (ohne Prüfung), z. B. für die Anzeige */
export const kettenGlieder = (gap: KettenbauGap, slots: Slots): KettenGlied[] => lesen(gap, slots).glieder;

/** Pfeilindex, der einen Übergang j (0 = Anfang bis erstes Glied … m = letztes Glied bis Ziel) zeigt: Anfang und Ziel fest, sonst der erste Pfeil nach dem Glied davor */
export function kettenPfeilVon(gap: KettenbauGap, glieder: readonly KettenGlied[], j: number): number {
  if (j <= 0) return 0;
  if (j >= glieder.length) return gap.places;
  return glieder[j - 1].bis + 1;
}

/** Zeigt dieser Pfeil etwas? Verdeckt ist ein Pfeil nur im Lauf über leere Plätze (nicht der erste davon, nicht Anfang und Ziel). */
export function kettenPfeilSichtbar(gap: KettenbauGap, slots: Slots, index: number): boolean {
  if (!kettenEntschieden(gap, slots)) return true;
  const { glieder } = lesen(gap, slots);
  if (glieder.length === 0) return index === 0 || index === gap.places;
  if (glieder.some((glied) => glied.paar && glied.von + 1 === index)) return true;
  for (let j = 0; j <= glieder.length; j++) if (kettenPfeilVon(gap, glieder, j) === index) return true;
  return false;
}

/** Energieart, die ein selbst beschriftender Pfeil zeigt (Stufe 1): was das Glied davor abgibt, sonst was das Glied danach aufnimmt, sonst null */
export function kettenPfeilAuto(gap: KettenbauGap, slots: Slots, index: number): EnergyForm | null {
  if (index <= 0) return gap.start;
  if (index >= gap.places) return gap.ziel;
  const { glieder } = lesen(gap, slots);
  const davor = glieder.find((glied) => glied.bis === index - 1);
  if (davor) return davor.gibt;
  const dazwischen = glieder.find((glied) => glied.paar && glied.von + 1 === index);
  if (dazwischen?.karte.phasen) return dazwischen.karte.phasen[0].gibt;
  const danach = glieder.find((glied) => glied.von === index);
  return danach ? danach.nimmt : null;
}

/** Die richtigen Pfeilbeschriftungen zur gelegten Kette (nur die sichtbaren Pfeile; die übrigen null). Grundlage der Musterlösung. */
export function kettenPfeile(gap: KettenbauGap, slots: Slots): (EnergyForm | null)[] {
  const { glieder } = lesen(gap, slots);
  const arrows: (EnergyForm | null)[] = Array.from({ length: gap.places + 1 }, () => null);
  arrows[0] = gap.start;
  arrows[gap.places] = gap.ziel;
  for (let j = 1; j < glieder.length; j++) arrows[kettenPfeilVon(gap, glieder, j)] = glieder[j - 1].gibt;
  for (const glied of glieder) if (glied.paar && glied.karte.phasen) arrows[glied.von + 1] = glied.karte.phasen[0].gibt;
  return arrows;
}

// ---------------------------------------------------------------------------
// Prüfung

/** Alle Befunde zur gelegten und beschrifteten Kette, in Leserichtung (von oben nach unten). Leer = richtig. */
export function kettenProbleme(gap: KettenbauGap, slots: Slots, arrows: Arrows): KettenProblem[] {
  const { glieder, probleme } = lesen(gap, slots);
  const leer = gap.places - kettenBelegt(gap, slots);
  if (leer > (gap.leer ?? 0)) {
    return [{ message: (gap.leer ?? 0) === 0 ? "Es sind noch nicht alle Plätze belegt." : "Die Kette ist noch zu kurz.", tag: "Plätze leer", code: "kette.leer" }];
  }
  const out: KettenProblem[] = [...probleme];
  if (glieder.length === 0) return [...out, { message: "Zwischen Anfang und Ziel fehlt noch etwas.", tag: "Kette leer", code: "kette.leer" }];
  // Doppelplatz: nur der Speicher gehört dorthin
  if (gap.doppel !== undefined) {
    for (const glied of glieder) {
      if (glied.paar && glied.von !== gap.doppel) out.push({ platz: glied.von, message: `${derName(glied.karte)} gehört auf den Doppelplatz.`, tag: "Speicher falsch gelegt", code: "kette.doppelplatz" });
      if (!glied.paar && glied.von >= gap.doppel && glied.von <= gap.doppel + 1) out.push({ platz: glied.von, message: "Auf den Doppelplatz gehört der Speicher.", tag: "Doppelplatz", code: "kette.doppelplatz" });
    }
  }
  const m = glieder.length;
  for (let j = 0; j <= m; j++) {
    const links = j === 0 ? gap.start : glieder[j - 1].gibt;
    const rechts = j === m ? gap.ziel : glieder[j].nimmt;
    if (links !== rechts) {
      if (j === m) {
        const glied = glieder[m - 1];
        out.push({ platz: glied.von, message: `Am Ende soll ${E(gap.ziel)} herauskommen. ${derName(glied.karte)} gibt aber ${abgeben(glied)} ab.`, tag: "Ausgang passt nicht zum Ziel", code: "kette.ausgang" });
      } else {
        const glied = glieder[j];
        out.push(j === 0
          ? { platz: glied.von, message: `Am Anfang steckt ${E(gap.start)}. ${derName(glied.karte)} nimmt aber ${laden(glied)} auf.`, tag: "Eingang passt nicht zum Anfang", code: "kette.anfang" }
          : { platz: glied.von, message: `${derName(glied.karte)} nimmt ${laden(glied)} auf. Davor liegt aber ${lc(derName(glieder[j - 1].karte))}, und ${pronomen(glieder[j - 1].karte)} gibt ${abgeben(glieder[j - 1])} ab.`, tag: "Eingang passt nicht", code: "kette.eingang" });
      }
    } else if (gap.pfeile === "kind" && j > 0 && j < m) {
      // Übergang stimmt: der Pfeil dazwischen muss dazu passen
      const index = kettenPfeilVon(gap, glieder, j);
      const label = arrows[index] ?? null;
      if (label === null) out.push({ pfeil: index, message: "Dieser Pfeil hat noch keine Beschriftung.", tag: "Pfeil leer", code: "kette.pfeil-leer" });
      else if (label !== links) out.push({ pfeil: index, message: `Dieser Pfeil passt nicht zu dem, was ${lc(derName(glieder[j - 1].karte))} abgibt.`, tag: "Pfeil passt nicht", code: "kette.pfeil" });
    }
  }
  if (gap.pfeile === "kind") {
    for (const glied of glieder) {
      if (!glied.paar || !glied.karte.phasen) continue;
      const index = glied.von + 1;
      const label = arrows[index] ?? null;
      if (label === null) out.push({ pfeil: index, message: `Beschrifte auch den Pfeil im Speicher: Was bewahrt ${lc(derName(glied.karte))} auf?`, tag: "Speicherart leer", code: "kette.speicherart" });
      else if (label !== glied.karte.phasen[0].gibt) out.push({ pfeil: index, message: `Dieser Pfeil zeigt, was ${lc(derName(glied.karte))} aufbewahrt. Das stimmt noch nicht.`, tag: "Speicherart", code: "kette.speicherart" });
    }
  }
  if (gap.maxWandler !== undefined && m > gap.maxWandler) {
    const speicher = glieder.some((glied) => glied.speicher);
    out.push({
      message: speicher
        ? `In der Kette liegen mehr Wandler, als erlaubt sind. Ein Speicher zählt als ein Wandler. Erlaubt sind höchstens ${zahlWort(gap.maxWandler)}.`
        : `In der Kette liegen mehr Wandler, als erlaubt sind. Erlaubt sind höchstens ${zahlWort(gap.maxWandler)}.`,
      tag: speicher ? "Speicher falsch gezählt" : "zu viele Wandler",
      code: speicher ? "kette.speicher-zaehlen" : "kette.zu-viele",
    });
  }
  // Karten- und Pfeilfehler getrennt: Solange eine Karte nicht passt, sind die Pfeile nicht dran (die Meldung bezieht sich auf die Karten, nie auf einen Pfeil des Kindes)
  const kartenFehler = out.filter((problem) => problem.pfeil === undefined);
  return (kartenFehler.length ? kartenFehler : out).sort((a, b) => lage(a) - lage(b));
}

/** „elektrische Energie“ bzw. beim Speicher „beim Laden elektrische Energie“ */
const laden = (glied: KettenGlied) => (glied.paar ? `beim Laden ${E(glied.nimmt)}` : E(glied.nimmt));
/** „Bewegungsenergie“ bzw. beim Speicher „beim Abgeben Bewegungsenergie“ */
const abgeben = (glied: KettenGlied) => (glied.paar ? `beim Abgeben ${E(glied.gibt)}` : E(glied.gibt));
const lc = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);
/** „er“, „sie“, „es“ zur Karte */
const pronomen = (karte: KettenKarte) => ({ der: "er", die: "sie", das: "es" })[karte.det];
const ZAHLEN = ["null", "einen", "zwei", "drei", "vier", "fünf"];
const zahlWort = (n: number) => ZAHLEN[n] ?? String(n);

/** Reihenfolge von oben nach unten: Pfeil i liegt vor Platz i */
const lage = (problem: KettenProblem): number => (problem.pfeil !== undefined ? problem.pfeil * 2 : problem.platz !== undefined ? problem.platz * 2 + 1 : 1e6);

/** Befunde mit dem Gerät, wenn nichts oder nur Feste liegt, ist die Eingabe noch leer */
export function checkKettenbauGap(gap: KettenbauGap, slots: Slots, arrows: Arrows): GapVerdict {
  const probleme = kettenProbleme(gap, slots, arrows);
  if (probleme.length === 0) return { status: "ok" };
  if (kettenUnberuehrt(gap, slots)) return { status: "empty" };
  const erstes = probleme[0];
  return { status: "error", message: erstes.message, tag: erstes.tag, code: erstes.code };
}

/** Musterlösung als Eingabe */
export const kettenSolution = (gap: KettenbauGap): { slots: (string | null)[]; arrows: (EnergyForm | null)[] } => ({ slots: [...gap.answer.slots], arrows: [...gap.answer.arrows] });

// ---------------------------------------------------------------------------
// Alle richtigen Ketten (Generator und Selbsttest)

/** Alle Platzlisten, die nach den Regeln richtig sind (die Pfeile ergeben sich dann eindeutig), mit den eingesetzten Karten. */
export function kettenLoesungen(gap: KettenbauGap): (string | null)[][] {
  const n = gap.places;
  const out: (string | null)[][] = [];
  const slots: (string | null)[] = kettenVoll(gap, []);
  const benutzt = new Set<string>(slots.filter((id): id is string => !!id));
  const pool = gap.karten.filter((karte) => !benutzt.has(karte.id));
  const rec = (p: number, leer: number) => {
    if (p >= n) {
      const arrows = kettenPfeile(gap, slots);
      if (kettenProbleme(gap, slots, arrows).length === 0) out.push([...slots]);
      return;
    }
    if (gap.fest?.[p]) { rec(p + 1, leer); return; }
    if (leer < (gap.leer ?? 0) && !(gap.doppel !== undefined && (p === gap.doppel || p === gap.doppel + 1))) rec(p + 1, leer + 1);
    for (const karte of pool) {
      if (benutzt.has(karte.id)) continue;
      if (karte.phasen) {
        if (p + 1 >= n || gap.fest?.[p + 1] || (gap.doppel !== undefined && p !== gap.doppel)) continue;
        benutzt.add(karte.id);
        slots[p] = karte.id;
        slots[p + 1] = karte.id;
        rec(p + 2, leer);
        slots[p] = null;
        slots[p + 1] = null;
        benutzt.delete(karte.id);
      } else {
        if (gap.doppel !== undefined && (p === gap.doppel || p === gap.doppel + 1)) continue;
        benutzt.add(karte.id);
        slots[p] = karte.id;
        rec(p + 1, leer);
        slots[p] = null;
        benutzt.delete(karte.id);
      }
    }
  };
  rec(0, 0);
  return out;
}

/** Namen der Karten einer Platzliste von links nach rechts (Speicher einmal), für Texte */
export function kettenNamen(gap: KettenbauGap, slots: Slots): string[] {
  return kettenGlieder(gap, slots).map((glied) => glied.karte.name);
}

/** Lesbare Fassung einer Karte: „Elektromotor: nimmt elektrische Energie auf, gibt Bewegungsenergie ab“ */
export function karteText(karte: KettenKarte): string {
  if (karte.phasen) return `${karte.name} (Speicher, zwei Plätze): nimmt ${E(karte.phasen[0].nimmt)} auf, bewahrt ${E(karte.phasen[0].gibt)} auf, gibt ${E(karte.phasen[1].gibt)} ab`;
  return `${karte.name}${karte.speicher ? " (Speicher)" : ""}: nimmt ${E(karte.nimmt!)} auf, gibt ${E(karte.gibt!)} ab`;
}

export { cap as kettenCap };
