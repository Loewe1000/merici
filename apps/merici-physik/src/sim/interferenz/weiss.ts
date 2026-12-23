// Schirmbild für Weißlicht an Mehrfachspalt und Gitter: viele Wellenlängen (dichtes Spektrum statt einzelner Linien) und eine Darstellung,
// die die höheren Ordnungen aufhellt, damit man die Überlappung sieht. Lage und Reihenfolge der Farben sind gerechnet, nur die Helligkeit ist angehoben.
import { intensitaet, schirmFarben, sinWinkel, spektralRgb, type SchirmOpts } from "../kern/welle";

/** 400 bis 700 nm in Schritten von 2,5 nm */
const LAM = Array.from({ length: 121 }, (_, i) => (400 + i * 2.5) * 1e-9);
const FARBE = LAM.map((l) => spektralRgb(l));
const SUMME = FARBE.reduce<number[]>((s, c) => [s[0]! + c[0], s[1]! + c[1], s[2]! + c[2]], [0, 0, 0]);

/** wie `schirmFarben`; Weißlicht an mehreren Spalten wird dichter abgetastet und aufgehellt */
export function musterFarben(o: SchirmOpts): Float32Array {
  const st = o.struktur;
  if (o.lam.length < 2 || st.N < 2) return schirmFarben(o);
  const out = new Float32Array(o.n * 3);
  const proben = o.proben ?? 6;
  // nur die Spalte untereinander (ohne Spaltbreite); die Spaltfunktion kommt abgeschwächt dazu, fehlende Ordnungen bleiben dunkel
  const reihe = { ...st, b: 0 };
  const verstaerkung = Math.min(40, Math.max(1, 0.35 * st.N));
  for (let i = 0; i < o.n; i++) {
    const summe = [0, 0, 0];
    for (let p = 0; p < proben; p++) {
      const s = -o.halb + ((i + (p + 0.5) / proben) / o.n) * 2 * o.halb;
      const sinA = sinWinkel(s, o.a);
      for (let j = 0; j < LAM.length; j++) {
        const x = (Math.PI * st.b * sinA) / LAM[j]!;
        const huelle = x === 0 ? 1 : (Math.sin(x) / x) ** 2;
        const I = intensitaet(reihe, LAM[j]!, sinA) * huelle ** 0.35;
        const c = FARBE[j]!;
        summe[0]! += I * c[0]; summe[1]! += I * c[1]; summe[2]! += I * c[2];
      }
    }
    for (let c = 0; c < 3; c++) out[i * 3 + c] = Math.min(1, (verstaerkung * summe[c]!) / (proben * SUMME[c]!)) ** 0.45;
  }
  return out;
}
