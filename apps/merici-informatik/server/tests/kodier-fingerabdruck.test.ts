import test from "node:test";
import assert from "node:assert/strict";
import { blockDefs, getBlockDef, taskFromSeed, taskKey, KODIER_KIND } from "../../src/content/index.ts";
import { KODIER_KEY_OHNE, kodierAufgabeVon } from "../../src/content/kodier/defs.ts";
import type { Aufgabe } from "../../src/content/kodier/aufgaben.ts";

const SEEDS = [1, 2, 3, 7, 11, 42, 99, 123];
const uebungen = blockDefs;

function schluessel(blockId: string, daten: unknown): string {
  const def = getBlockDef(blockId)!;
  return taskKey({ kind: KODIER_KIND, data: daten }, def);
}

/** Tiefe Kopie, in der jedes Text-/Darstellungsfeld (auch verschachtelt) geändert oder, falls es fehlt, ergänzt wird */
function aendereDarstellung(wert: unknown): unknown {
  if (Array.isArray(wert)) return wert.map(aendereDarstellung);
  if (wert && typeof wert === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(wert as Record<string, unknown>)) {
      if (k === "hilfeText" && typeof v === "string" && /^Codebuch:/.test(v)) out[k] = v; // Codebuch ist Inhalt
      else if (k === "setup") out[k] = v;
      else if (KODIER_KEY_OHNE.has(k) || k === "hilfeText") out[k] = typeof v === "string" ? `${v} (anders formuliert)` : Array.isArray(v) ? v.map((x) => `${x} neu`) : typeof v === "boolean" ? !v : typeof v === "number" ? v + 1 : v;
      else out[k] = aendereDarstellung(v);
    }
    return out;
  }
  return wert;
}

test("Fingerabdruck: Text- und Darstellungsfelder ändern den Schlüssel nie (alle Übungen, mehrere Seeds)", () => {
  assert.ok(uebungen.length > 30);
  for (const def of uebungen) {
    for (const seed of SEEDS) {
      const task = taskFromSeed(def, 1, seed);
      const a = kodierAufgabeVon(task) as Aufgabe;
      const kopie = aendereDarstellung(a) as Record<string, unknown>;
      // Felder, die die Aufgabe nicht hatte, werden zusätzlich ergänzt
      Object.assign(kopie, { auftrag: "Ganz anderer Auftrag.", tipps: ["a", "b", "c"], erklaerung: "x", hinweis: "y", titel: "Anderer Titel", tafel: "hex", tafelOffen: true, ohneBuehne: true });
      assert.equal(schluessel(def.id, kopie), task.key, `${def.id} seed ${seed}: Darstellung darf den Schlüssel nicht ändern`);
    }
  }
});

test("Fingerabdruck: Hinweise je Option, Etiketten und Eingabebeschriftung gehören nicht dazu", () => {
  let optionen = 0, eingaben = 0, farben = 0;
  for (const def of uebungen) {
    for (const seed of SEEDS) {
      const task = taskFromSeed(def, 1, seed);
      const a = structuredClone(kodierAufgabeVon(task)) as any;
      if (a.format === "S") { a.optionen.forEach((o: any) => (o.hinweis = "ganz neu")); optionen++; }
      if (a.format === "T") { a.eingabe.label = "Neu"; a.eingabe.platzhalter = "neu"; eingaben++; }
      if (a.format === "E" && a.zielName !== undefined) { a.zielName = "Neu"; farben++; }
      assert.equal(schluessel(def.id, a), task.key, `${def.id} seed ${seed}`);
    }
  }
  assert.ok(optionen > 0 && eingaben > 0 && farben > 0);
});

