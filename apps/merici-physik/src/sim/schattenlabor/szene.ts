// Bühne des Schattenlabors (three.js): feste Kamera, Lampen mit echtem Schattenwurf, Griffe direkt mit dem Finger, Etappen und Erfolg. Wird erst beim
// Öffnen geladen. Was auf der Bühne steht, bestimmt aufbau.ts; ob es passt, prüft level.ts mit der Geometrie aus physik.ts.
import {
  ACESFilmicToneMapping, AdditiveBlending, Color, CylinderGeometry, DirectionalLight, FramebufferTexture, Group, HemisphereLight, Mesh, MeshBasicMaterial, OrthographicCamera, PCFShadowMap, PerspectiveCamera, Plane, PlaneGeometry, PointLight, Raycaster, Scene, ShaderMaterial, SpotLight, Vector2, Vector3, WebGLRenderer,
} from "three";
import { entsorgeBaum } from "../ui/buehne";
import { umgebung } from "../ui/material";
import { baueLabor, baueLevel, RING_START, v3, type Aufbau, type LaborWahl, type Lampe } from "./aufbau";
import { achsen, laborGriffe, passt, startWerte, type Etappe, type Griff, type SchattenLevel, type Werte } from "./level";
import { grenze, winkelDiff } from "./physik";

export interface Pfeil { id: string; art: Griff["art"]; x: number; y: number; winkel: number }
export interface TheaterOpts {
  /** neue Stellung der Griffe (für die Regler der Tastatur) */
  onWerte: (w: Werte) => void;
  /** Lage der Griffe im Bild in px (für die Pfeile), solange das Kind noch nichts angefasst hat */
  onGriffe: (lage: Pfeil[] | null) => void;
  /** nächste Etappe des Levels */
  onEtappe: (nr: number) => void;
  onGeschafft: () => void;
  /** welche Lampen gerade an sind (nur Level mit Schaltern) */
  onLampen: (an: readonly boolean[]) => void;
  /** Probe mit falscher Vorhersage: Das Licht ist an, bis das Kind weiterzieht */
  onProbe: (an: boolean) => void;
  /** Kamera steht nicht mehr am üblichen Platz */
  onKamera: (verstellt: boolean) => void;
  onVerloren: () => void;
}
export interface Theater {
  ladeLevel(level: SchattenLevel): void;
  /** freies Labor; behält die Stellung, wo es die Griffe noch gibt */
  ladeLabor(wahl: LaborWahl): void;
  setze(key: string, wert: number): void;
  /** Lampe an- oder ausschalten */
  schalte(nr: number): void;
  /** Vorhersage prüfen: Licht an */
  pruefe(): void;
  /** Kamera auf eine Richtung stellen (Grad: seitlich, Höhe); ohne Angabe zurück an den üblichen Platz */
  schaue(richtung?: readonly [number, number]): void;
  dispose(): void;
}

const SCHRAEG = new Vector3(0.44, 0.36, 1);
/** Rahmen des Nebenbilds in px; die Seite zeichnet den Rand darum (schattenlabor.css) */
export const nebenbildLage = (breite: number, hoehe: number) => ({ links: 18, oben: breite < 860 ? 214 : 84, groesse: Math.round(Math.min(230, breite * 0.24, hoehe * 0.3)) });

/** So viele Lampen mit Schatten rechnet die Grafik auf einmal; mehr werden in Gruppen gezeichnet und die Bilder gemittelt */
const GRUPPE = 8;

