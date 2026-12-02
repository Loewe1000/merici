// Spielbaustein Bingo (rein rechnerisch, ohne React; Oberfläche: ui/Bingo.tsx).
// Eine Karte hat Felder mit Ergebnissen. Aufgaben erscheinen nacheinander, das Kind tippt das Feld mit dem Ergebnis an.
//
// Regeln für jede Karte (prüft pruefeKarte, der Test läuft über viele Startwerte):
//   1. Jede Aufgabe hat genau ein passendes Feld (die Felder sind alle verschieden).
//   2. Die übrigen Felder sind Ablenker: Ergebnisse typischer Fehler. Jede Aufgabe hat mindestens einen davon auf der Karte,
//      und jeder bekommt einen eigenen Denkanstoß (ohne die Lösung zu nennen).
//   3. Die Karte ist erfüllbar: Die Felder der Aufgaben enthalten so viele Reihen, wie das Ziel verlangt.
//   4. Zufall steckt nur in der Reihenfolge der Aufgaben (und in der Wahl der Karte).
import { mischen } from "./ui/runden";

export interface BingoFeld {
  /** eindeutiger Schlüssel (der Wert, nicht die Schreibweise) */
  id: string;
  /** was auf dem Feld steht; „3/4“ und „1 1/2“ werden als Brüche gesetzt */
  anzeige: string;
}

export interface BingoAufgabe {
  text: string;
  /** Feld mit dem richtigen Ergebnis */
  ziel: string;
  /** Denkanstoß je falsches Feld (Feld-ID → Satz). Fehlt ein Feld, gilt `allgemein`. */
  hinweise: Record<string, string>;
  /** Felder auf der Karte, die typische Fehler zu dieser Aufgabe sind */
  typisch: string[];
  allgemein: string;
}

export interface BingoKarte {
  /** Felder je Zeile (3 oder 4) */
  groesse: number;
  /** groesse² Felder, Zeile für Zeile */
  felder: BingoFeld[];
  /** die Aufgaben der Karte (Reihenfolge: Reihenfolge der Felder; gespielt wird gemischt) */
  aufgaben: BingoAufgabe[];
  /** so viele verschiedene Reihen müssen voll sein */
  reihen: number;
}

/** alle Reihen einer Karte: Zeilen, Spalten, zwei Diagonalen (als Feldnummern) */
export function alleReihen(n: number): number[][] {
  const r: number[][] = [];
  for (let i = 0; i < n; i++) {
    r.push(Array.from({ length: n }, (_, j) => i * n + j));
    r.push(Array.from({ length: n }, (_, j) => j * n + i));
  }
  r.push(Array.from({ length: n }, (_, i) => i * n + i));
  r.push(Array.from({ length: n }, (_, i) => i * n + (n - 1 - i)));
  return r;
}

/** voll markierte Reihen */
export function volleReihen(markiert: ReadonlySet<number>, n: number): number[][] {
  return alleReihen(n).filter((r) => r.every((i) => markiert.has(i)));
}

/** Zahl der Aufgaben, die man lösen muss, wenn man die Aufgaben in der gegebenen Reihenfolge bekommt, bis das Ziel erreicht ist */
export function aufgabenBisZiel(karte: BingoKarte, folge: readonly BingoAufgabe[]): number {
  const pos = new Map(karte.felder.map((f, i) => [f.id, i]));
  const markiert = new Set<number>();
  for (let k = 0; k < folge.length; k++) {
    markiert.add(pos.get(folge[k].ziel)!);
    if (volleReihen(markiert, karte.groesse).length >= karte.reihen) return k + 1;
  }
  return Infinity;
}

/** Reihenfolge der Aufgaben (der einzige Zufall im Spiel) */
export const aufgabenFolge = (karte: BingoKarte, rnd: () => number): BingoAufgabe[] => mischen(rnd, karte.aufgaben);

