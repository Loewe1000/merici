// Selbsttest des Physik-Kerns von Wien-Filter und Massenspektrometer gegen die Formeln.
import { K, PROBEN, U_ATOM, filterTempo, normalisiere, peaks, spulenB, spur, tempo, trefferOrt, START } from "./physik";
import { WIENFILTER } from "./def";
import { WIEN_M, WIEN_V } from "./kurs";

type Fail = (where: string, message: string) => void;
const nah = (a: number, b: number, rel: number) => Math.abs(a - b) <= rel * Math.abs(b);

export function runWienfilterSelftest(fail: Fail) {
  const w = "Wien-Filter";
  if (!nah(spulenB(1), 4.23e-3, 0.005)) fail(w, `Spulenfeld je Ampere: ${spulenB(1)}`);
  if (!nah(tempo(2000), 2.652e7, 0.002)) fail(w, "Geschwindigkeit nach 2000 V");
  // v = E/B: geradeaus
  for (const v of [1.5e7, 2.5e7, 3.5e7]) {
    const UK = v * spulenB(0.4) * K.d;
    const s = spur(v, UK, 0.4, false);
    if (s.y === null || Math.abs(s.y) > 2e-5) fail(w, `v = E/B läuft nicht gerade (v = ${v}, y = ${String(s.y)})`);
    const schnell = spur(v * 1.05, UK, 0.4, false), langsam = spur(v * 0.95, UK, 0.4, false);
    if (!(schnell.y! > 0) || !(langsam.y! < 0)) fail(w, "zu schnelle Elektronen gehen nach oben, zu langsame nach unten");
  }
  // Ablenkung im E-Feld allein gegen die Näherung y = 1,5 · a · t²
  const v = tempo(2000), U = 270, a = (K.e * (U / K.d)) / K.m, t = K.L / v;
  const e = spur(v, U, 0, false);
  if (e.y === null || !nah(-e.y, 1.5 * a * t * t, 0.01)) fail(w, `Ablenkung im E-Feld: ${String(e.y)}`);
  // Blende: nur die passende Sorte kommt durch
  const UK = 3e7 * spulenB(0.4) * K.d;
  const durch = K.gemischt.map((g) => spur(g, UK, 0.4, true).ende);
  if (durch.filter((x) => x === "schirm").length !== 1 || durch[2] !== "schirm") fail(w, `Blende: ${durch.join(", ")}`);
  // Massenspektrometer
  const z = normalisiere({ ...START, versuch: 1, U2: 400, Bm: 300 });
  if (!nah(filterTempo(z), 400 / 0.01 / 0.3, 1e-9)) fail(w, "Filtergeschwindigkeit");
  const x = trefferOrt(20, z);
  if (!nah(x, (2 * 20 * U_ATOM * 400) / (K.e * 0.01 * 0.09), 1e-9)) fail(w, "Auftreffort");
  if (!nah(trefferOrt(20, { ...z, Bm: 150 }), 4 * x, 1e-9)) fail(w, "x sinkt mit B²");
  if (PROBEN.some((p) => Math.abs(p.isotope.reduce((s, i) => s + i.anteil, 0) - 1) > 1e-6)) fail(w, "Isotopenanteile ergeben nicht 1");
  if (peaks({ ...z, U2: 1000, Bm: 200 }).some((p) => p.sichtbar)) fail(w, "Peaks außerhalb des Detektors gelten als sichtbar");
  // Messauftrag: ehrlich abgelesene Werte (um 2 mm daneben) liefern die Masse noch auf 1,5 %
  const aus = WIENFILTER.auswertungen.find((q) => q.id === "x-u")!;
  const zeilen = [300, 400, 500, 600, 700].map((U2, i) => {
    const zz = normalisiere({ ...START, versuch: 1, probe: 1, U2, Bm: 300 });
    return { werte: { U2, Bm: 300, x: trefferOrt(PROBEN[1]!.isotope[0]!.u, zz) + (i % 2 ? 0.002 : -0.0015) } };
  });
  const s = zeilen.reduce((q, r) => q + r.werte.U2 * r.werte.x, 0) / zeilen.reduce((q, r) => q + r.werte.U2 ** 2, 0);
  const erg = aus.ergebnis!({ params: [s] } as never, zeilen);
  if ("fehler" in erg || !nah(erg.wert, WIEN_M, 0.015)) fail(w, "Masse aus der Messreihe mit Ablesefehler");
  // verdeckte Geschwindigkeit: die Tabelle verrät sie nicht
  const m = WIENFILTER.messen(WIENFILTER.normalisiere({ geheim: 1, I: 0.4, UK: Math.round((WIEN_V * spulenB(0.4) * K.d) / 10) * 10 }));
  if (!m.ok || "UB" in m.werte) fail(w, "Messauftrag: Messen geht nicht oder verrät U_B");
  // neben der Null wird nicht übernommen
  if (WIENFILTER.messen(WIENFILTER.normalisiere({ geheim: 1, I: 0.4, UK: Math.round((WIEN_V * spulenB(0.4) * K.d) / 10) * 10 + 100 })).ok) fail(w, "Messen neben der Null gilt");
}
