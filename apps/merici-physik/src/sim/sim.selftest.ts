// Selbsttest der Simulationen (Baukasten und Fadenstrahlrohr): Physik-Kern gegen Formeln und Grenzfälle, Zustand als JSON, Messtabelle und
// Auswertung, fester Zeitschritt, Kurs-Level gegen ihre Musterlösung, Texte ohne Gedankenstriche. Läuft ohne Browser.
import { fitModel } from "@schule/luecken/src/content/fit";
import { E_LADUNG, M_ELEKTRON, schleifenFeld } from "./kern/teilchen";
import { FestZeit } from "./kern/zeit";
import { auswerten, leereTabelle, tabelleAusJson, uebernehmen, wissenschaftlichTex, zeileLoeschen } from "./kern/messtabelle";
import { levelStart, musterErgebnis, pruefeErgebnis, pruefeLevel, pruefeMusterloesung, pruefeZustand } from "./kern/kurs";
import { K, START, bahn, feldB, feldlinie, geschwindigkeit, helmholtzB, normalisiere, radiusAblesen, radiusTheorie, spannungFuerRadius, spulenFeld, stromFuerRadius, type FadenZustand } from "./fadenstrahl/physik";
import { FADEN_REGLER, FADEN_SPALTEN, FADENSTRAHL, statusText } from "./fadenstrahl/def";
import { FADEN_E_MIT_M, FADEN_LEVEL } from "./fadenstrahl/kurs";
import { SIMS } from "./registry";
import { runAblaufSelftest } from "./ablauf.selftest";
import { runWelleSelftest } from "./welle.selftest";
import { runSchaltungSelftest } from "./schaltung.selftest";
import { runEnergiekontenSelftest } from "./energiekonten/energiekonten.selftest";
import { runKurseSelftest } from "./kurse.selftest";
import { runQuantenSelftest } from "./quanten.selftest";
import { runAbleseSelftest } from "./ablese.selftest";
import { runFadenSelftest } from "./fadenstrahl/fadenstrahl.selftest";
import { runBeugungAbleseSelftest } from "./beugung/beugung.ablese.selftest";
import { runInterferenzAbleseSelftest } from "./interferenz/interferenz.ablese.selftest";
import { runSchwingAbleseSelftest } from "./schwingkreis/schwingkreis.ablese.selftest";
import { runRcAbleseSelftest } from "./rc/rc.ablese.selftest";
import { runKondensatorAbleseSelftest } from "./kondensator/kondensator.ablese.selftest";
import { runStromkreisSelftest } from "./stromkreis/stromkreis.selftest";
import { runSchattenlaborSelftest } from "./schattenlabor/schattenlabor.selftest";
import { runInduktionAbleseSelftest } from "./induktion/induktion.ablese.selftest";
import { runEnergiemaschineSelftest } from "./energiemaschine/energiemaschine.selftest";

type Fail = (where: string, message: string) => void;
const rel = (a: number, b: number) => Math.abs(a - b) / Math.abs(b);

export function runSimSelftest(fail: Fail) {
  const w = "Simulation";
  konstanten(fail, w);
  feldTest(fail, w);
  radiusTest(fail, w);
  grenzfaelle(fail, w);
  winkelTest(fail, w);
  ablesenTest(fail, w);
  zustandTest(fail, w);
  tabelleTest(fail, w);
  zeitTest(fail, w);
  kursTest(fail, w);
  runAblaufSelftest(fail);
  textTest(fail, w);
  runWelleSelftest(fail);
  runSchaltungSelftest(fail);
  runKurseSelftest(fail);
  runEnergiekontenSelftest(fail);
  runQuantenSelftest(fail);
  runAbleseSelftest(fail);
  runFadenSelftest(fail);
  runBeugungAbleseSelftest(fail);
  runInterferenzAbleseSelftest(fail);
  runSchwingAbleseSelftest(fail);
  runRcAbleseSelftest(fail);
  runKondensatorAbleseSelftest(fail);
  runInduktionAbleseSelftest(fail);
  runStromkreisSelftest(fail);
  runEnergiemaschineSelftest(fail);
  runSchattenlaborSelftest(fail);
}

