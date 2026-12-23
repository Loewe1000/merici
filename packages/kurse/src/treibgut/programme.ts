/**
 * Treibgut: die Programmbibliothek. Kein Programm geht verloren: Jedes hat einen Namen, sein Logbuch mit allen gestarteten
 * Fassungen und die Fangwerte dazu. Gelöschtes liegt im Papierkorb. Alles reine Funktionen auf einer Liste.
 */
import { gleichesProgramm, textsprache, type Sprache, type Textsprache } from "./sprachen.ts";
import { GUETER, type Lager, type RoboterId } from "./welt.ts";

export type Art = "greifer" | "werkbank" | "floss";
export const ART: Record<RoboterId, Art> = { steg: "greifer", steg2: "greifer", werkbank: "werkbank", floss: "floss" };
export const ART_NAME: Record<Art, string> = { greifer: "Greifer", werkbank: "Werkbank", floss: "Floß" };
export type { Sprache } from "./sprachen.ts";
/** Eine Fassung im Logbuch, als Text in Python oder JavaScript (`js`). Blöcke werden als Python gespeichert und entstehen daraus neu. */
export interface Fassung { nr: number; zeit: number; code: string; js?: true; werte?: Partial<Lager>; pannen?: number }
export interface Programm {
  id: string;
  name: string;
  art: Art;
  sprache: Sprache;
  code: string;
  /** Derselbe Inhalt zuletzt in der anderen Textsprache: So bleiben Kommentare beim Hin- und Herwechseln erhalten. */
  zweit?: { sprache: Textsprache; code: string };
  /** Anordnung der Blöcke samt losen Blöcken (nur im Blockmodus) */
  bloecke?: unknown;
  notiz: string;
  geaendert: number;
  logbuch: Fassung[];
  /** Im Papierkorb seit */
  weg?: number;
}
/** Zu jedem Auftrag gehört ein eigenes Programm, dazu kommen die für den freien Fluss. */
export const MAX_PROGRAMME = 120;
export const MAX_FASSUNGEN = 20;
export const MAX_CODE = 12_000;
export const MAX_NAME = 40;
/** Obergrenze des gespeicherten Standes; älteste Fassungen gehen zuerst */
export const MAX_BYTES = 400_000;

export const aktive = (liste: readonly Programm[]): Programm[] => liste.filter((p) => !p.weg);
export const findeProgramm = (liste: readonly Programm[], id: string | undefined): Programm | undefined => liste.find((p) => p.id === id);

/** Freier Name: „Greifer 3“ oder „Holz und Flaschen 2“ */
export function freierName(liste: readonly Programm[], wunsch: string): string {
  const name = wunsch.trim().slice(0, MAX_NAME) || "Programm";
  const da = new Set(liste.map((p) => p.name));
  if (!da.has(name)) return name;
  const stamm = name.replace(/ \d+$/, "").slice(0, MAX_NAME - 4);
  for (let n = 2; ; n++) if (!da.has(`${stamm} ${n}`)) return `${stamm} ${n}`;
}
function freieId(liste: readonly Programm[]): string {
  const hoch = liste.reduce((n, p) => Math.max(n, Number(p.id.slice(1)) || 0), 0);
  return `p${hoch + 1}`;
}
/** Neues Programm vorn in der Liste. Ist die Bibliothek voll, macht zuerst der Papierkorb Platz; sonst null. */
export function legeAn(liste: readonly Programm[], neu: { name?: string; art: Art; sprache: Sprache; code?: string; bloecke?: unknown; notiz?: string }, zeit: number): { liste: Programm[]; programm: Programm } | null {
  let rest = [...liste];
  if (rest.length >= MAX_PROGRAMME) {
    const alt = rest.filter((p) => p.weg).sort((a, b) => a.weg! - b.weg!)[0];
    if (!alt) return null;
    rest = rest.filter((p) => p !== alt);
  }
  const programm: Programm = {
    id: freieId(liste), name: freierName(rest, neu.name ?? `${ART_NAME[neu.art]} 1`), art: neu.art, sprache: neu.sprache, code: neu.code ?? "",
    ...(neu.bloecke === undefined ? {} : { bloecke: neu.bloecke }), notiz: neu.notiz ?? "", geaendert: zeit, logbuch: [],
  };
  return { liste: [programm, ...rest], programm };
}
export const aendere = (liste: readonly Programm[], id: string, neu: Partial<Programm>): Programm[] => liste.map((p) => (p.id === id ? { ...p, ...neu } : p));
export function dupliziere(liste: readonly Programm[], id: string, zeit: number) {
  const p = findeProgramm(liste, id);
  return p ? legeAn(liste, { ...p, name: p.name }, zeit) : null;
}

