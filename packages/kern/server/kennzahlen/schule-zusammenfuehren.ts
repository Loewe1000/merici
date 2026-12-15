// Schulübersicht über alle Fächer, reine Zusammenführung (Paket 12, Plan 8.3 C und D). Eingabe sind die Teilergebnisse der Fächer (Stufe 1: SQL-
// Aggregate, Stufe 2: Hausaufgaben und Zuweisungen), die Rechte der Lehrkraft und der Kalender; Ausgabe ist `SchuleGesamt` ohne jede Menge von Kind-
// Schlüsseln, ohne Konto-Personen, ohne Kinder- und Lehrkraftnamen. Ohne `@app` und ohne Datenbank.
//
// Regeln (Plan): Kinder werden über die Konto-Person einmal gezählt (die Fächer liefern verknüpfte Kinder unter `p:<Person>`), Zellen unter 5 Kindern
// fehlen oder werden nach Jahrgang zusammengefasst, Aufgabenzahlen verschiedener Fächer werden nie addiert, es gibt keine Reihenfolge nach Leistung
// und keine Zeitauswertung (keine Minuten, keine Tageszeiten). Unter 80 Prozent Verknüpfung sind die Gesamtzahlen „vorläufig“ und die Reichweite
// und V3 fehlen. Plattform-Admins sehen alles, das Recht `schulzahlen` nur Wochenvergleich, Verlauf, Reichweite, Jahrgangszeilen und schulweite Zahlen.
import type {
  FachFenster, FachSchule, FachSchuleKlasse, SchuleFach, SchuleFachZeile, SchuleGesamt, SchuleHeatZelle, SchuleJahrgang, SchuleKlassenZeile, SchuleRekorde,
  SchuleReichweite, SchuleV1, SchuleV3, SchuleV4Jahrgang, SchuleV7, SchuleVerlauf, SchuleWoche, UebersichtStatus,
} from "../../src/shared/kennzahlen.ts";
import { MIN_VERKNUEPFUNG, MIN_ZELLE } from "../../src/shared/kennzahlen.ts";
import { addiereHaKind, istSchulwoche, letzteSchulwochen, montag, plusTage, type Kalender } from "./regeln.ts";

/** Teilergebnis eines Fachs für die Schulübersicht */
export interface SchuleTeil {
  fach: string;
  /** Stufe 1 (SQL-Aggregate) */
  status: UebersichtStatus;
  /** Stufe 2 (Hausaufgaben, Zuweisungen) */
  stufe2: UebersichtStatus;
  stand?: number;
  veraltet?: boolean;
  s1: FachSchule | null;
  s2: FachSchule | null;
}

export interface SchuleEingabe {
  heute: string;
  stand: number;
  kalender: Kalender;
  /** Plattform-Admin: sieht alles; sonst nur die enge Fassung (`schulzahlen`) */
  admin: boolean;
  teile: readonly SchuleTeil[];
  /** Name und Jahrgang der Klassen nach Gruppen-Schlüssel (`iservKey` der Fach-Klasse); nur für Plattform-Admins gebraucht */
  klassenInfos?: ReadonlyMap<string, { name: string; jahrgang: number | null }>;
  /** Beginn des Schuljahres (JJJJ-08-01), sonst aus `heute` abgeleitet */
  schuljahrAb?: string;
  /** Beginn der Aufbewahrung (frühester Tag der Daten) */
  datenAb?: string;
}

export const schuljahrBeginn = (heute: string): string => {
  const [j, m] = heute.split("-").map(Number) as [number, number];
  return `${m >= 8 ? j : j - 1}-08-01`;
};

const runde1 = (x: number) => Math.round(x * 10) / 10;
const anteil = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 1000) / 1000 : null);
export const median = (liste: readonly number[]): number => {
  if (!liste.length) return 0;
  const s = [...liste].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return runde1(s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2);
};
const quartil = (liste: readonly number[], q: number): number => {
  if (!liste.length) return 0;
  const s = [...liste].sort((a, b) => a - b);
  const pos = (s.length - 1) * q;
  const u = Math.floor(pos);
  return runde1(s[u]! + (s[Math.min(u + 1, s.length - 1)]! - s[u]!) * (pos - u));
};
/**
 * Kleine-Zellen-Regel für Zählungen (mindestens 5 Kinder): Werte von 1 bis 4 werden zu `null` („weniger als 5“). Bleibt nur eine Zelle so verdeckt, ließe sie sich
 * aus der Gesamtzahl zurückrechnen: Dann wird zusätzlich die kleinste übrige Zelle über 0 verdeckt. 0 bleibt stehen („niemand“ ist keine Einzelperson).
 */
