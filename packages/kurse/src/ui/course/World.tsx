import { useEffect, useRef, useState, type RefObject } from "react";
import { Camera, Check, Eye, LocateFixed, Lock, PictureInPicture2 } from "lucide-react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { Task, WorldState, WorldStation } from "../../course/engine";
import { START_CAMERA, fitLessonView, lessonBounds, overviewTilePx, startQuarter } from "../../course/worldFraming";
import { STEP_HEIGHT, heightAt } from "../../course/heights";
import { ICE_LABEL, REED_SITE_LABEL, nutriaCell } from "../../course/nutriaCell";
import { sichtVon } from "../../course/sicht";
import { figurName, figurText } from "../../course/figur";
import { useFigur } from "../../course/useFigur";
import SichtKarte from "./SichtKarte";
import { NutrottoAnimation } from "./NutrottoAnimation";
import { WorldWind } from "./WorldWind";
import {
  ASSETS,
  GROUND,
  PALETTE,
  countTriangles,
  createKit,
  buildNutrotto,
  material,
  mesh,
  placeAtEdge,
  placeAtCorner,
  placeOnTile,
  pickAssets,
  buildNutriaThings,
  sideLandTiles,
  sideLandCells,
  sideLandPads,
  animationState,
  buildReedBridges,
  usesReeds,
  animateWater,
  animateIce,
  sortTransparent,
  shoreOf,
  keepOutOf,
  buildGroundMarks,
  waterBody,
  buildTerrain,
  animateFalls,
  bakeStatic,
  freezeStatic,
  InstancedProxies,
  type WaterStyle,
  objectTiles,
  type BedRig,
  type BridgeRig,
  type GateRig,
  type LampRig,
  type LeverRig,
  type StationRig,
} from "./gardenAssets";
import { Menu, type MenuEntry } from "./ds";
import {
  CAMERA_MODE_HINT,
  CAMERA_MODE_LABEL,
  DEFAULT_CAMERA,
  EYE,
  EYE_FOG,
  FOLLOW_TILE_PX,
  MAX_FOLLOW_ZOOM,
  MAX_YAW_SPEED,
  PIP_BORDER,
  PIP_HIDDEN,
  PIP_HOLD_MS,
  SICHT_FOG,
  SICHT_HINWEIS,
  autoCamera,
  cameraPhase,
  eyeFov,
  eyePosition,
  pipFade,
  pipFrame,
  pipInner,
  readCameraPrefs,
  resolveCamera,
  shortestAngle,
  taskTurnsOrSenses,
  writeCameraPrefs,
  type Box,
  type CameraChoice,
  type CameraPrefs,
  type CameraView,
  type PipFade,
} from "./worldCamera";
import "./world-camera.css";
import { SLOW_MOTION } from "../../course/slowMotion";

type WorldProps = {
  task: Task;
  state: WorldState;
  speed: number;
  focusArea: RefObject<HTMLDivElement | null>;
  onAnimationBusyChange: (busy: boolean) => void;
  onReady?: (ready: boolean) => void;
  /** Lehrkraft-Ansicht: Auch ein Level „nur Nutrottos Sicht“ zeigt die ganze Welt. */
  showAll?: boolean;
};

function disposeScene(scene: THREE.Scene) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  scene.traverse((object) => {
    if (
      object instanceof THREE.DirectionalLight ||
      object instanceof THREE.PointLight ||
      object instanceof THREE.SpotLight
    )
      object.shadow.dispose();
    if ((object as THREE.InstancedMesh).isInstancedMesh) (object as THREE.InstancedMesh).dispose();
    if (object instanceof THREE.Mesh || object instanceof THREE.Line) {
      geometries.add(object.geometry);
      for (const value of Array.isArray(object.material)
        ? object.material
        : [object.material]) {
        materials.add(value);
        (value as THREE.MeshBasicMaterial).map?.dispose();
      }
    }
  });
  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach((surface) => surface.dispose());
}

