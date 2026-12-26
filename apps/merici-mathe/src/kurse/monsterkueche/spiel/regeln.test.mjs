import { test } from "node:test";
import assert from "node:assert/strict";
import { wuerfel } from "../../spielwerk/zufall.js";
import { ARTEN } from "./arten.js";
import { KAPITEL } from "./level.js";
import * as R from "./regeln.js";
import { gesucht, rat, tippBlick, tippZug } from "./tipps.js";

const LEVEL = KAPITEL.flatMap((k) => k.level),
  FEST = LEVEL.filter((l) => !l.zufall),
  ZUFALL = LEVEL.at(-1),
  ALLE = [...new Set(LEVEL.flatMap((l) => l.regeln))];
const gast = (regel, mehr = {}) => ({ regel, gefressen: [], ausgespuckt: [], gestrichen: [], widerlegt: [], satt: false, ...mehr });

// ---------- Mitspieler ----------
/** wirft irgendeine Zahl, streicht aber richtig */
function planlos(p, w) {
  const g = p.gaeste.find((x) => !x.satt),
    m = R.offen(p, g);
  if (m.length === 1 || p.portionen < 1) return { art: "tipp", gast: g, regel: w.wahl(m) };
  return { art: "wurf", gast: g, karten: w.wahl(R.alleZuege(p).filter((k) => !R.hindernis(p, g, k))) };
}
/** rät nur und nutzt, was das Spiel nach einem Fehler wieder öffnet */
function raten(p, w) {
  const g = p.gaeste.find((x) => !x.satt),
    regel = w.wahl(p.regeln.filter((r) => !g.gestrichen.includes(r)));
  g.gestrichen = p.regeln.filter((r) => r !== regel);
  return { art: "tipp", gast: g, regel };
}
/** wirft erst eine beliebige Zahl, dann rät es */
function wurfUndRaten(p, w) {
  const g = p.gaeste.find((x) => !x.satt);
  if (g.gefressen.length + g.ausgespuckt.length || p.portionen < 1) return raten(p, w);
  return { art: "wurf", gast: g, karten: w.wahl(R.alleZuege(p).filter((k) => !R.hindernis(p, g, k))) };
}
/** wirft irgendeine Zahl, die etwas verrät: ein Kind, das rechnet, aber nicht optimal wählt */
function ordentlich(p, w) {
  const offen = p.gaeste.filter((x) => !x.satt),
    g = offen.find((x) => R.offen(p, x).length === 1) ?? w.wahl(offen),
    m = R.offen(p, g);
  if (m.length === 1 || p.portionen < 1) return { art: "tipp", gast: g, regel: w.wahl(m) };
  const z = R.alleZuege(p).filter((k) => !R.hindernis(p, g, k)),
    gut = z.filter((k) => new Set(m.map((r) => R.passt(r, R.zahlAus(k)))).size > 1);
  return { art: "wurf", gast: g, karten: w.wahl(gut.length ? gut : z) };
}
const quote = (l, zug, n = 80) => {
  let s = 0;
  for (let i = 1; i <= n; i++) s += R.spieleZuEnde(R.neuePartie(l, i), zug, wuerfel(i)) ? 1 : 0;
  return s / n;
};

