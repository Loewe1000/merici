/**
 * Bausteine für die Rhythmus-Übungen in Jahrgang 6 und 7 (jg6-5-rhythmus-vertiefen.ts, jg7-5-synkope.ts).
 * Dauern rechnen in Sechzehnteln. Keine Übungs-ids hier: Die ids stehen als Literal in den Kapiteldateien.
 *
 *   el("8 8 4.")  →  Achtel, Achtel, punktierte Viertel;  "r8" = Achtelpause, "16" = Sechzehntel
 */
import { dauer, dauerText, taktDauer, wertName, type RhythmusElement, type Taktart, type Wert, type Zaehleinheit } from "@schule/noten/src/rhythmus";
import type { Anzeige, Option, ZeilenElement } from "../aufgaben";
import type { Zufall } from "../zufall";

export type El = RhythmusElement;

/** Kurzschreibweise: Zahl = Notenwert, „.“ dahinter = Punkt, „r“ davor = Pause */
export function el(text: string): El[] {
  return text
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((t) => {
      const pause = t.startsWith("r");
      const rest = pause ? t.slice(1) : t;
      const punkt = rest.endsWith(".");
      const wert = Number(punkt ? rest.slice(0, -1) : rest) as Wert;
      return { wert, ...(punkt ? { punkt: true as const } : {}), ...(pause ? { pause: true as const } : {}) };
    });
}

export const gross = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Dauer einer Folge (auch mit Lücke) in Sechzehnteln */
export const summe = (elemente: readonly ZeilenElement[]) => elemente.reduce((s, e) => s + ("luecke" in e ? e.dauer : dauer(e)), 0);

const NOMEN: Record<Wert, string> = { 16: "Sechzehntel", 8: "Achtel", 4: "Viertel", 2: "Halbe", 1: "Ganze" };

/** „Achtel“, „punktierte Viertel“, „Achtelpause“, „halbe Pause“ (so spricht man sie in den Tipps) */
export function nomen(e: El): string {
  return e.pause ? wertName(e) : `${e.punkt ? "punktierte " : ""}${NOMEN[e.wert]}`;
}
export const mitEine = (e: El) => `eine ${nomen(e)}`;

/** Text einer Folge für Bildschirmleser und Zusammenfassung: „Achtelnote, Sechzehntelnote“ */
export const folgeText = (elemente: readonly El[]) => gross(elemente.map((e) => wertName(e)).join(", "));

/** gleiche Folge als Schlüssel (zum Vergleichen und Entdoppeln) */
export const folgeSchluessel = (elemente: readonly El[]) => elemente.map((e) => `${e.pause ? "r" : ""}${e.wert}${e.punkt ? "." : ""}`).join(" ");

export const BUCHSTABEN = ["A", "B", "C", "D", "E"] as const;

// ---------------------------------------------------------------- Bilder

/** ein einzelnes Zeichen (Antwortknopf) */
export const einzelBild = (e: El): Anzeige => ({ art: "rhythmus", elemente: [e] });

/**
 * Eine Folge ohne Linie, Taktangabe und Taktstriche; die Balken laufen nach `takt`. `start` ist die Lage der Folge im Takt
 * (in Sechzehnteln), damit Balken an der richtigen Stelle der Zählzeit beginnen.
 */
export function gruppeBild(elemente: readonly El[], takt: Taktart, start = 0): Anzeige {
  return { art: "rhythmus", elemente: [...elemente], takt, taktartZeigen: false, ohneLinie: true, ...(start > 0 ? { auftakt: taktDauer(takt) - start } : {}) };
}

/** Rhythmuszeile mit Linie (ohne Taktangabe, wenn `ohneAngabe`) */
export function zeileBild(elemente: readonly ZeilenElement[], takt?: Taktart, optionen: { ohneAngabe?: boolean; ohneLinie?: boolean; auftakt?: number } = {}): Anzeige {
  return {
    art: "rhythmus",
    elemente: [...elemente],
    ...(takt ? { takt } : {}),
    ...(optionen.ohneAngabe ? { taktartZeigen: false } : {}),
    ...(optionen.ohneLinie ? { ohneLinie: true } : {}),
    ...(optionen.auftakt ? { auftakt: optionen.auftakt } : {}),
  };
}

// ---------------------------------------------------------------- Optionen

/** Option mit einem einzelnen Zeichen als Bild; Text = Name des Zeichens */
export function einzelOption(e: El, hinweis?: string, fehlercode?: string): Omit<Option, "id"> {
  return { text: gross(wertName(e)), anzeige: einzelBild(e), ...(hinweis ? { hinweis, fehlercode } : {}) };
}

