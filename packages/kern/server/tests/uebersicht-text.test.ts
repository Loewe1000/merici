// Texte, Adressen und Sortierung der fachübergreifenden Ansichten (Paket 11, src/ui/uebersicht): reine Funktionen, ohne Browser und ohne React.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ALLE_FAECHER_PFAD, teilAusPfad, uebersichtHref, zeilenHref, zielAusTeil } from "../../src/ui/uebersicht/adressen.ts";
import { FUSSZEILE, datumKurz, fehlerText, fussnoten, hausaufgabenText, sortiere, statusHinweis, teilstatus, zustandKurz, zustandText } from "../../src/ui/uebersicht/text.ts";

const HIER = path.dirname(fileURLToPath(import.meta.url));

test("fester Satz unter jeder Ansicht und eine Fußnote: zusammen höchstens zwei feste Fußzeilen", () => {
  assert.equal(FUSSZEILE, "Die Zahlen zeigen die Nutzung der Plattform, keine Note und keine Leistung im Unterricht.");
  const a = fussnoten({ stand: Date.UTC(2026, 11, 14, 8, 30), bekannteKinder: 27, verknuepfungsgrad: 0.95, vorlaeufig: false });
  assert.equal(a.length, 1);
  assert.match(a[0]!, /Bekannte Kinder \(27\)/);
  const b = fussnoten({ stand: Date.now(), bekannteKinder: 20, verknuepfungsgrad: 0.5, vorlaeufig: true });
  assert.equal(b.length, 1, "auch bei „vorläufig“ bleibt es bei einer Fußnote, damit mit dem festen Satz nur zwei Zeilen stehen");
  assert.match(b[0]!, /Bekannte Kinder \(20\).*50 %.*vorläufig/);
});

test("Zustände: ruhig nennt die Schultage, nie ein Urteil; nichts zugewiesen und nie angemeldet sind eigene Worte", () => {
  assert.equal(zustandText("ruhig", 12), "ruhig seit 12 Schultagen");
  assert.equal(zustandText("ruhig", 1), "ruhig seit 1 Schultag");
  assert.equal(zustandText("nichts-zugewiesen", null), "nichts zugewiesen");
  assert.equal(zustandText("nie-angemeldet", null), "noch nie angemeldet");
  assert.equal(zustandText("nicht-im-einsatz", null), "nicht im Einsatz");
  assert.equal(zustandKurz("aktiv", null), "aktiv");
});

test("Teilstatus: nur Fächer mit Problem werden genannt, „keine Daten“ ist keines", () => {
  const t = teilstatus([{ fach: "mathe", status: "ok" }, { fach: "physik", status: "nicht-erreichbar" }, { fach: "musik", status: "keine-daten" }, { fach: "informatik", status: "wird-gerechnet" }]);
  assert.deepEqual(t, ["Physik: gerade nicht erreichbar, die Zahlen fehlen", "Informatik: wird noch gerechnet"]);
  assert.equal(statusHinweis("mathe", "ok"), null);
});

test("Sortierung nur nach Name, zuletzt aktiv oder Hinweisen; ohne Eingabeänderung", () => {
  const z = [
    { name: "Cleo", letzteAktivitaet: "2026-12-10", hinweise: 0 },
    { name: "Anna", letzteAktivitaet: null, hinweise: 2 },
    { name: "Ben", letzteAktivitaet: "2026-12-01", hinweise: 2 },
  ];
  assert.deepEqual(sortiere(z, "name").map((x) => x.name), ["Anna", "Ben", "Cleo"]);
  assert.deepEqual(sortiere(z, "hinweise").map((x) => x.name), ["Anna", "Ben", "Cleo"]);
  assert.deepEqual(sortiere(z, "zuletzt").map((x) => x.name), ["Anna", "Ben", "Cleo"], "am längsten ohne Aktivität zuerst");
  assert.equal(z[0]!.name, "Cleo");
});

test("Datum, Hausaufgaben, Fehlertexte", () => {
  assert.equal(datumKurz("2026-12-04"), "4.12.");
  assert.equal(datumKurz("2026-12-04", true), "4.12.2026");
  assert.equal(datumKurz(null), "");
  assert.equal(hausaufgabenText({ faellig: 4, puenktlich: 3 }), "3 von 4 pünktlich");
  assert.equal(hausaufgabenText({ faellig: 0, puenktlich: 0 }), "keine fällig");
  assert.equal(fehlerText("nicht-gefunden"), "Dazu gibt es nichts zu sehen.");
});

test("Adressen: Klassenschlüssel mit Doppelpunkt, Kinder ohne Verknüpfung, Rückweg aus der Route", () => {
  assert.equal(uebersichtHref.klasse("uuid:ab/c"), `#/lehrkraft/${ALLE_FAECHER_PFAD}/klasse/uuid%3Aab%2Fc`);
  assert.deepEqual(zielAusTeil([]), { art: "start" });
  assert.deepEqual(zielAusTeil(["klasse", "uuid:ab/c"]), { art: "klasse", gruppenKey: "uuid:ab/c" });
  assert.deepEqual(zielAusTeil(["kind", "p1"]), { art: "kind", personId: "p1" });
  assert.deepEqual(zielAusTeil(["kind-fach", "mathe", "u1"]), { art: "kind-fach", fach: "mathe", userId: "u1" });
  assert.deepEqual(zielAusTeil(["kind-fach", "mathe"]), { art: "start" }, "Unvollständiges führt zur Auswahl");
  assert.deepEqual(zielAusTeil(["klasse", "a", "b"]), { art: "start" });
  assert.deepEqual(teilAusPfad(["lehrkraft", ALLE_FAECHER_PFAD, "klasse", "x"]), ["klasse", "x"]);
  assert.equal(teilAusPfad(["lehrkraft", "klasse", "x"]), null);
  assert.equal(zeilenHref("mathe:u-1"), uebersichtHref.kindEinesFachs("mathe", "u-1"));
  assert.equal(zeilenHref("936872fb-add9-4a24-b719-8026bcdd604c"), uebersichtHref.kind("936872fb-add9-4a24-b719-8026bcdd604c"));
});

test("Quelltexte der Ansichten: keine Gedankenstriche, keine Rang-Wörter, kein natives select", () => {
  const dateien = [
    ...fs.readdirSync(path.join(HIER, "../../src/ui/uebersicht")).map((f) => path.join(HIER, "../../src/ui/uebersicht", f)),
    path.join(HIER, "../../src/uebersicht-api.ts"),
    path.join(HIER, "../kennzahlen/koordinator.ts"),
    path.join(HIER, "../kennzahlen/uebersicht-routen.ts"),
    path.join(HIER, "../kennzahlen/zusammenfuehren.ts"),
  ];
  assert.ok(dateien.length >= 12);
  for (const d of dateien) {
    const q = fs.readFileSync(d, "utf8");
    assert.doesNotMatch(q, /—| – /, `${path.basename(d)}: Gedankenstrich`);
    assert.doesNotMatch(q, /<select[\s>]/, `${path.basename(d)}: natives select`);
  }
  for (const d of dateien.filter((f) => /ui[\\/]uebersicht/.test(f) && /\.(tsx|ts)$/.test(f))) {
    const q = fs.readFileSync(d, "utf8").replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");
    assert.doesNotMatch(q, /\b(Rang|Ranking|Platz\s?\d|Bestenliste)\b/i, `${path.basename(d)}: Rang`);
  }
});
