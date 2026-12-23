// Selbsttest der Schaltungs-Simulationen (S4 Schwingkreis, S5 Kondensator und RC-Kreis, S10 Induktion): ODE-Löser gegen die geschlossenen Lösungen,
// Thomsonsche Gleichung, τ = R·C, Energiesatz, Induktionsgesetz, Kurs-Level gegen ihre Musterlösung, Uhr mit festem Schritt, Texte ohne Gedankenstriche.
// Läuft ohne Browser.
import { auswerten, leereTabelle, tabelleAusJson, uebernehmen, zeileGueltig } from "./kern/messtabelle";
import { levelStart, musterErgebnis, pruefeErgebnis, pruefeLevel, pruefeMusterloesung, pruefeZustand, type KursLevel } from "./kern/kurs";
import {
  EPS0, Loeser, MU0, erzwungen, feldEnergieC, feldEnergieL, flaeche, iFrei, rcEntladenI, rcLadenI, rcLadenU, rcKreis, reihenkreis, rlAus, rlEin, rlKreis, schwingung, tauRC, tauRL,
  thomson, uCFrei,
} from "./kern/schaltung";
import { Uhr } from "./kern/uhr";
import type { SimDef } from "./kern/typen";
import * as SW from "./schwingkreis/physik";
import { SCHWINGKREIS, statusText as swStatus } from "./schwingkreis/def";
import { SCHWING_L_KERN, SCHWING_L_X, SCHWING_LEVEL } from "./schwingkreis/kurs";
import * as KO from "./kondensator/physik";
import { KONDENSATOR, statusText as koStatus } from "./kondensator/def";
import { KOND_LEVEL, MATERIAL_X } from "./kondensator/kurs";
import * as RC from "./rc/physik";
import { RC_KREIS, statusText as rcStatus } from "./rc/def";
import { RC_LEVEL } from "./rc/kurs";
import * as IN from "./induktion/physik";
import { INDUKTION, statusText as inStatus } from "./induktion/def";
import { INDUKTION_LEVEL, MAGNET_X } from "./induktion/kurs";
import { SIMS } from "./registry";

type Fail = (where: string, message: string) => void;
const rel = (a: number, b: number) => Math.abs(a - b) / Math.abs(b);

export function runSchaltungSelftest(fail: Fail) {
  loeserTest(fail);
  schwingTest(fail);
  kondensatorTest(fail);
  rcTest(fail);
  induktionTest(fail);
  uhrTest(fail);
  registerTest(fail);
  textTest(fail);
}

// ---------------------------------------------------------------- Löser und Schaltungs-Kern

function loeserTest(fail: Fail) {
  const w = "Schaltungs-Kern";
  // RC: Aufladen aus der Quelle, ODE gegen u(t) = U0·(1 − e^(−t/τ))
  const R = 1e4, C = 1e-4, U0 = 6, tau = tauRC(R, C);
  if (rel(tau, 1) > 1e-12) fail(w, `τ = R·C = ${tau}`);
  const rc = new Loeser(rcKreis(R, C, () => U0), [0]);
  rc.bis(3 * tau, tau / 500);
  if (rel(rc.y[0]!, rcLadenU(U0, tau, 3 * tau)) > 1e-8) fail(w, `RC-Aufladen: ${rc.y[0]} statt ${rcLadenU(U0, tau, 3 * tau)}`);
  const iNum = (U0 - rc.y[0]!) / R;
  if (rel(iNum, rcLadenI(U0, R, tau, 3 * tau)) > 1e-6) fail(w, `RC-Strom: ${iNum}`);
  // nach einer Zeitkonstanten ist u_C auf 63,2 % und I auf 36,8 %
  if (rel(rcLadenU(U0, tau, tau), U0 * (1 - Math.exp(-1))) > 1e-12 || rel(rcEntladenI(U0, R, tau, tau), (U0 / R) * Math.exp(-1)) > 1e-12) fail(w, "Werte bei t = τ");
  // RL: Einschalten und Ausschalten
  const L = 0.2, Rl = 50, tauL = tauRL(Rl, L);
  const rl = new Loeser(rlKreis(Rl, L, () => 10), [0]);
  rl.bis(2 * tauL, tauL / 500);
  if (rel(rl.y[0]!, rlEin(10, Rl, tauL, 2 * tauL)) > 1e-8) fail(w, `RL-Einschalten: ${rl.y[0]}`);
  const rl2 = new Loeser(rlKreis(Rl, L, () => 0), [0.2]);
  rl2.bis(1.5 * tauL, tauL / 500);
  if (rel(rl2.y[0]!, rlAus(0.2, tauL, 1.5 * tauL)) > 1e-8) fail(w, `RL-Ausschalten: ${rl2.y[0]}`);
  // RLC: vier Fälle gegen die geschlossene Lösung (ungedämpft, schwach, Grenzfall, Kriechfall)
  const Lk = 7.5e-3, Ck = 2e-6, rK = 2 * Math.sqrt(Lk / Ck);
  for (const [name, Rr] of [["ungedämpft", 0], ["schwach", 40], ["Grenzfall", rK], ["Kriechfall", 2 * rK]] as const) {
    const p = { R: Rr, L: Lk, C: Ck };
    const s = schwingung(p);
    const T = Number.isFinite(s.T) ? s.T : 2 * Math.PI * Math.sqrt(Lk * Ck);
    const l = new Loeser(reihenkreis(p), [6, 0, 0]);
    let maxFehlerU = 0, maxFehlerI = 0, minU = 1e9;
    const dt = T / 800;
    for (let k = 1; k <= 3200; k++) {
      l.schritt(dt);
      maxFehlerU = Math.max(maxFehlerU, Math.abs(l.y[0]! - uCFrei(p, 6, l.t)));
      maxFehlerI = Math.max(maxFehlerI, Math.abs(l.y[1]! - iFrei(p, 6, l.t)));
      minU = Math.min(minU, l.y[0]!);
    }
    if (maxFehlerU > 1e-6 * 6) fail(w, `RLC ${name}: u_C weicht um ${maxFehlerU} ab`);
    if (maxFehlerI > 1e-6 * (6 / Math.sqrt(Lk / Ck))) fail(w, `RLC ${name}: i weicht um ${maxFehlerI} ab`);
    if ((name === "Grenzfall" || name === "Kriechfall") && (minU < -1e-6 || s.wd !== 0 || Number.isFinite(s.T))) fail(w, `RLC ${name}: schwingt (min ${minU}, T ${s.T})`);
    if (name === "ungedämpft" && rel(s.T, thomson(Lk, Ck)) > 1e-12) fail(w, "T ohne Dämpfung ist nicht die Thomsonsche");
  }
  const s0 = schwingung({ R: 0, L: Lk, C: Ck }), s1 = schwingung({ R: 40, L: Lk, C: Ck }), sk = schwingung({ R: rK, L: Lk, C: Ck }), sx = schwingung({ R: 2 * rK, L: Lk, C: Ck });
  if (s0.art !== "ungedaempft" || s1.art !== "schwach" || sk.art !== "grenzfall" || sx.art !== "kriech") fail(w, `Dämpfungsarten: ${s0.art} ${s1.art} ${sk.art} ${sx.art}`);
  if (!(s1.T > s0.T)) fail(w, "Dämpfung verlängert die Periodendauer nicht");
  // Energiesatz: E_C + E_L + E_R = E_0 (RK4 ohne Drift)
  for (const Rr of [0, 40, 150]) {
    const p = { R: Rr, L: Lk, C: Ck };
    const l = new Loeser(reihenkreis(p), [6, 0, 0]);
    const T = thomson(Lk, Ck);
    l.bis(6 * T, T / 800);
    const e0 = feldEnergieC(Ck, 6), e = feldEnergieC(Ck, l.y[0]!) + feldEnergieL(Lk, l.y[1]!) + l.y[2]!;
    if (rel(e, e0) > 1e-6) fail(w, `Energiesatz bei R = ${Rr}: ${e} statt ${e0}`);
  }
  // Fläche unter I(t) beim Entladen ist Q = C·U0
  const pts: [number, number][] = [];
  for (let k = 0; k <= 4000; k++) { const t = (k / 4000) * 12 * tau; pts.push([t, rcEntladenI(U0, R, tau, t)]); }
  if (rel(flaeche(pts), C * U0) > 1e-3) fail(w, `Fläche unter I(t): ${flaeche(pts)} statt ${C * U0}`);
  // Thomson: T ist die Zeit bis zum zweiten Nulldurchgang von i (ungedämpft)
  if (rel(thomson(1, 1), 2 * Math.PI) > 1e-12) fail(w, "thomson(1, 1)");
  // erzwungen: Verhältnis und Phase
  const p = { R: 20, L: Lk, C: Ck };
  const f0 = 1 / (2 * Math.PI * Math.sqrt(Lk * Ck));
  const e0 = erzwungen(p, 4, f0);
  const q = Math.sqrt(Lk / Ck) / 20;
  if (rel(e0.verhaeltnis, q) > 1e-9) fail(w, `Güte an der Resonanz: ${e0.verhaeltnis} statt ${q}`);
  if (Math.abs(e0.phiC + Math.PI / 2) > 1e-9) fail(w, `Phase an der Resonanz: ${e0.phiC}`);
  if (Math.abs(erzwungen(p, 4, f0 * 0.01).phiC) > 0.05 || Math.abs(erzwungen(p, 4, f0 * 100).phiC + Math.PI) > 0.05) fail(w, "Phase außerhalb der Resonanz");
  // ODE im eingeschwungenen Zustand gegen die Amplitude
  for (const faktor of [0.7, 1, 1.3]) {
    const f = f0 * faktor, ee = erzwungen(p, 4, f);
    const l = new Loeser(reihenkreis(p, (t) => 4 * Math.sin(2 * Math.PI * f * t)), [0, 0, 0]);
    const T = 1 / f;
    l.bis(60 * T, T / 800);
    let amp = 0;
    for (let k = 0; k < 800 * 4; k++) { l.schritt(T / 800); amp = Math.max(amp, Math.abs(l.y[0]!)); }
    if (rel(amp, ee.uCAmp) > 0.01) fail(w, `erzwungene Schwingung bei ${faktor}·f0: Amplitude ${amp} statt ${ee.uCAmp}`);
  }
}

