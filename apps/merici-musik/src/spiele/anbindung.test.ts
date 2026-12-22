// Tests: Anbindung der Spiele an Merici Musik (Abschnitt „Knobeln und Spielen“): Katalog, Sichtbarkeit, Filter, kein Pause-Import.
// Mit einem Test-Spiel, das hier angemeldet wird (das echte Spielverzeichnis bleibt leer).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { registriereSpiele, SOLO_SPIELE, spielZuBlock } from "@schule/kern/src/spiele";
import { addBook, books, isGameBlock, isReady, isViewable, locateBlock, type Book } from "../content";
import { MUSIK_SPIELE } from "./index";
import { SPIEL_ABSCHNITTE, spielAbschnittFuer, spielAbschnittId, SPIEL_ABSCHNITT_TITEL } from "../content/musik/spielkatalog";
import { musikBuecher } from "../content/musik/defs";
import { GLIEDERUNG } from "../content/musik/gliederung";

const BLOCK = "spiel-testanbindung";
const SPIEL = "testanbindung";

registriereSpiele([{
  block: BLOCK,
  solo: {
    id: SPIEL, titel: "Testspiel", kurz: "Ein Spiel nur für den Test.",
    stufen: { 1: "Leicht.", 2: "Mittel.", 3: "Schwer." }, ziel: "Schaffe die Runde.",
  },
}]);

const ABSCHNITT = [{ kapitel: "t-1", bloecke: [BLOCK] }] as const;

test("Echte Anmeldung: jeder Eintrag in SPIEL_ABSCHNITTE hat sein Kapitel, angemeldete Spiele und steht am Kapitelende", () => {
  const kapitelIds = new Set(GLIEDERUNG.flatMap((buch) => buch.kapitel.map((k) => k.id)));
  for (const eintrag of SPIEL_ABSCHNITTE) {
    assert.ok(kapitelIds.has(eintrag.kapitel), `${eintrag.kapitel}: Kapitel gibt es in der Gliederung`);
    for (const block of eintrag.bloecke) assert.ok(spielZuBlock(block), `${block}: als Spiel angemeldet (src/spiele/index.ts)`);
  }
  for (const spiel of MUSIK_SPIELE) assert.ok(spiel.block.startsWith("spiel-"), `${spiel.block}: Block-Ids der Spiele beginnen mit „spiel-“`);
  for (const buch of musikBuecher) for (const kapitel of buch.chapters) {
    kapitel.sections.forEach((abschnitt, i) => {
      if (!abschnitt.knobeln) return;
      assert.equal(i, kapitel.sections.length - 1, `${kapitel.id}: Knobeln und Spielen steht am Ende`);
      assert.equal(abschnitt.id, spielAbschnittId(kapitel.id));
      for (const block of abschnitt.blocks) assert.ok(isGameBlock(block.id), `${block.id} ist ein Spiel`);
    });
  }
});

test("Abschnitt „Knobeln und Spielen“: Id, keine Nummer, knobeln, Block aus den Angaben des Spiels", () => {
  const abschnitt = spielAbschnittFuer("t-1", ABSCHNITT)!;
  assert.equal(abschnitt.id, "t-1-knobeln");
  assert.equal(abschnitt.id, spielAbschnittId("t-1"));
  assert.equal(abschnitt.number, "");
  assert.equal(abschnitt.title, SPIEL_ABSCHNITT_TITEL);
  assert.equal(abschnitt.knobeln, true);
  assert.equal(abschnitt.blocks.length, 1);
  const block = abschnitt.blocks[0];
  assert.equal(block.id, BLOCK);
  assert.equal(block.title, "Spiel: Testspiel");
  assert.equal(block.description, "Ein Spiel nur für den Test.");
  assert.deepEqual(block.levels, { 1: "Leicht.", 2: "Mittel.", 3: "Schwer." });
  assert.equal(spielZuBlock(BLOCK), SPIEL);
  assert.ok(SOLO_SPIELE[SPIEL]);
});

test("Nicht angemeldete Spiel-Ids ergeben keinen Block und keinen Abschnitt", () => {
  assert.equal(spielAbschnittFuer("t-1", [{ kapitel: "t-1", bloecke: ["spiel-gibt-es-nicht"] }]), null);
  assert.equal(spielAbschnittFuer("t-2", ABSCHNITT), null, "anderes Kapitel");
});

// Buch mit NUR einem Abschnitt „Knobeln und Spielen“ (Sichtbarkeitstest)
const BUCH: Book = {
  id: "t", title: "Testbuch", grade: 5,
  chapters: [{ id: "t-1", number: "9", title: "Nur Spiele", sections: [spielAbschnittFuer("t-1", ABSCHNITT)!] }],
};
addBook(BUCH);

test("Sichtbarkeit (a): Das Buch mit nur einem Spielabschnitt erscheint in den Büchern, die Übung ist bekannt und spielbar", () => {
  assert.ok(books.some((b) => b.id === "t"));
  const ort = locateBlock(BLOCK)!;
  assert.equal(ort.section.knobeln, true);
  assert.equal(ort.chapter.id, "t-1");
  assert.equal(isGameBlock(BLOCK), true);
  assert.equal(isGameBlock("jg5-1-1-irgendeine"), false);
  assert.equal(isReady(BLOCK), true, "hasTasks: Spiel zählt als Übung");
  assert.equal(isViewable(BLOCK), true);
});

