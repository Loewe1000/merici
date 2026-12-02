// Stufen der Abstand-Abbildung: Plattenabstand (mm) mal Modus. Quelle angeschlossen (200 V): Q ist proportional zu 1/d, im Bild 80/d Ladungen je Platte
// (alle d sind so gewählt, dass die Zahl ganz ist). Quelle getrennt: Die Platten tragen die Ladung von 5,0 mm bei 200 V, im Bild immer 16 Ladungen.
export const ABSTAENDE_MM = [2.5, 4, 5, 8, 10, 16, 20] as const;
export const U_QUELLE = 200;
export const D_BASIS_MM = 5;
export const N_BASIS = 16;

/** Zahl der Ladungen je Platte im Bild */
export const ladungenImBild = (modus: "an" | "ab", dMm: number): number => (modus === "an" ? Math.round((N_BASIS * D_BASIS_MM) / dMm) : N_BASIS);
/** Schlüssel einer Stufe: Modus und Abstand in Zehntel Millimeter */
export const abstandSchluessel = (modus: "an" | "ab", dMm: number): string => `${modus}-${Math.round(dMm * 10)}`;

export const stufen = (["an", "ab"] as const).flatMap((modus) =>
  ABSTAENDE_MM.map((d) => ({ schluessel: abstandSchluessel(modus, d), inputs: { modus, d: String(d), n: String(ladungenImBild(modus, d)) } })),
);