// ---------- Regeln ----------
test("Fressen und Ausspucken", () => {
  assert.ok(R.passt("6", 12) && !R.passt("6", 9) && !R.passt("6", 8));
  assert.ok(R.passt("3-9", 12) && !R.passt("3-9", 18) && !R.passt("3-9", 13));
  assert.ok(R.passt("5-10", 35) && !R.passt("5-10", 30));
  assert.deepEqual(R.moeglich(gast("6", { gefressen: [12], ausgespuckt: [9, 8] }), ["2", "3", "4", "5", "6", "9", "10"]), ["6"]);
});
test("Jede Regel kommt nur einmal vor, das zählt beim Schließen mit", () => {
  const [a, b, c] = [gast("2", { satt: true }), gast("6", { gefressen: [36] }), gast("3", { gefressen: [36], ausgespuckt: [10] })],
    p = { regeln: ["2", "3", "6"], gaeste: [a, b, c] };
  assert.deepEqual(R.moeglich(b, p.regeln), ["2", "3", "6"]);
  assert.deepEqual(R.offen(p, b), ["3", "6"]);
  c.ausgespuckt.push(6);
  assert.deepEqual(R.offen({ regeln: ["2", "3", "9"], gaeste: [gast("3", { gefressen: [12] }), gast("2", { gefressen: [12], ausgespuckt: [15] })] },
    gast("9", { gefressen: [18] })), ["9"]);
});
test("Belege stimmen für alle Regeln und Zahlen bis 999 und nennen den Schluss", () => {
  const quer = (n) => [...String(n)].reduce((s, z) => s + +z, 0);
  for (const r of ALLE)
    for (let n = 10; n < 1000; n++) {
      const t = R.begruende(r, n),
        [ja, nein] = r.split("-").map(Number);
      assert.ok(t.startsWith(`${n} `) && t.endsWith(".") && t.length < 90, t);
      assert.ok(!/undefined|NaN| {2}/.test(t), t);
      for (const [, summe, wert] of t.matchAll(/Quersumme ([\d +]+) = (\d+)/g)) assert.equal(summe.split(" + ").reduce((s, z) => s + +z, 0), +wert,
        t), assert.equal(+wert, quer(n), t);
      for (const [, z] of t.matchAll(/endet auf (\d+)/g)) assert.ok(String(n).endsWith(z), t);
      for (const [, a, b] of t.matchAll(/ist (\d+) · (\d+)/g)) assert.equal(a * b, n, t);
      for (const [, g] of t.matchAll(/ist (gerade|ungerade)/g)) assert.equal(g === "gerade", n % 2 === 0, t);
      for (const [, z, nicht, d] of t.matchAll(/(\d+) ist (nicht |auch )?durch (\d+) teilbar/g)) assert.equal(+z % +d === 0, nicht !== "nicht ", t);
      for (const [, z, a, b] of t.matchAll(/(\d+) ist durch (\d+) teilbar, durch (\d+) nicht/g)) assert.ok(z % a === 0 && z % b !== 0, t);
      for (const [, nicht, d] of t.matchAll(/darum (nicht |auch )?durch (\d+) teilbar/g)) assert.equal(n % d === 0, nicht !== "nicht ", t);
      // der Schluss nennt den Teiler, auf den es ankommt
      const kommtAn = n % ja || !nein ? ja : nein;
      if (kommtAn !== 6) assert.match(t, new RegExp(`durch ${kommtAn} (teilbar|nicht)|durch ${kommtAn}\\.|(un)?gerade`), t);
      else assert.match(t, /durch [236] teilbar/, t);
    }
});
test("Hindernisse kosten nichts", () => {
  const p = R.neuePartie(LEVEL[3]),
    g = p.gaeste[0],
    k = (z) => ({ id: 90 + z, z });
  p.stellen = 2;
  assert.equal(R.hindernis(p, g, []), "leer");
  assert.equal(R.hindernis(p, g, [k(0), k(4)]), "null");
  assert.equal(R.hindernis(p, g, [k(4)]), "kurz");
  g.gefressen.push(12);
  assert.equal(R.hindernis(p, g, [k(1), k(2)]), "doppelt");
  assert.equal(R.hindernis(p, g, [k(2), k(1)]), null);
  p.portionen = 0;
  assert.equal(R.hindernis(p, g, [k(2), k(1)]), "alle");
  g.satt = true;
  assert.equal(R.hindernis(p, g, [k(2), k(1)]), "satt");
  assert.equal(R.wirf(p, g, [k(2), k(1)]), null);
});
test("Ein Wurf kostet eine Portion und füllt die Hand auf", () => {
  const p = R.neuePartie(LEVEL[0], 1, true);
  assert.deepEqual(p.hand.map((k) => k.z), [1, 4, 2, 9, 5]);
  assert.deepEqual(R.wirf(p, p.gaeste[0], [p.hand[0], p.hand[2]]), { zahl: 12, frisst: true });
  assert.equal(p.portionen, 2);
  assert.equal(p.hand.length, R.HAND);
  assert.equal(new Set(p.hand.map((k) => k.id)).size, R.HAND);
  assert.deepEqual([p.hand[1].z, p.hand[3].z, p.hand[4].z], [4, 9, 5]);
});
test("Falscher Tipp: Gegenbeispiel widerlegt ihn, Portionen gehen ab, alles Übrige ist wieder offen", () => {
  const g = gast("6", { gefressen: [312], gestrichen: ["2", "6", "9"] }),
    p = { regeln: ["2", "3", "6", "9"], portionen: 5, stellen: 3, gaeste: [g] };
  const e = R.tippe(p, g, "3");
  assert.deepEqual([p.portionen, e.hatte, e.richtig, e.aus, e.bekannt], [5 - R.STRAFE, 5, false, false, false]);
  assert.notEqual(R.passt("3", e.zahl), R.passt("6", e.zahl));
  assert.equal(String(e.zahl).length, 3);
  assert.ok(g.ausgespuckt.includes(e.zahl));
  R.oeffne(p, g);
  assert.deepEqual(g.gestrichen, ["3"]);
  // Regeln satter Gäste bleiben gestrichen, frühere falsche Tipps auch
  p.portionen = 9;
  p.gaeste.push(gast("2", { satt: true }));
  g.gestrichen = ["2", "3", "6"];
  R.tippe(p, g, "9");
  R.oeffne(p, g);
  assert.deepEqual(g.gestrichen, ["2", "3", "9"]);
  const h = gast("6", { ausgespuckt: [135] });
  const f = R.tippe({ regeln: ["3", "6"], portionen: 3, stellen: 3 }, h, "3");
  assert.deepEqual([f.bekannt, f.zahl, f.aus], [true, 135, true]);
});
test("Zu je zwei Regeln gibt es ein Gegenbeispiel", () => {
  const paare = ALLE.flatMap((a) => ALLE.filter((b) => a !== b).map((b) => [a, b]));
  for (const [a, b] of paare) for (const s of [2, 3]) assert.equal(String(R.gegenbeispiel(a, b, [], s)).length, s, `${a} ${b}`);
});

