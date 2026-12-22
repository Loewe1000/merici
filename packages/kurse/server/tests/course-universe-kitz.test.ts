import test from "node:test";
import assert from "node:assert/strict";
import { countBlocks, evaluateProgram, type Task } from "../../src/course/engine.ts";
import { fromCode, toCode } from "../../src/course/code.ts";
import { programFromWorkspace, workspaceForProgram } from "../../src/course/blockProgram.ts";
import { instantiateWorld } from "../../src/course/worldVariants.ts";
import { gradedRound } from "../../src/course/worldRounds.ts";
import { normalizeSource, translateNames } from "../../src/course/commandNames.ts";
// Der Kurs ergänzt den Blockvorrat (tasks.ts), darum erst laden und dann die Level prüfen.
import "../../src/course/tasks.ts";
import { kitzTasks } from "../../src/course/universes/kitzTasks.ts";
import { hoehenwert, kitz, temperaturAn, type KitzSetup } from "../../src/course/universes/kitz.ts";

const task = (id: string) => kitzTasks.find((item) => item.id === id)!;
const kapitel = (id: string) => kitzTasks.filter((item) => item.chapterId === id);
const py = (zeilen: string[]) => zeilen.join("\n") + "\n";
const python = (t: Task, source: string) => evaluateProgram(t, fromCode(source, "python", t));
/** Abgelehnt: beim Lesen (zu viele Blöcke) oder in mindestens einer bewerteten Runde. */
function besteht(t: Task, source: string): boolean {
  let program;
  try {
    program = fromCode(source, "python", t);
  } catch {
    return false;
  }
  return [1, 2, 3, 4, 5].some((seed) => evaluateProgram(gradedRound(t, seed), program).status === "success");
}

