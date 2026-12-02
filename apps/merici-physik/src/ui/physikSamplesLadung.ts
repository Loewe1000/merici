// Beispiele für das Format „ladung“ (geladene Körper, Klasse 7) für die Entwickler-Vorschau (#/dev) und den Selbsttest „beispiele“.
// Noch keine Katalog-Blöcke; die Aufgaben stehen hier, bis der Abschnitt 4.1 sie nutzt.
import type { Content, Step } from "../content";
import type { SampleSpec } from "@schule/luecken/src/ui/devSamples";
import { koerper, ladungGap } from "../content/blocks/phy7-ladung";

const step = (instruction: string, content: Content[], hint: string, explanation: string): Step => ({ instruction, content, hint, explanation });

const REIBEN_VERSUCH: SampleSpec = {
  name: "Geladene Körper: Luftballon am Wolltuch reiben (Versuch mit Papierschnipseln)",
  steps: [
    step("Reibe den Luftballon mit dem Wolltuch. Halte ihn danach an die Papierschnipsel.", [
      ladungGap({ modus: "reiben", koerper: [koerper("ballon", 0), koerper("wolltuch", 0)], abgeber: 1 }),
    ], "Zieh das Tuch mehrmals hin und her und achte auf die Elektronen.", "Beim Reiben wandern Elektronen vom Wolltuch zum Luftballon. Der Luftballon ist danach geladen und zieht die ungeladenen Papierschnipsel an."),
  ],
};
const REIBEN_ZIEL: SampleSpec = {
  name: "Geladene Körper: Kunststoffstab reiben, bis 3 Elektronen zu viel da sind (Richtung vermuten)",
  steps: [
    step("Reibe den Kunststoffstab mit dem Wolltuch, bis der Stab 3 Elektronen zu viel hat. Vermute vorher, wohin die Elektronen wandern.", [
      ladungGap({ modus: "reiben", koerper: [koerper("kunststoffstab", 0), koerper("wolltuch", 0)], abgeber: 1, ziel: { koerper: 0, e: 3 }, richtungWaehlen: true }),
    ], "Mit jedem Reiben wandert ein Elektron.", "Mit jedem Reiben wandert ein Elektron vom Wolltuch zum Stab. Nach dreimal Reiben hat der Stab 3 Elektronen zu viel und das Wolltuch 3 zu wenig."),
  ],
};
const WIRKUNG: SampleSpec = {
  name: "Geladene Körper: Anziehen oder abstoßen (zwei Stäbe und ein ungeladener Schnipsel)",
  steps: [
    step("Drei Körper hängen nebeneinander. Wähle für jedes Paar, was passiert.", [
      ladungGap({ modus: "wirkung", koerper: [koerper("kunststoffstab", 3), koerper("glasstab", -3), koerper("papier", 0)], anzeige: "zeichen" }),
    ], "Vergleiche die Zeichen. Ein ungeladener Körper hat gleich viele Plus- und Minuszeichen.", "Der Kunststoffstab ist negativ, der Glasstab positiv: Ungleichnamige Ladungen ziehen sich an. Der Papierschnipsel ist ungeladen, wird aber vom geladenen Glasstab angezogen."),
  ],
};
const ZEICHEN_BILD: SampleSpec = {
  name: "Geladene Körper: Ladung aus dem Elektronenbild bestimmen",
  steps: [
    step("Die Körper wurden aneinander gerieben. Wähle für jeden Körper die Ladung.", [
      ladungGap({ modus: "zeichen", koerper: [koerper("folie", 4), koerper("wolltuch", -4), koerper("papier", 0)], anzeige: "zeichen" }),
    ], "Zähle die Minuszeichen und die Pluszeichen und vergleiche.", "Die Folie hat mehr Elektronen (Minus) als Pluszeichen: negativ. Beim Wolltuch fehlen Elektronen: positiv. Der Papierschnipsel hat gleich viele: neutral."),
  ],
};
const ZEICHEN_RAETSEL: SampleSpec = {
  name: "Geladene Körper: Ladung aus Beobachtungen erschließen (ungeladener Körper C)",
  steps: [
    step("A ist negativ, D ist positiv. Wähle die Ladung von C.", [
      ladungGap({
        modus: "zeichen", koerper: [koerper("kugel", 2, { name: "A", fest: true }), koerper("kugel", -2, { name: "D", fest: true }), koerper("kugel", 0, { name: "C" })], anzeige: "keine",
        beobachtungen: [{ a: 0, b: 2, wirkung: "anziehen" }, { a: 1, b: 2, wirkung: "anziehen" }],
      }),
    ], "Wäre C geladen, würde einer der beiden Körper C abstoßen.", "C wird von A und von D angezogen. Ein geladener Körper würde den gleichnamig geladenen abstoßen. Also ist C ungeladen."),
  ],
};
export const LADUNG_SAMPLE_SPECS: SampleSpec[] = [REIBEN_VERSUCH, REIBEN_ZIEL, WIRKUNG, ZEICHEN_BILD, ZEICHEN_RAETSEL];
