// Spielbaustein Bingo (rein rechnerisch, ohne React; Oberfläche: ui/Bingo.tsx).
// Eine Karte hat Felder mit Ergebnissen. Aufgaben erscheinen nacheinander, das Kind tippt das Feld mit dem Ergebnis an
// oder „Nicht auf meiner Karte“.
//
// Regeln für jede Karte (prüft pruefeKarte, der Test läuft über viele Startwerte):
//   1. Jede Aufgabe hat genau ein passendes Feld (die Felder sind alle verschieden).
//   2. Die übrigen Felder sind Ablenker: Ergebnisse typischer Fehler. Jede Aufgabe hat mindestens einen davon auf der Karte,
//      und jeder bekommt einen eigenen Denkanstoß (ohne die Lösung zu nennen).
//   3. Die Karte ist erfüllbar: Die Felder der Aufgaben enthalten so viele Reihen, wie das Ziel verlangt.
//   4. Es gibt mehr mögliche Reihen als verlangt: Welche zuerst voll wird, entscheidet die Reihenfolge der Aufgaben.
//   5. Nieten sind Aufgaben, deren Ergebnis nicht auf der Karte steht. Auf der Karte liegt aber ein typischer Fehler dazu.
//      So kann man nicht durch Ausschließen der übrigen Felder gewinnen.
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
  /** Begründung nach der richtigen Antwort */
  lob?: string;
  /** die Bedingungen einzeln als Schildchen auf der Kugel (statt des Fließtexts, der dann vorgelesen wird) */
  chips?: { text: string; art: "ja" | "nein" | "info" }[];
  /** weitere Felder, die auch richtig sind (dann wählt das Kind eines davon) */
  auch?: string[];
  /** Begründung je richtigem Feld, wenn sie vom Feld abhängt */
  lobJe?: Record<string, string>;
  /** Prüfliste je falschem Feld: jede Bedingung mit Haken oder Kreuz (Teiler-Bingo) */
  pruefung?: Record<string, { was: string; ok: boolean }[]>;
  /** Bild zur Erklärung nach einem Fehler (Bruch-Bingo): die beiden Brüche als Streifen */
  streifen?: { a: [number, number]; b: [number, number]; plus: boolean; kd: number };
}

export interface BingoKarte {
  /** Felder je Zeile (3 oder 4) */
  groesse: number;
  /** groesse² Felder, Zeile für Zeile */
  felder: BingoFeld[];
  /** die Aufgaben der Karte (Reihenfolge: Reihenfolge der Felder; gespielt wird gemischt) */
  aufgaben: BingoAufgabe[];
  /** Aufgaben ohne passendes Feld (Antwort: „Nicht auf meiner Karte“) */
  nieten: BingoAufgabe[];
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
    const i = pos.get(folge[k].ziel);
    if (i !== undefined) markiert.add(i);
    if (volleReihen(markiert, karte.groesse).length >= karte.reihen) return k + 1;
  }
  return Infinity;
}

/** alle Feld-IDs, die zu einer Aufgabe richtig sind */
export const richtigeIds = (a: BingoAufgabe): string[] => (a.ziel ? [a.ziel, ...(a.auch ?? [])] : []);

/** noch freie Feldnummern, die zur Aufgabe passen (leer: „kein freies Feld passt“) */
export function freiePassende(felder: readonly BingoFeld[], a: BingoAufgabe, markiert: ReadonlySet<number>): number[] {
  const ids = new Set(richtigeIds(a));
  return felder.flatMap((f, i) => (ids.has(f.id) && !markiert.has(i) ? [i] : []));
}

/** Wenn die Kugeln leer sind: alle Aufgaben, die noch ein freies Feld haben, und eine Niete kommen wieder in die Trommel */
export function neueKugeln(karte: BingoKarte, markiert: ReadonlySet<number>, rnd: () => number): BingoAufgabe[] {
  const offen = karte.aufgaben.filter((a) => freiePassende(karte.felder, a, markiert).length > 0);
  return mischen(rnd, [...offen, ...mischen(rnd, karte.nieten).slice(0, 1)]);
}

