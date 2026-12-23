// Nur im Entwicklungsmodus (#/dev): je Inhaltstyp eine von Hand gebaute Aufgabe (Format v2)
// und der Start einer Runde für jeden fertigen Block – ohne Speichern.
import { lazy, Suspense, useState } from "react";
import { BlockSession, blockDefs, locateBlock, type Content, type Level, type NumberGap, type SelectGap, type Step, type Task } from "../content";
import { FixedTaskSource, LevelStart, PracticeRound, RoundEnd, roundSummary, summarize, type RoundRecord, type RoundSource } from "@schule/kern/src/ui/player/Player";
import { NEW_SAMPLE_SPECS } from "@schule/luecken/src/ui/devSamples";
import { Nutrotto, NutrottoSays } from "@schule/kern/src/ui/Nutrotto";
import { FORMAT11_SAMPLE_SPECS, FORMAT_SAMPLE_SPECS } from "@schule/luecken/src/ui/formatSamples";
import { SHARE_SAMPLE_SPECS } from "@schule/luecken/src/ui/shareSamples";
import { CONSTR_SAMPLE_SPECS } from "@schule/luecken/src/ui/constrSamples";
import { CHANCE_SAMPLE_SPECS } from "@schule/luecken/src/ui/chanceSamples";
import { PHYSIK_SAMPLE_SPECS } from "./physikSamples";
import { SKETCH_SAMPLE_SPECS } from "@schule/luecken/src/ui/sketchSamples";
import { SOLID3_SAMPLE_SPECS } from "@schule/luecken/src/ui/solid3Samples";
import { LATTICE_SAMPLE_SPECS } from "@schule/luecken/src/ui/latticeSamples";
import { FLOW_SAMPLE_SPECS } from "./flowSamples";
import { profil } from "@schule/kern/src/shared/profil";

const num = (answer: number, extra: Partial<NumberGap> = {}): NumberGap => ({ gap: "number", answer, ...extra });
const sel = (options: string[], answer: number): SelectGap => ({ gap: "select", options, answer });

/** Zifferngruppen wie in den echten Aufgaben mit schmalem geschütztem Leerzeichen („3 470“ bricht nicht um). */
function narrow<T>(value: T): T {
  if (typeof value === "string") return value.replace(/(\d) (?=\d{3}(?!\d))/g, "$1\u202F") as T;
  if (Array.isArray(value)) return value.map(narrow) as T;
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, narrow(item)])) as T;
  return value;
}

let counter = 0;
function task(name: string, steps: Step[], intro?: Content[]): Task & { name: string } {
  counter++;
  return { name, blockId: "vorschau", level: 1, steps: narrow(steps), intro: narrow(intro), key: "vorschau-" + counter };
}
const step = (instruction: string, content: Content[], hint = "Lies die Aufgabe noch einmal genau.", explanation = "So kommst du auf die Lösung."): Step => ({ instruction, content, hint, explanation });

