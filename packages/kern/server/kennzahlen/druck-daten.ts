// Aus den Antworten der fachübergreifenden Ansichten und den geprüften Eingaben der Lehrkraft die Daten der Druckvorlagen (packages/kern/typst/uebersicht-*.typ).
// Rein: keine Datenbank, kein Netz, kein Typst. Sätze, Reihenfolgen und Auswahl kommen aus denselben Logik-Dateien wie der Bildschirm (src/ui/uebersicht/*-logik.ts).
// Alle Texte sind Werte in JSON; die Vorlagen geben sie als Text aus und werten sie nie als Typst-Code aus.
import type { ElternabendAntwort, GespraechsbogenAntwort, KindGesamt, KindZustand, KlasseGesamt, MatrixZeile, MatrixZelle, SchuleGesamt, UebersichtHinweis } from "../../src/shared/kennzahlen.ts";
import { fachName } from "../../src/shared/konto-types.ts";
import type { SchuljahrStand } from "../../src/shared/verwaltung-types.ts";
import {
  BOGEN_BLOECKE, KEINE_ZAHLEN_FACH, OHNE_DATEN_SATZ, THEMEN_MAX, THEMEN_TITEL, TEXT_MAX_ZEICHEN, UEBUNG_SATZ, VERLAUF_SATZ, aenderungVon, anfangsBloecke, begrenzeText, druckbar, fehlendeFaecher, fehltSatz,
  gedruckteThemen, klasseKurz, lesartSatz, liesDatum, nachPlattform, teilSatz, verlaufLegende, verlaufMax, type Aenderungen, type BlockWahl, type BogenAenderung,
} from "../../src/ui/uebersicht/bogen-logik.ts";
import {
  BALKEN_SATZ, OHNE_KAPITEL_SATZ, STUFEN, UEBERSCHRIFT_MAX_ZEICHEN, UNTERSTUETZEN_TITEL, ausgefalleneFaecher, blattLegende, elternabendTitel, gedruckteUeberschrift, geuebtSatz, stufenHoehe, unterstuetzenVon, verlaufLaeuft, type ElternabendTexte,
} from "../../src/ui/uebersicht/elternabend-logik.ts";
import { NICHT_UEBERALL_SATZ, SICHER_SATZ, UNSICHER_SATZ, fachOhneZahlen, fachWerte, kindAuswertung, nurFachKindSatz, type Kachel } from "../../src/ui/uebersicht/kind-logik.ts";
import { FRISTEN_SATZ, FRISTEN_TITEL, KEINE_HINWEISE, KLASSEN_ANSICHTEN, anzahlNichtVerknuepft, fristenZeilen, nichtVerknuepftSatz, reichweiteSatz, reiheLaeuft, zusammenfassungReihen, type KlassenAnsicht } from "../../src/ui/uebersicht/klasse-logik.ts";
import { DOPPELT_SATZ, MATRIX_LEGENDE, OHNE_VERKNUEPFUNG_SATZ, matrixAufbau } from "../../src/ui/uebersicht/matrix-logik.ts";
import {
  REICHWEITE_ZEILEN, SCHULE_SAETZE, einFachKachel, einmalSatz, faecherDerKlassen, heatAufbau, heatStufe, reichweiteKopf, rekordText, schuleVerlauf, spannenMax, v1Kacheln, veraenderungText, vergleichSatz,
} from "../../src/ui/uebersicht/schule-logik.ts";
import {
  FUSSZEILE, HINWEISE_UNVOLLSTAENDIG, SCHULE_FUSSZEILE, SORTIERUNGEN, datumKurz, datumVoll, fussnoten, hinweiseZaehlung, kalenderwoche, kinderText, klassenAnzeige, legendenZeilen, prozent, prozentpunkte,
  schuleFussnote, sortiere, sortiereKlassen, standText, statusHinweis, teilstatus, wocheLaeuft, zeitraumKurz, zelleAufgaben, zelleText, zelleZeilen, zustandKurz, zustandText, type Sortierung,
} from "../../src/ui/uebersicht/text.ts";
import { PUNKT_TITEL, SCHULKONTO_SATZ, STAND_TEXT, geordnet, klassenZeile, offenSatz, punktSatz, schuljahrName } from "../../src/ui/verwaltung/schuljahr-saetze.ts";
import { HttpError } from "../errors.ts";

// --- Eingaben --------------------------------------------------------------------------------------------------------------------------------

const ungueltig = (was: string): never => { throw new HttpError(400, `Ungültige Angabe: ${was}.`, { code: "ungueltig" }); };
const objekt = (wert: unknown, was: string): Record<string, unknown> => {
  if (wert === undefined || wert === null) return {};
  if (typeof wert !== "object" || Array.isArray(wert)) return ungueltig(was);
  return wert as Record<string, unknown>;
};
const schalter = (wert: unknown, was: string): boolean => (wert === undefined ? false : typeof wert === "boolean" ? wert : ungueltig(was));

/** Steuerzeichen, Richtungszeichen, halbe Zeichen und was die Schrift der Vorlagen nicht kennt (druckbar) weg; mehrzeilig bleiben Umbrüche */
function saubererText(wert: unknown, max: number, was: string, mehrzeilig = false): string {
  if (wert === undefined || wert === null) return "";
  if (typeof wert !== "string" || wert.length > max) return ungueltig(was);
  const t = druckbar(wert.replace(/\r\n?/g, "\n").replace(/\t/g, " ").replace(/[\p{Cc}\p{Cs}\p{Co}]/gu, (z) => (z === "\n" ? z : "")).replace(/[\u200b\u200e\u200f\u2028-\u202e\u2060-\u206f\ufe0e\ufe0f\ufeff]/g, ""));
  return mehrzeilig ? t : t.replace(/\s*\n\s*/g, " ");
}

/** Sehr lange Wörter bekommen Stellen, an denen sie umbrechen dürfen (sonst liefen sie über den Rand) */
const brechbar = (t: string, nach = 26): string => druckbar(t).replace(new RegExp(`[^\\s\\u00a0\\u200b]{${nach}}(?=[^\\s\\u00a0\\u200b])`, "gu"), "$&\u200b");
/** Namen und Überschriften stehen groß im Kopf */
const imKopf = (t: string): string => brechbar(t, 15);

/**
 * Ein geändertes Thema schickt die ganze Liste des Fachs mit, auch unveränderte Vorschläge. Das sind Titel von Übungen, in der Werkstatt bis zu 120 Schriftzeichen
 * (höchstens 240 Einheiten in `length`); das Feld selbst nimmt weniger an (THEMA_MAX_ZEICHEN).
 */
