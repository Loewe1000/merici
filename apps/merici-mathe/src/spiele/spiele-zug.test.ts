// Logik der drei Mathe-Zugspiele: Regeln, App-Züge immer gültig, Spiel endet, Stufen unterscheiden sich.
import test from "node:test";
import assert from "node:assert/strict";
import type { GegnerStufe, Sitz, SpielDef } from "@schule/kern/src/spiele/types";
import { gewinnZahlen, zaehlModul, zaehlspiel } from "./zaehlspiel";
import { echteTeiler, teilerjagd, zugMoeglich, type TeilerStand } from "./teilerjagd";
import { alleQuadrate, quadratspiel, seitenText, vollendet, type QuadratStand } from "./schraege-quadrate";
import { zufall } from "./zufall";

type Def = SpielDef<any, any>;

/** Eine Partie App gegen App; liefert Sieger und Zuganzahl. Jeder Zug wird von den Regeln geprüft. */
function spiele(def: Def, variante: string, stufen: [GegnerStufe, GegnerStufe], beginnt: Sitz, rnd: () => number) {
  let stand = def.start(variante, rnd, beginnt);
  let zuege = 0;
  while (def.amZug(stand) !== null) {
    const sitz = def.amZug(stand) as Sitz;
    const z = def.appZug(stand, sitz, stufen[sitz], rnd);
    const neu = def.zug(stand, sitz, z);
    assert.notEqual(typeof neu, "string", `${def.id}/${variante}: App-Zug ungültig: ${String(neu)} ${JSON.stringify(z)}`);
    stand = neu;
    assert.ok(++zuege < 500, "Spiel endet nicht");
  }
  assert.notEqual(def.sieger(stand), null, "es gibt immer einen Sieger");
  return { sieger: def.sieger(stand) as Sitz, zuege, stand };
}

const STUFEN: GegnerStufe[] = [1, 2, 3];

for (const def of [zaehlspiel, teilerjagd, quadratspiel] as Def[]) {
  test(`${def.id}: App-Züge gültig, Spiel endet, jede Variante und Stufe`, () => {
    const rnd = zufall(7);
    for (const v of def.varianten) for (const s0 of STUFEN) for (const s1 of STUFEN) for (const beginnt of [0, 1] as Sitz[]) {
      for (let i = 0; i < 12; i++) spiele(def, v.id, [s0, s1], beginnt, rnd);
    }
  });

  test(`${def.id}: Fremde und unlogische Züge bekommen eine Meldung`, () => {
    const s = def.start(def.varianten[0].id, Math.random, 0);
    for (const z of [null, {}, { add: "x", nimm: "x", x: "x", y: "y" }]) {
      const r = def.zug(s, 0, z as never);
      assert.equal(typeof r, "string");
      assert.ok((r as string).length > 8);
    }
    assert.equal(def.zug(s, 1, def.appZug(s, 1, 3, Math.random)), "Du bist gerade nicht dran.");
  });
}

test("Wer sagt 20: Gewinnzahlen 4, 8, 12, 16, 20 und Rest 0 bei Division durch 4", () => {
  assert.deepEqual(gewinnZahlen(20, [1, 2, 3]), [0, 4, 8, 12, 16, 20]);
  assert.equal(zaehlModul([1, 2, 3]), 4);
  assert.deepEqual(gewinnZahlen(30, [1, 2, 3, 4]), [0, 5, 10, 15, 20, 25, 30]);
  assert.deepEqual(gewinnZahlen(25, [1, 2]).slice(0, 4), [1, 4, 7, 10]);
  assert.equal(25 % zaehlModul([1, 2]), 1);
});

test("Wer sagt 20: Regeln und Meldungen", () => {
  let s = zaehlspiel.start("zwanzig", Math.random, 0);
  assert.match(zaehlspiel.zug(s, 0, { add: 4 }) as string, /Erlaubt sind 1, 2 oder 3/);
  assert.match(zaehlspiel.zug(s, 0, { add: 0 }) as string, /0 oder weniger/);
  s = zaehlspiel.zug(s, 0, { add: 3 }) as never;
  assert.equal(s.zahl, 3);
  s = { ...s, zahl: 19, amZug: 0 };
  assert.match(zaehlspiel.zug(s, 0, { add: 2 }) as string, /wäre mehr als 20/);
  const fertig = zaehlspiel.zug(s, 0, { add: 1 }) as never as { sieger: Sitz };
  assert.equal(fertig.sieger, 0);
});

test("Wer sagt 20: Stufe 3 gewinnt immer, wenn sie als zweite zieht; Stufe 1 verliert oft", () => {
  const rnd = zufall(3);
  let s3 = 0, s1 = 0;
  for (let i = 0; i < 200; i++) {
    if (spiele(zaehlspiel, "zwanzig", [1, 3], 0, rnd).sieger === 1) s3++;
    if (spiele(zaehlspiel, "zwanzig", [1, 3], 1, rnd).sieger === 1) s1++;
  }
  assert.equal(s3, 200, "als Zweite (Startzahl 0 ist Gewinnzahl) gewinnt Stufe 3 immer");
  assert.ok(s1 < 200);
});