export function verdeckeKleineZellen(werte: readonly number[]): (number | null)[] {
  const aus: (number | null)[] = werte.map((n) => (n > 0 && n < MIN_ZELLE ? null : n));
  if (aus.filter((n) => n === null).length === 1) {
    let kleinste = -1;
    aus.forEach((n, i) => { if (n !== null && n > 0 && (kleinste < 0 || n < (aus[kleinste] as number))) kleinste = i; });
    if (kleinste >= 0) aus[kleinste] = null;
  }
  return aus;
}
const wochenTag = (tag: string) => (new Date(tag + "T12:00:00Z").getUTCDay() + 6) % 7;

/** Ein Kind (eine Konto-Person oder ein nicht verknüpftes Kind eines Fachs), über alle Fächer einmal */
interface Person {
  jahrgang: number | null;
  faecher: Set<string>;
  aktiv28: Set<string>;
  wochen: Set<string>;
  wochenFach: Map<string, Set<string>>;
  uebungstage: Map<string, number>;
  klassen: Set<string>;
  mitZuweisung: Set<string>;
}

interface FachDaten {
  teil: SchuleTeil;
  personen: Set<string>;
  einsatzKlassen: FachSchuleKlasse[];
  aktiv: Set<string>;
}

/** Kennt das Konto eine Klasse nicht (Lehrkraft seit Langem nicht angemeldet), dient der Name aus dem Fach als Rückfall */
function mitFachNamen(e: SchuleEingabe): SchuleEingabe {
  const infos = new Map(e.klassenInfos ?? []);
  for (const t of e.teile) {
    for (const k of [...(t.s1?.klassen ?? []), ...(t.s2?.klassen ?? [])]) {
      if (k.iservKey && k.name && !infos.has(k.iservKey)) infos.set(k.iservKey, { name: k.name, jahrgang: k.jahrgang });
    }
  }
  return { ...e, klassenInfos: infos };
}

/** Anzeigename einer Klasse ohne bekannten Namen: nie ein Platzhalter, der in jeder Zeile gleich lautet */
const unbekannteKlasse = (jahrgang: number | null | undefined): string => (jahrgang != null ? `Klasse (Jahrgang ${jahrgang})` : "Klasse (Jahrgang unbekannt)");

