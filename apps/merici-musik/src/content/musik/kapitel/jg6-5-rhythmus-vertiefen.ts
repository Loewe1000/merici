/**
 * Jahrgang 6, Kapitel 5 „Rhythmus vertiefen“: Sechzehntel und Punktierung, 6/8-Takt und Takte prüfen, Auftakt.
 * Dauern rechnen in Sechzehnteln (Achtel 2, Viertel 4, punktierte Achtel 3, punktierte Viertel 6). Wörter: außerhalb des 6/8
 * „Zählzeit“, im 6/8 „Hauptschlag“, nie „Schlag“ oder „Hälfte“ (nur beim Punkt: „halbe Länge“).
 * Übungs-ids stehen als String-Literal in dieser Datei (der Selbsttest ordnet so zu). Bausteine: rhythmus-bau.ts.
 */
import {
  balkenGruppen, dauer, dauerText, einzeln, istZusammengesetzt, ohnePausenkette, pauseUeberSchlag, taktDauer, taktName, ueberspanntMitte, wertName, wertNameMitArtikel, zaehleinheit,
  type Taktart, type Zaehleinheit,
} from "@schule/noten/src/rhythmus";
import type { Level } from "../../types";
import type { Anzeige, AufgabeS, Option, ZeilenElement } from "../aufgaben";
import type { Katalogeintrag } from "../katalog";
import { zufall, type Zufall } from "../zufall";
import { eintrag, kopf, mischeOptionen } from "./hilfen";
import {
  BUCHSTABEN, bausteine, dauerHinweis, einzelOption, el, folgeSchluessel, folgeText, fuelle, gross, gruppeBild, mitEine, nomen,
  gesperrtMuster, realistisch, sechzehntelSelten, summe, summeText, waehleDauernRang, waehleNachDauer, zeileBild, zahlWort, type El,
} from "./rhythmus-bau";

export const ORT_SECHZEHNTEL = "jg6-5-1";
export const ORT_SECHSACHTEL = "jg6-5-2";
export const ORT_AUFTAKT = "jg6-5-3";

type Falsch = Omit<Option, "id">;

const T24: Taktart = { z: 2, n: 4 };
const T34: Taktart = { z: 3, n: 4 };
const T44: Taktart = { z: 4, n: 4 };
const T68: Taktart = { z: 6, n: 8 };

// ---------------------------------------------------------------- 5.1 Sechzehntel und Punktierung

// ---- mu6-sechzehntel-zaehlzeit: eine Zählzeit füllen

const ZZ_SICHTBAR: Record<Level, El[][]> = {
  1: bausteine("4", "8 8"),
  2: bausteine("4", "8 8", "8 16 16", "16 16 8", "16 8 16", "16 16 16 16"),
  3: bausteine("4", "8 8", "8 16 16", "16 16 8", "16 8 16", "16 16 16 16"),
};
const ZZ_LOESUNG: Record<Level, El[][]> = {
  1: bausteine("16 16 16 16", "8 16 16", "16 16 8", "16 8 16", "8 8"),
  2: bausteine("16 16 16 16", "8 16 16", "16 16 8", "16 8 16", "8 8"),
  3: bausteine("16 16 16 16", "8 16 16", "16 16 8", "16 8 16", "8 8", "16 16 16 r16", "8 16 r16", "r16 16 16 16", "16 r16 16 16", "r16 16 8"),
};
/**
 * Ablenker nach Gesamtdauer; in Stufe 3 ist die Dauer 5 immer „Pause vergessen“ (die Noten allein ergeben vier).
 * Kurze Gruppen gibt es auch mit vielen Noten, lange auch mit wenigen, damit die Notenzahl nichts verrät.
 */
const ZZ_ABLENKER: Record<number, El[][]> = {
  2: bausteine("16 16", "8"),
  3: bausteine("8 16", "16 8", "16 16 16"),
  5: bausteine("16 16 16 16 16", "8 8 16", "8 16 8", "16 8 8", "8 16 16 16"),
  6: bausteine("8 8 8", "4 8", "8 4", "16 16 8 8", "8 16 16 8", "8 8 16 16", "16 8 16 8", "16 16 16 16 8", "8 16 16 16 16"),
  8: bausteine("4 4", "8 8 4", "4 8 8", "8 8 8 8"),
};
const ZZ_ABLENKER_PAUSE: Record<number, El[][]> = {
  2: bausteine("16 16", "8", "16 r16"),
  3: bausteine("8 16", "16 8", "16 16 16", "16 16 r16", "8 r16", "16 r16 16"),
  5: bausteine("8 16 16 r16", "16 16 16 16 r16", "8 8 r16", "16 8 16 r16"),
  6: bausteine("8 8 8", "4 8", "8 4", "16 16 8 8", "8 16 16 8", "8 8 16 16", "16 8 16 8", "16 16 16 16 8", "8 16 16 r16 16", "16 r16 8 8"),
  8: bausteine("4 4", "8 8 4", "4 8 8", "8 8 8 8", "8 r8 4"),
};

/** Ist `lang` die Folge `kurz` mit genau einem Zeichen mehr (an beliebiger Stelle)? */
function einsMehr(lang: readonly El[], kurz: readonly El[]): boolean {
  if (lang.length !== kurz.length + 1) return false;
  const k = folgeSchluessel(kurz);
  return lang.some((_, i) => folgeSchluessel(lang.filter((__, j) => j !== i)) === k);
}

function zaehlzeitAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(stufe === 3 ? seed + 104729 : seed);
  const takt = stufe === 1 ? z.pick([T24, T34]) : z.pick([T34, T44]);
  let beats: El[][] = [];
  let loesung: El[] = [];
  let luecke = 0;
  for (let versuch = 0; versuch < 100; versuch++) {
    luecke = z.int(0, takt.z - 1);
    // die Lösungsmuster wechseln reihum mit dem Seed, damit nicht dasselbe Muster gehäuft kommt
    loesung = ZZ_LOESUNG[stufe][seed % ZZ_LOESUNG[stufe].length];
    beats = Array.from({ length: takt.z }, (_, i) => (i === luecke ? loesung : z.pick(ZZ_SICHTBAR[stufe])));
    if (stufe === 3 && beats.some((b, i) => i !== luecke && folgeSchluessel(b) === folgeSchluessel(loesung))) continue;
    if (realistisch(beats.flat())) break;
  }
  const reiz = beats.flatMap((b, i): ZeilenElement[] => (i === luecke ? [{ luecke: true, dauer: 4 }] : b));
  // Die Lösung liegt nach Dauer und nach Notenzahl gleich oft an jeder Rangstelle (Ziel-Rang gewürfelt), meist hat ein Ablenker
  // genauso viele Noten wie die Lösung. Keiner ist nur die Lösung mit einer Note mehr oder weniger (sonst stünde sie in der
  // Mitte einer Dreierfolge wie 8 16 / 8 16 16 / 8 16 16 16). Höchstens ein Ablenker mit ungerader Dauer (die Lösung hat immer
  // eine gerade Zahl Sechzehntel, Pausen mitgezählt) und höchstens einer mit sechs Sechzehnteln.
  const abl = stufe === 3 ? ZZ_ABLENKER_PAUSE : ZZ_ABLENKER;
  const pool = Object.values(abl).flat();
  const nah = (g: readonly El[]) => einsMehr(g, loesung) || einsMehr(loesung, g);
  const ungerade = (g: readonly El[]) => summe(g) % 2 === 1;
  const n16 = (g: readonly El[]) => g.filter((e) => e.wert === 16 && !e.pause).length;
  const gerade16 = (g: readonly El[]) => g.length > 1 && n16(g) > 0 && n16(g) % 2 === 0;
  // Rang 2 (zwei Ablenker kürzer) entsteht auch als Ersatz, wenn ein anderer Rang nicht geht, deshalb wird er seltener gewürfelt
  const zielDauer = z.pick([0, 0, 1, 1, 2, 3, 3]);
  const zielZahl = z.pick([0, 0, 1, 1, 2, 3, 3]);
  const kandidaten = pool.filter((g) => !nah(g) && folgeSchluessel(g) !== folgeSchluessel(loesung));
  const wertung = (d: El[][]): number => {
    if (new Set(d.map((g) => folgeSchluessel(g))).size < 3) return Infinity;
    // nur wenn alle drei Ablenker kürzer sein sollen, reicht eine ungerade Dauer nicht (es gibt zu wenig kurze Gruppen)
    if (d.filter(ungerade).length > (zielDauer === 3 ? 2 : 1) || d.filter((g) => summe(g) === 6).length > 1) return Infinity;
    const vorD = d.filter((g) => summe(g) < 4).length;
    const vorZ = d.filter((g) => g.length < loesung.length).length;
    const gleichZahl = d.some((g) => g.length === loesung.length) ? 0 : 1;
    // „mehrere Noten mit gerader Zahl Sechzehntel“ soll nicht meist die Lösung treffen
    const geradeFehlt = Math.max(0, (gerade16(loesung) ? 2 : 1) - d.filter(gerade16).length) * 1.5;
    return 2 * Math.abs(vorD - zielDauer) + Math.abs(vorZ - zielZahl) + gleichZahl + geradeFehlt;
  };
  let gruppen: El[][] = [];
  let beste = Infinity;
  for (let v = 0; v < 400 && beste > 0; v++) {
    const d = z.mischen(kandidaten).slice(0, 3);
    const w = wertung(d);
    if (w < beste) {
      beste = w;
      gruppen = d;
    }
  }
  const falsche: Falsch[] = gruppen.map((gruppe) => {
    const d = summe(gruppe);
    const pauseVergessen = stufe === 3 && d === 5 && gruppe.some((e) => e.pause);
    return {
      text: folgeText(gruppe),
      anzeige: gruppeBild(gruppe, T24),
      hinweis: pauseVergessen
        ? `Diese Gruppe dauert mit der Pause ${d} Sechzehntel. Passt das zu den anderen Zählzeiten des Takts?`
        : `Diese Gruppe dauert ${d} Sechzehntel. Passt das zu den anderen Zählzeiten des Takts?`,
      fehlercode: pauseVergessen ? "pause-vergessen" : d < 4 ? "zaehlzeit-zu-kurz" : "zaehlzeit-zu-lang",
    };
  });
  const { optionen, richtig } = mischeOptionen(z, { text: folgeText(loesung), anzeige: gruppeBild(loesung, T24) }, falsche);
  return {
    id: "mu6-sechzehntel-zaehlzeit",
    seed,
    format: "S",
    ...kopf(ORT_SECHZEHNTEL),
    titel: "Eine Zählzeit füllen",
    auftrag: "Welche Gruppe gehört in die Lücke, damit der Takt voll ist?",
    tipps: [
      "Wie viele Sechzehntel passen in eine Viertel?",
      stufe === 3
        ? "Zähle bei jeder Antwort die Dauer zusammen: Eine Achtel zählt wie zwei Sechzehntel, Pausen zählen mit. Sechzehntel zählst du „1 e und e“."
        : "Zähle bei jeder Antwort die Dauer zusammen: Eine Achtel zählt wie zwei Sechzehntel. Sechzehntel zählst du „1 e und e“.",
      "In deiner Lücke fehlt genau eine Zählzeit, also vier Sechzehntel. Suche die Antwort, die zusammen vier ergibt.",
    ],
    erklaerung: `Eine Viertel besteht aus vier Sechzehnteln. Die richtige Gruppe ergibt zusammen genau eine Zählzeit:\n${summeText(loesung)} = 4 Sechzehntel`,
    reiz: zeileBild(reiz, takt),
    optionen,
    richtig,
  };
}

// ---- mu6-punkt-zerlegen: der Punkt verlängert

interface PunktDef {
  p: El;
  basis: El;
  teil: El;
  abl: { els: El[]; code: string }[];
}
const PUNKT_NACHSATZ = "Prüfe, wie viel der Punkt zur Note dazugibt.";
const PUNKT_DEFS: PunktDef[] = [
  {
    p: el("8.")[0], basis: el("8")[0], teil: el("16")[0],
    abl: [
      { els: el("8 8"), code: "punkt-verdoppelt" },
      { els: el("4 16"), code: "punkt-zu-gross" },
      { els: el("16 16"), code: "punkt-falscher-wert" },
      { els: el("4 8"), code: "punkt-zu-gross" },
      { els: el("2 8"), code: "punkt-zu-gross" },
    ],
  },
  {
    p: el("4.")[0], basis: el("4")[0], teil: el("8")[0],
    abl: [
      { els: el("4 4"), code: "punkt-verdoppelt" },
      { els: el("4 16"), code: "punkt-zu-klein" },
      { els: el("8 16"), code: "punkt-falscher-wert" },
      { els: el("8 8"), code: "punkt-falscher-wert" },
      { els: el("2 8"), code: "punkt-zu-gross" },
      { els: el("4 2"), code: "punkt-zu-gross" },
    ],
  },
  {
    p: el("2.")[0], basis: el("2")[0], teil: el("4")[0],
    abl: [
      { els: el("2 2"), code: "punkt-verdoppelt" },
      { els: el("2 8"), code: "punkt-zu-klein" },
      { els: el("4 8"), code: "punkt-falscher-wert" },
      { els: el("4 4"), code: "punkt-falscher-wert" },
      { els: el("2 16"), code: "punkt-zu-klein" },
      { els: el("16 8"), code: "punkt-falscher-wert" },
    ],
  },
];
/** Gezeigte Paare der Richtung C: punktierte Note plus Teil, Summe als einzelne Note */
const PUNKT_C: { paar: El[]; summe: El }[] = [
  { paar: el("4. 8"), summe: el("2")[0] },
  { paar: el("2. 4"), summe: el("1")[0] },
  { paar: el("8. 16"), summe: el("4")[0] },
];
/** Zwei gleiche Noten, zusammen die nächstlängere Note ohne Punkt */
const PUNKT_GLEICH: { paar: El[]; summe: El }[] = [
  { paar: el("16 16"), summe: el("8")[0] },
  { paar: el("8 8"), summe: el("4")[0] },
  { paar: el("4 4"), summe: el("2")[0] },
  { paar: el("2 2"), summe: el("1")[0] },
];
/** nächstlängere unpunktierte Note */
const NAECHSTE: Record<number, El> = { 3: el("4")[0], 4: el("2")[0], 6: el("2")[0], 8: el("1")[0], 12: el("1")[0] };
const PUNKT_POOL = el("16 8 8. 4 4. 2 2. 1");

/** „eine Achtelnote, eine Achtelnote und eine Achtelpause“ */
const aufzaehlung = (els: readonly El[]) => {
  const teile = els.map((e) => wertNameMitArtikel(e));
  return teile.length > 1 ? `${teile.slice(0, -1).join(", ")} und ${teile[teile.length - 1]}` : teile[0];
};

const paarText = (a: El, b: El) => `${gross(wertName(a))} und ${wertName(b)}`;

function punktZerlegenAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const richtungA = stufe === 1 || (stufe === 3 && z.next() < 0.3);
  const umdrehen = <T,>(paar: readonly T[]): T[] => (z.next() < 0.5 ? [...paar] : [...paar].reverse());
  let auftrag: string;
  let reiz: Anzeige;
  let richtigOption: Omit<Option, "id">;
  let falsche: Falsch[];
  let tipps: [string, string, string];
  let erklaerung: string;
  if (richtungA) {
    const def = z.pick(PUNKT_DEFS);
    const paarOption = (els: El[]): Falsch => ({ text: paarText(els[0], els[1]), anzeige: gruppeBild(els, T44) });
    auftrag = "Welche zwei Noten dauern zusammen so lang wie diese punktierte Note?";
    reiz = zeileBild([def.p], undefined);
    richtigOption = paarOption(umdrehen([def.basis, def.teil]));
    // Mindestens zwei Ablenker enthalten die Grundnote mit einer anderen Note, der Zwilling (Grundnote doppelt) nur manchmal.
    // Sonst träfe „das Paar mit dem Namen der punktierten Note, aber ohne zwei gleiche Noten“ ohne Rechnen oft.
    const zwilling = (a: { els: El[] }) => folgeSchluessel([a.els[0]]) === folgeSchluessel([a.els[1]]);
    const mitBasis = (a: { els: El[] }) => !zwilling(a) && a.els.some((e) => folgeSchluessel([e]) === folgeSchluessel([def.basis]));
    const zweiMitBasis = z.auswahl(def.abl.filter(mitBasis), 2);
    // dazu immer ein Paar aus zwei benachbarten Notenwerten (eine doppelt so lang wie die andere) wie die Lösung
    const nachbarn = (a: { els: El[] }) => dauer(a.els[0]) === 2 * dauer(a.els[1]) || dauer(a.els[1]) === 2 * dauer(a.els[0]);
    const rest = def.abl.filter((a) => !zweiMitBasis.includes(a) && (z.next() < 0.4 || !zwilling(a) || folgeSchluessel(a.els) !== folgeSchluessel([def.basis, def.basis])));
    const restNachbarn = zweiMitBasis.some(nachbarn) ? [] : rest.filter(nachbarn);
    falsche = [...zweiMitBasis, z.pick(restNachbarn.length ? restNachbarn : rest)].map((a) => ({ ...paarOption(umdrehen(a.els)), hinweis: `Diese beiden Noten dauern zusammen ${dauerText(summe(a.els), "sechzehntel")}. ${PUNKT_NACHSATZ}`, fehlercode: a.code }));
    tipps = [
      "Ein Punkt hinter der Note verlängert sie.",
      "Der Punkt verlängert um die halbe Länge der Note. Halbiere die Note, dann hast du den Teil, der dazukommt.",
      `Halbiere hier die ${nomen(def.basis)}: Das gibt den Teil, der dazukommt. Suche die Antwort mit diesem zusätzlichen Wert.`,
    ];
    erklaerung = `Der Punkt verlängert die Note um die halbe Länge. ${gross(mitEine(def.p))} dauert so lang wie ${mitEine(def.basis)} plus ${mitEine(def.teil)}:\n${dauer(def.basis)} + ${dauer(def.teil)} = ${dauer(def.p)} Sechzehntel`;
  } else {
    // Richtung B (zwei gleich lange Teile der Punktierung) und C (punktierte Note plus Teil)
    // Stufe 2 und 3 mischen auch zwei gleiche Noten, die zusammen eine unpunktierte Note ergeben (die Lösung hat dann keinen Punkt)
    const gleich = z.next() < (stufe === 2 ? 0.4 : 0.25);
    const paar = gleich
      ? z.pick(PUNKT_GLEICH)
      : stufe === 2 ? (() => { const d = z.pick(PUNKT_DEFS); return { paar: [d.basis, d.teil], summe: d.p }; })() : z.pick(PUNKT_C);
    const sichtbar = umdrehen(paar.paar);
    const summeEl = paar.summe;
    const laengere = paar.paar[0];
    // Die Tipps sind für beide Arten gleich, damit sie nicht verraten, ob die Lösung einen Punkt hat
    tipps = [
      "Wie viele Sechzehntel dauert jede der beiden Noten?",
      "Addiere die beiden Dauern. Dann suchst du die Note, die genau so lang dauert.",
      "Prüfe, ob die Summe zu einer Note passt, die du kennst. Auch eine Note mit Punkt kann passen.",
    ];
    const verd = summeEl.punkt ? NAECHSTE[dauer(summeEl)] : undefined;
    const vergessen = laengere;
    // Mindestens ein Ablenker mit Punkt, damit die Lösung nicht an der einzigen punktierten Note zu erkennen ist
    const punktAblenker = [z.pick(el("8. 4. 2.").filter((e) => dauer(e) !== dauer(summeEl) && e !== verd))];
    const gewaehlt = waehleDauernRang(z, PUNKT_POOL, summeEl, 3, [vergessen, ...(verd ? [verd] : []), ...punktAblenker]);
    auftrag = "Welche einzelne Note dauert so lang wie diese beiden zusammen?";
    reiz = zeileBild(sichtbar, T44, { ohneAngabe: true });
    richtigOption = einzelOption(summeEl);
    falsche = gewaehlt.map((e): Falsch => {
      const schluessel = folgeSchluessel([e]);
      if (schluessel === folgeSchluessel([vergessen])) {
        return einzelOption(e, "Diese Note dauert so lang wie nur eine der beiden Noten. Die andere gehört dazu.", "note-vergessen");
      }
      return einzelOption(e, `Diese Note dauert ${dauerText(dauer(e), "sechzehntel")}. Addiere die Dauern der beiden Noten in Sechzehnteln.`, verd && schluessel === folgeSchluessel([verd]) ? "punkt-verdoppelt" : "punkt-falscher-wert");
    });
    const punktiert = stufe === 2 ? summeEl : paar.paar[0].punkt ? paar.paar[0] : summeEl;
    erklaerung = gleich
      ? `Zwei gleiche Noten ergeben zusammen die nächstlängere Note, ganz ohne Punkt. ${gross(mitEine(paar.paar[0]))} plus ${mitEine(paar.paar[1])}:\n${summeText(paar.paar)} = ${dauer(summeEl)} Sechzehntel, das ist ${mitEine(summeEl)}.`
      : stufe === 2
      ? `Der Punkt verlängert die Note um die halbe Länge. ${gross(mitEine(summeEl))} dauert so lang wie ${mitEine(paar.paar[0])} plus ${mitEine(paar.paar[1])}:\n${summeText(paar.paar)} = ${dauer(summeEl)} Sechzehntel`
      : `Der Punkt verlängert die Note um die halbe Länge. ${gross(mitEine(punktiert))} und ${mitEine(paar.paar[1])} sind zusammen ${dauer(summeEl)} Sechzehntel lang:\n${summeText(paar.paar)} = ${dauer(summeEl)}\nDas ist ${mitEine(summeEl)}.`;
  }
  const { optionen, richtig } = mischeOptionen(z, richtigOption, falsche);
  return {
    id: "mu6-punkt-zerlegen",
    seed,
    format: "S",
    ...kopf(ORT_SECHZEHNTEL),
    titel: "Der Punkt verlängert",
    auftrag,
    tipps,
    erklaerung,
    reiz,
    optionen,
    richtig,
  };
}

// ---- mu6-punkt-takt: punktierten Rhythmus ergänzen

const PT_NOTEN = el("16 8 8. 4 4. 2");
const PT_PAUSEN = el("r16 r8 r4 r2");
const PT_NEUTRAL = bausteine("4", "8 8");
const PT_STUFE: Record<Level, El[][]> = {
  1: [...PT_NEUTRAL, ...bausteine("8. 16")],
  2: [...PT_NEUTRAL, ...bausteine("8. 16", "4. 8")],
  3: [...PT_NEUTRAL, ...bausteine("8. 16", "4. 8", "16 16 8", "8 16 16", "16 16 16 16", "16 8 16")],
};
const istPunkt = (e: El) => !!e.punkt && !e.pause;

/**
 * Ablenker für eine Leiter von Notenwerten: Die Lösung liegt gleich oft an erster, zweiter, dritter und vierter Rangstelle
 * (der Länge nach), soweit der Pool es zulässt. Vorrangige Ablenker kommen nur dazu, wenn sie zur gewürfelten Rangstelle
 * passen. Sonst träfe „nimm die zweitkürzeste Note“ ohne Rechnen oft.
 */
function waehleRangGleich(z: Zufall, pool: readonly El[], loesung: El, anzahl: number, vorrang: readonly El[] = [], hintenGewicht: number | ((r: number) => number) = 1): El[] {
  const kuerzer = (e: El) => dauer(e) < dauer(loesung);
  const distinct = (liste: readonly El[]) => liste.filter((e, i) => dauer(e) !== dauer(loesung) && liste.findIndex((x) => dauer(x) === dauer(e)) === i);
  const vor = distinct(vorrang).slice(0, anzahl);
  const kurzAlle = distinct(pool.filter(kuerzer)).length;
  const langAlle = distinct(pool.filter((e) => !kuerzer(e))).length;
  const raenge = [...Array(anzahl + 1).keys()].filter((r) => r <= kurzAlle && anzahl - r <= langAlle);
  if (!raenge.length) return waehleDauernRang(z, pool, loesung, anzahl, vorrang);
  // Mit `hintenGewicht` > 1 kommen hintere Rangstellen öfter dran (wenn kurze Lösungen sonst meist vorn lägen); als Funktion
  // ein Gewicht je Rangstelle
  const gewicht = (r: number) => (typeof hintenGewicht === "number" ? hintenGewicht ** r : hintenGewicht(r));
  let wurf = z.next() * raenge.reduce((s0, r0) => s0 + gewicht(r0), 0);
  const r = raenge.find((r0) => (wurf -= gewicht(r0)) < 0) ?? raenge[raenge.length - 1];
  const gewaehlt: El[] = [];
  const frei = (e: El) => dauer(e) !== dauer(loesung) && !gewaehlt.some((g) => dauer(g) === dauer(e));
  for (const e of vor) if (frei(e) && (kuerzer(e) ? gewaehlt.filter(kuerzer).length < r : gewaehlt.filter((g) => !kuerzer(g)).length < anzahl - r)) gewaehlt.push(e);
  const gemischt = z.mischen(pool);
  for (const wollKurz of [true, false]) {
    const ziel = wollKurz ? r : anzahl - r;
    while (gewaehlt.filter((g) => kuerzer(g) === wollKurz).length < ziel) {
      const e = gemischt.find((k) => frei(k) && kuerzer(k) === wollKurz);
      if (!e) break;
      gewaehlt.push(e);
    }
  }
  return gewaehlt;
}

function punktTaktAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const takt = z.pick([T24, T34, T44]);
  const voll = taktDauer(takt);
  // Mehrere Möglichkeiten sammeln und nach der Dauer der Lösung auswählen, damit die Lösung nicht meist die kleinste Note ist
  const moegl: { bar: El[]; index: number; pause: boolean }[] = [];
  for (let versuch = 0; versuch < 60 && moegl.length < 24; versuch++) {
    const kandidat = fuelle(z, voll, PT_STUFE[stufe], (f) => {
      const p8 = f.filter((e) => istPunkt(e) && e.wert === 8).length;
      if (stufe === 1) return p8 === 1 && f.every((e) => !(istPunkt(e) && e.wert === 4));
      return f.some((e) => istPunkt(e));
    });
    if (!kandidat) continue;
    if (stufe === 1) {
      // die Lücke liegt an der punktierten Achtel, an der Sechzehntel danach oder (seltener) an einer anderen Note
      const i = kandidat.findIndex(istPunkt);
      const weitere = kandidat.map((_, j) => j).filter((j) => j !== i && j !== i + 1);
      const index = z.next() < 0.3 && weitere.length ? z.pick(weitere) : z.next() < 0.5 ? i : i + 1;
      moegl.push({ bar: kandidat, index, pause: false });
      continue;
    }
    const pausen = z.next() < (stufe === 2 ? 0.3 : 0.4);
    const moeglich = kandidat.map((e, i) => ({ e, i })).filter(({ e, i }) => (pausen ? !e.punkt && [4, 8, 16].includes(e.wert) : true) && (stufe !== 3 || kandidat.length < 3 || (i > 0 && i < kandidat.length - 1)));
    if (moeglich.length === 0) continue;
    const gewaehlt = z.pick(moeglich);
    const mitPause = pausen ? kandidat.map((e, i) => (i === gewaehlt.i ? { ...e, pause: true as const } : e)) : kandidat;
    if (pausen && !realistisch(mitPause)) continue;
    moegl.push({ bar: mitPause, index: gewaehlt.i, pause: pausen });
  }
  const wahl = moegl.length ? waehleNachDauer(z, moegl, (m) => dauer(m.bar[m.index]) + (m.pause ? 100 : 0), sechzehntelSelten) : { bar: el("8. 16 4"), index: 1, pause: false };
  const bar = wahl.bar;
  const index = wahl.index;
  const loesung = bar[index];
  const pausenLuecke = wahl.pause;
  const pool = pausenLuecke ? PT_PAUSEN : PT_NOTEN;
  const sichtbar = bar.filter((_, i) => i !== index);
  // Wer den Punkt einer sichtbaren punktierten Note nicht mitzählt, rechnet die Lücke um deren Punktwert zu lang
  const punktWert = sichtbar.filter(istPunkt).reduce((s0, e) => s0 + dauer(e) / 3, 0);
  const uebersehen = punktWert > 0 ? pool.find((e) => dauer(e) === dauer(loesung) + punktWert) : undefined;
  const fein = stufe === 3 ? pool.filter((e) => Math.abs(dauer(e) - dauer(loesung)) <= 1) : [];
  const gewaehlt = waehleRangGleich(z, pool, loesung, 3, [...(uebersehen ? [uebersehen] : []), ...fein], stufe === 1 ? 1.5 : 1);
  const falsche: Falsch[] = gewaehlt.map((e) => {
    if (uebersehen && dauer(e) === dauer(uebersehen)) {
      return einzelOption(e, `Diese Länge entsteht, wenn du ${sichtbar.filter(istPunkt).length > 1 ? "die Punkte der punktierten Noten" : "den Punkt der punktierten Note"} nicht mitzählst.`, "punkt-uebersehen");
    }
    const h = dauerHinweis(e, loesung, "Wie viele Sechzehntel fehlen im Takt noch?");
    return einzelOption(e, h.hinweis, h.fehlercode);
  });
  const { optionen, richtig } = mischeOptionen(z, einzelOption(loesung), falsche);
  const luecke: ZeilenElement[] = bar.map((e, i) => (i === index ? { luecke: true, dauer: dauer(e) } : e));
  const da = voll - dauer(loesung);
  return {
    id: "mu6-punkt-takt",
    seed,
    format: "S",
    ...kopf(ORT_SECHZEHNTEL),
    titel: "Punktierten Rhythmus ergänzen",
    auftrag: pausenLuecke ? "Hier fehlt eine Pause. Welche?" : "Welche Note gehört in die Lücke, damit der Takt voll ist?",
    tipps: [
      "Zähle zuerst, wie viel Zeit der Takt hat, und dann, wie viel schon da ist.",
      `Ein ${taktName(takt)} hat ${voll} Sechzehntel. Eine Viertel dauert 4, eine Achtel 2, eine Sechzehntel 1, eine punktierte Achtel 3 und eine punktierte Viertel 6 Sechzehntel.`,
      `Zähle zusammen, was ohne Lücke da steht, und ziehe es von ${voll} ab. Der Rest passt in die Lücke.`,
    ],
    erklaerung: `Ein ${taktName(takt)} hat ${voll} Sechzehntel. Ohne die Lücke stehen ${da} da, ${dauer(loesung) === 1 ? "es fehlt 1 Sechzehntel" : `es fehlen ${dauer(loesung)} Sechzehntel`}. Das ist ${mitEine(loesung)}.`,
    reiz: zeileBild(luecke, takt),
    optionen,
    richtig,
  };
}