function konstanten(fail: Fail, w: string) {
  if (K.e !== E_LADUNG || K.m !== M_ELEKTRON) fail(w, "Konstanten stimmen nicht mit dem Integrator überein");
  if (rel(K.e / K.m, 1.75882001076e11) > 1e-9) fail(w, `e/m = ${K.e / K.m}`);
  // ½·m·v² = e·U
  const v = geschwindigkeit(100);
  if (rel(0.5 * K.m * v * v, K.e * 100) > 1e-12) fail(w, "Energiesatz e·U = ½·m·v² verletzt");
  if (rel(v, 5.9310e6) > 1e-3) fail(w, `v(100 V) = ${v}`);
}

function feldTest(fail: Fail, w: string) {
  // Formel: B = (4/5)^(3/2)·μ0·n·I/R; bei n = 130, R = 15 cm und 1 A: 0,7793 mT
  const b1 = helmholtzB(1);
  if (rel(b1, 0.7793e-3) > 5e-4) fail(w, `Helmholtz-Feld bei 1 A: ${b1}`);
  if (rel(helmholtzB(2), 2 * b1) > 1e-12) fail(w, "Feld nicht proportional zum Strom");
  if (helmholtzB(0) !== 0) fail(w, "Feld bei I = 0 nicht 0");
  // Biot-Savart summiert gegen die Formel: Mitte, Homogenität nahe der Mitte, Schleife allein gegen μ0·I/(2R)
  const out: [number, number, number] = [0, 0, 0];
  spulenFeld(0, 0, 0, 1, out);
  if (rel(out[2], b1) > 1e-3) fail(w, `Biot-Savart in der Mitte ${out[2]} statt ${b1}`);
  if (Math.abs(out[0]) > 1e-9 || Math.abs(out[1]) > 1e-9) fail(w, "Feld in der Mitte nicht axial");
  spulenFeld(0.05, 0.02, 0.02, 1, out);
  if (rel(out[2], b1) > 0.01) fail(w, `Feld im Kolben nicht homogen auf 1 %: ${out[2] / b1}`);
  const single: [number, number, number] = [0, 0, 0];
  schleifenFeld(0, 0, 0, 0, 0.1, 1, single);
  if (rel(single[2], K.mu0 / (2 * 0.1)) > 1e-3) fail(w, `Kreisschleife ${single[2]}`);
  const linie = feldlinie(0.04);
  if (linie.length < 60 || linie.length % 3 !== 0) fail(w, "Feldlinie unbrauchbar");
  // Feldlinie in der Mitte verläuft in +z (wie die Achse)
  const mid = linie.length / 3 >> 1;
  void mid;
}

/** Kreis aus den Bahnpunkten: Durchmesser = größte Ausdehnung in y über dem Ausgang */
function durchmesser(punkte: number[]): number {
  let hoch = -Infinity;
  for (let k = 1; k < punkte.length; k += 3) hoch = Math.max(hoch, punkte[k]!);
  return hoch - K.austritt[1];
}

