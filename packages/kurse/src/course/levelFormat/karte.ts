/**
 * Gartenkarte als lesbarer Text: `karte` (Zeichen siehe KARTENZEICHEN) plus Listen für alles,
 * was sich nicht in ein Zeichen zeichnen lässt. Hier wird zwischen Text und Spielwelt umgewandelt.
 */
import type {
  Direction,
  Point,
  WorldBaby,
  WorldBurrow,
  WorldCase,
  WorldTurnip,
} from "../engine.ts";
import { KARTENZEICHEN, RICHTUNGEN, type Bau, type GartenRunde } from "./schema.ts";

/** Richtungsbuchstabe zu `Direction` (N 0, O 1, S 2, W 3) und zurück. */
export const richtungVonBuchstabe = (b: string): Direction | undefined => {
  const i = (RICHTUNGEN as readonly string[]).indexOf(b);
  return i >= 0 ? (i as Direction) : undefined;
};
export const buchstabeVonRichtung = (d: Direction) => RICHTUNGEN[d];

const PFEILE = ["^", ">", "v", "<"] as const;
export const KARTE_ERLAUBT = new Set(Object.keys(KARTENZEICHEN));

export interface KartenProblem {
  /** Pfad innerhalb der Runde, z. B. "karte[2]" */
  pfad: string;
  meldung: string;
}

/** Zeichen der Riegelrüben und ihrer Steintore: Rübe `r` gehört zum Tor `R` (Land) oder `X` (Wasser). */
const RUEBEN = { r: "r", s: "s", t: "t" } as const;
const TORE_LAND = { R: "r", S: "s", T: "t" } as const;
const TORE_WASSER = { X: "r", Y: "s", Z: "t" } as const;
const BAU_ZEICHEN = ["A", "B", "C", "D", "E"] as const;

export interface GelesenKarte {
  world: string[];
  start?: Point & { direction: Direction };
  goal?: Point;
  carrots: Point[];
  bridges: Point[];
  babies: WorldBaby[];
  nest?: Point;
  burrows: WorldBurrow[];
  turnips: WorldTurnip[];
  probleme: KartenProblem[];
}

const gleich = (a: Point, b: Point) => a.x === b.x && a.z === b.z;
const reihenfolge = (a: Point, b: Point) => a.z - b.z || a.x - b.x;