const THEMA_MAX_EINGABE = 240;

export interface BogenEingabe { bloecke: BlockWahl; datum: string; aenderungen: Aenderungen; /** Namen aus der Klassenliste, für Bögen, zu denen gerade kein Fach einen Namen liefert */ namen: ReadonlyMap<string, string> }

/** Schalter, Datum und Texte der Bögen; `kinder`: die gewählten Zeilenschlüssel, `faecher`: die Fächer der Plattform */
export function liesBogenEingabe(body: Record<string, unknown>, kinder: readonly string[], faecher: readonly string[]): BogenEingabe {
  const wahl = objekt(body.bloecke, "Blöcke");
  const bloecke: Record<string, boolean> = { ...anfangsBloecke() };
  for (const [k, v] of Object.entries(wahl)) {
    if (!BOGEN_BLOECKE.some((b) => b.id === k) || typeof v !== "boolean") ungueltig("Blöcke");
    bloecke[k] = v as boolean;
  }
  const aenderungen: Record<string, BogenAenderung> = Object.create(null) as Record<string, BogenAenderung>;
  for (const [kind, roh] of Object.entries(objekt(body.aenderungen, "Änderungen"))) {
    if (!kinder.includes(kind)) ungueltig("Änderungen");
    const a = objekt(roh, "Änderungen");
    const themen: Record<string, string[]> = {};
    for (const [k, liste] of Object.entries(objekt(a.themen, "Themen"))) {
      const [block, fach, ...rest] = k.split(":");
      if ((block !== "klappt" && block !== "weiter") || !faecher.includes(fach ?? "") || rest.length > 0 || !Array.isArray(liste) || liste.length > THEMEN_MAX) ungueltig("Themen");
      themen[k] = (liste as unknown[]).map((t) => saubererText(t, THEMA_MAX_EINGABE, "Thema"));
    }
    const text = (feld: "bemerkung" | "vereinbarungen", was: string) => begrenzeText(saubererText(a[feld], TEXT_MAX_ZEICHEN, was, true));
    aenderungen[kind] = { themen, bemerkung: text("bemerkung", "Bemerkung"), vereinbarungen: text("vereinbarungen", "Vereinbarungen") };
  }
  const namen = new Map(Object.entries(objekt(body.namen, "Namen")).map(([kind, name]) => (kinder.includes(kind) ? [kind, saubererText(name, 200, "Namen").trim()] as const : ungueltig("Namen"))));
  return { namen, bloecke: bloecke as unknown as BlockWahl, datum: liesDatum(saubererText(body.datum, 12, "Datum")), aenderungen };
}

export function liesElternabendTexte(body: Record<string, unknown>): ElternabendTexte {
  const oder = (wert: unknown, text: () => string) => (wert === undefined || wert === null ? null : text());
  return {
    ueberschrift: oder(body.ueberschrift, () => saubererText(body.ueberschrift, UEBERSCHRIFT_MAX_ZEICHEN, "Überschrift")),
    unterstuetzen: oder(body.unterstuetzen, () => begrenzeText(saubererText(body.unterstuetzen, TEXT_MAX_ZEICHEN, "Text", true))),
  };
}

/** Schlüssel der ausgeblendeten Abschnitte (Abschnitt.tsx); unbekannte sind wirkungslos */
export function liesAusgeblendet(wert: unknown): ReadonlySet<string> {
  if (wert === undefined) return new Set();
  if (!Array.isArray(wert) || wert.length > 100 || !wert.every((x) => typeof x === "string" && x.length <= 80)) return ungueltig("ausgeblendete Abschnitte");
  return new Set(wert as string[]);
}

export interface KlasseEingabe { ansicht: KlassenAnsicht; sortierung: Sortierung; nurAuffaellig: boolean; ausgeblendet: ReadonlySet<string> }
export function liesKlasseEingabe(body: Record<string, unknown>): KlasseEingabe {
  const ansicht = KLASSEN_ANSICHTEN.find((a) => a === (body.ansicht ?? "hinweise")) ?? ungueltig("Ansicht");
  const sortierung = SORTIERUNGEN.find((s) => s.id === (body.sortierung ?? "name"))?.id ?? ungueltig("Sortierung");
  return { ansicht, sortierung, nurAuffaellig: schalter(body.nurAuffaellig, "Auswahl"), ausgeblendet: liesAusgeblendet(body.ausgeblendet) };
}

export interface SchuleEingabe { mehr: boolean; ausgeblendet: ReadonlySet<string> }
export const liesSchuleEingabe = (body: Record<string, unknown>): SchuleEingabe => ({ mehr: schalter(body.mehr, "Auswahl"), ausgeblendet: liesAusgeblendet(body.ausgeblendet) });

// --- Dateinamen: nie der Name eines Kindes ------------------------------------------------------------------------------------------------------

const UMLAUTE: Record<string, string> = { ä: "ae", ö: "oe", ü: "ue", Ä: "Ae", Ö: "Oe", Ü: "Ue", ß: "ss" };
const dateiTeil = (s: string): string => s.replace(/[äöüÄÖÜß]/g, (z) => UMLAUTE[z]!).normalize("NFKD").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
export const druckDatei = (...teile: readonly string[]): string => `${teile.map(dateiTeil).filter(Boolean).join("-") || "Druck"}.pdf`;

// --- Wochendiagramme ------------------------------------------------------------------------------------------------------------------------------

interface DruckWoche { wert: number; kw: string; datum: string; /** Ferienwoche ohne Übung */ ferien: boolean }
interface DruckReihe { name: string; klein?: string; punkte: DruckWoche[] | null; ohne?: string; max: number; laufend: boolean }
const woche = (w: { ab: string; wert: number; ferien?: boolean }): DruckWoche => ({ wert: w.wert, kw: kalenderwoche(w.ab), datum: datumKurz(w.ab), ferien: !!w.ferien && w.wert === 0 });

// --- Gesprächsbogen ---------------------------------------------------------------------------------------------------------------------------------

