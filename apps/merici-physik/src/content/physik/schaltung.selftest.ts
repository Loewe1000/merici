// Selbsttest der Zeichenformate „schaltplan“ und „strahlengang“ (netz.ts, schaltplan.ts, schaltgeo.ts, strahlen.ts): Löser gegen Handrechnung,
// Musterlösungen richtig, Fehlerarten mit eigener Rückmeldung (Teile fehlen, Klemme offen, Kurzschluss, Messgerät falsch, nicht in Reihe/parallel,
// Verhalten, Wechselschaltung, LED), Lesen/Stellen/Werte, Optik unabhängig nachgerechnet (Reflexion, Snellius, Linsengleichung, Hauptstrahlen),
// Toleranzen, Texte ohne Gedankenstriche.
import { checkGap, collectGaps, solutionInput } from "../check";
import { SCHALTPLAN_SAMPLE_SPECS, STRAHLENGANG_SAMPLE_SPECS } from "../../ui/physikSamplesSchaltung";
import { loeseNetz } from "./netz";
import { anfangsZustand, aufbauMesswerte, berechne, checkSchaltGap, gesamtnetz, liegenInReihe, liegenParallel, schaltLeer, schaltSolution, stellenLoesung, warumAus, werteAufgabe } from "./schaltplan";
import { belegtePunkte, klemmenPunkte, koerperMitte } from "./schaltgeo";
import { bildweite, brechungAufgabe, brechungswinkel, brich, checkStrahlGap, grenzwinkel, hauptstrahlen, linsenAufgabe, lochkameraAufgabe, massstab, richtung, schattenAufgabe, spiegelAufgabe, spiegele, strahlSolution, TOL_WINKEL, winkelDiff } from "./strahlen";
import type { Content, GapInput, Punkt2, SchaltGap, Step, StrahlGap } from "../types";

type Fail = (where: string, message: string) => void;
type SchaltInput = Extract<GapInput, { kind: "schaltplan" }>;
type StrahlInput = Extract<GapInput, { kind: "strahlengang" }>;
const code = (v: { status: string; code?: string }) => (v.status === "ok" ? "ok" : `${v.status}:${v.code ?? ""}`);
const near = (a: number, b: number, eps = 1e-6) => Math.abs(a - b) <= eps;
/** Regel „erste Rückmeldung = Denkfrage“: nennt keine Ursache (wo der Kreis unterbrochen, überbrückt, falsch herum ist) und stellt eine Frage */
const URSACHENWORT = /unterbrochen|überbrückt|Überbrückung|Sperrrichtung|herausgedreht|Wechselschalter|Grenzwinkel|offene[nr]? Schalter/;
const denkfrage = (t: string | undefined) => !!t && t.trim().endsWith("?") && !URSACHENWORT.test(t);

export function runPhysikSchaltungSelftest(fail: Fail) {
  netzTest(fail);
  schaltplanTest(fail);
  lesenStellenTest(fail);
  werteTest(fail);
  optikTest(fail);
  strahlPruefungTest(fail);
  beispieleTest(fail);
}

// ---------------------------------------------------------------------------
// Löser

function netzTest(fail: Fail) {
  const w = "Gleichstrom-Löser";
  // Reihe: 6 V an 20 Ω und 40 Ω → 0,1 A; Knoten 1 zwischen den Widerständen liegt bei 4 V
  const r = loeseNetz(3, [{ art: "U", a: 2, b: 0, u: 6 }, { art: "R", a: 2, b: 1, r: 20 }, { art: "R", a: 1, b: 0, r: 40 }]);
  if (!near(r.i[1]!, 0.1, 1e-9) || !near(r.v[1]!, 4, 1e-9) || !near(r.i[0]!, -0.1, 1e-9)) fail(w, `Reihe falsch: i=${r.i}, v=${r.v}`);
  // parallel: 6 V an 30 Ω und 60 Ω → 0,2 und 0,1 A, Quelle liefert 0,3 A (Vorzeichen negativ)
  const p = loeseNetz(2, [{ art: "U", a: 1, b: 0, u: 6 }, { art: "R", a: 1, b: 0, r: 30 }, { art: "R", a: 1, b: 0, r: 60 }]);
  if (!near(p.i[1]!, 0.2, 1e-9) || !near(p.i[2]!, 0.1, 1e-9) || !near(p.i[0]!, -0.3, 1e-9)) fail(w, `Parallel falsch: ${p.i}`);
  // Knotenregel an einem Brückennetz: Summe der Ströme in jeden Knoten = 0
  const b = loeseNetz(4, [{ art: "U", a: 1, b: 0, u: 10 }, { art: "R", a: 1, b: 2, r: 10 }, { art: "R", a: 1, b: 3, r: 20 }, { art: "R", a: 2, b: 3, r: 30 }, { art: "R", a: 2, b: 0, r: 40 }, { art: "R", a: 3, b: 0, r: 50 }]);
  const k2 = b.i[1]! - b.i[3]! - b.i[4]!, k3 = b.i[2]! + b.i[3]! - b.i[5]!;
  if (Math.abs(k2) > 1e-9 || Math.abs(k3) > 1e-9) fail(w, `Knotenregel verletzt: ${k2}, ${k3}`);
  if (Math.abs(b.i[0]! + b.i[1]! + b.i[2]!) > 1e-9) fail(w, "Quellenstrom stimmt nicht mit der Summe der Zweige");
  // Diode: Durchlass und Sperrung
  const df = loeseNetz(3, [{ art: "U", a: 2, b: 0, u: 5 }, { art: "R", a: 2, b: 1, r: 100 }, { art: "D", a: 1, b: 0, uf: 0.7 }]);
  if (!df.an[2] || !near(df.i[1]!, 4.3 / 100.01, 1e-4)) fail(w, `Diode in Durchlassrichtung: i=${df.i[1]}`);
  const ds = loeseNetz(3, [{ art: "U", a: 2, b: 0, u: 5 }, { art: "R", a: 2, b: 1, r: 100 }, { art: "D", a: 0, b: 1, uf: 0.7 }]);
  if (ds.an[2] || Math.abs(ds.i[1]!) > 1e-9) fail(w, `Diode in Sperrrichtung leitet: i=${ds.i[1]}`);
  // schwebendes Teilnetz bleibt lösbar
  const fl = loeseNetz(4, [{ art: "U", a: 1, b: 0, u: 5 }, { art: "R", a: 1, b: 0, r: 10 }, { art: "R", a: 2, b: 3, r: 10 }]);
  if (fl.singulaer || Math.abs(fl.i[2]!) > 1e-6) fail(w, "schwebendes Teilnetz");
  // zwei ideale Quellen gegeneinander sind singulär
  const si = loeseNetz(2, [{ art: "U", a: 1, b: 0, u: 5 }, { art: "U", a: 1, b: 0, u: 6 }]);
  if (!si.singulaer) fail(w, "gegeneinander geschaltete Quellen werden nicht als singulär erkannt");
}

// ---------------------------------------------------------------------------
// Schaltplan: Bauen

const gapsVon = (spec: { steps: Step[] }): SchaltGap[] => spec.steps.flatMap((st) => st.content.flatMap((c) => (c.t === "schaltplan" && c.draw ? [c.draw] : [])));
const spec = (teil: string) => SCHALTPLAN_SAMPLE_SPECS.find((s) => s.name.includes(teil))!;
const nth = (teil: string, k = 0): SchaltGap => gapsVon(spec(teil))[k]!;
const eingabe = (g: SchaltGap, anteil: Partial<Omit<SchaltInput, "kind">>): SchaltInput => ({ ...schaltLeer(g), ...anteil });
const lsg = (g: SchaltGap): SchaltInput => schaltSolution(g);
const wiring = (g: SchaltGap, drahte: [number, number, number, number][], teile = lsg(g).teile): SchaltInput => eingabe(g, { teile, drahte });

