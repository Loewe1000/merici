// Unterrichtstage und Termin-Vorschläge (src/shared/schedule.ts) – npx tsx --test server/tests/schedule.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { distinctSuggestions, dueSuggestions, guessLessonDays, isLessonDay, normalizeLessonDays, parseLessonDays, shortDue } from "@schule/kern/src/shared/schedule.ts";

const isos = (list: { iso: string }[]) => list.map((item) => item.iso);

test("Termin-Vorschläge mit Unterrichtstagen: nächste, übernächste Stunde, eine Woche nach der nächsten", () => {
  // Mo 28.9.2026, Unterricht Di + Do
  const list = dueSuggestions("2026-09-28", [2, 4]);
  assert.deepEqual(list.map((item) => [item.slot, item.iso, item.hint]), [
    ["next", "2026-09-29", "nächste Stunde"],
    ["second", "2026-10-01", "übernächste Stunde"],
    ["week", "2026-10-06", "in einer Woche"],
  ]);
  assert.deepEqual(list.map((item) => shortDue(item.iso)), ["Di 29.9.", "Do 1.10.", "Di 6.10."]);
  // Reihenfolge der Tage egal
  assert.deepEqual(isos(dueSuggestions("2026-09-28", [4, 2])), isos(list));
});

test("Termin-Vorschläge: heute ist Unterrichtstag → zählt nicht als nächste Stunde (frühestens morgen)", () => {
  // Di 29.9. selbst ist Unterrichtstag
  assert.deepEqual(isos(dueSuggestions("2026-09-29", [2, 4])), ["2026-10-01", "2026-10-06", "2026-10-08"]);
  // nur dienstags: nächste Stunde erst in einer Woche; Di 13.10. liegt in den Herbstferien → Di 27.10.
  assert.deepEqual(isos(dueSuggestions("2026-09-29", [2])), ["2026-10-06", "2026-10-27", "2026-10-27"]);
});

test("Termin-Vorschläge: Wochenende, ein Unterrichtstag (übernächste = in einer Woche), Jahreswechsel", () => {
  const saturday = dueSuggestions("2026-10-03", [1]);
  // Mo 12.10. liegt in den Herbstferien (12.–24.10.) → Mo 26.10.
  assert.deepEqual(isos(saturday), ["2026-10-05", "2026-10-26", "2026-10-26"]);
  assert.deepEqual(distinctSuggestions(saturday).map((item) => item.slot), ["next", "second"], "doppelter Termin nur einmal");
  // Weihnachtsferien bis Sa 9.1.2027 → erster Freitag danach
  assert.deepEqual(isos(dueSuggestions("2026-12-30", [5])), ["2027-01-15", "2027-01-22", "2027-01-22"]);
  // Sonntag, Unterricht Mo + Fr
  assert.deepEqual(isos(dueSuggestions("2026-10-04", [1, 5])), ["2026-10-05", "2026-10-09", "2026-10-26"]);
  // mitten in den Ferien (Mi 21.10.), Unterricht Di + Fr: erste Stunden nach den Ferien
  assert.deepEqual(isos(dueSuggestions("2026-10-21", [2, 5])), ["2026-10-27", "2026-10-30", "2026-11-03"]);
});

test("Termin-Vorschläge ohne Unterrichtstage: Schultage wie bisher", () => {
  assert.deepEqual(dueSuggestions("2026-09-28").map((item) => [item.iso, item.hint]), [
    ["2026-09-29", "nächster Schultag"], ["2026-09-30", "übernächster Schultag"], ["2026-10-05", "in einer Woche"],
  ]);
  // Freitag → Mo, Di; in einer Woche = Fr
  assert.deepEqual(isos(dueSuggestions("2026-10-02")), ["2026-10-05", "2026-10-06", "2026-10-09"]);
  // Samstag → Mo, Di; in einer Woche fällt auf Sa 10.10., dann Herbstferien → Mo 26.10.
  assert.deepEqual(isos(dueSuggestions("2026-10-03")), ["2026-10-05", "2026-10-06", "2026-10-26"]);
  // ungültige Tage (Wochenende) zählen nicht
  assert.deepEqual(isos(dueSuggestions("2026-09-28", [0, 6])), isos(dueSuggestions("2026-09-28")));
});

test("Unterrichtstage prüfen, lesen, erraten; Unterrichtstag?", () => {
  assert.deepEqual(normalizeLessonDays([4, 2, 2]), [2, 4]);
  assert.deepEqual(normalizeLessonDays([]), []);
  for (const bad of [[0], [6], [1.5], ["2"], "2", null, [1, 2, 3, 4, 5, 1]]) assert.equal(normalizeLessonDays(bad), null, JSON.stringify(bad));
  assert.deepEqual(parseLessonDays("[2,4]"), [2, 4]);
  assert.deepEqual(parseLessonDays(null), []);
  assert.deepEqual(parseLessonDays("kaputt"), []);
  assert.deepEqual(parseLessonDays("[7]"), []);
  // Di und Do je zweimal, Mi einmal (Ausreißer), Samstag und ohne Termin zählen nicht
  assert.deepEqual(guessLessonDays(["2026-09-29", "2026-10-01", "2026-10-06", "2026-10-08", "2026-09-30", "2026-10-03", null]), [2, 4]);
  assert.deepEqual(guessLessonDays([]), []);
  assert.equal(isLessonDay("2026-09-29", [2, 4]), true);
  assert.equal(isLessonDay("2026-09-30", [2, 4]), false);
  assert.equal(isLessonDay("2026-09-30", []), true, "ohne Einstellung: jeder Tag");
});