// ---------------------------------------------------------------- S4 Schwingkreis

const messzeile = (def: SimDef, z: Record<string, number | boolean>, t?: number) => def.messen(def.normalisiere(z), t);

function schwingTest(fail: Fail) {
  const w = "Schwingkreis";
  const L1 = MU0 * 1000 * 1000 * SW.K.A / SW.K.l;
  if (rel(SW.induktivitaet(1000, false), L1) > 1e-12 || rel(SW.induktivitaet(1000, true), L1 * 8) > 1e-12) fail(w, "L = µ0·n²·A/l");
  if (rel(SW.induktivitaet(2000, false), 4 * L1) > 1e-12) fail(w, "L nicht proportional zu n²");
  const z0 = SW.normalisiere({});
  if (rel(SW.periode(z0), SW.periodeThomson(z0)) > 1e-12) fail(w, "T ohne Dämpfung stimmt nicht mit Thomson");
  // Vervierfachen von C verdoppelt T
  if (rel(SW.periode(SW.normalisiere({ C: 4 * z0.C })), 2 * SW.periode(z0)) > 1e-9) fail(w, "T ~ √C");
  // Normalisieren: Bereiche, Stufen, Betrieb
  const n = SW.normalisiere({ C: 5, n: 777, R: -3, U0: 99, zeitbasis: 0.3, dehnung: 3, betrieb: 1, fG: 1, UG: 0 });
  if (n.C !== SW.K.cMax || n.n !== 500 && n.n !== 1000 || n.R !== SW.K.rMinErzwungen || n.U0 !== SW.K.uMax || n.zeitbasis !== 2e-3 || n.dehnung !== 100 || n.fG !== SW.K.fMin || n.UG !== SW.K.uMin) fail(w, `Normalisieren: ${JSON.stringify(n)}`);
  const json = JSON.parse(JSON.stringify(z0));
  if (JSON.stringify(SW.normalisiere(json)) !== JSON.stringify(z0)) fail(w, "Zustand übersteht JSON nicht");
  // Messen
  const m = messzeile(SCHWINGKREIS, { C: 2e-6, n: 1000 });
  if (!m.ok || rel(m.werte.T!, 7.72e-4) > 5e-3 || rel(m.werte.L!, L1) > 1e-12) fail(w, `Messzeile: ${JSON.stringify(m)}`);
  const rk = 2 * Math.sqrt(L1 / 2e-6);
  if (messzeile(SCHWINGKREIS, { C: 2e-6, R: Math.ceil(rk) + 5 }).ok) fail(w, "Aperiodischer Fall liefert eine Periodendauer");
  if (messzeile(SCHWINGKREIS, { betrieb: 1 }).ok) fail(w, "Erzwungener Betrieb liefert eine Periodendauer");
  // Dämpfung: Die Auswertung rechnet nach Thomson, also wird nur gemessen, wenn die gedämpfte Periode höchstens 1 % länger ist
  {
    const gross = SW.normalisiere({ C: 2e-6, n: 1000, R: 100 });
    if (!(SW.periode(gross) / SW.periodeThomson(gross) > 1.3)) fail(w, "Dämpfung bei 100 Ω verlängert T nicht deutlich");
    const mg = messzeile(SCHWINGKREIS, { C: 2e-6, n: 1000, R: 100 });
    if (mg.ok || !/Thomson/.test(mg.grund) || !/0 Ω/.test(mg.grund)) fail(w, `Messen bei R = 100 Ω soll abgelehnt werden: ${JSON.stringify(mg)}`);
    if (!messzeile(SCHWINGKREIS, { C: 2e-6, n: 1000, R: 0 }).ok) fail(w, "Messen bei R = 0 Ω geht nicht");
    const rg = SW.rGrenzeThomson(gross);
    const knapp = SW.normalisiere({ C: 2e-6, n: 1000, R: Math.floor(rg / 5) * 5 });
    if (!(knapp.R > 0) || SW.periode(knapp) / SW.periodeThomson(knapp) > 1.0101) fail(w, `Grenzwiderstand ${rg} Ω passt nicht zu 1 %`);
    if (!messzeile(SCHWINGKREIS, { C: 2e-6, n: 1000, R: knapp.R }).ok) fail(w, "Messen knapp unter der Grenze geht nicht");
    // Auswertung mit gemessenen Werten bleibt bei erlaubtem Widerstand innerhalb von 2 %
    let tabR = leereTabelle();
    for (const C of [5e-7, 1e-6, 2e-6, 3e-6, 4e-6]) { const e = uebernehmen(SCHWINGKREIS, SCHWINGKREIS.normalisiere({ C, n: 1000, kern: true, schwingen: true, R: 5 }), tabR); if (e.fehler) { fail(w, `R = 5 Ω: ${e.fehler}`); break; } tabR = e.tabelle; }
    const lr = auswerten(SCHWINGKREIS.auswertungen[0]!, tabR);
    if ("fehler" in lr.ergebnis || rel(lr.ergebnis.wert, SCHWING_L_KERN) > 0.02) fail(w, `Auswertung bei kleinem Widerstand: ${JSON.stringify(lr.ergebnis)}`);
    // Betrieb und Generator stehen in den Hauptreglern (nicht eingeklappt)
    for (const id of ["betrieb", "fG", "UG"]) if (SCHWINGKREIS.regler.find((r) => r.id === id)?.gruppe !== "haupt") fail(w, `Regler ${id} ist versteckt`);
  }
  // Kennzahlen
  const k = SW.kennzahlen(SW.normalisiere({ schwingen: true }));
  if (k.schwingt !== true || k.aperiodisch !== false) fail(w, "Kennzahl schwingt");
  if (SW.kennzahlen(SW.normalisiere({ schwingen: false })).schwingt !== false) fail(w, "Kennzahl schwingt beim Laden");
  // Skalen für den Schirm
  if (SW.niceStufe(1.7) !== 2 || SW.niceStufe(0.03) !== 0.05 || SW.niceStufe(6) !== 10) fail(w, "niceStufe");
  if (SW.voltProKasten(z0) * 3 < z0.U0) fail(w, "Spannung passt nicht auf den Schirm");
  // Auswertung T² gegen C → L (Thomson prüfen), mit Messtabelle aus der Simulation
  const def = SCHWINGKREIS;
  let tab = leereTabelle();
  for (const C of [5e-7, 1e-6, 2e-6, 3e-6, 4e-6]) { const e = uebernehmen(def, def.normalisiere({ C, n: 1000, kern: true, schwingen: true }), tab); if (e.fehler) fail(w, e.fehler); tab = e.tabelle; }
  for (const id of ["T2-C", "T-sqrtC"]) {
    const lauf = auswerten(def.auswertungen.find((a) => a.id === id)!, tab);
    if ("fehler" in lauf.ergebnis || rel(lauf.ergebnis.wert, SCHWING_L_KERN) > 0.01) fail(w, `Auswertung ${id}: ${JSON.stringify(lauf.ergebnis)}`);
  }
  if (!("fehler" in auswerten(def.auswertungen[0]!, { zeilen: tab.zeilen.slice(0, 2) }).ergebnis)) fail(w, "Zwei Messungen sollen nicht reichen");
  // Zeilen ohne gültige Zahlen (NaN, fremde Spalten) zählen nicht: weder Anzeige noch Auswertung
  {
    const kaputt = { zeilen: [...tab.zeilen, { werte: { C: NaN, L: NaN, T: NaN } }, { werte: {} }, { werte: { x: 1 } }] };
    if (zeileGueltig(kaputt.zeilen[5]!, def.spalten) || zeileGueltig(kaputt.zeilen[6]!, def.spalten) || zeileGueltig(kaputt.zeilen[7]!, def.spalten) || !zeileGueltig(kaputt.zeilen[0]!, def.spalten)) fail(w, "zeileGueltig");
    const lk = auswerten(def.auswertungen[0]!, kaputt), l0 = auswerten(def.auswertungen[0]!, tab);
    if ("fehler" in lk.ergebnis || "fehler" in l0.ergebnis || lk.ergebnis.wert !== l0.ergebnis.wert) fail(w, "Auswertung rechnet mit ungültigen Zeilen");
  }
  if (JSON.stringify(tabelleAusJson(JSON.parse(JSON.stringify(tab)), def)) !== JSON.stringify(tab)) fail(w, "Tabelle übersteht JSON nicht");
  kursPruefen(fail, w, def, SCHWING_LEVEL, 2);
  // Level 1: verstellte gesperrte Regler und falsche Werte
  const l1 = SCHWING_LEVEL[0]!;
  const ok = (u: Record<string, number | boolean>) => pruefeZustand(l1, def, { ...levelStart(def, l1), ...u }).ok;
  if (!ok({ C: 3.4e-6 }) || !ok({ C: 3.3e-6 }) || ok({ C: 2e-6 }) || ok({ C: 3.4e-6, n: 500 }) || ok({ C: 3.4e-6, kern: true }) || ok({ C: 3.4e-6, schwingen: false })) fail(w, "Level 1: Prüfung");
  if (!pruefeErgebnis(SCHWING_LEVEL[1]!, SCHWING_L_X * 1.04).ok || pruefeErgebnis(SCHWING_LEVEL[1]!, SCHWING_L_X * 1.1).ok) fail(w, "Level 2: Toleranz");
  for (const z of [{}, { schwingen: true }, { schwingen: true, R: 100 }, { schwingen: true, R: 900 }, { betrieb: 1 }]) if (!swStatus(SW.normalisiere(z))) fail(w, "Status leer");
  // Zeitverlauf
  const zt = def.zeit!;
  if (!(zt.ds(def.start) > 0) || !(zt.tempo(def.normalisiere({ ...def.start, schwingen: true })) > 0) || zt.tempo(def.normalisiere({ schwingen: false })) !== 0 || zt.dauer(def.normalisiere({ einzel: true, schwingen: true })) !== SW.fenster(SW.normalisiere({ einzel: true, schwingen: true })) || zt.dauer(def.normalisiere({ einzel: true, betrieb: 1 })) !== SW.fenster(SW.normalisiere({ einzel: true, betrieb: 1 }))) fail(w, "Zeitverlauf");
  // Einzelschuss läuft erst, wenn der Kreis wirklich schwingt (Umschalter auf Laden: kein Ende, ohne Einzelschuss nie)
  if (zt.dauer(def.normalisiere({ einzel: true, schwingen: false })) !== Infinity || zt.dauer(def.normalisiere({ einzel: false, schwingen: true })) !== Infinity) fail(w, "Zeitverlauf: Einzelschuss nur beim Schwingen");
}

