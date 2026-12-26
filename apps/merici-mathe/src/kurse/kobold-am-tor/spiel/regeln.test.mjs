// Regeln und Level von „Kobold am Tor“: jedes Tor ist zu öffnen, ohne Vorausdenken aber selten.
// npx tsx --test src/kurse/kobold-am-tor/spiel/regeln.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { KAPITEL } from "./level.js";
import * as R from "./regeln.js";
import { nachVorbei, tipp } from "./tipps.js";

const LEVEL = KAPITEL.flatMap((k) => k.level),
  FEST = LEVEL.filter((l) => !l.zufall),
  ZUFALL = LEVEL.find((l) => l.zufall),
  hilfen = (l) => ({ sprung: !!l.sprung, drehen: !!l.drehen }),
  anlaeufe = (l) => Array.from({ length: 2 * l.saetze.length }, (_, i) => R.satzFuer(l, i)),
  brett = (text, start, ziel) => R.lies({ start, ziel, reihen: text.split("|") });
/** Alle Tore eines Anlaufs mit einer Spielweise, Springen und Umdrehen gelten für alle zusammen */
function spiele(l, satz, regel, mit = hilfen(l)) {
  const aus = [];
  let ausgang = null;
  for (const b of satz) {
    let s = R.neuerStand(b, mit);
    while (!R.amTor(s)) s = R.ziehe(s, s.dran === "du" ? regel(s, l.kobold) : R.koboldZug(s, l.kobold));
    mit = { sprung: s.sprung, drehen: s.drehen };
    aus.push(R.offen(s));
    if ((ausgang = R.ausgang(aus, l.noetig, satz.length))) return ausgang;
  }
  return ausgang;
}

test("Platten: Bruch und Komma, mal und geteilt", () => {
  const t = (zahl, p) => R.wert(R.rechne(R.bruch(zahl), R.platte(p)));
  assert.deepEqual(
    ["·1/2", ":1/2", ":2/3", ":0,25", "·1,5", ":3"].map((p) => t(12, p)),
    [6, 24, 18, 48, 18, 4],
  );
  assert.deepEqual(R.platte(":0,25"), { art: "geteilt", z: 1, n: 4, dez: "0,25" });
  for (const p of ["·1/2", ":0,2", "·1,5", ":3"]) assert.equal(R.plattentext(R.platte(p)), p);
  assert.equal(R.plattentext(R.umgedreht(R.platte("·1/3"))), ":1/3");
});
test("Wege: nur nach rechts und unten, Sprünge nie auf das Schloss", () => {
  const b = brett("S :1/2 ·2|·3 :2 T", 12, 24);
  assert.deepEqual(R.schritte(b, 0), [1, 3]);
  assert.deepEqual(R.schritte(b, 5), []);
  assert.deepEqual(R.spruenge(b, 0), [2, 4]);
  assert.deepEqual(R.spruenge(b, 1), []);
  assert.ok(R.erreichbar(b, 1, 5) && !R.erreichbar(b, 1, 3));
});
test("Ein Zug ändert Zahl, Ort und wer dran ist, Umdrehen lässt dich am Zug", () => {
  const s = R.neuerStand(brett("S :1/2 ·2|·3 :2 T", 12, 24), { sprung: true, drehen: true }),
    a = R.ziehe(s, { art: "gehen", nach: 1 }),
    c = R.ziehe(s, { art: "springen", nach: 2 }),
    d = R.ziehe(s, { art: "drehen", nach: 1 });
  assert.deepEqual([R.wert(a.zahl), a.dran, a.sprung], [24, "kobold", true]);
  assert.deepEqual([R.wert(c.zahl), c.dran, c.sprung], [24, "kobold", false]);
  assert.deepEqual([d.ort, d.dran, d.drehen, d.platten[1].art, s.platten[1].art], [0, "du", false, "mal", "geteilt"]);
});
test("Genau die Torzahl reicht, ein bisschen weniger nicht", () => {
  const mit = (z) => R.offen(R.neuerStand(brett("S ·2|·3 T", z, 24)));
  assert.deepEqual([mit(24), mit(25), mit(23)], [true, true, false]);
});
test("Der Kobold: Stufe 1 nimmt die kleinste Zahl, Stufe 2 denkt weiter", () => {
  // rechts erst klein, danach riesig, unten etwas größer, danach klein
  const s = { ...R.neuerStand(brett("S ·1/3 ·4|·1/2 ·1/2 ·4|·1/2 ·1/2 T", 72, 1)), dran: "kobold" };
  assert.equal(R.koboldZug(s, 1).nach, 1);
  assert.equal(R.koboldZug(s, 2).nach, 3);
});
test("Zwei von drei Toren: Ende, sobald es feststeht", () => {
  assert.equal(R.ausgang([true, true], 2, 3), "geschafft");
  assert.equal(R.ausgang([false, true], 2, 3), null);
  assert.equal(R.ausgang([false, false], 2, 3), "verloren");
  assert.equal(R.ausgang([false], 2, 2), "verloren");
  assert.equal(R.ausgang([false], 1, 1), "verloren");
});

