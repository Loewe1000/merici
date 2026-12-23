// Selbsttest „Ablesen am Schwingkreis“: T wird am Standbild des Oszilloskops abgelesen (Kästchen mal Zeitbasis). Geprüft werden Spalten und Sperren der Level,
// Sollwert und Toleranz, Rückmeldung, Worst-Case für das Ergebnis-Level (L innerhalb von relTol, auch wenn jede Ablesung um die volle Toleranz daneben liegt),
// Kontrollreihe und Einstiegslevel mit abgelesenen Werten, Standbild (Maxima, lesbare Perioden) und Texte ohne Gedankenstriche.
// Einbinden: `runSchwingAbleseSelftest(fail)` aufrufen (nicht in sim.selftest.ts eingehängt).
import { levelStart, pruefeKontrollreihe, pruefeLevel, pruefeMessreihe } from "../kern/kurs";
import { ablesungEintragen, auswerten, leereTabelle, offeneAblesungen, uebernehmen } from "../kern/messtabelle";
import type { Messtabelle, SimZustand } from "../kern/typen";
import { SCHWINGKREIS } from "./def";
import { SCHWING_LEVEL } from "./kurs";
import { K, START, ableseToleranz, erzwungenAmplitude, kennzahlen, maximaInKaesten, normalisiere, periode, standbildKurve, voltProKasten } from "./physik";

type Fail = (where: string, message: string) => void;

const level = (id: string) => SCHWING_LEVEL.find((l) => l.id === id)!;
const zustandVon = (id: string, teil: Partial<SimZustand> = {}) => SCHWINGKREIS.normalisiere({ ...levelStart(SCHWINGKREIS, level(id)), ...teil });
const ABLESE_LEVEL = ["schwing-5-induktivitaet", "schwing-7-messreihe", "schwing-11-oszilloskop-ablesen"];
const FREQUENZ_LEVEL = "schwing-13-frequenz";

export function runSchwingAbleseSelftest(fail: Fail) {
  const w = "Schwingkreis-Ablesen";
  spaltenTest(fail, w);
  toleranzTest(fail, w);
  uebernehmenTest(fail, w);
  worstCaseTest(fail, w);
  reihenTest(fail, w);
  standbildTest(fail, w);
  textTest(fail, w);
  resonanzTest(fail, w);
  frequenzTest(fail, w);
}

/** gA-Messauftrag: Dauer von N Schwingungen ablesen; auch mit Ablesungen am Rand der Toleranz trifft f, ohne Thomson und ohne L in der Tabelle */
function frequenzTest(fail: Fail, w: string) {
  const l = level(FREQUENZ_LEVEL);
  const z0 = zustandVon(l.id);
  if (SCHWINGKREIS.spaltenFuer!(z0).map((s) => s.id).join() !== "N,dt") fail(w, "Frequenz: Spalten sind nicht N und t");
  if (!SCHWINGKREIS.auswertungGilt!("t-N", z0) || SCHWINGKREIS.auswertungGilt!("T2-C", z0) || SCHWINGKREIS.auswertungGilt!("t-N", zustandVon("schwing-5-induktivitaet"))) fail(w, "Frequenz: falsche Auswertung angeboten");
  const voll = SCHWINGKREIS.messen(SCHWINGKREIS.normalisiere({ ...z0, anzahl: 8 }));
  if (voll.ok) fail(w, "Frequenz: acht Schwingungen passen nicht auf den Startschirm und werden trotzdem gemessen");
  for (const vz of [-1, 0, 1]) {
    let t = leereTabelle();
    for (const teil of l.musterloesung.messreihe!) {
      const z = SCHWINGKREIS.normalisiere({ ...z0, ...teil });
      const m = SCHWINGKREIS.messen(z);
      if (!m.ok || !m.ablesen?.dt) { fail(w, "Frequenz: Musterlösung lässt sich nicht messen"); return; }
      t = uebernehmen(SCHWINGKREIS, z, t, 30, undefined, { dt: m.ablesen.dt.soll + vz * m.ablesen.dt.tol }).tabelle;
    }
    const e = auswerten(SCHWINGKREIS.auswertungen.find((a) => a.id === "t-N")!, t).ergebnis;
    if ("fehler" in e) fail(w, `Frequenz: ${e.fehler}`);
    else if (!pruefeLevel(l, SCHWINGKREIS, { ergebnis: e.wert, tabelle: t }).ok) fail(w, `Frequenz bei Ablesefehler ${vz}: ${e.wert.toFixed(1)} Hz gilt nicht`);
  }
}

