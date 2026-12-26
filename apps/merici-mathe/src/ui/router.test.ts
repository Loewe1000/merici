// Tests: Adressen des Lernstands – gefilterte Schülerliste („?zeigen=lange“) und Unterreiter – npx tsx --test src/ui/router.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { classBackOf, classCrumbs } from "@schule/kern/src/ui/classBack";
import { href, parseHash, type StudentFrom } from "./router.ts";
import { uebersichtUmleitung, umleitungsZiel } from "@schule/kern/src/ui/verwaltung/adressen";
import { REITER } from "./verwaltungReiter.ts";
import { reiterErlaubt } from "@schule/kern/src/ui/verwaltung/fachReiter.ts";

test("Lernstand: gefilterte Schülerliste hin und zurück", () => {
  assert.equal(href.lernstandKids("k1", "lange"), "#/lehrkraft/klasse/k1/lernstand/kinder?zeigen=lange");
  assert.equal(href.lernstandKids("k1", "loben"), "#/lehrkraft/klasse/k1/lernstand/kinder?zeigen=loben");
  assert.equal(href.lernstandKids("k1"), "#/lehrkraft/klasse/k1/lernstand/kinder");
  assert.deepEqual(parseHash(href.lernstandKids("k1", "lange")), { name: "teacherClass", classId: "k1", tab: "lernstand", sub: "kinder", show: "lange" });
  assert.deepEqual(parseHash(href.lernstandKids("k1", "loben")), { name: "teacherClass", classId: "k1", tab: "lernstand", sub: "kinder", show: "loben" });
});

test("Lernstand: Kapitelwahl der Schülerliste steht in der Adresse (alle oder ein Kapitel), mit und ohne Filter", () => {
  assert.equal(href.lernstandKids("k1", "alle", "alle"), "#/lehrkraft/klasse/k1/lernstand/kinder?kapitel=alle");
  assert.equal(href.lernstandKids("k1", "lange", "alle"), "#/lehrkraft/klasse/k1/lernstand/kinder?zeigen=lange&kapitel=alle");
  assert.equal(href.lernstandKids("k1", "alle", null), "#/lehrkraft/klasse/k1/lernstand/kinder");
  assert.deepEqual(parseHash(href.lernstandKids("k1", "alle", "alle")), { name: "teacherClass", classId: "k1", tab: "lernstand", sub: "kinder", kapitel: "alle" });
  assert.deepEqual(parseHash(href.lernstandKids("k1", "loben", "alle")), { name: "teacherClass", classId: "k1", tab: "lernstand", sub: "kinder", show: "loben", kapitel: "alle" });
  // Seite einer Schüler:in aus der Liste: Zurück kehrt mit der Kapitelwahl in die Liste zurück
  const kidsFrom: StudentFrom = { kind: "kinder", chapter: "alle" };
  assert.equal(href.teacherStudent("k1", "s1", "kapitel", "alle", { from: kidsFrom }), "#/lehrkraft/klasse/k1/kind/s1?von=kinder%3Aalle");
  assert.deepEqual(parseHash(href.teacherStudent("k1", "s1", "kapitel", "alle", { from: kidsFrom })), { name: "teacherStudent", classId: "k1", studentId: "s1", tab: "kapitel", from: kidsFrom });
  assert.deepEqual(parseHash(href.lernstandKids("k1", "alle", "6-3")), { name: "teacherClass", classId: "k1", tab: "lernstand", sub: "kinder", kapitel: "6-3" });
});

test("Lernstand: ohne oder mit unbekanntem Filter die ganze Liste", () => {
  assert.deepEqual(parseHash("#/lehrkraft/klasse/k1/lernstand/kinder"), { name: "teacherClass", classId: "k1", tab: "lernstand", sub: "kinder" });
  assert.deepEqual(parseHash("#/lehrkraft/klasse/k1/lernstand/kinder?zeigen=quatsch"), { name: "teacherClass", classId: "k1", tab: "lernstand", sub: "kinder" });
});

test("Lernstand: der Reiter öffnet immer die Kapitel", () => {
  assert.equal(href.lernstand("k1"), "#/lehrkraft/klasse/k1/lernstand");
  assert.deepEqual(parseHash(href.lernstand("k1")), { name: "teacherClass", classId: "k1", tab: "lernstand" });
  assert.deepEqual(parseHash("#/lehrkraft/klasse/k1/lernstand/fehler"), { name: "teacherClass", classId: "k1", tab: "lernstand", sub: "fehler" });
});

