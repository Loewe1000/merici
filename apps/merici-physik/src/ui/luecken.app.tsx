// Physik-Besonderheiten des Lücken-Players (packages/luecken, registry.ts): Tastenfelder, Hilfsmittel-Marke, Energiekonten, Kästchen und Energiekette (Eingabearten, Leer-Hinweise, „Deine …“, nicht verkleinerte Zeichnungen);
// die Darstellungen der Physik-Knoten (flow, konten, kaestchen, bewegung, kettenbau) stehen in content/nodeViews.app.tsx.
import { registerKit } from "@schule/kern/src/ui/kit/slots";
import { registerLuecken } from "@schule/luecken/src/registry";
import type { Content, Task } from "../content";
import { kettenProbleme } from "../content/physik/kettencheck";
import { ContentView } from "./content/ContentView";
import { FormulaBlock } from "@schule/luecken/src/ui/content/formulaText";
import { TermText } from "@schule/luecken/src/ui/content/gaps";
import { TermMath } from "@schule/luecken/src/ui/content/mathLive";
import { RichText } from "./content/richText";
import { FloatingPad } from "@schule/luecken/src/ui/FloatingPad";
import { NumberCardPad, NumberPad } from "@schule/luecken/src/ui/NumberPad";
import { PadLayoutButton } from "./PadSettings";
import { IntervalPad, TermPad } from "@schule/luecken/src/ui/TermPad";
import { ToolBadge } from "@schule/luecken/src/ui/ToolBadge";
import { resolveFreitext } from "./freitextResolve";
import { resolveKisatz } from "./kisatzResolve";
import { physik5 } from "../content/catalog-physik5";
import { parseNumber } from "@schule/luecken/src/content/si";
import { lesen as einheitenArt } from "@schule/luecken/src/ui/content/einheiten/wahl";

// Physik 5/6: Sortieren und Zuordnen markieren nach dem Prüfen nicht, welche Karte richtig oder falsch liegt (sonst ist bei zwei Körben die Lösung sichtbar); die Frage zur ersten falschen Karte kommt weiter aus der Rückmeldung. Die Marke steht im Kopf der Aufgabe, formats.css blendet damit die Häkchen und ✗ aus.
const PHYSIK5_BLOCKS = new Set(physik5.chapters.flatMap((c) => c.sections.flatMap((s) => s.blocks.map((b) => b.id))));
const ToolHeaderBadge = ({ task }: { task: Task }) => (
  <>
    {PHYSIK5_BLOCKS.has(task.blockId) && <span className="p5-ohne-markierung" hidden aria-hidden="true" />}
    <ToolBadge blockId={task.blockId} level={task.level} full className="tool-icon" />
  </>
);

// Darstellung für die Bausteine des Kerns (Fehlerkarte, Hinweis am Feld)
registerKit({
  Text: RichText,
  FormulaBlock,
  Content: ({ content }) => <ContentView content={content as readonly Content[]} />,
  Term: ({ text, exp, stack }) => <TermMath text={text} fallback={<TermText text={text} exp={exp} stack={stack} />} />,
});

const DEV = typeof import.meta.env !== "undefined" && import.meta.env.DEV;