function schaltplanTest(fail: Fail) {
  const w = "Schaltplan bauen";
  const c = (g: SchaltGap, i: SchaltInput) => code(checkSchaltGap(g, i));

  // alle Musterlösungen bauen
  for (const s of SCHALTPLAN_SAMPLE_SPECS) for (const g of gapsVon(s)) {
    if (g.modus !== "bauen") continue;
    if (c(g, lsg(g)) !== "ok") fail(w, `Musterlösung in „${s.name}“ nicht richtig: ${c(g, lsg(g))}`);
  }

  const L1 = nth("Lampe mit Schalter");
  if (c(L1, schaltLeer(L1)) !== "empty:") fail(w, "leer wird nicht erkannt");
  // nur ein Teil
  const nurB = eingabe(L1, { teile: [{ x: 0, y: 0, dreh: 90 }, null, null] });
  if (c(L1, nurB) !== "remark:schalt.fehlt") fail(w, `fehlende Bauteile: ${c(L1, nurB)}`);
  // alle gesetzt, keine Leitung
  const ohneDraht = eingabe(L1, { teile: lsg(L1).teile });
  if (c(L1, ohneDraht) !== "remark:schalt.offen") fail(w, `offene Klemmen: ${c(L1, ohneDraht)}`);
  // Kurzschluss: Schalter direkt an der Batterie
  const kurz = wiring(L1, [[0, 0, 1, 0], [0, 1, 1, 1], [0, 0, 2, 0], [0, 1, 2, 1]]);
  if (c(L1, kurz) !== "error:schalt.kurzschluss") fail(w, `Kurzschluss: ${c(L1, kurz)}`);
  // Lampe leuchtet immer (Schalter überbrückt): Verhalten
  const immer = wiring(L1, [[0, 0, 2, 0], [2, 1, 0, 1], [1, 0, 1, 1]]);
  if (c(L1, immer) !== "error:schalt.verhalten-zuviel") fail(w, `Lampe immer an: ${c(L1, immer)}`);
  // Lampe überbrückt: bleibt dunkel; die erste Rückmeldung ist eine Denkfrage ohne Ursache, die Überbrückung nennt erst die Erklärung (warumAus, Lösungsweg)
  const R0: SchaltGap = { ...nth("zwei Lampen in Reihe"), struktur: [] };
  const ueber = wiring(R0, [[0, 0, 1, 0], [1, 1, 2, 0], [2, 1, 3, 1], [3, 0, 0, 1], [3, 0, 3, 1]]);
  const msgU = checkSchaltGap(R0, ueber) as { message?: string };
  if (c(R0, ueber) !== "error:schalt.verhalten" || !denkfrage(msgU.message)) fail(w, `Lampe überbrückt: erste Rückmeldung soll eine Frage ohne Ursache sein: ${c(R0, ueber)} ${msgU.message}`);
  if (!/soll [^,.]* leuchten, aber/.test(msgU.message ?? "")) fail(w, `Lampe überbrückt: „soll … leuchten“ (Grundform) erwartet: ${msgU.message}`);
  const mUe = gesamtnetz(R0, ueber), zUe = { zu: mUe.teile.map((t) => t.art === "schalter"), weg: mUe.teile.map(() => false) }, eUe = berechne(mUe, zUe);
  const iUe = mUe.teile.findIndex((t, i) => t.art === "lampe" && !eUe.an[i]);
  if (iUe < 0 || !warumAus(mUe, zUe, iUe).includes("überbrückt")) fail(w, `Lampe überbrückt: Erklärung (warumAus) nennt die Überbrückung nicht: ${iUe < 0 ? "keine dunkle Lampe" : warumAus(mUe, zUe, iUe)}`);
  if (!msgU.message?.startsWith("Wenn")) fail(w, `Rückmeldung beginnt nicht groß: ${msgU.message}`);
  // Lage egal: andere Plätze, gleiche Leitungen
  const verschoben = lsg(L1);
  verschoben.teile = [{ x: 1, y: 0, dreh: 90 }, { x: 3, y: 0, dreh: 0 }, { x: 5, y: 0, dreh: 90 }];
  if (c(L1, verschoben) !== "ok") fail(w, "Lage im Raster darf nicht zählen");

  // Reihe und Parallel nur über die Netze
  const R = nth("zwei Lampen in Reihe"), PA = nth("zwei Lampen parallel");
  if (c(R, lsg(PA)) !== "error:schalt.reihe") fail(w, `parallel statt Reihe: ${c(R, lsg(PA))}`);
  if (c(PA, lsg(R)) !== "error:schalt.parallel") fail(w, `Reihe statt parallel: ${c(PA, lsg(R))}`);
  const mR = gesamtnetz(R, lsg(R)), mP = gesamtnetz(PA, lsg(PA));
  if (!liegenInReihe(mR, 2, 3) || liegenParallel(mR, 2, 3)) fail(w, "Reihenschaltung nicht als Reihe erkannt");
  if (liegenInReihe(mP, 2, 3) || !liegenParallel(mP, 2, 3)) fail(w, "Parallelschaltung nicht als parallel erkannt");
  // Reihe: Schalter und Lampe in Reihe (Kette über zwei Netze)
  if (!liegenInReihe(mR, 1, 3) && !liegenInReihe(mR, 1, 2)) fail(w, "Schalter in Reihe mit einer Lampe nicht erkannt");
  // Parallel: Verhalten bei herausgedrehter Lampe
  const sp = berechne(mP, { zu: mP.teile.map((t) => t.art === "schalter"), weg: mP.teile.map((_, i) => i === 2) });
  if (sp.an[2] || !sp.an[3]) fail(w, "Parallelschaltung: eine Lampe herausgedreht, die andere muss leuchten");
  // Helligkeit: parallel hell, Reihe schwächer
  const hP = berechne(mP, { zu: mP.teile.map((t) => t.art === "schalter"), weg: mP.teile.map(() => false) });
  const hR = berechne(mR, { zu: mR.teile.map((t) => t.art === "schalter"), weg: mR.teile.map(() => false) });
  if (hP.hell[2]! < 0.99 || hR.hell[2]! > 0.35 || !hR.an[2]) fail(w, `Helligkeit: parallel ${hP.hell[2]}, Reihe ${hR.hell[2]}`);
  if (!near(hR.hell[2]!, 0.25, 1e-3)) fail(w, `zwei gleiche Lampen in Reihe haben ein Viertel der Leistung, nicht ${hR.hell[2]}`);

  // UND und ODER
  const UND = nth("UND-Schaltung", 0), ODER = nth("UND-Schaltung", 1);
  if (c(UND, lsg(ODER)) === "ok") fail(w, "ODER-Aufbau besteht die UND-Prüfung");
  if (c(ODER, lsg(UND)) === "ok") fail(w, "UND-Aufbau besteht die ODER-Prüfung");

  // Wechselschaltung
  const WS = nth("Wechselschaltung");
  const ws = lsg(WS);
  const gleichSeite = wiring(WS, [[0, 0, 1, 0], [1, 1, 2, 2], [1, 2, 2, 2], [2, 1, 2, 2], [2, 0, 3, 1], [3, 0, 0, 1]]);
  if (c(WS, gleichSeite) !== "error:schalt.wechsel") fail(w, `keine Wechselschaltung: ${c(WS, gleichSeite)}`);
  // die andere Verdrahtung (b1–b2, c1–c2) ist ebenfalls eine Wechselschaltung
  const anders = wiring(WS, [[0, 0, 1, 0], [1, 1, 2, 1], [1, 2, 2, 2], [2, 0, 3, 1], [3, 0, 0, 1]]);
  if (c(WS, anders) !== "ok") fail(w, `zweite Verdrahtung der Wechselschaltung: ${c(WS, anders)}`);
  // Schalter vertauscht (Batterie an W2, Lampe an W1) ist auch richtig
  const getauscht = wiring(WS, [[0, 0, 2, 0], [1, 1, 2, 2], [1, 2, 2, 1], [1, 0, 3, 1], [3, 0, 0, 1]], ws.teile);
  if (c(WS, getauscht) !== "ok") fail(w, `Batterie und Lampe an vertauschten Schaltern: ${c(WS, getauscht)}`);

  // Messgeräte
  const MG = nth("Strommesser und Spannungsmesser");
  const mgTeile = lsg(MG).teile;
  const aParallel = wiring(MG, [[1, 1, 2, 0], [3, 0, 1, 0], [3, 1, 1, 1], [4, 0, 2, 0], [4, 1, 2, 1]], mgTeile);
  if (c(MG, aParallel) !== "error:schalt.strommesser-parallel") fail(w, `Strommesser parallel: ${c(MG, aParallel)}`);
  const vReihe = wiring(MG, [[1, 1, 3, 0], [3, 1, 4, 0], [4, 1, 2, 0]], mgTeile);
  if (c(MG, vReihe) !== "error:schalt.spannungsmesser-reihe") fail(w, `Spannungsmesser in Reihe: ${c(MG, vReihe)}`);
  const msgA = checkSchaltGap(MG, aParallel) as { message?: string };
  if (!msgA.message?.includes("derselbe Strom") || msgA.message.includes("Reihe")) fail(w, "Strommesser-Rückmeldung soll fragen, nicht die Lösung nennen");
  // Strommesser nur in die Leitung gesetzt, Spannungsmesser fehlt
  const nurA = eingabe(MG, { teile: [mgTeile[0]!, null], drahte: [[1, 1, 3, 0], [3, 1, 2, 0]] });
  if (c(MG, nurA) !== "remark:schalt.fehlt") fail(w, `Spannungsmesser fehlt: ${c(MG, nurA)}`);
  // Messgeräte stören die Schaltung nicht: Lampen leuchten
  const mm = gesamtnetz(MG, lsg(MG));
  const e = berechne(mm, anfangsZustand(mm));
  if (!e.an[1] || !e.an[2]) fail(w, "Lampen leuchten mit Messgeräten nicht");
  if (!near(e.strom[3]!, e.strom[1]!, 1e-9) || e.strom[3]! < 0.1) fail(w, `Strommesser zeigt ${e.strom[3]}, Lampe hat ${e.strom[1]}`);
  if (!near(e.spannung[4]!, e.spannung[2]!, 1e-6) || !near(e.spannung[1]! + e.spannung[2]!, 4.5, 1e-3)) fail(w, `Spannungen: ${e.spannung}`);

  // LED
  const LED = nth("LED mit Vorwiderstand");
  const verkehrt = wiring(LED, [[0, 0, 1, 0], [1, 1, 2, 1], [2, 0, 0, 1]]);
  if (c(LED, verkehrt) !== "error:schalt.verhalten") fail(w, `LED verkehrt: ${c(LED, verkehrt)}`);
  if (!denkfrage((checkSchaltGap(LED, verkehrt) as { message?: string }).message)) fail(w, `LED verkehrt: erste Rückmeldung soll eine Frage ohne Ursache sein: ${(checkSchaltGap(LED, verkehrt) as { message?: string }).message}`);
  const mLed = gesamtnetz(LED, verkehrt), zLed = anfangsZustand(mLed), iLed = mLed.teile.findIndex((t) => t.art === "led");
  if (!warumAus(mLed, zLed, iLed).includes("Sperrrichtung")) fail(w, `LED verkehrt: Erklärung (warumAus) nennt die Sperrrichtung nicht: ${warumAus(mLed, zLed, iLed)}`);
  const ohneR: SchaltGap = { gap: "schaltplan", modus: "bauen", aufbau: { breite: 5, hoehe: 3 }, leiste: [{ art: "quelle", name: "B" }, { art: "led", name: "D_1" }], szenarien: [{ leuchtet: ["D_1"] }], loesung: { teile: [{ x: 0, y: 0, dreh: 90 }, { x: 4, y: 0, dreh: 90 }], drahte: [[0, 0, 1, 0], [1, 1, 0, 1]] } };
  if (c(ohneR, lsg(ohneR)) !== "error:schalt.led-zuviel") fail(w, `LED ohne Vorwiderstand: ${c(ohneR, lsg(ohneR))}`);

  // Lösungen: Plätze im Raster, keine Überlagerung, gültige Klemmen
  for (const s of SCHALTPLAN_SAMPLE_SPECS) for (const g of gapsVon(s)) {
    const m = gesamtnetz(g, lsg(g));
    const belegt = new Map<string, number>();
    m.teile.forEach((t, i) => {
      if (!t.gesetzt) return;
      for (const [x, y] of klemmenPunkte(t.art, t)) if (x < 0 || y < 0 || x > g.aufbau.breite - 1 || y > g.aufbau.hoehe - 1) fail(w, `„${s.name}“: Teil ${t.name ?? t.art} außerhalb des Rasters`);
      for (const k of belegtePunkte(t.art, t)) { if (belegt.has(k) && belegt.get(k) !== i) fail(w, `„${s.name}“: Teile ${t.name ?? t.art} und ${m.teile[belegt.get(k)!]!.name ?? "?"} überlagern sich bei ${k}`); belegt.set(k, i); }
    });
    if (g.modus === "bauen") {
      const namen = [...(g.aufbau.fest ?? []), ...(g.leiste ?? [])].map((t) => t.name).filter(Boolean);
      if (new Set(namen).size !== namen.length) fail(w, `„${s.name}“: Namen nicht eindeutig`);
      for (const sz of g.szenarien ?? []) for (const n of [...Object.keys(sz.schalter ?? {}), ...(sz.weg ?? []), ...sz.leuchtet]) if (!namen.includes(n)) fail(w, `„${s.name}“: Szenario nennt unbekanntes Teil ${n}`);
      for (const st of g.struktur ?? []) for (const n of st.art === "wechsel" ? [st.a, st.b, st.lampe] : [st.a, st.b]) if (!namen.includes(n)) fail(w, `„${s.name}“: Struktur nennt unbekanntes Teil ${n}`);
      for (const d of [...(g.aufbau.drahte ?? []), ...(g.loesung?.drahte ?? [])]) {
        const gesamt = [...(g.aufbau.fest ?? []), ...(g.leiste ?? [])];
        if (!gesamt[d[0]] || !gesamt[d[2]]) fail(w, `„${s.name}“: Leitung mit ungültigem Teil`);
      }
    }
    for (const mk of g.aufbau.marken ?? []) if (!m.teile[mk.teil]) fail(w, `„${s.name}“: Marke an unbekanntem Teil`);
  }
}

