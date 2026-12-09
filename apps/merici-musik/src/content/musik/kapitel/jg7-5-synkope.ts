/**
 * Jahrgang 7, Kapitel 5 „Synkope“ (Teilkapitel: keine Haltebögen, keine Überbindung über den Taktstrich, keine Triolen).
 * Nur 2/4, 3/4 und 4/4. Eine Definition in Tipps und Erklärung, passend zu `hatSynkope`: Eine Synkope entsteht, wenn eine Note
 * auf einer schwächeren Stelle beginnt und über eine stärkere hinwegklingt. Hinweise nennen nur Tatsachen über die falsche Option.
 * Eine Synkope kann auch auf einem schwachen Schlag beginnen: Viertel, halbe, Viertel im 4/4 (die halbe beginnt auf Zählzeit 2
 * und klingt über Zählzeit 3). Gesperrt (weder Lösung noch Ablenker): punktierte Noten ab Zählzeit 2 im 4/4 (gelten im
 * Unterricht als punktierter Rhythmus, nicht als Synkope) und punktierte Viertel, punktierte Viertel, Viertel im 4/4.
 * „Synkope bauen“ sperrt zusätzlich die halbe auf Zählzeit 2 (`gesperrtMuster`), seine Hinweise gehen von Synkopen auf einem „und“ aus.
 * Übungs-ids stehen als String-Literal in dieser Datei (der Selbsttest ordnet so zu). Bausteine: rhythmus-bau.ts.
 */
import { balkenGruppen, dauer, dauerText, hatSynkope, pauseUeberSchlag, synkopenStellen, taktDauer, taktGewicht, taktName, zaehleinheit, type Taktart } from "@schule/noten/src/rhythmus";
import type { Level } from "../../types";
import type { AufgabeS, Option, ZeilenElement } from "../aufgaben";
import type { Katalogeintrag } from "../katalog";
import { zufall } from "../zufall";
import { eintrag, kopf, mischeOptionen } from "./hilfen";
import { BUCHSTABEN, el, folgeSchluessel, folgeText, gesperrtMuster, gruppeBild, nomen, realistisch, summe, zeileBild, type El } from "./rhythmus-bau";

export const ORT_ERKENNEN = "jg7-5-1";

const T24: Taktart = { z: 2, n: 4 };
const T34: Taktart = { z: 3, n: 4 };
const T44: Taktart = { z: 4, n: 4 };

type Kategorie = "synkope" | "regelmaessig" | "punktiert" | "pause";
interface Muster {
  takt: Taktart;
  els: El[];
  kat: Kategorie;
}
const muster = (takt: Taktart, kat: Kategorie, ...texte: string[]): Muster[] => texte.map((t) => ({ takt, kat, els: el(t) }));

// ---------------------------------------------------------------- Pools von Hand (jede Zeile wird beim Laden geprüft)

/** Takte mit genau einer synkopischen Note (meist auf einem „und“, im 4/4 auch die halbe auf Zählzeit 2), nach Stufe zugefügt */
const SYNKOPEN: Record<Level, Muster[]> = {
  1: muster(
    T44,
    "synkope",
    "4 8 4 8 4", "8 4 8 4 4", "4 4 8 4 8", "2 8 4 8", "8 4 8 2", "8 4 8 8 8 4", "4 8 4 8 8 8", "8 8 8 4 8 4", "8 4 8 4 8 8",
    "8 4 8 8 8 8 8", "8 8 4 8 4 8", "4 2 4", "8 8 2 4", "4 2 8 8", "8 8 2 8 8",
  ),
  2: [...muster(T44, "synkope", "8 4. 4 4", "4 8 4. 4", "4 4 8 4."), ...muster(T24, "synkope", "8 4 8"), ...muster(T34, "synkope", "8 4. 4", "8 4 8 4", "4 8 4 8")],
  3: [...muster(T44, "synkope", "r8 4 8 4 4", "8 r8 8 4 8 4", "4 4 r8 4 8", "r4 2 4", "4 2 r4"), ...muster(T34, "synkope", "r8 4. 4", "r8 4 8 4"), ...muster(T24, "synkope", "r8 4 8")],
};
/**
 * Nur für „Welcher Takt hat eine Synkope?“: Synkopen ohne „kurz, lang, kurz“ (die synkopische Note am Taktende oder vor
 * einer längeren Note), damit diese Form die Lösung nicht verrät. Eigene Liste, damit „Wo beginnt die Synkope?“ gleich bleibt.
 */
const SYNKOPEN_ERKENNEN: Record<Level, Muster[]> = {
  1: [],
  2: [...muster(T44, "synkope", "8 4. 2", "2 8 4.", "4 8 8 8 4."), ...muster(T24, "synkope", "8 4."), ...muster(T34, "synkope", "4 8 4.", "8 8 8 4.")],
  3: [...muster(T44, "synkope", "4 4 r8 4.", "r8 4. 2"), ...muster(T34, "synkope", "r8 8 8 4.")],
};
/** Takte ohne Synkope (jeder mit mindestens zwei Noten, höchstens einer Pause), auch mit „kurz, lang, kurz“ (die lange Note auf einem Schlag) */
const KEINE: Record<Level, Muster[]> = {
  1: muster(T44, "regelmaessig", "4 4 4 4", "2 2", "8 8 8 8 8 8 8 8", "4 4 8 8 4", "2 4 4", "4 4 2", "8 8 4 4 4", "4 8 8 4 4", "8 8 8 8 4 4", "4 8 8 4 8 8", "8 8 4 4 8 8", "4 4 4 8 8", "4 4 8 8 8 8", "8 8 4 8 8 4", "8 8 4 8 8 8 8", "8 8 8 8 4 8 8", "8 8 4 2", "4 8 8 2", "8 8 8 8 2"),
  2: [
    ...muster(T44, "punktiert", "4. 8 4. 8", "4. 8 2", "4. 8 4 4", "2 4. 8", "4 4 4. 8", "8 8 4 4. 8"),
    ...muster(T34, "regelmaessig", "4 4 4", "8 8 4 4", "2 4", "4 2", "8 8 8 8 4", "4 8 8 4", "8 8 4 8 8", "8 8 2"),
    ...muster(T34, "punktiert", "4. 8 4", "4. 8 8 8", "4 4. 8", "8 8 4. 8"),
    ...muster(T24, "regelmaessig", "4 4", "8 8 4", "4 8 8", "8 8 8 8"),
    ...muster(T24, "punktiert", "4. 8"),
  ],
  3: [
    ...muster(T44, "pause", "r4 4 2", "r8 8 4 4 4", "4 4 r4 4", "r4 4 4 4", "4 r4 4 4", "4 4 4 r8 8", "r8 8 4 8 8 4", "8 8 4 r8 8 4", "r8 8 4 2"),
    ...muster(T34, "pause", "r4 4 4", "r8 8 4 4", "4 4 r4", "r8 8 4 8 8", "r8 8 2"),
    ...muster(T24, "pause", "r8 8 4", "8 8 r4", "4 r8 8"),
  ],
};

/**
 * Nur für „Welcher Takt hat eine Synkope?“ in Stufe 1 und 2: Takte ohne Synkope mit einer Achtel ohne Balkenpartner mitten im
 * Takt, die nicht nach einer punktierten Viertel steht (neben einer Achtelpause). Ohne sie wäre „die Achtel mit Fähnchen, die
 * nicht nach einem Punkt steht“ fast immer die Lösung.
 */
