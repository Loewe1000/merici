// Schulferien (Verwaltung → Ferien, Paket 17.3 auch für alle Fächer): dieselben Formen wie FerienRow, FerienList … in den api-types der Apps, hier für
// den Kern (Verwaltung an der Wurzel, server/ferien-abruf.ts) ohne @app.
export interface FerienRow { id: string; from: string; to: string; name: string; source: "builtin" | "openholidays"; updatedAt: string }
export interface FerienList { holidays: FerienRow[]; /** letzter bekannter Ferientag */ knownUntil: string | null }
export interface FerienItem { from: string; to: string; name: string }
export interface FerienPreview {
  range: { from: string; to: string };
  /** Anzahl der von OpenHolidays gelieferten Ferien */
  fetched: number;
  unchanged: number;
  changes: { added: FerienItem[]; changed: { old: FerienRow; new: FerienItem }[]; removed: FerienRow[] };
}
export interface FerienApplied extends FerienList { applied: { range: { from: string; to: string }; added: number; changed: number; removed: number } }

/** Letzter bekannter Ferientag einer Liste */
export const ferienBekanntBis = (liste: readonly FerienRow[]): string | null => liste.reduce<string | null>((max, row) => (!max || row.to > max ? row.to : max), null);