/** so viele Felder fehlen noch bis zu `ziel` vollen Reihen (gemeinsame Felder zählen einmal) */
export function fehltBis(markiert: ReadonlySet<number>, n: number, ziel: number): number {
  const noetig = ziel - volleReihen(markiert, n).length;
  if (noetig <= 0) return 0;
  const offen = alleReihen(n).map((z) => z.filter((i) => !markiert.has(i))).filter((z) => z.length);
  if (noetig === 1) return Math.min(...offen.map((z) => z.length));
  return Math.min(...offen.flatMap((a, i) => offen.slice(i + 1).map((b) => new Set([...a, ...b]).size)));
}

/** das beste der möglichen Felder: das, nach dem am wenigsten fehlt (bei Gleichstand: das in den meisten offenen Reihen) */
export function besterZug(n: number, markiert: ReadonlySet<number>, kandidaten: readonly number[], ziel: number): number {
  const reihen = alleReihen(n);
  const wert = (i: number) => {
    const neu = new Set(markiert).add(i);
    const staerke = reihen.filter((r) => r.includes(i)).reduce((s, r) => s + 4 ** r.filter((j) => neu.has(j)).length, 0);
    return -fehltBis(neu, n, ziel) * 1e6 + staerke;
  };
  return [...kandidaten].sort((a, b) => wert(b) - wert(a))[0];
}

/** Stärke der Gegnerfigur: wie oft sie einen Ruf verpasst und ob sie ihr Feld klug wählt */
export interface Gegner { patzer: number; klug: boolean }

/** Die Gegnerin hat dieselben Werte, aber anders verteilt */
export const gegnerKarte = (karte: BingoKarte, rnd: () => number): BingoFeld[] => mischen(rnd, karte.felder);

/** Welches Feld stempelt die Gegnerin? null: keines (passt nicht oder verpasst) */
export function gegnerZug(felder: readonly BingoFeld[], karte: BingoKarte, a: BingoAufgabe, markiert: ReadonlySet<number>, g: Gegner, rnd: () => number): number | null {
  const frei = freiePassende(felder, a, markiert);
  if (!frei.length || rnd() < g.patzer) return null;
  return g.klug ? besterZug(karte.groesse, markiert, frei, karte.reihen) : frei[Math.floor(rnd() * frei.length)];
}

/** Reihenfolge, in der die Aufgaben samt Nieten gezogen werden */
export const aufgabenFolge = (karte: BingoKarte, rnd: () => number): BingoAufgabe[] => mischen(rnd, [...karte.aufgaben, ...karte.nieten]);

/**
 * Plätze für die Ergebnisfelder: eine mögliche Reihe mehr als verlangt, aufgefüllt mit zufälligen Plätzen.
 * `frei` sagt, welche Plätze ein Ergebnisfeld sein können. null, wenn das nicht geht.
 */