/** Jedes Level hat eine Musterlösung, die sein Ziel erreicht (Freigabe-Bedingung); mindestens `anzahl` Level */
function kursPruefen(fail: Fail, w: string, def: SimDef, level: KursLevel[], anzahl: number) {
  if (level.length < anzahl) fail(w, `Es gibt nur ${level.length} Level`);
  const typen = new Set(level.map((l) => l.ziel.typ));
  if (!typen.has("zustand") || !typen.has("ergebnis")) fail(w, "Level brauchen einen Zustand und ein Ergebnis");
  for (const l of level) {
    const p = pruefeMusterloesung(l, def);
    if (!p.ok) fail(w, `Level ${l.id}: Musterlösung erreicht das Ziel nicht (${p.meldung})`);
    if (l.tipps.length !== 3) fail(w, `Level ${l.id}: nicht drei Tipps`);
    if (l.sim !== def.id) fail(w, `Level ${l.id}: falsche Simulation`);
    if (l.ziel.typ === "zustand" && pruefeZustand(l, def, levelStart(def, l)).ok) fail(w, `Level ${l.id}: der Start erfüllt das Ziel schon`);
    if (l.ziel.typ === "ergebnis" && typeof musterErgebnis(l, def) !== "number") fail(w, `Level ${l.id}: Musterergebnis fehlt`);
    // kaputte Musterlösung wird erkannt
    if (l.ziel.typ === "zustand" && pruefeMusterloesung({ ...l, musterloesung: {} }, def).ok) fail(w, `Level ${l.id}: Prüfung erkennt fehlende Lösung nicht`);
  }
  void pruefeLevel;
}

