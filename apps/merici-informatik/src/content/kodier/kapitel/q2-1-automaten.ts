/**
 * Q2, Kapitel 1 Automaten (Unterkapitel q2-1-1 DEA lesen, q2-1-2 Zustandsfolgen, q2-1-3 Automaten vervollständigen,
 * q2-1-4 Mealy-Automaten, q2-1-5 Grenzen endlicher Automaten).
 *
 * Aufbau der Datei:
 *  - Bausteine: kleine DEAs aus Sprachfamilien (endet auf, gerade Anzahl, enthält, durch 3 teilbar, mindestens, genau,
 *    beginnt mit) samt Lage für die Graph-Anzeige; Lösungen entstehen immer durch Simulation, nie von Hand.
 *  - Mealy-Automaten (Familien und Alltagsautomaten), ebenfalls mit Simulation.
 *  - je Unterkapitel die Generatoren, am Ende die Katalogeinträge in der Reihenfolge des Buchs.
 * Die Aufgaben mit Kästchenwahl (richtigMehrere) stehen bei den Wörtern, den Endzuständen und den Grenzen.
 */
import type { Anzeige, AufgabeK, AufgabeO, AufgabeS, GraphKante, GraphKnoten, Info, KZelle } from "../aufgaben";
import type { Katalogeintrag } from "../katalog";
import { zufall, type Zufall } from "../zufall";
import { eintrag, kopf } from "./hilfen";

const ORT_DEA = "q2-1-1";
const ORT_FOLGEN = "q2-1-2";
const ORT_VERVOLLSTAENDIGEN = "q2-1-3";
const ORT_MEALY = "q2-1-4";
const ORT_GRENZEN = "q2-1-5";

export const Q2_DEA_WORT_ID = "q2-dea-wort-akzeptiert";

const ZUSTAENDE = ["q0", "q1", "q2"] as const;
type Zustand = (typeof ZUSTAENDE)[number];
type Uebergang = Record<Zustand, Record<string, Zustand>>;

/** Lage der drei Zustände: q0 links unten (Start), q1 oben, q2 rechts unten (Ende) */
const LAGE: Record<Zustand, { x: number; y: number }> = { q0: { x: 90, y: 190 }, q1: { x: 300, y: 70 }, q2: { x: 510, y: 190 } };
const SCHLEIFE: Record<Zustand, "oben" | "unten"> = { q0: "unten", q1: "oben", q2: "unten" };

const lauf = (delta: Uebergang, wort: string): Zustand[] => {
  const pfad: Zustand[] = ["q0"];
  for (const zeichen of wort) pfad.push(delta[pfad[pfad.length - 1]][zeichen]);
  return pfad;
};

/** Alle Wörter der Länge 2 bis 4 über dem Alphabet */
function woerter(alphabet: readonly string[]): string[] {
  let aktuell = [""];
  const alle: string[] = [];
  for (let laenge = 1; laenge <= 4; laenge++) {
    aktuell = aktuell.flatMap((w) => alphabet.map((x) => w + x));
    if (laenge >= 2) alle.push(...aktuell);
  }
  return alle;
}