test("Seite eines Kindes aus der gefilterten Liste: Filter bleibt in der Adresse", () => {
  assert.equal(href.teacherStudent("k1", "s1", "kapitel", "lange"), "#/lehrkraft/klasse/k1/kind/s1?zeigen=lange");
  assert.equal(href.teacherStudent("k1", "s1", "runden", "loben"), "#/lehrkraft/klasse/k1/kind/s1/runden?zeigen=loben");
  assert.equal(href.teacherStudent("k1", "s1"), "#/lehrkraft/klasse/k1/kind/s1");
  assert.deepEqual(parseHash(href.teacherStudent("k1", "s1", "kapitel", "lange")), { name: "teacherStudent", classId: "k1", studentId: "s1", tab: "kapitel", show: "lange" });
  assert.deepEqual(parseHash(href.teacherStudent("k1", "s1", "hausaufgaben", "loben")), { name: "teacherStudent", classId: "k1", studentId: "s1", tab: "hausaufgaben", show: "loben" });
  assert.deepEqual(parseHash("#/lehrkraft/klasse/k1/kind/s1?zeigen=quatsch"), { name: "teacherStudent", classId: "k1", studentId: "s1", tab: "kapitel" });
});

test("Häufige Fehler: Warnzahl der Klassenkarte öffnet die Liste nur für diese Übungen", () => {
  assert.equal(href.lernstandErrors("k1", ["a", "b"]), "#/lehrkraft/klasse/k1/lernstand/fehler?uebung=a,b");
  assert.equal(href.lernstandErrors("k1"), "#/lehrkraft/klasse/k1/lernstand/fehler");
  assert.deepEqual(parseHash(href.lernstandErrors("k1", ["a", "b"])), { name: "teacherClass", classId: "k1", tab: "lernstand", sub: "fehler", blocks: ["a", "b"] });
  assert.deepEqual(parseHash(href.lernstandErrors("k1")), { name: "teacherClass", classId: "k1", tab: "lernstand", sub: "fehler" });
});

test("Kapitelseite: Adresse mit Filter und Verlauf-Fenster hin und zurück", () => {
  assert.equal(href.lernstandChapter("k1", "kap2"), "#/lehrkraft/klasse/k1/lernstand/kapitel/kap2");
  assert.equal(href.lernstandChapter("k1", "kap2", "schwierig"), "#/lehrkraft/klasse/k1/lernstand/kapitel/kap2?zeigen=schwierig");
  assert.deepEqual(parseHash(href.lernstandChapter("k1", "kap2")), { name: "teacherClass", classId: "k1", tab: "lernstand", sub: "kapitel", chapter: { key: "kap2", filter: "alle" } });
  assert.deepEqual(parseHash(href.lernstandChapter("k1", "kap2", "ha", { studentId: "s1", blockId: "b-1" })), { name: "teacherClass", classId: "k1", tab: "lernstand", sub: "kapitel", chapter: { key: "kap2", filter: "ha", history: { studentId: "s1", blockId: "b-1" } } });
  // unbekannter Filter = alle; Verlauf nur mit Schüler:in und Übung
  assert.deepEqual(parseHash("#/lehrkraft/klasse/k1/lernstand/kapitel/kap2?zeigen=quatsch&uebung=b"), { name: "teacherClass", classId: "k1", tab: "lernstand", sub: "kapitel", chapter: { key: "kap2", filter: "alle" } });
});

test("Übungs-Ebene: Spaltenkopf der Kapitelseite hat eine eigene Adresse, Zurück von der Schüler:in führt dorthin", () => {
  assert.equal(href.lernstandBlock("k1", "5-2", "b-1"), "#/lehrkraft/klasse/k1/lernstand/kapitel/5-2/uebung/b-1");
  assert.deepEqual(parseHash(href.lernstandBlock("k1", "5-2", "b-1")), { name: "teacherClass", classId: "k1", tab: "lernstand", sub: "kapitel", chapter: { key: "5-2", filter: "alle", block: "b-1" } });
  const from: StudentFrom = { kind: "uebung", chapter: "5-2", block: "b-1" };
  assert.deepEqual(parseHash(href.teacherStudent("k1", "s1", "kapitel", "alle", { from })), { name: "teacherStudent", classId: "k1", studentId: "s1", tab: "kapitel", from });
  // ohne Übung keine Herkunft
  assert.deepEqual(parseHash("#/lehrkraft/klasse/k1/kind/s1?von=uebung%3A5-2"), { name: "teacherStudent", classId: "k1", studentId: "s1", tab: "kapitel" });
});

test("Alte Adressen Raster und Tabelle leiten zur Kapitelseite des Kapitels im Blick weiter", () => {
  assert.deepEqual(parseHash("#/lehrkraft/klasse/k1/lernstand/raster"), { name: "teacherClass", classId: "k1", tab: "lernstand", sub: "kapitel", toFocus: true });
  assert.deepEqual(parseHash("#/lehrkraft/klasse/k1/lernstand/tabelle"), { name: "teacherClass", classId: "k1", tab: "lernstand", sub: "kapitel", toFocus: true });
  assert.deepEqual(parseHash("#/lehrkraft/klasse/k1/lernstand/kapitel"), { name: "teacherClass", classId: "k1", tab: "lernstand", sub: "kapitel" });
});

