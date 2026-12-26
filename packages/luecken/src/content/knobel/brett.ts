// Stand eines Bretts und die Züge darauf: rein, ohne Oberfläche. Jeder Zug liefert einen neuen Stand (oder denselben, wenn er nichts ändert).
import { zahlAus } from "./rechnen";
import type { BauenBrett, Brett, FaerbenBrett, Karte, KartenBrett, PunkteBrett, Stand, StandVon, Teil, ZahlenBrett, Zelle } from "./typen";

export type Platz = Extract<Teil, { k: "platz" }>;
export const plaetzeVon = (brett: KartenBrett): Platz[] => brett.teile.filter((teil): teil is Platz => teil.k === "platz");
export const kartenWert = (karte: Karte | undefined): number | null => (karte ? karte.wert ?? zahlAus(karte.text) : null);
export const stellenVon = (brett: ZahlenBrett, feld: number): number => brett.felder[feld]?.stellen ?? 3;

export function leererStand<B extends Brett>(brett: B): StandVon<B> {
  const stand = ((): Stand => {
    switch (brett.art) {
      case "karten": return { art: "karten", plaetze: plaetzeVon(brett).map(() => null) };
      case "faerben": {
        const farben = Array.from({ length: brett.spalten * brett.zeilen }, () => 0);
        for (const [x, y, farbe] of brett.fest ?? []) farben[y * brett.spalten + x] = farbe;
        return { art: "faerben", farben };
      }
      case "punkte": return { art: "punkte", punkte: [] };
      case "bauen": {
        const hoehen = Array.from({ length: brett.spalten * brett.zeilen }, () => 0);
        for (const [x, y, h] of brett.fest ?? []) hoehen[y * brett.spalten + x] = h;
        return { art: "bauen", hoehen };
      }
      case "zahlen": return { art: "zahlen", texte: brett.felder.map(() => "") };
    }
  })();
  return stand as StandVon<B>;
}

const ganz = (wert: unknown, von: number, bis: number): wert is number => typeof wert === "number" && Number.isInteger(wert) && wert >= von && wert <= bis;

/** Passt ein gespeicherter Stand zu diesem Brett? (Pause, Protokoll, Meldung) */
export function standPasst(brett: Brett, stand: unknown): stand is Stand {
  const s = stand as Partial<Record<string, unknown>> | null;
  if (!s || typeof s !== "object" || s.art !== brett.art) return false;
  switch (brett.art) {
    case "karten": {
      const n = plaetzeVon(brett).length, p = s.plaetze;
      return Array.isArray(p) && p.length === n && p.every((k) => k === null || ganz(k, 0, brett.karten.length - 1))
        && (!!brett.mehrfach || new Set(p.filter((k) => k !== null)).size === p.filter((k) => k !== null).length);
    }
    case "faerben": return Array.isArray(s.farben) && s.farben.length === brett.spalten * brett.zeilen && s.farben.every((f) => ganz(f, 0, 2));
    case "punkte": return Array.isArray(s.punkte) && s.punkte.length <= 40 && s.punkte.every((p) => Array.isArray(p) && p.length === 2 && ganz(p[0], 0, brett.xMax) && ganz(p[1], 0, brett.yMax));
    case "bauen": return Array.isArray(s.hoehen) && s.hoehen.length === brett.spalten * brett.zeilen && s.hoehen.every((h) => ganz(h, 0, 20));
    case "zahlen": return Array.isArray(s.texte) && s.texte.length === brett.felder.length && s.texte.every((t) => typeof t === "string" && t.length <= 12);
  }
}

export const gleicherStand = (a: Stand, b: Stand): boolean => JSON.stringify(a) === JSON.stringify(b);
export const istLeer = (brett: Brett, stand: Stand): boolean => gleicherStand(stand, leererStand(brett));

/** Was fehlt, bevor sich Prüfen lohnt? null = vollständig. Zählt nie als Fehlversuch. */
export function wasFehlt(brett: Brett, stand: Stand): string | null {
  if (brett.art === "karten" && stand.art === "karten") {
    const leer = stand.plaetze.filter((k) => k === null).length;
    return leer === 0 ? null : leer === 1 ? "Ein Platz ist noch frei." : `${leer} Plätze sind noch frei.`;
  }
  if (brett.art === "zahlen" && stand.art === "zahlen") {
    const leer = stand.texte.filter((t) => zahlAus(t) === null).length;
    return leer === 0 ? null : brett.felder.length === 1 ? "Trag zuerst eine Zahl ein." : leer === 1 ? "Ein Feld ist noch leer." : `${leer} Felder sind noch leer.`;
  }
  if (!istLeer(brett, stand)) return null;
  return brett.art === "punkte" ? "Setz zuerst einen Punkt." : brett.art === "bauen" ? "Setz zuerst einen Würfel." : "Färbe zuerst ein Kästchen.";
}

// ---------------------------------------------------------------------------
// Karten

type KartenStand = StandVon<KartenBrett>;