export function waehlePlaetze(n: number, anzahl: number, reihen: number, rnd: () => number, frei: (i: number) => boolean = () => true): number[] | null {
  const moeglich = alleReihen(n).filter((r) => r.every(frei));
  const gruppen = (ab: number, k: number): number[][][] =>
    k === 0 ? [[]] : moeglich.slice(ab).flatMap((r, i) => gruppen(ab + i + 1, k - 1).map((rest) => [r, ...rest]));
  const passend = gruppen(0, reihen + 1).map((g) => new Set(g.flat())).filter((s) => s.size <= anzahl);
  if (!passend.length) return null;
  const plaetze = passend[Math.floor(rnd() * passend.length)];
  const rest = mischen(rnd, Array.from({ length: n * n }, (_, i) => i).filter((i) => !plaetze.has(i) && frei(i)));
  while (plaetze.size < anzahl && rest.length) plaetze.add(rest.pop()!);
  return plaetze.size === anzahl ? [...plaetze] : null;
}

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
  for (const a of [...karte.aufgaben, ...karte.nieten]) {
    for (const t of a.auch ?? []) {
      if (!ids.has(t)) p.push(`Zweites Feld ${t} von „${a.text}“ fehlt`);
      if (a.typisch.includes(t) || a.hinweise[t]) p.push(`Richtiges Feld ${t} hat einen Fehlerhinweis bei „${a.text}“`);
    }
  }
  for (const a of karte.aufgaben) {
    if (!ids.has(a.ziel)) p.push(`Ergebnis von „${a.text}“ fehlt auf der Karte`);
    if (a.typisch.length === 0) p.push(`„${a.text}“ hat keinen Ablenker mit typischem Fehler`);
    for (const t of a.typisch) {
      if (!ids.has(t)) p.push(`Ablenker ${t} von „${a.text}“ liegt nicht auf der Karte`);
      if (t === a.ziel) p.push(`Ablenker gleich Lösung bei „${a.text}“`);
      if (!a.hinweise[t]) p.push(`Ablenker ${t} bei „${a.text}“ ohne Hinweis`);
    }
    if (/—|\s–\s/.test(a.text + Object.values(a.hinweise).join(" ") + a.allgemein + (a.lob ?? ""))) p.push("Gedankenstrich im Text");
  }
  for (const a of karte.nieten) {
    if (ids.has(a.ziel)) p.push(`Niete „${a.text}“ hat doch ein Feld`);
    if (a.typisch.length === 0 || a.typisch.some((t) => !ids.has(t) || !a.hinweise[t])) p.push(`Niete „${a.text}“ ohne Falle auf der Karte`);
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
  /** `roh`: der Fehlerwert so, wie er beim Rechnen entsteht (z. B. „9/36“); steht er anders auf dem Feld, nennt der Hinweis beides */
  fehler: { feld: BingoFeld; hinweis: string; roh?: string }[];
  allgemein?: string;
  lob?: string;
  /** Denkanstoß für ein falsches Feld, das kein typischer Fehler ist */
  sonst?: (f: BingoFeld) => string;
  /** dasselbe Ergebnis anders geschrieben (für Zwillingsfelder), oder null */
  zwilling?: (rnd: () => number) => BingoFeld | null;
  streifen?: BingoAufgabe["streifen"];
}

export interface KartenForm {
  groesse: number;
  /** Zahl der Aufgaben (= Felder mit richtigem Ergebnis); der Rest sind Ablenker */
  aufgaben: number;
  /** so viele verschiedene Reihen müssen voll sein (1 oder 2) */
  reihen: 1 | 2;
  /** Zahl der Aufgaben ohne passendes Feld */
  nieten: number;
  /** so viele Ergebnisse stehen zweimal (verschieden geschrieben) auf der Karte: dann wählt das Kind */
  zwillinge?: number;
}

/** Bruch oder gemischte Zahl als Formel */
const formel = (t: string) => {
  const m = t.match(/^(?:(\d+) )?(\d+)\/(\d+)$/);
  return m ? `$${m[1] ? m[1] + "\\," : ""}\\frac{${m[2]}}{${m[3]}}$` : t;
};
const gleichWert = (anzeige: string, roh?: string) => (roh && roh !== anzeige ? `${formel(anzeige)} ist dasselbe wie ${formel(roh)}. ` : "");

/** Wert eines Feldes ohne die Kennung der Schreibweise (Zwillinge haben die ID „wert~schreibweise“) */
export const wertVon = (id: string) => id.split("~")[0];

/**
 * Baut eine Karte aus einem Aufgabenpool oder gibt null zurück (dann mit anderem Zufall noch einmal versuchen).
 * Ablenker: für jede Aufgabe mindestens ein typischer Fehler auf der Karte (als Ablenkerfeld oder als Ergebnisfeld einer
 * anderen Aufgabe), der Rest der Karte wird mit weiteren Fehlern aufgefüllt.
 */
