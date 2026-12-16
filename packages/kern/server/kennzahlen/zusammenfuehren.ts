// Zusammenführen der Teilergebnisse der Fächer zu den Ansichten „Kind über alle Fächer“ und „Klasse über alle Fächer“ (Plan 8.2 „Zusammenführen“,
// 8.3 A und B, Paket 11a). Reine Funktionen ohne Datenbank, ohne Netz und ohne `@app`: Eingabe sind die Antworten der Fächer (`FachKind`) und ein
// Kalender, Ausgabe ist, was die Oberfläche zeigt. Die Regeln selbst (Zustände, A1 bis A8, Klassen-Effekt) stehen in regeln.ts.
//
// Grundsätze:
// - Zusammengeführt wird nur über die Konto-Person (folgt `merged_into`, das hat schon das Fach getan). Kinder ohne Zuordnung stehen als eigene
//   Zeilen je (Fach, users.id), „nur dieses Fach, nicht verknüpft“. Über Namen wird nie zusammengeführt, höchstens ein Hinweis angezeigt (4.2 Rang 5).
// - Aufgabenzahlen verschiedener Fächer werden nie addiert, bewertet oder in Schwellen verwendet; Kurs-Level stehen daneben.
// - Hinweise A1, A2 und A6 nur bei vollständiger Verknüpfung (jedes eingesetzte Fach hat die Person oder keine unverknüpften Kinder in der Klasse).
// - Nenner „bekannte Kinder“: die größte Kinderzahl eines einzelnen Fachs, nie die Summe der Zeilen.

import { feiertageNds } from "../../src/shared/schoolcalendar.ts";
import {
  BOGEN_THEMEN, MAX_LISTE, MIN_VERKNUEPFUNG,
  type FachGenutzt, type FachHinweis, type FachKennzahlen, type FachKind, type FristZeile, type Gespraechsbogen, type GespraechsbogenAntwort, type KindFachZeile, type KindGesamt, type KindZustand, type KlasseGesamt,
  type MatrixZelle, type MatrixZeile, type MitgliederAntwort, type UebersichtFach, type UebersichtHinweis, type UebersichtStatus, type ZusammenfassungFach,
} from "../../src/shared/kennzahlen.ts";
import {
  REGELN, hinweiseFuerKind, istSchulwoche, montag, ordneHinweise, plusTage, zustandImFach,
  type Kalender, type KindEingabe, type KindFach,
} from "./regeln.ts";

// ---------------------------------------------------------------------------
// Kalender

const wochentag = (tag: string) => (new Date(tag + "T12:00:00Z").getUTCDay() + 6) % 7;

/** Kalender aus Ferienzeiträumen [erster, letzter Tag] und den gesetzlichen Feiertagen (Referenzkalender des ersten Fachs, Plan 8.2) */
export function kalenderAusFerien(ferien: readonly (readonly [string, string])[]): Kalender {
  const frei = (tag: string) => ferien.some(([von, bis]) => tag >= von && tag <= bis) || feiertageNds(Number(tag.slice(0, 4))).has(tag);
  const istSchultag = (tag: string) => wochentag(tag) < 5 && !frei(tag);
  return {
    istSchultag,
    schultageZwischen(von, bis) {
      let n = 0;
      for (let t = plusTage(von, 1); t <= bis; t = plusTage(t, 1)) if (istSchultag(t)) n++;
      return n;
    },
  };
}

// ---------------------------------------------------------------------------
// Runde 2: Vereinigung der Mitglieder

export interface Vereinigung {
  /** Konto-Personen, die mindestens ein Fach als Mitglied der Klasse gemeldet hat (sortiert, ohne Doppelte) */
  personen: string[];
  /** Kürzel der Kinder ohne Konto-Zuordnung je Fach (gelten nur zwischen dem Koordinator und diesem Fach) */
  kuerzel: Map<string, string[]>;
  /** Kinder in den Fach-Klassen, die nicht über IServ zugeordnet sind, je Fach */
  nichtUeberIserv: Map<string, number>;
}