/** Welches Wort akzeptiert der Automat? (Startzustand q0, einziger Endzustand q2) */
export function q2DeaWortAkzeptiert(seed: number): AufgabeS {
  const z = zufall(seed);
  const alphabet = z.pick([["0", "1"], ["a", "b"]] as const);
  for (;;) {
    const delta = {} as Uebergang;
    for (const s of ZUSTAENDE) {
      delta[s] = {};
      for (const x of alphabet) delta[s][x] = z.pick(ZUSTAENDE);
    }
    // Jeder Zustand soll gebraucht werden: q1 und q2 müssen von q0 aus erreichbar sein
    const erreichbar = new Set<Zustand>(["q0"]);
    for (let runde = 0; runde < 3; runde++) for (const s of [...erreichbar]) for (const x of alphabet) erreichbar.add(delta[s][x]);
    if (erreichbar.size < 3) continue;
    const alle = woerter(alphabet);
    const akzeptiert = alle.filter((w) => lauf(delta, w).at(-1) === "q2");
    const abgelehnt = alle.filter((w) => lauf(delta, w).at(-1) !== "q2");
    if (akzeptiert.length < 1 || abgelehnt.length < 3) continue;
    const richtig = z.pick(akzeptiert);
    const falsche = z.auswahl(abgelehnt, 3);
    const optionen = z.mischen([richtig, ...falsche]).map((wort, i) => ({ id: `o${i}`, wort }));

    // Kanten: eine je Paar von Zuständen, mit allen Zeichen als Beschriftung
    const kanten: GraphKante[] = [];
    for (const von of ZUSTAENDE)
      for (const nach of ZUSTAENDE) {
        const zeichen = alphabet.filter((x) => delta[von][x] === nach);
        if (zeichen.length === 0) continue;
        kanten.push({ von, nach, text: zeichen.join(", "), gerichtet: true, ...(von === nach ? { lage: SCHLEIFE[von] } : {}) });
      }
    const knoten: GraphKnoten[] = ZUSTAENDE.map((s) => ({ id: s, text: s, x: LAGE[s].x, y: LAGE[s].y, form: "kreis" as const, ...(s === "q0" ? { start: true } : {}), ...(s === "q2" ? { ende: true } : {}) }));

    const weg = lauf(delta, richtig).join(" → ");
    return {
      id: Q2_DEA_WORT_ID,
      seed,
      format: "S",
      ...kopf(ORT_DEA),
      titel: "Welches Wort wird akzeptiert?",
      auftrag: "Der Automat startet im Zustand mit dem Pfeil. Welches Wort wird akzeptiert?",
      tipps: [
        "Der Automat startet im Zustand mit dem Pfeil. Lies jedes Wort Zeichen für Zeichen.",
        "Folge bei jedem Zeichen der Kante, die dieses Zeichen trägt. Notiere dir den Zustand nach jedem Schritt.",
        "Ein Wort wird akzeptiert, wenn der Automat nach dem letzten Zeichen im Endzustand steht. Der Endzustand hat einen doppelten Kreis.",
      ],
      erklaerung: `Das Wort ${richtig} führt durch die Zustände ${weg}. Es endet im Endzustand q2, also wird es akzeptiert. Die anderen Wörter enden in einem Zustand ohne doppelten Kreis.`,
      reiz: { art: "graph", knoten, kanten },
      optionen: optionen.map((o) => ({
        id: o.id,
        anzeige: { art: "text" as const, text: o.wort },
        text: o.wort,
        ...(o.wort === richtig ? {} : { hinweis: `Das Wort ${o.wort} endet im Zustand ${lauf(delta, o.wort).at(-1)}. Das ist kein Endzustand.`, fehlercode: "automat-kein-endzustand" }),
      })),
      richtig: optionen.find((o) => o.wort === richtig)!.id,
    };
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// Bausteine für alle Aufgaben

const text = (t: string): Anzeige => ({ art: "text", text: t });

type Opt = { text: string; richtig: true } | { text: string; richtig?: false; hinweis: string; fehlercode: string };
const ok = (t: string): Opt => ({ text: t, richtig: true });
const nein = (t: string, hinweis: string, fehlercode: string): Opt => ({ text: t, hinweis, fehlercode });

/** Optionen mischen, ids vergeben; mehrere richtige Optionen ergeben eine Mehrfachauswahl */
function waehlen(z: Zufall, liste: readonly Opt[], anzeige?: (o: Opt) => Anzeige): Pick<AufgabeS, "optionen" | "richtig" | "richtigMehrere"> {
  const gemischt = z.mischen(liste);
  const optionen = gemischt.map((o, i) => ({ id: `o${i}`, anzeige: anzeige ? anzeige(o) : text(o.text), text: o.text, ...(o.richtig ? {} : { hinweis: o.hinweis, fehlercode: o.fehlercode }) }));
  const ids = optionen.filter((_, i) => gemischt[i].richtig).map((o) => o.id);
  return { optionen, richtig: ids[0], ...(ids.length > 1 ? { richtigMehrere: ids } : {}) };
}

/** Elemente gemischt, nie schon in der Ausgangsreihenfolge */
function nichtSortiert<T>(z: Zufall, liste: readonly T[]): T[] {
  let m = z.mischen(liste);
  while (liste.length > 1 && m.every((x, i) => x === liste[i])) m = z.mischen(liste);
  return m;
}

const ALPHABETE: readonly (readonly [string, string])[] = [
  ["a", "b"],
  ["0", "1"],
  ["x", "y"],
];
const alphabetText = (ab: readonly string[]): string => `{${ab.join(", ")}}`;

type Lage = "oben" | "unten" | "links" | "rechts";
type Punkt = { x: number; y: number };

// ---------------------------------------------------------------------------------------------------------------------
// DEA: Aufbau, Familien, Simulation

export interface Dea {
  familie: string;
  alphabet: readonly string[];
  /** nach Namen geordnet */
  zustaende: readonly string[];
  start: string;
  enden: readonly string[];
  delta: Readonly<Record<string, Readonly<Record<string, string>>>>;
  lage: Readonly<Record<string, Punkt>>;
  schleife: Readonly<Record<string, Lage>>;
  /** Was der Zustand sich merkt, in einem Satz */
  bedeutung: Readonly<Record<string, string>>;
  /** Die Sprache als Satzteil: „Wörter, die auf ab enden“ */
  sprache: string;
  /** Unabhängige Entscheidung, ob ein Wort zur Sprache gehört (für Tests und falsche Beschreibungen) */
  gehoert: (wort: string) => boolean;
  /** Zustand, aus dem kein Endzustand mehr erreichbar ist (Fehlerzustand), falls es genau einen gibt */
  senke?: string;
}

export const deaLauf = (d: Dea, wort: string): string[] => {
  const pfad = [d.start];
  for (const c of wort) pfad.push(d.delta[pfad[pfad.length - 1]][c]);
  return pfad;
};
export const deaAkzeptiert = (d: Dea, wort: string): boolean => d.enden.includes(deaLauf(d, wort).at(-1)!);

/** Alle Wörter mit `von` bis `bis` Zeichen, kurze zuerst */
export function woerterVonBis(alphabet: readonly string[], von: number, bis: number): string[] {
  let aktuell = [""];
  const alle: string[] = von === 0 ? [""] : [];
  for (let laenge = 1; laenge <= bis; laenge++) {
    aktuell = aktuell.flatMap((w) => alphabet.map((c) => w + c));
    if (laenge >= von) alle.push(...aktuell);
  }
  return alle;
}

/** Das kürzeste Wort (ab einem Zeichen), bei dem zwei Entscheidungen verschieden ausfallen */
function unterscheidendesWort(alphabet: readonly string[], f: (w: string) => boolean, g: (w: string) => boolean, max = 7): string | undefined {
  return woerterVonBis(alphabet, 1, max).find((w) => f(w) !== g(w));
}

const zustandsSchluessel = (s: string): number => (/^q\d+$/.test(s) ? Number(s.slice(1)) : 1000);
const nachName = (a: string, b: string): number => zustandsSchluessel(a) - zustandsSchluessel(b) || a.localeCompare(b);

/** Von einem Zustand aus: kürzestes nicht leeres oder leeres Wort in einen Zustand der Zielmenge (Breitensuche), sonst undefined */
function kuerzestesWort(alphabet: readonly string[], delta: Dea["delta"], von: string, ziel: (s: string) => boolean): string | undefined {
  const gesehen = new Map<string, string>([[von, ""]]);
  const warteschlange = [von];
  for (let i = 0; i < warteschlange.length; i++) {
    const s = warteschlange[i];
    if (ziel(s)) return gesehen.get(s);
    for (const c of alphabet) {
      const t = delta[s][c];
      if (!gesehen.has(t)) {
        gesehen.set(t, gesehen.get(s)! + c);
        warteschlange.push(t);
      }
    }
  }
  return undefined;
}

function baueDea(f: Omit<Dea, "delta" | "start" | "senke"> & { schritt: (s: string, c: string) => string }): Dea {
  const { schritt, ...rest } = f;
  const delta: Record<string, Record<string, string>> = {};
  for (const s of f.zustaende) {
    delta[s] = {};
    for (const c of f.alphabet) delta[s][c] = schritt(s, c);
  }
  const d: Dea = { ...rest, start: f.zustaende[0], delta };
  const tot = f.zustaende.filter((s) => kuerzestesWort(f.alphabet, delta, s, (t) => f.enden.includes(t)) === undefined);
  return tot.length === 1 ? { ...d, senke: tot[0] } : d;
}

/** Zustände von q0 bis q(n-1) */
const namen = (n: number): string[] => Array.from({ length: n }, (_, i) => `q${i}`);
const DREIECK: Record<string, Punkt> = { q0: { x: 80, y: 170 }, q1: { x: 230, y: 60 }, q2: { x: 380, y: 170 } };
const DREIECK_SCHLEIFE: Record<string, Lage> = { q0: "unten", q1: "oben", q2: "unten" };
const linie = (zustaende: readonly string[], abstand = 150): Record<string, Punkt> => Object.fromEntries(zustaende.map((s, i) => [s, { x: 90 + i * abstand, y: 80 }]));
const oben = (zustaende: readonly string[]): Record<string, Lage> => Object.fromEntries(zustaende.map((s) => [s, "oben" as const]));
const zaehle = (w: string, x: string): number => [...w].filter((c) => c === x).length;
const zahlWort = (k: number): string => (k === 1 ? "einem" : k === 2 ? "zwei" : "drei");

/** Länge des längsten Endstücks des gelesenen Textes, das Anfang des Musters ist (höchstens `max`) */
function musterZustand(muster: string, gelesen: string, max: number): number {
  for (let l = Math.min(max, muster.length, gelesen.length); l > 0; l--) if (gelesen.endsWith(muster.slice(0, l))) return l;
  return 0;
}

interface Familie {
  nur?: readonly string[];
  bauen: (z: Zufall, ab: readonly string[]) => Dea;
}

/** endet auf pq (oder endet nicht darauf) */
const endetAuf: Familie = {
  bauen(z, ab) {
    const p = z.pick(ab);
    const q = z.pick(ab);
    const muster = p + q;
    const komp = z.next() < 0.3;
    const zn = namen(3);
    return baueDea({
      familie: "endet-auf",
      alphabet: ab,
      zustaende: zn,
      enden: komp ? ["q0", "q1"] : ["q2"],
      schritt: (s, c) => zn[musterZustand(muster, muster.slice(0, Number(s[1])) + c, 2)],
      lage: DREIECK,
      schleife: DREIECK_SCHLEIFE,
      bedeutung: {
        q0: `Das Wort ist leer oder endet nicht auf ${p}`,
        q1: p === q ? `Das Wort endet auf ${p}, aber nicht auf ${muster}` : `Das Wort endet auf ${p}`,
        q2: `Das Wort endet auf ${muster}`,
      },
      sprache: `Wörter, die ${komp ? "nicht " : ""}auf ${muster} enden`,
      gehoert: (w) => w.endsWith(muster) !== komp,
    });
  },
};

/** gerade (oder ungerade) Anzahl eines Zeichens, oder gerade Länge */
const paritaet: Familie = {
  bauen(z, ab) {
    const laenge = z.next() < 0.3;
    const x = z.pick(ab);
    const ungerade = z.next() < 0.4;
    const flip = (s: string) => (s === "q0" ? "q1" : "q0");
    const zn = namen(2);
    const art = ungerade ? "ungeraden" : "geraden";
    const artLaenge = ungerade ? "ungerader" : "gerader";
    return baueDea({
      familie: laenge ? "laenge-paritaet" : "paritaet",
      alphabet: ab,
      zustaende: zn,
      enden: ungerade ? ["q1"] : ["q0"],
      schritt: (s, c) => (laenge || c === x ? flip(s) : s),
      lage: { q0: { x: 90, y: 80 }, q1: { x: 290, y: 80 } },
      schleife: oben(zn),
      bedeutung: laenge
        ? { q0: "Bisher wurden gerade viele Zeichen gelesen", q1: "Bisher wurden ungerade viele Zeichen gelesen" }
        : { q0: `Bisher kam ${x} gerade oft vor, vielleicht null Mal`, q1: `Bisher kam ${x} ungerade oft vor` },
      sprache: laenge ? `Wörter ${artLaenge} Länge` : `Wörter mit einer ${art} Anzahl ${x}`,
      gehoert: (w) => (laenge ? w.length : zaehle(w, x)) % 2 === (ungerade ? 1 : 0),
    });
  },
};

/** enthält pq (oder enthält es nicht) */
const enthaelt: Familie = {
  bauen(z, ab) {
    const p = z.pick(ab);
    const q = z.pick(ab);
    const muster = p + q;
    const komp = z.next() < 0.35;
    const zn = namen(3);
    return baueDea({
      familie: "enthaelt",
      alphabet: ab,
      zustaende: zn,
      enden: komp ? ["q0", "q1"] : ["q2"],
      schritt: (s, c) => (s === "q2" ? "q2" : zn[musterZustand(muster, muster.slice(0, Number(s[1])) + c, 2)]),
      lage: DREIECK,
      schleife: DREIECK_SCHLEIFE,
      bedeutung: {
        q0: `Das Teilwort ${muster} kam noch nicht vor, und das Wort endet nicht auf ${p}`,
        q1: `Das Teilwort ${muster} kam noch nicht vor, aber das Wort endet auf ${p}`,
        q2: `Das Teilwort ${muster} kam schon vor`,
      },
      sprache: `Wörter, die ${muster} ${komp ? "nicht " : ""}enthalten`,
      gehoert: (w) => w.includes(muster) !== komp,
    });
  },
};

/** Binärzahl durch 3 teilbar (Reste 0, 1, 2) */
const binaerDurch3: Familie = {
  nur: ["0", "1"],
  bauen(z, ab) {
    const komp = z.next() < 0.3;
    const zn = namen(3);
    return baueDea({
      familie: "binaer-durch-3",
      alphabet: ab,
      zustaende: zn,
      enden: komp ? ["q1", "q2"] : ["q0"],
      schritt: (s, c) => zn[(2 * Number(s[1]) + Number(c)) % 3],
      lage: DREIECK,
      schleife: DREIECK_SCHLEIFE,
      bedeutung: Object.fromEntries(zn.map((s) => [s, `Die bisher gelesene Zahl hat beim Teilen durch 3 den Rest ${s[1]}`])),
      sprache: `Wörter, die als Binärzahl gelesen ${komp ? "nicht " : ""}durch 3 teilbar sind`,
      gehoert: (w) => (w === "" ? 0 : parseInt(w, 2)) % 3 === 0 !== komp,
    });
  },
};

/** Anzahl eines Zeichens durch 3 teilbar */
const zaehlenDurch3: Familie = {
  bauen(z, ab) {
    const x = z.pick(ab);
    const komp = z.next() < 0.3;
    const zn = namen(3);
    return baueDea({
      familie: "anzahl-durch-3",
      alphabet: ab,
      zustaende: zn,
      enden: komp ? ["q1", "q2"] : ["q0"],
      schritt: (s, c) => (c === x ? zn[(Number(s[1]) + 1) % 3] : s),
      lage: DREIECK,
      schleife: DREIECK_SCHLEIFE,
      bedeutung: Object.fromEntries(zn.map((s) => [s, `Die Anzahl der ${x} hat beim Teilen durch 3 den Rest ${s[1]}`])),
      sprache: `Wörter, bei denen die Anzahl der ${x} ${komp ? "nicht " : ""}durch 3 teilbar ist`,
      gehoert: (w) => (zaehle(w, x) % 3 === 0) !== komp,
    });
  },
};

/** mindestens k (oder weniger als k) Mal ein Zeichen, höchstens drei zählende Schritte */
const mindestens: Familie = {
  bauen(z, ab) {
    const x = z.pick(ab);
    const k = z.int(1, 3);
    const komp = z.next() < 0.4;
    const zn = namen(k + 1);
    return baueDea({
      familie: "mindestens",
      alphabet: ab,
      zustaende: zn,
      enden: komp ? zn.slice(0, k) : [zn[k]],
      schritt: (s, c) => (c === x ? zn[Math.min(Number(s[1]) + 1, k)] : s),
      lage: linie(zn),
      schleife: oben(zn),
      bedeutung: Object.fromEntries(
        zn.map((s, i) => [s, i === 0 ? `Noch kein ${x} gelesen` : i < k ? `Genau ${i === 1 ? "ein" : i} ${x} gelesen` : `Mindestens ${k === 1 ? "ein" : k} ${x} gelesen`]),
      ),
      sprache: komp ? (k === 1 ? `Wörter ohne ${x}` : `Wörter mit höchstens ${zahlWort(k - 1)} ${x}`) : `Wörter mit mindestens ${zahlWort(k)} ${x}`,
      gehoert: (w) => (zaehle(w, x) >= k) !== komp,
    });
  },
};

/** genau k Mal ein Zeichen, mit Fehlerzustand */
const genau: Familie = {
  bauen(z, ab) {
    const x = z.pick(ab);
    const k = z.int(1, 2);
    const zn = [...namen(k + 1), "qF"];
    return baueDea({
      familie: "genau",
      alphabet: ab,
      zustaende: zn,
      enden: [zn[k]],
      schritt: (s, c) => (s === "qF" ? "qF" : c === x ? (Number(s[1]) + 1 <= k ? zn[Number(s[1]) + 1] : "qF") : s),
      lage: linie(zn),
      schleife: oben(zn),
      bedeutung: {
        ...Object.fromEntries(namen(k + 1).map((s, i) => [s, i === 0 ? `Noch kein ${x} gelesen` : `Genau ${i === 1 ? "ein" : i} ${x} gelesen`])),
        qF: `Mehr als ${k === 1 ? "ein" : k} ${x} gelesen, das Wort wird nie mehr akzeptiert`,
      },
      sprache: `Wörter mit genau ${zahlWort(k)} ${x}`,
      gehoert: (w) => zaehle(w, x) === k,
    });
  },
};

/** beginnt mit p oder pq, mit Fehlerzustand */
const beginnt: Familie = {
  bauen(z, ab) {
    const lang = z.next() < 0.5;
    const p = z.pick(ab);
    const q = z.pick(ab);
    const muster = lang ? p + q : p;
    const zn = lang ? ["q0", "q1", "q2", "qF"] : ["q0", "q1", "qF"];
    const letzte = zn[zn.length - 2];
    return baueDea({
      familie: "beginnt",
      alphabet: ab,
      zustaende: zn,
      enden: [letzte],
      schritt: (s, c) => {
        if (s === "qF" || s === letzte) return s;
        const i = Number(s[1]);
        return c === muster[i] ? zn[i + 1] : "qF";
      },
      lage: lang ? { q0: { x: 90, y: 140 }, q1: { x: 250, y: 60 }, q2: { x: 410, y: 60 }, qF: { x: 250, y: 220 } } : { q0: { x: 90, y: 120 }, q1: { x: 280, y: 50 }, qF: { x: 280, y: 190 } },
      schleife: lang ? { q0: "oben", q1: "oben", q2: "oben", qF: "unten" } : { q0: "oben", q1: "oben", qF: "unten" },
      bedeutung: {
        q0: "Noch kein Zeichen gelesen",
        q1: lang ? `Der Anfang ${p} stimmt bisher` : `Das Wort beginnt mit ${p}`,
        ...(lang ? { q2: `Das Wort beginnt mit ${muster}` } : {}),
        qF: "Der Anfang war falsch, das Wort wird nie mehr akzeptiert",
      },
      sprache: `Wörter, die mit ${muster} beginnen`,
      gehoert: (w) => w.startsWith(muster),
    });
  },
};

const FAMILIEN: readonly Familie[] = [endetAuf, endetAuf, endetAuf, paritaet, paritaet, enthaelt, enthaelt, enthaelt, binaerDurch3, zaehlenDurch3, zaehlenDurch3, mindestens, mindestens, mindestens, mindestens, genau, genau, beginnt, beginnt];

/** Zustände umbenennen (q0 bis qn gemischt), damit nicht immer q0 der Startzustand ist; qF bleibt */
function umbenennen(d: Dea, z: Zufall): Dea {
  const nummeriert = d.zustaende.filter((s) => /^q\d+$/.test(s));
  const neu = z.mischen(nummeriert);
  const abb = (s: string): string => {
    const i = nummeriert.indexOf(s);
    return i < 0 ? s : neu[i];
  };
  const schluessel = <T,>(r: Readonly<Record<string, T>>, f: (v: T) => T = (v) => v): Record<string, T> => Object.fromEntries(Object.entries(r).map(([k, v]) => [abb(k), f(v)]));
  return {
    ...d,
    zustaende: d.zustaende.map(abb).sort(nachName),
    start: abb(d.start),
    enden: d.enden.map(abb).sort(nachName),
    delta: schluessel(d.delta, (r) => Object.fromEntries(Object.entries(r).map(([c, t]) => [c, abb(t)]))),
    lage: schluessel(d.lage),
    schleife: schluessel(d.schleife),
    bedeutung: schluessel(d.bedeutung),
    ...(d.senke ? { senke: abb(d.senke) } : {}),
  };
}

/** Ein zufälliger kleiner DEA über {a, b}, {0, 1} oder {x, y}; `passt` filtert, `mischen` benennt die Zustände um */
export function zufallsDea(z: Zufall, opt: { alphabet?: readonly string[]; passt?: (d: Dea) => boolean; mischen?: boolean } = {}): Dea {
  for (let versuch = 0; versuch < 400; versuch++) {
    const ab = opt.alphabet ?? z.pick(ALPHABETE);
    const geeignet = FAMILIEN.filter((f) => !f.nur || (f.nur[0] === ab[0] && f.nur[1] === ab[1]));
    let d = z.pick(geeignet).bauen(z, ab);
    if (opt.mischen) d = umbenennen(d, z);
    if (!opt.passt || opt.passt(d)) return d;
  }
  throw new Error("Kein passender Automat gefunden");
}

/** Zustand für eine Tabellenzelle: „q1“, auch „1“ gilt; „qF“, auch „F“ */
const zustandErwartet = (s: string): string[] => (/^q\d+$/.test(s) ? [s, s.slice(1)] : s === "qF" ? [s, "F"] : [s]);

/** Der Automat als Graph: eine Kante je Paar von Zuständen, mit allen Zeichen als Beschriftung */
export function deaGraph(d: Dea, opt: { ohne?: readonly (readonly [string, string])[]; ohneEnden?: boolean; unterschrift?: string } = {}): Extract<Anzeige, { art: "graph" }> {
  const fehlt = (s: string, c: string) => (opt.ohne ?? []).some(([a, b]) => a === s && b === c);
  const knoten: GraphKnoten[] = d.zustaende.map((s) => ({
    id: s,
    text: s,
    x: d.lage[s].x,
    y: d.lage[s].y,
    form: "kreis" as const,
    ...(s === d.start ? { start: true } : {}),
    ...(!opt.ohneEnden && d.enden.includes(s) ? { ende: true } : {}),
  }));
  const kanten: GraphKante[] = [];
  for (const von of d.zustaende)
    for (const nach of d.zustaende) {
      const zeichen = d.alphabet.filter((c) => d.delta[von][c] === nach && !fehlt(von, c));
      if (zeichen.length === 0) continue;
      kanten.push({ von, nach, text: zeichen.join(", "), gerichtet: true, ...(von === nach ? { lage: d.schleife[von] } : {}) });
    }
  return { art: "graph", knoten, kanten, ...(opt.unterschrift ? { unterschrift: opt.unterschrift } : {}) };
}

/** Wörter eines Automaten, getrennt nach akzeptiert und abgelehnt */
function nachErgebnis(d: Dea, von: number, bis: number): { ja: string[]; nein: string[] } {
  const alle = woerterVonBis(d.alphabet, von, bis);
  return { ja: alle.filter((w) => deaAkzeptiert(d, w)), nein: alle.filter((w) => !deaAkzeptiert(d, w)) };
}

/** Alle Übergänge als [Zustand, Zeichen] */
const uebergaenge = (d: Dea): [string, string][] => d.zustaende.flatMap((s) => d.alphabet.map((c) => [s, c] as [string, string]));

/** Ändert ein Automat an einer Stelle seine Sprache? Vergleich bis Wortlänge 7 (ab einem Zeichen) */
const gleicheSprache = (a: Dea, b: Dea): boolean => unterscheidendesWort(a.alphabet, (w) => deaAkzeptiert(a, w), (w) => deaAkzeptiert(b, w)) === undefined;

function mitUebergang(d: Dea, von: string, c: string, nach: string): Dea {
  return { ...d, delta: { ...d.delta, [von]: { ...d.delta[von], [c]: nach } } };
}

// ---------------------------------------------------------------------------------------------------------------------
// q2-1-1 DEA lesen

const INFO_DEA: Info = {
  titel: "Aufbau eines DEA",
  absaetze: [
    "Ein deterministischer endlicher Automat (DEA) liest ein Wort Zeichen für Zeichen. Er hat endlich viele Zustände (die Kreise) und ein Alphabet (die erlaubten Zeichen).",
    "Der Startzustand hat einen Pfeil von außen. Endzustände haben einen doppelten Kreis. Die beschrifteten Pfeile sind die Übergänge: Liest der Automat in einem Zustand ein Zeichen, folgt er dem Pfeil mit diesem Zeichen.",
    "Zu jedem Zustand und jedem Zeichen gibt es genau einen Pfeil. Ein Wort wird akzeptiert, wenn der Automat nach dem letzten Zeichen in einem Endzustand steht.",
  ],
};

export const Q2_DEA_BESTANDTEILE_ID = "q2-dea-bestandteile";

/** S (Erarbeitung): Start, Endzustände, Zahl der Zustände oder Alphabet am Graphen ablesen */
export function q2DeaBestandteile(seed: number): AufgabeS {
  const z = zufall(seed);
  const d = zufallsDea(z, { mischen: true, passt: (x) => x.zustaende.length <= 4 });
  const variante = z.int(0, 3);
  const reiz = deaGraph(d);
  const n = d.zustaende.length;
  let auftrag: string;
  let optionen: Opt[];
  let tipps: [string, string, string];
  let erklaerung: string;
  if (variante === 0) {
    auftrag = "Welcher Zustand ist der Startzustand dieses Automaten?";
    optionen = d.zustaende.map((s) =>
      s === d.start
        ? ok(s)
        : nein(s, d.enden.includes(s) ? `${s} hat einen doppelten Kreis, ist also ein Endzustand. Der Startzustand hat den Pfeil von außen.` : `Auf ${s} zeigt kein Pfeil von außen. Der Startzustand trägt diesen Pfeil.`, "automat-start-falsch"),
    );
    tipps = [
      "Jeder DEA hat genau einen Startzustand. Er ist markiert.",
      "Suche einen Pfeil, der von außen kommt und an keinem anderen Zustand beginnt.",
      "Der Pfeil zeigt von links auf den Startzustand. Er hat keine Beschriftung.",
    ];
    erklaerung = `Der Pfeil von außen zeigt auf ${d.start}. Dort beginnt der Automat jedes Wort.`;
  } else if (variante === 1) {
    const viele = d.enden.length > 1;
    auftrag = viele ? "Welche Zustände sind Endzustände? Wähle alle." : "Welcher Zustand ist der Endzustand?";
    optionen = d.zustaende.map((s) => (d.enden.includes(s) ? ok(s) : nein(s, s === d.start ? `${s} ist der Startzustand und hat keinen doppelten Kreis. Er ist hier kein Endzustand.` : `${s} hat keinen doppelten Kreis, ist also kein Endzustand.`, "automat-ende-falsch")));
    tipps = [
      "Endzustände erkennst du an der Zeichnung des Kreises.",
      "Ein Endzustand hat einen doppelten Kreis, also einen Ring um den Kreis.",
      viele ? "Es gibt hier mehr als einen Zustand mit doppeltem Kreis." : "Es gibt hier genau einen Zustand mit doppeltem Kreis.",
    ];
    erklaerung = `Ein doppelter Kreis kennzeichnet einen Endzustand. Hier ${viele ? `sind es ${d.enden.join(" und ")}` : `ist es ${d.enden[0]}`}. Ob ein Wort akzeptiert wird, hängt vom Zustand am Ende ab.`;
  } else if (variante === 2) {
    auftrag = "Wie viele Zustände hat dieser Automat?";
    const zahlen = [n - 1, n, n + 1, n + 2].filter((m) => m >= 1);
    optionen = zahlen.map((m) => (m === n ? ok(`${m} Zustände`) : nein(`${m} Zustände`, m > n ? "Das sind zu viele. Ein Endzustand mit doppeltem Kreis ist trotzdem nur ein Zustand." : "Das sind zu wenige. Zähle alle Kreise, auch die mit doppeltem Rand.", "automat-zustandszahl")));
    tipps = [
      "Jeder Kreis ist ein Zustand.",
      "Auch der Startzustand und die Endzustände zählen mit.",
      "Ein doppelter Kreis ist ein einziger Zustand mit besonderem Rand.",
    ];
    erklaerung = `Der Automat hat ${n} Kreise, also ${n} Zustände: ${d.zustaende.join(", ")}.`;
  } else {
    auftrag = "Welches Alphabet liest dieser Automat?";
    const andere = ALPHABETE.filter((ab) => ab[0] !== d.alphabet[0]);
    optionen = [
      ok(alphabetText(d.alphabet)),
      nein(alphabetText(d.zustaende), "Das sind die Zustände. Das Alphabet besteht aus den Zeichen an den Pfeilen.", "automat-alphabet"),
      ...andere.map((ab) => nein(alphabetText(ab), "Diese Zeichen stehen an keinem Pfeil.", "automat-alphabet")),
    ];
    tipps = [
      "Das Alphabet sind die Zeichen, die der Automat lesen kann.",
      "Sieh dir die Beschriftungen der Pfeile an, nicht die Namen der Zustände.",
      "Jeder Zustand hat für jedes Zeichen des Alphabets genau einen Pfeil.",
    ];
    erklaerung = `An den Pfeilen stehen die Zeichen ${d.alphabet.join(" und ")}. Das Alphabet ist ${alphabetText(d.alphabet)}.`;
  }
  return {
    id: Q2_DEA_BESTANDTEILE_ID,
    seed,
    format: "S",
    ...kopf(ORT_DEA),
    titel: "Bestandteile eines DEA",
    auftrag,
    info: INFO_DEA,
    tipps,
    erklaerung,
    reiz,
    ...waehlen(z, optionen),
  };
}

export const Q2_DEA_ABLAUF_ID = "q2-dea-ablauf-ordnen";

/** O: Die Schritte, in denen ein DEA ein Wort mit zwei Zeichen liest */
export function q2DeaAblauf(seed: number): AufgabeO {
  const z = zufall(seed);
  const d = zufallsDea(z, { mischen: true, passt: (x) => x.zustaende.length <= 4 });
  const gewuenscht = z.next() < 0.5;
  const kandidaten = woerterVonBis(d.alphabet, 2, 2).filter((w) => deaAkzeptiert(d, w) === gewuenscht);
  const w = kandidaten.length > 0 ? z.pick(kandidaten) : z.pick(woerterVonBis(d.alphabet, 2, 2));
  const [s0, s1, s2] = deaLauf(d, w);
  const akz = d.enden.includes(s2);
  const schritte = [
    `Der Automat steht im Startzustand ${s0}.`,
    `Er liest ${w[0]} und geht von ${s0} nach ${s1}.`,
    `Er liest ${w[1]} und geht von ${s1} nach ${s2}.`,
    `Das Wort ist zu Ende. Der Automat steht in ${s2}.`,
    akz ? `${s2} ist ein Endzustand: Das Wort wird akzeptiert.` : `${s2} ist kein Endzustand: Das Wort wird abgelehnt.`,
  ];
  const ids = nichtSortiert(z, [0, 1, 2, 3, 4]);
  return {
    id: Q2_DEA_ABLAUF_ID,
    seed,
    format: "O",
    ...kopf(ORT_DEA),
    titel: "Ein Wort lesen",
    auftrag: `Der Automat liest das Wort ${w}. Bringe die Schritte in die richtige Reihenfolge.`,
    info: { titel: "Der Automat", absaetze: [`Dieser Automat liest Wörter über ${alphabetText(d.alphabet)}. Er startet in ${d.start}.`] },
    reiz: deaGraph(d),
    tipps: [
      "Überlege, womit ein Automat anfängt, bevor er das erste Zeichen liest.",
      "Die Zeichen werden von links nach rechts gelesen. Jedes Zeichen ist ein Schritt.",
      "Ob das Wort akzeptiert wird, steht erst fest, wenn alle Zeichen gelesen sind.",
    ],
    erklaerung: `Der Automat beginnt in ${s0}, liest ${w[0]} und ${w[1]} nacheinander und steht danach in ${s2}. ${akz ? "Das ist ein Endzustand" : "Das ist kein Endzustand"}, also wird ${w} ${akz ? "akzeptiert" : "abgelehnt"}.`,
    karten: ids.map((i) => ({ id: `k${i}`, anzeige: text(schritte[i]) })),
    loesung: [0, 1, 2, 3, 4].map((i) => `k${i}`),
    markeAnfang: "zuerst",
    markeEnde: "zuletzt",
    hinweis: "Achte darauf, in welchem Zustand der Automat nach jedem Zeichen steht.",
  };
}

export const Q2_DEA_TABELLE_ID = "q2-dea-tabelle-lesen";

/** K: Übergangstabelle aus dem Graphen ablesen */
export function q2DeaTabelle(seed: number): AufgabeK {
  const z = zufall(seed);
  const d = zufallsDea(z, { mischen: true, passt: (x) => x.zustaende.length <= 4 });
  const zellen = uebergaenge(d);
  const anzahl = Math.max(3, Math.ceil(zellen.length / 2));
  const eingabe = new Set(z.auswahl(zellen.map((_, i) => i), anzahl));
  const rolle = (s: string) => (s === d.start && d.enden.includes(s) ? " (Start, Ende)" : s === d.start ? " (Start)" : d.enden.includes(s) ? " (Ende)" : "");
  const zeilen: KZelle[][] = d.zustaende.map((s, r) => [
    `${s}${rolle(s)}`,
    ...d.alphabet.map((c, ci): KZelle => {
      const ziel = d.delta[s][c];
      return eingabe.has(r * d.alphabet.length + ci) ? { erwartet: zustandErwartet(ziel), platzhalter: "Zustand" } : ziel;
    }),
  ]);
  return {
    id: Q2_DEA_TABELLE_ID,
    seed,
    format: "K",
    ...kopf(ORT_DEA),
    titel: "Die Übergangstabelle",
    auftrag: "Lies die Übergänge im Graphen ab und fülle die leeren Zellen der Tabelle.",
    tipps: [
      "Jede Zeile gehört zu einem Zustand, jede Spalte zu einem Zeichen.",
      "Suche im Graphen den Pfeil, der vom Zustand der Zeile ausgeht und das Zeichen der Spalte trägt.",
      "Ein Pfeil, der zum selben Zustand zurückführt, ist eine Schleife.",
    ],
    erklaerung: `In der Zelle steht der Zustand, in dem der Automat landet, wenn er im Zustand der Zeile das Zeichen der Spalte liest. So beschreibt die Tabelle die Übergangsfunktion vollständig.`,
    reiz: deaGraph(d),
    kopf: ["Zustand", ...d.alphabet.map((c) => `liest ${c}`)],
    zeilen,
    unterschrift: "Übergangstabelle: Folgezustand",
    hinweis: "Folge dem Pfeil mit dem Zeichen aus dem Kopf der Spalte, ausgehend vom Zustand der Zeile.",
  };
}

export const Q2_DEA_WOERTER_ID = "q2-dea-akzeptierte-woerter";

/** S mit Kästchen: Welche Wörter akzeptiert der Automat? */
export function q2DeaAkzeptierteWoerter(seed: number): AufgabeS {
  const z = zufall(seed);
  const nJa = z.int(2, 3);
  const d = zufallsDea(z, {
    mischen: true,
    passt: (x) => {
      if (x.zustaende.length > 4) return false;
      const e = nachErgebnis(x, 2, 4);
      return e.ja.length >= nJa && e.nein.length >= 5 - nJa;
    },
  });
  const e = nachErgebnis(d, 2, 4);
  const ja = z.auswahl(e.ja, nJa);
  const nn = z.auswahl(e.nein, 5 - nJa);
  const optionen: Opt[] = [
    ...ja.map((w) => ok(w)),
    ...nn.map((w) => nein(w, `Das Wort ${w} endet im Zustand ${deaLauf(d, w).at(-1)}. Das ist kein Endzustand.`, "automat-kein-endzustand")),
  ];
  return {
    id: Q2_DEA_WOERTER_ID,
    seed,
    format: "S",
    ...kopf(ORT_DEA),
    titel: "Welche Wörter werden akzeptiert?",
    auftrag: "Welche dieser Wörter akzeptiert der Automat? Wähle alle.",
    tipps: [
      "Teste jedes Wort einzeln. Fange immer im Startzustand an.",
      "Notiere dir nach jedem Zeichen den Zustand. Am Ende zählt nur der letzte Zustand.",
      "Ein Wort wird akzeptiert, wenn der letzte Zustand einen doppelten Kreis hat. Es kann mehrere solche Wörter geben.",
    ],
    erklaerung: `Akzeptiert werden ${ja.map((w) => `${w} (endet in ${deaLauf(d, w).at(-1)})`).join(", ")}. Die anderen Wörter enden in einem Zustand ohne doppelten Kreis.`,
    reiz: deaGraph(d),
    ...waehlen(z, optionen),
  };
}

export const Q2_DEA_SPRACHE_ID = "q2-dea-sprache-beschreiben";

/** S: Welche Beschreibung passt zu den Wörtern, die der Automat akzeptiert? */
export function q2DeaSpracheBeschreiben(seed: number): AufgabeS {
  const z = zufall(seed);
  const d = zufallsDea(z, { passt: (x) => x.zustaende.length <= 4 });
  const falsche: Dea[] = [];
  for (let versuch = 0; versuch < 200 && falsche.length < 3; versuch++) {
    const c = zufallsDea(z, { alphabet: d.alphabet, passt: (x) => x.zustaende.length <= 4 });
    if (c.sprache === d.sprache || falsche.some((f) => f.sprache === c.sprache)) continue;
    if (unterscheidendesWort(d.alphabet, d.gehoert, c.gehoert) === undefined) continue;
    falsche.push(c);
  }
  const optionen: Opt[] = [
    ok(d.sprache),
    ...falsche.map((c) => {
      const w = unterscheidendesWort(d.alphabet, d.gehoert, c.gehoert)!;
      return nein(
        c.sprache,
        d.gehoert(w) ? `Der Automat akzeptiert das Wort ${w}, aber es passt nicht zu dieser Beschreibung.` : `Das Wort ${w} passt zu dieser Beschreibung, wird vom Automaten aber nicht akzeptiert.`,
        "automat-sprache-falsch",
      );
    }),
  ];
  return {
    id: Q2_DEA_SPRACHE_ID,
    seed,
    format: "S",
    ...kopf(ORT_DEA),
    titel: "Welche Wörter akzeptiert er?",
    auftrag: "Welche Beschreibung passt genau zu den Wörtern, die dieser Automat akzeptiert?",
    tipps: [
      "Probiere kurze Wörter aus: Welche werden akzeptiert, welche nicht?",
      "Teste mit jeder Beschreibung ein Wort, das sie erlaubt, und ein Wort, das sie verbietet.",
      "Achte auf Wörter, bei denen sich zwei Beschreibungen unterscheiden. Der Automat akzeptiert nur zu einer davon passende Wörter.",
    ],
    erklaerung: `Der Automat akzeptiert genau die ${d.sprache}. Das siehst du, wenn du kurze Wörter durchspielst: Die akzeptierten Wörter passen zur Beschreibung, die abgelehnten nicht.`,
    reiz: deaGraph(d),
    ...waehlen(z, optionen),
  };
}

export const Q2_DEA_FEHLERZUSTAND_ID = "q2-dea-fehlerzustand";

/** S (Erarbeitung): Der Fehlerzustand, aus dem kein Endzustand mehr erreichbar ist */
export function q2DeaFehlerzustand(seed: number): AufgabeS {
  const z = zufall(seed);
  const d = zufallsDea(z, { mischen: true, passt: (x) => x.senke !== undefined && x.zustaende.length <= 4 });
  const senke = d.senke!;
  const optionen: Opt[] = d.zustaende.map((s) => {
    if (s === senke) return ok(s);
    const w = kuerzestesWort(d.alphabet, d.delta, s, (t) => d.enden.includes(t))!;
    return nein(
      s,
      w === "" ? `${s} ist selbst ein Endzustand. Hier ist das Wort noch gut.` : `Von ${s} führt das Wort ${w} noch in den Endzustand ${deaLauf({ ...d, start: s }, w).at(-1)}. Hier ist noch nicht alles verloren.`,
      "automat-fehlerzustand",
    );
  });
  return {
    id: Q2_DEA_FEHLERZUSTAND_ID,
    seed,
    format: "S",
    ...kopf(ORT_DEA),
    titel: "Der Fehlerzustand",
    auftrag: "In einem Zustand ist jedes Wort verloren. Welcher ist das?",
    info: {
      titel: "Fehlerzustand",
      absaetze: [
        "Manche Automaten haben einen Zustand, den der Automat nicht mehr verlässt: Alle Pfeile von dort führen wieder dorthin zurück. Das Wort kann dann nicht mehr akzeptiert werden.",
        "So heißt ein solcher Zustand Fehlerzustand. Er ist nie ein Endzustand. Oft heißt er qF.",
      ],
    },
    tipps: [
      "Gesucht ist ein Zustand, aus dem kein Weg mehr zu einem Endzustand führt.",
      "Sieh dir die Pfeile an, die von einem Zustand wegführen. Führt jeder Pfeil zurück zum selben Zustand?",
      "Der Fehlerzustand hat keinen doppelten Kreis und eine Schleife mit allen Zeichen des Alphabets.",
    ],
    erklaerung: `Aus ${senke} führen alle Pfeile zurück nach ${senke}. Wer dort steht, erreicht nie mehr einen Endzustand. Deshalb wird jedes Wort abgelehnt, sobald der Automat ${senke} betritt.`,
    reiz: deaGraph(d),
    ...waehlen(z, optionen),
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// q2-1-2 Zustandsfolgen

/** Zustandsfolge als Text: „q0 → q1 → q1“ */
const folgeText = (pfad: readonly string[]): string => pfad.join(" → ");

export const Q2_ZF_FOLGE_ID = "q2-zf-folge-eintragen";

/** K (Erarbeitung): Die Zustandsfolge eines Wortes in eine Tabelle eintragen */
export function q2ZfFolgeEintragen(seed: number): AufgabeK {
  const z = zufall(seed);
  const d = zufallsDea(z, { mischen: true, passt: (x) => x.zustaende.length <= 4 });
  const laenge = z.int(3, 5);
  const w = z.pick(woerterVonBis(d.alphabet, laenge, laenge));
  const pfad = deaLauf(d, w);
  const akz = d.enden.includes(pfad.at(-1)!);
  const zeilen: KZelle[][] = [
    ["0", "(Start)", d.start],
    ...[...w].map((c, i): KZelle[] => [String(i + 1), c, { erwartet: zustandErwartet(pfad[i + 1]), platzhalter: "Zustand" }]),
    ["Ende", "akzeptiert?", { erwartet: [akz ? "ja" : "nein"], platzhalter: "ja oder nein" }],
  ];
  return {
    id: Q2_ZF_FOLGE_ID,
    seed,
    format: "K",
    ...kopf(ORT_FOLGEN),
    titel: "Die Zustandsfolge eintragen",
    auftrag: `Der Automat liest das Wort ${w}. Trage den Zustand nach jedem Zeichen ein und sage, ob das Wort akzeptiert wird.`,
    info: {
      titel: "Zustandsfolge",
      absaetze: [
        "Beim Lesen eines Wortes wechselt der Automat bei jedem Zeichen den Zustand. Die Zustände nacheinander ergeben die Zustandsfolge, zum Beispiel q0, q1, q1, q2.",
        "Zu einem Wort mit n Zeichen gehören n + 1 Zustände: der Startzustand und je einer nach jedem Zeichen. Am Ende zählt nur der letzte Zustand. Ist er ein Endzustand, wird das Wort akzeptiert.",
      ],
    },
    tipps: [
      "Die Zeile Schritt 0 zeigt, wo der Automat beginnt. Von dort liest er das erste Zeichen.",
      "Jede Zeile baut auf der Zeile darüber auf: Starte im Zustand von oben und folge dem Pfeil mit dem Zeichen der Zeile.",
      "Zum Schluss schaust du nur auf den letzten Zustand. Hat er einen doppelten Kreis?",
    ],
    erklaerung: `Die Zustandsfolge zu ${w} ist ${folgeText(pfad)}. Der letzte Zustand ist ${pfad.at(-1)}. ${akz ? "Er ist ein Endzustand, also wird das Wort akzeptiert." : "Er ist kein Endzustand, also wird das Wort abgelehnt."}`,
    reiz: deaGraph(d),
    kopf: ["Schritt", "Gelesenes Zeichen", "Zustand danach"],
    zeilen,
    hinweis: "Jede Zeile beginnt dort, wo die Zeile darüber geendet hat.",
  };
}

export const Q2_ZF_ENDE_ID = "q2-zf-endzustand";

/** S: In welchem Zustand steht der Automat nach dem Wort? */
export function q2ZfEndzustand(seed: number): AufgabeS {
  const z = zufall(seed);
  const d = zufallsDea(z, { mischen: true, passt: (x) => x.zustaende.length >= 3 && x.zustaende.length <= 4 });
  const laenge = z.int(5, 7);
  const w = z.pick(woerterVonBis(d.alphabet, laenge, laenge));
  const pfad = deaLauf(d, w);
  const ende = pfad.at(-1)!;
  const davor = pfad.at(-2)!;
  const optionen: Opt[] = d.zustaende.map((s) =>
    s === ende
      ? ok(s)
      : nein(
          s,
          s === davor
            ? `${s} ist der Zustand vor dem letzten Zeichen. Lies auch das letzte Zeichen.`
            : s === d.start
              ? `${s} ist der Startzustand. Dort beginnt der Automat, aber er bleibt nicht dort. Lies das Wort Zeichen für Zeichen.`
              : `Nach dem Wort ${w} endet der Automat nicht in ${s}. Gehe die Zustände noch einmal Schritt für Schritt durch.`,
          "automat-zustand-falsch",
        ),
  );
  return {
    id: Q2_ZF_ENDE_ID,
    seed,
    format: "S",
    ...kopf(ORT_FOLGEN),
    titel: "Wo endet der Automat?",
    auftrag: `Der Automat liest das Wort ${w}. In welchem Zustand steht er danach?`,
    tipps: [
      "Starte im Startzustand und lies das Wort von links nach rechts.",
      "Schreibe dir nach jedem Zeichen den Zustand auf, so verlierst du den Überblick nicht.",
      "Das Wort hat mehrere Zeichen. Der gesuchte Zustand ist der Zustand nach dem allerletzten Zeichen.",
    ],
    erklaerung: `Die Zustandsfolge ist ${folgeText(pfad)}. Nach dem letzten Zeichen steht der Automat in ${ende}.`,
    reiz: deaGraph(d),
    ...waehlen(z, optionen),
  };
}

/** Ein Wort aus `laenge` Zeichen, bei dem jeder Übergang (Zustand, Zeichen) nur einmal vorkommt; undefined, wenn es keines gibt */
function wortMitEinmaligenSchritten(z: Zufall, alphabet: readonly string[], start: string, delta: Dea["delta"], laenge: number): string | undefined {
  const treffer: string[] = [];
  const suche = (s: string, w: string, benutzt: Set<string>) => {
    if (w.length === laenge) return void treffer.push(w);
    for (const c of alphabet) {
      const schl = `${s}|${c}`;
      if (!benutzt.has(schl)) suche(delta[s][c], w + c, new Set([...benutzt, schl]));
    }
  };
  suche(start, "", new Set());
  return treffer.length ? z.pick(treffer) : undefined;
}

export const Q2_ZF_REIHENFOLGE_ID = "q2-zf-reihenfolge";

/** O: Die Übergänge in der Reihenfolge, in der der Automat sie benutzt */
export function q2ZfReihenfolge(seed: number): AufgabeO {
  const z = zufall(seed);
  for (;;) {
    const d = zufallsDea(z, { mischen: true, passt: (x) => x.zustaende.length >= 3 && x.zustaende.length <= 4 });
    const laenge = z.int(4, 5);
    const w = wortMitEinmaligenSchritten(z, d.alphabet, d.start, d.delta, laenge);
    if (w === undefined) continue;
    const pfad = deaLauf(d, w);
    const schritte = [...w].map((c, i) => `${pfad[i]}, ${c} → ${pfad[i + 1]}`);
    const ids = nichtSortiert(z, schritte.map((_, i) => i));
    return {
      id: Q2_ZF_REIHENFOLGE_ID,
      seed,
      format: "O",
      ...kopf(ORT_FOLGEN),
      titel: "Die Übergänge nacheinander",
      auftrag: `Der Automat liest ${w}. Bringe die Übergänge in die Reihenfolge, in der er sie benutzt.`,
      info: { titel: "Der Automat", absaetze: ["Eine Karte lautet zum Beispiel q0, a → q1. Sie bedeutet: Im Zustand q0 liest der Automat a und geht nach q1."] },
      reiz: deaGraph(d),
      tipps: [
        "Beginne mit dem Übergang, der im Startzustand anfängt und das erste Zeichen liest.",
        "Der Zielzustand eines Übergangs ist der Ausgangszustand des nächsten.",
        "Die Zeichen des Wortes geben die Reihenfolge vor: Der Übergang für das erste Zeichen kommt zuerst.",
      ],
      erklaerung: `Der Automat benutzt nacheinander ${schritte.join("; ")}. Die Zustandsfolge ist ${folgeText(pfad)}.`,
      karten: ids.map((i) => ({ id: `k${i}`, anzeige: text(schritte[i]) })),
      loesung: schritte.map((_, i) => `k${i}`),
      markeAnfang: "zuerst",
      markeEnde: "zuletzt",
      hinweis: "Zwei Übergänge folgen aufeinander, wenn der Zielzustand des ersten der Ausgangszustand des zweiten ist.",
    };
  }
}

export const Q2_ZF_WORT_ID = "q2-zf-wort-zur-folge";

/** S: Welches Wort erzeugt diese Zustandsfolge? */
export function q2ZfWortZurFolge(seed: number): AufgabeS {
  const z = zufall(seed);
  for (;;) {
    const d = zufallsDea(z, { mischen: true, passt: (x) => x.zustaende.length >= 3 && x.zustaende.length <= 4 });
    const laenge = z.int(3, 4);
    const alle = woerterVonBis(d.alphabet, laenge, laenge);
    const w = z.pick(alle);
    const pfad = deaLauf(d, w);
    const folge = pfad.join(",");
    // Falsche Wörter: andere Folge, möglichst erst spät abweichend
    const falsche = z.mischen(alle.filter((x) => deaLauf(d, x).join(",") !== folge));
    const nahe = falsche.filter((x) => deaLauf(d, x).slice(0, 2).join(",") === pfad.slice(0, 2).join(","));
    const gewaehlt = [...nahe.slice(0, 2), ...falsche.filter((x) => !nahe.slice(0, 2).includes(x))].slice(0, 3);
    if (gewaehlt.length < 3) continue;
    const optionen: Opt[] = [
      ok(w),
      ...gewaehlt.map((x) => {
        const p = deaLauf(d, x);
        const k = p.findIndex((s, i) => s !== pfad[i]);
        return nein(x, `Beim ${k}. Zeichen weicht ${x} ab: Es führt von ${p[k - 1]} nach ${p[k]}, die Folge verlangt aber den Zustand ${pfad[k]}.`, "automat-folge-falsch");
      }),
    ];
    return {
      id: Q2_ZF_WORT_ID,
      seed,
      format: "S",
      ...kopf(ORT_FOLGEN),
      titel: "Welches Wort passt zur Folge?",
      auftrag: `Der Automat durchläuft nacheinander die Zustände ${folgeText(pfad)}. Welches Wort hat er gelesen?`,
      tipps: [
        "Jeder Schritt der Zustandsfolge gehört zu genau einem Zeichen des Wortes.",
        "Suche für jeden Schritt den Pfeil, der die beiden Zustände verbindet, und lies sein Zeichen ab.",
        "Prüfe jedes Wort einzeln und vergleiche seine Zustandsfolge mit der gegebenen.",
      ],
      erklaerung: `Von ${pfad[0]} nach ${pfad[1]} führt ${w[0]}, und so geht es weiter. Das Wort ${w} ergibt genau die Zustandsfolge ${folgeText(pfad)}.`,
      reiz: deaGraph(d),
      ...waehlen(z, optionen),
    };
  }
}

export const Q2_ZF_KUERZESTES_ID = "q2-zf-kuerzestes-wort";

/** S: Wie lang ist das kürzeste akzeptierte Wort? */
export function q2ZfKuerzestes(seed: number): AufgabeS {
  const z = zufall(seed);
  const d = zufallsDea(z, {
    mischen: true,
    passt: (x) => {
      const k = kuerzestesWort(x.alphabet, x.delta, x.start, (s) => x.enden.includes(s));
      return k !== undefined && k.length >= 1 && k.length <= 4 && x.zustaende.length <= 4;
    },
  });
  const kurz = kuerzestesWort(d.alphabet, d.delta, d.start, (s) => d.enden.includes(s))!;
  const l = kurz.length;
  const optionen: Opt[] = [l - 1, l, l + 1, l + 2].map((m) => {
    const t = m === 1 ? "1 Zeichen" : `${m} Zeichen`;
    if (m === l) return ok(t);
    return nein(
      t,
      m === 0
        ? "Das leere Wort hat kein Zeichen. Der Startzustand ist hier kein Endzustand, also wird es nicht akzeptiert."
        : m < l
          ? `Mit nur ${m} Zeichen erreicht der Automat noch keinen Endzustand.`
          : "Es gibt schon ein kürzeres Wort, das akzeptiert wird.",
      "automat-kuerzestes-wort",
    );
  });
  return {
    id: Q2_ZF_KUERZESTES_ID,
    seed,
    format: "S",
    ...kopf(ORT_FOLGEN),
    titel: "Das kürzeste Wort",
    auftrag: "Wie viele Zeichen hat das kürzeste Wort, das der Automat akzeptiert?",
    tipps: [
      "Suche den kürzesten Weg vom Startzustand zu einem Endzustand.",
      "Jeder Pfeil auf diesem Weg liest genau ein Zeichen. Zähle die Pfeile.",
      "Schleifen machen den Weg nur länger. Prüfe, ob es einen kürzeren Weg gibt.",
    ],
    erklaerung: `Der kürzeste Weg vom Startzustand ${d.start} zu einem Endzustand hat ${l} ${l === 1 ? "Pfeil" : "Pfeile"}. Ein Beispiel ist das Wort ${kurz}, seine Zustandsfolge ist ${folgeText(deaLauf(d, kurz))}.`,
    reiz: deaGraph(d),
    ...waehlen(z, optionen),
  };
}

export const Q2_ZF_ABLEHNUNG_ID = "q2-zf-ablehnung-grund";

/** S: Warum wird ein Wort abgelehnt? */
export function q2ZfAblehnung(seed: number): AufgabeS {
  const z = zufall(seed);
  const d = zufallsDea(z, { mischen: true, passt: (x) => x.zustaende.length >= 3 && x.zustaende.length <= 4 });
  const nachE = nachErgebnis(d, 3, 5);
  const w = z.pick(nachE.nein);
  const ende = deaLauf(d, w).at(-1)!;
  const endzustand = z.pick(d.enden);
  const anderer = d.zustaende.filter((s) => s !== ende && !d.enden.includes(s));
  const falsche: Opt[] = [
    nein("Das Wort ist zu lang für den Automaten.", "Ein DEA kann Wörter jeder Länge lesen. Entscheidend ist der Zustand am Ende.", "automat-ablehnen-grund"),
    nein("Der Automat findet für ein Zeichen keinen Pfeil.", "In einem DEA gibt es zu jedem Zustand und jedem Zeichen genau einen Pfeil. Hängen bleibt er nie.", "automat-ablehnen-grund"),
    nein(`Der Automat endet im Endzustand ${endzustand}, lehnt das Wort aber trotzdem ab.`, "Wer nach dem letzten Zeichen in einem Endzustand steht, akzeptiert das Wort.", "automat-ablehnen-grund"),
    ...(anderer.length ? [nein(`Der Automat endet im Zustand ${z.pick(anderer)}, und der ist kein Endzustand.`, "Das Wort endet in einem anderen Zustand. Verfolge es noch einmal Schritt für Schritt.", "automat-zustand-falsch")] : []),
  ];
  const optionen: Opt[] = [ok(`Der Automat endet im Zustand ${ende}, und der ist kein Endzustand.`), ...z.auswahl(falsche, 3)];
  return {
    id: Q2_ZF_ABLEHNUNG_ID,
    seed,
    format: "S",
    ...kopf(ORT_FOLGEN),
    titel: "Warum wird das Wort abgelehnt?",
    auftrag: `Der Automat lehnt das Wort ${w} ab. Was ist der Grund?`,
    tipps: [
      "Überlege, wann ein DEA ein Wort akzeptiert und wann nicht.",
      "Verfolge das Wort Schritt für Schritt und achte auf den Zustand am Ende.",
      "Ein DEA kann nicht hängen bleiben, denn zu jedem Zustand und Zeichen gibt es einen Pfeil. Es zählt nur der letzte Zustand.",
    ],
    erklaerung: `Die Zustandsfolge zu ${w} ist ${folgeText(deaLauf(d, w))}. Der letzte Zustand ${ende} hat keinen doppelten Kreis. Ein Wort wird nur akzeptiert, wenn der Automat danach in einem Endzustand steht.`,
    reiz: deaGraph(d),
    ...waehlen(z, optionen),
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// q2-1-3 Automaten vervollständigen

export const Q2_AV_BAU_ID = "q2-av-bau-ordnen";

/** O (Erarbeitung): So entwickelst du einen Automaten */
export function q2AvBauOrdnen(seed: number): AufgabeO {
  const z = zufall(seed);
  const d = zufallsDea(z, { mischen: true, passt: (x) => x.zustaende.length <= 4 });
  const beispiel = z.pick(d.zustaende);
  const schritte = [
    `Überlege, was sich der Automat merken muss, um alle ${d.sprache} zu erkennen.`,
    `Lege für jede Merkinformation einen Zustand fest, zum Beispiel ${beispiel}: ${d.bedeutung[beispiel]}.`,
    "Entscheide, welche Zustände Endzustände sind und welcher der Startzustand ist.",
    "Zeichne von jedem Zustand für jedes Zeichen genau einen Pfeil zum passenden Folgezustand.",
    "Teste den Automaten mit Wörtern, die zur Sprache gehören, und mit Wörtern, die nicht dazugehören.",
  ];
  const ids = nichtSortiert(z, [0, 1, 2, 3, 4]);
  return {
    id: Q2_AV_BAU_ID,
    seed,
    format: "O",
    ...kopf(ORT_VERVOLLSTAENDIGEN),
    titel: "So entsteht ein Automat",
    auftrag: `Du sollst einen DEA für alle ${d.sprache} bauen. Bringe die Schritte in die richtige Reihenfolge.`,
    info: {
      titel: "Einen Automaten entwickeln",
      absaetze: [
        "Ein Automat hat kein Gedächtnis außer seinen Zuständen. Jeder Zustand steht für das, was sich der Automat über das bisher gelesene Wort merken muss.",
        "Zuerst überlegst du, was das ist. Aus den Zuständen ergeben sich die Pfeile: Wohin führt jedes Zeichen? Im Unterricht zeichnest du solche Automaten in FLACI und testest sie dort mit Wörtern.",
      ],
    },
    tipps: [
      "Am Anfang steht eine Überlegung, noch keine Zeichnung.",
      "Die Pfeile kannst du erst zeichnen, wenn klar ist, welche Zustände es gibt und welche Endzustände sind.",
      "Getestet wird zuletzt, wenn der Automat fertig ist.",
    ],
    erklaerung: `Erst überlegst du, was sich der Automat merken muss, dann legst du die Zustände fest. Danach stehen Start und Endzustände fest, und du zeichnest für jedes Zeichen den passenden Pfeil. Am Schluss testest du den Automaten mit Wörtern.`,
    karten: ids.map((i) => ({ id: `k${i}`, anzeige: text(schritte[i]) })),
    loesung: [0, 1, 2, 3, 4].map((i) => `k${i}`),
    markeAnfang: "zuerst",
    markeEnde: "zuletzt",
    hinweis: "Zustände und ihre Bedeutung kommen vor den Pfeilen, das Testen kommt ganz zum Schluss.",
  };
}

export const Q2_AV_BEDEUTUNG_ID = "q2-av-zustand-bedeutung";

/** S: Was merkt sich ein Zustand? */
export function q2AvZustandBedeutung(seed: number): AufgabeS {
  const z = zufall(seed);
  const d = zufallsDea(z, { mischen: true, passt: (x) => x.zustaende.length <= 4 });
  const gefragt = z.pick(d.zustaende);
  const fremd: Opt[] = [
    nein("Der Automat beginnt hier jedes Wort von vorn.", "Ein Zustand beschreibt, was der Automat über das bisher gelesene Wort weiß. Neu beginnt er nie von allein.", "automat-bedeutung-falsch"),
    nein("Der Automat hat das Wort schon akzeptiert, egal was noch kommt.", "Ein Zustand sagt nur etwas über das bisher Gelesene. Akzeptiert wird erst am Ende des Wortes.", "automat-bedeutung-falsch"),
  ];
  const optionen: Opt[] = [
    ok(d.bedeutung[gefragt]),
    ...d.zustaende.filter((s) => s !== gefragt).map((s) => nein(d.bedeutung[s], `Das beschreibt den Zustand ${s}, nicht ${gefragt}.`, "automat-bedeutung-falsch")),
  ];
  while (optionen.length < 4) optionen.push(fremd[optionen.length - (d.zustaende.length)] ?? fremd[0]);
  return {
    id: Q2_AV_BEDEUTUNG_ID,
    seed,
    format: "S",
    ...kopf(ORT_VERVOLLSTAENDIGEN),
    titel: "Was merkt sich der Zustand?",
    auftrag: `Dieser Automat erkennt alle ${d.sprache}. Was bedeutet es, wenn er im Zustand ${gefragt} steht?`,
    tipps: [
      "Jeder Zustand fasst zusammen, was der Automat über das bisher gelesene Wort weiß.",
      `Suche ein kurzes Wort, nach dem der Automat in ${gefragt} steht, und sieh dir an, was es gemeinsam hat mit anderen solchen Wörtern.`,
      "Vergleiche die Zustände: Was unterscheidet sie? Das ist genau das, was sich der Automat merkt.",
    ],
    erklaerung: `Im Zustand ${gefragt} gilt: ${d.bedeutung[gefragt]}. Das Wort ${kuerzestesWort(d.alphabet, d.delta, d.start, (s) => s === gefragt) || "ohne Zeichen"} führt zum Beispiel dorthin.`,
    reiz: deaGraph(d),
    ...waehlen(z, optionen),
  };
}

export const Q2_AV_ENDZUSTAENDE_ID = "q2-av-endzustaende";

/** S (auch mehrere): Welche Zustände müssen Endzustände sein? */
export function q2AvEndzustaende(seed: number): AufgabeS {
  const z = zufall(seed);
  const d = zufallsDea(z, { mischen: true, passt: (x) => x.zustaende.length <= 4 });
  const optionen: Opt[] = d.zustaende.map((s) => {
    if (d.enden.includes(s)) return ok(s);
    const w = kuerzestesWort(d.alphabet, d.delta, d.start, (t) => t === s)!;
    return nein(s, `${w === "" ? "Das leere Wort" : `Das Wort ${w}`} endet in ${s}, gehört aber nicht zur Sprache. Dann darf ${s} kein Endzustand sein.`, "automat-endzustaende-falsch");
  });
  const viele = d.enden.length > 1;
  return {
    id: Q2_AV_ENDZUSTAENDE_ID,
    seed,
    format: "S",
    ...kopf(ORT_VERVOLLSTAENDIGEN),
    titel: "Endzustände festlegen",
    auftrag: `Der Automat soll alle ${d.sprache} akzeptieren. ${viele ? "Welche Zustände müssen Endzustände sein? Wähle alle." : "Welcher Zustand muss zum Endzustand werden?"}`,
    tipps: [
      "Ein Zustand ist ein Endzustand, wenn jedes Wort, das dort endet, zur Sprache gehört.",
      "Überlege zu jedem Zustand, was er sich merkt, und ob ein Wort mit dieser Eigenschaft akzeptiert werden soll.",
      "Teste mit einem kurzen Wort pro Zustand: Gehört es zur Sprache? Dann ist sein Endzustand ein Endzustand des Automaten.",
    ],
    erklaerung: `Ein Wort gehört zur Sprache, wenn der Automat danach in ${viele ? `${d.enden.join(" oder ")}` : d.enden[0]} steht. Deshalb ${viele ? "sind das die Endzustände" : "ist das der Endzustand"}. Alle anderen Zustände stehen für Wörter, die abgelehnt werden müssen.`,
    reiz: deaGraph(d, { ohneEnden: true }),
    ...waehlen(z, optionen),
  };
}

/** Ein Übergang, dessen Wegfall nur das richtige Ziel zur selben Sprache führt: die Optionen sind die Ziele, die nicht gleichwertig sind */
function kanteFehlt(z: Zufall, d: Dea): { von: string; zeichen: string; ziel: string; falsche: { ziel: string; wort: string }[] } | undefined {
  for (const [von, zeichen] of z.mischen(uebergaenge(d))) {
    const ziel = d.delta[von][zeichen];
    const falsche = d.zustaende
      .filter((t) => t !== ziel)
      .flatMap((t) => {
        const wort = unterscheidendesWort(d.alphabet, (w) => deaAkzeptiert(d, w), (w) => deaAkzeptiert(mitUebergang(d, von, zeichen, t), w));
        return wort === undefined ? [] : [{ ziel: t, wort }];
      });
    if (falsche.length >= Math.min(2, d.zustaende.length - 1)) return { von, zeichen, ziel, falsche };
  }
  return undefined;
}

export const Q2_AV_KANTE_ID = "q2-av-kante-waehlen";

/** S: Wohin führt die fehlende Kante? */
export function q2AvKanteWaehlen(seed: number): AufgabeS {
  const z = zufall(seed);
  for (;;) {
    const d = zufallsDea(z, { mischen: true, passt: (x) => x.zustaende.length <= 4 });
    const f = kanteFehlt(z, d);
    if (!f) continue;
    const optionen: Opt[] = [
      ok(`nach ${f.ziel}`),
      ...f.falsche.map((x) => {
        const wrongAkz = deaAkzeptiert(mitUebergang(d, f.von, f.zeichen, x.ziel), x.wort);
        return nein(
          `nach ${x.ziel}`,
          wrongAkz ? `Mit dieser Kante würde der Automat das Wort ${x.wort} akzeptieren, obwohl es nicht zur Sprache gehört.` : `Mit dieser Kante würde der Automat das Wort ${x.wort} ablehnen, obwohl es zur Sprache gehört.`,
          "automat-kante-falsch",
        );
      }),
    ];
    return {
      id: Q2_AV_KANTE_ID,
      seed,
      format: "S",
      ...kopf(ORT_VERVOLLSTAENDIGEN),
      titel: "Die fehlende Kante",
      auftrag: `Der Automat soll alle ${d.sprache} akzeptieren. Es fehlt die Kante von ${f.von} mit ${f.zeichen}. Wohin führt sie?`,
      tipps: [
        `Überlege, was ${f.von} sich merkt und was sich ändert, wenn danach ${f.zeichen} gelesen wird.`,
        `Denke dir ein Wort, das in ${f.von} ankommt und dann ${f.zeichen} liest. Soll es am Ende akzeptiert werden?`,
        "Probiere jedes mögliche Ziel mit einem Testwort aus und achte darauf, ob der Automat danach noch zur Sprache passt.",
      ],
      erklaerung: `Nach ${f.zeichen} muss der Automat in ${f.ziel} stehen, damit er sich das Richtige merkt: ${d.bedeutung[f.ziel]}. Mit jedem anderen Ziel würde mindestens ein Wort falsch behandelt.`,
      reiz: deaGraph(d, { ohne: [[f.von, f.zeichen]] }),
      ...waehlen(z, optionen),
    };
  }
}

export const Q2_AV_TABELLE_ID = "q2-av-kante-tabelle";

/** K: Fehlende Übergänge in der Tabelle ergänzen */
export function q2AvKanteTabelle(seed: number): AufgabeK {
  const z = zufall(seed);
  for (;;) {
    const d = zufallsDea(z, { mischen: true, passt: (x) => x.zustaende.length >= 3 && x.zustaende.length <= 4 });
    const alle = uebergaenge(d);
    const anzahl = z.int(2, 3);
    const fehlend = z.auswahl(alle, anzahl);
    // Die Ergänzung muss eindeutig sein: Nur die richtigen Ziele ergeben dieselbe Sprache
    let gleichwertig = 0;
    const kombis = (i: number, dd: Dea): void => {
      if (i === fehlend.length) {
        if (gleicheSprache(d, dd)) gleichwertig++;
        return;
      }
      for (const t of d.zustaende) kombis(i + 1, mitUebergang(dd, fehlend[i][0], fehlend[i][1], t));
    };
    kombis(0, d);
    if (gleichwertig !== 1) continue;
    const rolle = (s: string) => (s === d.start && d.enden.includes(s) ? " (Start, Ende)" : s === d.start ? " (Start)" : d.enden.includes(s) ? " (Ende)" : "");
    const istFehlend = (s: string, c: string) => fehlend.some(([a, b]) => a === s && b === c);
    const zeilen: KZelle[][] = d.zustaende.map((s) => [
      `${s}${rolle(s)}`,
      ...d.alphabet.map((c): KZelle => (istFehlend(s, c) ? { erwartet: zustandErwartet(d.delta[s][c]), platzhalter: "Zustand" } : d.delta[s][c])),
    ]);
    return {
      id: Q2_AV_TABELLE_ID,
      seed,
      format: "K",
      ...kopf(ORT_VERVOLLSTAENDIGEN),
      titel: "Fehlende Übergänge ergänzen",
      auftrag: `Der Automat soll alle ${d.sprache} akzeptieren. Im Graphen fehlen Pfeile. Ergänze sie in der Tabelle.`,
      tipps: [
        "Die Pfeile, die im Graphen fehlen, stehen in der Tabelle als leere Zellen.",
        "Überlege zu jedem Zustand, was er sich merkt. Dann siehst du, wohin ein Zeichen führen muss.",
        "Prüfe deine Ergänzung mit Testwörtern: Wird das Wort richtig akzeptiert oder abgelehnt?",
      ],
      erklaerung: fehlend.map(([s, c]) => `Von ${s} führt ${c} nach ${d.delta[s][c]}.`).join(" ") + " Nur so merkt sich der Automat überall das Richtige.",
      reiz: deaGraph(d, { ohne: fehlend }),
      kopf: ["Zustand", ...d.alphabet.map((c) => `liest ${c}`)],
      zeilen,
      unterschrift: "Übergangstabelle: Folgezustand",
      hinweis: "Jeder Zustand braucht für jedes Zeichen genau einen Pfeil. Überlege, was sich der Zustand merkt.",
    };
  }
}

/** Eine kleine Veränderung am Automaten: ein Pfeil führt woandershin oder ein Zustand wird Endzustand oder nicht */
function mutiere(z: Zufall, d: Dea): Dea | undefined {
  for (let i = 0; i < 40; i++) {
    let m: Dea;
    if (z.next() < 0.6) {
      const [von, c] = z.pick(uebergaenge(d));
      const ziel = z.pick(d.zustaende.filter((t) => t !== d.delta[von][c]));
      m = mitUebergang(d, von, c, ziel);
    } else {
      const s = z.pick(d.zustaende);
      m = { ...d, enden: d.enden.includes(s) ? d.enden.filter((t) => t !== s) : [...d.enden, s] };
    }
    if (m.enden.length > 0 && unterscheidendesWort(d.alphabet, (w) => deaAkzeptiert(d, w), (w) => deaAkzeptiert(m, w)) !== undefined) return m;
  }
  return undefined;
}

export const Q2_AV_WAEHLEN_ID = "q2-av-automat-waehlen";

/** S mit Graphen als Antworten: Welcher Automat passt zur Sprache? */
export function q2AvAutomatWaehlen(seed: number): AufgabeS {
  const z = zufall(seed);
  for (;;) {
    const d = zufallsDea(z, { passt: (x) => x.zustaende.length === 3 });
    const falsche: Dea[] = [];
    for (let i = 0; i < 20 && falsche.length < 2; i++) {
      const m = mutiere(z, d);
      if (!m || falsche.some((f) => unterscheidendesWort(d.alphabet, (w) => deaAkzeptiert(f, w), (w) => deaAkzeptiert(m, w)) === undefined)) continue;
      falsche.push(m);
    }
    if (falsche.length < 2) continue;
    const alle = z.mischen([{ dea: d, richtig: true }, ...falsche.map((dea) => ({ dea, richtig: false }))]);
    const buchstabe = (i: number) => "ABC"[i];
    const optionen = alle.map((a, i) => {
      const name = `Automat ${buchstabe(i)}`;
      const anzeige: Anzeige = deaGraph(a.dea, { unterschrift: name });
      if (a.richtig) return { id: `o${i}`, anzeige, text: name };
      const w = unterscheidendesWort(d.alphabet, d.gehoert, (x) => deaAkzeptiert(a.dea, x))!;
      return {
        id: `o${i}`,
        anzeige,
        text: name,
        hinweis: d.gehoert(w) ? `Dieser Automat lehnt das Wort ${w} ab, obwohl es zur Sprache gehört.` : `Dieser Automat akzeptiert das Wort ${w}, obwohl es nicht zur Sprache gehört.`,
        fehlercode: "automat-sprache-falsch",
      };
    });
    const richtigIndex = alle.findIndex((a) => a.richtig);
    return {
      id: Q2_AV_WAEHLEN_ID,
      seed,
      format: "S",
      ...kopf(ORT_VERVOLLSTAENDIGEN),
      titel: "Welcher Automat passt?",
      auftrag: `Welcher Automat akzeptiert genau die ${d.sprache}?`,
      tipps: [
        "Die drei Automaten sehen ähnlich aus. Sie unterscheiden sich in einem Pfeil oder in einem Endzustand.",
        "Suche ein Wort, das zur Sprache gehört, und prüfe, ob der Automat es akzeptiert. Suche auch ein Wort, das nicht dazugehört.",
        "Ein falscher Automat akzeptiert ein Wort zu viel oder lehnt eins ab. Finde ein Wort, bei dem sich die Automaten unterscheiden.",
      ],
      erklaerung: `Automat ${buchstabe(richtigIndex)} akzeptiert genau die ${d.sprache}. Bei den anderen gibt es mindestens ein Wort, das falsch behandelt wird.`,
      reiz: text(`Gesucht: ${d.sprache}`),
      ohneBuehne: true,
      optionen,
      richtig: `o${richtigIndex}`,
    };
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// q2-1-4 Mealy-Automaten

type Wort = readonly string[];

export interface Mealy {
  familie: string;
  eingabe: readonly string[];
  ausgabe: readonly string[];
  zustaende: readonly string[];
  start: string;
  delta: Readonly<Record<string, Readonly<Record<string, string>>>>;
  lambda: Readonly<Record<string, Readonly<Record<string, string>>>>;
  lage: Readonly<Record<string, Punkt>>;
  schleife: Readonly<Record<string, Lage>>;
  /** Ein Satz, was der Automat tut („Er gibt 1 aus, wenn …“) */
  beschreibung: string;
  /** Unabhängige Berechnung der Ausgabe aus der Eingabe (für Tests und falsche Beschreibungen) */
  funktion: (eingabe: Wort) => string[];
  form: "kreis" | "rechteck";
}

/** Der Lauf: Zustandsfolge und Ausgabefolge zu einer Eingabe */
export function mealyLauf(m: Mealy, wort: Wort, start = m.start): { zustaende: string[]; ausgabe: string[] } {
  const zustaende = [start];
  const ausgabe: string[] = [];
  for (const e of wort) {
    const s = zustaende[zustaende.length - 1];
    ausgabe.push(m.lambda[s][e]);
    zustaende.push(m.delta[s][e]);
  }
  return { zustaende, ausgabe };
}

/** Wörter über `symbole` mit genau `laenge` Zeichen, als Zeichenlisten */
function listenWoerter(symbole: readonly string[], laenge: number): string[][] {
  let aktuell: string[][] = [[]];
  for (let i = 0; i < laenge; i++) aktuell = aktuell.flatMap((w) => symbole.map((c) => [...w, c]));
  return aktuell;
}

/** Wort als Text: einzelne Zeichen zusammengeschrieben, sonst mit Kommas */
export const wortText = (w: Wort): string => (w.every((c) => [...c].length === 1) ? w.join("") : w.join(", "));

function baueMealy(f: Omit<Mealy, "delta" | "lambda" | "start" | "form"> & { schritt: (s: string, e: string) => [string, string]; form?: Mealy["form"] }): Mealy {
  const { schritt, form, ...rest } = f;
  const delta: Record<string, Record<string, string>> = {};
  const lambda: Record<string, Record<string, string>> = {};
  for (const s of f.zustaende) {
    delta[s] = {};
    lambda[s] = {};
    for (const e of f.eingabe) [delta[s][e], lambda[s][e]] = schritt(s, e);
  }
  return { ...rest, start: f.zustaende[0], delta, lambda, form: form ?? "kreis" };
}

const AUSGABE_01 = ["0", "1"] as const;
const MEALY_ZWEI: Record<string, Punkt> = { q0: { x: 100, y: 90 }, q1: { x: 340, y: 90 } };
const MEALY_DREI: Record<string, Punkt> = { q0: { x: 90, y: 190 }, q1: { x: 260, y: 60 }, q2: { x: 430, y: 190 } };

interface MealyFamilie {
  nur?: readonly string[];
  bauen: (z: Zufall, ab: readonly string[]) => Mealy;
}

const bitText = (b: boolean): string => (b ? "1" : "0");

/** Gibt 1 aus, wenn die letzten beiden Zeichen pq sind */
const mMuster: MealyFamilie = {
  bauen(z, ab) {
    const p = z.pick(ab);
    const q = z.pick(ab);
    return baueMealy({
      familie: "muster",
      eingabe: ab,
      ausgabe: AUSGABE_01,
      zustaende: namen(2),
      schritt: (s, c) => {
        const gelesen = s === "q1" ? p : "";
        return [namen(2)[musterZustand(p + q, gelesen + c, 1)], bitText(s === "q1" && c === q)];
      },
      lage: MEALY_ZWEI,
      schleife: oben(namen(2)),
      beschreibung: `Er gibt 1 aus, wenn die letzten beiden Eingabezeichen ${p}${q} sind, sonst 0`,
      funktion: (w) => w.map((c, i) => bitText(i >= 1 && w[i - 1] === p && c === q)),
    });
  },
};

/** Gibt bei jedem zweiten (dritten) Zeichen x eine 1 aus */
const mTeiler: MealyFamilie = {
  bauen(z, ab) {
    const x = z.pick(ab);
    const n = z.next() < 0.6 ? 2 : 3;
    const zn = namen(n);
    return baueMealy({
      familie: n === 2 ? "teiler-2" : "teiler-3",
      eingabe: ab,
      ausgabe: AUSGABE_01,
      zustaende: zn,
      schritt: (s, c) => {
        const i = Number(s[1]);
        if (c !== x) return [s, "0"];
        return i === n - 1 ? [zn[0], "1"] : [zn[i + 1], "0"];
      },
      lage: n === 2 ? MEALY_ZWEI : MEALY_DREI,
      schleife: n === 2 ? oben(zn) : DREIECK_SCHLEIFE,
      beschreibung: `Er gibt bei jedem ${n === 2 ? "zweiten" : "dritten"} ${x} eine 1 aus, sonst 0`,
      funktion: (w) => {
        let zaehler = 0;
        return w.map((c) => {
          if (c !== x) return "0";
          zaehler++;
          return bitText(zaehler % n === 0);
        });
      },
    });
  },
};

/** Gibt 1 aus, solange die Anzahl der x bisher ungerade ist */
const mParitaet: MealyFamilie = {
  bauen(z, ab) {
    const x = z.pick(ab);
    return baueMealy({
      familie: "paritaet",
      eingabe: ab,
      ausgabe: AUSGABE_01,
      zustaende: namen(2),
      schritt: (s, c) => {
        const gerade = s === "q0";
        const neuGerade = c === x ? !gerade : gerade;
        return [neuGerade ? "q0" : "q1", bitText(!neuGerade)];
      },
      lage: MEALY_ZWEI,
      schleife: oben(namen(2)),
      beschreibung: `Er gibt nach jedem Zeichen 1 aus, wenn bisher eine ungerade Anzahl ${x} gelesen wurde, sonst 0`,
      funktion: (w) => {
        let n = 0;
        return w.map((c) => {
          if (c === x) n++;
          return bitText(n % 2 === 1);
        });
      },
    });
  },
};

/** Gibt 1 aus, wenn sich das Zeichen gegenüber dem vorigen ändert */
const mAenderung: MealyFamilie = {
  bauen(_z, ab) {
    const [e0, e1] = ab;
    return baueMealy({
      familie: "aenderung",
      eingabe: ab,
      ausgabe: AUSGABE_01,
      zustaende: namen(2),
      schritt: (s, c) => {
        const davor = s === "q0" ? e0 : e1;
        return [c === e0 ? "q0" : "q1", bitText(c !== davor)];
      },
      lage: MEALY_ZWEI,
      schleife: oben(namen(2)),
      beschreibung: `Er gibt 1 aus, wenn das Zeichen anders ist als das davor, sonst 0 (vor dem ersten Zeichen gilt ${e0})`,
      funktion: (w) => w.map((c, i) => bitText(c !== (i === 0 ? e0 : w[i - 1]))),
    });
  },
};

/** Gibt das vorige Zeichen aus (als 0 oder 1) */
const mVerzoegerer: MealyFamilie = {
  bauen(_z, ab) {
    const [e0, e1] = ab;
    return baueMealy({
      familie: "verzoegerer",
      eingabe: ab,
      ausgabe: AUSGABE_01,
      zustaende: namen(2),
      schritt: (s, c) => [c === e0 ? "q0" : "q1", s === "q0" ? "0" : "1"],
      lage: MEALY_ZWEI,
      schleife: oben(namen(2)),
      beschreibung: e0 === "0" ? "Er gibt das vorige Eingabezeichen aus (am Anfang 0)" : `Er gibt das vorige Eingabezeichen aus, ${e0} als 0 und ${e1} als 1 (am Anfang 0)`,
      funktion: (w) => w.map((_, i) => (i === 0 ? "0" : w[i - 1] === e0 ? "0" : "1")),
    });
  },
};

/** Addiert 1 zu einer Binärzahl, niedrigstes Bit zuerst */
const mPlusEins: MealyFamilie = {
  nur: ["0", "1"],
  bauen(_z, ab) {
    return baueMealy({
      familie: "plus-eins",
      eingabe: ab,
      ausgabe: AUSGABE_01,
      zustaende: namen(2),
      // q0: Übertrag offen (Start), q1: kein Übertrag mehr
      schritt: (s, c) => (s === "q0" ? (c === "0" ? ["q1", "1"] : ["q0", "0"]) : ["q1", c]),
      lage: MEALY_ZWEI,
      schleife: oben(namen(2)),
      beschreibung: "Er addiert 1 zu einer Binärzahl, die mit dem niedrigsten Bit zuerst eingegeben wird",
      funktion: (w) => {
        let uebertrag = 1;
        return w.map((c) => {
          const summe = Number(c) + uebertrag;
          uebertrag = summe > 1 ? 1 : 0;
          return String(summe % 2);
        });
      },
    });
  },
};

/** Kehrt jedes Bit um (ein Zustand) */
const mInvers: MealyFamilie = {
  nur: ["0", "1"],
  bauen(_z, ab) {
    return baueMealy({
      familie: "invers",
      eingabe: ab,
      ausgabe: AUSGABE_01,
      zustaende: ["q0"],
      schritt: (_s, c) => ["q0", c === "0" ? "1" : "0"],
      lage: { q0: { x: 100, y: 90 } },
      schleife: { q0: "oben" },
      beschreibung: "Er gibt jedes Bit umgekehrt aus",
      funktion: (w) => w.map((c) => (c === "0" ? "1" : "0")),
    });
  },
};

const MEALY_FAMILIEN: readonly MealyFamilie[] = [mMuster, mMuster, mMuster, mTeiler, mTeiler, mParitaet, mParitaet, mAenderung, mVerzoegerer, mPlusEins, mInvers];

function mealyUmbenennen(m: Mealy, z: Zufall): Mealy {
  const nummeriert = m.zustaende.filter((s) => /^q\d+$/.test(s));
  const neu = z.mischen(nummeriert);
  const abb = (s: string): string => {
    const i = nummeriert.indexOf(s);
    return i < 0 ? s : neu[i];
  };
  const schluessel = <T,>(r: Readonly<Record<string, T>>, f: (v: T) => T = (v) => v): Record<string, T> => Object.fromEntries(Object.entries(r).map(([k, v]) => [abb(k), f(v)]));
  return {
    ...m,
    zustaende: m.zustaende.map(abb).sort(nachName),
    start: abb(m.start),
    delta: schluessel(m.delta, (r) => Object.fromEntries(Object.entries(r).map(([c, t]) => [c, abb(t)]))),
    lambda: schluessel(m.lambda),
    lage: schluessel(m.lage),
    schleife: schluessel(m.schleife),
  };
}

/** Ein zufälliger kleiner Mealy-Automat mit Eingabe aus {a, b}, {0, 1} oder {x, y} und Ausgabe aus {0, 1} */
export function zufallsMealy(z: Zufall, opt: { eingabe?: readonly string[]; passt?: (m: Mealy) => boolean; mischen?: boolean } = {}): Mealy {
  for (let versuch = 0; versuch < 400; versuch++) {
    const ab = opt.eingabe ?? z.pick(ALPHABETE);
    const geeignet = MEALY_FAMILIEN.filter((f) => !f.nur || (f.nur[0] === ab[0] && f.nur[1] === ab[1]));
    let m = z.pick(geeignet).bauen(z, ab);
    if (opt.mischen) m = mealyUmbenennen(m, z);
    if (!opt.passt || opt.passt(m)) return m;
  }
  throw new Error("Kein passender Mealy-Automat gefunden");
}

/** Der Mealy-Automat als Graph; an jedem Pfeil steht Eingabe/Ausgabe, mehrere Paare durch Kommas getrennt */
export function mealyGraph(m: Mealy, unterschrift?: string): Extract<Anzeige, { art: "graph" }> {
  const knoten: GraphKnoten[] = m.zustaende.map((s) => ({ id: s, text: s, x: m.lage[s].x, y: m.lage[s].y, form: m.form, ...(s === m.start ? { start: true } : {}) }));
  const kanten: GraphKante[] = [];
  for (const von of m.zustaende)
    for (const nach of m.zustaende) {
      const paare = m.eingabe.filter((e) => m.delta[von][e] === nach).map((e) => `${e}/${m.lambda[von][e]}`);
      if (paare.length === 0) continue;
      kanten.push({ von, nach, text: paare.join(", "), gerichtet: true, ...(von === nach ? { lage: m.schleife[von] } : {}) });
    }
  return { art: "graph", knoten, kanten, ...(unterschrift ? { unterschrift } : {}) };
}

const mealyUebergaenge = (m: Mealy): [string, string][] => m.zustaende.flatMap((s) => m.eingabe.map((e) => [s, e] as [string, string]));

// --- Alltagsautomaten

const GETRAENKE = ["Wasser", "Saft", "Tee"] as const;
const MUENZEN = ["Münze", "Chip", "Karte"] as const;

/** Drehkreuz, Getränkeautomat oder Codeschloss als Mealy-Automat; Eingaben und Ausgaben sind Wörter */
function alltagsMealy(z: Zufall): { m: Mealy; name: string; erklaert: string } {
  const art = z.pick(["drehkreuz", "getraenk", "schloss"] as const);
  if (art === "drehkreuz") {
    const muenze = z.pick(MUENZEN);
    const m = baueMealy({
      familie: "drehkreuz",
      eingabe: [muenze, "Schub"],
      ausgabe: ["rot", "grün"],
      zustaende: ["gesperrt", "frei"],
      schritt: (s, e) => (s === "gesperrt" ? (e === "Schub" ? ["gesperrt", "rot"] : ["frei", "grün"]) : e === "Schub" ? ["gesperrt", "grün"] : ["frei", "grün"]),
      lage: { gesperrt: { x: 100, y: 80 }, frei: { x: 380, y: 80 } },
      schleife: { gesperrt: "oben", frei: "oben" },
      beschreibung: "Drehkreuz",
      funktion: () => [],
      form: "rechteck",
    });
    return { m, name: "Drehkreuz", erklaert: `Das Drehkreuz ist anfangs gesperrt. Nach ${muenze} ist es frei, und die Lampe zeigt grün. Beim Schub geht jemand durch, danach ist es wieder gesperrt.` };
  }
  if (art === "getraenk") {
    const g = z.pick(GETRAENKE);
    const m = baueMealy({
      familie: "getraenkeautomat",
      eingabe: ["Münze", "Taste"],
      ausgabe: ["nichts", g],
      zustaende: ["0 €", "1 €", "2 €"],
      schritt: (s, e) => {
        const i = Number(s[0]);
        if (e === "Münze") return [["0 €", "1 €", "2 €"][Math.min(i + 1, 2)], "nichts"];
        return i === 2 ? ["0 €", g] : [s, "nichts"];
      },
      lage: { "0 €": { x: 90, y: 190 }, "1 €": { x: 280, y: 60 }, "2 €": { x: 470, y: 190 } },
      schleife: { "0 €": "unten", "1 €": "oben", "2 €": "unten" },
      beschreibung: "Getränkeautomat",
      funktion: () => [],
      form: "rechteck",
    });
    return { m, name: "Getränkeautomat", erklaert: `Der Getränkeautomat kostet 2 € und sammelt Münzen. Die Zustände zeigen das Guthaben. Erst bei 2 € gibt die Taste ${g} aus.` };
  }
  const ziffern = z.mischen(["1", "2", "3"]);
  const [d1, d2] = ziffern;
  const m = baueMealy({
    familie: "codeschloss",
    eingabe: ["1", "2", "3"],
    ausgabe: ["zu", "auf"],
    zustaende: ["bereit", "halb"],
    schritt: (s, e) => (s === "bereit" ? (e === d1 ? ["halb", "zu"] : ["bereit", "zu"]) : e === d2 ? ["bereit", "auf"] : e === d1 ? ["halb", "zu"] : ["bereit", "zu"]),
    lage: { bereit: { x: 100, y: 80 }, halb: { x: 400, y: 80 } },
    schleife: { bereit: "oben", halb: "oben" },
    beschreibung: "Codeschloss",
    funktion: () => [],
    form: "rechteck",
  });
  return { m, name: "Codeschloss", erklaert: `Das Codeschloss öffnet sich, wenn nacheinander ${d1} und ${d2} eingegeben werden. Im Zustand halb wurde gerade ${d1} eingegeben.` };
}

const INFO_MEALY: Info = {
  titel: "Mealy-Automat",
  absaetze: [
    "Ein Mealy-Automat ist wie ein DEA aufgebaut, gibt aber bei jedem Schritt etwas aus. Er hat Zustände, einen Startzustand, ein Eingabealphabet und ein Ausgabealphabet. Endzustände hat er nicht.",
    "An jedem Pfeil steht e/a. Liest der Automat die Eingabe e, gibt er das Zeichen a aus und wechselt entlang des Pfeils in den nächsten Zustand.",
    "Ein Mealy-Automat akzeptiert nichts, sondern übersetzt ein Eingabewort Zeichen für Zeichen in ein Ausgabewort. Es entstehen genauso viele Ausgabezeichen wie Eingabezeichen.",
  ],
};

export const Q2_MEALY_BESTANDTEILE_ID = "q2-mealy-bestandteile";

/** S (Erarbeitung): Aufbau eines Mealy-Automaten lesen */
export function q2MealyBestandteile(seed: number): AufgabeS {
  const z = zufall(seed);
  const m = zufallsMealy(z, { mischen: true, passt: (x) => x.zustaende.length >= 2 && mealyUebergaenge(x).some(([s, e]) => e !== x.lambda[s][e]) });
  const variante = z.int(0, 3);
  const [s, e] = z.pick(mealyUebergaenge(m).filter(([s0, e0]) => e0 !== m.lambda[s0][e0]));
  const a = m.lambda[s][e];
  const t = m.delta[s][e];
  let auftrag: string;
  let optionen: Opt[];
  let tipps: [string, string, string];
  let erklaerung: string;
  if (variante === 0) {
    auftrag = `An einem Pfeil steht ${e}/${a}. Was bedeutet das?`;
    optionen = [
      ok(`Bei Eingabe ${e} gibt der Automat ${a} aus.`),
      nein(`Bei Eingabe ${a} gibt der Automat ${e} aus.`, "Vor dem Schrägstrich steht die Eingabe, dahinter die Ausgabe.", "mealy-ein-aus-verwechselt"),
      nein(`Der Automat liest erst ${e} und dann ${a}.`, "Der Schrägstrich trennt nicht zwei Eingaben. Hinter ihm steht, was der Automat ausgibt.", "mealy-ein-aus-verwechselt"),
      nein(`Der Automat akzeptiert das Wort ${e}${a}.`, "Ein Mealy-Automat akzeptiert keine Wörter. Er gibt bei jedem Schritt ein Zeichen aus.", "mealy-wie-dea"),
    ];
    tipps = ["Die Beschriftung hat zwei Teile, getrennt durch einen Schrägstrich.", "Der Automat liest etwas ein und gibt etwas aus. Welcher Teil gehört wozu?", "Vorn steht, was gelesen wird, hinten, was ausgegeben wird."];
    erklaerung = `Die Beschriftung e/a heißt: Bei der Eingabe e gibt der Automat a aus. Hier liest er ${e} und gibt ${a} aus.`;
  } else if (variante === 1) {
    auftrag = `Der Automat steht in ${s} und liest ${e}. Was gibt er aus?`;
    optionen = [
      ...m.ausgabe.map((o) => (o === a ? ok(`Er gibt ${o} aus.`) : nein(`Er gibt ${o} aus.`, `Suche den Pfeil, der in ${s} beginnt und ${e}/ trägt. Hinter dem Schrägstrich steht die Ausgabe.`, "mealy-ausgabe-falsch"))),
      nein("Er gibt nichts aus, er prüft nur, ob er akzeptiert.", "Ein Mealy-Automat gibt bei jedem Schritt etwas aus. Akzeptieren gibt es bei ihm nicht.", "mealy-wie-dea"),
    ];
    tipps = ["Suche zuerst den Zustand, in dem der Automat steht.", "Von dort gehen Pfeile weg. Einer trägt die Eingabe, die gelesen wird.", "Die Ausgabe steht auf diesem Pfeil hinter dem Schrägstrich."];
    erklaerung = `Im Zustand ${s} trägt der Pfeil für ${e} die Beschriftung ${e}/${a}. Der Automat gibt ${a} aus und wechselt nach ${t}.`;
  } else if (variante === 2) {
    auftrag = `Der Automat steht in ${s} und liest ${e}. In welchem Zustand steht er danach?`;
    optionen = m.zustaende.map((x) => (x === t ? ok(x) : nein(x, `Der Pfeil für ${e} in ${s} führt nicht nach ${x}. Folge dem Pfeil bis zu seiner Spitze.`, "mealy-zustand-falsch")));
    if (optionen.length < 3) optionen.push(nein("Er steht im Endzustand.", "Ein Mealy-Automat hat keine Endzustände.", "mealy-wie-dea"));
    tipps = ["Der Automat folgt genau einem Pfeil.", `Der Pfeil beginnt in ${s} und trägt als Eingabe ${e}.`, "Die Pfeilspitze zeigt auf den Zustand danach."];
    erklaerung = `Der Pfeil ${e}/${a} führt von ${s} nach ${t}. Danach steht der Automat in ${t}.`;
  } else {
    const n = z.int(3, 6);
    auftrag = `Der Automat liest ein Wort mit ${n} Zeichen. Wie viele Zeichen gibt er dabei aus?`;
    optionen = [n - 1, n, n + 1, 1].map((k) => (k === n ? ok(`${k}`) : nein(`${k}`, k === 1 ? "Er gibt bei jedem Schritt ein Zeichen aus, nicht nur am Ende." : "Pro gelesenem Zeichen entsteht genau ein Ausgabezeichen.", "mealy-ausgabe-falsch")));
    tipps = ["Überlege, wie viele Schritte der Automat macht.", "Bei jedem Schritt liest er ein Zeichen und gibt ein Zeichen aus.", "Die Zahl der Schritte ist die Länge des Eingabeworts."];
    erklaerung = `Der Automat macht ${n} Schritte und gibt bei jedem Schritt genau ein Zeichen aus. Das Ausgabewort ist also ${n} Zeichen lang.`;
  }
  return {
    id: Q2_MEALY_BESTANDTEILE_ID,
    seed,
    format: "S",
    ...kopf(ORT_MEALY),
    titel: "Aufbau eines Mealy-Automaten",
    auftrag,
    info: INFO_MEALY,
    tipps,
    erklaerung,
    reiz: mealyGraph(m),
    ...waehlen(z, optionen),
  };
}

export const Q2_MEALY_TABELLE_ID = "q2-mealy-tabelle";

/** K: Ausgabe und Zustand Schritt für Schritt eintragen */
export function q2MealyTabelle(seed: number): AufgabeK {
  const z = zufall(seed);
  const m = zufallsMealy(z, { mischen: true });
  const laenge = z.int(4, 5);
  const w = z.pick(listenWoerter(m.eingabe, laenge));
  const lauf = mealyLauf(m, w);
  const zeilen: KZelle[][] = [
    ["0", "(Start)", "", m.start],
    ...w.map((e, i): KZelle[] => [String(i + 1), e, { erwartet: [lauf.ausgabe[i]], platzhalter: "Ausgabe" }, { erwartet: zustandErwartet(lauf.zustaende[i + 1]), platzhalter: "Zustand" }]),
  ];
  return {
    id: Q2_MEALY_TABELLE_ID,
    seed,
    format: "K",
    ...kopf(ORT_MEALY),
    titel: "Ausgabe Schritt für Schritt",
    auftrag: `Der Automat liest das Wort ${wortText(w)}. Trage nach jedem Zeichen die Ausgabe und den neuen Zustand ein.`,
    tipps: [
      "Jede Zeile ist ein Schritt. Der Automat liest ein Zeichen, gibt etwas aus und wechselt den Zustand.",
      "Starte im Zustand der Zeile darüber und suche den Pfeil mit der Eingabe dieser Zeile.",
      "Auf dem Pfeil steht Eingabe/Ausgabe. Die Ausgabe schreibst du in die Spalte Ausgabe, die Pfeilspitze nennt den neuen Zustand.",
    ],
    erklaerung: `Das Eingabewort ${wortText(w)} erzeugt das Ausgabewort ${wortText(lauf.ausgabe)}. Die Zustände nacheinander sind ${folgeText(lauf.zustaende)}.`,
    reiz: mealyGraph(m),
    kopf: ["Schritt", "Eingabe", "Ausgabe", "Zustand danach"],
    zeilen,
    hinweis: "Jede Zeile beginnt in dem Zustand, in dem die Zeile darüber geendet hat.",
  };
}

export const Q2_MEALY_ORDNEN_ID = "q2-mealy-schritte-ordnen";

/** O: Die Schritte eines Mealy-Automaten in der Reihenfolge des Laufs */
export function q2MealySchritteOrdnen(seed: number): AufgabeO {
  const z = zufall(seed);
  for (;;) {
    const m = zufallsMealy(z, { mischen: true, passt: (x) => x.zustaende.length >= 2 });
    const laenge = z.int(3, 4);
    const kandidaten = listenWoerter(m.eingabe, laenge).filter((w) => {
      const lauf = mealyLauf(m, w);
      const schritte = w.map((e, i) => `${lauf.zustaende[i]}|${e}`);
      return new Set(schritte).size === schritte.length;
    });
    if (kandidaten.length === 0) continue;
    const w = z.pick(kandidaten);
    const lauf = mealyLauf(m, w);
    const schritte = w.map((e, i) => `${lauf.zustaende[i]}, ${e}/${lauf.ausgabe[i]} → ${lauf.zustaende[i + 1]}`);
    const ids = nichtSortiert(z, schritte.map((_, i) => i));
    return {
      id: Q2_MEALY_ORDNEN_ID,
      seed,
      format: "O",
      ...kopf(ORT_MEALY),
      titel: "Die Schritte nacheinander",
      auftrag: `Der Automat liest ${wortText(w)}. Bringe seine Schritte in die richtige Reihenfolge.`,
      info: { titel: "Der Automat", absaetze: ["Eine Karte lautet zum Beispiel q0, a/1 → q1. Sie bedeutet: Im Zustand q0 liest der Automat a, gibt 1 aus und geht nach q1."] },
      reiz: mealyGraph(m),
      tipps: [
        "Der erste Schritt beginnt im Startzustand und liest das erste Zeichen.",
        "Der neue Zustand eines Schritts ist der Ausgangszustand des nächsten.",
        "Die Eingaben der Karten ergeben, von oben nach unten gelesen, das Eingabewort.",
      ],
      erklaerung: `Die Schritte nacheinander:\n${schritte.join("; ")}\nDie Ausgabe ist ${wortText(lauf.ausgabe)}.`,
      karten: ids.map((i) => ({ id: `k${i}`, anzeige: text(schritte[i]) })),
      loesung: schritte.map((_, i) => `k${i}`),
      markeAnfang: "zuerst",
      markeEnde: "zuletzt",
      hinweis: "Zwei Schritte folgen aufeinander, wenn der neue Zustand des ersten der Ausgangszustand des zweiten ist.",
    };
  }
}

/** Falsche Ausgabewörter zu einem Lauf: je mit Art des Fehlers */
function falscheAusgaben(z: Zufall, m: Mealy, w: Wort): { wort: string[]; art: "start" | "zeichen" | "umgekehrt" }[] {
  const richtig = mealyLauf(m, w).ausgabe;
  const kandidaten: { wort: string[]; art: "start" | "zeichen" | "umgekehrt" }[] = [];
  for (const s of m.zustaende) if (s !== m.start) kandidaten.push({ wort: mealyLauf(m, w, s).ausgabe, art: "start" });
  kandidaten.push({ wort: [...richtig].reverse(), art: "umgekehrt" });
  const anderes = (o: string) => m.ausgabe.find((x) => x !== o)!;
  for (const i of z.mischen(richtig.map((_, k) => k))) kandidaten.push({ wort: richtig.map((o, k) => (k === i ? anderes(o) : o)), art: "zeichen" });
  const gesehen = new Set([richtig.join("|")]);
  return kandidaten.filter((k) => {
    const schl = k.wort.join("|");
    if (gesehen.has(schl)) return false;
    gesehen.add(schl);
    return true;
  });
}

/** Rückmeldung zu einer falschen Ausgabe: erste abweichende Stelle */
function ausgabeHinweis(m: Mealy, w: Wort, falsch: { wort: string[]; art: string }): { hinweis: string; fehlercode: string } {
  const lauf = mealyLauf(m, w);
  if (falsch.art === "start") return { hinweis: "Du bist in einem anderen Zustand gestartet. Der Automat beginnt im Startzustand mit dem Pfeil von außen.", fehlercode: "mealy-start-falsch" };
  const k = falsch.wort.findIndex((o, i) => o !== lauf.ausgabe[i]);
  return {
    hinweis: k === 0 ? `Schon das erste Zeichen stimmt nicht. Im Startzustand ${m.start} liest der Automat ${w[0]}.` : (k === 1 ? "Das erste Zeichen stimmt" : `Die ersten ${k} Zeichen stimmen`) + `, das ${k + 1}. nicht. Dort steht der Automat in ${lauf.zustaende[k]} und liest ${w[k]}.`,
    fehlercode: "mealy-ausgabe-falsch",
  };
}

export const Q2_MEALY_AUSGABE_ID = "q2-mealy-ausgabewort";

/** S: Welche Ausgabe entsteht bei dieser Eingabe? */
export function q2MealyAusgabewort(seed: number): AufgabeS {
  const z = zufall(seed);
  for (;;) {
  const m = zufallsMealy(z, { mischen: true });
  const laenge = z.int(4, 6);
  const w = z.pick(listenWoerter(m.eingabe, laenge));
  const lauf = mealyLauf(m, w);
  const falsche = falscheAusgaben(z, m, w);
  const gewaehlt = [...z.mischen(falsche.filter((f) => f.art === "start")).slice(0, 1), ...z.mischen(falsche.filter((f) => f.art !== "start"))].slice(0, 3);
  if (gewaehlt.length < 3) continue;
  const optionen: Opt[] = [ok(wortText(lauf.ausgabe)), ...gewaehlt.map((f) => nein(wortText(f.wort), ausgabeHinweis(m, w, f).hinweis, ausgabeHinweis(m, w, f).fehlercode))];
  return {
    id: Q2_MEALY_AUSGABE_ID,
    seed,
    format: "S",
    ...kopf(ORT_MEALY),
    titel: "Welche Ausgabe entsteht?",
    auftrag: `Der Automat liest das Eingabewort ${wortText(w)}. Welches Ausgabewort erzeugt er?`,
    tipps: [
      "Der Automat startet im Startzustand und gibt bei jedem Zeichen genau ein Zeichen aus.",
      "Folge dem Pfeil für jedes Eingabezeichen. Die Ausgabe steht hinter dem Schrägstrich.",
      "Schreibe dir Zustand und Ausgabe nach jedem Schritt auf. Das Ausgabewort ist so lang wie das Eingabewort.",
    ],
    erklaerung: `Die Zustände nacheinander sind ${folgeText(lauf.zustaende)}. Dabei entsteht die Ausgabe ${wortText(lauf.ausgabe)}.`,
    reiz: mealyGraph(m),
    ...waehlen(z, optionen),
  };
  }
}

export const Q2_MEALY_EINGABE_ID = "q2-mealy-eingabe-gesucht";

/** S: Welche Eingabe erzeugt diese Ausgabe? */
export function q2MealyEingabeGesucht(seed: number): AufgabeS {
  const z = zufall(seed);
  for (;;) {
    const m = zufallsMealy(z, { mischen: true });
    const laenge = z.int(4, 5);
    const alle = listenWoerter(m.eingabe, laenge);
    const w = z.pick(alle);
    const lauf = mealyLauf(m, w);
    const ziel = lauf.ausgabe.join("");
    // Genau eine Eingabe unter den Optionen darf diese Ausgabe erzeugen
    const falsche = z.mischen(alle.filter((x) => mealyLauf(m, x).ausgabe.join("") !== ziel));
    const nahe = falsche.filter((x) => x.filter((c, i) => c !== w[i]).length === 1);
    const gewaehlt = [...nahe.slice(0, 2), ...falsche.filter((x) => !nahe.slice(0, 2).includes(x))].slice(0, 3);
    if (gewaehlt.length < 3) continue;
    const optionen: Opt[] = [
      ok(wortText(w)),
      ...gewaehlt.map((x) => nein(wortText(x), `Diese Eingabe erzeugt die Ausgabe ${wortText(mealyLauf(m, x).ausgabe)}, nicht ${ziel}.`, "mealy-eingabe-falsch")),
    ];
    return {
      id: Q2_MEALY_EINGABE_ID,
      seed,
      format: "S",
      ...kopf(ORT_MEALY),
      titel: "Welche Eingabe war es?",
      auftrag: `Der Automat hat ${ziel} ausgegeben. Welches Eingabewort hat er gelesen?`,
      tipps: [
        "Du suchst die Eingabe, die zu dieser Ausgabe führt. Probiere die Antworten aus.",
        "Lass den Automaten jedes Eingabewort lesen und schreibe die Ausgabe auf. Vergleiche sie mit der gegebenen.",
        "Breche beim ersten Zeichen ab, das nicht passt. Dann ist die Eingabe falsch.",
      ],
      erklaerung: `Die Eingabe ${wortText(w)} führt durch die Zustände ${folgeText(lauf.zustaende)} und erzeugt die Ausgabe ${ziel}. Bei den drei anderen Antworten kommt etwas anderes heraus.`,
      reiz: mealyGraph(m),
      ...waehlen(z, optionen),
    };
  }
}

export const Q2_MEALY_ALLTAG_ID = "q2-mealy-alltag";

/** S: Ein Alltagsautomat (Drehkreuz, Getränkeautomat, Codeschloss) als Mealy-Automat */
export function q2MealyAlltag(seed: number): AufgabeS {
  const z = zufall(seed);
  for (;;) {
    const { m, name, erklaert } = alltagsMealy(z);
    const laenge = z.int(3, 5);
    // Die Ausgabe soll nicht immer gleich sein, sonst prüft die Aufgabe den Automaten nicht
    const moegliche = listenWoerter(m.eingabe, laenge).filter((x) => new Set(mealyLauf(m, x).ausgabe).size > 1);
    if (moegliche.length === 0) continue;
    const w = z.pick(moegliche);
    const lauf = mealyLauf(m, w);
    const falsche = falscheAusgaben(z, m, w);
    const gewaehlt = [...z.mischen(falsche.filter((f) => f.art === "start")).slice(0, 1), ...z.mischen(falsche.filter((f) => f.art !== "start"))].slice(0, 3);
    if (gewaehlt.length < 3) continue;
    const optionen: Opt[] = [ok(wortText(lauf.ausgabe)), ...gewaehlt.map((f) => nein(wortText(f.wort), ausgabeHinweis(m, w, f).hinweis, ausgabeHinweis(m, w, f).fehlercode))];
    return {
      id: Q2_MEALY_ALLTAG_ID,
      seed,
      format: "S",
      ...kopf(ORT_MEALY),
      titel: `Ein Alltagsautomat: ${name}`,
      auftrag: `${name} als Mealy-Automat. Du gibst nacheinander ein: ${wortText(w)}. Welche Ausgaben entstehen?`,
      tipps: [
        "Der Automat beginnt im Startzustand, den der Pfeil von außen markiert.",
        "Jede Eingabe löst einen Schritt aus: Du liest die Ausgabe auf dem Pfeil ab und wechselst in den nächsten Zustand.",
        "Schreibe Zustand und Ausgabe nach jedem Schritt auf. Die Ausgaben ergeben der Reihe nach die Antwort.",
      ],
      erklaerung: `${erklaert} Die Zustände nacheinander sind ${folgeText(lauf.zustaende)}. Die Ausgaben sind ${wortText(lauf.ausgabe)}.`,
      reiz: mealyGraph(m),
      ...waehlen(z, optionen),
    };
  }
}

export const Q2_MEALY_FUNKTION_ID = "q2-mealy-funktion";

/** S: Was macht dieser Mealy-Automat? */
export function q2MealyFunktion(seed: number): AufgabeS {
  const z = zufall(seed);
  const m = zufallsMealy(z);
  const woerter = [] as string[][];
  for (let l = 1; l <= 6; l++) woerter.push(...listenWoerter(m.eingabe, l));
  const falsche: Mealy[] = [];
  for (let i = 0; i < 80 && falsche.length < 3; i++) {
    const c = zufallsMealy(z, { eingabe: m.eingabe });
    if (c.beschreibung === m.beschreibung || falsche.some((f) => f.beschreibung === c.beschreibung)) continue;
    if (!woerter.some((w) => mealyLauf(m, w).ausgabe.join("") !== c.funktion(w).join(""))) continue;
    falsche.push(c);
  }
  const optionen: Opt[] = [
    ok(m.beschreibung),
    ...falsche.map((c) => {
      const w = woerter.find((x) => mealyLauf(m, x).ausgabe.join("") !== c.funktion(x).join(""))!;
      return nein(c.beschreibung, `Bei der Eingabe ${wortText(w)} gibt der Automat ${wortText(mealyLauf(m, w).ausgabe)} aus. Nach dieser Beschreibung müsste ${wortText(c.funktion(w))} herauskommen.`, "mealy-funktion-falsch");
    }),
  ];
  return {
    id: Q2_MEALY_FUNKTION_ID,
    seed,
    format: "S",
    ...kopf(ORT_MEALY),
    titel: "Was macht der Automat?",
    auftrag: "Welche Beschreibung passt zu diesem Mealy-Automaten?",
    tipps: [
      "Gib dem Automaten ein kurzes Eingabewort und schreibe die Ausgabe auf.",
      "Probiere mehrere Wörter. Achte darauf, wann der Automat 1 ausgibt und wann 0.",
      "Teste jede Beschreibung mit einem Wort, bei dem sie sich von den anderen unterscheidet.",
    ],
    erklaerung: `Der Automat tut Folgendes: ${m.beschreibung}. Das siehst du, wenn du ein paar Eingabewörter durchspielst.`,
    reiz: mealyGraph(m),
    ...waehlen(z, optionen),
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// q2-1-5 Grenzen endlicher Automaten

/** Zwei Zeichen in zufälliger Reihenfolge, aus {a, b}, {0, 1} oder {x, y} */
const paar = (z: Zufall): [string, string] => {
  const [p, q] = z.mischen(z.pick(ALPHABETE));
  return [p, q];
};

type GrenzArt = "anbn" | "klammern" | "gleich";

interface GrenzSprache {
  /** Beschreibung als Satzteil, nach „Zur Sprache gehören“ */
  beschreibung: string;
  gehoert: (w: string) => boolean;
  /** Warum ein Wort nicht dazugehört */
  grund: (w: string) => string;
  /** Warum kein DEA die Sprache erkennt */
  zaehlt: string;
  /** Die Zeichen der Wörter */
  alphabet: readonly string[];
}

const KLAMMERN: readonly (readonly [string, string])[] = [["(", ")"], ["[", "]"], ["{", "}"]];

/** Zählerstände eines Klammerwortes: auf = +1, zu = −1 */
function zaehlerstaende(w: string, auf: string): number[] {
  const stand: number[] = [];
  let n = 0;
  for (const c of w) {
    n += c === auf ? 1 : -1;
    stand.push(n);
  }
  return stand;
}

function grenzSprache(art: GrenzArt, x: string, y: string, klammer: readonly [string, string] = KLAMMERN[0]): GrenzSprache {
  if (art === "anbn")
    return {
      alphabet: [x, y],
      beschreibung: `alle Wörter aus n mal ${x}, gefolgt von n mal ${y}, mit n ≥ 1`,
      gehoert: (w) => {
        const n = zaehle(w, x);
        return n >= 1 && w === x.repeat(n) + y.repeat(n);
      },
      grund: (w) => {
        const nx = zaehle(w, x);
        const ny = zaehle(w, y);
        return nx !== ny ? `In ${w} gibt es ${nx} ${x} und ${ny} ${y}. Es müssen gleich viele sein.` : `Alle ${x} müssen vor allen ${y} stehen. In ${w} ist die Reihenfolge anders.`;
      },
      zaehlt: `Er müsste beliebig viele ${x} mitzählen, um danach genauso viele ${y} zuzulassen, hat aber nur endlich viele Zustände.`,
    };
  if (art === "klammern") {
    const [auf, zu] = klammer;
    return {
      alphabet: [auf, zu],
      beschreibung: `alle richtig geklammerten Wörter aus ${auf} und ${zu}, zum Beispiel ${auf}${auf}${zu}${auf}${zu}${zu}`,
      gehoert: (w) => {
        const s = zaehlerstaende(w, auf);
        return s.length > 0 && s.every((n) => n >= 0) && s[s.length - 1] === 0;
      },
      grund: (w) => {
        const s = zaehlerstaende(w, auf);
        const i = s.findIndex((n) => n < 0);
        if (i >= 0) return `In ${w} steht an der ${i + 1}. Stelle eine schließende Klammer, zu der keine öffnende gehört.`;
        const rest = s[s.length - 1];
        return `In ${w} ${rest === 1 ? "bleibt eine öffnende Klammer" : `bleiben ${rest} öffnende Klammern`} offen.`;
      },
      zaehlt: `Er müsste beliebig viele offene Klammern mitzählen, hat aber nur endlich viele Zustände.`,
    };
  }
  return {
    alphabet: [x, y],
    beschreibung: `alle Wörter mit genauso vielen ${x} wie ${y}`,
    gehoert: (w) => w.length > 0 && zaehle(w, x) === zaehle(w, y),
    grund: (w) => `In ${w} gibt es ${zaehle(w, x)} ${x} und ${zaehle(w, y)} ${y}, also nicht gleich viele.`,
    zaehlt: `Er müsste beliebig weit mitzählen, wie viele ${x} mehr oder weniger als ${y} vorkamen, hat aber nur endlich viele Zustände.`,
  };
}

/** Minimale Zahl von Zuständen eines vollständigen DEA (Zustände, die vom Start nicht erreichbar sind, zählen nicht) */
export function minimaleZustaende(alphabet: readonly string[], zustaende: readonly string[], start: string, delta: Readonly<Record<string, Readonly<Record<string, string>>>>, enden: readonly string[]): number {
  const erreicht = new Set([start]);
  for (const s of erreicht) for (const c of alphabet) erreicht.add(delta[s][c]);
  const alle = zustaende.filter((s) => erreicht.has(s));
  let klasse = new Map(alle.map((s) => [s, enden.includes(s) ? 1 : 0]));
  let anzahl = new Set(klasse.values()).size;
  for (;;) {
    const schluessel = new Map<string, number>();
    const neu = new Map<string, number>();
    for (const s of alle) {
      const k = `${klasse.get(s)}|${alphabet.map((c) => klasse.get(delta[s][c])).join(",")}`;
      if (!schluessel.has(k)) schluessel.set(k, schluessel.size);
      neu.set(s, schluessel.get(k)!);
    }
    if (schluessel.size === anzahl) return anzahl;
    anzahl = schluessel.size;
    klasse = neu;
  }
}

/** Zählautomat für „höchstens n“, „genau n“ oder „mindestens n“ Mal das Zeichen x; die Zustände heißen z0 bis zn und „zu viele“ */
export function zaehlAutomat(art: "hoechstens" | "genau" | "mindestens" | "tiefe", n: number, x: string, y: string) {
  const zustaende = [...Array.from({ length: n + 1 }, (_, i) => `z${i}`), ...(art === "mindestens" ? [] : ["viele"])];
  const delta: Record<string, Record<string, string>> = {};
  for (const s of zustaende) {
    delta[s] = {};
    const i = s === "viele" ? -1 : Number(s.slice(1));
    for (const c of [x, y]) {
      if (s === "viele") delta[s][c] = s;
      else if (art === "tiefe") {
        // x öffnet, y schließt; Tiefe höchstens n, nie unter 0
        delta[s][c] = c === x ? (i === n ? "viele" : `z${i + 1}`) : i === 0 ? "viele" : `z${i - 1}`;
      } else if (c !== x) delta[s][c] = s;
      else if (i === n) delta[s][c] = art === "mindestens" ? s : "viele";
      else delta[s][c] = `z${i + 1}`;
    }
  }
  const enden = art === "hoechstens" ? zustaende.filter((s) => s !== "viele") : art === "tiefe" ? ["z0"] : [`z${n}`];
  return { alphabet: [x, y], zustaende, start: "z0", delta, enden };
}

const INFO_GRENZEN: Info = {
  titel: "Grenzen endlicher Automaten",
  absaetze: [
    "Ein DEA hat nur endlich viele Zustände. Er merkt sich über das bisher gelesene Wort nur das, was in seinen Zuständen Platz hat, zum Beispiel ob eine Anzahl gerade ist oder wie die letzten Zeichen waren. Bis zu einer festen Grenze kann er auch zählen.",
    "Eine Sprache wie alle Wörter aus n mal a, gefolgt von n mal b, verlangt aber, dass er beliebig viele a mitzählt. Das kann kein DEA, egal wie viele Zustände er hat. Das Gleiche gilt für richtig geklammerte Ausdrücke, denn Klammern lassen sich beliebig tief verschachteln.",
  ],
};

interface SprachEintrag {
  text: string;
  hinweis: string;
}

export const Q2_GRENZEN_ERKENNBAR_ID = "q2-grenzen-erkennbar";

/** S (Erarbeitung): Welche Sprache kann kein DEA erkennen? */
export function q2GrenzenErkennbar(seed: number): AufgabeS {
  const z = zufall(seed);
  const [x, y] = paar(z);
  const nicht: readonly string[] = [
    `Wörter aus n mal ${x}, gefolgt von n mal ${y}`,
    `Wörter mit genauso vielen ${x} wie ${y}`,
    "richtig geklammerte Ausdrücke wie (()())",
    "Wörter, die vorwärts und rückwärts gleich gelesen werden",
  ];
  const erkennbar: readonly SprachEintrag[] = [
    { text: `Wörter mit einer geraden Anzahl ${x}`, hinweis: "Der Automat muss sich nur merken, ob die Anzahl bisher gerade oder ungerade ist. Zwei Zustände genügen." },
    { text: `Wörter, die auf ${x}${y} enden`, hinweis: "Es genügt, sich die letzten Zeichen zu merken. Dafür reichen drei Zustände." },
    { text: `Wörter mit mindestens drei ${x}`, hinweis: "Bis drei zählen geht mit vier Zuständen. Mehr muss der Automat nicht zählen." },
    { text: `Wörter, die mit ${x}${y} beginnen`, hinweis: "Nur der Anfang zählt. Ein Fehlerzustand fängt falsche Anfänge ab, danach ist alles egal." },
    { text: `Wörter, die ${x}${x} enthalten`, hinweis: "Der Automat merkt sich, ob zuletzt ein " + x + " kam und ob " + x + x + " schon vorkam. Drei Zustände genügen." },
    { text: "Wörter, deren Länge durch 3 teilbar ist", hinweis: "Der Automat zählt die Länge nur modulo 3. Drei Zustände genügen." },
    { text: `Wörter mit höchstens vier ${x}`, hinweis: "Bis vier zählen und danach einen Fehlerzustand: Das sind endlich viele Zustände." },
  ];
  const richtig = z.pick(nicht);
  const optionen: Opt[] = [ok(richtig), ...z.auswahl(erkennbar, 3).map((e) => nein(e.text, e.hinweis, "grenzen-regulaer-verwechselt"))];
  return {
    id: Q2_GRENZEN_ERKENNBAR_ID,
    seed,
    format: "S",
    ...kopf(ORT_GRENZEN),
    titel: "Welche Sprache geht nicht?",
    auftrag: "Für eine dieser Sprachen gibt es keinen DEA. Welche?",
    info: INFO_GRENZEN,
    tipps: [
      "Frage dich bei jeder Sprache: Was muss sich der Automat merken?",
      "Reichen dafür endlich viele Zustände, zum Beispiel gerade oder ungerade, oder muss er unbegrenzt zählen?",
      "Prüfe bei jeder Sprache, ob es eine feste Obergrenze gibt.",
    ],
    erklaerung: `Bei „${richtig}“ müsste der Automat unbegrenzt viel mitzählen oder sich merken. Mit endlich vielen Zuständen geht das nicht. Die anderen Sprachen kommen mit einer festen Zahl von Zuständen aus.`,
    reiz: text("Keine dieser Sprachen scheint schwer. Aber eine lässt sich nicht mit endlich vielen Zuständen erkennen."),
    ohneBuehne: true,
    ...waehlen(z, optionen),
  };
}

export const Q2_GRENZEN_WORT_ID = "q2-grenzen-wort-in-sprache";

/** S mit Kästchen: Welche Wörter gehören zu aⁿbⁿ, zu den Klammerausdrücken oder zur gleichen Anzahl? */
export function q2GrenzenWortInSprache(seed: number): AufgabeS {
  const z = zufall(seed);
  const art = z.pick(["anbn", "klammern", "gleich"] as const);
  const [x, y] = paar(z);
  const klammer = z.pick(KLAMMERN);
  const s = grenzSprache(art, x, y, klammer);
  const alle = woerterVonBis(s.alphabet, 2, 6);
  const ja = alle.filter(s.gehoert);
  const nn = alle.filter((w) => !s.gehoert(w));
  const nJa = z.int(2, 3);
  const mitJa = z.auswahl(ja, nJa);
  // Bei aⁿbⁿ kommen Wörter, die mit dem ersten Zeichen anfangen und beide Zeichen enthalten, zuerst in Frage
  const nahe = nn.filter((w) => (art === "anbn" ? zaehle(w, x) >= 1 && zaehle(w, y) >= 1 && w.startsWith(x) : true));
  // Bei aⁿbⁿ ist immer ein Wort mit gleicher Anzahl, aber falscher Reihenfolge dabei, damit beide Fehlerarten vorkommen
  const reihenfolge = art === "anbn" ? nn.filter((w) => zaehle(w, x) === zaehle(w, y) && zaehle(w, x) >= 1) : [];
  const vorab = reihenfolge.length > 0 ? [z.pick(reihenfolge)] : [];
  const rest = (nahe.length >= 5 - nJa ? nahe : nn).filter((w) => !vorab.includes(w));
  const nichtJa = [...vorab, ...z.auswahl(rest, 5 - nJa - vorab.length)];
  const optionen: Opt[] = [...mitJa.map((w) => ok(w)), ...nichtJa.map((w) => nein(w, s.grund(w), "grenzen-wort-falsch"))];
  return {
    id: Q2_GRENZEN_WORT_ID,
    seed,
    format: "S",
    ...kopf(ORT_GRENZEN),
    titel: "Welche Wörter gehören dazu?",
    auftrag: `Zur Sprache gehören ${s.beschreibung}. Welche Wörter gehören dazu? Wähle alle.`,
    tipps: [
      "Prüfe jedes Wort einzeln gegen die Beschreibung der Sprache.",
      art === "klammern" ? "Zähle mit: Jede öffnende Klammer erhöht den Zähler, jede schließende senkt ihn. Er darf nie unter 0 fallen." : "Zähle die beiden Zeichen und achte auf die Reihenfolge, falls die Beschreibung eine verlangt.",
      "Ein Wort gehört nur dazu, wenn es die Beschreibung ganz erfüllt. Es kann mehrere solche Wörter geben.",
    ],
    erklaerung: `Zur Sprache gehören ${mitJa.join(", ")}. ${art === "anbn" ? `Bei den anderen Wörtern stimmt die Anzahl nicht, oder die ${x} stehen nicht alle vor den ${y}.` : art === "klammern" ? "Bei den anderen Wörtern fällt der Zähler unter 0, oder er endet nicht bei 0." : `Bei den anderen Wörtern gibt es nicht gleich viele ${x} wie ${y}.`}`,
    reiz: text(s.beschreibung),
    ohneBuehne: true,
    ...waehlen(z, optionen),
  };
}

export const Q2_GRENZEN_ZAEHLER_ID = "q2-grenzen-zaehler";

/** K: Der Zähler, den ein DEA nicht hat, bei Klammerwörtern */
export function q2GrenzenZaehler(seed: number): AufgabeK {
  const z = zufall(seed);
  const [auf, zu] = z.pick(KLAMMERN);
  const s = grenzSprache("klammern", "a", "b", [auf, zu]);
  const laenge = z.int(5, 8);
  const alle = woerterVonBis([auf, zu], laenge, laenge);
  const ja = alle.filter(s.gehoert);
  const w = ja.length > 0 && z.next() < 0.5 ? z.pick(ja) : z.pick(alle);
  const stand = zaehlerstaende(w, auf);
  const zeilen: KZelle[][] = [
    ["0", "(Start)", "0"],
    ...[...w].map((c, i): KZelle[] => [String(i + 1), c, { erwartet: [String(stand[i])], platzhalter: "Zähler" }]),
    ["Ende", "richtig geklammert?", { erwartet: [s.gehoert(w) ? "ja" : "nein"], platzhalter: "ja oder nein" }],
  ];
  return {
    id: Q2_GRENZEN_ZAEHLER_ID,
    seed,
    format: "K",
    ...kopf(ORT_GRENZEN),
    titel: "Der Zähler",
    auftrag: `Ein Zähler liest ${w}. Bei ${auf} zählt er +1, bei ${zu} zählt er −1. Trage den Zählerstand ein und entscheide.`,
    info: {
      titel: "Zählen ohne Grenze",
      absaetze: [
        `Um Klammern zu prüfen, hilft ein Zähler: Jede öffnende Klammer erhöht ihn, jede schließende senkt ihn. Ein Klammerwort ist richtig, wenn der Zähler nie unter 0 fällt und am Ende 0 ist.`,
        "Ein Zähler kann beliebig hoch steigen. Ein DEA hat dafür nur endlich viele Zustände, er kann also nur bis zu einer festen Zahl zählen.",
      ],
    },
    tipps: [
      "Der Zähler startet bei 0. Jedes Zeichen verändert den Stand von der Zeile darüber.",
      `${auf} erhöht den Stand um 1, ${zu} senkt ihn um 1. Der Stand kann unter 0 fallen. Dann ist das Wort nicht richtig geklammert.`,
      "Zum Schluss prüfst du zwei Dinge: War der Zähler je kleiner als 0, und ist er am Ende 0?",
    ],
    erklaerung: `Die Zählerstände nacheinander sind ${["0", ...stand].join(", ")}. ${s.gehoert(w) ? "Der Zähler fällt nie unter 0 und endet bei 0, also ist das Wort richtig geklammert." : "Der Zähler fällt unter 0 oder endet nicht bei 0, also ist das Wort nicht richtig geklammert."}`,
    kopf: ["Schritt", "Zeichen", "Zählerstand"],
    zeilen,
    hinweis: "Rechne Zeile für Zeile weiter:\nneuer Stand = alter Stand + 1 oder − 1.",
  };
}

export const Q2_GRENZEN_WARUM_ID = "q2-grenzen-warum";

/** S: Warum kann kein DEA diese Sprache erkennen? */
export function q2GrenzenWarum(seed: number): AufgabeS {
  const z = zufall(seed);
  const art = z.pick(["anbn", "klammern", "gleich"] as const);
  const [x, y] = paar(z);
  const klammer = z.pick(KLAMMERN);
  const s = grenzSprache(art, x, y, klammer);
  const falsche: Opt[] = [
    nein("Ein DEA kann nur Wörter mit höchstens zwei Zeichen lesen.", "Ein DEA liest Wörter beliebiger Länge. An der Länge liegt es nicht.", "grenzen-begruendung-falsch"),
    nein("Ein DEA darf kein Zeichen mehr als einmal lesen.", "Ein DEA liest jedes Zeichen des Wortes, auch gleiche Zeichen mehrfach. Das ist nicht das Problem.", "grenzen-begruendung-falsch"),
    nein("Die Sprache hat zu viele Wörter, ein DEA kann nur endlich viele Wörter akzeptieren.", "Ein DEA kann auch unendlich viele Wörter akzeptieren, zum Beispiel alle Wörter mit gerader Anzahl eines Zeichens.", "grenzen-begruendung-falsch"),
    nein("Der DEA bräuchte dafür mehr als zwei Endzustände.", "Auf die Zahl der Endzustände kommt es nicht an. Es fehlt Platz zum Zählen.", "grenzen-begruendung-falsch"),
    nein("Ein DEA kann keine Reihenfolge von Zeichen erkennen.", "Reihenfolgen erkennt ein DEA, zum Beispiel Wörter, die auf ab enden.", "grenzen-begruendung-falsch"),
    nein("Der DEA müsste nur einen weiteren Zustand bekommen, dann ginge es.", "Zu jeder festen Zahl von Zuständen gibt es ein Wort, das mehr verlangt. Ein zusätzlicher Zustand hilft nicht.", "grenzen-begruendung-falsch"),
    nein("Ein DEA kann nicht erkennen, wann ein Wort zu Ende ist.", "Das Ende des Wortes ist kein Problem: Danach zählt der Zustand, in dem der Automat steht.", "grenzen-begruendung-falsch"),
  ];
  const optionen: Opt[] = [ok(s.zaehlt), ...z.auswahl(falsche, 3)];
  return {
    id: Q2_GRENZEN_WARUM_ID,
    seed,
    format: "S",
    ...kopf(ORT_GRENZEN),
    titel: "Warum geht es nicht?",
    auftrag: `Kein DEA erkennt ${s.beschreibung}. Was ist der Grund?`,
    tipps: [
      "Überlege, was sich der Automat über das gelesene Wort merken müsste.",
      "Lies jede Antwort einzeln und prüfe, ob sie wirklich erklärt, warum es bei dieser Sprache scheitert.",
      "Zu jeder falschen Antwort findest du ein Gegenbeispiel: etwas, das ein DEA doch kann.",
    ],
    erklaerung: `${s.zaehlt} Weil es für jede Zahl ein noch längeres Wort gibt, reicht keine feste Zahl von Zuständen aus.`,
    reiz: text(s.beschreibung),
    ohneBuehne: true,
    ...waehlen(z, optionen),
  };
}

export const Q2_GRENZEN_BEGRENZT_ID = "q2-grenzen-begrenzt";

/** S mit Kästchen: Mit fester Grenze geht es, ohne Grenze nicht */
export function q2GrenzenBegrenzt(seed: number): AufgabeS {
  const z = zufall(seed);
  const [x, y] = paar(z);
  const nMax = z.int(2, 4);
  const tiefe = z.int(2, 3);
  const erkennbar: string[] = [
    `Wörter aus n mal ${x}, gefolgt von n mal ${y}, nur für n ≤ ${nMax}`,
    `Wörter mit einer geraden Anzahl ${x}`,
    `Wörter, die auf ${x}${y} enden`,
    `Klammerausdrücke, die höchstens ${tiefe} Ebenen tief verschachtelt sind`,
    `Wörter mit höchstens ${nMax + 3} Zeichen`,
  ];
  const nicht: SprachEintrag[] = [
    { text: `Wörter aus n mal ${x}, gefolgt von n mal ${y}, für jedes n`, hinweis: "Hier gibt es keine Obergrenze für n. Der Automat müsste unbegrenzt zählen." },
    { text: "Klammerausdrücke mit beliebig tiefer Verschachtelung", hinweis: "Die Tiefe ist nicht begrenzt. Der Automat müsste unbegrenzt viele offene Klammern mitzählen." },
    { text: `Wörter mit genauso vielen ${x} wie ${y}`, hinweis: "Der Unterschied zwischen den Anzahlen kann beliebig groß werden. Dafür reichen endlich viele Zustände nicht." },
    { text: "Wörter, die vorwärts und rückwärts gleich gelesen werden", hinweis: "Der Automat müsste sich die ganze erste Hälfte merken, und die ist unbegrenzt lang." },
  ];
  const k = z.int(2, 3);
  const optionen: Opt[] = [...z.auswahl(erkennbar, k).map((t) => ok(t)), ...z.auswahl(nicht, 5 - k).map((e) => nein(e.text, e.hinweis, "grenzen-begrenzt"))];
  return {
    id: Q2_GRENZEN_BEGRENZT_ID,
    seed,
    format: "S",
    ...kopf(ORT_GRENZEN),
    titel: "Mit und ohne Grenze",
    auftrag: "Welche dieser Sprachen kann ein DEA erkennen? Wähle alle.",
    tipps: [
      "Ein DEA kann bis zu einer festen Zahl zählen, aber nicht unbegrenzt.",
      "Frage bei jeder Sprache: Gibt es eine feste Obergrenze, bis zu der der Automat sich etwas merken muss?",
      "Hat die Beschreibung eine Zahl als Grenze (zum Beispiel n ≤ 10 oder höchstens 7 Ebenen), reichen endlich viele Zustände.",
    ],
    erklaerung: "Mit einer festen Obergrenze braucht der Automat nur endlich viele Zustände, einen für jeden Zählerstand bis zur Grenze. Ohne Obergrenze müsste er unbegrenzt zählen, und das kann kein DEA.",
    reiz: text("Mit fester Grenze oder ohne?"),
    ohneBuehne: true,
    hinweis: "Es fehlt noch eine Sprache. Prüfe jede nicht gewählte Sprache: Gibt es dort eine feste Obergrenze?",
    ...waehlen(z, optionen),
  };
}

export const Q2_GRENZEN_ARGUMENT_ID = "q2-grenzen-argument";

/** O: Warum kein DEA aⁿbⁿ erkennt, in sinnvoller Reihenfolge */
export function q2GrenzenArgument(seed: number): AufgabeO {
  const z = zufall(seed);
  const [x, y] = paar(z);
  const k = z.int(2, 9);
  // Drei Sprachen mit demselben Beweis: n mal x und n mal y, n mal x und 2n mal y, gleich viele x und y
  const art = z.pick(["gleich-n", "doppelt", "gleich-viele"] as const);
  const sprache = art === "gleich-n" ? `alle Wörter aus n mal ${x}, gefolgt von n mal ${y}` : art === "doppelt" ? `alle Wörter aus n mal ${x}, gefolgt von 2n mal ${y}` : `alle Wörter mit genauso vielen ${x} wie ${y}`;
  const ende = art === "doppelt" ? `${y}^(2j)` : `${y}^j`;
  const schritte = [
    `Angenommen, ein DEA mit ${k} Zuständen erkennt ${sprache}.`,
    `Nach den ${k + 1} Wörtern ${x}^0 bis ${x}^${k} steht er jeweils in einem von nur ${k} Zuständen.`,
    `Also gibt es i < j, sodass er nach ${x}^i und nach ${x}^j im selben Zustand steht.`,
    `Er akzeptiert ${x}^j${ende}. Folgt ${ende} nach ${x}^i, steht er im selben Zustand wie nach ${x}^j und akzeptiert auch ${x}^i${ende}.`,
    `Das Wort ${x}^i${ende} mit i < j gehört aber nicht zur Sprache. Also gibt es keinen solchen DEA.`,
  ];
  const ids = nichtSortiert(z, [0, 1, 2, 3, 4]);
  return {
    id: Q2_GRENZEN_ARGUMENT_ID,
    seed,
    format: "O",
    ...kopf(ORT_GRENZEN),
    titel: "Der Beweis in fünf Schritten",
    auftrag: `Warum erkennt kein DEA ${sprache}? Bringe die Schritte der Begründung in die richtige Reihenfolge.`,
    tipps: [
      "Eine Begründung dieser Art beginnt mit einer Annahme, die am Ende zum Widerspruch führt.",
      "Zuerst muss klar sein, dass sich ein Zustand wiederholt. Erst danach kannst du sagen, was daraus folgt.",
      "Am Ende steht der Widerspruch: ein Wort, das der Automat akzeptiert, obwohl es nicht zur Sprache gehört.",
    ],
    erklaerung: `Hat ein DEA nur ${k} Zustände, steht er nach zwei verschiedenen Wörtern ${x}^i und ${x}^j (i < j) im selben Zustand. Dann kann er die Anzahlen i und j von ${x} nicht unterscheiden und akzeptiert ${x}^i${y}^j, obwohl dieses Wort nicht zur Sprache gehört.`,
    karten: ids.map((n) => ({ id: `k${n}`, anzeige: text(schritte[n]) })),
    loesung: [0, 1, 2, 3, 4].map((n) => `k${n}`),
    markeAnfang: "zuerst",
    markeEnde: "zuletzt",
    hinweis: "Die Annahme steht vorn und der Widerspruch hinten. Dazwischen steht, wie sich ein Zustand wiederholt und was daraus folgt.",
  };
}

export const Q2_GRENZEN_ZUSTAENDE_ID = "q2-grenzen-zustaende";

/** S: Wie viele Zustände braucht ein Zählautomat mindestens? */
export function q2GrenzenZustaende(seed: number): AufgabeS {
  const z = zufall(seed);
  const art = z.pick(["hoechstens", "genau", "mindestens", "tiefe"] as const);
  const [x, y] = art === "tiefe" ? z.pick(KLAMMERN) : paar(z);
  const n = z.int(2, 12);
  const a = zaehlAutomat(art, n, x, y);
  const richtig = minimaleZustaende(a.alphabet, a.zustaende, a.start, a.delta, a.enden);
  const bedingung = art === "hoechstens" ? `höchstens ${n}` : art === "genau" ? `genau ${n}` : `mindestens ${n}`;
  const optionen: Opt[] = [richtig - 2, richtig - 1, richtig, richtig + 1].map((m) => {
    if (m === richtig) return ok(`${m} Zustände`);
    let hinweis: string;
    if (m > richtig) hinweis = "Mit weniger Zuständen geht es schon. Mehr als ein Zustand je Zählerstand ist nicht nötig.";
    else if (m === richtig - 1)
      hinweis =
        art === "mindestens"
          ? `Die Zählerstände 0 bis ${n} sind ${n + 1} Zustände. Der Stand 0 gehört dazu.`
          : `Die Zählerstände 0 bis ${n} sind ${n + 1} Zustände. Es fehlt noch ein Zustand für „zu viele“.`;
    else hinweis = "Das sind zu wenige. Für jeden Zählerstand bis zur Grenze braucht der Automat einen eigenen Zustand.";
    return nein(`${m} Zustände`, hinweis, "grenzen-zustaende-falsch");
  });
  return {
    id: Q2_GRENZEN_ZUSTAENDE_ID,
    seed,
    format: "S",
    ...kopf(ORT_GRENZEN),
    titel: "Zählen kostet Zustände",
    auftrag: art === "tiefe" ? `Ein vollständiger DEA soll richtig geklammerte Wörter aus ${x} und ${y} mit höchstens ${n} Ebenen akzeptieren. Wie viele Zustände braucht er mindestens?` : `Ein vollständiger DEA über ${alphabetText([x, y])} soll genau die Wörter mit ${bedingung} ${x} akzeptieren. Wie viele Zustände braucht er mindestens?`,
    tipps: [
      art === "tiefe" ? `Der Automat muss mitzählen, wie viele Klammern gerade offen sind. Für jeden Stand braucht er einen Zustand.` : `Der Automat muss die ${x} zählen. Für jeden Zählerstand braucht er einen Zustand.`,
      "Welche Zählerstände können überhaupt vorkommen, und ab wann ist die Grenze erreicht?",
      art === "mindestens" ? "Überlege, was der Automat tun soll, wenn die Grenze erreicht ist und noch mehr Zeichen kommen." : "Überlege, was mit dem Wort geschieht, wenn die Grenze überschritten wird, und ob der Automat dafür etwas Eigenes braucht.",
    ],
    erklaerung:
      art === "mindestens"
        ? `Der Automat braucht einen Zustand für jeden Zählerstand von 0 bis ${n}. Das sind ${n + 1} Zustände. Der letzte steht für „${n} oder mehr“, mehr muss er nicht unterscheiden.`
        : `Der Automat braucht einen Zustand für jeden Zählerstand von 0 bis ${n}, das sind ${n + 1} Zustände, und einen Fehlerzustand für alles, was die Grenze überschreitet. Zusammen sind es ${richtig} Zustände. Je größer die Grenze, desto mehr Zustände: Ohne Grenze wären es unendlich viele.`,
    reiz: text(`${art === "tiefe" ? `Klammerwörter, Tiefe höchstens ${n}` : `Wörter mit ${bedingung} ${x}`}. Ein vollständiger DEA hat in jedem Zustand für jedes Zeichen genau einen Pfeil.`),
    ohneBuehne: true,
    ...waehlen(z, optionen),
  };
}

// ---------------------------------------------------------------------------------------------------------------------

export const Q2_1_EINTRAEGE: readonly Katalogeintrag[] = [
  // q2-1-1 DEA lesen
  eintrag(ORT_DEA, { id: Q2_DEA_BESTANDTEILE_ID, format: "S", titel: "Bestandteile eines DEA", generator: q2DeaBestandteile }),
  eintrag(ORT_DEA, { id: Q2_DEA_ABLAUF_ID, format: "O", titel: "Ein Wort lesen", generator: q2DeaAblauf }),
  eintrag(ORT_DEA, { id: Q2_DEA_WORT_ID, format: "S", titel: "Welches Wort wird akzeptiert?", generator: q2DeaWortAkzeptiert }),
  eintrag(ORT_DEA, { id: Q2_DEA_TABELLE_ID, format: "K", titel: "Die Übergangstabelle", generator: q2DeaTabelle }),
  eintrag(ORT_DEA, { id: Q2_DEA_WOERTER_ID, format: "S", titel: "Welche Wörter werden akzeptiert?", generator: q2DeaAkzeptierteWoerter }),
  eintrag(ORT_DEA, { id: Q2_DEA_SPRACHE_ID, format: "S", titel: "Welche Wörter akzeptiert er?", generator: q2DeaSpracheBeschreiben }),
  eintrag(ORT_DEA, { id: Q2_DEA_FEHLERZUSTAND_ID, format: "S", titel: "Der Fehlerzustand", generator: q2DeaFehlerzustand }),
  // q2-1-2 Zustandsfolgen
  eintrag(ORT_FOLGEN, { id: Q2_ZF_FOLGE_ID, format: "K", titel: "Die Zustandsfolge eintragen", generator: q2ZfFolgeEintragen }),
  eintrag(ORT_FOLGEN, { id: Q2_ZF_ENDE_ID, format: "S", titel: "Wo endet der Automat?", generator: q2ZfEndzustand }),
  eintrag(ORT_FOLGEN, { id: Q2_ZF_REIHENFOLGE_ID, format: "O", titel: "Die Übergänge nacheinander", generator: q2ZfReihenfolge }),
  eintrag(ORT_FOLGEN, { id: Q2_ZF_WORT_ID, format: "S", titel: "Welches Wort passt zur Folge?", generator: q2ZfWortZurFolge }),
  eintrag(ORT_FOLGEN, { id: Q2_ZF_KUERZESTES_ID, format: "S", titel: "Das kürzeste Wort", generator: q2ZfKuerzestes }),
  eintrag(ORT_FOLGEN, { id: Q2_ZF_ABLEHNUNG_ID, format: "S", titel: "Warum wird das Wort abgelehnt?", generator: q2ZfAblehnung }),
  // q2-1-3 Automaten vervollständigen
  eintrag(ORT_VERVOLLSTAENDIGEN, { id: Q2_AV_BAU_ID, format: "O", titel: "So entsteht ein Automat", generator: q2AvBauOrdnen }),
  eintrag(ORT_VERVOLLSTAENDIGEN, { id: Q2_AV_BEDEUTUNG_ID, format: "S", titel: "Was merkt sich der Zustand?", generator: q2AvZustandBedeutung }),
  eintrag(ORT_VERVOLLSTAENDIGEN, { id: Q2_AV_ENDZUSTAENDE_ID, format: "S", titel: "Endzustände festlegen", generator: q2AvEndzustaende }),
  eintrag(ORT_VERVOLLSTAENDIGEN, { id: Q2_AV_KANTE_ID, format: "S", titel: "Die fehlende Kante", generator: q2AvKanteWaehlen }),
  eintrag(ORT_VERVOLLSTAENDIGEN, { id: Q2_AV_TABELLE_ID, format: "K", titel: "Fehlende Übergänge ergänzen", generator: q2AvKanteTabelle }),
  eintrag(ORT_VERVOLLSTAENDIGEN, { id: Q2_AV_WAEHLEN_ID, format: "S", titel: "Welcher Automat passt?", generator: q2AvAutomatWaehlen }),
  // q2-1-4 Mealy-Automaten
  eintrag(ORT_MEALY, { id: Q2_MEALY_BESTANDTEILE_ID, format: "S", titel: "Aufbau eines Mealy-Automaten", generator: q2MealyBestandteile }),
  eintrag(ORT_MEALY, { id: Q2_MEALY_TABELLE_ID, format: "K", titel: "Ausgabe Schritt für Schritt", generator: q2MealyTabelle }),
  eintrag(ORT_MEALY, { id: Q2_MEALY_ORDNEN_ID, format: "O", titel: "Die Schritte nacheinander", generator: q2MealySchritteOrdnen }),
  eintrag(ORT_MEALY, { id: Q2_MEALY_AUSGABE_ID, format: "S", titel: "Welche Ausgabe entsteht?", generator: q2MealyAusgabewort }),
  eintrag(ORT_MEALY, { id: Q2_MEALY_EINGABE_ID, format: "S", titel: "Welche Eingabe war es?", generator: q2MealyEingabeGesucht }),
  eintrag(ORT_MEALY, { id: Q2_MEALY_ALLTAG_ID, format: "S", titel: "Ein Alltagsautomat", generator: q2MealyAlltag }),
  eintrag(ORT_MEALY, { id: Q2_MEALY_FUNKTION_ID, format: "S", titel: "Was macht der Automat?", generator: q2MealyFunktion }),
  // q2-1-5 Grenzen endlicher Automaten
  eintrag(ORT_GRENZEN, { id: Q2_GRENZEN_ERKENNBAR_ID, format: "S", titel: "Welche Sprache geht nicht?", generator: q2GrenzenErkennbar }),
  eintrag(ORT_GRENZEN, { id: Q2_GRENZEN_WORT_ID, format: "S", titel: "Welche Wörter gehören dazu?", generator: q2GrenzenWortInSprache }),
  eintrag(ORT_GRENZEN, { id: Q2_GRENZEN_ZAEHLER_ID, format: "K", titel: "Der Zähler", generator: q2GrenzenZaehler }),
  eintrag(ORT_GRENZEN, { id: Q2_GRENZEN_WARUM_ID, format: "S", titel: "Warum geht es nicht?", generator: q2GrenzenWarum }),
  eintrag(ORT_GRENZEN, { id: Q2_GRENZEN_BEGRENZT_ID, format: "S", titel: "Mit und ohne Grenze", generator: q2GrenzenBegrenzt }),
  eintrag(ORT_GRENZEN, { id: Q2_GRENZEN_ARGUMENT_ID, format: "O", titel: "Der Beweis in fünf Schritten", generator: q2GrenzenArgument }),
  eintrag(ORT_GRENZEN, { id: Q2_GRENZEN_ZUSTAENDE_ID, format: "S", titel: "Zählen kostet Zustände", generator: q2GrenzenZustaende }),
];
