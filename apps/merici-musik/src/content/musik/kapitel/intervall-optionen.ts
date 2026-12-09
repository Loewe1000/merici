/**
 * Gemeinsame Bausteine der Intervall-Übungen (Jahrgang 6 Kapitel 3 und Jahrgang 7 Kapitel 1): Hinweise, Ablenker nach der
 * Paritätsregel, Namen-Optionen (Muster A), Notenpaare mit Zahl und Art, drei Paar-Optionen ohne Hinweis aus Lage, Schlüssel
 * und Vorzeichen. Keine Übungs-ids hier, nur Bausteine.
 */
import { grundname, midi, tonAn, tonName, type Schluessel, type Ton, type Vorzeichen } from "@schule/noten/src/tonhoehe";
import { INTERVALLE, ZAHL_NAMEN, gebraeuchlich, istTritonusPaar, intervallVon, nachbarOption, type IntervallEintrag } from "@schule/noten/src/intervall";
import type { Anzeige } from "../aufgaben";
import type { Zufall } from "../zufall";

// ---------------------------------------------------------------- Texte

export const zahlName = (zahl: number): string => ZAHL_NAMEN[zahl - 1];
/** „eine große Terz“, „ein Tritonus“ */
export const mitArtikel = (name: string): string => (name === "Tritonus" ? "ein Tritonus" : `eine ${name}`);
export const grossAnfang = (s: string): string => s[0].toUpperCase() + s.slice(1);
export const hsText = (h: number): string => `${h} Halbtonschritt${h === 1 ? "" : "e"}`;
/** „3 Töne“, „1 Ton“ */
export const toeneText = (n: number): string => `${n} ${n === 1 ? "Ton" : "Töne"}`;
export const nm = (t: Ton): string => grundname(t.stamm, t.vz);

/** Zwei getrennte Rückmeldungen: einen zu wenig gezählt (Grundton nicht mitgezählt) und einen zu viel gezählt */
export const ZU_FRUEH_TON = "Du bist einen Ton zu früh stehen geblieben. Der erste Ton ist schon die 1, zähle ihn mit.";
export const ZU_WEIT_TON = "Du bist einen Ton zu weit gekommen. Der letzte Ton ist der Zielton, dort hörst du auf.";
export const ZU_FRUEH_NOTEN = "Du hast eine Note zu wenig gezählt. Die untere Note ist schon die 1, zähle sie mit.";
export const ZU_WEIT_NOTEN = "Du hast einen Platz zu viel gezählt. Die obere Note ist die letzte, dort hörst du auf.";
export const ZU_FRUEH_TASTEN = "Du hast eine weiße Taste zu wenig gezählt. Die linke markierte Taste ist schon die 1, zähle sie mit.";
export const ZU_WEIT_TASTEN = "Du hast eine weiße Taste zu viel gezählt. Die rechte markierte Taste ist die letzte, dort hörst du auf.";
export const VON_VORN_NOTEN = ZU_FRUEH_NOTEN;
export const VON_VORN_TASTEN = ZU_FRUEH_TASTEN;
export const RICHTUNG_NOTEN = "Achte auf über oder unter. Höhere Töne stehen im System weiter oben, tiefere weiter unten.";
export const RICHTUNG_TASTEN = "Achte auf über oder unter. Höhere Töne liegen rechts, tiefere links.";

export const tabelleEintrag = (name: string): IntervallEintrag => INTERVALLE.find((x) => x.name === name)!;
/** Eintrag der Tabelle zu einer Halbtonzahl (Prime bis Oktave) */
export const eintragZuHalbtoenen = (h: number): IntervallEintrag => INTERVALLE.find((x) => x.halbtoene === h)!;
/** Namen-Stützwort der Zahl für die Tabelle: „kleine Terz (3) oder große Terz (4)“ */
export function tabelleZurZahl(zahl: number): string {
  const e = INTERVALLE.filter((x) => x.zahl === zahl || (x.art === "tritonus" && (zahl === 4 || zahl === 5)));
  return e.sort((a, b) => a.halbtoene - b.halbtoene).map((x) => `${x.name} (${x.halbtoene})`).join(" oder ");
}

// ---------------------------------------------------------------- Zahlen: Paritätsregel