/** Runde 2: Aus den Antworten der Mitglieder-Runde die Menge der Konto-Personen und die Kürzel je Fach bilden */
export function vereinigeMitglieder(antworten: readonly MitgliederAntwort[]): Vereinigung {
  const personen = new Set<string>();
  const kuerzel = new Map<string, string[]>();
  const nicht = new Map<string, number>();
  for (const a of antworten) {
    nicht.set(a.fach, a.nichtUeberIserv ?? 0);
    const eigene: string[] = [];
    for (const m of a.mitglieder) {
      if (m.person) personen.add(m.person);
      else if (m.kuerzel) eigene.push(m.kuerzel);
    }
    kuerzel.set(a.fach, [...new Set(eigene)].sort());
  }
  return { personen: [...personen].sort(), kuerzel, nichtUeberIserv: nicht };
}

/** Eine Liste in Stücke höchstens `MAX_LISTE` Personen (Klassengröße); die Fächer lehnen längere Listen ab */
export function inStuecke<T>(liste: readonly T[], groesse = MAX_LISTE): T[][] {
  const aus: T[][] = [];
  for (let i = 0; i < liste.length; i += groesse) aus.push(liste.slice(i, i + groesse));
  return aus;
}

// ---------------------------------------------------------------------------
// Eingabe der Ansichten: ein Teil je Fach

export interface FachTeil {
  fach: string;
  status: UebersichtStatus;
  /** Fach im Einsatz für diese Klasse bzw. dieses Kind (Antwort des Fachs); `null`, wenn das Fach nichts geliefert hat */
  genutzt: FachGenutzt | null;
  stand?: number;
  veraltet?: boolean;
  kinder: FachKind[];
  nichtUeberIserv: number;
}

/** War für das Kind in diesem Fach etwas zugewiesen oder hat es dort freiwillig geübt? (sonst „nichts zugewiesen“, nie „ruhig“) */
export function warZugewiesen(k: FachKennzahlen): boolean {
  return k.zugewieseneEinheiten > 0 || k.aufgaben.zugewiesen > 0 || k.aufgaben.frei > 0 || k.aktivitaet.tage > 0 || (k.kurse?.offeneKursHA ?? 0) > 0;
}

export const imEinsatz = (t: FachTeil): boolean => t.status === "ok" && !!t.genutzt?.genutzt;

/**
 * Fehlt ein Fach noch (nicht erreichbar oder rechnet noch)? Dann sind alle Regeln, die auf allen eingesetzten Fächern oder auf einem Zeitverlauf über
 * alle Fächer beruhen, nicht belastbar: Ein Kind, das nur im fehlenden Fach übt, stünde sonst als „in keinem Fach geübt“ da (Plan 8.2, Nr. 8).
 * Die Oberfläche zeigt den Zwischenstand sofort, deshalb gilt das schon für jeden Zwischenstand und nicht erst für den Ausfall.
 */
export const fachFehlt = (teile: readonly Pick<FachTeil, "status">[]): boolean => teile.some((t) => t.status === "nicht-erreichbar" || t.status === "wird-gerechnet");

/** Regeln, die bei fehlendem Fach entfallen (A3 hängt nur an einem Fach, A4 ist eine Quote über die bekannten Fächer und bleibt wahr) */
const BRAUCHT_ALLE_FAECHER = new Set<FachHinweis["regel"]>(["A1", "A2", "A5", "A6", "A8"]);

const nameKey = (name: string) => name.trim().toLocaleLowerCase("de").replace(/\s+/g, " ");

/** Schlüssel einer Zeile: Konto-Person, sonst „fach:users.id“ */
export const zeilenSchluessel = (fach: string, k: FachKind): string => k.personId ?? `${fach}:${k.kindId}`;

/** Hat das Kind ab dem Tag `grenze` geübt (alle Arten)? `letzteTage` reicht 28 Tage zurück; ältere Teilergebnisse ohne das Feld zählen mit dem letzten Tag */
export const aktivSeit = (k: FachKennzahlen, grenze: string): boolean => (k.aktivitaet.letzteTage ?? (k.aktivitaet.letzterTag ? [k.aktivitaet.letzterTag] : [])).some((t) => t >= grenze);

/** Kinder mit Übung (alle Arten) in der Woche ab `ab` */
export const uebtenInWoche = (kinder: readonly FachKind[], ab: string): number => kinder.filter((k) => (k.kennzahlen.aktivitaet.wochen.find((w) => w.ab === ab)?.tage ?? 0) > 0).length;

