// Welle 0 der Informatik-Übungen: Bücher-Gerüst, Info-Kasten, neue Anzeigen (Programmtext, Struktogramm, Tabelle, Graph)
// und neue Formate (O Reihenfolge, K Tabelle ausfüllen, S Mehrfachauswahl).
// npx tsx --test server/tests/kodier-bausteine.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { blockDefs, books, getBlockDef, locateBlock, taskFromSeed, taskKey, contentKey, KODIER_BOOK_ID } from "../../src/content/index.ts";
import { KATALOG } from "../../src/content/kodier/katalog.ts";
import { GLIEDERUNG, ALLE_ORTE, ortVon } from "../../src/content/kodier/gliederung.ts";
import { kodierAbschnitt, kodierKopf, kodierKeyOf, kodierAufgabeVon, KODIER_KIND } from "../../src/content/kodier/defs.ts";
import type { Anzeige, Aufgabe, AufgabeK, AufgabeO, AufgabeS, GraphKnoten, StruktoKnoten } from "../../src/content/kodier/aufgaben.ts";
import { eingabeZellen, pruefeK, pruefeO, pruefeSMehrfach, reihenfolgeRichtigBis, zelleNormal, zellenErgebnis } from "../../src/content/kodier/pruefen.ts";
import { falscheAntwort, pruefeEingaben, richtigeAntwort } from "../../src/content/kodier/antworten.ts";
import { anzeigeText, antwortText, fehlerArt, kodierSummary } from "../../src/content/kodier/zusammenfassung.ts";
import { graphText, struktoText, tabelleText } from "../../src/content/kodier/anzeigen.ts";
import { BEISPIEL_GENERATOREN } from "../../src/content/kodier/generatoren.ts";

const SEEDS = Array.from({ length: 50 }, (_, i) => i * 7 + 1);
const neue = KATALOG.filter((e) => e.ort);
const alte = KATALOG.filter((e) => !e.ort);
const hol = <A extends Aufgabe>(id: string, seed: number): A => kodierAufgabeVon(taskFromSeed(getBlockDef(id)!, 1, seed)) as A;
/** Schnappschuss von Kapitel 1 (siehe der Test „Kapitel 1 Kodierungen … bleibt gleich“) */
const STRUKTUR_PRUEFSUMME = "a3b6b82b8f3c7363c9a0668f87441ffbb7de693a";
const FINGERABDRUCK_PRUEFSUMME = "81480cb9d091f59cf9a780b4b1cc643c49475c8e";
const sha = (x: unknown) => crypto.createHash("sha1").update(JSON.stringify(x)).digest("hex");

// ---------------------------------------------------------------------------
// Bücher, Kapitel, Unterkapitel

test("Gliederung: fünf Bücher in Jahrgangsreihenfolge, stabile ids, Nummern und Jahrgänge", () => {
  assert.deepEqual(
    GLIEDERUNG.map((b) => [b.id, b.titel, b.grade]),
    [["jg9", "Jahrgang 9", 9], ["jg10", "Jahrgang 10", 10], ["codier", "Einführungsphase", 11], ["q1", "Q1", 12], ["q2", "Q2", 13]],
  );
  assert.equal(KODIER_BOOK_ID, "codier");
  const ids = new Set<string>();
  for (const buch of GLIEDERUNG) {
    buch.kapitel.forEach((kapitel, k) => {
      assert.equal(kapitel.nummer, String(k + 1));
      assert.ok(!ids.has(kapitel.id), `Kapitel-id doppelt: ${kapitel.id}`);
      ids.add(kapitel.id);
      kapitel.unterkapitel.forEach((u) => {
        assert.match(u.id, new RegExp(`^${kapitel.id}-\\d+$`), u.id);
        assert.equal(u.nummer, `${kapitel.nummer}.${u.id.split("-").pop()}`);
        assert.ok(!ids.has(u.id), `Unterkapitel-id doppelt: ${u.id}`);
        ids.add(u.id);
        assert.ok(u.titel.length > 3);
      });
    });
  }
  // Beispiele aus dem Plan (docs/curriculum/PLAN.md)
  assert.equal(ortVon("jg9-1-1")?.unterkapitel.titel, "Hardware und ihre Aufgaben");
  assert.equal(ortVon("jg9-1-1")?.kapitel.titel, "Informatiksysteme");
  assert.equal(ortVon("jg9-1-1")?.buch.id, "jg9");
  assert.equal(ortVon("codier-1-11")?.unterkapitel.nummer, "1.11", "neue Unterkapitel von Kapitel 1 beginnen bei 1.11");
  assert.equal(ortVon("codier-1-11")?.unterkapitel.titel, "Lauflängenkodierung");
  assert.equal(ortVon("q2-1-1")?.unterkapitel.titel, "DEA lesen");
  assert.equal(ortVon("gibt-es-nicht"), undefined);
  assert.equal(GLIEDERUNG.flatMap((b) => b.kapitel).length, 3 + 3 + 3 + 2 + 3);
});

