import assert from "node:assert/strict";
import {
  ART_ABSTAENDE,
  MENGE_1,
  MENGE_2,
  MENGE_3,
  NOTENBILD_MENGE,
  ablenkerPool,
  akkordName,
  akkordSymbol,
  artVon,
  dreiklang,
  dreiklangLage,
  einzeltonAblenker,
  fremdDur,
  grundstellungVon,
  hauptdreiklang,
  kadenz,
  mengeFuer,
  namenAblenker,
  nachbarTon,
  stellungVon,
  stufendreiklang,
  symbolAblenker,
  tonlistenAblenker,
  umkehrung,
  type Art,
  type DreiklangId,
  type DreiklangStufe,
  type Stellung,
} from "./akkord.ts";
import { grundname, midi, positionVon, tonAusMidi, type Ton } from "./tonhoehe.ts";
import { TONARTEN, gebraeuchlich, tonartVon } from "./tonleiter.ts";

const liste = (g: DreiklangId) => dreiklang(g.grundton, g.art).map((t) => grundname(t.stamm, t.vz)).join(" ");
const id = (stamm: Ton["stamm"], vz: Ton["vz"], art: Art): DreiklangId => ({ grundton: { stamm, vz }, art });
const d = (stamm: Ton["stamm"], vz: Ton["vz"], art: Art) => liste(id(stamm, vz, art));

// Aufbau
assert.equal(d("f", 1, "dur"), "fis ais cis");
assert.equal(d("a", -1, "dur"), "as c es");
assert.equal(d("h", -1, "moll"), "b des f");
assert.equal(d("h", 0, "moll"), "h d fis");
assert.equal(d("c", 1, "moll"), "cis e gis");
assert.equal(d("e", -1, "dur"), "es g b");
assert.equal(d("g", 1, "moll"), "gis h dis");
assert.equal(d("h", 0, "dur"), "h dis fis");
assert.equal(d("d", -1, "dur"), "des f as");
assert.deepEqual(ART_ABSTAENDE.dur, [0, 4, 7]);

// Mengen
assert.equal(MENGE_1.length, 6);
assert.equal(MENGE_2.length, 14);
assert.equal(MENGE_3.length, 23);
assert.equal(NOTENBILD_MENGE.length, 22);
assert.equal(new Set(MENGE_3.map((g) => akkordName(g.grundton, g.art))).size, 23);
assert.deepEqual(MENGE_1.map((g) => akkordName(g.grundton, g.art)), ["C-Dur", "F-Dur", "G-Dur", "a-Moll", "d-Moll", "e-Moll"]);
assert.equal(mengeFuer(3, true).length, 22);
assert.equal(mengeFuer(3).length, 23);
for (const g of MENGE_1) assert.ok(MENGE_2.some((x) => akkordName(x.grundton, x.art) === akkordName(g.grundton, g.art)));
for (const g of MENGE_2) assert.ok(MENGE_3.some((x) => akkordName(x.grundton, x.art) === akkordName(g.grundton, g.art)));
assert.equal(ablenkerPool(3).length, 23);
assert.equal(ablenkerPool(2).length, 17);
assert.equal(ablenkerPool(1).length, 17);

// Namen und Symbole
const nm = (s: Ton["stamm"], vz: Ton["vz"], a: Art) => akkordName({ stamm: s, vz }, a);
const sy = (s: Ton["stamm"], vz: Ton["vz"], a: Art) => akkordSymbol({ stamm: s, vz }, a);
assert.deepEqual([nm("c", 0, "dur"), nm("e", -1, "dur"), nm("h", -1, "dur"), nm("c", 0, "moll"), nm("f", 1, "moll"), nm("h", -1, "moll"), nm("h", 0, "dur")], ["C-Dur", "Es-Dur", "B-Dur", "c-Moll", "fis-Moll", "b-Moll", "H-Dur"]);
assert.deepEqual([sy("c", 0, "dur"), sy("a", 0, "moll"), sy("f", 1, "dur"), sy("f", 1, "moll"), sy("h", -1, "dur"), sy("h", 0, "dur"), sy("h", 0, "moll"), sy("h", -1, "moll"), sy("e", -1, "dur"), sy("a", -1, "dur")], ["C", "Am", "Fis", "Fism", "B", "H", "Hm", "Bm", "Es", "As"]);

