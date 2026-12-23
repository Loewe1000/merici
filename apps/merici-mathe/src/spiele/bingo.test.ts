// Logik-Test der Bingo-Spiele: jede Stufe erzeugt über 200 Startwerte gültige Karten (eindeutiges Ergebnisfeld je Aufgabe,
// typischer Ablenker je Aufgabe, erfüllbar, keine Gedankenstriche) und jede Reihenfolge der Aufgaben erreicht das Ziel.
import test from "node:test";
import assert from "node:assert/strict";
import { aufgabenBisZiel, aufgabenFolge, pruefeKarte, volleReihen, type BingoKarte } from "./bingo";
import { bruchKarte } from "./bruch-bingo";
import { prozentKarte } from "./prozent-bingo";
import { teilerKarte, erfuellt, hinweisText, type Bed } from "./teiler-bingo";
import { zufall } from "./ui/runden";

const SPIELE = { teiler: teilerKarte, bruch: bruchKarte, prozent: prozentKarte } as const;

function pruefe(karte: BingoKarte, rnd: () => number, was: string) {
  assert.deepEqual(pruefeKarte(karte), [], was);
  const n = karte.groesse * karte.groesse;
  assert.equal(karte.felder.length, n, was);
  assert.ok(karte.aufgaben.length < n, `${was}: es braucht Ablenker`);
  assert.ok(karte.nieten.length >= 2, `${was}: es braucht Nieten`);
  const nieten = new Set(karte.nieten);
  for (const a of [...karte.aufgaben, ...karte.nieten]) {
    assert.equal(karte.felder.filter((f) => f.id === a.ziel).length, nieten.has(a) ? 0 : 1, `${was}: Felder für „${a.text}“`);
    // jedes falsche Feld bekommt einen Satz, der nie das richtige Feld verrät
    const ziel = karte.felder.find((f) => f.id === a.ziel) ?? { id: "", anzeige: "" };
    for (const f of karte.felder) {
      if (f.id === a.ziel) continue;
      const h = a.hinweise[f.id] ?? a.allgemein;
      assert.ok(h.length > 5 && h.length < 220, `${was}: Hinweis „${h}“`);
      const lsg = ziel.anzeige.replace(" ", " ");
      const vorkommen = [...h.matchAll(new RegExp(lsg.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&") + "(?![\\p{L}\\d])", "gu"))].some((m) => !/[\d,]/.test(h[(m.index ?? 0) - 1] ?? " "));
      assert.ok(lsg.length < 3 || !vorkommen, `${was}: Hinweis nennt die Lösung: ${h}`);
    }
    assert.ok(a.text.split(/\s+/).length <= 22, `${was}: Aufgabe zu lang: ${a.text}`);
  }
  for (let i = 0; i < 3; i++) {
    const folge = aufgabenFolge(karte, rnd);
    assert.ok(Number.isFinite(aufgabenBisZiel(karte, folge)), `${was}: Ziel in jeder Reihenfolge erreichbar`);
  }
  const alle = new Set(karte.felder.flatMap((f, i) => (karte.aufgaben.some((a) => a.ziel === f.id) ? [i] : [])));
  assert.ok(volleReihen(alle, karte.groesse).length >= karte.reihen);
}

for (const [name, bauen] of Object.entries(SPIELE)) {
  for (const stufe of [1, 2, 3] as const) {
    test(`${name}-bingo Stufe ${stufe}: 200 Startwerte gültig`, () => {
      const gesehen = new Set<string>();
      for (let seed = 1; seed <= 200; seed++) {
        const rnd = zufall(seed * 7919);
        const karte = bauen(stufe, rnd);
        pruefe(karte, rnd, `${name} ${stufe} Startwert ${seed}`);
        gesehen.add(karte.aufgaben.map((a) => a.text).sort().join("|"));
      }
      assert.ok(gesehen.size > 100, `genug Abwechslung (${gesehen.size} verschiedene Karten)`);
    });
  }
}

test("Teiler-Bingo: Hinweise stimmen mit der Prüfung überein", () => {
  for (let seed = 1; seed <= 200; seed++) {
    const rnd = zufall(seed);
    const karte = teilerKarte(((seed % 3) + 1) as 1 | 2 | 3, rnd);
    for (const a of karte.aufgaben) {
      assert.match(a.text, /^Gesucht ist eine /);
      for (const satz of a.text.split(/(?<=\.)\s/)) assert.ok(satz.split(/\s+/).length <= 12, `Satz zu lang: ${satz}`);
    }
  }
  const b: Bed[] = [{ art: "teilbar", k: 3 }, { art: "teilbar", k: 4 }];
  assert.equal(hinweisText({ bed: b }), "Gesucht ist eine Zahl. Sie ist durch 3 und durch 4 teilbar.");
  // jede Verneinung steht für sich
  const nicht = (...ks: number[]): Bed[] => ks.map((k) => ({ art: "nicht", k }));
  assert.equal(hinweisText({ bed: nicht(2) }), "Gesucht ist eine Zahl. Sie ist nicht durch 2 teilbar.");
  assert.equal(hinweisText({ bed: nicht(2, 5) }), "Gesucht ist eine Zahl. Sie ist weder durch 2 noch durch 5 teilbar.");
  assert.equal(hinweisText({ bed: nicht(2, 5, 9) }), "Gesucht ist eine Zahl. Sie ist weder durch 2 noch durch 5 noch durch 9 teilbar.");
  assert.equal(hinweisText({ bed: [b[0], ...nicht(2, 5)] }), "Gesucht ist eine Zahl. Sie ist durch 3 teilbar. Sie ist aber weder durch 2 noch durch 5 teilbar.");
  assert.ok(erfuellt(b[0], 12) && erfuellt(b[1], 12) && !erfuellt(b[1], 18));
});

// Hinweise gegen die tatsächliche Rechnung prüfen: Jeder Satz, der etwas über Plus/Minus, Nenner oder Erweitern behauptet,
// muss für das Feld, an dem er steht, wahr sein.
test("Bruch-Bingo: Hinweise stimmen mit der Rechnung überein", () => {
  const ggt = (a: number, b: number): number => (b === 0 ? a : ggt(b, a % b));
  const kuerze = (n: number, d: number) => { const g = ggt(Math.abs(n), d); return `${n / g}/${d / g}`; };
  let geprueft = 0;
  for (const stufe of [1, 2, 3] as const) {
    for (let seed = 1; seed <= 200; seed++) {
      const karte = bruchKarte(stufe, zufall(seed * 31));
      for (const a of karte.aufgaben) {
        const m = a.text.match(/^(\d+)\/(\d+) (\+|−) (\d+)\/(\d+)$/)!;
        const [an, ad, bn, bd] = [m[1], m[2], m[4], m[5]].map(Number);
        const plus = m[3] === "+";
        const kd = (ad / ggt(ad, bd)) * bd;
        const wa = an * (kd / ad), wb = bn * (kd / bd);
        const wert = (n: number, d: number) => kuerze(n, d);
        for (const id of a.typisch) {
          const h = a.hinweise[id];
          geprueft++;
          if (h.includes("passt zu einem Minus")) { assert.ok(plus, h); assert.equal(id, wert(Math.abs(wa - wb), kd), `${a.text}: ${h}`); }
          else if (h.includes("passt zu einem Plus")) { assert.ok(!plus, h); assert.equal(id, wert(wa + wb, kd), `${a.text}: ${h}`); }
          else if (h.includes("Zähler addiert, obwohl ein Minus")) { assert.ok(!plus, h); assert.equal(id, wert(an + bn, kd), `${a.text}: ${h}`); }
          else if (h.includes("nur addiert") || h.includes("nur subtrahiert")) {
            assert.equal(h.includes("nur addiert"), plus, `${a.text}: ${h}`);
            assert.equal(id, wert(plus ? an + bn : an - bn, kd), `${a.text}: ${h}`);
            if (h.includes("beider Brüche")) assert.ok(ad !== kd && bd !== kd, `${a.text}: ${h}`);
            else {
              const mm = h.match(/Zähler von (\d+)\/(\d+) mit/)!;
              assert.ok(mm, h);
              const [n1, d1] = [Number(mm[1]), Number(mm[2])];
              assert.ok((n1 === an && d1 === ad && ad !== kd && bd === kd) || (n1 === bn && d1 === bd && bd !== kd && ad === kd), `${a.text}: ${h}`);
            }
          }
          else if (h.includes("Nenner dürfen nicht einfach")) assert.equal(id, wert(plus ? an + bn : an - bn, plus ? ad + bd : ad - bd), `${a.text}: ${h}`);
          else if (h.includes("nicht mitaddiert")) { assert.ok(plus && ad === bd); assert.equal(id, wert(an + bn, ad + bd)); }
          else if (h.includes("nicht multipliziert")) { assert.equal(id, wert(an * bn, ad)); }
          else if (h.includes("Nenner multipliziert")) { assert.ok(plus); assert.equal(id, wert(an + bn, ad * bd)); }
          else if (h.includes("nicht verändert")) { assert.ok(!plus && ad === bd); assert.equal(id, wert(an - bn, 2 * ad)); }
          else if (h.includes("Ganzen mitgezählt")) assert.match(id, /^\d+\/\d+$/);
          else assert.fail(`Hinweis ohne Prüfung: ${h}`);
        }
      }
    }
  }
  assert.ok(geprueft > 1000);
});

// Die Reihe steht nicht vorher fest: Es gibt mindestens eine mögliche Reihe mehr als verlangt, und die Zahl der
// gezogenen Aufgaben bis zum Bingo schwankt.
test("Bingo: welche Reihe zuerst voll wird, ist offen", () => {
  for (const [name, bauen] of Object.entries(SPIELE)) {
    for (const stufe of [1, 2, 3] as const) {
      const zuege = new Set<number>();
      for (let seed = 1; seed <= 100; seed++) {
        const rnd = zufall(seed);
        const karte = bauen(stufe, rnd);
        const alle = new Set(karte.felder.flatMap((f, i) => (karte.aufgaben.some((a) => a.ziel === f.id) ? [i] : [])));
        assert.ok(volleReihen(alle, karte.groesse).length > karte.reihen, `${name} ${stufe}: nur eine Gewinnmöglichkeit`);
        zuege.add(aufgabenBisZiel(karte, aufgabenFolge(karte, rnd)));
      }
      assert.ok(zuege.size >= 4, `${name} ${stufe}: ${[...zuege]}`);
    }
  }
});
