// Export der fachübergreifenden Ansichten als CSV und XLSX (Paket 12, Plan 8.3 „Export“). Der Export läuft am Koordinator (nicht im Browser): Er
// bekommt die fertigen Antworten `KlasseGesamt` oder `SchuleGesamt` und baut Tabellen daraus; die Route prüft vorher Recht und Drosselung. Option
// `pseudo` („Nummern statt Namen“): Kinder heißen „Kind 01“, „Kind 02“ …, die Nummern folgen dem undurchsichtigen Zeilenschlüssel (nicht der
// Namensreihenfolge) und stehen in keiner Datei zusammen mit einem Namen; in der Schulübersicht heißen die Klassen „Klasse 1“, „Klasse 2“ … In
// keiner Datei stehen Konto-Personen, Schlüssel oder Fach-IDs. Jede Datei nennt den Zeitraum und „vertraulich“. Ohne `@app`, ohne Datenbank.
import type { KlasseGesamt, MatrixZeile, SchuleGesamt, UebersichtHinweis } from "../../src/shared/kennzahlen.ts";
import { fachName } from "../../src/shared/konto-types.ts";
import { klassenAnzeige } from "../../src/ui/uebersicht/text.ts";
import type { XCell, XSheet } from "../xlsx.ts";

export const EXPORT_VERTRAULICH = "Vertraulich: nur für den dienstlichen Gebrauch, nicht weitergeben.";
export const EXPORT_FUSSZEILE = "Nutzung der Plattform, keine Aussage über Unterricht oder Lehrkräfte.";

export interface ExportOptionen { pseudo: boolean }
export type ExportFormat = "csv" | "xlsx";
export const EXPORT_FORMATE: readonly ExportFormat[] = ["csv", "xlsx"];

const ZUSTAND: Record<string, string> = {
  aktiv: "aktiv", gelegentlich: "gelegentlich", ruhig: "ruhig", "nichts-zugewiesen": "nichts zugewiesen", "nie-angemeldet": "noch nie angemeldet", "nicht-im-einsatz": "nicht im Einsatz",
};

const datum = (tag: string): string => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(tag);
  return m ? `${Number(m[3])}.${Number(m[2])}.${m[1]}` : tag;
};

const kopf = (titel: string, zeitraum: string, pseudo: boolean): XCell[][] => [
  [{ v: titel, s: "title" }],
  [{ v: zeitraum + (pseudo ? ", Nummern statt Namen" : ""), s: "subtitle" }],
  [{ v: EXPORT_VERTRAULICH, s: "warn" }],
  [{ v: EXPORT_FUSSZEILE, s: "subtitle" }],
  [],
];
const kopfzelle = (v: string): XCell => ({ v, s: "head" });

const fachListe = (faecher: readonly string[]) => faecher.map(fachName).join(", ");

/**
 * Vermerk für die Kopfzeile, wenn ein Fach nicht geantwortet hat: Die Datei sieht sonst vollständig aus und lässt das Fach stillschweigend weg. Rechnet ein Fach
 * noch, gibt es gar keine Datei (409 an der Route). `nur` begrenzt die Stati, die zählen (in der Klasse ist „keine Daten“ der Normalfall eines nicht genutzten Fachs).
 */
export function fehlendeFaecher(faecher: readonly { fach: string; status: string; stufe2?: string }[], o: { stufe1: readonly string[]; stufe2?: readonly string[] }): string {
  const ohne = faecher.filter((f) => o.stufe1.includes(f.status)).map((f) => f.fach);
  const ohne2 = faecher.filter((f) => !o.stufe1.includes(f.status) && f.stufe2 !== undefined && (o.stufe2 ?? []).includes(f.stufe2)).map((f) => f.fach);
  return [ohne.length ? `ohne ${ohne.length === 1 ? "Fach" : "Fächer"} ${fachListe(ohne)} (nicht erreichbar oder ohne Daten)` : "",
    ohne2.length ? `ohne Hausaufgaben und Zuweisungen aus ${fachListe(ohne2)}` : ""].filter(Boolean).join(", ");
}

