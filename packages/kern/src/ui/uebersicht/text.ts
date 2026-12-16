// Texte und kleine Entscheidungen der fachübergreifenden Ansichten (Paket 11), ohne React und ohne Browser, damit sie in Node getestet werden können.
// Texte an Lehrkräfte: sachlich, neutral oder in der Sie-Form, keine Gedankenstriche. Nie ein Rang, nie ein Vergleich zwischen Kindern, nie eine Note.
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

const zweistellig = (n: number) => String(n).padStart(2, "0");
/** „01.08.2026“ aus JJJJ-MM-TT oder einem Zeitpunkt (ms): dieselbe Form auf Gesprächsbogen, Klassenblatt und Schuljahr, leer ohne gültigen Tag */
export function datumVoll(wert: string | number | null): string {
  if (typeof wert === "number") { const d = new Date(wert); return `${zweistellig(d.getDate())}.${zweistellig(d.getMonth() + 1)}.${d.getFullYear()}`; }
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(wert ?? "");
  return m ? `${m[3]}.${m[2]}.${m[1]}` : "";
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
/** „12 Schultagen“ (nach „vor“ und „seit“), mit `dativ` false „12 Schultage“ */
export const tage = (n: number, dativ = true) => `${n} ${n === 1 ? "Schultag" : dativ ? "Schultagen" : "Schultage"}`;

/** Kurzform für die Zelle der Matrix (schmal, passt in eine Zeile): „aktiv“, „vor 12 Schultagen“, „23 Schultage ruhig“ */
export function zustandKurz(zustand: KindZustand, ruhigSeit: number | null): string {
  switch (zustand) {
    case "aktiv": return "aktiv";
    case "gelegentlich": return ruhigSeit != null ? `vor ${tage(ruhigSeit, true)}` : "gelegentlich";
    case "ruhig": return ruhigSeit != null ? `${tage(ruhigSeit, false)} ruhig` : "ruhig";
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

/** Datenstand: „Stand 14.12.2026, 09:30 Uhr“ */
export function standText(ms: number): string {
  const d = new Date(ms);
  const zwei = (n: number) => String(n).padStart(2, "0");
  return `Stand ${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}, ${zwei(d.getHours())}:${zwei(d.getMinutes())} Uhr`;
}

/** Name einer Klasse zum Anzeigen: „Klasse 7c“ (auch aus „7c“ und „Klasse7c“), ohne Namen Jahrgang, nie ein leerer Platzhalter */
export function klassenAnzeige(name: string | null | undefined, jahrgang?: number | null): string {
  const n = (name ?? "").trim();
  if (!n) return jahrgang != null ? `Klasse (Jahrgang ${jahrgang})` : "Klasse";
  const m = /^Klasse\s*(\d.*)$/i.exec(n);
  if (m) return `Klasse ${m[1]}`;
  if (/^\d{1,2}[a-z]?$/i.test(n)) return `Klasse ${n}`;
  return n;
}

/** „7a“ aus „7a“, „Klasse 7a“ und „Klasse7a“ */
export const klassenName = (name: string): string => name.replace(/^Klasse\s*/i, "").trim() || name;

/**
 * Unterzeile einer Klasse in der Auswahl von „Alle Fächer“: „24 Kinder · Mathe, Physik“, ohne Zahlen der Jahrgang; ohne beides leer.
 * `kinder` und `faecher` kommen nur für eigene Klassen und nur, wenn alle Fächer geantwortet haben.
 */
export function klasseUnterzeile(k: { jahrgang: number | null; kinder?: number | null; faecher?: readonly string[] }): string {
  if (typeof k.kinder === "number") {
    const teile = [kinderText(k.kinder), ...(k.faecher && k.faecher.length ? [k.faecher.map(fachName).join(", ")] : [])];
    return teile.join(" · ");
  }
  return k.jahrgang ? `Jahrgang ${k.jahrgang}` : "";
}

/** Klassen nach Jahrgang (aufsteigend, ohne Jahrgang zuletzt), dann nach Name mit Zahlen als Zahlen */
export function sortiereKlassen<T extends { name: string; jahrgang: number | null }>(klassen: readonly T[]): T[] {
  return [...klassen].sort((a, b) => (a.jahrgang ?? 99) - (b.jahrgang ?? 99) || a.name.localeCompare(b.name, "de", { numeric: true }));
}

const WOCHENTAGE = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
/** „Mo 14.12.“ aus JJJJ-MM-TT */
export function tagMitWochentag(tag: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(tag);
  if (!m) return "";
  const wt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12)).getUTCDay();
  return `${WOCHENTAGE[wt]} ${Number(m[3])}.${Number(m[2])}.`;
}

/** Kalenderwoche (ISO) der Woche, die mit diesem Tag beginnt: „KW 50“ */
export function kalenderwoche(ab: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(ab);
  if (!m) return ab;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  const wt = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - wt);
  const jahrStart = Date.UTC(d.getUTCFullYear(), 0, 1);
  return `KW ${Math.ceil(((d.getTime() - jahrStart) / 86_400_000 + 1) / 7)}`;
}