/** Nimmt der Platz diese Karte? (nur Zahlen bzw. nur Rechenzeichen) */
export function passtAuf(brett: KartenBrett, karte: number, platz: number): boolean {
  const nimmt = plaetzeVon(brett)[platz]?.nimmt;
  if (!nimmt) return platz >= 0 && platz < plaetzeVon(brett).length;
  return (kartenWert(brett.karten[karte]) !== null) === (nimmt === "zahl");
}

/** Karten, die noch im Vorrat liegen */
export const imVorrat = (brett: KartenBrett, stand: KartenStand): boolean[] => brett.karten.map((_, i) => !!brett.mehrfach || !stand.plaetze.includes(i));

/** erster freier Platz, der die Karte nimmt; -1 = keiner */
export const freierPlatz = (brett: KartenBrett, stand: KartenStand, karte?: number): number => stand.plaetze.findIndex((k, i) => k === null && (karte === undefined || passtAuf(brett, karte, i)));

/** Karte aus dem Vorrat auf einen Platz; was dort lag, geht zurück in den Vorrat */
export function legeKarte(brett: KartenBrett, stand: KartenStand, karte: number, platz: number): KartenStand {
  if (!passtAuf(brett, karte, platz) || stand.plaetze[platz] === karte) return stand;
  return { art: "karten", plaetze: stand.plaetze.map((k, i) => (i === platz ? karte : !brett.mehrfach && k === karte ? null : k)) };
}

export function nimmKarte(stand: KartenStand, platz: number): KartenStand {
  if (stand.plaetze[platz] === null || stand.plaetze[platz] === undefined) return stand;
  return { art: "karten", plaetze: stand.plaetze.map((k, i) => (i === platz ? null : k)) };
}

/** zwei Plätze tauschen (einer darf leer sein) */
export function tausche(brett: KartenBrett, stand: KartenStand, a: number, b: number): KartenStand {
  const ka = stand.plaetze[a], kb = stand.plaetze[b];
  if (a === b || ka === undefined || kb === undefined || ka === kb) return stand;
  if ((ka !== null && !passtAuf(brett, ka, b)) || (kb !== null && !passtAuf(brett, kb, a))) return stand;
  return { art: "karten", plaetze: stand.plaetze.map((k, i) => (i === a ? kb : i === b ? ka : k)) };
}

// ---------------------------------------------------------------------------
// Färben, Punkte, Bauen, Zahlen

export const istFest = (brett: FaerbenBrett | BauenBrett, x: number, y: number): boolean => (brett.fest ?? []).some(([a, b]) => a === x && b === y);
export const istFrei = (brett: FaerbenBrett, x: number, y: number): boolean => (brett.frei ?? []).some(([a, b]) => a === x && b === y);

export function faerbe(brett: FaerbenBrett, stand: StandVon<FaerbenBrett>, x: number, y: number, farbe: number): StandVon<FaerbenBrett> {
  const i = y * brett.spalten + x;
  if (x < 0 || y < 0 || x >= brett.spalten || y >= brett.zeilen || istFest(brett, x, y) || istFrei(brett, x, y) || stand.farben[i] === farbe) return stand;
  return { art: "faerben", farben: stand.farben.map((f, k) => (k === i ? farbe : f)) };
}

/** Punkt setzen; liegt dort schon einer, wird er weggenommen. Auf gegebenen Punkten liegt nie ein zweiter. */
export function setzePunkt(brett: PunkteBrett, stand: StandVon<PunkteBrett>, [x, y]: Zelle): StandVon<PunkteBrett> {
  if (x < 0 || y < 0 || x > brett.xMax || y > brett.yMax || (brett.fest ?? []).some((p) => p.bei[0] === x && p.bei[1] === y)) return stand;
  if (stand.punkte.some((p) => p[0] === x && p[1] === y)) return { art: "punkte", punkte: stand.punkte.filter((p) => p[0] !== x || p[1] !== y) };
  if (stand.punkte.length >= (brett.hoechstens ?? 12)) return stand;
  return { art: "punkte", punkte: [...stand.punkte, [x, y]] };
}

export function baue(brett: BauenBrett, stand: StandVon<BauenBrett>, x: number, y: number, um: 1 | -1): StandVon<BauenBrett> {
  const i = y * brett.spalten + x, hoehe = (stand.hoehen[i] ?? 0) + um;
  if (x < 0 || y < 0 || x >= brett.spalten || y >= brett.zeilen || istFest(brett, x, y) || hoehe < 0 || hoehe > brett.hoch) return stand;
  return { art: "bauen", hoehen: stand.hoehen.map((h, k) => (k === i ? hoehe : h)) };
}

/** Taste des Ziffernblocks: Ziffer anhängen, „weg“ = letzte löschen, „leer“ = Feld leeren. Keine führende Null. */
export function tippe(brett: ZahlenBrett, stand: StandVon<ZahlenBrett>, feld: number, taste: string): StandVon<ZahlenBrett> {
  const alt = stand.texte[feld];
  if (alt === undefined) return stand;
  const neu = taste === "weg" ? alt.slice(0, -1) : taste === "leer" ? "" : /^\d$/.test(taste) ? (alt === "0" ? taste : alt + taste) : alt;
  if (neu === alt || neu.length > stellenVon(brett, feld)) return stand;
  return { art: "zahlen", texte: stand.texte.map((t, i) => (i === feld ? neu : t)) };
}
