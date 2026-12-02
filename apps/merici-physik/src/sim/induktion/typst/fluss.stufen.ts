// Stufen für fluss.typ: Winkel α zwischen Feld und Flächennormale von 0° bis 180° in Schritten von 10° (19 Stufen).
// Φ = B · A · cos(α) mit B = 0,5 T und A = 24 cm² (Generatorspule), größter Fluss 1,2 mWb.
import type { Stufe } from "../../../../../../packages/kern/scripts/typst-bilder";
import { K } from "../physik";

const B = 0.5;
export const FLUSS_MAX_MWB = B * K.aG * 1000;
export const flussMWb = (alphaGrad: number): number => FLUSS_MAX_MWB * Math.cos((alphaGrad * Math.PI) / 180);

export const stufen: Stufe[] = Array.from({ length: 19 }, (_, i) => {
  const a = i * 10;
  const phi = Math.abs(flussMWb(a)) < 1e-9 ? 0 : flussMWb(a);
  return { schluessel: String(a), inputs: { a, phitext: phi.toFixed(2).replace(".", ",").replace("-", "−") } };
});
