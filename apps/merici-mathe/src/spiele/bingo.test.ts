// Logik-Test der Bingo-Spiele: jede Stufe erzeugt über 200 Startwerte gültige Karten (eindeutiges Ergebnisfeld je Aufgabe,
// typischer Ablenker je Aufgabe, erfüllbar, keine Gedankenstriche) und jede Reihenfolge der Aufgaben erreicht das Ziel.
import test from "node:test";
import assert from "node:assert/strict";
import { aufgabenBisZiel, aufgabenFolge, besterZug, freiePassende, gegnerKarte, gegnerZug, neueKugeln, pruefeKarte, richtigeIds, volleReihen, type BingoAufgabe, type BingoKarte, type Gegner } from "./bingo";
import { bruchKarte } from "./bruch-bingo";
import { denkanstoss, einkaeufe, erklaerung, kasse, kosten, loesung, werbezahl, PLAN, TIPP_RUNDE } from "./prozent-bingo";
import { teilerKarte, erfuellt, gibtZahl, hinweisText, type Bed } from "./teiler-bingo";
import { zufall } from "./ui/runden";

const SPIELE = { teiler: teilerKarte, bruch: bruchKarte } as const;
const RUDI: Record<1 | 2 | 3, Gegner> = { 1: { patzer: 0.45, klug: false }, 2: { patzer: 0.35, klug: false }, 3: { patzer: 0.3, klug: true } };