// Umkehrungen: Rundreise für alle 23 Dreiklänge
for (const g of MENGE_3) {
  const x = dreiklang(g.grundton, g.art);
  for (const n of [0, 1, 2] as Stellung[]) {
    const u = umkehrung(x, n);
    assert.equal(u.length, 3);
    assert.ok(u.every((t, i) => i === 0 || midi(t) > midi(u[i - 1])), "aufsteigend");
    assert.deepEqual(grundstellungVon(u), x, `${akkordName(g.grundton, g.art)} Stellung ${n}`);
    assert.equal(stellungVon(u), n);
    assert.equal(artVon(u), g.art);
  }
}
assert.equal(artVon([{ stamm: "c", oktave: 4, vz: 0 }, { stamm: "e", oktave: 4, vz: -1 }, { stamm: "g", oktave: 4, vz: -1 }]), "keine");
assert.equal(artVon([{ stamm: "c", oktave: 4, vz: 0 }, { stamm: "d", oktave: 4, vz: 0 }, { stamm: "g", oktave: 4, vz: 0 }]), "keine");

// Nachbartöne
const t4 = (stamm: Ton["stamm"], vz: Ton["vz"] = 0): Ton => ({ stamm, oktave: 4, vz });
assert.deepEqual(nachbarTon(t4("c"), 1), t4("c", 1));
assert.deepEqual(nachbarTon(t4("c", 1), 1), t4("d"));
assert.deepEqual(nachbarTon(t4("d"), 1), t4("e", -1));
assert.deepEqual(nachbarTon(t4("g"), 1), t4("a", -1));
assert.deepEqual(nachbarTon(t4("a"), 1), t4("h", -1));
assert.deepEqual(nachbarTon(t4("c"), -1), { stamm: "h", oktave: 3, vz: 0 });
assert.deepEqual(nachbarTon(t4("h"), 1), { stamm: "c", oktave: 5, vz: 0 });
assert.deepEqual(nachbarTon(t4("h", -1), -1), t4("a"));
// Rundreise: jede Taste einen Halbton höher und wieder tiefer ergibt dieselbe Taste, Namen gebräuchlich
for (let m = 40; m < 90; m++) {
  const t = nachbarTon(tonAusMidi(m), 1);
  assert.equal(midi(t), m + 1);
  assert.equal(midi(nachbarTon(t, -1)), m);
  assert.ok(gebraeuchlich(t));
}

// Hauptdreiklänge und Kadenz (Kontrolldaten)
const haupt = (n: string) => (["T", "S", "D"] as const).map((f) => hauptdreiklang(tonartVon(n), f).symbol).join(" ");
assert.equal(haupt("C-Dur"), "C F G");
assert.equal(haupt("G-Dur"), "G C D");
assert.equal(haupt("F-Dur"), "F B C");
assert.equal(haupt("D-Dur"), "D G A");
assert.equal(haupt("B-Dur"), "B Es F");
assert.equal(haupt("A-Dur"), "A D E");
assert.equal(haupt("Es-Dur"), "Es As B");
assert.equal(kadenz(tonartVon("A-Dur")).map((a) => a.symbol).join(" "), "A D E A");
assert.deepEqual(hauptdreiklang(tonartVon("G-Dur"), "D").toene.map((t) => grundname(t.stamm, t.vz)), ["d", "fis", "a"]);
assert.equal(stufendreiklang(tonartVon("C-Dur"), 2).name, "d-Moll");
assert.equal(stufendreiklang(tonartVon("C-Dur"), 3).name, "e-Moll");
assert.equal(stufendreiklang(tonartVon("C-Dur"), 6).name, "a-Moll");
assert.equal(stufendreiklang(tonartVon("G-Dur"), 4).name, "C-Dur");
assert.equal(stufendreiklang(tonartVon("Es-Dur"), 6).name, "c-Moll");
assert.throws(() => stufendreiklang(tonartVon("C-Dur"), 7));
const fremd = (n: string) => ([2, 3, 6] as const).map((s) => fremdDur(tonartVon(n), s)?.name.replace("-Dur", "") ?? "-").join(" ");
assert.equal(fremd("C-Dur"), "D E A");
assert.equal(fremd("G-Dur"), "A H E");
assert.equal(fremd("F-Dur"), "G A D");
assert.equal(fremd("D-Dur"), "E Fis H");
assert.equal(fremd("B-Dur"), "C D G");
assert.equal(fremd("A-Dur"), "H - Fis");
assert.equal(fremd("Es-Dur"), "F G C");
for (const t of TONARTEN) assert.equal(kadenz(t).length, 4);

