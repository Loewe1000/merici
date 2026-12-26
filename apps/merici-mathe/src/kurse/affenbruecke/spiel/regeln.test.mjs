import assert from "node:assert/strict";
import test from "node:test";
import { KAPITEL } from "./level.js";
import * as R from "./regeln.js";
import { wuerfel } from "../../spielwerk/zufall.js";
import { folgt, fuehreAus, naechster, plane, rat } from "./tipps.js";
import { schwenkergebnis } from "./texte.js";
import { MISCHUNG, zufallslage } from "./zufallslage.js";

const LEVEL = KAPITEL.flatMap((k) => k.level),
  FEST = LEVEL.filter((l) => !l.zufall);
const lage = (mehr) => ({
  breite: 7,
  oben: 7,
  fluss: -4,
  basis: 6,
  kasten: [3, 4, 5, 5, 5, 6, 7, 8],
  bananen: [],
  nester: [],
  ziel: 0,
  boegen: 2,
  dreiecke: 2,
  ...mehr,
});
const nah = (a, b) => assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-9, `${a} statt ${b}`);
const quote = (l, kind, n = 60) => Array.from({ length: n }, (_, i) => R.spiele(l, kind, i * 7919 + 13).ok).filter(Boolean).length / n;

test("Beispiel: 5 und 5 am Stab mit 6, dann 8 und 5 an der oberen Kante", () => {
  const p = R.neuerBau(lage());
  let e = R.baue(p, { s: 0, a: 2, b: 3 });
  nah(e.punkt, [4, 3]);
  assert.equal(R.kanten(p).length, 2);
  const oben = R.kanten(p).find((k) => k.a === 0 || k.b === 0);
  e = R.baue(p, { s: oben.s, a: 7, b: 4 });
  nah(e.punkt, [8, 6]);
  assert.ok(R.geschafft(p));
  assert.equal(p.kasten.length, 4);
});
test("Dreiecksungleichung mit allen Grenzfällen", () => {
  const grund = (a, b) => {
    const p = R.neuerBau(lage({ kasten: [a, b] })),
      e = R.baue(p, { s: 0, a: 0, b: 1 });
    assert.equal(p.weg.length, e.ok ? 0 : 2);
    return e.ok ? "ok" : e.grund;
  };
  assert.equal(grund(2, 3), "kurz");
  assert.equal(grund(2, 4), "flach");
  assert.equal(grund(3, 4), "ok");
  assert.equal(grund(2, 8), "flach");
  assert.equal(grund(1, 8), "steht");
  assert.equal(grund(8, 1), "steht");
  assert.equal(R.baue(R.neuerBau(lage({ kasten: [2, 3] })), { s: 0, a: 0, b: 1 }).fehlt, 1);
});
test("sws und wsw", () => {
  let p = R.neuerBau(lage({ kasten: ["4@90"] }));
  nah(R.baue(p, { s: 0, a: 0, b: null }).punkt, [4, 6]);
  p = R.neuerBau(lage({ kasten: ["4@90"] }));
  nah(R.baue(p, { s: 0, a: null, b: 0 }).punkt, [4, 0]);
  p = R.neuerBau(lage({ kasten: ["@45", "@45"] }));
  nah(R.baue(p, { s: 0, a: 0, b: 1 }).punkt, [3, 3]);
  const e = (a, b) => R.baue(R.neuerBau(lage({ kasten: [a, b] })), { s: 0, a: 0, b: 1 });
  assert.equal(e("@90", "@90").grund, "parallel");
  assert.equal(e("@110", "@80").grund, "parallel");
  assert.equal(e("@80", "@80").grund, "weit");
  assert.equal(e("@80", 4), null, "Teleskop und Stab passen nicht zusammen");
  assert.equal(e("4@90", 4), null);
});
test("nach außen: neue Dreiecke liegen auf der freien Seite der Kante", () => {
  for (let saat = 1; saat <= 40; saat++) {
    const p = R.neuerBau(zufallslage(saat));
    for (let i = 0; i < 3; i++) {
      const l = R.zuege(p);
      if (!l.length) break;
      const { z, k } = l[(saat * 31) % l.length],
        t = p.dreiecke.find((d) => d.stangen.includes(k.s)),
        e = R.baue(p, z),
        A = p.punkte[k.a],
        seite = (q) => (q[0] - A[0]) * k.n[0] + (q[1] - A[1]) * k.n[1];
      assert.ok(seite(e.punkt) > 0);
      if (t) assert.ok(seite(p.punkte[t.punkte.find((q) => q !== k.a && q !== k.b)]) < 0);
      const s = p.stangen.at(-1);
      assert.ok(Math.abs(Math.hypot(...[0, 1].map((j) => p.punkte[s.a][j] - p.punkte[s.b][j])) - s.l) < 1e-6, "Länge stimmt");
    }
  }
});
test("Wespen sperren Stäbe, über dem Fels zählt nicht", () => {
  const bau = (mehr) => {
    const p = R.neuerBau(lage(mehr));
    R.baue(p, { s: 0, a: 2, b: 3 });
    R.baue(p, { s: 1, a: 7, b: 4 });
    return p;
  };
  assert.equal(R.urteil(bau({ nester: [[4, 6.5, 1]] })).gesperrt.length, 1);
  assert.ok(R.geschafft(bau({ nester: [[4, 6.5, 1]] })), "über das Gelenk (4|3) geht es noch");
  assert.ok(
    !R.geschafft(
      bau({
        nester: [
          [4, 6.5, 1],
          [6, 4.5, 1],
        ],
      }),
    ),
  );
  assert.ok(!R.geschafft(bau({ oben: 5 })), "Gelenk 1 m über dem Fels");
  assert.ok(R.geschafft(bau({ oben: 6 })), "genau auf der Kante zählt");
});
test("Weg des Affen: zusammenhängend, alle Bananen, Ende am Fels", () => {
  for (const l of [...FEST.map((x) => x.lage), ...Array.from({ length: 30 }, (_, i) => zufallslage(i + 500))]) {
    const p = R.neuerBau(l);
    for (const z of R.loese(p)) R.baue(p, z);
    const u = R.urteil(p),
      w = R.weg(p, u);
    assert.deepEqual(
      w
        .filter((q) => q.b !== undefined)
        .map((q) => q.b)
        .sort(),
      [...u.bananen].sort(),
    );
    nah(w[0].q, p.punkte[0]);
    nah(w.at(-1).q, p.punkte[u.drueben]);
    for (let i = 1; i < w.length; i++)
      for (const t of [0.25, 0.5, 0.75]) {
        const q = [0, 1].map((j) => w[i - 1].q[j] + (w[i].q[j] - w[i - 1].q[j]) * t);
        assert.ok(
          p.stangen.some((s, n) => !u.gesperrt.includes(n) && R.abstand(q, p.punkte[s.a], p.punkte[s.b]).d < 1e-6),
          "immer auf einem freien Stab",
        );
      }
  }
});
test("jedes feste Level ist schaffbar, Bestwert stimmt, Raten und Größtes zuerst reichen meist nicht", () => {
  for (const l of FEST) {
    assert.ok(R.loese(R.neuerBau(l.lage)), l.id);
    assert.equal(R.bestwert(l.lage), l.best, l.id);
    assert.equal(R.loese(R.neuerBau(l.lage), l.lage.dreiecke - 1), null, l.id + " geht mit weniger Dreiecken");
    assert.ok(quote(l.lage, "raet") <= 0.25, l.id + " raten");
    assert.ok(quote(l.lage, "lang") <= 0.35, l.id + " lang");
    assert.ok(quote(l.lage, "plant") >= 0.6, l.id + " plant");
  }
});
test("ab Level 2 entscheidet die Dreiecksungleichung: viele Paare schließen nicht, ohne sie klappt es selten", () => {
  for (const { id, lage: l } of FEST.slice(1)) {
    assert.ok(R.fehlpaare(l) >= 0.29, `${id}: ${R.fehlpaare(l)}`);
    assert.ok(!R.beinahe(l), id);
    const [blind, plant] = ["blind", "plant"].map((k) => quote(l, k, 120));
    assert.ok(blind <= 0.55, `${id}: blind ${blind}`);
    assert.ok(plant >= blind + 0.3, `${id}: plant ${plant}, blind ${blind}`);
  }
});
test("kein festes Rezept gewinnt mehrere Level oder viele Zufallsschluchten", () => {
  const zufall = Array.from({ length: 150 }, (_, i) => zufallslage(i + 1000));
  for (const q of R.REZEPTE) {
    const fest = FEST.slice(1)
        .filter((l) => R.rezeptSiegt(l.lage, q))
        .map((l) => l.id),
      n = zufall.filter((l) => R.rezeptSiegt(l, q)).length;
    assert.ok(fest.length <= 2, `${q}: ${fest}`);
    assert.ok(n / zufall.length <= 0.15, `${q}: ${n} von ${zufall.length}`);
  }
  // „drittlängster, zweitlängster, dann unten die zwei längsten“ gewann früher drei Level hintereinander
  assert.ok(FEST.filter((l) => R.rezeptSiegt(l.lage, [2, 1, true, 0, 1])).length <= 1);
});
test("Tipps stimmen für alle Lösungen", () => {
  const alle = (i, f) => {
    const { lage: l, id } = FEST[i - 1];
    let n = 0;
    R.suche(R.neuerBau(l), l.dreiecke, (q, folge) => {
      if (q.dreiecke.length < l.dreiecke) return;
      n++;
      assert.ok(
        f(
          folge.map((z) => [z.a, z.b].map((s) => l.kasten[s])),
          folge,
        ),
        `${id}: ${JSON.stringify(folge)}`,
      );
    });
    assert.ok(n >= 3);
  };
  alle(1, (s) => Math.max(...s[1]) >= 8);
  alle(4, (s) => s[1].includes(8) && !s[0].includes(8));
  alle(5, (s, folge) => folge[1].s === 2); // untere Kante, weg vom Nest
});
test("Zufall: 80 Saaten schaffbar, gleiche Saat gleiche Lage, jede Mischung kommt vor", () => {
  const arten = new Set();
  let [raet, blind, plant] = [0, 0, 0];
  for (let saat = 1; saat <= 80; saat++) {
    const l = zufallslage(saat);
    assert.ok(R.loese(R.neuerBau(l)), "Saat " + saat);
    assert.deepEqual(l, zufallslage(saat));
    assert.ok(l.bananen.length >= l.ziel);
    assert.ok(l.kasten.length <= 8);
    assert.ok(R.fehlpaare(l) >= 0.3 && !R.beinahe(l));
    arten.add(l.kasten.filter((k) => typeof k === "string").length);
    raet += quote(l, "raet", 10);
    blind += quote(l, "blind", 10);
    plant += quote(l, "plant", 10);
  }
  assert.ok(arten.size >= 3);
  assert.equal(MISCHUNG.length, 4);
  assert.ok(raet / 80 < 0.12);
  assert.ok(plant / 80 > 0.7 && blind / 80 < 0.5, `${blind / 80} ${plant / 80}`);
});
test("Rückmeldungen: nie „0 m“, gerundete Längen mit ≈", () => {
  const klar = (h) =>
    h
      .replace(/<[^>]*>/g, "")
      .replaceAll("&gt;", ">")
      .replaceAll("&lt;", "<");
  const pruefe = (e, c, x, y) => {
    const t = klar(schwenkergebnis(e, c, x, y));
    assert.doesNotMatch(t, /(^|[^\d,])0\s?m/, t);
    if (e.satz === "wsw" && e.ok)
      for (const l of [e.la, e.lb])
        assert.equal(
          t.includes("≈"),
          [e.la, e.lb].some((q) => Math.abs(q * 10 - Math.round(q * 10)) > 1e-5),
          t + l,
        );
    return t;
  };
  assert.match(pruefe({ ok: false, satz: "sss", grund: "kurz", fehlt: 0.043 }, 9.043, { l: 4 }, { l: 5 }), /9,04.*0,04/);
  for (const l of [...FEST.map((x) => x.lage), ...Array.from({ length: 25 }, (_, i) => zufallslage(i + 1))])
    for (const { z } of R.zuege(R.neuerBau(l))) {
      const p = R.neuerBau(l);
      R.baue(p, z);
      for (const q of R.zuege(p, false)) pruefe(q.e, q.k.l, ...[q.z.a, q.z.b].map((i) => (i === null ? null : R.stueck(l.kasten[i]))));
    }
});
test("Texte: kurz, ohne Gedankenstriche und Sternchen", () => {
  assert.equal(KAPITEL.length, 3);
  assert.ok(LEVEL.at(-1).zufall);
  assert.equal(new Set(LEVEL.map((l) => l.id)).size, LEVEL.length);
  for (const l of LEVEL) {
    assert.ok(l.name.length <= 16, l.name);
    for (const t of [l.text, l.tipp]) {
      assert.ok(t.length <= 112, `${l.id}: ${t.length} Zeichen`);
      assert.doesNotMatch(t, /[–—*!]/);
    }
  }
});

