import test from "node:test";
import assert from "node:assert/strict";
import { FIGUR_DATEN, figurText, figurName, setFigur, getFigur } from "../../src/course/figur.ts";
import { TASKS, archivedTasks, hiddenTasks } from "../../src/course/tasks.ts";
import { evaluateProgram, runProgram, type Program, type Task } from "../../src/course/engine.ts";

/* ---------------------------------------------------------------- Einheitsfälle */

test("figurText: Name, Genitiv und Bindestrich", () => {
  assert.equal(figurText("Nutrotto geht los.", "nutrina"), "Nutrina geht los.");
  assert.equal(figurText("Nutrottos Garten", "nutrina"), "Nutrinas Garten");
  assert.equal(figurText("Die Nutrotto-Lernsprache", "nutrina"), "Die Nutrina-Lernsprache");
  assert.equal(figurText("Nutrottoanimation", "nutrina"), "Nutrottoanimation", "kein Teil eines längeren Wortes");
  assert.equal(figurName("nutrina"), "Nutrina");
});

test("figurText: Pronomen und Großschreibung", () => {
  const text = "Wohin schaut {er}? {Er} dreht {ihn} nicht; vor {ihm} liegt {sein}e Karotte.";
  assert.equal(figurText(text, "nutrotto"), "Wohin schaut er? Er dreht ihn nicht; vor ihm liegt seine Karotte.");
  assert.equal(figurText(text, "nutrina"), "Wohin schaut sie? Sie dreht sie nicht; vor ihr liegt ihre Karotte.");
});

test("figurText: Possessiv mit Endung", () => {
  const text = "Auf {sein}em Rücken, an {sein}er Seite, in {sein}en Feldern, {Sein}e Spur, auf {sein} Feld";
  assert.equal(figurText(text, "nutrotto"), "Auf seinem Rücken, an seiner Seite, in seinen Feldern, Seine Spur, auf sein Feld");
  assert.equal(figurText(text, "nutrina"), "Auf ihrem Rücken, an ihrer Seite, in ihren Feldern, Ihre Spur, auf ihr Feld");
});

test("figurText: für Nutrotto bleibt der Name, ohne Platzhalter bleibt Text unverändert", () => {
  assert.equal(figurText("Nutrottos Plan: er geht.", "nutrotto"), "Nutrottos Plan: er geht.");
  assert.equal(figurText("Der Plan ist gut, er gilt für sein Feld.", "nutrina"), "Der Plan ist gut, er gilt für sein Feld.");
  assert.equal(figurText("", "nutrina"), "");
  assert.equal(FIGUR_DATEN.nutrina.er, "sie");
});

test("figurText: ohne Angabe gilt die gewählte Figur", () => {
  const before = getFigur();
  try {
    setFigur("nutrina");
    assert.equal(figurText("{Er} und Nutrotto"), "Sie und Nutrina");
  } finally {
    setFigur(before);
  }
});

/* ---------------------------------------------------------------- Prüflauf über alle Texte */

/**
 * Pronomen, die in Texten über die Figur stehen dürfen, weil sie etwas anderes meinen. Jeder Eintrag: Satzausschnitt
 * (Regex über den Text der Aufgabe oder Meldung) und der Grund.
 */
