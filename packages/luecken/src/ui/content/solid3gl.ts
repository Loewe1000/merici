// Drehbare 3D-Ansicht (three.js) für t:"solid3d" und coord3 mit rotatable. Wird nur bei Bedarf geladen (dynamischer Import aus
// solid3.tsx, eigener Chunk). Zeichnet dieselbe Szene wie die statische SVG-Fassung, in Parallelprojektion, mit derselben
// Startansicht und Lage; Ziehen dreht, Pfeiltasten auch. Kanten: feste Knicke, Umrisse (bei jeder Drehung neu), verdeckte
// Stücke gestrichelt (zweiter Durchgang mit umgekehrtem Tiefentest).
import {
  AlwaysDepth, AmbientLight, BufferGeometry, CanvasTexture, Color, ConeGeometry, DirectionalLight, DoubleSide, Float32BufferAttribute, GreaterDepth, Group, Mesh,
  MeshBasicMaterial, MeshLambertMaterial, OrthographicCamera, Quaternion, Scene, ShaderMaterial, Sprite, SpriteMaterial, SRGBColorSpace, Vector3, WebGLRenderer,
} from "three";
import { LineSegments2 } from "three/addons/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/addons/lines/LineSegmentsGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import type { S3Label, S3Mesh, Scene3, Tone } from "../../content/solid3";
import { dot, norm, sub, type V3 } from "../../content/solid3geom";
import { fitPoints, meshEdges, plainLabel, projFromView, type MeshEdges } from "../../content/solid3proj";
import { parseVecLabel } from "./vecLabelParse";
import { domName, nameGlyphs } from "./mathName";

/** Lage und Größe der SVG-Fassung, die die 3D-Ansicht übernimmt */
export interface GlBox { W: number; H: number; vx: number; vy: number; u: number; cx: number; cy: number }
export interface GlStage {
  /** Szene neu zeichnen (Körper, Linien, Beschriftungen); keepView: die gedrehte Ansicht bleibt */
  update(scene: Scene3, box: GlBox, opts?: { keepView?: boolean; view?: { az: number; el: number }; fit?: V3[]; restore?: { az: number; el: number } }): void;
  /** aktuelle Ansicht, falls der Betrachter gedreht hat (sonst null) – beim Neuaufbau der Bühne wieder einsetzbar */
  getView(): { az: number; el: number } | null;
  reset(): void;
  dispose(): void;
}
interface StageOpts { label: string; onLost: () => void }

const MARGIN = 30;
const LABEL_FONT = 15;

function palette(host: HTMLElement): Record<Tone | "surface", Color> {
  const cs = getComputedStyle(host);
  const get = (name: string, d: string) => new Color(cs.getPropertyValue(name).trim() || d);
  return {
    ink: get("--ink", "#1d2b2f"), accent: get("--draw-1", "#3a86d6"), coral: get("--draw-2", "#b06f00"), violet: get("--draw-3", "#35207a"),
    muted: get("--draw-aux", "#7b878b"), blue: get("--draw-1", "#3a86d6"), gold: get("--star", "#f0b400"), surface: get("--surface", "#ffffff"),
  };
}

const clampEl = (e: number) => Math.max(-89, Math.min(90, e));

