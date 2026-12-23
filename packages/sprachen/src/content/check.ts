// Prüfung der Lücken: gemeinsam in packages/luecken (Auswahl, Zuordnen, Reihenfolge). Hier nur der Baustein der Sprachen
// (Wortfeld); die Regeln stehen in sprache/pruefen.ts.
import { registerFachPruefung } from "@schule/luecken/src/content/fach";
import { fehlerDetail, istOffen } from "./sprache/luecken";
import { ersterFehler, pruefeW } from "./sprache/pruefen";
export * from "@schule/luecken/src/content/check";

registerFachPruefung({
  luecken: (node) => (node.t === "wortfeld" ? [node.feld] : []),
  leer: () => ({ kind: "wort", text: "" }),
  loesung: (gap) => ({ kind: "wort", text: gap.aufgabe.loesungen[0] ?? "" }),
  pruefe(gap, input) {
    if (input.kind !== "wort") return { status: "error" };
    const p = pruefeW(gap.aufgabe, input.text);
    if (p.richtig) return { status: "ok" };
    if (istOffen(p)) return { status: "empty", message: p.hinweis };
    return { status: "error", message: p.hinweis, ...fehlerDetail(gap.aufgabe, p, gap.schritt) };
  },
  // Reihenfolge mit weiteren richtigen Lösungen (`auchRichtig`, siehe sprache/luecken.ts): der gemeinsame Baustein `sort` kennt nur
  // eine Antwort, deshalb wird sein Urteil hier berichtigt
  danach(gaps, inputs, verdicts) {
    gaps.forEach((gap, i) => {
      if (!("t" in gap) || gap.t !== "sort" || verdicts[i].status !== "error") return;
      const { auchRichtig } = gap as { auchRichtig?: number[][] };
      const input = inputs[i];
      if (!auchRichtig?.length || input?.kind !== "sort") return;
      const stelle = ersterFehler(gap.items, [gap.answer, ...auchRichtig], input.order);
      if (stelle < 0) { verdicts[i] = { status: "ok" }; return; }
      // typische falsche Reihenfolge: ihre Meldung bleibt; sonst der Hinweis zum ersten Platz, der zu keiner Lösung passt
      if (gap.mistakes?.some((m) => ersterFehler(gap.items, [m.order], input.order) < 0)) return;
      const platz = gap.placeHints?.[stelle];
      if (platz) verdicts[i] = { status: "error", ...(typeof platz === "string" ? { message: platz } : platz) };
    });
  },
});