export function baueTheater(host: HTMLElement, opts: TheaterOpts): Theater {
  const renderer = new WebGLRenderer({ antialias: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.autoClear = false;
  const canvas = renderer.domElement;
  canvas.style.touchAction = "none";
  canvas.setAttribute("role", "img");
  host.appendChild(canvas);

  const scene = new Scene();
  scene.background = new Color(0x0b0d1f);
  const aufraeumen: (() => void)[] = [];
  umgebung({ scene, renderer, beiEntsorgen: (f) => { aufraeumen.push(f); } }, { staerke: 0.3 });
  const himmel = new HemisphereLight(0xb9c4ff, 0x3a2c22, 0.42), vorn = new DirectionalLight(0xaebcff, 0.35);
  vorn.position.set(5, 8, 12);
  scene.add(himmel, vorn);
  const strahlMat = new MeshBasicMaterial({ color: 0xffc94d, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, toneMapped: false });
  const strahlGeo = new CylinderGeometry(0.028, 0.028, 1, 8);

  // Mitteln der Gruppen: Das bisherige Bild liegt als Textur über dem neuen
  const mittel = new ShaderMaterial({
    uniforms: { bild: { value: null }, anteil: { value: 0 } }, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: "varying vec2 u; void main() { u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: "uniform sampler2D bild; uniform float anteil; varying vec2 u; void main() { gl_FragColor = vec4(texture2D(bild, u).rgb, anteil); }",
  });
  const mittelBild = new Scene(), mittelKamera = new OrthographicCamera(-1, 1, 1, -1, 0, 1), mittelFlaeche = new Mesh(new PlaneGeometry(2, 2), mittel);
  mittelFlaeche.frustumCulled = false; mittelBild.add(mittelFlaeche);
  let puffer: FramebufferTexture | null = null, gruppen = 1, neuZeichnen = true;

  let welt = new Group(), A!: Aufbau, griffe: Griff[] = [], etappen: Etappe[] = [], w: Werte = {}, lichter: (SpotLight | PointLight)[] = [], strahlen: Mesh<CylinderGeometry, MeshBasicMaterial>[] = [];
  let angefasst = false, fertig = false, schaltbar = false, vorhersage = false, probe = false, probeSeit = 0, an: boolean[] = [], fertigSeit = 0, passtSeit = 0, stufe = 0;
  const camera = new PerspectiveCamera(32, 1, 0.1, 120);
  const BLICK = new Vector3(0.1, 2.75, 1.4);
  let breite = 1, hoehe = 1;
  const p = new Vector3();
  const erwacht = () => (etappen.length ? grenze((fertigSeit - 0.6) / 0.7, 0, 1) : 0);
  /** wie weit das Licht an ist: nach dem Erfolg oder bei der Probe */
  const licht = () => (probe ? grenze(probeSeit / 0.5, 0, 1) : erwacht());
  const stelleProbe = (neu: boolean) => { if (neu !== probe) { probe = neu; probeSeit = 0; opts.onProbe(neu); } };
  const pruefe = () => { if (!vorhersage || fertig) return; if (passt(etappen[stufe]!, w)) { stelleProbe(false); fertig = true; zug = null; canvas.style.cursor = "grab"; } else stelleProbe(true); };

  // ---- Kamera: um die Bühne herum, der Ausschnitt passt sich von selbst an
  let kamera: { seite: number; hoch: number } | null = null, kameraZiel: { seite: number; hoch: number } | null = null, zurueck = false;
  const ueblich = () => { const r = (A.richtung ?? SCHRAEG).clone().normalize(); return { seite: (Math.atan2(r.x, r.z) * 180) / Math.PI, hoch: (Math.asin(r.y) * 180) / Math.PI }; };
  const blickrichtung = () => {
    if (!kamera) return (A.richtung ?? SCHRAEG).clone().normalize();
    const s = (kamera.seite * Math.PI) / 180, h = (kamera.hoch * Math.PI) / 180;
    return new Vector3(Math.sin(s) * Math.cos(h), Math.sin(h), Math.cos(s) * Math.cos(h));
  };
  const umsehen = () => !!A.lampen && !A.nebenbild;
  const schaue = (r?: readonly [number, number]) => { if (!umsehen()) return; kamera ??= ueblich(); zurueck = !r; kameraZiel = r ? { seite: r[0], hoch: r[1] } : ueblich(); opts.onKamera(!!r); };

  const passeAn = () => {
    breite = Math.max(1, host.clientWidth); hoehe = Math.max(1, host.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, A?.viele ? 1.5 : 2));
    renderer.setSize(breite, hoehe);
    neuZeichnen = true;
    if (A) rahme();
  };
  const rahme = () => {
    neuZeichnen = true;
    camera.aspect = breite / hoehe;
    camera.updateProjectionMatrix();
    // so nah wie möglich, aber alles Wichtige im Bild; oben bleibt Platz für den Auftrag
    const oben = 1 - (2 * Math.min(breite < 860 ? 200 : 126, hoehe * 0.2)) / hoehe, unten = etappen.length ? -0.95 : (2 * 96) / hoehe - 1; // im Labor Platz für die Leiste
    // was überallhin geschoben werden kann, bleibt aus jeder Richtung im Bild
    const rahmen = A.bisBildrand && angefasst ? [...A.rahmen, ...griffe.map((g) => A.griff(g.id, w)).flatMap((q) => [q, new Vector3(q.x, 0, q.z)])] : A.rahmen;
    const richtung = blickrichtung(), blick = A.blick ?? BLICK;
    const versatz = new Vector3(), seitlich = new Vector3(), hoch = new Vector3();
    for (let d = 9; d < 90; d *= kamera ? 1.004 : 1.02) {
      let gut = false;
      // Ausschnitt mittig rücken (parallel verschieben, die Blickrichtung bleibt)
      for (let i = 0; i < 4 && !gut; i++) {
        camera.position.copy(blick).add(versatz).addScaledVector(richtung, d);
        camera.lookAt(p.copy(blick).add(versatz));
        camera.updateMatrixWorld();
        // zu nah: Ein Punkt läge neben oder hinter der Kamera
        if (rahmen.some((r) => p.copy(r).applyMatrix4(camera.matrixWorldInverse).z > -3)) { versatz.set(0, 0, 0); break; }
        const q = rahmen.map((r) => r.clone().project(camera)), xs = q.map((r) => r.x), ys = q.map((r) => r.y);
        const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
        gut = x0 > -0.97 && x1 < 0.97 && y0 > unten && y1 < oben;
        const halb = d * Math.tan((camera.fov * Math.PI) / 360);
        camera.matrixWorld.extractBasis(seitlich, hoch, p);
        versatz.addScaledVector(seitlich, ((x0 + x1) / 2) * halb * camera.aspect).addScaledVector(hoch, ((y0 + y1 - oben - unten) / 2) * halb);
      }
      if (gut) break;
    }
    if (!angefasst) meldeGriffe();
  };
  const imBild = (q: Vector3) => { p.copy(q).project(camera); return { x: ((p.x + 1) / 2) * breite, y: ((1 - p.y) / 2) * hoehe }; };
  const meldeGriffe = () => opts.onGriffe(griffe.map((g) => {
    const a = imBild(A.griff(g.id, w)), x = g.achsen[0]!;
    if (g.art !== "quer" && g.art !== "tief") return { id: g.id, art: g.art, ...a, winkel: 0 };
    const schritt = (x.max - x.min) / 10, b = imBild(A.griff(g.id, { ...w, [x.key]: w[x.key]! + schritt })), c = imBild(A.griff(g.id, { ...w, [x.key]: w[x.key]! - schritt }));
    return { id: g.id, art: g.art, ...a, winkel: (Math.atan2(b.y - c.y, b.x - c.x) * 180) / Math.PI };
  }));

  const farbmat = new Map<number, MeshBasicMaterial>();
  const farbig = (f: number) => { let m = farbmat.get(f); if (!m) { m = new MeshBasicMaterial({ color: f, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }); farbmat.set(f, m); } return m; };
  const zeigeStrahlen = () => {
    const liste = A.strahlenImmer || fertigSeit >= 0.6 ? A.strahlen(w) : [];
    while (strahlen.length < liste.length) { const m = new Mesh(strahlGeo, strahlMat); strahlen.push(m); scene.add(m); }
    strahlen.forEach((m, i) => {
      const s = liste[i];
      m.visible = !!s;
      if (!s) return;
      m.material = s.farbe === undefined ? strahlMat : farbig(s.farbe);
      m.position.copy(s.von).lerp(s.nach, 0.5);
      m.scale.y = s.von.distanceTo(s.nach);
      m.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), s.nach.clone().sub(s.von).normalize());
    });
  };
  const beleuchte = () => {
    const auf = licht(), raum = A.raum?.(auf) ?? 1;
    himmel.intensity = 0.42 * raum; vorn.intensity = 0.35 * raum; scene.environmentIntensity = 0.3 * Math.min(1, raum);
    neuZeichnen = true;
    if (A.viele) {
      // reihum auf die Gruppen verteilt, damit jede fast dasselbe Bild ergibt
      const l = A.lampen!(w, auf);
      gruppen = Math.max(1, l.length / GRUPPE);
      lichter.forEach((s) => { s.position.copy(v3(l[0]!.pos)); s.intensity = 0; });
      l.forEach((x, i) => { const s = lichter[(i % gruppen) * GRUPPE + Math.floor(i / gruppen)]!; s.position.copy(v3(x.pos)); s.intensity = 260 * (x.staerke ?? 1) * gruppen; });
      return;
    }
    A.lampen?.(w, auf).forEach((l, i) => { const s = lichter[i]!; s.position.copy(v3(l.pos)); s.intensity = an[i] === false ? 0 : 260 * (l.staerke ?? 1); });
  };
  const wende = () => { A.stelle(w); beleuchte(); zeigeStrahlen(); renderer.shadowMap.needsUpdate = true; };

  const lade = (baue: (welt: Group) => Aufbau, neueGriffe: Griff[], neueEtappen: Etappe[], start: Werte, label: string) => {
    entsorgeBaum(welt); scene.remove(welt);
    lichter.forEach((l) => { l.shadow.map?.dispose(); l.dispose(); scene.remove(l); if (l instanceof SpotLight) scene.remove(l.target); });
    zug = null; umschau = null; griffe = neueGriffe; etappen = neueEtappen; w = start; fertig = false; fertigSeit = passtSeit = stufe = 0;
    canvas.setAttribute("aria-label", label);
    welt = new Group();
    A = baue(welt);
    scene.add(welt);
    const lampen: Lampe[] = A.viele ? Array.from({ length: 4 * GRUPPE }, () => A.lampen!(w, 0)[0]!) : A.lampen?.(w, 0) ?? [];
    const karte = lampen.length === 1 && renderer.capabilities.maxTextureSize >= 8192 ? 4096 : A.viele ? 1024 : 2048;
    lichter = lampen.map((l, nr) => {
      if (A.rundum) {
        const p = new PointLight(l.farbe ?? 0xffe2ab, 260, 0, 1.75);
        p.castShadow = true;
        p.shadow.mapSize.setScalar(lampen.length === 1 ? 2048 : 1024); // je Lampe sechs Seiten
        p.shadow.camera.near = 0.4; p.shadow.camera.far = 17;
        p.shadow.bias = -0.002; p.shadow.normalBias = 0.02; p.shadow.radius = 2;
        scene.add(p);
        return p;
      }
      const s = new SpotLight(l.farbe ?? 0xffe2ab, 260, 0, (A.winkel * Math.PI) / 180, 0.25, 1.75);
      s.castShadow = true;
      s.shadow.mapSize.setScalar(A.viele && nr < 4 ? 2048 : karte); // wenige Lampen: Die Ränder sind einzeln zu sehen
      s.shadow.camera.near = A.nah ?? 0.4; s.shadow.camera.far = (A.nah ?? 0) + 30;
      s.shadow.bias = -0.0006; s.shadow.normalBias = 0.01; s.shadow.radius = 2;
      s.target.position.set(0, 2.5, 0);
      scene.add(s, s.target);
      return s;
    });
    stelleProbe(false);
    an = lampen.map(() => true); A.schalte?.(an); opts.onLampen([...an]);
    wende(); passeAn(); opts.onWerte({ ...w });
  };

  const stelleLampen = (neu: boolean[]) => { an = neu; A.schalte?.(an); wende(); opts.onLampen([...an]); };
  const schalte = (nr: number) => { if (schaltbar) stelleLampen(an.map((a, i) => (i === nr ? !a : a))); };
  /** Gelöst wird immer mit allen Lampen: Wer die Figur bewegt, schaltet sie wieder an */
  const alleAn = () => { if (!fertig && an.includes(false)) stelleLampen(an.map(() => true)); };
  const melde = () => { stelleProbe(false); alleAn(); if (!angefasst) { angefasst = true; opts.onGriffe(null); } wende(); opts.onWerte({ ...w }); };
  const istWinkel = (g: Griff) => g.art === "drehen" || g.art === "bahn" || g.art === "frei" || g.art === "ring" || g.art === "kippen";
  const setze = (key: string, wert: number) => {
    if (fertig) return;
    const g = griffe.find((x) => x.achsen.some((a) => a.key === key)), a = g?.achsen.find((x) => x.key === key);
    if (!g || !a) { w[key] = wert; melde(); return; }
    w[key] = grenze(istWinkel(g) ? winkelDiff(wert) : wert, a.min, a.max);
    if (g.art === "flaeche" && A.ziehe) flaeche(g, (() => { const q = A.griff(g.id, w); return [q.x, q.z] as const; })());
    melde();
  };
  /** Griff auf dem Boden: Hindernisse beachten und im Feld bleiben */
  const flaeche = (g: Griff, [x, z]: readonly [number, number]) => {
    if (A.bisBildrand) {
      const y = A.griff(g.id, w).y, o = imBild(new Vector3(x, y, z)), b = aufBoden(grenze(o.x, 44, breite - 44), Math.min(o.y, hoehe - (etappen.length ? 84 : 130)), y);
      if (b) { x = b.x; z = b.z; }
    }
    const neu = A.ziehe!(g.id, x, z, w);
    for (const a of g.achsen) neu[a.key] = grenze(neu[a.key]!, a.min, a.max);
    w = { ...w, ...neu };
  };

  // ---- Anfassen: Der nächste Griff folgt dem Finger, man muss ihn nicht genau treffen
  let zug: { zeiger: number; id: string; dx: number; dy: number; x: number; y: number } | null = null, umschau: { zeiger: number; x: number; y: number } | null = null;
  /** So weit um den Griff herum fasst der Finger noch den Gegenstand; weiter weg dreht er die Kamera */
  const griffweite = (g: Griff) => {
    const q = A.griff(g.id, w), px = hoehe / (2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.distanceTo(q));
    const weite = g.art === "frei" ? 2 : g.art === "drehen" ? 2.6 : g.art === "ring" || g.art === "kippen" ? 0.4 : 1.3;
    return Math.max(weite < 1 ? 44 : 100, weite * px);
  };
  const strahler = new Raycaster(), ebene = new Plane(new Vector3(0, 1, 0), 0), auge = new Vector2();
  const aufBoden = (x: number, y: number, h: number): Vector3 | null => { ebene.constant = -h; strahler.setFromCamera(auge.set((x / breite) * 2 - 1, 1 - (y / hoehe) * 2), camera); return strahler.ray.intersectPlane(ebene, new Vector3()); };
  const stelle = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const ab = (e: PointerEvent) => {
    if (zug || umschau || e.button !== 0) return;
    const q = stelle(e);
    if (schaltbar) {
      // Antippen schaltet die Lampe, wenn sie näher liegt als jeder Griff
      const weit = (v: Vector3) => { const o = imBild(v); return Math.hypot(o.x - q.x, o.y - q.y); };
      const nah = lichter.map((l, i) => ({ i, d: weit(l.position) })).sort((a, b) => a.d - b.d)[0];
      if (nah && nah.d < 48 && griffe.every((g) => weit(A.griff(g.id, w)) > nah.d)) { schalte(nah.i); return; }
    }
    const nah = fertig ? undefined : griffe.map((g) => { const o = imBild(A.griff(g.id, w)); return { g, o, d: Math.hypot(o.x - q.x, o.y - q.y) / (umsehen() ? griffweite(g) : 1) }; }).sort((a, b) => a.d - b.d)[0]!;
    if (umsehen() && (!nah || nah.d > 1)) {
      kamera ??= ueblich(); kameraZiel = null;
      umschau = { zeiger: e.pointerId, x: q.x, y: q.y };
      canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor = "move";
      return;
    }
    if (!nah) return;
    const { g, o } = nah;
    zug = { zeiger: e.pointerId, id: g.id, dx: o.x - q.x, dy: o.y - q.y, x: q.x, y: q.y };
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor = "grabbing";
  };
  const bewege = (e: PointerEvent) => {
    if (umschau?.zeiger === e.pointerId) {
      const q = stelle(e);
      kamera = { seite: grenze(kamera!.seite - 0.22 * (q.x - umschau.x), -70, 70), hoch: grenze(kamera!.hoch + 0.18 * (q.y - umschau.y), 4, 82) };
      umschau.x = q.x; umschau.y = q.y;
      rahme(); opts.onKamera(true);
      return;
    }
    if (!zug || e.pointerId !== zug.zeiger || fertig) return;
    const q = stelle(e), g = griffe.find((x) => x.id === zug!.id)!, a = g.achsen[0]!;
    if (g.art === "drehen") {
      // vorne am Teller: ein Zug über drei Viertel der kürzeren Seite dreht einmal halb herum
      w[a.key] = winkelDiff(w[a.key]! + ((q.x - zug.x) * 240) / Math.min(breite, hoehe));
      zug.x = q.x;
      melde();
      return;
    }
    if (g.art === "frei" || g.art === "kippen") {
      // seitlich drehen, senkrecht kippen: Die Vorderseite folgt dem Finger
      const k = g.achsen[g.achsen.length - 1]!, grad = 240 / Math.min(breite, hoehe);
      if (g.art === "frei") w[a.key] = winkelDiff(w[a.key]! + (q.x - zug.x) * grad);
      w[k.key] = grenze(w[k.key]! + (q.y - zug.y) * grad, k.min, k.max);
      zug.x = q.x; zug.y = q.y;
      melde();
      return;
    }
    if (g.art === "ring") {
      const b = aufBoden(q.x + zug.dx, q.y + zug.dy, A.griff(g.id, w).y);
      if (!b) return;
      w[a.key] = winkelDiff(RING_START - (Math.atan2(b.z - w.dingZ!, b.x - w.dingX!) * 180) / Math.PI);
      melde();
      return;
    }
    const zx = q.x + zug.dx, zy = q.y + zug.dy;
    if (g.art === "flaeche" || g.art === "bahn") {
      const b = aufBoden(zx, zy, A.griff(g.id, w).y);
      if (!b) return;
      if (g.art === "bahn") w = { ...w, ...A.ziehe!(g.id, b.x, b.z, w) }; else flaeche(g, [b.x, b.z]);
      melde();
      return;
    }
    const abstand = (v: number) => { const o = imBild(A.griff(g.id, { ...w, [a.key]: v })); return Math.hypot(o.x - zx, o.y - zy); };
    // nächster Punkt der Schiene: grob abtasten, dann verfeinern
    let bester = a.min, d = Infinity, schritt = (a.max - a.min) / 60;
    for (let v = a.min; v <= a.max + 1e-6; v += schritt) { const x = abstand(v); if (x < d) { d = x; bester = v; } }
    for (let i = 0; i < 7; i++) { schritt /= 2; for (const v of [bester - schritt, bester + schritt]) { const x = abstand(grenze(v, a.min, a.max)); if (x < d) { d = x; bester = grenze(v, a.min, a.max); } } }
    w[a.key] = bester;
    melde();
  };
  const auf = (e: PointerEvent) => { if (umschau?.zeiger === e.pointerId) { umschau = null; canvas.style.cursor = "grab"; } if (zug?.zeiger === e.pointerId) { zug = null; canvas.style.cursor = "grab"; } };
  canvas.style.cursor = "grab";
  canvas.addEventListener("pointerdown", ab);
  canvas.addEventListener("pointermove", bewege);
  canvas.addEventListener("pointerup", auf);
  canvas.addEventListener("pointercancel", auf);
  const verloren = (e: Event) => { e.preventDefault(); opts.onVerloren(); };
  canvas.addEventListener("webglcontextlost", verloren);

  /** nach dem Erfolg sanft in die genaue Lösung */
  const raste = (anteil: number) => {
    const ziel = etappen[stufe]!.loesung;
    for (const g of griffe) if (g.einrasten) for (const a of g.achsen) {
      // bei Winkeln der kürzeste Weg; symmetrische Lösungen (Dose um 180° gedreht, Halbmond links) bleiben, wo sie sind
      const d = istWinkel(g) ? winkelDiff(ziel[a.key]! - w[a.key]!) : ziel[a.key]! - w[a.key]!;
      if (istWinkel(g) && Math.abs(d) > 20) continue;
      w[a.key]! += d * anteil;
    }
    wende();
  };

  /** Nur wenn sich etwas geändert hat: Jede Gruppe rechnet ihre Schatten neu */
  const zeichneGruppen = () => {
    const [b, h] = [canvas.width, canvas.height];
    if (gruppen > 1 && (puffer?.image.width !== b || puffer.image.height !== h)) { puffer?.dispose(); puffer = new FramebufferTexture(b, h); mittel.uniforms.bild!.value = puffer; }
    for (let i = 0; i < gruppen; i++) {
      lichter.forEach((l, k) => { l.visible = Math.floor(k / GRUPPE) === i; });
      renderer.shadowMap.needsUpdate = true;
      renderer.clear();
      renderer.render(scene, camera);
      if (i) { mittel.uniforms.anteil!.value = i / (i + 1); renderer.render(mittelBild, mittelKamera); }
      if (i < gruppen - 1) renderer.copyFramebufferToTexture(puffer!);
    }
  };

  const ruhig = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let bild = 0, zuletzt = performance.now(), t = 0;
  const male = (jetzt: number) => {
    bild = requestAnimationFrame(male);
    if (!A) return;
    const dt = Math.min(0.05, (jetzt - zuletzt) / 1000);
    zuletzt = jetzt;
    if (!ruhig) t += dt;
    if (kameraZiel && kamera) {
      const f = ruhig ? 1 : 1 - Math.exp(-dt * 9), ds = kameraZiel.seite - kamera.seite, dh = kameraZiel.hoch - kamera.hoch;
      if (Math.hypot(ds, dh) < 0.3 || ruhig) { kamera = zurueck ? null : kameraZiel; kameraZiel = null; } else kamera = { seite: kamera.seite + ds * f, hoch: kamera.hoch + dh * f };
      rahme();
    }
    const e = etappen[stufe];
    if (probe) { if (probeSeit < 0.5) { probeSeit += dt; beleuchte(); } }
    else if (e && !fertig && !vorhersage && !an.includes(false)) {
      // kurz warten, damit ein Darüberwischen nicht zählt
      passtSeit = passt(e, w) ? passtSeit + dt : 0;
      if (passtSeit > (zug ? 0.7 : 0.25)) {
        passtSeit = 0;
        if (stufe < etappen.length - 1) { stufe++; opts.onEtappe(stufe); } else { fertig = true; zug = null; canvas.style.cursor = umsehen() ? "grab" : "default"; }
      }
    } else if (fertig) {
      const vorher = fertigSeit;
      fertigSeit += dt;
      if (fertigSeit < 0.6) raste(Math.min(1, dt * 12));
      else if (vorher < 0.6) { raste(1); opts.onWerte({ ...w }); }
      else if (vorher < 1.4) beleuchte();
      if (vorher < 1.7 && fertigSeit >= 1.7) opts.onGeschafft();
    }
    strahlMat.opacity = A.strahlenImmer ? 0.5 : 0.5 * grenze((fertigSeit - 0.8) / 0.6, 0, 1);
    farbmat.forEach((m) => { m.opacity = 1.8 * strahlMat.opacity; });
    if (A.leben({ passung: etappen[stufe]?.passung(w) ?? {}, auf: licht(), t, stufe, w })) renderer.shadowMap.needsUpdate = neuZeichnen = true;
    renderer.setViewport(0, 0, breite, hoehe);
    if (A.viele) { if (neuZeichnen) zeichneGruppen(); neuZeichnen = false; return; }
    renderer.clear();
    renderer.render(scene, camera);
    if (A.nebenbild) {
      const l = nebenbildLage(breite, hoehe), y = hoehe - l.oben - l.groesse;
      A.nebenbild.vorher();
      renderer.setScissorTest(true);
      renderer.setScissor(l.links, y, l.groesse, l.groesse);
      renderer.setViewport(l.links, y, l.groesse, l.groesse);
      renderer.clear();
      renderer.render(scene, A.nebenbild.kamera);
      renderer.setScissorTest(false);
      A.nebenbild.nachher();
    }
  };

  const beobachter = new ResizeObserver(passeAn);
  beobachter.observe(host);
  bild = requestAnimationFrame(male);
  return {
    ladeLevel(level) { angefasst = false; kamera = kameraZiel = null; opts.onKamera(false); schaltbar = !!level.schalter; vorhersage = !!level.probe; lade(baueLevel(level), level.griffe, level.etappen, startWerte(level), `Bühne. ${level.etappen[0]!.auftrag}`); },
    ladeLabor(wahl) {
      schaltbar = vorhersage = false;
      const g = laborGriffe(wahl.lampen, wahl.ding), start = startWerte({ griffe: g });
      const alt = etappen.length ? {} : Object.fromEntries(Object.entries(w).filter(([k]) => achsen({ griffe: g }).some((a) => a.key === k)));
      if (etappen.length) angefasst = false;
      lade(baueLabor(wahl), g, [], { ...start, ...alt }, "Freies Schattenlabor");
    },
    setze,
    schalte,
    pruefe,
    schaue,
    dispose() {
      cancelAnimationFrame(bild);
      beobachter.disconnect();
      canvas.removeEventListener("webglcontextlost", verloren);
      aufraeumen.forEach((f) => f());
      entsorgeBaum(scene);
      puffer?.dispose(); mittel.dispose(); mittelFlaeche.geometry.dispose();
      strahlGeo.dispose(); strahlMat.dispose(); farbmat.forEach((m) => m.dispose());
      lichter.forEach((l) => l.shadow.map?.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