const KEINE_LOSE: Muster[] = [
  ...muster(T44, "pause", "8 r8 4 4 4", "4 8 r8 4 4", "4 4 8 r8 4", "8 r8 4 2", "4 8 r8 2", "2 8 r8 4", "4 r8 8 4 4", "4 4 r8 8 4"),
  ...muster(T34, "pause", "8 r8 4 4", "4 8 r8 4", "4 r8 8 4", "8 r8 2"),
  ...muster(T24, "pause", "8 r8 4", "r8 8 4", "4 8 r8"),
];
/** Takte ohne Synkope mit Achtelpause, in denen keine lose Achtel mitten im Takt steht (Gegenstück zu „r8 4. 4 4“) */
const KEINE_PAUSE_OHNE_LOSE: Muster[] = [
  ...muster(T44, "pause", "4 4 4 r8 8", "2 4 r8 8", "8 8 4 4 r8 8", "4 8 8 4 r8 8"),
  ...muster(T34, "pause", "4 4 r8 8", "8 8 4 r8 8", "2 r8 8"),
  ...muster(T24, "pause", "4 r8 8", "8 8 r8 8"),
];

/** Im 4/4 gesperrt: punktierte Note ab Zählzeit 2 und „punktierte Viertel, punktierte Viertel, Viertel“ (die halbe auf Zählzeit 2 ist erlaubt) */
function gesperrt(bar: readonly El[], takt: Taktart): boolean {
  if (takt.z !== 4 || takt.n !== 4) return false;
  let zeit = 0;
  for (const e of bar) {
    if (zeit === 4 && e.punkt && !e.pause) return true;
    zeit += dauer(e);
  }
  return folgeSchluessel(bar) === "4. 4. 4";
}

/**
 * Alle Takte mit genau einer Synkope aus den gegebenen Notenwerten (höchstens sechs Zeichen, nicht gesperrt, realistisch, keine
 * Viertelpause zwischen den Zählzeiten).
 * Synkopen auf einem schwachen Schlag sind dabei (halbe auf Zählzeit 2 im 4/4), punktierte Noten ab Zählzeit 2 nicht (`gesperrt`).
 * Damit haben Stufe 2 und 3 von „Wo beginnt die Synkope?“ viel mehr verschiedene Notenbilder als die Handpools.
 */
function erzeugeSynkopen(takt: Taktart, werte: string[], mitPause: boolean): Muster[] {
  const voll = taktDauer(takt);
  const teile = werte.map((t) => el(t)[0]);
  const out: Muster[] = [];
  const rec = (acc: El[], rest: number) => {
    if (rest === 0) {
      const hatP = acc.some((e) => e.pause);
      if (hatP === mitPause && realistisch(acc) && !gesperrt(acc, takt) && !pauseUeberSchlag(acc, takt) && synkopenStellen(acc, takt).length === 1) out.push({ takt, kat: "synkope", els: [...acc] });
      return;
    }
    if (acc.length >= 6) return;
    for (const t of teile) if (dauer(t) <= rest) rec([...acc, t], rest - dauer(t));
  };
  rec([], voll);
  return out;
}
const ERZEUGT_2: Muster[] = [T44, T34, T24].flatMap((t) => erzeugeSynkopen(t, ["8", "4", "4.", "2"], false));
const ERZEUGT_3: Muster[] = [T44, T34, T24].flatMap((t) => erzeugeSynkopen(t, ["8", "4", "4.", "2", "r8", "r4"], true));
/** Nur für „Welcher Takt hat eine Synkope?“ in Stufe 1 und 2: Synkopen mit einer Achtelpause (höchstens fünf Zeichen) */
const SYNKOPEN_ACHTELPAUSE: Muster[] = [T44, T34, T24].flatMap((t) => erzeugeSynkopen(t, ["8", "4", "4.", "2", "r8"], true)).filter((m) => m.els.length <= 5);
/** Nur für „Welcher Takt hat eine Synkope?“ in Stufe 1 und 2: Takte ohne Synkope mit einer Achtelpause */
const KEINE_ACHTELPAUSE: Muster[] = [...KEINE[3], ...KEINE_LOSE, ...KEINE_PAUSE_OHNE_LOSE].filter((m) => m.els.some((e) => e.pause) && m.els.every((e) => !e.pause || e.wert === 8));

/** Prüft jede Zeile der Pools gegen `hatSynkope`, gegen die Taktdauer und gegen die gesperrten Füllungen */
function pruefePools(): void {
  const alle: [Level, Muster[], boolean][] = [];
  for (const st of [1, 2, 3] as Level[]) {
    alle.push([st, SYNKOPEN[st], true], [st, SYNKOPEN_ERKENNEN[st], true], [st, KEINE[st], false]);
  }
  alle.push([2, KEINE_LOSE, false], [2, KEINE_PAUSE_OHNE_LOSE, false]);
  for (const [st, liste, soll] of alle) {
    for (const m of liste) {
      const ort = `Stufe ${st}: ${folgeSchluessel(m.els)} im ${m.takt.z}/${m.takt.n}`;
      if (summe(m.els) !== taktDauer(m.takt)) throw new Error(`Synkope-Pool, Takt nicht voll (${ort})`);
      if (hatSynkope(m.els, m.takt) !== soll) throw new Error(`Synkope-Pool, falsche Einordnung (${ort})`);
      if (soll && synkopenStellen(m.els, m.takt).length !== 1) throw new Error(`Synkope-Pool, nicht genau eine Synkope (${ort})`);
      if (gesperrt(m.els, m.takt)) throw new Error(`Synkope-Pool, gesperrte Füllung (${ort})`);
      if (!realistisch(m.els)) throw new Error(`Synkope-Pool, unrealistischer Takt (${ort})`);
    }
  }
}
pruefePools();

// ---------------------------------------------------------------- Texte zu Stellen und Stärke

const stelleText = (pos: number) => (pos % 4 === 0 ? `Zählzeit ${pos / 4 + 1}` : `das „und“ nach Zählzeit ${Math.floor(pos / 4) + 1}`);

const beiText = (pos: number) => (pos % 4 === 0 ? `auf Zählzeit ${pos / 4 + 1}` : `auf dem „und“ nach Zählzeit ${Math.floor(pos / 4) + 1}`);
/** Ende einer Note: am Taktende „auf der Eins des nächsten Takts“, sonst wie `beiText` */
const endeText = (ende: number, takt: Taktart) => (ende >= taktDauer(takt) ? "auf der Eins des nächsten Takts" : beiText(ende));
const ueberText = (pos: number) => (pos % 4 === 0 ? `Zählzeit ${pos / 4 + 1}` : `das „und“ nach Zählzeit ${Math.floor(pos / 4) + 1}`);

const STAERKE: Record<number, string> = {
  4: "Zählzeit 1 ist am stärksten, dann kommt 3, dann 2 und 4. Am schwächsten ist das „und“.",
  3: "Zählzeit 1 ist am stärksten, 2 und 3 sind gleich stark. Am schwächsten ist das „und“.",
  2: "Zählzeit 1 ist stärker als 2. Am schwächsten ist das „und“.",
};
const staerkeSatz = (takt: Taktart) => `Im ${taktName(takt)} gilt: ${STAERKE[takt.z]}`;
const DEFINITION = "Eine Synkope entsteht, wenn eine Note auf einer schwächeren Stelle beginnt und über eine stärkere hinwegklingt.";
const ZAEHLEN = "Zähle den Takt noch einmal mit: „1 und 2 und …“.";

/** Erste Stelle innerhalb der Note, die stärker ist als ihr Anfang */
function staerkereStelle(pos: number, d: number, takt: Taktart): number {
  const anfang = taktGewicht(pos, takt);
  for (let p = pos + 1; p < pos + d; p++) if (taktGewicht(p, takt) > anfang) return p;
  return pos;
}

