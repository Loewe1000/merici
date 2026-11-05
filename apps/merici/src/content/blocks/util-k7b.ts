// Helfer für Kapitel 7.7–7.10 (Dezimalzahlen, periodische Dezimalzahlen, Prozente).
// Dezimalzahlen werden intern als ganze Zahl n mit d Nachkommastellen gespeichert (Wert = n / 10^d).
// Eine ganze Zahl geteilt durch eine Zehnerpotenz ist in JavaScript exakt darstellbar → keine Rundungsartefakte.
// Brüche sind Zähler/Nenner-Paare, periodische Zahlen { int, pre, period } als Ziffernfolgen.

import { formatNumber } from "../check";
import type { FracInline, Mistake, NumberGap } from "../types";

export const fmt = formatNumber;

// ---------------------------------------------------------------------------
// Ganze Zahlen

export const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
export const P10 = (d: number) => 10 ** d;

// ---------------------------------------------------------------------------
// Dezimalzahlen

export interface Dec { n: number; d: number }

export const D = (n: number, d: number): Dec => ({ n, d });
/** Zahlenwert (exakt: ganze Zahl / Zehnerpotenz) */
export const val = (x: Dec) => x.n / P10(x.d);

/** Endnullen weglassen: 3,50 → 3,5 */
export function norm(x: Dec): Dec {
  let { n, d } = x;
  while (d > 0 && n % 10 === 0) { n /= 10; d--; }
  return { n, d };
}

/** Anzeige mit Komma; keepZeros = Endnullen stehen lassen (2,50 €) */
export function fd(x: Dec, keepZeros = false): string {
  const y = keepZeros ? x : norm(x);
  const p = P10(y.d);
  const int = Math.floor(y.n / p);
  const frac = y.n % p;
  return fmt(int) + (y.d > 0 ? "," + String(frac).padStart(y.d, "0") : "");
}

/** auf gemeinsame Stellenzahl bringen und vergleichen: −1, 0, 1 */
export function cmpDec(a: Dec, b: Dec): number {
  const d = Math.max(a.d, b.d);
  const x = a.n * P10(d - a.d);
  const y = b.n * P10(d - b.d);
  return x < y ? -1 : x > y ? 1 : 0;
}

/** Ganze und Nachkommateil als Zahl (ohne Endnullen-Normierung) */
export const intPart = (x: Dec) => Math.floor(x.n / P10(x.d));
export const fracPart = (x: Dec) => x.n % P10(x.d);

/** Ziffer an Stelle 10^e (e < 0 = Nachkommastellen) */
export function digitOf(x: Dec, e: number): number {
  const shift = x.d + e;
  if (shift < 0) return 0;
  return Math.floor(x.n / P10(shift)) % 10;
}

// ---------------------------------------------------------------------------
// Brüche

export interface Fr { num: number; den: number }

export function reduce(f: Fr): Fr {
  const g = gcd(f.num, f.den);
  return { num: f.num / g, den: f.den / g };
}

/** kleinster Zehnerbruch, falls es einen gibt (nach dem Kürzen nur 2 und 5 im Nenner) */
export function toDec(f: Fr): Dec | null {
  const r = reduce(f);
  for (let d = 0; d <= 6; d++) if (P10(d) % r.den === 0) return { n: (r.num * P10(d)) / r.den, d };
  return null;
}

/** Vergleich zweier Brüche */
export const cmpFr = (a: Fr, b: Fr) => Math.sign(a.num * b.den - b.num * a.den);

export const frText = (f: Fr) => `${f.num}/${f.den}`;
/** „2 3/4“ oder „3/4“ */
export function mixedText(f: Fr): string {
  const w = Math.floor(f.num / f.den);
  const rest = f.num % f.den;
  if (w === 0) return frText(f);
  if (rest === 0) return fmt(w);
  return `${w} ${rest}/${f.den}`;
}

/** Bruch im Fließtext (Zahlen oder Lücken) */
export function fr(num: number | NumberGap, den: number | NumberGap, whole?: number | NumberGap): FracInline {
  return { frac: whole === undefined ? { num, den } : { whole, num, den } };
}

// ---------------------------------------------------------------------------
// Lücken