/** Resonanz-Messauftrag: Wer je Kapazität die Frequenz mit der größten Amplitude nimmt (auch um 2 % daneben), trifft L */
function resonanzTest(fail: Fail, w: string) {
  const l = level("schwing-12-resonanz-c");
  const z0 = zustandVon(l.id);
  const aus = SCHWINGKREIS.auswertungen.find((a) => a.id === "f-C")!;
  const soll = l.ziel.typ === "ergebnis" ? l.ziel.wert : 0, relTol = l.ziel.typ === "ergebnis" ? l.ziel.relTol : 0;
  if (SCHWINGKREIS.spaltenFuer!(z0).map((s) => s.id).join() !== "C,f") fail(w, "Resonanz: Spalten sind nicht C und f");
  if (!SCHWINGKREIS.auswertungGilt!("f-C", z0) || SCHWINGKREIS.auswertungGilt!("T2-C", z0)) fail(w, "Resonanz: falsche Auswertung angeboten");
  if (SCHWINGKREIS.messen(SCHWINGKREIS.normalisiere({ ...z0, ablesen: 0 })).ok) fail(w, "Generator ohne Messauftrag liefert Messwerte");
  for (const vz of [-0.02, 0, 0.02]) {
    let t = leereTabelle();
    for (const C of [5e-7, 1e-6, 2e-6, 3e-6, 5e-6]) {
      // Maximum der Amplitude über das Raster des Reglers suchen
      let best = 100, max = 0;
      for (let f = 100; f <= 2000; f++) { const v = erzwungenAmplitude(normalisiere({ ...z0, C, fG: f })).verhaeltnis; if (v > max) { max = v; best = f; } }
      t = uebernehmen(SCHWINGKREIS, SCHWINGKREIS.normalisiere({ ...z0, C, fG: Math.round(best * (1 + vz)) }), t).tabelle;
    }
    const e = auswerten(aus, t).ergebnis;
    if ("fehler" in e) fail(w, `Resonanz: ${e.fehler}`);
    else if (Math.abs(e.wert / soll - 1) > relTol) fail(w, `Resonanz bei ${vz}: L weicht um ${((e.wert / soll - 1) * 100).toFixed(1)} % ab`);
  }
}

