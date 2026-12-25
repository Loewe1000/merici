// Bühne für alle 3D-Simulationen (three.js): Zeichenfläche, Kamera mit festen Ansichten, Drehen mit einem Finger, Zoomen mit zwei Fingern
// (oder Mausrad), Pfeiltasten, fester Physik-Zeitschritt getrennt vom Zeichnen, Pause im Hintergrund, Anpassung bei schwachem Gerät.
// Wird nur von den Szenen geladen (Chunk mit three.js).
import { Color, type Material, type Mesh, NeutralToneMapping, NoToneMapping, type Object3D, PCFShadowMap, PerspectiveCamera, Scene, type Sprite, type Texture, Vector3, WebGLRenderer } from "three";
import { FestZeit } from "../kern/zeit";
import { schilderAn } from "./schilder";
import { SCHILD_MAX_PX, SCHILD_MIN_PX, SCHILD_ZEILE, type SchildInfo } from "./beschriftung";

export interface Pose {
  /** Drehung um die senkrechte Achse in Grad (0 = Blick von +z) */
  az: number;
  /** Höhe in Grad */
  el: number;
  /** Abstand zum Ziel in m */
  dist: number;
  ziel: readonly [number, number, number];
  /** Abstandsfaktor für schmale Zeichenflächen (unter 500 px Breite), z. B. 0,72 = etwa 1,4-fach enger gerahmt */
  schmal?: number;
  /** Abstandsfaktor für schmale, aber nicht hohe Zeichenflächen (Seitenverhältnis ab 1), dazwischen fließend; ohne Angabe gilt `schmal` */
  schmalQuer?: number;
  /** Zusatzdrehung in Grad (um die senkrechte Achse) für schmale Zeichenflächen, z. B. −8 = etwas mehr von vorn; ohne Angabe keine */
  schmalAz?: number;
}

export interface BuehneOpts {
  label: string;
  poses: Record<string, Pose>;
  start: string;
  onBewegt: (bewegt: boolean) => void;
  /** WebGL ist ausgefallen (true) bzw. wieder da (false) */
  onVerloren: (verloren?: boolean) => void;
  /** erlaubter Abstand der Kamera zum Ziel (Standard 0,18 bis 1,3 m) */
  zoom?: readonly [number, number];
  /** Antippen (ohne Ziehen): Lage im Bild von −1 bis 1 (x nach rechts, y nach oben) */
  onTippen?: (x: number, y: number) => void;
  /** Leistungsanzeige erzwingen (Entwicklerseiten); sonst nur mit ?perf=1 in der Adresse */
  perf?: boolean;
}

export interface Buehne {
  scene: Scene;
  camera: PerspectiveCamera;
  renderer: WebGLRenderer;
  /** schwaches Gerät erkannt: Szenen sollen Effekte sparen */
  readonly leicht: boolean;
  setAnsicht(id: string): void;
  /** andere Lagen für die Ansichten (Versuch gewechselt, anderer Aufbau) und `ansicht` anfliegen */
  setzePosen(poses: Record<string, Pose>, ansicht: string): void;
  zuruecksetzen(): void;
  /** Physik: läuft mit festem Zeitschritt */
  beiSchritt(fn: (dt: number) => void): void;
  /** Zeichnen: alpha = Bruchteil bis zum nächsten Physikschritt, dt = echte Zeit seit dem letzten Bild */
  beiZeichnen(fn: (alpha: number, dt: number) => void): void;
  hintergrund(farbe: number): void;
  /** unscharfes Rundumbild statt der Hintergrundfarbe (null = wieder die Farbe); siehe labor.ts */
  setRaum(bild: Texture | null, helligkeit?: number): void;
  /** geworfene Schatten (labor.ts): alle undurchsichtigen Standard-Materialien werfen und empfangen, außer userData.ohneSchatten */
  setSchatten(an: boolean): void;
  /** Aufräumer anmelden: läuft beim Entsorgen der Bühne (z. B. Umgebungskarte, Bausatz), vor dem Freigeben des Renderers */
  beiEntsorgen(fn: () => void): void;
  /** Messwerte der Leistungsanzeige (nur mit perf, sonst null) */
  perfStand(): PerfStand | null;
  dispose(): void;
}

