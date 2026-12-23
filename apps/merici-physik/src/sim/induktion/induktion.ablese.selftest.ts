// Selbsttest „Ablesen“ im Induktions-Kurs: |U_ind| als Ablese-Spalte (Sollwert, Toleranz, Raster des Oszilloskops), Worst-Case für B (ind-3), Kontrollreihe und Übung
// mit abgelesenen Werten, Standard ohne Ablesen unverändert, Texte ohne Gedankenstriche.
// Einbinden: `runInduktionAbleseSelftest(fail)` in sim.selftest.ts oder schaltung.selftest.ts aufrufen (noch nicht eingehängt).
import { renderMath } from "@schule/luecken/src/content/math";
import { tolFuer } from "../kern/ablese";
import { levelStart, pruefeKontrollreihe, pruefeLevel, pruefeMessreihe } from "../kern/kurs";
import { ablesungEintragen, auswerten, leereTabelle, offeneAblesungen, uebernehmen } from "../kern/messtabelle";
import type { Messtabelle, SimZustand } from "../kern/typen";
import { RASTER, folgeAb, plateauKaestchen, spannungJeKaestchen, spur, teilSpannung, toleranzU, zeitJeKaestchen } from "./ablese";
import { INDUKTION } from "./def";
import { INDUKTION_LEVEL, MAGNET_X } from "./kurs";
import { K, START, ablesen, dauer, normalisiere, plateauSpannung } from "./physik";

type Fail = (where: string, message: string) => void;

const IDS_ABLESEN = ["ind-3-flussdichte", "ind-5-kontrollreihe-v", "ind-6-ablesen-ueben"];
const level = (id: string) => INDUKTION_LEVEL.find((l) => l.id === id)!;
const zustandVon = (id: string, teil: Partial<SimZustand> = {}) => INDUKTION.normalisiere({ ...levelStart(INDUKTION, level(id)), ...teil });

export function runInduktionAbleseSelftest(fail: Fail) {
  const w = "Induktions-Kurs Ablesen";
  spaltenTest(fail, w);
  rasterTest(fail, w);
  eintragenTest(fail, w);
  worstCaseTest(fail, w);
  reihenTest(fail, w);
  textTest(fail, w);
}

function spaltenTest(fail: Fail, w: string) {
  const u = (z: SimZustand) => (INDUKTION.spaltenFuer?.(z) ?? INDUKTION.spalten).find((s) => s.id === "U")!;
  if (u(START as unknown as SimZustand).modus === "ablesen") fail(w, "Ohne Ablesen (Standard) ist U schon eine Ablese-Spalte");
  for (const id of IDS_ABLESEN) {
    const z = zustandVon(id);
    if (u(z).modus !== "ablesen") fail(w, `Level ${id}: |U| ist keine Ablese-Spalte`);
    if (!(level(id).setup.gesperrt ?? []).includes("ablesen")) fail(w, `Level ${id}: Regler „ablesen“ nicht gesperrt (das Kind könnte auf „wird eingetragen“ umstellen)`);
    if (!level(id).setup.werkzeuge?.includes("diagramme")) fail(w, `Level ${id}: ohne Diagramme gibt es kein Oszilloskopbild`);
    if (!level(id).setup.werkzeuge?.includes("tabelle")) fail(w, `Level ${id}: ohne Tabelle`);
    if (z.versuch !== 0) fail(w, `Level ${id}: Ablesen nur im Versuch Leiterschleife`);
  }
  for (const l of INDUKTION_LEVEL) if (!IDS_ABLESEN.includes(l.id) && zustandVon(l.id).ablesen !== 0) fail(w, `Level ${l.id}: Ablesen ist an`);
  for (const s of INDUKTION.spaltenFuer!(zustandVon("ind-3-flussdichte"))) if (s.id !== "U" && s.modus === "ablesen") fail(w, `Spalte ${s.id} ist Ablese-Spalte`);
  // Standard: Messen wie immer (Fingerabdruck der Aufgaben bleibt), keine Ablese-Angaben, Zeitpunkt zählt
  const z0 = normalisiere({ v: 0.08 });
  const alt = INDUKTION.messen(z0);
  if (!alt.ok || alt.ablesen || alt.werte.U !== ablesen(z0.N * z0.B * K.b * z0.v)) fail(w, "Ohne Ablesen liefert messen etwas anderes als vorher");
  if (INDUKTION.messen(z0, 0).ok) fail(w, "Ohne Ablesen darf „Messwert übernehmen“ ohne Spannung nicht gehen");
  const e = uebernehmen(INDUKTION, z0, leereTabelle(), 30, 1);
  if (e.offen || typeof e.zeile?.werte.U !== "number") fail(w, "Ohne Ablesen trägt „Messwert übernehmen“ |U| nicht ein");
  const r = INDUKTION.regler.find((x) => x.id === "ablesen");
  if (!r || !r.versteckt) fail(w, "Regler „ablesen“ fehlt oder ist nicht versteckt");
  // Andere Versuche bleiben ohne Messtabelle, auch mit gesetztem Ablesen
  if (INDUKTION.messen(normalisiere({ versuch: 2, ablesen: 2 })).ok) fail(w, "Generator darf nicht gemessen werden");
}

