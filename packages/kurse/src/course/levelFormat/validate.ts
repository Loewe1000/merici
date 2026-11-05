/**
 * Prüfung eines Level-Dokuments, bevor es gespielt oder eingereicht wird. Vier Stufen:
 *  1. Format: JSON und Schema, mit deutschen, feldgenauen Meldungen (und Zeilen, wenn der Text vorliegt)
 *  2. Aufbau: Karte (Start, Ziel, erreichbar), Setup der Welt, Vorrat, Zufall, Programme lesbar
 *  3. Lösbarkeit: Die Musterlösung löst jede Runde (bei Zufall auch viele Zufallswelten); ein leeres Programm löst nicht
 *  4. Inhalt: die Regeln des Inhalts-Audits (Vollständigkeit, Beschreibungslänge, Tipps ohne Lösung, Blockvorrat)
 * Stufe 3 und 4 laufen nur, wenn 1 und 2 ohne Fehler sind.
 */
import { SENSOR_ENTRY_TOKENS } from "../sensorMenus.ts";
import { hasHeights, heightAt, heightStep, rampDirection, rampFoot, rampStep } from "../heights.ts";
import { CodeError } from "../code.ts";
import {
  ProgramValidationError,
  evaluateProgram,
  runProgram,
  stepLimitOf,
  taskForCase,
  type Direction,
  type Task,
} from "../engine.ts";
import { gardenGenerators } from "../gardenGenerators.ts";
import { applyRound, makeCtx } from "../gardenRounds.ts";
import { getUniverse } from "../universes/index.ts";
import { gradedRound } from "../worldRounds.ts";
import { karteLesen, rundeZuFall } from "./karte.ts";
import {
  RUNDEN_AUSWAHL,
  hatZufall,
  levelAbmelden,
  levelRegistrieren,
  levelZuTask,
  weltSetup,
} from "./convert.ts";
import { getGenerator, generatorenFuer, parameterPruefen, type GeneratorDef } from "./generators.ts";
import { JsonSyntaxFehler, jsonLesen, zeileZu } from "./json.ts";
import {
  DatenbankSchema,
  GartenLevelSchema,
  WELTEN,
  WeltLevelSchema,
  type GartenLevel,
  type LevelDoc,
  type Welt,
  type WeltLevel,
} from "./schema.ts";
import { SETUP_FELDER } from "./setupFields.generated.ts";

export type Stufe = "fehler" | "warnung" | "hinweis";
export type Art = "format" | "aufbau" | "loesbarkeit" | "inhalt";

export interface Befund {
  stufe: Stufe;
  art: Art;
  /** Feldpfad im Dokument, z. B. "runden[1].karte[2]" ("" = ganzes Dokument) */
  pfad: string;
  /** Zeile im Text (ab 1), wenn der Text geprüft wurde */
  zeile?: number;
  meldung: string;
}

export interface Pruefbericht {
  /** Keine Fehler: das Level darf gespielt und eingereicht werden (Warnungen sind erlaubt) */
  ok: boolean;
  befunde: Befund[];
  /** Das geprüfte Dokument, wenn das Format stimmt */
  doc?: LevelDoc;
  /** Wie viele Zufallswelten die Lösbarkeitsprüfung durchgespielt hat */
  welten?: number;
  dauerMs: number;
}

export interface PruefOptionen {
  /** Zeilen je Pfad aus `jsonLesen`, für Zeilenangaben */
  zeilen?: Map<string, number>;
  /** Zahl der Zufallswelten bei Level mit Zufall (Standard 20) */
  zufallsSeeds?: number;
  /** Höchstdauer der Lösbarkeitsprüfung in ms (Standard 20000); danach wird abgebrochen und gewarnt */
  zeitbudgetMs?: number;
  /** Regeln des Inhalts-Audits mitprüfen (Standard ja) */
  inhalt?: boolean;
  /** Ids, die schon vergeben sind (zusätzlich zu den eingebauten Leveln) */
  vergebeneIds?: Iterable<string>;
  /** Ids der eingebauten Level als vergeben behandeln (Standard ja; aus bei der Prüfung der Beispiel-Dateien selbst) */
  eingebauteIds?: boolean;
}

const TYPEN: Record<string, string> = {
  string: "ein Text",
  number: "eine Zahl",
  boolean: "wahr oder falsch (true/false)",
  array: "eine Liste",
  object: "ein Objekt { … }",
  undefined: "nichts",
  null: "nichts (null)",
  record: "ein Objekt { … }",
  int: "eine ganze Zahl",
  integer: "eine ganze Zahl",
};
const typName = (name: string) => TYPEN[name] ?? name;
const wasIst = (wert: unknown) =>
  wert === null ? "null" : Array.isArray(wert) ? "eine Liste" : typName(typeof wert);

export const pfadText = (pfad: readonly PropertyKey[]): string =>
  pfad.reduce<string>(
    (text, teil) => (typeof teil === "number" ? `${text}[${teil}]` : text ? `${text}.${String(teil)}` : String(teil)),
    "",
  );

/** Levenshtein-Abstand für „meintest du …?“ */
function abstand(a: string, b: string): number {
  const zeile = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diagonal = zeile[0];
    zeile[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const alt = zeile[j];
      zeile[j] = Math.min(zeile[j] + 1, zeile[j - 1] + 1, diagonal + (a[i - 1] === b[j - 1] ? 0 : 1));
      diagonal = alt;
    }
  }
  return zeile[b.length];
}
export function aehnlich(wort: string, kandidaten: readonly string[]): string | undefined {
  let beste: string | undefined;
  let bestes = Infinity;
  for (const k of kandidaten) {
    const d = abstand(wort.toLowerCase(), k.toLowerCase());
    if (d < bestes) {
      bestes = d;
      beste = k;
    }
  }
  return beste !== undefined && bestes <= Math.max(2, Math.floor(wort.length / 3)) ? beste : undefined;
}

/** Erlaubte Felder des Objekts am Pfad (aus dem Zod-Schema), für „meintest du …?“ */
function erlaubteFelder(schema: unknown, pfad: readonly PropertyKey[]): string[] {
  const entpacken = (s: any): any => {
    for (let i = 0; i < 8 && s?.def; i++) {
      if (s.def.innerType) s = s.def.innerType;
      else if (s.def.getter) s = s.def.getter();
      else break;
    }
    return s;
  };
  let aktuell: any = entpacken(schema);
  for (const teil of pfad) {
    if (!aktuell?.def) return [];
    if (typeof teil === "number") aktuell = entpacken(aktuell.def.element);
    else aktuell = entpacken(aktuell.def.shape?.[teil as string]);
  }
  return aktuell?.def?.shape ? Object.keys(aktuell.def.shape) : [];
}

