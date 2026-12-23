// Selbsttest der Kreisbewegung: Formeln gegen bekannte Werte, Flug nach dem Schnitt, Messwerte und Auswertungen.
import { auswerten } from "../kern/messtabelle";
import type { Messtabelle, SimZustand } from "../kern/typen";
import { KREIS } from "./def";
import { MASSE_X, SCHEIBE, bahngeschwindigkeit, frequenz, kraft, normalisiere, ort, sensorKraft, zentripetalkraft } from "./physik";

type Fail = (where: string, message: string) => void;

export function runKreisSelftest(fail: Fail) {
  const w = "Kreisbewegung";
  const nah = (ist: number, soll: number, rel: number, was: string) => { if (!(Math.abs(ist - soll) <= rel * Math.abs(soll) + 1e-9)) fail(w, `${was}: ${ist} statt ${soll}`); };
  nah(zentripetalkraft(1, 1, 1), 4 * Math.PI ** 2, 1e-9, "F bei 1 kg, 1 m, 1 Hz");
  const z = normalisiere({ m: 0.2, r: 0.25, U: 6 });
  nah(frequenz(z), 1.25, 1e-9, "f bei 6 V");
  nah(kraft(z), (z.m * bahngeschwindigkeit(z) ** 2) / z.r, 1e-9, "F = m v² / r");
  if (sensorKraft(normalisiere({ m: 0.25, r: 0.4, U: 9 })) !== null) fail(w, "Sensor müsste überlastet sein");
  // Flug geradeaus in Fahrtrichtung: ganz oben nach links, Höhe bleibt
  const s = normalisiere({ versuch: 1, schnitt: true });
  const a = ort(s, SCHEIBE.schnitt), b = ort(s, SCHEIBE.schnitt + 0.2);
  nah(a.x, 0, 1e-6, "Schnitt oben (x)");
  nah(b.y, SCHEIBE.r, 1e-6, "Flug bleibt auf der Höhe");
  if (!(b.x < a.x - 0.2 && b.frei)) fail(w, "Flug nicht tangential nach links");
  // Anzeige steigt mit jeder Stufe der Spannung
  let alt = -1;
  for (let u = 2; u <= 9.001; u += 0.1) {
    const F = sensorKraft(normalisiere({ m: 0.1, r: 0.2, U: u }));
    if (F !== null) { if (F < alt) fail(w, `Sensoranzeige springt zurück bei ${u.toFixed(1)} V`); alt = F; }
  }
  const tab = (basis: SimZustand, teile: SimZustand[]): Messtabelle => ({
    zeilen: teile.map((t) => {
      const zust = KREIS.normalisiere({ ...basis, ...t });
      const m = KREIS.messen(zust);
      if (!m.ok) { fail(w, m.grund); return { werte: {} }; }
      return { werte: m.werte, einstellung: { ...zust } };
    }),
  });
  const wert = (id: string, tabelle: Messtabelle): number => {
    const l = auswerten(KREIS.auswertungen.find((x) => x.id === id)!, tabelle);
    if ("fehler" in l.ergebnis) { fail(w, `${id}: ${l.ergebnis.fehler}`); return NaN; }
    return l.ergebnis.wert;
  };
  nah(wert("F-f2", tab({ unbek: 1, blatt: 1, r: 0.25 }, [4, 5, 6, 7].map((U) => ({ U })))), MASSE_X, 0.02, "Masse aus F gegen f²");
  nah(wert("F-r", tab({ unbek: 1, blatt: 1, U: 6 }, [0.15, 0.2, 0.3, 0.4].map((r) => ({ r })))), MASSE_X, 0.02, "Masse aus F gegen r");
  nah(wert("F-m", tab({ r: 0.25, U: 6 }, [0.05, 0.1, 0.15, 0.2].map((m) => ({ m })))), 0.25 * (2 * Math.PI * 1.25) ** 2, 0.02, "a aus F gegen m");
}