function spaltenTest(fail: Fail, w: string) {
  const t = (z: SimZustand) => (SCHWINGKREIS.spaltenFuer?.(z) ?? SCHWINGKREIS.spalten).find((s) => s.id === "T")!;
  if (t(START as unknown as SimZustand).modus === "ablesen") fail(w, "Ohne Ablesen (Standard) ist T schon eine Ablese-Spalte");
  if (normalisiere({}).ablesen !== 0) fail(w, "Standard von „ablesen“ ist nicht 0");
  for (const id of ABLESE_LEVEL) {
    const z = zustandVon(id);
    if (t(z).modus !== "ablesen") fail(w, `Level ${id}: T ist keine Ablese-Spalte`);
    if (!(level(id).setup.gesperrt ?? []).includes("ablesen")) fail(w, `Level ${id}: Regler „ablesen“ nicht gesperrt (das Kind könnte auf „wird eingetragen“ umstellen)`);
  }
  for (const l of SCHWING_LEVEL) if (!ABLESE_LEVEL.includes(l.id) && l.id !== "schwing-12-resonanz-c" && l.id !== "schwing-10-resonanz" && l.id !== FREQUENZ_LEVEL && zustandVon(l.id).ablesen !== 0) fail(w, `Level ${l.id}: Ablesen ist an`);
  // C und L bleiben automatisch, nur T wird abgelesen
  const z = zustandVon("schwing-7-messreihe");
  const spalten = SCHWINGKREIS.spaltenFuer!(z);
  if (spalten.filter((s) => s.modus === "ablesen").map((s) => s.id).join() !== "T") fail(w, "Ablese-Spalten sind nicht genau T");
  // der Regler ist versteckt
  const r = SCHWINGKREIS.regler.find((x) => x.id === "ablesen");
  if (!r || !r.versteckt) fail(w, "Regler „ablesen“ fehlt oder ist nicht versteckt");
  // Die Spalten ohne Ablesen sind dieselben Objekte wie immer (andere Aufgaben bleiben unverändert)
  if (SCHWINGKREIS.spaltenFuer!(normalisiere({})) !== SCHWINGKREIS.spalten) fail(w, "Ohne Ablesen liefert spaltenFuer nicht die ursprünglichen Spalten");
}

function toleranzTest(fail: Fail, w: string) {
  // Sollwert ist die wahre Periodendauer, Toleranz je Stufe; Stufe 2 hat die Obergrenze 2 % von T
  for (const zb of K.zeitbasen) for (const C of [5e-7, 1e-6, 2e-6, 5e-6, 1e-5]) {
    const z2 = normalisiere({ ...START, schwingen: true, C, zeitbasis: zb, ablesen: 2 });
    const z1 = normalisiere({ ...z2, ablesen: 1 });
    const m = SCHWINGKREIS.messen(z2);
    const T = periode(z2);
    if (!m.ok || !m.ablesen?.T || m.ablesen.T.soll !== T) { fail(w, `messen liefert nicht die wahre Periode als Sollwert (zb ${zb}, C ${C})`); continue; }
    const erwartet2 = Math.min(0.1 * zb, 0.02 * T);
    if (Math.abs(m.ablesen.T.tol - erwartet2) > 1e-15) fail(w, `Toleranz Stufe 2: ${m.ablesen.T.tol} statt ${erwartet2}`);
    if (Math.abs(ableseToleranz(z1) - 0.3 * zb) > 1e-15) fail(w, "Toleranz Stufe 1 ist nicht 0,3 Kästchen");
    if (m.ablesen.T.tol > 0.02 * T + 1e-15) fail(w, "Toleranz größer als 2 % von T");
  }
}

