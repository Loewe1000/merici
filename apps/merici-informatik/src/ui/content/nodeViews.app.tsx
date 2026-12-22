// Darstellungen der Informatik im gemeinsamen Aufgabenformat (angemeldet bei registerFachAnsicht, siehe packages/luecken)
import type { ComponentType } from "react";
import { registerFachAnsicht } from "@schule/luecken/src/ui/content/fachAnsicht";
import { KodierbildView, KodierbuehneView, KodierfeldView, KodierhilfeView, KodierwegView } from "./kodierfeld";

export const NODE_VIEWS = new Map<string, ComponentType<{ node: never }>>([
  ["kodierbild", KodierbildView],
  ["kodierbuehne", KodierbuehneView],
  ["kodierhilfe", KodierhilfeView],
  ["kodierfeld", KodierfeldView],
  ["kodierweg", KodierwegView],
]);

// formeln: false: Texte der Informatik sind nie Mathe-Formeln („x = x * 2“, „1/0“ am Pfeil eines Automaten bleiben Text)
registerFachAnsicht({ knoten: NODE_VIEWS, formeln: false });
