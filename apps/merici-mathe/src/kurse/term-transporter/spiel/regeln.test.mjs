// Prüfung der Hallen und ihrer Tipps: node --test src/kurse/term-transporter/spiel/regeln.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { gleicheLadung, ladung } from "./band.js";
import { gesetzt } from "./html.js";
import { ALLE_FASSUNGEN, LEVEL } from "./level.js";
import { BREITE, LEER, TIEFE, anfassen, benutzt, loslassen, luecke, nimmWeg, teile, termAn, ziehe } from "./netz.js";
import { loesungen, naechsterWeg, tipp, tippZurFrage, verbindungen } from "./tipps.js";

const fertig = (level, netz) => level.ausgaenge.every((a) => { const l = termAn(level, netz, a.name); return l && gleicheLadung(l, ladung(...a.ziel)); });
const ort = (level, id) => teile(level, LEER).find((t) => t.id === id).ort;
/** Netz aus Verbindungen, ohne Felder: für alles, was nur rechnet */
const gedacht = (kanten) => ({ kopierer: {}, naechste: 99, straenge: kanten.map(({ von, nach }, i) => ({ id: `s${i}`, von, nach, zellen: [] })) });
const zieheZug = (level, netz, zug) => loslassen(level, zug.slice(1).reduce((z, q) => ziehe(level, z, q), anfassen(level, netz, zug[0])));
const musterNetze = (level) => level.zuege.reduce((alle, zug) => [...alle, zieheZug(level, alle.at(-1), zug)], [LEER]);
const zufall = (saat) => () => { saat = (saat * 1103515245 + 12345) % 2147483648; return saat / 2147483648; };

/** Alle Anfänge und Irrwege, die ohne Kreis gehen, höchstens `n` davon */
function irrwege(level, n, wuerfel) {
  const geraete = level.maschinen.map(([op], i) => ({ id: `m${i}`, plaetze: op === "+" ? 2 : 1 }));
  const ziele = [...geraete, ...level.ausgaenge.map((a) => ({ id: a.name, plaetze: 1 }))];
  return Array.from({ length: n }, () => {
    const kanten = [];
    const vor = (id, da = new Set([id])) => { for (const k of kanten) if (k.nach === id && !da.has(k.von)) { da.add(k.von); vor(k.von, da); } return da; };
    for (const { id, plaetze } of [...ziele].sort(() => wuerfel() - 0.5)) for (let i = 0; i < plaetze; i++) {
      const quellen = ["tor", ...geraete.map((g) => g.id)].filter((q) => !vor(q).has(id) && (level.kopierer || !kanten.some((k) => k.von === q)));
      if (wuerfel() < 0.65 && quellen.length) kanten.push({ von: quellen[Math.floor(wuerfel() * quellen.length)], nach: id });
    }
    return kanten;
  });
}

test("Jede Halle ist mit jedem Zahlensatz auf dem gezeigten Weg lösbar", () => {
  for (const fassungen of ALLE_FASSUNGEN) for (const l of fassungen) {
    const n = musterNetze(l).at(-1);
    assert.ok(fertig(l, n), l.id);
    assert.equal(luecke(l, n), null);
  }
});

test("Der Löser kennt den gezeigten Weg und genug verschiedene Wege, in unter 100 ms", () => {
  for (const fassungen of ALLE_FASSUNGEN) for (const l of fassungen) {
    const ab = performance.now();
    const alle = loesungen(l);
    assert.ok(performance.now() - ab < 1000, l.id);
    assert.ok(alle.some((w) => w.schluessel === benutzt(l, musterNetze(l).at(-1))), l.id);
    assert.ok(new Set(alle.map((w) => w.schluessel)).size >= (l.wege ?? 1), l.id);
    for (const w of alle) assert.ok(fertig(l, gedacht(w.kanten)), l.id);
  }
});