// ---------------------------------------------------------------- 5.2 6/8-Takt und Takte prüfen

/** Muster für einen Hauptschlag (sechs Sechzehntel, nie über die Taktmitte hinaus) */
const HS_MUSTER = bausteine("8 8 8", "8 r8 8", "4 8", "8 4", "r8 8 8", "8 8 r8", "4.", "4 r8", "r4 8");
const hsZaehl = (hs: readonly El[]) => hs.length;

/** Hauptschläge auch mit Sechzehnteln: In ihnen ist die Hälfte der Zeichen nicht die Hälfte der Dauer */
const HS_MUSTER_16 = bausteine("16 16 8 8", "8 8 16 16", "8 16 16 8", "8. 16 8", "16 16 16 16 8", "8 16 16 16 16");
const HS_ALLE = [...HS_MUSTER, ...HS_MUSTER_16];

/**
 * Zwei Hauptschläge, deren Zeichenzahl meist deutlich verschieden ist (Abstand mindestens zwei mit Wahrscheinlichkeit `pFern`).
 * Sonst stünde der zweite Hauptschlag meist genau in der hinteren Hälfte der Zeichen, und „teile nach der Zahl der Zeichen“
 * träfe ohne Wissen über Notenwerte. `gewichtB[i]`: Gewicht für i + 1 Zeichen im zweiten Hauptschlag.
 */
function hsPaarVerschieden(z: Zufall, gewichtB: readonly number[], pFern: number): [El[], El[]] {
  let wurf = z.next() * gewichtB.reduce((x, y) => x + y, 0);
  const b = gewichtB.findIndex((g) => (wurf -= g) < 0) + 1 || 3;
  const fern = z.next() < pFern;
  const pool2 = HS_ALLE.filter((m) => m.length === b);
  const pool1 = HS_ALLE.filter((m) => (fern ? Math.abs(m.length - b) >= 2 : Math.abs(m.length - b) <= 1));
  const mit16 = (m: readonly El[]) => m.some((e) => e.wert === 16);
  // höchstens ein Hauptschlag mit Sechzehnteln
  for (let v = 0; v < 200; v++) {
    const zweite = z.pick(pool2.length ? pool2 : HS_MUSTER);
    const erste = z.pick(pool1.length ? pool1 : HS_ALLE);
    if (!(mit16(erste) && mit16(zweite)) && folgeSchluessel(erste) !== folgeSchluessel(zweite) && realistisch([...erste, ...zweite])) return [erste, zweite];
  }
  return zweiHauptschlaege(z);
}

/** Zwei verschiedene Hauptschläge als Takt (höchstens eine Pause, mindestens zwei Noten) */
function zweiHauptschlaege(z: Zufall, pool1: El[][] = HS_MUSTER, pool2: El[][] = HS_MUSTER): [El[], El[]] {
  for (let v = 0; v < 200; v++) {
    const a = z.pick(pool1);
    const b = z.pick(pool2);
    if (folgeSchluessel(a) !== folgeSchluessel(b) && realistisch([...a, ...b])) return [a, b];
  }
  return [el("8 8 8"), el("4 8")];
}

const HS_TIPP_1 = "Im 6/8 zählst du nicht sechs, sondern zwei Hauptschläge. Eine Gruppe aus drei Achteln heißt Hauptschlag.";
const HS_TIPP_2 = "Teile jeden Takt in zwei gleich große Gruppen aus je drei Achteln. Eine Viertel zählt dabei zwei Achtel, eine punktierte Viertel drei.";
const HS_ERKLAERUNG = "Der 6/8-Takt ist ein zusammengesetzter Takt: Er hat sechs Achtel, die in zwei Gruppen zu je drei gehören. Jede Gruppe ist ein Hauptschlag und dauert so lang wie eine punktierte Viertel. Der erste Hauptschlag beginnt auf dem ersten Achtel, der zweite auf dem vierten.";

type HsKand = { els: El[]; hinweis: string; code: string; kuerzer: boolean };
const HS_ZU_FRUEH = "Diese Gruppe beginnt vor dem vierten Achtel. Zähle vom Taktanfang genau drei Achtel ab, danach beginnt der zweite Hauptschlag.";
const HS_ZU_SPAET = "Diese Gruppe beginnt nach dem vierten Achtel. Zähle vom Taktanfang genau drei Achtel ab, danach beginnt der zweite Hauptschlag.";

/** Gruppen, die bis zum Taktende reichen, aber zu früh oder zu spät beginnen (`kuerzer`: beginnt zu spät) */
function hsEndKandidaten(hs1: readonly El[], hs2: readonly El[]): HsKand[] {
  const bar = [...hs1, ...hs2];
  const roh: HsKand[] = [];
  for (let i = 1; i < bar.length; i++) {
    // nur Gruppen, die auf einem Achtel beginnen
    if (i === hs1.length || summe(bar.slice(0, i)) % 2 === 1) continue;
    roh.push({ els: bar.slice(i), hinweis: i > hs1.length ? HS_ZU_SPAET : HS_ZU_FRUEH, code: "gruppe-verschoben", kuerzer: i > hs1.length });
  }
  // eine Gruppe nur aus einer Pause ist keine sinnvolle Antwort; eine Gruppe, in der eine Viertelpause allein gezeigt über die
  // Grenze der Hauptschläge reichte, auch nicht
  return roh.filter((k, i) => k.els.some((e) => !e.pause) && !pauseUeberSchlag(k.els, T68) && folgeSchluessel(k.els) !== folgeSchluessel(hs2) && roh.findIndex((x) => folgeSchluessel(x.els) === folgeSchluessel(k.els)) === i);
}

/**
 * Stufe 1: Welche Gruppe ist der zweite Hauptschlag? Ablenker, die bis zum Taktende reichen, sind Pflicht (sonst wäre die
 * Lösung die einzige Antwort, mit der der Takt endet). Erst der Takt (meist mit deutlich verschieden vielen Zeichen in den
 * beiden Hauptschlägen), dann wie viele Ablenker bis zum Taktende reichen (k) und wie viele davon kürzer sind als die Lösung
 * (Rang). Die hintere Hälfte der Zeichen steht meist mit zur Wahl, wenn sie falsch ist. Den Rest füllen die erste Gruppe und
 * eine Gruppe, die richtig beginnt, aber zu früh aufhört.
 */
function hauptschlaegeStufe1(z: Zufall): { hs1: El[]; hs2: El[]; falsche: Falsch[] } {
  let hs1: El[] = el("8 8 8");
  let hs2: El[] = el("4 8");
  let wahl: HsKand[] = [];
  for (let v = 0; v < 300 && wahl.length === 0; v++) {
    [hs1, hs2] = hsPaarVerschieden(z, [0.12, 0.3, 0.3, 0.2, 0.08], 0.75);
    const kand = hsEndKandidaten(hs1, hs2);
    const nKurz = kand.filter((x) => x.kuerzer).length;
    const nLang = kand.length - nKurz;
    const raenge = (k: number) => [0, 1, 2, 3].filter((r) => r <= nKurz && r <= k && k - r <= nLang);
    // Takte mit nur einem Endstück-Ablenker, der zu spät beginnt, seltener: sonst wäre bei zwei Endstücken meist das längere richtig
    if (kand.length === 1 && kand[0].kuerzer && z.next() < 0.6) continue;
    const gewichtK = ([[1, 1], [2, 4], [3, 2]] as const).filter(([kk]) => raenge(kk).length > 0);
    if (!gewichtK.length) continue;
    let wurf = z.next() * gewichtK.reduce((s0, [, g]) => s0 + g, 0);
    const k = gewichtK.find(([, g]) => (wurf -= g) < 0)?.[0] ?? gewichtK[0][0];
    const rang = z.pick(raenge(k));
    const n = hs1.length + hs2.length;
    const haelften = new Set([Math.floor(n / 2), Math.ceil(n / 2)].filter((h) => h !== hs2.length).map((h) => folgeSchluessel([...hs1, ...hs2].slice(n - h))));
    const passend: HsKand[][] = [];
    for (let maske = 1; maske < 1 << kand.length; maske++) {
      const t = kand.filter((_, i) => maske & (1 << i));
      if (t.length === k && t.filter((x) => x.kuerzer).length === rang) passend.push(t);
    }
    // die hintere Hälfte der Zeichen (wenn falsch) meist dabei, damit „teile nach der Zahl der Zeichen“ in die Falle geht
    const mitHaelfte = passend.filter((t) => t.some((x) => haelften.has(folgeSchluessel(x.els))));
    if (passend.length) wahl = z.pick(mitHaelfte.length && z.next() < 0.8 ? mitHaelfte : passend);
  }
  const falsche: Falsch[] = [];
  const schluessel = new Set([folgeSchluessel(hs2)]);
  const dazu = (els: El[], hinweis: string, fehlercode: string) => {
    // keine Gruppe nur aus Pausen und keine, die mitten in einem Achtel endet
    if (falsche.length >= 3 || els.length === 0 || els.every((e) => e.pause) || summe(els) % 2 === 1 || schluessel.has(folgeSchluessel(els))) return;
    falsche.push({ text: folgeText(els), anzeige: gruppeBild(els, T68), hinweis, fehlercode });
    schluessel.add(folgeSchluessel(els));
  };
  for (const x of wahl) dazu(x.els, x.hinweis, x.code);
  const bar = [...hs1, ...hs2];
  const anfang = bar.slice(0, 3);
  // Der genaue erste Hauptschlag ergänzt sich mit der Lösung zum ganzen Takt („Zwilling“): selten anbieten. Sonst ein
  // Anfangsstück, das eine Note zu kurz oder zu lang ist; bevorzugt eins, dessen Rest bis zum Taktende schon zur Wahl steht.
  const anfangsStuecke = [hs1.length - 1, hs1.length + 1]
    .filter((n) => n >= 1 && n < bar.length && n !== 3)
    .map((n) => bar.slice(0, n))
    .filter((t) => t.some((e) => !e.pause) && !pauseUeberSchlag(t, T68) && !schluessel.has(folgeSchluessel(t)));
  const mitRest = anfangsStuecke.filter((t) => schluessel.has(folgeSchluessel(bar.slice(t.length))));
  const anfangsWahl = z.next() < 0.3 || !anfangsStuecke.length ? hs1 : z.pick(mitRest.length ? mitRest : anfangsStuecke);
  const rest: [El[], string, string][] = [
    [anfangsWahl, "Diese Noten stehen am Anfang des Takts. Der zweite Hauptschlag beginnt erst nach den ersten drei Achteln.", "erster-statt-zweiter"],
    ...(hs2.length >= 2 ? [[hs2.slice(0, -1), "Diese Gruppe dauert keine drei Achtel. Zähle ab dem vierten Achtel bis zum Taktende.", "gruppe-zu-kurz"] as [El[], string, string]] : []),
    // die ersten drei Zeichen des Takts: drei Zeichen, aber nicht drei Achtel ab dem vierten Achtel
    ...(hs1.length !== 3 && anfang.some((e) => !e.pause) && !pauseUeberSchlag(anfang, T68)
      ? [[anfang, "Diese Gruppe beginnt am Taktanfang. Der zweite Hauptschlag beginnt erst nach den ersten drei Achteln.", "erster-statt-zweiter"] as [El[], string, string]]
      : []),
  ];
  const gleichLang = <T,>(liste: T[], els: (x: T) => El[]) => [...liste.filter((x) => els(x).length === hs2.length), ...liste.filter((x) => els(x).length !== hs2.length)];
  const restGemischt = z.mischen(rest);
  const restReihe = falsche.some((f) => f.anzeige && "elemente" in f.anzeige && f.anzeige.elemente.length === hs2.length) ? restGemischt : gleichLang(restGemischt, (r) => r[0]);
  for (const [els, hinweis, code] of restReihe) dazu(els, hinweis, code);
  const barText = ` ${folgeSchluessel(bar)} `;
  const fremd = gleichLang(z.mischen(HS_ALLE), (m) => m).filter((m) => !schluessel.has(folgeSchluessel(m)) && !barText.includes(` ${folgeSchluessel(m)} `) && realistisch([...hs1, ...m]));
  while (falsche.length < 3 && fremd.length) dazu(fremd.shift()!, "Diese Gruppe steht so nicht in diesem Takt. Was steht ab dem vierten Achtel bis zum Taktende?", "nicht-im-takt");
  return { hs1, hs2, falsche };
}

function hauptschlaegeAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  // gezogen, auch wenn Stufe 1 und 2 eigene Takte würfeln: so bleiben die Aufgaben der Stufe 3 gleich
  zweiHauptschlaege(z);
  const base = { id: "mu6-sechsachtel-hauptschlaege", seed, format: "S" as const, ...kopf(ORT_SECHSACHTEL), titel: "Hauptschläge im 6/8-Takt" };
  if (stufe === 1) {
    const { hs1, hs2, falsche } = hauptschlaegeStufe1(z);
    const bar = [...hs1, ...hs2];
    const { optionen, richtig } = mischeOptionen(z, { text: folgeText(hs2), anzeige: gruppeBild(hs2, T68) }, falsche);
    return {
      ...base,
      auftrag: "Welche Noten und Pausen gehören zum zweiten Hauptschlag?",
      tipps: [HS_TIPP_1, HS_TIPP_2, "Der zweite Hauptschlag beginnt nach den ersten drei Achteln. Suche, was dort anfängt."],
      erklaerung: `${HS_ERKLAERUNG} Im zweiten Hauptschlag ${hs2.length === 1 ? "steht" : "stehen"} hier ${aufzaehlung(hs2)}.`,
      reiz: zeileBild(bar, T68),
      optionen,
      richtig,
    };
  }
  if (stufe === 2) {
    // eigener Takt: die beiden Hauptschläge meist mit deutlich verschieden vielen Zeichen, sonst träfe „die Hälfte aller Zeichen“
    const [hs1, hs2] = hsPaarVerschieden(z, [0.22, 0.25, 0.25, 0.18, 0.1], 0.7);
    const bar = [...hs1, ...hs2];
    const sol = hsZaehl(hs2);
    const pauseDa = hs2.some((e) => e.pause);
    // vier Zahlen; die Lösung liegt der Größe nach gleich oft an jeder Rangstelle (unter den möglichen). Bevorzugt die Zahl der
    // ersten Gruppe, die des ganzen Takts und (bei einer Pause) eins weniger, dann Füller.
    const typisch = [hsZaehl(hs1), bar.length, ...(pauseDa ? [sol - 1] : [])].filter((n) => n >= 1 && n !== sol);
    const obergrenze = Math.max(7, bar.length + 1);
    const klein = Array.from({ length: sol - 1 }, (_, i) => i + 1);
    const gross = Array.from({ length: obergrenze - sol }, (_, i) => sol + 1 + i);
    const raenge = [0, 1, 2, 3].filter((r) => r <= klein.length && 3 - r <= gross.length);
    // kleine Lösungen können nur vorn liegen, deshalb bekommen hintere Rangstellen mehr Gewicht
    const rangGewicht = (r: number) => [0.2, 0.7, 1.5, 4][r];
    let wurfR = z.next() * raenge.reduce((s0, r0) => s0 + rangGewicht(r0), 0);
    const rang = raenge.find((r0) => (wurfR -= rangGewicht(r0)) < 0) ?? raenge[raenge.length - 1] ?? 0;
    const zahlenMenge = new Set<number>([sol]);
    for (const [liste, ziel] of [[klein, rang], [gross, 3 - rang]] as const) {
      const bevorzugt = [...z.mischen(typisch.filter((n) => liste.includes(n))), ...z.mischen([...liste].sort((x, y) => Math.abs(x - sol) - Math.abs(y - sol)).slice(0, 3)), ...z.mischen([...liste])];
      let dazu = 0;
      for (const n of bevorzugt) if (dazu < ziel && !zahlenMenge.has(n)) { zahlenMenge.add(n); dazu++; }
    }
    const zahlen = z.mischen([...zahlenMenge]);
    const optionen: Option[] = zahlen.map((n, i) => {
      if (n === sol) return { id: `o${i}`, text: String(n) };
      const o = (hinweis: string, fehlercode: string): Option => ({ id: `o${i}`, text: String(n), hinweis, fehlercode });
      if (n === hsZaehl(hs1)) return o("Diese Zahl passt zur ersten Gruppe, nicht zur zweiten.", "erste-gruppe-gezaehlt");
      if (n === bar.length) return o("Diese Zahl gehört zum ganzen Takt. Zähle nur den zweiten Hauptschlag.", "ganzer-takt-gezaehlt");
      if (pauseDa && n === sol - 1) return o("Auch Pausen zählen mit.", "pause-nicht-gezaehlt");
      return o("Zähle noch einmal nur den zweiten Hauptschlag, Note für Note.", "zahl-falsch");
    });
    return {
      ...base,
      auftrag: "Aus wie vielen Noten und Pausen besteht der zweite Hauptschlag?",
      tipps: [HS_TIPP_1, HS_TIPP_2, "Der zweite Hauptschlag beginnt nach den ersten drei Achteln. Suche, was dort anfängt. Zähle ab dort, was noch in diesem Takt steht."],
      erklaerung: `${HS_ERKLAERUNG} Hier stehen im zweiten Hauptschlag ${sol} ${sol === 1 ? "Note oder Pause" : "Noten und Pausen"}.`,
      reiz: zeileBild(bar, T68),
      optionen,
      richtig: `o${zahlen.indexOf(sol)}`,
    };
  }
  // Stufe 3: vier Takte vergleichen
  const n = z.int(1, 3);
  const passend = HS_MUSTER.filter((m) => hsZaehl(m) === n);
  const anderes = HS_MUSTER.filter((m) => hsZaehl(m) !== n);
  const punktViertel = bausteine("4.");
  type HsTakt = { takt: El[]; zweite: number };
  const baue = (zweite: El[][], erstePool: El[][] = HS_MUSTER): HsTakt => {
    for (let v = 0; v < 100; v++) {
      const erste = z.pick(erstePool);
      const zweiteHs = z.pick(zweite);
      if (folgeSchluessel(erste) !== folgeSchluessel(zweiteHs) && realistisch([...erste, ...zweiteHs])) return { takt: [...erste, ...zweiteHs], zweite: zweiteHs.length };
    }
    return { takt: [...el("8 8 8"), ...zweite[0]], zweite: zweite[0].length };
  };
  const loesungTakt = baue(passend);
  const andere: HsTakt[] = [];
  for (let v = 0; v < 100 && andere.length < 3; v++) {
    // bei „genau eine Note“ steht die punktierte Viertel auch in zwei Ablenkern, damit sie die Lösung nicht verrät
    const k = baue(anderes, n === 1 && andere.length < 2 ? punktViertel : HS_MUSTER);
    if (![loesungTakt, ...andere].some((x) => folgeSchluessel(x.takt) === folgeSchluessel(k.takt))) andere.push(k);
  }
  const alle = z.mischen([{ ...loesungTakt, richtig: true }, ...andere.map((k) => ({ ...k, richtig: false }))]);
  const optionen: Option[] = alle.map((x, i) => ({
    id: `o${i}`,
    text: `Takt ${BUCHSTABEN[i]}: ${folgeText(x.takt)}`,
    anzeige: zeileBild(x.takt, T68, { ohneAngabe: true }),
    ...(x.richtig
      ? {}
      : {
          hinweis: `Im zweiten Hauptschlag dieses Takts ${x.zweite === 1 ? "steht 1 Note oder Pause" : `stehen ${x.zweite} Noten und Pausen`}, gesucht ${n === 1 ? "ist" : "sind"} ${n}. Zähle noch einmal ab dem vierten Achtel.`,
          fehlercode: "andere-anzahl",
        }),
  }));
  return {
    ...base,
    auftrag: `Welcher 6/8-Takt hat im zweiten Hauptschlag genau ${zahlWort(n)} ${n === 1 ? "Note oder Pause" : "Noten oder Pausen"}?`,
    tipps: [HS_TIPP_1, HS_TIPP_2, "Der zweite Hauptschlag beginnt nach den ersten drei Achteln. Zähle in jedem Takt ab dort, was noch in diesem Takt steht."],
    erklaerung: `${HS_ERKLAERUNG} Im richtigen Takt stehen im zweiten Hauptschlag genau ${zahlWort(n)} ${n === 1 ? "Note oder Pause" : "Noten oder Pausen"}.`,
    optionen,
    richtig: `o${alle.findIndex((x) => x.richtig)}`,
  };
}

// ---- mu6-sechsachtel-erkennen: 6/8 oder 3/4?

const ER_TAKTE: Record<Level, Taktart[]> = { 1: [T24, T34, T44, T68], 2: [T68, T34, T24, T44], 3: [T68, T34, T24, T44] };
/**
 * Fertige 6/8-Takte, die im 3/4 so nicht stehen würden (jeder Hauptschlag wie eine punktierte Viertel). Takte wie
 * „punktierte Viertel, Achtel, Viertel“ fehlen mit Absicht: Sie sind im 3/4 ebenso üblich.
 */
const ER_TAKTE_68: Record<Level, El[][]> = {
  1: bausteine("8 8 8 8 8 8", "8 8 8 4.", "4. 8 8 8"),
  2: bausteine("8 8 8 8 8 8", "8 8 8 4.", "4. 8 8 8", "4. 4.", "8 8 8 4 8", "8 8 8 8 4"),
  3: bausteine("8 8 8 8 8 8", "8 8 8 4.", "4. 8 8 8", "4. 4.", "8 8 8 4 8", "8 8 8 8 4", "8 8 8 8 r8 8", "8 8 8 4 r8"),
};
/** Hauptschläge mit Sechzehnteln für Stufe 3 (die Balken zeigen die Dreiergruppen) */
const ER_HS_16 = bausteine("8 8 8", "4.", "16 16 16 16 16 16", "8 16 16 8", "16 16 8 8", "8 8 16 16", "8. 16 8");
const ER_SCHLAG: Record<Level, El[][]> = {
  1: bausteine("8 8", "8 8", "4"),
  2: bausteine("4", "8 8"),
  3: bausteine("4", "8 8", "8 16 16", "16 16 8", "16 8 16", "16 16 16 16", "8 r8", "r8 8"),
};
const ER_DOPPELT = bausteine("4. 8", "2");
const istP4 = (e: El) => e.wert === 4 && !!e.punkt && !e.pause;

/** Dauern der Balkengruppen, wie sie unter der gezeigten Taktart aussehen */
const gruppenDauern = (bar: readonly El[], gezeigt: Taktart) => balkenGruppen(bar, gezeigt).map((g) => g.reduce((s, i) => s + dauer(bar[i]), 0));

/** Gilt die Regel „so sieht ein Rhythmus in dieser Taktart aus“ für die Takte, wie sie unter `gezeigt` gebalkt sind? */
function erfuelltRegel(kand: Taktart, bars: readonly El[][], gezeigt: Taktart): boolean {
  if (bars.some((b) => summe(b) !== taktDauer(kand))) return false;
  const alle = bars.flatMap((b) => gruppenDauern(b, gezeigt));
  if (istZusammengesetzt(kand)) return !bars.some((b) => ueberspanntMitte(b, kand)) && alle.length > 0 && alle.every((d) => d === 6);
  if (alle.some((d) => d > 4)) return false;
  if (kand.z === 3 && (!alle.includes(4) || bars.some((b) => b.filter(istP4).length >= 2))) return false;
  return true;
}

function baueErkennenTakt(z: Zufall, takt: Taktart, stufe: Level): El[] | null {
  const voll = taktDauer(takt);
  if (istZusammengesetzt(takt)) {
    if (stufe === 3 && z.next() < 0.5) {
      const [a, b] = zweiHauptschlaege(z, ER_HS_16, ER_HS_16);
      return [...a, ...b];
    }
    return z.pick(ER_TAKTE_68[stufe]);
  }
  const einheiten = [...ER_SCHLAG[stufe], ...(takt.z >= 3 && stufe > 1 ? ER_DOPPELT : [])];
  return fuelle(z, voll, einheiten, (f) => realistisch(f) && !gesperrtMuster(f, takt));
}

function erkennenAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const optionenTakte = ER_TAKTE[stufe];
  let takt = z.pick(optionenTakte);
  let bars: El[][] = [];
  for (let v = 0; v < 300; v++) {
    takt = z.pick(optionenTakte);
    const anzahl = stufe === 1 ? z.int(1, 3) : 2;
    const kandidat: El[][] = [];
    for (let i = 0; i < anzahl; i++) {
      const b = baueErkennenTakt(z, takt, stufe);
      if (b) kandidat.push(b);
    }
    if (kandidat.length !== anzahl) continue;
    // keine Pausenkette über den Taktstrich (Pause am Taktende, Pause am Anfang des nächsten Takts)
    if (!ohnePausenkette(kandidat.flat())) continue;
    // höchstens 14 (Stufe 1) oder 12 Zeichen insgesamt, damit das Notenbild in der Aufgabenkarte lesbar bleibt
    if (kandidat.flat().length > (stufe === 1 ? 14 : 12)) continue;
    const passende = [T24, T34, T44, T68].filter((k) => erfuelltRegel(k, kandidat, takt));
    if (passende.length === 1 && passende[0].z === takt.z && passende[0].n === takt.n) {
      bars = kandidat;
      break;
    }
  }
  const taktOption = (t: Taktart): Falsch => ({ text: taktName(t), anzeige: { art: "taktart", takt: t } });
  const falsche: Falsch[] = optionenTakte
    .filter((t) => !(t.z === takt.z && t.n === takt.n))
    .map((t) => {
      const gruppe = istZusammengesetzt(t) !== istZusammengesetzt(takt) && taktDauer(t) === taktDauer(takt);
      if (gruppe) {
        return {
          ...taktOption(t),
          hinweis: "Zähle, wie viele Achtel jeweils unter einem Balken stehen.",
          fehlercode: istZusammengesetzt(takt) ? "dreiviertel-statt-sechsachtel" : "sechsachtel-statt-dreiviertel",
        };
      }
      return { ...taktOption(t), hinweis: `Im ${taktName(t)} hat jeder Takt ${taktDauer(t) / 2} Achtel. Wie viele Achtel zählst du in einem Takt?`, fehlercode: "taktlaenge-falsch" };
    });
  const { optionen, richtig } = mischeOptionen(z, taktOption(takt), falsche);
  const voll = taktDauer(takt);
  const sechsOderDrei = istZusammengesetzt(takt) || takt.z === 3;
  const erklaerungKern = istZusammengesetzt(takt)
    ? "Der 6/8-Takt ist ein zusammengesetzter Takt: Die sechs Achtel gehören zu zwei Dreiergruppen. Im 3/4-Takt sind es drei Viertel, die sich in Zweiergruppen aus Achteln teilen. Hier gehören die Noten zu Gruppen aus drei Achteln, so lang wie eine punktierte Viertel."
    : takt.z === 3
      ? "Im 3/4-Takt sind es drei Viertel, die sich in Zweiergruppen aus Achteln teilen. Der 6/8-Takt ist ein zusammengesetzter Takt: Er hat zwei Dreiergruppen aus Achteln. Hier gehören die Noten zu drei Zählzeiten aus je zwei Achteln."
      : `Ein ${taktName(takt)} hat ${takt.z} Viertel, also ${dauerText(voll, "achtel")}. Hier hat jeder Takt genau so viele.`;
  return {
    id: "mu6-sechsachtel-erkennen",
    seed,
    format: "S",
    ...kopf(ORT_SECHSACHTEL),
    titel: "Welche Taktart?",
    auftrag: "Welche Taktart passt zu diesem Rhythmus?",
    tipps: [
      "Wie viele Achtel gehören zusammen? Schau auf die Balken.",
      sechsOderDrei
        ? "Zähle, wie viele Achtel in einem Takt stehen. Eine Viertel zählt dabei zwei Achtel. Sechs Achtel können zu 3/4 oder zu 6/8 gehören."
        : "Zähle, wie viele Achtel in einem Takt stehen. Eine Viertel zählt dabei zwei Achtel. Jeder Takt hat gleich viele.",
      !sechsOderDrei
        ? "Vergleiche mit den Taktarten: Ein 2/4-Takt hat vier Achtel, ein 3/4-Takt sechs, ein 4/4-Takt acht."
        : stufe === 3
          ? "Prüfe, ob unter einem Balken Gruppen über drei Achtel oder über zwei Achtel stehen. Eine Gruppe über eine Zählzeit hat sechs Sechzehntel im 6/8 und vier im 3/4."
          : "Prüfe, ob unter einem Balken Gruppen über drei Achtel oder über zwei Achtel stehen.",
    ],
    erklaerung: erklaerungKern,
    reiz: zeileBild(bars.flat(), takt, { ohneAngabe: true }),
    optionen,
    richtig,
  };
}

