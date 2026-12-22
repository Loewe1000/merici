import assert from "node:assert/strict";
import { test } from "node:test";
import { alsNaechstes, type NaechstesAngaben } from "../src/ui/student/als-naechstes";

const hw = (id: string, due: string | null, angefangen = false) => ({ id, due, angefangen });
const wahl = (liste: (NaechstesAngaben & { id: string })[], heute = "2026-12-31") => alsNaechstes(liste, (x) => x, heute)?.id ?? null;

test("heute oder vorbei geht vor morgen und vor Angefangenem, die früheste zuerst", () => {
  assert.equal(wahl([hw("a", "2027-01-01"), hw("b", null, true), hw("c", "2026-12-31"), hw("d", "2026-12-30")]), "d");
});
test("sonst morgen (auch über den Jahreswechsel), vor Angefangenem", () => {
  assert.equal(wahl([hw("a", "2027-01-05", true), hw("b", "2027-01-01")]), "b");
});
test("sonst angefangen, mit Termin vor ohne Termin", () => {
  assert.equal(wahl([hw("a", null, true), hw("b", "2027-01-02"), hw("c", "2027-01-09", true)]), "c");
});
test("sonst keine Zeile", () => {
  assert.equal(wahl([hw("a", "2027-01-02"), hw("b", null)]), null);
  assert.equal(wahl([]), null);
});