// ---------------------------------------------------------------- S5 Plattenkondensator

function kondensatorTest(fail: Fail) {
  const w = "Plattenkondensator";
  const z = KO.normalisiere({});
  const C = EPS0 * z.A / z.d;
  if (rel(KO.kapazitaet(z.d, z.A, 1), C) > 1e-12 || rel(C, 44.27e-12) > 2e-3) fail(w, `C = ${C}`);
  if (rel(z.Q, C * z.Uq) > 1e-12 || rel(KO.spannung(z), z.Uq) > 1e-12) fail(w, "Q = C·U bei angeschlossener Quelle");
  if (rel(KO.feldstaerke(z), z.Uq / z.d) > 1e-12) fail(w, "E = U/d");
  if (rel(KO.energie(z), 0.5 * C * z.Uq * z.Uq) > 1e-12) fail(w, "W = ½·C·U²");
  // Dielektrikum: C wächst mit ε_r, teilweise eingeschoben linear
  if (rel(KO.kapazitaet(z.d, z.A, 6), 6 * C) > 1e-12 || rel(KO.kapazitaet(z.d, z.A, 6, 0.5), 3.5 * C) > 1e-12 || rel(KO.kapazitaet(z.d, z.A, 6, 0), C) > 1e-12) fail(w, "Dielektrikum");
  // angeschlossen: Q folgt, U bleibt
  const d2 = KO.normalisiere({ ...z, d: 2 * z.d });
  if (rel(d2.Q, z.Q / 2) > 1e-9 || rel(KO.spannung(d2), z.Uq) > 1e-12) fail(w, "Abstand verdoppelt bei angeschlossener Quelle");
  // getrennt: Q bleibt, U verdoppelt sich, E bleibt
  const g = KO.normalisiere({ ...z, getrennt: true });
  const g2 = KO.normalisiere({ ...g, d: 2 * z.d });
  if (rel(g2.Q, z.Q) > 1e-12 || rel(KO.spannung(g2), 2 * z.Uq) > 1e-9 || rel(KO.feldstaerke(g2), KO.feldstaerke(z)) > 1e-9) fail(w, "Abstand verdoppelt bei getrennter Quelle");
  // getrennt: Dielektrikum einschieben senkt U (Q bleibt)
  const gd = KO.normalisiere({ ...g, eps: 6 });
  if (rel(KO.spannung(gd), z.Uq / 6) > 1e-9 || gd.Q !== z.Q) fail(w, "Dielektrikum bei getrennter Quelle");
  // wieder anschließen: Quelle erzwingt U
  const wieder = KO.normalisiere({ ...g2, getrennt: false });
  if (rel(KO.spannung(wieder), z.Uq) > 1e-12 || rel(wieder.Q, KO.kapazitaet(wieder.d, wieder.A, 1) * z.Uq) > 1e-12) fail(w, "Quelle wieder angeschlossen");
  // JSON
  if (JSON.stringify(KO.normalisiere(JSON.parse(JSON.stringify(g2)))) !== JSON.stringify(g2)) fail(w, "Zustand übersteht JSON nicht");
  // Probeladung: tan α = q·E/(m·g)
  if (rel(Math.tan((KO.winkelProbe(z) * Math.PI) / 180), (KO.K.qProbe * KO.feldstaerke(z)) / (KO.K.mProbe * KO.K.g)) > 1e-9) fail(w, "Winkel der Probeladung");
  if (!(KO.winkelProbe(z) > 5 && KO.winkelProbe(z) < 60)) fail(w, `Ausschlag ${KO.winkelProbe(z)}° nicht sichtbar`);
  // Auswertung C gegen 1/d → ε_r (Material X)
  const def = KONDENSATOR;
  let tab = leereTabelle();
  for (const d of [2e-3, 3e-3, 5e-3, 8e-3, 12e-3]) { const e = uebernehmen(def, def.normalisiere({ eps: MATERIAL_X, einschub: 1, d, Uq: 200 }), tab); if (e.fehler) fail(w, e.fehler); tab = e.tabelle; }
  const lauf = auswerten(def.auswertungen[0]!, tab);
  if ("fehler" in lauf.ergebnis || rel(lauf.ergebnis.wert, MATERIAL_X) > 0.02) fail(w, `ε_r aus Tabelle: ${JSON.stringify(lauf.ergebnis)}`);
  // Q gegen U gilt nur bei festem d und A und mindestens zwei verschiedenen Spannungen (sonst Fehler, keine Gerade)
  const qu = (f: (i: number) => { U: number; d: number }) => auswerten(def.auswertungen[1]!, { zeilen: tab.zeilen.map((r, i) => { const { U, d } = f(i); return { werte: { ...r.werte, U, d, A: 2.5e-2, Q: KO.kapazitaet(d, 2.5e-2, 1) * U } }; }) });
  const lauf2 = qu((i) => ({ U: 100 + 50 * i, d: 5e-3 }));
  if ("fehler" in lauf2.ergebnis || rel(lauf2.ergebnis.wert, KO.kapazitaet(5e-3, 2.5e-2, 1)) > 1e-6 || !lauf2.fit) fail(w, `Auswertung Q gegen U: ${JSON.stringify(lauf2.ergebnis)}`);
  const quEine = qu(() => ({ U: 200, d: 5e-3 }));
  if (!("fehler" in quEine.ergebnis) || quEine.fit !== null) fail(w, "Auswertung Q gegen U: eine einzige Spannung darf kein Ergebnis und keine Gerade liefern");
  const quD = qu((i) => ({ U: 100 + 50 * i, d: 4e-3 + 1e-3 * i }));
  if (!("fehler" in quD.ergebnis) || quD.fit !== null) fail(w, "Auswertung Q gegen U: wechselnder Plattenabstand darf kein Ergebnis liefern");
  if (def.messen(def.normalisiere({ eps: 6, einschub: 0.5 })).ok) fail(w, "Teilweise eingeschoben darf nicht gemessen werden");
  kursPruefen(fail, w, def, KOND_LEVEL, 2);
  if (!pruefeErgebnis(KOND_LEVEL[1]!, 3.5).ok || pruefeErgebnis(KOND_LEVEL[1]!, 2.3).ok) fail(w, "Level 2: Toleranz");
  const l1 = KOND_LEVEL[0]!;
  const ok = (u: Record<string, number | boolean>) => pruefeZustand(l1, def, { ...levelStart(def, l1), ...u }).ok;
  if (!ok({ d: 8e-3 }) || ok({ d: 6e-3 }) || ok({ d: 8e-3, getrennt: false }) || ok({ d: 8e-3, Uq: 200 }) || ok({ d: 8e-3, eps: 2.3 })) fail(w, "Level 1: Prüfung");
  for (const s of [{}, { getrennt: true }, { d: 1e-3, Uq: 500, A: 1e-2 }]) { const n = KO.normalisiere(s); if (!koStatus(n)) fail(w, "Status leer"); }
  if (KO.kennzahlen(KO.normalisiere({ d: 1e-3, Uq: 500 })).ueberschlag !== false) fail(w, "Überschlag bei 500 V und 1 mm");
}

