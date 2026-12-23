// Läuft mit: npx tsx --test src/spiele/konstruktion.test.ts
// Für jede Aufgabe: über viele Ausgangslagen den Musterweg mit genau den Werkzeugen dieser Stufe konstruieren und prüfen,
// dass das Ziel erkannt wird und die Schrittzahl der Angabe „meister“ entspricht. Dazu: falsche Konstruktionen zählen nicht.
import test from "node:test";
import assert from "node:assert/strict";
import {
  AUFGABEN, abst, alleSchnitte, BREITE, erfuellt, gerade, HOEHE, imFeld, kreis, kreisDurch, mittelpunkt, mittelsenkrechte, parallele,
  schnitt, senkrechte, werkzeugeZuBeginn, winkelhalbierende, type Obj, type Pt, type Start,
} from "./konstruktion";
import { zufall } from "./zufall";

const pt = (s: Start, name: string): Pt => (s.objs.find((o) => o.typ === "punkt" && o.name === name) as Extract<Obj, { typ: "punkt" }>).p;
const strecke = (s: Start, name: string) => s.objs.find((o) => o.typ === "gerade" && o.name === name) as Extract<Obj, { typ: "gerade" }>;
const seite = (s: Start, p: Pt, q: Pt) => s.objs.find((o) => o.typ === "gerade" && ((abst(o.a, p) < 1e-9 && abst(o.b, q) < 1e-9) || (abst(o.a, q) < 1e-9 && abst(o.b, p) < 1e-9))) as Extract<Obj, { typ: "gerade" }>;
const kreisVon = (s: Start) => s.objs.find((o) => o.typ === "kreis") as Extract<Obj, { typ: "kreis" }>;
const P = (p: Pt): Obj => ({ typ: "punkt", p });
/** Schnittpunkt, der am nächsten an „nahe“ liegt */
const naechster = (ps: Pt[], nahe: Pt) => ps.reduce((b, p) => (abst(p, nahe) < abst(b, nahe) ? p : b));
const oben = (ps: Pt[]) => ps.reduce((b, p) => (p[1] > b[1] ? p : b));

