// Aufgaben als lesbarer Text für MCP (Vorlage: scripts/dump-tasks.ts). Lücken erscheinen in der Frage als [1], [2], …
// und die Lösungen als Liste in derselben Reihenfolge; Auswahl als {A|B|C}. Darstellungen (Tabelle, Stellenwerttafel,
// Zahlenstrahl, Säulen, Koordinatensystem …) werden in einer Zeile beschrieben. Nur Generator-Inhalte, keine Kinderdaten.

import type { Content, GapInput, Inline, MathGroup, NumberGap, Task } from "../../src/content/types.ts";
import { collectGaps, formatNumber, parseNumber, type AnyGap } from "../../src/content/check.ts";
import { mathToText, textWithMath } from "@schule/luecken/src/content/math.ts";
import { constrText } from "@schule/luecken/src/content/constr.ts";
import { isSolsetExtra, solsetParts, treePick } from "@schule/luecken/src/content/formats.ts";
import { chainAnswerText, chainPlain, chainSolution } from "../../src/content/eqchain.ts";
import { CHAIN_INV, chainOpText } from "@schule/luecken/src/content/opchain.ts";
import { flowText } from "../../src/content/flow.ts";
import type { TreeBranch } from "../../src/content/types.ts";
import { RAUM_RICHTUNGEN } from "../../src/content/types.ts";
import { shareText } from "@schule/luecken/src/content/share.ts";
import { arrowDiagText, chanceText, distText } from "@schule/luecken/src/content/chancetext.ts";
import { dreifingerText, feldText, kraftText, schaltEingabeText, schaltText, strahlText, zeigerText } from "../../src/content/physik/zeichnentext.ts";
import { magnetText } from "../../src/content/physik/magnete.ts";
import { schattenText } from "../../src/content/physik/schatten.ts";
import { mondEingabeText, mondText } from "../../src/content/physik/mond.ts";
import { elektronenkreisEingabeText, elektronenkreisText } from "../../src/content/physik/elektronenkreis.ts";
import { ladungEingabeText, ladungText } from "../../src/content/physik/ladung.ts";
import { sankeyEingabeText, sankeyText } from "../../src/content/physik/sankey.ts";
import { typenschildText } from "../../src/content/physik/typenschild.ts";
import { optikbankEingabeText, optikbankText } from "../../src/content/physik/optikbank.ts";
import { elektromagnetEingabeText, elektromagnetText } from "../../src/content/physik/elektromagnet.ts";
import { netzText } from "../../src/content/physik/lampen.ts";
import { strombildText } from "../../src/content/physik/strombild.ts";
import { optikbildText } from "../../src/content/physik/optikbild.ts";
import { magnetszeneText } from "../../src/content/physik/magnetszene.ts";
import { bewegungText, freitextText, groesseText, simText, skalaText, umstellenText, kisatzText, kaestchenStripText, kontenText, kettenbauText } from "../../src/content/physik/physiktext.ts";
import { sketchText } from "@schule/luecken/src/content/sketch.ts";
import { solid3Text } from "@schule/luecken/src/content/solid3text.ts";
import { cardsText, coordExtrasText, figRowText, objectText, tableFigsText, unitExtrasText } from "@schule/luecken/src/content/figtext.ts";

export interface TaskText {
  /** Frage mit nummerierten Lücken [1], [2], … */
  frage: string;
  /** Lösungen der Lücken in derselben Reihenfolge („[1] 1 230“) */
  loesungen: string[];
  /** Lösungsweg (ausführlich, sonst kurz) je Schritt */
  loesungsweg?: string;
}

const de = (value: number) => String(value).replace(".", ",").replace("-", "−");