/** Schulübersicht aus den Teilergebnissen der Fächer */
export function fuehreSchuleZusammen(eingabe: SchuleEingabe): SchuleGesamt {
  const e = mitFachNamen(eingabe);
  const { heute, kalender } = e;
  const schuljahrAb = e.schuljahrAb ?? schuljahrBeginn(heute);
  const personen = new Map<string, Person>();
  const person = (key: string): Person => {
    let p = personen.get(key);
    if (!p) { p = { jahrgang: null, faecher: new Set(), aktiv28: new Set(), wochen: new Set(), wochenFach: new Map(), uebungstage: new Map(), klassen: new Set(), mitZuweisung: new Set() }; personen.set(key, p); }
    return p;
  };

  // ---- Personen aus Stufe 1 aufbauen ----
  const daten: FachDaten[] = [];
  let fruehesteWoche: string | null = null;
  for (const teil of e.teile) {
    const d: FachDaten = { teil, personen: new Set(), einsatzKlassen: [], aktiv: new Set() };
    daten.push(d);
    const s = teil.s1;
    if (!s || teil.status !== "ok") continue;
    const ab = s.wochenAb;
    if (ab && (!fruehesteWoche || ab < fruehesteWoche)) fruehesteWoche = ab;
    for (const k of s.klassen) {
      if (!k.imEinsatz) continue;
      d.einsatzKlassen.push(k);
      const schluessel = k.alle ?? Object.keys(k.wochenmaske);
      for (const key of schluessel) {
        const p = person(key);
        d.personen.add(key);
        p.faecher.add(teil.fach);
        if (k.jahrgang !== null && p.jahrgang === null) p.jahrgang = k.jahrgang;
        if (k.iservKey) p.klassen.add(k.iservKey);
      }
      for (const key of k.aktiv28 ?? []) { person(key).aktiv28.add(teil.fach); d.aktiv.add(key); }
      if (!ab) continue;
      for (const [key, maske] of Object.entries(k.wochenmaske)) {
        const p = person(key);
        const set = p.wochenFach.get(teil.fach) ?? new Set<string>();
        maske.forEach((an, i) => { if (an) { const w = plusTage(ab, 7 * i); set.add(w); p.wochen.add(w); } });
        p.wochenFach.set(teil.fach, set);
      }
      for (const [key, tage] of Object.entries(k.uebungstage ?? {})) {
        const p = person(key);
        tage.forEach((n, i) => { const w = plusTage(ab, 7 * i); if (n > (p.uebungstage.get(w) ?? 0)) p.uebungstage.set(w, n); });
      }
    }
  }
  for (const d of daten) for (const k of d.teil.s2?.klassen ?? []) for (const key of k.mitZuweisung ?? []) personen.get(key)?.mitZuweisung.add(d.teil.fach);

  const alle = [...personen.values()];

  // ---- Verknüpfung (Paare Fach und Kind mit Konto-Zuordnung) ----
  let paare = 0;
  let verknuepft = 0;
  const fachGrad = new Map<string, number | null>();
  for (const d of daten) {
    let v = 0;
    for (const key of d.personen) if (key.startsWith("p:")) v++;
    paare += d.personen.size;
    verknuepft += v;
    fachGrad.set(d.teil.fach, anteil(v, d.personen.size));
  }
  const verknuepfungsgrad = anteil(verknuepft, paare);
  const vorlaeufig = verknuepfungsgrad !== null && verknuepfungsgrad < MIN_VERKNUEPFUNG;

  // ---- Wochen ----
  const aktuelleWoche = montag(heute);
  const erstesDatum = fruehesteWoche ?? aktuelleWoche;
  const jahrStart = montag(schuljahrAb) < erstesDatum ? erstesDatum : montag(schuljahrAb);
  const zwoelfZurueck = plusTage(aktuelleWoche, -77);
  const verlaufStart = [jahrStart, zwoelfZurueck < erstesDatum ? erstesDatum : zwoelfZurueck].sort()[0]!;
  const wochenListe: string[] = [];
  for (let w = verlaufStart; w <= aktuelleWoche; w = plusTage(w, 7)) wochenListe.push(w);
  const schulWochen = new Set(wochenListe.filter((w) => w >= jahrStart && istSchulwoche(kalender, w)));
  const aktiveWochen = (p: Person) => [...p.wochen].filter((w) => schulWochen.has(w)).length;
  const aktiveWochenFach = (p: Person, fach: string) => [...(p.wochenFach.get(fach) ?? [])].filter((w) => schulWochen.has(w)).length;

  // ---- Verlauf ----
  const verlauf: SchuleVerlauf = {
    wochen: wochenListe.map((ab) => ({ ab, ferien: !istSchulwoche(kalender, ab), schuljahr: ab >= jahrStart })),
    faecher: daten.filter((d) => d.teil.s1 && d.teil.status === "ok").map((d) => ({
      fach: d.teil.fach,
      aktiveKinder: wochenListe.map((w) => { let n = 0; for (const key of d.personen) if (personen.get(key)!.wochenFach.get(d.teil.fach)?.has(w)) n++; return n; }),
    })),
    gesamt: wochenListe.map((w) => alle.filter((p) => p.wochen.has(w)).length),
  };

  // ---- Woche gegen letzte Schulwoche ----
  const woche = berechneWoche(e, daten);

  // ---- Reichweite ----
  let reichweite: SchuleReichweite | null = null;
  if (!vorlaeufig && alle.length >= MIN_ZELLE) {
    const nachFaechern = [0, 0, 0, 0];
    for (const p of alle) nachFaechern[Math.min(3, p.aktiv28.size)]!++;
    reichweite = { kinder: alle.length, nachFaechern: verdeckeKleineZellen(nachFaechern) };
  }

  // ---- Jahrgangszeilen (alle Fächer, ohne Fachspalte) ----
  const jahrgaenge = jahrgangZeilen(alle, aktiveWochen);

  // ---- Fächer und Fächerzeilen ----
  const faecher: SchuleFach[] = daten.map((d) => ({
    fach: d.teil.fach, status: d.teil.status, stufe2: d.teil.stufe2, stand: d.teil.stand, veraltet: d.teil.veraltet,
    klassen: d.teil.s1?.klassenZahl?.gesamt ?? 0, klassenImEinsatz: d.teil.s1?.klassenZahl?.imEinsatz ?? d.einsatzKlassen.length,
    kinder: d.personen.size, verknuepfungsgrad: fachGrad.get(d.teil.fach) ?? null,
  }));
  const recht = letzteSchulwochen(kalender, heute, 8, false);
  const neu4 = new Set(recht.slice(0, 4));
  const alt4 = new Set(recht.slice(4, 8));
  // Plan 8.3 C (Übersichten Runde 3, Nr. 14): Das Recht `schulzahlen` sieht aus dem Fächervergleich nur den Verlauf (aktive Kinder je Woche und Fach, oben) und die
  // Reichweite. Kinder, aktive Kinder, aktive Wochen (Median) und Veränderung je Fach nebeneinander wären bei wenigen Lehrkräften je Fach faktisch ein Vergleich
  // von Lehrkräften: Ohne Plattform-Admin bleibt die Tabelle leer.
  const faecherZeilen: SchuleFachZeile[] = !e.admin ? [] : daten.filter((d) => d.teil.s1 && d.teil.status === "ok" && d.personen.size >= MIN_ZELLE).map((d) => {
    const f = d.teil.fach;
    const kinder = [...d.personen].map((k) => personen.get(k)!);
    const wochenAktiv = kinder.map((p) => aktiveWochenFach(p, f)).filter((n) => n > 0);
    const imFenster = (set: Set<string>) => kinder.filter((p) => [...(p.wochenFach.get(f) ?? [])].some((w) => set.has(w))).length;
    const veraenderung = recht.length >= 8 ? Math.round((imFenster(neu4) - imFenster(alt4)) / kinder.length * 100) : null;
    const s2 = d.teil.s2;
    const z2 = d.teil.stufe2 === "ok" && s2 ? stufe2Zahlen(s2) : null;
    return {
      fach: f, kinder: kinder.length, aktiveKinder: d.aktiv.size, aktiveWochenMedian: median(wochenAktiv),
      klassenImEinsatz: d.teil.s1!.klassenZahl?.imEinsatz ?? d.einsatzKlassen.length, klassenGesamt: d.teil.s1!.klassenZahl?.gesamt ?? d.einsatzKlassen.length,
      veraenderung,
      aktivAnteilMitZuweisung: z2?.aktivAnteilMitZuweisung ?? null, zuweisungsAnteil: z2?.zuweisungsAnteil ?? null, hausaufgabenPuenktlich: z2?.hausaufgabenPuenktlich ?? null,
    };
  });

  // ---- Nur Plattform-Admins ----
  const heatmap = e.admin ? heatmapZellen(daten, personen, aktiveWochenFach) : null;
  const klassen = e.admin ? klassenZeilen(e, daten, personen, aktiveWochenFach) : null;

  const v1 = berechneV1(e, daten, alle);
  const v3 = berechneV3(e, daten, personen, aktiveWochenFach, vorlaeufig);
  const v4 = e.admin ? berechneV4(e, personen, aktiveWochen) : null;
  const v7 = berechneV7(e, daten);
  const rekorde = berechneRekorde(e, daten, alle, schulWochen);

  const stand = Math.min(e.stand, ...e.teile.map((t) => t.stand ?? e.stand));
  return {
    heute, stand, schuljahrAb, datenAb: e.datenAb ?? plusTage(heute, -364), admin: e.admin, faecher, verknuepfungsgrad, vorlaeufig,
    woche, verlauf, reichweite, jahrgaenge, faecherZeilen, heatmap, klassen,
    v1, v3, v4, v7, rekorde,
  };
}