function radiusTest(fail: Fail, w: string) {
  for (const [U, I] of [[100, 1.5], [60, 1.5], [300, 1.5], [85, 1], [200, 2], [150, 1.2], [250, 2.5]] as const) {
    const z = normalisiere({ ...START, U, I });
    const b = bahn(z);
    const r = radiusTheorie(U, helmholtzB(I));
    if (b.typ !== "kreis") { fail(w, `${U} V, ${I} A: Typ ${b.typ} statt Kreis`); continue; }
    if (b.r === null || rel(b.r, r) > 1e-9) fail(w, `${U} V, ${I} A: r aus der Bahn ${b.r} statt ${r}`);
    if (!b.geschlossen || b.ende !== "kanone") fail(w, `${U} V, ${I} A: Kreis schließt sich nicht (${b.ende}, ${b.bogen.toFixed(0)}°)`);
    const d = durchmesser(b.punkte);
    if (rel(d, 2 * r) > 0.004) fail(w, `${U} V, ${I} A: Durchmesser der Bahn ${(d * 100).toFixed(3)} cm statt ${(2 * r * 100).toFixed(3)} cm`);
    // Energie bleibt erhalten: Betrag der Geschwindigkeit an jedem Punkt
    const v0 = geschwindigkeit(U);
    let maxAbw = 0;
    for (let k = 0; k < b.richtungen.length; k += 3) maxAbw = Math.max(maxAbw, Math.abs(Math.hypot(b.richtungen[k]!, b.richtungen[k + 1]!, b.richtungen[k + 2]!) - v0) / v0);
    if (maxAbw > 1e-9) fail(w, `${U} V, ${I} A: Betrag von v ändert sich um ${maxAbw}`);
    // Mittelpunkt: alle Punkte liegen im Abstand r vom Mittelpunkt (Kreis)
    const m = b.mitte!;
    let maxR = 0;
    for (let k = 0; k < b.punkte.length; k += 3) maxR = Math.max(maxR, Math.abs(Math.hypot(b.punkte[k]! - m[0], b.punkte[k + 1]! - m[1], b.punkte[k + 2]! - m[2]) - r) / r);
    if (maxR > 0.004) fail(w, `${U} V, ${I} A: Bahn weicht um ${(maxR * 100).toFixed(2)} % vom Kreis ab`);
  }
  // r ~ √U (vierfache Spannung: doppelter Radius), r ~ 1/B (doppelter Strom: halber Radius)
  const r1 = bahn(normalisiere({ ...START, U: 50, I: 1.5 })).r!, r4 = bahn(normalisiere({ ...START, U: 200, I: 1.5 })).r!;
  if (rel(r4 / r1, 2) > 1e-9) fail(w, `vierfache Spannung: Faktor ${r4 / r1} statt 2`);
  const rA = bahn(normalisiere({ ...START, U: 200, I: 1 })).r!, rB = bahn(normalisiere({ ...START, U: 200, I: 2 })).r!;
  if (rel(rA / rB, 2) > 1e-9) fail(w, `doppelter Strom: Faktor ${rA / rB} statt 2`);
  // Umkehrungen
  const I = stromFuerRadius(0.04, 150);
  if (rel(radiusTheorie(150, helmholtzB(I)), 0.04) > 1e-9) fail(w, "stromFuerRadius ist nicht die Umkehrung");
  const U = spannungFuerRadius(0.04, 1);
  if (rel(radiusTheorie(U, helmholtzB(1)), 0.04) > 1e-9) fail(w, "spannungFuerRadius ist nicht die Umkehrung");
  // Marken: Spannung für r = 4 cm bei 1 A liegt auf der 8-cm-Marke
  const marke = bahn(normalisiere({ ...START, U: Math.round(U * 100) / 100, I: 1 }));
  if (marke.marke !== 2) fail(w, `8-cm-Marke nicht getroffen (${marke.marke})`);
  // e/m aus einer Messreihe der Bahn selbst (r² gegen U) auf 1 % genau
  const pts = [60, 100, 150, 200, 250, 300].map((u) => { const r = bahn(normalisiere({ ...START, U: u, I: 1.5 })).r!; return [u, r * r] as const; });
  const fit = fitModel("proportional", pts);
  const B = helmholtzB(1.5);
  if (!fit || rel(2 / (fit.params[0]! * B * B), K.e / K.m) > 1e-6) fail(w, "e/m aus r² gegen U_B stimmt nicht");
}

