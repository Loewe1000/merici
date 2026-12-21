// Auffälligkeiten A1 bis A8, Zustände und Grenzen der Kennzahlen (Paket 10b). Reine Funktionen ohne Datenbank und ohne `@app`:
// Eingabe sind `FachKennzahlen` je Fach und die Kalenderfunktionen. Schwellen sind Konstanten und nicht je Lehrkraft einstellbar.
// Gezählt wird in Schultagen und Schulwochen (Ferien, Wochenenden nicht). Alle Hinweise sind Gesprächsanlässe, keine Bewertung,
// und stehen als Text („Seit 14 Tagen in keinem Fach geübt“), nie als Ampel. Aufgabenzahlen verschiedener Fächer werden hier
// nie addiert oder verglichen: Regeln laufen über aktive Tage, Wochen und Quoten.
import type { FachHinweis, FachKennzahlen, FachSchuleKlasse, KennzahlenHausaufgaben, KindZustand } from "../../src/shared/kennzahlen.ts";
import { MIN_ZELLE } from "../../src/shared/kennzahlen.ts";

export const REGELN = {
  /** Zustand „aktiv“: Übungstag in den letzten 7 Schultagen (wie RULES.pauseSchoolDays der Fach-Ansicht) */
  aktivSchultage: 7,
  /** „gelegentlich“ bis zu dieser Zahl Schultage, danach „ruhig“ */
  gelegentlichSchultage: 20,
  /** A1: Schultage ohne Runde und ohne Spieltag in allen eingesetzten Fächern */
  a1Schultage: 10,
  /** A2: ein Fach ruhig seit so vielen Schultagen */
  a2Schultage: 20,
  /** A3: mindestens so viele sichere „noch schwierig“-Übungen in einem Fach (Regel „noch schwierig“ aus dem Fach) */
  a3Luecken: 1,
  /** A4: Quote versäumt/fällig mindestens 50 Prozent bei mindestens 4 fälligen in den letzten 4 Wochen */
  a4Quote: 0.5,
  a4Faellig: 4,
  /** A5: aktive Tage der letzten 2 Schulwochen unter 30 Prozent des Mittels der 6 davor (mindestens 6 aktive Tage davor) */
  a5Letzte: 2,
  a5Davor: 6,
  a5Anteil: 0.3,
  a5MinTage: 6,
  /** A8: mindestens 2 Übungstage in jeder der letzten 6 Schulwochen */
  a8Wochen: 6,
  a8Tage: 2,
  /** Klassen-Effekt-Filter: trifft eine Regel mehr als 40 Prozent der Kinder, steht ein Klassenhinweis statt der Kindzeilen */
  klassenEffekt: 0.4,
  /** höchstens so viele Hinweise in der Liste, der Rest hinter „weitere anzeigen“ */
  maxHinweise: 5,
  /** Fußzeilen je Ansicht (Nutzungshinweis, Datenstand): weitere Hinweise nur als Symbol mit Tooltip */
  maxFusszeilen: 2,
} as const;

export type Zustand = KindZustand;

/** Kalender, injizierbar (Referenzkalender des ersten Fachs; Tests setzen eigene) */
export interface Kalender {
  /** Schultage (Mo bis Fr ohne Ferien und Feiertage) nach `von` bis einschließlich `bis` */
  schultageZwischen(von: string, bis: string): number;
  istSchultag(tag: string): boolean;
}