// ---------------------------------------------------------------------------------------------------------------------------------------

/** Nummern für die Kinder einer Klasse: nach Zeilenschlüssel sortiert (undurchsichtig), nie nach Name */
export function kindNummern(zeilen: readonly MatrixZeile[]): Map<string, string> {
  const sortiert = [...zeilen].sort((a, b) => a.schluessel.localeCompare(b.schluessel));
  const stellen = Math.max(2, String(sortiert.length).length);
  return new Map(sortiert.map((z, i) => [z.schluessel, `Kind ${String(i + 1).padStart(stellen, "0")}`]));
}

/** Tabellenblätter der Klasse: je Kind eine Zeile, je eingesetztem Fach Zustand und Zahlen (Aufgaben und Kurs-Level in getrennten Spalten) */
export function klasseBlaetter(g: KlasseGesamt, o: ExportOptionen): XSheet[] {
  const faecher = g.faecher.map((f, i) => ({ f, i })).filter(({ f }) => f.imEinsatz);
  const alleZeilen = [...g.zeilen, ...g.ohneKonto];
  const nummern = kindNummern(alleZeilen);
  const name = (z: MatrixZeile) => (o.pseudo ? nummern.get(z.schluessel) ?? "Kind" : z.name);
  const fehlt = fehlendeFaecher(g.faecher, { stufe1: ["nicht-erreichbar"] });
  const klasse = g.name ? klassenAnzeige(g.name, g.jahrgang) : null;
  const zeitraum = `${klasse ? `${klasse}, ` : ""}Stand ${datum(g.heute)}, Zeitraum: Schuljahr bis ${datum(g.heute)}` + (fehlt ? `, ${fehlt}` : "");
  const spalten: XCell[] = [kopfzelle("Kind"), kopfzelle("Verknüpfung"), kopfzelle("Zuletzt aktiv"), kopfzelle("Hausaufgaben offen")];
  for (const { f } of faecher) for (const t of ["Zustand", "Aufgaben im Schuljahr", "Aufgaben letzte 4 Wochen", "Kurs-Level", "Spieltage"]) spalten.push(kopfzelle(`${fachName(f.fach)}: ${t}`));
  const zeile = (z: MatrixZeile): XCell[] => {
    const aus: XCell[] = [name(z), z.personId ? "verknüpft" : "nur dieses Fach", z.letzteAktivitaet ? datum(z.letzteAktivitaet) : "", z.hausaufgabenOffen];
    for (const { i } of faecher) {
      const c = z.zellen[i];
      aus.push(c ? (ZUSTAND[c.zustand] ?? c.zustand) + (c.zustand === "ruhig" && c.ruhigSeit != null ? ` seit ${c.ruhigSeit} Schultagen` : "") : "", c?.aufgabenJahr ?? "", c?.aufgaben4Wochen ?? "", c?.kursLevel ?? "", c?.spieltage ?? "");
    }
    return aus;
  };
  const sortiert = (liste: readonly MatrixZeile[]) => (o.pseudo ? [...liste].sort((a, b) => name(a).localeCompare(name(b))) : liste);
  const rows: XCell[][] = [...kopf(`Fächerübergreifende Ansicht${klasse ? `, ${klasse}` : ""}`, zeitraum, o.pseudo), spalten, ...sortiert(g.zeilen).map(zeile), ...sortiert(g.ohneKonto).map(zeile)];
  const hinweise: XCell[][] = [...kopf("Hinweise", zeitraum, o.pseudo), [kopfzelle("Kind"), kopfzelle("Fach"), kopfzelle("Hinweis")]];
  const kindName = (h: UebersichtHinweis) => {
    if (!h.zeile) return "Klasse";
    const z = alleZeilen.find((x) => x.schluessel === h.zeile);
    return z ? name(z) : "Kind";
  };
  for (const h of g.hinweise) hinweise.push([kindName(h), h.fach ? fachName(h.fach) : "", h.text]);
  return [{ name: "Klasse", widths: [18, 14, 14, 12, ...faecher.flatMap(() => [22, 12, 12, 10, 10])], rows, freeze: { rows: 6, cols: 1 } }, { name: "Hinweise", widths: [18, 14, 70], rows: hinweise }];
}