test("Spiel-Abschnitt erbt den Entwurf-Stand des Kapitels", () => {
  const entwurf: Book = { id: "t2", title: "Entwurf", grade: 5, chapters: [{ id: "t-2", number: "10", title: "Entwurf", entwurf: true, sections: [{ id: "t-2-knobeln", number: "", title: SPIEL_ABSCHNITT_TITEL, knobeln: true, blocks: [{ id: "spiel-testanbindung-entwurf", title: "x", description: "x", levels: {} }] }] }] };
  registriereSpiele([{ block: "spiel-testanbindung-entwurf", solo: { id: "testanbindung-entwurf", titel: "T", kurz: "k", stufen: { 1: "a", 2: "b", 3: "c" }, ziel: "z" } }]);
  addBook(entwurf);
  assert.equal(isReady("spiel-testanbindung-entwurf"), false, "Entwurf: nicht übbar");
  assert.equal(isGameBlock("spiel-testanbindung-entwurf"), true);
});

test("Abschnitts-Ids der Spielabschnitte sind eindeutig und ohne Gliederungs-Ids", () => {
  const ids = books.flatMap((b) => b.chapters.flatMap((c) => c.sections.map((x) => x.id)));
  assert.equal(new Set(ids).size, ids.length);
});

// --- kein Pause-Import ------------------------------------------------------------------------------------------------------

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const REPO = path.resolve(WURZEL, "../..");
const PAKETE: Record<string, string> = {
  "@schule/kern/": path.join(REPO, "packages/kern/"),
  "@schule/noten/": path.join(REPO, "packages/noten/"),
  "@schule/luecken/": path.join(REPO, "packages/luecken/"),
  "@app/": WURZEL + "/",
};

function aufloesen(von: string, spec: string): string | null {
  let basis: string | null = null;
  if (spec.startsWith(".")) basis = path.resolve(path.dirname(von), spec);
  else for (const [praefix, ziel] of Object.entries(PAKETE)) if (spec.startsWith(praefix)) basis = path.join(ziel, spec.slice(praefix.length));
  if (!basis) return null;
  for (const kandidat of [basis, basis + ".ts", basis + ".tsx", path.join(basis, "index.ts"), path.join(basis, "index.tsx")]) {
    if (fs.existsSync(kandidat) && fs.statSync(kandidat).isFile() && /\.(ts|tsx)$/.test(kandidat)) return kandidat;
  }
  return null;
}

function erreichbar(start: string[]): Map<string, string> {
  const gesehen = new Map<string, string>();
  const stapel = [...start];
  while (stapel.length) {
    const datei = stapel.pop()!;
    if (gesehen.has(datei)) continue;
    const text = fs.readFileSync(datei, "utf8");
    gesehen.set(datei, text);
    for (const m of text.matchAll(/(?:from|import)\s*\(?\s*["']([^"']+)["']/g)) {
      const ziel = aufloesen(datei, m[1]);
      if (ziel) stapel.push(ziel);
    }
  }
  return gesehen;
}

function dateienUnter(ordner: string): string[] {
  return fs.readdirSync(ordner, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? dateienUnter(path.join(ordner, e.name)) : /\.(ts|tsx)$/.test(e.name) && !/\.test\.ts$/.test(e.name) ? [path.join(ordner, e.name)] : []));
}

test("Spiel-Zweig (a): SpielSeite und src/spiele/** laden nichts aus pause.tsx und rufen keine Pause-Liste", () => {
  const start = [path.join(WURZEL, "src/ui/SpielSeite.tsx"), ...dateienUnter(path.join(WURZEL, "src/spiele"))];
  const alle = erreichbar(start);
  assert.ok(alle.size > 10, "der Import-Graph wurde wirklich durchlaufen");
  for (const [datei, text] of alle) {
    assert.ok(!/(^|\/)pause\.tsx?$/.test(datei), `lädt pause: ${datei}`);
    assert.ok(!/usePausedList|api\/paused|pausedList/.test(text), `Pause-Aufruf in ${path.relative(REPO, datei)}`);
  }
});

test("Spiel-Zweig: BlockPage zweigt in Book.tsx vor der Stufenwahl ab (isGameBlock → SpielSeite)", () => {
  const book = fs.readFileSync(path.join(WURZEL, "src/ui/Book.tsx"), "utf8");
  const i = book.indexOf("export function BlockPage(");
  assert.ok(i > 0);
  // ganze Funktion bis zur schließenden Klammer am Zeilenanfang
  const kopf = book.slice(i, book.indexOf("\n}", i));
  assert.ok(kopf.includes("isGameBlock(props.blockId)") && kopf.includes("<SpielSeite"), "Spiel-Zweig steht im Wrapper");
  const uebung = book.slice(book.indexOf("function UebungsSeite("));
  assert.ok(uebung.includes("usePausedList"), "die Übungsseite behält ihre Pause-Liste");
  assert.ok(!kopf.includes("usePausedList"), "der Wrapper ruft keine Pause-Liste");
});

test("Texte aller angemeldeten Spiele: ohne Gedankenstriche, „undefined“, „NaN“ und gerade Anführungszeichen", () => {
  assert.ok(Object.keys(SOLO_SPIELE).length > 0);
  for (const info of Object.values(SOLO_SPIELE)) {
    const texte = [info.titel, info.kurz, info.ziel, ...(info.anleitung === undefined ? [] : [info.anleitung]), ...Object.values(info.stufen)];
    for (const text of texte) {
      assert.ok(text.trim().length > 0, `${info.id}: leerer Text`);
      assert.ok(!/—| – |undefined|NaN|"/.test(text), `${info.id}: unsauberer Text „${text}“`);
    }
  }
});