/** Die letzten 12 Kalenderwochen bis heute, nie vor dem Zeitraum (`beginn`): feste Wochen statt der gelieferten, auch eine ohne Übung steht im Verlauf */
export const verlaufWochen = (beginn: string | undefined, heute: string): string[] =>
  (beginn ? Array.from({ length: 12 }, (_, i) => plusTage(montag(heute), (i - 11) * 7)).filter((ab) => plusTage(ab, 6) >= beginn) : []);

/** Vom ersten bis zum letzten Tag aller Zeiträume; `null` ohne einen */
export const zeitraumAus = (zeitraeume: readonly FachKennzahlen["zeitraum"][]): FachKennzahlen["zeitraum"] | null =>
  (zeitraeume.length ? { von: zeitraeume.map((z) => z.von).sort()[0]!, bis: zeitraeume.map((z) => z.bis).sort().at(-1)! } : null);

const letzterTagVon = (k: FachKennzahlen | null): string | null => (k ? k.aktivitaet.letzterTag ?? k.letzteAktivitaet : null);

function matrixZelle(fach: string, k: FachKennzahlen | null, zustand: KindZustand, heute: string, kal: Kalender): MatrixZelle | null {
  if (!k) return null;
  const erste = plusTage(montag(heute), -21);
  const vier = Array.from({ length: 4 }, (_, i) => plusTage(erste, i * 7));
  const wochen = vier.map((ab) => k.wochen.find((w) => w.ab === ab)?.aufgaben ?? 0);
  const letzter = letzterTagVon(k);
  return {
    fach, zustand,
    ruhigSeit: letzter && (zustand === "gelegentlich" || zustand === "ruhig") ? kal.schultageZwischen(letzter, heute) : null,
    aufgabenJahr: k.lerneinheiten.aufgaben,
    aufgaben4Wochen: wochen.reduce((n, x) => n + x, 0),
    kursLevel: k.lerneinheiten.kursLevel,
    spieltage: k.spiele?.spieltage ?? 0,
    wochen,
    letzteAktivitaet: letzter,
    hausaufgabenOffen: k.hausaufgaben.laufend,
  };
}

const unsicherVon = (k: FachKennzahlen): boolean => k.anmeldung.letzteAnmeldung === null || k.anmeldung.letzteAnmeldung.slice(0, 10) < k.zeitraum.von;

const maxTag = (tage: readonly (string | null)[]): string | null => tage.filter((t): t is string => !!t).sort().at(-1) ?? null;

/** Ein Hinweis über alle Fächer nennt bei einer Zeile mit nur einem Konto dessen Fach (`einFach`), denn nur daraus stammen seine Zahlen */
function uebersichtHinweis(h: FachHinweis, zeilen: ReadonlyMap<string, { schluessel: string; name: string; einFach?: string | null }>): UebersichtHinweis {
  const z = h.kindId ? zeilen.get(h.kindId) : undefined;
  return { regel: h.regel, zeile: z?.schluessel ?? null, name: z?.name ?? null, fach: h.fach ?? z?.einFach ?? null, positiv: h.positiv, text: h.text };
}

// ---------------------------------------------------------------------------
// Klasse über alle Fächer

export interface KlasseEingabe {
  gruppenKey: string;
  name: string | null;
  jahrgang: number | null;
  /** Tag der Ansicht (JJJJ-MM-TT) */
  heute: string;
  stand: number;
  kalender: Kalender;
  /** ein Teil je Fach, in der Reihenfolge der Fächer */
  teile: readonly FachTeil[];
}

/** Hinweise nur dieser Regeln für Kinder ohne Konto-Zuordnung: Sie hängen nur an einem Fach, die übrigen bräuchten die anderen Fächer */
const NUR_EIN_FACH = new Set<FachHinweis["regel"]>(["A3", "A4"]);

