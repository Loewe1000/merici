// Tests: Regeln der Akkord-Schleuse (Akkorde, Stufen, Folge der Boote, Fehler, Flutbonus, Hilfe, Rundenlänge mit Spielertypen).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { diatonisch, midi } from "@schule/noten/src/tonhoehe";
import { geometrie } from "@schule/noten/src/Notensystem";
import {
  ABSTAENDE, akkordPool, ARTEN, baueAkkord, BREMSE_FEHLER_MS, DURCHFAHRT_MS, ERLAUBTE_NAMEN, erklaerung, FLUT_SERIE, fehlerText, haeufigsteFehler, hilfeAnAus,
  INAKTIV_MS, INFO, MELDUNG_ALTER_MS, neuesSpiel, schritt, SPERRE_BOOTE, simuliere, SPIELERTYPEN, STUFEN, TIPP_STIMMUNG, vorderstes, waehle, wartende,
  beruehrung, sichtbareMeldungen, fahrzeitMs, tastenAktion, type Akkord, type Art, type Spielertyp, type Stand, type Stufe,
} from "./akkord-schleuse";
import { boxenUeberlappen, BREITE_KARTE, SCHLUESSEL_ENDE, spielGeometrie, vzBoxen } from "./notation";

const STUFEN_LISTE: Stufe[] = [1, 2, 3];
const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

// --- Akkorde ------------------------------------------------------------------------------------------------------------------

test("baueAkkord: richtige Halbtonabstände, Buchstaben im Terzabstand, kein Doppelvorzeichen, nur erlaubte Namen (alle Stufen)", () => {
  for (const stufe of STUFEN_LISTE) {
    for (const a of akkordPool(stufe)) {
      const [g, t, q] = a.toene;
      assert.equal(midi(t) - midi(g), ABSTAENDE[a.art][0], `${a.id}: untere Terz`);
      assert.equal(midi(q) - midi(t), ABSTAENDE[a.art][1], `${a.id}: obere Terz`);
      assert.equal(diatonisch(t) - diatonisch(g), 2, `${a.id}: Terz diatonisch zwei Stufen`);
      assert.equal(diatonisch(q) - diatonisch(g), 4, `${a.id}: Quinte diatonisch vier Stufen`);
      for (const ton of a.toene) assert.ok(ton.vz >= -1 && ton.vz <= 1, `${a.id}: kein Doppelvorzeichen`);
      for (const n of a.namen) assert.ok(ERLAUBTE_NAMEN.has(n), `${a.id}: Name ${n} erlaubt`);
      assert.ok(a.vzAnzahl <= STUFEN[stufe].maxVz, `${a.id}: Vorzeichenzahl passt zur Stufe`);
    }
  }
});

test("baueAkkord gibt null bei Doppelvorzeichen, verbotenem Namen und zu vielen Vorzeichen", () => {
  assert.equal(baueAkkord("c", 1, "dur"), null, "cis eis gis: eis verboten");
  assert.equal(baueAkkord("f", 1, "dur"), null, "fis ais cis: ais verboten");
  assert.equal(baueAkkord("h", 0, "vermindert")?.name, "h d f");
  assert.equal(baueAkkord("g", -1, "dur", 2), null, "ges b des hat drei Vorzeichen");
  assert.equal(baueAkkord("g", -1, "dur", 3)?.name, "ges b des");
  assert.equal(baueAkkord("c", 0, "dur")?.name, "c e g");
  assert.equal(baueAkkord("b" as never, 0, "dur"), null, "unbekannter Stamm");
});

test("Mengen je Stufe: mindestens 21 / 30 / 34 verschiedene Akkorde, jeder Akkord gehört zu genau einem Tor", () => {
  const mindest: Record<Stufe, number> = { 1: 21, 2: 30, 3: 34 };
  for (const stufe of STUFEN_LISTE) {
    const pool = akkordPool(stufe);
    assert.ok(pool.length >= mindest[stufe], `Stufe ${stufe}: ${pool.length} Akkorde`);
    assert.equal(new Set(pool.map((a) => a.id)).size, pool.length, "alle verschieden");
    for (const a of pool) {
      assert.ok(STUFEN[stufe].tore.includes(a.art), `${a.id}: sein Tor gibt es in Stufe ${stufe}`);
      assert.equal(pool.filter((b) => b.id === a.id).length, 1);
    }
  }
  assert.ok(akkordPool(1).every((a) => a.art !== "vermindert"), "Stufe 1 ohne vermindert");
  assert.ok(akkordPool(2).some((a) => a.art === "vermindert"), "Stufe 2 mit vermindert");
  assert.ok(akkordPool(3).length <= STUFEN[3].boote, "jeder Akkord der Stufe 3 kommt vor");
  assert.ok(akkordPool(1).every((a) => a.vzAnzahl <= 2) && akkordPool(2).every((a) => a.vzAnzahl <= 2), "Stufe 1 und 2 höchstens zwei Vorzeichen");
  assert.ok(akkordPool(3).some((a) => a.vzAnzahl === 3), "Stufe 3 mit drei Vorzeichen");
});

