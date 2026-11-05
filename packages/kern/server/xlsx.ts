// Kleiner XLSX-Schreiber ohne Abhängigkeiten (Office Open XML, ZIP mit zlib): Blätter mit festen Kopfzeilen/-spalten,
// Spaltenbreiten, verbundenen Zellen, Autofilter und einer festen Liste von Formaten (Farben der App). Öffnet in Excel,
// Numbers und LibreOffice. Texte als Inline-Strings; Formel-Anfänge sind kein Problem (wir schreiben nie Formeln).

import zlib from "node:zlib";
import { profil } from "../src/shared/profil.ts";

/** Formate (Index = Position in STYLES) */
export type XStyle =
  | "normal" | "title" | "subtitle" | "head" | "headRot" | "bold" | "muted" | "num" | "pct" | "section"
  | "sicher" | "weg" | "hilfe" | "offen" | "cellSicher" | "cellWeg" | "cellHilfe" | "cellOffen" | "warn";

export type XCell = string | number | null | { v: string | number | null; s?: XStyle };

export interface XSheet {
  name: string;
  /** Spaltenbreiten in Zeichen */
  widths?: number[];
  rows: XCell[][];
  /** Zeilenhöhen (Punkte) je Zeilenindex */
  heights?: Record<number, number>;
  /** feste Zeilen oben / Spalten links */
  freeze?: { rows: number; cols: number };
  /** Autofilter über einen Bereich, z. B. "A4:K20" */
  filter?: string;
  /** verbundene Bereiche, z. B. "B3:E3" */
  merges?: string[];
}

// Farben der App (src/styles.css)
const GREEN = "FF1F6F5A", SAND = "FFE2B448", CORAL = "FFD85A30", SOFT = "FFEEF1EF", MUTED = "FF5D6B6F", INK = "FF1D2B2F", GREEN_SOFT = "FFE2F3ED", SAND_SOFT = "FFFBF1D6", CORAL_SOFT = "FFFAECE7";

const FONTS = [
  `<font><sz val="11"/><color rgb="${INK}"/><name val="Arial"/></font>`, // 0 normal
  `<font><b/><sz val="16"/><color rgb="${GREEN}"/><name val="Arial"/></font>`, // 1 Titel
  `<font><sz val="11"/><color rgb="${MUTED}"/><name val="Arial"/></font>`, // 2 grau
  `<font><b/><sz val="11"/><color rgb="${INK}"/><name val="Arial"/></font>`, // 3 fett
  `<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Arial"/></font>`, // 4 fett weiß
  `<font><b/><sz val="10"/><color rgb="${MUTED}"/><name val="Arial"/></font>`, // 5 Kopf
  `<font><b/><sz val="12"/><color rgb="${GREEN}"/><name val="Arial"/></font>`, // 6 Abschnitt
  `<font><b/><sz val="11"/><color rgb="${CORAL}"/><name val="Arial"/></font>`, // 7 Warnung
];
const FILLS = [
  `<fill><patternFill patternType="none"/></fill>`,
  `<fill><patternFill patternType="gray125"/></fill>`,
  ...[GREEN, SAND, CORAL, SOFT, GREEN_SOFT, SAND_SOFT, CORAL_SOFT].map((c) => `<fill><patternFill patternType="solid"><fgColor rgb="${c}"/><bgColor indexed="64"/></patternFill></fill>`),
];
// Füllungen: 2 grün, 3 sand, 4 koralle, 5 grau, 6 grün hell, 7 sand hell, 8 koralle hell
const BORDERS = [
  `<border><left/><right/><top/><bottom/><diagonal/></border>`,
  `<border><left/><right/><top/><bottom style="thin"><color rgb="FFC3CCC8"/></bottom><diagonal/></border>`,
  `<border><left style="thin"><color rgb="FFFFFFFF"/></left><right style="thin"><color rgb="FFFFFFFF"/></right><top style="thin"><color rgb="FFFFFFFF"/></top><bottom style="thin"><color rgb="FFFFFFFF"/></bottom><diagonal/></border>`,
];