/**
 * Die feste Fußnote unter der Klasse (Plan 8.3 B, Runde 4 Nr. 15: höchstens zwei feste Fußzeilen, die erste ist der feste Satz FUSSZEILE): Datenstand
 * mit „bekannte Kinder (n)“ und, wenn die Verknüpfung unter 80 Prozent liegt, der Hinweis auf „vorläufig“ in derselben Zeile. Weitere Hinweise stehen
 * nur als Symbol mit Tooltip an der Stelle.
 */
export function fussnoten(k: Pick<KlasseGesamt, "stand" | "bekannteKinder" | "verknuepfungsgrad" | "vorlaeufig">, unverbunden = true): string[] {
  // Den Satz zur Kinderzahl braucht nur, wer Konten ohne Verbindung hat; er steht in einfachen Worten
  let zeile = `${standText(k.stand)}.${unverbunden ? ` ${k.bekannteKinder} Kinder sind die Kinder des Fachs mit den meisten. Weitere Kinder sind vielleicht nur in anderen Fächern angemeldet.` : ""}`;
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
    if (z.letzteAktivitaet) teile.push(`zuletzt aktiv: ${datumKurz(z.letzteAktivitaet).replace(/\.$/, "")}`);
    if (z.hausaufgabenOffen > 0) teile.push(`offene Hausaufgaben: ${z.hausaufgabenOffen}`);
  }
  return teile.join(". ");
}

/**
 * Die Zeilen unter dem Zustand in der Zelle der Matrix, sichtbar in der Zelle selbst (nicht nur im Tooltip, der auf Tablets und im Druck fehlt, Plan 8.3
 * Grundsatz 3). Die Aufgaben stehen als zwei feste Einheiten („54 Aufgaben“, „0 in 4 Wochen“), die nie mitten in der Angabe umbrechen. Bei „nie
 * angemeldet“ oder „nichts zugewiesen“ ohne Aufgaben steht keine Nullzeile. Kurs-Level und Spieltage stehen getrennt, nie addiert.
 */
export function zelleAufgaben(z: MatrixZelle): string[] {
  if (z.zustand === "nicht-im-einsatz") return [];
  if (z.aufgabenJahr === 0 && z.aufgaben4Wochen === 0 && (z.zustand === "nie-angemeldet" || z.zustand === "nichts-zugewiesen")) return [];
  return [`${z.aufgabenJahr}\u00a0gesamt`, `${z.aufgaben4Wochen}\u00a0in\u00a04\u00a0Wo.`];
}
export function zelleZeilen(z: MatrixZelle): string[] {
  if (z.zustand === "nicht-im-einsatz") return [];
  const zeilen: string[] = [];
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
export const SCHULE_FUSSZEILE = "Gezeigt wird, wie die Plattform genutzt wird, nicht wie Lehrkräfte unterrichten.";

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

/** Veränderung als Zahl mit Vorzeichen: „+10“, „−3“, „±0“ (mit echtem Minuszeichen) */
export function unterschiedZahl(jetzt: number, vorher: number | null): string {
  if (vorher === null) return "";
  const d = jetzt - vorher;
  return d === 0 ? "±0" : d > 0 ? `+${d}` : `−${-d}`;
}

/** Veränderung in Prozentpunkten für die Zelle der Fächertabelle: „+3“, „−57“, „±0“ */
export const prozentpunkte = (v: number | null): string => (v === null ? "" : v === 0 ? "±0" : `${v > 0 ? "+" : "−"}${Math.abs(v)}`);

/** Zweite Fußzeile der Schulübersicht: Datenstand und, unter 80 Prozent Verknüpfung, der Hinweis „vorläufig“ */
export function schuleFussnote(g: { stand: number; verknuepfungsgrad: number | null; vorlaeufig: boolean; datenAb: string }): string {
  const d = new Date(g.stand);
  let zeile = `Stand ${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}. Gezählt sind die letzten 12 Monate, seit ${datumKurz(g.datenAb, true)}.`;
  if (g.verknuepfungsgrad !== null && g.vorlaeufig) zeile += ` Verknüpfung der Kinder über die Fächer: ${prozent(g.verknuepfungsgrad)}. Zahlen über mehrere Fächer sind vorläufig.`;
  return zeile;
}

/**
 * Der Vergleichszeitraum der Schulübersicht als Satz ohne doppelten Schlusspunkt (die Daten enden schon mit einem Punkt, „Mo 7.12.“).
 * Jeder Zeitraum steht als Block, der nicht mitten im Datum umbricht (die Teile sind mit geschütztem Leerzeichen verbunden).
 */
export function vergleichsZeitraum(woche: { diese: { von: string; bis: string }; vorher: { von: string; bis: string } | null }): string {
  const nb = (t: string) => t.replace(/ /g, "\u00a0");
  const zeitraum = (z: { von: string; bis: string }) => (z.von === z.bis ? nb(tagMitWochentag(z.von)) : `${nb(tagMitWochentag(z.von))} bis ${nb(tagMitWochentag(z.bis))}`);
  return `${zeitraum(woche.diese)}${woche.vorher ? ` gegen ${zeitraum(woche.vorher)}` : ""}`;
}

/** Kurzer Zeitraum für Spaltenköpfe: „Mo bis Di“ */
export function wochentageKurz(z: { von: string; bis: string } | null): string {
  if (!z) return "";
  const wt = (t: string) => tagMitWochentag(t).split(" ")[0] ?? "";
  return z.von === z.bis ? wt(z.von) : `${wt(z.von)} bis ${wt(z.bis)}`;
}

/**
 * „19 Hinweise zu 11 Kindern“ (Kinder nach Zeile gezählt, Klassenhinweise ohne Kind zählen als Hinweis). Liegt die Zahl der Kinder über der Klassengröße
 * (Konten ohne Verbindung zählen einzeln), steht sie nicht da, sondern der Grund.
 */
export function hinweiseZaehlung(hinweise: readonly { zeile: string | null; name?: string | null }[], klassenGroesse?: number): string {
  const kinder = new Set(hinweise.map((h) => h.zeile).filter((z): z is string => !!z)).size;
  const n = hinweise.length;
  const wort = `${n} ${n === 1 ? "Hinweis" : "Hinweise"}`;
  const namen = new Map(hinweise.filter((h) => h.zeile && h.name).map((h) => [h.zeile, h.name]));
  if ((klassenGroesse !== undefined && kinder > klassenGroesse) || new Set(namen.values()).size < namen.size) return `${wort}. Ein Name kann mehrmals vorkommen: Konten, die noch nicht verbunden sind, zählen einzeln, jeweils mit den Zahlen des genannten Fachs`;
  return `${wort}${kinder > 0 ? ` zu ${kinder} ${kinder === 1 ? "Kind" : "Kindern"}` : ""}`;
}

/** Zeitraum für Spaltenköpfe mit Datum: „14. bis 15.12.“, über einen Monatswechsel „30.11. bis 1.12.“, ein Tag „14.12.“ */
export function zeitraumKurz(z: { von: string; bis: string } | null): string {
  if (!z) return "";
  const t = (tag: string) => /^(\d{4})-(\d{2})-(\d{2})/.exec(tag);
  const v = t(z.von), b = t(z.bis);
  if (!v || !b) return "";
  const bisText = `${Number(b[3])}.${Number(b[2])}.`;
  if (z.von === z.bis) return bisText;
  return v[2] === b[2] ? `${Number(v[3])}. bis ${bisText}` : `${Number(v[3])}.${Number(v[2])}. bis ${bisText}`;
}

/** Läuft die Woche, die mit `ab` (Montag) beginnt, am Tag `heute` noch? */
export function wocheLaeuft(ab: string, heute: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(ab), h = /^(\d{4})-(\d{2})-(\d{2})/.exec(heute);
  if (!m || !h) return false;
  const tage = (Date.UTC(Number(h[1]), Number(h[2]) - 1, Number(h[3])) - Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))) / 86_400_000;
  return tage >= 0 && tage < 7;
}