function uebernehmenTest(fail: Fail, w: string) {
  const z = zustandVon("schwing-5-induktivitaet");
  const T = periode(normalisiere(z));
  const tol = ableseToleranz(normalisiere(z));
  // Zeile wartet auf die Ablesung
  const e = uebernehmen(SCHWINGKREIS, z, leereTabelle());
  if (e.fehler || !e.zeile || offeneAblesungen(e.zeile).join() !== "T") { fail(w, `Übernehmen mit Ablesen: ${e.fehler ?? "Zeile ohne offene Ablesung"}`); return; }
  if ("T" in e.zeile.werte) fail(w, "Die Zeile enthält T schon vor der Ablesung");
  const ein = (x: number) => ablesungEintragen(SCHWINGKREIS, e.tabelle, e.zeile!, "T", x);
  if (!ein(T).urteil.ok || !ein(T + 0.99 * tol).urteil.ok || !ein(T - 0.99 * tol).urteil.ok) fail(w, "Ablesung innerhalb der Toleranz gilt nicht");
  if (ein(T + 1.5 * tol).urteil.ok || ein(T - 1.5 * tol).urteil.ok) fail(w, "Ablesung außerhalb der Toleranz gilt");
  if (ein(T).tabelle.zeilen[0]!.werte.T !== T) fail(w, "In der Tabelle steht nicht, was das Kind eingetragen hat");
  // Fehler der Art: zwei Perioden statt einer, falsche Einheit (µs statt ms), Zahl der Kästchen statt Zeit
  if (ein(2 * T).urteil.fehler !== "durchmesser") fail(w, `doppelte Periode: ${ein(2 * T).urteil.fehler}`);
  if (ein(T / 2).urteil.fehler !== "halb") fail(w, `halbe Periode: ${ein(T / 2).urteil.fehler}`);
  if (ein(T * 1000).urteil.fehler !== "einheit-gross") fail(w, `Einheit zu groß: ${ein(T * 1000).urteil.fehler}`);
  if (ein(T / 1000).urteil.fehler !== "einheit-klein") fail(w, `Einheit zu klein: ${ein(T / 1000).urteil.fehler}`);
  if (ein(Number.NaN).urteil.ok) fail(w, "NaN gilt");
  // Nie den Sollwert verraten
  const texte = [ein(2 * T), ein(T + 3 * tol), ein(T * 5), ein(T / 5)].map((x) => x.urteil.hinweis);
  const ms = (T * 1000).toFixed(3).replace(".", ",");
  for (const h of texte) if (h.includes(ms) || /\d{2,}/.test(h.replace(/[0-9]+(?= ?(zu|fach|mal))/g, ""))) fail(w, `Hinweis verrät Zahlen: ${h}`);
  // Mit Eingabe direkt: Zeile enthält die Eingabe
  const u = uebernehmen(SCHWINGKREIS, z, leereTabelle(), 30, undefined, { T: T + 0.5 * tol });
  if (u.fehler || u.zeile?.werte.T !== T + 0.5 * tol || u.offen) fail(w, `Übernehmen mit Eingabe: ${u.fehler ?? ""}`);
  // gleiche Einstellung noch einmal: nicht doppelt aufnehmen, auch wenn die abgelesene Periode vom Sollwert abweicht
  const doppelt = uebernehmen(SCHWINGKREIS, z, u.tabelle);
  if (!doppelt.fehler || !/steht schon/.test(doppelt.fehler)) fail(w, "Gleiche Einstellung zweimal übernommen (abgelesener Wert weicht vom Soll ab)");
  const anders = uebernehmen(SCHWINGKREIS, { ...z, C: 2e-6 }, u.tabelle);
  if (anders.fehler) fail(w, `Andere Kapazität wird abgelehnt: ${anders.fehler}`);
  // ohne Ablesen: wie immer, T steht in der Zeile (drei Stellen), doppelt wie bisher
  const alt = uebernehmen(SCHWINGKREIS, normalisiere({ ...START, schwingen: true, C: 2e-6 }), leereTabelle());
  if (alt.offen || typeof alt.zeile?.werte.T !== "number") fail(w, "Ohne Ablesen trägt „Messwert übernehmen“ T nicht ein");
  else if (!uebernehmen(SCHWINGKREIS, normalisiere({ ...START, schwingen: true, C: 2e-6 }), alt.tabelle).fehler) fail(w, "Ohne Ablesen: gleiche Einstellung zweimal übernommen");
}

/** Reihe aus Kapazitäten bei der Spule des Levels; jede Ablesung um `vz` · Toleranz daneben (vz: +1, −1, oder 0 = abwechselnd) */
function reihe(id: string, cs: number[], vz: number, teil: Partial<SimZustand> = {}): Messtabelle {
  let t = leereTabelle();
  cs.forEach((C, i) => {
    const z = zustandVon(id, { C, ...teil });
    const T = periode(normalisiere(z));
    const ein = T + (vz === 0 ? (i % 2 ? 1 : -1) : vz) * ableseToleranz(normalisiere(z));
    t = uebernehmen(SCHWINGKREIS, z, t, 30, undefined, { T: ein }).tabelle;
  });
  return t;
}