// ---------------------------------------------------------------------------------------------------------------------------------------

const prozent = (x: number | null): XCell => (x === null ? "" : Math.round(x * 100));
const wert = (x: number | null | undefined): XCell => (x === null || x === undefined ? "" : x);

/** Tabellenblätter der Schulübersicht (nur Zahlen, nie Namen von Kindern oder Lehrkräften; mit `pseudo` auch keine Klassennamen) */
export function schuleBlaetter(g: SchuleGesamt, o: ExportOptionen): XSheet[] {
  const zeitraum = `Schulübersicht, Stand ${datum(g.heute)}, Zeitraum: Schuljahr ab ${datum(g.schuljahrAb)} bis ${datum(g.heute)}${g.vorlaeufig ? ", vorläufig (Verknüpfung unter 80 Prozent)" : ""}`
    + (() => { const fehlt = fehlendeFaecher(g.faecher, { stufe1: ["nicht-erreichbar", "keine-daten"], stufe2: g.admin ? ["nicht-erreichbar", "keine-daten"] : [] }); return fehlt ? `, ${fehlt}` : ""; })();
  const blaetter: XSheet[] = [];
  const blatt = (name: string, spalten: string[], zeilen: XCell[][], widths?: number[]) => blaetter.push({ name, widths: widths ?? [26, ...spalten.slice(1).map(() => 16)], rows: [...kopf(name, zeitraum, o.pseudo), spalten.map(kopfzelle), ...zeilen] });
  blatt("Verlauf", ["Woche ab", "Ferien", "Aktive Kinder (alle Fächer, einmal gezählt)", ...g.verlauf.faecher.map((f) => `${fachName(f.fach)}: aktive Kinder`)],
    g.verlauf.wochen.map((w, i) => [datum(w.ab), w.ferien ? "ja" : "", g.verlauf.gesamt[i] ?? 0, ...g.verlauf.faecher.map((f) => f.aktiveKinder[i] ?? 0)]));
  if (g.woche) {
    const w = g.woche;
    blatt("Diese Woche", ["Fach", "Aktive Kinder diese Woche", "Aktive Kinder letzte Schulwoche", "Aufgaben diese Woche", "Aufgaben letzte Schulwoche"],
      [["Alle Fächer, einmal gezählt", w.aktiveKinder.diese, wert(w.aktiveKinder.vorher), "", ""], ...w.faecher.map((f): XCell[] => [fachName(f.fach), f.aktiveKinder.diese, wert(f.aktiveKinder.vorher), f.aufgaben.diese, wert(f.aufgaben.vorher)]),
        ...(w.hinweis ? [[w.hinweis]] : [])]);
  }
  blatt("Jahrgänge", ["Jahrgang", "Kinder", "Anteil aktiv in 28 Tagen (Prozent)", "Aktive Wochen je Kind (Median)"],
    g.jahrgaenge.map((j) => [j.jahrgang === null ? "weitere Jahrgänge" : `Jahrgang ${j.jahrgang}`, j.kinder, prozent(j.aktivAnteil), j.aktiveWochenMedian]));
  if (g.reichweite) blatt("Reichweite", ["Aktive Fächer in 28 Tagen", "Kinder"], g.reichweite.nachFaechern.map((n, i): XCell[] => [i === 3 ? "3 und mehr" : String(i), n === null ? "weniger als 5" : n]));
  if (g.faecherZeilen.length) blatt("Fächer", ["Fach", "Kinder", "Aktive Kinder (28 Tage)", "Aktive Wochen je Kind (Median)", "Klassen im Einsatz", "Klassen", "Veränderung (Prozentpunkte)", "Zuweisungsanteil (Prozent)", "Hausaufgaben pünktlich (Prozent)"],
    g.faecherZeilen.map((f) => [fachName(f.fach), f.kinder, f.aktiveKinder, f.aktiveWochenMedian, f.klassenImEinsatz, f.klassenGesamt, wert(f.veraenderung), prozent(f.zuweisungsAnteil), prozent(f.hausaufgabenPuenktlich)]));
  if (g.v1) blatt("V1 Verteiltes Üben", ["Kennzahl", "Wert"], [["Kinder in Klassen im Einsatz", g.v1.kinder], ["Anteil mit mindestens 2 Übungstagen in 4 von 6 Schulwochen (Prozent)", prozent(g.v1.regelmaessig)], ["Anteil der Aufgaben in den 2 Tagen vor einer Frist (Prozent)", prozent(g.v1.vorFrist)]], [70, 14]);
  if (g.v3) blatt("V3 Fachprofil", ["Kennzahl", "Wert"], [["Anteil der aktiven Kinder in genau einem Fach (Prozent)", prozent(g.v3.genauEinFach)], ...g.v3.schwerpunkt.map((s): XCell[] => [`Schwerpunkt ${fachName(s.fach)} (Kinder)`, s.kinder === null ? "weniger als 5" : s.kinder])], [70, 14]);
  if (g.v7) blatt("V7 Einführung", ["Monat", ...g.v7.faecher.map((f) => `${fachName(f.fach)}: aktive Kinder`)], g.v7.monate.map((m, i) => [m, ...g.v7!.faecher.map((f) => f.aktiveKinder[i] ?? 0)]));
  if (g.klassen) {
    // die Nummern folgen dem Schlüssel, nicht der Namensreihenfolge
    const nr = new Map([...g.klassen].sort((a, b) => a.gruppenKey.localeCompare(b.gruppenKey)).map((k, i) => [k.gruppenKey, `Klasse ${i + 1}`]));
    blatt("Klassen", ["Klasse", "Jahrgang", "Kinder", "Fach", "Aktive Kinder", "Aktive Wochen je Kind", "Ruhig"],
      g.klassen.flatMap((k) => k.faecher.map((f): XCell[] => [o.pseudo ? nr.get(k.gruppenKey) ?? "Klasse" : k.name, wert(k.jahrgang), k.kinder, fachName(f.fach), f.aktiveKinder, f.aktiveWochenJeKind, k.ruhig ? "ja" : ""])));
  }
  if (g.v4) blatt("V4 Jahrgang", ["Jahrgang", "Kinder", "Median", "unteres Quartil", "oberes Quartil", "Klasse", "Median der Klasse"],
    g.v4.flatMap((j) => (j.klassen.length ? j.klassen : [{ name: "", median: 0 }]).map((k, i): XCell[] => [
      `Jahrgang ${j.jahrgang}`, j.kinder, j.median, j.q1, j.q3, k.name ? (o.pseudo ? `Klasse ${i + 1}` : k.name) : "", k.name ? k.median : "",
    ])));
  return blaetter;
}