// ---------------------------------------------------------------------------------------------------------------------------------------

/** Diese Woche gegen die letzte Schulwoche. Ferien oder Feiertag (ein Werktag, der kein Schultag ist) in einer der beiden Wochen: kein Vergleich. */
export function vergleichsWoche(kal: Kalender, heute: string): { diese: { von: string; bis: string }; vorher: { von: string; bis: string } | null; ferien: boolean } {
  const von = montag(heute);
  const tage = Math.min(wochenTag(heute), 4);
  const dieseWerktage = Array.from({ length: tage + 1 }, (_, i) => plusTage(von, i));
  const vorherAb = plusTage(von, -7);
  const vorherWerktage = Array.from({ length: tage + 1 }, (_, i) => plusTage(vorherAb, i));
  const ferien = [...dieseWerktage, ...vorherWerktage].some((t) => !kal.istSchultag(t));
  const diese = { von, bis: heute };
  return { diese, vorher: ferien ? null : { von: vorherAb, bis: plusTage(vorherAb, wochenTag(heute)) }, ferien };
}

function berechneWoche(e: SchuleEingabe, daten: readonly FachDaten[]): SchuleWoche | null {
  const v = vergleichsWoche(e.kalender, e.heute);
  const mitWoche = daten.filter((d) => d.teil.s1?.woche && d.teil.status === "ok");
  if (!mitWoche.length) return null;
  const zusammen = (f: (w: NonNullable<FachSchule["woche"]>) => FachFenster | null): Set<string> => {
    const s = new Set<string>();
    for (const d of mitWoche) for (const k of f(d.teil.s1!.woche!)?.aktive ?? []) s.add(k);
    return s;
  };
  const lehrkraefte = (f: (w: NonNullable<FachSchule["woche"]>) => FachFenster | null): Set<string> => {
    const s = new Set<string>();
    for (const d of mitWoche) for (const k of f(d.teil.s1!.woche!)?.lehrkraefte ?? []) s.add(k);
    return s;
  };
  const hatVorher = !v.ferien && mitWoche.some((d) => d.teil.s1!.woche!.vorher);
  const vorher = (w: NonNullable<FachSchule["woche"]>) => (hatVorher ? w.vorher : null);
  return {
    entfaellt: !hatVorher,
    hinweis: v.ferien ? "Ferien oder Feiertag in einer der beiden Wochen: kein Vergleich mit der letzten Schulwoche." : hatVorher ? null : "Keine Vergleichswoche vorhanden.",
    diese: v.diese,
    vorher: hatVorher ? v.vorher : null,
    aktiveKinder: { diese: zusammen((w) => w.diese).size, vorher: hatVorher ? zusammen(vorher).size : null },
    faecher: mitWoche.map((d) => {
      const w = d.teil.s1!.woche!;
      const summe = (f: FachFenster | null) => (f ? f.aufgaben.zugewiesen + f.aufgaben.frei : null);
      return {
        fach: d.teil.fach,
        aktiveKinder: { diese: w.diese.aktive.length, vorher: hatVorher && w.vorher ? w.vorher.aktive.length : null },
        aufgaben: { diese: summe(w.diese) ?? 0, vorher: hatVorher ? summe(w.vorher) : null },
      };
    }),
    lehrkraefteMitZuweisung: e.admin ? { diese: lehrkraefte((w) => w.diese).size, vorher: hatVorher ? lehrkraefte(vorher).size : null } : null,
  };
}

