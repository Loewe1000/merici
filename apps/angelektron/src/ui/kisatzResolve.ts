// Auflösung der Satz-Lücken (A „Sag es in einem Satz“, B „Wo ist die Energie geblieben?“) vor dem Prüfen (Haken `resolve` des Lücken-Players):
// erst der Vorfilter auf dem Gerät (persönliche Angaben, Anweisungen, Form – Hinweis ohne Versuch), dann die Anfrage an den Server.
// Das Kind bekommt immer gleich eine Rückmeldung: ein Urteil (richtig/falsch) oder, wenn die KI nichts Brauchbares liefert, einen Hinweis
// ohne Versuch und den Rückfall mit Satzbausteinen. Die Prüfung selbst (check.ts) bleibt synchron und liest nur das Urteil.
import type { LueckenResolve, ResolveOutcome } from "@schule/luecken/src/registry";
import type { AnyGap, GapInput, KisatzGap } from "../content";
import { TEXT_UNKLAR } from "../content/physik/kisatz";
import { satzVorfilter } from "../content/physik/satz-vorfilter";
import { kiSatz } from "../ki-api";

type KisatzInput = Extract<GapInput, { kind: "kisatz" }>;

const istSatz = (gap: AnyGap): gap is KisatzGap => "gap" in gap && gap.gap === "kisatz";
export const TEXT_LIEST = "Ich lese deinen Satz …";

export const resolveKisatz: LueckenResolve = (_step, gaps, inputs) => {
  const inputsNeu = [...inputs];
  let hint: string | undefined;
  let geaendert = false;
  const fragen: { index: number; node: KisatzGap; input: KisatzInput; text: string }[] = [];
  gaps.forEach((gap, index) => {
    if (!istSatz(gap)) return;
    const input = inputs[index];
    if (input?.kind !== "kisatz" || input.ruling || (input.wahl && input.wahl.every((w) => w !== null) && input.wahl.length > 0)) return;
    if (!input.text.trim()) return;
    const filter = satzVorfilter(input.text);
    if (!filter.ok) {
      hint ??= filter.hinweis;
      inputsNeu[index] = { ...input, ruling: undefined };
      geaendert = true;
      return;
    }
    fragen.push({ index, node: gap, input, text: filter.text });
  });
  if (hint !== undefined) return { inputs: inputsNeu, hint };
  if (!fragen.length) return geaendert ? { inputs: inputsNeu } : null;
  return {
    busy: TEXT_LIEST,
    async run(): Promise<ResolveOutcome> {
      const neu = [...inputsNeu];
      let nurHinweis: string | undefined;
      await Promise.all(fragen.map(async ({ index, node, input, text }) => {
        const antwort = await kiSatz({ aufgabe: node.aufgabe, text });
        if (antwort?.ruling && antwort.ruling.v !== "unklar") neu[index] = { ...input, text: input.text, ruling: antwort.ruling, unklar: false };
        else if (antwort && !antwort.ruling && antwort.hinweis) nurHinweis ??= antwort.hinweis;
        else {
          // keine brauchbare Antwort der KI (aus, Ausfall, unbrauchbar): kein Versuch, gleich der Rückfall mit Satzbausteinen
          nurHinweis ??= TEXT_UNKLAR;
          neu[index] = { ...input, unklar: true };
        }
      }));
      return nurHinweis !== undefined ? { inputs: neu, hint: nurHinweis } : { inputs: neu };
    },
  };
};