// ---------- Level ----------
test("Level: Aufbau und Texte", () => {
  assert.equal(KAPITEL.length, 3);
  assert.ok(LEVEL.length >= 7 && LEVEL.length <= 10);
  assert.equal(new Set(LEVEL.map((l) => l.id)).size, LEVEL.length);
  assert.ok(ZUFALL.zufall && ZUFALL.id === "monster-zufall");
  for (const l of LEVEL) {
    for (const t of [l.name, l.text, l.tipp]) assert.ok(!/[–—*]/.test(t) && t.length <= 110, t);
    assert.ok(l.gaeste.every((g) => ARTEN[g]) && new Set(l.gaeste).size === l.gaeste.length, l.id);
    assert.ok(l.regeln.length > l.gaeste.length);
  }
  for (const a of Object.keys(ARTEN)) assert.ok(LEVEL.some((l) => l.gaeste.includes(a)), `${a} kommt vor`);
});
test("Jedes Level ist schaffbar, welche Regeln und Kekse auch kommen", () => {
  for (const l of FEST) {
    if (l.fest) assert.ok(R.spieleZuEnde(R.neuePartie(l, 1, true), R.denkzug), l.id);
    assert.ok(quote(l, R.denkzug) >= 0.97, `${l.id}: ${quote(l, R.denkzug)}`);
  }
});
test("Jede neue Partie hat andere Geheimnisse", () => {
  for (const l of LEVEL) {
    const lagen = Array.from({ length: 40 }, (_, i) => R.neuePartie(l, i + 1)),
      erste = new Set(lagen.map((p) => p.gaeste.map((g) => g.regel).join()));
    assert.ok(erste.size >= Math.min(3, l.regeln.length), l.id);
    assert.ok(new Set(lagen.map((p) => p.hand.map((k) => k.z).join(""))).size > 30, l.id);
  }
});
test("Zufallslagen sind schaffbar und gemischt", () => {
  for (let s = 1; s <= 60; s++) {
    const p = R.neuePartie(ZUFALL, s);
    assert.equal(p.regeln.length, 8);
    assert.equal(p.regeln.filter((r) => r.includes("-")).length, 3);
    assert.equal(new Set(p.gaeste.map((g) => g.regel)).size, 3);
    assert.ok(R.spieleZuEnde(p, R.denkzug), `Saat ${s}`);
  }
});
test("Aus fast jeder Hand lässt sich für jeden Gast eine Zahl legen, die etwas verrät", () => {
  let alle = 0,
    gut = 0;
  for (const l of LEVEL)
    for (let i = 1; i < 25; i++) {
      const p = R.neuePartie(l, i),
        w = wuerfel(i);
      for (let zug = 0; zug < 40 && p.portionen > 0; zug++) {
        const offen = p.gaeste.filter((g) => R.offen(p, g).length > 1),
          verraet = (g, k) => !R.hindernis(p, g, k) && new Set(R.offen(p, g).map((r) => R.passt(r, R.zahlAus(k)))).size > 1;
        if (!offen.length) break;
        alle++;
        if (offen.every((g) => R.alleZuege(p).some((k) => verraet(g, k)))) gut++;
        R.wirf(p, w.wahl(p.gaeste), w.wahl(R.alleZuege(p)));
      }
    }
  assert.ok(gut / alle > 0.99, `${gut} von ${alle}`);
});
test("Ohne Mathematik klappt es meist nicht, mit ordentlichem Rechnen meist", (t) => {
  for (const l of LEVEL) {
    const q = [R.denkzug, ordentlich, planlos, raten, wurfUndRaten].map((z) => quote(l, z));
    t.diagnostic(`${l.id}: gezielt ${q[0]}, ordentlich ${q[1]}, beliebige Zahlen ${q[2]}, raten ${q[3]}, ein Wurf und raten ${q[4]}`);
    assert.ok(q[3] < 0.5 && q[4] < 0.4, l.id);
    assert.ok(q[1] >= 0.7, l.id);
    assert.ok(q[2] < (l.stellen === 2 ? 0.9 : 0.6), l.id); // bei wenigen Regeln verrät fast jede Zahl etwas, richtig streichen muss man trotzdem
  }
});