function pruefe(karte: BingoKarte, rnd: () => number, was: string) {
  assert.deepEqual(pruefeKarte(karte), [], was);
  const n = karte.groesse * karte.groesse;
  assert.equal(karte.felder.length, n, was);
  assert.ok(karte.aufgaben.length < n, `${was}: es braucht Ablenker`);
  assert.ok(karte.nieten.length >= 2, `${was}: es braucht Nieten`);
  const nieten = new Set(karte.nieten);
  for (const a of [...karte.aufgaben, ...karte.nieten]) {
    assert.equal(karte.felder.filter((f) => f.id === a.ziel).length, nieten.has(a) ? 0 : 1, `${was}: Felder für „${a.text}“`);
    if (nieten.has(a)) assert.ok(karte.felder.every((f) => !richtigeIds(a).includes(f.id)));
    // jedes falsche Feld bekommt einen Satz, der nie das richtige Feld verrät
    const ziel = karte.felder.find((f) => f.id === a.ziel) ?? { id: "", anzeige: "" };
    for (const f of karte.felder) {
      if (richtigeIds(a).includes(f.id)) continue;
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
        for (const tid of a.typisch) {
          const id = tid.split("~")[0];
          const h = a.hinweise[tid];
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

test("Teiler-Bingo: genau die passenden Zahlen sind richtig, die Prüfliste stimmt", () => {
  let mehrfach = 0;
  for (let seed = 1; seed <= 150; seed++) {
    const karte = teilerKarte(((seed % 3) + 1) as 1 | 2 | 3, zufall(seed));
    for (const a of karte.aufgaben) {
      if (richtigeIds(a).length > 1) mehrfach++;
      for (const f of karte.felder) {
        const liste = a.pruefung![f.id];
        assert.equal(!liste, richtigeIds(a).includes(f.id), `${a.text} ${f.id}`);
        if (liste) assert.ok(liste.some((z) => !z.ok));
        else assert.match(a.lobJe![f.id], /passt\./);
      }
    }
  }
  assert.ok(mehrfach > 200, `Wahlmöglichkeiten: ${mehrfach}`);
});

// Auch Nieten müssen von irgendeiner Zahl erfüllt werden, nur eben von keiner auf der Karte
test("Teiler-Bingo: kein Hinweis ist unerfüllbar", () => {
  assert.ok(!gibtZahl([{ art: "teilbar", k: 4 }, { art: "teilbar", k: 6 }, { art: "nicht", k: 12 }], 1, 9999));
  assert.ok(!gibtZahl([{ art: "teilbar", k: 2 }, { art: "teilbar", k: 5 }, { art: "nicht", k: 10 }], 1, 9999));
  for (const stufe of [1, 2, 3] as const) for (let seed = 1; seed <= 500; seed++) {
    const karte = teilerKarte(stufe, zufall(seed * 41));
    for (const a of karte.nieten) {
      const bed: Bed[] = a.chips!.map((c) => {
        const t = c.text.match(/durch (\d+): (ja|nein)/);
        if (t) return { art: t[2] === "ja" ? "teilbar" : "nicht", k: Number(t[1]) };
        const q = c.text.match(/Quersumme (\d+)/);
        return q ? { art: "quersumme", q: Number(q[1]) } : { art: "stellen", s: ["", "einstellig", "zweistellig", "dreistellig", "vierstellig"].indexOf(c.text) };
      });
      assert.ok(gibtZahl(bed, 1, 99999), `${stufe} ${seed}: ${a.text}`);
    }
  }
});

test("Bruch-Bingo: ein anders geschriebener Fehlerwert wird genannt", () => {
  let genannt = 0;
  for (const stufe of [2, 3] as const) for (let seed = 1; seed <= 200; seed++) {
    const karte = bruchKarte(stufe, zufall(seed * 31));
    for (const a of karte.aufgaben) {
      const [ad, bd] = [...a.text.matchAll(/\/(\d+)/g)].map((m) => Number(m[1]));
      for (const id of a.typisch) {
        if (!a.hinweise[id].includes("Der Nenner stimmt")) continue;
        const anzeige = karte.felder.find((f) => f.id === id)!.anzeige;
        const nenner = Number(anzeige.split("/")[1] ?? 1);
        if (nenner % ad === 0 && nenner % bd === 0) continue;
        assert.match(a.hinweise[id], /ist dasselbe wie/, `${a.text} ${anzeige}`);
        genannt++;
      }
    }
  }
  assert.ok(genannt > 100, `${genannt}`);
});

test("Schnäppchenjagd: Taschengeld reicht bei richtigem Einkauf, Kalle gibt genau einen Tipp", () => {
  let daneben = 0, spiele = 0;
  for (const stufe of [1, 2, 3] as const) for (let seed = 1; seed <= 300; seed++) {
    const liste = einkaeufe(stufe, zufall(seed * 29));
    const k = kasse(liste, 90);
    assert.equal(k.start - liste.reduce((s, r) => s + kosten(r), 0) - 90, k.spielraum);
    assert.ok(k.trinkgeld >= 15 && k.trinkgeld * 5 <= k.spielraum, `${k.trinkgeld} ${k.spielraum}`);
    liste.forEach((r, i) => {
      assert.equal(r.art === "vergleich" && r.tipp !== undefined, i === TIPP_RUNDE[stufe]);
      if (r.art !== "vergleich") return;
      for (let j = 0; j < 3; j++) assert.ok(kosten(r, j) - kosten(r) < k.spielraum, "ein Fehlkauf allein beendet das Spiel nicht");
      if (r.tipp !== undefined) { spiele++; if (r.tipp !== r.bester) daneben++; }
    });
  }
  assert.ok(daneben / spiele > 0.65 && daneben / spiele < 0.85, `${daneben / spiele}`);
});

test("Bruch-Bingo: Zwillingsfelder haben denselben Wert in anderer Schreibweise", () => {
  const wert = (t: string) => {
    const teile = t.split(" ");
    const [n, d = 1] = teile[teile.length - 1].split("/").map(Number);
    return n / d + (teile.length > 1 ? Number(teile[0]) : 0);
  };
  for (const stufe of [1, 2, 3] as const) for (let seed = 1; seed <= 100; seed++) {
    const karte = bruchKarte(stufe, zufall(seed * 13));
    const zw = karte.felder.filter((f) => f.id.includes("~"));
    assert.equal(zw.length, stufe === 3 ? 2 : 1);
    for (const z of zw) {
      const a = karte.aufgaben.find((x) => x.auch?.includes(z.id))!;
      assert.ok(a, z.id);
      assert.ok(Math.abs(wert(z.anzeige) - wert(karte.felder.find((f) => f.id === a.ziel)!.anzeige)) < 1e-9);
    }
  }
});

// Ganze Partien: Wer richtig rechnet und klug stempelt, gewinnt fast immer gegen Rudi, und jede Partie endet.
test("Bingo-Duell: gegen Rudi fast immer zu gewinnen", () => {
  for (const [name, bauen] of Object.entries(SPIELE)) for (const stufe of [1, 2, 3] as const) {
    let siege = 0;
    const spiele = 200;
    for (let seed = 1; seed <= spiele; seed++) {
      const rnd = zufall(seed * 101);
      const karte = bauen(stufe, rnd);
      const rudiFelder = gegnerKarte(karte, rnd);
      let kugeln: BingoAufgabe[] = aufgabenFolge(karte, rnd);
      const ich = new Set<number>(), er = new Set<number>();
      let ende = false;
      for (let k = 0; k < 120 && !ende; k++) {
        if (k >= kugeln.length) kugeln = [...kugeln, ...neueKugeln(karte, ich, rnd)];
        const a = kugeln[k];
        const frei = freiePassende(karte.felder, a, ich);
        if (frei.length) ich.add(besterZug(karte.groesse, ich, frei, karte.reihen));
        if (volleReihen(ich, karte.groesse).length >= karte.reihen) { siege++; ende = true; break; }
        const z = gegnerZug(rudiFelder, karte, a, er, RUDI[stufe], rnd);
        if (z !== null) er.add(z);
        if (volleReihen(er, karte.groesse).length >= karte.reihen) ende = true;
      }
      assert.ok(ende, `${name} ${stufe} ${seed}: Partie endet nicht`);
    }
    console.log(name, stufe, "Siege", siege / spiele);
    assert.ok(siege / spiele > 0.75, `${name} ${stufe}: ${siege}/${spiele}`);
  }
});

test("Schnäppchenjagd: weder Preisschild noch Reihenfolge verraten die Lösung", () => {
  for (const stufe of [1, 2, 3] as const) {
    let vergleiche = 0, kleinster = 0, groesstes = 0;
    const erstes = [0, 0];
    for (let seed = 1; seed <= 1500; seed++) {
      const liste = einkaeufe(stufe, zufall(seed * 23));
      for (const r of liste) {
        if (r.art !== "vergleich") continue;
        vergleiche++;
        if (r.angebote[r.bester].alt === Math.min(...r.angebote.map((a) => a.alt))) kleinster++;
        if (werbezahl(r.angebote[r.bester]) >= Math.max(...r.angebote.map(werbezahl))) groesstes++;
      }
      const c = liste.find((r) => r.art === "check");
      if (c?.art === "check") erstes[c.wahr === c.behauptet ? 0 : 1]++;
    }
    console.log("schnäppchen", stufe, "kleinster alter Preis gewinnt", kleinster / vergleiche, "größtes Schild gewinnt", groesstes / vergleiche, "erstes Schild ehrlich/gelogen", erstes);
    assert.ok(kleinster / vergleiche > 0.1 && kleinster / vergleiche < 0.4);
    assert.ok(groesstes / vergleiche > 0.1 && groesstes / vergleiche < 0.35);
    assert.ok(erstes[0] > 450 && erstes[1] > 450, `${erstes}`);
  }
});

test("Schnäppchenjagd: eindeutige Angebote, ganze Preise, Hinweise ohne Lösung", () => {
  for (const stufe of [1, 2, 3] as const) for (let seed = 1; seed <= 300; seed++) {
    const liste = einkaeufe(stufe, zufall(seed * 17));
    assert.equal(liste.length, PLAN[stufe].length);
    for (const r of liste) {
      const l = loesung(r);
      assert.ok(Number.isInteger(l) && l > 0 && l < 10000, `${l}`);
      if (r.art === "vergleich") {
        const preise = r.angebote.map((a) => a.preis);
        assert.equal(new Set(preise).size, 3);
        assert.equal(preise[r.bester], Math.min(...preise));
        const alte = r.angebote.map((a) => a.alt);
        assert.ok(Math.max(...alte) <= Math.min(...alte) * 1.35, `Preise zu weit auseinander: ${alte}`);
        for (const a of r.angebote) {
          const soll = a.art === "euro" ? a.alt - a.euro : (a.alt * (100 - a.p) * (100 - a.p2)) / 10000;
          assert.ok(Math.abs(a.preis - soll) < 1e-9);
        }
      } else if (r.art === "check") assert.ok(Math.abs((r.alt * (100 - r.wahr)) / 100 - r.neu) < 1e-9);
      else assert.ok(Math.abs((r.alt * (100 + (r.hoch ? r.p : -r.p))) / 100 - r.neu) < 1e-9);
      assert.ok(!/—|\s–\s/.test(erklaerung(r)));
      for (const x of [l + 1, l - 1, l * 2, 1, 7, r.art === "vorher" ? r.neu : 100 - l]) {
        if (x === l) continue;
        const h = denkanstoss(r, x);
        assert.ok(h.length > 10 && h.length < 200 && !/—|\s–\s/.test(h), h);
      }
    }
  }
});