export interface ZahlAblenker {
  zahl: number;
  fehlercode: string;
  hinweis: string;
}

export interface ZahlHinweise {
  minus: string;
  plus: string;
  geraten: string;
  /** Hinweis für „Zahl plus 1“, wenn ein Vorzeichen im Bild steht (Code vorzeichen-als-schritt) */
  vorzeichen?: string;
  richtung?: string;
}

/** Wie viele der drei Ablenker unter der Lösung liegen (0 bis 3); die Generatoren ziehen das gleichverteilt */
export type ZahlRang = 0 | 1 | 2 | 3;
export const ziehRang = (rng: Zufall): ZahlRang => rng.int(0, 3) as ZahlRang;

/** true, wenn zur Zahl (1 bis 8) Ablenker mit diesem Rang möglich sind */
export function rangMoeglich(zahl: number, rang: ZahlRang): boolean {
  if (rang === 0) return zahl + 3 <= 8;
  if (rang === 1) return zahl >= 2 && zahl + 2 <= 8;
  if (rang === 2) return zahl >= 3 && zahl + 1 <= 8;
  return zahl - 3 >= 1;
}

/**
 * Drei Ablenker zu einer Zahl (1 bis 8) nach der Paritätsregel: genau zwei Optionen haben die Parität der Lösung (Lösung und
 * ein Ablenker mit Zahl plus oder minus 2), zwei die andere. `rang` legt fest, wie viele Ablenker unter der Lösung liegen
 * (gleichverteilt gezogen, damit „nimm die kleinste“ nicht hilft); vorher mit `rangMoeglich` prüfen.
 * Mit `richtung` ersetzt neun minus Zahl einen Ablenker derselben Seite und Parität (oder trägt dessen Code).
 */
export function zahlAblenker(rng: Zufall, zahl: number, rang: ZahlRang, h: ZahlHinweise, opt: { richtung?: boolean; vorzeichen?: boolean } = {}): ZahlAblenker[] {
  if (!rangMoeglich(zahl, rang)) throw new Error(`zahlAblenker: Rang ${rang} zu ${zahl} nicht möglich`);
  const geraten = (z: number): ZahlAblenker => ({ zahl: z, fehlercode: "zahl-geraten", hinweis: `${z > zahl ? "Du hast zu viele Töne gezählt." : "Du hast zu wenige Töne gezählt."} ${h.geraten}` });
  const mitVz = !!(opt.vorzeichen && h.vorzeichen);
  const minus: ZahlAblenker = { zahl: zahl - 1, fehlercode: "grundton-nicht-mitgezaehlt", hinweis: h.minus };
  const plus: ZahlAblenker = mitVz
    ? { zahl: zahl + 1, fehlercode: "vorzeichen-als-schritt", hinweis: h.vorzeichen! }
    : { zahl: zahl + 1, fehlercode: "zu-weit-gezaehlt", hinweis: h.plus };
  const ds: ZahlAblenker[] =
    rang === 0 ? [plus, geraten(zahl + 3), geraten(zahl + 2)]
    : rang === 1 ? [minus, plus, geraten(zahl + 2)]
    : rang === 2 ? [minus, plus, geraten(zahl - 2)]
    : [minus, geraten(zahl - 3), geraten(zahl - 2)];
  if (opt.richtung && h.richtung) ersetzeAblenker(rng, zahl, ds, { zahl: 9 - zahl, fehlercode: "richtung-falsch", hinweis: h.richtung });
  return ds;
}

/**
 * Setzt einen besonderen Ablenker ein, ohne Rang und Paritätsregel zu stören: Gibt es die Zahl schon, übernimmt sie Code und
 * Hinweis. Sonst ersetzt er einen Ablenker auf derselben Seite der Lösung mit derselben Parität; fehlt der, bleibt alles, wie es ist.
 */
export function ersetzeAblenker(rng: Zufall, zahl: number, ds: ZahlAblenker[], neu: ZahlAblenker): void {
  if (neu.zahl === zahl || neu.zahl < 1 || neu.zahl > 8) return;
  const gleich = ds.findIndex((d) => d.zahl === neu.zahl);
  if (gleich >= 0) {
    ds[gleich] = neu;
    return;
  }
  const passend = ds.map((_, i) => i).filter((i) => (ds[i].zahl > zahl) === (neu.zahl > zahl) && ds[i].zahl % 2 === neu.zahl % 2);
  if (passend.length) ds[rng.pick(passend)] = neu;
}

