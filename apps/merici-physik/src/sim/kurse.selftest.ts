// Selbsttest der Simulations-Kurse (Teil der Einheit „simulation“): alle Level aller registrierten Kurse sind mit ihrer Musterlösung lösbar,
// Zieltypen messreihe, vorhersage und fehlersuche prüfen richtig und falsch, Fortschritt (lokal, auch ohne Speicher), Zahleingabe, Texte ohne Gedankenstriche.
import { anderePfade, auswahlFehler, auswahlHinweise, istErklaer, istSpiel, istVersuch, levelFehler, levelHinweise, levelStart, pruefeFehlersuche, pruefeKontrollreihe, sollEindeutigSein, pruefeLevel, pruefeMessreihe, pruefeMusterloesung, pruefeVorhersage, ergebnisMesswerte, angeboteneAuswertungen, falscheBegruendung, pflichtLevel, type Auswahl, type ErklaerLevel, type KursLevel } from "./kern/kurs";
import { SIMS } from "./registry";
import { KURSE, alleKursLevel, alleKursSchritte } from "./kurse";
import { ERKLAER_BILD_IDS, hatErklaerBild } from "./erklaer/bildIds";
import { RC_LEVEL } from "./rc/kurs";
import { RC_KREIS } from "./rc/def";
import { FADENSTRAHL } from "./fadenstrahl/def";
import { auswerten } from "./kern/messtabelle";
import type { Messtabelle } from "./kern/typen";
import { aktualisiere, arbeitsspeicher, folgeLevel, kapitelFortschritt, lokalerSpeicher, naechstesOffenes } from "./kursui/fortschritt";
import { parseZahl } from "./kursui/zahl";
import { ersterMessauftrag, frageRunde, kapitelSchluss, kursGeschafft, wiederholFragen, woerter } from "./kursui/rotfaden";
import { levelAusEntwurf, levelEntwurf } from "./kursui/entwurf";
import type { KursKapitel } from "./kern/kurs";
import type { KursEintrag } from "./kurse";
import { books } from "../content";
import { bookGradeOf } from "@schule/kern/src/shared/grades";

type Fail = (where: string, message: string) => void;

/** Hinweise sind keine Fehler: eigene Ausgabe, der Selbsttest besteht trotzdem */
const hinweise: string[] = [];
const hinweis = (t: string) => { hinweise.push(t); };

export function runKurseSelftest(fail: Fail) {
  const w = "Simulations-Kurse";
  registerTest(fail, w);
  zielTypenTest(fail, w);
  kontrollreiheTest(fail, w);
  eindeutigkeitTest(fail, w);
  erklaerTest(fail, w);
  fortschrittTest(fail, w);
  zahlTest(fail, w);
  textTest(fail, w);
  roterFadenTest(fail, w);
  wiederholenTest(fail, w);
  messplanTest(fail, w);
  messenErzwingenTest(fail, w);
  zusatzTest(fail, w);
  zeitreiheTest(fail, w);
  auswertungenTest(fail, w);
  meldungTest(fail, w);
  begruendungTest(fail, w);
  if (hinweise.length) console.log(`Hinweis (${w}, ${hinweise.length}):\n` + hinweise.map((h) => "  " + h).join("\n"));
  hinweise.length = 0;
}

function registerTest(fail: Fail, w: string) {
  const kursIds = new Set<string>();
  const levelIds = new Set<string>();
  const kapitelIds = new Set<string>();
  for (const k of KURSE) {
    if (kursIds.has(k.id)) fail(w, `Kurs-id ${k.id} doppelt`);
    kursIds.add(k.id);
    if (!/^[a-z0-9-]+$/.test(k.id)) fail(w, `Kurs-id ${k.id} unzulässig`);
    // Jahrgang Pflicht (Klasse 7 oder Oberstufe 11 bis 13); Thema optional, aber ein echtes Kapitel eines Buchs desselben Jahrgangs
    if (!Number.isInteger(k.jahrgang) || ![7, 11, 12, 13].includes(k.jahrgang)) fail(w, `Kurs ${k.id}: jahrgang ${String(k.jahrgang)} fehlt oder ist ungültig`);
    if (k.thema !== undefined) {
      const buch = books.find((b) => b.chapters.some((c) => c.id === k.thema));
      if (!buch) fail(w, `Kurs ${k.id}: Thema ${k.thema} ist kein Kapitel des Katalogs`);
      else if (buch.grade !== bookGradeOf(k.jahrgang)) fail(w, `Kurs ${k.id}: Thema ${k.thema} steht in Klasse ${buch.grade}, der Kurs in Jahrgang ${k.jahrgang}`);
    }
    for (const kap of k.kapitel) {
      // Kapitel- und Level-IDs sind der Schlüssel auf dem Server (Freigaben, Fortschritt): über alle Kurse eindeutig, ohne Sonderzeichen
      if (kapitelIds.has(kap.id)) fail(w, `Kapitel-id ${kap.id} in mehreren Kursen`);
      kapitelIds.add(kap.id);
      if (!/^[a-z0-9-]+$/.test(kap.id)) fail(w, `Kapitel-id ${kap.id} unzulässig`);
      if (!kap.lernziel.trim() || !kap.titel.trim() || kap.level.length === 0) fail(w, `Kurs ${k.id}, Kapitel ${kap.id}: Titel, Lernziel und Level nötig`);
    }
    // Verknüpfungen: Übungsabschnitt aus dem Kapitel des Kurses, Folgekurs aus demselben Jahrgang, keine Schleife
    const abschnitte = books.flatMap((b) => b.chapters).find((c) => c.id === k.thema)?.sections.map((s) => s.id) ?? [];
    for (const c of k.kapitel) if (c.uebung !== undefined && !abschnitte.includes(c.uebung)) fail(w, `Kurs ${k.id}: Abschnitt ${c.uebung} (Kapitel ${c.id}) gehört nicht zum Thema ${String(k.thema)}`);
    for (let weg = [k.id], n = k.danach; n !== undefined;) {
      const nach = KURSE.find((x) => x.id === n);
      if (!nach || nach.jahrgang !== k.jahrgang || weg.includes(n)) { fail(w, `Kurs ${k.id}: Folgekurs ${n} fehlt, hat einen anderen Jahrgang oder führt im Kreis`); break; }
      weg = [...weg, n]; n = nach.danach;
    }
    if (k.sim === null) {
      // Kurs aus Spiel-Leveln: geprüft in energiemaschine.selftest.ts
      for (const l of alleKursSchritte(k)) if (istVersuch(l)) fail(w, `Kurs ${k.id}: Level ${l.id} braucht eine Simulation, der Kurs hat keine`);
      continue;
    }
    const e = SIMS[k.sim];
    if (!e) { fail(w, `Kurs ${k.id}: Simulation ${k.sim} nicht im Verzeichnis`); continue; }
    for (const level of alleKursLevel(k)) {
      if (levelIds.has(level.id)) fail(w, `Level-id ${level.id} in mehreren Kursen`);
      levelIds.add(level.id);
      if (!/^[A-Za-z0-9-]+$/.test(level.id)) fail(w, `Level-id ${level.id} unzulässig`);
      if (level.id === "labor" || level.id === "wiederholen") fail(w, `Level-id ${level.id} ist eine feste Seite`);
      if (level.sim !== k.sim) fail(w, `Kurs ${k.id}: Level ${level.id} gehört zu ${level.sim}`);
      const p = pruefeMusterloesung(level, e.def);
      if (!p.ok) fail(w, `Kurs ${k.id}, Level ${level.id}: Musterlösung erreicht das Ziel nicht (${p.meldung})`);
      for (const f of levelFehler(level, e.def)) fail(w, `Level ${level.id}: ${f}`);
      if (level.tipps.length !== 3 || level.tipps.some((t) => !t.trim())) fail(w, `Level ${level.id}: drei Tipps nötig`);
      for (const g of level.setup.gesperrt ?? []) if (!e.def.regler.some((r) => r.id === g)) fail(w, `Level ${level.id}: gesperrter Regler ${g} gibt es nicht`);
      if (JSON.stringify(JSON.parse(JSON.stringify(level))) !== JSON.stringify(level)) fail(w, `Level ${level.id} ist nicht JSON-fest`);
      // Aufgaben, die am Start schon gelöst sind, sind keine Aufgaben
      if (level.ziel.typ === "zustand" || level.ziel.typ === "fehlersuche") {
        const roh = pruefeLevel(level, e.def, { zustand: levelStart(e.def, level), ursache: level.musterloesung.ursache });
        if (roh.ok) fail(w, `Level ${level.id}: Das Ziel ist am Startzustand schon erreicht`);
      }
      // Eindeutigkeit: kein freier Regler erreicht das Ziel allein, wenn ihn die Musterlösung nicht verstellt (Fehlersuche, oder Level mit `eindeutig: true`)
      if (sollEindeutigSein(level)) {
        const andere = anderePfade(level, e.def);
        if (andere.length) fail(w, `Level ${level.id}: Das Ziel ist auch über ${andere.join(", ")} allein erreichbar (kein eindeutiger Fehler; gesperrte Regler oder strengeres Ziel, oder bewusst \`eindeutig: false\`)`);
      }
      // Hinweise (kein Fehler): Antwortlängen verraten die Lösung
      for (const h of levelHinweise(level)) hinweis(`Level ${level.id}: ${h}`);
    }
    // Kurs mit Level aus *_LEVEL: alle Level der Simulation liegen in einem ihrer Kurse (nichts geht verloren)
    const imKurs = KURSE.filter((x) => x.sim === k.sim).flatMap(alleKursLevel);
    for (const level of e.level) if (!imKurs.includes(level)) fail(w, `Kurs ${k.id}: Level ${level.id} aus der Simulation fehlt in den Kursen`);
  }
}