/** Messwerte der Leistungsanzeige: renderer.info des letzten Bildes und Bildzeiten der letzten 90 Bilder */
export interface PerfStand {
  aufrufe: number;
  dreiecke: number;
  geometrien: number;
  texturen: number;
  programme: number;
  /** mittlere Zeit zwischen zwei Bildern in ms (letzte 90 Bilder) */
  bildMs: number;
  /** größte Bildzeit der letzten 90 Bilder in ms */
  maxMs: number;
  /** mittlere Zeit für renderer.render (CPU) in ms */
  zeichnenMs: number;
  bilder: number;
}

/** Leistungsanzeige gewünscht? ?perf=1 vor dem # (…/?perf=1#/dev/sim/…) oder dahinter (#/dev/sim/…?perf=1) */
function perfAngefragt(): boolean {
  try {
    if (new URLSearchParams(window.location.search).get("perf") === "1") return true;
    const q = window.location.hash.split("?")[1];
    return !!q && new URLSearchParams(q).get("perf") === "1";
  } catch { return false; }
}

/** Gibt alles frei, was ein Material an Texturen hält (map, bumpMap, normalMap, alphaMap, roughnessMap, metalnessMap, envMap, emissiveMap, aoMap, lightMap …) */
export function entsorgeMaterial(mat: Material) {
  for (const wert of Object.values(mat)) {
    const t = wert as Texture | null;
    if (t && (t as Texture).isTexture) t.dispose();
  }
  // eigene Shader (onBeforeCompile, ShaderMaterial): Texturen in den Uniforms
  const uniforms = (mat as unknown as { uniforms?: Record<string, { value: unknown }> }).uniforms;
  if (uniforms) for (const u of Object.values(uniforms)) { const t = u.value as Texture | null; if (t && t.isTexture) t.dispose(); }
  mat.dispose();
}

/** Gibt Geometrien, Materialien samt allen Texturplätzen und Instanz-Puffer unterhalb von wurzel frei (mehrfaches Freigeben ist harmlos) */
export function entsorgeBaum(wurzel: Object3D) {
  wurzel.traverse((o) => {
    const m = o as unknown as { geometry?: { dispose(): void }; material?: Material | Material[]; isInstancedMesh?: boolean; dispose?: () => void };
    m.geometry?.dispose();
    const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
    for (const mat of mats) entsorgeMaterial(mat);
    if (m.isInstancedMesh) m.dispose?.();
  });
}

const RAD = Math.PI / 180;

/** Alle lebenden Bühnen: höchstens eine je Host, damit nie zwei Grafikkontexte für dieselbe Fläche leben (Safari verwirft sonst den ältesten) */
const lebende = new Map<HTMLElement, Buehne>();
/** Anzahl der lebenden Bühnen (für Tests) */
export const anzahlBuehnen = () => lebende.size;
/** Entsorgt eine Bühne, die zu diesem Host noch lebt (z. B. wenn der Aufbau der Szene nach dem Aufbau der Bühne scheiterte) */
export function entsorgeBuehne(host: HTMLElement) { lebende.get(host)?.dispose(); }
const grenze = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** Ein Objekt wird nur gezeichnet, wenn es selbst und alle Eltern sichtbar sind */
const sichtbarImBaum = (o: Object3D): boolean => { for (let x: Object3D | null = o; x; x = x.parent) if (!x.visible) return false; return true; };