test("Weder Kreuz noch b noch Vorzeichenzahl noch Grundton legt die Art fest (in jeder Stufe)", () => {
  for (const stufe of STUFEN_LISTE) {
    const pool = akkordPool(stufe);
    for (const vzArt of ["kreuz", "b", "keine"] as const) {
      const arten = new Set(pool.filter((a) => a.vzArt === vzArt).map((a) => a.art));
      assert.ok(arten.size >= 2, `Stufe ${stufe}, ${vzArt}: mehrere Arten (${[...arten].join(", ")})`);
      if (stufe === 1) assert.ok(arten.has("dur") && arten.has("moll"), `Stufe 1, ${vzArt}: Dur und Moll`);
    }
    for (const n of [0, 1, 2, 3]) {
      const arten = new Set(pool.filter((a) => a.vzAnzahl === n).map((a) => a.art));
      if (n <= STUFEN[stufe].maxVz && pool.some((a) => a.vzAnzahl === n && a.art !== "dur")) assert.ok(arten.size >= 2, `Stufe ${stufe}, ${n} Vorzeichen`);
    }
    const grundtoene = new Set(pool.map((a) => a.namen[0]));
    const mehrdeutig = [...grundtoene].filter((g) => new Set(pool.filter((a) => a.namen[0] === g).map((a) => a.art)).size >= 2);
    assert.ok(mehrdeutig.length >= 8, `Stufe ${stufe}: mindestens 8 Grundtöne mit mehreren Arten (${mehrdeutig.length})`);
    const vzBeispiele = pool.filter((a) => a.vzArt === "b" && a.art === "dur").length + pool.filter((a) => a.vzArt === "kreuz" && a.art === "moll").length;
    assert.ok(vzBeispiele >= 4, "Dur mit b und Moll mit Kreuz kommen vor");
  }
  assert.ok(["des f as", "es g b", "as c es", "b d f"].every((n) => akkordPool(1).some((a) => a.name === n && a.art === "dur")), "Dur mit b in Stufe 1");
  assert.ok(["cis e gis", "fis a cis", "h d fis"].every((n) => akkordPool(1).some((a) => a.name === n && a.art === "moll")), "Moll mit Kreuz in Stufe 1");
  assert.ok(["h d f", "a c es", "d f as", "e g b", "fis a c", "gis h d"].every((n) => akkordPool(2).some((a) => a.name === n && a.art === "vermindert")), "die verminderten der Stufe 2");
});

// --- Vorzeichen-Staffelung ----------------------------------------------------------------------------------------------------

test("Staffelung: Bei keinem Akkord überlappen sich zwei Vorzeichen, keines stößt an den Schlüssel", () => {
  const g = spielGeometrie("violin", BREITE_KARTE);
  const notenXAbstaende = g.notenX / g.abstand;
  let mitVz = 0;
  for (const a of akkordPool(3)) {
    const boxen = vzBoxen(a.toene, "violin");
    assert.equal(boxen.length, a.vzAnzahl);
    if (boxen.length > 0) mitVz++;
    for (let i = 0; i < boxen.length; i++) {
      for (let j = i + 1; j < boxen.length; j++) assert.ok(!boxenUeberlappen(boxen[i], boxen[j]), `${a.id}: Vorzeichen ${i} und ${j} überlappen`);
      assert.ok(notenXAbstaende + boxen[i].x0 >= SCHLUESSEL_ENDE + 0.2, `${a.id}: Vorzeichen stößt an den Schlüssel`);
      assert.ok(boxen[i].x1 < -0.85, `${a.id}: Vorzeichen liegt links vom Kopf`);
    }
  }
  assert.ok(mitVz >= 20, "viele Akkorde mit Vorzeichen geprüft");
  // der Fall, den die Staffelung lösen muss: drei Vorzeichen in Terzabstand
  const drei = baueAkkord("g", -1, "dur", 3)!;
  assert.deepEqual(vzBoxen(drei.toene, "violin").map((b) => b.spalte).sort(), [0, 1, 2]);
  const geom = geometrie({ abstand: 14, schluessel: "violin", minPos: -4, maxPos: 12, breiteInAbstaenden: BREITE_KARTE });
  assert.ok(geom.hoehe > 0);
});

