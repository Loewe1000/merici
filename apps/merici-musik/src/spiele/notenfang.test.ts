// Tests: Notenfang (Regeln, Schwärme, Punkte, Laterne, Rundenlängen, Texte).
import test from "node:test";
import assert from "node:assert/strict";
import React, { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { geometrie, Notensystem } from "@schule/noten/src/Notensystem";
import { midi, tonAn } from "@schule/noten/src/tonhoehe";
import {
  antworte, aktuelleArt, aktuellePos, aufloesungText, blitzfaenger, erzeugeRunde, flugDauerFuer, ganzerHimmel, hilfeSichtbar, hilfeZeigen,
  hilfslinienFuer, hinweisText, istTritonus, kaeferSchwarm, kategorie, knifflig, MERKREIHE, NOTENFANG, platzText, poolVon, RAND_SPIELER, richtigerStamm,
  SPIELERTYPEN, simuliere, stammAn, start, sterneAn, STUFEN, tick, vorschauNoten, MUSTER_SPIELER, STAMM_TASTEN, NACHRUECKEN,
  type Schluessel, type Stufe, type Zustand,
} from "./notenfang";
import { spielGeometrie } from "./notation";

// packages/noten/*.tsx nutzt die klassische JSX-Umwandlung unter tsx
(globalThis as { React?: unknown }).React = React;

const STUFEN_N: Stufe[] = [1, 2, 3];
const SCHLUESSEL: Schluessel[] = ["violin", "bass"];
const SEEDS = Array.from({ length: 200 }, (_, i) => i + 1);

const falscherStamm = (z: Zustand) => STAMM_TASTEN.find((s) => s !== richtigerStamm(z) && !z.falsch.includes(s))!;
/** bis zum Ende der Wartezeit weiterlaufen lassen */
const warteBisNaechste = (z: Zustand): Zustand => { let n = z; for (let i = 0; i < 100 && n.phase === "weiter"; i++) n = tick(n, 0.1); return n; };

test("Runden: Länge, Bereich, Abdeckung, keine Wiederholung, Schwärme zu viert", () => {
  for (const schluessel of SCHLUESSEL) for (const stufe of STUFEN_N) for (const seed of SEEDS) {
    const runde = erzeugeRunde(stufe, schluessel, seed);
    const pool = poolVon(stufe);
    const d = STUFEN[stufe];
    assert.equal(runde.schwaerme.length, d.schwaerme);
    const alle = runde.schwaerme.flatMap((s) => s.positionen);
    assert.equal(alle.length, d.schwaerme * 4);
    for (const s of runde.schwaerme) assert.equal(s.positionen.length, 4);
    for (const p of alle) assert.ok(pool.includes(p), `${stufe}/${seed}: Position ${p} im Bereich`);
    for (const p of pool) assert.ok(alle.includes(p), `${schluessel} ${stufe}/${seed}: Position ${p} kommt vor`);
    alle.forEach((p, i) => { if (i > 0) assert.notEqual(p, alle[i - 1], `${stufe}/${seed}: keine direkte Wiederholung`); });
    assert.deepEqual(runde, erzeugeRunde(stufe, schluessel, seed), "gleicher Seed, gleiche Runde");
  }
});

test("Stufe 1 hat nur Linien, Stufe 2 bleibt im System, Stufe 3 nutzt Hilfslinien", () => {
  assert.deepEqual(poolVon(1), [0, 2, 4, 6, 8]);
  assert.deepEqual(poolVon(2), [0, 1, 2, 3, 4, 5, 6, 7, 8]);
  assert.equal(poolVon(3).length, 17);
  assert.equal(Math.min(...poolVon(3)), -4);
  assert.equal(Math.max(...poolVon(3)), 12);
});

test("Schritte nur aus der Tabelle der Stufe, nie Tritonus, nie drei gleiche Schritte, Umkehr, ein Melodie-Schwarm in der Mitte, Rand selten", () => {
  for (const schluessel of SCHLUESSEL) for (const stufe of STUFEN_N) {
    let umkehrSchwaerme = 0;
    let normale = 0;
    for (const seed of SEEDS) {
      const runde = erzeugeRunde(stufe, schluessel, seed);
      const d = STUFEN[stufe];
      const melodien = runde.schwaerme.filter((s) => s.art === "melodie");
      assert.equal(melodien.length, 1, "genau ein Melodie-Schwarm");
      assert.equal(runde.schwaerme.indexOf(melodien[0]), Math.floor(d.schwaerme / 2), "in der Mitte");
      const pool = poolVon(stufe);
      const rand = [pool[0], pool[pool.length - 1]];
      const anfaenge: boolean[] = [];
      runde.schwaerme.forEach((sw) => {
        const p = sw.positionen;
        for (let i = 1; i < 4; i++) {
          const schritt = Math.abs(p[i] - p[i - 1]);
          if (sw.art === "normal") assert.ok(d.schritte.includes(schritt), `Schritt ${schritt} in Stufe ${stufe}`);
          else assert.ok(schritt <= 2 && schritt >= 1, "Melodie: Sekunde oder Terz");
        }
        for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) assert.ok(!istTritonus(p[i], p[j], schluessel), `kein Tritonus in ${p.join(",")} (${schluessel})`);
        const schr = [p[1] - p[0], p[2] - p[1], p[3] - p[2]];
        if (sw.art === "normal") {
          assert.ok(!(schr[0] === schr[1] && schr[1] === schr[2]), "nie drei gleiche Schritte");
          normale++;
          if (schr.some((s) => Math.sign(s) !== Math.sign(schr[0]))) umkehrSchwaerme++;
        }
        anfaenge.push(rand.includes(p[0]));
        const fenster = anfaenge.slice(-3).filter(Boolean).length;
        assert.ok(fenster <= 1, "Rand als Anfang höchstens jeden dritten Schwarm");
      });
    }
    assert.ok(umkehrSchwaerme >= normale / 2, `Richtungsumkehr in mindestens der Hälfte der Schwärme (Stufe ${stufe}: ${umkehrSchwaerme}/${normale})`);
  }
});