test("Seite einer Schüler:in: Herkunft (?von=) und Verlauf-Fenster in der Adresse", () => {
  const fromChapter = { kind: "kapitel", chapter: "kap2" } as const;
  assert.equal(href.teacherStudent("k1", "s1", "kapitel", "alle", { from: fromChapter }), "#/lehrkraft/klasse/k1/kind/s1?von=kapitel%3Akap2");
  assert.deepEqual(parseHash(href.teacherStudent("k1", "s1", "kapitel", "alle", { from: fromChapter })), { name: "teacherStudent", classId: "k1", studentId: "s1", tab: "kapitel", from: fromChapter });
  assert.deepEqual(parseHash(href.teacherStudent("k1", "s1", "runden", "lange", { from: { kind: "aufgabe", id: "a1" }, history: "b1" })), { name: "teacherStudent", classId: "k1", studentId: "s1", tab: "runden", show: "lange", from: { kind: "aufgabe", id: "a1" }, history: "b1" });
  assert.deepEqual(parseHash(href.teacherStudent("k1", "s1", "kapitel", "alle", { from: { kind: "fehler" } })), { name: "teacherStudent", classId: "k1", studentId: "s1", tab: "kapitel", from: { kind: "fehler" } });
  // unbekannte Herkunft: Zurück führt zur Schülerliste
  assert.deepEqual(parseHash("#/lehrkraft/klasse/k1/kind/s1?von=quatsch"), { name: "teacherStudent", classId: "k1", studentId: "s1", tab: "kapitel" });
});

test("Gesprächsbogen: Herkunft der Seite der Schüler:in bleibt für Zurück erhalten", () => {
  assert.equal(href.talkSheet("k1", "s1"), "#/lehrkraft/klasse/k1/kind/s1/gespraech");
  assert.deepEqual(parseHash(href.talkSheet("k1", "s1", { show: "lange", from: { kind: "kapitel", chapter: "kap2" } })), { name: "teacherTalkSheet", classId: "k1", studentId: "s1", show: "lange", from: { kind: "kapitel", chapter: "kap2" } });
});

test("Herkunft „Häufige Fehler“ mit Filter und offenem Eintrag, Kapitelliste mit Fenster „Häufiger Fehler“", () => {
  const fromErrors: StudentFrom = { kind: "fehler", blocks: ["a", "b"], open: "g1" };
  assert.deepEqual(parseHash(href.teacherStudent("k1", "s1", "kapitel", "alle", { from: fromErrors })), { name: "teacherStudent", classId: "k1", studentId: "s1", tab: "kapitel", from: fromErrors });
  assert.deepEqual(parseHash(href.teacherStudent("k1", "s1", "kapitel", "alle", { from: { kind: "fehler", open: "g1" } })), { name: "teacherStudent", classId: "k1", studentId: "s1", tab: "kapitel", from: { kind: "fehler", open: "g1" } });
  // alte Herkunft ohne Zusatz bleibt gültig
  assert.deepEqual(parseHash("#/lehrkraft/klasse/k1/kind/s1?von=fehler"), { name: "teacherStudent", classId: "k1", studentId: "s1", tab: "kapitel", from: { kind: "fehler" } });
  assert.deepEqual(parseHash(href.teacherStudent("k1", "s1", "kapitel", "alle", { from: { kind: "liste", problem: "b1" } })), { name: "teacherStudent", classId: "k1", studentId: "s1", tab: "kapitel", from: { kind: "liste", problem: "b1" } });
  assert.equal(href.lernstandProblem("k1", "b1"), "#/lehrkraft/klasse/k1/lernstand?fehler=b1");
  assert.deepEqual(parseHash(href.lernstandProblem("k1", "b1")), { name: "teacherClass", classId: "k1", tab: "lernstand", sub: "kapitel", open: { problem: "b1" } });
});

test("Gesprächsbogen merkt das zuletzt offene Segment der Seite der Schüler:in", () => {
  assert.equal(href.talkSheet("k1", "s1", { tab: "hausaufgaben" }), "#/lehrkraft/klasse/k1/kind/s1/gespraech?bereich=hausaufgaben");
  assert.equal(href.talkSheet("k1", "s1", { tab: "kapitel" }), "#/lehrkraft/klasse/k1/kind/s1/gespraech");
  assert.deepEqual(parseHash(href.talkSheet("k1", "s1", { tab: "runden" })), { name: "teacherTalkSheet", classId: "k1", studentId: "s1", tab: "runden" });
});