export default function World({
  task,
  state,
  speed,
  focusArea,
  onAnimationBusyChange,
  onReady,
  showAll,
}: WorldProps) {
  const host = useRef<HTMLDivElement>(null);
  const latest = useRef(state);
  const playbackSpeed = useRef(speed);
  const animation = useRef<NutrottoAnimation | null>(null);
  const resetCamera = useRef<(() => void) | null>(null);
  const invalidate = useRef<(() => void) | null>(null);
  const figur = useFigur(); // Texte nennen die gewählte Figur
  const [fallback, setFallback] = useState(false);
  const [cameraPrefs, setCameraPrefs] = useState<CameraPrefs>(readCameraPrefs);
  // „Im Dunkeln“ (Task.eyeOnly): nur Nutrottos Sicht, bis das Level geschafft ist und die Auflösung angesehen wird.
  const [revealed, setRevealed] = useState(false);
  const canReveal = !!task.eyeOnly && !showAll && state.status === "success";
  const sight = !!task.eyeOnly && !showAll && !(revealed && canReveal);
  // Gezeigte Ansicht: ausdrückliche Wahl vor Automatik (siehe worldCamera.ts, `resolveCamera`).
  const [view, setView] = useState<CameraView>(() =>
    resolveCamera({
      prefs: cameraPrefs,
      phase: "build",
      turnsOrSenses: false,
      tilePx: 99,
      sight,
    }),
  );
  const cameraState = useRef({
    prefs: cameraPrefs,
    snap: true,
    view,
    held: undefined as CameraView | undefined,
    tilePx: 99,
    followZoom: 1,
    sight,
    pip: PIP_HIDDEN as PipFade,
  });
  const chooseCamera = (next: CameraPrefs) => {
    setCameraPrefs(next);
    writeCameraPrefs(next);
  };
  useEffect(() => {
    cameraState.current.prefs = cameraPrefs;
    cameraState.current.snap = true;
    invalidate.current?.();
  }, [cameraPrefs]);
  useEffect(() => {
    cameraState.current.sight = sight;
    cameraState.current.snap = true;
    invalidate.current?.();
  }, [sight]);
  // Ein neuer Lauf, Zurücksetzen oder eine neue Welt beendet die Auflösung.
  useEffect(() => {
    if (state.status !== "success") setRevealed(false);
  }, [state.status, task]);
  useEffect(() => {
    latest.current = state;
    animation.current?.observe(animationState(task, state));
    invalidate.current?.();
  }, [state, task]);
  useEffect(() => {
    playbackSpeed.current = speed;
    invalidate.current?.();
  }, [speed]);

  useEffect(() => {
    const container = host.current;
    if (!container) return;
    let renderer: THREE.WebGLRenderer | undefined;
    let controls: OrbitControls | undefined;
    let observer: ResizeObserver | undefined;
    let frame = 0;
    let disposed = false;
    let contextLost = false;
    let previousTime = 0;
    let slowClock = performance.now();
    let renderFrame: ((time: number) => void) | undefined;
    let restoreAnimation: (() => void) | undefined;
    const motionPreference = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
    let motionReduced = motionPreference.matches;
    const stopFrames = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      previousTime = 0;
    };
    const requestFrame = () => {
      if (disposed || contextLost || document.hidden || frame) return;
      frame = requestAnimationFrame((time) => {
        frame = 0;
        renderFrame?.(time);
      });
    };
    invalidate.current = requestFrame;
    const visibilityChanged = () => {
      if (document.hidden) stopFrames();
      else requestFrame();
    };
    const preferenceChanged = () => {
      motionReduced = motionPreference.matches;
      if (controls) controls.enableDamping = !motionReduced;
      if (!contextLost) {
        onAnimationBusyChange(false);
        restoreAnimation?.();
      }
      requestFrame();
    };
    const contextWasLost = (event: Event) => {
      event.preventDefault();
      contextLost = true;
      stopFrames();
      animation.current = null;
      onAnimationBusyChange(false);
      if (renderer) renderer.domElement.style.visibility = "hidden";
      setFallback(true);
    };
    const contextWasRestored = () => {
      if (disposed) return;
      contextLost = false;
      restoreAnimation?.();
      if (renderer) renderer.domElement.style.visibility = "visible";
      setFallback(false);
      requestFrame();
    };
    document.addEventListener("visibilitychange", visibilityChanged);
    motionPreference.addEventListener("change", preferenceChanged);
    cameraState.current.held = undefined;
    cameraState.current.followZoom = 1;
    cameraState.current.pip = PIP_HIDDEN;
    let pipHold: ReturnType<typeof setTimeout> | undefined;
    let pipTarget: THREE.WebGLRenderTarget | undefined;
    const pipQuad = new THREE.MeshBasicMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    const pipQuadGeometry = new THREE.PlaneGeometry(2, 2);
    const turnsOrSenses = taskTurnsOrSenses(task);
    let resizeCamera:
      ((width: number, height: number, focus: DOMRect) => boolean) | undefined;
    let applyFollowZoom: ((delta: number) => void) | undefined;
    let pipBox: Box | undefined;
    const resize = () => {
      if (disposed) return;
      const bounds = container.getBoundingClientRect();
      const focus = focusArea.current?.getBoundingClientRect() ?? bounds;
      const root = container.parentElement!;
      root.style.setProperty("--focus-left", `${focus.left - bounds.left}px`);
      root.style.setProperty("--focus-top", `${focus.top - bounds.top}px`);
      root.style.setProperty("--focus-width", `${focus.width}px`);
      root.style.setProperty("--focus-height", `${focus.height}px`);
      // Bild-im-Bild: unten rechts im sichtbaren Bereich; der Rahmen (DOM) liegt genau über dem Ausschnitt.
      const frame = pipFrame({
        x: focus.left - bounds.left,
        y: focus.top - bounds.top,
        width: Math.max(1, focus.width),
        height: Math.max(1, focus.height),
      });
      pipBox = pipInner(frame);
      root.style.setProperty("--pip-left", `${frame.x}px`);
      root.style.setProperty("--pip-top", `${frame.y}px`);
      root.style.setProperty("--pip-width", `${frame.width}px`);
      root.style.setProperty("--pip-height", `${frame.height}px`);
      root.style.setProperty("--pip-border", `${PIP_BORDER}px`);
      const changed = resizeCamera?.(
        Math.max(1, bounds.width),
        Math.max(1, bounds.height),
        new DOMRect(
          focus.left - bounds.left,
          focus.top - bounds.top,
          Math.max(1, focus.width),
          Math.max(1, focus.height),
        ),
      );
      // setSize leert die Fläche: sofort neu zeichnen (auch das Bild-im-Bild), nicht erst im nächsten Bild.
      if (changed && renderFrame && !disposed && !contextLost && !document.hidden)
        renderFrame(performance.now());
      else requestFrame();
    };
    observer = new ResizeObserver(resize);
    observer.observe(container);
    if (focusArea.current) observer.observe(focusArea.current);
    resize();
    const scene = new THREE.Scene();
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: "low-power",
      });
      setFallback(false);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      // Der Schatten wird einmal je Bild berechnet und von beiden Durchgängen (Haupt- und Bild-im-Bild) genutzt.
      renderer.shadowMap.autoUpdate = false;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.22;
      renderer.domElement.setAttribute("aria-hidden", "true");
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      renderer.domElement.style.display = "block";
      container.appendChild(renderer.domElement);
      renderer.domElement.addEventListener("webglcontextlost", contextWasLost);
      renderer.domElement.addEventListener(
        "webglcontextrestored",
        contextWasRestored,
      );
      scene.background = new THREE.Color(PALETTE.sky);
      scene.add(new THREE.HemisphereLight("#fff7e0", "#b8bfce", 2.8));
      const sunlight = new THREE.DirectionalLight("#fff4d6", 3.5);
      sunlight.position.set(-5, 11, 7);
      sunlight.castShadow = true;
      sunlight.shadow.mapSize.set(2048, 2048);
      sunlight.shadow.camera.left = -9;
      sunlight.shadow.camera.right = 9;
      sunlight.shadow.camera.top = 9;
      sunlight.shadow.camera.bottom = -9;
      sunlight.shadow.normalBias = 0.04;
      sunlight.shadow.bias = -0.0001;
      sunlight.shadow.radius = 4;
      scene.add(sunlight);

      const rows = task.world.length,
        columns = Math.max(...task.world.map((row) => row.length));
      const offsetX = (columns - 1) / 2,
        offsetZ = (rows - 1) / 2;
      const width = columns + 1.4,
        depth = rows + 1.4;
      // Der Schattenbereich muss die ganze Insel abdecken, sonst werfen Möhren in großen Welten keinen Schatten.
      const shadowReach = Math.max(9, Math.hypot(width, depth) / 2 + 1);
      sunlight.shadow.camera.left = sunlight.shadow.camera.bottom =
        -shadowReach;
      sunlight.shadow.camera.right = sunlight.shadow.camera.top = shadowReach;
      sunlight.shadow.camera.updateProjectionMatrix();
      // Alle Gegenstände kommen aus der Auswahl in gardenAssets (Voreinstellung, ?assets=… oder gespeicherte Wahl).
      const kit = createKit();
      const { build } = pickAssets();
      const island = new THREE.Group();
      // Starre Teile (Inselkörper, Bodenfelder, Eis, Felsen, Zeichen im Boden, Wasserkörper, Bäume): werden nach dem
      // Aufbau je Material zusammengefasst (siehe gardenAssets/bake.ts).
      const staticParts: THREE.Object3D[] = [];
      // Höhen (docs/HOEHEN_KONZEPT.md): jedes Feld liegt `level(x, z)` Meter über dem Grundniveau, eine Stufe ist ein halbes Feld.
      const level = (x: number, z: number) => heightAt(task, { x, z }) * STEP_HEIGHT;
      // Gras neben dem Weg (Rübe, Nest, Jungtiere, Stationen, Schalter, Fahne): das Nachbarfeld ist für Gelände und Ufer Land in Höhe des Feldes
      const sidePlan = sideLandTiles(task);
      const meadows = sideLandCells(task);
      const meadowAt = (x: number, z: number) => meadows.find((cell) => cell.x === x && cell.z === z);
      const islandRig = build(ASSETS.island)(kit, {
        width,
        depth,
        rows,
        offsetX,
        offsetZ,
        // Mulden für die Wasserfelder (nur auf dem Grundniveau): Sandboden und Uferwände sind durch das Wasser zu sehen.
        pools: task.world.flatMap((line, z) =>
          [...line].flatMap((tile, x) => (tile === "~" && level(x, z) === 0 && !meadowAt(x, z) ? [{ x, z }] : [])),
        ),
      });
      const islandBase = islandRig.group;
      island.add(islandBase);
      staticParts.push(islandBase);
      // Sockel der höheren Ebenen mit Erdwand, Grasnarbe, Fußschatten und Wasserfällen
      const terrainTask = {
        world: task.world.map((row, z) => [...row].map((tile, x) => (meadowAt(x, z) ? "." : tile)).join("")),
        heights: task.heights?.map((row, z) => row.map((height, x) => meadowAt(x, z)?.height ?? height)),
      };
      const terrain = buildTerrain(kit, terrainTask, { x: offsetX, z: offsetZ }, islandRig.colors, sideLandPads(task));
      if (terrain.group.children.length) {
        island.add(terrain.group);
        staticParts.push(terrain.group);
      }
      scene.add(island);
      const backdrop = mesh(
        new THREE.PlaneGeometry(200, 200),
        material(PALETTE.sky),
        [0, -0.79, 0],
      );
      backdrop.rotation.x = -Math.PI / 2;
      backdrop.castShadow = false;
      scene.add(backdrop);

      const keepOut = keepOutOf(task, { x: offsetX, z: offsetZ });
      const occupied = new Set(objectTiles(task).map((tile) => `${tile.x},${tile.z}`));
      const buildPath = build(ASSETS.path),
        buildIce = build(ASSETS.ice),
        buildWater = build(ASSETS.water),
        buildRock = build(ASSETS.rock);
      const reedStems: THREE.Group[] = [];
      const waterReedStems: THREE.Group[] = [];
      // Schilfhalme und Wellenringe bewegen sich; sie werden als Instanzen gezeichnet (siehe `InstancedProxies`).
      const movingParts: THREE.Object3D[] = [];
      const waterRipples: THREE.Mesh[] = [];
      // Gewässer je Ebene: eine Oberfläche, ein Grund und Ufer nur dort, wo Land oder eine andere Ebene beginnt.
      const waterLevels = new Map<number, { x: number; z: number }[]>();
      let waterStyle: WaterStyle | undefined;
      for (let z = 0; z < rows; z++) {
        for (let x = 0; x < task.world[z].length; x++) {
          const tile = task.world[z][x],
            px = x - offsetX,
            pz = z - offsetZ;
          if (tile === "~" && meadowAt(x, z)) continue;
          if (tile === "~") {
            const water = buildWater(kit, {
              accent: (x * 3 + z) % 3 === 0,
              edge: x === 0 || z === rows - 1,
              seed: x + z * 3,
              shore: shoreOf((dx, dz) => task.world[z + dz]?.[x + dx] === "~"),
              cell: { x: px, z: pz },
              keepOut,
            });
            water.group.position.set(px, level(x, z), pz);
            island.add(water.group);
            staticParts.push(water.group);
            water.ripples.forEach((ripple) => {
              ripple.userData.base = ripple.scale.clone();
              waterRipples.push(ripple);
              movingParts.push(ripple);
            });
            reedStems.push(...water.reeds);
            waterReedStems.push(...water.reeds);
            movingParts.push(...water.reeds);
            const cells = waterLevels.get(heightAt(task, { x, z })) ?? [];
            cells.push({ x, z });
            waterLevels.set(heightAt(task, { x, z }), cells);
            waterStyle ??= water.style;
          } else if (tile === "i") {
            // Eis ist ein ganzes Bodenfeld wie der Weg (Nutrotto rutscht darüber).
            const ice = buildIce(kit, { seed: x + z * 3, cell: { x, z } });
            ice.group.position.set(px, level(x, z), pz);
            island.add(ice.group);
            staticParts.push(ice.group);
          } else {
            const ground = buildPath(kit, {
              kind: tile === "#" ? "rock" : "path",
              parity: ((x + z) % 2) as 0 | 1,
              cell: { x, z },
              occupied: occupied.has(`${x},${z}`),
            });
            ground.group.position.set(px, level(x, z), pz);
            island.add(ground.group);
            staticParts.push(ground.group);
            if (tile === "#") {
              const rock = buildRock(kit, { seed: x * 0.7 + z * 0.3 });
              rock.group.position.set(px, GROUND + level(x, z), pz);
              island.add(rock.group);
              staticParts.push(rock.group);
            }
          }
        }
      }

      // In den Boden geritzte Zeichen auf den Feldern, die zu Jungtieren, Nest, Rübe, Tor, Bau, Schilfstelle und Start gehören.
      const marks = buildGroundMarks(task, { x: offsetX, z: offsetZ });
      island.add(marks);
      staticParts.push(marks);

      // Benachbarte Wasserfelder bilden ein zusammenhängendes Gewässer (eine Oberfläche, ein Grund, Ufer nur am Land).
      if (waterStyle)
        for (const [step, cells] of waterLevels) {
          const body = waterBody(kit, waterStyle, cells, { x: offsetX, z: offsetZ });
          body.position.y = step * STEP_HEIGHT;
          island.add(body);
          staticParts.push(body);
        }

      // Trunks stand on the dry bank beyond the grid, clear of water and paths.
      const buildTree = build(ASSETS.tree);
      const treePositions: [number, number, number][] = [
        [-columns / 2 - 0.37, -offsetZ, 1.05],
        [columns / 2 + 0.37, -offsetZ, 1.35],
        [-columns / 2 - 0.37, offsetZ, 0.9],
      ];
      treePositions.forEach(([x, z, height]) => {
        const tree = buildTree(kit, { height }).group;
        tree.name = "tree";
        tree.position.set(x, 0.1, z);
        island.add(tree);
        staticParts.push(tree);
      });
      const buildCarrot = build(ASSETS.carrot);
      const carrots = new Map<string, THREE.Group>();
      task.carrots.forEach(({ x, z }) => {
        const rig = buildCarrot(kit, {});
        const carrot = rig.group;
        carrot.position.set(x - offsetX, level(x, z), z - offsetZ);
        carrot.rotation.y = (x + z) * 0.5;
        island.add(carrot);
        // Das Erdloch bleibt zurück, wenn die Karotte gezogen ist.
        rig.hole.position.set(x - offsetX, level(x, z), z - offsetZ);
        island.add(rig.hole);
        carrots.set(`${x},${z}`, carrot);
      });

      // Stationen, Schalter und Fahnenmast stehen am Feldrand auf einem Steg, nie auf dem Wegfeld
      // (siehe gardenAssets/placement.ts); gesperrte Felder (`objectsBlock`) tragen sie in der Mitte.
      const setAside = (
        rig: { group: THREE.Object3D; mount?: THREE.Object3D; baseRadius?: number },
        tile: { x: number; z: number },
        kind: "station" | "switch" | "flag",
        id = "",
      ) => {
        if (task.objectsBlock && kind !== "flag") {
          placeOnTile(island, rig, tile, { x: offsetX, z: offsetZ }, GROUND + level(tile.x, tile.z));
          return;
        }
        // Die Seite kommt aus der gemeinsamen Planung (gardenAssets/sideLand.ts); sie ist leer, wenn der Mast allein an der
        // Feldecke steht (Fahne am Start oder mitten auf freiem Platz).
        const side = sidePlan.find((spot) => spot.kind === kind && spot.id === id)?.side;
        if (side === undefined && rig.mount) {
          // Auf dem Startfeld verdeckt Nutrotto die Ecke 0.
          const corner = kind === "flag" && tile.x === task.start.x && tile.z === task.start.z ? 1 : 0;
          placeAtCorner(island, rig as { group: THREE.Object3D; mount: THREE.Object3D }, tile, { x: offsetX, z: offsetZ }, corner, GROUND + level(tile.x, tile.z));
          return;
        }
        placeAtEdge(kit, island, rig, tile, { x: offsetX, z: offsetZ }, side ?? 0, GROUND + level(tile.x, tile.z));
      };
      const stations = new Map<
        string,
        { rig: StationRig | BedRig | LampRig; kind: WorldStation["kind"] }
      >();
      task.stations?.forEach((station) => {
        const params = { quantity: station.quantity ?? 1 };
        const rig =
          station.kind === "beacon"
            ? build(ASSETS.lamp)(kit, {})
            : station.kind === "garden"
              ? build(ASSETS.bed)(kit, {})
              : station.kind === "pickup"
                ? build(ASSETS.pickup)(kit, params)
                : build(ASSETS.delivery)(kit, params);
        rig.group.name = `station-${station.kind}-${station.id}`;
        setAside(rig, station.position, "station", station.id);
        stations.set(station.id, { rig, kind: station.kind });
      });
      const buildBridge = build(ASSETS.bridge);
      const bridges = new Map<string, BridgeRig>();
      // Mit Nutria-Mechaniken sind die Brückenplätze Schilfstellen (Schilfbrücke, die Nutrotto selbst auslegt).
      const reedLook = usesReeds(task);
      const reedBridges = reedLook
        ? buildReedBridges(kit, task, { x: offsetX, z: offsetZ }, build)
        : undefined;
      if (reedBridges) {
        island.add(reedBridges.group);
        reedStems.push(...reedBridges.reeds);
      }
      (reedLook ? [] : (task.bridges ?? [])).forEach(({ x, z }) => {
        const rig = buildBridge(kit, {});
        // Die Brücke führt in Laufrichtung: entlang x, wenn links oder rechts Land oder Brückenplatz liegt.
        const walkable = (px: number, pz: number) =>
          task.world[pz]?.[px] === "." ||
          !!task.bridges?.some((site) => site.x === px && site.z === pz);
        const alongX =
          (walkable(x - 1, z) || walkable(x + 1, z)) &&
          !(walkable(x, z - 1) || walkable(x, z + 1));
        rig.group.position.set(x - offsetX, GROUND + level(x, z), z - offsetZ);
        rig.group.rotation.y = alongX ? Math.PI / 2 : 0;
        rig.deck.name = `bridge-${x},${z}`;
        rig.update(!!latest.current.built?.includes(`${x},${z}`), 1);
        island.add(rig.group);
        bridges.set(`${x},${z}`, rig);
      });
      const buildLever = build(ASSETS.switch),
        buildGate = build(ASSETS.gate);
      const switches = new Map<string, LeverRig>();
      const gates = new Map<string, { rig: GateRig; owners: string[] }>();
      task.switches?.forEach((item, index) => {
        const { x, z } = item.position;
        const tone = index % 2 ? "gold" : "blue";
        const lever = buildLever(kit, { tone });
        setAside(lever, { x, z }, "switch", item.id);
        switches.set(item.id, lever);
        item.gates.forEach((point) => {
          const key = `${point.x},${point.z}`;
          const existing = gates.get(key);
          if (existing) {
            existing.owners.push(item.id);
            return;
          }
          const rig = buildGate(kit, { tone });
          rig.group.position.set(point.x - offsetX, GROUND + level(point.x, point.z), point.z - offsetZ);
          const northSouth =
            task.world[point.z - 1]?.[point.x] === "." ||
            task.world[point.z + 1]?.[point.x] === ".";
          rig.group.rotation.y = northSouth ? 0 : Math.PI / 2;
          island.add(rig.group);
          gates.set(key, { rig, owners: [item.id] });
        });
      });

      const target =
        task.expected?.position === "start"
          ? task.start
          : task.expected?.position &&
              typeof task.expected.position === "object"
            ? task.expected.position
            : task.goal;
      const flagRig = build(ASSETS.flag)(kit, {});
      const destination = flagRig.group;
      destination.visible = task.expected?.position !== false;
      setAside(flagRig, target, "flag");
      const wind = new WorldWind(reedStems, flagRig.cloths);

      const nutria = buildNutrotto();
      nutria.group.position.set(
        latest.current.x - offsetX,
        0.115 + level(latest.current.x, latest.current.z),
        latest.current.z - offsetZ,
      );
      nutria.group.rotation.y = (-latest.current.direction * Math.PI) / 2;
      island.add(nutria.group);
      // Jungtiere, Nest, Bau, Riegelrüben mit Ranke und Steintore (siehe gardenAssets/nutriaWorld.ts).
      const nutriaThings = buildNutriaThings(
        kit,
        task,
        { x: offsetX, z: offsetZ },
        nutria,
        build,
      );
      island.add(nutriaThings.group);

      const camera = new THREE.OrthographicCamera(-6, 6, 6, -6, 0.1, 100);
      // Ich-Perspektive: eigene Kamera, gleiche Szene, gleicher Kontext.
      const eyeCamera = new THREE.PerspectiveCamera(75, 4 / 3, 0.06, 80);
      eyeCamera.rotation.order = "YXZ";
      const eye = { position: new THREE.Vector3(), yaw: 0, ready: false };
      const fog = new THREE.Fog(PALETTE.sky, EYE_FOG.near, EYE_FOG.far);
      // Nur Nutrottos Sicht: normaler Himmel, etwas früherer heller Dunst (siehe SICHT_FOG).
      const sightFog = new THREE.Fog(SICHT_FOG.color ?? PALETTE.sky, SICHT_FOG.near, SICHT_FOG.far);
      const sightBackground = new THREE.Color(SICHT_FOG.color ?? PALETTE.sky);
      const skyBackground = scene.background;
      // Weiches Ein- und Ausblenden des Bild-im-Bild: Das Bild entsteht erst in einer Textur und wird mit Deckkraft eingeblendet.
      const pipScene = new THREE.Scene();
      pipScene.add(new THREE.Mesh(pipQuadGeometry, pipQuad));
      const pipQuadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      let layout = {
        width: 1,
        height: 1,
        area: new DOMRect(0, 0, 1, 1),
      };
      const wanted = new THREE.Vector3();
      let sized = { width: 0, height: 0 };
      let fitted = { left: -6, right: 6, top: 6, bottom: -6 };
      camera.zoom = 1.06;
      const framing = lessonBounds(task);
      const centre = framing.getCenter(new THREE.Vector3());
      // mit Höhen blickt die Kamera etwas höher auf die Mitte und aus der Ecke, die am wenigsten verdeckt
      centre.y = 0.3 + terrain.top * 0.5;
      let startX = START_CAMERA.x,
        startZ = START_CAMERA.z;
      for (let k = startQuarter(task); k > 0; k--) [startX, startZ] = [-startZ, startX];
      camera.position.set(centre.x + startX, START_CAMERA.y + terrain.top * 0.5, centre.z + startZ);
      controls = new OrbitControls(camera, renderer.domElement);
      controls.target.copy(centre);
      controls.enableDamping = !motionReduced;
      controls.dampingFactor = 0.08;
      controls.enablePan = false;
      controls.minPolarAngle = Math.PI * 0.16;
      controls.maxPolarAngle = Math.PI * 0.39;
      controls.minZoom = 0.7;
      controls.maxZoom = 4;
      controls.zoomSpeed = 0.55;
      controls.rotateSpeed = 0.55;
      controls.update();
      controls.saveState();
      controls.addEventListener("change", requestFrame);
      resetCamera.current = () => {
        controls?.reset();
        requestFrame();
      };
      resizeCamera = (canvasWidth, canvasHeight, focus) => {
        if (!renderer) return false;
        // Reserve the narrow control strips without shrinking the stage itself.
        const area = new DOMRect(
          focus.x + 12,
          focus.y + 36,
          Math.max(1, focus.width - 24),
          Math.max(1, focus.height - 56),
        );
        // Gefittet wird, als blicke die Kamera auf die Lektion (auch beim Folgen, wo sie auf Nutrotto blickt).
        const probe = camera.clone();
        probe.position
          .copy(centre)
          .add(camera.position)
          .sub(controls?.target ?? centre);
        probe.lookAt(centre);
        probe.updateMatrixWorld(true);
        fitted = fitLessonView(
          framing,
          probe.matrixWorldInverse,
          area.width / area.height,
        );
        cameraState.current.tilePx = overviewTilePx(
          framing,
          area.width,
          area.height,
        );
        const zoomIn = 1 / cameraState.current.followZoom;
        Object.assign(camera, {
          left: fitted.left * zoomIn,
          right: fitted.right * zoomIn,
          top: fitted.top * zoomIn,
          bottom: fitted.bottom * zoomIn,
        });
        layout = {
          width: canvasWidth,
          height: canvasHeight,
          area,
        };
        // Frame the island in the free area, then extend that same view behind
        // the cards. Orbit and zoom keep the world centred in the free area.
        camera.setViewOffset(
          area.width,
          area.height,
          -area.x,
          -area.y,
          canvasWidth,
          canvasHeight,
        );
        if (canvasWidth === sized.width && canvasHeight === sized.height)
          return false;
        sized = { width: canvasWidth, height: canvasHeight };
        renderer.setSize(canvasWidth, canvasHeight, false);
        return true;
      };
      // Zu große Welten: Folgen zoomt heran, bis die Felder lesbar sind (weich, bei reduzierter Bewegung sofort).
      applyFollowZoom = (delta) => {
        const state = cameraState.current;
        const wanted =
          state.view.mode === "follow"
            ? Math.min(
                MAX_FOLLOW_ZOOM,
                Math.max(1, FOLLOW_TILE_PX / state.tilePx),
              )
            : 1;
        if (Math.abs(wanted - state.followZoom) < 1e-4) return;
        const k = motionReduced ? 1 : 1 - Math.exp(-delta * 8);
        state.followZoom += (wanted - state.followZoom) * k;
        if (Math.abs(wanted - state.followZoom) < 1e-3)
          state.followZoom = wanted;
        const zoomIn = 1 / state.followZoom;
        camera.left = fitted.left * zoomIn;
        camera.right = fitted.right * zoomIn;
        camera.top = fitted.top * zoomIn;
        camera.bottom = fitted.bottom * zoomIn;
        camera.updateProjectionMatrix();
      };
      resize();

      const burst = build(ASSETS.sparkle)(kit, {}).group;
      island.add(burst);
      restoreAnimation = () => {
        animation.current = new NutrottoAnimation(
          nutria,
          carrots,
          burst,
          offsetX,
          offsetZ,
          animationState(task, latest.current),
          motionReduced,
          onAnimationBusyChange,
          { ...nutriaThings.options, carrotStance: true },
        );
      };
      restoreAnimation();
      const cargoRig = build(ASSETS.cargo)(kit, {});
      nutria.group.add(cargoRig.group);
      // Leistung: starre Teile zusammenfassen, Wellenringe und Schilf als Instanzen, ruhende Matrizen festhalten.
      const moving = new Set<THREE.Object3D>(movingParts);
      const isMoving = (object: THREE.Object3D) => moving.has(object);
      const instances = new InstancedProxies(
        [
          ...waterRipples,
          ...waterReedStems.flatMap((reed) => reed.children.filter((child): child is THREE.Mesh => (child as THREE.Mesh).isMesh)),
        ],
        island,
      );
      bakeStatic(staticParts, island, isMoving);
      scene.updateMatrixWorld(true);
      freezeStatic(
        staticParts.filter((part) => part.parent),
        isMoving,
      );
      island.matrixAutoUpdate = false;
      scene.matrixAutoUpdate = false;
      sortTransparent(scene);
      // Dreiecke der Szene (für den Vergleich der Darstellungen und die Leistungsprüfung).
      container.parentElement!.dataset.sceneTriangles = String(
        countTriangles(scene),
      );
      renderFrame = (time: number) => {
        if (disposed || contextLost || document.hidden || !renderer) return;
        // Zeitlupe (?zeitlupe=0.1): eine eigene, verlangsamte Uhr für alle Animationen.
        const step = previousTime ? Math.max(0, time - previousTime) : 16;
        previousTime = time;
        slowClock += step * SLOW_MOTION;
        const elapsed = slowClock / 1000;
        const delta = Math.min((step * SLOW_MOTION) / 1000 || 0.016, 0.06);
        const current = latest.current;
        animation.current?.update(delta, elapsed, playbackSpeed.current);
        const blend = motionReduced ? 1 : 1 - Math.exp(-delta * 9);
        stations.forEach(({ rig }, id) => {
          rig.update(current.serviced?.includes(id) ?? false, blend);
        });
        cargoRig.parcels.forEach((parcel, index) => {
          parcel.visible = index < (current.cargo ?? 0);
        });
        bridges.forEach((rig, key) => {
          rig.update(current.built?.includes(key) ?? false, blend);
        });
        switches.forEach((rig, id) => {
          rig.update(current.activated?.includes(id) ?? false, blend);
        });
        gates.forEach(({ rig, owners }) => {
          rig.update(
            owners.some((id) => current.activated?.includes(id)),
            blend,
          );
        });
        const frame = animation.current?.frame ?? { state: current };
        nutriaThings.update(frame, blend, elapsed);
        reedBridges?.update(frame, blend, elapsed, motionReduced);
        wind.update(elapsed, motionReduced);
        // Wasser bewegt sich nur mit der ohnehin laufenden Bildschleife; bei reduzierter Bewegung steht es still.
        if (!motionReduced) {
          animateWater(elapsed);
          animateIce(elapsed);
          animateFalls(elapsed);
        }
        flagRig.update(current.status === "success", elapsed, motionReduced);
        if (!motionReduced)
          waterRipples.forEach((ripple, i) => {
            const pulse =
              1 +
              Math.sin(
                elapsed * ((ripple.userData.speed as number | undefined) ?? 1.2) +
                  ((ripple.userData.phase as number | undefined) ?? i),
              ) *
                0.1;
            const base = ripple.userData.base as THREE.Vector3;
            ripple.scale.set(base.x * pulse, base.y * pulse, base.z);
          });
        // Instanzen übernehmen die Lage von Schilf (Wind) und Wellenringen (Pulsieren).
        instances.update();
        const { snap } = cameraState.current;
        cameraState.current.snap = false;
        // Welche Ansicht gilt jetzt: Wahl der Lernenden oder Automatik (Bauen/Lauf/danach).
        const cameraInput = {
          prefs: cameraState.current.prefs,
          phase: cameraPhase(current),
          turnsOrSenses,
          tilePx: cameraState.current.tilePx,
          held: cameraState.current.held,
          sight: cameraState.current.sight,
        };
        if (cameraInput.phase !== "after") {
          const { prefs: _prefs, ...auto } = cameraInput;
          cameraState.current.held = autoCamera(auto);
        }
        const shown = resolveCamera(cameraInput);
        const viewChanged =
          shown.mode !== cameraState.current.view.mode ||
          shown.pip !== cameraState.current.view.pip;
        if (viewChanged) {
          cameraState.current.view = shown;
          setView(shown);
        }
        const prefs = { mode: shown.mode };
        // Bild-im-Bild nur im Lauf: weich ein, im Schritt-Modus die ganze Sitzung, nach dem Ende kurz stehen, dann weich aus.
        const fade = pipFade(cameraState.current.pip, {
          phase: cameraInput.phase,
          wanted: shown.pip && !!pipBox,
          now: time,
          deltaMs: step,
          reduced: motionReduced,
        });
        const pipAppeared = cameraState.current.pip.level === 0 && fade.level > 0;
        cameraState.current.pip = fade;
        const pipOn = fade.level > 0 && !!pipBox && shown.mode !== "nutrotto";
        if (pipHold !== undefined) {
          clearTimeout(pipHold);
          pipHold = undefined;
        }
        // Bei reduzierter Bewegung läuft keine Bildschleife: Ein Zeitgeber löst das Ausblenden nach dem Nachhalten aus.
        if (motionReduced && fade.endedAt !== undefined && fade.level > 0)
          pipHold = setTimeout(requestFrame, Math.max(0, PIP_HOLD_MS - (time - fade.endedAt)) + 30);
        applyFollowZoom?.(delta);
        const first = prefs.mode === "nutrotto";
        const here = nutria.group.position;
        const yaw = nutria.group.rotation.y;
        // Übersicht und Folgen: dieselbe Kamera; Folgen führt nur das Ziel weich zu Nutrotto (oder zurück zur Mitte).
        if (controls) {
          controls.enabled = !first;
          wanted.set(
            prefs.mode === "follow" ? here.x : centre.x,
            centre.y,
            prefs.mode === "follow" ? here.z : centre.z,
          );
          wanted.sub(controls.target);
          if (wanted.lengthSq() > 1e-8) {
            const rate = 4 + 2 * Math.min(4, Math.max(0.5, playbackSpeed.current));
            const k = motionReduced ? 1 : 1 - Math.exp(-delta * rate);
            wanted.multiplyScalar(k);
            controls.target.add(wanted);
            camera.position.add(wanted);
          }
          controls.update();
        }
        // Ich-Perspektive: folgt Körperlage und Laufanimation; weich, mit begrenzter Drehgeschwindigkeit.
        const needEye = first || pipOn;
        if (needEye) {
          // Höhen: der Boden unter Nutrotto trägt die Augen mit, das Wippen kommt nur vom Gehen und Hüpfen
          const bob = (here.y - 0.115 - (animation.current?.ground ?? 0)) * 0.6;
          const goal = eyePosition(here.x, here.y - 0.115, here.z, yaw, bob);
          wanted.set(goal.x, goal.y, goal.z);
          const jump =
            !eye.ready ||
            snap ||
            viewChanged ||
            pipAppeared ||
            motionReduced ||
            current.status === "ready" ||
            eye.position.distanceToSquared(wanted) > 6;
          if (jump) {
            eye.position.copy(wanted);
            eye.yaw = yaw;
            eye.ready = true;
          } else {
            const k = 1 - Math.exp(-delta * 16);
            eye.position.lerp(wanted, k);
            const step = shortestAngle(yaw - eye.yaw) * k;
            const limit = MAX_YAW_SPEED * delta;
            eye.yaw += Math.max(-limit, Math.min(limit, step));
          }
          // Leerlauf: sanftes Umherschauen und Atmen, nur wenn Nutrotto ruht (sonst 0).
          const look = animation.current?.look;
          eyeCamera.position.copy(eye.position);
          eyeCamera.position.y += look?.lift ?? 0;
          eyeCamera.rotation.set(
            EYE.pitch + (look?.pitch ?? 0),
            eye.yaw + (look?.yaw ?? 0),
            look?.roll ?? 0,
          );
        }
        // Zwei Durchgänge im selben Kontext: Hauptansicht, dann (optional) der Ausschnitt mit Nutrottos Sicht.
        const root = container.parentElement!;
        // Zähler für Tests: jeder gezeichnete Durchgang (keine DOM-Änderung, kein Stilneuberechnen).
        (root as HTMLElement & { renderCount?: number }).renderCount =
          ((root as HTMLElement & { renderCount?: number }).renderCount ?? 0) + 1;
        const mark = (name: string, value: string) => {
          if (root.dataset[name] !== value) root.dataset[name] = value;
        };
        const tag = (v: THREE.Vector3) =>
          `${v.x.toFixed(2)} ${v.y.toFixed(2)} ${v.z.toFixed(2)}`;
        mark("tilePx", cameraState.current.tilePx.toFixed(1));
        const pipEased = fade.level * fade.level * (3 - 2 * fade.level);
        mark("pipShown", pipOn ? "on" : "off");
        mark("pipLevel", pipEased.toFixed(2));
        root.style.setProperty("--pip-opacity", pipEased.toFixed(3));
        // Welche Bewegung gerade läuft (Hüpfen, Klettern ...): Messpunkt für die Browser-Tests und die Bildfolgen
        mark("motion", frame.motion ? `${frame.motion.kind}:${frame.motion.progress.toFixed(2)}:${frame.motion.from.x},${frame.motion.from.z}>${frame.motion.to.x},${frame.motion.to.z}` : "");
        mark("cameraPosition", tag((first ? eyeCamera : camera).position));
        mark("cameraTarget", first ? "" : tag(controls?.target ?? centre));
        if (needEye)
          mark(
            "eyePosition",
            `${tag(eyeCamera.position)} ${((eye.yaw * 180) / Math.PI).toFixed(1)}`,
          );
        if (needEye)
          mark(
            "eyeLook",
            `${(((eyeCamera.rotation.y - eye.yaw) * 180) / Math.PI).toFixed(1)} ${(((eyeCamera.rotation.x - EYE.pitch) * 180) / Math.PI).toFixed(1)} ${((eyeCamera.rotation.x * 180) / Math.PI).toFixed(1)}`,
          );
        const aim = (aspect: number) => {
          eyeCamera.aspect = aspect;
          eyeCamera.fov = eyeFov(aspect);
          eyeCamera.updateProjectionMatrix();
        };
        renderer.shadowMap.needsUpdate = true;
        renderer.setScissorTest(false);
        renderer.setViewport(0, 0, layout.width, layout.height);
        if (first) {
          const { area } = layout;
          aim(area.width / area.height);
          eyeCamera.setViewOffset(
            area.width,
            area.height,
            -area.x,
            -area.y,
            layout.width,
            layout.height,
          );
          nutria.group.visible = false;
          scene.fog = cameraState.current.sight ? sightFog : fog;
          if (cameraState.current.sight) scene.background = sightBackground;
          renderer.render(scene, eyeCamera);
          scene.fog = null;
          scene.background = skyBackground;
          nutria.group.visible = true;
        } else {
          renderer.render(scene, camera);
          if (pipOn && pipBox) {
            aim(pipBox.width / pipBox.height);
            eyeCamera.clearViewOffset();
            const bottom = layout.height - (pipBox.y + pipBox.height);
            renderer.shadowMap.needsUpdate = false;
            nutria.group.visible = false;
            scene.fog = fog;
            if (fade.level >= 1) {
              renderer.setViewport(pipBox.x, bottom, pipBox.width, pipBox.height);
              renderer.setScissor(pipBox.x, bottom, pipBox.width, pipBox.height);
              renderer.setScissorTest(true);
              renderer.render(scene, eyeCamera);
            } else {
              // Beim Ein- und Ausblenden: in eine Textur zeichnen und mit Deckkraft über die Hauptansicht legen.
              const ratio = renderer.getPixelRatio();
              const width = Math.max(1, Math.round(pipBox.width * ratio));
              const height = Math.max(1, Math.round(pipBox.height * ratio));
              if (!pipTarget || pipTarget.width !== width || pipTarget.height !== height) {
                pipTarget?.dispose();
                pipTarget = new THREE.WebGLRenderTarget(width, height, {
                  type: THREE.HalfFloatType,
                  samples: 4,
                });
                pipQuad.map = pipTarget.texture;
                pipQuad.needsUpdate = true;
              }
              renderer.setScissorTest(false);
              renderer.setRenderTarget(pipTarget);
              renderer.render(scene, eyeCamera);
              renderer.setRenderTarget(null);
              renderer.setViewport(pipBox.x, bottom, pipBox.width, pipBox.height);
              renderer.setScissor(pipBox.x, bottom, pipBox.width, pipBox.height);
              renderer.setScissorTest(true);
              pipQuad.opacity = pipEased;
              const clear = renderer.autoClear;
              renderer.autoClear = false;
              renderer.render(pipScene, pipQuadCamera);
              renderer.autoClear = clear;
            }
            scene.fog = null;
            nutria.group.visible = true;
            renderer.setScissorTest(false);
            renderer.setViewport(0, 0, layout.width, layout.height);
          }
        }
        if (!motionReduced) requestFrame();
      };
      requestFrame();
    } catch {
      // The exercise remains usable on managed school devices without WebGL.
      setFallback(true);
    }
    onReady?.(true);
    return () => {
      onReady?.(false);
      disposed = true;
      stopFrames();
      document.removeEventListener("visibilitychange", visibilityChanged);
      motionPreference.removeEventListener("change", preferenceChanged);
      observer?.disconnect();
      controls?.removeEventListener("change", requestFrame);
      controls?.dispose();
      invalidate.current = null;
      resetCamera.current = null;
      animation.current = null;
      if (pipHold !== undefined) clearTimeout(pipHold);
      pipTarget?.dispose();
      pipQuad.dispose();
      pipQuadGeometry.dispose();
      onAnimationBusyChange(false);
      disposeScene(scene);
      if (renderer) {
        renderer.domElement.removeEventListener(
          "webglcontextlost",
          contextWasLost,
        );
        renderer.domElement.removeEventListener(
          "webglcontextrestored",
          contextWasRestored,
        );
        renderer.dispose();
        renderer.forceContextLoss();
        renderer.domElement.remove();
      }
    };
  }, [task, onAnimationBusyChange, focusArea, onReady]);

  const facing = ["Norden", "Osten", "Süden", "Westen"][state.direction];
  const reedLook = usesReeds(task);
  const cameraMenu: MenuEntry[] = [
    { kind: "label", label: "Kamera" },
    ...(["auto", "overview", "follow", "nutrotto"] as CameraChoice[]).map(
      (mode): MenuEntry => ({
        label: CAMERA_MODE_HINT[mode]
          ? `${figurText(CAMERA_MODE_LABEL[mode], figur)} (${CAMERA_MODE_HINT[mode]})`
          : figurText(CAMERA_MODE_LABEL[mode], figur),
        current: cameraPrefs.mode === mode,
        // „Automatisch“ gibt auch das Bild-im-Bild wieder frei.
        onSelect: () =>
          chooseCamera(
            mode === "auto"
              ? { ...DEFAULT_CAMERA }
              : { ...cameraPrefs, mode },
          ),
      }),
    ),
    { kind: "separator" },
    {
      label: "Bild im Bild (nur beim Lauf)",
      icon: view.pip ? (
        <Check size={18} aria-hidden="true" />
      ) : (
        <PictureInPicture2 size={18} aria-hidden="true" />
      ),
      current: view.pip,
      disabled: view.mode === "nutrotto",
      onSelect: () =>
        chooseCamera({ ...cameraPrefs, pip: view.pip ? "off" : "on" }),
    },
  ];
  const modeLabel =
    cameraPrefs.mode === "auto"
      ? `Automatisch (${figurText(CAMERA_MODE_LABEL[view.mode], figur)})`
      : figurText(CAMERA_MODE_LABEL[view.mode], figur);
  return (
    <div
      className="world-canvas"
      data-camera-mode={view.mode}
      data-camera-choice={cameraPrefs.mode}
      data-camera-pip={view.pip ? "on" : "off"}
      data-sight={sight ? "only" : task.eyeOnly ? "revealed" : undefined}
      title={
        sight
          ? figurText(SICHT_HINWEIS, figur)
          : view.mode === "nutrotto"
            ? figurText("Du siehst die Welt mit Nutrottos Augen", figur)
            : "Ziehen: drehen · Scrollen: zoomen"
      }
      style={{ position: "relative", width: "100%", height: "100%" }}
    >
      <div ref={host} style={{ position: "absolute", inset: 0 }} />
      <span
        style={{
          position: "absolute",
          width: 1,
          height: 1,
          padding: 0,
          margin: -1,
          overflow: "hidden",
          clipPath: "inset(50%)",
        }}
      >
        {sight ? (
          sichtVon(task, state).text
        ) : (
          <>
        {figurName(figur)} steht auf Feld {state.x + 1}, {state.z + 1} und blickt nach{" "}
        {facing}. {state.collected.length} von {task.carrots.length} Karotten
        gesammelt.
        {state.crushed?.length
          ? ` ${state.crushed.length} Karotten zerdrückt.`
          : ""}
        {task.bridges?.length
          ? reedLook
            ? ` ${state.built?.length ?? 0} Schilfbrücken stehen.`
            : ` ${state.built?.length ?? 0} Brücken gebaut.`
          : ""}
        {task.stations?.length
          ? ` ${state.serviced?.length ?? 0} Stationen erledigt. ${state.cargo ?? 0} Pakete im Gepäck.`
          : ""}
        {task.babies?.length
          ? ` ${state.back?.length ?? 0} Jungtiere auf dem Rücken, ${state.inNest?.length ?? 0} von ${task.babies.length} im Nest.`
          : ""}
        {task.turnips?.length
          ? ` ${state.eaten?.length ?? 0} von ${task.turnips.length} Riegelrüben gefressen, ${state.eaten?.length ?? 0} Steintore umgekippt.`
          : ""}
        {task.burrows?.length
          ? ` ${new Set(task.burrows.map((item) => item.id)).size} Baue mit je zwei Eingängen.`
          : ""}
        {task.world.some((row) => row.includes("i"))
          ? figurText(" Auf dem Eis rutscht Nutrotto weiter.", figur)
          : ""}
          </>
        )}
      </span>
      {fallback ? (
        <div
          className="world-fallback"
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
            background: PALETTE.sky,
          }}
        >
          {sight ? (
            <SichtKarte task={task} state={state} />
          ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: `repeat(${Math.max(...task.world.map((row) => row.length))}, minmax(0, 1fr))`,
              width: `min(100%, ${Math.max(...task.world.map((row) => row.length)) * 52 - 4}px, calc((var(--focus-height) - 74px) * ${Math.max(...task.world.map((row) => row.length)) / task.world.length}))`,
              gap: 4,
            }}
            aria-label="Spielfeld in der 2D-Ansicht"
          >
            {task.world.flatMap((row, z) =>
              [...row].map((tile, x) => {
                const here = state.x === x && state.z === z;
                const key = `${x},${z}`;
                const crushed = state.crushed?.includes(key);
                const bridge = task.bridges?.some(
                  (p) => p.x === x && p.z === z,
                );
                const built = state.built?.includes(key);
                const station = task.stations?.find(
                  (item) => item.position.x === x && item.position.z === z,
                );
                const serviced =
                  station && state.serviced?.includes(station.id);
                const stationLabel = station
                  ? {
                      beacon: "Laterne",
                      garden: "Blumenbeet",
                      pickup: "Paketabholung",
                      delivery: "Paketlieferung",
                    }[station.kind] + (serviced ? ", erledigt" : ", offen")
                  : "";
                const lever = task.switches?.find(
                  (s) => s.position.x === x && s.position.z === z,
                );
                const gateOwners = task.switches?.filter((s) =>
                  s.gates.some((p) => p.x === x && p.z === z),
                );
                const gate = !!gateOwners?.length;
                const gateOpen = gateOwners?.some((s) =>
                  state.activated?.includes(s.id),
                );
                const carrot =
                  task.carrots.some(
                    (point) => point.x === x && point.z === z,
                  ) &&
                  !state.collected.includes(key) &&
                  !crushed;
                const target =
                  task.expected?.position === "start"
                    ? task.start
                    : task.expected?.position &&
                        typeof task.expected.position === "object"
                      ? task.expected.position
                      : task.goal;
                const goal =
                  task.expected?.position !== false &&
                  target.x === x &&
                  target.z === z;
                const nutria = nutriaCell(task, state, x, z);
                const label = here
                  ? `${figurName(figur)}, Blick nach ${facing}`
                  : nutria
                    ? nutria.label
                    : station
                    ? stationLabel
                    : crushed
                      ? "Zerdrückte Karotte"
                      : built
                        ? reedLook
                          ? "Schilfbrücke"
                          : "Brücke"
                        : bridge
                          ? reedLook
                            ? REED_SITE_LABEL
                            : "Hier kannst du eine Brücke bauen"
                          : lever
                            ? "Schalter"
                            : gate
                              ? gateOpen
                                ? "Offenes Tor"
                                : "Geschlossenes Tor"
                              : carrot
                                ? "Karotte"
                                : goal
                                  ? "Ziel"
                                  : tile === "~"
                                    ? "Wasser"
                                    : tile === "#"
                                      ? "Felsen"
                                      : tile === "i"
                                        ? ICE_LABEL
                                        : "Weg";
                return (
                  <div
                    key={`${x},${z}`}
                    title={`Feld ${x + 1}, ${z + 1}: ${label}`}
                    style={{
                      aspectRatio: "1",
                      display: "grid",
                      placeItems: "center",
                      borderRadius: 7,
                      background: built
                        ? "#b99468"
                        : tile === "~"
                          ? PALETTE.water
                          : tile === "#"
                            ? PALETTE.rock
                            : tile === "i"
                              ? "#cfe8f6"
                              : PALETTE.path,
                      border: here
                        ? `2px solid ${PALETTE.accent}`
                        : `2px solid ${tile === "~" ? PALETTE.waterEdge : tile === "#" ? PALETTE.rockEdge : PALETTE.pathEdge}`,
                      fontSize: `clamp(11px, calc((var(--focus-height) - 74px) / ${task.world.length} - 8px), 23px)`,
                    }}
                  >
                    <span aria-label={label}>
                      {here
                        ? ["↑", "→", "↓", "←"][state.direction]
                        : nutria
                          ? nutria.glyph
                          : station
                          ? {
                              beacon: serviced ? "☀" : "◯",
                              garden: serviced ? "✿" : "♧",
                              pickup: serviced ? "✓" : "📦",
                              delivery: serviced ? "✓" : "▣",
                            }[station.kind]
                          : crushed
                            ? "✹"
                            : built
                              ? "≡"
                              : bridge
                                ? reedLook
                                  ? "⌇"
                                  : "+"
                                : lever
                                  ? "⏚"
                                  : gate
                                    ? gateOpen
                                      ? "⌜"
                                      : "▥"
                                    : carrot
                                      ? "🥕"
                                      : goal
                                        ? "⚑"
                                        : tile === "#"
                                          ? "◆"
                                          : tile === "i"
                                            ? "❄"
                                            : ""}
                    </span>
                  </div>
                );
              }),
            )}
          </div>
          )}
          <p
            style={{
              color: "#526687",
              fontSize: 12,
              margin: "16px 0 0",
              textAlign: "center",
            }}
          >
            2D-Ansicht
          </p>
        </div>
      ) : (
        <>
          {sight ? (
            <div className="world-camera world-camera--locked">
              <button
                className="world-camera__button"
                type="button"
                aria-disabled="true"
                aria-label={`Kamera gesperrt. ${figurText(SICHT_HINWEIS, figur)}`}
                title={SICHT_HINWEIS}
              >
                <Lock size={20} aria-hidden="true" />
              </button>
            </div>
          ) : (
          <div className="world-camera">
              <Menu
                label={`Kamera, jetzt: ${modeLabel}`}
                align="right"
                className="world-camera__menu"
                buttonClassName="world-camera__button"
                button={<Camera size={20} aria-hidden="true" />}
                items={cameraMenu}
              />
              {view.mode !== "nutrotto" && (
                <button
                  className="world-camera__button"
                  type="button"
                  aria-label="Kamera auf die Anfangsansicht zurücksetzen"
                  title="Ansicht zurücksetzen"
                  onClick={() => resetCamera.current?.()}
                >
                  <LocateFixed size={20} aria-hidden="true" />
                </button>
              )}
            </div>
          )}
          {view.pip && !sight && (
            <div className="camera-pip" aria-hidden="true">
              <span className="camera-pip__label">{figurText("Nutrottos Sicht", figur)}</span>
            </div>
          )}
          {sight && <div className="world-sight__vignette" aria-hidden="true" />}
          {(sight || canReveal) && (
            <div className="world-sight__dock">
              {canReveal && (
                <button
                  type="button"
                  className="world-sight__reveal"
                  aria-pressed={revealed}
                  onClick={() => setRevealed((value) => !value)}
                >
                  {revealed ? figurText("Zurück zu Nutrottos Sicht", figur) : "Ganze Welt ansehen"}
                </button>
              )}
              {sight && (
                <p className="world-sight__hint" role="note">
                  <Eye size={16} aria-hidden="true" /> {SICHT_HINWEIS}
                </p>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
