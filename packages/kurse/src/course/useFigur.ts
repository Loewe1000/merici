import { useSyncExternalStore } from "react";
import { getFigur, subscribeFigur, type Figur } from "./figur";

/** Die gewählte Figur; Komponenten rendern neu, wenn sie wechselt. */
export const useFigur = (): Figur => useSyncExternalStore(subscribeFigur, getFigur);
