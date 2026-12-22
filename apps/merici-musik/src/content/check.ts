// Prüfung der Lücken: gemeinsam in packages/luecken. Hier nur die Bausteine der Musik (Note setzen, Tasten tippen, Halbtonschritte,
// Vorzeichen); die Regeln stehen in musik/pruefen.ts.
import { registerFachPruefung } from "@schule/luecken/src/content/fach";
import { richtigeAntwort } from "./musik/antworten";
import { fehlerDetail, istOffen } from "./musik/luecken";
import { pruefeAufgabe } from "./musik/pruefen";
export * from "@schule/luecken/src/content/check";

registerFachPruefung({
  luecken: (node) => (node.t === "musikfeld" ? [node.feld] : []),
  // Vorzeichen: „kein Zeichen“ ist eine Antwort (C-Dur), darum stehen dort von Anfang an Nullen
  leer: (gap) => ({ kind: "musik", e: gap.aufgabe.format === "V" ? { zeichen: gap.aufgabe.toene.map(() => 0) } : {} }),
  loesung: (gap) => ({ kind: "musik", e: richtigeAntwort(gap.aufgabe) }),
  pruefe(gap, input) {
    if (input.kind !== "musik") return { status: "error" };
    const p = pruefeAufgabe(gap.aufgabe, input.e);
    if (p.richtig) return { status: "ok" };
    if (istOffen(p)) return { status: "empty", message: p.hinweis };
    return { status: "error", message: p.hinweis, ...fehlerDetail(gap.aufgabe, p, gap.schritt) };
  },
});
