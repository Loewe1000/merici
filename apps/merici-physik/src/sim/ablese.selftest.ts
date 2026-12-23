// Selbsttest „ablesen statt übernehmen“: Prüfung einer Ablesung, Übernehmen mit Ablese-Spalte, Auswertungs-Wächter, alte Tabellen, Lupen-Geometrie.
// Prüft nur die Bausteine (kern/ablese.ts, kern/messtabelle.ts); keine Simulation ist umgestellt, das Beispiel leitet sich vom Fadenstrahlrohr ab.
import { ablesungEintragen, auswerten, leereTabelle, offeneAblesungen, tabelleAusJson, uebernehmen, zeileGueltig } from "./kern/messtabelle";
import { aufSkala, imFenster, lupeStriche, lupeX, lupenFenster, lupenTipp, parallaxe, pruefeAblesung, tolFuer } from "./kern/ablese";
import { START } from "./fadenstrahl/physik";
import { FADENSTRAHL } from "./fadenstrahl/def";
import type { AuswertungDef, SimDef, SimZustand } from "./kern/typen";

type Fail = (where: string, message: string) => void;

const TOL = 0.00075;

/** Fadenstrahlrohr mit abgelesenem Radius, nur für diesen Test (die echte Simulation bleibt unverändert) */
const MIT_ABLESEN: SimDef = {
  ...FADENSTRAHL,
  spalten: FADENSTRAHL.spalten.map((s) => (s.id === "r" ? { ...s, modus: "ablesen" as const, ablesart: "radius" as const } : s)),
  messen(z, t) {
    const m = FADENSTRAHL.messen(z, t);
    return m.ok ? { ...m, ablesen: { r: { soll: m.werte.r!, tol: TOL } } } : m;
  },
  auswertungen: FADENSTRAHL.auswertungen.map((a, i): AuswertungDef => (i === 0 ? { ...a, konstant: ["I"] } : a)),
};

export function runAbleseSelftest(fail: Fail) {
  const w = "Ablesen";
  pruefeTest(fail, w);
  uebernehmenTest(fail, w);
  waechterTest(fail, w);
  altTest(fail, w);
  geoTest(fail, w);
}

function pruefeTest(fail: Fail, w: string) {
  const p = (e: number, art?: Parameters<typeof pruefeAblesung>[3]) => pruefeAblesung(0.04, 0.00075, e, art);
  if (!p(0.04).ok || !p(0.04).genau) fail(w, "exakter Wert nicht genau");
  if (!p(0.04075).ok || p(0.04075).genau) fail(w, "Wert am Rand (+tol) gilt nicht oder gilt als genau");
  if (!p(0.03925).ok) fail(w, "Wert am Rand (−tol) gilt nicht");
  if (p(0.0408).ok || p(0.0408).fehler !== "etwas-gross") fail(w, `knapp darüber: ${p(0.0408).fehler}`);
  if (p(0.0392).fehler !== "etwas-klein") fail(w, `knapp darunter: ${p(0.0392).fehler}`);
  if (p(0.055).fehler !== "weit-gross" || p(0.025).fehler !== "weit-klein") fail(w, "weit daneben ohne Richtung");
  if (p(0.08, "radius").fehler !== "durchmesser" || !/Durchmesser statt des Radius/.test(p(0.08, "radius").hinweis)) fail(w, "Durchmesser statt Radius nicht erkannt");
  if (p(0.08, "laenge").fehler !== "durchmesser" || /Durchmesser/.test(p(0.08, "laenge").hinweis)) fail(w, "Faktor 2 bei Länge: falsche Wortwahl");
  if (p(0.02, "radius").fehler !== "halb") fail(w, "Faktor 0,5 nicht erkannt");
  if (p(0.4).fehler !== "einheit-gross" || p(4).fehler !== "einheit-gross" || p(0.004).fehler !== "einheit-klein" || p(0.0004).fehler !== "einheit-klein") fail(w, "Faktor 10, 100, 0,1, 0,01 nicht erkannt");
  if (p(40).fehler !== "einheit-gross" || !/1000/.test(p(40).hinweis)) fail(w, "Faktor 1000 nicht erkannt");
  if (p(-0.04).fehler !== "vorzeichen") fail(w, "negative Länge nicht gemeldet");
  if (p(NaN).fehler !== "keine-zahl" || p(Infinity).fehler !== "keine-zahl") fail(w, "keine Zahl nicht gemeldet");
  if (pruefeAblesung(3, 0, 5, "zaehler").fehler !== "zaehler" || !pruefeAblesung(3, 0, 3, "zaehler").ok) fail(w, "Zähler");
  if (pruefeAblesung(0, 0.1, 0.05).ok !== true || pruefeAblesung(0, 0.1, 5).fehler !== "weit-gross") fail(w, "Sollwert 0");
  // Der Sollwert steht nie im Hinweis (weder SI noch in cm, auch nicht mit Komma)
  for (const e of [0.0392, 0.0408, 0.055, 0.08, 0.02, 0.4, 4, 0.004, -0.04, 0.0402]) {
    const h = p(e, "radius").hinweis;
    if (/4[,.]0|0[,.]04|\b4\b/.test(h)) fail(w, `Hinweis verrät den Sollwert: ${h}`);
  }
  if (lupenTipp(2) !== null || !lupenTipp(3)) fail(w, "Lupen-Tipp erst nach drei Fehlversuchen");
  if (tolFuer(0.001, "grundlegend") !== 0.001 || tolFuer(0.001, "erhoeht") !== 0.0005) fail(w, "tolFuer");
  if (aufSkala(0.04321, 0.001) !== 0.043 || Math.abs(parallaxe(0.01, 10) - 0.01 * Math.tan(10 * Math.PI / 180)) > 1e-12) fail(w, "aufSkala oder parallaxe");
}

