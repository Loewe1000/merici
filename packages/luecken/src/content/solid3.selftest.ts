// Selbsttest des 3D-Bausteins (von selftest.ts aufgerufen): Körpergitter (Volumen, Außenseite), verdeckte Kanten, Netze (Falten ergibt
// den Körper), Schnitte, Prüfungen ungültiger Daten, Textfassung (zeigt nur Beschriftetes) und die statische Zeichnung ohne NaN.
import type { Content, Solid3Content } from "@app/src/content/types";
import { axisLabelStep, buildScene, partColors, rightMark, sectionLines, solid3Lint, stateScenes, type S3Mesh } from "./solid3";
import { dot, len, sub, type V3 } from "./solid3geom";
import { CUBE_NETS, buildNet, foldFaces, foldedVertexCount } from "./solid3net";
import { fitPoints, projFromView, projSchrag, svgModel, unionBox } from "./solid3proj";
import { solid3Text } from "./solid3text";

type Fail = (where: string, message: string) => void;
const near = (a: number, b: number, tol: number) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));

/** Volumen eines geschlossenen Gitters (positiv = Dreiecke zeigen nach außen) */
function volume(m: Pick<S3Mesh, "pos" | "idx">): number {
  let v = 0;
  for (let k = 0; k < m.idx.length; k += 3) {
    const P = [0, 1, 2].map((q) => { const i = m.idx[k + q]; return [m.pos[3 * i], m.pos[3 * i + 1], m.pos[3 * i + 2]] as V3; });
    v += (P[0][0] * (P[1][1] * P[2][2] - P[1][2] * P[2][1]) - P[0][1] * (P[1][0] * P[2][2] - P[1][2] * P[2][0]) + P[0][2] * (P[1][0] * P[2][1] - P[1][1] * P[2][0])) / 6;
  }
  return v;
}

const solid = (part: NonNullable<Solid3Content["parts"]>[number], extra: Partial<Solid3Content> = {}): Solid3Content => ({ t: "solid3d", parts: [part], ...extra });

