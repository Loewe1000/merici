import { codeName } from "../../../course/commandNames";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { createState } from "../../../course/engine";
import {
  funkInputs,
  type FunkKind,
  type RaketeSetup,
  type RaketeState,
} from "../../../course/universes/rakete";
import Rakete2D from "./Rakete2D";
import {
  buildBackdrop,
  buildExhaust,
  buildFunkraum,
  buildRocket,
  buildStar,
  buildStation,
  crystalGeometry,
  FUNK_VIEW,
  glintTexture,
  glowTexture,
  hash,
  rockGeometries,
  SKY_FOG,
  type Funkraum,
  type FunkView,
  type Pilot,
} from "./rakete3d";
import {
  blendPose,
  chasePose,
  chaseRig,
  FOV,
  labelScale,
  labelStep,
  overviewPose,
  overviewRig,
  type Rig,
} from "./raketeCamera";
import {
  animate,
  createStage,
  groundLabel,
  loop,
  material,
  reducedMotion,
  type Stage,
} from "./stage3d";
import type { UniverseViewProps } from "./UniverseView";
import "./rakete.css";

/**
 * Abbildung Welt -> Szene
 *   Spur l (ab 0 von links)  -> x = l
 *   Reihe r (0 = Start)      -> z = -r   (die Rakete fliegt Richtung -z, also vom Betrachter weg)
 *   Höhe                     -> y (Boden bei y = 0)
 * Verfolgerkamera (raketeCamera.ts): schräg von hinten-oben über die Rakete hinweg die Bahn entlang.
 * Nah ist die Bahn breit und die Reihenzahlen sind lesbar, vorn läuft sie perspektivisch auf die
 * Station zu (Vorschau). Die Kamera fährt mit der Rakete (Reihe als Kommazahl, also weich); „Ganzes
 * Feld“ blendet auf eine Übersicht über die ganze Bahn und zurück. Zu Beginn zeigt eine kurze
 * Kamerafahrt die Übersicht (bei reduzierter Bewegung entfällt sie).
 * Die Zeichen im Feld stehen oben = oberste Reihe: state.field[field.length - 1 - row][lane].
 */
const FLY_Y = 0.55;
/** Kippwinkel der Beschriftungen zur Kamera hin (damit sie schräg von oben lesbar bleiben). */
const LABEL_TILT = 0.5;
/** Wie weit die Rakete beim Aufprall auf die belegte Zelle zufliegt (Bruchteil einer Reihe). */
const BUMP = 0.4;

const charAt = (field: string[], row: number, lane: number) =>
  field[field.length - 1 - row]?.[lane] ?? ".";

interface World {
  stage: Stage;
  rocket: THREE.Group;
  flame: THREE.Group;
  pilot: Pilot;
  stars: Map<string, THREE.Group>;
  sun: THREE.DirectionalLight;
  /** Fährt die Kamera zur Rakete in `row` (Kommazahl). */
  setCam: (row: number) => void;
  /** 0 = Verfolgerkamera, 1 = Übersicht; blendet weich. */
  setOverview: (amount: number) => void;
  overview: number;
  /** 0 … 1: Schub des Triebwerks (steht 0,3, im Flug 1, nach dem Aufprall 0). */
  thrust: number;
  /** Passt das ganze Feld in guter Größe in den Rahmen (dann bleibt die Übersicht auch im Lauf)? */
  fits: () => boolean;
  /** Nach Größenänderung: Kameragestell neu rechnen. */
  refit: () => void;
  pose: (
    lane: number,
    row: number,
    direction?: number,
    amount?: number,
  ) => void;
  showStars: (state: RaketeState) => void;
  /** Aufprallmarke an der Zelle (oder weg); Felsen dort schütteln sich. */
  mark: (cell: { row: number; lane: number; kind: string } | null) => void;
  shake: (row: number, lane: number, amount: number) => void;
  camRow: number;
}

/** Raketenflug (Korridor) – Funkraum-Aufgaben zeigen stattdessen den Funkraum an Bord. */
export default function RaketeView(props: UniverseViewProps) {
  return (props.task.universeSetup as RaketeSetup).funk ? (
    <FunkraumView {...props} />
  ) : (
    <FlugView {...props} />
  );
}