function uebernehmenTest(fail: Fail, w: string) {
  const z = { ...START, U: 150, I: 1.5 } as SimZustand;
  const soll = FADENSTRAHL.messen(z);
  if (!soll.ok) { fail(w, "Basis nicht messbar"); return; }
  const r = soll.werte.r!;
  const e = uebernehmen(MIT_ABLESEN, z, leereTabelle());
  if (e.fehler || !e.zeile) { fail(w, `Übernehmen mit Ablese-Spalte: ${e.fehler}`); return; }
  const zeile = e.zeile;
  if ("r" in zeile.werte) fail(w, "Ablese-Spalte nicht leer");
  if (JSON.stringify(e.offen) !== '["r"]' || offeneAblesungen(zeile).join() !== "r") fail(w, "offene Spalte nicht gemeldet");
  if (zeile.ablesen?.r?.soll !== r || zeile.ablesen.r.tol !== TOL) fail(w, "Sollwert und Toleranz stehen nicht in der Zeile");
  if (zeile.einstellung?.I !== 1.5 || zeile.einstellung.U !== 150 || zeile.einstellung.heizung !== true) fail(w, "einstellung fehlt oder ist falsch");
  if (zeileGueltig(zeile) || zeileGueltig(zeile, MIT_ABLESEN.spalten)) fail(w, "offene Zeile gilt als gültig");
  // offene Zeilen zählen nicht für die Auswertung
  let tab = e.tabelle;
  for (const U of [60, 100, 200, 250]) tab = uebernehmen(MIT_ABLESEN, { ...z, U }, tab).tabelle;
  if (tab.zeilen.length !== 5 || !("fehler" in auswerten(MIT_ABLESEN.auswertungen[1]!, tab).ergebnis)) fail(w, "offene Zeilen zählen für die Auswertung");
  // gleiche Einstellung noch einmal: „doppelt“ vergleicht mit dem Sollwert der offenen Zeile
  if (!uebernehmen(MIT_ABLESEN, z, tab).fehler) fail(w, "doppelte Einstellung mit offener Zeile nicht erkannt");
  // falsche Ablesung: Tabelle bleibt, Hinweis ohne Sollwert
  const falsch = ablesungEintragen(MIT_ABLESEN, tab, zeile, "r", 2 * r);
  if (falsch.urteil.ok || falsch.tabelle !== tab || falsch.urteil.fehler !== "durchmesser") fail(w, "Durchmesser statt Radius gilt");
  // richtige Ablesung (innerhalb der Toleranz, nicht der Sollwert): steht so in der Tabelle
  const abgelesen = r + 0.0006;
  const gut = ablesungEintragen(MIT_ABLESEN, tab, zeile, "r", abgelesen);
  const neu = gut.tabelle.zeilen.find((x) => x.ablesen && x.werte.r === abgelesen);
  if (!gut.urteil.ok || !neu) fail(w, "gültige Ablesung nicht eingetragen");
  else {
    if (!zeileGueltig(neu, MIT_ABLESEN.spalten) || offeneAblesungen(neu).length) fail(w, "Zeile nach der Ablesung nicht gültig");
    if (gut.tabelle.zeilen.length !== tab.zeilen.length || gut.tabelle.zeilen.indexOf(neu) !== tab.zeilen.indexOf(zeile)) fail(w, "Zeile wandert beim Ablesen");
    if (neu.werte.r === r) fail(w, "Sollwert statt Eingabe gespeichert");
  }
  // Eingabe gleich beim Übernehmen
  const sofortFalsch = uebernehmen(MIT_ABLESEN, { ...z, U: 300 } as SimZustand, leereTabelle(), 30, undefined, { r: 1 });
  if (!sofortFalsch.fehler || sofortFalsch.tabelle.zeilen.length !== 0) fail(w, "falsche Eingabe beim Übernehmen gilt");
  const rU = FADENSTRAHL.messen({ ...z, U: 100 } as SimZustand);
  const sofortRichtig = rU.ok ? uebernehmen(MIT_ABLESEN, { ...z, U: 100 } as SimZustand, leereTabelle(), 30, undefined, { r: rU.werte.r! + 0.0004 }) : null;
  if (!sofortRichtig || sofortRichtig.fehler || sofortRichtig.offen || sofortRichtig.zeile?.werte.r !== (rU.ok ? rU.werte.r! + 0.0004 : 0)) fail(w, "richtige Eingabe beim Übernehmen");
  // Eine Ablesung für eine fremde Zeile oder Spalte ändert nichts
  if (ablesungEintragen(MIT_ABLESEN, tab, { werte: {} }, "r", 1).tabelle !== tab) fail(w, "fremde Zeile");
  // Worst-Case: alle Ablesungen um +tol bzw. −tol: e/m bleibt innerhalb 6 %
  for (const vz of [1, -1, 0]) {
    let t2 = leereTabelle();
    [100, 150, 200, 250, 300].forEach((U, i) => {
      const zz = { ...START, U, I: 1.5 } as SimZustand;
      const m = FADENSTRAHL.messen(zz);
      if (!m.ok) return;
      const ein = m.werte.r! + (vz === 0 ? (i % 2 ? 1 : -1) : vz) * TOL;
      const ue = uebernehmen(MIT_ABLESEN, zz, t2, 30, undefined, { r: ein });
      if (ue.fehler) fail(w, `Worst-Case-Ablesung abgelehnt: ${ue.fehler}`);
      t2 = ue.tabelle;
    });
    const l = auswerten(MIT_ABLESEN.auswertungen[0]!, t2);
    if ("fehler" in l.ergebnis) fail(w, `Worst-Case-Auswertung: ${l.ergebnis.fehler}`);
    else if (Math.abs(l.ergebnis.wert / 1.7588e11 - 1) > 0.06) fail(w, `Worst-Case e/m weicht um ${Math.round(Math.abs(l.ergebnis.wert / 1.7588e11 - 1) * 100)} % ab`);
  }
  // ohne Ablese-Spalte bleibt alles wie bisher: Wert in der Zeile, keine Sollwerte
  const alt = uebernehmen(FADENSTRAHL, z, leereTabelle());
  if (alt.offen || alt.zeile?.ablesen || alt.zeile?.werte.r !== r) fail(w, "Simulation ohne Ablese-Spalte verändert");
}

