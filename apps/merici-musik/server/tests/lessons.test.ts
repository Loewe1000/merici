// Tests: Unterrichtsstunden und Ferienhinweis der Startseite – npx tsx --test server/tests/lessons.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { freeDayName, holidayNote, lastLessonDay, nextLessonDay, wdDate } from "@schule/kern/src/shared/lessons.ts";

test("Datum mit Wochentag, Jahr nur wenn nicht das aktuelle", () => {
  assert.equal(wdDate("2026-10-16", 2026), "Fr 16.10.");
  assert.equal(wdDate("2027-01-05", 2026), "Di 5.1.2027");
});

test("Ferien-/Feiertagsname eines Tages, sonst null", () => {
  assert.equal(freeDayName("2026-10-23"), "Herbstferien");
  assert.equal(freeDayName("2026-10-24"), "Herbstferien", "letzter Ferientag");
  assert.equal(freeDayName("2026-10-25"), "Herbstferien", "Sonntag direkt nach den Ferien zählt mit");
  assert.equal(freeDayName("2026-11-07"), null, "gewöhnliches Wochenende");
  assert.equal(freeDayName("2026-10-27"), null);
});

test("nächste und letzte Stunde überspringen Ferien", () => {
  // Fr (5) und Di (2); Herbstferien 12.–24.10.2026, heute Mi 21.10.
  assert.equal(nextLessonDay([2, 5], "2026-10-21"), "2026-10-27");
  assert.equal(lastLessonDay([2, 5], "2026-10-21"), "2026-10-09");
  assert.equal(nextLessonDay([3], "2026-11-04"), "2026-11-04", "heute zählt");
  assert.equal(lastLessonDay([3], "2026-11-04"), "2026-10-28", "heute zählt nicht");
  assert.equal(nextLessonDay([], "2026-11-04"), null);
});

test("Ferienhinweis: mitten in den Ferien, davor, sonst keiner", () => {
  assert.equal(holidayNote("2026-10-21"), "Herbstferien bis So 25.10.");
  assert.equal(holidayNote("2026-10-08"), "Ab Sa 10.10. Herbstferien. Fr 9.10. ist letzter Schultag");
  assert.equal(holidayNote("2026-09-15"), null, "normale Woche");
  assert.equal(holidayNote("2026-09-19"), null, "gewöhnliches Wochenende");
  assert.equal(holidayNote("2026-10-31"), null, "Reformationstag am Samstag: nur Wochenende");
  assert.equal(holidayNote("2026-04-30"), "Ab Fr 1.5. frei (Feiertag). Do 30.4. ist letzter Schultag");
  assert.equal(holidayNote("2026-05-01"), "Feiertag bis So 3.5.");
});

test("freeDayName: Wochenende direkt nach den Herbstferien 2026 zählt als Ferien", () => {
  assert.equal(freeDayName("2026-10-23"), "Herbstferien");
  assert.equal(freeDayName("2026-10-25"), "Herbstferien", "So nach Ferienende Sa 24.10.");
  assert.equal(freeDayName("2026-10-27"), null);
  assert.equal(freeDayName("2026-10-17"), "Herbstferien", "Wochenende mitten in den Ferien");
  assert.equal(freeDayName("2026-10-10"), "Herbstferien", "Sa vor Ferienbeginn Mo 12.10.");
  assert.equal(freeDayName("2026-11-14"), null, "gewöhnliches Wochenende");
});
