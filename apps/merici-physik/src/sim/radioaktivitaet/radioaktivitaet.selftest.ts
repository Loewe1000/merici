// Selbsttest „Radioaktivität messen“: Zählstatistik, Absorption, Zerfall, Spektrum gegen bekannte Werte; Musterreihen treffen auch mit anderen Läufen.
import { auswerten } from "../kern/messtabelle";
import { levelStart } from "../kern/kurs";
import type { Messtabelle } from "../kern/typen";
import { RADIOAKTIVITAET } from "./def";
import { RA_LEVEL } from "./kurs";
import { K, NUKLIDE, START, UNBEKANNT_E, alphaLuft, durchlass, erwartetZerfall, linieBei, normalisiere, nullmessung, rate, rateMagnet, zaehlung } from "./physik";

export function runRadioaktivitaetSelftest(fail: (where: string, message: string) => void) {
  const w = "Radioaktivität";
  if (durchlass("alpha", 1, 0.0001) !== 0) fail(w, "α geht durch Papier");
  if (durchlass("beta", 2, 0.005) !== 0 || durchlass("beta", 1, 0.0001) < 0.8) fail(w, "β-Absorption");
  if (Math.abs(durchlass("gamma", 3, K.dhBlei) - 0.5) > 1e-9) fail(w, "Halbwertsdicke");
  if (alphaLuft(0.02) !== 1 || alphaLuft(0.06) !== 0) fail(w, "Reichweite α in Luft");
  const r = (d: number) => rate(normalisiere({ ...START, praep: 3, d }));
  if (Math.abs(r(0.05) / r(0.1) - 4) > 1e-9) fail(w, "Abstandsgesetz");
  const m = (theta: number) => rateMagnet(normalisiere({ ...START, versuch: 1, praep: 2, feld: 1, theta }));
  if (!(m(K.betaWinkel) > m(0) && m(K.betaWinkel) > m(-K.betaWinkel))) fail(w, "Ablenkung β");
  // Poisson: Mittel und Streuung vieler Zählungen
  const z = normalisiere({ ...START, praep: 2, tor: 10 });
  const n = Array.from({ length: 200 }, (_, lauf) => zaehlung({ ...z, lauf: lauf + 1 }));
  const mittel = n.reduce((a, b) => a + b, 0) / n.length;
  const sigma = Math.sqrt(n.reduce((a, b) => a + (b - mittel) ** 2, 0) / n.length);
  if (Math.abs(mittel - 1482) > 15 || Math.abs(sigma / Math.sqrt(mittel) - 1) > 0.25) fail(w, `Zählstatistik (${mittel}, ${sigma})`);
  if (Math.abs(nullmessung(1) - 40) > 20) fail(w, "Nullmessung");
  if (Math.abs(erwartetZerfall(0, 70, 80) - 4) * 2 - Math.abs(erwartetZerfall(0, 0, 10) - 4) > 1e-6) fail(w, "Halbwertszeit");
  if (linieBei(1, Math.round(UNBEKANNT_E / K.jeKanal))?.bekannt !== false || linieBei(0, 500) !== null) fail(w, "Linien");

  // Messaufträge: Mit 30 verschiedenen Läufen landet die Auswertung fast immer in der Toleranz
  for (const [id, aus, wert] of [["ra-6-halbwertszeit", "n-t", NUKLIDE[1].T], ["ra-6-halbwertszeit", "lnN-t", NUKLIDE[1].T], ["ra-9-halbwertsdicke", "lnN-x", K.dhBlei]] as const) {
    const level = RA_LEVEL.find((l) => l.id === id)!;
    const ziel = level.ziel as { relTol: number };
    let gut = 0;
    for (let lauf = 1; lauf <= 30; lauf++) {
      const tab: Messtabelle = { zeilen: [] };
      for (const teil of level.musterloesung.messreihe!) {
        const zz = RADIOAKTIVITAET.normalisiere({ ...levelStart(RADIOAKTIVITAET, level), warten: 0, ...teil, lauf });
        const mm = RADIOAKTIVITAET.messen(zz, typeof teil.t === "number" ? teil.t : undefined);
        if (mm.ok) tab.zeilen.push({ werte: mm.werte });
      }
      const e = auswerten(RADIOAKTIVITAET.auswertungen.find((a) => a.id === aus)!, tab).ergebnis;
      if (!("fehler" in e) && Math.abs(e.wert - wert) <= ziel.relTol * wert) gut++;
    }
    if (gut < 27) fail(w, `${id}: nur ${gut} von 30 Messreihen in der Toleranz`);
  }
}