test("Tritonus über die Halbtonzahl: h und f in beiden Richtungen, im Bass an anderen Positionen", () => {
  // Violin: h = Position 4, f = Position 8 (und eine Oktave tiefer 1)
  assert.ok(istTritonus(4, 8, "violin"));
  assert.ok(istTritonus(8, 4, "violin"));
  assert.ok(!istTritonus(4, 6, "violin"));
  // Bass: unterste Linie ist g, also h = Position 2, f = Position 6
  assert.ok(istTritonus(2, 6, "bass"));
  assert.ok(istTritonus(6, 2, "bass"));
  assert.ok(!istTritonus(4, 8, "bass"));
  assert.equal(Math.abs(midi(tonAn(4, "violin")) - midi(tonAn(8, "violin"))), 6);
});

test("Muster-Spieler und Randspieler verlieren in über 90 Prozent der Seeds", () => {
  for (const stufe of STUFEN_N) for (const typ of [MUSTER_SPIELER, RAND_SPIELER]) {
    const verloren = SEEDS.filter((seed) => simuliere(typ, stufe, seed).ausgang === "verloren").length;
    assert.ok(verloren / SEEDS.length > 0.9, `${typ.name} Stufe ${stufe}: ${verloren} von ${SEEDS.length} verloren`);
  }
});

test("Zufälliges Raten verliert in über 95 Prozent der Seeds", () => {
  for (const stufe of STUFEN_N) {
    const verloren = SEEDS.filter((seed) => simuliere(SPIELERTYPEN.E, stufe, seed).ausgang === "verloren").length;
    assert.ok(verloren / SEEDS.length > 0.95, `Stufe ${stufe}: ${verloren} von ${SEEDS.length}`);
  }
});