/** Anfangsposition und Note jeder Note (keine Pause) */
const noten = (bar: readonly El[]): { pos: number; e: El }[] => {
  let zeit = 0;
  const out: { pos: number; e: El }[] = [];
  for (const e of bar) {
    if (!e.pause) out.push({ pos: zeit, e });
    zeit += dauer(e);
  }
  return out;
};

/**
 * Satz zu einer Note, die über eine Zählzeit klingt, aber keine Synkope ist (sie beginnt auf einer gleich starken oder
 * stärkeren Stelle); leer, wenn die Note über keine Zählzeit klingt. Genannt wird die stärkste Zählzeit in der Note.
 */
function ueberSchlagSatz(pos: number, e: El, takt: Taktart): string {
  if (e.pause) return "";
  let ueber = -1;
  for (let p = pos + 1; p < pos + dauer(e); p++) if (p % 4 === 0 && (ueber < 0 || taktGewicht(p, takt) > taktGewicht(ueber, takt))) ueber = p;
  return ueber < 0 ? "" : `Die ${nomen(e)} ${beiText(pos)} klingt über ${ueberText(ueber)} hinweg, aber ${ueberText(ueber)} ist nicht stärker als ihr Anfang.`;
}
const VERGLEICHE = "Vergleiche die Stärke der beiden Stellen.";

// ---------------------------------------------------------------- mu7-synkope-stelle

/** Hinweis zu einer Stelle im Takt, an der die Synkope nicht beginnt (nennt nur Tatsachen über diese Stelle) */
function stellenHinweis(pos: number, bar: readonly El[], takt: Taktart): { hinweis: string; fehlercode: string } {
  let zeit = 0;
  for (const e of bar) {
    if (zeit === pos) {
      if (e.pause) return { hinweis: `An dieser Stelle steht eine Pause. ${ZAEHLEN}`, fehlercode: "pause-statt-synkope" };
      return pos % 4 === 0
        ? { hinweis: `Die ${nomen(e)} ${beiText(pos)} endet ${endeText(pos + dauer(e), takt)} und klingt über keine stärkere Stelle hinweg. ${ZAEHLEN}`, fehlercode: "beginnt-auf-schlag" }
        : { hinweis: `Die ${nomen(e)} ${beiText(pos)} endet ${endeText(pos + dauer(e), takt)}. ${ZAEHLEN}`, fehlercode: "endet-auf-schlag" };
    }
    zeit += dauer(e);
  }
  return { hinweis: `An dieser Stelle beginnt keine Note. ${ZAEHLEN}`, fehlercode: "keine-note-hier" };
}

/** Hinweis zu einem Takt ohne Synkope: nennt eine auffällige Note dieses Takts und was mit ihr ist (nur Tatsachen) */
function takthinweis(m: Muster): { hinweis: string; fehlercode: string } {
  const bar = m.els;
  const liste = noten(bar);
  // „kurz, lang, kurz“: die lange Note nennen, die wie eine Synkope aussieht
  const fehlercodeKat = m.kat === "pause" ? "pause-statt-synkope" : m.kat === "punktiert" ? "punktierung-statt-synkope" : "regelmaessig-statt-synkope";
  const langMitte = liste.find((n) => {
    const j = bar.indexOf(n.e);
    return j > 0 && j < bar.length - 1 && dauer(n.e) > dauer(bar[j - 1]) && dauer(n.e) > dauer(bar[j + 1]);
  });
  // eine lange Note, die über eine Zählzeit klingt (ohne Synkope): sie lockt am meisten
  const ueberSchlag = liste.map((n) => ueberSchlagSatz(n.pos, n.e, m.takt)).find(Boolean);
  if (ueberSchlag) return { hinweis: `${ueberSchlag} ${VERGLEICHE}`, fehlercode: fehlercodeKat };
  if (langMitte) return { hinweis: stellenHinweis(langMitte.pos, bar, m.takt).hinweis, fehlercode: fehlercodeKat };
  if (m.kat === "pause") {
    const amEnde = !!bar[bar.length - 1]?.pause;
    return {
      hinweis: amEnde
        ? "Nach der Pause kommt keine Note mehr. Wo beginnt eine Note zwischen den Schlägen und klingt über eine stärkere Stelle hinweg?"
        : "Die Pause klingt nicht. Schau auf die Noten nach der Pause und zähle mit.",
      fehlercode: "pause-statt-synkope",
    };
  }
  let auffaellig = liste[0];
  if (m.kat === "punktiert") {
    // die Note direkt nach einer punktierten Viertel
    const i = bar.findIndex((e, j) => !!e.punkt && !e.pause && j < bar.length - 1 && !bar[j + 1].pause);
    const nach = i >= 0 ? liste.find((n) => n.e === bar[i + 1]) : undefined;
    if (nach) auffaellig = nach;
  } else {
    // eine Note, die zwischen den Schlägen beginnt, sonst die längste
    auffaellig = liste.find((n) => n.pos % 4 !== 0) ?? liste.reduce((a, n) => (dauer(n.e) > dauer(a.e) ? n : a), liste[0]);
  }
  const h = stellenHinweis(auffaellig.pos, bar, m.takt);
  return { hinweis: h.hinweis, fehlercode: m.kat === "punktiert" ? "punktierung-statt-synkope" : "regelmaessig-statt-synkope" };
}

function synkopeStelleAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(stufe === 3 ? seed + 104729 : seed);
  const pool = [...SYNKOPEN[1], ...(stufe >= 2 ? [...SYNKOPEN[2], ...ERZEUGT_2] : []), ...(stufe >= 3 ? [...SYNKOPEN[3], ...ERZEUGT_3] : [])];
  // Stufe 1: nur 4/4 mit einfachen Mustern; Stufe 2 dazu 2/4, 3/4 und Achtel plus punktierte Viertel; Stufe 3 dazu Pausen
  // jede Stelle der Synkope gleich oft (sonst begänne sie meist nach Zählzeit 1)
  // Takte, in denen eine andere Note mindestens so lang ist wie die synkopische, kommen öfter dran, und deren Anfang steht
  // zur Wahl. Sonst träfe „nimm die Stelle, an der die längste Note beginnt“ ohne Synkopen-Wissen fast immer.
  const langeAndere = (x: Muster): number[] => {
    const st = synkopenStellen(x.els, x.takt)[0];
    const lang = dauer(noten(x.els).find((n) => n.pos === st)!.e);
    return noten(x.els).filter((n) => n.pos !== st && dauer(n.e) >= lang).map((n) => n.pos);
  };
  const getarnt = (x: Muster) => langeAndere(x).length > 0;
  const gruppen = new Map<number, Muster[]>();
  for (const x of pool) gruppen.set(synkopenStellen(x.els, x.takt)[0], [...(gruppen.get(synkopenStellen(x.els, x.takt)[0]) ?? []), x]);
  const gruppenListe = [...gruppen.values()];
  const gewichtG = (g: Muster[]) => (g.some(getarnt) ? 1 : 0.35);
  let wurfG = z.next() * gruppenListe.reduce((s0, g) => s0 + gewichtG(g), 0);
  const gruppe = gruppenListe.find((g) => (wurfG -= gewichtG(g)) < 0) ?? gruppenListe[gruppenListe.length - 1];
  const mitTarnung = gruppe.filter(getarnt);
  const m = mitTarnung.length && z.next() < 0.9 ? z.pick(mitTarnung) : z.pick(gruppe);
  const stelle = synkopenStellen(m.els, m.takt)[0];
  const lange = langeAndere(m);
  // Immer vier Stellen: die Lösung, dazu mindestens ein weiteres „und“ und mindestens eine weitere Zählzeit. Ablenker sind
  // vorrangig echte Notenanfänge (mindestens zwei, wenn der Takt sie hat); eine Stelle ohne Notenanfang oder mit Pause
  // höchstens einmal, sonst wäre die Lösung ohne Synkopen-Überlegung als einzige Stelle mit einer Note erkennbar.
  const kandidaten = Array.from({ length: m.takt.z * 2 }, (_, i) => i * 2).filter((p) => p !== stelle);
  const anfaenge = new Set(noten(m.els).map((n) => n.pos));
  const echt = (p: number) => anfaenge.has(p);
  const verfuegbar = kandidaten.filter(echt).length;
  const zahlEcht = Math.min(2, verfuegbar);
  const hoechstensLeer = Math.max(1, 3 - verfuegbar);
  const dreier: number[][] = [];
  for (let a = 0; a < kandidaten.length; a++) for (let b = a + 1; b < kandidaten.length; b++) for (let c = b + 1; c < kandidaten.length; c++) dreier.push([kandidaten[a], kandidaten[b], kandidaten[c]]);
  const bewerte = (d: number[]) => {
    const nEcht = d.filter(echt).length;
    const hatUnd = d.some((p) => p % 4 !== 0);
    const hatZeit = d.some((p) => p % 4 === 0);
    return { ok: nEcht >= zahlEcht && 3 - nEcht <= hoechstensLeer, rahmen: hatUnd && hatZeit, zwei: d.includes(4) };
  };
  // Im 4/4 steht Zählzeit 2 meist auch dann zur Wahl, wenn die Synkope auf einem „und“ beginnt (sonst verriete ihr Auftauchen die Lösung)
  const zwei = m.takt.z === 4 && stelle !== 4 && z.next() < 0.75;
  // Liegt die Synkope auf einem späteren „und“, steht meist auch das „und“ nach Zählzeit 1 zur Wahl (sonst träfe „das früheste
  // „und“ unter den Antworten“ ohne Zählen oft)
  const und1 = stelle % 4 !== 0 && stelle > 2 && z.next() < 0.85;
  const stufenOhne = [
    (d: number[]) => { const b = bewerte(d); return b.ok && b.rahmen && (!zwei || b.zwei) && (!und1 || d.includes(2)); },
    (d: number[]) => { const b = bewerte(d); return b.ok && b.rahmen && (!und1 || d.includes(2)); },
    (d: number[]) => { const b = bewerte(d); return b.ok && b.rahmen && (!zwei || b.zwei); },
    (d: number[]) => { const b = bewerte(d); return b.ok && b.rahmen; },
    (d: number[]) => bewerte(d).ok,
    () => true,
  ];
  // vorrangig: die Anfänge der anderen langen Noten (bis zu zwei) stehen mit zur Wahl
  const langeZiel = Math.min(2, lange.length);
  const mitLangen = (d: number[]) => d.filter((p) => lange.includes(p)).length >= langeZiel;
  const stufen = [...stufenOhne.map((f) => (d: number[]) => mitLangen(d) && f(d)), ...stufenOhne];
  const passend = stufen.map((f) => dreier.filter(f)).find((l) => l.length > 0) ?? dreier;
  // „und“ nach 2 und nach 3 sind oft die Lösung; als Ablenker bevorzugt, damit sie nicht schon durch ihr Auftauchen verraten
  const gewichtD = (d: number[]) => 1 + 2 * d.filter((p) => p === 6 || p === 10).length;
  let wurfD = z.next() * passend.reduce((s0, d) => s0 + gewichtD(d), 0);
  const gewaehltStellen = passend.find((d) => (wurfD -= gewichtD(d)) < 0) ?? passend[passend.length - 1];
  const falsche: Omit<Option, "id">[] = gewaehltStellen.map((p) => ({ text: gross1(stelleText(p)), ...stellenHinweis(p, m.els, m.takt) }));
  const { optionen, richtig } = mischeOptionen(z, { text: gross1(stelleText(stelle)) }, falsche);
  const note = noten(m.els).find((n) => n.pos === stelle)!;
  const ueber = staerkereStelle(stelle, dauer(note.e), m.takt);
  return {
    id: "mu7-synkope-stelle",
    seed,
    format: "S",
    ...kopf(ORT_ERKENNEN),
    titel: "Wo beginnt die Synkope?",
    auftrag: "Wo beginnt die Note, die über eine stärkere Stelle hinwegklingt?",
    tipps: [
      "Zähle den Takt mit: „1 und 2 und …“.",
      `${staerkeSatz(m.takt)} ${DEFINITION}`,
      "Prüfe jede Note: Wo beginnt sie, und klingt sie über eine Stelle hinweg, die stärker ist als ihr Anfang?",
    ],
    erklaerung: `Die ${nomen(note.e)} ${beiText(stelle)} beginnt auf einer schwächeren Stelle und klingt über ${ueberText(ueber)} hinweg. Das ist die Synkope.`,
    reiz: zeileBild(m.els, m.takt),
    optionen,
    richtig,
  };
}

