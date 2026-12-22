// Prüfung der Lücken: gemeinsam in packages/luecken. Hier nur der Baustein der Informatik (Geräte, Tabellen, Rechenwege, Programme);
// die Regeln stehen in kodier/pruefen.ts und kodier/diagnose.ts.
import { registerFachPruefung } from "@schule/luecken/src/content/fach";
import { richtigeAntwort } from "./kodier/antworten";
import { fehlerDetail, istOffen, leereEingabeVon, pruefeFeld } from "./kodier/luecken";
export * from "@schule/luecken/src/content/check";

registerFachPruefung({
  luecken: (node) => (node.t === "kodierfeld" ? [node.feld] : []),
  leer: (gap) => ({ kind: "kodier", e: leereEingabeVon(gap.aufgabe) }),
  loesung: (gap) => ({ kind: "kodier", e: richtigeAntwort(gap.aufgabe) }),
  pruefe(gap, input) {
    if (input.kind !== "kodier") return { status: "error" };
    const p = pruefeFeld(gap.aufgabe, input.e);
    if (p.richtig) return { status: "ok" };
    if (istOffen(p)) return { status: "empty", message: p.hinweis };
    return { status: "error", message: p.hinweis, ...fehlerDetail(gap.aufgabe, p) };
  },
});