test("Punktetabelle: erster Fehler, zweiter Fehler, Durchlass ohne und nach Fehler", () => {
  const runde = erzeugeRunde(2, "violin", 5);
  // 1. falsche Taste: +1, Note gelb, Bremse
  let z = start(runde);
  z = antworte(z, falscherStamm(z));
  assert.equal(z.punkte, 1);
  assert.equal(z.falsch.length, 1);
  assert.equal(z.bremse, 2.5);
  assert.equal(z.phase, "flug");
  // richtig nach Fehler: kein weiterer Punkt
  z = antworte(z, richtigerStamm(z)!);
  assert.equal(z.punkte, 1);
  assert.equal(z.phase, "weiter");
  assert.equal(z.laterne, 0, "kein Funke nach einem Fehler");
  assert.equal(z.fehlerfrei[0], false);
  // 2. falsche Taste an derselben Note: insgesamt 2, Auflösung
  z = start(runde);
  z = antworte(z, falscherStamm(z));
  z = antworte(z, falscherStamm(z));
  assert.equal(z.punkte, 2);
  assert.equal(z.phase, "weiter");
  assert.ok(z.loesung && z.geist, "richtige Taste leuchtet, Note verblasst");
  // Durchlass ohne Fehler: +2
  z = start(runde);
  z = tick(z, z.dauer + 0.01);
  assert.equal(z.punkte, 2);
  assert.equal(z.letzt?.art, "durchlass");
  // Durchlass nach einem Fehler: insgesamt 2 (+1)
  z = start(runde);
  z = antworte(z, falscherStamm(z));
  assert.equal(z.punkte, 1);
  for (let i = 0; i < 400 && z.phase === "flug"; i++) z = tick(z, 0.1);
  assert.equal(z.punkte, 2);
  // Je Note höchstens zwei Punkte
  z = start(runde);
  z = antworte(z, falscherStamm(z));
  z = antworte(z, falscherStamm(z));
  assert.ok(z.punkte <= 2);
  // dieselbe falsche Taste noch einmal: kostet nichts
  z = start(runde);
  const f = falscherStamm(z);
  z = antworte(z, f);
  const nach = antworte(z, f);
  assert.equal(nach.punkte, 1);
  assert.equal(nach, z);
});

test("Herzen: Stufe 1 vier Herzen (Schluss bei 8), Stufe 2 und 3 drei Herzen (Schluss bei 6)", () => {
  assert.deepEqual([1, 2, 3].map((s) => STUFEN[s as Stufe].herzen), [4, 3, 3]);
  assert.deepEqual([1, 2, 3].map((s) => STUFEN[s as Stufe].schluss), [8, 6, 6]);
  for (const stufe of STUFEN_N) {
    const d = STUFEN[stufe];
    assert.equal(d.herzen * 2, d.schluss);
    // genau schluss − 1 Punkte: noch geschafft; schluss Punkte: verloren
    let z = start(erzeugeRunde(stufe, "violin", 3));
    for (let k = 0; k < d.schluss - 1; k++) {
      z = antworte(z, falscherStamm(z));
      if (z.falsch.length === 2) z = warteBisNaechste(z);
      if (z.falsch.length === 1 && k % 2 === 0) { z = antworte(z, richtigerStamm(z)!); z = warteBisNaechste(z); }
    }
    assert.ok(z.punkte < d.schluss);
    assert.equal(z.verlorenBald, false);
  }
  const z0 = start(erzeugeRunde(1, "violin", 3));
  let z = z0;
  for (let i = 0; i < 4; i++) { z = antworte(z, falscherStamm(z)); z = antworte(z, falscherStamm(z)); z = warteBisNaechste(z); if (z.phase === "ende") break; }
  assert.equal(z.punkte, 8);
  assert.equal(z.phase, "ende");
  assert.equal(z.ausgang, "verloren");
});

