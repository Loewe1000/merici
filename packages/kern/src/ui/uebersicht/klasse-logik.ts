// „Klasse über alle Fächer“: Sätze und Reihenfolgen, die Bildschirm (KlasseGesamt.tsx) und PDF (server/kennzahlen/druck-daten.ts) gleich zeigen. Ohne React.
import type { KlasseGesamt } from "../../shared/kennzahlen";
import { fachName } from "../../shared/konto-types";
import { ohneLeerenAnfang, tagMitWochentag, wocheLaeuft } from "./text";

export const KLASSEN_ANSICHTEN = ["hinweise", "matrix", "zusammenfassung"] as const;
export type KlassenAnsicht = (typeof KLASSEN_ANSICHTEN)[number];

export const FRISTEN_TITEL = "Hausaufgaben mit Frist in den nächsten 14 Tagen";
export const FRISTEN_SATZ = "Kinder, die bis zur Frist noch nicht abgegeben haben, nach nächster Frist geordnet. „Heute“ gilt bis zum Ende des Tages. Ein Kind zählt in jedem Fach, in dem es fehlt.";
export const KEINE_HINWEISE = "Zurzeit gibt es keine Hinweise für diese Klasse.";

export const anzahlNichtVerknuepft = (k: Pick<KlasseGesamt, "nichtVerknuepft">): number => k.nichtVerknuepft.reduce((n, x) => n + x.n, 0);
export function nichtVerknuepftSatz(k: Pick<KlasseGesamt, "nichtVerknuepft">): string {
  const n = anzahlNichtVerknuepft(k);
  return `Noch nicht über die Fächer verbunden: ${n} ${n === 1 ? "Konto" : "Konten"} (${k.nichtVerknuepft.map((x) => `${x.n} in ${fachName(x.fach)}`).join(", ")}). Zahlen über mehrere Fächer sind deshalb ungenau.`;
}

/** Fristen nach Tag und Fach; `folge`: dieselbe Frist wie in der Zeile davor; `von`: Kinder des Fachs */
export function fristenZeilen(k: KlasseGesamt): { schluessel: string; frist: string; folge: boolean; fach: string; offen: number; von: number | null }[] {
  const reihe = (fach: string) => { const i = k.faecher.findIndex((f) => f.fach === fach); return i < 0 ? 99 : i; };
  const kinder = new Map(k.zusammenfassung.map((z) => [z.fach, z.kinder]));
  return [...k.fristen].sort((a, b) => (a.naechste ?? "9").localeCompare(b.naechste ?? "9") || reihe(a.fach) - reihe(b.fach)).map((f, i, alle) => ({
    schluessel: f.woche + f.fach,
    frist: !f.naechste ? "ohne Frist" : f.naechste === k.heute ? "heute" : tagMitWochentag(f.naechste),
    folge: i > 0 && (alle[i - 1]!.naechste ?? "") === (f.naechste ?? ""),
    fach: f.fach, offen: f.offen, von: kinder.get(f.fach) || null,
  }));
}

/** „läuft noch“: Die letzte Woche der Reihe ist die Woche von heute */
export const reiheLaeuft = (wochen: readonly { ab: string }[], heute: string): boolean => wochen.length > 0 && wocheLaeuft(wochen[wochen.length - 1]!.ab, heute);

/** Wochen je Fach im Einsatz, ohne die leeren am Anfang, und was die Zeichenerklärung darunter nennt: nur, was in den Diagrammen vorkommt */
export function zusammenfassungReihen(k: Pick<KlasseGesamt, "zusammenfassung" | "heute">) {
  const reihen = new Map(k.zusammenfassung.filter((z) => z.imEinsatz).map((z) => [z.fach, ohneLeerenAnfang(z.wochen.map((w) => ({ ab: w.ab, wert: w.aktiveKinder, ferien: w.ferien })))]));
  const alle = [...reihen.values()];
  return { reihen, legende: { ferien: alle.some((r) => r.some((p) => p.ferien && p.wert === 0)), laufend: alle.some((r) => reiheLaeuft(r, k.heute)) } };
}

/** Übersteigt die Summe die Kinderzahl der Klasse (Doppelzählungen, solange Konten nicht verbunden sind), steht der Satz nicht da: Er wäre nicht aufzulösen */
export function reichweiteSatz(k: Pick<KlasseGesamt, "reichweite" | "bekannteKinder">): string | null {
  const r = k.reichweite;
  const summe = r ? r.keinFach + r.einFach + r.mehrere : 0;
  return r && summe > 0 && summe <= k.bekannteKinder
    ? `${r.mehrere} von ${summe} Kindern haben in den letzten 28 Tagen in mindestens zwei Fächern geübt, ${r.einFach} in einem Fach und ${r.keinFach} in keinem.`
    : null;
}
