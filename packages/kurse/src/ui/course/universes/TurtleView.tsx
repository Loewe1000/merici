import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { createState } from "../../../course/engine";
import {
  turtle as turtleWorld,
  HALF,
  MAX_LINES,
  TURTLE_COLOURS,
  worldTarget,
  type TurtleSeg,
  type TurtleSetup,
  type TurtleState,
} from "../../../course/universes/turtle";
import type { UniverseViewProps } from "./UniverseView";
import Turtle2D from "./Turtle2D";
import {
  animate,
  createStage,
  material,
  mesh,
  reducedMotion,
  type Stage,
} from "./stage3d";
import { buildRider, buildTurtle, PEN_DOWN, PEN_UP, type Rider, type TurtleModel } from "./turtle3d";

/**
 * Abbildung Zeichenfläche -> Szene (1 Einheit = 1 Schritt):
 *   Papier-x  -> Szene-x          (nach rechts)
 *   Papier-y  -> Szene-z negiert  (Papier oben = -z, also von vorn gesehen "hinten")
 *   Höhe      -> Szene-y
 * Blickrichtung h (Grad, 0 = oben, im Uhrzeigersinn) zeigt in der Szene nach
 * (sin h, 0, -cos h). Das Modell schaut lokal nach -z, daher group.rotation.y = -h.
 * Die Position (x, y) liegt also bei Szene (x, 0, -y).
 */
const sceneX = (x: number) => x;
const sceneZ = (y: number) => -y;

const LINE_W = 2.6;
const LINE_H = 1.6;
const TARGET_H = 0.5;
const AXIS = "#b7bdc8";
/** Zielstriche: deckend mit dem Papier gemischt (etwa 60 %), damit sie vor den eigenen Linien gezeichnet werden. */
const targetColour = (colour: string) =>
  new THREE.Color("#fbfaf5").lerp(new THREE.Color(colour), 0.6);

/** Blendet Zahlenschilder aus, die nicht vollständig im Ausschnitt liegen. */
function hideClippedLabels(labels: THREE.Mesh[], camera: THREE.Camera): boolean {
  let changed = false;
  camera.updateMatrixWorld();
  for (const label of labels) {
    const { width, height } = (label.geometry as THREE.PlaneGeometry).parameters;
    const visible = [-1, 1].every((sx) =>
      [-1, 1].every((sz) => {
        // Der Text füllt nicht die ganze Fläche, darum zählt nur der mittlere Teil.
        tmpPos.set(label.position.x + sx * width * 0.3, label.position.y, label.position.z + sz * height * 0.4).project(camera);
        return Math.abs(tmpPos.x) <= 1 && Math.abs(tmpPos.y) <= 1;
      }),
    );
    if (label.visible !== visible) {
      label.visible = visible;
      changed = true;
    }
  }
  return changed;
}
const VIEW = new THREE.Vector3(0, 1.5, 0.7);
const colourOf = (name?: string) =>
  TURTLE_COLOURS[name ?? "black"] ?? TURTLE_COLOURS.black;

type Pose = { x: number; y: number; heading: number };
interface World {
  stage: Stage;
  turtle: TurtleModel;
  rider: Rider;
  /** Der Jubel für das erreichte Bild lief schon (bis zum nächsten Neustart nur einmal). */
  cheered: boolean;
  lines: THREE.InstancedMesh;
  live: THREE.Mesh;
  liveMaterial: THREE.MeshStandardMaterial;
  /** Darstellungsmaßstab von Schildkröte und Reiter (die Schildkröte ist nur ein Marker; Maße der Zeichnung bleiben Koordinaten) */
  size: number;
  fitted: {
    cx: number;
    cy: number;
    span: number;
    spanX: number;
    spanY: number;
  } | null;
  lift: number;
}

const tmpMatrix = new THREE.Matrix4();
const tmpColour = new THREE.Color();
const tmpQuat = new THREE.Quaternion();
const tmpPos = new THREE.Vector3();
const tmpScale = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

