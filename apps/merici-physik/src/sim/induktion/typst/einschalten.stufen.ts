// Stufen für einschalten.typ: Gesamtwiderstand 10 Ω bis 40 Ω in Schritten von 5 Ω, ohne und mit Eisenkern (14 Stufen).
// Spule mit 2000 Windungen an 6 V wie im Versuch „Selbstinduktion“; τ = L / R aus physik.ts.
import type { Stufe } from "../../../../../../packages/kern/scripts/typst-bilder";
import { normalisiere, stromEndwert, tauSpule } from "../physik";

export const EINSCHALTEN_R_MIN = 10;
export const EINSCHALTEN_R_MAX = 40;
export const EINSCHALTEN_R_SCHRITT = 5;
export const einschaltenSchluessel = (R: number, kern: boolean): string => `${kern ? "mit" : "ohne"}${R}`;
export const einschaltenZustand = (R: number, kern: boolean) => normalisiere({ versuch: 4, n: 2000, kern, Rv: R, U0: 6, an: true });

const de1 = (v: number, st: number): string => v.toFixed(st).replace(".", ",");
/** Zahl für die Beschriftung: ab 10 ganze Zahl, darunter zwei gültige Ziffern */
export const zeitText = (ms: number): string => (ms >= 10 ? de1(ms, 0) : de1(ms, ms >= 1 ? 1 : 2));

export const stufen: Stufe[] = [false, true].flatMap((kern) =>
  Array.from({ length: (EINSCHALTEN_R_MAX - EINSCHALTEN_R_MIN) / EINSCHALTEN_R_SCHRITT + 1 }, (_, i) => {
    const R = EINSCHALTEN_R_MIN + i * EINSCHALTEN_R_SCHRITT;
    const z = einschaltenZustand(R, kern);
    const tauMs = tauSpule(z) * 1000;
    const iMA = stromEndwert(z) * 1000;
    return { schluessel: einschaltenSchluessel(R, kern), inputs: { tend: kern ? "80" : "10", tstep: kern ? "20" : "2", tau: tauMs.toFixed(4), iend: iMA.toFixed(3), tautext: zeitText(tauMs), iendtext: de1(iMA, 0) } };
  }));
