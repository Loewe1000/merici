// Aufgaben eines oder mehrerer Blöcke als lesbarer Text – für Durchsicht/Kritik ohne Browser.
//   npx tsx scripts/dump-tasks.ts <blockId|Präfix*> [anzahl je Stufe = 3] [stufe]
//   z. B. npx tsx scripts/dump-tasks.ts bruch-erweitern 4      oder   npx tsx scripts/dump-tasks.ts "f6-kapitel-1*" 2
// Lücken erscheinen als [[Lösung]] ([[±−3]] = Lücke mit Minus-Taste), Auswahl als {A|B*|C} (* = richtig). Stufe 1–3 optional.
import { books, blockDefs, constrText, createRng, generateTask, mathToText, textWithMath, type Content, type Inline, type Level, type NumberGap, type Task, type TreeBranch } from "../src/content/index";

//   --svg <ordner>: zusätzlich jede Zeichnung als SVG-Datei (Figur, Koordinatensystem, Kästchenpapier, Einheitskreis)
//   --verfahren <wahl>: angezeigte Fassung wie bei einem Kind mit dieser Wahl, z. B. --verfahren mul=gitter,sub=ee
import { mathGroupNotes } from "../server/mcp/tasktext";
import { chainAnswerText, chainPlain, chainSolution } from "../src/content/eqchain";
import { roundedText } from "@schule/luecken/src/content/formats";
import { shareText } from "@schule/luecken/src/content/share";
import { arrowDiagText, chanceText, distText } from "@schule/luecken/src/content/chancetext";
import { bewegungText, freitextText, groesseText, simText, skalaText, umstellenText, kisatzText, kaestchenStripText, kontenText, kettenbauText } from "../src/content/physik/physiktext";
import { dreifingerText, feldText, kraftText, schaltText, strahlText, zeigerText } from "../src/content/physik/zeichnentext";
import { magnetText } from "../src/content/physik/magnete";
import { schattenText } from "../src/content/physik/schatten";
import { mondText } from "../src/content/physik/mond";
import { elektronenkreisText } from "../src/content/physik/elektronenkreis";
import { ladungText } from "../src/content/physik/ladung";
import { sankeyText } from "../src/content/physik/sankey";
import { typenschildText } from "../src/content/physik/typenschild";
import { optikbankText } from "../src/content/physik/optikbank";
import { elektromagnetText } from "../src/content/physik/elektromagnet";
import { netzText } from "../src/content/physik/lampen";
import { strombildText } from "../src/content/physik/strombild";
import { optikbildText } from "../src/content/physik/optikbild";
import { magnetszeneText } from "../src/content/physik/magnetszene";
import { sketchText } from "@schule/luecken/src/content/sketch";
import { solid3Text } from "@schule/luecken/src/content/solid3text";
import { CHAIN_INV, chainOpText } from "@schule/luecken/src/content/opchain";
import { flowText } from "../src/content/flow";
import { parseComboKey, setMethodPrefs } from "@schule/luecken/src/content/methods";
import { cardsText, coordExtrasText, figRowText, objectText, tableFigsText, unitExtrasText } from "@schule/luecken/src/content/figtext";
const argv = process.argv.slice(2);
// Schlüssel-Schnappschuss (Verfahrenswahl, PLAN AP0): alle Übungen × Niveaus × 12 Seeds als Zeilen
//   „blockId<TAB>Niveau<TAB>Seed<TAB>taskKey<TAB>Hash der ganzen Aufgabe“ – zum Vergleich vor/nach Umbauten (diff)
//   npx tsx scripts/dump-tasks.ts --keys <datei> [seeds = 12] [--core]
//   --core: Schlüssel über den Weg des Kern-Modells (lueckenDef + generateTask des Kerns, Schlüssel wird mitgetragen);
//           die Ausgabe muss mit der ohne --core Zeile für Zeile übereinstimmen (Abweichungen: Spalte 4/5 = „KERN-ABWEICHUNG …“)
const coreAt = argv.indexOf("--core");
const viaCore = coreAt >= 0;
if (viaCore) argv.splice(coreAt, 1);
if (argv[0] === "--keys") {
  const { createHash } = await import("node:crypto");
  const { writeFileSync } = await import("node:fs");
  const file = argv[1];
  const seeds = Number(argv[2]) || 12;
  if (!file) { console.error("Aufruf: npx tsx scripts/dump-tasks.ts --keys <datei> [seeds] [--core]"); process.exit(1); }
  const rows: string[] = [];
  const started = performance.now();
  let tasks = 0;
  for (const def of blockDefs) for (const level of def.levels) for (let s = 1; s <= seeds; s++) {
    const seed = level * 1000 + s;
    let key = "FEHLER", full = "";
    try {
      const task = generateTask(def, level, createRng(seed));
      key = task.key;
      full = createHash("sha1").update(JSON.stringify(task)).digest("hex").slice(0, 16);
      if (viaCore) {
        // Kern-Weg: gleiche Aufgabe wie der App-Weg? (siehe coreAgrees); ausgegeben wird der Schlüssel des App-Wegs
        const { coreAgrees } = await import("@schule/luecken/src/roundtrip.selftest");
        const agreed = coreAgrees(def, level, seed, task);
        if (agreed.result === "different") { key = "KERN-ABWEICHUNG " + agreed.via.key; full = "KERN-ABWEICHUNG"; }
      }
      tasks++;
    } catch (error) { full = String((error as Error).message).slice(0, 60).replace(/\s+/g, " "); }
    rows.push(`${def.id}\t${level}\t${seed}\t${key}\t${full}`);
  }
  const ms = performance.now() - started;
  writeFileSync(file, rows.join("\n") + "\n");
  console.log(`${rows.length} Zeilen (${tasks} Aufgaben, ${blockDefs.length} Übungen) in ${(ms / 1000).toFixed(1)} s, ${(ms / Math.max(tasks, 1)).toFixed(3)} ms je generateTask → ${file}`);
  process.exit(0);
}
const methodAt = argv.indexOf("--verfahren");
if (methodAt >= 0) { setMethodPrefs(parseComboKey(argv[methodAt + 1] ?? "")); argv.splice(methodAt, 2); }
const svgAt = argv.indexOf("--svg");
const svgDir = svgAt >= 0 ? argv[svgAt + 1] : null;
if (svgAt >= 0) argv.splice(svgAt, 2);
const [pattern = "", countArg = "3", levelArg] = argv;
if (!pattern) {
  console.error("Aufruf: npx tsx scripts/dump-tasks.ts <blockId | Präfix* | kapitel-id*> [anzahl] [stufe]");
  process.exit(1);
}
const count = Number(countArg) || 3;