test("Häufige Fehler: offener Eintrag in der Adresse", () => {
  assert.equal(href.lernstandErrors("k1", ["a", "b"], "g1"), "#/lehrkraft/klasse/k1/lernstand/fehler?uebung=a,b&offen=g1");
  assert.equal(href.lernstandErrors("k1", [], "g1"), "#/lehrkraft/klasse/k1/lernstand/fehler?offen=g1");
  assert.deepEqual(parseHash(href.lernstandErrors("k1", ["a", "b"], "g1")), { name: "teacherClass", classId: "k1", tab: "lernstand", sub: "fehler", blocks: ["a", "b"], open: { error: "g1" } });
  assert.deepEqual(parseHash(href.lernstandErrors("k1", [], "g1")), { name: "teacherClass", classId: "k1", tab: "lernstand", sub: "fehler", open: { error: "g1" } });
});

test("Fragen nur unter der Klasse: alte Adressen leiten weiter", () => {
  assert.equal(href.teacherQuestions("k1"), "#/lehrkraft/klasse/k1/fragen");
  assert.equal(href.teacherQuestions("k1", "s1"), "#/lehrkraft/klasse/k1/fragen/kind/s1");
  assert.deepEqual(parseHash(href.teacherQuestions("k1")), { name: "teacherClass", classId: "k1", tab: "fragen" });
  assert.deepEqual(parseHash("#/lehrkraft/fragen/k1"), { name: "redirect", to: "#/lehrkraft/klasse/k1/fragen" });
  // ohne Klasse: die Seite sucht die Klasse mit den meisten neuen Fragen aus (QuestionsRedirect)
  assert.deepEqual(parseHash("#/lehrkraft/fragen"), { name: "teacherQuestions" });
});

test("Klasse bleibt Klasse: Rückweg ?zurueck= nur in Seiten einer Klasse", () => {
  const back = href.teacherClass("k1", "aufgaben");
  assert.equal(href.teacherSheet("p1", back), "#/lehrkraft/uebungsseiten/p1?zurueck=lehrkraft/klasse/k1/aufgaben");
  assert.deepEqual(parseHash(href.teacherSheet("p1", back)), { name: "teacherSheet", sheetId: "p1", back });
  assert.deepEqual(parseHash(href.teacherWorksheet("w1", href.teacherSeriesOverview("k1", "w1"))), { name: "teacherWorksheet", worksheetId: "w1", back: "#/lehrkraft/klasse/k1/serie/w1" });
  assert.equal(href.teacherSheet("p1"), "#/lehrkraft/uebungsseiten/p1");
  // Übung ansehen aus der Kapitelseite: die Abfrage der Herkunft bleibt erhalten
  const chapter = href.lernstandChapter("k1", "kap2", "schwierig");
  assert.deepEqual(parseHash(href.block("b1", chapter)), { name: "block", blockId: "b1", back: chapter });
  assert.deepEqual(parseHash(href.teacherChallenge("c1", href.teacherClass("k1"))), { name: "teacherChallenge", challengeId: "c1", back: "#/lehrkraft/klasse/k1/uebersicht" });
  // keine offenen Umleitungen: fremde Ziele und Seiten ohne Klasse fallen weg
  assert.deepEqual(parseHash("#/block/b1?zurueck=lehrkraft/werkstatt"), { name: "block", blockId: "b1" });
  assert.deepEqual(parseHash("#/block/b1?zurueck=%2F%2Fexample.com"), { name: "block", blockId: "b1" });
  assert.deepEqual(parseHash("#/lehrkraft/uebungsseiten/p1?zurueck=lehrkraft/aufgaben"), { name: "teacherSheet", sheetId: "p1" });
});

test("Verteilen aus der Klasse: vorgewählte Klasse in jedem Reiter", () => {
  assert.equal(href.teacherWorksheets("k1"), "#/lehrkraft/blaetter?klasse=k1");
  assert.equal(href.teacherSheets("k1"), "#/lehrkraft/uebungsseiten?klasse=k1");
  assert.equal(href.teacherWorksheets(), "#/lehrkraft/blaetter");
  assert.deepEqual(parseHash(href.teacherWorksheets("k1")), { name: "teacherWorksheets", classId: "k1" });
  assert.deepEqual(parseHash(href.teacherSheets("k1")), { name: "teacherSheets", classId: "k1" });
  assert.deepEqual(parseHash("#/lehrkraft/blaetter"), { name: "teacherWorksheets" });
  // Editor aus der Liste in der Klasse: Rückweg in diese Liste
  assert.deepEqual(parseHash(href.teacherSheet("p1", href.teacherSheets("k1"))), { name: "teacherSheet", sheetId: "p1", back: "#/lehrkraft/uebungsseiten?klasse=k1" });
});