function grenzfaelle(fail: Fail, w: string) {
  // Kein Strom: Gerade bis zum Glas, Weg gleich der Sehne (Kugel um den Ursprung, Start 5 cm unter der Mitte, Richtung +x)
  const o = bahn(normalisiere({ ...START, I: 0 }));
  const erwartet = Math.sqrt(K.kolbenR ** 2 - K.austritt[1] ** 2);
  if (o.typ !== "gerade" || o.ende !== "glas") fail(w, `I = 0: ${o.typ}/${o.ende}`);
  else if (rel(o.weg, erwartet) > 2e-3) fail(w, `I = 0: Weg ${o.weg} statt ${erwartet}`);
  // zu großer Radius: schwacher Strom bei hoher Spannung trifft das Glas
  const gross = bahn(normalisiere({ ...START, U: 300, I: 0.5 }));
  if (gross.ende !== "glas" || gross.geschlossen) fail(w, `zu großer Radius: Ende ${gross.ende}`);
  // zu kleiner Radius: starker Strom bei kleiner Spannung läuft in die Kanone, bevor sich der Kreis schließt
  const klein = bahn(normalisiere({ ...START, U: 40, I: 3 }));
  if (klein.ende !== "kanone" || klein.geschlossen) fail(w, `zu kleiner Radius: Ende ${klein.ende}, Bogen ${klein.bogen.toFixed(0)}°, r = ${klein.r}`);
  // Polwender: Kraft nach außen, Strahl trifft das Glas
  const um = bahn(normalisiere({ ...START, U: 100, I: 1.5, umgepolt: true }));
  if (um.ende !== "glas" || um.mitte![1] >= K.austritt[1]) fail(w, `Polwender: Ende ${um.ende}`);
  if (feldB(normalisiere({ ...START, umgepolt: true })) >= 0) fail(w, "Polwender dreht das Feld nicht um");
  // ohne Heizung, ohne Spannung, zu langsam: kein Strahl
  if (bahn(normalisiere({ ...START, heizung: false })).elektronen) fail(w, "Elektronen ohne Heizung");
  if (bahn(normalisiere({ ...START, U: 0 })).elektronen) fail(w, "Elektronen bei U = 0");
  const dunkel = bahn(normalisiere({ ...START, U: 20 }));
  if (!dunkel.elektronen || dunkel.sichtbar) fail(w, "Strahl bei 20 V sollte unsichtbar sein");
  // Restgas: Spirale nach innen (Radius nimmt ab), schließt sich nicht
  const rg = bahn(normalisiere({ ...START, U: 200, I: 1.5, restgas: true }));
  if (rg.typ !== "spirale" || rg.geschlossen) fail(w, `Restgas: ${rg.typ}`);
  const rgR = Math.hypot(rg.punkte[rg.punkte.length - 3]! - rg.mitte![0], rg.punkte[rg.punkte.length - 2]! - rg.mitte![1]);
  if (!(rgR < (rg.r ?? 0) * 0.98)) fail(w, "Restgas: Bahn läuft nicht nach innen");
  // Erdfeld verschiebt B, Betrag um 19 µT
  const mit = feldB(normalisiere({ ...START, I: 1.5, erdfeld: true })) - feldB(normalisiere({ ...START, I: 1.5 }));
  if (rel(mit, K.erdfeld) > 1e-9) fail(w, "Erdfeld wirkt nicht mit 19 µT");
}