// ---------------------------------------------------------------------------------------------------------------------------------------

const zelleText = (z: XCell): string => {
  const v = z !== null && typeof z === "object" ? z.v : z;
  return v === null || v === undefined ? "" : String(v);
};

/** Ein Wert für eine CSV-Zelle: Semikolon als Trenner, Anführungszeichen verdoppelt, Formel-Anfänge entschärft (Tabellenkalkulationen führen „=…“ sonst aus) */
export function csvFeld(z: XCell): string {
  const v = z !== null && typeof z === "object" ? z.v : z;
  let t = typeof v === "number" ? String(v).replace(".", ",") : zelleText(z);
  if (typeof v === "string" && /^[=+\-@\t\r]/.test(t)) t = `'${t}`;
  return /[;"\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
}

/** CSV mit BOM (Excel erkennt UTF-8), die Blätter hintereinander mit dem Blattnamen als Zwischenüberschrift */
export function alsCsv(blaetter: readonly XSheet[]): string {
  const zeilen: string[] = [];
  blaetter.forEach((b, i) => {
    if (i > 0) zeilen.push("");
    if (blaetter.length > 1 && i > 0) zeilen.push(csvFeld(b.name));
    for (const r of b.rows) zeilen.push(r.map(csvFeld).join(";"));
  });
  return `﻿${zeilen.join("\r\n")}\r\n`;
}

