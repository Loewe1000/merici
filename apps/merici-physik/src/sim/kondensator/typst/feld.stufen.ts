// Stufen der Probeladungs-Abbildung: Spannung von 2000 V bis 6000 V, Plattenabstand 6,0 cm, q = 5 nC, m = 0,20 g (wie in der Simulation).
// Die Zahl der Feldlinien im Bild ist proportional zu E = U/d, der Winkel folgt aus tan(α) = q·E/(m·g).
export const D_MM = 60;
export const Q_PROBE = 5e-9;
export const M_PROBE = 2e-4;
export const G = 9.81;
export const U_MIN = 2000;
export const U_MAX = 6000;
export const U_SCHRITT = 500;

export const feldstaerkeVonU = (u: number): number => u / (D_MM * 1e-3);
export const kraftAufProbe = (u: number): number => Q_PROBE * feldstaerkeVonU(u);
export const ausschlagGrad = (u: number): number => (Math.atan(kraftAufProbe(u) / (M_PROBE * G)) * 180) / Math.PI;
/** Zahl der Feldlinien im Bild (eine je 500 V) */
export const linienFuerU = (u: number): number => Math.round(u / 500);

export const stufen = Array.from({ length: (U_MAX - U_MIN) / U_SCHRITT + 1 }, (_, i) => {
  const u = U_MIN + i * U_SCHRITT;
  const a = ausschlagGrad(u);
  return { schluessel: String(u), inputs: { n: String(linienFuerU(u)), alpha: a.toFixed(2) } };
});