const center = `<alignment horizontal="center" vertical="center"/>`;
const STYLES: Record<XStyle, string> = {
  normal: `<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="center"/></xf>`,
  title: `<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>`,
  subtitle: `<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>`,
  head: `<xf numFmtId="0" fontId="5" fillId="5" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="bottom" wrapText="1"/></xf>`,
  headRot: `<xf numFmtId="0" fontId="5" fillId="5" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="bottom" textRotation="90" wrapText="1"/></xf>`,
  bold: `<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="center"/></xf>`,
  muted: `<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>`,
  num: `<xf numFmtId="1" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1">${center}</xf>`,
  pct: `<xf numFmtId="9" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1">${center}</xf>`,
  section: `<xf numFmtId="0" fontId="6" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1"/>`,
  sicher: `<xf numFmtId="0" fontId="4" fillId="2" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">${center}</xf>`,
  weg: `<xf numFmtId="0" fontId="3" fillId="3" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">${center}</xf>`,
  hilfe: `<xf numFmtId="0" fontId="4" fillId="4" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">${center}</xf>`,
  offen: `<xf numFmtId="0" fontId="2" fillId="5" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">${center}</xf>`,
  cellSicher: `<xf numFmtId="0" fontId="3" fillId="6" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">${center}</xf>`,
  cellWeg: `<xf numFmtId="0" fontId="0" fillId="7" borderId="2" xfId="0" applyFill="1" applyBorder="1" applyAlignment="1">${center}</xf>`,
  cellHilfe: `<xf numFmtId="0" fontId="7" fillId="8" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">${center}</xf>`,
  cellOffen: `<xf numFmtId="0" fontId="2" fillId="0" borderId="2" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1">${center}</xf>`,
  warn: `<xf numFmtId="0" fontId="7" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="center"/></xf>`,
};
const STYLE_ORDER = Object.keys(STYLES) as XStyle[];

const esc = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
  // Steuerzeichen sind in XML 1.0 verboten
  .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");

/** Spaltenbuchstaben: 0 → A, 26 → AA */
export function colName(index: number): string {
  let n = index + 1, out = "";
  while (n > 0) { const r = (n - 1) % 26; out = String.fromCharCode(65 + r) + out; n = Math.floor((n - 1) / 26); }
  return out;
}

/** Blattname: höchstens 31 Zeichen, ohne : \ / ? * [ ] */
export const sheetName = (text: string) => text.replace(/[:\\/?*[\]]/g, " ").slice(0, 31).trim() || "Blatt";

