
import { type EqChain } from "@app/src/content";
import { chainVar } from "@app/src/content/eqchain";
import { lueckenNodes } from "../registry";

/** Umformungs-/Termwert-Kette: was das Fach dazu meldet (ohne Anmeldung: eine Variable, keine Termwert-Kette) */
export const chainLetters = (node: EqChain): string[] => lueckenNodes().chain?.letters(node) ?? [chainVar(node)];

export const chainIsEval = (node: EqChain | null | undefined): boolean => !!node && !!lueckenNodes().chain?.isEval(node);

export const chainKeys = (node: EqChain): { powers: boolean; roots: boolean; fraction: boolean; square: boolean } => {
  const keys = lueckenNodes().chain?.keys(node);
  return { powers: keys?.powers ?? false, roots: keys?.roots ?? false, fraction: keys?.fraction ?? true, square: keys?.square ?? true };
};