export function taskText(task: Task, withWay = true): TaskText {
  const loesungen: string[] = [];
  /** Lücke: in der Frage [n], die Lösung kommt in die Liste */
  const g = (answer: string) => {
    loesungen.push(`[${loesungen.length + 1}] ${answer}`);
    return `[${loesungen.length}]`;
  };
  const num = (gap: NumberGap) => (gap.blank ? g("(leer lassen)") : gap.free ? (gap.sample !== undefined ? `[Notiz: ${de(gap.sample)}]` : "[Notiz]") : g(`${gap.signed && gap.answer > 0 ? "+" : ""}${de(gap.answer)}${gap.tolerance ? " ±" + de(gap.tolerance) : ""}${gap.accept ? ` (jede Zahl mit ${gap.accept})` : ""}${gap.unit ? " " + gap.unit : ""}`));
  const pt = (p: readonly number[]) => `(${p.map((v) => de(Math.round(v * 100) / 100)).join("|")})`;
  const val = (v: number | NumberGap) => (typeof v === "number" ? de(v) : num(v));
  const place = (items: { label: string; answer: readonly number[]; tolerance?: number }[] | undefined) =>
    items?.length ? " Punkte setzen: " + items.map((p) => `${p.label}=${g(pt(p.answer) + (p.tolerance ? ` ±${p.tolerance}` : ""))}`).join(" ") : "";
  const parts = (labels: readonly string[], values: readonly number[] | undefined) => labels.map((l, i) => `${l}${values ? "=" + values[i] : ""}`).join(", ");

  function inline(part: Inline): string {
    if (typeof part === "string") return textWithMath(part);
    if ("bold" in part) return part.bold;
    if ("frac" in part) return `${part.frac.whole !== undefined ? val(part.frac.whole) + " " : ""}${val(part.frac.num)}/${val(part.frac.den)}`;
    if ("pow" in part) return `${val(part.pow.base)}^${val(part.pow.exp)}`;
    // Rechenbefehle („| − 7“) enthalten selbst einen Strich – dann Optionen mit „ / “ trennen
    if (part.gap === "select") return `{${part.options.join(part.options.some((o) => o.includes("|")) ? " / " : "|")}} ${g(part.options[part.answer] ?? "?")}`;
    if (part.gap === "equation") return g(`Gleichung ${part.answer}`);
    if (part.gap === "term") return g(`Term ${part.answer}`);
    if (part.gap === "interval") return g(`Intervall ${part.answer}`);
    return num(part);
  }
  const line = (items: readonly Inline[]) => items.map(inline).join("");

  /** Lücke in einer Formel: wie im Text ([n], Lösung in die Liste; Auswahl als {A|B}) */
  const slot = (part: Inline | undefined) => (part === undefined ? "[?]" : inline(part));

  function content(c: Content): string {
    switch (c.t) {
      case "text": return (c.bubble ? "Sprechblase im Klassenchat: " : "") + line(c.parts);
      // Formel (TeX-Teilmenge) als lesbarer Text: Brüche a/b, Ketten zeilenweise, Rechenbefehl „| − 7“
      case "math": {
        const labels: string[] = [];
        const text = mathToText(c.tex, (index) => (labels[index] = slot(c.slots?.[index])));
        const notes = mathGroupNotes(c.groups, labels);
        return notes.length ? `${text}\n(${notes.join("; ")})` : text;
      }
      case "table": return [c.head ? "| " + c.head.map(line).join(" | ") + " |" : null, ...c.rows.map((row) => "| " + row.map(line).join(" | ") + " |")].filter(Boolean).join("\n") + tableFigsText(c, content);
      case "placevalue": return `Stellenwerttafel [${c.columns.join(" ")}]\n` + c.rows.map((row) => "  " + row.map((cell) => (cell === null ? "·" : typeof cell === "string" ? cell : num(cell))).join(" ")).join("\n");
      case "tally": return `Strichliste ${c.title ?? ""}: ` + c.rows.map((r) => `${r.label}=${val(r.count)}`).join(", ");
      case "bars": return `Säulendiagramm ${c.title ?? ""} (Achse bis ${c.max}${c.unit ? ", " + c.unit : ""}): ` + c.labels.map((l, i) => { const v = c.values[i]; return `${l}=${typeof v === "number" ? v : g(`Säule auf ${v.answer}`)}`; }).join(", ");
      case "numberline": return `Zahlenstrahl ${c.line.start}…${c.line.end} (Striche ${c.line.step})` +
        (c.marks?.length ? " Marken: " + c.marks.map((m) => `${m.label}@${m.value}`).join(", ") : "") +
        (c.labelGaps?.length ? " Eintragen: " + c.labelGaps.map((lg) => `${lg.label ?? "?"}=${num(lg.gap)}`).join(", ") : "") +
        (c.point ? ` Punkt setzen: ${g(`${c.point.answer} ±${c.point.tolerance}`)}` : "") +
        (c.unit ? ` [${c.unit}]` : "") +
        (c.arrows?.length ? " Pfeile: " + c.arrows.map((a) => `${a.from}→${a.to}${a.label ? ` (${a.label})` : ""}`).join(", ") : "") +
        (c.dots?.length ? " Punkte: " + c.dots.map((d) => `${d.label ? d.label + "@" : ""}${d.value}`).join(", ") : "") +
        (c.ranges?.length ? " Bereiche: " + c.ranges.map((r) => `${r.label ? r.label + " " : ""}${r.openFrom ? "(" : "["}${r.from}; ${r.to}${r.openTo ? ")" : "]"}`).join(", ") : "") +
        (c.rows?.length ? " Reihen: " + c.rows.map((r) => `${r.label ?? "Reihe"}: ${r.values.join(", ")}`).join(" | ") : "");
      case "map": return `Karte ${c.scaleLabel}: ${c.from}–${c.to} = ${c.lengthCm} cm`;
      case "figure": return `Figur mit ${c.items.length} Element(en)` + (c.compass?.length ? " – Kreise zeichnen: " + c.compass.map((k) => g(`M${pt(k.center)} r=${k.r ?? "?"}`)).join(" ") : "") + place(c.place) +
        (c.angle ? ` Winkel zeichnen: ${g(`${c.angle.answer}°`)}` : "");
      case "grid": return `Karo ${c.cols}×${c.rows}${c.points?.length ? " Punkte: " + c.points.map((p) => `${p.label ?? "·"}${pt(p.at)}`).join(" ") : ""}${c.caption ? ` – ${c.caption}` : ""}` +
        (c.shade ? ` Färben: ${g(c.shade.exact ? "genau " + c.shade.exact.map(pt).join(" ") : `${c.shade.answer} von ${c.shade.cells.length} Kästchen`)}` : "") + place(c.place);
      case "coord": return `Koordinatensystem x ${c.xMin ?? 0}…${c.xMax}, y ${c.yMin ?? 0}…${c.yMax}` +
        (c.points?.length ? " Punkte: " + c.points.map((p) => `${p.label}${pt(p.at)}`).join(" ") : "") +
        (c.lines?.length ? " Linien: " + c.lines.map((l) => `${l.label ?? ""}${l.points.map(pt).join("–")}`).join("; ") : "") +
        (c.compass?.length ? " Kreise zeichnen: " + c.compass.map((k) => g(`M${pt(k.center)} r=${k.r}`)).join(" ") : "") + place(c.place) +
        (c.graphs?.length ? " Graphen: " + c.graphs.map((f) => `${f.label ?? "y"} = ${f.fn}`).join("; ") : "") +
        (c.areas?.length ? " Flächen: " + c.areas.map((a) => `${a.label ? a.label + " " : ""}${a.fn}${a.g ? " bis " + a.g : " zur x-Achse"} von ${a.from} bis ${a.to}${a.sign && a.sign !== "auto" ? " (" + a.sign + ")" : ""}${a.color ? " [" + a.color + (a.plain ? ", nur getönt" : "") + "]" : ""}`).join("; ") : "") +
        (c.xTicks?.length ? " Achsenmarken: " + c.xTicks.map((t) => `${t.label}@${t.at}`).join(", ") : "") + (c.grid === false || c.yAxis === false || c.yNumbers === false ? ` (ohne ${[c.grid === false ? "Gitter" : "", c.yAxis === false ? "y-Achse" : c.yNumbers === false ? "y-Zahlen" : ""].filter(Boolean).join(", ")})` : "") +
        (c.draw?.length ? " Graph zeichnen: " + c.draw.map((d) => g(`${d.label ?? d.kind}${d.kind === "line" && d.throughOrigin ? " (durch den Ursprung)" : ""}${d.kind === "poly" && d.linear ? ` (Streckenzug ${d.linear})` : ""} ${JSON.stringify(d.answer)}`)).join(" ") : "") +
        (c.sliders?.length ? " Regler: " + c.sliders.map((r) => `${r.label ?? "p"} in ${r.fn} ${g(de(r.answer))}`).join(" ") : "") +
        (c.slopes?.length ? " Steigungsdreieck: " + c.slopes.map((t) => `waagerecht ${typeof t.dxLabel === "object" ? num(t.dxLabel) : t.dxLabel ?? de(t.dx)}, senkrecht ${typeof t.dyLabel === "object" ? num(t.dyLabel) : t.dyLabel ?? de(t.dy)}`).join("; ") : "") +
        (c.labelGaps?.length ? " Eintragen: " + c.labelGaps.map((l) => `${l.before ?? ""}${pt(l.at)} ${num(l.gap)}`).join(" ") : "") + coordExtrasText(c);
      case "sketch": return sketchText(c);
      case "coord3": {
        const v3 = (p: readonly number[]) => `(${p.map((x) => de(Math.round(x * 100) / 100)).join("|")})`;
        return "Räumliches Koordinatensystem (Schrägbild, x₁ nach vorn-links, x₂ nach rechts, x₃ nach oben)" +
          (c.points?.length ? " Punkte: " + c.points.map((p) => `${p.label ?? "·"}${v3(p.at)}${p.guides ? " mit Hilfslinien" : ""}`).join(" ") : "") +
          (c.segments?.length ? " Strecken: " + c.segments.map((s) => `${s.label ?? ""}${v3(s.from)}–${v3(s.to)}${s.arrow ? " (Pfeil)" : ""}${s.dashed ? " (gestrichelt)" : ""}`).join("; ") : "") +
          (c.vectors?.length ? " Vektoren: " + c.vectors.map((v) => `${v.label ?? ""} Fuß ${v3(v.at ?? [0, 0, 0])} Vektor ${v3(v.v)}ᵀ`).join("; ") : "") +
          (c.lines?.length ? " Geraden: " + c.lines.map((l) => `${l.label ?? ""} x = ${v3(l.p)} + t·${v3(l.u)}ᵀ`).join("; ") : "") +
          (c.planes?.length ? " Ebenenstücke: " + c.planes.map((pl) => `${pl.label ?? ""} ${pl.points ? pl.points.map(v3).join("–") : `${v3(pl.p)} + r·${v3(pl.u)}ᵀ + s·${v3(pl.v)}ᵀ`}`).join("; ") : "") +
          (solid3Text(c) ? ". " + solid3Text(c) : "") + (c.rotatable ? " (zusätzlich drehbar in 3D)" : "");
      }
      case "solid3d": return solid3Text(c);
      case "solset": {
        const parts = solsetParts(c);
        const size = c.pairs ? 2 : 1;
        const cells = parts.fields.map((f) => (isSolsetExtra(f) ? g("(leer oder weitere Lösung)") : num(f)));
        const items = Array.from({ length: cells.length / size }, (_, i) => (size === 2 ? `(${cells[2 * i]} | ${cells[2 * i + 1]})` : cells[i]));
        return `${c.lead ?? "L ="} { ${items.join(" ; ")} } Knöpfe {${parts.mode.options.join("|")}} ${g(parts.mode.options[parts.mode.answer])}`;
      }
      case "tree": {
        const out: string[] = [`Baumdiagramm${c.root ? " ab " + c.root : ""}:`];
        const walk = (branches: readonly TreeBranch[], depth: number) => {
          for (const b of branches) {
            if (b.more) { out.push(`${"  ".repeat(depth)}… (weitere Äste)`); continue; }
            const p = b.p?.length ? line(b.p) + " → " : "";
            const label = line(b.label);
            out.push(`${"  ".repeat(depth)}${p}${label}`);
            if (b.children?.length) walk(b.children, depth + 1);
            if (b.end?.length) out[out.length - 1] += `  [Pfad: ${line(b.end)}]`;
          }
        };
        walk(c.children, 1);
        const pick = treePick(c);
        if (pick) out.push(`Pfade wählen: ${g(pick.answer.map((i) => pick.options[i]).join(" + "))}`);
        return out.join("\n");
      }
      case "constr": return constrText(c);
      case "unitcircle": return `Einheitskreis${c.angle !== undefined ? ` mit Punkt bei ${c.angle}°` : ""}${c.point ? ` – Punkt ziehen: ${g(`${c.point.answer}°`)}` : ""}` + unitExtrasText(c);
      case "figrow": return figRowText(c, content);
      case "object": return objectText(c);
      case "fourfold": {
        const sum = c.sumLabel ?? "Summe";
        const head = `| ${textWithMath(c.corner ?? "")} | ${[...c.colHeads, sum].map(textWithMath).join(" | ")} |`;
        return "Vierfeldertafel:\n" + [head, ...c.cells.map((row, r) => `| ${textWithMath([...c.rowHeads, sum][r] ?? "")} | ${row.map(line).join(" | ")} |`)].join("\n");
      }
      case "crossnumber": return "Kreuzzahlrätsel:\n" + c.cells.map((row) => "  " + row.map((cell) => cell === null ? "■" : typeof cell === "string" ? cell : cell.gap === "select" ? `{${cell.options.join("|")}} ${g(cell.options[cell.answer] ?? "?")}` : g(de(cell.answer))).join(" ")).join("\n") +
        (c.across?.length ? "\n  Waagerecht: " + c.across.join("; ") : "") + (c.down?.length ? "\n  Senkrecht: " + c.down.join("; ") : "");
      case "pie": return `Kreisdiagramm ${c.title ?? ""}: ` + (c.draw ? `Einstellen ${g(parts(c.labels, c.draw.answer) + " (Grad)")}` : parts(c.labels, c.values));
      case "strip": return `Streifendiagramm ${c.title ?? ""}: ` + (c.draw ? `Einstellen ${g(parts(c.labels, c.draw.answer) + " (%)")}` : parts(c.labels, c.values));
      case "clock": return `Uhr ${c.h}:${String(c.m).padStart(2, "0")}`;
      case "image": return `Abbildung: ${c.alt}${c.caption ? ` (${c.caption})` : ""}`;
      case "wheel": return "Glücksrad: " + c.sectors.map((sec) => `${sec.label ?? ""}(${sec.color}${sec.weight !== undefined ? ", Anteil " + de(sec.weight) : ""})`).join(" ") + (c.showAngles ? " – Winkel angeschrieben" : "");
      case "share": return shareText(c);
      case "chance": return chanceText(c);
      case "dist": return distText(c);
      case "arrowdiag": return arrowDiagText(c);
      case "konten": return kontenText(c, g);
      case "kaestchen": return kaestchenStripText(c, g);
      case "kettenbau": return kettenbauText(c, g);
      case "groesse": return groesseText(c, g);
      case "umstellen": return umstellenText(c, g);
      case "skala": return skalaText(c, g);
      case "sim": return simText(c);
      case "kraftpfeile": return kraftText(c, g);
      case "zeiger": return zeigerText(c, g);
      case "feldlinien": return feldText(c, g);
      case "dreifinger": return dreifingerText(c, g);
      case "magnete": return magnetText(c.draw, c.magnete, g);
      case "schatten": return schattenText(c.szene, c.draw, g);
      case "mond": return mondText(c, g);
      case "elektronenkreis": return elektronenkreisText(c, g);
      case "ladung": return ladungText(c, g);
      case "sankey": return sankeyText(c, g);
      case "typenschild": return typenschildText(c);
      case "optikbank": return optikbankText(c, g);
      case "elektromagnet": return elektromagnetText(c, g);
      case "strombild": return strombildText(c);
      case "lampen": return `Lampenrätsel (${c.ansicht === "plan" ? "Schaltplan" : "Brett mit verdeckten Leitungen"}): ${netzText(c.netz)}`;
      case "optikbild": return `Optik-Bild: ${optikbildText(c)}`;
      case "magnetszene": return magnetszeneText(c);
      case "schaltplan": return schaltText(c, g);
      case "strahlengang": return strahlText(c, g);
      case "bewegung": return bewegungText(c);
      case "freitext": return freitextText(c.draw, g);
      case "kisatz": return kisatzText(c.draw, g);
      case "hist": return `Histogramm (${c.yLabel ?? "Häufigkeitsdichte"}, y 0…${c.yMax} je ${c.yStep}${c.xLabel ? ", x: " + c.xLabel : ""}): ` + c.edges.slice(0, -1).map((e, i) => `[${e}; ${c.edges[i + 1]}[ ${c.draw ? (c.draw.fixed?.[i] != null ? `${c.draw.fixed[i]} (fest)` : g(String(c.draw.answer[i]))) : c.gaps?.some((x) => x.cls === i) ? "Lücke" : c.heights?.[i] ?? "?"}`).join(" | ") + (c.marks?.length ? "; Markierungen: " + c.marks.map((m) => `${m.label ?? ""}@${m.x}`).join(", ") : "");
      case "balance": { const pan = (p: { boxes?: number; weights?: (number | string)[] }) => [p.boxes ? `${p.boxes}×${c.boxLabel ?? "x"}` : "", ...(p.weights ?? []).map(String)].filter(Boolean).join(" + ") || "leer"; return `Waage: ${pan(c.left)} | ${pan(c.right)}`; }
      // Gittermethode: Kästchen je Zeile (Ziffer von b) als Zehner/Einer, dann die Diagonalen von rechts unten (Übertrag, Ziffer)
      case "lattice": {
        const cell = (v: string | NumberGap | null | undefined) => (v === null || v === undefined || v === "" ? "–" : typeof v === "string" ? v : num(v));
        const bDigits = String(c.b).split("");
        const rows = c.cells.map((row, i) => `  ${bDigits[i] ?? "?"} | ` + row.map((box) => `${cell(box.tens)}/${cell(box.ones)}`).join("  "));
        const diag = c.diag.map((d, k) => { const carry = c.carries?.[k]; return `${k + 1}. ${cell(d)}${carry !== null && carry !== undefined && carry !== "" ? ` (Übertrag ${cell(carry)})` : ""}`; });
        return `Gittermethode${c.build ? " zum Selbermachen (nur die Ziffern am Rand zählen; [Notiz] = freiwillig, mit Musterwert; auf Stufe 1 sind die Kästchen geprüft)" : ""} ${de(c.a)} · ${de(c.b)} (oben ${String(c.a).split("").join(" ")}, je Kästchen Zehner/Einer):\n` + rows.join("\n") + "\n  Diagonalen von rechts unten: " + diag.join("; ");
      }
      case "column": return (c.build ? (c.follow === "mul" ? "Schriftlich multiplizieren zum Selbermachen (Zeilen für Merkzahlen und Teilprodukte erscheinen erst durch die Eingabe; [Notiz] = freiwillig, mit Musterwert; auf Stufe 1 sind die Teilprodukte geprüft, sonst nur das Ergebnis):\n" : c.follow === "div" ? "Schriftlich dividieren zum Selbermachen (das Gitter wächst: Zeilen und Ergebnisfelder erscheinen erst durch die Eingabe; [Notiz] = freiwillig, mit Musterwert; auf Stufe 1 sind Produkt und Rest geprüft, sonst nur Ergebnis und ggf. Rest):\n" : "Schriftlich zum Selbermachen (nur das Ergebnis zählt; [Notiz] = freiwillig, z. B. der Übertrag, mit Musterwert):\n") : "Schriftlich:\n") + c.rows.map((row) => `  ${(row.op ?? " ").padStart(2)} ` + row.cells.map((cell) => (cell === null ? " " : typeof cell === "string" ? cell : num(cell))).join(" ")).join("\n");
      case "choice": return (c.free ? "Optionen (ohne Wertung, zählt nie als Fehler): " : c.multiple ? "Optionen (mehrere richtig): " : "Optionen: ") + c.options.join(" · ") + " – Antwort: " + g(c.answer.map((i) => c.options[i]).join(" + ")) + cardsText(c.options, c.cards, content);
      case "sort": return `Sortieren (${c.direction}): ${c.items.join(" · ")} ${g(c.answer.map((i) => c.items[i]).join(" · "))}` + (c.cards?.length ? "\n" + c.cards.map((card, i) => `  Karte „${c.items[i]}“: ${content(card)}`).join("\n") : "");
      case "match":
        if (c.layout === "nested") return `Mengendiagramm (ineinander liegende Bereiche, innen nach außen: ${c.right.map((r, i) => c.rightLabels?.[i] ?? r).join(" ⊂ ")}; Kärtchen in den kleinsten Bereich ziehen): ` + c.right.map((r, k) => `${r}: ${g(c.left.filter((_, i) => c.answer[i] === k).join(", ") || "–")}`).join(" | ") + ` [Kärtchen: ${c.left.join(" · ")}]`;
        return "Zuordnen: " + c.left.map((l, i) => `${l} → ${g(c.right[c.answer[i]] ?? "?")}`).join("; ") + cardsText(c.right, c.rightCards, content);
      // Umformungskette: Startzeile, Eingabeart; Lösung = Ergebnis und eine Musterkette
      case "eqchain": {
        const how = { choose: "Rechenbefehl mit Knöpfen wählen, die App schreibt die Zeile", op: "Rechenbefehl tippen, die App schreibt die Zeile", line: "Rechenbefehl und neue Zeile tippen" }[c.input];
        return `Umformungskette (${how}, Zeile für Zeile bis zur Lösung): ${c.start}  ${g(`${chainAnswerText(c)} (z. B. ${chainPlain(c, chainSolution(c)).join(" → ")})`)}`;
      }
      // Rechenkette: vorwärts (Pfeile mit Rechnung), rückwärts von rechts nach links mit Umkehrung und Wert
      case "opchain": {
        const n = c.ops.length;
        const forward = [c.v, ...c.ops.flatMap((o, j) => [`→ ${chainOpText(o.op, o.n)} →`, j === n - 1 ? de(c.values[n]) : "☐"])].join(" ");
        const back = [de(c.values[n])];
        for (let j = n - 1; j >= 0; j--) {
          const gap = c.back[j];
          const arrow = !gap ? chainOpText(CHAIN_INV[c.ops[j].op], c.ops[j].n) : gap.gap === "select" ? inline(gap) : g(`Umkehrung ${gap.answer} (getippt, z. B. − 16 oder + (−16))`);
          back.push(`← ${arrow} ←`, num(c.fields[j]));
        }
        const how = c.back.some((gap) => gap?.gap === "select") ? "Umkehrung aus Kärtchen wählen oder ziehen" : c.back.some((gap) => gap) ? "Umkehrung tippen" : "Umkehrungen vorgegeben";
        return `Rechenkette (${how}): vorwärts ${forward}; rückwärts von rechts nach links ${back.join(" ")}`;
      }
      // Energieflussdiagramm: Kette in Textform; Lücken als Auswahl {A|B} bzw. Mehrfachwahl, Lösung in der Liste
      case "flow": return "Energieflussdiagramm: " + flowText(c, {
        select: (gap) => `{${gap.options.join("|")}} ${g(gap.options[gap.answer] ?? "?")}`,
        multi: (gap) => `{${gap.options.join("|")}} (mehrere möglich) ${g(gap.answer.map((i) => gap.options[i]).join(" + "))}`,
        wrong: (gap) => `[Glieder: ${gap.options.join("; ")}] ${g(gap.answer.map((i) => gap.options[i]).join("; "))}`,
      });
      default: return `(${(c as { t: string }).t})`;
    }
  }

  const out: string[] = [];
  for (const c of task.intro ?? []) out.push(content(c));
  const way: string[] = [];
  task.steps.forEach((step, i) => {
    const prefix = task.steps.length > 1 ? `Schritt ${i + 1}: ` : "";
    out.push(`${prefix}${textWithMath(step.instruction)}`);
    for (const c of step.content) out.push(content(c));
    if (!withWay) return;
    const lines = step.worked?.length
      ? step.worked.map((w, n) => `${n + 1}. ${w.title ? w.title + ": " : ""}${textWithMath(w.text)}${w.calc?.length ? " (" + w.calc.map(textWithMath).join("; ") + ")" : ""}${w.math ? " (" + mathToText(w.math).replace(/\n/g, "; ") + ")" : ""}`)
      : [textWithMath(step.explanation)];
    way.push(`${prefix}${lines.join(" ")}`.replace(/\*\*/g, ""));
  });
  const result: TaskText = { frage: out.join("\n").replace(/\*\*/g, ""), loesungen };
  if (withWay && way.length) result.loesungsweg = way.join("\n");
  return result;
}

