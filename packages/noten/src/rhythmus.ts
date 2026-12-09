/**
 * Notenwerte, Pausen und Taktarten als reine Daten (ohne Oberfläche, auch auf dem Server nutzbar).
 *
 * Ein Notenwert ist der Nenner des Bruchs: 1 = ganze Note, 2 = halbe, 4 = Viertel, 8 = Achtel, 16 = Sechzehntel.
 * Dauern rechnen in Sechzehnteln (ganze Note = 16), damit auch punktierte Achtel ganze Zahlen bleiben.
 */

export type Wert = 1 | 2 | 4 | 8 | 16;

/** Zeichen am Element: Punkt (staccato), liegender Winkel (akzent), Halbbogen mit Punkt (fermate) */
export type RhythmusZeichen = "staccato" | "akzent" | "fermate";

export interface RhythmusElement {
  wert: Wert;
  /** punktiert: anderthalbfache Dauer */
  punkt?: boolean;
  pause?: boolean;
  /** Zeichen am Element (nur Darstellung und Inhalt der Aufgabe, ändert die Dauer nie); staccato und akzent nur an Noten */
  zeichen?: RhythmusZeichen;
}

export interface Taktart {
  /** Zähler: Zahl der Zählzeiten im Takt */
  z: number;
  /** Nenner: Notenwert einer Zählzeit */
  n: Wert;
}

export const WERTE: readonly Wert[] = [1, 2, 4, 8, 16];

/** Dauer in Sechzehnteln */
export function dauer(e: RhythmusElement): number {
  const grund = 16 / e.wert;
  return e.punkt ? grund * 1.5 : grund;
}

export const taktDauer = (t: Taktart) => t.z * (16 / t.n);

export const summeDauer = (elemente: readonly RhythmusElement[]) => elemente.reduce((s, e) => s + dauer(e), 0);

const NOTE_NAME: Record<Wert, string> = { 1: "ganze Note", 2: "halbe Note", 4: "Viertelnote", 8: "Achtelnote", 16: "Sechzehntelnote" };
const PAUSE_NAME: Record<Wert, string> = { 1: "ganze Pause", 2: "halbe Pause", 4: "Viertelpause", 8: "Achtelpause", 16: "Sechzehntelpause" };

/** Name eines Notenwerts: „Viertelnote“, „punktierte halbe Note“, „Achtelpause“ */
export function wertName(e: RhythmusElement): string {
  const name = (e.pause ? PAUSE_NAME : NOTE_NAME)[e.wert];
  if (!e.punkt) return name;
  // „punktierte Viertelnote“, „punktierte halbe Note“
  return `punktierte ${name}`;
}

/** Name mit unbestimmtem Artikel: „eine Viertelnote“, „eine halbe Pause“ */
export const wertNameMitArtikel = (e: RhythmusElement) => `eine ${wertName(e)}`;

/** Taktart als Text: „3/4-Takt“ */
export const taktName = (t: Taktart) => `${t.z}/${t.n}-Takt`;

/** Gerade Taktarten haben eine gerade Zahl von Zählzeiten (2/4, 4/4, 2/2), ungerade eine ungerade (3/4, 3/8). */
export const istGerade = (t: Taktart) => t.z % 2 === 0;

/**
 * Teilt eine Folge in Takte. Liefert null, wenn ein Element über einen Taktstrich hinausreicht oder der letzte Takt
 * nicht voll ist (für Prüfungen der Generatoren).
 */
export function inTakte(elemente: readonly RhythmusElement[], t: Taktart): RhythmusElement[][] | null {
  const voll = taktDauer(t);
  const takte: RhythmusElement[][] = [];
  let aktuell: RhythmusElement[] = [];
  let rest = voll;
  for (const e of elemente) {
    const d = dauer(e);
    if (d > rest) return null;
    aktuell.push(e);
    rest -= d;
    if (rest === 0) {
      takte.push(aktuell);
      aktuell = [];
      rest = voll;
    }
  }
  return aktuell.length === 0 ? takte : null;
}

/* ------------------------------------------------------------------------------------------------------------------
 * Auftakt, Balkung gemischter Gruppen, Synkope, 6/8, Zähleinheit (reine Logik; die Zeichnung nutzt sie später)
 * ---------------------------------------------------------------------------------------------------------------- */

/** Eintrag einer Rhythmusfolge, auch mit Lücke (Dauer in Sechzehnteln) */
export type FolgenEintrag = RhythmusElement | { luecke: true; dauer: number };

