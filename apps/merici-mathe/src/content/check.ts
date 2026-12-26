// Prüfung der Lücken: gemeinsam in packages/luecken. Eigener Fach-Baustein der Mathe: das Knobelbrett (packages/luecken/src/content/knobel).
import { registerFachPruefung } from "@schule/luecken/src/content/fach";
import { knobelPruefung } from "@schule/luecken/src/content/knobel/fach";
export * from "@schule/luecken/src/content/check";

registerFachPruefung(knobelPruefung);