const chapterOf = new Map<string, string>();
for (const book of books) for (const chapter of book.chapters) for (const section of chapter.sections) for (const block of section.blocks) chapterOf.set(block.id, chapter.id);
const matches = (id: string) =>
  pattern.endsWith("*") ? id.startsWith(pattern.slice(0, -1)) || (chapterOf.get(id) ?? "").startsWith(pattern.slice(0, -1)) : id === pattern;
const defs = blockDefs.filter((def) => matches(def.id));
if (!defs.length) {
  console.error(`Kein Block mit Generator passt zu „${pattern}“.`);
  process.exit(1);
}

// Lücken mit Minus-Taste (signed) erscheinen als [[±…]]; gerundete Antworten mit der vorgegebenen Stellenzahl
const num = (gap: NumberGap) => (gap.blank ? "[[leer]]" : gap.free ? (gap.sample !== undefined ? `[[frei ${gap.sample}]]` : "[[frei]]") : `[[${gap.signed ? "±" : ""}${(gap.round !== undefined ? roundedText(gap.answer, gap.round) : String(gap.answer).replace(".", ",")).replace("-", "−")}${gap.tolerance ? " ±" + String(gap.tolerance).replace(".", ",") : ""}${gap.accept ? ` wenn ${gap.accept}` : ""}${gap.money ? " (Geld)" : ""}${gap.distinct ? ` verschieden:${gap.distinct}` : ""}${gap.unit ? " " + gap.unit : ""}]]`);
const pt = (p: readonly number[]) => `(${p.map((v) => String(v).replace(".", ",")).join("|")})`;
const place = (items: { label: string; answer: readonly number[]; accept?: readonly (readonly number[])[]; tolerance?: number; onLine?: readonly (readonly number[])[] }[] | undefined) =>
  items?.length ? " Setzen: " + items.map((p) => `${p.label}=[[${pt(p.answer.map((v) => Math.round(v * 100) / 100))}${p.accept?.length ? " oder " + p.accept.map(pt).join(" ") : ""}${p.onLine ? ` oder auf Gerade ${p.onLine.map(pt).join("–")}` : ""}${p.tolerance ? ` ±${p.tolerance}` : ""}]]`).join(" ") : "";
const parts = (labels: string[], values: number[] | undefined) => labels.map((l, i) => `${l}${values ? "=" + values[i] : ""}`).join(", ");
const val = (v: number | NumberGap) => (typeof v === "number" ? String(v) : num(v));