function zodMeldung(
  issue: any,
  schema: unknown,
  wurzel: unknown,
): { pfad: string; meldung: string } {
  const pfad = pfadText(issue.path);
  const ort = pfad ? `„${pfad}“` : "Das Dokument";
  let meldung: string;
  switch (issue.code) {
    case "invalid_type": {
      const fehlt = /received undefined/.test(issue.message);
      const feld = String(issue.path[issue.path.length - 1] ?? "");
      if (fehlt && typeof issue.path[issue.path.length - 1] === "string")
        return { pfad, meldung: `Das Feld „${feld}“ fehlt${pfad.includes(".") || pfad.includes("[") ? ` (in „${pfadText(issue.path.slice(0, -1))}“)` : ""}.` };
      const ist = (() => {
        let wert: any = wurzel;
        for (const t of issue.path) wert = wert?.[t];
        return wasIst(wert);
      })();
      meldung = `${ort} muss ${typName(String(issue.expected))} sein, ist aber ${ist}.`;
      break;
    }
    case "unrecognized_keys": {
      const erlaubt = erlaubteFelder(schema, issue.path);
      const teile = (issue.keys as string[]).map((key) => {
        const vorschlag = aehnlich(key, erlaubt);
        return `„${key}“${vorschlag ? ` (meintest du „${vorschlag}“?)` : ""}`;
      });
      return {
        pfad: pfadText([...issue.path, issue.keys[0]]),
        meldung: `Unbekanntes Feld ${teile.join(", ")}${pfad ? ` in „${pfad}“` : ""}. ${erlaubt.length ? `Erlaubt sind: ${erlaubt.join(", ")}.` : ""}`.trim(),
      };
    }
    case "too_small":
      meldung =
        issue.origin === "array"
          ? `${ort} braucht mindestens ${issue.minimum} ${Number(issue.minimum) === 1 ? "Eintrag" : "Einträge"}.`
          : issue.origin === "string"
            ? `${ort} ist zu kurz (mindestens ${issue.minimum} Zeichen).`
            : `${ort} muss mindestens ${issue.minimum} sein.`;
      if (issue.origin === "array" && issue.message && !issue.message.startsWith("Too small")) meldung = issue.message;
      break;
    case "too_big":
      meldung =
        issue.origin === "array"
          ? `${ort} darf höchstens ${issue.maximum} ${Number(issue.maximum) === 1 ? "Eintrag" : "Einträge"} haben.`
          : issue.origin === "string"
            ? `${ort} ist zu lang (höchstens ${issue.maximum} Zeichen).`
            : `${ort} darf höchstens ${issue.maximum} sein.`;
      if (issue.origin === "array" && issue.message && !issue.message.startsWith("Too big")) meldung = issue.message;
      break;
    case "invalid_value": {
      const werte = (issue.values as unknown[]).map((v) => (typeof v === "string" ? `„${v}“` : String(v)));
      let ist: any = wurzel;
      for (const t of issue.path) ist = ist?.[t];
      const vorschlag = typeof ist === "string" ? aehnlich(ist, (issue.values as unknown[]).map(String)) : undefined;
      meldung = `${ort} hat den Wert ${typeof ist === "string" ? `„${ist}“` : JSON.stringify(ist)}. Erlaubt ${werte.length === 1 ? "ist" : "sind"}: ${werte.join(", ")}${vorschlag ? ` (meintest du „${vorschlag}“?)` : ""}.`;
      break;
    }
    case "invalid_format":
      meldung = `${ort} hat ein ungültiges Format: ${issue.message.startsWith("Invalid") ? "erlaubt sind kleine Buchstaben, Ziffern und Bindestriche, 2 bis 64 Zeichen" : issue.message}.`;
      break;
    case "invalid_union":
      meldung = `${ort} passt zu keiner der erlaubten Formen. ${
        issue.note ? "" : "Prüfe, ob alle Teile stimmen."
      }`.trim();
      break;
    case "custom":
      meldung = issue.message;
      break;
    default:
      meldung = `${ort}: ${issue.message}`;
  }
  return { pfad, meldung };
}

class Sammler {
  befunde: Befund[] = [];
  constructor(private zeilen?: Map<string, number>) {}
  add(stufe: Stufe, art: Art, pfad: string, meldung: string) {
    const zeile = this.zeilen ? zeileZu(this.zeilen, pfad) : undefined;
    this.befunde.push({ stufe, art, pfad, ...(zeile ? { zeile } : {}), meldung });
  }
  fehler = (art: Art, pfad: string, meldung: string) => this.add("fehler", art, pfad, meldung);
  warnung = (art: Art, pfad: string, meldung: string) => this.add("warnung", art, pfad, meldung);
  hinweis = (art: Art, pfad: string, meldung: string) => this.add("hinweis", art, pfad, meldung);
  get fehlerAnzahl() {
    return this.befunde.filter((b) => b.stufe === "fehler").length;
  }
}

/** Alle Namen von Befehlen, Sensoren und Sprachbausteinen, die in `blocks` stehen dürfen. */
const SPRACHBAUSTEINE = [
  "repeat", "if", "while", "set", "change", "math", "write", "logic", "for", "define", "call", "return",
  "read", "collected", "number", "textPart", "length", "lists", "item", "append", "setItem",
];
const GARTENBEFEHLE = [
  "move", "left", "right", "collect", "build", "interact", "putDown",
  // Sensor-Menüs „vorne ist …?“ / „hier ist …?“ und die Zahlen der Jungtiere
  "senseAhead", "senseHere", "babyNumber", "backCount",
  // einzelne Menüeinträge (siehe sensorMenus.ts): sie wachsen mit dem Kurs
  ...SENSOR_ENTRY_TOKENS,
];
export function erlaubteBloecke(welt: Welt): string[] {
  const universe = getUniverse(welt);
  return [
    ...(welt === "garten" ? GARTENBEFEHLE : []),
    ...SPRACHBAUSTEINE,
    ...(universe ? [...universe.commands, ...universe.queries].map((c) => c.name) : []),
  ];
}

/* ------------------------------ Stufe 1: Format ------------------------------ */

function formatPruefen(eingabe: unknown, s: Sammler): LevelDoc | undefined {
  if (!eingabe || typeof eingabe !== "object" || Array.isArray(eingabe)) {
    s.fehler("format", "", "Ein Level ist ein Objekt { … } mit den Feldern format, id, title, welt und so weiter.");
    return undefined;
  }
  const roh = eingabe as Record<string, unknown>;
  if (roh.format === undefined) s.fehler("format", "format", "Das Feld „format“ fehlt. Es muss 1 sein.");
  else if (roh.format !== 1) s.fehler("format", "format", `Das Level hat format ${JSON.stringify(roh.format)}. Diese Version versteht nur format 1.`);
  if (roh.welt === undefined) {
    s.fehler("format", "welt", `Das Feld „welt“ fehlt. Erlaubt sind: ${WELTEN.join(", ")}.`);
    return undefined;
  }
  if (typeof roh.welt !== "string" || !(WELTEN as readonly string[]).includes(roh.welt)) {
    const vorschlag = typeof roh.welt === "string" ? aehnlich(roh.welt, WELTEN) : undefined;
    s.fehler("format", "welt", `Die Welt ${JSON.stringify(roh.welt)} gibt es nicht. Erlaubt sind: ${WELTEN.join(", ")}${vorschlag ? ` (meintest du „${vorschlag}“?)` : ""}.`);
    return undefined;
  }
  const schema = roh.welt === "garten" ? GartenLevelSchema : WeltLevelSchema;
  const ergebnis = schema.safeParse(roh);
  if (ergebnis.success) return ergebnis.data as LevelDoc;
  for (const issue of ergebnis.error.issues) {
    // `format` wurde schon gemeldet
    if (issue.path[0] === "format") continue;
    const { pfad, meldung } = zodMeldung(issue, schema, roh);
    s.fehler("format", pfad, meldung);
  }
  return undefined;
}