// ---- mu6-sechsachtel-takt: 6/8-Takt vervollständigen

const ST_HS: Record<Level, El[][]> = {
  1: bausteine("8 8 8", "4 8", "8 4", "4."),
  2: [...bausteine("8 8 8", "4 8", "8 4", "4."), ...bausteine("8 r8 8", "r8 8 8", "8 8 r8", "4 r8", "r4 8")],
  3: [
    ...bausteine("8 8 8", "4 8", "8 4", "4.", "8 r8 8", "r8 8 8", "8 8 r8", "4 r8", "r4 8"),
    ...bausteine("8. 16 8", "8 16 16 8", "16 16 8 8", "8 8 16 16", "16 16 16 16 8", "16 16 16 16 16 16", "8 8 16 r16", "8. r16 8", "r16 16 8 8"),
  ],
};
/**
 * Ablenker-Vorrat: nur Werte, die in einen Hauptschlag passen könnten (die Lücke ist höchstens drei Achtel lang). Dazu
 * gelegentlich ein längerer Wert (`ST_LANG`), damit die punktierte Viertel nicht immer die längste Antwort ist.
 * Die punktierte Viertelpause füllt einen ganzen Hauptschlag (im 6/8 üblich).
 */
const ST_NOTEN = el("16 8 8. 4 4.");
const ST_PAUSEN = el("r16 r8 r4 r4.");
const ST_LANG = el("2 2.");
const PAUSEN_LUECKE: Record<Level, number[]> = { 1: [], 2: [2, 4, 6], 3: [1, 2, 4, 6] };
/** Hauptschläge nur für „6/8-Takt vervollständigen“: dazu ein ganzer Hauptschlag Pause */
const ST_HS_TAKT: Record<Level, El[][]> = { 1: ST_HS[1], 2: [...ST_HS[2], ...bausteine("r4.")], 3: [...ST_HS[3], ...bausteine("r4.")] };

function sechsachtelTaktAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const einheit: Zaehleinheit = stufe === 3 ? "sechzehntel" : "achtel";
  // mehrere Möglichkeiten sammeln und nach der Dauer der Lösung auswählen (sonst wäre die Lösung meist die Achtel)
  const moegl: { hs: El[][]; hsIndex: number; elIndex: number }[] = [];
  for (let v = 0; v < 300 && moegl.length < 30; v++) {
    const hs = Array.from({ length: 4 }, () => z.pick(ST_HS_TAKT[stufe]));
    if (!realistisch([...hs[0], ...hs[1]]) || !realistisch([...hs[2], ...hs[3]]) || !ohnePausenkette(hs.flat())) continue;
    if (stufe === 3 && hs.flat().length > 10) continue;
    const hsIndex = z.int(0, 3);
    const muster = hs[hsIndex];
    const elIndex = stufe === 1 ? muster.length - 1 : z.int(0, muster.length - 1);
    const e = muster[elIndex];
    if (e.pause && !PAUSEN_LUECKE[stufe].includes(dauer(e))) continue;
    moegl.push({ hs, hsIndex, elIndex });
  }
  const wahl = moegl.length ? waehleNachDauer(z, moegl, (m) => dauer(m.hs[m.hsIndex][m.elIndex]) + (m.hs[m.hsIndex][m.elIndex].pause ? 100 : 0), sechzehntelSelten) : { hs: [el("8 8 8"), el("4."), el("4 8"), el("8 8 8")], hsIndex: 0, elIndex: 2 };
  const { hs, hsIndex, elIndex } = wahl;
  const loesung = hs[hsIndex][elIndex];
  const pausenLuecke = !!loesung.pause;
  const zeile: ZeilenElement[] = hs.flatMap((m, i) => m.map((e, j): ZeilenElement => (i === hsIndex && j === elIndex ? { luecke: true, dauer: dauer(e) } : e)));
  const vorhanden = 6 - dauer(loesung);
  // Die Lösung liegt der Länge nach gleich oft an jeder Rangstelle; dafür stehen auch Werte länger als ein Hauptschlag im Pool
  // (sonst träfe „nimm die drittkürzeste Note“ ohne Rechnen oft)
  const pool = pausenLuecke ? [...ST_PAUSEN, el("r2")[0]] : [...ST_NOTEN, ...ST_LANG];
  const viertelStattPunktiert = !pausenLuecke && loesung.wert === 4 && loesung.punkt && vorhanden === 0 ? [el("4")[0]] : [];
  // vordere Rangstellen bekommen weniger Gewicht: Kurze Lösungen (Achtel) können nur vorn liegen und füllen sie schon
  // Stufe 1: die beiden anderen Werte, die hier auch Lösung sein können (Punkt vergessen, ganzen Hauptschlag gefüllt), dazu
  // ein längerer Wert oder eine Pause; Sechzehntel und punktierte Achtel kommen im Takt nicht vor und wären leicht auszuschließen
  const gewaehlt =
    stufe === 1
      ? z.mischen([...el("8 4 4.").filter((e) => dauer(e) !== dauer(loesung)), z.pick([...el("2 2."), ...el("r8 r4").filter((e) => dauer(e) !== dauer(loesung))])])
      : waehleRangGleich(z, pool, loesung, 3, viertelStattPunktiert, (r) => (r === 1 ? 0.6 : r === 0 ? 0.8 : 1));
  const anstoss = `Wie viele ${einheit === "achtel" ? "Achtel" : "Sechzehntel"} fehlen im Hauptschlag mit der Lücke noch?`;
  const falsche: Falsch[] = gewaehlt.map((e) => {
    const h = dauerHinweis(e, loesung, anstoss, einheit);
    return einzelOption(e, h.hinweis, viertelStattPunktiert.length && dauer(e) === 4 && !e.pause ? "viertel-statt-punktierte" : h.fehlercode);
  });
  const { optionen, richtig } = mischeOptionen(z, einzelOption(loesung), falsche);
  const tipp2 =
    stufe === 3
      ? "Rechne in Sechzehnteln: Achtel 2, Sechzehntel 1, punktierte Achtel 3, Viertel 4, punktierte Viertel 6. Jeder Hauptschlag hat sechs Sechzehntel."
      : stufe === 2
        ? "Rechne in Achteln: Achtel 1, Viertel 2, punktierte Viertel 3. Pausen zählen wie die Noten gleichen Namens. Jeder Hauptschlag hat genau drei Achtel."
        : "Rechne in Achteln: Achtel 1, Viertel 2, punktierte Viertel 3. Jeder Hauptschlag hat genau drei Achtel.";
  const tipp3 = vorhanden === 0
    ? `Im Hauptschlag mit der Lücke steht noch nichts. Die Lücke füllt den ganzen Hauptschlag, das sind ${dauerText(6, einheit)}.`
    : `In dem Hauptschlag mit der Lücke ${vorhanden === (einheit === "achtel" ? 2 : 1) ? "steht" : "stehen"} schon ${dauerText(vorhanden, einheit)}, es ${dauer(loesung) === (einheit === "achtel" ? 2 : 1) ? "fehlt" : "fehlen"} noch ${dauerText(dauer(loesung), einheit)}.`;
  const erklaerungHs = `Jeder Hauptschlag im 6/8-Takt hat ${dauerText(6, einheit)}.`;
  return {
    id: "mu6-sechsachtel-takt",
    seed,
    format: "S",
    ...kopf(ORT_SECHSACHTEL),
    titel: "6/8-Takt vervollständigen",
    auftrag: pausenLuecke ? "Hier fehlt eine Pause. Welche?" : "Welche Note gehört in die Lücke, damit der 6/8-Takt voll ist?",
    tipps: ["Ein 6/8-Takt hat zwei Hauptschläge. Zähle, wie viel im Hauptschlag mit der Lücke schon da ist.", tipp2, tipp3],
    erklaerung:
      vorhanden === 0
        ? `${erklaerungHs} Die Lücke deckt ihn ganz, darum fehlt ${mitEine(loesung)}. Zusammen sind es ${dauerText(12, einheit)} pro Takt.`
        : `${erklaerungHs} In diesem Hauptschlag sind schon ${dauerText(vorhanden, einheit)} da, darum fehlt ${mitEine(loesung)}. Zusammen sind es ${dauerText(12, einheit)} pro Takt.`,
    reiz: zeileBild(zeile, T68),
    optionen,
    richtig,
  };
}

// ---- mu6-takt-fehler: Welcher Takt stimmt nicht?

/**
 * Bausteine je Zählzeit: Jede Zählzeit bleibt im Notenbild sichtbar (keine Note beginnt zwischen den Schlägen und klingt
 * über den nächsten). Über einen Schlag reichen nur die Bausteine über zwei Zählzeiten (halbe Note, punktierte Viertel
 * mit Achtel), und nur ab Zählzeit 1 oder 3 (im 3/4 auch ab 2).
 */
const TF_EINS: Record<Level, El[][]> = {
  1: bausteine("4", "8 8", "r4", "8 r8", "r8 8"),
  2: bausteine("4", "8 8", "8. 16", "8 16 16", "16 16 8", "16 8 16", "16 16 16 16", "16 16 16 r16", "8 16 r16", "r16 16 16 16", "16 r16 16 16", "8 r8", "r8 8"),
  3: bausteine("4", "8 8", "8. 16", "8 16 16", "16 16 8", "16 8 16", "16 16 16 16", "16 16 16 r16", "8 16 r16", "r16 16 16 16", "16 r16 16 16"),
};
const TF_ZWEI: Record<Level, El[][]> = { 1: bausteine("2", "4. 8"), 2: [], 3: bausteine("2", "4. 8") };
/** Dauern, die beim Verändern um eine Einheit entstehen dürfen (Noten und Pausen getrennt) */
const TF_NOTEN: Record<Level, number[]> = { 1: [2, 4, 6, 8], 2: [1, 2, 3, 4, 8], 3: [1, 2, 3, 4, 6, 8] };
const TF_PAUSEN: Record<Level, number[]> = { 1: [2, 4], 2: [1, 2, 4], 3: [1, 2, 4] };

function taktFehlerAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  // Abweichung des falschen Takts in Sechzehnteln: Stufe 1 meist eine Viertel, sonst eine Achtel, Stufe 2 eine Sechzehntel oder
  // eine Achtel. Mit immer derselben kleinsten Abweichung wäre der falsche Takt an einer ungeraden Zahl Achtel (Stufe 1) oder
  // Sechzehntel (Stufe 2) zu erkennen; in Stufe 1 verrät eine Achtel zu viel oder zu wenig das immer, deshalb ist sie selten.
  const u = stufe === 1 ? z.pick([2, 4, 4, 4]) : stufe === 2 ? z.pick([1, 2]) : 1;
  const abweichung = stufe === 1 ? u / 2 : u;
  const einheit: Zaehleinheit = stufe === 1 ? "achtel" : "sechzehntel";
  const sechsachtel = stufe === 1 ? z.next() < 0.4 : stufe === 3 ? z.next() < 0.3 : false;
  const takt: Taktart = sechsachtel ? T68 : z.pick([T24, T34, T44]);
  const voll = taktDauer(takt);
  const grenze = stufe === 2 ? 10 : stufe === 3 ? 12 : 99;
  /** Hat der Takt eine Achtel oder Sechzehntel, die ohne Balken (mit Fähnchen) steht? */
  const fahne = (f: readonly El[]) => {
    const gebalkt = new Set(balkenGruppen(f, takt).flat());
    return f.some((e, i) => !e.pause && (e.wert === 8 || e.wert === 16) && !gebalkt.has(i));
  };
  const pruef = (f: El[], extra: number) => realistisch(f) && !gesperrtMuster(f, takt) && f.length <= grenze + extra;
  /** richtiger Takt als Folge von Bausteinen (je Zählzeit oder Hauptschlag) */
  const baueBloecke = (): El[][] | null => {
    if (sechsachtel) {
      const [a, b] = zweiHauptschlaege(z, ST_HS[stufe], ST_HS[stufe]);
      return [a, b];
    }
    for (let v = 0; v < 80; v++) {
      const bloecke: El[][] = [];
      let zz = 0;
      while (zz < takt.z) {
        const zweiErlaubt = takt.z - zz >= 2 && (zz % 2 === 0 || takt.z === 3);
        const wahl = z.pick([...TF_EINS[stufe], ...(zweiErlaubt ? TF_ZWEI[stufe] : [])]);
        bloecke.push(wahl);
        zz += summe(wahl) / 4;
      }
      if (pruef(bloecke.flat(), 0)) return bloecke;
    }
    return null;
  };
  const baueRichtig = (): El[] | null => baueBloecke()?.flat() ?? null;
  /** falscher Takt: ein richtiger Takt, in dem ein Baustein um eine Einheit zu lang oder zu kurz ist */
  const baueFalsch = (plus: boolean, mitPunkt?: boolean, mitFahne?: boolean): El[] | null => {
    for (let v = 0; v < 80; v++) {
      const bloecke = baueBloecke();
      if (!bloecke) continue;
      const bi = z.int(0, bloecke.length - 1);
      const block = bloecke[bi];
      const varianten: El[][] = [];
      block.forEach((e, i) => {
        const ziel = dauer(e) + (plus ? u : -u);
        const erlaubt = (e.pause ? TF_PAUSEN : TF_NOTEN)[stufe];
        if (erlaubt.includes(ziel)) varianten.push(block.map((x, j) => (j === i ? { ...einzelnVon(ziel), ...(e.pause ? { pause: true as const } : {}) } : x)));
        if (!plus && dauer(e) === u && block.length > 1) varianten.push(block.filter((_, j) => j !== i));
      });
      if (plus) for (let i = 0; i <= block.length; i++) varianten.push([...block.slice(0, i), einzelnVon(u), ...block.slice(i)]);
      // gewünscht mit oder ohne punktierte Note im ganzen Takt (sonst wäre der falsche Takt oft der einzige mit Punkt)
      const passendPunkt = mitPunkt === undefined ? varianten : varianten.filter((vb) => bloecke.some((b, j) => (j === bi ? vb : b).some(istPunkt)) === mitPunkt);
      // ebenso mit oder ohne einzeln stehende Note mit Fähnchen (eine Einheit mehr oder weniger verschiebt oft die Balken)
      const passend = mitFahne === undefined ? passendPunkt : passendPunkt.filter((vb) => fahne(bloecke.flatMap((b, j) => (j === bi ? vb : b))) === mitFahne);
      if (passend.length === 0) continue;
      const neuBlock = z.pick(passend);
      const f = bloecke.flatMap((b, j) => (j === bi ? neuBlock : b));
      if (summe(f) === voll + (plus ? u : -u) && pruef(f, 1)) return f;
    }
    return null;
  };
  // Editierabstand zweier Takte (in Zeichen): Takte mit kleinem Abstand wirken wie Zwillinge
  const abstand = (a: readonly El[], b: readonly El[]) => {
    const x = a.map((e) => folgeSchluessel([e]));
    const y = b.map((e) => folgeSchluessel([e]));
    let zeile = Array.from({ length: y.length + 1 }, (_, j) => j);
    for (let i = 1; i <= x.length; i++) {
      const neu = [i];
      for (let j = 1; j <= y.length; j++) neu[j] = Math.min(zeile[j] + 1, neu[j - 1] + 1, zeile[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1));
      zeile = neu;
    }
    return zeile[y.length];
  };
  let richtige: El[][] = [];
  let falscher: El[] = [];
  let zuViel = true;
  // Genau zwei der drei richtigen Takte haben eine punktierte Note, der falsche Takt in der Hälfte der Fälle.
  // Im 2/4 auf Stufe 1 gibt es nur einen punktierten Takt („punktierte Viertel, Achtel“), dort hat genau einer einen Punkt.
  const punktGleich = true;
  const punktZiel = stufe === 1 && takt.z === 2 && takt.n === 4 ? 1 : 2;
  const punktOk = (kand: readonly El[][], b: El[]) =>
    !punktGleich || (b.some(istPunkt) ? kand.filter((x) => x.some(istPunkt)).length < punktZiel : kand.filter((x) => !x.some(istPunkt)).length < 3 - punktZiel);
  // Stufe 2 und 3: einzeln stehende Noten mit Fähnchen ausgleichen. Null, ein oder zwei richtige Takte haben eine, der falsche Takt
  // in der Hälfte der Fälle (sonst wäre der falsche Takt oft der einzige mit Fähnchen).
  const fahneGleich = stufe !== 1;
  const fahneZiel = fahneGleich ? z.pick([0, 0, 0, 1, 1, 1, 1, 2, 2, 2]) : 0;
  const fahneOk = (kand: readonly El[][], b: El[]) =>
    !fahneGleich || (fahne(b) ? kand.filter(fahne).length < fahneZiel : kand.filter((x) => !fahne(x)).length < 3 - fahneZiel);
  const verschieden = (kand: readonly El[][], b: El[]) => kand.every((x) => folgeSchluessel(x) !== folgeSchluessel(b));
  // erst strenger Abstand (kein Takt ist fast eine Kopie eines anderen), dann nach und nach lockerer, zuletzt ohne Punkt-Regel
  suche: for (const [schwelle, mitRegel] of [...(sechsachtel ? [2, 1] : [3, 2, 1]).map((s) => [s, true] as const), [1, false] as const]) {
    for (let v = 0; v < 120; v++) {
      const kand: El[][] = [];
      for (let w = 0; w < 60 && kand.length < 3; w++) {
        const b = baueRichtig();
        if (b && verschieden(kand, b) && kand.every((x) => abstand(x, b) >= schwelle) && (!mitRegel || (punktOk(kand, b) && fahneOk(kand, b)))) kand.push(b);
      }
      if (kand.length < 3) continue;
      zuViel = z.next() < 0.5;
      const f = baueFalsch(zuViel, punktGleich && mitRegel ? z.next() < 0.5 : undefined, fahneGleich && mitRegel ? z.next() < 0.5 : undefined);
      if (f && verschieden(kand, f) && kand.every((x) => abstand(x, f) >= schwelle)) {
        richtige = kand;
        falscher = f;
        break suche;
      }
    }
  }
  // Absicherung: genau ein Takt mit falscher Länge, alle verschieden
  if (richtige.length !== 3 || richtige.some((b) => summe(b) !== voll) || summe(falscher) === voll || !verschieden(richtige, falscher)) {
    throw new Error(`mu6-takt-fehler: kein gültiger Satz Takte (Stufe ${stufe}, ${taktName(takt)})`);
  }
  const alle = z.mischen([{ bar: falscher, richtig: true }, ...richtige.map((bar) => ({ bar, richtig: false }))]);
  const einheitWort = einheit === "achtel" ? "Achteln" : "Sechzehnteln";
  const optionen: Option[] = alle.map((x, i) => ({
    id: `o${i}`,
    text: `Takt ${BUCHSTABEN[i]}: ${folgeText(x.bar)}`,
    anzeige: gruppeBild(x.bar, takt),
    ...(x.richtig ? {} : { hinweis: `Dieser Takt hat genau ${dauerText(voll, einheit)}, er passt zur Taktangabe. Zähle die anderen Takte in ${einheitWort} nach.`, fehlercode: "takt-stimmt" }),
  }));
  const gesucht = alle.findIndex((x) => x.richtig);
  return {
    id: "mu6-takt-fehler",
    seed,
    format: "S",
    ...kopf(ORT_SECHSACHTEL),
    titel: "Welcher Takt stimmt nicht?",
    auftrag: "Welcher Takt hat nicht die richtige Länge für diese Taktart?",
    tipps: [
      "Alle Takte müssen gleich lang sein. Die Taktangabe sagt, wie lang.",
      `Zähle jeden Takt in ${einheitWort} nach. Eine Pause zählt wie die Note gleichen Namens.`,
      `Ein ${taktName(takt)} hat ${dauerText(voll, einheit)}. Der gesuchte Takt hat eine andere Zahl.`,
    ],
    erklaerung: `Ein ${taktName(takt)} hat ${dauerText(voll, einheit)}. Der gesuchte Takt hat ${dauerText(summe(falscher), einheit)}, also ${abweichung === 1 ? "eins" : "zwei"} zu ${zuViel ? "viel" : "wenig"}. Die anderen drei Takte zählen genau ${dauerText(voll, einheit)}.`,
    reiz: { art: "taktart", takt },
    optionen,
    richtig: `o${gesucht}`,
  };
}

// ---------------------------------------------------------------- 5.3 Auftakt

/**
 * Liegt jeder Block (Folge von Elementen) ab `start` im Takt so, dass er innerhalb einer Zählzeit bleibt oder auf einer
 * Zählzeit beginnt und ganze Zählzeiten lang ist? (x/4: Zählzeit 4 Sechzehntel, 6/8: Hauptschlag 6)
 */
function ausgerichtet(bloecke: readonly (readonly El[])[], takt: Taktart, start: number): boolean {
  const beat = istZusammengesetzt(takt) ? 6 : 16 / takt.n;
  let s = start;
  for (const block of bloecke) {
    const d = summe(block);
    const innerhalb = Math.floor(s / beat) === Math.floor((s + d - 1) / beat);
    if (!innerhalb && !(s % beat === 0 && d % beat === 0)) return false;
    s += d;
  }
  return true;
}
const einzelnAusgerichtet = (els: readonly El[], takt: Taktart, start: number) => ausgerichtet(els.map((e) => [e]), takt, start);

/** Passt die Folge als Auftakt (sie steht am Ende eines Takts)? */
const auftaktPasst = (shape: readonly El[], takt: Taktart) => summe(shape) * 2 <= taktDauer(takt) && einzelnAusgerichtet(shape, takt, taktDauer(takt) - summe(shape));

const EINZEL: Record<number, string> = { 1: "16", 2: "8", 3: "8.", 4: "4", 6: "4.", 8: "2", 12: "2.", 16: "1" };
const einzelnVon = (d: number): El => el(EINZEL[d])[0];

const takteKey = (t: Taktart) => `${t.z}/${t.n}`;
const AUFTAKT_VIERTEL: Record<string, string[]> = { "2/4": ["4", "8 8"], "3/4": ["4", "8 8"], "4/4": ["4", "4 4", "8 8"] };
const AUFTAKT_S3: Record<string, string[]> = {
  "2/4": ["4", "8 8"],
  "3/4": ["4", "8 8"],
  "4/4": ["4", "4 4", "2", "8 8", "8 8 4", "4 8 8", "2 4", "4 2", "4 4 4"],
};
const AUFTAKT_S4: Record<string, string[]> = {
  "2/4": ["8", "8 4", "8 8 8"],
  "3/4": ["8", "8 4", "8 8 8"],
  "4/4": ["8", "8 4", "8 8 8", "8 2", "8 4 4"],
  "6/8": ["8", "8 8", "4", "8 8 8", "4 8", "4.", "8 4"],
};

/** Ein voller Takt (x/4 aus Zählzeiten, 6/8 aus zwei Hauptschlägen) */
function ganzerTakt(z: Zufall, takt: Taktart): El[] {
  if (istZusammengesetzt(takt)) {
    return z.pick(ER_TAKTE_68[2]);
  }
  return fuelle(z, taktDauer(takt), bausteine("4", "4", "8 8", "2", "4. 8"), (f) => realistisch(f) && !gesperrtMuster(f, takt)) ?? el("4 4");
}

/** Letzter Takt: `rest` Sechzehntel aus Noten, ab Taktanfang ausgerichtet (kein Element über Zählzeit oder Mitte hinaus) */
function schlussTakt(z: Zufall, takt: Taktart, rest: number): El[] | null {
  const pool = istZusammengesetzt(takt) ? bausteine("4", "4.", "8", "8 8", "8 8 8") : bausteine("4", "2", "8 8", "8");
  return fuelle(z, rest, pool, (f) => einzelnAusgerichtet(f, takt, 0));
}

/** Auftakt, ein voller Takt und der ergänzende Schlusstakt */
function auftaktStueck(z: Zufall, takt: Taktart, shape: El[]): El[] | null {
  const voll = taktDauer(takt);
  const a = summe(shape);
  const schluss = schlussTakt(z, takt, voll - a);
  return schluss ? [...shape, ...ganzerTakt(z, takt), ...schluss] : null;
}

const dauerTextKurz = (d: number, einheit: Zaehleinheit) => dauerText(d, einheit);

function auftaktErkennenAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const base = { id: "mu6-auftakt-erkennen", seed, format: "S" as const, ...kopf(ORT_AUFTAKT), titel: "Der Auftakt" };
  const erklaerungKern = "Ein Auftakt ist ein unvollständiger Takt am Anfang. Er führt zum ersten vollen Takt hin.";
  if (stufe === 1) {
    const takt = z.pick([T24, T34, T44]);
    const shape = el(z.pick(AUFTAKT_VIERTEL[takteKey(takt)]));
    // Punktierte Viertel im 4/4 nur auf Zählzeit 1 oder 3 (sonst klänge sie über Zählzeit 3, eine Synkope)
    const punktOk = (f: readonly El[]) => {
      let p = 0;
      return f.every((e) => { const ok = !e.punkt || takt.z !== 4 || p % 8 === 0; p += dauer(e); return ok; });
    };
    const passt = (f: El[]) => realistisch(f) && !gesperrtMuster(f, takt) && punktOk(f);
    const vollerTakt = (): El[] => fuelle(z, taktDauer(takt), bausteine("4", "4", "8 8", "2", "4. 8"), passt) ?? el(takt.z === 2 ? "4 4" : takt.z === 3 ? "2 4" : "2 2");
    // Die Stücke ohne Auftakt beginnen etwa so oft wie der Auftakt mit einer Viertel oder zwei Achteln, damit der Blick
    // auf die erste Note allein nichts verrät; entscheidend bleibt der erste Taktstrich.
    const ersterTakt = (): El[] => {
      const start = el(z.pick(["4", "4", "4", "8 8", "8 8", "2", "4. 8"]));
      const rest = fuelle(z, taktDauer(takt) - summe(start), bausteine("4", "4", "8 8", "2", "4. 8"), (f) => passt([...start, ...f]));
      return rest ? [...start, ...rest] : vollerTakt();
    };
    // Alle Stücke haben gleich viele Taktabschnitte: Die Stücke ohne Auftakt haben drei volle Takte (der zweite oder dritte
    // manchmal mit nur einer langen Note). Die Lösung liegt der Bildbreite nach gleich oft an jeder Rangstelle, sonst träfe
    // „nimm das breiteste Stück“ oder „nimm das mit den meisten Taktstrichen“ ohne Wissen über den Auftakt.
    const voll = taktDauer(takt);
    const breite = (els: readonly El[]) => els.reduce((s0, e) => s0 + 2.4 + dauer(e) * 0.32 + (e.punkt ? 0.8 : 0), 0);
    const lockerTakt = (): El[] =>
      z.next() < 0.3 ? [einzelnVon(voll)] : (fuelle(z, voll, bausteine("2", "2", "4", "4", "8 8"), passt) ?? vollerTakt());
    const ohne = (): El[] => {
      const zweiter = z.next() < 0.5 ? lockerTakt() : vollerTakt();
      // höchstens ein Takt mit nur einer Note
      const dritter = z.next() < 0.5 ? lockerTakt() : vollerTakt();
      return [...ersterTakt(), ...zweiter, ...(zweiter.length === 1 && dritter.length === 1 ? vollerTakt() : dritter)];
    };
    const dichterTakt = (): El[] => fuelle(z, voll, bausteine("8 8", "8 8", "4", "4. 8"), passt) ?? vollerTakt();
    const vorrat: El[][] = [];
    const schon = new Set<string>();
    for (let v = 0; v < 150; v++) {
      const k = ohne();
      if (schon.has(folgeSchluessel(k))) continue;
      schon.add(folgeSchluessel(k));
      vorrat.push(k);
    }
    const zielRang = z.int(0, 3);
    let mitAuftakt: El[] = [];
    let breiter: El[][] = [];
    let schmaler: El[][] = [];
    for (let v = 0; v < 30; v++) {
      const schluss = schlussTakt(z, takt, voll - summe(shape)) ?? el("4");
      mitAuftakt = [...shape, ...(z.next() < 0.5 ? dichterTakt() : vollerTakt()), ...schluss];
      const bL = breite(mitAuftakt);
      const andere = vorrat.filter((k) => folgeSchluessel(k) !== folgeSchluessel(mitAuftakt) && Math.abs(breite(k) - bL) >= 1);
      breiter = andere.filter((k) => breite(k) > bL);
      schmaler = andere.filter((k) => breite(k) < bL);
      if (breiter.length >= zielRang && schmaler.length >= 3 - zielRang) break;
    }
    const rang = Math.min(zielRang, breiter.length);
    const andere: El[][] = [...z.mischen(breiter).slice(0, rang), ...z.mischen(schmaler).slice(0, 3 - rang)];
    for (const k of [...breiter, ...schmaler]) if (andere.length < 3 && !andere.includes(k)) andere.push(k);
    const alle = z.mischen([{ els: mitAuftakt, richtig: true }, ...andere.map((els) => ({ els, richtig: false }))]);
    const optionen: Option[] = alle.map((x, i) => ({
      id: `o${i}`,
      text: `Stück ${BUCHSTABEN[i]}: ${folgeText(x.els)}`,
      anzeige: zeileBild(x.els, takt, x.richtig ? { auftakt: summe(shape) } : {}),
      ...(x.richtig ? {} : { hinweis: "Dieses Stück beginnt gleich mit einem vollen Takt. Schau, wo der erste Taktstrich steht.", fehlercode: "voller-takt-statt-auftakt" }),
    }));
    return {
      ...base,
      auftrag: "Welches Stück beginnt mit einem Auftakt?",
      tipps: [
        "Der Auftakt ist ein unvollständiger Takt am Anfang des Stücks.",
        "Der Auftakt steht vor dem ersten Taktstrich. Der volle Takt danach beginnt mit der Zählzeit 1.",
        "Schau auf den ersten Taktstrich. Steht davor schon etwas, das kürzer ist als ein ganzer Takt? Dann ist das der Auftakt.",
      ],
      erklaerung: `${erklaerungKern} Er steht auf der letzten Zählzeit oder den letzten Zählzeiten des Takts. Hier steht vor dem ersten Taktstrich ein Stück, das kürzer ist als ein Takt.`,
      optionen,
      richtig: `o${alle.findIndex((x) => x.richtig)}`,
    };
  }
  if (stufe === 2) {
    const takt = z.pick([T24, T34, T44]);
    const n = takt.z;
    // Drei mögliche Lösungen, alle enden auf der letzten Zählzeit. Zwei davon stehen immer als Ablenker da (selten ersetzt
    // durch eine andere Antwort, die ebenfalls dort endet), dazu eine Antwort, die vor dem Taktende aufhört.
    interface Bereich { text: string; erkl: string; shapes?: string[] }
    const moeglich: Bereich[] = [
      { text: `Zählzeit ${n}`, erkl: `die Zählzeit ${n}`, shapes: ["4", "8 8"] },
      { text: `Das „und“ nach Zählzeit ${n}`, erkl: `nur das „und“ nach Zählzeit ${n}`, shapes: ["8"] },
      n === 2
        ? { text: "Das „und“ nach Zählzeit 1 und Zählzeit 2", erkl: "das „und“ nach Zählzeit 1 und die Zählzeit 2", shapes: ["8 4"] }
        : { text: `Zählzeit ${n - 1} und ${n}`, erkl: `die Zählzeiten ${n - 1} und ${n}`, shapes: ["4 4"] },
    ];
    const ganz: Bereich = { text: n === 2 ? "Zählzeit 1 und 2" : `Zählzeit 1 bis ${n}`, erkl: "" };
    const endendSonst: Bereich[] = [ganz, ...(n === 4 ? [{ text: "Zählzeit 2 bis 4", erkl: "" }] : [])];
    const davor: Bereich[] = n === 2
      ? [{ text: "Zählzeit 1", erkl: "" }, { text: "Das „und“ nach Zählzeit 1", erkl: "" }]
      : [{ text: "Zählzeit 1", erkl: "" }, { text: "Zählzeit 1 und 2", erkl: "" }, { text: `Zählzeit ${n - 1}`, erkl: "" }];
    const loesung = z.pick(moeglich);
    const shape = el(z.pick(loesung.shapes ?? ["4"]));
    const stueck = auftaktStueck(z, takt, shape) ?? [...shape, ...el("4 4")];
    const endend = moeglich.filter((b) => b !== loesung);
    if (z.next() < 0.25) endend[z.int(0, 1)] = z.pick(endendSonst);
    const falsche: Falsch[] = [
      ...endend.map((b): Falsch => b === ganz
        ? { text: b.text, hinweis: "Das wäre ein ganzer Takt. Ein Auftakt ist kürzer.", fehlercode: "auftakt-ganzer-takt" }
        : { text: b.text, hinweis: "Das Ende stimmt. Zähle, wie lange die Noten vor dem ersten Taktstrich dauern.", fehlercode: "auftakt-dauer-falsch" }),
      ...[z.pick(davor)].map((b): Falsch => b.text.startsWith("Zählzeit 1")
        ? { text: b.text, hinweis: "Der Auftakt endet direkt vor dem ersten Taktstrich. Zähle von dort rückwärts.", fehlercode: "auftakt-als-erste-zaehlzeit" }
        : { text: b.text, hinweis: "Der Auftakt endet direkt vor dem ersten Taktstrich. Welche Stelle ist die letzte im Takt?", fehlercode: "zaehlzeit-falsch" }),
    ];
    const { optionen, richtig } = mischeOptionen(z, { text: loesung.text }, falsche);
    return {
      ...base,
      auftrag: "Welche Zählzeiten füllt der Auftakt?",
      tipps: [
        "Der Auftakt ist ein unvollständiger Takt am Anfang des Stücks.",
        "Der Auftakt steht vor dem ersten Taktstrich. Der volle Takt danach beginnt mit der Zählzeit 1.",
        `Zähle vom ersten Taktstrich aus rückwärts, so lange wie der Auftakt dauert. Eine Viertel füllt eine ganze Zählzeit, eine Achtel nur eine halbe, zum Beispiel das „und“. Im ${taktName(takt)} ist die letzte Zählzeit die ${n}.`,
      ],
      erklaerung: `${erklaerungKern} Er endet direkt vor dem ersten Taktstrich, also am Ende des Takts. Hier füllt er ${loesung.erkl}.`,
      reiz: zeileBild(stueck, takt, { auftakt: summe(shape) }),
      optionen,
      richtig,
    };
  }
  // Stufe 3 und 4: Wie lang ist der Auftakt?
  // Die Stufe vereint Plan-Stufe 3 (Viertel und Halbe, auch mit Achteln) und 4 (Achtel-Auftakt, 6/8); die Zähleinheit wählt jede Aufgabe selbst
  const quellen: Record<string, string[]> = Object.fromEntries(Object.keys(AUFTAKT_S4).map((k) => [k, [...(AUFTAKT_S3[k] ?? []), ...AUFTAKT_S4[k]]]));
  const takte = [T24, T34, T44, T68];
  // Erst Zähleinheit und Länge würfeln (je Einheit jede Länge gleich oft), dann einen passenden Takt mit Auftakt. Sonst käme fast
  // immer „8 4“ oder „4 8“, und „bei Achteln nimm 3 Achtel“ träfe ohne Rechnen.
  const ZIELE: { einheit: Zaehleinheit; d: number; g: number }[] = [
    ...[2, 4, 6, 8].map((d) => ({ einheit: "achtel" as const, d, g: 0.42 / 4 })),
    ...[2, 4, 6, 8].map((d) => ({ einheit: "sechzehntel" as const, d, g: 0.38 / 4 })),
    ...[4, 8].map((d) => ({ einheit: "viertel" as const, d, g: 0.2 / 2 })),
  ];
  let wurfZ = z.next();
  const ziel = ZIELE.find((x) => (wurfZ -= x.g) < 0) ?? ZIELE[0];
  const einheitVon = (t: Taktart, s: El[]): Zaehleinheit => {
    const v = taktDauer(t);
    const a0 = summe(s);
    const e0 = zaehleinheit([a0, v - a0, v, ...s.map(dauer)], t);
    // bei nur vier oder weniger ganzen Viertel im Takt zu wenige Antworten: dann in Achteln
    return e0 === "viertel" && v / 4 < 4 ? "achtel" : e0;
  };
  // Sechzehntel nur, wo die Einheit sonst Achtel wäre
  const passtZiel = (t: Taktart, s: El[]) =>
    auftaktPasst(s, t) && summe(s) === ziel.d && einheitVon(t, s) === (ziel.einheit === "sechzehntel" ? "achtel" : ziel.einheit);
  let takt = T34;
  let shape = el("4");
  let getroffen = false;
  for (let v = 0; v < 300 && !getroffen; v++) {
    takt = z.pick(takte);
    shape = el(z.pick(quellen[takteKey(takt)]));
    getroffen = passtZiel(takt, shape);
  }
  for (let v = 0; v < 100 && !getroffen; v++) {
    takt = z.pick(takte);
    shape = el(z.pick(quellen[takteKey(takt)]));
    getroffen = auftaktPasst(shape, takt);
  }
  const voll = taktDauer(takt);
  const a = summe(shape);
  const stueck = auftaktStueck(z, takt, shape) ?? [...shape, ...el("4 4")];
  const einheit1 = einheitVon(takt, shape);
  const einheit: Zaehleinheit = getroffen && ziel.einheit === "sechzehntel" && einheit1 === "achtel" ? "sechzehntel" : einheit1;
  const teiler = einheit === "viertel" ? 4 : einheit === "achtel" ? 2 : 1;
  const hinweisDauer = "Diese Dauer gehört nicht zu den Noten vor dem ersten Taktstrich. Zähle ihre Dauer zusammen.";
  // Die Lösung liegt der Größe nach gleich oft an jeder Rangstelle (gewürfelt unter den möglichen), sonst träfe „nimm die
  // zweitkleinste Zahl“ ohne Hinsehen oft. Bevorzugt werden Ablenker mit typischem Denkfehler: die fehlende Dauer bis zum
  // vollen Takt, die Zahl der Noten, eine Einheit mehr oder weniger und (nur wenn die Lösung nicht die größte Zahl ist) der ganze Takt.
  type KandD = { d: number; hinweis: string; code: string };
  const ganzK: KandD = { d: voll, hinweis: "Dieser Auftakt wäre so lang wie ein ganzer Takt. Ein Auftakt ist kürzer.", code: "auftakt-ganzer-takt" };
  const typisch: KandD[] = [
    { d: voll - a, hinweis: hinweisDauer, code: "fehlende-statt-vorhandene" },
    ...(shape.length * teiler !== a && shape.length * teiler <= voll ? [{ d: shape.length * teiler, hinweis: "Das ist die Zahl der Noten, nicht ihre Dauer.", code: "noten-gezaehlt" }] : []),
    // nur eine der beiden Nachbarzahlen, sonst stünde die Lösung oft in der Mitte von drei Zahlen im Abstand eins
    { d: a + (z.next() < 0.5 ? teiler : -teiler), hinweis: hinweisDauer, code: "auftakt-dauer-falsch" },
  ].filter((k) => k.d > 0 && k.d < voll && k.d !== a);
  const sonst: KandD[] = [];
  for (let d = teiler; d < voll; d += teiler) if (d !== a) sonst.push(typisch.find((k) => k.d === d) ?? { d, hinweis: hinweisDauer, code: "auftakt-dauer-falsch" });
  const nKlein = sonst.filter((k) => k.d < a).length;
  const nGross = sonst.filter((k) => k.d > a).length + 1;
  // kleine Auftakte können nur vorn liegen, deshalb bekommen vordere Rangstellen weniger Gewicht, hintere mehr
  const raenge = [0, 1, 2, 3].filter((r) => r <= nKlein && 3 - r <= nGross);
  const rangGewicht = (r: number) => [0.5, 0.7, 1.5, 5][r];
  let wurf = z.next() * raenge.reduce((s0, r0) => s0 + rangGewicht(r0), 0);
  const rang = raenge.find((r0) => (wurf -= rangGewicht(r0)) < 0) ?? raenge[raenge.length - 1] ?? 0;
  const gewaehlt: KandD[] = [];
  const belegt = new Set<number>([a]);
  const nimm = (liste: KandD[], klein: boolean, ziel: number) => {
    for (const k of liste) {
      if (gewaehlt.filter((g) => g.d < a === klein).length >= ziel) return;
      if ((k.d < a) === klein && !belegt.has(k.d)) {
        belegt.add(k.d);
        gewaehlt.push(k);
      }
    }
  };
  for (const klein of [true, false]) {
    const ziel = klein ? rang : 3 - rang;
    nimm(z.mischen(typisch), klein, ziel);
    if (!klein && z.next() < 0.5) nimm([ganzK], false, ziel);
    nimm(z.mischen(sonst), klein, ziel);
    if (!klein) nimm([ganzK], false, ziel);
  }
  const alleDauern = z.mischen([{ d: a, hinweis: "", code: "" }, ...gewaehlt.slice(0, 3)]);
  const optionen: Option[] = alleDauern.map((x, i) => ({
    id: `o${i}`,
    text: dauerTextKurz(x.d, einheit),
    ...(x.d === a ? {} : { hinweis: x.hinweis, fehlercode: x.code }),
  }));
  const einheitName = einheit === "viertel" ? "Viertel" : einheit === "achtel" ? "Achtel" : "Sechzehntel";
  return {
    ...base,
    auftrag: "Wie lang ist der Auftakt?",
    tipps: [
      "Der Auftakt ist ein unvollständiger Takt am Anfang des Stücks.",
      "Der Auftakt steht vor dem ersten Taktstrich. Der volle Takt danach beginnt mit der Zählzeit 1.",
      `Zähle die Dauer der Noten und Pausen vor dem ersten Taktstrich zusammen, nicht ihre Anzahl. Rechne in ${einheitName}.`,
    ],
    erklaerung: `${erklaerungKern} Seine Dauer ist die Summe der Noten und Pausen vor dem ersten Taktstrich:\n${shape.map((e) => dauer(e) / teiler).join(" + ")} = ${dauerTextKurz(a, einheit)}`,
    reiz: zeileBild(stueck, takt, { auftakt: a }),
    optionen,
    richtig: `o${alleDauern.findIndex((x) => x.d === a)}`,
  };
}

// ---- mu6-schlusstakt: Auftakt und Schlusstakt

const SCHLUSS_S1: { takt: Taktart; shapes: string[] }[] = [
  { takt: T24, shapes: ["4", "8", "8 8"] },
  { takt: T34, shapes: ["4", "2", "4 4", "8 8"] },
  { takt: T44, shapes: ["4", "2", "4 4", "8 8"] },
];
const SCHLUSS_S2: { takt: Taktart; shapes: string[] }[] = [
  { takt: T24, shapes: ["8", "8 8"] },
  { takt: T34, shapes: ["8", "4", "2", "8 8"] },
  { takt: T44, shapes: ["8", "4", "2", "8 8"] },
  { takt: T68, shapes: ["8", "8 8"] },
];
const SCHLUSS_S3: { takt: Taktart; shapes: string[] }[] = [
  { takt: T24, shapes: ["8 8", "8. 16"] },
  { takt: T34, shapes: ["8 8", "8 4", "8. 16"] },
  { takt: T44, shapes: ["8 8", "4 4", "8 4", "8. 16"] },
];
const SCHLUSS_NOTEN = el("16 8 8. 4 4. 2 2. 1");

function schlusstaktAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const tabelle = stufe === 1 ? SCHLUSS_S1 : stufe === 2 ? SCHLUSS_S2 : SCHLUSS_S3;
  // Eine punktierte Viertel darf über einen Schlag reichen, aber nur ab einer Zählzeit (im 4/4 nur ab 1 oder 3)
  const punktGut = (f: readonly El[], t: Taktart, start = 0) => {
    let p = start;
    return f.every((e) => { const ok = !e.punkt || (p % 4 === 0 && (t.z !== 4 || p % 8 === 0)); p += dauer(e); return ok; });
  };
  const schlussRest = (t: Taktart, rest: number): El[] | null => fuelle(z, rest, bausteine("4", "2", "8 8", "8", "4. 8"), (f) => einzelnAusgerichtet(f, t, 0) || (f.some((e) => e.punkt) && punktGut(f, t)));
  interface Moegl { takt: Taktart; auftakt: El[]; zeile: ZeilenElement[]; loesung: El; sichtbarImSchluss: number; sichtbarImAuftakt: number }
  // Mehrere Möglichkeiten sammeln und nach der Dauer der Lösung auswählen, damit nicht meist die Achtel fehlt
  const moegl: Moegl[] = [];
  for (let v = 0; v < 400 && moegl.length < 30; v++) {
    const eintragT = z.pick(tabelle);
    const takt = eintragT.takt;
    const auftakt = el(z.pick(eintragT.shapes));
    if (!auftaktPasst(auftakt, takt)) continue;
    const voll = taktDauer(takt);
    const a = summe(auftakt);
    const mitte = ganzerTakt(z, takt);
    if (stufe === 1) {
      if (!einzeln(voll - a)) continue;
      moegl.push({ takt, auftakt, zeile: [...auftakt, ...mitte, { luecke: true, dauer: voll - a }], loesung: einzelnVon(voll - a), sichtbarImSchluss: 0, sichtbarImAuftakt: 0 });
      continue;
    }
    if (stufe === 2) {
      const rest = voll - a;
      const praefix: El[] = [];
      let summeP = 0;
      const anzahl = z.int(1, 2);
      for (let i = 0; i < anzahl; i++) {
        const e = z.pick(el("4 2 8 4. 2. 4"));
        if (summeP + dauer(e) < rest) {
          praefix.push(e);
          summeP += dauer(e);
        }
      }
      const luecke = rest - summeP;
      if (praefix.length === 0 || !einzeln(luecke)) continue;
      const lueckenEl = einzelnVon(luecke);
      // Jede Note liegt in einer Zählzeit oder füllt ganze Zählzeiten; eine punktierte Note darf ab einer Zählzeit über den
      // Schlag reichen (sonst hieße die Lösung nie punktiert und wäre an der Form der Antworten zu erraten)
      let pos = 0;
      const lagenOk = [...praefix, lueckenEl].every((e) => { const ok = einzelnAusgerichtet([e], takt, pos) || (!!e.punkt && !istZusammengesetzt(takt) && punktGut([e], takt, pos)); pos += dauer(e); return ok; });
      if (!lagenOk) continue;
      moegl.push({ takt, auftakt, zeile: [...auftakt, ...mitte, ...praefix, { luecke: true, dauer: luecke }], loesung: lueckenEl, sichtbarImSchluss: summeP, sichtbarImAuftakt: 0 });
      continue;
    }
    // Stufe 3: Lücke im Auftakt, der Schlusstakt steht da
    const schluss = schlussRest(takt, voll - a);
    if (!schluss) continue;
    const luckeVorn = z.next() < 0.5;
    const luecke = luckeVorn ? auftakt[0] : auftakt[auftakt.length - 1];
    const zeile = auftakt.map((e, i): ZeilenElement => (i === (luckeVorn ? 0 : auftakt.length - 1) ? { luecke: true, dauer: dauer(e) } : e)).concat(mitte, schluss);
    moegl.push({ takt, auftakt, zeile, loesung: luecke, sichtbarImSchluss: 0, sichtbarImAuftakt: a - dauer(luecke) });
  }
  const gewaehltM: Moegl = moegl.length
    ? waehleNachDauer(z, moegl, (m) => dauer(m.loesung), sechzehntelSelten)
    : { takt: T34, auftakt: el("4"), zeile: [...el("4"), ...el("4 4 4"), { luecke: true, dauer: 8 }], loesung: el("2")[0], sichtbarImSchluss: 0, sichtbarImAuftakt: 0 };
  const { takt, auftakt, zeile, loesung, sichtbarImSchluss, sichtbarImAuftakt } = gewaehltM;
  const gegenrichtung = stufe === 3;
  const a = summe(auftakt);
  const voll = taktDauer(takt);
  // In Stufe 1 und 2 darf eine Antwort auch länger sein als ein ganzer Takt, damit die Lösung auch die kürzeste sein kann
  const pool = stufe === 3 ? SCHLUSS_NOTEN.filter((e) => dauer(e) <= voll) : SCHLUSS_NOTEN;
  const ganzerTaktEl = einzeln(voll) ? [einzelnVon(voll)] : [];
  // Stufe 3: Wer nur bis zur Länge des ganzen Auftakts rechnet, landet bei der Note, die so lang ist wie der ganze Auftakt
  const ganzerAuftaktEl = stufe === 3 && einzeln(a) && sichtbarImAuftakt > 0 ? [einzelnVon(a)] : [];
  // Stufe 2: auch unpunktierte Achtel, Viertel und Halbe als Ablenker, sonst wäre die Lösung oft die einzige schlichte Note
  const schlicht = stufe === 2 ? z.mischen(el("8 4 2")) : [];
  const gewaehlt = waehleRangGleich(z, pool, loesung, 3, [...ganzerAuftaktEl, ...(z.next() < 0.5 ? ganzerTaktEl : []), ...schlicht], stufe === 3 ? 2.2 : 1);
  const einheit = zaehleinheit([a, voll, voll - a, sichtbarImSchluss, sichtbarImAuftakt].filter((d) => d > 0), takt);
  const falsche: Falsch[] = gewaehlt.map((e) => {
    if (stufe === 3 && dauer(e) === voll) return einzelOption(e, "Ein Auftakt ist kürzer als ein voller Takt.", "auftakt-ganzer-takt");
    if (stufe === 3 && dauer(e) === a) return einzelOption(e, "So lang ist der ganze Auftakt. Ein Teil davon steht schon da.", "ganzer-auftakt");
    if (stufe !== 3 && dauer(e) === voll) {
      return einzelOption(e, sichtbarImSchluss > 0 ? "Mit dieser Note wäre der letzte Takt länger als ein voller Takt. Der letzte Takt ist kürzer." : "Mit dieser Note wäre der letzte Takt allein schon voll. Er ist kürzer als ein voller Takt.", "schlusstakt-voll-gemacht");
    }
    const h = dauerHinweis(e, loesung, gegenrichtung ? "Ziehe vom vollen Takt den letzten Takt ab und dann die Note, die im Auftakt schon steht." : sichtbarImSchluss > 0 ? "Ziehe vom vollen Takt den Auftakt und die Noten ab, die im letzten Takt schon stehen." : "Ziehe vom vollen Takt den Auftakt ab.", einheit);
    return einzelOption(e, h.hinweis, h.fehlercode);
  });
  const { optionen, richtig } = mischeOptionen(z, einzelOption(loesung), falsche);
  const t = (d: number) => dauerText(d, einheit);
  const schonDa = (d: number) => `${t(d).startsWith("1 ") ? "steht" : "stehen"} ${t(d)} schon da`;
  const rest = voll - a;
  const tipp3 = stufe === 3
    ? `Der letzte Takt dauert ${t(rest)}, der volle Takt ${t(voll)}. Für den Auftakt bleibt der Rest, davon ${schonDa(sichtbarImAuftakt)}.`
    : sichtbarImSchluss > 0
      ? `Der Auftakt dauert ${t(a)}. Ein ${taktName(takt)}-Takt hat ${t(voll)}. Im letzten Takt ${schonDa(sichtbarImSchluss)}, es fehlt der Rest.`.replace("-Takt-Takt", "-Takt")
      : `Der Auftakt dauert ${t(a)}. Ein ${taktName(takt)} hat ${t(voll)}. Der letzte Takt besteht nur aus der Lücke.`;
  return {
    id: "mu6-schlusstakt",
    seed,
    format: "S",
    ...kopf(ORT_AUFTAKT),
    titel: "Auftakt und Schlusstakt",
    auftrag: `Welche Note gehört in die Lücke${gegenrichtung ? " im Auftakt" : ""}?`,
    tipps: [
      gegenrichtung ? "Auftakt und letzter Takt ergeben zusammen einen vollen Takt. Wie lang ist der letzte Takt, wie lang ein voller Takt?" : "Auftakt und letzter Takt ergeben zusammen einen vollen Takt. Wie lang ist der Auftakt, wie lang ein voller Takt?",
      gegenrichtung
        ? "Rechne: Länge eines vollen Takts minus Dauer des letzten Takts. So lang ist der ganze Auftakt. Ziehe davon die Note ab, die im Auftakt schon steht."
        : "Rechne: Länge eines vollen Takts minus Dauer des Auftakts. So lang ist der letzte Takt.",
      tipp3.replace(`Ein ${taktName(takt)}-Takt`, `Ein ${taktName(takt)}`),
    ],
    erklaerung: gegenrichtung
      ? `In vielen Stücken ergänzen Auftakt und Schlusstakt einander zu einem vollen Takt. Das ist keine feste Regel, hier gilt sie. Der letzte Takt dauert ${t(rest)}, der Takt ${t(voll)}, der Auftakt also ${t(a)}. Davon ${schonDa(sichtbarImAuftakt)}, es fehlt ${mitEine(loesung)}.`
      : `In vielen Stücken ergänzen Auftakt und Schlusstakt einander zu einem vollen Takt. Das ist keine feste Regel, hier gilt sie. Der Auftakt dauert ${t(a)}, der Takt ${t(voll)}, der letzte Takt also ${t(rest)}. Es fehlt ${mitEine(loesung)}.`,
    reiz: zeileBild(zeile, takt, { auftakt: a }),
    optionen,
    richtig,
  };
}

// ---------------------------------------------------------------- Einträge

export const JG6_5_EINTRAEGE: Katalogeintrag[] = [
  eintrag(ORT_SECHZEHNTEL, {
    id: "mu6-sechzehntel-zaehlzeit",
    format: "S",
    titel: "Eine Zählzeit füllen",
    beschreibung: "Eine Zählzeit mit Sechzehnteln und Achteln so füllen, dass der Takt stimmt.",
    stufen: { 1: "2/4- und 3/4-Takt, Gruppen aus Sechzehnteln und Achteln.", 2: "3/4- und 4/4-Takt, mehr Gruppen.", 3: "Dazu Sechzehntelpausen und feine Unterschiede." },
    generator: zaehlzeitAufgabe,
  }),
  eintrag(ORT_SECHZEHNTEL, {
    id: "mu6-punkt-zerlegen",
    format: "S",
    titel: "Der Punkt verlängert",
    beschreibung: "Eine punktierte Note in Wert plus halben Wert zerlegen und umgekehrt.",
    stufen: { 1: "Eine punktierte Note in zwei Noten zerlegen.", 2: "Zwei Noten zu einer punktierten Note zusammenfassen.", 3: "Dazu punktierte Note plus kurze Note und zwei gleiche Noten, die zusammen eine Note ohne Punkt ergeben." },
    generator: punktZerlegenAufgabe,
  }),
  eintrag(ORT_SECHZEHNTEL, {
    id: "mu6-punkt-takt",
    format: "S",
    titel: "Punktierten Rhythmus ergänzen",
    beschreibung: "In einem Takt mit punktierten Noten die fehlende Note oder Pause finden.",
    stufen: { 1: "Punktierte Achtel mit Sechzehntel.", 2: "Dazu punktierte Viertel und Pausen in der Lücke.", 3: "Alle Muster gemischt, feine Unterschiede." },
    generator: punktTaktAufgabe,
  }),
  eintrag(ORT_SECHSACHTEL, {
    id: "mu6-sechsachtel-hauptschlaege",
    format: "S",
    titel: "Hauptschläge im 6/8-Takt",
    beschreibung: "Erkennen, wie Noten und Pausen im 6/8-Takt zu Hauptschlägen gehören.",
    stufen: { 1: "Den zweiten Hauptschlag im Takt finden.", 2: "Noten und Pausen im zweiten Hauptschlag zählen.", 3: "Den Takt mit der gefragten Zahl finden." },
    generator: hauptschlaegeAufgabe,
  }),
  eintrag(ORT_SECHSACHTEL, {
    id: "mu6-sechsachtel-erkennen",
    format: "S",
    titel: "Welche Taktart?",
    beschreibung: "An den Notengruppen erkennen, welche Taktart zu einem Rhythmus passt.",
    stufen: { 1: "Takte aus Achteln, auch mit Vierteln: 2/4, 3/4 oder 6/8.", 2: "Achtel, Viertel und punktierte Viertel.", 3: "Dazu Achtelpausen und Sechzehntel, auch 4/4." },
    generator: erkennenAufgabe,
  }),
  eintrag(ORT_SECHSACHTEL, {
    id: "mu6-sechsachtel-takt",
    format: "S",
    titel: "6/8-Takt vervollständigen",
    beschreibung: "Die fehlende Note oder Pause im 6/8-Takt finden, damit beide Hauptschläge stimmen.",
    stufen: { 1: "Lücke am Ende eines Hauptschlags.", 2: "Lücke an beliebiger Stelle, auch Pausen.", 3: "Dazu Sechzehntel und punktierte Achtel." },
    generator: sechsachtelTaktAufgabe,
  }),
  eintrag(ORT_SECHSACHTEL, {
    id: "mu6-takt-fehler",
    format: "S",
    titel: "Welcher Takt stimmt nicht?",
    beschreibung: "Aus vier Takten den finden, der nicht zur Taktangabe passt.",
    stufen: { 1: "Ein Achtel zu viel oder zu wenig, auch 6/8.", 2: "Ein Sechzehntel zu viel oder zu wenig.", 3: "Dazu 6/8 und punktierte Noten." },
    generator: taktFehlerAufgabe,
  }),
  eintrag(ORT_AUFTAKT, {
    id: "mu6-auftakt-erkennen",
    format: "S",
    titel: "Der Auftakt",
    beschreibung: "Erkennen, wo ein Auftakt steht, welche Zählzeiten er füllt und wie lang er ist.",
    stufen: { 1: "Welches Stück hat einen Auftakt?", 2: "Welche Zählzeiten füllt der Auftakt?", 3: "Wie lang ist der Auftakt? Auch 6/8 und Achtel." },
    generator: auftaktErkennenAufgabe,
  }),
  eintrag(ORT_AUFTAKT, {
    id: "mu6-schlusstakt",
    format: "S",
    titel: "Auftakt und Schlusstakt",
    beschreibung: "Im letzten Takt die Note finden, die zusammen mit dem Auftakt einen vollen Takt ergibt, und umgekehrt.",
    stufen: { 1: "Der letzte Takt besteht nur aus der Lücke.", 2: "Im letzten Takt steht schon etwas, auch 6/8.", 3: "Die Lücke steht im Auftakt." },
    generator: schlusstaktAufgabe,
  }),
];