/** Die Ansicht „Klasse über alle Fächer“ (Matrix, Hinweise, Zusammenfassung, Fristen, Verknüpfung) */
export function fuehreKlasseZusammen(e: KlasseEingabe): KlasseGesamt {
  const { teile, heute, kalender: kal } = e;
  const faecher: UebersichtFach[] = teile.map((t) => {
    const mitKonto = t.kinder.filter((k) => k.personId).length;
    return {
      fach: t.fach, status: t.status, imEinsatz: imEinsatz(t), stand: t.stand, veraltet: t.veraltet,
      verknuepfungsgrad: t.kinder.length ? mitKonto / t.kinder.length : null,
      kinder: t.kinder.length, nichtVerknuepft: t.kinder.length - mitKonto, nichtUeberIserv: t.nichtUeberIserv,
    };
  });
  const unverknuepftJeFach = new Map(faecher.map((f) => [f.fach, f.nichtVerknuepft]));

  // Zeilen: je Konto-Person eine, je unverknüpftem Kind (Fach, users.id) eine eigene
  interface Roh { schluessel: string; personId: string | null; nurFach: { fach: string; kindId: string } | null; name: string; je: Map<string, FachKind> }
  const rohe = new Map<string, Roh>();
  for (const t of teile) {
    for (const k of t.kinder) {
      const schluessel = zeilenSchluessel(t.fach, k);
      let z = rohe.get(schluessel);
      if (!z) {
        z = { schluessel, personId: k.personId, nurFach: k.personId ? null : { fach: t.fach, kindId: k.kindId }, name: k.name, je: new Map() };
        rohe.set(schluessel, z);
      }
      z.je.set(t.fach, k);
    }
  }

  const eingaben = new Map<string, KindEingabe>();
  const zeilen: MatrixZeile[] = [];
  const nachKey = new Map<string, { schluessel: string; name: string; einFach: string | null }>();
  for (const z of rohe.values()) {
    const faecherDesKindes: KindFach[] = teile.map((t) => {
      const k = z.je.get(t.fach) ?? null;
      const einsatz = imEinsatz(t);
      // verknüpft: die Person hat im Fach eine Zeile, oder das Fach hat in dieser Klasse gar keine unverknüpften Kinder (dann ist „keine Zeile“ eindeutig)
      const verknuepft = z.personId !== null && (!!k || (unverknuepftJeFach.get(t.fach) ?? 0) === 0);
      return { fach: t.fach, imEinsatz: einsatz, verknuepft, kennzahlen: k?.kennzahlen ?? null, zugewiesen: k ? warZugewiesen(k.kennzahlen) : false };
    });
    eingaben.set(z.schluessel, { kindId: z.schluessel, faecher: faecherDesKindes });
    nachKey.set(z.schluessel, { schluessel: z.schluessel, name: z.name, einFach: z.je.size === 1 ? [...z.je.keys()][0]! : null });
    const zellen = faecherDesKindes.map((f) => matrixZelle(f.fach, f.kennzahlen, zustandImFach(f, heute, kal), heute, kal));
    const aktiv = zellen.filter((c) => c?.zustand === "aktiv").length;
    const unsichere = [...z.je.values()].map((k) => unsicherVon(k.kennzahlen));
    zeilen.push({
      schluessel: z.schluessel, personId: z.personId, nurFach: z.nurFach, name: z.name, zellen,
      aktiveFaecher: aktiv, eingesetzteFaecher: faecherDesKindes.filter((f) => f.imEinsatz).length,
      hausaufgabenOffen: [...z.je.values()].reduce((n, k) => n + k.kennzahlen.hausaufgaben.laufend, 0),
      letzteAktivitaet: maxTag([...z.je.values()].map((k) => letzterTagVon(k.kennzahlen))),
      unsicher: unsichere.length > 0 && unsichere.every(Boolean), hinweise: 0, evtlDasselbe: null,
    });
  }

  // Hinweise A1 bis A8 je Zeile; Zeilen ohne Konto nur mit den Regeln, die an einem Fach hängen; fehlt ein Fach, entfallen A1, A2, A5, A6 und A8
  const luecke = fachFehlt(teile);
  const alleHinweise: FachHinweis[] = [];
  for (const z of zeilen) {
    const eingabe = eingaben.get(z.schluessel)!;
    const h = hinweiseFuerKind(eingabe, heute, kal).filter((x) => (z.personId !== null || NUR_EIN_FACH.has(x.regel)) && !(luecke && BRAUCHT_ALLE_FAECHER.has(x.regel)));
    z.hinweise = h.length;
    alleHinweise.push(...h);
  }
  const verknuepft = zeilen.filter((z) => z.personId);
  const geordnet = ordneHinweise(alleHinweise, zeilen.length);
  const hinweise = geordnet.alle.map((h) => uebersichtHinweis(h, nachKey));

  // „evtl. dasselbe Kind wie …“: nur Anzeige für nicht verknüpfte Zeilen mit gleichem Namen in anderem Fach, nie gespeichert
  const ohne = zeilen.filter((z) => !z.personId);
  for (const z of ohne) {
    const gleich = ohne.filter((o) => o !== z && o.nurFach!.fach !== z.nurFach!.fach && nameKey(o.name) === nameKey(z.name));
    if (gleich.length) z.evtlDasselbe = `evtl. dasselbe Kind wie in ${[...new Set(gleich.map((o) => o.nurFach!.fach))].join(", ")}`;
  }

  const sortiert = (liste: MatrixZeile[]) => [...liste].sort((a, b) => a.name.localeCompare(b.name, "de") || a.schluessel.localeCompare(b.schluessel));
  const ohneSortiert = [...ohne].sort((a, b) => teile.findIndex((t) => t.fach === a.nurFach!.fach) - teile.findIndex((t) => t.fach === b.nurFach!.fach) || a.name.localeCompare(b.name, "de"));

  // Verknüpfungsgrad und Nenner
  const kinderJeFach = teile.filter((t) => t.status === "ok").map((t) => t.kinder.length);
  const bekannteKinder = kinderJeFach.length ? Math.max(...kinderJeFach) : 0;
  const alleZeilenKinder = teile.filter((t) => t.status === "ok").reduce((n, t) => n + t.kinder.length, 0);
  const mitKontoGesamt = teile.filter((t) => t.status === "ok").reduce((n, t) => n + t.kinder.filter((k) => k.personId).length, 0);
  const grad = alleZeilenKinder ? mitKontoGesamt / alleZeilenKinder : null;
  const vorlaeufig = grad === null || grad < MIN_VERKNUEPFUNG;

  // Reichweite nur bei ausreichender Verknüpfung, über die eingesetzten Fächer, nur verknüpfte Kinder (28 Tage)
  let reichweite: KlasseGesamt["reichweite"] = null;
  if (!vorlaeufig && !luecke) {
    const grenze = plusTage(heute, -27);
    const aktiv28 = (f: KindFach) => !!f.kennzahlen && aktivSeit(f.kennzahlen, grenze);
    reichweite = { keinFach: 0, einFach: 0, mehrere: 0 };
    for (const z of verknuepft) {
      const n = eingaben.get(z.schluessel)!.faecher.filter((f) => f.imEinsatz && aktiv28(f)).length;
      if (n === 0) reichweite.keinFach++; else if (n === 1) reichweite.einFach++; else reichweite.mehrere++;
    }
  }

  // Zusammenfassung je Fach (nur eingesetzte), Wochenverlauf aktiver Kinder (Zustand „aktiv“ bleibt Zustand, die Wochen zählen Kinder mit Aktivität)
  const zusammenfassung: ZusammenfassungFach[] = teile.map((t) => {
    const zeilenDesFachs = t.kinder;
    const wochenMenge = new Set<string>();
    for (const k of zeilenDesFachs) for (const w of k.kennzahlen.aktivitaet.wochen) wochenMenge.add(w.ab);
    const wochen = [...wochenMenge].sort().slice(-12).map((ab) => ({
      ab, aktiveKinder: uebtenInWoche(zeilenDesFachs, ab),
      // Ferienwoche (kein Schultag): das Diagramm schraffiert sie, wenn niemand geübt hat
      ...(istSchulwoche(kal, ab) ? {} : { ferien: true }),
    }));
    const faellig = zeilenDesFachs.reduce((n, k) => n + k.kennzahlen.hausaufgaben.faellig, 0);
    const puenktlich = zeilenDesFachs.reduce((n, k) => n + k.kennzahlen.hausaufgaben.puenktlich, 0);
    const aktiveKinder = zeilenDesFachs.filter((k) => zustandImFach({ fach: t.fach, imEinsatz: imEinsatz(t), verknuepft: !!k.personId, kennzahlen: k.kennzahlen, zugewiesen: warZugewiesen(k.kennzahlen) }, heute, kal) === "aktiv").length;
    return { fach: t.fach, imEinsatz: imEinsatz(t), kinder: zeilenDesFachs.length, aktiveKinder, hausaufgabenPuenktlich: faellig > 0 ? puenktlich / faellig : null, wochen };
  });

  return {
    gruppenKey: e.gruppenKey, name: e.name, jahrgang: e.jahrgang, heute, stand: e.stand,
    faecher,
    zeilen: sortiert(verknuepft), ohneKonto: ohneSortiert,
    bekannteKinder, verknuepfungsgrad: grad, vorlaeufig, reichweite,
    hinweise, hinweiseSichtbar: Math.min(REGELN.maxHinweise, hinweise.length), hinweiseUnvollstaendig: luecke,
    zusammenfassung,
    fristen: fristenleiste(teile, heute),
    nichtVerknuepft: faecher.filter((f) => f.nichtVerknuepft > 0).map((f) => ({ fach: f.fach, n: f.nichtVerknuepft })),
    unsichere: zeilen.filter((z) => z.unsicher).length,
  };
}

