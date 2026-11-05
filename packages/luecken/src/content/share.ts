// Anteilmodell (t: "share"): Größe des Ganzen, Prüfung der Daten, Text für Vorlesen/Export. Ohne Oberfläche.
import type { Content, ShareWhole } from "@app/src/content/types";

type ShareNode = Extract<Content, { t: "share" }>;

const num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const EPS = 1e-9;

/** Kästchen-Modus: Rechteck mit cols und rows */
export const isCellGrid = (shape: string, whole: ShareWhole): boolean => shape === "rect" && !!whole.cols && !!whole.rows;

/** Größe des Ganzen in Einheiten (Kästchen im Raster, sonst total, parts, Summe der Abschnitte; sonst 1 = ungeteiltes Ganzes) */
export function wholeTotal(shape: string, whole: ShareWhole): number {
  if (isCellGrid(shape, whole)) return whole.cols! * whole.rows!;
  return whole.total ?? whole.parts ?? ((whole.segs ?? []).reduce((sum, seg) => sum + (Number.isFinite(seg?.n) ? seg.n : 0), 0) || 1);
}

/** Meldungen zu ungültigen Daten (leer = in Ordnung); abgesichert gegen kaputte Eingaben aus der Werkstatt */
export function shareProblems(node: ShareNode): string[] {
  const out: string[] = [];
  const add = (text: string) => { if (!out.includes(text)) out.push("share: " + text); };
  if (!["bar", "line", "circle", "rect"].includes(node.shape)) add(`shape „${String(node.shape)}“ unbekannt (bar, line, circle, rect)`);
  if (!Array.isArray(node.wholes) || !node.wholes.length) { add("wholes fehlt oder ist leer"); return out; }
  if (node.wholes.length > 12) add("höchstens 12 Ganze");
  if (node.recipients !== undefined && (!Array.isArray(node.recipients) || node.recipients.length < 1 || node.recipients.length > 8)) add("recipients: 1 bis 8 Namen");
  if (node.recipients && node.shape === "line") add("recipients nur bei bar, circle, rect");
  node.wholes.forEach((whole, w) => {
    const at = `Ganzes ${w + 1}: `;
    if (!whole || typeof whole !== "object") { add(at + "kein Objekt"); return; }
    if (whole.look !== undefined) {
      const round = ["pizza", "kuchen", "melone", "pfannkuchen"].includes(whole.look);
      const grid = isCellGrid(node.shape, whole);
      const fits = node.shape === "circle" ? round : node.shape === "rect" && (grid ? whole.look === "schoko" || whole.look === "lasagne" : whole.look === "beet");
      if (!fits) add(at + "Bild (look): Kreis mit pizza/kuchen/melone/pfannkuchen, Raster (cols/rows) mit schoko/lasagne oder Rechteck ohne Raster mit beet");
    }
    if (whole.hide !== undefined && !(isCellGrid(node.shape, whole) && (whole.hide === "rows" || whole.hide === "cols"))) add(at + "hide (rows/cols) nur beim Raster");
    if (whole.lookRest && !(node.shape === "circle" && whole.look && (whole.segs ?? []).length)) add(at + "lookRest nur beim Kreis mit look und Abschnitten");
    if (whole.parts !== undefined && !(Number.isInteger(whole.parts) && whole.parts >= 1 && whole.parts <= 60)) add(at + "parts muss eine ganze Zahl 1…60 sein");
    if (whole.cols !== undefined || whole.rows !== undefined) {
      if (node.shape !== "rect") add(at + "cols/rows nur bei rect");
      else if (!(Number.isInteger(whole.cols) && Number.isInteger(whole.rows) && whole.cols! >= 1 && whole.rows! >= 1 && whole.cols! <= 24 && whole.rows! <= 24)) add(at + "cols und rows: ganze Zahlen 1…24");
    }
    if (whole.total !== undefined && !(num(whole.total) && whole.total > 0)) add(at + "total muss > 0 sein");
    const total = wholeTotal(node.shape, whole);
    if (!(total > 0)) add(at + "Ganzes hat Größe 0 (total angeben)");
    const segs = Array.isArray(whole.segs) ? whole.segs : [];
    if (segs.length > 24) add(at + "segs: höchstens 24 Abschnitte");
    let sum = 0;
    for (const seg of segs) {
      if (!seg || !num(seg.n) || !(seg.n > 0)) { add(at + "Abschnitt mit n ≤ 0"); continue; }
      sum += seg.n;
      if (isCellGrid(node.shape, whole) && Math.abs(seg.n - Math.round(seg.n)) > EPS) add(at + "im Raster ganze Kästchen (n ganzzahlig)");
      if (seg.unitText !== undefined && !(whole.parts && !isCellGrid(node.shape, whole))) add(at + "unitText braucht parts (nicht im Raster)");
    }
    if (total > 0 && sum > total + EPS) add(at + `Abschnitte (${sum}) größer als das Ganze (${total})`);
    for (const band of whole.bands ?? []) {
      if (!isCellGrid(node.shape, whole)) { add(at + "bands nur bei rect mit cols und rows"); break; }
      const limit = band.dir === "col" ? whole.cols! : whole.rows!;
      const from = band.from ?? 0;
      if (!(Number.isInteger(band.n) && band.n >= 1 && Number.isInteger(from) && from >= 0 && from + band.n <= limit)) add(at + `band ${band.dir}: liegt nicht im Raster`);
    }
    for (const brace of whole.braces ?? []) {
      const from = brace.from ?? 0, to = brace.to ?? total;
      if (!(num(from) && num(to) && from >= 0 && to <= total + EPS && from < to)) add(at + "Klammer außerhalb des Ganzen");
      if (typeof brace.label !== "string") add(at + "Klammer ohne label");
    }
    for (const mark of whole.marks ?? []) if (!(num(mark.at) && mark.at >= 0 && mark.at <= total + EPS) || typeof mark.label !== "string") add(at + "Maßzahl außerhalb des Ganzen");
    if (node.shape === "circle" && (whole.braces?.length || whole.marks?.length)) add(at + "Klammern und Maßzahlen nicht beim Kreis");
  });
  return out;
}