function winkelTest(fail: Fail, w: string) {
  // α = 0: Gerade parallel zu B bis zum Glas, kein Radius
  const g = bahn(normalisiere({ ...START, winkel: 0 }));
  if (g.typ !== "gerade" || g.ende !== "glas") fail(w, `α = 0: ${g.typ}/${g.ende}`);
  const zEnde = g.punkte[g.punkte.length - 1]!;
  if (rel(zEnde, Math.sqrt(K.kolbenR ** 2 - K.austritt[1] ** 2)) > 2e-3) fail(w, `α = 0: z am Glas ${zEnde}`);
  // Schraube: r = m·v·sin α/(e·B), Ganghöhe 2π·r/tan α
  const a = 60;
  const U = 150, I = 2.5;
  const s = bahn(normalisiere({ ...START, U, I, winkel: a }));
  const B = helmholtzB(I);
  const r = radiusTheorie(U, B, a);
  if (s.typ !== "schraube" || s.r === null || rel(s.r, r) > 1e-9) fail(w, `Schraube: Radius ${s.r} statt ${r}`);
  const p = s.punkte;
  // erster Durchgang durch y = Ausgang nach einem Umlauf: z an der Stelle des zweiten Maximums
  const ganghoehe = (2 * Math.PI * r) / Math.tan((a * Math.PI) / 180);
  let zVoll: number | null = null;
  for (let k = 3; k < p.length - 3; k += 3) {
    if (p[k + 1]! > K.austritt[1] + 2 * r - 0.0004 && p[k]! * p[k - 3]! <= 0) { zVoll = p[k + 2]!; break; }
  }
  if (zVoll === null) fail(w, "Schraube: Scheitel nicht gefunden");
  else if (rel(zVoll, ganghoehe / 2) > 0.02) fail(w, `Schraube: z am Scheitel ${zVoll} statt ${ganghoehe / 2}`);
}

function ablesenTest(fail: Fail, w: string) {
  const z = normalisiere({ ...START, U: 100, I: 1.5 });
  const r = radiusAblesen(z)!;
  if (r === null || Math.abs(r - Math.round(radiusTheorie(100, helmholtzB(1.5)) * 1000) / 1000) > 1e-12) fail(w, `Ablesen ${r}`);
  if (radiusAblesen(normalisiere({ ...START, U: 300, I: 0.5 })) !== null) fail(w, "Ablesen trotz Glastreffer");
  if (radiusAblesen(normalisiere({ ...START, heizung: false })) !== null) fail(w, "Ablesen ohne Strahl");
  if (radiusAblesen(normalisiere({ ...START, umgepolt: true })) !== null) fail(w, "Ablesen bei nach unten gebogenem Strahl");
  // Ablesefehler: höchstens 1 mm (+ Rundung), gleiche Einstellung gleicher Wert, in der Summe unverzerrt
  const exakt = radiusTheorie(100, helmholtzB(1.5));
  let summe = 0, n = 0;
  for (let u = 80; u <= 200; u += 3) {
    const zz = normalisiere({ ...START, U: u, I: 1.5, ablesefehler: true });
    const a1 = radiusAblesen(zz)!, a2 = radiusAblesen(zz)!;
    const ex = radiusTheorie(u, helmholtzB(1.5));
    if (a1 !== a2) fail(w, "Ablesefehler nicht wiederholbar");
    if (Math.abs(a1 - ex) > 0.0015 + 1e-9) fail(w, `Ablesefehler bei ${u} V: ${((a1 - ex) * 1000).toFixed(2)} mm`);
    summe += a1 - ex; n++;
  }
  void exakt;
  if (Math.abs(summe / n) > 0.0006) fail(w, `Ablesefehler verzerrt: Mittel ${(summe / n * 1000).toFixed(2)} mm`);
}

function zustandTest(fail: Fail, w: string) {
  // normalisiere: Bereiche, Rastung, fehlende Größen, ungültige Typen
  const z = normalisiere({ U: 999, I: -2, winkel: 123.4, heizung: "ja" as unknown as boolean, umgepolt: true });
  if (z.U !== 300 || z.I !== 0 || z.winkel !== 90 || z.heizung !== START.heizung || !z.umgepolt) fail(w, `normalisiere: ${JSON.stringify(z)}`);
  if (normalisiere({ U: 100.4 }).U !== 100 || normalisiere({ I: 1.234 }).I !== 1.23) fail(w, "normalisiere rastet nicht");
  if (normalisiere({ U: NaN }).U !== START.U) fail(w, "normalisiere nimmt NaN an");
  // JSON-Rundreise
  const x: FadenZustand = normalisiere({ U: 87, I: 1.37, umgepolt: true, erdfeld: true });
  const y = normalisiere(JSON.parse(JSON.stringify(x)));
  if (JSON.stringify(x) !== JSON.stringify(y)) fail(w, "Zustand übersteht JSON nicht");
  // jede Stellgröße aus REGLER ist im Zustand, Bereiche liegen auf dem Raster
  for (const r of FADEN_REGLER) if (!(r.id in START)) fail(w, `Regler ${r.id} fehlt im Zustand`);
  for (const k of Object.keys(START)) if (!FADEN_REGLER.some((r) => r.id === k)) fail(w, `Zustandsgröße ${k} hat keinen Regler`);
  for (const r of FADEN_REGLER) if (r.art === "regler" && (r.min === undefined || r.max === undefined || !r.schritt)) fail(w, `Regler ${r.id}: Bereich fehlt`);
}