/** Abgeschriebene oder abgekürzte Programme, die nicht bestehen dürfen. */
const UMGEHUNGEN: Record<string, Record<string, string>> = {
  "kitz-erster-flug": {
    "Spalte und Reihe vertauscht": py(["fliege_zu(2, 4)", "markiere()", "fliege_zu(0, 0)", "lande()"]),
    "Ohne zu landen": py(["fliege_zu(4, 2)", "markiere()"]),
  },
  "kitz-waermebild": {
    "Zahl selbst hingeschrieben": py(["fliege_zu(3, 1)", "ausgeben(29)", "fliege_zu(0, 0)", "lande()"]),
    "Vor dem Flug gemessen": py(["ausgeben(waerme())", "fliege_zu(3, 1)", "fliege_zu(0, 0)", "lande()"]),
  },
  "kitz-bahn": {
    "Nur 7 Felder": py(["for s in range(7):", "    fliege_zu(s, 0)", "    ausgeben(waerme())", "fliege_zu(0, 0)", "lande()"]),
    "Ohne Schleife": py(["fliege_zu(0, 0)", "ausgeben(waerme())", "fliege_zu(1, 0)", "ausgeben(waerme())", "fliege_zu(2, 0)", "ausgeben(waerme())", "fliege_zu(3, 0)", "ausgeben(waerme())", "fliege_zu(4, 0)", "ausgeben(waerme())", "fliege_zu(5, 0)", "ausgeben(waerme())", "fliege_zu(6, 0)", "ausgeben(waerme())", "fliege_zu(7, 0)", "ausgeben(waerme())", "fliege_zu(0, 0)", "lande()"]),
  },
  "kitz-erste-fahne": {
    "Überall Fahnen": py(["for s in range(8):", "    fliege_zu(s, 0)", "    markiere()", "fliege_zu(0, 0)", "lande()"]),
    "Feste Spalte": py(["fliege_zu(5, 0)", "markiere()", "fliege_zu(0, 0)", "lande()"]),
  },
  "kitz-fehlalarm": {
    "Starter": py(["for s in range(10):", "    fliege_zu(s, 0)", "    if waerme() > 15:", "        markiere()", "fliege_zu(0, 0)", "lande()"]),
    "Schwelle 25": py(["for s in range(10):", "    fliege_zu(s, 0)", "    if waerme() > 25:", "        markiere()", "fliege_zu(0, 0)", "lande()"]),
    "Schwelle 37": py(["for s in range(10):", "    fliege_zu(s, 0)", "    if waerme() > 37:", "        markiere()", "fliege_zu(0, 0)", "lande()"]),
  },
  "kitz-ganze-wiese": {
    "Scheinschleife und abgeschrieben": py(["for r in range(2):", "    for s in range(2):", "        fliege_zu(s, r)", "fliege_zu(0, 0)", "if waerme() > 33:", "    markiere()", "fliege_zu(1, 0)", "if waerme() > 33:", "    markiere()", "fliege_zu(2, 0)", "if waerme() > 33:", "    markiere()", "fliege_zu(3, 0)", "if waerme() > 33:", "    markiere()", "fliege_zu(4, 0)", "if waerme() > 33:", "    markiere()", "fliege_zu(5, 0)", "if waerme() > 33:", "    markiere()", "fliege_zu(0, 1)", "if waerme() > 33:", "    markiere()", "fliege_zu(1, 1)", "if waerme() > 33:", "    markiere()", "fliege_zu(2, 1)", "if waerme() > 33:", "    markiere()", "fliege_zu(3, 1)", "if waerme() > 33:", "    markiere()", "fliege_zu(4, 1)", "if waerme() > 33:", "    markiere()", "fliege_zu(5, 1)", "if waerme() > 33:", "    markiere()", "fliege_zu(0, 2)", "if waerme() > 33:", "    markiere()", "fliege_zu(1, 2)", "if waerme() > 33:", "    markiere()", "fliege_zu(2, 2)", "if waerme() > 33:", "    markiere()", "fliege_zu(3, 2)", "if waerme() > 33:", "    markiere()", "fliege_zu(4, 2)", "if waerme() > 33:", "    markiere()", "fliege_zu(5, 2)", "if waerme() > 33:", "    markiere()", "fliege_zu(0, 3)", "if waerme() > 33:", "    markiere()", "fliege_zu(1, 3)", "if waerme() > 33:", "    markiere()", "fliege_zu(2, 3)", "if waerme() > 33:", "    markiere()", "fliege_zu(3, 3)", "if waerme() > 33:", "    markiere()", "fliege_zu(4, 3)", "if waerme() > 33:", "    markiere()", "fliege_zu(5, 3)", "if waerme() > 33:", "    markiere()", "fliege_zu(0, 0)", "lande()"]),
    "Nur eine Reihe": py(["for s in range(6):", "    fliege_zu(s, 0)", "    if waerme() > 33:", "        markiere()", "fliege_zu(0, 0)", "lande()"]),
    "Spalten und Reihen vertauscht": py(["for r in range(6):", "    for s in range(4):", "        fliege_zu(s, r)", "        if waerme() > 33:", "            markiere()", "fliege_zu(0, 0)", "lande()"]),
  },
  "kitz-jede-wiese": {
    "Feste Zahlen 6 und 4": py(["for r in range(4):", "    for s in range(6):", "        fliege_zu(s, r)", "        if waerme() > 33:", "            markiere()", "fliege_zu(0, 0)", "lande()"]),
    "Zu groß geraten": py(["for r in range(5):", "    for s in range(8):", "        fliege_zu(s, r)", "        if waerme() > 33:", "            markiere()", "fliege_zu(0, 0)", "lande()"]),
  },
  "kitz-zaehlen": {
    "Feste Antwort 3": py(["for r in range(4):", "    for s in range(6):", "        fliege_zu(s, r)", "        if waerme() > 33:", "            markiere()", "ausgeben(3)", "fliege_zu(0, 0)", "lande()"]),
    "Zähler in der Schleife zurückgesetzt": py(["for r in range(4):", "    anzahl = 0", "    for s in range(6):", "        fliege_zu(s, r)", "        if waerme() > 33:", "            markiere()", "            anzahl += 1", "ausgeben(anzahl)", "fliege_zu(0, 0)", "lande()"]),
  },
  "kitz-zwei-arten": {
    "Kitze doppelt als Gegenstand gezählt": py(["kitze = 0", "dinge = 0", "for r in range(4):", "    for s in range(6):", "        fliege_zu(s, r)", "        if waerme() > 33:", "            markiere()", "            kitze += 1", "        if waerme() > 17:", "            dinge += 1", "ausgeben(kitze)", "ausgeben(dinge)", "fliege_zu(0, 0)", "lande()"]),
  },
  "kitz-je-reihe": {
    "Zähler nie zurückgesetzt": py(["n = 0", "for r in range(4):", "    for s in range(6):", "        fliege_zu(s, r)", "        if waerme() > 33:", "            markiere()", "            n += 1", "    ausgeben(n)", "fliege_zu(0, 0)", "lande()"]),
  },
  "kitz-zurueck": {
    "Beide Bahnen nach rechts": py(["for r in range(2):", "    for s in range(8):", "        fliege_zu(s, r)", "        if waerme() > 33:", "            markiere()", "fliege_zu(0, 0)", "lande()"]),
  },
  "kitz-hin-und-her": {
    "Immer nach rechts": py(["for r in range(5):", "    for s in range(8):", "        fliege_zu(s, r)", "        if waerme() > 33:", "            markiere()", "fliege_zu(0, 0)", "lande()"]),
    "Reihenpaare ohne Rest": py(["for p in range(2):", "    for s in range(8):", "        fliege_zu(s, 2 * p)", "        if waerme() > 33:", "            markiere()", "    for s in range(8):", "        fliege_zu(7 - s, 2 * p + 1)", "        if waerme() > 33:", "            markiere()", "for s in range(8):", "    fliege_zu(s, 4)", "    if waerme() > 33:", "        markiere()", "fliege_zu(0, 0)", "lande()"]),
  },
  "kitz-jede-groesse": {
    "Ohne Muster": py(["for r in range(reihen()):", "    for s in range(spalten()):", "        fliege_zu(s, r)", "        if waerme() > 33:", "            markiere()", "fliege_zu(0, 0)", "lande()"]),
    "Feste Größe 7 mal 5": py(["for r in range(5):", "    for s in range(7):", "        fliege_zu(s, r)", "        if waerme() > 33:", "            markiere()", "fliege_zu(0, 0)", "lande()"]),
  },
  "kitz-solange": {
    "Feste Weite": py(["for s in range(10):", "    fliege_zu(s, 0)", "    if waerme() > 33:", "        markiere()", "fliege_zu(0, 0)", "lande()"]),
    "Fliegt, bis der Akku leer ist": py(["while akku() > 0:", "    fliege_zu(spalte() + 1, 0)", "    if waerme() > 33:", "        markiere()", "fliege_zu(0, 0)", "lande()"]),
    "Ein Schritt zu früh": py(["while akku() > spalte() + 3:", "    fliege_zu(spalte() + 1, 0)", "    if waerme() > 33:", "        markiere()", "fliege_zu(0, 0)", "lande()"]),
  },
  "kitz-waermste": {
    "Feste Zahl": py(["ausgeben(37)", "fliege_zu(0, 0)", "lande()"]),
    "Letzter Wert statt höchster": py(["beste = 0", "for r in range(3):", "    for s in range(8):", "        fliege_zu(s, r)", "        beste = waerme()", "ausgeben(beste)", "fliege_zu(0, 0)", "lande()"]),
  },
  "kitz-waermste-stelle": {
    "Feste Schwelle": py(["for r in range(3):", "    for s in range(8):", "        fliege_zu(s, r)", "        if waerme() > 33:", "            markiere()", "fliege_zu(0, 0)", "lande()"]),
    "Ort nicht gemerkt, Fahne am Ende": py(["beste = -100", "for r in range(3):", "    for s in range(8):", "        fliege_zu(s, r)", "        if waerme() > beste:", "            beste = waerme()", "markiere()", "fliege_zu(0, 0)", "lande()"]),
  },
  "kitz-umkehren": {
    "Feste Grenze 16": py(["z = 0", "while akku() > 16:", "    for s in range(spalten()):", "        fliege_zu(s, z)", "        if waerme() > 33:", "            markiere()", "    for s in range(spalten()):", "        fliege_zu(spalten() - 1 - s, z + 1)", "        if waerme() > 33:", "            markiere()", "    z += 2", "fliege_zu(0, 0)", "ausgeben(z)", "lande()"]),
    "Heimweg vergessen": py(["z = 0", "while akku() >= 2 * spalten():", "    for s in range(spalten()):", "        fliege_zu(s, z)", "        if waerme() > 33:", "            markiere()", "    for s in range(spalten()):", "        fliege_zu(spalten() - 1 - s, z + 1)", "        if waerme() > 33:", "            markiere()", "    z += 2", "fliege_zu(0, 0)", "ausgeben(z)", "lande()"]),
    "Breite 8 angenommen": py(["z = 0", "while akku() >= 17 + z:", "    for s in range(spalten()):", "        fliege_zu(s, z)", "        if waerme() > 33:", "            markiere()", "    for s in range(spalten()):", "        fliege_zu(spalten() - 1 - s, z + 1)", "        if waerme() > 33:", "            markiere()", "    z += 2", "fliege_zu(0, 0)", "ausgeben(z)", "lande()"]),
    "Immer 4 Reihen": py(["for r in range(4):", "    for s in range(8):", "        c = s", "        if r % 2 == 1:", "            c = 7 - s", "        fliege_zu(c, r)", "        if waerme() > 33:", "            markiere()", "fliege_zu(0, 0)", "ausgeben(4)", "lande()"]),
    "Alle Reihen": py(["z = 0", "while akku() > 0:", "    for s in range(spalten()):", "        fliege_zu(s, z)", "        if waerme() > 33:", "            markiere()", "    for s in range(spalten()):", "        fliege_zu(spalten() - 1 - s, z + 1)", "        if waerme() > 33:", "            markiere()", "    z += 2", "fliege_zu(0, 0)", "lande()"]),
  },
  "kitz-rechnet": {
    "Ohne Fall ungerade": py(["brauch = spalten() * reihen() - 1 + reihen() - 1", "if akku() >= brauch:", "    ausgeben(\"ja\")", "else:", "    ausgeben(\"nein\")", "ausgeben(brauch)", "lande()"]),
  },
  "kitz-bericht": {
    "Ohne Maximum": py(["for r in range(reihen()):", "    for s in range(spalten()):", "        c = s", "        if r % 2 == 1:", "            c = spalten() - 1 - s", "        fliege_zu(c, r)", "        if waerme() > 33:", "            markiere()", "fliege_zu(0, 0)", "lande()"]),
  },
  "kitz-aus-der-hoehe": {
    "Unten gemessen": py(["for s in range(1, spalten(), 3):", "    fliege_zu(s, 1)", "    if waerme() > 33:", "        ausgeben(s)", "fliege_zu(0, 0)", "lande()"]),
    "Jedes Feld aus der Höhe": py(["steige()", "for s in range(spalten()):", "    fliege_zu(s, 1)", "    if waerme() > 33:", "        ausgeben(s)", "fliege_zu(0, 0)", "sinke()", "lande()"]),
  },
  "kitz-genau-hinsehen": {
    "Feste Grenzen": py(["for r in range(3, 6):", "    for s in range(3, 6):", "        fliege_zu(s, r)", "        if waerme() > 33:", "            markiere()", "fliege_zu(0, 0)", "lande()"]),
    "Ganze Wiese": py(["for r in range(9):", "    for s in range(9):", "        fliege_zu(s, r)", "        if waerme() > 33:", "            markiere()", "fliege_zu(0, 0)", "lande()"]),
    "Nur die Mitte": py(["mitte_s = naechste_eingabe()", "mitte_r = naechste_eingabe()", "fliege_zu(mitte_s, mitte_r)", "if waerme() > 33:", "    markiere()", "fliege_zu(0, 0)", "lande()"]),
  },
  "kitz-pruefe": {
    "Ohne Funktion": py(["fliege_zu(2, 1)", "if waerme() > 33:", "    markiere()", "fliege_zu(7, 2)", "if waerme() > 33:", "    markiere()", "fliege_zu(5, 5)", "if waerme() > 33:", "    markiere()", "fliege_zu(1, 7)", "if waerme() > 33:", "    markiere()", "fliege_zu(6, 8)", "if waerme() > 33:", "    markiere()", "fliege_zu(0, 0)", "lande()"]),
    "Überall Fahne": py(["def pruefe(s, r):", "    fliege_zu(s, r)", "    markiere()", "pruefe(2, 1)", "pruefe(7, 2)", "pruefe(5, 5)", "pruefe(1, 7)", "pruefe(6, 8)", "fliege_zu(0, 0)", "lande()"]),
  },
  "kitz-grob-fein": {
    "Jedes Feld": py(["for c in range(21):", "    for i in range(3):", "        r = i", "        if c % 2 == 1:", "            r = 2 - i", "        fliege_zu(c, r)", "        if waerme() > 33:", "            markiere()", "fliege_zu(0, 0)", "lande()"]),
    "Von oben Feld für Feld sinken": py(["steige()", "for r in range(3):", "    for s in range(21):", "        fliege_zu(s, r)", "        sinke()", "        if waerme() > 33:", "            markiere()", "        steige()", "fliege_zu(0, 0)", "sinke()", "lande()"]),
    "Alle Quadrate genau ohne grob": py(["def suche_quadrat(mitte_s, mitte_r):", "    for dr in range(3):", "        for ds in range(3):", "            fliege_zu(mitte_s - 1 + ds, mitte_r - 1 + dr)", "            if waerme() > 33:", "                markiere()", "for ms in range(1, 21, 3):", "    suche_quadrat(ms, 1)", "fliege_zu(0, 0)", "lande()"]),
  },
  "kitz-grosse-wiese": {
    "Jedes Feld hin und her": py(["for c in range(12):", "    for i in range(9):", "        r = i", "        if c % 2 == 1:", "            r = 8 - i", "        fliege_zu(c, r)", "        if waerme() > 33:", "            markiere()", "fliege_zu(0, 0)", "lande()"]),
    "Von oben Feld für Feld sinken": py(["steige()", "for r in range(9):", "    for s in range(12):", "        fliege_zu(s, r)", "        sinke()", "        if waerme() > 33:", "            markiere()", "        steige()", "fliege_zu(0, 0)", "sinke()", "lande()"]),
    "Nur eine Quadratreihe": py(["def suche_quadrat(mitte_s, mitte_r):", "    for dr in range(3):", "        for ds in range(3):", "            fliege_zu(mitte_s - 1 + ds, mitte_r - 1 + dr)", "            if waerme() > 33:", "                markiere()", "steige()", "for ms in range(1, spalten(), 3):", "    fliege_zu(ms, 1)", "    if waerme() > 33:", "        sinke()", "        suche_quadrat(ms, 1)", "        steige()", "fliege_zu(0, 0)", "sinke()", "lande()"]),
  },
  "kitz-merkliste": {
    "Einzeln ausgegeben": py(["steige()", "for ms in range(1, spalten(), 3):", "    fliege_zu(ms, 1)", "    if waerme() > 33:", "        ausgeben(ms)", "fliege_zu(0, 0)", "sinke()", "lande()"]),
    "Liste in der Schleife neu angelegt": py(["steige()", "for ms in range(1, spalten(), 3):", "    treffer = []", "    fliege_zu(ms, 1)", "    if waerme() > 33:", "        treffer.append(ms)", "ausgeben(treffer)", "fliege_zu(0, 0)", "sinke()", "lande()"]),
  },
  "kitz-abfliegen": {
    "Nur drei Stellen": py(["def pruefe(s, r):", "    fliege_zu(s, r)", "    if waerme() > 33:", "        markiere()", "spaltenliste = naechste_eingabe()", "reihenliste = naechste_eingabe()", "for i in range(3):", "    pruefe(spaltenliste[i], reihenliste[i])", "fliege_zu(0, 0)", "lande()"]),
    "Spalte und Reihe vertauscht": py(["def pruefe(s, r):", "    fliege_zu(s, r)", "    if waerme() > 33:", "        markiere()", "spaltenliste = naechste_eingabe()", "reihenliste = naechste_eingabe()", "for i in range(laenge_von(spaltenliste)):", "    pruefe(reihenliste[i], spaltenliste[i])", "fliege_zu(0, 0)", "lande()"]),
  },
  "kitz-einsatz": {
    "Merkliste nur zum Schein": py(["def suche_quadrat(mitte_s, mitte_r):", "    for dr in range(3):", "        for ds in range(3):", "            fliege_zu(mitte_s - 1 + ds, mitte_r - 1 + dr)", "            if waerme() > 33:", "                markiere()", "a = 0", "b = 0", "c = 0", "d = 0", "liste = []", "steige()", "for mr in range(1, reihen(), 3):", "    for ms in range(1, spalten(), 3):", "        fliege_zu(ms, mr)", "        if waerme() > 33:", "            liste.append(0)", "            c = a", "            d = b", "            a = ms", "            b = mr", "sinke()", "suche_quadrat(a, b)", "if c > 0:", "    suche_quadrat(c, d)", "fliege_zu(0, 0)", "lande()"]),
    "Jedes Feld hin und her": py(["for c in range(15):", "    for i in range(9):", "        r = i", "        if c % 2 == 1:", "            r = 8 - i", "        fliege_zu(c, r)", "        if waerme() > 33:", "            markiere()", "fliege_zu(0, 0)", "lande()"]),
    "Bei jedem Treffer sofort sinken": py(["def suche_quadrat(mitte_s, mitte_r):", "    for dr in range(3):", "        for ds in range(3):", "            fliege_zu(mitte_s - 1 + ds, mitte_r - 1 + dr)", "            if waerme() > 33:", "                markiere()", "steige()", "for mr in range(1, reihen(), 3):", "    for ms in range(1, spalten(), 3):", "        fliege_zu(ms, mr)", "        if waerme() > 33:", "            sinke()", "            suche_quadrat(ms, mr)", "            steige()", "fliege_zu(0, 0)", "sinke()", "lande()"]),
  },
  "kitz-vergleich": {
    "Nur gerechnet, nicht verglichen": py(["def suche_quadrat(mitte_s, mitte_r):", "    for dr in range(3):", "        for ds in range(3):", "            fliege_zu(mitte_s - 1 + ds, mitte_r - 1 + dr)", "            if waerme() > 33:", "                markiere()", "spaltenliste = []", "reihenliste = []", "steige()", "for mr in range(1, reihen(), 3):", "    for ms in range(1, spalten(), 3):", "        fliege_zu(ms, mr)", "        if waerme() > 33:", "            spaltenliste.append(ms)", "            reihenliste.append(mr)", "sinke()", "for i in range(laenge_von(spaltenliste)):", "    suche_quadrat(spaltenliste[i], reihenliste[i])", "ausgeben(15 + 9 * laenge_von(spaltenliste))", "fliege_zu(0, 0)", "lande()"]),
    "Immer 24": py(["n = 0", "def suche_quadrat(mitte_s, mitte_r):", "    for dr in range(3):", "        for ds in range(3):", "            fliege_zu(mitte_s - 1 + ds, mitte_r - 1 + dr)", "            if waerme() > 33:", "                markiere()", "spaltenliste = []", "reihenliste = []", "steige()", "for mr in range(1, reihen(), 3):", "    for ms in range(1, spalten(), 3):", "        fliege_zu(ms, mr)", "        n += 1", "        if waerme() > 33:", "            spaltenliste.append(ms)", "            reihenliste.append(mr)", "sinke()", "for i in range(laenge_von(spaltenliste)):", "    suche_quadrat(spaltenliste[i], reihenliste[i])", "    n += 9", "ausgeben(24)", "fliege_zu(0, 0)", "lande()"]),
  },
  "kitz-am-rand": {
    "Ohne Randprüfung": py(["def suche_quadrat(mitte_s, mitte_r):", "    for dr in range(3):", "        for ds in range(3):", "            fliege_zu(mitte_s - 1 + ds, mitte_r - 1 + dr)", "            if waerme() > 33:", "                markiere()", "steige()", "for mr in range(1, reihen(), 3):", "    for ms in range(1, spalten(), 3):", "        fliege_zu(ms, mr)", "        if waerme() > 33:", "            sinke()", "            suche_quadrat(ms, mr)", "            steige()", "fliege_zu(0, 0)", "sinke()", "lande()"]),
    "Jedes Feld": py(["for c in range(16):", "    for i in range(11):", "        r = i", "        if c % 2 == 1:", "            r = 10 - i", "        fliege_zu(c, r)", "        if waerme() > 33:", "            markiere()", "fliege_zu(0, 0)", "lande()"]),
  },
};

