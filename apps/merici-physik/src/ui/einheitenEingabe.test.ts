import assert from "node:assert/strict";
import test from "node:test";
import { checkGroesseGap, splitGroesse } from "../content/physik/groessecheck";
import type { GroesseGap } from "../content/types";
import { angabeText, einheitFehlt, einheitenEingabe } from "./einheitenEingabe";

const LISTE = ["m/s", "km/h"];

test("bis Jahrgang 8 wird ausgewählt, ab 9 geschrieben", () => {
  for (const jg of [5, 7, 8]) assert.equal(einheitenEingabe(jg, LISTE), "auswahl", `Jahrgang ${jg}`);
  for (const jg of [9, 10, 11, 12]) assert.equal(einheitenEingabe(jg, LISTE), "schreiben", `Jahrgang ${jg}`);
});

test("ohne Einheitenliste wird immer geschrieben", () => {
  for (const jg of [7, 12, undefined]) {
    assert.equal(einheitenEingabe(jg, undefined), "schreiben");
    assert.equal(einheitenEingabe(jg, []), "schreiben");
  }
});

test("unbekannter Jahrgang: die Liste entscheidet", () => {
  assert.equal(einheitenEingabe(undefined, LISTE), "auswahl");
  assert.equal(einheitenEingabe(null, undefined), "schreiben");
});

test("Erinnerung nur bei Zahl ohne Einheit", () => {
  const gap = { unit: "m/s" };
  for (const zahl of ["5", "2,5", "−3", "1,08·10^5"]) assert.equal(einheitFehlt(gap, zahl, ""), true, zahl);
  assert.equal(einheitFehlt(gap, "5", "m/s"), false);
  assert.equal(einheitFehlt(gap, "", ""), false);
  assert.equal(einheitFehlt(gap, "", "m/s"), false);
  // ganze Größe noch im Zahlfeld oder Unlesbares: das prüft die Aufgabe selbst
  assert.equal(einheitFehlt(gap, "72 km/h", ""), false);
  assert.equal(einheitFehlt(gap, "abc", ""), false);
});

test("keine Erinnerung bei Lösung ohne Einheit oder fester Einheit", () => {
  assert.equal(einheitFehlt({ unit: "" }, "25", ""), false);
  assert.equal(einheitFehlt({ unit: "m/s", unitMode: "exact" }, "25", ""), false);
  assert.equal(einheitFehlt({ unit: "m/s", unitMode: "any" }, "25", ""), true);
});

test("„Deine Angabe“ setzt Einheiten als Bruch", () => {
  for (const [value, unit] of [["5", "m/s"], ["4190", "J/(kg·K)"], ["72", "(km)/(h)"], ["5 m/s", ""], ["5", "m/sek"]]) {
    const text = angabeText(value!, unit!);
    assert.match(text, /^\$.*\\frac\{.*\$$/, text);
    assert.ok(!text.includes("/"), text);
  }
  assert.match(angabeText("−1,5·10^-3", "A"), /^\$-1\{,\}5\\cdot 10\^\{-3\}\\,/);
  assert.equal(angabeText("25", ""), "25");
  assert.equal(angabeText("5", "Meterchen"), "5 Meterchen");
});

test("lesbare Zahl mit unlesbarer Einheit: die Meldung nennt die Einheit, nicht die Zahl", () => {
  const gap = { gap: "groesse", answer: 4190, unit: "J/kg" } as GroesseGap;
  const faelle: [string, RegExp][] = [
    ["4190 j/kg", /kenne ich nicht/],
    ["9,81/()", /noch nicht fertig/],
    ["9,81 (m)/()", /noch nicht fertig/],
    ["9,81 ()/()", /noch nicht fertig/],
    ["(9,81 m)/(s^2)", /vor den Bruch/],
    ["zwölf", /Maßzahl als Zahl/],
  ];
  for (const [value, want] of faelle) {
    const v = checkGroesseGap(gap, value, "");
    assert.equal(v.status, "remark", value);
    assert.match("message" in v ? v.message ?? "" : "", want, value);
  }
  assert.deepEqual(splitGroesse("4190 j/kg", ""), { value: "4190", unit: "j/kg" });
});
