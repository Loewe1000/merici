// Selbsttest Fingerabdruck und Bilder (von selftest.ts aufgerufen): Ein Bild, das einer Aufgabe nur HINZUGEFÜGT wird
// (keyless → keyAs: []), ändert den Fingerabdruck (taskKey) nicht – in der Aufgabe und im Einstieg, für jede Bildart.
// Eine ergänzte Zeichnung (keyLike) zählt wie ihre frühere Fassung. Ohne keyAs ändert ein neues Bild den Schlüssel weiterhin.
import { generateTask, taskKey } from "./blocks/registry";
import { blockDefs } from "./index";
import { keyless, keyLike } from "@schule/luecken/src/content/helpers";
import { createRng } from "./rng";
import { existsSync } from "node:fs";
import { OBJECT_NAMES } from "@schule/luecken/src/content/objects";
import { SCALE_PIC_IDS } from "@schule/luecken/src/content/scalePics";
import type { Content, Task } from "./types";
import { NEW_SAMPLE_SPECS } from "@schule/luecken/src/ui/devSamples";
import { FORMAT11_SAMPLE_SPECS, FORMAT_SAMPLE_SPECS } from "@schule/luecken/src/ui/formatSamples";
import { SHARE_SAMPLE_SPECS } from "@schule/luecken/src/ui/shareSamples";
import { CONSTR_SAMPLE_SPECS } from "@schule/luecken/src/ui/constrSamples";
import { CHANCE_SAMPLE_SPECS } from "@schule/luecken/src/ui/chanceSamples";
import { SKETCH_SAMPLE_SPECS } from "@schule/luecken/src/ui/sketchSamples";
import { SOLID3_SAMPLE_SPECS } from "@schule/luecken/src/ui/solid3Samples";
import { LATTICE_SAMPLE_SPECS } from "@schule/luecken/src/ui/latticeSamples";

type Fail = (where: string, message: string) => void;

/** Bildarten, für die der Test je mindestens ein Galerie-Beispiel findet (neue Bildarten hier ergänzen) */
export const IMAGE_TYPES = ["sketch", "share", "constr", "chance", "dist", "arrowdiag", "solid3d", "coord3", "lattice", "figure", "coord", "unitcircle", "numberline", "wheel", "figrow", "object"] as const;

const sketchOf = (images: Map<string, Content[]>): Content => images.get("sketch")?.[0] ?? { t: "object", name: "murmel" };

