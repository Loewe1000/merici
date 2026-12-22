// Darstellungen der Musik im gemeinsamen Aufgabenformat (angemeldet bei registerFachAnsicht, siehe packages/luecken)
import type { ComponentType } from "react";
import { registerFachAnsicht } from "@schule/luecken/src/ui/content/fachAnsicht";
import { MusikbildView, MusikfeldView } from "./musikfeld";

export const NODE_VIEWS = new Map<string, ComponentType<{ node: never }>>([
  ["musikbild", MusikbildView],
  ["musikfeld", MusikfeldView],
]);

// formeln: false: Musiktexte sind nie Rechnungen („4/4-Takt“, „c′ = 1“ bleibt Text)
registerFachAnsicht({ knoten: NODE_VIEWS, formeln: false });