test("Tests: Liste mit vorgewählter Klasse", () => {
  assert.equal(href.teacherTests("k1"), "#/lehrkraft/tests?klasse=k1");
  assert.deepEqual(parseHash(href.teacherTests("k1")), { name: "teacherTests", classId: "k1" });
  assert.deepEqual(parseHash(href.teacherWorksheet("t1", href.teacherExam("k1", "e1"))), { name: "teacherWorksheet", worksheetId: "t1", back: "#/lehrkraft/klasse/k1/test/e1" });
});

test("Klasse bleibt Klasse: Schülerseite vom Plan bzw. von der Serie (?von=plan:/serie:)", () => {
  const plan: StudentFrom = { kind: "plan", id: "p1" };
  assert.equal(href.teacherStudent("k1", "s1", "kapitel", "alle", { from: plan }), "#/lehrkraft/klasse/k1/kind/s1?von=plan%3Ap1");
  assert.deepEqual(parseHash("#/lehrkraft/klasse/k1/kind/s1?von=plan%3Ap1"), { name: "teacherStudent", classId: "k1", studentId: "s1", tab: "kapitel", from: plan });
  assert.deepEqual(parseHash("#/lehrkraft/klasse/k1/kind/s1?von=serie%3Aw1"), { name: "teacherStudent", classId: "k1", studentId: "s1", tab: "kapitel", from: { kind: "serie", id: "w1" } });
});

test("Klasse bleibt Klasse: Challenges aus der Klasse mit Rückweg", () => {
  assert.equal(href.teacherChallenges(), "#/lehrkraft/challenges");
  assert.deepEqual(parseHash(href.teacherChallenges(href.teacherClass("k1"))), { name: "teacherChallenges", back: href.teacherClass("k1") });
  // fremde Rückwege fallen weg
  assert.deepEqual(parseHash("#/lehrkraft/challenges?zurueck=https://example.org"), { name: "teacherChallenges" });
});

test("Klasse bleibt Klasse: Rückweg, Brotkrume und Ziel nach dem Löschen", () => {
  const planPage = href.teacherPlanOverview("k1", "p1");
  const back = classBackOf(planPage)!;
  assert.equal(back.tab, "aufgaben");
  assert.equal(back.detail, true);
  // Plan gelöscht: seine Seite gibt es nicht mehr, also zur Liste des Reiters
  assert.equal(back.afterDelete, href.teacherClass("k1", "aufgaben"));
  assert.deepEqual(classCrumbs(back, [], "Wiederholung").map((crumb) => crumb.label), ["Klassen", "Klasse", back.tabLabel, "Wiederholung"]);
  assert.deepEqual(classCrumbs(back, []).map((crumb) => crumb.label).at(-1), "Trainingsplan");
  // aus der Liste selbst: kein weiteres Glied, nach dem Löschen zurück dorthin
  const list = classBackOf(href.teacherClass("k1", "aufgaben"))!;
  assert.equal(list.detail, false);
  assert.equal(list.afterDelete, href.teacherClass("k1", "aufgaben"));
  assert.equal(classCrumbs(list, []).length, 3);
  assert.equal(classBackOf("#/lehrkraft/klassen"), null);
});

test("Üben: Anzahl in der Adresse (alte Adressen mit 6 laufen weiter) und „bis ich sicher bin“", () => {
  assert.deepEqual(parseHash("#/ueben/a/2/5"), { name: "practice", blockId: "a", level: 2, count: 5 });
  assert.deepEqual(parseHash("#/ueben/a/2/6"), { name: "practice", blockId: "a", level: 2, count: 6 }, "früher angebotene Anzahl bleibt gültig");
  assert.equal(href.practice("a", 2, 5), "#/ueben/a/2/5");
  assert.equal(href.practiceUntilSure("a", 2), "#/ueben/a/2/sicher");
  assert.deepEqual(parseHash(href.practiceUntilSure("a", 2)), { name: "practice", blockId: "a", level: 2, untilSure: true });
  assert.deepEqual(parseHash("#/ueben/a/1/sicher"), { name: "practice", blockId: "a", level: 1, untilSure: true });
  // nur mit Stufe; sonst keine Übungsadresse
  assert.equal(parseHash("#/ueben/a/sicher").name, "notFound");
});

test("Handbuch: Übersicht, Kapitel und Abschnitt", () => {
  assert.equal(href.teacherHandbook(), "#/lehrkraft/handbuch");
  assert.deepEqual(parseHash(href.teacherHandbook()), { name: "teacherHandbook", chapter: null, anchor: null });
  assert.deepEqual(parseHash(href.teacherHandbook("loben")), { name: "teacherHandbook", chapter: "loben", anchor: null });
  assert.deepEqual(parseHash(href.teacherHandbook("kinder", "versuche")), { name: "teacherHandbook", chapter: "kinder", anchor: "versuche" });
});