export const fassungSprache = (f: Fassung): Textsprache => (f.js ? "javascript" : "python");
/** Trägt eine gestartete Fassung ins Logbuch ein. Dieselbe Fassung wie zuletzt bekommt nur neue Werte. */
export function trageEin(p: Programm, zeit: number, werte?: Partial<Lager>, pannen?: number): Programm {
  const letzte = p.logbuch.at(-1);
  const knapp = werte && (Object.fromEntries(GUETER.filter((g) => werte[g]).map((g) => [g, werte[g]])) as Partial<Lager>);
  const sprache = textsprache(p.sprache);
  // Derselbe Text oder nur in die andere Sprache übersetzt: keine neue Fassung
  const gleich = !!letzte && (fassungSprache(letzte) === sprache ? letzte.code === p.code : gleichesProgramm(letzte.code, fassungSprache(letzte), p.code, sprache));
  const eintrag: Fassung = { nr: gleich ? letzte.nr : (letzte?.nr ?? 0) + 1, zeit, code: p.code, ...(sprache === "javascript" ? { js: true } : {}), ...(knapp ? { werte: knapp, pannen: pannen ?? 0 } : {}) };
  let logbuch = gleich ? [...p.logbuch.slice(0, -1), eintrag] : [...p.logbuch, eintrag];
  while (logbuch.length > MAX_FASSUNGEN) {
    // Die beste Fassung bleibt, auch wenn sie alt ist.
    const beste = besteFassung({ ...p, logbuch });
    const weg = logbuch.findIndex((f) => f !== beste);
    logbuch = logbuch.filter((_, i) => i !== weg);
  }
  return { ...p, logbuch };
}

/** Wie viel die einzelnen Güter beim Vergleich zählen: Seltenes zählt mehr. */
const GEWICHT: Lager = { holz: 1, flasche: 2, fass: 5, messing: 5, plan: 4, baugruppe: 12, bernstein: 3 };
export const punkte = (werte: Partial<Lager> | undefined): number => GUETER.reduce((n, g) => n + (werte?.[g] ?? 0) * GEWICHT[g], 0);
export function besteFassung(p: Pick<Programm, "logbuch">): Fassung | undefined {
  return p.logbuch.reduce<Fassung | undefined>((a, b) => (b.werte && (!a || punkte(b.werte) > punkte(a.werte)) ? b : a), undefined);
}

/** Kürzt die ältesten Fassungen, bis alles in die Grenze passt (die jeweils letzte und beste bleiben). */
export function passtHinein(liste: Programm[], grenze = MAX_BYTES): Programm[] {
  let aus = liste;
  while (JSON.stringify(aus).length > grenze) {
    let aelteste: { p: Programm; f: Fassung } | null = null;
    for (const p of aus) {
      const beste = besteFassung(p);
      for (const f of p.logbuch.slice(0, -1)) if (f !== beste && (!aelteste || f.zeit < aelteste.f.zeit)) aelteste = { p, f };
    }
    if (!aelteste) return aus;
    const { p, f } = aelteste;
    aus = aus.map((x) => (x === p ? { ...x, logbuch: x.logbuch.filter((y) => y !== f) } : x));
  }
  return aus;
}