test("Katalog: jeder neue Eintrag hat einen gültigen `ort`, Station und Kompetenz passen, ids sind eindeutig", () => {
  assert.ok(neue.length >= 9, "je Format und Anzeige ein Beispiel");
  assert.equal(new Set(KATALOG.map((e) => e.id)).size, KATALOG.length);
  for (const e of neue) {
    const ort = ortVon(e.ort);
    assert.ok(ort, `${e.id}: unbekannter ort ${e.ort}`);
    assert.equal(e.station, ort!.kapitel.titel, e.id);
    assert.equal(e.kompetenz, e.ort, e.id);
    assert.ok(ALLE_ORTE.includes(e.ort!));
    for (const seed of SEEDS.slice(0, 5)) {
      const a = e.generator(seed);
      assert.equal(a.id, e.id);
      assert.equal(a.format, e.format);
      assert.equal(a.station, e.station);
      assert.equal(a.kompetenz, e.kompetenz);
    }
  }
});

test("Bücher: nur Bücher, Kapitel und Unterkapitel mit Übungen werden gezeigt; die Übungen stehen an ihrem `ort`", () => {
  assert.deepEqual(books.map((b) => b.id), GLIEDERUNG.map((b) => b.id).filter((id) => KATALOG.some((e) => e.ort?.startsWith(`${id}-`)) || id === "codier"));
  for (const buch of books) {
    assert.ok(buch.grade !== undefined, buch.id);
    assert.ok(buch.chapters.length > 0, `${buch.id}: Buch ohne Kapitel wird nicht gezeigt`);
    for (const kapitel of buch.chapters) {
      assert.ok(kapitel.sections.length > 0, `${kapitel.id}: Kapitel ohne Unterkapitel wird nicht gezeigt`);
      for (const section of kapitel.sections) assert.ok(section.blocks.length > 0, `${section.id}: leeres Unterkapitel wird nicht gezeigt`);
    }
  }
  // Jedes Unterkapitel der Gliederung erscheint genau dann, wenn ein Eintrag es füllt
  for (const g of GLIEDERUNG) {
    const buch = books.find((b) => b.id === g.id);
    for (const gk of g.kapitel) {
      for (const gu of gk.unterkapitel) {
        const eintraege = KATALOG.filter((e) => e.ort === gu.id);
        const section = buch?.chapters.find((c) => c.id === gk.id)?.sections.find((s) => s.id === gu.id);
        assert.equal(!!section, eintraege.length > 0, gu.id);
        if (section) {
          assert.equal(section.number, gu.nummer);
          assert.equal(section.title, gu.titel);
          assert.deepEqual(section.blocks.map((b) => b.id), eintraege.map((e) => e.id), `${gu.id}: Reihenfolge der Kapiteldatei`);
        }
      }
    }
  }
  for (const e of neue) assert.equal(locateBlock(e.id)?.section.id, e.ort, e.id);
  const eph = books.find((b) => b.id === "codier")!;
  assert.equal(eph.title, "Einführungsphase");
  assert.equal(eph.grade, 11);
});

test("Kopfzeile: „Kapitel › Unterkapitel“ stimmt für alte und neue Einträge", () => {
  assert.deepEqual(kodierKopf({ id: "zc2-morse-lesen", kompetenz: "ZC2" }), { kapitel: "Kodierungen", unterkapitel: "Morsecode" });
  assert.equal(kodierAbschnitt({ id: "bk1-x", kompetenz: "BK1" }), "Bildkodierung");
  for (const e of neue) {
    const ort = ortVon(e.ort)!;
    const a = e.generator(1);
    assert.deepEqual(kodierKopf(a), { kapitel: ort.kapitel.titel, unterkapitel: ort.unterkapitel.titel }, e.id);
    assert.equal(kodierAbschnitt(a), ort.unterkapitel.titel);
  }
  assert.deepEqual(kodierKopf(hol("jg9-hardware-eingabegeraete", 1)), { kapitel: "Informatiksysteme", unterkapitel: "Hardware und ihre Aufgaben" });
});

test("Kapitel 1 Kodierungen der Einführungsphase bleibt gleich: ids, Nummern, Reihenfolge, Fingerabdrücke", () => {
  const kapitel1 = books.find((b) => b.id === "codier")!.chapters.find((c) => c.id === "codier-1")!;
  const ersten = kapitel1.sections.slice(0, 10);
  assert.deepEqual(ersten.map((s) => [s.id, s.number, s.title]), [
    ["codier-1-1", "1.1", "Morsecode"],
    ["codier-1-2", "1.2", "Winkeralphabet"],
    ["codier-1-3", "1.3", "Brailleschrift"],
    ["codier-1-4", "1.4", "Binärkodierung"],
    ["codier-1-5", "1.5", "Hexadezimalkodierung"],
    ["codier-1-6", "1.6", "Farbkodierung (RGB und Hex-Farbcodes)"],
    ["codier-1-7", "1.7", "Unbekannte Kodierungen anwenden"],
    ["codier-1-8", "1.8", "ASCII"],
    ["codier-1-9", "1.9", "Fehler erkennen"],
    ["codier-1-10", "1.10", "Bildkodierung"],
  ]);
  // Die ursprünglichen Einträge haben keinen `ort`; alle neuen Unterkapitel von Kapitel 1 kommen dahinter
  for (const s of kapitel1.sections.slice(10)) assert.ok(Number(s.number.split(".")[1]) >= 11, s.number);
  // Schnappschuss (Stand Welle 0): Reihenfolge und Beschreibung aller Übungen in den zehn Unterkapiteln
  assert.equal(alte.length, 119);
  assert.equal(
    sha(ersten.map((s) => [s.id, s.number, s.title, s.blocks.map((b) => [b.id, b.title, b.description])])),
    STRUKTUR_PRUEFSUMME,
    "Gliederung oder Reihenfolge von Kapitel 1 hat sich geändert",
  );
  // Fingerabdrücke: 5 Seeds je Eintrag. Eine bewusste Inhaltsänderung einer alten Übung ändert ihn (Regel in defs.ts):
  // dann hier die Prüfsumme neu eintragen. Darstellung, Texte und Umbauten dürfen ihn nie ändern.
  const keys = alte.map((e) => {
    const def = getBlockDef(e.id)!;
    return [e.id, [1, 2, 3, 4, 5].map((seed) => taskKey(taskFromSeed(def, 1, seed), def))];
  });
  assert.equal(sha(keys), FINGERABDRUCK_PRUEFSUMME, "Ein Fingerabdruck einer alten Übung hat sich geändert");
});

