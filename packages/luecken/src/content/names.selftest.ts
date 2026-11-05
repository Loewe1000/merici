// Selbsttest der Namenssperre (von selftest.ts aufgerufen): Ersetzen ist konsistent, trifft den Genitiv, lässt Fingerabdruck
// und Antwortprüfung unverändert – geprüft an eigenen Beispielen und an echten Aufgaben aller Blöcke (schlimmster Fall:
// jeder Name, der in der Aufgabe vorkommt, ist gesperrt).
import { generateTask } from "@app/src/content/blocks/registry";
import { createRng } from "@app/src/content/rng";
import { blockedFictionalNames, FICTIONAL_NAMES, genitive, guardTask, namesInTask, setNameGuard, similarNames } from "@schule/kern/src/content/names";
import type { BlockDef, Task } from "@app/src/content/types";

type Fail = (where: string, message: string) => void;

const SEEDS = 12;

function unitChecks(fail: Fail) {
  const where = "Namenssperre";
  const task: Task = {
    blockId: "test", level: 1, key: "k1",
    intro: [{ t: "text", parts: ["Tim und Lea teilen. Tims Hälfte ist größer als Leas. Mats’ Anteil fehlt. Timo bleibt, Benzin auch."] }],
    steps: [{
      instruction: "Wer hat recht – Tim oder Lea?",
      content: [
        { t: "choice", options: ["Tim", "Lea", "beide"], answer: [1], mistakes: [{ option: 0, message: "Tim hat vergessen zu kürzen." }] },
        { t: "math", tex: "\\text{Tims Weg: } 3 + 4" } as never,
      ],
      hint: "Rechne Leas Weg nach.", explanation: "Lea hat recht.",
    }],
  };
  const blocked = new Set(["Tim", "Lea", "Mats"]);
  const guarded = guardTask(task, blocked);
  const text = JSON.stringify(guarded);
  if (/\b(Tim|Tims|Lea|Leas|Mats)\b/.test(text)) fail(where, "gesperrter Name noch da: " + text);
  if (!text.includes("Timo") || !text.includes("Benzin")) fail(where, "ähnliche Wörter (Timo, Benzin) dürfen nicht ersetzt werden");
  if (guarded.key !== task.key) fail(where, "Fingerabdruck verändert");
  if (JSON.stringify(task).includes("Tims Hälfte") === false) fail(where, "Original verändert");
  const choice = guarded.steps[0].content[0];
  if (choice.t !== "choice") return;
  const [tim, lea] = choice.options;
  if (tim === lea || blocked.has(tim) || blocked.has(lea)) fail(where, `Ersatz ungültig: ${tim}, ${lea}`);
  // konsistent: überall derselbe Ersatz, Genitiv passend
  const intro = guarded.intro![0];
  const introText = intro.t === "text" ? String(intro.parts[0]) : "";
  if (!introText.startsWith(`${tim} und ${lea} teilen. ${genitive(tim)} Hälfte ist größer als ${genitive(lea)}.`)) fail(where, "nicht konsistent/Genitiv falsch: " + introText);
  if (!guarded.steps[0].instruction.includes(`${tim} oder ${lea}`) || !guarded.steps[0].explanation.startsWith(`${lea} hat recht`)) fail(where, "Anweisung/Lösungsweg nicht konsistent");
  if (choice.mistakes?.[0].message !== `${tim} hat vergessen zu kürzen.`) fail(where, "Rückmeldung nicht konsistent");
  if (!JSON.stringify(guarded.steps[0].content[1]).includes(`${genitive(tim)} Weg`)) fail(where, "Formel nicht ersetzt");
  if (introText.includes("Mats") || !/\p{L}(’|s) Anteil fehlt/u.test(introText)) fail(where, "Mats’ (Genitiv mit Apostroph) nicht ersetzt: " + introText);
  // Ersatz nicht schon in der Aufgabe, nicht ähnlich zu anderen Namen
  if ([tim, lea].some((name) => name === "Timo")) fail(where, "Ersatz kollidiert mit vorhandenem Namen");
  // gleiche Gruppe: Lea (sie) → weiblicher Name
  if (!["f", "u"].includes(groupOf(lea))) fail(where, `Lea durch ${lea} ersetzt (andere Gruppe)`);
  if (!["m", "u"].includes(groupOf(tim))) fail(where, `Tim durch ${tim} ersetzt (andere Gruppe)`);
  // deterministisch und idempotent
  if (JSON.stringify(guardTask(task, blocked)) !== text) fail(where, "nicht deterministisch");
  if (guardTask(guarded, blocked) !== guarded) fail(where, "zweites Anwenden ändert noch etwas");
  // ohne Treffer: dasselbe Objekt
  if (guardTask(task, new Set(["Karim"])) !== task) fail(where, "ohne Treffer sollte das Original zurückkommen");
  // Ähnlichkeit
  const pairs: [string, string, boolean][] = [["Tim", "Timm", true], ["Lena", "Lina", true], ["Ben", "Benn", true], ["Frieda", "Frida", true], ["Carl", "Karl", true], ["Lea", "Leah", true], ["Luca", "Lukas", true], ["Mia", "Mira", false], ["Lea", "Leo", false], ["Emma", "Emil", false], ["Ben", "Bent", false]];
  for (const [a, b, expected] of pairs) if (similarNames(a, b) !== expected) fail(where, `similarNames(${a}, ${b}) sollte ${expected} sein`);
  const set = blockedFictionalNames(["Timm Muster", "Schulze, Lina", "anna-lena.k"]);
  for (const name of ["Tim", "Lina", "Lena", "Anna", "Schulz"]) if (!set.includes(name)) fail(where, `${name} sollte gesperrt sein (${set.join(", ")})`);
  if (set.includes("Mia") || set.includes("Ben")) fail(where, "zu viel gesperrt: " + set.join(", "));
}