function waechterTest(fail: Fail, w: string) {
  const aus = MIT_ABLESEN.auswertungen[0]!;
  // feste Spannung, vier Ströme (Spalte I) und die Auswertung verlangt konstantes I
  let wechselnd = leereTabelle();
  for (const I of [1, 1.5, 2, 2.5]) { const m = uebernehmen(FADENSTRAHL, { ...START, U: 150, I } as SimZustand, wechselnd); wechselnd = m.tabelle; }
  const l = auswerten(aus, wechselnd);
  if (!("fehler" in l.ergebnis) || !/muss I bei allen Messungen gleich sein\. In deiner Tabelle ändert sich I\./.test(l.ergebnis.fehler)) fail(w, `Wächter: ${JSON.stringify(l.ergebnis)}`);
  if (l.fit !== null) fail(w, "Wächter liefert eine Gerade");
  // gleiche Ströme: Auswertung läuft
  let fest = leereTabelle();
  for (const U of [60, 100, 150, 200, 250]) fest = uebernehmen(FADENSTRAHL, { ...START, U, I: 1.5 } as SimZustand, fest).tabelle;
  if ("fehler" in auswerten(aus, fest).ergebnis) fail(w, "Wächter sperrt eine feste Reihe");
  // Regler aus der Einstellung: Spalte fehlt, Regler wechselt (alpha); Spalten und Regler gemischt, mehrere Größen
  let beide = leereTabelle();
  for (const [U, I] of [[100, 1], [150, 1.5], [200, 2]] as const) beide = uebernehmen(FADENSTRAHL, { ...START, U, I } as SimZustand, beide).tabelle;
  const mix = auswerten({ ...aus, konstant: ["heizung", "U", "I"] }, beide);
  if (!("fehler" in mix.ergebnis) || !/muss heizung, U und I bei allen/.test(mix.ergebnis.fehler) || !/ändern sich U und I\./.test(mix.ergebnis.fehler)) fail(w, `Wächter mit zwei Größen: ${JSON.stringify(mix.ergebnis)}`);
  if ("fehler" in auswerten({ ...aus, konstant: ["heizung"] }, beide).ergebnis && !/Spulenstrom/.test((auswerten({ ...aus, konstant: ["heizung"] }, beide).ergebnis as { fehler: string }).fehler)) fail(w, "Wächter mit gleichbleibendem Regler meldet etwas");
  const namen = auswerten({ ...aus, konstant: ["U", "I"] }, wechselnd, 3, { I: "Spulenstrom" });
  if (!("fehler" in namen.ergebnis) || !/muss U und Spulenstrom bei allen/.test(namen.ergebnis.fehler) || !/ändert sich Spulenstrom\./.test(namen.ergebnis.fehler)) fail(w, `Wächter mit Namen: ${JSON.stringify(namen.ergebnis)}`);
  // Zeilen ohne einstellung (alte Tabellen): Regler-Id kann nicht geprüft werden, kein Fehler
  const ohne = { zeilen: fest.zeilen.map(({ werte }) => ({ werte })) };
  if ("fehler" in auswerten({ ...aus, konstant: ["heizung"] }, ohne).ergebnis) fail(w, "Wächter ohne einstellung sperrt");
  const ohneWechsel = { zeilen: wechselnd.zeilen.map(({ werte }) => ({ werte })) };
  if (!/ändert sich I\./.test((auswerten(aus, ohneWechsel).ergebnis as { fehler: string }).fehler)) fail(w, "Wächter liest Spalte I nicht aus werte");
  // zu wenig Messungen: neutraler Hinweis zuerst
  if (!auswerten(aus, { zeilen: wechselnd.zeilen.slice(0, 2) }).zuWenig) fail(w, "zu wenig Messungen vor dem Wächter");
  // ohne konstant: keine Änderung
  if ("fehler" in auswerten({ ...aus, konstant: undefined }, fest).ergebnis) fail(w, "Auswertung ohne konstant");
}