// ---------------------------------------------------------------------------
// Info-Kasten und Fingerabdruck-Regel für die neuen Felder

test("Fingerabdruck: Info-Kasten, Sprache, Zeilennummern und Unterschriften gehören nicht dazu, Inhalt schon", () => {
  const def = getBlockDef("jg10-struktogramm-ausgabe")!;
  const task = taskFromSeed(def, 1, 3);
  const a = structuredClone(kodierAufgabeVon(task)) as any;
  assert.ok(a.info?.titel && a.info.absaetze.length >= 1, "Erarbeitung vorhanden");
  const key = (x: unknown) => taskKey({ kind: KODIER_KIND, data: x }, def);
  a.info = { titel: "Anders", absaetze: ["Ganz anders."] };
  assert.equal(key(a), task.key, "info darf den Schlüssel nicht ändern");
  delete a.info;
  assert.equal(key(a), task.key, "auch ohne info derselbe Schlüssel");
  a.reiz[0].unterschrift = "Neu";
  assert.equal(key(a), task.key, "unterschrift darf den Schlüssel nicht ändern");
  a.reiz[0].baum.schritte[0].text += "!";
  assert.notEqual(key(a), task.key, "der Inhalt des Struktogramms zählt");

  const code = taskFromSeed(getBlockDef("codier-tracetabelle")!, 1, 2);
  const c = structuredClone(kodierAufgabeVon(code)) as any;
  const k2 = (x: unknown) => taskKey({ kind: KODIER_KIND, data: x }, getBlockDef("codier-tracetabelle")!);
  c.reiz.sprache = "pseudocode";
  c.reiz.zeilennummern = false;
  assert.equal(k2(c), code.key, "sprache und zeilennummern zählen nicht");
  c.reiz.text += "\nx = 1";
  assert.notEqual(k2(c), code.key, "der Programmtext zählt");
  const d = structuredClone(kodierAufgabeVon(code)) as any;
  d.reiz.markiert = [1];
  assert.notEqual(k2(d), code.key, "markierte Zeilen zählen");
  const e = structuredClone(kodierAufgabeVon(code)) as any;
  e.zeilen[1][1].erwartet = ["999"];
  assert.notEqual(k2(e), code.key, "die erwartete Zelle zählt");
});

// ---------------------------------------------------------------------------
// O: Reihenfolge

const karte = (id: string, text: string) => ({ id, anzeige: { art: "text" as const, text } });
const ordnen = (): AufgabeO => ({
  id: "t-o", seed: 1, format: "O", station: "S", kompetenz: "K", titel: "T", auftrag: "A", tipps: ["a", "b", "c"], erklaerung: "E",
  karten: [karte("k0", "Dritter"), karte("k1", "Erster"), karte("k2", "Vierter"), karte("k3", "Zweiter")],
  loesung: ["k1", "k3", "k0", "k2"],
});

