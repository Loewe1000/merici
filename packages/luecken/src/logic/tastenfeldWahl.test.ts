// Erkennung einer echten Tastatur und was sich das Gerät merkt (tastenfeldWahl.ts).
import { test } from "node:test";
import assert from "node:assert/strict";
import { istEchterTastendruck, tastenfeldMerker, type Tastendruck } from "./tastenfeldWahl";

const taste = (mehr: Partial<Tastendruck> = {}): Tastendruck => ({ isTrusted: true, key: "5", code: "Digit5", ...mehr });
const feld = (tagName: string, attribute: Record<string, string> = {}, mehr: object = {}) => ({ tagName, getAttribute: (name: string) => attribute[name] ?? null, ...mehr });

test("Tasten einer echten Tastatur zählen", () => {
  for (const [key, code] of [["5", "Digit5"], ["a", "KeyA"], ["Enter", "Enter"], ["Tab", "Tab"], ["Backspace", "Backspace"], ["ArrowLeft", "ArrowLeft"]]) {
    assert.equal(istEchterTastendruck(taste({ key, code })), true, key);
  }
});

test("Skripte, Bildschirmtastaturen, Komposition und Umschalttasten zählen nicht", () => {
  assert.equal(istEchterTastendruck(taste({ isTrusted: false })), false);
  assert.equal(istEchterTastendruck(taste({ code: "" })), false);
  assert.equal(istEchterTastendruck(taste({ code: "Unidentified" })), false);
  assert.equal(istEchterTastendruck(taste({ isComposing: true })), false);
  assert.equal(istEchterTastendruck(taste({ keyCode: 229 })), false);
  for (const key of ["Shift", "Control", "Alt", "Meta", "CapsLock", "AltGraph", "Dead", "AudioVolumeUp", "GoBack"]) {
    assert.equal(istEchterTastendruck(taste({ key, code: key })), false, key);
  }
});

test("native Eingabefelder zählen nicht, Felder ohne Systemtastatur schon", () => {
  for (const ziel of [feld("INPUT", {}, { type: "text" }), feld("INPUT", { inputmode: "decimal" }, { type: "text" }), feld("TEXTAREA"), feld("SELECT"), feld("DIV", {}, { isContentEditable: true })]) {
    assert.equal(istEchterTastendruck(taste({ target: ziel })), false, ziel.tagName);
  }
  for (const ziel of [feld("INPUT", { inputmode: "none" }, { type: "text" }), feld("INPUT", {}, { type: "radio" }), feld("MATH-FIELD"), feld("BUTTON"), feld("BODY")]) {
    assert.equal(istEchterTastendruck(taste({ target: ziel })), true, ziel.tagName);
  }
});

function speicher() {
  const werte = new Map<string, string>();
  return { getItem: (k: string) => werte.get(k) ?? null, setItem: (k: string, v: string) => { werte.set(k, v); } };
}

test("Tippen klappt ein, der Knopf holt zurück und bleibt, Schließen klappt wieder ein; das Gerät merkt es sich", () => {
  const platte = speicher();
  const merker = tastenfeldMerker(() => platte);
  assert.equal(merker.zu(), false);
  merker.getippt();
  assert.equal(merker.zu(), true);
  assert.equal(tastenfeldMerker(() => platte).zu(), true);
  merker.oeffnen();
  merker.getippt();
  assert.equal(merker.zu(), false);
  assert.equal(tastenfeldMerker(() => platte).zu(), false);
  merker.schliessen();
  assert.equal(tastenfeldMerker(() => platte).zu(), true);
});

test("ohne echte Tastatur ändert Öffnen und Schließen nichts", () => {
  const merker = tastenfeldMerker(speicher);
  merker.oeffnen();
  merker.schliessen();
  assert.equal(merker.zu(), false);
  // ein früheres Öffnen per Knopf verhindert das erste Einklappen nicht
  merker.getippt();
  assert.equal(merker.zu(), true);
});

test("Hörer erfahren nur Änderungen", () => {
  const merker = tastenfeldMerker(speicher);
  let meldungen = 0;
  const ab = merker.abonnieren(() => { meldungen++; });
  merker.getippt();
  merker.getippt();
  ab();
  merker.oeffnen();
  assert.equal(meldungen, 1);
});

test("gesperrter oder kaputter Speicher stört nicht", () => {
  const gesperrt = tastenfeldMerker(() => { throw new Error("gesperrt"); });
  gesperrt.getippt();
  assert.equal(gesperrt.zu(), true);
  assert.equal(tastenfeldMerker(() => ({ getItem: () => "{kaputt", setItem: () => {} })).zu(), false);
});