/** Andere vernünftige Lösungen, die bestehen müssen. */
const AUCH_RICHTIG: Record<string, Record<string, string>> = {
  "kitz-fehlalarm": {
    "Schwelle 30": py(["for s in range(10):", "    fliege_zu(s, 0)", "    if waerme() > 30:", "        markiere()", "fliege_zu(0, 0)", "lande()"]),
    "Schwelle 34": py(["for s in range(10):", "    fliege_zu(s, 0)", "    if waerme() > 34:", "        markiere()", "fliege_zu(0, 0)", "lande()"]),
  },
  "kitz-zurueck": {
    "Spalte 7 - s": py(["for s in range(8):", "    fliege_zu(s, 0)", "    if waerme() > 33:", "        markiere()", "for s in range(8):", "    fliege_zu(7 - s, 1)", "    if waerme() > 33:", "        markiere()", "fliege_zu(0, 0)", "lande()"]),
  },
  "kitz-umkehren": {
    "Reihe für Reihe": py(["r = 0", "while r < reihen() and akku() >= 1 + spalten() - 1 + r + (spalten() - 1) * ((r + 1) % 2):", "    for s in range(spalten()):", "        c = s", "        if r % 2 == 1:", "            c = spalten() - 1 - s", "        fliege_zu(c, r)", "        if waerme() > 33:", "            markiere()", "    r += 1", "fliege_zu(0, 0)", "ausgeben(r)", "lande()"]),
  },
  "kitz-grosse-wiese": {
    "Ausgeschrieben mit Zählschleifen": py(["def suche_quadrat(mitte_s, mitte_r):", "    for dr in range(3):", "        for ds in range(3):", "            fliege_zu(mitte_s - 1 + ds, mitte_r - 1 + dr)", "            if waerme() > 33:", "                markiere()", "steige()", "for i in range(3):", "    mr = 1 + 3 * i", "    for j in range(4):", "        ms = 1 + 3 * j", "        if i % 2 == 1:", "            ms = 10 - 3 * j", "        fliege_zu(ms, mr)", "        if waerme() > 33:", "            sinke()", "            suche_quadrat(ms, mr)", "            fliege_zu(ms, mr)", "            steige()", "fliege_zu(0, 0)", "sinke()", "lande()"]),
  },
  "kitz-am-rand": {
    "Wie in Tipp 3 beschrieben": py(["def suche_quadrat(mitte_s, mitte_r):", "    for dr in range(3):", "        for ds in range(3):", "            s = mitte_s - 1 + ds", "            r = mitte_r - 1 + dr", "            if s < spalten() and r < reihen():", "                fliege_zu(s, r)", "                if waerme() > 33:", "                    markiere()", "steige()", "for mr in range(1, reihen() + 1, 3):", "    for ms in range(1, spalten() + 1, 3):", "        x = ms", "        y = mr", "        if x > spalten() - 1:", "            x = spalten() - 1", "        if y > reihen() - 1:", "            y = reihen() - 1", "        fliege_zu(x, y)", "        if waerme() > 33:", "            sinke()", "            suche_quadrat(ms, mr)", "            steige()", "fliege_zu(0, 0)", "sinke()", "lande()"]),
  },
  "kitz-zaehlen": {
    "Mit anzahl + 1": py(["anzahl = 0", "for r in range(reihen()):", "    for s in range(spalten()):", "        fliege_zu(s, r)", "        if waerme() > 33:", "            markiere()", "            anzahl = anzahl + 1", "ausgeben(anzahl)", "fliege_zu(0, 0)", "lande()"]),
  },
  "kitz-genau-hinsehen": {
    "Eine Schleife mit Rest": py(["ms = naechste_eingabe()", "mr = naechste_eingabe()", "r = mr - 1", "for i in range(9):", "    fliege_zu(ms - 1 + i % 3, r)", "    if waerme() > 33:", "        markiere()", "    if i % 3 == 2:", "        r = r + 1", "fliege_zu(0, 0)", "lande()"]),
  },
  "kitz-waermste-stelle": {
    "Ort von der Drohne erfragt": py(["beste = -100", "bs = 0", "br = 0", "for r in range(3):", "    for s in range(8):", "        fliege_zu(s, r)", "        if waerme() > beste:", "            beste = waerme()", "            bs = spalte()", "            br = reihe()", "fliege_zu(bs, br)", "markiere()", "fliege_zu(0, 0)", "lande()"]),
  },
};

