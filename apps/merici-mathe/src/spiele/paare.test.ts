// Memory-Bausteine: Spielregeln und die drei Erzeuger (Bruch-, Darstellungs-, Gleichungs-Memory).
// Läuft mit: npx tsx --test src/spiele/paare.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { decke, deckeZu, mindestPunkte, neuerStand, punkteStern, punkteTurm, ZUG_MAX, type Karte, type PaareAufgabe, type Stand } from "./paare";
import { zufall as zufall0 } from "./zufall";
import { bruchMemory } from "./paare-bruch";
import { gleichungsMemory } from "./paare-gleichung";
import { zuordnungsMemory } from "./paare-zuordnung";

const STUFEN = [1, 2, 3] as const;
const ERZEUGER: Record<string, (s: 1 | 2 | 3, r: () => number) => PaareAufgabe> = { bruch: bruchMemory, zuordnung: zuordnungsMemory, gleichung: gleichungsMemory };
const SOLL: Record<string, Record<number, [number, number]>> = {
  bruch: { 1: [6, 2], 2: [8, 2], 3: [5, 4] },
  zuordnung: { 1: [4, 4], 2: [4, 4], 3: [5, 4] },
  gleichung: { 1: [4, 4], 2: [4, 4], 3: [5, 4] },
};

