// Texte und kleine Entscheidungen der fachübergreifenden Ansichten (Paket 11), ohne React und ohne Browser, damit sie in Node getestet werden können.
// Texte an Lehrkräfte: sachlich, ohne Anrede, keine Gedankenstriche. Nie ein Rang, nie ein Vergleich zwischen Kindern, nie eine Note.
import { fachName } from "../../shared/konto-types";
import type { KindGesamt, KindZustand, KlasseGesamt, MatrixZelle, UebersichtFach, UebersichtStatus } from "../../shared/kennzahlen";

/** Der feste Satz unter jeder Ansicht und im Druck */
export const FUSSZEILE = "Die Zahlen zeigen die Nutzung der Plattform, keine Note und keine Leistung im Unterricht.";

const MONATE_KURZ = ["Jan.", "Feb.", "März", "Apr.", "Mai", "Juni", "Juli", "Aug.", "Sept.", "Okt.", "Nov.", "Dez."];

/** „14.12.“ aus JJJJ-MM-TT; mit Jahr „14.12.2026“ */
export function datumKurz(tag: string | null, mitJahr = false): string {
  if (!tag) return "";
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(tag);
  if (!m) return "";
  return `${Number(m[3])}.${Number(m[2])}.${mitJahr ? m[1] : ""}`;
}

/** „Woche ab 14. Dez.“ */
export function wocheText(ab: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(ab);
  return m ? `${Number(m[3])}. ${MONATE_KURZ[Number(m[2]) - 1] ?? ""}` : ab;
}

/** Zustand einer Zelle in Worten; „ruhig seit n Schultagen“ nennt die Zahl, nie ein Urteil über das Kind */
export function zustandText(zustand: KindZustand, ruhigSeit: number | null): string {
  switch (zustand) {
    case "aktiv": return "aktiv";
    case "gelegentlich": return ruhigSeit != null ? `gelegentlich, zuletzt vor ${tage(ruhigSeit)}` : "gelegentlich";
    case "ruhig": return ruhigSeit != null ? `ruhig seit ${tage(ruhigSeit)}` : "ruhig";
    case "nichts-zugewiesen": return "nichts zugewiesen";
    case "nie-angemeldet": return "noch nie angemeldet";
    case "nicht-im-einsatz": return "nicht im Einsatz";
  }
}
export const tage = (n: number) => `${n} ${n === 1 ? "Schultag" : "Schultagen"}`;

/** Kurzform für die Zelle der Matrix (schmal) */
export function zustandKurz(zustand: KindZustand, ruhigSeit: number | null): string {
  switch (zustand) {
    case "aktiv": return "aktiv";
    case "gelegentlich": return ruhigSeit != null ? `${ruhigSeit} Tage` : "gelegentlich";
    case "ruhig": return ruhigSeit != null ? `ruhig, ${ruhigSeit} Tage` : "ruhig";
    case "nichts-zugewiesen": return "nichts zugewiesen";
    case "nie-angemeldet": return "nie angemeldet";
    case "nicht-im-einsatz": return "nicht im Einsatz";
  }
}

/** Zeichen vor dem Wort (nie Farbe allein): ausgefüllt, halb, leer, Strich */
export function zustandSymbol(zustand: KindZustand): string {
  switch (zustand) {
    case "aktiv": return "●";
    case "gelegentlich": return "◐";
    case "ruhig": return "○";
    case "nichts-zugewiesen": return "–";
    case "nie-angemeldet": return "✕";
    case "nicht-im-einsatz": return "";
  }
}

/** Hinweis zum Status eines Fachs, wenn es nicht „ok“ ist (null bei ok) */
export function statusHinweis(fach: string, status: UebersichtStatus): string | null {
  const f = fachName(fach);
  switch (status) {
    case "ok": return null;
    case "wird-gerechnet": return `${f}: wird noch gerechnet`;
    case "keine-daten": return `${f}: keine Daten zu dieser Auswahl`;
    case "keine-berechtigung": return `${f}: keine Berechtigung`;
    case "konto-nicht-eingeschaltet": return `${f}: das gemeinsame Konto ist hier nicht eingeschaltet`;
    case "nicht-erreichbar": return `${f}: gerade nicht erreichbar, die Zahlen fehlen`;
  }
}