const SHAPE_NAME: Record<string, string> = { bar: "Balken", line: "Strecke", circle: "Kreis", rect: "Rechteck" };
const g = (n: number) => String(Math.round(n * 1000) / 1000).replace(".", ",");

/** Kurzbeschreibung für Vorlesen (aria-label) und Text-Export (dump-tasks, MCP) – nur, was im Bild steht */
export function shareText(node: ShareNode): string {
  const wholes = Array.isArray(node.wholes) ? node.wholes : [];
  const lines = wholes.map((whole, w) => {
    const total = wholeTotal(node.shape, whole);
    const bits: string[] = [];
    bits.push(whole.parts ? `in ${whole.parts} Teile geteilt` : isCellGrid(node.shape, whole) ? `Raster ${whole.cols}×${whole.rows}` : "ungeteilt");
    if (whole.total !== undefined) bits.push(`Größe ${g(total)}`);
    const segs = (whole.segs ?? []).map((seg) => {
      const name = seg.label ?? seg.text ?? seg.unitText ?? seg.color ?? "Teil";
      return `${name}${seg.label && seg.text ? ` „${seg.text}“` : ""}${seg.unitText ? ` (je Teil „${seg.unitText}“)` : ""} ${g(seg.n)}${seg.open ? " (offen)" : ""}`;
    });
    if (segs.length) bits.push("Abschnitte: " + segs.join(", "));
    for (const band of whole.bands ?? []) bits.push(`${band.n} ${band.dir === "col" ? "Spalte(n)" : "Zeile(n)"} ab ${(band.from ?? 0) + 1} gefärbt`);
    for (const brace of whole.braces ?? []) bits.push(`Klammer „${brace.label}“${brace.from !== undefined || brace.to !== undefined ? ` (${g(brace.from ?? 0)}–${g(brace.to ?? total)})` : ""}`);
    if (whole.marks?.length) bits.push("Maßzahlen: " + whole.marks.map((m) => `${m.label}@${g(m.at)}`).join(", "));
    return `${whole.label ? `„${whole.label}“: ` : wholes.length > 1 ? `${w + 1}: ` : ""}${bits.join("; ")}`;
  });
  const to = node.recipients?.length ? ` – verteilt auf ${node.recipients.join(", ")}` : "";
  return `Anteilmodell (${SHAPE_NAME[node.shape] ?? node.shape})${node.title ? ` ${node.title}` : ""}${to}: ${lines.join(" | ")}`;
}
