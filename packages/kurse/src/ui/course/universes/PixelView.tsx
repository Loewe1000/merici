import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { createState } from "../../../course/engine";
import {
  DEFAULT_PALETTE,
  PIXEL_COLOUR_NAMES,
  markedAt,
  startColour,
  numberAt,
  targetOf,
  type PixelSetup,
  type PixelState,
} from "../../../course/universes/pixel";
import type { UniverseViewProps } from "./UniverseView";
import Pixel2D, { pixelFill } from "./Pixel2D";
import {
  animate,
  createStage,
  material,
  mesh,
  reducedMotion,
  textTexture,
  groundLabel,
  type Stage,
} from "./stage3d";
import { buildMaler, type Maler } from "./malerFigur3d";
import { figurPlatz, frischesGedaechtnis, reaktionFuer, type FigurPlatz, type Gedaechtnis } from "./pixelReaktion";
import "./pixel.css";

/*
 * Abbildung Welt → Szene (1 Feld = 1 Szeneneinheit, Brett um den Ursprung zentriert):
 *   Spalte c → x = c − (Spalten−1)/2   (Spalte 0 links)
 *   Zeile  r → z = r − (Zeilen−1)/2    (Zeile 0 hinten, also oben im Bild;
 *                                        die Kamera blickt von +z, vorne)
 *   Höhe y: leeres Feld oben bei y = 0, gemaltes Feld hebt sich um LIFT an.
 * Spaltennummern liegen auf dem Rand hinten (−z), Zeilennummern auf dem linken Rand (−x).
 * Der Roboter schaut in Fahrtrichtung (Gier = atan2(dx, dz)), der Pinselarm zeigt nach vorn.
 */
const LIFT = 0.1;
const TILE = 0.92;
const MARGIN = 0.8;
const EMPTY = "#f7f8fb";
const dark = new Set(["black", "red", "blue", "green"]);

type Tile = {
  group: THREE.Group;
  body: THREE.Mesh;
  number: THREE.Mesh | null;
  hatch: THREE.Mesh | null;
  /** Material der Schraffur im Ausgangszustand und des Rands nach dem Bemalen. */
  hatchLooks: { colour: string; full: THREE.Material; rim: THREE.Material } | null;
  value: number;
};

type World = {
  stage: Stage;
  tiles: Tile[][];
  setup: PixelSetup;
  cols: number;
  rows: number;
  robot: THREE.Group;
  wheels: THREE.Mesh[];
  arm: THREE.Group;
  brush: THREE.Mesh;
  tip: THREE.Object3D;
  disc: THREE.Mesh;
  discMaterial: THREE.MeshStandardMaterial;
  drop: THREE.Mesh;
  dropMaterial: THREE.MeshStandardMaterial;
  fills: Map<string, THREE.MeshStandardMaterial>;
  yaw: number;
  shown: PixelState | null;
  /** Nutrotto/Nutrina am Rand der Leinwand und wo er gerade steht */
  maler: Maler;
  platz: FigurPlatz | null;
  memory: Gedaechtnis;
};

const liftOf = (colour: string) => (colour ? LIFT : 0);
const px = (world: World, col: number) => col - (world.cols - 1) / 2;
const pz = (world: World, row: number) => row - (world.rows - 1) / 2;