test("Teilerjagd: Teiler, Regeln, Punkte", () => {
  assert.deepEqual(echteTeiler(12), [1, 2, 3, 4, 6]);
  assert.deepEqual(echteTeiler(7), [1]);
  assert.deepEqual(echteTeiler(1), []);
  let s = teilerjagd.start("bis14", Math.random, 0);
  assert.match(teilerjagd.zug(s, 0, { nimm: 1 }) as string, /keinen Teiler/);
  assert.match(teilerjagd.zug(s, 0, { nimm: 15 }) as string, /1 bis 14/);
  s = teilerjagd.zug(s, 0, { nimm: 6 }) as never;
  assert.deepEqual(s.punkte, [6, 1 + 2 + 3]);
  assert.match(teilerjagd.zug(s, 1, { nimm: 6 }) as string, /schon weg/);
  assert.match(teilerjagd.zug(s, 1, { nimm: 1 }) as string, /schon weg/);
  // 7 hat jetzt keinen Teiler mehr (die 1 ist weg)
  assert.match(teilerjagd.zug(s, 1, { nimm: 7 }) as string, /kein Teiler mehr/);
});

test("Teilerjagd: Punkte und übrige Zahlen ergeben 1 + … + N, der Rest zählt für niemanden", () => {
  const rnd = zufall(11);
  for (const v of teilerjagd.varianten) for (let i = 0; i < 60; i++) {
    const { stand } = spiele(teilerjagd, v.id, [1, 1], (i % 2) as Sitz, rnd);
    const t = stand as TeilerStand;
    const rest = (t.rest ?? []).reduce((a, b) => a + b, 0);
    assert.equal(t.punkte[0] + t.punkte[1] + rest, t.max * (t.max + 1) / 2);
    assert.equal(zugMoeglich(t).length, 0);
  }
});

test("Teilerjagd: Stufe 3 schlägt Stufe 1 deutlich", () => {
  const rnd = zufall(5);
  let siege = 0;
  const n = 300;
  for (let i = 0; i < n; i++) if (spiele(teilerjagd, "bis30", [1, 3], (i % 2) as Sitz, rnd).sieger === 1) siege++;
  // gegen Zufall soll Stufe 3 klar stärker sein; dass sie schlagbar bleibt, prüft der letzte Test (kluges Rechnen als Anfänger)
  assert.ok(siege > n * 0.85, `Stufe 3 gewann nur ${siege} von ${n}`);
});

test("Schräge Quadrate: Quadrate im Gitter und Flächen", () => {
  // 5 × 5 Punkte: Quadrate mit Umrahmung der Seite s gibt es s · (5 − s)² Stück (s Neigungen): 16 + 18 + 12 + 4 = 50
  const alle = alleQuadrate(5, false);
  assert.equal(alle.length, 50);
  // keine Dopplungen
  const keys = new Set(alle.map((q) => q.map((p) => p.join(",")).sort().join(";")));
  assert.equal(keys.size, alle.length);
  // gerade Quadrate: Seite a in einem 5 × 5-Gitter (5 − a)² Stück: 16 + 9 + 4 + 1 = 30
  assert.equal(alleQuadrate(5, true).length, 30);
  // alle Quadrate haben vier gleiche Seiten und rechte Winkel
  for (const q of alle) {
    const d = (i: number, j: number) => (q[i][0] - q[j][0]) ** 2 + (q[i][1] - q[j][1]) ** 2;
    assert.equal(d(0, 1), d(1, 2)); assert.equal(d(1, 2), d(2, 3)); assert.equal(d(2, 3), d(3, 0));
    assert.equal(d(0, 2), 2 * d(0, 1));
  }
  assert.equal(seitenText(2, 1), "√(2² + 1²) = √5");
  assert.equal(seitenText(3, 4), "√(3² + 4²) = √25 = 5");
  assert.equal(seitenText(2, 0), "√(2²) = 2");
});