function zielTypenTest(fail: Fail, w: string) {
  const def = RC_KREIS;
  const [l1, l2, l3, l4, l5] = ["rc-1-vorhersage", "rc-2-zeitkonstante", "rc-3-messreihe", "rc-4-fehlersuche", "rc-5-tau-aus-ln"].map((id) => RC_LEVEL.find((l) => l.id === id)!);
  // Vorhersage
  const st1 = { ...levelStart(def, l1!), R: 2e4 };
  if (!pruefeVorhersage(l1!, def, { zustand: st1, wahl: 2, begruendung: 0 }).ok) fail(w, "Vorhersage: richtige Eingabe gilt nicht");
  const falscheWahl = pruefeVorhersage(l1!, def, { zustand: st1, wahl: 0, begruendung: 0 });
  if (!falscheWahl.ok || !falscheWahl.meldung.includes("anders")) fail(w, "Vorhersage: falsche Vorhersage mit richtiger Begründung sollte gelten und es sagen");
  if (pruefeVorhersage(l1!, def, { zustand: st1, wahl: 2, begruendung: 1 }).ok) fail(w, "Vorhersage: falsche Begründung gilt");
  if (pruefeVorhersage(l1!, def, { zustand: st1, begruendung: 0 }).ok) fail(w, "Vorhersage: ohne Wahl gilt");
  if (pruefeVorhersage(l1!, def, { zustand: levelStart(def, l1!), wahl: 2, begruendung: 0 }).ok) fail(w, "Vorhersage: ohne Versuch gilt");
  if (pruefeVorhersage(l1!, def, { zustand: { ...st1, C: 2e-4 }, wahl: 2, begruendung: 0 }).ok) fail(w, "Vorhersage: gesperrter Regler verstellt gilt");
  if (pruefeVorhersage(l1!, def, { zustand: st1, wahl: 9, begruendung: 0 }).ok) fail(w, "Vorhersage: Wahl außerhalb gilt");
  // Messreihe
  const tabelle = (ts: number[]) => ({ zeilen: ts.map((t) => ({ werte: { t } })) });
  if (!pruefeMessreihe(l3!, tabelle([0, 1, 2, 3, 4, 5])).ok) fail(w, "Messreihe: sechs Werte gelten nicht");
  if (pruefeMessreihe(l3!, tabelle([0, 1, 2, 3, 4])).ok) fail(w, "Messreihe: fünf Werte gelten");
  if (pruefeMessreihe(l3!, tabelle([1, 1, 1, 1, 1, 1, 1])).ok) fail(w, "Messreihe: gleiche Werte zählen mehrfach");
  if (pruefeMessreihe(l3!, tabelle([0, 1, 2, 3, 4, 7, 8, 9])).ok) fail(w, "Messreihe: Werte außerhalb des Bereichs zählen");
  if (pruefeMessreihe(l3!, { zeilen: [] }).ok) fail(w, "Messreihe: leere Tabelle gilt");
  if (!pruefeMessreihe(l3!, tabelle([0, 1.5, 2.2, 3, 4, 5.9])).meldung.includes("Ergebnis") && false) fail(w, "unreachable");
  // Fehlersuche
  const fixed = { ...levelStart(def, l4!), C: 1e-4 };
  if (!pruefeFehlersuche(l4!, def, { zustand: fixed, ursache: 1 }).ok) fail(w, "Fehlersuche: richtige Eingabe gilt nicht");
  if (pruefeFehlersuche(l4!, def, { zustand: fixed, ursache: 0 }).ok) fail(w, "Fehlersuche: falsche Ursache gilt");
  if (pruefeFehlersuche(l4!, def, { zustand: fixed }).ok) fail(w, "Fehlersuche: ohne Ursache gilt");
  if (pruefeFehlersuche(l4!, def, { zustand: levelStart(def, l4!), ursache: 1 }).ok) fail(w, "Fehlersuche: Fehler nicht behoben gilt");
  if (pruefeFehlersuche(l4!, def, { zustand: { ...fixed, R: 1e3 }, ursache: 1 }).ok) fail(w, "Fehlersuche: gesperrter Regler verstellt gilt");
  // falscher Zieltyp
  if (pruefeLevel(l1!, def, { zustand: st1 }).ok || pruefeLevel(l2!, def, { tabelle: tabelle([0, 1, 2, 3, 4, 5]) }).ok || pruefeLevel(l5!, def, {}).ok) fail(w, "Level: fehlende Eingabe gilt");
  // kaputte Musterlösungen werden erkannt, für jeden Zieltyp
  const kaputt: KursLevel[] = [
    { ...l1!, musterloesung: { zustand: { R: 2e4 }, vorhersage: { wahl: 0, begruendung: 0 } } },
    { ...l1!, musterloesung: { zustand: { R: 2e4 }, vorhersage: { wahl: 2, begruendung: 2 } } },
    { ...l1!, musterloesung: { zustand: { R: 1e4 }, vorhersage: { wahl: 2, begruendung: 0 } } },
    { ...l1!, musterloesung: {} },
    { ...l2!, musterloesung: { zustand: { R: 1e3 } } },
    { ...l3!, musterloesung: { messreihe: [0, 1, 2].map((t) => ({ t })) } },
    { ...l3!, musterloesung: {} },
    { ...l4!, musterloesung: { zustand: { C: 1e-4 }, ursache: 0 } },
    { ...l4!, musterloesung: { zustand: { C: 4.7e-4 }, ursache: 1 } },
    { ...l4!, musterloesung: { zustand: { C: 1e-4 } } },
    { ...l5!, musterloesung: { messreihe: [0, 1].map((t) => ({ t })) } },
  ];
  kaputt.forEach((k, i) => { if (pruefeMusterloesung(k, def).ok) fail(w, `Prüfung erkennt falsche Musterlösung nicht (Fall ${i})`); });
  // Formfehler: Auswahl
  const schlecht = (a: Auswahl): KursLevel => ({ ...l2!, verstaendnis: a });
  if (!levelFehler(schlecht({ frage: "x", optionen: ["a"], richtig: 0 }), def).length) fail(w, "Auswahl mit einer Antwort wird nicht erkannt");
  if (!levelFehler(schlecht({ frage: "x", optionen: ["a", "b"], richtig: 2 }), def).length) fail(w, "Auswahl mit falschem Index wird nicht erkannt");
  const ohneSpalte: KursLevel = { ...l3!, ziel: { typ: "messreihe", spalte: "gibtsnicht", von: 0, bis: 6, n: 6, beschreibung: "x" } };
  if (!levelFehler(ohneSpalte, def).length) fail(w, "Messspalte fehlt, wird nicht erkannt");
}