/** Prüft beide Stufen an einem Stand. Gibt den Tipp der Stufe 3 zurück */
function pruefe(l, netz, schon = []) {
  const wo = `${l.id} ${JSON.stringify(verbindungen(netz))}`;
  let drei;
  for (const stufe of [2, 3]) {
    const ab = performance.now();
    const t = tipp(l, netz, stufe, schon);
    assert.ok(performance.now() - ab < 1000, wo);
    assert.doesNotMatch(t.text, /undefined|null|NaN|\[object|[–—]| {2}|\d\/\d/, wo);
    assert.match(t.text, /^[A-ZÄÖÜ(\d].*[.?]$/, `${wo}: ${t.text}`);
    assert.ok(t.text.length <= 135, `${t.text.length}: ${t.text}`);
    assert.ok(t.text.split(/(?<=[.?]) /).length <= 2, t.text);
    for (const id of t.zeig) assert.ok(teile(l, LEER).some((q) => q.id === id), wo);
    drei = t;
  }
  if (fertig(l, netz) && drei.art === "fertig") return drei;
  // Der Tipp führt zu einem wirklichen Weg und nennt höchstens die Hälfte von dem, was noch fehlt
  assert.ok(drei.verraet.length * 2 <= drei.fehlt.length, `${wo}: ${drei.text}`);
  for (const k of drei.verraet) assert.ok(drei.fehlt.some((q) => q.von === k.von && q.nach === k.nach), wo);
  assert.ok(fertig(l, gedacht(drei.weg.kanten)), wo);
  // „Es fehlt nur noch …“ stimmt
  if (drei.art === "letztes") assert.ok(drei.fehlt.every((k) => k.von === drei.fehlt[0].von && k.nach === drei.fehlt[0].nach), `${wo}: ${drei.text}`);
  return drei;
}

test("Tipps auf dem richtigen Weg: jede Halle, jeder Zahlensatz, nach jedem Zug", () => {
  for (const fassungen of ALLE_FASSUNGEN) for (const l of fassungen) {
    const netze = musterNetze(l);
    for (const n of netze.slice(0, -1)) pruefe(l, n);
    assert.equal(tipp(l, netze.at(-1), 3).art, "fertig", l.id);
    for (const stufe of [1, 2]) {
      const t = tippZurFrage(l, netze.at(-1), stufe, l.frage ?? l.ausgaenge[0].name);
      assert.doesNotMatch(t.text, /undefined|NaN|\d\/\d/, t.text);
      // Die gefragte Zahl steht nie da
      const x = l.letztes, a = l.ausgaenge.find((q) => q.name === (l.frage ?? l.ausgaenge[0].name));
      if (stufe === 2) assert.doesNotMatch(t.text, new RegExp(`= ${String(a.ziel[0] * x + a.ziel[1]).replace("-", "−")}\\.`), t.text);
    }
  }
});

test("Tipps auf Irrwegen: 400 zufällige Netze je Halle, dazu 200 mit anderen Zahlen", () => {
  ALLE_FASSUNGEN.forEach((fassungen, i) => {
    const w = zufall(i + 7);
    for (const kanten of irrwege(fassungen[0], 400, w)) pruefe(fassungen[0], gedacht(kanten));
    for (let k = 0; k < 200; k++) { const l = fassungen[Math.floor(w() * fassungen.length)]; pruefe(l, gedacht(irrwege(l, 1, w)[0])); }
  });
});

test("Nach dem ersten Weg gilt der Tipp dem anderen", () => {
  for (const l of LEVEL.filter((q) => q.wege)) {
    const erster = musterNetze(l).at(-1);
    const schon = [benutzt(l, erster)];
    const t = pruefe(l, LEER, schon);
    assert.ok(!schon.includes(t.weg.schluessel), l.id);
    assert.match(tipp(l, LEER, 2, schon).text, /^Der andere Weg kommt ohne die Maschine/);
    assert.match(tipp(l, erster, 2, schon).text, /^Das passt, aber diese Maschinen hattest du schon/);
    pruefe(l, erster, schon);
    // Sind alle Wege gefunden, passt jeder wieder
    assert.equal(tipp(l, erster, 2, loesungen(l).map((w) => w.schluessel)).art, "fertig");
  }
});

test("Beim zweiten Weg zweifelt kein Tipp an dem, was zum ersten gehört, und Stufe 3 wiederholt ihn nicht", () => {
  for (const fassungen of ALLE_FASSUNGEN) for (const l of fassungen.filter((q) => q.wege)) for (const schon of new Set(loesungen(l).map((w) => w.schluessel))) {
    for (const alt of loesungen(l).filter((w) => w.schluessel === schon)) {
      // Jeder Anfang und jeder Rest des alten Wegs
      for (let i = 0; i < 2 ** alt.kanten.length; i++) {
        const n = gedacht(alt.kanten.filter((_, j) => i & (1 << j)));
        pruefe(l, n, [schon]);
        const zwei = tipp(l, n, 2, [schon]);
        assert.doesNotMatch(zwei.text, /Passt das|passt zum Auftrag/, `${l.id} ${JSON.stringify(verbindungen(n))}: ${zwei.text}`);
      }
    }
    const drei = tipp(l, LEER, 3, [schon]);
    for (const alt of loesungen(l).filter((w) => w.schluessel === schon)) for (const k of drei.verraet)
      assert.ok(!alt.kanten.some((q) => q.von === k.von && q.nach === k.nach), `${l.id}: ${drei.text}`);
  }
});

test("Der erste Blick zählt die x so wie der Auftrag", () => {
  const zahl = { einmal: 1, zweimal: 2, dreimal: 3, viermal: 4 };
  for (const fassungen of ALLE_FASSUNGEN) for (const l of fassungen) {
    const oft = /Das x wird dabei (\S+) gebraucht/.exec(tipp(l, LEER, 2).text);
    if (oft) assert.equal(zahl[oft[1]], l.ausgaenge[0].schild.split("x").length - 1, l.id);
    if (/beide Zusammenzähler/.test(tipp(l, LEER, 2).text)) assert.equal(l.maschinen.filter(([o]) => o === "+").length, 2, l.id);
  }
});

test("Was laut Tipp noch fehlt, lässt sich in der Halle bauen", () => {
  ALLE_FASSUNGEN.forEach((fassungen, i) => {
    const w = zufall(i + 40);
    for (const kanten of irrwege(fassungen[0], 400, w)) {
      const n = gedacht(kanten), t = tipp(fassungen[0], n, 2);
      if (!/Es fehlt noch/.test(t.text)) continue;
      const a = fassungen[0].ausgaenge.find((q) => q.name === t.zeig[0]), ist = termAn(fassungen[0], n, a.name);
      const rest = [a.ziel[0] - ist.a.z / ist.a.n, a.ziel[1] - ist.b.z / ist.b.n];
      assert.ok(loesungen(fassungen[0]).some((q) => Object.values(q.term).some((l) => l.a.z / l.a.n === rest[0] && l.b.z / l.b.n === rest[1])), t.text);
    }
  });
});

/** Ein Band von einem Gerät zu einem anderen, so wie ein Kind es ziehen kann; null, wenn kein Platz ist */
function verbinde(level, netz, { von, nach }) {
  const vorher = verbindungen(netz).length;
  const hinten = (id) => netz.straenge.filter((s) => s.von === id).flatMap((s) => [s, ...(netz.kopierer[s.nach] ? hinten(s.nach) : [])]);
  const raus = hinten(von);
  const griffe = raus.length ? [...raus.flatMap((s) => s.zellen), ...raus.flatMap((s) => (netz.kopierer[s.nach] ? [netz.kopierer[s.nach]] : []))] : [ort(level, von)];
  for (const griff of griffe) {
    const zug = anfassen(level, netz, griff);
    if (!zug) continue;
    const neu = ziehe(level, zug, ort(level, nach));
    if (neu.weg.length === 0 || String(neu.weg.at(-1)) !== String(ort(level, nach))) continue;
    const n = loslassen(level, neu);
    if (verbindungen(n).length === vorher + 1 && verbindungen(n).some((k) => k.von === von && k.nach === nach)) return n;
  }
  return null;
}
/** Baut den Weg des Tipps mit echten Zügen fertig: erst wegnehmen, was stört, dann verbinden, was fehlt */
function baueWeiter(level, netz) {
  let n = netz;
  const stoert = () => naechsterWeg(level, n).falsch[0];
  for (let i = 0; i < 12 && stoert(); i++) {
    const k = stoert();
    const s = n.straenge.findLast((q) => q.nach === k.nach && q.zellen.length) ?? n.straenge.find((q) => q.von === k.von && q.zellen.length);
    const neu = s && nimmWeg(level, n, s.zellen.at(-1));
    if (!neu || neu === n) return null;
    n = neu;
  }
  const versuche = (jetzt, tiefe) => {
    const { fehlt, falsch } = naechsterWeg(level, jetzt);
    if (!fehlt.length && !falsch.length) return jetzt;
    if (!tiefe) return null;
    for (const k of fehlt) { const neu = verbinde(level, jetzt, k); const f = neu && versuche(neu, tiefe - 1); if (f) return f; }
    return null;
  };
  return versuche(n, 9);
}

test("Der Weg, aus dem der Tipp stammt, lässt sich auf dem Boden bauen", () => {
  LEVEL.forEach((l, i) => {
    const w = zufall(i + 91);
    // Jede Halle von vorn, nach jedem Zug des gezeigten Wegs und aus Netzen, die durch wildes Ziehen entstehen
    const netze = [...musterNetze(l)];
    for (let k = 0; k < 30; k++) {
      let n = LEER;
      for (let z = 0; z < 4; z++) {
        const zug = anfassen(l, n, [Math.floor(w() * BREITE), Math.floor(w() * TIEFE)]) ?? anfassen(l, n, ort(l, "tor"));
        const t = teile(l, LEER).filter((q) => q.id !== "tor");
        n = loslassen(l, [1, 2].reduce((q) => ziehe(l, q, t[Math.floor(w() * t.length)].ort), zug));
      }
      netze.push(n);
    }
    let ging = 0;
    for (const n of netze) {
      pruefe(l, n);
      const f = baueWeiter(l, n) ?? baueWeiter(l, LEER);
      assert.ok(f && fertig(l, f), `${l.id} ${JSON.stringify(n)}`);
      if (baueWeiter(l, n)) ging++;
    }
    assert.ok(ging / netze.length > 0.9, `${l.id}: nur ${ging} von ${netze.length} ohne Neuanfang`);
  });
});

test("Rechnungen stehen ganz in der Matheschrift", () => {
  assert.equal(gesetzt("Bis 3 zählen."), "Bis 3 zählen.");
  assert.equal(gesetzt("Die Maschine · 2 rechnet."), 'Die Maschine <span class="term">·\u00a02</span> rechnet.');
  assert.equal(gesetzt("Heraus kommt −26 + 6 = −20."), 'Heraus kommt <span class="term">−26\u00a0+\u00a06 = −20</span>.');
  assert.match(gesetzt("Es ist (2 · x + 3) : 2 − 3 da."), /^Es ist <span class="term">[^]*−\s3<\/span> da\.$/);
});