function altTest(fail: Fail, w: string) {
  // alte Tabelle (ohne einstellung und ablesen) lädt unverändert, auch für Simulationen mit Ablese-Spalte
  const alt = { zeilen: [{ werte: { U: 100, I: 1.5, B: 0.001, r: 0.03 } }, { werte: { U: 150, I: 1.5, B: 0.001, r: 0.04 }, aufbau: "x" }] };
  for (const def of [FADENSTRAHL, MIT_ABLESEN]) {
    const t = tabelleAusJson(JSON.parse(JSON.stringify(alt)), def);
    if (JSON.stringify(t) !== JSON.stringify(alt)) fail(w, "alte Tabelle lädt nicht unverändert");
  }
  // neue Tabelle mit offener Zeile übersteht JSON; unvollständige Zeile ohne Ablese-Daten fällt weg
  const z = { ...START, U: 150, I: 1.5 } as SimZustand;
  const t = uebernehmen(MIT_ABLESEN, z, leereTabelle()).tabelle;
  const rund = tabelleAusJson(JSON.parse(JSON.stringify(t)), MIT_ABLESEN);
  if (JSON.stringify(rund) !== JSON.stringify(t) || rund.zeilen.length !== 1) fail(w, "offene Zeile übersteht JSON nicht");
  const ohneDaten = tabelleAusJson({ zeilen: [{ werte: { U: 100, I: 1.5, B: 0.001 } }] }, MIT_ABLESEN);
  if (ohneDaten.zeilen.length !== 0) fail(w, "unvollständige Zeile ohne Sollwert bleibt");
  const kaputt = tabelleAusJson({ zeilen: [{ werte: { U: 100, I: 1.5, B: 0.001 }, ablesen: { r: { soll: "x", tol: 1 } } }, { werte: { U: 1, I: 1, B: 1, r: 1 }, einstellung: { a: "b", I: 2, h: true }, ablesen: 7 }] }, MIT_ABLESEN);
  if (kaputt.zeilen.length !== 1 || JSON.stringify(kaputt.zeilen[0]!.einstellung) !== '{"I":2,"h":true}' || kaputt.zeilen[0]!.ablesen) fail(w, "kaputte Zusatzfelder werden nicht bereinigt");
  // Rundreise einer Tabelle mit einstellung für Simulationen ohne Ablese-Spalte
  const u = uebernehmen(FADENSTRAHL, z, leereTabelle()).tabelle;
  if (JSON.stringify(tabelleAusJson(JSON.parse(JSON.stringify(u)), FADENSTRAHL)) !== JSON.stringify(u) || !u.zeilen[0]!.einstellung) fail(w, "einstellung übersteht JSON nicht");
}