/** Teilstatus als Liste: nur Fächer mit Problem (nicht ok; „keine Daten“ ist kein Problem, das Fach hat die Klasse einfach nicht) */
export function teilstatus(faecher: readonly Pick<UebersichtFach, "fach" | "status">[]): string[] {
  return faecher.filter((f) => f.status !== "keine-daten").map((f) => statusHinweis(f.fach, f.status)).filter((t): t is string => !!t);
}

/** Prozent ohne Nachkommastelle */
export const prozent = (anteil: number): string => `${Math.round(anteil * 100)} %`;

/** Datenstand: „Stand 14.12., 9:30 Uhr“ */
export function standText(ms: number): string {
  const d = new Date(ms);
  return `Stand ${d.getDate()}.${d.getMonth() + 1}., ${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")} Uhr`;
}

/**
 * Die feste Fußnote unter der Klasse (Plan 8.3 B, Runde 4 Nr. 15: höchstens zwei feste Fußzeilen, die erste ist der feste Satz FUSSZEILE): Datenstand
 * mit „bekannte Kinder (n)“ und, wenn die Verknüpfung unter 80 Prozent liegt, der Hinweis auf „vorläufig“ in derselben Zeile. Weitere Hinweise stehen
 * nur als Symbol mit Tooltip an der Stelle.
 */
export function fussnoten(k: Pick<KlasseGesamt, "stand" | "bekannteKinder" | "verknuepfungsgrad" | "vorlaeufig">): string[] {
  let zeile = `${standText(k.stand)}. Bekannte Kinder (${k.bekannteKinder}): die größte Zahl eines einzelnen Fachs.`;
  if (k.verknuepfungsgrad !== null && k.vorlaeufig) {
    zeile += ` Verknüpfung der Kinder über die Fächer: ${prozent(k.verknuepfungsgrad)}. Gesamtzahlen über mehrere Fächer sind vorläufig.`;
  }
  return [zeile];
}

/** Tooltip der Zelle der Matrix: Aufgaben und Kurs-Level getrennt, nie addiert */
export function zelleTitel(z: MatrixZelle): string {
  const teile = [`${fachName(z.fach)}: ${zustandText(z.zustand, z.ruhigSeit)}`];
  if (z.zustand !== "nicht-im-einsatz") {
    teile.push(`Aufgaben im Schuljahr: ${z.aufgabenJahr}, in 4 Wochen: ${z.aufgaben4Wochen}`);
    if (z.kursLevel > 0) teile.push(`Kurs-Level: ${z.kursLevel}`);
    if (z.spieltage > 0) teile.push(`Spieltage: ${z.spieltage}`);
    if (z.letzteAktivitaet) teile.push(`zuletzt aktiv: ${datumKurz(z.letzteAktivitaet)}`);
    if (z.hausaufgabenOffen > 0) teile.push(`offene Hausaufgaben: ${z.hausaufgabenOffen}`);
  }
  return teile.join(". ");
}

/**
 * Die Zeilen unter dem Zustand in der Zelle der Matrix, sichtbar in der Zelle selbst (nicht nur im Tooltip, der auf Tablets und im Druck fehlt, Plan 8.3
 * Grundsatz 3): Aufgaben und Kurs-Level getrennt, nie addiert, damit „0 Aufgaben“ nie unsichtbar neben „aktiv“ steht.
 */
export function zelleZeilen(z: MatrixZelle): string[] {
  if (z.zustand === "nicht-im-einsatz") return [];
  const zeilen = [`Aufgaben: ${z.aufgabenJahr}, in 4 Wochen ${z.aufgaben4Wochen}`];
  if (z.kursLevel > 0) zeilen.push(`Kurs-Level: ${z.kursLevel}`);
  if (z.spieltage > 0) zeilen.push(`Spieltage: ${z.spieltage}`);
  return zeilen;
}

/** Hinweis, wenn Hinweise über mehrere Fächer fehlen, weil ein Fach noch nicht geantwortet hat */
export const HINWEISE_UNVOLLSTAENDIG = "Hinweise über mehrere Fächer und die Reichweite erscheinen, sobald alle Fächer geantwortet haben.";

/** Beschriftung der Spalte „Hinweise“ je Zeile: nur die Zahl, nie ein Ranking */
export const hinweiseKurz = (n: number): string => (n === 0 ? "" : String(n));