export function createStage(host: HTMLElement, opts: StageOpts): GlStage {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  const canvas = renderer.domElement;
  canvas.className = "s3-canvas";
  canvas.tabIndex = 0;
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", opts.label);
  host.appendChild(canvas);
  const labelLayer = document.createElement("div");
  labelLayer.className = "s3-gl-labels";
  labelLayer.setAttribute("aria-hidden", "true");
  host.appendChild(labelLayer);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  const scene3 = new Scene();
  const group = new Group();
  scene3.add(group);
  // Lichtstärken physikalisch (÷ π): vorn beleuchtete Flächen fast in voller Farbe, abgewandte etwa 70 %
  scene3.add(new AmbientLight(0xffffff, 2.2));
  const sun = new DirectionalLight(0xffffff, 1.0);
  scene3.add(sun);
  const camera = new OrthographicCamera(-1, 1, 1, -1, -1000, 1000);

  let scene: Scene3 | null = null;
  let box: GlBox = { W: 400, H: 300, vx: 0, vy: 0, u: 40, cx: 200, cy: 150 };
  let startView = { az: 28, el: 22 };
  let view = { ...startView };
  /** Der Betrachter hat selbst gedreht: neue Szenen (Schieber) ändern die Ansicht dann nicht mehr */
  let touched = false;
  let pal = palette(host);
  let disposed = false;
  let raf = 0;
  let fit: V3[] = [];
  /** feste Kamera: Punkte aller Zustände eines Reglers (sonst die der aktuellen Szene) */
  let fitOverride: V3[] | null = null;
  let sil: { edges: MeshEdges; mesh: S3Mesh; line: LineSegments2[]; mats: LineMaterial[] }[] = [];
  const materials: LineMaterial[] = [];
  const disposables: { dispose(): void }[] = [];
  const labels: { el: HTMLElement; l: S3Label }[] = [];
  let uGl = 40;

  const dispose1 = <T extends { dispose(): void }>(x: T): T => { disposables.push(x); return x; };
  const colorOf = (t: Tone) => pal[t];

  function clear() {
    for (let i = group.children.length - 1; i >= 0; i--) group.remove(group.children[i]);
    for (const d of disposables.splice(0)) d.dispose();
    materials.length = 0;
    sil = [];
    labels.length = 0;
    labelLayer.replaceChildren();
  }

  /**
   * Linien eines Bündels. occlude: von Körpern verdeckte Stücke erkennen (Tiefentest, zweiter Durchgang gestrichelt).
   * planeOcc: Gerade/Strecke/Vektor/Achse hinter durchscheinenden Ebenenstücken – getestet nur gegen deren Tiefe (siehe build:
   * Tiefe wird nach Körpern und Flächenfarben zurückgesetzt, dann schreiben nur die Ebenen); beide Durchgänge laufen danach (renderOrder 5).
   */
  function lineBatch(segs: number[], tone: Tone, px: number, dashed: boolean, occlude: boolean, hiddenDash: boolean, planeOcc = false, opacityHidden = 0.55): LineSegments2[] {
    if (!segs.length) return [];
    const out: LineSegments2[] = [];
    const make = (hiddenPass: boolean) => {
      const g = dispose1(new LineSegmentsGeometry());
      g.setPositions(segs);
      const m = dispose1(new LineMaterial({
        color: colorOf(tone).getHex(), linewidth: px, dashed: dashed || hiddenPass, dashSize: 6 / uGl, gapSize: 5 / uGl, worldUnits: false,
        transparent: hiddenPass || planeOcc, opacity: hiddenPass ? (planeOcc ? 0.5 : opacityHidden) : 1, depthTest: occlude || planeOcc, depthWrite: false,
      }));
      if (hiddenPass) m.depthFunc = GreaterDepth;
      m.resolution.set(box.W, box.H);
      materials.push(m);
      const l = new LineSegments2(g, m);
      l.computeLineDistances();
      l.renderOrder = planeOcc ? 5 : hiddenPass ? 1 : 2;
      out.push(l);
      group.add(l);
    };
    make(false);
    if ((occlude && hiddenDash) || planeOcc) make(true);
    return out;
  }

  function build(sc: Scene3) {
    clear();
    pal = palette(host);
    const u = uGl;
    // Körper
    for (const m of sc.meshes) {
      const g = dispose1(new BufferGeometry());
      g.setAttribute("position", new Float32BufferAttribute(m.pos, 3));
      g.setIndex(m.idx);
      g.computeVertexNormals();
      const base = colorOf(m.tone).clone().lerp(pal.surface, m.ghost ? 0.9 : m.liquid ? 0.5 : 0.6);
      const mat = dispose1(new MeshLambertMaterial({
        color: base, side: m.twoSided ? DoubleSide : 0, transparent: m.ghost || !!m.liquid, opacity: m.ghost ? 0.14 : m.liquid ? 0.55 : 1, depthWrite: !m.ghost && !m.liquid,
        polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
      }));
      const mesh = new Mesh(g, mat);
      mesh.renderOrder = m.ghost || m.liquid ? 3 : 0;
      group.add(mesh);
    }
    // Ebenenstücke verdecken Geraden, Strecken, Vektoren und Achsen (durchscheinend: dahinter gestrichelt). Ablauf im Tiefenpuffer:
    // Körper (0) → Körperkanten (1, 2) → Flächenfarben, Geister (3) → Tiefe zurücksetzen (4) → nur Ebenen schreiben Tiefe (4.5)
    // → solche Linien und ihre Pfeilspitzen (5, 6). So prüfen sie nur gegen Ebenen; Körper verdecken sie wie bisher nicht.
    const planes = sc.polys.filter((q) => q.role === "plane" && q.fill > 0 && q.pts.length >= 3);
    const planeOccOn = planes.length > 0 && sc.lines.some((l) => !l.occlude && (l.role === "line" || l.role === "axis"));
    if (planeOccOn) {
      const g = dispose1(new BufferGeometry());
      g.setAttribute("position", new Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
      const mat = dispose1(new ShaderMaterial({
        vertexShader: "void main() { gl_Position = vec4(position.xy, 0.99999, 1.0); }", fragmentShader: "void main() { gl_FragColor = vec4(0.0); }",
        colorWrite: false, depthWrite: true, depthTest: true, depthFunc: AlwaysDepth, transparent: true,
      }));
      const reset = new Mesh(g, mat);
      reset.frustumCulled = false;
      reset.renderOrder = 4;
      group.add(reset);
      for (const q of planes) {
        const pos: number[] = [], idx: number[] = [];
        q.pts.forEach((p) => pos.push(p[0], p[1], p[2]));
        for (let i = 1; i + 1 < q.pts.length; i++) idx.push(0, i, i + 1);
        const pg = dispose1(new BufferGeometry());
        pg.setAttribute("position", new Float32BufferAttribute(pos, 3));
        pg.setIndex(idx);
        // Linien in der Ebene (Spurgerade, Schnittgerade) gelten als sichtbar: Ebenentiefe etwas nach hinten
        const pm = dispose1(new MeshBasicMaterial({ colorWrite: false, depthWrite: true, transparent: true, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4 }));
        const mesh = new Mesh(pg, pm);
        mesh.renderOrder = 4.5;
        group.add(mesh);
      }
    }
    // Flächenstücke (Ebenen, Schnittflächen, Markierungen)
    for (const q of sc.polys) {
      if (q.fill > 0 && q.pts.length >= 3) {
        const pos: number[] = [], idx: number[] = [];
        q.pts.forEach((p) => pos.push(p[0], p[1], p[2]));
        for (let i = 1; i + 1 < q.pts.length; i++) idx.push(0, i, i + 1);
        const g = dispose1(new BufferGeometry());
        g.setAttribute("position", new Float32BufferAttribute(pos, 3));
        g.setIndex(idx);
        const mat = dispose1(new MeshBasicMaterial({ color: colorOf(q.tone), transparent: true, opacity: q.fill, side: DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
        const mesh = new Mesh(g, mat);
        mesh.renderOrder = 3;
        group.add(mesh);
      }
    }
    // Linien nach Art gebündelt
    const batches = new Map<string, { segs: number[]; tone: Tone; px: number; dashed: boolean; occlude: boolean; hiddenDash: boolean; planeOcc: boolean }>();
    const addSegs = (pts: V3[], tone: Tone, px: number, dashed: boolean, occlude: boolean, hiddenDash: boolean, planeOcc = false) => {
      const key = [tone, px, dashed, occlude, hiddenDash, planeOcc].join("|");
      const b = batches.get(key) ?? { segs: [], tone, px, dashed, occlude, hiddenDash, planeOcc };
      for (let i = 0; i + 1 < pts.length; i++) b.segs.push(...pts[i], ...pts[i + 1]);
      batches.set(key, b);
    };
    const WPX = [1.3, 2, 3];
    for (const l of sc.lines) {
      addSegs(l.pts, l.tone, WPX[l.weight], l.dashed, l.occlude, l.hidden === "dash", planeOccOn && !l.occlude && (l.role === "line" || l.role === "axis"));
    }
    for (const q of sc.polys) if (q.outline) addSegs([...q.pts, q.pts[0]], q.tone, q.role === "cut" ? 2 : 1.3, q.dashed, q.role === "cut", true);
    // Knicke der Gitter
    for (const m of sc.meshes) {
      if (m.noEdges || m.liquid) continue;
      const e = meshEdges(m);
      for (const [a, b] of e.hard) addSegs([a, b], m.edgeTone, 2, false, true, !m.noHiddenEdges);
      sil.push({ edges: e, mesh: m, line: [], mats: [] });
    }
    for (const b of batches.values()) lineBatch(b.segs, b.tone, b.px, b.dashed, b.occlude, b.hiddenDash, b.planeOcc);
    // Punkte
    for (const d of sc.dots) {
      const sprite = new Sprite(dispose1(new SpriteMaterial({ map: dot2(d.tone, d.hollow), depthTest: !!d.occlude, transparent: true })));
      sprite.position.set(d.at[0], d.at[1], d.at[2]);
      const px = d.small ? 5 : 11;
      sprite.scale.set(px / u, px / u, 1);
      // verdeckbare Punkte (an Körpern) brauchen die Körpertiefe: vor dem Zurücksetzen zeichnen
      sprite.renderOrder = planeOccOn && d.occlude ? 3.5 : 7;
      group.add(sprite);
    }
    // Pfeilspitzen
    for (const l of sc.lines) {
      if (!l.arrow || l.pts.length < 2) continue;
      const a = l.pts[l.pts.length - 2], b = l.pts[l.pts.length - 1];
      const dir = norm(sub(b, a));
      const behind = planeOccOn && !l.occlude && (l.role === "line" || l.role === "axis");
      // hinter einer Ebene: zweite, blassere Spitze nur dort, wo die Ebene davor liegt
      for (const hiddenPass of behind ? [false, true] : [false]) {
        const mat = dispose1(new MeshBasicMaterial({ color: colorOf(l.tone), depthTest: behind, depthWrite: false, transparent: behind, opacity: hiddenPass ? 0.5 : 1 }));
        if (hiddenPass) mat.depthFunc = GreaterDepth;
        const cone = new Mesh(dispose1(new ConeGeometry(6.5 / u, 16 / u, 16)), mat);
        cone.quaternion.copy(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(dir[0], dir[1], dir[2])));
        cone.position.set(b[0] - (dir[0] * 8) / u, b[1] - (dir[1] * 8) / u, b[2] - (dir[2] * 8) / u);
        cone.renderOrder = behind ? 6 : 5;
        group.add(cone);
      }
    }
    // Beschriftungen
    for (const l of sc.labels) {
      const el = document.createElement("span");
      el.className = `s3-gl-label ${l.tone} ${l.role}`;
      // Vektor: Buchstabe mit gezeichnetem Pfeil darüber (das Kombinationszeichen U+20D7 gerät in vielen Schriften zu Zeichensalat)
      const vec = parseVecLabel(l.text);
      if (vec) {
        const b = document.createElement("span");
        b.className = "s3-vec mm-name";
        b.textContent = nameGlyphs(vec.base);
        const arrow = document.createElement("span");
        arrow.className = "s3-vec-arrow";
        b.appendChild(arrow);
        el.appendChild(b);
        if (vec.sub) { const sb = document.createElement("sub"); sb.textContent = vec.sub; el.appendChild(sb); }
      } else domName(el, plainLabel(l.text));
      labelLayer.appendChild(el);
      labels.push({ el, l });
    }
    fit = fitOverride ?? fitPoints(sc);
  }

  const dotCache = new Map<string, CanvasTexture>();
  function dot2(tone: Tone, hollow: boolean): CanvasTexture {
    const key = `${tone}${hollow}${colorOf(tone).getHexString()}${pal.surface.getHexString()}`;
    let t = dotCache.get(key);
    if (t) return t;
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d")!;
    g.beginPath(); g.arc(32, 32, hollow ? 24 : 26, 0, Math.PI * 2);
    g.fillStyle = hollow ? "#" + pal.surface.getHexString() : "#" + colorOf(tone).getHexString();
    g.fill();
    if (hollow) { g.lineWidth = 7; g.strokeStyle = "#" + colorOf(tone).getHexString(); g.stroke(); }
    t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    dotCache.set(key, t);
    disposables.push(t);
    return t;
  }

  /** Kamera, Zoom und Umrisse für die aktuelle Ansicht */
  function frame() {
    if (!scene) return;
    const pr = projFromView(view);
    // Zoom und Mitte: wie die SVG-Fassung, aber nie größer als der Start (nichts wird beim Drehen abgeschnitten)
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const p of fit) {
      const x = pr.R[0] * p[0] + pr.R[1] * p[1] + pr.R[2] * p[2], y = pr.U[0] * p[0] + pr.U[1] * p[1] + pr.U[2] * p[2];
      if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y;
    }
    if (!Number.isFinite(minX)) { minX = maxX = minY = maxY = 0; }
    const wU = Math.max(maxX - minX, 1e-9), hU = Math.max(maxY - minY, 1e-9);
    const uView = Math.min((box.W - 2 * MARGIN) / wU, (box.H - 2 * MARGIN) / hU);
    uGl = Math.min(box.u, uView);
    const bx = (minX + maxX) / 2, by = (minY + maxY) / 2;
    // Kamera: Mitte des Inhalts
    const D = scene.radius * 4 + 10;
    const V = pr.V, R = pr.R, U = pr.U;
    camera.position.set(R[0] * bx + U[0] * by + V[0] * D, R[1] * bx + U[1] * by + V[1] * D, R[2] * bx + U[2] * by + V[2] * D);
    camera.up.set(U[0], U[1], U[2]);
    camera.lookAt(camera.position.x - V[0], camera.position.y - V[1], camera.position.z - V[2]);
    camera.left = (box.vx - box.cx) / uGl; camera.right = (box.vx + box.W - box.cx) / uGl;
    camera.top = (box.cy - box.vy) / uGl; camera.bottom = (box.cy - box.vy - box.H) / uGl;
    camera.near = D - scene.radius * 3 - 5; camera.far = D + scene.radius * 3 + 5;
    camera.updateProjectionMatrix();
    sun.position.set(-0.45 * R[0] + 0.65 * U[0] + 0.75 * V[0], -0.45 * R[1] + 0.65 * U[1] + 0.75 * V[1], -0.45 * R[2] + 0.65 * U[2] + 0.75 * V[2]);
    // Umrisse der glatten Körper
    for (const s of sil) {
      for (const l of s.line) { group.remove(l); l.geometry.dispose(); }
      for (const m of s.mats) m.dispose();
      s.line = []; s.mats = [];
      const segs: number[] = [];
      for (const e of s.edges.soft) {
        const f1 = dot(e.n1, V), f2 = dot(e.n2, V);
        if ((f1 > 1e-9 && f2 < -1e-9) || (f1 < -1e-9 && f2 > 1e-9)) segs.push(...e.a, ...e.b);
      }
      if (!segs.length) continue;
      for (const hiddenPass of [false, true]) {
        if (hiddenPass && s.mesh.noHiddenEdges) continue;
        const g = new LineSegmentsGeometry();
        g.setPositions(segs);
        const m = new LineMaterial({ color: colorOf(s.mesh.edgeTone).getHex(), linewidth: 2, dashed: hiddenPass, dashSize: 6 / uGl, gapSize: 5 / uGl, transparent: hiddenPass, opacity: hiddenPass ? 0.55 : 1, depthWrite: false });
        if (hiddenPass) m.depthFunc = GreaterDepth;
        m.resolution.set(box.W, box.H);
        const l = new LineSegments2(g, m);
        l.computeLineDistances();
        l.renderOrder = hiddenPass ? 1 : 2;
        group.add(l);
        s.line.push(l); s.mats.push(m);
      }
    }
    // Beschriftungen
    const cxCanvas = box.cx - box.vx, cyCanvas = box.cy - box.vy;
    const centerPx: [number, number] = (() => { const c = scene!.center; return [cxCanvas + (dot(R, c) - bx) * uGl, cyCanvas - (dot(U, c) - by) * uGl]; })();
    // Beschriftungen ohne Überdeckung: Punktnamen zuerst, dann Achsen, Zahlen, Linien; jede nimmt die erste freie Lage
    // (Richtung aus dir / senkrecht zur Strecke / vom Mittelpunkt weg, dann gedreht oder weiter weg)
    type B = { x: number; y: number; w: number; h: number };
    const hit = (a: B, b: B) => a.x < b.x + b.w + 1 && b.x < a.x + a.w + 1 && a.y < b.y + b.h + 1 && b.y < a.y + a.h + 1;
    const toPx = (p: V3): [number, number] => [cxCanvas + (dot(R, p) - bx) * uGl, cyCanvas - (dot(U, p) - by) * uGl];
    const dotBoxes = scene.dots.filter((d) => !d.small).map((d) => { const [x, y] = toPx(d.at); return { x: x - 6, y: y - 6, w: 12, h: 12, cx: x, cy: y }; });
    const placed: B[] = [];
    const prio = (l: S3Label) => (l.normal ? 0 : l.role === "point" ? 1 : l.role === "axis" ? 2 : l.role === "plane" ? 3 : l.role === "line" ? 4 : l.role === "num" ? 6 : 5);
    const order = [...labels].sort((a, b) => prio(a.l) - prio(b.l));
    for (const { el, l } of order) {
      const [px, py] = toPx(l.at);
      const w = Math.max(8, [...el.textContent!].length * LABEL_FONT * 0.6), h = LABEL_FONT + 2;
      const put = (x: number, y: number) => { el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`; placed.push({ x: x - w / 2, y: y - h / 2, w, h }); };
      if (l.normal) {
        const facing = dot(l.normal, V) > 0.08;
        el.style.display = facing ? "" : "none";
        if (facing) put(px, py);
        continue;
      }
      el.style.display = "";
      let dx = 0, dy = -1;
      let along = false;
      if (l.along) {
        const ax = dot(R, l.along), ay = -dot(U, l.along); const m = Math.hypot(ax, ay);
        if (m > 1e-6) { along = true; dx = -ay / m; dy = ax / m; if (dy > 1e-9 || (Math.abs(dy) <= 1e-9 && dx < 0)) { dx = -dx; dy = -dy; } }
      }
      if (!along && l.dir) { const ax = dot(R, l.dir), ay = -dot(U, l.dir); const m = Math.hypot(ax, ay); if (m > 1e-6) { dx = ax / m; dy = ay / m; } }
      else if (!along) { const ax = px - centerPx[0], ay = py - centerPx[1]; const m = Math.hypot(ax, ay); if (m > 1) { dx = ax / m; dy = ay / m; } }
      const dist = l.role === "num" ? 11 : l.role === "name" ? 26 : l.role === "plane" || (l.role === "line" && !l.dir && !along) ? 0 : 12;
      const angles = dist === 0 ? [0] : along ? [0, Math.PI, 0.35, -0.35, Math.PI - 0.35, Math.PI + 0.35] : [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8, 2.4, -2.4, Math.PI];
      let first: [number, number] | null = null, done = false;
      // Körpernamen: bei Platzmangel erst eine Zeile tiefer (mittig unter dem Körper), dann seitlich
      const tries: [number, number][] = (dist === 0 ? [0] : [0, 9]).flatMap((extra) => angles.map((a): [number, number] => [extra, a]));
      if (l.role === "name") tries.splice(1, 0, [9, 0], [LABEL_FONT + 6, 0]);
      for (const [extra, a] of tries) {
        if (done) break;
        const c = Math.cos(a), s2 = Math.sin(a);
        const ex = dx * c - dy * s2, ey = dx * s2 + dy * c;
        const d = dist + extra;
        const x = px + ex * (d + (Math.abs(ex) * w) / 2), y = py + ey * (d + (Math.abs(ey) * h) / 2);
        const b: B = { x: x - w / 2, y: y - h / 2, w, h };
        if (!first) first = [x, y];
        const own = (o: { cx: number; cy: number }) => Math.abs(o.cx - px) < 0.5 && Math.abs(o.cy - py) < 0.5;
        if (!placed.some((o) => hit(b, o)) && !dotBoxes.some((o) => !own(o) && hit(b, o))) { put(x, y); done = true; }
      }
      if (!done && first) put(first[0], first[1]);
    }
    renderer.render(scene3, camera);
  }
  function schedule() { if (!raf && !disposed) raf = requestAnimationFrame(() => { raf = 0; if (!disposed) frame(); }); }

  // --- Eingabe: Ziehen dreht (Maus/Stift/Touch), Pfeiltasten auch
  let drag: { x: number; y: number; id: number } | null = null;
  canvas.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, y: e.clientY, id: e.pointerId }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.x = e.clientX; drag.y = e.clientY;
    touched = true;
    view = { az: view.az - dx * 0.55, el: clampEl(view.el + dy * 0.45) };
    schedule();
  });
  const end = (e: PointerEvent) => { if (drag && e.pointerId === drag.id) drag = null; };
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointercancel", end);
  const home = () => { touched = false; view = { ...startView }; schedule(); };
  canvas.addEventListener("dblclick", home);
  canvas.addEventListener("keydown", (e) => {
    const k = e.key;
    const d = e.shiftKey ? 15 : 6;
    if (k === "Home" || k === "Escape") { e.preventDefault(); home(); return; }
    if (k.startsWith("Arrow")) touched = true;
    if (k === "ArrowLeft") view = { ...view, az: view.az + d };
    else if (k === "ArrowRight") view = { ...view, az: view.az - d };
    else if (k === "ArrowUp") view = { ...view, el: clampEl(view.el - d) };
    else if (k === "ArrowDown") view = { ...view, el: clampEl(view.el + d) };
    else return;
    e.preventDefault();
    schedule();
  });
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); if (!disposed) opts.onLost(); });

  // Hell/dunkel: Farben neu lesen
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  const onTheme = () => { if (scene) { build(scene); schedule(); } };
  mq.addEventListener?.("change", onTheme);

  return {
    update(sc, b, o) {
      const resized = b.W !== box.W || b.H !== box.H;
      scene = sc; box = b;
      if (o?.view) startView = { ...o.view };
      if (!o?.keepView || !touched) view = { ...startView };
      renderer.setSize(b.W, b.H, false);
      canvas.style.width = b.W + "px"; canvas.style.height = b.H + "px";
      labelLayer.style.width = b.W + "px"; labelLayer.style.height = b.H + "px";
      void resized;
      // Zoom für Strichlängen: zuerst Rahmen, dann bauen
      uGl = b.u;
      fitOverride = o?.fit ?? null;
      if (o?.restore) { view = { ...o.restore }; touched = true; }
      fit = fitOverride ?? fitPoints(sc);
      build(sc);
      frame();
    },
    reset: home,
    getView: () => (touched ? { ...view } : null),
    dispose() {
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      mq.removeEventListener?.("change", onTheme);
      clear();
      for (const t of dotCache.values()) t.dispose();
      renderer.dispose();
      renderer.forceContextLoss?.();
      canvas.remove();
      labelLayer.remove();
    },
  };
}