export const SAMPLE_TASKS = [
  task("Mehrere Schritte (Runden)", [
    step("Zwischen welchen Hundertern liegt 3 470?", [{ t: "text", parts: [num(3400), " < 3 470 < ", num(3500)] }], "Hunderter enden auf 00.", "3 400 < 3 470 < 3 500"),
    step("Zu welchem Nachbarn liegt 3 470 näher? Runde auf Hunderter.", [{ t: "text", parts: ["3 470 ≈ ", num(3500, { mistakes: [{ value: 3400, message: "Schau auf die Zehnerziffer: 7 → aufrunden." }] })] }], "Schau auf die Zehnerziffer.", "Zehnerziffer 7 → aufrunden: 3 500"),
  ]),
  task("Auswahl im Text (<, =, >)", [
    step("Setze das richtige Zeichen ein.", [
      { t: "text", parts: ["45 302 ", sel(["<", "=", ">"], 0), " 45 320"] },
      { t: "text", parts: ["1 000 000 ", sel(["<", "=", ">"], 2), " 999 999"] },
    ], "Vergleiche von links Stelle für Stelle.", "45 302 < 45 320 und 1 000 000 > 999 999"),
  ]),
  task("Zahl + Einheit (Menü), Komma", [
    step("Ergänze.", [
      { t: "text", parts: ["3 m 45 cm = 345 ", sel(["mm", "cm", "dm", "m"], 1)] },
      { t: "text", parts: ["2 m 50 cm = ", num(2.5, { decimal: true, unit: "m" })] },
    ], "1 m = 100 cm.", "345 cm und 2,5 m"),
  ]),
  task("Säulen ziehen", [
    step("Zeichne die fehlenden Säulen ein.", [
      { t: "table", head: [["Tag"], ["Mo"], ["Di"], ["Mi"], ["Do"]], rows: [[["Bücher"], ["4"], ["7"], ["3"], ["5"]]], rowHeads: true },
      { t: "bars", orientation: "vertical", title: "Ausgeliehene Bücher", labels: ["Mo", "Di", "Mi", "Do"], values: [4, { gap: "bar", answer: 7 }, 3, { gap: "bar", answer: 5 }], axisStep: 1, max: 10, unit: "Anzahl" },
    ], "Zähle die Kästchen von unten.", "Di: 7, Do: 5"),
  ]),
  task("Balken ziehen (5er-Schritte)", [
    step("Zeichne den Balken für Kirschen.", [
      { t: "bars", orientation: "horizontal", labels: ["Äpfel", "Kirschen", "Birnen"], values: [30, { gap: "bar", answer: 45, snap: 5 }, 20], axisStep: 10, max: 60 },
    ], "Zwischen 40 und 50 liegt die 45.", "Kirschen: 45"),
  ]),
  task("Punkt setzen", [
    step("Markiere 70 auf dem Zahlenstrahl.", [{ t: "numberline", line: { start: 0, end: 100, step: 10, labelEvery: 50 }, point: { gap: "point", answer: 70, tolerance: 0 } }], "Zähle in Zehnerschritten.", "70 liegt 7 Striche rechts von 0."),
  ]),
  task("Zahl unter der Marke + Hilfslinie", [
    step("Welche Zahlen gehören zu A und B?", [{ t: "numberline", line: { start: 0, end: 20, step: 1, labelEvery: 5 }, dashed: [10], labelGaps: [{ value: 7, label: "A", gap: num(7) }, { value: 16, label: "B", gap: num(16) }] }], "Ein Strich ist 1.", "A = 7, B = 16"),
  ]),
  task("Stellenwerttafel mit Lücken", [
    step("Trage 2 045 318 in die Stellenwerttafel ein.", [{ t: "placevalue", columns: ["Mio", "HT", "ZT", "T", "H", "Z", "E"], rows: [[num(2), num(0), "4", "5", num(3), "1", "8"]] }], "Beginne rechts bei den Einern.", "2 Mio, 0 HT, 4 ZT, 5 T, 3 H, 1 Z, 8 E"),
  ]),
  task("Einheitentafel mit Komma", [
    step("Trage 3,45 m in die Einheitentafel ein.", [
      { t: "placevalue", columns: ["m", "dm", "cm", "mm"], rows: [["3", num(4), num(5), null]], commaAfter: 0 },
      { t: "text", parts: ["3,45 m = ", num(345, { unit: "cm" })] },
    ], "Hinter dem Komma kommen dm und cm.", "3,45 m = 3 m 4 dm 5 cm = 345 cm"),
  ]),
  task("Tabelle aus Strichliste", [
    step("Schreibe die Anzahlen in die Tabelle.", [
      { t: "table", head: [["Obst"], ["Anzahl"]], rows: [[["Äpfel"], [num(7)]], [["Bananen"], [num(12)]], [["Kirschen"], [num(4)]]], rowHeads: true },
    ], "Ein Bündel sind 5 Striche.", "7, 12 und 4"),
  ], [{ t: "tally", title: "Lieblingsobst", rows: [{ label: "Äpfel", count: 7 }, { label: "Bananen", count: 12 }, { label: "Kirschen", count: 4 }] }]),
  task("Strichliste legen", [
    step("Lege zu jeder Anzahl die Strichliste.", [
      { t: "table", head: [["Tier"], ["Anzahl"]], rows: [[["Hund"], ["8"]], [["Katze"], ["4"]]], rowHeads: true },
      { t: "tally", rows: [{ label: "Hund", count: num(8) }, { label: "Katze", count: num(4) }] },
    ], "Jeder fünfte Strich geht quer.", "Hund: ||||/ |||, Katze: ||||"),
  ]),
  task("Mehrfachauswahl", [
    step("Welche Zahlen ergeben auf Hunderter gerundet 4 500?", [{ t: "choice", options: ["4 449", "4 480", "4 550", "4 520"], answer: [1, 3], multiple: true }], "Schau auf die Zehnerziffer.", "4 480 und 4 520"),
  ]),
  task("Auswahl mit langen Antworten", [
    step("Wie heißt die Zahl 14 202 894?", [{ t: "choice", options: ["vierzehn Millionen zweihundertzweitausendachthundertvierundneunzig", "vierzehn Millionen zweihundertzwanzigtausendachthundertvierundneunzig", "einhundertvierzig Millionen zweihundertzweitausendachthundertneunundvierzig"], answer: [0] }], "Lies in Dreierpäckchen von rechts.", "14 | 202 | 894"),
  ]),
  task("Sortieren", [
    step("Ordne die Zahlen.", [{ t: "sort", items: ["12 450", "12 045", "21 405", "12 504"], answer: [1, 0, 3, 2], direction: "kleinste zuerst" }], "Vergleiche zuerst die Zehntausender.", "12 045 < 12 450 < 12 504 < 21 405"),
  ]),
  task("Zuordnen", [
    step("Ordne die gleichen Längen zu.", [{ t: "match", left: ["3 m", "45 cm", "2 km"], right: ["2 000 m", "300 cm", "450 mm"], answer: [1, 2, 0] }], "1 m = 100 cm, 1 cm = 10 mm, 1 km = 1 000 m.", "3 m = 300 cm, 45 cm = 450 mm, 2 km = 2 000 m"),
  ]),
  task("Karte + Lückentext", [
    step("Wie weit ist es in Wirklichkeit?", [{ t: "text", parts: ["4 cm auf der Karte sind in Wirklichkeit ", num(2000, { unit: "m", mistakes: [{ value: 200000, message: "Das sind Zentimeter – rechne noch in Meter um." }] }), "."] }], "1 cm auf der Karte sind 50 000 cm = 500 m.", "4 · 500 m = 2 000 m"),
  ], [{ t: "map", scaleLabel: "1 : 50 000", lengthCm: 4, from: "Schule", to: "Freibad" }]),
  // Bruch, Potenz, Zeichnungen, Kästchenpapier, Koordinatensystem, schriftliches Rechnen
  ...NEW_SAMPLE_SPECS.map((spec) => task(spec.name, spec.steps, spec.intro)),
];