/** Zusatz „+47 %“ für die Spalte „Unterschied“, nur bei Ausgangswerten ab 20 (bei kleinen Zahlen täuschen Prozente) */
export function unterschiedProzent(jetzt: number, vorher: number | null): string {
  if (vorher === null || vorher < 20 || jetzt === vorher) return "";
  const p = Math.round(((jetzt - vorher) / vorher) * 100);
  return p > 0 ? `+${p} %` : `−${-p} %`;
}

// ---------------------------------------------------------------------------------------------------------------------------------------
// Wochendiagramme am Bildschirm (charts.tsx) und im PDF (server/kennzahlen/druck-daten.ts)

/** Wochen vor der ersten Übung weglassen, aber mindestens `mindestens` Wochen behalten (die letzten) */
export function ohneLeerenAnfang<T extends { wert: number }>(punkte: readonly T[], mindestens = 8): T[] {
  const erste = punkte.findIndex((p) => p.wert > 0);
  const ab = Math.max(0, Math.min(erste < 0 ? 0 : erste, punkte.length - mindestens));
  return punkte.slice(ab);
}

/** Zeichenerklärung unter einem Wochendiagramm; leer, wenn es nichts zu erklären gibt („KW“ und Datum stehen an den Balken). `blatt`: helle statt gestrichelte laufende Woche */
export function legendenZeilen({ ferien, laufend, leer = false, blatt = false }: { ferien: boolean; laufend: boolean; leer?: boolean; blatt?: boolean }): { art: "balken" | "ferien" | "laufend" | "leer"; text: string }[] {
  if (!ferien && !laufend && !leer) return [];
  return [
    { art: "balken", text: "Balken: eine Woche (KW mit Datum des Montags)" },
    ...(ferien ? [{ art: "ferien" as const, text: "Schraffiert: Ferienwoche ohne Übung (mit Übung steht dort ein Balken)" }] : []),
    ...(laufend ? [{ art: "laufend" as const, text: `${blatt ? "Heller Balken" : "Gestrichelt"}: laufende Woche, noch nicht zu Ende` }] : []),
    ...(leer ? [{ art: "leer" as const, text: "Flach: nichts geübt" }] : []),
  ];
}
