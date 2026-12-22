// Codierwerkstatt als Übungen: Katalog-Aufbau, Erzeugung, Prüfung, Fehlerarten, Protokoll – npx tsx --test server/tests/kodier-uebungen.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { blockDefs, books, getBlockDef, locateBlock, taskFromSeed, taskKey, KODIER_BOOK_ID, KODIER_KIND, type Task } from "../../src/content/index.ts";
import { KATALOG, KATALOG_THEMEN } from "../../src/content/kodier/katalog.ts";
import type { Aufgabe } from "../../src/content/kodier/aufgaben.ts";
import { falscheAntwort, pruefeEingaben, richtigeAntwort } from "../../src/content/kodier/antworten.ts";
import { pruefeProgramm } from "../../src/content/kodier/programm.ts";
import { anzeigeText, antwortText, fehlerArt, kodierSummary, type KodierLog } from "../../src/content/kodier/zusammenfassung.ts";
import { kodierAufgabeVon } from "../../src/content/kodier/defs.ts";

const SEEDS = Array.from({ length: 50 }, (_, i) => i * 7 + 1);
const MISTAKE_CODE = /^[a-z0-9._-]{1,60}$/; // wie server/blocks.ts

const eintraege = KATALOG;

test("Buch „Einführungsphase“ (Codierwerkstatt): Kapitel 1 Kodierungen unverändert gegliedert, Katalogeinträge als Übungen", () => {
  // Seit Welle 0 gibt es weitere Bücher (Jahrgang 9, 10, Q1, Q2); das Buch `codier` ist die Einführungsphase (Jahrgang 11)
  const book = books.find((b) => b.id === "codier")!;
  assert.equal(book.id, KODIER_BOOK_ID);
  assert.equal(book.title, "Einführungsphase");
  assert.equal(book.grade, 11);
  const kodierungen = book.chapters.find((chapter) => chapter.id === "codier-1")!;
  assert.equal(kodierungen.title, "Kodierungen");
  assert.equal(book.chapters[0].id, "codier-1", "Kapitel 1 bleibt das erste Kapitel");
  const urspruenglich = kodierungen.sections.slice(0, 10);
  assert.deepEqual(
    urspruenglich.map((section) => section.title),
    ["Morsecode", "Winkeralphabet", "Brailleschrift", "Binärkodierung", "Hexadezimalkodierung", "Farbkodierung (RGB und Hex-Farbcodes)", "Unbekannte Kodierungen anwenden", "ASCII", "Fehler erkennen", "Bildkodierung"],
  );
  // jede Übung genau einmal; innerhalb eines Unterkapitels Kompetenzen in Themenreihenfolge
  const order = KATALOG_THEMEN.flatMap((thema) => thema.kompetenzen.map((k) => k.id));
  for (const section of urspruenglich) {
    assert.ok(section.blocks.length > 0, section.title);
    const komp = section.blocks.map((block) => eintraege.find((e) => e.id === block.id)!.kompetenz);
    assert.deepEqual(komp, [...komp].sort((x, y) => order.indexOf(x) - order.indexOf(y)), section.title);
  }
  const ids = urspruenglich.flatMap((section) => section.blocks.map((block) => block.id));
  const kodierungenEintraege = eintraege.filter((e) => !e.ort);
  assert.equal(ids.length, kodierungenEintraege.length, "alle Kodierungen, auch die Programme (Format P)");
  assert.deepEqual([...ids].sort(), kodierungenEintraege.map((e) => e.id).sort());
  for (const buch of books) for (const chapter of buch.chapters) {
    for (const section of chapter.sections) for (const block of section.blocks) {
      assert.ok(block.title.length > 3 && block.description.length > 10, block.id);
      assert.deepEqual(Object.keys(block.levels), ["1"], `${block.id}: genau eine Stufe`);
      assert.equal(locateBlock(block.id)?.chapter.id, chapter.id);
    }
  }
});