/** Neue Formate Klasse 8–10 (Welle 2) – eigener Abschnitt */
export const FORMAT_TASKS = FORMAT_SAMPLE_SPECS.map((spec) => task(spec.name, spec.steps, spec.intro));

/** Konstruktionen mit Zirkel und Lineal als Bildfolge / Bildkarten */
export const CONSTR_TASKS = CONSTR_SAMPLE_SPECS.map((spec) => task(spec.name, spec.steps, spec.intro));
/** Zufallsgeräte, Verteilungen, Glockenkurve, Zahlenstrahl-Erweiterungen, Pfeildiagramm (Darstellungs-Bausteine Paket E) */
export const CHANCE_TASKS = CHANCE_SAMPLE_SPECS.map((spec) => task(spec.name, spec.steps, spec.intro));
/** Physik: Energiekonten, Kästchenstreifen, Bewegungsszenen */
export const PHYSIK_TASKS = PHYSIK_SAMPLE_SPECS.map((spec) => task(spec.name, spec.steps, spec.intro));
/** 3D-Körper und Raumgeometrie (solid3d, coord3 drehbar) */
export const SOLID3_TASKS = SOLID3_SAMPLE_SPECS.map((spec) => task(spec.name, spec.steps, spec.intro));

/** Neue Formate Klasse 11 (Histogramm, Boxplot) */
export const FORMAT11_TASKS = FORMAT11_SAMPLE_SPECS.map((spec) => task(spec.name, spec.steps, spec.intro));