/** Liest die Zeichen der Karte; Fehler stehen in `probleme`, die Welt wird trotzdem so gut wie möglich gebaut. */
export function karteLesen(karte: readonly string[], baue?: readonly Bau[]): GelesenKarte {
  const probleme: KartenProblem[] = [];
  const world: string[] = [];
  const carrots: Point[] = [];
  const bridges: Point[] = [];
  const babies: WorldBaby[] = [];
  const nests: Point[] = [];
  const burrows: WorldBurrow[] = [];
  const ruebenAn: { id: string; position: Point }[] = [];
  const toreAn: { id: string; position: Point }[] = [];
  const starts: (Point & { direction: Direction })[] = [];
  let goal: Point | undefined;
  const goals: Point[] = [];
  const breite = karte[0]?.length ?? 0;
  karte.forEach((zeile, z) => {
    if (zeile.length !== breite)
      probleme.push({
        pfad: `karte[${z}]`,
        meldung: `Zeile ${z + 1} der Karte ist ${zeile.length} Zeichen lang, die erste Zeile ${breite}. Alle Zeilen müssen gleich lang sein.`,
      });
    let row = "";
    [...zeile].forEach((zeichen, x) => {
      const punkt = { x, z };
      if (!KARTE_ERLAUBT.has(zeichen)) {
        probleme.push({
          pfad: `karte[${z}]`,
          meldung: `Unbekanntes Zeichen „${zeichen}“ in Zeile ${z + 1}, Spalte ${x + 1}. Erlaubt sind: ${[...KARTE_ERLAUBT].join(" ")}`,
        });
        row += "~";
        return;
      }
      const pfeil = PFEILE.indexOf(zeichen as (typeof PFEILE)[number]);
      if (pfeil >= 0) {
        starts.push({ ...punkt, direction: pfeil as Direction });
        row += ".";
      } else if (zeichen === "F" || zeichen === "f") {
        goals.push(punkt);
        if (zeichen === "f") carrots.push(punkt);
        row += ".";
      } else if (zeichen === "k") {
        carrots.push(punkt);
        row += ".";
      } else if (zeichen === "=") {
        bridges.push(punkt);
        row += "~";
      } else if (zeichen === "i") row += "i";
      else if (/^[1-9]$/.test(zeichen)) {
        babies.push({ position: punkt, number: Number(zeichen) });
        row += ".";
      } else if (zeichen === "N") {
        nests.push(punkt);
        row += ".";
      } else if ((BAU_ZEICHEN as readonly string[]).includes(zeichen)) {
        burrows.push({ id: zeichen.toLowerCase(), position: punkt });
        row += ".";
      } else if (zeichen in RUEBEN) {
        ruebenAn.push({ id: zeichen, position: punkt });
        row += ".";
      } else if (zeichen in TORE_LAND) {
        toreAn.push({ id: TORE_LAND[zeichen as keyof typeof TORE_LAND], position: punkt });
        row += ".";
      } else if (zeichen in TORE_WASSER) {
        toreAn.push({ id: TORE_WASSER[zeichen as keyof typeof TORE_WASSER], position: punkt });
        row += "~";
      } else row += zeichen;
    });
    world.push(row);
  });
  if (goals.length > 1)
    probleme.push({
      pfad: "karte",
      meldung: `Die Karte hat ${goals.length} Fahnen (F), erlaubt ist höchstens eine.`,
    });
  goal = goals[0];
  if (starts.length > 1)
    probleme.push({
      pfad: "karte",
      meldung: `Die Karte hat ${starts.length} Startfelder (^ > v <), es braucht genau eines.`,
    });
  if (nests.length > 1)
    probleme.push({
      pfad: "karte",
      meldung: `Die Karte hat ${nests.length} Nester (N), erlaubt ist höchstens eines.`,
    });
  const nummern = babies.map((b) => b.number);
  for (const nummer of new Set(nummern.filter((n, i) => nummern.indexOf(n) !== i)))
    probleme.push({
      pfad: "karte",
      meldung: `Das Jungtier ${nummer} steht zweimal auf der Karte. Jede Nummer darf nur einmal vorkommen.`,
    });
  for (const zeichen of BAU_ZEICHEN) {
    const anzahl = burrows.filter((b) => b.id === zeichen.toLowerCase()).length;
    if (anzahl !== 0 && anzahl !== 2)
      probleme.push({
        pfad: "karte",
        meldung: `Der Bau ${zeichen} hat ${anzahl} Eingang${anzahl === 1 ? "" : "änge"}. Jeder Bau braucht genau zwei Eingänge (zweimal ${zeichen}).`,
      });
  }
  // Öffnungsrichtungen der Eingänge (in Lesereihenfolge der Karte je Buchstabe); ohne `baue` bleiben sie offen (alte Daten).
  if (baue) {
    for (const bau of baue) {
      const eingaenge = burrows.filter((b) => b.id === bau.id.toLowerCase());
      if (!(BAU_ZEICHEN as readonly string[]).includes(bau.id) || !eingaenge.length) {
        probleme.push({ pfad: "baue", meldung: `Zu „baue“ mit der Id ${bau.id} gibt es keinen Bau in der Karte (Buchstaben A bis E, jeder zweimal).` });
        continue;
      }
      eingaenge.forEach((e, n) => {
        const r = richtungVonBuchstabe(bau.oeffnungen[n] ?? "");
        if (r !== undefined) e.direction = r;
      });
    }
    for (const id of new Set(burrows.map((b) => b.id)))
      if (!baue.some((bau) => bau.id.toLowerCase() === id) || burrows.some((b) => b.id === id && b.direction === undefined))
        probleme.push({
          pfad: "baue",
          meldung: `Für den Bau ${id.toUpperCase()} fehlt die Richtung der beiden Eingänge. Schreibe in „baue“: { "id": "${id.toUpperCase()}", "oeffnungen": ["O", "W"] } (N oben, O rechts, S unten, W links; der erste Eintrag gehört zum Eingang, der in der Karte zuerst kommt).`,
        });
  }
  const turnips: WorldTurnip[] = [];
  for (const ruebe of ruebenAn) {
    const tore = toreAn.filter((tor) => tor.id === ruebe.id);
    if (tore.length !== 1)
      probleme.push({
        pfad: "karte",
        meldung: `Die Riegelrübe ${ruebe.id} braucht genau ein Steintor (${ruebe.id.toUpperCase()} auf Land oder ${ruebe.id === "r" ? "X" : ruebe.id === "s" ? "Y" : "Z"} über Wasser), gefunden: ${tore.length}.`,
      });
    else turnips.push({ id: ruebe.id, position: ruebe.position, gate: tore[0].position });
  }
  for (const tor of toreAn)
    if (!ruebenAn.some((ruebe) => ruebe.id === tor.id))
      probleme.push({
        pfad: "karte",
        meldung: `Zum Steintor bei Spalte ${tor.position.x + 1}, Zeile ${tor.position.z + 1} fehlt die Riegelrübe ${tor.id}.`,
      });
  carrots.sort(reihenfolge);
  bridges.sort(reihenfolge);
  babies.sort((a, b) => a.number - b.number);
  burrows.sort((a, b) => a.id.localeCompare(b.id) || reihenfolge(a.position, b.position));
  turnips.sort((a, b) => a.id.localeCompare(b.id));
  return {
    world,
    start: starts[0],
    goal,
    carrots,
    bridges,
    babies,
    nest: nests[0],
    burrows,
    turnips,
    probleme,
  };
}