const istLuecke = (e: FolgenEintrag): e is { luecke: true; dauer: number } => "luecke" in e;
const dauerEintrag = (e: FolgenEintrag) => (istLuecke(e) ? e.dauer : dauer(e));

/** Realistischer Takt: höchstens eine Pause, mindestens zwei Noten */
export const realistischerTakt = (takt: readonly RhythmusElement[]) => takt.filter((e) => e.pause).length <= 1 && takt.filter((e) => !e.pause).length >= 2;

/** Keine zwei Pausen direkt hintereinander, auch nicht über den Taktstrich (Folge aus mehreren Takten) */
export const ohnePausenkette = (folge: readonly RhythmusElement[]) => folge.every((e, i) => !(e.pause && folge[i + 1]?.pause));

/**
 * Beginnt eine Pause ab Viertellänge zwischen den Zählzeiten (im 6/8 nicht am Anfang eines Hauptschlags)? Solche Pausen
 * verdecken einen Schlag und werden so nicht notiert. `start`: Position der Folge im Takt in Sechzehnteln.
 */
export function pauseUeberSchlag(folge: readonly RhythmusElement[], takt: Taktart, start = 0): boolean {
  const schlag = istZusammengesetzt(takt) ? 6 : 16 / takt.n;
  let zeit = start;
  for (const e of folge) {
    if (e.pause && dauer(e) >= 4 && zeit % schlag !== 0) return true;
    zeit += dauer(e);
  }
  return false;
}

/** Zusammengesetzter Takt mit Dreiergruppen (6/8, 9/8, 12/8): Zähler durch 3 teilbar und mindestens 6, Nenner 8 */
export const istZusammengesetzt = (t: Taktart) => t.n === 8 && t.z % 3 === 0 && t.z >= 6;

/** Länge der Zählzeit, an der Balken enden: 6 Sechzehntel im x/8-Takt mit Zähler 3, 6, 9, 12, sonst 4 */
export const balkenZaehlzeit = (t?: Taktart) => (t && t.n === 8 && t.z % 3 === 0 ? 6 : 4);

/** Hauptschläge im zusammengesetzten Takt (6/8: 2, 9/8: 3, 12/8: 4); sonst die Zahl der Zählzeiten */
export const hauptschlaege = (t: Taktart) => (istZusammengesetzt(t) ? t.z / 3 : t.z);

/** Dauern der Zählzeiten (im 6/8: 6 und 6; im 3/4: 4, 4, 4; im 4/4: 4, 4, 4, 4) in Sechzehnteln */
export const zaehlzeitDauern = (t: Taktart): number[] => {
  const d = istZusammengesetzt(t) ? 6 : 16 / t.n;
  return Array.from({ length: hauptschlaege(t) }, () => d);
};

/** Versatz für einen Auftakt der Dauer a: Taktstriche stehen bei (zeit + versatz) % taktDauer === 0, der erste nach genau a */
export const auftaktVersatz = (t: Taktart, auftakt = 0) => (auftakt > 0 ? taktDauer(t) - auftakt : 0);

/** Zeitpunkte (in Sechzehnteln ab Beginn) aller Taktstriche innerhalb der Folge, mit Auftakt verschoben; der Schlussstrich zählt mit, wenn die Folge dort endet */
export function taktstriche(elemente: readonly FolgenEintrag[], t: Taktart, auftakt = 0): number[] {
  const voll = taktDauer(t);
  const versatz = auftaktVersatz(t, auftakt);
  const striche: number[] = [];
  let zeit = 0;
  for (const e of elemente) {
    zeit += dauerEintrag(e);
    if ((zeit + versatz) % voll === 0) striche.push(zeit);
  }
  return striche;
}

/** Zahl der Balken einer Note in einer Balkengruppe: Achtel 1, Sechzehntel 2 (punktierte Achtel 1) */
export const balkenAnzahl = (e: RhythmusElement) => (e.wert === 16 ? 2 : 1);

/**
 * Balkengruppen: Indizes aufeinanderfolgender Achtel und Sechzehntel (auch gemischt, auch punktierte Achtel) innerhalb einer
 * Zählzeit. Pausen, Lücken, Viertel und größere Werte trennen die Gruppe; ein Element, das über das Ende der Zählzeit hinausreicht,
 * bleibt ungebalkt. Nur Gruppen mit mindestens zwei Elementen zählen. Mit Auftakt (in Sechzehnteln) verschieben sich die Zählzeiten.
 */