export function bogenDruck(antwort: GespraechsbogenAntwort, e: BogenEingabe): unknown {
  const { klasse, zeitraum, heute } = antwort;
  const anzeige = klassenAnzeige(klasse.name, klasse.jahrgang);
  return {
    titel: `${antwort.boegen.length === 1 ? "Gesprächsbogen" : "Gesprächsbögen"} ${anzeige}`,
    fuss: FUSSZEILE,
    klasse: anzeige,
    boegen: antwort.boegen.map((b) => {
      const a = aenderungVon(e.aenderungen, b.schluessel);
      const name = imKopf(b.name ?? e.namen.get(b.schluessel) ?? "").trim();
      const zahlen = b.faecher.length > 0 && !b.ohneDaten;
      const fehlend = fehlendeFaecher(antwort, b);
      const ohneZahlen = fehlend.filter((f) => !b.faecher.some((x) => x.fach === f));
      const mitHa = e.bloecke.hausaufgaben;
      const mitKurs = b.faecher.some((f) => f.kursLevel !== null);
      const laufend = b.verlauf.length > 0 && wocheLaeuft(b.verlauf[b.verlauf.length - 1]!.ab, heute);
      const max = verlaufMax(b);
      const teil = teilSatz(antwort, b);
      // ein ausgefallenes Fach steht an seiner Stelle in der Reihenfolge der Plattform
      const zeilen = nachPlattform<{ fach: string; werte?: (typeof b.faecher)[number] }>(antwort, [...b.faecher.map((f) => ({ fach: f.fach, werte: f })), ...ohneZahlen.map((fach) => ({ fach }))]);
      const themen = (["klappt", "weiter"] as const).flatMap((block) => {
        const liste = e.bloecke[block] ? gedruckteThemen(b, a, block) : [];
        return liste.length > 0 ? [{ titel: THEMEN_TITEL[block], faecher: liste.map((z) => ({ fach: fachName(z.fach), themen: z.themen.map((t) => brechbar(t)) })) }] : [];
      });
      return {
        name: name || null,
        kopf: [
          ["Klasse", klasseKurz(klasse)], ...(zeitraum ? [["Zeitraum", `${datumVoll(zeitraum.von)} bis ${datumVoll(zeitraum.bis)}`]] : []),
          ["Stand", datumVoll(antwort.stand)], ["Gespräch am", e.datum || null],
        ],
        hinweise: [...(teil ? [teil] : []), ...fehlend.map(fehltSatz), ...(b.ohneDaten ? [OHNE_DATEN_SATZ] : [])],
        uebung: e.bloecke.uebung && zahlen ? {
          titel: "Übung je Fach", satz: UEBUNG_SATZ, lesart: lesartSatz(mitHa), hausaufgaben: mitHa ? ["pünktlich", "später", "ohne Abgabe", "noch offen"] : [], kurs: mitKurs,
          zeilen: zeilen.map(({ fach, werte: f }) => (f ? {
            fach: fachName(fach),
            werte: [f.uebungstage, ...(mitHa ? [f.hausaufgaben.puenktlich, f.hausaufgaben.spaet, f.hausaufgaben.versaeumt, f.hausaufgaben.offen] : []), ...(mitKurs ? [f.kursLevel ?? "ohne Kurs"] : [])].map(String),
          } : { fach: fachName(fach), ohne: KEINE_ZAHLEN_FACH })),
        } : null,
        themen,
        verlauf: e.bloecke.verlauf && zahlen && b.verlauf.length > 0 ? {
          titel: "Verlauf", satz: VERLAUF_SATZ,
          reihen: zeilen.map(({ fach, werte }): DruckReihe => (werte
            ? { name: fachName(fach), punkte: b.verlauf.map((w) => woche({ ab: w.ab, wert: w.tage[fach] ?? 0, ferien: w.ferien })), max, laufend }
            : { name: fachName(fach), punkte: null, ohne: KEINE_ZAHLEN_FACH, max, laufend: false })),
          legende: legendenZeilen({ blatt: true, ...verlaufLegende(b, laufend) }),
        } : null,
        kind: e.bloecke.kind,
        bemerkung: brechbar(a.bemerkung.trim()),
        vereinbarungen: e.bloecke.vereinbarungen ? brechbar(a.vereinbarungen.trim()) : null,
        unterschriften: e.bloecke.unterschriften ? ["Kind", "Eltern", "Lehrkraft"] : [],
      };
    }),
  };
}

// --- Elternabend ------------------------------------------------------------------------------------------------------------------------------------

export function elternabendDruck(antwort: ElternabendAntwort, texte: ElternabendTexte): unknown {
  const { klasse, zeitraum, heute, uebung } = antwort;
  const titel = elternabendTitel(klassenAnzeige(klasse.name, klasse.jahrgang));
  const ausgefallen = ausgefalleneFaecher(antwort);
  const ohne = ausgefallen.filter((fach) => !uebung.some((u) => u.fach === fach)).map((fach) => ({ fach, ohne: KEINE_ZAHLEN_FACH }));
  return {
    titel, fuss: FUSSZEILE, ueberschrift: imKopf(gedruckteUeberschrift(texte)),
    kopf: [...(zeitraum ? [["Zeitraum", `${datumVoll(zeitraum.von)} bis ${datumVoll(zeitraum.bis)}`]] : []), ["Stand", datumVoll(antwort.stand)]],
    hinweise: ausgefallen.map(fehltSatz),
    stufen: STUFEN.map((s) => s.achse),
    faecher: nachPlattform<(typeof uebung)[number] | (typeof ohne)[number]>(antwort, [...uebung, ...ohne]).map((f) => ("ohne" in f ? { name: fachName(f.fach), ohne: f.ohne } : {
      name: fachName(f.fach), satz: geuebtSatz(f), diagramm: "Kinder mit Übung je Woche",
      reihe: { name: "", punkte: f.verlauf.map((w) => woche({ ab: w.ab, wert: stufenHoehe(w.stufe), ferien: w.ferien })), max: STUFEN.length - 1, laufend: verlaufLaeuft(f.verlauf, heute) } satisfies DruckReihe,
      kapitelTitel: "Daran wurde geübt", kapitel: f.kapitel.map((t) => brechbar(t)), ohneKapitel: OHNE_KAPITEL_SATZ,
    })),
    balken: BALKEN_SATZ,
    legende: legendenZeilen({ ...blattLegende(antwort), blatt: true }),
    unterstuetzenTitel: UNTERSTUETZEN_TITEL, unterstuetzen: brechbar(unterstuetzenVon(texte).trim()),
  };
}

// --- Ansichten (Kind, Klasse, Schule, Schuljahr) aus Blöcken ---------------------------------------------------------------------------------------------