test("Kindersicht einer Klasse: eigene Adresse, Zurück in die Klasse", () => {
  assert.equal(href.teacherClassPreview("k1"), "#/lehrkraft/klasse/k1/kindersicht");
  assert.deepEqual(parseHash(href.teacherClassPreview("k1")), { name: "teacherClassPreview", classId: "k1" });
  // kein Reiter „kindersicht“ an der Klassenseite vorbei
  assert.deepEqual(parseHash("#/lehrkraft/klasse/k1/kindersicht/extra"), { name: "notFound" });
});

test("Kindersicht: gA/eA bleibt in der Adresse", () => {
  assert.equal(href.teacherClassPreview("k1", undefined, "gA"), "#/lehrkraft/klasse/k1/kindersicht?niveau=gA");
  assert.equal(href.teacherClassPreview("k1", "fortschritt", "eA"), "#/lehrkraft/klasse/k1/kindersicht/fortschritt?niveau=eA");
  assert.deepEqual(parseHash(href.teacherClassPreview("k1", "fortschritt", "eA")), { name: "teacherClassPreview", classId: "k1", page: "fortschritt", niveau: "eA" });
});


test("Kindersicht: Plan und Serie als eigene Vorschauseite", () => {
  assert.equal(href.teacherClassPreviewItem("k1", "plan", "p 1"), "#/lehrkraft/klasse/k1/kindersicht/plan/p%201");
  assert.deepEqual(parseHash(href.teacherClassPreviewItem("k1", "plan", "p 1")), { name: "teacherClassPreview", classId: "k1", page: "plan", item: "p 1" });
  assert.deepEqual(parseHash(href.teacherClassPreviewItem("k1", "serie", "w1")), { name: "teacherClassPreview", classId: "k1", page: "serie", item: "w1" });
  // ohne Kennung oder mit mehr Teilen: keine Seite
  assert.deepEqual(parseHash("#/lehrkraft/klasse/k1/kindersicht/plan"), { name: "notFound" });
  assert.deepEqual(parseHash("#/lehrkraft/klasse/k1/kindersicht/serie/w1/x"), { name: "notFound" });
});

test("Kindersicht: gA/eA bleibt auch bei Plan und Serie", () => {
  assert.equal(href.teacherClassPreviewItem("k1", "serie", "w1", "gA"), "#/lehrkraft/klasse/k1/kindersicht/serie/w1?niveau=gA");
  assert.deepEqual(parseHash(href.teacherClassPreviewItem("k1", "serie", "w1", "gA")), { name: "teacherClassPreview", classId: "k1", page: "serie", item: "w1", niveau: "gA" });
});

test("Kindersicht: Hausaufgaben öffnen (einzeln mit Anzahl und Stufe, aus mehreren Teilen)", () => {
  assert.equal(href.teacherClassPreviewHomework("k1", "a1"), "#/lehrkraft/klasse/k1/kindersicht/hausaufgabe/a1");
  assert.equal(href.teacherClassPreviewHomework("k1", "a1", 5, 2), "#/lehrkraft/klasse/k1/kindersicht/hausaufgabe/a1/5/2");
  assert.deepEqual(parseHash(href.teacherClassPreviewHomework("k1", "a1")), { name: "teacherClassPreview", classId: "k1", page: "hausaufgabe", item: "a1" });
  assert.deepEqual(parseHash(href.teacherClassPreviewHomework("k1", "a1", 5)), { name: "teacherClassPreview", classId: "k1", page: "hausaufgabe", item: "a1", count: 5 });
  assert.deepEqual(parseHash(href.teacherClassPreviewHomework("k1", "a1", 5, 2)), { name: "teacherClassPreview", classId: "k1", page: "hausaufgabe", item: "a1", count: 5, level: 2 });
  assert.deepEqual(parseHash(href.teacherClassPreviewItem("k1", "gruppe", "g1")), { name: "teacherClassPreview", classId: "k1", page: "gruppe", item: "g1" });
  // ungültige Anzahl oder Stufe: keine Seite
  assert.deepEqual(parseHash("#/lehrkraft/klasse/k1/kindersicht/hausaufgabe/a1/x"), { name: "notFound" });
  assert.deepEqual(parseHash("#/lehrkraft/klasse/k1/kindersicht/hausaufgabe/a1/5/9"), { name: "notFound" });
});