registerLuecken({
  pads: { NumberPad, NumberCardPad, TermPad, IntervalPad, FloatingPad, PadLayoutButton },
  headerBadges: [ToolHeaderBadge],
  // Energiekonten (Säulen einer Reihe bleiben gleich groß, feste wie gezeichnete) sowie Schaltpläne und Strahlengänge (Beschriftung muss lesbar bleiben) werden vom Platz-Anpasser nicht verkleinert
  fitSkip: [".konten", ".sp-svg", ".st-svg", ".sch-szene", ".mo-szene", ".ek-szene", ".sk-szene", ".ld-szene", ".tn-schild", ".ob-szene", ".em-szene", ".sb-bild", ".sb-svg"],
  // Freitext „Nenne ein Gerät“: Urteil (Liste, Server, Auswahl) holen, bevor synchron geprüft wird
  resolve: (step, gaps, inputs, force) => resolveKisatz(step, gaps, inputs, force) ?? resolveFreitext(step, gaps, inputs, force),
  nodes: {
    hitPrefix: (gap, input) => ("gap" in gap ? (gap.gap === "konten" ? "Deine Säulen" : gap.gap === "kaestchen" ? "Deine Färbung" : gap.gap === "kettenbau" ? "Deine Kette" : gap.gap === "freitext" && input?.kind === "freitext" && input.text.trim() ? `Deine Antwort „${input.text.trim()}“` : gap.gap === "kisatz" ? "Dein Satz" : gap.gap === "groesse" && input?.kind === "groesse" ? `Deine Angabe „${`${input.value} ${input.unit}`.trim()}“` : gap.gap === "umstellen" && input?.kind === "umstellen" && input.text.trim() ? `Deine Formel „${input.text.trim()}“` : gap.gap === "kraftpfeile" ? (gap.modus === "waehlen" ? "Dein Paar" : "Deine Pfeile") : gap.gap === "zeiger" ? "Deine Zeiger" : gap.gap === "feldlinien" ? (gap.modus === "bild" ? "Deine Wahl" : gap.modus === "kompass" ? "Deine Nadeln" : "Deine Richtungen") : gap.gap === "dreifinger" ? "Deine Richtungen" : gap.gap === "magnete" ? (gap.modus === "drehen" ? "Deine Magnete" : gap.modus === "pole" ? "Deine Pole" : "Deine Wahl") : gap.gap === "schatten" ? (gap.modus === "lampe" ? "Deine Lampe" : "Dein Schatten") : gap.gap === "mond" ? "Dein Mond" : gap.gap === "elektronenkreis" ? "Deine Pfeile" : gap.gap === "ladung" ? (gap.modus === "reiben" ? "Dein Reiben" : gap.modus === "wirkung" ? "Deine Wahl" : "Deine Ladungen") : gap.gap === "sankey" ? (gap.modus === "zahl" ? "Deine Zahl" : "Dein Band") : gap.gap === "optikbank" ? "Deine Einstellung" : gap.gap === "elektromagnet" ? (gap.modus === "ablesen" ? "Deine Zahl" : "Deine Einstellung") : gap.gap === "schaltplan" ? (gap.modus === "bauen" ? "Deine Schaltung" : gap.modus === "lesen" ? "Deine Lampen" : "Deine Schalter") : gap.gap === "strahlengang" ? (gap.punkte?.length && !gap.ziele.length ? (gap.punkte.length > 1 ? "Deine Punkte" : "Dein Punkt") : "Deine Strahlen") : undefined) : undefined),
    inputEmpty: (input) => (input.kind === "konten" ? input.values.every((v) => v === null) : input.kind === "kaestchen" ? input.cells.every((c) => c === 0) : input.kind === "kettenbau" ? input.slots.every((id) => !id) && input.arrows.slice(1, -1).every((form) => !form) : input.kind === "freitext" ? !input.text.trim() : input.kind === "kisatz" ? !input.text.trim() && !(input.wahl ?? []).some((w) => w !== null) : input.kind === "groesse" ? !input.value.trim() && !input.unit.trim() : input.kind === "umstellen" ? !input.text.trim() : input.kind === "kraftpfeile" ? input.pfeile.every((p) => !p) && input.wahl.length === 0 : input.kind === "zeiger" ? input.pfeile.every((p) => !p) : input.kind === "feldlinien" ? input.index === null && input.richtung.every((r) => r === 0) && input.winkel.every((w) => w === null) : input.kind === "dreifinger" ? input.wahl.every((w) => w === null) : input.kind === "magnete" ? !input.dreh.some(Boolean) && input.pole.every((p) => p === 0) && input.wirkung.every((w) => w === 0) : input.kind === "schatten" ? input.marken.length === 0 && input.lampe === null : input.kind === "ladung" ? input.striche === 0 && input.richtung === 0 && input.wirkung.every((w) => w === 0) && input.zeichen.every((z) => z === 0) : input.kind === "mond" ? input.pos === null : input.kind === "elektronenkreis" ? input.pfeile.every((p) => p === 0) : input.kind === "sankey" ? input.wahl.length === 0 && !input.zahl.trim() : input.kind === "optikbank" ? input.g === null && input.s === null && input.loch === null : input.kind === "elektromagnet" ? input.windungen === null && input.batterien === null && input.kern === null && input.an === null && input.antwort === null : input.kind === "schaltplan" ? input.teile.every((t) => !t) && input.drahte.length === 0 && input.wahl.length === 0 && input.umgelegt.length === 0 : input.kind === "strahlengang" ? input.wege.every((w) => w.length === 0) && input.punkte.every((p) => !p) : undefined),
    incomplete: (gap, input) => {
      // TEST (nur Entwicklungsmodus, nur mit gewählter Variante): eine vergessene Einheit kostet keinen Versuch
      if (DEV && input?.kind === "groesse" && "gap" in gap && gap.gap === "groesse" && gap.unit && gap.units?.length && gap.unitMode !== "exact" && einheitenArt() !== "heute" && /\d/.test(input.value) && !input.unit.trim() && parseNumber(input.value) !== null) return "Die Einheit fehlt noch.";
      if (!input || input.kind !== "kettenbau" || !("gap" in gap) || gap.gap !== "kettenbau") return null;
      const problems = kettenProbleme(gap, input.slots, input.arrows);
      if (!problems.length || !problems.every((problem) => ["Plätze leer", "Pfeil leer", "Speicherart leer"].includes(problem.tag))) return null;
      return problems.some((problem) => problem.tag === "Plätze leer") ? "Die Kette ist noch nicht fertig: Es fehlt noch eine Karte." : "Beschrifte noch alle Pfeile.";
    },
    pointish: (input) => input?.kind === "konten" || input?.kind === "kaestchen" || input?.kind === "kettenbau",
    emptyHint: (inputs) => (inputs.every((input) => input?.kind === "konten") ? "Zeichne erst die Säulen." : inputs.every((input) => input?.kind === "kaestchen") ? "Färbe erst die Kästchen." : inputs.every((input) => input?.kind === "kettenbau") ? "Lege erst Karten in die Kette." : inputs.every((input) => input?.kind === "freitext") ? "Schreib einen Namen in das Feld." : inputs.every((input) => input?.kind === "umstellen") ? "Schreib die umgestellte Formel in das Feld." : inputs.every((input) => input?.kind === "kisatz") ? "Schreib einen Satz oder stell ihn mit den Bausteinen zusammen." : inputs.every((input) => input?.kind === "kraftpfeile") ? (inputs.every((input) => input?.kind === "kraftpfeile" && input.pfeile.length === 0) ? "Tippe erst zwei Pfeile an." : "Zeichne erst die Pfeile.") : inputs.every((input) => input?.kind === "zeiger") ? "Zeichne erst die Zeiger." : inputs.every((input) => input?.kind === "feldlinien") ? (inputs.every((input) => input?.kind === "feldlinien" && input.winkel.length > 0) ? "Dreh erst die Nadeln." : inputs.every((input) => input?.kind === "feldlinien" && input.richtung.length > 0) ? "Tippe erst die Richtungsmarken an." : "Wähle erst ein Bild.") : inputs.every((input) => input?.kind === "dreifinger") ? "Wähle erst die Richtungen." : inputs.every((input) => input?.kind === "magnete") ? "Tippe erst die Magnete an." : inputs.every((input) => input?.kind === "schatten") ? (inputs.every((input) => input?.kind === "schatten" && input.lampe === null && input.marken.length === 0) ? "Tippe auf den Schirm oder zieh die Lampe." : null) : inputs.every((input) => input?.kind === "mond") ? "Zieh den Mond auf die Bahn oder tippe eine Stellung an." : inputs.every((input) => input?.kind === "elektronenkreis") ? "Tippe auf die markierten Stellen und setze die Pfeile." : inputs.every((input) => input?.kind === "ladung") ? "Reibe erst oder wähle für jeden Körper oder jedes Paar eine Antwort." : inputs.every((input) => input?.kind === "sankey") ? (inputs.every((input) => input?.kind === "sankey" && input.wahl.length === 0 && input.zahl === "") ? "Tippe erst ein Band an oder schreib die Zahl in das Feld." : null) : inputs.every((input) => input?.kind === "optikbank") ? "Verschiebe erst mit dem Regler oder durch Ziehen." : inputs.every((input) => input?.kind === "elektromagnet") ? "Stelle erst den Elektromagneten ein oder gib die Zahl der Büroklammern an." : inputs.every((input) => input?.kind === "schaltplan") ? (inputs.every((input) => input?.kind === "schaltplan" && input.teile.length === 0) ? "Tippe erst an, was in der Schaltung leuchten soll oder umgelegt wird." : "Setze erst Bauteile und verbinde sie.") : inputs.every((input) => input?.kind === "strahlengang") ? "Zeichne erst die Strahlen." : null),
  },
});
