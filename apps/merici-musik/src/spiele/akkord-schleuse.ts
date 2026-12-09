// Akkord-Schleuse (Jahrgang 7, Dreiklänge): Boote bringen Dreiklänge, das Kind sortiert sie am richtigen Tor ein.
// Lernziel: Ein Dreiklang ist eine Schichtung zweier Terzen. Dur = große Terz unten (4 plus 3 Halbtöne), Moll = kleine Terz unten
// (3 plus 4), vermindert = zweimal kleine Terz (3 plus 3). Nicht „fröhlich oder traurig“, sondern Halbtöne zählen.
//
// Reine Regeln ohne Oberfläche (Oberfläche: ui/AkkordSchleuse.tsx). Alle Zeiten in Millisekunden, die Uhr liefert dt:
//   const s = neuesSpiel(1, seed);   schritt(s, dt);   waehle(s, "moll");   hilfeAnAus(s);   beruehrung(s);
// Nur das vorderste Boot hat eine Fahrzeit, wartende Boote zählen nichts. Tempo ist keine harte Frist: Läuft die Fahrzeit ab, wartet das
// Boot am Tor (Hochwasser). Nur wenn das Kind lange gar nichts tut (INAKTIV_MS ohne Berührung oder Taste), läuft es auf Grund.
import { ausDiatonisch, diatonisch, grundname, midi, STAEMME, type Stamm, type Ton, type Vorzeichen } from "@schule/noten/src/tonhoehe";
import type { SpielAnmeldung } from "@schule/kern/src/spiele";

export const SPIEL_ID = "akkord-schleuse";
export const BLOCK_ID = "spiel-akkord-schleuse";

export type Art = "dur" | "moll" | "vermindert";
export type Stufe = 1 | 2 | 3;
export const ARTEN: readonly Art[] = ["dur", "moll", "vermindert"];
export const ART_NAME: Record<Art, string> = { dur: "Dur", moll: "Moll", vermindert: "vermindert" };
/** Halbtöne der unteren und der oberen Terz */
export const ABSTAENDE: Record<Art, readonly [number, number]> = { dur: [4, 3], moll: [3, 4], vermindert: [3, 3] };

/** Tonnamen, die in den Akkorden vorkommen dürfen (keine eis, his, ces, fes, ais, keine Doppelvorzeichen) */
export const ERLAUBTE_NAMEN: ReadonlySet<string> = new Set(["c", "d", "e", "f", "g", "a", "h", "cis", "dis", "fis", "gis", "es", "as", "b", "des", "ges"]);

// --- Akkorde ------------------------------------------------------------------------------------------------------------------

export interface Akkord {
  /** eindeutig: die drei Namen, z. B. "c es g" */
  id: string;
  art: Art;
  /** Grundton, Terz, Quinte (aufsteigend, Grundton in der eingestrichenen Oktave) */
  toene: [Ton, Ton, Ton];
  namen: [string, string, string];
  /** "c es g" */
  name: string;
  vzAnzahl: number;
  /** Vorzeichen des Akkords: nur Kreuze, nur b oder keine (nie gemischt) */
  vzArt: "kreuz" | "b" | "keine";
}

/**
 * Akkord über einem Grundton in Grundstellung und enger Lage. Die Terz liegt diatonisch zwei Stufen, die Quinte vier Stufen über
 * dem Grundton; die Vorzeichen ergeben sich aus der geforderten Halbtonzahl. Gibt null zurück, wenn ein Ton ein Doppelvorzeichen
 * bräuchte, einen nicht erlaubten Namen bekäme oder der Akkord mehr als `maxVz` Vorzeichen hat.
 */
