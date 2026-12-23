import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

/**
 * Shared Three.js stage for all world views: renderer, light, orbit camera that
 * fits a box, resize handling, on-demand rendering and disposal. Every world
 * view builds its own objects on `stage.scene` and calls `stage.render()` after
 * changes (or uses `animate`, which renders every frame).
 */
export interface Stage {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera | THREE.OrthographicCamera;
  controls: OrbitControls;
  /** Sonne und Himmelslicht (Farbe und Stärke stellt `stimmung` in ../welt ein). */
  sonne: THREE.DirectionalLight;
  himmelslicht: THREE.HemisphereLight;
  /** Render one frame now. */
  render(): void;
  /**
   * Frame `box` from direction `view` (camera → target); call again when the box changes.
   * `narrowBox` is framed instead on portrait screens (aspect < 1), so small parts stay readable.
   * A call resets zoom, tilt and any camera shift to the framed view (a resize keeps them).
   */
  fit(
    box: THREE.Box3,
    view?: THREE.Vector3,
    padding?: number,
    narrowBox?: THREE.Box3,
  ): void;
  dispose(): void;
}

export interface StageOptions {
  background: THREE.ColorRepresentation;
  /** Initial view direction from target to camera (default: front, from above). */
  view?: THREE.Vector3;
  shadows?: boolean;
  /**
   * Orthographic keeps parallel lines parallel and lengths comparable (grids,
   * drawings, lanes); perspective suits explorable scenes. Default perspective.
   */
  projection?: "perspective" | "orthographic";
  /**
   * What the learner may change besides zoom: "free" orbits all around,
   * "limited" allows a little sideways turn, "tilt" only tilts towards a top
   * view (the world never rotates), "none" disables orbiting. Default "free".
   */
  rotate?: "free" | "limited" | "tilt" | "none";
  /**
   * Die Zeichenfläche füllt den ganzen Rahmen der Welt, auch hinter der Leiste mit dem Stand. Der eingepasste Kasten bleibt darunter
   * frei: oben hält die Bühne `--w-oben` (setzt UniverseView, px) und unten `--w-unten` (setzt die Welt bei Bedarf) Abstand.
   */
  randlos?: boolean;
}