function sheetXml(sheet: XSheet): string {
  const rows = sheet.rows.map((row, r) => {
    const cells = row.map((cell, c) => {
      if (cell === null || cell === undefined) return "";
      const { v, s } = typeof cell === "object" ? cell : { v: cell, s: undefined };
      const ref = colName(c) + (r + 1);
      const style = s ? ` s="${STYLE_ORDER.indexOf(s)}"` : "";
      if (v === null || v === undefined || v === "") return s ? `<c r="${ref}"${style}/>` : "";
      if (typeof v === "number" && Number.isFinite(v)) return `<c r="${ref}"${style}><v>${v}</v></c>`;
      return `<c r="${ref}"${style} t="inlineStr"><is><t xml:space="preserve">${esc(String(v))}</t></is></c>`;
    }).join("");
    const height = sheet.heights?.[r];
    return `<row r="${r + 1}"${height ? ` ht="${height}" customHeight="1"` : ""}>${cells}</row>`;
  }).join("");
  const f = sheet.freeze;
  const pane = f && (f.rows || f.cols)
    ? `<pane${f.cols ? ` xSplit="${f.cols}"` : ""}${f.rows ? ` ySplit="${f.rows}"` : ""} topLeftCell="${colName(f.cols)}${f.rows + 1}" activePane="${f.rows && f.cols ? "bottomRight" : f.rows ? "bottomLeft" : "topRight"}" state="frozen"/>`
    : "";
  const cols = sheet.widths?.length ? `<cols>${sheet.widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join("")}</cols>` : "";
  const merges = sheet.merges?.length ? `<mergeCells count="${sheet.merges.length}">${sheet.merges.map((m) => `<mergeCell ref="${m}"/>`).join("")}</mergeCells>` : "";
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetViews><sheetView workbookViewId="0" zoomScale="110">${pane}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="18"/>${cols}<sheetData>${rows}</sheetData>${sheet.filter ? `<autoFilter ref="${sheet.filter}"/>` : ""}${merges}<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/><pageSetup orientation="landscape" paperSize="9" fitToWidth="1" fitToHeight="0"/></worksheet>`;
}

// ---------------------------------------------------------------------------
// ZIP (deflate, ohne Verzeichnisse)

function zip(files: { name: string; data: Buffer }[]): Buffer {
  const parts: Buffer[] = [];
  const central: Buffer[] = [];
  let offset = 0;
  for (const file of files) {
    const name = Buffer.from(file.name, "utf8");
    const packed = zlib.deflateRawSync(file.data);
    const crc = zlib.crc32(file.data) >>> 0;
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x0800, 6); local.writeUInt16LE(8, 8);
    local.writeUInt16LE(0, 10); local.writeUInt16LE(0x21, 12); local.writeUInt32LE(crc, 14); local.writeUInt32LE(packed.length, 18);
    local.writeUInt32LE(file.data.length, 22); local.writeUInt16LE(name.length, 26); local.writeUInt16LE(0, 28);
    parts.push(local, name, packed);
    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50, 0); entry.writeUInt16LE(20, 4); entry.writeUInt16LE(20, 6); entry.writeUInt16LE(0x0800, 8); entry.writeUInt16LE(8, 10);
    entry.writeUInt16LE(0, 12); entry.writeUInt16LE(0x21, 14); entry.writeUInt32LE(crc, 16); entry.writeUInt32LE(packed.length, 20);
    entry.writeUInt32LE(file.data.length, 24); entry.writeUInt16LE(name.length, 28); entry.writeUInt32LE(offset, 42);
    central.push(entry, name);
    offset += 30 + name.length + packed.length;
  }
  const dir = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(dir.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, dir, end]);
}

/** Autofilter brauchen je Blatt einen versteckten Namen _FilterDatabase (sonst meldet Excel einen Fehler) */
function definedNames(sheets: readonly XSheet[], names: readonly string[]): string {
  const list = sheets.flatMap((sheet, i) => (sheet.filter
    ? [`<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">'${esc(names[i]).replace(/'/g, "''")}'!${sheet.filter.replace(/([A-Z]+)(\d+)/g, "$$$1$$$2")}</definedName>`]
    : []));
  return list.length ? `<definedNames>${list.join("")}</definedNames>` : "";
}

/** Arbeitsmappe als .xlsx-Datei */
export function buildXlsx(sheets: readonly XSheet[], title = profil.name): Buffer {
  const names = new Set<string>();
  const unique = sheets.map((sheet) => {
    let name = sheetName(sheet.name), n = 2;
    while (names.has(name)) name = sheetName(sheet.name).slice(0, 28) + ` ${n++}`;
    names.add(name);
    return name;
  });
  const file = (name: string, text: string) => ({ name, data: Buffer.from(text, "utf8") });
  const head = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n`;
  return zip([
    file("[Content_Types].xml", head + `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>`),
    file("_rels/.rels", head + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`),
    file("docProps/core.xml", head + `<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${esc(title)}</dc:title><dc:creator>${profil.name}</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${new Date().toISOString().slice(0, 19)}Z</dcterms:created></cp:coreProperties>`),
    file("xl/workbook.xml", head + `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView/></bookViews><sheets>${unique.map((name, i) => `<sheet name="${esc(name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets>${definedNames(sheets, unique)}</workbook>`),
    file("xl/_rels/workbook.xml.rels", head + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`),
    file("xl/styles.xml", head + `<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="${FONTS.length}">${FONTS.join("")}</fonts><fills count="${FILLS.length}">${FILLS.join("")}</fills><borders count="${BORDERS.length}">${BORDERS.join("")}</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${STYLE_ORDER.length}">${STYLE_ORDER.map((s) => STYLES[s]).join("")}</cellXfs><cellStyles count="1"><cellStyle name="Standard" xfId="0" builtinId="0"/></cellStyles></styleSheet>`),
    ...sheets.map((sheet, i) => file(`xl/worksheets/sheet${i + 1}.xml`, sheetXml(sheet))),
  ]);
}