// --- Folge der Boote ----------------------------------------------------------------------------------------------------------

/** Spieler, der immer richtig antwortet (A), mit Aufzeichnung der Boote */
const boote = (stufe: Stufe, seed: number, typ: Spielertyp = SPIELERTYPEN.A): Akkord[] => simuliere(typ, stufe, seed).stand.verlauf.map((a) => a.akkord);

test("300 Seeds je Stufe: jeder Akkord der Stufe kommt vor, 34 Boote, keiner kehrt innerhalb von 8 Booten wieder, höchstens drei gleiche Arten in Folge", () => {
  for (const stufe of STUFEN_LISTE) {
    const pool = akkordPool(stufe);
    for (const seed of seeds(300)) {
      const folge = boote(stufe, seed);
      assert.equal(folge.length, 34, `Stufe ${stufe} Seed ${seed}: 34 Boote`);
      const gesehen = new Set(folge.map((a) => a.id));
      for (const a of pool) assert.ok(gesehen.has(a.id), `Stufe ${stufe} Seed ${seed}: ${a.id} kommt vor`);
      for (let i = 0; i < folge.length; i++) {
        for (let k = 1; k <= SPERRE_BOOTE && i - k >= 0; k++) assert.notEqual(folge[i].id, folge[i - k].id, `Stufe ${stufe} Seed ${seed}: ${folge[i].id} kehrt nach ${k} Booten wieder`);
        if (i >= 3 && folge.slice(i - 3, i + 1).every((a) => a.art === folge[i].art)) assert.fail(`Stufe ${stufe} Seed ${seed}: vier gleiche Arten in Folge bei ${i}`);
      }
    }
  }
});

test("Stufe 1 beginnt mit drei Booten ohne Vorzeichen, jeder Seed gibt eine andere Folge", () => {
  const folgen = new Set<string>();
  for (const seed of seeds(60)) {
    const folge = boote(1, seed);
    assert.ok(folge.slice(0, 3).every((a) => a.vzAnzahl === 0), `Seed ${seed}: sanfter Anfang`);
    folgen.add(folge.map((a) => a.id).join("|"));
  }
  assert.ok(folgen.size > 50, "die Folgen unterscheiden sich");
});

test("Wiederholungen: Akkorde mit früherem Fehler kommen zuerst wieder (Stufe 1 und 2)", () => {
  for (const stufe of [1, 2] as const) {
    const pool = akkordPool(stufe).length;
    const wiederholungen = STUFEN[stufe].boote - pool;
    const fehlerAnzahl = Math.min(3, wiederholungen);
    for (const seed of seeds(100)) {
      const falsch = new Set<string>();
      const typ: Spielertyp = {
        antwortS: 1,
        waehle: (boot, s) => {
          if (s.nr < fehlerAnzahl) { falsch.add(boot.id); return s.cfg.tore.find((t) => t !== boot.art)!; }
          return boot.art;
        },
      };
      // mit drei Fehlern bleiben bei fünf Planken (Stufe 1) und vier (Stufe 2) noch Planken: die Runde läuft durch
      const lauf = simuliere(typ, stufe, seed);
      const folge = lauf.stand.verlauf.map((a) => a.akkord.id);
      assert.equal(folge.length, 34);
      const wieder = folge.slice(pool);
      assert.equal(wieder.length, wiederholungen);
      for (const id of falsch) assert.ok(wieder.slice(0, fehlerAnzahl).includes(id), `Stufe ${stufe} Seed ${seed}: ${id} kommt unter den ersten Wiederholungen wieder`);
    }
  }
});

// --- Spielablauf (von Hand gesteuert) -----------------------------------------------------------------------------------------

const richtig = (s: Stand) => waehle(s, vorderstes(s)!.art)!;
const falsch = (s: Stand, tor?: Art) => waehle(s, tor ?? s.cfg.tore.find((t) => t !== vorderstes(s)!.art)!)!;
const durch = (s: Stand) => schritt(s, DURCHFAHRT_MS + BREMSE_FEHLER_MS);