test("kitz: drei Kapitel mit 8 bis 10 Leveln, Rollen, Tipps und Texte", () => {
  const ids = ["welt-kitz", "welt-kitz-akku", "welt-kitz-fein"];
  assert.deepEqual([...new Set(kitzTasks.map((t) => t.chapterId))], ids);
  assert.deepEqual(ids.map((id) => kapitel(id).length), [10, 9, 10]);
  for (const id of ids) assert.equal(kapitel(id).filter((t) => t.role !== "core").length, 2, id);
  assert.equal(new Set(kitzTasks.map((t) => t.id)).size, kitzTasks.length);
  const vorrat = new Set<string>();
  for (const t of kitzTasks) {
    assert.equal(t.universe, "kitz");
    assert.equal(t.tips!.length, 3);
    assert.ok([...vorrat].every((block) => t.available.includes(block)), t.id + ": Vorrat schrumpft");
    t.available.forEach((block) => vorrat.add(block));
    const texte = [t.title, t.subtitle, t.description, ...t.tips!, t.check!.prompt, t.check!.explanation, ...t.check!.options.map((o) => o.label)];
    for (const text of texte) assert.ok(!/—| – /.test(text), t.id + ": Gedankenstrich in „" + text + "“");
  }
});

test("kitz: Regeln für Temperaturen, Höhe und Akku", () => {
  const setup: KitzSetup = { spalten: 6, reihen: 4, akku: 30, kitze: [[2, 2, 36]], gegenstaende: [[4, 1, 25]], tiefkosten: 3, steigkosten: 4 };
  assert.equal(temperaturAn(setup, 2, 2), 36);
  assert.equal(temperaturAn(setup, 4, 1), 25);
  for (let s = 0; s < 6; s++)
    for (let r = 0; r < 4; r++)
      if (!(s === 2 && r === 2) && !(s === 4 && r === 1)) assert.ok(temperaturAn(setup, s, r) >= 8 && temperaturAn(setup, s, r) <= 14);
  assert.equal(hoehenwert(setup, 1, 1), 36);
  assert.equal(hoehenwert(setup, 5, 0), 25);
  const state = kitz.create(setup);
  kitz.run(state, "flyTo", [2, 1], setup);
  assert.equal(state.akku, 30 - 9);
  kitz.run(state, "climbUp", [], setup);
  assert.equal(state.akku, 17);
  kitz.run(state, "flyTo", [4, 2], setup);
  assert.equal(state.akku, 14);
  assert.equal(kitz.ask(state, "heat", [], setup), 25);
  assert.ok(!state.abgesucht.includes("4,2"), "von oben ist nichts abgesucht");
});

