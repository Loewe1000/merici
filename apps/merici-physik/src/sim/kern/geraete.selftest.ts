// Messgeräte: Auflösung, Streuung, Zählstatistik, Oszilloskop-Bild.
import { anzeigeText, digital, dunkelzeit, federZeiger, impulse, kraftmesserFuer, lichtschranke, oszillogramm, stoppuhr, stufe125, teslameter, waage, zaehlrate } from "./geraete";

type Fail = (where: string, message: string) => void;

export function runGeraeteSelftest(fail: Fail): void {
  const soll = (ok: boolean, was: string) => { if (!ok) fail("kern/geraete", was); };
  const reihe = (f: (i: number) => number, n = 2000) => Array.from({ length: n }, (_, i) => f(i));
  const mittel = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
  const streuung = (v: number[]) => { const m = mittel(v); return Math.sqrt(mittel(v.map((x) => (x - m) ** 2))); };

  soll(digital(1.23456, 0.01) === 1.23 && anzeigeText(-0.5, 0.01) === "−0,50" && anzeigeText(0.0123, 1e-4, 1000) === "12,3", "digitale Anzeige");
  const hand = reihe((i) => stoppuhr(14.2, 3, i));
  soll(Math.abs(mittel(hand) - 14.2) < 0.01 && Math.abs(streuung(hand) - 0.1) < 0.015, `Stoppuhr: Mittel ${mittel(hand)}, Streuung ${streuung(hand)}`);
  soll(stoppuhr(5, 1, 2) === stoppuhr(5, 1, 2) && stoppuhr(5, 1, 2) !== stoppuhr(5, 2, 2), "gleicher Lauf gleicher Wert, neuer Lauf neuer Wert");
  soll(streuung(reihe((i) => lichtschranke(0.05, 1, i))) < 3e-4, "Lichtschranke streut zu stark");
  soll(dunkelzeit(0.02, 0, 1, 1) === null && Math.abs(dunkelzeit(0.02, 0.5, 1, 1)! - 0.04) < 1e-3, "Verdunkelungszeit");

  soll(kraftmesserFuer(0.8).max === 1 && kraftmesserFuer(7).max === 10, "Messbereich Kraftmesser");
  const g = kraftmesserFuer(4);
  soll(federZeiger(6, g, 1, 1) === null && reihe((i) => federZeiger(4, g, 1, i)!).every((v) => Math.abs(v - 4) <= g.teil / 3 + 1e-9), "Kraftmesser");
  soll(waage(3, 1, 1) === null && Math.abs(waage(0.25, 1, 1)! - 0.25) <= 2e-4, "Waage");

  const z = reihe((i) => impulse(20, 10, 1, i));
  const m = zaehlrate(20) * 10;
  soll(Math.abs(mittel(z) - m) < m * 0.02 && Math.abs(streuung(z) - Math.sqrt(m)) < Math.sqrt(m) * 0.1, `Zählstatistik: ${mittel(z)} ± ${streuung(z)}, erwartet ${m}`);
  soll(Math.abs(mittel(reihe((i) => impulse(0, 100, 1, i), 300)) - 40) < 2, "Nulleffekt");

  soll(Math.abs(teslameter(0.1, 1, 1)! - 0.1) < 0.002 && Math.abs(teslameter(0.1, 1, 1, { winkel: 90 })!) < 0.001, "Teslameter: Winkel");
  soll(teslameter(0.05, 1, 1, { bereich: { max: 0.02, aufloesung: 1e-5 } }) === null, "Teslameter: Bereich überschritten");

  soll(stufe125(0.0003) === 0.0005 && stufe125(1) === 1 && stufe125(3) === 5 && stufe125(7) === 10, "Stufen 1-2-5");
  const bild = oszillogramm((t) => Math.sin(2 * Math.PI * 500 * t + 2), { zeit: 5e-4, spannung: 0.5, rauschen: 0, trigger: 0.004 });
  soll(bild.length === 501 && Math.abs(bild[0]![1]) < 0.1 && bild[10]![1] > bild[0]![1], "Trigger auf steigenden Nulldurchgang");
  soll(bild.every(([x, y]) => x >= 0 && x <= 10 && Math.abs(y) <= 4) && Math.abs(Math.max(...bild.map((p) => p[1])) - 2) < 0.01, "Kästchen");
}