test("Schräge Quadrate: schräges Quadrat wird erkannt, Fläche a² + b²", () => {
  let s: QuadratStand = quadratspiel.start("schraeg", Math.random, 0);
  // Quadrat mit Ecken (0|0), (2|1), (1|3), (−1|2) passt nicht ins Gitter; hier (1|0), (3|1), (2|3), (0|2): Fläche 5
  const ecken: [number, number][] = [[1, 0], [3, 1], [2, 3], [0, 2]];
  const gegnerPunkte: [number, number][] = [[4, 4], [4, 3], [0, 4]];
  for (let i = 0; i < 3; i++) {
    s = quadratspiel.zug(s, 0, { x: ecken[i][0], y: ecken[i][1] }) as QuadratStand;
    s = quadratspiel.zug(s, 1, { x: gegnerPunkte[i][0], y: gegnerPunkte[i][1] }) as QuadratStand;
  }
  // Quadrat nicht gemeldet: es steht, aber die Punkte verfallen
  const stumm = quadratspiel.zug(s, 0, { x: ecken[3][0], y: ecken[3][1] }) as QuadratStand;
  assert.equal(stumm.punkte[0], 0);
  assert.equal(stumm.verlauf[stumm.verlauf.length - 1].verfallen, true);
  // falsche Fläche: Quadrat steht, aber die Punkte verfallen
  const falsch = quadratspiel.zug(s, 0, { x: ecken[3][0], y: ecken[3][1], flaeche: 6 }) as QuadratStand;
  assert.equal(falsch.punkte[0], 0);
  assert.equal(falsch.verlauf[falsch.verlauf.length - 1].verfallen, true);
  assert.equal(falsch.verlauf[falsch.verlauf.length - 1].quadrate.length, 1);
  const r = quadratspiel.zug(s, 0, { x: ecken[3][0], y: ecken[3][1], flaeche: 5 }) as QuadratStand;
  assert.equal(r.punkte[0], 5);
  const q = r.verlauf[r.verlauf.length - 1].quadrate;
  assert.equal(q.length, 1);
  assert.deepEqual([q[0].a, q[0].b, q[0].flaeche], [2, 1, 5]);
  // im Spiel „gerade“ zählt dasselbe schräge Quadrat nicht
  const g: QuadratStand = quadratspiel.start("gerade", Math.random, 0);
  const voll = vollendet({ ...g, felder: g.felder.map(() => 0 as Sitz) }, 0, 1, 0);
  assert.ok(voll.length > 0 && voll.every((x) => x.b === 0));
});

test("Schräge Quadrate: ungültige Züge", () => {
  let s: QuadratStand = quadratspiel.start("gerade", Math.random, 0);
  assert.match(quadratspiel.zug(s, 0, { x: 6, y: 0 }) as string, /von 0 bis 5/);
  s = quadratspiel.zug(s, 0, { x: 1, y: 1 }) as QuadratStand;
  assert.match(quadratspiel.zug(s, 1, { x: 1, y: 1 }) as string, /Punkt des Gegners/);
  s = quadratspiel.zug(s, 1, { x: 2, y: 2 }) as QuadratStand;
  assert.match(quadratspiel.zug(s, 0, { x: 1, y: 1 }) as string, /dein Punkt/);
});

test("Schräge Quadrate: Stufe 3 schlägt Stufe 1 meistens", () => {
  const rnd = zufall(9);
  for (const v of ["gerade", "schraeg", "gross"]) {
    let siege = 0;
    const n = 100;
    for (let i = 0; i < n; i++) if (spiele(quadratspiel, v, [1, 3], (i % 2) as Sitz, rnd).sieger === 1) siege++;
    assert.ok(siege > n * 0.75, `${v}: Stufe 3 gewann nur ${siege} von ${n}`);
  }
});

test("Teilerjagd bis 14: „immer die größte mögliche Zahl“ reicht nicht, auch nicht als Anfänger", () => {
  const rnd = zufall(17);
  for (const stufe of [1, 2, 3] as GegnerStufe[]) {
    let siege = 0;
    const n = 200;
    for (let i = 0; i < n; i++) {
      let st: TeilerStand = teilerjagd.start("bis14", rnd, 0);
      while (teilerjagd.amZug(st) !== null) {
        const s = teilerjagd.amZug(st) as Sitz;
        const nimm = s === 0 ? Math.max(...zugMoeglich(st)) : teilerjagd.appZug(st, 1, stufe, rnd).nimm;
        st = teilerjagd.zug(st, s, { nimm }) as TeilerStand;
      }
      if (st.sieger === 0) siege++;
    }
    assert.ok(siege < n * 0.7, `Stufe ${stufe}: die größte Zahl gewann ${siege} von ${n}`);
  }
});

test("Teilerjagd: wer anfängt und immer „Zahl minus Teiler“ am größten wählt, schlägt auch Stufe 3", () => {
  const rnd = zufall(23);
  for (const variante of ["bis14", "bis18", "bis30"]) {
    let siege = 0;
    for (let i = 0; i < 40; i++) {
      let st: TeilerStand = teilerjagd.start(variante, rnd, 0);
      while (teilerjagd.amZug(st) !== null) {
        const s = teilerjagd.amZug(st) as Sitz;
        const gewinn = (n: number) => n - echteTeiler(n).filter((d) => st.besitz[d] === null).reduce((a, b) => a + b, 0);
        const nimm = s === 0 ? zugMoeglich(st).reduce((a, b) => (gewinn(b) >= gewinn(a) ? b : a)) : teilerjagd.appZug(st, 1, 3, rnd).nimm;
        st = teilerjagd.zug(st, s, { nimm }) as TeilerStand;
      }
      if (st.sieger === 0) siege++;
    }
    assert.ok(siege >= 36, `${variante}: nur ${siege} von 40`);
  }
});