test("kitz: Fehlermeldungen beim Fliegen und am Ziel", () => {
  const t = task("kitz-erster-flug");
  assert.match(python(t, "fliege_zu(6, 0)").message, /liegt nicht auf der Wiese/);
  assert.match(python(t, "fliege_zu(1.5, 0)").message, /zwei ganze Zahlen/);
  assert.match(python(t, "lande()\nmarkiere()").message, /schon gelandet/);
  assert.match(python(t, "fliege_zu(1, 0)\nlande()").message, /Landeplatz H/);
  assert.match(python(t, "fliege_zu(5, 3)\nfliege_zu(0, 0)\nfliege_zu(5, 3)").message, /Akku reicht nicht/);
  assert.match(python(t, "lande()").message, /1 Kitz übersehen, zum Beispiel in Spalte 4, Reihe 2/);
  assert.match(python(t, "markiere()\nlande()").message, /In Spalte 0, Reihe 0 liegt kein Kitz/);
  assert.match(python(t, "fliege_zu(4, 2)\nmarkiere()").message, /noch in der Luft/);
  const oben = task("kitz-aus-der-hoehe");
  assert.match(python(oben, "steige()\nmarkiere()").message, /keine Fahne setzen/);
  assert.match(python(oben, "steige()\nlande()").message, /Rufe erst sinke\(\) auf/);
  const einmal = task("kitz-einsatz");
  assert.match(python(einmal, "steige()\nsinke()\nsteige()").message, /nur einmal sinken/);
  assert.match(python(task("kitz-waermebild"), "fliege_zu(3, 1)\nausgeben(1)\nfliege_zu(0, 0)\nlande()").message, /Deine Meldung stimmt nicht/);
});