// ---------------------------------------------------------------- S5 RC-Kreis

function rcTest(fail: Fail) {
  const w = "RC-Kreis";
  const z = RC.normalisiere({});
  if (rel(RC.tau(z), 1) > 1e-12) fail(w, "τ des Standards");
  if (rel(RC.halbwert(z), Math.LN2 * RC.tau(z)) > 1e-12) fail(w, "Halbwertszeit");
  if (rel(RC.strom(z, RC.halbwert(z)), RC.strom0(z) / 2) > 1e-12) fail(w, "Strom nach der Halbwertszeit");
  if (rel(RC.uC(z, RC.halbwert(z)), z.U0 / 2) > 1e-12) fail(w, "u_C beim Laden nach der Halbwertszeit");
  const e = RC.normalisiere({ entladen: true });
  if (rel(RC.uC(e, RC.tau(e)), e.U0 * Math.exp(-1)) > 1e-12) fail(w, "u_C beim Entladen nach τ");
  // ODE gegen geschlossene Lösung (Laden und Entladen)
  for (const entladen of [false, true]) {
    const p = RC.normalisiere({ R: 22e3, C: 1e-4, entladen });
    const l = new Loeser(rcKreis(p.R, p.C, entladen ? () => 0 : () => p.U0), [entladen ? p.U0 : 0]);
    l.bis(2.5 * RC.tau(p), RC.tau(p) / RC.K.schritteProTau);
    if (rel(l.y[0]!, RC.uC(p, 2.5 * RC.tau(p))) > 1e-7) fail(w, `ODE gegen u_C (entladen ${entladen}): ${l.y[0]} statt ${RC.uC(p, 2.5 * RC.tau(p))}`);
  }
  // Fläche unter I(t) = C·U0 (Laden und Entladen)
  for (const entladen of [false, true]) {
    const p = RC.normalisiere({ entladen });
    const pts: [number, number][] = [];
    for (let k = 0; k <= 3000; k++) { const t = (k / 3000) * 14 * RC.tau(p); pts.push([t, RC.strom(p, t)]); }
    if (rel(flaeche(pts), RC.ladung(p)) > 1e-3) fail(w, `Fläche unter I(t) (entladen ${entladen}): ${flaeche(pts)} statt ${RC.ladung(p)}`);
  }
  // Auswertung ln(I) gegen t → τ aus der Messtabelle (mit Zeit der Uhr)
  const def = RC_KREIS;
  const p = def.normalisiere({ R: 22e3, C: 1e-4, entladen: true });
  let tab = leereTabelle();
  for (const t of [0, 1, 2, 3, 4, 5, 6]) { const r = uebernehmen(def, p, tab, 30, t); if (r.fehler) fail(w, r.fehler); tab = r.tabelle; }
  const lauf = auswerten(def.auswertungen[0]!, tab);
  if ("fehler" in lauf.ergebnis || rel(lauf.ergebnis.wert, RC.tau(RC.normalisiere(p))) > 0.01) fail(w, `τ aus ln(I): ${JSON.stringify(lauf.ergebnis)}`);
  if (def.messen(p).ok) fail(w, "Messen ohne Zeit soll nicht gehen");
  if (JSON.stringify(tabelleAusJson(JSON.parse(JSON.stringify(tab)), def)) !== JSON.stringify(tab)) fail(w, "Tabelle übersteht JSON nicht");
  // Auswertung ohne Strom unter 1 µA: zu wenig Punkte
  kursPruefen(fail, w, def, RC_LEVEL, 2);
  const l1 = RC_LEVEL[0]!;
  const ok = (u: Record<string, number | boolean>) => pruefeZustand(l1, def, { ...levelStart(def, l1), ...u }).ok;
  if (!ok({ R: 2e4 }) || ok({ R: 1e4 }) || ok({ R: 2e4, C: 2e-4 }) || ok({ R: 2e4, entladen: true })) fail(w, "Level 1: Prüfung");
  // Zeitverlauf: fester Schritt τ/500, Durchlauf 6τ
  const zt = def.zeit!;
  if (rel(zt.ds(def.start), RC.tau(z) / 500) > 1e-12 || rel(zt.dauer(def.start), 6 * RC.tau(z)) > 1e-12 || zt.schleife(def.start)) fail(w, "Zeitverlauf");
  for (const s of [{}, { entladen: true }, { R: 1e3, C: 1e-5 }]) if (!rcStatus(RC.normalisiere(s))) fail(w, "Status leer");
}

// ---------------------------------------------------------------- S10 Induktion