/* ------------------------------ Stufe 2: Aufbau ------------------------------ */

function gartenAufbau(doc: GartenLevel, s: Sammler) {
  doc.runden.forEach((runde, i) => {
    const pfad = `runden[${i}]`;
    const { fall, probleme } = rundeZuFall(runde);
    for (const p of probleme) s.fehler("aufbau", `${pfad}.${p.pfad}`, `Runde ${i + 1}: ${p.meldung}`);
    // Jeder Bau-Eingang braucht eine Öffnungsrichtung (Pflicht seit dem Bau mit Richtung)
    if (runde.baue === undefined)
      for (const p of karteLesen(runde.karte, []).probleme.filter((q) => q.pfad === "baue"))
        s.fehler("aufbau", `${pfad}.baue`, `Runde ${i + 1}: ${p.meldung}`);
    if (probleme.some((p) => p.pfad.startsWith("karte"))) return;
    const hoehe = fall.world.length;
    const breite = fall.world[0]?.length ?? 0;
    const innen = (p: { x: number; z: number }) => p.x >= 0 && p.z >= 0 && p.z < hoehe && p.x < breite;
    const zeichen = (p: { x: number; z: number }) => fall.world[p.z]?.[p.x];
    const bruecken = new Set((fall.bridges ?? []).map((p) => `${p.x},${p.z}`));
    const text = (p: { x: number; z: number }) => `Spalte ${p.x + 1}, Zeile ${p.z + 1}`;
    // Bau-Öffnung: Nach dem Auftauchen geht Nutrotto in Blickrichtung weiter. Das Feld davor muss begehbares Land sein, nicht zu hoch.
    for (const b of fall.burrows ?? []) {
      if (b.direction === undefined || !innen(b.position)) continue;
      const [dx, dz] = [[0, -1], [1, 0], [0, 1], [-1, 0]][b.direction];
      const davor = { x: b.position.x + dx, z: b.position.z + dz };
      const name = `Der Bau ${b.id.toUpperCase()} (${text(b.position)})`;
      const richtung = ["oben", "rechts", "unten", "links"][b.direction];
      const hoeheBau = fall.heights?.[b.position.z]?.[b.position.x] ?? 0;
      const hoeheDavor = fall.heights?.[davor.z]?.[davor.x] ?? 0;
      const c = innen(davor) ? zeichen(davor) : undefined;
      const grund =
        c === undefined ? "dort endet die Karte"
        : c === "~" && !bruecken.has(`${davor.x},${davor.z}`) ? "dort ist Wasser"
        : c === "#" ? "dort steht ein Fels"
        : hoeheDavor > hoeheBau ? `das Feld liegt ${hoeheDavor - hoeheBau} Stufe${hoeheDavor - hoeheBau === 1 ? "" : "n"} höher (eine Wand)`
        : hoeheBau - hoeheDavor > 1 ? "das Feld liegt zu tief (mehr als eine Stufe)"
        : undefined;
      if (grund)
        s.warnung("aufbau", `${pfad}.baue`, `Runde ${i + 1}: ${name} öffnet sich nach ${richtung}, aber ${grund}. Nach dem Auftauchen käme Nutrotto nicht vorwärts. Dreh die Öffnung zu einem begehbaren Feld (N oben, O rechts, S unten, W links). Gewollt ist das nur, wenn Nutrotto sich nach dem Auftauchen erst drehen soll.`);
    }
    const pruefePunkt = (p: { x: number; z: number }, was: string, ort: string, land = true): boolean => {
      if (!innen(p)) {
        s.fehler("aufbau", ort, `Runde ${i + 1}: ${was} (x ${p.x}, z ${p.z}) liegt außerhalb der Karte (${breite} breit, ${hoehe} hoch).`);
        return false;
      }
      if (land && zeichen(p) === "#") s.fehler("aufbau", ort, `Runde ${i + 1}: ${was} (${text(p)}) steht auf einem Felsen (#).`);
      else if (land && zeichen(p) === "~" && !bruecken.has(`${p.x},${p.z}`))
        s.fehler("aufbau", ort, `Runde ${i + 1}: ${was} (${text(p)}) steht im Wasser (~). Land ist „.“.`);
      return true;
    };
    pruefePunkt(fall.start, "Der Start", `${pfad}.karte`);
    if (runde.ziel) pruefePunkt(fall.goal, "Die Fahne", `${pfad}.ziel`);
    else if (karteLesen(runde.karte).goal) pruefePunkt(fall.goal, "Die Fahne", `${pfad}.karte`);
    fall.carrots.forEach((p, k) => pruefePunkt(p, `Karotte ${k + 1}`, runde.karotten ? `${pfad}.karotten[${k}]` : `${pfad}.karte`));
    (fall.bridges ?? []).forEach((p, k) => {
      if (innen(p) && zeichen(p) !== "~")
        s.warnung("aufbau", runde.bruecken ? `${pfad}.bruecken[${k}]` : `${pfad}.karte`, `Runde ${i + 1}: Auf ${text(p)} soll eine Brücke gebaut werden, dort ist aber kein Wasser.`);
    });
    // Dinge am Feldrand (Rübe, Nest, Jungtiere, Stationen, Schalter, Fahne) brauchen ein Nachbarfeld aus Wasser, auf dem Gras für sie
    // liegt (siehe components/gardenAssets/sideLand.ts): nie ein Wegfeld, eine Schilfstelle oder ein Feld neben einer höheren Ebene.
    {
      const randDinge: { was: string; p: { x: number; z: number } }[] = [
        ...(fall.turnips ?? []).map((t) => ({ was: `Riegelrübe ${t.id.toUpperCase()}`, p: t.position })),
        ...(fall.babies ?? []).map((b) => ({ was: `Jungtier ${b.number}`, p: b.position })),
        ...(fall.nest ? [{ was: "Das Nest", p: fall.nest }] : []),
        ...(fall.stations ?? []).map((st) => ({ was: `Station „${st.id}“`, p: st.position })),
        ...(fall.switches ?? []).map((sw) => ({ was: `Schalter „${sw.id}“`, p: sw.position })),
      ];
      for (const { was, p } of randDinge) {
        if (!innen(p)) continue;
        const frei = [[0, -1], [-1, 0], [1, 0], [0, 1]].some(([dx, dz]) => {
          const q = { x: p.x + dx, z: p.z + dz };
          return (!innen(q) || zeichen(q) === "~") && !bruecken.has(`${q.x},${q.z}`) && (fall.heights?.[q.z]?.[q.x] ?? 0) <= (fall.heights?.[p.z]?.[p.x] ?? 0);
        });
        if (!frei) s.warnung("aufbau", `${pfad}.karte`, `Runde ${i + 1}: ${was} (${text(p)}) hat kein Nachbarfeld aus Wasser, auf dem Gras für das Ding liegen kann. Lege es an eine Wasserkante, nicht neben eine höhere Ebene oder Schilfstelle.`);
      }
    }
    const ids = new Set<string>();
    (runde.schalter ?? []).forEach((sw, k) => {
      if (ids.has(sw.id)) s.fehler("aufbau", `${pfad}.schalter[${k}].id`, `Runde ${i + 1}: Die Id „${sw.id}“ gibt es zweimal.`);
      ids.add(sw.id);
      pruefePunkt(sw.position, `Schalter „${sw.id}“`, `${pfad}.schalter[${k}].position`);
      sw.tore.forEach((t, j) => pruefePunkt(t, `Tor ${j + 1} von „${sw.id}“`, `${pfad}.schalter[${k}].tore[${j}]`, false));
      if (!sw.tore.length) s.warnung("aufbau", `${pfad}.schalter[${k}].tore`, `Runde ${i + 1}: Der Schalter „${sw.id}“ öffnet kein Tor.`);
    });
    (runde.stationen ?? []).forEach((st, k) => {
      if (ids.has(st.id)) s.fehler("aufbau", `${pfad}.stationen[${k}].id`, `Runde ${i + 1}: Die Id „${st.id}“ gibt es zweimal.`);
      ids.add(st.id);
      pruefePunkt(st.position, `Station „${st.id}“`, `${pfad}.stationen[${k}].position`);
    });
    // Höhen (docs/HOEHEN_KONZEPT.md): Rampen und Schilfstellen müssen zu den Stufen passen.
    const hoehenTask = { world: fall.world, heights: fall.heights };
    const hoch = hasHeights(hoehenTask);
    const nachbarn = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    if (hoch) {
      for (const t of fall.turnips ?? []) {
        if (!innen(t.gate)) continue;
        const unten = heightAt(hoehenTask, t.gate);
        const hoeher = nachbarn
          .map(([dx, dz]) => ({ x: t.gate.x + dx, z: t.gate.z + dz }))
          .filter((q) => innen(q) && [".", "i"].includes(zeichen(q) ?? ""))
          .map((q) => ({ q, diff: heightAt(hoehenTask, q) - unten }));
        const zuHoch = hoeher.find(({ diff }) => diff >= 2);
        if (zuHoch)
          s.fehler("aufbau", `${pfad}.hoehen`, `Runde ${i + 1}: Das Steintor ${t.id.toUpperCase()} (${text(t.gate)}) steht ${zuHoch.diff} Stufen unter dem Nachbarfeld (${text(zuHoch.q)}). Als Rampe reicht es nur eine Stufe hoch: Die Wand darf genau eine Stufe höher liegen.`);
        if (hoeher.filter(({ diff }) => diff === 1).length > 1)
          s.warnung("aufbau", `${pfad}.hoehen`, `Runde ${i + 1}: Das Steintor ${t.id.toUpperCase()} (${text(t.gate)}) hat mehrere Nachbarfelder, die eine Stufe höher liegen. Die Rampe lehnt sich nur an eines davon (zuerst oben, rechts, unten, links).`);
        // Die Rampe betritt man nur von vorne: Der Fuß (gegenüber der Wand) muss begehbar und genauso hoch wie das Torfeld sein.
        const richtung = rampDirection(hoehenTask, t.gate);
        if (richtung !== undefined) {
          const fuss = rampFoot(t.gate, richtung);
          const fussOk = innen(fuss) && [".", "i"].includes(zeichen(fuss) ?? "") && heightAt(hoehenTask, fuss) === unten;
          if (!fussOk)
            s.fehler("aufbau", `${pfad}.hoehen`, `Runde ${i + 1}: Die Rampe des Steintors ${t.id.toUpperCase()} (${text(t.gate)}) hat keinen Fuß: Das Feld gegenüber der Wand (${text(fuss)}) muss Land auf derselben Höhe wie das Tor sein. Auf die schräge Rampe kommt Nutrotto nur von vorne (vom Fuß her) oder von oben, nie von der Seite.`);
        }
      }
      (fall.bridges ?? []).forEach((p, k) => {
        if (!innen(p) || zeichen(p) !== "~") return;
        const ufer = nachbarn
          .map(([dx, dz]) => ({ x: p.x + dx, z: p.z + dz }))
          .filter((q) => innen(q) && [".", "i"].includes(zeichen(q) ?? ""));
        if (ufer.length && !ufer.some((q) => heightAt(hoehenTask, q) === heightAt(hoehenTask, p)))
          s.fehler("aufbau", runde.bruecken ? `${pfad}.bruecken[${k}]` : `${pfad}.hoehen`, `Runde ${i + 1}: Die Schilfstelle (${text(p)}) liegt auf Höhe ${heightAt(hoehenTask, p)}, kein Ufer daneben auf derselben Höhe. „bauen()“ geht nur von einem Feld auf gleicher Höhe.`);
      });
    }
    // Erreichbarkeit: Land, Brückenfelder und Tore; Schalter und Stationen liegen auf Land.
    if (!innen(fall.start)) return;
    const tore = new Set([
      ...(fall.switches ?? []).flatMap((sw) => sw.gates.map((t) => `${t.x},${t.z}`)),
      // Steintore kippen um, sobald ihre Rübe gefressen ist: auch sie zählen als Weg.
      ...(fall.turnips ?? []).map((t) => `${t.gate.x},${t.gate.z}`),
    ]);
    // Rampen der Steintore: Torfeld und oberer Nachbar sind in beide Richtungen verbunden.
    const rampen = (fall.turnips ?? [])
      .map((t) => ({ tor: t.gate, richtung: hoch ? rampDirection(hoehenTask, t.gate) : undefined }))
      .filter((r): r is { tor: { x: number; z: number }; richtung: Direction } => r.richtung !== undefined);
    // `mitHoehen`: Einbahnwege beachten (hinunter nur eine Stufe, hinauf nur über Rampe oder Bau).
    const erreichbares = (mitHoehen: boolean): Set<string> => {
      const gesehen = new Set<string>([`${fall.start.x},${fall.start.z}`]);
      const schlange: { x: number; z: number }[] = [fall.start];
      while (schlange.length) {
        const p = schlange.shift()!;
        for (const [dx, dz] of nachbarn) {
          const q = { x: p.x + dx, z: p.z + dz };
          const key = `${q.x},${q.z}`;
          if (!innen(q) || gesehen.has(key)) continue;
          const c = zeichen(q);
          if (c === "." || c === "i" || tore.has(key) || (c === "~" && bruecken.has(key))) {
            if (mitHoehen) {
              const schritt = heightStep(hoehenTask, p, q);
              const rampenSchritt = rampen.map((r) => rampStep(p, q, r.tor, r.richtung)).find((x) => x !== undefined);
              // Das Rampenfeld betritt und verlässt man nur vom Fuß her oder von oben, nie von der Seite.
              if (rampenSchritt === "side") continue;
              if (schritt !== "flat" && schritt !== "hop" && rampenSchritt !== "ramp") continue;
            }
            gesehen.add(key);
            schlange.push(q);
            // Ein Bau führt zum Partnerloch.
            for (const b of fall.burrows ?? [])
              if (b.position.x === q.x && b.position.z === q.z)
                for (const partner of (fall.burrows ?? []).filter((c) => c.id === b.id && c !== b)) {
                  const pk = `${partner.position.x},${partner.position.z}`;
                  if (!gesehen.has(pk)) {
                    gesehen.add(pk);
                    schlange.push(partner.position);
                  }
                }
          }
        }
      }
      return gesehen;
    };
    const gesehen = erreichbares(false);
    const erreichbar = (p: { x: number; z: number }) => gesehen.has(`${p.x},${p.z}`);
    const erwartet = runde.erwartet?.position;
    const ziel = erwartet === undefined ? fall.goal : typeof erwartet === "object" ? erwartet : undefined;
    if (ziel && innen(ziel) && !erreichbar(ziel))
      s.fehler("aufbau", `${pfad}.karte`, `Runde ${i + 1}: Die Fahne (${text(ziel)}) ist vom Start aus nicht zu erreichen. Es fehlt ein Weg aus Land (.) oder ein Brückenfeld (=).`);
    fall.carrots.forEach((p, k) => {
      if (innen(p) && !erreichbar(p))
        s.fehler("aufbau", `${pfad}.karte`, `Runde ${i + 1}: Die Karotte ${k + 1} (${text(p)}) ist vom Start aus nicht zu erreichen.`);
    });
    // Nutria-Dinge: Nest, Jungtiere, Rüben und Baue müssen vom Start aus zu erreichen sein; die Baue verbinden Inseln.
    const ueberBau = (_p: { x: number; z: number }) => false;
    for (const b of fall.babies ?? [])
      if (innen(b.position) && !erreichbar(b.position) && !ueberBau(b.position))
        s.fehler("aufbau", `${pfad}.karte`, `Runde ${i + 1}: Das Jungtier ${b.number} (${text(b.position)}) ist vom Start aus nicht zu erreichen.`);
    for (const t of fall.turnips ?? [])
      if (innen(t.position) && !erreichbar(t.position) && !ueberBau(t.position))
        s.fehler("aufbau", `${pfad}.karte`, `Runde ${i + 1}: Die Riegelrübe ${t.id} (${text(t.position)}) ist vom Start aus nicht zu erreichen.`);
    if (fall.nest && innen(fall.nest) && !erreichbar(fall.nest) && !ueberBau(fall.nest))
      s.fehler("aufbau", `${pfad}.karte`, `Runde ${i + 1}: Das Nest (${text(fall.nest)}) ist vom Start aus nicht zu erreichen.`);
    if (hoch) {
      // Einbahnwege: Felder, die nur wegen der Höhen unerreichbar sind, sind meist ein Versehen.
      const mitHoehen = erreichbares(true);
      const ohneWeg = (p: { x: number; z: number }) => innen(p) && erreichbar(p) && !mitHoehen.has(`${p.x},${p.z}`);
      const warne = (p: { x: number; z: number }, was: string) =>
        s.warnung("aufbau", `${pfad}.hoehen`, `Runde ${i + 1}: ${was} (${text(p)}) ist wegen der Höhen vom Start aus nicht zu erreichen. Nach oben geht es nur durch einen Bau oder über eine Rampe, hinunter nur eine Stufe.`);
      if (ziel && ohneWeg(ziel)) warne(ziel, "Die Fahne");
      fall.carrots.forEach((p, k) => ohneWeg(p) && warne(p, `Die Karotte ${k + 1}`));
      for (const b of fall.babies ?? []) if (ohneWeg(b.position)) warne(b.position, `Das Jungtier ${b.number}`);
      for (const t of fall.turnips ?? []) if (ohneWeg(t.position)) warne(t.position, `Die Riegelrübe ${t.id}`);
      if (fall.nest && ohneWeg(fall.nest)) warne(fall.nest, "Das Nest");
    }
    if ((fall.babies ?? []).length && !fall.nest)
      s.warnung("aufbau", `${pfad}.karte`, `Runde ${i + 1}: Es gibt Jungtiere, aber kein Nest (N). Ohne Nest kann Nutrotto sie nirgends ablegen.`);
    if (runde.erwartet?.babiesInNest !== undefined && !fall.nest)
      s.fehler("aufbau", `${pfad}.erwartet`, `Runde ${i + 1}: „babiesInNest“ verlangt ein Nest (N) in der Karte.`);
    if (runde.erwartet?.nestOrder && (fall.babies ?? []).length < 2)
      s.warnung("aufbau", `${pfad}.erwartet`, `Runde ${i + 1}: „nestOrder“ braucht mindestens zwei Jungtiere, sonst gibt es keine Reihenfolge.`);
  });
}

