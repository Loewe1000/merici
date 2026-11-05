// Selbsttest „Ablesen am RC-Kreis“: I wird am Strommesser (Zeigerinstrument mit selbstgewähltem Messbereich) abgelesen. Geprüft werden Spalten und Sperren der Level,
// Messbereich und Teilung des Geräts, Sollwert und Toleranz, Rückmeldung, Worst-Case für das Ergebnis-Level (τ innerhalb von relTol bei allen 2^n Kombinationen von
// ±Toleranz), Messreihe und Einstieg mit abgelesenen Werten, Statuszeile ohne τ und Texte ohne Gedankenstriche.
// Einbinden: `runRcAbleseSelftest(fail)` aufrufen (nicht in sim.selftest.ts eingehängt).
import { levelStart, pruefeLevel, pruefeMessreihe } from "../kern/kurs";
import { ablesungEintragen, auswerten, leereTabelle, offeneAblesungen, uebernehmen } from "../kern/messtabelle";
import type { Messtabelle, SimZustand } from "../kern/typen";
import { KLEINSTER_BEREICH, ableseToleranzA, messbereich, skalaStriche, teilstrich } from "./ablese";
import { RC_KREIS, statusText } from "./def";
import { RC_LEVEL } from "./kurs";
import { START, laufDauer, normalisiere, strom } from "./physik";

type Fail = (where: string, message: string) => void;

const level = (id: string) => RC_LEVEL.find((l) => l.id === id)!;
const zustandVon = (id: string, teil: Partial<SimZustand> = {}) => RC_KREIS.normalisiere({ ...levelStart(RC_KREIS, level(id)), ...teil });
const ABLESE_LEVEL = ["rc-3-messreihe", "rc-5-tau-aus-ln", "rc-6-messgeraet-ablesen"];

export function runRcAbleseSelftest(fail: Fail) {
  const w = "RC-Ablesen";
  spaltenTest(fail, w);
  geraetTest(fail, w);
  uebernehmenTest(fail, w);
  worstCaseTest(fail, w);
  reihenTest(fail, w);
  textTest(fail, w);
}

function spaltenTest(fail: Fail, w: string) {
  const sp = (z: SimZustand) => RC_KREIS.spaltenFuer?.(z) ?? RC_KREIS.spalten;
  if (sp(START as unknown as SimZustand).some((s) => s.modus === "ablesen")) fail(w, "Ohne Ablesen (Standard) ist schon eine Spalte eine Ablese-Spalte");
  if (normalisiere({}).ablesen !== 0) fail(w, "Standard von „ablesen“ ist nicht 0");
  if (RC_KREIS.spaltenFuer!(normalisiere({})) !== RC_KREIS.spalten) fail(w, "Ohne Ablesen liefert spaltenFuer nicht die ursprünglichen Spalten");
  for (const id of ABLESE_LEVEL) {
    const z = zustandVon(id);
    const s = sp(z);
    if (s.filter((x) => x.modus === "ablesen").map((x) => x.id).join() !== "I") fail(w, `Level ${id}: Ablese-Spalten sind nicht genau I`);
    if (s.some((x) => x.id === "U")) fail(w, `Level ${id}: U steht in der Tabelle (verriete I)`);
    if (!s.some((x) => x.id === "t")) fail(w, `Level ${id}: t fehlt`);
    if (!(level(id).setup.gesperrt ?? []).includes("ablesen")) fail(w, `Level ${id}: Regler „ablesen“ nicht gesperrt (das Kind könnte auf „wird eingetragen“ umstellen)`);
  }
  for (const l of RC_LEVEL) if (!ABLESE_LEVEL.includes(l.id) && zustandVon(l.id).ablesen !== 0) fail(w, `Level ${l.id}: Ablesen ist an`);
  const r = RC_KREIS.regler.find((x) => x.id === "ablesen");
  if (!r || !r.versteckt) fail(w, "Regler „ablesen“ fehlt oder ist nicht versteckt");
}