export function baueAkkord(stamm: Stamm, vz: Vorzeichen, art: Art, maxVz = 3, oktave = 4): Akkord | null {
  const grund: Ton = { stamm, oktave, vz };
  const toene: Ton[] = [grund];
  let halbtoene = midi(grund);
  for (let i = 1; i <= 2; i++) {
    const ohne = ausDiatonisch(diatonisch(grund) + 2 * i, 0);
    halbtoene += ABSTAENDE[art][i - 1];
    const abweichung = halbtoene - midi(ohne);
    if (abweichung < -1 || abweichung > 1) return null;
    toene.push({ ...ohne, vz: abweichung as Vorzeichen });
  }
  const namen = toene.map((t) => grundname(t.stamm, t.vz)) as [string, string, string];
  if (!namen.every((n) => ERLAUBTE_NAMEN.has(n))) return null;
  const vzAnzahl = toene.filter((t) => t.vz !== 0).length;
  if (vzAnzahl > maxVz) return null;
  const vzArt = vzAnzahl === 0 ? "keine" : toene.some((t) => t.vz === 1) ? "kreuz" : "b";
  return { id: namen.join(" "), art, toene: toene as [Ton, Ton, Ton], namen, name: namen.join(" "), vzAnzahl, vzArt };
}

/** Alle erlaubten Akkorde bis zu `maxVz` Vorzeichen, sortiert nach Grundton (tief nach hoch) */
function alleAkkorde(arten: readonly Art[], maxVz: number): Akkord[] {
  const liste: Akkord[] = [];
  for (const stamm of STAEMME) for (const vz of [-1, 0, 1] as Vorzeichen[]) for (const art of arten) {
    const a = baueAkkord(stamm, vz, art, maxVz);
    if (a) liste.push(a);
  }
  return liste.sort((x, y) => midi(x.toene[0]) - midi(y.toene[0]) || ARTEN.indexOf(x.art) - ARTEN.indexOf(y.art));
}

// --- Stufen -------------------------------------------------------------------------------------------------------------------

export interface StufenWerte {
  boote: number;
  /** Planken zu Beginn (und höchste Zahl, auf die eine Flut repariert) */
  planken: number;
  /** Fahrzeit des vordersten Bootes in Sekunden: erstes und letztes Boot, dazwischen gleichmäßig */
  fahrzeit: readonly [number, number];
  tore: readonly Art[];
  /** frei: Hilfe ohne Folgen für die Serie (das Boot zählt nicht mit); serie: Hilfe setzt die Serie zurück; keine: keine Hilfe */
  hilfe: "frei" | "serie" | "keine";
  maxVz: number;
  /** Mindestzeit, die eine Rückmeldung stehen bleibt (ms) */
  meldeMs: number;
}

export const STUFEN: Record<Stufe, StufenWerte> = {
  1: { boote: 34, planken: 5, fahrzeit: [16, 16], tore: ["dur", "moll"], hilfe: "frei", maxVz: 2, meldeMs: 4000 },
  2: { boote: 34, planken: 4, fahrzeit: [14, 11], tore: ARTEN, hilfe: "serie", maxVz: 2, meldeMs: 4000 },
  3: { boote: 34, planken: 4, fahrzeit: [12, 9], tore: ARTEN, hilfe: "keine", maxVz: 3, meldeMs: 2500 },
};

const POOLS: Partial<Record<Stufe, readonly Akkord[]>> = {};
/** Alle verschiedenen Akkorde der Stufe: 22 (Dur und Moll, höchstens zwei Vorzeichen), 32 (dazu vermindert), 34 (bis zu drei Vorzeichen) */
export function akkordPool(stufe: Stufe): readonly Akkord[] {
  return (POOLS[stufe] ??= alleAkkorde(STUFEN[stufe].tore, STUFEN[stufe].maxVz));
}

export const DURCHFAHRT_MS = 1000;
/** Nach einem Fehler steht die Uhr zusätzlich so lange, damit das Kind den Fehler sieht */
export const BREMSE_FEHLER_MS = 1500;
/** So lange ohne Berührung oder Taste gilt das Kind als weg (ruhiges Lesen der Noten ist kein Wegsein): Dann läuft das Boot auf Grund */
export const INAKTIV_MS = 25000;
/** Wiederkehr eines Akkords frühestens nach so vielen anderen Booten */
export const SPERRE_BOOTE = 8;
/** In den letzten so vielen ms vor Ablauf der Fahrzeit zeigt die Oberfläche, dass das Boot gleich am Tor ist */
export const DRAENGT_MS = 3500;
/** Serie richtiger Boote ohne Hilfe, die eine Planke repariert */
export const FLUT_SERIE = 5;
/** Meldungen verschwinden nach dieser Zeit (nie vor der Mindestzeit der Stufe): Sie gehören zum Fehler, nicht zu späteren Booten */
export const MELDUNG_ALTER_MS = 8000;