function inline(part: Inline): string {
  if (typeof part === "string") return part;
  if ("bold" in part) return `**${part.bold}**`;
  if ("frac" in part) return `${part.frac.whole !== undefined ? val(part.frac.whole) + " " : ""}(${val(part.frac.num)}/${val(part.frac.den)})${part.frac.reduce ? `{kürzen:${part.frac.reduce}}` : ""}${part.frac.mixed ? `{gemischt:${part.frac.mixed}}` : ""}${typeof part.frac.whole === "object" && part.frac.whole.optional ? "{Ganze optional}" : ""}`;
  if ("pow" in part) return `${val(part.pow.base)}^${val(part.pow.exp)}`;
  if (part.gap === "select") return "{" + part.options.map((o, i) => o + (i === part.answer ? "*" : "")).join("|") + "}" + (part.mistakes?.length ? `(Hinweise: ${part.mistakes.map((m) => part.options[m.option]).join(", ")})` : "");
  if (part.gap === "interval") return `[[Intervall ${part.answer}${part.form ? ` (${part.form})` : ""}${part.union ? " [Taste ∪]" : ""}${part.reals ? " [Tasten ℝ ∖ { }]" : ""}]]`;
  if (part.gap === "equation") return `[[Gleichung ${part.answer}${part.form ? ` (${part.form})` : ""}${part.exp ? " [Taste eˣ]" : ""}${part.ln ? " [Taste ln]" : ""}]]`;
  if (part.gap === "term") return `[[Term ${part.answer}${part.form ? ` (${part.form})` : ""}${part.maxTerms ? ` ≤${part.maxTerms} Summanden` : ""}${part.trig ? " [Tasten sin cos]" : ""}${part.pi ? " [Taste π]" : ""}${part.exp ? " [Taste eˣ]" : ""}${part.ln ? " [Taste ln]" : ""}${part.exact ? " [exakt]" : ""}]]`;
  return num(part);
}
const line = (parts: Inline[]) => parts.map(inline).join("");