/** Erste Zeile der Frage, gekürzt (für Ergebnis-Details) */
export function taskShort(task: Task, max = 140): string {
  const text = taskText(task, false).frage.replace(/\s+/g, " ").trim();
  return text.length > max ? text.slice(0, max - 1) + "…" : text;
}

/** Nur Zeichen, die in Term-/Gleichungseingaben vorkommen; Wörter (3+ Buchstaben) werden nie ausgegeben */
const SAFE_TERM = /^[0-9a-zA-Z+\-−·*/:()=<>≤≥,.\s²³^]{1,40}$/;

/**
 * Eingabe eines Kindes als kurzer Text – nur Zahlen, Koordinaten, gewählte Optionen (Generator-Texte) und
 * Term-Eingaben ohne Wörter. Alles andere → null (wird nicht ausgegeben).
 */
export function inputText(gap: AnyGap | undefined, input: GapInput | undefined): string | null {
  if (!gap || !input) return null;
  const n = (value: number | null) => (value === null || !Number.isFinite(value) ? null : formatNumber(Math.round(value * 1000) / 1000));
  switch (input.kind) {
    case "number": {
      const value = parseNumber(input.text);
      return value === null ? null : formatNumber(value);
    }
    case "select": return input.index !== null && "options" in gap ? String(gap.options[input.index] ?? "") || null : null;
    case "choice": return "options" in gap && input.indices.length ? input.indices.map((i) => gap.options[i]).filter(Boolean).join(" + ") || null : null;
    case "sort": return "items" in gap && input.order.length ? input.order.map((i) => gap.items[i]).filter(Boolean).join(" · ") || null : null;
    case "match": return "left" in gap ? input.pairs.map((p, i) => `${gap.left[i]}→${p === null ? "?" : gap.right[p]}`).join("; ") : null;
    case "bar": case "point": case "angle": return n(input.value);
    case "pie": case "strip": return input.values ? input.values.map((v) => n(v)).join(" / ") : null;
    case "gridpoint": return input.value ? `(${input.value.join("|")})` : null;
    case "shade": return `${input.cells.length} Kästchen`;
    case "circle": return input.value ? `M(${input.value.center.join("|")}) r=${n(input.value.r)}` : null;
    case "interval": return /^[-\d,;∞\[\]()∪ℝ∖{}\s]+$/.test(input.text.trim()) ? input.text.trim() : null;
    case "term": case "equation": {
      const text = input.text.trim();
      // keine Wörter – auch nicht aufgesplittert („Li na“) oder als Name mit Großbuchstaben („Li-na K.“)
      return SAFE_TERM.test(text) && !/[a-zA-Z]{3,}/.test(text.replace(/\s+/g, "")) && !/[A-Z][a-z]/.test(text) ? text : null;
    }
    // Umformungskette: die Zeilen des Kindes (App-Zeilen bzw. getippte, geprüfte Zeilen) mit Befehlen
    case "eqchain": return "t" in gap && gap.t === "eqchain" && input.steps.length ? chainPlain(gap, input.steps).join(" → ") : null;
    // Größe: nur Zahl und Einheitenzeichen (keine Wörter, Datenschutz wie bei term)
    case "groesse": {
      const text = `${input.value} ${input.unit}`.trim();
      return text && text.length <= 40 && /^[-+\d.,·*^⁻¹²³ eE()/a-zA-ZΩµ°%]*$/.test(text) && !/[a-zA-Z]{5,}/.test(text) ? text : null;
    }
    // Formel umstellen: nur Formelzeichen und Rechenzeichen (keine Wörter)
    case "umstellen": {
      const text = input.text.trim();
      return text && text.length <= 60 && /^[-+\d.,·*^⁻¹²³⁴⁵⁶⁷⁸⁹()/:√½=_{}\sA-Za-zΩµα-ωΔ₀-₉]*$/.test(text) && !/[a-zA-Z]{6,}/.test(text) ? text : null;
    }
    // Zeichenformate: nur Zahlen, Namen der Aufgabe und feste Richtungswörter
    case "kraftpfeile": {
      if (!("gap" in gap) || gap.gap !== "kraftpfeile") return null;
      if (gap.modus === "waehlen") return input.wahl.length ? input.wahl.map((i) => gap.waehlen?.pfeile[i]?.name ?? "?").join(" und ") : null;
      const teile = input.pfeile.map((p, i) => (p ? `${gap.ziele?.[i]?.name ?? "?"} (${n(p[0])}|${n(p[1])}) → (${n(p[2])}|${n(p[3])})` : null)).filter(Boolean);
      return teile.length ? teile.join("; ") : null;
    }
    case "zeiger": {
      if (!("gap" in gap) || gap.gap !== "zeiger") return null;
      const teile = input.pfeile.map((p, i) => (p ? `${gap.ziele[i]?.name ?? "?"} (${n(p[0])}|${n(p[1])}) → (${n(p[2])}|${n(p[3])})` : null)).filter(Boolean);
      return teile.length ? teile.join("; ") : null;
    }
    case "feldlinien": {
      if (!("gap" in gap) || gap.gap !== "feldlinien") return null;
      if (gap.modus === "bild") return input.index === null ? null : `Bild ${input.index + 1}`;
      if (gap.modus === "richtung") return input.richtung.some((r) => r !== 0) ? input.richtung.map((r) => (r === 0 ? "?" : r === 1 ? "wie gezeichnet" : "entgegen")).join(", ") : null;
      return input.winkel.some((w) => w !== null) ? input.winkel.map((w, i) => `Nadel ${i + 1}: ${w === null ? "?" : `${n(w)}°`}`).join("; ") : null;
    }
    case "schaltplan": {
      if (!("gap" in gap) || gap.gap !== "schaltplan") return null;
      if (gap.modus === "lesen") return input.wahl.length ? input.wahl.map((i) => (i < 0 ? "keine" : `Lampe ${i}`)).join(", ") : null;
      if (gap.modus === "stellen") return input.umgelegt.length ? `umgelegt: ${input.umgelegt.join(", ")}` : null;
      return schaltEingabeText(gap, input);
    }
    case "strahlengang": {
      if (!("gap" in gap) || gap.gap !== "strahlengang") return null;
      const teile = input.wege.map((w, i) => (w.length ? `${gap.ziele[i]?.name ?? "?"}: ${w.map((p) => `(${n(p[0])}|${n(p[1])})`).join(" nach ")}` : null)).filter(Boolean);
      const pk = input.punkte.map((p, j) => (p ? `${gap.punkte?.[j]?.name ?? "?"} (${n(p[0])}|${n(p[1])})` : null)).filter(Boolean);
      return teile.length || pk.length ? [...teile, ...pk].join("; ") : null;
    }
    case "magnete": {
      if (!("gap" in gap) || gap.gap !== "magnete") return null;
      if (gap.modus === "drehen") return input.dreh.some(Boolean) ? `umgedreht: ${input.dreh.flatMap((d, i) => (d ? [`Magnet ${i + 1}`] : [])).join(", ")}` : null;
      if (gap.modus === "pole") return input.pole.some((p) => p !== 0) ? input.pole.map((p) => (p === 1 ? "N" : p === 2 ? "S" : "?")).join(", ") : null;
      return input.wirkung.some((w) => w !== 0) ? input.wirkung.map((w) => (w === 1 ? "ziehen sich an" : w === 2 ? "stoßen sich ab" : "?")).join(", ") : null;
    }
    case "schatten": {
      if (!("gap" in gap) || gap.gap !== "schatten") return null;
      if (gap.modus === "lampe") return input.lampe === null ? null : `Lampe bei x = ${n(input.lampe)}`;
      return input.marken.length ? `Marken bei ${input.marken.map((m) => n(m)).join(" und ")}` : null;
    }
    case "sankey": {
      if (!("gap" in gap) || gap.gap !== "sankey") return null;
      return sankeyEingabeText(gap, input);
    }
    case "ladung": {
      if (!("gap" in gap) || gap.gap !== "ladung") return null;
      return ladungEingabeText(gap, input);
    }
    case "elektronenkreis": {
      if (!("gap" in gap) || gap.gap !== "elektronenkreis") return null;
      return elektronenkreisEingabeText(gap, input);
    }
    case "mond": {
      if (!("gap" in gap) || gap.gap !== "mond") return null;
      return mondEingabeText(input);
    }
    case "optikbank": {
      if (!("gap" in gap) || gap.gap !== "optikbank") return null;
      return optikbankEingabeText(input);
    }
    case "elektromagnet": {
      if (!("gap" in gap) || gap.gap !== "elektromagnet") return null;
      return elektromagnetEingabeText(gap, input);
    }
    case "dreifinger": {
      if (!("gap" in gap) || gap.gap !== "dreifinger") return null;
      return input.wahl.some((w) => w !== null) ? input.wahl.map((w, i) => `${gap.gesucht[i]}: ${w === null ? "?" : RAUM_RICHTUNGEN[w] ?? "?"}`).join("; ") : null;
    }
    default: return null;
  }
}