interface Spalte { titel: string; klein?: string; zahl?: boolean }
interface Zustand { art: KindZustand; text: string }
type Block =
  | { art: "titel"; text: string; stufe: 1 | 2 }
  | { art: "text"; text: string; klein?: boolean }
  | { art: "kasten"; text: string[] }
  | { art: "kacheln"; kacheln: Kachel[] }
  | { art: "hinweise"; mitFach: boolean; zeilen: { positiv: boolean; fach: string; name: string | null; text: string }[] }
  | { art: "punkte"; zeilen: { fett: string; text: string }[] }
  | { art: "tabelle"; spalten: Spalte[]; zeilen: { zellen: string[]; art?: "summe" }[]; /** wenige kurze Zahlen: dicht neben der ersten Spalte */ schmal?: boolean }
  | { art: "wochen"; reihen: DruckReihe[]; legende: { art: string; text: string }[] }
  | { art: "karten"; karten: { titel: string; zustand?: Zustand; text?: string; werte: [string, string][]; anteil?: number; diagramm?: string; reihe?: DruckReihe }[] }
  | { art: "spannen"; zeilen: { name: string; q1: number; q3: number; median: number; max: number; text: string; klassen: { name: string; median: number }[] }[] }
  | { art: "heat"; spalten: string[]; zeilen: { name: string; zellen: { text: string; stufe: number }[] }[] }
  | { art: "matrix"; spalten: { name: string; klein: string }[]; zeilen: MatrixDruckZeile[] }
  | { art: "konten"; zeilen: { name: string; marke: string; zustand: Zustand | null; aufgaben: string; wie: string }[] }
  | { art: "checkliste"; zeilen: { stand: string; titel: string; standText: string; satz: string; klassen: string }[] };
interface MatrixDruckZeile {
  name: string; marken: string[]; zusatz: string[];
  zellen: ({ zustand: Zustand; aufgaben: string; zusatz: string[]; wochen: number[] } | { text: string })[];
  aktiv: string; hausaufgaben: string; zuletzt: string; hinweise: string;
}
interface Ansicht { titel: string; kopf: { art: string; titel: string; meta: string }; vermerk: string; fuss: string[]; seiten: { quer: boolean; bloecke: Block[] }[] }

const VERMERK = "Vertraulich, nur für Lehrkräfte.";
const t1 = (text: string): Block => ({ art: "titel", text, stufe: 1 });
const t2 = (text: string): Block => ({ art: "titel", text, stufe: 2 });
const klein = (text: string): Block => ({ art: "text", text, klein: true });
const wenn = <T>(ja: unknown, liste: () => T[]): T[] => (ja ? liste() : []);

const hinweisBlock = (hinweise: readonly UebersichtHinweis[], mitName: boolean): Block => ({
  art: "hinweise", mitFach: hinweise.some((h) => h.fach),
  zeilen: hinweise.map((h) => ({ positiv: h.positiv, fach: h.fach ? fachName(h.fach) : "Alle Fächer", name: mitName && h.zeile && h.name ? h.name : null, text: h.text })),
});
/** Fächer ohne Auskunft und andere Störungen: ein Kasten über dem Inhalt, mit der Folge für die Gesamtzahlen */
const teilstatusBlock = (zeilen: readonly string[]): Block[] => wenn(zeilen.length > 0, () => [{ art: "kasten", text: [...zeilen, "Die übrigen Fächer sind vollständig. Zahlen über mehrere Fächer sind ohne das fehlende Fach gerechnet."] }]);

export function kindDruck(k: KindGesamt, ausgeblendet: ReadonlySet<string>): Ansicht {
  const a = kindAuswertung(k);
  const da = (id: string) => !ausgeblendet.has(id);
  const kapitel = a.mitDaten.filter((f) => f.kennzahlen.kapitel.length > 0);
  const klasse = k.klasse ? klassenAnzeige(k.klasse.name, k.klasse.jahrgang) : null;
  const bloecke: Block[] = [
    ...teilstatusBlock(teilstatus(k.faecher)),
    ...wenn(k.nurFach, () => [klein(nurFachKindSatz(k.nurFach!.fach))]),
    ...wenn(!k.vollstaendig && !k.nurFach, () => [klein(NICHT_UEBERALL_SATZ)]),
    ...wenn(k.mitgliedschaftUnsicher, () => [klein(UNSICHER_SATZ)]),
    { art: "kacheln", kacheln: a.kacheln },
    ...wenn(da("k-hinweise") && (k.hinweise.length > 0 || k.hinweiseUnvollstaendig || a.staerkenLuecken.length > 0), () => [
      t1("Gesprächsanlässe"),
      ...wenn(k.hinweiseUnvollstaendig, () => [klein(HINWEISE_UNVOLLSTAENDIG)]),
      ...wenn(a.ansprechen.length > 0 && a.laeuftGut.length > 0, () => [t2("Zum Ansprechen")]),
      ...wenn(a.ansprechen.length > 0, () => [hinweisBlock(a.ansprechen, false)]),
      ...wenn(a.laeuftGut.length > 0, () => [t2("Das läuft gut"), hinweisBlock(a.laeuftGut, false)]),
      ...wenn(a.staerkenLuecken.length > 0, (): Block[] => [t2("Je Fach"), { art: "punkte", zeilen: a.staerkenLuecken.map((z) => ({ fett: `${fachName(z.fach)}:`, text: z.text })) }]),
    ]),
    ...wenn(da("k-faecher"), (): Block[] => [t1("Die Fächer"), {
      art: "karten",
      karten: k.faecher.map((f) => ({
        titel: fachName(f.fach), werte: fachWerte(f),
        ...(f.kennzahlen ? { zustand: { art: f.zustand, text: zustandText(f.zustand, f.ruhigSeit) } } : { text: (f.status !== "keine-daten" && statusHinweis(f.fach, f.status)) || fachOhneZahlen(f) }),
      })),
    }]),
    ...wenn(da("k-kapitel") && kapitel.length > 0, () => [
      t1("Übungen je Kapitel"),
      ...kapitel.flatMap((f): Block[] => {
        const summe = (feld: "geuebt" | "gesamt" | "sicher") => f.kennzahlen.kapitel.reduce((n, c) => n + c[feld], 0);
        return [t2(fachName(f.fach)), {
          art: "tabelle", spalten: [{ titel: "Kapitel" }, { titel: "Übungen geübt (von gesamt)", zahl: true }, { titel: "davon sicher", zahl: true }],
          zeilen: [
            ...f.kennzahlen.kapitel.map((c) => ({ zellen: [c.titel, `${c.geuebt} von ${c.gesamt}`, String(c.sicher)] })),
            ...wenn(f.kennzahlen.kapitel.length > 1, () => [{ art: "summe" as const, zellen: ["Alle Kapitel", `${summe("geuebt")} von ${summe("gesamt")}`, String(summe("sicher"))] }]),
          ],
        }];
      }),
      klein(SICHER_SATZ),
    ]),
    ...wenn(da("k-ha") && a.mitDaten.some((f) => f.kennzahlen.hausaufgaben.faellig + f.kennzahlen.hausaufgaben.laufend > 0), (): Block[] => [t1("Hausaufgaben"), {
      art: "tabelle", spalten: [{ titel: "Fach" }, ...["pünktlich", "spät", "versäumt", "offen", "nächste Frist"].map((titel) => ({ titel, zahl: true }))],
      zeilen: [
        ...a.mitDaten.map((f) => { const h = f.kennzahlen.hausaufgaben; return { zellen: [fachName(f.fach), String(h.puenktlich), String(h.spaet), String(h.versaeumt), String(h.laufend), datumKurz(h.naechsteFrist)] }; }),
        ...wenn(a.mitDaten.length > 1, () => [{ art: "summe" as const, zellen: ["Alle Fächer", ...(["puenktlich", "spaet", "versaeumt", "laufend"] as const).map((f) => String(a.haSumme(f))), ""] }]),
      ],
    }]),
    ...wenn(da("k-verlauf") && k.verlauf.length > 0 && a.mitDaten.length > 0, (): Block[] => [
      t1("Verlauf der letzten Wochen"), klein(`Übungstage je Woche, alle Reihen mit derselben Skala (0 bis ${a.verlaufMax}).`),
      {
        art: "wochen", legende: legendenZeilen({ laufend: a.verlaufLaeuft && a.mitDaten.some((f) => (k.verlauf.at(-1)!.tage[f.fach] ?? 0) > 0), blatt: true, ...a.verlaufLegende }),
        reihen: a.mitDaten.map((f) => ({ name: fachName(f.fach), punkte: k.verlauf.map((w) => woche({ ab: w.ab, wert: w.tage[f.fach] ?? 0, ferien: w.ferien })), max: a.verlaufMax, laufend: a.verlaufLaeuft })),
      },
    ]),
  ];
  return {
    titel: "Kind über alle Fächer",
    kopf: {
      art: ["Kind über alle Fächer", ...(klasse ? [klasse] : [])].join(", "), titel: imKopf(k.name || "Kind"),
      meta: `${standText(k.stand)}. Letzte Aktivität: ${k.kacheln.letzteAktivitaet ? datumKurz(k.kacheln.letzteAktivitaet, true) : "keine"}`.replace(/\.?$/, "."),
    },
    vermerk: VERMERK, fuss: [FUSSZEILE], seiten: [{ quer: false, bloecke }],
  };
}

