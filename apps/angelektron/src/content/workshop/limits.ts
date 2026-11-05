// Harte Grenzen für Maße der Darstellungen: wer sie überschreitet, hängt Vorschau und Prüflauf (Schleifen über Millionen
// Markierungen/Kästchen). Gilt für die fertig eingesetzte Darstellung (nach dem Ziehen der Zufallswerte), nicht für die Vorlage.

import { shareProblems } from "@schule/luecken/src/content/share";

/** Höchstzahl der Markierungen (Striche) einer Skala: Zahlenstrahl, Säulenachse, Boxplot, Histogramm */
export const MAX_SCALE_MARKS = 200;
/** Höchstzahl der Kästchen je Richtung (Kästchenpapier, Koordinatensystem) */
export const MAX_GRID_CELLS = 40;
/** Höchstzahl der Rasterfelder je Richtung einer Figur (eingebaute Konstruktionsfiguren sind bis 49 breit) */
export const MAX_FIGURE_CELLS = 80;

/** Grenzen, mit denen die Prüfung arbeitet: streng für die Werkstatt, großzügig als Absicherung vor dem Zeichnen */
export interface Limits { marks: number; cells: number; figure: number; /** Tabellenzeilen */ rows: number; /** Elemente und Beschriftungen einer Figur bzw. eines Koordinatensystems */ items: number }
export const MAX_TABLE_ROWS = 200;
export const MAX_FIGURE_ITEMS = 300;
/** Höchstzahl der Kugeln einer Urne */
const MAX_BALLS = 300;
export const STRICT_LIMITS: Limits = { marks: MAX_SCALE_MARKS, cells: MAX_GRID_CELLS, figure: MAX_FIGURE_CELLS, rows: MAX_TABLE_ROWS, items: MAX_FIGURE_ITEMS };
export const DRAW_LIMITS: Limits = { marks: 400, cells: 400, figure: 400, rows: 1000, items: 1500 };

const num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const bad = (v: unknown) => v !== undefined && !num(v);

/** Skala von `from` bis `to` in Schritten `step`: Schrittweite > 0 und höchstens MAX_SCALE_MARKS Markierungen */
function scaleProblem(what: string, field: string, from: unknown, to: unknown, step: unknown, max = MAX_SCALE_MARKS): string | null {
  if (!num(from) || !num(to) || !num(step)) return `${what}: Anfang, Ende und Schrittweite (${field}) müssen endliche Zahlen sein`;
  if (!(step > 0)) return `${what}: Die Schrittweite (${field}) muss größer als 0 sein, nicht ${step}`;
  const marks = Math.abs(to - from) / step;
  if (marks > max) return `${what}: ${Math.round(marks).toLocaleString("de-DE")} Markierungen sind zu viele (höchstens ${max}) – Schrittweite (${field}) größer wählen oder den Bereich verkleinern`;
  return null;
}

/** Kästchen je Richtung */
function cellsProblem(what: string, value: unknown, label: string, max = MAX_GRID_CELLS): string | null {
  if (!num(value)) return `${what}: ${label} muss eine endliche Zahl sein`;
  if (value > max) return `${what}: ${label} ${value} ist zu groß (höchstens ${max} Kästchen je Richtung)`;
  return null;
}

/**
 * Prüft EINE fertig eingesetzte Darstellung (Objekt mit `t`) auf unzumutbare Maße. Gibt die Meldung zurück oder null.
 * Die Vorschau ruft das vor dem Zeichnen auf und zeichnet bei einer Meldung nicht; der Prüflauf meldet es als Fehler.
 */
export function renderLimitsProblem(node: unknown): string | null {
  return limitsProblem(node, STRICT_LIMITS);
}