/** Bis zu drei verschiedene Zahlen (1 bis `max`) aus der Kandidatenliste; was nicht gültig oder doppelt ist, fällt weg */
export function waehleZahlen<T extends { wert: number }>(kandidaten: readonly T[], loesung: number, min: number, max: number, anzahl = 3): T[] {
  const aus: T[] = [];
  for (const k of kandidaten) {
    if (aus.length === anzahl) break;
    if (k.wert < min || k.wert > max || k.wert === loesung || aus.some((a) => a.wert === k.wert)) continue;
    aus.push(k);
  }
  return aus;
}

/**
 * Wie `waehleZahlen`, aber genau `rang` der Ablenker liegen unter der Lösung (Rang gleichverteilt ziehen). Innerhalb jeder Seite
 * gilt die Reihenfolge der Kandidaten. null, wenn eine Seite nicht genug Zahlen hat: Dann eine andere Aufgabe ziehen.
 */
export function waehleZahlenRang<T extends { wert: number }>(kandidaten: readonly T[], loesung: number, min: number, max: number, rang: number, anzahl = 3): T[] | null {
  const gueltig = waehleZahlen(kandidaten, loesung, min, max, kandidaten.length);
  const unten = gueltig.filter((k) => k.wert < loesung);
  const oben = gueltig.filter((k) => k.wert > loesung);
  if (unten.length < rang || oben.length < anzahl - rang) return null;
  const aus = new Set([...unten.slice(0, rang), ...oben.slice(0, anzahl - rang)]);
  return gueltig.filter((k) => aus.has(k));
}

// ---------------------------------------------------------------- Namen: Muster A

export interface NamenAblenker {
  eintrag: IntervallEintrag;
  fehlercode: string;
  /** Zahl, als die der Eintrag gezählt wurde (beim Tritonus 4 oder 5) */
  zahl?: number;
}

/**
 * Drei Ablenker zu einem Intervallnamen (Muster A): dieselbe Zahl in anderer Art, Zahl minus 1, Zahl plus 1. Quarte, Quinte und
 * Tritonus stehen in einer festen Tabelle, die Oktave hat keine zweite Art (Ersatz Septime, Sexte, Quinte).
 * `zahl` ist die Schreibweise des Tritonus (4 oder 5).
 */
export function namenAblenker(e: IntervallEintrag, zahl: number = e.zahl): NamenAblenker[] {
  const a = (name: string, fehlercode: string): NamenAblenker => ({ eintrag: tabelleEintrag(name), fehlercode });
  if (e.name === "reine Oktave") return [a("große Septime", "grundton-nicht-mitgezaehlt"), a("große Sexte", "zahl-geraten"), a("reine Quinte", "zahl-geraten")];
  if (e.name === "reine Quarte") return [a("Tritonus", "art-verwechselt"), a("große Terz", "grundton-nicht-mitgezaehlt"), a("reine Quinte", "zu-weit-gezaehlt")];
  if (e.name === "reine Quinte") return [a("Tritonus", "art-verwechselt"), a("reine Quarte", "grundton-nicht-mitgezaehlt"), a("kleine Sexte", "zu-weit-gezaehlt")];
  if (e.art === "tritonus") {
    return zahl === 5
      ? [a("reine Quinte", "art-verwechselt"), a("reine Quarte", "grundton-nicht-mitgezaehlt"), a("kleine Sexte", "zu-weit-gezaehlt")]
      : [a("reine Quarte", "art-verwechselt"), a("große Terz", "grundton-nicht-mitgezaehlt"), a("reine Quinte", "zu-weit-gezaehlt")];
  }
  const andere = INTERVALLE.find((x) => x.zahl === e.zahl && x.name !== e.name && x.art !== "tritonus")!;
  return [
    { eintrag: andere, fehlercode: "klein-gross-verwechselt" },
    { eintrag: nachbarOption(e, -1)!, fehlercode: "grundton-nicht-mitgezaehlt" },
    { eintrag: nachbarOption(e, 1)!, fehlercode: "zu-weit-gezaehlt" },
  ];
}