test("O Reihenfolge: richtig, unvollständig, Hinweis auf die erste falsche Stelle, Fehlercodes ohne Zahlen", () => {
  const a = ordnen();
  assert.equal(pruefeO(a, ["k1", "k3", "k0", "k2"]).richtig, true);
  assert.equal(pruefeO(a, undefined).fehlercode, "unvollstaendig");
  assert.equal(pruefeO(a, ["k1", "k3"]).fehlercode, "unvollstaendig");
  assert.equal(pruefeO(a, ["k1", "k1", "k0", "k2"]).fehlercode, "unvollstaendig", "eine Karte doppelt");
  const anfang = pruefeO(a, ["k0", "k1", "k2", "k3"]);
  assert.equal(anfang.richtig, false);
  assert.equal(anfang.fehlercode, "reihenfolge-anfang");
  assert.match(anfang.hinweis!, /erste Karte/);
  const zweite = pruefeO(a, ["k1", "k0", "k3", "k2"]);
  assert.equal(zweite.fehlercode, "reihenfolge-falsch");
  assert.match(zweite.hinweis!, /zweite Stelle/);
  const dritte = pruefeO(a, ["k1", "k3", "k2", "k0"]);
  assert.match(dritte.hinweis!, /ersten 2 Karten stehen richtig/);
  assert.match(dritte.hinweis!, /Stelle 3/);
  assert.equal(reihenfolgeRichtigBis(a, ["k1", "k3", "k2", "k0"]), 2);
  assert.equal(reihenfolgeRichtigBis(a, a.loesung), 4);
  for (const p of [anfang, zweite, dritte]) {
    assert.match(p.fehlercode!, /^[a-z-]+$/, "Fehlercode ohne Zahlen");
    assert.ok(fehlerArt(a, p), "Fehlerart mit Stichwort");
    assert.ok(!/Falsch/.test(p.hinweis!));
  }
  assert.equal(fehlerArt(a, pruefeO(a, ["k1"])), null, "fehlende Eingabe ist keine Fehlvorstellung");
  // aufgabenbezogener Satz wird angehängt
  assert.match(pruefeO({ ...a, hinweis: "Denk an die Zahlen." }, ["k0", "k1", "k2", "k3"]).hinweis!, /Denk an die Zahlen\.$/);
});

test("O Reihenfolge: Beispielübung, jede Karte einmal, Anfang nie schon gelöst, Antworten und Zusammenfassung", () => {
  for (const seed of SEEDS) {
    const a = hol<AufgabeO>("jg10-teilschritte-ordnen", seed);
    assert.equal(a.format, "O");
    assert.deepEqual([...a.loesung].sort(), a.karten.map((k) => k.id).sort(), "alle Karten, jede einmal");
    assert.notDeepEqual(a.karten.map((k) => k.id), [...a.loesung], `seed ${seed}: schon sortiert`);
    assert.equal(new Set(a.karten.map((k) => anzeigeText(k.anzeige))).size, a.karten.length);
    assert.equal(pruefeEingaben(a, richtigeAntwort(a)).richtig, true);
    assert.equal(pruefeEingaben(a, { reihenfolge: a.karten.map((k) => k.id) }).richtig, false, "die Anfangsreihenfolge ist nie richtig");
    for (const v of [0, 1, 2]) assert.equal(pruefeEingaben(a, falscheAntwort(a, v)).richtig, false);
    const text = antwortText(a, richtigeAntwort(a));
    assert.ok(text.includes(" > "), text);
  }
  const a = hol<AufgabeO>("jg10-teilschritte-ordnen", 4);
  assert.match(kodierSummary(a, { ergebnis: "second", versuche: 2, tipps: 1, antwort: richtigeAntwort(a) }), /Antwort: .* > /);
  // gleiche Karten, anders gemischt: derselbe Inhalt für die Wiederholungssperre
  const def = getBlockDef("jg10-teilschritte-ordnen")!;
  const gemischt = structuredClone(a);
  gemischt.karten = [...a.karten].reverse();
  const inhalt = (x: Aufgabe) => contentKey({ kind: "kodier", data: x } as never, def);
  assert.equal(inhalt(gemischt), inhalt(a));
  const andere = structuredClone(a);
  andere.loesung = [...a.loesung].reverse();
  assert.notEqual(inhalt(andere), inhalt(a), "andere richtige Reihenfolge ist eine andere Aufgabe");
});

// ---------------------------------------------------------------------------
// K: Tabelle ausfüllen

const tabelle = (): AufgabeK => ({
  id: "t-k", seed: 1, format: "K", station: "S", kompetenz: "K", titel: "T", auftrag: "A", tipps: ["a", "b", "c"], erklaerung: "E",
  kopf: ["Zeit", "a", "b"],
  zeilen: [["Start", "1", "2"], ["Danach", { erwartet: ["3"] }, { erwartet: ["-1", "−1"] }], ["Zuletzt", { erwartet: ["4.5"] }, { erwartet: ["'x'"] }]],
});

test("K Tabelle ausfüllen: Zellen je Zelle verglichen und normalisiert, falsche Zellen benannt", () => {
  const a = tabelle();
  assert.deepEqual(eingabeZellen(a).map((z) => z.schluessel), ["1-1", "1-2", "2-1", "2-2"]);
  const richtig = { "1-1": "3", "1-2": "-1", "2-1": "4.5", "2-2": "'x'" };
  assert.equal(pruefeK(a, richtig).richtig, true);
  // Normalisierung: Leerraum, Dezimalkomma, Pluszeichen, Minuszeichen, Anführungszeichen, Großschreibung
  assert.equal(pruefeK(a, { "1-1": " 3 ", "1-2": "−1", "2-1": "4,5", "2-2": '"X"' }).richtig, true);
  assert.equal(pruefeK(a, { ...richtig, "1-1": "+3" }).richtig, true);
  assert.equal(zelleNormal("3,0"), "3.0");
  assert.equal(zelleNormal("1,000"), "1.000", "Dezimalkomma");
  // leer: unvollständig, keine Fehlvorstellung
  const leer = pruefeK(a, { ...richtig, "2-1": " " });
  assert.equal(leer.fehlercode, "unvollstaendig");
  assert.equal(fehlerArt(a, leer), null);
  assert.equal(pruefeK(a, undefined).fehlercode, "unvollstaendig");
  // falsche Zellen
  const falsch = pruefeK(a, { ...richtig, "1-2": "7", "2-2": "x" });
  assert.equal(falsch.richtig, false);
  assert.equal(falsch.fehlercode, "zelle-falsch");
  assert.match(falsch.hinweis!, /2 Zellen/);
  assert.match(falsch.hinweis!, /Zeile 2, Spalte „b“/, "erste falsche Zelle mit Spaltenname");
  assert.equal(pruefeK(a, { ...richtig, "1-1": "9" }).hinweis!.startsWith("Eine Zelle stimmt"), true);
  assert.deepEqual(zellenErgebnis(a, { ...richtig, "1-2": "7" }), { "1-1": true, "1-2": false, "2-1": true, "2-2": true });
  assert.ok(fehlerArt(a, falsch));
  assert.match(falsch.fehlercode!, /^[a-z-]+$/);
});