/** Wie renderLimitsProblem, mit wählbaren Grenzen (die Werkstatt streng, drawGuard.ts großzügig – eine Logik für beide) */
export function limitsProblem(node: unknown, lim: Limits): string | null {
  if (!node || typeof node !== "object" || Array.isArray(node)) return null;
  const n = node as Record<string, any>;
  switch (n.t) {
    case "numberline": {
      const line = n.line;
      if (!line || typeof line !== "object") return null;
      const p = scaleProblem("Zahlenstrahl", "line.step", line.start, line.end, line.step, lim.marks);
      if (p) return p;
      if (n.scale2 && typeof n.scale2 === "object") return scaleProblem("Zahlenstrahl (zweite Skala)", "scale2.step", n.scale2.start, n.scale2.end, n.scale2.step, lim.marks);
      if (Array.isArray(n.rows) && (n.rows.length > 8 || n.rows.some((r: any) => Array.isArray(r?.values) && r.values.length > lim.marks))) return `Zahlenstrahl: höchstens 8 Reihen mit je ${lim.marks} Punkten`;
      return null;
    }
    case "grid":
      return cellsProblem("Kästchenpapier", n.cols, "Die Spaltenzahl (cols)", lim.cells) ?? cellsProblem("Kästchenpapier", n.rows, "Die Zeilenzahl (rows)", lim.cells);
    case "table":
    {
      if (!Array.isArray(n.rows)) return null;
      if (n.rows.length > lim.rows) return `Tabelle: ${n.rows.length.toLocaleString("de-DE")} Zeilen sind zu viele (höchstens ${lim.rows}) – die Darstellung würde die Seite lahmlegen; weniger Zeilen verwenden`;
      // auch die Breite: 200 Zeilen × 100 Spalten luden den Editor ~9 s
      const cols = Math.max(Array.isArray(n.head) ? n.head.length : 0, ...n.rows.map((row: unknown) => (Array.isArray(row) ? row.length : 0)));
      // Kopfzeile zählt als Zeile mit (eine Tabelle nur aus Kopf hatte sonst 0 Zellen)
      const cells = (n.rows.length + (Array.isArray(n.head) && n.head.length ? 1 : 0)) * cols;
      return cells > lim.rows * 10 ? `Tabelle: ${cells.toLocaleString("de-DE")} Zellen sind zu viele (höchstens ${(lim.rows * 10).toLocaleString("de-DE")}) – weniger Zeilen oder Spalten verwenden` : null;
    }
    case "figure":
      if (Array.isArray(n.items) && n.items.length > lim.items) return `Figur: ${n.items.length.toLocaleString("de-DE")} Elemente sind zu viele (höchstens ${lim.items}) – weniger Elemente verwenden`;
      return cellsProblem("Figur", n.width, "Die Breite (width)", lim.figure) ?? cellsProblem("Figur", n.height, "Die Höhe (height)", lim.figure);
    case "sketch":
      if (Array.isArray(n.items) && n.items.length > lim.items) return `Sachskizze: ${n.items.length.toLocaleString("de-DE")} Elemente sind zu viele (höchstens ${lim.items}) – weniger Elemente verwenden`;
      return !num(n.width) || !num(n.height) || !(n.width > 0) || !(n.height > 0) ? "Sachskizze: width und height müssen Zahlen größer als 0 sein" : null;
    case "coord": {
      const labels = ["points", "labelGaps", "hlines", "vlines", "graphs", "lines", "polygons", "circles", "slopes", "draw", "areas", "xTicks"].reduce((sum, k) => sum + (Array.isArray(n[k]) ? n[k].length : 0), 0);
      if (labels > lim.items) return `Koordinatensystem: ${labels.toLocaleString("de-DE")} Punkte, Linien und Beschriftungen sind zu viele (höchstens ${lim.items})`;
      if (!num(n.xMax) || !num(n.yMax) || bad(n.xMin) || bad(n.yMin) || bad(n.xStep) || bad(n.yStep)) return "Koordinatensystem: Bereich und Schrittweiten müssen endliche Zahlen sein";
      const xMin = n.xMin ?? 0, yMin = n.yMin ?? 0, xStep = n.xStep ?? 1, yStep = n.yStep ?? 1;
      if (!(xStep > 0)) return `Koordinatensystem: Die Schrittweite der x-Achse (xStep) muss größer als 0 sein, nicht ${xStep}`;
      if (!(yStep > 0)) return `Koordinatensystem: Die Schrittweite der y-Achse (yStep) muss größer als 0 sein, nicht ${yStep}`;
      if ((n.xMax - xMin) / xStep > lim.cells || (n.yMax - yMin) / yStep > lim.cells) return `Koordinatensystem: mehr als ${lim.cells} Kästchen je Achse – Schrittweite (xStep/yStep) größer wählen oder den Bereich verkleinern`;
      return null;
    }
    case "share":
      try { return shareProblems(n as never)[0] ?? null; } catch { return "Anteilmodell: Angaben unvollständig"; }
    case "solid3d": case "coord3": {
      // 3D-Baustein: Körper, Würfel, Scheiben und Netzflächen begrenzen (jede Fläche kostet Zeichen- und Rechenzeit)
      const parts = Array.isArray(n.parts) ? n.parts : [];
      if (parts.length > 24) return `3D-Zeichnung: ${parts.length} Körper sind zu viele (höchstens 24)`;
      for (const p of parts) {
        if (!p || typeof p !== "object") continue;
        if (p.shape === "cubes" && Array.isArray(p.cells) && p.cells.length > 400) return `3D-Zeichnung: ${p.cells.length} Würfel sind zu viele (höchstens 400)`;
        if (p.shape === "net" && Array.isArray(p.faces) && p.faces.length > 60) return `3D-Zeichnung: ${p.faces.length} Netzflächen sind zu viele (höchstens 60)`;
        if (p.shape === "revolve" && p.discs && num(p.discs.n) && p.discs.n > 40) return "3D-Zeichnung: höchstens 40 Zylinderscheiben";
        if (p.shape === "sphere" && p.globe && num(p.globe.grid) && p.globe.grid < 5) return "3D-Zeichnung: Gradnetz feiner als 5° ist zu dicht";
      }
      const elems = ["points", "segments", "vectors", "lines", "planes", "cuts", "rights", "angles", "spheres", "dims"].reduce((sum, k) => sum + (Array.isArray(n[k]) ? n[k].length : 0), 0);
      return elems > lim.items ? `3D-Zeichnung: ${elems.toLocaleString("de-DE")} Elemente sind zu viele (höchstens ${lim.items})` : null;
    }
    case "bars":
      return scaleProblem("Säulen", "axisStep", 0, n.max, n.axisStep, lim.marks);
    case "hist":
      return scaleProblem("Histogramm", "yStep", 0, n.yMax, n.yStep, lim.marks);
    case "chance": {
      if (!Array.isArray(n.devices)) return null;
      if (n.devices.length > 12) return `Zufallsgeräte: ${n.devices.length} Geräte sind zu viele (höchstens 12)`;
      for (const d of n.devices) {
        if (!d || typeof d !== "object") continue;
        if (d.k === "urn" && Array.isArray(d.balls)) { const sum = d.balls.reduce((a: number, b: any) => a + (num(b?.n) ? b.n : 0), 0); if (sum > MAX_BALLS) return `Urne: ${sum.toLocaleString("de-DE")} Kugeln sind zu viele (höchstens ${MAX_BALLS})`; }
        if (d.k === "slots" && (!num(d.n) || d.n > 40)) return "Plätze: n muss eine Zahl bis 40 sein";
        if (d.k === "cards" && Array.isArray(d.faces) && d.faces.length > 30) return "Karten: höchstens 30 aufgedeckte Karten";
        if (d.k === "outcomes" && (!Array.isArray(d.rows) || !Array.isArray(d.cols) || d.rows.length > 20 || d.cols.length > 20)) return "Ergebnisraster: höchstens 20 × 20 Felder";
      }
      return null;
    }
    case "dist": {
      if (!Array.isArray(n.series) || n.series.length > 3) return "Verteilung: höchstens 3 Reihen";
      for (const s of n.series) {
        if (s?.binom && (!num(s.binom.n) || s.binom.n < 0 || s.binom.n > 5000)) return "Verteilung: n der Binomialverteilung muss eine Zahl von 0 bis 5000 sein";
        if (Array.isArray(s?.values) && s.values.length > 400) return "Verteilung: höchstens 400 Werte";
      }
      if ((n.from !== undefined && !num(n.from)) || (n.to !== undefined && !num(n.to))) return "Verteilung: from und to müssen Zahlen sein";
      if (num(n.from) && num(n.to) && n.to - n.from > 400) return "Verteilung: mehr als 400 Säulen sind zu viele (from…to verkleinern)";
      return null;
    }
    case "arrowdiag":
      return Array.isArray(n.left) && Array.isArray(n.right) && (n.left.length > 30 || n.right.length > 30) ? "Pfeildiagramm: höchstens 30 Elemente je Menge" : Array.isArray(n.arrows) && n.arrows.length > 300 ? "Pfeildiagramm: höchstens 300 Pfeile" : null;
    case "flow": {
      if (!Array.isArray(n.chain)) return null;
      if (n.chain.length > 21) return `Energieflussdiagramm: ${n.chain.length} Glieder sind zu viele (höchstens 21)`;
      const last = n.chain[n.chain.length - 1];
      if (Array.isArray(last) && last.length > 4) return "Energieflussdiagramm: höchstens 4 Ausgänge am Ende";
      for (const link of n.chain) if (link && typeof link === "object" && !Array.isArray(link) && Array.isArray(link.env) && link.env.length > 5) return "Energieflussdiagramm: höchstens 5 Energiearten an die Umgebung je Kästchen";
      return null;
    }
    case "konten": {
      if (!Array.isArray(n.stellen)) return null;
      if (n.stellen.length > 12) return `Energiekonten: ${n.stellen.length} Stellen sind zu viele (höchstens 12)`;
      if (![8, 10, 15].includes(n.scale)) return "Energiekonten: scale muss 8, 10 oder 15 sein";
      return null;
    }
    case "kaestchen": {
      const count = n.draw?.n ?? n.n ?? (Array.isArray(n.cells) ? n.cells.length : 0);
      return !num(count) || count < 1 || count > 100 ? "Kästchenstreifen: die Zahl der Kästchen muss zwischen 1 und 100 liegen" : null;
    }
    case "boxplot":
      return n.axis && typeof n.axis === "object" ? scaleProblem("Boxplot", "axis.step", n.axis.min, n.axis.max, n.axis.step, lim.marks) : null;
    default:
      return null;
  }
}

/** Maß-Meldungen einer ganzen Aufgabe: step = Schritt (ab 0) oder -1 für die Situation */
export function taskLimitProblems(task: unknown): { step: number; message: string }[] {
  const out: { step: number; message: string }[] = [];
  const walk = (value: unknown, step: number, depth: number) => {
    if (depth > 12 || !value || typeof value !== "object") return;
    if (Array.isArray(value)) { for (const v of value) walk(v, step, depth + 1); return; }
    const p = renderLimitsProblem(value);
    if (p) { if (!out.some((o) => o.step === step && o.message === p)) out.push({ step, message: p }); return; }
    for (const v of Object.values(value)) walk(v, step, depth + 1);
  };
  const t = task as { intro?: unknown; steps?: unknown[] } | null;
  if (!t || typeof t !== "object") return out;
  walk(t.intro, -1, 0);
  (t.steps ?? []).forEach((s, i) => walk(s, i, 0));
  return out;
}