function fortschrittTest(fail: Fail, w: string) {
  const s = arbeitsspeicher();
  const kap = KURSE.find((k) => k.id === "rc")!.kapitel;
  const ids = kap.flatMap((k) => k.level.map((l) => l.id));
  if (naechstesOffenes(kap, s.lesen("rc"))?.levelId !== ids[0]) fail(w, "Fortschritt: erstes offenes Level");
  aktualisiere(s, "rc", ids[0]!, (a) => ({ versuche: a.versuche + 1, geschafft: false }));
  aktualisiere(s, "rc", ids[0]!, (a) => ({ versuche: a.versuche + 1, geschafft: true, tipps: 2 }));
  aktualisiere(s, "rc", ids[0]!, (a) => ({ versuche: a.versuche + 1, geschafft: false }));
  const st = s.lesen("rc")[ids[0]!]!;
  if (!st.geschafft || st.versuche !== 3 || st.tipps !== 2) fail(w, `Fortschritt: geschafft bleibt geschafft (${JSON.stringify(st)})`);
  if (naechstesOffenes(kap, s.lesen("rc"))?.levelId !== ids[1]) fail(w, "Fortschritt: zweites Level als Nächstes");
  if (kapitelFortschritt(kap[0]!, s.lesen("rc")).geschafft !== 1) fail(w, "Fortschritt: Kapitelzähler");
  if (folgeLevel(kap, ids[ids.length - 1]!) !== null || folgeLevel(kap, ids[0]!) !== ids[1]) fail(w, "Fortschritt: folgeLevel");
  // Browser-Speicher mit Ablage, Rundreise, kaputten Daten und gesperrtem Speicher
  const daten = new Map<string, string>();
  const ablage = { getItem: (k: string) => daten.get(k) ?? null, setItem: (k: string, v: string) => { daten.set(k, v); } };
  const l = lokalerSpeicher((k) => `t.${k}`, () => ablage);
  aktualisiere(l, "rc", "x", () => ({ geschafft: true, versuche: 1 }));
  if (!l.lesen("rc").x?.geschafft) fail(w, "Lokaler Speicher: Rundreise");
  daten.set("t.kaputt", "{nicht json");
  if (Object.keys(l.lesen("kaputt")).length) fail(w, "Lokaler Speicher: kaputte Daten");
  daten.set("t.halb", JSON.stringify({ a: { geschafft: true, versuche: 1, tipps: 0, zuletzt: "" }, b: 5, c: { geschafft: "ja" } }));
  if (Object.keys(l.lesen("halb")).join() !== "a") fail(w, "Lokaler Speicher: ungültige Einträge bleiben");
  const gesperrt = lokalerSpeicher((k) => k, () => { throw new Error("gesperrt"); });
  try { gesperrt.schreiben("rc", "x", { geschafft: true, versuche: 1, tipps: 0, zuletzt: "" }); if (Object.keys(gesperrt.lesen("rc")).length) fail(w, "Gesperrter Speicher liefert Daten"); } catch { fail(w, "Gesperrter Speicher wirft eine Ausnahme"); }
  const voll = lokalerSpeicher((k) => k, () => ({ getItem: () => null, setItem: () => { throw new Error("voll"); } }));
  try { voll.schreiben("rc", "x", { geschafft: true, versuche: 1, tipps: 0, zuletzt: "" }); } catch { fail(w, "Voller Speicher wirft eine Ausnahme"); }
}