test("Fingerabdruck: eine Inhaltsänderung ändert den Schlüssel (je Format)", () => {
  const gesehen = new Set<string>();
  for (const def of uebungen) {
    const task = taskFromSeed(def, 1, 5);
    const a = kodierAufgabeVon(task) as any;
    const aender: [string, (x: any) => void][] = [];
    if (a.format === "S") {
      aender.push(["Option", (x) => (x.optionen[0].text += "!")], ["richtig", (x) => (x.richtig = x.optionen.find((o: any) => o.id !== x.richtig).id)]);
    }
    if (a.format === "T") aender.push(["erwartet", (x) => (x.erwartet = [...x.erwartet, "ZZZ"])], ["Eingabeart", (x) => (x.eingabe.art = x.eingabe.art === "text" ? "zahl" : "text")]);
    if (a.format === "E") {
      aender.push(["Ziel", (x) => {
        if (x.ziel !== undefined) x.ziel += 1;
        else if (x.zielRgb) x.zielRgb = [x.zielRgb[0] + 1, x.zielRgb[1], x.zielRgb[2]];
        else if (x.zielBits !== undefined) x.zielBits += "1";
        else if (x.zielText !== undefined) x.zielText += "1";
        else if (x.zielCode !== undefined) x.zielCode += ".";
        else if (x.buchstabe !== undefined) x.buchstabe += "x";
        else x.wort = (x.wort ?? "") + "x";
      }]);
    }
    if (a.format === "F") aender.push(["Fehlerstelle", (x) => (x.fehlerIndex += 1)]);
    if (a.format === "Z") aender.push(["Lösung", (x) => { const k = Object.keys(x.loesung); [x.loesung[k[0]], x.loesung[k[1]]] = [x.loesung[k[1]], x.loesung[k[0]]]; }]);
    if (a.format === "R") aender.push(["Zahl", (x) => { if (x.zahl !== undefined) x.zahl += 1; else if (x.rgb) x.rgb = [x.rgb[0] + 1, x.rgb[1], x.rgb[2]]; else x.stellen += 1; }]);
    if (a.format === "B") aender.push(["Wortliste", (x) => (x.wortliste = [...x.wortliste, "Neuwort"])], ["Lösung", (x) => (x.loesung = [...x.loesung.slice(1), "Neuwort"])]);
    if (a.format === "P") aender.push(["Ziel", (x) => (x.ziel += 1)], ["Lösung", (x) => (x.loesung += "\n# andere Lösung")]);
    for (const [name, fn] of aender) {
      const kopie = structuredClone(a);
      fn(kopie);
      assert.notEqual(schluessel(def.id, kopie), task.key, `${def.id}: ${name} muss den Schlüssel ändern`);
      gesehen.add(a.format);
    }
  }
  assert.deepEqual([...gesehen].sort(), ["B", "E", "F", "P", "R", "S", "T", "Z"]);
});

test("Fingerabdruck: das Codebuch zählt zum Inhalt", () => {
  const def = getBlockDef("ck1-codebuch-zuordnen")!;
  const task = taskFromSeed(def, 1, 3);
  const a = structuredClone(kodierAufgabeVon(task)) as any;
  assert.match(a.hilfeText, /^Codebuch:/);
  a.hilfeText = a.hilfeText.replace("→", "→Q");
  assert.notEqual(schluessel(def.id, a), task.key);
});

test("Fingerabdruck: verschiedene Seeds mit verschiedenem Inhalt haben verschiedene Schlüssel", () => {
  for (const def of uebungen) {
    const nachInhalt = new Map<string, string>();
    const schluesselVonInhalt = new Map<string, string>();
    for (let seed = 1; seed <= 40; seed++) {
      const task = taskFromSeed(def, 1, seed);
      const { auftrag, tipps, erklaerung, hinweis, ...rest } = kodierAufgabeVon(task) as any;
      void auftrag; void tipps; void erklaerung; void hinweis;
      nachInhalt.set(task.key, JSON.stringify(rest));
      schluesselVonInhalt.set(JSON.stringify(rest), task.key);
    }
    // gleicher Schlüssel darf nur bei gleichem Inhalt (ohne Texte) vorkommen
    for (const [k, inhalt] of nachInhalt) assert.equal(schluesselVonInhalt.get(inhalt), k, def.id);
  }
  // gleicher Inhalt, anderer Seed: Der Seed gehört zur Identität, die Schlüssel unterscheiden sich
  const z = kodierAufgabeVon(taskFromSeed(getBlockDef("bi2-schalter-einstellen")!, 1, 1)) as any;
  assert.notEqual(schluessel("bi2-schalter-einstellen", z), schluessel("bi2-schalter-einstellen", { ...z, seed: z.seed + 1 }));
  // Stichprobe: einfache Übung, viele verschiedene Aufgaben
  const def = getBlockDef("bi2-schalter-einstellen")!;
  const keys = new Set(Array.from({ length: 30 }, (_, i) => taskFromSeed(def, 1, i + 1).key));
  assert.ok(keys.size > 5, `nur ${keys.size} verschiedene Schlüssel`);
});