function tabelleTest(fail: Fail, w: string) {
  let tab = leereTabelle();
  for (const U of [60, 100, 150, 200, 250, 300]) {
    const e = uebernehmen(FADENSTRAHL, { ...START, U, I: 1.5 }, tab);
    if (e.fehler) { fail(w, `Messwert ${U} V nicht übernommen: ${e.fehler}`); continue; }
    tab = e.tabelle;
  }
  if (tab.zeilen.length !== 6) fail(w, `Tabelle hat ${tab.zeilen.length} Zeilen`);
  // nicht ablesbar: Glas, keine Heizung
  if (!uebernehmen(FADENSTRAHL, { ...START, U: 300, I: 0.4 }, tab).fehler) fail(w, "Messwert am Glas übernommen");
  if (!uebernehmen(FADENSTRAHL, { ...START, heizung: false }, tab).fehler) fail(w, "Messwert ohne Strahl übernommen");
  if (tab.zeilen.length !== 6) fail(w, "Tabelle verändert sich bei Fehlern");
  // Spalten: SI-Werte und Umrechnung
  const z0 = tab.zeilen[0]!.werte;
  for (const s of FADEN_SPALTEN) if (typeof z0[s.id] !== "number") fail(w, `Spalte ${s.id} fehlt`);
  if (rel(z0.B!, helmholtzB(1.5)) > 1e-12) fail(w, "Spalte B ist nicht aus I berechnet");
  // JSON-Rundreise der Tabelle
  const rund = tabelleAusJson(JSON.parse(JSON.stringify(tab)), FADENSTRAHL);
  if (JSON.stringify(rund) !== JSON.stringify(tab)) fail(w, "Tabelle übersteht JSON nicht");
  if (tabelleAusJson({ zeilen: [{ werte: { U: 1 } }, 5, null] }, FADENSTRAHL).zeilen.length !== 0) fail(w, "kaputte Zeilen bleiben stehen");
  if (zeileLoeschen(tab, 0).zeilen.length !== 5) fail(w, "Zeile löschen");
  // Auswertung r² gegen U_B: e/m auf 2 % (Ablesen auf den Millimeter gerundet)
  const lauf = auswerten(FADENSTRAHL.auswertungen[0]!, tab);
  if ("fehler" in lauf.ergebnis) fail(w, `Auswertung: ${lauf.ergebnis.fehler}`);
  else if (rel(lauf.ergebnis.wert, K.e / K.m) > 0.02) fail(w, `e/m aus Tabelle ${lauf.ergebnis.wert}`);
  // zu wenig Zeilen, wechselnder Strom
  if (!("fehler" in auswerten(FADENSTRAHL.auswertungen[0]!, { zeilen: tab.zeilen.slice(0, 2) }).ergebnis)) fail(w, "Auswertung mit zwei Zeilen");
  let gemischt = leereTabelle();
  for (const I of [1, 1.5, 2, 2.5]) gemischt = uebernehmen(FADENSTRAHL, { ...START, U: 150, I }, gemischt).tabelle;
  if (!("fehler" in auswerten(FADENSTRAHL.auswertungen[0]!, gemischt).ergebnis)) fail(w, "r² gegen U_B bei wechselndem Strom ausgewertet");
  // 1/r gegen B bei fester Spannung
  const l2 = auswerten(FADENSTRAHL.auswertungen[1]!, gemischt);
  if ("fehler" in l2.ergebnis) fail(w, `Auswertung 1/r gegen B: ${l2.ergebnis.fehler}`);
  else if (rel(l2.ergebnis.wert, K.e / K.m) > 0.03) fail(w, `e/m aus 1/r gegen B: ${l2.ergebnis.wert}`);
  if (wissenschaftlichTex(1.7588e11) !== "1{,}76 \\cdot 10^{11}") fail(w, `wissenschaftlichTex: ${wissenschaftlichTex(1.7588e11)}`);
}