/** Musterwege: liefern die gezeichneten Objekte; Anzahl der Objekte ohne Punkte = Schritte */
const MUSTER: Record<string, (s: Start) => Obj[]> = {
  gleichseitig: (s) => { const a = pt(s, "A"), b = pt(s, "B"); const k1 = kreisDurch(a, b), k2 = kreisDurch(b, a); return [k1, k2, P(oben(schnitt(k1, k2)))]; },
  mittelsenkrechte: (s) => { const a = pt(s, "A"), b = pt(s, "B"), r = abst(a, b) * 0.8; const k1 = kreis(a, r), k2 = kreis(b, r); const [x, y] = schnitt(k1, k2); return [k1, k2, P(x), P(y), gerade(x, y)]; },
  mittelpunkt: (s) => { const a = pt(s, "A"), b = pt(s, "B"); const m = mittelsenkrechte(a, b); return [m, P(schnitt(m, gerade(a, b))[0])]; },
  "senkrechte-auf": (s) => { const p = pt(s, "P"), g = strecke(s, "g"); const k = kreis(p, 1.5); const [x, y] = schnitt(k, g); return [k, mittelsenkrechte(x, y)]; },
  lot: (s) => { const p = pt(s, "P"), g = strecke(s, "g"); const k = kreis(p, abstLot(p, g) + 1.5); const [x, y] = schnitt(k, g); return [k, mittelsenkrechte(x, y)]; },
  winkelhalbierende: (s) => {
    const sp = pt(s, "S"); const [g1, g2] = s.objs.filter((o) => o.typ === "gerade") as Extract<Obj, { typ: "gerade" }>[];
    const k = kreis(sp, 2); const x = naechster(schnitt(k, g1), g1.b), y = naechster(schnitt(k, g2), g2.b);
    return [k, P(x), P(y), mittelsenkrechte(x, y)];
  },
  parallele: (s) => { const p = pt(s, "P"), g = strecke(s, "g"); const l = senkrechte(p, g); return [l, senkrechte(p, l)]; },
  sss: (s) => {
    const A = pt(s, "A"), B = pt(s, "B"), a = strecke(s, "a"), b = strecke(s, "b");
    const k1 = kreis(B, abst(a.a, a.b)), k2 = kreis(A, abst(b.a, b.b)); return [k1, k2, P(oben(schnitt(k1, k2)))];
  },
  kreismitte: (s) => {
    const k = kreisVon(s); const q = (w: number): Pt => [k.m[0] + k.r * Math.cos(w), k.m[1] + k.r * Math.sin(w)];
    const [p1, p2, p3] = [q(0.3), q(1.9), q(3.6)]; const m1 = mittelsenkrechte(p1, p2), m2 = mittelsenkrechte(p2, p3);
    return [P(p1), P(p2), P(p3), m1, m2, P(schnitt(m1, m2)[0])];
  },
  tangente: (s) => { const m = pt(s, "M"), p = pt(s, "P"); const l = gerade(m, p); return [l, senkrechte(p, l)]; },
  sechzig: (s) => { const sp = pt(s, "S"), r = pt(s, "R"); const k1 = kreisDurch(sp, r), k2 = kreisDurch(r, sp); const x = oben(schnitt(k1, k2)); return [k1, k2, P(x), gerade(sp, x)]; },
  umkreis: (s) => { const a = pt(s, "A"), b = pt(s, "B"), c = pt(s, "C"); const m1 = mittelsenkrechte(a, b), m2 = mittelsenkrechte(b, c); const u = schnitt(m1, m2)[0]; return [m1, m2, P(u), kreisDurch(u, a)]; },
  inkreis: (s) => {
    const a = pt(s, "A"), b = pt(s, "B"), c = pt(s, "C"); const w1 = winkelhalbierende(b, a, c), w2 = winkelhalbierende(a, b, c);
    const i = schnitt(w1, w2)[0]; const l = senkrechte(i, seite(s, a, b)); const f = schnitt(l, seite(s, a, b))[0];
    return [w1, w2, P(i), l, P(f), kreisDurch(i, f)];
  },
  schwerpunkt: (s) => {
    const a = pt(s, "A"), b = pt(s, "B"), c = pt(s, "C"); const ma = mittelpunkt(b, c), mb = mittelpunkt(a, c);
    const pa = (ma as Extract<Obj, { typ: "punkt" }>).p, pb = (mb as Extract<Obj, { typ: "punkt" }>).p;
    const s1 = gerade(a, pa), s2 = gerade(b, pb); return [ma, mb, s1, s2, P(schnitt(s1, s2)[0])];
  },
  hoehenschnitt: (s) => { const a = pt(s, "A"), b = pt(s, "B"), c = pt(s, "C"); const h1 = senkrechte(a, seite(s, b, c)), h2 = senkrechte(b, seite(s, c, a)); return [h1, h2, P(schnitt(h1, h2)[0])]; },
  thales: (s) => {
    const A = pt(s, "A"), B = pt(s, "B"), b = strecke(s, "b"); const m = mittelpunkt(A, B), mp = (m as Extract<Obj, { typ: "punkt" }>).p;
    const t = kreisDurch(mp, A), k = kreis(A, abst(b.a, b.b)); return [m, t, k, P(oben(schnitt(t, k)))];
  },
  "tangente-aussen": (s) => {
    const m = pt(s, "M"), p = pt(s, "P"), k = kreisVon(s); const mm = mittelpunkt(m, p), mp = (mm as Extract<Obj, { typ: "punkt" }>).p;
    const t = kreisDurch(mp, m); const tp = schnitt(t, k)[0]; return [mm, t, P(tp), gerade(p, tp)];
  },
};

function abstLot(p: Pt, g: { a: Pt; b: Pt }): number {
  const d: Pt = [g.b[0] - g.a[0], g.b[1] - g.a[1]];
  return Math.abs((p[0] - g.a[0]) * d[1] - (p[1] - g.a[1]) * d[0]) / Math.hypot(d[0], d[1]);
}

