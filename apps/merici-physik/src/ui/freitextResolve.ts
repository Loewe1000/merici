// Auflösung der Freitext-Lücken („Nenne ein Gerät“) vor dem Prüfen (Haken `resolve` des Lücken-Players, registerLuecken):
// erst auf dem Gerät (Vorfilter, feste Liste, Abweisliste – läuft auch ohne Netz), nur unbekannte Wörter gehen an den Server.
// Ergebnis ist das Urteil `ruling` in der Eingabe; die Prüfung selbst (check.ts) bleibt synchron.
import type { LueckenResolve, ResolveOutcome } from "@schule/luecken/src/registry";
import type { AnyGap, FreitextGap, GapInput } from "../content";
import { normalisiere } from "../content/physik/geraete-wissen";
import { TEXT_NICHT_PRUEFBAR, TEXT_UNPLAUSIBEL } from "../content/physik/freitext-vorfilter";
import { TEXT_FRAGE_NACH, TEXT_SCHAUE_NACH, lokaleBeurteilung } from "../content/physik/freitext";
import { kiUrteil } from "../ki-api";

type FreitextInput = Extract<GapInput, { kind: "freitext" }>;

const istFreitext = (gap: AnyGap): gap is FreitextGap => "gap" in gap && gap.gap === "freitext";


export const resolveFreitext: LueckenResolve = (_step, gaps, inputs) => {
  const inputsNeu = [...inputs];
  let hint: string | undefined;
  let geaendert = false;
  const frageNach: { index: number; node: FreitextGap; input: FreitextInput; unplausibelVorher: boolean }[] = [];
  gaps.forEach((gap, index) => {
    if (!istFreitext(gap)) return;
    const input = inputs[index];
    if (input?.kind !== "freitext" || !input.text.trim() || input.ruling) return;
    const beurteilung = lokaleBeurteilung(gap, input);
    if (beurteilung.art === "urteil") { inputsNeu[index] = { ...input, ruling: beurteilung.ruling }; geaendert = true; }
    else if (beurteilung.art === "hinweis") {
      hint ??= beurteilung.text;
      if (beurteilung.warned) inputsNeu[index] = { ...input, warned: beurteilung.warned };
      geaendert = true;
    } else frageNach.push({ index, node: gap, input, unplausibelVorher: beurteilung.unplausibelVorher });
  });
  if (hint !== undefined) return { inputs: inputsNeu, hint };
  if (!frageNach.length) return geaendert ? { inputs: inputsNeu } : null;
  return {
    busy: frageNach.some((item) => item.unplausibelVorher) ? TEXT_FRAGE_NACH : TEXT_SCHAUE_NACH,
    async run(): Promise<ResolveOutcome> {
      const neu = [...inputsNeu];
      let nurHinweis: string | undefined;
      await Promise.all(frageNach.map(async ({ index, node, input, unplausibelVorher }) => {
        const antwort = await kiUrteil({ frage: node.frage, text: input.text.trim(), ...(unplausibelVorher ? { unplausibelVorher: true } : {}) });
        // Server nicht erreichbar: sofort ein Hinweis, kein Versuch (das Kind wartet nie auf ein „offen“)
        if (!antwort) nurHinweis ??= TEXT_NICHT_PRUEFBAR;
        else if (antwort.ruling) neu[index] = { ...input, ruling: antwort.ruling };
        else {
          // Hinweis ohne Versuch; bei einem unplausiblen Wort geht es beim zweiten Mal dasselbe Wort weiter
          nurHinweis ??= antwort.hinweis ?? TEXT_UNPLAUSIBEL;
          if (antwort.unplausibel) neu[index] = { ...input, warned: normalisiere(input.text) };
        }
      }));
      return nurHinweis !== undefined ? { inputs: neu, hint: nurHinweis } : { inputs: neu };
    },
  };
};