function rasterTest(fail: Fail, w: string) {
  let n = 0, kleinster = Infinity;
  for (const N of K.windungenSchleife) for (let B = 0.1; B <= 1.0001; B += 0.05) for (const magnet of [0, 1]) for (let v = 0.01; v <= 0.2001; v += 0.01) {
    const z = normalisiere({ versuch: 0, N, B, magnet, v, ablesen: 2 });
    const U = plateauSpannung(normalisiere(z)), vd = spannungJeKaestchen(z), td = zeitJeKaestchen(z);
    n++;
    const k = U / vd;
    if (k > RASTER.plateauMax * (1 + 1e-9)) { fail(w, `Spur zu hoch: ${k} Kästchen (N ${N}, B ${B}, v ${v})`); return; }
    if (U / folgeVorher(vd) <= RASTER.plateauMax * (1 - 1e-9)) { fail(w, `Nicht die kleinste Spannung je Kästchen (N ${N}, B ${B}, v ${v})`); return; }
    kleinster = Math.min(kleinster, k);
    if (10 * td < dauer(z) * (1 - 1e-9) || td < dauer(z) / 10 * (1 - 1e-9)) { fail(w, "Zeit je Kästchen passt nicht zum Durchlauf"); return; }
    if (Math.abs(plateauKaestchen(z) - k) > 1e-12) { fail(w, "plateauKaestchen"); return; }
    // Toleranz: Stufe 1 zwei kleine Teile (Fünftel Kästchen), Stufe 2 ein halber
    const t1 = toleranzU({ ...z, ablesen: 1 }), t2 = toleranzU({ ...z, ablesen: 2 });
    if (Math.abs(t1 - 2 * vd / RASTER.teile) > 1e-12 * vd || Math.abs(t2 - vd / RASTER.teile / 2) > 1e-12 * vd || tolFuer(teilSpannung(z), "erhoeht") !== t2) { fail(w, "Toleranz nicht ein beziehungsweise ein halber kleiner Teil"); return; }
    // Spur: beim Eintauchen genau das flache Stück (negativ), beim Austauchen dasselbe positiv, davor und dazwischen null
    if (n % 37 === 0) {
      const sp = spur(z);
      const tiefe = Math.min(...sp.map((p) => p[1])), hoehe = Math.max(...sp.map((p) => p[1]));
      if (Math.abs(tiefe + k) > 1e-9 || Math.abs(hoehe - k) > 1e-9) { fail(w, "Spur hat nicht die Höhe des flachen Stücks"); return; }
      if (Math.abs(sp[0]![1]) > 1e-12 || Math.abs(sp[sp.length - 1]![1]) > 1e-12) { fail(w, "Spur beginnt oder endet nicht bei null"); return; }
      if (sp[sp.length - 1]![0] > 10 * td * (1 + 1e-9)) { fail(w, "Spur reicht über das Raster hinaus"); return; }
      // Das flache Stück ist wirklich flach: mindestens ein Fünftel der Zeit auf einer Höhe
      const flach = sp.filter((p) => Math.abs(p[1] + k) < 1e-9).length;
      if (flach < 30) { fail(w, `Zu wenige Punkte auf dem flachen Stück (${flach})`); return; }
    }
  }
  if (n < 1000) fail(w, `Rastertest: nur ${n} Zustände`);
  // Die Kurve liegt nie flacher als 1,4 Kästchen (sonst wird die Ablesung relativ zu grob: ein halber kleiner Teil = 0,1 Kästchen, also höchstens 7 %)
  if (kleinster < 1.4) fail(w, `Flaches Stück nur ${kleinster.toFixed(2)} Kästchen hoch`);
  if (folgeAb(0.34) !== 0.5 || folgeAb(0.5) !== 0.5 || folgeAb(0.51) !== 1 || folgeAb(1.5) !== 2 || folgeAb(3) !== 5 || folgeAb(5.1) !== 10) fail(w, "folgeAb liefert nicht 1, 2, 5 mal Zehnerpotenz");
}