test("K Tabelle ausfüllen: Tracetabelle als Beispiel, Antworten, Zusammenfassung", () => {
  for (const seed of SEEDS) {
    const a = hol<AufgabeK>("codier-tracetabelle", seed);
    assert.equal(a.format, "K");
    assert.ok(eingabeZellen(a).length >= 6);
    assert.equal(pruefeEingaben(a, richtigeAntwort(a)).richtig, true);
    for (const v of [0, 1, 2]) {
      const p = pruefeEingaben(a, falscheAntwort(a, v));
      assert.equal(p.richtig, false);
      assert.ok(p.hinweis && !/Falsch/.test(p.hinweis));
    }
    assert.equal(a.reiz?.art, "code");
    assert.ok(antwortText(a, richtigeAntwort(a)).includes("Zeile 2"));
  }
  // Nachgerechnet: Die erwarteten Werte stimmen mit einer eigenen Auswertung des gezeigten Programms überein
  for (const seed of SEEDS) {
    const a = hol<AufgabeK>("codier-tracetabelle", seed);
    const code = (a.reiz as Extract<Anzeige, { art: "code" }>).text.split("\n");
    const [u, v] = [a.kopf[1], a.kopf[2]];
    const werte: Record<string, number> = { [u]: Number(code[0].split("= ")[1]), [v]: Number(code[1].split("= ")[1]) };
    const durchlaeufe = Number(/range\((\d+)\)/.exec(code[2])![1]);
    assert.equal(a.zeilen.length, durchlaeufe + 1);
    for (let d = 1; d <= durchlaeufe; d++) {
      for (const zeile of [code[3].trim(), code[4].trim()]) {
        const [ziel, term] = zeile.split(" = ");
        werte[ziel] = Function(u, v, `return ${term.replace(/\b(\w)\b/g, "$1")};`)(werte[u], werte[v]);
      }
      const zeile = a.zeilen[d];
      assert.deepEqual(
        [zeile[1], zeile[2]].map((z) => (typeof z === "string" ? z : z.erwartet[0])),
        [String(werte[u]), String(werte[v])],
        `seed ${seed}, Durchlauf ${d}`,
      );
    }
  }
});

// ---------------------------------------------------------------------------
// S: Mehrfachauswahl

const mehrfach = (): AufgabeS => ({
  id: "t-s", seed: 1, format: "S", station: "S", kompetenz: "K", titel: "T", auftrag: "A", tipps: ["a", "b", "c"], erklaerung: "E",
  reiz: { art: "text", text: "x" },
  optionen: [
    { id: "o0", anzeige: { art: "text", text: "A" }, text: "A" },
    { id: "o1", anzeige: { art: "text", text: "B" }, text: "B" },
    { id: "o2", anzeige: { art: "text", text: "C" }, text: "C", hinweis: "C gehört nicht dazu.", fehlercode: "c-verwechselt" },
    { id: "o3", anzeige: { art: "text", text: "D" }, text: "D" },
  ],
  richtig: "o0",
  richtigMehrere: ["o0", "o1"],
});

test("S Mehrfachauswahl: nur genau die richtigen, Hinweis bei zu wenig, zu viel und gemischt", () => {
  const a = mehrfach();
  assert.equal(pruefeSMehrfach(a, ["o1", "o0"]).richtig, true, "Reihenfolge der Wahl egal");
  assert.equal(pruefeSMehrfach(a, []).fehlercode, "keine-auswahl");
  assert.equal(pruefeSMehrfach(a, undefined).fehlercode, "keine-auswahl");
  const wenig = pruefeSMehrfach(a, ["o0"]);
  assert.equal(wenig.fehlercode, "auswahl-zu-wenig");
  assert.match(wenig.hinweis!, /fehlt noch/);
  const viel = pruefeSMehrfach(a, ["o0", "o1", "o3"]);
  assert.equal(viel.fehlercode, "auswahl-zu-viel");
  assert.match(viel.hinweis!, /gehört nicht dazu/);
  const mit = pruefeSMehrfach(a, ["o0", "o1", "o2"]);
  assert.equal(mit.fehlercode, "c-verwechselt", "eigener Hinweis der falschen Option");
  assert.equal(mit.hinweis, "C gehört nicht dazu.");
  const gemischt = pruefeSMehrfach(a, ["o0", "o3"]);
  assert.equal(gemischt.fehlercode, "auswahl-gemischt");
  for (const p of [wenig, viel, gemischt]) {
    assert.match(p.fehlercode!, /^[a-z-]+$/);
    assert.ok(fehlerArt(a, p));
    assert.ok(!/Falsch/.test(p.hinweis!));
  }
  assert.equal(fehlerArt(a, pruefeSMehrfach(a, [])), null);
  // über die Prüfung der Oberfläche und der Server
  assert.equal(pruefeEingaben(a, { wahlen: ["o0", "o1"] }).richtig, true);
  assert.equal(pruefeEingaben(a, { wahl: "o0" }).richtig, false, "eine Einzelwahl reicht bei Mehrfachauswahl nicht");
  assert.equal(antwortText(a, { wahlen: ["o1", "o0"] }), "A; B");
});

