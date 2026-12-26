// Tests: „Fehler melden“ in Spielen und Kursen, Teil Oberfläche ohne Browser (Beschriftungen, Pause, Spielstand als Text)
import { test } from "node:test";
import assert from "node:assert/strict";
import { KURS_BEREICHE, kursLink, kursName, kursWorte, REPORT_CATEGORIES, verdictsFor, type ReportKurs } from "@schule/kern/src/shared/reports.ts";
import { geraetVon } from "@schule/kern/src/ui/KursMelden.tsx";
import { beiPause, pausiere, pausiert } from "./pause.js";
import { standText } from "./stand.js";

test("Bereiche: nur gespeicherte Werte der Aufgaben, eigene Beschriftung je Herkunft, keine Gedankenstriche", () => {
  for (const art of ["spiel", "kurs"] as const) for (const [category, b] of Object.entries(KURS_BEREICHE[art])) {
    assert.ok((REPORT_CATEGORIES as readonly string[]).includes(category));
    for (const u of b!.urteile) assert.ok(verdictsFor(category).some((v) => v.id === u.id), `${art}/${category}/${u.id}`);
    assert.ok(!/[—–]/.test(JSON.stringify(b)));
  }
  assert.equal(kursWorte("spiel", "task", null).bereich, "Spielfeld");
  assert.equal(kursWorte("kurs", "task", null).bereich, "Aufgabe");
});

test("Name und Link der gemeldeten Stelle", () => {
  const kurs: ReportKurs = { id: "a", titel: "Inselkanone", art: "spiel", level: { id: "a-1", titel: "Vier Kisten" }, adresse: "#/kurs/a/a-1" };
  assert.equal(kursName(kurs), "Inselkanone · Vier Kisten");
  assert.equal(kursName({ ...kurs, level: undefined }), "Inselkanone");
  assert.equal(kursLink(kurs, undefined), "#/kurs/a/a-1");
});

test("Handy, Tablet oder Rechner", () => {
  assert.equal(geraetVon(true, 402), "handy");
  assert.equal(geraetVon(true, 820), "tablet");
  assert.equal(geraetVon(false, 402), "rechner");
});

test("Pause: meldet jeden Wechsel einmal, setzt nur selbst angehaltene Animationen fort", () => {
  const animation = (playState: string) => ({ playState, pause() { this.playState = "paused"; }, play() { this.playState = "running"; } });
  const laeuft = animation("running"), stand = animation("paused"), gemeldet: boolean[] = [];
  const ab = beiPause((an) => gemeldet.push(an));
  const wurzel = { getAnimations: () => [laeuft, stand] } as unknown as ShadowRoot;
  pausiere(true, wurzel); pausiere(true, wurzel);
  assert.equal(pausiert(), true);
  assert.equal(laeuft.playState, "paused");
  pausiere(false); pausiere(false);
  assert.equal(pausiert(), false);
  assert.deepEqual([laeuft.playState, stand.playState], ["running", "paused"]);
  ab(); pausiere(true); pausiere(false);
  assert.deepEqual(gemeldet, [true, false]);
});

test("Spielstand: leere Zeilen fallen weg, lange werden gekürzt", () => {
  assert.equal(standText([["Level", "1. Los"], ["Aufgabe", ""], ["Ergebnis", null], ["Feld", "x".repeat(50), 10]]), `Level: 1. Los\nFeld: ${"x".repeat(9)}…`);
});