test("Tippstufen: Stufe 3 führt aus jedem Bau weiter bis ins Ziel und nennt nur einen Stab", () => {
  const lagen = [...FEST.map((l) => l.lage), ...Array.from({ length: 12 }, (_, i) => zufallslage(i * 53 + 2))];
  let verloren = 0;
  for (const l of lagen) {
    // Wer den Tipps folgt, kommt mit der geplanten Zahl Dreiecke an
    let q = R.neuerBau(l), n = 0;
    while (!R.geschafft(q) && n < 9) (q = fuehreAus(q)), n++;
    assert.equal(n, R.loese(R.neuerBau(l)).length);
    for (let k = 0; k < 12; k++) {
      const w = wuerfel(k * 29 + 4);
      let p = R.neuerBau(l);
      for (let zug = 0; zug < 4; zug++) {
        const kante = k % 2 ? w.wahl(R.kanten(p)).s : null, start = performance.now(), [zwei, drei] = [2, 3].map((x) => rat(p, x, kante));
        assert.ok(performance.now() - start < 400);
        for (const { text } of [zwei, drei]) {
          assert.doesNotMatch(text, /[—–*!]|undefined|NaN|null/, text);
          assert.ok(text.replace(/<[^>]*>/g, "").length <= 150, text);
        }
        if (R.geschafft(p)) {
          assert.match(drei.text, /Affen los/);
          break;
        }
        const plan = plane(p);
        assert.equal(!!drei.hilft, !!plan);
        if (!plan) {
          verloren++;
          assert.match(zwei.text, /nicht mehr zu schaffen/);
          // Der Ort für den nächsten Bau stimmt: Im neuen Bau führt ein Gelenk dort zum Ziel
          assert.match(drei.text, /beim nächsten Bau besser/);
          const neu = R.neuerBau(l), zweites = /erstes Gelenk lag gut/.test(drei.text);
          if (zweites) R.baue(neu, R.zuege(neu).find(({ e }) => Math.hypot(e.punkt[0] - p.punkte[2][0], e.punkt[1] - p.punkte[2][1]) < 1e-6).z);
          assert.ok(R.zuege(neu).some(({ z, e }) => {
            const nach = R.kopie(neu);
            R.baue(nach, z);
            return Math.hypot(e.punkt[0] - drei.punkt[0], e.punkt[1] - drei.punkt[1]) < 1e-6 && (R.geschafft(nach) || plane(nach));
          }), drei.text);
        } else {
          assert.ok(drei.stab.length && drei.stab.every((i) => p.kasten.includes(i)));
          const passt = R.zuege(p).filter((x) => folgt(p, x, drei.hilft));
          assert.ok(passt.length);
          for (const x of passt) { // jede Ergänzung, mit der das Gelenk im Ring landet, bleibt zu gewinnen
            const nach = R.kopie(p);
            R.baue(nach, x.z);
            assert.ok(R.geschafft(nach) || plane(nach), drei.text);
          }
          assert.equal(naechster(p, kante).hilft.s, drei.kante);
        }
        const alle = R.zuege(p, false);
        if (!alle.length) break;
        if (plan && w.zahl() < 0.5) p = fuehreAus(p, kante);
        else R.baue(p, w.wahl(alle).z);
      }
    }
  }
  assert.ok(verloren > 5);
});