/** Anteilmodell (Balken, Strecke, Kreis, Rechteck) – eigener Abschnitt */
export const SHARE_TASKS = SHARE_SAMPLE_SPECS.map((spec) => task(spec.name, spec.steps, spec.intro));
/** Sachskizzen (Baukasten src/content/sketchkit.ts) und 2D-Geometrie-Skizzen mit figure */
export const SKETCH_TASKS = SKETCH_SAMPLE_SPECS.map((spec) => task(spec.name, spec.steps, spec.intro));
/** Gittermethode der Multiplikation (Verfahrenswahl mul=gitter, Knoten lattice) */
/** Energieflussdiagramme (t: "flow") */
export const FLOW_TASKS = FLOW_SAMPLE_SPECS.map((spec) => task(spec.name, spec.steps, spec.intro));
export const LATTICE_TASKS = LATTICE_SAMPLE_SPECS.map((spec) => task(spec.name, spec.steps, spec.intro));

type Pick = { kind: "fixed"; tasks: Task[] } | { kind: "block"; blockId: string; level: Level; seed?: number };
type Choosing = { blockId: string; level: Level };

function makeSource(pick: Pick): RoundSource {
  if (pick.kind === "fixed") return new FixedTaskSource(pick.tasks);
  const block = blockDefs.find((def) => def.id === pick.blockId)!;
  return new BlockSession({ block, startLevel: pick.level, count: 6, seed: pick.seed });
}

// Testseite des visuellen Werkstatt-Editors: nur in der Entwicklung (im Produktions-Build entfällt sie samt Beispielvorlage)
const VisualEditorDemo = import.meta.env.DEV ? lazy(() => import("@schule/luecken/src/ui/workshop/visual/Demo").then((m) => ({ default: m.VisualEditorDemo }))) : null;