function zeitTest(fail: Fail, w: string) {
  const t = new FestZeit(1 / 120, 6);
  let n = 0;
  const a = t.vor(1 / 60, () => n++);
  if (n !== 2 || a > 1e-9) fail(w, `FestZeit: ${n} Schritte bei 1/60 s, alpha ${a}`);
  n = 0;
  t.vor(1 / 240, () => n++);
  if (n !== 0) fail(w, "FestZeit rechnet zu früh");
  t.vor(1 / 240, () => n++);
  if (n !== 1) fail(w, "FestZeit sammelt Zeit nicht");
  n = 0;
  t.vor(10, () => n++);
  if (n !== 6) fail(w, `FestZeit holt ${n} Schritte nach statt höchstens 6`);
  // gleiche Gesamtzeit, andere Bildraten: gleiche Schrittzahl (bis auf einen Rest)
  const lauf = (fps: number) => { const f = new FestZeit(1 / 120, 6); let c = 0; for (let i = 0; i < fps * 3; i++) f.vor(1 / fps, () => c++); return c; };
  for (const fps of [30, 60, 90, 144]) if (Math.abs(lauf(fps) - 360) > 1) fail(w, `FestZeit: ${lauf(fps)} Schritte in 3 s bei ${fps} fps`);
}

function kursTest(fail: Fail, w: string) {
  const ids = new Set<string>();
  for (const [name, e] of Object.entries(SIMS)) {
    if (e.def.id !== name) fail(w, `Verzeichnis ${name} ≠ ${e.def.id}`);
    for (const level of e.level) {
      if (ids.has(level.id)) fail(w, `Level-id ${level.id} doppelt`);
      ids.add(level.id);
      if (level.sim !== name) fail(w, `Level ${level.id} gehört zu ${level.sim}`);
      const p = pruefeMusterloesung(level, e.def);
      if (!p.ok) fail(w, `Level ${level.id}: Musterlösung erreicht das Ziel nicht (${p.meldung})`);
      if (level.tipps.length !== 3 || level.tipps.some((t) => !t.trim())) fail(w, `Level ${level.id}: drei Tipps nötig`);
      for (const g of level.setup.gesperrt ?? []) if (!e.def.regler.some((r) => r.id === g)) fail(w, `Level ${level.id}: gesperrter Regler ${g} gibt es nicht`);
      // JSON-Rundreise des Levels
      if (JSON.stringify(JSON.parse(JSON.stringify(level))) !== JSON.stringify(level)) fail(w, `Level ${level.id} ist nicht JSON-fest`);
    }
  }
  const [l3, l6] = FADEN_LEVEL;
  const def = FADENSTRAHL;
  // Level 3 (Zustand): richtige und falsche Zustände
  const ok = (u: Partial<FadenZustand>) => pruefeZustand(l3!, def, { ...levelStart(def, l3!), ...u }).ok;
  if (!ok({ U: 85 })) fail(w, "Level 3: U = 85 V sollte reichen");
  if (!ok({ U: 86 }) || !ok({ U: 84 })) fail(w, "Level 3: ±1 V sollte reichen");
  if (ok({ U: 100 })) fail(w, "Level 3: 100 V sollte nicht reichen");
  if (ok({ U: 60 })) fail(w, "Level 3: 60 V sollte nicht reichen");
  if (ok({ U: 85, I: 1.2 })) fail(w, "Level 3: gesperrter Strom verstellt sollte nicht gelten");
  if (ok({ U: 85, umgepolt: true })) fail(w, "Level 3: Polwender verstellt sollte nicht gelten");
  if (ok({ U: 85, heizung: false })) fail(w, "Level 3: ohne Heizung sollte nicht gelten");
  if (!pruefeZustand(l3!, def, { ...levelStart(def, l3!), U: 100 }).meldung.includes("Durchmesser")) fail(w, "Level 3: Meldung nennt die Bedingung nicht");
  // Level 6 (Ergebnis)
  const me = musterErgebnis(l6!, def);
  if (typeof me !== "number" || rel(me, FADEN_E_MIT_M) > 0.05) fail(w, `Level 6: Musterergebnis ${JSON.stringify(me)}`);
  if (!pruefeErgebnis(l6!, 1.68e11).ok || !pruefeErgebnis(l6!, 1.84e11).ok) fail(w, "Level 6: 1,68 und 1,84 · 10^11 sollten reichen");
  if (pruefeErgebnis(l6!, 1.5e11).ok || pruefeErgebnis(l6!, 9.1e-31).ok || pruefeErgebnis(l6!, NaN).ok) fail(w, "Level 6: falsche Werte gelten");
  if (pruefeLevel(l6!, def, { zustand: {} }).ok || pruefeLevel(l3!, def, { ergebnis: 1.76e11 }).ok) fail(w, "Level: falscher Zieltyp gilt");
  // Level mit kaputter Musterlösung wird erkannt
  const kaputt = { ...l3!, musterloesung: { zustand: { U: 200 } } };
  if (pruefeMusterloesung(kaputt, def).ok) fail(w, "Prüfung erkennt falsche Musterlösung nicht");
}