function geraetTest(fail: Fail, w: string) {
  // Der Messbereich passt zum Strom: Der Zeiger steht im oberen Teil der Skala (mindestens 39 %, nur im kleinsten Bereich weiter links), nie über dem Ende
  let n = 0;
  for (let k = 0; k <= 4.3; k += 0.01) {
    const i = 10 ** k;
    const b = messbereich(i);
    n++;
    if (b.max < KLEINSTER_BEREICH) fail(w, `Messbereich ${b.max} kleiner als der kleinste Bereich`);
    if (i > b.max / 1.02 + 1e-12) fail(w, `Strom ${i} µA über dem Ende des Messbereichs ${b.max}`);
    if (i / b.max < 0.39 && b.max > KLEINSTER_BEREICH) fail(w, `Strom ${i} µA steht zu weit links im Messbereich ${b.max}`);
    // Teilung: ganze Zahlen von Teilstrichen, Zahlen auf der Skala alle zahlenJe Striche, Teilstrich ist eine „schöne“ Zahl
    const t = teilstrich(b);
    const m = t / 10 ** Math.floor(Math.log10(t));
    if (![1, 2, 5].some((x) => Math.abs(m - x) < 1e-6)) fail(w, `Teilstrich ${t} µA ist keine schöne Zahl (Bereich ${b.max})`);
    if (Math.abs(b.teile * t - b.max) > 1e-9 * b.max) fail(w, "Teile mal Teilstrich ist nicht das Ende des Bereichs");
    const st = skalaStriche(b);
    if (st.length !== b.teile + 1 || st[0]!.art !== "gross" || st.at(-1)!.art !== "gross") fail(w, `Skala hat ${st.length} Striche statt ${b.teile + 1} oder beginnt/endet nicht mit einer Zahl`);
    // Toleranz Stufe 2 (halber Teilstrich) ist ab 7,8 µA höchstens 3,2 % des Stroms (im kleinsten Bereich, sonst höchstens 2,6 %)
    if (i >= 7.8 && ableseToleranzA(i / 1e6, 2) / (i / 1e6) > 0.0321) fail(w, `Toleranz bei ${i} µA größer als 3,2 % des Stroms`);
  }
  if (n < 400) fail(w, "zu wenige Ströme getestet");
  // Anfangsströme der Level liegen im Gerät
  for (const id of ABLESE_LEVEL) {
    const z = normalisiere(zustandVon(id));
    const b = messbereich((z.U0 / z.R) * 1e6);
    if (b.max < (z.U0 / z.R) * 1e6) fail(w, `Level ${id}: Anfangsstrom außerhalb des Messbereichs`);
  }
}

function uebernehmenTest(fail: Fail, w: string) {
  const z = zustandVon("rc-5-tau-aus-ln");
  const zs = normalisiere(z);
  const t = 2;
  const I = strom(zs, t);
  const tol = ableseToleranzA(I, 2);
  const e = uebernehmen(RC_KREIS, z, leereTabelle(), 30, t);
  if (e.fehler || !e.zeile || offeneAblesungen(e.zeile).join() !== "I") { fail(w, `Übernehmen mit Ablesen: ${e.fehler ?? "Zeile ohne offene Ablesung"}`); return; }
  if ("I" in e.zeile.werte) fail(w, "Die Zeile enthält I schon vor der Ablesung");
  if (typeof e.zeile.werte.t !== "number") fail(w, "Die Zeit steht nicht in der Zeile");
  const ein = (x: number) => ablesungEintragen(RC_KREIS, e.tabelle, e.zeile!, "I", x);
  if (!ein(I).urteil.ok || !ein(I + 0.99 * tol).urteil.ok || !ein(I - 0.99 * tol).urteil.ok) fail(w, "Ablesung innerhalb der Toleranz gilt nicht");
  if (ein(I + 1.5 * tol).urteil.ok || ein(I - 1.5 * tol).urteil.ok) fail(w, "Ablesung außerhalb der Toleranz gilt");
  if (ein(I + 0.5 * tol).tabelle.zeilen[0]!.werte.I !== I + 0.5 * tol) fail(w, "In der Tabelle steht nicht, was das Kind eingetragen hat");
  // typische Fehler: falsche Einheit (mA statt µA), Wert vom Anfang (I_0) statt zur Zeit t
  if (ein(I * 1000).urteil.fehler !== "einheit-gross") fail(w, `mA statt µA: ${ein(I * 1000).urteil.fehler}`);
  if (ein(I / 1000).urteil.fehler !== "einheit-klein") fail(w, `zu klein um 1000: ${ein(I / 1000).urteil.fehler}`);
  if (ein(Number.NaN).urteil.ok) fail(w, "NaN gilt");
  if (ein(strom(zs, 0)).urteil.ok) fail(w, "Der Anfangsstrom gilt bei t = 2 s");
  const ms = (I * 1e6).toFixed(1).replace(".", ",");
  for (const x of [ein(I * 1000), ein(I * 3), ein(I / 3), ein(I + 3 * tol)]) if (x.urteil.hinweis.includes(ms)) fail(w, `Hinweis verrät den Wert: ${x.urteil.hinweis}`);
  // Zeit-Abstand gilt weiter (doppelt wie bisher)
  const u = uebernehmen(RC_KREIS, z, leereTabelle(), 30, t, { I });
  if (u.fehler || u.zeile?.werte.I !== I || u.offen) fail(w, `Übernehmen mit Eingabe: ${u.fehler ?? ""}`);
  else if (!uebernehmen(RC_KREIS, z, u.tabelle, 30, t + 0.1).fehler) fail(w, "Zu dicht an einer früheren Zeit wird übernommen");
  else if (uebernehmen(RC_KREIS, z, u.tabelle, 30, t + 1.5).fehler) fail(w, "Zeit mit genug Abstand wird abgelehnt");
  // ohne Ablesen: wie immer, I steht in der Zeile
  const alt = uebernehmen(RC_KREIS, normalisiere({ ...START, entladen: true }), leereTabelle(), 30, 1);
  if (alt.offen || typeof alt.zeile?.werte.I !== "number" || typeof alt.zeile?.werte.U !== "number") fail(w, "Ohne Ablesen trägt „Messwert übernehmen“ I und U nicht ein");
  // Sollwert und Toleranz aus messen
  const m = RC_KREIS.messen(z, t);
  if (!m.ok || !m.ablesen?.I || m.ablesen.I.soll !== I || Math.abs(m.ablesen.I.tol - tol) > 1e-15) fail(w, "messen liefert nicht den wahren Strom und die Toleranz");
  // Stufe 1 (Einstieg) hat die vierfache Toleranz (zwei Teilstriche)
  if (Math.abs(ableseToleranzA(I, 1) - 4 * tol) > 1e-15) fail(w, "Toleranz Stufe 1 ist nicht zwei Teilstriche");
}