/** Probleme einer Karte; leer = in Ordnung */
export function pruefeKarte(karte: BingoKarte): string[] {
  const p: string[] = [];
  const n = karte.groesse;
  if (karte.felder.length !== n * n) p.push(`Felderzahl ${karte.felder.length} passt nicht zu ${n}×${n}`);
  const ids = new Set(karte.felder.map((f) => f.id));
  if (ids.size !== karte.felder.length) p.push("zwei Felder mit demselben Wert");
  if (new Set(karte.felder.map((f) => f.anzeige)).size !== karte.felder.length) p.push("zwei Felder sehen gleich aus");
  const ziele = karte.aufgaben.map((a) => a.ziel);
  if (new Set(ziele).size !== ziele.length) p.push("zwei Aufgaben mit demselben Ergebnisfeld");
  const zielSet = new Set(ziele);
  for (const a of karte.aufgaben) {
    if (!ids.has(a.ziel)) p.push(`Ergebnis von „${a.text}“ fehlt auf der Karte`);
    if (a.typisch.length === 0) p.push(`„${a.text}“ hat keinen Ablenker mit typischem Fehler`);
    for (const t of a.typisch) {
      if (!ids.has(t)) p.push(`Ablenker ${t} von „${a.text}“ liegt nicht auf der Karte`);
      if (t === a.ziel) p.push(`Ablenker gleich Lösung bei „${a.text}“`);
      if (!a.hinweise[t]) p.push(`Ablenker ${t} bei „${a.text}“ ohne Hinweis`);
    }
    if (/—|\s–\s/.test(a.text + Object.values(a.hinweise).join(" ") + a.allgemein)) p.push("Gedankenstrich im Text");
  }
  // erfüllbar: die Aufgabenfelder enthalten genug Reihen (und zwar so, dass jede Reihenfolge am Ende das Ziel erreicht)
  const alleMarkiert = new Set(karte.felder.flatMap((f, i) => (zielSet.has(f.id) ? [i] : [])));
  if (volleReihen(alleMarkiert, n).length < karte.reihen) p.push("Karte nicht erfüllbar");
  return p;
}

// ---------------------------------------------------------------------------------------------------------------------
// Karten aus einem Pool von Aufgaben bauen (Bruch-Bingo, Prozent-Bingo)

export interface AufgabeRoh {
  text: string;
  ergebnis: BingoFeld;
  /** typische Fehler: Ergebnis und Denkanstoß */
  fehler: { feld: BingoFeld; hinweis: string }[];
  allgemein?: string;
}

export interface KartenForm {
  groesse: number;
  /** Zahl der Aufgaben (= Felder mit richtigem Ergebnis); der Rest sind Ablenker */
  aufgaben: number;
  /** so viele verschiedene Reihen müssen voll sein (1 oder 2) */
  reihen: 1 | 2;
}

/** Plätze der Aufgabenfelder: eine Reihe bzw. Zeile und Spalte, aufgefüllt mit zufälligen Plätzen */
function aufgabenPlaetze(form: KartenForm, rnd: () => number): number[] {
  const n = form.groesse;
  const plaetze = new Set<number>();
  if (form.reihen === 1) {
    for (const i of mischen(rnd, alleReihen(n))[0]) plaetze.add(i);
  } else {
    const z = Math.floor(rnd() * n), s = Math.floor(rnd() * n);
    for (let j = 0; j < n; j++) { plaetze.add(z * n + j); plaetze.add(j * n + s); }
  }
  const rest = mischen(rnd, Array.from({ length: n * n }, (_, i) => i).filter((i) => !plaetze.has(i)));
  while (plaetze.size < form.aufgaben && rest.length) plaetze.add(rest.pop()!);
  return [...plaetze];
}

/**
 * Baut eine Karte aus einem Aufgabenpool oder gibt null zurück (dann mit anderem Zufall noch einmal versuchen).
 * Ablenker: für jede Aufgabe mindestens ein typischer Fehler, der Rest der Karte wird mit weiteren Fehlern aufgefüllt.
 */
