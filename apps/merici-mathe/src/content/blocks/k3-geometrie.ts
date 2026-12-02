// Kapitel 3 – Grundbegriffe der Geometrie (3.1–3.6 und Streifzug Parallelverschiebung).
// Siehe docs/AUFGABEN-LEITFADEN.md. Referenz für das Format: k1-runden.ts
//
// Alle Figuren werden zufällig, aber fachlich geprüft erzeugt (util-k3.ts): rechte Winkel und Parallelen über
// ganzzahlige Richtungsvektoren, Vierecksarten über ihre Eigenschaften, Netze über eine Falt-Simulation,
// Würfelgebäude über eine Sichtbarkeitsprüfung.
// Konstruieren mit dem Geodreieck wird nicht nachgebaut; wo der Katalog es verlangt, wird das Erkennen des
// richtigen Ergebnisses bzw. das Setzen von Eckpunkten geübt (siehe Bericht).

import type { BlockDef, Content, FigureItem, Inline, Level, Mistake, MistakeDetail, NumberLineSpec, Pt, Rng, SelectGap, Step, Task, WorkedLine } from "../types";
import { choice, mistake, multiChoice, NAMES, num, pick, randInt, sample, shuffle, step, text } from "./util-k1a";
import { figureLint } from "@schule/luecken/src/ui/content/figureLayout";
import {
  add, add3, arrange, bbox, boxCells, boxNetFromCells, cellsItems, cellsToFaces, clipLine, cross, cross3, CROSS_NET, CUBE_NETS, cubeNetGeometry, cuboidSegs, dashedRect,
  distPointLine, distPointSegment, dot, drawBodies, TETRA_PHASE, TETRA_PHASE_OLD, eqPt, facesItems, foldNet, gcd, intersect, isCubeNet, isParallel, isPerp, key3, len2, LOWER, makePolygon,
  makeQuad, mostSpecific, mul, neg3, foldTreeNormals, netLeaves, NON_NETS, normalize, opposites, otherNet, perp, pointNames, primitive, QUAD_ARTICLE, QUAD_IS_A, QUAD_PLURAL, QUAD_TYPES,
  quadTypes, randomOrientation, rectPoly, rotate, ROTATIONS, rp, segItems, segmentsTouch, sub, TRICKY_NON_NETS, viewItems, viewKey, views, voxelOccluded,
  voxelSegments, KINDS,
  type BodyKind, type BodyPart, type Cell, type CuboidDrawOptions, type NetEdge, type NetFace, type OtherNet, type QuadType, type Sub, type V3,
} from "./util-k3";
import type { Solid3Cut, Solid3Part, Vec3 } from "../types";
import { keyless, keyLike } from "@schule/luecken/src/content/helpers";
import { objectByName } from "@schule/luecken/src/content/objects";

type Draft = Omit<Task, "blockId" | "level" | "key">;

const fig = (width: number, height: number, items: FigureItem[], grid = true): Content => ({ t: "figure", width: Math.ceil(width), height: Math.ceil(height), grid, items });
const seg = (from: Pt, to: Pt, extra: Partial<Extract<FigureItem, { k: "segment" }>> = {}): FigureItem => ({ k: "segment", from: rp(from), to: rp(to), ...extra });
const pt = (at: Pt, label?: string): FigureItem => (label ? { k: "point", at: rp(at), label } : { k: "point", at: rp(at) });
const txt = (at: Pt, s: string): FigureItem => ({ k: "text", at: rp(at), text: s });
const poly = (points: Pt[], extra: Partial<Extract<FigureItem, { k: "polygon" }>> = {}): FigureItem => ({ k: "polygon", points: points.map(rp), ...extra });

/** spitzer Winkel zwischen zwei Richtungen in Grad */
function acuteAngle(a: Pt, b: Pt): number {
  const c = Math.abs(dot(a, b)) / Math.sqrt(len2(a) * len2(b));
  return (Math.acos(Math.min(1, c)) * 180) / Math.PI;
}

/** Kästchenmuster einer Richtung in Worten (y im Bild nach unten) */
function pattern(v: Pt): string {
  if (v[0] === 0 && Math.abs(v[1]) === 1) return "genau von oben nach unten";
  let [dx, dy] = v;
  if (dx < 0 || (dx === 0 && dy > 0)) [dx, dy] = [-dx, -dy];
  const parts: string[] = [];
  if (dx) parts.push(`${dx} nach rechts`);
  if (dy) parts.push(`${Math.abs(dy)} nach ${dy < 0 ? "oben" : "unten"}`);
  return parts.join(", ");
}

/** Gerade als lange Strecke im Kasten, Beschriftung direkt hinter einem Ende (in Verlängerung der Linie) */
function lineWithLabel(p: Pt, d: Pt, W: number, H: number, label: string, taken: Pt[], extra: Partial<Extract<FigureItem, { k: "segment" }>> = {}): FigureItem[] | null {
  const clip = clipLine(p, d, [1.1, 1.1, W - 1.1, H - 1.1]);
  if (!clip) return null;
  const [a, b] = clip;
  const L = Math.sqrt(len2(sub(b, a)));
  if (L < 3) return null;
  const u = mul(sub(b, a), 1 / L);
  const candidates: Pt[] = [add(b, mul(u, 0.7)), sub(a, mul(u, 0.7))];
  const order = rngOrder(label) ? candidates : [candidates[1], candidates[0]];
  const spot = order.find((c) => c[0] > 0.35 && c[0] < W - 0.35 && c[1] > 0.35 && c[1] < H - 0.35 && taken.every((t) => Math.sqrt(len2(sub(t, c))) > 0.95));
  if (!spot) return null;
  taken.push(spot);
  return [seg(a, b, extra), txt(spot, label)];
}

/** feste, aber je Buchstabe unterschiedliche Vorzugsseite für die Beschriftung */
const rngOrder = (label: string) => label.charCodeAt(0) % 2 === 0;

// ---------------------------------------------------------------------------
// Lösungswege und Fehler-Erklärungen (verbrauchen KEIN rng – die Aufgaben bleiben unverändert)

/** eine Zeile des ausführlichen Lösungswegs */
const wl = (title: string, text: string, show?: Content[]): WorkedLine => (show?.length ? { title, text, show } : { title, text });
/** Schritt um den ausführlichen Lösungsweg ergänzen */
const withWorked = (s: Step, worked: WorkedLine[]): Step => ({ ...s, worked });
/** typischer Fehler an einer Zahlenlücke: kurze Meldung + ausführliche Erklärung */
const mk = (value: number, message: string, why: string): Mistake => ({ value, message, why });

type OptWhy = [option: string, message: string, why: string];

/** Auswahl im Text mit Fehler-Erklärungen je falscher Option (per Optionstext; die richtige Option wird ignoriert) */
function selM(options: string[], answer: number, ms: OptWhy[]): SelectGap {
  const mistakes = uniqOpt(options, [answer], ms);
  return mistakes.length ? { gap: "select", options, answer, mistakes } : { gap: "select", options, answer };
}

function uniqOpt(options: string[], answer: number[], ms: OptWhy[]): { option: number; message: string; why: string }[] {
  const out: { option: number; message: string; why: string }[] = [];
  for (const [opt, message, why] of ms) {
    const option = options.indexOf(opt);
    if (option < 0 || answer.includes(option) || out.some((o) => o.option === option)) continue;
    out.push({ option, message, why });
  }
  return out;
}

/** Fehler-Erklärungen an eine Auswahl (choice) hängen – per Optionstext */
function withOpt(c: Content, ms: OptWhy[]): Content {
  if (c.t !== "choice") return c;
  const before = c.mistakes ?? [];
  const mistakes = [...uniqOpt(c.options, c.answer, ms).filter((m) => !before.some((b) => b.option === m.option)), ...before];
  return mistakes.length ? { ...c, mistakes } : c;
}

/** Fehler-Erklärungen je falscher Option aus einer Funktion (Optionstext → [Meldung, Warum] oder null) */
function withOptFn(c: Content, fn: (option: string) => [string, string] | null): Content {
  if (c.t !== "choice") return c;
  const ms: OptWhy[] = [];
  c.options.forEach((o, i) => { if (!c.answer.includes(i)) { const r = fn(o); if (r) ms.push([o, r[0], r[1]]); } });
  return withOpt(c, ms);
}

/**
 * Mehrfachauswahl: neutrale Rückmeldung, wenn eine richtige Option ausgelassen wurde.
 * Die konkreten Optionslabels dürfen hier nicht bestätigt werden: Sonst verrät das Erstfeedback die Lösung.
 * `_fn` bleibt für die bestehenden Aufrufstellen typisiert; deren konkrete Begründungen würden die Auswahl nennen.
 */
function withMissing(c: Content, _fn: (option: string) => [string, string] | null): Content {
  if (c.t !== "choice" || !c.multiple) return c;
  const extra: ({ option: number; message: string } & MistakeDetail)[] = [];
  for (const a of c.answer) {
    if (c.mistakes?.some((m) => m.option === a)) continue;
    extra.push({
      option: a,
      message: "Prüfe deine Auswahl noch einmal an der Aufgabenfrage.",
      why: "Beim Prüfen hast du möglicherweise nicht alle Angaben der Frage einzeln abgeglichen.",
      tag: "Auswahl prüfen",
      rule: "Bei „Wähle alle“ muss jede Möglichkeit einzeln geprüft werden.",
      next: "Lies die Frage noch einmal und vergleiche jede Option einzeln mit der gefragten Eigenschaft.",
      short: "Geh alle Optionen einzeln durch.",
    });
  }
  return extra.length ? { ...c, mistakes: [...(c.mistakes ?? []), ...extra] } : c;
}

/** Fehler-Erklärungen an eine Zuordnung (match): [linker Index, rechter Index, Meldung, Warum] */
function withMatch(c: Content, ms: [number, number, string, string][]): Content {
  if (c.t !== "match") return c;
  const mistakes: { left: number; right: number; message: string; why: string }[] = [];
  for (const [left, right, message, why] of ms) {
    if (right < 0 || c.answer[left] === right || mistakes.some((m) => m.left === left && m.right === right)) continue;
    mistakes.push({ left, right, message, why });
  }
  return mistakes.length ? { ...c, mistakes } : c;
}

/** Aussage „stimmt / stimmt nicht“ mit Erklärung für die falsche Wahl */
function stimmtSel(ok: boolean, msg: string, why: string): SelectGap {
  return selM(["stimmt", "stimmt nicht"], ok ? 0 : 1, [[ok ? "stimmt nicht" : "stimmt", msg, why]]);
}


// ===========================================================================
// 3.1 Senkrecht und parallel zueinander

// geo-strecke-strahl-gerade --------------------------------------------------

type LineKind = "Strecke" | "Strahl" | "Gerade";

function randomDir(rng: Rng, minLen: number, maxLen: number): Pt {
  for (;;) {
    const d: Pt = [randInt(rng, -maxLen, maxLen), randInt(rng, -maxLen, maxLen)];
    const l = Math.sqrt(len2(d));
    if (l >= minLen && l <= maxLen) return d;
  }
}

function streckeStrahlGerade(level: Level, rng: Rng): Draft {
  const W = 18, H = 10;
  if (level === 1) {
    const [A, B] = pointNames(rng, 2);
    let p: Pt = [0, 0], q: Pt = [0, 0];
    for (let i = 0; i < 200; i++) {
      p = [randInt(rng, 4, W - 4), randInt(rng, 2, H - 2)];
      q = add(p, randomDir(rng, 4, 7));
      if (q[0] >= 4 && q[0] <= W - 4 && q[1] >= 2 && q[1] <= H - 2) break;
    }
    const kind = pick(rng, ["Strecke", "Strahl", "Gerade"] as LineKind[]);
    const fromA = rng() < 0.5;
    const [start, through] = fromA ? [p, q] : [q, p];
    const [sName, tName] = fromA ? [A, B] : [B, A];
    const line = kind === "Strecke" ? seg(p, q) : kind === "Strahl" ? seg(start, through, { extend: "ray" }) : seg(p, q, { extend: "line" });
    const names: Record<string, string> = {
      s: `Strecke ${A}${B}`,
      r1: `Strahl von ${A} durch ${B}`,
      r2: `Strahl von ${B} durch ${A}`,
      g: `Gerade durch ${A} und ${B}`,
    };
    const correct = kind === "Strecke" ? names.s : kind === "Gerade" ? names.g : `Strahl von ${sName} durch ${tName}`;
    const ends = ["an beiden Punkten", "nur an einem Punkt", "an keinem Punkt"];
    const endAnswer = kind === "Strecke" ? 0 : kind === "Strahl" ? 1 : 2;
    const checkBoth = `Fahre mit dem Finger an der Linie entlang – über ${A} hinaus und über ${B} hinaus.`;
    const endSel = selM(ends, endAnswer, [
      ["an beiden Punkten", "Schau noch einmal: Geht die Linie über einen Punkt hinaus weiter?",
        `Du hast gedacht, die Linie hört an ${A} und an ${B} auf. ${checkBoth} Wo die Linie bis zum Rand der Zeichnung weitergeht, hört sie nicht auf – sie geht in Gedanken immer weiter.`],
      ["nur an einem Punkt", kind === "Strecke" ? "Schau dir beide Enden der Linie genau an." : "Schau dir beide Enden der Linie genau an.",
        kind === "Strecke"
          ? `Du hast gedacht, die Linie geht an einem Punkt weiter. ${checkBoth} Endet sie genau am Punkt, oder ist darüber hinaus noch etwas gezeichnet? Prüfe das an jedem der beiden Punkte einzeln.`
          : `Du hast gedacht, die Linie hört an einem der Punkte auf. ${checkBoth} Nur wo nichts mehr gezeichnet ist, hört die Linie auf. Prüfe beide Punkte einzeln.`],
      ["an keinem Punkt", "An mindestens einem Punkt endet die Linie.",
        `Du hast gedacht, die Linie geht auf beiden Seiten immer weiter. ${checkBoth} An einem Punkt, an dem nichts mehr weitergezeichnet ist, hört die Linie auf.`],
    ]);
    const nameWhy = (o: string): [string, string] | null => {
      if (o === names.s) return ["Eine Strecke endet an beiden Punkten.", `Eine Strecke hat zwei Endpunkte und hört an beiden auf. Die gezeichnete Linie geht aber über mindestens einen Punkt hinaus weiter. Schau an ${A} und an ${B} nach, wo sie weitergeht.`];
      if (o === names.g) return ["Eine Gerade hat keinen Endpunkt.", `Eine Gerade geht in beide Richtungen immer weiter. Die gezeichnete Linie hört aber an mindestens einem Punkt auf. Schau an ${A} und an ${B} nach, wo sie endet.`];
      const start = o === names.r1 ? A : B;
      if (kind === "Strahl") return ["Anfangspunkt und zweiter Punkt sind vertauscht.", `Beim Namen eines Strahls steht zuerst der Anfangspunkt, dann ein Punkt, durch den er weitergeht. Bei ${start} hört die Linie aber nicht auf – sie geht darüber hinaus weiter. Der Anfangspunkt ist der Punkt, an dem die Linie endet.`];
      return ["Ein Strahl hat genau einen Anfangspunkt.", kind === "Strecke"
        ? `Ein Strahl endet nur an seinem Anfangspunkt und geht auf der anderen Seite immer weiter. Prüfe an ${A} und an ${B}: Geht die Linie irgendwo über einen Punkt hinaus?`
        : `Ein Strahl hört an seinem Anfangspunkt auf. Prüfe an ${A} und an ${B}: Hört die Linie dort wirklich auf, oder geht sie weiter bis zum Rand?`];
    };
    const endLine = kind === "Strecke" ? `An ${A} hört die Linie auf, an ${B} auch. Über die Punkte hinaus ist nichts gezeichnet.`
      : kind === "Strahl" ? `An ${sName} hört die Linie auf. Über ${tName} hinaus geht sie weiter bis zum Rand – und in Gedanken immer weiter.`
        : `Über ${A} hinaus geht die Linie weiter bis zum Rand, über ${B} hinaus auch.`;
    const nameLine = kind === "Strecke" ? `Zwei Endpunkte heißt: Die Linie ist eine **Strecke**. Man benennt sie mit ihren Endpunkten: **${names.s}**.`
      : kind === "Strahl" ? `Ein Anfangspunkt heißt: Die Linie ist ein **Strahl**. Zuerst nennt man den Anfangspunkt ${sName}, dann den Punkt ${tName}, durch den er geht: **${correct}**.`
        : `Kein Endpunkt heißt: Die Linie ist eine **Gerade**. Man nennt zwei Punkte, durch die sie geht: **${names.g}**.`;
    return {
      intro: [fig(W, H, [line, pt(p, A), pt(q, B)], false)],
      steps: [
        withWorked(step(
          "Schau dir die Linie genau an. Wo hört sie auf?",
          [text("Die Linie hört ", endSel, " auf.")],
          `Prüfe an ${A} und an ${B} einzeln: Ist dort noch etwas über den Punkt hinaus gezeichnet?`,
          ["Die Linie endet an beiden Punkten – das ist eine Strecke.", "Die Linie beginnt an einem Punkt und geht auf der anderen Seite immer weiter – das ist ein Strahl.", "Die Linie geht in beide Richtungen immer weiter – das ist eine Gerade."][endAnswer],
        ), [
          wl("Enden einzeln prüfen", `Schau an jedem der beiden Punkte ${A} und ${B} einzeln: Hört die Linie genau hier auf, oder ist sie darüber hinaus weitergezeichnet?`),
          wl("Enden vergleichen", endLine),
          wl("Ergebnis festhalten", `Also hört die Linie **${ends[endAnswer]}** auf.`),
        ]),
        withWorked(step(
          "Wie heißt die Linie?",
          [withOptFn({ t: "choice", options: shuffle(rng, Object.values(names)), answer: [] }, nameWhy)],
          kind === "Strahl" ? `An welchem der Punkte ${A} und ${B} beginnt der Strahl?` : `Wie viele der beiden Punkte ${A} und ${B} sind Endpunkte der Linie?`,
          kind === "Strahl" ? `Der Strahl beginnt bei ${sName} und geht durch ${tName} hindurch weiter: ${correct}.` : `${correct}.`,
        ), [
          wl("Merkregel", "Merke: Eine **Strecke** hat zwei Endpunkte. Ein **Strahl** hat einen Anfangspunkt und geht auf der anderen Seite immer weiter. Eine **Gerade** hat keinen Endpunkt."),
          wl("Enden festhalten", `Die Linie hört ${ends[endAnswer]} auf.`),
          wl("Namen bilden", nameLine),
        ]),
      ].map((s) => fixChoice(s, correct)),
    };
  }
  if (level === 2) {
    // Punktfigur: 4 Punkte, 4 Linien verschiedener Art
    for (let attempt = 0; attempt < 500; attempt++) {
      const names = pointNames(rng, 4);
      const pts: Pt[] = [];
      for (let t = 0; t < 60 && pts.length < 4; t++) {
        const c: Pt = [randInt(rng, 3, W - 3), randInt(rng, 2, H - 2)];
        if (pts.every((q) => len2(sub(q, c)) >= 16)) pts.push(c);
      }
      if (pts.length < 4) continue;
      let collinear = false;
      for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) for (let k = j + 1; k < 4; k++) if (Math.abs(cross(sub(pts[j], pts[i]), sub(pts[k], pts[i]))) < 6) collinear = true;
      if (collinear) continue;
      const pairs = sample(rng, [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]] as [number, number][], 4);
      const kinds = shuffle(rng, ["Strecke", "Strahl", "Gerade", pick(rng, ["Strecke", "Strahl", "Gerade"] as LineKind[])] as LineKind[]);
      const items: FigureItem[] = [];
      pairs.forEach(([i, j], idx) => {
        const kind = kinds[idx];
        items.push(kind === "Strecke" ? seg(pts[i], pts[j]) : kind === "Strahl" ? seg(pts[i], pts[j], { extend: "ray" }) : seg(pts[i], pts[j], { extend: "line" }));
      });
      pts.forEach((p, i) => items.push(pt(p, names[i])));
      const opts = ["Strecke", "Strahl", "Gerade"];
      const kindSel = (kind: LineKind, X: string, Y: string): SelectGap => {
        const look = `Schau an ${X} und an ${Y} einzeln nach: Hört die Linie genau am Punkt auf, oder geht sie darüber hinaus bis zum Rand weiter?`;
        const ms: OptWhy[] = [
          ["Strecke", "Eine Strecke endet an beiden Punkten.", `Du hast „Strecke“ gewählt. Eine Strecke hört an beiden Punkten auf. Diese Linie geht aber an mindestens einem Punkt weiter. ${look}`],
          ["Strahl", "Ein Strahl endet an genau einem Punkt.", kind === "Strecke"
            ? `Du hast „Strahl“ gewählt. Ein Strahl endet nur an einem Punkt und geht auf der anderen Seite immer weiter. ${look}`
            : `Du hast „Strahl“ gewählt. Ein Strahl hört an seinem Anfangspunkt auf. ${look}`],
          ["Gerade", "Eine Gerade hat keinen Endpunkt.", `Du hast „Gerade“ gewählt. Eine Gerade geht in beide Richtungen immer weiter. Diese Linie hört aber an mindestens einem Punkt auf. ${look}`],
        ];
        return selM(opts, opts.indexOf(kind), ms);
      };
      const rows = pairs.map(([i, j], idx): Inline[][] => [[`Linie durch ${names[i]} und ${names[j]}`], [kindSel(kinds[idx], names[i], names[j])]]);
      const lineWhy = pairs.map(([i, j], idx) => {
        const X = names[i], Y = names[j];
        return kinds[idx] === "Strecke" ? `Linie ${X}–${Y}: hört an ${X} und an ${Y} auf → **Strecke**.`
          : kinds[idx] === "Strahl" ? `Linie ${X}–${Y}: hört an ${X} auf, geht über ${Y} hinaus weiter → **Strahl** (Anfangspunkt ${X}).`
            : `Linie ${X}–${Y}: geht über ${X} und über ${Y} hinaus weiter → **Gerade**.`;
      });
      return {
        intro: [fig(W, H, items, false)],
        steps: [withWorked(step(
          "Ist die Linie eine Strecke, ein Strahl oder eine Gerade? Wähle für jede Linie aus.",
          [{ t: "table", head: [["Linie"], ["Art"]], rows }],
          `Beginne mit der Linie durch ${names[pairs[0][0]]} und ${names[pairs[0][1]]}: Hört sie an beiden Punkten, an einem oder an keinem auf?`,
          pairs.map(([i, j], idx) => `${names[i]}–${names[j]}: ${kinds[idx]}`).join(" · "),
        ), [
          wl("Enden prüfen", "Prüfe jede Linie an ihren beiden Punkten: Hört sie dort auf, oder ist sie darüber hinaus bis zum Rand weitergezeichnet?"),
          wl("Linienart zuordnen", "Hört sie an beiden Punkten auf, ist sie eine **Strecke**. Hört sie nur an einem Punkt auf, ist sie ein **Strahl**. Hört sie an keinem Punkt auf, ist sie eine **Gerade**."),
          ...lineWhy.map((t) => wl("Linie bestimmen", t)),
        ])],
      };
    }
  }
  // Stufe 3: drei Punkte auf einer Linie, Strahl mit Anfangspunkt
  for (;;) {
    const d = primitive(randomDir(rng, 1, 3));
    const ks = [0, randInt(rng, 2, 3), 0];
    ks[2] = ks[1] + randInt(rng, 2, 3);
    const base: Pt = [randInt(rng, 2, W - 2), randInt(rng, 1, H - 1)];
    const onLine = ks.map((k) => add(base, mul(d, k)));
    if (!onLine.every((p) => p[0] >= 1.5 && p[0] <= W - 1.5 && p[1] >= 1 && p[1] <= H - 1)) continue;
    if (Math.sqrt(len2(sub(onLine[2], onLine[0]))) < 5) continue;
    const names = shuffle(rng, pointNames(rng, 3));
    const startIdx = pick(rng, [0, 0, 1, 1, 2]);
    // Richtung des Strahls: vom Start zu einem anderen Punkt
    const towards = startIdx === 0 ? 1 : startIdx === 2 ? 1 : pick(rng, [0, 2]);
    const dirSign = towards > startIdx ? 1 : -1;
    const onRay = (i: number) => i !== startIdx && Math.sign(i - startIdx) === dirSign;
    const options: string[] = [];
    const correct: string[] = [];
    for (let u = 0; u < 3; u++) for (let v = 0; v < 3; v++) {
      if (u === v) continue;
      const o = `Strahl von ${names[u]} durch ${names[v]}`;
      options.push(o);
      if (u === startIdx && onRay(v)) correct.push(o);
    }
    const through = onLine[towards];
    const items: FigureItem[] = [seg(onLine[startIdx], through, { extend: "ray" }), ...onLine.map((p, i) => pt(p, names[i]))];
    const startName = names[startIdx];
    const onRayNames = [0, 1, 2].filter(onRay).map((i) => names[i]);
    const offRay = [0, 1, 2].filter((i) => i !== startIdx && !onRay(i)).map((i) => names[i]);
    const optWhy = (o: string): [string, string] | null => {
      const [, u, v] = /Strahl von (\S+) durch (\S+)/.exec(o) ?? [];
      const ui = names.indexOf(u);
      if (ui !== startIdx) {
        if (onRay(ui)) return [`Bei ${u} hört der Strahl nicht auf.`, `Im Namen eines Strahls steht zuerst sein Anfangspunkt. Bei ${u} ist die Linie aber auf beiden Seiten gezeichnet – der Strahl geht dort einfach hindurch. Der Anfangspunkt ist der Punkt, an dem die Linie aufhört.`];
        return [`${u} liegt gar nicht auf dem Strahl.`, `Du hast einen Strahl gewählt, der bei ${u} beginnt. Bei ${u} ist aber gar keine Linie gezeichnet – der Punkt liegt hinter dem Anfangspunkt. Suche zuerst den Punkt, an dem die gezeichnete Linie aufhört.`];
      }
      return [`${v} liegt nicht auf dem Strahl.`, `Der Anfangspunkt ${u} stimmt. Aber ${v} liegt auf der anderen Seite von ${u}, wo nichts gezeichnet ist. ${v} liegt nur auf der Geraden durch die drei Punkte, nicht auf dem Strahl. Der zweite Punkt im Namen muss auf dem Strahl liegen.`];
    };
    return {
      intro: [fig(W, H, items, false)],
      steps: [withWorked(step(
        "Welche Bezeichnungen passen zu dem gezeichneten Strahl? Wähle alle aus.",
        [withMissing(withOptFn(multiChoice(rng, correct, options), optWhy), () => ["Prüfe die Punkte auf dem Strahl.", "Zuerst muss der Anfangspunkt stimmen. Als zweiten Punkt darfst du jeden Punkt auf der gezeichneten Halbgeraden nehmen – nicht jeden Punkt der ganzen Geraden."])],
        `Suche den Punkt, an dem die Linie aufhört: Beginnt der Strahl bei ${names[0]}, ${names[1]} oder ${names[2]}?`,
        `Der Strahl beginnt bei ${startName}. Richtig: ${correct.join(" und ")}.` + (correct.length === 1 ? ` Der dritte Punkt liegt zwar auf derselben Geraden, aber nicht auf dem Strahl.` : ""),
      ), [
        wl("Name eines Strahls", "Ein Strahl heißt „Strahl von **Anfangspunkt** durch **einen Punkt auf dem Strahl**“. Suche also zuerst den Anfangspunkt."),
        wl("Anfangspunkt finden", `Die Linie hört bei ${startName} auf. Auf der anderen Seite geht sie immer weiter. Also ist ${startName} der Anfangspunkt.`),
        wl("Punkte auf dem Strahl", `Auf dem Strahl liegen außerdem: ${onRayNames.join(" und ")}. ` + (offRay.length ? `${offRay[0]} liegt auf der anderen Seite von ${startName}, dort ist nichts gezeichnet – ${offRay[0]} liegt nicht auf dem Strahl.` : "Beide Punkte darf man als zweiten Punkt nehmen.")),
        wl("Richtige Namen", `Richtig ${correct.length === 1 ? "ist" : "sind"}: **${correct.join("** und **")}**.`),
      ])],
    };
  }
}

/** choice-Antwort aus dem Text der richtigen Option setzen (nach dem Mischen) */
function fixChoice(s: Step, correct: string): Step {
  return {
    ...s,
    content: s.content.map((c) => {
      if (c.t !== "choice" || c.answer.length !== 0) return c;
      const answer = [c.options.indexOf(correct)];
      const mistakes = c.mistakes?.filter((m) => !answer.includes(m.option));
      return mistakes?.length ? { ...c, answer, mistakes } : { t: c.t, options: c.options, answer };
    }),
  };
}

// geo-strecken-messen / geo-strecken-zeichnen (Lineal = Zahlenstrahl in cm mit mm-Strichen) ----------------

const RULER = (end: number): NumberLineSpec => ({ start: 0, end, step: 0.1, labelEvery: 1 });

const cm = (mm: number) => (mm / 10).toString().replace(".", ",");

function streckenMessen(level: Level, rng: Rng): Draft {
  const [A, B] = pointNames(rng, 2);
  const end = 12;
  let startMm: number, lenMm: number;
  if (level === 1) { startMm = 0; lenMm = randInt(rng, 2, 11) * 10; }
  else { startMm = randInt(rng, 5, 45); lenMm = randInt(rng, 15, 110 - startMm - 0); if (lenMm % 10 === 0) lenMm += randInt(rng, 1, 9); }
  if (startMm + lenMm > end * 10) lenMm = end * 10 - startMm - 3;
  const line: Content = { t: "numberline", line: RULER(end), marks: [{ value: startMm / 10, label: A }, { value: (startMm + lenMm) / 10, label: B }] };
  const endMm = startMm + lenMm;
  const wrongStart = endMm; // am Lineal nur den Endpunkt abgelesen
  const ruler = (arrowLabel: string): Content => ({ ...line, arrows: [{ from: startMm / 10, to: endMm / 10, label: arrowLabel }] } as Content);
  if (level === 1) {
    const L = lenMm / 10;
    return {
      intro: [text(`Die Strecke ${A}${B} liegt am Lineal an. ${A} liegt bei der 0.`), line],
      steps: [withWorked(step(
        `Wie lang ist die Strecke ${A}${B}?`,
        [text(`${A}${B} = `, num(L, { unit: "cm", mistakes: [
          mk(lenMm, "Das sind Millimeter. Gefragt ist die Länge in cm.", `Du hast die kleinen Millimeter-Striche gezählt: ${lenMm} mm. Gefragt ist die Länge in Zentimetern. Zehn Millimeter sind ein Zentimeter – lies deshalb einfach die Zahl am großen Strich bei ${B} ab.`),
          mk(L + 1, "Zähle Abstände, nicht Striche – die Messung beginnt bei 0.", `Du hast wahrscheinlich die großen Striche gezählt – auch den Strich bei 0. So kommt zu viel heraus. Eine Länge sind die Abstände zwischen den Strichen. Weil ${A} bei 0 liegt, ist die Zahl bei ${B} schon die Länge.`),
          mk(L - 1, "Lies die Zahl am Endpunkt direkt ab.", `Vielleicht hast du die Zentimeter-Abstände abgezählt und dabei den letzten vergessen. Das Lineal beginnt bei 0. Weil ${A} genau bei 0 liegt, liest du die Länge direkt an der Zahl bei ${B} ab.`),
          mk(2 * L, "Die mittleren Striche sind halbe Zentimeter.", `Du hast auch die mittellangen Striche mitgezählt. Die stehen aber bei einem halben Zentimeter. Ein ganzer Zentimeter geht immer von einer Zahl bis zur nächsten Zahl.`),
        ] }))],
        `Welche Zahl steht am Lineal unter ${B}, wenn ${A} bei 0 liegt?`,
        `${B} liegt bei ${L} cm, ${A} bei 0 → ${A}${B} = ${L} cm.`,
      ), [
        wl("Startpunkt bei 0", `${A} liegt genau bei der 0 des Lineals. Dort beginnt die Messung.`),
        wl("Endpunkt ablesen", `Lies ab, bei welcher Zahl ${B} liegt: bei ${L}.`),
        wl("Länge angeben", `Weil die Strecke bei 0 beginnt, ist diese Zahl schon die Länge: **${A}${B} = ${L} cm**.`, [ruler(`${L} cm`)]),
      ])],
    };
  }
  const answer = level === 2 ? lenMm : lenMm / 10;
  const unit = level === 2 ? "mm" : "cm";
  const u = (mm: number) => (level === 2 ? mm : mm / 10);
  /** Ziffernweise „kleinere von größerer“ abgezogen (typischer Fehler beim Minusrechnen) */
  const digitWise = (a: number, b: number) => { const s = String(b).padStart(3, "0"), t = String(a).padStart(3, "0"); return Number([0, 1, 2].map((i) => Math.abs(Number(s[i]) - Number(t[i]))).join("")); };
  const mistakes = [
    mk(u(wrongStart), `Das ist nur die Stelle von ${B}. ${A} liegt nicht bei 0 – rechne Ende minus Anfang.`, `Du hast nur abgelesen, wo ${B} liegt. Das wäre nur dann die Länge, wenn die Strecke bei 0 beginnen würde. Hier liegt ${A} aber nicht bei 0. Ziehe deshalb die Stelle von ${A} von der Stelle von ${B} ab.`),
    mk(level === 2 ? lenMm / 10 : lenMm, level === 2 ? "Gefragt ist die Länge in mm. 1 cm = 10 mm." : "Das sind Millimeter. Schreibe die Länge in cm mit Komma.",
      level === 2 ? `Du hast die Länge in Zentimetern angegeben. Hinter dem Feld steht aber mm. Ein Zentimeter hat zehn Millimeter – rechne mit den Stellen in mm.` : `Du hast die Länge in Millimetern angegeben. Hinter dem Feld steht aber cm. Zehn Millimeter sind ein Zentimeter: Die Einer der mm-Zahl kommen hinter das Komma.`),
    mk(u(startMm), `Das ist nur die Stelle von ${A}.`, `Du hast die Stelle des Anfangspunkts ${A} eingetragen. Die Länge ist der Abstand von ${A} bis ${B}. Rechne: Stelle von ${B} minus Stelle von ${A}.`),
    mk(u(startMm + endMm), "Du hast die beiden Stellen addiert.", `Du hast die Stellen von ${A} und ${B} zusammengezählt. Die Länge ist aber der Abstand zwischen den Punkten. Deshalb wird die kleinere Stelle von der größeren abgezogen, nicht addiert.`),
    mk(u(digitWise(startMm, endMm)), "Beim Abziehen ist etwas schiefgegangen.", `Du hast wohl in jeder Stelle die kleinere Ziffer von der größeren abgezogen. Wenn oben die kleinere Ziffer steht, musst du aber entbündeln (einen Zehner in zehn Einer tauschen). Rechne die Minusaufgabe noch einmal sorgfältig.`),
    mk(u(lenMm - 1), "Verzählt – rechne lieber Ende minus Anfang.", `Vielleicht hast du beim Abzählen einen kleinen Abstand übersprungen. Rechne lieber mit den abgelesenen Stellen: Stelle von ${B} minus Stelle von ${A}.`),
    mk(u(lenMm + 1), "Striche statt Abstände gezählt?", `Das passiert, wenn man Striche zählt statt Abstände – dann zählt man den ersten Strich mit. Rechne lieber mit den abgelesenen Stellen: Ende minus Anfang.`),
  ];
  const posMistakes = (mm: number, P: string): Mistake[] => {
    const c = Math.floor(mm / 10), r = mm % 10;
    return [
      mk(mm / 10, "Gib die Stelle in mm an: 1 cm = 10 mm.", `Du hast die Stelle in Zentimetern angegeben. Gefragt sind Millimeter: Zu jedem Zentimeter gehören zehn kleine Striche. Rechne die Zahl vor ${P} in mm um und zähle die kleinen Striche dazu.`),
      mk(c, "Das ist nur die Zahl am Zentimeterstrich.", `Du hast nur die Zahl links von ${P} abgeschrieben. Das sind ganze Zentimeter, keine Millimeter. Rechne sie in mm um (ein Zentimeter hat zehn Millimeter) und zähle dann die kleinen Striche bis ${P} dazu.`),
      mk(mm + 10, "Von der falschen Zahl aus gezählt?", `Deine Stelle ist zu groß. Wahrscheinlich hast du bei der Zahl rechts von ${P} angefangen. Beginne bei der Zahl links von ${P} und zähle von dort die kleinen Striche nach rechts.`),
      mk(mm - 10, "Welche Zahl steht links davon?", `Deine Stelle ist zu klein. Schau genau, welche Zahl links von ${P} steht, und rechne sie in mm um. Dann zählst du die kleinen Striche bis ${P} dazu.`),
      ...(r !== 0 && r !== 5 ? [mk((c + 1) * 10 + (10 - r), "Von der falschen Zahl aus gezählt.", `Du hast wohl die kleinen Striche zwischen ${P} und der Zahl rechts davon gezählt und sie zu dieser Zahl dazugezählt. Beginne lieber bei der Zahl links von ${P} und zähle von dort nach rechts bis zu ${P}.`)] : []),
      ...(r !== 0 ? [mk(mm - 1, "Verzählt – zähle die kleinen Striche noch einmal.", `Du bist nicht weit genug gekommen. Zähle von der Zahl links von ${P} aus die kleinen Abstände bis ${P} – tippe jeden einzeln an.`)] : []),
      mk(mm + 1, "Striche statt Abstände gezählt?", `Du bist zu weit. Zähle vom Zentimeterstrich aus die Abstände bis ${P}, nicht die Striche – der Zentimeterstrich selbst zählt nicht mit.`),
    ];
  };
  const cA = Math.floor(startMm / 10), rA = startMm % 10, cB = Math.floor(endMm / 10), rB = endMm % 10;
  const readStart = level === 2 ? `${startMm} mm` : `${cm(startMm)} cm`;
  const readEnd = level === 2 ? `${endMm} mm` : `${cm(endMm)} cm`;
  const readAns = level === 2 ? String(lenMm) : cm(lenMm);
  const readRetry = readStart === readAns || readEnd === readAns
    ? undefined
    : `${A} liegt bei ${readStart}, ${B} bei ${readEnd}. Wie viele ${unit} liegen dazwischen?`;
  return {
    intro: [text(`Die Strecke ${A}${B} liegt am Lineal an – aber nicht bei 0.`), line],
    steps: [
      withWorked(step(
        `Lies ab: Bei welcher Stelle liegen ${A} und ${B}? Gib die Stellen in mm an.`,
        [text(`${A}: `, num(startMm, { unit: "mm", decimal: true, mistakes: posMistakes(startMm, A) }), `   ${B}: `, num(endMm, { unit: "mm", decimal: true, mistakes: posMistakes(endMm, B) }))],
        "Jeder kleine Strich ist 1 mm. Zähle von der letzten Zahl aus weiter.",
        `${A} liegt bei ${startMm} mm (${cm(startMm)} cm), ${B} bei ${endMm} mm (${cm(endMm)} cm).`,
      ), [
        wl("Zentimeter und Millimeter", "Zwischen zwei Zahlen am Lineal liegen 10 kleine Abstände. Jeder ist 1 mm. Eine Zahl am Lineal bedeutet ganze Zentimeter: 1 cm = 10 mm."),
        wl("Stelle des ersten Punkts", rA === 0 ? `${A} liegt genau bei der Zahl ${cA}: **${startMm} mm**.` : `${A}: Die Zahl links davon ist ${cA}, das sind ${cA * 10} mm. Von dort sind es noch ${rA} kleine Striche: ${cA * 10} mm + ${rA} mm = **${startMm} mm**.`),
        wl("Stelle des zweiten Punkts", rB === 0 ? `${B} liegt genau bei der Zahl ${cB}: **${endMm} mm**.` : `${B}: Die Zahl links davon ist ${cB}, das sind ${cB * 10} mm. Von dort sind es noch ${rB} kleine Striche: ${cB * 10} mm + ${rB} mm = **${endMm} mm**.`),
      ]),
      withWorked({ ...step(
        `Wie lang ist die Strecke ${A}${B}?`,
        [text(`${A}${B} = `, num(answer, { unit, decimal: true, mistakes }))],
        `Welche Stelle gehört zu ${B}, welche zu ${A}? Welche der beiden ist die größere?`,
        `${endMm} mm − ${startMm} mm = ${lenMm} mm` + (level === 3 ? ` = ${cm(lenMm)} cm` : ""),
      ), ...(readRetry ? { hintRetry: readRetry } : {}) }, [
        wl("Startpunkt beachten", `Die Strecke beginnt nicht bei 0. Deshalb ist die Stelle von ${B} nicht die Länge.`),
        wl("Länge berechnen", `Die Länge ist der Abstand von ${A} bis ${B}: Stelle von ${B} minus Stelle von ${A}.`),
        wl("Ende minus Anfang", `${endMm} mm − ${startMm} mm = ${level === 2 ? `**${lenMm} mm**` : `${lenMm} mm`}`, [ruler(level === 2 ? `${lenMm} mm` : `${cm(lenMm)} cm`)]),
        ...(level === 3 ? [wl("In cm umrechnen", `Umrechnen in cm: 10 mm = 1 cm. Also sind ${lenMm} mm = **${cm(lenMm)} cm**.`)] : []),
      ]),
    ],
  };
}

function streckenZeichnen(level: Level, rng: Rng): Draft {
  const [A, B] = pointNames(rng, 2);
  const end = 12;
  let startMm: number, lenMm: number, given: string;
  if (level === 1) { startMm = 0; lenMm = randInt(rng, 2, 11) * 10; given = `${lenMm / 10} cm`; }
  else if (level === 2) { startMm = randInt(rng, 0, 3) * 10; lenMm = randInt(rng, 15, 80); if (lenMm % 10 === 0) lenMm += 4; given = `${lenMm} mm`; }
  else {
    startMm = randInt(rng, 1, 30);
    lenMm = randInt(rng, 12, 85);
    if (lenMm % 10 === 0) lenMm += 7;
    given = rng() < 0.5 ? `${cm(lenMm)} cm` : `${lenMm} mm`;
  }
  const target = (startMm + lenMm) / 10;
  const endMm = startMm + lenMm;
  // typische falsche Lagen (in mm gerechnet, nur auf dem Lineal 0…12 cm)
  const wrong: [number, string, string][] = [];
  const addW = (mm: number, message: string, why: string) => { if (mm >= 0 && mm <= end * 10 && mm !== endMm && !wrong.some((w) => w[0] === mm)) wrong.push([mm, message, why]); };
  if (startMm !== 0) addW(lenMm, `Du hast von 0 aus gemessen, nicht von ${A} aus.`, `Die Strecke beginnt bei ${A}, nicht bei der 0. Du hast die Länge von der 0 aus abgetragen. Beginne bei ${A} und gehe von dort um die ganze Länge nach rechts.`);
  if (level === 1) addW(lenMm / 10, "Das sind Millimeter, keine Zentimeter.", `Du hast nur ein paar kleine Striche abgezählt. Die kleinen Striche sind Millimeter. Die Strecke soll ganze Zentimeter lang werden – ein Zentimeter geht immer von einer Zahl bis zur nächsten.`);
  else addW(startMm + Math.floor(lenMm / 10) * 10, "Die Millimeter fehlen noch.", `Du hast nur die ganzen Zentimeter abgetragen und die Millimeter vergessen. ${given} hat außer den ganzen Zentimetern noch einige Millimeter. Gehe von dort noch die passenden kleinen Striche weiter.`);
  addW(endMm + 10, "Zu weit – zähle Abstände, nicht Zahlen.", startMm === 0
    ? `Das passiert, wenn man bei der 1 anfängt zu zählen statt bei der 0. Das Lineal beginnt bei 0 – von dort aus wird gemessen.`
    : `Wahrscheinlich hast du beim Weiterzählen den Zentimeter bei ${A} mitgezählt. Zähle die Abstände ab ${A}, nicht die Zahlen.`);
  addW(endMm - 10, "Zu kurz – zähle die Zentimeter noch einmal.", `Deine Strecke ist zu kurz. Zähle die ganzen Zentimeter ab ${A} noch einmal: Jeder Schritt von einer Zahl zur nächsten ist 1 cm.`);
  if (level === 1) addW(endMm - 5, "Beim mittleren Strich stehen geblieben?", `Du hast beim mittellangen Strich aufgehört. Der steht bei einem halben Zentimeter. Die Strecke soll ganze Zentimeter lang werden – gehe bis zur Zahl.`);
  if (level > 1) {
    addW(endMm + 1, "Zu weit – Striche statt Abstände gezählt?", `Du bist zu weit. Zähle die Abstände zwischen den Strichen, nicht die Striche selbst – sonst zählst du den Startstrich mit.`);
    addW(endMm - 1, "Zu kurz – zähle die Millimeter noch einmal.", `Deine Strecke ist zu kurz. Zähle die Millimeter noch einmal genau: Jeder Abstand zwischen zwei kleinen Strichen ist 1 mm.`);
  } else addW(lenMm / 2, "Die mittleren Striche sind halbe Zentimeter.", `Du hast die mittellangen Striche wie Zahlen mitgezählt. Sie stehen aber bei einem halben Zentimeter. Ganze Zentimeter gehen immer von Zahl zu Zahl.`);
  const line: Content = { t: "numberline", line: RULER(end), marks: [{ value: startMm / 10, label: A }], point: { gap: "point", answer: target, tolerance: 0, mistakes: wrong.map(([mm, message, why]) => ({ value: mm / 10, message, why })) } };
  const solved: Content = { t: "numberline", line: RULER(end), marks: [{ value: startMm / 10, label: A }, { value: target, label: B }], arrows: [{ from: startMm / 10, to: target, label: given }] };
  const lenCm = `${cm(lenMm)} cm`;
  const worked: WorkedLine[] = [];
  if (given.endsWith("mm")) worked.push(wl("Länge umrechnen", `Rechne die Länge in cm um: ${lenMm} mm = ${Math.floor(lenMm / 10)} cm ${lenMm % 10} mm = ${lenCm}.`));
  else if (level > 1) worked.push(wl("Länge aufteilen", `${given} sind ${Math.floor(lenMm / 10) === 1 ? "1 ganzer Zentimeter" : `${Math.floor(lenMm / 10)} ganze Zentimeter`} und ${lenMm % 10} Millimeter.`));
  worked.push(wl("Startpunkt bestimmen", startMm === 0 ? `${A} liegt bei der 0. Von dort aus wird gemessen.` : `${A} liegt bei ${cm(startMm)} cm. Von dort aus wird gemessen – nicht von der 0.`));
  worked.push(wl("Endstelle berechnen", startMm === 0 ? `Gehe ${lenCm} nach rechts: bis ${cm(endMm)} cm.` : `Stelle von ${A} plus Länge: ${cm(startMm)} cm + ${lenCm} = ${cm(endMm)} cm.`));
  worked.push(wl("Endpunkt setzen", level === 1 ? `Dort, bei der Zahl ${cm(endMm)}, setzt du **${B}**.` : `Das ist bei der Zahl ${Math.floor(endMm / 10)} und dann noch ${endMm % 10} kleine Striche weiter: Dort liegt **${B} bei ${cm(endMm)} cm**.`, [solved]));
  return {
    intro: [text(`Die Strecke ${A}${B} soll ${given} lang werden. ${A} liegt ${startMm === 0 ? "bei der 0 des Lineals" : `bei ${cm(startMm)} cm`}.`)],
    steps: [withWorked(step(
      `Setze den Endpunkt ${B} am Lineal.`,
      [line],
      startMm === 0 ? (level === 1 ? `Wo liegt ${given} auf dem Lineal?` : `Teile ${given} in ganze Zentimeter und Millimeter: 1 cm = 10 mm.`) : `Gehe von ${A} aus ${given} nach rechts: Wo landet der Endpunkt?`,
      `${cm(startMm)} cm + ${cm(lenMm)} cm = ${cm(startMm + lenMm)} cm → ${B} liegt bei ${cm(startMm + lenMm)} cm.`,
    ), worked)],
  };
}

// geo-senkrecht-parallel-erkennen --------------------------------------------

type Rel = "senkrecht" | "parallel" | "weder";
const relOf = (d: Pt, e: Pt): Rel => (isPerp(d, e) ? "senkrecht" : isParallel(d, e) ? "parallel" : "weder");

interface GLine { p: Pt; d: Pt; name: string }

/** Linien platzieren: Parallelen mit Mindestabstand, alle Schnittpunkte der Nicht-Parallelen im Bild (optional) */
function placeLines(rng: Rng, dirs: Pt[], names: string[], W: number, H: number, opts: { crossInside?: boolean } = {}): { lines: GLine[]; items: FigureItem[] } | null {
  const lines: GLine[] = [];
  for (let i = 0; i < dirs.length; i++) {
    let placed = false;
    for (let attempt = 0; attempt < 80 && !placed; attempt++) {
      const p: Pt = [randInt(rng, 2, W - 2), randInt(rng, 2, H - 2)];
      const d = dirs[i];
      const ok = lines.every((l) => {
        if (isParallel(l.d, d)) return distPointLine(p, l.p, l.d) >= 1.9;
        const x = intersect(l.p, l.d, p, d)!;
        if (opts.crossInside && !(x[0] > 1 && x[0] < W - 1 && x[1] > 1 && x[1] < H - 1)) return false;
        return true;
      });
      if (ok) { lines.push({ p, d, name: names[i] }); placed = true; }
    }
    if (!placed) return null;
  }
  const taken: Pt[] = [];
  const items: FigureItem[] = [];
  for (const l of lines) {
    const it = lineWithLabel(l.p, l.d, W, H, l.name, taken);
    if (!it) return null;
    items.push(...it);
  }
  return { lines, items };
}

const AXIS_DIRS: Pt[] = [[1, 0], [0, 1], [1, 1], [1, -1]];
const SLANT_DIRS: Pt[] = [[2, 1], [1, 2], [3, 1], [1, 3], [2, -1], [1, -2], [3, -1], [1, -3], [3, 2], [2, 3]];

/** leicht „verdrehte“ Richtung (weder parallel noch senkrecht zu d, aber ähnlich zu e) */
function nearMiss(rng: Rng, d: Pt, e: Pt): Pt {
  for (let i = 0; i < 50; i++) {
    const v: Pt = add(e, pick(rng, [[1, 0], [-1, 0], [0, 1], [0, -1]] as Pt[]));
    if (v[0] === 0 && v[1] === 0) continue;
    if (!isPerp(v, d) && !isParallel(v, d) && !isParallel(v, e)) return primitive(v);
  }
  return primitive(add(e, [1, 0]));
}

function senkrechtParallelErkennen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const W = 14, H = 10;
    for (;;) {
      const rel = pick(rng, ["senkrecht", "parallel", "weder"] as Rel[]);
      const d = pick(rng, AXIS_DIRS);
      const e = rel === "senkrecht" ? perp(d) : rel === "parallel" ? d : pick(rng, AXIS_DIRS.concat([[2, 1], [1, 2]]).filter((v) => relOf(d, v) === "weder"));
      const [g, h] = pick(rng, [["g", "h"], ["a", "b"], ["f", "g"], ["h", "k"]]);
      const placed = placeLines(rng, [d, e], [g, h], W, H, { crossInside: true });
      if (!placed) continue;
      const options = [`${g} ⊥ ${h} (senkrecht zueinander)`, `${g} || ${h} (parallel zueinander)`, "weder senkrecht noch parallel"];
      const answer = rel === "senkrecht" ? 0 : rel === "parallel" ? 1 : 2;
      const compare = `Zähle bei ${g} und bei ${h} das Kästchenmuster (wie viele nach rechts, wie viele nach oben oder unten) und vergleiche.`;
      const whyOf: Record<Rel, Record<Rel, [string, string]>> = {
        senkrecht: {
          senkrecht: ["", ""],
          parallel: ["Parallele Geraden schneiden sich nie.", `Parallele Geraden haben überall denselben Abstand und treffen sich nie. ${g} und ${h} kreuzen sich aber. Schau dir den Winkel an der Kreuzung an: Ist es ein rechter Winkel wie die Ecke eines Blatts?`],
          weder: ["Schau dir den Winkel an der Kreuzung genau an.", `Du meinst, der Winkel ist kein rechter. ${compare} Senkrecht zueinander sind zwei Linien, wenn das eine Muster das gedrehte andere ist: die Zahlen vertauscht und eine Richtung umgedreht – oder wenn eine Linie waagerecht und die andere genau von oben nach unten verläuft.`],
        },
        parallel: {
          parallel: ["", ""],
          senkrecht: ["Senkrechte Geraden kreuzen sich.", `Senkrechte Geraden schneiden sich im rechten Winkel. ${g} und ${h} kreuzen sich aber nicht – auch nicht, wenn du sie in Gedanken verlängerst. ${compare}`],
          weder: ["Vergleiche die Richtungen der beiden Geraden.", `${compare} Haben beide Geraden dasselbe Muster, verlaufen sie in dieselbe Richtung und schneiden sich nie.`],
        },
        weder: {
          weder: ["", ""],
          senkrecht: ["Nicht jede Kreuzung ist ein rechter Winkel.", `Die Geraden kreuzen sich – das allein heißt noch nicht senkrecht. Der Winkel muss genau ein rechter Winkel sein. ${compare} Für einen rechten Winkel müsste das eine Muster das gedrehte andere sein (Zahlen vertauscht, eine Richtung umgedreht).`],
          parallel: ["Parallele Geraden schneiden sich nie.", `Parallele Geraden haben dieselbe Richtung und treffen sich nie. ${g} und ${h} kreuzen sich aber in der Zeichnung. ${compare}`],
        },
      };
      const optRel: Rel[] = ["senkrecht", "parallel", "weder"];
      const X = intersect(placed.lines[0].p, d, placed.lines[1].p, e);
      const showItems: FigureItem[] = rel === "parallel"
        ? placed.items.map((it) => (it.k === "segment" ? { ...it, parallel: 1 as const, color: "accent" as const } : it))
        : rel === "senkrecht" && X ? [...placed.items, { k: "right-angle", at: rp(X), a: rp(add(X, d)), b: rp(add(X, e)) }] : placed.items;
      const relLine = rel === "parallel" ? `Beide Geraden haben dasselbe Muster, also dieselbe Richtung. Sie schneiden sich nie – auch nicht verlängert.`
        : rel === "senkrecht" ? `Die Geraden kreuzen sich. Das Muster von ${h} ist das gedrehte Muster von ${g} – dann bilden sie einen rechten Winkel.`
          : `Die Geraden kreuzen sich, aber die Muster sind weder gleich noch gedreht. Der Winkel an der Kreuzung ist kein rechter Winkel.`;
      return {
        intro: [fig(W, H, placed.items)],
        steps: [withWorked(step(
          `Wie liegen die Geraden ${g} und ${h} zueinander?`,
          [withOpt({ t: "choice", options, answer: [answer] }, options.map((o, i): OptWhy => [o, ...whyOf[rel][optRel[i]]]).filter((_, i) => i !== answer))],
          `Vergleiche das Kästchenmuster von ${g} und ${h}: Sind die Muster gleich oder gedreht?`,
          `${g}: ${pattern(d)} · ${h}: ${pattern(e)} → ${["senkrecht zueinander", "parallel zueinander", "weder senkrecht noch parallel"][answer]}.`,
        ), [
          wl("Kästchenmuster bestimmen", `Bestimme bei jeder Geraden das Kästchenmuster: ${g} geht ${pattern(d)}, ${h} geht ${pattern(e)}.`),
          wl("Muster vergleichen", "Gleiches Muster heißt parallel. Das gedrehte Muster (Zahlen vertauscht, eine Richtung umgedreht) heißt senkrecht. Eine waagerechte und eine genau von oben nach unten verlaufende Gerade sind auch senkrecht zueinander."),
          wl("Lage festhalten", relLine, rel === "weder" ? undefined : [fig(W, H, showItems)]),
          wl("Antwort festhalten", `Also: **${options[answer]}**.`),
        ])],
      };
    }
  }
  const W = level === 2 ? 20 : 16, H = 12;
  for (let attempt = 0; attempt < 400; attempt++) {
    let dirs: Pt[];
    if (level === 2) {
      const d = pick(rng, AXIS_DIRS);
      const other = pick(rng, AXIS_DIRS.filter((v) => !isParallel(v, d) && !isPerp(v, d)));
      dirs = shuffle(rng, [d, d, perp(d), perp(d), other, rng() < 0.5 ? other : d].slice(0, randInt(rng, 5, 6)));
    } else {
      const d = pick(rng, SLANT_DIRS);
      const p = primitive(perp(d));
      dirs = shuffle(rng, [d, d, p, nearMiss(rng, d, p)]);
    }
    const names = LOWER.slice(0, dirs.length);
    let items: FigureItem[];
    let lines: GLine[];
    if (level === 2) {
      const placed = placeLines(rng, dirs, names, W, H);
      if (!placed) continue;
      ({ items, lines } = placed);
    } else {
      // Strecken im Kästchengitter, die sich nicht berühren
      const segsL: { a: Pt; b: Pt; name: string; d: Pt }[] = [];
      for (let i = 0; i < dirs.length; i++) {
        let ok = false;
        for (let t = 0; t < 100 && !ok; t++) {
          const k = randInt(rng, 1, Math.max(1, Math.floor(5 / Math.max(Math.abs(dirs[i][0]), Math.abs(dirs[i][1])))));
          const a: Pt = [randInt(rng, 1, W - 1), randInt(rng, 1, H - 1)];
          const b = add(a, mul(dirs[i], k));
          if (b[0] < 1 || b[0] > W - 1 || b[1] < 1 || b[1] > H - 1) continue;
          if (len2(sub(b, a)) < 5) continue;
          if (segsL.some((s) => segmentsTouch(s.a, s.b, a, b) || distPointSegment(a, s.a, s.b) < 1.4 || distPointSegment(b, s.a, s.b) < 1.4 || distPointSegment(s.a, a, b) < 1.4 || distPointSegment(s.b, a, b) < 1.4)) continue;
          segsL.push({ a, b, name: names[i], d: dirs[i] });
          ok = true;
        }
        if (!ok) break;
      }
      if (segsL.length !== dirs.length) continue;
      items = [];
      const taken: Pt[] = [];
      let labelsOk = true;
      for (const s of segsL) {
        items.push(seg(s.a, s.b));
        const m = mul(add(s.a, s.b), 0.5);
        const n = mul(primitive(perp(s.d)), 0.8 / Math.sqrt(len2(primitive(perp(s.d)))));
        const spot = [add(m, n), sub(m, n)].find((c) => c[0] > 0.5 && c[0] < W - 0.5 && c[1] > 0.5 && c[1] < H - 0.5 && segsL.every((o) => o === s || distPointSegment(c, o.a, o.b) > 0.8) && taken.every((t2) => len2(sub(t2, c)) > 2));
        if (!spot) { labelsOk = false; break; }
        taken.push(spot);
        items.push(txt(spot, s.name));
      }
      if (!labelsOk) continue;
      lines = segsL.map((s) => ({ p: s.a, d: s.d, name: s.name }));
    }
    const trueSt: string[] = [];
    const falseSt: string[] = [];
    const pairRel = new Map<string, { x: GLine; y: GLine; r: Rel }>();
    for (let i = 0; i < lines.length; i++) for (let j = i + 1; j < lines.length; j++) pairRel.set(`${lines[i].name}|${lines[j].name}`, { x: lines[i], y: lines[j], r: relOf(lines[i].d, lines[j].d) });
    for (let i = 0; i < lines.length; i++) for (let j = i + 1; j < lines.length; j++) {
      const r = relOf(lines[i].d, lines[j].d);
      const [x, y] = [lines[i].name, lines[j].name];
      if (r === "senkrecht") { trueSt.push(`${x} ⊥ ${y}`); falseSt.push(`${x} || ${y}`); }
      else if (r === "parallel") { trueSt.push(`${x} || ${y}`); falseSt.push(`${x} ⊥ ${y}`); }
      else falseSt.push(rng() < 0.5 ? `${x} ⊥ ${y}` : `${x} || ${y}`);
    }
    if (trueSt.length < 2) continue;
    const t = sample(rng, trueSt, Math.min(trueSt.length, randInt(rng, 2, 4)));
    // Ablenker: bevorzugt „fast senkrecht“ (Stufe 3) bzw. vertauschte Zeichen
    const f = sample(rng, falseSt, 7 - t.length);
    const summary = lines.map((l) => `${l.name}: ${pattern(l.d)}`).join(" · ");
    const Lw = level === 2 ? "Geraden" : "Strecken";
    const angleWord = (a: Pt, b: Pt) => (acuteAngle(a, b) >= 70 ? "Der Winkel sieht nur fast wie ein rechter aus." : "Der Winkel ist deutlich kleiner als ein rechter.");
    const stWhy = (o: string): [string, string] | null => {
      const m = /^(\S+) (⊥|\|\|) (\S+)$/.exec(o);
      if (!m) return null;
      const info = pairRel.get(`${m[1]}|${m[3]}`);
      if (!info) return null;
      const { x, y, r } = info;
      const pat = `${x.name} geht ${pattern(x.d)}, ${y.name} geht ${pattern(y.d)}.`;
      if (m[2] === "||") {
        return r === "senkrecht"
          ? [`${x.name} und ${y.name} haben verschiedene Richtungen.`, `Parallele ${Lw} haben dieselbe Richtung, also dasselbe Kästchenmuster. Hier: ${pat} Die Muster sind nicht gleich – also sind die beiden nicht parallel.`]
          : [`${x.name} und ${y.name} haben verschiedene Richtungen.`, `Parallele ${Lw} haben dieselbe Richtung, also dasselbe Kästchenmuster. Hier: ${pat} Die Muster sind verschieden – verlängert man die ${Lw}, schneiden sie sich irgendwann.`];
      }
      return r === "parallel"
        ? [`${x.name} und ${y.name} schneiden sich nie.`, `Senkrechte ${Lw} bilden einen rechten Winkel, wenn man sie verlängert. Hier: ${pat} Beide haben dasselbe Muster, also dieselbe Richtung – sie treffen sich nie und bilden keinen Winkel.`]
        : [`Der Winkel zwischen ${x.name} und ${y.name} ist kein rechter.`, `${Lw} sind senkrecht zueinander, wenn das eine Kästchenmuster das gedrehte andere ist: die Zahlen vertauscht und eine Richtung umgedreht. Hier: ${pat} Das passt nicht genau. ${angleWord(x.d, y.d)}`];
    };
    const trueWhy = (o: string): [string, string] | null => {
      const m = /^(\S+) (⊥|\|\|) (\S+)$/.exec(o);
      const info = m ? pairRel.get(`${m[1]}|${m[3]}`) : undefined;
      if (!m || !info) return null;
      const pat = `${info.x.name} geht ${pattern(info.x.d)}, ${info.y.name} geht ${pattern(info.y.d)}.`;
      return m[2] === "||"
        ? [`„${o}“ stimmt auch.`, `Vergleiche die Kästchenmuster: ${pat} Gleiches Muster heißt gleiche Richtung – auch wenn die beiden weit auseinanderliegen${level === 3 ? " oder verschieden lang sind" : ""}.`]
        : [`„${o}“ stimmt auch.`, `Vergleiche die Kästchenmuster: ${pat} Ist das eine das gedrehte andere (Zahlen vertauscht, eine Richtung umgedreht)? ${level === 3 ? "Die Strecken müssen sich dafür nicht berühren – verlängere sie in Gedanken." : "Dann bilden die beiden einen rechten Winkel."}`];
    };
    // Gruppen gleicher Richtung (für Parallel-Markierungen im Lösungsweg)
    const groups: GLine[][] = [];
    for (const l of lines) { const gIdx = groups.findIndex((gr) => isParallel(gr[0].d, l.d)); if (gIdx >= 0) groups[gIdx].push(l); else groups.push([l]); }
    const multi = groups.filter((gr) => gr.length > 1);
    let segNo = 0;
    const showItems = items.map((it) => {
      if (it.k !== "segment") return it;
      const l = lines[segNo++];
      const gi = multi.findIndex((gr) => gr.includes(l));
      return gi >= 0 && gi < 3 ? { ...it, parallel: (gi + 1) as 1 | 2 | 3 } : it;
    });
    const perpPairs = [...pairRel.values()].filter((v) => v.r === "senkrecht").map((v) => `${v.x.name} ⊥ ${v.y.name}`);
    const parPairs = [...pairRel.values()].filter((v) => v.r === "parallel").map((v) => `${v.x.name} || ${v.y.name}`);
    return {
      intro: [fig(W, H, items)],
      steps: [withWorked(step(
        level === 2 ? "Welche Aussagen über die Geraden stimmen? Wähle alle richtigen aus." : "Welche Aussagen über die Strecken stimmen? Wähle alle richtigen aus.",
        [withMissing(withOptFn(multiChoice(rng, t, f), stWhy), trueWhy)],
        level === 2 ? `Bestimme zuerst das Kästchenmuster von ${names[0]}, dann das von ${names[1]}; vergleiche beide.` : `Beginne mit ${names[0]} und ${names[1]}: Sind ihre Kästchenmuster gleich oder gedreht?`,
        `${summary}. Richtig: ${t.join(", ")}.` + (level === 3 ? " Strecken können auch senkrecht oder parallel sein, wenn sie sich nicht berühren." : ""),
      ), [
        wl("Kästchenmuster bestimmen", `Bestimme für jede ${level === 2 ? "Gerade" : "Strecke"} das Kästchenmuster: ${summary}.`),
        wl("Muster vergleichen", "Gleiches Muster: parallel (||). Gedrehtes Muster – Zahlen vertauscht und eine Richtung umgedreht: senkrecht (⊥). Waagerecht und genau von oben nach unten sind auch senkrecht zueinander."),
        wl("Paare bestimmen", `Parallel sind: ${parPairs.join(", ") || "keine"}. Senkrecht sind: ${perpPairs.join(", ") || "keine"}.`, multi.length ? [fig(W, H, showItems)] : undefined),
        wl("Aussagen auswählen", `Also stimmen: **${t.join("**, **")}**.` + (level === 3 ? " Strecken müssen sich dafür nicht berühren – es kommt nur auf die Richtung an." : "")),
      ])],
    };
  }
  throw new Error("senkrechtParallelErkennen");
}

// geo-senkrecht-zeichnen / geo-parallel-zeichnen (Auswahl der richtigen Linie) --------------------------------

interface Candidate { p: Pt; d: Pt; ok: boolean; why: string }

function candidatesFigure(rng: Rng, g: GLine, extra: FigureItem[], cands: Candidate[], W: number, H: number): { items: FigureItem[]; names: string[] } | null {
  const names = LOWER.slice(0, cands.length);
  const taken: Pt[] = extra.filter((i) => i.k === "point").map((i) => (i as { at: Pt }).at);
  const gi = lineWithLabel(g.p, g.d, W, H, g.name, taken, { color: "accent" });
  if (!gi) return null;
  const items: FigureItem[] = [...gi];
  const order = shuffle(rng, cands.map((_, i) => i));
  const labels: string[] = [];
  for (let k = 0; k < cands.length; k++) {
    const c = cands[order[k]];
    const li = lineWithLabel(c.p, c.d, W, H, names[k], taken);
    if (!li) return null;
    items.push(...li);
    labels[order[k]] = names[k];
  }
  return { items: [...items, ...extra], names: labels };
}

/** Kandidaten-Geraden im Lösungsweg hervorheben (Strecke, auf die direkt ihr Buchstabe folgt) */
function highlight(items: FigureItem[], labels: string[], extra: Partial<Extract<FigureItem, { k: "segment" }>>): FigureItem[] {
  return items.map((it, i) => {
    const next = items[i + 1];
    return it.k === "segment" && next?.k === "text" && labels.includes(next.text) ? { ...it, ...extra } : it;
  });
}

/** rechter Winkel am Schnittpunkt zweier Geraden (für Lösungswege) */
function rightAngleAt(p: Pt, d: Pt, q: Pt, e: Pt): FigureItem[] {
  const X = intersect(p, d, q, e);
  if (!X) return [];
  const u = mul(d, 1 / Math.sqrt(len2(d))), v = mul(e, 1 / Math.sqrt(len2(e)));
  return [{ k: "right-angle", at: rp(X), a: rp(add(X, u)), b: rp(add(X, v)) }];
}

const axisWord = (d: Pt) => (d[1] === 0 ? "waagerecht" : d[0] === 0 ? "genau von oben nach unten" : "");

function senkrechtZeichnen(level: Level, rng: Rng): Draft {
  const W = 18, H = 12;
  for (let attempt = 0; attempt < 400; attempt++) {
    const d: Pt = level === 3 ? pick(rng, [[1, 1], [1, -1], [2, 1], [1, 2], [2, -1], [1, -2]]) : pick(rng, [[1, 0], [0, 1]]);
    const n = primitive(perp(d));
    const g: GLine = { p: [randInt(rng, 5, W - 5), randInt(rng, 4, H - 4)], d, name: "g" };
    let cands: Candidate[];
    let P: Pt | null = null;
    if (level === 1) {
      // vier Geraden: die Senkrechte, eine fast senkrechte (Steigung nahe 90°), eine deutlich schräge und eine Parallele zu g
      const shifts = sample(rng, [-6, -4, -2, 0, 2, 4, 6], 4);
      const steep = primitive(add(mul(n, pick(rng, [3, 4])), mul(d, pick(rng, [1, -1]))));
      const slanted = primitive(add(n, mul(d, pick(rng, [1, -1]))));
      const side = pick(rng, [-1, 1]) * randInt(rng, 2, 4);
      const wrongLines: [Pt, number][] = shuffle(rng, [[steep, 0], [slanted, 0], [d, side]] as [Pt, number][]);
      cands = shifts.map((s, i) => ({ p: add(add(g.p, mul(d, s)), i === 0 ? [0, 0] : mul(n, wrongLines[i - 1][1])), d: i === 0 ? n : wrongLines[i - 1][0], ok: i === 0, why: "" }));
    } else {
      const dist = randInt(rng, 2, 4) * (rng() < 0.5 ? 1 : -1);
      const foot = add(g.p, mul(d, randInt(rng, -2, 2)));
      P = add(foot, mul(n, dist));
      if (P[0] < 2 || P[0] > W - 2 || P[1] < 2 || P[1] > H - 2) continue;
      const shift = pick(rng, [-3, -2, 2, 3]);
      cands = [
        { p: P, d: n, ok: true, why: "" },
        { p: add(P, mul(d, shift)), d: n, ok: false, why: "senkrecht zu g, geht aber nicht durch P" },
        { p: P, d: nearMiss(rng, d, n), ok: false, why: "geht durch P, ist aber nicht senkrecht zu g" },
        { p: P, d, ok: false, why: "geht durch P, ist aber parallel zu g" },
      ];
    }
    const extra = P ? [pt(P, "P")] : [];
    const placed = candidatesFigure(rng, g, extra, cands, W, H);
    if (!placed) continue;
    const correct = placed.names[0];
    const wrongInfo = cands.slice(1).map((c, i) => `${placed.names[i + 1]}: ${c.why || pattern(c.d)}`).join(" · ");
    const gAxis = axisWord(d);
    const turnRule = gAxis ? `g verläuft ${gAxis}. Eine Senkrechte dazu verläuft ${axisWord(n)} – entlang einer Gitterlinie quer zu g.` : `g geht ${pattern(d)}. Für eine Senkrechte drehst du das Muster: Zahlen vertauschen und eine Richtung umdrehen.`;
    const candWhy = (o: string): [string, string] | null => {
      const k = placed.names.indexOf(o.replace("Gerade ", ""));
      if (k <= 0) return null;
      const c = cands[k];
      if (isParallel(c.d, d)) return [`Gerade ${placed.names[k]} ist parallel zu g.`, `Gerade ${placed.names[k]} hat dieselbe Richtung wie g – die beiden schneiden sich nie. Eine Senkrechte muss g kreuzen, und zwar im rechten Winkel.`];
      if (isPerp(c.d, d)) return [`Gerade ${placed.names[k]} geht nicht durch P.`, `Die Richtung von Gerade ${placed.names[k]} stimmt: Sie ist senkrecht zu g. Gesucht ist aber die Senkrechte, die genau durch den Punkt P geht. Prüfe bei jeder Geraden auch, ob sie durch P läuft.`];
      return [`Gerade ${placed.names[k]} bildet mit g keinen rechten Winkel.`, gAxis
        ? `Gerade ${placed.names[k]} kreuzt g zwar, aber schräg. Prüfe an der Kreuzung: Passt die Ecke eines Blatts (oder das Geodreieck) genau hinein? Bei Gerade ${placed.names[k]} bleibt auf einer Seite eine Lücke.`
        : `Gerade ${placed.names[k]} geht ${pattern(c.d)}, g geht ${pattern(d)}. Für einen rechten Winkel muss das Muster der Geraden das gedrehte Muster von g sein: Zahlen vertauscht und eine Richtung umgedreht. ${acuteAngle(c.d, d) >= 70 ? "Der Winkel sieht nur fast wie ein rechter aus." : "Der Winkel ist deutlich kleiner als ein rechter."}`];
    };
    const showItems = [...highlight(placed.items, [correct], { color: "coral" }), ...rightAngleAt(g.p, d, cands[0].p, n)];
    const worked: WorkedLine[] = P
      ? [
        wl("Zwei Bedingungen", "Die gesuchte Gerade muss zwei Bedingungen erfüllen: Sie ist **senkrecht zu g** und geht **durch P**."),
        wl("Senkrechte Richtung", turnRule),
        wl("Mit dem Geodreieck", "Auf Papier zeichnest du die Senkrechte mit dem Geodreieck: Lege die Mittellinie auf g und schiebe das Lineal, bis die Kante genau durch P geht. Hier in der App prüfst du, welche Gerade passt."),
        wl("Passende Geraden finden", `Senkrecht zu g sind die Geraden ${placed.names.filter((_, k) => isPerp(cands[k].d, d)).sort().join(" und ")}. Durch P gehen die Geraden ${placed.names.filter((_, k) => eqPt(cands[k].p, P!)).sort().join(", ")}.`),
        wl("Gerade auswählen", `Beide Bedingungen erfüllt nur **Gerade ${correct}**.`, [fig(W, H, showItems)]),
      ]
      : [
        wl("Senkrechte erkennen", "Eine Senkrechte zu g kreuzt g im **rechten Winkel**."),
        wl("Senkrechte Richtung", turnRule),
        wl("Mit dem Geodreieck", "Auf Papier zeichnest du die Senkrechte mit dem Geodreieck: Lege die Mittellinie auf g und ziehe entlang der Kante – dann steht die neue Gerade senkrecht auf g. Hier in der App prüfst du, welche Gerade passt."),
        wl("Muster prüfen", "Prüfe jede Gerade: " + placed.names.map((x, k) => `${x} geht ${pattern(cands[k].d)}`).sort().join(" · ") + "."),
        wl("Gerade auswählen", `Nur **Gerade ${correct}** hat das passende Muster und bildet mit g einen rechten Winkel.`, [fig(W, H, showItems)]),
      ];
    return {
      intro: [fig(W, H, placed.items)],
      steps: [withWorked(step(
        P ? "Welche Gerade ist die Senkrechte zu g durch den Punkt P?" : "Welche Gerade ist senkrecht zu g?",
        [withOptFn({ t: "choice", options: placed.names.map((x) => `Gerade ${x}`).sort(), answer: [] }, candWhy)],
        level === 3 ? `g geht ${pattern(d)}. Wie vertauschst du beim Drehen des Musters die beiden Zahlen?` : P ? `g verläuft ${gAxis || pattern(d)}. Welche Gerade kreuzt g im rechten Winkel und geht durch P?` : `g verläuft ${gAxis}. Welche Gerade hat das umgekehrte Muster (${axisWord(n)})?`,
        `Gerade ${correct} ist senkrecht zu g (${pattern(n)})${P ? " und geht durch P" : ""}. ${wrongInfo}`,
      ), worked)].map((s) => fixChoice(s, `Gerade ${correct}`)),
    };
  }
  throw new Error("senkrechtZeichnen");
}

function parallelZeichnen(level: Level, rng: Rng): Draft {
  const W = 18, H = 14;
  for (let attempt = 0; attempt < 400; attempt++) {
    const slanted = level === 3 && rng() < 0.5;
    if (level === 1 || slanted) {
      const d: Pt = slanted ? pick(rng, [[1, 1], [1, -1], [2, 1], [1, 2], [2, -1]]) : pick(rng, [[1, 0], [0, 1]]);
      const n = primitive(perp(d));
      const g: GLine = { p: [randInt(rng, 6, W - 6), randInt(rng, 5, H - 5)], d, name: "g" };
      const P = add(add(g.p, mul(n, randInt(rng, 2, 4) * pick(rng, [1, -1]))), mul(d, randInt(rng, -2, 2)));
      if (P[0] < 2 || P[0] > W - 2 || P[1] < 2 || P[1] > H - 2) continue;
      const other = add(P, mul(n, pick(rng, [-1, 1]) * (len2(n) > 1 ? 1 : 2)));
      const cands: Candidate[] = [
        { p: P, d, ok: true, why: "" },
        { p: other, d, ok: false, why: "parallel zu g, geht aber nicht durch P" },
        { p: P, d: nearMiss(rng, n, d), ok: false, why: "geht durch P, ist aber nicht parallel zu g" },
        { p: P, d: n, ok: false, why: "geht durch P, ist aber senkrecht zu g" },
      ];
      const placed = candidatesFigure(rng, g, [pt(P, "P")], cands, W, H);
      if (!placed) continue;
      const correct = placed.names[0];
      const N = (k: number) => placed.names[k];
      const ms: OptWhy[] = [
        [`Gerade ${N(1)}`, `Gerade ${N(1)} geht nicht durch P.`, `Gerade ${N(1)} hat zwar dieselbe Richtung wie g, sie ist also parallel zu g. Gesucht ist aber die Parallele, die genau durch den Punkt P geht. Prüfe bei jeder Geraden auch, ob sie durch P läuft.`],
        [`Gerade ${N(2)}`, `Gerade ${N(2)} ist nicht parallel zu g.`, `Gerade ${N(2)} geht ${pattern(cands[2].d)}, g geht ${pattern(d)}. Die Muster sind verschieden, also auch die Richtungen. Verlängert man die beiden Geraden, schneiden sie sich irgendwann – Parallelen tun das nie.`],
        [`Gerade ${N(3)}`, `Gerade ${N(3)} ist senkrecht zu g.`, `Gerade ${N(3)} kreuzt g im rechten Winkel. Du hast senkrecht und parallel verwechselt: Parallele Geraden kreuzen sich nie und haben überall denselben Abstand.`],
      ];
      const showItems = highlight(placed.items, [correct], { color: "coral", parallel: 1 }).map((it) => (it.k === "segment" && it.color === "accent" ? { ...it, parallel: 1 as const } : it));
      return {
        intro: [fig(W, H, placed.items)],
        steps: [withWorked(step(
          "Welche Gerade ist die Parallele zu g durch den Punkt P?",
          [withOpt({ t: "choice", options: placed.names.map((x) => `Gerade ${x}`).sort(), answer: [] }, ms)],
          slanted ? `g geht ${pattern(d)}. Eine Parallele hat genau dasselbe Kästchenmuster.` : `g verläuft ${pattern(d)}. Welche Gerade hat dasselbe Muster und geht durch P?`,
          `Gerade ${correct} hat dieselbe Richtung wie g (${pattern(d)}) und geht durch P. ` + cands.slice(1).map((c, i) => `${placed.names[i + 1]}: ${c.why}`).join(" · "),
        ), [
          wl("Zwei Bedingungen", "Die gesuchte Gerade muss zwei Bedingungen erfüllen: Sie ist **parallel zu g** und geht **durch P**."),
          wl("Parallele Richtung", `Parallel heißt: dieselbe Richtung, also dasselbe Kästchenmuster wie g. g geht ${pattern(d)}.`),
          wl("Mit dem Geodreieck", "Auf Papier zeichnest du die Parallele mit dem Geodreieck: Setze die Kante an g an und schiebe das Lineal bis zu P – oder nutze dieselbe Kästchenrichtung. Hier in der App prüfst du, welche Gerade passt."),
          wl("Passende Geraden finden", `Dieses Muster haben die Geraden ${[N(0), N(1)].sort().join(" und ")}. Durch P geht aber nur eine davon.`),
          wl("Gerade auswählen", `Beide Bedingungen erfüllt **Gerade ${correct}**.`, [fig(W, H, showItems)]),
        ])].map((s) => fixChoice(s, `Gerade ${correct}`)),
      };
    }
    // Abstand vorgegeben (g waagerecht oder senkrecht): 1 Kästchen = 5 mm
    const vertical = rng() < 0.4;
    const d: Pt = vertical ? [0, 1] : [1, 0];
    const n: Pt = vertical ? [1, 0] : [0, 1];
    const span = vertical ? W : H;
    const gPos = randInt(rng, 5, span - 5);
    const kTarget = level === 2 ? pick(rng, [2, 4]) : pick(rng, [1, 3, 5]);
    const available = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6].filter((k) => gPos + k >= 1 && gPos + k <= span - 1);
    const right = available.filter((k) => Math.abs(k) === kTarget);
    if (right.length === 0) continue;
    const chosenRight = right.length === 2 && rng() < 0.6 ? right : [pick(rng, right)];
    const wrongPool = available.filter((k) => Math.abs(k) !== kTarget);
    const halfWrong = wrongPool.filter((k) => Math.abs(k) === kTarget / 2 || Math.abs(k) === kTarget * 2 || Math.abs(k) === kTarget + 1 || Math.abs(k) === kTarget - 1);
    const wrong = sample(rng, halfWrong.length >= 2 ? halfWrong : wrongPool, 4 - chosenRight.length);
    if (wrong.length + chosenRight.length < 4) continue;
    const gLine: GLine = { p: vertical ? [gPos, 3] : [3, gPos], d, name: "g" };
    const cands: Candidate[] = [...chosenRight.map((k) => ({ p: add(gLine.p, mul(n, k)), d, ok: true, why: "" })), ...wrong.map((k) => ({ p: add(gLine.p, mul(n, k)), d, ok: false, why: `${Math.abs(k)} Kästchen` }))];
    const placed = candidatesFigure(rng, gLine, [], cands, W, H);
    if (!placed) continue;
    const mm = kTarget * 5;
    const distText = mm % 10 === 0 ? `${mm / 10} cm` : `${cm(mm)} cm`;
    const distRetry = `${distText} sind ${mm} mm, ein Kästchen ist 5 mm breit. Wie viele Kästchen sind das?`;
    const correct = placed.names.slice(0, chosenRight.length).map((x) => `Gerade ${x}`);
    const options = placed.names.map((x) => `Gerade ${x}`);
    const allK = [...chosenRight, ...wrong];
    const ms: OptWhy[] = wrong.map((k, i) => {
      const x = placed.names[chosenRight.length + i];
      const a = Math.abs(k);
      const msg = a === kTarget + 1 ? `Gerade ${x} ist zu weit weg.` : a === kTarget - 1 ? `Gerade ${x} ist zu nah an g.` : `Gerade ${x} hat einen anderen Abstand.`;
      const extraWhy = a === kTarget + 1 ? " Zähle die Kästchen zwischen den Linien, nicht die Gitterlinien." : a * 10 === mm ? " Ein Kästchen ist nicht 1 cm breit, sondern nur halb so breit." : "";
      return [`Gerade ${x}`, msg, `Zähle von g aus quer zu g die Kästchen bis Gerade ${x}: ${a === 1 ? "Es ist 1 Kästchen" : `Es sind ${a} Kästchen`}. Ein Kästchen ist 5 mm breit, also hat ${x} von g den Abstand ${a * 5} mm. Vergleiche das mit ${distText}.${extraWhy}`];
    });
    const showItems = highlight(placed.items, correct.map((c) => c.replace("Gerade ", "")), { color: "coral" });
    return {
      intro: [text("Ein Kästchen ist 5 mm breit."), fig(W, H, placed.items)],
      steps: [withWorked({ ...step(
        `Welche Geraden sind parallel zu g und haben von g den Abstand ${distText}? Wähle alle aus.`,
        [withMissing(withOpt(multiChoice(rng, correct, options), ms), (o) => [`${o} gehört auch dazu.`, `Parallelen mit diesem Abstand gibt es auf beiden Seiten von g. Zähle auch auf der anderen Seite von g die Kästchen bis zu ${o}.`])],
        `Wie viele Kästchen sind ${distText}? Denk auch an die andere Seite von g.`,
        `${distText} = ${mm} mm = ${kTarget} Kästchen. Richtig: ${correct.join(" und ")}.` + (chosenRight.length === 2 ? " Auf jeder Seite von g gibt es eine solche Parallele." : ""),
      ), hintRetry: distRetry }, [
        wl("Abstand umrechnen", `Rechne den Abstand in Kästchen um: ${distText} = ${mm} mm. Ein Kästchen ist 5 mm breit, also sind das ${mm} : 5 = ${kTarget} Kästchen.`),
        wl("Mit dem Geodreieck", "Auf Papier zeichnest du die Parallele mit dem Geodreieck: Setze es im rechten Winkel an g an, markiere den Abstand auf beiden Seiten und ziehe die Parallelen. Hier in der App prüfst du, welche Geraden passen."),
        wl("Abstand messen", "Den Abstand misst du auf dem kürzesten Weg: quer zu g, entlang einer Gitterlinie. Zähle die Kästchen, nicht die Linien."),
        wl("Abstände bestimmen", "Abstände zu g: " + placed.names.map((x, k) => `${x}: ${Math.abs(allK[k])} Kästchen`).sort().join(" · ") + "."),
        wl("Geraden auswählen", `Genau ${kTarget} Kästchen: **${correct.join("** und **")}**.` + (chosenRight.length === 2 ? " Auf jeder Seite von g liegt eine solche Parallele." : ""), [fig(W, H, showItems)]),
      ])],
    };
  }
  throw new Error("parallelZeichnen");
}

// geo-abstand-bestimmen --------------------------------------------------------

function abstandBestimmen(level: Level, rng: Rng): Draft {
  const W = 18, H = 12;
  if (level === 1) {
    for (let attempt = 0; attempt < 400; attempt++) {
      const d: Pt = pick(rng, [[1, 0], [0, 1], [1, 1], [1, -1]]);
      const n = primitive(perp(d));
      const g: GLine = { p: [randInt(rng, 6, W - 6), randInt(rng, 4, H - 4)], d, name: "g" };
      const foot = add(g.p, mul(d, randInt(rng, -1, 1)));
      const P = add(foot, mul(n, randInt(rng, len2(n) > 1 ? 2 : 3, len2(n) > 1 ? 3 : 6) * pick(rng, [1, -1])));
      if (P[0] < 1.5 || P[0] > W - 1.5 || P[1] < 1.5 || P[1] > H - 1.5) continue;
      const offs = sample(rng, [-5, -4, -3, -2, 2, 3, 4, 5], 3);
      const ends = [foot, ...offs.map((k) => add(foot, mul(d, len2(d) > 1 ? Math.round(k / 1.5) || 1 : k)))];
      if (new Set(ends.map((e) => e.join(","))).size !== 4) continue;
      if (!ends.every((e) => e[0] >= 1 && e[0] <= W - 1 && e[1] >= 1 && e[1] <= H - 1)) continue;
      const order = shuffle(rng, [0, 1, 2, 3]);
      const taken: Pt[] = [P];
      const gi = lineWithLabel(g.p, g.d, W, H, "g", taken, { color: "accent" });
      if (!gi) continue;
      const items: FigureItem[] = [...gi];
      const names: string[] = [];
      let ok = true;
      order.forEach((idx, k) => {
        const e = ends[idx];
        const along = add(P, mul(sub(e, P), 0.62));
        const nn = perp(sub(e, P));
        const spot = add(along, mul(nn, 0.55 / Math.sqrt(len2(nn))));
        if (taken.some((t) => len2(sub(t, spot)) < 1.2)) ok = false;
        taken.push(spot);
        items.push(seg(P, e), txt(spot, LOWER[k]));
        names[idx] = LOWER[k];
      });
      if (!ok) continue;
      items.push(pt(P, "P"));
      const ms: OptWhy[] = [1, 2, 3].map((idx) => [`Strecke ${names[idx]}`, `Strecke ${names[idx]} trifft g schräg.`,
        `Der Abstand ist die kürzeste Verbindung von P zu g. Strecke ${names[idx]} trifft g schräg und ist deshalb länger als nötig. Die kürzeste Verbindung trifft g im rechten Winkel – suche die Strecke, die mit g einen rechten Winkel bildet.`]);
      const showItems = [...highlight(items, [names[0]], { color: "coral" }), { k: "right-angle" as const, at: rp(foot), a: rp(add(foot, mul(d, 1 / Math.sqrt(len2(d))))), b: rp(add(foot, mul(sub(P, foot), 1 / Math.sqrt(len2(sub(P, foot)))))) }];
      return {
        intro: [fig(W, H, items)],
        steps: [withWorked(step(
          "Welche Strecke gibt den Abstand des Punktes P von der Geraden g an?",
          [withOpt({ t: "choice", options: names.map((x) => `Strecke ${x}`).sort(), answer: [] }, ms)],
          `Prüfe bei jeder Strecke von P nach g, ob sie g im rechten Winkel trifft.`,
          `Strecke ${names[0]} steht senkrecht auf g – sie ist die kürzeste Verbindung von P zu g.`,
        ), [
          wl("Abstand erklärt", "Der Abstand eines Punktes von einer Geraden ist die **kürzeste** Verbindung zwischen ihnen."),
          wl("Rechter Winkel", "Die kürzeste Verbindung trifft die Gerade im **rechten Winkel**. Jede schräge Verbindung ist länger."),
          wl("Lage der Strecken", axisWord(d) ? `g verläuft ${axisWord(d)}, die Strecke ${names[0]} verläuft ${axisWord(n)} – quer zu g. Das ist ein rechter Winkel.` : `g geht ${pattern(d)}. Die Strecke ${names[0]} geht in Richtung ${pattern(n)} – das ist das gedrehte Muster, sie steht senkrecht auf g.`),
          wl("Strecke auswählen", `Also gibt **Strecke ${names[0]}** den Abstand an.`, [fig(W, H, showItems)]),
        ])].map((s) => fixChoice(s, `Strecke ${names[0]}`)),
      };
    }
  }
  if (level === 2) {
    for (;;) {
      const vertical = rng() < 0.4;
      const span = vertical ? W : H;
      const k = randInt(rng, 2, vertical ? 9 : 7);
      const gPos = randInt(rng, 1, span - 1 - k);
      const twoLines = rng() < 0.4;
      const flip = rng() < 0.5;
      const gAt = flip ? gPos + k : gPos;
      const other = flip ? gPos : gPos + k;
      const d: Pt = vertical ? [0, 1] : [1, 0];
      const lineP = (pos: number): Pt => (vertical ? [pos, 2] : [2, pos]);
      const taken: Pt[] = [];
      const gi = lineWithLabel(lineP(gAt), d, W, H, "g", taken);
      if (!gi) continue;
      const items: FigureItem[] = [...gi];
      let what: string;
      if (twoLines) {
        const hi = lineWithLabel(lineP(other), d, W, H, "h", taken);
        if (!hi) continue;
        items.push(...hi);
        what = "der zueinander parallelen Geraden g und h";
      } else {
        const along = randInt(rng, 3, (vertical ? H : W) - 3);
        const P: Pt = vertical ? [other, along] : [along, other];
        items.push(pt(P, "P"));
        what = "des Punktes P von der Geraden g";
      }
      const target = twoLines ? "h" : "P";
      const kMist = [
        mk(k + 1, "Zähle die Kästchen zwischen den Linien, nicht die Gitterlinien.", `Du hast wohl die Gitterlinien gezählt – auch die Linie, auf der g liegt. So kommt zu viel heraus. Zähle die Kästchen (die Zwischenräume) von g bis ${target}.`),
        mk(k - 1, "Zähle genau: Wie viele Kästchen liegen dazwischen?", `Vielleicht hast du nur die Gitterlinien zwischen g und ${target} gezählt. Zähle die Kästchen (Zwischenräume) einzeln, am besten mit dem Finger.`),
        mk(k * 5, "Hier sind Kästchen gefragt, noch nicht mm.", `Du hast schon in Millimeter umgerechnet. Im ersten Feld ist die Anzahl der Kästchen gefragt. Die Millimeter kommen ins zweite Feld.`),
        ...(k % 2 === 0 ? [mk(k / 2, "Das sind Zentimeter, keine Kästchen.", `Du hast in Zentimeter umgerechnet. Im ersten Feld ist die Anzahl der Kästchen gefragt – zähle sie einfach von g bis ${target}.`)] : []),
      ];
      const mmMist = [
        mk(k * 10, "Ein Kästchen ist 5 mm breit, nicht 1 cm.", `Du hast mit einem Zentimeter pro Kästchen gerechnet. Auf dem Karopapier ist ein Kästchen aber nur einen halben Zentimeter breit: zwei Kästchen sind ein Zentimeter. Rechne die Kästchen mit 5 mm pro Kästchen um.`),
        mk(k, "Rechne die Kästchen in mm um: 1 Kästchen = 5 mm.", `Du hast die Anzahl der Kästchen noch einmal eingetragen. Gefragt ist die Länge in Millimetern. Jedes Kästchen ist 5 mm breit – nimm die Kästchen mal 5.`),
        mk((k + 1) * 5, "Gitterlinien statt Kästchen gezählt?", `Zähle die Kästchen zwischen g und ${target} noch einmal – nicht die Gitterlinien – und rechne dann um.`),
        mk((k - 1) * 5, "Zähle die Kästchen noch einmal.", `Deine Millimeter passen nicht zu den Kästchen zwischen g und ${target}. Zähle die Kästchen zwischen g und ${target} noch einmal genau und rechne dann um.`),
        ...(k % 2 === 0 ? [mk(k / 2, "Das sind Zentimeter, keine Millimeter.", `Du hast die Länge in Zentimetern angegeben. Hinter dem Feld steht aber mm. Ein Zentimeter hat zehn Millimeter.`)] : []),
      ];
      const alongM = Math.round((vertical ? H : W) / 2);
      const footP: Pt = vertical ? [gAt, alongM] : [alongM, gAt];
      const otherP: Pt = vertical ? [other, alongM] : [alongM, other];
      const Pp = !twoLines ? (items[items.length - 1] as { at: Pt }).at : null;
      const measFrom = Pp ? Pp : otherP;
      const measFoot: Pt = Pp ? (vertical ? [gAt, Pp[1]] : [Pp[0], gAt]) : footP;
      const showItems: FigureItem[] = [...items, seg(measFrom, measFoot, { color: "coral" }), { k: "right-angle", at: rp(measFoot), a: rp(add(measFoot, d)), b: rp(add(measFoot, mul(sub(measFrom, measFoot), 1 / k))) }];
      return {
        intro: [text("Ein Kästchen ist 5 mm breit."), fig(W, H, items)],
        steps: [withWorked(step(
          `Bestimme den Abstand ${what}.`,
          [text("Abstand: ", num(k, { unit: "Kästchen", mistakes: kMist }), " = ", num(k * 5, { unit: "mm", mistakes: mmMist }))],
          `Zähle die Kästchen von g bis ${target} auf dem kürzesten Weg, also quer zu g.`,
          `${k} Kästchen · 5 mm = ${k * 5} mm` + (k % 2 === 0 ? ` = ${k / 2} cm` : ` = ${cm(k * 5)} cm`),
        ), [
          wl("Abstand messen", `Den Abstand misst du auf dem kürzesten Weg: senkrecht zu g, also quer zu g entlang einer Gitterlinie.`),
          wl("Kästchen zählen", `Zähle die Kästchen (nicht die Linien) von g bis ${twoLines ? "zur Geraden h" : "zum Punkt P"}: **${k} Kästchen**.`, [fig(W, H, showItems)]),
          wl("In mm umrechnen", `Ein Kästchen ist 5 mm breit: ${k} · 5 mm = **${k * 5} mm**` + (k % 2 === 0 ? ` (= ${k / 2} cm).` : ` (= ${cm(k * 5)} cm).`)),
        ])],
      };
    }
  }
  // Stufe 3: alle Punkte mit gleichem Abstand
  for (;;) {
    const vertical = rng() < 0.4;
    const span = vertical ? W : H;
    const gPos = randInt(rng, 5, span - 5);
    const k = randInt(rng, 2, Math.min(4, gPos - 1, span - 1 - gPos));
    if (k < 2) continue;
    const names = pointNames(rng, 6);
    const dists = shuffle(rng, [k, -k, pick(rng, [k, -k]), k + 1, -(k - 1), pick(rng, [k + 2, -(k + 1), k - 1])]).slice(0, 6);
    if (dists.some((v) => gPos + v < 1 || gPos + v > span - 1 || v === 0)) continue;
    const alongs = sample(rng, Array.from({ length: (vertical ? H : W) - 3 }, (_, i) => i + 2).filter((v) => v % 2 === 0), 6);
    if (alongs.length < 6) continue;
    const pts: Pt[] = dists.map((v, i) => (vertical ? [gPos + v, alongs[i]] : [alongs[i], gPos + v]));
    const taken: Pt[] = [...pts];
    const gi = lineWithLabel(vertical ? [gPos, 2] : [2, gPos], vertical ? [0, 1] : [1, 0], W, H, "g", taken);
    if (!gi) continue;
    const correct = names.filter((_, i) => Math.abs(dists[i]) === k);
    const mm = k * 5;
    const kRetry = `${cm(mm)} cm = ${mm} mm. Ein Kästchen ist 5 mm breit.`;
    const ptWhy = (o: string): [string, string] | null => {
      const i = names.indexOf(o.replace("Punkt ", ""));
      const a = Math.abs(dists[i]);
      return [`Punkt ${names[i]} hat einen anderen Abstand.`, `Zähle von ${names[i]} aus quer zu g die Kästchen bis g: ${a === 1 ? "Es ist 1 Kästchen" : `Es sind ${a} Kästchen`}. Ein Kästchen ist 5 mm breit, also hat ${names[i]} von g den Abstand ${a * 5} mm. Vergleiche das mit ${cm(mm)} cm.` + (a === k + 1 ? " Zähle die Kästchen, nicht die Gitterlinien." : a * 10 === mm ? " Ein Kästchen ist nicht 1 cm breit, sondern nur halb so breit." : "")];
    };
    const paraItems = (): FigureItem[] => {
      const out: FigureItem[] = [...gi, ...pts.map((p, i) => pt(p, names[i]))];
      for (const sg of [1, -1]) {
        const pos = gPos + sg * k;
        out.push(seg(vertical ? [pos, 0.5] : [0.5, pos], vertical ? [pos, H - 0.5] : [W - 0.5, pos], { dashed: true, color: "coral" }));
      }
      return out;
    };
    const lineWord = vertical ? "links und rechts von g" : "oberhalb und unterhalb von g";
    // Schritt 2: richtige Antwort und Ablenker aus Pools ziehen (Länge und Bauart wechseln)
    const rightAns = pick(rng, [
      "auf zwei Parallelen zu g, je eine auf jeder Seite",
      `auf zwei Parallelen zu g, ${lineWord}`,
      "auf zwei Geraden, die überall gleich weit von g entfernt sind",
      "auf zwei Parallelen zu g, eine auf jeder Seite",
    ]);
    const wrongPool: OptWhy[] = [
      ["auf einer Parallelen zu g, nur auf einer Seite von g", "Denk an beide Seiten von g.", `Du hast nur an eine Seite von g gedacht. Schau dir die Punkte aus der ersten Aufgabe an: Liegen alle Punkte mit dem richtigen Abstand auf derselben Seite von g?`],
      ["auf einer Senkrechten zu g, die durch g geht", "Auf einer Senkrechten ändert sich der Abstand.", `Wenn du auf einer Senkrechten zu g entlanggehst, kommst du g immer näher oder entfernst dich von g. Der Abstand bleibt also nicht gleich. Gesucht ist eine Linie, auf der der Abstand zu g überall gleich ist.`],
      ["auf einer Geraden, die g in einem Punkt schneidet", "Am Schnittpunkt ist der Abstand 0.", `Eine Gerade, die g schneidet, trifft g im Schnittpunkt – dort ist der Abstand 0. Je weiter man sich vom Schnittpunkt entfernt, desto größer wird er. Gleich bleibt der Abstand nur auf einer Linie, die g nie näher kommt.`],
      ["nur auf g selbst, denn dort beginnt der Abstand", "Auf g ist der Abstand 0.", `Punkte auf g haben von g den Abstand 0. Gesucht sind Punkte, die ${cm(mm)} cm von g entfernt sind, also neben g liegen.`],
      ["auf zwei Senkrechten zu g, je eine auf jeder Seite", "Senkrechte ändern den Abstand.", `Auf einer Senkrechten zu g wächst oder sinkt der Abstand zu g mit jedem Schritt. Gleich bleibt er nur auf einer Linie, die überall gleich weit von g entfernt ist.`],
      ["auf zwei Parallelen zu g, beide auf derselben Seite von g", "Die Parallelen liegen auf verschiedenen Seiten.", `Der Abstand wird von g aus zu jeder Seite gemessen. Auf derselben Seite gibt es zu einem festen Abstand nur eine Parallele; die zweite liegt auf der anderen Seite von g.`],
      ["auf zwei Geraden, die sich in einem Punkt von g schneiden", "Sich schneidende Geraden ändern den Abstand.", `Zwei Geraden, die g schneiden, kommen g im Schnittpunkt beliebig nahe. Der Abstand ist dann nicht überall gleich groß.`],
    ];
    const wrongPick = shuffle(rng, wrongPool).slice(0, 3);
    return {
      intro: [text("Ein Kästchen ist 5 mm breit."), fig(W, H, [...gi, ...pts.map((p, i) => pt(p, names[i]))])],
      steps: [
        withWorked({ ...step(
          `Welche Punkte haben von der Geraden g den Abstand ${cm(mm)} cm? Wähle alle aus.`,
          [withMissing(withOptFn(multiChoice(rng, correct.map((x) => `Punkt ${x}`), names.map((x) => `Punkt ${x}`)), ptWhy), (o) => [`${o} gehört auch dazu.`, `Punkte mit diesem Abstand gibt es auf beiden Seiten von g. Zähle auch bei ${o} quer zu g die Kästchen bis g.`])],
          `Wie viele Kästchen ergeben ${cm(mm)} cm, wenn ein Kästchen 5 mm breit ist? Suche sie auf beiden Seiten von g.`,
          `${cm(mm)} cm = ${k} Kästchen. Richtig: ${correct.join(", ")}.`,
        ), hintRetry: kRetry }, [
          wl("Abstand umrechnen", `Rechne um: ${cm(mm)} cm = ${mm} mm. Ein Kästchen ist 5 mm breit, also sind das ${mm} : 5 = ${k} Kästchen.`),
          wl("Abstände bestimmen", "Zähle bei jedem Punkt die Kästchen quer zu g bis g – auf beiden Seiten von g: " + names.map((x, i) => `${x}: ${Math.abs(dists[i])}`).join(" · ") + "."),
          wl("Punkte auswählen", `Genau ${k} Kästchen haben: **${correct.join(", ")}**. Sie liegen alle auf den gestrichelten Linien.`, [fig(W, H, paraItems())]),
        ]),
        withWorked(step(
          `Wo liegen alle Punkte, die von g den Abstand ${cm(mm)} cm haben?`,
          [withOpt(choice(rng, rightAns, wrongPick.map((w) => w[0])), wrongPick.map((w) => [w[0], w[1], w[2]] as OptWhy))],
          `Verbinde in Gedanken mehrere Punkte mit dem Abstand ${cm(mm)} cm: Welche Linie entsteht?`,
          "Alle Punkte mit gleichem Abstand zu g liegen auf zwei Parallelen zu g – oberhalb und unterhalb (bzw. links und rechts).",
        ), [
          wl("Punkte sammeln", `Setze in Gedanken ganz viele Punkte, die ${k} Kästchen von g entfernt sind. Auf einer Seite von g liegen sie alle auf einer Linie, die überall gleich weit von g entfernt ist – einer **Parallelen** zu g.`),
          wl("Andere Seite", `Auf der anderen Seite von g geht das genauso: Dort entsteht eine zweite Parallele.`),
          wl("Zwei Parallelen", `Also liegen alle diese Punkte **auf zwei Parallelen zu g**, ${lineWord}.`, [fig(W, H, paraItems())]),
        ]),
      ],
    };
  }
}

// geo-lagebeziehungen-folgern ------------------------------------------------

const LINE_LETTERS = ["a", "b", "c", "d", "f", "g", "h", "k"];

/** Skizze: waagerechte und senkrechte Geraden mit Namen (für Lösungswege), optional rechte Winkel an den Kreuzungen */
function sketchLines(horiz: string[], vert: string[], marks = true): Content {
  const W = Math.max(10, 3 * vert.length + 5), H = Math.max(7, 2 * horiz.length + 4);
  const items: FigureItem[] = [];
  const ys = horiz.map((_, i) => H - 2 - i * 2), xs = vert.map((_, i) => 3 + i * 3);
  horiz.forEach((n, i) => items.push(seg([1, ys[i]], [W - 2, ys[i]], { color: i === 0 ? "accent" : undefined }), txt([W - 1.2, ys[i]], n)));
  vert.forEach((n, i) => items.push(seg([xs[i], 1.5], [xs[i], H - 0.5]), txt([xs[i], 0.8], n)));
  if (marks && horiz.length) for (const x of xs) items.push({ k: "right-angle", at: [x, ys[0]], a: [x + 1, ys[0]], b: [x, ys[0] - 1] });
  return fig(W, H, items, false);
}

function lagebeziehungen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const [x, y, z] = sample(rng, LINE_LETTERS, 3);
    const t = pick(rng, [0, 0, 1, 2]);
    const given = [`${x} ⊥ ${z} und ${y} ⊥ ${z}`, `${x} || ${z} und ${y} || ${z}`, `${x} || ${z} und ${y} ⊥ ${z}`][t];
    const ans = [`${x} || ${y}`, `${x} || ${y}`, `${x} ⊥ ${y}`][t];
    const expl = [
      `${x} und ${y} stehen beide senkrecht auf ${z}. Sie haben also dieselbe Richtung: ${x} || ${y}.`,
      `${x} und ${y} haben beide die Richtung von ${z}: ${x} || ${y}.`,
      `${x} hat dieselbe Richtung wie ${z}. ${y} steht senkrecht auf ${z}, also auch auf ${x}: ${x} ⊥ ${y}.`,
    ][t];
    const sketchText = [
      `${x} ⊥ ${z}: ${x} verläuft von oben nach unten. ${y} ⊥ ${z}: Auch ${y} verläuft von oben nach unten.`,
      `${x} || ${z}: ${x} verläuft auch waagerecht. ${y} || ${z}: Auch ${y} verläuft waagerecht.`,
      `${x} || ${z}: ${x} verläuft auch waagerecht. ${y} ⊥ ${z}: ${y} verläuft von oben nach unten.`,
    ][t];
    const sketch = t === 0 ? sketchLines([z], [x, y]) : t === 1 ? sketchLines([z, x, y], [], false) : sketchLines([z, x], [y]);
    const drawIt = `Zeichne ${z} als waagerechte Linie und dann ${x} und ${y} genau so, wie es in den Angaben steht.`;
    const ms: OptWhy[] = [
      [`${x} || ${y}`, `${y} ⊥ ${z} bedeutet: ${y} kreuzt ${z} im rechten Winkel.`, `${drawIt} ${x} verläuft wie ${z}, ${y} steht senkrecht auf ${z}. Können ${x} und ${y} da dieselbe Richtung haben?`],
      [`${x} ⊥ ${y}`, t === 0 ? "Zwei Senkrechte zur selben Geraden – mach eine Skizze." : "Parallele Geraden haben dieselbe Richtung.",
        t === 0 ? `Du hast wohl gedacht: senkrecht und senkrecht ergibt wieder senkrecht. ${drawIt} ${x} und ${y} stehen beide senkrecht auf ${z} – bilden sie dann miteinander einen rechten Winkel?`
          : `${drawIt} ${x} und ${y} haben beide dieselbe Richtung wie ${z}. Können sie sich da im rechten Winkel kreuzen?`],
      ["Das kann man nicht wissen.", "Die Angaben reichen aus.", `Die Angaben legen die Richtungen von ${x} und ${y} fest. ${drawIt} Wie ${x} und ${y} zueinander liegen, ist dann immer gleich – egal, an welcher Stelle du sie zeichnest.`],
    ];
    const firstStep = withWorked(step(
      `Wie liegen ${x} und ${y} zueinander?`,
      [withOpt(choice(rng, ans, [`${x} || ${y}`, `${x} ⊥ ${y}`, "Das kann man nicht wissen."]), ms)],
      `Beginne die Skizze mit ${z}: Wie verlaufen ${x} und ${y} dazu?`,
      expl,
    ), [
      wl("Skizze beginnen", `Mach eine Skizze. Zeichne zuerst ${z} als waagerechte Linie.`),
      wl("Angaben einzeichnen", sketchText, [sketch]),
      wl("Lage ablesen", t === 2 ? `${x} ist waagerecht, ${y} verläuft von oben nach unten: Sie bilden einen rechten Winkel.` : `${x} und ${y} haben dieselbe Richtung. Sie schneiden sich nie.`),
      wl("Antwort festhalten", `Also: **${ans}**.`),
    ]);
    firstStep.hintShow = [sketch];
    return {
      intro: [text(`Für die Geraden ${x}, ${y} und ${z} gilt: ${given}.`)],
      steps: [firstStep],
    };
  }
  if (level === 2) {
    for (;;) {
      const names = sample(rng, LINE_LETTERS, 4).sort();
      const cls = names.map(() => (rng() < 0.5 ? 0 : 1));
      if (cls.every((c) => c === cls[0])) continue;
      // Spannbaum: zufällige Reihenfolge, jede neue Gerade an eine bekannte gebunden
      const order = shuffle(rng, [0, 1, 2, 3]);
      const given: [number, number][] = [];
      for (let i = 1; i < 4; i++) given.push([order[randInt(rng, 0, i - 1)], order[i]]);
      const all: [number, number][] = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]];
      const asked = all.filter(([i, j]) => !given.some(([a, b]) => (a === i && b === j) || (a === j && b === i)));
      const rel = (i: number, j: number) => (cls[i] === cls[j] ? "||" : "⊥");
      const q = sample(rng, asked, 2);
      // Weg von i nach j im Baum der Angaben
      const path = (i: number, j: number): [number, number][] => {
        const prev = new Map<number, [number, number]>();
        const seen = new Set([i]);
        const queue = [i];
        while (queue.length) {
          const c = queue.shift()!;
          for (const [a, b] of given) for (const [u, v] of [[a, b], [b, a]]) if (u === c && !seen.has(v)) { seen.add(v); prev.set(v, [u, v]); queue.push(v); }
        }
        const out: [number, number][] = [];
        for (let c = j; c !== i; c = prev.get(c)![0]) out.unshift(prev.get(c)!);
        return out;
      };
      const horizCls = cls[order[0]];
      const dirOf = (i: number) => (cls[i] === horizCls ? "waagerecht" : "von oben nach unten");
      const selFor = (i: number, j: number): SelectGap => {
        const steps = path(i, j).map(([u, v]) => `${names[u]} ${rel(u, v)} ${names[v]}`);
        const wrongOpt = rel(i, j) === "||" ? "⊥" : "||";
        return selM(["||", "⊥"], rel(i, j) === "||" ? 0 : 1, [[wrongOpt, `Prüfe den Weg von ${names[i]} nach ${names[j]} noch einmal.`,
          `Gehe die Angaben von ${names[i]} bis ${names[j]} nacheinander durch: ${steps.join(", dann ")}. Bei jedem „⊥“ dreht sich die Richtung um einen rechten Winkel, bei jedem „||“ bleibt sie gleich. Zweimal drehen ergibt wieder die alte Richtung. Zähle, wie oft du drehst.`]]);
      };
      const sketch = sketchLines(names.filter((_, i) => cls[i] === horizCls), names.filter((_, i) => cls[i] !== horizCls));
      const worked: WorkedLine[] = [
        wl("Skizze beginnen", `Mach eine Skizze. Zeichne zuerst ${names[order[0]]} waagerecht.`),
        ...given.map(([a, b]) => wl("Angaben einzeichnen", `${names[a]} ${rel(a, b)} ${names[b]}: ${names[b]} verläuft ${dirOf(b)}.`)),
        wl("Richtungen sortieren", `Waagerecht: ${names.filter((_, i) => cls[i] === horizCls).join(", ")}. Von oben nach unten: ${names.filter((_, i) => cls[i] !== horizCls).join(", ")}.`, [sketch]),
        wl("Lage folgern", `Hier gibt es nur zwei Richtungen: waagerecht und von oben nach unten. Zwei Geraden mit derselben Richtung sind parallel, eine waagerechte und eine von oben nach unten sind senkrecht zueinander: ` + q.map(([i, j]) => `**${names[i]} ${rel(i, j)} ${names[j]}**`).join(", ") + "."),
      ];
      const firstStep = withWorked(step(
        "Wie liegen die Geraden zueinander? Wähle das passende Zeichen (parallel oder senkrecht).",
        q.map(([i, j]) => text(`${names[i]} `, selFor(i, j), ` ${names[j]}`)),
        `Beginne mit ${names[order[0]]} waagerecht und zeichne die anderen nach den Angaben ein.`,
        `Gleiche Richtung: ${names.filter((_, i) => cls[i] === 0).join(", ")} · andere Richtung: ${names.filter((_, i) => cls[i] === 1).join(", ")}. ` + q.map(([i, j]) => `${names[i]} ${rel(i, j)} ${names[j]}`).join(", "),
      ), worked);
      firstStep.hintShow = [sketch];
      return {
        intro: [text("Von vier Geraden ist bekannt: " + given.map(([i, j]) => `${names[i]} ${rel(i, j)} ${names[j]}`).join(", ") + ".")],
        steps: [firstStep],
      };
    }
  }
  // Stufe 3: Aussagen beurteilen
  const [x, y, z] = sample(rng, LINE_LETTERS, 3);
  const name = pick(rng, NAMES);
  type St3 = { s: string; ok: boolean; reasons: [string, string, string]; probe: string; wrongWhy: [[string, string], [string, string]]; fig?: () => Content };
  const statements: St3[] = [
    { s: `Wenn ${x} ⊥ ${y} und ${y} ⊥ ${z}, dann ist ${x} ⊥ ${z}.`, ok: false, reasons: [`${x} und ${z} stehen beide senkrecht auf ${y}, sind also parallel.`, `Senkrecht zu senkrecht ergibt wieder senkrecht, das gilt immer.`, `Man kann über ${x} und ${z} nichts sagen, weil sich die Angaben auf ${y} beziehen.`],
      probe: `Zeichne ${y} waagerecht. ${x} und ${z} stehen senkrecht auf ${y}, verlaufen also beide von oben nach unten.`,
      wrongWhy: [["Prüfe das mit einer Skizze.", `Das klingt einleuchtend, stimmt aber nicht. Zeichne ${y} waagerecht und ${x} und ${z} senkrecht darauf. Bilden ${x} und ${z} dann einen rechten Winkel miteinander?`], ["Die Angaben legen die Richtungen fest.", `Doch, man kann etwas sagen: ${x} und ${z} stehen beide senkrecht auf ${y}. Zeichne das – dann siehst du, wie ${x} und ${z} zueinander liegen.`]] },
    { s: `Wenn ${x} || ${y} und ${y} || ${z}, dann ist ${x} || ${z}.`, ok: true, reasons: [`Alle drei Geraden haben dieselbe Richtung.`, `${x} und ${z} schneiden sich immer in einem Punkt von ${y}.`, `Das gilt nur, wenn die Abstände gleich sind.`],
      probe: `Zeichne ${y} waagerecht. ${x} und ${z} sind parallel zu ${y}, verlaufen also auch waagerecht.`,
      wrongWhy: [["Parallele Geraden treffen sich nie.", `${x} ist parallel zu ${y}. Dann haben ${x} und ${y} keinen gemeinsamen Punkt – ${x} kann ${y} also nirgends treffen.`], ["Der Abstand spielt keine Rolle.", `Ob Geraden parallel sind, hängt nur von ihrer Richtung ab, nicht vom Abstand. Parallele Geraden dürfen verschieden weit voneinander entfernt sein.`]] },
    { s: `Wenn ${x} ⊥ ${y} und ${y} || ${z}, dann ist ${x} ⊥ ${z}.`, ok: true, reasons: [`${z} hat die Richtung von ${y}. Deshalb steht ${x} auch auf ${z} senkrecht.`, `${x} und ${z} sind beide senkrecht zu ${y}, das steht in den Angaben.`, `Zwei Geraden, die sich schneiden, sind immer senkrecht zueinander.`],
      probe: `Zeichne ${y} waagerecht. ${z} ist parallel zu ${y}, also auch waagerecht. ${x} steht senkrecht auf ${y}, verläuft also von oben nach unten.`,
      wrongWhy: [["Lies die Angaben genau.", `In den Angaben steht ${y} || ${z}, also sind ${y} und ${z} parallel – nicht senkrecht. Die Begründung passt deshalb nicht zu den Angaben.`], ["Nicht jede Kreuzung ist ein rechter Winkel.", `Zwei Geraden können sich in jedem Winkel schneiden, zum Beispiel ganz spitz. Senkrecht sind sie nur bei genau einem rechten Winkel.`]] },
    { s: `Wenn ${x} || ${y} und ${x} ⊥ ${z}, dann ist ${y} || ${z}.`, ok: false, reasons: [`${y} hat dieselbe Richtung wie ${x}. Deshalb gilt ${y} ⊥ ${z}.`, `${y} und ${z} haben keinen Schnittpunkt.`, `Zwei Senkrechte zu ${x} sind parallel.`],
      probe: `Zeichne ${x} waagerecht. ${y} ist parallel zu ${x}, also auch waagerecht. ${z} steht senkrecht auf ${x}, verläuft also von oben nach unten.`,
      wrongWhy: [["Prüfe das mit einer Skizze.", `Zeichne ${x} und ${y} waagerecht und ${z} senkrecht auf ${x}. Verlängere ${z}: Trifft ${z} dann auch ${y}?`], ["Lies die Angaben genau.", `Der Satz „Zwei Senkrechte zu ${x} sind parallel“ stimmt zwar – aber hier ist nur ${z} senkrecht zu ${x}. ${y} ist parallel zu ${x}. Die Begründung passt nicht zu den Angaben.`]] },
    { s: `Zwei Geraden, die beide senkrecht zu einer dritten Geraden sind, schneiden sich.`, ok: false, reasons: [`Beide haben dieselbe Richtung, sind also parallel und schneiden sich nie.`, `Sie schneiden sich immer irgendwo auf der dritten Geraden.`, `Senkrechte Geraden schneiden sich immer, egal wo sie stehen.`],
      probe: `Zeichne die dritte Gerade waagerecht und zwei Senkrechte darauf an verschiedenen Stellen. Beide verlaufen von oben nach unten.`,
      wrongWhy: [["Zeichne es auf.", `Zeichne eine waagerechte Gerade und zwei Senkrechte darauf an verschiedenen Stellen. Treffen sich die beiden Senkrechten irgendwo – auf der dritten Geraden oder woanders?`], ["Hier sind die zwei Geraden nicht zueinander senkrecht.", `Zwei Geraden, die zueinander senkrecht sind, schneiden sich. Hier ist aber jede der beiden Geraden senkrecht zur dritten – nicht zueinander.`]] },
    { s: `Zwei Strecken, die sich nicht schneiden, sind immer parallel.`, ok: false, reasons: [`Strecken sind begrenzt, verlängert können sie sich doch schneiden.`, `Strecken können sich nie schneiden, weil sie zu kurz sind.`, `Nur Geraden können parallel sein, Strecken nicht.`],
      probe: `Zeichne zwei kurze Strecken, die schräg zueinander stehen, aber weit auseinander liegen. Sie berühren sich nicht.`,
      wrongWhy: [["Strecken können sich schneiden.", `Zwei Strecken können sich kreuzen, zum Beispiel wie die zwei Striche eines X.`], ["Auch Strecken können parallel sein.", `Parallel können auch Strecken sein, zum Beispiel die gegenüberliegenden Seiten eines Rechtecks. Es kommt nur auf die Richtung an.`]] },
    { s: `Am Würfel: Jede Kante ist zu genau drei anderen Kanten parallel.`, ok: true, reasons: [`Die 12 Kanten zeigen in drei Richtungen, in jeder gibt es 4.`, `Jede Kante hat an jeder Ecke drei Nachbarkanten.`, `Ein Würfel hat 3 Paare gegenüberliegender Flächen.`],
      probe: `Nimm einen Würfel oder einen Karton: Die Kanten zeigen nach rechts, nach hinten oder nach oben. Zu einer Kante sind nur die Kanten mit derselben Richtung parallel.`,
      wrongWhy: [["Kanten an einer Ecke sind nicht parallel.", `Kanten, die an einer Ecke zusammenstoßen, stehen senkrecht aufeinander. Parallele Kanten treffen sich nie – sie können also keine Nachbarn an einer Ecke sein.`], ["Das erklärt nichts über die Kanten.", `Die Flächen sind hier nicht gefragt. Überlege, in wie viele Richtungen die Kanten zeigen und wie viele Kanten in jede Richtung zeigen.`]] },
    { s: `Am Würfel: Zwei Kanten, die sich nicht berühren, sind immer parallel.`, ok: false, reasons: [`Eine senkrechte Kante vorn und eine waagerechte hinten berühren sich nicht, sind aber nicht parallel.`, `Am Würfel berühren sich alle Kanten, weil alles verbunden ist.`, `Kanten, die sich nicht berühren, sind immer senkrecht zueinander.`],
      probe: `Nimm einen Würfel oder einen Karton. Suche eine senkrechte Kante vorn und eine waagerechte Kante hinten, die sich nicht berühren.`,
      wrongWhy: [["Viele Kanten berühren sich nicht.", `Nimm einen Karton in die Hand: Die vordere untere Kante und die hintere obere Kante berühren sich nicht.`], ["Es gibt auch parallele Kanten, die sich nicht berühren.", `Die vordere untere Kante und die hintere obere Kante berühren sich nicht – und sie sind parallel, nicht senkrecht. „Immer senkrecht“ stimmt also nicht.`]] },
    { s: `Am Würfel: An jeder Ecke stehen die drei Kanten paarweise senkrecht zueinander.`, ok: true, reasons: [`Alle Flächen des Würfels sind Quadrate mit rechten Winkeln.`, `An jeder Ecke treffen sich genau zwei parallele Kanten.`, `Das gilt nur für die Ecken unten am Würfel.`],
      probe: `Schau dir eine Ecke eines Würfels an: Die drei Kanten zeigen nach rechts, nach hinten und nach oben. Je zwei davon begrenzen eine quadratische Fläche.`,
      wrongWhy: [["Parallele Kanten treffen sich nie.", `Parallele Kanten haben keinen gemeinsamen Punkt. An einer Ecke stoßen aber drei Kanten zusammen – sie zeigen in drei verschiedene Richtungen.`], ["Alle Ecken sind gleich gebaut.", `Dreh den Würfel um: Dann sind die oberen Ecken unten. Alle acht Ecken sehen gleich aus.`]] },
    { s: "Die zwei Schienen einer geraden Bahnstrecke sind überall gleich weit voneinander entfernt, also sind sie parallel.", ok: true, reasons: ["Parallele Linien haben überall denselben Abstand zueinander.", "Schienen berühren sich nie, also stehen sie senkrecht aufeinander.", "Weit hinten laufen die Schienen zusammen und schneiden sich."],
      probe: "Denk an den Abstand der beiden Schienen: Er ist an jeder Stelle gleich, sonst käme ein Zug nicht durch.",
      wrongWhy: [["Nicht jede Linie ohne Schnittpunkt ist senkrecht.", "Senkrecht heißt, dass sich Linien im rechten Winkel kreuzen. Schienen kreuzen sich nicht, sie verlaufen nebeneinander in derselben Richtung."], ["Das sieht nur so aus.", "Auf Fotos scheinen sich Schienen in der Ferne zu treffen, weil weit entfernte Dinge kleiner aussehen. In Wirklichkeit bleibt der Abstand überall gleich."]] },
    { s: "Zwei Straßen, die sich nicht kreuzen, sind immer parallel.", ok: false, reasons: ["Straßen können in verschiedene Richtungen laufen und sich nur nicht treffen.", "Straßen sind nie parallel, weil sie fast immer Kurven haben.", "Parallele Straßen kreuzen sich irgendwann immer, wenn man weit genug fährt."],
      probe: "Zeichne zwei kurze Straßen, die in verschiedene Richtungen zeigen und beide enden, bevor sie sich treffen.",
      wrongWhy: [["Es gibt auch gerade Straßen.", "Gerade Straßen können parallel sein, zum Beispiel die Fahrbahnränder. Aber nicht jede Straße ohne Kreuzung ist parallel."], ["Parallele Linien treffen sich nie.", "Parallele Geraden haben überall denselben Abstand und schneiden sich nie, auch nicht irgendwann."]] },
    { s: "Die gegenüberliegenden Seiten eines Rechtecks sind parallel.", ok: true, reasons: ["Gegenüberliegende Rechteckseiten haben dieselbe Richtung und gleichen Abstand.", "Rechteckseiten stehen alle senkrecht aufeinander, also kann keine parallel sein.", "Rechteckseiten sind unterschiedlich lang, deshalb sind sie nicht parallel."],
      probe: "Schau dir ein Blatt Papier an: Die linke und die rechte Kante haben überall denselben Abstand.",
      wrongWhy: [["Senkrecht gilt nur für Nachbarseiten.", "Nachbarseiten stehen senkrecht aufeinander. Gegenüberliegende Seiten haben dagegen dieselbe Richtung und sind parallel."], ["Parallel hat nichts mit der Länge zu tun.", "Strecken sind parallel, wenn sie dieselbe Richtung haben. Ob sie gleich lang sind, spielt keine Rolle."]] },
    {
      s: `${name} sagt: „Die Strecken g und h in der Zeichnung sind parallel, weil sie sich nicht schneiden.“`, ok: false,
      reasons: [`Verlängert man die Strecken, schneiden sie sich doch.`, `Strecken sind nur parallel, wenn sie gleich lang sind.`, `g und h stehen genau senkrecht aufeinander.`],
      probe: `Eine Strecke ist nur ein Stück einer Geraden. Verlängere g und h in Gedanken nach rechts: Sie laufen aufeinander zu und schneiden sich.`,
      wrongWhy: [["Parallel hat nichts mit der Länge zu tun.", `Strecken sind parallel, wenn sie dieselbe Richtung haben. Wie lang sie sind, spielt keine Rolle. Diese Begründung ist selbst falsch.`], ["Das ist kein rechter Winkel.", `Verlängere g und h in Gedanken, bis sie sich treffen: Der Winkel ist deutlich kleiner als ein rechter. Sie stehen nicht senkrecht aufeinander.`]],
      fig: () => {
        const W = 16, H = 8;
        const d: Pt = pick(rng, [[4, 1], [3, 1], [5, 1]]);
        const e: Pt = [d[0], -1];
        // g steigt um 2, h fällt um 2: Nur mit Abstand 5 am Anfang bleiben die Stücke getrennt (sonst kreuzen/berühren sie sich).
        // Beide Zufallszahlen weiter ziehen, damit die übrigen Aufgaben (und Fingerabdrücke) gleich bleiben.
        randInt(rng, 2, 3);
        const y2 = randInt(rng, 6, 7);
        const a1: Pt = [1, y2 - 5], b1 = add(a1, mul(d, 2));
        const a2: Pt = [1, y2], b2 = add(a2, mul(e, 2));
        return fig(W, H, [seg(a1, b1), txt(add(b1, [0.9, 0]), "g"), seg(a2, b2), txt(add(b2, [0.9, 0]), "h")], false);
      },
    },
  ];
  const st = pick(rng, statements);
  const content: Content[] = st.fig ? [st.fig()] : [];
  const verdict = st.ok ? "stimmt" : "stimmt nicht";
  const cube = st.s.startsWith("Am Würfel");
  const how = cube ? "an einem Würfel oder einem Karton" : st.fig ? "an der Zeichnung – verlängere g und h mit dem Lineal" : "mit einer Skizze";
  return {
    intro: [...content, text(st.s)],
    steps: [
      withWorked(step("Stimmt die Aussage?", [text("Die Aussage ", stimmtSel(st.ok, st.ok ? "Prüfe die Aussage noch einmal." : "Suche ein Gegenbeispiel.", `Prüfe die Aussage ${how}: ${st.probe} ${st.fig ? "Was passiert, wenn man die Geraden verlängert?" : "Gilt die Aussage dann – und in jedem anderen Fall?"}`), ".")], cube ? `Nimm einen Karton: Welche Kanten sind parallel, welche senkrecht?` : st.fig ? `Verlängere g und h mit dem Lineal: Treffen sie sich?` : `Prüfe die Aussage ${how}: Gilt sie in jedem Fall?`, st.ok ? "Die Aussage stimmt." : "Die Aussage stimmt nicht."), [
        wl("Aussage prüfen", `Prüfe die Aussage ${how}.`),
        wl("Beispiel prüfen", st.probe),
        wl("Urteil festhalten", `Also: Die Aussage **${verdict}**.`),
      ]),
      withWorked(step("Welche Begründung passt?", [withOpt(choice(rng, st.reasons[0], st.reasons.slice(1)), [[st.reasons[1], ...st.wrongWhy[0]], [st.reasons[2], ...st.wrongWhy[1]]])], "Prüfe jeden Satz selbst: Ist er wahr und stützt er die Aussage?", st.reasons[0]), [
        wl("Begründung gesucht", `Die Aussage ${verdict}. Die Begründung muss erklären, warum.`),
        wl("Beispiel prüfen", st.probe),
        wl("Begründung wählen", `Die passende Begründung ist: **${st.reasons[0]}** Die anderen Sätze sind selbst falsch oder passen nicht zu den Angaben.`),
      ]),
    ],
  };
}

// ===========================================================================
// Streifzug: Parallelverschiebung

/** kleine Figur (Dreieck bis Fünfeck) auf Gitterpunkten, Ausdehnung ≤ size */
function smallShape(rng: Rng, n: number, size = 3): Pt[] {
  for (let i = 0; i < 100; i++) {
    const p = makePolygon(rng, n, size / 1.6 + 0.4, false);
    const b = bbox(p);
    if (b.maxX <= size + 1 && b.maxY <= size + 1 && b.maxX >= 2 && b.maxY >= 2) return p;
  }
  return [[0, 0], [3, 0], [0, 2]];
}

function dirText(dx: number, dyDown: number): { h: string; v: string } {
  return { h: dx >= 0 ? "rechts" : "links", v: dyDown <= 0 ? "oben" : "unten" };
}

/** typische Fehler beim Abzählen einer Verschiebung (Anzahl Kästchen in einer Richtung); gapN = null, wenn die Figuren sich in dieser Richtung überlappen */
function shiftMistakes(n: number, gapN: number | null, sizeN: number, dirWord: "waagerecht" | "senkrecht", path: string): Mistake[] {
  return [
    ...(gapN !== null && gapN > 0 ? [mk(gapN, "Das ist nur die Lücke zwischen den Figuren. Zähle von einem Eckpunkt bis zu seinem Bildpunkt.", `Du hast nur die Kästchen zwischen den beiden Figuren gezählt. Die Verschiebung ist aber der Weg, den jeder einzelne Punkt zurücklegt: ${path}. Dieser Weg ist länger als die Lücke, denn die Figur selbst hat auch noch eine ${dirWord === "waagerecht" ? "Breite" : "Höhe"}.`)] : []),
    mk(n + 1, "Zähle die Kästchen, nicht die Gitterlinien.", `Du hast wohl die Gitterlinien gezählt, auch die am Startpunkt. Zähle die Kästchen (Schritte) ${dirWord} ${path} – der Startpunkt selbst zählt nicht mit.`),
    mk(n - 1, "Verzählt – zähle Schritt für Schritt.", `Zähle ${dirWord} Schritt für Schritt ${path}, am besten mit dem Finger.`),
    mk(sizeN, "Das ist die Größe der Figur.", `Du hast gezählt, wie groß die Figur ${dirWord} ist. Gefragt ist, wie weit sie verschoben wurde. Zähle ${path}.`),
  ];
}

function pfeilAblesen(level: Level, rng: Rng): Draft {
  const W = 22, H = 12;
  for (let attempt = 0; attempt < 500; attempt++) {
    const n = level === 3 ? pick(rng, [3, 4]) : pick(rng, [3, 4, 5]);
    const shape = smallShape(rng, n, level === 3 ? 4 : 3);
    const b = bbox(shape);
    const dx = (level === 1 ? randInt(rng, b.maxX + 2, 12) : randInt(rng, 3, 11)) * pick(rng, [1, -1]);
    const dy = level === 1 ? 0 : randInt(rng, 2, 6) * pick(rng, [1, -1]);
    const ox = dx > 0 ? randInt(rng, 1, 4) : W - 1 - b.maxX - randInt(rng, 0, 3);
    const oy = dy === 0 ? randInt(rng, 3, H - 3 - b.maxY) : dy > 0 ? randInt(rng, 1, 3) : H - 1 - b.maxY - randInt(rng, 0, 2);
    const F = shape.map((p) => add(p, [ox, oy]));
    const F2 = F.map((p) => add(p, [dx, dy]));
    const all = [...F, ...F2];
    if (!all.every((p) => p[0] >= 1 && p[0] <= W - 1 && p[1] >= 1 && p[1] <= H - 1)) continue;
    // Figuren sollen sich nicht überdecken
    const bb1 = bbox(F), bb2 = bbox(F2);
    if (!(bb1.maxX < bb2.minX || bb2.maxX < bb1.minX || bb1.maxY < bb2.minY || bb2.maxY < bb1.minY)) continue;
    const { h, v } = dirText(dx, dy);
    const gapX = Math.abs(dx) - (b.maxX - b.minX);
    const hMist = [mistake(gapX, "Das ist nur die Lücke zwischen den Figuren. Zähle von einem Eckpunkt bis zu seinem Bildpunkt.")];
    void hMist;
    const items: FigureItem[] = [poly(F, { fill: true }), poly(F2, { fill: true, color: "muted" })];
    const cF = mul(F.reduce((s, p) => add(s, p), [0, 0] as Pt), 1 / F.length);
    const cF2 = add(cF, [dx, dy]);
    items.push(txt(cF, "F"), txt(cF2, "F′"));
    const hSel = () => selM(["rechts", "links"], dx > 0 ? 0 : 1, [[dx > 0 ? "links" : "rechts", "Andersherum: Der Pfeil zeigt von F nach F′.", `Die Verschiebung geht immer von der Figur F zu ihrem Bild F′, nicht umgekehrt. Schau, auf welcher Seite von F das Bild F′ liegt – dorthin zeigt der Pfeil.`]]);
    const vSel = () => selM(["oben", "unten"], dy < 0 ? 0 : 1, [[dy < 0 ? "unten" : "oben", "Andersherum: Der Pfeil zeigt von F nach F′.", `Die Verschiebung geht immer von der Figur F zu ihrem Bild F′, nicht umgekehrt. Liegt F′ höher oder tiefer als F? Dorthin zeigt der Pfeil.`]]);
    const sepX = bb1.maxX < bb2.minX || bb2.maxX < bb1.minX, sepY = bb1.maxY < bb2.minY || bb2.maxY < bb1.minY;
    const gX = sepX ? gapX : null;
    const gapY = sepY ? Math.abs(dy) - (b.maxY - b.minY) : null;
    const arrowItems = (i: number, withLegs: boolean): FigureItem[] => {
      const out: FigureItem[] = [...items, seg(F[i], F2[i], { color: "coral" })];
      if (withLegs) { const corner: Pt = [F2[i][0], F[i][1]]; out.push(seg(F[i], corner, { dashed: true, color: "coral" }), seg(corner, F2[i], { dashed: true, color: "coral" })); }
      return out;
    };
    if (level === 1) {
      const i = randInt(rng, 0, n - 1);
      items.push(pt(F[i], "A"), pt(F2[i], "A′"));
      return {
        intro: [text("Die Figur F wurde parallel verschoben. Das Bild ist F′."), fig(W, H, items)],
        steps: [withWorked(step(
          "Beschreibe die Verschiebung.",
          [text("F wurde um ", num(Math.abs(dx), { unit: "Kästchen", mistakes: shiftMistakes(Math.abs(dx), gX, b.maxX - b.minX, "waagerecht", "von A bis A′") }), " nach ", hSel(), " verschoben.")],
          "Zähle die Kästchen von A bis A′.",
          `Von A nach A′: ${Math.abs(dx)} Kästchen nach ${h}.`,
        ), [
          wl("Punkt und Bildpunkt", "Bei einer Verschiebung wandert jeder Punkt gleich weit in dieselbe Richtung. Es reicht also, einen Punkt und seinen Bildpunkt anzuschauen: A und A′."),
          wl("Kästchen zählen", `Zähle die Kästchen von A bis A′ – nicht nur die Lücke zwischen den Figuren: ${Math.abs(dx)} Kästchen.`, [fig(W, H, arrowItems(i, false))]),
          wl("Verschiebung angeben", `A′ liegt ${h} von A. Also wurde F um **${Math.abs(dx)} Kästchen nach ${h}** verschoben.`),
        ])],
      };
    }
    const k0 = F.reduce((best, p, i) => (p[0] < F[best][0] || (p[0] === F[best][0] && p[1] < F[best][1]) ? i : best), 0);
    const leftWord = F.filter((p) => p[0] === F[k0][0]).length > 1 ? "ganz links oben" : "ganz links";
    if (level === 2) {
      const dxMist = [...shiftMistakes(Math.abs(dx), gX, b.maxX - b.minX, "waagerecht", "von einem Eckpunkt bis zu seinem Bildpunkt"), ...(Math.abs(dy) !== Math.abs(dx) ? [mk(Math.abs(dy), "Das ist die Verschiebung nach oben oder unten.", "Du hast die Kästchen nach oben oder unten gezählt. In dieses Feld gehört, wie weit die Figur nach rechts oder links wandert. Zähle zuerst waagerecht.")] : [])];
      const dyMist = [...shiftMistakes(Math.abs(dy), gapY, b.maxY - b.minY, "senkrecht", "von einem Eckpunkt bis zu seinem Bildpunkt"), ...(Math.abs(dy) !== Math.abs(dx) ? [mk(Math.abs(dx), "Das ist die Verschiebung nach rechts oder links.", "Du hast die Kästchen nach rechts oder links gezählt. In dieses Feld gehört, wie weit die Figur nach oben oder unten wandert. Zähle senkrecht.")] : [])];
      return {
        intro: [text("Die Figur F wurde parallel verschoben. Das Bild ist F′."), fig(W, H, items)],
        steps: [withWorked(step(
          "Beschreibe den Verschiebungspfeil.",
          [text(num(Math.abs(dx), { unit: "Kästchen", mistakes: dxMist }), " nach ", hSel(), " und ", num(Math.abs(dy), { unit: "Kästchen", mistakes: dyMist }), " nach ", vSel())],
          "Such dir einen Eckpunkt von F und den passenden Eckpunkt von F′. Zähle erst nach rechts oder links, dann nach oben oder unten.",
          `Jeder Punkt wandert ${Math.abs(dx)} Kästchen nach ${h} und ${Math.abs(dy)} Kästchen nach ${v}.`,
        ), [
          wl("Punktpaar wählen", `Such dir einen Eckpunkt von F aus, zum Beispiel den Eckpunkt ${leftWord}, und den Eckpunkt an derselben Stelle von F′.`),
          wl("Waagerecht zählen", `Zähle zuerst waagerecht: ${Math.abs(dx)} Kästchen nach ${h}.`),
          wl("Senkrecht zählen", `Dann senkrecht: ${Math.abs(dy)} Kästchen nach ${v}.`, [fig(W, H, arrowItems(k0, true))]),
          wl("Pfeil angeben", `Der Verschiebungspfeil: **${Math.abs(dx)} nach ${h} und ${Math.abs(dy)} nach ${v}**. Jeder andere Punkt wandert genauso.`),
        ])],
      };
    }
    // Stufe 3: Bildpunkte zuordnen
    const names = LETTERS_ABC.slice(0, n);
    const imgNames = shuffle(rng, ["P", "Q", "R", "S", "T"].slice(0, n));
    F.forEach((p, i) => items.push(pt(p, names[i])));
    F2.forEach((p, i) => items.push(pt(p, imgNames[i])));
    const right = [...imgNames].sort();
    const matchMs: [number, number, string, string][] = [];
    names.forEach((x, i) => {
      const alpha = i; // Buchstaben einfach der Reihe nach
      if (right[alpha] !== imgNames[i]) matchMs.push([i, alpha, "Bildpunkte haben nicht die Buchstaben der Reihe nach.", `Die Namen der Bildpunkte sind gemischt. Du musst ${x} nicht nach dem Alphabet zuordnen, sondern nach der Lage: Der Bildpunkt von ${x} liegt an derselben Stelle der Bildfigur wie ${x} in der Figur F.`]);
      // nächstgelegener Bildpunkt
      let best = -1, bestD = Infinity;
      F2.forEach((q, j) => { if (j !== i) { const dd = len2(sub(q, F[i])); if (dd < bestD) { bestD = dd; best = j; } } });
      if (best >= 0) matchMs.push([i, right.indexOf(imgNames[best]), `${imgNames[best]} liegt nah bei ${x} – aber das reicht nicht.`, `Der Bildpunkt ist nicht einfach der nächste Punkt. Bei einer Verschiebung wandern alle Punkte gleich weit in dieselbe Richtung. Bestimme an einem Paar, das du sicher kennst, den Verschiebungspfeil und gehe von ${x} genauso weit.`]);
    });
    const vec = `${Math.abs(dx)} nach ${h}, ${Math.abs(dy)} nach ${v}`;
    const anchorRetry = `Von ${names[k0]} bis ${imgNames[k0]} sind es ${vec}. Welcher Bildpunkt gehört dann zu ${names[(k0 + 1) % n]}?`;
    return {
      intro: [text("Die Figur F wurde parallel verschoben. Das Bild ist F′."), fig(W, H, items)],
      steps: [
        withWorked({ ...step(
          "Welcher Bildpunkt gehört zu welchem Punkt? Ordne zu.",
          [withMatch({ t: "match", left: names, right, answer: names.map((_, i) => right.indexOf(imgNames[i])) }, matchMs)],
          `Beginne beim Eckpunkt ${names[k0]} und seinem Bildpunkt: Wie weit wandern alle Punkte?`,
          names.map((x, i) => `${x} → ${imgNames[i]}`).join(", "),
        ), hintRetry: anchorRetry }, [
          wl("Regel der Verschiebung", "Bei einer Verschiebung wandern alle Punkte gleich weit in dieselbe Richtung. Die Figur wird dabei nicht gedreht und nicht gespiegelt."),
          wl("Sicheres Paar", `Beginne mit einem sicheren Paar: Der Eckpunkt ${leftWord} von F ist ${names[k0]}, der Eckpunkt ${leftWord} von F′ ist ${imgNames[k0]}. Von ${names[k0]} nach ${imgNames[k0]} sind es ${vec}.`),
          wl("Alle Punkte zuordnen", "Gehe von jedem anderen Punkt genauso weit: " + names.map((x, i) => `**${x} → ${imgNames[i]}**`).join(", ") + "."),
        ]),
        withWorked(step(
          "Beschreibe den Verschiebungspfeil.",
          [text(num(Math.abs(dx), { unit: "Kästchen", mistakes: shiftMistakes(Math.abs(dx), gX, b.maxX - b.minX, "waagerecht", `von ${names[0]} bis ${imgNames[0]}`) }), " nach ", hSel(), " und ", num(Math.abs(dy), { unit: "Kästchen", mistakes: shiftMistakes(Math.abs(dy), gapY, b.maxY - b.minY, "senkrecht", `von ${names[0]} bis ${imgNames[0]}`) }), " nach ", vSel())],
          `Zähle von ${names[0]} bis zu seinem Bildpunkt.`,
          `${names[0]} → ${imgNames[0]}: ${Math.abs(dx)} nach ${h}, ${Math.abs(dy)} nach ${v}.`,
        ), [
          wl("Punktpaar wählen", `Nimm das Paar ${names[0]} → ${imgNames[0]}.`),
          wl("Kästchen zählen", `Zähle zuerst waagerecht: ${Math.abs(dx)} Kästchen nach ${h}. Dann senkrecht: ${Math.abs(dy)} Kästchen nach ${v}.`, [fig(W, H, arrowItems(0, true))]),
          wl("Pfeil angeben", `Der Verschiebungspfeil: **${Math.abs(dx)} nach ${h} und ${Math.abs(dy)} nach ${v}**.`),
        ]),
      ],
    };
  }
  throw new Error("pfeilAblesen");
}

const LETTERS_ABC = ["A", "B", "C", "D", "E"];

function figurVerschieben(level: Level, rng: Rng): Draft {
  const xMax = 14, yMax = 10;
  for (let attempt = 0; attempt < 500; attempt++) {
    const n = level === 1 ? 3 : level === 2 ? 4 : 5;
    const shape = level === 2 && rng() < 0.5 ? makeQuad(rng, pick(rng, ["Parallelogramm", "Trapez", "Drachenviereck", "Rechteck"] as QuadType[]), false, 4) : smallShape(rng, n, level === 3 ? 4 : 3);
    const b = bbox(shape);
    const dx = randInt(rng, level === 3 ? -7 : 3, 8);
    const dy = randInt(rng, level === 1 ? 0 : -5, 5);
    if (Math.abs(dx) < 3 && Math.abs(dy) < 3) continue;
    if (level < 3 && dx <= 0) continue;
    if (level === 3 && (dx === 0 || dy === 0)) continue;
    const ox = randInt(rng, 0, xMax - b.maxX), oy = randInt(rng, 0, yMax - b.maxY);
    const F: Pt[] = shape.map((p) => [p[0] + ox, p[1] + oy]);
    const F2: Pt[] = F.map((p) => [p[0] + dx, p[1] + dy]);
    if (![...F, ...F2].every((p) => p[0] >= 0 && p[0] <= xMax && p[1] >= 0 && p[1] <= yMax)) continue;
    if (F2.some((p) => F.some((q) => eqPt(p, q)))) continue;
    const names = LETTERS_ABC.slice(0, n);
    const h = dx > 0 ? "rechts" : "links", v = dy > 0 ? "oben" : "unten";
    const vec = [dx ? `${Math.abs(dx)} Kästchen nach ${h}` : "", dy ? `${Math.abs(dy)} Kästchen nach ${v}` : ""].filter(Boolean).join(" und ");
    const k = level === 1 ? -1 : randInt(rng, 0, n - 1);
    const points = F.map((p, i) => ({ at: p, label: names[i] }));
    if (k >= 0) points.push({ at: F2[k], label: names[k] + "′" });
    const inside = (q: Pt) => q[0] >= 0 && q[0] <= xMax && q[1] >= 0 && q[1] <= yMax;
    const hW = dx > 0 ? "rechts" : "links", vW = dy > 0 ? "oben" : "unten";
    const arrowSays = level === 1 ? "Der Pfeil geht aber" : `Von ${names[k]} nach ${names[k]}′ geht es aber`;
    const placeMistakes = (i: number) => {
      const P = F[i], X = `${names[i]}′`;
      const cands: [Pt, string, string][] = [];
      if (dy !== 0) cands.push([[P[0] + dx, P[1]], "Nach oben oder unten fehlt noch.", `Du hast ${names[i]} nur nach ${hW} verschoben. ${arrowSays} auch ${Math.abs(dy)} Kästchen nach ${vW}. Jeder Punkt muss beide Teile des Pfeils mitmachen.`]);
      if (dx !== 0 && dy !== 0) cands.push([[P[0], P[1] + dy], "Nach rechts oder links fehlt noch.", `Du hast ${names[i]} nur nach ${vW} verschoben. ${arrowSays} auch ${Math.abs(dx)} Kästchen nach ${hW}. Jeder Punkt muss beide Teile des Pfeils mitmachen.`]);
      if (dy !== 0) cands.push([[P[0] + dx, P[1] - dy], `Falsche Richtung: nach ${vW}, nicht nach ${dy > 0 ? "unten" : "oben"}.`, `Du bist mit ${names[i]} in die falsche Richtung gegangen. Im Koordinatensystem geht es mit größerer y-Koordinate nach oben. Der Pfeil zeigt nach ${vW}.`]);
      if (dx !== 0) cands.push([[P[0] - dx, P[1] + dy], `Falsche Richtung: nach ${hW}, nicht nach ${dx > 0 ? "links" : "rechts"}.`, `Du bist mit ${names[i]} in die falsche Richtung gegangen. Der Pfeil zeigt nach ${hW} – verschiebe alle Punkte in dieselbe Richtung wie ${level === 1 ? "den Pfeil" : `${names[k]} nach ${names[k]}′`}.`]);
      if (dx !== 0 && dy !== 0 && Math.abs(dx) !== Math.abs(dy)) cands.push([[P[0] + Math.sign(dx) * Math.abs(dy), P[1] + Math.sign(dy) * Math.abs(dx)], "Die Kästchenzahlen sind vertauscht.", `Du hast die beiden Zahlen vertauscht: Du bist so viele Kästchen nach ${hW} gegangen, wie eigentlich nach ${vW} gehören – und umgekehrt. Zähle zuerst waagerecht, dann senkrecht, jeweils mit der passenden Zahl.`]);
      if (dy === 0) cands.push([[P[0], P[1] + dx], "Falsche Richtung: nach rechts, nicht nach oben.", `Du bist mit ${names[i]} nach oben gegangen. Der Pfeil zeigt aber nach rechts. Nach rechts ändert sich nur die erste Koordinate (x).`]);
      cands.push([[P[0] + dx - Math.sign(dx || 1), P[1] + dy], "Nicht weit genug verschoben.", `${X} liegt zu nah am Ausgangspunkt. Zähle die Kästchen noch einmal genau, Schritt für Schritt von ${names[i]} aus.`]);
      cands.push([[P[0] + dx + Math.sign(dx || 1), P[1] + dy], "Zu weit verschoben.", `${X} liegt zu weit nach ${dx >= 0 ? "rechts" : "links"}. Zähle beim Verschieben die Kästchen (Schritte), nicht die Gitterlinien – der Startpunkt ${names[i]} zählt nicht mit.`]);
      const taken = [...F2, ...F];
      const out: { at: Pt; message: string; why: string }[] = [];
      for (const [at, message, why] of cands) {
        if (!inside(at) || taken.some((q) => eqPt(q, at)) || out.some((o) => eqPt(o.at, at))) continue;
        out.push({ at, message, why });
      }
      return out;
    };
    const place = F2.map((p, i) => ({ gap: "gridpoint" as const, label: names[i] + "′", answer: p, mistakes: placeMistakes(i) })).filter((_, i) => i !== k);
    const coordRule = `${dx === 0 ? "Die x-Koordinate bleibt gleich" : `Zur x-Koordinate ${dx > 0 ? `kommt ${dx} dazu` : `wird ${-dx} abgezogen`}`}, ${dy === 0 ? "die y-Koordinate bleibt gleich" : `zur y-Koordinate ${dy > 0 ? `kommt ${dy} dazu` : `wird ${-dy} abgezogen`}`}.`;
    const solved: Content = { t: "coord", xMax, yMax, polygons: [{ points: F }, { points: F2 }], points: [...F.map((p, i) => ({ at: p, label: names[i] })), ...F2.map((p, i) => ({ at: p, label: names[i] + "′" }))], lines: [{ points: [F[Math.max(k, 0)], [F2[Math.max(k, 0)][0], F[Math.max(k, 0)][1]], F2[Math.max(k, 0)]], color: "coral" as const, dashed: true }] };
    const moveRetry = level === 1
      ? `${names[0]} liegt bei x = ${F[0][0]}. Der Pfeil geht ${dx} Kästchen nach rechts, also ${F[0][0]} + ${dx} für die neue x-Koordinate.`
      : dy !== 0
        ? `${names[k]}′ liegt ${Math.abs(dx)} Kästchen ${h} von ${names[k]}. Wie weit liegt ${names[k]}′ ${dy > 0 ? "über" : "unter"} ${names[k]}?`
        : `Von ${names[k]} nach ${names[k]}′ geht es ${Math.abs(dx)} Kästchen ${h}. Wie viele Kästchen ${h} wandert jeder andere Punkt?`;
    return {
      intro: [text(level === 1 ? `Der Verschiebungspfeil zeigt ${vec}.` : `Die Figur wird so verschoben, dass ${names[k]} auf ${names[k]}′ landet.`)],
      steps: [withWorked({ ...step(
        `Verschiebe die Figur. Setze die Bildpunkte ${place.map((p) => p.label).join(", ")}.`,
        [{ t: "coord", xMax, yMax, polygons: [{ points: F }], points, place }],
        level === 1 ? `Was bedeutet der Pfeil für die x-Koordinate von ${names[0]}(${F[0][0]}|${F[0][1]})?` : `Wie weit ist es von ${names[k]} nach ${names[k]}′? Genauso weit wandert jeder andere Punkt.`,
        `Jeder Punkt wandert ${vec}: ` + F2.map((p, i) => `${names[i]}′(${p[0]}|${p[1]})`).join(", "),
      ), hintRetry: moveRetry }, [
        wl("Pfeil ablesen", level === 1 ? `Der Pfeil sagt: ${vec}. Genau so wandert jeder Eckpunkt.` : `Zähle von ${names[k]}(${F[k][0]}|${F[k][1]}) nach ${names[k]}′(${F2[k][0]}|${F2[k][1]}): ${vec}. Genau so wandert jeder andere Eckpunkt.`),
        wl("Koordinatenregel", `Mit Koordinaten: ${coordRule}`),
        wl("Bildpunkte berechnen", F.map((p, i) => `${names[i]}(${p[0]}|${p[1]}) → **${names[i]}′(${F2[i][0]}|${F2[i][1]})**`).filter((_, i) => i !== k).join(" · ")),
        wl("Bildfigur prüfen", "Die Bildfigur ist genauso groß und genauso herum wie die Figur – sie liegt nur an einer anderen Stelle.", [solved]),
      ])],
    };
  }
  throw new Error("figurVerschieben");
}

function bandornament(level: Level, rng: Rng): Draft {
  const H = 8;
  for (let attempt = 0; attempt < 400; attempt++) {
    const partA = smallShape(rng, pick(rng, [3, 4]), 3);
    const bA = bbox(partA);
    const two = level >= 2;
    let partB: Pt[] = [];
    let offB = 0;
    if (two) {
      const s = randInt(rng, 1, 2);
      partB = pick(rng, [[[0, 0], [s, 0], [s, s], [0, s]], [[0, s], [s, s], [s / 2, 0]], [[0, 0], [2, 1], [0, 2]]] as Pt[][]);
      offB = bA.maxX + randInt(rng, 1, 2);
    }
    const width = two ? offB + bbox(partB).maxX : bA.maxX;
    const gap = randInt(rng, 1, 2);
    const period = width + gap;
    const reps = Math.floor(24 / period);
    if (reps < 3) continue;
    const W = period * reps + 1;
    const y0 = randInt(rng, 2, H - 2 - Math.max(bA.maxY, two ? bbox(partB).maxY : 0));
    if (y0 < 1) continue;
    const items: FigureItem[] = [seg([0, 1], [W, 1], { color: "muted" }), seg([0, H - 1], [W, H - 1], { color: "muted" })];
    for (let r = 0; r < reps; r++) {
      const x = 1 + r * period;
      items.push(poly(partA.map((p) => add(p, [x, y0])), { fill: true }));
      if (two) items.push(poly(partB.map((p) => add(p, [x + offB, y0 + (bA.maxY - bbox(partB).maxY)])), { fill: true, color: "muted" }));
    }
    const toSame = "von einer Ecke bis zur gleichen Ecke der nächsten gleichen Figur";
    const mist = [
      mk(gap, "Das ist nur die Lücke zwischen zwei Grundfiguren. Zähle von einer Ecke bis zur gleichen Ecke der nächsten Figur.", `Du hast nur die leeren Kästchen zwischen zwei Figuren gezählt. Bei der Verschiebung wandert aber jeder Punkt der Grundfigur – auch ihre linke Ecke. Zähle ${toSame}.`),
      mk(width, "Das ist die Breite der Grundfigur. Die Lücke gehört mit zur Verschiebung.", `Du hast gezählt, wie breit die Grundfigur ist. Bis die nächste Figur beginnt, kommt aber noch die Lücke dazu. Zähle ${toSame} – dann ist die Lücke automatisch dabei.`),
      mk(period + 1, "Zähle die Kästchen, nicht die Gitterlinien.", `Du hast wohl die Gitterlinien gezählt, auch die an der Startecke. Zähle die Kästchen (Schritte) ${toSame}.`),
      mk(period - 1, "Verzählt – zähle Schritt für Schritt.", `Zähle ${toSame} Schritt für Schritt, am besten mit dem Finger.`),
      mk(2 * period, "Du bist eine Figur zu weit gegangen.", `Du hast bis zur übernächsten Figur gezählt. Die Verschiebung ist der Weg bis zur nächsten gleichen Figur – also bis zur ersten Wiederholung.`),
    ];
    if (two) mist.push(mk(offB, "Das ist der Abstand zwischen den zwei verschiedenen Teilen. Die Grundfigur wiederholt sich erst später.", `Du hast vom ersten Teil bis zum zweiten, andersfarbigen Teil gezählt. Die Grundfigur besteht aber aus beiden Teilen zusammen. Zähle bis zur gleichen Ecke der nächsten Figur, die genauso aussieht wie die erste.`));
    const cornerA = add(partA[0], [1, y0]);
    const bandShow = fig(W, H, [...items, seg(cornerA, add(cornerA, [period, 0]), { color: "coral" })]);
    const lengthStep = withWorked({ ...step(
      "Um wie viele Kästchen wird die Grundfigur jeweils nach rechts verschoben?",
      [text("Verschiebung: ", num(period, { unit: "Kästchen", mistakes: mist }))],
      "Such dir eine Ecke der Grundfigur und zähle bis zur gleichen Ecke der nächsten gleichen Figur.",
      `Von einer Ecke bis zur gleichen Ecke der nächsten Grundfigur sind es ${period} Kästchen.`,
    ), hintRetry: `Die Grundfigur ist ${width} Kästchen breit, danach kommt eine Lücke von ${gap} Kästchen. Wie weit ist es bis zur nächsten gleichen Figur?` }, [
      wl("Ecke wählen", "Such dir eine Ecke der ersten Grundfigur aus, zum Beispiel eine Ecke ganz links."),
      wl("Bis zur nächsten Figur", `Gehe nach rechts bis zur gleichen Ecke der nächsten gleichen Figur. Du kommst über die ganze Grundfigur (${width} Kästchen) und die Lücke (${gap} ${gap === 1 ? "Kästchen" : "Kästchen"}).`, [bandShow]),
      wl("Verschiebung berechnen", `${width} + ${gap} = **${period} Kästchen**. Um so viel wird die Grundfigur jedes Mal verschoben.`),
    ]);
    if (level < 3) return { intro: [text("Ein Bandornament entsteht, wenn eine Grundfigur immer wieder um dieselbe Länge verschoben wird."), fig(W, H, items)], steps: [lengthStep] };
    // Stufe 3: Grundfigur auswählen
    const mirror = (ps: Pt[]) => { const m = bbox(ps).maxX; return ps.map(([x, y]) => [m - x, y] as Pt); };
    const mkSub = (parts: { pts: Pt[]; dx: number; muted?: boolean }[], label: string): Sub => {
      const its: FigureItem[] = parts.map((p) => poly(p.pts.map((q) => add(q, [p.dx, 0])), { fill: true, ...(p.muted ? { color: "muted" as const } : {}) }));
      const all = parts.flatMap((p) => p.pts.map((q) => add(q, [p.dx, 0])));
      const b = bbox(all);
      return { items: its, w: b.maxX, h: b.maxY, label };
    };
    const bShift: Pt[] = partB.map((p) => add(p, [0, bA.maxY - bbox(partB).maxY]));
    const mirrored = mirror(partA);
    if (mirrored.every((p, i) => eqPt(p, partA[i])) || bbox(mirrored).maxX !== bA.maxX) continue;
    const variants = [
      { parts: [{ pts: partA, dx: 0 }, { pts: bShift, dx: offB, muted: true }], ok: true },
      { parts: [{ pts: partA, dx: 0 }], ok: false },
      { parts: [{ pts: mirrored, dx: 0 }, { pts: bShift, dx: offB, muted: true }], ok: false },
      { parts: [{ pts: partA, dx: 0 }, { pts: bShift, dx: offB + 2, muted: true }], ok: false },
    ];
    // gespiegelte Figur darf nicht zufällig gleich aussehen
    const key = (ps: Pt[]) => ps.map((p) => p.join(",")).sort().join(";");
    if (key(mirrored) === key(partA)) continue;
    const order = shuffle(rng, [0, 1, 2, 3]);
    const subs = order.map((vi, k) => mkSub(variants[vi].parts, LETTERS_ABC[k]));
    const correctLetter = LETTERS_ABC[order.indexOf(0)];
    const cands = arrange(subs, 2, 3);
    const variantWhy: [string, string][] = [
      ["", ""],
      ["Da fehlt ein Teil.", "Im Bandornament wiederholen sich zwei verschiedene Teile immer abwechselnd. Die Grundfigur muss beide Teile enthalten – sonst entsteht beim Verschieben ein anderes Muster."],
      ["Ein Teil ist gespiegelt.", "Bei einer Verschiebung wird nichts gespiegelt oder gedreht. Vergleiche jedes Teil genau mit dem Bandornament: Zeigen Spitzen und Schrägen in dieselbe Richtung?"],
      ["Der Abstand zwischen den Teilen stimmt nicht.", "Beide Teile sind da und richtig herum – aber vergleiche den Abstand zwischen ihnen mit dem Bandornament. Zähle die Kästchen zwischen den beiden Teilen."],
    ];
    const bandMs: OptWhy[] = order.map((vi, kk) => [LETTERS_ABC[kk], ...variantWhy[vi]] as OptWhy).filter((_, kk) => order[kk] !== 0);
    return {
      intro: [text("Aus welcher Grundfigur ist das Bandornament entstanden?"), fig(W, H, items)],
      steps: [
        withWorked(step(
          "Welche Figur ist die Grundfigur des Bandornaments?",
          [fig(cands.width, cands.height, cands.items, false), withOpt({ t: "choice", options: ["A", "B", "C", "D"], answer: [LETTERS_ABC.indexOf(correctLetter)] }, bandMs)],
          "Vergleiche die Figuren A bis D: Welche enthält alle Teile in der richtigen Lage und im richtigen Abstand?",
          `Figur ${correctLetter}: beide Teile, richtig herum und im richtigen Abstand.`,
        ), [
          wl("Grundfigur", "Die Grundfigur ist das Stück, das immer wieder verschoben wird. Sie muss alle Teile enthalten, die sich wiederholen – in derselben Lage und mit demselben Abstand."),
          wl("Zwei Teile", "Im Bandornament wiederholen sich zwei verschiedene Teile immer abwechselnd. Beim Verschieben wird nichts gedreht oder gespiegelt."),
          wl("Figuren prüfen", order.map((vi, kk) => `${LETTERS_ABC[kk]}: ${["beide Teile, richtig herum, richtiger Abstand", "nur ein Teil", "ein Teil gespiegelt", "Abstand zu groß"][vi]}`).join(" · ") + "."),
          wl("Grundfigur wählen", `Also ist **Figur ${correctLetter}** die Grundfigur.`),
        ]),
        lengthStep,
      ],
    };
  }
  throw new Error("bandornament");
}

// ===========================================================================
// 3.2 Vierecke

const POLY_NAMES = ["Dreieck", "Viereck", "Fünfeck", "Sechseck", "Siebeneck", "Achteck"];

/** Ecken eines Vielecks nummeriert (für Lösungswege) */
function numberedCorners(p: Pt[], off: Pt): FigureItem[] {
  const c = mul(p.reduce((s, v) => add(s, v), [0, 0] as Pt), 1 / p.length);
  return p.map((v, i) => { const d = sub(v, c); const l = Math.sqrt(len2(d)) || 1; return txt(add(add(v, off), mul(d, 0.75 / l)), String(i + 1)); });
}

/** Summe n + (n−1) + … + 1 als Text */
const countDown = (n: number) => Array.from({ length: n }, (_, i) => n - i).join(" + ");

function vieleckeBenennen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const n = randInt(rng, 3, 8);
    const p = normalize(makePolygon(rng, n, n > 5 ? 4 : 3, rng() < 0.4), 1);
    const b = bbox(p);
    const nameSel = selM(POLY_NAMES, n - 3, POLY_NAMES.map((nm, j): OptWhy => [nm, `Ein ${nm} hat ${j + 3} Ecken.`, `Vielecke heißen nach der Anzahl ihrer Ecken: Ein ${nm} hat ${j + 3} Ecken. Zähle die Ecken der Figur noch einmal – oder nimm deine Zahl aus der ersten Aufgabe – und suche den passenden Namen.`]));
    const hasInner = !p.every((_, i) => cross(sub(p[(i + 1) % n], p[i]), sub(p[(i + 2) % n], p[(i + 1) % n])) > 0) && !p.every((_, i) => cross(sub(p[(i + 1) % n], p[i]), sub(p[(i + 2) % n], p[(i + 1) % n])) < 0);
    return {
      intro: [fig(b.maxX + 1, b.maxY + 1, [poly(p, { fill: true })])],
      steps: [
        withWorked(step("Wie viele Ecken hat die Figur?", [text("Ecken: ", num(n, { mistakes: [
          mk(n - 1, hasInner ? "Zähle noch einmal – auch die Ecken, die nach innen zeigen." : "Zähle noch einmal – jede Ecke genau einmal.", hasInner ? "Oft übersieht man Ecken, die nach innen zeigen – dort knickt die Linie auch ab. Fahre mit dem Finger einmal ganz um die Figur herum und zähle jede Ecke genau einmal." : "Oft übersieht man die Ecke, an der man angefangen hat, weil man sie am Anfang noch nicht mitzählt. Tippe beim Umfahren jede Ecke an und zähle laut mit."),
          mk(n + 1, "Die Startecke doppelt gezählt?", "Das passiert, wenn man am Ende die Startecke noch einmal mitzählt. Merke dir die Ecke, bei der du anfängst, und höre auf, bevor du sie ein zweites Mal zählst."),
        ] }))], "Fahre mit dem Finger um die Figur und zähle jede Ecke.", `Die Figur hat ${n} Ecken.`), [
          wl("Rundgang beginnen", "Beginne an einer Ecke und merke sie dir. Fahre dann mit dem Finger an den Seiten entlang einmal um die Figur herum."),
          wl("Ecken zählen", hasInner ? "Zähle jede Ecke, an der die Linie abknickt – auch die Ecken, die nach innen zeigen." : "Zähle jede Ecke, an der die Linie abknickt."),
          wl("Anzahl festhalten", `Wenn du wieder an der Startecke bist, hörst du auf: Die Figur hat **${n} Ecken**.`, [fig(b.maxX + 1, b.maxY + 1, [poly(p, { fill: true }), ...numberedCorners(p, [0, 0])])]),
        ]),
        withWorked(step("Wie heißt die Figur?", [text("Die Figur ist ein ", nameSel, ".")], "Welcher Name passt zu der Eckenzahl, die du gerade gezählt hast?", `${n} Ecken → ${POLY_NAMES[n - 3]}.`), [
          wl("Name nach Ecken", "Vielecke heißen nach der Anzahl ihrer Ecken: 3 Ecken – Dreieck, 4 Ecken – Viereck, 5 Ecken – Fünfeck, und so weiter."),
          wl("Vieleck benennen", `Die Figur hat ${n} Ecken. Also ist sie ein **${POLY_NAMES[n - 3]}**.`),
        ]),
      ],
    };
  }
  if (level === 2) {
    const counts = sample(rng, [3, 4, 5, 6, 7, 8], 4);
    const subs: Sub[] = counts.map((n, i) => {
      const p = makePolygon(rng, n, n > 5 ? 3.5 : 2.6, false);
      const b = bbox(p);
      return { items: [poly(p, { fill: true })], w: b.maxX, h: b.maxY, label: LETTERS_ABC[i] };
    });
    const a = arrange(subs, 4, 2);
    const right = [...counts].sort((x, y) => x - y).map((n) => POLY_NAMES[n - 3]);
    const ms: [number, number, string, string][] = [];
    counts.forEach((n, i) => {
      for (const m of [n - 1, n + 1, n - 2, n + 2]) {
        const r = right.indexOf(POLY_NAMES[m - 3] ?? "");
        if (r >= 0) ms.push([i, r, `Figur ${LETTERS_ABC[i]} hat nicht ${m} Ecken.`, `Ein ${POLY_NAMES[m - 3]} hat ${m} Ecken. Zähle die Ecken von Figur ${LETTERS_ABC[i]} noch einmal: Fahre einmal ganz herum, zähle auch Ecken, die nach innen zeigen, und die Startecke nur einmal.`]);
      }
    });
    return {
      intro: [fig(a.width, a.height, a.items, false)],
      steps: [withWorked({ ...step(
        "Ordne jeder Figur ihren Namen zu.",
        [withMatch({ t: "match", left: ["A", "B", "C", "D"], right, answer: counts.map((n) => right.indexOf(POLY_NAMES[n - 3])) }, ms)],
        "Beginne bei Figur A: Wie viele Ecken hat sie?",
        counts.map((n, i) => `${LETTERS_ABC[i]}: ${n} Ecken → ${POLY_NAMES[n - 3]}`).join(" · "),
      ), hintRetry: `Figur A hat ${counts[0]} Ecken. Welcher Name gehört dazu?` }, [
        wl("Ecken zählen", "Vielecke heißen nach der Anzahl ihrer Ecken. Zähle bei jeder Figur die Ecken – auch die, die nach innen zeigen."),
        ...counts.map((n, i) => wl("Figuren benennen", `Figur ${LETTERS_ABC[i]}: ${n} Ecken → **${POLY_NAMES[n - 3]}**`)),
      ])],
    };
  }
  // Stufe 3: Figuren zählen
  const variant = pick(rng, ["fan", "fanLine", "strip", "grid2"]);
  if (variant === "fan" || variant === "fanLine") {
    const k = randInt(rng, variant === "fan" ? 2 : 1, variant === "fan" ? 4 : 3); // Linien von der Spitze
    const baseW = (k + 1) * randInt(rng, 2, 3);
    const Hh = randInt(rng, 6, 8);
    const apex: Pt = [randInt(rng, 1, baseW - 1), 1];
    const L: Pt = [0, Hh + 1], R: Pt = [baseW, Hh + 1];
    const cuts = Array.from({ length: k }, (_, i) => Math.round(((i + 1) * baseW) / (k + 1)));
    const items: FigureItem[] = [poly([apex, R, L])];
    for (const c of cuts) items.push(seg(apex, [c, Hh + 1]));
    const small = (k + 1) * (k + 2) / 2;
    let answer = small;
    let what = "Dreiecke";
    if (variant === "fanLine") {
      const yCut = 1 + Hh / 2;
      const xl = apex[0] + (L[0] - apex[0]) / 2, xr = apex[0] + (R[0] - apex[0]) / 2;
      items.push(seg([xl, yCut], [xr, yCut]));
      what = pick(rng, ["Dreiecke", "Vierecke"]);
      answer = what === "Dreiecke" ? 2 * small : small;
    }
    const fine = variant === "fan" ? k + 1 : what === "Dreiecke" ? k + 1 : k + 1;
    const pieces = k + 1;
    const layers = variant === "fanLine" && what === "Dreiecke";
    const ms: Mistake[] = [
      mk(fine, "Das sind nur die kleinen Teile. Es gibt auch größere, die aus mehreren Teilen zusammengesetzt sind.", `Du hast nur die kleinsten ${what} gezählt. Auch mehrere nebeneinanderliegende Teile bilden zusammen ${what === "Dreiecke" ? "ein großes Dreieck" : "ein großes Viereck"}. Zähle systematisch: aus einem Teil, aus zwei Teilen, aus drei Teilen …`),
      mk(layers ? 2 * (pieces + 1) : fine + 1, "Es fehlen noch die mittelgroßen.", `Du hast die kleinsten ${what} und ${layers ? "in beiden Ebenen das ganz große" : "das ganz große"} gezählt. Dazwischen gibt es noch ${what}, die aus zwei, drei … nebeneinanderliegenden Teilen bestehen.`),
      mk(layers ? 2 * small - 1 : small - 1, "Das ganz große vergessen?", `Oft vergisst man die größte Figur, die aus allen Teilen zusammen besteht. Prüfe am Ende: Hast du auch die ganze Figur mitgezählt?`),
      mk(layers ? small + pieces : pieces + (pieces - 1), "Es fehlen noch größere.", `Du hast die ${what} aus einem und aus zwei Teilen gezählt. Es gibt aber auch ${what} aus drei und mehr nebeneinanderliegenden Teilen – bis hin zur ganzen Figur.`),
      mk(answer + 2, "Manche doppelt gezählt?", `Wahrscheinlich hast du manche ${what} doppelt gezählt. Gehe systematisch vor: erst alle aus einem Teil, dann alle aus zwei nebeneinanderliegenden Teilen, und so weiter – immer von links nach rechts.`),
      mk(answer - 2, "Es fehlen noch welche.", `Oft vergisst man die großen ${what}, die aus mehreren Teilen bestehen. Zähle systematisch: aus einem Teil, aus zwei Teilen, aus drei Teilen … bis zur ganzen Figur.`),
      mk(answer + 1, "Doppelt gezählt?", `Wahrscheinlich hast du ein ${what === "Dreiecke" ? "Dreieck" : "Viereck"} doppelt gezählt – zum Beispiel einmal von links und einmal von rechts. Zähle der Reihe nach von links nach rechts, dann kommt jedes nur einmal dran.`),
      ...(variant === "fanLine" ? [mk(what === "Dreiecke" ? small : 2 * small, what === "Dreiecke" ? "Es gibt noch mehr Dreiecke – auch bis ganz unten." : "Das sind zu viele – nur Vierecke zählen.", what === "Dreiecke"
        ? `Du hast nur die Dreiecke über der Querlinie gezählt. Die Linien von der Spitze gehen bis ganz nach unten weiter – dort gibt es noch einmal genauso viele, größere Dreiecke.`
        : `Du hast wohl auch die Dreiecke über der Querlinie mitgezählt. Gefragt sind nur Vierecke – die liegen alle unter der Querlinie.`)] : []),
    ];
    const worked: WorkedLine[] = variant === "fan"
      ? [
        wl("Aufbau der Figur", `Die Linien von der Spitze teilen das große Dreieck in ${pieces} schmale Teile nebeneinander. Jedes Teil ist ein Dreieck.`),
        wl("Systematisch zählen", "Zähle systematisch: Dreiecke aus 1 Teil, aus 2 nebeneinanderliegenden Teilen, aus 3 Teilen … bis zum ganzen Dreieck."),
        wl("Größen abzählen", `Aus 1 Teil: ${pieces}. ` + Array.from({ length: pieces - 1 }, (_, i) => `Aus ${i + 2} Teilen: ${pieces - i - 1}.`).join(" ")),
        wl("Zusammenzählen", `Zusammen: ${countDown(pieces)} = **${small} Dreiecke**.`),
      ]
      : what === "Dreiecke"
        ? [
          wl("Kleine Dreiecke oben", `Über der Querlinie liegt ein kleineres Dreieck, das durch die Linien von der Spitze in ${pieces} Teile geteilt ist. Dort findest du ${countDown(pieces)} = ${small} Dreiecke.`),
          wl("Größere Dreiecke", `Die Linien von der Spitze gehen bis ganz nach unten. Bis zur Grundseite gibt es deshalb noch einmal genauso viele, größere Dreiecke: ${small}.`),
          wl("Zusammenzählen", `Zusammen: ${small} + ${small} = **${2 * small} Dreiecke**.`),
        ]
        : [
          wl("Aufbau der Figur", `Unter der Querlinie liegen ${pieces} Vierecke nebeneinander. Über der Querlinie gibt es nur Dreiecke.`),
          wl("Systematisch zählen", "Zähle systematisch: Vierecke aus 1 Teil, aus 2 nebeneinanderliegenden Teilen, aus 3 Teilen …"),
          wl("Zusammenzählen", `Zusammen: ${countDown(pieces)} = **${small} Vierecke**.`),
        ];
    const countRetry = variant === "fan"
      ? `Die kleinsten Dreiecke sind ${pieces}. Zähle jetzt die, die aus zwei benachbarten Streifen bestehen.`
      : what === "Dreiecke"
        ? `Über der Querlinie liegen ${small} Dreiecke. Die Linien gehen aber bis ganz nach unten weiter.`
        : `Unter der Querlinie liegen ${k + 1} Vierecke nebeneinander.`;
    return {
      intro: [fig(baseW + 1, Hh + 2, items.map((i) => shiftItemSimple(i, 0.5, 0)), false)],
      steps: [withWorked({ ...step(
        `Wie viele ${what} findest du in der Figur? Zähle auch die großen, die aus mehreren Teilen bestehen.`,
        [text(`Anzahl ${what}: `, num(answer, { mistakes: ms }))],
        `Beginne links und zähle zuerst die kleinsten ${what}, dann die aus zwei Teilen.`,
        variant === "fan"
          ? `${k + 1} Teile nebeneinander: ${Array.from({ length: k + 1 }, (_, i) => k + 1 - i).join(" + ")} = ${small} Dreiecke.`
          : what === "Dreiecke"
            ? `Oben ${small} Dreiecke (bis zur Querlinie) und ${small} große Dreiecke (bis ganz unten): ${2 * small}.`
            : `Die Vierecke liegen unter der Querlinie: ${Array.from({ length: k + 1 }, (_, i) => k + 1 - i).join(" + ")} = ${small}.`,
      ), hintRetry: countRetry }, worked)],
    };
  }
  const n = randInt(rng, 2, variant === "strip" ? 5 : 3);
  const rows = variant === "strip" ? 1 : 2;
  const cw = randInt(rng, 2, 3), ch = 3;
  const items: FigureItem[] = [poly([[0, 0], [n * cw, 0], [n * cw, rows * ch], [0, rows * ch]])];
  for (let i = 1; i < n; i++) items.push(seg([i * cw, 0], [i * cw, rows * ch]));
  if (rows === 2) items.push(seg([0, ch], [n * cw, ch]));
  const perRow = (n * (n + 1)) / 2;
  const answer = rows === 1 ? perRow : 3 * perRow;
  const ms: Mistake[] = [
    mk(answer + 2, "Manche doppelt gezählt?", "Wahrscheinlich hast du manche Rechtecke doppelt gezählt. Gehe systematisch vor: erst alle aus einem Teil, dann alle aus zwei nebeneinanderliegenden Teilen, und so weiter – immer von links nach rechts."),
    mk(answer - 2, "Es fehlen noch welche.", "Oft vergisst man die großen Rechtecke, die aus mehreren Teilen bestehen. Zähle systematisch: aus einem Teil, aus zwei Teilen, aus drei Teilen … bis zur ganzen Figur."),
    mk(answer + 1, "Doppelt gezählt?", "Wahrscheinlich hast du ein Rechteck doppelt gezählt – zum Beispiel einmal von links und einmal von rechts. Zähle der Reihe nach von links nach rechts, dann kommt jedes nur einmal dran."),
    mk(n * rows, "Das sind nur die kleinen Kästchen. Auch zusammengesetzte Rechtecke zählen.", "Du hast nur die kleinsten Rechtecke gezählt. Auch mehrere nebeneinanderliegende Teile bilden zusammen ein Viereck. Zähle systematisch: aus einem Teil, aus zwei Teilen, aus drei Teilen …"),
    mk(n * rows + 1, "Es fehlen noch die mittelgroßen.", "Du hast die kleinsten Rechtecke und das ganz große gezählt. Dazwischen gibt es noch Rechtecke aus zwei, drei … nebeneinanderliegenden Teilen."),
    ...(rows === 1
      ? [mk(perRow - 1, "Das ganz große vergessen?", "Oft vergisst man das größte Rechteck, das aus allen Teilen zusammen besteht."), mk(2 * n - 1, "Es fehlen noch größere.", "Du hast die Rechtecke aus einem und aus zwei Teilen gezählt. Es gibt aber auch welche aus drei und mehr Teilen – bis hin zum ganzen Streifen.")]
      : [mk(2 * perRow, "Es fehlen die Rechtecke über beide Reihen.", "Du hast in der oberen und in der unteren Reihe gezählt. Es gibt aber auch Rechtecke, die über beide Reihen gehen – zum Beispiel eine ganze Spalte."), mk(perRow, "Das ist nur eine Reihe.", "Du hast nur die Rechtecke in einer Reihe gezählt. Zähle auch die in der anderen Reihe und die, die über beide Reihen gehen.")]),
  ];
  const worked: WorkedLine[] = rows === 1
    ? [
      wl("Aufbau des Streifens", `Der Streifen besteht aus ${n} Teilen nebeneinander. Jedes Teil ist ein Viereck – aber auch mehrere nebeneinanderliegende Teile zusammen.`),
      wl("Systematisch zählen", `Zähle systematisch: Aus 1 Teil: ${n}. ` + Array.from({ length: n - 1 }, (_, i) => `Aus ${i + 2} Teilen: ${n - i - 1}.`).join(" ")),
      wl("Zusammenzählen", `Zusammen: ${countDown(n)} = **${perRow} Vierecke**.`),
    ]
    : [
      wl("Obere Reihe", `In der oberen Reihe liegen ${n} Teile nebeneinander: ${countDown(n)} = ${perRow} Vierecke.`),
      wl("Untere Reihe", `In der unteren Reihe genauso: ${perRow} Vierecke.`),
      wl("Über beide Reihen", `Über beide Reihen hinweg (immer eine ganze Höhe): noch einmal ${perRow} Vierecke.`),
      wl("Zusammenzählen", `Zusammen: ${perRow} + ${perRow} + ${perRow} = **${answer} Vierecke**.`),
    ];
  const countRetry = rows === 1
    ? `Die kleinsten Vierecke sind ${n}. Zähle jetzt die, die aus zwei benachbarten Teilen bestehen.`
    : `In jeder der zwei Reihen liegen ${n} kleine Vierecke nebeneinander. Auch mehrere Teile zusammen bilden ein größeres Viereck.`;
  return {
    intro: [fig(n * cw + 1, rows * ch + 1, items.map((i) => shiftItemSimple(i, 0.5, 0.5)), false)],
    steps: [withWorked({ ...step(
      "Wie viele Vierecke findest du in der Figur? Zähle auch die großen, die aus mehreren Teilen bestehen.",
      [text("Anzahl Vierecke: ", num(answer, { mistakes: ms }))],
      "Beginne links und zähle zuerst die kleinsten Vierecke, dann die aus zwei Teilen.",
      rows === 1
        ? `In einer Reihe mit ${n} Teilen: ${Array.from({ length: n }, (_, i) => n - i).join(" + ")} = ${perRow}.`
        : `Obere Reihe ${perRow}, untere Reihe ${perRow}, über beide Reihen hinweg ${perRow}: zusammen ${answer}.`,
    ), hintRetry: countRetry }, worked)],
  };
}

function shiftItemSimple(item: FigureItem, dx: number, dy: number): FigureItem {
  if (item.k === "segment") return { ...item, from: rp(add(item.from, [dx, dy])), to: rp(add(item.to, [dx, dy])) };
  if (item.k === "polygon") return { ...item, points: item.points.map((p) => rp(add(p, [dx, dy]))) };
  if (item.k === "text" || item.k === "point") return { ...item, at: rp(add(item.at, [dx, dy])) };
  return item;
}

/** Viereck als Figur auf Karopapier (mit Eckpunkt-Beschriftung optional) */
function quadFigure(p: Pt[], labels?: string[]): Content {
  const q = p.map((v) => add(v, [1, 1]));
  const b = bbox(q);
  const items: FigureItem[] = [poly(q, { fill: true })];
  if (labels) {
    const c = mul(q.reduce((s, v) => add(s, v), [0, 0] as Pt), 0.25);
    q.forEach((v, i) => {
      const dir = sub(v, c);
      const l = Math.sqrt(len2(dir)) || 1;
      items.push(txt(add(v, mul(dir, 0.7 / l)), labels[i]));
    });
  }
  return fig(b.maxX + 1.5, b.maxY + 1.5, items.map((i) => shiftItemSimple(i, 0.25, 0.25)));
}

/** Viereck mit eingezeichneten Eigenschaften (Parallel-Pfeile, gleich lange Seiten, rechte Winkel) – für Lösungswege */
function quadShow(p: Pt[], labels?: string[]): Content {
  const q = p.map((v) => add(v, [1.25, 1.25]));
  const b = bbox(q);
  const side = (i: number) => sub(q[(i + 1) % 4], q[i]);
  const L = [0, 1, 2, 3].map((i) => len2(side(i)));
  const items: FigureItem[] = [poly(q, { fill: true })];
  const par02 = isParallel(side(0), side(2)), par13 = isParallel(side(1), side(3));
  const groups: number[] = [];
  L.forEach((v) => { if (!groups.includes(v) && L.filter((w) => w === v).length > 1) groups.push(v); });
  for (let i = 0; i < 4; i++) {
    const extra: Partial<Extract<FigureItem, { k: "segment" }>> = {};
    if ((i % 2 === 0 && par02) || (i % 2 === 1 && par13)) extra.parallel = i % 2 === 0 ? 1 : 2;
    const g = groups.indexOf(L[i]);
    if (g >= 0 && g < 3) extra.ticks = (g + 1) as 1 | 2 | 3;
    items.push(seg(q[i], q[(i + 1) % 4], extra));
  }
  for (let i = 0; i < 4; i++) if (isPerp(side((i + 3) % 4), side(i))) items.push({ k: "right-angle", at: rp(q[i]), a: rp(q[(i + 1) % 4]), b: rp(q[(i + 3) % 4]) });
  if (labels) {
    const c = mul(q.reduce((s, v) => add(s, v), [0, 0] as Pt), 0.25);
    q.forEach((v, i) => { const dir = sub(v, c); const l = Math.sqrt(len2(dir)) || 1; items.push(txt(add(v, mul(dir, 0.7 / l)), labels[i])); });
  }
  return fig(b.maxX + 1.5, b.maxY + 1.5, items);
}

/** Eigenschaften eines Vierecks in Worten (für Lösungswege) */
function quadFacts(p: Pt[]): { sides: string; par: string; angles: string } {
  const side = (i: number) => sub(p[(i + 1) % 4], p[i]);
  const s = [0, 1, 2, 3].map((i) => len2(side(i)));
  const allEq = s.every((v) => v === s[0]);
  const oppEq = s[0] === s[2] && s[1] === s[3];
  const kite = (s[0] === s[1] && s[2] === s[3]) || (s[1] === s[2] && s[3] === s[0]);
  const par02 = isParallel(side(0), side(2)), par13 = isParallel(side(1), side(3));
  const rights = [0, 1, 2, 3].filter((i) => isPerp(side(i), side((i + 1) % 4))).length;
  return {
    sides: allEq ? "Alle vier Seiten haben dasselbe Kästchenmuster – sie sind gleich lang." : oppEq ? "Gegenüberliegende Seiten sind gleich lang, aber nicht alle vier." : kite ? "Je zwei benachbarte Seiten sind gleich lang." : "Nicht alle Seiten sind gleich lang.",
    par: par02 && par13 ? "Beide Paare gegenüberliegender Seiten sind parallel." : par02 || par13 ? "Genau ein Paar gegenüberliegender Seiten ist parallel." : "Keine zwei Seiten sind parallel.",
    angles: rights === 4 ? "Alle vier Winkel sind rechte Winkel." : rights === 0 ? "Es gibt keinen rechten Winkel." : `Es gibt ${rights === 1 ? "einen rechten Winkel" : `${rights} rechte Winkel`}, aber nicht vier.`,
  };
}

/** Warum eine Bezeichnung für ein Viereck nicht (am genauesten) passt */
function quadTypeWhy(fig: string, t: QuadType, actual: QuadType[]): [string, string] {
  const figure = fig.startsWith("Figur");
  const Nom = figure ? fig : "Das Viereck", dat = figure ? fig : "dem Viereck", pron = figure ? "sie" : "es";
  const best = actual[0];
  if (actual.includes(t)) {
    if (best === "Quadrat" && t === "Raute") return [`${Nom} ist mehr als eine Raute.`, `Steht ein Viereck schräg auf der Spitze, hält man es leicht für eine Raute. ${Nom} hat zwar vier gleich lange Seiten – schau aber auch auf die Winkel: Laufen zwei Seiten an einer Ecke genau quer zueinander (gedrehtes Kästchenmuster)? Ein gedrehtes Viereck behält seinen Namen.`];
    if (best === "Rechteck" && t === "Parallelogramm") return [`${Nom} ist mehr als ein Parallelogramm.`, `Liegt ein Viereck schräg, erkennt man seine rechten Winkel schwerer. Prüfe an einer Ecke mit den Kästchenmustern: Ist das eine Muster das gedrehte andere? Ein gedrehtes Viereck behält seinen Namen.`];
    return [`${Nom} ist auch ${QUAD_ARTICLE[t]} – aber nicht am genauesten.`, `${Nom} hat zwar ${DEF_PROP[t]} und ist deshalb auch ${QUAD_ARTICLE[t]}. Gefragt ist aber die genaueste Bezeichnung: Hat ${pron} noch eine besondere Eigenschaft mehr – gleich lange Seiten, rechte Winkel oder zwei Paare paralleler Seiten?`];
  }
  return [`${Nom} ist kein${QUAD_ARTICLE[t].startsWith("eine") ? "e" : ""} ${t}.`, `${EIN[t]} braucht ${DEF_PROP[t]}. Prüfe an ${dat} mit den Kästchenmustern der Seiten: Hat ${pron} das? Gleich lange Seiten haben dasselbe Kästchenmuster (auch gedreht), parallele Seiten dieselbe Richtung.`];
}

const QUAD_DAT: Record<QuadType, string> = { Quadrat: "einem Quadrat", Rechteck: "einem Rechteck", Raute: "einer Raute", Parallelogramm: "einem Parallelogramm", Trapez: "einem Trapez", Drachenviereck: "einem Drachenviereck" };

const TYPE_REASON: Record<QuadType, string> = {
  Quadrat: "vier gleich lange Seiten und vier rechte Winkel",
  Rechteck: "vier rechte Winkel, aber nicht alle Seiten gleich lang",
  Raute: "vier gleich lange Seiten, aber keine rechten Winkel",
  Parallelogramm: "zwei Paare paralleler Seiten, aber keine rechten Winkel und nicht alle Seiten gleich lang",
  Trapez: "nur ein Paar paralleler Seiten",
  Drachenviereck: "zwei Paare gleich langer Nachbarseiten, aber keine parallelen Seiten",
};

function viereckeArtenErkennen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const type = pick(rng, ["Quadrat", "Rechteck", "Raute"] as QuadType[]);
    const q = makeQuad(rng, type, false, 8);
    const sides = type === "Rechteck" ? 1 : 0;
    const right = type === "Raute" ? 1 : 0;
    const b = bbox(q);
    const w = b.maxX - b.minX, h = b.maxY - b.minY;
    const sv = sub(q[1], q[0]);
    const sideLine = type === "Raute" ? `Die Seiten sind schräg. Jede Seite geht ${pattern(sv)} (oder dasselbe gedreht) – alle vier Seiten sind gleich lang.` : (w === h ? `Die Seiten liegen auf den Gitterlinien. Alle vier Seiten sind ${w} Kästchen lang.` : `Die Seiten liegen auf den Gitterlinien: zwei Seiten sind ${w} Kästchen lang, zwei sind ${h} Kästchen lang.`);
    const sidesSel = selM(["ja", "nein"], sides, [
      ["ja", "Zähle die Kästchen an einer langen und an einer kurzen Seite.", "Du hast gedacht, alle vier Seiten sind gleich lang. Zähle die Kästchen an zwei Seiten, die an einer Ecke zusammenstoßen, und vergleiche die beiden Zahlen."],
      ["nein", "Vergleiche die Seiten noch einmal genau.", type === "Raute"
        ? "Bei schrägen Seiten zählst du das Kästchenmuster: wie viele Kästchen nach rechts und wie viele nach oben oder unten. Haben alle vier Seiten dasselbe Muster (auch gedreht), sind sie gleich lang."
        : "Zähle an jeder der vier Seiten die Kästchen und vergleiche alle vier Zahlen."],
    ]);
    const rightSel = selM(["ja", "nein"], right, [
      ["ja", "Schau dir die Ecken genau an.", "Ein rechter Winkel entsteht, wenn zwei Seiten genau entlang der Gitterlinien quer zueinander laufen – wie die Ecke eines Blatts. Laufen die Seiten hier entlang der Gitterlinien?"],
      ["nein", "Die Seiten laufen entlang der Gitterlinien.", "Die Seiten dieses Vierecks liegen auf den Gitterlinien: eine waagerecht, die nächste genau von oben nach unten. Welchen Winkel bilden zwei solche Seiten an einer Ecke?"],
    ]);
    const names3 = ["ein Quadrat", "ein Rechteck", "eine Raute"];
    const nameWhy: Record<string, [string, string]> = {
      "ein Quadrat": type === "Rechteck" ? ["Für ein Quadrat müssen alle Seiten gleich lang sein.", "Ein Quadrat braucht vier gleich lange Seiten und vier rechte Winkel. Schau dir deine Antwort in der ersten Frage an: Sind hier alle vier Seiten gleich lang?"] : ["Für ein Quadrat braucht man vier rechte Winkel.", "Ein Quadrat braucht vier gleich lange Seiten und vier rechte Winkel. Schau dir deine Antwort in der ersten Frage an: Hat dieses Viereck rechte Winkel?"],
      "ein Rechteck": type === "Quadrat" ? ["Stimmt auch – aber es gibt eine genauere Bezeichnung.", "Jedes Quadrat ist auch ein Rechteck. Gefragt ist aber die genaueste Bezeichnung. Prüfe: Hat das Viereck außer den rechten Winkeln noch eine besondere Eigenschaft?"] : ["Ein Rechteck braucht vier rechte Winkel.", "Ein Rechteck hat vier rechte Winkel. Schau dir die Ecken dieses Vierecks an: Laufen die Seiten entlang der Gitterlinien?"],
      "eine Raute": type === "Quadrat" ? ["Stimmt auch – aber es gibt eine genauere Bezeichnung.", "Jedes Quadrat ist auch eine Raute. Gefragt ist aber die genaueste Bezeichnung. Prüfe: Hat das Viereck außer den gleich langen Seiten noch eine besondere Eigenschaft?"] : ["Eine Raute braucht vier gleich lange Seiten.", "Eine Raute hat vier gleich lange Seiten. Schau dir deine Antwort in der ersten Frage an: Sind hier alle Seiten gleich lang?"],
    };
    const nameSel = selM(names3, ["Quadrat", "Rechteck", "Raute"].indexOf(type), names3.map((nm): OptWhy => [nm, ...nameWhy[nm]]));
    return {
      intro: [quadFigure(q)],
      steps: [
        withWorked(step(
          "Untersuche das Viereck auf dem Karopapier.",
          [text("Alle vier Seiten sind gleich lang: ", sidesSel), text("Das Viereck hat vier rechte Winkel: ", rightSel)],
          "Zähle die Kästchen an den Seiten: Sind alle vier gleich lang? Rechte Winkel erkennst du an den Gitterlinien.",
          type === "Quadrat" ? "Vier gleich lange Seiten und vier rechte Winkel." : type === "Rechteck" ? "Vier rechte Winkel, aber nicht alle Seiten gleich lang." : "Vier gleich lange Seiten, aber keine rechten Winkel.",
        ), [
          wl("Seiten vergleichen", sideLine),
          wl("Winkel prüfen", type === "Raute" ? "Die Seiten laufen schräg zu den Gitterlinien. An den Ecken entstehen keine rechten Winkel." : "Die Seiten laufen entlang der Gitterlinien, waagerecht und genau von oben nach unten. An jeder Ecke entsteht ein rechter Winkel.", [quadShow(q)]),
          wl("Eigenschaften festhalten", `Also: gleich lange Seiten – **${sides === 0 ? "ja" : "nein"}**, vier rechte Winkel – **${right === 0 ? "ja" : "nein"}**.`),
        ]),
        withWorked(step(
          "Wie heißt das Viereck genau?",
          [text("Das Viereck ist ", nameSel, ".")],
          "Vergleiche deine beiden Antworten: Welche Bezeichnung passt zu genau diesen Eigenschaften?",
          `Es ist ${QUAD_ARTICLE[type]}.`,
        ), [
          wl("Merkmale der Arten", "Quadrat: vier gleich lange Seiten und vier rechte Winkel. Rechteck: vier rechte Winkel. Raute: vier gleich lange Seiten."),
          wl("Viereck prüfen", `Das Viereck hat ${TYPE_REASON[type]}.`),
          wl("Genaueste Bezeichnung", `Also ist es **${QUAD_ARTICLE[type]}**.` + (type === "Quadrat" ? " Es ist zwar auch ein Rechteck und eine Raute, aber „Quadrat“ ist die genaueste Bezeichnung." : "")),
        ]),
      ],
    };
  }
  if (level === 2) {
    const types = sample(rng, [...QUAD_TYPES], 3);
    const quads: Pt[][] = [];
    const subs: Sub[] = types.map((t, i) => {
      const q = makeQuad(rng, t, rng() < 0.7, 6);
      quads.push(q);
      const b = bbox(q);
      return { items: [poly(q, { fill: true })], w: b.maxX, h: b.maxY, label: LETTERS_ABC[i] };
    });
    const a = arrange(subs, 3, 3);
    const extra = pick(rng, QUAD_TYPES.filter((t) => !types.includes(t)));
    const right = shuffle(rng, [...types, extra]);
    const ms: [number, number, string, string][] = [];
    types.forEach((_, i) => right.forEach((r, j) => { if (r !== types[i]) ms.push([i, j, ...quadTypeWhy(`Figur ${LETTERS_ABC[i]}`, r, quadTypes(quads[i]))]); }));
    return {
      intro: [{ t: "figure", width: a.width, height: a.height, grid: true, items: a.items }],
      steps: [withWorked(step(
        "Ordne jedem Viereck seine genaueste Bezeichnung zu.",
        [withMatch({ t: "match", left: ["A", "B", "C"], right, answer: types.map((t) => right.indexOf(t)) }, ms)],
        "Beginne bei Figur A mit den Seitenlängen und prüfe dann die Winkel.",
        types.map((t, i) => `${LETTERS_ABC[i]}: ${t}`).join(" · "),
      ), [
        wl("Merkmale prüfen", "Prüfe bei jedem Viereck mit den Kästchenmustern der Seiten: Welche Seiten sind gleich lang? Welche sind parallel? Gibt es rechte Winkel?"),
        ...types.map((t, i) => wl("Figuren benennen", `Figur ${LETTERS_ABC[i]}: ${TYPE_REASON[t]} → **${t}**.`)),
        wl("Übrig bleibt", `„${extra}“ bleibt übrig – dazu passt keine Figur.`),
      ])],
    };
  }
  const type = pick(rng, ["Quadrat", "Rechteck", "Raute", "Parallelogramm", "Quadrat", "Raute"] as QuadType[]);
  const q = makeQuad(rng, type, true, 8);
  const general = QUAD_IS_A[type].filter((t) => t !== type);
  const facts = quadFacts(q);
  const actual = quadTypes(q);
  return {
    intro: [quadFigure(q)],
    steps: [withWorked(step(
      "Welche Bezeichnung beschreibt das Viereck am genauesten?",
      [withOptFn({ t: "choice", options: [...QUAD_TYPES], answer: [QUAD_TYPES.indexOf(type)] }, (o) => quadTypeWhy("das Viereck", o as QuadType, actual))],
      "Prüfe die Seitenlängen und die Winkel: Welche Bezeichnung passt genau?",
      `Es ist ${QUAD_ARTICLE[type]}. ` + (general.length ? `Es ist zwar auch ${general.map((t) => QUAD_ARTICLE[t]).join(", ")}, aber „${type}“ sagt am meisten.` : ""),
    ), [
      wl("Seiten", `Seiten: ${facts.sides} Zähle bei schrägen Seiten das Kästchenmuster.`),
      wl("Parallele und Winkel", `Parallele: ${facts.par} Winkel: ${facts.angles}`, [quadShow(q)]),
      wl("Art bestimmen", `Das passt genau zu ${QUAD_DAT[type]}: ${TYPE_REASON[type]}.`),
      wl("Genaueste Bezeichnung", `Also: **${type}**.` + (general.length ? ` Es ist zwar auch ${general.map((t) => QUAD_ARTICLE[t]).join(", ")} – aber „${type}“ sagt am meisten.` : "")),
    ])],
  };
}

// Eigenschaften

interface QuadProp { text: string; has: QuadType[] }
const QUAD_PROPS: QuadProp[] = [
  { text: "vier gleich lange Seiten", has: ["Quadrat", "Raute"] },
  { text: "vier rechte Winkel", has: ["Quadrat", "Rechteck"] },
  { text: "zwei Paare zueinander paralleler Seiten", has: ["Quadrat", "Rechteck", "Raute", "Parallelogramm"] },
  { text: "mindestens zwei zueinander parallele Seiten", has: ["Quadrat", "Rechteck", "Raute", "Parallelogramm", "Trapez"] },
  { text: "gegenüberliegende Seiten, die gleich lang sind", has: ["Quadrat", "Rechteck", "Raute", "Parallelogramm"] },
  { text: "zwei Paare gleich langer benachbarter Seiten", has: ["Quadrat", "Raute", "Drachenviereck"] },
];

/** Warum ein Viereck eine Eigenschaft NICHT immer hat */
const lacksWhy = (t: QuadType, prop: string): [string, string] => [`Nicht ${JEDES[t].replace(/^Jede(s)?/, (m) => m.toLowerCase())} hat ${prop}.`,
  `${EIN[t]} muss nur ${DEF_PROP[t]} haben. Stell dir ${QUAD_ARTICLE[t]} vor, ${REL[t][0]} sonst nichts Besonderes hat. Hat ${REL[t][1]} dann ${prop}? Wenn nicht, gilt die Eigenschaft nicht immer.`];

/** Welche Vierecksart eine Eigenschaft „ausmacht“ (daraus folgt sie für alle besonderen Fälle) */
const PROP_CORE: Record<string, QuadType> = {
  "vier gleich lange Seiten": "Raute", "vier rechte Winkel": "Rechteck", "zwei Paare zueinander paralleler Seiten": "Parallelogramm",
  "mindestens zwei zueinander parallele Seiten": "Trapez", "gegenüberliegende Seiten, die gleich lang sind": "Parallelogramm", "zwei Paare gleich langer benachbarter Seiten": "Drachenviereck",
};
const besonderes = (t: QuadType) => (QUAD_ARTICLE[t].startsWith("eine") ? `eine besondere ${t}` : `ein besonderes ${t}`);
/** Begründung, warum t die Eigenschaft prop immer hat (über den Oberbegriff) */
function hasReason(t: QuadType, prop: string): string {
  const core = PROP_CORE[prop];
  if (!core || core === t) return `Das gehört zu dem, was ${ein(t)} ausmacht.`;
  // nächster Oberbegriff, der die Eigenschaft immer hat
  const holder = QUAD_PROPS.find((q) => q.text === prop)?.has ?? [];
  const g = QUAD_IS_A[t].find((x) => x !== t && holder.includes(x));
  if (g && g !== core) return `${JEDES[t]} ist ${besonderes(g)} – und ${jedes(g)} hat ${prop}${prop === "mindestens zwei zueinander parallele Seiten" ? " (es hat sogar zwei Paare)" : ""}.`;
  const extra = prop === "gegenüberliegende Seiten, die gleich lang sind" ? " Im Parallelogramm sind gegenüberliegende Seiten gleich lang." : "";
  return `${JEDES[t]} ist ${besonderes(core)} – und ${jedes(core)} hat ${prop}.${extra}`;
}
/** Warum ein Viereck eine Eigenschaft doch immer hat */
const hasWhy = (t: QuadType, prop: string): [string, string] => [`${JEDES[t]} hat ${prop}.`, `${hasReason(t, prop)} Also gilt die Eigenschaft ohne Ausnahme.`];
/** richtige Option vergessen: t hat prop immer */
const forgotHas = (t: QuadType, prop: string): [string, string] => [`${t === "Raute" ? "Die" : "Das"} ${t} gehört auch dazu.`, `${hasReason(t, prop)} Denk an die besonderen Fälle: Ein besonderes Viereck hat alle Eigenschaften seiner Oberbegriffe.`];

function eigenschaftenZuordnen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
    const mode = pick(rng, ["one", "one", "not", "two", "two", "type"]);
    const defList = wl("Pflicht-Eigenschaften", "Die Pflicht-Eigenschaften: " + QUAD_TYPES.map((t) => `${t}: ${DEF_PROP[t]}`).join(" · ") + ".");
    if (mode === "type") {
      const t = pick(rng, [...QUAD_TYPES]);
      const has = QUAD_PROPS.filter((p) => p.has.includes(t)).map((p) => cap(p.text));
      return {
        steps: [withWorked(step(
          `Welche Eigenschaften hat ${QUAD_ARTICLE[t]} immer? Wähle alle aus.`,
          [withMissing(withOptFn(multiChoice(rng, has, QUAD_PROPS.map((p) => cap(p.text))), (o) => lacksWhy(t, o.charAt(0).toLowerCase() + o.slice(1))), (o) => { const pr = o.charAt(0).toLowerCase() + o.slice(1); return [`„${o}“ gehört auch dazu.`, `${hasReason(t, pr)} Also hat ${ein(t)} immer auch ${pr}.`]; })],
          `Was macht ${QUAD_ARTICLE[t]} aus, und welche Eigenschaften folgen daraus?`,
          `${EIN[t]} hat immer: ${has.join(", ")}.`,
        ), [
          wl("Pflicht-Eigenschaft", `${EIN[t]} hat immer ${DEF_PROP[t]}.`),
          wl("Eigenschaften prüfen", "Prüfe jede Eigenschaft: Folgt sie daraus – bei jedem solchen Viereck, ohne Ausnahme? " + QUAD_PROPS.map((p) => `${cap(p.text)}: ${p.has.includes(t) ? "ja" : "nein"}`).join(" · ") + "."),
          wl("Eigenschaften festhalten", `Also hat ${QUAD_ARTICLE[t]} immer: **${has.join("**, **")}**.`),
        ])],
      };
    }
    if (mode === "two") {
      for (;;) {
        const [p1, p2] = sample(rng, QUAD_PROPS, 2);
        const both = QUAD_TYPES.filter((t) => p1.has.includes(t) && p2.has.includes(t));
        if (!both.length) continue;
        return {
          steps: [withWorked(step(
            `Welche Vierecke haben immer ${p1.text} und ${p2.text}? Wähle alle aus.`,
            [withMissing(withOptFn(multiChoice(rng, both, [...QUAD_TYPES]), (o) => lacksWhy(o as QuadType, p1.has.includes(o as QuadType) ? p2.text : p1.text)), (o) => [`${o === "Raute" ? "Die" : "Das"} ${o} gehört auch dazu.`, `${hasReason(o as QuadType, p1.text)} ${hasReason(o as QuadType, p2.text)}`])],
            `Prüfe zuerst „${p1.text}“, dann „${p2.text}“: Welche Vierecke erfüllen beides?`,
            `${cap(p1.text)}: ${p1.has.join(", ")} · ${p2.text}: ${p2.has.join(", ")} → beides: ${both.join(", ")}.`,
          ), [
            defList,
            wl("Erste Eigenschaft", `Immer ${p1.text}: ${p1.has.join(", ")}.`),
            wl("Zweite Eigenschaft", `Immer ${p2.text}: ${p2.has.join(", ")}.`),
            wl("Beides erfüllt", `Beides haben: **${both.join("**, **")}**.`),
          ])],
        };
      }
    }
    const prop = pick(rng, QUAD_PROPS);
    const not = mode === "not";
    const correct = not ? QUAD_TYPES.filter((t) => !prop.has.includes(t)) : prop.has;
    return {
      steps: [withWorked(step(
        not ? `Welche Vierecke haben nicht immer ${prop.text}? Wähle alle aus.` : `Welche Vierecke haben immer ${prop.text}? Wähle alle aus.`,
        [withMissing(withOptFn(multiChoice(rng, correct, [...QUAD_TYPES]), (o) => (not ? hasWhy(o as QuadType, prop.text) : lacksWhy(o as QuadType, prop.text))), (o) => (not
          ? [`${o === "Raute" ? "Die" : "Das"} ${o} gehört auch dazu.`, `${EIN[o as QuadType]} muss nur ${DEF_PROP[o as QuadType]} haben. Stell dir ${QUAD_ARTICLE[o as QuadType]} vor, ${REL[o as QuadType][0]} sonst nichts Besonderes hat: Hat ${REL[o as QuadType][1]} dann ${prop.text}? Nicht unbedingt – also nicht immer.`]
          : forgotHas(o as QuadType, prop.text)))],
        not ? `Bei welchen Arten garantiert die feste Eigenschaft ${prop.text} nicht?` : `Bei welchen Arten gehören ${prop.text} schon zur festen Eigenschaft?`,
        `Immer ${prop.text}: ${prop.has.join(", ")}.` + (not ? ` Nicht immer: ${correct.join(", ")}.` : ""),
      ), [
        defList,
        wl("Frage stellen", `Frage bei jedem Viereck: Folgt „${prop.text}“ aus seiner Pflicht-Eigenschaft – ohne Ausnahme?`),
        wl("Arten sortieren", `Immer ${prop.text}: ${prop.has.join(", ")}. Nicht immer: ${QUAD_TYPES.filter((t) => !prop.has.includes(t)).join(", ")}.`),
        wl("Gesuchte Arten", `Gesucht: ${not ? "nicht immer" : "immer"} → **${correct.join("**, **")}**.`),
      ])],
    };
  }
  if (level === 2) {
    for (;;) {
      const target = pick(rng, [...QUAD_TYPES]);
      const lits = shuffle(rng, QUAD_PROPS.map((p) => ({ p, pos: p.has.includes(target) })));
      const chosen: typeof lits = [];
      let remaining = QUAD_TYPES.filter((t) => t !== target);
      for (const l of lits) {
        if (chosen.length >= 4) break;
        const keep = remaining.filter((t) => l.p.has.includes(t) === l.pos);
        if (keep.length < remaining.length || chosen.length < 2) { chosen.push(l); remaining = keep; }
        if (!remaining.length && chosen.length >= 3) break;
      }
      if (remaining.length) continue;
      const lines = chosen.map((l) => (l.pos ? `Ich habe ${l.p.text}.` : `Ich habe nicht immer ${l.p.text}.`));
      if (chosen.every((l) => !l.pos)) continue;
      const clueWhy = (o: string): [string, string] | null => {
        const t = o as QuadType;
        const idx = chosen.findIndex((l) => l.p.has.includes(t) !== l.pos);
        if (idx < 0) return null;
        const l = chosen[idx];
        return [`Passt nicht zum Satz „${lines[idx]}“`, `${EIN[t]} ${l.pos ? `hat nicht immer ${l.p.text}` : `hat immer ${l.p.text}`}. Deshalb passt ${QUAD_ARTICLE[t]} nicht zum Satz „${lines[idx]}“ Streiche nach jedem Satz alle Vierecke, die nicht passen.`];
      };
      let left = [...QUAD_TYPES] as QuadType[];
      const elim = chosen.map((l, i) => { left = left.filter((t) => l.p.has.includes(t) === l.pos); return wl("Arten streichen", `„${lines[i]}“ → es bleiben: ${left.join(", ")}.`); });
      return {
        intro: [text("Wer bin ich? " + lines.join(" "))],
        steps: [withWorked(step(
          "Welches besondere Viereck ist gemeint?",
          [withOptFn({ t: "choice", options: [...QUAD_TYPES], answer: [QUAD_TYPES.indexOf(target)] }, clueWhy)],
          `Beginne mit „${lines[0]}“ und streiche alle Vierecke, die dazu nicht passen.`,
          `Nur ${QUAD_ARTICLE[target].replace(/^ein(e)? /, "das ").replace("das Raute", "die Raute")} passt zu allen Angaben: ${target}.`,
        ), [
          wl("Mit allen Arten beginnen", "Beginne mit allen sechs Vierecken und streiche nach jedem Satz die, die nicht passen."),
          ...elim,
          wl("Was übrig bleibt", `Übrig bleibt nur: **${target}**.`),
        ])],
      };
    }
  }
  const type = pick(rng, [...QUAD_TYPES]);
  const q = makeQuad(rng, type, rng() < 0.6, 8);
  const all = quadTypes(q);
  const facts = quadFacts(q);
  return {
    intro: [quadFigure(q)],
    steps: [withWorked(step(
      "Welche Bezeichnungen passen zu diesem Viereck? Wähle alle aus.",
      [withMissing(withOptFn(multiChoice(rng, all, [...QUAD_TYPES]), (o) => [`Das Viereck ist kein${QUAD_ARTICLE[o as QuadType].startsWith("eine") ? "e" : ""} ${o}.`, `${EIN[o as QuadType]} braucht ${DEF_PROP[o as QuadType]}. Prüfe am Viereck mit den Kästchenmustern der Seiten: Hat es das wirklich?`]), (o) => [`Das Viereck ist auch ${QUAD_ARTICLE[o as QuadType]}.`, o === type ? `Prüfe die Kästchenmuster der Seiten: gleich lang? parallel? rechte Winkel? Welche Vierecksart passt genau?` : `${EIN[o as QuadType]} braucht ${DEF_PROP[o as QuadType]}. Das hat dieses Viereck auch – es kann sogar noch mehr. Ein besonderes Viereck gehört zu allen Arten, deren Eigenschaften es hat.`])],
      "Prüfe jede Vierecksart einzeln mit ihrer Eigenschaft: gleich lange Seiten, parallele Seiten, rechte Winkel.",
      `Das Viereck ist ${QUAD_ARTICLE[type]}. Damit ist es auch: ${all.join(", ")}.`,
    ), [
      wl("Viereck untersuchen", `Untersuche das Viereck: ${facts.sides} ${facts.par} ${facts.angles}`, [quadShow(q)]),
      wl("Arten prüfen", "Prüfe jede Vierecksart mit ihrer Pflicht-Eigenschaft: " + QUAD_TYPES.map((t) => `${t}: ${all.includes(t) ? "ja" : "nein"}`).join(" · ") + "."),
      wl("Bezeichnungen sammeln", `Das Viereck ist ${QUAD_ARTICLE[type]}. Damit passen: **${all.join("**, **")}**.`),
    ])],
  };
}

// Hierarchie

const DEF_PROP: Record<QuadType, string> = {
  Quadrat: "vier gleich lange Seiten und vier rechte Winkel",
  Rechteck: "vier rechte Winkel",
  Raute: "vier gleich lange Seiten",
  Parallelogramm: "zwei Paare zueinander paralleler Seiten",
  Trapez: "zwei zueinander parallele Seiten",
  Drachenviereck: "zwei Paare gleich langer benachbarter Seiten",
};
const JEDES: Record<QuadType, string> = { Quadrat: "Jedes Quadrat", Rechteck: "Jedes Rechteck", Raute: "Jede Raute", Parallelogramm: "Jedes Parallelogramm", Trapez: "Jedes Trapez", Drachenviereck: "Jedes Drachenviereck" };
const EIN: Record<QuadType, string> = { Quadrat: "Ein Quadrat", Rechteck: "Ein Rechteck", Raute: "Eine Raute", Parallelogramm: "Ein Parallelogramm", Trapez: "Ein Trapez", Drachenviereck: "Ein Drachenviereck" };

const isA = (x: QuadType, y: QuadType) => QUAD_IS_A[x].includes(y);
/** Relativ- und Personalpronomen je Vierecksart */
const REL: Record<QuadType, [string, string]> = { Quadrat: ["das", "es"], Rechteck: ["das", "es"], Raute: ["die", "sie"], Parallelogramm: ["das", "es"], Trapez: ["das", "es"], Drachenviereck: ["das", "es"] };
const QUAD_GEN: Record<QuadType, string> = { Quadrat: "eines Quadrats", Rechteck: "eines Rechtecks", Raute: "einer Raute", Parallelogramm: "eines Parallelogramms", Trapez: "eines Trapezes", Drachenviereck: "eines Drachenvierecks" };
const ein = (t: QuadType) => EIN[t].charAt(0).toLowerCase() + EIN[t].slice(1);
const jedes = (t: QuadType) => JEDES[t].charAt(0).toLowerCase() + JEDES[t].slice(1);

/** Pflicht-Eigenschaften je Vierecksart als Bausteine und was jede Art immer hat */
type QComp = "gleich" | "rechte" | "par2" | "par1" | "kite";
const COMP_TEXT: Record<QComp, string> = { gleich: "vier gleich lange Seiten", rechte: "vier rechte Winkel", par2: "zwei Paare zueinander paralleler Seiten", par1: "zwei zueinander parallele Seiten", kite: "zwei Paare gleich langer benachbarter Seiten" };
const DEF_COMPS: Record<QuadType, QComp[]> = { Quadrat: ["gleich", "rechte"], Rechteck: ["rechte"], Raute: ["gleich"], Parallelogramm: ["par2"], Trapez: ["par1"], Drachenviereck: ["kite"] };
const ALWAYS: Record<QuadType, QComp[]> = { Quadrat: ["gleich", "rechte", "par2", "par1", "kite"], Rechteck: ["rechte", "par2", "par1"], Raute: ["gleich", "par2", "par1", "kite"], Parallelogramm: ["par2", "par1"], Trapez: ["par1"], Drachenviereck: ["kite"] };
/** Was x von der Pflicht-Eigenschaft von y immer hat bzw. nicht immer hat */
const splitComps = (x: QuadType, y: QuadType) => ({ has: DEF_COMPS[y].filter((c) => ALWAYS[x].includes(c)).map((c) => COMP_TEXT[c]), lacks: DEF_COMPS[y].filter((c) => !ALWAYS[x].includes(c)).map((c) => COMP_TEXT[c]) });
/** „x hat nicht immer …“ eindeutig formuliert (bei zusammengesetzter Eigenschaft: „zwar immer …, aber nicht immer …“) */
function notAlways(x: QuadType, y: QuadType): string {
  const { has, lacks } = splitComps(x, y);
  return has.length ? `${EIN[x]} hat zwar immer ${has.join(" und ")}, aber nicht immer ${lacks.join(" und ")}.` : `${EIN[x]} hat nicht immer ${lacks.join(" und ")}.`;
}
const cap1 = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

function hierarchie(level: Level, rng: Rng): Draft {
  const pool: QuadType[][] = { 1: [["Quadrat", "Rechteck"], ["Quadrat", "Rechteck"], ["Quadrat", "Raute"]], 2: [["Rechteck", "Parallelogramm"], ["Parallelogramm", "Trapez"], ["Rechteck", "Trapez"], ["Quadrat", "Parallelogramm"]], 3: [["Raute", "Drachenviereck"], ["Raute", "Rechteck"], ["Rechteck", "Drachenviereck"], ["Quadrat", "Drachenviereck"], ["Raute", "Parallelogramm"], ["Drachenviereck", "Trapez"], ["Raute", "Trapez"], ["Quadrat", "Trapez"]] }[level] as QuadType[][];
  /** Gegenbeispiel-Frage: nur nach dem fragen, was fehlt */
  const counterQ = (x: QuadType, y: QuadType) => `Stell dir ${ein(x)} vor, ${REL[x][0]} nur ${DEF_PROP[x]} hat und sonst nichts Besonderes. Hat ${REL[x][1]} dann auch ${splitComps(x, y).lacks.join(" und ")}?`;
  const okReason = (x: QuadType, y: QuadType) => (x === "Quadrat" && y === "Rechteck" ? "Ein Quadrat hat vier rechte Winkel – das reicht für ein Rechteck. Seine Seiten dürfen alle gleich lang sein." : `${EIN[x]} hat immer ${DEF_PROP[y]} – das reicht für ${QUAD_ARTICLE[y]}.`);
  if (level < 3) {
    type HSt = { s: string; ok: boolean; why: string; reason: string; hint: string };
    const dat = (x: QuadType) => ein(x).replace(/^eine /, "einer ").replace(/^ein /, "einem ");
    const isHint = (x: QuadType, y: QuadType) => `Prüfe: Hat ${jedes(x)} auch, was ${ein(y)} haben muss?`;
    const hasHint = (x: QuadType, y: QuadType) => {
      const miss = splitComps(x, y).lacks;
      return `Prüfe an ${dat(x)}: Hat ${REL[x][1]} auch ${miss.length ? miss.join(" und ") : DEF_PROP[y]}?`;
    };
    const isWhy = (x: QuadType, y: QuadType, ok: boolean): Pick<HSt, "why" | "reason"> => ({
      why: ok
        ? `Was braucht ${ein(y)}? ${cap1(DEF_PROP[y])}. Und was hat ${jedes(x)} immer? ${cap1(DEF_PROP[x])}. Steckt das eine schon im anderen?${y === "Rechteck" ? " Viele denken, ein Rechteck braucht zwei lange und zwei kurze Seiten – es braucht aber nur vier rechte Winkel." : ""}`
        : `Suche ein Gegenbeispiel. ${counterQ(x, y)}`,
      reason: ok ? okReason(x, y) : notAlways(x, y),
    });
    const statements: HSt[] = [];
    for (const [x, y] of pool) {
      statements.push({ s: `${JEDES[x]} ist ${QUAD_ARTICLE[y].replace(/^ein/, "ein").replace(/^eine/, "eine")}.`, ok: isA(x, y), ...isWhy(x, y, isA(x, y)), hint: isHint(x, y) });
      statements.push({ s: `${JEDES[y]} ist ${QUAD_ARTICLE[x]}.`, ok: isA(y, x), ...isWhy(y, x, isA(y, x)), hint: isHint(y, x) });
      statements.push({ s: `${EIN[x]} hat immer ${DEF_PROP[y]}.`, ok: isA(x, y), ...isWhy(x, y, isA(x, y)), hint: hasHint(x, y) });
      statements.push({ s: `${EIN[y]} hat immer ${DEF_PROP[x]}.`, ok: isA(y, x), ...isWhy(y, x, isA(y, x)), hint: hasHint(y, x) });
    }
    if (level === 1) statements.push(
      { s: "Es gibt Rechtecke, die auch Quadrate sind.", ok: true, why: "Stell dir ein Rechteck vor, dessen Seiten zufällig alle gleich lang sind. Welche Eigenschaften hat es dann?", reason: "Ein Rechteck mit vier gleich langen Seiten ist ein Quadrat.", hint: "Prüfe: Gibt es ein Rechteck, dessen Seiten alle gleich lang sind?" },
      { s: "Kein Quadrat ist ein Rechteck.", ok: false, why: "Viele denken, ein Rechteck braucht zwei lange und zwei kurze Seiten. Es braucht aber nur vier rechte Winkel. Hat ein Quadrat vier rechte Winkel?", reason: "Jedes Quadrat hat vier rechte Winkel und ist deshalb ein Rechteck.", hint: "Prüfe: Hat ein Quadrat vier rechte Winkel?" },
    );
    else statements.push(
      { s: "Es gibt Trapeze, die auch Parallelogramme sind.", ok: true, why: "Ein Trapez braucht zwei parallele Seiten. Kann ein Trapez auch zwei Paare paralleler Seiten haben? Stell dir ein Rechteck vor.", reason: "Ein Trapez mit zwei Paaren paralleler Seiten ist ein Parallelogramm.", hint: "Prüfe: Gibt es ein Trapez mit zwei Paaren paralleler Seiten?" },
      { s: "Kein Rechteck ist ein Trapez.", ok: false, why: "Ein Trapez braucht zwei zueinander parallele Seiten. Prüfe: Hat ein Rechteck parallele Seiten?", reason: "Ein Rechteck hat parallele Seiten und ist deshalb auch ein Trapez.", hint: "Prüfe: Hat ein Rechteck zwei zueinander parallele Seiten?" },
    );
    const uniq = [...new Map(statements.map((s) => [s.s, s])).values()];
    const chosen = sample(rng, uniq, 3);
    if (chosen.every((c) => c.ok) || chosen.every((c) => !c.ok)) chosen[2] = uniq.find((u) => u.ok !== chosen[0].ok && !chosen.includes(u)) ?? chosen[2];
    return {
      steps: [withWorked(step(
        "Stimmt die Aussage? Wähle aus.",
        chosen.map((c) => text(c.s + " ", stimmtSel(c.ok, c.ok ? "Vergleiche die Eigenschaften genau." : "Suche ein Gegenbeispiel.", c.why))),
        chosen[0].hint,
        chosen.map((c) => `${c.s} → ${c.ok ? "stimmt" : "stimmt nicht"}`).join(" · "),
      ), [
        wl("Vorgehen", "Ein Viereck gehört zu einer Art, wenn es hat, was diese Art haben muss. Prüfe also bei jeder Aussage: Hat jedes Viereck der ersten Art auch das, was die zweite Art haben muss?"),
        ...chosen.map((c, i) => wl(`Aussage ${i + 1}`, `„${c.s}“ ${c.reason} → **${c.ok ? "stimmt" : "stimmt nicht"}**.`)),
      ])],
    };
  }
  // Antwortquote: „recht“ und „nicht recht“ etwa gleich oft (viele Paare sind in beiden Richtungen falsch)
  const orient = pool.flatMap(([a, b]) => [[a, b], [b, a]] as [QuadType, QuadType][]);
  const wantOk = rng() < 0.5;
  const [x, y] = pick(rng, orient.filter(([p, q]) => isA(p, q) === wantOk));
  const ok = isA(x, y);
  const yx = isA(y, x);
  const reasons = {
    right: ok ? `${EIN[x]} hat immer ${DEF_PROP[y]}.` : notAlways(x, y),
    wrongOpp: ok ? `${EIN[x]} hat nicht immer ${DEF_PROP[y]}.` : `${EIN[x]} hat immer ${DEF_PROP[y]}.`,
    converse: `${EIN[y]} hat immer ${DEF_PROP[x]}.`,
    converseNot: notAlways(y, x),
  };
  // Richtung vertauscht: eine WAHRE Aussage über y (damit der Ablenker nur in der Richtung falsch ist)
  const wrong = [reasons.wrongOpp, yx ? reasons.converse : reasons.converseNot, `${EIN[x]} hat vier Ecken.`];
  const name = pick(rng, NAMES);
  const probe = ok
    ? `${EIN[x]} hat immer ${DEF_PROP[x]}. Prüfe, ob darin schon ${DEF_PROP[y]} steckt.`
    : counterQ(x, y);
  const reasonWhy: OptWhy[] = [
    [wrong[0], "Dieser Satz stimmt selbst nicht.", ok ? `Eine Begründung muss selbst stimmen. Prüfe den Satz: ${EIN[x]} hat immer ${DEF_PROP[x]} – steckt darin nicht doch ${DEF_PROP[y]}?` : `Eine Begründung muss selbst stimmen. Prüfe den Satz mit einem Gegenbeispiel: ${counterQ(x, y)}`],
    [wrong[1], "Der Satz spricht über das falsche Viereck.", `Dieser Satz über ${ein(y)} stimmt zwar, aber er beantwortet die Frage nicht. Gefragt ist, ob ${jedes(x)} ${QUAD_ARTICLE[y]} ist. Es kommt also darauf an, was ${ein(x)} immer hat – nicht umgekehrt.`],
    [wrong[2], "Vier Ecken hat jedes Viereck.", `Vier Ecken haben alle Vierecke. Das erklärt nicht, ob ${ein(x)} auch ${QUAD_ARTICLE[y]} ist. Es kommt darauf an, was ${ein(y)} haben muss: ${DEF_PROP[y]}.`],
  ];
  return {
    intro: [text(`${name} behauptet: „${JEDES[x]} ist ${QUAD_ARTICLE[y]}.“`)],
    steps: [
      withWorked(step("Hat " + name + " recht?", [text(`${name} hat `, selM(["recht", "nicht recht"], ok ? 0 : 1, [[ok ? "nicht recht" : "recht", ok ? "Vergleiche die Eigenschaften genau." : "Suche ein Gegenbeispiel.", probe]]), ".")], `Was muss ein Viereck haben, damit es ${QUAD_ARTICLE[y]} ist? Hat ${EIN[x].replace(/^E/, "e")} das immer?`, ok ? `${JEDES[x]} ist ${QUAD_ARTICLE[y]}.` : `Nicht ${jedes(x)} ist ${QUAD_ARTICLE[y]}.`), [
        wl("Pflicht der Zielart", `Was braucht ${ein(y)}? ${cap1(DEF_PROP[y])}.`),
        wl("Eigenschaft der Ausgangsart", `Was hat ${jedes(x)} immer? ${cap1(DEF_PROP[x])}.`),
        wl("Vergleich", ok ? `Darin steckt schon ${DEF_PROP[y]}. Also ist ${jedes(x)} auch ${QUAD_ARTICLE[y]}: ${name} hat **recht**.` : `Daraus folgt nicht immer ${splitComps(x, y).lacks.join(" und ")}. Es gibt ${QUAD_PLURAL[x]}, die keine ${QUAD_PLURAL[y]} sind: ${name} hat **nicht recht**.`),
      ]),
      withWorked(step("Welche Begründung passt?", [withOpt(choice(rng, reasons.right, wrong), reasonWhy)], `Prüfe jeden Satz: Sagt er, was ${ein(x)} immer hat, und reicht das für ${QUAD_ARTICLE[y]}?`, reasons.right), [
        wl("Begründung suchen", `Die Begründung muss sagen, ob ${ein(x)} immer hat, was ${ein(y)} haben muss: ${DEF_PROP[y]}.`),
        wl("Zusammenhang erklären", ok ? okReason(x, y) : notAlways(x, y)),
        wl("Begründung wählen", `Passende Begründung: **${reasons.right}**`),
      ]),
    ],
  };
}

// vierecke-ergaenzen (Punkt im Gitter) -------------------------------------------

/** Drei Ecken eines Vierecks einer Art, vierte Ecke eindeutig; Punkte im Koordinatengitter */
function quadForCompletion(rng: Rng, type: QuadType, rotated: boolean, xMax: number, yMax: number): { P: Pt[]; missing: number } {
  for (let i = 0; i < 300; i++) {
    const q = makeQuad(rng, type, rotated, Math.min(xMax, yMax) - 1);
    // Koordinatensystem: y nach oben – Punkte einfach übernehmen (Spiegelung ändert die Art nicht)
    const b = bbox(q);
    const ox = randInt(rng, 1, xMax - b.maxX), oy = randInt(rng, 1, yMax - b.maxY);
    const P = q.map((p) => add(p, [ox, oy]));
    return { P, missing: randInt(rng, 0, 3) };
  }
  throw new Error("quadForCompletion");
}

/** Bewegung im Koordinatensystem (y nach oben) in Worten */
function moveText(v: Pt): string {
  const parts: string[] = [];
  if (v[0]) parts.push(`${Math.abs(v[0])} nach ${v[0] > 0 ? "rechts" : "links"}`);
  if (v[1]) parts.push(`${Math.abs(v[1])} nach ${v[1] > 0 ? "oben" : "unten"}`);
  return parts.join(" und ") || "gar nicht";
}

const ptStr = (p: Pt) => `(${p[0]}|${p[1]})`;

/** Lösungsweg und typische Fehler beim Ergänzen der vierten Ecke eines Vierecks im Koordinatensystem */
function completionHelp(type: QuadType, P: Pt[], m: number, xMax: number, yMax: number, lenCD = 0): { mistakes: { at: Pt; message: string; why: string }[]; worked: WorkedLine[] } {
  const n = ["A", "B", "C", "D"];
  const N = (i: number) => n[(i + 4) % 4];
  const G = (i: number) => P[(i + 4) % 4];
  const target = P[m];
  const cands: [Pt, string, string][] = [];
  const paraType = type !== "Trapez" && type !== "Drachenviereck";
  const same = sub(G(m + 3), G(m + 2)); // von der Nachbarecke gegenüber
  if (type !== "Trapez") {
    const Y = add(sub(G(m + 1), G(m + 3)), G(m + 2)), Z = sub(add(G(m + 2), G(m + 3)), G(m + 1));
    const orderWhy = `Die Ecken müssen der Reihe nach ringsherum liegen: A, B, C, D. ${N(m)} liegt also zwischen ${N(m - 1)} und ${N(m + 1)}. Mit deinem Punkt entsteht ein Viereck mit einer anderen Reihenfolge der Ecken.`;
    const method = type === "Drachenviereck" ? `Beim Drachenviereck spiegelst du ${N(m + 2)} an der Linie AC: quer zu AC, gleich weit auf die andere Seite.` : "Übertrage das Kästchenmuster der Seite, die der fehlenden Seite gegenüberliegt.";
    cands.push([Y, `So liegen die Ecken nicht in der Reihenfolge ${n.join("")}.`, `${orderWhy} ${method}`]);
    cands.push([Z, `So liegen die Ecken nicht in der Reihenfolge ${n.join("")}.`, `${orderWhy} ${method}`]);
  }
  if (type === "Drachenviereck") {
    const X = sub(add(G(m + 1), G(m + 3)), G(m + 2));
    cands.push([X, "Das wäre ein Parallelogramm, kein Drachenviereck.", `Mit diesem Punkt wären gegenüberliegende Seiten parallel – das wäre ein Parallelogramm. Beim Drachenviereck gilt aber AB = AD und CB = CD: Es ist symmetrisch zur Linie AC. Spiegele ${N(m + 2)} an der Linie AC.`]);
  }
  if (type === "Trapez") {
    const C = P[2], D = P[3];
    const u: Pt = [Math.sign(D[0] - C[0]), Math.sign(D[1] - C[1])];
    cands.push([sub(C, sub(D, C)), "Von C aus in die falsche Richtung.", "Du bist von C aus in die falsche Richtung gegangen. Dann kreuzen sich die Seiten des Vierecks. Gehe von C aus so, dass D auf derselben Seite liegt wie A – die Seite CD liegt der Seite AB gegenüber."]);
    cands.push([add(D, u), "So ist CD zu lang.", `Zähle die Kästchen von C bis zu deinem Punkt und vergleiche mit der Länge von CD im Text. Zählst du die Gitterlinien statt der Kästchen, zählst du den Startpunkt C mit – der gehört nicht dazu.`]);
    cands.push([sub(D, u), "So ist CD zu kurz.", `Zähle die Kästchen von C bis zu deinem Punkt und vergleiche mit der Länge von CD im Text. Tippe jedes Kästchen einzeln an, damit keins verloren geht.`]);
    const pu: Pt = [-u[1], u[0]];
    for (const q of [add(D, pu), sub(D, pu)]) cands.push([q, "So ist CD nicht parallel zu AB.", "Die Seite CD muss genau parallel zu AB laufen – also entlang derselben Gitterlinie wie C, ohne Schritt zur Seite. Dein Punkt liegt neben dieser Linie, CD wäre schräg."]);
    const par = add(sub(P[0], P[1]), C);
    cands.push([par, "Dann wäre CD so lang wie AB.", `Mit deinem Punkt wäre ABCD ein Parallelogramm: CD wäre genauso lang wie AB. Die Seite CD soll aber ${lenCD} Kästchen lang sein. Zähle von C aus parallel zu AB.`]);
  }
  if (paraType && same[0] !== 0 && same[1] !== 0) {
    cands.push([add(G(m + 1), [same[0], 0]), "Nur waagerecht übertragen.", `Du bist von ${N(m + 1)} aus nur waagerecht gegangen. Das Kästchenmuster der gegenüberliegenden Seite geht aber auch nach ${same[1] > 0 ? "oben" : "unten"}. Übertrage beide Teile des Musters.`]);
    cands.push([add(G(m + 1), [0, same[1]]), "Nur senkrecht übertragen.", `Du bist von ${N(m + 1)} aus nur senkrecht gegangen. Das Kästchenmuster der gegenüberliegenden Seite geht aber auch nach ${same[0] > 0 ? "rechts" : "links"}. Übertrage beide Teile des Musters.`]);
  }
  if (paraType) cands.push([add(G(m + 1), mul(same, -1)), "In die falsche Richtung übertragen.", `Du hast das Kästchenmuster in die Gegenrichtung übertragen. Gegenüberliegende Seiten laufen in dieselbe Richtung – gehe von ${N(m + 1)} aus genauso wie von ${N(m + 2)} nach ${N(m + 3)}.`]);
  if (paraType) {
    const gg = gcd(Math.abs(same[0]), Math.abs(same[1])) || 1;
    const dirp: Pt = [same[0] / gg, same[1] / gg], adj = Math.sqrt(len2(sub(G(m + 2), G(m + 1)))) / Math.sqrt(len2(dirp));
    const lineWhy = (from: number, via: number) => `Du hast von ${N(from)} aus das Kästchenmuster der Seite ${N(via)}${N(from)} weitergeführt – dann liegen drei Ecken auf einer Linie. Übertrage das Muster der Seite, die der fehlenden Seite gegenüberliegt.`;
    cands.push([add(G(m + 1), sub(G(m + 1), G(m + 2))), "Das Muster der falschen Seite übertragen.", lineWhy(m + 1, m + 2)]);
    cands.push([add(G(m + 3), sub(G(m + 3), G(m + 2))), "Das Muster der falschen Seite übertragen.", lineWhy(m + 3, m + 2)]);
    if (Math.abs(adj - Math.round(adj)) < 1e-9 && Math.round(adj) > 0) cands.push([add(G(m + 1), mul(dirp, Math.round(adj))), "Die Seite ist so lang wie die Nachbarseite.", `Du hast die fehlende Seite so lang gemacht wie die Seite ${N(m + 1)}${N(m + 2)} daneben. Gleich lang sind aber die gegenüberliegenden Seiten: Die fehlende Seite ist so lang wie ${N(m + 2)}${N(m + 3)}.`]);
  }
  cands.push([[target[1], target[0]], "Erst nach rechts (x), dann nach oben (y).", `Dein Punkt liegt dort, wo x und y vertauscht sind. Vielleicht hast du den richtigen Punkt gefunden, dann aber die beiden Zahlen vertauscht: Die erste Zahl sagt, wie weit nach rechts, die zweite, wie weit nach oben.`]);
  if (paraType) {
    // verzählt – nur in den Richtungen, in die wirklich gegangen wird
    for (const ax of [0, 1]) {
      if (!same[ax]) continue;
      const sg = Math.sign(same[ax]);
      const step1: Pt = ax === 0 ? [sg, 0] : [0, sg];
      const dirW = ax === 0 ? (sg > 0 ? "nach rechts" : "nach links") : (sg > 0 ? "nach oben" : "nach unten");
      cands.push([add(target, step1), `${cap1(dirW)} verzählt.`, `Von ${N(m + 2)} nach ${N(m + 3)} geht es ${moveText(same)}. Du bist von ${N(m + 1)} aus ${dirW} zu weit gegangen. Zähle die Kästchen, nicht die Gitterlinien – der Startpunkt ${N(m + 1)} zählt nicht mit.`]);
      cands.push([sub(target, step1), `${cap1(dirW)} verzählt.`, `Von ${N(m + 2)} nach ${N(m + 3)} geht es ${moveText(same)}. Du bist von ${N(m + 1)} aus ${dirW} nicht weit genug gegangen. Tippe beim Zählen jedes Kästchen einzeln an.`]);
    }
  }
  if (type === "Drachenviereck") {
    const opp = G(m + 2);
    const mid = mul(add(opp, target), 0.5);
    const dv = primitive(sub(target, mid).map((v) => Math.round(v * 2)) as Pt);
    const far = add(target, dv), near = sub(target, dv);
    const mirrorWhy = `Der Spiegelpunkt liegt auf der anderen Seite von AC genau so weit von AC entfernt wie ${N(m + 2)}. Zähle von ${N(m + 2)} quer zu AC bis zur Linie und von dort genauso weit weiter.`;
    cands.push([far, "Nicht gleich weit von AC entfernt.", mirrorWhy]);
    if (!eqPt(near, mid)) cands.push([near, "Nicht gleich weit von AC entfernt.", mirrorWhy]);
  }
  const mistakes: { at: Pt; message: string; why: string }[] = [];
  for (const [at, message, why] of cands) {
    if (at[0] < 0 || at[1] < 0 || at[0] > xMax || at[1] > yMax || eqPt(at, target) || P.some((q) => eqPt(q, at)) || mistakes.some((o) => eqPt(o.at, at))) continue;
    mistakes.push({ at, message, why });
  }
  // nur wenn sonst zu wenig Platz ist: beim Übertragen zur Seite gerutscht (quer zur Laufrichtung)
  if (paraType && mistakes.length < 4) {
    for (const ax of [0, 1]) {
      if (same[ax] !== 0) continue;
      for (const sg of [1, -1]) {
        const at: Pt = ax === 0 ? [target[0] + sg, target[1]] : [target[0], target[1] + sg];
        if (at[0] < 0 || at[1] < 0 || at[0] > xMax || at[1] > yMax || P.some((q) => eqPt(q, at)) || mistakes.some((o) => eqPt(o.at, at))) continue;
        mistakes.push({ at, message: "Zur Seite gerutscht.", why: `Von ${N(m + 2)} nach ${N(m + 3)} geht es nur ${moveText(same)} – ohne Schritt zur Seite. Gehe von ${N(m + 1)} aus genau entlang der Gitterlinie, ohne nach ${ax === 0 ? "rechts oder links" : "oben oder unten"} abzuweichen.` });
      }
    }
  }
  // nur wenn sonst zu wenig Platz ist: knapp daneben
  if (mistakes.length < 4) {
    for (const d of [[1, 1], [-1, -1], [1, -1], [-1, 1], [1, 0], [-1, 0], [0, 1], [0, -1]] as Pt[]) {
      const at = add(target, d);
      if (mistakes.length >= 4 || at[0] < 0 || at[1] < 0 || at[0] > xMax || at[1] > yMax || P.some((q) => eqPt(q, at)) || mistakes.some((o) => eqPt(o.at, at))) continue;
      mistakes.push({ at, message: "Knapp daneben.", why: type === "Drachenviereck" ? `Dein Punkt liegt knapp neben dem Spiegelpunkt. Zähle von ${N(m + 2)} quer zu AC bis zur Linie AC und von dort genauso weit weiter – Schritt für Schritt.` : `Dein Punkt liegt knapp daneben. Zähle das Kästchenmuster noch einmal von ${N(m + 1)} aus, Schritt für Schritt – waagerecht und senkrecht getrennt.` });
    }
  }
  const full: Content = { t: "coord", xMax, yMax, polygons: [{ points: P }], points: P.map((p, i) => ({ at: p, label: n[i] })) };
  const worked: WorkedLine[] = [];
  if (paraType) {
    const S: Content = { ...full, lines: [{ points: [G(m + 2), G(m + 3)], color: "coral" }, { points: [G(m + 1), target], color: "coral" }] } as Content;
    worked.push(wl("Gegenüberliegende Seiten", `${type === "Rechteck" ? "Im Rechteck" : type === "Quadrat" ? "Im Quadrat" : type === "Raute" ? "In der Raute" : "Im Parallelogramm"} sind gegenüberliegende Seiten **parallel und gleich lang**. Die fehlende Seite ${N(m + 1)}${N(m)} liegt der Seite ${N(m + 2)}${N(m + 3)} gegenüber.`));
    worked.push(wl("Schritt an der Gegenseite", `Von ${N(m + 2)}${ptStr(G(m + 2))} nach ${N(m + 3)}${ptStr(G(m + 3))} geht es ${moveText(same)}.`));
    worked.push(wl("Schritt übertragen", `Gehe von ${N(m + 1)}${ptStr(G(m + 1))} aus genauso: ${moveText(same)}. Dort liegt **${N(m)}${ptStr(target)}**.`, [S]));
  } else if (type === "Trapez") {
    const S: Content = { ...full, lines: [{ points: [P[0], P[1]], color: "coral" }, { points: [P[2], P[3]], color: "coral" }] } as Content;
    worked.push(wl("Parallele Seiten", "AB || CD: Die Seite CD muss dieselbe Richtung haben wie AB."));
    worked.push(wl("Richtung übertragen", `AB verläuft ${P[0][1] === P[1][1] ? "waagerecht" : "senkrecht"}. Also gehst du von C aus ${P[0][1] === P[1][1] ? "waagerecht" : "senkrecht"} – und zwar so, dass D auf der Seite von A liegt und sich die Seiten nicht kreuzen.`));
    worked.push(wl("Länge abtragen", `CD ist ${lenCD} Kästchen lang: Von C${ptStr(P[2])} geht es ${moveText(sub(P[3], P[2]))}. Dort liegt **D${ptStr(P[3])}**.`, [S]));
  } else {
    const opp = G(m + 2);
    const mid = mul(add(opp, target), 0.5);
    const S: Content = { ...full, lines: [{ points: [P[0], P[2]], dashed: true, color: "muted" }, { points: [opp, target], color: "coral" }] } as Content;
    worked.push(wl("Symmetrieachse", "AB = AD und CB = CD: Das Drachenviereck ist **symmetrisch zur Linie AC**. B und D sind Spiegelpunkte."));
    worked.push(wl("Spiegeln", `Spiegele ${N(m + 2)}${ptStr(opp)} an der Linie AC: Die Verbindung zum Spiegelpunkt steht senkrecht auf AC und wird von AC halbiert.`));
    worked.push(wl("Spiegelpunkt setzen", `Von ${N(m + 2)} bis zur Linie AC geht es ${moveText(sub(mid, opp))}, auf der anderen Seite noch einmal genauso weit. Dort liegt **${N(m)}${ptStr(target)}**.`, [S]));
  }
  return { mistakes, worked };
}

function viereckeErgaenzen(level: Level, rng: Rng): Draft {
  const xMax = 12, yMax = 10;
  const type: QuadType = level === 1 ? pick(rng, ["Rechteck", "Quadrat"]) : level === 2 ? pick(rng, ["Parallelogramm", "Parallelogramm", "Trapez"]) : pick(rng, ["Raute", "Drachenviereck", "Drachenviereck"]);
  for (;;) {
    let { P, missing } = quadForCompletion(rng, type, level === 3, xMax, yMax);
    const names = ["A", "B", "C", "D"];
    let condition = "";
    if (type === "Trapez") {
      // parallele Seiten AB || CD waagerecht, fehlend: D; Bedingung über die Länge von CD
      const sides = [0, 1, 2, 3].map((i) => sub(P[(i + 1) % 4], P[i]));
      const parIdx = isParallel(sides[0], sides[2]) ? 0 : 1;
      if (parIdx === 1) P = [P[1], P[2], P[3], P[0]];
      const cd = sub(P[3], P[2]);
      const lenCD = Math.abs(cd[0]) + Math.abs(cd[1]);
      if (cd[0] !== 0 && cd[1] !== 0) continue;
      missing = 3;
      condition = ` mit AB || CD. Die Seite CD ist ${lenCD} Kästchen lang`;
    }
    if (type === "Drachenviereck") {
      // A und C auf der Symmetrieachse: AB = AD, CB = CD
      const s = [0, 1, 2, 3].map((i) => len2(sub(P[(i + 1) % 4], P[i])));
      if (!(s[0] === s[3] && s[1] === s[2])) P = [P[1], P[2], P[3], P[0]];
      const s2 = [0, 1, 2, 3].map((i) => len2(sub(P[(i + 1) % 4], P[i])));
      if (!(s2[0] === s2[3] && s2[1] === s2[2])) continue;
      missing = pick(rng, [1, 3]);
      condition = " mit AB = AD und CB = CD";
    }
    const given = [0, 1, 2, 3].filter((i) => i !== missing);
    const sides: Pt[][] = [];
    for (let k = 0; k < 4; k++) {
      const i = k, j = (k + 1) % 4;
      if (i !== missing && j !== missing) sides.push([P[i], P[j]]);
    }
    const target = P[missing];
    if (target[0] < 0 || target[1] < 0 || target[0] > xMax || target[1] > yMax) continue;
    const wrong = add(P[(missing + 1) % 4], sub(P[(missing + 3) % 4], P[(missing + 2) % 4]));
    void wrong;
    const cdv = sub(P[3], P[2]);
    const help = completionHelp(type, P, missing, xMax, yMax, Math.abs(cdv[0]) + Math.abs(cdv[1]));
    const m1 = (missing + 1) % 4, m2 = (missing + 2) % 4, m3 = (missing + 3) % 4;
    const retry = type === "Trapez"
      ? `C liegt bei (${P[2][0]}|${P[2][1]}). CD verläuft ${P[0][1] === P[1][1] ? "waagerecht" : "senkrecht"}. Welche Richtung bringt D auf die Seite von A?`
      : type === "Drachenviereck"
        ? undefined
        : `Von ${names[m2]} nach ${names[m3]} geht es ${moveText(sub(P[m3], P[m2]))}. Gehe von ${names[m1]} aus genauso weit: Wo liegt ${names[missing]}?`;
    return {
      intro: [text(`Die Punkte ${given.map((i) => names[i]).join(", ")} sind Eckpunkte ${QUAD_GEN[type]} ABCD${condition}.`)],
      steps: [withWorked({ ...step(
        `Setze den fehlenden Eckpunkt ${names[missing]}.`,
        [{ t: "coord", xMax, yMax, polygons: sides.map((s) => ({ points: s })), points: given.map((i) => ({ at: P[i], label: names[i] })), place: [{ gap: "gridpoint", label: names[missing], answer: target, mistakes: help.mistakes }] }],
        type === "Rechteck" || type === "Quadrat" ? `Suche die Seite gegenüber von ${names[missing]} und übertrage ihr Kästchenmuster.` :
          type === "Parallelogramm" || type === "Raute" ? `Übertrage das Kästchenmuster der Seite, die gegenüber von ${names[missing]} liegt.` :
            type === "Trapez" ? "CD muss parallel zu AB sein: Zähle von C aus die Kästchen der Seite CD ab." :
              `Spiegele den Eckpunkt ${names[(missing + 2) % 4]} an der Linie AC.`,
        `${names[missing]}(${target[0]}|${target[1]})`,
      ), ...(retry ? { hintRetry: retry } : {}) }, help.worked)],
    };
  }
}

// Diagonalen

const DIAG_PROPS = [
  { text: "stehen senkrecht aufeinander", has: ["Quadrat", "Raute", "Drachenviereck"] as QuadType[] },
  { text: "sind gleich lang", has: ["Quadrat", "Rechteck"] as QuadType[] },
  { text: "halbieren sich gegenseitig", has: ["Quadrat", "Rechteck", "Raute", "Parallelogramm"] as QuadType[] },
];

const DIAG_CHECK = [
  "Bilden die beiden Diagonalen an ihrem Schnittpunkt einen rechten Winkel?",
  "Sind die beiden Diagonalen gleich lang?",
  "Liegt der Schnittpunkt genau in der Mitte beider Diagonalen?",
];
const JEDEM: Record<QuadType, string> = { Quadrat: "jedem Quadrat", Rechteck: "jedem Rechteck", Raute: "jeder Raute", Parallelogramm: "jedem Parallelogramm", Trapez: "jedem Trapez", Drachenviereck: "jedem Drachenviereck" };
const DIAG_FACTS = "Quadrat: senkrecht, gleich lang, halbieren sich · Rechteck: gleich lang, halbieren sich · Raute: senkrecht, halbieren sich · Parallelogramm: halbieren sich · Trapez: keine davon · Drachenviereck: senkrecht";

/** Warum eine Diagonalen-Eigenschaft bei einer Vierecksart nicht immer bzw. doch immer gilt */
/** Warum ein Viereck eine Diagonalen-Eigenschaft immer hat (über den Oberbegriff) */
function hasDiagReason(pi: number, t: QuadType): string {
  const core: QuadType = pi === 0 ? (t === "Quadrat" ? "Raute" : t) : pi === 1 ? "Rechteck" : "Parallelogramm";
  return core === t ? `Das gehört zu ${QUAD_DAT[t]}.` : `${JEDES[t]} ist ${besonderes(core)} – und bei ${JEDEM[core]} gilt das.`;
}

function diagWhy(pi: number, t: QuadType, has: boolean): [string, string] {
  const text = DIAG_PROPS[pi].text;
  return has
    ? [`Das gilt bei ${JEDEM[t]}.`, `${EIN[t]} hat ${DEF_PROP[t]}. Zeichne ${ein(t)} mit ${t === "Raute" ? "ihren" : "seinen"} Diagonalen und frage: ${DIAG_CHECK[pi]} Überlege, ob das bei ${JEDEM[t]} so sein muss.`]
    : [`Bei ${ein(t).replace(/^ein(e)? /, (m) => (m === "eine " ? "einer " : "einem "))} ${text.includes("stehen") ? "stehen die Diagonalen nicht immer senkrecht" : text.includes("gleich") ? "sind die Diagonalen nicht immer gleich lang" : "halbieren sich die Diagonalen nicht immer"}.`,
      `${EIN[t]} muss nur ${DEF_PROP[t]} haben. Zeichne ${ein(t)} ohne besondere Extras und ${t === "Raute" ? "ihre" : "seine"} Diagonalen. ${DIAG_CHECK[pi]} Wenn es auch nur ein Gegenbeispiel gibt, gilt die Eigenschaft nicht immer.`];
}

function diagonalen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const n = pick(rng, [4, 4, 5, 6]);
    const p = normalize(makePolygon(rng, n, 4, true), 1);
    const names = pointNames(rng, n);
    const c = mul(p.reduce((s, v) => add(s, v), [0, 0] as Pt), 1 / n);
    const items: FigureItem[] = [poly(p, { fill: true })];
    p.forEach((v, i) => { const d = sub(v, c); items.push(txt(add(v, mul(d, 0.8 / Math.sqrt(len2(d)))), names[i])); });
    const b = bbox(p);
    const sides: string[] = [], diags: string[] = [];
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) ((j - i === 1 || (i === 0 && j === n - 1)) ? sides : diags).push(names[i] + names[j]);
    const correct = sample(rng, diags, Math.min(diags.length, randInt(rng, 2, 3)));
    const wrong = sample(rng, sides, 6 - correct.length);
    const polyName = POLY_NAMES[n - 3].replace("eck", "ecks");
    const diagItems: FigureItem[] = [...items];
    for (const dg of correct) diagItems.push(seg(p[names.indexOf(dg[0])], p[names.indexOf(dg[1])], { color: "coral" }));
    return {
      intro: [fig(b.maxX + 2, b.maxY + 2, items.map((i) => shiftItemSimple(i, 0.5, 0.5)), false)],
      steps: [withWorked(step(
        `Welche Strecken sind Diagonalen des ${polyName} ${names.join("")}? Wähle alle aus.`,
        [withMissing(withOpt(multiChoice(rng, correct.map((s) => `Strecke ${s}`), [...correct, ...wrong].map((s) => `Strecke ${s}`)), wrong.map((sd): OptWhy => [`Strecke ${sd}`, `${sd} ist eine Seite.`, `Die Ecken ${sd[0]} und ${sd[1]} liegen nebeneinander. Ihre Verbindung ist eine Seite des Vielecks, keine Diagonale. Eine Diagonale verbindet zwei Ecken, die nicht nebeneinanderliegen.`])), (o) => [`„${o}“ ist auch eine Diagonale.`, `Die Ecken ${o.slice(-2, -1)} und ${o.slice(-1)} liegen nicht nebeneinander – zwischen ihnen liegt noch mindestens eine Ecke. Ihre Verbindung geht quer durch das Vieleck: Das ist eine Diagonale.`])],
        `Beginne bei ${names[0]}: Welche Ecken liegen nicht neben ihr?`,
        `Diagonalen: ${correct.join(", ")}. ${wrong.join(", ")} sind Seiten.`,
      ), [
        wl("Diagonale erklärt", "Eine **Diagonale** verbindet zwei Ecken, die **nicht** nebeneinanderliegen. Verbindet eine Strecke zwei Nachbarecken, ist sie eine Seite."),
        wl("Seiten bestimmen", `Die Seiten des ${polyName} sind: ${sides.join(", ")}.`),
        wl("Diagonalen auswählen", `Von den Strecken zur Auswahl sind ${wrong.join(", ")} Seiten. Diagonalen sind: **${correct.join("**, **")}**.`, [fig(b.maxX + 2, b.maxY + 2, diagItems.map((i) => shiftItemSimple(i, 0.5, 0.5)), false)]),
      ])],
    };
  }
  if (level === 2) {
    if (rng() < 0.5) {
      const prop = pick(rng, DIAG_PROPS);
      const negate = rng() < 0.3;
      const correct = negate ? QUAD_TYPES.filter((t) => !prop.has.includes(t)) : prop.has;
      const pi = DIAG_PROPS.indexOf(prop);
      return {
        steps: [withWorked(step(
          `Bei welchen Vierecken gilt ${negate ? "nicht immer" : "immer"}: Die Diagonalen ${prop.text}? Wähle alle aus.`,
          [withMissing(withOptFn(multiChoice(rng, correct, [...QUAD_TYPES]), (o) => diagWhy(pi, o as QuadType, negate)), (o) => (negate ? [`${o === "Raute" ? "Die" : "Das"} ${o} gehört auch dazu.`, diagWhy(pi, o as QuadType, false)[1]] : [`Das gilt auch bei ${JEDEM[o as QuadType]}.`, `${hasDiagReason(pi, o as QuadType)} Zeichne ${ein(o as QuadType)} mit ${o === "Raute" ? "ihren" : "seinen"} Diagonalen und prüfe: ${DIAG_CHECK[pi]}`]))],
          `Prüfe bei jeder Vierecksart: ${DIAG_CHECK[pi]}`,
          `Immer: ${prop.has.join(", ")}.` + (negate ? ` Nicht immer: ${correct.join(", ")}.` : ""),
        ), [
          wl("Diagonalen vorstellen", `Zeichne jedes Viereck im Kopf mit seinen Diagonalen und frage: ${DIAG_CHECK[pi]}`),
          wl("Eigenschaften der Diagonalen", `Was die Diagonalen immer tun: ${DIAG_FACTS}.`),
          wl("Arten sammeln", `„Die Diagonalen ${prop.text}“ gilt immer bei: ${prop.has.join(", ")}.` + (negate ? ` Nicht immer bei: ${correct.join(", ")}.` : "")),
          wl("Gesuchte Arten", `Gesucht: ${negate ? "nicht immer" : "immer"} → **${correct.join("**, **")}**.`),
        ])],
      };
    }
    // ein gezeichnetes Viereck mit seinen Diagonalen untersuchen
    const type = pick(rng, [...QUAD_TYPES]);
    const q = makeQuad(rng, type, rng() < 0.5, 8);
    const d1 = sub(q[2], q[0]), d2 = sub(q[3], q[1]);
    const facts = [
      { text: "Die Diagonalen stehen senkrecht aufeinander.", ok: dot(d1, d2) === 0 },
      { text: "Die Diagonalen sind gleich lang.", ok: len2(d1) === len2(d2) },
      { text: "Die Diagonalen halbieren sich gegenseitig.", ok: eqPt(add(q[0], q[2]), add(q[1], q[3])) },
    ];
    const none = "keine dieser Eigenschaften";
    const correct = facts.filter((f) => f.ok).map((f) => f.text);
    const shape = quadFigure(q);
    if (shape.t === "figure") shape.items.push(seg(add(q[0], [1.25, 1.25]), add(q[2], [1.25, 1.25]), { color: "accent" }), seg(add(q[1], [1.25, 1.25]), add(q[3], [1.25, 1.25]), { color: "accent" }));
    const pd = `Die eine Diagonale geht ${pattern(d1)}, die andere ${pattern(d2)}.`;
    const X = intersect(q[0], d1, q[1], d2);
    const factWhy: [string, string][] = [
      ["Kein rechter Winkel am Schnittpunkt.", `${pd} Senkrecht wären sie nur, wenn das eine Muster das gedrehte andere wäre: Zahlen vertauscht und eine Richtung umgedreht.`],
      ["Die Diagonalen sind verschieden lang.", `${pd} Gleich lang sind zwei Strecken, wenn sie dasselbe Kästchenmuster haben (auch gedreht oder gespiegelt). Vergleiche die beiden Muster.`],
      ["Der Schnittpunkt liegt nicht in beiden Mitten.", `Zähle von beiden Enden einer Diagonale bis zum Schnittpunkt: Sind beide Stücke gleich lang? Das muss für beide Diagonalen gelten.`],
    ];
    const ms: OptWhy[] = facts.map((f, i): OptWhy => [f.text, ...factWhy[i]]).filter((_, i) => !facts[i].ok);
    if (correct.length) ms.push([none, "Mindestens eine Eigenschaft trifft zu.", `Prüfe jede Eigenschaft einzeln mit den Kästchenmustern der Diagonalen. ${pd}`]);
    const showItems: FigureItem[] = shape.t === "figure" ? [...shape.items] : [];
    if (X && facts[0].ok) showItems.push({ k: "right-angle", at: rp(add(X, [1.25, 1.25])), a: rp(add(add(X, [1.25, 1.25]), mul(d1, 0.5 / Math.sqrt(len2(d1))))), b: rp(add(add(X, [1.25, 1.25]), mul(d2, 0.5 / Math.sqrt(len2(d2))))) });
    return {
      intro: [shape],
      steps: [withWorked(step(
        "Untersuche die eingezeichneten Diagonalen. Was trifft zu? Wähle alle aus.",
        [withMissing(withOpt(multiChoice(rng, correct.length ? correct : [none], [...facts.map((f) => f.text), none]), ms), (o) => o === facts[0].text ? ["Die Diagonalen stehen auch senkrecht aufeinander.", `${pd} Das eine Muster ist das gedrehte andere (Zahlen vertauscht, eine Richtung umgedreht) – so entsteht ein rechter Winkel.`] : o === facts[1].text ? ["Die Diagonalen sind auch gleich lang.", `${pd} Vergleiche die Zahlen der beiden Muster: Sind es dieselben (vielleicht vertauscht oder umgedreht), dann sind die Diagonalen gleich lang.`] : o === facts[2].text ? ["Die Diagonalen halbieren sich auch.", "Zähle auf jeder Diagonale von beiden Enden bis zum Schnittpunkt: Sind beide Stücke gleich lang, liegt der Schnittpunkt in der Mitte."] : ["Keine der Eigenschaften trifft zu.", `Prüfe jede Eigenschaft mit den Kästchenmustern der Diagonalen. ${pd} Stimmt keine davon, wählst du „keine dieser Eigenschaften“.`])],
        "Zähle die Kästchen: Haben beide Diagonalen dasselbe Kästchenmuster? Liegt der Schnittpunkt in der Mitte beider Diagonalen?",
        `Das Viereck ist ${QUAD_ARTICLE[type]}. ` + (correct.length ? correct.join(" ") : "Keine der Eigenschaften trifft zu."),
      ), [
        wl("Muster der Diagonalen", pd),
        wl("Senkrecht und gleich lang", `Senkrecht? ${facts[0].ok ? "Ja – das eine Muster ist das gedrehte andere." : "Nein – die Muster sind nicht gedreht gleich."} Gleich lang? ${facts[1].ok ? "Ja – gleiches Kästchenmuster." : "Nein – verschiedene Muster."} Halbieren sich? ${facts[2].ok ? "Ja – der Schnittpunkt liegt in beiden Mitten." : "Nein – der Schnittpunkt liegt nicht in beiden Mitten."}`, [{ t: "figure", width: shape.t === "figure" ? shape.width : 10, height: shape.t === "figure" ? shape.height : 10, grid: true, items: showItems }]),
        wl("Eigenschaften auswählen", `Das Viereck ist ${QUAD_ARTICLE[type]}. Richtig: **${correct.length ? correct.join("** **") : none}**`),
      ])],
    };
  }
  const types = sample(rng, [...QUAD_TYPES], 3);
  const props = shuffle(rng, DIAG_PROPS);
  return {
    steps: [withWorked(step(
      "Welche Eigenschaften haben die Diagonalen immer? Wähle ja oder nein.",
      [{
        t: "table",
        head: [["Die Diagonalen …"], ...types.map((t): Inline[] => [t])],
        rows: props.map((p): Inline[][] => [[p.text], ...types.map((t): Inline[] => {
          const has = p.has.includes(t);
          const [msg, why] = diagWhy(DIAG_PROPS.indexOf(p), t, has);
          return [selM(["ja", "nein"], has ? 0 : 1, [[has ? "nein" : "ja", msg, why]])];
        })]),
      }],
      `Beginne mit ${types[0]}: Welche Diagonalen-Eigenschaften hat es immer?`,
      types.map((t) => `${t}: ${props.filter((p) => p.has.includes(t)).map((p) => p.text).join(", ") || "keine davon"}`).join(" · "),
    ), [
      wl("Diagonalen vorstellen", "Stell dir jedes Viereck mit seinen Diagonalen vor. Frage bei jeder Eigenschaft: Gilt sie bei **jedem** solchen Viereck – ohne Ausnahme?"),
      wl("Eigenschaften der Diagonalen", `Was die Diagonalen immer tun: ${DIAG_FACTS}.`),
      ...types.map((t) => wl("Arten prüfen", `${t}: ${props.map((p) => `${p.text} – **${p.has.includes(t) ? "ja" : "nein"}**`).join(", ")}.`)),
    ])],
  };
}

function diagonalenAnzahl(level: Level, rng: Rng): Draft {
  if (level < 3) {
    const n = level === 1 ? pick(rng, [4, 5]) : pick(rng, [6, 7, 8]);
    const p = normalize(makePolygon(rng, n, n > 6 ? 5 : 4, true), 1);
    const names = pointNames(rng, n);
    const k = randInt(rng, 0, n - 1);
    const items: FigureItem[] = [poly(p, { fill: true })];
    for (let j = 0; j < n; j++) if (j !== k && j !== (k + 1) % n && j !== (k + n - 1) % n) items.push(seg(p[k], p[j]));
    const c = mul(p.reduce((s, v) => add(s, v), [0, 0] as Pt), 1 / n);
    p.forEach((v, i) => { const d = sub(v, c); items.push(txt(add(v, mul(d, 0.8 / Math.sqrt(len2(d)))), names[i])); });
    const b = bbox(p);
    const total = (n * (n - 3)) / 2;
    const nb1 = names[(k + 1) % n], nb2 = names[(k + n - 1) % n];
    const allItems: FigureItem[] = [poly(p, { fill: true })];
    for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) if (!(i === 0 && j === n - 1)) allItems.push(seg(p[i], p[j], { color: "coral" }));
    p.forEach((v, i) => { const d = sub(v, c); allItems.push(txt(add(v, mul(d, 0.8 / Math.sqrt(len2(d)))), names[i])); });
    const nm = POLY_NAMES[n - 3];
    const totalRetry = `${n} Ecken mit je ${n - 3} ${n - 3 === 1 ? "Diagonale" : "Diagonalen"} ergeben ${n * (n - 3)} Enden, und jede Diagonale hat zwei Enden. Was rechnest du jetzt?`;
    return {
      intro: [text(`Im ${nm} sind alle Diagonalen von der Ecke ${names[k]} aus eingezeichnet.`), fig(b.maxX + 2, b.maxY + 2, items.map((i) => shiftItemSimple(i, 0.5, 0.5)), false)],
      steps: [
        withWorked(step(`Wie viele Diagonalen gehen von ${names[k]} aus? In wie viele Dreiecke wird das ${nm} zerlegt?`, [
          text("Diagonalen von einer Ecke: ", num(n - 3, { mistakes: [
            mk(n - 1, "Die Seiten zu den Nachbarecken sind keine Diagonalen.", `Du hast auch die Strecken zu den beiden Nachbarecken ${nb1} und ${nb2} mitgezählt. Das sind aber Seiten des Vielecks, keine Diagonalen. Zähle nur die Linien, die quer durch die Figur gehen.`),
            mk(n - 2, "Auch eine Seite mitgezählt?", `Vielleicht hast du eine Seite mitgezählt. Diagonalen gehen quer durch die Figur, Seiten liegen am Rand. Zähle nur die Linien im Inneren, die von ${names[k]} ausgehen.`),
            mk(n, "Das ist die Anzahl der Ecken.", `Du hast die Ecken gezählt. Gefragt ist, wie viele Diagonalen von ${names[k]} ausgehen. Zähle die Linien, die von ${names[k]} quer durch die Figur laufen.`),
            mk(n - 4, "Zähle alle Linien noch einmal.", `Zähle alle Linien, die von ${names[k]} aus quer durch die Figur gehen – auch die ganz außen.`),
          ] })),
          text("Dreiecke: ", num(n - 2, { mistakes: [
            mk(n - 3, "Zähle die Dreiecke, nicht die Diagonalen.", "Du hast die Diagonalen gezählt. Gefragt ist, in wie viele Dreiecke die Figur zerlegt wird. Zähle die Flächenstücke – es ist immer eins mehr als Diagonalen, denn jede Diagonale schneidet ein neues Stück ab."),
            mk(n - 1, "Zähle die Dreiecke noch einmal.", "Zähle die Flächenstücke zwischen den Linien noch einmal, eins nach dem anderen."),
            mk(n, "Das ist die Anzahl der Ecken.", "Du hast die Ecken gezählt. Gefragt ist die Anzahl der Dreiecke, in die die Diagonalen die Figur zerlegen. Zähle die Flächenstücke."),
          ] })),
        ], `Zähle die Linien, die von ${names[k]} quer durch die Figur gehen.`, `${n - 3 === 1 ? "1 Diagonale zerlegt" : `${n - 3} Diagonalen zerlegen`} das ${nm} in ${n - 2} Dreiecke.`), [
          wl("Keine Nachbarecken", `Von ${names[k]} aus gibt es keine Diagonale zu ${names[k]} selbst und keine zu den Nachbarecken ${nb1} und ${nb2} – das wären Seiten.`),
          wl("Diagonalen von einer Ecke", `Also gehen von ${names[k]} aus ${n} − 3 = **${n - 3}** ${n - 3 === 1 ? "Diagonale" : "Diagonalen"}.`),
          wl("Dreiecke zählen", `Die Diagonalen zerlegen das ${nm} in Dreiecke – jede Diagonale schneidet ein Stück ab, am Ende bleibt noch eins übrig: ${n - 3} + 1 = **${n - 2} Dreiecke**.`),
        ]),
        withWorked({ ...step(`Wie viele Diagonalen hat das ${nm} insgesamt?`, [text("Diagonalen insgesamt: ", num(total, { mistakes: [
          mk(n * (n - 3), "Jede Diagonale hast du doppelt gezählt – sie verbindet zwei Ecken.", `Du hast die Anzahl der Ecken mal die Diagonalen pro Ecke gerechnet. Dabei zählst du jede Diagonale zweimal: einmal von jedem ihrer beiden Enden aus. Teile deshalb noch durch zwei.`),
          mk(n - 3, "Das sind nur die Diagonalen von einer Ecke aus.", `Das sind nur die Diagonalen, die von ${names[k]} ausgehen. Von jeder anderen Ecke gehen genauso viele aus. Rechne mit allen Ecken – und denke daran, dass jede Diagonale zwei Enden hat.`),
          mk((n * (n - 1)) / 2, "Da sind die Seiten mitgezählt.", `So viele Verbindungen gibt es zwischen allen Ecken – aber dabei sind die Seiten mitgezählt. Seiten sind keine Diagonalen.`),
          mk(n, "Das ist die Anzahl der Ecken.", `Du hast die Ecken gezählt. Gefragt ist die Anzahl aller Diagonalen: Von jeder Ecke gehen gleich viele aus, jede Diagonale verbindet zwei Ecken.`),
        ] }))], `Von jeder Ecke ${n - 3 === 1 ? "geht 1 Diagonale" : `gehen ${n - 3} Diagonalen`} aus. Jede Diagonale gehört aber zu zwei Ecken.`, `${n} · ${n - 3} : 2 = ${total}`), hintRetry: totalRetry }, [
          wl("Alle Ecken zusammen", `Von jeder der ${n} Ecken ${n - 3 === 1 ? "geht 1 Diagonale" : `gehen ${n - 3} Diagonalen`} aus: ${n} · ${n - 3} = ${n * (n - 3)}.`),
          wl("Doppelt gezählt", "Dabei ist jede Diagonale doppelt gezählt – einmal von jedem ihrer beiden Enden aus."),
          wl("Halbieren", `Also: ${n * (n - 3)} : 2 = **${total} Diagonalen**.`, [fig(b.maxX + 2, b.maxY + 2, allItems.map((i) => shiftItemSimple(i, 0.5, 0.5)), false)]),
        ]),
      ],
    };
  }
  const ns = sample(rng, [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 24, 25, 26, 28, 30, 32, 40, 50, 100], 2).sort((a, b) => a - b);
  const rows = ns.map((n): Inline[][] => [
    [`${n}-Eck`],
    [num(n - 3, { mistakes: [
      mk(n - 1, "Zu den beiden Nachbarecken und zur Ecke selbst gibt es keine Diagonale.", "Du hast nur die Ecke selbst weggelassen. Auch zu den beiden Nachbarecken gibt es keine Diagonale – das sind Seiten. Ziehe von der Anzahl der Ecken also mehr ab."),
      mk(n - 2, "Auch zur Ecke selbst gibt es keine Diagonale.", "Du hast die beiden Nachbarecken weggelassen, aber die Ecke selbst vergessen: Zu sich selbst hat eine Ecke keine Diagonale. Schau dir die Regel in den ersten Zeilen an."),
      mk(n, "Das ist die Anzahl der Ecken.", "Du hast die Anzahl der Ecken eingetragen. Von einer Ecke gibt es keine Diagonale zu ihr selbst und zu ihren zwei Nachbarn. Vergleiche mit den ersten Zeilen der Tabelle."),
    ] })],
    [num(n - 2, { mistakes: [
      mk(n - 3, "Es gibt ein Dreieck mehr als Diagonalen von einer Ecke.", "Du hast die Diagonalen von einer Ecke eingetragen. Die Diagonalen zerlegen das Vieleck in Dreiecke – immer eins mehr, als es Diagonalen sind. Vergleiche mit den ersten Zeilen."),
      mk(n, "Das ist die Anzahl der Ecken.", "Du hast die Anzahl der Ecken eingetragen. Schau in den ersten Zeilen: Wie hängt die Zahl der Dreiecke mit der Zahl der Ecken zusammen?"),
    ] })],
    [num((n * (n - 3)) / 2, { mistakes: [
      mk(n * (n - 3), "Jede Diagonale wurde doppelt gezählt – teile durch 2.", "Du hast Ecken mal Diagonalen pro Ecke gerechnet. Dabei zählst du jede Diagonale zweimal, einmal von jedem Ende aus. Teile noch durch zwei."),
      mk((n * (n - 1)) / 2, "Da sind die Seiten mitgezählt.", "So viele Verbindungen gibt es zwischen allen Ecken – aber die Seiten sind dabei. Seiten sind keine Diagonalen."),
      ...(n % 6 === 0 ? [mk((n / 6) * 9, "Mehr Ecken – aber nicht im gleichen Verhältnis mehr Diagonalen.", `Du hast vom Sechseck aus hochgerechnet: ${n / 6}-mal so viele Ecken, also ${n / 6}-mal so viele Diagonalen. Aber von jeder Ecke gehen dann auch mehr Diagonalen aus. Rechne mit der Regel: Ecken mal Diagonalen pro Ecke, geteilt durch zwei.`)] : []),
      ...(n === 2 * ns[0] ? [mk(ns[0] * (ns[0] - 3), "Doppelt so viele Ecken heißt nicht doppelt so viele Diagonalen.", "Du hast den Wert aus der Zeile darüber verdoppelt. Von jeder Ecke gehen beim größeren Vieleck aber auch mehr Diagonalen aus. Rechne mit der Regel: Ecken mal Diagonalen pro Ecke, geteilt durch zwei.")] : []),
      ...((n * (n - 2)) % 2 === 0 ? [mk((n * (n - 2)) / 2, "Rechne mit den Diagonalen pro Ecke.", "Du hast wohl mit der Zahl der Dreiecke statt mit der Zahl der Diagonalen pro Ecke gerechnet. Nimm die Ecken mal die Diagonalen von einer Ecke und teile durch 2.")] : []),
    ] })],
  ]);
  const first = [[["Viereck"], ["1"], ["2"], ["2"]], [["Fünfeck"], ["2"], ["3"], ["5"]], [["Sechseck"], ["3"], ["4"], ["9"]]] as Inline[][][];
  const tableRetry = `Von den ${ns[0]} Ecken fallen die eigene und die zwei Nachbarecken weg. Wie viele Ecken bleiben für Diagonalen?`;
  return {
    steps: [withWorked({ ...step(
      "Setze die Tabelle mit der Regel fort.",
      [{ t: "table", head: [["Vieleck"], ["Diagonalen von einer Ecke"], ["Dreiecke"], ["Diagonalen insgesamt"]], rows: [...first, ...rows] }],
      `Zu wie vielen Ecken geht von hier aus keine Diagonale? Wie viele bleiben dann übrig?`,
      ns.map((n) => `${n}-Eck: ${n - 3} · ${n - 2} Dreiecke · ${n} · ${n - 3} : 2 = ${(n * (n - 3)) / 2}`).join(" · "),
    ), hintRetry: tableRetry }, [
      wl("Von einer Ecke", "Diagonalen von einer Ecke: Zu der Ecke selbst und zu ihren zwei Nachbarn gibt es keine Diagonale. Also Anzahl der Ecken minus 3."),
      wl("Dreiecke", "Dreiecke: Die Diagonalen von einer Ecke zerlegen das Vieleck in Dreiecke – eins mehr als Diagonalen, also Ecken minus 2."),
      wl("Insgesamt", "Diagonalen insgesamt: Ecken mal Diagonalen von einer Ecke, geteilt durch 2 – weil jede Diagonale zwei Enden hat."),
      ...ns.map((n) => wl("Werte berechnen", `${n}-Eck: ${n} − 3 = **${n - 3}**, ${n} − 2 = **${n - 2}**, ${n} · ${n - 3} : 2 = **${(n * (n - 3)) / 2}**.`)),
    ])],
  };
}

// ===========================================================================
// 3.3 Koordinaten

const coordPt = (rng: Rng, xMax: number, yMax: number, min = 1): Pt => [randInt(rng, min, xMax), randInt(rng, min, yMax)];

function distinctPoints(_rng: Rng, n: number, gen: () => Pt): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < 500 && out.length < n; i++) {
    const p = gen();
    if (out.some((q) => eqPt(p, q) || (q[0] === p[1] && q[1] === p[0] && p[0] !== p[1]))) continue;
    out.push(p);
  }
  return out;
}

const swapMsg = "Erst kommt die x-Koordinate (nach rechts), dann die y-Koordinate (nach oben).";

/** typische Fehler beim Ablesen einer Koordinate (v = richtige, other = die andere Koordinate; per = Einheiten je Kästchen) */
function coordReadMistakes(v: number, other: number, which: "x" | "y", steps = false, per = 1): Mistake[] {
  const axis = which === "x" ? "nach rechts (x-Achse)" : "nach oben (y-Achse)";
  return [
    ...(v !== other ? [mk(other, which === "x" ? "Das ist die Zahl für oben (y), nicht für rechts." : "Das ist die Zahl für rechts (x), nicht für oben.", `Deine Zahl gehört zur anderen Richtung. ${steps ? `Hier ist gefragt, wie weit du ${which === "x" ? "nach rechts" : "nach oben"} gehst.` : `Die erste Zahl sagt, wie weit der Punkt nach rechts liegt (x-Achse), die zweite, wie weit nach oben (y-Achse). Hier ist die ${which === "x" ? "erste" : "zweite"} Zahl gefragt.`} Lies an der ${which === "x" ? "x-Achse direkt unter" : "y-Achse direkt links neben"} dem Punkt ab.`)] : []),
    ...(per > 1 ? [mk(v / per, "Das ist die Zahl der Kästchen, nicht der Wert an der Achse.", `1 Kästchen entspricht ${per} Einheiten. Du hast die Kästchen bis zum Punkt gezählt. Lies stattdessen die Zahl an der Achse direkt ${which === "x" ? "unter" : "links neben"} dem Punkt ab – sie ist ${per}-mal so groß wie die Kästchenzahl.`)] : []),
    mk(v + per, "Verzählt – lies die Zahl an der Achse ab.", per > 1 ? `Vielleicht hast du ein Kästchen zu weit gezählt. Ein Kästchen entspricht ${per} Einheiten – zähle in ${per}er-Schritten oder lies die Zahl an der Achse direkt ${which === "x" ? "unter" : "links neben"} dem Punkt ab.` : `Vielleicht hast du die Linie am Ursprung schon als ersten Schritt mitgezählt. Zähle die Schritte ${axis} vom Ursprung aus oder lies die Zahl an der Achse direkt ab.`),
    mk(v - per, "Verzählt – lies die Zahl an der Achse ab.", per > 1 ? `Vielleicht hast du ein Kästchen zu wenig gezählt. Ein Kästchen entspricht ${per} Einheiten – zähle in ${per}er-Schritten oder lies die Zahl an der Achse direkt ${which === "x" ? "unter" : "links neben"} dem Punkt ab.` : `Vielleicht hast du beim Zählen die letzte Linie am Punkt nicht mitgezählt. Lies die Zahl an der Achse direkt ${which === "x" ? "unter" : "links neben"} dem Punkt ab.`),
  ];
}

/** typische falsche Lagen beim Eintragen eines Punktes (answers = alle Lösungen der Aufgabe, damit nichts kollidiert) */
function placeMistakesFor(p: Pt, xMax: number, yMax: number, answers: Pt[]): { at: Pt; message: string; why: string }[] {
  const cands: [Pt, string, string][] = [
    [[p[1], p[0]], swapMsg, "Du hast die beiden Zahlen vertauscht. Die erste Zahl im Punkt sagt, wie weit du nach rechts gehst (x-Achse), die zweite, wie weit nach oben (y-Achse). Vertauschte Zahlen ergeben einen anderen Punkt."],
    [[p[0] - 1, p[1] - 1], "Beim Zählen bei 1 statt bei 0 begonnen?", "Dein Punkt liegt in beide Richtungen zu knapp. Wahrscheinlich hast du am Ursprung schon mit eins angefangen zu zählen. Am Ursprung steht die Null – der erste Schritt nach rechts führt erst zur Eins."],
    [[p[0] + 1, p[1]], "Zu weit nach rechts.", `Dein Punkt liegt rechts von der ${p[0]} auf der x-Achse. Vielleicht hast du die Linie am Ursprung schon als ersten Schritt gezählt. Suche die ${p[0]} direkt an der x-Achse und geh von dort senkrecht nach oben.`],
    [[p[0], p[1] + 1], "Zu weit nach oben.", `Dein Punkt liegt über der Höhe ${p[1]}. Vielleicht hast du die Linie an der x-Achse schon als ersten Schritt gezählt. Suche die ${p[1]} an der y-Achse und bleib genau auf dieser Höhe.`],
    [[p[0] - 1, p[1]], "Nicht weit genug nach rechts.", `Dein Punkt liegt links von der ${p[0]} auf der x-Achse. Vielleicht hast du beim Zählen einen Schritt ausgelassen. Suche die ${p[0]} direkt an der x-Achse und geh von dort senkrecht nach oben.`],
    [[p[0], p[1] - 1], "Nicht weit genug nach oben.", `Dein Punkt liegt unter der Höhe ${p[1]}. Vielleicht hast du beim Zählen einen Schritt ausgelassen. Suche die ${p[1]} an der y-Achse und bleib genau auf dieser Höhe.`],
  ];
  const out: { at: Pt; message: string; why: string }[] = [];
  for (const [at, message, why] of cands) {
    if (at[0] < 0 || at[1] < 0 || at[0] > xMax || at[1] > yMax || answers.some((q) => eqPt(q, at)) || out.some((o) => eqPt(o.at, at))) continue;
    out.push({ at, message, why });
  }
  return out;
}

/** gestrichelte Hilfslinien von Punkten zu den Achsen */
const helperLines = (pts: Pt[]) => pts.flatMap((p) => [{ points: [[p[0], 0], p] as Pt[], dashed: true, color: "coral" as const }, { points: [[0, p[1]], p] as Pt[], dashed: true, color: "coral" as const }]);

function koordAblesen(level: Level, rng: Rng): Draft {
  // Stufe 3: größere Achsen, teils mit anderer Einteilung (1 Kästchen = 2 Einheiten)
  const alt = level === 3 && rng() < 0.5;
  const per = alt ? 2 : 1;
  const xMax = level === 3 ? (per === 2 ? pick(rng, [14, 16]) : pick(rng, [14, 15, 16])) : level === 2 ? 8 : 6;
  const yMax = level === 3 ? pick(rng, [10, 12]) : level === 2 ? 7 : 6;
  const n = level === 1 ? 2 : 3;
  const pts = distinctPoints(rng, n, () => {
    if (level === 2 && rng() < 0.6) return rng() < 0.5 ? [0, randInt(rng, 1, yMax)] : [randInt(rng, 1, xMax), 0];
    if (level === 3) { const q = coordPt(rng, xMax / per, yMax / per, 1); return [q[0] * per, q[1] * per]; }
    return coordPt(rng, 5, 5, 1);
  });
  if (level === 2 && !pts.some((p) => p[0] === 0 || p[1] === 0)) pts[0] = [0, randInt(rng, 1, yMax)];
  const names = pointNames(rng, n);
  const gapsFor = (p: Pt): Inline[] => [
    num(p[0], { mistakes: coordReadMistakes(p[0], p[1], "x", false, per) }),
    " | ",
    num(p[1], { mistakes: coordReadMistakes(p[1], p[0], "y", false, per) }),
  ];
  const axes = per > 1 ? { xStep: per, yStep: per } : {};
  const coord: Content = { t: "coord", xMax, yMax, ...axes, points: pts.map((p, i) => ({ at: p, label: names[i] })) };
  const solvedCoord: Content = { t: "coord", xMax, yMax, ...axes, points: pts.map((p, i) => ({ at: p, label: names[i] })), lines: helperLines(pts) };
  const rows = pts.map((p, i) => text(`${names[i]}(`, ...gapsFor(p), ")"));
  const explanation = pts.map((p, i) => `${names[i]}(${p[0]}|${p[1]})`).join(", ") + (level === 2 ? ". Liegt ein Punkt auf einer Achse, ist eine Koordinate 0." : "");
  const stepText = (v: number, dir: string) => (per === 1 ? `${v} ${dir}` : `${v / per} Kästchen ${dir} = ${v} Einheiten`);
  const perPoint = pts.map((p, i) => wl("Punkt ablesen", `${names[i]}: ${p[0] === 0 ? "gar nicht nach rechts (liegt auf der y-Achse)" : stepText(p[0], "nach rechts")}, ${p[1] === 0 ? "gar nicht nach oben (liegt auf der x-Achse)" : stepText(p[1], "nach oben")} → **${names[i]}(${p[0]}|${p[1]})**`));
  const workedRead: WorkedLine[] = [
    wl("Vom Ursprung starten", "Starte im Ursprung (0|0). Gehe zuerst nach rechts bis unter den Punkt – das ist die **x-Koordinate**. Dann nach oben bis zum Punkt – das ist die **y-Koordinate**." + (per > 1 ? ` Achtung: 1 Kästchen entspricht ${per} Einheiten – lies die Zahlen an der Achse ab und zähle nicht die Kästchen.` : "")),
    ...perPoint.slice(0, -1),
    { ...perPoint[perPoint.length - 1], show: [solvedCoord] },
    ...(level === 2 ? [wl("Punkte auf Achsen", "Liegt ein Punkt auf einer Achse, ist eine Koordinate 0: Auf der x-Achse ist y = 0, auf der y-Achse ist x = 0.")] : []),
  ];
  if (level === 1) {
    const p = pts[0];
    return {
      intro: [coord],
      steps: [
        withWorked(step(`Wie kommst du vom Ursprung zum Punkt ${names[0]}?`, [text(num(p[0], { mistakes: coordReadMistakes(p[0], p[1], "x", true) }), " Schritte nach rechts, ", num(p[1], { mistakes: coordReadMistakes(p[1], p[0], "y", true) }), " Schritte nach oben")], `Wie viele Schritte nach rechts und nach oben führen vom Ursprung zu ${names[0]}?`, `${p[0]} nach rechts, ${p[1]} nach oben.`), [
          wl("Ursprung", "Der Ursprung ist der Punkt, an dem sich die beiden Achsen treffen: (0|0)."),
          wl("Nach rechts zählen", `Gehe auf der x-Achse nach rechts, bis du genau unter ${names[0]} bist: **${p[0]} ${p[0] === 1 ? "Schritt" : "Schritte"}**.`),
          wl("Nach oben zählen", `Gehe dann nach oben bis zu ${names[0]}: **${p[1]} ${p[1] === 1 ? "Schritt" : "Schritte"}**.`, [{ ...solvedCoord, points: [{ at: p, label: names[0] }], lines: helperLines([p]) } as Content]),
        ]),
        withWorked(step("Gib die Koordinaten der Punkte an.", rows, `Lies zuerst die Zahl auf der x-Achse unter ${names[0]} ab, dann die Zahl auf der y-Achse.`, explanation), workedRead),
      ],
    };
  }
  const scaleNote = per > 1 ? [text(`Achtung: 1 Kästchen entspricht ${per} Einheiten – die Zahlen an der Achse gehen in ${per}er-Schritten.`)] : [];
  const hint = `Lies unter ${names[0]} zuerst x ab, dann y links daneben.` + (per > 1 ? ` Bei 1 Kästchen = ${per} Einheiten zählen die Achsenzahlen, nicht die Kästchen.` : "");
  return { intro: [...scaleNote, coord], steps: [withWorked(step("Gib die Koordinaten der Punkte an.", rows, hint, explanation), workedRead)] };
}

function koordEintragen(level: Level, rng: Rng): Draft {
  const xMax = level === 1 ? 6 : 10, yMax = level === 1 ? 6 : 8;
  let pts: Pt[];
  if (level === 1) pts = [coordPt(rng, 5, 5, 1)];
  else if (level === 2) {
    pts = distinctPoints(rng, 3, () => (rng() < 0.4 ? (rng() < 0.5 ? [0, randInt(rng, 1, yMax)] : [randInt(rng, 1, xMax), 0]) : coordPt(rng, xMax, yMax, 1)));
    if (!pts.some((p) => p[0] === 0 || p[1] === 0)) pts[1] = [randInt(rng, 1, xMax), 0];
  } else {
    const a = randInt(rng, 1, 7);
    let b = randInt(rng, 1, 7);
    if (b === a) b = a + 1;
    const others = distinctPoints(rng, 4, () => coordPt(rng, xMax, yMax, 0)).filter((p) => !(p[0] === a && p[1] === b) && !(p[0] === b && p[1] === a));
    pts = shuffle(rng, [[a, b], [b, a], others[0], others[1]] as Pt[]);
  }
  const names = pointNames(rng, pts.length);
  const solved: Content = { t: "coord", xMax, yMax, points: pts.map((p, i) => ({ at: p, label: names[i] })), lines: helperLines(pts) };
  return {
    steps: [withWorked(step(
      `Trage ${pts.length === 1 ? "den Punkt" : "die Punkte"} ${pts.map((p, i) => `${names[i]}(${p[0]}|${p[1]})`).join(", ")} ein.`,
      [{ t: "coord", xMax, yMax, place: pts.map((p, i) => ({ gap: "gridpoint", label: names[i], answer: p, mistakes: placeMistakesFor(p, xMax, yMax, pts) })) }],
      `Lies bei ${names[0]} zuerst die Zahl für rechts, dann die Zahl für oben.`,
      pts.map((p, i) => `${names[i]}: ${p[0]} nach rechts, ${p[1]} nach oben`).join(" · ") + (level === 3 ? ". Vertauschte Zahlen ergeben einen anderen Punkt!" : ""),
    ), [
      wl("Vom Ursprung starten", "Starte immer im Ursprung (0|0). Die **erste** Zahl sagt, wie weit du nach rechts gehst, die **zweite**, wie weit nach oben."),
      ...pts.map((p, i) => wl("Punkt suchen", `${names[i]}(${p[0]}|${p[1]}): ${p[0] === 0 ? "nicht nach rechts – der Punkt liegt auf der y-Achse" : `${p[0]} nach rechts`}, dann ${p[1] === 0 ? "nicht nach oben – der Punkt liegt auf der x-Achse" : `${p[1]} nach oben`}.`)),
      wl("Lage prüfen", level === 3 ? "Achtung: Zwei Punkte haben dieselben Zahlen, nur vertauscht – sie liegen an ganz verschiedenen Stellen." : "So liegen die Punkte:", [solved]),
    ])],
  };
}

function figurZeichnen(level: Level, rng: Rng): Draft {
  const xMax = 10, yMax = 9;
  if (level < 3) {
    const type = level === 1 ? pick(rng, ["Quadrat", "Rechteck"] as QuadType[]) : pick(rng, ["Parallelogramm", "Raute", "Trapez", "Drachenviereck"] as QuadType[]);
    const { P } = quadForCompletion(rng, type, level === 2 ? rng() < 0.4 : false, xMax, yMax);
    const names = ["A", "B", "C", "D"];
    // Reihenfolge der Auswahl gemischt: die richtige Antwort steht nicht immer an derselben Stelle
    const opts = shuffle(rng, level === 1 ? ["Quadrat", "Rechteck", "Raute", "Trapez"] : [...QUAD_TYPES]);
    const facts = quadFacts(P);
    const actual = quadTypes(P);
    return {
      steps: [
        withWorked(step(
          `Trage die Punkte ${P.map((p, i) => `${names[i]}(${p[0]}|${p[1]})`).join(", ")} ein.`,
          [{ t: "coord", xMax, yMax, place: P.map((p, i) => ({ gap: "gridpoint", label: names[i], answer: p, mistakes: placeMistakesFor(p, xMax, yMax, P) })) }],
          `Starte bei ${names[0]}(${P[0][0]}|${P[0][1]}): erste Zahl nach rechts, zweite nach oben.`,
          P.map((p, i) => `${names[i]}(${p[0]}|${p[1]})`).join(", "),
        ), [
          wl("Vom Ursprung starten", "Starte bei jedem Punkt im Ursprung: Die erste Zahl sagt, wie weit nach rechts, die zweite, wie weit nach oben."),
          wl("Punkte einzeichnen", P.map((p, i) => `${names[i]}: ${p[0]} nach rechts, ${p[1]} nach oben`).join(" · ") + ".", [{ t: "coord", xMax, yMax, points: P.map((p, i) => ({ at: p, label: names[i] })), lines: helperLines(P) }]),
        ]),
        withWorked(step(
          "Verbinde die Punkte der Reihe nach. Welches Viereck entsteht? Wähle die genaueste Bezeichnung.",
          [{ t: "coord", xMax, yMax, points: P.map((p, i) => ({ at: p, label: names[i] })), polygons: [{ points: P }] }, withOptFn({ t: "choice", options: opts, answer: [opts.indexOf(type)] }, (o) => quadTypeWhy("das Viereck", o as QuadType, actual))],
          "Vergleiche die Seitenlängen und die Kästchenmuster: Welche Bezeichnung passt genau?",
          `ABCD ist ${QUAD_ARTICLE[type]}.`,
        ), [
          wl("Seiten", `Seiten: ${facts.sides}`),
          wl("Parallele und Winkel", `${facts.par} ${facts.angles}`),
          wl("Viereck benennen", `Das passt genau zu ${QUAD_DAT[type]} (${TYPE_REASON[type]}): ABCD ist **${QUAD_ARTICLE[type]}**.`),
        ]),
      ],
    };
  }
  // Stufe 3: Turm/Haus aus Punktliste, dann Längen ablesen
  const w = randInt(rng, 2, 6), h = randInt(rng, 2, 6), roof = randInt(rng, 2, 3);
  const x0 = randInt(rng, 1, xMax - w - 1);
  const top = h + roof;
  if (top > yMax) return figurZeichnen(3, rng);
  const house: Pt[] = [[x0, 0], [x0 + w, 0], [x0 + w, h], [x0 + (w % 2 === 0 ? w / 2 : Math.floor(w / 2)), top], [x0, h]];
  if (w % 2 === 1) house[3] = [x0 + Math.floor(w / 2), top];
  const names = ["A", "B", "C", "D", "E"];
  const housePts = house.map((p, i) => ({ at: p, label: names[i] }));
  const sizeRetry = `Die Spitze D liegt bei (${house[3][0]}|${top}). Was sagt die ${top} über die Höhe des Hauses?`;
  return {
    steps: [
      withWorked(step(
        `Trage die Punkte ${house.map((p, i) => `${names[i]}(${p[0]}|${p[1]})`).join(", ")} ein und verbinde sie der Reihe nach.`,
        [{ t: "coord", xMax, yMax, place: house.map((p, i) => ({ gap: "gridpoint", label: names[i], answer: p, mistakes: placeMistakesFor(p, xMax, yMax, house) })) }],
        `Starte bei ${names[0]}(${house[0][0]}|${house[0][1]}): erste Zahl nach rechts, zweite nach oben.`,
        house.map((p, i) => `${names[i]}(${p[0]}|${p[1]})`).join(", "),
      ), [
        wl("Vom Ursprung starten", "Starte bei jedem Punkt im Ursprung: Die erste Zahl sagt, wie weit nach rechts, die zweite, wie weit nach oben. A und B haben die y-Koordinate 0 – sie liegen auf der x-Achse."),
        wl("Punkte einzeichnen", house.map((p, i) => `${names[i]}: ${p[0]} nach rechts, ${p[1]} nach oben`).join(" · ") + ".", [{ t: "coord", xMax, yMax, points: housePts, polygons: [{ points: house }] }]),
      ]),
      withWorked({ ...step(
        "Es entsteht ein Haus. Lies in der Zeichnung ab (1 Kästchen = 1 Einheit).",
        [
          { t: "coord", xMax, yMax, points: housePts, polygons: [{ points: house }] },
          text("Das Haus ist insgesamt ", num(top, { mistakes: [
            mk(h, "Das ist nur die Wand. Das Dach gehört dazu – bis zur Spitze D.", "Du hast nur die Höhe der Wand gemessen, bis zu den Punkten C und E. Das Haus ist aber bis zur Dachspitze D hoch. Lies ab, wie weit D über der x-Achse liegt."),
            mk(roof, "Das ist nur das Dach.", "Du hast nur gemessen, wie hoch das Dach ist – von C bis D. Das ganze Haus reicht vom Boden (x-Achse) bis zur Spitze D."),
            mk(house[3][0], "Das ist die x-Koordinate von D.", "Du hast die erste Zahl von D genommen. Die Höhe liest du an der zweiten Zahl ab – sie sagt, wie weit D über der x-Achse liegt."),
            mk(top + 1, "Linien statt Kästchen gezählt?", "Vielleicht hast du die Linie am Boden mitgezählt. Zähle die Kästchen vom Boden bis zur Spitze oder lies die y-Koordinate von D ab."),
          ] }), " Einheiten hoch und ", num(w, { mistakes: [
            mk(x0 + w, "Das ist die x-Koordinate von B.", "Du hast nur abgelesen, wo B liegt. Das Haus beginnt aber nicht beim Ursprung, sondern bei A. Rechne: x von B minus x von A."),
            mk(w + 1, "Zähle die Kästchen, nicht die Gitterlinien.", "Du hast die Gitterlinien von A bis B gezählt, auch die an A. So kommt zu viel heraus. Zähle die Kästchen oder rechne mit den x-Koordinaten: x von B minus x von A."),
            mk(x0, "Das ist die x-Koordinate von A.", "Du hast abgelesen, wo A liegt. Die Breite ist der Abstand von A bis B. Rechne: x von B minus x von A."),
          ] }), " Einheiten breit."),
        ],
        "Die Höhe liest du an der y-Koordinate der Spitze ab, die Breite am Unterschied der x-Koordinaten von A und B.",
        `Höhe: y-Koordinate von D = ${top}. Breite: ${x0 + w} − ${x0} = ${w}.`,
      ), hintRetry: sizeRetry }, [
        wl("Höhe bestimmen", `Höhe: Das Haus steht auf der x-Achse (y = 0) und reicht bis zur Spitze D(${house[3][0]}|${top}). Die y-Koordinate von D ist die Höhe: **${top} Einheiten**.`),
        wl("Breite bestimmen", `Breite: A liegt bei x = ${x0}, B bei x = ${x0 + w}. Breite = ${x0 + w} − ${x0} = **${w} Einheiten**.`),
      ]),
    ],
  };
}

function koordViereckErgaenzen(level: Level, rng: Rng): Draft {
  const xMax = 10, yMax = 9;
  const type: QuadType = level === 1 ? "Rechteck" : level === 2 ? "Parallelogramm" : pick(rng, ["Drachenviereck", "Raute"]);
  for (;;) {
    let { P } = quadForCompletion(rng, type, level === 3, xMax, yMax);
    const names = ["A", "B", "C", "D"];
    let missing = 3;
    let condition = "";
    if (type === "Drachenviereck") {
      const s = [0, 1, 2, 3].map((i) => len2(sub(P[(i + 1) % 4], P[i])));
      if (!(s[0] === s[3] && s[1] === s[2])) P = [P[1], P[2], P[3], P[0]];
      const s2 = [0, 1, 2, 3].map((i) => len2(sub(P[(i + 1) % 4], P[i])));
      if (!(s2[0] === s2[3] && s2[1] === s2[2])) continue;
      missing = pick(rng, [1, 3]);
      condition = " mit AB = AD und CB = CD";
    }
    if (type === "Rechteck" && isParallel(sub(P[1], P[0]), [1, 1])) continue;
    const target = P[missing];
    const given = [0, 1, 2, 3].filter((i) => i !== missing);
    const article = type === "Raute" ? "eine Raute" : type === "Drachenviereck" ? "ein Drachenviereck" : QUAD_ARTICLE[type];
    const wrongD = add(P[(missing + 1) % 4], sub(P[(missing + 3) % 4], P[(missing + 2) % 4]));
    void wrongD;
    const help = completionHelp(type, P, missing, xMax, yMax);
    const m1 = (missing + 1) % 4, m2 = (missing + 2) % 4, m3 = (missing + 3) % 4;
    const retry = type === "Drachenviereck"
      ? undefined
      : `Von ${names[m2]} nach ${names[m3]} geht es ${moveText(sub(P[m3], P[m2]))}. Gehe von ${names[m1]} aus genauso weit: Wo liegt ${names[missing]}?`;
    return {
      intro: [text(`${given.map((i) => `${names[i]}(${P[i][0]}|${P[i][1]})`).join(", ")} und ${names[missing]} sollen ${article} ABCD${condition} bilden.`)],
      steps: [
        withWorked({ ...step(
          `Setze den Punkt ${names[missing]}.`,
          [{ t: "coord", xMax, yMax, points: given.map((i) => ({ at: P[i], label: names[i] })), place: [{ gap: "gridpoint", label: names[missing], answer: target, mistakes: help.mistakes }] }],
          type === "Drachenviereck" ? "Spiegele den gegenüberliegenden Eckpunkt an der Linie AC." : "Gegenüberliegende Seiten sind parallel und gleich lang: Gehe von einem Nachbarpunkt aus genauso weit wie auf der gegenüberliegenden Seite.",
          `${names[missing]}(${target[0]}|${target[1]})`,
        ), ...(retry ? { hintRetry: retry } : {}) }, help.worked),
        withWorked(step(
          `Gib die Koordinaten von ${names[missing]} an.`,
          [text(`${names[missing]}(`, num(target[0], { mistakes: coordReadMistakes(target[0], target[1], "x") }), " | ", num(target[1], { mistakes: coordReadMistakes(target[1], target[0], "y") }), ")")],
          `Lies am gesetzten Punkt ${names[missing]} zuerst die x-Koordinate ab, dann die y-Koordinate.`,
          `${names[missing]}(${target[0]}|${target[1]})`,
        ), [
          wl("Nach rechts zählen", `Gehe vom Ursprung nach rechts, bis du unter ${names[missing]} bist: x = ${target[0]}.`),
          wl("Nach oben zählen", `Gehe dann nach oben bis zu ${names[missing]}: y = ${target[1]}.`),
          wl("Koordinaten angeben", `Also: **${names[missing]}(${target[0]}|${target[1]})** – erst x, dann y.`),
        ]),
      ],
    };
  }
}

function koordFehlerFinden(level: Level, rng: Rng): Draft {
  const name = pick(rng, NAMES);
  if (level === 1) {
    const kind = pick(rng, ["swap", "swap", "offByOne", "correct"]);
    let a = randInt(rng, 1, 6), b = randInt(rng, 1, 6);
    if (a === b) b = a === 6 ? 2 : a + 1;
    const shown: Pt = kind === "swap" ? [b, a] : kind === "offByOne" ? [a - 1, b - 1] : [a, b];
    if (kind === "offByOne" && (a < 2 || b < 2)) return koordFehlerFinden(1, rng);
    const P = pick(rng, ["A", "B", "P", "Q", "R"]);
    const base = ["x- und y-Koordinate vertauscht", "beim Zählen bei 1 statt bei 0 begonnen", "Der Punkt ist richtig eingetragen."];
    const options = shuffle(rng, base);
    const answerIdx = kind === "swap" ? 0 : kind === "offByOne" ? 1 : 2;
    const answer = options.indexOf(base[answerIdx]);
    const readIt = `Lies zuerst ab, wo der eingetragene Punkt liegt: erst nach rechts (x), dann nach oben (y). Vergleiche dann Zahl für Zahl mit ${P}(${a}|${b}).`;
    const ms: OptWhy[] = [
      [base[0], "Sind die Zahlen wirklich vertauscht?", `${readIt} Vertauscht heißt: Die erste Zahl von ${P} steht beim eingetragenen Punkt an zweiter Stelle und umgekehrt.`],
      [base[1], "Ist wirklich jede Zahl um eins zu klein?", `${readIt} Wer am Ursprung schon mit eins anfängt zu zählen, landet bei beiden Zahlen eine Einheit zu früh – beide wären um eins zu klein.`],
      [base[2], "Vergleiche noch einmal genau.", `${readIt} Nur wenn beide Zahlen genau übereinstimmen, ist der Punkt richtig eingetragen.`],
    ];
    return {
      intro: [text(`${name} sollte den Punkt ${P}(${a}|${b}) eintragen.`), { t: "coord", xMax: 7, yMax: 7, points: [{ at: shown, label: P }] }],
      steps: [withWorked(step(
        `Was hat ${name} gemacht?`,
        [withOpt({ t: "choice", options, answer: [answer] }, ms)],
        `Lies die Koordinaten des eingetragenen Punktes ab und vergleiche mit ${P}(${a}|${b}).`,
        `Eingetragen ist (${shown[0]}|${shown[1]}). ` + ["Die Zahlen sind vertauscht: Erst kommt x (nach rechts), dann y (nach oben).", "Jede Koordinate ist um 1 zu klein – gezählt wird ab dem Ursprung 0.", "Das stimmt genau."][answerIdx],
      ), [
        wl("Eingetragenen Punkt ablesen", `Lies den eingetragenen Punkt ab: ${shown[0]} nach rechts, ${shown[1]} nach oben – also (${shown[0]}|${shown[1]}).`, [{ t: "coord", xMax: 7, yMax: 7, points: [{ at: shown, label: P }], lines: helperLines([shown]) }]),
        wl("Richtigen Punkt bestimmen", `Richtig wäre ${P}(${a}|${b}): ${a} nach rechts, ${b} nach oben.`),
        wl("Fehler benennen", kind === "swap" ? `Die beiden Zahlen sind vertauscht: **x- und y-Koordinate vertauscht**.` : kind === "offByOne" ? `Beide Zahlen sind um eins zu klein: ${name} hat **beim Zählen bei 1 statt bei 0 begonnen**.` : `Beide Zahlen stimmen: **Der Punkt ist richtig eingetragen.**`),
      ])],
    };
  }
  if (level === 2) {
    // ungleichmäßige Einteilung: eine Achse mit Fehler, als Zeichnung
    const axis = pick(rng, ["x", "y"]);
    const kind = pick(rng, ["skip", "double", "ok"]);
    const W = 16, H = 12;
    const ox = 2, oy = H - 2;
    const items: FigureItem[] = [seg([ox, oy], [W - 0.5, oy]), seg([ox, oy], [ox, 0.5]), txt([W - 0.6, oy + 1], "x"), txt([ox - 1, 0.8], "y"), txt([ox - 0.7, oy + 0.8], "0")];
    const nx = 7, ny = 4;
    const errAt = randInt(rng, 2, (axis === "x" ? nx : ny) - 1);
    const sx = 2, sy = 2;
    // x-Achse
    let pos = ox;
    for (let i = 1; i <= nx; i++) {
      pos += axis === "x" && kind === "double" && i === errAt ? 2 * sx : sx;
      const labelNum = axis === "x" && kind === "skip" && i >= errAt ? i + 1 : i;
      if (pos > W - 1) break;
      items.push(seg([pos, oy - 0.3], [pos, oy + 0.3]), txt([pos, oy + 0.9], String(labelNum)));
    }
    pos = oy;
    for (let i = 1; i <= ny; i++) {
      pos -= axis === "y" && kind === "double" && i === errAt ? 2 * sy : sy;
      const labelNum = axis === "y" && kind === "skip" && i >= errAt ? i + 1 : i;
      if (pos < 1) break;
      items.push(seg([ox - 0.3, pos], [ox + 0.3, pos]), txt([ox - 0.9, pos], String(labelNum)));
    }
    const options = ["Die Einteilung der x-Achse ist nicht gleichmäßig.", "Die Einteilung der y-Achse ist nicht gleichmäßig.", "Die Achsen sind richtig eingeteilt."];
    const answer = kind === "ok" ? 2 : axis === "x" ? 0 : 1;
    const checkAxis = (a: string) => `Prüfe auf der ${a}-Achse zwei Dinge: Ist der Abstand von Zahl zu Zahl überall gleich groß (zähle die Kästchen)? Und kommen die Zahlen lückenlos der Reihe nach?`;
    const ms: OptWhy[] = [
      [options[0], "Schau dir die x-Achse noch einmal genau an.", checkAxis("x")],
      [options[1], "Schau dir die y-Achse noch einmal genau an.", checkAxis("y")],
      [options[2], "Prüfe beide Achsen Zahl für Zahl.", `${checkAxis("x")} Mach dasselbe auf der y-Achse.`],
    ];
    return {
      intro: [text(`${name} hat ein Koordinatensystem gezeichnet.`), fig(W, H, items, true)],
      steps: [withWorked(step(
        "Ist das Koordinatensystem richtig eingeteilt?",
        [withOpt({ t: "choice", options, answer: [answer] }, ms)],
        "Zähle auf jeder Achse die Kästchen zwischen zwei Zahlen. Ist der Abstand überall gleich, und fehlt keine Zahl?",
        kind === "ok" ? "Beide Achsen sind gleichmäßig eingeteilt." : kind === "skip" ? `Auf der ${axis}-Achse fehlt die ${errAt}: Nach ${errAt - 1} kommt gleich ${errAt + 1}.` : `Auf der ${axis}-Achse ist der Abstand vor der ${errAt} doppelt so groß wie die anderen.`,
      ), [
        wl("Regel der Achsen", "Auf jeder Achse muss der Abstand von Zahl zu Zahl immer gleich groß sein, und die Zahlen müssen lückenlos der Reihe nach kommen."),
        wl("Abstände prüfen", "Zähle auf beiden Achsen die Kästchen zwischen den Zahlen: Hier sind es normalerweise 2 Kästchen pro Schritt."),
        wl("Einteilung beurteilen", kind === "ok" ? "Auf beiden Achsen ist alles gleichmäßig und keine Zahl fehlt: **Die Achsen sind richtig eingeteilt.**" : kind === "skip" ? `Auf der ${axis}-Achse fehlt die ${errAt}: Nach ${errAt - 1} kommt gleich ${errAt + 1}. **Die Einteilung der ${axis}-Achse ist nicht gleichmäßig.**` : `Auf der ${axis}-Achse ist der Abstand vor der ${errAt} doppelt so groß wie die anderen. **Die Einteilung der ${axis}-Achse ist nicht gleichmäßig.**`),
      ])],
    };
  }
  const pts = distinctPoints(rng, 4, () => [randInt(rng, 0, 14), randInt(rng, 0, 11)] as Pt);
  const names = pointNames(rng, 4);
  const mx = Math.max(...pts.map((p) => p[0])), my = Math.max(...pts.map((p) => p[1]));
  if (mx === my) return koordFehlerFinden(3, rng);
  const xs = [...new Set(pts.map((p) => p[0]))].sort((u, v) => v - u), ys = [...new Set(pts.map((p) => p[1]))].sort((u, v) => v - u);
  const lastX = pts[3][0], lastY = pts[3][1];
  return {
    intro: [text(`${name} will die Punkte ${pts.map((p, i) => `${names[i]}(${p[0]}|${p[1]})`).join(", ")} eintragen.`)],
    steps: [withWorked(step(
      "Wie lang müssen die Achsen mindestens sein?",
      [text("x-Achse mindestens bis ", num(mx, { mistakes: [
        mk(my, "Das ist die größte y-Koordinate. Für die x-Achse zählt die erste Zahl.", "Du hast die größte zweite Zahl genommen. Die zweite Zahl ist die y-Koordinate – sie gehört zur y-Achse. Für die x-Achse brauchst du die größte erste Zahl."),
        mk(mx + 1, "Mindestens heißt: so kurz wie möglich.", "Deine Achse wäre lang genug, aber sie muss nicht so lang sein. Mindestens heißt: gerade so lang, dass der Punkt mit der größten ersten Zahl noch draufpasst."),
        ...(xs.length > 1 ? [mk(xs[1], "Ein Punkt passt so nicht drauf.", "Mit dieser Länge passt nicht jeder Punkt aufs Blatt. Suche unter allen ersten Zahlen die größte.")] : []),
        mk(lastX, "Das ist nur die x-Koordinate des letzten Punktes.", "Du hast die erste Zahl des letzten Punktes genommen. Die Achse muss aber für alle Punkte reichen. Suche unter allen ersten Zahlen die größte."),
      ] })), text("y-Achse mindestens bis ", num(my, { mistakes: [
        mk(mx, "Das ist die größte x-Koordinate. Für die y-Achse zählt die zweite Zahl.", "Du hast die größte erste Zahl genommen. Die erste Zahl ist die x-Koordinate – sie gehört zur x-Achse. Für die y-Achse brauchst du die größte zweite Zahl."),
        ...(ys.length > 1 ? [mk(ys[1], "Ein Punkt passt so nicht drauf.", "Mit dieser Länge passt nicht jeder Punkt aufs Blatt. Suche unter allen zweiten Zahlen die größte.")] : []),
        mk(lastY, "Das ist nur die y-Koordinate des letzten Punktes.", "Du hast die zweite Zahl des letzten Punktes genommen. Die Achse muss aber für alle Punkte reichen. Suche unter allen zweiten Zahlen die größte."),
        mk(my + 1, "Mindestens heißt: so kurz wie möglich.", "Deine Achse wäre lang genug, aber sie muss nicht so lang sein. Mindestens heißt: gerade so lang, dass der Punkt mit der größten zweiten Zahl noch draufpasst."),
      ] }))],
      "Suche die größte x-Koordinate (erste Zahl) und die größte y-Koordinate (zweite Zahl).",
      `Größte x-Koordinate: ${mx}, größte y-Koordinate: ${my}.`,
    ), [
      wl("Achsenlänge", "Die x-Achse muss so lang sein, dass der Punkt mit der größten **ersten** Zahl draufpasst. Die y-Achse muss für die größte **zweite** Zahl reichen."),
      wl("Größte x-Koordinate", `Erste Zahlen: ${pts.map((p) => p[0]).join(", ")}. Die größte ist ${mx}. Also x-Achse mindestens bis **${mx}**.`),
      wl("Größte y-Koordinate", `Zweite Zahlen: ${pts.map((p) => p[1]).join(", ")}. Die größte ist ${my}. Also y-Achse mindestens bis **${my}**.`),
    ])],
  };
}

function koordVerschieben(level: Level, rng: Rng): Draft {
  const n = 3;
  for (;;) {
    const pts = distinctPoints(rng, n, () => coordPt(rng, 7, 7, 1));
    if (pts.length < 3 || Math.abs(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]))) < 4) continue;
    const names = ["A", "B", "C"];
    let dx = 0, dy = 0;
    if (level === 1) dx = randInt(rng, 2, 6);
    else if (level === 2) dy = randInt(rng, 2, 5);
    else { dx = randInt(rng, -3, 6); dy = randInt(rng, -3, 5); if (dx === 0 || dy === 0) continue; }
    const moved = pts.map((p) => add(p, [dx, dy]));
    if (moved.some((p) => p[0] < 0 || p[1] < 0)) continue;
    const change = level === 1 ? `Alle x-Koordinaten werden um ${dx} größer.` : level === 2 ? `Alle y-Koordinaten werden um ${dy} größer.` : `Alle x-Koordinaten werden um ${Math.abs(dx)} ${dx > 0 ? "größer" : "kleiner"}, alle y-Koordinaten um ${Math.abs(dy)} ${dy > 0 ? "größer" : "kleiner"}.`;
    const coordMs = (p: number, d: number, other: number, which: "x" | "y"): Mistake[] => d === 0
      ? [mk(p + other, `Nur die ${which === "x" ? "y" : "x"}-Koordinaten ändern sich.`, `Die ${which}-Koordinate bleibt hier gleich. Du hast die Änderung bei der falschen Koordinate gerechnet. Lies noch einmal: Welche Koordinaten werden größer?`),
        mk(other, "Das ist die andere Koordinate.", `Du hast die x- und die y-Koordinate vertauscht abgeschrieben. Die ${which}-Koordinate bleibt hier gleich – schreibe sie an ihrer Stelle ab und ändere nur die andere.`)]
      : [mk(p - d, d > 0 ? "Größer heißt: addieren." : "Kleiner heißt: subtrahieren.", d > 0 ? `Du hast abgezogen. „Größer werden“ heißt aber: dazuzählen.` : `Du hast addiert. „Kleiner werden“ heißt aber: abziehen.`),
        mk(p, `Die ${which}-Koordinate ändert sich auch.`, `Du hast die ${which}-Koordinate abgeschrieben. Laut Aufgabe wird sie aber ${d > 0 ? "größer" : "kleiner"}. ${d > 0 ? "Zähl die Änderung dazu." : "Zieh die Änderung ab."}`),
        ...(level === 3 ? [mk(p + other, "Die Zahlen für x und y sind vertauscht.", `Du hast bei der ${which}-Koordinate die Änderung der anderen Koordinate gerechnet. Achte darauf, welche Zahl zu x und welche zu y gehört.`)] : [])];
    const rows = pts.map((p, i): Inline[][] => [[`${names[i]}(${p[0]}|${p[1]})`], [`${names[i]}′(`, num(moved[i][0], { mistakes: coordMs(p[0], dx, dy, "x") }), " | ", num(moved[i][1], { mistakes: coordMs(p[1], dy, dx, "y") }), ")"]]);
    const xMax = Math.max(10, ...moved.map((p) => p[0] + 1)), yMax = Math.max(9, ...moved.map((p) => p[1] + 1));
    const hDir = dx > 0 ? "rechts" : "links", vDir = dy > 0 ? "oben" : "unten";
    const numMs = (v: number, which: string) => [
      mk(v === Math.abs(dx) ? moved[0][0] : moved[0][1], "Das ist eine neue Koordinate, nicht die Verschiebung.", `Du hast eine Koordinate eines verschobenen Punktes eingetragen. Gefragt ist, um wie viel sich die Koordinate verändert hat – also wie weit das Dreieck ${which} gewandert ist.`),
      mk(v + 1, "Linien statt Schritte gezählt?", `Du hast wohl die Gitterlinien vom alten zum neuen Punkt gezählt, auch die am Startpunkt. Rechne lieber: neue Koordinate minus alte Koordinate.`),
    ];
    const selMs = (options: string[], right: string): OptWhy[] => options.filter((o) => o !== right).map((o): OptWhy => {
      const opposite: Record<string, string> = { rechts: "links", links: "rechts", oben: "unten", unten: "oben" };
      if (opposite[o] === right) return [o, "Genau andersherum.", right === "rechts" || right === "links" ? `Vergleiche die x-Koordinaten vorher und nachher: Werden sie größer oder kleiner? Auf der x-Achse werden die Zahlen in Pfeilrichtung größer – dorthin wandert das Dreieck, wenn x größer wird.` : `Vergleiche die y-Koordinaten vorher und nachher: Werden sie größer oder kleiner? Auf der y-Achse werden die Zahlen in Pfeilrichtung größer – dorthin wandert das Dreieck, wenn y größer wird.`];
      return [o, "Falsche Richtung.", `Wenn sich die x-Koordinate ändert, wandert das Dreieck waagerecht. Ändert sich die y-Koordinate, wandert es senkrecht. Welche Koordinate ändert sich hier?`];
    });
    const describe: Content = level === 3
      ? text("Das Dreieck wird um ", num(Math.abs(dx), { mistakes: numMs(Math.abs(dx), "waagerecht") }), " nach ", selM(["rechts", "links"], dx > 0 ? 0 : 1, selMs(["rechts", "links"], hDir)), " und um ", num(Math.abs(dy), { mistakes: numMs(Math.abs(dy), "senkrecht") }), " nach ", selM(["oben", "unten"], dy > 0 ? 0 : 1, selMs(["oben", "unten"], vDir)), " verschoben.")
      : (() => {
        // vier Richtungen in gemischter Reihenfolge: die Richtung steht nicht immer an derselben Stelle
        const dirs = shuffle(rng, ["rechts", "links", "oben", "unten"]);
        const right = dx ? "rechts" : "oben";
        return text("Das Dreieck wird um ", num(Math.abs(dx || dy), { mistakes: numMs(Math.abs(dx || dy), dx ? "waagerecht" : "senkrecht") }), " nach ", selM(dirs, dirs.indexOf(right), selMs(dirs, right)), " verschoben.");
      })();
    const solved: Content = { t: "coord", xMax, yMax, points: [...pts.map((p, i) => ({ at: p, label: names[i] })), ...moved.map((p, i) => ({ at: p, label: names[i] + "′" }))], polygons: [{ points: pts }, { points: moved }], lines: [{ points: [pts[0], moved[0]], color: "coral" }] };
    const rule = `${dx === 0 ? "x bleibt gleich" : `x ${dx > 0 ? "+" : "−"} ${Math.abs(dx)}`}, ${dy === 0 ? "y bleibt gleich" : `y ${dy > 0 ? "+" : "−"} ${Math.abs(dy)}`}`;
    return {
      intro: [text(`Das Dreieck ABC wird verändert: ${change}`), { t: "coord", xMax, yMax, points: pts.map((p, i) => ({ at: p, label: names[i] })), polygons: [{ points: pts }] }],
      steps: [
        withWorked(step("Gib die neuen Koordinaten an.", [{ t: "table", head: [["alt"], ["neu"]], rows }], level === 3 ? `Was heißt „x wird um ${Math.abs(dx)} ${dx > 0 ? "größer" : "kleiner"}“ für ${names[0]}(${pts[0][0]}|${pts[0][1]})?` : `Addiere bei jedem Punkt ${Math.abs(dx || dy)} zu der Koordinate, die sich ändert.`, moved.map((p, i) => `${names[i]}′(${p[0]}|${p[1]})`).join(", ")), [
          wl("Verschiebungsregel", `Die Regel: ${rule}.${dx > 0 || dy > 0 ? " Größer heißt: dazuzählen." : ""}${dx < 0 || dy < 0 ? " Kleiner heißt: abziehen." : ""}`),
          ...pts.map((p, i) => wl("Punkte verschieben", `${names[i]}(${p[0]}|${p[1]}) → **${names[i]}′(${moved[i][0]}|${moved[i][1]})**`)),
        ]),
        withWorked({ ...step("Wie liegt das neue Dreieck im Vergleich zum alten?", [describe],
          `Vergleiche ${names[0]}(${pts[0][0]}|${pts[0][1]}) mit ${names[0]}′(${moved[0][0]}|${moved[0][1]}): ${level === 3 ? "Wie verändert sich die x-Koordinate, wie die y-Koordinate?" : "Welche der beiden Koordinaten hat sich verändert, welche ist gleich geblieben?"}`,
          level === 3 ? `${Math.abs(dx)} nach ${hDir} und ${Math.abs(dy)} nach ${vDir}.` : `Um ${Math.abs(dx || dy)} nach ${dx ? "rechts" : "oben"}.`),
        hintRetry: level === 3 ? `Rechne bei ${names[0]} neue minus alte Koordinate, für x und für y getrennt. Größere x-Koordinate heißt rechts, größere y-Koordinate heißt oben.` : `Rechne bei ${names[0]} neue minus alte Koordinate für die ${dx ? "x" : "y"}-Koordinate. ${dx ? "Größere x-Koordinate heißt: weiter rechts, kleinere: weiter links." : "Größere y-Koordinate heißt: weiter oben, kleinere: weiter unten."}` }, [
          wl("Koordinaten und Lage", "Größere x-Koordinate heißt: weiter rechts, kleinere: weiter links. Größere y-Koordinate heißt: weiter oben, kleinere: weiter unten."),
          wl("Änderung bestimmen", level === 3 ? `Die x-Koordinaten werden um ${Math.abs(dx)} ${dx > 0 ? "größer" : "kleiner"}, die y-Koordinaten um ${Math.abs(dy)} ${dy > 0 ? "größer" : "kleiner"}.` : dx ? `Die x-Koordinaten werden um ${dx} größer, die y-Koordinaten bleiben gleich.` : `Die y-Koordinaten werden um ${dy} größer, die x-Koordinaten bleiben gleich.`, [solved]),
          wl("Richtung angeben", level === 3 ? `Also: um **${Math.abs(dx)} nach ${hDir}** und um **${Math.abs(dy)} nach ${vDir}**.` : `Also: um **${Math.abs(dx || dy)} nach ${dx ? "rechts" : "oben"}**.`),
        ]),
      ],
    };
  }
}

/** Koordinatensystem als Zeichnung (für beschriftete Linien); lines in Koordinaten (y nach oben) */
function coordFigure(xMax: number, yMax: number, lines: { a: Pt; b: Pt; label: string }[]): Content {
  const ox = 1.5, oy = yMax + 1.5;
  const P = (p: Pt): Pt => [ox + p[0], oy - p[1]];
  const items: FigureItem[] = [seg(P([0, 0]), P([xMax + 0.6, 0])), seg(P([0, 0]), P([0, yMax + 0.6])), txt(P([xMax + 0.9, -0.6]), "x"), txt(P([-0.7, yMax + 0.9]), "y"), txt(P([-0.6, -0.6]), "0")];
  for (let x = 1; x <= xMax; x++) items.push(seg(P([x, -0.2]), P([x, 0.2])), txt(P([x, -0.7]), String(x)));
  for (let y = 1; y <= yMax; y++) items.push(seg(P([-0.2, y]), P([0.2, y])), txt(P([-0.7, y]), String(y)));
  const taken: Pt[] = [];
  for (const l of lines) {
    items.push(seg(P(l.a), P(l.b), { color: "accent" }));
    // Kandidaten in Koordinaten (y nach oben): hinter den Enden, sonst kurz davor seitlich
    const d = sub(l.b, l.a);
    const u = mul(d, 1 / Math.sqrt(len2(d)));
    const n = perp(u);
    const cands: Pt[] = [add(l.b, mul(u, 0.7)), sub(l.a, mul(u, 0.7))];
    for (const f of [0.85, 0.15, 0.7, 0.3]) for (const sg of [1, -1]) cands.push(add(add(l.a, mul(d, f)), mul(n, 0.6 * sg)));
    const others = lines.filter((o) => o !== l);
    const ok = (c: Pt) => c[0] > 0.4 && c[0] < xMax + 0.8 && c[1] > 0.5 && c[1] < yMax + 0.8 && taken.every((t) => len2(sub(t, c)) > 1) && others.every((o) => distPointSegment(c, o.a, o.b) > 0.55);
    const spot = cands.find(ok) ?? cands[0];
    taken.push(spot);
    items.push(txt(P(spot), l.label));
  }
  return fig(xMax + 3, yMax + 3, items);
}

function punktmengen(level: Level, rng: Rng): Draft {
  const xMax = 10, yMax = 10;
  const names = ["a", "b", "c", "d"];
  if (level === 1 || level === 3) {
    let lines: { pts: Pt[]; desc: string; probe: string }[];
    let ask: string;
    let c = 0, s2 = 0, kind = "";
    if (level === 1) {
      c = randInt(rng, 2, 8);
      const alt = pick(rng, [c - 1, c + 1].filter((v) => v >= 1 && v <= 9));
      lines = [
        { pts: [[0, c], [xMax, c]], desc: `waagerecht bei y = ${c}`, probe: "" },
        { pts: [[c, 0], [c, yMax]], desc: `senkrecht bei x = ${c}`, probe: `Auf dieser Linie haben alle Punkte dieselbe **x**-Koordinate, zum Beispiel (${c}|1) und (${c}|5). Gefragt ist aber die **y**-Koordinate – die zweite Zahl.` },
        { pts: [[0, alt], [xMax, alt]], desc: `waagerecht bei y = ${alt}`, probe: `Die Linie ist waagerecht – das passt. Aber lies an der y-Achse genau ab, bei welcher Zahl sie liegt: Die Punkte darauf haben die y-Koordinate ${alt}.` },
        { pts: [[alt, 0], [alt, yMax]], desc: `senkrecht bei x = ${alt}`, probe: `Auf einer senkrechten Linie haben alle Punkte dieselbe x-Koordinate. Gefragt ist aber die y-Koordinate. Punkte mit gleicher y-Koordinate liegen alle gleich hoch.` },
      ];
      ask = `Auf welcher Linie liegen alle Punkte mit der y-Koordinate ${c}?`;
    } else {
      s2 = randInt(rng, 6, 10);
      kind = pick(rng, ["gleich", "summe"]);
      lines = [
        { pts: [[0, 0], [Math.min(xMax, yMax), Math.min(xMax, yMax)]], desc: "x = y", probe: `Auf dieser Linie liegen Punkte wie (2|2) und (5|5): x und y sind gleich.` },
        { pts: [[0, s2], [s2, 0]], desc: `x + y = ${s2}`, probe: `Auf dieser Linie liegen Punkte wie (0|${s2}) und (${s2}|0): Hier ergeben x und y zusammen ${s2}.` },
        { pts: [[0, s2 - 2], [s2 - 2, 0]], desc: `x + y = ${s2 - 2}`, probe: `Auf dieser Linie liegen Punkte wie (0|${s2 - 2}) und (${s2 - 2}|0): Hier ergeben x und y zusammen ${s2 - 2}.` },
        { pts: [[0, 2], [8, 10]], desc: "y = x + 2", probe: `Auf dieser Linie liegen Punkte wie (0|2) und (3|5): Die y-Koordinate ist immer um 2 größer als die x-Koordinate.` },
      ];
      ask = kind === "gleich" ? "Auf welcher Linie liegen alle Punkte, bei denen x- und y-Koordinate gleich sind?" : `Auf welcher Linie liegen alle Punkte, bei denen x- und y-Koordinate zusammen ${s2} ergeben?`;
      if (kind === "summe") lines = [lines[1], lines[0], lines[2], lines[3]];
    }
    const order = shuffle(rng, [0, 1, 2, 3]);
    const correct = names[order.indexOf(0)];
    const ex = level === 1 ? `Alle Punkte mit gleicher y-Koordinate liegen auf einer waagerechten Linie (Parallele zur x-Achse) – Linie ${correct}.` : `Linie ${correct}: z. B. ${lines[0].desc === "x = y" ? "(2|2), (5|5)" : `(0|${lines[0].pts[0][1]}), (${lines[0].pts[1][0]}|0)`} liegen darauf.`;
    const ms: OptWhy[] = order.map((li, k): OptWhy => [`Linie ${names[k]}`, "Prüfe einen Punkt auf dieser Linie.", lines[li].probe]).filter((_, k) => order[k] !== 0);
    const examples = level === 1 ? `(1|${c}), (4|${c}) und (7|${c})` : kind === "gleich" ? "(1|1), (3|3) und (6|6)" : `(1|${s2 - 1}), (3|${s2 - 3}) und (${s2 - 2}|2)`;
    const solvedFig = coordFigure(xMax, yMax, order.map((li, k) => ({ a: lines[li].pts[0], b: lines[li].pts[1], label: names[k] })));
    return {
      intro: [coordFigure(xMax, yMax, order.map((li, k) => ({ a: lines[li].pts[0], b: lines[li].pts[1], label: names[k] })))],
      steps: [withWorked(step(ask, [withOpt({ t: "choice", options: names.map((n) => `Linie ${n}`), answer: [names.indexOf(correct)] }, ms)], level === 1 ? `Probiere zwei Punkte mit der y-Koordinate ${c}: Wo liegen sie?` : `Probiere zwei Punkte, bei denen ${kind === "gleich" ? "x und y gleich sind" : `x + y = ${s2} ist`}: Wo liegen sie?`, ex), [
        wl("Beispielpunkte", `Suche Beispielpunkte, die die Bedingung erfüllen: ${examples}.`),
        wl("Lage der Punkte", level === 1 ? `Diese Punkte liegen alle gleich hoch – auf einer waagerechten Linie bei y = ${c}, parallel zur x-Achse.` : kind === "gleich" ? "Diese Punkte liegen auf einer schrägen Linie durch den Ursprung." : `Diese Punkte liegen auf einer schrägen Linie von (0|${s2}) bis (${s2}|0).`, [solvedFig]),
        wl("Linie wählen", `Das ist **Linie ${correct}**.`),
      ])],
    };
  }
  // Stufe 2: Achsen
  const axis = pick(rng, ["x", "y"]);
  const other = axis === "x" ? "y" : "x";
  const ptsOn: Pt[] = axis === "x" ? [[randInt(rng, 1, 9), 0], [0, 0]] : [[0, randInt(rng, 1, 9)], [0, 0]];
  const ptsOff: Pt[] = axis === "x" ? [[0, randInt(rng, 1, 9)], [randInt(rng, 1, 9), 1]] : [[randInt(rng, 1, 9), 0], [1, randInt(rng, 1, 9)]];
  const extraOn: Pt = axis === "x" ? [randInt(rng, 1, 9), 0] : [0, randInt(rng, 1, 9)];
  const onList = [...new Map([...ptsOn, extraOn].map((p) => [p.join("|"), p])).values()];
  const fmtP = (p: Pt) => `(${p[0]}|${p[1]})`;
  const ex1 = axis === "x" ? "(3|0), (5|0)" : "(0|3), (0|5)";
  return {
    steps: [
      withWorked(step(`Wo liegen alle Punkte, deren ${other}-Koordinate 0 ist?`, [withOpt(choice(rng, `auf der ${axis}-Achse`, [`auf der ${other}-Achse`, "nur im Ursprung", "auf einer Parallelen zur x-Achse"]), [
        [`auf der ${other}-Achse`, "Da hast du die Achsen verwechselt.", `Probiere Beispiele wie ${ex1} und trage sie in Gedanken ein. Auf der ${other}-Achse ist gerade die andere Koordinate 0.`],
        ["nur im Ursprung", "Nicht nur der Ursprung.", `Im Ursprung sind beide Koordinaten 0. Gefragt ist aber nur, dass die ${other}-Koordinate 0 ist – die andere darf beliebig sein. Probiere Beispiele wie ${ex1}.`],
        ["auf einer Parallelen zur x-Achse", axis === "x" ? "Welche Parallele genau?" : "Probiere Beispiele aus.", `Probiere Beispiele wie ${ex1} und trage sie in Gedanken ein. Wo liegen diese Punkte genau?`],
      ])], `Probiere Beispiele: (${axis === "x" ? "3|0" : "0|3"}), (${axis === "x" ? "5|0" : "0|5"}) …`, `Punkte mit ${other} = 0 liegen auf der ${axis}-Achse.`), [
        wl("Beispielpunkte", `Probiere Beispiele, bei denen die ${other}-Koordinate 0 ist: ${ex1}.`),
        wl("Lage der Punkte", axis === "x" ? "Diese Punkte liegen gar nicht über der x-Achse, sondern direkt auf ihr." : "Diese Punkte liegen gar nicht rechts von der y-Achse, sondern direkt auf ihr."),
        wl("Achse benennen", `Also liegen alle Punkte mit ${other} = 0 **auf der ${axis}-Achse**.`),
      ]),
      withWorked(step(`Welche Punkte liegen auf der ${axis}-Achse? Wähle alle aus.`, [withMissing(withOpt(multiChoice(rng, onList.map(fmtP), [...onList, ...ptsOff].map(fmtP)), ptsOff.map((p): OptWhy => [fmtP(p), `${fmtP(p)} liegt nicht auf der ${axis}-Achse.`, p[axis === "x" ? 1 : 0] !== 0 && p[axis === "x" ? 0 : 1] === 0
        ? `Bei ${fmtP(p)} ist die ${axis}-Koordinate 0, nicht die ${other}-Koordinate. Solche Punkte liegen auf der anderen Achse.`
        : `Bei ${fmtP(p)} ist die ${other}-Koordinate nicht 0. Der Punkt liegt deshalb neben der ${axis}-Achse, nicht auf ihr.`])), (o) => (o === "(0|0)" ? [`Auch der Ursprung liegt auf der ${axis}-Achse.`, `Beim Ursprung (0|0) ist auch die ${other}-Koordinate 0. Er liegt auf beiden Achsen – auf der x-Achse und auf der y-Achse.`] : [`${o} liegt auch auf der ${axis}-Achse.`, `Bei ${o} ist die ${axis === "x" ? "zweite" : "erste"} Zahl 0 – das ist die ${other}-Koordinate. Also liegt der Punkt auf der ${axis}-Achse.`]))], `Auf der ${axis}-Achse ist die ${other}-Koordinate 0.`, `Auf der ${axis}-Achse: ${onList.map(fmtP).join(", ")}. Der Ursprung (0|0) liegt auf beiden Achsen.`), [
        wl("Achsenregel", `Auf der ${axis}-Achse ist die ${other}-Koordinate 0 – bei der ${axis === "x" ? "zweiten" : "ersten"} Zahl muss eine 0 stehen.`),
        wl("Punkte prüfen", `Prüfe jeden Punkt: ${[...onList, ...ptsOff].map((p) => `${fmtP(p)} ${p[axis === "x" ? 1 : 0] === 0 ? "ja" : "nein"}`).join(" · ")}.`),
        wl("Punkte auswählen", `Auf der ${axis}-Achse liegen: **${onList.map(fmtP).join("**, **")}**. Der Ursprung (0|0) liegt auf beiden Achsen.`),
      ]),
    ],
  };
}

const MAPS: { title: string; places: string[] }[] = [
  { title: "Plan einer Kleinstadt im Harz", places: ["Burg", "Bahnhof", "Rathaus", "Kirche", "Freibad", "Museum", "Schule", "Eisdiele", "Markt", "Bücherei"] },
  { title: "Plan eines Ferienorts an der Nordsee", places: ["Hafen", "Leuchtturm", "Strand", "Deich", "Campingplatz", "Eisdiele", "Fischbude", "Bahnhof", "Kurhaus", "Minigolf"] },
  { title: "Plan des Zoos", places: ["Elefanten", "Löwen", "Eisbären", "Pinguine", "Giraffen", "Affen", "Streichelzoo", "Spielplatz", "Kiosk", "Eingang"] },
  { title: "Plan des Schulgeländes", places: ["Turnhalle", "Mensa", "Bücherei", "Schulhof", "Fahrradständer", "Sekretariat", "Musikraum", "Schulgarten", "Sportplatz", "Kunstraum"] },
  { title: "Plan eines Freizeitparks", places: ["Achterbahn", "Riesenrad", "Wildwasserbahn", "Autoscooter", "Karussell", "Eisstand", "Spielplatz", "Eingang", "Imbiss", "Geisterbahn"] },
  { title: "Plan eines Campingplatzes am See", places: ["Badestelle", "Bootsverleih", "Kiosk", "Rezeption", "Spielplatz", "Waschhaus", "Grillplatz", "Zeltwiese", "Volleyballfeld", "Parkplatz"] },
  { title: "Plan der Heide rund um ein Dorf", places: ["Schafstall", "Aussichtsturm", "Heidesee", "Bauernhof", "Imkerei", "Reitweg", "Mühle", "Gasthof", "Kirche", "Wanderparkplatz"] },
  { title: "Plan der Innenstadt von Braunschweig (vereinfacht)", places: ["Dom", "Burg Dankwarderode", "Rathaus", "Bahnhof", "Theater", "Museum", "Bücherei", "Markt", "Eisdiele", "Kino"] },
];

/** weiche Trennstellen (U+00AD) in langen Ortsnamen des Plans: Wortfugen der Zusammensetzungen */
const PLAN_JOINTS = ["Volley", "ball", "Boots", "Fahrrad", "Sekre", "Schul", "Wild", "wasser", "Auto", "Geister", "Achter", "Wander", "park", "Aussichts", "Streichel", "Bade", "Spiel",
  "Park", "Grill", "Wasch", "Leucht", "Camping", "Ele", "Sport", "Turn", "Musik", "Kunst", "Zelt", "Schaf", "Bauern", "Fisch", "Rezep", "Dank", "warde"];
function softHyphens(name: string): string {
  return name.split(" ").map((w) => {
    if (w.length < 9) return w;
    let out = "", rest = w;
    for (;;) {
      const j = PLAN_JOINTS.find((p) => rest.startsWith(p) && rest.length - p.length >= 3);
      if (!j) break;
      out += j + "\u00AD"; rest = rest.slice(j.length);
    }
    return out + rest;
  }).join(" ");
}

function planquadrate(level: Level, rng: Rng): Draft {
  const cols = ["A", "B", "C", "D", "E"];
  const nRows = 4;
  const map = pick(rng, MAPS);
  const places = sample(rng, map.places, 7);
  const cells = sample(rng, Array.from({ length: cols.length * nRows }, (_, i) => i), places.length);
  const grid: string[][] = Array.from({ length: nRows }, () => cols.map(() => ""));
  cells.forEach((c, i) => (grid[Math.floor(c / cols.length)][c % cols.length] = places[i]));
  const tableOf = (name: (v: string) => string): Content => ({ t: "table", head: [[""], ...cols.map((c): Inline[] => [c])], rows: grid.map((row, r): Inline[][] => [[String(r + 1)], ...row.map((v): Inline[] => [name(v)])]), rowHeads: true });
  // Trennstellen in langen Namen, damit alle fünf Spalten am Handy ohne Wischen passen (zählt wie die Tabelle ohne Trennstellen)
  // even: Planquadrate gleich breit, auch eine leere Spalte (Plan statt Liste)
  const table: Content = keyLike({ ...tableOf(softHyphens), even: true } as Content, tableOf((v) => v));
  // „am See“ nur im Fingerabdruck: der Plan zeigt keinen See (Orte zufällig verteilt), also nennt der Text ihn auch nicht
  const lead = (title: string) => text(`${title}: Die Spalten heißen A bis E, die Zeilen 1 bis 4.`);
  const intro = [keyLike(lead(map.title.replace(/ am See$/, "")), lead(map.title)), table];
  const town = map.title;
  const fieldOf = (c: number) => `${cols[c % cols.length]}${Math.floor(c / cols.length) + 1}`;
  if (level === 1) {
    const i = randInt(rng, 0, places.length - 1);
    const c = cells[i];
    const col = c % cols.length, row = Math.floor(c / cols.length) + 1;
    const colMs: OptWhy[] = cols.map((cc, j): OptWhy => [cc, Math.abs(j - col) === 1 ? "Eine Spalte daneben." : "Falsche Spalte.", `Die Buchstaben stehen oben über den Spalten. Gehe von „${places[i]}“ aus senkrecht nach oben bis zur Kopfzeile und lies dort den Buchstaben ab.`]);
    return {
      context: "karte: " + town,
      intro,
      steps: [withWorked(step(`In welchem Planquadrat steht „${places[i]}“?`,
        [text("Planquadrat ", selM(cols, col, colMs), " ", num(row, { mistakes: [
          mk(row + 1, "Eine Zeile daneben.", `Die Zahlen stehen links vor den Zeilen. Gehe von „${places[i]}“ aus waagerecht nach links bis zum Rand und lies dort die Zahl ab.`),
          mk(row - 1, "Eine Zeile daneben.", `Die Zahlen stehen links vor den Zeilen. Gehe von „${places[i]}“ aus waagerecht nach links bis zum Rand und lies dort die Zahl ab.`),
          mk(nRows + 1 - row, "Die Zeilen werden von oben gezählt.", "Beim Plan steht die erste Zeile oben – anders als bei der y-Achse, wo es nach oben mehr wird. Lies die Zahl links neben der Zeile ab, statt von unten zu zählen."),
          mk(col + 1, "Das ist die Nummer der Spalte.", "Du hast gezählt, in der wievielten Spalte der Ort steht. Die Spalte gibst du aber mit dem Buchstaben an. Die Zahl gehört zur Zeile – sie steht links am Rand."),
        ].filter((m) => m.value >= 1 && m.value <= nRows) }))],
        `Gehe von „${places[i]}“ senkrecht nach oben und lies den Buchstaben ab.`,
        `${places[i]}: Spalte ${cols[c % cols.length]}, Zeile ${Math.floor(c / cols.length) + 1} → ${cols[c % cols.length]}${Math.floor(c / cols.length) + 1}.`), [
        wl("Ort suchen", `Suche „${places[i]}“ im Plan.`),
        wl("Spalte ablesen", `Gehe von dort senkrecht nach oben: Die Spalte heißt **${cols[col]}**.`),
        wl("Zeile ablesen", `Gehe waagerecht nach links: Die Zeile heißt **${row}**.`),
        wl("Planquadrat angeben", `Erst Spalte, dann Zeile: Planquadrat **${cols[col]}${row}**.`),
      ])],
    };
  }
  if (level === 2) {
    const i = randInt(rng, 0, places.length - 1);
    const c = cells[i];
    const field = `${cols[c % cols.length]}${Math.floor(c / cols.length) + 1}`;
    const ms: OptWhy[] = places.map((pl, j): OptWhy => [pl, `„${pl}“ liegt in ${fieldOf(cells[j])}.`, `„${pl}“ steht im Planquadrat ${fieldOf(cells[j])}. Gesucht ist ${field}: Suche zuerst die Spalte mit dem Buchstaben ${field[0]} (oben) und gehe in ihr nach unten bis zur Zeile ${field.slice(1)} (links am Rand).`]).filter((_, j) => j !== i);
    return {
      context: "karte: " + town,
      intro,
      steps: [withWorked(step(`Was liegt im Planquadrat ${field}?`, [withOpt(choice(rng, places[i], places.filter((_, j) => j !== i)), ms)], `Gehe oben zur Spalte ${field[0]} und dann nach unten bis zur Zeile ${field.slice(1)}.`, `In ${field} liegt: ${places[i]}.`), [
        wl("Spalte finden", `Der Buchstabe ${field[0]} nennt die Spalte: Suche oben die Spalte ${field[0]}.`),
        wl("Zeile finden", `Die Zahl ${field.slice(1)} nennt die Zeile: Gehe in der Spalte ${field[0]} nach unten bis zur Zeile ${field.slice(1)}.`),
        wl("Ort ablesen", `Dort steht: **${places[i]}**.`),
      ])],
    };
  }
  const statements = [
    { s: "Ein Planquadrat ist eine Fläche, ein Punkt im Koordinatensystem ist eine genaue Stelle.", ok: true, why: "Überlege: Wie viel Platz hat ein Planquadrat auf dem Plan – und wie viel Platz hat ein Punkt?" },
    { s: "Mit einem Planquadrat wie C3 kann man einen Ort genauso genau angeben wie mit Koordinaten.", ok: false, why: "Überlege: Im Planquadrat C3 können mehrere Orte liegen. Weiß man dann genau, wo einer davon ist?" },
    { s: "Beim Planquadrat nennt man zuerst die Spalte, dann die Zeile – wie bei Koordinaten erst x, dann y.", ok: true, why: "Vergleiche: Bei C3 steht zuerst der Buchstabe der Spalte (waagerecht gezählt). Bei (3|5) steht zuerst die x-Koordinate (nach rechts)." },
    { s: "B2 und 2B bezeichnen dasselbe Planquadrat.", ok: true, why: "Der Buchstabe gehört immer zur Spalte, die Zahl immer zur Zeile. Kann man da etwas verwechseln, wenn die Reihenfolge anders ist?" },
    { s: "(2|3) und (3|2) bezeichnen denselben Punkt.", ok: false, why: "Trage beide Punkte in Gedanken ein: Die erste Zahl sagt, wie weit nach rechts, die zweite, wie weit nach oben. Landen beide an derselben Stelle?" },
    { s: "Im Koordinatensystem beginnt die Zählung bei 0, bei den Planquadraten bei A bzw. 1.", ok: true, why: "Schau dir den Ursprung eines Koordinatensystems und die erste Spalte und Zeile eines Plans an." },
    { s: "In einem Planquadrat kann nur ein einziger Ort liegen.", ok: false, why: "Ein Planquadrat ist eine ganze Fläche. Denk an einen Stadtplan: Passen in so ein Feld mehrere Häuser?" },
    { s: "Bei Koordinaten liegen die Zahlen an den Linien, bei Planquadraten stehen Buchstaben und Zahlen an den Feldern.", ok: true, why: "Schau genau hin: Wo stehen die Zahlen an den Achsen eines Koordinatensystems – an den Linien oder in den Zwischenräumen? Und wo stehen sie beim Plan?" },
  ];
  const chosen = sample(rng, statements, 3);
  const reason = (c: typeof statements[number]) => ({
    "Ein Planquadrat ist eine Fläche, ein Punkt im Koordinatensystem ist eine genaue Stelle.": "Ein Planquadrat ist ein ganzes Feld, ein Punkt nur eine Stelle.",
    "Mit einem Planquadrat wie C3 kann man einen Ort genauso genau angeben wie mit Koordinaten.": "Ein Planquadrat ist ein ganzes Feld – man weiß nur ungefähr, wo der Ort liegt.",
    "Beim Planquadrat nennt man zuerst die Spalte, dann die Zeile – wie bei Koordinaten erst x, dann y.": "Erst waagerecht (Spalte bzw. x), dann senkrecht (Zeile bzw. y).",
    "B2 und 2B bezeichnen dasselbe Planquadrat.": "Buchstabe und Zahl kann man nicht verwechseln – beides meint Spalte B, Zeile 2.",
    "(2|3) und (3|2) bezeichnen denselben Punkt.": "Bei Koordinaten ist die Reihenfolge wichtig: (2|3) und (3|2) liegen an verschiedenen Stellen.",
    "Im Koordinatensystem beginnt die Zählung bei 0, bei den Planquadraten bei A bzw. 1.": "Der Ursprung ist (0|0); die erste Spalte heißt A, die erste Zeile 1.",
    "In einem Planquadrat kann nur ein einziger Ort liegen.": "Ein Planquadrat ist eine Fläche – darin können mehrere Orte liegen.",
    "Bei Koordinaten liegen die Zahlen an den Linien, bei Planquadraten stehen Buchstaben und Zahlen an den Feldern.": "Koordinaten zählen Linien, Planquadrate benennen Felder.",
  } as Record<string, string>)[c.s];
  return {
    context: "karte: " + town,
    // derselbe Plan wie in Stufe 1 und 2, damit sich die Aussagen am Plan prüfen lassen (ohne Fingerabdruck)
    steps: [withWorked({ ...step("Planquadrat oder Koordinaten? Stimmt die Aussage?", [...intro.map((node) => keyless(node)), ...chosen.map((c) => text(c.s + " ", stimmtSel(c.ok, c.ok ? "Überlege noch einmal genau." : "Suche ein Gegenbeispiel.", c.why)))],
      `Fang mit der Aussage „${chosen[0].s}“ an und prüfe sie an einem Beispiel auf dem Plan oder im Koordinatensystem. Nimm dann die nächste Aussage vor.`,
      chosen.map((c) => (c.ok ? "stimmt" : "stimmt nicht")).join(" · ")),
    hintRetry: "Denk dir zu jeder Aussage ein eigenes Beispiel aus, etwa das Planquadrat C3 und den Punkt (2|3). Stimmt die Aussage auch für dein Beispiel?" }, [
      wl("Planquadrat und Punkt", "Ein Planquadrat ist ein ganzes Feld – darin ist Platz für mehrere Orte. Ein Punkt im Koordinatensystem ist eine genaue Stelle, und bei Koordinaten ist die Reihenfolge wichtig."),
      ...chosen.map((c, i) => wl(`Aussage ${i + 1}`, `„${c.s}“ ${reason(c)} → **${c.ok ? "stimmt" : "stimmt nicht"}**.`)),
    ])],
  };
}

// ===========================================================================
// 3.4 Grundkörper

const r1 = (v: number) => Math.round(v * 10) / 10;
const between = (rng: Rng, lo: number, hi: number) => r1(lo + rng() * (hi - lo));

function bodyDims(rng: Rng, kind: BodyKind): BodyPart["dims"] {
  switch (kind) {
    case "Würfel": return { a: between(rng, 2.6, 3.1) };
    case "Quader": return { a: between(rng, 3.4, 4.4), b: between(rng, 1.8, 2.4), c: between(rng, 1.8, 2.6) };
    case "dreiseitiges Prisma": return { a: between(rng, 3.8, 4.6), b: between(rng, 2.4, 3), c: between(rng, 1.8, 2.3) };
    case "sechsseitiges Prisma": return { r: between(rng, 1.4, 1.7), h: between(rng, 2.8, 3.5) };
    case "quadratische Pyramide": return { a: between(rng, 2.8, 3.3), h: between(rng, 2.8, 3.5) };
    case "dreiseitige Pyramide": return { r: between(rng, 1.8, 2.1), h: between(rng, 2.6, 3.2) };
    case "Zylinder": return { r: between(rng, 1.2, 1.6), h: between(rng, 2.6, 3.5) };
    case "Kegel": return { r: between(rng, 1.3, 1.7), h: between(rng, 3, 3.8) };
    case "Kugel": return { r: between(rng, 1.6, 2) };
  }
}

function bodyFigure(parts: BodyPart[], scale = 1.6): Content {
  const build = (phase: number) => { const d = drawBodies(parts, scale, phase); return fig(d.w + 1, d.h + 1, segItems(d.segs).map((i) => shiftItemSimple(i, 0.5, 0.5)), false); };
  const node = build(TETRA_PHASE);
  // dreiseitige Pyramide: neue Drehung sichtbar, taskKey wie mit der früheren (keyAs)
  if (node.t === "figure" && parts.some((part) => part.kind === "dreiseitige Pyramide")) node.keyAs = [build(TETRA_PHASE_OLD)];
  return node;
}

const BODY_ALL: BodyKind[] = ["Würfel", "Quader", "dreiseitiges Prisma", "sechsseitiges Prisma", "quadratische Pyramide", "dreiseitige Pyramide", "Zylinder", "Kegel", "Kugel"];

/** Grundkörper als Körper 3D (drehbar): feste, gut erkennbare Maße – Ecken, Kanten und Flächen sind nicht markiert (das Zählen bleibt Aufgabe) */
const BODY3D: Record<BodyKind, Solid3Part> = {
  Würfel: { shape: "cube", a: 2 },
  Quader: { shape: "cuboid", a: 3, b: 1.5, c: 2 },
  "dreiseitiges Prisma": { shape: "prism", base: { n: 3, a: 2 }, h: 3, lying: true },
  // Ecke nach vorn: in der Standardansicht (az 28°) steht dann eine Seitenfläche fast frontal, das Sechseck wirkt regelmäßig
  "sechsseitiges Prisma": { shape: "prism", base: Array.from({ length: 6 }, (_, i): [number, number] => [Math.round(Math.cos(((-90 + 60 * i) * Math.PI) / 180) * 1000) / 1000, Math.round(Math.sin(((-90 + 60 * i) * Math.PI) / 180) * 1000) / 1000]), h: 2.4 },
  "quadratische Pyramide": { shape: "pyramid", base: { n: 4, a: 2.4 }, h: 2.6 },
  "dreiseitige Pyramide": { shape: "pyramid", base: { n: 3, a: 2.6 }, h: 2.4 },
  Zylinder: { shape: "cylinder", r: 1, h: 2.4 },
  Kegel: { shape: "cone", r: 1.1, h: 2.6 },
  Kugel: { shape: "sphere", r: 1.2 },
};
const body3d = (kind: BodyKind, cuts?: Solid3Cut[]): Content => ({ t: "solid3d", parts: [BODY3D[kind]], ...(cuts ? { cuts } : {}) });
/** Auswahl mit Körper-Namen: je Option der Körper als Bildkarte (zählt wie die Auswahl ohne Bilder) */
function withBodyCards(c: Content): Content {
  if (c.t !== "choice" || !c.options.every((o) => o in BODY3D)) return c;
  return keyLike({ ...c, cards: c.options.map((o) => body3d(o as BodyKind)) }, c);
}

const OBJECTS: { name: string; body: BodyKind }[] = [
  { name: "ein Spielwürfel", body: "Würfel" }, { name: "ein Zuckerwürfel", body: "Würfel" }, { name: "ein Eiswürfel", body: "Würfel" }, { name: "ein Zauberwürfel", body: "Würfel" },
  { name: "ein Schuhkarton", body: "Quader" }, { name: "ein Ziegelstein", body: "Quader" }, { name: "eine Streichholzschachtel", body: "Quader" }, { name: "ein Schulbuch", body: "Quader" }, { name: "eine Milchtüte", body: "Quader" },
  { name: "eine Murmel", body: "Kugel" }, { name: "ein Tischtennisball", body: "Kugel" }, { name: "ein Globus", body: "Kugel" }, { name: "eine Seifenblase", body: "Kugel" },
  { name: "eine Konservendose", body: "Zylinder" }, { name: "ein Teelicht", body: "Zylinder" }, { name: "eine Litfaßsäule", body: "Zylinder" }, { name: "eine Kerze", body: "Zylinder" }, { name: "eine Trommel", body: "Zylinder" },
  { name: "eine Eiswaffel", body: "Kegel" }, { name: "ein Partyhütchen", body: "Kegel" }, { name: "eine Schultüte", body: "Kegel" }, { name: "ein Leitkegel an einer Baustelle", body: "Kegel" },
  { name: "die Cheopspyramide", body: "quadratische Pyramide" }, { name: "ein Pyramidenzelt mit quadratischem Boden", body: "quadratische Pyramide" }, { name: "eine Turmspitze mit quadratischem Boden", body: "quadratische Pyramide" },
  { name: "ein Satteldach", body: "dreiseitiges Prisma" }, { name: "ein Keil als Türstopper", body: "dreiseitiges Prisma" }, { name: "ein Hauszelt", body: "dreiseitiges Prisma" }, { name: "eine Schokoladenpackung mit dreieckigem Querschnitt", body: "dreiseitiges Prisma" },
  { name: "ein Bleistift ohne Spitze", body: "sechsseitiges Prisma" }, { name: "eine Bienenwabe", body: "sechsseitiges Prisma" }, { name: "eine Stiftedose mit sechseckigem Boden", body: "sechsseitiges Prisma" },
];

const BODY_HINTS: Record<BodyKind, string> = {
  Würfel: "sechs gleich großen Quadraten", Quader: "sechs Rechtecken (gegenüberliegende sind gleich)", Kugel: "nur einer gewölbten Fläche", Zylinder: "zwei Kreisen und einer gewölbten Fläche",
  Kegel: "einem Kreis und einer gewölbten Fläche mit Spitze", "quadratische Pyramide": "einem Quadrat und vier Dreiecken", "dreiseitige Pyramide": "vier Dreiecken",
  "dreiseitiges Prisma": "zwei Dreiecken und drei Rechtecken", "sechsseitiges Prisma": "zwei Sechsecken und sechs Rechtecken",
};
const BODY_NOM: Record<BodyKind, string> = {
  Würfel: "Ein Würfel", Quader: "Ein Quader", Kugel: "Eine Kugel", Zylinder: "Ein Zylinder", Kegel: "Ein Kegel", "quadratische Pyramide": "Eine quadratische Pyramide",
  "dreiseitige Pyramide": "Eine dreiseitige Pyramide", "dreiseitiges Prisma": "Ein dreiseitiges Prisma", "sechsseitiges Prisma": "Ein sechsseitiges Prisma",
};

/** Warum der gewählte Körper nicht passt (typische Verwechslungen); nom/dat = der betrachtete Gegenstand im Nominativ/Dativ */
function bodyConfusion(chosen: BodyKind, actual: BodyKind, nom: string, dat: string): [string, string] {
  const pair = (a: BodyKind, b: BodyKind) => (chosen === a && actual === b) || (chosen === b && actual === a);
  const base = `${BODY_NOM[chosen]} wird begrenzt von ${BODY_HINTS[chosen]}.`;
  if (pair("Würfel", "Quader")) return [chosen === "Würfel" ? "Beim Würfel sind alle Kanten gleich lang." : "Stimmt fast – aber es gibt eine genauere Bezeichnung.", chosen === "Würfel" ? `${base} Prüfe bei ${dat}: Sind wirklich alle Kanten gleich lang?` : `Ein Quader, dessen Kanten alle gleich lang sind, hat einen eigenen, genaueren Namen. Prüfe bei ${dat}: Sind alle Kanten gleich lang?`];
  if (pair("Zylinder", "Kegel")) return [chosen === "Kegel" ? "Ein Kegel hat eine Spitze." : "Ein Zylinder hat oben und unten einen Kreis.", `${base} Schau bei ${dat} nach oben: Gibt es dort eine Spitze oder eine zweite Kreisfläche?`];
  if ((chosen.includes("Pyramide") && actual.includes("Prisma")) || (chosen.includes("Prisma") && actual.includes("Pyramide"))) return [chosen.includes("Pyramide") ? "Eine Pyramide hat eine Spitze." : "Ein Prisma hat keine Spitze.", `${base} Ein Prisma hat zwei gleiche, gegenüberliegende Flächen (Boden und Deckel), eine Pyramide dagegen eine Spitze. Was davon hat ${nom}?`];
  if (chosen.includes("Pyramide") && actual.includes("Pyramide")) return ["Zähle die Ecken der Grundfläche.", `${base} Schau dir die Grundfläche von ${dat} an: Wie viele Ecken hat sie?`];
  if (chosen.includes("Prisma") && actual.includes("Prisma")) return ["Zähle die Ecken von Boden und Deckel.", `${base} Schau dir Boden und Deckel von ${dat} an: Wie viele Ecken haben sie?`];
  if (chosen === "Kugel") return ["Eine Kugel hat keine Kante und keine ebene Fläche.", `${base} Hat ${nom} irgendwo eine Kante oder eine ebene Fläche? Dann ist es keine Kugel.`];
  const curved = (b: BodyKind) => b === "Kugel" || b === "Zylinder" || b === "Kegel";
  if (curved(chosen) !== curved(actual)) return [curved(chosen) ? "Hier gibt es keine gewölbte Fläche." : "Hier gibt es eine gewölbte Fläche.", `${base} Prüfe bei ${dat}: Sind alle Flächen eben, oder ist eine gewölbt (rund)?`];
  return ["Das passt nicht zu den Flächen.", `${base} Welche Form haben die Flächen von ${dat}? Vergleiche.`];
}
const datOf = (name: string) => name.replace(/^ein /, "einem ").replace(/^eine /, "einer ").replace(/^die /, "der ");

function koerperBenennen(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const bodies: BodyKind[] = sample(rng, BODY_ALL.filter((b) => b !== "dreiseitige Pyramide"), 4);
    const objs = bodies.map((b) => pick(rng, OBJECTS.filter((o) => o.body === b)));
    const extra: BodyKind = pick(rng, BODY_ALL.filter((b) => !bodies.includes(b) && b !== "dreiseitige Pyramide"));
    const right = shuffle(rng, [...bodies, extra]);
    const left = objs.map((o) => o.name.replace(/^(ein|eine|die) /, "").replace(/^./, (c) => c.toUpperCase()));
    const ms: [number, number, string, string][] = [];
    bodies.forEach((b, i) => right.forEach((r, j) => { if (r !== b) ms.push([i, j, ...bodyConfusion(r, b, objs[i].name, datOf(objs[i].name))]); }));
    // Gegenstandsbilder nur für Gegenstände, von denen es ein Bild gibt (src/content/objects.ts); die übrigen stehen nur als Name da
    // Mit Bild genügt der kurze Name: „mit sechseckigem Boden“ würde den Körper schon im Text verraten (zählt wie der lange Name)
    const shown = objs.map((o, i) => (objectByName(o.name) ? left[i].replace(/ mit sechseckigem Boden$/, "") : left[i]));
    const pics = objs.flatMap((o, i) => { const name = objectByName(o.name); return name ? [{ label: shown[i], content: { t: "object", name } as Content }] : []; });
    const matchNode = withMatch({ t: "match", left, right, answer: bodies.map((b) => right.indexOf(b)) }, ms);
    const matchShown = matchNode.t === "match" ? { ...matchNode, left: shown } : matchNode;
    return {
      context: "gegenstände",
      steps: [withWorked(step(
        "Welchem Grundkörper sieht der Gegenstand ähnlich? Ordne zu.",
        [...(pics.length ? [keyless({ t: "figrow", items: pics } as Content)] : []), matchShown.t === "match" ? keyLike({ ...matchShown, rightCards: right.map((b) => ({ ...body3d(b), rotatable: false } as Content)) }, matchNode) : matchNode],
        `Beginne bei „${left[0]}“: Welche Form haben seine Flächen, und gibt es eine Spitze?`,
        objs.map((o, i) => `${left[i]}: ${o.body}`).join(" · "),
      ), [
        wl("Merkmale erfragen", "Stell dir jeden Gegenstand vor und frage: Welche Form haben seine Flächen? Gibt es eine Spitze? Ist eine Fläche gewölbt?"),
        ...objs.map((o, i) => wl(left[i], `Begrenzt von ${BODY_HINTS[o.body]} → **${o.body}**.`)),
        wl("Übrig bleibt", `„${extra}“ bleibt übrig.`),
      ])],
    };
  }
  const pool: BodyKind[] = level === 1 ? ["Würfel", "Quader", "Kugel", "Zylinder"] : ["Kegel", "quadratische Pyramide", "dreiseitiges Prisma", "sechsseitiges Prisma", "dreiseitige Pyramide"];
  const kind = pick(rng, pool);
  const options = level === 1 ? ["Würfel", "Quader", "Kugel", "Zylinder"] : shuffle(rng, [kind, ...sample(rng, BODY_ALL.filter((b) => b !== kind), 5)]);
  const useObject = rng() < 0.35 && OBJECTS.some((o) => o.body === kind);
  if (useObject) {
    const obj = pick(rng, OBJECTS.filter((o) => o.body === kind));
    return {
      context: "gegenstand: " + obj.name,
      steps: [withWorked(step(
        `Welche Form hat ${obj.name} ungefähr?`,
        [withOptFn({ t: "choice", options, answer: [options.indexOf(kind)] }, (o) => bodyConfusion(o as BodyKind, kind, obj.name, datOf(obj.name)))],
        `Beginne bei ${datOf(obj.name)}: Hat er Ecken oder ist er rund? Sind seine Flächen Quadrate, Rechtecke, Dreiecke oder Kreise?`,
        `${obj.name.charAt(0).toUpperCase() + obj.name.slice(1)} hat ungefähr die Form eines Körpers: ${kind}.`,
      ), [
        wl("Merkmale erfragen", `Wie sieht ${obj.name} aus? Welche Form haben die Flächen? Gibt es eine Spitze? Ist eine Fläche gewölbt?`),
        wl("Begrenzung beschreiben", `${obj.name.charAt(0).toUpperCase() + obj.name.slice(1)} wird ungefähr begrenzt von ${BODY_HINTS[kind]}.`),
        wl("Körper benennen", `Das ist die Form eines Körpers: **${kind}**.`),
      ])],
    };
  }
  const hints: Record<BodyKind, string> = {
    Würfel: "sechs gleich große Quadrate", Quader: "sechs Rechtecke", Kugel: "nur eine gewölbte Fläche", Zylinder: "zwei Kreise und eine gewölbte Fläche",
    Kegel: "ein Kreis und eine gewölbte Fläche mit Spitze", "quadratische Pyramide": "ein Quadrat und vier Dreiecke", "dreiseitige Pyramide": "vier Dreiecke",
    "dreiseitiges Prisma": "zwei Dreiecke und drei Rechtecke", "sechsseitiges Prisma": "zwei Sechsecke und sechs Rechtecke",
  };
  return {
    intro: [bodyFigure([{ kind, dims: bodyDims(rng, kind) }])],
    steps: [withWorked(step(
      "Welcher Grundkörper ist abgebildet?",
      [withOptFn({ t: "choice", options, answer: [options.indexOf(kind)] }, (o) => bodyConfusion(o as BodyKind, kind, "der abgebildete Körper", "dem abgebildeten Körper"))],
      "Welche Formen haben die Flächen? Gestrichelte Kanten gehören zur verdeckten Rückseite.",
      `Der Körper wird begrenzt von: ${hints[kind]} → ${kind}.`,
    ), [
      wl("Flächen betrachten", "Schau dir die Flächen an: Welche Form haben sie? Gibt es eine Spitze? Ist eine Fläche gewölbt? Gestrichelte Kanten sind verdeckt – denk dir auch die Rückseite dazu."),
      wl("Begrenzung beschreiben", `Der Körper wird begrenzt von ${BODY_HINTS[kind]}.`),
      wl("Körper benennen", `Also ist der Körper ${BODY_NOM[kind].replace(/^E/, "e")}: **${kind}**.`),
    ])],
  };
}

interface FaceCount { [shape: string]: number }
const SINGULAR: Record<string, string> = {
  Quadrate: "Quadrat", "Rechtecke (keine Quadrate)": "Rechteck (kein Quadrat)", Dreiecke: "Dreieck", Sechsecke: "Sechseck", "Kreise (eben)": "Kreis (eben)", "gewölbte Flächen": "gewölbte Fläche",
};
const FACES: Record<string, FaceCount> = {
  "dreiseitiges Prisma": { Dreiecke: 2, "Rechtecke (keine Quadrate)": 3 },
  "sechsseitiges Prisma": { Sechsecke: 2, "Rechtecke (keine Quadrate)": 6 },
  "quadratische Pyramide": { Dreiecke: 4, Quadrate: 1 },
  "dreiseitige Pyramide": { Dreiecke: 4 },
  Zylinder: { "Kreise (eben)": 2, "gewölbte Flächen": 1 },
  Kegel: { "Kreise (eben)": 1, "gewölbte Flächen": 1 },
  Kugel: { "gewölbte Flächen": 1 },
};

function begrenzungsflaechen(level: Level, rng: Rng): Draft {
  let rows: string[];
  let counts: FaceCount;
  let intro: Content[];
  let name: string;
  let worked: WorkedLine[] = [];
  if (level === 1) {
    const kind = pick(rng, ["cube", "general", "square"]);
    const a = randInt(rng, 2, 12);
    let dims: [number, number, number];
    if (kind === "cube") dims = [a, a, a];
    else if (kind === "general") { const [x, y, z] = sample(rng, [2, 3, 4, 5, 6, 7, 8, 9], 3); dims = [Math.max(x, y, z), Math.min(x, y, z), x + y + z - Math.max(x, y, z) - Math.min(x, y, z)]; }
    else { const b = randInt(rng, 2, 5); dims = pick(rng, [[b + randInt(rng, 1, 5), b, b], [b, b, b + randInt(rng, 1, 5)]] as [number, number, number][]); }
    const [l, w, h] = dims;
    const pairs = [l === w, w === h, l === h];
    const squares = kind === "cube" ? 6 : pairs.filter(Boolean).length * 2;
    counts = { Quadrate: squares, "Rechtecke (keine Quadrate)": 6 - squares };
    rows = ["Quadrate", "Rechtecke (keine Quadrate)"];
    name = kind === "cube" ? "Würfel" : "Quader";
    intro = [
      bodyFigure([{ kind: kind === "cube" ? "Würfel" : "Quader", dims: { a: l * 0.7, b: w * 0.7, c: h * 0.7 } }], 1.3),
      text(kind === "cube" ? `Der Würfel hat die Kantenlänge ${a} cm.` : `Der Quader ist ${l} cm lang, ${w} cm breit und ${h} cm hoch.`),
    ];
    const face = (x: number, y: number) => `${x} cm × ${y} cm → ${x === y ? "Quadrat" : "Rechteck"}`;
    worked = kind === "cube"
      ? [wl("Alle sechs Flächen", `Ein Würfel hat 6 Flächen: vorn, hinten, oben, unten, links, rechts – auch die verdeckten zählen.`), wl("Form der Flächen", `Alle Kanten sind ${a} cm lang. Jede Fläche ist ${a} cm × ${a} cm groß, also ein Quadrat.`), wl("Zusammen", "Also: **6 Quadrate**, **0 Rechtecke**, zusammen **6 Flächen**.")]
      : [
        wl("Alle sechs Flächen", "Ein Quader hat 6 Flächen: vorn, hinten, oben, unten, links, rechts – auch die verdeckten zählen. Gegenüberliegende Flächen sind gleich."),
        wl("Flächen paaren", `Vorn und hinten: ${face(l, h)}. Oben und unten: ${face(l, w)}. Links und rechts: ${face(w, h)}.`),
        wl("Zusammen", `Also: **${squares} Quadrate** und **${6 - squares} Rechtecke** (keine Quadrate), zusammen **6 Flächen**.`),
      ];
  } else {
    const kind = level === 2 ? pick(rng, ["dreiseitiges Prisma", "sechsseitiges Prisma", "quadratische Pyramide", "dreiseitige Pyramide"] as BodyKind[]) : pick(rng, ["Zylinder", "Kegel", "Kugel", "Turm"]);
    if (kind === "Turm") {
      const r = between(rng, 1.2, 1.5);
      intro = [bodyFigure([{ kind: "Zylinder", dims: { r, h: between(rng, 2.4, 3.2) } }, { kind: "Kegel", dims: { r, h: between(rng, 1.8, 2.4) } }], 1.4), text("Ein Turm aus einem Zylinder mit einem Kegel als Dach.")];
      counts = { "Kreise (eben)": 1, "gewölbte Flächen": 2 };
      name = "Turm";
    } else {
      intro = [bodyFigure([{ kind: kind as BodyKind, dims: bodyDims(rng, kind as BodyKind) }]), text(`Das ist ${kind === "Zylinder" || kind === "Kegel" ? "ein" : kind === "Kugel" ? "eine" : kind.includes("Pyramide") ? "eine" : "ein"} ${kind}.`)];
      counts = FACES[kind];
      name = kind;
    }
    rows = level === 2 ? ["Dreiecke", "Quadrate", "Rechtecke (keine Quadrate)", "Sechsecke"] : ["Kreise (eben)", "gewölbte Flächen"];
    const W: Record<string, WorkedLine[]> = {
      "dreiseitiges Prisma": [wl("Grund- und Deckfläche", "Ein dreiseitiges Prisma hat zwei gleiche Dreiecke als Grund- und Deckfläche (hier links und rechts)."), wl("Seitenflächen", "Dazwischen liegen drei Rechtecke als Seitenflächen – eins davon ist unten und verdeckt."), wl("Alle Flächen", "Also: **2 Dreiecke** und **3 Rechtecke**, zusammen **5 Flächen**.")],
      "sechsseitiges Prisma": [wl("Grund- und Deckfläche", "Ein sechsseitiges Prisma hat zwei gleiche Sechsecke als Boden und Deckel."), wl("Seitenflächen", "Dazwischen liegen sechs Rechtecke als Seitenflächen – einige davon sind hinten und verdeckt."), wl("Alle Flächen", "Also: **2 Sechsecke** und **6 Rechtecke**, zusammen **8 Flächen**.")],
      "quadratische Pyramide": [wl("Grundfläche", "Eine quadratische Pyramide steht auf einem Quadrat – der Grundfläche unten (verdeckt)."), wl("Seitenflächen", "Von jeder der vier Grundkanten geht ein Dreieck zur Spitze."), wl("Alle Flächen", "Also: **1 Quadrat** und **4 Dreiecke**, zusammen **5 Flächen**.")],
      "dreiseitige Pyramide": [wl("Grundfläche", "Eine dreiseitige Pyramide steht auf einem Dreieck – der Grundfläche unten (verdeckt)."), wl("Seitenflächen", "Von jeder der drei Grundkanten geht ein weiteres Dreieck zur Spitze."), wl("Alle Flächen", "Also: **4 Dreiecke**, zusammen **4 Flächen**.")],
      Zylinder: [wl("Kreise", "Ein Zylinder hat oben und unten je einen ebenen Kreis – der untere ist verdeckt."), wl("Mantel", "Rundherum liegt eine einzige gewölbte Fläche, der Mantel."), wl("Alle Flächen", "Also: **2 Kreise** und **1 gewölbte Fläche**, zusammen **3 Flächen**.")],
      Kegel: [wl("Grundkreis", "Ein Kegel steht auf einem ebenen Kreis – der Grundfläche."), wl("Mantel", "Von diesem Kreis bis zur Spitze reicht eine einzige gewölbte Fläche, der Mantel."), wl("Alle Flächen", "Also: **1 Kreis** und **1 gewölbte Fläche**, zusammen **2 Flächen**.")],
      Kugel: [wl("Ebene Flächen", "Eine Kugel hat keine ebene Fläche und keine Kante."), wl("Gewölbte Fläche", "Sie besteht nur aus einer einzigen gewölbten Fläche, die ringsherum geht."), wl("Alle Flächen", "Also: **0 Kreise** und **1 gewölbte Fläche**, zusammen **1 Fläche**.")],
      Turm: [wl("Zylinder", "Der Zylinder hat unten einen ebenen Kreis und rundherum eine gewölbte Fläche. Sein oberer Kreis ist vom Kegel bedeckt – er ist keine Außenfläche mehr."), wl("Kegel", "Der Kegel steuert seine gewölbte Fläche bei; sein Grundkreis liegt innen auf dem Zylinder."), wl("Alle Flächen", "Also: **1 Kreis** und **2 gewölbte Flächen**, zusammen **3 Flächen**.")],
    };
    worked = W[name];
  }
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const visibleGuess = level === 1 ? 3 : undefined;
  const rowMistakes = (r: string): Mistake[] => {
    const v = counts[r] ?? 0;
    const out: Mistake[] = [];
    if (v === 0) {
      if (r === "Rechtecke (keine Quadrate)" && (counts.Quadrate ?? 0) > 0) out.push(mk(counts.Quadrate, "Die Quadrate zählst du nur in ihrer eigenen Zeile.", "Quadrate sind zwar besondere Rechtecke. In dieser Zeile sind aber nur Rechtecke gefragt, die keine Quadrate sind – die Quadrate stehen schon in der Zeile darüber."));
      out.push(mk(1, `${name === "Turm" ? "Der Turm" : "Dieser Körper"} hat keine solche Fläche.`, `Schau dir alle Flächen genau an – auch die verdeckten. Kommt diese Form wirklich vor? Vergleiche die Ecken und Seiten jeder Fläche mit dem Namen der Zeile.`), mk(2, `${name === "Turm" ? "Der Turm" : "Dieser Körper"} hat keine solche Fläche.`, `Schau dir alle Flächen genau an – auch die verdeckten. Kommt diese Form wirklich vor? Vergleiche die Ecken und Seiten jeder Fläche mit dem Namen der Zeile.`));
    } else if (r === "gewölbte Flächen") {
      if (v === 1) out.push(mk(2, "Die gewölbte Fläche ist eine einzige Fläche.", "Die gewölbte Fläche geht ohne Kante rundherum. Auch wenn du sie vorn und hinten siehst, ist es nur eine Fläche."));
      if (v === 1) out.push(mk(0, "Auch eine gewölbte Fläche ist eine Fläche.", `Eine Fläche muss nicht eben sein. ${name === "Kugel" ? "Die runde Fläche, die die Kugel ringsum begrenzt," : name === "Kegel" ? "Die runde Fläche vom Kreis bis zur Spitze" : "Die runde Fläche rundherum"} ist eine gewölbte Fläche – zähle sie mit.`));
      else out.push(mk(v - 1, "Beide Teile haben eine gewölbte Fläche.", "Der Zylinder hat rundherum eine gewölbte Fläche, und das Kegeldach hat auch eine – vom Rand bis zur Spitze. Dazwischen ist eine Kante, es sind also zwei verschiedene Flächen."));
    } else if (r === "Kreise (eben)") {
      out.push(mk(v - 1, name === "Zylinder" ? "Unten ist auch ein Kreis." : "Unten ist eine Kreisfläche.", name === "Zylinder" ? "Den Kreis oben siehst du. Der Zylinder steht aber auch auf einem Kreis – der ist verdeckt. Zähle ihn mit." : `${name === "Turm" ? "Der Turm" : "Der Kegel"} steht auf einer ebenen, runden Fläche. Sie ist in der Zeichnung verdeckt, gehört aber dazu.`));
    } else {
      out.push(mk(v - 1, "Denk an die verdeckten Flächen.", `Oft vergisst man die Flächen, die man nicht sieht: hinten, unten oder links. Stell dir vor, du drehst den Körper einmal ganz herum.`));
      if (v > 1) out.push(mk(Math.ceil(v / 2), "Nur die sichtbaren gezählt?", `Du hast wohl nur die Flächen gezählt, die du in der Zeichnung siehst. Die verdeckten Flächen hinten, unten und links gehören auch dazu.`));
      if (r === "Rechtecke (keine Quadrate)" && (counts.Quadrate ?? 0) > 0) out.push(mk(v + (counts.Quadrate ?? 0), "Die Quadrate zählen hier nicht mit.", "In dieser Zeile sind nur Rechtecke gefragt, die keine Quadrate sind. Die Quadrate hast du schon in der eigenen Zeile gezählt."));
      if (r === "Quadrate" && name === "Quader") out.push(mk(6, "Nicht alle Flächen sind Quadrate.", "Ein Quadrat hat vier gleich lange Seiten. Prüfe bei jeder Fläche die beiden Kantenlängen: Sind sie gleich?"));
      if (r === "Kreise (eben)" && name === "Turm") out.push(mk(2, "Der obere Kreis des Zylinders ist verdeckt.", "Auf dem oberen Kreis des Zylinders sitzt der Kegel. Dort stoßen die beiden Körper zusammen – dieser Kreis ist keine Außenfläche des Turms mehr."));
      if (r === "gewölbte Flächen" && v === 1) out.push(mk(2, "Der Mantel ist eine einzige Fläche.", "Die gewölbte Fläche geht ohne Kante rundherum. Auch wenn du sie vorn und hinten siehst, ist es nur eine Fläche."));
    }
    return out;
  };
  // Zeile je Lücke: verdeckte/sichtbare Flächen → erste Zeile, die Form der Zeile → ihre Zeile, „insgesamt“ → letzte Zeile
  const firstT = level === 1 ? "Alle sechs Flächen" : level === 2 ? "Grund- und Deckfläche|Grundfläche" : "Alle Flächen";
  const mainT = (r: string): string => level === 1 ? "Form der Flächen|Flächen paaren"
    : level === 2 ? ((name.includes("Prisma") ? r === "Rechtecke (keine Quadrate)" : r === "Dreiecke") ? "Seitenflächen" : "Grund- und Deckfläche|Grundfläche")
      : r === "gewölbte Flächen" ? "Mantel|Gewölbte Fläche|Kegel" : "Kreise|Grundkreis|Ebene Flächen|Zylinder";
  const rowRows = (list: Mistake[], r: string): Mistake[] => list.map((m) => ({ ...m, row: /verdeckten Flächen|sichtbaren|Fläche unten/.test(m.message) ? firstT : mainT(r) } as unknown as Mistake));
  const totalRows = (list: Mistake[]): Mistake[] => list.map((m) => ({ ...m, row: /nicht siehst|Fläche unten/.test(m.message) ? firstT : "Zusammen|Alle Flächen" } as unknown as Mistake));
  const totalMistakes = [
    ...(visibleGuess ? [mk(visibleGuess, "Denk auch an die Flächen, die du nicht siehst: hinten, links und unten.", "In der Zeichnung siehst du nur drei Flächen: vorn, oben und rechts. Ein Körper hat aber auch eine Rückseite, eine Unterseite und eine linke Seite. Zähle sie mit.")] : []),
    level === 3
      ? mk(total - 1, name === "Kugel" ? "Auch eine gewölbte Fläche ist eine Fläche." : "Hast du eine Fläche vergessen?", name === "Kugel" ? "Eine Fläche muss nicht eben sein. Die Kugel wird ringsum von einer gewölbten Fläche begrenzt – das ist eine Fläche." : "Zähle die ebenen Kreisflächen (auch die verdeckte unten) und die gewölbten Flächen zusammen. Auch eine gewölbte Fläche ist eine Fläche.")
      : mk(total - 1, "Hast du die Fläche unten vergessen?", "Meistens vergisst man die Fläche, auf der der Körper steht – die sieht man nicht. Zähle alle Flächen noch einmal, auch die verdeckten."),
    mk(total + 1, "Zu viele Flächen gezählt?", name === "Turm" ? "Zwischen Zylinder und Kegel liegt keine Außenfläche – dort stoßen die beiden Teile zusammen. Zähle nur Flächen, die man von außen anfassen kann." : "Addiere einfach die Zahlen aus den Zeilen darüber – mehr Flächen hat der Körper nicht."),
    ...(level === 1 ? [mk(8, "Das ist die Zahl der Ecken.", "Ein Würfel oder Quader hat 8 Ecken – gefragt sind aber die Flächen. Zähle vorn, hinten, oben, unten, links und rechts.")] : []),
  ];
  return {
    intro,
    steps: [withWorked({ ...step(
      "Welche Flächen begrenzen den Körper? Gib die Anzahl an (0, wenn es keine gibt).",
      [{ t: "table", head: [["Form der Fläche"], ["Anzahl"]], rows: [...rows.map((r): Inline[][] => [[r], [num(counts[r] ?? 0, { mistakes: rowRows(rowMistakes(r), r) })]]), [[{ bold: "Flächen insgesamt" }], [num(total, { mistakes: totalRows(totalMistakes) })]]] }],
      level === 1 ? "Vergleiche bei jeder Fläche die beiden Kantenlängen: Sind sie gleich lang oder verschieden?" : level === 2 ? "Welche Flächen siehst du vorn, oben und an der Seite? Welche verdeckten Flächen zählen trotzdem mit?" : `Wie viele getrennte Flächen hat ${({ Zylinder: "der Zylinder", Kegel: "der Kegel", Kugel: "die Kugel", Turm: "der Turm" } as Record<string, string>)[name] ?? "der Körper"}? Ist jede davon eben (Kreis) oder gewölbt?`,
      `${name}: ` + Object.entries(counts).filter(([, v]) => v > 0).map(([k, v]) => `${v} ${v === 1 ? SINGULAR[k] ?? k : k}`).join(", ") + ` – zusammen ${total} ${total === 1 ? "Fläche" : "Flächen"}.`,
    ), ...(level === 3 ? { hintRetry: "Wo zwei Flächen an einer Kante zusammenstoßen, beginnt eine neue Fläche. Geht eine Fläche ohne Kante rundherum, zählt sie nur einmal." } : {}) }, worked)],
  };
}

interface EKF { e: number; k: number; f: number }
const DEF_ART: Record<string, string> = {
  Würfel: "der Würfel", Quader: "der Quader", "dreiseitiges Prisma": "das dreiseitige Prisma", "sechsseitiges Prisma": "das sechsseitige Prisma",
  "quadratische Pyramide": "die quadratische Pyramide", "dreiseitige Pyramide": "die dreiseitige Pyramide", Zylinder: "der Zylinder", Kugel: "die Kugel", Kegel: "der Kegel",
};
const prismEKF = (n: number): EKF => ({ e: 2 * n, k: 3 * n, f: n + 2 });
const pyrEKF = (n: number): EKF => ({ e: n + 1, k: 2 * n, f: n + 1 });
const SIDES_WORD: Record<number, string> = { 3: "drei", 4: "vier", 5: "fünf", 6: "sechs", 7: "sieben", 8: "acht", 9: "neun", 10: "zehn", 12: "zwölf" };

function eckenKanten(level: Level, rng: Rng): Draft {
  let ekf: EKF;
  let intro: Content[];
  let what: string;
  let kind: "prism" | "pyr" | "box" | "curved" = "box";
  let nSides = 4;
  // Stufe 1: nach allen drei Zahlen, nach zweien (die dritte steht im Text) oder nach verdeckten bzw. sichtbaren Ecken und Kanten fragen
  const variant: "all" | "two" | "hidden" | "visible" = level === 1 ? pick(rng, ["all", "all", "two", "two", "hidden", "visible"] as const) : "all";
  if (level === 1) {
    const cube = rng() < 0.4;
    intro = [bodyFigure([{ kind: cube ? "Würfel" : "Quader", dims: bodyDims(rng, cube ? "Würfel" : "Quader") }])];
    ekf = { e: 8, k: 12, f: 6 };
    what = cube ? "Würfel" : "Quader";
  } else if (level === 2) {
    const kd = pick(rng, ["dreiseitiges Prisma", "sechsseitiges Prisma", "quadratische Pyramide", "dreiseitige Pyramide"] as BodyKind[]);
    intro = [bodyFigure([{ kind: kd, dims: bodyDims(rng, kd) }]), text(`Das ist ${kd.includes("Pyramide") ? "eine" : "ein"} ${kd}.`)];
    ekf = kd === "dreiseitiges Prisma" ? prismEKF(3) : kd === "sechsseitiges Prisma" ? prismEKF(6) : kd === "quadratische Pyramide" ? pyrEKF(4) : pyrEKF(3);
    kind = kd.includes("Prisma") ? "prism" : "pyr";
    nSides = kd === "sechsseitiges Prisma" ? 6 : kd === "quadratische Pyramide" ? 4 : 3;
    what = kd;
  } else if (rng() < 0.6) {
    const n = pick(rng, [5, 7, 8, 9, 10, 12]);
    kind = rng() < 0.5 ? "prism" : "pyr";
    ekf = kind === "prism" ? prismEKF(n) : pyrEKF(n);
    what = kind === "prism" ? `${SIDES_WORD[n]}seitiges Prisma` : `${SIDES_WORD[n]}seitige Pyramide`;
    const name = pick(rng, NAMES);
    intro = [text(`${name} baut aus Holzstäbchen und Knetkugeln ein Kantenmodell ${kind === "prism" ? `eines ${SIDES_WORD[n]}seitigen Prismas. Boden und Deckel sind ${n}-Ecke.` : `einer ${SIDES_WORD[n]}seitigen Pyramide. Die Grundfläche ist ein ${n}-Eck.`}`)];
    const kMist = kind === "prism"
      ? [mk(2 * n, "Denk an die senkrechten Stäbchen zwischen Boden und Deckel.", "Du hast die Kanten von Boden und Deckel gezählt. Es fehlen noch die Stäbchen, die Boden und Deckel verbinden – an jeder Ecke des Bodens eins."), mk(n, "Das sind nur die Kanten des Bodens.", "Das sind nur die Stäbchen für den Boden. Der Deckel braucht genauso viele, und dazu kommen noch die senkrechten Stäbchen dazwischen."), mk(n + 2, "Das ist die Zahl der Flächen.", "Du hast die Flächen gezählt. Stäbchen braucht man für die Kanten – die Linien, an denen zwei Flächen zusammenstoßen.")]
      : [mk(n, "Die Stäbchen zur Spitze fehlen noch.", "Das sind nur die Stäbchen für die Grundfläche. Von jeder Ecke der Grundfläche führt noch ein Stäbchen hinauf zur Spitze."), mk(n + 1, "Das ist die Zahl der Ecken.", "Du hast die Knetkugeln gezählt. Stäbchen braucht man für die Kanten: die Kanten der Grundfläche und die Kanten zur Spitze."), mk(3 * n, "Das sind zu viele Stäbchen.", "Eine Pyramide hat keinen Deckel. Du brauchst Stäbchen für die Grundfläche und für die Kanten hinauf zur Spitze – mehr nicht.")];
    const eMist = kind === "pyr"
      ? [mk(n, "Die Spitze braucht auch eine Knetkugel.", "Du hast nur die Ecken der Grundfläche gezählt. Oben an der Spitze treffen sich alle schrägen Stäbchen – dort braucht man auch eine Knetkugel."), mk(2 * n, "Eine Pyramide hat nur eine Spitze oben.", "Du hast so gezählt, als hätte die Pyramide oben auch eine Grundfläche. Oben gibt es aber nur eine einzige Spitze.")]
      : [mk(n, "Boden und Deckel haben je " + n + " Ecken.", "Du hast nur die Ecken des Bodens gezählt. Der Deckel hat genauso viele Ecken – dort braucht man auch Knetkugeln."), mk(n + 1, "Ein Prisma hat keine Spitze.", "Du hast wohl wie bei einer Pyramide gezählt. Ein Prisma hat oben einen Deckel mit genauso vielen Ecken wie der Boden.")];
    const fMist = kind === "prism"
      ? [mk(n, "Boden und Deckel zählen auch mit.", "Du hast nur die Seitenflächen gezählt. Boden und Deckel sind auch Flächen des Prismas."), mk(n + 1, "Boden oder Deckel vergessen?", "Du hast wohl den Boden oder den Deckel nicht mitgezählt. Ein Prisma hat beide.")]
      : [mk(n, "Die Grundfläche zählt auch mit.", "Du hast nur die Dreiecke gezählt. Die Grundfläche unten ist auch eine Fläche der Pyramide."), mk(n + 2, "Eine Pyramide hat keinen Deckel.", "Du hast so gezählt, als hätte die Pyramide oben noch einen Deckel. Oben ist aber nur die Spitze.")];
    const modelRetry = kind === "prism"
      ? `Der Boden hat ${n} Kanten, der Deckel auch. Wie viele Kanten sind das zusammen?`
      : `Die Grundfläche hat ${n} Kanten, von jeder der ${n} Ecken führt ein Stäbchen zur Spitze. Wie viele Stäbchen kommen dadurch dazu?`;
    const stepsK = withWorked({ ...step(
      "Wie viele Stäbchen und wie viele Knetkugeln braucht " + name + "? Wie viele Flächen hat der Körper?",
      [text("Stäbchen (Kanten): ", num(ekf.k, { mistakes: tagRow(kMist, "Stäbchen zählen") })), text("Knetkugeln (Ecken): ", num(ekf.e, { mistakes: tagRow(eMist, "Knetkugeln zählen") })), text("Flächen: ", num(ekf.f, { mistakes: tagRow(fMist, "Flächen zählen", "koerper.flaechen") }))],
      kind === "prism" ? `Boden und Deckel sind ${n}-Ecke. Wie viele Kanten haben sie zusammen? Dazu kommen die senkrechten Kanten.` : `Die Grundfläche ist ein ${n}-Eck. Von jeder Ecke der Grundfläche führt eine Kante zur Spitze.`,
      kind === "prism" ? `Kanten: ${n} + ${n} + ${n} = ${ekf.k}. Ecken: ${n} + ${n} = ${ekf.e}. Flächen: ${n} Seitenflächen + 2 = ${ekf.f}.` : `Kanten: ${n} + ${n} = ${ekf.k}. Ecken: ${n} + 1 = ${ekf.e}. Flächen: ${n} Dreiecke + 1 = ${ekf.f}.`,
    ), hintRetry: modelRetry }, kind === "prism" ? [
      wl("Stäbchen zählen", `Stäbchen: Der Boden ist ein ${n}-Eck mit ${n} Kanten, der Deckel auch. Dazu kommt an jeder Ecke ein senkrechtes Stäbchen: ${n} + ${n} + ${n} = **${ekf.k}**.`),
      wl("Knetkugeln zählen", `Knetkugeln: Boden und Deckel haben je ${n} Ecken: ${n} + ${n} = **${ekf.e}**.`),
      wl("Flächen zählen", `Flächen: ${n} Seitenflächen (Rechtecke), dazu Boden und Deckel: ${n} + 2 = **${ekf.f}**.`),
    ] : [
      wl("Stäbchen zählen", `Stäbchen: Die Grundfläche ist ein ${n}-Eck mit ${n} Kanten. Von jeder ihrer ${n} Ecken führt ein Stäbchen zur Spitze: ${n} + ${n} = **${ekf.k}**.`),
      wl("Knetkugeln zählen", `Knetkugeln: ${n} Ecken der Grundfläche und die Spitze: ${n} + 1 = **${ekf.e}**.`),
      wl("Flächen zählen", `Flächen: ${n} Dreiecke, dazu die Grundfläche: ${n} + 1 = **${ekf.f}**.`),
    ]);
    return { context: "kantenmodell", intro, steps: [stepsK] };
  } else {
    const kd = pick(rng, ["Zylinder", "Kugel"] as BodyKind[]);
    intro = [bodyFigure([{ kind: kd, dims: bodyDims(rng, kd) }]), text(`Das ist ${kd === "Kugel" ? "eine Kugel" : "ein Zylinder"}. Eine Kante ist eine Linie, an der zwei Flächen zusammenstoßen.`)];
    ekf = kd === "Zylinder" ? { e: 0, k: 2, f: 3 } : { e: 0, k: 0, f: 1 };
    kind = "curved";
    what = kd;
  }
  const n = nSides;
  if (variant === "hidden" || variant === "visible") {
    const hid = variant === "hidden";
    const eAns = hid ? 1 : 7, kAns = hid ? 3 : 9;
    const eMs = hid
      ? [mk(8, "Das sind alle Ecken.", "Du hast alle Ecken gezählt. Gefragt sind nur die Ecken, die man in der Zeichnung nicht sieht – dort, wo sich gestrichelte Kanten treffen."),
        mk(7, "Das sind die sichtbaren Ecken.", "Du hast die Ecken gezählt, die man in der Zeichnung sieht. Gefragt sind die verdeckten Ecken."),
        mk(0, "Eine Ecke ist verdeckt.", "Es sieht zuerst so aus, als wäre jede Ecke zu sehen. Hinten links unten liegt aber eine Ecke, an der sich die gestrichelten Kanten treffen.")]
      : [mk(8, "Eine Ecke ist verdeckt.", "Alle acht Ecken gehören zum Körper, aber eine liegt hinten links unten und ist in der Zeichnung nicht zu sehen. Dort treffen sich die gestrichelten Kanten."),
        mk(4, "Das sind nur die Ecken vorn.", "Du hast nur die Ecken der Vorderfläche gezählt. Hinten sieht man auch noch Ecken, außer der einen, die verdeckt ist."),
        mk(6, "Das ist die Zahl der Flächen.", "Du hast die Flächen gezählt. Gefragt sind die Ecken, also die Punkte, an denen Kanten zusammenstoßen.")];
    const kMs = hid
      ? [mk(12, "Das sind alle Kanten.", "Du hast alle Kanten gezählt. Gefragt sind nur die verdeckten Kanten, die in der Zeichnung gestrichelt sind."),
        mk(9, "Das sind die sichtbaren Kanten.", "Du hast die durchgezogenen Kanten gezählt. Gefragt sind die gestrichelten, die man nicht sieht."),
        mk(4, "Zähle die gestrichelten Kanten einzeln.", "Zähle die gestrichelten Kanten einzeln: Sie treffen sich alle an der verdeckten Ecke hinten links unten.")]
      : [mk(12, "Die gestrichelten Kanten sieht man nicht.", "In der Zeichnung sind drei Kanten gestrichelt. Sie sind verdeckt und gehören deshalb nicht zu den Kanten, die man sieht."),
        mk(8, "Das ist die Zahl der Ecken.", "Du hast die Ecken gezählt. Kanten sind die Linien, an denen zwei Flächen zusammenstoßen."),
        mk(3, "Das sind nur die verdeckten Kanten.", "Du hast die gestrichelten Kanten gezählt. Gefragt sind die Kanten, die man sieht: die durchgezogenen.")];
    const w = hid
      ? [wl("Verdeckte Ecke", "Verdeckt ist die Ecke hinten links unten – dort treffen sich die gestrichelten Kanten: **1 Ecke**."),
        wl("Gestrichelte Kanten", "Gestrichelt sind die drei Kanten, die von dieser Ecke ausgehen: **3 Kanten**.")]
      : [wl("Sichtbare Ecken", "Von den 8 Ecken ist die Ecke hinten links unten verdeckt. Man sieht also 8 − 1 = **7 Ecken**."),
        wl("Sichtbare Kanten", "Von den 12 Kanten sind 3 gestrichelt. Man sieht 12 − 3 = **9 Kanten**.")];
    return {
      intro: [...intro, text("Gestrichelte Linien sind verdeckte Kanten.")],
      steps: [withWorked(step(
        hid ? `Wie viele Ecken und Kanten sind beim ${what} in der Zeichnung nicht zu sehen (verdeckt)?` : `Wie viele Ecken und Kanten sieht man beim ${what} in der Zeichnung?`,
        [{ t: "table", head: [[hid ? "verdeckte Ecken" : "sichtbare Ecken"], [hid ? "verdeckte Kanten" : "sichtbare Kanten"]], rows: [[[num(eAns, { mistakes: tagRow(eMs, "Verdeckte Ecke|Sichtbare Ecken", hid ? "koerper.nurverdeckt" : "koerper.nursichtbar") })], [num(kAns, { mistakes: tagRow(kMs, "Gestrichelte Kanten|Sichtbare Kanten", hid ? "koerper.nurverdeckt" : "koerper.nursichtbar") })]]] }],
        hid ? "Welche Kanten sind gestrichelt? Wo treffen sie sich?" : "Nimm die gestrichelten Teile von der Gesamtzahl weg: Wie viele Ecken und Kanten bleiben sichtbar?",
        hid ? "1 verdeckte Ecke, 3 verdeckte Kanten." : "7 sichtbare Ecken, 9 sichtbare Kanten.",
      ), w)],
    };
  }
  const mist = {
    e: kind === "box" ? [
      mk(7, "Eine Ecke ist verdeckt – sie liegt hinten links unten, wo sich die gestrichelten Kanten treffen.", "In der Zeichnung sieht man nur sieben Ecken. Die achte liegt hinten links unten – dort treffen sich die drei gestrichelten Kanten. Verdeckte Ecken zählen auch."),
      mk(4, "Das sind nur die Ecken vorn.", "Du hast nur die Ecken der Vorderfläche gezählt. Hinten liegen noch einmal genauso viele Ecken."),
      mk(6, "Das ist die Zahl der Flächen.", "Du hast die Flächen gezählt. Ecken sind die Punkte, an denen Kanten zusammenstoßen – vorn und hinten jeweils vier."),
    ] : kind === "pyr" ? [
      mk(ekf.e - 1, "Die Spitze ist auch eine Ecke.", "Du hast nur die Ecken der Grundfläche gezählt. An der Spitze stoßen mehrere Kanten zusammen – auch sie ist eine Ecke."),
      mk(2 * n, "Eine Pyramide hat oben keinen Deckel.", "Du hast so gezählt, als hätte die Pyramide oben noch einmal so viele Ecken wie unten. Oben ist aber nur eine einzige Spitze."),
    ] : kind === "curved" ? [
      mk(1, "Eine Ecke entsteht, wo Kanten zusammenstoßen. Gibt es das hier?", "Eine Ecke ist ein Punkt, an dem Kanten zusammenstoßen. Schau genau: Gibt es an diesem Körper eine Stelle, an der sich Kanten treffen?"),
      ekf.k === 2
        ? mk(2, "Kreislinien haben keine Ecken.", "Oben und unten ist je eine runde Kante – ohne Anfang, ohne Ende, ohne Knick. Ecken entstehen nur, wo Kanten zusammenstoßen. Stoßen die beiden Kreislinien irgendwo zusammen?")
        : mk(2, "Die Linien in der Zeichnung sind nur der Umriss.", "Der Kreis und die Linie in der Mitte zeigen nur, wie die Kugel aussieht. Eine Kugel hat keine Kanten – also gibt es auch keine Punkte, an denen Kanten zusammenstoßen."),
    ] : [
      mk(n, "Boden und Deckel haben beide Ecken.", "Du hast nur die Ecken einer Grundfläche gezählt. Das Prisma hat eine zweite, gleiche Fläche gegenüber – mit genauso vielen Ecken."),
      mk(n + 1, "Ein Prisma hat keine Spitze.", "Du hast wie bei einer Pyramide gezählt. Ein Prisma hat zwei gleiche Grundflächen mit gleich vielen Ecken."),
    ],
    k: kind === "box" ? [
      mk(9, "Die drei gestrichelten Kanten zählen auch.", "In der Zeichnung sind drei Kanten gestrichelt – sie sind verdeckt, gehören aber zum Körper. Zähle sie mit."),
      mk(8, "Das ist die Zahl der Ecken.", "Du hast die Ecken gezählt. Kanten sind die Linien, an denen zwei Flächen zusammenstoßen: vorn vier, hinten vier und vier dazwischen."),
      mk(24, "Jede Kante gehört zu zwei Flächen.", "Du hast wohl bei jeder der sechs Flächen vier Kanten gezählt. Jede Kante gehört aber zu zwei Flächen und ist so doppelt gezählt."),
      mk(6, "Das ist die Zahl der Flächen.", "Du hast die Flächen gezählt. Kanten sind die Linien, an denen zwei Flächen zusammenstoßen."),
    ] : kind === "prism" ? [
      mk((ekf.k / 3) * 2, "Denk an die Kanten, die Boden und Deckel verbinden.", "Du hast die Kanten der beiden Grundflächen gezählt. Es fehlen noch die Kanten, die die beiden Grundflächen verbinden – an jeder Ecke eine."),
      mk(n, "Das sind nur die Kanten einer Grundfläche.", "Das sind nur die Kanten einer Grundfläche. Die gegenüberliegende hat genauso viele, und dazu kommen die verbindenden Kanten."),
      mk(ekf.k - 1, "Verdeckte Kanten mitgezählt?", "Zähle auch die gestrichelten, verdeckten Kanten."),
    ] : kind === "pyr" ? [
      mk(ekf.k / 2, "Die Kanten zur Spitze fehlen noch.", "Das sind nur die Kanten der Grundfläche. Von jeder Ecke der Grundfläche führt noch eine Kante hinauf zur Spitze."),
      mk(ekf.k - 1, "Verdeckte Kanten mitgezählt?", "Zähle auch die gestrichelten, verdeckten Kanten."),
      mk(ekf.e, "Das ist die Zahl der Ecken.", "Du hast die Ecken gezählt. Kanten sind die Linien, an denen zwei Flächen zusammenstoßen."),
    ] : ekf.k === 2 ? [
      mk(0, "Auch runde Linien können Kanten sein.", "Eine Kante ist eine Linie, an der zwei Flächen zusammenstoßen – sie muss nicht gerade sein. Wo stößt die gewölbte Fläche an die Kreise?"),
      mk(1, "Schau oben und unten.", "Die gewölbte Fläche stößt oben an einen Kreis und unten an einen Kreis. Beide Kreislinien sind Kanten."),
      mk(3, "Das ist die Zahl der Flächen.", "Du hast die Flächen gezählt. Kanten sind die Linien, an denen zwei Flächen zusammenstoßen."),
    ] : [
      mk(1, "Eine Kugel hat keine Kante.", "Eine Kante ist eine Linie, an der zwei Flächen zusammenstoßen. Die Kugel hat nur eine einzige Fläche – da kann nichts zusammenstoßen. Die Linie in der Zeichnung ist nur der Umriss."),
      mk(2, "Die Linien in der Zeichnung sind keine Kanten.", "Der Kreis und die Ellipse in der Zeichnung zeigen nur den Umriss und die Mitte. Eine Kugel hat keine Kante – sie hat nur eine Fläche."),
    ],
    f: kind === "box" ? [
      mk(3, "Du siehst nur drei Flächen. Hinten, links und unten gibt es auch welche.", `In der Zeichnung siehst du nur vorn, oben und rechts. ${what === "Würfel" ? "Ein Würfel" : "Ein Quader"} hat aber auch eine Rückseite, eine Unterseite und eine linke Seite.`),
      mk(5, "Die Unterseite vergessen?", "Oft vergisst man die Unterseite, auf der der Körper steht. Zähle vorn, hinten, oben, unten, links und rechts."),
      mk(8, "Das ist die Zahl der Ecken.", "Du hast die Ecken gezählt. Flächen sind vorn, hinten, oben, unten, links und rechts."),
    ] : kind === "curved" && ekf.f === 3 ? [
      mk(2, "Die gewölbte Fläche zählt auch.", "Du hast die beiden Kreise gezählt. Die gewölbte Fläche rundherum ist auch eine Fläche."),
      mk(1, "Oben und unten ist je ein Kreis.", "Der Zylinder hat oben und unten je eine ebene Kreisfläche und dazu die gewölbte Fläche rundherum."),
    ] : kind === "curved" ? [
      mk(0, "Die gewölbte Fläche ist eine Fläche.", "Auch eine gewölbte Fläche ist eine Fläche. Die Kugel wird von genau einer solchen Fläche begrenzt."),
      mk(2, "Die Kugel hat nur eine Fläche.", "Die Linie in der Mitte der Zeichnung ist keine Kante – die Kugel wird ringsum von einer einzigen gewölbten Fläche begrenzt."),
    ] : kind === "prism" ? [
      mk(n, "Boden und Deckel zählen auch mit.", "Du hast nur die Seitenflächen gezählt. Die beiden gleichen Grundflächen gehören auch dazu."),
      mk(ekf.f - 1, "Verdeckte Flächen vergessen?", "Oft vergisst man eine verdeckte Fläche hinten oder unten. Stell dir den Körper von allen Seiten vor."),
    ] : [
      mk(n, "Die Grundfläche zählt auch mit.", "Du hast nur die Dreiecke an den Seiten gezählt. Die Grundfläche unten ist auch eine Fläche."),
      mk(ekf.f + 1, "Eine Pyramide hat keinen Deckel.", "Oben hat die Pyramide nur eine Spitze, keine Fläche. Zähle die Grundfläche und die Seitenflächen."),
    ],
  };
  const curved = kind === "curved";
  const mistE = tagRow(mist.e, "Ecken zählen", curved ? "koerper.rund" : undefined);
  const mistK = tagRow(mist.k, "Kanten zählen", curved ? "koerper.rund" : undefined);
  const mistF = tagRow(mist.f, "Flächen zählen", curved ? "koerper.gewoelbt" : "koerper.flaechen");
  const worked: WorkedLine[] = kind === "box" ? [
    wl("Ecken zählen", `Ecken: Vorn liegen 4 Ecken, hinten noch einmal 4 – eine davon ist verdeckt (hinten links unten). Zusammen **8 Ecken**.`),
    wl("Kanten zählen", `Kanten: 4 an der Vorderfläche, 4 an der Rückfläche und 4, die nach hinten laufen. Drei davon sind gestrichelt. Zusammen **12 Kanten**.`),
    wl("Flächen zählen", `Flächen: vorn, hinten, oben, unten, links, rechts – **6 Flächen**.`),
  ] : kind === "prism" ? [
    wl("Ecken zählen", `Ecken: Beide Grundflächen sind ${n}-Ecke: ${n} + ${n} = **${ekf.e} Ecken**.`),
    wl("Kanten zählen", `Kanten: ${n} an jeder Grundfläche und ${n} verbindende Kanten: ${n} + ${n} + ${n} = **${ekf.k} Kanten**.`),
    wl("Flächen zählen", `Flächen: zwei Grundflächen und ${n} Rechtecke: 2 + ${n} = **${ekf.f} Flächen**.`),
  ] : kind === "pyr" ? [
    wl("Ecken zählen", `Ecken: Die Grundfläche hat ${n} Ecken, dazu die Spitze: ${n} + 1 = **${ekf.e} Ecken**.`),
    wl("Kanten zählen", `Kanten: ${n} Kanten an der Grundfläche und ${n} Kanten hinauf zur Spitze: ${n} + ${n} = **${ekf.k} Kanten**.`),
    wl("Flächen zählen", `Flächen: die Grundfläche und ${n} Dreiecke: 1 + ${n} = **${ekf.f} Flächen**.`),
  ] : ekf.f === 3 ? [
    wl("Flächen zählen", "Flächen: oben ein Kreis, unten ein Kreis und rundherum eine gewölbte Fläche – **3 Flächen**."),
    wl("Kanten zählen", "Kanten: Oben und unten stößt die gewölbte Fläche an einen Kreis. Diese zwei Kreislinien sind Kanten – **2 Kanten**."),
    wl("Ecken zählen", "Ecken: Nirgends stoßen Kanten zusammen – **0 Ecken**."),
  ] : [
    wl("Flächen zählen", "Flächen: Die Kugel wird von einer einzigen gewölbten Fläche begrenzt – **1 Fläche**."),
    wl("Kanten zählen", "Kanten: Es gibt keine zweite Fläche, an die sie stoßen könnte. Die Linien in der Zeichnung sind nur Umriss und Mitte – **0 Kanten**."),
    wl("Ecken zählen", "Ecken: Ohne Kanten gibt es auch keine Ecken – **0 Ecken**."),
  ];
  const cols = [
    { head: "Ecken", cell: num(ekf.e, { mistakes: mistE }), given: `${ekf.e} Ecken`, word: "Ecken" },
    { head: "Kanten", cell: num(ekf.k, { mistakes: mistK }), given: `${ekf.k} Kanten`, word: "Kanten" },
    { head: "Flächen", cell: num(ekf.f, { mistakes: mistF }), given: `${ekf.f} Flächen`, word: "Flächen" },
  ];
  const skip = variant === "two" ? pick(rng, [0, 1, 2]) : -1;
  const asked = cols.filter((_, i) => i !== skip);
  const genericRetry = kind === "box"
    ? "Eine Fläche vorn hat 4 Ecken, hinten liegen genauso viele. Wie viele Ecken sind es zusammen?"
    : kind === "prism"
      ? `Boden und Deckel sind ${n}-Ecke mit je ${n} Ecken. Wie viele Ecken sind es zusammen?`
      : kind === "pyr"
        ? `Die Grundfläche ist ein ${n}-Eck mit ${n} Ecken, dazu kommt die Spitze. Wie viele Ecken sind es zusammen?`
        : undefined;
  return {
    intro: skip >= 0 ? [...intro, text(`${DEF_ART[what] ? cap1(DEF_ART[what]) : what} hat ${cols[skip].given}.`)] : intro,
    steps: [withWorked({ ...step(
      skip >= 0 ? `Wie viele ${asked.map((c) => c.word).join(" und ")} hat ${DEF_ART[what] ?? what}?` : `Wie viele Ecken, Kanten und Flächen hat ${DEF_ART[what] ?? what}?`,
      [{ t: "table", head: asked.map((c) => [c.head]), rows: [asked.map((c) => [c.cell])] }],
      kind === "curved" ? "Suche Stellen, an denen zwei Flächen zusammenstoßen: Wo gibt es eine Kante, wo treffen sich Kanten in einer Ecke?" : kind === "box" ? "Zähle zuerst vorn, dann hinten: Welche verdeckten Ecken und Kanten zählen trotzdem mit?" : kind === "prism" ? "Zähle zuerst die Ecken und Kanten einer Grundfläche, dann die der gegenüberliegenden." : "Beginne an der Grundfläche: Wie viele Ecken und Kanten hat sie, und wie viele führen zur Spitze?",
      `${what}: ${ekf.e === 1 ? "1 Ecke" : ekf.e + " Ecken"}, ${ekf.k === 1 ? "1 Kante" : ekf.k + " Kanten"}, ${ekf.f === 1 ? "1 Fläche" : ekf.f + " Flächen"}.`,
    ), ...(genericRetry ? { hintRetry: genericRetry } : {}) }, worked)],
  };
}

interface BodyFact { e: number | null; k: number; f: number; roll: boolean; curved: boolean; rectOnly: boolean; tri: number }
const FACTS: Record<BodyKind, BodyFact> = {
  Würfel: { e: 8, k: 12, f: 6, roll: false, curved: false, rectOnly: true, tri: 0 },
  Quader: { e: 8, k: 12, f: 6, roll: false, curved: false, rectOnly: true, tri: 0 },
  "dreiseitiges Prisma": { e: 6, k: 9, f: 5, roll: false, curved: false, rectOnly: false, tri: 2 },
  "sechsseitiges Prisma": { e: 12, k: 18, f: 8, roll: false, curved: false, rectOnly: false, tri: 0 },
  "quadratische Pyramide": { e: 5, k: 8, f: 5, roll: false, curved: false, rectOnly: false, tri: 4 },
  "dreiseitige Pyramide": { e: 4, k: 6, f: 4, roll: false, curved: false, rectOnly: false, tri: 4 },
  Zylinder: { e: 0, k: 2, f: 3, roll: true, curved: true, rectOnly: false, tri: 0 },
  Kegel: { e: null, k: 1, f: 2, roll: true, curved: true, rectOnly: false, tri: 0 },
  Kugel: { e: 0, k: 0, f: 1, roll: true, curved: true, rectOnly: false, tri: 0 },
};

/** Steckbrief eines Körpers in Worten */
function factLine(b: BodyKind): string {
  const f = FACTS[b];
  const e = f.e === null ? "keine Ecken, aber eine Spitze" : f.e === 0 ? "keine Ecken" : `${f.e} Ecken`;
  const k = f.k === 0 ? "keine Kanten" : f.k === 1 ? "1 Kante" : `${f.k} Kanten`;
  const fl = f.f === 1 ? "1 Fläche" : `${f.f} Flächen`;
  return `${BODY_NOM[b]} hat ${e}, ${k} und ${fl}`;
}

function steckbrief(level: Level, rng: Rng): Draft {
  const bodyWhy = (o: string, riddle: string): [string, string] => [`${BODY_NOM[o as BodyKind]} passt nicht zu allen Angaben.`, `${factLine(o as BodyKind)}. Vergleiche Angabe für Angabe mit dem Steckbrief „${riddle}“ – welche passt nicht?`];
  if (level === 1) {
    const kind = pick(rng, BODY_ALL);
    const f = FACTS[kind];
    const ecken = f.e === null ? "eine Spitze" : f.e === 0 ? "keine Ecken" : `${f.e} Ecken`;
    const kanten = f.k === 0 ? "keine Kanten" : f.k === 1 ? "eine Kante" : `${f.k} Kanten`;
    const flaechen = f.f === 1 ? "nur eine Fläche" : `${f.f} Flächen`;
    let riddle = `Ich habe ${ecken}, ${kanten} und ${flaechen}.`;
    if (kind === "Würfel") riddle += " Alle meine Kanten sind gleich lang.";
    if (kind === "Quader") riddle += " Nicht alle meine Kanten sind gleich lang.";
    const options = shuffle(rng, [kind, ...sample(rng, BODY_ALL.filter((b) => b !== kind), 5)]);
    return {
      intro: [text("Wer bin ich? " + riddle)],
      steps: [withWorked(step("Welcher Körper ist gemeint?", [withBodyCards(withOptFn({ t: "choice", options, answer: [options.indexOf(kind)] }, (o) => (kind === "Würfel" && o === "Quader") || (kind === "Quader" && o === "Würfel")
        ? [kind === "Würfel" ? "Beim gesuchten Körper sind alle Kanten gleich lang." : "Beim gesuchten Körper sind nicht alle Kanten gleich lang.", `Die beiden Körper haben gleich viele Ecken, Kanten und Flächen. Der Unterschied steckt im letzten Satz des Steckbriefs: Sind alle Kanten gleich lang oder nicht?`]
        : bodyWhy(o, riddle)))], `Beginne mit den Ecken: Welcher Körper hat ${ecken}? Prüfe danach die Kanten.`, `${kind}: ${ecken}, ${kanten}, ${flaechen}.`), [
        wl("Körper vergleichen", "Zähle bei jedem Körper zur Auswahl Ecken, Kanten und Flächen und vergleiche mit dem Steckbrief."),
        wl("Angaben der Körper", options.filter((o) => o !== kind).map((o) => `${factLine(o as BodyKind)}.`).join(" ")),
        wl("Passender Körper", `Genau passt nur: ${factLine(kind)}${kind === "Würfel" ? ", und alle Kanten sind gleich lang" : kind === "Quader" ? ", und nicht alle Kanten sind gleich lang" : ""}. Gesucht ist **${kind}**.`),
      ])],
    };
  }
  if (level === 2) {
    const stmts: { s: string; test: (f: BodyFact) => boolean; noKegel?: boolean; about: (b: BodyKind) => string }[] = [
      ...[4, 5, 6, 8].map((n) => ({ s: `hat genau ${n} Flächen.`, test: (f: BodyFact) => f.f === n, about: (b: BodyKind) => `${BODY_NOM[b]} hat ${FACTS[b].f === 1 ? "1 Fläche" : `${FACTS[b].f} Flächen`}.` })),
      ...[6, 8, 9, 12].map((n) => ({ s: `hat genau ${n} Kanten.`, test: (f: BodyFact) => f.k === n, about: (b: BodyKind) => `${BODY_NOM[b]} hat ${FACTS[b].k === 0 ? "keine Kanten" : FACTS[b].k === 1 ? "1 Kante" : `${FACTS[b].k} Kanten`}.` })),
      ...[4, 5, 6, 8].map((n) => ({ s: `hat genau ${n} Ecken.`, test: (f: BodyFact) => f.e === n, noKegel: true, about: (b: BodyKind) => `${BODY_NOM[b]} hat ${FACTS[b].e ? `${FACTS[b].e} Ecken` : "keine Ecken"}.` })),
      { s: "wird nur von Rechtecken (auch Quadraten) begrenzt.", test: (f) => f.rectOnly, about: (b) => `${BODY_NOM[b]} wird begrenzt von ${BODY_HINTS[b]}.` },
      { s: "hat mindestens ein Dreieck als Fläche.", test: (f) => f.tri > 0, about: (b) => `${BODY_NOM[b]} wird begrenzt von ${BODY_HINTS[b]}.` },
      { s: "hat mehr als zwei Dreiecke als Flächen.", test: (f) => f.tri > 2, about: (b) => `${BODY_NOM[b]} wird begrenzt von ${BODY_HINTS[b]}.` },
      { s: "hat eine gewölbte Fläche.", test: (f) => f.curved, about: (b) => `${BODY_NOM[b]} wird begrenzt von ${BODY_HINTS[b]}.` },
      { s: "kann rollen.", test: (f) => f.roll, about: (b) => `${BODY_NOM[b]} hat nur ebene Flächen. So ein Körper liegt immer auf einer ebenen Fläche und lässt sich höchstens kippen, aber nicht rollen.` },
      { s: "hat keine Ecken.", test: (f) => f.e === 0, noKegel: true, about: (b) => `${BODY_NOM[b]} hat ${FACTS[b].e} Ecken.` },
    ];
    for (;;) {
      const st = pick(rng, stmts);
      const pool = BODY_ALL.filter((b) => !(st.noKegel && b === "Kegel"));
      const opts = sample(rng, pool, 6);
      const correct = opts.filter((b) => st.test(FACTS[b]));
      if (!correct.length || correct.length === opts.length) continue;
      return {
        steps: [withWorked(step(
          `Auf welche Körper trifft die Aussage zu? Der Körper ${st.s} Wähle alle aus.`,
          [withBodyCards(withMissing(withOptFn(multiChoice(rng, correct, opts), (o) => [`Das trifft auf ${DEF_ART[o].replace(/^der /, "den ")} nicht zu.`, `${st.about(o as BodyKind)} Stell dir den Körper von allen Seiten vor – auch die Rückseite und die Unterseite.`]), (o) => [`Das trifft auch auf ${DEF_ART[o].replace(/^der /, "den ")} zu.`, `${factLine(o as BodyKind)}. ${BODY_NOM[o as BodyKind]} wird begrenzt von ${BODY_HINTS[o as BodyKind]}. Prüfe damit die Aussage „Der Körper ${st.s}“ noch einmal.`]))],
          `Welche Körper erfüllen „Der Körper ${st.s.replace(/\.$/, "")}“? Prüfe jeden einzeln, auch mit Rückseite und Unterseite.`,
          `Trifft zu auf: ${correct.join(", ")}.`,
        ), [
          wl("Aussage prüfen", `Prüfe jeden Körper einzeln: Stimmt „Der Körper ${st.s}“?`),
          wl("Körper prüfen", opts.map((o) => `${o}: ${st.test(FACTS[o]) ? "ja" : "nein"}`).join(" · ") + "."),
          wl("Passende Körper", `Die Aussage trifft zu auf: **${correct.join("**, **")}**.`),
        ])],
      };
    }
  }
  const riddles: { s: string; body: BodyKind; h: string; r: string }[] = [
    { s: "Ich habe nur eine Kante.", body: "Kegel", h: "Eine Kante ist eine Linie, an der zwei Flächen zusammenstoßen, auch eine runde. Welche Körper haben nur eine solche Linie?", r: "Zähle bei Zylinder und Kegel die Linien, an denen Flächen zusammenstoßen. Welcher hat nur eine?" },
    { s: "Ich habe nur eine Fläche.", body: "Kugel", h: "Eine Fläche muss nicht eben sein. Welche Körper haben gar keine ebene Fläche?", r: "Zähle bei Zylinder, Kegel und Kugel die Flächen. Welcher Körper hat nur eine?" },
    { s: "Ich habe keine Ecken, aber zwei Kanten.", body: "Zylinder", h: "Kanten können auch rund sein. Welche Körper haben Kanten, aber keine Ecke?", r: "Zähle bei Zylinder und Kegel die Kanten und die Ecken. Welcher hat zwei Kanten und keine Ecke?" },
    { s: "Ich habe genau zwei Flächen: eine ebene und eine gewölbte.", body: "Kegel", h: "Welche Körper haben überhaupt eine gewölbte Fläche? Zähle bei ihnen die ebenen Flächen.", r: "Zylinder, Kegel und Kugel haben gewölbte Flächen. Bei welchem ist es genau eine ebene und eine gewölbte?" },
    { s: "Ich habe drei Flächen, zwei davon sind eben.", body: "Zylinder", h: "Welche Körper haben eine gewölbte Fläche? Wie viele ebene Flächen hat jeder davon?", r: "Vergleiche Zylinder und Kegel: Wie viele ebene und wie viele gewölbte Flächen hat jeder?" },
    { s: "Ich habe 4 Flächen, 6 Kanten und 4 Ecken.", body: "dreiseitige Pyramide", h: "Streiche alle Körper durch, die nicht 4 Ecken haben. Prüfe bei den übrigen die Flächen und Kanten.", r: "Zähle bei den Körpern mit 4 Ecken die Kanten. Welcher hat 6 Kanten und 4 Flächen?" },
    { s: "Ich habe 5 Flächen, davon sind genau zwei Dreiecke.", body: "dreiseitiges Prisma", h: "Welche Körper haben genau 5 Flächen? Zähle bei ihnen die Dreiecke.", r: "Zähle bei den Körpern mit 5 Flächen, wie viele Dreiecke dabei sind. Bei welchem sind es genau zwei?" },
    { s: "Ich habe 5 Flächen, davon sind vier Dreiecke.", body: "quadratische Pyramide", h: "Welche Körper haben genau 5 Flächen? Zähle bei ihnen die Dreiecke.", r: "Vier der 5 Flächen sind Dreiecke. Was für eine Fläche ist die fünfte, und welcher Körper hat so eine Grundfläche?" },
    { s: "Ich habe 8 Flächen und 18 Kanten.", body: "sechsseitiges Prisma", h: "Streiche alle Körper durch, die nicht 8 Flächen haben. Prüfe bei den übrigen die Kanten.", r: "Boden und Deckel sind zwei der 8 Flächen. Wie viele Seitenflächen bleiben, und was für eine Fläche ist der Boden?" },
    { s: "Ich habe 5 Ecken, eine davon ist meine Spitze.", body: "quadratische Pyramide", h: "Welche Körper haben eine Spitze? Wie viele Ecken bleiben für die Grundfläche übrig, wenn die Spitze eine von 5 ist?", r: "Wenn die Spitze eine von 5 Ecken ist, bleiben 4 Ecken für die Grundfläche. Was für eine Fläche hat 4 Ecken?" },
    { s: "Ich habe 6 Ecken und 9 Kanten.", body: "dreiseitiges Prisma", h: "Streiche alle Körper durch, die nicht 6 Ecken haben. Prüfe bei den übrigen die Kanten.", r: "Boden und Deckel haben zusammen 6 Ecken. Wie viele Ecken hat jede der beiden Flächen?" },
  ];
  const r = pick(rng, riddles);
  const options = shuffle(rng, [r.body, ...sample(rng, BODY_ALL.filter((b) => b !== r.body), 5)]);
  return {
    intro: [text("Wer bin ich? " + r.s)],
    steps: [withWorked({ ...step("Welcher Körper ist gemeint?", [withBodyCards(withOptFn({ t: "choice", options, answer: [options.indexOf(r.body)] }, (o) => bodyWhy(o, r.s)))], r.h, `${r.body}: ` + `${FACTS[r.body].f === 1 ? "1 Fläche" : FACTS[r.body].f + " Flächen"}, ${FACTS[r.body].k === 1 ? "1 Kante" : FACTS[r.body].k + " Kanten"}` + (FACTS[r.body].e === null ? ", eine Spitze." : `, ${FACTS[r.body].e} Ecken.`)), hintRetry: r.r }, [
      wl("Kante und Ecke", "Eine Kante ist eine Linie, an der zwei Flächen zusammenstoßen – auch runde Linien wie beim Zylinder zählen. Eine Ecke ist ein Punkt, an dem Kanten zusammenstoßen."),
      wl("Angaben der Körper", options.filter((o) => o !== r.body).map((o) => `${factLine(o as BodyKind)}.`).join(" ")),
      ...(r.s.includes("Dreieck") ? [wl("Form der Flächen", "Achte auch auf die Form der Flächen: " + options.filter((o) => FACTS[o as BodyKind].f === FACTS[r.body].f).map((o) => `${BODY_NOM[o as BodyKind]} wird begrenzt von ${BODY_HINTS[o as BodyKind]}.`).join(" "))] : []),
      wl("Passender Körper", `Zum Steckbrief passt nur: ${factLine(r.body)}. Gesucht ist **${r.body}**.`),
    ])],
  };
}

function aussagenKoerper(level: Level, rng: Rng): Draft {
  const name = pick(rng, NAMES);
  /** Ablenker: Text der Begründung, Kurzmeldung am Feld, Erklärung (warum der Satz nicht passt) */
  type Wrong = [text: string, message: string, why: string];
  type KSt = { s: string; ok: boolean; why: string; wrong: [Wrong, Wrong, Wrong]; probe: string };
  const pools: Record<Level, KSt[]> = {
    1: [
      { s: "Jeder Würfel ist ein Quader.", ok: true, why: "Ein Würfel wird von sechs Rechtecken begrenzt, denn Quadrate sind besondere Rechtecke.", probe: "Ein Quader wird von sechs Rechtecken begrenzt. Überlege: Sind die Quadrate eines Würfels auch Rechtecke?",
        wrong: [
          ["Ein Würfel hat mehr Ecken als ein Quader, deshalb ist er kein normaler Quader.", "Zähle die Ecken nach.", "Zähle bei beiden Körpern die Ecken: vorn vier, hinten vier. Haben sie wirklich verschieden viele?"],
          ["Ein Würfel hat lauter gleiche Kanten, deshalb kann er unmöglich ein Quader sein.", "Ein Quader darf gleiche Kanten haben.", "Ein Quader muss nur von sechs Rechtecken begrenzt sein. Sind alle Kanten gleich lang, sind die Rechtecke Quadrate – und die sind besondere Rechtecke."],
          ["Würfel und Quader haben verschieden viele Kanten, deshalb passt das nicht zusammen.", "Zähle die Kanten nach.", "Zähle bei beiden Körpern die Kanten: vorn vier, hinten vier und vier dazwischen. Haben sie wirklich verschieden viele?"],
        ] },
      { s: "Jeder Quader ist ein Würfel.", ok: false, why: "Bei einem Quader müssen nicht alle Kanten gleich lang sein, wie beim Karton.", probe: "Denk an einen Schuhkarton: Er ist ein Quader. Sind alle seine Kanten gleich lang?",
        wrong: [
          ["Ein Quader hat weniger Flächen als ein Würfel, deshalb sind beide zwei verschiedene Körper.", "Zähle die Flächen nach.", "Zähle bei beiden Körpern die Flächen: vorn, hinten, oben, unten, links, rechts. Haben sie wirklich verschieden viele?"],
          ["Ein Quader hat keine rechten Winkel, ein Würfel dagegen hat lauter rechte Winkel.", "Ein Quader hat rechte Winkel.", "Alle Flächen eines Quaders sind Rechtecke – und Rechtecke haben rechte Winkel. Diese Begründung ist selbst falsch."],
          ["Ein Quader hat andere Ecken als ein Würfel, deshalb ist er ein ganz anderer Körper.", "Zähle die Ecken nach.", "Beide haben acht Ecken: vorn vier und hinten vier. An der Zahl der Ecken kann man sie nicht unterscheiden."],
        ] },
      { s: "Ein Würfel hat sechs gleich große Flächen.", ok: true, why: "Alle Kanten des Würfels sind gleich lang, also sind alle sechs Quadrate gleich groß.", probe: "Beim Würfel sind alle Kanten gleich lang. Wie groß sind dann seine Quadrate?",
        wrong: [
          ["Ein Würfel hat acht Flächen, aber nur sechs davon sind gleich groß, die zwei übrigen nicht.", "Acht sind die Ecken.", "Ein Würfel hat acht Ecken, aber nur sechs Flächen: vorn, hinten, oben, unten, links, rechts."],
          ["Nur gegenüberliegende Flächen sind beim Würfel gleich groß, alle anderen unterscheiden sich.", "Beim Würfel sind alle Flächen gleich groß.", "Das gilt beim Quader. Beim Würfel sind alle Kanten gleich lang – deshalb sind sogar alle Flächen gleich groß, nicht nur die gegenüberliegenden."],
          ["Ein Würfel hat sechs Ecken, deshalb hat er auch sechs gleich große Flächen.", "Ecken und Flächen sind verschieden.", "Ein Würfel hat acht Ecken, aber sechs Flächen. Die Zahl der Ecken sagt nichts über die Größe der Flächen."],
        ] },
      { s: "Ein Quader hat immer sechs gleich große Flächen.", ok: false, why: "Nur gegenüberliegende Flächen eines Quaders sind immer gleich groß, die anderen können verschieden sein.", probe: "Denk an einen Schuhkarton: Ist der Deckel genauso groß wie die schmale Seite?",
        wrong: [
          ["Ein Quader hat nur vier Flächen, deshalb gibt es keine sechs gleich großen Flächen.", "Zähle die Flächen nach.", "Ein Quader hat vorn, hinten, oben, unten, links und rechts eine Fläche. Das sind mehr als vier."],
          ["Ein Quader hat gar keine gleich großen Flächen, weil alle Kanten verschieden lang sind.", "Gegenüberliegende Flächen sind gleich groß.", "Beim Quader sind vorn und hinten, oben und unten, links und rechts jeweils gleich groß. Diese Begründung ist selbst falsch."],
          ["Gegenüberliegende Flächen sind beim Quader verschieden groß, die anderen gleich groß.", "Gegenüberliegende Flächen sind gleich groß.", "Vorn und hinten sind beim Quader gleich groß, ebenso oben und unten sowie links und rechts. Diese Begründung ist selbst falsch."],
        ] },
      { s: "Würfel und Quader haben gleich viele Ecken und Kanten.", ok: true, why: "Beide haben 8 Ecken und 12 Kanten: vorn vier, hinten vier, dazwischen vier.", probe: "Zähle bei beiden die Ecken (vorn und hinten) und die Kanten (vorn, hinten und dazwischen).",
        wrong: [
          ["Der Würfel hat mehr Kanten, weil alle seine Kanten gleich lang sind, der Quader aber nicht.", "Zähle die Kanten nach.", "Zähle bei beiden die Kanten: vorn vier, hinten vier und vier dazwischen. Das ist bei beiden gleich, egal wie lang die Kanten sind."],
          ["Der Quader hat mehr Ecken, weil er länger als ein Würfel sein kann und mehr Platz hat.", "Zähle die Ecken nach.", "Zähle bei beiden die Ecken: vorn vier und hinten vier. Das ist bei beiden gleich, egal wie lang der Körper ist."],
          ["Nur ein Würfel hat zwölf Kanten, beim Quader sind es immer weniger als beim Würfel.", "Zähle die Kanten nach.", "Auch beim Quader gibt es vorn vier, hinten vier und vier Kanten dazwischen – zusammen zwölf."],
        ] },
      { s: "Bei einem Würfel sind alle Kanten gleich lang.", ok: true, why: "Alle Flächen sind gleich große Quadrate, also sind alle Kanten gleich lang.", probe: "Ein Würfel wird von sechs gleich großen Quadraten begrenzt. Wie lang sind dann die Kanten?",
        wrong: [
          ["Nur die Kanten vorn sind gleich lang, die anderen Kanten können länger sein.", "Das gilt für alle Kanten.", "Alle sechs Flächen des Würfels sind gleich große Quadrate. Deshalb sind nicht nur die Kanten vorn, sondern alle Kanten gleich lang."],
          ["Das gilt für jeden Quader, deshalb gilt es auch für einen Würfel.", "Beim Quader nicht.", "Denk an einen Schuhkarton: Er ist ein Quader, aber seine Kanten sind verschieden lang."],
          ["Die Kanten von Boden und Deckel sind gleich lang, die senkrechten Kanten sind kürzer.", "Alle Kanten sind gleich lang.", "Beim Würfel sind auch die senkrechten Kanten so lang wie die Kanten von Boden und Deckel, denn alle Flächen sind gleich große Quadrate."],
        ] },
      { s: "Ein Würfel hat mehr Kanten als ein Quader.", ok: false, why: "Beide haben 12 Kanten: vier vorn, vier hinten und vier dazwischen.", probe: "Zähle bei beiden die Kanten: vorn, hinten und die, die nach hinten laufen.",
        wrong: [
          ["Alle Kanten des Würfels sind gleich lang, deshalb braucht man mehr davon.", "Die Länge sagt nichts über die Zahl.", "Wie viele Kanten ein Körper hat, hängt nicht davon ab, wie lang sie sind. Zähle sie: vorn vier, hinten vier und vier dazwischen."],
          ["Ein Würfel hat mehr Flächen als ein Quader, deshalb auch mehr Kanten.", "Zähle die Flächen nach.", "Beide haben sechs Flächen: vorn, hinten, oben, unten, links und rechts. Auch die Zahl der Kanten ist bei beiden gleich."],
          ["Ein Quader hat nur acht Kanten, weil er weniger Ecken als ein Würfel hat.", "Zähle die Ecken nach.", "Beide haben acht Ecken. Kanten sind aber keine Ecken: Beide Körper haben zwölf Kanten."],
        ] },
      { s: "Ein Würfel hat acht Flächen.", ok: false, why: "Ein Würfel hat sechs Flächen: vorn, hinten, oben, unten, links und rechts.", probe: "Zähle beim Würfel die Flächen: vorn, hinten, oben, unten, links und rechts.",
        wrong: [
          ["Ein Würfel hat acht Ecken, deshalb hat er auch acht Flächen.", "Ecken und Flächen sind verschieden.", "Ein Würfel hat acht Ecken, aber nur sechs Flächen. Die Zahl der Ecken sagt nicht, wie viele Flächen es gibt."],
          ["Ein Würfel hat vier Flächen, weil man von vorn nur vier Seiten sieht.", "Auch die verdeckten Flächen zählen.", "Von vorn sieht man nur einen Teil der Flächen. Hinten, unten und links liegen weitere: zusammen sechs."],
          ["Ein Würfel hat zwölf Flächen, weil er zwölf Kanten hat.", "Kanten und Flächen sind verschieden.", "Ein Würfel hat zwölf Kanten, aber nur sechs Flächen. Die Zahl der Kanten sagt nicht, wie viele Flächen es gibt."],
        ] },
    ],
    2: [
      { s: "Jeder Körper mit 8 Ecken ist ein Würfel.", ok: false, why: "Auch ein Quader, der kein Würfel ist, hat 8 Ecken, zum Beispiel ein Schuhkarton.", probe: "Suche einen Körper mit 8 Ecken, der kein Würfel ist – zum Beispiel einen Schuhkarton.",
        wrong: [
          ["Nur ein Würfel hat genau 8 Ecken, deshalb stimmt die Aussage ganz sicher.", "Das ist kein Gegenbeispiel.", "Ein Gegenbeispiel muss ein Körper mit 8 Ecken sein, der kein Würfel ist. Dieser Satz nennt keinen – und er ist falsch, denn auch ein Quader hat 8 Ecken."],
          ["Eine Pyramide hat auch 8 Ecken und ist doch kein Würfel, das genügt als Beispiel.", "Zähle die Ecken der Pyramide.", "Eine quadratische Pyramide hat 5 Ecken: vier an der Grundfläche und die Spitze. Sie taugt nicht als Gegenbeispiel."],
          ["Ein Zylinder hat ebenfalls 8 Ecken und ist kein Würfel, das genügt als Beispiel.", "Ein Zylinder hat keine Ecken.", "Ein Zylinder hat zwei runde Kanten, aber keine Ecken. Er taugt nicht als Gegenbeispiel."],
        ] },
      { s: "Jeder Körper, der rollen kann, ist eine Kugel.", ok: false, why: "Auch ein Zylinder kann rollen, zum Beispiel eine Dose, und ist keine Kugel.", probe: "Denk an eine Konservendose: Kann sie rollen? Ist sie eine Kugel?",
        wrong: [
          ["Kugeln können gar nicht rollen, weil sie keine Kanten und keine Ecken haben.", "Kugeln rollen sehr gut.", "Eine Kugel kann in jede Richtung rollen. Diese Begründung ist selbst falsch."],
          ["Nur Würfel können rollen, weil ihre Kanten überall gleich lang sind.", "Würfel können nicht rollen.", "Ein Würfel hat nur ebene Flächen und Kanten – man kann ihn kippen, aber er rollt nicht."],
          ["Ein Quader kann auch rollen und ist trotzdem keine Kugel, das genügt schon.", "Ein Quader kippt nur.", "Ein Quader hat nur ebene Flächen. Man kann ihn kippen, aber er rollt nicht. Er taugt nicht als Gegenbeispiel."],
        ] },
      { s: "Jeder Kegel ist auch eine Kugel.", ok: false, why: "Ein Kegel hat einen Kreis und eine Spitze, eine Kugel nicht.", probe: "Vergleiche eine Eiswaffel mit einem Ball: Welche Flächen, Kanten und Spitzen haben sie?",
        wrong: [
          ["Ein Kegel hat keine gewölbte Fläche, eine Kugel dagegen schon.", "Der Kegel hat eine gewölbte Fläche.", "Der Mantel eines Kegels ist gewölbt. Diese Begründung ist selbst falsch."],
          ["Ein Kegel und eine Kugel haben gleich viele Flächen und sind gleich.", "Zähle die Flächen nach.", "Ein Kegel hat zwei Flächen (Kreis und Mantel), eine Kugel nur eine. Diese Begründung ist selbst falsch."],
          ["Beide haben eine Spitze und sind rund, deshalb ist der Kegel eine Kugel.", "Eine Kugel hat keine Spitze.", "Eine Kugel ist überall gleich rund und hat keine Spitze. Diese Begründung ist selbst falsch."],
        ] },
      { s: "Jeder Körper mit einer Spitze ist eine Pyramide.", ok: false, why: "Auch ein Kegel hat eine Spitze, zum Beispiel eine Eiswaffel, ist aber keine Pyramide.", probe: "Denk an eine Eiswaffel oder eine Schultüte: Haben sie eine Spitze? Sind sie Pyramiden?",
        wrong: [
          ["Pyramiden haben keine Spitze, sondern oben eine ebene Fläche als Deckel, wie ein Würfel.", "Pyramiden haben eine Spitze.", "Bei einer Pyramide treffen sich alle Dreiecke oben in einer Spitze. Diese Begründung ist selbst falsch."],
          ["Nur quadratische Pyramiden haben eine Spitze, dreiseitige Pyramiden haben keine.", "Auch andere Pyramiden haben eine Spitze.", "Auch bei einer dreiseitigen Pyramide treffen sich die Dreiecke oben in einer Spitze. Diese Begründung ist selbst falsch."],
          ["Ein Prisma hat eine Spitze und ist doch keine Pyramide, das genügt als Beispiel.", "Eine Spitze hat das Prisma nicht.", "Ein Prisma hat oben einen Deckel, der genauso aussieht wie der Boden. Es taugt nicht als Gegenbeispiel."],
        ] },
      { s: "Jede Pyramide hat eine Spitze.", ok: true, why: "Alle Dreiecke einer Pyramide treffen sich oben in einem Punkt, der Spitze.", probe: "Stell dir eine dreiseitige und eine quadratische Pyramide vor: Wo treffen sich die Dreiecke?",
        wrong: [
          ["Nur quadratische Pyramiden haben eine Spitze, andere Pyramiden nicht.", "Auch andere Pyramiden haben eine Spitze.", "Auch bei einer dreiseitigen Pyramide treffen sich die Dreiecke oben in einer Spitze."],
          ["Eine Pyramide hat nur Dreiecke als Flächen, deshalb hat sie eine Spitze.", "Die Grundfläche kann auch ein Viereck sein.", "Eine quadratische Pyramide hat ein Quadrat als Grundfläche – also nicht nur Dreiecke. Außerdem erklärt der Satz nicht, warum es eine Spitze gibt."],
          ["Die Spitze gibt es nur bei Körpern, die eine gewölbte Fläche haben.", "Eine Pyramide hat nur ebene Flächen.", "Die Flächen einer Pyramide sind Dreiecke und die Grundfläche, alle sind eben. Trotzdem hat sie eine Spitze."],
        ] },
      { s: "Jeder Körper, der nur von Rechtecken begrenzt wird, ist ein Quader.", ok: true, why: "Sechs Rechtecke, gegenüberliegende gleich groß – das ist ein Quader (auch der Würfel).", probe: "Welche Grundkörper werden nur von Rechtecken (auch Quadraten) begrenzt?",
        wrong: [
          ["Auch ein dreiseitiges Prisma wird nur von Rechtecken begrenzt, es zählt also dazu.", "Dreiecke sind keine Rechtecke.", "Ein dreiseitiges Prisma hat zwei Dreiecke als Flächen – es wird also nicht nur von Rechtecken begrenzt."],
          ["Ein Würfel hat keine Rechtecke, sondern nur Quadrate als Flächen, gehört also nicht dazu.", "Quadrate sind besondere Rechtecke.", "Ein Quadrat hat vier rechte Winkel – es ist ein besonderes Rechteck. Der Würfel wird also von Rechtecken begrenzt."],
          ["Auch eine Pyramide wird nur von Rechtecken begrenzt, wenn sie flach genug ist.", "Eine Pyramide hat Dreiecke.", "Die Seitenflächen einer Pyramide sind Dreiecke, egal wie flach sie ist. Sie wird also nicht nur von Rechtecken begrenzt."],
        ] },
      { s: "Jedes Prisma hat zwei gleiche, gegenüberliegende Flächen.", ok: true, why: "Grund- und Deckfläche eines Prismas sind gleich groß und liegen sich gegenüber.", probe: "Denk an ein dreiseitiges und ein sechsseitiges Prisma: Wie sehen Boden und Deckel aus?",
        wrong: [
          ["Ein Prisma hat oben eine Spitze, deshalb gibt es keine zwei gleichen Flächen.", "Eine Spitze hat die Pyramide.", "Ein Prisma hat keine Spitze – oben liegt ein Deckel, der genauso aussieht wie der Boden."],
          ["Ein Prisma besteht nur aus Dreiecken, die alle verschieden groß sind.", "Die Seitenflächen sind Rechtecke.", "Die Seitenflächen eines Prismas sind Rechtecke. Nur beim dreiseitigen Prisma sind Boden und Deckel Dreiecke."],
          ["Boden und Deckel eines Prismas sind immer Rechtecke und verschieden groß.", "Boden und Deckel sind gleich.", "Boden und Deckel eines Prismas sind gleich groß und haben dieselbe Form – zum Beispiel Dreiecke oder Sechsecke."],
        ] },
    ],
    3: [
      { s: "Wenn ein Körper rollen kann, hat er keine Kanten.", ok: false, why: "Gegenbeispiel: Zylinder – er kann rollen und hat zwei Kanten.", probe: "Denk an eine Dose: Sie kann rollen. Hat sie Kanten?",
        wrong: [
          ["Gegenbeispiel: Würfel – er kann rollen und hat viele Kanten.", "Ein Würfel rollt nicht.", "Ein Würfel kann nur kippen, nicht rollen. Er taugt deshalb nicht als Gegenbeispiel."],
          ["Gegenbeispiel: Kugel – sie kann rollen und hat eine Kante.", "Eine Kugel hat keine Kante.", "Eine Kugel hat nur eine Fläche und keine Kante. Sie taugt deshalb nicht als Gegenbeispiel."],
          ["Gegenbeispiel: Pyramide – sie kann rollen und hat viele Kanten.", "Eine Pyramide rollt nicht.", "Eine Pyramide steht auf einer ebenen Grundfläche und kippt nur. Sie taugt deshalb nicht als Gegenbeispiel."],
        ] },
      { s: "Ein Körper ohne Ecken hat auch keine Kanten.", ok: false, why: "Gegenbeispiel: Zylinder – er hat keine Ecken, aber zwei Kanten.", probe: "Suche einen Körper ohne Ecken und prüfe, ob er Kanten hat. Denk an eine Dose.",
        wrong: [
          ["Gegenbeispiel: Quader – er hat keine Ecken, aber viele Kanten.", "Ein Quader hat 8 Ecken.", "Ein Quader hat vorn vier und hinten vier Ecken. Er taugt nicht als Gegenbeispiel."],
          ["Gegenbeispiel: Kugel – sie hat keine Ecken, aber viele Kanten.", "Eine Kugel hat keine Kante.", "Eine Kugel hat nur eine Fläche und damit keine Kante. Sie taugt nicht als Gegenbeispiel."],
          ["Gegenbeispiel: Pyramide – sie hat keine Ecken, aber viele Kanten.", "Eine Pyramide hat Ecken.", "Eine Pyramide hat eine Spitze und Ecken an der Grundfläche. Sie taugt nicht als Gegenbeispiel."],
        ] },
      { s: "Ein Körper mit einer gewölbten Fläche hat keine Kanten.", ok: false, why: "Gegenbeispiel: Kegel – er hat eine gewölbte Fläche und eine Kante.", probe: "Denk an eine Eiswaffel: Sie hat eine gewölbte Fläche. Hat sie auch eine Kante?",
        wrong: [
          ["Gegenbeispiel: Pyramide – sie hat eine gewölbte Fläche und viele Kanten.", "Eine Pyramide hat nur ebene Flächen.", "Die Flächen einer Pyramide sind Dreiecke und die Grundfläche – alle eben. Sie taugt nicht als Gegenbeispiel."],
          ["Gegenbeispiel: Kugel – sie hat eine gewölbte Fläche und zwei Kanten.", "Eine Kugel hat keine Kante.", "Eine Kugel hat nur eine Fläche und keine Kante. Sie taugt nicht als Gegenbeispiel."],
          ["Gegenbeispiel: Würfel – er hat eine gewölbte Fläche und viele Kanten.", "Ein Würfel hat nur ebene Flächen.", "Alle Flächen eines Würfels sind ebene Quadrate. Er taugt nicht als Gegenbeispiel."],
        ] },
      { s: "Körper, die nur ebene Flächen haben, können nicht rollen.", ok: true, why: "Man kann sie nur kippen, denn sie liegen immer auf einer ebenen Fläche.", probe: "Versuche in Gedanken, einen Würfel oder eine Pyramide rollen zu lassen. Was passiert?",
        wrong: [
          ["Ein Würfel rollt genauso gut wie eine Kugel, wenn man ihn anstößt.", "Ein Würfel kippt nur.", "Ein Würfel liegt immer auf einer ebenen Fläche. Man kann ihn über eine Kante kippen, aber er rollt nicht wie eine Kugel."],
          ["Nur Körper mit Ecken können rollen, deshalb rollt auch der Würfel.", "Ecken verhindern das Rollen.", "Eine Kugel hat keine Ecken und rollt trotzdem am besten. Diese Begründung ist selbst falsch."],
          ["Glatte ebene Flächen sorgen dafür, dass ein Körper besonders gut rollt.", "Ebene Flächen verhindern das Rollen.", "Auf einer ebenen Fläche liegt ein Körper auf und kippt höchstens über eine Kante. Zum Rollen braucht er eine gewölbte Fläche."],
        ] },
      { s: "Von unseren Grundkörpern hat nur die Kugel genau eine Fläche.", ok: true, why: "Von den Grundkörpern hat nur die Kugel eine einzige, gewölbte Fläche.", probe: "Zähle bei allen Grundkörpern die Flächen. Welcher hat nur eine?",
        wrong: [
          ["Auch der Kegel hat nur eine Fläche, weil er nur eine Spitze hat.", "Der Kegel hat zwei Flächen.", "Ein Kegel hat einen ebenen Kreis und eine gewölbte Fläche – also zwei Flächen."],
          ["Ein Zylinder hat nur eine Fläche, weil sein Mantel durchgehend ist.", "Der Zylinder hat drei Flächen.", "Ein Zylinder hat zwei Kreise und eine gewölbte Fläche – also drei Flächen."],
          ["Ein Würfel hat nur eine Fläche, weil alle Seiten gleich groß sind.", "Der Würfel hat sechs Flächen.", "Ein Würfel hat vorn, hinten, oben, unten, links und rechts je eine Fläche – auch wenn alle gleich groß sind."],
        ] },
      { s: "Jeder Körper mit Kanten hat auch Ecken.", ok: false, why: "Gegenbeispiel: Zylinder – er hat zwei Kanten, aber keine Ecken.", probe: "Denk an eine Dose: Sie hat zwei runde Kanten. Hat sie auch Ecken?",
        wrong: [
          ["Gegenbeispiel: Würfel – er hat viele Kanten, aber keine Ecken.", "Ein Würfel hat 8 Ecken.", "Ein Würfel hat vorn vier und hinten vier Ecken. Er taugt nicht als Gegenbeispiel."],
          ["Gegenbeispiel: Pyramide – sie hat Ecken, aber keine Kanten.", "Eine Pyramide hat Kanten.", "Eine Pyramide hat Kanten an der Grundfläche und zur Spitze. Sie taugt nicht als Gegenbeispiel."],
          ["Gegenbeispiel: Prisma – es hat viele Kanten, aber keine Ecken.", "Ein Prisma hat Ecken.", "Ein Prisma hat an Boden und Deckel Ecken, dort stoßen Kanten zusammen. Es taugt nicht als Gegenbeispiel."],
        ] },
      { s: "Ein Körper, der rollen kann, hat mindestens eine gewölbte Fläche.", ok: true, why: "Rollen kann ein Körper nur auf einer gewölbten Fläche.", probe: "Welche Körper können rollen? Auf welcher Fläche rollen sie?",
        wrong: [
          ["Ein Quader kann auch rollen, wenn man ihn schräg anstößt.", "Ein Quader kippt nur.", "Ein Quader hat nur ebene Flächen. Man kann ihn kippen, aber er rollt nicht."],
          ["Rollen hat nichts mit den Flächen zu tun, es kommt nur aufs Gewicht an.", "Gerollt wird auf einer Fläche.", "Ein Körper rollt auf einer seiner Flächen. Ist sie eben, kippt er nur – ist sie gewölbt, kann er rollen."],
          ["Jeder Körper mit Ecken rollt, sobald man ihm genug Schwung gibt.", "Ecken verhindern das Rollen.", "Mit Ecken oder ebenen Flächen kippt ein Körper nur. Zum Rollen braucht er eine gewölbte Fläche."],
        ] },
    ],
  };
  const st = pick(rng, pools[level]);
  return {
    intro: [text(`${name} sagt: „${st.s}“`)],
    steps: [
      withWorked(step(`Hat ${name} recht?`, [text(`${name} hat `, selM(["recht", "nicht recht"], st.ok ? 0 : 1, [[st.ok ? "nicht recht" : "recht", st.ok ? "Prüfe die Aussage noch einmal." : "Suche ein Gegenbeispiel.", `${st.probe} Gilt die Aussage für jeden passenden Körper – ohne Ausnahme?`]]), ".")], `Geh die Grundkörper durch: Findest du einen, für den „${st.s.replace(/\.$/, "")}“ nicht gilt?`, st.ok ? "Die Aussage stimmt." : "Die Aussage stimmt nicht."), [
        wl("Gegenbeispiel suchen", "Eine Aussage über „jeden“ Körper stimmt nur, wenn es kein einziges Gegenbeispiel gibt. Geh die Grundkörper durch."),
        wl("Beispiel prüfen", st.probe),
        wl("Urteil festhalten", `${st.ok ? "Du findest kein Gegenbeispiel" : "Es gibt ein Gegenbeispiel"} → ${name} hat **${st.ok ? "recht" : "nicht recht"}**.`),
      ]),
      withWorked(step(st.ok ? "Welche Begründung passt?" : "Welche Begründung bzw. welches Gegenbeispiel passt?", [withOpt(choice(rng, st.why, st.wrong.map((w) => w[0])), st.wrong.map((w) => [w[0], w[1], w[2]] as OptWhy))], `Welche Begründung passt zu „${st.s.replace(/\.$/, "")}“? Prüfe, ob ihr Grund oder Gegenbeispiel stimmt.`, st.why), [
        wl("Begründung gesucht", st.ok ? "Die Begründung muss erklären, warum die Aussage immer gilt." : "Die Begründung muss ein echtes Gegenbeispiel nennen – einen Körper, für den die Aussage nicht gilt."),
        wl("Beispiel prüfen", st.probe),
        wl("Begründung wählen", `Passend ist: **${st.why}**`),
      ]),
    ],
  };
}

interface Composite { parts: BodyPart[]; kinds: BodyKind[]; name: string }

function composite(rng: Rng, level: Level): Composite {
  const r = between(rng, 1.1, 1.4);
  const a = between(rng, 3, 3.8), b = between(rng, 2.4, 3);
  const twoPart: (() => Composite)[] = [
    () => ({ name: "Haus", parts: [{ kind: "Quader", dims: { a, b, c: between(rng, 2, 2.6) } }, { kind: "dreiseitiges Prisma", dims: { a, b, c: between(rng, 1.4, 2) } }], kinds: ["Quader", "dreiseitiges Prisma"] }),
    () => ({ name: "Turm", parts: [{ kind: "Zylinder", dims: { r, h: between(rng, 2.6, 3.4) } }, { kind: "Kegel", dims: { r, h: between(rng, 1.8, 2.4) } }], kinds: ["Zylinder", "Kegel"] }),
    () => { const s = between(rng, 2.6, 3.2); return { name: "Turm", parts: [{ kind: "Quader", dims: { a: s, b: s, c: between(rng, 2.6, 3.4) } }, { kind: "quadratische Pyramide", dims: { a: s, h: between(rng, 1.8, 2.6) } }], kinds: ["Quader", "quadratische Pyramide"] }; },
    () => ({ name: "Säule", parts: [{ kind: "Zylinder", dims: { r, h: between(rng, 2.6, 3.2) } }, { kind: "Kugel", dims: { r: r * 0.9 } }], kinds: ["Zylinder", "Kugel"] }),
    () => ({ name: "Sockel", parts: [{ kind: "Quader", dims: { a, b: a, c: between(rng, 1.2, 1.8) } }, { kind: "Zylinder", dims: { r: r * 0.9, h: between(rng, 2, 2.8) } }], kinds: ["Quader", "Zylinder"] }),
  ];
  if (level === 1) return pick(rng, twoPart)();
  const threePart: (() => Composite)[] = [
    () => ({ name: "Leuchtturm", parts: [{ kind: "Quader", dims: { a, b: a, c: between(rng, 1.2, 1.6) } }, { kind: "Zylinder", dims: { r, h: between(rng, 2.2, 2.8) } }, { kind: "Kegel", dims: { r, h: between(rng, 1.6, 2.2) } }], kinds: ["Quader", "Zylinder", "Kegel"] }),
    () => ({ name: "Turm", parts: [{ kind: "Zylinder", dims: { r: r * 1.3, h: between(rng, 1.6, 2.2) } }, { kind: "Zylinder", dims: { r: r * 0.8, h: between(rng, 1.8, 2.4) } }, { kind: "Kegel", dims: { r: r * 0.8, h: between(rng, 1.4, 2) } }], kinds: ["Zylinder", "Kegel"] }),
    () => { const s = between(rng, 2.4, 3); return { name: "Turm", parts: [{ kind: "Quader", dims: { a: s * 1.35, b: s * 1.35, c: between(rng, 1.2, 1.6) } }, { kind: "Quader", dims: { a: s, b: s, c: between(rng, 2, 2.6) } }, { kind: "quadratische Pyramide", dims: { a: s, h: between(rng, 1.6, 2.2) } }], kinds: ["Quader", "quadratische Pyramide"] }; },
    () => ({ name: "Denkmal", parts: [{ kind: "Quader", dims: { a, b: a, c: between(rng, 1.2, 1.6) } }, { kind: "Zylinder", dims: { r, h: between(rng, 2.2, 2.8) } }, { kind: "Kugel", dims: { r: r * 0.95 } }], kinds: ["Quader", "Zylinder", "Kugel"] }),
    () => ({ name: "Rakete", parts: [{ kind: "Zylinder", dims: { r, h: between(rng, 1, 1.4) } }, { kind: "Zylinder", dims: { r: r * 0.75, h: between(rng, 2.4, 3) } }, { kind: "Kegel", dims: { r: r * 0.75, h: between(rng, 1.6, 2.2) } }], kinds: ["Zylinder", "Kegel"] }),
  ];
  // Stufe 2: drei oder vier Teile (die Zahl der Teile wechselt)
  const fourPart: (() => Composite)[] = [
    () => { const s = between(rng, 2.2, 2.7); return { name: "Turm", parts: [{ kind: "Quader", dims: { a: s * 1.5, b: s * 1.5, c: between(rng, 1, 1.3) } }, { kind: "Quader", dims: { a: s * 1.15, b: s * 1.15, c: between(rng, 1.3, 1.7) } }, { kind: "Zylinder", dims: { r: s * 0.32, h: between(rng, 1.4, 1.8) } }, { kind: "Kegel", dims: { r: s * 0.32, h: between(rng, 1.3, 1.8) } }], kinds: ["Quader", "Zylinder", "Kegel"] }; },
    () => { const s = between(rng, 2.2, 2.7); return { name: "Denkmal", parts: [{ kind: "Quader", dims: { a: s * 1.5, b: s * 1.5, c: between(rng, 1, 1.3) } }, { kind: "Quader", dims: { a: s, b: s, c: between(rng, 1.4, 1.9) } }, { kind: "Zylinder", dims: { r: s * 0.3, h: between(rng, 1.2, 1.6) } }, { kind: "Kugel", dims: { r: s * 0.32 } }], kinds: ["Quader", "Zylinder", "Kugel"] }; },
    () => { const s = between(rng, 2.2, 2.7); return { name: "Stufenturm", parts: [{ kind: "Quader", dims: { a: s * 1.6, b: s * 1.6, c: between(rng, 0.9, 1.2) } }, { kind: "Quader", dims: { a: s * 1.25, b: s * 1.25, c: between(rng, 1.1, 1.5) } }, { kind: "Quader", dims: { a: s * 0.9, b: s * 0.9, c: between(rng, 1.3, 1.7) } }, { kind: "quadratische Pyramide", dims: { a: s * 0.9, h: between(rng, 1.3, 1.8) } }], kinds: ["Quader", "quadratische Pyramide"] }; },
  ];
  return pick(rng, [...threePart, ...fourPart])();
}

/**
 * Zusammengesetzten Körper so lange neu wählen, bis der Figuren-Lint das Schrägbild nicht mehr als entartet meldet
 * (zwei Kanten an einer Ecke fast in einer Flucht bzw. übereinander).
 */
function lintFreeComposite(rng: Rng, level: Level): Composite {
  let last: Composite | null = null;
  for (let attempt = 0; attempt < 80; attempt++) {
    const comp = composite(rng, level);
    last = comp;
    const node = bodyFigure(comp.parts, 1.35);
    if (node.t !== "figure") return comp;
    const bad = (width: number) => figureLint(node, width).some((issue) => issue.startsWith("Schrägbild"));
    if (!bad(560) && !bad(340)) return comp;
  }
  return last!;
}

/** plane = Schnittebene [Punkt, Normalenvektor] am Körper aus BODY3D (Mitte der Grundfläche im Ursprung, x₃ nach oben, vorn = −x₂) */
const CUTS: { body: BodyKind; cut: string; shape: string; probe: string; plane: [Vec3, Vec3] }[] = [
  { body: "Zylinder", cut: "senkrecht von oben nach unten durch die Mitte", shape: "Rechteck", probe: "Der Schnitt geht oben quer durch den Kreis und unten quer durch den Kreis – das sind zwei gerade Linien. Links und rechts läuft er senkrecht am Mantel entlang.", plane: [[0, 0, 1.2], [0, 1, 0]] },
  { body: "Zylinder", cut: "waagerecht in halber Höhe", shape: "Kreis", probe: "Ein waagerechter Schnitt liegt parallel zum Boden. Die Schnittfläche sieht deshalb genauso aus wie der Boden.", plane: [[0, 0, 1.2], [0, 0, 1]] },
  { body: "Kegel", cut: "senkrecht von der Spitze aus durch die Mitte", shape: "Dreieck", probe: "Der Schnitt geht unten quer durch den Kreis und von dort an beiden Seiten gerade hinauf zur Spitze.", plane: [[0, 0, 0], [0, 1, 0]] },
  { body: "Kugel", cut: "genau durch den Mittelpunkt", shape: "Kreis", probe: "Eine Kugel ist nach allen Seiten rund. Egal, wie du durch die Mitte schneidest – der Rand der Schnittfläche ist überall gleich weit vom Mittelpunkt entfernt.", plane: [[0, 0, 0], [0, 1, 0]] },
  { body: "Würfel", cut: "parallel zu einer Seitenfläche durch die Mitte", shape: "Quadrat", probe: "Der Schnitt liegt parallel zu einer Fläche des Würfels. Die Schnittfläche sieht deshalb genauso aus wie diese Fläche.", plane: [[0, 0, 1], [0, 1, 0]] },
  { body: "Würfel", cut: "schräg durch zwei gegenüberliegende Kanten (die obere vordere und die untere hintere Kante)", shape: "Rechteck", probe: "Zwei Seiten der Schnittfläche sind Würfelkanten. Die beiden anderen laufen schräg über zwei Seitenflächen – sie sind länger als eine Kante. Alle Winkel sind rechte Winkel.", plane: [[0, -1, 2], [0, 1, 1]] },
  { body: "Quader", cut: "waagerecht in halber Höhe", shape: "Rechteck", probe: "Ein waagerechter Schnitt liegt parallel zum Boden. Die Schnittfläche sieht deshalb genauso aus wie der Boden des Quaders.", plane: [[0, 0, 1], [0, 0, 1]] },
  { body: "quadratische Pyramide", cut: "senkrecht von der Spitze aus, parallel zu einer Grundkante", shape: "Dreieck", probe: "Der Schnitt geht unten gerade quer durch das Quadrat und von dort an beiden Seiten gerade hinauf zur Spitze.", plane: [[0, 0, 0], [0, 1, 0]] },
  { body: "dreiseitiges Prisma", cut: "parallel zu den dreieckigen Flächen durch die Mitte", shape: "Dreieck", probe: "Der Schnitt liegt parallel zu den beiden dreieckigen Flächen. Die Schnittfläche sieht deshalb genauso aus wie diese.", plane: [[0, 0, 0], [0, 1, 0]] },
  { body: "dreiseitiges Prisma", cut: "senkrecht durch die obere Kante und die Mitte der Grundfläche, der Länge nach", shape: "Rechteck", probe: "Der Schnitt läuft der Länge nach durch das Prisma: oben entlang der Kante, unten gerade über die Grundfläche. An den beiden Enden verläuft er senkrecht – es entstehen vier rechte Winkel.", plane: [[0, 0, 0], [1, 0, 0]] },
  { body: "sechsseitiges Prisma", cut: "parallel zu den Sechsecken durch die Mitte", shape: "Sechseck", probe: "Der Schnitt liegt parallel zu Boden und Deckel. Die Schnittfläche sieht deshalb genauso aus wie diese.", plane: [[0, 0, 1.2], [0, 0, 1]] },
];

const SHAPE_WHY: Record<string, string> = {
  Kreis: "Ein Kreis hat einen runden Rand ohne Ecken.",
  Rechteck: "Ein Rechteck hat vier gerade Seiten und vier rechte Winkel.",
  Quadrat: "Ein Quadrat hat vier gleich lange Seiten und vier rechte Winkel.",
  Dreieck: "Ein Dreieck hat drei gerade Seiten und drei Ecken.",
  Sechseck: "Ein Sechseck hat sechs Ecken.",
};

function zusammengesetzt(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const c = pick(rng, CUTS);
    const shapes = ["Kreis", "Rechteck", "Quadrat", "Dreieck", "Sechseck"];
    const ms: OptWhy[] = shapes.filter((sh) => sh !== c.shape).map((sh): OptWhy => [sh, sh === "Quadrat" && c.shape === "Rechteck" ? "Sind wirklich alle Seiten gleich lang?" : `Die Schnittfläche ist kein${sh === "Kreis" || sh === "Sechseck" ? "" : ""} ${sh}.`,
      `${SHAPE_WHY[sh]} Stell dir den Schnitt ${c.cut} genau vor und fahre in Gedanken den Rand der Schnittfläche ab: Ist er gerade oder rund, und wie viele Ecken hat er?`]);
    const planeRevealing = c.shape === "Rechteck" || c.shape === "Quadrat";
    return {
      context: "schnitt: " + c.body,
      // Körper 3D mit gestrichelter Schnittebene; die Schnittfläche selbst bleibt leer (section: false) – sie ist die gesuchte Form.
      // Ist die Antwort ein Rechteck oder Quadrat, fiele der Rand der Ebene mit dem Rand der Schnittfläche zusammen: dann nur der Körper.
      intro: [keyLike(body3d(c.body, planeRevealing ? undefined : [{ p: c.plane[0], n: c.plane[1], section: false }]), bodyFigure([{ kind: c.body, dims: bodyDims(rng, c.body) }])), text(`${c.body === "Kugel" ? "Eine Kugel" : c.body.includes("Pyramide") ? "Eine " + c.body : "Ein " + c.body} wird ${c.cut} in zwei gleich große Teile geschnitten.`)],
      steps: [withWorked(step("Welche Form hat die Schnittfläche?", [withOpt({ t: "choice", options: shapes, answer: [shapes.indexOf(c.shape)] }, ms)], "Stell dir den Schnitt durch den Körper vor: Wie sieht der Rand der frischen Fläche aus?", `Die Schnittfläche ist ein ${c.shape}.`), [
        wl("Schnitt vorstellen", "Stell dir vor, du schneidest mit einem Messer durch den Körper und schaust auf die frische Schnittfläche."),
        wl("Schnitt untersuchen", c.probe),
        wl("Form der Schnittfläche", `Die Schnittfläche ist ein **${c.shape}**.`, [body3d(c.body, [{ p: c.plane[0], n: c.plane[1] }])]),
      ])],
    };
  }
  const comp = lintFreeComposite(rng, level);
  const opts = ["Würfel", "Quader", "dreiseitiges Prisma", "quadratische Pyramide", "Zylinder", "Kegel", "Kugel"];
  const intro = [bodyFigure(comp.parts, 1.35)];
  const order = comp.parts.map((p, i) => `${i === 0 ? "unten" : i === comp.parts.length - 1 ? "oben" : "in der Mitte"} ${BODY_NOM[p.kind].replace(/^E/, "e")}`);
  const kindWhy = (o: string): [string, string] => {
    const b = o as BodyKind;
    if (b === "Würfel" && comp.kinds.includes("Quader")) return ["Sind wirklich alle Kanten gleich lang?", "Ein Würfel hat lauter gleich lange Kanten. Schau dir den eckigen Teil genau an: Ist er so hoch wie breit und tief – oder flacher bzw. höher?"];
    if (b === "Quader" && comp.kinds.includes("Würfel")) return ["Das ist ein Würfel – genauer.", "Der eckige Teil hat lauter gleich lange Kanten."];
    return [`Im Körper steckt kein${BODY_NOM[b].startsWith("Eine") ? "e" : ""} ${o}.`, `${BODY_NOM[b]} wird begrenzt von ${BODY_HINTS[b]}. Geh die Teile des Körpers von unten nach oben durch: Hat einer genau diese Flächen?${b === "Kegel" || b === "quadratische Pyramide" ? " Achte besonders auf die Spitze: Ist sie rund oder eckig?" : ""}`];
  };
  const pick1 = withWorked(step(
    "Aus welchen Grundkörpern ist der Körper zusammengesetzt? Wähle alle aus.",
    [withMissing(withOptFn(multiChoice(rng, comp.kinds, opts), kindWhy), (o) => [`Im Körper steckt auch ${BODY_NOM[o as BodyKind].replace(/^E/, "e")}.`, `Geh die Teile von unten nach oben durch. ${BODY_NOM[o as BodyKind]} wird begrenzt von ${BODY_HINTS[o as BodyKind]} – so ein Teil ist auch dabei.`])],
    "Zerlege den Körper an den Stellen, wo sich die Form ändert: Welche Grundkörper erkennst du?",
    `${comp.name}: ` + comp.parts.map((p) => p.kind).join(" + "),
  ), [
    wl("Körper zerlegen", "Zerlege den Körper in Gedanken von unten nach oben und benenne jeden Teil an seinen Flächen."),
    wl("Teile benennen", `${comp.name}: ${order.join(", ")}.`),
    wl("Grundkörper nennen", `Die Grundkörper sind: **${comp.kinds.join("**, **")}**.`),
  ]);
  if (level === 1) return { intro, steps: [pick1] };
  const nParts = comp.parts.length;
  const partsRetry = "Beginne unten: Welche Form hat der unterste Teil? Wo ändert sich die Form nach oben?";
  return {
    intro,
    steps: [
      withWorked({ ...step("Aus wie vielen Teilkörpern besteht der Körper?", [text("Teilkörper: ", num(nParts, { mistakes: [
        mk(comp.kinds.length, "Manche Grundkörper kommen mehrmals vor. Zähle jeden Teil einzeln.", "Du hast die verschiedenen Arten gezählt. Gefragt ist aber, aus wie vielen Teilen der Körper besteht – ein Grundkörper, der zweimal vorkommt, zählt zweimal."),
        mk(nParts - 1, "Teile übersehen?", "Zähle noch einmal von unten nach oben: Wo endet ein Teil und beginnt der nächste? Dort ist eine Kante rundherum."),
        mk(nParts + 1, "Zu viele Teile gezählt?", "Zähle noch einmal von unten nach oben. Ein Teil hört dort auf, wo sich die Form ändert – nicht an jeder Linie."),
      ] }))], "Wo ändert sich die Form? Zähle von unten nach oben jedes Stück bis zur nächsten Änderung.", `${comp.parts.length} Teile: ${comp.parts.map((p) => p.kind).join(", ")}.`), hintRetry: partsRetry }, [
        wl("Von unten nach oben", "Zähle von unten nach oben. Wo sich die Form ändert, beginnt ein neuer Teil."),
        wl("Teile benennen", `${order.join(", ")}.`),
        wl("Teile zählen", `Das sind **${nParts} Teilkörper**.`),
      ]),
      pick1,
    ],
  };
}

// ===========================================================================
// 3.5 Körpernetze

const NET_UNIT = 2;

function netSub(cells: Cell[], label: string, marks?: (string | null)[], size = NET_UNIT): Sub {
  const d = cellsItems(cells, size, marks);
  return { items: d.items, w: d.w, h: d.h, label };
}

/** Markierung für Lösungswege: gegenüberliegende Flächen bekommen dieselbe Zahl (1, 2, 3); bei Nicht-Netzen „×“ für doppelt belegte Seiten */
function oppositeMarks(normals: V3[]): (string | null)[] {
  const marks: (string | null)[] = normals.map(() => null);
  let k = 0;
  normals.forEach((nv, i) => {
    if (marks[i]) return;
    const dup = normals.findIndex((m, j) => j !== i && key3(m) === key3(nv));
    if (dup >= 0) { marks[i] = "×"; marks[dup] = "×"; return; }
    const o = normals.findIndex((m) => key3(m) === key3(neg3(nv)));
    if (o >= 0 && !marks[o]) { k++; marks[i] = String(k); marks[o] = String(k); }
  });
  return marks;
}


/** Warum eine Figur aus sechs Quadraten kein Würfelnetz ist */
function nonNetWhy(cells: Cell[], letter: string): [string, string] {
  const set = new Set(cells.map((c) => c.join(",")));
  const block = cells.some(([x, y]) => set.has(`${x + 1},${y}`) && set.has(`${x},${y + 1}`) && set.has(`${x + 1},${y + 1}`));
  const longRow = cells.some(([x, y]) => [1, 2, 3, 4].every((d) => set.has(`${x + d},${y}`)) || [1, 2, 3, 4].every((d) => set.has(`${x},${y + d}`)));
  if (block) return [`In Figur ${letter} bilden vier Quadrate ein großes Quadrat.`, `In Figur ${letter} liegen vier Quadrate zu einem großen Quadrat zusammen. Um eine Würfelecke passen aber nur drei Quadrate. Beim Falten liegen deshalb zwei Quadrate übereinander, und eine Würfelseite bleibt offen.`];
  if (longRow) return [`Figur ${letter} hat fünf Quadrate in einer Reihe.`, `Rollt man eine Reihe aus Quadraten um den Würfel herum, ist man nach vier Quadraten wieder am Anfang. Das fünfte Quadrat in derselben Reihe landet auf dem ersten.`];
  return [`Bei Figur ${letter} landen zwei Quadrate auf derselben Seite.`, `Wähle bei Figur ${letter} ein Quadrat als Boden und klappe die anderen in Gedanken nacheinander hoch. Zwei Quadrate landen auf derselben Würfelseite – dafür bleibt eine andere Seite offen.`];
}

function wuerfelnetzErkennen(level: Level, rng: Rng): Draft {
  const total = level === 3 ? 6 : 4;
  const nNets = level === 1 ? 2 : level === 2 ? randInt(rng, 1, 3) : randInt(rng, 2, 4);
  const obvious = NON_NETS.filter((c) => !TRICKY_NON_NETS.includes(c));
  const nets = sample(rng, CUBE_NETS, nNets).map((c) => ({ cells: randomOrientation(rng, c), ok: true }));
  const non = sample(rng, level === 1 ? obvious : TRICKY_NON_NETS, total - nNets).map((c) => ({ cells: randomOrientation(rng, c), ok: false }));
  const all = shuffle(rng, [...nets, ...non]);
  const letters = LETTERS_ABC.concat(["F"]).slice(0, total);
  const a = arrange(all.map((x, i) => netSub(x.cells, letters[i])), level === 3 ? 3 : 2, 2);
  const correct = letters.filter((_, i) => all[i].ok);
  const marked = arrange(all.map((x, i) => netSub(x.cells, letters[i], oppositeMarks(foldTreeNormals(cellsToFaces(x.cells))))), level === 3 ? 3 : 2, 2);
  return {
    intro: [fig(a.width, a.height, a.items, false)],
    steps: [withWorked(step(
      "Welche Figuren sind Würfelnetze? Wähle alle aus.",
      [withMissing(withOptFn(multiChoice(rng, correct, letters), (o) => nonNetWhy(all[letters.indexOf(o)].cells, o)), (o) => [`Auch Figur ${o} ist ein Würfelnetz.`, `Nicht nur das Kreuz ist ein Würfelnetz – es gibt elf verschiedene. Falte Figur ${o} in Gedanken: Wähle ein Quadrat als Boden und klappe die anderen der Reihe nach hoch. Landet jedes Quadrat auf einer anderen Seite, ist es ein Würfelnetz.`])],
      `Nimm in Figur ${letters[0]} ein Quadrat als Boden und klappe die anderen hoch. Landen zwei auf derselben Seite?`,
      `Würfelnetze: ${correct.join(", ")}. Bei den anderen Figuren liegen beim Falten zwei Quadrate übereinander, dafür bleibt eine Seite offen.`,
    ), [
      wl("Sechs Quadrate", "Ein Würfelnetz besteht aus sechs Quadraten. Beim Falten muss jedes Quadrat auf einer anderen Würfelseite landen."),
      wl("Gedanklich falten", "Wähle in jeder Figur ein Quadrat als Boden und klappe die anderen in Gedanken hoch. In einem Würfelnetz findest du drei Paare gegenüberliegender Flächen (hier 1–1, 2–2, 3–3). Wo zwei Quadrate auf derselben Seite landen, steht ×.", [fig(marked.width, marked.height, marked.items, false)]),
      wl("Figuren prüfen", all.map((x, i) => `${letters[i]}: ${x.ok ? "Würfelnetz" : "kein Netz"}`).join(" · ") + "."),
      wl("Würfelnetze wählen", `Würfelnetze sind: **${correct.join("**, **")}**.`),
    ])],
  };
}

type Dims = [number, number, number];

function boxDims(rng: Rng, similar = false, max = 4): Dims {
  for (;;) {
    const d: Dims = [randInt(rng, 1, max), randInt(rng, 1, max), randInt(rng, 2, max)];
    if (d.filter((v) => v === 1).length > 1) continue;
    if (!similar && d[0] === d[1] && d[1] === d[2]) continue;
    return shuffle(rng, d) as Dims;
  }
}

function validBoxNet(rng: Rng, dims: Dims, cellsPool: Cell[][] = CUBE_NETS): NetFace[] {
  for (;;) {
    const f = boxNetFromCells(randomOrientation(rng, pick(rng, cellsPool)), dims);
    if (f && foldNet(f).verdict === "ok") return f;
  }
}

/** Fehlerhaftes Netz einer bestimmten Art aus einem gültigen Netz (null, wenn es so nicht klappt) */
function brokenNet(rng: Rng, dims: Dims, kind: "size" | "count" | "overlap", big = false): NetFace[] | null {
  if (kind === "overlap") {
    const f = boxNetFromCells(randomOrientation(rng, pick(rng, TRICKY_NON_NETS)), dims);
    return f && foldNet(f).verdict === "overlap" ? f : null;
  }
  const base = validBoxNet(rng, dims);
  const leaves = netLeaves(base);
  const leaf = pick(rng, leaves);
  if (kind === "count") {
    const f = base.filter((_, i) => i !== leaf.index);
    return foldNet(f).verdict === "count" ? f : null;
  }
  const f = base.map((x) => ({ ...x }));
  const L = f[leaf.index];
  const delta = big ? pick(rng, [2, -2, L.w, L.h]) : pick(rng, [1, -1]);
  // Richtung vom Nachbarn zum Blatt: Blatt liegt rechts (+x), links (−x), unten (+y) oder oben (−y)
  if (leaf.dir === "+x" || leaf.dir === "-x") {
    const w = L.w + delta;
    if (w < 1 || w > 6) return null;
    if (leaf.dir === "-x") L.x += L.w - w;
    L.w = w;
  } else {
    const h = L.h + delta;
    if (h < 1 || h > 6) return null;
    if (leaf.dir === "-y") L.y += L.h - h;
    L.h = h;
  }
  const minX = Math.min(...f.map((x) => x.x)), minY = Math.min(...f.map((x) => x.y));
  const g = f.map((x) => ({ ...x, x: x.x - minX, y: x.y - minY }));
  return foldNet(g).verdict === "size" ? g : null;
}

function brokenNetSure(rng: Rng, dims: Dims, kind: "size" | "count" | "overlap", big = false): NetFace[] {
  for (let i = 0; i < 200; i++) {
    const f = brokenNet(rng, dims, kind, big);
    if (f) return f;
  }
  throw new Error("brokenNet " + kind);
}

/** Spaltenzahl so, dass die Zeichnung nicht zu breit wird */
const autoCols = (subs: Sub[], maxW = 30, gap = 2) => {
  for (let cols = subs.length; cols > 1; cols--) {
    const rows = Math.ceil(subs.length / cols);
    const widths = Array.from({ length: cols }, (_, c) => Math.max(...Array.from({ length: rows }, (_, r) => subs[r * cols + c]?.w ?? 0)));
    if (widths.reduce((x, y) => x + y, 0) + gap * (cols - 1) <= maxW) return cols;
  }
  return 1;
};
const facesSub = (faces: NetFace[], label: string): Sub => { const d = facesItems(faces); return { items: d.items, w: d.w, h: d.h, label }; };

const ERROR_TEXT: Record<"size" | "count" | "overlap", string> = {
  size: "Eine Fläche ist zu groß oder zu klein.",
  count: "Eine Fläche fehlt.",
  overlap: "Zwei Flächen liegen beim Falten übereinander.",
};

const ERROR_WHY: Record<"size" | "count" | "overlap", (l: string) => [string, string]> = {
  size: (l) => [`In Figur ${l} ist eine Fläche zu groß oder zu klein.`, `Vergleiche in Figur ${l} die Kanten, die beim Falten aufeinandertreffen. Bei einer Fläche passen sie nicht zusammen: Sie ist länger oder kürzer als ihr Nachbar. Außerdem müssen gegenüberliegende Flächen gleich groß sein.`],
  count: (l) => [`Zähle die Rechtecke in Figur ${l}.`, `Ein Quader hat sechs Flächen: vorn, hinten, oben, unten, links und rechts. Zähle die Rechtecke in Figur ${l} – reicht das für alle sechs Seiten?`],
  overlap: (l) => [`In Figur ${l} liegen beim Falten zwei Flächen übereinander.`, `Wähle in Figur ${l} eine Fläche als Boden und klappe die anderen in Gedanken hoch. Zwei Flächen landen auf derselben Seite des Quaders – dafür bleibt eine andere Seite offen.`],
};

/** Quadernetz mit Markierung gegenüberliegender Flächen (1–1, 2–2, 3–3) */
function markedFacesSub(faces: NetFace[], label: string): Sub {
  const d = facesItems(faces, oppositeMarks(foldNet(faces).normals));
  return { items: d.items, w: d.w, h: d.h, label };
}

function quadernetzErkennen(level: Level, rng: Rng): Draft {
  const dims = boxDims(rng, false, 3);
  if (level === 3) {
    const kinds = shuffle(rng, ["size", "count", "overlap"] as const);
    const nets = kinds.map((k) => brokenNetSure(rng, dims, k));
    const subsE = nets.map((f, i) => facesSub(f, LETTERS_ABC[i]));
    const a = arrange(subsE, autoCols(subsE), 2);
    const right = [ERROR_TEXT.size, ERROR_TEXT.count, ERROR_TEXT.overlap, "Das Netz ist richtig."];
    const checkWhy: Record<string, (l: string) => string> = {
      [ERROR_TEXT.size]: (l) => `Vergleiche in Figur ${l} die Kanten, die beim Falten aufeinandertreffen: Sind sie alle gleich lang? Dann ist die Größe nicht der Fehler.`,
      [ERROR_TEXT.count]: (l) => `Zähle die Rechtecke in Figur ${l}: Sind es sechs? Dann fehlt keine Fläche.`,
      [ERROR_TEXT.overlap]: (l) => `Falte Figur ${l} in Gedanken: Landen wirklich zwei Flächen auf derselben Seite? Wenn nicht, ist das nicht der Fehler.`,
      "Das Netz ist richtig.": (l) => `Jede Figur hat genau einen Fehler – auch Figur ${l}. Zähle die Flächen, vergleiche die Kanten und falte in Gedanken.`,
    };
    const ms: [number, number, string, string][] = [];
    kinds.forEach((k, i) => right.forEach((r, j) => { if (r !== ERROR_TEXT[k]) ms.push([i, j, `Das ist nicht der Fehler von Figur ${LETTERS_ABC[i]}.`, checkWhy[r](LETTERS_ABC[i])]); }));
    return {
      intro: [text("Diese Figuren sollten Quadernetze werden. Jede hat genau einen Fehler."), fig(a.width, a.height, a.items)],
      steps: [withWorked(step(
        "Welcher Fehler steckt in welcher Figur? Ordne zu.",
        [withMatch({ t: "match", left: ["A", "B", "C"], right, answer: kinds.map((k) => right.indexOf(ERROR_TEXT[k])) }, ms)],
        "Prüfe bei Figur A zuerst die Zahl der Rechtecke, dann die Kantenlängen. Falte zum Schluss in Gedanken.",
        kinds.map((k, i) => `${LETTERS_ABC[i]}: ${ERROR_TEXT[k]}`).join(" · "),
      ), [
        wl("Drei Prüfungen", "Prüfe jede Figur in drei Schritten: Sind es sechs Rechtecke? Passen die Kanten, die beim Falten aufeinandertreffen? Landet beim Falten jede Fläche auf einer eigenen Seite?"),
        ...kinds.map((k, i) => wl("Figuren prüfen", `Figur ${LETTERS_ABC[i]}: ${k === "count" ? `nur ${nets[i].length} Rechtecke – **eine Fläche fehlt**.` : k === "size" ? "sechs Rechtecke, aber an einer Stelle sind die Kanten verschieden lang – **eine Fläche ist zu groß oder zu klein**." : "sechs Rechtecke mit passenden Kanten, aber beim Falten landen zwei auf derselben Seite – **zwei Flächen liegen übereinander**."}`)),
      ])],
    };
  }
  const n = level === 1 ? 3 : 4;
  const nValid = level === 1 ? 1 : randInt(rng, 1, 2);
  const valid = Array.from({ length: nValid }, () => ({ f: level === 1 ? validBoxNet(rng, dims, [CROSS_NET]) : validBoxNet(rng, dims), ok: true, why: "", kind: null as null | "size" | "count" | "overlap" }));
  const wrongKinds = level === 1 ? shuffle(rng, ["count", "size"] as const) : shuffle(rng, ["size", "count", "overlap", pick(rng, ["size", "overlap"] as const)] as const).slice(0, n - nValid);
  const wrong = wrongKinds.map((k) => ({ f: brokenNetSure(rng, dims, k, level === 1), ok: false, why: ERROR_TEXT[k], kind: k as null | "size" | "count" | "overlap" }));
  const all = shuffle(rng, [...valid, ...wrong]);
  const letters = LETTERS_ABC.slice(0, n);
  const subsN = all.map((x, i) => facesSub(x.f, letters[i]));
  const a = arrange(subsN, autoCols(subsN), 2);
  const correct = letters.filter((_, i) => all[i].ok);
  const expl = `Quadernetz: ${correct.join(", ")}. ` + all.map((x, i) => (x.ok ? "" : `${letters[i]}: ${x.why}`)).filter(Boolean).join(" · ");
  const content: Content = withMissing(level === 1 ? { t: "choice", options: letters, answer: [letters.indexOf(correct[0])] } : multiChoice(rng, correct, letters), (o) => [`Auch Figur ${o} ist ein Quadernetz.`, `Prüfe Figur ${o} in drei Schritten: Sind es sechs Rechtecke? Passen die Kanten, die beim Falten aufeinandertreffen? Sind gegenüberliegende Flächen gleich groß? Ein Quadernetz muss nicht wie ein Kreuz aussehen.`]);
  const validSubs = all.map((x, i) => (x.ok ? markedFacesSub(x.f, letters[i]) : null)).filter((x): x is Sub => !!x);
  const va = arrange(validSubs, autoCols(validSubs), 2);
  return {
    intro: [fig(a.width, a.height, a.items)],
    steps: [withWorked(step(
      level === 1 ? "Welche Figur ist ein Quadernetz?" : "Welche Figuren sind Quadernetze? Wähle alle aus.",
      [withOptFn(content, (o) => { const x = all[letters.indexOf(o)]; return x.kind ? ERROR_WHY[x.kind](o) : null; })],
      `Beginne mit Figur ${letters[0]}: Hat sie sechs Rechtecke, und passen die Kanten beim Falten?`,
      expl,
    ), [
      wl("Drei Prüfungen", "Prüfe jede Figur: Sind es sechs Rechtecke? Passen die Kanten, die beim Falten aufeinandertreffen? Sind gegenüberliegende Flächen gleich groß?"),
      ...all.map((x, i) => wl("Figuren prüfen", `Figur ${letters[i]}: ${x.ok ? "alles passt – **Quadernetz**" : x.why}`)),
      wl("Gegenüberliegende Flächen", `Im Quadernetz sind gegenüberliegende Flächen gleich groß (gleiche Zahl):`, [fig(va.width, va.height, va.items)]),
    ])],
  };
}

const dimsText = (d: Dims) => `${d[0]} cm × ${d[1]} cm × ${d[2]} cm`;
const sameBox = (a: Dims, b: Dims) => [...a].sort().join() === [...b].sort().join();

const NET_DESC: Record<OtherNet, string> = {
  Würfel: "sechs gleich großen Quadraten", Quader: "sechs Rechtecken", "dreiseitiges Prisma": "drei Rechtecken nebeneinander und zwei Dreiecken", "sechsseitiges Prisma": "sechs Rechtecken nebeneinander und zwei Sechsecken",
  "quadratische Pyramide": "einem Quadrat mit vier Dreiecken außen herum", "dreiseitige Pyramide": "vier Dreiecken", Zylinder: "einem Rechteck und zwei Kreisen", Kegel: "einem Kreisausschnitt (wie ein Tortenstück) und einem Kreis",
};
const NET_GEN: Record<string, string> = {
  Würfel: "eines Würfels", Quader: "eines Quaders", "dreiseitiges Prisma": "eines dreiseitigen Prismas", "sechsseitiges Prisma": "eines sechsseitigen Prismas",
  "quadratische Pyramide": "einer quadratischen Pyramide", "dreiseitige Pyramide": "einer dreiseitigen Pyramide", Zylinder: "eines Zylinders", Kegel: "eines Kegels", Kugel: "einer Kugel",
};

function quaderZuordnen(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const kinds = sample(rng, ["Würfel", "dreiseitiges Prisma", "sechsseitiges Prisma", "quadratische Pyramide", "dreiseitige Pyramide", "Zylinder", "Kegel"] as OtherNet[], 4);
    const subs = kinds.map((k, i) => { const d = otherNet(k, rng); return { items: d.items, w: d.w, h: d.h, label: LETTERS_ABC[i] }; });
    const a = arrange(subs, 2, 2);
    const right = shuffle(rng, [...kinds, pick(rng, ["Quader", "Kugel", "Würfel", "Zylinder", "Kegel"].filter((x) => !kinds.includes(x as OtherNet)))]);
    const ms: [number, number, string, string][] = [];
    kinds.forEach((_, i) => right.forEach((r, j) => {
      if (r === kinds[i]) return;
      ms.push([i, j, `Netz ${LETTERS_ABC[i]} gehört nicht zu ${r === "Kugel" ? "einer Kugel" : NET_GEN[r].replace(/^eines/, "einem").replace(/^einer/, "einer").replace(/s$/, "").replace(/Prismas$/, "Prisma")}.`,
        r === "Kugel" ? "Eine Kugel hat kein Netz – ihre gewölbte Fläche lässt sich nicht flach ausbreiten. Schau, welche Flächen Netz " + LETTERS_ABC[i] + " hat." : `Das Netz ${NET_GEN[r]} besteht aus ${NET_DESC[r as OtherNet]}. Vergleiche mit Netz ${LETTERS_ABC[i]}: Welche Formen haben seine Flächen, und wie viele sind es?`]);
    }));
    return {
      intro: [fig(a.width, a.height, a.items, false)],
      steps: [withWorked(step(
        "Zu welchem Körper gehört das Netz? Ordne zu.",
        [withMatch({ t: "match", left: ["A", "B", "C", "D"], right, answer: kinds.map((k) => right.indexOf(k)) }, ms)],
        "Vergleiche bei einem Netz die Form der Flächen mit den Körpern: Welcher hat genau diese Flächen?",
        kinds.map((k, i) => `${LETTERS_ABC[i]}: ${k}`).join(" · "),
      ), [
        wl("Flächen betrachten", "Schau bei jedem Netz, welche Formen die Flächen haben und wie viele es sind. Boden und Deckel verraten den Körper."),
        ...kinds.map((k, i) => wl("Netze benennen", `Netz ${LETTERS_ABC[i]} besteht aus ${NET_DESC[k]} → **${k}**.`)),
      ])],
    };
  }
  let boxes: Dims[] = [];
  while (boxes.length < 3) {
    const d = level === 2 && boxes.length ? (() => { const b = [...boxes[0]] as Dims; const i = randInt(rng, 0, 2); b[i] = Math.max(1, Math.min(4, b[i] + pick(rng, [1, -1]))); return b; })() : boxDims(rng);
    if (boxes.some((b) => sameBox(b, d))) continue;
    if (level === 1 && boxes.some((b) => b.reduce((s, v, i) => s + Math.abs(v - [...d].sort()[i]), 0) < 2 && false)) continue;
    boxes.push(d);
  }
  if (level === 1) {
    // deutlich verschieden: die sortierten Maße unterscheiden sich in mindestens zwei Stellen
    const srt = boxes.map((b) => [...b].sort((x, y) => x - y));
    const differs = (x: number[], y: number[]) => x.filter((v, i) => v !== y[i]).length >= 2;
    if (!(differs(srt[0], srt[1]) && differs(srt[0], srt[2]) && differs(srt[1], srt[2]))) return quaderZuordnen(level, rng);
  }
  const nets = boxes.map((d) => validBoxNet(rng, shuffle(rng, d) as Dims));
  const order = shuffle(rng, [0, 1, 2]);
  const subsQ = order.map((bi, k) => facesSub(nets[bi], LETTERS_ABC[k]));
  const a = arrange(subsQ, autoCols(subsQ), 2);
  const right = boxes.map((d, i) => `Quader ${i + 1}: ${dimsText(d)}`);
  const lengthsOf = (bi: number) => [...new Set(nets[bi].flatMap((f) => [f.w, f.h]))].sort((x, y) => x - y);
  const ms: [number, number, string, string][] = [];
  order.forEach((bi, k) => boxes.forEach((d, j) => {
    if (j === bi) return;
    ms.push([k, j, `Netz ${LETTERS_ABC[k]} passt nicht zu Quader ${j + 1}.`, `Miss in Netz ${LETTERS_ABC[k]} alle Kanten der Rechtecke in Kästchen. Quader ${j + 1} hat die Kanten ${dimsText(d).replace(/ × /g, ", ")}. Kommen genau diese Längen im Netz vor – nicht mehr und nicht weniger?`]);
  }));
  return {
    intro: [text("Die Netze sind verkleinert gezeichnet: 1 Kästchen entspricht 1 cm."), fig(a.width, a.height, a.items)],
    steps: [withWorked(step(
      "Welches Netz gehört zu welchem Quader? Ordne zu.",
      [withMatch({ t: "match", left: ["Netz A", "Netz B", "Netz C"], right, answer: order.map((bi) => bi) }, ms)],
      "Miss bei Netz A die Seiten der Rechtecke in Kästchen und sortiere die Längen. Wie viele verschiedene bleiben?",
      order.map((bi, k) => `Netz ${LETTERS_ABC[k]} → Quader ${bi + 1} (${dimsText(boxes[bi])})`).join(" · "),
    ), [
      wl("Kantenlängen messen", "Ein Quader hat drei Kantenlängen. Jede davon kommt im Netz als Seite von Rechtecken vor. Miss die Seiten der Rechtecke in Kästchen (1 Kästchen = 1 cm)."),
      ...order.map((bi, k) => wl("Netze zuordnen", `Netz ${LETTERS_ABC[k]}: Seitenlängen ${lengthsOf(bi).join(" cm, ")} cm → **Quader ${bi + 1}** (${dimsText(boxes[bi])}).`)),
    ])],
  };
}

function netzErgaenzen(level: Level, rng: Rng): Draft {
  if (level === 2) {
    for (let attempt = 0; attempt < 300; attempt++) {
      const dims = boxDims(rng);
      const full = validBoxNet(rng, dims);
      const leaf = pick(rng, netLeaves(full));
      const partial = full.filter((_, i) => i !== leaf.index);
      const missing = full[leaf.index];
      // Kandidaten: bündig an freie Seiten gesetzte Rechtecke
      const cands: NetFace[] = [];
      const lens = [...new Set([...dims, 1, 2, 3, 4])];
      for (const f of partial) {
        for (const side of ["+x", "-x", "+y", "-y"] as const) {
          for (const d of lens) {
            const c: NetFace = side === "+x" ? { x: f.x + f.w, y: f.y, w: d, h: f.h } : side === "-x" ? { x: f.x - d, y: f.y, w: d, h: f.h } : side === "+y" ? { x: f.x, y: f.y + f.h, w: f.w, h: d } : { x: f.x, y: f.y - d, w: f.w, h: d };
            cands.push(c);
          }
        }
      }
      const verdict = (c: NetFace) => foldNet([...partial, c]).verdict;
      const same = (a: NetFace, b: NetFace) => a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h;
      const okC = cands.filter((c) => verdict(c) === "ok");
      if (!okC.length) continue;
      const correct = okC.find((c) => same(c, missing)) ?? pick(rng, okC);
      const bad = shuffle(rng, cands.filter((c) => ["size", "overlap"].includes(verdict(c))));
      const touches = (a: NetFace, b: NetFace) => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) >= 0 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) >= 0;
      const chosen: NetFace[] = [correct];
      // bevorzugt: gleiche Stelle, falsche Größe · gleiche Größe, falsche Stelle
      const pref = [...bad.filter((c) => c.w * c.h === correct.w * correct.h), ...bad.filter((c) => c.w * c.h !== correct.w * correct.h)];
      for (const c of pref) {
        if (chosen.length >= 3) break;
        if (chosen.some((o) => touches(o, c))) continue;
        chosen.push(c);
      }
      if (chosen.length < 3) continue;
      const order = shuffle(rng, chosen);
      const items: FigureItem[] = facesItems(partial).items;
      const labels: string[] = [];
      order.forEach((c, k) => { items.push(...dashedRect(c.x, c.y, c.w, c.h), txt([c.x + c.w / 2, c.y + c.h / 2], LETTERS_ABC[k])); labels.push(LETTERS_ABC[k]); });
      const all = order.flatMap((c) => [[c.x, c.y], [c.x + c.w, c.y + c.h]] as Pt[]).concat(partial.flatMap((f) => [[f.x, f.y], [f.x + f.w, f.y + f.h]] as Pt[]));
      const b = bbox(all);
      const shifted = items.map((i) => shiftItemSimple(i, 1 - b.minX, 1 - b.minY));
      const right = LETTERS_ABC[order.indexOf(correct)];
      const ms: OptWhy[] = order.map((c, k): OptWhy | null => {
        if (c === correct) return null;
        const v = verdict(c);
        return v === "size"
          ? [LETTERS_ABC[k], `Rechteck ${LETTERS_ABC[k]} hat die falsche Größe.`, `Beim Falten stößt Rechteck ${LETTERS_ABC[k]} an Kanten, die anders lang sind als seine eigenen Seiten. Die fehlende Fläche muss genauso groß sein wie die Fläche, die ihr gegenüberliegt.`]
          : [LETTERS_ABC[k], `Rechteck ${LETTERS_ABC[k]} landet auf einer belegten Seite.`, `Klappe Rechteck ${LETTERS_ABC[k]} in Gedanken hoch: Es landet auf einer Seite des Quaders, die schon eine Fläche hat. Die offene Seite bliebe offen.`];
      }).filter((x): x is OptWhy => !!x);
      const solvedItems = [...facesItems([...partial, correct], oppositeMarks(foldNet([...partial, correct]).normals)).items].map((i) => shiftItemSimple(i, 1 - b.minX, 1 - b.minY));
      return {
        intro: [text(`Aus dem Netz soll ein Quader mit den Kantenlängen ${dims.join(" cm, ")} cm werden (1 Kästchen entspricht 1 cm). Eine Fläche fehlt noch.`), fig(b.maxX - b.minX + 2, b.maxY - b.minY + 2, shifted)],
        steps: [withWorked(step(
          "Welches gestrichelte Rechteck ergänzt das Netz zu einem Quadernetz?",
          [withOpt({ t: "choice", options: labels, answer: [labels.indexOf(right)] }, ms)],
          "Welche Fläche hat noch kein Gegenstück? Suche das gestrichelte Rechteck mit derselben Größe, das beim Falten die offene Seite schließt.",
          `Rechteck ${right} passt: Es ist so groß wie die gegenüberliegende Fläche und schließt beim Falten die offene Seite.`,
        ), [
          wl("Gegenüberliegende Flächen", "Im Quader liegen sich immer zwei gleich große Flächen gegenüber. Im Netz fehlt eine Fläche – eine Fläche hat also noch kein Gegenstück."),
          wl("Größe der fehlenden Fläche", `Die fehlende Fläche muss ${correct.w} cm × ${correct.h} cm groß sein (so groß wie ihr Gegenstück) und beim Falten genau an die offene Seite klappen.`),
          wl("Rechteck wählen", `Das passt nur bei **Rechteck ${right}**. Mit ihm hat jede Fläche ihr Gegenstück (gleiche Zahl):`, [fig(b.maxX - b.minX + 2, b.maxY - b.minY + 2, solvedItems)]),
        ])],
      };
    }
    throw new Error("netzErgaenzen L2");
  }
  for (let attempt = 0; attempt < 500; attempt++) {
    const cells = randomOrientation(rng, pick(rng, CUBE_NETS));
    const rm = pick(rng, netLeaves(cellsToFaces(cells)).map((l) => l.index));
    const partial = cells.filter((_, i) => i !== rm);
    const has = new Set(partial.map((c) => c.join(",")));
    const free = new Map<string, Cell>();
    for (const [x, y] of partial) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const c: Cell = [x + dx, y + dy]; if (!has.has(c.join(","))) free.set(c.join(","), c); }
    const cand = [...free.values()];
    const ok = cand.filter((c) => isCubeNet([...partial, c]));
    const bad = shuffle(rng, cand.filter((c) => !isCubeNet([...partial, c])));
    let chosen: Cell[];
    let correct: Cell[];
    if (level === 1) {
      const right = ok.find((c) => c[0] === cells[rm][0] && c[1] === cells[rm][1]) ?? ok[0];
      if (!right || bad.length < 3) continue;
      correct = [right];
      chosen = shuffle(rng, [right, ...bad.slice(0, 3)]);
    } else {
      if (ok.length < 2 || bad.length < 2) continue;
      correct = ok.slice(0, Math.min(ok.length, 3));
      chosen = shuffle(rng, [...correct, ...bad.slice(0, 5 - correct.length)]);
    }
    const all = [...partial, ...chosen];
    const minX = Math.min(...all.map((c) => c[0])), minY = Math.min(...all.map((c) => c[1]));
    const S = NET_UNIT;
    const items: FigureItem[] = partial.map(([x, y]) => poly(rectPoly((x - minX) * S + 1, (y - minY) * S + 1, S, S), { fill: true }));
    const labels: string[] = [];
    chosen.forEach(([x, y], k) => {
      const X = (x - minX) * S + 1, Y = (y - minY) * S + 1;
      items.push(...dashedRect(X, Y, S, S), txt([X + S / 2, Y + S / 2], LETTERS_ABC[k]));
      labels.push(LETTERS_ABC[k]);
    });
    const W = (Math.max(...all.map((c) => c[0])) - minX + 1) * S + 2, H = (Math.max(...all.map((c) => c[1])) - minY + 1) * S + 2;
    const right = correct.map((c) => LETTERS_ABC[chosen.indexOf(c)]);
    // Lösungsweg: gegenüberliegende Paare im vollständigen Netz; das Quadrat ohne Partner zeigt die offene Seite
    const fullNet = [...partial, correct[0]];
    const opp = opposites(fullNet);
    const lonely = opp[partial.length];
    const markPartial: (string | null)[] = partial.map(() => null);
    let kk = 0;
    partial.forEach((_, i) => { if (markPartial[i] || i === lonely) return; const j = opp[i]; if (j < partial.length) { kk++; markPartial[i] = String(kk); markPartial[j] = String(kk); } });
    markPartial[lonely] = "?";
    const showItems: FigureItem[] = partial.map(([x, y]) => poly(rectPoly((x - minX) * S + 1, (y - minY) * S + 1, S, S), { fill: true }));
    partial.forEach(([x, y], i) => { if (markPartial[i]) showItems.push(txt([(x - minX) * S + 1 + S / 2, (y - minY) * S + 1 + S / 2], markPartial[i]!)); });
    for (const c of correct) showItems.push(poly(rectPoly((c[0] - minX) * S + 1, (c[1] - minY) * S + 1, S, S), { fill: "coral" }), txt([(c[0] - minX) * S + 1 + S / 2, (c[1] - minY) * S + 1 + S / 2], "?"));
    const ms: OptWhy[] = chosen.filter((c) => !correct.includes(c)).map((c): OptWhy => {
      const l = LETTERS_ABC[chosen.indexOf(c)];
      const f = foldNet(cellsToFaces([...partial, c]));
      const set = new Set([...partial, c].map((q) => q.join(",")));
      const block = [...partial, c].some(([x, y]) => set.has(`${x + 1},${y}`) && set.has(`${x},${y + 1}`) && set.has(`${x + 1},${y + 1}`));
      void f;
      return [l, `An Stelle ${l} entsteht kein Würfelnetz.`, block
        ? `Mit dem Quadrat an Stelle ${l} bilden vier Quadrate ein großes Quadrat. Um eine Würfelecke passen aber nur drei Quadrate – zwei würden beim Falten übereinanderliegen.`
        : `Klappe in Gedanken: Das Quadrat an Stelle ${l} landet auf einer Würfelseite, die schon belegt ist. Die offene Seite bliebe offen.`];
    });
    return {
      intro: [text("Bei diesem Würfelnetz fehlt noch ein Quadrat."), fig(W, H, items, false)],
      steps: [withWorked(step(
        level === 1 ? "An welcher Stelle musst du das Quadrat ergänzen, damit ein Würfelnetz entsteht?" : "An welchen Stellen könnte das fehlende Quadrat liegen? Wähle alle Stellen aus, an denen ein Würfelnetz entsteht.",
        [withMissing(withOpt(level === 1 ? { t: "choice", options: labels, answer: [labels.indexOf(right[0])] } : multiChoice(rng, right, labels), ms), (o) => [`Auch an Stelle ${o} entsteht ein Würfelnetz.`, `Klappe das Quadrat an Stelle ${o} in Gedanken hoch: Es landet genau auf der offenen Seite – dem Quadrat gegenüber, das noch kein Gegenüber hat. Oft gibt es mehrere passende Stellen.`])],
        "Welche Würfelseite hat noch kein Gegenüber? Falte die gestrichelten Quadrate in Gedanken hoch und sieh, welches dort landet.",
        `${right.length === 1 ? "Richtig ist" : "Richtig sind"} ${right.join(", ")}. An den anderen Stellen läge das Quadrat beim Falten auf einer schon belegten Seite.`,
      ), [
        wl("Gerade Reihe", "Suche im Netz die gegenüberliegenden Flächen: In einer geraden Reihe aus drei Quadraten liegen das erste und das dritte gegenüber."),
        wl("Fehlendes Gegenüber", `Zwei Paare sind schon vollständig (hier ${kk === 2 ? "1–1 und 2–2" : "gleiche Zahlen"}). Ein Quadrat (?) hat noch kein Gegenüber – dort ist die offene Seite. Das fehlende Quadrat muss ihm gegenüberliegen.`),
        wl("Stellen bestimmen", `Beim Falten landet das Quadrat genau dort nur an ${right.length === 1 ? "der Stelle" : "den Stellen"} **${right.join("**, **")}**.`, [fig(W, H, showItems, false)]),
      ])],
    };
  }
  throw new Error("netzErgaenzen");
}

function kantenZusammenstoss(level: Level, rng: Rng): Draft {
  const S = 3;
  for (let attempt = 0; attempt < 300; attempt++) {
    const cells = randomOrientation(rng, level === 1 ? CROSS_NET : pick(rng, CUBE_NETS));
    const geo = cubeNetGeometry(cells);
    const base: FigureItem[] = cells.map(([x, y]) => poly(rectPoly(x * S + 1, y * S + 1, S, S), { fill: true }));
    const P = (p: Pt): Pt => [p[0] * S + 1, p[1] * S + 1];
    const maxX = Math.max(...cells.map((c) => c[0])) + 1, maxY = Math.max(...cells.map((c) => c[1])) + 1;
    const W = maxX * S + 2, H = maxY * S + 2;
    if (level === 1) {
      const partnerOf = (e: NetEdge) => geo.edges.find((o) => o !== e && o.edge3 === e.edge3)!;
      const pool = geo.edges.filter((e) => { const p = partnerOf(e); return [e.a, e.b].some((v) => eqPt(v, p.a) || eqPt(v, p.b)); });
      const e = pick(rng, pool);
      const partner = partnerOf(e);
      const others = sample(rng, geo.edges.filter((o) => o !== e && o !== partner), 3);
      const cand = shuffle(rng, [partner, ...others]);
      const items = [...base, seg(P(e.a), P(e.b), { color: "accent" }), txt(add(mul(add(P(e.a), P(e.b)), 0.5), mul(e.out, 0.55)), "x")];
      const labels: string[] = [];
      cand.forEach((c, k) => {
        const m = mul(add(P(c.a), P(c.b)), 0.5);
        items.push(txt(add(m, mul(c.out, 0.55)), LOWER[k]));
        labels.push(LOWER[k]);
      });
      const touching = [partner.a, partner.b].some((v) => eqPt(v, e.a) || eqPt(v, e.b));
      const ms: OptWhy[] = cand.filter((c) => c !== partner).map((c): OptWhy => {
        const l = LOWER[cand.indexOf(c)];
        const shares = [c.a, c.b].some((v) => eqPt(v, e.a) || eqPt(v, e.b));
        return [`Kante ${l}`, shares ? `Kante ${l} berührt x nur an einer Ecke.` : `Kante ${l} trifft auf eine andere Kante.`, shares
          ? `Kante ${l} stößt im Netz an die Kante x an. Beim Falten bilden die beiden aber eine Würfelecke – sie klappen nicht aufeinander. Aufeinander treffen zwei Kanten, zwischen denen eine Lücke im Netz ist.`
          : `Falte in Gedanken: Kante ${l} trifft beim Zusammenklappen auf eine andere Kante, nicht auf x. Klappe das Quadrat mit der Kante x hoch und schau, welche freie Kante zu ihm hinklappt.`];
      });
      const showItems = [...base, seg(P(e.a), P(e.b), { color: "coral" }), seg(P(partner.a), P(partner.b), { color: "coral" }), txt(add(mul(add(P(e.a), P(e.b)), 0.5), mul(e.out, 0.55)), "x"), txt(add(mul(add(P(partner.a), P(partner.b)), 0.5), mul(partner.out, 0.55)), labels[cand.indexOf(partner)])];
      return {
        intro: [text("Aus dem Netz wird ein Würfel gefaltet."), fig(W, H, items, false)],
        steps: [withWorked(step(
          "Welche Kante trifft beim Falten auf die Kante x?",
          [withOpt({ t: "choice", options: labels.map((l) => `Kante ${l}`), answer: [cand.indexOf(partner)] }, ms)],
          level === 1 ? "Klappe das Quadrat mit der Kante x hoch: Welche Kante kommt ihm an der Innenecke entgegen?" : "Falte in Gedanken Schritt für Schritt. Nimm das Quadrat mit der Kante x als Seitenwand.",
          `Kante ${labels[cand.indexOf(partner)]} trifft beim Falten auf die Kante x.`,
        ), [
          wl("Innenecke", "Beim Falten klappen zwei freie Kanten aufeinander, wenn sie an einer Innenecke des Netzes zusammenstoßen – dort, wo zwischen zwei Quadraten eine Lücke ist."),
          wl("Kanten falten", touching ? "Die Kante x liegt an so einer Innenecke. Wenn du die beiden Quadrate hochklappst, schließt sich die Lücke: Die Kante auf der anderen Seite der Ecke landet genau auf x." : "Die Kante x liegt nicht direkt an einer Innenecke. Falte schrittweise: Klappe erst die Kanten an den Innenecken zusammen. Dadurch entstehen neue Innenecken – so lange, bis x ihren Partner findet."),
          wl("Kante nennen", `Also trifft **Kante ${labels[cand.indexOf(partner)]}** auf die Kante x.`, [fig(W, H, showItems, false)]),
        ])],
      };
    }
    if (level === 2) {
      const partnerOf = (e: NetEdge) => geo.edges.find((o) => o !== e && o.edge3 === e.edge3)!;
      const sharesV = (a: NetEdge, b: NetEdge) => [a.a, a.b].some((v) => eqPt(v, b.a) || eqPt(v, b.b));
      let queries: NetEdge[] | null = null;
      for (let attempt2 = 0; attempt2 < 200 && !queries; attempt2++) {
        const chosen: NetEdge[] = [];
        const used = new Set<NetEdge>();
        for (const e of shuffle(rng, geo.edges)) {
          if (chosen.length === 3) break;
          const p = partnerOf(e);
          if (used.has(e) || used.has(p)) continue;
          if (chosen.some((q) => sharesV(q, e) || sharesV(q, p) || sharesV(partnerOf(q), e) || sharesV(partnerOf(q), p))) continue;
          chosen.push(e);
          used.add(e);
          used.add(p);
        }
        if (chosen.length === 3) queries = chosen;
      }
      if (!queries) continue;
      const partners = queries.map(partnerOf);
      const rest = geo.edges.filter((o) => !queries.includes(o) && !partners.includes(o) && !queries.some((q) => sharesV(q, o)) && !partners.some((p) => sharesV(p, o)));
      if (rest.length < 2) continue;
      const distractors = sample(rng, rest, 2);
      const cands = shuffle(rng, [...partners, ...distractors]);
      const qLetters = ["x", "y", "z"];
      const cLetters = LOWER.slice(0, cands.length);
      const items = [...base];
      queries.forEach((e, i) => items.push(seg(P(e.a), P(e.b), { color: "accent" }), txt(add(mul(add(P(e.a), P(e.b)), 0.5), mul(e.out, 0.55)), qLetters[i])));
      cands.forEach((c, k) => items.push(txt(add(mul(add(P(c.a), P(c.b)), 0.5), mul(c.out, 0.55)), cLetters[k])));
      const left = qLetters.map((q) => `Kante ${q}`);
      const right = cLetters.map((l) => `Kante ${l}`);
      const answer = partners.map((p) => cands.indexOf(p));
      const ms: [number, number, string, string][] = [];
      queries.forEach((q, i) => cands.forEach((c, j) => {
        if (c === partners[i]) return;
        const touches = sharesV(q, c);
        ms.push([i, j, touches ? `Kante ${cLetters[j]} berührt Kante ${qLetters[i]} nur an einer Ecke.` : `Kante ${cLetters[j]} trifft auf eine andere Kante.`, touches
          ? `Kante ${cLetters[j]} stößt im Netz an die Kante ${qLetters[i]} an. Beim Falten bilden die beiden aber eine Würfelecke – sie klappen nicht aufeinander. Aufeinander treffen zwei Kanten, zwischen denen eine Lücke im Netz ist.`
          : `Falte in Gedanken: Kante ${cLetters[j]} trifft beim Zusammenklappen auf eine andere Kante, nicht auf ${qLetters[i]}. Klappe das Quadrat mit der Kante ${qLetters[i]} hoch und schau, welche freie Kante zu ihm hinklappt.`]);
      }));
      const showItems = [...base, ...queries.map((e) => seg(P(e.a), P(e.b), { color: "coral" })), ...partners.map((p) => seg(P(p.a), P(p.b), { color: "coral" }))];
      return {
        intro: [text("Aus dem Netz wird ein Würfel gefaltet. Drei Kanten sind mit x, y und z bezeichnet."), fig(W, H, items, false)],
        steps: [withWorked(step(
          "Ordne jeder Kante x, y und z die Kante zu, auf die sie beim Falten trifft.",
          [withMatch({ t: "match", left, right, answer }, ms)],
          "Welche Kanten klappen beim Falten an einer Innenecke zusammen? Zwischen ihnen liegt im Netz eine Lücke.",
          queries.map((_, i) => `Kante ${qLetters[i]} → Kante ${cLetters[cands.indexOf(partners[i])]}`).join(" · "),
        ), [
          wl("Innenecke", "Beim Falten klappen zwei freie Kanten aufeinander, wenn sie an einer Innenecke des Netzes zusammenstoßen – dort, wo zwischen zwei Quadraten eine Lücke ist."),
          ...queries.map((_, i) => wl("Kante falten", `Kante ${qLetters[i]}: Klappe die Quadrate an der zugehörigen Innenecke zusammen – sie trifft auf **Kante ${cLetters[cands.indexOf(partners[i])]}**.`)),
          wl("Partner nennen", `Also: ${queries.map((_, i) => `**${qLetters[i]} → ${cLetters[cands.indexOf(partners[i])]}**`).join(", ")}.`, [fig(W, H, showItems, false)]),
        ])],
      };
    }
    // Stufe 3: Eckpunkte
    const groups = new Map<string, string[]>();
    for (const [k2, k3] of geo.vertex3) { if (!groups.has(k3)) groups.set(k3, []); groups.get(k3)!.push(k2); }
    const multi = [...groups.values()].filter((g) => g.length >= 3);
    if (!multi.length) continue;
    const g = pick(rng, multi);
    const [p0, ...same] = shuffle(rng, g);
    const others = sample(rng, [...geo.vertex3.keys()].filter((k) => !g.includes(k)), 5 - same.length);
    const labelled = shuffle(rng, [...same, ...others]);
    const names = ["A", "B", "C", "D", "E", "F"].slice(0, labelled.length);
    const toPt = (k: string): Pt => P(k.split(",").map(Number) as Pt);
    const items = [...base, pt(toPt(p0), "P"), ...labelled.map((k, i) => pt(toPt(k), names[i]))];
    const correct = same.map((k) => names[labelled.indexOf(k)]);
    const nearP = (k: string) => Math.abs(Number(k.split(",")[0]) - Number(p0.split(",")[0])) + Math.abs(Number(k.split(",")[1]) - Number(p0.split(",")[1])) === 1;
    const ms: OptWhy[] = others.map((k): OptWhy => {
      const l = names[labelled.indexOf(k)];
      return [l, nearP(k) ? `${l} liegt neben P – das ist eine andere Würfelecke.` : `${l} landet an einer anderen Würfelecke.`, nearP(k)
        ? `${l} und P sind die beiden Enden derselben Kante. Die Enden einer Kante sind zwei verschiedene Würfelecken – sie treffen sich nie.`
        : `An jeder Würfelecke stoßen drei Quadrate zusammen. Suche die Quadrate, die P als Ecke haben, und klappe sie in Gedanken zusammen. ${l} gehört nicht zu dieser Ecke.`];
    });
    return {
      intro: [text("Aus dem Netz wird ein Würfel gefaltet."), fig(W, H, items, false)],
      steps: [withWorked(step(
        "Welche Punkte treffen beim Falten mit dem Punkt P zusammen? Wähle alle aus.",
        [withMissing(withOpt(multiChoice(rng, correct, names), ms), (o) => [`Auch ${o} trifft mit P zusammen.`, `An jeder Würfelecke stoßen drei Quadrate zusammen. ${o} ist eine Ecke eines der Quadrate, die sich an P treffen. Klappe diese Quadrate in Gedanken zusammen – dann landet ${o} genau bei P.`])],
        "Klappe die Quadrate rund um P in Gedanken zusammen: Welche Punkte landen dann auf P?",
        `${correct.join(" und ")} ${correct.length === 1 ? "trifft" : "treffen"} mit P zusammen.`,
      ), [
        wl("Würfelecke", "An jeder Würfelecke stoßen genau drei Quadrate zusammen. Beim Falten wandern ihre Ecken an dieselbe Stelle."),
        wl("Gedanklich falten", "Klappe die Quadrate rund um P in Gedanken zusammen. Wo sich eine Lücke schließt, treffen zwei Netzpunkte aufeinander – und wandern gemeinsam weiter, bis die Ecke fertig ist."),
        wl("Punkte nennen", `Mit P treffen zusammen: **${correct.join("** und **")}**.`),
      ])],
    };
  }
  throw new Error("kantenZusammenstoss");
}

function gegenueberliegend(level: Level, rng: Rng): Draft {
  const cells = randomOrientation(rng, level === 1 ? CROSS_NET : pick(rng, CUBE_NETS));
  const opp = opposites(cells);
  const adjacent = (i: number, j: number) => Math.abs(cells[i][0] - cells[j][0]) + Math.abs(cells[i][1] - cells[j][1]) === 1;
  /** gerade Dreierreihe i – m – j im Netz */
  const rowMid = (i: number, j: number) => {
    const [a, b] = [cells[i], cells[j]];
    if ((a[0] === b[0] && Math.abs(a[1] - b[1]) === 2) || (a[1] === b[1] && Math.abs(a[0] - b[0]) === 2)) {
      const m: Cell = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      return cells.findIndex((c) => c[0] === m[0] && c[1] === m[1]);
    }
    return -1;
  };
  if (level < 3) {
    const nums = shuffle(rng, ["1", "2", "3", "4", "5", "6"]);
    const d = cellsItems(cells, 3, nums);
    const i = randInt(rng, 0, 5);
    const options = nums.filter((_, j) => j !== i).sort();
    const mid = rowMid(i, opp[i]);
    const ms: OptWhy[] = options.filter((o) => o !== nums[opp[i]]).map((o): OptWhy => {
      const j = nums.indexOf(o);
      return [o, adjacent(i, j) ? `Fläche ${o} grenzt an ${nums[i]}.` : `Fläche ${o} liegt neben ${nums[i]}.`, adjacent(i, j)
        ? `Fläche ${o} stößt im Netz mit einer Kante an Fläche ${nums[i]}. Flächen, die sich im Netz berühren, sind auch am Würfel Nachbarn – sie liegen nie gegenüber.`
        : `Fläche ${o} berührt ${nums[i]} im Netz zwar nicht, liegt am Würfel aber daneben. ${mid >= 0 ? `Suche eine gerade Reihe aus drei Quadraten mit ${nums[i]} am Ende: Das Quadrat am anderen Ende liegt gegenüber.` : `Hier gibt es keine gerade Dreierreihe. Liegen zwei Quadrate an den beiden Enden einer Z-Form (Treppe), liegen sie sich gegenüber – oder falte in Gedanken mit ${nums[i]} als Boden.`}`];
    });
    const showItems = [...cellsItems(cells, 3).items, poly(rectPoly(cells[i][0] * 3, cells[i][1] * 3, 3, 3), { fill: "coral" }), poly(rectPoly(cells[opp[i]][0] * 3, cells[opp[i]][1] * 3, 3, 3), { fill: "coral" }), ...d.items.filter((it) => it.k === "text")];
    return {
      intro: [text("Aus dem Netz wird ein Würfel gefaltet."), fig(d.w + 1, d.h + 1, d.items.map((it) => shiftItemSimple(it, 0.5, 0.5)), false)],
      steps: [withWorked({ ...step(
        `Welche Fläche liegt beim Würfel der Fläche ${nums[i]} gegenüber?`,
        [withOpt({ t: "choice", options, answer: [options.indexOf(nums[opp[i]])] }, ms)],
        mid >= 0 ? `Suche eine gerade Reihe aus drei Quadraten mit ${nums[i]} am Ende: Welche Fläche liegt am anderen Ende dieser Dreierreihe?` : `Nimm ${nums[i]} als Boden und falte in Gedanken: Welche Fläche wird der Deckel?`,
        `Fläche ${nums[opp[i]]} liegt gegenüber von ${nums[i]}.`,
      ), ...(mid >= 0 ? { hintRetry: `${nums[i]} und ${nums[mid]} liegen nebeneinander in einer Reihe. Welches Quadrat kommt als drittes in dieser geraden Reihe?` } : {}) }, [
        wl("Gerade Reihe", "Gegenüberliegende Flächen haben im Netz nie eine gemeinsame Kante. In einer geraden Reihe aus drei Quadraten liegen das erste und das dritte gegenüber."),
        wl("Enden bestimmen", mid >= 0 ? `Hier liegen ${nums[i]}, ${nums[mid]} und ${nums[opp[i]]} in einer geraden Reihe. ${nums[i]} und ${nums[opp[i]]} sind die Enden.` : `Falte in Gedanken: Nimm ${nums[i]} als Boden und klappe die anderen Quadrate hoch. Die Fläche, die oben als Deckel landet, liegt ${nums[i]} gegenüber.`),
        wl("Gegenüber nennen", `Also liegt **${nums[opp[i]]}** gegenüber von ${nums[i]}.`, [fig(d.w + 1, d.h + 1, showItems.map((it) => shiftItemSimple(it, 0.5, 0.5)), false)]),
      ])],
    };
  }
  // Spielwürfel: gegenüberliegende Augenzahlen ergeben 7
  const shown = new Set<number>();
  const values: (number | null)[] = Array(6).fill(null);
  const pairs = [[1, 6], [2, 5], [3, 4]].map((p) => shuffle(rng, p));
  const faceOrder = shuffle(rng, [0, 1, 2, 3, 4, 5]);
  const used = new Set<number>();
  let pi = 0;
  for (const f of faceOrder) {
    if (used.has(f)) continue;
    const [a, b] = pairs[pi++];
    values[f] = a;
    values[opp[f]] = b;
    used.add(f); used.add(opp[f]);
    shown.add(f);
  }
  const hidden = [0, 1, 2, 3, 4, 5].filter((f) => !shown.has(f));
  const letters = ["a", "b", "c"];
  const marks = values.map((v, f) => (shown.has(f) ? String(v) : letters[hidden.indexOf(f)]));
  const d = cellsItems(cells, 3, marks);
  const shownVals = [...shown].map((f) => values[f]!);
  return {
    intro: [text("Das ist das Netz eines Spielwürfels. Gegenüberliegende Augenzahlen ergeben zusammen immer 7."), fig(d.w + 1, d.h + 1, d.items.map((it) => shiftItemSimple(it, 0.5, 0.5)), false)],
    steps: [withWorked(step(
      "Welche Augenzahlen gehören auf die Flächen a, b und c?",
      hidden.map((f, k) => {
        const neigh = [0, 1, 2, 3, 4, 5].filter((j) => j !== f && shown.has(j) && j !== opp[f]);
        const ms: Mistake[] = [
          mk(7 - values[f]!, "Das ist die Zahl der gegenüberliegenden Fläche. Gesucht ist die Zahl, die mit ihr zusammen 7 ergibt.", `Du hast die Zahl abgeschrieben, die ${letters[k]} gegenüberliegt. Auf ${letters[k]} gehört aber die Zahl, die mit ihr zusammen 7 ergibt. Rechne: 7 minus die gegenüberliegende Zahl.`),
          ...neigh.map((j) => mk(7 - values[j]!, "Da hast du die falsche Gegenfläche genommen.", `Du hast mit der Zahl einer Nachbarfläche gerechnet. Diese Fläche grenzt aber an ${letters[k]} – sie liegt nicht gegenüber. Suche die Fläche, die ${letters[k]} wirklich gegenüberliegt.`)),
          ...shownVals.filter((v) => v !== 7 - values[f]!).map((v) => mk(v, `Die ${v} steht schon auf dem Netz.`, `Auf einem Spielwürfel kommt jede Augenzahl genau einmal vor. Diese Zahl steht schon auf einer anderen Fläche. Suche die Fläche gegenüber von ${letters[k]} und rechne 7 minus deren Zahl.`)),
        ];
        return text(`${letters[k]} = `, num(values[f]!, { mistakes: ms }));
      }),
      "Suche zuerst die Fläche, die gegenüber liegt. Dann rechne: 7 minus diese Zahl.",
      hidden.map((f, k) => `${letters[k]} liegt gegenüber von ${values[opp[f]]} → ${letters[k]} = ${values[f]}`).join(" · "),
    ), [
      wl("Gerade Reihen", "Suche für jede Fläche a, b, c die gegenüberliegende Fläche. In einer geraden Reihe aus drei Quadraten liegen das erste und das dritte gegenüber."),
      ...hidden.map((f, k) => { const mid = rowMid(f, opp[f]); return wl("Gegenüber bestimmen", `${letters[k]} liegt gegenüber von ${values[opp[f]]}${mid >= 0 ? ` (gerade Reihe ${letters[k]} – ${marks[mid]} – ${values[opp[f]]})` : ""}. Also ${letters[k]} = 7 − ${values[opp[f]]} = **${values[f]}**.`); }),
    ])],
  };
}

// ===========================================================================
// 3.6 Schrägbild eines Quaders

function cuboidSub(a: number, b: number, c: number, opts: CuboidDrawOptions, label?: string): Sub {
  const d = cuboidSegs(a, b, c, opts);
  return { items: segItems(d.segs), w: d.w, h: d.h, label };
}

/** Schrägbild eines Quaders mit Beschriftung der drei Kanten (für Lösungswege) */
function cuboidShow(a: number, b: number, c: number, la: string, lb: string, lc: string, opts: CuboidDrawOptions = {}): Content {
  const d = cuboidSegs(a, b, c, opts);
  const k = d.corners;
  const mid = (p: Pt, q: Pt) => mul(add(p, q), 0.5);
  const items: FigureItem[] = [...segItems(d.segs), txt(add(mid(k.A, k.B), [0, 0.8]), la), txt(add(mid(k.A, k.D), [-(0.6 + 0.2 * lc.length), 0]), lc), txt(add(mid(k.B, k.F), [0.6 + 0.2 * lb.length, 0.4]), lb)];
  // Rand links/rechts nach Länge der Beschriftungen (etwa 0,4 Kästchen je Zeichen), damit nichts an den Rahmen stößt
  const left = Math.max(2.2, 1 + 0.4 * lc.length), right = Math.max(1.8, 1 + 0.4 * lb.length);
  return fig(d.w + left + right, d.h + 3, items.map((i) => shiftItemSimple(i, left, 1)));
}

function schraegbildRegeln(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const rules: { s: string; opts: string[]; why: [string, string, string][] }[] = [
      { s: "Die Vorderfläche wird … gezeichnet.", opts: ["in wirklicher Größe", "verkürzt", "vergrößert"], why: [["verkürzt", "Verkürzt wird nur die Tiefe.", "Nur die Kanten, die nach hinten laufen, werden kürzer gezeichnet. Die Vorderfläche zeigt direkt zu dir – sie behält ihre Form und ihre Maße."], ["vergrößert", "Im Schrägbild wird nichts vergrößert.", "Die Vorderfläche zeigt direkt zu dir. Man zeichnet sie so, wie sie ist – ohne sie größer zu machen."]] },
      { s: "Die Kanten, die nach hinten verlaufen, werden … gezeichnet.", opts: ["schräg und verkürzt", "waagerecht", "senkrecht"], why: [["waagerecht", "Waagerecht liegen die Kanten der Vorderfläche.", "Waagerecht zeichnest du die Breite. Die Kanten nach hinten zeigen in die Tiefe – sie werden anders gezeichnet, damit man die Tiefe erkennt."], ["senkrecht", "Senkrecht zeichnest du die Höhe.", "Senkrecht laufen die Höhenkanten. Die Kanten nach hinten müssen anders aussehen, sonst könnte man Höhe und Tiefe nicht unterscheiden."]] },
      { s: "Nicht sichtbare Kanten werden … gezeichnet.", opts: ["gestrichelt", "dicker", "gar nicht"], why: [["dicker", "Verdeckte Kanten sollen unauffälliger sein.", "Verdeckte Kanten sieht man in Wirklichkeit nicht. Man zeichnet sie trotzdem, aber so, dass sie sich deutlich von den sichtbaren unterscheiden und weniger auffallen – nicht dicker."], ["gar nicht", "Ohne sie erkennt man den Körper schlecht.", "Lässt man die verdeckten Kanten weg, sieht man nicht, wie der Körper hinten aussieht. Man zeichnet sie deshalb – nur anders als die sichtbaren."]] },
      { s: "Sichtbare Kanten werden … gezeichnet.", opts: ["durchgezogen", "gestrichelt", "gar nicht"], why: [["gestrichelt", "Gestrichelt sind nur die verdeckten Kanten.", "Die besondere Strichart ist für die Kanten reserviert, die man nicht sieht. Sichtbare Kanten zeichnest du ganz normal."], ["gar nicht", "Sichtbare Kanten gehören in die Zeichnung.", "Die sichtbaren Kanten sind das Wichtigste am Schrägbild – ohne sie gäbe es keine Zeichnung."]] },
      { s: "Die Kanten nach hinten verlaufen im Winkel von …", opts: ["45°", "90°", "30°"], why: [["90°", "Dann würde die Kante senkrecht nach oben zeigen.", "Bei 90° sähe die Kante nach hinten aus wie eine Höhenkante. Sie verläuft schräg – auf Karopapier genau entlang der Kästchendiagonalen."], ["30°", "Auf Karopapier nimmt man die Kästchendiagonale.", "Die Kante nach hinten läuft genau schräg durch die Kästchen, von Ecke zu Ecke. Diese Kästchendiagonale halbiert den rechten Winkel eines Kästchens."]] },
      { s: "Bei einem Würfel ist die Vorderfläche im Schrägbild …", opts: ["ein Quadrat", "ein Parallelogramm", "ein Rechteck, das kein Quadrat ist"], why: [["ein Parallelogramm", "Parallelogramme sind die schrägen Flächen.", "Die Deckfläche und die rechte Seitenfläche werden zu Parallelogrammen, weil sie nach hinten laufen. Die Vorderfläche bleibt so, wie sie ist."], ["ein Rechteck, das kein Quadrat ist", "Die Vorderfläche wird nicht verkürzt.", "Verkürzt wird nur die Tiefe. Die Vorderfläche des Würfels behält ihre Form – beim Würfel sind Breite und Höhe gleich."]] },
    ];
    const chosen = sample(rng, rules, 3);
    return {
      steps: [withWorked(step(
        "Ergänze die Regeln für das Schrägbild.",
        chosen.map((r) => {
          const order = shuffle(rng, [0, 1, 2]);
          const [before, after] = r.s.split("…");
          return text(before, selM(order.map((i) => r.opts[i]), order.indexOf(0), r.why), after || ".");
        }),
        "Was bleibt an der Vorderfläche unverändert? Wie werden Kanten gezeichnet, die nach hinten laufen?",
        chosen.map((r) => r.s.replace("…", r.opts[0]) + (r.s.endsWith("…") ? "." : "")).join(" "),
      ), [
        wl("Regeln des Schrägbilds", "Im Schrägbild schaust du von vorn rechts oben auf den Körper. Die Vorderfläche zeichnest du so, wie sie ist. Alles, was nach hinten geht, zeichnest du schräg (45°, entlang der Kästchendiagonalen) und verkürzt. Verdeckte Kanten sind gestrichelt.", [cuboidShow(3, 2, 2, "wirkliche Breite", "Tiefe verkürzt", "wirkliche Höhe")]),
        ...chosen.map((r) => wl("Lücken füllen", `${r.s.replace("…", `**${r.opts[0]}**`)}${r.s.endsWith("…") ? "." : ""}`)),
      ])],
    };
  }
  if (level === 2) {
    const objs: { name: string; art: string; dims: () => [number, number, number] }[] = [
      { name: "Radiergummi", art: "Ein", dims: () => [randInt(rng, 4, 6), 2, 1] },
      { name: "Streichholzschachtel", art: "Eine", dims: () => [5, pick(rng, [3, 4]), 2] },
      { name: "Bauklotz", art: "Ein", dims: () => [randInt(rng, 2, 7), randInt(rng, 2, 4), randInt(rng, 2, 6)] },
      { name: "Holzquader", art: "Ein", dims: () => [randInt(rng, 3, 8), randInt(rng, 2, 5), randInt(rng, 2, 5)] },
      { name: "Spielwürfel", art: "Ein", dims: () => [2, 2, 2] },
      { name: "Seifenstück", art: "Ein", dims: () => [randInt(rng, 6, 8), 4, 2] },
      { name: "Taschenrechner-Karton", art: "Ein", dims: () => [8, randInt(rng, 3, 5), 2] },
    ];
    const obj = pick(rng, objs);
    const [a, b, c] = obj.dims();
    const kMist = (v: number, other: number, otherName: string): Mistake[] => [
      mk(v, "1 cm sind 2 Kästchen.", "Du hast die Zentimeter abgeschrieben. Ein Kästchen ist aber nur einen halben Zentimeter breit – für jeden Zentimeter brauchst du zwei Kästchen."),
      mk(10 * v, "Das wären Millimeter.", "Du hast in Millimeter umgerechnet. Gefragt sind Kästchen: Ein Kästchen ist 5 mm breit, also passen zwei Kästchen auf einen Zentimeter."),
      ...(v % 2 === 0 ? [mk(v / 2, "Verdoppeln, nicht halbieren.", "Ein Kästchen ist nur einen halben Zentimeter breit. Du brauchst also mehr Kästchen als Zentimeter, nicht weniger.")] : []),
      mk(2 * other, `Das ist die ${otherName}.`, `Du hast die ${otherName} genommen. Lies im Text genau, welche Zahl zu dieser Kante gehört.`),
    ];
    return {
      context: "schrägbild: " + obj.name,
      intro: [
        text(`${obj.art} ${obj.name} ist ${a} cm breit, ${b} cm tief und ${c} cm hoch. Du zeichnest ${obj.art === "Eine" ? "sie" : "ihn"} im Schrägbild auf Karopapier (1 Kästchen = 5 mm).`),
        // der Gegenstand als Körper im Raum (kein Schrägbild auf Kästchen – das würde die Kästchenzahlen verraten)
        keyless({ t: "solid3d", parts: [{ shape: "cuboid", a, b, c, labels: { a: `${a} cm`, b: `${b} cm`, c: `${c} cm` }, name: obj.name }] } as Content),
      ],
      steps: [withWorked(step(
        "Wie lang zeichnest du die Kanten?",
        [
          text("Breite: ", num(2 * a, { unit: "Kästchen", mistakes: kMist(a, a !== c ? c : b, a !== c ? "Höhe" : "Tiefe") })),
          text("Höhe: ", num(2 * c, { unit: "Kästchen", mistakes: kMist(c, c !== a ? a : b, c !== a ? "Breite" : "Tiefe") })),
          text("Tiefe: ", num(b, { unit: "Kästchendiagonalen", mistakes: [
            mk(2 * b, "Die Tiefe wird verkürzt: 1 cm entspricht einer Kästchendiagonalen.", "Du hast die Tiefe wie Breite und Höhe umgerechnet. Die Tiefe wird aber verkürzt: Für jeden Zentimeter zeichnest du nur eine Kästchendiagonale."),
            ...(b % 2 === 0 ? [mk(b / 2, "Eine Kästchendiagonale pro Zentimeter.", "Du hast die Tiefe halbiert. Die Verkürzung steckt schon darin, dass du Kästchendiagonalen statt zwei Kästchen nimmst: pro Zentimeter genau eine Diagonale.")] : []),
            ...(a !== b ? [mk(a, "Das ist die Breite.", "Du hast die Breite genommen. Die Tiefe ist die Kante, die nach hinten geht – lies im Text, wie tief der Gegenstand ist.")] : []),
            mk(10 * b, "Das wären Millimeter.", "Du hast in Millimeter umgerechnet. Gefragt sind Kästchendiagonalen: pro Zentimeter Tiefe eine."),
          ] })),
        ],
        "Breite und Höhe der Vorderfläche in wirklicher Länge: 1 cm = 2 Kästchen. Die Tiefe: 1 cm = 1 Kästchendiagonale.",
        `Breite ${a} cm → ${2 * a} Kästchen, Höhe ${c} cm → ${2 * c} Kästchen, Tiefe ${b} cm → ${b} Kästchendiagonalen.`,
      ), [
        wl("Vorderfläche", "Die Vorderfläche wird in wirklicher Größe gezeichnet. Ein Kästchen ist 5 mm breit, also sind 2 Kästchen 1 cm."),
        wl("Breite und Höhe", `Breite: ${a} cm → ${a} · 2 = **${2 * a} Kästchen**. Höhe: ${c} cm → ${c} · 2 = **${2 * c} Kästchen**.`),
        wl("Tiefe", `Die Tiefe wird schräg und verkürzt gezeichnet: 1 cm = 1 Kästchendiagonale. Tiefe ${b} cm → **${b} Kästchendiagonalen**.`, [cuboidShow(a, b, c, `${2 * a} Kästchen`, `${b} ${b === 1 ? "Kästchendiagonale" : "Kästchendiagonalen"}`, `${2 * c} Kästchen`)]),
      ])],
    };
  }
  const statements = [
    { s: "Die rechte Seitenfläche ist im Schrägbild ein Parallelogramm, am Quader ist sie ein Rechteck.", ok: true, why: "Schau dir die rechte Seitenfläche in der Zeichnung an: Welche Form hat sie dort? Und welche Form hat sie an einem echten Karton?", reason: "Sie läuft schräg nach hinten und wird zum Parallelogramm; in Wirklichkeit ist sie ein Rechteck." },
    { s: "Im Schrägbild sind alle Winkel rechte Winkel.", ok: false, why: "Schau dir die Ecken der Deckfläche in der Zeichnung an: Sind das rechte Winkel?", reason: "Die schrägen Kanten bilden mit den waagerechten Kanten keine rechten Winkel." },
    { s: "Kanten, die am Quader parallel sind, sind auch im Schrägbild parallel.", ok: true, why: "Vergleiche in der Zeichnung zum Beispiel die vier Kanten, die nach hinten laufen: Haben sie dieselbe Richtung?", reason: "Alle Kanten einer Richtung werden gleich gezeichnet – sie bleiben parallel." },
    { s: "Die Tiefe erscheint im Schrägbild kürzer als in Wirklichkeit.", ok: true, why: "Wie viele Kästchen zeichnet man für 1 cm Breite – und was für 1 cm Tiefe?", reason: "Für 1 cm Tiefe zeichnet man nur eine Kästchendiagonale statt zwei Kästchen." },
    { s: "Die Vorderfläche hat im Schrägbild ihre wirkliche Form und Größe.", ok: true, why: "Wie wird die Vorderfläche im Schrägbild gezeichnet – verkürzt oder so, wie sie ist?", reason: "Die Vorderfläche wird in wirklicher Größe gezeichnet." },
    { s: "Gleich lange Kanten des Quaders sind im Schrägbild immer gleich lang.", ok: false, why: "Denk an einen Würfel: Alle Kanten sind gleich lang. Sind im Schrägbild auch die Kanten nach hinten so lang wie die vorn?", reason: "Beim Würfel sind die Kanten nach hinten im Schrägbild kürzer als die vorn." },
    { s: "Die Deckfläche ist im Schrägbild ein Rechteck.", ok: false, why: "Schau dir die Deckfläche in der Zeichnung an: Hat sie vier rechte Winkel?", reason: "Die Deckfläche läuft schräg nach hinten und wird zum Parallelogramm." },
    { s: "Im Schrägbild sieht man alle Kanten als durchgezogene Linien.", ok: false, why: "Schau dir die Zeichnung an: Wie sind die Kanten gezeichnet, die man von vorn nicht sehen kann?", reason: "Verdeckte Kanten werden gestrichelt." },
  ];
  const chosen = sample(rng, statements, 3);
  if (chosen.every((c) => c.ok) || chosen.every((c) => !c.ok)) chosen[2] = statements.find((st) => st.ok !== chosen[0].ok && !chosen.includes(st))!;
  const [a, b, c] = [randInt(rng, 3, 5), randInt(rng, 2, 3), randInt(rng, 2, 3)];
  const d = cuboidSegs(a, b, c);
  return {
    intro: [fig(d.w + 2, d.h + 2, segItems(d.segs).map((i) => shiftItemSimple(i, 1, 1)))],
    steps: [withWorked(step(
      "Schrägbild und Wirklichkeit: Stimmt die Aussage?",
      chosen.map((st) => text(st.s + " ", stimmtSel(st.ok, st.ok ? "Schau noch einmal genau hin." : "Suche ein Gegenbeispiel in der Zeichnung.", st.why))),
      "Vergleiche die Zeichnung mit einem Schuhkarton: Welche Kanten laufen nach hinten, welche liegen vorn?",
      chosen.map((st) => (st.ok ? "stimmt" : "stimmt nicht")).join(" · "),
    ), [
      wl("Regeln des Schrägbilds", "Im Schrägbild bleibt die Vorderfläche, wie sie ist. Alles, was nach hinten geht, wird schräg und kürzer gezeichnet – deshalb verändern sich Formen und Längen, aber parallele Kanten bleiben parallel."),
      ...chosen.map((st, i) => wl(`Aussage ${i + 1}`, `„${st.s}“ ${st.reason} → **${st.ok ? "stimmt" : "stimmt nicht"}**.`)),
    ])],
  };
}

const CUBOID_WHY: Record<string, (l: string) => [string, string]> = {
  depth: (l) => [`Bei Bild ${l} ist die Tiefe nicht verkürzt.`, `Bei Bild ${l} ist die Kante nach hinten doppelt so lang wie nötig. Die Tiefe wird verkürzt gezeichnet: 1 cm entspricht nur einer Kästchendiagonalen.`],
  angle: (l) => [`Bei Bild ${l} stimmt die Richtung nach hinten nicht.`, `Bei Bild ${l} läuft die Kante nach hinten flacher als die Kästchendiagonale. Die Kanten nach hinten müssen genau schräg durch die Kästchen gehen, von Ecke zu Ecke (45°).`],
  solid: (l) => [`Bei Bild ${l} sind alle Kanten durchgezogen.`, `Bei Bild ${l} sieht man die verdeckten Kanten wie sichtbare. Verdeckte Kanten werden gestrichelt gezeichnet.`],
  small: (l) => [`Bei Bild ${l} ist die Vorderfläche zu klein.`, `Die Vorderfläche wird in wirklicher Größe gezeichnet: 1 cm = 2 Kästchen. Zähle bei Bild ${l} die Kästchen der Vorderfläche.`],
  wrongDashed: (l) => [`Bei Bild ${l} sind die falschen Kanten gestrichelt.`, `Verdeckt sind die Kanten, die man von vorn rechts oben nicht sieht: Sie treffen sich in der Ecke hinten links unten. Bei Bild ${l} sind stattdessen sichtbare Kanten gestrichelt.`],
  missing: (l) => [`Bei Bild ${l} fehlen die verdeckten Kanten.`, `Die verdeckten Kanten gehören auch ins Schrägbild – nur gestrichelt. Bei Bild ${l} fehlen sie ganz.`],
};

function schraegbildErkennen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const a = pick(rng, [2, 3]);
    const variants = [
      { opts: {} as CuboidDrawOptions, ok: true, why: "", key: "" },
      { opts: { depthStep: [2, 2] as Pt }, ok: false, why: "Tiefe nicht verkürzt", key: "depth" },
      pick(rng, [
        { opts: { depthStep: [2, 1] as Pt }, ok: false, why: "Tiefe nicht unter 45° gezeichnet", key: "angle" },
        { opts: { hiddenSolid: true }, ok: false, why: "verdeckte Kanten nicht gestrichelt", key: "solid" },
        { opts: { unit: 1.5 }, ok: false, why: "Vorderfläche zu klein (nicht in wirklicher Größe)", key: "small" },
      ]),
    ];
    const order = shuffle(rng, [0, 1, 2]);
    const subs = order.map((vi, k) => cuboidSub(a, a, a, variants[vi].opts, LETTERS_ABC[k]));
    const g = arrange(subs, 3, 3);
    const right = LETTERS_ABC[order.indexOf(0)];
    const ms: OptWhy[] = order.map((vi, k): OptWhy | null => (variants[vi].ok ? null : [LETTERS_ABC[k], ...CUBOID_WHY[variants[vi].key](LETTERS_ABC[k])])).filter((x): x is OptWhy => !!x);
    return {
      intro: [text(`Drei Kinder haben einen Würfel mit der Kantenlänge ${a} cm im Schrägbild gezeichnet.`), fig(g.width, g.height, g.items)],
      steps: [withWorked(step(
        "Welches Schrägbild ist richtig?",
        [withOpt({ t: "choice", options: ["A", "B", "C"], answer: [LETTERS_ABC.indexOf(right)] }, ms)],
        "Bei welchem Bild ist die Kante nach hinten genau eine Kästchendiagonale lang? Welche verdeckten Kanten sind dort gestrichelt?",
        `${right} ist richtig. ` + order.map((vi, k) => (variants[vi].ok ? "" : `${LETTERS_ABC[k]}: ${variants[vi].why}`)).filter(Boolean).join(" · "),
      ), [
        wl("Maße prüfen", `Prüfe jedes Bild: Vorderfläche ${2 * a} Kästchen breit und hoch (${a} cm, 1 cm = 2 Kästchen)? Kanten nach hinten genau ${a} Kästchendiagonalen lang? Verdeckte Kanten gestrichelt?`),
        wl("Bilder prüfen", order.map((vi, k) => `${LETTERS_ABC[k]}: ${variants[vi].ok ? "alles richtig" : variants[vi].why}`).join(" · ") + "."),
        wl("Richtiges Bild", `Also ist **${right}** richtig.`),
      ])],
    };
  }
  if (level === 2) {
    const [a, b, c] = [randInt(rng, 2, 5), randInt(rng, 2, 4), randInt(rng, 2, 4)];
    const errors = [
      { opts: {} as CuboidDrawOptions, text: "Die Zeichnung ist richtig.", dims: [a, b, c] },
      { opts: { depthStep: [2, 2] as Pt }, text: "Die Tiefe ist nicht verkürzt.", dims: [a, b, c] },
      { opts: { depthStep: [2, 1] as Pt }, text: "Die Tiefe ist nicht unter 45° gezeichnet.", dims: [a, b, c] },
      { opts: {} as CuboidDrawOptions, text: "Die Vorderfläche hat falsche Maße.", dims: [a + pick(rng, [1, -1]) || a + 1, b, c] },
    ];
    const e = pick(rng, errors);
    if (e.dims[0] < 1) e.dims[0] = a + 1;
    const d = cuboidSegs(e.dims[0], e.dims[1], e.dims[2], e.opts);
    const options = errors.map((x) => x.text);
    const wrongWhy: Record<string, [string, string]> = {
      "Die Zeichnung ist richtig.": ["Prüfe alle Maße und Richtungen.", `Prüfe nacheinander: Breite ${a} cm = ${2 * a} Kästchen? Höhe ${c} cm = ${2 * c} Kästchen? Tiefe ${b} cm = ${b} Kästchendiagonalen? Kanten nach hinten genau schräg durch die Kästchen?`],
      "Die Tiefe ist nicht verkürzt.": ["Zähle die Kästchendiagonalen der Kante nach hinten.", `Für ${b} cm Tiefe zeichnet man ${b} Kästchendiagonalen. Zähle an der Kante nach hinten: Sind es genauso viele? Dann ist die Tiefe richtig verkürzt.`],
      "Die Tiefe ist nicht unter 45° gezeichnet.": ["Schau dir die Richtung der Kanten nach hinten an.", "Geht die Kante nach hinten genau durch die Ecken der Kästchen – also schräg von Ecke zu Ecke? Dann ist der Winkel richtig."],
      "Die Vorderfläche hat falsche Maße.": ["Zähle die Kästchen der Vorderfläche.", `Die Vorderfläche soll ${2 * a} Kästchen breit und ${2 * c} Kästchen hoch sein. Zähle nach: Stimmt das? Dann sind die Maße richtig.`],
    };
    return {
      intro: [text(`Der Quader ist ${a} cm breit, ${b} cm tief und ${c} cm hoch. So wurde er gezeichnet (1 Kästchen = 5 mm):`), fig(d.w + 2, d.h + 2, segItems(d.segs).map((i) => shiftItemSimple(i, 1, 1)))],
      steps: [withWorked(step(
        "Ist das Schrägbild richtig? Wenn nicht: Was ist falsch?",
        [withOptFn({ t: "choice", options, answer: [options.indexOf(e.text)] }, (o) => wrongWhy[o])],
        "Prüfe nacheinander: Breite und Höhe (1 cm = 2 Kästchen), Tiefe (1 cm = 1 Kästchendiagonale), Richtung der Tiefe (45°).",
        e.text,
      ), [
        wl("Richtige Zeichnung", `Richtig wäre: Vorderfläche ${2 * a} Kästchen breit und ${2 * c} Kästchen hoch, Kanten nach hinten ${b} Kästchendiagonalen lang und genau schräg durch die Kästchen.`),
        wl("Zeichnung prüfen", `In der Zeichnung: Vorderfläche ${2 * e.dims[0]} Kästchen breit, ${2 * c} Kästchen hoch; Kante nach hinten ${e.opts.depthStep ? (e.opts.depthStep[1] === 2 ? `${2 * b} Kästchendiagonalen lang` : "flacher als die Kästchendiagonale") : `${b} Kästchendiagonalen lang`}.`),
        wl("Fehler benennen", `Also: **${e.text}**`),
      ])],
    };
  }
  const [a, b, c] = pick(rng, [[2, 2, 2], [3, 2, 2], [3, 2, 3], [4, 2, 2], [3, 3, 2]]);
  const variants = [
    { opts: {} as CuboidDrawOptions, ok: true, why: "", key: "" },
    { opts: { hiddenSolid: true }, ok: false, why: "verdeckte Kanten durchgezogen", key: "solid" },
    { opts: { wrongDashed: true }, ok: false, why: "die falschen Kanten gestrichelt", key: "wrongDashed" },
    { opts: { hiddenMissing: true }, ok: false, why: "verdeckte Kanten fehlen", key: "missing" },
  ];
  const order = shuffle(rng, [0, 1, 2, 3]);
  const g = arrange(order.map((vi, k) => cuboidSub(a, b, c, variants[vi].opts, LETTERS_ABC[k])), 2, 3);
  const right = LETTERS_ABC[order.indexOf(0)];
  const ms: OptWhy[] = order.map((vi, k): OptWhy | null => (variants[vi].ok ? null : [LETTERS_ABC[k], ...CUBOID_WHY[variants[vi].key](LETTERS_ABC[k])])).filter((x): x is OptWhy => !!x);
  return {
    intro: [fig(g.width, g.height, g.items)],
    steps: [withWorked(step(
      "Bei welchem Schrägbild sind die Kanten richtig gezeichnet?",
      [withOpt({ t: "choice", options: ["A", "B", "C", "D"], answer: [LETTERS_ABC.indexOf(right)] }, ms)],
      "Suche die Ecke, die von vorn rechts oben verdeckt ist. Welche Kanten treffen sich dort?",
      `${right} ist richtig. ` + order.map((vi, k) => (variants[vi].ok ? "" : `${LETTERS_ABC[k]}: ${variants[vi].why}`)).filter(Boolean).join(" · "),
    ), [
      wl("Verdeckte Ecke", "Du schaust von vorn rechts oben auf den Quader. Verdeckt ist die Ecke hinten links unten – und die drei Kanten, die sich dort treffen. Nur diese drei werden gestrichelt."),
      wl("Bilder prüfen", order.map((vi, k) => `${LETTERS_ABC[k]}: ${variants[vi].ok ? "genau diese drei Kanten gestrichelt" : variants[vi].why}`).join(" · ") + "."),
      wl("Richtiges Bild", `Also ist **${right}** richtig.`),
    ])],
  };
}

function schraegbildMasse(level: Level, rng: Rng): Draft {
  const kWhy = "Du hast die Kästchen gezählt, aber nicht umgerechnet. Ein Kästchen ist nur einen halben Zentimeter breit – zwei Kästchen sind also ein Zentimeter. Teile die Anzahl der Kästchen durch zwei.";
  if (level === 3) {
    // zusammengesetzter Körper: Stufe aus zwei Quadern
    const a = randInt(rng, 3, 5), b = randInt(rng, 2, 3), c1 = randInt(rng, 1, 2), c2 = randInt(rng, 1, 2), w2 = randInt(rng, 1, a - 1);
    const cells = [...boxCells(a, b, c1), ...boxCells(w2, b, c2, [0, 0, c1])];
    const v = voxelSegments(cells, "solid");
    return {
      intro: [text("Der Körper besteht aus zwei Quadern und ist im Schrägbild auf Karopapier gezeichnet (1 Kästchen = 5 mm)."), fig(v.w + 2, v.h + 2, segItems(v.segs).map((i) => shiftItemSimple(i, 1, 1)))],
      steps: [withWorked({ ...step(
        "Wie groß ist der Körper?",
        [
          text("insgesamt breit: ", num(a, { unit: "cm", mistakes: [
            mk(2 * a, "Das sind Kästchen. 2 Kästchen = 1 cm.", kWhy),
            mk(w2, "Das ist nur der obere Quader.", "Du hast die Breite des oberen Quaders gemessen. Gefragt ist, wie breit der ganze Körper ist – miss unten an der breiteren Kante."),
            mk(a + 1, "Linien statt Kästchen gezählt?", "Zähle die Kästchen an der unteren vorderen Kante noch einmal – nicht die Gitterlinien – und teile dann durch zwei."),
          ] }), "   tief: ", num(b, { unit: "cm", mistakes: [
            ...(b % 2 === 0 ? [mk(b / 2, "Eine Kästchendiagonale steht für 1 cm.", "Du hast die Diagonalen noch einmal durch zwei geteilt. Bei der Tiefe steht jede Kästchendiagonale schon für einen ganzen Zentimeter.")] : []),
            mk(2 * b, "Eine Kästchendiagonale steht für 1 cm.", "Du hast die Tiefe verdoppelt. Bei der schrägen Kante nach hinten steht jede Kästchendiagonale für genau einen Zentimeter – zähle einfach die Diagonalen."),
          ] })),
          text("insgesamt hoch: ", num(c1 + c2, { unit: "cm", mistakes: [
            mk(c1, "Das ist nur der untere Quader.", "Du hast nur die Höhe des unteren Quaders gemessen. Der obere Quader sitzt darauf – miss vom Boden bis ganz nach oben."),
            mk(c2, "Das ist nur der obere Quader.", "Du hast nur die Höhe des oberen Quaders gemessen. Miss vom Boden bis ganz nach oben."),
            mk(2 * (c1 + c2), "Das sind Kästchen. 2 Kästchen = 1 cm.", kWhy),
          ] }), "   oberer Quader breit: ", num(w2, { unit: "cm", mistakes: [
            mk(2 * w2, "Das sind Kästchen. 2 Kästchen = 1 cm.", kWhy),
            mk(a, "Das ist die Breite des ganzen Körpers.", "Du hast die Breite des unteren Quaders gemessen. Gefragt ist nur der obere, schmalere Quader."),
            ...(a - w2 !== w2 ? [mk(a - w2, "Das ist die freie Stufe daneben.", "Du hast das Stück gemessen, das neben dem oberen Quader frei bleibt. Miss die Vorderkante des oberen Quaders selbst.")] : []),
          ] })),
        ],
        "Miss die untere vordere Kante in Kästchen und teile durch 2. Die schräge Kante zählst du in Diagonalen.",
        `Breite ${a} cm, Tiefe ${b} cm, Höhe ${c1} cm + ${c2} cm = ${c1 + c2} cm, oberer Quader ${w2} cm breit.`,
      ), hintRetry: `Die untere Vorderkante ist ${2 * a} Kästchen lang, ein Kästchen ist 5 mm breit. Wie viele Zentimeter sind das?` }, [
        wl("Kästchen und Diagonalen", "Breite und Höhe zählst du an den Vorderkanten in Kästchen: 2 Kästchen = 1 cm. Die Tiefe zählst du an einer schrägen Kante in Kästchendiagonalen: 1 Diagonale = 1 cm."),
        wl("Breite und Tiefe", `Breite unten: ${2 * a} Kästchen = **${a} cm**. Tiefe: ${b} Diagonalen = **${b} cm**.`),
        wl("Höhe", `Höhe: unterer Quader ${2 * c1} Kästchen = ${c1} cm, oberer Quader ${2 * c2} Kästchen = ${c2} cm, zusammen **${c1 + c2} cm**.`),
        wl("Oberer Quader", `Der obere Quader ist ${2 * w2} Kästchen = **${w2} cm** breit.`),
      ])],
    };
  }
  const [a, b, c] = [randInt(rng, 2, 6), randInt(rng, 1, 4), randInt(rng, 2, 5)];
  const d = cuboidSegs(a, b, c);
  let segs = d.segs;
  if (level === 2) {
    // nur ein Teil: Vorderfläche und eine Kante nach hinten
    const k = d.corners;
    const pick1 = pick(rng, [["B", "F"], ["C", "G"], ["D", "H"]]);
    segs = [
      { from: k.A, to: k.B }, { from: k.B, to: k.C }, { from: k.C, to: k.D }, { from: k.D, to: k.A },
      { from: k[pick1[0]], to: k[pick1[1]] },
    ];
  }
  const items = segItems(segs).map((i) => shiftItemSimple(i, 1, 1));
  const gaps = [
    text("Breite: ", num(a, { unit: "cm", mistakes: [mk(2 * a, "Das sind Kästchen. 2 Kästchen = 1 cm.", kWhy), ...(a !== c ? [mk(c, "Das ist die Höhe.", "Du hast die senkrechte Kante gemessen. Die Breite ist die waagerechte Kante der Vorderfläche.")] : []), mk(a + 1, "Einen Zentimeter zu viel.", "Zähle die Kästchen der waagerechten Kante noch einmal – nicht die Gitterlinien – und teile dann durch zwei.")] })),
    text("Höhe: ", num(c, { unit: "cm", mistakes: [mk(2 * c, "Das sind Kästchen. 2 Kästchen = 1 cm.", kWhy), ...(a !== c ? [mk(a, "Das ist die Breite.", "Du hast die waagerechte Kante gemessen. Die Höhe ist die senkrechte Kante der Vorderfläche.")] : []), mk(c + 1, "Einen Zentimeter zu viel.", "Zähle die Kästchen der senkrechten Kante noch einmal – nicht die Gitterlinien – und teile dann durch zwei.")] })),
    text("Tiefe: ", num(b, { unit: "cm", mistakes: [
      ...(b % 2 === 0 ? [mk(b / 2, "Bei der Tiefe steht eine Kästchendiagonale für 1 cm – nicht zwei.", "Du hast die Diagonalen wie Kästchen durch zwei geteilt. Bei der schrägen Kante nach hinten steht aber jede Kästchendiagonale schon für einen ganzen Zentimeter.")] : []),
      mk(2 * b, "Eine Kästchendiagonale steht für 1 cm.", "Du hast die Tiefe verdoppelt. Zähle an der schrägen Kante einfach die Kästchendiagonalen – jede ist ein Zentimeter."),
      mk(b + 1, "Verzählt – zähle die Diagonalen noch einmal.", "Zähle an der schrägen Kante die Kästchendiagonalen noch einmal, von Ecke zu Ecke."),
    ] })),
  ];
  const intro: Content[] = [text(level === 2 ? "Hier siehst du einen Teil des Schrägbilds eines Quaders auf Karopapier (1 Kästchen = 5 mm)." : "Der Quader ist im Schrägbild auf Karopapier gezeichnet (1 Kästchen = 5 mm)."), fig(d.w + 2, d.h + 2, items)];
  const mainWorked: WorkedLine[] = [
    wl("Kästchen und Diagonalen", "Die Vorderfläche ist in wirklicher Größe gezeichnet: 2 Kästchen = 1 cm. Die Tiefe ist verkürzt: 1 Kästchendiagonale = 1 cm."),
    wl("Breite und Höhe", `Breite: ${2 * a} Kästchen : 2 = **${a} cm**. Höhe: ${2 * c} Kästchen : 2 = **${c} cm**.`),
    wl("Tiefe", `Tiefe: ${b} ${b === 1 ? "Kästchendiagonale" : "Kästchendiagonalen"} = **${b} cm**.`, [cuboidShow(a, b, c, `${2 * a} Kästchen`, `${b} Diag.`, `${2 * c} K.`)]),
  ];
  const main = withWorked(step("Welche Maße hat der Quader?", gaps, "Breite und Höhe der Vorderfläche: 2 Kästchen = 1 cm. Tiefe: 1 Kästchendiagonale = 1 cm.", `Breite ${2 * a} Kästchen = ${a} cm, Höhe ${2 * c} Kästchen = ${c} cm, Tiefe ${b} Diagonalen = ${b} cm.`), mainWorked);
  if (level === 2) return { intro, steps: [main] };
  const cnt = (v: number, what: string): Mistake[] => [
    mk(v + 1, "Zähle Kästchen, nicht Gitterlinien.", `Du hast wohl die Gitterlinien gezählt, auch die am Anfang. Zähle die Kästchen ${what} einzeln – der Startpunkt zählt nicht mit.`),
    mk(v - 1, "Verzählt – zähle noch einmal.", `Zähle die Kästchen ${what} noch einmal genau, am besten mit dem Finger.`),
    ...(v % 2 === 0 ? [mk(v / 2, "Hier sind Kästchen gefragt, noch keine cm.", "Du hast schon in Zentimeter umgerechnet. In diesem Schritt zählst du nur die Kästchen.")] : []),
  ];
  return {
    intro,
    steps: [
      withWorked(step("Zähle im Schrägbild.", [text("Die Vorderfläche ist ", num(2 * a, { mistakes: cnt(2 * a, "an der waagerechten Kante") }), " Kästchen breit und ", num(2 * c, { mistakes: cnt(2 * c, "an der senkrechten Kante") }), " Kästchen hoch. Die Kante nach hinten ist ", num(b, { mistakes: [
        mk(2 * b, "Zähle Diagonalen, nicht Kästchen.", "Die schräge Kante geht durch jedes Kästchen genau von Ecke zu Ecke. Zähle, wie viele solche Kästchendiagonalen es sind."),
        mk(b + 1, "Verzählt – zähle die Diagonalen noch einmal.", "Zähle die Kästchendiagonalen noch einmal, von Ecke zu Ecke – der Startpunkt zählt nicht mit."),
      ] }), " Kästchendiagonalen lang.")], "Wie viele Kästchen liegen an der waagerechten Kante der Vorderfläche?", `${2 * a} Kästchen breit, ${2 * c} Kästchen hoch, ${b} Diagonalen tief.`), [
        wl("Kästchen zählen", "Zähle an der waagerechten Kante der Vorderfläche die Kästchen, dann an der senkrechten Kante."),
        wl("Breite und Höhe", `Breite: **${2 * a} Kästchen**, Höhe: **${2 * c} Kästchen**.`),
        wl("Tiefe zählen", `An der schrägen Kante nach hinten zählst du die Kästchendiagonalen: **${b}**.`, [cuboidShow(a, b, c, `${2 * a} Kästchen`, `${b} Diag.`, `${2 * c} K.`)]),
      ]),
      main,
    ],
  };
}

function schraegbildZeichnen(level: Level, rng: Rng): Draft {
  let a: number, b: number, c: number, frontInfo: string;
  if (level === 1) { a = b = c = pick(rng, [2, 3, 4]); frontInfo = `Würfel mit der Kantenlänge ${a} cm`; }
  else if (level === 2) { [a, b, c] = [randInt(rng, 3, 6), randInt(rng, 2, 4), randInt(rng, 2, 4)]; if (a === b && b === c) a++; frontInfo = `Quader: ${a} cm breit, ${b} cm tief, ${c} cm hoch`; }
  else {
    const dims = sample(rng, [2, 3, 4, 5], 3);
    [a, b, c] = dims;
    frontInfo = `Quader mit den Kantenlängen ${[...dims].sort((x, y) => y - x).join(" cm, ")} cm. Die Fläche, die ${a} cm breit und ${c} cm hoch ist, soll vorn sein`;
  }
  const A: Pt = [randInt(rng, 1, 3), randInt(rng, 1, 3)];
  const B: Pt = [A[0] + 2 * a, A[1]], C: Pt = [A[0] + 2 * a, A[1] + 2 * c], D: Pt = [A[0], A[1] + 2 * c];
  const t: Pt = [b, b];
  const E = add(A, t), F = add(B, t), G = add(C, t), H = add(D, t);
  const xMax = Math.max(G[0] + 1, 10), yMax = Math.max(G[1] + 1, 10);
  const all: Record<string, Pt> = { A, B, C, D, E, F, G, H };
  const givenNames = level === 3 ? ["A", "B"] : ["A", "B", "C", "D"];
  const placeNames = level === 1 ? pick(rng, [["F", "G", "H"], ["E", "F", "G", "H"]]) : level === 2 ? ["E", "F", "G", "H"] : ["C", "G"];
  const polys = level === 3 ? [{ points: [A, B] }] : [{ points: [A, B, C, D] }];
  const edges = ["AE", "EF", "EH", "BF", "FG", "GH", "CG", "DH"];
  const front: Record<string, string> = { E: "A", F: "B", G: "C", H: "D" };
  const answers = placeNames.map((n) => all[n]);
  const placeMs = (n: string): { at: Pt; message: string; why: string }[] => {
    const cands: [Pt, string, string][] = [];
    if (front[n]) {
      const P0 = all[front[n]];
      const fn = front[n];
      if (b % 2 === 0) cands.push([add(P0, [b / 2, b / 2]), "Die Tiefe nur einmal verkürzen.", `Du hast die Tiefe zweimal verkürzt. Die Verkürzung steckt schon darin, dass du Kästchendiagonalen statt Kästchen nimmst: 1 cm Tiefe = 1 Kästchendiagonale, also 1 nach rechts und 1 nach oben.`]);
      cands.push([add(P0, [2 * b, 2 * b]), "Die Tiefe wird verkürzt.", `Du bist von ${fn} aus doppelt so weit nach hinten gegangen wie nötig. Die Tiefe wird verkürzt: 1 cm entspricht einer Kästchendiagonale, also 1 nach rechts und 1 nach oben.`]);
      cands.push([add(P0, [b, 0]), "Nach hinten geht es schräg.", `Du bist von ${fn} aus nur waagerecht gegangen. Dann läge die Tiefe genau auf der Breite, und man könnte die Kante nach hinten nicht mehr von der Vorderkante unterscheiden. Jede Kästchendiagonale geht von Ecke zu Ecke durch ein Kästchen – also gleichzeitig nach rechts und nach oben.`]);
      cands.push([add(P0, [0, b]), "Nach hinten geht es schräg.", `Du bist von ${fn} aus nur senkrecht gegangen. Dann läge die Tiefe genau auf der Höhe, und man könnte sie nicht mehr von einer Höhenkante unterscheiden. Jede Kästchendiagonale geht von Ecke zu Ecke durch ein Kästchen – also gleichzeitig nach rechts und nach oben.`]);
      cands.push([add(P0, [2 * b, b]), "Die Kante nach hinten ist nicht unter 45°.", `Du bist doppelt so weit nach rechts wie nach oben gegangen. Die Kante nach hinten muss genau schräg durch die Kästchen laufen: gleich viele Schritte nach rechts wie nach oben.`]);
      cands.push([add(P0, [b, -b]), "Nach hinten geht es nach rechts oben.", `Du bist von ${fn} aus nach rechts unten gegangen. Im Schrägbild zeigt die Tiefe nach rechts oben.`]);
    } else if (n === "C") {
      cands.push([add(B, [0, c]), "1 cm sind 2 Kästchen.", `Die Höhe wird in wirklicher Länge gezeichnet: 1 cm = 2 Kästchen. Du bist von B aus nur halb so weit nach oben gegangen.`]);
      cands.push([add(B, [0, 2 * b]), "Das ist die falsche Kante.", "Du hast mit der falschen Zahl gerechnet. Vorn liegt die Fläche, die so breit ist wie AB – die Höhe dieser Fläche steht im Text."]);
      cands.push([add(A, [0, 2 * c]), "C liegt über B, nicht über A.", "Die Ecken der Vorderfläche heißen ringsherum A, B, C, D. C liegt deshalb senkrecht über B."]);
    }
    const out: { at: Pt; message: string; why: string }[] = [];
    for (const [at, message, why] of cands) {
      if (at[0] < 0 || at[1] < 0 || at[0] > xMax || at[1] > yMax || answers.some((q) => eqPt(q, at)) || Object.values(all).some((q) => eqPt(q, at)) || out.some((o) => eqPt(o.at, at))) continue;
      out.push({ at, message, why });
    }
    return out;
  };
  const fullPolys = [{ points: [A, B, C, D] }, { points: [B, F, G, C] }, { points: [D, C, G, H] }];
  const solved: Content = { t: "coord", xMax, yMax, polygons: fullPolys, points: Object.entries(all).map(([n, p]) => ({ at: p, label: n })), lines: [{ points: [A, E], dashed: true }, { points: [E, F], dashed: true }, { points: [E, H], dashed: true }] };
  const edgeWhy: Record<string, string> = {
    BF: "BF ist die untere Kante der rechten Seitenfläche. Die rechte Seite siehst du, wenn du von vorn rechts oben schaust.",
    FG: "FG ist die hintere Kante der rechten Seitenfläche. Die rechte Seite siehst du.",
    GH: "GH ist die hintere Kante der Deckfläche. Die Deckfläche siehst du von oben.",
    CG: "CG ist die Kante zwischen Deckfläche und rechter Seitenfläche – beide siehst du.",
    DH: "DH ist die linke Kante der Deckfläche. Die Deckfläche siehst du von oben.",
  };
  return {
    intro: [text(`${frontInfo}. Im Koordinatensystem ist 1 Einheit ein Kästchen: 1 cm = 2 Kästchen, in die Tiefe 1 cm = 1 Kästchendiagonale (1 nach rechts, 1 nach oben).`)],
    steps: [
      withWorked(step(
        `Setze die Eckpunkte ${placeNames.join(", ")} des Schrägbilds.`,
        [{ t: "coord", xMax, yMax, polygons: polys, points: givenNames.map((n) => ({ at: all[n], label: n })), place: placeNames.map((n) => ({ gap: "gridpoint" as const, label: n, answer: all[n], mistakes: placeMs(n) })) }],
        level === 3 ? `Erst die Vorderfläche: ${a} cm breit, ${c} cm hoch. Dann ${b} cm in die Tiefe: ${b}-mal 1 nach rechts und 1 nach oben.` : `Jeder hintere Punkt liegt ${b} Kästchendiagonalen hinter dem vorderen: ${b} nach rechts und ${b} nach oben.`,
        placeNames.map((n) => `${n}(${all[n][0]}|${all[n][1]})`).join(", "),
      ), [
        ...(level === 3 ? [wl("Vorderfläche", `Zuerst die Vorderfläche: Sie ist ${a} cm breit und ${c} cm hoch, also ${2 * a} Kästchen breit und ${2 * c} Kästchen hoch. C liegt ${2 * c} Kästchen über B: C(${C[0]}|${C[1]}).`)] : [wl("Vorderfläche", `Die Vorderfläche ABCD ist schon gezeichnet (${2 * a} Kästchen breit, ${2 * c} Kästchen hoch).`)]),
        wl("Hintere Punkte", `Die Tiefe ist ${b} cm. Jeder hintere Punkt liegt ${b} Kästchendiagonalen hinter dem vorderen: **${b} nach rechts und ${b} nach oben**.`),
        wl("Punkte setzen", placeNames.filter((n) => front[n]).map((n) => `${front[n]}(${all[front[n]][0]}|${all[front[n]][1]}) → **${n}(${all[n][0]}|${all[n][1]})**`).join(" · "), [{ t: "coord", xMax, yMax, polygons: fullPolys, points: Object.entries(all).map(([nn, pp]) => ({ at: pp, label: nn })) }]),
      ]),
      withWorked(step(
        "Welche Kanten sind im Schrägbild verdeckt und werden gestrichelt? Wähle alle aus.",
        [{ t: "coord", xMax, yMax, polygons: fullPolys, points: Object.entries(all).map(([n, p]) => ({ at: p, label: n })) }, withMissing(withOptFn(multiChoice(rng, ["AE", "EF", "EH"], edges), (o) => [`Kante ${o} ist sichtbar.`, `${edgeWhy[o]} Verdeckt sind nur Kanten, die ausschließlich zu Flächen gehören, die du nicht siehst: Rückseite, Unterseite und linke Seite.`]), (o) => [`Auch ${o} ist verdeckt.`, `Die Kante ${o} führt zur Ecke E hinten links unten. Sie gehört nur zu Flächen, die du nicht siehst: Rückseite, Unterseite oder linke Seite.`])],
        `Suche die Ecke, zu der die ${b} cm tiefe Kante führt: Welche drei Kanten treffen sich dort?`,
        "Verdeckt sind die Kanten AE, EF und EH – sie treffen sich in der hinteren Ecke E.",
      ), [
        wl("Sichtbare Flächen", "Beim Schrägbild schaust du von vorn rechts oben. Du siehst die Vorderfläche, die Deckfläche und die rechte Seitenfläche."),
        wl("Verdeckte Ecke", "Nicht sichtbar sind Rückseite, Unterseite und linke Seite. Sie treffen sich in der Ecke hinten links unten: E."),
        wl("Verdeckte Kanten", "Verdeckt sind die drei Kanten an E: **AE, EF und EH**.", [solved]),
      ]),
    ],
  };
}

/** Drehungen, die einen Quader mit den Kantenlängen dims auf sich abbilden (Achsen nur bei gleichen Längen tauschen) */
function boxRotations(dims: number[]): number[][][] {
  return ROTATIONS.filter((R) =>
    dims.every((d, i) => {
      const j = R.findIndex((row) => row[i] !== 0);
      return d === dims[j];
    })
  );
}

/** Stufe 2: Quadernetz mit verschiedenen Flächengrößen – die Größen der sichtbaren Flächen verraten die Lage. */
function schraegbildNetzZuordnenQuader(rng: Rng): Draft {
  for (let attempt = 0; attempt < 400; attempt++) {
    const dims = boxDims(rng, false, 4);
    const faces = validBoxNet(rng, dims);
    const fold = foldNet(faces);
    if (fold.verdict !== "ok") continue;
    const symbols = shuffle(rng, ["1", "2", "3", "4", "5", "6"]);
    const sym = (i: number) => symbols[i];
    const VIS: V3[] = [[0, -1, 0], [0, 0, 1], [1, 0, 0]]; // vorn, oben, rechts
    const drawingOf = (R: number[][]) => VIS.map((v) => {
      const i = fold.normals.findIndex((n) => key3(rotate(R, n)) === key3(v));
      return i >= 0 ? sym(i) : "";
    });
    const key = (d: string[]) => d.join("|");
    const rotations = boxRotations(dims);
    const valid = new Set(rotations.map((R) => key(drawingOf(R))));
    const correct = drawingOf(pick(rng, rotations));
    if (correct.some((s) => !s)) continue;
    const opposite = (a2: string, b2: string) => {
      const i = symbols.indexOf(a2), j = symbols.indexOf(b2);
      if (i < 0 || j < 0) return false;
      return key3(fold.normals[i]) === key3(neg3(fold.normals[j]));
    };
    const tries: string[][] = [
      [correct[2], correct[1], correct[0]],
      [correct[1], correct[0], correct[2]],
      [correct[0], correct[2], correct[1]],
    ];
    for (let i = 0; i < 3; i++) {
      const oi = symbols.indexOf(correct[i]);
      if (oi < 0) continue;
      const op = fold.normals.findIndex((n2) => key3(n2) === key3(neg3(fold.normals[oi])));
      if (op < 0) continue;
      for (let j = 0; j < 3; j++) if (j !== i) { const d = [...correct]; d[j] = symbols[op]; tries.push(d); }
    }
    const distractors = new Map<string, string[]>();
    for (const d of shuffle(rng, tries)) {
      if (new Set(d).size !== 3) continue;
      if (valid.has(key(d)) || key(d) === key(correct)) continue;
      distractors.set(key(d), d);
      if (distractors.size >= 2) break;
    }
    if (distractors.size < 2) continue;
    const options = shuffle(rng, [correct, ...distractors.values()]);
    const a = dims[0], b = dims[1], c = dims[2];
    const subs: Sub[] = options.map((d, k) => {
      const cs = cuboidSegs(a, b, c);
      const k2 = cs.corners;
      const center = (ps: Pt[]) => mul(ps.reduce((s, p) => add(s, p), [0, 0] as Pt), 1 / ps.length);
      const fc = [[k2.A, k2.B, k2.C, k2.D], [k2.D, k2.C, k2.G, k2.H], [k2.B, k2.F, k2.G, k2.C]];
      const centers = fc.map(center);
      const items: FigureItem[] = fc.map((f) => poly(f, { fill: true }));
      d.forEach((s, i) => { if (s) items.push(txt(centers[i], s)); });
      return { items, w: cs.w, h: cs.h, label: LETTERS_ABC[k] };
    });
    const g = arrange(subs, 3, 3);
    const netD = facesItems(faces, symbols);
    const right = LETTERS_ABC[options.indexOf(correct)];
    const oppPairs: string[] = [];
    symbols.forEach((s, i) => { const j = fold.normals.findIndex((n2) => key3(n2) === key3(neg3(fold.normals[i]))); if (j > i) oppPairs.push(`${s} und ${symbols[j]}`); });
    const ms: OptWhy[] = options.map((dd, k): OptWhy | null => {
      if (dd === correct) return null;
      const vis = dd.filter(Boolean);
      const bad = vis.find((x) => vis.some((y) => opposite(x, y)));
      if (bad) { const other = vis.find((y) => opposite(bad, y))!; return [LETTERS_ABC[k], `Bei Bild ${LETTERS_ABC[k]} sieht man zwei gegenüberliegende Flächen.`, `Bei Bild ${LETTERS_ABC[k]} sind ${bad} und ${other} gleichzeitig zu sehen. Im Netz liegen diese beiden Flächen einander gegenüber – am Quader kann man sie nie zusammen sehen.`]; }
      return [LETTERS_ABC[k], `Bei Bild ${LETTERS_ABC[k]} passt die Anordnung nicht zu den Flächengrößen.`, `Bei Bild ${LETTERS_ABC[k]} sind die Flächen Nachbarn, passen aber nicht zu den Größen der Quaderflächen: Oben liegt eine ${a} cm × ${b} cm große Fläche, vorn eine ${a} cm × ${c} cm große, rechts eine ${b} cm × ${c} cm große. Vergleiche die Flächengrößen im Netz mit den Flächen im Bild.`];
    }).filter((x): x is OptWhy => !!x);
    const dimsText = `${a} cm breit, ${b} cm tief und ${c} cm hoch`;
    return {
      intro: [text(`Das Netz lässt sich zu einem Quader falten (${dimsText}). 1 Kästchen entspricht 1 cm. Alle Flächen sind beschriftet.`), fig(netD.w + 1, netD.h + 1, netD.items.map((i) => shiftItemSimple(i, 0.5, 0.5)), false)],
      steps: [withWorked({ ...step(
        "Welches Schrägbild zeigt den gefalteten Quader?",
        [fig(g.width, g.height, g.items, false), withOpt({ t: "choice", options: ["A", "B", "C"], answer: [LETTERS_ABC.indexOf(right)] }, ms)],
        `Nimm im Schrägbild die Fläche oben: Sie ist ${a} cm × ${b} cm groß. Welche Netzflächen haben diese Maße?`,
        `Richtig ist ${right}.`,
      ), hintRetry: `Vorn ist die Fläche ${a} cm × ${c} cm groß, rechts ${b} cm × ${c} cm.${a === b || a === c || b === c ? " Sind zwei Flächen gleich groß, hilft die Lage im Netz: Welche Flächen stoßen dort aneinander?" : " Suche diese Maße im Netz und vergleiche die Zahlen mit den Bildern."}` }, [
        wl("Flächengrößen ordnen", `Der Quader ist ${dimsText}. Vorn liegt eine ${a} cm × ${c} cm große Fläche, oben eine ${a} cm × ${b} cm große, rechts eine ${b} cm × ${c} cm große.`),
        wl("Gegenüberliegende Flächen", `Suche im Netz die gegenüberliegenden Flächen. ${oppPairs.length ? `Hier: ${oppPairs.join(", ")}. ` : ""}Zwei gegenüberliegende Flächen sieht man nie gleichzeitig.`),
        wl("Bilder prüfen", options.map((dd, k) => `${LETTERS_ABC[k]}: ${dd === correct ? "passt" : "falsch angeordnet"}`).join(" · ") + ` → **Bild ${right}**.`),
      ])],
    };
  }
  throw new Error("schraegbildNetzZuordnenQuader");
}

function schraegbildNetzZuordnen(level: Level, rng: Rng): Draft {
  if (level === 2) return schraegbildNetzZuordnenQuader(rng);
  for (let attempt = 0; attempt < 400; attempt++) {
    const cells = randomOrientation(rng, pick(rng, CUBE_NETS));
    const geo = cubeNetGeometry(cells);
    const symbols = shuffle(rng, ["1", "2", "3", "4", "5", "6"]);
    const marked = level === 1 ? sample(rng, [0, 1, 2, 3, 4, 5], 3) : [0, 1, 2, 3, 4, 5];
    const faceSym = (i: number) => (marked.includes(i) ? symbols[i] : "");
    const VIS: V3[] = [[0, -1, 0], [0, 0, 1], [1, 0, 0]]; // vorn, oben, rechts
    const drawingOf = (R: number[][]) => VIS.map((v) => faceSym(geo.normals.findIndex((n) => key3(rotate(R, n)) === key3(v))));
    const realizable = (d: string[]) => ROTATIONS.some((R) => drawingOf(R).every((s, i) => s === d[i]));
    const key = (d: string[]) => d.join("|");
    // Stufe 3: eine farbig markierte Netzkante verläuft am Würfel nach hinten (in die Tiefe)
    let markedEdge: NetEdge | null = null;
    let edgeDir: V3 | null = null;
    const okSet = new Set<string>();
    let correct: string[];
    if (level === 3) {
      markedEdge = pick(rng, geo.edges);
      const me = markedEdge;
      const partnerEdge = geo.edges.find((o) => o !== me && o.edge3 === me.edge3);
      const cellOf = (e: NetEdge): number => {
        const m = mul(add(e.a, e.b), 0.5);
        const c: Cell = [Math.floor(m[0] - e.out[0] / 2), Math.floor(m[1] - e.out[1] / 2)];
        return cells.findIndex((cc) => cc[0] === c[0] && cc[1] === c[1]);
      };
      const i1 = cellOf(me);
      const i2 = partnerEdge ? cellOf(partnerEdge) : -1;
      if (i1 < 0 || i2 < 0) continue;
      edgeDir = cross3(geo.normals[i1], geo.normals[i2]);
      const seen = new Set<string>();
      const ok: [string, string[]][] = [];
      for (const R of ROTATIONS) {
        const d = drawingOf(R);
        const k2 = key(d);
        if (seen.has(k2)) continue;
        seen.add(k2);
        if (Math.abs(rotate(R, edgeDir!)[1]) === 1) { okSet.add(k2); ok.push([k2, d]); }
      }
      if (!ok.length) continue;
      correct = pick(rng, ok)[1];
    } else {
      correct = drawingOf(pick(rng, ROTATIONS));
    }
    if (correct.filter(Boolean).length < 2) continue;
    const distractors = new Map<string, string[]>();
    const tries: string[][] = [];
    // Spiegelbild (zwei sichtbare Flächen vertauscht)
    tries.push([correct[2], correct[1], correct[0]], [correct[1], correct[0], correct[2]], [correct[0], correct[2], correct[1]]);
    // gegenüberliegende Fläche statt einer Nachbarfläche
    for (let i = 0; i < 3; i++) {
      const fi = symbols.indexOf(correct[i]);
      if (fi < 0 || !marked.includes(fi)) continue;
      const op = faceSym(opposites(cells)[fi]);
      if (!op) continue;
      for (let j = 0; j < 3; j++) if (j !== i) { const d = [...correct]; d[j] = op; tries.push(d); }
    }
    if (level === 3) {
      // erst ein gespiegeltes (nicht faltbares) Bild, dann ein faltbares Bild, bei dem die farbige Kante nicht nach hinten verläuft
      for (const d of shuffle(rng, tries)) {
        if (new Set(d).size !== d.length || realizable(d) || key(d) === key(correct) || okSet.has(key(d))) continue;
        distractors.set(key(d), d);
        break;
      }
      const badTries = shuffle(rng, ROTATIONS.filter((R) => Math.abs(rotate(R, edgeDir!)[1]) !== 1));
      for (const R of badTries) {
        const d = drawingOf(R);
        if (d.some((s) => !s) || key(d) === key(correct) || okSet.has(key(d)) || distractors.has(key(d))) continue;
        distractors.set(key(d), d);
        break;
      }
    } else {
      for (const d of shuffle(rng, tries)) {
        if (new Set(d.filter(Boolean)).size !== d.filter(Boolean).length) continue;
        if (realizable(d) || key(d) === key(correct)) continue;
        distractors.set(key(d), d);
        if (distractors.size >= 2) break;
      }
    }
    if (distractors.size < 2) continue;
    const options = shuffle(rng, [correct, ...distractors.values()]);
    const S = 2;
    const subs: Sub[] = options.map((d, k) => {
      const cs = cuboidSegs(S, S, S);
      const k2 = cs.corners;
      const center = (ps: Pt[]) => mul(ps.reduce((s, p) => add(s, p), [0, 0] as Pt), 1 / ps.length);
      const faces = [[k2.A, k2.B, k2.C, k2.D], [k2.D, k2.C, k2.G, k2.H], [k2.B, k2.F, k2.G, k2.C]];
      const centers = faces.map(center);
      const items: FigureItem[] = faces.map((f) => poly(f, { fill: true }));
      d.forEach((s, i) => { if (s) items.push(txt(centers[i], s)); });
      return { items, w: cs.w, h: cs.h, label: LETTERS_ABC[k] };
    });
    const g = arrange(subs, 3, 3);
    const netD = cellsItems(cells, 2, cells.map((_, i) => faceSym(i) || null));
    const edgeItem: FigureItem[] = markedEdge ? [seg([markedEdge.a[0] * 2 + 0.5, markedEdge.a[1] * 2 + 0.5], [markedEdge.b[0] * 2 + 0.5, markedEdge.b[1] * 2 + 0.5], { color: "coral" })] : [];
    const right = LETTERS_ABC[options.indexOf(correct)];
    const oppIdx = opposites(cells);
    const symOpp = (a2: string, b2: string) => { const i = symbols.indexOf(a2), j = symbols.indexOf(b2); return i >= 0 && j >= 0 && marked.includes(i) && marked.includes(j) && oppIdx[i] === j; };
    const oppPairs = marked.filter((i) => marked.includes(oppIdx[i]) && i < oppIdx[i]).map((i) => `${symbols[i]} und ${symbols[oppIdx[i]]}`);
    const ms: OptWhy[] = options.map((dd, k): OptWhy | null => {
      if (dd === correct) return null;
      if (level === 3 && !okSet.has(key(dd)) && realizable(dd)) {
        return [LETTERS_ABC[k], `Bei Bild ${LETTERS_ABC[k]} verläuft die farbige Kante nicht nach hinten.`, `Die farbige Kante des Netzes muss am fertigen Würfel in die Tiefe zeigen – so wie die Kanten, die im Schrägbild schräg nach hinten oben laufen. Bei Bild ${LETTERS_ABC[k]} zeigt sie in eine andere Richtung. Drehe den Würfel in Gedanken so, dass die farbige Kante nach hinten zeigt, und lies dann die sichtbaren Flächen ab.`];
      }
      const vis = dd.filter(Boolean);
      const bad = vis.find((x) => vis.some((y) => symOpp(x, y)));
      if (bad) { const other = vis.find((y) => symOpp(bad, y))!; return [LETTERS_ABC[k], `Bei Bild ${LETTERS_ABC[k]} sieht man zwei gegenüberliegende Flächen.`, `Bei Bild ${LETTERS_ABC[k]} sind ${bad} und ${other} gleichzeitig zu sehen. Im Netz liegen diese beiden Flächen einander gegenüber – am Würfel kann man sie nie zusammen sehen.`]; }
      return [LETTERS_ABC[k], `Bei Bild ${LETTERS_ABC[k]} ist die Reihenfolge gespiegelt.`, `Bei Bild ${LETTERS_ABC[k]} sind die Flächen Nachbarn, aber links und rechts vertauscht – wie im Spiegel. Rund um eine Würfelecke bleibt die Reihenfolge der drei Flächen beim Falten erhalten. Falte in Gedanken und prüfe, welche Fläche rechts neben der vorderen liegt.`];
    }).filter((x): x is OptWhy => !!x);
    return {
      intro: [text((level === 1 ? "Drei Flächen des Würfelnetzes sind beschriftet." : "Alle Flächen des Würfelnetzes sind beschriftet.") + (markedEdge ? " Die farbig markierte Kante verläuft am fertigen Würfel nach hinten." : "")), fig(netD.w + 1, netD.h + 1, [...netD.items.map((i) => shiftItemSimple(i, 0.5, 0.5)), ...edgeItem], false)],
      steps: [withWorked(step(
        "Welches Schrägbild zeigt den gefalteten Würfel?" + (level === 3 ? " Die farbige Kante verläuft nach hinten." : ""),
        [fig(g.width, g.height, g.items, false), withOpt({ t: "choice", options: ["A", "B", "C"], answer: [LETTERS_ABC.indexOf(right)] }, ms)],
        level === 3 ? "Drehe den Würfel in Gedanken so, dass die farbige Kante nach hinten zeigt. Passt dann die Reihenfolge der drei Flächen?" : "Vergleiche die drei sichtbaren Flächen mit dem Netz: Liegen zwei davon gegenüber?",
        `Richtig ist ${right}.`,
      ), [
        wl("Gegenüberliegende Flächen", `Suche im Netz die gegenüberliegenden Flächen – in einer geraden Reihe aus drei Quadraten sind es das erste und das dritte. ${oppPairs.length ? `Hier: ${oppPairs.join(", ")}. ` : ""}Zwei gegenüberliegende Flächen sieht man im Schrägbild nie gleichzeitig.`),
        wl("Flächen an der Ecke", "Im Schrägbild siehst du drei Flächen, die an einer Ecke zusammenstoßen: vorn, oben, rechts. Ihre Reihenfolge rund um die Ecke bleibt beim Falten erhalten – ein gespiegeltes Bild passt nicht."),
        ...(level === 3 ? [wl("Farbige Kante", "Die farbig markierte Kante ist eine Kante des Würfels. Falte den Würfel in Gedanken und drehe ihn so, dass diese Kante nach hinten zeigt – parallel zu den Tiefenkanten des Schrägbilds. Erst dann liest du ab, welche Flächen vorn, oben und rechts liegen.")] : []),
        wl("Bilder prüfen", options.map((dd, k) => `${LETTERS_ABC[k]}: ${dd === correct ? "passt" : ms.find((m) => m[0] === LETTERS_ABC[k])?.[1].includes("gegenüberliegende") ? "zwei gegenüberliegende Flächen zu sehen" : ms.find((m) => m[0] === LETTERS_ABC[k])?.[1].includes("farbige") ? "farbige Kante läuft nicht nach hinten" : "gespiegelt"}`).join(" · ") + ` → **Bild ${right}**.`),
      ])],
    };
  }
  throw new Error("schraegbildNetzZuordnen");
}

// Würfelgebäude und Ansichten --------------------------------------------------

const DIR_TEXT = { front: "von vorn", top: "von oben", right: "von rechts" } as const;

function allCubesVisible(cells: V3[]): boolean {
  const has = new Set(cells.map(key3));
  return cells.every((c) => {
    const faces: V3[] = [];
    if (!has.has(key3([c[0], c[1] - 1, c[2]]))) faces.push([c[0] + 0.5, c[1], c[2] + 0.5]);
    if (!has.has(key3([c[0], c[1], c[2] + 1]))) faces.push([c[0] + 0.5, c[1] + 0.5, c[2] + 1]);
    if (!has.has(key3([c[0] + 1, c[1], c[2]]))) faces.push([c[0] + 1, c[1] + 0.5, c[2] + 0.5]);
    return faces.some((f) => !voxelOccluded(f, cells, [1, -1, 1]));
  });
}

/** Würfelgebäude isometrisch (Darstellung der Oberfläche: vorn = −y, rechts = +x, oben = +z) */
function cubesFigure(cells: V3[]): Content {
  const C = Math.cos(Math.PI / 6);
  const corners = cells.flatMap(([x, y, z]) => [0, 1].flatMap((dx) => [0, 1].flatMap((dy) => [0, 1].map((dz) => [x + dx, y + dy, z + dz]))));
  const xs = corners.map(([x, y]) => (x + y) * C * 2);
  const ys = corners.map(([x, y, z]) => ((x - y) * 0.5 - z) * 2);
  return fig(Math.max(...xs) - Math.min(...xs) + 2, Math.max(...ys) - Math.min(...ys) + 2, [{ k: "cubes", cells }], false);
}

function randomBuilding(rng: Rng, n: number): V3[] {
  for (;;) {
    const cells: V3[] = [[0, 0, 0]];
    const has = new Set([key3([0, 0, 0])]);
    while (cells.length < n) {
      const base = pick(rng, cells);
      const d = pick(rng, [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, 1]] as V3[]);
      const c = add3(base, d);
      if (c[2] < 0 || has.has(key3(c))) continue;
      if (c[2] > 0 && !has.has(key3([c[0], c[1], c[2] - 1]))) continue;
      cells.push(c);
      has.add(key3(c));
    }
    const minX = Math.min(...cells.map((c) => c[0])), minY = Math.min(...cells.map((c) => c[1]));
    const norm = cells.map((c) => [c[0] - minX, c[1] - minY, c[2]] as V3);
    const bx = Math.max(...norm.map((c) => c[0])) + 1, by = Math.max(...norm.map((c) => c[1])) + 1, bz = Math.max(...norm.map((c) => c[2])) + 1;
    if (bx * by * bz === n) continue; // kein Quader
    if (by > 2 || bx > 3 || bz > 3) continue;
    if (!allCubesVisible(norm)) continue;
    return norm;
  }
}

function ansichten(level: Level, rng: Rng): Draft {
  let cells: V3[];
  if (level === 1) {
    const [a, b, c] = sample(rng, [1, 2, 3], 3);
    cells = boxCells(a, b, c);
  } else if (level === 2) {
    const k = randInt(rng, 2, 3);
    const depth = randInt(rng, 1, 2);
    const up = rng() < 0.5;
    cells = [];
    for (let i = 0; i < k; i++) cells.push(...boxCells(1, depth, up ? i + 1 : k - i, [i, 0, 0]));
  } else cells = randomBuilding(rng, randInt(rng, 4, 5));
  const dir = pick(rng, ["front", "top", "right"] as const);
  const vs = views(cells);
  const correct = vs[dir];
  const mirror = (cs: Cell[]) => { const m = Math.max(...cs.map((c) => c[0])); return cs.map(([h, v]) => [m - h, v] as Cell); };
  const pool: Cell[][] = [vs.front, vs.top, vs.right, mirror(correct), mirror(vs.front), mirror(vs.right), mirror(vs.top)];
  // Varianten mit einem Kästchen mehr/weniger
  for (let i = 0; i < 6; i++) {
    const cs = correct.map((c) => [...c] as Cell);
    if (rng() < 0.5 && cs.length > 2) cs.splice(randInt(rng, 0, cs.length - 1), 1);
    else { const b = pick(rng, cs); const nb: Cell = [b[0] + pick(rng, [1, -1, 0]), b[1] + pick(rng, [1, 0])]; if (nb[0] >= 0 && nb[1] >= 0 && !cs.some((c) => c[0] === nb[0] && c[1] === nb[1])) cs.push(nb); }
    pool.push(cs);
  }
  const ck = viewKey(correct);
  const distract = new Map<string, Cell[]>();
  for (const v of pool) {
    const k = viewKey(v);
    if (k !== ck && !distract.has(k)) distract.set(k, v);
  }
  const d3 = shuffle(rng, [...distract.values()]).slice(0, 3);
  const options = shuffle(rng, [correct, ...d3]);
  const subs = options.map((v, k) => { const vi = viewItems(v, 2); return { items: vi.items, w: vi.w, h: vi.h, label: LETTERS_ABC[k] }; });
  const g = arrange(subs, 4, 2);
  const right = LETTERS_ABC[options.indexOf(correct)];
  const body = cubesFigure(cells);
  const rule = {
    front: "Von vorn siehst du jede Spalte von links nach rechts – so hoch wie ihr höchster Würfel. Was dahinter liegt, ist verdeckt.",
    top: "Von oben siehst du jede besetzte Stelle der Grundfläche genau einmal, egal wie hoch dort gestapelt ist. Die vordere Reihe liegt im Bild unten.",
    right: "Von rechts siehst du jede Reihe von vorn nach hinten – so hoch wie ihr höchster Würfel. Was vorn ist, liegt im Bild links.",
  }[dir];
  const dirs = ["front", "top", "right"] as const;
  const ms: OptWhy[] = options.map((v, k): OptWhy | null => {
    if (v === correct) return null;
    const L = LETTERS_ABC[k];
    const key = viewKey(v);
    const other = dirs.find((dd) => dd !== dir && viewKey(vs[dd]) === key);
    if (other) return [L, `Bild ${L} zeigt den Körper ${DIR_TEXT[other]}.`, `Bild ${L} ist die Ansicht ${DIR_TEXT[other]}. Gefragt ist die Ansicht ${DIR_TEXT[dir]}. ${rule}`];
    if (viewKey(mirror(correct)) === key) return [L, `Bei Bild ${L} sind links und rechts vertauscht.`, `Bild ${L} ist gespiegelt. ${rule}`];
    if (dirs.some((dd) => viewKey(mirror(vs[dd])) === key)) return [L, `Bild ${L} ist gespiegelt.`, `Bild ${L} ist ein gespiegeltes Bild – so sieht man den Körper aus keiner Richtung. ${rule}`];
    if (v.length > correct.length) return [L, `Bei Bild ${L} sind es zu viele Kästchen.`, `Zähle, wie viele Kästchen man ${DIR_TEXT[dir]} sieht. ${rule}`];
    if (v.length < correct.length) return [L, `Bei Bild ${L} fehlen Kästchen.`, `Zähle, wie viele Kästchen man ${DIR_TEXT[dir]} sieht. ${rule}`];
    return [L, `Bei Bild ${L} liegt ein Kästchen an der falschen Stelle.`, `Vergleiche Spalte für Spalte. ${rule}`];
  }).filter((x): x is OptWhy => !!x);
  const maxX = Math.max(...cells.map((c) => c[0])), maxY = Math.max(...cells.map((c) => c[1]));
  const colH = (x: number) => Math.max(0, ...cells.filter((c) => c[0] === x).map((c) => c[2] + 1));
  const rowH = (y: number) => Math.max(0, ...cells.filter((c) => c[1] === y).map((c) => c[2] + 1));
  const detail = dir === "front"
    ? "Höhe der Spalten von links nach rechts: " + Array.from({ length: maxX + 1 }, (_, x) => colH(x)).join(", ") + "."
    : dir === "right"
      ? "Höhe der Reihen von vorn nach hinten (im Bild von links nach rechts): " + Array.from({ length: maxY + 1 }, (_, y) => rowH(y)).join(", ") + "."
      : `Die Grundfläche hat ${vs.top.length} besetzte Stellen – so viele Kästchen siehst du von oben.`;
  const cv = viewItems(correct, 2);
  const viewRetry = dir === "top"
    ? maxY > 0 ? "Zähle zuerst die besetzten Stellen in der vorderen Reihe. Wie viele sind es?" : undefined
    : dir === "front"
      ? maxX > 0 ? "Zähle zuerst die linke Spalte: Wie hoch ist sie?" : undefined
      : maxY > 0 ? "Zähle zuerst die vorderste Reihe: Wie hoch ist sie?" : undefined;
  const viewStep = withWorked({ ...step(
    `Welches Bild zeigt den Körper ${DIR_TEXT[dir]}?`,
    [fig(g.width, g.height, g.items, false), withOpt({ t: "choice", options: LETTERS_ABC.slice(0, options.length), answer: [LETTERS_ABC.indexOf(right)] }, ms)],
    dir === "top" ? "Von oben siehst du auf die Deckflächen. Die vordere Reihe liegt im Bild unten." : dir === "right" ? "Von rechts siehst du die rechten Seitenflächen. Was vorn ist, liegt im Bild links." : "Von vorn siehst du nur die Vorderflächen: Wie hoch ist jede Spalte?",
    `Richtig ist ${right}.`,
  ), ...(viewRetry ? { hintRetry: viewRetry } : {}) }, [
    wl("Regel der Ansicht", rule),
    wl("Ansicht bestimmen", detail, [fig(cv.w + 1, cv.h + 1, cv.items.map((i) => shiftItemSimple(i, 0.5, 0.5)), false)]),
    wl("Bild wählen", `Das ist **Bild ${right}**.`),
  ]);
  if (level < 3) return { intro: [text("Der Körper ist aus gleich großen Würfeln gebaut."), body], steps: [viewStep] };
  const maxZ = Math.max(...cells.map((c) => c[2]));
  const floors = Array.from({ length: maxZ + 1 }, (_, z) => cells.filter((c) => c[2] === z).length);
  const n = cells.length;
  const floorRetry = floors.length >= 3
    ? `Unten sind es ${floors[0]} Würfel, im nächsten Stockwerk ${floors[1]}. Zähle dann die Stockwerke darüber dazu.`
    : undefined;
  return {
    intro: [text("Der Körper ist aus gleich großen Würfeln gebaut. Kein Würfel ist ganz versteckt."), body],
    steps: [
      withWorked({ ...step("Aus wie vielen Würfeln besteht der Körper?", [text("Würfel: ", num(n, { mistakes: [
        mk(vs.top.length, "Du hast nur die Grundfläche gezählt.", "Du hast gezählt, wie viele Stellen der Boden hat. Auf manchen Stellen stehen aber mehrere Würfel übereinander. Zähle Stockwerk für Stockwerk."),
        mk(vs.front.length, "Das sind nur die Würfel, die man von vorn sieht.", "Von vorn sieht man nicht alle Würfel – manche stehen dahinter. Zähle Stockwerk für Stockwerk, auch die hinteren."),
        mk(n - 1, "Würfel übersehen?", "Oft übersieht man Würfel, der hinten oder unter einem anderen steht. Zähle Stockwerk für Stockwerk."),
        mk(n + 1, "Doppelt gezählt?", "Vielleicht hast du einen Würfel doppelt gezählt. Zähle Stockwerk für Stockwerk und hake jeden Würfel im Kopf ab."),
      ] }))], "Zähle zuerst die Würfel im untersten Stockwerk, dann die darüber.", `${cells.length} Würfel.`), ...(floorRetry ? { hintRetry: floorRetry } : {}) }, [
        wl("Stockwerke", "Zähle Stockwerk für Stockwerk: erst die unterste Schicht, dann die darüber."),
        wl("Würfel je Stockwerk", floors.map((f, z) => `${z === 0 ? "Unten" : `Stockwerk ${z + 1}`}: ${f}`).join(" · ") + "."),
        wl("Zusammenzählen", `Zusammen: ${floors.join(" + ")} = **${n} Würfel**.`),
      ]),
      viewStep,
    ],
  };
}

// ===========================================================================

/**
 * Jeder Schritt bringt seinen Lösungsweg (worked, mit Titeln) und jede vorhergesehene Fehlvorstellung ihr Warum (why)
 * selbst mit. Stichwort, Regel, nächster Handgriff und Lösungsweg-Zeile der Fehlerkarte kommen aus der festen Tabelle
 * GUIDES (Fehlerarten in util-k3.ts, KINDS): je Block, Stufe und Schritt eine Fehlerart, für abweichende Meldungen
 * eine Sonderregel. Es wird nichts aus dem Aufgabentext geraten.
 */
type Row = number | string;
/** Zeile je Lücke: feste Zeile, Liste (Index = Nummer der Lücke im Schritt) oder Funktion der Lückennummer */
type RowSpec = Row | Row[] | ((gap: number) => Row);
/** Sonderregel: kommt einer der Texte in der Meldung der Fehlerkarte vor, gilt diese Fehlerart; Zeile −1 = Zeile der Lücke wie im Schritt */
type Special = [texts: string[], kind: string, row: RowSpec | -1];
/** Fehlerart des Schritts, Zeile im Lösungsweg (Index oder Titel; „A|B“ = erster vorhandener Titel; je Lücke), Sonderregeln */
type StepGuide = [kind: string, row: RowSpec, specials?: Special[]];
type Guide = { all?: StepGuide[]; 1?: StepGuide[]; 2?: StepGuide[]; 3?: StepGuide[] };

/** Zeilen, die ein Titel nicht gefunden haben (für die Prüfskripte) */
export const geoRowMisses: string[] = [];

function resolveRow(worked: WorkedLine[], row: Row, where: string): number {
  if (typeof row === "number") return Math.min(row, worked.length - 1);
  for (const title of row.split("|")) {
    const i = worked.findIndex((line) => line.title === title);
    if (i >= 0) return i;
  }
  if (geoRowMisses.length < 50) geoRowMisses.push(`${row} ← ${where}`);
  return worked.length - 1;
}

const rowOf = (spec: RowSpec, gap: number): Row => (typeof spec === "function" ? spec(gap) : Array.isArray(spec) ? spec[Math.min(gap, spec.length - 1)] : spec);

/** Eingaben einer Liste von Fehlerkarten einer Lücke: Zeile (Titel) und ggf. Fehlerart fest setzen */
const tagRow = <T extends object>(list: T[], row: string, kindKey?: string): T[] => list.map((m) => ({ ...m, row, ...(kindKey ? { kind: kindKey } : {}) }));

function completeGeoStep(source: Step, guide: StepGuide | undefined, blockId: string): Step {
  const worked = source.worked;
  if (!worked || worked.length < 2) throw new Error(`Lösungsweg (worked, mind. 2 Zeilen) fehlt: „${source.instruction}“ (${blockId})`);
  let gapNo = -1;
  const decorate = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(decorate);
    if (!value || typeof value !== "object") return value;
    const own = value as Record<string, unknown>;
    if ("gap" in own || own.t === "choice" || own.t === "match" || own.t === "sort") gapNo++;
    const gapHere = gapNo;
    const obj = Object.fromEntries(Object.entries(value).map(([key, child]) => [key, decorate(child)])) as Record<string, unknown>;
    const isMistake = typeof obj.message === "string" && ["value", "option", "order", "left", "count", "at"].some((key) => key in obj);
    if (!isMistake) return obj;
    if (!guide) throw new Error(`Keine Fehlerart für „${source.instruction}“ (${blockId})`);
    const message = String(obj.message);
    const special = guide[2]?.find(([texts]) => texts.some((t) => message.includes(t)));
    const kindKey = typeof obj.kind === "string" ? obj.kind : special ? special[1] : guide[0];
    const info = KINDS[kindKey];
    if (!info) throw new Error(`Unbekannte Fehlerart „${kindKey}“ (${blockId})`);
    const rowSpec: RowSpec = special && special[2] !== -1 ? special[2] : guide[1];
    const row = typeof obj.row === "number" ? obj.row : resolveRow(worked, typeof obj.row === "string" ? obj.row : rowOf(rowSpec, gapHere), `${blockId}: ${source.instruction}`);
    const { kind: _kind, ...rest } = obj;
    void _kind;
    const detail: Partial<Mistake> = {
      tag: typeof obj.tag === "string" ? obj.tag : info.tag,
      why: typeof obj.why === "string" ? obj.why : message,
      rule: typeof obj.rule === "string" ? obj.rule : info.rule,
      next: typeof obj.next === "string" ? obj.next : info.next,
      row,
      short: typeof obj.short === "string" ? obj.short : info.short,
    };
    return { ...rest, ...detail };
  };
  return { ...source, content: source.content.map((item) => decorate(item) as Content) };
}

/** Wird nach jedem Generator aufgerufen; weder Generator-Logik noch Zufallsfolge werden verändert. */
const block = (id: string, levels: Level[], generate: (level: Level, rng: Rng) => Draft, guide: Guide): BlockDef => {
  for (const list of [guide.all, guide[1], guide[2], guide[3]])
    for (const [kindKey, , specials] of list ?? []) for (const k of [kindKey, ...(specials ?? []).map((s) => s[1])]) if (!KINDS[k]) throw new Error(`Unbekannte Fehlerart „${k}“ (${id})`);
  return {
    id,
    levels,
    generate: (level, rng) => {
      const draft = generate(level, rng);
      const list = guide[level] ?? guide.all ?? [];
      return { ...draft, steps: draft.steps.map((s, i) => completeGeoStep(s, list[Math.min(i, list.length - 1)], id)) };
    },
  };
};

// Fehlerart je Block, Stufe und Schritt (siehe Kommentar bei `block`); Fehlerarten stehen in KINDS (util-k3.ts).
const ZUALLGEMEIN: Special = [["genauer", "nicht am genauesten"], "vier.zuallgemein", "Genaueste Bezeichnung"];
/** Pfeil ablesen: erste Lücke waagerecht, zweite senkrecht (zwei Lücken je Richtung: Zahl und Auswahl) */
const PFEIL_ROWS = (gap: number): Row => (gap < 2 ? "Waagerecht zählen|Kästchen zählen" : "Senkrecht zählen|Kästchen zählen");
const GUIDES: Record<string, Guide> = {
  "geo-strecke-strahl-gerade": {
    1: [["lin.enden", "Enden einzeln prüfen"], ["lin.art", "Merkregel", [[["vertauscht"], "lin.strahlname", "Namen bilden"]]]],
    2: [["lin.art", "Linienart zuordnen"]],
    3: [["lin.strahlname", "Anfangspunkt finden", [[["liegt nicht auf dem Strahl"], "lin.strahlseite", "Punkte auf dem Strahl"]]]],
  },
  "geo-strecken-messen": {
    1: [["mess.ablesen", "Endpunkt ablesen", [[["Millimeter"], "mess.einheit", "Länge angeben"]]]],
    2: [
      ["mess.stelle", ["Stelle des ersten Punkts", "Stelle des zweiten Punkts"], [[["in mm an"], "mess.einheit", "Zentimeter und Millimeter"]]],
      ["mess.differenz", "Länge berechnen", [[["Gefragt ist die Länge in mm"], "mess.einheit", "Ende minus Anfang"]]],
    ],
    3: [
      ["mess.stelle", ["Stelle des ersten Punkts", "Stelle des zweiten Punkts"], [[["in mm an"], "mess.einheit", "Zentimeter und Millimeter"]]],
      ["mess.differenz", "Länge berechnen", [[["Schreibe die Länge in cm"], "mess.einheit", "In cm umrechnen"]]],
    ],
  },
  "geo-strecken-zeichnen": {
    1: [["mess.abtragen", "Endpunkt setzen", [[["Millimeter, keine Zentimeter"], "mess.einheit", "Endpunkt setzen"]]]],
    all: [["mess.abtragen", "Endstelle berechnen", [[["gemessen, nicht von"], "mess.start", "Startpunkt bestimmen"], [["Millimeter fehlen"], "mess.mm", "Endstelle berechnen"]]]],
  },
  "geo-senkrecht-parallel-erkennen": {
    1: [["par.muster", "Muster vergleichen", [[["Kreuzung", "Winkel an der"], "sen.winkel", "Lage festhalten"], [["schneiden sich nie", "kreuzen sich"], "sen.parallel", "Muster vergleichen"]]]],
    all: [["par.muster", "Muster vergleichen", [[["kein rechter"], "sen.winkel", "Paare bestimmen"], [["schneiden sich nie"], "sen.parallel", "Paare bestimmen"]]]],
  },
  "geo-senkrecht-zeichnen": {
    1: [["sen.winkel", "Muster prüfen"]],
    all: [["sen.winkel", "Senkrechte Richtung", [[["geht nicht durch"], "sen.bedingungen", "Passende Geraden finden"], [["ist parallel"], "sen.parallel", "Senkrechte Richtung"]]]],
  },
  "geo-parallel-zeichnen": {
    1: [["par.richtung", "Parallele Richtung", [[["geht nicht durch"], "sen.bedingungen", "Passende Geraden finden"], [["ist senkrecht"], "sen.parallel", "Parallele Richtung"]]]],
    2: [["par.abstand", "Abstände bestimmen"]],
    3: [["par.richtung", "Parallele Richtung|Abstand messen", [[["zu weit", "zu nah", "anderen Abstand"], "par.abstand", "Abstände bestimmen"], [["geht nicht durch"], "sen.bedingungen", "Passende Geraden finden"], [["ist senkrecht"], "sen.parallel", "Parallele Richtung"]]]],
  },
  "geo-abstand-bestimmen": {
    1: [["abst.kuerzeste", "Rechter Winkel"]],
    2: [["abst.zaehlen", "Kästchen zählen", [[["mm", "Zentimeter", "Millimeter"], "abst.umrechnen", "In mm umrechnen"]]]],
    3: [["par.abstand", "Abstände bestimmen"], ["abst.parallelen", "Zwei Parallelen", [[["beide Seiten", "verschiedenen Seiten"], "abst.seiten", "Andere Seite"]]]],
  },
  "geo-lagebeziehungen-folgern": {
    1: [["lage.skizze", "Angaben einzeichnen", [[["Senkrechte zur selben"], "lage.zweisenkrechte", "Lage ablesen"]]]],
    2: [["lage.kette", "Richtungen sortieren"]],
    3: [["lage.gegenbeispiel", "Beispiel prüfen"], ["lage.begruendung", "Begründung wählen"]],
  },
  "verschiebung-pfeil-ablesen": {
    1: [["vs.zaehlen", "Kästchen zählen", [[["Lücke", "Größe der Figur"], "vs.paar", "Punkt und Bildpunkt"], [["Andersherum"], "vs.richtung", "Verschiebung angeben"]]]],
    2: [["vs.zaehlen", PFEIL_ROWS, [[["Lücke", "Größe der Figur"], "vs.paar", -1], [["Andersherum"], "vs.richtung", -1], [["nach rechts oder links", "nach oben oder unten"], "vs.komponente", -1]]]],
    3: [
      ["vs.zuordnung", "Alle Punkte zuordnen"],
      ["vs.zaehlen", PFEIL_ROWS, [[["Lücke", "Größe der Figur"], "vs.paar", -1], [["Andersherum"], "vs.richtung", -1]]],
    ],
  },
  "verschiebung-figur-verschieben": {
    all: [["vs.laenge", "Pfeil ablesen", [[["fehlt noch"], "vs.komponente", "Bildpunkte berechnen"], [["Falsche Richtung"], "vs.richtung", "Pfeil ablesen"], [["vertauscht"], "vs.vertauscht", "Koordinatenregel"]]]],
  },
  "verschiebung-bandornament": {
    1: [["band.periode", "Verschiebung berechnen", [[["Gitterlinien", "Verzählt"], "vs.zaehlen", "Bis zur nächsten Figur"]]]],
    2: [["band.periode", "Verschiebung berechnen", [[["Gitterlinien", "Verzählt"], "vs.zaehlen", "Bis zur nächsten Figur"]]]],
    3: [
      ["band.grundfigur", "Figuren prüfen"],
      ["band.periode", "Verschiebung berechnen", [[["Gitterlinien", "Verzählt"], "vs.zaehlen", "Bis zur nächsten Figur"]]],
    ],
  },
  "vierecke-vielecke-benennen": {
    1: [["vier.ecken", "Ecken zählen"], ["vier.vieleck", "Vieleck benennen"]],
    2: [["vier.vieleck", "Figuren benennen"]],
    3: [["vier.teile", 1, [[["beide Reihen"], "vier.teile", 2]]]],
  },
  "vierecke-arten-erkennen": {
    1: [["vier.seiten-winkel", "Seiten vergleichen"], ["vier.fehlt", "Viereck prüfen", [ZUALLGEMEIN]]],
    2: [["vier.fehlt", "Figuren benennen", [[["genauer", "nicht am genauesten"], "vier.zuallgemein", "Figuren benennen"], [["mehr als"], "vier.lage", "Merkmale prüfen"]]]],
    3: [["vier.fehlt", "Art bestimmen", [ZUALLGEMEIN, [["mehr als"], "vier.lage", "Parallele und Winkel"]]]],
  },
  "vierecke-eigenschaften-zuordnen": {
    1: [["vier.pflicht", 1]],
    2: [["vier.satz", 1]],
    3: [["vier.fehlt", "Arten prüfen"]],
  },
  "vierecke-hierarchie": {
    1: [["vier.hierarchie", 1]],
    2: [["vier.hierarchie", 1]],
    3: [["vier.hierarchie", "Vergleich"], ["vier.begruendung", "Zusammenhang erklären"]],
  },
  "vierecke-ergaenzen": { all: [["erg.allgemein", 2, [
    [["falschen Seite"], "erg.falscheseite", 1], [["Reihenfolge"], "erg.reihenfolge", 0], [["Erst nach rechts"], "koord.vertauscht", 2],
    [["Parallelogramm, kein"], "erg.drachen", 0], [["gleich weit von AC", "Spiegelpunkt"], "erg.spiegel", 1],
    [["Von C aus in die falsche Richtung", "CD zu lang", "CD zu kurz", "CD nicht parallel", "so lang wie AB"], "erg.trapez", 2],
    [["verzählt", "Zur Seite gerutscht"], "erg.zaehlen", 2], [["übertragen", "Nachbarseite"], "erg.gegenseite", 2],
  ]]] },
  "vierecke-diagonalen": {
    1: [["diag.seite", "Seiten bestimmen"]],
    all: [["diag.eigenschaft", 2]],
  },
  "vierecke-diagonalen-anzahl": {
    1: [
      ["diag.ecke", ["Diagonalen von einer Ecke", "Dreiecke zählen"], [[["Anzahl der Ecken"], "diag.eckenzahl", -1], [["Dreiecke"], "diag.dreiecke", -1]]],
      ["diag.insgesamt", "Doppelt gezählt", [[["Anzahl der Ecken"], "diag.eckenzahl", "Alle Ecken zusammen"], [["Seiten mitgezählt"], "diag.seite", "Alle Ecken zusammen"], [["von einer Ecke aus"], "diag.ecke", "Alle Ecken zusammen"]]],
    ],
    2: [
      ["diag.ecke", ["Diagonalen von einer Ecke", "Dreiecke zählen"], [[["Anzahl der Ecken"], "diag.eckenzahl", -1], [["Dreiecke"], "diag.dreiecke", -1]]],
      ["diag.insgesamt", "Doppelt gezählt", [[["Anzahl der Ecken"], "diag.eckenzahl", "Alle Ecken zusammen"], [["Seiten mitgezählt"], "diag.seite", "Alle Ecken zusammen"], [["von einer Ecke aus"], "diag.ecke", "Alle Ecken zusammen"]]],
    ],
    3: [["diag.ecke", (g) => g % 3, [[["Anzahl der Ecken"], "diag.eckenzahl", -1], [["Seiten mitgezählt"], "diag.seite", -1], [["Dreieck"], "diag.dreiecke", -1], [["doppelt gezählt", "pro Ecke"], "diag.insgesamt", -1], [["Verhältnis", "Doppelt so viele"], "diag.wachstum", -1]]]],
  },
  "koord-ablesen": {
    1: [["koord.ablesen", [1, 2], [[["für oben", "für rechts"], "koord.vertauscht", -1]]], ["koord.ablesen", (g) => 1 + Math.floor(g / 2), [[["für oben", "für rechts"], "koord.vertauscht", -1]]]],
    all: [["koord.ablesen", (g) => 1 + Math.floor(g / 2), [[["für oben", "für rechts"], "koord.vertauscht", -1]]]],
  },
  "koord-punkte-eintragen": {
    all: [["koord.eintragen", 1, [[["Erst kommt", "vertauscht"], "koord.vertauscht", 0], [["statt bei"], "koord.start", 1]]]],
  },
  "koord-figur-zeichnen": {
    1: [
      ["koord.eintragen", 1, [[["Erst kommt", "vertauscht"], "koord.vertauscht", 0], [["statt bei"], "koord.start", 1]]],
      ["vier.fehlt", "Viereck benennen", [[["genauer", "nicht am genauesten"], "vier.zuallgemein", "Viereck benennen"], [["mehr als"], "vier.lage", "Parallele und Winkel"]]],
    ],
    2: [
      ["koord.eintragen", 1, [[["Erst kommt", "vertauscht"], "koord.vertauscht", 0], [["statt bei"], "koord.start", 1]]],
      ["vier.fehlt", "Viereck benennen", [[["genauer", "nicht am genauesten"], "vier.zuallgemein", "Viereck benennen"], [["mehr als"], "vier.lage", "Parallele und Winkel"]]],
    ],
    3: [
      ["koord.eintragen", 1, [[["Erst kommt", "vertauscht"], "koord.vertauscht", 0], [["statt bei"], "koord.start", 1]]],
      ["koord.hoehe", "Höhe bestimmen", [[["Linien statt", "Gitterlinien"], "koord.schritte", "Breite bestimmen"]]],
    ],
  },
  "koord-viereck-ergaenzen": { all: [
    ["erg.allgemein", 2, [
      [["falschen Seite"], "erg.falscheseite", 1], [["Reihenfolge"], "erg.reihenfolge", 0], [["Erst nach rechts"], "koord.vertauscht", 2],
      [["Parallelogramm, kein"], "erg.drachen", 0], [["gleich weit von AC", "Spiegelpunkt"], "erg.spiegel", 1],
      [["Von C aus in die falsche Richtung", "CD zu lang", "CD zu kurz", "CD nicht parallel", "so lang wie AB"], "erg.trapez", 2],
      [["verzählt", "Zur Seite gerutscht"], "erg.zaehlen", 2], [["übertragen", "Nachbarseite"], "erg.gegenseite", 2],
    ]],
    ["koord.ablesen", 2, [[["für oben", "für rechts"], "koord.vertauscht", 2]]],
  ] },
  "koord-fehler-finden": {
    1: [["koord.fehlerart", 0, [[["vertauscht"], "koord.vertauscht", 1]]]],
    2: [["koord.achse", "Abstände prüfen"]],
    3: [["koord.achsenlaenge", "Achsenlänge", [[["Achse zählt"], "koord.vertauscht", 1]]]],
  },
  "koord-verschieben": { all: [
    ["kv.regel", 0, [[["vertauscht", "andere Koordinate"], "koord.vertauscht", 1]]],
    ["kv.richtung", 0, [[["neue Koordinate"], "kv.aenderung", 1], [["Linien statt"], "koord.schritte", 1]]],
  ] },
  "koord-punktmengen": {
    1: [["kp.linie", 0]],
    2: [["kp.linie", 0, [[["Nicht nur der Ursprung"], "kp.mehr", 1]]], ["kp.achse", 1]],
    3: [["kp.linie", 0]],
  },
  "koord-planquadrate": {
    1: [["plan.finden", [1, 2]]],
    2: [["plan.suchen", 0]],
    3: [["plan.koord", 1]],
  },
  "koerper-benennen": { all: [["koerper.form", 1]] },
  "koerper-begrenzungsflaechen": { 1: [["koerper.flaechen", [1, 1]]], all: [["koerper.flaechen", 0, [[["gewölbt"], "koerper.gewoelbt", 1]]]] },
  "koerper-ecken-kanten": {
    1: [["koerper.begriffe", 0, [[["verdeckt", "Ecken vorn", "sichtbaren", "alle Kanten", "alle Ecken", "gestrichelt", "verdeckten Kanten"], "koerper.verdeckt", 0]]]],
    2: [["koerper.zaehlen", 0, [[["Verdeckte Kanten"], "koerper.verdeckt", 0]]]],
    3: [["koerper.modell", "Knetkugeln zählen"]],
  },
  "koerper-steckbrief": {
    1: [["koerper.steckbrief", 1]],
    2: [["koerper.aussage", 1]],
    3: [["koerper.steckbrief", 1]],
  },
  "koerper-aussagen-pruefen": { all: [["koerper.gegenbeispiel", 1], ["koerper.begruendung", 2]] },
  "koerper-zusammengesetzt": {
    1: [["koerper.zerlegen", 1]],
    2: [["koerper.teile", 0], ["koerper.zerlegen", 1]],
    3: [["koerper.schnitt", 1]],
  },
  "netz-quadernetz-erkennen": {
    1: [["netz.quader", 1, [[["Zähle die Rechtecke"], "netz.anzahl", 1], [["zu groß oder zu klein"], "netz.kanten", 1]]]],
    2: [["netz.quader", 1, [[["Zähle die Rechtecke"], "netz.anzahl", 1], [["zu groß oder zu klein"], "netz.kanten", 1], [["übereinander"], "netz.ueberlappen", 1]]]],
    3: [["netz.fehlerart", 1]],
  },
  "netz-wuerfelnetz-erkennen": {
    1: [["netz.wuerfel", 1, [[["ein großes Quadrat"], "netz.viererblock", 1]]]],
    all: [["netz.ueberlappen", 1, [[["fünf Quadrate in einer Reihe"], "netz.reihe", 1]]]],
  },
  "netz-quader-zuordnen": {
    1: [["netz.masse", 1]],
    2: [["netz.masse", 1]],
    3: [["netz.koerper", 1]],
  },
  "netz-ergaenzen": {
    1: [["netz.ergaenzen", 1]],
    2: [["netz.groesse", 1, [[["belegten Seite"], "netz.ueberlappen", 1]]]],
    3: [["netz.ergaenzen", 1]],
  },
  "netz-kanten-zusammenstoss": {
    1: [["netz.kante", 1]],
    2: [["netz.kante", 1]],
    3: [["netz.ecke", 1]],
  },
  "netz-gegenueberliegende-flaechen": {
    1: [["netz.gegenueber", 1]],
    2: [["netz.gegenueber", 1]],
    3: [["netz.gegenueber", 1, [[["schon auf dem Netz", "Zahl der gegenüberliegenden"], "netz.augen", 1]]]],
  },
  "schraegbild-regeln": {
    1: [["sb.regeln", 0]],
    2: [["sb.umrechnen", [1, 1, 2]]],
    3: [["sb.wirklichkeit", 1]],
  },
  "schraegbild-erkennen": {
    1: [["sb.pruefen", 1, [[["Kästchendiagonalen", "nicht verkürzt"], "sb.tiefe", 1], [["durchgezogen", "gestrichelt"], "sb.strich", 1]]]],
    2: [["sb.pruefen", 1, [[["Kästchendiagonalen", "nicht verkürzt"], "sb.tiefe", 1], [["durchgezogen", "gestrichelt"], "sb.strich", 1]]]],
    3: [["sb.strich", 1]],
  },
  "schraegbild-masse-ablesen": {
    1: [["sb.zaehlen", [1, 1, 2], [[["noch keine cm"], "sb.umrechnen", -1]]], ["sb.ablesen", [1, 1, 2]]],
    2: [["sb.ablesen", [1, 1, 2]]],
    3: [["sb.ablesen", [1, 1, 2, 3], [[["nur der obere"], "sb.teilkoerper", -1]]]],
  },
  "schraegbild-zeichnen": {
    1: [["sb.hinten", 1, [[["cm sind"], "sb.umrechnen", 0]]], ["sb.verdeckt", 2]],
    2: [["sb.hinten", 1, [[["cm sind"], "sb.umrechnen", 0]]], ["sb.verdeckt", 2]],
    3: [["sb.hinten", 1, [[["cm sind"], "sb.umrechnen", 0]]], ["sb.verdeckt", 2]],
  },
  "schraegbild-netz-zuordnen": { all: [["sb.netz", 1, [[["gegenüberliegende"], "sb.netz", 0]]]] },
  "schraegbild-ansichten": {
    1: [["sb.ansicht", 1]],
    2: [["sb.ansicht", 1]],
    3: [["sb.wuerfel", 0], ["sb.ansicht", 1]],
  },
};

export const geometrieBlocksTeil1: BlockDef[] = [
  block("geo-strecke-strahl-gerade", [1, 2, 3], streckeStrahlGerade, GUIDES["geo-strecke-strahl-gerade"]),
  block("geo-strecken-messen", [1, 2, 3], streckenMessen, GUIDES["geo-strecken-messen"]),
  block("geo-strecken-zeichnen", [1, 2, 3], streckenZeichnen, GUIDES["geo-strecken-zeichnen"]),
  block("geo-senkrecht-parallel-erkennen", [1, 2, 3], senkrechtParallelErkennen, GUIDES["geo-senkrecht-parallel-erkennen"]),
  block("geo-senkrecht-zeichnen", [1, 2, 3], senkrechtZeichnen, GUIDES["geo-senkrecht-zeichnen"]),
  block("geo-parallel-zeichnen", [1, 2, 3], parallelZeichnen, GUIDES["geo-parallel-zeichnen"]),
  block("geo-abstand-bestimmen", [1, 2, 3], abstandBestimmen, GUIDES["geo-abstand-bestimmen"]),
  block("geo-lagebeziehungen-folgern", [1, 2, 3], lagebeziehungen, GUIDES["geo-lagebeziehungen-folgern"]),
  block("verschiebung-pfeil-ablesen", [1, 2, 3], pfeilAblesen, GUIDES["verschiebung-pfeil-ablesen"]),
  block("verschiebung-figur-verschieben", [1, 2, 3], figurVerschieben, GUIDES["verschiebung-figur-verschieben"]),
  block("verschiebung-bandornament", [1, 2, 3], bandornament, GUIDES["verschiebung-bandornament"]),
  block("vierecke-vielecke-benennen", [1, 2, 3], vieleckeBenennen, GUIDES["vierecke-vielecke-benennen"]),
  block("vierecke-arten-erkennen", [1, 2, 3], viereckeArtenErkennen, GUIDES["vierecke-arten-erkennen"]),
  block("vierecke-eigenschaften-zuordnen", [1, 2, 3], eigenschaftenZuordnen, GUIDES["vierecke-eigenschaften-zuordnen"]),
  block("vierecke-hierarchie", [1, 2, 3], hierarchie, GUIDES["vierecke-hierarchie"]),
  block("vierecke-ergaenzen", [1, 2, 3], viereckeErgaenzen, GUIDES["vierecke-ergaenzen"]),
  block("vierecke-diagonalen", [1, 2, 3], diagonalen, GUIDES["vierecke-diagonalen"]),
  block("vierecke-diagonalen-anzahl", [1, 2, 3], diagonalenAnzahl, GUIDES["vierecke-diagonalen-anzahl"]),
  block("koord-ablesen", [1, 2, 3], koordAblesen, GUIDES["koord-ablesen"]),
  block("koord-punkte-eintragen", [1, 2, 3], koordEintragen, GUIDES["koord-punkte-eintragen"]),
  block("koord-figur-zeichnen", [1, 2, 3], figurZeichnen, GUIDES["koord-figur-zeichnen"]),
  block("koord-viereck-ergaenzen", [1, 2, 3], koordViereckErgaenzen, GUIDES["koord-viereck-ergaenzen"]),
  block("koord-fehler-finden", [1, 2, 3], koordFehlerFinden, GUIDES["koord-fehler-finden"]),
  block("koord-verschieben", [1, 2, 3], koordVerschieben, GUIDES["koord-verschieben"]),
  block("koord-punktmengen", [1, 2, 3], punktmengen, GUIDES["koord-punktmengen"]),
  block("koord-planquadrate", [1, 2, 3], planquadrate, GUIDES["koord-planquadrate"]),
];

export const geometrieBlocksTeil2: BlockDef[] = [
  block("koerper-benennen", [1, 2, 3], koerperBenennen, GUIDES["koerper-benennen"]),
  block("koerper-begrenzungsflaechen", [1, 2, 3], begrenzungsflaechen, GUIDES["koerper-begrenzungsflaechen"]),
  block("koerper-ecken-kanten", [1, 2, 3], eckenKanten, GUIDES["koerper-ecken-kanten"]),
  block("koerper-steckbrief", [1, 2, 3], steckbrief, GUIDES["koerper-steckbrief"]),
  block("koerper-aussagen-pruefen", [1, 2, 3], aussagenKoerper, GUIDES["koerper-aussagen-pruefen"]),
  block("koerper-zusammengesetzt", [1, 2, 3], zusammengesetzt, GUIDES["koerper-zusammengesetzt"]),
  block("netz-quadernetz-erkennen", [1, 2, 3], quadernetzErkennen, GUIDES["netz-quadernetz-erkennen"]),
  block("netz-wuerfelnetz-erkennen", [1, 2, 3], wuerfelnetzErkennen, GUIDES["netz-wuerfelnetz-erkennen"]),
  block("netz-quader-zuordnen", [1, 2, 3], quaderZuordnen, GUIDES["netz-quader-zuordnen"]),
  block("netz-ergaenzen", [1, 2, 3], netzErgaenzen, GUIDES["netz-ergaenzen"]),
  block("netz-kanten-zusammenstoss", [1, 2, 3], kantenZusammenstoss, GUIDES["netz-kanten-zusammenstoss"]),
  block("netz-gegenueberliegende-flaechen", [1, 2, 3], gegenueberliegend, GUIDES["netz-gegenueberliegende-flaechen"]),
  block("schraegbild-regeln", [1, 2, 3], schraegbildRegeln, GUIDES["schraegbild-regeln"]),
  block("schraegbild-erkennen", [1, 2, 3], schraegbildErkennen, GUIDES["schraegbild-erkennen"]),
  block("schraegbild-masse-ablesen", [1, 2, 3], schraegbildMasse, GUIDES["schraegbild-masse-ablesen"]),
  block("schraegbild-zeichnen", [1, 2, 3], schraegbildZeichnen, GUIDES["schraegbild-zeichnen"]),
  block("schraegbild-netz-zuordnen", [1, 2, 3], schraegbildNetzZuordnen, GUIDES["schraegbild-netz-zuordnen"]),
  block("schraegbild-ansichten", [1, 2, 3], ansichten, GUIDES["schraegbild-ansichten"]),
];

export const geometrieBlocks: BlockDef[] = [...geometrieBlocksTeil1, ...geometrieBlocksTeil2];

// Hilfsfunktionen, die (noch) nicht überall gebraucht werden
void gcd; void dot; void mostSpecific; void QUAD_PLURAL;