test("S Mehrfachauswahl: Beispielübung mit zwei oder drei richtigen unter fünf Antworten", () => {
  const anzahlen = new Set<number>();
  for (const seed of SEEDS) {
    const a = hol<AufgabeS>("jg9-hardware-eingabegeraete", seed);
    assert.ok(a.richtigMehrere && a.richtigMehrere.length >= 2, "mindestens zwei richtige");
    anzahlen.add(a.richtigMehrere!.length);
    assert.equal(a.optionen.length, 5);
    assert.equal(a.richtig, a.richtigMehrere![0], "richtig nennt die erste richtige Option");
    assert.equal(new Set(a.optionen.map((o) => o.text)).size, 5);
    assert.equal(pruefeEingaben(a, richtigeAntwort(a)).richtig, true);
    for (const v of [0, 1, 2, 3]) assert.equal(pruefeEingaben(a, falscheAntwort(a, v)).richtig, false);
    const falsche = a.optionen.filter((o) => !a.richtigMehrere!.includes(o.id));
    for (const o of falsche) assert.ok(o.hinweis, "jede falsche Option kennt ihren Denkfehler");
  }
  assert.deepEqual([...anzahlen].sort(), [2, 3]);
  // Einzelwahl-Aufgaben bleiben, wie sie sind: ohne richtigMehrere
  assert.equal((hol<AufgabeS>("jg9-baustein-benennen", 1) as AufgabeS).richtigMehrere, undefined);
  // anderer Schlüssel bei anderer richtiger Auswahl, gleicher Inhalt bei anderer Mischung
  const def = getBlockDef("jg9-hardware-eingabegeraete")!;
  const task = taskFromSeed(def, 1, 5);
  const a = structuredClone(kodierAufgabeVon(task)) as AufgabeS;
  const key = (x: unknown) => taskKey({ kind: KODIER_KIND, data: x }, def);
  const anders = structuredClone(a) as any;
  anders.richtigMehrere = [anders.richtigMehrere[0], a.optionen.find((o) => !a.richtigMehrere!.includes(o.id))!.id];
  assert.notEqual(key(anders), task.key, "andere richtige Optionen ändern den Schlüssel");
});

// ---------------------------------------------------------------------------
// Anzeigen

/** Alle Anzeigen einer Aufgabe, auch verschachtelt (Reiz, Optionen, Karten, Info) */
function anzeigen(a: Aufgabe): Anzeige[] {
  const liste: Anzeige[] = [];
  const walk = (x: unknown) => {
    if (Array.isArray(x)) return x.forEach(walk);
    if (x && typeof x === "object") {
      const o = x as Record<string, unknown>;
      if (typeof o.art === "string" && ["text", "morse", "winker", "braille", "farbe", "bits", "raster", "bitstrom", "code", "struktogramm", "tabelle", "graph"].includes(o.art)) liste.push(o as unknown as Anzeige);
      Object.values(o).forEach(walk);
    }
  };
  walk(a);
  return liste;
}

function struktoKnoten(k: StruktoKnoten, tiefe = 0): number {
  switch (k.typ) {
    case "anweisung":
      assert.ok(k.text.length > 0);
      return 1;
    case "sequenz":
      assert.ok(k.schritte.length > 0);
      return k.schritte.reduce((s, x) => s + struktoKnoten(x, tiefe + 1), 0);
    case "verzweigung":
      assert.ok(k.bedingung.length > 0);
      return 1 + struktoKnoten(k.ja, tiefe + 1) + (k.nein ? struktoKnoten(k.nein, tiefe + 1) : 0);
    case "zaehlschleife":
      assert.ok(k.kopf.length > 0);
      return 1 + struktoKnoten(k.rumpf, tiefe + 1);
    case "schleife":
      assert.ok(k.bedingung.length > 0);
      return 1 + struktoKnoten(k.rumpf, tiefe + 1);
  }
}