const ERLAUBT: { muster: RegExp; grund: string }[] = [
  { muster: /sein Rumpf enthält die Gruppe|enthält er nur eine Station/, grund: "Wiederholungsblock / Durchlauf" },
  { muster: /er zählt als Fehler/, grund: "er = der letzte Schritt" },
  { muster: /ersetzt ihn|gib ihn aus/, grund: "ihn = der Wert" },
  { muster: /Jeder Sensor prüft nur seine eigene Eigenschaft/, grund: "sein = der Sensor" },
  { muster: /Jedes Beet liest seinen eigenen Auftrag|jedes Beet hat seinen Auftrag|mit seinem Beet|Jedem Beet sein Auftrag|mit seinem Auftrag/, grund: "sein = das Beet" },
  { muster: /Dort ist er entstanden|wo er auffällt/, grund: "er = der Fehler" },
  { muster: /obwohl er die Lieferung schafft|dass er jede Wegform löst|er gilt nur für diese Runde|Plan\b.*\ber zählt als Fehler/, grund: "er = der Plan" },
  { muster: /Er läuft (zusätzlich|nur, wenn)/, grund: "er = der Sonst-Zweig" },
  { muster: /Ein Schalter wechselt bei jeder Bedienung seinen Zustand|sein Schalter aus ist/, grund: "Schalter" },
  { muster: /Er muss den Zustand ändern|Er muss die Bedingung so oft|Er muss mindestens einen Block/, grund: "er = der Rumpf der Schleife" },
  { muster: /er bleibt gespeichert|seinen eigenen Parameterwert|mit ihm rechnen oder ihn ausgeben|gespeichert bleibt er gleich/, grund: "Wert / Aufruf" },
  { muster: /Warum wird er vor dem Rechnen umgewandelt|macht ihn rechenbar/, grund: "er = der Text" },
  { muster: /Der Zähler muss vor seinem|Erhöhe ihn im selben|Der Zähler soll Ereignisse zählen|Jedes Jungtier senkt ihn|Gib ihn in jedem Durchlauf aus/, grund: "Zähler" },
  { muster: /Der Anfangswert zählt mit|Er muss zum Zustand/, grund: "Anfangswert" },
  { muster: /Nutze ihn, bis|Nutze ihn bis zur Fahne|Befehl erntet|Dein Befehl baut/, grund: "ihn = der eigene Befehl" },
  { muster: /Plan B\. Probiere ihn aus|Fasse ihn mit einer Wiederholung|Übersetze ihn in Befehle/, grund: "ihn = der Plan" },
  { muster: /bediene ihn dann|bediene ihn nur dann|Der Schalter soll/, grund: "ihn = der Schalter" },
  { muster: /Ein Name darf nicht|Der Index läuft|Der Wert n|wenn er mindestens 1 und höchstens 5 ist|hänge ihn an/, grund: "Name / Index / Wert / Eintrag" },
  { muster: /Durchlauf im Starter, und was müsste er|Er passiert in jedem Durchlauf/, grund: "Durchlauf / Schritt" },
  { muster: /braucht seine Brücke|braucht seine eigene, neue Brücke/, grund: "sein = das Wasserfeld" },
  { muster: /Ein Fels versperrt|vom Fels weg, an ihm vorbei/, grund: "der Fels" },
  { muster: /den ersten falschen Block|Block (?:im Programm )?ist falsch: Finde ihn|Welcher Befehl soll|Jeder Fehler wird/, grund: "der falsche Block / Befehl / Fehler" },
  { muster: /Plane den Weg zur Fahne zuerst|^Er führt|Der Rückweg|Weil er (?:nur ein einziges Mal|länger als alle Reihen)/, grund: "der Weg" },
  { muster: /rechts oder links vor ihm|wiederholt seine Blöcke|n behält seinen Startwert|für jedes Beet seine Ernte/, grund: "Tor / solange / Parameter / Beet" },
  { muster: /schneide den Teil aus|bevor du ihn ersetzt/, grund: "der Teil des Texts / der Eintrag" },
  { muster: /Pfeil von „schneiden“|Ist der Reis länger|Der Braten muss genau dann raus/, grund: "Pfeil / Reis / Braten" },
];

const POSSESSIV = /(?<![A-Za-zÄÖÜäöüß{])(?:seine[nmrs]?|Seine[nmrs]?)(?![A-Za-zÄÖÜäöüß}])/g;
const PRONOMEN = /(?<![A-Za-zÄÖÜäöüß{])(?:er|Er|ihn|Ihn|ihm|Ihm)(?![A-Za-zÄÖÜäöüß}-])/g;
/** Bloßes „sein“ als Possessiv: großgeschrieben („Sein Feld“) oder vor einem Nomen nach Artikel-losem Satzteil. */
const SEIN_BLANK = /(?<![A-Za-zÄÖÜäöüß{])(?:Sein|sein(?=\s+(?:ganz|eigen|[A-ZÄÖÜ])))(?![A-Za-zÄÖÜäöüß}])/g;

function reste(text: string): string[] {
  return [...text.matchAll(PRONOMEN), ...text.matchAll(POSSESSIV), ...text.matchAll(SEIN_BLANK)].map((m) => m[0]);
}

/** Alle sichtbaren Texte einer Aufgabe. */
function aufgabenTexte(task: Task): string[] {
  const out: string[] = [task.title, task.subtitle, task.description, task.hint, ...(task.tips ?? [])];
  const check = task.check;
  if (check) {
    out.push(check.prompt, check.explanation, check.misconception ?? "");
    for (const option of check.options ?? []) out.push(option.label);
  }
  for (const fall of task.cases ?? []) out.push(fall.name);
  return out.filter((text): text is string => typeof text === "string" && text.length > 0);
}

const benutzt = new Set<(typeof ERLAUBT)[number]>();
const alleAufgaben: Task[] = [...TASKS, ...hiddenTasks, ...archivedTasks];

