// Tests: Intervall-Sprungturm (Regeln, Aufgaben, Netze, Dach, Rundenlänge, Raten, Texte).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { intervallVon, ZAHL_NAMEN } from "@schule/noten/src/intervall";
import { diatonisch, midi, positionVon } from "@schule/noten/src/tonhoehe";
import {
  ANMELDUNG, antworte, bewerte, bildKoepfe, brauchtGroesse, DACH_MIN, DACH_SPERRE, dachStatus, ETAPPE, groesseSatz, haeufigsteFehler, HALBTON_TABELLE,
  MAX_DACH, neueAufgabe, neuesSpiel, nimmKlaviatur, optionenFuer, POOL_WEISS, REGELN, SERIE_NETZ, simuliere, SPIELERTYPEN,
  STUFEN, TEXTE, TUER_MAX, toeneZaehlen, zaehlHilfe, zaehlPositionen, zeigeTabelle, zufallVon, zusatzAbzeichen, SONNE_SEKUNDEN, loesungsName,
  type Aufgabe, type Art, type Stufe, type Spielertyp, type Zustand,
} from "./intervall-sprungturm";
import { KOPF_BREITE } from "./notation";

const SEEDS = 300;
const seeds = Array.from({ length: SEEDS }, (_, i) => i + 1);
const GEDANKENSTRICH = /—| – |undefined|NaN|\[object/;

/** Aufgabe gegen die Referenz aus noten/intervall prüfen */
function pruefeAufgabe(a: Aufgabe, stufe: Stufe, beschriftung: string) {
  const referenz = intervallVon(a.erst, a.zweit);
  assert.ok(referenz, `${beschriftung}: Intervall bekannt`);
  assert.notEqual(referenz.art, "tritonus", `${beschriftung}: nie Tritonus`);
  assert.equal(a.zahl, referenz.zahl, `${beschriftung}: Zahl`);
  assert.equal(a.zahl, Math.abs(diatonisch(a.zweit) - diatonisch(a.erst)) + 1, `${beschriftung}: Zahl aus den Buchstaben`);
  assert.equal(a.halbtoene, Math.abs(midi(a.zweit) - midi(a.erst)), `${beschriftung}: Halbtöne`);
  assert.equal(a.halbtoene, referenz.halbtoene);
  assert.ok(a.zahl >= 1 && a.zahl <= 8);
  assert.equal(a.posErst, positionVon(a.erst, "violin"));
  assert.equal(a.posZweit, positionVon(a.zweit, "violin"));
  // Größe nur für Sekunde, Terz, Sexte, Septime; sonst rein
  if (brauchtGroesse(a.zahl)) assert.equal(a.groesse, referenz.art === "gross" ? "gross" : "klein", `${beschriftung}: Größe`);
  else {
    assert.equal(referenz.art, "rein", `${beschriftung}: Prime, Quarte, Quinte, Oktave sind rein`);
    assert.equal(a.groesse, null);
  }
  assert.equal(a.mitGroesse, stufe === 3 && brauchtGroesse(a.zahl), `${beschriftung}: Größe wird nur in Stufe 3 abgefragt`);
  assert.equal(a.stufe, stufe);
  if (stufe < 3) {
    for (const t of [a.erst, a.zweit]) {
      assert.equal(t.vz, 0, `${beschriftung}: nur weiße Töne`);
      assert.ok(!["f", "h"].includes(t.stamm), `${beschriftung}: ohne f und h`);
      assert.ok(POOL_WEISS.includes(positionVon(t, "violin")));
    }
  } else {
    const erlaubt = new Set(["c", "d", "e", "f", "g", "a", "h", "fis", "cis", "gis", "dis", "b", "es", "as", "des", "ges"]);
    for (const t of [a.erst, a.zweit]) assert.ok(erlaubt.has(tonNameOhneOktave(t)), `${beschriftung}: Ton ${tonNameOhneOktave(t)} aus der Liste`);
  }
}
const tonNameOhneOktave = (t: Aufgabe["erst"]) => {
  const vz = t.vz === 1 ? "is" : "";
  if (t.vz === -1) return t.stamm === "h" ? "b" : t.stamm === "e" || t.stamm === "a" ? `${t.stamm}s` : `${t.stamm}es`;
  return t.stamm + vz;
};

test("Aufgaben: Name und Größe stimmen mit der Referenz, Töne nur aus der Liste, nie Tritonus (300 Seeds je Stufe)", () => {
  for (const stufe of STUFEN) for (const seed of seeds) for (const art of ["tuer", "dach"] as Art[]) {
    if (art === "dach" && stufe === 1) continue;
    const a = neueAufgabe(zufallVon(seed, 1), stufe, art, 1 + (seed % 12));
    pruefeAufgabe(a, stufe, `Stufe ${stufe} ${art} Seed ${seed}`);
  }
});

test("Stufe 1: aufsteigend, nur nacheinander, nie mehr als eine Quinte", () => {
  for (const seed of seeds) {
    const a = neueAufgabe(zufallVon(seed, 2), 1, "tuer", seed);
    assert.ok(a.zahl <= 5, "Prime bis Quinte");
    assert.equal(a.ab, false);
    assert.equal(a.uebereinander, false);
    assert.ok(diatonisch(a.zweit) >= diatonisch(a.erst), "aufsteigend");
    assert.equal(a.federn, 0);
  }
});

test("Stufe 1 und 2 zusammen decken alle Zahlen ab, Stufe 2 auch abwärts und übereinander", () => {
  const zahlen1 = new Set<number>();
  const zahlen2 = new Set<number>();
  let ab = false;
  let ueber = false;
  for (const seed of seeds) {
    zahlen1.add(neueAufgabe(zufallVon(seed, 3), 1, "tuer", seed).zahl);
    const a = neueAufgabe(zufallVon(seed, 4), 2, "tuer", seed);
    zahlen2.add(a.zahl);
    ab ||= a.ab;
    ueber ||= a.uebereinander;
    if (a.uebereinander) assert.ok(a.zahl >= 2 && a.zahl <= 7, "Prime und Oktave nur nacheinander");
  }
  assert.deepEqual([...zahlen1].sort(), [1, 2, 3, 4, 5]);
  assert.deepEqual([...zahlen2].sort(), [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.ok(ab && ueber);
});

test("Optionen: eindeutig, die Lösung steht genau einmal darunter, Namen aus ZAHL_NAMEN", () => {
  for (const stufe of STUFEN) {
    const optionen = optionenFuer(stufe);
    assert.equal(new Set(optionen).size, optionen.length);
    assert.equal(optionen.length, stufe === 1 ? 5 : 8);
    for (const seed of seeds.slice(0, 60)) {
      const a = neueAufgabe(zufallVon(seed, 5), stufe, "tuer", seed);
      assert.equal(optionen.filter((o) => o === a.zahl).length, 1);
    }
  }
  assert.deepEqual(ZAHL_NAMEN.slice(0, 5), ["Prime", "Sekunde", "Terz", "Quarte", "Quinte"]);
});

test("Stufe 3: Größe nur bei Sekunde, Terz, Sexte, Septime, sonst rein; mit Vorzeichen kommen Töne aus der Liste vor", () => {
  let mitVz = 0;
  let mitGroesse = 0;
  for (const seed of seeds) {
    const a = neueAufgabe(zufallVon(seed, 6), 3, "tuer", seed);
    if (a.erst.vz !== 0 || a.zweit.vz !== 0) mitVz++;
    if (a.mitGroesse) mitGroesse++;
  }
  assert.ok(mitVz > SEEDS * 0.25, `Vorzeichen kommen oft genug vor (${mitVz})`);
  assert.ok(mitGroesse > SEEDS * 0.4, `Größe wird oft genug abgefragt (${mitGroesse})`);
  assert.deepEqual([...[2, 3, 6, 7]].map(brauchtGroesse), [true, true, true, true]);
  assert.deepEqual([1, 4, 5, 8].map(brauchtGroesse), [false, false, false, false]);
  const kleineTerz = bewerte(neueAufgabe(zufallVon(1, 7), 3, "tuer", 1), 99, null);
  assert.equal(kleineTerz.richtig, false);
});

test("Schwierigkeit: Das Dach ist in jedem Schritt schwerer als die Tür, Federn zeigen den Grad", () => {
  for (const stufe of [2, 3] as Stufe[]) for (const seed of seeds) {
    let z = neuesSpiel(stufe, seed);
    for (let i = 0; i < 6 && !z.ausgang; i++) {
      assert.ok(z.tuer.schwierigkeit <= TUER_MAX[stufe]);
      if (z.dach) {
        assert.ok(z.dach.schwierigkeit >= DACH_MIN[stufe]);
        assert.ok(z.dach.schwierigkeit > z.tuer.schwierigkeit, `Stufe ${stufe} Seed ${seed}: Dach schwerer`);
        assert.ok(z.dach.federn >= 1 && z.dach.federn <= 3);
        assert.equal(z.tuer.federn, 0);
      }
      z = antworte(z, "tuer", z.tuer.zahl, z.tuer.groesse);
    }
  }
});

test("Zählhilfe: Stufe 1 hat Punkte, jede fünfte Aufgabe nicht; nie Zahlen; Stufe 2 und 3 ohne Hilfe", () => {
  for (let nr = 1; nr <= 40; nr++) {
    const h = zaehlHilfe(1, nr);
    assert.equal(h.punkte, nr % 5 !== 0, `Aufgabe ${nr}`);
    assert.equal(h.zahlen, false, "Zahlen erst in der Fehlerkarte");
    assert.equal(zaehlHilfe(2, nr).punkte, false);
    assert.equal(zaehlHilfe(3, nr).punkte, false);
  }
  for (const seed of seeds.slice(0, 60)) {
    for (const stufe of STUFEN) {
      const a = neueAufgabe(zufallVon(seed, 8), stufe, "tuer", seed);
      assert.equal(a.punkte, stufe === 1 && seed % 5 !== 0);
    }
  }
  const a = neueAufgabe(zufallVon(3, 9), 1, "tuer", 1);
  const pos = zaehlPositionen(a);
  assert.equal(pos.length, a.zahl, "ein Zählpunkt je Ton, der erste zählt mit");
});

test("Start je Stufe: Stockwerke, Netze, Dach laut Plan", () => {
  assert.deepEqual([1, 2, 3].map((s) => REGELN[s as Stufe].stockwerke), [30, 32, 20]);
  assert.deepEqual([1, 2, 3].map((st) => REGELN[st as Stufe].netze), [7, 7, 4], "Netze so, dass Typ D Stufe 1 und 2 meist schafft");
  assert.equal(REGELN[3].netze, 4);
  const z1 = neuesSpiel(1, 7);
  assert.equal(z1.dach, null, "Stufe 1 hat kein Dach");
  assert.equal(dachStatus(z1), "nicht-da");
  const z2 = neuesSpiel(2, 7);
  assert.equal(z2.dach, null, "am Start (auf dem Fähnchen) gibt es kein Dach, denn ein Sturz bliebe folgenlos");
  assert.ok(antworte(z2, "tuer", z2.tuer.zahl).dach, "Stufe 2 bietet das Dach ab Stockwerk 1 an");
  assert.equal(z2.netze, REGELN[2].netze);
  assert.equal(z2.stock, 0);
});

test("Richtig: ein Stockwerk, Serie zählt; vier in Folge geben ein Netz zurück, nie über den Start", () => {
  let z = neuesSpiel(1, 11);
  z = antworte(z, "tuer", (z.tuer.zahl % 5) + 1); // Fehler: ein Netz weg
  assert.equal(z.netze, 6);
  for (let i = 0; i < 3; i++) z = antworte(z, "tuer", z.tuer.zahl);
  assert.equal(z.netze, 6, "nach drei richtigen noch kein Netz");
  assert.equal(z.serie, 3);
  z = antworte(z, "tuer", z.tuer.zahl);
  assert.equal(z.netze, 7, "das vierte richtige gibt ein Netz zurück");
  for (let i = 0; i < 8; i++) z = antworte(z, "tuer", z.tuer.zahl);
  assert.equal(z.netze, 7, "nie über den Start");
  assert.equal(z.stock, 4 + 8 - 0);
  assert.equal(SERIE_NETZ, 4);
});

test("Fehler in der Tür: ein Netz weg, Serie bricht, Stockwerk bleibt, neue Aufgabe desselben Typs, Fehlerkarte zeigt das gezeigte Paar samt Lösung", () => {
  for (const stufe of STUFEN) for (const seed of seeds.slice(0, 80)) {
    const z0 = neuesSpiel(stufe, seed);
    const a = z0.tuer;
    const falsch = optionenFuer(stufe).find((o) => o !== a.zahl)!;
    const z1 = antworte(z0, "tuer", falsch);
    assert.equal(z1.netze, z0.netze - 1);
    assert.equal(z1.serie, 0);
    assert.equal(z1.stock, z0.stock);
    assert.ok(z1.karte);
    assert.equal(z1.karte!.aufgabe, a, "die Karte hält die verpatzte Aufgabe");
    assert.equal(z1.karte!.art, "tuer");
    const text = z1.karte!.zeilen.join(" ");
    assert.ok(text.includes(zahlNameKlein(a.zahl)), "Lösung steht dabei");
    assert.ok(text.includes(toeneZaehlen(a)) || a.zahl === 1, "bezieht sich auf die gezeigten Töne");
    assert.ok(text.includes(ZAHL_NAMEN[falsch - 1]), "nennt die gewählte Antwort");
    assert.notEqual(z1.tuer, a, "danach eine neue Aufgabe");
    assert.equal(z1.tuer.art, "tuer");
    assert.equal(z1.tuer.nr, z0.nr + 1);
    assert.equal(z1.tuer.stufe, stufe);
    assert.equal(z1.karte!.folge, "Ein Netz ist gerissen.");
  }
});
const zahlNameKlein = (zahl: number) => ZAHL_NAMEN[zahl - 1];

test("Stufe 3: falsche Größe kostet ein Netz, die Rückmeldung nennt die Halbtonzahl; falscher Name zählt die Größe nicht mehr", () => {
  let gefunden = 0;
  for (const seed of seeds) {
    const z0 = neuesSpiel(3, seed);
    const a = z0.tuer;
    if (!a.mitGroesse) continue;
    gefunden++;
    const andere = a.groesse === "gross" ? "klein" : "gross";
    const z1 = antworte(z0, "tuer", a.zahl, andere);
    assert.equal(z1.netze, z0.netze - 1);
    assert.ok(z1.karte!.zahlRichtig);
    assert.ok(z1.karte!.zeilen.join(" ").includes(`${a.halbtoene} Halbtönen`));
    assert.equal(z1.karte!.zeilen[1], groesseSatz(a));
    // richtig mit Größe
    const z2 = antworte(z0, "tuer", a.zahl, a.groesse);
    assert.equal(z2.stock, 1);
    // richtiger Name ohne Größe zählt nicht
    assert.equal(antworte(z0, "tuer", a.zahl, null).stock, 0);
  }
  assert.ok(gefunden > 30);
  // Satz: Terz mit 3 Halbtönen
  const a = { zahl: 3, halbtoene: 3, groesse: "klein" } as Aufgabe;
  assert.equal(groesseSatz(a), "Eine Terz mit 3 Halbtönen ist klein. Groß wäre sie mit 4.");
  assert.equal(groesseSatz({ zahl: 3, halbtoene: 4, groesse: "gross" } as Aufgabe), "Eine Terz mit 4 Halbtönen ist groß. Klein wäre sie mit 3.");
});

test("Stufe 3: nach dem zweiten Fehler in Folge kommt die Tabelle der Halbtonzahlen; ein richtiger Treffer nimmt sie weg", () => {
  let z = neuesSpiel(3, 5);
  z = antworte(z, "tuer", falscheZahl(z));
  assert.equal(zeigeTabelle(z), false);
  z = antworte(z, "tuer", falscheZahl(z));
  assert.equal(zeigeTabelle(z), true);
  z = antworte(z, "tuer", z.tuer.zahl, z.tuer.groesse);
  assert.equal(zeigeTabelle(z), false);
  assert.equal(HALBTON_TABELLE.length, 12);
  assert.deepEqual(HALBTON_TABELLE.map((t) => t.halbtoene), [0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12]);
  const zwei = neuesSpiel(2, 5);
  assert.equal(zeigeTabelle(antworte(antworte(zwei, "tuer", falscheZahl(zwei)), "tuer", 9)), false, "nur Stufe 3");
});
const falscheZahl = (z: Zustand) => optionenFuer(z.stufe).find((o) => o !== z.tuer.zahl)!;

test("Dach richtig: zwei Stockwerke, zählt zur Serie, kein Netzverlust", () => {
  for (const seed of seeds.slice(0, 80)) {
    const start = neuesSpiel(2, seed);
    const z0 = antworte(start, "tuer", start.tuer.zahl);
    const dach = z0.dach!;
    const z1 = antworte(z0, "dach", dach.zahl);
    assert.equal(z1.stock, 3);
    assert.equal(z1.netze, z0.netze);
    assert.equal(z1.serie, 3, "ein richtiges Dach zählt für die Serie doppelt");
    assert.equal(z1.dachGenommen, 1);
    assert.equal(z1.dachRichtig, 1);
  }
});

test("Dach falsch: zwei Stockwerke runter, höchstens bis zum Fähnchen, Serie bricht, drei Aufgaben Sperre, kein Netz weg", () => {
  // bis Stockwerk 8 hochspielen (Fähnchen bei 6), dann vom Dach fallen
  let z = neuesSpiel(2, 21);
  while (z.stock < 8) z = antworte(z, "tuer", z.tuer.zahl);
  assert.equal(z.faehnchen, 6);
  const netzeVorher = z.netze;
  const dach = z.dach!;
  const z1 = antworte(z, "dach", dach.zahl === 8 ? 1 : dach.zahl + 1 > 8 ? 1 : dach.zahl === 1 ? 2 : 1 + (dach.zahl % 8));
  assert.equal(z1.stock, 6, "zwei runter bis zum Fähnchen");
  assert.equal(z1.netze, netzeVorher, "kein Netzverlust im Dach");
  assert.equal(z1.serie, 0);
  assert.equal(z1.karte!.art, "dach");
  assert.ok(z1.karte!.folge.includes("zwei Stockwerke"));
  // Sperre: genau drei Aufgaben ohne Dach
  let s = z1;
  assert.equal(s.dachSperre, DACH_SPERRE);
  for (let i = 0; i < DACH_SPERRE; i++) {
    assert.equal(s.dach, null, `Aufgabe ${i + 1} nach dem Sturz ohne Dach`);
    assert.equal(dachStatus(s), "gesperrt");
    s = antworte(s, "tuer", s.tuer.zahl);
  }
  assert.ok(s.dach, "danach wieder Dach");
  // Fähnchen schützt: Sturz bei Stockwerk 7 landet auf 6, nicht auf 5
  let y = neuesSpiel(2, 22);
  while (y.stock < 7) y = antworte(y, "tuer", y.tuer.zahl);
  const y1 = antworte(y, "dach", y.dach!.zahl === 1 ? 2 : 1);
  assert.equal(y1.stock, 6);
  // ohne Fähnchen: höchstens bis zum Start
  const x0 = neuesSpiel(2, 23);
  const x = antworte(x0, "tuer", x0.tuer.zahl);
  assert.equal(antworte(x, "dach", x.dach!.zahl === 1 ? 2 : 1).stock, 0);
  assert.equal(ETAPPE, 6);
});

test("Dach: höchstens fünfmal je Runde, danach nicht mehr im Angebot", () => {
  for (const seed of seeds.slice(0, 40)) {
    let z = neuesSpiel(2, seed);
    let genommen = 0;
    let zaehler = 0;
    while (!z.ausgang && zaehler++ < 400) {
      if (z.dach) {
        genommen++;
        z = antworte(z, "dach", z.dach.zahl);
      } else z = antworte(z, "tuer", z.tuer.zahl);
    }
    assert.ok(genommen <= MAX_DACH, `Seed ${seed}: ${genommen} Dächer`);
    assert.ok(z.dachGenommen <= MAX_DACH);
    if (z.dachGenommen >= MAX_DACH) assert.equal(dachStatus({ ...z, dach: null }), "aus");
  }
});

test("Sieg und Niederlage: oben ankommen gewinnt; das letzte Netz verliert", () => {
  let z = neuesSpiel(1, 31);
  while (!z.ausgang) z = antworte(z, "tuer", z.tuer.zahl);
  assert.equal(z.ausgang, "geschafft");
  assert.equal(z.stock, 30);
  assert.equal(z.fehler, 0);
  assert.equal(antworte(z, "tuer", 1), z, "nach dem Ende ändert sich nichts");
  let v = neuesSpiel(1, 32);
  while (!v.ausgang) v = antworte(v, "tuer", falscheZahl(v));
  assert.equal(v.ausgang, "verloren");
  assert.equal(v.netze, 0);
  assert.equal(v.fehler, 7);
  // Dach über das Ziel hinaus: auf dem obersten Stockwerk bleiben
  let d = neuesSpiel(2, 33);
  while (d.stock < 31) d = antworte(d, "tuer", d.tuer.zahl);
  assert.equal(d.dach, null, "kurz vor dem Ziel kein Dach (nichts zu gewinnen)");
});

test("Fähnchen alle sechs Stockwerke, Meldung dazu", () => {
  let z = neuesSpiel(1, 41);
  const meldungen: string[] = [];
  while (z.stock < 12) {
    z = antworte(z, "tuer", z.tuer.zahl);
    for (const m of z.meldungen) meldungen.push(m.text);
  }
  assert.equal(z.faehnchen, 12);
  assert.ok(meldungen.includes(TEXTE.fahne));
});

test("Klaviatur-Hilfe (Stufe 3) bricht die Serie und kostet kein Netz", () => {
  let z = neuesSpiel(3, 51);
  z = antworte(z, "tuer", z.tuer.zahl, z.tuer.groesse);
  assert.equal(z.serie, 1);
  const h = nimmKlaviatur(z);
  assert.equal(h.serie, 0);
  assert.equal(h.netze, z.netze);
  assert.equal(h.klaviatur, true);
  assert.equal(nimmKlaviatur(neuesSpiel(2, 1)).klaviatur, false, "nur in Stufe 3");
});

test("Fehlerbuch: die häufigsten Fehler mit Satz und Lösung", () => {
  let z = neuesSpiel(1, 61);
  for (let i = 0; i < 4 && !z.ausgang; i++) z = antworte(z, "tuer", falscheZahl(z));
  const buch = haeufigsteFehler(z);
  assert.ok(buch.length >= 1 && buch.length <= 3);
  for (const e of buch) {
    assert.ok(e.satz.length > 5 && !GEDANKENSTRICH.test(e.satz), e.satz);
    assert.ok(e.anzahl >= 1);
  }
  assert.ok(buch[0].anzahl >= (buch[1]?.anzahl ?? 0));
});

test("Notenbild: Köpfe nacheinander links und rechts, übereinander mit Versatz bei der Sekunde", () => {
  for (const stufe of [2, 3] as Stufe[]) for (const seed of seeds) {
    const a = neueAufgabe(zufallVon(seed, 12), stufe, "tuer", seed);
    const k = bildKoepfe(a);
    assert.equal(k.length, 2);
    if (!a.uebereinander) {
      assert.ok(k[0].dx < k[1].dx, "erster Ton links");
    } else if (a.zahl === 2) {
      assert.equal(k[1].dx - k[0].dx, KOPF_BREITE, "Sekunde: oberer Kopf rechts daneben");
      assert.ok(k[0].pos < k[1].pos);
    } else assert.equal(k[0].dx, k[1].dx);
  }
});

/** Zeichen im Notenbild als Kästen (Linienabstände, y nach unten): Köpfe und Vorzeichen; Kopf 1,688 breit, 1 hoch; Vorzeichen 1,1 breit, 2,8 hoch */
function kaesten(a: Aufgabe) {
  const kopfBreite = KOPF_BREITE;
  const kasten: { name: string; x0: number; x1: number; y0: number; y1: number }[] = [];
  bildKoepfe(a).forEach((k, i) => {
    const y = -k.pos / 2;
    kasten.push({ name: `Kopf${i}`, x0: k.dx - kopfBreite / 2, x1: k.dx + kopfBreite / 2, y0: y - 0.5, y1: y + 0.5 });
    if (k.ton.vz !== 0) {
      const links = k.dx - (kopfBreite / 2 + 1.3 + k.vzSpalte * 1.1);
      kasten.push({ name: `Vz${i}`, x0: links, x1: links + 1.0, y0: y - 1.4, y1: y + 1.4 });
    }
  });
  return kasten;
}
const schneiden = (p: ReturnType<typeof kaesten>[number], q: ReturnType<typeof kaesten>[number]) =>
  p.x0 < q.x1 - 1e-9 && q.x0 < p.x1 - 1e-9 && p.y0 < q.y1 - 1e-9 && q.y0 < p.y1 - 1e-9;

test("Vorzeichen überlappen nie (Bounding-Boxen) in allen Stufe-3-Aufgaben, übereinander wie nacheinander", () => {
  let uebereinanderMitVz = 0;
  for (const seed of seeds.concat(seeds.map((s) => s + 1000))) for (const art of ["tuer", "dach"] as Art[]) {
    const a = neueAufgabe(zufallVon(seed, 13), 3, art, seed);
    const k = kaesten(a);
    for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++) {
      assert.ok(!schneiden(k[i], k[j]), `Seed ${seed}: ${k[i].name} und ${k[j].name} überlappen (${a.erst.stamm}${a.erst.vz} ${a.zweit.stamm}${a.zweit.vz}, ${a.uebereinander ? "übereinander" : "nacheinander"})`);
    }
    if (a.uebereinander && (a.erst.vz !== 0 || a.zweit.vz !== 0)) uebereinanderMitVz++;
  }
  assert.ok(uebereinanderMitVz > 20, `übereinander mit Vorzeichen kommt vor (${uebereinanderMitVz})`);
});

// ---------------------------------------------------------------- Rundenlänge, Schaffbarkeit, Raten

const anteil = (stufe: Stufe, typ: Spielertyp, bedingung: (r: ReturnType<typeof simuliere>) => boolean, mitDach?: boolean) => {
  let ja = 0;
  for (const seed of seeds) if (bedingung(simuliere(typ, stufe, seed, mitDach))) ja++;
  return ja / SEEDS;
};

test("Typ C (6 s, nie falsch) schafft jede Stufe ohne Verlust und bleibt unter 5 Minuten, mit und ohne Dach", () => {
  for (const stufe of STUFEN) for (const mitDach of [false, true]) for (const seed of seeds) {
    const r = simuliere(SPIELERTYPEN.C, stufe, seed, mitDach);
    assert.equal(r.ausgang, "geschafft", `Stufe ${stufe} Seed ${seed}`);
    assert.equal(r.fehler, 0);
    assert.ok(r.sekunden < 300, `Stufe ${stufe} Dach ${mitDach} Seed ${seed}: ${r.sekunden} s`);
  }
});

test("Typ L (langsames Kind, 12 s) kommt in Stufe 1 und 2 ohne Frist-Verlust durch: nichts bricht nach Zeit ab", () => {
  for (const stufe of [1, 2] as Stufe[]) for (const seed of seeds.slice(0, 100)) {
    const r = simuliere(SPIELERTYPEN.L, stufe, seed);
    assert.equal(r.ausgang, "geschafft");
    assert.equal(r.fehler, 0);
  }
  // Die Regeln kennen keine Zeitgrenze: Der Stand hängt nur von den Antworten ab (antworte hat kein Zeitargument).
  assert.equal(antworte.length <= 4, true);
});

test("Typ B (4 s) braucht zwischen 2 und 5 Minuten, in allen Stufen, mit und ohne Dach", () => {
  for (const stufe of STUFEN) for (const mitDach of [false, true]) for (const seed of seeds) {
    const r = simuliere(SPIELERTYPEN.B, stufe, seed, mitDach);
    assert.equal(r.ausgang, "geschafft", `Stufe ${stufe}: Typ B schafft sie`);
    // Fünf Dächer sind zehn Stockwerke in fünf Antworten: In Stufe 3 (20 Stockwerke) sind dann 100 Sekunden die Untergrenze
    const untergrenze = stufe === 3 && mitDach ? 100 : 120;
    assert.ok(r.sekunden >= untergrenze && r.sekunden <= 300, `Typ B Stufe ${stufe} Dach ${mitDach} Seed ${seed}: ${r.sekunden} s`);
  }
});

test("Typ A (2 s) braucht mindestens eine Minute", () => {
  for (const stufe of STUFEN) for (const mitDach of [false, true]) for (const seed of seeds) {
    const r = simuliere(SPIELERTYPEN.A, stufe, seed, mitDach);
    assert.ok(r.sekunden >= 60, `Typ A Stufe ${stufe} Dach ${mitDach} Seed ${seed}: ${r.sekunden} s`);
  }
});

test("Typ D (4 s, 20 Prozent Fehler) schafft Stufe 1 und 2 in über 60 Prozent der Seeds und bleibt unter 5 Minuten", () => {
  for (const stufe of [1, 2] as Stufe[]) {
    const geschafft = anteil(stufe, SPIELERTYPEN.D, (r) => r.ausgang === "geschafft");
    assert.ok(geschafft > 0.6, `Stufe ${stufe}: ${geschafft}`);
    for (const seed of seeds) assert.ok(simuliere(SPIELERTYPEN.D, stufe, seed).sekunden < 300);
  }
});

test("Raten verliert: Zufall und immer dieselbe Antwort in über 95 Prozent der Seeds, auch mit Dach", () => {
  const immerTerz: Spielertyp = { id: "Terz", sekunden: 2, fehler: 0, immerZahl: 3, dach: "nie" };
  for (const stufe of STUFEN) for (const mitDach of [false, true]) {
    const zufall = anteil(stufe, SPIELERTYPEN.E, (r) => r.ausgang !== "geschafft", mitDach);
    assert.ok(zufall > 0.95, `Zufall Stufe ${stufe} Dach ${mitDach}: ${zufall}`);
    const gleich = anteil(stufe, immerTerz, (r) => r.ausgang !== "geschafft", mitDach);
    assert.ok(gleich > 0.95, `immer Terz Stufe ${stufe} Dach ${mitDach}: ${gleich}`);
  }
});

test("Zusatz-Abzeichen: fehlerfrei, Dachläufer, vor Sonnenuntergang", () => {
  const r = simuliere(SPIELERTYPEN.B, 3, 5, true);
  assert.equal(r.ausgang, "geschafft");
  const liste = zusatzAbzeichen(r.zustand, SONNE_SEKUNDEN);
  assert.ok(liste.includes("fehlerfrei") && liste.includes("Dachläufer") && liste.includes("vor Sonnenuntergang"));
  assert.ok(!zusatzAbzeichen(r.zustand, SONNE_SEKUNDEN + 1).includes("vor Sonnenuntergang"));
  assert.ok(!zusatzAbzeichen(simuliere(SPIELERTYPEN.B, 2, 5, true).zustand, 0).includes("vor Sonnenuntergang"), "Sonne nur in Stufe 3");
  const ohneDach = simuliere(SPIELERTYPEN.B, 2, 5, false);
  assert.ok(!zusatzAbzeichen(ohneDach.zustand, 0).includes("Dachläufer"), "wer das Dach nie nimmt, bekommt es nicht");
  assert.deepEqual(zusatzAbzeichen(simuliere(SPIELERTYPEN.E, 1, 5).zustand, 0), []);
});

// ---------------------------------------------------------------- Texte

test("Anmeldung: Texte kurz, Stufe 3 trägt „Zusatz für Jg 7“, Block-ID und Spiel-ID", () => {
  const solo = ANMELDUNG.solo!;
  assert.equal(ANMELDUNG.block, "spiel-intervall-sprungturm");
  assert.equal(solo.id, "intervall-sprungturm");
  assert.equal(solo.titel, "Intervall-Sprungturm");
  assert.ok(solo.stufen[3].startsWith("Zusatz für Jg 7"));
  assert.ok(solo.ziel && solo.anleitung);
  for (const text of [solo.kurz, solo.stufen[1], solo.stufen[2], solo.stufen[3], solo.ziel, solo.anleitung ?? ""]) {
    assert.ok(!GEDANKENSTRICH.test(text), text);
    assert.ok(!/[„“]/.test(text) || /„[^“]*“/.test(text));
  }
});

test("Texte ohne Gedankenstriche, undefined und NaN; einheitlich „Prime“; Rückmeldungen ohne Oktavzeichen", () => {
  for (const text of Object.values(TEXTE)) assert.ok(!GEDANKENSTRICH.test(text), text);
  for (const t of HALBTON_TABELLE) assert.ok(!GEDANKENSTRICH.test(t.name) && !/Prim\b|Priem/.test(t.name), t.name);
  assert.equal(HALBTON_TABELLE[0].name, "Prime");
  for (const stufe of STUFEN) for (const seed of seeds) {
    let z = neuesSpiel(stufe, seed);
    const falsch = optionenFuer(stufe).filter((o) => o !== z.tuer.zahl);
    for (const zahl of falsch) {
      const k = antworte(z, "tuer", zahl).karte!;
      for (const zeile of [...k.zeilen, k.folge]) {
        assert.ok(!GEDANKENSTRICH.test(zeile), zeile);
        assert.ok(!/[′″‴]/.test(zeile), `Oktavzeichen in „${zeile}“`);
      }
      assert.ok(!/Prim\b/.test(k.zeilen.join(" ")));
    }
    // Größenfehler
    if (z.tuer.mitGroesse) {
      const k = antworte(z, "tuer", z.tuer.zahl, z.tuer.groesse === "gross" ? "klein" : "gross").karte!;
      for (const zeile of k.zeilen) assert.ok(!GEDANKENSTRICH.test(zeile) && !/[′″]/.test(zeile), zeile);
    }
    z = antworte(z, "tuer", z.tuer.zahl, z.tuer.groesse);
  }
  assert.equal(loesungsName({ ...neueAufgabe(zufallVon(1, 1), 1, "tuer", 1) }).includes("große"), false);
});

test("Quelltexte der Rechenregeln und der Oberfläche haben keine Gedankenstriche in Anführungszeichen-Texten", () => {
  const ordner = path.dirname(fileURLToPath(import.meta.url));
  for (const datei of ["intervall-sprungturm.ts", "ui/IntervallSprungturm.tsx"]) {
    const quelle = fs.readFileSync(path.join(ordner, datei), "utf8");
    const texte = [...quelle.matchAll(/"([^"\n]{4,})"|`([^`\n]{4,})`/g)].map((m) => m[1] ?? m[2]);
    for (const text of texte) assert.ok(!/ — | – /.test(text), `${datei}: ${text}`);
  }
});

test("Reihenfolge und Wiederholung: gleicher Startwert, gleiche Runde; kein Paar zweimal hintereinander", () => {
  const a = simuliere(SPIELERTYPEN.D, 2, 77, true);
  const b = simuliere(SPIELERTYPEN.D, 2, 77, true);
  assert.deepEqual(a.zustand, b.zustand);
  for (const stufe of STUFEN) for (const seed of seeds.slice(0, 40)) {
    let z = neuesSpiel(stufe, seed);
    for (let i = 0; i < 12 && !z.ausgang; i++) {
      const alt = z.tuer;
      z = antworte(z, "tuer", z.tuer.zahl, z.tuer.groesse);
      if (z.ausgang) break;
      const gleichesPaar = alt.posErst === z.tuer.posErst && alt.posZweit === z.tuer.posZweit && alt.erst.vz === z.tuer.erst.vz && alt.zweit.vz === z.tuer.zweit.vz;
      assert.ok(!gleichesPaar, `Stufe ${stufe} Seed ${seed}: dasselbe Paar zweimal`);
    }
  }
});