test("Richtig: Boot fährt durch; falsch: eine Planke weg, Fehler, Serie weg; die Wahl eines Tores, das es nicht gibt, gilt nicht", () => {
  const s = neuesSpiel(1, 7);
  assert.equal(s.planken, 5);
  assert.equal(waehle(s, "vermindert"), null, "Stufe 1 hat kein Tor für vermindert");
  assert.equal(s.letzte, null);
  const a1 = richtig(s);
  assert.ok(a1.richtig);
  assert.equal(s.phase, "durchfahrt");
  assert.equal(waehle(s, "dur"), null, "während der Durchfahrt keine Wahl");
  durch(s);
  assert.equal(s.nr, 1);
  assert.equal(s.phase, "fahrt");
  const a2 = falsch(s);
  assert.ok(!a2.richtig);
  assert.equal(s.planken, 4);
  assert.equal(s.fehler, 1);
  assert.equal(s.serie, 0);
  assert.equal(s.lichter[1], "falsch");
  assert.equal(s.lichter[0], "richtig");
  assert.equal(s.meldungen.length, 1);
  assert.equal(s.meldungen[0].text, erklaerung(a2.akkord));
});

test("Fehler: Die Rückmeldung nennt Halbtonzahlen und Art; Zahlen erscheinen nie ohne vorherigen Fehler", () => {
  const dur = baueAkkord("d", 0, "dur")!, moll = baueAkkord("c", 0, "moll")!, verm = baueAkkord("h", 0, "vermindert")!;
  assert.equal(erklaerung(dur), "d fis a hat unten eine große Terz (4 Halbtöne) und oben eine kleine (3). Das ist Dur.");
  assert.match(erklaerung(moll), /^c es g hat unten eine kleine Terz \(3 Halbtöne\)/);
  assert.match(erklaerung(moll), /Das ist Moll\.$/);
  assert.equal(erklaerung(verm), "h d f hat zweimal eine kleine Terz (3 und 3 Halbtöne). Das ist vermindert.");
  assert.match(fehlerText(moll, null), /^Das Boot ist aufgelaufen\. c es g/);
  for (const stufe of STUFEN_LISTE) {
    for (const seed of seeds(40)) {
      const fehlerlos = simuliere(SPIELERTYPEN.B, stufe, seed).stand;
      assert.equal(fehlerlos.meldungen.length, 0, "ohne Fehler keine Meldung, keine Zahlen");
      const mitFehlern = simuliere(SPIELERTYPEN.D, stufe, seed).stand;
      assert.equal(mitFehlern.meldungen.length, Math.min(mitFehlern.fehler, 8), "genau eine Meldung je Fehler");
      for (const m of mitFehlern.meldungen) assert.ok(mitFehlern.verlauf.some((a) => !a.richtig && a.akkord.id === m.akkord.id), "Meldung gehört zu einem Fehler");
    }
  }
});

test("Der Hinweis zur Stimmung kommt bei Verwechslung von Dur und Moll, nicht bei jedem Fehler", () => {
  const s = neuesSpiel(1, 3);
  falsch(s); durch(s);
  assert.equal(s.meldungen[0].tipp, TIPP_STIMMUNG, "beim ersten Mal");
  falsch(s); durch(s);
  assert.equal(s.meldungen[1].tipp, null);
  const t = neuesSpiel(2, 3);
  while (vorderstes(t)!.art !== "vermindert") { richtig(t); durch(t); }
  falsch(t, "dur"); durch(t);
  assert.equal(t.meldungen.at(-1)!.tipp, null, "vermindert ist keine Stimmungsfrage");
});

test("Meldungen: höchstens zwei sichtbar, jede mindestens die Mindestzeit der Stufe (4 s, Stufe 3: 2,5 s), verschwinden nach MELDUNG_ALTER_MS (8 s)", () => {
  assert.equal(STUFEN[1].meldeMs, 4000);
  assert.equal(STUFEN[2].meldeMs, 4000);
  assert.equal(STUFEN[3].meldeMs, 2500);
  assert.ok(MELDUNG_ALTER_MS > 4000);
  for (const stufe of STUFEN_LISTE) {
    for (const seed of seeds(30)) {
      // Kind klickt so schnell wie möglich, jedes zweite Boot falsch: die Meldungen dürfen nicht zu früh verdrängt werden
      const s = neuesSpiel(stufe, seed);
      const gesehen = new Map<number, { von: number; bis: number }>();
      let n = 0;
      while (s.phase !== "ende" && s.zeit < 600_000) {
        if (s.phase === "fahrt") { if (n++ % 2 === 0) falsch(s); else richtig(s); }
        schritt(s, 100);
        for (const m of sichtbareMeldungen(s)) {
          const e = gesehen.get(m.id);
          if (!e) gesehen.set(m.id, { von: m.zeit, bis: s.zeit });
          else e.bis = s.zeit;
        }
      }
      const ids = [...gesehen.keys()].sort((a, b) => a - b);
      for (const id of ids.slice(0, -2)) { // die letzten beiden stehen bis zum Ende
        const e = gesehen.get(id)!;
        const verdraengt = s.meldungen.find((m) => m.id === id) === undefined ? true : e.bis - e.von;
        if (verdraengt !== true) assert.ok(verdraengt + 100 >= STUFEN[stufe].meldeMs, `Stufe ${stufe} Seed ${seed}: Meldung ${id} nur ${verdraengt} ms zu sehen`);
      }
    }
  }
});