function content(c: Content): string {
  switch (c.t) {
    case "text": return (c.bubble ? "Sprechblase: " : "") + line(c.parts);
    case "math": {
      const labels = (c.slots ?? []).map((slot) => inline(slot));
      const notes = mathGroupNotes(c.groups, labels);
      return "Formel: " + mathToText(c.tex, (i) => { const slot = c.slots?.[i]; return slot ? inline(slot) : "[[?]]"; }).replace(/\n/g, "\n        ") + `   {TeX: ${c.tex}}` + (notes.length ? `\n        (${notes.join("; ")})` : "");
    }
    case "table": return [c.head ? "| " + c.head.map(line).join(" | ") + " |" : null, ...c.rows.map((row) => "| " + row.map(line).join(" | ") + " |")].filter(Boolean).join("\n") + tableFigsText(c, content);
    case "placevalue": return `Tafel [${c.columns.join(" ")}]${c.commaAfter !== undefined ? ` Komma nach Spalte ${c.commaAfter + 1}` : ""}\n` + c.rows.map((row) => "  " + row.map((cell) => (cell === null ? "·" : typeof cell === "string" ? cell : num(cell))).join(" ")).join("\n");
    case "tally": return `Strichliste ${c.title ?? ""}: ` + c.rows.map((r) => `${r.label}=${val(r.count)}`).join(", ");
    case "bars": return `Säulen ${c.title ?? ""} (Achse bis ${c.max}, Schritt ${c.axisStep}${c.unit ? ", " + c.unit : ""}): ` + c.labels.map((l, i) => { const v = c.values[i]; return `${l}=${typeof v === "number" ? v : `[[ziehen ${v.answer}]]`}`; }).join(", ");
    case "numberline": return `Zahlenstrahl ${c.line.start}…${c.line.end} (Striche ${c.line.step}, beschriftet alle ${c.line.labelEvery})` +
      (c.marks?.length ? " Marken: " + c.marks.map((m) => `${m.label}@${m.value}`).join(", ") : "") +
      (c.labelGaps?.length ? " Eintragen: " + c.labelGaps.map((g) => `${g.label ?? "?"}=${num(g.gap)}`).join(", ") : "") +
      (c.point ? ` Punkt setzen: [[${c.point.answer} ±${c.point.tolerance}]]` : "") +
      (c.unit ? ` [${c.unit}]` : "") +
      (c.scale2 ? ` Zweite Skala ${c.scale2.start}…${c.scale2.end}${c.scale2.unit ? " " + c.scale2.unit : ""} (Striche ${c.scale2.step})` : "") +
      (c.arrows?.length ? " Pfeile: " + c.arrows.map((a) => `${a.from}→${a.to}${a.label ? ` (${a.label})` : ""}`).join(", ") : "") +
      (c.dots?.length ? " Punkte: " + c.dots.map((d) => `${d.label ? d.label + "@" : ""}${d.value}`).join(", ") : "") +
      (c.ranges?.length ? " Bereiche: " + c.ranges.map((r) => `${r.label ? r.label + " " : ""}${r.openFrom ? "(" : "["}${r.from}; ${r.to}${r.openTo ? ")" : "]"}`).join(", ") : "") +
      (c.rows?.length ? " Reihen: " + c.rows.map((r) => `${r.label ?? "Reihe"}: ${r.values.join(", ")}`).join(" | ") : "");
    case "map": return `Karte ${c.scaleLabel}: ${c.from}–${c.to} = ${c.lengthCm} cm`;
    case "figure": return `Figur ${c.width}×${c.height}${c.tool ? " mit Geodreieck" : ""}: ` + c.items.map((it) => it.k + ("shape" in it ? `:${it.shape}` : "") + ("label" in it && it.label ? `(${it.label})` : "") + ("text" in it ? `("${it.text}")` : "") + (it.k === "circle" ? `[r=${it.r}]` : "") +
        ("sideLabels" in it && it.sideLabels?.some(Boolean) ? ` Seiten[${it.sideLabels.map((l) => l ?? "–").join(" | ")}]` : "") +
        ("labels" in it && it.labels ? ` Maße{${Object.entries(it.labels).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join(", ")}}` : "") +
        (it.k === "point" && it.label ? "" : "")).join(", ") +
      (c.compass?.length ? " Zirkel: " + c.compass.map((k) => `${k.label ?? "Kreis"}=[[M${pt(k.center)} r=${k.rMin !== undefined || k.rMax !== undefined ? `${k.rMin ?? 0}…${k.rMax ?? "∞"}` : k.r}${k.sameRadiusAs !== undefined ? ` gleich wie Kreis ${k.sameRadiusAs + 1}` : ""}]]`).join(" ") : "") +
      place(c.place) +
      (c.angle ? ` Winkel zeichnen: [[${c.angle.answer}° ±${c.angle.tolerance ?? 2}${c.angle.either ? ", beide Richtungen" : ""}]]` : "");
    case "grid": return `Karo ${c.cols}×${c.rows}${c.filled?.length ? `, ${c.filled.length} gefärbt` : ""}${c.polygons?.length ? `, ${c.polygons.length} Figur(en)` : ""}${c.lines?.length ? `, ${c.lines.length} Linie(n)` : ""}${c.points?.length ? " Punkte: " + c.points.map((p) => `${p.label ?? (p.center ? "Z" : "·")}${pt(p.at)}`).join(" ") : ""}${c.caption ? ` – ${c.caption}` : ""}` +
      (c.shade ? ` Färben: [[${c.shade.exact ? "genau " + c.shade.exact.map(pt).join(" ") : `${c.shade.answer} von ${c.shade.cells.length}`}]]` : "") + place(c.place) + (c.connect ? ` (verbunden: ${c.connect})` : "");
    case "coord": return `Koordinatensystem x ${c.xMin ?? 0}…${c.xMax}${c.xStep ? ` (Schritt ${c.xStep})` : ""}, y ${c.yMin ?? 0}…${c.yMax}${c.yStep ? ` (Schritt ${c.yStep})` : ""}${c.xLabel || c.yLabel ? ` [${c.xLabel ?? "x"} / ${c.yLabel ?? "y"}]` : ""}` +
      (c.points?.length ? " Punkte: " + c.points.map((p) => `${p.label}${pt(p.at)}`).join(" ") : "") +
      (c.lines?.length ? " Linien: " + c.lines.map((l) => `${l.label ?? ""}${l.points.map(pt).join("–")}`).join("; ") : "") +
      (c.circles?.length ? " Kreise: " + c.circles.map((k) => `${k.label ?? ""}M${pt(k.center)} r=${k.r}`).join("; ") : "") +
      (c.compass?.length ? " Zirkel: " + c.compass.map((k) => `${k.label ?? "Kreis"}=[[M${pt(k.center)} r=${k.r}]]`).join(" ") : "") + place(c.place) + (c.connect ? ` (verbunden: ${c.connect})` : "") +
      (c.hlines?.length ? " Waagerechte: " + c.hlines.map((l) => `${l.label ?? ""}y=${l.y}${l.solid ? "" : " (gestrichelt)"}`).join("; ") : "") +
      (c.vlines?.length ? " Senkrechte: " + c.vlines.map((l) => `${l.label ?? ""}x=${l.x}${l.solid ? "" : " (gestrichelt)"}`).join("; ") : "") +
      (c.graphs?.length ? " Graphen: " + c.graphs.map((g) => g.fn).join("; ") : "") +
      (c.areas?.length ? " Flächen: " + c.areas.map((a) => `${a.label ? a.label + " " : ""}${a.fn}${a.g ? " bis " + a.g : " zur x-Achse"} von ${a.from} bis ${a.to}${a.sign && a.sign !== "auto" ? " (" + a.sign + ")" : ""}${a.color ? " [" + a.color + (a.plain ? ", nur getönt" : "") + "]" : ""}`).join("; ") : "") +
        (c.xTicks?.length ? " Achsenmarken: " + c.xTicks.map((t) => `${t.label}@${t.at}`).join(", ") : "") + (c.grid === false || c.yAxis === false || c.yNumbers === false ? ` (ohne ${[c.grid === false ? "Gitter" : "", c.yAxis === false ? "y-Achse" : c.yNumbers === false ? "y-Zahlen" : ""].filter(Boolean).join(", ")})` : "") +
      (c.draw?.length ? " Graph ziehen: " + c.draw.map((d) => `[[${d.label ?? d.kind} ${d.kind}${d.kind === "line" && d.throughOrigin ? " durch den Ursprung" : ""}${d.kind === "poly" ? ` (${d.linear ? "Streckenzug " + d.linear + ", " : ""}${d.xs ? "feste Stellen " + d.xs.map((x) => x ?? "frei").join("/") : (d.handles ?? 4) + " freie Punkte"}) ` : " "}${JSON.stringify(d.answer)}]]`).join(" ") : "") + coordExtrasText(c);
    case "crossnumber": return "Kreuzzahl:\n" + c.cells.map((row) => "  " + row.map((cell) => cell === null ? "■" : typeof cell === "string" ? cell : cell.gap === "select" ? `{${cell.options.map((o, i) => o + (i === cell.answer ? "*" : "")).join("|")}}` : `[${cell.answer}]`).join(" ")).join("\n") +
      (c.across?.length ? "\n  Waagerecht: " + c.across.join("; ") : "") + (c.down?.length ? "\n  Senkrecht: " + c.down.join("; ") : "");
    case "pie": return `Kreisdiagramm ${c.title ?? ""}: ` + (c.draw ? `Einstellen [[${parts(c.labels, c.draw.answer)} (Grad)]]` : parts(c.labels, c.values));
    case "strip": return `Streifendiagramm ${c.title ?? ""}: ` + (c.draw ? `Einstellen [[${parts(c.labels, c.draw.answer)} (%)]]` : parts(c.labels, c.values));
    case "clock": return `Uhr ${c.h}:${String(c.m).padStart(2, "0")}`;
    case "wheel": return "Glücksrad: " + c.sectors.map((sec) => `${sec.label ?? ""}(${sec.color}${sec.weight ? ", Anteil " + sec.weight : ""})`).join(" ") + (c.showAngles ? " – Winkel angeschrieben" : "");
    case "balance": { const pan = (p: { boxes?: number; weights?: (number | string)[] }) => [p.boxes ? `${p.boxes}×${c.boxLabel ?? "x"}` : "", ...(p.weights ?? []).map(String)].filter(Boolean).join(" + ") || "leer"; return `Waage: ${pan(c.left)} | ${pan(c.right)}${c.tilt && c.tilt !== "level" ? ` (neigt nach ${c.tilt === "left" ? "links" : "rechts"})` : ""}`; }
    case "share": return shareText(c);
    case "column": return (c.verfahren || c.build ? `Rechengitter (${[c.verfahren, c.build ? "Aufbau" : ""].filter(Boolean).join(", ")}):\n` : "") + c.rows.map((row) => `${(row.op ?? " ").padStart(2)} ${row.carry ? "ü " : "  "}` + row.cells.map((cell, k) => (cell === null ? " " : typeof cell === "string" ? cell + (row.strike?.includes(k) ? "\u0336" : "") : num(cell))).join(" ")).join("\n") +
      (c.entry?.length ? `\n   Reihenfolge: ${c.entry.map(([r, k]) => `${r}/${k}`).join(" ")}` : "");
    case "lattice": {
      const cell = (x: string | NumberGap | null | undefined) => (x === null || x === undefined || x === "" ? "·" : typeof x === "string" ? x : num(x));
      return `Gittermethode ${c.a} · ${c.b}${c.verfahren ? ` (${c.verfahren})` : ""}:\n` +
        c.cells.map((row, i) => `  Zeile ${String(c.b)[i] ?? i + 1}: ` + row.map((box) => `${cell(box.tens)}/${cell(box.ones)}`).join("  ")).join("\n") +
        (c.carries?.some((x) => x !== null && x !== "") ? `\n  Überträge (Diagonale von rechts unten): ${c.carries.map(cell).join(" ")}` : "") +
        `\n  Ergebnis (Diagonale von rechts unten): ${c.diag.map(cell).join(" ")}` + (c.entry?.length ? `\n  Reihenfolge: ${c.entry.map(([a, k]) => `${a}/${k}`).join(" ")}` : "");
    }
    case "choice": return (c.free ? "Wahl ohne Wertung: " : c.multiple ? "Mehrfachwahl: " : "Wahl: ") + c.options.map((o, i) => (c.answer.includes(i) ? `[${o}]*` : `[${o}]`)).join(" ") + cardsText(c.options, c.cards, content);
    case "sort": return `Sortieren (${c.direction}): ${c.items.join(" · ")}  → [[${c.answer.map((i) => c.items[i]).join(" · ")}]]` + (c.cards?.length ? "\n" + c.cards.map((card, i) => `    Karte „${c.items[i]}“: ${content(card)}`).join("\n") : "") + (c.groups?.length ? ` (beliebig untereinander: ${c.groups.map((g) => g.map((i) => c.items[i]).join(" / ")).join("; ")})` : "");
    case "match":
      if (c.layout === "nested") return "Mengendiagramm (innen → außen " + c.right.join(" ⊂ ") + "): " + c.right.map((r, k) => `${r}: [[${c.left.filter((_, i) => c.answer[i] === k).join(", ") || "–"}]]`).join(" | ");
      return "Zuordnen: " + c.left.map((l, i) => `${l} → [[${c.right[c.answer[i]]}]]`).join("; ") + cardsText(c.right, c.rightCards, content);
    case "tree": { const out: string[] = [`Baum${c.root ? " (" + c.root + ")" : ""}${c.endHead ? " [" + c.endHead + "]" : ""}${c.pick ? " Pfade antippen: " + JSON.stringify(c.pick.answer) + (c.pick.mistakes?.length ? " Hinweise: " + c.pick.mistakes.map((m) => m.option + ": " + m.message).join(" / ") : "") : ""}`]; let leaf = 0;
      const w = (bs: TreeBranch[], d: number) => { for (const b of bs) { const isLeaf = !b.children?.length && !b.more; out.push("  ".repeat(d) + (b.more ? "…" : `-${b.p ? "(" + line(b.p) + ")" : ""}-> ${line(b.label)}`) + (b.end ? "   | " + line(b.end) : "") + (isLeaf ? `   #${leaf++}` : "")); if (b.children) w(b.children, d + 1); } };
      w(c.children, 1); return out.join("\n"); }
    case "fourfold": { const sum = c.sumLabel ?? "Summe"; return "Vierfeldertafel" + (c.total ? ` (gesamt ${c.total})` : "") + ":\n" + [`| ${textWithMath(c.corner ?? "")} | ${[...c.colHeads, sum].map(textWithMath).join(" | ")} |`, ...c.cells.map((row, r) => `| ${textWithMath([...c.rowHeads, sum][r] ?? "")} | ${row.map(line).join(" | ")} |`)].join("\n"); }
    case "eqchain": return `Umformungskette (${{ choose: "Befehl wählen", op: "Befehl tippen", line: "Befehl und Zeile tippen" }[c.input]}): ${c.start}  → [[${chainAnswerText(c)}]]\n` + chainPlain(c, chainSolution(c)).map((l) => "    " + l).join("\n");
    case "opchain": {
      const n = c.ops.length;
      const forward = [c.v, ...c.ops.flatMap((o, j) => [`→ ${chainOpText(o.op, o.n)} →`, j === n - 1 ? String(c.values[n]).replace("-", "−") : "☐"])].join(" ");
      const back = [String(c.values[n]).replace("-", "−")];
      for (let j = n - 1; j >= 0; j--) {
        const gap = c.back[j];
        back.push(`← ${!gap ? chainOpText(CHAIN_INV[c.ops[j].op], c.ops[j].n) : gap.gap === "select" ? inline(gap) : `[[Umkehrung ${gap.answer}${gap.mistakes?.length ? ` (Hinweise zu ${gap.mistakes.length} Verwechslungen)` : ""}]]`} ←`, num(c.fields[j]));
      }
      return `Rechenkette (${c.back.some((gap) => gap?.gap === "select") ? "Kärtchen wählen/ziehen" : c.back.some((gap) => gap) ? "Umkehrung tippen" : "Umkehrungen vorgegeben"}): vorwärts ${forward}\n        rückwärts (von rechts) ${back.join(" ")}`;
    }
    case "flow": return "Energiefluss: " + flowText(c, {
      select: (gap) => inline(gap),
      multi: (gap) => `{${gap.options.map((o, i) => o + (gap.answer.includes(i) ? "*" : "")).join("|")}} (Mehrfachwahl)`,
      wrong: (gap) => `[[${gap.answer.map((i) => gap.options[i]).join("; ")}]] aus {${gap.options.join(" | ")}}`,
    }) + (c.animate ? ` (Animation: ${c.animate})` : "");
    case "solset": return `Lösungsmenge${c.pairs ? " (Paare)" : ""}${c.fields ? ` ${c.fields} Felder` : ""}${c.accept ? ` frei wählbar mit ${c.accept}` : ""}: [[${JSON.stringify(c.answer)}]]${c.lineForm ? " (Geradenform)" : ""}`;
    case "sketch": return sketchText(c);
    case "coord3": return `Räumliches Koordinatensystem (Schrägbild)` + (c.points?.length ? " Punkte: " + c.points.map((p) => `${p.label ?? "·"}(${p.at.join("|")})`).join(" ") : "") + (c.segments?.length ? " Strecken: " + c.segments.map((s) => `${s.label ?? ""}(${s.from.join("|")})–(${s.to.join("|")})${s.arrow ? " Pfeil" : ""}`).join("; ") : "") + (c.vectors?.length ? " Vektoren: " + c.vectors.map((v) => `${v.label ?? ""}(${v.v.join("|")})ᵀ`).join("; ") : "") + (c.lines?.length ? " Geraden: " + c.lines.map((l) => `${l.label ?? ""} p(${l.p.join("|")}) u(${l.u.join("|")})`).join("; ") : "") + (c.planes?.length ? ` Ebenenstücke: ${c.planes.length}` : "") + (solid3Text(c) ? ". " + solid3Text(c) : "") + (c.rotatable ? " (zusätzlich drehbar in 3D)" : "");
    case "solid3d": return solid3Text(c);
    case "constr": return constrText(c);
    case "unitcircle": return `Einheitskreis${c.angle !== undefined ? ` Punkt bei ${c.angle}°` : ""}${c.point ? ` – Punkt ziehen [[${c.point.answer}°]]` : ""}${c.show?.length ? " zeigt " + c.show.join(", ") : ""}` + unitExtrasText(c);
    case "figrow": return figRowText(c, content);
    case "object": return objectText(c);
    case "hist": {
      const classes = c.edges.slice(0, -1).map((e, i) => `[${e}; ${c.edges[i + 1]}[`);
      const cells = classes.map((k, i) => `${k} ${c.draw ? (c.draw.fixed?.[i] != null ? `${c.draw.fixed[i]} (fest)` : `[[${c.draw.answer[i]}]]`) : c.gaps?.some((g) => g.cls === i) ? "[[Lücke]]" : c.heights?.[i] ?? "?"}`);
      return `Histogramm (${c.yLabel ?? "Häufigkeitsdichte"}, y 0…${c.yMax} je ${c.yStep}${c.xLabel ? ", x: " + c.xLabel : ""}): ${cells.join(" | ")}${c.draw ? " – Säulen ziehen" : ""}${c.marks?.length ? "; Markierungen: " + c.marks.map((m) => `${m.label ?? ""}@${m.x}`).join(", ") : ""}`;
    }
    case "chance": return chanceText(c);
    case "dist": return distText(c);
    case "arrowdiag": return arrowDiagText(c);
    case "konten": return kontenText(c, (answer) => `[[${answer}]]`);
    case "kaestchen": return kaestchenStripText(c, (answer) => `[[${answer}]]`);
    case "kettenbau": return kettenbauText(c, (answer) => `[[${answer}]]`);
    case "groesse": return groesseText(c, (answer) => `[[${answer}]]`);
    case "umstellen": return umstellenText(c, (answer) => `[[${answer}]]`);
    case "skala": return skalaText(c, (answer) => `[[${answer}]]`);
    case "sim": return simText(c);
    case "kraftpfeile": return kraftText(c, (answer) => `[[${answer}]]`);
    case "zeiger": return zeigerText(c, (answer) => `[[${answer}]]`);
    case "feldlinien": return feldText(c, (answer) => `[[${answer}]]`);
    case "dreifinger": return dreifingerText(c, (answer) => `[[${answer}]]`);
    case "magnete": return magnetText(c.draw, c.magnete, (answer) => `[[${answer}]]`);
    case "schatten": return schattenText(c.szene, c.draw, (answer) => `[[${answer}]]`);
    case "mond": return mondText(c, (answer) => `[[${answer}]]`);
    case "elektronenkreis": return elektronenkreisText(c, (answer) => `[[${answer}]]`);
    case "ladung": return ladungText(c, (answer) => `[[${answer}]]`);
    case "sankey": return sankeyText(c, (answer) => `[[${answer}]]`);
    case "typenschild": return typenschildText(c);
    case "optikbank": return optikbankText(c, (answer) => `[[${answer}]]`);
    case "elektromagnet": return elektromagnetText(c, (answer) => `[[${answer}]]`);
    case "strombild": return strombildText(c);
    case "lampen": return `Lampenrätsel (${c.ansicht}): ${netzText(c.netz)}`;
    case "optikbild": return `Optik-Bild: ${optikbildText(c)}`;
    case "magnetszene": return magnetszeneText(c);
    case "schaltplan": return schaltText(c, (answer) => `[[${answer}]]`);
    case "strahlengang": return strahlText(c, (answer) => `[[${answer}]]`);
    case "bewegung": return bewegungText(c);
    case "freitext": return freitextText(c.draw, (answer) => `[[${answer}]]`);
    case "kisatz": return kisatzText(c.draw, (answer) => `[[${answer}]]`);
    case "boxplot": {
      const five = (s: { min: number; q1: number; median: number; q3: number; max: number; outliers?: number[] }) => `${s.min} | ${s.q1} | ${s.median} | ${s.q3} | ${s.max}${s.outliers?.length ? " (Ausreißer " + s.outliers.join(", ") + ")" : ""}`;
      return `Boxplot (Achse ${c.axis.min}…${c.axis.max} je ${c.axis.step}${c.axis.label ? ", " + c.axis.label : ""})` + (c.plots ?? []).map((p) => `\n  ${p.label ?? "Boxplot"}: ${five(p)}`).join("") + (c.draw ? `\n  ${c.draw.label ?? "Zeichnen"} – Marken ziehen [[${five({ ...c.draw.answer, outliers: c.draw.outliers })}]]` : "");
    }
    default: return `(${(c as { t: string }).t})`;
  }
}