function weltAufbau(doc: WeltLevel, s: Sammler) {
  const felder = SETUP_FELDER[doc.welt] ?? {};
  const namen = Object.keys(felder);
  const universe = getUniverse(doc.welt);
  doc.runden.forEach((runde, i) => {
    const pfad = `runden[${i}].setup`;
    // Das Setup nach dem Zufall prüfen wäre irreführend; geprüft wird, was die Lehrkraft geschrieben hat.
    for (const key of Object.keys(runde.setup)) {
      if (!felder[key]) {
        const vorschlag = aehnlich(key, namen);
        const archivDb = doc.welt === "archiv" && /^(datenbank|tabellen|tables|database|db)$/i.test(key);
        if (archivDb) {
          const form = DatenbankSchema.safeParse(runde.setup[key]);
          if (!form.success)
            for (const issue of form.error.issues) {
              const { pfad: innen, meldung } = zodMeldung(issue, DatenbankSchema, runde.setup[key]);
              s.fehler("aufbau", `${pfad}.${key}${innen ? `.${innen}` : ""}`, `Runde ${i + 1}: Eigene Datenbank: ${meldung}`);
            }
          else {
            const spalten = form.data.tables.flatMap((t, n) => t.rows.map((r, k) => ({ t, n, k, r })).filter(({ t, r }) => r.length !== t.columns.length));
            for (const { t, n, k, r } of spalten)
              s.fehler("aufbau", `${pfad}.${key}.tables[${n}].rows[${k}]`, `Runde ${i + 1}: Tabelle „${t.name}“, Zeile ${k + 1} hat ${r.length} Werte, die Tabelle hat ${t.columns.length} Spalten.`);
          }
        }
        s.fehler(
          "aufbau",
          `${pfad}.${key}`,
          archivDb
            ? `Runde ${i + 1}: Eigene Tabellen im Archiv sind noch nicht spielbar („${key}“). Das Archiv arbeitet vorerst mit der Naturstation-Datenbank (Feld „seed“, „intro“).`
            : `Runde ${i + 1}: Unbekanntes Feld „${key}“ im setup der Welt „${doc.welt}“${vorschlag ? ` (meintest du „${vorschlag}“?)` : ""}. Bekannt sind: ${namen.join(", ")}.`,
        );
        continue;
      }
      const feld = felder[key];
      const wert = runde.setup[key];
      const form = Array.isArray(wert) ? "array" : wert === null ? "null" : typeof wert;
      if (feld.form && form !== feld.form && !(feld.form === "boolean" && form === "boolean"))
        s.fehler("aufbau", `${pfad}.${key}`, `Runde ${i + 1}: „${key}“ muss ${typName(feld.form)} sein, ist aber ${wasIst(wert)}. (Typ: ${feld.typ})`);
      else if (feld.werte && typeof wert === "string" && !feld.werte.includes(wert)) {
        const vorschlag = aehnlich(wert, feld.werte);
        s.fehler("aufbau", `${pfad}.${key}`, `Runde ${i + 1}: „${key}“ hat den Wert „${wert}“. Erlaubt sind: ${feld.werte.join(", ")}${vorschlag ? ` (meintest du „${vorschlag}“?)` : ""}.`);
      }
    }
    // Pflichtfelder gelten nur, wenn kein Zufall das Feld erzeugt.
    const zufall = runde.zufall === undefined ? doc.zufall : runde.zufall;
    const def = zufall ? getGenerator(zufall.generator) : undefined;
    for (const [key, feld] of Object.entries(felder))
      if (feld.pflicht && runde.setup[key] === undefined && !(zufall && def?.typ === "setup"))
        s.fehler("aufbau", pfad, `Runde ${i + 1}: Das Feld „${key}“ fehlt im setup. (${feld.doku || feld.typ})`);
  });
  // Weltaufbau testweise (fängt Setups ab, die die Welt nicht versteht).
  if (universe && s.fehlerAnzahl === 0)
    doc.runden.forEach((runde, i) => {
      try {
        const setup = weltSetup(doc, runde);
        universe.create(structuredClone(setup));
      } catch (error) {
        s.fehler("aufbau", `runden[${i}].setup`, `Runde ${i + 1}: Die Welt lässt sich damit nicht aufbauen: ${(error as Error).message}`);
      }
    });
}

