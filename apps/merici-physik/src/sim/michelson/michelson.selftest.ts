// Selbsttest des Michelson-Interferometers: Physik gegen bekannte Werte, Ablesen und Rückrechnung in den Auswertungen (auch mit Ablesefehler).
import { auswerten } from "../kern/messtabelle";
import { MICHELSON } from "./def";
import { K, empfang, helligkeit, maximaZahl, normalisiere } from "./physik";

type Fail = (where: string, message: string) => void;
const fast = (a: number, b: number, rel = 1e-3) => Math.abs(a - b) <= rel * Math.abs(b);

export function runMichelsonSelftest(fail: Fail) {
  const w = "Michelson";
  const z = (o: Record<string, number>) => normalisiere(o);
  if (helligkeit(z({})) !== 1) fail(w, "Am Start muss die Mitte hell sein");
  // zehn Maxima roten Lichts: Spiegel 5 λ, Schraube zehnmal so weit
  if (!fast(maximaZahl(z({ x: 31.6 })), 10, 0.003)) fail(w, `10 Maxima falsch (${maximaZahl(z({ x: 31.6 }))})`);
  if (helligkeit(z({ x: 31.6 })) < 0.95) fail(w, "beim zehnten Maximum nicht hell");
  if (helligkeit(z({ x: 1.6 })) > 0.05) fail(w, "bei λ/4 Spiegelweg nicht dunkel");
  // Küvette: rund 43 Maxima bis zum Vakuum
  if (!fast(maximaZahl(z({ versuch: 2, p: 113 })), (2 * 0.05 * 2.72e-4 * (900 / 1013)) / 632.8e-9)) fail(w, "Küvette falsch");
  // Metallstab: 13,5 Maxima, am Ende dunkel
  if (!fast(maximaZahl(z({ versuch: 3, w: 100 })), 13.5) || helligkeit(z({ versuch: 3, w: 100 })) > 0.01) fail(w, "Metallstab: am Ende nicht 13,5 Maxima und dunkel");
  // Mikrowelle: Maxima alle 16 mm
  for (let k = 0; k < 6; k++) if (empfang(z({ versuch: 1, s: 7.5 + 16 * k })) < 74) fail(w, `Mikrowelle: kein Maximum bei Nummer ${k}`);
  if (empfang(z({ versuch: 1, s: 15.5 })) > 12) fail(w, "Mikrowelle: kein Minimum");
  // Auswertungen mit ehrlichem Ablesefehler (abwechselnd ± eine Toleranz, ohne Zählfehler)
  const reihe = (id: string, zustaende: Record<string, number>[], spalte: string | null, fehler: number) =>
    auswerten(MICHELSON.auswertungen.find((a) => a.id === id)!, {
      zeilen: zustaende.map((o, i) => {
        const m = MICHELSON.messen({ ...z(o) });
        const werte = m.ok ? { ...m.werte } : {};
        if (spalte) werte[spalte]! += (i % 2 ? 1 : -1) * fehler;
        return { werte };
      }),
    }).ergebnis;
  const pruefe = (name: string, e: ReturnType<typeof reihe>, soll: number, rel: number) => {
    if ("fehler" in e || !fast(e.wert, soll, rel)) fail(w, `${name}: ${"fehler" in e ? e.fehler : e.wert} statt ${soll}`);
  };
  for (const laser of [1, 2]) {
    const je = 5 * K.lambda[laser]! * 1e6;
    pruefe(`x-N Laser ${laser}`, reihe("x-N", [0, 10, 20, 30].map((N) => ({ laser, x: N * je, strich: N })), "x", 1.5e-6), K.lambda[laser]!, 0.03);
  }
  pruefe("w-N", reihe("w-N", [0, 3, 6, 9, 12].map((N) => ({ versuch: 3, w: (N / 13.5) * 100, strich: N })), "dT", 0.005), K.stabHub, 0.02);
  pruefe("s-N", reihe("s-N", [0, 1, 2, 3].map((k) => ({ versuch: 1, s: 7.5 + 16 * k, strich: k + 1 })), "s", 8e-4), K.lambdaMw, 0.04);
  pruefe("N-p", reihe("N-p", [0, 10, 20, 30].map((N) => ({ versuch: 2, p: 1013 - (N * 1013) / 42.98, strich: N })), null, 0), K.nLuft, 0.01);
}