test("kitz: Musterlösungen erfüllen 30 bewertete Runden", () => {
  for (const t of kitzTasks)
    for (let seed = 0; seed < 30; seed++) {
      const ergebnis = evaluateProgram(gradedRound(t, seed), t.solution);
      assert.equal(ergebnis.status, "success", t.id + "#" + seed + ": " + ergebnis.message);
    }
});

test("kitz: Musterlösungen in Python, JavaScript und Blöcken, sichtbare Welten", () => {
  for (const t of kitzTasks) {
    const programs = [
      t.solution,
      fromCode(toCode(t.solution, "python"), "python", t),
      fromCode(toCode(t.solution, "javascript"), "javascript", t),
      programFromWorkspace(JSON.parse(JSON.stringify(workspaceForProgram(t.solution)))),
    ];
    for (const program of programs) assert.equal(evaluateProgram(gradedRound(t, 3), program).status, "success", t.id);
    for (let seed = 0; seed < 20; seed++) {
      const runde = instantiateWorld(t, seed);
      const ergebnis = evaluateProgram(runde, t.solution);
      assert.equal(ergebnis.status, "success", t.id + "#" + seed + " sichtbar: " + ergebnis.message);
    }
  }
});

test("kitz: Startprogramm und leeres Programm bestehen nicht", () => {
  for (const t of kitzTasks) {
    if (t.starter.length) assert.equal(evaluateProgram(gradedRound(t, 1), t.starter).status, "error", t.id + ": Starter besteht");
    assert.equal(evaluateProgram(t, []).status, "error", t.id);
  }
});

