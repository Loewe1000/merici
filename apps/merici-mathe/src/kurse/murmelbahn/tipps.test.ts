// Tests: Tipps der Murmelbahn in drei Stufen. Stufe 1 steht in level.js, Stufe 2 und 3 rechnet tipps.js aus dem Bau auf dem Brett.
// Jedes Ziel wird mit der echten Rollrechnung geprüft, und wer nur Stufe 3 befolgt, kommt in jeder Bahn ans Ziel.
// Läuft mit murmelbahn.test.ts, einzeln: npx tsx --test src/kurse/murmelbahn/tipps.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { BAHNEN } from "./spiel/level.js";

// Diese Dateien haben keine eigenen Typen (nur das Spiel selbst benutzt sie), darum der Umweg über einen Text als Pfad
const lade = (datei: string) => import(`./spiel/${datei}`);
type Teil = { typ: string; p: Record<string, number>; von: number; bis: number; n: number };
type Tangente = { x0: number; m: number; bis: number };
type Bau = { teile: Teil[]; tang: Tangente | null };
type Setz = { i: number | "g"; wer: string; nach: number };
type Lage = { id: string; start: [number, number]; sterne: [number, number][]; anfang?: Teil[]; loesung?: Teil[]; kurve?: object; anfangT?: Tangente; loesungT?: Tangente; schub?: unknown; zufall?: string; neu?: Record<string, Teil>; vorrat?: Record<string, number> };
type Tipp = { art: string; text: string; ort: [number, number] | null; teil: number | "g" | null; zahl: string | null; setz: Setz[]; offen?: Setz[]; rest: number; ziel: Bau; neu?: number; raus?: number };
const { lauf, kurventeile, optionen, wert } = (await lade("bahn.js")) as {
  lauf(teile: unknown[], start: [number, number], sterne: [number, number][], o: unknown): { alle: boolean; ende: string; weg: [number, number, number][] };
  kurventeile(k: unknown, t: Tangente): unknown[]; optionen(schub: unknown, k?: unknown, t?: Tangente): unknown;
  wert(t: Teil, x: number): number;
};
const { baueKurve } = (await lade("kurve.js")) as { baueKurve(k: object): object };
const { zufallsbahn } = (await lade("zufall.js")) as { zufallsbahn(b: Lage, zufall: () => number): Lage };
const { einlegen, erlaubt, lies, quer, setze } = (await lade("loeser.js")) as {
  einlegen(l: Lage, teile: Teil[], typ: string): Teil; erlaubt(l: Lage, b: Bau, c: Setz): boolean; lies(b: Bau, i: number | "g", wer: string): number;
  quer(t: Teil, x: number, y: number): number; setze(b: Bau, c: Setz[]): Bau;
};
const { tipp } = (await lade("tipps.js")) as { tipp(l: Lage, b: Bau, stufe: 2 | 3): Tipp };

const saat = (z: number) => () => (z = (z * 48271) % 2147483647) / 2147483647;
const fertig = (b: Lage): Lage => (b.kurve ? { ...b, kurve: baueKurve(b.kurve) } : b);
const wuerfel = saat(19);
const alle = BAHNEN as unknown as Lage[];
const lagen: Lage[] = [...alle.filter((b) => !b.zufall).map(fertig), ...alle.filter((b) => b.zufall).flatMap((b) => Array.from({ length: 3 }, () => fertig(zufallsbahn(b, wuerfel))))];

const vor = (l: Lage) => (l.kurve ? 2 : 0);
const anfang = (l: Lage): Bau => ({ teile: (l.anfang ?? []).map((t, i) => ({ ...structuredClone(t), n: i })), tang: l.kurve ? { ...l.anfangT! } : null });
const muster = (l: Lage): Bau => ({ teile: (l.loesung ?? []).map((t, i) => ({ ...structuredClone(t), n: i + vor(l) })), tang: l.kurve ? { ...l.loesungT! } : null });
const rolle = (l: Lage, b: Bau) => lauf([...(l.kurve ? kurventeile(l.kurve, b.tang!) : []), ...b.teile], l.start, l.sterne, optionen(l.schub, l.kurve, b.tang ?? undefined));
const gewinnt = (l: Lage, b: Bau) => rolle(l, b).alle;
/** Das Bauteil aus dem Regal mit diesen Werten zum Bau legen */
function legeDazu(l: Lage, b: Bau, t: Tipp, werte: Setz[]): Bau {
  const n = [0, 1, 2].find((i) => i >= vor(l) && !b.teile.some((q) => q.n === i))!,
    q = einlegen(l, b.teile, t.ziel.teile[t.neu!]!.typ);
  for (const s of werte) q.p[s.wer] = s.nach;
  return { ...b, teile: [...b.teile, { ...q, n }] };
}
/** Text ohne Auszeichnung, Zahlen mit Punkt und Minus */
const schlicht = (html: string) => html.replace(/<[^>]*>/g, "").replace(/−/g, "-").replace(/(\d),(\d)/g, "$1.$2");