/** Schraffur mit Rahmen; `rimOnly` nur ein dünner Rand für schon bemalte Felder. */
function hatchTexture(rimOnly = false) {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.strokeStyle = "rgba(194,71,122,.55)";
  ctx.lineWidth = 9;
  for (let i = -size; !rimOnly && i < size * 2; i += 26) {
    ctx.beginPath();
    ctx.moveTo(i, size);
    ctx.lineTo(i + size, 0);
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(194,71,122,.95)";
  ctx.lineWidth = rimOnly ? 5 : 12;
  ctx.strokeRect(6, 6, size - 12, size - 12);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function buildRobot() {
  const blue = material("#27509b", { roughness: 0.5, metalness: 0.2 });
  const light = material("#96b3df", { roughness: 0.5 });
  const rubber = material("#2b3140");
  const wheels: THREE.Mesh[] = [];
  const robot = new THREE.Group();
  const wheelGeometry = new THREE.CylinderGeometry(0.12, 0.12, 0.09, 14).rotateZ(Math.PI / 2);
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const wheel = mesh(wheelGeometry, rubber, [sx * 0.29, 0.12, sz * 0.17]);
      robot.add(wheel);
      wheels.push(wheel);
    }
  robot.add(mesh(new THREE.BoxGeometry(0.52, 0.26, 0.58), blue, [0, 0.3, 0]));
  robot.add(mesh(new THREE.BoxGeometry(0.34, 0.2, 0.3), light, [0, 0.56, -0.04]));
  const white = material("#ffffff");
  const pupil = material("#27509b");
  for (const sx of [-1, 1]) {
    robot.add(mesh(new THREE.SphereGeometry(0.06, 10, 8), white, [sx * 0.08, 0.58, 0.12]));
    robot.add(mesh(new THREE.SphereGeometry(0.03, 8, 6), pupil, [sx * 0.08, 0.58, 0.17]));
  }
  robot.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 6), blue, [0, 0.74, -0.04]));
  robot.add(mesh(new THREE.SphereGeometry(0.045, 10, 8), material("#c2477a"), [0, 0.83, -0.04]));
  // Brush arm: pivots at the front of the body, tip at the end.
  const arm = new THREE.Group();
  arm.position.set(0, 0.38, 0.26);
  arm.add(mesh(new THREE.BoxGeometry(0.07, 0.07, 0.3), light, [0, 0, 0.15]));
  const brush = mesh(new THREE.BoxGeometry(0.12, 0.12, 0.1), material("#ffffff"), [0, 0, 0.33]);
  arm.add(brush);
  const tip = new THREE.Object3D();
  tip.position.set(0, 0, 0.4);
  arm.add(tip);
  robot.add(arm);
  return { robot, wheels, arm, brush, tip };
}

/** Pose the robot on the canvas; `col`/`row` may be fractional while driving. */
function poseRobot(world: World, col: number, row: number, lift: number, yaw: number, dab = 0, spin = 0) {
  world.robot.position.set(px(world, col), lift, pz(world, row));
  world.robot.rotation.y = yaw;
  world.arm.rotation.x = 0.35 + 0.65 * dab;
  for (const wheel of world.wheels) wheel.rotation.x = spin;
}

const fillMaterial = (world: World, colour: string) => {
  const key = colour || "";
  let found = world.fills.get(key);
  if (!found) {
    found = material(key ? pixelFill[key] ?? EMPTY : EMPTY, { roughness: 0.7 });
    world.fills.set(key, found);
  }
  return found;
};

/** Show the cells of `state` without animation (except `skip`). */
function showCells(world: World, state: PixelState, skip?: { col: number; row: number }) {
  state.cells.forEach((line, row) =>
    line.forEach((colour, col) => {
      if (skip && skip.col === col && skip.row === row) return;
      setTile(world, col, row, colour, liftOf(colour));
    }),
  );
}

function showHatch(tile: Tile, colour: string) {
  if (tile.hatch && tile.hatchLooks)
    tile.hatch.material = colour === tile.hatchLooks.colour ? tile.hatchLooks.full : tile.hatchLooks.rim;
}

function setTile(world: World, col: number, row: number, colour: string, lift: number) {
  const tile = world.tiles[row][col];
  tile.body.material = fillMaterial(world, colour);
  tile.group.position.y = lift;
  showHatch(tile, colour);
  if (tile.number) {
    const m = tile.number.material as THREE.MeshBasicMaterial;
    const wanted = numberMaterial(world, tile.value, !!colour && dark.has(colour));
    if (m !== wanted) tile.number.material = wanted;
  }
}