/**
 * Wie `namenAblenker`, aber ohne festes Muster: Das Zwillings-Paar (dieselbe Zahl in anderer Art) steht nicht in jeder Aufgabe,
 * dafür manchmal ein Paar einer falschen Zahl. So verrät weder ein Paar noch die Form eines Namens die Lösung. Der Tritonus
 * steht bei Quarte und Quinte als Zwilling, sonst gelegentlich als Ablenker. Reihenfolge der Rückgabe: beliebig, drei Stück.
 */
export function namenAblenkerGemischt(rng: Zufall, e: IntervallEintrag, zahl: number = e.zahl, ohneTritonus = false): NamenAblenker[] {
  const trit = tabelleEintrag("Tritonus");
  const eintraegeZu = (n: number): IntervallEintrag[] => INTERVALLE.filter((x) => x.zahl === n && x.art !== "tritonus" && x.halbtoene >= 1);
  const geschrieben = (x: IntervallEintrag, n: number) => (x.art === "tritonus" ? n : x.zahl);
  const code = (x: IntervallEintrag, n: number): string => {
    const zx = geschrieben(x, n);
    if (x.art === "tritonus" && zx !== zahl) return "zahl-geraten";
    if (zx === zahl && x.name !== e.name) return x.art === "tritonus" || x.art === "rein" || e.art === "rein" || e.art === "tritonus" ? "art-verwechselt" : "klein-gross-verwechselt";
    if (zx === zahl - 1) return "grundton-nicht-mitgezaehlt";
    if (zx === zahl + 1) return "zu-weit-gezaehlt";
    return "zahl-geraten";
  };
  const gewaehlt: NamenAblenker[] = [];
  const nehmen = (x: IntervallEintrag | undefined, n?: number): boolean => {
    if (!x || (ohneTritonus && x.art === "tritonus") || x.name === e.name || gewaehlt.some((g) => g.eintrag.name === x.name) || gewaehlt.length >= 3) return false;
    const nz = n ?? (x.art === "tritonus" ? (zahl <= 4 ? 4 : 5) : x.zahl);
    gewaehlt.push({ eintrag: x, fehlercode: code(x, nz), zahl: nz });
    return true;
  };
  // Zwilling
  const zwilling = (x: IntervallEintrag): IntervallEintrag | undefined => {
    if (x.art === "tritonus") return tabelleEintrag(zahl === 5 ? "reine Quinte" : "reine Quarte");
    if (x.name === "reine Quarte" || x.name === "reine Quinte") return trit;
    return eintraegeZu(x.zahl).find((y) => y.name !== x.name);
  };
  const tw = zwilling(e);
  const nah = (n: number) => n >= 2 && n <= 8 && n !== zahl;
  // Zahl eines Paares aus {2, 3, 6, 7}, möglichst nah
  const paarZahlen = rng.mischen([2, 3, 6, 7].filter((n) => n !== zahl));
  const paarZahl = paarZahlen.find((n) => Math.abs(n - zahl) <= 2) ?? paarZahlen[0];
  const paar = (): IntervallEintrag[] => eintraegeZu(paarZahl);
  const einzel = (verboten: number[]): IntervallEintrag | undefined => {
    const zahlen = rng.mischen([-3, -2, -1, 1, 2, 3].map((d) => zahl + d).filter((n) => nah(n) && !verboten.includes(n) && !gewaehlt.some((g) => geschrieben(g.eintrag, g.zahl ?? 0) === n)));
    const n = zahlen[0];
    if (n === undefined) return undefined;
    if ((n === 4 || n === 5) && e.art !== "tritonus" && !ohneTritonus && rng.next() < 0.5) return trit;
    return rng.pick(eintraegeZu(n));
  };
  const hatNamenZwilling = !!tw && tw.art !== "tritonus" && e.art !== "tritonus" && e.name !== "reine Quarte" && e.name !== "reine Quinte";
  // gleich oft: Zwilling und Gegenpaar (zwei Paare), nur der Zwilling, nur ein Gegenpaar, gar kein Paar
  const varianten: ("paar" | "twin" | "decoy" | "einzeln")[] = hatNamenZwilling ? ["paar", "paar", "twin", "twin", "twin", "decoy", "einzeln"] : ["decoy", "einzeln"];
  const v = rng.pick(varianten);
  if (e.art === "tritonus" || e.name === "reine Quarte" || e.name === "reine Quinte") {
    // der Tritonus oder die reine Schwester ist immer dabei (Art verwechselt)
    nehmen(tw, undefined);
  } else if (v === "paar" || v === "twin") nehmen(tw);
  if (v === "paar" || v === "decoy") for (const x of paar()) nehmen(x);
  for (let i = 0; i < 6 && gewaehlt.length < 3; i++) {
    const x = einzel([]);
    if (x) nehmen(x);
  }
  // Notfall: auffüllen mit Nachbarn der Tabelle
  for (const x of INTERVALLE.filter((y) => y.halbtoene >= 1 && nah(y.zahl))) if (gewaehlt.length < 3) nehmen(x);
  return gewaehlt.slice(0, 3);
}