// ---------------------------------------------------------------------------
// Lesen und Stellen

function lesenStellenTest(fail: Fail) {
  const w = "Schaltplan lesen und stellen";
  const c = (g: SchaltGap, i: SchaltInput) => code(checkSchaltGap(g, i));
  const lesen = gapsVon(spec("Welche Lampen leuchten"));
  const [zwei, reihe, kurz, wechsel] = lesen as [SchaltGap, SchaltGap, SchaltGap, SchaltGap];
  for (const g of lesen) if (c(g, lsg(g)) !== "ok") fail(w, `Lesen: Musterlösung nicht richtig (${c(g, lsg(g))})`);
  if (c(zwei, schaltLeer(zwei)) !== "empty:") fail(w, "Lesen: leer");
  // Zwei Zweige: S_1 zu, S_2 offen → nur L_1 (Index 3) leuchtet
  if (JSON.stringify(lsg(zwei).wahl) !== "[3]") fail(w, `Zwei Zweige: richtig ist nur L_1 (Index 3), nicht ${JSON.stringify(lsg(zwei).wahl)}`);
  const beide = eingabe(zwei, { wahl: [3, 5] });
  if (c(zwei, beide) !== "error:schalt.lesen-zuviel") fail(w, `Lesen: zu viele Lampen: ${c(zwei, beide)}`);
  if (!denkfrage((checkSchaltGap(zwei, beide) as { message?: string }).message)) fail(w, "Lesen: erste Rückmeldung soll eine Frage sein und den offenen Schalter nicht nennen");
  const nur2 = eingabe(zwei, { wahl: [5] });
  if (c(zwei, nur2) !== "error:schalt.lesen-zuviel") fail(w, `Lesen: falsche Lampe: ${c(zwei, nur2)}`);
  const keine = eingabe(zwei, { wahl: [-1] });
  if (c(zwei, keine) !== "error:schalt.lesen-zuwenig") fail(w, `Lesen: keine Lampe gewählt, aber L_1 leuchtet: ${c(zwei, keine)}`);
  // Reihe mit herausgedrehter Lampe: keine leuchtet; die Rückmeldung nennt die herausgedrehte Lampe nicht, sondern fragt
  if (JSON.stringify(lsg(reihe).wahl) !== "[-1]") fail(w, "Reihe mit herausgedrehter Lampe: keine Lampe leuchtet");
  const r1 = eingabe(reihe, { wahl: [2] });
  const msgR = (checkSchaltGap(reihe, r1) as { message?: string }).message ?? "";
  if (c(reihe, r1) !== "error:schalt.lesen-zuviel" || !denkfrage(msgR)) fail(w, `Reihe: Rückmeldung soll fragen, ohne die herausgedrehte Lampe zu nennen: ${msgR}`);
  // Kurzschluss: keine leuchtet; wer die Lampe wählt, bekommt den Kurzschluss genannt
  const k1 = eingabe(kurz, { wahl: [2] });
  if (c(kurz, k1) !== "error:schalt.kurzschluss") fail(w, `Kurzschluss lesen: ${c(kurz, k1)}`);
  // Wechselschaltung: oben/oben, dunkel; die Rückmeldung nennt weder Wechselschalter noch den unterbrochenen Stromkreis
  const wl = eingabe(wechsel, { wahl: [3] });
  const mw = (checkSchaltGap(wechsel, wl) as { message?: string }).message ?? "";
  if (c(wechsel, wl) !== "error:schalt.lesen-zuviel" || !denkfrage(mw)) fail(w, `Wechselschaltung lesen: erste Rückmeldung soll eine Frage ohne Ursache sein: ${mw}`);

  // Stellen
  const stellen = gapsVon(spec("Schalter umlegen und Lampe herausdrehen"));
  for (const g of stellen) if (c(g, lsg(g)) !== "ok") fail(w, `Stellen: Musterlösung nicht richtig (${c(g, lsg(g))})`);
  const [s1, s2] = stellen as [SchaltGap, SchaltGap];
  const lo1 = stellenLoesung(s1)!, lo2 = stellenLoesung(s2)!;
  if (JSON.stringify([...lo1].sort()) !== "[2,4]") fail(w, `Stellen 1: S_1 und S_2 umlegen (Index 2 und 4), nicht ${lo1}`);
  if (JSON.stringify(lo2) !== "[3]") fail(w, `Stellen 2: L_1 herausdrehen (Index 3), nicht ${lo2}`);
  if (c(s2, eingabe(s2, { umgelegt: [3] })) !== "ok") fail(w, "Stellen 2: Lampe herausdrehen");
  if (c(s1, schaltLeer(s1)) !== "empty:") fail(w, "Stellen: leer");
  if (c(s1, eingabe(s1, { umgelegt: [2] })) !== "error:schalt.stellen-zuwenig") fail(w, `Stellen: nur S_1 umgelegt (alles dunkel): ${c(s1, eingabe(s1, { umgelegt: [2] }))}`);
  if (c(s1, eingabe(s1, { umgelegt: [4] })) !== "error:schalt.stellen-zuviel") fail(w, `Stellen: nur S_2 umgelegt (beide an): ${c(s1, eingabe(s1, { umgelegt: [4] }))}`);
  if (c(s2, eingabe(s2, { umgelegt: [2] })) !== "remark:schalt.nicht-erlaubt") fail(w, `Stellen: Schalter statt Lampe: ${c(s2, eingabe(s2, { umgelegt: [2] }))}`);
}

