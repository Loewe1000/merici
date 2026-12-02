// Selbsttest der Einheitentastatur (von selftest.ts aufgerufen; allein: npx tsx src/content/einheitentastatur.selftest.ts):
// Jede Einheit aus allen Größen-Lücken (gap "groesse": Feld unit und units) in allen Übungen und Beispielen
//  - lässt sich mit den Tasten der Tastatur schreiben (jedes Zeichen kommt auf einer Ebene vor, auch über langes Drücken),
//  - wird von si.ts erkannt und
//  - übersteht den Weg Feld → LaTeX → Feld (Größe mit der Einheit zerlegt sich wieder in dieselbe Maßzahl und Einheit).
// Die Belegung selbst: jede Taste hat gesprochenen Namen, Ebenen sind vollständig, Tasten-ids je Ebene eindeutig.
import { BELEGUNG, GRIECHISCH, fehlendeZeichen, type Ebene } from "@schule/luecken/src/ui/content/einheitenBelegung";
import { groesseFromLatex, groesseToLatex } from "@schule/luecken/src/ui/content/einheitenFeld";
import { parseUnit, relDiff, sameDim } from "@schule/luecken/src/content/si";
import { blockDefs } from "./blocks/index";
import { generateTask } from "./blocks/registry";
import { createRng } from "./rng";
import { PHYSIK_SAMPLE_SPECS } from "../ui/physikSamples";

type Fail = (where: string, message: string) => void;

/** alle Einheiten (unit, units) aller Größen-Lücken im Baum, mit Fundort */
function groessen(node: unknown, out: Map<string, string>, where: string): void {
  if (Array.isArray(node)) { node.forEach((item) => groessen(item, out, where)); return; }
  if (!node || typeof node !== "object") return;
  const obj = node as Record<string, unknown>;
  if (obj.gap === "groesse" && typeof obj.unit === "string") {
    for (const u of [obj.unit, ...(Array.isArray(obj.units) ? obj.units : [])]) if (typeof u === "string" && u.trim() && !out.has(u)) out.set(u, where);
  }
  for (const value of Object.values(obj)) groessen(value, out, where);
}

export function runEinheitentastaturSelftest(fail: Fail, seeds = 4) {
  // Belegung
  const ebenen = Object.keys(BELEGUNG) as Ebene[];
  for (const ebene of ebenen) {
    const ids = new Set<string>();
    for (const reihe of BELEGUNG[ebene]) {
      let breite = 0;
      for (const taste of reihe) {
        breite += taste.breit ?? 1;
        if (!taste.name.trim()) fail(`Einheitentastatur ${ebene}`, `Taste „${taste.label}“ ohne gesprochenen Namen`);
        if (ids.has(taste.id)) fail(`Einheitentastatur ${ebene}`, `Taste-id „${taste.id}“ doppelt`);
        ids.add(taste.id);
        for (const alt of taste.lang ?? []) if (!alt.name.trim()) fail(`Einheitentastatur ${ebene}`, `Alternative „${alt.label}“ von „${taste.label}“ ohne Namen`);
      }
      if (breite > 16.5) fail(`Einheitentastatur ${ebene}`, `Reihe zu breit für die Handybreite (${breite} Tasteneinheiten)`);
    }
    // die Tasten, die in jeder Ebene gleich liegen müssen (Prüfen, Tastatur weg, Löschen, Umschalt)
    for (const id of ["pruefen", "weg", "loeschen", "umschalt"]) if (!ids.has(id)) fail(`Einheitentastatur ${ebene}`, `Taste „${id}“ fehlt`);
  }
  // alle Buchstaben a bis z klein und groß, alle griechischen Kleinbuchstaben, µ und Ω
  for (const c of "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789,-.°%·/()^ ") {
    if (c === ".") continue;
    const missing = fehlendeZeichen(c);
    if (missing.length) fail("Einheitentastatur: Zeichen", `„${c}“ lässt sich nicht schreiben`);
  }
  for (const [klein] of GRIECHISCH) if (fehlendeZeichen(klein).length) fail("Einheitentastatur: Griechisch", `„${klein}“ fehlt`);
  for (const c of ["µ", "μ", "Ω", "Ω"]) if (fehlendeZeichen(c).length) fail("Einheitentastatur: Zeichen", `U+${c.codePointAt(0)!.toString(16)} fehlt`);

  // Einheiten der Aufgaben
  const units = new Map<string, string>();
  for (const def of blockDefs) {
    for (const level of def.levels) for (let seed = 1; seed <= seeds; seed++) {
      const where = `${def.id} L${level}`;
      try { const task = generateTask(def, level, createRng(seed * 104729 + level)); groessen([task.intro, task.steps], units, where); } catch { /* Fehler meldet selftest.ts */ }
    }
  }
  for (const spec of PHYSIK_SAMPLE_SPECS) groessen([spec.intro, spec.steps], units, `Beispiel „${spec.name}“`);
  for (const [u, where] of units) {
    const at = `Einheitentastatur: „${u}“ (${where})`;
    const wanted = parseUnit(u);
    if (!wanted) { fail(at, "si.ts erkennt die Einheit nicht"); continue; }
    const missing = fehlendeZeichen(u);
    if (missing.length) fail(at, `nicht schreibbar: ${missing.map((c) => `„${c}“`).join(" ")}`);
    const back = groesseFromLatex(groesseToLatex("2,5", u));
    const got = parseUnit(back.unit);
    if (back.value !== "2,5" || !got || !sameDim(got.d, wanted.d) || relDiff(got.f, wanted.f) > 1e-9) fail(at, `Feld → LaTeX → Feld ergibt „${back.value}“ „${back.unit}“`);
  }
  if (units.size === 0) fail("Einheitentastatur", "keine Größen-Lücken gefunden (Selbsttest läuft ins Leere)");
}

// Aufruf allein: npx tsx src/content/einheitentastatur.selftest.ts
if (process.argv[1]?.endsWith("einheitentastatur.selftest.ts")) {
  let fails = 0;
  runEinheitentastaturSelftest((where, message) => { fails++; console.log(`FEHLER ${where}: ${message}`); });
  console.log(fails ? `${fails} Fehler` : "Einheitentastatur: alles in Ordnung");
  process.exit(fails ? 1 : 0);
}