/**
 * Fristenleiste (Stufe 1): Kinder mit offener Hausaufgabe, deren nächste Frist in den nächsten 14 Tagen liegt, je Schulwoche und Fach. Nur Zähler und
 * Datum, ohne Wertung der Kinder. Der Vertrag liefert je Kind nur die nächste Frist: Mehrere Fristen eines Kindes zählen einmal (die nächste).
 */
export function fristenleiste(teile: readonly FachTeil[], heute: string): FristZeile[] {
  const bis = plusTage(heute, 14);
  const je = new Map<string, FristZeile>();
  for (const t of teile) {
    for (const k of t.kinder) {
      const frist = k.kennzahlen.hausaufgaben.naechsteFrist;
      if (!frist || frist < heute || frist > bis) continue;
      const woche = montag(frist);
      const schluessel = `${woche}|${t.fach}`;
      const z = je.get(schluessel) ?? { woche, fach: t.fach, offen: 0, naechste: null };
      z.offen++;
      z.naechste = !z.naechste || frist < z.naechste ? frist : z.naechste;
      je.set(schluessel, z);
    }
  }
  return [...je.values()].sort((a, b) => a.woche.localeCompare(b.woche) || a.fach.localeCompare(b.fach));
}

// ---------------------------------------------------------------------------
// Kind über alle Fächer

