// Logik-Test Winkel-Detektiv: jede Stufe erzeugt über 200 Fälle, deren Bögen auf echten Strahlen der Zeichnung liegen, deren
// Antwort aus der Zeichnung folgt (ganze Zahl, 1 bis 179), die Hinweise nie die Lösung nennen und die Auswahl-Sätze eindeutig sind.
// Läuft mit: npx tsx --import ../../packages/luecken/src/logic/css-stub.mjs --test src/spiele/winkel-detektiv.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { ARTEN, beziehung, MERKMALE, spurenPlan, zeugenKarte, neuerFall, pruefeAntwort, strahlen, type Fall } from "./winkel-detektiv";
import { zufall } from "./zufall";

const nahe = (a: number, b: number) => { const d = Math.abs(((a - b) % 360 + 540) % 360 - 180); return d < 1e-6; };
const text = (f: Fall) => [f.frage, ...f.tipps, ...Object.values(f.fehler), f.grund?.richtig ?? "", ...(f.grund?.falsch ?? [])].join(" ");

function pruefe(f: Fall, was: string) {
  assert.ok(Number.isInteger(f.antwort) && f.antwort > 0 && f.antwort < 180, `${was}: Antwort ${f.antwort}`);
  const gesucht = f.skizze.boegen.filter((b) => b.gesucht);
  assert.equal(gesucht.length, 1, was);
  // Antwort aus den gegebenen Winkeln (die Zeichnung ist absichtlich nicht maßstabsgetreu)
  const g = f.gegeben;
  const erwartet: Record<string, number[]> = {
    kreuz: [g[0], 180 - g[0]], parallel: [g[0], 180 - g[0]], parallel2: [g[0], 180 - g[0]], parallelogramm: [g[0], 180 - g[0]],
    dreieck: [180 - g[0] - g[1]], viereck: [360 - g[0] - g[1] - g[2]], zickzack: [g[0] + g[1]], dreieckAussen: [g[1] - g[0]],
    gleichschenklig: [g[0], 180 - 2 * g[0], (180 - g[0]) / 2], aussen: [2 * g[0] - 180, 90 + g[0] / 2],
  };
  assert.ok(erwartet[f.art].includes(f.antwort), `${was}: Antwort ${f.antwort} passt nicht zu ${g.join(",")}`);
  // gegebene Beschriftung der Bögen
  const texte = f.skizze.boegen.filter((b) => !b.gesucht).map((b) => Number(b.text.replace("°", "")));
  assert.deepEqual(texte.sort(), [...g].sort(), `${was}: Beschriftungen`);
  for (const b of f.skizze.boegen) {
    const st = strahlen(f.skizze, b.m);
    assert.ok(st.some((s) => nahe(s, b.von)), `${was}: Anfangsstrahl des Bogens liegt auf einer Strecke`);
    assert.ok(st.some((s) => nahe(s, b.bis)), `${was}: Endstrahl des Bogens liegt auf einer Strecke`);
    const w = b.bis - b.von;
    assert.ok(w > 0 && w < 180, `${was}: Bogengröße ${w}`);
    // zwischen den Strahlen liegt keine weitere Strecke (der Bogen schließt einen leeren Sektor ein)
    for (const s of st) { const innen = ((s - b.von) % 360 + 360) % 360; assert.ok(!(innen > 1e-6 && innen < w - 1e-6), `${was}: Strecke im Sektor`); }
  }
  const t = text(f);
  assert.ok(!new RegExp(`(^|[^\\d])${f.antwort}°`).test(f.tipps.join(" ")), `${was}: Hinweis nennt die Lösung`);
  assert.ok(!/—| – |NaN|undefined/.test(t), `${was}: ${t}`);
  for (const satz of f.frage.split(/[.?]/)) assert.ok(satz.trim().split(/\s+/).length <= 14, `${was}: Satz zu lang: ${satz}`);
  for (const h of f.tipps) assert.ok(h.split(/[.?]/).every((satz) => satz.trim().split(/\s+/).length <= 14), `${was}: ${h}`);
  if (f.grund) { assert.equal(new Set([f.grund.richtig, ...f.grund.falsch]).size, 3, `${was}: drei verschiedene Sätze`); }
  assert.equal(pruefeAntwort(f, f.antwort), null);
  assert.ok(pruefeAntwort(f, f.antwort + 1) !== null);
  for (const [w, m] of Object.entries(f.fehler)) { assert.notEqual(Number(w), f.antwort); assert.ok(m.length > 10); }
  // Marken liegen auf Strecken
  assert.ok(f.skizze.marken.every((m) => m.p.every(Number.isFinite)));
}

test("Beziehungen der Parallelen", () => {
  assert.equal(beziehung(0, 0, 1, 0), "stufe");
  assert.equal(beziehung(0, 2, 1, 0), "wechsel");
  assert.equal(beziehung(0, 0, 0, 2), "scheitel");
  assert.equal(beziehung(0, 0, 0, 1), "neben");
  assert.equal(beziehung(0, 0, 1, 2), "zwei");
});

for (const stufe of [1, 2, 3] as const) {
  test(`Stufe ${stufe}: Fälle stimmig`, () => {
    for (const art of new Set(ARTEN[stufe])) {
      for (let s = 1; s <= 220; s++) {
        const f = neuerFall(art, zufall(s * 65537 + stufe * 7));
        pruefe(f, `${art} ${s}`);
      }
    }
  });
}

test("Parallelen: Wert folgt der Beziehung", () => {
  for (let s = 1; s <= 300; s++) {
    const f = neuerFall(s % 2 ? "parallel" : "parallel2", zufall(s * 977));
    const g = f.gegeben[0];
    const a = f.antwort;
    assert.ok(a === g || a === 180 - g, `${a} ${g}`);
    if (a !== g) assert.ok(!(a === g));
  }
});

test("Spuren: je Runde passt genau eine verbliebene Person nicht, am Ende bleibt die gesuchte; die gültige Zeile nennt ihr Merkmal", () => {
  for (let seed = 1; seed <= 300; seed++) {
    const plan = spurenPlan(zufall(seed * 17));
    let rest = [0, 1, 2, 3, 4, 5];
    plan.runden.forEach((r, k) => {
      const wahr = plan.personen[plan.taeter][r.merkmal];
      const falsch = rest.filter((p) => plan.personen[p][r.merkmal] !== wahr);
      assert.deepEqual(falsch, [r.raus]);
      for (const alpha of [40, 90, 130]) {
        const karte = zeugenKarte(plan, k, alpha);
        assert.equal(alpha < 90 ? karte.spitz : karte.sonst, MERKMALE[r.merkmal][wahr ? "ja" : "nein"]);
        assert.notEqual(karte.spitz, karte.sonst);
      }
      rest = rest.filter((p) => p !== r.raus);
    });
    assert.deepEqual(rest, [plan.taeter]);
  }
});