// --- Klasse ---------------------------------------------------------------------------------------------------------------------------------------------

const zustand = (c: MatrixZelle): Zustand => ({ art: c.zustand, text: zustandKurz(c.zustand, c.ruhigSeit) });

function matrixBloecke(k: KlasseGesamt, e: KlasseEingabe): { quer: boolean; bloecke: Block[] } {
  const zeilen = sortiere(k.zeilen, e.sortierung), ohneKonto = sortiere(k.ohneKonto, e.sortierung);
  const m = matrixAufbau(k, zeilen, ohneKonto, e.nurAuffaellig);
  const hinweise = (z: MatrixZeile) => k.hinweise.filter((h) => h.zeile === z.schluessel).length;
  const zeile = (z: MatrixZeile): MatrixDruckZeile => {
    const a = m.angaben(z);
    return {
      name: brechbar(z.name),
      marken: [...(a.untenFaecher.size > 0 ? ["nicht verknüpft"] : []), ...(a.gleicherName ? [`gleicher Name, ${m.faecherDerZeile(z)}`] : [])],
      zusatz: [...(z.evtlDasselbe ? [z.evtlDasselbe] : []), ...(z.unsicher ? ["keine Anmeldung in diesem Schuljahr"] : [])],
      zellen: m.spalten.map(({ f, index }) => {
        const c = z.zellen[index] ?? null;
        if (!c) return { text: f.status !== "ok" ? "fehlt" : a.untenFaecher.has(f.fach) ? "offen" : "·" };
        return { zustand: zustand(c), aufgaben: zelleAufgaben(c).join(" · "), zusatz: zelleZeilen(c), wochen: c.zustand !== "nicht-im-einsatz" && c.wochen.some((n) => n > 0) ? c.wochen : [] };
      }),
      aktiv: a.aktivText, hausaufgaben: z.hausaufgabenOffen > 0 ? String(z.hausaufgabenOffen) : "", zuletzt: datumVoll(z.letzteAktivitaet), hinweise: hinweise(z) > 0 ? String(hinweise(z)) : "",
    };
  };
  const konto = (z: MatrixZeile, c: MatrixZelle | null, marke: string, wie: string) => ({ name: brechbar(z.name), marke, zustand: c ? zustand(c) : null, aufgaben: c ? zelleAufgaben(c).join(" · ") : "", wie });
  const mitFaechern = (z: MatrixZeile) => `${z.name}${m.faecherDerZeile(z) ? ` (${m.faecherDerZeile(z)})` : ""}`;
  const sortiertNach = SORTIERUNGEN.find((s) => s.id === e.sortierung)!.label;
  return {
    quer: m.spalten.length > 2,
    bloecke: [
      t1("Matrix"),
      klein(`Sortiert nach: ${sortiertNach}.${e.nurAuffaellig ? " Gezeigt sind nur Kinder mit Hinweis." : ""}`),
      // gilt für Hinweise und Matrix; unter den Fristen stünde der Satz leicht allein auf der nächsten Seite
      ...wenn(e.ansicht === "hinweise" && anzahlNichtVerknuepft(k) > 0, () => [klein(nichtVerknuepftSatz(k))]),
      ...wenn(m.spalten.length === 0, () => [klein("Für diese Klasse liegen noch keine Daten vor.")]),
      ...wenn(m.spalten.length > 0 && m.gezeigt.length > 0, (): Block[] => [
        {
          art: "matrix", zeilen: m.gezeigt.map(zeile),
          spalten: m.spalten.map(({ f }) => ({ name: fachName(f.fach), klein: f.status === "ok" ? "gesamt · in 4 Wochen" : f.status === "wird-gerechnet" ? "rechnet noch" : "nicht erreichbar" })),
        },
        ...MATRIX_LEGENDE.map(klein),
      ]),
      ...wenn(e.nurAuffaellig && m.gezeigt.length === 0, () => [klein("Zu keinem Kind der Klasse gibt es zurzeit einen Hinweis.")]),
      ...wenn(!e.nurAuffaellig && ohneKonto.length > 0, (): Block[] => [
        t2(`Ohne Verknüpfung zwischen den Fächern (${ohneKonto.length})`), klein(OHNE_VERKNUEPFUNG_SATZ),
        {
          art: "konten", zeilen: ohneKonto.map((z) => {
            const index = k.faecher.findIndex((f) => f.fach === z.nurFach?.fach);
            const oben = m.obenFuer(z);
            return konto(z, z.zellen[index] ?? null, z.nurFach ? `nur in ${fachName(z.nurFach.fach)}` : "", oben.length > 0 ? `Möglicherweise wie ${oben.map(mitFaechern).join(", ")}` : z.evtlDasselbe ?? "");
          }),
        },
      ]),
      ...wenn(!e.nurAuffaellig && m.doppelte.length > 0, (): Block[] => [
        t2(`Vermutlich doppelt (${m.doppelte.length})`), klein(DOPPELT_SATZ),
        { art: "konten", zeilen: m.doppelte.map((z) => konto(z, z.zellen[m.spaltenVon(z)[0] ?? -1] ?? null, m.faecherDerZeile(z), `gehört vermutlich zu ${mitFaechern(m.ersteZeile(z)!)}`)) },
      ]),
    ],
  };
}