export function baueKarte(pool: readonly AufgabeRoh[], form: KartenForm, rnd: () => number): BingoKarte | null {
  const n = form.groesse;
  const anzAblenker = n * n - form.aufgaben;
  const gewaehlt: AufgabeRoh[] = [];
  const ergIds = new Set<string>();
  const ergAnz = new Set<string>();
  for (const a of mischen(rnd, pool)) {
    if (gewaehlt.length >= form.aufgaben) break;
    if (ergIds.has(a.ergebnis.id) || ergAnz.has(a.ergebnis.anzeige)) continue;
    gewaehlt.push(a); ergIds.add(a.ergebnis.id); ergAnz.add(a.ergebnis.anzeige);
  }
  if (gewaehlt.length < form.aufgaben) return null;

  const ablenker = new Map<string, BingoFeld>();
  const brauchbar = (f: BingoFeld) => !ergIds.has(f.id) && !ergAnz.has(f.anzeige);
  // 1. jede Aufgabe bekommt mindestens einen eigenen Ablenker
  for (const a of gewaehlt) {
    const kandidaten = a.fehler.filter((e) => brauchbar(e.feld));
    if (!kandidaten.length) return null;
    if (kandidaten.some((e) => ablenker.has(e.feld.id))) continue;
    if (ablenker.size >= anzAblenker) return null;
    const e = mischen(rnd, kandidaten)[0];
    ablenker.set(e.feld.id, e.feld);
  }
  // 2. auffüllen mit weiteren typischen Fehlern
  const weitere = mischen(rnd, gewaehlt.flatMap((a) => a.fehler.map((e) => e.feld)).filter((f) => brauchbar(f) && !ablenker.has(f.id)));
  const anzeigen = new Set([...ablenker.values()].map((f) => f.anzeige));
  for (const f of weitere) {
    if (ablenker.size >= anzAblenker) break;
    if (ablenker.has(f.id) || anzeigen.has(f.anzeige)) continue;
    ablenker.set(f.id, f); anzeigen.add(f.anzeige);
  }
  if (ablenker.size !== anzAblenker) return null;

  const plaetze = aufgabenPlaetze(form, rnd);
  const felder: BingoFeld[] = new Array(n * n);
  const ziele = mischen(rnd, gewaehlt);
  plaetze.forEach((platz, k) => { felder[platz] = ziele[k].ergebnis; });
  const ab = mischen(rnd, [...ablenker.values()]);
  for (let i = 0; i < n * n; i++) if (!felder[i]) felder[i] = ab.pop()!;

  const aufgaben: BingoAufgabe[] = gewaehlt.map((a) => {
    const hinweise: Record<string, string> = {};
    const typisch: string[] = [];
    for (const e of a.fehler) {
      if (felder.some((f) => f.id === e.feld.id) && e.feld.id !== a.ergebnis.id) { hinweise[e.feld.id] = e.hinweis; typisch.push(e.feld.id); }
    }
    return { text: a.text, ziel: a.ergebnis.id, hinweise, typisch, allgemein: a.allgemein ?? "Dieses Feld gehört zu einer anderen Aufgabe. Rechne noch einmal nach." };
  });
  const karte: BingoKarte = { groesse: n, felder, aufgaben, reihen: form.reihen };
  return pruefeKarte(karte).length === 0 ? karte : null;
}

/** Karte mit Wiederholungen bauen; wirft einen Fehler, wenn der Pool nie eine gültige Karte ergibt (Fehler im Inhalt) */
export function karteAusPool(pool: readonly AufgabeRoh[], form: KartenForm, rnd: () => number): BingoKarte {
  for (let i = 0; i < 400; i++) {
    const k = baueKarte(pool, form, rnd);
    if (k) return k;
  }
  throw new Error("Bingo: keine gültige Karte aus dem Pool zu bauen");
}