const groupOf = (name: string) => FICTIONAL_NAMES.get(name) ?? "";

export function runNamesSelftest(defs: readonly BlockDef[], fail: Fail, checkTask: (where: string, task: Task) => void) {
  unitChecks(fail);
  // echte Aufgaben: alle vorkommenden Namen gesperrt → Musterlösung weiter richtig, Fingerabdruck gleich, keine gesperrten Namen
  setNameGuard(null);
  for (const def of defs) for (const level of def.levels) for (let seed = 1; seed <= SEEDS; seed++) {
    const where = `${def.id} L${level} seed ${seed} (Namenssperre)`;
    let task: Task;
    try { task = generateTask(def, level, createRng(seed * 7919 + level)); } catch { continue; }
    const present = namesInTask(task);
    if (present.size === 0) continue;
    const guarded = guardTask(task, present);
    if (guarded.key !== task.key) fail(where, "Fingerabdruck verändert");
    const left = [...namesInTask(guarded)].filter((name) => present.has(name));
    if (left.length) fail(where, "gesperrte Namen noch da: " + left.join(", "));
    if (namesInTask(guarded).size !== present.size) fail(where, "Anzahl verschiedener Namen hat sich geändert");
    // gleiche Stelle wie der normale Test (Hinweise werden so nicht doppelt gemeldet); nur Fehler zählen
    checkTask(`${def.id} L${level} seed ${seed}`, guarded);
    // über generateTask mit aktiver Sperre: gleicher Fingerabdruck wie ohne
    setNameGuard(present);
    const viaGenerate = generateTask(def, level, createRng(seed * 7919 + level));
    setNameGuard(null);
    if (viaGenerate.key !== task.key) fail(where, "generateTask mit Sperre: anderer Fingerabdruck");
    if (JSON.stringify(viaGenerate) !== JSON.stringify(guarded)) fail(where, "generateTask mit Sperre ersetzt anders als guardTask");
  }
}