function induktionTest(fail: Fail) {
  const w = "Induktion";
  const z0 = IN.normalisiere({ versuch: 0 });
  // Schleife: Plateau |U| = N·B·b·v beim Eintauchen und Heraustreten, dazwischen null
  const tMitte = (IN.K.rand + IN.K.a / 2) / z0.v;
  const tVoll = (IN.K.rand + IN.K.a + 0.01) / z0.v;
  const tRaus = (IN.K.rand + IN.K.feldLaenge + 0.02) / z0.v;
  const plateau = z0.N * z0.B * IN.K.b * z0.v;
  if (rel(IN.plateauSpannung(z0), plateau) > 1e-12) fail(w, "Plateau");
  if (rel(IN.spannungInd(z0, tMitte), -plateau) > 1e-9) fail(w, `Spannung beim Eintauchen ${IN.spannungInd(z0, tMitte)} statt ${-plateau}`);
  if (Math.abs(IN.spannungInd(z0, tVoll)) > 1e-12) fail(w, "Spannung bei ganz im Feld");
  if (rel(IN.spannungInd(z0, tRaus), plateau) > 1e-9) fail(w, "Spannung beim Heraustreten");
  if (IN.spannungInd(z0, 0) !== 0 || Math.abs(IN.spannungInd(z0, IN.dauerSchleife(z0))) > 1e-12) fail(w, "Spannung außerhalb des Feldes");
  // U = −N·dΦ/dt: Differenzenquotient gegen die geschlossene Ableitung, alle drei Zeitversuche an mehreren Zeitpunkten
  const zeit: IN.InduktionZustand[] = [z0, IN.normalisiere({ versuch: 0, v: 0.12, N: 8 }), IN.normalisiere({ versuch: 1, Idot: 1.4, Ni: 200 }), IN.normalisiere({ versuch: 2, f: 3, Ng: 200, B: 0.3 })];
  for (const z of zeit) {
    const W = z.versuch === 2 ? 1 / z.f : IN.dauer(z);
    for (let k = 1; k < 40; k++) {
      const t = (W * k) / 40, h = 1e-6;
      const num = (IN.fluss(z, t + h) - IN.fluss(z, t - h)) / (2 * h);
      const ana = IN.flussAenderung(z, t);
      const skala = Math.max(Math.abs(ana), IN.fluss(z, t) / W * 1e-3, 1e-12);
      if (Math.abs(num - ana) > 1e-3 * skala + 1e-9 * Math.abs(num)) {
        // an den Knicken der Rampe ist der Differenzenquotient ungenau: nur dort überspringen
        const knick = (z.versuch === 0 && [IN.K.rand, IN.K.rand + IN.K.a, IN.K.rand + IN.K.feldLaenge, IN.K.rand + IN.K.feldLaenge + IN.K.a].some((x) => Math.abs(t - x / z.v) < 2e-6)) || (z.versuch === 1 && Math.abs(t - IN.K.rampe) < 2e-6);
        if (!knick) fail(w, `Versuch ${z.versuch}: dΦ/dt bei t = ${t}: ${num} statt ${ana}`);
      }
      if (rel(IN.spannungInd(z, t) + 1e-30, -IN.windungen(z) * ana + 1e-30) > 1e-9 && Math.abs(ana) > 0) fail(w, "U_ind = −N·dΦ/dt");
    }
  }
  // Integral über das Eintauchen: ∫U dt = −N·ΔΦ mit ΔΦ = B·b·a
  {
    const z = z0, n = 20000, T = IN.dauerSchleife(z);
    let s = 0;
    for (let k = 0; k < n; k++) { const t = ((k + 0.5) / n) * (IN.K.rand + IN.K.a) / z.v; s += IN.spannungInd(z, t) * ((IN.K.rand + IN.K.a) / z.v / n); }
    void T;
    if (rel(s, -z.N * z.B * IN.K.b * IN.K.a) > 1e-3) fail(w, `∫U dt beim Eintauchen: ${s}`);
  }
  // Feldspule: B = µ0·n·I/l, U konstant während der Rampe, danach null
  const z1 = IN.normalisiere({ versuch: 1, Idot: 1, Ni: 500 });
  const u1 = IN.spannungFeldspule(z1);
  if (rel(IN.spannungInd(z1, 0.5), -u1) > 1e-9 || IN.spannungInd(z1, 2.5) !== 0) fail(w, "Feldspule: Spannung");
  if (rel(IN.feldSpule(z1, 1), (MU0 * 3000 * 1) / 0.3) > 1e-12) fail(w, "Feldspule: B");
  // Generator: Û = N·B·A·ω, Φ ~ cos, U ~ sin
  const z2 = IN.normalisiere({ versuch: 2, f: 2, Ng: 200, B: 0.5 });
  if (rel(IN.spitzenSpannung(z2), 200 * 0.5 * IN.K.aG * 2 * Math.PI * 2) > 1e-12) fail(w, "Generator: Spitzenspannung");
  if (rel(IN.spannungInd(z2, 1 / (4 * 2)), IN.spitzenSpannung(z2)) > 1e-9 || Math.abs(IN.spannungInd(z2, 0)) > 1e-12) fail(w, "Generator: U ist ein Sinus");
  if (rel(IN.fluss(z2, 0), 0.5 * IN.K.aG) > 1e-12) fail(w, "Generator: Φ(0)");
  // doppelte Frequenz = doppelte Spannung; doppelte Windungen = doppelte Spannung
  if (rel(IN.spitzenSpannung(IN.normalisiere({ versuch: 2, f: 4, Ng: 200 })), 2 * IN.spitzenSpannung(IN.normalisiere({ versuch: 2, f: 2, Ng: 200 }))) > 1e-12) fail(w, "Û ~ f");
  // Magnet X: fester Wert, B-Regler wirkungslos
  if (IN.bFeld(IN.normalisiere({ magnet: 1, B: 0.9 })) !== IN.K.bX || IN.bFeld(IN.normalisiere({ magnet: 0, B: 0.9 })) !== 0.9) fail(w, "Magnet X");
  // Thomson-Ring
  if (rel(IN.sprungHoehe(IN.normalisiere({ U0: IN.K.uRing })), IN.K.vSprung ** 2 / (2 * IN.K.g)) > 1e-12) fail(w, "Sprunghöhe bei der Bezugsspannung");
  // Thomson-Ring: Die Sprunghöhe hängt von der Spannung der Quelle ab (je größer U0, desto höher), der Regler ist im Versuch da
  {
    const hoch = (U0: number) => IN.sprungHoehe(IN.normalisiere({ versuch: 3, an: true, U0 }));
    if (!(hoch(2) < hoch(6) && hoch(6) < hoch(12)) || rel(hoch(12), 2 * hoch(6)) > 1e-12) fail(w, "Sprunghöhe wächst nicht mit der Spannung");
    if (!(hoch(12) < 0.4)) fail(w, `Sprunghöhe bei 12 V zu groß für die Szene: ${hoch(12)}`);
    if (!INDUKTION.regler.some((r) => r.id === "U0" && [r.wenn].flat().some((c) => c?.in.includes(3)))) fail(w, "Thomson-Ring hat keinen Regler für die Spannung");
    // der Ring ist gelandet, bevor der Durchlauf endet (auch bei 12 V)
    if (IN.ringHoehe(IN.normalisiere({ versuch: 3, an: true, U0: 12 }), IN.K.ringDauer) !== 0) fail(w, "Ring landet bei 12 V nicht innerhalb des Durchlaufs");
  }
  const ring = IN.normalisiere({ versuch: 3, an: true, ring: 0 });
  let hMax = 0;
  for (let k = 0; k <= 500; k++) hMax = Math.max(hMax, IN.ringHoehe(ring, k / 1000));
  if (rel(hMax, IN.sprungHoehe(ring)) > 1e-4) fail(w, `Sprunghöhe numerisch ${hMax}`);
  if (IN.ringHoehe(IN.normalisiere({ versuch: 3, an: true, ring: 1 }), 0.1) !== 0 || IN.ringHoehe(IN.normalisiere({ versuch: 3, an: false, ring: 0 }), 0.1) !== 0) fail(w, "Ring springt ohne Strom");
  if (IN.ringHoehe(ring, IN.K.ringDauer) !== 0) fail(w, "Ring landet nicht");
  if (IN.kennzahlen(ring).ringSpringt !== true || IN.kennzahlen(IN.normalisiere({ versuch: 3, an: true, ring: 1 })).ringSpringt !== false) fail(w, "Kennzahl ringSpringt");
  // Selbstinduktion: Im Standard ist die Zeitkonstante sichtbar groß (um 24 ms, nicht Mikrosekunden)
  {
    const tauStd = IN.tauSpule(IN.normalisiere({ versuch: 4 }));
    if (!(tauStd > 0.015 && tauStd < 0.04)) fail(w, `τ im Standard ${tauStd} s`);
  }
  // Selbstinduktion: τ = L/R, ODE gegen geschlossene Lösung, U_L + R·I = U0
  const z4 = IN.normalisiere({ versuch: 4, an: true, n: 2000, kern: true, Rv: 50, U0: 6 });
  if (rel(IN.tauSpule(z4), IN.spuleL(z4) / 50) > 1e-12 || rel(IN.spuleL(z4), SW.induktivitaet(2000, true)) > 1e-12) fail(w, "τ = L/R");
  const l = new Loeser(rlKreis(z4.Rv, IN.spuleL(z4), () => z4.U0), [0]);
  l.bis(2 * IN.tauSpule(z4), IN.tauSpule(z4) / 400);
  if (rel(l.y[0]!, IN.stromSpule(z4, 2 * IN.tauSpule(z4))) > 1e-8) fail(w, "RL-ODE gegen Strom");
  for (const an of [true, false]) {
    const z = { ...z4, an };
    for (const t of [0, 0.3 * IN.tauSpule(z), 2 * IN.tauSpule(z)]) {
      const ul = IN.spannungSpule(z, t), i = IN.stromSpule(z, t);
      if (an && Math.abs(ul + z.Rv * i - z.U0) > 1e-9) fail(w, `Maschensatz beim Einschalten bei t = ${t}`);
      if (!an && Math.abs(ul + z.Rv * i) > 1e-9) fail(w, `Maschensatz beim Ausschalten bei t = ${t}`);
    }
  }
  if (Math.abs(IN.stromSpule(z4, 0)) > 1e-12 || rel(IN.stromSpule({ ...z4, an: false }, 0), 6 / 50) > 1e-12) fail(w, "Strom beim Ein- und Ausschalten bei t = 0");
  // Messtabelle, Auswertung |U| gegen v → B des Magneten X
  const def = INDUKTION;
  const zx = def.normalisiere({ versuch: 0, magnet: 1, N: 4 });
  let tab = leereTabelle();
  for (const v of [0.02, 0.05, 0.08, 0.12, 0.16]) { const r = uebernehmen(def, def.normalisiere({ ...zx, v }), tab, 30, (IN.K.rand + 0.02) / v); if (r.fehler) fail(w, r.fehler); tab = r.tabelle; }
  const lauf = auswerten(def.auswertungen[0]!, tab);
  if ("fehler" in lauf.ergebnis || rel(lauf.ergebnis.wert, MAGNET_X) > 0.01) fail(w, `B aus der Tabelle: ${JSON.stringify(lauf.ergebnis)}`);
  if (def.messen(def.normalisiere({ versuch: 0 }), 0).ok) fail(w, "Messen bei Spannung null");
  if (def.messen(def.normalisiere({ versuch: 2 })).ok) fail(w, "Messen im Generatorversuch");
  if (JSON.stringify(tabelleAusJson(JSON.parse(JSON.stringify(tab)), def)) !== JSON.stringify(tab)) fail(w, "Tabelle übersteht JSON nicht");
  kursPruefen(fail, w, def, INDUKTION_LEVEL, 2);
  const l1 = INDUKTION_LEVEL[0]!;
  const ok = (u: Record<string, number | boolean>) => pruefeZustand(l1, def, { ...levelStart(def, l1), ...u }).ok;
  if (!ok({ f: 2 }) || ok({ f: 1 }) || ok({ f: 2, Ng: 100 }) || ok({ f: 2, B: 0.6 }) || ok({ f: 2, versuch: 0 })) fail(w, "Level 1: Prüfung");
  if (!pruefeErgebnis(INDUKTION_LEVEL[1]!, 0.38).ok || pruefeErgebnis(INDUKTION_LEVEL[1]!, 0.5).ok) fail(w, "Level 2: Toleranz");
  // normalisieren und JSON
  const n = IN.normalisiere({ versuch: 9, B: 5, v: 0, N: 3, Idot: 9, Ni: 77, f: 0, Ng: 1, ring: 5, Rv: 1, U0: 100 });
  if (n.versuch !== 4 || n.B !== 1 || n.v !== IN.K.vMin || n.N !== 2 && n.N !== 4 || n.Idot !== IN.K.idMax || n.f !== IN.K.fMin || n.Ng !== 50 || n.ring !== 1 || n.Rv !== IN.K.rMin || n.U0 !== IN.K.uMax) fail(w, `Normalisieren: ${JSON.stringify(n)}`);
  if (JSON.stringify(IN.normalisiere(JSON.parse(JSON.stringify(z4)))) !== JSON.stringify(z4)) fail(w, "Zustand übersteht JSON nicht");
  // Zeitverlauf je Versuch
  const zt = def.zeit!;
  for (let v = 0; v <= 4; v++) {
    const s = def.normalisiere({ versuch: v, an: true });
    if (!(zt.ds(s) > 0) || !(zt.tempo(s) > 0) || !(zt.dauer(s) > 0)) fail(w, `Zeitverlauf Versuch ${v}`);
  }
  if (def.buehne!(def.normalisiere({ versuch: 4 })) !== false || def.buehne!(def.normalisiere({ versuch: 0 })) !== true) fail(w, "Bühne bei Selbstinduktion");
  for (let v = 0; v <= 4; v++) for (const an of [false, true]) for (const ring of [0, 1]) if (!inStatus(IN.normalisiere({ versuch: v, an, ring }))) fail(w, "Status leer");
}