const numberMaterials = new WeakMap<World, Map<string, THREE.MeshBasicMaterial>>();
function numberMaterial(world: World, value: number, light: boolean) {
  let cache = numberMaterials.get(world);
  if (!cache) numberMaterials.set(world, (cache = new Map()));
  const key = `${value}${light ? "l" : "d"}`;
  let found = cache.get(key);
  if (!found) {
    found = new THREE.MeshBasicMaterial({
      map: textTexture(String(value), { colour: light ? "#ffffff" : "#33415c", size: 192, font: 0.78, weight: 800 }),
      transparent: true,
      depthWrite: false,
    });
    cache.set(key, found);
  }
  return found;
}

function build(element: HTMLElement, setup: PixelSetup, initial: PixelState): World | null {
  const stage = createStage(element, { background: "#e9eef6", view: new THREE.Vector3(0, 1, 0.55), projection: "orthographic", rotate: "tilt" });
  if (!stage) return null;
  stage.renderer.localClippingEnabled = true;
  const { cols, rows } = initial;
  const { scene } = stage;
  const halfW = cols / 2 + MARGIN;
  const halfD = rows / 2 + MARGIN;

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), material("#dde5f1"));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.4;
  ground.receiveShadow = true;
  scene.add(ground);
  // Frame of the board: light blue, labels stand on it.
  scene.add(mesh(new THREE.BoxGeometry(halfW * 2, 0.3, halfD * 2), material("#96b3df"), [0, -0.25, 0]));

  const world: World = {
    stage,
    tiles: [],
    setup,
    cols,
    rows,
    robot: new THREE.Group(),
    wheels: [],
    arm: new THREE.Group(),
    brush: new THREE.Mesh(),
    tip: new THREE.Object3D(),
    disc: new THREE.Mesh(),
    discMaterial: material("#ffffff", { roughness: 0.6 }),
    drop: new THREE.Mesh(),
    dropMaterial: material("#ffffff", { roughness: 0.4 }),
    fills: new Map(),
    yaw: 0,
    shown: null,
    maler: buildMaler((setup.palette ?? DEFAULT_PALETTE).map((c) => (c ? pixelFill[c] ?? "" : "")), { render: () => stage.render() }),
    platz: null,
    memory: frischesGedaechtnis(),
  };
  scene.add(world.maler.group);

  // Axis numbers on the board frame: columns along the back, rows on the left.
  const top = -0.1 + 0.01;
  for (let c = 0; c < cols; c++) {
    const label = groundLabel(String(c), 0.7, "#1f3f7c");
    label.position.set(px(world, c), top, -rows / 2 - MARGIN / 2 - 0.02);
    scene.add(label);
  }
  for (let r = 0; r < rows; r++) {
    const label = groundLabel(String(r), 0.7, "#1f3f7c");
    label.position.set(-cols / 2 - MARGIN / 2 - 0.02, top, pz(world, r));
    scene.add(label);
  }

  const tileGeometry = new THREE.BoxGeometry(TILE, 0.3, TILE).translate(0, -0.15, 0);
  const overlayGeometry = new THREE.PlaneGeometry(TILE, TILE).rotateX(-Math.PI / 2);
  const numberGeometry = new THREE.PlaneGeometry(TILE * 0.85, TILE * 0.85).rotateX(-Math.PI / 2);
  const hatchMaterial = new THREE.MeshBasicMaterial({
    map: hatchTexture(),
    transparent: true,
    depthWrite: false,
  });
  const rimMaterial = new THREE.MeshBasicMaterial({
    map: hatchTexture(true),
    transparent: true,
    depthWrite: false,
  });
  for (let row = 0; row < rows; row++) {
    const line: Tile[] = [];
    for (let col = 0; col < cols; col++) {
      const group = new THREE.Group();
      group.position.set(px(world, col), 0, pz(world, row));
      const body = mesh(tileGeometry, fillMaterial(world, ""));
      group.add(body);
      let hatch: THREE.Mesh | null = null;
      if (markedAt(setup, col, row)) {
        hatch = new THREE.Mesh(overlayGeometry, hatchMaterial);
        hatch.position.y = 0.006;
        hatch.renderOrder = 1;
        group.add(hatch);
      }
      const hatchLooks = hatch ? { colour: startColour(setup, col, row), full: hatchMaterial, rim: rimMaterial } : null;
      let number: THREE.Mesh | null = null;
      const value = numberAt(setup, col, row);
      if (value > 0) {
        number = new THREE.Mesh(numberGeometry, numberMaterial(world, value, false));
        number.position.y = 0.012;
        number.renderOrder = 2;
        group.add(number);
      }
      scene.add(group);
      line.push({ group, body, number, hatch, hatchLooks, value });
    }
    world.tiles.push(line);
  }

  // Ink: a disc that spreads over the painted tile (clipped to its square) and a falling drop.
  world.disc = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), world.discMaterial);
  world.disc.visible = false;
  world.disc.receiveShadow = true;
  world.disc.renderOrder = 0;
  scene.add(world.disc);
  world.drop = mesh(new THREE.SphereGeometry(0.07, 10, 8), world.dropMaterial);
  world.drop.visible = false;
  scene.add(world.drop);

  const { robot, wheels, arm, brush, tip } = buildRobot();
  Object.assign(world, { robot, wheels, arm, brush, tip });
  scene.add(robot);

  layoutFigure(world, element);
  return world;
}