export function baueBuehne(host: HTMLElement, opts: BuehneOpts): Buehne {
  entsorgeBuehne(host);
  // „low-power“ wie die Körper in Mathe: „high-performance“ lässt Safari auf Macs mit zwei Grafikchips den Kontext beim Umschalten verlieren (Verlust und Wiederherstellung im Wechsel)
  // Weniger Grafikspeicher: Pixeldichte höchstens 1,5; Kantenglättung nur bei normaler Dichte (ab 2 reicht die Auflösung)
  const dichte = window.devicePixelRatio || 1;
  const renderer = new WebGLRenderer({ antialias: dichte < 2, powerPreference: "low-power" });
  const canvas = renderer.domElement;
  canvas.className = "sim-canvas";
  canvas.tabIndex = 0;
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", opts.label);
  canvas.style.touchAction = "none";
  host.appendChild(canvas);
  let pixelRatio = Math.min(dichte, 1.5);
  renderer.setPixelRatio(pixelRatio);

  const scene = new Scene();
  const grund = new Color(0x000000);
  scene.background = grund;
  let schatten = false;
  const camera = new PerspectiveCamera(35, 1, 0.01, 12);

  const zeit = new FestZeit(1 / 120, 6);
  const aufraeumer: (() => void)[] = [];
  const schritte: ((dt: number) => void)[] = [];
  const zeichner: ((alpha: number, dt: number) => void)[] = [];
  /** Schilder (Sprites mit userData.schild), je Bild neu gesammelt: Szenen bauen und entsorgen sie zur Laufzeit */
  const schilder: Object3D[] = [];
  const sammle = (o: Object3D) => {
    if (o.userData.schild) schilder.push(o);
    if (!schatten || !(o as Mesh).isMesh) return;
    // je Bild geprüft, weil Szenen Teile und Materialien zur Laufzeit wechseln
    const m = (o as Mesh).material as Material & { isMeshStandardMaterial?: boolean };
    const fest = !Array.isArray(m) && m.isMeshStandardMaterial === true && !m.transparent && !o.userData.ohneSchatten;
    o.castShadow = o.receiveShadow = fest;
  };

  // ---- Kamera: aktuelle Lage folgt der Solllage (weich), beim Ziehen sofort
  const pose0 = opts.poses[opts.start]!;
  const cur = { az: pose0.az, el: pose0.el, dist: pose0.dist, tx: pose0.ziel[0], ty: pose0.ziel[1], tz: pose0.ziel[2] };
  const soll = { ...cur };
  let ansicht = opts.start;
  let bewegt = false;
  let ziehen = false;
  const setBewegt = (b: boolean) => { if (b !== bewegt) { bewegt = b; opts.onBewegt(b); } };

  const zuPose = (id: string) => {
    const p = opts.poses[id];
    if (!p) return;
    ansicht = id;
    Object.assign(soll, { az: p.az, el: p.el, dist: p.dist, tx: p.ziel[0], ty: p.ziel[1], tz: p.ziel[2] });
    // kürzester Weg um die senkrechte Achse
    soll.az = cur.az + ((((p.az - cur.az) % 360) + 540) % 360 - 180);
  };

  const [zMin, zMax] = opts.zoom ?? [0.18, 1.3];
  const pointers = new Map<number, { x: number; y: number }>();
  let tippStart: { x: number; y: number; weg: number } | null = null;
  let pinch = 0;
  const abstand = () => { const [a, b] = [...pointers.values()]; return Math.hypot(a!.x - b!.x, a!.y - b!.y); };
  const onDown = (e: PointerEvent) => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    tippStart = pointers.size === 1 ? { x: e.clientX, y: e.clientY, weg: 0 } : null;
    if (pointers.size === 2) pinch = abstand();
    ziehen = true;
  };
  const onMove = (e: PointerEvent) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (tippStart) tippStart.weg = Math.max(tippStart.weg, Math.hypot(e.clientX - tippStart.x, e.clientY - tippStart.y));
    if (pointers.size === 1) {
      if (Math.abs(dx) + Math.abs(dy) < 1) return;
      soll.az -= dx * 0.4; soll.el = grenze(soll.el + dy * 0.4, -85, 85);
      cur.az = soll.az; cur.el = soll.el;
      setBewegt(true);
    } else if (pointers.size === 2) {
      const d = abstand();
      if (pinch > 0 && d > 0) { soll.dist = grenze(soll.dist * (pinch / d), zMin, zMax); cur.dist = soll.dist; setBewegt(true); }
      pinch = d;
    }
  };
  const onUp = (e: PointerEvent) => {
    if (e.type === "pointerup" && tippStart && tippStart.weg < 6 && pointers.size === 1 && opts.onTippen) {
      const r = canvas.getBoundingClientRect();
      opts.onTippen(((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1));
    }
    tippStart = null;
    pointers.delete(e.pointerId);
    pinch = pointers.size === 2 ? abstand() : 0;
    if (pointers.size === 0) ziehen = false;
  };
  // Mausrad scrollt die Seite; gezoomt wird nur mit Strg/Cmd (Trackpad-Pinch meldet sich ebenfalls als Rad mit Strg). Sonst kurz ein Hinweis.
  let hinweis: HTMLElement | null = null;
  let hinweisTimer = 0;
  const zeigeHinweis = () => {
    if (!hinweis) {
      hinweis = document.createElement("div");
      hinweis.className = "sim-radhinweis";
      hinweis.setAttribute("aria-hidden", "true");
      hinweis.textContent = "Zum Zoomen halte Strg (am Mac ⌘) gedrückt und drehe das Mausrad. Du kannst auch + und − benutzen.";
      host.appendChild(hinweis);
    }
    hinweis.classList.add("sichtbar");
    window.clearTimeout(hinweisTimer);
    hinweisTimer = window.setTimeout(() => hinweis?.classList.remove("sichtbar"), 1800);
  };
  const onWheel = (e: WheelEvent) => {
    if (!(e.ctrlKey || e.metaKey)) { zeigeHinweis(); return; }
    e.preventDefault();
    soll.dist = grenze(soll.dist * Math.exp(grenze(e.deltaY, -30, 30) * 0.01), zMin, zMax);
    setBewegt(true);
  };
  const onKey = (e: KeyboardEvent) => {
    const k = e.key;
    if (k === "ArrowLeft") soll.az -= 6;
    else if (k === "ArrowRight") soll.az += 6;
    else if (k === "ArrowUp") soll.el = grenze(soll.el + 5, -85, 85);
    else if (k === "ArrowDown") soll.el = grenze(soll.el - 5, -85, 85);
    else if (k === "+" || k === "=") soll.dist = grenze(soll.dist / 1.1, zMin, zMax);
    else if (k === "-") soll.dist = grenze(soll.dist * 1.1, zMin, zMax);
    else if (k === "Escape" || k === "0") { zuPose(ansicht); setBewegt(false); return; }
    else return;
    e.preventDefault();
    setBewegt(true);
  };
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);
  canvas.addEventListener("wheel", onWheel, { passive: false });
  canvas.addEventListener("keydown", onKey);

  // ---- Größe: schmale Zeichenflächen rücken weiter weg, damit der Aufbau immer ganz zu sehen ist
  let aspekt = 1;
  const groesse = () => {
    const w = Math.max(1, host.clientWidth), h = Math.max(1, host.clientHeight);
    renderer.setSize(w, h, false);
    aspekt = w / h;
    camera.aspect = aspekt;
    camera.updateProjectionMatrix();
    // setSize leert die Zeichenfläche: sofort neu zeichnen, sonst bleibt sie bis zum nächsten Bild schwarz
    if (bereit) bild(0, 0);
  };
  let bereit = false;

  // ---- Leistungsanzeige (nur mit ?perf=1 oder opts.perf): Zeile im Bild, Werte auch über perfStand() und window.__sim3d
  const perfAn = opts.perf === true || perfAngefragt();
  const PERF_N = 90;
  const bildzeiten = new Float32Array(PERF_N);
  const zeichenzeiten = new Float32Array(PERF_N);
  let perfIndex = 0, perfAnzahl = 0, perfZaehler = 0;
  let perfZeile: HTMLElement | null = null;
  let letzterStand: PerfStand | null = null;
  if (perfAn) {
    perfZeile = document.createElement("div");
    perfZeile.className = "sim-perf";
    perfZeile.setAttribute("aria-hidden", "true");
    perfZeile.style.cssText = "position:absolute;left:6px;top:6px;z-index:20;padding:3px 7px;border-radius:4px;background:rgba(0,0,0,.72);color:#9fffa8;font:11px/1.35 ui-monospace,Menlo,monospace;pointer-events:none;white-space:pre";
    if (getComputedStyle(host).position === "static") host.style.position = "relative";
    host.appendChild(perfZeile);
    const w = window as unknown as { __sim3d?: { entsorgt: unknown[]; live?: () => PerfStand | null } };
    (w.__sim3d ??= { entsorgt: [] }).live = () => letzterStand;
  }
  const perfMessen = (dt: number, zeichnenMs: number) => {
    if (dt <= 0) return;
    bildzeiten[perfIndex] = dt * 1000; zeichenzeiten[perfIndex] = zeichnenMs;
    perfIndex = (perfIndex + 1) % PERF_N; perfAnzahl = Math.min(PERF_N, perfAnzahl + 1);
    let sum = 0, max = 0, zs = 0;
    for (let i = 0; i < perfAnzahl; i++) { sum += bildzeiten[i]!; max = Math.max(max, bildzeiten[i]!); zs += zeichenzeiten[i]!; }
    const info = renderer.info;
    letzterStand = {
      aufrufe: info.render.calls, dreiecke: info.render.triangles, geometrien: info.memory.geometries, texturen: info.memory.textures,
      programme: info.programs?.length ?? 0, bildMs: sum / perfAnzahl, maxMs: max, zeichnenMs: zs / perfAnzahl, bilder: perfAnzahl,
    };
    if (perfZeile && ++perfZaehler % 15 === 0) {
      const p = letzterStand;
      perfZeile.textContent = `Aufrufe ${p.aufrufe}  Dreiecke ${p.dreiecke}\nGeometrien ${p.geometrien}  Texturen ${p.texturen}  Programme ${p.programme}\nBild ${p.bildMs.toFixed(1)} ms (Ø ${p.bilder})  max ${p.maxMs.toFixed(1)} ms  Zeichnen ${p.zeichnenMs.toFixed(2)} ms`;
    }
  };

  // ---- Lauf: Pause im Hintergrund und außerhalb des Bildschirms
  let sichtbar = true;
  let raf = 0;
  let letzte = 0;
  let leicht = false;
  let summe = 0, anzahl = 0;
  let tot = false;
  const laeuft = () => sichtbar && !document.hidden && !tot;
  let lastZeichnen = 0;

  /** ein Bild: Kamera setzen, Szene zeichnen (auch ohne Physikschritt, z. B. nach Größenänderung) */
  const bild = (alpha: number, dt: number) => {
    // Kamera
    if (!ziehen) {
      const k = 1 - Math.exp(-dt * 9);
      cur.az += (soll.az - cur.az) * k; cur.el += (soll.el - cur.el) * k; cur.dist += (soll.dist - cur.dist) * k;
      cur.tx += (soll.tx - cur.tx) * k; cur.ty += (soll.ty - cur.ty) * k; cur.tz += (soll.tz - cur.tz) * k;
    }
    const sp = host.clientWidth < 500 ? (opts.poses[ansicht] ?? pose0) : null;
    const t = Math.min(1, Math.max(0, (aspekt - 0.6) / 0.4));
    const schmal = (sp?.schmal ?? 1) + ((sp?.schmalQuer ?? sp?.schmal ?? 1) - (sp?.schmal ?? 1)) * t;
    const d = cur.dist * Math.max(1, 1.05 / aspekt) * schmal;
    const a = (cur.az + (sp?.schmalAz ?? 0)) * RAD, e = cur.el * RAD;
    camera.position.set(cur.tx + d * Math.sin(a) * Math.cos(e), cur.ty + d * Math.sin(e), cur.tz + d * Math.cos(a) * Math.cos(e));
    camera.lookAt(cur.tx, cur.ty, cur.tz);
    for (const f of zeichner) f(alpha, dt);
    // Schilder nur für dieses Bild anpassen und danach zurücksetzen (die Szenen setzen Maß und Sichtbarkeit selbst):
    // herangezoomt wachsen sie nicht mit (Faktor = Abstand : Abstand der Start-Pose, höchstens 1), bei „Beschriftung aus“ fehlen alle außer den Messhilfen
    schilder.length = 0;
    scene.traverse(sammle);
    const bezug = (opts.poses[ansicht] ?? pose0).dist;
    const fk = Math.min(1, cur.dist / bezug);
    const an = schilderAn();
    const vorher = schilder.map((o) => ({ v: o.visible, x: o.scale.x, y: o.scale.y, z: o.scale.z, cy: (o as Sprite).center.y }));
    const hell = scene.background === grund && 0.2126 * grund.r + 0.7152 * grund.g + 0.0722 * grund.b > 0.4 ? 1 : 0;
    for (const o of schilder) {
      const i = o.userData.schild as SchildInfo;
      if (i.hell) i.hell.value = hell;
      if (fk < 1) o.scale.set(o.scale.x * fk, o.scale.y * fk, o.scale.z);
      // „Beschriftung aus“ blendet alle Schilder aus, auch Messhilfen (cm-Marken): wer misst, schaltet sie wieder ein
      if (!an) o.visible = false;
    }
    if (an) ordneSchilder();
    const t0 = perfAn ? performance.now() : 0;
    renderer.render(scene, camera);
    if (perfAn) lastZeichnen = performance.now() - t0;
    schilder.forEach((o, i) => { const w = vorher[i]!; o.visible = w.v; o.scale.set(w.x, w.y, w.z); (o as Sprite).center.y = w.cy; });
  };

  /** Wort-Schilder auf lesbare Größe bringen und überlappende nach oben schieben (nur für das gerade gezeichnete Bild) */
  const lage = new Vector3();
  const ordneSchilder = () => {
    const w = host.clientWidth, h = host.clientHeight;
    scene.updateMatrixWorld();
    camera.updateMatrixWorld();
    const jeMeter = h / (2 * Math.tan((camera.fov * RAD) / 2));
    const gesetzt: { l: number; r: number; o: number; u: number }[] = [];
    const platten = schilder.filter((o) => (o.userData.schild as SchildInfo).zu);
    for (const o of schilder as Sprite[]) {
      if (!(o.userData.schild as SchildInfo).wort || !sichtbarImBaum(o)) continue;
      o.getWorldPosition(lage).applyMatrix4(camera.matrixWorldInverse);
      const tiefe = -lage.z;
      if (tiefe <= camera.near) continue;
      const px = jeMeter / tiefe;
      const schrift = (o.scale.y * px) / SCHILD_ZEILE;
      const k = schrift > 0 ? Math.min(2.5, Math.min(SCHILD_MAX_PX, Math.max(SCHILD_MIN_PX, schrift)) / schrift) : 1;
      const mit = platten.filter((p) => (p.userData.schild as SchildInfo).zu === o) as Sprite[];
      for (const s of [o, ...mit]) s.scale.set(s.scale.x * k, s.scale.y * k, s.scale.z);
      lage.applyMatrix4(camera.projectionMatrix);
      const x = (lage.x * 0.5 + 0.5) * w, y = (0.5 - lage.y * 0.5) * h;
      const b = o.scale.x * px, hoch = o.scale.y * px;
      // sichtbare Schrift ist niedriger als die Leinwand
      const rect = { l: x - b * o.center.x, r: x + b * (1 - o.center.x), o: y - hoch * 0.36, u: y + hoch * 0.36 };
      let schub = 0;
      for (let i = 0; i < 6; i++) {
        const t = gesetzt.find((g) => g.l < rect.r && g.r > rect.l && g.o < rect.u - schub && g.u > rect.o - schub);
        if (!t) break;
        schub = rect.u - t.o + 1;
      }
      // nicht über den oberen Rand hinaus
      if (rect.o - schub < 2) schub = rect.o - 2;
      gesetzt.push({ l: rect.l, r: rect.r, o: rect.o - schub, u: rect.u - schub });
      if (schub) for (const s of [o, ...mit]) s.center.y -= schub / (s.scale.y * px);
    }
  };

  const frame = (jetzt: number) => {
    // Die Schleife läuft immer weiter (der Browser hält sie in verdeckten Tabs von selbst an). Wer sie bei „unsichtbar“ stoppt,
    // verliert bei verpassten Ereignissen (Layout, Schriften, Tab-Wechsel) das erste Bild.
    if (tot) return;
    raf = requestAnimationFrame(frame);
    if (!laeuft()) { letzte = 0; zeit.zuruecksetzen(); return; }
    const dt = letzte ? Math.min(0.1, (jetzt - letzte) / 1000) : 0;
    letzte = jetzt;
    const alpha = zeit.vor(dt, (s) => { for (const f of schritte) f(s); });
    bild(alpha, dt);
    if (perfAn) perfMessen(dt, lastZeichnen);
    // schwaches Gerät: nach 90 langsamen Bildern auf Pixeldichte 1
    if (dt > 0) {
      summe += dt; anzahl++;
      if (anzahl >= 90) {
        if (summe / anzahl > 0.03 && pixelRatio > 1) { pixelRatio = 1; renderer.setPixelRatio(1); groesse(); leicht = true; }
        summe = 0; anzahl = 0;
      }
    }
  };
  const start = () => { if (!raf && !tot) raf = requestAnimationFrame(frame); };
  const pause = () => { if (raf) cancelAnimationFrame(raf); raf = 0; letzte = 0; zeit.zuruecksetzen(); };
  const onSicht = () => { letzte = 0; start(); };
  const io = new IntersectionObserver((eintraege) => { sichtbar = eintraege.some((x) => x.isIntersecting); onSicht(); });
  io.observe(host);
  document.addEventListener("visibilitychange", onSicht);
  // Kontextverlust: anhalten und Wiederherstellung erlauben; kommt der Kontext zurück, läuft die Szene weiter (three.js baut seinen Zustand selbst neu auf).
  // Geht er innerhalb kurzer Zeit zu oft verloren, bleibt die Ansicht aus (sonst Endlosschleife aus Verlust und Wiederherstellung)
  const verluste: number[] = [];
  let entsorgt = false;
  const onLost = (e: Event) => {
    const jetzt = performance.now();
    verluste.push(jetzt);
    while (verluste.length && jetzt - verluste[0]! > 20000) verluste.shift();
    if (verluste.length <= 3) e.preventDefault();
    tot = true; pause(); opts.onVerloren(true);
  };
  const onRestored = () => {
    if (entsorgt || verluste.length > 3) return;
    tot = false; groesse(); start(); opts.onVerloren(false);
  };
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);
  // Schriften (Beschriftungen, MathLive) laden nach: Größe neu lesen und sofort zeichnen
  const onSchrift = () => groesse();
  document.fonts?.addEventListener?.("loadingdone", onSchrift);
  void document.fonts?.ready.then(onSchrift);
  bereit = true;
  groesse();
  const beobachter = new ResizeObserver(groesse);
  beobachter.observe(host);
  start();

  const buehne: Buehne = {
    scene, camera, renderer,
    get leicht() { return leicht; },
    setAnsicht(id) { zuPose(id); setBewegt(false); },
    setzePosen(poses, id) { opts.poses = poses; zuPose(poses[id] ? id : Object.keys(poses)[0]!); setBewegt(false); },
    zuruecksetzen() { zuPose(ansicht); setBewegt(false); },
    beiSchritt(fn) { schritte.push(fn); },
    beiZeichnen(fn) { zeichner.push(fn); },
    hintergrund(farbe) { grund.setHex(farbe); },
    setRaum(bild, helligkeit = 1) { scene.background = bild ?? grund; scene.backgroundIntensity = bild ? helligkeit : 1; },
    setSchatten(an) {
      schatten = an;
      renderer.shadowMap.enabled = an;
      renderer.shadowMap.type = PCFShadowMap;
      renderer.toneMapping = an ? NeutralToneMapping : NoToneMapping;
    },
    beiEntsorgen(fn) { aufraeumer.push(fn); },
    perfStand() { return perfAn ? letzterStand : null; },
    dispose() {
      if (entsorgt) return;
      if (lebende.get(host) === buehne) lebende.delete(host);
      tot = true; entsorgt = true; pause();
      io.disconnect(); beobachter.disconnect();
      document.removeEventListener("visibilitychange", onSicht);
      document.fonts?.removeEventListener?.("loadingdone", onSchrift);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("wheel", onWheel);
      canvas.removeEventListener("keydown", onKey);
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      // Aufräumer der Szene (Umgebungskarte, Bausatz) zuerst, dann alles, was noch an der Szene hängt
      for (const fn of aufraeumer.splice(0)) { try { fn(); } catch { /* weiter aufräumen */ } }
      entsorgeBaum(scene);
      const hg = scene.background as Texture | Color | null;
      if (hg && (hg as Texture).isTexture) (hg as Texture).dispose();
      if (scene.environment) { scene.environment.dispose(); scene.environment = null; }
      perfZeile?.remove();
      if (perfAn) {
        // Speicherprobe: nach dem Entsorgen sollten keine Geometrien und Texturen übrig sein
        const w = window as unknown as { __sim3d?: { entsorgt: { label: string; geometrien: number; texturen: number }[] } };
        (w.__sim3d ??= { entsorgt: [] }).entsorgt.push({ label: opts.label, geometrien: renderer.info.memory.geometries, texturen: renderer.info.memory.textures });
      }
      renderer.dispose();
      // Kontext sofort freigeben: Safari hält sonst bis zur Speicherbereinigung alte Kontexte und verwirft bei zu vielen den ältesten
      try { renderer.forceContextLoss(); } catch { /* Kontext ist schon weg */ }
      window.clearTimeout(hinweisTimer);
      hinweis?.remove();
      canvas.remove();
    },
  };
  lebende.set(host, buehne);
  return buehne;
}