function FlugView({
  task,
  state,
  speed,
  onAnimationBusyChange,
  onReady,
}: UniverseViewProps) {
  const host = useRef<HTMLDivElement>(null);
  const world = useRef<World | null>(null);
  const shown = useRef<RaketeState | null>(null);
  const speedRef = useRef(speed);
  const [fallback, setFallback] = useState(false);
  // Kamerarichtlinie: Beim Bauen (Lauf noch nicht gestartet) zeigt die Ansicht das ganze Feld; läuft das
  // Programm, fährt sie nur dann hinter der Rakete mit, wenn das Feld sonst zu klein würde. Der Schalter
  // überstimmt das bis zum nächsten Start oder Zurücksetzen.
  const [manual, setManual] = useState<boolean | null>(null);
  const [overview, setOverview] = useState(true);
  const building = state.steps === 0;
  const overviewRef = useRef(overview);
  overviewRef.current = overview;
  useEffect(() => setManual(null), [building, task]);
  const blend = useRef<(() => void) | null>(null);
  speedRef.current = speed;
  const initial = useMemo(
    () => createState(task).universe as RaketeState,
    [task],
  );
  const setup = task.universeSetup as RaketeSetup;
  const current = (state.universe ?? initial) as RaketeState;
  const lanes = initial.field[0]?.length ?? 1;
  const top = initial.field.length - 1;
  const starTotal = useMemo(
    () => initial.field.join("").split("*").length - 1,
    [initial],
  );
  const starNeed =
    setup.stars === undefined
      ? 0
      : setup.stars === "all"
        ? starTotal
        : setup.stars;

  // Szene einmal pro Aufgabe aufbauen.
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const stage = createStage(element, {
      background: SKY_FOG,
      projection: "perspective",
      rotate: "none",
    });
    if (!stage) {
      setFallback(true);
      return;
    }
    const scene = stage.scene;
    const centre = (lanes - 1) / 2;
    const length = top + 3.8; // Boden von z = +1.6 (hinter den Spurnummern) bis hinter die Station
    const midZ = -top / 2 - 0.3;
    const camera = stage.camera as THREE.PerspectiveCamera;
    camera.fov = FOV;
    camera.far = 600;

    // Boden, Spuren, Reihenlinien
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(lanes + 1.6, 0.1, length),
      material("#14122e", { roughness: 0.95 }),
    );
    floor.position.set(centre, -0.05, midZ);
    floor.receiveShadow = true;
    scene.add(floor);
    const tileGeometry = new THREE.BoxGeometry(0.94, 0.02, top + 3.8);
    const tiles = [material("#1e1b47"), material("#262256")];
    for (let l = 0; l < lanes; l++) {
      const tile = new THREE.Mesh(tileGeometry, tiles[l % 2]);
      tile.position.set(l, 0.01, midZ);
      tile.receiveShadow = true;
      scene.add(tile);
    }
    const lines: number[] = [];
    for (let r = -1; r <= top; r++) {
      const z = -(r - 0.5);
      lines.push(-0.5, 0.025, z, lanes - 0.5, 0.025, z);
    }
    for (let l = 0; l <= lanes; l++)
      lines.push(l - 0.5, 0.025, 1.5, l - 0.5, 0.025, -(top - 0.5));
    const lineGeometry = new THREE.BufferGeometry();
    lineGeometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(lines, 3),
    );
    scene.add(
      new THREE.LineSegments(
        lineGeometry,
        new THREE.LineBasicMaterial({
          color: "#96b3df",
          transparent: true,
          opacity: 0.2,
        }),
      ),
    );
    const rail = material("#96b3df", {
      emissive: "#5b84c4",
      emissiveIntensity: 0.6,
      roughness: 0.4,
    });
    const railGeometry = new THREE.BoxGeometry(0.07, 0.1, top + 3.8);
    for (const x of [-0.55, lanes - 0.45]) {
      const bar = new THREE.Mesh(railGeometry, rail);
      bar.position.set(x, 0.04, midZ);
      scene.add(bar);
    }

    // Zielspur der Station hervorheben
    let strip: THREE.MeshBasicMaterial | null = null;
    if (setup.station !== undefined) {
      strip = new THREE.MeshBasicMaterial({
        color: "#ffd66b",
        transparent: true,
        opacity: 0.2,
        depthWrite: false,
      });
      const plane = new THREE.Mesh(
        new THREE.PlaneGeometry(0.94, top - 0.4),
        strip,
      );
      plane.rotation.x = -Math.PI / 2;
      plane.position.set(setup.station, 0.03, -(top / 2) + 0.3);
      scene.add(plane);
    }

    // Reihennummern am linken Rand (leicht zur Kamera geneigt, damit sie schräg von oben lesbar bleiben)
    const rowLabels: THREE.Mesh[] = [];
    for (let r = 0; r <= top; r++) {
      const label = groundLabel(
        String(r),
        0.6,
        r === top ? "#ffd66b" : "#dbe7ff",
      );
      label.rotation.x = -Math.PI / 2 + LABEL_TILT;
      // Durchsichtige Beschriftungen dürfen nichts dahinter abdecken (Zielspur-Streifen, Schein).
      (label.material as THREE.Material).depthWrite = false;
      label.position.set(-1.3, 0.2, -r);
      scene.add(label);
      rowLabels.push(label);
    }

    // Spurnummern groß hinter der Rakete; fahren mit der Kamera
    const labels = new THREE.Group();
    for (let l = 0; l < lanes; l++) {
      const label = groundLabel(
        String(l),
        0.8,
        l === setup.station ? "#ffd66b" : "#dbe7ff",
      );
      label.rotation.x = -Math.PI / 2 + LABEL_TILT;
      (label.material as THREE.Material).depthWrite = false;
      label.position.set(l, 0.28, 0);
      labels.add(label);
    }
    scene.add(labels);

    // Station
    const station = buildStation(lanes, setup.station);
    station.group.position.z = -top;
    scene.add(station.group);

    // Asteroiden (teilen sich Geometrien und Materialien)
    const rocks = rockGeometries();
    const rockMaterials = [
      material("#8a819f", { flatShading: true, roughness: 0.62, metalness: 0.12 }),
      material("#766c93", { flatShading: true, roughness: 0.68, metalness: 0.1 }),
      material("#9a8fae", { flatShading: true, roughness: 0.55, metalness: 0.14 }),
    ];
    const spinners: { object: THREE.Mesh; rate: number; phase: number }[] = [];
    // Belegte Zellen zeigt zusätzlich der Boden: getönte Zelle mit dunklem Fleck, auch wenn die Perspektive
    // den Felsen verschiebt (hohe Körper wandern in der Schrägsicht auf dem Bild nach oben).
    const blockedTile = new THREE.PlaneGeometry(0.9, 0.9);
    const blockedMaterial = new THREE.MeshBasicMaterial({
      color: "#9a3a6a",
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    });
    const blockedShadow = new THREE.CircleGeometry(0.4, 20);
    const blockedShadowMaterial = new THREE.MeshBasicMaterial({
      color: "#05031a",
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
    });
    const rockAt = new Map<string, THREE.Mesh>();
    for (let row = 1; row < top; row++)
      for (let lane = 0; lane < lanes; lane++) {
        if (charAt(initial.field, row, lane) !== "#") continue;
        const tile = new THREE.Mesh(blockedTile, blockedMaterial);
        tile.rotation.x = -Math.PI / 2;
        tile.position.set(lane, 0.032, -row);
        tile.renderOrder = 1;
        const dot = new THREE.Mesh(blockedShadow, blockedShadowMaterial);
        dot.rotation.x = -Math.PI / 2;
        dot.position.set(lane, 0.036, -row);
        dot.renderOrder = 2;
        scene.add(tile, dot);
        const rockMaterial =
          rockMaterials[Math.floor(hash(row, lane, 2) * rockMaterials.length)];
        const rock = new THREE.Mesh(
          rocks[Math.floor(hash(row, lane, 1) * rocks.length)],
          rockMaterial,
        );
        // Mitte der Zelle, nie über den Rand: Radius höchstens etwa 0,34 bei Zellbreite 1.
        rock.position.set(lane, 0.3, -row);
        const size = 0.62 + hash(row, lane, 3) * 0.08;
        rock.scale.set(size, size * (0.9 + hash(row, lane, 4) * 0.1), size);
        rock.rotation.set(
          hash(row, lane, 6) * 6,
          hash(row, lane, 7) * 6,
          hash(row, lane, 8) * 6,
        );
        rock.castShadow = true;
        rock.receiveShadow = true;
        // Manche Brocken tragen einen kleinen Begleiter, der in derselben Zelle bleibt.
        if (hash(row, lane, 11) > 0.45) {
          const pebble = new THREE.Mesh(
            rocks[Math.floor(hash(row, lane, 12) * rocks.length)],
            rockMaterial,
          );
          pebble.position.set(0.3, 0.2, 0.1);
          pebble.scale.setScalar(0.34 + hash(row, lane, 14) * 0.12);
          pebble.castShadow = true;
          rock.add(pebble);
        }
        scene.add(rock);
        rockAt.set(`${row},${lane}`, rock);
        spinners.push({
          object: rock,
          rate: (hash(row, lane, 9) - 0.5) * 0.5,
          phase: hash(row, lane, 10) * 6,
        });
      }

    // Aufprallmarke: die Zelle, in die der gescheiterte Befehl führen sollte.
    const crashMaterial = new THREE.MeshBasicMaterial({
      color: "#ff4d6d",
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    const crashMark = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.96), crashMaterial);
    crashMark.rotation.x = -Math.PI / 2;
    crashMark.renderOrder = 3;
    crashMark.visible = false;
    scene.add(crashMark);

    // Kristalle
    const crystal = crystalGeometry();
    const crystalMaterial = material("#ffd66b", {
      emissive: "#ffb830",
      emissiveIntensity: 0.75,
      roughness: 0.18,
      metalness: 0.25,
      flatShading: true,
    });
    const glowMaterial = new THREE.SpriteMaterial({
      map: glowTexture(),
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const glintMaterial = new THREE.SpriteMaterial({
      map: glintTexture(),
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const stars = new Map<string, THREE.Group>();
    for (let row = 1; row <= top; row++)
      for (let lane = 0; lane < lanes; lane++) {
        if (charAt(initial.field, row, lane) !== "*") continue;
        const star = buildStar(crystal, crystalMaterial, glowMaterial, glintMaterial);
        star.position.set(lane, 0.5, -row);
        scene.add(star);
        stars.set(`${row},${lane}`, star);
      }

    const backdrop = buildBackdrop(scene, centre, top);

    // Rakete
    const { group: rocket, flame, pilot } = buildRocket();
    scene.add(rocket);
    flame.scale.set(0.9, 0.7, 0.9); // Grundstellung (bei reduzierter Bewegung flackert nichts)
    const exhaust = buildExhaust();
    scene.add(exhaust.points);
    const nozzle = new THREE.Vector3();

    const sun = scene.children.find(
      (c) => c instanceof THREE.DirectionalLight,
    ) as THREE.DirectionalLight;
    Object.assign(sun.shadow.camera, {
      left: -13,
      right: 13,
      top: 13,
      bottom: -13,
      near: 0.5,
      far: 70,
    });
    sun.shadow.camera.updateProjectionMatrix();

    // Kameragestelle (Verfolger und Übersicht) hängen vom Seitenverhältnis ab.
    let chase: Rig = chaseRig(1.4, lanes);
    let whole: Rig = overviewRig(1.4, lanes, top);
    let skyAspect = 1.4;
    let applying = false;
    let zoom = 1;
    const apply = () => {
      const pose = blendPose(
        chasePose(chase, centre, w.camRow),
        overviewPose(whole, centre),
        w.overview,
      );
      const base = pose.position.distanceTo(pose.target);
      applying = true;
      stage.controls.minDistance = base * 0.55;
      stage.controls.maxDistance = base * 1.8;
      stage.camera.position.copy(
        pose.target.clone().lerp(pose.position, zoom),
      );
      stage.controls.target.copy(pose.target);
      stage.controls.update();
      applying = false;
      baseDistance = base;
      // Licht und Schatten folgen dem Blickpunkt.
      sun.target.position.copy(pose.target);
      sun.position.copy(pose.target).add(new THREE.Vector3(5, 13, 7));
    };
    let baseDistance = 1;
    stage.controls.enableZoom = true;
    stage.controls.addEventListener("change", () => {
      if (applying || baseDistance <= 0) return;
      const distance = stage.camera.position.distanceTo(stage.controls.target);
      zoom = Math.min(1.8, Math.max(0.55, distance / baseDistance));
    });
    const sizeOf = () => {
      const { clientWidth, clientHeight } = element;
      return clientWidth && clientHeight ? clientWidth / clientHeight : 1.4;
    };
    // Spurnummern hinter der Rakete; in der Übersicht fest unter dem Feld. Dort wachsen alle Nummern,
    // bis sie auch auf kleinen Rahmen lesbar sind; wird es zwischen den Reihen eng, steht nur jede zweite da.
    const placeLabels = () => {
      labels.position.z =
        -(w.camRow - 1) * (1 - w.overview) + w.overview * 1;
      const unit =
        element.clientHeight /
        (2 * whole.distance * Math.tan((FOV * Math.PI) / 360));
      const grow = (size: number, limit: number) =>
        1 + (labelScale(unit, size, limit) - 1) * w.overview;
      const rowScale = grow(0.6, 2.4);
      const step = w.overview > 0.5 ? labelStep(unit) : 1;
      rowLabels.forEach((label, r) => {
        label.scale.setScalar(rowScale);
        label.visible =
          r === top || (r % step === 0 && (step === 1 || top - r >= step));
      });
      const laneScale = grow(0.8, 1.8);
      for (const label of labels.children) label.scale.setScalar(laneScale);
    };
    const w: World = {
      stage,
      rocket,
      flame,
      pilot,
      stars,
      sun,
      camRow: 0,
      overview: 0,
      thrust: 0.3,
      fits: () => whole.distance <= chase.distance * 1.4,
      setCam(row) {
        w.camRow = row;
        placeLabels();
        apply();
      },
      setOverview(amount) {
        w.overview = amount;
        placeLabels();
        apply();
      },
      refit() {
        const aspect = sizeOf();
        chase = chaseRig(aspect, lanes);
        whole = overviewRig(aspect, lanes, top);
        if (Math.abs(aspect - skyAspect) > 0.02) {
          skyAspect = aspect;
          backdrop.setAspect(aspect);
        }
        placeLabels();
        apply();
        stage.render();
      },
      pose(lane, row, direction = 0, amount = 0) {
        rocket.position.set(lane, FLY_Y, -row);
        rocket.rotation.set(
          0,
          -direction * 0.42 * amount,
          -direction * 0.3 * amount,
        );
      },
      mark(cell) {
        crashMark.visible = !!cell && cell.kind === "asteroid";
        if (cell) crashMark.position.set(cell.lane, 0.045, -cell.row);
      },
      shake(row, lane, amount) {
        const rock = rockAt.get(`${row},${lane}`);
        if (rock) rock.position.x = lane + Math.sin(amount * 40) * 0.05 * (1 - amount);
      },
      showStars(value) {
        for (const [key, star] of stars) {
          const [row, lane] = key.split(",").map(Number);
          const there = charAt(value.field, row, lane) === "*";
          star.visible = there;
          star.scale.setScalar(1);
          star.userData.busy = false;
        }
      },
    };
    world.current = w;
    shown.current = null;
    w.camRow = initial.row;
    w.overview = building || w.fits() ? 1 : 0;
    setOverview(w.overview === 1);
    placeLabels();
    w.refit();
    const observer = new ResizeObserver(() => w.refit());
    observer.observe(element);

    const glints = [...stars.values()].map((s) => s.getObjectByName("glint")!);
    let lastTime = 0;
    let level = 0.3;
    const stopLoop = loop(stage, (t) => {
      for (const s of spinners) {
        s.object.rotation.y += s.rate * 0.016;
        s.object.rotation.x += s.rate * 0.009;
      }
      let i = 0;
      for (const [key, star] of stars) {
        const glint = glints[i++];
        if (!star.visible || star.userData.busy) continue;
        const [row, lane] = key.split(",").map(Number);
        star.rotation.y = t * 1.4 + lane;
        star.position.y = 0.5 + Math.sin(t * 2 + row) * 0.05;
        star.scale.setScalar(1 + Math.sin(t * 3 + row + lane) * 0.06);
        glint.scale.setScalar(0.45 + 0.3 * (0.5 + 0.5 * Math.sin(t * 2.6 + row * 1.7 + lane)));
      }
      // Flamme: Länge und Breite flackern, Schub bestimmt die Grundlänge; im Flug zieht eine Abgasfahne mit.
      const dt = Math.min(0.1, Math.max(0, t - lastTime));
      lastTime = t;
      level += (w.thrust - level) * Math.min(1, dt * 8);
      const flicker = Math.sin(t * 41) * 0.12 + Math.sin(t * 23) * 0.08 + Math.sin(t * 67) * 0.05;
      flame.scale.set(
        0.8 + level * 0.25 - flicker * 0.4,
        0.35 + level * 0.8 + flicker,
        0.8 + level * 0.25 - flicker * 0.4,
      );
      rocket.updateMatrixWorld();
      nozzle.set(0, -0.5, 0).applyMatrix4(flame.parent!.matrixWorld);
      exhaust.update(dt, w.thrust > 0.6 ? nozzle : null, 38);
      pilot.tick(t);
      backdrop.tick(t);
      station.tick(t);
      crashMaterial.opacity = 0.4 + Math.sin(t * 6) * 0.2;
      if (strip) strip.opacity = 0.17 + Math.sin(t * 2.2) * 0.06;
    });
    onReady?.(true);
    return () => {
      blend.current?.();
      blend.current = null;
      observer.disconnect();
      stopLoop();
      world.current = null;
      if (scene.background instanceof THREE.Texture) scene.background.dispose();
      stage.dispose();
      onReady?.(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [task]);

  // Richtlinie anwenden.
  useEffect(() => {
    const w = world.current;
    if (!w) return;
    // Nach dem Andocken zeigt die Ansicht wieder den ganzen Weg.
    setOverview(manual ?? (building || current.docked || w.fits()));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [manual, building, current.docked, task]);

  // „Ganzes Feld“ ein- und ausblenden.
  useEffect(() => {
    const w = world.current;
    if (!w) return;
    const goal = overview ? 1 : 0;
    if (w.overview === goal) return;
    blend.current?.();
    const from = w.overview;
    blend.current = animate(
      w.stage,
      reducedMotion() ? 0 : 700,
      (t) => w.setOverview(from + (goal - from) * t),
      () => {
        blend.current = null;
        w.setOverview(goal);
        w.stage.render();
      },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [overview]);

  // Vom gezeigten zum neuen Zustand fliegen.
  useEffect(() => {
    const w = world.current;
    if (!w) return;
    const from = shown.current;
    const to = current;
    const rest = (value: RaketeState) => {
      // The scene effect's cleanup may have disposed this world before an animation was cancelled.
      if (world.current !== w) return;
      w.showStars(value);
      // Nach einem Aufprall steht die Rakete kurz vor der Zelle, in die sie wollte, und die Zelle leuchtet.
      const crash = value.crash;
      w.thrust = crash ? 0 : 0.3;
      w.mark(crash ?? null);
      const bump = crash ? BUMP : 0;
      if (crash) w.shake(crash.row, crash.lane, 1);
      w.pose(
        crash ? value.lane + (crash.lane - value.lane) * bump : value.lane,
        value.row + bump,
      );
      w.setCam(value.row + bump);
      w.stage.render();
      shown.current = structuredClone(value);
    };
    // Die Figur im Bullauge: freut sich über Sterne und die Station, erschrickt beim Aufprall.
    if (from && to.crash && !from.crash) w.pilot.react("scared", 0.32);
    else if (from && (to.stars > from.stars || (to.docked && !from.docked)))
      w.pilot.react("happy", 0.15);
    else w.pilot.react("idle");
    if (reducedMotion()) w.pilot.tick(0);
    const crashing =
      !!from &&
      !!to.crash &&
      !from.crash &&
      from.row === to.row &&
      from.lane === to.lane;
    if (crashing && !reducedMotion() && state.steps > 0) {
      const crash = to.crash!;
      onAnimationBusyChange(true);
      w.thrust = 1;
      w.showStars(to);
      const cancel = animate(
        w.stage,
        720 / Math.max(speedRef.current, 0.25),
        (_t, raw) => {
          const flight = Math.min(1, raw / 0.45);
          const f = BUMP * (1 - (1 - flight) ** 2);
          const after = Math.max(0, (raw - 0.45) / 0.55);
          w.pose(
            to.lane + (crash.lane - to.lane) * f,
            to.row + f,
            1,
            Math.sin(after * 30) * (1 - after) * 0.5,
          );
          w.setCam(to.row + f);
          w.mark(raw >= 0.45 ? crash : null);
          if (raw >= 0.45) w.shake(crash.row, crash.lane, after);
        },
        () => {
          rest(to);
          onAnimationBusyChange(false);
        },
      );
      return () => {
        cancel();
        onAnimationBusyChange(false);
      };
    }
    const advanced =
      !!from && to.row === from.row + 1 && Math.abs(to.lane - from.lane) <= 1;
    if (!from || reducedMotion() || state.steps === 0 || !advanced) {
      rest(to);
      return;
    }
    const direction = to.lane - from.lane;
    onAnimationBusyChange(true);
    w.thrust = 1;
    w.showStars(from);
    const cancel = animate(
      w.stage,
      380 / Math.max(speedRef.current, 0.25),
      (t, raw) => {
        w.pose(
          from.lane + direction * t,
          from.row + t,
          direction,
          Math.sin(Math.PI * raw),
        );
        w.setCam(from.row + t);
        // Eingesammelter Stern schrumpft und dreht sich.
        const key = `${to.row},${to.lane}`;
        const star = w.stars.get(key);
        if (
          star &&
          charAt(from.field, to.row, to.lane) === "*" &&
          charAt(to.field, to.row, to.lane) !== "*"
        ) {
          star.userData.busy = true;
          star.visible = raw < 1;
          star.scale.setScalar(
            Math.max(0.001, 1 + Math.sin(raw * Math.PI) * 0.4 - raw * 1.2),
          );
          star.rotation.y += 0.4;
        }
      },
      () => {
        rest(to);
        onAnimationBusyChange(false);
      },
    );
    return () => {
      cancel();
      onAnimationBusyChange(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, task]);

  if (fallback)
    return (
      <Rakete2D
        task={task}
        state={state}
        speed={speed}
        onAnimationBusyChange={onAnimationBusyChange}
        onReady={onReady}
      />
    );
  return (
    <div className="rakete-view rakete-flug3d">
      <div className="rakete-flug-bar">
        <div className="rakete-flug-chips" aria-hidden="true">
          {setup.station !== undefined && (
            <span className="is-goal">Station: Spur {setup.station}</span>
          )}
          {starNeed > 0 && (
            <span>
              Sterne {current.stars} / {starNeed}
            </span>
          )}
        </div>
        <button
          type="button"
          className="rakete3d-overview"
          aria-pressed={overview}
          title={
            overview
              ? "Wieder hinter der Rakete mitfliegen"
              : "Die ganze Bahn von oben zeigen"
          }
          onClick={() => setManual(!overview)}
        >
          {overview ? "Mitfliegen" : "Ganzes Feld"}
        </button>
      </div>
      <div
        ref={host}
        className="rakete3d-canvas"
        role="img"
        aria-label={`Raketenflug in 3D: Spur ${current.lane}, Reihe ${current.row} von ${top}, ${current.stars} Sterne${current.docked ? ", angedockt" : ""}`}
      />
    </div>
  );
}

const FUNK_TITLES: Record<FunkKind, string> = {
  count: "Buchstaben zählen",
  echo: "Funkspruch bestätigen",
  first: "Erstes Zeichen",
  reverse: "Text umkehren",
  position: "Stelle im Alphabet",
  caesar: "Caesar entschlüsseln",
  crack: "Schlüssel finden",
  fence: "Gartenzaun",
  ends: "Erstes und letztes Zeichen",
  vowels: "Vokale zählen",
  second: "Jedes zweite Zeichen",
  find: "Buchstaben suchen",
  palindrome: "Palindrom-Prüfung",
  firstWord: "Erstes Wort",
  shiftLetter: "Buchstabe verschieben",
  encrypt: "Caesar verschlüsseln",
  brute: "Brute Force",
  keyspace: "Schlüsselraum",
  vigenere: "Vigenère verschlüsseln",
  vigenereDecrypt: "Vigenère entschlüsseln",
  known: "Bekannter Klartext",
  crackFull: "Funkspruch knacken",
  rleEncode: "Lauflänge codieren",
  rleDecode: "Lauflänge decodieren",
  parityAppend: "Paritätsbit anhängen",
  parityCheck: "Parität prüfen",
  hammingEncode: "Hamming codieren",
  hammingSyndrome: "Fehlerstelle finden",
  hammingFix: "Bit korrigieren",
  hammingMessage: "Nachricht aus Blöcken",
  huffEncode: "Huffman codieren",
  huffDecode: "Huffman decodieren",
  huffSaved: "Bits sparen",
  huffTree: "Huffman-Baum bauen",
  huffLengths: "Codelängen bestimmen",
  eanCheck: "Prüfziffer prüfen",
};

/** Aufgaben, deren erste Eingabe ein Caesar-Schlüssel ist (die Scheibe dreht sich darauf). */
const KEYED: FunkKind[] = ["caesar", "encrypt", "shiftLetter"];

/**
 * Funkraum an Bord der Station (orthografisch, Kamera darf nur kippen): Lochstreifen mit
 * dem Funkspruch, Caesar-Scheibe, Lautsprecher, Antenne und die Antwort als Leuchtschrift.
 * Die Szene steht in `buildFunkraum` (rakete3d.ts); hier laufen nur Aufbau und Übergänge.
 */
function FunkraumView({
  task,
  state,
  speed,
  onAnimationBusyChange,
  onReady,
}: UniverseViewProps) {
  const host = useRef<HTMLDivElement>(null);
  const room = useRef<Funkraum | null>(null);
  const shown = useRef<FunkView | null>(null);
  const speedRef = useRef(speed);
  const [fallback, setFallback] = useState(false);
  speedRef.current = speed;
  const setup = task.universeSetup as RaketeSetup;
  const funk = setup.funk!;
  const inputs = setup.inputs ?? funkInputs(funk);
  const message = String(inputs.at(-1) ?? "");
  const incoming =
    funk.kind === "huffTree" || funk.kind === "huffLengths"
      ? "4 Häufigkeiten"
      : `Funkspruch mit ${message.length} Zeichen`;
  const view: FunkView = { read: state.inputIndex, output: state.output };
  const viewKey = JSON.stringify([view.read, view.output]);

  // Szene einmal pro Aufgabe aufbauen.
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const stage = createStage(element, {
      background: "#0d0b24",
      view: FUNK_VIEW,
      projection: "orthographic",
      rotate: "tilt",
    });
    if (!stage) {
      setFallback(true);
      return;
    }
    const funkraum = buildFunkraum(stage, { kind: funk.kind, inputs });
    stage.fit(new THREE.Box3().setFromObject(funkraum.board), FUNK_VIEW, 0.1);
    room.current = funkraum;
    shown.current = null;
    const stopLoop = loop(stage, (t) => funkraum.idle(t));
    onReady?.(true);
    return () => {
      stopLoop();
      room.current = null;
      stage.dispose();
      onReady?.(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [task]);

  // Vom gezeigten zum neuen Zustand überblenden.
  useEffect(() => {
    const funkraum = room.current;
    if (!funkraum) return;
    const from = shown.current;
    const to: FunkView = {
      read: view.read,
      output: structuredClone(view.output),
    };
    if (!from || to.read < from.read || to.output.length < from.output.length) {
      funkraum.show(to);
      shown.current = to;
      return;
    }
    if (
      from.read === to.read &&
      JSON.stringify(from.output) === JSON.stringify(to.output)
    )
      return;
    onAnimationBusyChange(true);
    const cancel = funkraum.play(from, to, speedRef.current, () => {
      shown.current = to;
      onAnimationBusyChange(false);
    });
    return () => {
      cancel();
      onAnimationBusyChange(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewKey, task]);

  if (fallback)
    return (
      <Rakete2D
        task={task}
        state={state}
        speed={speed}
        onAnimationBusyChange={onAnimationBusyChange}
        onReady={onReady}
      />
    );
  const sent = view.output.length;
  return (
    <div
      className="rakete-view rakete-funk3d"
      role="img"
      aria-label={`Funkraum in 3D, ${FUNK_TITLES[funk.kind]}: ${incoming} ${view.read >= inputs.length ? "gelesen" : `wartet auf ${codeName("read", "javascript")}()`}, ${sent === 0 ? "noch nichts gesendet" : `${sent} ${sent === 1 ? "Antwort" : "Antworten"} gesendet: ${view.output.join(", ")}`}`}
    >
      <div className="rakete-funk-bar" aria-hidden="true">
        {/* Bei Scheibenaufgaben mit drei Hinweisen entfällt der Titel, damit die Leiste einzeilig bleibt. */}
        {!(KEYED.includes(funk.kind) || funk.kind === "crack") && (
          <span>{FUNK_TITLES[funk.kind]}</span>
        )}
        {KEYED.includes(funk.kind) && view.read >= 1 && (
          <span className="is-goal">Schlüssel: {String(inputs[0])}</span>
        )}
        {funk.kind === "find" && view.read >= 1 && (
          <span className="is-goal">Gesucht: {String(inputs[0])}</span>
        )}
        {(funk.kind === "vigenere" || funk.kind === "vigenereDecrypt") &&
          view.read >= 1 && (
            <span className="is-goal">Schlüsselwort: {String(inputs[0])}</span>
          )}
        {funk.kind === "known" && view.read >= 1 && (
          <span className="is-goal">Klartext: {String(inputs[0])}</span>
        )}
        {(KEYED.includes(funk.kind) || funk.kind === "crack") && (
          <span>außen Klartext · innen Geheimtext</span>
        )}
        {(funk.kind === "crack" || funk.kind === "crackFull") && (
          <span className="is-goal">E = häufigster Buchstabe</span>
        )}
        {(funk.kind === "position" ||
          funk.kind === "crack" ||
          funk.kind === "crackFull" ||
          funk.kind === "brute" ||
          funk.kind === "known" ||
          KEYED.includes(funk.kind)) && <span>A = Stelle 0</span>}
      </div>
      <div ref={host} className="rakete3d-canvas" />
    </div>
  );
}