/**
 * Platz für Nutrotto/Nutrina am Rand: breite Fläche -> rechts neben der Leinwand, hohe -> darunter, sehr kleine -> keine
 * Figur (die Leinwand hat Vorrang). Die Kamera rahmt Leinwand und Figur; nur bei Wechsel des Platzes neu.
 */
function layoutFigure(world: World, element: HTMLElement) {
  const mode = figurPlatz(element.clientWidth, element.clientHeight);
  if (mode === world.platz) return;
  world.platz = mode;
  const halfW = world.cols / 2 + MARGIN,
    halfD = world.rows / 2 + MARGIN;
  let right = halfW,
    front = halfD,
    top = 0.9;
  world.maler.group.visible = mode !== "aus";
  if (mode !== "aus") {
    world.maler.place(mode, world.cols, world.rows, MARGIN);
    top = 2.6;
    if (mode === "rechts") right = halfW + 3.6;
    else front = halfD + 4.0;
  }
  world.stage.fit(
    new THREE.Box3(new THREE.Vector3(-halfW, -0.4, -halfD), new THREE.Vector3(right, top, front)),
    new THREE.Vector3(0, 1, 0.55),
    0.2,
  );
}

function Preview({ setup }: { setup: PixelSetup }) {
  const target = useMemo(() => targetOf(setup), [setup]);
  const size = 12;
  return (
    <svg
      className="pixel-preview"
      viewBox={`0 0 ${setup.width * size} ${setup.height * size}`}
      style={{ aspectRatio: `${setup.width} / ${setup.height}` }}
      role="img"
      aria-label="Zielbild"
    >
      <rect width={setup.width * size} height={setup.height * size} fill="#fff" />
      {target.map((line, row) =>
        line.map((colour, col) => (
          <rect
            key={`${col}-${row}`}
            x={col * size}
            y={row * size}
            width={size}
            height={size}
            fill={colour ? pixelFill[colour] : "none"}
            stroke="#d5dbe6"
            strokeWidth={0.6}
          />
        )),
      )}
    </svg>
  );
}

const ruleNote = (setup: PixelSetup): string => {
  switch (setup.rule) {
    case "marked":
      return "Schraffierte Felder werden gemalt.";
    case "checker":
      return "Felder mit gerader Summe aus Spalte und Zeile werden gemalt.";
    case "towers":
      return "Die Zahl ist die Höhe der Säule.";
    case "squares":
      return "Die Zahl ist die Seitenlänge des Quadrats.";
    case "picture":
      return setup.output
        ? "Das Bild bleibt unverändert. Die gesuchten Werte gibst du mit „gib … aus“ aus."
        : setup.inputs?.length
          ? "Das Zielbild entsteht aus den Eingaben, die du mit „nächste Eingabe“ liest."
          : "";
    case "bars":
      return "Die Eingaben bestimmen die Größe der Balken.";
    default:
      return "";
  }
};