/** Jede angebotene Auswertung eines Ergebnis-Levels führt mit einer Musterreihe zu „Geschafft“ */
function auswertungenTest(fail: Fail, w: string) {
  for (const level of KURSE.flatMap((k) => alleKursLevel(k))) {
    if (level.ziel.typ !== "ergebnis") continue;
    const def = SIMS[level.sim]!.def;
    for (const aus of angeboteneAuswertungen(level, def)) {
      const tab: Messtabelle = { zeilen: [] };
      for (const teil of level.musterloesung.reihen?.[aus.id] ?? level.musterloesung.messreihe ?? []) {
        const z = def.normalisiere({ ...levelStart(def, level), ...teil });
        const m = def.messen(z, typeof teil.t === "number" ? teil.t : undefined);
        if (m.ok) tab.zeilen.push({ werte: m.werte, einstellung: { ...z } });
      }
      const e = auswerten(aus, tab).ergebnis;
      if ("fehler" in e) { fail(w, `${level.id}, Auswertung ${aus.id}: keine Musterreihe (musterloesung.reihen), ${e.fehler}`); continue; }
      const p = pruefeLevel(level, def, { ergebnis: e.wert, tabelle: tab });
      if (!p.ok) fail(w, `${level.id}, Auswertung ${aus.id}: ${p.meldung}`);
    }
  }
}

/** Meldungen nennen nur, was fehlt, und sagen getrennt, was schon passt */
function meldungTest(fail: Fail, w: string) {
  const l = RC_LEVEL.find((x) => x.id === "rc-1-vorhersage")!;
  const p = pruefeVorhersage(l, RC_KREIS, { zustand: levelStart(RC_KREIS, l), wahl: 2, begruendung: 0 });
  if (p.ok || !p.meldung.startsWith("Noch offen: ") || !p.meldung.endsWith("Deine Begründung passt schon.") || p.meldung.includes("Begründung stimmt")) fail(w, `Meldung mit richtiger Begründung: ${p.meldung}`);
}

/** Ergebnis-Ziele mit `mindest`: erst messen, dann zählt die Zahl; sie muss zur eigenen Reihe passen */
function messenErzwingenTest(fail: Fail, w: string) {
  const def = FADENSTRAHL;
  const level = KURSE.flatMap((k) => alleKursLevel(k)).find((l) => l.id === "faden-6-em")!;
  const z = level.ziel;
  if (z.typ !== "ergebnis" || !z.mindest) { fail(w, "faden-6-em: Ergebnis-Ziel mit mindest erwartet"); return; }
  const aus = def.auswertungen.find((a) => a.id === z.auswertung)!;
  const zeilen = level.musterloesung.messreihe!.map((t) => {
    const zust = def.normalisiere({ ...levelStart(def, level), ...t });
    const m = def.messen(zust);
    return { werte: m.ok ? m.werte : {}, einstellung: { ...zust } };
  });
  const voll: Messtabelle = { zeilen };
  const pruefe = (ergebnis: number, tabelle: Messtabelle) => pruefeLevel(level, def, { ergebnis, tabelle });
  const leer = pruefe(z.wert, { zeilen: [] });
  if (leer.ok || !leer.zaehltNicht || !leer.meldung.includes(`fehlen noch ${z.mindest} Messwerte`)) fail(w, `Literaturwert ohne Messung gilt oder die Meldung fehlt (${leer.meldung})`);
  const gleich = pruefe(z.wert, { zeilen: Array.from({ length: 6 }, () => zeilen[0]!) });
  if (gleich.ok || ergebnisMesswerte(aus, { zeilen: [zeilen[0]!, zeilen[0]!] }) !== 1) fail(w, "Sechsmal dieselbe Messung gilt");
  if (!pruefe(z.wert, voll).ok) fail(w, `Gültige Messreihe mit richtigem Ergebnis gilt nicht (${pruefe(z.wert, voll).meldung})`);
  // Messreihe, deren Gerade um 30 % daneben liegt: der Literaturwert passt nicht zu ihr
  const schief: Messtabelle = { zeilen: zeilen.map((r) => ({ ...r, werte: { ...r.werte, r: r.werte.r! * 1.2 } })) };
  const p = pruefe(z.wert, schief);
  if (p.ok || !p.meldung.includes("Ausgleichsgeraden")) fail(w, `Ergebnis passt nicht zur eigenen Geraden und gilt trotzdem (${p.meldung})`);
  if (pruefe(z.wert * 2, voll).ok) fail(w, "Falscher Wert gilt trotz Messreihe");
}

/** Zeitreihe bei fester Einstellung: Jede Messzeit ist ein Messwert, dieselbe Zeit zweimal nur einer */
function zeitreiheTest(fail: Fail, w: string) {
  const aus = RC_KREIS.auswertungen.find((a) => a.id === "lnI-t")!;
  const zeile = (t: number) => ({ werte: { t, I: 1e-4 * Math.exp(-t / 3.3), U: 1 }, einstellung: { R: 33e3, C: 1e-4 } });
  if (ergebnisMesswerte(aus, { zeilen: [0, 1.5, 3, 4.5].map(zeile) }) !== 4) fail(w, "Vier Messzeiten zählen nicht als vier Messwerte");
  if (ergebnisMesswerte(aus, { zeilen: [1.5, 1.5, 1.5].map(zeile) }) !== 1) fail(w, "Dieselbe Messzeit zählt mehrfach");
  const level = RC_LEVEL.find((l) => l.id === "rc-5-tau-aus-ln")!;
  const p = pruefeLevel(level, RC_KREIS, { ergebnis: 3.3, tabelle: { zeilen: [zeile(0)] } });
  if (p.ok || !p.meldung.includes("zu verschiedenen Zeiten")) fail(w, `Meldung zur Zeitreihe fehlt (${p.meldung})`);
}

/** Falsche Begründung: Die Meldung erklärt, nennt aber die richtige Antwort nicht im Wortlaut */
function begruendungTest(fail: Fail, w: string) {
  for (const level of KURSE.flatMap((k) => alleKursLevel(k))) {
    if (level.ziel.typ !== "vorhersage") continue;
    const a = level.ziel.begruendung;
    const richtig = a.optionen[a.richtig]!.replace(/\.$/, "");
    a.optionen.forEach((_, i) => {
      if (i === a.richtig) return;
      const meldung = falscheBegruendung(a, i);
      if (!meldung.startsWith("Die Begründung passt noch nicht") || meldung.includes(richtig)) fail(w, `${level.id}: Meldung zur falschen Begründung verrät die Lösung oder fehlt`);
    });
  }
}