/**
 * Standardhinweis, wenn ein Zeichen nicht in die Lücke passt: nennt nur die Dauer der gewählten Note, weder „zu kurz“ noch
 * „zu lang“ (sonst verriete ein Fehlklick auf einer Leiter von Notenwerten die Lösung); `anstoss` ist der nächste Denkschritt,
 * `einheit` die Zähleinheit der Dauer. Der Fehlercode unterscheidet weiter zu lang und zu kurz (für die Auswertung).
 */
export function dauerHinweis(
  e: El,
  loesung: El,
  anstoss = "Zähle zusammen, wie viel im Takt schon da ist und wie viel noch fehlt.",
  einheit: Zaehleinheit = "sechzehntel",
): { hinweis: string; fehlercode: string } {
  const lang = dauer(e) > dauer(loesung);
  const ganz = einheit === "achtel" && dauer(e) % 2 === 0;
  const zaehl = ganz ? "achtel" : "sechzehntel";
  const selbst = dauer(e) === (ganz ? 2 : 1) && (ganz || einheit !== "achtel");
  // beim Rechnen in Achteln: Sechzehntel und punktierte Achtel als Bruchteil einer Achtel
  const halbe: Record<number, string> = { 1: "eine halbe Achtel", 3: "anderthalb Achtel" };
  const satz = selbst
    ? `${gross(mitEine(e))} zählt beim Rechnen in ${ganz ? "Achteln" : "Sechzehnteln"} 1.`
    : einheit === "achtel" && halbe[dauer(e)]
      ? `${gross(mitEine(e))} dauert ${halbe[dauer(e)]}.`
      : `${gross(mitEine(e))} dauert ${dauerText(dauer(e), zaehl)}.`;
  return { hinweis: `${satz} ${anstoss}`, fehlercode: lang ? "zu-lang" : "zu-kurz" };
}

/**
 * Wählt `anzahl` Zeichen mit verschiedener Dauer (auch verschieden von der Lösung) aus dem Pool; `vorrang` kommt zuerst.
 * Danach wird, wenn der Pool es hergibt, mindestens ein kürzeres und ein längeres Zeichen als die Lösung aufgenommen,
 * damit die Lösung nicht an der Länge zu erkennen ist.
 */
export function waehleDauern(z: Zufall, pool: readonly El[], loesung: El, anzahl: number, vorrang: readonly El[] = []): El[] {
  const gewaehlt: El[] = [];
  const frei = (e: El) => dauer(e) !== dauer(loesung) && !gewaehlt.some((g) => dauer(g) === dauer(e));
  for (const e of vorrang) if (gewaehlt.length < anzahl && frei(e)) gewaehlt.push(e);
  const gemischt = z.mischen(pool);
  for (const kuerzer of [true, false]) {
    const passt = (e: El) => (dauer(e) < dauer(loesung)) === kuerzer;
    if (gewaehlt.length >= anzahl || gewaehlt.some((g) => (dauer(g) < dauer(loesung)) === kuerzer)) continue;
    const e = gemischt.find((k) => frei(k) && passt(k));
    if (e) gewaehlt.push(e);
  }
  for (const e of gemischt) if (gewaehlt.length < anzahl && frei(e)) gewaehlt.push(e);
  return gewaehlt;
}

/**
 * Wie waehleDauern, aber die Zahl der kürzeren Zeichen wird zufällig gezogen (soweit der Pool es hergibt). Meist liegen
 * Ablenker auf beiden Seiten der Lösung, selten ist sie das kürzeste oder längste Zeichen; so ist sie nicht an ihrem Rang
 * unter den Antworten zu erkennen.
 */
export function waehleDauernRang(z: Zufall, pool: readonly El[], loesung: El, anzahl: number, vorrang: readonly El[] = []): El[] {
  const gewaehlt: El[] = [];
  const frei = (e: El) => dauer(e) !== dauer(loesung) && !gewaehlt.some((g) => dauer(g) === dauer(e));
  for (const e of vorrang) if (gewaehlt.length < anzahl && frei(e)) gewaehlt.push(e);
  const kuerzer = (e: El) => dauer(e) < dauer(loesung);
  const distinct = (liste: El[]) => liste.filter((e, i) => liste.findIndex((x) => dauer(x) === dauer(e)) === i);
  const mehr = anzahl - gewaehlt.length;
  const kurzFrei = distinct(pool.filter((e) => frei(e) && kuerzer(e))).length;
  const langFrei = distinct(pool.filter((e) => frei(e) && !kuerzer(e))).length;
  const moeglich: number[] = [];
  for (let k = 0; k <= mehr; k++) if (k <= kurzFrei && mehr - k <= langFrei) moeglich.push(k);
  if (moeglich.length === 0) return waehleDauern(z, pool, loesung, anzahl, vorrang);
  // meist Ablenker auf beiden Seiten der Lösung (sonst wäre sie oft die kürzeste oder längste Antwort), selten einseitig
  const vk = gewaehlt.filter(kuerzer).length;
  const vl = gewaehlt.length - vk;
  const beidseitig = moeglich.filter((k) => vk + k > 0 && vl + mehr - k > 0);
  const nKurz = z.pick(beidseitig.length && z.next() < 0.85 ? beidseitig : moeglich);
  const gemischt = z.mischen(pool);
  for (const wollKurz of [true, false]) {
    const ziel = wollKurz ? nKurz : mehr - nKurz;
    for (let i = 0; i < ziel; i++) {
      const e = gemischt.find((k) => frei(k) && kuerzer(k) === wollKurz);
      if (e) gewaehlt.push(e);
    }
  }
  return gewaehlt;
}