const alleTexte = (a: PaareAufgabe) => {
  const t: string[] = a.trophaeen.flatMap((x) => [x.zeile, ...(x.himmel ? [x.himmel.geschichte] : [])]);
  for (const k of a.karten) { t.push(k.label); if (k.inhalt.art === "text") t.push(k.inhalt.text); }
  for (let g = 0; g < a.gruppen; g++) t.push(a.gefunden(g));
  return t;
};
const gut = (s: string) => assert.ok(s.length > 0 && !/undefined|NaN|Infinity|—| – |\[object/.test(s), `Text unbrauchbar: ${s}`);

/** Spieler mit perfektem Gedächtnis: deckt je Gruppe alle Karten nacheinander auf */
function perfekt(a: PaareAufgabe) {
  let s: Stand = neuerStand();
  for (let g = 0; g < a.gruppen; g++) {
    for (const k of a.karten.filter((x) => x.gruppe === g)) s = decke(a, s, k.id).stand;
  }
  return s;
}

for (const [name, erzeuge] of Object.entries(ERZEUGER)) {
  for (const stufe of STUFEN) {
    test(`${name} Stufe ${stufe}: 250 Starts, vollständige, eindeutige Runden`, () => {
      for (let seed = 1; seed <= 250; seed++) {
        const a = erzeuge(stufe, zufall0(seed));
        const [gruppen, groesse] = SOLL[name][stufe];
        assert.equal(a.gruppen, gruppen);
        assert.equal(a.groesse, groesse);
        assert.equal(a.karten.length, gruppen * groesse);
        assert.equal(new Set(a.schluessel).size, gruppen, "zwei Gruppen mit gleicher Sache");
        a.karten.forEach((k, i) => assert.equal(k.id, i));
        for (let g = 0; g < gruppen; g++) {
          const ks = a.karten.filter((k) => k.gruppe === g);
          assert.equal(ks.length, groesse);
          assert.equal(new Set(ks.map((k) => k.sorte)).size, groesse, "zwei gleiche Darstellungen in einer Gruppe");
        }
        // keine zwei gleichen Karten im Stapel (sonst mehrdeutig)
        assert.equal(new Set(a.karten.map((k) => JSON.stringify(k.inhalt))).size, a.karten.length, "doppelte Karte");
        for (const t of alleTexte(a)) gut(t);
        // Rückmeldung für jedes Fehlpaar vorhanden und brauchbar
        for (const x of a.karten) for (const y of a.karten) if (x.gruppe !== y.gruppe) gut(a.warum(x, y));
        // perfektes Spiel: ohne Fehler geschafft
        const s = perfekt(a);
        assert.equal(s.fehler, 0);
        assert.equal(s.gefunden.length, gruppen);
      }
    });
  }
}

test("Regeln: Fehlpaar sperrt, deckeZu gibt frei, Quartett braucht vier", () => {
  const a = zuordnungsMemory(1, zufall0(7));
  const g0 = a.karten.filter((k) => k.gruppe === 0), g1 = a.karten.filter((k) => k.gruppe === 1);
  let s = neuerStand();
  s = decke(a, s, g0[0].id).stand;
  s = decke(a, s, g0[1].id).stand;
  assert.deepEqual(s.offen, [g0[0].id, g0[1].id]);
  const r = decke(a, s, g1[0].id);
  assert.equal(r.folge.art, "fehl");
  // neue Karte: Erkunden, kostet kein Herz
  assert.equal(r.stand.fehler, 0);
  assert.equal(r.stand.sperre, true);
  // während der Sperre geht nichts
  assert.equal(decke(a, r.stand, g0[2].id).folge.art, "ignoriert");
  s = deckeZu(r.stand);
  assert.deepEqual(s.offen, []);
  assert.equal(s.sperre, false);
  // dieselbe falsche Karte noch einmal (schon offen gewesen): kostet ein Herz
  const nochmal = decke(a, decke(a, s, g0[0].id).stand, g1[0].id);
  assert.equal(nochmal.folge.art === "fehl" && nochmal.folge.zaehlt, true);
  assert.equal(nochmal.stand.fehler, 1);
  // dieselbe Karte zweimal: ignoriert
  s = decke(a, s, g0[0].id).stand;
  assert.equal(decke(a, s, g0[0].id).folge.art, "ignoriert");
  for (const k of g0.slice(1, 3)) s = decke(a, s, k.id).stand;
  const letzte = decke(a, s, g0[3].id);
  assert.equal(letzte.folge.art, "gruppe");
  assert.deepEqual(letzte.stand.gefunden, [0]);
  // gefundene Karten bleiben liegen
  assert.equal(decke(a, letzte.stand, g0[0].id).folge.art, "ignoriert");
});

test("Herz: war die passende Karte dieser Art schon offen, kostet auch eine neue falsche Karte eines", () => {
  const a = zuordnungsMemory(1, zufall0(7));
  const g0 = a.karten.filter((k) => k.gruppe === 0), passend = g0[1];
  const falsch = a.karten.find((k) => k.gruppe === 1 && k.sorte === passend.sorte)!;
  // passende Karte einmal ansehen und wieder zudecken (das kostet nichts)
  let s = decke(a, neuerStand(), passend.id).stand;
  s = deckeZu(s);
  const r = decke(a, decke(a, s, g0[0].id).stand, falsch.id);
  assert.equal(r.folge.art === "fehl" && r.folge.zaehlt && r.folge.neu, true);
  assert.equal(r.stand.fehler, 1);
});

test("Rateversuche: Zählung bleibt stimmig (Zufallsspieler)", () => {
  for (const [name, erzeuge] of Object.entries(ERZEUGER)) for (const stufe of STUFEN) {
    const a = erzeuge(stufe, zufall0(3));
    const r = zufall0(11);
    let s = neuerStand();
    let fehl = 0;
    for (let z = 0; z < 3000; z++) {
      if (s.sperre) { s = deckeZu(s); continue; }
      const { stand, folge } = decke(a, s, Math.floor(r() * a.karten.length));
      if (folge.art === "fehl" && folge.zaehlt) fehl++;
      s = stand;
      assert.ok(s.sperre || s.offen.length < a.groesse, `${name} ${stufe}: zu viele offene Karten`);
    }
    assert.equal(s.fehler, fehl);
    assert.ok(s.gefunden.length <= a.gruppen);
  }
});

// ---- Inhalt stimmt (jede Darstellung einer Gruppe meint dieselbe Sache) ----
const zahl = (s: string) => Number(s.replace("−", "-").replace(",", ".").replace(/ |\s|%|€/g, ""));

test("Bruch-Memory: Bruch, Dezimalzahl, Prozent und Bild einer Gruppe haben denselben Wert", () => {
  for (const stufe of STUFEN) for (let seed = 1; seed <= 100; seed++) {
    const a = bruchMemory(stufe, zufall0(seed));
    for (let g = 0; g < a.gruppen; g++) {
      const w: number[] = [];
      for (const k of a.karten.filter((x) => x.gruppe === g)) {
        if (k.inhalt.art === "bruchbild") w.push(k.inhalt.z / k.inhalt.n);
        else if (k.inhalt.art === "text") {
          const t = k.inhalt.text;
          const f = /\\frac\{(\d+)\}\{(\d+)\}/.exec(t);
          if (f) w.push(Number(f[1]) / Number(f[2]));
          else if (t.startsWith("$")) w.push(zahl(t.replace(/\$|\{|\}/g, "")));
          else w.push(zahl(t) / 100);
        }
      }
      assert.equal(w.length, a.groesse);
      for (const x of w) assert.ok(Math.abs(x - w[0]) < 1e-9, `Werte ${w.join(", ")}`);
    }
  }
});

test("Darstellungs-Memory: Tabelle, Graph und Term einer Gruppe gehören zur selben Zuordnung", () => {
  for (const stufe of STUFEN) for (let seed = 1; seed <= 100; seed++) {
    const a = zuordnungsMemory(stufe, zufall0(seed));
    for (let g = 0; g < a.gruppen; g++) {
      const [art, ks, bs] = a.schluessel[g].split(":");
      const k = Number(ks), b = Number(bs);
      const y = (x: number) => (art === "prop" ? k * x : art === "anti" ? k / x : k * x + b);
      for (const karte of a.karten.filter((c) => c.gruppe === g)) {
        const i = karte.inhalt;
        if (i.art === "tabelle") for (const [x, yy] of i.zeilen) assert.ok(Math.abs(zahl(yy) - y(zahl(x))) < 1e-9, `Tabelle ${x}|${yy}`);
        if (i.art === "graph") { assert.equal(i.kurve.typ, art); assert.equal(i.kurve.k, k); }
        if (karte.sorte === "term" && i.art === "text") {
          const t = i.text.replace(/\$|\{,\}/g, (m) => (m === "{,}" ? "." : ""));
          if (art === "prop") assert.ok(t.includes(`= ${k} \\cdot x`) || t.includes(`= ${k}`), t);
          if (art === "anti") assert.ok(t.includes(`{${k}}{x}`) || t.includes(`x \\cdot y = ${k}`), t);
        }
        if (karte.sorte === "text" && i.art === "text") {
          const zahlen = [...i.text.replace(/ €/g, "").matchAll(/\d+(?:,\d+)?/g)].map((m) => zahl(m[0]));
          const [n, w] = zahlen;
          if (art === "prop") assert.ok(Math.abs(w - k * n) < 1e-9, i.text);
          if (art === "anti") assert.ok(Math.abs(n * w - k) < 1e-9, i.text);
          if (art === "lin") assert.ok(zahlen.includes(b) && zahlen.includes(k), i.text);
        }
      }
    }
  }
});

/** TeX-Gleichung in einen JS-Ausdruck verwandeln: Seiten als Funktionen von x */
function seiten(tex: string): [(x: number) => number, (x: number) => number] {
  const js = tex.replace(/\$/g, "").replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, "(($1)/($2))").replace(/(\d)(x|\()/g, "$1*$2").replace(/\)\(/g, ")*(");
  const [l, r] = js.split("=");
  return [new Function("x", `return ${l};`) as (x: number) => number, new Function("x", `return ${r};`) as (x: number) => number];
}
function waage(st: { t: string; wert?: number; inhalt?: unknown[] }[], x: number): number {
  return st.reduce((s, p): number => s + (p.t === "x" ? x : p.t === "g" ? (p.wert as number) : waage(p.inhalt as never, x)), 0);
}

test("Gleichungs-Memory: Gleichung, Umformung und Waage haben genau die Lösung der Gruppe", () => {
  for (const stufe of STUFEN) for (let seed = 1; seed <= 150; seed++) {
    const a = gleichungsMemory(stufe, zufall0(seed));
    for (let g = 0; g < a.gruppen; g++) {
      const l = a.schluessel[g];
      const pruefe = (links: (x: number) => number, rechts: (x: number) => number) => {
        const diff = (x: number) => Math.abs(links(x) - rechts(x)) < 1e-9;
        if (l === "L:keine") for (const x of [-7, -1, 0, 2, 5, 11]) assert.ok(!diff(x), `keine Lösung, aber x = ${x} passt`);
        else if (l === "L:alle") for (const x of [-7, -1, 0, 2, 5, 11]) assert.ok(diff(x), `alle Zahlen, aber x = ${x} passt nicht`);
        else {
          const w = Number(l.slice(2));
          assert.ok(diff(w), `x = ${w} löst nicht (${l})`);
          for (const x of [w - 1, w + 1, w + 3]) assert.ok(!diff(x), `x = ${x} löst auch`);
        }
      };
      for (const k of a.karten.filter((c) => c.gruppe === g)) {
        if (k.sorte === "gleichung" || k.sorte === "schritt") { const [li, re] = seiten((k.inhalt as { text: string }).text); pruefe(li, re); }
        if (k.sorte === "waage" && k.inhalt.art === "waage") { const i = k.inhalt; pruefe((x) => waage(i.links, x), (x) => waage(i.rechts, x)); }
        if (k.sorte === "loesung" && k.inhalt.art === "text") {
          const t = k.inhalt.text;
          if (l === "L:keine") assert.ok(t.includes("\\{\\}"));
          else if (l === "L:alle") assert.ok(t.includes("mathbb{Q}"));
          else assert.ok(t.includes(l.slice(2)), t);
        }
      }
    }
  }
});

test("Rückmeldungen verraten das richtige Paar nicht (Bruch: nur Vergleich der beiden gezeigten Karten)", () => {
  const a = bruchMemory(3, zufall0(5));
  const k: Karte[] = a.karten;
  const x = k.find((c) => c.gruppe === 0 && c.sorte === "bruch")!, y = k.find((c) => c.gruppe === 1 && c.sorte === "dezimal")!;
  const t = a.warum(x, y);
  assert.ok(/mehr als die Hälfte|größer als/.test(t), t);
});

/** „Wissender“: kennt jede Zuordnung, muss aber die Plätze erst aufdecken (deckt eine unbekannte Karte auf, nimmt bekannte Partner dazu) */
function wissend(a: PaareAufgabe, r: () => number): number {
  let s: Stand = neuerStand();
  const gesehen = new Set<number>();
  while (s.gefunden.length < a.gruppen) {
    const frei = a.karten.filter((k) => !s.gefunden.includes(k.gruppe));
    const voll = [...new Set(frei.map((k) => k.gruppe))].find((g) => frei.filter((k) => k.gruppe === g).every((k) => gesehen.has(k.id)));
    if (voll !== undefined) { for (const k of frei.filter((k) => k.gruppe === voll)) s = decke(a, s, k.id).stand; continue; }
    for (;;) {
      const unbekannt = frei.filter((k) => !gesehen.has(k.id));
      const k = unbekannt[Math.floor(r() * unbekannt.length)];
      gesehen.add(k.id);
      const res = decke(a, s, k.id);
      if (res.folge.art === "fehl") { s = deckeZu(res.stand); break; }
      s = res.stand;
      for (const m of frei.filter((x) => x.gruppe === k.gruppe && gesehen.has(x.id) && !s.offen.includes(x.id))) s = decke(a, s, m.id).stand;
      if (s.offen.length === 0) break;
    }
  }
  return s.fehler;
}

for (const [name, erzeuge] of Object.entries(ERZEUGER)) {
  for (const stufe of STUFEN) {
    test(`${name} Stufe ${stufe}: Wissender (kennt alle Zuordnungen, Plätze unbekannt) schafft mindestens 90 %`, () => {
      let geschafft = 0;
      const n = 300;
      for (let seed = 1; seed <= n; seed++) {
        const a = erzeuge(stufe, zufall0(seed));
        if (wissend(a, zufall0(seed + 7)) <= a.fehlerMax) geschafft++;
      }
      assert.ok(geschafft / n >= 0.9, `${name} ${stufe}: Wissender schafft nur ${Math.round((100 * geschafft) / n)} %`);
    });
  }
}

test("Punkte nach Nähe", () => {
  assert.deepEqual([0.5, 0.56, 0.62, 0.8].map((t) => punkteTurm(t, 0.5)), [3, 2, 1, 0]);
  assert.deepEqual([12, 12.5, 13, 15].map((t) => punkteStern(t, 12)), [3, 1, 1, 0]);
});

test("Ohne Rechnen kein Stern: geraten werden die Punkte nur selten erreicht (höchstens 25 %)", () => {
  for (const [name, erzeuge] of Object.entries(ERZEUGER)) for (const stufe of STUFEN) {
    let geschafft = 0;
    for (let seed = 1; seed <= 600; seed++) {
      const a = erzeuge(stufe, zufall0(seed)), r = zufall0(seed + 99);
      let summe = 0;
      for (const t of a.trophaeen) {
        if (t.zug === "turm") summe += punkteTurm(r(), t.turm!.z / t.turm!.n);
        else if (t.zug === "himmel") summe += punkteStern(Math.floor(r() * 49) / 2, t.himmel!.y);
        else summe += (r() < 1 / 3 ? 1 : 0) + (r() < 1 / 12 ? 2 : 0);
      }
      if (summe >= mindestPunkte(a.gruppen)) geschafft++;
    }
    assert.ok(geschafft / 600 <= 0.25, `${name} ${stufe}: ${Math.round(geschafft / 6)} %`);
  }
});

test("Züge: je Gruppe einer, lösbar und nie aus der Karte ablesbar", () => {
  for (const [name, erzeuge] of Object.entries(ERZEUGER)) for (const stufe of STUFEN) for (let seed = 1; seed <= 600; seed++) {
    const a = erzeuge(stufe, zufall0(seed));
    assert.equal(a.trophaeen.length, a.gruppen);
    assert.ok(mindestPunkte(a.gruppen) < a.gruppen * ZUG_MAX);
    a.trophaeen.forEach((t, g) => {
      if (name === "bruch") assert.ok(t.zug === "turm" && t.turm!.z > 0 && t.turm!.z < t.turm!.n);
      if (name === "zuordnung") {
        const { kurve, x, y, geschichte } = t.himmel!;
        const soll = kurve.typ === "prop" ? kurve.k * x : kurve.typ === "anti" ? kurve.k / x : kurve.k * x + (kurve.b ?? 0);
        // auf dem Raster der Bühne (halbe Schritte) genau treffbar
        assert.ok(y <= 24 && Math.abs(soll - y) < 1e-9 && Number.isInteger(y * 2));
        // die gefragte Stelle steht weder in der Tabelle noch im Text der Gruppe
        assert.ok(![...geschichte.matchAll(/\d+(?:,\d+)?/g)].some((m) => zahl(m[0]) === x), `x = ${x} steht im Text`);
        for (const k of a.karten.filter((c) => c.gruppe === g)) if (k.inhalt.art === "tabelle") assert.ok(!k.inhalt.zeilen.some(([tx]) => zahl(tx) === x), `x = ${x} steht in der Tabelle`);
      }
      if (name === "gleichung") {
        const { probe, schloss } = t.waage!;
        const [li, re] = seiten(`${probe.linksTerm} = ${probe.rechtsTerm}`);
        assert.ok(Math.abs(li(probe.x) - probe.links) < 1e-9 && Math.abs(re(probe.x) - probe.rechts) < 1e-9);
        const l = a.schluessel[g];
        // bei genau einer Lösung wird nie die Lösung selbst geprobt: die Waage kippt
        if (l !== "L:alle") assert.notEqual(probe.links, probe.rechts, l);
        const [nl, nr] = seiten(`${schloss.linksTerm} = ${schloss.rechtsTerm}`);
        const gleich = (v: number) => Math.abs(nl(v) - nr(v)) < 1e-9;
        for (const v of [-3, 0, 4]) assert.ok(Math.abs(nl(v) - schloss.links(v)) < 1e-9 && Math.abs(nr(v) - schloss.rechts(v)) < 1e-9);
        if (schloss.code === "alle") for (const v of [-5, 0, 3]) assert.ok(gleich(v));
        else if (schloss.code === "keine") for (const v of [-5, 0, 3, 11]) assert.ok(!gleich(v));
        else {
          assert.ok(gleich(schloss.code) && !gleich(schloss.code + 1), `${schloss.linksTerm} = ${schloss.rechtsTerm}`);
          assert.ok(Number.isInteger(schloss.code) && schloss.code >= -20 && schloss.code <= 30, "mit dem Steller erreichbar");
          // neue Lösung: die gefundene Lösungskarte verrät sie nicht
          assert.notEqual(`L:${schloss.code}`, l);
        }
      }
    });
  }
});