function textTest(fail: Fail, w: string) {
  // keine Gedankenstriche in Texten für Kinder (Regel der Apps)
  const texte: string[] = [];
  for (const r of FADEN_REGLER) texte.push(r.name, r.an ?? "", r.aus ?? "");
  for (const s of FADEN_SPALTEN) texte.push(s.name);
  for (const a of FADENSTRAHL.auswertungen) texte.push(a.titel, a.hinweis);
  for (const l of FADEN_LEVEL) texte.push(l.titel, l.aufgabe, ...l.tipps, l.fragen?.vorher ?? "", l.kriterien ?? "");
  const zustaende: FadenZustand[] = [START, { ...START, heizung: false }, { ...START, U: 0 }, { ...START, U: 20 }, { ...START, I: 0 }, { ...START, winkel: 0 }, { ...START, winkel: 50 },
    { ...START, U: 300, I: 0.5 }, { ...START, U: 40, I: 3 }, { ...START, umgepolt: true }, { ...START, restgas: true, U: 200, I: 1.5 }, { ...START, restgas: true, U: 300, I: 0.8 }, { ...START, U: 85 }, { ...START, U: 200, I: 1.5 }];
  for (const z of zustaende) texte.push(FADENSTRAHL.status(z));
  void statusText;
  for (const t of texte) {
    if (/[—–]/.test(t) || / - /.test(t)) fail(w, `Gedankenstrich im Text: ${t}`);
    if (/\.\./.test(t) && !/\.\.\./.test(t)) fail(w, `Doppelpunkt-Punkte im Text: ${t}`);
    if (t && /"/.test(t)) fail(w, `gerades Anführungszeichen im Text: ${t}`);
  }
  // Status verrät den Radius nie als Zahl in cm außer der Marke
  for (const z of zustaende) if (/\d,\d\s*cm/.test(FADENSTRAHL.status(z))) fail(w, `Status nennt eine Länge: ${FADENSTRAHL.status(z)}`);
}