test("Laterne: Funke nur im ersten Versuch und unter der halben Flugzeit; acht Funken rufen einen Käfer-Schwarm; höchstens zwei", () => {
  const runde = erzeugeRunde(1, "violin", 11);
  let z = start(runde);
  // zu langsam (über die halbe Flugzeit): kein Funke
  z = tick(z, z.dauer / 2 + 0.2);
  z = antworte(z, richtigerStamm(z)!);
  assert.equal(z.laterne, 0);
  z = warteBisNaechste(z);
  // schnell: Funke
  z = antworte(z, richtigerStamm(z)!);
  assert.equal(z.laterne, 1);
  z = warteBisNaechste(z);
  // nach einem Fehler: kein Funke
  z = antworte(z, falscherStamm(z));
  z = antworte(z, richtigerStamm(z)!);
  assert.equal(z.laterne, 1);
  // alles schnell bis zum Ende: höchstens zwei Käfer-Schwärme, Laterne bleibt im Rahmen
  const sim = simuliere(SPIELERTYPEN.A, 1, 11);
  assert.equal(sim.kaeferGerufen, 2);
  assert.equal(sim.zustand.folge.filter((s) => s.art === "kaefer").length, 2);
  assert.ok(sim.zustand.laterne <= 8);
});

test("Leuchtkäfer kosten nie Herzen; Käfer-Schwarm folgt auf den Schwarm, in dem die Laterne voll wurde", () => {
  const runde = erzeugeRunde(1, "violin", 12);
  let z = start(runde);
  // acht schnelle Fänge füllen die Laterne (zwei Schwärme), danach kommt der Käfer-Schwarm
  for (let i = 0; i < 8; i++) { z = antworte(z, richtigerStamm(z)!); z = warteBisNaechste(z); }
  assert.equal(z.kaeferGerufen, 1);
  assert.equal(aktuelleArt(z), "kaefer");
  assert.equal(z.laterne, 0);
  const vorher = z.punkte;
  // Fehler und Durchlass bei Käfern kosten nichts
  z = antworte(z, falscherStamm(z));
  z = antworte(z, falscherStamm(z));
  z = warteBisNaechste(z);
  z = tick(z, z.dauer + 0.1);
  z = warteBisNaechste(z);
  assert.equal(z.punkte, vorher);
  assert.equal(z.kaeferGefangen, 0);
});

test("Laterne und Funkeln ändern das Bestehen nie: gleiches Ergebnis mit und ohne Leuchtkäfer", () => {
  for (const stufe of STUFEN_N) for (const typ of [SPIELERTYPEN.A, SPIELERTYPEN.B, SPIELERTYPEN.D]) {
    for (const seed of SEEDS.slice(0, 60)) {
      const mit = simuliere(typ, stufe, seed);
      const ohne = simuliere(typ, stufe, seed, "violin", 0);
      assert.equal(mit.ausgang, ohne.ausgang, `${typ.name} Stufe ${stufe} Seed ${seed}`);
      assert.equal(mit.punkte, ohne.punkte, `${typ.name} Stufe ${stufe} Seed ${seed}: gleiche Punkte`);
    }
  }
});

test("Käfer-Schwarm: vier Töne, ohne Tritonus, deterministisch, fängt nicht mit dem Ende des vorigen an", () => {
  for (const schluessel of SCHLUESSEL) for (const stufe of STUFEN_N) for (const seed of SEEDS.slice(0, 40)) {
    const runde = erzeugeRunde(stufe, schluessel, seed);
    for (const nr of [0, 1]) {
      const sw = kaeferSchwarm(runde, nr, 4);
      assert.equal(sw.art, "kaefer");
      assert.equal(sw.positionen.length, 4);
      assert.notEqual(sw.positionen[0], 4);
      for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) assert.ok(!istTritonus(sw.positionen[i], sw.positionen[j], schluessel));
      for (const p of sw.positionen) assert.ok(poolVon(stufe).includes(p));
      assert.deepEqual(sw, kaeferSchwarm(runde, nr, 4));
    }
  }
});