function dump(task: Task, seed: number) {
  const out = [`--- ${task.blockId} · Stufe ${task.level} · Seed ${seed}${task.context ? ` · ${task.context}` : ""}`];
  for (const c of task.intro ?? []) out.push(content(c));
  task.steps.forEach((step, i) => {
    out.push(`${task.steps.length > 1 ? `Schritt ${i + 1}: ` : ""}» ${textWithMath(step.instruction)}`);
    for (const c of step.content) out.push(content(c));
    out.push(`  Tipp: ${textWithMath(step.hint)}`);
    out.push(`  Weg: ${textWithMath(step.explanation)}`);
    if (step.worked?.length) {
      out.push("  Lösungsweg:");
      step.worked.forEach((line, n) => {
        out.push(`    ${n + 1}. ${line.title ? `[${textWithMath(line.title)}] ` : ""}${textWithMath(line.text)}`);
        for (const c of line.calc ?? []) out.push(`       = ${textWithMath(c)}`);
        if (line.math) out.push(mathToText(line.math).split("\n").map((l) => "       ≡ " + l).join("\n"));
        for (const c of line.show ?? []) out.push(content(c).split("\n").map((l) => "       " + l).join("\n"));
      });
    }
    // erwartete Fehler (alle mistakes-Listen im Schritt), mit „Warum?“-Erklärung
    const found: string[] = [];
    const walk = (node: unknown) => {
      if (Array.isArray(node)) { node.forEach(walk); return; }
      if (!node || typeof node !== "object") return;
      const obj = node as Record<string, unknown>;
      if (Array.isArray(obj.mistakes)) for (const m of obj.mistakes as Record<string, unknown>[]) {
        const what = "value" in m ? String(m.value).replace(".", ",") : "option" in m ? `Option ${String(m.option)}${Array.isArray(obj.options) ? " „" + String((obj.options as string[])[m.option as number]) + "“" : ""}`
          : "term" in m ? `„${String(m.term)}“` : "at" in m ? `Punkt (${String(m.at)})` : "count" in m ? `${String(m.count)} Kästchen` : "left" in m ? `Paar ${String(m.left)}→${String(m.right)}` : "order" in m && Array.isArray(obj.items) ? `Reihenfolge ${(m.order as number[]).map((i) => (obj.items as string[])[i]).join(" · ")}` : "?";
        const extra = [
          m.tag ? `        Stichwort: ${String(m.tag)}` : "",
          m.why ? `        Warum: ${String(m.why)}` : "",
          m.rule ? `        Regel: ${String(m.rule)}` : "",
          m.next ? `        Weiter: ${String(m.next)}` : "",
          Array.isArray(m.nextShow) ? (m.nextShow as Content[]).map((c) => content(c).split("\n").map((l) => "        Bild: " + l).join("\n")).join("\n") : "",
          m.short !== undefined || m.row !== undefined ? `        Lösungsweg${m.row !== undefined ? ` Zeile ${Number(m.row) + 1}` : " (ohne Zeile)"}: ${m.short !== undefined ? String(m.short) : "(ohne short)"}` : "",
        ].filter(Boolean);
        found.push(textWithMath(`    ✗ ${what}${m.remark ? " (Anmerkung)" : ""}: ${String(m.message)}${extra.length ? "\n" + extra.join("\n") : ""}`));
      }
      for (const [key, value] of Object.entries(obj)) if (key !== "mistakes" && key !== "worked") walk(value);
    };
    walk(step.content);
    if (found.length) out.push(`  Erwartete Fehler (${found.length}):`, ...found);
  });
  console.log(out.join("\n"));
}

for (const def of defs) {
  console.log(`\n=========== ${def.id}`);
  const levels = (levelArg ? [Number(levelArg) as Level] : def.levels).filter((level) => def.levels.includes(level));
  for (const level of levels) for (let s = 1; s <= count; s++) {
    const task = generateTask(def, level, createRng(level * 1000 + s));
    dump(task, level * 1000 + s);
    if (svgDir) {
      const { exportSvgs } = await import("./svg-export");
      const files = await exportSvgs(task, svgDir, `${def.id}-L${level}-s${level * 1000 + s}`);
      if (files.length) console.log(`  SVG: ${files.join(", ")}`);
    }
  }
}
