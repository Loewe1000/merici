// Selbsttest der Physik des Coulomb-Versuchs: bekannte Werte, Influenz, Ladungsverlust, Sensor, Feldlinien und Rückrechnung auf ε₀.
import { ablesungEintragen, auswerten, leereTabelle, uebernehmen } from "../kern/messtabelle";
import { COULOMB_SIM } from "./def";
import { COULOMB_LEVEL } from "./kurs";
import { COULOMB, K, feld, feldlinien, influenzFaktor, kraft, normalisiere, nullstelle, punktKraft, q1, q2, sensorKraft } from "./physik";

type Fail = (where: string, message: string) => void;
const fast = (a: number, b: number, rel = 1e-3) => Math.abs(a - b) <= rel * Math.abs(b);

export function runCoulombSelftest(fail: Fail) {
  const w = "Coulomb";
  if (!fast(COULOMB, 8.988e9)) fail(w, "1/(4πε₀) falsch");
  if (!fast(punktKraft(1e-8, 1e-8, 0.1), 8.988e-5)) fail(w, "Punktladungskraft falsch");
  const z = (o: Record<string, number | boolean>) => normalisiere(o);
  if (!fast(q1(z({ U1: 10000 })), 2.225e-8)) fail(w, `Ladung der Kugel falsch (${q1(z({ U1: 10000 }))})`);
  if (!(influenzFaktor(0.05, true) < 0.8 && influenzFaktor(0.05, false) > 1.2 && influenzFaktor(0.2, true) > 0.995)) fail(w, "Influenzfaktor unplausibel");
  if (!(kraft(z({})) > 0 && kraft(z({ minus: true })) < 0)) fail(w, "Vorzeichen der Kraft falsch");
  // die Sichtaufgaben: halber Abstand etwa Faktor 4, bei 5 cm deutlich weniger
  const bei = (r: number) => sensorKraft(z({ r }));
  if (Math.abs(bei(0.1) / bei(0.2) - 4) > 0.25) fail(w, `10 cm zu 20 cm nicht etwa 4 (${bei(0.1) / bei(0.2)})`);
  if (!(bei(0.05) / bei(0.1) < 3.3)) fail(w, "Influenz bei 5 cm nicht sichtbar");
  const v = kraft(z({ r: 0.1, t: 10 })) / kraft(z({ r: 0.1 }));
  if (!(v > 0.45 && v < 0.55)) fail(w, `Kraft nach 10 min nicht etwa die Hälfte (${v})`);
  if (q2(z({ t: 10 })) / q2(z({})) < 0.69 || q2(z({ t: 10 })) / q2(z({})) > 0.71) fail(w, "Ladung nach 10 min nicht 70 %");
  // Sensor wächst mit der Ladung
  let alt = -1;
  for (let u = 0; u <= 25; u++) {
    const F = sensorKraft(z({ U2: u * 1000, r: 0.1 }));
    if (F < alt - 1e-12) { fail(w, `Sensor springt rückwärts bei ${u} kV`); break; }
    alt = F;
  }
  // feldfreier Punkt
  const null4 = z({ r: 0.12, U1: 5000, U2: 20000 });
  const x = nullstelle(null4);
  if (x === null || !fast(x, 0.04)) fail(w, `Nullstelle falsch (${x})`);
  else if (Math.hypot(...feld(q1(null4), q2(null4), 0.12, x, 0)) > 1e-6) fail(w, "Feld an der Nullstelle nicht null");
  if (nullstelle(z({ minus: true })) !== null) fail(w, "Ungleichnamig: kein feldfreier Punkt dazwischen");
  // Feldlinien: keine ungültigen Punkte, bei null Ladung keine
  for (const b of [2e-8, -2e-8, 0]) {
    const l = feldlinien({ a: 2e-8, b, r: 0.12 }, 2e-8);
    if (!l.length || l.some((p) => p.some(([px, py]) => !Number.isFinite(px) || !Number.isFinite(py)))) fail(w, "Feldlinien ungültig");
  }
  if (feldlinien({ a: 0, b: 0, r: 0.12 }, 2e-8).length) fail(w, "Ohne Ladung keine Feldlinien");
  // Kraft je Ladung: Sollwert des ersten Levels, offene Ablesung sperrt die nächste Zeile
  const feldLevel = COULOMB_LEVEL.find((l) => l.id === "coul-11-kraft-je-ladung")!;
  if (feldLevel.ziel.typ === "ergebnis") {
    const E = kraft(z({ r: 0.12, U2: 15000, U1: 10000 })) / q1(z({ U1: 10000 }));
    if (!fast(feldLevel.ziel.wert, E, 0.005)) fail(w, `Kraft je Ladung: Sollwert passt nicht (${E})`);
  }
  // gA-Messauftrag: auch mit kleinen Ladungen (grobe Sensorstufen) landet eine ehrlich abgelesene Reihe in der Toleranz
  const jeLadung = COULOMB_SIM.auswertungen.find((a) => a.id === "F-Q1")!;
  for (const us of [[1, 2, 3, 4], [2, 4, 6, 8], [5, 10, 15, 20], [10, 15, 20, 25]]) {
    const zeilen = us.map((u) => { const m = COULOMB_SIM.messen({ ...z({ r: 0.12, U2: 15000, U1: u * 1000 }) }); return { werte: m.ok ? m.werte : {} }; });
    const e = auswerten(jeLadung, { zeilen }, 4).ergebnis;
    if (feldLevel.ziel.typ === "ergebnis" && !("wert" in e && fast(e.wert, feldLevel.ziel.wert, feldLevel.ziel.relTol))) fail(w, `Kraft je Ladung: Reihe ${us.join(" ")} kV passt nicht (${"wert" in e ? e.wert : e.fehler})`);
  }
  if (nullstelle(z({ U2: 0 })) !== null || "nullstelle" in COULOMB_SIM.kennzahlen({ ...z({ minus: true }) })) fail(w, "Ohne feldfreien Punkt darf es keine Kennzahl geben");
  const offen = uebernehmen(COULOMB_SIM, { ...z({ ablesen: 1, r: 0.1 }) }, leereTabelle());
  if (!uebernehmen(COULOMB_SIM, { ...z({ ablesen: 1, r: 0.15 }) }, offen.tabelle).fehler?.startsWith("Trag erst")) fail(w, "Offene Ablesung sperrt nicht");
  const zeile = offen.tabelle.zeilen[0]!;
  const gelesen = ablesungEintragen(COULOMB_SIM, offen.tabelle, zeile, "F", Number((sensorKraft(z({ r: 0.1 })) * 1000).toFixed(2)) / 1000);
  if (!gelesen.urteil.ok || uebernehmen(COULOMB_SIM, { ...z({ ablesen: 1, r: 0.15 }) }, gelesen.tabelle).fehler) fail(w, "Nach dem Ablesen geht es nicht weiter");
  // Messauftrag: ehrlich abgelesene Reihen landen in der Toleranz, Abstände ganz nah nicht
  const level = COULOMB_LEVEL.find((l) => l.id === "coul-7-messauftrag")!;
  if (!level || level.ziel.typ !== "ergebnis") { fail(w, "Messauftrag ohne Ergebnis"); return; }
  const aus = COULOMB_SIM.auswertungen.find((a) => a.id === "F-r2")!;
  const reihe = (rs: number[], U: number, lauf = 0) => {
    const zeilen = rs.map((r) => { const m = COULOMB_SIM.messen({ ...z({ r, U1: U, U2: U, lauf }) }); return { werte: m.ok ? m.werte : {} }; });
    const e = auswerten(aus, { zeilen }, 5).ergebnis;
    return "fehler" in e ? NaN : e.wert;
  };
  const tol = level.ziel.relTol;
  for (const [rs, U] of [[[0.1, 0.12, 0.14, 0.17, 0.2], 10000], [[0.1, 0.13, 0.16, 0.2, 0.25], 20000], [[0.09, 0.11, 0.13, 0.15, 0.2], 25000], [[0.15, 0.17, 0.19, 0.22, 0.25], 25000]] as [number[], number][]) {
    const e = reihe(rs, U);
    if (!(Math.abs(e / K.eps0 - 1) <= tol)) fail(w, `Reihe ${rs.join(" ")} bei ${U} V: ε₀ um ${((e / K.eps0 - 1) * 100).toFixed(1)} % daneben`);
  }
  if (Math.abs(reihe([0.05, 0.055, 0.06, 0.065, 0.07], 15000) / K.eps0 - 1) <= tol) fail(w, "Reihe nur bei kleinem Abstand darf nicht gelten");
}
