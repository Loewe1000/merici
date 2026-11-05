// Tests: Schutzschalter mit eingespeister Uhr – npx tsx --test server/tests/ki-schutzschalter.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { Schutzschalter, mitSchutzschalter } from "../ki/schutzschalter.ts";
import type { KiAnbieter, KiEinordnung } from "../ki/anbieter.ts";

const MIN = 60_000;

function uhr(start = 1_000_000) {
  let t = start;
  return { jetzt: () => t, weiter: (ms: number) => { t += ms; } };
}

test("nach 3 Ausfällen 5 Minuten offen, dann eine Probe", () => {
  const u = uhr();
  const s = new Schutzschalter({ jetzt: u.jetzt });
  assert.equal(s.zustand(), "zu");
  s.meldeAusfall(); s.meldeAusfall();
  assert.equal(s.zustand(), "zu");
  s.meldeAusfall();
  assert.equal(s.zustand(), "offen");
  assert.equal(s.erlaubt(), false);
  assert.equal(s.restSekunden(), 300);
  u.weiter(4 * MIN + 59_000);
  assert.equal(s.zustand(), "offen");
  u.weiter(1_000);
  assert.equal(s.zustand(), "probe");
  assert.equal(s.erlaubt(), true);
  assert.equal(s.erlaubt(), false, "nur eine Probe gleichzeitig");
});

test("Probe erfolgreich: wieder zu; Probe scheitert: weitere 5 Minuten", () => {
  const u = uhr();
  const s = new Schutzschalter({ jetzt: u.jetzt });
  for (let i = 0; i < 3; i++) s.meldeAusfall();
  u.weiter(5 * MIN);
  assert.equal(s.erlaubt(), true);
  s.meldeAusfall();
  assert.equal(s.zustand(), "offen");
  u.weiter(5 * MIN);
  assert.equal(s.erlaubt(), true);
  s.meldeErfolg();
  assert.equal(s.zustand(), "zu");
  assert.equal(s.erlaubt(), true);
});

test("ein Erfolg setzt die Zählung zurück", () => {
  const s = new Schutzschalter({ jetzt: uhr().jetzt });
  s.meldeAusfall(); s.meldeAusfall();
  s.meldeErfolg();
  s.meldeAusfall(); s.meldeAusfall();
  assert.equal(s.zustand(), "zu");
});

function anbieter(ergebnisse: Array<Partial<KiEinordnung>>, gesundheit?: Array<"ok" | "loading" | "fehler">) {
  const aufrufe = { einordnen: 0, gesundheit: 0 };
  const a: KiAnbieter = {
    name: "fake",
    async einordnen() {
      const e = ergebnisse[Math.min(aufrufe.einordnen++, ergebnisse.length - 1)];
      return { status: "ok", sicher: false, modell: "fake", ms: 1, ...e };
    },
    ...(gesundheit ? { async gesundheit() { return gesundheit[Math.min(aufrufe.gesundheit++, gesundheit.length - 1)]; } } : {}),
  };
  return { a, aufrufe };
}

test("Hülle: 429, 5xx und Zeitüberschreitung öffnen den Schalter, danach wird nicht mehr angefragt", async () => {
  const u = uhr();
  const s = new Schutzschalter({ jetzt: u.jetzt });
  const { a, aufrufe } = anbieter([{ status: "fehler", grund: "429" }, { status: "fehler", grund: "5xx" }, { status: "fehler", grund: "zeit" }, { status: "ok" }]);
  const h = mitSchutzschalter(a, s);
  for (let i = 0; i < 3; i++) assert.equal((await h.einordnen("x")).grund, ["429", "5xx", "zeit"][i]);
  assert.equal(s.zustand(), "offen");
  const gesperrt = await h.einordnen("x");
  assert.deepEqual([gesperrt.status, gesperrt.grund], ["fehler", "schalter"]);
  assert.equal(aufrufe.einordnen, 3);
  u.weiter(5 * MIN);
  assert.equal((await h.einordnen("x")).status, "ok");
  assert.equal(s.zustand(), "zu");
});

test("Hülle: andere Fehler (401) und offene Antworten öffnen den Schalter nicht", async () => {
  const s = new Schutzschalter({ jetzt: uhr().jetzt });
  const { a } = anbieter([{ status: "fehler", grund: "http" }, { status: "offen", grund: "antwort" }]);
  const h = mitSchutzschalter(a, s);
  for (let i = 0; i < 6; i++) await h.einordnen("x");
  assert.equal(s.zustand(), "zu");
});

test("Hülle: „loading“ im /health zählt in der Probe als Ausfall", async () => {
  const u = uhr();
  const s = new Schutzschalter({ jetzt: u.jetzt });
  const { a, aufrufe } = anbieter([{ status: "fehler", grund: "5xx" }, { status: "fehler", grund: "5xx" }, { status: "fehler", grund: "5xx" }, { status: "ok" }], ["loading", "ok"]);
  const h = mitSchutzschalter(a, s);
  for (let i = 0; i < 3; i++) await h.einordnen("x");
  assert.equal(s.zustand(), "offen");
  u.weiter(5 * MIN);
  const e = await h.einordnen("x");
  assert.deepEqual([e.status, e.grund], ["fehler", "schalter"]);
  assert.equal(aufrufe.einordnen, 3, "bei loading kein echter Aufruf");
  assert.equal(s.zustand(), "offen");
  u.weiter(5 * MIN);
  assert.equal((await h.einordnen("x")).status, "ok");
  assert.equal(s.zustand(), "zu");
});

test("Kontingent erschöpft: sofort 30 Minuten gesperrt, danach eine Probe; Erfolg hebt die Sperre auf", async () => {
  const u = uhr();
  const s = new Schutzschalter({ jetzt: u.jetzt });
  let antwort: KiEinordnung = { status: "fehler", sicher: false, modell: "m", ms: 1, grund: "kontingent" };
  let aufrufe = 0;
  const a = mitSchutzschalter({ name: "or", einordnen: async () => { aufrufe++; return antwort; } } satisfies KiAnbieter, s);
  await a.einordnen("Föhn");
  assert.deepEqual([s.zustand(), s.wegenKontingent()], ["offen", true], "ein einziger Fehler genügt");
  assert.equal((await a.einordnen("Föhn")).grund, "schalter");
  u.weiter(29 * MIN);
  assert.equal(s.zustand(), "offen");
  u.weiter(1 * MIN);
  assert.equal(s.zustand(), "probe");
  antwort = { status: "ok", sicher: true, modell: "m", ms: 1, istGeraet: true, eingang: "elektrisch", ziel: ["thermisch"], umgebung: [] };
  await a.einordnen("Föhn");
  assert.deepEqual([s.zustand(), s.wegenKontingent(), aufrufe], ["zu", false, 2]);
});