function zufallPruefen(doc: LevelDoc, s: Sammler) {
  const pruefe = (zufall: { generator: string; parameter?: Record<string, unknown> }, pfad: string) => {
    if (zufall.generator === RUNDEN_AUSWAHL) {
      if (zufall.parameter && Object.keys(zufall.parameter).length)
        s.warnung("aufbau", `${pfad}.parameter`, "„runden.auswahl“ hat keine Einstellungen; sie werden ignoriert.");
      return;
    }
    const def = getGenerator(zufall.generator);
    if (!def) {
      const alle = generatorenFuer(doc.welt).map((g) => g.name);
      const vorschlag = aehnlich(zufall.generator, [...alle, RUNDEN_AUSWAHL]);
      s.fehler(
        "aufbau",
        `${pfad}.generator`,
        `Den Zufallsgenerator „${zufall.generator}“ gibt es nicht${vorschlag ? ` (meintest du „${vorschlag}“?)` : ""}. Für die Welt „${doc.welt}“ gibt es: ${[...alle, RUNDEN_AUSWAHL].join(", ")}.`,
      );
      return;
    }
    if (def.welt !== doc.welt) {
      s.fehler("aufbau", `${pfad}.generator`, `Der Generator „${def.name}“ gehört zur Welt „${def.welt}“, das Level spielt in „${doc.welt}“.`);
      return;
    }
    const { probleme } = parameterPruefen(def as GeneratorDef, zufall.parameter);
    for (const p of probleme) s.fehler("aufbau", p.key ? `${pfad}.parameter.${p.key}` : pfad, p.meldung);
  };
  if (doc.zufall) pruefe(doc.zufall, "zufall");
  if (doc.welt !== "garten")
    doc.runden.forEach((runde, i) => {
      if (runde.zufall) pruefe(runde.zufall, `runden[${i}].zufall`);
    });
  else if (doc.zufall && doc.zufall.generator !== RUNDEN_AUSWAHL && getGenerator(doc.zufall.generator)?.typ !== "karte")
    s.fehler("aufbau", "zufall.generator", `Im Garten passen nur Karten-Generatoren (${generatorenFuer("garten").map((g) => g.name).join(", ")}).`);
}

