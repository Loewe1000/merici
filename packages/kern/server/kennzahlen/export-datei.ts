// Dateien der Exporte (Paket 12): CSV aus `export.ts` und XLSX über den kleinen Schreiber `xlsx.ts` (der das Profil der App liest, deshalb getrennt von den
// reinen Tabellen in export.ts, die ohne `@app` laufen und in den Tests ohne App geprüft werden).
import { buildXlsx, type XSheet } from "../xlsx.ts";
import { alsCsv, type ExportFormat } from "./export.ts";

const tagIso = (ms: number): string => new Date(ms).toLocaleDateString("sv-SE");

export interface ExportDatei { name: string; typ: string; inhalt: Uint8Array | string }

const TYP = { csv: "text/csv; charset=utf-8", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" } as const;
const dateiTeil = (s: string) => s.normalize("NFKD").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "Datei";

/** Datei aus den Blättern; der Name nennt Ansicht und Tag (bei der Klasse auch den Klassennamen: ein Klassenname, nie der Name eines Kindes, auch mit `pseudo`) */
export function baueDatei(blaetter: readonly XSheet[], format: ExportFormat, kern: string, jetzt: number): ExportDatei {
  const name = `${dateiTeil(kern)}_${tagIso(jetzt)}.${format}`;
  if (format === "csv") return { name, typ: TYP.csv, inhalt: alsCsv(blaetter) };
  return { name, typ: TYP.xlsx, inhalt: new Uint8Array(buildXlsx(blaetter, kern)) };
}