/** Jahrgangszeilen: Zellen unter 5 Kindern werden zu einer Zeile „weitere Jahrgänge“ (jahrgang null) zusammengelegt, bleibt auch sie darunter, entfallen sie */
function jahrgangZeilen(alle: readonly Person[], aktiveWochen: (p: Person) => number): SchuleJahrgang[] {
  const gruppen = new Map<number | null, Person[]>();
  for (const p of alle) gruppen.set(p.jahrgang, [...(gruppen.get(p.jahrgang) ?? []), p]);
  const zeile = (jahrgang: number | null, liste: readonly Person[]): SchuleJahrgang => ({
    jahrgang, kinder: liste.length, aktivAnteil: anteil(liste.filter((p) => p.aktiv28.size > 0).length, liste.length) ?? 0, aktiveWochenMedian: median(liste.map(aktiveWochen)),
  });
  const aus: SchuleJahrgang[] = [];
  const rest: Person[] = [];
  for (const [j, liste] of gruppen) { if (j !== null && liste.length >= MIN_ZELLE) aus.push(zeile(j, liste)); else rest.push(...liste); }
  if (rest.length >= MIN_ZELLE) aus.push(zeile(null, rest));
  return aus.sort((a, b) => (a.jahrgang ?? 99) - (b.jahrgang ?? 99));
}

