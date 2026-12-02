// Stufen der Dielektrikum-Abbildung: Luft, Kunststoff, Glas bei getrennter Quelle (Ladung Q fest, im Bild 12 Ladungen je Platte).
// Im Dielektrikum bleibt nur der Bruchteil 1/ε_r der Feldlinien; im Bild ist die Zahl gerundet (12/2,3 ≈ 5, 12/6 = 2).
export const N_FREI = 12;
export const STOFFE = [
  { schluessel: "luft", name: "Luft", eps: 1 },
  { schluessel: "kunststoff", name: "Kunststoff", eps: 2.3 },
  { schluessel: "glas", name: "Glas", eps: 6 },
] as const;
export type StoffSchluessel = (typeof STOFFE)[number]["schluessel"];

/** Zahl der Feldlinien im Dielektrikum (gerundet) */
export const linienImStoff = (eps: number): number => Math.round(N_FREI / eps);

export const stufen = STOFFE.map((s) => ({
  schluessel: s.schluessel,
  inputs: { name: s.name, eps: s.eps === 1 ? "1" : s.eps.toFixed(1).replace(".", ","), nnet: String(linienImStoff(s.eps)), nfrei: String(N_FREI), neigung: s.eps < 3 ? "34" : "9" },
}));