export type Sortierung = "name" | "zuletzt" | "hinweise";
export const SORTIERUNGEN: readonly { id: Sortierung; label: string }[] = [
  { id: "name", label: "Name" },
  { id: "zuletzt", label: "zuletzt aktiv" },
  { id: "hinweise", label: "Hinweise" },
];

/** Sortiert nur nach Name, zuletzt aktiv (am längsten ruhig zuerst) oder Zahl der Hinweise; nie nach Menge oder Leistung */
export function sortiere<T extends { name: string; letzteAktivitaet: string | null; hinweise: number }>(zeilen: readonly T[], nach: Sortierung): T[] {
  const name = (a: T, b: T) => a.name.localeCompare(b.name, "de");
  const kopie = [...zeilen];
  if (nach === "name") return kopie.sort(name);
  if (nach === "hinweise") return kopie.sort((a, b) => b.hinweise - a.hinweise || name(a, b));
  return kopie.sort((a, b) => (a.letzteAktivitaet ?? "").localeCompare(b.letzteAktivitaet ?? "") || name(a, b));
}

/** Hausaufgaben pünktlich: „3 von 4“, ohne fällige „keine fällig“ */
export const hausaufgabenText = (h: { faellig: number; puenktlich: number }): string => (h.faellig > 0 ? `${h.puenktlich} von ${h.faellig} pünktlich` : "keine fällig");

/** Kopfzeile des Kindes: Fach-Anzahl in Worten */
export const faecherText = (k: KindGesamt["kacheln"]): string => `${k.aktiveFaecher} von ${k.eingesetzteFaecher} eingesetzten`;

/** Text der Kurz-Meldung, wenn die Ansicht nicht geladen werden konnte */
export function fehlerText(art: "anmeldung" | "keine-berechtigung" | "nicht-gefunden" | "gedrosselt" | "nicht-erreichbar" | "sonst"): string {
  switch (art) {
    case "anmeldung": return "Für diese Ansicht ist eine neue Anmeldung nötig. Bitte einmal abmelden und wieder anmelden.";
    case "keine-berechtigung": return "Für diese Ansicht fehlt die Berechtigung.";
    case "nicht-gefunden": return "Dazu gibt es nichts zu sehen.";
    case "gedrosselt": return "Zu viele Anfragen in kurzer Zeit. Bitte einen Moment warten.";
    case "nicht-erreichbar": return "Die Fächer sind gerade nicht erreichbar. Bitte später erneut versuchen.";
    case "sonst": return "Die Ansicht konnte nicht geladen werden.";
  }
}

// ---------------------------------------------------------------------------------------------------------------------------------------
// Schulübersicht (Paket 12)

/** Der feste Satz unter allen Schulansichten (Plan 8.3 C: Nutzung der Plattform, keine Aussage über Unterricht oder Lehrkräfte) */
export const SCHULE_FUSSZEILE = "Nutzung der Plattform, keine Aussage über Unterricht oder Lehrkräfte.";

/** „n Kinder“ oder „1 Kind“ */
export const kinderText = (n: number): string => `${n} ${n === 1 ? "Kind" : "Kinder"}`;
/** Zelle einer Zählung; `null` heißt weniger als 5 Kinder (Kleine-Zellen-Regel) */
export const zelleText = (n: number | null): string => (n === null ? "weniger als 5" : String(n));

/** Veränderung gegenüber einem früheren Wert als Text („3 mehr“, „2 weniger“, „gleich“), nie als Urteil */
export function unterschiedText(jetzt: number, vorher: number | null): string {
  if (vorher === null) return "";
  const d = jetzt - vorher;
  return d === 0 ? "gleich" : d > 0 ? `${d} mehr` : `${-d} weniger`;
}

/** Zweite Fußzeile der Schulübersicht: Datenstand und, unter 80 Prozent Verknüpfung, der Hinweis „vorläufig“ */
export function schuleFussnote(g: { stand: number; verknuepfungsgrad: number | null; vorlaeufig: boolean; datenAb: string }): string {
  let zeile = `${standText(g.stand)}. Die Daten reichen bis ${datumKurz(g.datenAb, true)} zurück.`;
  if (g.verknuepfungsgrad !== null && g.vorlaeufig) zeile += ` Verknüpfung der Kinder über die Fächer: ${prozent(g.verknuepfungsgrad)}. Zahlen über mehrere Fächer sind vorläufig.`;
  return zeile;
}