test("Aufgabentexte: für Nutrina bleibt kein Platzhalter, kein „Nutrotto“ und kein verdächtiges Restpronomen", () => {
  const probleme: string[] = [];
  let figurAufgaben = 0;
  for (const task of alleAufgaben) {
    const texte = aufgabenTexte(task);
    const nennt = texte.some((text) => /Nutrotto|\{(?:er|Er|ihn|Ihn|ihm|Ihm|sein|Sein)\}/.test(text));
    // Gartenaufgaben ganz; Aufgaben anderer Welten nur, wenn sie die Figur nennen (dort sind „er“ und „sein“ meist Sachen).
    if (!nennt && task.universe && task.universe !== "garten") continue;
    figurAufgaben++;
    for (const text of texte) {
      const nina = figurText(text, "nutrina");
      if (/\{(?:er|Er|ihn|Ihn|ihm|Ihm|sein|Sein)\}/.test(nina)) probleme.push(`${task.id}: Platzhalter übrig: ${text}`);
      if (/Nutrotto/.test(nina)) probleme.push(`${task.id}: „Nutrotto“ übrig: ${text}`);
      const rest = reste(nina);
      const erlaubt = ERLAUBT.filter((eintrag) => eintrag.muster.test(text));
      if (rest.length) for (const eintrag of erlaubt) benutzt.add(eintrag);
      if (rest.length && !erlaubt.length)
        probleme.push(`${task.id}: Restpronomen ${rest.join(", ")} in: ${text}`);
      // für Nutrotto bleibt der Text lesbar: keine Klammerreste
      assert.ok(!/\{(?:er|Er|ihn|Ihn|ihm|Ihm|sein|Sein)\}/.test(figurText(text, "nutrotto")), `${task.id}: Platzhalter für Nutrotto`);
    }
  }
  assert.ok(figurAufgaben > 100, `Es wurden Aufgaben mit Figurtexten geprüft (${figurAufgaben})`);
  assert.deepEqual(probleme, []);
});

/* ---------------------------------------------------------------- Engine-Meldungen */

const PROGRAMME: Program[] = [
  [],
  [{ type: "move" }],
  [{ type: "move" }, { type: "move" }, { type: "move" }, { type: "move" }],
  [{ type: "left" }, { type: "move" }],
  [{ type: "collect" }],
  [{ type: "build" }],
  [{ type: "interact" }],
  [{ type: "putDown" }],
  [{ type: "move" }, { type: "collect" }, { type: "right" }, { type: "move" }, { type: "build" }, { type: "putDown" }],
];

function meldungen(task: Task): string[] {
  const out: string[] = [];
  for (const program of PROGRAMME) {
    try {
      const state = runProgram(task, program);
      if (state.message) out.push(state.message);
    } catch {
      /* Programm für diese Aufgabe nicht ausführbar */
    }
    try {
      const bewertung = evaluateProgram(task, program);
      out.push(bewertung.message, ...bewertung.requirements);
    } catch {
      /* ebenso */
    }
  }
  return out.filter(Boolean);
}

test("Engine-Meldungen: für Nutrina aufgelöst, ohne Platzhalter, Nutrotto und Restpronomen", () => {
  const gesehen = new Set<string>();
  const probleme: string[] = [];
  const gartenAufgaben = alleAufgaben.filter((task) => !task.universe || task.universe === "garten");
  for (const task of gartenAufgaben) {
    for (const meldung of meldungen(task)) {
      if (gesehen.has(meldung)) continue;
      gesehen.add(meldung);
      const nina = figurText(meldung, "nutrina");
      if (/\{(?:er|Er|ihn|Ihn|ihm|Ihm|sein|Sein)\}/.test(nina)) probleme.push(`Platzhalter übrig: ${meldung}`);
      if (/Nutrotto(?![A-Za-zÄÖÜäöüß-])/.test(nina)) probleme.push(`„Nutrotto“ übrig: ${meldung}`);
      const nennt = /Nutrotto|\{(?:er|Er|ihn|Ihn|ihm|Ihm|sein|Sein)\}/.test(meldung);
      const rest = nennt ? reste(nina) : [];
      const erlaubt = ERLAUBT.filter((eintrag) => eintrag.muster.test(meldung));
      if (rest.length) for (const eintrag of erlaubt) benutzt.add(eintrag);
      if (rest.length && !erlaubt.length)
        probleme.push(`Restpronomen ${rest.join(", ")} in: ${meldung}`);
    }
  }
  assert.ok(gesehen.size > 20, `Es wurden Meldungen gesammelt (${gesehen.size})`);
  assert.deepEqual(probleme, []);
});

test("Erlaubnisliste: jeder Eintrag wird gebraucht", () => {
  // Läuft nach den Prüfläufen; ein unbenutzter Eintrag ist veraltet und wird gelöscht.
  const unbenutzt = ERLAUBT.filter((eintrag) => !benutzt.has(eintrag)).map((eintrag) => `${eintrag.muster} (${eintrag.grund})`);
  assert.deepEqual(unbenutzt, []);
});