/** Hinweis zu einem Namen-Ablenker (nennt nie die Lösung, nur eine Eigenschaft der gewählten Option) */
export function namenHinweis(a: NamenAblenker, k: { vonVorn?: string; objekt: "Noten" | "Tasten"; vorzeichen?: boolean; zahl?: number }): string {
  const e = a.eintrag;
  switch (a.fehlercode) {
    case "klein-gross-verwechselt":
    case "art-verwechselt":
      return `${grossAnfang(mitArtikel(e.name))} hat ${hsText(e.halbtoene)}. Zähle die Halbtonschritte zwischen den ${k.objekt} nach und vergleiche.`;
    case "vorzeichen-als-schritt":
      return "Ein Vorzeichen ändert die Zahl nicht, nur die Art.";
    case "zahl-geraten": {
      const n = a.zahl ?? e.zahl;
      const mehr = k.zahl !== undefined ? n > k.zahl : undefined;
      if (mehr === undefined) return "Zähle die Töne noch einmal und ordne die Zahl dem Namen zu.";
      const dieses = k.objekt === "Tasten" ? "dieses Tastenpaar" : "dieses Paar";
      return `${grossAnfang(mitArtikel(e.name))} umfasst ${mehr ? "mehr" : "weniger"} Töne als ${dieses}. Zähle noch einmal, beide ${k.objekt === "Tasten" ? "markierten Tasten" : "Noten"} zählen mit.`;
    }
    case "zu-weit-gezaehlt":
      return k.objekt === "Tasten" ? ZU_WEIT_TASTEN : ZU_WEIT_NOTEN;
    default:
      return k.objekt === "Tasten" ? ZU_FRUEH_TASTEN : ZU_FRUEH_NOTEN;
  }
}

// ---------------------------------------------------------------- Notenpaare

export interface Paar {
  /** tieferer Ton */
  u: Ton;
  /** höherer Ton */
  o: Ton;
}

export const paarAnzeige = (schluessel: Schluessel, p: Paar, hoehereLinks = false): Anzeige => ({
  art: "noten",
  schluessel,
  toene: hoehereLinks ? [p.o, p.u] : [p.u, p.o],
});
export const paarText = (p: Paar): string => `${tonName(p.u)} bis ${tonName(p.o)}`;
export const istTritonus = (p: Paar): boolean => istTritonusPaar(p.u, p.o);
export const intervallDesPaars = (p: Paar): IntervallEintrag | null => intervallVon(p.u, p.o);
export const hatVorzeichen = (p: Paar): boolean => p.u.vz !== 0 || p.o.vz !== 0;

/** Position der unteren Note (gerade = Linie) */
const lageBit = (pos: number): number => ((pos % 2) + 2) % 2;
const VZ: readonly Vorzeichen[] = [-1, 0, 1];

export interface PaarWunsch {
  zahl: number;
  /** Halbtonzahl; fehlt sie, gilt jede Art der Tabelle (der Tritonus nur mit `tritonus`) */
  halbtoene?: number;
  tritonus?: boolean;
  schluessel: Schluessel;
  /** Position der unteren Note: 0 = Linie, 1 = Zwischenraum, null = egal */
  lage: 0 | 1 | null;
  /** true = mindestens ein Vorzeichen, false = keines, null = egal */
  vorzeichen: boolean | null;
  von: number;
  bis: number;
}