function stufe2Zahlen(s2: FachSchule): { aktivAnteilMitZuweisung: number | null; zuweisungsAnteil: number | null; hausaufgabenPuenktlich: number | null } {
  const mit = new Set<string>();
  const alleKinder = new Set<string>();
  const aktiv = new Set<string>();
  const haListen: (Record<string, number[]> | undefined)[] = [];
  for (const k of s2.klassen) {
    if (!k.imEinsatz) continue;
    for (const key of k.alle ?? []) alleKinder.add(key);
    for (const key of k.mitZuweisung ?? []) mit.add(key);
    for (const key of k.aktiv28 ?? []) aktiv.add(key);
    haListen.push(k.haKind);
  }
  if (alleKinder.size < MIN_ZELLE) return { aktivAnteilMitZuweisung: null, zuweisungsAnteil: null, hausaufgabenPuenktlich: null };
  let faellig = 0;
  let puenktlich = 0;
  for (const z of Object.values(addiereHaKind(haListen))) { faellig += z[0] ?? 0; puenktlich += z[1] ?? 0; }
  return {
    zuweisungsAnteil: anteil(mit.size, alleKinder.size),
    aktivAnteilMitZuweisung: mit.size >= MIN_ZELLE ? anteil([...mit].filter((k) => aktiv.has(k)).length, mit.size) : null,
    hausaufgabenPuenktlich: faellig >= MIN_ZELLE ? anteil(puenktlich, faellig) : null,
  };
}

function heatmapZellen(daten: readonly FachDaten[], personen: ReadonlyMap<string, Person>, wochenFach: (p: Person, fach: string) => number): SchuleHeatZelle[] {
  const aus: SchuleHeatZelle[] = [];
  for (const d of daten) {
    if (!d.teil.s1 || d.teil.status !== "ok") continue;
    const nachJahrgang = new Map<number | null, Person[]>();
    for (const key of d.personen) { const p = personen.get(key)!; nachJahrgang.set(p.jahrgang, [...(nachJahrgang.get(p.jahrgang) ?? []), p]); }
    for (const [jahrgang, liste] of nachJahrgang) {
      if (liste.length < MIN_ZELLE) { aus.push({ jahrgang, fach: d.teil.fach, kinder: 0, zuWenige: true, aktivAnteil: null, aktiveWochenJeKind: null }); continue; }
      aus.push({
        jahrgang, fach: d.teil.fach, kinder: liste.length, zuWenige: false,
        aktivAnteil: anteil(liste.filter((p) => p.aktiv28.has(d.teil.fach)).length, liste.length),
        aktiveWochenJeKind: median(liste.map((p) => wochenFach(p, d.teil.fach))),
      });
    }
  }
  return aus.sort((a, b) => (a.jahrgang ?? 99) - (b.jahrgang ?? 99) || a.fach.localeCompare(b.fach));
}

/** Klassen (nur Plattform-Admins), alphabetisch nach Name, nie nach Leistung; nur Klassen mit mindestens 5 Kindern */
function klassenZeilen(e: SchuleEingabe, daten: readonly FachDaten[], personen: ReadonlyMap<string, Person>, wochenFach: (p: Person, fach: string) => number): SchuleKlassenZeile[] {
  const proKlasse = new Map<string, { jahrgang: number | null; kinder: Set<string>; faecher: { fach: string; aktiv: number; wochen: number[] }[] }>();
  for (const d of daten) {
    for (const k of d.einsatzKlassen) {
      if (!k.iservKey || k.zusammengefasst) continue;
      const z = proKlasse.get(k.iservKey) ?? { jahrgang: k.jahrgang, kinder: new Set<string>(), faecher: [] };
      for (const key of k.alle ?? []) z.kinder.add(key);
      const aktive = k.aktiv28 ?? [];
      const wochen = Object.keys(k.wochenmaske).map((key) => wochenFach(personen.get(key)!, d.teil.fach)).filter((n) => n > 0);
      z.faecher.push({ fach: d.teil.fach, aktiv: aktive.length, wochen });
      proKlasse.set(k.iservKey, z);
    }
  }
  const aus: SchuleKlassenZeile[] = [];
  for (const [key, z] of proKlasse) {
    if (z.kinder.size < MIN_ZELLE) continue;
    const info = e.klassenInfos?.get(key);
    aus.push({
      gruppenKey: key, name: info?.name ?? unbekannteKlasse(info?.jahrgang ?? z.jahrgang), jahrgang: info?.jahrgang ?? z.jahrgang, kinder: z.kinder.size,
      faecher: z.faecher.map((f) => ({ fach: f.fach, aktiveKinder: f.aktiv, aktiveWochenJeKind: median(f.wochen) })).sort((a, b) => a.fach.localeCompare(b.fach)),
      ruhig: z.faecher.every((f) => f.aktiv === 0),
    });
  }
  return aus.sort((a, b) => a.name.localeCompare(b.name, "de", { numeric: true }) || a.gruppenKey.localeCompare(b.gruppenKey));
}