export default function PixelView(props: UniverseViewProps) {
  const { task, state, speed, onAnimationBusyChange, onReady } = props;
  const host = useRef<HTMLDivElement>(null);
  const world = useRef<World | null>(null);
  const speedRef = useRef(speed);
  const [fallback, setFallback] = useState(false);
  speedRef.current = speed;
  const setup = task.universeSetup as PixelSetup;
  const initial = useMemo(() => createState(task).universe as PixelState, [task]);
  const current = (state.universe ?? initial) as PixelState;

  // Build the scene once per task round.
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const built = build(element, setup, initial);
    if (!built) {
      setFallback(true);
      return;
    }
    world.current = built;
    onReady?.(true);
    const observer = new ResizeObserver(() => layoutFigure(built, element));
    observer.observe(element);
    return () => {
      observer.disconnect();
      built.maler.figur.dispose();
      world.current = null;
      onReady?.(false);
      numberMaterials.delete(built);
      built.stage.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [task]);

  // Show the new state, animating the step from the last shown one.
  useEffect(() => {
    const w = world.current;
    if (!w) return;
    const from = w.shown;
    const to = current;
    const remember = () => {
      w.shown = structuredClone(to);
    };
    const snap = () => {
      showCells(w, to);
      w.disc.visible = false;
      w.drop.visible = false;
      poseRobot(w, to.x, to.y, liftOf(to.cells[to.y][to.x]), w.yaw);
      w.stage.render();
      remember();
    };
    const moved = !!from && (from.x !== to.x || from.y !== to.y);
    const changedCells =
      from && !moved
        ? to.cells.flatMap((line, row) =>
            line.flatMap((colour, col) => (from.cells[row][col] !== colour ? [{ col, row }] : [])),
          )
        : [];
    w.maler.figur.clear();
    if (!from || state.steps === 0 || (!moved && !changedCells.length) || from.cols !== to.cols) {
      w.yaw = 0;
      if (state.steps === 0) w.memory = frischesGedaechtnis();
      snap();
      return;
    }
    const reaction = moved ? null : reaktionFuer(from, to, setup, w.memory);
    let applauseTimer = 0;
    const duration = (changedCells.length ? 420 : 280) / Math.max(speedRef.current, 0.25);
    let cancel = () => {};
    const finish = () => {
      if (world.current !== w) return;
      snap();
      onAnimationBusyChange(false);
      if (reaction === "applaus") applauseTimer = window.setTimeout(() => w.maler.figur.play("applaus"), 350);
    };
    onAnimationBusyChange(true);

    if (moved) {
      showCells(w, to);
      const dx = to.x - from.x,
        dz = to.y - from.y;
      const targetYaw = Math.atan2(dx, dz);
      // Turn by the shortest angle.
      const turn = ((targetYaw - w.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      const startYaw = w.yaw;
      const liftA = liftOf(from.cells[from.y][from.x]);
      const liftB = liftOf(to.cells[to.y][to.x]);
      const distance = Math.hypot(dx, dz);
      cancel = animate(
        w.stage,
        duration,
        (e) => {
          const yaw = startYaw + turn * Math.min(1, e * 2.5);
          w.yaw = yaw;
          poseRobot(
            w,
            from.x + dx * e,
            from.y + dz * e,
            liftA + (liftB - liftA) * e,
            yaw,
            0,
            (distance * e) / 0.12,
          );
        },
        finish,
      );
    } else {
      const cell = changedCells[0];
      if (reaction === "nicken" || reaction === "schief") w.maler.figur.play(reaction);
      const old = from.cells[cell.row][cell.col];
      const next = to.cells[cell.row][cell.col];
      showCells(w, to, cell);
      const tile = w.tiles[cell.row][cell.col];
      const x = px(w, cell.col),
        z = pz(w, cell.row);
      const half = TILE / 2;
      w.discMaterial.color.set(next ? pixelFill[next] : EMPTY);
      w.dropMaterial.color.set(next ? pixelFill[next] : EMPTY);
      (w.brush.material as THREE.MeshStandardMaterial).color.set(next ? pixelFill[next] : "#ffffff");
      w.maler.setBrush(next ? pixelFill[next] : "#ffffff");
      w.discMaterial.clippingPlanes = [
        new THREE.Plane(new THREE.Vector3(1, 0, 0), half - x),
        new THREE.Plane(new THREE.Vector3(-1, 0, 0), x + half),
        new THREE.Plane(new THREE.Vector3(0, 0, 1), half - z),
        new THREE.Plane(new THREE.Vector3(0, 0, -1), z + half),
      ];
      const liftA = liftOf(old),
        liftB = liftOf(next);
      const onTile = to.x === cell.col && to.y === cell.row;
      w.tiles[cell.row][cell.col].body.material = fillMaterial(w, old);
      cancel = animate(
        w.stage,
        duration,
        (e, raw) => {
          const lift = liftA + (liftB - liftA) * e;
          tile.group.position.y = lift;
          const dab = Math.sin(Math.PI * Math.min(1, raw * 1.6));
          poseRobot(w, to.x, to.y, onTile ? lift : liftOf(to.cells[to.y][to.x]), w.yaw, dab);
          // Drop falls from the brush tip in the first third, then the ink spreads.
          const fall = Math.min(1, raw / 0.3);
          w.drop.visible = raw < 0.3 && !reducedMotion();
          if (w.drop.visible) {
            w.robot.updateMatrixWorld(true);
            const start = w.tip.getWorldPosition(new THREE.Vector3());
            w.drop.position.set(
              start.x + (x - start.x) * fall,
              start.y + (lift + 0.08 - start.y) * fall * fall,
              start.z + (z - start.z) * fall,
            );
          }
          const spread = Math.max(0, (raw - 0.25) / 0.75);
          w.disc.visible = spread > 0 && spread < 1;
          w.disc.position.set(x, lift + 0.014, z);
          w.disc.scale.setScalar(Math.max(0.001, Math.sqrt(spread) * 0.8));
          if (spread >= 0.55) {
            tile.body.material = fillMaterial(w, next);
            showHatch(tile, next);
          }
          if (tile.number) {
            const wanted = numberMaterial(w, tile.value, !!next && spread >= 0.5 ? dark.has(next) : !!old && dark.has(old));
            tile.number.material = wanted;
          }
        },
        finish,
      );
    }
    return () => {
      cancel();
      window.clearTimeout(applauseTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, task]);

  if (fallback) return <Pixel2D {...props} />;

  const palette = setup.palette ?? DEFAULT_PALETTE;
  return (
    <div className="pixel-view pixel3d-view">
      <div className="pixel-head">
        <figure className="pixel-goal">
          <Preview setup={setup} />
          <figcaption>Zielbild</figcaption>
        </figure>
        <div className="pixel-legend">
          {setup.rule === "numbers" ? (
            <ul aria-label="Legende">
              {palette.slice(1).map((colour, i) => (
                <li key={colour}>
                  <span className="pixel-swatch" style={{ background: pixelFill[colour] }} />
                  {i + 1} = {PIXEL_COLOUR_NAMES[colour]}
                </li>
              ))}
            </ul>
          ) : (
            ruleNote(setup) && <p>{ruleNote(setup)}</p>
          )}
        </div>
      </div>
      <div
        ref={host}
        className="pixel3d-canvas"
        role="img"
        aria-label={`Leinwand in 3D mit ${current.cols} mal ${current.rows} Feldern, Roboter auf Spalte ${current.x}, Zeile ${current.y}`}
      />
    </div>
  );
}
