// Anmeldung des Knobelbretts in einem Fach. Nur wer diese Datei lädt, kennt den Baustein (Typen und Prüfung); alle anderen Fächer bleiben gleich.
import type { FachPruefung } from "../fach";
import type { FachLuecke, GapInput, GapVerdict, Step } from "../types";
import type { AnyGap } from "../check";
import { leererStand } from "./brett";
import { pruefeVersuch } from "./regeln";
import "./regeln-bruch";
import "./regeln-felder";
import "./regeln-karten";
import "./regeln-zahlen";
import "./weitere";
import type { KnobelContent, KnobelEingabe, KnobelRaetsel } from "./typen";

declare module "../types" {
  interface FachInhalte { knobel: KnobelContent }
  interface FachLuecken { knobel: KnobelRaetsel }
  interface FachEingaben { knobel: KnobelEingabe }
}

export const istKnobelGap = (gap: AnyGap | undefined): gap is KnobelRaetsel => !!gap && "gap" in gap && (gap.gap as string) === "knobel";

/** Rätsel einer Aufgabe (genau ein Schritt mit einem Knobelbrett); null = gewöhnliche Aufgabe */
export function raetselVon(task: { steps: readonly Pick<Step, "content">[] } | null | undefined): KnobelRaetsel | null {
  if (task?.steps?.length !== 1) return null;
  const node = task.steps[0].content?.find((item) => item.t === "knobel");
  return node?.t === "knobel" ? node.raetsel : null;
}

/** Prüfung für registerFachPruefung (content/fach.ts) */
export const knobelPruefung: FachPruefung = {
  luecken: (node) => (node.t === "knobel" ? [node.raetsel as FachLuecke] : []),
  leer: (gap) => ({ kind: "knobel", stand: leererStand(gap.brett) }),
  loesung: (gap) => ({ kind: "knobel", stand: gap.loesung }),
  pruefe: (gap: FachLuecke, input: GapInput): GapVerdict => {
    if (input.kind !== "knobel") return { status: "error" };
    const befund = pruefeVersuch(gap, input.stand);
    if (befund.status === "ok") return { status: "ok" };
    // „Es geht noch mehr“: weder richtig noch falsch
    if (befund.status === "mehr") return { status: "remark", message: befund.meldung ?? "Es geht noch mehr." };
    return befund.status === "offen" ? { status: "empty", ...(befund.meldung ? { message: befund.meldung } : {}) } : { status: "error", ...(befund.meldung ? { message: befund.meldung } : {}) };
  },
};