// Lage im Notensystem: für jeden Dreiklang der Notenbild-Menge, jede Stellung, beide Schlüssel
for (const g of NOTENBILD_MENGE) {
  for (const n of [0, 1, 2] as Stellung[]) {
    for (const s of ["violin", "bass"] as const) {
      const l = dreiklangLage(g.grundton, g.art, n, s);
      assert.ok(l, `${akkordName(g.grundton, g.art)} Stellung ${n} ${s}: keine Lage`);
      const pos = l.map((t) => positionVon(t, s));
      assert.ok(Math.max(...pos) <= 12 && Math.min(...pos) >= -4, `${akkordName(g.grundton, g.art)} ${n} ${s}: Lage ${pos}`);
      assert.deepEqual(grundstellungVon(l)?.map((t) => grundname(t.stamm, t.vz)), dreiklang(g.grundton, g.art).map((t) => grundname(t.stamm, t.vz)));
    }
  }
}
// Prüfpunkte der Pläne: H-Dur im Bass in allen Stellungen eine Oktave tiefer, Fis-Dur im Violinschlüssel
for (const n of [0, 1, 2] as Stellung[]) {
  assert.ok(dreiklangLage({ stamm: "h", vz: 0 }, "dur", n, "bass"));
  assert.ok(dreiklangLage({ stamm: "f", vz: 1 }, "dur", n, "violin"));
}
assert.equal(dreiklangLage({ stamm: "h", vz: 0 }, "dur", 0, "bass")![0].oktave, 2);