test("Anzeigen: jede neue Art kommt in einer Beispielübung vor und ist in sich stimmig", () => {
  const gesehen = new Set<string>();
  const sprachen = new Set<string>();
  for (const e of neue) {
    for (const seed of SEEDS) {
      const a = e.generator(seed);
      for (const an of anzeigen(a)) {
        gesehen.add(an.art);
        if (an.art === "code") {
          sprachen.add(an.sprache);
          const zeilen = an.text.split("\n").length;
          for (const m of an.markiert ?? []) assert.ok(m >= (an.ersteZeile ?? 1) && m < (an.ersteZeile ?? 1) + zeilen, `${e.id}: markierte Zeile ${m} außerhalb`);
          assert.ok(anzeigeText(an).length > 0);
        } else if (an.art === "tabelle") {
          const spalten = an.kopf?.length ?? an.zeilen[0].length;
          for (const z of an.zeilen) assert.equal(z.length, spalten, `${e.id}: Zeilen gleich lang`);
          for (const [z, s] of an.hervor ?? []) assert.ok(z < an.zeilen.length && s < spalten, `${e.id}: hervorgehobene Zelle ${z},${s}`);
          assert.match(tabelleText(an.kopf, an.zeilen), /Zeile 1/);
        } else if (an.art === "struktogramm") {
          assert.ok(struktoKnoten(an.baum) >= 2);
          assert.ok(struktoText(an.baum).length > 5);
          assert.match(anzeigeText(an), /^Struktogramm: /);
        } else if (an.art === "graph") {
          const ids = new Set(an.knoten.map((k: GraphKnoten) => k.id));
          assert.equal(ids.size, an.knoten.length, `${e.id}: Knoten-ids eindeutig`);
          for (const k of an.kanten) assert.ok(ids.has(k.von) && ids.has(k.nach), `${e.id}: Kante ${k.von} → ${k.nach}`);
          assert.ok(graphText(an.knoten, an.kanten).startsWith("Graph mit den Knoten"));
        }
      }
    }
  }
  assert.deepEqual([...gesehen].filter((x) => ["code", "struktogramm", "tabelle", "graph"].includes(x)).sort(), ["code", "graph", "struktogramm", "tabelle"]);
  assert.deepEqual([...sprachen].sort(), ["pseudocode", "python", "sql"], "alle drei Sprachen in Beispielen");
  // Netzwerkskizze (ungerichtet) und Automat (gerichtet, Start, Endzustand, Schleife) kommen beide vor
  const netz = anzeigen(hol("jg10-netz-am-switch", 2)).find((x) => x.art === "graph") as Extract<Anzeige, { art: "graph" }>;
  assert.ok(netz.kanten.every((k) => !k.gerichtet));
  const automat = anzeigen(hol("q2-dea-wort-akzeptiert", 2)).find((x) => x.art === "graph") as Extract<Anzeige, { art: "graph" }>;
  assert.ok(automat.kanten.every((k) => k.gerichtet));
  assert.ok(automat.knoten.some((k) => k.start) && automat.knoten.some((k) => k.ende));
  assert.ok(SEEDS.some((s) => (anzeigen(hol("q2-dea-wort-akzeptiert", s)).find((x) => x.art === "graph") as any).kanten.some((k: any) => k.von === k.nach)), "Schleifen auf sich selbst kommen vor");
});

test("Beispielübungen rechnen richtig: Automat, SQL-Abfrage, Struktogramm, Tabellenteil", () => {
  // Automat: Das richtige Wort endet im Endzustand q2, die anderen nicht
  for (const seed of SEEDS) {
    const a = hol<AufgabeS>("q2-dea-wort-akzeptiert", seed);
    const g = a.reiz as Extract<Anzeige, { art: "graph" }>;
    const delta = new Map<string, string>();
    for (const k of g.kanten) for (const z of (k.text ?? "").split(", ")) delta.set(`${k.von}|${z}`, k.nach);
    const ende = (w: string) => [...w].reduce((q, z) => delta.get(`${q}|${z}`)!, "q0");
    for (const o of a.optionen) assert.equal(ende(o.text) === "q2", o.id === a.richtig, `${a.id} seed ${seed}: ${o.text}`);
  }
  // SQL: Die Anzahl stimmt mit einer eigenen Auswertung überein
  for (const seed of SEEDS) {
    const a = hol<Extract<Aufgabe, { format: "T" }>>("q1-sql-zeilen-zaehlen", seed);
    const [tab, code] = a.reiz as [Extract<Anzeige, { art: "tabelle" }>, Extract<Anzeige, { art: "code" }>];
    const bed = /WHERE (.*);/.exec(code.text)![1];
    const treffer = tab.zeilen.filter(([, klasse, punkte]) => {
      const kl = /Klasse = '(\w+)'/.exec(bed)?.[1];
      const gr = /Punkte (>=|>) (\d+)/.exec(bed);
      return (!kl || klasse === kl) && (!gr || (gr[1] === ">" ? Number(punkte) > Number(gr[2]) : Number(punkte) >= Number(gr[2])));
    });
    assert.equal(a.erwartet[0], String(treffer.length), `seed ${seed}: ${bed}`);
  }
  // Struktogramm: Die Ausgabe stimmt mit einer eigenen Auswertung überein
  for (const seed of SEEDS) {
    const a = hol<Extract<Aufgabe, { format: "T" }>>("jg10-struktogramm-ausgabe", seed);
    const baum = (a.reiz[0] as Extract<Anzeige, { art: "struktogramm" }>).baum as Extract<StruktoKnoten, { typ: "sequenz" }>;
    const schleife = baum.schritte[1] as Extract<StruktoKnoten, { typ: "zaehlschleife" }>;
    const n = Number(/bis (\d+)/.exec(schleife.kopf)![1]);
    const wenn = schleife.rumpf as Extract<StruktoKnoten, { typ: "verzweigung" }>;
    const term = (wenn.ja as Extract<StruktoKnoten, { typ: "anweisung" }>).text.replace("summe ← summe + ", "");
    let summe = 0;
    for (let i = 1; i <= n; i++) {
      const gilt = wenn.bedingung === "i ist gerade" ? i % 2 === 0 : (() => { const [, op, g] = /i ([<>]) (\d+)/.exec(wenn.bedingung)!; return op === ">" ? i > Number(g) : i < Number(g); })();
      if (gilt) summe += Function("i", `return ${term};`)(i);
    }
    assert.equal(a.erwartet[0], String(summe), `seed ${seed}`);
  }
  // Tabellenteil: Die Markierung passt zur gesuchten Antwort
  for (const seed of SEEDS) {
    const a = hol<AufgabeS>("q1-tabellenteil-benennen", seed);
    const t = a.reiz as Extract<Anzeige, { art: "tabelle" }>;
    const gesucht = a.optionen.find((o) => o.id === a.richtig)!.text;
    const hervor = t.hervor!;
    const gleicheZeile = hervor.every(([z]) => z === hervor[0][0]);
    const gleicheSpalte = hervor.every(([, s]) => s === hervor[0][1]);
    assert.equal(gesucht, hervor.length === 1 ? "Attributwert" : gleicheZeile ? "Datensatz" : gleicheSpalte ? "Attribut" : "?", `seed ${seed}`);
  }
});