/** Reihe zu den Zeiten `ts`; jede Ablesung um `vz[i]` · Toleranz daneben */
function reihe(id: string, ts: number[], vz: (i: number) => number, teil: Partial<SimZustand> = {}): Messtabelle {
  let tab = leereTabelle();
  ts.forEach((t, i) => {
    const z = zustandVon(id, teil);
    const zs = normalisiere(z);
    const tt = Math.min(t, laufDauer(zs));
    const I = strom(zs, tt);
    tab = uebernehmen(RC_KREIS, z, tab, 30, t, { I: I + vz(i) * ableseToleranzA(I, zs.ablesen) }).tabelle;
  });
  return tab;
}

function worstCaseTest(fail: Fail, w: string) {
  const id = "rc-5-tau-aus-ln";
  const l = level(id);
  const relTol = l.ziel.typ === "ergebnis" ? l.ziel.relTol : 0;
  const soll = l.ziel.typ === "ergebnis" ? l.ziel.wert : 0;
  const a = RC_KREIS.auswertungen.find((x) => x.id === "lnI-t")!;
  const muster = (l.musterloesung.messreihe ?? []).map((x) => x.t as number);
  const mengen: number[][] = [muster, [0, 1, 2, 3, 4, 5], [0, 0.9, 1.8, 2.7, 3.6, 4.5, 5.4], [0.5, 1.5, 2.5, 3.5, 4.5, 5.5], [0, 1.2, 2.4, 3.6, 4.8, 6], [0, 1, 2, 3, 4, 5, 6, 7, 8]];
  let worst = 0;
  for (const ts of mengen) {
    // alle 2^n Kombinationen von +tol und −tol
    const n = ts.length;
    for (let m = 0; m < 1 << n; m++) {
      const lauf = auswerten(a, reihe(id, ts, (i) => ((m >> i) & 1 ? 1 : -1)));
      if ("fehler" in lauf.ergebnis) { fail(w, `Worst-Case: ${lauf.ergebnis.fehler}`); continue; }
      const abw = Math.abs(lauf.ergebnis.wert / soll - 1);
      worst = Math.max(worst, abw);
      if (abw > relTol) { fail(w, `Level ${id}: Worst-Case (Zeiten ${ts.join("/")}, Muster ${m.toString(2).padStart(n, "0")}) weicht um ${(abw * 100).toFixed(1)} % ab, erlaubt sind ${relTol * 100} %`); break; }
    }
  }
  if (worst > 0.045) fail(w, `Worst-Case für τ ist ${(worst * 100).toFixed(2)} %: zu knapp unter der Toleranz ${relTol * 100} % (Reserve für eigene Rundung der Kinder fehlt)`);
  // sauberes Ablesen (Eingabe = wahrer Wert) löst das Level
  const lauf = auswerten(a, reihe(id, muster, () => 0));
  if ("fehler" in lauf.ergebnis) fail(w, `Ergebnis-Level mit sauberem Ablesen: ${lauf.ergebnis.fehler}`);
  else if (!pruefeLevel(l, RC_KREIS, { ergebnis: lauf.ergebnis.wert }).ok) fail(w, "Ergebnis-Level mit sauberem Ablesen gilt nicht");
}