test("Flutbonus: genau fünf richtige Boote in Folge ohne Hilfe reparieren genau eine Planke, nie über die Startzahl", () => {
  const s = neuesSpiel(1, 11);
  falsch(s); durch(s);
  falsch(s); durch(s);
  assert.equal(s.planken, 3);
  for (let i = 0; i < FLUT_SERIE - 1; i++) { richtig(s); durch(s); }
  assert.equal(s.planken, 3, "vier richtige reichen nicht");
  assert.equal(s.serie, FLUT_SERIE - 1);
  richtig(s); durch(s);
  assert.equal(s.planken, 4, "fünf richtige: eine Planke");
  assert.equal(s.fluten, 1);
  assert.equal(s.serie, 0);
  for (let i = 0; i < FLUT_SERIE; i++) { richtig(s); durch(s); }
  assert.equal(s.planken, 5, "weitere fünf: bis zur Startzahl");
  for (let i = 0; i < FLUT_SERIE; i++) { richtig(s); durch(s); }
  assert.equal(s.planken, 5, "nie über die Startzahl");
  assert.equal(s.fluten, 2);
  const t = neuesSpiel(3, 5);
  falsch(t); durch(t);
  richtig(t); durch(t); richtig(t); durch(t); richtig(t); durch(t); richtig(t); durch(t);
  falsch(t); durch(t);
  for (let i = 0; i < 4; i++) { richtig(t); durch(t); }
  assert.equal(t.planken, 2, "ein Fehler mitten in der Serie setzt sie zurück");
});

test("Hilfe: Stufe 1 frei (das Boot zählt nicht mit, unterbricht aber nicht), Stufe 2 setzt die Serie zurück, Stufe 3 gibt es keine", () => {
  const s = neuesSpiel(1, 4);
  richtig(s); durch(s); richtig(s); durch(s);
  assert.equal(s.serie, 2);
  assert.ok(hilfeAnAus(s));
  assert.ok(s.hilfeOffen && s.hilfeBoot);
  const a = richtig(s);
  assert.ok(a.mitHilfe);
  assert.equal(s.serie, 2, "Stufe 1: Hilfe-Boot weder zählt noch unterbricht");
  durch(s);
  assert.ok(!s.hilfeOffen && !s.hilfeBoot, "für das nächste Boot wieder zu");
  const t = neuesSpiel(2, 4);
  richtig(t); durch(t); richtig(t); durch(t);
  assert.equal(t.serie, 2);
  hilfeAnAus(t);
  richtig(t);
  assert.equal(t.serie, 0, "Stufe 2: Hilfe setzt die Serie zurück");
  const u = neuesSpiel(3, 4);
  assert.equal(hilfeAnAus(u), false);
  assert.equal(u.hilfeOffen, false);
  const v = neuesSpiel(1, 4);
  hilfeAnAus(v); hilfeAnAus(v);
  assert.ok(!v.hilfeOffen && v.hilfeBoot, "wer die Hilfe kurz öffnet, hat sie genutzt");
});

test("Fahrzeit gilt nur für das vorderste Boot und steht in der Durchfahrt still (dt-Rechnung)", () => {
  const s = neuesSpiel(2, 9);
  assert.equal(wartende(s).length, 2, "zwei wartende Boote sichtbar");
  const gesamt = s.gesamt;
  assert.equal(gesamt, 14000);
  schritt(s, 1000);
  assert.equal(s.rest, gesamt - 1000);
  schritt(s, 250); schritt(s, 250);
  assert.equal(s.rest, gesamt - 1500, "gleich viel, egal in welchen Schritten");
  const rest = s.rest;
  beruehrung(s);
  richtig(s);
  schritt(s, 500);
  assert.equal(s.rest, rest, "während der Durchfahrt läuft nichts");
  schritt(s, 600);
  assert.equal(s.phase, "fahrt");
  assert.equal(s.rest, s.gesamt, "das nächste Boot startet mit voller Fahrzeit");
  assert.ok(wartende(s).length === 2);
  for (const stufe of STUFEN_LISTE) {
    const t = neuesSpiel(stufe, 1);
    const [von, bis] = STUFEN[stufe].fahrzeit;
    assert.equal(fahrzeitMs(t, 0), von * 1000);
    assert.equal(fahrzeitMs(t, 33), bis * 1000);
    for (let i = 1; i < 34; i++) assert.ok(fahrzeitMs(t, i) <= fahrzeitMs(t, i - 1), "Fahrzeit sinkt nie");
  }
  assert.equal(fahrzeitMs({ cfg: STUFEN[1], tempo: 0.75 }, 0), 21300, "Tempo ×0,75: länger");
});

