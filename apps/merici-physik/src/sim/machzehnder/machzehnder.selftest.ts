// Selbsttest des Mach-Zehnder-Interferometers: Grenzfälle gegen bekannte Werte, Zählstatistik und die Auswertungen (Wellenlänge, Sichtbarkeit).
import { auswerten } from "../kern/messtabelle";
import type { Messtabelle } from "../kern/typen";
import { MACHZEHNDER } from "./def";
import { K, einzelKlicks, normalisiere, wahrscheinlich, zaehler } from "./physik";

type Fail = (where: string, message: string) => void;

export function runMachzehnderSelftest(fail: Fail) {
  const w = "Mach-Zehnder";
  const nah = (name: string, ist: number, soll: number, tol = 1e-9) => { if (!(Math.abs(ist - soll) <= tol)) fail(w, `${name}: ${ist} statt ${soll}`); };
  const P = (z: Record<string, number | boolean>) => wahrscheinlich(normalisiere({ q: 1, bs2: 1, ...z }));
  nah("d = 0: D1", P({ d: 0 })[0], 1);
  nah("d = 0: D2", P({ d: 0 })[1], 0);
  // λ/2 bei 633 nm liegt bei 316,4 nm; das Raster ist 10 nm
  nah("halbe Wellenlänge: D2", P({ d: 320 })[1], 1, 1e-2);
  nah("cos²-Gesetz", P({ d: 210 })[0], Math.cos((Math.PI * 210) / 632.8) ** 2);
  for (const d of [0, 130, 500]) {
    nah("Sperre D1", P({ d, sperre: 2 })[0], 0.25);
    nah("Sperre D2", P({ d, sperre: 1 })[1], 0.25);
    nah("ohne Teiler 2", P({ d, bs2: 0 })[0], 0.5);
    nah("senkrechte Filter", P({ d, pf: true, theta: 90 })[0], 0.25);
    nah("Filter 0° vor Detektoren", P({ d, pf: true, theta: 90, rad: 1 })[0], 0.125);
    const a = P({ d, pf: true, theta: 90, rad: 2 }), b = P({ d, pf: true, theta: 90, rad: 4 });
    nah("Radierer +45° und −45° ergänzen sich", a[0] + b[0], 0.25);
  }
  nah("Radierer: Muster bei 45°", P({ d: 0, pf: true, theta: 90, rad: 2 })[0], 0.25);
  nah("Radierer: D2 bei d = 0", P({ d: 0, pf: true, theta: 90, rad: 2 })[1], 0);
  // Sichtbarkeit V = cos(θ) bei beliebigem Winkel
  for (const theta of [0, 30, 60, 90]) {
    let max = 0, min = 1;
    for (let d = 0; d <= K.dMax; d += 10) { const p = P({ d, pf: true, theta })[0]; max = Math.max(max, p); min = Math.min(min, p); }
    nah(`Sichtbarkeit bei ${theta}°`, (max - min) / (max + min), Math.cos((theta * Math.PI) / 180), 0.01);
  }
  // Einzelklicks: jedes Photon landet höchstens einmal, Häufigkeit nahe der Wahrscheinlichkeit
  const k = einzelKlicks(normalisiere({ q: 1, bs2: 1, d: 210, n: 20000 }));
  nah("Anteil an D1", k.mit.d1 / 20000, P({ d: 210 })[0], 0.015);
  if (k.mit.d1 + k.mit.d2 + k.mit.weg !== 20000) fail(w, "Klicks verschwinden");
  const spaet = einzelKlicks(normalisiere({ q: 1, bs2: 2, d: 0, n: 4000 }));
  if (spaet.mit.d2 !== 0) fail(w, "späte Wahl: mit Teiler 2 klickt D2");
  nah("späte Wahl: ohne Teiler 2", spaet.ohne.d1 / spaet.ohne.n, 0.5, 0.05);
  if (zaehler(normalisiere({ d: 100 }))[0] !== zaehler(normalisiere({ d: 100 }))[0]) fail(w, "Zähler nicht wiederholbar");

  nah("Quelle zu: nur Untergrund", zaehler(normalisiere({ zu: 1, tor: 10, d: 0 }))[0], 10 * K.dunkel, 25);
  // Auswertungen mit verschiedenen Messreihen: Periode (810 nm) und Sichtbarkeit
  const reihe = (start: Record<string, number | boolean>, ds: number[]): Messtabelle => ({
    zeilen: ds.flatMap((d) => { const z = MACHZEHNDER.normalisiere({ ...MACHZEHNDER.start, ...start, d }); const m = MACHZEHNDER.messen(z); return m.ok ? [{ werte: m.werte, einstellung: { ...z } }] : []; }),
  });
  const ergebnis = (id: string, tab: Messtabelle) => auswerten(MACHZEHNDER.auswertungen.find((a) => a.id === id)!, tab).ergebnis;
  for (const lauf of [1, 2, 3, 7]) {
    const e = ergebnis("lambda", reihe({ q: 2, modus: 0, lauf }, [0, 200, 400, 600, 800, 1000, 1200, 1400]));
    if ("fehler" in e) fail(w, `Periodenfit: ${e.fehler}`); else nah(`λ (Lauf ${lauf})`, e.wert, 810e-9, 810e-9 * 0.04);
    const v = ergebnis("sicht", reihe({ q: 1, modus: 0, pf: true, theta: 60, tor: 10, lauf }, [0, 160, 320, 480, 640, 800, 960, 1120, 1280, 1440]));
    if ("fehler" in v) fail(w, `Sichtbarkeit: ${v.fehler}`); else nah(`V (Lauf ${lauf})`, v.wert, 0.48, 0.03);
    const s = ergebnis("sicht", reihe({ q: 1, modus: 0, pf: true, theta: 60, tor: 10, just: 1, lauf }, [0, 160, 320, 480, 640, 800, 960, 1120, 1280, 1440]));
    if ("fehler" in s) fail(w, `Sichtbarkeit (schlechter justiert): ${s.fehler}`); else nah(`V schlechter justiert (Lauf ${lauf})`, s.wert, 0.45, 0.02);
  }
  const kurz = ergebnis("lambda", reihe({ q: 2, modus: 0 }, [0, 30, 60, 90, 120, 150]));
  if (!("fehler" in kurz)) fail(w, "Periodenfit: zu kurze Reihe liefert ein Ergebnis");
}
