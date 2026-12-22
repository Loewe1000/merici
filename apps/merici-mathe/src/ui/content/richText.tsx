// Textausgabe: gemeinsam in packages/luecken. Mathe setzt die Rechnung hinter einer Beschriftung in eine eigene Zeile.
import { registerFachAnsicht } from "@schule/luecken/src/ui/content/fachAnsicht";
export * from "@schule/luecken/src/ui/content/richText";

registerFachAnsicht({ beschriftungUmbrechen: true });