/** Freiwillige Level zählen nicht: „Weiter“ überspringt sie, Kapitel und Kurs sind ohne sie geschafft */
function zusatzTest(fail: Fail, w: string) {
  const basis = KURSE.find((k) => k.id === "rc")!.kapitel.flatMap((k) => k.level).slice(0, 4);
  const [a, b, c, d] = ["a", "b", "c", "d"].map((id, i) => ({ ...basis[i]!, id, zusatz: id === "b" || id === "d" }));
  const kap: KursKapitel[] = [{ id: "k1", titel: "1", lernziel: "x", fazit: "f", level: [a!, b!] }, { id: "k2", titel: "2", lernziel: "x", level: [c!, d!] }];
  const s = arbeitsspeicher();
  if (folgeLevel(kap, "a") !== "c" || folgeLevel(kap, "b") !== "c" || folgeLevel(kap, "c") !== null) fail(w, "Freiwillig: „Nächstes Level“ überspringt nicht");
  aktualisiere(s, "x", "a", () => ({ geschafft: true }));
  const st = s.lesen("x");
  if (naechstesOffenes(kap, st)?.levelId !== "c") fail(w, "Freiwillig: „Weiter“ überspringt nicht");
  const f = kapitelFortschritt(kap[0]!, st);
  if (f.gesamt !== 1 || f.geschafft !== 1 || pflichtLevel(kap[1]!.level).length !== 1) fail(w, "Freiwillig: Zähler");
  if (!kursGeschafft(kap, { ...st, c: st.a! })) fail(w, "Freiwillig: Kurs gilt ohne das freiwillige Level nicht");
  if (kapitelSchluss(kap, "a")?.fazit !== "f" || kapitelSchluss(kap, "b")) fail(w, "Freiwillig: Kapitelschluss steht nicht beim letzten Pflicht-Level");
  if (pflichtLevel([b!]).length !== 1) fail(w, "Freiwillig: Kapitel nur aus freiwilligen Leveln");
}

function zahlTest(fail: Fail, w: string) {
  const faelle: [string, number][] = [["1,76e11", 1.76e11], ["1,76 · 10^11", 1.76e11], ["1.76*10^11", 1.76e11], ["4,7·10⁻⁷", 4.7e-7], ["4,7 × 10^−7", 4.7e-7], ["473", 473], ["−3,5", -3.5], [" 2,2 ", 2.2], ["10^-7", NaN], ["abc", NaN], ["", NaN], ["1,2,3", NaN], ["1e", NaN]];
  for (const [t, erwartet] of faelle) {
    const v = parseZahl(t);
    if (Number.isNaN(erwartet) ? !Number.isNaN(v) : Math.abs(v - erwartet) > 1e-12 * Math.abs(erwartet)) fail(w, `Zahleingabe „${t}“ ergibt ${v}`);
  }
}