test("Schnitte: Gerade/Gerade, Kreis/Kreis, Kreis/Gerade", () => {
  assert.deepEqual(schnitt(gerade([0, 0], [1, 1]), gerade([0, 4], [1, 3])).map((p) => p.map((x) => Math.round(x * 1e9) / 1e9)), [[2, 2]]);
  assert.equal(schnitt(kreis([0, 0], 5), kreis([6, 0], 5)).length, 2);
  assert.equal(schnitt(kreis([0, 0], 1), kreis([5, 0], 1)).length, 0);
  assert.equal(schnitt(kreis([0, 0], 5), gerade([0, 3], [1, 3])).length, 2);
  assert.equal(schnitt(kreis([0, 0], 5), gerade([0, 5], [1, 5])).length, 1);
  assert.ok(Math.abs(abst(parallele([0, 1], gerade([0, 0], [1, 0])).b, [1, 1])) < 1e-9);
});

for (const stufe of [1, 2, 3] as const) {
  for (const auf of AUFGABEN[stufe]) {
    test(`Stufe ${stufe} · ${auf.id}: Musterweg löst 150 Ausgangslagen in ${auf.meister} Schritten`, () => {
      assert.ok(MUSTER[auf.id], "Musterweg fehlt");
      assert.ok(!/—| – /.test(auf.auftrag + auf.tipp + auf.merke), "keine Gedankenstriche");
      for (let seed = 1; seed <= 150; seed++) {
        const s = auf.start(zufall(seed * 7919 + stufe));
        assert.ok(s.objs.length > 0 && s.ziel.length > 0, "Ausgangslage erzeugt");
        for (const o of s.objs) if (o.typ === "punkt") assert.ok(imFeld(o.p), `Punkt im Feld (${o.p})`);
        assert.ok(!erfuellt(s.objs, s.ziel), "nicht schon am Anfang erfüllt");
        const objs = MUSTER[auf.id](s);
        const n = objs.filter((o) => o.typ !== "punkt").length + objs.filter((o, i) => o.typ === "punkt" && isWerkzeugPunkt(auf.id, i)).length;
        assert.equal(n, auf.meister, "Schritte des Musterwegs");
        assert.ok(erfuellt([...s.objs, ...objs], s.ziel), `Ziel erkannt (Seed ${seed})`);
        // nur Hilfslinien (ohne das letzte Objekt) erfüllen das Ziel nicht
        assert.ok(!erfuellt([...s.objs, ...objs.slice(0, -1).filter((o) => o.typ !== "punkt")], s.ziel) || auf.id === "mittelpunkt" || auf.id === "schwerpunkt" || auf.id === "thales", "Ziel erst am Ende");
      }
    });
  }
}

/** welche Punkte des Musterwegs mit einem Werkzeug (Mittelpunkt) entstehen und deshalb zählen */
function isWerkzeugPunkt(id: string, i: number): boolean {
  if (id === "schwerpunkt") return i < 2;
  if (id === "thales" || id === "tangente-aussen") return i === 0;
  return false;
}

test("Werkzeuge zu Beginn: Stufe 2 hat die eigenen Werkzeuge aus Stufe 1, Stufe 3 auch die Parallele", () => {
  assert.deepEqual(werkzeugeZuBeginn(1), ["punkt", "gerade", "kreis", "abgreifen"]);
  assert.ok(werkzeugeZuBeginn(2).includes("mittelsenkrechte") && werkzeugeZuBeginn(2).includes("senkrechte") && !werkzeugeZuBeginn(2).includes("parallele"));
  assert.ok(werkzeugeZuBeginn(3).includes("parallele"));
});

test("Schnittpunkte liegen im Feld und sind eindeutig", () => {
  const ps = alleSchnitte([gerade([0, 5], [12, 5]), kreis([6, 5], 2), gerade([6, 0], [6, 10])]);
  assert.equal(ps.length, 5);
  assert.ok(ps.every((p) => p[0] >= -0.3 && p[0] <= BREITE + 0.3 && p[1] >= -0.3 && p[1] <= HOEHE + 0.3));
});


test("Mittelsenkrechte: mit Radius AB liegen beide Schnittpunkte auf dem Blatt", () => {
  for (const id of ["mittelsenkrechte", "mittelpunkt"]) for (let n = 1; n <= 400; n++) {
    const s = AUFGABEN[1].find((a) => a.id === id)!.start(zufall(n));
    const a = pt(s, "A"), b = pt(s, "B");
    const x = schnitt(kreisDurch(a, b), kreisDurch(b, a));
    assert.equal(x.length, 2);
    for (const p of x) assert.ok(imFeld(p), `${id} Seed ${n}`);
  }
});