test("Bremse: Der Flug steht nach dem ersten Fehler höchstens 2,5 s, die Meldung bleibt bis zur Mindestzeit", () => {
  for (const stufe of STUFEN_N) {
    let z = start(erzeugeRunde(stufe, "violin", 4));
    z = tick(z, 1);
    const flug = z.flug;
    z = antworte(z, falscherStamm(z));
    for (let i = 0; i < 24; i++) z = tick(z, 0.1);
    assert.ok(Math.abs(z.flug - flug) < 1e-6, "steht 2,4 s lang");
    for (let i = 0; i < 2; i++) z = tick(z, 0.1);
    assert.ok(Math.abs(z.flug - flug - 0.1) < 1e-6, "nach 2,5 s geht es weiter");
    // Meldung: Mindestzeit 4 s (Stufe 1 und 2), 2,5 s (Stufe 3)
    const minZeit = STUFEN[stufe].meldeZeit;
    assert.equal(minZeit, stufe === 3 ? 2.5 : 4);
    let y = start(erzeugeRunde(stufe, "violin", 4));
    y = antworte(y, falscherStamm(y));
    const m = y.meldungen[0];
    assert.ok(Math.abs(m.bis - y.t - minZeit) < 1e-9);
    y = tick(y, minZeit - 0.05);
    assert.equal(y.meldungen.length, 1, "noch zu sehen");
    y = tick(y, 0.1);
    assert.equal(y.meldungen.length, 0, "danach weg");
  }
});

test("Warteschlange: Die Zeit des nächsten beginnt erst, wenn es vorn steht", () => {
  let z = start(erzeugeRunde(1, "violin", 2));
  z = tick(z, 3);
  z = antworte(z, richtigerStamm(z)!);
  assert.equal(z.phase, "weiter");
  const flug = z.flug;
  z = tick(z, NACHRUECKEN / 2);
  assert.equal(z.flug, flug, "während des Nachrückens läuft keine Flugzeit");
  z = tick(z, NACHRUECKEN);
  assert.equal(z.phase, "flug");
  assert.equal(z.flug, 0, "das nächste beginnt bei null");
  assert.equal(z.n, 1);
});

test("Meldungen: erster Fehler nennt nie den Namen, zweiter und Durchlass nennen ihn, keine Oktavzeichen", () => {
  for (const schluessel of SCHLUESSEL) for (const stufe of STUFEN_N) for (const pos of poolVon(stufe)) {
    const name = stammAn(pos, schluessel);
    const hinweis = hinweisText(stufe, pos);
    assert.ok(!new RegExp(`\\b${name}\\b`).test(hinweis), `Hinweis nennt „${name}“ nicht: ${hinweis}`);
    for (const zuSpaet of [false, true]) {
      const text = aufloesungText(pos, schluessel, zuSpaet);
      assert.ok(text.includes(`Das war ${name}.`), text);
      assert.ok(text.includes(platzText(pos)), text);
      assert.equal(text.startsWith("Zu spät: "), zuSpaet);
      assert.ok(!/[′″‴]/.test(text) && !/[′″‴]/.test(hinweis));
    }
  }
  assert.equal(aufloesungText(0, "violin", false), "Das war e. Es liegt auf der untersten Linie.");
  assert.equal(aufloesungText(1, "violin", false), "Das war f. Es liegt im ersten Zwischenraum.");
  assert.equal(aufloesungText(3, "violin", true), "Zu spät: Das war a. Es liegt im zweiten Zwischenraum.");
  assert.equal(aufloesungText(-2, "violin", false), "Das war c. Es liegt auf der Hilfslinie unter dem System.");
  assert.equal(aufloesungText(10, "bass", false), "Das war c. Im Bassschlüssel liegt es auf der Hilfslinie über dem System.");
  assert.equal(hinweisText(1, 4), "Zähle die Linien von unten. Die Taste „Hilfe“ zeigt dir die Reihe.");
  assert.equal(hinweisText(1, 4, true), "Zähle die Linien von unten. Die Reihe unter dem System hilft dir.");
  // Stufe 1: Ist die Reihe sichtbar, verweist der Hinweis nicht auf die Taste „Hilfe“
  const z1 = antworte(start(erzeugeRunde(1, "violin", 2)), falscherStamm(start(erzeugeRunde(1, "violin", 2))));
  assert.ok(z1.meldungen[0].text.includes("Reihe unter dem System"));
});