function geoTest(fail: Fail, w: string) {
  // Lupe: Fenster bleibt auf der Skala, enthält die Marke, Striche je Millimeter, Zahlen auf ganzen cm
  const f = lupenFenster(5.04, 2, 0, 12, 0.1);
  if (!imFenster(5.04, f) || f.bis - f.von < 1.99 || f.bis - f.von > 2.01) fail(w, `Lupenfenster: ${JSON.stringify(f)}`);
  const st = lupeStriche(f, 0.1, 10, 0);
  if (st.length < 20 || st.length > 22) fail(w, `Zahl der Striche: ${st.length}`);
  const gross = st.filter((s) => s.art === "gross").map((s) => s.wert);
  if (gross.some((x) => !Number.isInteger(x)) || gross.length < 1 || gross.length > 3) fail(w, `große Striche: ${gross}`);
  if (st.filter((s) => s.art === "mittel").some((s) => Math.abs(s.wert * 10 % 10 - 5) > 1e-6)) fail(w, "mittlere Striche liegen nicht auf halben cm");
  const werte = st.map((s) => s.wert);
  if (new Set(werte).size !== werte.length) fail(w, "doppelte Striche");
  for (const m of [0, 0.03, 5.04, 11.99, 12, 14, -3]) {
    const g = lupenFenster(m, 2, 0, 12, 0.1);
    if (g.von < -1e-9 || g.bis > 12 + 1e-9) fail(w, `Fenster verlässt die Skala bei ${m}`);
    if (m >= 0 && m <= 12 && !imFenster(m, g)) fail(w, `Fenster enthält die Marke ${m} nicht`);
    if (lupeX(g.von, g, 100) !== 0 || Math.abs(lupeX(g.bis, g, 100) - 100) > 1e-9) fail(w, "lupeX Ränder");
  }
  // sehr kleine Größen (Ladung in C): Reserve relativ, nicht absolut
  const q = { von: 2e-10, bis: 4e-10 };
  if (imFenster(1e-9, q) || imFenster(1e-10, q) || !imFenster(4e-10, q)) fail(w, "imFenster bei sehr kleinen Größen");
  if (pruefeAblesung(3e-10, 5e-12, 4e-10).ok || !pruefeAblesung(3e-10, 5e-12, 3.04e-10).ok) fail(w, "Ablesung bei sehr kleinen Größen");
  // Skala breiter als der Bereich: Fenster füllt die Skala
  const klein = lupenFenster(1, 5, 0, 3, 0.1);
  if (klein.von !== 0 || klein.bis !== 3) fail(w, "Fenster größer als Skala");
}