// ---------------------------------------------------------------------------
// Werte

function werteTest(fail: Fail) {
  const w = "Schaltplan Werte";
  const s = spec("Werte");
  // Handrechnung: Reihe 6 V, 20 Ω + 40 Ω → I = 0,1 A, U_1 = 2 V, U_2 = 4 V; parallel 6 V, 30 Ω | 60 Ω → 0,2 A, 0,1 A, 0,3 A
  const knoten = s.steps.map((st) => st.content.filter((c): c is Extract<Content, { t: "groesse" }> => c.t === "groesse").map((c) => c.draw));
  const soll = [[4, 0.1], [0.3, 6]];
  knoten.forEach((gaps, i) => gaps.forEach((g, k) => {
    if (!near(g.answer, soll[i]![k]!, 1e-9)) fail(w, `Schritt ${i + 1}, Feld ${k + 1}: Lösung ${g.answer} statt ${soll[i]![k]}`);
    if (checkGap(g, solutionInput(g)).status !== "ok") fail(w, `Schritt ${i + 1}, Feld ${k + 1}: Musterlösung nicht richtig`);
    if (!g.fehler?.length) fail(w, `Schritt ${i + 1}, Feld ${k + 1}: keine typischen Fehler`);
    for (const f of g.fehler ?? []) {
      const r = checkGap(g, { kind: "groesse", value: String(f.value).replace(".", ","), unit: g.unit }) as { status: string; message?: string; tag?: string };
      if (r.status !== "error" || r.message !== f.message) fail(w, `Schritt ${i + 1}, Feld ${k + 1}: Fehlwert ${f.value} gibt keine Regel-Rückmeldung (${r.status})`);
      if (!/Knotenregel|Maschenregel|ohmsche/.test(f.message)) fail(w, `Rückmeldung nennt keine Regel: ${f.message}`);
    }
  }));
  // Knotenregel an der Parallelschaltung: Fehlwert 0,2 für I_q nennt die Knotenregel
  const gq = knoten[1]![0]!;
  const r = checkGap(gq, { kind: "groesse", value: "0,2", unit: "A" }) as { message?: string };
  if (!r.message?.includes("Knotenregel")) fail(w, `0,2 A statt Gesamtstrom nennt keine Knotenregel: ${r.message}`);
  const gu = knoten[0]![0]!;
  const r2 = checkGap(gu, { kind: "groesse", value: "6", unit: "V" }) as { message?: string };
  if (!r2.message?.includes("Maschenregel")) fail(w, `6 V statt Teilspannung nennt keine Maschenregel: ${r2.message}`);
  // Löser und Marken: gegebene Werte stehen als Text, gesuchte als „?“
  const wa = werteAufgabe({ breite: 7, hoehe: 3, fest: [{ art: "quelle", x: 0, y: 0, dreh: 90, name: "B", wert: 12 }, { art: "widerstand", x: 2, y: 0, name: "R_1", wert: 100 }, { art: "widerstand", x: 5, y: 0, name: "R_2", wert: 200 }], drahte: [[0, 0, 1, 0], [1, 1, 2, 0], [2, 1, 0, 1]] }, [["B", "U"]], [["R_1", "U"], ["R_2", "I"]]);
  const mw = aufbauMesswerte(wa.aufbau);
  if (!near(mw.R_1!.U, 4, 1e-6) || !near(mw.R_2!.I, 0.04, 1e-6)) fail(w, `Messwerte: ${JSON.stringify(mw)}`);
  if (wa.aufbau.marken!.map((m) => m.wert).join("|") !== "12 V|?|?") fail(w, `Marken: ${wa.aufbau.marken!.map((m) => m.wert)}`);
  if (!wa.gaps.every((g) => /^\$.*\$ =$/.test(g.label ?? ""))) fail(w, "Feldbeschriftung nicht als gesetzte Formel");
}

// ---------------------------------------------------------------------------
// Optik