export function DevPreview() {
  const [bausteine, setBausteine] = useState(false);
  const [pick, setPick] = useState<Pick | null>(null);
  const [source, setSource] = useState<RoundSource | null>(null);
  const [round, setRound] = useState(0);
  const [finished, setFinished] = useState<RoundRecord | null>(null);
  /** Stufenwahl vor einer Block-Runde (wie bei den Kindern) */
  const [choosing, setChoosing] = useState<Choosing | null>(null);

  const start = (next: Pick) => { setChoosing(null); setPick(next); setSource(makeSource(next)); setFinished(null); setRound((value) => value + 1); };
  const stop = () => { setPick(null); setSource(null); setFinished(null); };
  // Nur Entwicklung: Hook für automatisierte Layout-Messungen (Block direkt starten, fester Zufallsstart)
  (window as unknown as { __mmDev?: unknown }).__mmDev = {
    blocks: () => blockDefs.map((def) => ({ id: def.id, levels: def.levels, title: locateBlock(def.id)?.block.title ?? def.id })),
    startBlock: (blockId: string, level: Level, seed = 1) => start({ kind: "block", blockId, level, seed }),
    /** Beispiel aus der Vorschau-Liste per Name starten (z. B. „Runden mit Lösungsweg-Tabelle“) */
    startSample: (name: string) => { const tasks = [...SAMPLE_TASKS, ...FORMAT_TASKS, ...SHARE_TASKS, ...CONSTR_TASKS, ...CHANCE_TASKS, ...PHYSIK_TASKS, ...SKETCH_TASKS, ...SOLID3_TASKS, ...LATTICE_TASKS, ...FLOW_TASKS].filter((item) => item.name === name); if (tasks.length) start({ kind: "fixed", tasks }); return tasks.length; },
    stop,
  };

  if (bausteine && VisualEditorDemo) return <Suspense fallback={null}><VisualEditorDemo /></Suspense>;

  if (choosing) {
    const def = blockDefs.find((item) => item.id === choosing.blockId)!;
    return (
      <LevelStart
        blockId={def.id}
        title={locateBlock(def.id)?.block.title ?? def.id}
        count={6}
        value={choosing.level}
        mastered={0}
        backHref="#/dev"
        backLabel="Vorschau"
        onChange={(level) => setChoosing({ ...choosing, level })}
        onStart={() => start({ kind: "block", blockId: def.id, level: choosing.level })}
      />
    );
  }

  if (!pick || !source) {
    return (
      <main className="page narrow">
        <h1>Entwickler-Vorschau</h1>
        <p><a href="#/dev/galerie">Galerie: alle neuen Darstellungen auf einer Seite ›</a></p>
        <p><a href="#/dev/einheiten">Einheiten-Eingabe: Varianten im Vergleich ›</a></p>
        <p><a href="#/dev/bausatz">Bausatz der 3D-Szenen (Bauteile, Leistung, Speichertest) ›</a></p>
        <p><a href="#/dev/sim/fadenstrahlrohr">Simulation: Fadenstrahlrohr frei erkunden ›</a></p>
        <p><a href="#/dev/sim/schwingkreis">Simulation: Schwingkreis ›</a> · <a href="#/dev/sim/kondensator">Plattenkondensator ›</a> · <a href="#/dev/sim/rc-kreis">RC-Kreis ›</a> · <a href="#/dev/sim/induktion">Induktion ›</a></p>
        <p><a href="#/kurs">Simulations-Kurse für Kinder (Kursliste) ›</a></p>
        <p><a href="#/dev/sim/fotoeffekt">Fotoeffekt ›</a> · <a href="#/dev/sim/franck-hertz">Franck-Hertz ›</a> · <a href="#/dev/sim/spektrometer">Linienspektren ›</a> · <a href="#/dev/sim/potenzialtopf">Potenzialtopf ›</a> · <a href="#/dev/sim/einzelobjekte">Einzelne Quantenobjekte ›</a></p>
        <div className="nt-dev" style={{ display: "flex", gap: 16, alignItems: "flex-end", flexWrap: "wrap" }}>
          <Nutrotto size={120} mood="calm" /><Nutrotto size={120} mood="happy" /><Nutrotto size={120} mood="wave" />
          <NutrottoSays>Du hast dich verbessert. Das kommt vom Dranbleiben.</NutrottoSays>
        </div>
        <p>Nur im Entwicklungsmodus. Beispielaufgaben für jeden Inhaltstyp (Format v2) und Runden aller fertigen Blöcke – nichts wird gespeichert.</p>
        <button type="button" className="button primary big" onClick={() => start({ kind: "fixed", tasks: SAMPLE_TASKS })}>Alle Beispiele als Runde</button>
        <button type="button" className="button secondary" data-dev-bausteine onClick={() => setBausteine(true)}>Werkstatt-Bausteine</button>
        <section className="section">
          <h2>Einzeln testen</h2>
          <div className="pick-grid">
            {SAMPLE_TASKS.map((item) => (
              <button key={item.key} type="button" className="pick-tile" data-dev-sample={item.name} onClick={() => start({ kind: "fixed", tasks: [item] })}>{item.name}</button>
            ))}
          </div>
        </section>
        <section className="section">
          <h2>Anteilmodell</h2>
          <p>Balken, Strecke, Kreis und Rechteck/Raster: Teile, Klammern, Maßzahlen, Teilen auf Personen; Lösungswege mit Bild.</p>
          <div className="pick-grid">
            <button type="button" className="pick-tile" onClick={() => start({ kind: "fixed", tasks: SHARE_TASKS })}>Alle Anteilmodelle als Runde</button>
            {SHARE_TASKS.map((item) => (
              <button key={item.key} type="button" className="pick-tile" data-dev-sample={item.name} onClick={() => start({ kind: "fixed", tasks: [item] })}>{item.name}</button>
            ))}
          </div>
        </section>
        <section className="section">
          <h2>Konstruktionen (Bildfolge, Bildkarten)</h2>
          <p>Zirkel und Lineal: Dreieck SSS/SWS/WSW, Mittelsenkrechte, Winkelhalbierende, Lot, Ortslinie, Höhensatz, Streckenteilung.</p>
          <div className="pick-grid">
            <button type="button" className="pick-tile" onClick={() => start({ kind: "fixed", tasks: CONSTR_TASKS })}>Alle Konstruktionen als Runde</button>
            {CONSTR_TASKS.map((item) => (
              <button key={item.key} type="button" className="pick-tile" data-dev-sample={item.name} onClick={() => start({ kind: "fixed", tasks: [item] })}>{item.name}</button>
            ))}
          </div>
        </section>
        <section className="section">
          <h2>Zufall und Verteilungen</h2>
          <p>Urnen, Würfel, Münzen, Karten, Ergebnisraster, Plätze, Glücksrad, Säulendiagramm der Verteilung, Glockenkurve, Zahlenstrahl mit Bereichen und Reihen, Pfeildiagramm.</p>
          <div className="pick-grid">
            <button type="button" className="pick-tile" onClick={() => start({ kind: "fixed", tasks: CHANCE_TASKS })}>Alle Zufalls-Beispiele als Runde</button>
            {CHANCE_TASKS.map((item) => (
              <button key={item.key} type="button" className="pick-tile" data-dev-sample={item.name} onClick={() => start({ kind: "fixed", tasks: [item] })}>{item.name}</button>
            ))}
          </div>
        </section>
        <section className="section">
          <h2>{profil.fach}: Energiekonten, Kästchen, Bewegungsszenen</h2>
          <p>Konten als Säulen (ablesen, zeichnen mit Σ, Spannenergie, thermische und chemische Energie), Kästchenstreifen Glühlampe/LED, die sieben Szenen des Bewegungslabors.</p>
          <div className="pick-grid">
            <button type="button" className="pick-tile" onClick={() => start({ kind: "fixed", tasks: PHYSIK_TASKS })}>Alle {profil.fach}-Beispiele als Runde</button>
            {PHYSIK_TASKS.map((item) => (
              <button key={item.key} type="button" className="pick-tile" data-dev-sample={item.name} onClick={() => start({ kind: "fixed", tasks: [item] })}>{item.name}</button>
            ))}
          </div>
        </section>
        <section className="section">
          <h2>3D-Körper und Raumgeometrie</h2>
          <p>Würfelbau, Quader, Prisma, Pyramide, Zylinder, Kegel, Kugel mit Gradnetz, Schnittebenen, Netze (Schieber „Falten“), Rotationskörper, Raumgeometrie (coord3 drehbar). Ziehen dreht, „Ansicht zurücksetzen“ stellt die Startansicht wieder her.</p>
          <div className="pick-grid">
            <button type="button" className="pick-tile" onClick={() => start({ kind: "fixed", tasks: SOLID3_TASKS })}>Alle 3D-Beispiele als Runde</button>
            {SOLID3_TASKS.map((item) => (
              <button key={item.key} type="button" className="pick-tile" data-dev-sample={item.name} onClick={() => start({ kind: "fixed", tasks: [item] })}>{item.name}</button>
            ))}
          </div>
        </section>
        <section className="section">
          <h2>Neue Formate 11</h2>
          <p>Histogramm (ablesen, zeichnen), Boxplot (vergleichen, zeichnen), Grafik-Kärtchen.</p>
          <div className="pick-grid">
            <button type="button" className="pick-tile" onClick={() => start({ kind: "fixed", tasks: FORMAT11_TASKS })}>Alle Formate Klasse 11 als Runde</button>
            {FORMAT11_TASKS.map((item) => (
              <button key={item.key} type="button" className="pick-tile" data-dev-sample={item.name} onClick={() => start({ kind: "fixed", tasks: [item] })}>{item.name}</button>
            ))}
          </div>
        </section>
        <section className="section">
          <h2>Neue Formate 8–10</h2>
          <p>Rundung, Formel-Gruppen, Graphen, Graph ziehen, Lösungsmenge, Baumdiagramm, Vierfeldertafel, Regression.</p>
          <div className="pick-grid">
            <button type="button" className="pick-tile" onClick={() => start({ kind: "fixed", tasks: FORMAT_TASKS })}>Alle neuen Formate als Runde</button>
            {FORMAT_TASKS.map((item) => (
              <button key={item.key} type="button" className="pick-tile" data-dev-sample={item.name} onClick={() => start({ kind: "fixed", tasks: [item] })}>{item.name}</button>
            ))}
          </div>
        </section>
        <section className="section">
          <h2>Sachskizzen</h2>
          <p>Leiter, Rampe, Dach, Bogen, Wurfbahn, Höhenprofil, Rechteck mit Zaun, Kreise, Gefäße als Kärtchen – und 2D-Geometrie-Skizzen mit „figure“. Maße einzeln weglassbar.</p>
          <div className="pick-grid">
            <button type="button" className="pick-tile" onClick={() => start({ kind: "fixed", tasks: SKETCH_TASKS })}>Alle Sachskizzen als Runde</button>
            {SKETCH_TASKS.map((item) => (
              <button key={item.key} type="button" className="pick-tile" data-dev-sample={item.name} onClick={() => start({ kind: "fixed", tasks: [item] })}>{item.name}</button>
            ))}
          </div>
        </section>
        <section className="section">
          <h2>Energieflussdiagramme</h2>
          <p>Kette aus Pfeilen (Energieart) und Kästchen (Wandler/Speicher) mit Geräte-Bildern, Energie an die Umgebung, Speicher mit Doppelrand; Lücken: Pfeil, Kästchen, Umgebung (Mehrfachauswahl), Fehlersuche; Energiepakete als Animation.</p>
          <div className="pick-grid">
            <button type="button" className="pick-tile" onClick={() => start({ kind: "fixed", tasks: FLOW_TASKS })}>Alle Energieflussdiagramme als Runde</button>
            {FLOW_TASKS.map((item) => (
              <button key={item.key} type="button" className="pick-tile" data-dev-sample={item.name} onClick={() => start({ kind: "fixed", tasks: [item] })}>{item.name}</button>
            ))}
          </div>
        </section>
        <section className="section">
          <h2>Gittermethode</h2>
          <p>Multiplikation im Gitter (Verfahrenswahl „mul=gitter“): ausgefüllt, Kästchen, Diagonalen mit Übertrag, einstelliger Faktor, 4 und 5 Stellen (scrollt), eigene Eingabereihenfolge.</p>
          <div className="pick-grid">
            <button type="button" className="pick-tile" onClick={() => start({ kind: "fixed", tasks: LATTICE_TASKS })}>Alle Gitter-Beispiele als Runde</button>
            {LATTICE_TASKS.map((item) => (
              <button key={item.key} type="button" className="pick-tile" data-dev-sample={item.name} onClick={() => start({ kind: "fixed", tasks: [item] })}>{item.name}</button>
            ))}
          </div>
        </section>
        <section className="section">
          <h2>Fertige Blöcke (6 Aufgaben, Stufe wählen)</h2>
          <div className="pick-grid">
            {blockDefs.map((def) => (
              <button key={def.id} type="button" className="pick-tile" data-dev-block={def.id} onClick={() => setChoosing({ blockId: def.id, level: def.levels[0] ?? 1 })}>
                {locateBlock(def.id)?.block.title ?? def.id}
              </button>
            ))}
          </div>
        </section>
        <p><a href="#/">Zur Startseite</a></p>
      </main>
    );
  }
  if (finished) {
    const summary = source instanceof BlockSession ? summarize(source, null, finished, "Vorschau") : roundSummary(finished, { title: "Vorschau", withLevels: false });
    return (
      <RoundEnd
        summary={summary}
        onAgain={() => start(source instanceof BlockSession ? { kind: "block", blockId: source.block.id, level: source.currentState.level } : pick)}
        onChoose={source instanceof BlockSession ? () => { const level = source.currentState.level; stop(); setChoosing({ blockId: source.block.id, level }); } : undefined}
        onDone={stop}
      >
        <p className="save-note">Vorschau – nichts wird gespeichert.</p>
      </RoundEnd>
    );
  }
  return <PracticeRound key={round} source={source} title="Vorschau" onQuit={stop} onFinish={setFinished} />;
}