/** Baustand eines gedachten Kindes: einige Zahlen der Musterlösung um Rasterschritte daneben, manchmal fehlt ein Teil */
function kind(l: Lage, zufall: () => number): Bau {
  let b = muster(l);
  if (b.teile.length && zufall() < 0.4) b.teile.splice(Math.floor(zufall() * b.teile.length), 1);
  const stellen: [number | "g", string][] = [...(b.tang ? (["x0", "m"].map((w) => ["g", w]) as ["g", string][]) : []), ...b.teile.flatMap((t, i) => [...Object.keys(t.p), "von", "bis"].map((w) => [i, w] as [number, string]))];
  for (let j = 0; j < 3 && stellen.length; j++) {
    const [i, wer] = stellen[Math.floor(zufall() * stellen.length)]!;
    const weite = wer === "m" || wer === "a" ? (i !== "g" && b.teile[i]!.typ === "parabel" ? 0.1 : i !== "g" && b.teile[i]!.typ === "exp" ? 0.5 : 0.25) : i !== "g" && wer === "b" && b.teile[i]!.typ === "exp" ? 0.1 : i === "g" ? 1 : 0.5;
    const c = { i, wer, nach: Math.round((lies(b, i, wer) + (zufall() < 0.5 ? -1 : 1) * Math.ceil(zufall() * 4) * weite) * 1000) / 1000 };
    if (erlaubt(l, b, c)) b = setze(b, [c]);
  }
  return b;
}
/** Das Kind befolgt Stufe 3. Soll es die letzte Zahl selbst ausrechnen, rechnet es richtig */
function folge(l: Lage, b: Bau, t: Tipp): Bau {
  if (t.raus !== undefined) return { ...b, teile: b.teile.filter((_, i) => i !== t.raus) };
  if (t.neu !== undefined) return legeDazu(l, b, t, [...t.setz, ...(t.offen ?? [])]);
  return setze(b, t.setz.length ? t.setz : [{ i: t.teil!, wer: t.zahl!, nach: lies(t.ziel, t.teil!, t.zahl!) }]);
}

/** Jede Zahl in Stufe 2 muss mit der Rollrechnung und dem Graphen übereinstimmen */
function pruefeZahlen(l: Lage, b: Bau, t: Tipp, wo: string) {
  const text = schlicht(t.text), e = rolle(l, b),
    fliegt = text.match(/Stern \((-?[\d.]+)\|(-?[\d.]+)\) kommt die Murmel etwa ([\d.]+) zu (tief|hoch)/),
    liegt = text.match(/Stern \((-?[\d.]+)\|(-?[\d.]+)\) liegt die \D*? um (?:etwa )?([\d.]+) zu (tief|hoch)/);
  if (fliegt) {
    const [x, y, um] = fliegt.slice(1, 4).map(Number) as [number, number, number],
      d = e.weg.filter((p) => Math.abs(p[0] - x) < 0.12).map((p) => p[1] - y).reduce((a, q) => (Math.abs(q) < Math.abs(a) ? q : a), 99);
    assert.ok(Math.abs(Math.abs(d) - um) < 0.26 && d < 0 === (fliegt[4] === "tief"), `${wo}: ${text}, wirklich ${d}`);
  }
  if (liegt && typeof t.teil === "number") {
    const [x, y, um] = liegt.slice(1, 4).map(Number) as [number, number, number], d = wert(b.teile[t.teil]!, x) - y;
    assert.ok(Math.abs(Math.abs(d) - um) < 0.06 && d < 0 === (liegt[4] === "tief"), `${wo}: ${text}, wirklich ${d}`);
  }
  if (/Murmel fällt an/.test(text)) {
    // Sie muss wirklich neben diesem Ende hinunterfallen, ohne das Teil zu berühren
    const T = b.teile[t.teil as number]!, rechts = /rechts\?/.test(text), y = wert(T, rechts ? T.bis : T.von), nr = vor(l) + (t.teil as number);
    assert.ok(!e.weg.some((p) => p[2] === nr) && e.weg.some((p) => p[1] < y && (rechts ? p[0] > T.bis : p[0] < T.von)), `${wo}: ${text}`);
  }
  if (/über 1 wächst sie nach rechts/.test(text)) assert.ok(b.teile[t.teil as number]!.p.a! > 0, `${wo}: ${text}`);
  return !!(fliegt || liegt);
}