/** vorhergehender Wert der 1-2-5-Folge */
function folgeVorher(v: number): number {
  const e = Math.floor(Math.log10(v * (1 + 1e-9)));
  const f = Math.round(v / 10 ** e);
  return Number((f === 1 ? 5 * 10 ** (e - 1) : f === 2 ? 10 ** e : 2 * 10 ** e).toPrecision(12));
}

function eintragenTest(fail: Fail, w: string) {
  const z = zustandVon("ind-6-ablesen-ueben", { v: 0.08 });
  const m = INDUKTION.messen(z);
  if (!m.ok || !m.ablesen?.U || m.ablesen.U.soll !== plateauSpannung(normalisiere(z))) { fail(w, "messen liefert nicht die wahre Spannung als Sollwert"); return; }
  const e = uebernehmen(INDUKTION, z, leereTabelle());
  if (e.fehler || !e.zeile || offeneAblesungen(e.zeile).join() !== "U") { fail(w, `Übernehmen mit Ablesen: ${e.fehler ?? "Zeile ohne offene Ablesung"}`); return; }
  // Übernehmen gelingt zu jedem Zeitpunkt (das Kind liest die ganze Kurve), auch ohne Spannung im Moment
  const frueh = uebernehmen(INDUKTION, z, leereTabelle(), 30, 0);
  if (frueh.fehler || !frueh.zeile) fail(w, `Übernehmen vor dem Eintauchen: ${frueh.fehler}`);
  const soll = m.ablesen.U.soll, tol = m.ablesen.U.tol;
  const tr = (x: number) => ablesungEintragen(INDUKTION, e.tabelle, e.zeile!, "U", x).urteil;
  if (!tr(soll + 0.9 * tol).ok || !tr(soll - 0.9 * tol).ok) fail(w, "Ablesung innerhalb der Toleranz gilt nicht");
  if (tr(soll + 1.5 * tol).ok || tr(soll - 1.5 * tol).ok) fail(w, "Ablesung außerhalb der Toleranz gilt");
  const zehn = tr(soll * 10);
  if (zehn.ok || zehn.fehler !== "einheit-gross") fail(w, `Faktor 10 wird nicht als Einheitenfehler gemeldet: ${zehn.fehler}`);
  if (tr(-soll).ok) fail(w, "Das Vorzeichen des Betrags wird nicht beanstandet");
  // Rückmeldungen verraten den Sollwert nicht
  const mV = soll * 1000;
  const zahlen = [mV, soll].flatMap((v) => [String(Number(v.toPrecision(3))).replace(".", ","), String(Number(v.toPrecision(3)))]);
  for (const x of [soll * 1.1, soll * 3, soll * 10, soll / 2, soll * 2, -soll]) {
    const h = tr(x).hinweis;
    for (const s of zahlen) if (s.length >= 3 && h.includes(s)) fail(w, `Rückmeldung verrät den Wert: ${h}`);
  }
}

/** Reihe zu den Zuständen `zs`; jede Ablesung um `vz` mal Toleranz daneben (+1, −1, oder 0 = abwechselnd) */
function reihe(zs: Partial<SimZustand>[], basis: SimZustand, vz: number): Messtabelle {
  let t = leereTabelle();
  zs.forEach((teil, i) => {
    const z = INDUKTION.normalisiere({ ...basis, ...teil });
    const m = INDUKTION.messen(z);
    if (!m.ok || !m.ablesen) return;
    const ein = m.ablesen.U.soll + (vz === 0 ? (i % 2 ? 1 : -1) : vz) * m.ablesen.U.tol;
    t = uebernehmen(INDUKTION, z, t, 30, undefined, { U: ein }).tabelle;
  });
  return t;
}