/** Im Dunkeln (`nurSicht`): mehrere Runden, alle bewertet, und ein Plan, der auf die Welt reagiert. */
function sichtPruefen(doc: LevelDoc, s: Sammler, task?: Task) {
  if (doc.welt !== "garten" || !doc.nurSicht) return;
  if (task) {
    if (!JSON.stringify(task.solution).includes('"condition"'))
      s.warnung(
        "aufbau",
        "solution",
        "Die Musterlösung fragt keinen Sensor ab. Bei „nurSicht“ soll der Plan auf das reagieren, was Nutrotto sieht („wenn“ oder „solange“ mit einem Sensor).",
      );
    return;
  }
  if (doc.runden.length < 2)
    s.fehler(
      "aufbau",
      "runden",
      "Ein Level mit „nurSicht“ braucht mindestens 2 Runden: Wer nur sieht, was vor Nutrotto liegt, muss auf die Welt reagieren, nicht eine feste Karte auswendig lernen.",
    );
  else {
    if (!doc.requirements?.authoredCases)
      s.fehler(
        "aufbau",
        "requirements.authoredCases",
        "Ein Level mit „nurSicht“ prüft das Programm in allen Runden: Setze in „requirements“ „authoredCases“: true.",
      );
    if (!hatZufall(doc))
      s.fehler(
        "aufbau",
        "zufall",
        "Ein Level mit „nurSicht“ zeigt bei jedem Start eine andere Runde: Setze „zufall“ (z. B. { \"generator\": \"runden.auswahl\" }).",
      );
  }
}