test("Ohne Entscheidung wartet das Boot am Tor und läuft erst nach langer Ruhe auf Grund (stilles Lesen kostet keine Planke)", () => {
  assert.ok(INAKTIV_MS >= 20000 && INAKTIV_MS <= 30000);
  const s = neuesSpiel(1, 2);
  schritt(s, s.gesamt - 1);
  assert.equal(s.phase, "fahrt");
  assert.equal(s.planken, 5);
  schritt(s, 1);
  assert.equal(s.phase, "fahrt", "Fahrzeit um: das Boot wartet am Tor");
  assert.ok(s.hochwasser);
  assert.equal(s.planken, 5);
  schritt(s, INAKTIV_MS - s.gesamt - 100);
  assert.equal(s.planken, 5, "noch keine lange Ruhe");
  schritt(s, 200);
  assert.equal(s.phase, "durchfahrt", "nach INAKTIV_MS ohne jede Eingabe: aufgelaufen");
  assert.equal(s.planken, 4);
  assert.equal(s.letzte!.gewaehlt, null);
  assert.equal(s.lichter[0], "grund");
  assert.match(s.meldungen[0].text, /^Das Boot ist aufgelaufen\./);
  durch(s);
  // Berührung setzt die Ruhe zurück
  const t = neuesSpiel(1, 2);
  schritt(t, t.gesamt + 100);
  assert.ok(t.hochwasser);
  schritt(t, INAKTIV_MS - t.gesamt - 500);
  beruehrung(t);
  schritt(t, INAKTIV_MS - 500);
  assert.equal(t.planken, 5);
  assert.ok(t.hochwasser);
  schritt(t, 600);
  assert.equal(t.planken, 4);
});

test("Tasten: Pfeile und d, m, v wählen Tore, z zählt, P und Esc halten an, die Leertaste löst nie etwas aus", () => {
  assert.deepEqual(tastenAktion(2, "ArrowLeft"), { typ: "tor", tor: "dur" });
  assert.deepEqual(tastenAktion(2, "ArrowDown"), { typ: "tor", tor: "moll" });
  assert.deepEqual(tastenAktion(2, "ArrowRight"), { typ: "tor", tor: "vermindert" });
  assert.deepEqual(tastenAktion(1, "ArrowRight"), { typ: "tor", tor: "moll" }, "Stufe 1: rechts ist Moll");
  assert.deepEqual(tastenAktion(1, "v"), { typ: "nichts" }, "Stufe 1 hat kein Tor vermindert");
  assert.deepEqual(tastenAktion(3, "V"), { typ: "tor", tor: "vermindert" });
  assert.deepEqual(tastenAktion(3, "z"), { typ: "nichts" }, "Stufe 3 ohne Hilfe");
  assert.deepEqual(tastenAktion(1, "z"), { typ: "hilfe" });
  assert.deepEqual(tastenAktion(2, "p"), { typ: "pause" });
  assert.deepEqual(tastenAktion(2, "Escape"), { typ: "pause" });
  for (const stufe of STUFEN_LISTE) assert.deepEqual(tastenAktion(stufe, " "), { typ: "schlucken" });
  assert.deepEqual(tastenAktion(2, "Enter"), { typ: "nichts" });
});

test("Geschafft: alle 34 Boote durch und mindestens eine Planke; Stufe 1 höchstens 4 Fehler, Stufe 2 und 3 höchstens 3", () => {
  for (const [stufe, erlaubt] of [[1, 4], [2, 3], [3, 3]] as const) {
    const gut = neuesSpiel(stufe, 5);
    let n = 0;
    while (gut.phase !== "ende") { if (gut.phase === "fahrt") { if (n++ < erlaubt) falsch(gut); else richtig(gut); } schritt(gut, 1000 + BREMSE_FEHLER_MS); }
    assert.equal(gut.ergebnis, true, `Stufe ${stufe}: ${erlaubt} Fehler sind erlaubt`);
    assert.ok(gut.planken >= 1);
    const schlecht = neuesSpiel(stufe, 5);
    n = 0;
    while (schlecht.phase !== "ende") { if (schlecht.phase === "fahrt") { if (n++ <= erlaubt) falsch(schlecht); else richtig(schlecht); } schritt(schlecht, 1000 + BREMSE_FEHLER_MS); }
    assert.equal(schlecht.ergebnis, false, `Stufe ${stufe}: ${erlaubt + 1} Fehler verlieren`);
    assert.equal(schlecht.nr < 34 || schlecht.planken <= 0, true);
  }
  // nach Reparaturen gezählt: Fehler, Flut, Fehler ...
  const s = neuesSpiel(2, 6);
  for (let i = 0; i < 3; i++) { falsch(s); durch(s); }
  for (let i = 0; i < FLUT_SERIE; i++) { richtig(s); durch(s); }
  assert.equal(s.planken, 2);
  falsch(s); durch(s);
  assert.equal(s.planken, 1);
  assert.notEqual(s.phase, "ende");
});

