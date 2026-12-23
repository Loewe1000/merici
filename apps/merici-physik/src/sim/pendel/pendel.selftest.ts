// Selbsttest des Pendels: Periodendauern, Unabhängigkeit von der Amplitude, Dämpfung, Resonanz und die Auswertungen mit gestoppten Zeiten.
import { auslenkung, energien, eigenfrequenz, normalisiere, periode, resonanzAmplitude } from "./physik";
import { PENDEL } from "./def";
import { auswerten } from "../kern/messtabelle";

type Fail = (where: string, message: string) => void;
const nah = (a: number, b: number, rel = 1e-3) => Math.abs(a - b) <= rel * Math.abs(b);

export function runPendelSelftest(fail: Fail) {
  const w = "Pendel";
  const z = normalisiere({ feder: 2, m: 0.2 });
  if (!nah(periode(z), 2 * Math.PI * Math.sqrt(0.01))) fail(w, `T des Federpendels: ${periode(z)}`);
  if (periode(normalisiere({ ...z, A: 0.01 })) !== periode(normalisiere({ ...z, A: 0.06 }))) fail(w, "T hängt von der Amplitude ab");
  if (!nah(periode(normalisiere({ feder: 2, m: 0.4 })) / periode(normalisiere({ feder: 2, m: 0.1 })), 2)) fail(w, "vierfache Masse gibt nicht doppeltes T");
  if (!nah(periode(normalisiere({ versuch: 1, l: 0.995 })), 2.0, 2e-3)) fail(w, "Sekundenpendel");
  // Nach einer Periode steht die ungedämpfte Schwingung wieder am selben Ort
  if (!nah(auslenkung(z, periode(z) / 4), z.A, 0.01)) fail(w, "Amplitude nach T/4");
  const nass = normalisiere({ ...z, daempfer: 2 });
  if (!(energien(nass, 3).summe < 0.2 * energien(nass, 0).summe)) fail(w, "Dämpfung nimmt keine Energie weg");
  const e0 = energien(z, 0.01).summe, e1 = energien(z, 0.17).summe;
  if (!nah(e1, e0, 0.02)) fail(w, "Energie ohne Dämpfung nicht erhalten");
  const r = normalisiere({ versuch: 2, feder: 2, m: 0.2 });
  const f0 = eigenfrequenz(r);
  if (!(resonanzAmplitude(r, f0) > 0.056 && resonanzAmplitude(r, 1) < 0.01 && resonanzAmplitude(r, 2.5) < 0.01)) fail(w, "Resonanzkurve");
  if (normalisiere({ versuch: 2, daempfer: 0 }).daempfer !== 1) fail(w, "Erreger ohne Dämpfer zugelassen");
  const m = PENDEL.messen(normalisiere({ feder: 2, m: 0.2, perioden: 10, stopp: 6.28 }));
  if (!m.ok || !nah(m.werte.T!, 0.628)) fail(w, "Messzeile aus der Stoppuhr");
  const x = PENDEL.messen(normalisiere({ feder: 4, m: 0.3, perioden: 10, stopp: 8.6 }));
  if (!x.ok || "D" in x.werte) fail(w, "Feder ohne Aufdruck: Messzeile fehlt oder verrät D");
  if (PENDEL.messen(normalisiere({ stopp: 0 })).ok) fail(w, "Messen ohne gestoppte Zeit");
  if (PENDEL.messen(normalisiere({ feder: 1, m: 0.3, perioden: 10, stopp: 0.2 })).ok) fail(w, "Antippen der Stoppuhr gilt als Messung");
  if (Math.abs(auslenkung(r, 0)) > 1e-9 || !nah(Math.abs(auslenkung({ ...r, fE: f0 }, 40)), Math.abs(auslenkung({ ...r, fE: f0 }, 40 + 1 / f0)), 0.01)) fail(w, "Einschwingen: Start in Ruhe oder Endzustand falsch");
  // Angezeigte Steigung F gegen y passt zur Federkonstante und zu ihrer Einheit N/m
  const kraft = normalisiere({ feder: 5, m: 0.3, A: 0.05, kraft: 1 });
  const zeilen = [0.05, 0.1, 0.17, 0.24, 0.31, 0.38].map((t) => { const x = PENDEL.messen(kraft, t); return { werte: x.ok ? x.werte : {} }; });
  const aus = PENDEL.auswertungen.find((a) => a.id === "F-y")!;
  const lauf = auswerten(aus, { zeilen });
  const anzeige = lauf.fit ? (lauf.fit.params[0]! * aus.y.faktor) / aus.x.faktor : NaN;
  if (!nah(-anzeige, 25, 0.03)) fail(w, `Angezeigte Steigung F gegen y: ${anzeige}`);
}