// ---------------------------------------------------------------- Uhr, Verzeichnis, Texte

function uhrTest(fail: Fail) {
  const w = "Uhr";
  const u = new Uhr();
  u.ds = 1e-3; u.tempo = 0.5;
  let n = 0, t0 = 0;
  u.schritt = (ds, t) => { n++; t0 = t; if (ds !== 1e-3) fail(w, "Schritt hat nicht die feste Länge"); };
  u.vor(0.1);
  // 0,1 s · 0,5 = 50 ms Simulationszeit = 50 feste Schritte
  if (n !== 50 || Math.abs(u.t - 0.05) > 1e-12 || Math.abs(t0 - u.t) > 1e-12) fail(w, `Uhr: ${n} Schritte, t = ${u.t}`);
  u.vor(0.001);
  if (n !== 50) fail(w, "Ein Bruchteil eines Schritts rechnet nicht");
  u.vor(0.001);
  if (n !== 51) fail(w, "Der Rest summiert sich nicht");
  // Pause und Einzelschritt
  u.laeuft = false; u.vor(1);
  if (n !== 51) fail(w, "Pause rechnet weiter");
  u.weiter(0.01);
  if (n !== 61) fail(w, `Einzelschritt: ${n - 51} Schritte`);
  // Dauer: Einzelschuss hält an, Schleife beginnt von vorn
  const e = new Uhr();
  e.ds = 1e-2; e.dauer = 0.1; e.tempo = 1;
  e.vor(0.1); e.vor(0.1);
  if (!e.fertig || Math.abs(e.t - 0.1) > 1e-9) fail(w, `Einzelschuss: t = ${e.t}`);
  const ep = e.epoche;
  e.setLaeuft(true);
  if (e.fertig || e.t !== 0 || e.epoche !== ep + 1) fail(w, "Neustart nach dem Ende");
  const s = new Uhr();
  s.ds = 1e-2; s.dauer = 0.1; s.schleife = true;
  s.vor(0.095);
  s.vor(0.03);
  if (s.fertig || s.epoche < 1) fail(w, "Schleife beginnt nicht von vorn");
  // viel Zeit auf einmal: höchstens maxSchritte, kein Nachrechnen ohne Ende
  const g = new Uhr();
  g.ds = 1e-6; g.tempo = 100;
  let m = 0; g.schritt = () => { m++; };
  g.vor(10);
  if (m > g.maxSchritte) fail(w, `Zu viele Schritte in einem Bild: ${m}`);
  // Abonnenten
  const h = new Uhr();
  let ruf = 0; const ab = h.abonnieren(() => { ruf++; });
  h.aendere(); ab(); h.aendere();
  if (ruf !== 1) fail(w, "Abonnenten");
}