function worstCaseTest(fail: Fail, w: string) {
  const id = "schwing-5-induktivitaet";
  const l = level(id);
  const relTol = l.ziel.typ === "ergebnis" ? l.ziel.relTol : 0;
  const soll = l.ziel.typ === "ergebnis" ? l.ziel.wert : 0;
  const cs = (l.musterloesung.messreihe ?? []).map((x) => x.C as number);
  const mengen: number[][] = [cs, [5e-7, 1e-6, 1.5e-6, 2e-6, 3e-6], [1e-6, 2e-6, 3e-6, 4e-6, 5e-6], [5e-7, 1e-5, 2e-6, 4e-6, 7e-6, 1e-6]];
  for (const aus of ["T2-C", "T-sqrtC"]) {
    const a = SCHWINGKREIS.auswertungen.find((x) => x.id === aus)!;
    for (const zb of K.zeitbasen) for (const C of mengen) for (const vz of [1, -1, 0]) {
      const lauf = auswerten(a, reihe(id, C, vz, { zeitbasis: zb }));
      if ("fehler" in lauf.ergebnis) { fail(w, `Worst-Case ${aus}: ${lauf.ergebnis.fehler}`); continue; }
      const abw = Math.abs(lauf.ergebnis.wert / soll - 1);
      if (abw > relTol) fail(w, `Level ${id}, ${aus}: Worst-Case (Ablesungen ${vz === 0 ? "abwechselnd" : vz > 0 ? "alle zu groß" : "alle zu klein"}, Zeitbasis ${zb * 1000} ms) weicht um ${(abw * 100).toFixed(1)} % ab, erlaubt sind ${relTol * 100} %`);
    }
  }
  // auch bei anderer Spule (Windungen, Kern) bleibt der relative Fehler gleich
  for (const [n, kern] of [[500, false], [2000, true], [250, true]] as const) {
    const lauf = auswerten(SCHWINGKREIS.auswertungen[0]!, reihe(id, cs, 1, { n, kern }));
    const L = periode(normalisiere({ ...zustandVon(id), n, kern, C: 1e-6, R: 0 })) ** 2 / (4 * Math.PI ** 2 * 1e-6);
    if ("fehler" in lauf.ergebnis) { fail(w, `Worst-Case n=${n}: ${lauf.ergebnis.fehler}`); continue; }
    if (Math.abs(lauf.ergebnis.wert / L - 1) > relTol) fail(w, `Worst-Case bei n = ${n}, Kern ${kern}: L weicht um ${((lauf.ergebnis.wert / L - 1) * 100).toFixed(1)} % ab`);
  }
  // Das Level lässt sich mit sauberem Ablesen (Musterlösung als Eingabe) lösen
  const lauf = auswerten(SCHWINGKREIS.auswertungen[0]!, reihe(id, cs, 0.0001));
  if ("fehler" in lauf.ergebnis) fail(w, `Ergebnis-Level mit sauberem Ablesen: ${lauf.ergebnis.fehler}`);
  else if (!pruefeLevel(l, SCHWINGKREIS, { ergebnis: lauf.ergebnis.wert, tabelle: reihe(id, cs, 0.0001) }).ok) fail(w, "Ergebnis-Level mit sauberem Ablesen gilt nicht");
}