/** Matrix of a flat band from paper point a to b (band extended by half a width at both ends). */
function band(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  width: number,
  height: number,
  base = 0,
  extend = width,
) {
  const dx = x2 - x1,
    dz = -(y2 - y1);
  const len = Math.hypot(dx, dz);
  tmpQuat.setFromAxisAngle(UP, Math.atan2(dx, dz));
  tmpPos.set((x1 + x2) / 2, base + height / 2, -(y1 + y2) / 2);
  tmpScale.set(width, height, len + extend);
  return tmpMatrix.compose(tmpPos, tmpQuat, tmpScale);
}

function flatLabel(
  text: string,
  width: number,
  height: number,
  colour = "#6d7c99",
) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = Math.round((256 * height) / width);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = colour;
  ctx.font = `700 ${Math.round(canvas.height * 0.78)}px DM Sans Variable, system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(
    text,
    canvas.width / 2,
    canvas.height / 2 + canvas.height * 0.04,
  );
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
    }),
  );
  plane.rotation.x = -Math.PI / 2; // lies flat, text top points to paper "up" (-z)
  return plane;
}

/** Zoom box on the figure: target, own lines and turtle with margin; never beyond the paper. */
function extent(target: TurtleSeg[], s: TurtleState, fence?: number) {
  const all = [...target, ...s.lines];
  const xs = [s.x, ...all.flatMap((l) => [l.x1, l.x2]), ...(fence === undefined ? [] : [-fence, fence])];
  const ys = [s.y, ...all.flatMap((l) => [l.y1, l.y2]), ...(fence === undefined ? [] : [-fence, fence])];
  return {
    minX: Math.min(...xs),
    maxX: Math.max(...xs),
    minY: Math.min(...ys),
    maxY: Math.max(...ys),
  };
}
function wantedFit(target: TurtleSeg[], s: TurtleState, fence?: number) {
  const { minX, maxX, minY, maxY } = extent(target, s, fence);
  // Frame the figure itself (not a fixed square), so small figures fill phone screens too.
  const spanX = Math.min(2 * HALF, Math.max(110, (maxX - minX) * 1.3));
  const spanY = Math.min(2 * HALF, Math.max(110, (maxY - minY) * 1.3));
  const span = Math.max(spanX, spanY);
  const clamp = (v: number, size: number) =>
    Math.max(-HALF + size / 2, Math.min(HALF - size / 2, v));
  return {
    cx: clamp((minX + maxX) / 2, spanX),
    cy: clamp((minY + maxY) / 2, spanY),
    span,
    spanX,
    spanY,
  };
}

export default function TurtleView(props: UniverseViewProps) {
  const { task, state, speed, onAnimationBusyChange, onReady } = props;
  const host = useRef<HTMLDivElement>(null);
  const world = useRef<World | null>(null);
  const shown = useRef<TurtleState | null>(null);
  const speedRef = useRef(speed);
  speedRef.current = speed;
  const [fallback, setFallback] = useState(false);
  const setup = task.universeSetup as TurtleSetup;
  const target = useMemo(() => worldTarget(setup), [setup]);
  const initial = useMemo(
    () => createState(task).universe as TurtleState,
    [task],
  );
  const current = (state.universe ?? initial) as TurtleState;
  const targetRef = useRef(target);
  targetRef.current = target;

  // Build the static scene once per task: paper, grid, labels, target, turtle.
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const stage = createStage(element, {
      background: "#e9eef6",
      view: VIEW,
      projection: "orthographic",
      rotate: "tilt",
    });
    if (!stage) {
      setFallback(true);
      return;
    }
    const scene = stage.scene;
    const size = 2 * HALF;
    // Table and paper.
    scene.add(
      mesh(
        new THREE.BoxGeometry(size * 1.4, 4, size * 1.4),
        material("#c5d1e6"),
        [0, -5, 0],
      ),
    );
    const paper = mesh(
      new THREE.BoxGeometry(size + 40, 3, size + 40),
      material("#fbfaf5"),
      [0, -1.5, 0],
    );
    paper.castShadow = false;
    scene.add(paper);
    // Grid: faint every 10, clearer every 50.
    const grid = (step: number, colour: string) => {
      const points: number[] = [];
      for (let v = -HALF; v <= HALF; v += step) {
        points.push(
          v,
          0.04,
          -HALF,
          v,
          0.04,
          HALF,
          -HALF,
          0.04,
          v,
          HALF,
          0.04,
          v,
        );
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(points, 3),
      );
      scene.add(
        new THREE.LineSegments(
          geometry,
          new THREE.LineBasicMaterial({ color: colour }),
        ),
      );
    };
    grid(10, "#eceff4");
    grid(50, "#cfd8e8");
    // Axes with arrow heads and names.
    const axis = material(AXIS);
    scene.add(mesh(new THREE.BoxGeometry(size, 0.3, 0.7), axis, [0, 0.15, 0]));
    scene.add(mesh(new THREE.BoxGeometry(0.7, 0.3, size), axis, [0, 0.15, 0]));
    const arrowX = mesh(new THREE.ConeGeometry(3, 8, 8), axis, [
      HALF + 6,
      0.5,
      0,
    ]);
    arrowX.rotation.z = -Math.PI / 2;
    const arrowY = mesh(new THREE.ConeGeometry(3, 8, 8), axis, [
      0,
      0.5,
      -HALF - 6,
    ]);
    arrowY.rotation.x = -Math.PI / 2;
    scene.add(arrowX, arrowY);
    const nameX = flatLabel("x", 14, 14);
    nameX.position.set(HALF + 16, 0.1, 12);
    const nameY = flatLabel("y", 14, 14);
    nameY.position.set(14, 0.1, -HALF - 14);
    scene.add(nameX, nameY);
    // Number labels every 50 on both axes.
    const labels: THREE.Mesh[] = [];
    for (let v = -HALF; v <= HALF; v += 50) {
      if (!v) continue;
      const lx = flatLabel(String(v), 28, 12);
      lx.position.set(sceneX(v), 0.1, 10);
      const ly = flatLabel(String(v), 28, 12);
      ly.position.set(-17, 0.1, sceneZ(v));
      scene.add(lx, ly);
      labels.push(lx, ly);
    }
    const zero = flatLabel("0", 12, 12);
    zero.position.set(-8, 0.1, 9);
    scene.add(zero);
    labels.push(zero);

    // Zaun: grauer Rahmen mit Pfosten.
    if (setup.fence !== undefined) {
      const fence = setup.fence;
      const fenceMaterial = material("#6f7d94", { roughness: 0.8 });
      for (const [x1, y1, x2, y2] of [
        [-fence, fence, fence, fence],
        [fence, fence, fence, -fence],
        [fence, -fence, -fence, -fence],
        [-fence, -fence, -fence, fence],
      ])
        {
          const side = mesh(new THREE.BoxGeometry(1, 1, 1), fenceMaterial);
          side.matrixAutoUpdate = false;
          side.matrix.copy(band(x1, y1, x2, y2, 2.5, 0.5, 0.06));
          scene.add(side);
        }
      const postGeometry = new THREE.BoxGeometry(5, 5, 5);
      for (let v = -fence; v <= fence + 1e-6; v += 50)
        for (const [x, y] of [
          [v, fence],
          [v, -fence],
          [-fence, v],
          [fence, v],
        ]) {
          scene.add(mesh(postGeometry, fenceMaterial, [x, 1.5, -y]));
        }
    }

    // Target figure: pale dashed bands (one InstancedMesh).
    const coloured = !!setup.colours;
    const DASH = 9,
      CYCLE = 15;
    const dashes: { s: TurtleSeg; t0: number; t1: number }[] = [];
    for (const s of target) {
      const len = Math.hypot(s.x2 - s.x1, s.y2 - s.y1);
      for (let t = 0; t < len; t += CYCLE)
        dashes.push({ s, t0: t, t1: Math.min(len, t + DASH) });
    }
    const boxGeo = new THREE.BoxGeometry(1, 1, 1);
    if (dashes.length) {
      const goal = new THREE.InstancedMesh(
        boxGeo,
        material("#ffffff", { depthWrite: false }),
        dashes.length,
      );
      dashes.forEach(({ s, t0, t1 }, i) => {
        const len = Math.hypot(s.x2 - s.x1, s.y2 - s.y1) || 1;
        const f0 = t0 / len,
          f1 = t1 / len;
        goal.setMatrixAt(
          i,
          band(
            s.x1 + (s.x2 - s.x1) * f0,
            s.y1 + (s.y2 - s.y1) * f0,
            s.x1 + (s.x2 - s.x1) * f1,
            s.y1 + (s.y2 - s.y1) * f1,
            LINE_W,
            TARGET_H,
            0.05,
            0,
          ),
        );
        goal.setColorAt(
          i,
          targetColour(coloured ? colourOf(s.colour) : "#27509b"),
        );
      });
      // Wie die eigenen Linien über der Figur: Die Schildkröte verdeckt die Vorlage nicht.
      (goal.material as THREE.Material).depthTest = false;
      goal.frustumCulled = false;
      goal.receiveShadow = true;
      goal.renderOrder = 4;
      scene.add(goal);
    }

    // Own lines: finished ones in one InstancedMesh, the growing one separately.
    const lines = new THREE.InstancedMesh(
      boxGeo,
      material("#ffffff", { roughness: 0.6 }),
      MAX_LINES + 8,
    );
    lines.count = 0;
    lines.frustumCulled = false;
    lines.castShadow = true;
    lines.receiveShadow = true;
    for (let i = 0; i < MAX_LINES + 8; i++)
      lines.setColorAt(i, tmpColour.set("#000000"));
    // Linien liegen über dem Panzer (die Schildkröte ist größer als ein Marker): so bleibt jede Linie bis zum Stiftpunkt lesbar.
    (lines.material as THREE.Material).depthTest = false;
    lines.renderOrder = 5;
    const liveMaterial = material("#1f2a44", { roughness: 0.6 });
    liveMaterial.depthTest = false;
    const live = new THREE.Mesh(boxGeo, liveMaterial);
    live.castShadow = true;
    live.visible = false;
    live.renderOrder = 5;
    live.frustumCulled = false;
    scene.add(lines, live);

    const turtle = buildTurtle();
    scene.add(turtle.group);
    const rider = buildRider(turtle, { render: () => stage.render() });
    // Reiter, Stift und Sterne werden nach den Linien gezeichnet (Linien über dem Panzer, aber unter der Figur)
    for (const part of [rider.figur.group, turtle.pen]) part.traverse((o) => void (o.renderOrder = 10));
    world.current = {
      stage,
      turtle,
      rider,
      cheered: false,
      size: 1,
      lines,
      live,
      liveMaterial,
      fitted: null,
      lift: 0,
    };
    shown.current = null;
    // Maßstab nach Fläche und Zoom: Panzer etwa 100 px breit, nie über ein Fünftel der kleineren Kantenlänge,
    // nie kleiner als das Modell.
    const sizeTurtle = () => {
      const w = world.current;
      const cam = stage.camera as THREE.OrthographicCamera;
      const el = stage.renderer.domElement;
      if (!w || !el.clientHeight || !(cam.top - cam.bottom)) return;
      const perUnit = (el.clientHeight * cam.zoom) / (cam.top - cam.bottom);
      const wanted = Math.min(100, 0.2 * Math.min(el.clientWidth, el.clientHeight));
      const k = Math.max(1, Math.min(3.6, wanted / (14.8 * perUnit)));
      if (Math.abs(k - w.size) < 0.02) return;
      w.size = k;
      w.turtle.group.scale.setScalar(k);
      stage.render();
    };
    const adjust = () => {
      sizeTurtle();
      if (hideClippedLabels(labels, stage.camera)) stage.render();
    };
    stage.controls.addEventListener("change", adjust);
    const sizeObserver = new ResizeObserver(adjust);
    sizeObserver.observe(element);
    adjust();
    stage.render();
    onReady?.(true);
    return () => {
      sizeObserver.disconnect();
      stage.controls.removeEventListener("change", adjust);
      world.current = null;
      rider.figur.dispose();
      stage.dispose();
      onReady?.(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [task]);

  // Show the new state, animating from the last shown one.
  useEffect(() => {
    const w = world.current;
    if (!w) return;
    const to = current;
    const from = shown.current;

    const setLines = (list: TurtleSeg[]) => {
      const n = Math.min(list.length, MAX_LINES + 8);
      for (let i = 0; i < n; i++) {
        const s = list[i];
        w.lines.setMatrixAt(i, band(s.x1, s.y1, s.x2, s.y2, LINE_W, LINE_H));
        w.lines.setColorAt(i, tmpColour.set(colourOf(s.colour)));
      }
      w.lines.count = n;
      w.lines.instanceMatrix.needsUpdate = true;
      if (w.lines.instanceColor) w.lines.instanceColor.needsUpdate = true;
    };
    const setLive = (s: TurtleSeg | null, x2 = 0, y2 = 0) => {
      w.live.visible = !!s;
      if (!s) return;
      w.liveMaterial.color.set(colourOf(s.colour));
      w.live.matrix.copy(band(s.x1, s.y1, x2, y2, LINE_W, LINE_H));
      w.live.matrix.decompose(w.live.position, w.live.quaternion, w.live.scale);
    };
    const setPose = (p: Pose, lean = 0) => {
      w.turtle.group.position.set(sceneX(p.x), 0, sceneZ(p.y));
      w.turtle.group.rotation.y = (-p.heading * Math.PI) / 180;
      w.rider.steer(lean, p.heading);
    };
    const setLift = (lift: number) => {
      w.lift = lift;
      w.turtle.pen.position.y = PEN_DOWN - 0.4 + lift * (PEN_UP - PEN_DOWN);
      w.rider.holdPen(lift);
    };
    // Jubel, wenn das Bild stimmt: erst kurz nach dem letzten Schritt (ein späterer Schritt nimmt ihn zurück).
    const solved = (s: TurtleState) =>
      s.lines.length > 0 && turtleWorld.goal(s, setup, { output: [], variables: {}, steps: 0 }).length === 0;
    let cheerTimer = 0;
    const cheerLater = () => {
      if (!from || state.steps === 0 || !solved(to)) {
        if (state.steps === 0 || !solved(to)) w.cheered = false;
        return;
      }
      if (w.cheered) return;
      cheerTimer = window.setTimeout(() => {
        w.cheered = true;
        w.rider.figur.play("jubel");
      }, 450);
    };
    w.rider.figur.clear();
    if (state.steps === 0) w.cheered = false;
    // Nach einer Drehung bleibt die Figur kurz in der Kurve geneigt (bei reduzierter Bewegung bis zum nächsten Schritt).
    const holdLean =
      to.last.kind === "turn" && from && state.steps > 0 ? Math.sign(to.last.amount) * 0.85 : 0;
    let relaxTimer = 0;
    let relaxCancel = () => {};
    const settle = () => {
      setLines(to.lines);
      setLive(null);
      setPose(to, holdLean);
      setLift(to.pen ? 0 : 1);
      w.turtle.penColour.color.set(colourOf(to.colour));
    };
    // Camera: only refit when the figure grows clearly beyond the framed square.
    const fit = (force: boolean) => {
      const want = wantedFit(targetRef.current, to, setup.fence);
      const f = w.fitted;
      const { minX, maxX, minY, maxY } = extent(targetRef.current, to, setup.fence);
      const halfX = (f?.spanX ?? 0) / 2,
        halfY = (f?.spanY ?? 0) / 2;
      const outside =
        !f ||
        minX < f.cx - halfX * 0.92 ||
        maxX > f.cx + halfX * 0.92 ||
        minY < f.cy - halfY * 0.92 ||
        maxY > f.cy + halfY * 0.92;
      if (!force && !outside) return;
      w.fitted = want;
      const box = new THREE.Box3(
        new THREE.Vector3(
          want.cx - want.spanX / 2,
          0,
          sceneZ(want.cy) - want.spanY / 2,
        ),
        new THREE.Vector3(
          want.cx + want.spanX / 2,
          14,
          sceneZ(want.cy) + want.spanY / 2,
        ),
      );
      w.stage.fit(box, VIEW, 18);
      w.stage.controls.dispatchEvent({ type: "change" });
    };

    const kind = to.last.kind;
    if (
      !from ||
      state.steps === 0 ||
      (kind !== "move" && kind !== "turn" && kind !== "pen")
    ) {
      fit(!from || state.steps === 0);
      settle();
      shown.current = structuredClone(to);
      w.stage.render();
      cheerLater();
      return () => window.clearTimeout(cheerTimer);
    }
    fit(false);
    const amount = Math.abs(to.last.amount);
    const base =
      kind === "move"
        ? 250 + Math.min(amount, 200)
        : kind === "turn"
          ? 250 + Math.min(amount, 180) / 1.8
          : 250;
    const duration = Math.min(450, base) / Math.max(speedRef.current, 0.25);
    const grew = to.lines.length === from.lines.length + 1;
    const startLift = w.lift;
    const endLift = to.pen ? 0 : 1;
    shown.current = structuredClone(to);
    w.turtle.penColour.color.set(colourOf(to.colour));
    if (grew) setLines(to.lines.slice(0, -1));
    else setLines(to.lines);
    onAnimationBusyChange(true);
    let ended = false;
    const cancel = animate(
      w.stage,
      duration,
      (t) => {
        const x = from.x + (to.x - from.x) * t,
          y = from.y + (to.y - from.y) * t;
        const heading =
          from.heading + (kind === "turn" ? to.last.amount * t : 0);
        setPose({ x, y, heading }, kind === "turn" ? Math.sign(to.last.amount) * Math.sin(Math.PI * t) : 0);
        setLift(startLift + (endLift - startLift) * t);
        const last = to.lines[to.lines.length - 1];
        if (grew && last) setLive(last, x, y);
      },
      () => {
        if (ended) return;
        ended = true;
        if (world.current === w) {
          settle();
          w.stage.render();
        }
        onAnimationBusyChange(false);
        cheerLater();
        if (holdLean && !reducedMotion())
          relaxTimer = window.setTimeout(() => {
            relaxCancel = animate(w.stage, 350, (t) => setPose(to, holdLean * (1 - t)));
          }, 1000);
      },
    );
    return () => {
      cancel();
      window.clearTimeout(relaxTimer);
      relaxCancel();
      window.clearTimeout(cheerTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, task]);

  if (fallback) return <Turtle2D {...props} />;
  return (
    <div
      ref={host}
      className="universe-canvas"
      role="img"
      aria-label={`Zeichenfläche der Schildkröte in 3D: ${current.lines.length} Linien gezeichnet, Schildkröte bei x = ${Math.round(current.x)}, y = ${Math.round(current.y)}, Blickrichtung ${Math.round(current.heading)} Grad, Stift ${current.pen ? "unten" : "oben"}`}
    />
  );
}