function registerTest(fail: Fail) {
  const w = "Verzeichnis";
  for (const id of ["schwingkreis", "kondensator", "rc-kreis", "induktion"]) {
    const e = SIMS[id];
    if (!e) { fail(w, `${id} fehlt im Verzeichnis`); continue; }
    if (e.def.id !== id) fail(w, `${id}: falsche Kennung`);
    // Standard ist ein gültiger Zustand, kennzahlen und status laufen
    const z = e.def.normalisiere(e.def.start);
    if (JSON.stringify(e.def.normalisiere(z)) !== JSON.stringify(z)) fail(w, `${id}: normalisiere ist nicht stabil`);
    if (!e.def.status(z) || !e.def.kennzahlen(z)) fail(w, `${id}: Status oder Kennzahlen leer`);
    if (e.def.zeit === undefined && id !== "kondensator") fail(w, `${id}: ohne Zeitverlauf`);
    if (e.def.regler.some((r) => r.art === "regler" && !(r.min! < r.max!))) fail(w, `${id}: Regler ohne Bereich`);
    for (const r of e.def.regler) if (r.wenn) for (const c of [r.wenn].flat()) if (!e.def.regler.some((x) => x.id === c.id)) fail(w, `${id}: Regler ${r.id} hängt von ${c.id} ab, den es nicht gibt`);
    // jeder Regler hat einen Wert im Standardzustand
    for (const r of e.def.regler) if (z[r.id] === undefined) fail(w, `${id}: Regler ${r.id} fehlt im Zustand`);
    // wahl: Standardwert ist eine Option
    for (const r of e.def.regler) if (r.art === "wahl" && !r.optionen!.some((o) => o.wert === z[r.id])) fail(w, `${id}: Standardwert von ${r.id} ist keine Option`);
  }
}

function textTest(fail: Fail) {
  const w = "Texte der Schaltungs-Simulationen";
  const texte: string[] = [];
  const sammle = (def: SimDef, level: KursLevel[]) => {
    for (const r of def.regler) { texte.push(r.name, r.an ?? "", r.aus ?? ""); for (const o of r.optionen ?? []) texte.push(o.name); }
    for (const s of def.spalten) texte.push(s.name);
    for (const a of def.auswertungen) texte.push(a.titel, a.hinweis);
    texte.push(def.titel, def.daten?.titel ?? "", ...(def.daten?.absaetze ?? []));
    for (const l of level) texte.push(l.titel, l.aufgabe, ...l.tipps, l.fragen?.vorher ?? "", l.fragen?.nachher ?? "", l.kriterien ?? "");
  };
  sammle(SCHWINGKREIS, SCHWING_LEVEL); sammle(KONDENSATOR, KOND_LEVEL); sammle(RC_KREIS, RC_LEVEL); sammle(INDUKTION, INDUKTION_LEVEL);
  for (const z of [{}, { schwingen: true }, { schwingen: true, R: 100 }, { schwingen: true, R: 900 }, { betrieb: 1 }]) texte.push(swStatus(SW.normalisiere(z)));
  for (const z of [{}, { getrennt: true }]) texte.push(koStatus(KO.normalisiere(z)));
  for (const z of [{}, { entladen: true }]) texte.push(rcStatus(RC.normalisiere(z)));
  for (let v = 0; v <= 4; v++) for (const an of [false, true]) for (const ring of [0, 1]) texte.push(inStatus(IN.normalisiere({ versuch: v, an, ring })));
  for (const t of texte) {
    // Formeln dürfen ein Minuszeichen haben: Gedankenstriche nur im Text außerhalb von $…$ suchen
    const ohneFormel = t.replace(/\$[^$]*\$/g, "");
    if (/[—–]/.test(t) || / - /.test(ohneFormel)) fail(w, `Gedankenstrich im Text: ${t}`);
    if (/"/.test(t)) fail(w, `gerades Anführungszeichen im Text: ${t}`);
    if (/\b(sin|cos|tan|ln|log)\s+[A-Za-zα-ωΑ-Ω]/.test(t)) fail(w, `Funktion ohne Klammern: ${t}`);
    if (/\.\./.test(t) && !/\.\.\./.test(t)) fail(w, `Doppelpunkt-Punkte im Text: ${t}`);
    // Formeln stehen zwischen Dollarzeichen: eine ungerade Zahl von Dollarzeichen ist ein Fehler
    if ((t.match(/\$/g)?.length ?? 0) % 2 !== 0) fail(w, `Dollarzeichen nicht paarig: ${t}`);
    // Einheiten gesetzt: keine nackten Einheiten mit Schrägstrich in Formeln
    if (/\\mathsf\{[A-Za-zµ]+\/[A-Za-zµ]+\}/.test(t)) fail(w, `Einheit mit Schrägstrich statt Bruch: ${t}`);
    // Doppelpunkt vor einer Rechnung: Rechnung steht nicht direkt hinter dem Doppelpunkt
    if (/: \$[^$]*=[^$]*\$\s*$/.test(t)) fail(w, `Doppelpunkt direkt vor einer Rechnung: ${t}`);
  }
  void feldEnergieL;
}
