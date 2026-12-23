// Physik-Kern zum Hall-Effekt gegen bekannte Werte, Messreihen mit Ablesetoleranz und Rauschen.
import { auswerten, leereTabelle, uebernehmen } from "../kern/messtabelle";
import type { Messtabelle, SimZustand } from "../kern/typen";
import { HALLEFFEKT } from "./def";
import { K, anzeigeU, aufloesungU, drift, hallSpannung, normalisiere, querSpannung } from "./physik";

type Fail = (where: string, message: string) => void;

export function runHalleffektSelftest(fail: Fail) {
  const w = "Hall-Effekt";
  const nah = (ist: number, soll: number, rel: number, was: string) => { if (!(Math.abs(ist - soll) <= rel * Math.abs(soll))) fail(w, `${was}: ${ist} statt ${soll}`); };
  const z = (o: object) => normalisiere(o);
  // Germanium: B = 0,2 T, I = 30 mA, d = 1 mm, n = 1,25e21 ergibt 30 mV; Elektronen negativ, Löcher positiv
  nah(hallSpannung(z({ material: 0, is: 0.03, im: 2 })), -0.02996, 0.005, "Ge n");
  nah(hallSpannung(z({ material: 1, is: 0.03, im: 2 })), 0.02996, 0.005, "Ge p");
  // Kupfer: etwa 5,9 µV bei 10 A, Driftgeschwindigkeit etwa 1,6 mm/s
  nah(hallSpannung(z({ material: 2, ic: 10, im: 2 })), -5.87e-6, 0.01, "Kupfer");
  nah(drift(z({ material: 2, ic: 10 })), 1.63e-3, 0.01, "Drift Kupfer");
  // Umpolen kehrt das Vorzeichen um, ohne Strom oder Feld nichts
  if (querSpannung(z({ im: 2, umgepolt: true })) !== -querSpannung(z({ im: 2 }))) fail(w, "Umpolen");
  if (querSpannung(z({ im: 0 })) !== 0 || querSpannung(z({ is: 0 })) !== 0) fail(w, "ohne Feld oder Strom");
  // Abgleich hebt die Fehlspannung auf, unabhängig vom Strom
  for (const is of [0.01, 0.05]) if (Math.abs(querSpannung(z({ fehl: 1, im: 0, is, abgleich: K.rFehl / K.rAbgleich }))) > 1e-9) fail(w, "Abgleich");
  nah(anzeigeU(z({ im: 2 })), querSpannung(z({ im: 2 })), 0.01, "Anzeige");
  // Messreihen mit Ablesewerten an beiden Enden der Toleranz: n und B_x bleiben innerhalb der Kurs-Toleranz
  const reihe = (basis: object, teile: object[], id: string, versatz: (i: number) => number): number | null => {
    let tab: Messtabelle = leereTabelle();
    for (const [i, t] of teile.entries()) {
      const s = z({ ...basis, ...t });
      const x = uebernehmen(HALLEFFEKT, s as unknown as SimZustand, tab, 30, undefined, { U: anzeigeU(s) + versatz(i) * aufloesungU(s) });
      if (x.fehler) { fail(w, `${id}: ${x.fehler}`); return null; }
      tab = x.tabelle;
    }
    const e = auswerten(HALLEFFEKT.auswertungen.find((a) => a.id === id)!, tab, 5).ergebnis;
    if ("fehler" in e) { fail(w, `${id}: ${e.fehler}`); return null; }
    return e.wert;
  };
  for (const v of [() => 1, () => -1, (i: number) => (i % 2 ? 1 : -1)]) {
    const n = reihe({ material: 3, im: 1, ablesen: 1 }, [0.01, 0.02, 0.03, 0.04, 0.05].map((is) => ({ is })), "n-I", v);
    if (n !== null) nah(n, 2.6e21, 0.06, "n aus U gegen I");
    const n2 = reihe({ material: 3, is: 0.03, ablesen: 1 }, [0.5, 1, 1.5, 2, 2.5].map((im) => ({ im })), "n-B", v);
    if (n2 !== null) nah(n2, 2.6e21, 0.06, "n aus U gegen B");
    for (const abgleich of [0, 4]) {
      const b = reihe({ material: 0, is: 0.03, fehl: 1, ablesen: 1, abgleich }, [0, 0.5, 1, 1.5, 2, 2.5].map((im) => ({ im })), "eich", v);
      if (b !== null) nah(b, K.bUnbekannt, 0.04, "B_x");
    }
  }
  if (HALLEFFEKT.messen(z({ quelle: 1, fehl: 1 }) as unknown as SimZustand).ok) fail(w, "Unbekannter Magnet lässt sich nicht in die Tabelle übernehmen");
}
