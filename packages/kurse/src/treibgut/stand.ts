/** Treibgut: der gespeicherte Spielstand (ein Stand je Konto) und seine Prüfung. Läuft auf Server und in der App. */
import { AUFTRAEGE } from "./auftraege.ts";
import { BAUM, SCHIFFE } from "./baum.ts";
import { MAX_CODE, MAX_FASSUNGEN, MAX_NAME, MAX_PROGRAMME, ART_NAME, type Fassung, type Programm } from "./programme.ts";
import { BAHNEN, GUETER, keinePannen, leeresLager, neueWerft, ROBOTER, TAFEL_PLAETZE, type RoboterId, type Werft } from "./welt.ts";

export interface Spielstand {
  v: 2;
  /** Der freie Fluss samt Ausbauten; die Übungsbucht entsteht bei jedem Start neu. */
  werft: Werft;
  programme: Programm[];
  /** Welches Programm welcher Roboter bekommt */
  zuteilung: Partial<Record<RoboterId, string>>;
  wimpel: string[];
  /** Ausbauten, deren Karte „Neu“ schon gelesen ist */
  gelesen: string[];
  /** Geschaffte Aufträge */
  geschafft: string[];
  /** Der Auftrag, an dem gerade gearbeitet wird */
  auftrag: string;
  /** Welches Programm zu welchem Auftrag in der Bucht gehört */
  loesung: Record<string, string>;
  /** Am freien Fluss statt bei den Aufträgen (erst nach der Jolle) */
  frei: boolean;
}
export const neuerStand = (): Spielstand => ({ v: 2, werft: neueWerft(), programme: [], zuteilung: {}, wimpel: [], gelesen: [], geschafft: [], auftrag: AUFTRAEGE[0].id, loesung: {}, frei: false });