// --- Texte --------------------------------------------------------------------------------------------------------------------

/** Erklärung eines Akkords mit den Halbtonzahlen (erscheint nur nach einem Fehler) */
export function erklaerung(a: Akkord): string {
  if (a.art === "dur") return `${a.name} hat unten eine große Terz (4 Halbtöne) und oben eine kleine (3). Das ist Dur.`;
  if (a.art === "moll") return `${a.name} hat unten eine kleine Terz (3 Halbtöne) und oben eine große (4). Das ist Moll.`;
  return `${a.name} hat zweimal eine kleine Terz (3 und 3 Halbtöne). Das ist vermindert.`;
}

export const TIPP_STIMMUNG = "Dur und Moll unterscheidet die untere Terz, nicht die Stimmung: Zähle die Halbtöne.";

/** Text einer Rückmeldung: gewaehlt = null heißt aufgelaufen (keine Wahl getroffen) */
export function fehlerText(a: Akkord, gewaehlt: Art | null): string {
  return (gewaehlt === null ? "Das Boot ist aufgelaufen. " : "") + erklaerung(a);
}

export const INFO: NonNullable<SpielAnmeldung["solo"]> = {
  id: SPIEL_ID,
  titel: "Akkord-Schleuse",
  kurz: "Boote bringen Dreiklänge. Sortiere sie am richtigen Tor: Dur, Moll oder vermindert.",
  stufen: {
    1: "Dur und Moll, zähle die Halbtöne mit der Hilfe, langsam.",
    2: "Auch vermindert, die Zahlen kommen erst nach einem Fehler.",
    3: "Bis zu drei Vorzeichen im Akkord, ohne Hilfe, schneller.",
  },
  ziel: "Bringe alle Boote durch und behalte mindestens eine Planke.",
  anleitung: "Zähle die Halbtöne der unteren Terz: 4 ist Dur, 3 ist Moll. Sind beide Terzen 3, ist der Akkord vermindert. Fünf richtige Boote in Folge ohne Hilfe reparieren eine Planke. Tippe das passende Tor.",
};

export const akkordSchleuseAnmeldung: SpielAnmeldung = { block: BLOCK_ID, solo: INFO };

// --- Tasten -------------------------------------------------------------------------------------------------------------------

export type TastenAktion = { typ: "tor"; tor: Art } | { typ: "pause" } | { typ: "hilfe" } | { typ: "schlucken" } | { typ: "nichts" };

/**
 * Was eine Taste bewirkt (reine Zuordnung, damit sie getestet werden kann). ← Dur, ↓ Moll, → vermindert (Stufe 1: → ist Moll), d m v;
 * z = Halbtöne zählen (nur mit Hilfe der Stufe); P oder Esc = anhalten; die Leertaste wird verschluckt und löst nie etwas aus.
 */
export function tastenAktion(stufe: Stufe, taste: string): TastenAktion {
  const cfg = STUFEN[stufe];
  const k = taste.toLowerCase();
  if (taste === " ") return { typ: "schlucken" };
  if (k === "p" || taste === "Escape") return { typ: "pause" };
  if (k === "z") return cfg.hilfe === "keine" ? { typ: "nichts" } : { typ: "hilfe" };
  let tor: Art | null = null;
  if (taste === "ArrowLeft" || k === "d") tor = "dur";
  else if (taste === "ArrowDown" || k === "m") tor = "moll";
  else if (taste === "ArrowRight") tor = cfg.tore.includes("vermindert") ? "vermindert" : "moll";
  else if (k === "v") tor = "vermindert";
  return tor && cfg.tore.includes(tor) ? { typ: "tor", tor } : { typ: "nichts" };
}

// --- Zufall -------------------------------------------------------------------------------------------------------------------

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// --- Spielstand ---------------------------------------------------------------------------------------------------------------