function allgemeinAufbau(doc: LevelDoc, s: Sammler, vergebene: Set<string>) {
  const erlaubt = erlaubteBloecke(doc.welt);
  doc.blocks.forEach((block, i) => {
    if (!erlaubt.includes(block)) {
      const vorschlag = aehnlich(block, erlaubt);
      s.fehler("aufbau", `blocks[${i}]`, `Den Baustein „${block}“ gibt es in der Welt „${doc.welt}“ nicht${vorschlag ? ` (meintest du „${vorschlag}“?)` : ""}. Bekannt sind: ${erlaubt.join(", ")}.`);
    }
  });
  if (new Set(doc.blocks).size !== doc.blocks.length) s.warnung("aufbau", "blocks", "Ein Baustein steht mehrfach in „blocks“.");
  doc.ablenker?.forEach((block, i) => {
    if (!doc.blocks.includes(block)) s.fehler("aufbau", `ablenker[${i}]`, `Der Ablenker „${block}“ muss auch in „blocks“ stehen.`);
  });
  if (doc.sprache === "sql" && doc.welt !== "archiv") s.fehler("aufbau", "sprache", "SQL gibt es nur in der Welt „archiv“.");
  if (doc.sprache === "automat" && doc.welt !== "automat") s.fehler("aufbau", "sprache", "„automat“ gibt es nur in der Welt „automat“.");
  if (doc.welt === "archiv" && doc.sprache !== "sql") s.warnung("aufbau", "sprache", "Im Archiv schreiben die Kinder SQL; setze „sprache“: \"sql\".");
  if (vergebene.has(doc.id))
    s.fehler("aufbau", "id", `Die Id „${doc.id}“ ist schon vergeben (zum Beispiel von einem eingebauten Level). Wähle eine andere Id.`);
  if (doc.requirements?.maxBlocks !== undefined && doc.maxBloecke !== undefined && doc.requirements.maxBlocks !== doc.maxBloecke)
    s.hinweis("aufbau", "requirements.maxBlocks", "„maxBloecke“ und „requirements.maxBlocks“ sind verschieden; beide Grenzen gelten.");
}

function programmeLesen(doc: LevelDoc, s: Sammler): Task | undefined {
  try {
    return levelZuTask(doc);
  } catch (error) {
    const meldung = (error as Error).message;
    // Welcher Teil? Versuche Musterlösung und Starter einzeln, damit der Pfad stimmt.
    const quelle = error instanceof CodeError || error instanceof ProgramValidationError ? "Programm" : "Level";
    const solutionFehler = (() => {
      try {
        const kopie = { ...doc, starter: undefined } as LevelDoc;
        levelZuTask(kopie);
        return false;
      } catch {
        return true;
      }
    })();
    const pfad = quelle === "Programm" ? (solutionFehler ? "solution" : "starter") : "";
    s.fehler(
      "aufbau",
      pfad,
      quelle === "Programm" ? `${pfad === "solution" ? "Musterlösung" : "Starter"}: ${meldung}` : `Das Level lässt sich nicht aufbauen: ${meldung}`,
    );
    return undefined;
  }
}

/* ------------------------------ Stufe 3: Lösbarkeit ------------------------------ */

