// Motor der 3D-Bühne: Renderer, Kamera mit Drehen und Zoom, Licht, Schatten, Einpassen, Zeichnen nur bei Bedarf,
// Tween, Tippen auf Objekte, Aufräumen. Zieht three.js nach sich und wird deshalb nur von Buehne3D.tsx per import()
// geladen. Spiele importieren von hier höchstens Typen (über "./index").
import {
  Box3, DirectionalLight, Group, HemisphereLight, MathUtils, OrthographicCamera, PCFShadowMap, PerspectiveCamera, Plane,
  Raycaster, Scene, Sprite, SRGBColorSpace, Vector2, Vector3, WebGLRenderer, type Object3D,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { disposeObject } from "./drei";

export type Drehen = "frei" | "wenig" | "neigen" | "nein";
export type Blick = [number, number, number];

export interface Treffer {
  /** userData.tipp des angetippten Objekts (undefined: daneben getippt) */
  wert: unknown;
  objekt: Object3D | null;
  /** getroffener Punkt im Raum (bei Gitterpunkten: deren Ort) */
  punkt: { x: number; y: number; z: number } | null;
  /** Schnitt des Tipp-Strahls mit der Bodenebene y = 0, für freie Positionen */
  boden: { x: number; z: number } | null;
}

/** Farben aus dem aktuellen Farbschema der App (CSS-Variablen), als Farbzeichenketten für three */
export interface Farben {
  tinte: string; leise: string; linie: string; flaeche: string; akzent: string;
  gut: string; schlecht: string; stern: string; blau: string; orange: string; violett: string;
}

export interface EinpassenOpts {
  /** Richtung vom Ziel zur Kamera; ohne Angabe bleibt die aktuelle Drehung */
  blick?: Blick;
  /** Rand als Anteil, Standard 0.08 */
  rand?: number;
  /** Kamerafahrt statt Sprung */
  weich?: boolean;
  /** genau diese Punkte mittig und bildfüllend zeigen (statt der acht Ecken der Box) */
  punkte?: Vector3[];
}

export interface TweenOpts {
  /** Verlauf; Standard weich an- und auslaufen */
  kurve?: (t: number) => number;
  /** Wartezeit vor dem Start in ms */
  warte?: number;
}

export interface Buehne {
  /** hier hinein gehören alle Objekte des Spiels */
  inhalt: Group;
  szene: Scene;
  kamera: PerspectiveCamera | OrthographicCamera;
  sonne: DirectionalLight;
  farben: Farben;
  dunkel: boolean;
  /** prefers-reduced-motion: Tweens springen ans Ende, keine Partikel, kein Leerlauf */
  ruhig: boolean;
  /** ein Bild zeichnen (beliebig oft aufrufen, gezeichnet wird höchstens einmal je Bildschirmbild) */
  rendern(): void;
  /** ganzen Inhalt (oder Box bzw. Objekt) ins Bild setzen */
  einpassen(ziel?: Box3 | Object3D, opts?: EinpassenOpts): void;
  /** Zurück zur Startansicht (Drehung und Zoom) */
  zuruecksetzen(): void;
  /** frame(t) läuft von 0 bis 1. Das Versprechen liefert false, wenn die Bühne vorher abgebaut oder abgebrochen wurde. */
  tween(ms: number, frame: (t: number, roh: number) => void, opts?: TweenOpts): Promise<boolean>;
  /** jedes Bild aufrufen (Sekunden seit dem letzten); false zurückgeben oder die Rückgabefunktion aufrufen beendet. Bei „ruhig“ passiert nichts. */
  takt(frame: (dt: number, zeit: number) => boolean | void): () => void;
  /** laufende Tweens abbrechen (z. B. bei neuem Spielstand) */
  abbrechen(): void;
  /** Lage eines Raumpunkts im Fenster (wie clientX/clientY), z. B. für DOM-Effekte */
  aufSchirm(p: { x: number; y: number; z: number }): { x: number; y: number };
  /** beim Abbauen der Bühne aufrufen */
  beimEnde(fn: () => void): void;
}

export interface BuehneOptionen {
  label: string;
  projektion?: "perspektive" | "parallel";
  drehen?: Drehen;
  zoom?: boolean;
  blick?: Blick;
  rand?: number;
  schatten?: boolean;
  dunkel?: boolean;
  onTipp?: (t: Treffer) => void;
  /** der Betrachter hat gedreht oder gezoomt */
  onBewegt?: (bewegt: boolean) => void;
  onVerloren?: () => void;
}

/** Ansicht des Betrachters, um sie nach einem Neuaufbau wieder einzusetzen */
export interface Ansicht { richtung: Blick; faktor: number }

export interface BuehneIntern extends Buehne {
  istEingepasst(): boolean;
  ansicht(): Ansicht | null;
  setzeAnsicht(a: Ansicht): void;
  entsorgen(): void;
}

const weich = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
/** Tipp-Radius um Gitterpunkte und kleine Objekte in Pixeln (Ziel also 60 px breit) */
const FINGER = 30;

function liesFarben(el: HTMLElement): Farben {
  const cs = getComputedStyle(el);
  const get = (n: string, d: string) => {
    const v = cs.getPropertyValue(n).trim();
    return /^(#|rgb)/.test(v) ? v : d;
  };
  return {
    tinte: get("--ink", "#1d2b2f"), leise: get("--muted", "#5d6b6f"), linie: get("--line", "#dde3e0"),
    flaeche: get("--surface", "#ffffff"), akzent: get("--spiel", get("--accent", "#27509b")), gut: get("--good", "#1f8a5b"),
    schlecht: get("--bad", "#c62828"), stern: get("--star", "#f0b400"), blau: get("--draw-1", "#3a86d6"),
    orange: get("--draw-2", "#b06f00"), violett: get("--draw-3", "#35207a"),
  };
}

/** null, wenn kein WebGL verfügbar ist */
export function createBuehne(element: HTMLElement, o: BuehneOptionen): BuehneIntern | null {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  } catch {
    return null;
  }
  const ruhig = !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const drehen = o.drehen ?? "frei";
  const zoomen = o.zoom !== false;
  const startBlick = new Vector3(...(o.blick ?? [0.6, 0.9, 1.2])).normalize();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = SRGBColorSpace;
  if (o.schatten !== false) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
  }
  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", o.label);
  element.appendChild(canvas);

  const scene = new Scene();
  const inhalt = new Group();
  scene.add(inhalt);
  const parallel = o.projektion === "parallel";
  const camera = parallel ? new OrthographicCamera(-1, 1, 1, -1, 0.1, 1000) : new PerspectiveCamera(36, 1, 0.1, 1000);
  camera.position.copy(startBlick).multiplyScalar(10);
  scene.add(new HemisphereLight("#ffffff", o.dunkel ? "#55607a" : "#9aa6b8", o.dunkel ? 1.4 : 1.6));
  const sonne = new DirectionalLight("#ffffff", 1.6);
  sonne.castShadow = o.schatten !== false;
  sonne.shadow.mapSize.set(1024, 1024);
  sonne.shadow.radius = 4;
  sonne.shadow.bias = -0.0005;
  sonne.shadow.normalBias = 0.02;
  scene.add(sonne, sonne.target);

  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.enableDamping = !ruhig;
  controls.dampingFactor = 0.12;
  controls.rotateSpeed = 0.8;
  controls.enableRotate = drehen !== "nein";
  controls.enableZoom = zoomen;
  controls.enabled = drehen !== "nein" || zoomen;
  // Ohne Gesten darf der Finger die Seite über der Bühne weiterschieben
  canvas.style.touchAction = controls.enabled ? "none" : "manipulation";

  let entsorgt = false;
  let raf = 0;
  let schmutzig = false;
  let zuletzt = 0;
  let breite = 0, hoehe = 0;
  let eingepasst: { box: Box3; rand: number; punkte?: Vector3[] } | null = null;
  let passAbstand = 1;
  let bewegt = false;
  const enden: (() => void)[] = [];
  type T = { ms: number; start: number; frame: (t: number, roh: number) => void; kurve: (t: number) => number; fertig: (ok: boolean) => void };
  const tweens = new Set<T>();
  const takte = new Set<(dt: number, zeit: number) => boolean | void>();

  const meldeBewegt = (b: boolean) => {
    if (b !== bewegt) { bewegt = b; o.onBewegt?.(b); }
  };

  /** Beschriftungen behalten ihre Größe in Bildschirmpixeln */
  const welt = new Vector3();
  function beschriftungen() {
    if (!hoehe) return;
    camera.updateMatrixWorld();
    scene.updateMatrixWorld();
    inhalt.traverse((k) => {
      const px = k.userData.pixel as [number, number] | undefined;
      if (!px || !(k instanceof Sprite)) return;
      let je: number;
      if (camera instanceof OrthographicCamera) je = (camera.top - camera.bottom) / camera.zoom / hoehe;
      else {
        k.getWorldPosition(welt).applyMatrix4(camera.matrixWorldInverse);
        je = (2 * Math.max(0.01, -welt.z) * Math.tan(MathUtils.degToRad(camera.fov) / 2)) / camera.zoom / hoehe;
      }
      k.scale.set(px[0] * je, px[1] * je, 1);
    });
  }

  function bild(jetzt: number) {
    raf = 0;
    if (entsorgt) return;
    const dt = zuletzt ? Math.min(0.05, (jetzt - zuletzt) / 1000) : 1 / 60;
    zuletzt = jetzt;
    for (const t of [...tweens]) {
      if (!tweens.has(t)) continue;
      const roh = Math.min(1, Math.max(0, (jetzt - t.start) / t.ms));
      if (jetzt >= t.start) {
        t.frame(t.kurve(roh), roh);
        schmutzig = true;
      }
      if (roh >= 1) { tweens.delete(t); t.fertig(true); }
    }
    for (const f of [...takte]) {
      if (f(dt, jetzt / 1000) === false) takte.delete(f);
      schmutzig = true;
    }
    // update() liefert true, solange die Drehung noch nachläuft
    if (controls.enabled && controls.update()) schmutzig = true;
    if (schmutzig) {
      schmutzig = false;
      beschriftungen();
      renderer.render(scene, camera);
      anfordern();
    } else if (tweens.size || takte.size) anfordern();
    else zuletzt = 0;
  }
  function anfordern() {
    if (!raf && !entsorgt) raf = requestAnimationFrame(bild);
  }
  const rendern = () => { schmutzig = true; anfordern(); };
  controls.addEventListener("change", rendern);
  controls.addEventListener("start", () => { meldeBewegt(true); anfordern(); });

  function grenzen() {
    const az = Math.atan2(startBlick.x, startBlick.z);
    const polar = Math.acos(MathUtils.clamp(startBlick.y, -1, 1));
    controls.minPolarAngle = 0;
    controls.maxPolarAngle = Math.PI * 0.49;
    if (drehen === "neigen" || drehen === "nein") {
      controls.minAzimuthAngle = controls.maxAzimuthAngle = az;
      controls.maxPolarAngle = Math.min(Math.PI * 0.45, polar + 0.35);
      if (drehen === "nein") controls.minPolarAngle = controls.maxPolarAngle = polar;
    } else if (drehen === "wenig") {
      controls.minAzimuthAngle = az - 0.6;
      controls.maxAzimuthAngle = az + 0.6;
      controls.minPolarAngle = Math.max(0, polar - 0.6);
      controls.maxPolarAngle = Math.min(Math.PI * 0.49, polar + 0.35);
    }
  }

  /** Abstand (bzw. halbe Höhe bei Parallelprojektion), bei dem alle acht Ecken der Box im Bild liegen */
  function passung(box: Box3, richtung: Vector3, rand: number) {
    const mitte = box.getCenter(new Vector3());
    const rechts = new Vector3(0, 1, 0).cross(richtung);
    if (rechts.lengthSq() < 1e-6) rechts.set(1, 0, 0);
    rechts.normalize();
    const oben = richtung.clone().cross(rechts).normalize();
    const seiten = breite && hoehe ? breite / hoehe : 1.4;
    const tanV = Math.tan(MathUtils.degToRad(36) / 2), tanH = tanV * seiten;
    let abstand = 0.01, halb = 0.01;
    const p = new Vector3();
    for (let i = 0; i < 8; i++) {
      p.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).sub(mitte);
      const x = Math.abs(p.dot(rechts)) * (1 + rand), y = Math.abs(p.dot(oben)) * (1 + rand), z = p.dot(richtung);
      abstand = Math.max(abstand, z + x / tanH, z + y / tanV);
      halb = Math.max(halb, y, x / seiten);
    }
    return { mitte, abstand, halb };
  }

  /** wie passung, aber eng um einzelne Punkte: Bildmitte und Abstand passend zu ihrer Projektion */
  function passungPunkte(punkte: Vector3[], mitte: Vector3, richtung: Vector3, rand: number) {
    const rechts = new Vector3(0, 1, 0).cross(richtung);
    if (rechts.lengthSq() < 1e-6) rechts.set(1, 0, 0);
    rechts.normalize();
    const oben = richtung.clone().cross(rechts).normalize();
    const seiten = breite && hoehe ? breite / hoehe : 1.4;
    const tanV = Math.tan(MathUtils.degToRad(36) / 2) / (1 + rand), tanH = tanV * seiten;
    const p = new Vector3();
    let xo = -Infinity, xu = Infinity, yo = -Infinity, yu = Infinity;
    let ax = -Infinity, ix = Infinity, ay = -Infinity, iy = Infinity;
    for (const q of punkte) {
      p.copy(q).sub(mitte);
      const x = p.dot(rechts), y = p.dot(oben), z = p.dot(richtung);
      xo = Math.max(xo, x + z * tanH); xu = Math.min(xu, x - z * tanH);
      yo = Math.max(yo, y + z * tanV); yu = Math.min(yu, y - z * tanV);
      ax = Math.max(ax, x); ix = Math.min(ix, x); ay = Math.max(ay, y); iy = Math.min(iy, y);
    }
    const parallel = camera instanceof OrthographicCamera;
    const ziel = mitte.clone()
      .addScaledVector(rechts, parallel ? (ax + ix) / 2 : (xo + xu) / 2)
      .addScaledVector(oben, parallel ? (ay + iy) / 2 : (yo + yu) / 2);
    return {
      mitte: ziel,
      abstand: Math.max(0.01, (xo - xu) / (2 * tanH), (yo - yu) / (2 * tanV)),
      halb: Math.max(0.01, (ay - iy) / 2, (ax - ix) / 2 / seiten) * (1 + rand),
    };
  }

  function lage(richtung: Vector3, faktor: number) {
    if (!eingepasst) return null;
    const { box, rand, punkte } = eingepasst;
    const { mitte, abstand, halb } = punkte?.length ? passungPunkte(punkte, box.getCenter(new Vector3()), richtung, rand) : passung(box, richtung, rand);
    const radius = Math.max(0.5, box.getSize(new Vector3()).length() / 2);
    if (camera instanceof OrthographicCamera) {
      const seiten = breite && hoehe ? breite / hoehe : 1.4;
      Object.assign(camera, { left: -halb * seiten, right: halb * seiten, top: halb, bottom: -halb });
      passAbstand = radius * 4;
      camera.far = passAbstand * 5;
      controls.minZoom = 0.7;
      controls.maxZoom = 4;
    } else {
      passAbstand = abstand;
      controls.minDistance = abstand * 0.4;
      controls.maxDistance = abstand * 2;
      camera.near = Math.max(0.02, abstand / 100);
      camera.far = abstand * 6 + radius * 4;
    }
    // Licht und Schattenkamera folgen der Box
    sonne.position.set(mitte.x + radius * 0.7, mitte.y + radius * 2.2, mitte.z + radius * 1.3);
    sonne.target.position.copy(mitte);
    Object.assign(sonne.shadow.camera, { left: -radius * 1.4, right: radius * 1.4, top: radius * 1.4, bottom: -radius * 1.4, near: 0.05, far: radius * 7 });
    sonne.shadow.camera.updateProjectionMatrix();
    camera.updateProjectionMatrix();
    const d = camera instanceof OrthographicCamera ? passAbstand : passAbstand * faktor;
    return { ziel: mitte, ort: mitte.clone().addScaledVector(richtung, d) };
  }

  function setze(richtung: Vector3, faktor: number) {
    const l = lage(richtung, faktor);
    if (!l) return;
    controls.target.copy(l.ziel);
    camera.position.copy(l.ort);
    camera.lookAt(l.ziel);
    grenzen();
    // Nachlauf verwerfen, sonst dreht die alte Bewegung weiter
    const d = controls.enableDamping;
    controls.enableDamping = false;
    controls.update();
    controls.enableDamping = d;
    rendern();
  }

  const richtung = () => camera.position.clone().sub(controls.target).normalize();
  const faktor = () => (camera instanceof OrthographicCamera ? 1 : camera.position.distanceTo(controls.target) / passAbstand);

  function inhaltsBox(wurzel: Object3D) {
    const box = new Box3();
    const teil = new Box3();
    wurzel.updateWorldMatrix(true, true);
    const lauf = (k: Object3D) => {
      if (!k.visible || k.userData.ohneEinpassen) return;
      const g = (k as unknown as { geometry?: { boundingBox: Box3 | null; computeBoundingBox(): void } }).geometry;
      if (k instanceof Sprite) box.expandByPoint(k.getWorldPosition(new Vector3()));
      else if (g) {
        g.computeBoundingBox();
        if (g.boundingBox && !g.boundingBox.isEmpty()) box.union(teil.copy(g.boundingBox).applyMatrix4(k.matrixWorld));
      }
      k.children.forEach(lauf);
    };
    lauf(wurzel);
    if (box.isEmpty()) box.set(new Vector3(-1, -1, -1), new Vector3(1, 1, 1));
    return box;
  }

  function tween(ms: number, frame: (t: number, roh: number) => void, opts: TweenOpts = {}): Promise<boolean> {
    if (entsorgt) return Promise.resolve(false);
    if (ruhig || ms <= 0) {
      frame(1, 1);
      rendern();
      return Promise.resolve(true);
    }
    return new Promise((fertig) => {
      tweens.add({ ms, start: performance.now() + (opts.warte ?? 0), frame, kurve: opts.kurve ?? weich, fertig });
      anfordern();
    });
  }

  /** zählt die Aufrufe: eine abgebrochene Kamerafahrt darf eine neuere Ansicht nicht überschreiben */
  let passNr = 0;
  function einpassen(ziel?: Box3 | Object3D, opts: EinpassenOpts = {}) {
    const nr = ++passNr;
    const box = ziel instanceof Box3 ? ziel.clone() : inhaltsBox(ziel ?? inhalt);
    const erst = !eingepasst;
    eingepasst = { box, rand: opts.rand ?? eingepasst?.rand ?? o.rand ?? 0.08, punkte: opts.punkte };
    if (opts.blick) startBlick.set(...opts.blick).normalize();
    const nach = opts.blick || erst ? startBlick.clone() : richtung();
    if (opts.weich && !erst && !ruhig) {
      const vonOrt = camera.position.clone(), vonZiel = controls.target.clone();
      const l = lage(nach, 1);
      if (!l) return;
      controls.enabled = false;
      void tween(450, (t) => {
        controls.target.lerpVectors(vonZiel, l.ziel, t);
        camera.position.lerpVectors(vonOrt, l.ort, t);
        camera.lookAt(controls.target);
      }).then(() => {
        controls.enabled = drehen !== "nein" || zoomen;
        if (!entsorgt && nr === passNr) setze(nach, 1);
      });
    } else setze(nach, 1);
  }

  function groesse() {
    const w = element.clientWidth, h = element.clientHeight;
    if (!w || !h || (w === breite && h === hoehe)) return;
    const r = eingepasst && breite ? richtung() : null;
    const f = r ? faktor() : 1;
    breite = w;
    hoehe = h;
    renderer.setSize(w, h);
    if (camera instanceof PerspectiveCamera) camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (eingepasst) setze(r ?? startBlick.clone(), f);
    // sofort zeichnen: setSize leert das Bild
    beschriftungen();
    renderer.render(scene, camera);
  }
  const beobachter = new ResizeObserver(groesse);
  beobachter.observe(element);

  // --- Tippen
  const strahl = new Raycaster();
  const zeiger = new Vector2();
  const boden = new Plane(new Vector3(0, 1, 0), 0);
  const sichtbar = (k: Object3D | null) => {
    for (; k; k = k.parent) if (!k.visible) return false;
    return true;
  };
  const tippTraeger = (k: Object3D | null) => {
    for (; k && k !== inhalt; k = k.parent) if (k.userData.tipp !== undefined) return k;
    return null;
  };
  function aufSchirm(p: { x: number; y: number; z: number }) {
    const r = canvas.getBoundingClientRect();
    camera.updateMatrixWorld();
    const v = new Vector3(p.x, p.y, p.z).project(camera);
    return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
  }
  /** nächstes antippbares Objekt nach Bildschirmabstand seiner Mitte */
  function naechstes(x: number, y: number, nurPunkte: boolean) {
    let best: { k: Object3D; p: Vector3 } | null = null;
    let bester = FINGER, tiefe = Infinity;
    inhalt.traverse((k) => {
      if (k.userData.tipp === undefined || (nurPunkte && !k.userData.tippPunkt) || !sichtbar(k)) return;
      const p = k.getWorldPosition(new Vector3());
      const s = aufSchirm(p);
      const d = Math.hypot(s.x - x, s.y - y), t = p.distanceTo(camera.position);
      if (d < bester - 2 || (d <= bester + 2 && t < tiefe)) { best = { k, p }; bester = d; tiefe = t; }
    });
    return best as { k: Object3D; p: Vector3 } | null;
  }
  function treffer(x: number, y: number): Treffer {
    const r = canvas.getBoundingClientRect();
    zeiger.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    scene.updateMatrixWorld();
    beschriftungen();
    strahl.setFromCamera(zeiger, camera);
    const b = strahl.ray.intersectPlane(boden, new Vector3());
    const ergebnis = (k: Object3D | null, p: Vector3 | null): Treffer => ({
      wert: k?.userData.tipp, objekt: k, punkt: p && { x: p.x, y: p.y, z: p.z }, boden: b && { x: b.x, z: b.z },
    });
    const punkt = naechstes(x, y, true);
    if (punkt) return ergebnis(punkt.k, punkt.p);
    for (const h of strahl.intersectObject(inhalt, true)) {
      const k = sichtbar(h.object) ? tippTraeger(h.object) : null;
      if (k) return ergebnis(k, h.point);
    }
    const nah = naechstes(x, y, false);
    return nah ? ergebnis(nah.k, nah.p) : ergebnis(null, null);
  }

  let tipp: { x: number; y: number; id: number; zeit: number } | null = null;
  const runter = (e: PointerEvent) => {
    // ein zweiter Finger (Zoomen) ist nicht "primary" und macht aus dem Tippen eine Geste
    tipp = e.isPrimary && e.button === 0 ? { x: e.clientX, y: e.clientY, id: e.pointerId, zeit: e.timeStamp } : null;
  };
  const hoch = (e: PointerEvent) => {
    if (!tipp || e.pointerId !== tipp.id) return;
    const kurz = e.timeStamp - tipp.zeit < 700 && Math.hypot(e.clientX - tipp.x, e.clientY - tipp.y) < 10;
    tipp = null;
    if (kurz && o.onTipp) o.onTipp(treffer(e.clientX, e.clientY));
  };
  const weg = () => { tipp = null; };
  canvas.addEventListener("pointerdown", runter);
  canvas.addEventListener("pointerup", hoch);
  canvas.addEventListener("pointercancel", weg);
  const rad = () => { if (zoomen) meldeBewegt(true); };
  canvas.addEventListener("wheel", rad, { passive: true });

  function zuruecksetzen() {
    camera.zoom = 1;
    setze(startBlick.clone(), 1);
    meldeBewegt(false);
  }

  const taste = (e: KeyboardEvent) => {
    if (!controls.enabled || !eingepasst) return;
    const k = e.key;
    let az = 0, el = 0, z = 1;
    if (k === "ArrowLeft") az = -0.12;
    else if (k === "ArrowRight") az = 0.12;
    else if (k === "ArrowUp") el = -0.1;
    else if (k === "ArrowDown") el = 0.1;
    else if (k === "+" && zoomen) z = 0.87;
    else if (k === "-" && zoomen) z = 1.15;
    else if (k === "Home") { e.preventDefault(); zuruecksetzen(); return; }
    else return;
    e.preventDefault();
    const v = richtung();
    const polar = MathUtils.clamp(Math.acos(MathUtils.clamp(v.y, -1, 1)) + el, Math.max(0.05, controls.minPolarAngle), controls.maxPolarAngle);
    const azimut = MathUtils.clamp(Math.atan2(v.x, v.z) + az, controls.minAzimuthAngle, controls.maxAzimuthAngle);
    setze(new Vector3().setFromSphericalCoords(1, polar, azimut), MathUtils.clamp(faktor() * z, 0.4, 2));
    meldeBewegt(true);
  };
  canvas.addEventListener("keydown", taste);
  const verloren = (e: Event) => {
    e.preventDefault();
    if (!entsorgt) o.onVerloren?.();
  };
  canvas.addEventListener("webglcontextlost", verloren);

  const buehne: BuehneIntern = {
    inhalt, szene: scene, kamera: camera, sonne, ruhig,
    farben: liesFarben(element),
    dunkel: !!o.dunkel,
    rendern,
    einpassen,
    zuruecksetzen,
    tween,
    takt(frame) {
      if (ruhig || entsorgt) return () => {};
      takte.add(frame);
      anfordern();
      return () => { takte.delete(frame); };
    },
    abbrechen() {
      for (const t of tweens) t.fertig(false);
      tweens.clear();
      controls.enabled = drehen !== "nein" || zoomen;
    },
    aufSchirm,
    beimEnde(fn) { enden.push(fn); },
    istEingepasst: () => !!eingepasst,
    ansicht: () => (eingepasst && bewegt ? { richtung: richtung().toArray() as Blick, faktor: faktor() } : null),
    setzeAnsicht(a) {
      setze(new Vector3(...a.richtung), a.faktor);
      meldeBewegt(true);
    },
    entsorgen() {
      if (entsorgt) return;
      entsorgt = true;
      cancelAnimationFrame(raf);
      for (const t of tweens) t.fertig(false);
      tweens.clear();
      takte.clear();
      for (const fn of enden.splice(0)) {
        try { fn(); } catch (e) { console.error(e); }
      }
      beobachter.disconnect();
      canvas.removeEventListener("webglcontextlost", verloren);
      controls.dispose();
      disposeObject(scene);
      sonne.dispose();
      renderer.dispose();
      // gibt den WebGL-Kontext sofort frei (Browser erlauben nur etwa 16)
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
  groesse();
  return buehne;
}