/** Liest die Höhenzeilen (`hoehen`) zur Karte; Größe und Ziffern 0 bis 3 werden geprüft. Bei Fehlern gibt es keine Höhen. */
export function hoehenLesen(
  hoehen: readonly string[] | undefined,
  karte: readonly string[],
): { heights?: number[][]; probleme: KartenProblem[] } {
  if (!hoehen) return { probleme: [] };
  const probleme: KartenProblem[] = [];
  if (hoehen.length !== karte.length)
    probleme.push({
      pfad: "hoehen",
      meldung: `„hoehen“ hat ${hoehen.length} Zeilen, die Karte ${karte.length}. Beide müssen gleich groß sein.`,
    });
  const heights: number[][] = [];
  hoehen.forEach((zeile, z) => {
    if (karte[z] !== undefined && zeile.length !== karte[z].length)
      probleme.push({
        pfad: `hoehen[${z}]`,
        meldung: `Zeile ${z + 1} der Höhen ist ${zeile.length} Zeichen lang, die der Karte ${karte[z].length}.`,
      });
    heights.push(
      [...zeile].map((zeichen, x) => {
        if (!/^[0-3]$/.test(zeichen)) {
          probleme.push({
            pfad: `hoehen[${z}]`,
            meldung: `Ungültige Höhe „${zeichen}“ in Zeile ${z + 1}, Spalte ${x + 1}. Erlaubt sind die Ziffern 0 bis 3.`,
          });
          return 0;
        }
        return Number(zeichen);
      }),
    );
  });
  return probleme.length ? { probleme } : { heights, probleme };
}