/** V1: verteiltes statt gebündeltes Üben */
function berechneV1(e: SchuleEingabe, daten: readonly FachDaten[], alle: readonly Person[]): SchuleV1 | null {
  if (alle.length < MIN_ZELLE) return null;
  const letzte6 = letzteSchulwochen(e.kalender, e.heute, 6, false);
  let regelmaessig: number | null = null;
  if (letzte6.length === 6) {
    const gut = alle.filter((p) => letzte6.filter((w) => (p.uebungstage.get(w) ?? 0) >= 2).length >= 4).length;
    regelmaessig = anteil(gut, alle.length);
  }
  let vor = 0;
  let gesamt = 0;
  for (const d of daten) for (const k of d.einsatzKlassen) if (k.fristAufgaben) { vor += k.fristAufgaben.vorFrist; gesamt += k.fristAufgaben.gesamt; }
  return { kinder: alle.length, regelmaessig, vorFrist: gesamt > 0 ? anteil(vor, gesamt) : null };
}

/** V3: Fachprofil; schulweit und (nur Admins) je Klasse */
function berechneV3(e: SchuleEingabe, daten: readonly FachDaten[], personen: ReadonlyMap<string, Person>, wochenFach: (p: Person, fach: string) => number, vorlaeufig: boolean): SchuleV3 | null {
  const aktive = [...personen.values()].filter((p) => p.aktiv28.size > 0);
  let genauEinFach: number | null = null;
  const schwerpunkt = new Map<string, number>();
  if (!vorlaeufig && aktive.length >= MIN_ZELLE) {
    genauEinFach = anteil(aktive.filter((p) => p.aktiv28.size === 1).length, aktive.length);
    for (const p of aktive) {
      const nach = [...p.aktiv28].map((f) => ({ f, n: wochenFach(p, f) })).sort((a, b) => b.n - a.n);
      if (nach.length && (nach.length === 1 || nach[0]!.n > nach[1]!.n)) schwerpunkt.set(nach[0]!.f, (schwerpunkt.get(nach[0]!.f) ?? 0) + 1);
    }
  }
  const klassen: NonNullable<SchuleV3["klassen"]> = [];
  if (e.admin) {
    const nachKlasse = new Map<string, Set<string>>();
    for (const [key, p] of personen) for (const k of p.klassen) nachKlasse.set(k, (nachKlasse.get(k) ?? new Set()).add(key));
    for (const [gk, kinder] of nachKlasse) {
      if (kinder.size < MIN_ZELLE) continue;
      const info = e.klassenInfos?.get(gk);
      const eigene = [...kinder].map((k) => personen.get(k)!);
      const aktiveKlasse = eigene.filter((p) => p.aktiv28.size > 0);
      const faecher = daten.filter((d) => d.einsatzKlassen.some((k) => k.iservKey === gk && !k.zusammengefasst)).map((d) => ({
        fach: d.teil.fach, aktivAnteil: anteil(eigene.filter((p) => p.aktiv28.has(d.teil.fach)).length, eigene.length) ?? 0,
      }));
      if (!faecher.length) continue;
      klassen.push({
        gruppenKey: gk, name: info?.name ?? unbekannteKlasse(info?.jahrgang ?? eigene.find((p) => p.jahrgang !== null)?.jahrgang), jahrgang: info?.jahrgang ?? eigene.find((p) => p.jahrgang !== null)?.jahrgang ?? null, kinder: kinder.size,
        faecher: faecher.sort((a, b) => a.fach.localeCompare(b.fach)), genauEinFach: anteil(aktiveKlasse.filter((p) => p.aktiv28.size === 1).length, aktiveKlasse.length) ?? 0,
      });
    }
    klassen.sort((a, b) => a.name.localeCompare(b.name, "de", { numeric: true }));
  }
  const nachFach = [...schwerpunkt].sort((a, b) => a[0].localeCompare(b[0]));
  const verdeckt = verdeckeKleineZellen(nachFach.map(([, n]) => n));
  return { genauEinFach, schwerpunkt: nachFach.map(([fach], i) => ({ fach, kinder: verdeckt[i]! })), klassen: e.admin ? klassen : null };
}