// Ablenker: je Aufgabe jeder Stufe, jede Fassung und Stellung
for (const stufe of [1, 2, 3] as DreiklangStufe[]) {
  for (const g of mengeFuer(stufe)) {
    const loesungsName = akkordName(g.grundton, g.art);
    const pool = ablenkerPool(stufe, g);
    for (const fassung of ["noten", "tonliste", "tasten"] as const) {
      for (const stellung of [0, 1, 2] as Stellung[]) {
        const a = namenAblenker(g, { stufe, fassung, stellung });
        assert.equal(a.length, 3, `${loesungsName} Stufe ${stufe}: ${a.length} Namen-Ablenker`);
        const alle = [loesungsName, ...a.map((x) => x.text)];
        assert.equal(new Set(alle).size, 4, `${loesungsName}: Optionen verschieden`);
        for (const x of a) {
          assert.ok(pool.includes(x.text), `${x.text} nicht im Pool`);
          assert.ok(x.code.length > 0 && x.hinweis.length > 0);
          assert.equal(x.text, akkordName(x.grundton, x.art));
        }
        // keine gleichen Tasten wie die Lösung
        const tastenVon = (id: DreiklangId) => dreiklang(id.grundton, id.art).map((t) => ((midi(t) % 12) + 12) % 12).sort((p, q) => p - q).join();
        const ts = new Set([tastenVon(g), ...a.map((x) => tastenVon({ grundton: x.grundton, art: x.art }))]);
        assert.equal(ts.size, 4, `${loesungsName}: Tasten verschieden`);
      }
    }
    const s = symbolAblenker(g, { stufe });
    assert.equal(s.length, 3, `${akkordSymbol(g.grundton, g.art)} Stufe ${stufe}: ${s.length} Symbol-Ablenker`);
    assert.equal(new Set([akkordSymbol(g.grundton, g.art), ...s.map((x) => x.text)]).size, 4);
    s.forEach((x) => assert.ok(pool.includes(akkordName(x.grundton, x.art))));
    const tl = tonlistenAblenker(g);
    assert.equal(tl.length, 3, `${loesungsName}: ${tl.length} Tonlisten-Ablenker`);
    assert.equal(new Set([liste(g).replaceAll(" ", ", "), ...tl.map((x) => x.text)]).size, 4);
    for (const x of tl) assert.ok(x.text.split(", ").every((w) => gebraeuchlich(w)), x.text);
    for (const frage of ["terz", "quinte"] as const) {
      const e = einzeltonAblenker(g, frage);
      assert.equal(e.length, 3, `${loesungsName} ${frage}: ${e.length} Einzelton-Ablenker`);
      assert.equal(new Set(e.map((x) => x.text)).size, 3);
      const ziel = dreiklang(g.grundton, g.art)[frage === "terz" ? 1 : 2];
      e.forEach((x) => assert.notEqual(x.text, grundname(ziel.stamm, ziel.vz)));
      e.forEach((x) => assert.ok(!["ces", "fes", "his", "eis"].includes(x.text)));
    }
  }
}

// Beispiele aus dem Plan
assert.deepEqual(namenAblenker(id("a", 0, "moll"), { stufe: 1 }).map((x) => x.text), ["A-Dur", "c-Moll", "h-Moll"]);
assert.deepEqual(namenAblenker(id("c", 0, "dur"), { stufe: 1 }).map((x) => x.text), ["c-Moll", "E-Dur", "D-Dur"]);
assert.deepEqual(namenAblenker(id("h", -1, "dur"), { stufe: 2 }).map((x) => x.text), ["H-Dur", "D-Dur", "C-Dur"]);
assert.deepEqual(namenAblenker(id("h", -1, "dur"), { stufe: 2 }).map((x) => x.code), ["b-h-verwechselt", "grundton-falsch", "grundton-buchstabe-daneben"]);
assert.deepEqual(symbolAblenker(id("f", 1, "moll"), { stufe: 3 }).map((x) => x.text), ["Fis", "Am", "Fm"]);
assert.deepEqual(symbolAblenker(id("f", 1, "moll"), { stufe: 2 }).map((x) => x.text), ["Am", "Fm", "Gm"]);
assert.deepEqual(symbolAblenker(id("c", 0, "dur"), { stufe: 1 }).map((x) => x.text), ["Cm", "E", "D"]);
assert.deepEqual(tonlistenAblenker(id("f", 1, "moll")).map((x) => x.text), ["fis, ais, cis", "fis, a, des", "fis, a, d"]);
assert.deepEqual(einzeltonAblenker(id("a", 0, "moll"), "terz").map((x) => x.text), ["cis", "d", "h"]);
assert.deepEqual(einzeltonAblenker(id("f", 0, "dur"), "quinte").map((x) => x.text), ["cis", "h", "d"]);
// Umkehrung: tiefster Ton als Grundton
assert.equal(namenAblenker(id("c", 0, "dur"), { stufe: 3, stellung: 1 }).find((x) => x.code === "tiefster-ton-als-grundton")?.text, "E-Dur");
assert.equal(namenAblenker(id("c", 0, "dur"), { stufe: 3, stellung: 2 }).find((x) => x.code === "tiefster-ton-als-grundton")?.text, "G-Dur");

console.log("akkord: alles richtig");