/** Returns null when WebGL is unavailable; the view then shows its 2D fallback. */
export function createStage(
  element: HTMLElement,
  options: StageOptions,
): Stage | null {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  } catch {
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  if (options.shadows !== false) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }
  renderer.domElement.style.display = "block";
  renderer.domElement.style.borderRadius = options.randlos ? "0" : "14px";
  element.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(options.background);
  const orthographic = options.projection === "orthographic";
  const camera = orthographic
    ? new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 1000)
    : new THREE.PerspectiveCamera(38, 1, 0.1, 400);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enablePan = false;
  controls.enableDamping = false;
  controls.maxPolarAngle = Math.PI * 0.49;
  const rotate = options.rotate ?? "free";
  controls.enableRotate = rotate !== "none";

  const himmelslicht = new THREE.HemisphereLight("#ffffff", "#9aa6b8", 1.5);
  scene.add(himmelslicht);
  const sun = new THREE.DirectionalLight("#ffffff", 1.7);
  sun.castShadow = options.shadows !== false;
  sun.shadow.mapSize.set(1024, 1024);
  scene.add(sun, sun.target);

  let fitted: {
    box: THREE.Box3;
    narrow?: THREE.Box3;
    view: THREE.Vector3;
    padding: number;
  } | null = null;
  let aspect = 1;
  /** Freizuhaltende Ränder in px und Höhe der Fläche (nur `randlos`) */
  let rand = { oben: 0, unten: 0, hoehe: 1 };
  let disposed = false;
  let fitDistance = 0;
  /** Centre the last fit aimed at; a view that moves the camera (rocket) leaves target - fitCenter as shift. */
  let fitCenter: THREE.Vector3 | null = null;
  /** Steht ein Bild aus? Mehrere Anlässe im selben Ablauf (Größe, Einpassen, Blick) ergeben so nur eine Zeichnung. */
  let offen = false;
  const render = () => {
    offen = false;
    if (disposed) return;
    renderer.render(scene, camera);
  };
  /** Noch vor dem nächsten Bild zeichnen (Mikroaufgabe), falls bis dahin niemand sonst zeichnet. */
  const zeichneBald = () => {
    if (offen) return;
    offen = true;
    queueMicrotask(() => {
      if (offen) render();
    });
  };
  /**
   * Frame the box. With `keepView` (a resize) only projection, aspect and frustum are
   * refitted: target (including any shift a view applied), zoom, tilt and relative
   * distance survive. The rotation limits always refer to the view of the last `fit()`.
   */
  const applyFit = (keepView = false) => {
    if (!fitted) return;
    const box = aspect < 1 && fitted.narrow ? fitted.narrow : fitted.box;
    const { padding } = fitted;
    let view = fitted.view;
    let relativeDistance = 1;
    let zoom = 1;
    const shift = new THREE.Vector3();
    if (keepView && fitDistance > 0) {
      const offset = camera.position.clone().sub(controls.target);
      if (offset.lengthSq() > 1e-9) {
        view = offset.clone().normalize();
        relativeDistance = offset.length() / fitDistance;
      }
      zoom = camera.zoom;
      if (fitCenter) shift.copy(controls.target).sub(fitCenter);
    }
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    // Project the box onto the view plane: x stays horizontal, y and z mix by elevation.
    const direction = view.clone().normalize();
    const elevation = Math.asin(Math.min(1, Math.abs(direction.y)));
    const halfWidth = size.x / 2 + padding;
    // Randlos: der Kasten passt in den freien Teil der Höhe, der Rest ist Umgebung.
    const frei = Math.max(0.35, 1 - (rand.oben + rand.unten) / rand.hoehe);
    const halfHeight =
      ((size.y * Math.cos(elevation) + size.z * Math.sin(elevation)) / 2 +
        padding) /
      frei;
    const depth =
      (size.z * Math.cos(elevation) + size.y * Math.sin(elevation)) / 2;
    fitCenter = center.clone();
    center.add(shift);
    controls.target.copy(center);
    let distance: number;
    if (camera instanceof THREE.OrthographicCamera) {
      // Parallel projection: the frustum, not the distance, decides the framing.
      const half = Math.max(halfHeight, halfWidth / aspect);
      Object.assign(camera, {
        left: -half * aspect,
        right: half * aspect,
        top: half,
        bottom: -half,
        zoom,
      });
      distance = Math.max(size.x, size.y, size.z) * 2 + 10;
      controls.minZoom = 0.6;
      controls.maxZoom = 5;
      camera.near = 0.1;
      camera.far = distance * 4;
    } else {
      const vertical = THREE.MathUtils.degToRad(camera.fov) / 2;
      const horizontal = Math.atan(Math.tan(vertical) * camera.aspect);
      distance =
        Math.max(
          halfWidth / Math.tan(horizontal),
          halfHeight / Math.tan(vertical),
        ) +
        depth * 0.4;
      controls.minDistance = distance * 0.35;
      controls.maxDistance = distance * 2.5;
      camera.near = Math.max(0.05, distance / 100);
      camera.far = distance * 10;
    }
    fitDistance = distance;
    const scaled =
      camera instanceof THREE.OrthographicCamera ? 1 : relativeDistance;
    camera.position.copy(center).addScaledVector(direction, distance * scaled);
    camera.updateProjectionMatrix();
    // Restrict orbiting around the view of the last fit(), not the current camera.
    const base = fitted.view.clone().normalize();
    const azimuth = Math.atan2(base.x, base.z);
    const polar = Math.acos(Math.min(1, Math.max(-1, base.y)));
    if (rotate === "tilt" || rotate === "none") {
      controls.minAzimuthAngle = controls.maxAzimuthAngle = azimuth;
      controls.minPolarAngle = 0;
      controls.maxPolarAngle = Math.min(Math.PI * 0.45, polar + 0.35);
    } else if (rotate === "limited") {
      controls.minAzimuthAngle = azimuth - 0.5;
      controls.maxAzimuthAngle = azimuth + 0.5;
      controls.minPolarAngle = Math.max(0, polar - 0.6);
      controls.maxPolarAngle = Math.min(Math.PI * 0.49, polar + 0.35);
    }
    controls.update();
    // Light and shadow camera follow the fitted box.
    const radius = Math.max(size.x, size.y, size.z) / 2 + padding;
    sun.position.set(
      center.x + radius,
      center.y + radius * 2.5,
      center.z + radius * 1.6,
    );
    sun.target.position.copy(center);
    Object.assign(sun.shadow.camera, {
      left: -radius * 1.6,
      right: radius * 1.6,
      top: radius * 1.6,
      bottom: -radius * 1.6,
      near: 0.1,
      far: radius * 8,
    });
    sun.shadow.camera.updateProjectionMatrix();
  };
  let gemessen = "";
  const resize = () => {
    const { clientWidth, clientHeight } = element;
    if (!clientWidth || !clientHeight) return;
    // Nichts Neues (Meldung des Beobachters gleich nach dem Aufbau): nicht noch einmal einpassen und zeichnen.
    const rahmen = getComputedStyle(element);
    const stand = [clientWidth, clientHeight, renderer.getPixelRatio(), ...(options.randlos ? [rahmen.getPropertyValue("--w-oben"), rahmen.getPropertyValue("--w-unten")] : [])].join("|");
    if (stand === gemessen) return;
    gemessen = stand;
    renderer.setSize(clientWidth, clientHeight);
    aspect = clientWidth / clientHeight;
    if (options.randlos) {
      const px = (name: string) => parseFloat(rahmen.getPropertyValue(name)) || 0;
      rand = { oben: px("--w-oben"), unten: px("--w-unten"), hoehe: clientHeight };
      const schub = (rand.oben - rand.unten) / 2;
      camera.setViewOffset(clientWidth, clientHeight, 0, -schub, clientWidth, clientHeight);
    }
    if (camera instanceof THREE.PerspectiveCamera) camera.aspect = aspect;
    camera.updateProjectionMatrix();
    applyFit(true);
    zeichneBald();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(element);
  if (options.randlos) window.addEventListener("weltrand", resize);
  controls.addEventListener("change", zeichneBald);
  resize();
  return {
    renderer,
    scene,
    camera,
    controls,
    sonne: sun,
    himmelslicht,
    render,
    fit(
      box,
      view = options.view ?? new THREE.Vector3(0, 0.75, 1),
      padding = 0.6,
      narrowBox,
    ) {
      fitted = {
        box: box.clone(),
        narrow: narrowBox?.clone(),
        view: view.clone(),
        padding,
      };
      applyFit();
      zeichneBald();
    },
    dispose() {
      disposed = true;
      observer.disconnect();
      window.removeEventListener("weltrand", resize);
      controls.dispose();
      disposeObject(scene);
      renderer.dispose();
      // Frees the WebGL context at once instead of waiting for the browser's limit.
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}

export function material(
  color: THREE.ColorRepresentation,
  options: THREE.MeshStandardMaterialParameters = {},
) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.85,
    metalness: 0,
    ...options,
  });
}