export function runImageKeySelftest(fail: Fail) {
  const where = "Fingerabdruck/Bilder";
  const specs = [...NEW_SAMPLE_SPECS, ...FORMAT_SAMPLE_SPECS, ...FORMAT11_SAMPLE_SPECS, ...SHARE_SAMPLE_SPECS, ...CONSTR_SAMPLE_SPECS, ...CHANCE_SAMPLE_SPECS, ...SKETCH_SAMPLE_SPECS, ...SOLID3_SAMPLE_SPECS, ...LATTICE_SAMPLE_SPECS];
  const images = new Map<string, Content[]>();
  const add = (node: Content) => { if ((IMAGE_TYPES as readonly string[]).includes(node.t)) images.set(node.t, [...(images.get(node.t) ?? []), node]); };
  for (const spec of specs) for (const node of [...(spec.intro ?? []), ...spec.steps.flatMap((step) => step.content)]) {
    add(node);
    // Bildkarten (choice/sort/match) zählen auch als Beispiel der Bildart
    const cards = node.t === "choice" || node.t === "sort" ? node.cards : node.t === "match" ? node.rightCards : undefined;
    for (const card of cards ?? []) add(card);
    // Bildreihe und Bildspalte: die enthaltenen Bilder zählen ebenfalls
    if (node.t === "figrow") for (const item of node.items) add(item.content);
    if (node.t === "table") for (const fig of node.figs ?? []) if (fig) add(fig);
  }
  // Gegenstandsbilder: zu jedem Namen gibt es die Bilddatei
  for (const name of SCALE_PIC_IDS) if (!existsSync(new URL(`../../public/massstab/${name}.webp`, import.meta.url))) fail(where, `Maßstab-Bild fehlt: public/massstab/${name}.webp`);
  for (const name of OBJECT_NAMES) if (!existsSync(new URL(`../../public/gegenstand/${name}.webp`, import.meta.url))) fail(where, `Gegenstandsbild fehlt: public/gegenstand/${name}.webp`);
  for (const type of IMAGE_TYPES) if (!images.has(type)) fail(where, `kein Galerie-Beispiel für „${type}“ gefunden`);

  const base: Pick<Task, "intro" | "steps"> = {
    intro: [{ t: "text", parts: ["Eine Leiter lehnt an einer Wand."] }],
    steps: [{ instruction: "Berechne die Höhe.", content: [{ t: "text", parts: ["h = ", { gap: "number", answer: 4 }, " m"] }], hint: "", explanation: "" }],
  };
  const before = taskKey(base);
  for (const [type, nodes] of images) for (const node of nodes.slice(0, 3)) {
    const inStep = taskKey({ ...base, steps: [{ ...base.steps[0], content: [keyless(node), ...base.steps[0].content] }] });
    if (inStep !== before) fail(where, `${type}: keyless-Bild in der Aufgabe ändert den Fingerabdruck`);
    const inIntro = taskKey({ ...base, intro: [...base.intro!, keyless(node)] });
    if (inIntro !== before) fail(where, `${type}: keyless-Bild im Einstieg ändert den Fingerabdruck`);
    const plain = taskKey({ ...base, steps: [{ ...base.steps[0], content: [{ ...node, keyAs: undefined }, ...base.steps[0].content] }] });
    if (plain === before) fail(where, `${type}: Bild ohne keyAs ändert den Fingerabdruck nicht (Bild unsichtbar für taskKey?)`);
  }

  // ergänzte Zeichnung: zählt wie die frühere Fassung (auch verschachtelt: keyLike einer keyLike-Fassung)
  const coord: Content = { t: "coord", xMin: -1, xMax: 6, yMin: -1, yMax: 6, graphs: [{ fn: "0.5*x+1", label: "t" }] };
  const withOld = (node: Content) => taskKey({ steps: [{ instruction: "Lies ab.", content: [node], hint: "", explanation: "" }] });
  const grown = keyLike({ ...coord, slopes: [{ at: [1, 1.5], dx: 1, dy: 0.5 }] }, coord);
  if (withOld(grown) !== withOld(coord)) fail(where, "keyLike: ergänzte Zeichnung zählt nicht wie die frühere");
  if (withOld(keyLike({ ...grown, dots: [[2, 2]] }, grown)) !== withOld(coord)) fail(where, "keyLike: zweite Ergänzung zählt nicht wie die erste Fassung");
  // Bild-Zusatzfelder zählen von selbst nicht (coord.angles/rights, unitcircle.lines/points/quadrants, table.figs/figHead)
  if (withOld({ ...coord, angles: [{ at: [-2, 0], a: [0, 0], b: [0, 1], label: "α" }], rights: [{ at: [0, 1], a: [1, 1.5], b: [-0.5, 2] }] }) !== withOld(coord)) fail(where, "coord.angles/rights ändern den Fingerabdruck");
  const uc: Content = { t: "unitcircle", angle: 30 };
  if (withOld({ ...uc, lines: [{ y: 0.5 }], points: [{ angle: 150 }], quadrants: true }) !== withOld(uc)) fail(where, "unitcircle.lines/points/quadrants ändern den Fingerabdruck");
  const table: Content = { t: "table", head: [["Viereck"], ["Achsen"]], rows: [[["Raute"], [{ gap: "number", answer: 2 }]]] };
  if (withOld({ ...table, figs: [sketchOf(images)], figHead: "Bild" }) !== withOld(table)) fail(where, "table.figs ändern den Fingerabdruck");
  // ohne die Bildfelder unterscheiden sich Aufgaben weiter (Gegenprobe: andere Zeile → anderer Schlüssel)
  if (withOld({ ...table, rows: [[["Drachen"], [{ gap: "number", answer: 1 }]]] }) === withOld(table)) fail(where, "Tabelle: Inhalt zählt nicht mehr");

  // echte Aufgaben: Bild dazu → gleicher Schlüssel wie ohne (Stichprobe über alle Übungen)
  const sketch = images.get("sketch")![0];
  for (let i = 0; i < blockDefs.length; i += 37) {
    const def = blockDefs[i];
    const task = generateTask(def, def.levels[0], createRng(4242 + i));
    const plain = { ...(task.intro ? { intro: task.intro } : {}), steps: task.steps };
    const added = { ...plain, steps: plain.steps.map((step, k) => (k === 0 ? { ...step, content: [keyless(sketch), ...step.content] } : step)) };
    if (taskKey(added) !== taskKey(plain)) fail(where, `${def.id}: Sachskizze dazu ändert den Fingerabdruck`);
  }
}