test("Probearbeit: Liste, neu (mit und ohne Plan), Bearbeiten, Auswertung, Falsche Aufgaben üben", () => {
  assert.equal(href.probe(), "#/probe");
  assert.deepEqual(parseHash(href.probe()), { name: "probe" });
  assert.equal(href.probeNew(), "#/probe/neu");
  assert.deepEqual(parseHash(href.probeNew()), { name: "probeNew" });
  assert.equal(href.probeNew("p 1"), "#/probe/neu?plan=p%201");
  assert.deepEqual(parseHash(href.probeNew("p 1")), { name: "probeNew", plan: "p 1" });
  assert.equal(href.probeRun("t1"), "#/probe/t1");
  assert.deepEqual(parseHash(href.probeRun("t1")), { name: "probeRun", testId: "t1" });
  assert.equal(href.probeResult("t1"), "#/probe/t1/ergebnis");
  assert.deepEqual(parseHash(href.probeResult("t1")), { name: "probeResult", testId: "t1" });
  assert.equal(href.probePractice("t1"), "#/probe/t1/ueben");
  assert.deepEqual(parseHash(href.probePractice("t1")), { name: "probePractice", testId: "t1" });
  assert.equal(href.probePractice("t1", "s 2"), "#/probe/t1/ueben/s%202");
  assert.deepEqual(parseHash(href.probePractice("t1", "s 2")), { name: "probePractice", testId: "t1", section: "s 2" });
  // zu viele Teile: keine Seite
  assert.deepEqual(parseHash("#/probe/t1/ergebnis/x"), { name: "notFound" });
  assert.deepEqual(parseHash("#/probe/t1/etwas"), { name: "notFound" });
});

// Verwaltung an der Wurzel (Paket 17): alte Adressen leiten dorthin um, aber nur mit Konto-Sitzung und KONTO_VERWALTUNG (laut Konfiguration)
test("Verwaltung: Umleitung alter Adressen nur, wenn sie zentral läuft; ohne Konfiguration bleiben die Fach-Adressen", () => {
  assert.equal(umleitungsZiel("#/lehrkraft/alle-faecher"), "/verwaltung/#/uebersicht");
  assert.equal(umleitungsZiel("#/lehrkraft/alle-faecher/klasse/uuid%3Ax"), "/verwaltung/#/uebersicht/klasse/uuid%3Ax", "Pfad-Teile 1:1");
  assert.equal(umleitungsZiel("#/lehrkraft/alle-faecher/kind-fach/mathe/u1?x=1"), "/verwaltung/#/uebersicht/kind-fach/mathe/u1");
  assert.equal(umleitungsZiel("#/lehrkraft/verwaltung/konto"), null, "Konten erst, wenn der Status eine Konto-Sitzung meldet");
  assert.equal(umleitungsZiel("#/lehrkraft/verwaltung/konto", { konten: true }), "/verwaltung/#/konten");
  assert.equal(umleitungsZiel("#/lehrkraft/verwaltung/rollen", { konten: true }), null);
  for (const h of ["#/", "#/lehrkraft/verwaltung", "#/lehrkraft/verwaltung/rollen", "#/lehrkraft/verwaltung/konto/x", "#/konto", "#/lehrkraft/klasse/k1"]) assert.equal(umleitungsZiel(h), null, h);
  const mit = { kontoSitzung: true, plattformAdmin: false };
  const ohne = { kontoSitzung: false, plattformAdmin: false };
  const alt = "#/lehrkraft/alle-faecher";
  for (const status of [undefined, null, ohne, mit]) assert.deepEqual(uebersichtUmleitung(alt, { zentral: false, status }), { art: "bleiben" }, "Schalter aus: nie, auch ohne zu warten");
  for (const h of [alt, `${alt}/schule`]) assert.deepEqual(uebersichtUmleitung(h, { zentral: true, status: ohne }), { art: "bleiben" }, "Schalter an, Person ohne Konto-Sitzung: keine Umleitung");
  assert.deepEqual(uebersichtUmleitung(alt, { zentral: true, status: undefined }), { art: "warten" });
  assert.deepEqual(uebersichtUmleitung(alt, { zentral: true, status: null }), { art: "bleiben" }, "Status nicht lesbar: im Fach bleiben");
  assert.deepEqual(uebersichtUmleitung(`${alt}/schule`, { zentral: true, status: mit }), { art: "umleiten", ziel: "/verwaltung/#/uebersicht/schule" });
  for (const h of ["#/lehrkraft/verwaltung/konto", "#/lehrkraft/verwaltung/rollen"]) assert.deepEqual(uebersichtUmleitung(h, { zentral: true, status: mit }), { art: "bleiben" }, h);
  // der Link „Alle Fächer“ führt immer zur Seite im Fach (sie leitet selbst um), und die alten Adressen gelten weiter
  assert.equal(href.alleFaecher(), "#/lehrkraft/alle-faecher");
  assert.deepEqual(parseHash("#/lehrkraft/verwaltung/konto"), { name: "teacherAdmin", tab: "konto" });
});