export function mesh(
  geometry: THREE.BufferGeometry,
  surface: THREE.Material | THREE.Material[],
  position: [number, number, number] = [0, 0, 0],
) {
  const object = new THREE.Mesh(geometry, surface);
  object.position.set(...position);
  object.castShadow = true;
  object.receiveShadow = true;
  return object;
}

/** A canvas texture with centred text, e.g. numbers on fields or crates. */
export function textTexture(
  text: string,
  {
    background = "transparent",
    colour = "#24334d",
    size = 128,
    weight = 700,
    font = 0.6,
  } = {},
) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  if (background !== "transparent") {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, size, size);
  }
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${Math.round(size * font)}px DM Sans Variable, system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, size / 2, size / 2 + size * 0.04);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** A flat label lying on the ground (rotated to face up). */
export function groundLabel(text: string, width: number, colour = "#27509b") {
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(width, width),
    new THREE.MeshBasicMaterial({
      map: textTexture(text, { colour }),
      transparent: true,
    }),
  );
  plane.rotation.x = -Math.PI / 2;
  return plane;
}

export function disposeObject(object: THREE.Object3D) {
  object.traverse((child) => {
    const item = child as THREE.Mesh;
    item.geometry?.dispose();
    const materials = Array.isArray(item.material)
      ? item.material
      : item.material
        ? [item.material]
        : [];
    for (const surface of materials) {
      for (const value of Object.values(surface))
        if (value instanceof THREE.Texture) value.dispose();
      surface.dispose();
    }
  });
}

export const reducedMotion = () =>
  !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export const ease = (t: number) =>
  t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;

/**
 * Run a frame callback for `duration` ms (t from 0 to 1, eased) and render each
 * frame. Returns a cancel function. With reduced motion it jumps to t = 1.
 */
export function animate(
  stage: Stage,
  duration: number,
  frame: (t: number, raw: number) => void,
  done?: () => void,
): () => void {
  if (reducedMotion() || duration <= 0) {
    frame(1, 1);
    stage.render();
    done?.();
    return () => {};
  }
  const start = performance.now();
  let id = 0;
  let finished = false;
  const tick = (now: number) => {
    const raw = Math.min(1, (now - start) / duration);
    frame(ease(raw), raw);
    stage.render();
    if (raw < 1) id = requestAnimationFrame(tick);
    else {
      finished = true;
      done?.();
    }
  };
  id = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(id);
    if (!finished) done?.();
  };
}

/** Continuous idle animation (e.g. rotors, twinkling) that stops on dispose. */
export function loop(
  stage: Stage,
  frame: (seconds: number) => void,
): () => void {
  if (reducedMotion()) return () => {};
  let id = 0;
  const tick = (now: number) => {
    frame(now / 1000);
    stage.render();
    id = requestAnimationFrame(tick);
  };
  id = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(id);
}