/** V4: aktive Wochen je Kind im Jahrgang, die Klassen als Marke darin (alphabetisch). Jahrgänge und Klassen unter 5 Kindern entfallen. */
function berechneV4(e: SchuleEingabe, personen: ReadonlyMap<string, Person>, aktiveWochen: (p: Person) => number): SchuleV4Jahrgang[] {
  const nachJahrgang = new Map<number, Person[]>();
  for (const p of personen.values()) if (p.jahrgang !== null) nachJahrgang.set(p.jahrgang, [...(nachJahrgang.get(p.jahrgang) ?? []), p]);
  const nachKlasse = new Map<string, Person[]>();
  for (const p of personen.values()) for (const k of p.klassen) nachKlasse.set(k, [...(nachKlasse.get(k) ?? []), p]);
  const aus: SchuleV4Jahrgang[] = [];
  for (const [jahrgang, liste] of nachJahrgang) {
    if (liste.length < MIN_ZELLE) continue;
    const werte = liste.map(aktiveWochen);
    const klassen: SchuleV4Jahrgang["klassen"] = [];
    for (const [gk, kinder] of nachKlasse) {
      const info = e.klassenInfos?.get(gk);
      const jg = info?.jahrgang ?? kinder.find((p) => p.jahrgang !== null)?.jahrgang ?? null;
      if (jg !== jahrgang || kinder.length < MIN_ZELLE) continue;
      klassen.push({ name: info?.name ?? unbekannteKlasse(jg), median: median(kinder.map(aktiveWochen)) });
    }
    klassen.sort((a, b) => a.name.localeCompare(b.name, "de", { numeric: true }));
    aus.push({ jahrgang, kinder: liste.length, median: median(werte), q1: quartil(werte, 0.25), q3: quartil(werte, 0.75), klassen });
  }
  return aus.sort((a, b) => (a.jahrgang ?? 99) - (b.jahrgang ?? 99));
}

/** V7: Einführung der Fächer, aktive Kinder je Monat und Fach seit dem ersten Monat mit Aktivität */
function berechneV7(e: SchuleEingabe, daten: readonly FachDaten[]): SchuleV7 | null {
  const mitMonaten = daten.filter((d) => d.teil.s1?.monate?.length && d.teil.status === "ok");
  if (!mitMonaten.length) return null;
  const alleMonate = new Set<string>();
  for (const d of mitMonaten) for (const m of d.teil.s1!.monate!) alleMonate.add(m.monat);
  const monate = [...alleMonate].sort();
  const lehrkraefte = new Set<string>();
  for (const d of mitMonaten) for (const k of d.teil.s1!.lehrkraefte ?? []) lehrkraefte.add(k);
  return {
    monate,
    faecher: mitMonaten.map((d) => ({ fach: d.teil.fach, aktiveKinder: monate.map((m) => d.teil.s1!.monate!.find((x) => x.monat === m)?.aktiveKinder ?? 0) })),
    lehrkraefteMitZuweisung: e.admin ? lehrkraefte.size : null,
  };
}

function berechneRekorde(e: SchuleEingabe, daten: readonly FachDaten[], alle: readonly Person[], schulWochen: ReadonlySet<string>): SchuleRekorde | null {
  const mit = daten.filter((d) => d.teil.s1?.rekorde && d.teil.status === "ok");
  if (!mit.length) return null;
  return {
    kinder: alle.filter((p) => [...p.wochen].some((w) => schulWochen.has(w))).length,
    faecher: mit.map((d) => {
      const r = d.teil.s1!.rekorde!;
      const ha = e.admin && d.teil.stufe2 === "ok" && d.teil.s2 ? d.teil.s2.klassen.reduce((n, k) => ({ f: n.f + k.hausaufgaben.faellig, p: n.p + k.hausaufgaben.puenktlich }), { f: 0, p: 0 }) : null;
      return { fach: d.teil.fach, aufgaben: r.aufgaben, runden: r.runden, lob: r.lob, hausaufgabenFaellig: ha ? ha.f : null, hausaufgabenPuenktlich: ha ? ha.p : null };
    }),
  };
}