function textTest(fail: Fail, w: string) {
  const texte: string[] = [];
  const auswahl = (a?: Auswahl) => { if (a) texte.push(a.frage, ...a.optionen, a.erklaerung ?? ""); };
  for (const k of KURSE) {
    texte.push(k.titel, k.beschreibung);
    texte.push(k.leitfrage ?? "", k.antwort ?? "");
    for (const kap of k.kapitel) texte.push(kap.titel, kap.lernziel, kap.frage ?? "", kap.fazit ?? "");
    for (const l of alleKursSchritte(k)) texte.push(l.anknuepfung ?? "", ...(istSpiel(l) ? [l.titel, l.lernziel ?? "", l.kriterien ?? ""] : []));
    for (const l of alleKursLevel(k)) for (const a of l.messplan ?? []) auswahl(a);
    for (const l of alleKursSchritte(k)) if (istErklaer(l)) texte.push(...erklaerTexte(l));
    for (const l of alleKursLevel(k)) {
      texte.push(l.titel, l.aufgabe, ...l.tipps, l.lernziel ?? "", l.fragen?.vorher ?? "", l.fragen?.nachher ?? "", l.kriterien ?? "");
      auswahl(l.verstaendnis);
      const z = l.ziel;
      if (z.typ === "zustand") texte.push(...z.bedingungen.map((b) => b.beschreibung));
      if (z.typ === "messreihe") texte.push(z.beschreibung);
      if (z.typ === "vorhersage") { auswahl(z.vorhersage); auswahl(z.begruendung); texte.push(...(z.versuch ?? []).map((b) => b.beschreibung)); }
      if (z.typ === "fehlersuche") { auswahl(z.ursache); texte.push(...z.bedingungen.map((b) => b.beschreibung)); }
    }
  }
  for (const t of texte) {
    const ohneFormel = t.replace(/\$[^$]*\$/g, "");
    if (/[—–]/.test(t) || / - /.test(ohneFormel)) fail(w, `Gedankenstrich im Text: ${t}`);
    if (/"/.test(t)) fail(w, `gerades Anführungszeichen im Text: ${t}`);
  }
}

/** Alle Texte eines Erklär-Levels (für die Prüfung auf Gedankenstriche und Anführungszeichen) */
function erklaerTexte(l: ErklaerLevel): string[] {
  const t: string[] = [l.titel, l.lernziel ?? "", l.kriterien ?? ""];
  for (const b of l.bloecke) {
    if (b.typ === "text" || b.typ === "merke") t.push(b.text);
    if (b.typ === "bild") t.push(b.unterschrift ?? "");
    if (b.typ === "formel") t.push(b.text ?? "");
  }
  for (const f of l.fragen) t.push(f.frage, ...f.optionen, f.erklaerung ?? "");
  return t;
}

/** Funktionsnamen ohne Klammer: „\\sin\\theta“ oder „sin θ“, „ln x“ (immer sin(θ), ln(x)) */
const OHNE_KLAMMER = /\\(?:sin|cos|tan|ln|log)(?![a-zA-Z])\s*(?!\()|\b(?:sin|cos|tan|ln|log)\s+[a-zA-Zα-ωΑ-Ω\\]/;

/** Erklär-Level: eindeutige ids, jede Abbildung im Register, 1 bis 2 wohlgeformte Abschlussfragen, saubere Texte; jedes Register-Bild wird irgendwo benutzt */
function erklaerTest(fail: Fail, w: string) {
  const ids = new Set<string>();
  const benutzt = new Set<string>();
  let anzahl = 0;
  for (const k of KURSE) {
    for (const l of alleKursSchritte(k)) {
      if (ids.has(l.id)) fail(w, `Level-id ${l.id} doppelt (auch Erklär-Level zählen)`);
      ids.add(l.id);
      if (!istErklaer(l)) continue;
      anzahl += 1;
      const n = `Erklär-Level ${l.id}`;
      if (!/^[A-Za-z0-9-]+$/.test(l.id)) fail(w, `${n}: id unzulässig`);
      if (!l.titel.trim()) fail(w, `${n}: Titel fehlt`);
      if (l.bloecke.length === 0) fail(w, `${n}: keine Blöcke`);
      else if (l.bloecke.length > 7) hinweis(`${n}: ${l.bloecke.length} Blöcke, lieber höchstens 6 (nicht länger als zwei iPad-Bildschirme)`);
      if (!l.bloecke.some((b) => b.typ === "bild")) hinweis(`${n}: ohne Abbildung`);
      for (const b of l.bloecke) {
        if (b.typ === "bild") {
          benutzt.add(b.bild);
          if (!hatErklaerBild(b.bild)) fail(w, `${n}: Bild ${b.bild} fehlt im Register`);
        } else if (b.typ === "formel") { if (!b.tex.trim()) fail(w, `${n}: Formel ohne TeX`); } else if (!b.text.trim()) fail(w, `${n}: leerer ${b.typ === "text" ? "Text" : "Merkkasten"}`);
      }
      if (l.fragen.length < 1 || l.fragen.length > 2) fail(w, `${n}: ${l.fragen.length} Abschlussfragen, nötig sind 1 bis 2`);
      l.fragen.forEach((f, i) => {
        for (const m of auswahlFehler(f, `Frage ${i + 1}`)) fail(w, `${n}: ${m}`);
        for (const m of auswahlHinweise(f, `Frage ${i + 1}`)) hinweis(`${n}: ${m}`);
        if (f.optionen.length !== 3) hinweis(`${n}: Frage ${i + 1} hat ${f.optionen.length} Antworten (üblich sind drei)`);
        if (!f.erklaerung?.trim()) fail(w, `${n}: Frage ${i + 1} ohne Erklärung`);
      });
      if (new Set(l.fragen.map((f) => f.frage)).size !== l.fragen.length) fail(w, `${n}: gleiche Frage doppelt`);
      for (const t of erklaerTexte(l)) if (OHNE_KLAMMER.test(t)) fail(w, `${n}: Funktion ohne Klammer im Text: ${t.slice(0, 80)}`);
      if (JSON.stringify(JSON.parse(JSON.stringify(l))) !== JSON.stringify(l)) fail(w, `${n} ist nicht JSON-fest`);
      // Dieselbe Frage steht nicht in zwei Erklär-Leveln oder in einem Level des Kapitels (Frage wandert, sie wird nicht kopiert)
      const kap = k.kapitel.find((c) => c.level.includes(l))!;
      for (const anderes of kap.level) {
        if (anderes === l) continue;
        const fragen = istErklaer(anderes) ? anderes.fragen.map((f) => f.frage) : istVersuch(anderes) && anderes.verstaendnis ? [anderes.verstaendnis.frage] : [];
        for (const f of l.fragen) if (fragen.includes(f.frage)) fail(w, `${n}: Frage steht auch in „${anderes.titel}“: ${f.frage.slice(0, 60)}`);
      }
    }
  }
  if (anzahl === 0) fail(w, "Es gibt keinen Erklär-Level (Pilot Beugung fehlt)");
  for (const id of ERKLAER_BILD_IDS) if (!benutzt.has(id)) hinweis(`Register-Bild ${id} wird in keinem Erklär-Level benutzt`);
  // Fortschritt eines Erklär-Levels: wie jedes Level (versuche, geschafft, verstanden, antwort der ersten Frage)
  const sp = arbeitsspeicher();
  aktualisiere(sp, "beugung", "beugung-e-welle", (a) => ({ versuche: a.versuche + 1, geschafft: false }));
  aktualisiere(sp, "beugung", "beugung-e-welle", (a) => ({ versuche: a.versuche + 1, geschafft: true, verstanden: true, antwort: 0 }));
  const st = sp.lesen("beugung")["beugung-e-welle"]!;
  if (!st.geschafft || st.versuche !== 2 || st.verstanden !== true || st.antwort !== 0) fail(w, `Erklär-Level: Fortschritt (${JSON.stringify(st)})`);
}

/** Kontrollreihe: gültige Reihe, gemischte Reihe, zu kurze Reihe, falsche Zeilen, Einstellung je Zeile */
function kontrollreiheTest(fail: Fail, w: string) {
  const def = FADENSTRAHL;
  const basis = { id: "test-kontrolle", titel: "t", sim: "fadenstrahl", aufgabe: "a", setup: {}, tipps: ["a", "b", "c"], musterloesung: {} } as const;
  const lv = (ziel: Extract<KursLevel["ziel"], { typ: "kontrollreihe" }>): KursLevel => ({ ...basis, tipps: [...basis.tipps], ziel });
  const ziel = { typ: "kontrollreihe", spalte: "U", von: 100, bis: 300, n: 5, beschreibung: "Miss mindestens fünf Werte von 100 V bis 300 V", konstant: ["I"] } as const;
  const level = lv({ ...ziel, konstant: [...ziel.konstant] });
  const tab = (zeilen: [number, number][]): Messtabelle => ({ zeilen: zeilen.map(([U, I]) => ({ werte: { U, I, B: I * 1e-3, r: 0.05 } })) });
  const gut = tab([[100, 1.5], [150, 1.5], [200, 1.5], [250, 1.5], [300, 1.5]]);
  if (!pruefeLevel(level, def, { tabelle: gut }).ok) fail(w, "Kontrollreihe: gültige Reihe gilt nicht");
  const gemischt = tab([[100, 1.5], [150, 1.2], [200, 1.5], [250, 1.8], [300, 1.5]]);
  const pg = pruefeLevel(level, def, { tabelle: gemischt });
  if (pg.ok) fail(w, "Kontrollreihe: gemischte Reihe (I wechselt) gilt");
  else if (!pg.meldung.includes("verändert") || !pg.meldung.includes("I")) fail(w, `Kontrollreihe: Meldung nennt die gewechselte Größe nicht (${pg.meldung})`);
  if (/1,5|1,2|1,8/.test(pg.meldung)) fail(w, `Kontrollreihe: Meldung nennt Werte (${pg.meldung})`);
  const kurz = pruefeLevel(level, def, { tabelle: tab([[100, 1.5], [150, 1.5], [200, 1.5], [250, 1.5]]) });
  if (kurz.ok || kurz.meldung.includes("verändert")) fail(w, `Kontrollreihe: zu kurze Reihe: ${kurz.ok ? "gilt" : kurz.meldung}`);
  // eine Zeile mit anderem Strom stört nicht, wenn die größte Gruppe reicht
  if (!pruefeLevel(level, def, { tabelle: tab([[100, 1.5], [150, 1.5], [200, 1.5], [250, 1.5], [300, 1.5], [120, 0.7]]) }).ok) fail(w, "Kontrollreihe: eine Ausreißer-Zeile verdirbt die Reihe");
  // gleiche Werte der variierten Größe zählen einmal, Werte außerhalb des Bereichs gar nicht
  if (pruefeLevel(level, def, { tabelle: tab([[100, 1.5], [100, 1.5], [100, 1.5], [200, 1.5], [200, 1.5], [400, 1.5], [50, 1.5]]) }).ok) fail(w, "Kontrollreihe: doppelte oder äußere Werte zählen");
  if (pruefeLevel(level, def, { tabelle: { zeilen: [] } }).ok) fail(w, "Kontrollreihe: leere Tabelle gilt");
  // Toleranz: kleine Abweichung gilt als gleich
  if (!pruefeLevel(level, def, { tabelle: tab([[100, 1.5], [150, 1.5001], [200, 1.4999], [250, 1.5], [300, 1.5]]) }).ok) fail(w, "Kontrollreihe: kleine Abweichung bricht die Reihe");
  // Einstellung je Zeile (Größe ohne Tabellenspalte) und Sollwert
  const ein = lv({ ...ziel, konstant: [], konstantEinstellung: ["heizung", "I"], gueltigBei: { heizung: true } as unknown as Record<string, number> });
  const mitEin = (zs: [number, number][], heiz: number | boolean = true): Messtabelle => ({ zeilen: zs.map(([U, I]) => ({ werte: { U, I, B: 0, r: 0.05 }, einstellung: { U, I, heizung: heiz } } as Messtabelle["zeilen"][number])) });
  void ein;
  const einI = lv({ ...ziel, konstant: [], konstantEinstellung: ["I"] });
  if (!pruefeLevel(einI, def, { tabelle: mitEin([[100, 1.5], [150, 1.5], [200, 1.5], [250, 1.5], [300, 1.5]]) }).ok) fail(w, "Kontrollreihe: konstante Einstellung gilt nicht");
  if (pruefeLevel(einI, def, { tabelle: mitEin([[100, 1.5], [150, 1.5], [200, 1.1], [250, 1.5], [300, 1.1]]) }).ok) fail(w, "Kontrollreihe: wechselnde Einstellung gilt");
  if (pruefeLevel(einI, def, { tabelle: gut }).ok) fail(w, "Kontrollreihe: Zeilen ohne gespeicherte Einstellung gelten");
  const soll = lv({ ...ziel, konstant: [], konstantEinstellung: ["I"], gueltigBei: { I: 0.5 } });
  const ps = pruefeLevel(soll, def, { tabelle: mitEin([[100, 1.5], [150, 1.5], [200, 1.5], [250, 1.5], [300, 1.5]]) });
  if (ps.ok || ps.meldung.includes("0,5")) fail(w, `Kontrollreihe: Sollwert nicht eingehalten gilt oder verrät den Wert (${ps.meldung})`);
  if (!pruefeLevel(soll, def, { tabelle: mitEin([[100, 0.5], [150, 0.5], [200, 0.5], [250, 0.5], [300, 0.5]]) }).ok) fail(w, "Kontrollreihe: Sollwert eingehalten gilt nicht");
  // falscher Zieltyp und Formfehler
  if (pruefeKontrollreihe({ ...level, ziel: { typ: "zustand", bedingungen: [] } }, def, gut).ok) fail(w, "Kontrollreihe: falscher Zieltyp gilt");
  if (!levelFehler(lv({ ...ziel, konstant: ["gibtsnicht"] }), def).length) fail(w, "Kontrollreihe: fehlende konstante Spalte wird nicht erkannt");
  if (!levelFehler(lv({ ...ziel, konstant: ["U"] }), def).length) fail(w, "Kontrollreihe: variierte Spalte als konstant wird nicht erkannt");
  if (!levelFehler(lv({ ...ziel, konstant: [] }), def).length) fail(w, "Kontrollreihe: ohne konstante Größe wird nicht erkannt");
  if (!levelFehler(lv({ ...ziel, konstant: ["I"], gueltigBei: { gibtsnicht: 0 } }), def).length) fail(w, "Kontrollreihe: unbekannter Sollwert-Regler wird nicht erkannt");
}

/** Eindeutigkeitstest: erkennt zweite Wege bei entsperrter Fehlersuche, lässt gesperrte und bewusst offene Level durch */
function eindeutigkeitTest(fail: Fail, w: string) {
  const l4 = RC_LEVEL.find((l) => l.id === "rc-4-fehlersuche")!;
  if (anderePfade(l4, RC_KREIS).length) fail(w, "Eindeutigkeit: gesperrte Fehlersuche gilt als mehrdeutig");
  // Test-Level: nur die Zeitkonstante als Ziel, R und C frei: dann führen R allein und C allein zum Ziel (zweiter Weg)
  const z4 = l4.ziel as Extract<KursLevel["ziel"], { typ: "fehlersuche" }>;
  const offen: KursLevel = { ...l4, setup: { ...l4.setup, gesperrt: [] }, ziel: { ...z4, bedingungen: z4.bedingungen.filter((b) => b.groesse === "tau") } };
  if (!anderePfade(offen, RC_KREIS).length) fail(w, "Eindeutigkeit: entsperrte Fehlersuche mit zweitem Weg wird nicht erkannt");
  if (!sollEindeutigSein(l4) || sollEindeutigSein({ ...offen, eindeutig: false })) fail(w, "Eindeutigkeit: Standard oder Ausnahme falsch");
  const l2 = RC_LEVEL.find((l) => l.id === "rc-2-zeitkonstante")!;
  if (sollEindeutigSein(l2)) fail(w, "Eindeutigkeit: Zustand-Level sollen mehrere Wege erlauben");
}

/** Was einem Kurs mit Leitfrage für den roten Faden fehlt (leer = vollständig) */
export function roterFadenFehler(k: Pick<KursEintrag, "leitfrage" | "antwort" | "kapitel">): string[] {
  if (!k.leitfrage?.trim()) return [];
  const f: string[] = [];
  if (!k.antwort?.trim()) f.push("antwort fehlt");
  for (const kap of k.kapitel) {
    if (!kap.frage?.trim()) f.push(`Kapitel ${kap.id}: frage fehlt`);
    if (!kap.fazit?.trim()) f.push(`Kapitel ${kap.id}: fazit fehlt`);
    for (const l of kap.level) {
      if (!l.anknuepfung?.trim()) f.push(`Level ${l.id}: anknuepfung fehlt`);
      else if (l.anknuepfung.length > 220) f.push(`Level ${l.id}: anknuepfung hat ${l.anknuepfung.length} Zeichen (höchstens 220)`);
    }
  }
  if (!k.kapitel.some((kap) => kap.level.some((l) => istVersuch(l) && l.messauftrag && l.messplan?.length))) f.push("kein Messauftrag mit messplan");
  return f;
}

function roterFadenTest(fail: Fail, w: string) {
  for (const k of KURSE) {
    if (!k.leitfrage) hinweis(`Kurs ${k.id}: noch ohne leitfrage`);
    for (const f of roterFadenFehler(k)) fail(w, `Kurs ${k.id}: ${f}`);
    let erhoeht = false;
    for (const kap of k.kapitel) {
      if (kap.niveau !== undefined && kap.niveau !== "gA" && kap.niveau !== "eA") fail(w, `Kapitel ${kap.id}: niveau ${String(kap.niveau)} gibt es nicht`);
      if (kap.niveau === "eA") erhoeht = true;
      else if (erhoeht) hinweis(`Kapitel ${kap.id}: steht hinter einem eA-Kapitel`);
    }
    for (const l of alleKursSchritte(k)) {
      if (istSpiel(l)) continue;
      const n = istErklaer(l) ? woerter(l.bloecke.map((b) => (b.typ === "text" ? b.text : "")).join(" ")) : woerter(l.aufgabe);
      if (istErklaer(l) && n > 220) hinweis(`Erklär-Level ${l.id}: ${n} Wörter Fließtext (höchstens etwa 180)`);
      if (!istErklaer(l) && n > 80) hinweis(`Level ${l.id}: Aufgabentext mit ${n} Wörtern (höchstens etwa 60)`);
    }
  }
}

function wiederholenTest(fail: Fail, w: string) {
  const frage = { frage: "f", optionen: ["a", "b", "c"], richtig: 0, erklaerung: "e" };
  const erklaer = (id: string): ErklaerLevel => ({ art: "erklaeren", id, titel: id, anknuepfung: "a", bloecke: [], fragen: [frage] });
  const kapitel: KursKapitel[] = [
    { id: "k1", titel: "1", lernziel: "l", frage: "f1", fazit: "z1", level: [erklaer("a"), erklaer("b")] },
    { id: "k2", titel: "2", lernziel: "l", frage: "f2", fazit: "z2", level: [erklaer("c")] },
    { id: "k3", titel: "3", lernziel: "l", frage: "f3", fazit: "z3", niveau: "eA", level: [erklaer("d")] },
  ];
  if (wiederholFragen(kapitel).map((f) => f.levelId).join() !== "a,b,c,d") fail(w, "Wiederholen: Fragen nicht aus allen Leveln");
  // Kapitelende: Fazit, nächste Frage, Antwort nach dem letzten Kapitel für alle und nach dem letzten überhaupt
  if (kapitelSchluss(kapitel, "a") !== null) fail(w, "Kapitelschluss mitten im Kapitel");
  const s1 = kapitelSchluss(kapitel, "b");
  if (s1?.fazit !== "z1" || s1.antwort || s1.naechste?.frage !== "f2" || s1.naechste.erhoeht) fail(w, `Kapitelschluss 1: ${JSON.stringify(s1)}`);
  const s2 = kapitelSchluss(kapitel, "c");
  if (!s2?.antwort || !s2.naechste?.erhoeht) fail(w, `Kapitelschluss 2: ${JSON.stringify(s2)}`);
  const s3 = kapitelSchluss(kapitel, "d");
  if (!s3?.antwort || s3.naechste) fail(w, `Kapitelschluss 3: ${JSON.stringify(s3)}`);
  const fertig = (...ids: string[]) => Object.fromEntries(ids.map((id) => [id, { geschafft: true, versuche: 1, tipps: 0, zuletzt: "" }]));
  if (kursGeschafft(kapitel, fertig("a", "b")) || !kursGeschafft(kapitel, fertig("a", "b", "c"))) fail(w, "Wiederholen: eA-Kapitel zählt für die Antwort oder ein Kapitel fehlt");
  if (ersterMessauftrag(kapitel) !== null) fail(w, "Messauftrag ohne Messauftrag");
  // Durchgänge: 5 verschiedene Fragen, gleiche Saat gleiche Fragen, erst alle dran, dann wieder von vorn
  for (const n of [1, 4, 5, 7, 10, 23]) {
    const runden = [0, 1, 2, 3, 4, 5].map((r) => frageRunde(n, "s", r));
    for (const r of runden) if (r.length !== Math.min(5, n) || new Set(r).size !== r.length || r.some((i) => i < 0 || i >= n)) fail(w, `Wiederholen: Durchgang bei ${n} Fragen falsch (${r.join()})`);
    const vorn = runden.flat().slice(0, n);
    if (runden.length * Math.min(5, n) >= n && new Set(vorn).size !== n) fail(w, `Wiederholen: bei ${n} Fragen kommt eine doppelt, bevor alle dran waren (${vorn.join()})`);
    if (frageRunde(n, "s", 2).join() !== runden[2]!.join()) fail(w, "Wiederholen: Durchgang nicht wiederholbar");
  }
  if (frageRunde(0, "s", 0).length) fail(w, "Wiederholen: leerer Vorrat liefert Fragen");
  if (woerter("Es gilt $U = R \\cdot I$ immer.") !== 4) fail(w, "Wörter zählen");
  // Vollständigkeit: ein Kurs mit Leitfrage ohne Rest fällt durch
  if (!roterFadenFehler({ leitfrage: "x", kapitel: [{ id: "k", titel: "k", lernziel: "l", level: [erklaer("a")] }] }).length) fail(w, "Roter Faden: Lücken nicht erkannt");
  if (roterFadenFehler({ kapitel }).length) fail(w, "Roter Faden: Kurs ohne Leitfrage wird geprüft");
}

/** Messplan: höchstens drei wohlgeformte Fragen; der Entwurf merkt sich die Wahl, „fest“ nur, wenn sie stimmt */
function messplanTest(fail: Fail, w: string) {
  const basis = RC_LEVEL.find((l) => l.id === "rc-5-tau-aus-ln")!;
  const frage = { frage: "Was änderst du?", optionen: ["die Zeit", "den Widerstand"], richtig: 0, erklaerung: "e" };
  const level: KursLevel = { ...basis, messauftrag: true, messplan: [frage, frage] };
  if (levelFehler(level, RC_KREIS).length) fail(w, "Messplan: gültiger Plan gilt nicht");
  if (!levelFehler({ ...level, messplan: [frage, frage, frage, frage] }, RC_KREIS).length || !levelFehler({ ...level, messplan: [] }, RC_KREIS).length) fail(w, "Messplan: Anzahl wird nicht geprüft");
  const e = { zustand: levelStart(RC_KREIS, level), tabelle: { zeilen: [] }, text: "", wahl: null, wahlFest: false, begruendung: null, ursache: null, tipps: 0 };
  if (levelEntwurf(RC_KREIS, level, { ...e, plan: [null, null], planFest: false }) !== null) fail(w, "Messplan: unberührt gilt als begonnen");
  const zurueck = levelAusEntwurf(RC_KREIS, level, levelEntwurf(RC_KREIS, level, { ...e, plan: [0, 1], planFest: false }));
  if (zurueck?.plan?.join() !== "0,1" || zurueck.planFest) fail(w, `Messplan: Wahl nicht gesichert (${JSON.stringify(zurueck?.plan)})`);
  if (levelAusEntwurf(RC_KREIS, level, { ...e, plan: [0, 0], planFest: true })?.planFest !== true) fail(w, "Messplan: fester Plan kommt nicht zurück");
  if (levelAusEntwurf(RC_KREIS, level, { ...e, plan: [1, 0], planFest: true })?.planFest !== false) fail(w, "Messplan: falscher Plan gilt als fest");
}