function reihenTest(fail: Fail, w: string) {
  // schwing-7: Kontrollreihe zählt nur abgelesene Zeilen
  const l = level("schwing-7-messreihe");
  const z0 = zustandVon("schwing-7-messreihe", { R: 0 });
  const lies = (cs: number[], eintragen: boolean, teil: Partial<SimZustand> = {}): Messtabelle => {
    let t = leereTabelle();
    for (const C of cs) {
      const z = SCHWINGKREIS.normalisiere({ ...z0, C, ...teil });
      const T = periode(normalisiere(z));
      t = uebernehmen(SCHWINGKREIS, z, t, 30, undefined, eintragen ? { T } : undefined).tabelle;
    }
    return t;
  };
  const gut = [5e-7, 1e-6, 2e-6, 4e-6, 6e-6, 1e-5];
  if (!pruefeKontrollreihe(l, SCHWINGKREIS, lies(gut, true)).ok) fail(w, "Kontrollreihe: richtige abgelesene Reihe gilt nicht");
  if (pruefeKontrollreihe(l, SCHWINGKREIS, lies(gut, false)).ok) fail(w, "Kontrollreihe: nicht abgelesene Zeilen zählen");
  if (pruefeKontrollreihe(l, SCHWINGKREIS, lies(gut.slice(0, 5), true)).ok) fail(w, "Kontrollreihe: fünf Zeilen genügen");
  const gemischt = (() => {
    let t = lies(gut.slice(0, 3), true);
    for (const C of gut.slice(3)) t = uebernehmen(SCHWINGKREIS, SCHWINGKREIS.normalisiere({ ...z0, C, n: 500 }), t, 30, undefined, { T: periode(normalisiere({ ...z0, C, n: 500 })) }).tabelle;
    return t;
  })();
  const p = pruefeKontrollreihe(l, SCHWINGKREIS, gemischt);
  if (p.ok || !/verändert/.test(p.meldung)) fail(w, `Kontrollreihe mit wechselnder Spule: ${p.meldung}`);
  // mit Widerstand (Start 20 Ω) wird nicht gemessen, solange die Dämpfung die Thomson-Messung verfälscht: das bleibt wie bisher
  const mitR = uebernehmen(SCHWINGKREIS, zustandVon("schwing-7-messreihe", { R: 1000 }), leereTabelle());
  if (!mitR.fehler) fail(w, "Messen bei sehr großem Widerstand wird nicht verweigert");
  // Einstieg: drei abgelesene Periodendauern genügen, nicht abgelesene zählen nicht
  const u = level("schwing-11-oszilloskop-ablesen");
  const zu = zustandVon("schwing-11-oszilloskop-ablesen");
  let t = leereTabelle(), t2 = leereTabelle();
  for (const C of [5e-7, 1e-6, 2e-6]) {
    const z = SCHWINGKREIS.normalisiere({ ...zu, C });
    t = uebernehmen(SCHWINGKREIS, z, t, 30, undefined, { T: periode(normalisiere(z)) }).tabelle;
    t2 = uebernehmen(SCHWINGKREIS, z, t2).tabelle;
  }
  if (!pruefeMessreihe(u, t).ok) fail(w, "Einstieg: drei abgelesene Perioden gelten nicht");
  if (pruefeMessreihe(u, t2).ok) fail(w, "Einstieg: nicht abgelesene Zeilen zählen");
  if (pruefeLevel(u, SCHWINGKREIS, { tabelle: t }).ok !== true) fail(w, "Einstieg: pruefeLevel");
  // alle Kapazitäten des Einstiegs liegen in einem lesbaren Bereich: mindestens ein ganzes Maximum-zu-Maximum im Fenster
  for (let C = 5e-7; C <= 5e-6 + 1e-12; C += 1e-7) {
    const z = normalisiere({ ...zu, C });
    const T = periode(z);
    if (T > K.kaesten * z.zeitbasis || T / z.zeitbasis < 1.5) fail(w, `Einstieg: Periode bei C = ${C} passt nicht ins Bild (${(T / z.zeitbasis).toFixed(2)} Kästchen)`);
    if (T < 3e-4 || T > 1.4e-3) fail(w, `Einstieg: Periode bei C = ${C} liegt außerhalb des Zielbereichs`);
  }
}