export function balkenGruppen(elemente: readonly FolgenEintrag[], takt?: Taktart, auftakt = 0): number[][] {
  const schlag = balkenZaehlzeit(takt);
  const voll = takt ? taktDauer(takt) : Infinity;
  const versatz = takt ? auftaktVersatz(takt, auftakt) : 0;
  const gruppen: number[][] = [];
  let aktuell: number[] = [];
  let aktuellSchlag = -1;
  let zeit = 0;
  const schliesse = () => {
    if (aktuell.length > 1) gruppen.push(aktuell);
    aktuell = [];
    aktuellSchlag = -1;
  };
  elemente.forEach((el, i) => {
    const d = dauerEintrag(el);
    const imTakt = takt ? (zeit + versatz) % voll : zeit;
    const schlagNr = Math.floor(imTakt / schlag);
    const reicht = imTakt % schlag + d <= schlag;
    const faehig = !istLuecke(el) && !el.pause && (el.wert === 8 || (el.wert === 16 && !el.punkt)) && reicht;
    if (!faehig) {
      schliesse();
    } else {
      if (aktuell.length > 0 && schlagNr !== aktuellSchlag) schliesse();
      aktuell.push(i);
      aktuellSchlag = schlagNr;
    }
    zeit += d;
    if (takt ? (zeit + versatz) % voll % schlag === 0 : zeit % schlag === 0) schliesse();
  });
  schliesse();
  return gruppen;
}

/** Summe der Dauern einer Gruppe */
const gruppenDauer = (elemente: readonly FolgenEintrag[], g: readonly number[]) => g.reduce((s, i) => s + dauerEintrag(elemente[i]), 0);
const gruppenStart = (elemente: readonly FolgenEintrag[], g: readonly number[]) => elemente.slice(0, g[0]).reduce((s, x) => s + dauerEintrag(x), 0);

/** Wahr, wenn ein Element bei x/8 mit Zähler 6 die Taktmitte (nach 6 Sechzehnteln) überspannt */
export function ueberspanntMitte(elemente: readonly FolgenEintrag[], takt: Taktart, auftakt = 0): boolean {
  if (!(takt.n === 8 && takt.z === 6)) return false;
  const voll = taktDauer(takt);
  const versatz = auftaktVersatz(takt, auftakt);
  let zeit = 0;
  for (const el of elemente) {
    const d = dauerEintrag(el);
    const start = (zeit + versatz) % voll;
    if (start < 6 && start + d > 6) return true;
    zeit += d;
  }
  return false;
}

/** Dreierbalken: mindestens eine Balkengruppe, die eine ganze Zählzeit von 6 Sechzehnteln (zusammengesetzter Takt) deckt */
export function dreierBalken(elemente: readonly FolgenEintrag[], takt: Taktart, auftakt = 0): boolean {
  if (balkenZaehlzeit(takt) !== 6) return false;
  const versatz = auftaktVersatz(takt, auftakt);
  return balkenGruppen(elemente, takt, auftakt).some((g) => gruppenDauer(elemente, g) === 6 && (gruppenStart(elemente, g) + versatz) % 6 === 0);
}

/** Zweierbalken: mindestens eine Balkengruppe, die eine ganze Zählzeit von 4 Sechzehnteln deckt (zwei Achtel, Achtel plus zwei Sechzehntel …) */
export function zweierBalken(elemente: readonly FolgenEintrag[], takt: Taktart, auftakt = 0): boolean {
  if (balkenZaehlzeit(takt) !== 4) return false;
  const versatz = auftaktVersatz(takt, auftakt);
  return balkenGruppen(elemente, takt, auftakt).some((g) => gruppenDauer(elemente, g) === 4 && (gruppenStart(elemente, g) + versatz) % 4 === 0);
}

/** Gewicht einer Position im Takt (in Sechzehnteln) für die Synkopenregel; nur 4/4, 2/4 und 3/4 sind definiert */
export function taktGewicht(position: number, takt: Taktart): number {
  if (takt.n !== 4 || ![2, 3, 4].includes(takt.z)) throw new Error(`Synkope ist für den ${takt.z}/${takt.n}-Takt nicht definiert`);
  const p = ((position % taktDauer(takt)) + taktDauer(takt)) % taktDauer(takt);
  if (p === 0) return takt.z === 4 ? 4 : 3;
  if (takt.z === 4 && p === 8) return 3;
  if (p % 4 === 0) return 2;
  if (p % 2 === 0) return 1;
  return 0;
}