/** Eine Zeile je Frist, eine Spalte je Fach: breit und flach, damit die Tabelle auf der Seite der Hinweise Platz findet */
function fristenTabelle(k: KlasseGesamt): Block {
  const zeilen = fristenZeilen(k);
  const faecher = k.faecher.map((f) => f.fach).filter((f) => zeilen.some((z) => z.fach === f));
  const fristen = [...new Set(zeilen.map((z) => z.frist))];
  return {
    // „noch nicht abgegeben“ steht im Satz darüber
    art: "tabelle", schmal: true, spalten: [{ titel: "Frist" }, ...faecher.map((f) => ({ titel: fachName(f), zahl: true }))],
    zeilen: fristen.map((frist) => ({ zellen: [frist, ...faecher.map((f) =>
      zeilen.filter((z) => z.frist === frist && z.fach === f).map((z) => `${z.offen}${z.von !== null ? ` von ${z.von}` : ""}`).join(", "))] })),
  };
}

function hinweiseBloecke(k: KlasseGesamt, e: KlasseEingabe): Block[] {
  const da = (id: string) => !e.ausgeblendet.has(id);
  return [
    ...wenn(da("hinweise"), () => [
      t1("Hinweise der Woche"),
      ...wenn(k.hinweiseUnvollstaendig, () => [klein(HINWEISE_UNVOLLSTAENDIG)]),
      ...wenn(k.hinweise.length === 0 && !k.hinweiseUnvollstaendig, () => [klein(KEINE_HINWEISE)]),
      // auf dem Papier immer alle: Dort gibt es kein „Weitere anzeigen“
      ...wenn(k.hinweise.length > 0, () => [klein(`${hinweiseZaehlung(k.hinweise, k.bekannteKinder)}.`), hinweisBlock(k.hinweise, true)]),
    ]),
    ...wenn(da("fristen") && k.fristen.length > 0, (): Block[] => [t1(FRISTEN_TITEL), klein(FRISTEN_SATZ), fristenTabelle(k)]),
  ];
}

function zusammenfassungBloecke(k: KlasseGesamt): Block[] {
  const faecher = k.zusammenfassung.filter((z) => z.imEinsatz);
  const reichweite = reichweiteSatz(k);
  const { reihen, legende } = zusammenfassungReihen(k);
  return [
    t1("Zusammenfassung je Fach"),
    ...wenn(faecher.length === 0, () => [klein("In dieser Klasse ist zurzeit kein Fach im Einsatz.")]),
    ...wenn(faecher.length > 0, (): Block[] => [
      {
        art: "karten", karten: faecher.map((z) => {
          const punkte = reihen.get(z.fach)!;
          return {
            titel: `${fachName(z.fach)}, ${kinderText(z.kinder)}`, anteil: z.kinder > 0 ? Math.min(1, z.aktiveKinder / z.kinder) : 0,
            // der Balken (anteil) steht dicht unter der ersten Zeile und zeigt deren Wert
            werte: [["Aktiv in 7 Schultagen", `${z.aktiveKinder} von ${z.kinder}`], ["Hausaufgaben pünktlich", z.hausaufgabenPuenktlich === null ? "keine fällig" : prozent(z.hausaufgabenPuenktlich)]],
            diagramm: punkte.length > 0 ? "Kinder mit Übung je Woche" : "Noch keine Daten.",
            ...(punkte.length > 0 ? { reihe: { name: "", punkte: punkte.map(woche), max: Math.max(1, z.kinder), laufend: reiheLaeuft(punkte, k.heute) } } : {}),
          };
        }),
      },
      klein("Die Skala der Balken reicht bis zur Zahl der Kinder im Fach. Ein flacher Strich heißt: in dieser Woche hat kein Kind geübt."),
      { art: "wochen", reihen: [], legende: legendenZeilen({ ...legende, laufend: [...reihen.values()].some((p) => reiheLaeuft(p, k.heute) && p.at(-1)!.wert > 0), blatt: true }) },
    ]),
    ...wenn(reichweite, (): Block[] => [t1("Reichweite"), { art: "text", text: reichweite! }]),
  ];
}

export function klasseDruck(k: KlasseGesamt, e: KlasseEingabe): Ansicht {
  const name = klassenAnzeige(k.name, k.jahrgang);
  const imEinsatz = k.faecher.filter((f) => f.imEinsatz).length;
  const status = teilstatusBlock(teilstatus(k.faecher));
  const matrix = () => matrixBloecke(k, e);
  // Unter den Hinweisen folgt die Matrix, damit beides zusammen mitgenommen werden kann; das ganze PDF hat das Format der Matrix
  const { quer, bloecke } = e.ansicht === "zusammenfassung" ? { quer: false, bloecke: zusammenfassungBloecke(k) } : matrix();
  const alle = [...status, ...(e.ansicht === "hinweise" ? hinweiseBloecke(k, e) : []), ...bloecke, ...fussnoten(k, anzahlNichtVerknuepft(k) > 0).slice(0, 1).map(klein)];
  return {
    titel: `${name} über alle Fächer`,
    kopf: { art: "Klasse über alle Fächer", titel: imKopf(name), meta: `${kinderText(k.bekannteKinder)}, ${imEinsatz} ${imEinsatz === 1 ? "Fach" : "Fächer"} im Einsatz${k.vorlaeufig && k.verknuepfungsgrad !== null ? ", vorläufig" : ""}` },
    vermerk: VERMERK, fuss: [FUSSZEILE], seiten: [{ quer, bloecke: alle }],
  };
}