export function baueKarte(pool: readonly AufgabeRoh[], form: KartenForm, rnd: () => number): BingoKarte | null {
  const n = form.groesse;
  const zw = form.zwillinge ?? 0;
  const anzAblenker = n * n - form.aufgaben - zw;
  const gewaehlt: AufgabeRoh[] = [];
  const ergIds = new Set<string>();
  const ergAnz = new Set<string>();
  const ablenker = new Map<string, BingoFeld>();
  const anzeigen = new Set<string>();
  const nimmAblenker = (f: BingoFeld) => { ablenker.set(f.id, f); anzeigen.add(f.anzeige); };
  const brauchbar = (f: BingoFeld) => !ergIds.has(f.id) && !ergAnz.has(f.anzeige) && !ablenker.has(f.id) && !anzeigen.has(f.anzeige);
  const gemischt = mischen(rnd, pool);
  for (const a of gemischt) {
    if (gewaehlt.length >= form.aufgaben) break;
    const { id, anzeige } = a.ergebnis;
    if (ergIds.has(id) || ergAnz.has(anzeige) || ablenker.has(id) || anzeigen.has(anzeige)) continue;
    if (!a.fehler.some((e) => ablenker.has(e.feld.id) || ergIds.has(e.feld.id))) {
      const kandidaten = a.fehler.filter((e) => brauchbar(e.feld) && e.feld.id !== id);
      if (!kandidaten.length || ablenker.size >= anzAblenker) continue;
      nimmAblenker(mischen(rnd, kandidaten)[0].feld);
    }
    gewaehlt.push(a); ergIds.add(id); ergAnz.add(anzeige);
  }
  if (gewaehlt.length < form.aufgaben) return null;

  const zwillinge = new Map<AufgabeRoh, BingoFeld>();
  for (const a of mischen(rnd, gewaehlt)) {
    if (zwillinge.size >= zw) break;
    const f = a.zwilling?.(rnd);
    if (f && !anzeigen.has(f.anzeige) && !ergAnz.has(f.anzeige)) { zwillinge.set(a, f); anzeigen.add(f.anzeige); }
  }
  if (zwillinge.size < zw) return null;

  // auffüllen mit weiteren typischen Fehlern
  for (const f of mischen(rnd, gewaehlt.flatMap((a) => a.fehler.map((e) => e.feld)))) {
    if (ablenker.size >= anzAblenker) break;
    if (brauchbar(f)) nimmAblenker(f);
  }
  if (ablenker.size !== anzAblenker) return null;

  const plaetze = waehlePlaetze(n, form.aufgaben, form.reihen, rnd);
  if (!plaetze) return null;
  const felder: BingoFeld[] = new Array(n * n);
  const ziele = mischen(rnd, gewaehlt);
  plaetze.forEach((platz, k) => { felder[platz] = ziele[k].ergebnis; });
  const ab = mischen(rnd, [...ablenker.values(), ...zwillinge.values()]);
  for (let i = 0; i < n * n; i++) if (!felder[i]) felder[i] = ab.pop()!;

  const fertig = (a: AufgabeRoh): BingoAufgabe => {
    const allgemein = a.allgemein ?? "Dieses Feld passt nicht. Rechne noch einmal nach.";
    const hinweise: Record<string, string> = {};
    const typisch: string[] = [];
    const richtig = (f: BingoFeld) => wertVon(f.id) === a.ergebnis.id;
    for (const f of felder) if (!richtig(f) && a.sonst) hinweise[f.id] = a.sonst(f);
    for (const e of a.fehler) {
      if (e.feld.id === a.ergebnis.id) continue;
      for (const f of felder) if (wertVon(f.id) === e.feld.id) { hinweise[f.id] = gleichWert(f.anzeige, e.roh) + e.hinweis; typisch.push(f.id); }
    }
    const auch = felder.filter((f) => f.id !== a.ergebnis.id && richtig(f)).map((f) => f.id);
    return { text: a.text, ziel: a.ergebnis.id, auch, hinweise, typisch, allgemein, lob: a.lob, streifen: a.streifen };
  };
  const feldIds = new Set(felder.map((f) => f.id));
  const feldAnz = new Set(felder.map((f) => f.anzeige));
  const feldWerte = new Set(felder.map((f) => wertVon(f.id)));
  const nieten = gemischt
    .filter((a) => !feldWerte.has(a.ergebnis.id) && !feldAnz.has(a.ergebnis.anzeige) && a.fehler.some((e) => feldIds.has(e.feld.id)))
    .slice(0, form.nieten);
  if (nieten.length < form.nieten) return null;

  const karte: BingoKarte = { groesse: n, felder, aufgaben: gewaehlt.map(fertig), nieten: nieten.map(fertig), reihen: form.reihen };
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