function worstCaseTest(fail: Fail, w: string) {
  // ind-3: B aus der Steigung, jede Ablesung um genau die Toleranz daneben (alle zu groß, alle zu klein, abwechselnd)
  const l = level("ind-3-flussdichte");
  const relTol = l.ziel.typ === "ergebnis" ? l.ziel.relTol : 0;
  const a = INDUKTION.auswertungen.find((x) => x.id === "U-v")!;
  const basis = zustandVon("ind-3-flussdichte");
  const muster = (l.musterloesung.messreihe ?? []) as Partial<SimZustand>[];
  let schlimmster = 0;
  for (const vz of [1, -1, 0]) {
    const lauf = auswerten(a, reihe(muster, basis, vz));
    if ("fehler" in lauf.ergebnis) { fail(w, `ind-3: Worst-Case-Auswertung: ${lauf.ergebnis.fehler}`); continue; }
    const abw = Math.abs(lauf.ergebnis.wert / MAGNET_X - 1);
    schlimmster = Math.max(schlimmster, abw);
    if (abw > relTol) fail(w, `ind-3: Worst-Case (Ablesungen ${vz === 0 ? "abwechselnd" : vz > 0 ? "alle zu groß" : "alle zu klein"}) weicht um ${(abw * 100).toFixed(1)} % ab, erlaubt sind ${relTol * 100} %`);
  }
  // Freie Wahl des Kindes: Windungszahl und Geschwindigkeiten sind frei. Auch dort bleibt der schlechteste Fall unter der Toleranz.
  const reihen = [[0.02, 0.04, 0.06, 0.08, 0.1, 0.12], [0.01, 0.03, 0.05, 0.07, 0.09], [0.05, 0.08, 0.11, 0.14, 0.17, 0.2], [0.02, 0.05, 0.1, 0.15, 0.2], [0.01, 0.02, 0.03, 0.04, 0.05]];
  for (const N of K.windungenSchleife) for (const vs of reihen) for (const vz of [1, -1, 0]) {
    const lauf = auswerten(a, reihe(vs.map((v) => ({ v })), { ...basis, N }, vz));
    if ("fehler" in lauf.ergebnis) { fail(w, `ind-3 (N ${N}): ${lauf.ergebnis.fehler}`); continue; }
    const abw = Math.abs(lauf.ergebnis.wert / MAGNET_X - 1);
    schlimmster = Math.max(schlimmster, abw);
    if (abw > relTol) fail(w, `ind-3: Worst-Case bei N = ${N}, Geschwindigkeiten ${vs.join("/")} (Vorzeichen ${vz}) weicht um ${(abw * 100).toFixed(1)} % ab, erlaubt sind ${relTol * 100} %`);
  }
  if (!(schlimmster > 0)) fail(w, "Worst-Case-Test hat nichts bewegt");
}

function reihenTest(fail: Fail, w: string) {
  // ind-5 (Kontrollreihe): abgelesene Reihe gilt, nur übernommene nicht, wechselnde Windungszahl nennt den Grund
  const l5 = level("ind-5-kontrollreihe-v");
  const z5 = zustandVon("ind-5-kontrollreihe-v");
  const lies = (zs: Partial<SimZustand>[], eintragen: boolean): Messtabelle => {
    let t = leereTabelle();
    for (const teil of zs) {
      const z = INDUKTION.normalisiere({ ...z5, ...teil });
      t = uebernehmen(INDUKTION, z, t, 30, undefined, eintragen ? { U: plateauSpannung(normalisiere(z)) } : undefined).tabelle;
    }
    return t;
  };
  const gut = [0.02, 0.05, 0.08, 0.11, 0.14].map((v) => ({ v }));
  if (!pruefeKontrollreihe(l5, INDUKTION, lies(gut, true)).ok) fail(w, "ind-5: richtig abgelesene Reihe gilt nicht");
  if (pruefeKontrollreihe(l5, INDUKTION, lies(gut, false)).ok) fail(w, "ind-5: nicht abgelesene Zeilen zählen");
  const gemischt = lies([{ v: 0.02 }, { v: 0.05 }, { v: 0.08, N: 2 }, { v: 0.11, N: 2 }, { v: 0.14, N: 8 }], true);
  const p = pruefeKontrollreihe(l5, INDUKTION, gemischt);
  if (p.ok || !/Windung|N/.test(p.meldung)) fail(w, `ind-5: wechselnde Windungszahl: ${p.meldung}`);
  // ind-3 (Ergebnis): Zeilen ohne Ablesung gehen nicht in die Auswertung ein
  const a = INDUKTION.auswertungen.find((x) => x.id === "U-v")!;
  let offen = leereTabelle();
  for (const v of [0.02, 0.04, 0.06, 0.08, 0.1]) offen = uebernehmen(INDUKTION, zustandVon("ind-3-flussdichte", { v }), offen).tabelle;
  if (!("fehler" in auswerten(a, offen).ergebnis)) fail(w, "ind-3: Auswertung rechnet mit nicht abgelesenen Zeilen");
  // ind-6 (Übung): drei abgelesene Spannungen genügen, nicht abgelesene zählen nicht
  const u = level("ind-6-ablesen-ueben");
  const zu = zustandVon("ind-6-ablesen-ueben");
  let t = leereTabelle(), t2 = leereTabelle();
  for (const v of [0.04, 0.08, 0.12]) {
    const z = INDUKTION.normalisiere({ ...zu, v });
    t = uebernehmen(INDUKTION, z, t, 30, undefined, { U: plateauSpannung(normalisiere(z)) }).tabelle;
    t2 = uebernehmen(INDUKTION, z, t2).tabelle;
  }
  if (!pruefeMessreihe(u, t).ok) fail(w, "Ablesen üben: drei abgelesene Spannungen gelten nicht");
  if (pruefeMessreihe(u, t2).ok) fail(w, "Ablesen üben: nicht abgelesene Zeilen zählen");
  if (pruefeLevel(u, INDUKTION, { tabelle: t }).ok !== true) fail(w, "Ablesen üben: pruefeLevel");
}

