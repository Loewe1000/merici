/** Treibgut: der Betrieb. Alle Roboter arbeiten Takt für Takt nebeneinander; dazu Testbecken und Meisterprüfung. */
import type { Program, Value } from "../course/engine.ts";
import { fuehreProgramm, ProgrammFehler, type Befehl } from "./laufzeit.ts";
import { frage, fuehreAus, GUETER, keinePannen, leeresLager, neueWerft, ROBOTER, sofort, type Lager, type Pannen, type RoboterId, type Tat, type Werft } from "./welt.ts";

export type MotorStand = "laeuft" | "fertig" | "fehler";
export interface Motor {
  stand: MotorStand;
  /** Takt, ab dem der Roboter wieder frei ist */
  frei: number;
  aktiv?: string;
  fehler?: { text: string; nodeId?: string };
  ausgaben: Value[];
  generator: Generator<Befehl, void, void>;
}
export type Flotte = Partial<Record<RoboterId, Program>>;

export class Betrieb {
  readonly motoren: Partial<Record<RoboterId, Motor>> = {};
  constructor(readonly werft: Werft) {}

  starte(roboter: RoboterId, program: Program): void {
    const w = this.werft;
    // Im freien Fluss beginnt jeder Start in der Mitte, sonst greift ein richtiges Programm je nach Vorgänger daneben.
    if (!w.strecke && (roboter === "steg" || roboter === "steg2")) w.bahn[roboter] = 2;
    const motor: Motor = {
      stand: "laeuft", frei: Math.max(w.uhr, this.motoren[roboter]?.frei ?? 0), ausgaben: [],
      generator: fuehreProgramm(program, {
        frage: (name, args) => frage(w, roboter, name, args),
        sofort: (name, args) => sofort(w, name, args),
        ausgabe: (wert) => { motor.ausgaben.push(wert); if (motor.ausgaben.length > 60) motor.ausgaben.shift(); },
      }),
    };
    this.motoren[roboter] = motor;
  }
  halte(roboter: RoboterId): void { delete this.motoren[roboter]; }
  laeuft(roboter?: RoboterId): boolean {
    return roboter ? this.motoren[roboter]?.stand === "laeuft" : ROBOTER.some((r) => this.motoren[r]?.stand === "laeuft");
  }

  /** Ein Takt für alle: Jeder freie Roboter tut seinen nächsten Befehl, dann fließt der Fluss eine Spalte weiter. */
  takt(): Tat[] {
    const taten: Tat[] = [];
    for (const roboter of ROBOTER) {
      const motor = this.motoren[roboter];
      if (!motor || motor.stand !== "laeuft" || motor.frei > this.werft.uhr) continue;
      try {
        const naechster = motor.generator.next();
        if (naechster.done) { motor.stand = "fertig"; motor.aktiv = undefined; continue; }
        const { name, args, nodeId } = naechster.value;
        motor.aktiv = nodeId;
        let tat: Tat;
        try { tat = fuehreAus(this.werft, roboter, name, args); }
        catch (e) { throw new ProgrammFehler((e as Error).message, nodeId); }
        motor.frei = this.werft.uhr + tat.dauer;
        taten.push(tat);
      } catch (e) {
        if (!(e instanceof ProgrammFehler)) throw e;
        motor.stand = "fehler";
        motor.fehler = { text: e.message, nodeId: e.nodeId };
      }
    }
    this.werft.uhr++;
    return taten;
  }
}

// ------------------------------------------------------------------ Testbecken

/** Ergebnis je 100 Takte (Mittel aus drei Stellen im Fluss) */
export interface Messung {
  gut: Lager;
  /** Anteil jedes Roboters */
  von: Partial<Record<RoboterId, Lager>>;
  pannen: Pannen;
  /** Roboter, deren Programm vor dem Ende aufgehört hat */
  zuEnde: RoboterId[];
  fehler: Partial<Record<RoboterId, { text: string; nodeId?: string }>>;
}
export const TEST_TAKTE = 100;
/** Drei weit auseinanderliegende Stellen: Ein Programm, das nur an einer Stelle passt, fällt hier auf. */
const FENSTER = [40, 1077, 5043];
/** Vorrat im Testbecken, damit die Werkstatt etwas zu verarbeiten hat */
const VORRAT: Partial<Lager> = { holz: 60, messing: 12 };