export interface Ausgang {
  nr: number;
  akkord: Akkord;
  /** gewähltes Tor; null: aufgelaufen */
  gewaehlt: Art | null;
  richtig: boolean;
  /** das Boot wurde mit der Halbton-Hilfe sortiert */
  mitHilfe: boolean;
}

export interface Meldung {
  id: number;
  /** Erklärung des Akkords (ein Satz, nur nach einem Fehler) */
  text: string;
  /** zweiter Satz („Dur und Moll unterscheidet …“), nicht jedes Mal */
  tipp: string | null;
  akkord: Akkord;
  /** Spielzeit (ms), zu der die Meldung kam */
  zeit: number;
}

export type Licht = "richtig" | "falsch" | "grund";

export interface Stand {
  stufe: Stufe;
  cfg: StufenWerte;
  tempo: number;
  rnd: () => number;
  phase: "fahrt" | "durchfahrt" | "ende";
  /** Index des vordersten Bootes (0-basiert); bei „ende“ gleich der Zahl der Boote */
  nr: number;
  /** schon gezogene Boote: das vorderste und höchstens zwei wartende (und alle bisherigen) */
  boote: Akkord[];
  planken: number;
  fehler: number;
  /** richtige Boote in Folge ohne Hilfe (zählt bis FLUT_SERIE) */
  serie: number;
  /** wie oft eine Planke repariert wurde, und wann zuletzt (Spielzeit) */
  fluten: number;
  flutZeit: number | null;
  /** verbleibende und gesamte Fahrzeit des vordersten Bootes (ms) */
  rest: number;
  gesamt: number;
  /** Das Boot wartet am Tor, weil die Fahrzeit um ist, das Kind aber noch nicht lange ruht */
  hochwasser: boolean;
  hilfeOffen: boolean;
  hilfeBoot: boolean;
  /** ms seit der letzten Berührung oder Taste */
  ruhe: number;
  /** verbleibende Zeit der Durchfahrt (ms) */
  sperre: number;
  zeit: number;
  letzte: Ausgang | null;
  lichter: (Licht | null)[];
  meldungen: Meldung[];
  /** Akkorde, die schon einmal vorn waren */
  gesehen: Set<string>;
  /** Reihenfolge der Arten in der ersten Runde durch den Pool */
  artPlan: Art[];
  /** Akkorde, die das Kind falsch hatte und noch nicht wieder richtig sortiert hat */
  offen: Set<string>;
  /** Fehler je Akkord (für die Endkarte) */
  fehlerZahl: Map<string, number>;
  tippZaehler: number;
  verlauf: Ausgang[];
  ergebnis: boolean | null;
}

export function neuesSpiel(stufe: Stufe, seed: number, optionen: { tempo?: number } = {}): Stand {
  const cfg = STUFEN[stufe];
  const s: Stand = {
    stufe, cfg, tempo: optionen.tempo ?? 1, rnd: mulberry32(seed), phase: "fahrt", nr: 0, boote: [], planken: cfg.planken, fehler: 0, serie: 0,
    fluten: 0, flutZeit: null, rest: 0, gesamt: 0, hochwasser: false, hilfeOffen: false, hilfeBoot: false, ruhe: 0, sperre: 0, zeit: 0, letzte: null,
    lichter: Array.from({ length: cfg.boote }, () => null), meldungen: [], gesehen: new Set(), artPlan: [], offen: new Set(), fehlerZahl: new Map(), tippZaehler: 0,
    verlauf: [], ergebnis: null,
  };
  s.artPlan = artFolge(akkordPool(stufe), s.rnd);
  while (s.boote.length < Math.min(cfg.boote, 3)) ziehe(s);
  s.gesamt = fahrzeitMs(s, 0);
  s.rest = s.gesamt;
  return s;
}

/** Fahrzeit des Bootes nr in ms (bei „Tempo ×0,75“ entsprechend länger) */
export function fahrzeitMs(s: Pick<Stand, "cfg" | "tempo">, nr: number): number {
  const [von, bis] = s.cfg.fahrzeit;
  const anteil = s.cfg.boote <= 1 ? 0 : nr / (s.cfg.boote - 1);
  return Math.round(((von + (bis - von) * anteil) * 1000) / s.tempo / 100) * 100;
}