test("Jedes feste Tor geht auf, auch ohne Springen und Umdrehen, auch gespiegelt", () => {
  for (const l of FEST)
    for (const satz of anlaeufe(l)) {
      for (const b of satz) assert.ok(R.gehtNoch(R.neuerStand(b), l.kobold), l.id);
      assert.equal(spiele(l, satz, R.guterZug, {}), "geschafft", l.id);
      assert.equal(spiele(l, satz, R.guterZug), "geschafft", l.id);
    }
});
test("Vom Start aus ist das Tor immer zu, und die ersten beiden Platten sind verschieden", () => {
  for (const l of FEST)
    for (const b of l.saetze.flat().map(R.lies)) {
      assert.ok(!R.offen(R.neuerStand(b)), l.id);
      assert.notEqual(R.wert(R.faktor(b.platten[1])), R.wert(R.faktor(b.platten[b.breit])), l.id);
    }
});
test("Wer nicht rechnet, verliert meist: Raten und feste Muster", () => {
  for (const l of FEST.slice(1)) {
    for (const kind of ["groesste", "aufdruck", "malGroesser", "malGroesserVoraus", "kleinste", "rechts", "unten"]) {
      const siege = anlaeufe(l).filter((satz) => spiele(l, satz, R.KINDER[kind], {}) === "geschafft").length;
      assert.ok(siege <= anlaeufe(l).length / 4, `${l.id}: ${kind} gewinnt ${siege}-mal`);
    }
    for (const satz of anlaeufe(l)) {
      const q = satz.map((b) => R.gluecksquote(b, l.kobold)),
        alle = q.reduce((a, b) => a * b, 1),
        zwei = q.length < 3 ? alle : q[0] * q[1] + q[0] * q[2] + q[1] * q[2] - 2 * alle;
      assert.ok(zwei < 0.25, `${l.id}: Raten ${zwei}`);
    }
  }
});
test("Wer einen Zug und die Antwort rechnet, kommt durch. Wo es Neues gibt, braucht er Sprung oder Umdrehen dazu", () => {
  const siege = (l, regel, mit) => anlaeufe(l).filter((satz) => spiele(l, satz, regel, mit) === "geschafft").length / anlaeufe(l).length;
  for (const l of FEST) {
    const ohne = siege(l, R.KINDER.rechnet, {});
    assert.equal(ohne, (l.neu && l.neu !== "voraus") || l.id === "kobold-9" ? 0 : 1, l.id);
    assert.equal(siege(l, R.rechnetMitHilfe), 1, l.id);
  }
});
test("Zahlen bleiben ohne Umdrehen handlich: ganze, in Kapitel 3 auch halbe", () => {
  for (const l of FEST)
    for (const b of l.saetze.flat().map(R.lies)) {
      const geh = (s) => {
        assert.ok(s.zahl.n <= (l.kobold === 3 ? 2 : 1), `${l.id}: ${s.zahl.z}/${s.zahl.n}`);
        for (const z of R.gehen(s)) geh(R.ziehe(s, z));
      };
      geh(R.neuerStand(b));
    }
});
test("Der Rückblick findet immer einen eigenen Zug und einen Weg, der reicht", () => {
  const w = [1, 0, 1, 1, 0, 0, 1, 0];
  for (const l of FEST)
    for (const [i, b] of l.saetze.flat().map(R.lies).entries())
      for (let v = 0; v < 6; v++) {
        let s = R.neuerStand(b, hilfen(l)),
          k = v + i;
        while (!R.amTor(s)) {
          const z = R.deineZuege(s);
          s = R.ziehe(s, s.dran === "du" ? z[(w[k++ % 8] * 3 + v) % z.length] : R.koboldZug(s, l.kobold));
        }
        if (R.offen(s)) continue;
        const r = R.rueckblick(s, l.kobold);
        assert.ok(r && r.stand.dran === "du" && R.offen(r.besser), l.id);
        assert.notDeepEqual(r.besser.verlauf[r.stelle].zug, r.zug);
        assert.ok(!R.gehtNoch(s.verlauf[r.stelle + 1]?.vorher ?? s, l.kobold), `${l.id}: danach ging es noch`);
      }
});
test("Der Bestwert zählt nur die Hilfen, die das Kind an diesem Tor benutzt hat", () => {
  const b = brett("S ·1/2 ·1/3 :2|:2 ·1/2 ·3 ·2|·1/3 :3 ·1/2 T", 72, 80),
    ende = (art) => {
      let s = R.neuerStand(b, { sprung: true, drehen: true });
      if (art) s = R.ziehe(s, R.deineZuege(s).find((z) => z.art === art));
      while (!R.amTor(s)) s = R.ziehe(s, s.dran === "du" ? R.gehen(s)[0] : R.koboldZug(s, 1));
      return R.wert(R.bestwert(s, 1).zahl);
    },
    best = (h) => R.wert(R.bestes(R.neuerStand(b, h), 1).zahl);
  assert.deepEqual([ende(), ende("springen"), ende("drehen")], [best({}), best({ sprung: true }), best({ drehen: true })]);
  assert.ok(best({}) < best({ sprung: true }) && best({}) < best({ drehen: true }));
});
test("Neue Tore: 40 Lagen sind schaffbar, Raten und Gier reichen nicht", () => {
  let gierig = 0;
  for (let saat = 1; saat <= 40; saat++) {
    const satz = R.zufallssatz(ZUFALL, saat * 7919);
    assert.equal(satz.length, 3);
    for (const b of satz) assert.ok(R.gehtNoch(R.neuerStand(b), ZUFALL.kobold) && !R.offen(R.neuerStand(b)));
    assert.equal(spiele(ZUFALL, satz, R.guterZug, {}), "geschafft");
    if (spiele(ZUFALL, satz, R.KINDER.groesste, {}) === "geschafft") gierig++;
  }
  assert.ok(gierig <= 4, `gierig: ${gierig}`);
});
test("Tipps: Stufe 3 führt zu einem Stand, der noch aufgeht, und nennt nie den letzten eigenen Zug", () => {
  const br = (b) => (b.n === 1 ? `${b.z}` : `${b.z}/${b.n}`),
    reihen = [], // Rechnungen der Stufe 3: was am Tor herauskäme
    schreib = { zahl: br, platte: R.plattentext, kette: (a, p, q) => (reihen.push(R.rechne(R.rechne(a, p), q)), br(a) + R.plattentext(p) + (q ? R.plattentext(q) : "")) },
    saetze = (l) => (l.zufall ? [1, 2, 3, 4].map((i) => R.zufallssatz(l, i * 104729)) : anlaeufe(l)),
    arten = new Set();
  for (const l of LEVEL)
    for (const [i, satz] of saetze(l).entries())
      for (const b of satz)
        for (const art of ["gut", "falsch", "wild"]) {
          let s = R.neuerStand(b, hilfen(l)),
            k = 3 + i;
          while (!R.amTor(s)) {
            const z = R.deineZuege(s);
            if (s.dran === "du" && z.length > 1) {
              reihen.length = 0;
              const geht = R.gehtNoch(s, l.kobold),
                [zwei, drei] = [2, 3].map((n) => tipp(s, n, l.kobold, schreib));
              // Jede Rechnung endet mit der Zahl, die nach diesem Zug wirklich am Tor ankommt, und mindestens eine reicht
              if (drei.art === "rechnung") {
                const art = drei.felder ? "springen" : "gehen",
                  ende = drei.ziele.map((nach) => R.bestes(R.ohneAktionen(R.ziehe(s, { art, nach })), l.kobold));
                assert.deepEqual(reihen, ende.map((e) => e.zahl), drei.text);
                assert.ok(ende.some(R.offen), drei.text);
                assert.equal(drei.feld, undefined, "kein Ziel wird bevorzugt");
                assert.deepEqual([...drei.ziele].sort(), (art === "gehen" ? R.schritte : R.spruenge)(b, s.ort).sort());
              }
              // Nur Hilfen, die für sich allein reichen
              for (const h of zwei.kann ?? []) assert.ok(R.gehtNoch({ ...s, sprung: h === "springen", drehen: h === "drehen" }, l.kobold));
              for (const t of [zwei, drei]) assert.doesNotMatch(t.text, /Reihe|Platte \d/, "vom Rand aus gezählt stimmt es nicht mehr");
              for (const t of [zwei, drei]) {
                arten.add(t.art);
                assert.ok(!/undefined|NaN|null|[—–]/.test(t.text) && t.text.replace(/<[^>]+>/g, "").length < 165, t.text);
                assert.equal(t.art === "vorbei", !geht);
                if (t.feld !== undefined) assert.ok(R.erreichbar(b, s.ort, t.feld) && b.platten[t.feld]);
              }
              assert.equal(zwei.zug, undefined, "Stufe 2 nennt keinen Zug");
              if (drei.zug) {
                const t = R.ziehe(s, drei.zug);
                assert.ok(R.gehtNoch(t, l.kobold), l.id);
                // danach ist noch etwas zu entscheiden: ein weiterer eigener Zug auf eine Platte
                const rest = R.guterWeg(t, l.kobold).verlauf.slice(t.verlauf.length);
                assert.ok(rest.some((e) => e.wer === "du" && e.vorher.platten[e.zug.nach]), `${l.id}: ${drei.text}`);
              } else assert.ok(["rechnung", "einer", "vorbei"].includes(drei.art));
            }
            k = (k * 7 + 3) % 101;
            s = R.ziehe(s, s.dran === "kobold" ? R.koboldZug(s, l.kobold) : art === "gut" ? R.guterZug(s, l.kobold) : art === "falsch" ? R.gehen(s)[0] : z[k % z.length]);
          }
        }
  for (const a of ["vergleich", "spaeter", "letzter", "hilfe", "zug", "drehen", "rechnung", "vorbei"]) assert.ok(arten.has(a), a);
  assert.match(nachVorbei(1, 1, 2, "Neu beginnen"), /am nächsten/);
  assert.match(nachVorbei(0, 1, 2, "Neu beginnen"), /„Neu beginnen“/);
});
test("Leveltexte: kurz, ohne Gedankenstrich und Sternchen", () => {
  assert.equal(new Set(LEVEL.map((l) => l.id)).size, LEVEL.length);
  for (const l of LEVEL) {
    assert.ok(l.name.length <= 16 && l.text.length <= 110 && l.tipp.length <= 110, l.id);
    for (const t of [l.name, l.text, l.tipp]) assert.ok(!/[—–*!]/.test(t), `${l.id}: ${t}`);
  }
});