test("Das Ende lässt sich nur einmal erreichen und danach ändert sich nichts mehr", () => {
  const s = neuesSpiel(1, 8);
  while (s.phase !== "ende") { if (s.phase === "fahrt") richtig(s); schritt(s, 1000); }
  assert.equal(s.ergebnis, true);
  const zeit = s.zeit;
  schritt(s, 5000);
  assert.equal(s.zeit, zeit);
  assert.equal(waehle(s, "dur"), null);
  assert.equal(vorderstes(s), null);
  assert.deepEqual(wartende(s), []);
});

test("Endkarte: die häufigsten Fehler mit Erklärung", () => {
  const s = neuesSpiel(1, 12);
  falsch(s); durch(s); falsch(s); durch(s); richtig(s); durch(s);
  const liste = haeufigsteFehler(s);
  assert.equal(liste.length, 2);
  for (const f of liste) { assert.equal(f.text, erklaerung(f.akkord)); assert.equal(f.zahl, 1); }
});

// --- Rundenlänge und Spielertypen ---------------------------------------------------------------------------------------------

test("Rundenlänge: B zwischen 2 und 5 Minuten, A mindestens 1 Minute, C und D unter 5 Minuten, laut Tabelle (A 102, B 170, C 238 Sekunden)", () => {
  for (const stufe of STUFEN_LISTE) {
    for (const seed of seeds(20)) {
      const a = simuliere(SPIELERTYPEN.A, stufe, seed).sekunden;
      const b = simuliere(SPIELERTYPEN.B, stufe, seed).sekunden;
      const c = simuliere(SPIELERTYPEN.C, stufe, seed).sekunden;
      const d = simuliere(SPIELERTYPEN.D, stufe, seed).sekunden;
      assert.ok(a >= 60 && Math.abs(a - 102) < 4, `A ${a}`);
      assert.ok(b >= 120 && b <= 300 && Math.abs(b - 170) < 4, `B ${b}`);
      assert.ok(c < 300 && Math.abs(c - 238) < 4, `C ${c}`);
      assert.ok(d < 300, `D ${d}`);
    }
  }
});

test("C (6 s) schafft Stufe 1 und 2 ohne Verlust, B schafft Stufe 3, A und L ebenso, L ohne Frist-Verlust in Stufe 1 und 2", () => {
  for (const seed of seeds(100)) {
    for (const stufe of STUFEN_LISTE) {
      for (const t of ["A", "B", "C"] as const) {
        const r = simuliere(SPIELERTYPEN[t], stufe, seed);
        assert.ok(r.geschafft && r.fehler === 0 && r.planken === STUFEN[stufe].planken, `${t} Stufe ${stufe} Seed ${seed}`);
      }
    }
    for (const stufe of [1, 2] as const) {
      const r = simuliere(SPIELERTYPEN.L, stufe, seed);
      assert.ok(r.geschafft && r.fehler === 0 && r.planken === STUFEN[stufe].planken, `L Stufe ${stufe} Seed ${seed}: kein Verlust durch die Frist`);
    }
  }
});

test("Raten verliert (über 95 Prozent der Seeds, in jeder Stufe), Nichtstun verliert immer", () => {
  for (const stufe of STUFEN_LISTE) {
    let verloren = 0;
    for (const seed of seeds(300)) if (!simuliere(SPIELERTYPEN.E, stufe, seed).geschafft) verloren++;
    assert.ok(verloren / 300 > 0.95, `Stufe ${stufe}: ${verloren} von 300`);
    for (const seed of seeds(20)) assert.equal(simuliere(SPIELERTYPEN.F, stufe, seed).geschafft, false, "nie eine Eingabe");
  }
});

