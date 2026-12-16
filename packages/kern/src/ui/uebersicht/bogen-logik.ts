// Gesprächsbogen für den Elternsprechtag (Paket 18, F1): reine Logik der Bearbeitung, ohne React und ohne Browser.
// Gemerkt werden nur die Abweichungen vom Vorschlag, je Kind, Block und Fach. So kommen nachgelieferte Zahlen und Vorschläge überall an, wo nichts geändert
// wurde, und überschreiben nie einen geänderten Text. Alles lebt nur im Arbeitsspeicher der Seite: kein Server, kein localStorage, kein sessionStorage.
import { BOGEN_MAX_KINDER, type Gespraechsbogen, type GespraechsbogenAntwort, type KlasseGesamt } from "../../shared/kennzahlen";
import { aufzaehlung } from "../../shared/aufzaehlung";
import { fachName } from "../../shared/konto-types";
import { datumVoll, klassenAnzeige } from "./text";

// --- Blöcke ------------------------------------------------------------------------------------------------------------------------------

export type BogenBlock = "uebung" | "hausaufgaben" | "klappt" | "weiter" | "verlauf" | "kind" | "vereinbarungen" | "unterschriften";

/** Schalter für alle Bögen in der Reihenfolge des Drucks; `an`: anfangs eingeschaltet, `zusatz`: was der Block auf dem Papier ist, `braucht`: steht nur in diesem Block */
export const BOGEN_BLOECKE: readonly { id: BogenBlock; label: string; an: boolean; zusatz?: string; braucht?: BogenBlock }[] = [
  { id: "uebung", label: "Übung je Fach", an: true },
  { id: "hausaufgaben", label: "Hausaufgaben", an: true, zusatz: "Spalten in „Übung je Fach“", braucht: "uebung" },
  { id: "klappt", label: "Das klappt schon", an: true },
  { id: "weiter", label: "Daran weiter üben", an: true },
  { id: "verlauf", label: "Verlauf", an: true },
  { id: "kind", label: "Das sagt das Kind", an: false, zusatz: "Linien zum Schreiben" },
  { id: "vereinbarungen", label: "Vereinbarungen", an: true, zusatz: "Text oder Linien" },
  { id: "unterschriften", label: "Unterschriften", an: false, zusatz: "drei Linien" },
];

export type BlockWahl = Readonly<Record<BogenBlock, boolean>>;
export const anfangsBloecke = (): BlockWahl => Object.fromEntries(BOGEN_BLOECKE.map((b) => [b.id, b.an])) as Record<BogenBlock, boolean>;
export const schalteBlock = (wahl: BlockWahl, id: BogenBlock, an: boolean): BlockWahl => ({ ...wahl, [id]: an });

// --- Grenzen: zusammen so gewählt, dass ein voll ausgefüllter Bogen mit allen Blöcken und vier Fächern auf zwei Seiten A4 passt -----------------

export const THEMA_MAX_ZEICHEN = 80;
/** Themen je Fach und Block, mit den eigenen */
export const THEMEN_MAX = 4;
export const TEXT_MAX_ZEICHEN = 500;
export const TEXT_MAX_ZEILEN = 5;

/**
 * Was die Schriften der Druckvorlagen nicht kennen (es stünde als leeres Kästchen auf dem Papier): Emoji mit ihren Verbindungszeichen und Schriften außer der
 * lateinischen, griechischen und kyrillischen.
 */
const NICHT_DRUCKBAR = /(?![©®™↔‼])\p{Extended_Pictographic}|[\p{Emoji_Presentation}\p{Emoji_Modifier}\u200d\u20e3\ufe0e\ufe0f]|[^\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{Script=Inherited}\u0000-\u2bff]|(?=[\u0000-\u2bff])[^\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{Script=Common}\p{Script=Inherited}]/gu;
export const druckbar = (text: string): string => text.replace(NICHT_DRUCKBAR, "");
/** Steht neben den Feldern, sobald ein Text solche Zeichen enthält */
export const NICHT_DRUCKBAR_SATZ = "Emoji und Zeichen aus anderen Schriften (etwa arabisch oder chinesisch) stehen nicht im PDF.";