const sp = (a: Punkt2, b: Punkt2): Punkt2 => [b[0] - a[0], b[1] - a[1]];
/** Schnittpunkt zweier Geraden (p + t d) */
function schnitt(p1: Punkt2, d1: Punkt2, p2: Punkt2, d2: Punkt2): Punkt2 | null {
  const det = d1[0] * d2[1] - d1[1] * d2[0];
  if (Math.abs(det) < 1e-9) return null;
  const t = ((p2[0] - p1[0]) * d2[1] - (p2[1] - p1[1]) * d2[0]) / det;
  return [p1[0] + t * d1[0], p1[1] + t * d1[1]];
}
const auf = (p: Punkt2, a: Punkt2, d: Punkt2, eps = 0.02) => Math.abs((p[0] - a[0]) * d[1] - (p[1] - a[1]) * d[0]) / Math.hypot(d[0], d[1]) <= eps;

function optikTest(fail: Fail) {
  const w = "Optik";
  // Reflexion: Einfallswinkel = Ausfallswinkel
  for (const a of [10, 30, 45, 60, 80]) {
    const r = spiegele([Math.sin((a * Math.PI) / 180), -Math.cos((a * Math.PI) / 180)], [0, 1]);
    const aus = (Math.atan2(r[0], r[1]) * 180) / Math.PI;
    if (!near(aus, a, 1e-6)) fail(w, `Reflexion ${a}°: Ausfall ${aus}°`);
  }
  // Snellius: n1 sin a = n2 sin b; Luft nach Glas 50° → 30,7°
  for (const [n1, n2, a] of [[1, 1.5, 50], [1, 1.33, 30], [1.33, 1, 30], [1.5, 1.33, 40]] as [number, number, number][]) {
    const d: Punkt2 = [Math.sin((a * Math.PI) / 180), -Math.cos((a * Math.PI) / 180)];
    const r = brich(d, [0, 1], n1, n2)!;
    const b = (Math.atan2(r[0], -r[1]) * 180) / Math.PI;
    if (Math.abs(n1 * Math.sin((a * Math.PI) / 180) - n2 * Math.sin((b * Math.PI) / 180)) > 1e-9) fail(w, `Snellius ${n1} → ${n2}, ${a}°: ${b}°`);
    if (n2 > n1 && !(b < a)) fail(w, "dichteres Medium: zum Lot hin");
    if (n2 < n1 && !(b > a)) fail(w, "dünneres Medium: vom Lot weg");
  }
  if (!near(brechungswinkel(1, 1.5, 50)!, 30.71, 0.01)) fail(w, `Luft-Glas 50°: ${brechungswinkel(1, 1.5, 50)}`);
  if (!near(grenzwinkel(1.5, 1)!, 41.81, 0.01)) fail(w, `Grenzwinkel Glas-Luft: ${grenzwinkel(1.5, 1)}`);
  if (brich([Math.sin(0.96), -Math.cos(0.96)], [0, 1], 1.5, 1) !== null) fail(w, "Totalreflexion über dem Grenzwinkel nicht erkannt");
  if (grenzwinkel(1, 1.5) !== null) fail(w, "kein Grenzwinkel beim Übergang ins dichtere Medium");
  // Linsengleichung 1/f = 1/g + 1/b und Abbildungsmaßstab
  for (const [g, f] of [[6, 3], [8, 3], [4, 3], [5, 2]] as [number, number][]) {
    const b = bildweite(g, f);
    if (!near(1 / f, 1 / g + 1 / b, 1e-9)) fail(w, `Linsengleichung g=${g}, f=${f}`);
    if (!near(massstab(g, f), -b / g, 1e-9) || massstab(g, f) >= 0) fail(w, "reelles Bild ist umgekehrt");
  }
  if (!(bildweite(2, 3) < 0) || massstab(2, 3) <= 1) fail(w, "Lupe: virtuelles, aufrechtes, vergrößertes Bild");
  if (!(bildweite(6, -3) < 0) || !(massstab(6, -3) > 0 && massstab(6, -3) < 1)) fail(w, "Zerstreuungslinse: virtuell, aufrecht, verkleinert");

  // Hauptstrahlen schneiden sich im Bildpunkt (unabhängig als Geraden nachgerechnet) und folgen der Strahlenregel
  const fälle: { art: "sammel" | "zerstreu"; g: number; f: number; h: number }[] = [
    { art: "sammel", g: 6, f: 3, h: 2 }, { art: "sammel", g: 8, f: 3, h: 2 }, { art: "sammel", g: 2, f: 3, h: 1 }, { art: "sammel", g: 5, f: 3, h: 1.5 },
    { art: "zerstreu", g: 6, f: 3, h: 2 }, { art: "zerstreu", g: 4, f: 3, h: 1.5 },
  ];
  for (const o of fälle) {
    const wn = `${w}: ${o.art === "sammel" ? "Sammel" : "Zerstreuungs"}linse g=${o.g}, f=${o.f}`;
    const a = linsenAufgabe({ ...o, strahlen: ["parallel", "mitte", "brenn"], bildpunkt: true });
    const hs = hauptstrahlen(o);
    const T = hs.mitte[0]!, xL = 9, y0 = 5;
    const I = [a.draw.punkte![0]!.x, a.draw.punkte![0]!.y] as Punkt2;
    // Mittelpunktstrahl geht gerade durch die Linsenmitte
    if (!auf(hs.mitte[1]!, T, sp(T, [xL, y0]), 1e-6) || !auf(hs.mitte[2]!, T, sp(T, [xL, y0]), 0.01)) fail(wn, "Mittelpunktstrahl ist nicht gerade");
    // Parallelstrahl: erste Strecke waagerecht, nach der Linse durch Fi (Sammel) bzw. von Fo her (Zerstreu)
    if (!near(hs.parallel[0]![1], hs.parallel[1]![1], 1e-6)) fail(wn, "Parallelstrahl nicht parallel zur Achse");
    const dp = sp(hs.parallel[1]!, hs.parallel[2]!);
    if (o.art === "sammel" && !auf([xL + o.f, y0], hs.parallel[1]!, dp, 0.02)) fail(wn, "Parallelstrahl geht nicht durch F′");
    if (o.art === "zerstreu" && !auf([xL - o.f, y0], hs.parallel[1]!, dp, 0.02)) fail(wn, "Parallelstrahl scheint nicht von F zu kommen");
    // Brennpunktstrahl: vor der Linse durch F (Sammel) bzw. auf F′ zu (Zerstreu), danach waagerecht
    const db = sp(hs.brenn[0]!, hs.brenn[1]!);
    if (o.art === "sammel" && !auf([xL - o.f, y0], hs.brenn[0]!, db, 0.02)) fail(wn, "Brennpunktstrahl geht nicht durch F");
    if (o.art === "zerstreu" && !auf([xL + o.f, y0], hs.brenn[0]!, db, 0.02)) fail(wn, "Brennpunktstrahl zielt nicht auf F′");
    if (!near(hs.brenn[1]![1], hs.brenn[2]![1], 1e-6)) fail(wn, "Brennpunktstrahl nach der Linse nicht parallel zur Achse");
    // Bildpunkt als Schnittpunkt der (verlängerten) Strahlen
    const s1 = schnitt(hs.parallel[1]!, dp, hs.mitte[1]!, sp(hs.mitte[0]!, hs.mitte[1]!));
    const s2 = schnitt(hs.brenn[1]!, [1, 0], hs.mitte[1]!, sp(hs.mitte[0]!, hs.mitte[1]!));
    for (const sP of [s1, s2]) if (!sP || Math.hypot(sP[0] - I[0], sP[1] - I[1]) > 0.02) fail(wn, `Bildpunkt (${I}) ist nicht der Schnittpunkt der Strahlen (${sP})`);
    // Linsengleichung und Brennpunkt-Strahl: Bildhöhe
    const fs = o.art === "sammel" ? o.f : -o.f;
    if (!near(I[0] - xL, bildweite(o.g, fs), 0.01)) fail(wn, "Bildweite stimmt nicht mit der Linsengleichung");
    // alles im Bild und auf der Linse
    for (const k of Object.keys(hs) as (keyof typeof hs)[]) for (const p of hs[k]) if (p[0] < 0 || p[0] > 18 || p[1] < 0 || p[1] > 10) fail(wn, `Strahl ${k} reicht aus dem Raster (${p})`);
    for (const k of ["parallel", "mitte", "brenn"] as const) if (Math.abs(hs[k][1]![1] - y0) > 4 + 1e-9) fail(wn, `Auftreffpunkt von ${k} liegt außerhalb der Linse`);
    if (I[1] < 0.3 || I[1] > 9.7 || I[0] < 0.3 || I[0] > 17.7) fail(wn, `Bildpunkt (${I}) außerhalb des Rasters`);
    if (a.virtuell !== (a.b < 0)) fail(wn, "virtuell/reell");
  }

  // Schatten: Randstrahlen treffen den Schirm, Kernschatten liegt im Halbschatten
  const pk = schattenAufgabe({ quelle: "punkt" });
  if (pk.draw.ziele.length !== 2 || pk.halb !== null) fail(w, "Punktlichtquelle: zwei Randstrahlen, kein Halbschatten");
  // Schatten der Punktquelle nach Strahlensatz: Höhe 2 bei Abstand 4,5 zur Lampe, Schirm bei 12,5 → 2 · 12,5 / 4,5 = 5,556
  if (!near(pk.kern[1] - pk.kern[0], (2 * 12.5) / 4.5, 0.01)) fail(w, `Schattenhöhe nach Strahlensatz: ${pk.kern}`);
  const au = schattenAufgabe({ quelle: "ausgedehnt" });
  if (au.draw.ziele.length !== 4 || !au.halb) fail(w, "ausgedehnte Quelle: vier Randstrahlen mit Halbschatten");
  else if (!(au.halb[0] < au.kern[0] && au.halb[1] > au.kern[1])) fail(w, `Kernschatten ${au.kern} liegt nicht im Halbschatten ${au.halb}`);
  for (const z of [...pk.draw.ziele, ...au.draw.ziele]) {
    if (z.pfad[2]![0] !== 14 || z.pfad[2]![1] < 0 || z.pfad[2]![1] > 10) fail(w, `Randstrahl ${z.name} trifft den Schirm nicht im Bild`);
    if (!auf(z.pfad[1]!, z.pfad[0]!, sp(z.pfad[0]!, z.pfad[2]!), 0.01)) fail(w, `Randstrahl ${z.name} ist nicht gerade`);
  }

  // Lochkamera: B/G = b/g, Bild steht auf dem Kopf
  const lk = lochkameraAufgabe({ h: 3, b: 6 });
  if (!near(lk.bildhoehe, (3 * 6) / 5, 0.01)) fail(w, `Lochkamera: Bildhöhe ${lk.bildhoehe} statt 3 · 6 / 5`);
  const [oben, unten] = lk.draw.ziele;
  if (!(oben!.pfad[2]![1] < unten!.pfad[2]![1])) fail(w, "Lochkamera: Bild steht nicht auf dem Kopf");

  // Spiegelbild liegt genauso weit hinter dem Spiegel
  const sa = spiegelAufgabe({ alpha: 35, lot: "zeigen", bild: true });
  const S = sa.szene.punkte![0]!, Sb = sa.draw.punkte![0]!;
  if (!near(S.y - 5, 5 - Sb.y, 0.01) || !near(S.x, Sb.x, 0.01)) fail(w, `Spiegelbild: S=(${S.x}|${S.y}), S′=(${Sb.x}|${Sb.y})`);
  // gekippter Spiegel: Spiegelbild über die Spiegelgerade
  const gk = spiegelAufgabe({ alpha: 25, spiegelWinkel: 20, lot: "zeichnen", bild: true });
  const M: Punkt2 = [7, 5], t: Punkt2 = [Math.cos(Math.PI / 9), Math.sin(Math.PI / 9)];
  const Sg = gk.szene.punkte![0]!, Sgb = gk.draw.punkte![0]!;
  const mitte: Punkt2 = [(Sg.x + Sgb.x) / 2, (Sg.y + Sgb.y) / 2];
  if (!auf(mitte, M, t, 0.01)) fail(w, "gekippter Spiegel: die Mitte von S und S′ liegt nicht auf dem Spiegel");
  if (Math.abs((Sgb.x - Sg.x) * t[0] + (Sgb.y - Sg.y) * t[1]) > 0.01) fail(w, "gekippter Spiegel: S S′ steht nicht senkrecht zum Spiegel");
  // Brechung: Aufgaben liefern den richtigen Winkel
  const bg = brechungAufgabe({ n1: 1, n2: 1.5, alpha: 50, name1: "Luft", name2: "Glas" });
  const ziel = bg.draw.ziele[0]!.pfad;
  const bz = (Math.atan2(ziel[1]![0] - ziel[0]![0], ziel[0]![1] - ziel[1]![1]) * 180) / Math.PI;
  if (!near(bz, 30.71, 0.1) || bg.totalreflexion) fail(w, `Brechung Luft–Glas: Winkel im Bild ${bz}°`);
  if (!brechungAufgabe({ n1: 1.5, n2: 1, alpha: 55, name1: "Glas", name2: "Luft" }).totalreflexion) fail(w, "Totalreflexion bei 55° (Grenzwinkel 41,8°)");
  if (brechungAufgabe({ n1: 1.5, n2: 1, alpha: 35, name1: "Glas", name2: "Luft" }).totalreflexion) fail(w, "keine Totalreflexion bei 35°");
}