/** Alles, was für jeden Tipp in jedem Stand gelten muss */
function pruefe(l: Lage, b: Bau): Tipp {
  const wo = `${l.id} ${JSON.stringify(b)}`, vorher = JSON.stringify(b), start = performance.now();
  const zwei = tipp(l, b, 2), drei = tipp(l, b, 3);
  assert.ok(performance.now() - start < 400, `${wo}: zu langsam`); // gemessen unter 100 ms, hier mit Luft für volle Rechner
  assert.equal(JSON.stringify(b), vorher, `${wo}: der Bau darf sich nicht ändern`);
  assert.ok(gewinnt(l, drei.ziel), `${wo}: das Ziel holt nicht alle Sterne`);
  assert.equal(zwei.art === "fertig", gewinnt(l, b), `${wo}: fertig`);
  assert.equal(zwei.teil, drei.teil, `${wo}: Stufe 2 und 3 meinen dasselbe Teil`);
  if (zwei.teil !== "g") assert.equal(zwei.zahl, drei.zahl, `${wo}: Stufe 2 und 3 meinen dieselbe Zahl`); // bei der Tangente fragt Stufe 2 nach Steigung und Stelle zugleich
  for (const t of [zwei, drei]) {
    const klar = t.text.replace(/<[^>]*>/g, "");
    assert.doesNotMatch(klar, /[*<>]|[–—]|undefined|NaN|null/, `${wo}: ${klar}`);
    assert.ok(klar.length > 15 && klar.length < 170, `${wo}: ${klar}`);
    for (const m of t.text.matchAll(/:(?!\s*<br>)\s/g)) assert.fail(`${wo}: Rechnung hinter Doppelpunkt nicht in neuer Zeile (${m.index}): ${klar}`);
    if (t.ort) assert.ok(Math.abs(t.ort[0]) <= 8.5 && t.ort[1] >= -1 && t.ort[1] <= 9.6, `${wo}: Ring neben dem Brett ${t.ort}`);
  }
  assert.equal(zwei.setz.length, 0, `${wo}: Stufe 2 verrät keinen Wert`);
  pruefeZahlen(l, b, zwei, wo);
  assert.ok(drei.setz.length <= 2, `${wo}: Stufe 3 verrät nur einen Teil`);
  if (drei.neu === undefined) {
    assert.ok(drei.setz.length <= 1, wo);
    for (const c of drei.setz) assert.ok(erlaubt(l, b, c), `${wo}: ${c.wer} = ${c.nach} lässt sich nicht einstellen`);
    if (drei.setz.length) assert.ok(drei.rest > 0 && !gewinnt(l, setze(b, drei.setz)), `${wo}: Stufe 3 darf die Bahn nicht ganz verraten`);
  } else if (drei.setz.length) assert.ok(!gewinnt(l, legeDazu(l, b, drei, drei.setz)), `${wo}: Stufe 3 verrät mit dem neuen Teil schon die ganze Bahn`);
  return drei;
}

test("wer nur Stufe 3 befolgt, kommt in jeder Bahn ans Ziel", () => {
  for (const l of lagen) {
    let b = anfang(l), t = pruefe(l, b), n = 0;
    while (t.art !== "fertig") {
      assert.ok(++n < 16, `${l.id}: nach 15 Tipps noch nicht fertig`);
      b = folge(l, b, t);
      t = pruefe(l, b);
    }
    assert.ok(n > 0 && gewinnt(l, b), l.id);
  }
});

test("auch von verstellten Bahnen aus führen die Tipps zum Ziel", () => {
  const zufall = saat(5);
  for (const l of lagen) for (let i = 0; i < 2; i++) {
    let b = kind(l, zufall), t = pruefe(l, b), n = 0;
    while (t.art !== "fertig") {
      assert.ok(++n < 16, `${l.id}: nach 15 Tipps noch nicht fertig`);
      b = folge(l, b, t);
      t = pruefe(l, b);
    }
  }
});

test("wer schon eine passende Bahn hat, bekommt gesagt, dass sie passt", () => {
  for (const l of lagen) assert.equal(tipp(l, muster(l), 2).art, "fertig", l.id);
});

test("Stufe 2 nennt den Abstand, in dem die Murmel wirklich vorbeikommt", () => {
  const l = lagen.find((q) => q.id === "murmel-parabeln-7")!,
    b = setze(anfang(l), [{ i: 0, wer: "a", nach: 0.4 }]), t = tipp(l, b, 2);
  assert.match(schlicht(t.text), /kommt die Murmel etwa 1 zu tief vorbei/);
  assert.ok(pruefeZahlen(l, b, t, l.id));
});

test("Basis bei negativem Faktor: Der Satz passt zur Kurve", () => {
  const l = lagen.find((q) => q.id === "murmel-kurven-4")!,
    kurve = (a: number, b: number): Teil => ({ typ: "exp", von: -8, bis: 5, p: { a, b, e: 7 }, n: 0 }),
    steigt = (t: Teil) => wert(t, 2) > wert(t, 1);
  assert.match(schlicht(tipp(l, { teile: [kurve(-1, 0.6)], tang: null }, 2).text), /Minus vorn fällt sie bei einer Basis über 1 nach rechts, unter 1 steigt sie/);
  assert.ok(!steigt(kurve(-1, 1.5)) && steigt(kurve(-1, 0.6)));
});

test("in den Geradenbahnen führen die Tipps zu Rampen, die an den Sternen liegen", () => {
  for (const l of lagen.filter((q) => ["murmel-geraden-1", "murmel-geraden-2", "murmel-geraden-3"].includes(q.id))) {
    let b = anfang(l);
    for (let t = tipp(l, b, 3); t.art !== "fertig"; t = tipp(l, b, 3)) b = folge(l, b, t);
    for (const [x, y] of l.sterne) assert.ok(quer(b.teile[0]!, x, y) <= 0.5, `${l.id}: Stern (${x}|${y})`);
  }
});
