// Tests: Bahnen der Murmelbahn (Kurse murmelbahn-*): feste ids, jede Musterlösung holt alle Sterne, Anfang ist noch nicht gelöst,
// Zufallsbahnen gehen auf. Die Physik läuft dafür ohne Browser.
// npx tsx --test src/kurse/murmelbahn/murmelbahn.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { KURSE, levelText } from "../kurse.ts";
import { BAHNEN, PROBEBAHN } from "./spiel/level.js";
import "./tipps.test.ts"; // Tipps in Stufen

// Diese drei Dateien haben keine eigenen Typen (nur das Spiel selbst benutzt sie), darum der Umweg über einen Text als Pfad
const lade = (datei: string) => import(`./spiel/${datei}`);
type Teil = { typ: string; p: Record<string, number>; von: number; bis: number };
type Tangente = { x0: number; m: number; bis: number };
type Kurve = { f(x: number): number; s(x: number): number };
type SpielBahn = { id: string; name: string; start: [number, number]; sterne: [number, number][]; vorrat?: Record<string, number>; anfang?: Teil[]; loesung?: Teil[]; kurve?: object; anfangT?: Tangente; loesungT?: Tangente; schub?: unknown; bisP?: number; ohneAbleitung?: boolean; zufall?: string; tipp: string; text: string };
const { lauf, kurventeile, optionen, groesstesX0 } = (await lade("bahn.js")) as {
  lauf(teile: unknown[], start: [number, number], sterne: [number, number][], o: unknown): { alle: boolean; geholt: unknown[] };
  kurventeile(k: Kurve, t: Tangente): unknown[]; optionen(schub: unknown, k?: Kurve, t?: Tangente): unknown; groesstesX0(k: Kurve, bisP?: number): number;
};
const { baueKurve } = (await lade("kurve.js")) as { baueKurve(k: object): Kurve };
const { zufallsbahn } = (await lade("zufall.js")) as { zufallsbahn(b: SpielBahn, zufall?: () => number): SpielBahn };

const bahnen = BAHNEN as unknown as SpielBahn[];
function rolle(b: SpielBahn, t: Tangente | undefined, teile: Teil[] | undefined): boolean {
  const k = b.kurve && baueKurve(b.kurve);
  return lauf([...(k ? kurventeile(k, t!) : []), ...(teile ?? [])], b.start, b.sterne, optionen(b.schub, k, t)).alle;
}

test("ids stehen fest und kommen nur einmal vor", () => {
  // Sie stehen in gespeicherten Freigaben und im Fortschritt der Kinder: nie ändern, nur ergänzen
  const kurse = KURSE.filter((k) => k.id.startsWith("murmelbahn-"));
  const folge = (art: string, von: number, bis: number) => Array.from({ length: bis - von + 1 }, (_, i) => `murmel-${art}-${von + i}`);
  assert.deepEqual(kurse.map((k) => [k.id, k.kapitel.flatMap((x) => x.level.map((l) => l.id))]), [
    ["murmelbahn-geraden", [...folge("geraden", 1, 8), "murmel-geraden-zufall"]],
    ["murmelbahn-parabeln", [...folge("parabeln", 1, 8), "murmel-parabeln-zufall"]],
    ["murmelbahn-kurven", [...folge("kurven", 1, 7), "murmel-kurven-zufall"]],
    ["murmelbahn-tangenten", [...folge("tangenten", 1, 7), "murmel-tangenten-zufall"]],
  ]);
  const ids = KURSE.flatMap((k) => k.kapitel.flatMap((x) => [x.id, ...x.level.map((l) => l.id)]));
  assert.equal(new Set(ids).size, ids.length);
});

