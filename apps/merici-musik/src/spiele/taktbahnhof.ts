// Taktbahnhof (Rhythmus, Packrätsel) und Taktbahnhof für Profis (Klasse 6): eine Logik für beide Spiele.
// Waggons mit Notenwerten und Pausen sind auf die Gleise zu verteilen, bis jeder Takt genau voll ist und kein Waggon übrig bleibt.
// Reine Regeln ohne React (Oberfläche: ui/Taktbahnhof.tsx), alle Zeiten in Millisekunden, alle Dauern in Sechzehnteln.
//
// Variante "5" (Jg 5, jg5-1): ganze, punktierte halbe (nur Stufe 1), halbe, Viertel, Achtel und Pausen in 2/4, 3/4 und 4/4. Kein Stoff aus Klasse 6.
// Variante "6" (Jg 6, jg6-5): punktierte Viertel, Sechzehnergruppen und 6/8 (Einheit Achtel).
//
// Legeregeln (Funktion `pruefe`; Spielregeln sind in den Meldungen als solche gekennzeichnet):
//   Summenregel: Der Waggon muss noch in den Takt passen.
//   Höchstens eine Pause je Takt (Spielregel).
//   In x/4: Ein Achtel (auch die Achtelpause) beginnt den Schlag oder füllt ihn auf. Auf dem halben Schlag dürfen außerdem ein Viertel
//   oder eine punktierte Viertel beginnen (Synkope ♪ ♩ ♪, ♪ ♩.), in 4/4 aber nicht über die Taktmitte. Alles andere beginnt auf
//   einem ganzen Schlag (Spielregel).
//   Eine Halbepause beginnt in 4/4 nur auf Schlag 1 oder 3 (sie verdeckt sonst die Taktmitte).
//   In 6/8: Nichts liegt über der Taktmitte, es zählen zweimal drei Achtel. Nur Achtel, Viertel, punktierte Viertel, drei Achtel,
//   Achtelpause und Viertelpause dürfen hinein.
// Musterlösungen enthalten nie zwei einzelne Achtel auf einem Schlag (Fähnchen statt Balken, siehe `fahnenPaar`).
// Jede andere regelgerechte Verteilung gilt auch, nicht nur die Musterlösung.
import { dauer as elementDauer, type RhythmusElement, type Taktart, type Wert } from "@schule/noten/src/rhythmus";
import type { SpielAnmeldung } from "@schule/kern/src/spiele";

export type Variante = "5" | "6";
export type Stufe = 1 | 2 | 3;
export type Rnd = () => number;