function fenster(flotte: Flotte, ab: Record<string, number>, start: number, vorlauf: number) {
  const ausbauten = Object.fromEntries(Object.keys(ab).map((id) => [id, -999]));
  // Mit Werkbank braucht der Betrieb Anlauf: Erst müssen Kisten und Zettel da sein.
  const anlauf = ausbauten.werkbank === undefined ? 0 : 40;
  const w = neueWerft(ausbauten, start - anlauf);
  Object.assign(w.lager, VORRAT);
  w.kisteNr = start % 97;
  w.postNr = start % 89;
  w.auftragNr = start % 7;
  w.floss.karte = start % 83;
  const b = new Betrieb(w);
  for (const r of ROBOTER) if (flotte[r]) b.starte(r, flotte[r]!);
  for (let i = 0; i < anlauf + vorlauf; i++) b.takt();
  const pannen = { ...w.pannen };
  const zuwachs = leeresLager();
  const von: Partial<Record<RoboterId, Lager>> = {};
  for (let i = 0; i < TEST_TAKTE; i++)
    for (const tat of b.takt()) {
      const eigen = (von[tat.roboter] ??= leeresLager());
      for (const g of GUETER) { zuwachs[g] += tat.plus?.[g] ?? 0; eigen[g] += tat.plus?.[g] ?? 0; }
    }
  return { w, b, zuwachs, von, pannen: Object.fromEntries(Object.entries(w.pannen).map(([k, n]) => [k, n - pannen[k as keyof Pannen]])) as unknown as Pannen };
}
/** `vorlauf`: So viele Takte arbeitet das Programm schon, bevor gemessen wird. */
export function messe(flotte: Flotte, ab: Record<string, number>, vorlauf = 0): Messung {
  const laeufe = FENSTER.map((s) => fenster(flotte, ab, s, vorlauf));
  const mittel = (f: (l: (typeof laeufe)[number]) => number) => Math.round(laeufe.reduce((n, l) => n + f(l), 0) / laeufe.length);
  const gut = leeresLager();
  for (const g of GUETER) gut[g] = mittel((l) => l.zuwachs[g]);
  const von: Messung["von"] = {};
  for (const r of ROBOTER) if (flotte[r]) von[r] = Object.fromEntries(GUETER.map((g) => [g, mittel((l) => l.von[r]?.[g] ?? 0)])) as Lager;
  const pannen = keinePannen();
  for (const k of Object.keys(pannen) as (keyof Pannen)[]) pannen[k] = mittel((l) => l.pannen[k]);
  const fehler: Messung["fehler"] = {};
  const zuEnde: RoboterId[] = [];
  for (const r of ROBOTER) {
    const mitFehler = laeufe.find((l) => l.b.motoren[r]?.stand === "fehler");
    if (mitFehler) fehler[r] = mitFehler.b.motoren[r]!.fehler;
    if (laeufe.some((l) => l.b.motoren[r]?.stand === "fertig")) zuEnde.push(r);
  }
  return { gut, von, pannen, zuEnde, fehler };
}
export const pannenZahl = (p: Pannen): number => Object.values(p).reduce((a, b) => a + b, 0);

/** Meisterprüfung: Welche Güter fehlen noch? Leer = bestanden. */
export function pruefungOffen(pruefung: Partial<Lager>, m: Messung): { gut: keyof Lager; ist: number; soll: number }[] {
  return (Object.keys(pruefung) as (keyof Lager)[]).filter((g) => m.gut[g] < pruefung[g]!).map((g) => ({ gut: g, ist: m.gut[g], soll: pruefung[g]! }));
}