export const montag = (tag: string): string => {
  const d = new Date(tag + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
};
export const plusTage = (tag: string, n: number): string => { const d = new Date(tag + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

/** Eine Woche (Montag) ist eine Schulwoche, wenn mindestens ein Schultag in ihr liegt (Ferienwochen werden übersprungen) */
export const istSchulwoche = (kal: Kalender, ab: string): boolean => Array.from({ length: 5 }, (_, i) => plusTage(ab, i)).some((t) => kal.istSchultag(t));

/** Die letzten `n` vollen Schulwochen vor der Woche von `heute` (Montage, neueste zuerst), Ferienwochen übersprungen */
export function letzteSchulwochen(kal: Kalender, heute: string, n: number, mitLaufender = false): string[] {
  const out: string[] = [];
  let ab = montag(heute);
  if (!mitLaufender) ab = plusTage(ab, -7);
  for (let i = 0; i < 80 && out.length < n; i++, ab = plusTage(ab, -7)) if (istSchulwoche(kal, ab)) out.push(ab);
  return out;
}

/** Ein Fach eines Kindes, wie die Regeln es brauchen */
export interface KindFach {
  fach: string;
  /** Das Fach ist für die Klasse im Einsatz (8 Schulwochen, `fachGenutzt`) */
  imEinsatz: boolean;
  /** Die Fach-Person des Kindes hat in diesem Fach eine Konto-Zuordnung (nur dann werden A1, A2, A6 ausgewertet) */
  verknuepft: boolean;
  /** Kennzahlen des Kindes im Fach, `null` = keine Zeile im Fach */
  kennzahlen: FachKennzahlen | null;
  /** Es war im Zeitraum etwas zugewiesen oder das Kind hat dort früher freiwillig geübt */
  zugewiesen: boolean;
}

export interface KindEingabe { kindId: string; faecher: KindFach[] }

/** Letzter aktiver Tag in einem Fach über alle Arten (Üben, Kurs, Spiel) */
const letzterTag = (f: KindFach): string | null => f.kennzahlen?.aktivitaet.letzterTag ?? null;

/** Zustand eines Kindes in einem Fach (feste Zustände, Schultage): dieselbe Aussage wie die Fach-Ansicht */
export function zustandImFach(f: KindFach, heute: string, kal: Kalender): Zustand {
  if (!f.imEinsatz) return "nicht-im-einsatz";
  if (!f.kennzahlen || f.kennzahlen.anmeldung.nieAngemeldet) return "nie-angemeldet";
  const letzter = letzterTag(f) ?? f.kennzahlen.letzteAktivitaet;
  if (!letzter) return f.zugewiesen ? "ruhig" : "nichts-zugewiesen";
  const tage = kal.schultageZwischen(letzter, heute);
  if (tage <= REGELN.aktivSchultage) return "aktiv";
  if (tage <= REGELN.gelegentlichSchultage) return "gelegentlich";
  // „ruhig“ steht nur, wenn die letzte Zuweisung länger zurückliegt: ohne Zuweisung im Zeitraum heißt es „nichts zugewiesen“
  return f.zugewiesen ? "ruhig" : "nichts-zugewiesen";
}

const eingesetzt = (e: KindEingabe) => e.faecher.filter((f) => f.imEinsatz);
const vollstaendigVerknuepft = (e: KindEingabe) => eingesetzt(e).every((f) => f.verknuepft);
const schultageSeit = (tag: string | null, heute: string, kal: Kalender) => (tag ? kal.schultageZwischen(tag, heute) : Infinity);

const hinweis = (regel: FachHinweis["regel"], kindId: string | null, fach: string | null, positiv: boolean, text: string): FachHinweis => ({ regel, kindId, fach, positiv, text });

/** A1: in keinem eingesetzten Fach aktiv (Üben, Kurs oder Spiel) */
export function a1(e: KindEingabe, heute: string, kal: Kalender): FachHinweis | null {
  const fs = eingesetzt(e);
  if (!fs.length || !vollstaendigVerknuepft(e)) return null;
  if (!fs.some((f) => f.zugewiesen)) return null;
  const letzte = fs.map(letzterTag).filter((t): t is string => !!t).sort().at(-1) ?? null;
  const tage = schultageSeit(letzte, heute, kal);
  if (tage < REGELN.a1Schultage) return null;
  return hinweis("A1", e.kindId, null, false, letzte ? `Seit ${tage} Schultagen in keinem Fach geübt` : "In keinem Fach geübt, im Schuljahr noch keine Übung");
}

/** A2: ein Fach ruhig, in einem anderen eingesetzten Fach aktiv */
export function a2(e: KindEingabe, heute: string, kal: Kalender): FachHinweis[] {
  if (!vollstaendigVerknuepft(e)) return [];
  const fs = eingesetzt(e);
  const andereAktiv = (f: KindFach) => fs.some((g) => g !== f && zustandImFach(g, heute, kal) === "aktiv");
  return fs.filter((f) => {
    if (!f.zugewiesen || !f.kennzahlen || f.kennzahlen.anmeldung.nieAngemeldet) return false;
    const letzter = letzterTag(f) ?? f.kennzahlen.letzteAktivitaet;
    if (!letzter) return false; // „früher geübt“ ist Bedingung
    return schultageSeit(letzter, heute, kal) > REGELN.a2Schultage && andereAktiv(f);
  }).map((f) => hinweis("A2", e.kindId, f.fach, false, `Seit ${schultageSeit(letzterTag(f) ?? f.kennzahlen!.letzteAktivitaet, heute, kal)} Schultagen nicht geübt, in anderen Fächern schon`));
}

/** A3: noch schwierig (Regel des Fachs, K4 und K5) je Fach */
export function a3(e: KindEingabe): FachHinweis[] {
  return e.faecher.filter((f) => f.imEinsatz && f.kennzahlen && f.kennzahlen.luecken.length >= REGELN.a3Luecken && f.kennzahlen.runden >= 2)
    .map((f) => hinweis("A3", e.kindId, f.fach, false, `Noch schwierig: ${f.kennzahlen!.luecken[0]}`));
}

/** A4: Hausaufgaben der letzten 4 Wochen versäumt, über alle eingesetzten Fächer als Quote (nie absolute Zahl) */
export function a4(e: KindEingabe): FachHinweis | null {
  const fs = eingesetzt(e).filter((f) => f.kennzahlen);
  const faellig = fs.reduce((n, f) => n + f.kennzahlen!.hausaufgaben4Wochen.faellig, 0);
  const versaeumt = fs.reduce((n, f) => n + f.kennzahlen!.hausaufgaben4Wochen.versaeumt, 0);
  if (faellig < REGELN.a4Faellig || versaeumt / faellig < REGELN.a4Quote) return null;
  return hinweis("A4", e.kindId, null, false, `${versaeumt} von ${faellig} fälligen Hausaufgaben in den letzten 4 Wochen versäumt`);
}

/** aktive Tage der Schulwochen `wochen` (Montage) eines Fachs, alle Arten */
const tageInWochen = (f: KindFach, wochen: readonly string[]) => wochen.reduce((n, ab) => n + (f.kennzahlen?.aktivitaet.wochen.find((w) => w.ab === ab)?.tage ?? 0), 0);

/** A5: plötzlicher Rückgang, nur Schulwochen, über aktive Tage aller eingesetzten Fächer */
export function a5(e: KindEingabe, heute: string, kal: Kalender): FachHinweis | null {
  const fs = eingesetzt(e).filter((f) => f.kennzahlen);
  if (!fs.length) return null;
  const alle = letzteSchulwochen(kal, heute, REGELN.a5Letzte + REGELN.a5Davor, true);
  const letzte = alle.slice(0, REGELN.a5Letzte);
  const davor = alle.slice(REGELN.a5Letzte);
  if (davor.length < REGELN.a5Davor) return null;
  const tageDavor = fs.reduce((n, f) => n + tageInWochen(f, davor), 0);
  if (tageDavor < REGELN.a5MinTage) return null;
  const mittel = tageDavor / davor.length;
  const tageLetzte = fs.reduce((n, f) => n + tageInWochen(f, letzte), 0);
  if (tageLetzte / letzte.length >= mittel * REGELN.a5Anteil) return null;
  return hinweis("A5", e.kindId, null, false, "In den letzten zwei Schulwochen deutlich weniger geübt als vorher");
}

/** A6: noch nie angemeldet in einem eingesetzten Fach, in einem anderen schon (nur bei vollständiger Verknüpfung) */
export function a6(e: KindEingabe): FachHinweis[] {
  if (!vollstaendigVerknuepft(e)) return [];
  const fs = eingesetzt(e);
  const hatZeile = (f: KindFach) => !!f.kennzahlen && !f.kennzahlen.anmeldung.nieAngemeldet && f.kennzahlen.runden > 0;
  if (!fs.some(hatZeile)) return [];
  return fs.filter((f) => !f.kennzahlen || f.kennzahlen.anmeldung.nieAngemeldet || f.kennzahlen.runden === 0)
    .map((f) => hinweis("A6", e.kindId, f.fach, false, "Noch nicht angemeldet oder noch nichts geübt, belegt das Fach evtl. nicht"));
}

/** A8 (positiv): mindestens 2 Übungstage in jeder der letzten 6 Schulwochen, gepoolt über alle eingesetzten Fächer */
export function a8(e: KindEingabe, heute: string, kal: Kalender): FachHinweis | null {
  const fs = eingesetzt(e).filter((f) => f.kennzahlen);
  if (!fs.length) return null;
  const wochen = letzteSchulwochen(kal, heute, REGELN.a8Wochen);
  if (wochen.length < REGELN.a8Wochen) return null;
  // Übungstage ohne Spiele und ohne Kurse: je Woche aus den Übungstagen der Fächer
  const ok = wochen.every((ab) => fs.reduce((n, f) => n + (f.kennzahlen!.wochen.find((w) => w.ab === ab)?.uebungstage ?? 0), 0) >= REGELN.a8Tage);
  return ok ? hinweis("A8", e.kindId, null, true, "In den letzten 6 Schulwochen jede Woche geübt") : null;
}

/** Alle Regeln für ein Kind */
export function hinweiseFuerKind(e: KindEingabe, heute: string, kal: Kalender): FachHinweis[] {
  return [a1(e, heute, kal), ...a2(e, heute, kal), ...a3(e), a4(e), a5(e, heute, kal), ...a6(e), a8(e, heute, kal)].filter((h): h is FachHinweis => !!h);
}

const KLASSENTEXT: Record<string, string> = {
  A1: "Seit längerem in keinem Fach geübt, in der ganzen Klasse",
  A2: "Ein Fach ruht in der ganzen Klasse",
  A3: "In der ganzen Klasse in einem Thema noch schwierig",
  A4: "Hausaufgaben in den letzten 4 Wochen in der ganzen Klasse oft versäumt",
  A5: "Rückgang in der ganzen Klasse",
  A6: "In einem Fach haben sich viele Kinder noch nicht angemeldet",
  A8: "Viele Kinder üben jede Woche",
};
/** Mit genanntem Fach (Plakette davor) braucht der Text das Wort „Fach“ nicht mehr */
const KLASSENTEXT_MIT_FACH: Record<string, string> = {
  A2: "Das Fach ruht in der ganzen Klasse",
  A6: "Viele Kinder haben sich noch nicht angemeldet",
};
/** Das Fach, das fast allen Kindzeilen einer Regel gemeinsam ist (mindestens 80 Prozent), sonst `null` */
function gemeinsamesFach(hinweise: readonly FachHinweis[], regel: string): string | null {
  const faecher = hinweise.filter((h) => h.regel === regel && h.fach).map((h) => h.fach as string);
  if (!faecher.length) return null;
  const zaehler = new Map<string, number>();
  for (const f of faecher) zaehler.set(f, (zaehler.get(f) ?? 0) + 1);
  const [fach, n] = [...zaehler].sort((a, b) => b[1] - a[1])[0]!;
  return n / faecher.length >= 0.8 ? fach : null;
}
const REIHENFOLGE = ["klasse", "A6", "A1", "A2", "A3", "A4", "A5", "A8"];

/**
 * Klassen-Effekt-Filter und Obergrenze: Trifft eine Regel mehr als 40 Prozent der Kinder, steht ein einziger Klassenhinweis, die
 * Kindzeilen dieser Regel entfallen. Reihenfolge: Klassenhinweise, dann A6 und A1, dann die übrigen. Die Liste ist ungekürzt in
 * `alle`, die ersten `maxHinweise` in `sichtbar` (der Rest steht hinter „weitere anzeigen“).
 */
export function ordneHinweise(hinweise: readonly FachHinweis[], kinderZahl: number): { alle: FachHinweis[]; sichtbar: FachHinweis[] } {
  const kinderJeRegel = new Map<string, Set<string>>();
  for (const h of hinweise) if (h.kindId) kinderJeRegel.set(h.regel, (kinderJeRegel.get(h.regel) ?? new Set()).add(h.kindId));
  const breit = new Set([...kinderJeRegel].filter(([, kinder]) => kinderZahl > 0 && kinder.size / kinderZahl > REGELN.klassenEffekt).map(([regel]) => regel));
  const klasse = [...breit].map((regel) => {
    const fach = regel === "A2" || regel === "A3" || regel === "A6" ? gemeinsamesFach(hinweise, regel) : null;
    return hinweis("klasse", null, fach, regel === "A8", (fach && KLASSENTEXT_MIT_FACH[regel]) || KLASSENTEXT[regel] || "Trifft viele Kinder der Klasse");
  });
  const einzel = hinweise.filter((h) => !breit.has(h.regel));
  const rang = (h: FachHinweis) => { const i = REIHENFOLGE.indexOf(h.regel); return i < 0 ? REIHENFOLGE.length : i; };
  const alle = [...klasse, ...einzel].sort((a, b) => rang(a) - rang(b));
  return { alle, sichtbar: alle.slice(0, REGELN.maxHinweise) };
}

/** Hinweise einer Ansicht: höchstens zwei feste Fußzeilen, alle übrigen Texte als Tooltip */
export function begrenzeFusszeilen(fest: readonly string[], weitere: readonly string[]): { fusszeilen: string[]; tooltips: string[] } {
  return { fusszeilen: fest.slice(0, REGELN.maxFusszeilen), tooltips: [...fest.slice(REGELN.maxFusszeilen), ...weitere] };
}

// ---------------------------------------------------------------------------
// Zellen unter 5 Kindern

/**
 * Fach-Klassen unter `MIN_ZELLE` Kindern werden nicht einzeln ausgeliefert, sondern nach Jahrgang zusammengefasst. Bleibt auch die
 * Jahrgangsgruppe darunter, werden die Reste über alle Jahrgänge zusammengefasst, und bleibt auch das darunter, entfällt die Zelle
 * (sie ginge sonst als Einzelkinder durch). Die Zusammenfassung entfernt `iservKey`, damit keine Klasse erkennbar bleibt.
 */
export function fasseKleineZellen(klassen: readonly FachSchuleKlasse[], min = MIN_ZELLE): FachSchuleKlasse[] {
  const gross = klassen.filter((k) => k.kinder >= min);
  const klein = klassen.filter((k) => k.kinder < min);
  const nachJahrgang = new Map<string, FachSchuleKlasse[]>();
  for (const k of klein) nachJahrgang.set(String(k.jahrgang), [...(nachJahrgang.get(String(k.jahrgang)) ?? []), k]);
  const pool: FachSchuleKlasse[] = [];
  const gruppen: FachSchuleKlasse[] = [];
  for (const liste of nachJahrgang.values()) {
    const z = vereinige(liste, liste[0]!.jahrgang);
    if (z.kinder >= min) gruppen.push(z); else pool.push(...liste);
  }
  if (pool.length) { const z = vereinige(pool, null); if (z.kinder >= min) gruppen.push(z); }
  return [...gross, ...gruppen];
}

/**
 * Hausaufgaben je Kind (`haKind`: fällig, pünktlich, spät, versäumt) aus mehreren Fach-Klassen. Ein Kind in zwei Fach-Klassen desselben Fachs hat in jeder Klasse
 * andere Zuweisungen (eine Zuweisung gehört zu genau einer Klasse): Die Zahlen werden je Kind addiert, damit keine Klasse die Zahlen der anderen überschreibt
 * und keine Zuweisung doppelt eingeht.
 */
export function addiereHaKind(listen: readonly (Record<string, number[]> | undefined)[]): Record<string, number[]> {
  const aus: Record<string, number[]> = {};
  for (const liste of listen) {
    for (const [key, z] of Object.entries(liste ?? {})) {
      const alt = aus[key];
      aus[key] = alt ? Array.from({ length: Math.max(alt.length, z.length) }, (_, i) => (alt[i] ?? 0) + (z[i] ?? 0)) : [...z];
    }
  }
  return aus;
}

const summeHausaufgaben = (liste: readonly KennzahlenHausaufgaben[]): KennzahlenHausaufgaben => ({
  faellig: liste.reduce((n, h) => n + h.faellig, 0), puenktlich: liste.reduce((n, h) => n + h.puenktlich, 0), spaet: liste.reduce((n, h) => n + h.spaet, 0),
  versaeumt: liste.reduce((n, h) => n + h.versaeumt, 0), laufend: liste.reduce((n, h) => n + h.laufend, 0), naechsteFrist: liste.map((h) => h.naechsteFrist).filter((t): t is string => !!t).sort()[0] ?? null,
});

function vereinige(liste: readonly FachSchuleKlasse[], jahrgang: number | null): FachSchuleKlasse {
  return {
    iservKey: null, jahrgang,
    kinder: liste.reduce((n, k) => n + k.kinder, 0), aktiveKinder: liste.reduce((n, k) => n + k.aktiveKinder, 0),
    aufgaben: { zugewiesen: liste.reduce((n, k) => n + k.aufgaben.zugewiesen, 0), frei: liste.reduce((n, k) => n + k.aufgaben.frei, 0) },
    hausaufgaben: summeHausaufgaben(liste.map((k) => k.hausaufgaben)),
    wochenmaske: Object.assign({}, ...liste.map((k) => k.wochenmaske)),
    zusammengefasst: true,
    // Felder der Schulübersicht (Paket 12): zusammenlegen, ohne dass eine Klasse erkennbar bleibt
    imEinsatz: liste.some((k) => k.imEinsatz),
    alle: liste.flatMap((k) => k.alle ?? []),
    aktiv28: liste.flatMap((k) => k.aktiv28 ?? []),
    uebungstage: Object.assign({}, ...liste.map((k) => k.uebungstage ?? {})),
    fristAufgaben: liste.some((k) => k.fristAufgaben) ? { vorFrist: liste.reduce((n, k) => n + (k.fristAufgaben?.vorFrist ?? 0), 0), gesamt: liste.reduce((n, k) => n + (k.fristAufgaben?.gesamt ?? 0), 0) } : null,
    mitZuweisung: liste.flatMap((k) => k.mitZuweisung ?? []),
    haKind: addiereHaKind(liste.map((k) => k.haKind)),
  };
}