test("Verwaltung im Einzel-Container: Reiterliste unverändert (Admin sieht alles), mit der Verwaltung an der Wurzel ohne „Konten“, „Ferien“ und „Version“", () => {
  const lage = { admin: true, pruefen: true, mcp: true, einladungen: true, kontenSichtbar: true, verwaltungZentral: false, kontoSitzung: true };
  const liste = (l: typeof lage) => REITER.bereiche.flatMap((b) => b.tabs).filter(reiterErlaubt(REITER, l));
  assert.deepEqual(liste(lage), ["schule", "meldungen", "vorschlaege", "feedback", "pruefung", "fehler", "benutzer", "rollen", "mcp", "ki", "anmeldung", "konto", "notfall", "einladungen", "benachrichtigungen", "ferien", "version"]);
  assert.deepEqual(liste({ ...lage, verwaltungZentral: true }), ["schule", "meldungen", "vorschlaege", "feedback", "pruefung", "fehler", "benutzer", "rollen", "mcp", "ki", "anmeldung", "notfall", "einladungen", "benachrichtigungen"]);
  assert.deepEqual(liste({ ...lage, admin: false, einladungen: false, kontenSichtbar: false }), ["pruefung", "mcp"], "Lehrkraft mit Prüfrecht und MCP");
  assert.deepEqual(liste({ ...lage, kontenSichtbar: false }).includes("konto"), false, "Konten nur mit Status");
  // Notfallzugang: angemeldet nur im Fach, kommt nicht in die Verwaltung an der Wurzel
  const notfall = liste({ ...lage, verwaltungZentral: true, kontoSitzung: false });
  assert.deepEqual(["konto", "version", "ferien"].map((t) => (notfall as string[]).includes(t)), [true, true, false], "ohne Konto-Sitzung bleiben „Konten“ und „Version“, Ferien gelten für alle Fächer");
  assert.deepEqual(REITER.bereiche.map((b) => b.title), ["Überblick", "Postfach", "Aufgabenqualität", "Zugänge", "Schulkalender", "Betrieb"]);
  for (const [id, a] of Object.entries(REITER.angaben)) assert.ok(a.label && a.text && a.icon, id);
});

test("„Stärken und Fehler“: Reiter und Fenster haben eigene Adressen", () => {
  assert.equal(href.myRounds(), "#/fortschritt/runden");
  assert.deepEqual(parseHash(href.todayRound()), { name: "todayRound" });
  assert.deepEqual(parseHash(href.examPrep()), { name: "myProgress", view: "arbeit" });
  assert.deepEqual(parseHash(href.examPrep(true)), { name: "myProgress", view: "arbeit", choose: true });
  assert.deepEqual(parseHash(href.myProgress()), { name: "myProgress" });
  assert.deepEqual(parseHash(href.myRounds()), { name: "myProgress", view: "runden" });
  assert.deepEqual(parseHash(href.myRounds({ run: "12" })), { name: "myProgress", view: "runden", dialog: { run: "12" } });
  const fehler = { blockId: "runden-stelle", code: "nur die & ziffer" };
  assert.deepEqual(parseHash(href.myRounds(fehler)), { name: "myProgress", view: "runden", dialog: fehler });
});

test("Kurse: Liste, Kurs, Level, Lehrkraftseite und Lernstand hin und zurück", () => {
  assert.deepEqual(parseHash(href.kurs()), { name: "kurs" });
  assert.deepEqual(parseHash(href.kurseWelt("term-transporter")), { name: "kurs", kurs: "term-transporter" });
  assert.equal(href.kursLevel("term-3"), "#/kurs/term-transporter/term-3");
  assert.equal(href.kursLevel("gibt-es-nicht"), "#/kurs");
  assert.deepEqual(parseHash(href.kursLevel("term-3")), { name: "kurs", kurs: "term-transporter", level: "term-3" });
  assert.deepEqual(parseHash(href.teacherCourses()), { name: "teacherCourses", classId: null });
  assert.deepEqual(parseHash(href.teacherCourses("k1")), { name: "teacherCourses", classId: "k1" });
  assert.deepEqual(parseHash(href.lernstand("k1", "kurse", "term-transporter")), { name: "teacherClass", classId: "k1", tab: "lernstand", sub: "kurse", world: "term-transporter" });
});

test("Alte Links auf Spiele führen auf den Kurs, gestrichene Spiele bleiben eine unbekannte Übung", () => {
  assert.deepEqual(parseHash("#/block/spiel-rat-nim"), { name: "kurs", kurs: "nim" });
  assert.deepEqual(parseHash("#/ueben/spiel-rat-schiffe/1/5"), { name: "kurs", kurs: "schiffe-versenken" });
  assert.deepEqual(parseHash("#/block/spiel-uboot-jagd"), { name: "kurs", kurs: "uboot-jagd" });
  assert.equal(parseHash("#/block/spiel-bruch-memory").name, "block");
});