test("Format P (Programmieren): vier Programm-Übungen im passenden Unterkapitel, Musterlösung besteht, Gerüst nicht", () => {
  const erwartet: Record<string, string> = {
    "bi2-programm": "Binärkodierung",
    "hx2-programm-hex": "Hexadezimalkodierung",
    "ck1-programm-codebuch": "Unbekannte Kodierungen anwenden",
    "ck2-programm-verdoppeln": "Fehler erkennen",
    "ck2-programm-alphabetnummer": "Unbekannte Kodierungen anwenden",
  };
  assert.deepEqual(KATALOG.filter((e) => e.format === "P").map((e) => e.id).sort(), Object.keys(erwartet).sort());
  for (const [id, abschnitt] of Object.entries(erwartet)) {
    assert.ok(getBlockDef(id), id);
    assert.equal(locateBlock(id)?.section.title, abschnitt, id);
    for (const seed of SEEDS.slice(0, 12)) {
      const a = kodierAufgabeVon(taskFromSeed(getBlockDef(id)!, 1, seed)) as Aufgabe & { format: "P" };
      assert.equal(a.format, "P");
      const richtig = pruefeProgramm(a, a.loesung);
      assert.ok(richtig.richtig, `${id} seed ${seed}: ${richtig.hinweis}`);
      const geruest = pruefeProgramm(a, a.starter);
      assert.equal(geruest.richtig, false, `${id} seed ${seed}: das Gerüst allein besteht nicht`);
      assert.equal(geruest.fehlercode, "programm");
      // ein Schreibfehler ist keine falsche Antwort, sondern wird als solcher erkannt
      assert.equal(pruefeProgramm(a, "while while").syntax, true);
    }
  }
  // Die Schalter-Aufgabe nennt die Zielzahl der gewerteten Runde, nicht irgendeine
  const bi = kodierAufgabeVon(taskFromSeed(getBlockDef("bi2-programm")!, 1, 5)) as Aufgabe & { format: "P" };
  assert.match(bi.auftrag, new RegExp(`Zahl ${bi.ziel} `));
  assert.equal(pruefeProgramm(bi, `schalte(0)\n`).richtig, false, "nur die genannte Zahl einzustellen besteht nicht");
});

test("Jede Übung: gemeinsames Aufgabenformat, eine Stufe, 50 Seeds deterministisch, Fingerabdruck stabil", () => {
  assert.equal(blockDefs.length, eintraege.length);
  for (const def of blockDefs) {
    assert.equal(def.kind, "luecken");
    assert.deepEqual(def.levels, [1]);
    const keys = new Set<string>();
    for (const seed of SEEDS) {
      const a = taskFromSeed(def, 1, seed);
      const b = taskFromSeed(def, 1, seed);
      assert.deepEqual(a, b, `${def.id} seed ${seed}`);
      assert.equal(a.key, b.key);
      assert.equal(taskKey(a, def), a.key);
      // Stufe 2 oder 3 wird auf 1 begrenzt und ändert die Aufgabe nicht
      assert.deepEqual(taskFromSeed(def, 3, seed).data, a.data, `${def.id}: Stufe ohne Wirkung`);
      const back = JSON.parse(JSON.stringify(a)) as Task;
      assert.equal(taskKey(back, def), a.key, "Fingerabdruck nach JSON-Roundtrip");
      keys.add(a.key);
    }
    assert.ok(keys.size >= 20, `${def.id}: nur ${keys.size} verschiedene Aufgaben in 50 Seeds`);
  }
});

test("Jede Übung: die richtige Antwort besteht die Prüfung, eine falsche fällt durch (50 Seeds)", () => {
  for (const def of blockDefs) {
    for (const seed of SEEDS) {
      const a = kodierAufgabeVon(taskFromSeed(def, 1, seed)) as Aufgabe;
      assert.ok(pruefeEingaben(a, richtigeAntwort(a)).richtig, `${def.id} seed ${seed}: richtige Antwort`);
      for (const variante of [0, 1, 2]) {
        const falsch = falscheAntwort(a, variante);
        const pruefung = pruefeEingaben(a, falsch);
        assert.equal(pruefung.richtig, false, `${def.id} seed ${seed} v${variante}: falsche Antwort`);
        assert.ok(pruefung.hinweis && !/Falsch/.test(pruefung.hinweis), `${def.id}: freundlicher Hinweis`);
      }
    }
  }
});

