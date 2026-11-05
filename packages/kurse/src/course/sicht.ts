/**
 * Nutrottos Sicht als Text: Was liegt vor Nutrotto und was auf seinem eigenen Feld? Reine Daten ohne WebGL.
 *
 * Die Level „Im Dunkeln“ (`Task.eyeOnly`) zeigen keine Übersicht. Damit auch die 2D-Ansicht und der Text für den
 * Bildschirmleser nicht die ganze Karte verraten, beschreiben sie nur diese zwei Felder, genau das, was die Sensoren
 * „vorne ist …?“ und „hier ist …?“ abfragen können. Barrierefrei bleibt das Level so trotzdem: Wer nichts sieht,
 * bekommt dieselben Angaben vorgelesen wie alle anderen sehen.
 */
import { frontPosition, heightPassage, type Task, type WorldState } from "./engine.ts";
import { figurText } from "./figur.ts";
import { hasHeights, heightStep } from "./heights.ts";
import { ICE_LABEL, REED_SITE_LABEL, nutriaCell, usesNutriaLook } from "./nutriaCell.ts";

export interface SichtFeld {
  /** Beschriftung für Bildschirmleser und Tooltip */
  label: string;
  /** Kurzzeichen für die 2D-Ansicht */
  glyph: string;
  /** Untergrund, für die Farbe in der 2D-Ansicht */
  tile: "land" | "wasser" | "fels" | "eis" | "rand";
  /** Liegt etwas auf dem Feld (Karotte, Jungtier, Fahne, Nest …)? */
  etwas: boolean;
}

export interface Sicht {
  hier: SichtFeld;
  vorne: SichtFeld;
  /** Zusammenfassung für den Bildschirmleser: nur diese zwei Felder, keine Koordinaten, keine Gesamtzahlen */
  text: string;
}

const RICHTUNG = ["Norden", "Osten", "Süden", "Westen"] as const;

const keyOf = (x: number, z: number) => `${x},${z}`;

/** Beschriftung eines Feldes, wie es Nutrotto sieht (ohne Nutrotto selbst). Gleiche Wörter wie die 2D-Ansicht der Welt. */
export function feldInfo(task: Task, state: WorldState, x: number, z: number): SichtFeld {
  const tileChar = task.world[z]?.[x];
  if (tileChar === undefined) return { label: "Hier endet die Welt", glyph: "", tile: "rand", etwas: false };
  const key = keyOf(x, z);
  const nutria = nutriaCell(task, state, x, z);
  const reed = usesNutriaLook(task) && (task.bridges?.length ?? 0) > 0;
  const station = task.stations?.find((item) => item.position.x === x && item.position.z === z);
  const lever = task.switches?.find((item) => item.position.x === x && item.position.z === z);
  const gate = task.switches?.some((item) => item.gates.some((p) => p.x === x && p.z === z));
  const crushed = state.crushed?.includes(key);
  const built = state.built?.includes(key);
  const site = task.bridges?.some((p) => p.x === x && p.z === z);
  const carrot =
    task.carrots.some((p) => p.x === x && p.z === z) && !state.collected.includes(key) && !crushed;
  const target =
    task.expected?.position === "start"
      ? task.start
      : task.expected?.position && typeof task.expected.position === "object"
        ? task.expected.position
        : task.goal;
  const goal = task.expected?.position !== false && target.x === x && target.z === z;
  const tile: SichtFeld["tile"] =
    tileChar === "~" ? "wasser" : tileChar === "#" ? "fels" : tileChar === "i" ? "eis" : "land";
  let label: string;
  let glyph: string;
  if (nutria) {
    label = nutria.label;
    glyph = nutria.glyph;
  } else if (station) {
    label = "Station";
    glyph = "◯";
  } else if (crushed) {
    label = "Zerdrückte Karotte";
    glyph = "✹";
  } else if (built) {
    label = reed ? "Schilfbrücke" : "Brücke";
    glyph = "≡";
  } else if (site) {
    label = reed ? REED_SITE_LABEL : "Hier kannst du eine Brücke bauen";
    glyph = reed ? "⌇" : "+";
  } else if (lever) {
    label = "Schalter";
    glyph = "⏚";
  } else if (gate) {
    label = "Tor";
    glyph = "▥";
  } else if (carrot) {
    label = "Karotte";
    glyph = "🥕";
  } else if (goal) {
    label = "Fahne";
    glyph = "⚑";
  } else if (tileChar === "~") {
    label = "Wasser";
    glyph = "";
  } else if (tileChar === "#") {
    label = "Fels";
    glyph = "◆";
  } else if (tileChar === "i") {
    label = ICE_LABEL;
    glyph = "❄";
  } else {
    label = "Weg";
    glyph = "";
  }
  return { label, glyph, tile, etwas: !!(nutria || station || crushed || built || site || lever || gate || carrot || goal) };
}

/** Was Nutrotto vor sich und auf seinem Feld sieht. Bei Höhenunterschieden gehört die Stufe zum Feld vorne. */
export function sichtVon(task: Task, state: WorldState): Sicht {
  const vorneAt = frontPosition(state);
  const hierRoh = feldInfo(task, state, state.x, state.z);
  // Auf dem eigenen Feld zählt nur, was dort liegt oder steht; der Boden selbst ist „nichts Besonderes“.
  const hier: SichtFeld = hierRoh.etwas
    ? hierRoh
    : { label: hierRoh.tile === "eis" ? ICE_LABEL : "nichts Besonderes", glyph: hierRoh.glyph, tile: hierRoh.tile, etwas: false };
  let vorne = feldInfo(task, state, vorneAt.x, vorneAt.z);
  if (hasHeights(task) && task.world[vorneAt.z]?.[vorneAt.x] !== undefined) {
    const from = { x: state.x, z: state.z };
    const step = heightStep(task, from, vorneAt);
    const passage = heightPassage(task, state, from, vorneAt);
    if (step === "hop" && passage.ok) vorne = { ...vorne, label: `${vorne.label}, eine Stufe tiefer` };
    else if (step === "tooDeep") vorne = { ...vorne, label: `${vorne.label}, viel tiefer` };
    else if (!passage.ok && passage.code === "height_wall") vorne = { ...vorne, label: `${vorne.label}, eine Wand` };
  }
  const gesammelt = state.collected.length;
  const rucken = state.back?.length ?? 0;
  const text =
    `Nutrotto blickt nach ${RICHTUNG[state.direction]}. Du siehst nur, was Nutrotto sieht. ` +
    `Vorne: ${vorne.label}. Hier: ${hier.label}.` +
    (gesammelt ? ` ${gesammelt} ${gesammelt === 1 ? "Karotte" : "Karotten"} gesammelt.` : "") +
    (rucken ? ` ${rucken} ${rucken === 1 ? "Jungtier" : "Jungtiere"} auf dem Rücken.` : "");
  return { hier, vorne, text: figurText(text) };
}