/** Eine Runde des Dokuments als Spielwelt (wie `WorldCase`, ohne Id). */
export function rundeZuFall(
  runde: GartenRunde,
  pfad = "",
): { fall: Omit<WorldCase, "id">; probleme: KartenProblem[] } {
  const gelesen = karteLesen(runde.karte, runde.baue);
  const probleme = [...gelesen.probleme];
  const start = gelesen.start ?? { x: 0, z: 0, direction: 1 as Direction };
  if (!gelesen.start)
    probleme.push({
      pfad: "karte",
      meldung: "Die Karte hat kein Startfeld. Setze genau eines der Zeichen ^ > v < dorthin, wo Nutrotto beginnt.",
    });
  if (runde.ziel && gelesen.goal)
    probleme.push({
      pfad: "ziel",
      meldung: "Das Ziel steht zweimal da: als F in der Karte und als `ziel`. Entferne eines davon.",
    });
  if (runde.karotten && gelesen.carrots.length)
    probleme.push({
      pfad: "karotten",
      meldung: "Die Karotten stehen zweimal da: als k oder f in der Karte und als `karotten`. Entferne eines davon.",
    });
  if (runde.bruecken && gelesen.bridges.length)
    probleme.push({
      pfad: "bruecken",
      meldung: "Die Brücken stehen zweimal da: als = in der Karte und als `bruecken`. Entferne eines davon.",
    });
  const hoehen = hoehenLesen(runde.hoehen, runde.karte);
  probleme.push(...hoehen.probleme);
  const goal = runde.ziel ?? gelesen.goal ?? { x: start.x, z: start.z };
  const carrots = runde.karotten ?? gelesen.carrots;
  const bridges = runde.bruecken ?? gelesen.bridges;
  const fall: Omit<WorldCase, "id"> = {
    name: runde.name,
    world: gelesen.world,
    start,
    goal,
    carrots: carrots.map((p) => ({ ...p })),
    ...(bridges.length ? { bridges: bridges.map((p) => ({ ...p })) } : {}),
    ...(gelesen.babies.length ? { babies: structuredClone(gelesen.babies) } : {}),
    ...(gelesen.nest ? { nest: { ...gelesen.nest } } : {}),
    ...(gelesen.burrows.length ? { burrows: structuredClone(gelesen.burrows) } : {}),
    ...(gelesen.turnips.length ? { turnips: structuredClone(gelesen.turnips) } : {}),
    ...(hoehen.heights ? { heights: hoehen.heights.map((zeile) => [...zeile]) } : {}),
    ...(runde.schalter?.length
      ? {
          switches: runde.schalter.map((s) => ({
            id: s.id,
            position: { ...s.position },
            gates: s.tore.map((p) => ({ ...p })),
          })),
        }
      : {}),
    ...(runde.stationen?.length
      ? {
          stations: runde.stationen.map((s) => ({
            id: s.id,
            position: { ...s.position },
            kind: s.art,
            ...(s.menge !== undefined ? { quantity: s.menge } : {}),
          })),
        }
      : {}),
    ...(runde.eingaben ? { inputs: structuredClone(runde.eingaben) } : {}),
    ...(runde.startwerte ? { initialVariables: structuredClone(runde.startwerte) } : {}),
    ...(runde.erwartet ? { expected: structuredClone(runde.erwartet) as WorldCase["expected"] } : {}),
  };
  return { fall, probleme: probleme.map((p) => ({ ...p, pfad: pfad ? `${pfad}.${p.pfad}` : p.pfad })) };
}

type FallEingabe = Pick<
  WorldCase,
  "name" | "world" | "start" | "goal" | "carrots" | "bridges" | "switches" | "stations" | "inputs" | "initialVariables" | "expected" | "solution"
> &
  Partial<Pick<WorldCase, "babies" | "nest" | "burrows" | "turnips" | "heights">>;