test("Kategorien und Platz: nur die fünf Kategorien, Platz immer mit Zählwort", () => {
  const referenz: Record<number, [string, string]> = {
    "-4": ["hilfslinie", "auf der zweiten Hilfslinie unter dem System"], "-3": ["unter", "zwischen den Hilfslinien unter dem System"],
    "-2": ["hilfslinie", "auf der Hilfslinie unter dem System"], "-1": ["unter", "im Zwischenraum unter dem System"],
    0: ["linie", "auf der untersten Linie"], 1: ["zwischenraum", "im ersten Zwischenraum"], 2: ["linie", "auf der zweiten Linie"],
    3: ["zwischenraum", "im zweiten Zwischenraum"], 4: ["linie", "auf der dritten Linie"], 5: ["zwischenraum", "im dritten Zwischenraum"],
    6: ["linie", "auf der vierten Linie"], 7: ["zwischenraum", "im vierten Zwischenraum"], 8: ["linie", "auf der obersten Linie"],
    9: ["ueber", "im Zwischenraum über dem System"], 10: ["hilfslinie", "auf der Hilfslinie über dem System"],
    11: ["ueber", "zwischen den Hilfslinien über dem System"], 12: ["hilfslinie", "auf der zweiten Hilfslinie über dem System"],
  };
  for (const [pos, [kat, platz]] of Object.entries(referenz)) {
    assert.equal(kategorie(Number(pos)), kat, `Position ${pos}`);
    assert.equal(platzText(Number(pos)), platz, `Position ${pos}`);
  }
});

test("Hilfslinien: gleiche Anzahl wie im Notensystem", () => {
  const g = geometrie({ abstand: 14, schluessel: "violin", minPos: -4, maxPos: 12 });
  for (let pos = -4; pos <= 12; pos++) {
    const html = renderToStaticMarkup(createElement(Notensystem, { g, schluessel: "violin", noten: [{ ton: tonAn(pos, "violin") }] }));
    const kopf = html.slice(html.indexOf('data-art="normal"'));
    const linien = (kopf.slice(0, kopf.indexOf("</g>")).match(/<line /g) ?? []).length;
    assert.equal(hilfslinienFuer(pos).length, linien, `Position ${pos}`);
  }
});

test("Geometrie: Violin und Bass gleich hoch, Bass zeigt immer den Schlüsselhinweis (Merkreihe)", () => {
  assert.equal(spielGeometrie("violin", 22).hoehe, spielGeometrie("bass", 22).hoehe);
  for (const stufe of STUFEN_N) {
    const z = start(erzeugeRunde(stufe, "bass", 1));
    assert.equal(hilfeSichtbar(z), true, "Bass: Merkreihe immer im Bild");
  }
  assert.ok(MERKREIHE.bass.startsWith("Linien von unten: g h d f a."));
});

test("Hilfsleiste: Stufe 1 dauernd, nach zehn Treffern in Folge aus, „Hilfe“ zeigt sie wieder; Stufe 2 nur kurz nach einem Fehler; Stufe 3 nie", () => {
  let z = start(erzeugeRunde(1, "violin", 6));
  assert.equal(hilfeSichtbar(z), true);
  for (let i = 0; i < 10; i++) { z = antworte(z, richtigerStamm(z)!); z = warteBisNaechste(z); }
  assert.equal(hilfeSichtbar(z), false);
  z = hilfeZeigen(z);
  assert.equal(hilfeSichtbar(z), true);
  let y = start(erzeugeRunde(2, "violin", 6));
  assert.equal(hilfeSichtbar(y), false);
  y = antworte(y, falscherStamm(y));
  assert.equal(hilfeSichtbar(y), true);
  y = tick(y, 5.1);
  assert.equal(hilfeSichtbar(y), false);
  let x = start(erzeugeRunde(3, "violin", 6));
  x = antworte(x, falscherStamm(x));
  assert.equal(hilfeSichtbar(x), false);
});