test("kitz: je Level scheitert mindestens eine Umgehung", () => {
  for (const t of kitzTasks) {
    const faelle = Object.entries(UMGEHUNGEN[t.id] ?? {});
    assert.ok(faelle.length, t.id + ": keine Umgehung");
    for (const [name, code] of faelle) assert.ok(!besteht(t, code), t.id + ": „" + name + "“ besteht");
  }
});

test("kitz: andere vernünftige Lösungen bestehen", () => {
  for (const [id, faelle] of Object.entries(AUCH_RICHTIG))
    for (const [name, code] of Object.entries(faelle)) assert.ok(besteht(task(id), code), id + ": „" + name + "“ scheitert");
});

test("kitz: Zufallsrunden sind abwechslungsreich", () => {
  for (const t of kitzTasks.filter((item) => item.variableWorld)) {
    const welten = new Set<string>();
    for (let seed = 0; seed < 30; seed++) welten.add(JSON.stringify(instantiateWorld(t, seed).universeSetup));
    assert.ok(welten.size >= 6, t.id + ": nur " + welten.size);
  }
  assert.ok(countBlocks(task("kitz-bahn").solution) <= 8);
});

test("kitz: „markiere“ und „spalte“ heißen je nach Welt Verschiedenes", () => {
  assert.equal(normalizeSource("markiere()\nx = spalte()", "python", "kitz"), "place_flag()\nx = drone_column()");
  assert.equal(normalizeSource("markiere(1)\nx = spalte()", "python", "ki"), "mark_row(1)\nx = spalte()");
  assert.equal(normalizeSource("x = spalte()", "python", "pixel"), "x = column()");
  assert.equal(translateNames("place_flag()", "python", "de", "kitz"), "markiere()");
});