// ---------------------------------------------------------------------------
// Prüfung der Strahlen

const gapsStrahl = (teil: string): StrahlGap[] => STRAHLENGANG_SAMPLE_SPECS.filter((s) => s.name.includes(teil)).flatMap((s) => s.steps.flatMap((st) => st.content.flatMap((c) => (c.t === "strahlengang" && c.draw ? [c.draw] : []))));

function strahlPruefungTest(fail: Fail) {
  const w = "Strahlengang prüfen";
  const c = (g: StrahlGap, i: StrahlInput) => code(checkStrahlGap(g, i));
  const drehLetzte = (g: StrahlGap, grad: number, k = g.ziele.length - 1): StrahlInput => {
    const s = strahlSolution(g);
    const weg = s.wege[k]!.map((p) => [...p] as Punkt2);
    const n = weg.length;
    const d = sp(weg[n - 2]!, weg[n - 1]!);
    const l = Math.hypot(d[0], d[1]), a = Math.atan2(d[1], d[0]) + (grad * Math.PI) / 180;
    weg[n - 1] = [weg[n - 2]![0] + l * Math.cos(a), weg[n - 2]![1] + l * Math.sin(a)];
    const wege = s.wege.map((x, i) => (i === k ? weg : x));
    return { ...s, wege };
  };
  for (const s of STRAHLENGANG_SAMPLE_SPECS) for (const st of s.steps) for (const nd of st.content) if (nd.t === "strahlengang" && nd.draw) {
    const g = nd.draw;
    if (c(g, strahlSolution(g)) !== "ok") fail(w, `Musterlösung in „${s.name}“: ${c(g, strahlSolution(g))}`);
    if (c(g, { kind: "strahlengang", wege: g.ziele.map(() => []), punkte: (g.punkte ?? []).map(() => null) }) !== "empty:") fail(w, "leer");
    // Rasterung der Punkte (0,5 Kästchen) darf die Lösung nicht verderben
    const snap = nd.szene.snap ?? 0.5;
    const sol = strahlSolution(g);
    const gerastert: StrahlInput = { ...sol, wege: sol.wege.map((wg) => wg.map(([x, y]) => [Math.round(x / snap) * snap, Math.round(y / snap) * snap] as Punkt2)), punkte: sol.punkte.map((p) => (p ? ([Math.round(p[0] / snap) * snap, Math.round(p[1] / snap) * snap] as Punkt2) : p)) };
    // gerasterte Anfangs- und Knickpunkte nur mit Anker prüfen: Anker rasten auf den genauen Punkt
    const anker = nd.szene.anker ?? [];
    const mitAnker: StrahlInput = { ...gerastert, wege: gerastert.wege.map((wg, i) => wg.map((p, k) => { const a = anker.find((q) => Math.hypot(q[0] - sol.wege[i]![k]![0], q[1] - sol.wege[i]![k]![1]) < 0.8); return a ? ([a[0], a[1]] as Punkt2) : p; })) };
    const r = checkStrahlGap(g, mitAnker);
    if (r.status !== "ok") fail(w, `gerasterte Eingabe (Rastung ${snap}) in „${s.name}“ wird nicht angenommen: ${code(r)}`);
    // Winkel innerhalb der Toleranz ok, außerhalb falsch
    for (let k = 0; k < g.ziele.length; k++) {
      if (g.ziele[k]!.gerade) continue;
      const ok = c(g, drehLetzte(g, TOL_WINKEL - 2, k)), schlecht = c(g, drehLetzte(g, 25, k));
      const treffer = g.ziele[k]!.treffer;
      if (!treffer && ok !== "ok") fail(w, `${g.ziele[k]!.name}: ${TOL_WINKEL - 2}° Abweichung wird abgelehnt (${ok})`);
      if (schlecht === "ok") fail(w, `${g.ziele[k]!.name}: 25° Abweichung wird angenommen`);
    }
    // unfertiger Weg: Anmerkung ohne Fehlversuch
    if (g.ziele.length) {
      const teil: StrahlInput = { ...sol, wege: sol.wege.map((wg, i) => (i === 0 ? wg.slice(0, 1) : wg)) };
      if (c(g, teil) !== "remark:strahl.unfertig") fail(w, `unfertiger Weg: ${c(g, teil)}`);
      const fehlt: StrahlInput = { ...sol, wege: sol.wege.map((wg, i) => (i === 0 ? [] : wg)) };
      if (c(g, fehlt) !== "remark:strahl.fehlt" && g.ziele.length > 1) fail(w, `fehlender Weg: ${c(g, fehlt)}`);
      // falscher Anfangspunkt
      const falschStart: StrahlInput = { ...sol, wege: sol.wege.map((wg, i) => (i === g.ziele.length - 1 && !g.ziele[i]!.gerade ? wg.map((p, k) => (k === 0 ? ([p[0] + 3, p[1] + 2] as Punkt2) : p)) : wg)) };
      const cs = c(g, falschStart);
      if (!g.ziele[g.ziele.length - 1]!.gerade && cs !== "error:strahl.anfang") fail(w, `falscher Anfang in „${s.name}“: ${cs}`);
    }
    if (g.punkte?.length) {
      const verschoben: StrahlInput = { ...sol, punkte: sol.punkte.map((p) => (p ? ([p[0] + 2.5, p[1]] as Punkt2) : p)) };
      if (c(g, verschoben) !== "error:strahl.bildpunkt") fail(w, `falscher Bildpunkt: ${c(g, verschoben)}`);
      const keiner: StrahlInput = { ...sol, punkte: sol.punkte.map(() => null) };
      if (c(g, keiner) !== "remark:strahl.punkt-fehlt") fail(w, `Bildpunkt fehlt: ${c(g, keiner)}`);
    }
    // alle Punkte der Lösung im Raster
    for (const z of g.ziele) for (const p of z.pfad) if (p[0] < 0 || p[0] > nd.szene.breite || p[1] < 0 || p[1] > nd.szene.hoehe) fail(w, `„${s.name}“: Punkt (${p}) von ${z.name} außerhalb des Rasters`);
  }

  // typische Fehler mit eigener Rückmeldung
  const spiegel = gapsStrahl("Reflexion")[0]!;
  const gerade = drehLetzte(spiegel, 0);
  const sol = strahlSolution(spiegel);
  const einfallend: Punkt2[] = [[7, 5], [7 + 4 * Math.sin((30 * Math.PI) / 180), 5 - 4 * Math.cos((30 * Math.PI) / 180)]];
  void gerade;
  if (c(spiegel, { ...sol, wege: [einfallend] }) !== "error:strahl.typisch") fail(w, `Spiegel: Strahl geht geradeaus weiter: ${c(spiegel, { ...sol, wege: [einfallend] })}`);
  const zurueck: Punkt2[] = [[7, 5], [7 - 4 * Math.sin((30 * Math.PI) / 180), 5 + 4 * Math.cos((30 * Math.PI) / 180)]];
  if (c(spiegel, { ...sol, wege: [zurueck] }) !== "error:strahl.typisch") fail(w, `Spiegel: gleicher Weg zurück: ${c(spiegel, { ...sol, wege: [zurueck] })}`);
  const andereSeite: Punkt2[] = [[7, 5], [7 - 4 * Math.sin((30 * Math.PI) / 180), 5 + 4 * Math.cos((30 * Math.PI) / 180)]];
  void andereSeite;
  const lotG = gapsStrahl("Reflexion")[1]!;
  const sl = strahlSolution(lotG);
  // Lot in Gegenrichtung und im anderen Richtungssinn ist richtig
  const lotUm: StrahlInput = { ...sl, wege: sl.wege.map((wg, i) => (i === 0 ? [wg[0]!, [wg[0]![0], wg[0]![1] - 4]] : wg)) };
  if (c(lotG, lotUm) !== "ok") fail(w, `Lot nach unten gezeichnet: ${c(lotG, lotUm)}`);
  const lotSchief: StrahlInput = { ...sl, wege: sl.wege.map((wg, i) => (i === 0 ? [wg[0]!, [wg[0]![0] + 2, wg[0]![1] + 4]] : wg)) };
  if (c(lotG, lotSchief) !== "error:strahl.richtung") fail(w, `schiefes Lot: ${c(lotG, lotSchief)}`);
  const lotWoanders: StrahlInput = { ...sl, wege: sl.wege.map((wg, i) => (i === 0 ? [[wg[0]![0] + 3, wg[0]![1]], [wg[0]![0] + 3, wg[0]![1] + 4]] : wg)) };
  if (c(lotG, lotWoanders) !== "error:strahl.punkt") fail(w, `Lot an falscher Stelle: ${c(lotG, lotWoanders)}`);

  const [zumLot, vomLot, tir] = [gapsStrahl("Brechung")[0]!, gapsStrahl("Brechung")[1]!, gapsStrahl("Brechung")[2]!];
  const bausWinkel = (a: number): Punkt2[] => [[7, 5], [7 + 4 * Math.sin((a * Math.PI) / 180), 5 - 4 * Math.cos((a * Math.PI) / 180)]];
  const ro = (g: StrahlGap, weg: Punkt2[]) => checkStrahlGap(g, { kind: "strahlengang", wege: [weg], punkte: [] }) as { status: string; tag?: string; message?: string };
  if (ro(zumLot, bausWinkel(50)).tag !== "ungebrochen") fail(w, "Brechung: ungebrochen wird nicht erkannt");
  if (ro(zumLot, bausWinkel(65)).tag !== "vom Lot weg") fail(w, `Brechung: vom Lot weg statt zum Lot hin: ${ro(zumLot, bausWinkel(65)).tag}`);
  if (ro(vomLot, bausWinkel(20)).tag !== "zum Lot hin") fail(w, `Brechung: zum Lot hin statt vom Lot weg: ${ro(vomLot, bausWinkel(20)).tag}`);
  if (ro(zumLot, [[7, 5], [7 + 4 * Math.sin(0.9), 5 + 4 * Math.cos(0.9)]]).tag !== "reflektiert") fail(w, "Brechung: Reflexion statt Brechung");
  if (ro(tir, bausWinkel(30)).tag !== "Totalreflexion") fail(w, `Totalreflexion: Strahl im zweiten Medium: ${ro(tir, bausWinkel(30)).tag}`);
  if (!denkfrage(ro(tir, bausWinkel(30)).message)) fail(w, `Totalreflexion: erste Rückmeldung soll eine Frage ohne Grenzwinkel sein: ${ro(tir, bausWinkel(30)).message}`);
  // Brechung: zu schwache Brechung (Winkel zwischen Soll und Einfall) hat eine allgemeine Rückmeldung mit Regel
  const mittel = ro(zumLot, bausWinkel(41));
  if (mittel.status !== "error" || !mittel.message?.includes("Lot")) fail(w, `Brechung: allgemeine Rückmeldung mit Regel: ${mittel.message}`);

  // Schatten: Strahl bis zur Schirmhöhe zählt über den Treffpunkt
  const sch = gapsStrahl("Schatten")[0]!;
  const ss = strahlSolution(sch);
  const kurzerSchirm: StrahlInput = { ...ss, wege: ss.wege.map((wg) => [wg[0]!, wg[1]!, [wg[1]![0] + (wg[2]![0] - wg[1]![0]) * 0.3, wg[1]![1] + (wg[2]![1] - wg[1]![1]) * 0.3]]) };
  if (c(sch, kurzerSchirm) !== "ok") fail(w, `Schatten: Strahl endet vor dem Schirm, liegt aber auf dem richtigen Weg: ${c(sch, kurzerSchirm)}`);
  const falscherRand: StrahlInput = { ...ss, wege: ss.wege.map((wg) => [wg[0]!, wg[1]!, [wg[2]![0], wg[2]![1] + 3]]) };
  if (c(sch, falscherRand) !== "error:strahl.richtung") fail(w, `Schatten: Strahl trifft den Schirm an falscher Stelle: ${c(sch, falscherRand)}`);

  // Linse: Parallelstrahl bleibt parallel, Strahl durch den falschen Brennpunkt
  const lin = gapsStrahl("Bildkonstruktion")[0]!;
  const ls = strahlSolution(lin);
  const parallelBleibt: StrahlInput = { ...ls, wege: ls.wege.map((wg, i) => (i === 0 ? [wg[0]!, wg[1]!, [17, wg[1]![1]]] : wg)) };
  if ((checkStrahlGap(lin, parallelBleibt) as { tag?: string }).tag !== "nicht gebrochen") fail(w, "Linse: Parallelstrahl ohne Knick wird nicht erkannt");
  const gegenFokus: StrahlInput = { ...ls, wege: ls.wege.map((wg, i) => (i === 0 ? [wg[0]!, wg[1]!, [wg[2]![0], 2 * wg[1]![1] - wg[2]![1]]] : wg)) };
  if ((checkStrahlGap(lin, gegenFokus) as { tag?: string }).tag !== "falscher Brennpunkt") fail(w, `Linse: falscher Brennpunkt: ${(checkStrahlGap(lin, gegenFokus) as { tag?: string }).tag}`);
  const knickFalsch: StrahlInput = { ...ls, wege: ls.wege.map((wg, i) => (i === 1 ? [wg[0]!, [9, wg[1]![1] + 2], [wg[2]![0], wg[2]![1]]] : wg)) };
  if (c(lin, knickFalsch) !== "error:strahl.knick") fail(w, `Linse: Mittelpunktstrahl nicht durch die Linsenmitte: ${c(lin, knickFalsch)}`);
}