// --- Schule ---------------------------------------------------------------------------------------------------------------------------------------------

export function schuleDruck(g: SchuleGesamt, e: SchuleEingabe): Ansicht {
  const da = (id: string) => !e.ausgeblendet.has(id);
  const imEinsatz = g.faecher.filter((f) => f.klassenImEinsatz > 0).length;
  const v = schuleVerlauf(g);
  const kinderJeFach = new Map(g.faecherZeilen.map((f) => [f.fach, f.kinder]));
  const klassen = g.klassen ? sortiereKlassen(g.klassen) : [];
  const zahl = (titel: string, kleinText?: string): Spalte => ({ titel, zahl: true, ...(kleinText ? { klein: kleinText } : {}) });
  const tabelle = (spalten: Spalte[], zeilen: string[][]): Block => ({ art: "tabelle", spalten, zeilen: zeilen.map((zellen) => ({ zellen })) });

  const wocheBloecke = (w: NonNullable<SchuleGesamt["woche"]>): Block[] => {
    const werte = (z: { diese: number; vorher: number | null }, von?: number) => [`${z.diese}${von !== undefined && von >= z.diese ? ` von ${von}` : ""}`, ...(w.vorher ? [String(z.vorher ?? ""), veraenderungText(z.diese, z.vorher)] : [])];
    const lehr = w.lehrkraefteMitZuweisung;
    return [
      t1("Diese Woche gegen letzte Schulwoche"), ...wenn(w.hinweis, () => [klein(w.hinweis!)]), klein(vergleichSatz(w, v.laufend)),
      {
        art: "tabelle", spalten: [{ titel: "Fach" }, zahl("diese Woche", zeitraumKurz(w.diese)), ...(w.vorher ? [zahl("letzte Schulwoche", zeitraumKurz(w.vorher)), zahl("Unterschied")] : [])],
        zeilen: [
          { art: "summe", zellen: ["Insgesamt*", ...werte(w.aktiveKinder, g.reichweite?.kinder)] },
          ...w.faecher.map((f) => ({ zellen: [fachName(f.fach), ...werte(f.aktiveKinder, kinderJeFach.get(f.fach))] })),
          ...wenn(lehr, () => [{ zellen: ["Lehrkräfte mit Zuweisung**", ...werte(lehr!)] }]),
        ],
      },
      klein(einmalSatz(w)), ...wenn(lehr, () => [klein(SCHULE_SAETZE.lehrkraefte)]),
    ];
  };

  const weitere = (): Block[] => [
    ...wenn(g.reichweite && da("s-reichweite"), () => [
      t1("Wie viele Fächer nutzt ein Kind?"), klein(reichweiteKopf(g.reichweite!.kinder)),
      tabelle([{ titel: "Genutzte Fächer" }, zahl("Kinder"), zahl("Anteil")], REICHWEITE_ZEILEN.map((t, i) => {
        const n = g.reichweite!.nachFaechern[i] ?? null;
        return [t, zelleText(n), n === null || g.reichweite!.kinder === 0 ? "" : prozent(n / g.reichweite!.kinder)];
      })),
    ]),
    ...wenn(g.vorlaeufig, () => [klein(SCHULE_SAETZE.vorlaeufig)]),
    ...wenn(g.jahrgaenge.length > 0 && da("s-jahrgaenge"), () => [
      t1("Jahrgänge"),
      tabelle([{ titel: "Jahrgang" }, zahl("Kinder"), zahl("Aktiv, 28 Tage"), zahl("Wochen je Kind")], g.jahrgaenge.map((j) => [j.jahrgang === null ? "weitere Jahrgänge" : String(j.jahrgang), String(j.kinder), prozent(j.aktivAnteil), String(j.aktiveWochenMedian)])),
      klein(SCHULE_SAETZE.jahrgaenge),
    ]),
    ...wenn(g.faecherZeilen.length > 0 && da("s-faecher"), () => [
      t1("Fächer im Einsatz"),
      tabelle(
        [{ titel: "Fach" }, zahl("Klassen im Einsatz"), zahl("Kinder"), zahl("Aktiv, 28 Tage"), zahl("Wochen je Kind"), zahl("Veränderung (Pp.)"), ...(g.admin ? [zahl("Kinder mit Zuweisung"), zahl("Hausaufgaben pünktlich")] : [])],
        g.faecherZeilen.map((f) => [
          fachName(f.fach), `${f.klassenImEinsatz} von ${f.klassenGesamt}`, String(f.kinder), String(f.aktiveKinder), String(f.aktiveWochenMedian), prozentpunkte(f.veraenderung),
          ...(g.admin ? [f.zuweisungsAnteil, f.hausaufgabenPuenktlich].map((a) => (a === null ? "" : prozent(a))) : []),
        ]),
      ),
      klein(SCHULE_SAETZE.faecher),
    ]),
    ...wenn(g.v1 && da("s-v1"), (): Block[] => [t1("Verteiltes Üben"), { art: "kacheln", kacheln: v1Kacheln(g.v1!) }, klein(SCHULE_SAETZE.v1)]),
    ...wenn(g.v3 && (g.v3.genauEinFach !== null || g.v3.klassen) && da("s-v3"), (): Block[] => {
      const { genauEinFach, schwerpunkt, klassen: v3 } = g.v3!;
      const faecher = v3 ? faecherDerKlassen(v3) : [];
      return [
        t1("Hauptfach der Kinder"),
        ...wenn(genauEinFach !== null, (): Block[] => [{ art: "kacheln", kacheln: [einFachKachel(genauEinFach!)] }]),
        ...wenn(schwerpunkt.length > 0, () => [klein(SCHULE_SAETZE.hauptfach), tabelle([{ titel: "Hauptfach" }, zahl("Kinder")], schwerpunkt.map((s) => [fachName(s.fach), zelleText(s.kinder)]))]),
        ...wenn(v3 && v3.length > 0, () => [
          klein(`${SCHULE_SAETZE.v3Klassen}.`),
          tabelle([{ titel: "Klasse" }, zahl("Kinder"), ...faecher.map((f) => zahl(fachName(f))), zahl("nur ein Fach")], sortiereKlassen(v3!).map((k) => [
            klassenAnzeige(k.name, k.jahrgang), String(k.kinder), ...faecher.map((f) => { const z = k.faecher.find((x) => x.fach === f); return z ? prozent(z.aktivAnteil) : ""; }), prozent(k.genauEinFach),
          ])),
        ]),
      ];
    }),
    ...wenn(g.v4 && g.v4.length > 0 && da("s-v4"), (): Block[] => [t1("Klassen im Jahrgang"), klein(SCHULE_SAETZE.v4), {
      art: "spannen", zeilen: g.v4!.map((j) => ({
        name: `Jahrgang ${j.jahrgang ?? ""}`.trim(), q1: j.q1, q3: j.q3, median: j.median, max: spannenMax(j), text: `Mittlerer Wert im Jahrgang: ${j.median} Wochen`,
        klassen: j.klassen.map((k) => ({ name: klassenAnzeige(k.name, j.jahrgang), median: k.median })),
      })),
    }]),
    ...wenn(g.v7 && da("s-v7"), () => [
      t1("Einführung der Fächer"), klein(SCHULE_SAETZE.v7),
      tabelle([{ titel: "Monat" }, ...g.v7!.faecher.map((f) => zahl(fachName(f.fach)))], g.v7!.monate.map((m, i) => [m, ...g.v7!.faecher.map((f) => String(f.aktiveKinder[i] ?? 0))])),
      ...wenn(g.v7!.lehrkraefteMitZuweisung !== null, () => [klein(`Lehrkräfte mit mindestens einer Zuweisung im Schuljahr: ${g.v7!.lehrkraefteMitZuweisung}.`)]),
    ]),
    ...wenn(g.heatmap && g.heatmap.length > 0 && da("s-heat"), (): Block[] => {
      const h = heatAufbau(g.heatmap!);
      return [t1("Jahrgang mal Fach"), klein(SCHULE_SAETZE.heat), {
        art: "heat", spalten: ["Jahrgang", ...h.faecher.map(fachName)],
        zeilen: h.jahrgaenge.map((j) => ({
          name: j === null ? "ohne" : String(j),
          zellen: h.faecher.map((f) => {
            const z = g.heatmap!.find((x) => x.jahrgang === j && x.fach === f);
            if (!z || z.zuWenige) return { text: z ? "zu wenige Kinder" : "", stufe: 0 };
            return { text: z.aktivAnteil === null ? "" : prozent(z.aktivAnteil), stufe: heatStufe(z.aktivAnteil) };
          }),
        })),
      }];
    }),
    ...wenn(klassen.length > 0 && da("s-klassen"), () => {
      const faecher = faecherDerKlassen(klassen);
      return [
        t1("Klassen"), klein(SCHULE_SAETZE.klassen),
        tabelle([{ titel: "Klasse" }, zahl("Kinder"), ...faecher.map((f) => ({ titel: fachName(f) })), { titel: "Hinweis" }], klassen.map((k) => [
          klassenAnzeige(k.name, k.jahrgang), String(k.kinder),
          ...faecher.map((f) => { const z = k.faecher.find((x) => x.fach === f); return z ? `${z.aktiveKinder} Kinder aktiv\n${z.aktiveWochenJeKind} Wochen je Kind` : ""; }), k.ruhig ? "zurzeit ruhig" : "",
        ])),
      ];
    }),
    ...wenn(g.rekorde && da("s-rekorde"), (): Block[] => [
      t1("Seit Schuljahresbeginn"), { art: "text", text: `${kinderText(g.rekorde!.kinder)} waren aktiv. Aufgaben und Runden je Fach, nie addiert:` },
      { art: "punkte", zeilen: g.rekorde!.faecher.map((f) => ({ fett: "", text: rekordText(f) })) },
    ]),
  ];

  return {
    titel: "Schulübersicht",
    kopf: {
      art: "Alle Fächer", titel: "Schulübersicht",
      meta: [`${imEinsatz} ${imEinsatz === 1 ? "Fach" : "Fächer"} im Einsatz`, ...(g.reichweite ? [`${kinderText(g.reichweite.kinder)} in diesen Klassen`] : []), ...(g.vorlaeufig ? ["vorläufig"] : [])].join(" · "),
    },
    vermerk: VERMERK, fuss: [SCHULE_FUSSZEILE, schuleFussnote(g)],
    seiten: [{
      quer: false,
      bloecke: [
        ...teilstatusBlock(g.faecher.map((f) => statusHinweis(f.fach, f.status)).filter((t): t is string => !!t)),
        ...wenn(g.woche && da("s-woche"), () => wocheBloecke(g.woche!)),
        ...wenn(da("s-verlauf"), (): Block[] => [t1("Verlauf"), klein(SCHULE_SAETZE.verlauf), {
          art: "wochen", legende: legendenZeilen({ ferien: v.ferien, laufend: v.laufend && v.reihen.some((r) => r.punkte.at(-1)!.wert > 0), leer: v.leer, blatt: true }),
          reihen: v.reihen.map((r) => ({ name: r.name, ...(r.zuletzt !== null ? { klein: `zuletzt ${kinderText(r.zuletzt)}` } : {}), punkte: r.punkte.map(woche), max: r.max, laufend: v.laufend })),
        }]),
        ...wenn(e.mehr, weitere),
      ],
    }],
  };
}