/** erster Buchstabe groß („das „und“ nach Zählzeit 1“ → „Das „und“ nach Zählzeit 1“) */
function gross1(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// ---------------------------------------------------------------- mu7-synkope-erkennen

/** Hat der Takt eine Achtel ohne Balkenpartner (mit Fähnchen)? */
function einzelAchtel(m: Muster): boolean {
  const gebalkt = new Set(balkenGruppen(m.els, m.takt).flat());
  return m.els.some((e, i) => e.wert === 8 && !e.pause && !e.punkt && !gebalkt.has(i));
}

/** Achtel mit Fähnchen mitten im Takt, die nicht nach einer punktierten Note steht (so sieht man die Synkope oft ohne Zählen) */
function loseAchtelMitte(m: Muster): boolean {
  const gebalkt = new Set(balkenGruppen(m.els, m.takt).flat());
  return m.els.some((e, i) => e.wert === 8 && !e.pause && !e.punkt && !gebalkt.has(i) && i < m.els.length - 1 && !(i > 0 && m.els[i - 1].punkt));
}
/** Achtel mit Fähnchen, die nicht direkt nach einer Pause oder einer punktierten Note steht (auch am Taktende) */
function falleAchtel(m: Muster): boolean {
  const gebalkt = new Set(balkenGruppen(m.els, m.takt).flat());
  return m.els.some((e, i) => e.wert === 8 && !e.pause && !e.punkt && !gebalkt.has(i) && !(i > 0 && (m.els[i - 1].punkt || m.els[i - 1].pause)));
}
const mitPause = (m: Muster) => m.els.some((e) => e.pause);
/** Merkmale, an denen man ohne Zählen einen Takt auswählen könnte: lose Achtel mitten im Takt, Pause */
const merkmal = (m: Muster) => `${loseAchtelMitte(m)}-${mitPause(m)}`;

/** Steht eine Note oder Pause zwischen zwei kürzeren („kurz, lang, kurz“)? So sieht eine typische Synkope aus. */
function kurzLangKurz(m: Muster): boolean {
  return m.els.some((e, j) => j > 0 && j < m.els.length - 1 && dauer(e) > dauer(m.els[j - 1]) && dauer(e) > dauer(m.els[j + 1]));
}

function synkopeErkennenAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  // 2/4 selten: Dort beginnt jede Synkope auf dem „und“ nach 1 und ist am Taktanfang „Achtel, längere Note“ zu erkennen (unten)
  const takt = stufe === 1 ? T44 : z.pick([T44, T44, T44, T34, T34, T34, T24]);
  const gleichTakt = (m: Muster) => m.takt.z === takt.z;
  const synkopen = ([1, 2, 3] as Level[]).filter((s) => s <= stufe).flatMap((s) => [...SYNKOPEN[s], ...SYNKOPEN_ERKENNEN[s]]).filter(gleichTakt);
  const keine = ([1, 2, 3] as Level[]).filter((s) => s <= stufe).flatMap((s) => KEINE[s]).filter(gleichTakt);
  // Lösung: oft ein Takt ohne einzeln stehende Achtel (halbe auf Zählzeit 2), in Stufe 1 auch mit punktierter Viertel,
  // sonst wäre die Lösung meist der einzige Takt mit einer Achtel ohne Balkenpartner
  // „Halbe mitten im Takt“ ist im 4/4 immer eine Synkope (Zählzeit 2), deshalb selten; „kurz, lang, kurz“ hat dafür auch
  // ein Ablenker (unten), und ab Stufe 2 ist die Lösung oft ein Takt ohne diese Form
  const ohneEinzel = synkopen.filter((m) => !einzelAchtel(m));
  const mitPunkt = stufe === 1 ? [...SYNKOPEN[2], ...SYNKOPEN_ERKENNEN[2]].filter((m) => m.takt.z === 4 && m.els.some((e) => e.punkt)) : [];
  const ohneKlk = synkopen.filter((m) => !kurzLangKurz(m));
  // Stufe 1 und 2: Ohne Pausen-Synkopen hätte fast nur die Lösung eine lose Achtel mitten im Takt ohne Pause. Deshalb ist die
  // Lösung oft eine Synkope mit Achtelpause oder (im 4/4) die halbe auf Zählzeit 2, und die Ablenker teilen ihre Merkmale (unten).
  const pausenSynk = stufe <= 2 ? SYNKOPEN_ACHTELPAUSE.filter(gleichTakt).filter((m) => stufe === 2 || !m.els.some((e) => e.punkt)) : synkopen.filter(mitPause);
  const ohneLose = synkopen.filter((m) => !loseAchtelMitte(m) && !mitPause(m));
  const waehleLoesung = (): Muster => {
    const wurf = z.next();
    const wurfArt = z.next();
    return pausenSynk.length && wurfArt < (takt.z === 4 ? 0.45 : 0.62) ? z.pick(pausenSynk)
      : ohneLose.length && wurfArt < 0.72 ? z.pick(ohneLose)
      : ohneEinzel.length && wurf < 0.12 ? z.pick(ohneEinzel)
      : mitPunkt.length && wurf < 0.45 ? z.pick(mitPunkt)
      : ohneKlk.length && takt.z !== 2 && wurf < 0.55 ? z.pick(ohneKlk)
      : z.pick(synkopen);
  };
  // Synkope auf dem „und“ nach 1 (Takt beginnt mit Achtel oder Achtelpause, dann eine längere Note) seltener: Kein Ablenker
  // kann so beginnen, sonst träfe „nimm den Takt, der so anfängt“ zu oft
  const amAnfang = (m: Muster) => m.els.length > 1 && m.els[0].wert === 8 && !m.els[0].punkt && !m.els[1].pause && dauer(m.els[1]) > 2;
  let loesung = waehleLoesung();
  for (let v = 0; v < 8 && takt.z !== 2 && amAnfang(loesung) && z.next() < 0.8; v++) loesung = waehleLoesung();
  // Pflicht-Ablenker mit einzeln stehender Achtel ohne Synkope: Stufe 1 und 2 punktiert („punktierte Viertel, Achtel“), Stufe 3 mit Pause
  const punktiert = [...keine, ...(stufe === 1 ? KEINE[2] : [])].filter((m) => m.kat === "punktiert" && gleichTakt(m));
  const pausen = keine.filter((m) => m.kat === "pause");
  const pflicht = stufe === 3 ? (pausen.some(einzelAchtel) ? pausen.filter(einzelAchtel) : pausen) : punktiert.filter(einzelAchtel);
  // Zusätzlich ein Takt mit loser Achtel vor einer Achtelpause (Achtel mit Fähnchen, weder nach einem Punkt noch nach einer
  // Pause), sonst wäre „die Achtel mit Fähnchen, die nicht nach Pause oder Punkt steht“ fast immer die Lösung
  const pflicht2 = KEINE_LOSE.filter((m) => gleichTakt(m) && falleAchtel(m));
  const pausenKeine = (stufe === 3 ? KEINE_PAUSE_OHNE_LOSE : KEINE_ACHTELPAUSE).filter(gleichTakt);
  // gemischte Notenwerte: Wer nur auf „der einzige Takt mit verschiedenen Werten“ achtet, soll nicht richtig liegen
  const gemischt = (m: Muster) => new Set(m.els.map((e) => dauer(e))).size >= 2;
  // Formen, an denen man die Synkope ohne Zählen zu erkennen meint: „kurz, lang, kurz“, lange Note am Taktende, Punkt.
  // Hat die Lösung eine davon, hat sie auch ein Ablenker (bei „kurz, lang, kurz“ oft zwei); fehlt sie der Lösung, fehlt sie
  // auch einem Ablenker. Gesucht wird unter zufälligen Dreiergruppen, die Bedingungen werden nach und nach gelockert.
  const endeLang = (m: Muster) => dauer(m.els[m.els.length - 1]) > 4;
  const mitPunktNote = (m: Muster) => m.els.some((e) => e.punkt);
  const formen = [kurzLangKurz, endeLang, mitPunktNote];
  // Halbe Note ohne Punkt: Hat die Lösung eine, haben sie auch zwei Ablenker, sonst träfe „nimm den Takt mit der Halben“ oft
  const mitHalbe = (m: Muster) => m.els.some((e) => e.wert === 2 && !e.punkt && !e.pause);
  const halbeZiel = stufe === 1 ? Math.min(mitHalbe(loesung) ? 2 : 1, keine.filter(mitHalbe).length) : 0;
  const klkZiel = ![...keine, ...pflicht].some(kurzLangKurz) ? 0 : kurzLangKurz(loesung) && z.next() < 0.6 ? 2 : 1;
  const pruefe = (d: Muster[], strenge: number) => {
    if (pflicht.length && !d.some((m) => pflicht.includes(m))) return false;
    if (pflicht2.length && !d.some((m) => pflicht2.includes(m))) return false;
    // ein Ablenker mit denselben Merkmalen wie die Lösung (lose Achtel, Pause), soweit es ihn gibt
    if (strenge >= 1 && vorrat.some((m) => merkmal(m) === merkmal(loesung)) && !d.some((m) => merkmal(m) === merkmal(loesung))) return false;
    const klkMin = strenge >= 2 ? klkZiel : Math.min(1, klkZiel);
    if (d.filter(kurzLangKurz).length < klkMin) return false;
    // Takte mit Halber sind nie „kurz, lang, kurz“ ohne Synkope, deshalb teilen sich beide Forderungen die drei Ablenker
    if (strenge >= 0 && d.filter(mitHalbe).length < Math.min(halbeZiel, 3 - klkMin)) return false;
    if (strenge >= 0 && halbeZiel && !mitHalbe(loesung) && d.filter(mitHalbe).length > 2) return false;
    for (const form of formen) {
      if (!vorrat.some(form)) continue;
      if (form(loesung) && !d.some(form)) return false;
      if (strenge >= 1 && !form(loesung) && d.every(form)) return false;
    }
    return strenge < 1 || d.filter(gemischt).length >= Math.min(2, keine.filter(gemischt).length);
  };
  const vorrat = [...keine, ...[...pflicht, ...pflicht2, ...pausenKeine].filter((m, i, a) => !keine.includes(m) && a.indexOf(m) === i)];
  let ablenker: Muster[] = [];
  for (let strenge = 2; strenge >= -1 && !ablenker.length; strenge--) {
    for (let v = 0; v < 800; v++) {
      const d = z.mischen(vorrat).slice(0, 3);
      if (strenge < 0 || pruefe(d, strenge)) {
        ablenker = d;
        break;
      }
    }
  }
  const alle = z.mischen([{ m: loesung, richtig: true }, ...ablenker.map((m) => ({ m, richtig: false }))]);
  const optionen: Option[] = alle.map((x, i) => ({
    id: `o${i}`,
    text: `Takt ${BUCHSTABEN[i]}: ${folgeText(x.m.els)}`,
    anzeige: zeileBild(x.m.els, takt, { ohneAngabe: true }),
    ...(x.richtig ? {} : takthinweis(x.m)),
  }));
  const gesucht = alle.findIndex((x) => x.richtig);
  const stelle = synkopenStellen(loesung.els, takt)[0];
  const note = noten(loesung.els).find((n) => n.pos === stelle)!;
  const ueber = staerkereStelle(stelle, dauer(note.e), takt);
  const punktiertDa = ablenker.some((m) => m.kat === "punktiert");
  return {
    id: "mu7-synkope-erkennen",
    seed,
    format: "S",
    ...kopf(ORT_ERKENNEN),
    titel: "Welcher Takt hat eine Synkope?",
    auftrag: `Welcher Takt im ${taktName(takt)} enthält eine Synkope?`,
    tipps: [
      "Bei einer Synkope wird die Betonung verschoben: Eine Note beginnt auf einer schwächeren Stelle und klingt über eine stärkere hinweg.",
      `Zähle „1 und 2 und …“. ${staerkeSatz(takt)}`,
      "Prüfe jede Note, die zwischen den Schlägen oder auf einem schwachen Schlag beginnt: Klingt sie über eine Stelle hinweg, die stärker ist als ihr Anfang?",
    ],
    erklaerung: `${DEFINITION} Im richtigen Takt ist es die ${nomen(note.e)} ${beiText(stelle)}, sie klingt über ${ueberText(ueber)} hinweg.${punktiertDa ? " Bei „punktierte Viertel, Achtel“ endet die Achtel genau auf dem nächsten Schlag, deshalb ist das keine Synkope." : ""}`,
    reiz: { art: "taktart", takt },
    optionen,
    richtig: `o${gesucht}`,
  };
}