export function runSolid3Selftest(fail: Fail) {
  const w = "3D-Baustein";
  // --- Volumen und Außenseite (jeder Körper hat positives, richtiges Volumen)
  const vol: [string, Solid3Content, number][] = [
    ["Quader", solid({ shape: "cuboid", a: 4, b: 3, c: 2 }), 24],
    ["Würfel", solid({ shape: "cube", a: 5 }), 125],
    ["Würfelbau", solid({ shape: "cubes", cells: [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]] }), 4],
    ["Dreiecksprisma", solid({ shape: "prism", base: [[0, 0], [4, 0], [0, 3]], h: 5 }), 30],
    ["liegendes Prisma", solid({ shape: "prism", base: [[0, 0], [4, 0], [0, 3]], h: 5, lying: true }), 30],
    ["Pyramide", solid({ shape: "pyramid", base: { n: 4, a: 3 }, h: 6 }), 18],
    ["schiefe Pyramide", solid({ shape: "pyramid", base: { n: 4, a: 3 }, h: 6, apex: [1, 1] }), 18],
    ["Pyramidenstumpf", solid({ shape: "pyramidFrustum", base: { n: 4, a: 4 }, h: 3, k: 0.5 }), (3 / 3) * (16 + 4 + Math.sqrt(16 * 4))],
    ["Zylinder", solid({ shape: "cylinder", r: 2, h: 5 }), Math.PI * 4 * 5],
    ["Kegel", solid({ shape: "cone", r: 3, h: 4 }), (Math.PI * 9 * 4) / 3],
    ["Kegelstumpf", solid({ shape: "frustum", r1: 3, r2: 1, h: 4 }), (Math.PI * 4 * (9 + 3 + 1)) / 3],
    ["Kugel", solid({ shape: "sphere", r: 3 }), (4 / 3) * Math.PI * 27],
    ["Halbkugel", solid({ shape: "hemisphere", r: 3 }), (2 / 3) * Math.PI * 27],
    ["Tetraeder", solid({ shape: "poly", kind: "tetrahedron", a: 2 }), (8 * Math.SQRT2) / 12],
    ["Oktaeder", solid({ shape: "poly", kind: "octahedron", a: 2 }), (Math.SQRT2 / 3) * 8],
    ["Dodekaeder", solid({ shape: "poly", kind: "dodecahedron", a: 1 }), ((15 + 7 * Math.sqrt(5)) / 4)],
    ["Ikosaeder", solid({ shape: "poly", kind: "icosahedron", a: 1 }), (5 * (3 + Math.sqrt(5))) / 12],
    ["Würfel mit Bohrung", solid({ shape: "cube", a: 10, hole: { r: 3 } }), 1000 - Math.PI * 9 * 10],
    ["Rotationskörper (Kegel)", solid({ shape: "revolve", fn: "x", from: 0, to: 3 }), (Math.PI * 9 * 3) / 3],
    ["Hohlkörper", solid({ shape: "revolve", fn: "2", inner: "1", from: 0, to: 4 }), Math.PI * (4 - 1) * 4],
  ];
  for (const [name, node, expected] of vol) {
    const sc = buildScene(node);
    const v = sc.meshes.filter((m) => !m.ghost).reduce((s, m) => s + volume(m), 0);
    // Kugel/Kegel sind Näherungen (Facetten): 2 %
    if (!near(v, expected, /kugel|kegel|zylinder|rotation|hohl|bohrung/i.test(name) ? 0.03 : 1e-6)) fail(w, `${name}: Volumen ${v.toFixed(3)} statt ${expected.toFixed(3)} (Gitter nicht geschlossen oder nach innen)`);
  }
  // --- verdeckte Kanten: Quader 9 sichtbar + 3 verdeckt, in der Standardansicht und im Schrägbild von coord3
  {
    const sc = buildScene(solid({ shape: "cuboid", a: 4, b: 3, c: 2 }));
    for (const [label, pr] of [["Standardansicht", projFromView(sc.view)], ["Schrägbild", projSchrag()]] as const) {
      const m = svgModel(sc, pr, {});
      if (m.stats.visible !== 9 || m.stats.hidden !== 3) fail(w, `Quader (${label}): ${m.stats.visible} sichtbare/${m.stats.hidden} verdeckte Kanten statt 9/3`);
    }
    const cyl = svgModel(buildScene(solid({ shape: "cylinder", r: 1, h: 3 })), projFromView({ az: 28, el: 22 }), {});
    if (!(cyl.stats.hidden > 0 && cyl.stats.visible > 0)) fail(w, "Zylinder: verdeckter Teil der Grundkreislinie fehlt");
  }
  // --- Netze: gefaltet ergibt den Körper
  CUBE_NETS.forEach((_, i) => {
    const m = buildNet({ shape: "net", of: { body: "cube", a: 1 }, layout: i });
    if (!m || !m.foldable || foldedVertexCount(m) !== 8) fail(w, `Würfelnetz ${i}: gefaltet nicht 8 Ecken`);
    else {
      // jede Fläche bleibt ein Einheitsquadrat und alle Kanten sind 1 lang
      const faces = foldFaces(m, 0);
      if (faces.some((f) => f.some((p, k) => !near(len(sub(p, f[(k + 1) % 4])), 1, 1e-9)))) fail(w, `Würfelnetz ${i}: Flächen beim Falten verzerrt`);
    }
  });
  const nets: [string, Parameters<typeof buildNet>[0], number][] = [
    ["Quader", { shape: "net", of: { body: "cuboid", a: 3, b: 2, c: 1 } }, 8],
    ["Dreiecksprisma", { shape: "net", of: { body: "prism", base: { n: 3, a: 2 }, h: 2 } }, 6],
    ["Sechsecksprisma", { shape: "net", of: { body: "prism", base: { n: 6, a: 1 }, h: 2 } }, 12],
    ["Pyramide", { shape: "net", of: { body: "pyramid", base: { n: 4, a: 2 }, h: 2 } }, 5],
    ["Tetraeder-Netz", { shape: "net", of: { body: "pyramid", base: { n: 3, a: 2 }, h: Math.sqrt(8 / 3) * 1 } }, 4],
    ["offene Schachtel", { shape: "net", of: { body: "cutout", w: 16, l: 30, x: 3 } }, 8],
  ];
  for (const [name, net, verts] of nets) {
    const m = buildNet(net);
    if (!m || foldedVertexCount(m) !== verts) fail(w, `Netz ${name}: gefaltet ${m ? foldedVertexCount(m) : 0} Ecken statt ${verts}`);
  }
  // Netz des Tetraeders (alle Kanten 2): Höhe der Pyramide = a · √(2/3) = 2 · 0,8165
  {
    const m = buildNet({ shape: "net", of: { body: "pyramid", base: { n: 3, a: 2 }, h: 2 * Math.sqrt(2 / 3) } })!;
    if (foldedVertexCount(m) !== 4) fail(w, "Netz Tetraeder: gefaltet nicht 4 Ecken");
  }
  // --- Schnitt: Ebene durch den Mittelpunkt schneidet die Kugel in einem Großkreis (Umfang ≈ 2πR)
  {
    const sc = buildScene(solid({ shape: "sphere", r: 4 }));
    const chains = sectionLines(sc.meshes, [0, 0, 0], [2, 1, 2]);
    const total = chains.reduce((s, c) => s + c.slice(1).reduce((t, p, i) => t + len(sub(p, c[i])), 0), 0);
    if (!near(total, 2 * Math.PI * 4, 0.02)) fail(w, `Kugelschnitt: Länge ${total.toFixed(2)} statt ${(2 * Math.PI * 4).toFixed(2)}`);
    const s2 = sectionLines(sc.meshes, [0, 0, 2], [0, 0, 1]);
    const t2 = s2.reduce((s, c) => s + c.slice(1).reduce((t, p, i) => t + len(sub(p, c[i])), 0), 0);
    if (!near(t2, 2 * Math.PI * Math.sqrt(12), 0.03)) fail(w, "Kugelschnitt im Abstand 2: Kreisumfang stimmt nicht");
  }
  // --- Netz einer Pyramide mit gleichseitigem Dreieck: gefaltet schließt es (alle drei Spitzen fallen zusammen), Netz zur Auswahl ohne Faltwinkel faltet nicht
  {
    const m = buildNet({ shape: "net", of: { body: "pyramid", base: { n: 3, a: 2 }, h: 2 } })!;
    const f = foldFaces(m, 0);
    const apexes = [1, 2, 3].map((i) => f[i].reduce((best, p) => (p[2] > best[2] ? p : best), f[i][0]));
    if (apexes.some((p) => len(sub(p, apexes[0])) > 1e-9) || !near(apexes[0][2], 2, 1e-9)) fail(w, "Pyramidennetz: Spitzen fallen gefaltet nicht zusammen oder Höhe falsch");
    const free = buildNet({ shape: "net", faces: [{ pts: [[0, 0], [2, 0], [1, 1.7]] }, { pts: [[0, 0], [2, 0], [1, -1.9]] }] })!;
    if (free.foldable) fail(w, "Netz ohne Faltwinkel darf nicht faltbar sein (würde ein Netz „falten“, das nicht schließt)");
    const mantle = buildScene({ t: "solid3d", parts: [{ shape: "net", upright: true, faces: [{ pts: [[0, 0], [2, 0], [2, 1], [0, 1]] }] }] });
    if (mantle.controls.fold) fail(w, "stehender Mantel hat einen Falten-Schieber ohne Wirkung");
  }
  // --- feste Kamera: der Ausschnitt ist in allen Zuständen der Regler gleich (gleicher Maßstab, gleiche Größe), nichts wird abgeschnitten
  {
    const nodes3: Solid3Content[] = [
      { t: "solid3d", parts: [{ shape: "cube", a: 1 }, { shape: "net", of: { body: "cube", a: 1 }, layout: 4 }], view: { az: 18, el: 52 } },
      { t: "solid3d", axes: true, parts: [{ shape: "revolve", fn: "0.5*x", from: 0, to: 4, sweep: true }] },
      { t: "solid3d", parts: [{ shape: "net", of: { body: "cutout", w: 16, l: 30, x: 3 }, edgeLabels: [{ face: 1, edge: 3, text: "x" }] }] },
    ];
    for (const n of nodes3) {
      const base = buildScene(n);
      const states = stateScenes(n, base);
      if (states.length < 2) { fail(w, "Regler ohne Zustände für die feste Kamera"); continue; }
      const pr = projFromView(base.view);
      const fit = states.flatMap(fitPoints);
      const ms = states.map((st) => svgModel(st, pr, { avail: 560, maxH: 420, fit }));
      const box = unionBox(ms);
      const finals = states.map((st) => svgModel(st, pr, { avail: 560, maxH: 420, fit, minBox: box }));
      if (finals.some((m) => Math.abs(m.u - finals[0].u) > 1e-9 || m.w !== finals[0].w || m.h !== finals[0].h || Math.abs(m.vx - finals[0].vx) > 1e-9 || Math.abs(m.vy - finals[0].vy) > 1e-9)) fail(w, "feste Kamera: Ausschnitt ändert sich zwischen den Reglerstellungen");
      for (const m of finals) for (const l of m.labels) if (l.x < m.vx || l.x > m.vx + m.w || l.y < m.vy || l.y > m.vy + m.h) fail(w, `feste Kamera: Beschriftung „${l.text}“ liegt außerhalb des Ausschnitts`);
    }
  }
  // --- Körperfarben: jeder Körper eine eigene, Netze wie ihr Körper; Achsenzahlen sparsam; rechter Winkel als Bogen mit Punkt
  {
    const c = partColors([{ shape: "cube", a: 1 }, { shape: "cone", r: 1, h: 1 }, { shape: "cylinder", r: 1, h: 1 }, { shape: "net", of: { body: "cube", a: 1 } }, { shape: "cube", a: 1, ghost: true }]);
    if (new Set(c.slice(0, 3)).size !== 3 || c[3] !== c[0] || c[4] !== "muted") fail(w, `Körperfarben: ${c.join(", ")}`);
    if (axisLabelStep(2) !== 1 || axisLabelStep(5) !== 2 || axisLabelStep(9) !== 4) fail(w, "Achsenzahlen: Schrittweite");
    const m = rightMark([0, 0, 0], [3, 0, 0], [0, 0, 2], 1);
    if (!m.arc.every((p) => near(len(p), 1, 1e-9)) || !near(dot(m.arc[0], [0, 0, 1]), 0, 1e-9) || !near(m.arc[m.arc.length - 1][2], 1, 1e-9) || m.dot[0] <= 0 || m.dot[2] <= 0) fail(w, "rechter Winkel: Bogen/Punkt falsch");
    const sc = buildScene({ t: "solid3d", parts: [{ shape: "cone", r: 2, h: 3, labels: { h: "h" } }] });
    if (!sc.dots.some((d) => d.small)) fail(w, "Kegelhöhe: rechter Winkel ohne Punkt");
  }
  // --- ungültige Daten fallen auf
  const bad: [string, Content, RegExp][] = [
    ["Maß 0", solid({ shape: "cuboid", a: 0, b: 1, c: 1 }), /größer 0/],
    ["unbekannte Art", { t: "solid3d", parts: [{ shape: "kegel" } as never] }, /unbekannte Körperart/],
    ["Würfel doppelt", solid({ shape: "cubes", cells: [[0, 0, 0], [0, 0, 0]] }), /doppelt/],
    ["Bohrung zu groß", solid({ shape: "cube", a: 4, hole: { r: 2 } }), /Bohrung/],
    ["leer", { t: "solid3d" }, /ohne Inhalt/],
    ["Tippfehler im Feld", { t: "solid3d", parts: [{ shape: "cube", a: 2, lable: "x" } as never] }, /unbekanntes Feld „lable“/],
    ["Tippfehler in labels", { t: "solid3d", parts: [{ shape: "cube", a: 2, labels: { kante: "2 cm" } } as never] }, /unbekannte Beschriftung/],
    ["Vorschrift", solid({ shape: "revolve", fn: "x +", from: 0, to: 2 }), /Vorschrift/],
    ["Stumpf k", solid({ shape: "pyramidFrustum", base: { n: 4, a: 2 }, h: 2, k: 1.5 }), /zwischen 0 und 1/],
    ["Schnitt ohne Normale", solid({ shape: "cube", a: 2 }, { cuts: [{ p: [0, 0, 1], n: [0, 0, 0] }] }), /Normalenvektor/],
  ];
  for (const [name, node, re] of bad) {
    const msgs = solid3Lint(node as Solid3Content);
    if (!msgs.some((m) => re.test(m))) fail(w, `Prüfung „${name}“ schlägt nicht an (${msgs.join(" | ") || "keine Meldung"})`);
  }
  // gültige Knoten ohne Meldung
  for (const [name, node] of vol) { const m = solid3Lint(node); if (m.length) fail(w, `${name}: unerwartete Meldung ${m.join(" | ")}`); }
  // --- Text: nur Beschriftetes
  {
    const a = solid3Text(solid({ shape: "cuboid", a: 18, b: 10, c: 6 }));
    if (/\b18\b|\b10\b|\b6\b/.test(a)) fail(w, `Text nennt ein nicht beschriftetes Maß: ${a}`);
    const b = solid3Text(solid({ shape: "cuboid", a: 18, b: 10, c: 6, labels: { a: "18 cm" } }));
    if (!b.includes("18 cm") || /\b10\b/.test(b)) fail(w, `Text bei beschriftetem a: ${b}`);
  }
  // --- statische Zeichnung ohne NaN, auch bei kleiner Breite; Beschriftungen ohne Überdeckung
  const nodes: Content[] = [
    solid({ shape: "sphere", r: 3, globe: { poles: true, grid: 30, circles: [{ lat: 60, label: "60° N" }], points: [{ lat: 60, lon: 0, label: "A" }], arcs: [{ from: [60, 103], to: [60, -77], kind: "great" }] } }),
    solid({ shape: "net", of: { body: "cube", a: 1 }, faceLabels: ["1", "2", "3", "4", "5", "6"] }),
    solid({ shape: "revolve", axis: "z", open: true, fill: 1.5, profile: [[0, 0.5], [1, 1.5], [2, 1], [3, 2]] }),
    solid({ shape: "cuboid", a: 4, b: 3, c: 2, open: true, labels: { a: "4", b: "3", c: "2" } }),
    solid({ shape: "pyramid", base: { n: 4, a: 4 }, h: 5 }, { cuts: [{ p: [0, 0, 3], n: [0, 0, 1] }] }),
  ];
  for (const node of nodes) {
    const n = node as Solid3Content;
    for (const avail of [320, 560]) {
      const sc = buildScene(n);
      const m = svgModel(sc, projFromView(sc.view), { avail });
      const all = m.fills.map((f) => f.d).join("") + m.strokes.map((s) => s.d).join("") + m.labels.map((l) => l.x + "," + l.y).join(";");
      if (/NaN|Infinity/.test(all)) fail(w, `Zeichnung enthält ungültige Zahlen (${n.parts?.[0]?.shape}, ${avail} px)`);
      if (!(m.w > 0 && m.h > 0)) fail(w, "Zeichnung ohne Größe");
    }
  }
}