// ---------------------------------------------------------------------------
// Beispiele: Texte, Lösungen

const sammelTexte = (steps: Step[]): string[] => {
  const out: string[] = [];
  for (const st of steps) {
    out.push(st.instruction, st.hint, st.explanation);
    for (const c of st.content) if (c.t === "text") out.push(...c.parts.filter((p): p is string => typeof p === "string"));
  }
  return out;
};

function beispieleTest(fail: Fail) {
  for (const spec of [...SCHALTPLAN_SAMPLE_SPECS, ...STRAHLENGANG_SAMPLE_SPECS]) {
    const w = `Schaltung/Optik-Beispiel „${spec.name}“`;
    const texte = sammelTexte(spec.steps);
    for (const [i, st] of spec.steps.entries()) {
      const gaps = collectGaps(st);
      if (!gaps.length) fail(w, `Schritt ${i + 1} ohne Lücke`);
      for (const g of gaps) {
        const r = checkGap(g, solutionInput(g));
        if (r.status !== "ok") fail(w, `Schritt ${i + 1}: Musterlösung nicht richtig (${code(r)})`);
        // jedes Feld ist ohne Eingabe leer
        const leer: GapInput = "gap" in g && g.gap === "schaltplan" ? schaltLeer(g) : "gap" in g && g.gap === "strahlengang" ? { kind: "strahlengang", wege: g.ziele.map(() => []), punkte: (g.punkte ?? []).map(() => null) } : { kind: "groesse", value: "", unit: "" };
        if (checkGap(g, leer).status !== "empty") fail(w, `Schritt ${i + 1}: leere Eingabe wird nicht als leer erkannt`);
      }
      // Rückmeldungen der Beispiele
      for (const nd of st.content) if (nd.t === "schaltplan" && nd.draw?.modus === "bauen") {
        const g = nd.draw;
        const v = checkSchaltGap(g, schaltLeer(g));
        void v;
        const teil = checkSchaltGap(g, { ...schaltLeer(g), teile: [lsgPlatz(g), ...(g.leiste ?? []).slice(1).map(() => null)] });
        if ("message" in teil && teil.message) texte.push(teil.message);
      }
    }
    for (const t of texte) {
      if (/[—–]/.test(t)) fail(w, `Gedankenstrich in „${t}“`);
      for (const m of t.matchAll(/\$([^$]*)\$/g)) if (m[1]!.includes("/")) fail(w, `Schrägstrich in gesetzter Formel: ${m[0]}`);
      if (/\b[A-Z][a-z]?_[0-9a-z]+\b/.test(t.replace(/\$[^$]*\$/g, ""))) fail(w, `Formelzeichen mit Index nicht gesetzt in „${t}“`);
    }
  }
  // Rückmeldungen der Schaltplan-Prüfung ohne Gedankenstriche und mit gesetzten Namen
  const g = nth("Lampe mit Schalter");
  for (const i of [
    eingabe(g, { teile: [{ x: 0, y: 0, dreh: 90 }, null, null] }), eingabe(g, { teile: lsg(g).teile }),
    wiring(g, [[0, 0, 1, 0], [0, 1, 1, 1], [0, 0, 2, 0], [0, 1, 2, 1]]), wiring(g, [[0, 0, 2, 0], [2, 1, 0, 1], [1, 0, 1, 1]]), wiring(g, [[0, 0, 1, 0], [1, 1, 0, 1], [2, 0, 2, 1]]),
  ]) {
    const r = checkSchaltGap(g, i) as { message?: string };
    for (const t of [r.message ?? ""]) {
      if (/[—–]/.test(t)) fail("Schaltplan-Rückmeldung", `Gedankenstrich in „${t}“`);
      if (/soll (die|der|das) [^,.]* leuchtet|soll (die|der|das) [^,.]* läuft/.test(t)) fail("Schaltplan-Rückmeldung", `„soll“ mit gebeugtem Verb in „${t}“`);
      if (URSACHENWORT.test(t)) fail("Schaltplan-Rückmeldung", `erste Rückmeldung nennt eine Ursache in „${t}“`);
      if (/\b[A-Z][a-z]?_[0-9a-z]+\b/.test(t.replace(/\$[^$]*\$/g, ""))) fail("Schaltplan-Rückmeldung", `Formelzeichen nicht gesetzt in „${t}“`);
    }
  }
  // Richtung und Winkelhilfen
  if (!near(richtung(0, 1), 90) || !near(winkelDiff(350, 10), 20)) fail("Optik", "richtung oder winkelDiff");
  void koerperMitte;
}

const lsgPlatz = (g: SchaltGap) => lsg(g).teile[0] ?? null;