export interface KindEingabeAnsicht {
  personId: string | null;
  nurFach: { fach: string; kindId: string } | null;
  heute: string;
  stand: number;
  kalender: Kalender;
  /** Name aus den Zeilen der Fächer, sonst der Name aus der Liste der Einzelkinder */
  name: string | null;
  teile: readonly FachTeil[];
}

/** Die Ansicht „Kind über alle Fächer“. Das erste Fach mit einer Zeile liefert den Namen; ein Fach ohne Zeile steht als „keine Daten“. */
export function fuehreKindZusammen(e: KindEingabeAnsicht): KindGesamt {
  const { teile, heute, kalender: kal } = e;
  const zeile = (t: FachTeil): FachKind | null => t.kinder[0] ?? null;
  const fachZeilen: KindFach[] = teile.map((t) => {
    const k = zeile(t);
    return { fach: t.fach, imEinsatz: imEinsatz(t) && !!k, verknuepft: e.personId !== null || !!e.nurFach, kennzahlen: k?.kennzahlen ?? null, zugewiesen: k ? warZugewiesen(k.kennzahlen) : false };
  });
  // vollständig: nur bei Konto-Person und nur dann, wenn kein eingesetztes Fach ohne Zeile ist (das gibt es hier nicht, `imEinsatz` verlangt die Zeile);
  // ein Kind nur eines Fachs (ohne Konto) bekommt keine fachübergreifenden Hinweise A1, A2, A6, A5
  const vollstaendig = e.personId !== null;
  const eingabe: KindEingabe = { kindId: e.personId ?? `${e.nurFach?.fach}:${e.nurFach?.kindId}`, faecher: fachZeilen.map((f) => ({ ...f, verknuepft: vollstaendig })) };
  const luecke = fachFehlt(teile);
  const alle = hinweiseFuerKind(eingabe, heute, kal).filter((h) => (vollstaendig || NUR_EIN_FACH.has(h.regel)) && !(luecke && BRAUCHT_ALLE_FAECHER.has(h.regel)));
  const name = zeile(teile.find((t) => zeile(t)) ?? teile[0]!)?.name ?? e.name ?? "";
  const nachKey = new Map([[eingabe.kindId, { schluessel: eingabe.kindId, name }]]);
  const hinweise = alle.map((h) => uebersichtHinweis(h, nachKey));

  const faecher: KindFachZeile[] = teile.map((t, i) => {
    const f = fachZeilen[i]!;
    const zustand = zustandImFach({ ...f, verknuepft: true }, heute, kal);
    const letzter = letzterTagVon(f.kennzahlen);
    return {
      fach: t.fach, status: t.status, imEinsatz: f.imEinsatz, zustand,
      ruhigSeit: letzter && (zustand === "gelegentlich" || zustand === "ruhig") ? kal.schultageZwischen(letzter, heute) : null,
      kennzahlen: f.kennzahlen, stand: t.stand, veraltet: t.veraltet,
    };
  });

  const eingesetzt = faecher.filter((f) => f.imEinsatz && f.kennzahlen);
  const grenze28 = plusTage(heute, -27);
  const tage28 = new Set<string>();
  for (const f of eingesetzt) for (const t of f.kennzahlen!.aktivitaet.letzteTage ?? []) if (t >= grenze28) tage28.add(t);
  const erste12 = plusTage(montag(heute), -77);
  const wochenMenge = new Set<string>();
  for (const f of eingesetzt) for (const w of f.kennzahlen!.aktivitaet.wochen) if (w.ab >= erste12 && w.tage > 0) wochenMenge.add(w.ab);
  const vier = plusTage(montag(heute), -21);
  const summe = (f: (k: FachKennzahlen) => number) => eingesetzt.reduce((n, x) => n + f(x.kennzahlen!), 0);
  const alleWochen = new Set<string>();
  for (const f of faecher) for (const w of f.kennzahlen?.wochen ?? []) alleWochen.add(w.ab);
  for (const f of faecher) for (const w of f.kennzahlen?.aktivitaet.wochen ?? []) alleWochen.add(w.ab);
  const verlauf = [...alleWochen].sort().slice(-12).map((ab) => ({
    ab, ferien: !istSchulwoche(kal, ab),
    tage: Object.fromEntries(faecher.filter((f) => f.kennzahlen).map((f) => [f.fach, f.kennzahlen!.aktivitaet.wochen.find((w) => w.ab === ab)?.tage ?? 0])),
  }));

  return {
    personId: e.personId, nurFach: e.nurFach, name, heute, stand: e.stand, faecher, vollstaendig,
    kacheln: {
      aufgabenJahr: summe((k) => k.lerneinheiten.aufgaben),
      aufgaben4Wochen: summe((k) => k.wochen.filter((w) => w.ab >= vier).reduce((n, w) => n + w.aufgaben, 0)),
      kursLevel: summe((k) => k.lerneinheiten.kursLevel),
      aktiveTage28: tage28.size,
      aktiveWochen: wochenMenge.size,
      aktiveFaecher: faecher.filter((f) => f.imEinsatz && f.zustand === "aktiv").length,
      eingesetzteFaecher: eingesetzt.length,
      hausaufgaben: { faellig: summe((k) => k.hausaufgaben.faellig), puenktlich: summe((k) => k.hausaufgaben.puenktlich) },
      letzteAktivitaet: maxTag(eingesetzt.map((f) => letzterTagVon(f.kennzahlen))),
      seit: eingesetzt[0]?.kennzahlen?.zeitraum.von ?? faecher.find((f) => f.kennzahlen)?.kennzahlen?.zeitraum.von ?? heute,
    },
    hinweise, hinweiseUnvollstaendig: luecke, verlauf,
    mitgliedschaftUnsicher: faecher.filter((f) => f.kennzahlen).length > 0 && faecher.filter((f) => f.kennzahlen).every((f) => unsicherVon(f.kennzahlen!)),
  };
}