test("jede Musterlösung holt alle Sterne, die Anfangslage noch nicht", () => {
  for (const b of bahnen.filter((x) => !x.zufall)) {
    assert.ok(rolle(b, b.loesungT, b.loesung), `${b.id}: Musterlösung geht nicht auf`);
    assert.ok(!rolle(b, b.anfangT, b.anfang), `${b.id}: schon am Anfang gelöst`);
    // die Musterlösung kommt mit den Teilen der Bahn aus
    const da = [...(b.anfang ?? []).map((t) => t.typ), ...Object.entries(b.vorrat ?? {}).flatMap(([typ, n]) => Array<string>(n).fill(typ))];
    for (const t of b.loesung ?? []) {
      const i = da.indexOf(t.typ);
      assert.ok(i >= 0, `${b.id}: ${t.typ} liegt nicht bereit`);
      da.splice(i, 1);
    }
  }
});

/** Geht die Bahn mit einer Rampe auf, die keine Tangente ist? Dann wäre die Ableitung überflüssig */
function ohneTangente(b: SpielBahn, steigungen: number[]): string | null {
  const k = baueKurve(b.kurve!);
  for (let x0 = Math.ceil(b.start[0] + 1); x0 <= groesstesX0(k, b.bisP); x0++) for (const m of steigungen) for (const bis of new Set([x0 + 1, 8]))
    if (Math.abs(m - k.s(x0)) > 0.01 && rolle(b, { x0, m, bis }, b.loesung)) return `x0 = ${x0}, m = ${m}`;
  return null;
}

test("Tangenten-Bahnen gehen nur mit einer Tangente auf", () => {
  const steigungen = Array.from({ length: 17 }, (_, i) => i / 2 - 4);
  for (const b of bahnen.filter((x) => x.kurve)) {
    assert.equal(ohneTangente(b, steigungen), null, b.id);
    const { x0, m } = b.loesungT!, k = baueKurve(b.kurve!);
    assert.ok(Math.abs(k.s(x0) - m) < 1e-9 && x0 <= groesstesX0(k, b.bisP) && b.anfangT!.x0 <= groesstesX0(k, b.bisP), `${b.id}: P`);
  }
});

test("in diesen Bahnen ist kein Teil der Musterlösung überflüssig", () => {
  for (const id of ["murmel-parabeln-8", "murmel-geraden-6", "murmel-kurven-7"]) {
    const b = bahnen.find((x) => x.id === id)!;
    b.loesung!.forEach((_, j) => assert.ok(!rolle(b, undefined, b.loesung!.filter((_, i) => i !== j)), `${id}: Teil ${j + 1}`));
  }
});

test("Probebahn der Einführung: mit b = 2 kein Stern, mit b = 3 alle", () => {
  const b = PROBEBAHN as unknown as SpielBahn, mit = (h: number) => [{ ...b.loesung![0]!, p: { m: -0.5, b: h } }];
  assert.equal(lauf(mit(2), b.start, b.sterne, {}).geholt.length, 0);
  assert.ok(rolle(b, undefined, mit(3)));
});

test("Zufallsbahnen lassen sich lösen", () => {
  let z = 7;
  const zufall = () => (z = (z * 48271) % 2147483647) / 2147483647;
  for (const vorlage of bahnen.filter((x) => x.zufall)) for (let i = 0; i < 8; i++) {
    const b = zufallsbahn(vorlage, zufall);
    assert.ok(rolle(b, b.loesungT, b.loesung), `${vorlage.id} ${i}: ${JSON.stringify(b.sterne)}`);
    assert.ok(!rolle(b, b.anfangT, b.anfang), `${vorlage.id} ${i}: schon am Anfang gelöst`);
    if (b.kurve) assert.equal(ohneTangente(b, [-2, 0, 0.5]), null, `${vorlage.id} ${i}`);
  }
});

test("Text und Tipp für die Lehrkraft sind reiner Text", () => {
  for (const b of BAHNEN) {
    const { text, tipp } = levelText(b.id);
    assert.ok(text && tipp, b.id);
    assert.doesNotMatch(text + tipp, /[*<>]| [–—] |—/, b.id);
  }
});