/**
 * Nächstes Boot. Zuerst kommt jeder Akkord der Stufe mindestens einmal (die ersten drei Boote ohne Vorzeichen), danach Wiederholungen,
 * Akkorde mit früherem Fehler zuerst. Ein Akkord kehrt nie innerhalb von SPERRE_BOOTE Booten wieder, dieselbe Art kommt höchstens
 * dreimal hintereinander.
 */
function ziehe(s: Stand): Akkord {
  const pool = akkordPool(s.stufe);
  const nah = new Set(s.boote.slice(-SPERRE_BOOTE).map((a) => a.id));
  const frei = pool.filter((a) => !nah.has(a.id));
  let wahl: readonly Akkord[];
  if (s.gesehen.size < pool.length) {
    // Erste Runde durch den Pool: Die Reihenfolge der Arten steht im Plan (nie mehr als drei gleiche in Folge), der Akkord ist gewürfelt.
    const art = s.artPlan[s.gesehen.size];
    const neu = pool.filter((a) => a.art === art && !s.gesehen.has(a.id));
    const leicht = s.boote.length < 3 ? neu.filter((a) => a.vzAnzahl === 0) : [];
    wahl = leicht.length > 0 ? leicht : neu;
  } else {
    const fehlerhaft = frei.filter((a) => s.offen.has(a.id));
    wahl = fehlerhaft.length > 0 ? fehlerhaft : frei;
    const letzte = s.boote.slice(-3);
    if (letzte.length === 3 && letzte.every((a) => a.art === letzte[0].art)) {
      const anders = wahl.filter((a) => a.art !== letzte[0].art);
      if (anders.length > 0) wahl = anders;
    }
  }
  const a = wahl[Math.floor(s.rnd() * wahl.length)];
  s.gesehen.add(a.id);
  s.boote.push(a);
  return a;
}

/** Reihenfolge der Arten für die erste Runde durch den Pool: gemischt, höchstens drei gleiche hintereinander */
function artFolge(pool: readonly Akkord[], rnd: () => number): Art[] {
  const arten = pool.map((a) => a.art);
  let folge = arten;
  for (let versuch = 0; versuch < 500; versuch++) {
    folge = [...arten];
    for (let i = folge.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [folge[i], folge[j]] = [folge[j], folge[i]];
    }
    if (folge.every((art, i) => i < 3 || !(art === folge[i - 1] && art === folge[i - 2] && art === folge[i - 3]))) break;
  }
  return folge;
}

/** Das vorderste Boot (null nach dem Ende) */
export const vorderstes = (s: Stand): Akkord | null => (s.phase === "ende" ? null : s.boote[s.nr] ?? null);
/** Die wartenden Boote hinter dem vordersten (höchstens zwei) */
export const wartende = (s: Stand): Akkord[] => (s.phase === "ende" ? [] : s.boote.slice(s.nr + 1, s.nr + 3));
/** Anteil der Fahrt (0 = gerade vorn angekommen, 1 = an der Schleuse) */
export const fahrtAnteil = (s: Stand): number => (s.phase !== "fahrt" || s.gesamt <= 0 ? (s.phase === "durchfahrt" ? 1 : 0) : 1 - s.rest / s.gesamt);
/** Darf das Kind jetzt wählen? */
export const kannWaehlen = (s: Stand): boolean => s.phase === "fahrt";

/** Die Person hat den Bildschirm berührt oder eine Taste gedrückt (setzt die Ruhezeit zurück) */
export function beruehrung(s: Stand): void {
  s.ruhe = 0;
}

/** Halbton-Hilfe ein oder aus (nur Stufe 1 und 2). Wer sie öffnet, hat für dieses Boot Hilfe genutzt. */
export function hilfeAnAus(s: Stand): boolean {
  if (s.phase !== "fahrt" || s.cfg.hilfe === "keine") return false;
  s.ruhe = 0;
  s.hilfeOffen = !s.hilfeOffen;
  if (s.hilfeOffen) s.hilfeBoot = true;
  return true;
}

