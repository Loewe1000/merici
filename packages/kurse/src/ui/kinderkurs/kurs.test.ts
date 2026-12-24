// Tests: Fortschritt und Freigaben der Kursseiten für Kinder – npx tsx --test packages/kurse/src/ui/kinderkurs/kurs.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { folgeLevel, fortschritt, levelOffen, naechstesOffenes, offeneKapitel, sichtbareKapitel, sichtbareKurse, sperrText, vereinige, FOLGE_TEXT, GESPERRT_TEXT, type KinderKurs, type KursZugang, type LevelStand } from "./kurs.ts";

const kurs: KinderKurs = {
  id: "k", titel: "Kurs", jahrgang: 7, gebiet: "Terme",
  kapitel: [{ id: "k1", titel: "Eins", level: [{ id: "a", titel: "A" }, { id: "b", titel: "B", zusatz: true }, { id: "c", titel: "C" }] }, { id: "k2", titel: "Zwei", level: [{ id: "d", titel: "D" }] }],
};
const zugang = (frei: string[], offen = frei): KursZugang => ({
  mode: "released", releasedTaskIds: frei, unlockedTaskIds: offen, visibleCourseIds: frei.length ? ["k"] : [],
  locked: Object.fromEntries(["a", "b", "c", "d"].filter((id) => !offen.includes(id)).map((id) => [id, frei.includes(id) ? "sequence" : "not_released"])),
});
const geschafft: LevelStand = { geschafft: true, versuche: 1, tipps: 0 };

test("Freigaben: nur Freigegebenes ist da, ohne Freigaben (Gast) alles", () => {
  assert.deepEqual(sichtbareKapitel(zugang(["c", "d"]), kurs).map((k) => k.level.map((l) => l.id)), [["c"], ["d"]]);
  assert.deepEqual(sichtbareKapitel(zugang(["d"]), kurs).map((k) => k.id), ["k2"], "leere Kapitel fallen weg");
  assert.deepEqual(sichtbareKapitel(null, kurs), kurs.kapitel);
  assert.deepEqual(offeneKapitel(zugang(["a", "c"], ["a"]), kurs).map((k) => k.level.map((l) => l.id)), [["a"]]);
  assert.equal(levelOffen(zugang(["a", "c"], ["a"]), "c"), false);
  assert.equal(sperrText(zugang(["a", "c"], ["a"]), "c"), FOLGE_TEXT);
  assert.equal(sperrText(zugang(["a"]), "d"), GESPERRT_TEXT);
});

test("Kursliste: Freigabe gilt über Jahrgänge hinweg; ist alles offen, zählt der eigene Jahrgang", () => {
  const alles: KursZugang = { ...zugang(["a"]), mode: "all" };
  assert.equal(sichtbareKurse(zugang(["a"]), [kurs], [9]).length, 1);
  assert.equal(sichtbareKurse(zugang([]), [kurs], [7]).length, 0);
  assert.equal(sichtbareKurse(alles, [kurs], [7]).length, 1);
  assert.equal(sichtbareKurse(alles, [kurs], [9]).length, 0);
  assert.equal(sichtbareKurse(alles, [kurs], null).length, 1);
});

test("Fortschritt: freiwillige Level zählen nicht und werden beim Weitergehen übersprungen", () => {
  const stand = new Map([["a", geschafft], ["b", geschafft]]);
  assert.deepEqual(fortschritt(kurs.kapitel, stand), { geschafft: 1, gesamt: 3 });
  assert.equal(naechstesOffenes(kurs.kapitel, stand), "c");
  assert.equal(folgeLevel(kurs.kapitel, "a"), "c");
  assert.equal(folgeLevel(kurs.kapitel, "c"), "d", "über die Kapitelgrenze");
  assert.equal(folgeLevel(kurs.kapitel, "d"), null);
});

test("Zwei Stände: Das Weitere gilt, geschafft und verstanden bleiben", () => {
  assert.deepEqual(vereinige({ geschafft: true, versuche: 2, tipps: 0, verstanden: true }, { geschafft: false, versuche: 5, tipps: 1, verstanden: false }), { geschafft: true, versuche: 5, tipps: 1, verstanden: true });
  assert.deepEqual(vereinige(undefined, geschafft), geschafft);
  assert.equal("verstanden" in vereinige(geschafft, geschafft), false);
});