/** Dieselbe Zufallsquelle wie im Spiel (worldVariants.ts). */
function zufallsquelle(seed: number): () => number {
  let cursor = seed >>> 0;
  return () => {
    cursor = (cursor + 0x6d2b79f5) >>> 0;
    let value = Math.imul(cursor ^ (cursor >>> 15), cursor | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** Löst die Musterlösung des Levels die Karte, die der Generator für diesen Weltschlüssel erzeugt? Sonst die Meldung. */
function zufallsweltFehler(doc: LevelDoc, task: Task, def: GeneratorDef, seed: number): string | undefined {
  if (def.typ !== "karte" || !doc.zufall) return undefined;
  const { werte } = parameterPruefen(def, doc.zufall.parameter);
  const runde = def.runde(werte, makeCtx(seed, zufallsquelle(seed)));
  const basis = structuredClone(taskForCase(task, 0));
  if (applyRound(basis, { ...runde, solution: task.solution }, doc.id)) return undefined;
  const probe = { ...basis, ...runde, switches: runde.switches ?? [], cases: undefined, requirements: undefined, maxBlocks: undefined, solution: task.solution } as Task;
  const lauf = runProgram(probe, task.solution);
  return `Die Musterlösung löst nicht jede Zufallswelt: bei Weltschlüssel ${seed} (Karte ${runde.world.length} Zeilen hoch, ${runde.world[0]?.length ?? 0} breit) bleibt sie stecken. ${lauf.message} Die Lösung muss für jede Länge und Lage gelten (Schleifen und Sensoren statt fester Schrittzahlen).`;
}

function loesbarkeit(doc: LevelDoc, task: Task, s: Sammler, o: Required<Pick<PruefOptionen, "zufallsSeeds" | "zeitbudgetMs">>): number {
  const beginn = Date.now();
  const zufall = hatZufall(doc);
  const seeds = zufall ? Array.from({ length: o.zufallsSeeds }, (_, i) => i + 1) : [1];
  let geprueft = 0;
  let angemeldet = false;
  // Jede geschriebene Runde muss die Musterlösung lösen (nur das Ziel; Auflagen prüft die Bewertung weiter unten).
  const faelle = task.cases ?? [];
  faelle.forEach((fall, i) => {
    try {
      const probe = taskForCase(task, i);
      const lauf = runProgram({ ...probe, cases: undefined, requirements: undefined, maxBlocks: undefined }, probe.solution);
      if (lauf.status !== "success")
        s.fehler(
          "loesbarkeit",
          doc.welt === "garten" ? `runden[${i}].karte` : `runden[${i}].setup`,
          `Die Musterlösung löst Runde ${i + 1}${fall.name ? ` („${fall.name}“)` : ""} nicht. ${lauf.message}`,
        );
    } catch (error) {
      s.fehler("loesbarkeit", `runden[${i}]`, `Runde ${i + 1} lässt sich nicht ausführen: ${(error as Error).message}`);
    }
  });
  if (faelle.length > 1 && !zufall && !doc.requirements?.authoredCases)
    s.hinweis(
      "loesbarkeit",
      "runden",
      `Die Runden 2 bis ${faelle.length} werden nur gespielt und bewertet, wenn das Level „zufall“ hat (z. B. { "generator": "runden.auswahl" }) oder in „requirements“ „authoredCases“: true steht. Sonst gilt nur Runde 1.`,
    );
  if (s.fehlerAnzahl) return geprueft;
  try {
    // Garten mit Generator: Der Generator muss für die Prüfung unter der Level-Id eingetragen sein.
    if (doc.welt === "garten" && zufall && !gardenGenerators[doc.id]) {
      levelRegistrieren(doc);
      angemeldet = true;
    }
    let ersterFehler = true;
    const karten = doc.welt === "garten" && doc.zufall ? getGenerator(doc.zufall.generator) : undefined;
    for (const seed of seeds) {
      if (Date.now() - beginn > o.zeitbudgetMs) {
        s.warnung("loesbarkeit", "", `Die Prüfung der Zufallswelten wurde nach ${Math.round(o.zeitbudgetMs / 1000)} s abgebrochen (${geprueft} von ${seeds.length} Welten geprüft). Das Level oder die Musterlösung ist sehr rechenintensiv.`);
        break;
      }
      try {
        // Im Spiel fällt eine Zufallswelt, die die Musterlösung nicht löst, still auf die Vorlage zurück;
        // hier wird sie als Fehler gemeldet.
        if (karten?.typ === "karte" && !karten.eigeneLoesung) {
          const fehler = zufallsweltFehler(doc, task, karten, seed);
          if (fehler) {
            geprueft++;
            if (ersterFehler) s.fehler("loesbarkeit", "solution", fehler);
            ersterFehler = false;
            if (geprueft >= 3) break;
            continue;
          }
        }
        const runde = gradedRound(task, seed);
        const ergebnis = evaluateProgram(runde, runde.solution);
        geprueft++;
        if (ergebnis.status !== "success") {
          const schlecht = ergebnis.results.filter((r) => r.result.status !== "success");
          const namen = schlecht.slice(0, 3).map((r) => `„${r.name}“`).join(", ");
          const detail = [schlecht[0]?.result.message, ...ergebnis.requirements].filter(Boolean).join(" ");
          const welt = zufall ? ` bei Weltschlüssel ${seed}` : "";
          if (ersterFehler)
            s.fehler(
              "loesbarkeit",
              "solution",
              `Die Musterlösung löst ${schlecht.length === 1 ? "eine Runde" : `${schlecht.length} Runden`} nicht${welt}${namen ? `: ${namen}` : ""}. ${detail}`.trim(),
            );
          ersterFehler = false;
          if (zufall) {
            const rest = seeds.length - geprueft;
            if (rest > 0 && geprueft >= 3) break; // genug Belege
          } else break;
        } else if (seed === seeds[0]) {
          const lauf = ergebnis.results[0]?.result;
          if (lauf && lauf.steps > 0.8 * stepLimitOf(task))
            s.warnung("loesbarkeit", "schrittgrenze", `Die Musterlösung braucht ${lauf.steps} von ${stepLimitOf(task)} erlaubten Schritten. Erhöhe „schrittgrenze“, sonst scheitern Kinder mit langsameren Lösungen.`);
        }
        if (seed === seeds[0] && ergebnis.status === "success") {
          const rampenTore = (task.turnips ?? []).filter((t) => rampDirection(task, t.gate) !== undefined);
          if (rampenTore.length) {
            const lauf = runProgram({ ...taskForCase(task, 0), cases: undefined, requirements: undefined, maxBlocks: undefined }, task.solution);
            const benutzt = rampenTore.some((t) => lauf.visited.some((p) => p.x === t.gate.x && p.z === t.gate.z));
            if (!benutzt)
              s.warnung("loesbarkeit", "solution", "Die Musterlösung nutzt die Rampe nicht, obwohl eine da ist. Entweder führt ein anderer Weg dorthin, oder die Rampe ist überflüssig.");
          }
          const leer = evaluateProgram(runde, []);
          if (leer.status === "success")
            s.fehler("loesbarkeit", "runden", "Ein leeres Programm löst das Level schon. Das Ziel muss erst durch das Programm erreicht werden (anderes Ziel oder andere Startwelt).");
        }
      } catch (error) {
        geprueft++;
        s.fehler("loesbarkeit", "solution", `Die Prüfung ${zufall ? `bei Weltschlüssel ${seed} ` : ""}ist abgebrochen: ${(error as Error).message}`);
        break;
      }
    }
  } finally {
    if (angemeldet) levelAbmelden(doc.id);
  }
  return geprueft;
}

/* ------------------------------ Stufe 4: Inhalt ------------------------------ */

async function inhalt(doc: LevelDoc, task: Task, s: Sammler) {
  // Der Inhalts-Audit (contentAudit.ts) braucht die Blockly-Werkzeugkiste und kommt mit der Oberfläche (P3b);
  // bis dahin prüft diese Stufe nur, dass ein leeres Programm das Level nicht löst.
  void doc;
  void task;
  void s;
}

/* ------------------------------ Eintrittspunkte ------------------------------ */

export async function pruefeLevel(eingabe: unknown, optionen: PruefOptionen = {}): Promise<Pruefbericht> {
  const beginn = Date.now();
  const s = new Sammler(optionen.zeilen);
  const bericht = (doc?: LevelDoc, welten?: number): Pruefbericht => ({
    ok: s.fehlerAnzahl === 0,
    befunde: s.befunde,
    ...(doc ? { doc } : {}),
    ...(welten !== undefined ? { welten } : {}),
    dauerMs: Date.now() - beginn,
  });
  const doc = formatPruefen(eingabe, s);
  if (!doc) return bericht();
  const vergebene = new Set(optionen.vergebeneIds ?? []);
  try {
    if (optionen.eingebauteIds === false) throw new Error("aus");
    const { tasks } = await import("../tasks.ts");
    for (const t of tasks) vergebene.add(t.id);
  } catch {
    /* ohne den Kurs kein Id-Vergleich mit eingebauten Leveln */
  }
  allgemeinAufbau(doc, s, vergebene);
  zufallPruefen(doc, s);
  if (doc.welt === "garten") gartenAufbau(doc, s);
  else weltAufbau(doc, s);
  sichtPruefen(doc, s);
  if (s.fehlerAnzahl) return bericht(doc);
  const task = programmeLesen(doc, s);
  if (!task || s.fehlerAnzahl) return bericht(doc);
  sichtPruefen(doc, s, task);
  const welten = loesbarkeit(doc, task, s, {
    zufallsSeeds: optionen.zufallsSeeds ?? 20,
    zeitbudgetMs: optionen.zeitbudgetMs ?? 20000,
  });
  if (optionen.inhalt !== false && s.fehlerAnzahl === 0) await inhalt(doc, task, s);
  return bericht(doc, welten);
}

/** Prüft den Text einer Level-Datei: JSON-Fehler und alle Befunde mit Zeilenangaben. */
export async function pruefeLevelText(text: string, optionen: PruefOptionen = {}): Promise<Pruefbericht> {
  const beginn = Date.now();
  try {
    const gelesen = jsonLesen(text);
    return await pruefeLevel(gelesen.wert, { ...optionen, zeilen: gelesen.zeilen });
  } catch (error) {
    if (error instanceof JsonSyntaxFehler)
      return {
        ok: false,
        befunde: [
          {
            stufe: "fehler",
            art: "format",
            pfad: "",
            zeile: error.zeile,
            meldung: `Das ist kein gültiges JSON (Zeile ${error.zeile}, Spalte ${error.spalte}): ${error.message}`,
          },
        ],
        dauerMs: Date.now() - beginn,
      };
    throw error;
  }
}

/** Befunde als lesbarer Text, eine Zeile je Befund. */
export function berichtText(bericht: Pruefbericht): string {
  if (!bericht.befunde.length) return "Das Level ist in Ordnung.";
  const marke = { fehler: "FEHLER ", warnung: "Warnung", hinweis: "Hinweis" } as const;
  return bericht.befunde
    .map((b) => `${marke[b.stufe]}  ${b.zeile ? `Zeile ${b.zeile}` : "        "}  ${b.pfad ? `${b.pfad}: ` : ""}${b.meldung}`)
    .join("\n");
}