// ---------------------------------------------------------------- mu7-synkope-luecke

interface Reihe {
  takt: Taktart;
  vor: string;
  luecke: number;
  nach: string;
}
const REIHEN_1: Reihe[] = [
  // Lücke ab einem „und“: „Achtel, Viertel“ ist hier keine Synkope
  { takt: T44, vor: "8", luecke: 8, nach: "8 4" },
  { takt: T44, vor: "4 8", luecke: 8, nach: "8" },
  { takt: T34, vor: "8", luecke: 8, nach: "8" },
  { takt: T44, vor: "8 8 8", luecke: 8, nach: "8" },
  { takt: T44, vor: "8", luecke: 8, nach: "8 8 8" },
  { takt: T44, vor: "4", luecke: 8, nach: "4" },
  { takt: T44, vor: "", luecke: 8, nach: "4 4" },
  { takt: T34, vor: "4", luecke: 8, nach: "" },
  { takt: T34, vor: "", luecke: 8, nach: "4" },
];
const REIHEN_2: Reihe[] = [
  // Lücke beginnt auf einem „und“: Lösung und Ablenker beginnen mit einer Achtel (eine Viertel dort wäre schon die Synkope)
  { takt: T44, vor: "8", luecke: 10, nach: "4" },
  { takt: T44, vor: "4 8", luecke: 10, nach: "" },
  { takt: T34, vor: "8", luecke: 10, nach: "" },
  // Lücke beginnt auf einem Schlag: Lösung und Ablenker können mit derselben Note beginnen
  { takt: T44, vor: "4", luecke: 10, nach: "8" },
  { takt: T44, vor: "", luecke: 10, nach: "8 4" },
  { takt: T34, vor: "", luecke: 10, nach: "8" },
  { takt: T34, vor: "4", luecke: 6, nach: "8" },
  { takt: T24, vor: "", luecke: 6, nach: "8" },
];
const REIHEN_3: Reihe[] = [
  { takt: T44, vor: "", luecke: 12, nach: "4" },
  { takt: T44, vor: "4", luecke: 12, nach: "" },
  { takt: T44, vor: "8 8", luecke: 8, nach: "4" },
  { takt: T44, vor: "8", luecke: 8, nach: "8 4" },
  { takt: T44, vor: "4 8", luecke: 8, nach: "8" },
  { takt: T34, vor: "8", luecke: 8, nach: "8" },
  { takt: T44, vor: "8", luecke: 12, nach: "8" },
  { takt: T34, vor: "", luecke: 8, nach: "4" },
  { takt: T34, vor: "8 8", luecke: 8, nach: "" },
  { takt: T34, vor: "", luecke: 12, nach: "" },
  { takt: T24, vor: "", luecke: 8, nach: "" },
  { takt: T24, vor: "8", luecke: 6, nach: "" },
  { takt: T44, vor: "4", luecke: 10, nach: "8" },
  { takt: T34, vor: "", luecke: 10, nach: "8" },
  { takt: T34, vor: "4", luecke: 6, nach: "8" },
];
/** Jede Reihe füllt genau einen Takt (vor + Lücke + nach), sonst stünde hinter dem Takt ein angefangener zweiter */
for (const r of [...REIHEN_1, ...REIHEN_2, ...REIHEN_3]) {
  if (summe(el(r.vor)) + r.luecke + summe(el(r.nach)) !== taktDauer(r.takt)) throw new Error(`Synkope-Lücke, Reihe geht nicht auf („${r.vor} [${r.luecke}] ${r.nach}“ im ${r.takt.z}/${r.takt.n})`);
}
const FUELL_DAUERN: Record<number, string> = { 2: "8", 4: "4", 6: "4.", 8: "2", "-2": "r8", "-4": "r4" };

/** Alle Füllungen mit bis zu vier Zeichen aus Achtel, Viertel, punktierter Viertel und halber, dazu höchstens eine Pause (Achtel- oder Viertelpause) */
function fuellungen(luecke: number): El[][] {
  const out: El[][] = [];
  const rec = (rest: number, acc: number[]) => {
    if (rest === 0) {
      out.push(acc.map((d) => el(FUELL_DAUERN[d])[0]));
      return;
    }
    if (acc.length >= 4) return;
    for (const d of [2, 4, 6, 8, -2, -4]) {
      if (d < 0 && acc.some((x) => x < 0)) continue;
      if (Math.abs(d) <= rest) rec(rest - Math.abs(d), [...acc, d]);
    }
  };
  rec(luecke, []);
  return out;
}

/**
 * Hinweis für eine Füllung, die keine Synkope ergibt. Der Fehlercode folgt der Form der Füllung (geht in den Fingerabdruck
 * ein), der Text nennt die Note, die das Kind vermutlich gelockt hat: zuerst eine lange Note, die über einen Schlag klingt
 * (sie beginnt auf einer gleich starken oder stärkeren Stelle), dann eine lange Note auf einem Schlag, sonst die erste Achtel
 * auf einem „und“ mit ihrer Stelle.
 */