/** Programme aus der ersten Fassung des Spiels: „kescher()“ heißt jetzt „fische()“, „warte()“ braucht eine Zahl. */
const aelter = (code: string): string => code.replace(/\bkescher\(/g, "fische(").replace(/\bwarte\(\s*\)/g, "warte(1)");

/** Ab wann der Kurs als geschafft gilt: Das erste Schiff ist vom Stapel gelaufen. */
export const geschafft = (s: Pick<Spielstand, "werft">): boolean => s.werft.ab.jolle !== undefined;
export const schiffe = (s: Pick<Spielstand, "werft">): number => SCHIFFE.filter((id) => s.werft.ab[id] !== undefined).length;

const obj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const zahl = (v: unknown, max = 1e9): number | null => (typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= max ? Math.floor(v) : null);
const text = (v: unknown, max: number): string | null => (typeof v === "string" && v.length <= max ? v : null);
const liste = (v: unknown, max: number): unknown[] => (Array.isArray(v) ? v.slice(0, max) : []);

const namenLang = (v: unknown) => liste(v, 300).filter((x): x is string => typeof x === "string");

/** Liest einen gespeicherten Stand. Unbekanntes fällt weg, Fehlendes bekommt den Startwert; ganz Unlesbares ergibt null. */
export function pruefeStand(roh: unknown): Spielstand | null {
  if (!obj(roh) || (roh.v !== 1 && roh.v !== 2) || !obj(roh.werft)) return null;
  // Der alte Baum passt nicht mehr: Die Werft beginnt neu, die Programme bleiben.
  const alt = roh.v === 1;
  const r = alt ? {} : roh.werft;
  const w = neueWerft();
  w.uhr = zahl(r.uhr) ?? 0;
  if (obj(r.ab)) for (const a of BAUM) { const t = zahl(r.ab[a.id]); if (t !== null && a.von.every((v) => w.ab[v] !== undefined)) w.ab[a.id] = t; }
  w.lager = leeresLager();
  if (obj(r.lager)) for (const g of GUETER) w.lager[g] = zahl(r.lager[g]) ?? 0;
  if (obj(r.teile)) for (const [k, n] of Object.entries(r.teile).slice(0, 40)) { const z = zahl(n); if (z && k.length < 30) w.teile[k] = z; }
  if (obj(r.bahn)) w.bahn = { steg: zahl(r.bahn.steg, BAHNEN - 1) ?? 2, steg2: zahl(r.bahn.steg2, BAHNEN - 1) ?? 2 };
  w.weg = liste(r.weg, 80).filter((k): k is string => typeof k === "string" && /^(?:f\d+|\d,-?\d+)$/.test(k));
  w.kisten = liste(r.kisten, 6).map((n) => zahl(n)).filter((n): n is number => n !== null);
  w.post = liste(r.post, 8).map((n) => zahl(n)).filter((n): n is number => n !== null);
  for (const k of ["kisteNr", "versuche", "postNr", "flaschenNr", "auftragNr"] as const) w[k] = zahl(r[k]) ?? 0;
  if (r.letzter === "offen" || r.letzter === "klein" || r.letzter === "gross") w.letzter = r.letzter;
  if (obj(r.floss)) w.floss = { ort: zahl(r.floss.ort, w.ab.seekarte !== undefined ? 23 : 11) ?? 0, karte: zahl(r.floss.karte) ?? 0, fund: zahl(r.floss.fund, 3) ?? 0 };
  w.tafel = Array.from({ length: TAFEL_PLAETZE }, (_, i) => { const t = liste(r.tafel, TAFEL_PLAETZE)[i]; return typeof t === "number" && Number.isFinite(t) ? t : (text(t, 200) ?? 0); });
  w.pannen = keinePannen();
  if (obj(r.pannen)) for (const k of Object.keys(w.pannen) as (keyof typeof w.pannen)[]) w.pannen[k] = zahl(r.pannen[k]) ?? 0;

  const programme: Programm[] = [];
  const ids = new Set<string>();
  for (const p of liste(roh.programme, MAX_PROGRAMME)) {
    if (!obj(p)) continue;
    const id = text(p.id, 12);
    const roher = text(p.code, MAX_CODE);
    const code = roher !== null && alt ? aelter(roher).slice(0, MAX_CODE) : roher;
    if (!id || !/^p\d+$/.test(id) || ids.has(id) || code === null || !Object.hasOwn(ART_NAME, String(p.art))) continue;
    ids.add(id);
    const logbuch: Fassung[] = [];
    for (const f of liste(p.logbuch, MAX_FASSUNGEN)) {
      if (!obj(f)) continue;
      const c0 = text(f.code, MAX_CODE);
      if (c0 === null) continue;
      const c = alt ? aelter(c0).slice(0, MAX_CODE) : c0;
      const werte = obj(f.werte) ? Object.fromEntries(GUETER.flatMap((g) => { const n = zahl((f.werte as Record<string, unknown>)[g], 1e5); return n ? [[g, n]] : []; })) : undefined;
      logbuch.push({ nr: zahl(f.nr) ?? logbuch.length + 1, zeit: zahl(f.zeit, 1e14) ?? 0, code: c, ...(f.js === true ? { js: true as const } : {}), ...(werte ? { werte, pannen: zahl(f.pannen) ?? 0 } : {}) });
    }
    const weg = zahl(p.weg, 1e14);
    const zweitCode = obj(p.zweit) && !alt ? text(p.zweit.code, MAX_CODE) : null;
    const zweit: Programm["zweit"] | null = zweitCode && obj(p.zweit) ? { sprache: p.zweit.sprache === "javascript" ? "javascript" : "python", code: zweitCode } : null;
    programme.push({
      id, name: text(p.name, MAX_NAME)?.trim() || "Programm", art: p.art as Programm["art"], sprache: p.sprache === "python" || p.sprache === "javascript" ? p.sprache : "blocks", code,
      ...(zweit ? { zweit } : {}),
      ...(obj(p.bloecke) && !alt && JSON.stringify(p.bloecke).length <= 60_000 ? { bloecke: p.bloecke } : {}),
      notiz: text(p.notiz, 400) ?? "", geaendert: zahl(p.geaendert, 1e14) ?? 0, logbuch, ...(weg ? { weg } : {}),
    });
  }
  const zuteilung: Spielstand["zuteilung"] = {};
  if (obj(roh.zuteilung) && !alt) for (const x of ROBOTER) { const id = roh.zuteilung[x]; if (typeof id === "string" && ids.has(id)) zuteilung[x] = id; }
  const namen = (v: unknown) => [...new Set(liste(v, 60).filter((x): x is string => typeof x === "string" && x.length < 40))];
  if (alt) return { ...neuerStand(), programme };
  const geschafft = AUFTRAEGE.filter((a) => namenLang(roh.geschafft).includes(a.id)).map((a) => a.id);
  const loesung: Spielstand["loesung"] = {};
  if (obj(roh.loesung)) for (const a of AUFTRAEGE) { const id = roh.loesung[a.id]; if (typeof id === "string" && ids.has(id)) loesung[a.id] = id; }
  const offen = (id: unknown) => AUFTRAEGE.find((a) => a.id === id && (a.ausbau === "start" || w.ab[a.ausbau] !== undefined));
  const auftrag = (offen(roh.auftrag) ?? AUFTRAEGE.find((a) => offen(a.id) && !geschafft.includes(a.id)) ?? AUFTRAEGE[0]).id;
  return { v: 2, werft: w, programme, zuteilung, wimpel: namen(roh.wimpel), gelesen: namen(roh.gelesen), geschafft, auftrag, loesung, frei: roh.frei === true && w.ab.jolle !== undefined };
}