/** Eine Spielwelt als Runde des Dokuments; was sich nicht zeichnen lässt, steht in den Listen. */
export function fallZuRunde(fall: FallEingabe, name: string): GartenRunde {
  const reihe = fall.world.map((zeile) => [...zeile]);
  const imFeld = (p: Point) => p.z >= 0 && p.z < reihe.length && p.x >= 0 && p.x < (reihe[p.z]?.length ?? 0);
  const start = fall.start;
  const mitZiel = !gleich(fall.goal, start);
  const zeichnen = (ziel: boolean, karotten: boolean, bruecken: boolean): string[] => {
    const kopie = reihe.map((r) => [...r]);
    if (bruecken)
      for (const p of fall.bridges ?? []) if (imFeld(p) && kopie[p.z][p.x] === "~") kopie[p.z][p.x] = "=";
    if (karotten)
      for (const p of fall.carrots)
        if (imFeld(p) && kopie[p.z][p.x] === ".") kopie[p.z][p.x] = "k";
    if (ziel && mitZiel && imFeld(fall.goal) && kopie[fall.goal.z][fall.goal.x] !== "#")
      kopie[fall.goal.z][fall.goal.x] = kopie[fall.goal.z][fall.goal.x] === "k" ? "f" : "F";
    // Nutria-Dinge: Jungtiere, Nest, Bau-Eingänge, Riegelrüben und Steintore
    for (const b of fall.babies ?? []) if (imFeld(b.position)) kopie[b.position.z][b.position.x] = String(b.number);
    if (fall.nest && imFeld(fall.nest)) kopie[fall.nest.z][fall.nest.x] = "N";
    const baus = [...new Set((fall.burrows ?? []).map((b) => b.id))];
    for (const b of fall.burrows ?? []) {
      const zeichen = BAU_ZEICHEN[baus.indexOf(b.id)];
      if (zeichen && imFeld(b.position)) kopie[b.position.z][b.position.x] = zeichen;
    }
    (fall.turnips ?? []).forEach((t, n) => {
      const kuerzel = (["r", "s", "t"] as const)[n];
      if (!kuerzel) return;
      if (imFeld(t.position)) kopie[t.position.z][t.position.x] = kuerzel;
      if (imFeld(t.gate))
        kopie[t.gate.z][t.gate.x] =
          kopie[t.gate.z][t.gate.x] === "~"
            ? (["X", "Y", "Z"] as const)[n]
            : (["R", "S", "T"] as const)[n];
    });
    if (imFeld(start)) kopie[start.z][start.x] = PFEILE[start.direction];
    return kopie.map((r) => r.join(""));
  };
  const gleichePunkte = (a: Point[], b: Point[]) =>
    a.length === b.length && a.every((p, i) => gleich(p, b[i]));
  // Erst mit allen Zeichen versuchen; was beim Zurücklesen abweicht, kommt in die Listen.
  let ziel = true,
    karotten = true,
    bruecken = true;
  let karte = zeichnen(ziel, karotten, bruecken);
  for (let versuch = 0; versuch < 3; versuch++) {
    const g = karteLesen(karte);
    const probleme = g.probleme.length > 0;
    const zielOk = gleich(g.goal ?? start, fall.goal);
    const karottenOk = gleichePunkte(g.carrots, fall.carrots);
    const brueckenOk = gleichePunkte(g.bridges, fall.bridges ?? []);
    if (!probleme && zielOk && karottenOk && brueckenOk) break;
    if (!zielOk) ziel = false;
    if (!karottenOk) karotten = false;
    if (!brueckenOk) bruecken = false;
    karte = zeichnen(ziel, karotten, bruecken);
  }
  const runde: GartenRunde = { name, karte };
  if (!ziel && !gleich(fall.goal, start)) runde.ziel = { ...fall.goal };
  if (!ziel && gleich(fall.goal, start)) {
    // Fahne am Start ist der Standard (kein F in der Karte): nichts zu schreiben.
  }
  if (!karotten) runde.karotten = fall.carrots.map((p) => ({ ...p }));
  if (!bruecken) runde.bruecken = (fall.bridges ?? []).map((p) => ({ ...p }));
  if (fall.burrows?.some((b) => b.direction !== undefined)) {
    const geschrieben = [...new Set(fall.burrows.map((b) => b.id))];
    runde.baue = geschrieben.map((id, n) => {
      // in Lesereihenfolge der Karte, wie `karteLesen`
      const eingaenge = fall.burrows!.filter((b) => b.id === id).sort((a, b) => reihenfolge(a.position, b.position));
      return { id: BAU_ZEICHEN[n], oeffnungen: eingaenge.map((e) => buchstabeVonRichtung(e.direction ?? 1)) as Bau["oeffnungen"] };
    });
  }
  if (fall.heights?.some((zeile) => zeile.some((h) => h > 0)))
    runde.hoehen = fall.heights.map((zeile) => zeile.join(""));
  if (fall.switches?.length)
    runde.schalter = fall.switches.map((s) => ({
      id: s.id,
      position: { ...s.position },
      tore: s.gates.map((p) => ({ ...p })),
    }));
  if (fall.stations?.length)
    runde.stationen = fall.stations.map((s) => ({
      id: s.id,
      position: { ...s.position },
      art: s.kind,
      ...(s.quantity !== undefined ? { menge: s.quantity } : {}),
    }));
  if (fall.inputs?.length)
    runde.eingaben = structuredClone(fall.inputs) as GartenRunde["eingaben"];
  if (fall.initialVariables && Object.keys(fall.initialVariables).length)
    runde.startwerte = structuredClone(fall.initialVariables) as GartenRunde["startwerte"];
  if (fall.expected && Object.keys(fall.expected).length)
    runde.erwartet = structuredClone(fall.expected) as GartenRunde["erwartet"];
  return runde;
}