/** Zeit vergeht (dt in ms). Nur das vorderste Boot hat eine Fahrzeit; während der Durchfahrt steht sie still. */
export function schritt(s: Stand, dt: number): void {
  if (s.phase === "ende" || dt <= 0) return;
  s.zeit += dt;
  if (s.phase === "durchfahrt") {
    s.sperre -= dt;
    if (s.sperre <= 0) weiter(s);
    return;
  }
  s.ruhe += dt;
  if (!s.hochwasser) {
    s.rest -= dt;
    if (s.rest <= 0) {
      s.rest = 0;
      if (s.ruhe >= INAKTIV_MS) abschluss(s, null);
      else s.hochwasser = true;
    }
  } else if (s.ruhe >= INAKTIV_MS) {
    abschluss(s, null);
  }
}

/** Das Kind wählt ein Tor für das vorderste Boot. Gibt den Ausgang zurück (null: gerade nicht möglich). */
export function waehle(s: Stand, tor: Art): Ausgang | null {
  if (s.phase !== "fahrt" || !s.cfg.tore.includes(tor)) return null;
  s.ruhe = 0;
  return abschluss(s, tor);
}

function abschluss(s: Stand, gewaehlt: Art | null): Ausgang {
  const boot = s.boote[s.nr];
  const richtig = gewaehlt === boot.art;
  const ausgang: Ausgang = { nr: s.nr, akkord: boot, gewaehlt, richtig, mitHilfe: s.hilfeBoot };
  s.letzte = ausgang;
  s.verlauf.push(ausgang);
  s.lichter[s.nr] = richtig ? "richtig" : gewaehlt === null ? "grund" : "falsch";
  s.phase = "durchfahrt";
  s.sperre = DURCHFAHRT_MS;
  s.hilfeOffen = false;
  s.hochwasser = false;
  if (richtig) {
    s.offen.delete(boot.id);
    if (s.hilfeBoot) {
      if (s.cfg.hilfe === "serie") s.serie = 0;
    } else {
      s.serie++;
      if (s.serie >= FLUT_SERIE) {
        s.serie = 0;
        if (s.planken < s.cfg.planken) {
          s.planken++;
          s.fluten++;
          s.flutZeit = s.zeit;
        }
      }
    }
    return ausgang;
  }
  s.fehler++;
  s.planken--;
  s.serie = 0;
  s.offen.add(boot.id);
  s.fehlerZahl.set(boot.id, (s.fehlerZahl.get(boot.id) ?? 0) + 1);
  s.sperre += BREMSE_FEHLER_MS;
  const stimmung = gewaehlt !== null && gewaehlt !== "vermindert" && boot.art !== "vermindert";
  const tipp = stimmung && s.tippZaehler++ % 3 === 0 ? TIPP_STIMMUNG : null;
  s.meldungen.push({ id: s.fehler, text: fehlerText(boot, gewaehlt), tipp, akkord: boot, zeit: s.zeit });
  if (s.meldungen.length > 8) s.meldungen.shift();
  return ausgang;
}

/** Die Durchfahrt ist zu Ende: nächstes Boot oder Schluss */
function weiter(s: Stand): void {
  s.nr++;
  s.hilfeOffen = false;
  s.hilfeBoot = false;
  s.hochwasser = false;
  if (s.planken <= 0) {
    s.phase = "ende";
    s.ergebnis = false;
    return;
  }
  if (s.nr >= s.cfg.boote) {
    s.phase = "ende";
    s.ergebnis = true;
    return;
  }
  while (s.boote.length < Math.min(s.cfg.boote, s.nr + 3)) ziehe(s);
  s.phase = "fahrt";
  s.gesamt = fahrzeitMs(s, s.nr);
  s.rest = s.gesamt;
}

/** Die Meldungen, die gerade zu sehen sind: die letzten zwei, keine ältere als MELDUNG_ALTER_MS */
export function sichtbareMeldungen(s: Pick<Stand, "meldungen" | "zeit">): Meldung[] {
  return s.meldungen.slice(-2).filter((m) => s.zeit - m.zeit < MELDUNG_ALTER_MS);
}

