// Selbsttest der Physik von „Kraft auf Ströme“: bekannte Werte, Richtungen, Sensor-Anzeige und Rückrechnung auf B.
import { auswerten } from "../kern/messtabelle";
import { STROMWAAGE } from "./def";
import { K, ausschlag, drift, elektronenzahl, kraft, lorentz, normalisiere, richtung, sensorKraft } from "./physik";

type Fail = (where: string, message: string) => void;
const fast = (a: number, b: number, rel = 1e-3) => Math.abs(a - b) <= rel * Math.abs(b);

export function runStromwaageSelftest(fail: Fail) {
  const w = "Stromwaage";
  const z = (o: Record<string, number | boolean>) => normalisiere({ versuch: 1, I: 4, l: 0.08, ...o });
  if (!fast(kraft(z({})), 4 * 0.08 * 0.08)) fail(w, `F = I l B falsch (${kraft(z({}))})`);
  if (!fast(kraft(z({ winkel: 30 })), kraft(z({})) / 2)) fail(w, "sin(30°) falsch");
  if (kraft(z({ winkel: 0 })) !== 0) fail(w, "Längs zum Feld muss die Kraft null sein");
  if (richtung(z({ stromUm: true })) !== -1 || richtung(z({ stromUm: true, magnetUm: true })) !== 1) fail(w, "Richtung beim Umpolen falsch");
  const a = ausschlag(normalisiere({ versuch: 0, I: 3 }));
  if (!(a > 5 && a < 30)) fail(w, `Ausschlag der Schaukel ungeeignet (${a}°)`);
  if (!fast(drift(z({ I: 5 })), 5 / (8.5e28 * 1.602e-19 * 1e-6))) fail(w, "Driftgeschwindigkeit falsch");
  if (!fast(elektronenzahl(z({})) * lorentz(z({})), Math.abs(kraft(z({}))))) fail(w, "N · F_L muss die Kraft auf den Draht ergeben");
  if (sensorKraft(z({ I: 0 })) !== 0) fail(w, "Sensor ist bei I = 0 nicht tariert");
  // Anzeige wächst mit I und bleibt nahe am wahren Wert
  for (const magnet of [1, 2]) for (const l of K.breiten) {
    let alt = -1;
    for (let i = 5; i <= 50; i++) {
      const s = z({ I: i / 10, l, magnet });
      const F = sensorKraft(s);
      if (F < alt - 1e-12) { fail(w, `Sensor springt rückwärts bei ${i / 10} A, l = ${l}`); break; }
      if (Math.abs(F - kraft(s)) > 0.012 * kraft(s) + 1.5 * K.sensor) { fail(w, `Sensor zu ungenau bei ${i / 10} A`); break; }
      alt = F;
    }
  }
  // Messreihe zurück auf B
  for (const id of ["F-I", "F-l"]) {
    const zeilen = [1, 2, 3, 4].map((k) => {
      const m = STROMWAAGE.messen({ ...z(id === "F-I" ? { I: k, magnet: 2 } : { l: K.breiten[k - 1]!, magnet: 2 }) });
      return { werte: m.ok ? m.werte : {} };
    });
    const e = auswerten(STROMWAAGE.auswertungen.find((x) => x.id === id)!, { zeilen }).ergebnis;
    if ("fehler" in e || !fast(e.wert, K.B[2]!, 0.03)) fail(w, `${id}: B nicht zurückgewonnen (${"fehler" in e ? e.fehler : e.wert})`);
  }
}