// ---------------------------------------------------------------------------
// Alle neuen Übungen im Zusammenspiel

test("Neue Übungen: freundliche Texte ohne Gedankenstriche, drei Tipps, Fehlerarten mit Stichwort", () => {
  const codes = new Set<string>();
  for (const e of neue) {
    const def = getBlockDef(e.id)!;
    assert.ok(def, e.id);
    for (const seed of SEEDS) {
      const a = hol(e.id, seed);
      const texte = [a.titel, a.auftrag, a.erklaerung, ...a.tipps, a.regel?.titel ?? "", ...(a.regel?.schritte ?? []), a.info?.titel ?? "", ...(a.info?.absaetze ?? [])];
      for (const t of texte) {
        assert.ok(!/—| – /.test(t), `${e.id}: Gedankenstrich in „${t}“`);
        assert.ok(!/undefined|NaN|\[object/.test(t), `${e.id}: ${t}`);
      }
      assert.equal(new Set(a.tipps).size, 3, `${e.id}: drei verschiedene Tipps`);
      assert.ok(a.auftrag.length <= 160, `${e.id}: Auftrag zu lang`);
      for (const v of [0, 1, 2]) {
        const p = pruefeEingaben(a, falscheAntwort(a, v));
        assert.ok(p.hinweis && !/—| – |Falsch/.test(p.hinweis), `${e.id}: ${p.hinweis}`);
        const art = fehlerArt(a, p);
        assert.ok(art, `${e.id}: Fehlerart`);
        assert.ok(art.tag.length >= 3 && art.tag.length <= 40 && art.tag !== "Antwort falsch", `${e.id}: Stichwort „${art.tag}“`);
        assert.ok(!/\d/.test(art.code.split(".")[2] ?? ""), `${art.code}: Fehlercode ohne Zahlen`);
        codes.add(art.code);
      }
      // Eine falsche Antwort kennt der Fingerabdruck nicht; derselbe Seed gibt dieselbe Aufgabe und denselben Schlüssel
      assert.equal(taskKey(taskFromSeed(def, 1, seed), def), taskKey(taskFromSeed(def, 1, seed), def));
      assert.ok(kodierKeyOf(a) !== undefined);
    }
  }
  assert.ok(codes.size >= 8, `nur ${codes.size} Fehlerarten`);
});

test("Neue Übungen: eine Erarbeitung (Info-Kasten) steht über dem Auftrag; Beispiele mit Zufall", () => {
  const mitInfo = neue.filter((e) => e.generator(1).info);
  assert.ok(mitInfo.length >= 4, "mehrere Beispiele mit Info-Kasten");
  assert.ok(mitInfo.some((e) => e.generator(1).info?.anzeige), "ein Info-Kasten mit Anzeige");
  for (const e of neue) {
    const def = getBlockDef(e.id)!;
    const keys = new Set(SEEDS.map((s) => contentKey(taskFromSeed(def, 1, s), def)));
    assert.ok(keys.size >= 10, `${e.id}: nur ${keys.size} verschiedene Aufgaben in 50 Seeds`);
  }
  // Format O und K sind in den Beispielen der Übersicht
  assert.equal(BEISPIEL_GENERATOREN.O(3).format, "O");
  assert.equal(BEISPIEL_GENERATOREN.K(3).format, "K");
  assert.equal(blockDefs.filter((d) => neue.some((e) => e.id === d.id)).length, neue.length);
});