test("Vorschau: Stufe 1 keine, Stufe 2 eine, Stufe 3 zwei Noten (nur Wahres)", () => {
  assert.equal(vorschauNoten(start(erzeugeRunde(1, "violin", 1))).length, 0);
  assert.equal(vorschauNoten(start(erzeugeRunde(2, "violin", 1))).length, 1);
  assert.equal(vorschauNoten(start(erzeugeRunde(3, "violin", 1))).length, 2);
  const z = start(erzeugeRunde(3, "violin", 1));
  assert.deepEqual(vorschauNoten(z), z.folge[0].positionen.slice(1, 3));
});

test("Sternbild: ein Stern je fehlerfreiem Schwarm; Käfer zählen nicht mit", () => {
  for (const stufe of STUFEN_N) {
    const perfekt = simuliere(SPIELERTYPEN.B, stufe, 3);
    const s = sterneAn(perfekt.zustand);
    assert.equal(s.gesamt, STUFEN[stufe].schwaerme);
    assert.equal(s.an, s.gesamt);
    assert.equal(ganzerHimmel(perfekt.zustand), true);
  }
  let z = start(erzeugeRunde(2, "violin", 3));
  z = antworte(z, falscherStamm(z));
  z = antworte(z, richtigerStamm(z)!);
  for (let i = 0; i < 40 && z.phase !== "ende"; i++) { z = warteBisNaechste(z); if (z.phase === "flug") z = antworte(z, richtigerStamm(z)!); if (sterneAn(z).an + 0 >= 1) break; }
  assert.equal(z.fehlerfrei[0], false, "Schwarm mit Fehler leuchtet nicht");
});

test("Blitzfänger: beide Käfer-Schwärme komplett gefangen", () => {
  const sim = simuliere(SPIELERTYPEN.A, 2, 7);
  assert.equal(sim.kaeferGerufen, 2);
  assert.equal(blitzfaenger(sim.zustand), true);
});

test("Noch knifflig: die häufigsten Fehler mit Namen und Platz", () => {
  let z = start(erzeugeRunde(2, "violin", 9));
  const pos = aktuellePos(z)!;
  z = antworte(z, falscherStamm(z));
  const k = knifflig(z);
  assert.equal(k.length, 1);
  assert.equal(k[0].pos, pos);
  assert.equal(k[0].name, stammAn(pos, "violin"));
  assert.equal(k[0].platz, platzText(pos));
});

test("Flugzeit sinkt gleichmäßig von Start auf Ende", () => {
  for (const stufe of STUFEN_N) {
    const d = STUFEN[stufe];
    const n = d.schwaerme * 4;
    assert.equal(flugDauerFuer(stufe, 0), d.flugStart);
    assert.ok(Math.abs(flugDauerFuer(stufe, n - 1) - d.flugEnde) < 1e-9);
    for (let k = 1; k < n; k++) assert.ok(flugDauerFuer(stufe, k) <= flugDauerFuer(stufe, k - 1));
  }
});

test("Rundenlänge: C schafft alle Stufen ohne Durchlass, B schafft Stufe 3 und liegt zwischen 2 und 5 Minuten, A mindestens 1 Minute", () => {
  for (const stufe of STUFEN_N) for (const seed of SEEDS.slice(0, 40)) {
    const c = simuliere(SPIELERTYPEN.C, stufe, seed);
    assert.equal(c.ausgang, "geschafft", `C Stufe ${stufe} Seed ${seed}`);
    assert.equal(c.durchlaesse, 0);
    assert.equal(c.punkte, 0);
    assert.ok(c.zeit < 300, `C Stufe ${stufe}: ${c.zeit} s`);
    const b = simuliere(SPIELERTYPEN.B, stufe, seed);
    assert.equal(b.ausgang, "geschafft", `B Stufe ${stufe} Seed ${seed}`);
    assert.ok(b.zeit >= 120 && b.zeit <= 300, `B Stufe ${stufe}: ${b.zeit} s`);
    const a = simuliere(SPIELERTYPEN.A, stufe, seed);
    assert.equal(a.ausgang, "geschafft");
    assert.ok(a.zeit >= 60, `A Stufe ${stufe}: ${a.zeit} s (mindestens 1 Minute)`);
  }
});