/** Mehrzeiliger Text in den Grenzen: höchstens so viele Zeichen und Zeilen (weitere Umbrüche werden zu Leerzeichen, kein Wort geht verloren) */
export function begrenzeText(text: string): string {
  const zeilen = text.replace(/\r\n?/g, "\n").split("\n");
  const passend = zeilen.length > TEXT_MAX_ZEILEN ? [...zeilen.slice(0, TEXT_MAX_ZEILEN - 1), zeilen.slice(TEXT_MAX_ZEILEN - 1).join(" ")] : zeilen;
  return passend.join("\n").slice(0, TEXT_MAX_ZEICHEN);
}

// --- Änderungen --------------------------------------------------------------------------------------------------------------------------

export type ThemenBlock = "klappt" | "weiter";

export interface BogenAenderung {
  /** geänderte Themenlisten, Schlüssel „block:fach“; fehlt eine, gilt der Vorschlag */
  themen: Readonly<Record<string, readonly string[]>>;
  bemerkung: string;
  vereinbarungen: string;
}
/** je Kind (Zeilenschlüssel) die Abweichungen vom Vorschlag */
export type Aenderungen = Readonly<Record<string, BogenAenderung>>;

const LEER: BogenAenderung = { themen: {}, bemerkung: "", vereinbarungen: "" };
export const aenderungVon = (alle: Aenderungen, schluessel: string): BogenAenderung => alle[schluessel] ?? LEER;

const gleich = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x, i) => x === b[i]);
const ohneLeere = (themen: readonly string[]): string[] => themen.map((t) => t.trim()).filter(Boolean);
const vorschlag = (bogen: Gespraechsbogen, block: ThemenBlock, fach: string): readonly string[] => bogen.faecher.find((f) => f.fach === fach)?.[block] ?? [];

/**
 * Themen eines Blocks je Fach: die geänderte Liste, sonst der Vorschlag. Ein Fach mit geänderten Themen bleibt auch dann stehen, wenn es beim Nachladen
 * gerade keine Zahlen liefert.
 */
export function themenJeFach(bogen: Gespraechsbogen, a: BogenAenderung, block: ThemenBlock): { fach: string; themen: readonly string[] }[] {
  const faecher = bogen.faecher.map((f) => f.fach);
  const geaendert = Object.keys(a.themen).filter((k) => k.startsWith(`${block}:`) && ohneLeere(a.themen[k]!).length > 0).map((k) => k.slice(block.length + 1));
  return [...new Set([...faecher, ...geaendert])].map((fach) => ({ fach, themen: a.themen[`${block}:${fach}`] ?? vorschlag(bogen, block, fach) }));
}

/** Hat das Fach in diesem Block einen Vorschlag des Servers? */
export const hatVorschlag = (bogen: Gespraechsbogen, block: ThemenBlock, fach: string): boolean => vorschlag(bogen, block, fach).length > 0;

/** Statt eines Themas am Bildschirm: warum das Fach in diesem Block keines hat */
export function ohneThemaText(bogen: Gespraechsbogen, block: ThemenBlock, fach: string): string {
  if (hatVorschlag(bogen, block, fach)) return "Thema entfernt";
  if (bogen.faecher.find((f) => f.fach === fach)?.uebungstage === 0) return "Im Zeitraum nicht geübt";
  return block === "klappt" ? "Keine sicheren Übungen gefunden" : "Keine schwierigen Übungen gefunden";
}

/** Was davon gedruckt wird: ohne leere Felder, ohne Fächer ohne Thema */
export const gedruckteThemen = (bogen: Gespraechsbogen, a: BogenAenderung, block: ThemenBlock): { fach: string; themen: string[] }[] =>
  themenJeFach(bogen, a, block).map((z) => ({ fach: z.fach, themen: ohneLeere(z.themen) })).filter((z) => z.themen.length > 0);