// --- Schuljahr ------------------------------------------------------------------------------------------------------------------------------------------

export function schuljahrDruck(s: SchuljahrStand, jetzt: number): Ansicht {
  const punkte = geordnet(s.punkte);
  const liste = (teil: typeof punkte): Block => ({
    art: "checkliste", zeilen: teil.map((p) => ({
      stand: p.stand, titel: PUNKT_TITEL[p.schluessel], standText: p.stand === "erledigt" ? "" : STAND_TEXT[p.stand], satz: punktSatz(p, s), klassen: brechbar(klassenZeile(p.klassen ?? [])),
    })),
  });
  const erledigt = punkte.filter((p) => p.stand === "erledigt"), rest = punkte.filter((p) => p.stand !== "erledigt");
  return {
    titel: `Schuljahr ${schuljahrName(s.schuljahr)}`,
    kopf: { art: "Verwaltung, Schuljahreswechsel", titel: `Schuljahr ${schuljahrName(s.schuljahr)}`, meta: `${offenSatz(punkte)} Stand: ${datumVoll(jetzt)}.` },
    vermerk: "", fuss: [],
    seiten: [{ quer: false, bloecke: [klein(SCHULKONTO_SATZ), ...wenn(rest.length > 0, () => [liste(rest)]), ...wenn(erledigt.length > 0, () => [t1("Erledigt"), liste(erledigt)])] }],
  };
}
