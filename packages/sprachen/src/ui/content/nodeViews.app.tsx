// Darstellungen der Sprachen im gemeinsamen Aufgabenformat (angemeldet bei registerFachAnsicht, siehe packages/luecken)
import type { ComponentType } from "react";
import { registerFachAnsicht } from "@schule/luecken/src/ui/content/fachAnsicht";
import { WortfeldView } from "./wortfeld";

export const NODE_VIEWS = new Map<string, ComponentType<{ node: never }>>([
  ["wortfeld", WortfeldView],
]);

// formeln: false: Sprachtexte sind nie Rechnungen („3/4“, „l'école“ bleibt Text)
registerFachAnsicht({ knoten: NODE_VIEWS, formeln: false });