/** Ersetzt die Themen eines Fachs; entsprechen sie wieder genau dem Vorschlag, entfällt die Abweichung */
function setzeThemen(alle: Aenderungen, bogen: Gespraechsbogen, block: ThemenBlock, fach: string, neu: readonly string[]): Aenderungen {
  const a = aenderungVon(alle, bogen.schluessel);
  const themen = { ...a.themen };
  if (gleich(neu, vorschlag(bogen, block, fach))) delete themen[`${block}:${fach}`];
  else themen[`${block}:${fach}`] = neu;
  return { ...alle, [bogen.schluessel]: { ...a, themen } };
}
const themenVon = (alle: Aenderungen, bogen: Gespraechsbogen, block: ThemenBlock, fach: string): readonly string[] =>
  aenderungVon(alle, bogen.schluessel).themen[`${block}:${fach}`] ?? vorschlag(bogen, block, fach);

export const aendereThema = (alle: Aenderungen, bogen: Gespraechsbogen, block: ThemenBlock, fach: string, stelle: number, text: string): Aenderungen =>
  setzeThemen(alle, bogen, block, fach, themenVon(alle, bogen, block, fach).map((t, i) => (i === stelle ? text.replace(/\s*[\r\n]+\s*/g, " ") : t)));

export const entferneThema = (alle: Aenderungen, bogen: Gespraechsbogen, block: ThemenBlock, fach: string, stelle: number): Aenderungen =>
  setzeThemen(alle, bogen, block, fach, themenVon(alle, bogen, block, fach).filter((_, i) => i !== stelle));

/** Ein leeres Feld für ein eigenes Thema; höchstens THEMEN_MAX je Fach und Block */
export function ergaenzeThema(alle: Aenderungen, bogen: Gespraechsbogen, block: ThemenBlock, fach: string): Aenderungen {
  const bisher = themenVon(alle, bogen, block, fach);
  return bisher.length >= THEMEN_MAX ? alle : setzeThemen(alle, bogen, block, fach, [...bisher, ""]);
}

export const setzeText = (alle: Aenderungen, schluessel: string, feld: "bemerkung" | "vereinbarungen", text: string): Aenderungen =>
  ({ ...alle, [schluessel]: { ...aenderungVon(alle, schluessel), [feld]: begrenzeText(text) } });

/** „Vorschlag wiederherstellen“: alle Texte dieses Kindes zurück, die anderen Kinder bleiben */
export function stelleWiederHer(alle: Aenderungen, schluessel: string): Aenderungen {
  const rest = { ...alle };
  delete rest[schluessel];
  return rest;
}

/** Weicht der Bogen dieses Kindes vom Vorschlag ab? Ein leeres Zusatzfeld zählt nicht. Ohne `bogen` (gerade nicht geladen) zählt jede gemerkte Liste. */
export function istGeaendert(alle: Aenderungen, schluessel: string, bogen: Gespraechsbogen | undefined): boolean {
  const a = alle[schluessel];
  if (!a) return false;
  if (a.bemerkung.trim() || a.vereinbarungen.trim()) return true;
  return Object.entries(a.themen).some(([k, themen]) => {
    if (!bogen) return true;
    const [block, fach] = k.split(":") as [ThemenBlock, string];
    return !gleich(ohneLeere(themen), vorschlag(bogen, block, fach));
  });
}

export const etwasGeaendert = (alle: Aenderungen, boegen: readonly Gespraechsbogen[]): boolean =>
  Object.keys(alle).some((k) => istGeaendert(alle, k, boegen.find((b) => b.schluessel === k)));

// --- Auswahl -----------------------------------------------------------------------------------------------------------------------------

export interface WahlKind { schluessel: string; name: string; /** nicht verknüpft: nur in diesem Fach */ nurFach: string | null; /** nur bei gleichem Namen: Fächer zur Unterscheidung */ faecher?: string[] }

