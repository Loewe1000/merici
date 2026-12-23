// Selbsttest der Polarisationsbank: Malus, drei Filter, Fresnel, Zählstatistik, Messreihen mit Ablesefehlern.
import { levelStart, pruefeLevel } from "../kern/kurs";
import { auswerten } from "../kern/messtabelle";
import type { Messtabelle } from "../kern/typen";
import { POLARISATION } from "./def";
import { POL_LEVEL } from "./kurs";
import { K, abschnitte, amSensor, anzeigeLux, besteRichtung, einstellungsKennung, normalisiere, reflexion, zaehlung } from "./physik";

type Fail = (where: string, message: string) => void;

export function runPolarisationSelftest(fail: Fail) {
  const w = "Polarisationsbank";
  const nah = (ist: number, soll: number, abw: number, was: string) => { if (!(Math.abs(ist - soll) <= abw)) fail(w, `${was}: ${ist} statt ${soll}`); };
  const bank = (o: Record<string, number | boolean>) => normalisiere({ versuch: 0, ...o });

  // Lampe: erstes Filter lässt den festen Anteil durch, unabhängig vom Winkel
  nah(amSensor(bank({ f1: false, a3: 0 })), K.lampe * K.anteilUnpolarisiert, 1e-9, "Ein Filter");
  nah(amSensor(bank({ f1: false, a3: 73 })), amSensor(bank({ f1: false, a3: 0 })), 1e-9, "Ein Filter gedreht");
  const voll = amSensor(bank({ a3: 0 }));
  nah(amSensor(bank({ a3: 60 })) / voll, 0.25, 0.002, "Malus bei 60°");
  if (amSensor(bank({ a3: 90 })) > 0.002 * voll) fail(w, "Gekreuzte Filter sind zu hell");
  // Drittes Filter: cos²(45)·cos²(45) mal Durchlass
  const drei = amSensor(bank({ a3: 90, f2: true, a2: 45 }));
  nah(drei / voll, 0.25 * K.durchParallel, 0.02, "Drei Filter");
  if (abschnitte(bank({ f2: true, a2: 30, a3: 90 }))[2]!.richtung !== 30) fail(w, "Richtung hinter dem Mittelfilter");
  // Anzeige: gekreuzt etwa das Restlicht
  nah(anzeigeLux(bank({ a3: 90 })), K.untergrund, 2, "Restlicht");
  // Fresnel: Brewster-Winkel p verschwindet, s ≈ 0,148
  const b = reflexion(Math.atan(1.5) * 180 / Math.PI);
  nah(b.p, 0, 1e-9, "Brewster p");
  nah(b.s, 0.148, 0.002, "Brewster s");
  // Photonen: Summe gleich n, Häufigkeit nahe cos²
  for (const lauf of [1, 2, 3, 4, 5]) {
    const n = zaehlung(normalisiere({ versuch: 2, a1: 45, a3: 0, n: 1000, lauf }));
    if (n.n1 + n.n2 !== 1000) fail(w, "Zählsumme");
    nah(n.n1 / 1000, 0.5, 0.06, "halb und halb");
    const g = zaehlung(normalisiere({ versuch: 2, quelle: 1, a3: 45, n: 1000, lauf }));
    nah(g.n1 / 1000, 0.5, 0.06, "Gemisch bei 45°");
    if (zaehlung(normalisiere({ versuch: 2, a1: 45, a3: 45, n: 1000, lauf })).n1 < 980) fail(w, "45° bei 45° zu selten in Detektor 1");
  }
  // Richtungsbestimmung aus Punkten
  const x = besteRichtung([0, 30, 60, 90, 120, 150].map((a) => [a, 200 * Math.cos(((a - 35) * Math.PI) / 180) ** 2 + 2] as const));
  nah(x ?? NaN, 35, 0.01, "beste Richtung");

  // Messauftrag: auch mit 1 lx Ablesefehler und grober Winkelwahl passt die Richtung
  const level = POL_LEVEL.find((l) => l.id === "pol-5-x")!;
  const ziel = level.ziel;
  if (ziel.typ !== "ergebnis") return fail(w, "pol-5-x ist kein Ergebnis-Level");
  for (const winkel of [[0, 20, 40, 60, 80, 100], [0, 30, 60, 90, 120, 150], [100, 110, 120, 130, 140, 150], [5, 35, 65, 95, 125, 155]]) {
    for (const versatz of [-1, 1]) {
      const tab: Messtabelle = { zeilen: winkel.map((a3, i) => {
        const z = POLARISATION.normalisiere({ ...levelStart(POLARISATION, level), a3 });
        const m = POLARISATION.messen(z);
        return { werte: m.ok ? { ...m.werte, I: m.werte.I! + (i % 2 ? versatz : 0) } : {}, einstellung: { ...z } };
      }) };
      const e = auswerten(POLARISATION.auswertungen.find((a) => a.id === "richtung")!, tab).ergebnis;
      if ("fehler" in e) { fail(w, `Messauftrag ${winkel[0]}: ${e.fehler}`); continue; }
      nah(e.wert, ziel.wert, 2, `Messauftrag ab ${winkel[0]}°`);
      if (!pruefeLevel(level, POLARISATION, { ergebnis: e.wert, tabelle: tab }).ok) fail(w, "Messauftrag: eigene Richtung gilt nicht");
      if (pruefeLevel(level, POLARISATION, { ergebnis: 125, tabelle: tab }).ok) fail(w, "Messauftrag: dunkle Stellung als Richtung gilt");
    }
  }
  // Ein Zehntel: linear gerechnet gilt nicht
  const v = POL_LEVEL.find((l) => l.id === "pol-4-viertel")!;
  const vs = levelStart(POLARISATION, v);
  if (pruefeLevel(v, POLARISATION, { zustand: { ...vs, a3: 81, nach: einstellungsKennung(normalisiere({ ...vs, a3: 81 })) } }).ok) fail(w, "Zehntel: linear gerechnete 81° gelten");
}
