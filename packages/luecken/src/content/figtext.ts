// Textfassung der Bild-Erweiterungen (P0 Phase 2) für scripts/dump-tasks.ts und die MCP-Aufgabentexte (server/mcp/tasktext.ts):
// Winkelbögen/rechte Winkel im Koordinatensystem, Hilfslinien/Punkte am Einheitskreis, Bildspalte der Tabelle, Bildreihe, Bildkarten.
import type { Content } from "@app/src/content/types";
import { objectText } from "./objects";

type Coord = Extract<Content, { t: "coord" }>;
type Unit = Extract<Content, { t: "unitcircle" }>;
type Table = Extract<Content, { t: "table" }>;

const de = (v: number) => String(Math.round(v * 1000) / 1000).replace(".", ",").replace("-", "−");
const pt = (p: readonly number[]) => `(${p.map(de).join("|")})`;

/** „ Winkelbögen: α bei (2|1); rechte Winkel bei (3|2)“ */
export function coordExtrasText(c: Coord): string {
  return (c.angles?.length ? " Winkelbögen: " + c.angles.map((a) => `${a.label ?? "Bogen"} bei ${pt(a.at)}${a.reflex ? " (überstumpf)" : ""}`).join("; ") : "") +
    (c.rights?.length ? " rechte Winkel bei " + c.rights.map((r) => pt(r.at)).join(", ") : "");
}

/** „ Hilfslinie y = 0,5; Punkte bei 30°, 150°; Quadranten I–IV“ */
export function unitExtrasText(c: Unit): string {
  return (c.lines?.length ? " Hilfslinien: " + c.lines.map((l) => (typeof l.y === "number" ? `waagerecht bei y = ${de(l.y)}` : `senkrecht bei x = ${de(l.x ?? 0)}`) + (l.label ? ` („${l.label}“)` : "")).join("; ") : "") +
    (c.points?.length ? " Punkte: " + c.points.map((p) => `${p.label ? p.label + " " : ""}bei ${de(p.angle)}°`).join(", ") : "") +
    (c.quadrants ? " Quadranten I–IV beschriftet" : "") +
    (c.range ? ` Bogen von ${de(c.range[0])}° bis ${de(c.range[1])}° hervorgehoben` : "");
}

/** Bildspalte einer Tabelle: je Zeile die Kurzbeschreibung des Bildes */
export function tableFigsText(c: Table, content: (node: Content) => string): string {
  if (!c.figs?.some(Boolean)) return "";
  return "\n  Bildspalte" + (c.figHead ? ` „${c.figHead}“` : "") + ":\n" + c.figs.map((fig, r) => `    Zeile ${r + 1}: ${fig ? content(fig).replace(/\n/g, " ") : "–"}`).join("\n");
}

/** Bildreihe */
export function figRowText(c: Extract<Content, { t: "figrow" }>, content: (node: Content) => string): string {
  return "Bildreihe:\n" + c.items.map((item, i) => `  ${item.label?.replace(/\n/g, ", ") ?? String.fromCharCode(65 + i)}: ${content(item.content).replace(/\n/g, " ")}`).join("\n");
}

/** Bildkarten (choice.cards, sort.cards, match.rightCards) als Kurzbeschreibung je Name */
export function cardsText(names: readonly string[], cards: readonly Content[] | undefined, content: (node: Content) => string): string {
  if (!cards?.length) return "";
  return "\n" + cards.map((card, i) => `    Karte „${names[i] ?? i + 1}“: ${content(card).replace(/\n/g, " ")}`).join("\n");
}

export { objectText };