/**
 * Anfangspositionen (in Sechzehnteln ab Beginn der Folge) aller synkopischen Noten. Eine Note (keine Pause) ist synkopisch, wenn
 * innerhalb ihrer Dauer (nach dem Anfang, vor dem Ende) eine Position mit größerem Gewicht liegt als ihr Anfang.
 * Für 6/8 und 3/8 nicht definiert (wirft).
 */
export function synkopenStellen(elemente: readonly RhythmusElement[], takt: Taktart): number[] {
  const stellen: number[] = [];
  let zeit = 0;
  for (const el of elemente) {
    const d = dauer(el);
    if (!el.pause) {
      const anfang = taktGewicht(zeit, takt);
      for (let p = zeit + 1; p < zeit + d; p++) {
        if (taktGewicht(p, takt) > anfang) {
          stellen.push(zeit);
          break;
        }
      }
    }
    zeit += d;
  }
  return stellen;
}

export const hatSynkope = (elemente: readonly RhythmusElement[], takt: Taktart) => synkopenStellen(elemente, takt).length > 0;

/**
 * Teilt eine Folge mit Auftakt: das erste Stück ist der Auftakt (Summe genau `auftakt`), danach volle Takte. Mit
 * `schlussErgaenzt` darf der letzte Takt um den Auftakt verkürzt sein (Auftakt und Schlusstakt ergeben zusammen einen Takt).
 * null bei Fehlern (Element über einen Strich hinaus, Takt nicht voll).
 */
export function inTakteMitAuftakt(elemente: readonly RhythmusElement[], t: Taktart, auftakt: number, schlussErgaenzt = false): RhythmusElement[][] | null {
  if (auftakt <= 0) return inTakte(elemente, t);
  if (auftakt >= taktDauer(t)) return null;
  let summe = 0;
  let n = 0;
  while (n < elemente.length && summe < auftakt) summe += dauer(elemente[n++]);
  if (summe !== auftakt) return null;
  const rest = elemente.slice(n);
  const voll = taktDauer(t);
  const kurz = voll - auftakt;
  let tail = rest;
  let schluss: RhythmusElement[] = [];
  if (schlussErgaenzt) {
    // letzten Takt der Länge `kurz` abtrennen
    let s = 0;
    let k = rest.length;
    while (k > 0 && s < kurz) s += dauer(rest[--k]);
    if (s !== kurz) return null;
    tail = rest.slice(0, k);
    schluss = rest.slice(k);
  }
  const takte = tail.length ? inTakte(tail, t) : [];
  if (!takte) return null;
  return [elemente.slice(0, n), ...takte, ...(schluss.length ? [schluss] : [])];
}

/** Wahr, wenn die Dauer (in Sechzehnteln) als ein einzelnes Notenzeichen schreibbar ist (1, 2, 3, 4, 6, 8, 12, 16) */
export const einzeln = (d: number) => [1, 2, 3, 4, 6, 8, 12, 16].includes(d);

export type Zaehleinheit = "viertel" | "achtel" | "sechzehntel";
const EINHEIT_TEILER: Record<Zaehleinheit, number> = { viertel: 4, achtel: 2, sechzehntel: 1 };
const EINHEIT_NAME: Record<Zaehleinheit, string> = { viertel: "Viertel", achtel: "Achtel", sechzehntel: "Sechzehntel" };

/**
 * Größte Zähleinheit, in der alle Dauern ganzzahlig sind (Sechzehntel oder punktierte Achtel erzwingen Sechzehntel). Im x/8-Takt
 * höchstens Achtel.
 */
export function zaehleinheit(dauern: readonly number[], takt?: Taktart): Zaehleinheit {
  if (!(takt && takt.n === 8) && dauern.every((d) => d % 4 === 0)) return "viertel";
  if (dauern.every((d) => d % 2 === 0)) return "achtel";
  return "sechzehntel";
}

/** Kanonischer Text einer Dauer in einer Zähleinheit: „3 Viertel“, „6 Achtel“, „12 Sechzehntel“; wirft, wenn die Dauer nicht ganzzahlig passt */
export function dauerText(sechzehntel: number, einheit: Zaehleinheit): string {
  const t = EINHEIT_TEILER[einheit];
  if (sechzehntel % t !== 0 || sechzehntel <= 0) throw new Error(`${sechzehntel} Sechzehntel sind keine ganzen ${EINHEIT_NAME[einheit]}`);
  return `${sechzehntel / t} ${EINHEIT_NAME[einheit]}`;
}