/** Kinder der Klasse aus der Klassenansicht, alphabetisch; nicht verknüpfte mit ihrem Fach, mehrere verknüpfte mit gleichem Namen mit ihren Fächern */
export function wahlListe(k: Pick<KlasseGesamt, "zeilen" | "ohneKonto">): WahlKind[] {
  const doppelt = (name: string) => k.zeilen.filter((z) => z.name === name).length > 1;
  return [...k.zeilen, ...k.ohneKonto]
    .map((z): WahlKind => ({
      schluessel: z.schluessel, name: z.name, nurFach: z.nurFach?.fach ?? null,
      ...(!z.nurFach && doppelt(z.name) ? { faecher: z.zellen.flatMap((c) => (c && c.zustand !== "nicht-im-einsatz" ? [c.fach] : [])) } : {}),
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "de") || (a.nurFach ?? "").localeCompare(b.nurFach ?? "") || a.schluessel.localeCompare(b.schluessel));
}

export const vorbereitenText = (n: number): string => (n === 0 ? "Bögen vorbereiten" : n === 1 ? "1 Bogen vorbereiten" : `${n} Bögen vorbereiten`);
export const zuVieleKinder = (n: number): boolean => n > BOGEN_MAX_KINDER;

// --- Sätze auf dem Bogen -------------------------------------------------------------------------------------------------------------------

/** Fächer, die noch rechnen: Solange ist der Druck gesperrt */
export const rechnendeFaecher = (a: Pick<GespraechsbogenAntwort, "faecher">): string[] => a.faecher.filter((f) => f.status === "wird-gerechnet").map((f) => f.fach);

export const druckSperre = (a: Pick<GespraechsbogenAntwort, "faecher">): string | null => {
  const f = rechnendeFaecher(a);
  if (f.length === 0) return null;
  return `${aufzaehlung(f.map(fachName))} ${f.length === 1 ? "rechnet" : "rechnen"} noch. Drucken geht, sobald alle Zahlen da sind.`;
};

/** Fächer ohne Auskunft, die diesen Bogen betreffen (bei einem nicht verknüpften Kind nur sein Fach) */
export const fehlendeFaecher = (a: Pick<GespraechsbogenAntwort, "faecher">, bogen: Pick<Gespraechsbogen, "nurFach">): string[] =>
  a.faecher.filter((f) => f.status !== "ok" && f.status !== "keine-daten" && f.status !== "wird-gerechnet" && (!bogen.nurFach || bogen.nurFach === f.fach)).map((f) => f.fach);

export const fehltSatz = (fach: string): string => `Für ${fachName(fach)} liegen gerade keine Zahlen vor.`;
/** Steht auf dem Bogen, also vor den Eltern: ohne den Grund (die fehlende Verbindung ist Sache der Schule, NUR_FACH_GRUND steht nur am Bildschirm) */
export const nurFaecherSatz = (faecher: readonly string[]): string => `In diesem Bogen sind nur Zahlen aus ${aufzaehlung(faecher.map(fachName))} enthalten.`;
/**
 * Der Satz, wenn der Bogen nur einen Teil der Fächer enthält: beim nicht verknüpften Kind immer, sonst wenn ein in der Klasse genutztes Fach zu diesem Kind nichts
 * geliefert hat (etwa zwei Konten mit demselben Namen). Ausgefallene Fächer haben ihren eigenen Satz (fehltSatz).
 */
export function teilSatz(a: Pick<GespraechsbogenAntwort, "faecher">, bogen: Pick<Gespraechsbogen, "nurFach" | "faecher">): string | null {
  if (bogen.nurFach) return nurFaecherSatz([bogen.nurFach]);
  const drin = bogen.faecher.map((f) => f.fach);
  return drin.length > 0 && a.faecher.some((f) => f.imEinsatz && !drin.includes(f.fach)) ? nurFaecherSatz(drin) : null;
}
/** Zeilen in der Reihenfolge der Plattform, auch ein ausgefallenes Fach steht an seiner Stelle */
export const nachPlattform = <T extends { fach: string }>(a: Pick<GespraechsbogenAntwort, "faecher">, zeilen: readonly T[]): T[] => {
  const stelle = (fach: string) => a.faecher.findIndex((f) => f.fach === fach);
  return [...zeilen].sort((x, y) => stelle(x.fach) - stelle(y.fach));
};
export const NUR_FACH_GRUND = "Die Verbindung zu den anderen Fächern fehlt noch.";
export const OHNE_DATEN_SATZ = "In diesem Zeitraum gibt es keine Übungsdaten.";
export const KEINE_ZAHLEN_FACH = "zurzeit keine Zahlen";

export const THEMEN_TITEL: Record<ThemenBlock, string> = { klappt: "Das klappt schon", weiter: "Daran weiter üben" };
export const UEBUNG_SATZ = "So oft hat das Kind geübt. Die Zahlen sind keine Note.";
export const VERLAUF_SATZ = "Tage mit Übung in jeder Woche, in den letzten 12 Wochen.";
/** Unter der Tabelle: was die Spalten heißen */
export const lesartSatz = (mitHausaufgaben: boolean): string =>
  `„Tage mit Übung“ sind Tage, an denen das Kind auf der Plattform geübt hat.${mitHausaufgaben ? " Hausaufgaben: „später“ heißt nach der Frist erledigt, „ohne Abgabe“ heißt Frist vorbei und nicht erledigt, „noch offen“ heißt die Frist läuft noch." : ""}`;

/** Skala aller Wochendiagramme eines Bogens: gleich für alle Fächer, mindestens 5 Tage */
export const verlaufMax = (bogen: Pick<Gespraechsbogen, "verlauf" | "faecher">): number => Math.max(5, ...bogen.verlauf.flatMap((w) => bogen.faecher.map((f) => w.tage[f.fach] ?? 0)));
/** Was die Zeichenerklärung unter dem Verlauf nennt: nur, was zu sehen ist. `laeuft`: die letzte Woche ist noch nicht zu Ende */
export const verlaufLegende = (bogen: Pick<Gespraechsbogen, "verlauf" | "faecher">, laeuft: boolean): { ferien: boolean; leer: boolean; laufend: boolean } => ({
  laufend: laeuft && bogen.faecher.some((f) => (bogen.verlauf.at(-1)?.tage[f.fach] ?? 0) > 0),
  ferien: bogen.verlauf.some((w) => w.ferien && Object.values(w.tage).some((t) => t === 0)),
  leer: bogen.verlauf.some((w) => !w.ferien && bogen.faecher.some((f) => (w.tage[f.fach] ?? 0) === 0)),
});
/** Klasse im Kopf des Bogens: „7a“ statt „Klasse 7a“ */
export const klasseKurz = (klasse: GespraechsbogenAntwort["klasse"]): string => klassenAnzeige(klasse.name, klasse.jahrgang).replace(/^Klasse (?=\d)/, "");

/**
 * Getipptes Datum des Gesprächs als „20.01.2027“, sonst leer (dann bleibt die Zeile auf dem Bogen frei). Auch „20.1.27“ und „20012027“ gelten. Ein Datumsfeld des
 * Browsers zeigt je nach Gerät eine andere Schreibweise (etwa „mm/dd/yyyy“), deshalb ein Textfeld.
 */
export function liesDatum(text: string): string {
  const t = text.trim();
  const m = /^(\d{1,2})[.\s/-]+(\d{1,2})[.\s/-]+(\d{4}|\d{2})$/.exec(t) ?? /^(\d{2})(\d{2})(\d{4})$/.exec(t);
  if (!m) return "";
  const [tag, monat, jahr] = [Number(m[1]), Number(m[2]), Number(m[3]!.length === 2 ? `20${m[3]}` : m[3])];
  const d = new Date(jahr, monat - 1, tag);
  return jahr >= 2000 && d.getMonth() === monat - 1 && d.getDate() === tag ? datumVoll(d.getTime()) : "";
}