function standbildTest(fail: Fail, w: string) {
  // Maxima von U_C: bei 0, T, 2T … ; dort ist die Kurve ein lokales Maximum (auch gedämpft), bei halben Perioden ein Minimum
  for (const R of [0, 20, 80]) for (const zb of [1e-4, 5e-4, 2e-3]) {
    const z = normalisiere({ ...START, schwingen: true, C: 2e-6, R, zeitbasis: zb });
    const T = periode(z);
    const max = maximaInKaesten(z);
    if (max.length < 1 || max[0] !== 0) { fail(w, `Maxima beginnen nicht bei 0 (R ${R}, zb ${zb})`); continue; }
    for (const x of max.slice(0, 5)) {
      const t = x * zb;
      const h = T / 200;
      const f0 = standbildKurve(z, t).uC;
      if (t > 0 && (standbildKurve(z, t - h).uC > f0 + 1e-12 || standbildKurve(z, t + h).uC > f0 + 1e-12)) fail(w, `Maximum bei ${x} Kästchen ist keins (R ${R}, zb ${zb})`);
    }
    if (Math.abs((max[1] ?? NaN) - T / zb) > 1e-9 && max.length > 1) fail(w, "Abstand der Maxima ist nicht T");
    // die Kurve passt in die acht Kästchen des Schirms (höchstens drei Kästchen Ausschlag)
    const vk = voltProKasten(z);
    if (z.U0 / vk > 3 + 1e-9) fail(w, "Spannungskurve schlägt mehr als drei Kästchen aus");
  }
  // Ohne Schwingung (aperiodisch) gibt es keine Maxima
  if (maximaInKaesten(normalisiere({ ...START, R: 1000, C: 1e-7, schwingen: true })).length !== 0 && Number.isFinite(periode(normalisiere({ ...START, R: 1000, C: 1e-7, schwingen: true })))) fail(w, "Maxima trotz aperiodischem Fall");
  // Start der Ablese-Level: mehrere Perioden sichtbar
  for (const id of ["schwing-5-induktivitaet", "schwing-7-messreihe"]) {
    const z = normalisiere(zustandVon(id, { R: 0 }));
    if (kennzahlen(z).perioden as number < 2) fail(w, `Level ${id}: im Startbild sind weniger als zwei Perioden zu sehen`);
  }
}

function textTest(fail: Fail, w: string) {
  const texte: string[] = [];
  for (const id of [...ABLESE_LEVEL, FREQUENZ_LEVEL]) {
    const l = level(id);
    texte.push(l.aufgabe ?? "", l.lernziel ?? "", l.kriterien ?? "", ...l.tipps, l.fragen?.vorher ?? "", l.fragen?.nachher ?? "", l.verstaendnis?.frage ?? "", ...(l.verstaendnis?.optionen ?? []), l.verstaendnis?.erklaerung ?? "");
    const z = l.ziel;
    if (z.typ === "kontrollreihe" || z.typ === "messreihe") texte.push(z.beschreibung);
  }
  for (const t of texte) {
    const ohne = t.replace(/\$[^$]*\$/g, "");
    if (/[—–]/.test(t) || / - /.test(ohne)) fail(w, `Gedankenstrich im Text: ${t}`);
    if (/"/.test(t)) fail(w, `gerades Anführungszeichen im Text: ${t}`);
  }
  // Ziel-Beschreibungen ohne Formeln (sie erscheinen als reiner Text in der Rückmeldung)
  for (const id of ABLESE_LEVEL) { const z = level(id).ziel; if ((z.typ === "kontrollreihe" || z.typ === "messreihe") && /\$/.test(z.beschreibung)) fail(w, `Level ${id}: Ziel-Beschreibung mit Formel`); }
  const ids = SCHWING_LEVEL.map((l) => l.id);
  for (const alt of ["schwing-1-ausloesen", "schwing-2-vorhersage-c", "schwing-3-periode", "schwing-4-energie", "schwing-5-induktivitaet", "schwing-6-analogie", "schwing-7-messreihe", "schwing-8-daempfung", "schwing-9-fehlersuche", "schwing-10-resonanz"]) if (!ids.includes(alt)) fail(w, `Level-id ${alt} fehlt`);
  if (new Set(ids).size !== ids.length) fail(w, "Level-ids doppelt");
}
