/** Treibgut: Schafft ein Programm einen Auftrag? Rechnet eine Strecke ohne Bild durch; das Spiel zeigt denselben Lauf. */
import { countBlocks, type Program, type Value } from "../course/engine.ts";
import { zielVon, type Auftrag, type AuftragStrecke } from "./auftraege.ts";
import { Betrieb, messe, type Motor } from "./betrieb.ts";
import { GUETER, neueBucht, type Gut, type Lager, type Werft } from "./welt.ts";

export interface Fehlbetrag { gut: Gut; ist: number; soll: number }
export interface Ergebnis {
  geschafft: boolean;
  fehlt: Fehlbetrag[];
  /** Falsche oder fehlende Ausgabe */
  sagt?: { ist: Value | undefined; soll: Value };
  fehler?: Motor["fehler"];
  /** Takte seit dem Start */
  takte: number;
  /** Die Zeit war um, bevor das Programm fertig war. */
  zeitUm: boolean;
}

export const takteVon = (a: Auftrag, s: AuftragStrecke | undefined): number => s?.takte ?? a.takte;

/** Was gegenüber dem Start der Strecke im Lager dazugekommen ist */
function gewinn(w: Werft, g: Gut): number { return w.lager[g] - (w.strecke?.lager?.[g] ?? 0); }

/** Stand mitten im Lauf oder am Ende. `ende`: Das Programm ist fertig, hat einen Fehler oder die Zeit ist um. */
export function bewerte(a: Auftrag, s: AuftragStrecke, w: Werft, motor: Motor | undefined): Ergebnis & { ende: boolean } {
  const ziel = zielVon(a, s);
  const takte = w.uhr - (s.uhr ?? 0);
  const fehlt = GUETER.filter((g) => ziel[g] !== undefined && (a.genau ? gewinn(w, g) !== ziel[g] : gewinn(w, g) < ziel[g]!)).map((g) => ({ gut: g, ist: gewinn(w, g), soll: ziel[g]! }));
  const letzte = motor?.ausgaben.at(-1);
  const sagt = s.sagt !== undefined && letzte !== s.sagt ? { ist: letzte, soll: s.sagt } : undefined;
  const zeitUm = takte >= takteVon(a, s) && motor?.stand === "laeuft";
  const fertig = motor?.stand !== "laeuft" && (motor?.frei ?? 0) <= w.uhr;
  // Bei „genau so viel“ und bei einer Ausgabe zählt erst das Ende.
  const amEnde = fertig || zeitUm || takte >= takteVon(a, s);
  const erreicht = !fehlt.length && !sagt && motor?.stand !== "fehler";
  const geschafft = erreicht && (amEnde || (!a.genau && s.sagt === undefined));
  return { geschafft, ende: geschafft || amEnde || motor?.stand === "fehler", fehlt, sagt, fehler: motor?.fehler, takte, zeitUm };
}

/** Rechnet eine Strecke durch. */
export function laufe(a: Auftrag, s: AuftragStrecke, program: Program, ab: Record<string, number>): Ergebnis {
  const b = new Betrieb(neueBucht(s, ab));
  b.starte(a.roboter, program);
  for (;;) {
    const e = bewerte(a, s, b.werft, b.motoren[a.roboter]);
    if (e.ende) return e;
    b.takt();
  }
}
/** Erste Strecke, die das Programm nicht schafft; −1 = alle geschafft */
export function ersteLuecke(a: Auftrag, program: Program, ab: Record<string, number>): number {
  return a.strecken.findIndex((s) => !laufe(a, s, program, ab).geschafft);
}
export const zuVieleBloecke = (a: Auftrag, program: Program): boolean => a.bloecke !== undefined && countBlocks(program) > a.bloecke;

/** Auftrag im freien Fluss: so viel fehlt noch (Mittel im Testbecken) */
export function fehltImFluss(ziel: Partial<Lager>, gut: Lager): Fehlbetrag[] {
  return GUETER.filter((g) => gut[g] < (ziel[g] ?? 0)).map((g) => ({ gut: g, ist: gut[g], soll: ziel[g]! }));
}
export { messe };
