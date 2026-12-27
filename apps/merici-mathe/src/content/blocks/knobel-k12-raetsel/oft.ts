import { retry } from "../util-knobel5";

// Helfer für mehrere Rätsel dieses Ordners.
/** würfeln, bis es passt, auch wenn das erst nach einigen tausend Versuchen klappt (retry allein gibt früher auf) */
export const oft = <T>(fn: () => T | null): T => retry(() => { for (let i = 0; i < 200; i++) { const x = fn(); if (x) return x; } return null; });
/** ganze Zahlen als gesetzte Aufzählung für den Lösungsweg */
export const reihe = (zahlen: readonly number[]): string => zahlen.map((x) => `$${x}$`).join("; ");