function fuellHinweis(fuellung: readonly El[], beginn: number, takt: Taktart): { hinweis: string; fehlercode: string } {
  const hatPause = fuellung.some((e) => e.pause);
  let zeit = beginn;
  let alleAufSchlag = true;
  let langeNote = "";
  let undAchtel = "";
  let langAufSchlag = "";
  for (const e of fuellung) {
    const d = dauer(e);
    if (zeit % 4 !== 0) alleAufSchlag = false;
    if (!e.pause && !langeNote) {
      langeNote = ueberSchlagSatz(zeit, e, takt);
      if (!langeNote && d >= 4 && !langAufSchlag) langAufSchlag = `Die ${nomen(e)} ${beiText(zeit)} endet ${endeText(zeit + d, takt)} und klingt über keine stärkere Stelle hinweg.`;
    }
    if (!e.pause && !undAchtel && zeit % 4 !== 0) undAchtel = `Die ${nomen(e)} ${beiText(zeit)} endet schon ${endeText(zeit + d, takt)} und klingt über keine stärkere Stelle hinweg.`;
    zeit += d;
  }
  const fehlercode = hatPause
    ? "pause-statt-synkope"
    : alleAufSchlag
      ? fuellung.length === 1 ? "lange-note-auf-schlag" : "regelmaessig-gefuellt"
      : fuellung.every((e) => dauer(e) === 2) ? "regelmaessig-gefuellt" : "kurze-note";
  if (langeNote) return { hinweis: `${langeNote} ${VERGLEICHE}`, fehlercode };
  if (langAufSchlag) return { hinweis: `${langAufSchlag} ${ZAEHLEN}`, fehlercode };
  if (hatPause) return { hinweis: `Die Pause klingt nicht, und keine Note klingt hier über eine stärkere Stelle hinweg. ${ZAEHLEN}`, fehlercode };
  if (undAchtel) return { hinweis: `${undAchtel} ${ZAEHLEN}`, fehlercode };
  return { hinweis: fuellung.length === 1 ? `Diese Note beginnt auf einem Schlag und endet auf dem nächsten. ${ZAEHLEN}` : `Hier beginnt jede Note auf einem Schlag. ${ZAEHLEN}`, fehlercode };
}

const hatPunkt = (f: readonly El[]) => f.some((e) => e.punkt);
/** Zahl verschiedener Zeichen einer Füllung (Pausen eigens gezählt) */
const vielfalt = (f: readonly El[]) => new Set(f.map((e) => folgeSchluessel([e]))).size;

function synkopeLueckeAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(stufe === 3 ? seed + 104729 : seed);
  for (let versuch = 0; versuch < 400; versuch++) {
    const r = z.pick(stufe === 1 ? REIHEN_1 : stufe === 2 ? REIHEN_2 : REIHEN_3);
    const takt = r.takt;
    const vor = el(r.vor);
    const nach = el(r.nach);
    const luecke = r.luecke;
    const beginn = summe(vor);
    const alle = fuellungen(luecke)
      .map((f) => ({ f, bar: [...vor, ...f, ...nach] }))
      .filter((x) => realistisch(x.bar) && !gesperrtMuster(x.bar, takt) && !gesperrt(x.bar, takt) && !pauseUeberSchlag(x.bar, takt));
    // Lösung: genau eine Synkope (auch mit einer Pause); Ablenker: keine Synkope (auch mit Pause)
    const hatPause = (f: readonly El[]) => f.some((e) => e.pause);
    const synk = alle.filter((x) => synkopenStellen(x.bar, takt).length === 1);
    const ohne = alle.filter((x) => !hatSynkope(x.bar, takt));
    if (synk.length === 0 || ohne.length < 3) continue;
    // Etwa die Hälfte der Lösungen hat eine Pause. Höchstens ein Ablenker hat eine Pause. Was die Lösung hat (Punkt,
    // Einzelnote), hat auch ein Ablenker, und mindestens ein Ablenker ist von der anderen Art.
    // Formen, an denen man die Synkope ohne Zählen zu erkennen meint („Achtel vorn, dann eine längere Note“, „Achtel mit
    // Fähnchen“): Hat die Lösung eine davon, hat sie auch ein Ablenker. Etwa die Hälfte der Lösungen hat keine dieser Formen.
    const einzelFaehnchen = (x: { f: El[]; bar: El[] }) => {
      const gebalkt = new Set(balkenGruppen(x.bar, takt).flat());
      return x.f.some((e, j) => e.wert === 8 && !e.pause && !e.punkt && !gebalkt.has(vor.length + j));
    };
    const achtelVorn = (x: { f: El[] }) => x.f.length >= 2 && x.f[0].wert === 8 && !x.f[0].punkt && !x.f[1].pause && dauer(x.f[1]) > 2;
    // „kurz, lang, kurz“ (eine längere Note zwischen zwei kürzeren) wirkt wie die typische Synkope
    const kurzLangKurz = (x: { f: El[] }) => x.f.some((e, j) => j > 0 && j < x.f.length - 1 && dauer(e) > dauer(x.f[j - 1]) && dauer(e) > dauer(x.f[j + 1]));
    const formen = [einzelFaehnchen, achtelVorn, kurzLangKurz];
    const auffaellig = (x: { f: El[]; bar: El[] }) => formen.some((form) => form(x));
    const wuenschtPause = z.next() < 0.45;
    const wuenschtForm = z.next() < 0.5;
    const bevorzugt = synk.filter((x) => hatPause(x.f) === wuenschtPause);
    const gemischt = z.mischen(bevorzugt.length ? bevorzugt : synk);
    // Formen, die kein Ablenker haben kann (Lücke auf dem Schlag: „Achtel vorn, dann länger“, „kurz, lang, kurz“): eine
    // Lösung mit möglichst wenigen davon
    const unvermeidbar = formen.filter((form) => !ohne.some(form));
    const meiden = unvermeidbar.length > 0;
    const rang = (x: { f: El[]; bar: El[] }) => (meiden ? unvermeidbar.filter((form) => form(x)).length : auffaellig(x) === wuenschtForm ? 0 : 1);
    const kandidaten = [0, 1, 2, 3].flatMap((r) => gemischt.filter((x) => rang(x) === r));
    // Hat hier jede Synkope eine solche Form (etwa Lücke über zwei Zählzeiten ab dem Schlag: nur „Achtel, dann länger“),
    // diese Reihe seltener nehmen, sonst träfe „nimm die einzige mit kurzem Anfang“ ohne Zählen
    if (meiden && rang(kandidaten[0]) > 0 && z.next() < 0.6) continue;
    const endeStreng = z.next() < (stufe === 1 ? 0.4 : 0.3);
    const maxSynkZeichen = Math.max(...synk.map((x) => x.f.length));
    const ohneP = ohne.filter((x) => !hatPause(x.f));
    const mitP = ohne.filter((x) => hatPause(x.f));
    let sol = synk[0];
    let gew = ohne.slice(0, 3);
    let gefunden = false;
    for (const kandidat of kandidaten) {
      const einzeln = kandidat.f.length === 1;
      // nur Formen, die auch ein Ablenker haben kann (bei einer Lücke auf dem Schlag ist „Achtel vorn, dann länger“ immer eine Synkope)
      const kandFormen = formen.filter((form) => form(kandidat) && ohne.some(form));
      for (let k = 0; k < 120 && !gefunden; k++) {
        const streng = k < 40;
        // Hat die Lösung eine Pause, meist auch ein Ablenker (sonst wäre sie oft die einzige bunte Füllung mit drei Zeichenarten)
        const nP = mitP.length && ((hatPause(kandidat.f) && k < 60) || z.next() < 0.4) ? 1 : 0;
        const wahl = [...z.mischen(ohneP).slice(0, 3 - nP), ...z.mischen(mitP).slice(0, nP)];
        const verschieden = wahl.filter((x, i) => wahl.findIndex((y) => folgeSchluessel(y.f) === folgeSchluessel(x.f)) === i);
        if (verschieden.length < 3) continue;
        if (verschieden.some((x) => folgeSchluessel(x.f) === folgeSchluessel(kandidat.f))) continue;
        if (kandFormen.some((form) => !verschieden.some(form))) continue;
        // ebenso umgekehrt: Fehlt der Lösung eine Form, fehlt sie auch einem Ablenker (sonst wäre sie die einzige ohne)
        if ((stufe !== 3 || k < 80) && formen.some((form) => !form(kandidat) && verschieden.every(form))) continue;
        if (!verschieden.some((x) => (x.f.length === 1) === einzeln)) continue;
        if (streng && !verschieden.some((x) => (x.f.length === 1) !== einzeln)) continue;
        // Die Lösung ist nicht die einzige Füllung mit eigenem Anfang (Notenwert oder kurz/lang) und nicht die einzige mit
        // eigenem Ende. Ab einem „und“ geht oft nur eins von beiden (die lange Note auf dem „und“ steht vorn oder hinten):
        // dann je nach Aufgabe einmal der Anfang, einmal das Ende streng, damit keine der beiden Formen immer trifft.
        const vier = [kandidat, ...verschieden];
        const alleinEigen = (teil: (f: El[]) => string) => vier.every((y) => y === kandidat || teil(y.f) !== teil(kandidat.f));
        const art = (e: El) => (dauer(e) > 2 && !e.pause ? "lang" : "kurz");
        const anfangAllein = alleinEigen((f) => folgeSchluessel(f.slice(0, 1))) || alleinEigen((f) => art(f[0]));
        const endeAllein = alleinEigen((f) => folgeSchluessel(f.slice(-1))) || alleinEigen((f) => art(f[f.length - 1]));
        if (endeStreng ? endeAllein || (k < 40 && anfangAllein) : anfangAllein || (k < 40 && endeAllein)) continue;
        // Die Lösung hat nicht als einzige die meisten verschiedenen Notenwerte, und höchstens ein Ablenker besteht aus nur
        // einem Wert (sonst träfe „nimm die bunteste Füllung“ ohne Zählen)
        const vielfaltSol = vielfalt(kandidat.f);
        const gleichBunt = verschieden.filter((x) => vielfalt(x.f) >= vielfaltSol).length;
        if (gleichBunt < (k < 60 && stufe === 1 ? 2 : k < 100 ? 1 : 0)) continue;
        if (k < 100 && verschieden.filter((x) => vielfalt(x.f) === 1).length > 1) continue;
        // Kein Ablenker hat mehr Zeichen als jede mögliche Lösung (sonst träfe „nimm nie die längste Füllung“)
        if (k < 60 && verschieden.some((x) => x.f.length > maxSynkZeichen)) continue;
        if (hatPunkt(kandidat.f) !== verschieden.some((x) => hatPunkt(x.f)) && hatPunkt(kandidat.f)) continue;
        if (!hatPunkt(kandidat.f) && verschieden.every((x) => hatPunkt(x.f))) continue;
        sol = kandidat;
        gew = verschieden;
        gefunden = true;
      }
      if (gefunden) break;
    }
    if (!gefunden) continue;
    const optionBild = (f: El[]) => gruppeBild(f, takt, beginn);
    const falsche: Omit<Option, "id">[] = gew.map((x) => ({ text: folgeText(x.f), anzeige: optionBild(x.f), ...fuellHinweis(x.f, beginn, takt) }));
    const { optionen, richtig } = mischeOptionen(z, { text: folgeText(sol.f), anzeige: optionBild(sol.f) }, falsche);
    const stelle = synkopenStellen(sol.bar, takt)[0];
    const note = noten(sol.bar).find((n) => n.pos === stelle)!;
    const ueber = staerkereStelle(stelle, dauer(note.e), takt);
    const reiz: ZeilenElement[] = [...vor, { luecke: true, dauer: luecke }, ...nach];
    const einheit = zaehleinheit([luecke]);
    return {
      id: "mu7-synkope-luecke",
      seed,
      format: "S",
      ...kopf(ORT_ERKENNEN),
      titel: "Synkope bauen",
      auftrag: "Welche dieser Füllungen für die Lücke ergibt eine Synkope?",
      tipps: [
        DEFINITION,
        `Zähle „1 und 2 und“. ${staerkeSatz(takt)} Prüfe, ob eine Note der Lücke über eine stärkere Stelle als ihren Anfang hinausreicht.`,
        `In der Lücke ist Platz für ${dauerText(luecke, einheit)}. Prüfe bei jeder Antwort, ob die Note auf einer schwächeren Stelle beginnt und über eine stärkere hinwegreicht.`,
      ],
      erklaerung: `Mit „${sol.f.map(nomen).join(", ")}“ beginnt die ${nomen(note.e)} ${beiText(stelle)} und klingt über ${ueberText(ueber)} hinweg. Das ist eine Synkope. Bei den anderen gezeigten Füllungen ist das nicht so.`,
      reiz: zeileBild(reiz, takt),
      optionen,
      richtig,
    };
  }
  throw new Error("mu7-synkope-luecke: kein passendes Muster gefunden");
}

// ---------------------------------------------------------------- Einträge

export const JG7_5_EINTRAEGE: Katalogeintrag[] = [
  eintrag(ORT_ERKENNEN, {
    id: "mu7-synkope-stelle",
    format: "S",
    titel: "Wo beginnt die Synkope?",
    beschreibung: "In einem Takt mit genau einer Synkope die Note finden, die über eine stärkere Stelle hinwegklingt.",
    stufen: { 1: "4/4-Takt mit einfachen Mustern, auch Viertel, halbe, Viertel.", 2: "Dazu 2/4, 3/4 und Achtel plus punktierte Viertel.", 3: "Dazu Takte mit Pausen." },
    generator: synkopeStelleAufgabe,
  }),
  eintrag(ORT_ERKENNEN, {
    id: "mu7-synkope-erkennen",
    format: "S",
    titel: "Welcher Takt hat eine Synkope?",
    beschreibung: "Aus vier Takten derselben Taktart den mit einer Synkope wählen.",
    stufen: { 1: "4/4-Takt, regelmäßige Takte als Gegenbeispiel, auch mit Achtelpause.", 2: "Dazu 2/4, 3/4 und punktierte Rhythmen.", 3: "Dazu Viertelpausen und mehr Takte mit Pausen." },
    generator: synkopeErkennenAufgabe,
  }),
  eintrag(ORT_ERKENNEN, {
    id: "mu7-synkope-luecke",
    format: "S",
    titel: "Synkope bauen",
    beschreibung: "Die Füllung wählen, mit der in der Lücke eine Synkope entsteht.",
    stufen: { 1: "Lücke über zwei Zählzeiten im 4/4- und 3/4-Takt, auch ab einem „und“.", 2: "Lücke über eineinhalb oder zweieinhalb Zählzeiten, auch ab einem „und“.", 3: "Alle Taktarten, Lücke über eineinhalb bis drei Zählzeiten, auch Pausen." },
    generator: synkopeLueckeAufgabe,
  }),
];