test("Fehlerarten: stabiler Code im erlaubten Format mit deutschem Stichwort, Kompetenz im Code", () => {
  const codes = new Set<string>();
  for (const def of blockDefs) {
    for (const seed of SEEDS.slice(0, 20)) {
      const a = kodierAufgabeVon(taskFromSeed(def, 1, seed)) as Aufgabe;
      for (const variante of [0, 1, 2]) {
        const art = fehlerArt(a, pruefeEingaben(a, falscheAntwort(a, variante)));
        assert.ok(art, `${def.id}: Fehlerart fehlt`);
        assert.match(art.code, MISTAKE_CODE, art.code);
        assert.ok(art.code.startsWith(`kodier.${a.kompetenz.toLowerCase()}.`), art.code);
        assert.ok(art.tag.length >= 3 && art.tag.length <= 40 && art.tag !== "Antwort falsch" || art.code.includes("antwort"), `${def.id}: Stichwort ${art.tag}`);
        codes.add(art.code);
      }
    }
  }
  assert.ok(codes.size >= 20, `nur ${codes.size} verschiedene Fehlerarten`);
  // fehlende Eingaben sind keine Fehlvorstellung
  const a = kodierAufgabeVon(taskFromSeed(getBlockDef("zc2-morse-wort-waehlen")!, 1, 3)) as Aufgabe;
  assert.equal(fehlerArt(a, pruefeEingaben(a, {})), null);
  assert.equal(fehlerArt(a, pruefeEingaben(a, richtigeAntwort(a))), null);
});

test("Protokoll und Kurzfassung: Auftrag, Antwort und Ergebnis, auch für Rückschau-Texte", () => {
  for (const def of blockDefs) {
    const task = taskFromSeed(def, 1, 11);
    const a = kodierAufgabeVon(task) as Aufgabe;
    const antwort = richtigeAntwort(a);
    assert.ok(antwortText(a, antwort).length > 0, `${def.id}: Antworttext`);
    const log: KodierLog = { v: 1, ergebnis: "second", versuche: 2, tipps: 1, antwort };
    const text = kodierSummary(a, JSON.parse(JSON.stringify(log)));
    assert.ok(text.includes(a.auftrag) && text.includes("im 2. Versuch richtig") && text.includes("Tipps: 1"), def.id);
    assert.equal(def.summarize!(task, log), text);
    assert.equal(def.summarize!(task, { kaputt: true }), kodierSummary(a), "unbekanntes Protokoll: nur der Auftrag");
    // Protokolle bleiben klein (Grenze je Lauf: server/blocks.ts MAX_LOG_BYTES)
    assert.ok(JSON.stringify(log).length < 2000, `${def.id}: Protokoll zu groß`);
  }
  assert.equal(anzeigeText({ art: "bits", bits: [1, 0, 1] }), "101");
});

test("Ansicht: „luecken“ und die frühere Art „kodier“ (gespeicherte Aufgaben) sind in der Ansichten-Registry eingetragen", () => {
  const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../src/ui/exercise");
  const index = fs.readFileSync(path.join(dir, "index.ts"), "utf8");
  const kodier = fs.readFileSync(path.join(dir, "Kodier.tsx"), "utf8");
  assert.match(index, /import "\.\/Kodier";/);
  assert.match(kodier, /registerExerciseView\(LUECKEN_KIND, /);
  assert.match(kodier, /registerExerciseView\(KODIER_KIND, /);
  assert.equal(KODIER_KIND, "kodier");
  assert.ok(!fs.existsSync(path.join(dir, "DemoAuswahl.tsx")), "Platzhalter-Ansicht ist entfernt");
  assert.deepEqual([...new Set(blockDefs.map((def) => def.kind))], ["luecken"]);
});