/**
 * Wählt zufällig eine der Möglichkeiten, aber so, dass jede Dauer der Lösung gleich oft vorkommt. Mit `gewicht` kommen
 * einzelne Dauern seltener (z. B. die Sechzehntel, die auf einer Leiter von Notenwerten immer die kürzeste Antwort ist).
 */
export function waehleNachDauer<T>(z: Zufall, moeglichkeiten: readonly T[], dauerVon: (m: T) => number, gewicht?: (d: number) => number): T {
  const gruppen = new Map<number, T[]>();
  for (const m of moeglichkeiten) gruppen.set(dauerVon(m), [...(gruppen.get(dauerVon(m)) ?? []), m]);
  if (!gewicht) return z.pick(z.pick([...gruppen.values()]));
  const liste = [...gruppen.entries()];
  const gesamt = liste.reduce((s, [d]) => s + gewicht(d), 0);
  let wurf = z.next() * gesamt;
  for (const [d, g] of liste) {
    wurf -= gewicht(d);
    if (wurf < 0) return z.pick(g);
  }
  return z.pick(liste[liste.length - 1][1]);
}

/** Gewicht für waehleNachDauer: Sechzehntel und Sechzehntelpause (Schlüssel 1 bzw. 101) seltener */
export const sechzehntelSelten = (d: number) => (d % 100 === 1 ? 0.4 : 1);

// ---------------------------------------------------------------- Takte bauen

/** Wahr, wenn die Folge als Takt klingt: höchstens eine Pause, mindestens zwei Noten */
export const realistisch = (takt: readonly El[]) => takt.filter((e) => e.pause).length <= 1 && takt.filter((e) => !e.pause).length >= 2;

/**
 * Füllt `ziel` Sechzehntel zufällig aus Bausteinen (jeder Baustein eine Folge, nie über das Ziel hinaus). `pruef` darf
 * ablehnen. null, wenn nach vielen Versuchen nichts passt.
 */
export function fuelle(z: Zufall, ziel: number, bausteine: readonly (readonly El[])[], pruef: (folge: El[]) => boolean = () => true): El[] | null {
  for (let versuch = 0; versuch < 80; versuch++) {
    const folge: El[] = [];
    let rest = ziel;
    while (rest > 0) {
      const passt = bausteine.filter((b) => summe(b) <= rest);
      if (passt.length === 0) break;
      const b = z.pick(passt);
      folge.push(...b);
      rest -= summe(b);
    }
    if (rest === 0 && pruef(folge)) return folge;
  }
  return null;
}

/** Bausteine aus Kurzschreibweisen */
export const bausteine = (...texte: string[]): El[][] => texte.map(el);

/** Dauer in Sechzehnteln als Summe, „2 + 1 + 1“ */
export const summeText = (elemente: readonly El[]) => elemente.map((e) => dauer(e)).join(" + ");

export const zahlWort = (n: number) => (["null", "eine", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn", "elf", "zwölf"][n] ?? String(n));


/**
 * Gesperrt (weder Lösung noch Ablenker, bis die Lehrkraft es klärt): im 4/4 eine halbe Note auf Zählzeit 2 (Viertel, halbe,
 * Viertel) und punktierte Viertel, punktierte Viertel, Viertel.
 */
export function gesperrtMuster(bar: readonly El[], takt: Taktart): boolean {
  if (takt.z !== 4 || takt.n !== 4) return false;
  let zeit = 0;
  for (const e of bar) {
    if (zeit === 4 && e.wert === 2 && !e.punkt && !e.pause) return true;
    zeit += dauer(e);
  }
  return folgeSchluessel(bar) === "4. 4. 4";
}
