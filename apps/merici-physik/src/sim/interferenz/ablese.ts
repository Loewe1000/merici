// Ablesen an der Interferenz-Simulation, reine Rechnung ohne Grafik (läuft in Node): Welchen Ausschnitt des Schirms die Lupe zeigt und wie hell
// das Muster darin ist. Das Maßband am Schirm hat seine Null in der Mitte (links negative Zahlen), die Teilung ist 1 mm. Die Lupe zeigt den Schirm
// am Messpunkt: Steht er auf einem Maximum (beim Einzelspalt: Minimum), liegt es in der Mitte des Fensters, sonst der Messpunkt selbst.
// Das Fenster steht ruhig: Es springt nur in festen Schritten von 10 mm (am Maßband ausgerichtet), solange der Messpunkt nicht weiter wandert, bleibt es stehen.
// Das Kind zählt k und liest d_k an der Skala ab; die Zahl steht nirgends im Text. Die Darstellung steht in lupe.tsx.
import { imFenster, lupenFenster, type LupenFenster } from "../kern/ablese";
import { intensitaet, sinWinkel } from "../kern/welle";
import { K, ableseSoll, aufbau, hauptmaximumLage, type InterferenzZustand } from "./physik";

/** Maßband in mm: Teilung 1 mm, eine Zahl je 5 mm, über die ganze Schirmbreite, das Fenster der Lupe ist 20 mm breit und rastet in Schritten von 10 mm ein */
export const SKALA = { teil: 1, zahlenJe: 5, schritt: 10, von: -K.schirmHalb * 1000, bis: K.schirmHalb * 1000, breite: 20 } as const;

export interface SchirmLupeAnsicht {
  /** Lage des Maximums bzw. Minimums in mm mit dem Vorzeichen der Schirmseite, wenn der Messpunkt auf einem steht; sonst null */
  marke: number | null;
  /** Ausschnitt in mm */
  fenster: LupenFenster;
  /** Lage des Messpunkts in mm (mit Vorzeichen), für die Marke auf dem Maßband; null, wenn er nicht im Ausschnitt liegt */
  messpunkt: number | null;
}

/** Was die Lupe zeigt (nur sinnvoll, wenn die Lichtquelle ein Laser ist, siehe `lupeMoeglich`) */
export function lupeFuer(z: InterferenzZustand): SchirmLupeAnsicht {
  const soll = ableseSoll(z);
  const seite = z.s < 0 ? -1 : 1;
  const marke = soll === null ? null : seite * soll.d * 1000;
  const mitte = Math.round((marke ?? z.s * 1000) / SKALA.schritt) * SKALA.schritt;
  const fenster = lupenFenster(mitte, SKALA.breite, SKALA.von, SKALA.bis, SKALA.teil);
  const sMm = z.s * 1000;
  return { marke, fenster, messpunkt: imFenster(sMm, fenster) ? sMm : null };
}

/** Weißlicht hat keine einzelne Lage eines Maximums: dort gibt es nichts abzulesen */
export const lupeMoeglich = (z: InterferenzZustand): boolean => !aufbau(z).weiss;

/**
 * Helligkeit I/I₀ an `n` gleich verteilten Stellen des Fensters (mm); bei Weißlicht leer. Mehrfachspalt und Gitter haben sehr schmale Maxima (beim Gitter
 * mit 100 Spalten und dem Schirm nahe an der Blende weit unter einem Bildpunkt): Je Bildpunkt gilt die größte Helligkeit mehrerer Teilproben, und die
 * genaue Lage jedes Maximums im Fenster ist mit dabei, damit die Linie nicht zwischen zwei Bildpunkten verloren geht. Der Einzelspalt ist glatt,
 * dort zählt der Mittelwert (ein Minimum bleibt ein Tal).
 */
export function lupenProfil(z: InterferenzZustand, f: LupenFenster, n: number): number[] {
  const A = aufbau(z);
  if (A.weiss) return [];
  const einzel = A.blende.art === "einzel";
  const proben = einzel ? 1 : 16;
  const wert = (smm: number) => intensitaet(A.struktur, A.lam1, sinWinkel(smm / 1000, z.a));
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    let m = 0, mx = 0;
    for (let p = 0; p < proben; p++) {
      const I = wert(f.von + ((i + (p + 0.5) / proben) / n) * (f.bis - f.von));
      m += I; mx = Math.max(mx, I);
    }
    out.push(einzel ? m / proben : mx);
  }
  if (!einzel) {
    for (let k = 1; k < 80; k++) {
      const lage = hauptmaximumLage(z, k);
      if (lage === null || lage * 1000 > Math.max(Math.abs(f.von), Math.abs(f.bis)) + 1) break;
      for (const sg of [1, -1]) {
        const smm = sg * lage * 1000;
        if (smm < f.von || smm > f.bis) continue;
        const i = Math.min(n - 1, Math.floor(((smm - f.von) / (f.bis - f.von)) * n));
        out[i] = Math.max(out[i]!, wert(smm));
      }
    }
  }
  return out;
}

/**
 * Verstärkung der Darstellung: Schwache Maxima höherer Ordnung (I/I₀ von 0,03 oder weniger) wären sonst fast schwarz. Das hellste Maximum im Fenster
 * wird auf volle Helligkeit gehoben (höchstens 40fach), das Muster selbst bleibt unverändert. Ohne Licht im Fenster: 1.
 */
export function lupenVerstaerkung(profil: readonly number[]): number {
  let m = 0;
  for (const I of profil) if (I > m) m = I;
  return m <= 0 ? 1 : Math.min(40, Math.max(1, 1 / m));
}