/** Die häufigsten Fehler der Runde für die Endkarte (höchstens n), mit Erklärung */
export function haeufigsteFehler(s: Stand, n = 3): { akkord: Akkord; zahl: number; text: string }[] {
  const liste = [...s.fehlerZahl.entries()]
    .map(([id, zahl]) => ({ akkord: s.boote.find((a) => a.id === id)!, zahl }))
    .sort((a, b) => b.zahl - a.zahl || a.akkord.id.localeCompare(b.akkord.id));
  return liste.slice(0, n).map((e) => ({ ...e, text: erklaerung(e.akkord) }));
}

// --- Spielertypen und Simulation (für die Tests der Rundenlänge) --------------------------------------------------------------

export interface Spielertyp {
  /** Sekunden, bis das Kind antwortet, gerechnet ab Ankunft des Bootes */
  antwortS: number;
  /** Anteil falscher Antworten */
  fehlerRate?: number;
  /** wählt zufällig ein Tor */
  rate?: boolean;
  /** öffnet bei jedem Boot die Halbton-Hilfe (nur Stufe 1 und 2) */
  hilfe?: boolean;
  /** berührt den Bildschirm ständig (zählt als aktiv, auch wenn die Fahrzeit schon um ist) */
  aktiv?: boolean;
  /** eigene Wahl; null = nichts tun */
  waehle?: (boot: Akkord, s: Stand, rnd: () => number) => Art | null;
}

/** Typen aus dem Spielplan: A 2 s, B 4 s, C 6 s (nie falsch), D 4 s mit 20 Prozent Fehlern, E rät, L langsames Kind (12 s, liest still ohne zu tippen, mit Hilfe) */
export const SPIELERTYPEN: Record<"A" | "B" | "C" | "D" | "E" | "L" | "F", Spielertyp> = {
  A: { antwortS: 2 },
  B: { antwortS: 4 },
  C: { antwortS: 6 },
  D: { antwortS: 4, fehlerRate: 0.2 },
  E: { antwortS: 3, rate: true },
  L: { antwortS: 12, hilfe: true },
  F: { antwortS: Infinity },
};

export interface Lauf {
  stand: Stand;
  geschafft: boolean;
  fehler: number;
  planken: number;
  fluten: number;
  /** Spieldauer in Sekunden */
  sekunden: number;
}

/** Eine ganze Runde mit einem Spielertyp durchrechnen (Schritte von 50 ms) */
export function simuliere(typ: Spielertyp, stufe: Stufe, seed: number, optionen: { tempo?: number; schrittMs?: number } = {}): Lauf {
  const s = neuesSpiel(stufe, seed, { tempo: optionen.tempo });
  const rnd = mulberry32(seed ^ 0x9e3779b9);
  const dt = optionen.schrittMs ?? 50;
  let seit = 0;
  let nr = -1;
  let grenze = 0;
  while (s.phase !== "ende" && s.zeit < 3_600_000) {
    if (s.phase === "fahrt") {
      if (nr !== s.nr) {
        nr = s.nr;
        seit = 0;
        if (typ.hilfe && s.cfg.hilfe !== "keine") hilfeAnAus(s);
        grenze = typ.antwortS * 1000;
      }
      if (typ.aktiv) beruehrung(s);
      if (seit >= grenze) {
        const boot = s.boote[s.nr];
        let tor: Art | null;
        if (typ.waehle) tor = typ.waehle(boot, s, rnd);
        else if (typ.rate) tor = s.cfg.tore[Math.floor(rnd() * s.cfg.tore.length)];
        else if (typ.fehlerRate && rnd() < typ.fehlerRate) {
          const andere = s.cfg.tore.filter((t) => t !== boot.art);
          tor = andere[Math.floor(rnd() * andere.length)];
        } else tor = boot.art;
        if (tor) waehle(s, tor);
        else grenze = Infinity;
      }
      seit += dt;
    }
    schritt(s, dt);
  }
  return { stand: s, geschafft: s.ergebnis === true, fehler: s.fehler, planken: s.planken, fluten: s.fluten, sekunden: s.zeit / 1000 };
}