function reihenTest(fail: Fail, w: string) {
  for (const id of ["rc-3-messreihe", "rc-6-messgeraet-ablesen"]) {
    const l = level(id);
    const n = l.ziel.typ === "messreihe" ? l.ziel.n : 0;
    const z = zustandVon(id);
    const lies = (ts: number[], eintragen: boolean): Messtabelle => {
      let tab = leereTabelle();
      for (const t of ts) {
        const zs = normalisiere(z);
        const I = strom(zs, t);
        tab = uebernehmen(RC_KREIS, z, tab, 30, t, eintragen ? { I } : undefined).tabelle;
      }
      return tab;
    };
    const ts = [0, 1, 2, 3, 4, 5, 5.9].slice(0, n);
    if (!pruefeMessreihe(l, lies(ts, true)).ok) fail(w, `${id}: abgelesene Reihe gilt nicht`);
    if (pruefeMessreihe(l, lies(ts, false)).ok) fail(w, `${id}: nicht abgelesene Zeilen zählen`);
    if (pruefeMessreihe(l, lies(ts.slice(0, n - 1), true)).ok) fail(w, `${id}: zu wenige Zeilen genügen`);
    if (pruefeLevel(l, RC_KREIS, { tabelle: lies(ts, true) }).ok !== true) fail(w, `${id}: pruefeLevel`);
  }
}

function textTest(fail: Fail, w: string) {
  // Statuszeile verrät τ nur ohne Ablesen
  const mit = statusText(normalisiere({ ...START, entladen: true, ablesen: 2 }));
  const ohne = statusText(normalisiere({ ...START, entladen: true }));
  if (/Zeitkonstante/.test(mit) || /\d/.test(mit)) fail(w, `Statuszeile im Ablese-Modus verrät τ: ${mit}`);
  if (!/Die Zeitkonstante dieses Kreises ist 1,00 s\.$/.test(ohne)) fail(w, `Statuszeile ohne Ablesen hat sich geändert: ${ohne}`);
  const texte: string[] = [];
  for (const id of ABLESE_LEVEL) {
    const l = level(id);
    texte.push(l.aufgabe ?? "", l.lernziel ?? "", l.kriterien ?? "", ...l.tipps, l.fragen?.vorher ?? "", l.fragen?.nachher ?? "", l.verstaendnis?.frage ?? "", ...(l.verstaendnis?.optionen ?? []), l.verstaendnis?.erklaerung ?? "");
    const z = l.ziel;
    if (z.typ === "kontrollreihe" || z.typ === "messreihe") { texte.push(z.beschreibung); if (/\$/.test(z.beschreibung)) fail(w, `Level ${id}: Ziel-Beschreibung mit Formel`); }
  }
  for (const r of RC_KREIS.regler) texte.push(r.name, ...(r.optionen ?? []).map((o) => o.name));
  for (const t of texte) {
    const o = t.replace(/\$[^$]*\$/g, "");
    if (/[—–]/.test(t) || / - /.test(o)) fail(w, `Gedankenstrich im Text: ${t}`);
    if (/"/.test(t)) fail(w, `gerades Anführungszeichen im Text: ${t}`);
  }
  const ids = RC_LEVEL.map((l) => l.id);
  for (const alt of ["rc-1-vorhersage", "rc-2-zeitkonstante", "rc-3-messreihe", "rc-4-fehlersuche", "rc-5-tau-aus-ln"]) if (!ids.includes(alt)) fail(w, `Level-id ${alt} fehlt`);
  if (new Set(ids).size !== ids.length) fail(w, "Level-ids doppelt");
}