test("Langsames Kind (12 s je Antwort) kommt in Stufe 1 und 2 ohne Durchlass durch", () => {
  for (const stufe of [1, 2] as const) for (const seed of SEEDS.slice(0, 40)) {
    const l = simuliere(SPIELERTYPEN.L, stufe, seed);
    assert.equal(l.ausgang, "geschafft", `L Stufe ${stufe} Seed ${seed}`);
    assert.equal(l.durchlaesse, 0);
  }
});

test("Typ D (4 s, 20 Prozent Fehler): Stufe 1 in über 60 Prozent der Seeds geschafft, jede Runde unter 5 Minuten", () => {
  const ergebnisse = SEEDS.map((seed) => simuliere(SPIELERTYPEN.D, 1, seed));
  const geschafft = ergebnisse.filter((e) => e.ausgang === "geschafft").length;
  assert.ok(geschafft / SEEDS.length > 0.6, `${geschafft} von ${SEEDS.length}`);
  for (const stufe of STUFEN_N) for (const seed of SEEDS.slice(0, 60)) {
    const e = simuliere(SPIELERTYPEN.D, stufe, seed);
    assert.ok(e.zeit < 300, `D Stufe ${stufe} Seed ${seed}: ${e.zeit} s`);
  }
});

test("Bass: alle Spielertypen laufen mit denselben Regeln", () => {
  for (const stufe of STUFEN_N) {
    assert.equal(simuliere(SPIELERTYPEN.C, stufe, 5, "bass").ausgang, "geschafft");
    assert.equal(simuliere(SPIELERTYPEN.E, stufe, 5, "bass").ausgang, "verloren");
  }
});

test("Anmeldung: Block, Spiel-ID, drei Stufentexte, Texte ohne Gedankenstriche und ohne undefined", () => {
  assert.equal(NOTENFANG.block, "spiel-notenfang");
  assert.equal(NOTENFANG.solo?.id, "notenfang");
  const s = NOTENFANG.solo!;
  const alle = [s.titel, s.kurz, s.ziel, s.anleitung ?? "", s.stufen[1], s.stufen[2], s.stufen[3], ...Object.values(MERKREIHE), hinweisText(1, 0), hinweisText(2, 1)];
  for (const text of alle) {
    assert.ok(!text.includes("—") && !text.includes(" – "), text);
    assert.ok(!/undefined|NaN/.test(text), text);
  }
  const sim = simuliere(SPIELERTYPEN.D, 3, 4);
  for (const m of sim.zustand.meldungen) assert.ok(!/undefined|NaN|—| – /.test(m.text));
});

test("Stufe 1: Hinweistext nach dem Fehler passt zur Hilfsleiste, Bestätigung nach Fang im zweiten Versuch, leuchtende Taste endet beim Nachrücken", () => {
  let z = start(erzeugeRunde(1, "violin", 5));
  for (let i = 0; i < 10; i++) { z = warteBisNaechste(antworte(z, richtigerStamm(z)!)); }
  assert.equal(hilfeSichtbar(z), false);
  z = antworte(z, falscherStamm(z));
  assert.equal(hilfeSichtbar(z), true);
  assert.match(z.meldungen.at(-1)!.text, /Reihe unter dem System/);
  const richtig = richtigerStamm(z)!;
  const vorGefangen = z.gefangen;
  const kaeferJetzt = aktuelleArt(z) === "kaefer";
  z = antworte(z, richtig);
  assert.equal(z.meldungen.length, 1);
  assert.match(z.meldungen[0].text, new RegExp(`^Richtig: ${richtig}\\. Es liegt`));
  assert.equal(z.gefangen, vorGefangen + (kaeferJetzt ? 0 : 1));
  // zweiter Fehler: Taste leuchtet nur bis zum Nachrücken
  let y = warteBisNaechste(z);
  y = antworte(antworte(y, falscherStamm(y)), STAMM_TASTEN.find((s) => s !== richtigerStamm(y) && s !== falscherStamm(y))!);
  assert.ok(y.loesung && y.loesung.bis - y.t <= 1.0001);
});