// ---------------------------------------------------------------------------
// Gesprächsbogen (Paket 18)

/** Ein gewähltes Kind: verknüpft (Konto-Person) oder nur in einem Fach (Fach, users.id) */
export interface BogenKind {
  /** Schlüssel der Anfrage, wie `zeilenSchluessel` */
  schluessel: string;
  personId: string | null;
  nurFach: { fach: string; kindId: string } | null;
}

export interface BogenEingabe extends Omit<KlasseEingabe, "gruppenKey" | "name" | "jahrgang"> {
  klasse: GespraechsbogenAntwort["klasse"];
  kinder: readonly BogenKind[];
}

/**
 * Die Daten der Gesprächsbögen: je gewähltem Kind genau ein Bogen. Die Felder werden einzeln übernommen (nie das ganze `FachKennzahlen`), damit ein neues Feld
 * im Vertrag nicht von selbst auf dem Bogen landet. Liefert ein Fach mehr Kinder als gewählt, fallen sie hier weg.
 */
export function fuehreBoegenZusammen(e: BogenEingabe): GespraechsbogenAntwort {
  const { teile, heute, kalender: kal } = e;
  const zeitraeume: FachKennzahlen["zeitraum"][] = [];
  const boegen = e.kinder.map((kind): Gespraechsbogen => {
    // ein nicht verknüpftes Kind hängt nur an seinem Fach, die anderen Fächer gehen seinen Bogen nichts an
    const eigene = kind.nurFach ? teile.filter((t) => t.fach === kind.nurFach!.fach) : teile;
    const zeilen = eigene.flatMap((teil) => {
      const k = teil.kinder.find((x) => (kind.nurFach ? x.kindId === kind.nurFach.kindId : x.personId === kind.personId));
      return k ? [{ teil, k }] : [];
    });
    zeitraeume.push(...zeilen.map((z) => z.k.kennzahlen.zeitraum));
    const eingesetzt = zeilen.filter((z) => imEinsatz(z.teil)).map((z) => ({ fach: z.teil.fach, kz: z.k.kennzahlen }));
    const faecher = eingesetzt.map(({ fach, kz }) => ({
      fach,
      uebungstage: kz.aktivitaet.tage,
      hausaufgaben: { puenktlich: kz.hausaufgaben.puenktlich, spaet: kz.hausaufgaben.spaet, versaeumt: kz.hausaufgaben.versaeumt, offen: kz.hausaufgaben.laufend },
      kursLevel: kz.kurse ? kz.lerneinheiten.kursLevel : null,
      klappt: kz.staerken.slice(0, BOGEN_THEMEN),
      weiter: kz.luecken.slice(0, BOGEN_THEMEN),
    }));
    const wochen = verlaufWochen(eingesetzt.map((f) => f.kz.zeitraum.von).sort()[0], heute);
    return {
      schluessel: kind.schluessel, name: zeilen[0]?.k.name ?? null, nurFach: kind.nurFach?.fach ?? null,
      faecher,
      verlauf: wochen.map((ab) => ({
        ab, ferien: !istSchulwoche(kal, ab),
        tage: Object.fromEntries(eingesetzt.map((f) => [f.fach, f.kz.aktivitaet.wochen.find((w) => w.ab === ab)?.tage ?? 0])),
      })),
      // auch ein Fach ohne Berechtigung oder ohne Schulkonto hat nichts geliefert: „keine Übungsdaten“ wäre dann nicht belegt
      ohneDaten: eigene.every((t) => t.status === "ok" || t.status === "keine-daten") && faecher.every((f) => !f.uebungstage && !f.kursLevel && Object.values(f.hausaufgaben).every((n) => !n)),
    };
  });
  return {
    klasse: e.klasse, heute, stand: e.stand,
    zeitraum: zeitraumAus(zeitraeume),
    faecher: teile.map((t) => ({ fach: t.fach, status: t.status, stand: t.stand, veraltet: t.veraltet, imEinsatz: imEinsatz(t) })),
    boegen,
  };
}
