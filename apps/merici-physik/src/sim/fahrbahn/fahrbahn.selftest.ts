// Selbsttest der Fahrbahn: Kinematik gegen bekannte Werte, Messwerte, Auswertungen liefern die richtigen Größen.
import { auswerten } from "../kern/messtabelle";
import type { Messtabelle, SimZustand } from "../kern/typen";
import { FAHRBAHN } from "./def";
import { ANKUNFT_T, FAHRBAHN_LEVEL } from "./kurs";
import { G, KLOTZ, beschleunigung, energien, fadenKraft, gemesseneZeit, lage, normalisiere, zeitBei } from "./physik";

type Fail = (where: string, message: string) => void;

export function runFahrbahnSelftest(fail: Fail) {
  const w = "Fahrbahn";
  const L14 = FAHRBAHN_LEVEL.find((l) => l.id === "fahrbahn-14-ankunft")!;
  const nah = (ist: number, soll: number, rel: number, was: string) => { if (!(Math.abs(ist - soll) <= rel * Math.abs(soll) + 1e-9)) fail(w, `${was}: ${ist} statt ${soll}`); };
  const zug = normalisiere({ versuch: 1, mz: 0.02, zu: 0.03 });
  nah(beschleunigung(zug), (0.02 * G) / 0.25, 1e-6, "a beim Zugfaden");
  nah(fadenKraft(zug), 0.23 * beschleunigung(zug), 1e-9, "Kraft im Faden");
  nah(zeitBei(zug, 0.8)! / zeitBei(zug, 0.2)!, 2, 1e-9, "vierfacher Weg, doppelte Zeit");
  const gleit = normalisiere({ versuch: 0, v0: 0.4, neigung: 0 });
  nah(zeitBei(gleit, 0.8)!, 2, 1e-9, "gleichförmig");
  const schief = normalisiere({ versuch: 0, v0: 0.3, neigung: 0.6, kippen: 1 });
  nah(beschleunigung(schief), G * Math.sin((0.6 * Math.PI) / 180), 1e-9, "a auf geneigter Bahn");
  // Energie ohne Reibung
  const t = 1.2, p = lage(zug, t), e = energien(zug, p.s, p.v);
  nah(e.gleiter + e.zugstueck, e.lage, 1e-6, "Energieerhaltung");
  nah(ANKUNFT_T, zeitBei(normalisiere({ versuch: 1, mz: 0.02, zu: 0.08 }), 1.2)!, 1e-9, "Ankunft");

  // Ankunft-Level: die im Text genannte Zeit bis 50 cm ist die Anzeige des Zeitmessgeräts, und die Rechnung daraus trifft
  const t50 = gemesseneZeit(normalisiere({ versuch: 1, mz: 0.02, zu: 0.08 }), 0.5)!;
  if (!L14.aufgabe.includes(t50.toFixed(3).replace(".", "{,}"))) fail(w, `Ankunft: Der Aufgabentext nennt nicht ${t50} s`);
  nah(Math.sqrt(1.2 / 0.5) * t50, ANKUNFT_T, 0.005, "Ankunft aus der Messung bei 50 cm");

  // Messen und Auswerten
  const tab = (basis: SimZustand, orte: number[]): Messtabelle => ({
    zeilen: orte.map((s2) => {
      const m = FAHRBAHN.messen(FAHRBAHN.normalisiere({ ...basis, s2 }));
      if (!m.ok) { fail(w, m.grund); return { werte: {} }; }
      return { werte: m.werte };
    }),
  });
  const wert = (id: string, tabelle: Messtabelle): number => {
    const l = auswerten(FAHRBAHN.auswertungen.find((a) => a.id === id)!, tabelle);
    if ("fehler" in l.ergebnis) { fail(w, `${id}: ${l.ergebnis.fehler}`); return NaN; }
    return l.ergebnis.wert;
  };
  const orte = [0.2, 0.4, 0.6, 0.8, 1];
  const a = (0.02 * G) / 0.25;
  const reihe = tab({ versuch: 1, mz: 0.02, zu: 0.03 }, orte);
  nah(wert("s-t2", reihe), a, 0.01, "a aus s gegen t²");
  nah(wert("v-t", reihe), a, 0.02, "a aus v gegen t");
  nah(wert("s-t", tab({ versuch: 0, v0: 0.35 }, orte)), 0.35, 0.01, "v aus s gegen t");
  nah(wert("klotz", tab({ versuch: 1, mz: 0.02, zu: 0, klotz: 1 }, [0.3, 0.5, 0.7, 0.9])), KLOTZ, 0.03, "Klotzmasse");
  // vor der Schranke gibt es nichts zu übernehmen
  if (FAHRBAHN.messen(FAHRBAHN.normalisiere({ s2: 1 }), 0.1).ok) fail(w, "Messwert vor der Durchfahrt");
}
