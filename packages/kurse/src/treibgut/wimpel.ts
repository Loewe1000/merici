/** Treibgut: Wimpel für besondere Programme. Sie belohnen gute Ideen (kurz, fehlerfrei, geschickt), nicht langes Warten. */
import type { Expression, Program } from "../course/engine.ts";
import { pannenZahl, type Flotte, type Messung } from "./betrieb.ts";
import { aktive } from "./programme.ts";
import type { Spielstand } from "./stand.ts";

export interface Wimpel { id: string; name: string; text: string; farbe: string }
export const WIMPEL: readonly Wimpel[] = [
  { id: "dauerlaeufer", name: "Dauerläufer", text: "Ein Programm läuft im Testbecken bis zum Schluss durch.", farbe: "#d9653b" },
  { id: "heil", name: "Nichts zerbrochen", text: "Fange in 100 Takten sechs Flaschen ohne eine einzige Panne.", farbe: "#3f8f5b" },
  { id: "kurz", name: "Kurz und gut", text: "Fange 12 Holz und 5 Flaschen in 100 Takten mit höchstens sechs Blöcken.", farbe: "#e0a52b" },
  { id: "fass", name: "Fassjäger", text: "Fange in 100 Takten fünf Fässer.", farbe: "#8a5a35" },
  { id: "allrounder", name: "Von allem etwas", text: "Ein einziger Greifer fängt in 100 Takten 12 Holz, 5 Flaschen und 5 Fässer.", farbe: "#2f7f86" },
  { id: "zuzweit", name: "Zu zweit stark", text: "Beide Greifer zusammen fangen 20 Holz und 11 Flaschen in 100 Takten.", farbe: "#5a6fb8" },
  { id: "knacker", name: "Schlossknacker", text: "Hole in 100 Takten 10 Messing, ohne dass ein Schloss klemmt.", farbe: "#b8862f" },
  { id: "vorleser", name: "Vorleser", text: "Lies in 100 Takten fünf Zettel fehlerfrei vor.", farbe: "#c04f6e" },
  { id: "selbst", name: "Ruft sich selbst", text: "Baue ein Schiffsteil mit einem eigenen Befehl, der sich selbst aufruft.", farbe: "#7a4fa3" },
  { id: "kuerzester", name: "Kürzester Weg", text: "Hole in 100 Takten 35 Bernstein.", farbe: "#d98a1f" },
  { id: "archiv", name: "Volles Regal", text: "Bewahre acht Programme in deiner Bibliothek auf.", farbe: "#4d7a94" },
  { id: "flotte", name: "Ganze Mannschaft", text: "Alle vier Roboter arbeiten 100 Takte lang ohne eine Panne.", farbe: "#3b6b4a" },
];

/** Alle Anweisungen eines Programms, auch die inneren */
export function* anweisungen(p: Program): Generator<Program[number]> {
  for (const k of p) {
    yield k;
    if (k.type === "if") { yield* anweisungen(k.then); yield* anweisungen(k.otherwise); }
    else if ("body" in k) yield* anweisungen(k.body);
  }
}
export const blockZahl = (p: Program): number => [...anweisungen(p)].length;
function ruft(e: unknown, name: string): boolean {
  if (!e || typeof e !== "object") return false;
  if (!Array.isArray(e) && (e as { kind?: string }).kind === "call" && (e as { name?: string }).name === name) return true;
  return Object.values(e as Record<string, Expression>).some((x) => ruft(x, name));
}
/** Ruft sich eine Funktion direkt selbst auf? */
export function istRekursiv(p: Program): boolean {
  return p.some((k) => k.type === "define" && [...anweisungen(k.body)].some((x) => (x.type === "call" && x.name === k.name) || ruft(x, k.name)));
}

/** Neue Wimpel nach einer Messung im Testbecken */
export function neueWimpel(s: Spielstand, flotte: Flotte, m: Messung): string[] {
  const sauber = pannenZahl(m.pannen) === 0 && Object.keys(m.fehler).length === 0;
  const greifer = (["steg", "steg2"] as const).filter((r) => flotte[r]);
  const kann: Record<string, boolean> = {
    dauerlaeufer: Object.keys(flotte).length > 0 && m.zuEnde.length === 0 && Object.keys(m.fehler).length === 0 && m.gut.holz + m.gut.flasche > 0,
    heil: sauber && m.gut.flasche >= 6,
    kurz: greifer.some((r) => (m.von[r]?.holz ?? 0) >= 12 && (m.von[r]?.flasche ?? 0) >= 5 && blockZahl(flotte[r]!) <= 6),
    fass: m.gut.fass >= 5,
    allrounder: greifer.some((r) => (m.von[r]?.holz ?? 0) >= 12 && (m.von[r]?.flasche ?? 0) >= 5 && (m.von[r]?.fass ?? 0) >= 5),
    zuzweit: greifer.length === 2 && m.gut.holz >= 20 && m.gut.flasche >= 11,
    knacker: m.gut.messing >= 10 && m.pannen.klemmt === 0,
    vorleser: m.gut.plan >= 5 && m.pannen.falsch === 0,
    selbst: m.gut.baugruppe >= 1 && !!flotte.werkbank && istRekursiv(flotte.werkbank),
    kuerzester: m.gut.bernstein >= 35,
    archiv: aktive(s.programme).length >= 8,
    flotte: sauber && Object.keys(flotte).length === 4 && m.zuEnde.length === 0,
  };
  return WIMPEL.filter((w) => kann[w.id] && !s.wimpel.includes(w.id)).map((w) => w.id);
}