/** Zahlenlücke; Fehlerhinweise für die richtige Antwort oder doppelte Werte werden entfernt. */
export function gap(answer: number, extra: Partial<NumberGap> = {}): NumberGap {
  const g: NumberGap = { gap: "number", answer, ...extra };
  if (!Number.isInteger(answer)) g.decimal = true;
  if (extra.mistakes) {
    const seen = new Set<number>();
    g.mistakes = extra.mistakes.filter((item) => {
      if (!Number.isFinite(item.value) || item.value < 0 || Math.abs(item.value - answer) < 1e-9) return false;
      const key = Math.round(item.value * 1e6);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    if (!g.mistakes.length) delete g.mistakes;
  }
  return g;
}

/** Lücke für eine Dezimalzahl: Komma-Taste immer an, Feldbreite verrät die Stellenzahl nicht. */
export function dgap(x: Dec, extra: Partial<NumberGap> = {}): NumberGap {
  const len = fd(x).replace(/\s/g, "").length;
  return gap(val(x), { decimal: true, width: Math.max(5, len), ...extra });
}

/** Lücke für einen Zähler/Nenner: feste Mindestbreite, damit 10 / 100 / 1000 nicht verraten wird. */
export const fgap = (answer: number, mistakes?: Mistake[], width = 4) => gap(answer, { width: Math.max(width, String(answer).length), mistakes });

/** Einzelziffer (Stellenwerttafel, Nachkommaziffern) */
export const digitGap = (answer: number): NumberGap => ({ gap: "number", answer, width: 1 });

export const m = (value: number, message: string): Mistake => ({ value, message });

// ---------------------------------------------------------------------------
// Periodische Dezimalzahlen

/** int, Ziffern vor der Periode (nach dem Komma) und Periode, z. B. 0,8333… = { int: 0, pre: "8", period: "3" } */
export interface Per { int: number; pre: string; period: string }

/** Periodenstrich als kombinierender Überstrich (U+0305) über jeder Ziffer der Periode. */
export const overline = (digits: string) => [...digits].map((c) => c + "̅").join("");

/** 0,83̅ – Schreibweise mit Periodenstrich */
export const perText = (p: Per) => `${fmt(p.int)},${p.pre}${overline(p.period)}`;

/** 0,83333… – ausgeschrieben mit Pünktchen (mindestens 3 Perioden, mindestens 7 Nachkommaziffern) */
export function dotsText(p: Per, minDigits = 7): string {
  let s = p.pre + p.period.repeat(3);
  while (s.length < minDigits) s += p.period;
  return `${fmt(p.int)},${s}…`;
}

/** Ziffern nach dem Komma, beliebig viele */
export function perDigits(p: Per, count: number): number[] {
  let s = p.pre;
  while (s.length < count) s += p.period;
  return [...s.slice(0, count)].map(Number);
}

/** Bruch zu einer periodischen Zahl (nicht gekürzt): x = int + (pre + period/(10^p − 1)) / 10^k */
export function perToFr(p: Per): Fr {
  const k = p.pre.length;
  const q = P10(p.period.length) - 1;
  const den = P10(k) * q;
  const preNum = p.pre ? Number(p.pre) : 0;
  const num = p.int * den + preNum * q + Number(p.period);
  return reduce({ num, den });
}

/** Schriftliche Division num : den – Ziffern nach dem Komma, Reste, Beginn und Länge der Periode (Länge 0 = abbrechend). */
export function longDivision(num: number, den: number, maxDigits = 30): { int: number; digits: number[]; rests: number[]; preLen: number; periodLen: number } {
  const int = Math.floor(num / den);
  let r = num % den;
  const digits: number[] = [];
  const rests: number[] = [];
  const seen = new Map<number, number>();
  while (r !== 0 && !seen.has(r) && digits.length < maxDigits) {
    seen.set(r, digits.length);
    rests.push(r);
    r *= 10;
    digits.push(Math.floor(r / den));
    r %= den;
  }
  if (r === 0) return { int, digits, rests, preLen: digits.length, periodLen: 0 };
  const start = seen.get(r) ?? 0;
  return { int, digits, rests, preLen: start, periodLen: digits.length - start };
}

/** Bruch → periodische Zahl (null, wenn abbrechend) */
export function frToPer(f: Fr): Per | null {
  const { int, digits, preLen, periodLen } = longDivision(f.num, f.den);
  if (periodLen === 0) return null;
  return { int, pre: digits.slice(0, preLen).join(""), period: digits.slice(preLen, preLen + periodLen).join("") };
}

/** Bruch → Text als Dezimalzahl (abbrechend mit Komma, sonst mit Periodenstrich) */
export function frDecText(f: Fr): string {
  const dec = toDec(f);
  if (dec) return fd(dec);
  return perText(frToPer(f)!);
}

// ---------------------------------------------------------------------------
// Texte

export const PLACE_LOW = ["Zehntel", "Hundertstel", "Tausendstel", "Zehntausendstel"];
/** Dativ Plural: „bei den Zehnteln“ */
export const PLACE_LOW_DAT = ["Zehnteln", "Hundertsteln", "Tausendsteln", "Zehntausendsteln"];
export const STELLEN = ["keine Stelle", "eine Stelle", "zwei Stellen", "drei Stellen", "vier Stellen"];
export const WORD = ["null", "eins", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun"];

// ---------------------------------------------------------------------------
// Fehlerarten (Kapitel 7.7–7.10): Stichwort (Lernstand), Warum, Regel, nächster Handgriff, Zeile im Lösungsweg.
// Die Generatoren setzen die Fehlerart direkt an der Stelle, an der sie den Fehlerwert erzeugen. Die Texte kommen ohne
// Zahlen der Aufgabe aus (nichts verrät die Lösung).

export interface KindB { tag: string; why: string; rule?: string; next: string; short: string }
const kb = (tag: string, why: string, rule: string | undefined, next: string, short: string): KindB => ({ tag, why, ...(rule ? { rule } : {}), next, short });

export const KB = {
  // ---- Stellenwert, Zehnerbruch, Bruch und Dezimalzahl ----
  "nenner-zehnerpotenz": kb("Nenner falsch gewählt", "Dein Nenner passt nicht zur Stelle der letzten Ziffer.", "Der Nenner heißt wie die Stelle der letzten Ziffer: Zehntel, Hundertstel, Tausendstel …", "Zähle, an der wievielten Stelle nach dem Komma die letzte Ziffer steht, und wähle den passenden Nenner.", "Der Nenner passt nicht zur letzten Stelle."),
  "stellen-nach-nullen": kb("Stellenzahl falsch", "Die Zahl der Stellen nach dem Komma passt nicht zur Zahl der Nullen im Nenner.", "Der Nenner sagt, wie viele Stellen nach dem Komma stehen: eine Null im Nenner heißt eine Stelle, zwei Nullen zwei Stellen.", "Zähle die Nullen im Nenner und schreibe genau so viele Stellen nach dem Komma.", "Die Zahl der Nullen im Nenner bestimmt die Stellen."),
  "nullen-vorne": kb("Nullen vorne vergessen", "Du hast die Ziffern nicht bis zur richtigen Stelle nach hinten gerückt.", "Fehlen Stellen, füllst du sie vorne mit Nullen auf.", "Zähle die Stellen nach dem Komma und fülle vorne mit Nullen auf.", "Vorne fehlen Nullen."),
  "nenner-hinter-komma": kb("Nenner hinters Komma", "Du hast den Nenner hinter das Komma geschrieben.", "Der Nenner steht nicht in der Zahl. Er sagt nur, wie viele Stellen nach dem Komma stehen.", "Schreibe die Ziffern des Zählers und lies am Nenner ab, wie viele Stellen es sein müssen.", "Der Nenner zählt Stellen und wird nicht hinter das Komma geschrieben."),
  "nullen-weggelassen": kb("Nullen weggelassen", "Du hast Nullen nach dem Komma weggelassen.", "Nullen zwischen Komma und den anderen Ziffern halten die Stellen frei und dürfen nicht fehlen.", "Prüfe von links, ob jede Stelle nach dem Komma eine Ziffer hat, auch eine Null.", "Die Nullen halten die Stellen frei."),
  "hundertstel-als-zehntel": kb("Stelle verwechselt", "Du hast Hundertstel wie Zehntel behandelt.", "Hundertstel stehen an der zweiten Stelle nach dem Komma. Davor steht die Stelle der Zehntel.", "Schreibe zuerst die Zehntel-Stelle, dann die Hundertstel-Stelle.", "Hundertstel stehen an der zweiten Stelle."),
  "zaehler-ganze-doppelt": kb("Ganze doppelt", "Du hast die Ganzen in den Zähler mitgeschrieben, obwohl sie vor dem Bruch stehen.", "Bei einer gemischten Zahl stehen die Ganzen vor dem Bruch. Im Zähler stehen nur die Ziffern nach dem Komma.", "Trenne bei der Dezimalzahl die Ganzen ab und schreibe nur den Rest in den Zähler.", "Die Ganzen stehen schon vor dem Bruch."),
  "zaehler-ganze-fehlen": kb("Ganze im Zähler vergessen", "Du hast die Ganzen im Zähler nicht berücksichtigt.", "Beim unechten Bruch stecken die Ganzen im Zähler: Sie werden in Zehntel, Hundertstel oder Tausendstel umgerechnet.", "Rechne die Ganzen in Teile um und zähle die Stellen nach dem Komma dazu.", "Die Ganzen gehören mit in den Zähler."),
  "ganze-vergessen": kb("Ganze vergessen", "Du hast die Ganzen der Dezimalzahl nicht berücksichtigt.", "Eine Dezimalzahl mit Ganzen ist größer als diese Ganzen.", "Prüfe, ob dein Bruch größer ist als die ganze Zahl vor dem Komma.", "Die Ganzen fehlen."),
  "kuerz-nicht-gekuerzt": kb("Nicht gekürzt", "Du hast den Bruch nicht gekürzt.", "Kürzen heißt, Zähler und Nenner durch dieselbe Zahl zu teilen.", "Suche eine Zahl, durch die Zähler und Nenner teilbar sind, und teile beide.", "Der Bruch ist noch nicht gekürzt."),
  "kuerz-nicht-voll": kb("Nicht vollständig gekürzt", "Der Bruch lässt sich noch weiter kürzen.", "Vollständig gekürzt ist ein Bruch, wenn Zähler und Nenner keinen gemeinsamen Teiler mehr haben.", "Suche einen weiteren gemeinsamen Teiler von Zähler und Nenner.", "Hier geht das Kürzen noch weiter."),
  "erw-plus": kb("Addiert statt erweitert", "Du hast die Erweiterungszahl addiert.", "Erweitern heißt multiplizieren.", "Multipliziere den Nenner mit einer Zahl, die den gewünschten Nenner ergibt.", "Erweitern heißt multiplizieren."),
  "erw-zaehler": kb("Zähler nicht erweitert", "Du hast nur den Nenner erweitert.", "Beim Erweitern werden Zähler und Nenner mit derselben Zahl multipliziert.", "Multipliziere auch den Zähler mit der Erweiterungszahl.", "Zähler und Nenner müssen gleich behandelt werden."),
  "kuerz-zaehler": kb("Zähler nicht gekürzt", "Du hast nur den Nenner gekürzt.", "Beim Kürzen werden Zähler und Nenner durch dieselbe Zahl geteilt.", "Teile auch den Zähler durch die Kürzungszahl.", "Zähler und Nenner müssen gleich behandelt werden."),
  "kuerz-nenner-zehner": kb("Nenner nicht passend", "Dein Nenner ist noch keine Zehnerpotenz.", "Beim Kürzen auf einen Zehnerbruch muss der Nenner zehn, hundert oder tausend werden.", "Suche die Zahl, durch die du den Nenner teilen musst, damit ein Zehnerbruch entsteht.", "Der Nenner muss zum Zehnerbruch werden."),
  "erst-kuerzen": kb("Zu früh abgelesen", "Du hast die Dezimalzahl abgelesen, bevor der Bruch ein Zehnerbruch war.", "Erst wird der Bruch zu einem Zehnerbruch gekürzt oder erweitert, dann liest du die Dezimalzahl ab.", "Bringe den Bruch zuerst auf den Nenner zehn, hundert oder tausend.", "Erst kürzen oder erweitern, dann ablesen."),
  "zehnerbruch-zu-gross": kb("Nenner zu groß", "Es geht mit einem kleineren Zehnerbruch.", "Wähle den kleinsten Zehnerbruch, in den sich der Bruch umformen lässt.", "Probiere, ob ein kleinerer Nenner (Zehntel oder Hundertstel) schon reicht.", "Ein kleinerer Zehnerbruch genügt."),
  "zaehler-hinter-komma": kb("Zähler hinters Komma", "Du hast den Zähler des Bruchs einfach hinter das Komma geschrieben.", "Ein Bruch ist erst dann eine Dezimalzahl, wenn er ein Zehnerbruch ist oder durch Teilen umgerechnet wird.", "Bringe den Bruch auf einen Zehnerbruch oder teile den Zähler durch den Nenner.", "Der Zähler allein ist noch keine Dezimalzahl."),
  "ganze-doppelt-einsetzen": kb("Ganze vergessen", "Du hast die Ganzen beim Umschreiben nicht berücksichtigt.", "Bei einer gemischten Zahl gehören die Ganzen vor das Komma.", "Schreibe die Ganzen zuerst vor das Komma.", "Die Ganzen gehören vor das Komma."),
  "ganze-gemischt": kb("Ganze nicht vorn", "Du hast die Ganzen in den Zähler geschrieben statt vor den Bruch.", "Eine gemischte Zahl hat Ganze vor dem Bruch.", "Schreibe die Ganzen vor den Bruch.", "Die Ganzen stehen vor dem Bruch."),
  "zehntel-zweite-stelle": kb("Stelle verwechselt", "Du hast Zehntel an die Stelle der Hundertstel geschrieben.", "Zehntel stehen direkt rechts neben dem Komma, an der ersten Stelle.", "Schreibe die Zehntel direkt hinter das Komma.", "Zehntel stehen an der ersten Stelle."),
  "dez-ohne-null": kb("Komma vergessen", "Du hast die Zahl der Hundertstel ohne Komma geschrieben.", "Hundertstel sind Teile eines Ganzen: Als Dezimalzahl steht vor dem Komma eine Null.", "Schreibe eine Null, das Komma und dann die Hundertstel.", "Vor dem Komma steht eine Null."),
  // ---- Größen, Zeiten, Millionen ----
  "hundertstel-zehntelstelle": kb("Stelle verwechselt", "Du hast Hundertstel an die Stelle der Zehntel geschrieben.", "Hundertstel stehen an der zweiten Stelle nach dem Komma. Davor kommt die Stelle der Zehntel, gegebenenfalls eine Null.", "Schreibe zuerst die Zehntel (eine Null, wenn es keine gibt), dann die Hundertstel.", "Hundertstel stehen an der zweiten Stelle."),
  "nur-zehntel": kb("Nur Zehntel", "Du hast nur die Zehntel eingetragen.", "Die beiden Ziffern nach dem Komma zusammen sind die Hundertstel.", "Lies beide Ziffern nach dem Komma als eine Zahl.", "Die Hundertstel sind beide Ziffern zusammen."),
  "mio-tausend": kb("Zu klein", "Du hast nur Tausender statt Hunderttausender oder mehr geschrieben.", "Eine Million sind eine Eins mit sechs Nullen. Die erste Stelle nach dem Komma sind die Hunderttausender.", "Bestimme für jede Ziffer nach dem Komma, ob sie Hunderttausender, Zehntausender oder Tausender zählt.", "Eine Million hat sechs Nullen."),
  "mio-ziffern": kb("Ziffern falsch gesetzt", "Deine Ziffern stehen nicht an den richtigen Stellen.", "Eine Million hat sechs Nullen: Die Stellen nach dem Komma werden zu Hunderttausendern, Zehntausendern und Tausendern.", "Schreibe die Ziffern nach dem Komma an die passenden Stellen und fülle rechts mit Nullen auf.", "Die Ziffern müssen an die Stellen der Millionen."),
  "einheit-falsch": kb("Falsche Einheit", "Dein Ergebnis passt zu einer anderen Einheit.", "Die Zahl im Feld gehört zur Einheit hinter dem Feld.", "Rechne dein Ergebnis in die verlangte Einheit um.", "Die Einheit passt nicht."),
  // ---- Vergleichen, Ordnen ----
  "links-groesser": kb("Größere Zahl links", "Links steht eine Zahl, die größer ist als die gegebene.", "Die linke Zahl ist kleiner als die gegebene Zahl.", "Vergleiche deine Zahl mit der gegebenen Zahl: Sie muss kleiner sein.", "Links steht die kleinere Zahl."),
  "rechts-kleiner": kb("Kleinere Zahl rechts", "Rechts steht eine Zahl, die kleiner ist als die gegebene.", "Die rechte Zahl ist größer als die gegebene Zahl.", "Vergleiche deine Zahl mit der gegebenen Zahl: Sie muss größer sein.", "Rechts steht die größere Zahl."),
  "zehntel-zu-klein": kb("Zehntel zu klein", "Deine Zahl liegt zu weit links: Sie ist nicht das Zehntel direkt vor der gegebenen Zahl.", "Gesucht sind die beiden Zehntel direkt neben der Zahl.", "Streiche alle Stellen nach dem Zehntel weg – das ist die linke Zahl.", "Es ist das Zehntel direkt davor."),
  "zehntel-zu-gross": kb("Zehntel zu groß", "Deine Zahl liegt zu weit rechts: Sie ist nicht das Zehntel direkt nach der gegebenen Zahl.", "Gesucht sind die beiden Zehntel direkt neben der Zahl.", "Nimm das linke Zehntel und zähle ein Zehntel dazu.", "Es ist das Zehntel direkt danach."),
  "eine-stelle": kb("Zu viele Stellen", "Deine Zahl hat mehr als eine Stelle nach dem Komma.", "Gesucht sind Zahlen mit genau einer Stelle nach dem Komma.", "Schneide die Zahl nach der ersten Stelle nach dem Komma ab.", "Gesucht ist eine Zahl mit einer Stelle."),
  "naechstes-ganzes": kb("Nächstes Ganzes", "Du hast das nächste Ganze eingetragen, gesucht ist aber das nächste Zehntel.", "Zwischen zwei Zehnteln liegen keine Ganzen.", "Zähle zum linken Zehntel genau ein Zehntel dazu.", "Gesucht ist das nächste Zehntel."),
  "strich-ganze": kb("Strich als Ganzes", "Du hast einen Strich mit einem Ganzen gleichgesetzt.", "Zwischen zwei Ganzen liegen zehn Striche. Ein Strich ist also ein Zehntel.", "Zähle die Abschnitte zwischen 0 und 1 und bestimme den Wert eines Striches.", "Ein Strich ist ein Zehntel."),
  "strich-hundertstel": kb("Striche falsch bewertet", "Du hast einen Strich als Hundertstel gelesen.", "Sind zwischen zwei Ganzen zehn Striche, ist ein Strich ein Zehntel.", "Zähle die Striche zwischen 0 und 1 und teile 1 durch diese Zahl.", "Ein Strich ist ein Zehntel."),
  "strich-zehntel": kb("Striche falsch bewertet", "Du hast einen Strich als Zehntel gelesen.", "Sind zwischen zwei Zehnteln zehn Striche, ist ein Strich ein Hundertstel.", "Zähle die Striche zwischen zwei beschrifteten Zahlen und bestimme daraus den Wert.", "Ein Strich ist ein Hundertstel."),
  "strich-anzahl": kb("Strichwert falsch", "Du hast den Wert eines Striches nicht aus der Zahl der Striche bestimmt.", "Der Wert eines Striches ist der Abstand zweier beschrifteter Zahlen geteilt durch die Zahl der Abschnitte.", "Zähle die Abschnitte zwischen 0 und 1 und teile 1 durch diese Zahl.", "Der Strichwert hängt von der Zahl der Abschnitte ab."),
  "komma-zu-viele": kb("Grenze nicht geprüft", "Du hast eine Möglichkeit mitgezählt, die die Bedingung nicht erfüllt.", "Entscheidend ist die Zahl vor dem Komma. Sie muss kleiner als die Grenze sein.", "Prüfe jede Möglichkeit einzeln: Ist die Zahl vor dem Komma kleiner als die Grenze?", "Nicht jede Stelle für das Komma erfüllt die Bedingung."),
  "komma-alle": kb("Nicht jede Stelle passt", "Du hast alle Stellen gezählt, ohne die Bedingung zu prüfen.", "Nur wenn die Zahl vor dem Komma kleiner als die Grenze ist, passt die Stelle.", "Prüfe bei jeder Möglichkeit die Zahl vor dem Komma.", "Nicht jede Stelle passt."),
  "komma-uebersehen": kb("Möglichkeit übersehen", "Du hast eine passende Möglichkeit nicht mitgezählt.", "Das Komma darf hinter jeder Ziffer stehen – auch direkt hinter der ersten.", "Setze das Komma nacheinander hinter jede Ziffer und prüfe jedes Mal die Zahl vor dem Komma.", "Es fehlt eine Möglichkeit."),
  // ---- periodische Dezimalzahlen ----
  "periode-doppelt": kb("Periode doppelt gezählt", "Du hast die Periode mehrfach gezählt.", "Die Periodenlänge zählt die Ziffern, die sich wiederholen, nur einmal.", "Suche die kürzeste Ziffernfolge, die sich wiederholt, und zähle ihre Ziffern.", "Die Länge zählt die Periode nur einmal."),
  "periode-beginn": kb("Beginn der Periode", "Du hast die Stelle nicht beachtet, an der die Wiederholung beginnt.", "Ziffern vor der Periode wiederholen sich nicht. Die Periode beginnt erst danach.", "Prüfe, ab welcher Stelle sich dieselbe Ziffernfolge immer wieder zeigt.", "Die ersten Ziffern gehören nicht zur Periode."),
  "periode-zu-kurz": kb("Periode zu kurz", "Du hast weniger Ziffern gezählt, als sich wiederholen.", "Die Periode endet erst, wenn der Rest zum zweiten Mal vorkommt.", "Zähle alle Ziffern bis zur ersten Wiederholung des Rests.", "Zu wenige Ziffern gezählt."),
  "periode-zu-lang": kb("Periode zu lang", "Du hast mehr Ziffern gezählt, als sich wiederholen.", "Gezählt werden nur die Ziffern, die sich wiederholen.", "Zähle nur die Ziffernfolge, die sich immer wieder zeigt.", "Zu viele Ziffern gezählt."),
  "muster-gleich": kb("Muster nicht genutzt", "Du hast die Zahl von der Aufgabe davor übernommen.", "Wird der Nenner mit zehn multipliziert, ändert sich die Zahl: Das Komma rückt.", "Vergleiche den neuen Nenner mit dem alten und überlege, wie sich das Ergebnis ändert.", "Die Zahl ist nicht mehr gleich."),
  "neuntel-zaehler": kb("Zähler falsch", "Du hast den Zähler falsch bestimmt.", "Bei Neuntel-Regeln ist die Ziffer, die sich wiederholt, der Zähler des Bruchs.", "Prüfe, welche Ziffer sich wiederholt, und schreibe sie in den Zähler.", "Die Periodenziffer ist der Zähler."),
  "neunundneunzig": kb("Nenner falsch", "Du hast den Nenner für eine Periode mit einer Ziffer gewählt.", "Im Nenner stehen so viele Neunen, wie die Periode Ziffern hat.", "Zähle die Ziffern der Periode: So viele Neunen stehen im Nenner.", "Zwei Ziffern in der Periode heißen zwei Neunen im Nenner."),
  "stufenzahl": kb("Falsch verschoben", "Du hast das Komma um die falsche Zahl von Stellen verschoben.", "Das Komma wird um so viele Stellen verschoben, wie die Periode Ziffern hat.", "Zähle die Ziffern der Periode und multipliziere mit der passenden Stufenzahl.", "Das Komma muss um die Länge der Periode rücken."),
  "ganze-abziehen": kb("Ganze nicht abgezogen", "Du hast die Ganzen der Ausgangszahl nicht mit abgezogen.", "Beim Subtrahieren fallen die Nachkommastellen weg. Die Ganzen der Ausgangszahl werden mit abgezogen.", "Ziehe die ganze Zahl der Ausgangszahl von der ganzen Zahl der verschobenen Zahl ab.", "Auch die Ganzen werden abgezogen."),
  "umkehr-faktor": kb("Faktor falsch", "Du hast den Faktor der Multiplikation statt der Differenz eingetragen.", "Wenn man die Zahl zehnmal nimmt und einmal abzieht, bleiben neunmal die Zahl übrig.", "Rechne: mal die Stufenzahl, minus einmal die Zahl.", "Gefragt ist, wie oft die Zahl übrig bleibt."),
  "ganze-vor-bruch": kb("Ganze nicht abgetrennt", "Du hast die Ganzen in den Zähler geschrieben.", "Bei einer gemischten Zahl stehen die Ganzen vor dem Bruch, im Zähler nur der Rest.", "Schreibe die Ganzen vor den Bruch und den Rest in den Zähler.", "Die Ganzen stehen vor dem Bruch."),
  // ---- Prozent ----
  "prozent-zaehler": kb("Zähler als Prozentsatz", "Du hast den Zähler als Prozentsatz genommen.", "Prozent heißt Hundertstel. Der Bruch muss zuerst den Nenner hundert haben, dann steht der Prozentsatz im Zähler.", "Erweitere oder kürze den Bruch auf den Nenner hundert und lies den Zähler ab.", "Erst auf den Nenner hundert bringen."),
  "prozent-nenner": kb("Nenner als Prozentsatz", "Du hast den Nenner als Prozentsatz genommen.", "Prozent heißt Hundertstel. Der Nenner gehört nicht in das Prozentfeld.", "Bringe den Bruch auf den Nenner hundert und lies den Zähler ab.", "Der Nenner ist nicht der Prozentsatz."),
  "prozent-hintereinander": kb("Zahlen zusammengeschoben", "Du hast Zähler und Nenner hintereinander geschrieben.", "Ein Bruch wird nicht durch Aneinanderreihen von Zähler und Nenner zum Prozentsatz.", "Erweitere den Bruch auf den Nenner hundert.", "Zähler und Nenner dürfen nicht einfach hintereinander stehen."),
  "weisse-kaestchen": kb("Weiße gezählt", "Du hast die weißen Kästchen gezählt.", "Gefragt ist der gefärbte Teil.", "Zähle die gefärbten Kästchen.", "Gefragt sind die gefärbten Kästchen."),
  "prozent-komma-dezimal": kb("Zahl statt Hundertstel", "Du hast die Zahl vor dem Prozentzeichen als Dezimalzahl geschrieben.", "Die Zahl vor dem Prozentzeichen gibt an, wie viele Hundertstel es sind.", "Schreibe die Zahl als Hundertstel: zwei Stellen nach dem Komma.", "Prozent bedeutet Hundertstel."),
  "prozent-anzahl-teile": kb("Teile statt Prozent", "Du hast die Zahl der gefärbten Teile als Prozentsatz genommen.", "Prozent zählt Hundertstel, nicht die Teile der Figur.", "Erweitere den Bruch der gefärbten Teile auf den Nenner hundert.", "Prozent ist der Anteil an hundert."),
  "prozent-eine-stelle": kb("Komma falsch verschoben", "Du hast das Komma nur um eine Stelle verschoben.", "Bei Prozent rückt das Komma um zwei Stellen.", "Verschiebe das Komma um zwei Stellen.", "Das Komma rückt um zwei Stellen."),
  "prozent-eine-stelle-links": kb("Komma falsch verschoben", "Du hast das Komma nur um eine Stelle nach links verschoben.", "Von Prozent zur Dezimalzahl rückt das Komma um zwei Stellen nach links.", "Verschiebe das Komma um zwei Stellen nach links.", "Das Komma rückt um zwei Stellen."),
  "prozent-dezimal-statt-zahl": kb("Dezimalzahl statt Prozent", "Du hast die Dezimalzahl ohne Verschiebung als Prozentsatz genommen.", "Von der Dezimalzahl zu Prozent rückt das Komma um zwei Stellen nach rechts.", "Verschiebe das Komma um zwei Stellen nach rechts.", "Das Komma rückt um zwei Stellen nach rechts."),
  "prozent-nenner-p": kb("Nenner falsch", "Du hast den Prozentsatz in den Nenner geschrieben.", "p Prozent heißt p Hundertstel: Der Prozentsatz steht im Zähler, der Nenner ist hundert.", "Schreibe den Prozentsatz in den Zähler und hundert in den Nenner.", "Der Prozentsatz ist der Zähler."),
  "prozent-von-hundert": kb("Prozent auf falsche Menge bezogen", "Du hast den Prozentsatz als Anzahl genommen.", "Prozent ist ein Anteil vom Ganzen: p Prozent sind p Hundertstel des Ganzen.", "Bestimme, wie viel Prozent ein einzelnes Teil ist, und teile den Prozentsatz durch diese Zahl.", "Der Prozentsatz bezieht sich auf das Ganze."),
  "jeder-kte": kb("Jeder k-te falsch gelesen", "Du hast „jeder k-te“ mit k Prozent gleichgesetzt.", "„Jeder fünfte“ heißt einer von fünf – das ist ein Bruch, nicht fünf Prozent.", "Schreibe „jeder k-te“ als Bruch und erweitere auf den Nenner hundert.", "Jeder k-te ist der Bruch eins durch k."),
  "rest-statt-anteil": kb("Rest statt Anteil", "Du hast den Rest ausgerechnet, gefragt ist aber der Anteil.", "Der Anteil ist der genannte Prozentsatz des Ganzen.", "Rechne den Prozentsatz vom Ganzen aus und ziehe nichts ab.", "Gefragt ist der Anteil, nicht der Rest."),
  "durch-prozentzahl": kb("Durch Prozentzahl geteilt", "Du hast durch den Prozentsatz statt durch den Nenner des Bruchs geteilt.", "Zuerst schreibst du den Prozentsatz als gekürzten Bruch, dann teilst du durch den Nenner und nimmst mit dem Zähler mal.", "Schreibe den Prozentsatz als gekürzten Bruch und rechne dann mit Nenner und Zähler.", "Es wird durch den Nenner des Bruchs geteilt."),
  "stamm-nicht-vervielfacht": kb("Nur ein Teil", "Du hast erst einen einzelnen Teil ausgerechnet.", "Erst durch den Nenner teilen, dann mit dem Zähler malnehmen.", "Multipliziere das Ergebnis noch mit dem Zähler.", "Es fehlt das Malnehmen mit dem Zähler."),
  "preis-statt-ersparnis": kb("Preis statt Ersparnis", "Du hast den neuen Preis eingetragen, gefragt ist aber die Ersparnis.", "Die Ersparnis ist der Rabatt in Euro, der neue Preis ist der alte Preis minus die Ersparnis.", "Rechne zuerst den Prozentsatz vom alten Preis aus.", "Gefragt ist die Ersparnis."),
  "ersparnis-statt-preis": kb("Ersparnis statt Preis", "Du hast die Ersparnis eingetragen, gefragt ist aber der neue Preis.", "Der neue Preis ist der alte Preis minus die Ersparnis.", "Ziehe die Ersparnis vom alten Preis ab.", "Gefragt ist der neue Preis."),
  "rabatt-groesser": kb("Preis wird größer", "Du hast die Ersparnis zum Preis dazugezählt.", "Bei einem Rabatt wird der Preis kleiner: Die Ersparnis wird abgezogen.", "Ziehe die Ersparnis vom alten Preis ab.", "Bei Rabatt wird abgezogen."),
  "prozent-einheit": kb("Einheit falsch", "Dein Ergebnis steht in der falschen Einheit.", "Die Zahl im Feld gehört zur Einheit hinter dem Feld.", "Rechne mit der Einheit, die hinter dem Feld steht.", "Die Einheit passt nicht."),
  "prozent-rest": kb("Rest statt Prozentwert", "Du hast den Rest ausgerechnet, gefragt sind die Prozent selbst.", "Gefragt ist der genannte Prozentsatz, nicht das, was übrig bleibt.", "Rechne nur den genannten Anteil aus.", "Gefragt ist der Anteil selbst."),
} as const satisfies Record<string, KindB>;

export type KindBKey = keyof typeof KB;