// ---------- Tippstufen ----------
const pruefeText = (x) => {
  const roh = x.replace(/<[^>]+>/g, "");
  assert.ok(!/[–—*]|undefined|NaN| {2}/.test(roh) && roh.length <= 150 && roh.endsWith("."), roh);
};
/** Folgt Stufe 3 Wort für Wort und wählt beim Wurf irgendeine Zahl, auf die der Tipp passt. Gibt zurück, ob es am Ende raten musste */
function nachTipp(p, w, stoer = () => {}) {
  let dran = 0,
    geraten = false;
  for (let i = 0; i < 300 && !R.alleSatt(p); i++) {
    stoer(p, w, i);
    const t = rat(p, dran),
      g = t.gast,
      m = R.offen(p, g);
    const hier = p.gaeste[dran];
    for (const x of [tippBlick(t), tippBlick(t, hier), tippZug(t), tippZug(t, hier)]) pruefeText(x);
    // Bei einem anderen Gast beginnt der Tipp mit dem Wechsel, sonst ginge der Wurf ins falsche Maul
    if (t.art !== "nichts") assert.equal(tippZug(t, hier).startsWith(`Tippe auf ${ARTEN[g.monster].name}`), g !== hier, tippZug(t, hier));
    dran = p.gaeste.indexOf(g);
    if (t.art === "zurueck") assert.ok(g.gestrichen.includes(t.regel) && m.includes(t.regel) && t.zahl === m.filter((r) => g.gestrichen.includes(r)).length);
    if (t.art === "streichen") assert.notEqual(R.passt(t.regel, t.zahl), g.gefressen.includes(t.zahl));
    if (t.art === "streichen" || t.art === "vergeben") assert.ok(!m.includes(t.regel) && !g.gestrichen.includes(t.regel));
    if (["zurueck", "streichen", "vergeben"].includes(t.art)) R.streiche(g, t.regel);
    else if (t.art === "nennen") assert.ok(R.tippe(p, g, t.regel).richtig);
    else if (t.art === "raten") {
      geraten = true;
      if (R.tippe(p, g, w.wahl(t.regeln)).aus) return { geraten, satt: false };
      R.oeffne(p, g);
    } else {
      const zahl = t.art === "werfen" ? w.wahl(t.zahlen) : null,
        karten = R.alleZuege(p).filter((k) => !R.hindernis(p, g, k) && (zahl === null || R.zahlAus(k) === zahl));
      if (zahl !== null) {
        assert.ok(R.passt(t.ja, zahl) && !R.passt(t.nein, zahl) && zahl % 10 === t.ende);
        assert.ok(!tippZug(t).includes(zahl), "die Zahl selbst steht nicht im Tipp");
        assert.ok(t.zahlen.every((n) => new Set(m.map((r) => R.passt(r, n))).size === 2), "jede solche Zahl schließt etwas aus");
      }
      assert.ok(R.wirf(p, g, w.wahl(karten)));
    }
  }
  return { geraten, satt: R.alleSatt(p) };
}
test("Tipps: Wer Stufe 3 folgt, macht in jedem Level alle Gäste satt, ohne zu raten", () => {
  for (const l of LEVEL)
    for (let i = 1; i <= 50; i++) assert.deepEqual(nachTipp(R.neuePartie(l, i, i === 1 && !!l.fest), wuerfel(i)), { geraten: false, satt: true }, `${l.id}, Saat ${i}`);
});
test("Tipps: nach Fehlern weiter vom jetzigen Stand aus", (t) => {
  // das Kind streicht zwischendurch wild und verschwendet am Anfang eine Portion
  const stoer = (p, w, i) => {
    const g = w.wahl(p.gaeste.filter((x) => !x.satt));
    if (i % 5 === 1 && i < 30) R.streiche(g, w.wahl(p.regeln));
    if (i === 2) R.wirf(p, g, w.wahl(R.alleZuege(p).filter((k) => !R.hindernis(p, g, k))));
  };
  let satt = 0,
    alle = 0;
  for (const l of LEVEL.slice(1))
    for (let i = 1; i <= 30; i++) (satt += nachTipp(R.neuePartie(l, i), wuerfel(i), stoer).satt), alle++;
  t.diagnostic(`mit Fehlern satt: ${satt} von ${alle}`);
  assert.ok(satt / alle > 0.95, `${satt} von ${alle}`);
});
test("Tipps verraten kein Geheimnis: andere geheime Regel, gleicher Zettel, gleicher Tipp", () => {
  for (const l of LEVEL)
    for (let i = 1; i <= 10; i++) {
      const p = R.neuePartie(l, i),
        w = wuerfel(i);
      for (let k = 0; k < 3; k++) R.wirf(p, w.wahl(p.gaeste), w.wahl(R.alleZuege(p)));
      const texte = () => ((t) => tippBlick(t) + tippZug(t))(rat(p, 0)),
        vorher = texte();
      for (const g of p.gaeste) g.regel = "7";
      assert.equal(texte(), vorher, l.id);
    }
});
test("Gesuchte Zahl: Die Beschreibung mit Teilern meint genau die richtigen Zahlen", () => {
  assert.equal(gesucht("3", "9"), "die durch 3, aber nicht durch 9 teilbar ist");
  assert.equal(gesucht("2-3", "2-4"), "die durch 4, aber nicht durch 3 teilbar ist");
  for (const a of ALLE)
    for (const b of ALLE) {
      const zahlen = Array.from({ length: 900 }, (_, i) => i + 100),
        gut = zahlen.filter((n) => R.passt(a, n) && !R.passt(b, n));
      if (a === b || !gut.length) continue;
      const [ja, nein = ""] = gesucht(a, b).split("aber nicht"),
        teiler = (x) => [...x.matchAll(/durch (\d+)/g)].map((t) => +t[1]);
      if (/passt/.test(ja)) continue; // nennt die beiden Regeln beim Namen
      assert.deepEqual(zahlen.filter((n) => teiler(ja).every((t) => n % t === 0) && teiler(nein).every((t) => n % t)), gut, `${a} ohne ${b}`);
    }
});
test("Tipps ohne Portionen: erst raten lassen, beim Streichen auf Verdacht nicht zurückrufen", () => {
  const p = R.neuePartie(LEVEL[4], 3),
    g = p.gaeste[1];
  p.portionen = 0;
  const t = rat(p, 1),
    m = R.offen(p, g);
  assert.deepEqual([t.art, t.gast, t.regeln], ["raten", g, m]);
  assert.match(tippBlick(t), /beendet den Abend/);
  assert.match(tippZug(t), /Streiche bei Bolle alle Regeln bis auf eine/);
  // Das Kind streicht auf Verdacht, bis eine Regel übrig ist: Der Tipp bleibt dabei
  for (const r of m.slice(1)) {
    R.streiche(g, r);
    assert.equal(rat(p, 1).art, "raten");
    assert.ok(!rat(p, 1).regeln.includes(r));
  }
  assert.match(tippZug(rat(p, 1)), new RegExp(`^Die Notizen verraten nicht mehr, jetzt musst du raten. Nenne „durch ${m[0]}“`));
  R.streiche(g, m[0]);
  assert.equal(rat(p, 1).art, "zurueck"); // alles gestrichen
  p.portionen = 1;
  R.streiche(g, m[0]);
  assert.equal(rat(p, 1).art, "zurueck"); // mit Portionen lohnt sich ein Wurf mehr als eine Vermutung
  for (const x of p.gaeste) x.satt = true;
  assert.equal(rat(p).art, "fertig");
});
test("Tipps: Zahl der zu viel gestrichenen Regeln, „nicht zu beiden“ nur wenn beides geht, Level 9 beginnt wie in Stufe 1 mit 2 und 3", () => {
  const p = R.neuePartie(LEVEL[8], 1);
  for (const r of p.regeln.slice(0, 7)) R.streiche(p.gaeste[0], r);
  assert.match(tippBlick(rat(p)), /sind 7 Regeln zu viel gestrichen/);
  p.gaeste[0].gestrichen = [p.regeln[0]];
  assert.match(tippBlick(rat(p)), /ist eine Regel zu viel gestrichen/);
  const blick = (ja, nein) => tippBlick({ art: "werfen", gast: p.gaeste[0], regeln: p.regeln, ja, nein });
  assert.match(blick("2", "3"), /aber nicht zu beiden\.$/);
  assert.match(blick("2-3", "9"), /„durch 9“ passt\.$/);
  let zweiDrei = 0;
  for (let i = 1; i <= 40; i++) zweiDrei += [rat(R.neuePartie(LEVEL[8], i))].filter((t) => [t.ja, t.nein].sort().join() === "2,3").length;
  assert.ok(zweiDrei >= 36, `${zweiDrei} von 40`);
});