/** Deterministischer Zufall (mulberry32), damit Tests und Simulationen wiederholbar sind */
export function zufall(seed: number): Rnd {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Waggons
// ---------------------------------------------------------------------------------------------------------------------------------

export type ArtId =
  | "ganze" | "punkthalbe" | "halbe" | "viertel" | "achtelpaar" | "viertelpause" | "halbepause" | "achtel" | "achtelpause"
  | "punktviertel" | "sechzehntel4" | "achtelsech" | "dreiachtel";

export interface Art {
  id: ArtId;
  elemente: RhythmusElement[];
  /** Dauer in Sechzehnteln */
  d: number;
  pause: boolean;
  /** Name ohne Artikel („Halbe“) */
  name: string;
  /** Name mit Artikel am Satzanfang („Eine Halbe“) */
  mit: string;
  /** Mehrzahl („Vier Sechzehntel dauern …“) */
  mehrzahl?: boolean;
}

const el = (wert: Wert, extra: Partial<RhythmusElement> = {}): RhythmusElement => ({ wert, ...extra });

export const ARTEN: Record<ArtId, Art> = {
  ganze: { id: "ganze", elemente: [el(1)], d: 16, pause: false, name: "Ganze", mit: "Eine Ganze" },
  punkthalbe: { id: "punkthalbe", elemente: [el(2, { punkt: true })], d: 12, pause: false, name: "punktierte Halbe", mit: "Eine punktierte Halbe" },
  halbe: { id: "halbe", elemente: [el(2)], d: 8, pause: false, name: "Halbe", mit: "Eine Halbe" },
  viertel: { id: "viertel", elemente: [el(4)], d: 4, pause: false, name: "Viertel", mit: "Ein Viertel" },
  achtelpaar: { id: "achtelpaar", elemente: [el(8), el(8)], d: 4, pause: false, name: "Achtelpaar", mit: "Ein Achtelpaar" },
  viertelpause: { id: "viertelpause", elemente: [el(4, { pause: true })], d: 4, pause: true, name: "Viertelpause", mit: "Eine Viertelpause" },
  halbepause: { id: "halbepause", elemente: [el(2, { pause: true })], d: 8, pause: true, name: "Halbepause", mit: "Eine Halbepause" },
  achtel: { id: "achtel", elemente: [el(8)], d: 2, pause: false, name: "Achtel", mit: "Ein Achtel" },
  achtelpause: { id: "achtelpause", elemente: [el(8, { pause: true })], d: 2, pause: true, name: "Achtelpause", mit: "Eine Achtelpause" },
  punktviertel: { id: "punktviertel", elemente: [el(4, { punkt: true })], d: 6, pause: false, name: "punktierte Viertel", mit: "Eine punktierte Viertel" },
  sechzehntel4: { id: "sechzehntel4", elemente: [el(16), el(16), el(16), el(16)], d: 4, pause: false, name: "vier Sechzehntel", mit: "Vier Sechzehntel", mehrzahl: true },
  achtelsech: { id: "achtelsech", elemente: [el(8), el(16), el(16)], d: 4, pause: false, name: "Achtel und zwei Sechzehntel", mit: "Ein Achtel und zwei Sechzehntel", mehrzahl: true },
  dreiachtel: { id: "dreiachtel", elemente: [el(8), el(8), el(8)], d: 6, pause: false, name: "drei Achtel", mit: "Drei Achtel", mehrzahl: true },
};

/** Waggons, die in einen 6/8-Takt dürfen (das Achtelpaar und die Sechzehnergruppen nicht) */
const ERLAUBT_68: ReadonlySet<ArtId> = new Set<ArtId>(["dreiachtel", "viertel", "punktviertel", "achtel", "achtelpause", "viertelpause"]);

// ---------------------------------------------------------------------------------------------------------------------------------
// Taktarten
// ---------------------------------------------------------------------------------------------------------------------------------

export interface Takt extends Taktart {
  /** „4/4“ */
  text: string;
  /** Dauer des Takts in Sechzehnteln */
  d: number;
  /** Dauer einer Zähleinheit in Sechzehnteln (Viertel: 4, im 6/8 das Achtel: 2) */
  einheit: number;
  sechsAcht: boolean;
}

const takt = (z: number, n: 4 | 8): Takt => ({ z, n, text: `${z}/${n}`, d: (z * 16) / n, einheit: 16 / n, sechsAcht: z === 6 && n === 8 });
export const T24 = takt(2, 4);
export const T34 = takt(3, 4);
export const T44 = takt(4, 4);
export const T68 = takt(6, 8);

// ---------------------------------------------------------------------------------------------------------------------------------
// Legeregeln
// ---------------------------------------------------------------------------------------------------------------------------------

export type Grund = "voll" | "platz" | "pause" | "halbschlag" | "taktmitte" | "mitte" | "nicht68" | "nur68" | "halbepause";

/** Darf der Waggon bei Belegung `p` (Sechzehntel) mit `pausen` Pausen im Takt als Nächster liegen? null = ja, sonst der Grund. */
export function pruefe(t: Takt, p: number, pausen: number, art: Art): Grund | null {
  if (p >= t.d) return "voll";
  // Achtelpaar im 6/8 nur als zweites und drittes Achtel einer Dreiergruppe (nach einem Achtel oder einer Achtelpause)
  if (t.sechsAcht && !ERLAUBT_68.has(art.id) && art.id !== "achtelpaar") return "nicht68";
  // Der Dreier-Balken gehört zum 6/8: In x/4 ginge er über die Schlaggrenze
  if (!t.sechsAcht && art.id === "dreiachtel") return "nur68";
  if (p + art.d > t.d) return "platz";
  if (art.pause && pausen >= 1) return "pause";
  if (t.sechsAcht) {
    if (Math.floor(p / 6) !== Math.floor((p + art.d - 1) / 6)) return "mitte";
    if (art.id === "achtelpaar" && p % 6 !== 2) return "nicht68";
    return null;
  }
  if (art.d !== 2 && p % 4 !== 0) {
    // Synkope: Viertel oder punktierte Viertel auf dem halben Schlag ist übliche Notation, nur in 4/4 nicht über die Taktmitte
    if (art.id !== "viertel" && art.id !== "punktviertel") return "halbschlag";
    if (t.z === 4 && p < 8 && p + art.d > 8) return "taktmitte";
  }
  if (art.id === "halbepause" && t.z === 4 && p % 8 !== 0) return "halbepause";
  return null;
}

/** Ist die Reihenfolge der Waggons auf dem Gleis regelgerecht (jeder an seiner Stelle erlaubt)? Liefert die Länge des gültigen Anfangs. */
export function gueltigerAnfang(t: Takt, arten: readonly ArtId[]): number {
  let p = 0;
  let pausen = 0;
  for (let i = 0; i < arten.length; i++) {
    const a = ARTEN[arten[i]];
    if (pruefe(t, p, pausen, a) !== null) return i;
    p += a.d;
    if (a.pause) pausen++;
  }
  return arten.length;
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Einstellungen je Spiel und Stufe
// ---------------------------------------------------------------------------------------------------------------------------------

export interface Konfig {
  variante: Variante;
  stufe: Stufe;
  zuege: number;
  /** Waggons je Zug (von, bis) */
  wagenVon: number;
  wagenBis: number;
  gleise: (zug: number, zuege: number) => number;
  takte: Takt[];
  /** Bedingung an die Taktarten der Gleise eines Zugs (z. B. gemischt) */
  bedingung?: (takte: Takt[]) => boolean;
  arten4: ArtId[];
  arten68: ArtId[];
  /** Jeder Zug enthält mindestens einen davon (der Stoff der Stufe) */
  schwer: ArtId[];
  /** Gewicht einer Aufteilung, in der ein Gleis nur einen Waggon trägt (Standard 0,45) */
  einzelGewicht?: number;
  gewicht?: Partial<Record<ArtId, number>>;
  /** Pausen je Zug deckeln (Hälfte der Gleise, höchstens ein stummer Taktanfang); aus nur in Stufe 1 (Viertelpausen, zwei Gleise) */
  ohnePausenDeckel?: boolean;
  /** Zahlen an den Waggons */
  zahlen: boolean;
  /** maßstäbliches Raster mit Füllstand am Gleis */
  fuellstand: boolean;
  fahrplan: boolean;
  orakel: boolean;
  /** freie Rücknahmen je Zug (unendlich: alle) */
  freiRuecknahmen: number;
  /** Notenwerte-Tafel immer frei */
  tafelFrei: boolean;
  /** Fehlerpunkte, bis zu denen die Runde als geschafft gilt */
  grenze: number;
}

/** Sekunden je Waggon im Fahrplan (nur Bonus) */
export const FAHRPLAN_SEKUNDEN = 10;
/** Millisekunden ohne gelegten oder zurückgenommenen Waggon, bis „Lösung zeigen“ erscheint */
export const LOESUNG_NACH = 45000;
/** Mindestzeit, in der eine Rückmeldung gelesen werden kann (die Uhren stehen so lange) */
export const MELDUNG_MS: Record<Stufe, number> = { 1: 4000, 2: 4000, 3: 2500 };
/** So lange nach einem Fehlgriff zählt derselbe Griff nicht noch einmal (Doppeltippen auf dem Tablet) */
export const DOPPELT_MS = 1500;
/** Höchstens so viele Punkte kosten die Rücknahmen je Zug */
const RUECKNAHME_DECKEL = 3;

const verschieden = (takte: Takt[]) => new Set(takte.map((t) => t.text)).size >= 2;

const ARTEN5_1: ArtId[] = ["ganze", "punkthalbe", "halbe", "viertel", "achtelpaar", "viertelpause"];
const ARTEN5_2: ArtId[] = ["ganze", "halbe", "viertel", "achtelpaar", "viertelpause", "achtel", "achtelpause", "halbepause"];
const ARTEN6_44: ArtId[] = ["halbe", "viertel", "viertelpause", "punktviertel", "achtel", "achtelpause", "achtelpaar", "sechzehntel4", "achtelsech"];
const ARTEN6_68: ArtId[] = ["dreiachtel", "viertel", "punktviertel", "achtel", "achtelpause"];

export function konfig(variante: Variante, stufe: Stufe): Konfig {
  const frei = stufe === 1 ? Infinity : 3;
  if (variante === "5") {
    const basis = { variante, stufe, arten68: [] as ArtId[], gewicht: undefined, orakel: stufe < 3, freiRuecknahmen: frei, fahrplan: stufe > 1, zahlen: stufe === 1, fuellstand: stufe === 1, tafelFrei: stufe === 1 } as const;
    if (stufe === 1) {
      return {
        ...basis, zuege: 6, wagenVon: 4, wagenBis: 6, gleise: () => 2, takte: [T44, T34], arten4: ARTEN5_1, schwer: ["halbe", "punkthalbe", "ganze"],
        gewicht: { viertel: 0.2, achtelpaar: 0.2, viertelpause: 0.6, halbe: 1.5, punkthalbe: 3, ganze: 2.1 }, einzelGewicht: 1, grenze: 3, ohnePausenDeckel: true,
      };
    }
    if (stufe === 2) {
      return { ...basis, zuege: 4, wagenVon: 7, wagenBis: 8, gleise: (z, n) => (z === n - 1 ? 3 : 2), takte: [T24, T34, T44], arten4: ARTEN5_2, schwer: ["achtel", "achtelpause", "halbepause"], grenze: 5, gewicht: { achtel: 0.35, achtelpause: 0.35, halbepause: 0.4, viertel: 0.6 } };
    }
    return {
      ...basis, zuege: 4, wagenVon: 8, wagenBis: 8, gleise: () => 3, takte: [T24, T34, T44], bedingung: verschieden, arten4: ARTEN5_2,
      schwer: ["achtel", "achtelpause", "halbepause"], gewicht: { achtel: 1.7, achtelpause: 0.5, halbepause: 0.5, viertelpause: 0.6 }, grenze: 8,
    };
  }
  const basis = { variante, stufe, orakel: stufe < 3, freiRuecknahmen: frei, fahrplan: stufe === 3, zahlen: stufe < 3, fuellstand: stufe < 3, tafelFrei: stufe < 3 } as const;
  if (stufe === 1) {
    return { ...basis, zuege: 4, wagenVon: 6, wagenBis: 7, gleise: () => 2, takte: [T44, T34, T24], arten4: ARTEN6_44, arten68: [], schwer: ["punktviertel", "sechzehntel4", "achtelsech"], gewicht: { viertel: 0.6, achtel: 0.7, achtelpause: 0.5 }, grenze: 4 };
  }
  if (stufe === 2) {
    return { ...basis, zuege: 4, wagenVon: 8, wagenBis: 8, gleise: (z, n) => (z >= n - 2 ? 3 : 2), takte: [T68], arten4: [], arten68: ARTEN6_68, schwer: ["punktviertel", "viertel", "achtelpause"], gewicht: { viertel: 0.5 }, grenze: 5 };
  }
  return {
    ...basis, zuege: 4, wagenVon: 8, wagenBis: 8, gleise: () => 3, takte: [T44, T34, T24, T68, T68],
    bedingung: (ts) => ts.some((t) => t.sechsAcht) && ts.some((t) => !t.sechsAcht), arten4: ARTEN6_44, arten68: ARTEN6_68,
    schwer: ["punktviertel", "sechzehntel4", "achtelsech", "dreiachtel"], grenze: 8,
  };
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Aufgaben erzeugen (rückwärts aus regelgerechten Folgen)
// ---------------------------------------------------------------------------------------------------------------------------------

export interface Waggon {
  id: number;
  art: ArtId;
}

export interface Zug {
  takte: Takt[];
  /** alle Waggons des Zugs in der Reihenfolge des Lagers */
  waggons: Waggon[];
  /** Musterlösung: Waggon-Ids je Gleis in Legereihenfolge */
  muster: number[][];
}

const waehle = <T,>(rnd: Rnd, liste: readonly T[], gewicht: (x: T) => number = () => 1): T => {
  const summe = liste.reduce((s, x) => s + gewicht(x), 0);
  let r = rnd() * summe;
  for (const x of liste) {
    r -= gewicht(x);
    if (r <= 0) return x;
  }
  return liste[liste.length - 1];
};

const mische = <T,>(rnd: Rnd, liste: readonly T[]): T[] => {
  const a = [...liste];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/**
 * Notenbild der Musterlösung: Jeder Waggon wird für sich gezeichnet. Zwei einzelne Achtel auf einem Schlag (in 6/8 in einer
 * Dreiergruppe) stünden mit Fähnchen statt mit Balken auf dem Gleis, das wäre falsches Notenbild. Der Generator legt nach einem
 * Achtel auf dem Schlaganfang daher nur Achtelpause, Viertel oder punktierte Viertel (Synkope). Für das Kind bleibt es erlaubt.
 */
function fahnenPaar(t: Takt, p: number, vorher: ArtId | null, id: ArtId): boolean {
  if (vorher !== "achtel" || id !== "achtel") return false;
  return t.sechsAcht ? p % 6 !== 0 : p % 4 === 2;
}

/** Gibt es eine regelgerechte Folge mit genau `anzahl` Waggons aus `arten`, die den Takt füllt (ab Belegung p)? */
function folgeMoeglich(t: Takt, arten: readonly ArtId[], p: number, pausen: number, rest: number, memo: Map<string, boolean>, vorher: ArtId | null = null): boolean {
  if (rest === 0) return p === t.d;
  const key = `${p}|${pausen}|${rest}|${vorher === "achtel" ? 1 : 0}`;
  const alt = memo.get(key);
  if (alt !== undefined) return alt;
  let ok = false;
  for (const id of arten) {
    const a = ARTEN[id];
    if (fahnenPaar(t, p, vorher, id)) continue;
    if (pruefe(t, p, pausen, a) === null && folgeMoeglich(t, arten, p + a.d, pausen + (a.pause ? 1 : 0), rest - 1, memo, id)) { ok = true; break; }
  }
  memo.set(key, ok);
  return ok;
}

function zieheFolge(rnd: Rnd, t: Takt, arten: readonly ArtId[], anzahl: number, gewicht: (id: ArtId) => number): ArtId[] | null {
  const memo = new Map<string, boolean>();
  if (!folgeMoeglich(t, arten, 0, 0, anzahl, memo)) return null;
  const aus: ArtId[] = [];
  let p = 0;
  let pausen = 0;
  let vorher: ArtId | null = null;
  for (let rest = anzahl; rest > 0; rest--) {
    const moeglich = arten.filter((id) => {
      const a = ARTEN[id];
      if (anzahl === 1 && a.pause) return false;
      if (fahnenPaar(t, p, vorher, id)) return false;
      return pruefe(t, p, pausen, a) === null && folgeMoeglich(t, arten, p + a.d, pausen + (a.pause ? 1 : 0), rest - 1, memo, id);
    });
    const id = waehle(rnd, moeglich, gewicht);
    aus.push(id);
    p += ARTEN[id].d;
    if (ARTEN[id].pause) pausen++;
    vorher = id;
  }
  return aus;
}

/** Welche Waggonzahlen sind für diesen Takt möglich (ein Waggon nur als Ganze in 4/4)? */
function moeglicheAnzahlen(t: Takt, arten: readonly ArtId[]): number[] {
  const memo = new Map<string, boolean>();
  const aus: number[] = [];
  for (let k = 1; k <= 8; k++) {
    if (!folgeMoeglich(t, arten, 0, 0, k, memo)) continue;
    if (k === 1 && !arten.includes("ganze")) continue;
    aus.push(k);
  }
  return aus;
}

function artenFuer(k: Konfig, t: Takt): ArtId[] {
  return t.sechsAcht ? k.arten68 : k.arten4;
}

/** Ein Zug: Taktarten, Folgen je Gleis, gemischtes Lager. Gibt null zurück, wenn die Bedingungen nicht erfüllbar waren. */
function versucheZug(rnd: Rnd, k: Konfig, nr: number): Zug | null {
  const n = k.gleise(nr, k.zuege);
  const takte = Array.from({ length: n }, () => waehle(rnd, k.takte));
  if (k.bedingung && !k.bedingung(takte)) return null;
  const optionen = takte.map((t) => moeglicheAnzahlen(t, artenFuer(k, t)));
  // alle Kombinationen der Anzahlen mit passender Summe, höchstens ein Gleis mit nur einem Waggon (Ganze)
  let kombis: number[][] = [[]];
  for (const o of optionen) kombis = kombis.flatMap((c) => o.map((x) => [...c, x]));
  kombis = kombis.filter((c) => {
    const summe = c.reduce((s, x) => s + x, 0);
    return summe >= k.wagenVon && summe <= k.wagenBis && c.filter((x) => x === 1).length <= 1;
  });
  if (kombis.length === 0) return null;
  const anzahlen = waehle(rnd, kombis, (c) => (c.includes(1) ? (k.einzelGewicht ?? 0.45) : 1));
  const gewicht = (id: ArtId) => (k.schwer.includes(id) ? 2.2 : 1) * (k.gewicht?.[id] ?? 1) * (id === "ganze" ? 0.7 : 1);
  const folgen: ArtId[][] = [];
  for (let g = 0; g < n; g++) {
    const f = zieheFolge(rnd, takte[g], artenFuer(k, takte[g]), anzahlen[g], gewicht);
    if (!f) return null;
    folgen.push(f);
  }
  if (!folgen.some((f) => f.some((id) => k.schwer.includes(id)))) return null;
  // realistische Rhythmen: höchstens die Hälfte der Gleise mit Pause, höchstens ein Gleis beginnt stumm
  if (!k.ohnePausenDeckel) {
    if (folgen.filter((f) => f.some((id) => ARTEN[id].pause)).length > Math.max(1, Math.floor(n / 2))) return null;
    if (folgen.filter((f) => ARTEN[f[0]].pause).length > 1) return null;
  }
  // höchstens vier gleiche Waggons im Lager
  const zaehl: Partial<Record<ArtId, number>> = {};
  for (const f of folgen) for (const id of f) zaehl[id] = (zaehl[id] ?? 0) + 1;
  if (Object.values(zaehl).some((n) => (n ?? 0) > 4)) return null;
  // zwei gleiche Gleise im Zug wären langweilig
  const schluessel = folgen.map((f, g) => `${takte[g].text}:${f.join(",")}`);
  if (new Set(schluessel).size !== schluessel.length) return null;
  const waggons: Waggon[] = [];
  const muster: number[][] = folgen.map((f) => f.map((art) => {
    const w = { id: waggons.length, art };
    waggons.push(w);
    return w.id;
  }));
  let lager = mische(rnd, waggons);
  for (let i = 0; i < 6 && lager.every((w, j) => j === 0 || w.id === lager[j - 1].id + 1); i++) lager = mische(rnd, waggons);
  return { takte, waggons: lager, muster };
}

export function baueZug(rnd: Rnd, k: Konfig, nr: number): Zug {
  for (let versuch = 0; versuch < 400; versuch++) {
    const z = versucheZug(rnd, k, nr);
    if (z) return z;
  }
  throw new Error(`Taktbahnhof ${k.variante}/${k.stufe}: kein Zug erzeugt`);
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Spielstand
// ---------------------------------------------------------------------------------------------------------------------------------

/** legen: Zug wird gepackt; fahrt: Zug ist abgefahren (wartet auf „Weiter“); loesung: Musterlösung wird gezeigt (wartet auf „Weiter“) */
export type Phase = "legen" | "fahrt" | "loesung" | "ende";
export type KartenId = "partner" | "sechsachtel";

export interface Meldung {
  art: "gut" | "fehler" | "info";
  text: string;
  karte?: KartenId;
  /** Fehlerpunkte, die diese Meldung gekostet hat */
  punkte?: number;
}

export interface Stand {
  konfig: Konfig;
  zuege: Zug[];
  /** Nummer des aktuellen Zugs (ab 0) */
  nr: number;
  /** Waggon-Ids je Gleis des aktuellen Zugs, in Legereihenfolge */
  gleise: number[][];
  /** Reihenfolge, in der Waggons gelegt wurden (für „Letzten zurück“) */
  verlauf: number[];
  punkte: number;
  fehlgriffe: number;
  leerfahrten: number;
  /** Rücknahmen und Tafel-Öffnungen im aktuellen Zug */
  ruecknahmen: number;
  ruecknahmeKosten: number;
  tafelAuf: number;
  /** Fehlgriffe „zu lang“ im aktuellen Zug */
  platzFehler: number;
  /** Der letzte Fehlgriff (Zug, Waggon, Gleis, Gleislänge): derselbe Griff gleich danach kostet nichts */
  letzterFehler: string | null;
  /** Millisekunden, die der letzte Fehlgriff noch „frisch“ ist (Doppeltippen) */
  frisch: number;
  /** Stufe 1: Die erste zweite Pause in einem Takt war frei (eine Info ohne Fehlerpunkt) */
  pauseFrei: boolean;
  orakel: boolean;
  /** schon gezeigte Bildkarten in dieser Runde */
  karten: KartenId[];
  /** Millisekunden seit dem letzten gelegten oder zurückgenommenen Waggon */
  ruhe: number;
  /** Fahrplanuhr des aktuellen Zugs */
  zugZeit: number;
  /** Die Uhren stehen noch so lange (eine Rückmeldung wird gelesen) */
  bremse: number;
  /** Ein Zug war nach dem Fahrplan verspätet */
  spaet: boolean;
  /** Zahl der Züge, die nach Fahrplan pünktlich ankamen (nur mit Fahrplan) */
  puenktlich: number;
  /** Zug-Nummern, die abgefahren sind */
  abgefahren: number;
  phase: Phase;
  ergebnis: null | "geschafft" | "verloren";
}

export interface Ergebnis {
  stand: Stand;
  meldung?: Meldung;
}

export function neuesSpiel(variante: Variante, stufe: Stufe, rnd: Rnd): Stand {
  const k = konfig(variante, stufe);
  const zuege = Array.from({ length: k.zuege }, (_, i) => baueZug(rnd, k, i));
  const s: Stand = {
    konfig: k, zuege, nr: 0, gleise: [], verlauf: [], punkte: 0, fehlgriffe: 0, leerfahrten: 0, ruecknahmen: 0, ruecknahmeKosten: 0, tafelAuf: 0, platzFehler: 0, letzterFehler: null, frisch: 0, pauseFrei: false,
    orakel: false, karten: [], ruhe: 0, zugZeit: 0, bremse: 0, spaet: false, puenktlich: 0, abgefahren: 0, phase: "legen", ergebnis: null,
  };
  return beginneZug(s, 0);
}

function beginneZug(s: Stand, nr: number): Stand {
  return {
    ...s, nr, gleise: s.zuege[nr].takte.map(() => []), verlauf: [], ruecknahmen: 0, ruecknahmeKosten: 0, tafelAuf: 0, platzFehler: 0, letzterFehler: null, frisch: 0, orakel: false,
    ruhe: 0, zugZeit: 0, bremse: 0, phase: "legen",
  };
}

export const aktuellerZug = (s: Stand): Zug => s.zuege[s.nr];
export const waggon = (s: Stand, id: number): Waggon => aktuellerZug(s).waggons[aktuellerZug(s).waggons.findIndex((w) => w.id === id)];
export const gleisAnzahl = (s: Stand) => s.gleise.length;

export interface GleisInfo {
  takt: Takt;
  /** Belegung in Sechzehnteln */
  p: number;
  pausen: number;
  arten: ArtId[];
  voll: boolean;
  /** frei in Sechzehnteln */
  frei: number;
}

export function gleisInfo(s: Stand, g: number): GleisInfo {
  const t = aktuellerZug(s).takte[g];
  const arten = s.gleise[g].map((id) => waggon(s, id).art);
  const p = arten.reduce((x, id) => x + ARTEN[id].d, 0);
  return { takt: t, p, pausen: arten.filter((id) => ARTEN[id].pause).length, arten, voll: p === t.d, frei: t.d - p };
}

/** Waggon-Ids im Lager (nicht auf einem Gleis), in der Reihenfolge des Lagers */
export function lagerIds(s: Stand): number[] {
  const belegt = new Set(s.gleise.flat());
  return aktuellerZug(s).waggons.filter((w) => !belegt.has(w.id)).map((w) => w.id);
}

export const alleVoll = (s: Stand) => s.gleise.every((_, g) => gleisInfo(s, g).voll);
export const grenze = (s: Stand) => s.konfig.grenze;
export const fahrplanMs = (s: Stand) => aktuellerZug(s).waggons.length * FAHRPLAN_SEKUNDEN * 1000;
export const loesungMoeglich = (s: Stand) => s.phase === "legen" && s.ruhe >= LOESUNG_NACH;

// ---------------------------------------------------------------------------------------------------------------------------------
// Texte
// ---------------------------------------------------------------------------------------------------------------------------------

const ZAHLWORT: Record<number, string> = { 0.5: "½", 1: "1", 1.5: "1½", 2: "2", 2.5: "2½", 3: "3", 3.5: "3½", 4: "4", 5: "5", 6: "6" };

/** Dauer in Zähleinheiten des Takts: „2 Schläge“, „½ Schlag“, im 6/8 „3 Achtel“ */
export function dauerText(d: number, t: Takt): string {
  const n = d / t.einheit;
  const zahl = ZAHLWORT[n] ?? String(n);
  if (t.sechsAcht) return `${zahl} Achtel`;
  return `${zahl} ${n <= 1 ? "Schlag" : "Schläge"}`;
}

/** „ist nur noch 1 Schlag frei“ / „sind nur noch 2 Schläge frei“ */
const freiText = (frei: number, t: Takt) => `${frei / t.einheit <= 1 ? "ist" : "sind"} nur noch ${dauerText(frei, t)} frei`;

const WORTE: [number, string][] = [[16, "eine Ganze"], [12, "eine punktierte Halbe"], [8, "eine Halbe"], [6, "eine punktierte Viertel"], [4, "ein Viertel"], [2, "ein Achtel"]];
/** Fehlende Länge in Notenwerten: „ein Viertel“, „eine Halbe und ein Achtel“ */
export function fehltText(frei: number): string {
  const teile: string[] = [];
  let rest = frei;
  for (const [d, wort] of WORTE) {
    while (rest >= d) { teile.push(wort); rest -= d; }
  }
  return teile.length ? teile.join(" und ") : "nichts";
}

function fehlgriffText(s: Stand, grund: Grund, a: Art, gi: GleisInfo): string {
  const k = s.konfig;
  switch (grund) {
    case "platz": {
      if (!k.zahlen && s.platzFehler < 2) return "Der Waggon ist zu lang für den Rest dieses Taktes. Rechne nach, oder öffne die Notenwerte.";
      if (a.id === "dreiachtel" && gi.takt.sechsAcht) return `Drei Achtel brauchen den halben Takt, hier ${freiText(gi.frei, gi.takt)}.`;
      const punkt = a.id === "punktviertel" ? " Der Punkt macht die Viertel um die Hälfte länger." : "";
      return `${a.mit} ${a.mehrzahl ? "dauern" : "dauert"} ${dauerText(a.d, gi.takt)}, aber hier ${freiText(gi.frei, gi.takt)}.${punkt}`;
    }
    case "halbepause": return "In 4/4 beginnt eine Halbepause auf Schlag 1 oder 3, sonst verdeckt sie die Taktmitte.";
    case "pause": return "In diesem Spiel liegt höchstens eine Pause in einem Takt. Lege die zweite auf ein anderes Gleis.";
    case "halbschlag":
      if (k.stufe === 3) return "Der Schlag ist noch nicht voll.";
      // Spielregel, keine falsche Notation behaupten; Denkfehler und nächster Schritt, nie der passende Waggon
      if (gi.arten[gi.arten.length - 1] === "punktviertel") return "Der Punkt hat einen halben Schlag dazugegeben, der Schlag ist erst halb voll. In diesem Spiel beginnt dieser Waggon nicht mitten im Schlag.";
      return k.zahlen
        ? "In diesem Spiel beginnt dieser Waggon nicht mitten im Schlag. Wie viel fehlt diesem Schlag noch?"
        : "In diesem Spiel beginnt dieser Waggon nicht mitten im Schlag. Schau, was in die freie Hälfte passt.";
    case "taktmitte": return "Dieser Waggon würde mitten im Schlag beginnen und über die Taktmitte reichen. Zähle, wo im 4/4 der dritte Schlag beginnt.";
    case "mitte": return `In 6/8 zählst du zweimal drei Achtel: ${a.id === "viertel" ? "Das Viertel" : "Dieser Waggon"} passt nicht über die Mitte.`;
    case "nicht68":
      // Grund nennen (Balken für Viertelschläge, Halbe zu lang), ohne einen erlaubten Waggon vorzuschlagen
      if (a.id === "halbe") return "Eine Halbe dauert vier Achtel und passt in keine Dreiergruppe. Im 6/8 zählst du zweimal drei Achtel.";
      if (a.id === "achtelpaar") return "Im 6/8 hält ein Balken die Achtel einer Dreiergruppe zusammen. Zähle, wie viele Achtel dieser Dreiergruppe noch frei sind.";
      if (a.elemente.length > 1) return "Im 6/8 hält ein Balken die Achtel einer Dreiergruppe zusammen. Dieser Waggon ist für Viertelschläge gebaut.";
      return "Dieser Waggon passt in keine Dreiergruppe. Im 6/8 zählst du zweimal drei Achtel.";
    case "nur68": return "In 4/4, 3/4 und 2/4 bündelt ein Balken einen Schlag. Dieser Balken bündelt drei Achtel und gehört in den 6/8.";
    case "voll": return "Dieses Gleis ist schon voll.";
  }
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Aktionen (reine Funktionen: neuer Stand plus Meldung)
// ---------------------------------------------------------------------------------------------------------------------------------

/** Fehlerpunkte aufschlagen; ist die Grenze überschritten, endet die Runde als verloren */
function belaste(s: Stand, punkte: number, meldung: Meldung): Ergebnis {
  if (punkte <= 0) return { stand: s, meldung };
  const neu = { ...s, punkte: s.punkte + punkte };
  const ziel = { ...meldung, punkte };
  if (neu.punkte > s.konfig.grenze) {
    return {
      stand: { ...neu, phase: "ende", ergebnis: "verloren" },
      meldung: { art: "fehler", text: `${meldung.text} Das waren zu viele Fehlerpunkte. Schau dir die Notenwerte in Ruhe an und versuche es noch einmal.`, karte: meldung.karte, punkte },
    };
  }
  return { stand: neu, meldung: ziel };
}

const mitBremse = (s: Stand): Stand => ({ ...s, bremse: MELDUNG_MS[s.konfig.stufe] });

export function lege(s: Stand, waggonId: number, g: number): Ergebnis {
  if (s.phase !== "legen" || g < 0 || g >= s.gleise.length) return { stand: s };
  if (!lagerIds(s).includes(waggonId)) return { stand: s };
  const a = ARTEN[waggon(s, waggonId).art];
  const gi = gleisInfo(s, g);
  const grund = pruefe(gi.takt, gi.p, gi.pausen, a);
  if (grund === "voll") return { stand: s, meldung: { art: "info", text: fehlgriffText(s, grund, a, gi) } };
  if (grund) {
    const schluessel = `${s.nr}|${waggonId}|${g}|${s.gleise[g].length}`;
    const text = fehlgriffText(s, grund, a, gi);
    // Derselbe Griff gleich noch einmal (Doppeltippen): die Meldung kommt wieder, aber ohne weiteren Fehlerpunkt
    if (s.letzterFehler === schluessel && s.frisch > 0) return { stand: mitBremse({ ...s, frisch: DOPPELT_MS }), meldung: { art: "fehler", text } };
    // Stufe 1: Die erste zweite Pause ist nur eine Spielregel, die das Kind noch nicht kennen kann: frei
    if (grund === "pause" && s.konfig.stufe === 1 && !s.pauseFrei) {
      return { stand: mitBremse({ ...s, pauseFrei: true, letzterFehler: schluessel, frisch: DOPPELT_MS }), meldung: { art: "info", text: `${text} Das kostet diesmal keinen Fehlerpunkt.` } };
    }
    const karte: KartenId | undefined = grund === "halbschlag" ? "partner" : grund === "mitte" || grund === "nicht68" ? "sechsachtel" : undefined;
    const neueKarte = karte && !s.karten.includes(karte) ? karte : undefined;
    const basis: Stand = mitBremse({ ...s, fehlgriffe: s.fehlgriffe + 1, platzFehler: s.platzFehler + (grund === "platz" ? 1 : 0), letzterFehler: schluessel, frisch: DOPPELT_MS, karten: neueKarte ? [...s.karten, neueKarte] : s.karten });
    return belaste(basis, 1, { art: "fehler", text, karte: neueKarte });
  }
  let neu: Stand = { ...s, gleise: s.gleise.map((x, i) => (i === g ? [...x, waggonId] : x)), verlauf: [...s.verlauf, waggonId], ruhe: 0, letzterFehler: null };
  if (alleVoll(neu)) return abfahrt(neu);
  if (neu.konfig.orakel && !neu.orakel && !loesbar(neu)) {
    neu = mitBremse({ ...neu, orakel: true });
    return { stand: neu, meldung: { art: "info", text: "Mit dem Rest im Lager geht es nicht mehr auf. Nimm einen Waggon zurück." } };
  }
  if (gleisInfo(neu, g).voll) return { stand: neu, meldung: { art: "gut", text: `Gleis ${g + 1} ist voll.` } };
  return { stand: neu };
}

function abfahrt(s: Stand): Ergebnis {
  const spaet = s.konfig.fahrplan && s.zugZeit > fahrplanMs(s);
  const puenktlich = s.puenktlich + (s.konfig.fahrplan && !spaet ? 1 : 0);
  const letzter = s.nr === s.zuege.length - 1;
  const neu: Stand = {
    ...s, abgefahren: s.abgefahren + 1, puenktlich, spaet: s.spaet || spaet,
    phase: letzter ? "ende" : "fahrt", ergebnis: letzter ? (s.punkte <= s.konfig.grenze ? "geschafft" : "verloren") : null,
  };
  return { stand: neu, meldung: { art: "gut", text: letzter ? "Alle Züge sind abgefahren." : `Zug ${s.nr + 1} fährt ab.` } };
}

/** Was steht auf dem Gleis nach dem Entfernen von `ids`? Waggons dahinter, die nicht mehr passen, gehen mit zurück. */
function bereinige(s: Stand, g: number, entfernt: readonly number[]): { bleibt: number[]; zusaetzlich: number } {
  const t = aktuellerZug(s).takte[g];
  const rest = s.gleise[g].filter((id) => !entfernt.includes(id));
  const gut = gueltigerAnfang(t, rest.map((id) => waggon(s, id).art));
  return { bleibt: rest.slice(0, gut), zusaetzlich: rest.length - gut };
}

function ruecknahme(s: Stand): { stand: Stand; meldung?: Meldung; punkte: number } {
  const nr = s.ruecknahmen + 1;
  let punkte = 0;
  let meldung: Meldung | undefined;
  if (nr > s.konfig.freiRuecknahmen && s.ruecknahmeKosten < RUECKNAHME_DECKEL) {
    punkte = 1;
    if (nr === s.konfig.freiRuecknahmen + 1) meldung = { art: "info", text: `Die ersten ${s.konfig.freiRuecknahmen} Rücknahmen je Zug sind frei. Jede weitere kostet einen Fehlerpunkt.` };
  }
  return { stand: { ...s, ruecknahmen: nr, ruecknahmeKosten: s.ruecknahmeKosten + punkte, ruhe: 0, letzterFehler: null }, meldung, punkte };
}

function nimmZurueck(s: Stand, g: number, ids: readonly number[]): Ergebnis {
  if (s.phase !== "legen" || ids.length === 0) return { stand: s };
  const { bleibt, zusaetzlich } = bereinige(s, g, ids);
  const entfernt = s.gleise[g].filter((id) => !bleibt.includes(id));
  const r = ruecknahme(s);
  const neu: Stand = {
    ...r.stand, gleise: s.gleise.map((x, i) => (i === g ? bleibt : x)), verlauf: s.verlauf.filter((id) => !entfernt.includes(id)),
  };
  const hinweis = zusaetzlich > 0 ? "Ein Waggon dahinter passte nicht mehr und ist auch zurück." : undefined;
  const text = [r.meldung?.text, hinweis].filter(Boolean).join(" ");
  const meldung: Meldung | undefined = text ? { art: "info", text, punkte: r.punkte || undefined } : undefined;
  if (r.punkte > 0) {
    const b = belaste(mitBremse(neu), r.punkte, meldung ?? { art: "info", text: "Diese Rücknahme kostet einen Fehlerpunkt." });
    return b;
  }
  return { stand: meldung ? mitBremse(neu) : neu, meldung };
}

/** Einen Waggon vom Gleis zurücknehmen (Antippen auf dem Gleis) */
export function nimmWaggon(s: Stand, waggonId: number): Ergebnis {
  const g = s.gleise.findIndex((x) => x.includes(waggonId));
  return g < 0 ? { stand: s } : nimmZurueck(s, g, [waggonId]);
}

/** Den zuletzt gelegten Waggon zurücknehmen („Letzten zurück“) */
export function letzterZurueck(s: Stand): Ergebnis {
  const id = [...s.verlauf].reverse().find((w) => s.gleise.some((x) => x.includes(w)));
  return id === undefined ? { stand: s } : nimmWaggon(s, id);
}

/** Ein Gleis leeren (zählt als eine Rücknahme) */
export function leereGleis(s: Stand, g: number): Ergebnis {
  return s.gleise[g]?.length ? nimmZurueck(s, g, s.gleise[g]) : { stand: s };
}

/** Notenwerte-Tafel öffnen: Stufe 1 frei, sonst einmal je Zug frei, danach ein Fehlerpunkt */
export function tafelOeffnen(s: Stand): Ergebnis {
  if (s.phase !== "legen") return { stand: s };
  const neu: Stand = { ...s, tafelAuf: s.tafelAuf + 1 };
  if (s.konfig.tafelFrei || neu.tafelAuf <= 1) return { stand: neu };
  return belaste(neu, 1, { art: "info", text: "Die Notenwerte nochmal anzusehen kostet einen Fehlerpunkt." });
}

/** Kostet die nächste Öffnung der Tafel einen Punkt? (Beschriftung des Knopfs) */
export const tafelKostet = (s: Stand) => !s.konfig.tafelFrei && s.tafelAuf >= 1;

/** Kostet die nächste Rücknahme einen Punkt? */
export const ruecknahmeKostet = (s: Stand) => s.ruecknahmen + 1 > s.konfig.freiRuecknahmen && s.ruecknahmeKosten < RUECKNAHME_DECKEL;

/** Gleisinhalt nach dem Zeigen der Musterlösung */
function zeigeLoesung(s: Stand): Ergebnis {
  const z = aktuellerZug(s);
  const endet = s.punkte + 3 > s.konfig.grenze;
  const text = endet ? "" : "So geht es auf. Die Gleise zeigen eine Lösung.";
  const basis: Stand = { ...s, gleise: z.muster.map((x) => [...x]), verlauf: [], leerfahrten: s.leerfahrten + 1, phase: "loesung", ruhe: 0, bremse: 0 };
  const b = belaste(basis, 3, { art: "fehler", text });
  return b;
}

/** „Lösung zeigen“ (erscheint nach 45 s ohne Handgriff) schließt den Zug als Leerfahrt ab */
export function loesungZeigen(s: Stand): Ergebnis {
  return loesungMoeglich(s) ? zeigeLoesung(s) : { stand: s };
}

/** Nach der Abfahrt oder der Lösungsanzeige: nächster Zug, nach dem letzten das Ende */
export function weiter(s: Stand): Stand {
  if (s.phase !== "loesung" && s.phase !== "fahrt") return s;
  if (s.nr >= s.zuege.length - 1) return { ...s, phase: "ende", ergebnis: s.punkte <= s.konfig.grenze ? "geschafft" : "verloren" };
  return beginneZug(s, s.nr + 1);
}

/** Zeit vergeht (dt in ms): Uhren laufen nur im Spiel und nicht während eine Rückmeldung gelesen wird */
export function tick(s: Stand, dt: number): Ergebnis {
  if (s.phase !== "legen" || dt <= 0) return { stand: s };
  let rest = dt;
  let neu: Stand = s.frisch > 0 ? { ...s, frisch: Math.max(0, s.frisch - dt) } : s;
  if (s.bremse > 0) {
    const gebremst = Math.min(s.bremse, dt);
    neu = { ...neu, bremse: s.bremse - gebremst };
    rest = dt - gebremst;
    if (rest <= 0) return { stand: neu };
  }
  neu = { ...neu, ruhe: neu.ruhe + rest, zugZeit: neu.zugZeit + rest };
  return { stand: neu };
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Suche: geht es mit dem Rest im Lager noch auf?
// ---------------------------------------------------------------------------------------------------------------------------------

/** Verteilung der Waggons im Lager auf die offenen Gleise (Arten je Gleis, nur der noch fehlende Teil) oder null */
export function sucheLoesung(s: Stand): ArtId[][] | null {
  const z = aktuellerZug(s);
  const zaehler: Partial<Record<ArtId, number>> = {};
  for (const id of lagerIds(s)) {
    const a = waggon(s, id).art;
    zaehler[a] = (zaehler[a] ?? 0) + 1;
  }
  const pos = s.gleise.map((_, g) => { const gi = gleisInfo(s, g); return { p: gi.p, pa: gi.pausen }; });
  const aus: ArtId[][] = s.gleise.map(() => []);
  const gescheitert = new Set<string>();
  const arten = Object.keys(zaehler) as ArtId[];
  const los = (g: number): boolean => {
    while (g < pos.length && pos[g].p === z.takte[g].d) g++;
    if (g >= pos.length) return arten.every((a) => (zaehler[a] ?? 0) === 0);
    const key = `${g}|${pos.map((x) => `${x.p}.${x.pa}`).join(",")}|${arten.map((a) => zaehler[a]).join(",")}`;
    if (gescheitert.has(key)) return false;
    for (const a of arten) {
      if ((zaehler[a] ?? 0) === 0) continue;
      const art = ARTEN[a];
      if (pruefe(z.takte[g], pos[g].p, pos[g].pa, art) !== null) continue;
      zaehler[a]!--;
      pos[g].p += art.d;
      if (art.pause) pos[g].pa++;
      aus[g].push(a);
      if (los(g)) return true;
      aus[g].pop();
      if (art.pause) pos[g].pa--;
      pos[g].p -= art.d;
      zaehler[a]!++;
    }
    gescheitert.add(key);
    return false;
  };
  return los(0) ? aus : null;
}

export const loesbar = (s: Stand): boolean => sucheLoesung(s) !== null;

// ---------------------------------------------------------------------------------------------------------------------------------
// Klang (nur Zusatz): Folge von Tönen eines Zugs, die Oberfläche spielt sie mit spieleTon
// ---------------------------------------------------------------------------------------------------------------------------------

export interface Klangnote {
  /** Sekunden ab Start */
  nach: number;
  dauer: number;
}

/** Dauer eines Sechzehntels in Sekunden (etwa 100 Schläge je Minute) */
export const SECHZEHNTEL_S = 0.15;

/** Die Töne der Gleise nacheinander; Pausen bleiben still */
export function klangFolge(s: Stand): Klangnote[] {
  const aus: Klangnote[] = [];
  let t = 0;
  for (const ids of s.gleise) {
    for (const id of ids) {
      for (const e of ARTEN[waggon(s, id).art].elemente) {
        const d = elementDauer(e);
        if (!e.pause) aus.push({ nach: t * SECHZEHNTEL_S, dauer: d * SECHZEHNTEL_S * 0.9 });
        t += d;
      }
    }
    t += 3;
  }
  return aus;
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Anmeldung
// ---------------------------------------------------------------------------------------------------------------------------------

const ANLEITUNG = "Tippe einen Waggon im Lager und dann ein Gleis. Ist ein Takt genau voll, wird das Gleis grün. Mit „Letzten zurück“ nimmst du den letzten Waggon weg, die Taste „Notenwerte“ zeigt, wie lang jeder Waggon ist. In diesem Spiel liegt in jedem Takt höchstens eine Pause, in echten Noten dürfen es mehr sein.";

export const TAKTBAHNHOF: SpielAnmeldung = {
  block: "spiel-taktbahnhof",
  solo: {
    id: "taktbahnhof",
    titel: "Taktbahnhof",
    kurz: "Verteile die Waggons auf die Gleise, bis jeder Takt genau voll ist und kein Waggon übrig bleibt.",
    stufen: {
      1: "Zwei Gleise in 4/4 und 3/4, die Schläge stehen an den Waggons, keine Uhr.",
      2: "Auch Achtel und Pausen, ohne Zahlen, ein Fahrplan läuft ruhig mit.",
      3: "Drei Gleise mit gemischten Taktarten, ohne Zahlen.",
    },
    ziel: "Schicke alle Züge los und mache nur wenige Fehlgriffe.",
    anleitung: `${ANLEITUNG} In Stufe 2 und 3 sind die ersten drei Rücknahmen je Zug frei.`,
  },
};

export const TAKTBAHNHOF_6: SpielAnmeldung = {
  block: "spiel-taktbahnhof-6",
  solo: {
    id: "taktbahnhof-6",
    titel: "Taktbahnhof für Profis",
    kurz: "Packe Waggons mit Punkten, Sechzehnteln und 6/8 auf die Gleise.",
    stufen: {
      1: "Punktierte Noten und Sechzehntel in 4/4, 3/4 und 2/4, die Schläge stehen dran.",
      2: "6/8: zweimal drei Achtel, die Zahlen stehen dran.",
      3: "Alles gemischt, ohne Zahlen.",
    },
    ziel: "Schicke alle Züge los und mache nur wenige Fehlgriffe.",
    anleitung: `${ANLEITUNG} Im 6/8 zählst du zweimal drei Achtel.`,
  },
};