/** Ein Notenpaar zum Wunsch (zufällig aus allen passenden) oder null; Namen nur gebräuchlich, nie Doppelvorzeichen */
export function baueIntervallPaar(rng: Zufall, w: PaarWunsch): Paar | null {
  const kandidaten: Paar[] = [];
  for (let p = w.von; p + w.zahl - 1 <= w.bis; p++) {
    if (w.lage !== null && lageBit(p) !== w.lage) continue;
    for (const vu of VZ) {
      for (const vo of VZ) {
        const mit = vu !== 0 || vo !== 0;
        if (w.vorzeichen !== null && w.vorzeichen !== mit) continue;
        const u = tonAn(p, w.schluessel, vu);
        const o = tonAn(p + w.zahl - 1, w.schluessel, vo);
        if (!gebraeuchlich(u) || !gebraeuchlich(o)) continue;
        if (w.halbtoene !== undefined ? midi(o) - midi(u) !== w.halbtoene : !intervallVon(u, o) || (!w.tritonus && istTritonusPaar(u, o))) continue;
        kandidaten.push({ u, o });
      }
    }
  }
  // lieber ein Vorzeichen an einer Note als an beiden
  const einfach = kandidaten.filter((k) => (k.u.vz !== 0 ? 1 : 0) + (k.o.vz !== 0 ? 1 : 0) <= 1);
  const wahl = w.vorzeichen === true && einfach.length ? einfach : kandidaten;
  return wahl.length ? rng.pick(wahl) : null;
}

export interface OptionsSpez {
  zahl: number;
  halbtoene?: number;
}

export interface PaarOption {
  schluessel: Schluessel;
  paar: Paar;
}

/**
 * Drei Paar-Optionen (Lösung zuerst): Schlüssel, Lage der unteren Note und Vorzeichen werden je Option unabhängig und gleich
 * verteilt gezogen. So ist eine Option, die als einzige in einem Merkmal abweicht, so oft richtig wie jede andere: Weder Schlüssel
 * noch Lage noch Vorzeichen verraten etwas, auch nicht durch Ausschluss. Kein Paar gleicht dem gezeigten oder einem anderen, und
 * keines hat dieselben Buchstaben wie das gezeigte.
 */
export function ziehePaarOptionen(
  rng: Zufall,
  spez: readonly [OptionsSpez, OptionsSpez, OptionsSpez],
  cfg: { schluessel: readonly Schluessel[]; von: number; bis: number; vorzeichen: boolean; gezeigt: { schluessel: Schluessel; paar: Paar } },
): PaarOption[] {
  for (let versuch = 0; versuch < 400; versuch++) {
    const schl = spez.map(() => rng.pick(cfg.schluessel));
    const lagen = spez.map(() => rng.int(0, 1) as 0 | 1);
    const vzs = spez.map(() => (cfg.vorzeichen ? rng.next() < 0.5 : false));
    const optionen: PaarOption[] = [];
    let ok = true;
    for (let i = 0; i < 3 && ok; i++) {
      const p = baueIntervallPaar(rng, { zahl: spez[i].zahl, halbtoene: spez[i].halbtoene, schluessel: schl[i], lage: lagen[i], vorzeichen: vzs[i], von: cfg.von, bis: cfg.bis });
      if (!p) ok = false;
      else optionen.push({ schluessel: schl[i], paar: p });
    }
    if (!ok) continue;
    const g = cfg.gezeigt.paar;
    if (optionen.some((o) => o.paar.u.stamm === g.u.stamm && o.paar.o.stamm === g.o.stamm)) continue;
    const keys = [...optionen.map((o) => JSON.stringify([o.schluessel, o.paar])), JSON.stringify([cfg.gezeigt.schluessel, cfg.gezeigt.paar])];
    if (new Set(keys).size !== 4) continue;
    return optionen;
  }
  throw new Error("ziehePaarOptionen: keine passende Auswahl gefunden");
}

/** Folge „Linie, Zwischenraum, Linie“ für Positionen von … bis (gerade = Linie) */
export function platzFolge(vonPos: number, bisPos: number): string {
  const teile: string[] = [];
  for (let p = vonPos; p <= bisPos; p++) teile.push(lageBit(p) === 0 ? "Linie" : "Zwischenraum");
  return teile.join(", ");
}