export { collectGaps };

/** Notizen zu offenen Formel-Antworten (Gruppen vec, line, lage, plane, coordEq, lageGE): richtig ist jede Lösung mit der Bedingung; `labels` = Text der Lücken */
export function mathGroupNotes(groups: MathGroup[] | undefined, labels: readonly string[]): string[] {
  // offene Vektor-Antworten: die Lösung ist nur ein Beispiel, geprüft wird die Bedingung
  const notes: string[] = [];
  const eq = (n: readonly number[], d: number) => `${n.map((c, i) => `${de(c)}x${"₁₂₃"[i]}`).join(" + ").replace(/\+ −/g, "− ")} = ${de(d)}`;
  const vv = (v: readonly number[]) => `(${v.map(de).join("|")})ᵀ`;
  for (const group of groups ?? []) {
    if (group.kind === "vec") {
      const r = group.rule;
      const what = r.is === "collinear" ? `kollinear zu ${vv(r.to)}, nicht der Nullvektor` : r.is === "orthogonal" ? `senkrecht zu ${(Array.isArray(r.to[0]) ? (r.to as number[][]) : [r.to as number[]]).map(vv).join(" und ")}, nicht der Nullvektor` : r.is === "onLine" ? `Ortsvektor eines Punktes der Geraden ${vv(r.p)} + t·${vv(r.u)}` : r.is === "onPlane" ? `Ortsvektor eines Punktes der Ebene ${vv(r.p)} + r·${vv(r.u)} + s·${vv(r.w)}` : r.is === "notCollinear" ? `nicht kollinear zu ${vv(r.to)}, nicht der Nullvektor` : r.is === "notOnLine" ? `Ortsvektor eines Punktes, der nicht auf der Geraden ${vv(r.p)} + t·${vv(r.u)} liegt` : r.is === "notOnPlane" ? `Ortsvektor eines Punktes, der nicht auf der Ebene ${vv(r.p)} + r·${vv(r.u)} + s·${vv(r.w)} liegt` : r.is === "angle" ? `Winkel ${de(r.deg)}° zu ${vv(r.to)}${r.acute ? " (oder der Nebenwinkel)" : ""}, nicht der Nullvektor` : r.is === "inSpan" ? `Linearkombination von ${r.of.map(vv).join(" und ")}, nicht der Nullvektor` : `gleich ${vv(r.to)}`;
      notes.push(`Vektor ${group.v.map((i) => labels[i]).join(" ")}: offene Antwort, richtig ist jeder Vektor: ${what} (die Lösung ist nur ein Beispiel)`);
    } else if (group.kind === "line") notes.push(`Gleichung ${[...group.p, ...group.u].map((i) => labels[i]).join(" ")}: offene Antwort, richtig ist jede Gleichung derselben Geraden ${vv(group.of.p)} + t·${vv(group.of.u)}${group.differ ? " (nicht die gegebene)" : ""}`);
    else if (group.kind === "lage") notes.push(`Gerade h ${[...group.p, ...group.u].map((i) => labels[i]).join(" ")}: offene Antwort, richtig ist jede Gerade h, die zu g: ${vv(group.g.p)} + t·${vv(group.g.u)} die Lage „${({ intersect: "schneidend", skew: "windschief", parallel: "echt parallel", identical: "identisch" })[group.rel]}“ hat${group.at ? ` (Schnittpunkt ${vv(group.at).replace("ᵀ", "")})` : ""} (die Lösung ist nur ein Beispiel)`);
    else if (group.kind === "plane") notes.push(`Gleichung ${[...group.p, ...group.u, ...group.w].map((i) => labels[i]).join(" ")}: offene Antwort, richtig ist jede Gleichung derselben Ebene ${vv(group.of.p)} + r·${vv(group.of.u)} + s·${vv(group.of.w)}${group.differ ? " (nicht die gegebene)" : ""}`);
  else if (group.kind === "coordEq") {
      const rs = Array.isArray(group.rule) ? group.rule : [group.rule];
      const what = rs.map((r) => r.is === "sameAs" ? `sie ist dieselbe Ebene wie ${eq(r.n, r.d)}${r.differ ? " (nicht die gegebene Gleichung)" : ""}` : r.is === "contains" ? `sie enthält den Punkt ${vv(r.point).replace("ᵀ", "")}` : r.is === "containsLine" ? `sie enthält die Gerade ${vv(r.p)} + t·${vv(r.u)}${r.differ ? ` (nicht die Ebene ${eq(r.differ.n, r.differ.d)})` : ""}` : r.is === "parallelTo" ? `sie ist parallel zu ${r.d === undefined ? "der Ebene mit Normalenvektor " + vv(r.n) : eq(r.n, r.d)}${r.d !== undefined && (r.notSame ?? true) ? " (nicht dieselbe Ebene)" : ""}` : r.is === "orthogonalTo" ? `sie steht senkrecht auf der Ebene mit Normalenvektor ${vv(r.n)}` : r.is === "normalCollinear" ? `sie steht senkrecht auf der Geraden mit Richtung ${vv(r.to)}` : `sie ist parallel zur Geraden mit Richtung ${vv(r.u)}`).join(" und ");
      notes.push(`Koordinatengleichung ${[...group.n, group.d].map((i) => labels[i]).join(" ")}: offene Antwort, richtig ist jede Gleichung (auch Vielfache), die Ebene mit: ${what} (die Lösung ist nur ein Beispiel)`);
    } else if (group.kind === "lageGE") {
      const E = "n" in group.E ? eq(group.E.n, group.E.d) : `${vv(group.E.p)} + r·${vv(group.E.u)} + s·${vv(group.E.w)}`;
      const lage = { intersect: "schneidet E", intersectOrthogonal: "schneidet E senkrecht", intersectSlant: "schneidet E schräg (nicht senkrecht)", parallel: "ist echt parallel zu E", inside: "liegt in E" }[group.rel];
      notes.push(`Gerade h ${[...group.p, ...group.u].map((i) => labels[i]).join(" ")}: offene Antwort, richtig ist jede Gerade h mit der Lage: h ${lage}${group.at ? ` (Durchstoßpunkt ${vv(group.at).replace("ᵀ", "")})` : ""}, E: ${E} (die Lösung ist nur ein Beispiel)`);
    }
  }
  return notes;
}
