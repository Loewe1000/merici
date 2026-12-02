// Zeigerdarstellung (Format „zeiger“): Prüfung der Lücke (gap: "zeiger"), Lösung und Rechnung mit Zeigern.
// Zeiger sind Pfeile: Phase = Richtung (gegen den Uhrzeigersinn von der waagerechten Achse), Amplitude = Länge. Die Prüfung vergleicht
// Vektoren wie bei den Kraftpfeilen (pfeile.ts), die Rückmeldung spricht von Phase und Länge. Länge² gibt die Intensität (bzw. Wahrscheinlichkeit).
import type { GapInput, GapVerdict, PfeilZiel, ZeigerGap } from "../types";
import { loesungPfeil, pruefePfeile, richtungGrad, summe, TOL_ZEIGER } from "./pfeile";

type ZeigerInput = Extract<GapInput, { kind: "zeiger" }>;

export const zeigerLeer = (gap: ZeigerGap): ZeigerInput => ({ kind: "zeiger", pfeile: gap.ziele.map(() => null) });
export const zeigerSolution = (gap: ZeigerGap): ZeigerInput => ({ kind: "zeiger", pfeile: gap.ziele.map(loesungPfeil) });

export function checkZeigerGap(gap: ZeigerGap, input: ZeigerInput): GapVerdict {
  return pruefePfeile(gap.ziele, input.pfeile, {
    tolWinkel: gap.tolWinkel ?? TOL_ZEIGER.tolWinkel,
    tolLaenge: gap.tolLaenge ?? TOL_ZEIGER.tolLaenge,
    tolAngriff: TOL_ZEIGER.tolAngriff,
    art: "zeiger",
    fehler: gap.fehler,
  });
}

/** Zeiger aus Länge und Phase (Grad): Vektor in Kästchen */
export function zeigerVektor(laenge: number, phaseGrad: number): [number, number] {
  const a = (phaseGrad * Math.PI) / 180;
  return [Number((laenge * Math.cos(a)).toFixed(4)), Number((laenge * Math.sin(a)).toFixed(4))];
}

/** Zeigerkette: die Zeiger werden aneinandergehängt; Ergebnis: Anfänge der Zeiger und der resultierende Zeiger */
export function zeigerKette(zeiger: readonly { laenge: number; phase: number }[], start: [number, number] = [0, 0]) {
  const vek = zeiger.map((z) => zeigerVektor(z.laenge, z.phase));
  const anfaenge: [number, number][] = [];
  let p = start;
  for (const v of vek) { anfaenge.push(p); p = [Number((p[0] + v[0]).toFixed(4)), Number((p[1] + v[1]).toFixed(4))]; }
  const res = summe(vek);
  return { vektoren: vek, anfaenge, ende: p, resultierend: res, laenge: Math.hypot(res[0], res[1]), phase: richtungGrad(res[0], res[1]) };
}

/** Intensität (Länge zum Quadrat) bezogen auf die Länge eines Einzelzeigers: zwei gleich lange Zeiger in Phase geben 4 */
export const intensitaetVerhaeltnis = (laenge: number, einzel: number): number => Number(((laenge * laenge) / (einzel * einzel)).toFixed(6));

/** Zeigerziele für eine Kette: die Spitze jedes Zeigers; fest = das Kind setzt nur die Spitze */
export function kettenZiele(zeiger: readonly { name: string; laenge: number; phase: number }[], start: [number, number] = [0, 0]): PfeilZiel[] {
  const k = zeigerKette(zeiger, start);
  return zeiger.map((z, i) => ({ name: z.name, von: k.anfaenge[i]!, dx: k.vektoren[i]![0], dy: k.vektoren[i]![1], fest: true }));
}