function textTest(fail: Fail, w: string) {
  const texte: string[] = [];
  for (const l of INDUKTION_LEVEL) {
    texte.push(l.aufgabe ?? "", l.lernziel ?? "", l.kriterien ?? "", ...l.tipps, l.verstaendnis?.frage ?? "", ...(l.verstaendnis?.optionen ?? []), l.verstaendnis?.erklaerung ?? "");
    const z = l.ziel;
    if (z.typ === "kontrollreihe" || z.typ === "messreihe") texte.push(z.beschreibung);
  }
  for (const r of INDUKTION.regler) texte.push(r.name, ...(r.optionen ?? []).map((o) => o.name));
  for (const t of texte) {
    const ohne = t.replace(/\$[^$]*\$/g, "");
    if (/[—–]/.test(t) || / - /.test(ohne)) fail(w, `Gedankenstrich im Text: ${t}`);
    if (/"/.test(t)) fail(w, `gerades Anführungszeichen im Text: ${t}`);
  }
  // Formeln: jede lässt sich setzen, kein verlorener Backslash (Steuerzeichen wie \f oder \t im Text)
  const formeln = [
    ...texte, ...INDUKTION.auswertungen.flatMap((a) => [a.titel, a.hinweis ?? ""]), ...(INDUKTION.daten?.absaetze ?? []),
    ...INDUKTION_LEVEL.flatMap((l) => (l.ziel.typ === "vorhersage" ? (l.ziel.begruendung.rueckmeldungen ?? []).map((x) => x ?? "") : [])),
  ];
  for (const t of formeln) {
    if (/[\x00-\x09\x0b-\x1f]/.test(t)) fail(w, `Steuerzeichen im Text (einfacher Backslash?): ${t}`);
    if ((t.match(/\$/g)?.length ?? 0) % 2) fail(w, `ungerade Zahl von $: ${t}`);
    for (const m of t.matchAll(/\$([^$]+)\$/g)) {
      try { renderMath(m[1]!, { throwOnError: true }); } catch { fail(w, `Formel lässt sich nicht setzen: ${m[1]}`); }
    }
  }
  // Level-ids bleiben (Fortschritt hängt daran), neue sind eindeutig
  const ids = INDUKTION_LEVEL.map((l) => l.id);
  for (const alt of ["ind-3-flussdichte", "ind-4-generator", "ind-5-kontrollreihe-v", "ind-phi-vorhersage", "ind-windungen", "ind-geschwindigkeit", "ind-lenz-vorhersage", "ind-lenz-fehlersuche", "ind-selbst-kern", "ind-selbst-tau"]) if (!ids.includes(alt)) fail(w, `Level-id ${alt} fehlt`);
  if (new Set(ids).size !== ids.length || !ids.includes("ind-6-ablesen-ueben")) fail(w, "Level-ids doppelt oder neues Level fehlt");
}