test("Gedächtnis-Spieler (rät beim ersten Mal, danach richtig) schafft Stufe 1 in über 95 Prozent der Seeds nicht fehlerfrei und fast nie überhaupt", () => {
  const gedaechtnis = (): Spielertyp => {
    const bekannt = new Map<string, Art>();
    return { antwortS: 4, waehle: (boot, s, rnd) => {
      const wahl = bekannt.get(boot.id) ?? s.cfg.tore[Math.floor(rnd() * s.cfg.tore.length)];
      bekannt.set(boot.id, boot.art);
      return wahl;
    } };
  };
  for (const stufe of STUFEN_LISTE) {
    let fehlerfrei = 0, geschafft = 0;
    for (const seed of seeds(300)) {
      const r = simuliere(gedaechtnis(), stufe, seed);
      if (r.fehler === 0) fehlerfrei++;
      if (r.geschafft) geschafft++;
    }
    assert.ok(fehlerfrei / 300 < 0.05, `Stufe ${stufe}: ${fehlerfrei} fehlerfrei`);
    assert.ok(geschafft / 300 < 0.1, `Stufe ${stufe}: ${geschafft} geschafft`);
  }
});

test("Merkregeln (nach Kreuz oder b, Vorzeichenzahl, Grundton) lassen sich nicht zum Bestehen nutzen", () => {
  const regeln: Record<string, (a: Akkord) => string> = {
    vorzeichenart: (a) => a.vzArt,
    vorzeichenzahl: (a) => String(a.vzAnzahl),
    stamm: (a) => a.toene[0].stamm,
    grundton: (a) => a.namen[0],
  };
  for (const [name, merkmal] of Object.entries(regeln)) {
    for (const stufe of STUFEN_LISTE) {
      let geschafft = 0;
      for (const seed of seeds(200)) {
        const gelernt = new Map<string, Art>();
        const typ: Spielertyp = { antwortS: 4, waehle: (boot, s) => {
          const wahl = gelernt.get(merkmal(boot)) ?? "dur";
          gelernt.set(merkmal(boot), boot.art);
          return s.cfg.tore.includes(wahl) ? wahl : "dur";
        } };
        if (simuliere(typ, stufe, seed).geschafft) geschafft++;
      }
      assert.ok(geschafft / 200 < 0.05, `${name} Stufe ${stufe}: ${geschafft} von 200 geschafft`);
    }
  }
});

test("Tempo ×0,75 (weniger Bewegung): Fahrzeit länger, Runde bleibt für B gleich lang", () => {
  for (const stufe of STUFEN_LISTE) {
    const normal = simuliere(SPIELERTYPEN.B, stufe, 1);
    const langsam = simuliere(SPIELERTYPEN.B, stufe, 1, { tempo: 0.75 });
    assert.ok(langsam.geschafft);
    assert.ok(Math.abs(langsam.sekunden - normal.sekunden) < 2);
    assert.ok(langsam.stand.gesamt > normal.stand.gesamt);
  }
});

// --- Texte und Bedienung ------------------------------------------------------------------------------------------------------

test("Texte: kurz, Du-Form, keine Gedankenstriche, typografische Anführungszeichen, kein undefined oder NaN", () => {
  const texte = [INFO.titel, INFO.kurz, INFO.ziel, INFO.anleitung ?? "", ...Object.values(INFO.stufen), TIPP_STIMMUNG];
  for (const a of akkordPool(3)) texte.push(erklaerung(a), fehlerText(a, null));
  for (const t of texte) {
    assert.ok(!t.includes("—") && !t.includes(" – "), `Gedankenstrich: ${t}`);
    assert.ok(!/undefined|NaN/.test(t), `undefined oder NaN: ${t}`);
    assert.ok(!t.includes('"'), `gerade Anführungszeichen: ${t}`);
    assert.ok(!/[′″]/.test(t), "keine Oktavzeichen");
  }
  assert.equal(INFO.titel, "Akkord-Schleuse");
  assert.equal(INFO.id, "akkord-schleuse");
  assert.ok(INFO.anleitung!.includes("Fünf richtige Boote in Folge ohne Hilfe"));
  assert.ok(ARTEN.every((a) => erklaerung(akkordPool(3).find((x) => x.art === a)!).length < 100), "Erklärungen kurz");
});

test("Tore: drei nebeneinander im Hochformat mindestens 44 px breit und hoch (CSS)", () => {
  const css = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "ui/akkord-schleuse.css"), "utf8");
  const regel = /\.sl-tor\s*\{([^}]*)\}/.exec(css)?.[1] ?? "";
  const breite = Number(/min-width:\s*(\d+)px/.exec(regel)?.[1]);
  const hoehe = Number(/min-height:\s*(\d+)px/.exec(regel)?.[1]);
  assert.ok(breite >= 44 && hoehe >= 44, `Tor ${breite} mal ${hoehe}`);
  assert.ok(3 * breite + 2 * 12 <= 768 - 32, "drei Tore passen in 768 px");
});
