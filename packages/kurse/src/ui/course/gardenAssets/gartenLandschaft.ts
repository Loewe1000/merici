/**
 * Landschaft rund um die Teiche: Wiese bis zum Bildrand, Steine, Schilf und Blumen am Ufer, Büsche und Bäume, dahinter
 * Waldhügel, Wolken und ein Gartenhaus. Alles in EINEM Netz. Was zwischen Kamera und Lektion stünde, sinkt im
 * Eckenprogramm in den Boden, so bleibt das Spielfeld aus jeder Richtung frei.
 */
import * as THREE from "three";
import { Bau, FARBE, baum, busch, fels, laterne, schilf, wolke, zaun, zufall } from "../welt";
import { RAND, rauschen, type Karte, type Ufer } from "./gartenFeld";
import { WASSER, WIESE, grasFarbe } from "./gartenBoden";

export type LandschaftsBlick = {
  /** Richtung von der Weltmitte zur Kamera */
  zurKamera: { value: THREE.Vector2 };
  /** Tangens der Kamerahöhe: Je flacher der Blick, desto weiter vorn darf nichts Hohes stehen */
  steil: { value: number };
  /** 1: Nutrottos Augen, ringsum steht alles */
  rundum: { value: number };
  /** 1: Fenster und Laternen leuchten */
  abend: { value: number };
  /** Standorte der Lichter (x, z) und wie weit sie stehen (0: im Boden versunken) */
  lampen: { value: THREE.Vector3[] };
  /** halbe Größe der Karte: Außerhalb liegt die Wiese abends im Dunkeln */
  karte: { value: THREE.Vector2 };
};
export const landschaftsBlick = (): LandschaftsBlick => ({ zurKamera: { value: new THREE.Vector2() }, steil: { value: 1 }, rundum: { value: 0 }, abend: { value: 0 }, lampen: { value: LICHTER.map(() => new THREE.Vector3()) }, karte: { value: new THREE.Vector2() } });

/** Lichter: vier Laternen und das Fenster des Gartenhauses. Höhe der Flamme und Höhe des Gegenstands in Metern */
const LICHTER = [...Array.from({ length: 4 }, () => ({ flamme: 1.38, hoch: 1.5 })), { flamme: 0.75, hoch: 2 }];

/** Abendlicht im Bodenprogramm: außen kühl und dunkel, um jede Laterne ein warmer Schein (ohne echte Lichter). */
const ABENDLICHT = {
  kopf: `uniform float abend; uniform vec3 lampen[${LICHTER.length}]; uniform vec2 karte; varying vec3 vOrt;`,
  farbe: "diffuseColor.rgb *= mix(vec3(1.), vec3(.5, .62, .92), abend * smoothstep(-.1, 2.2, length(max(abs(vOrt.xz) - karte, 0.))));",
  schein: `float warm = 0.;
      for (int i = 0; i < ${LICHTER.length}; i++) { vec2 zu = vOrt.xz - lampen[i].xy; warm += lampen[i].z * exp(-dot(zu, zu) * 1.1); }
      warm *= exp(-max(0., vOrt.y - .15) * 1.8);
      totalEmissiveRadiance += (vColor.rgb * vec3(1.1, .42, .14) + vec3(.2, .075, .012)) * min(warm, 1.) * abend;`,
};

/** Gibt dem Boden des Spielfelds dasselbe Abendlicht wie der Landschaft. */
export function abendBoden(m: THREE.MeshStandardMaterial, blick: LandschaftsBlick) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, blick);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vOrt;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvOrt = (modelMatrix * vec4(position, 1.)).xyz;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\n${ABENDLICHT.kopf}`)
      .replace("#include <color_fragment>", `#include <color_fragment>\n${ABENDLICHT.farbe}`)
      .replace("#include <emissivemap_fragment>", ABENDLICHT.schein);
  };
  m.customProgramCacheKey = () => "garten-boden";
  return m;
}

/** Werte für `fuss.w`: 0 bleibt immer, bis 9 die Höhe des Gegenstands, dann Boden und Wolke */
const BODEN = 10,
  WOLKE = 11;
/** Farben, die abends leuchten: Fenster und Laternen. Ihre Eckfarbe steht doppelt im Netz, daran erkennt sie `glut` im Material. */
const FENSTER = "#ffe3a0";
const GLUT = [FENSTER, FARBE.lampe].map((farbe) => new THREE.Color(farbe));

function landschaftsMaterial(blick: LandschaftsBlick, halb: THREE.Vector2) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, blick, { halb: { value: halb } });
    // fuss: Standort x, z · Anhebung des Bodens dort · Höhe oder Art
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 fuss; uniform vec2 zurKamera, halb; uniform float rundum, steil; varying vec3 vOrt;").replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
      {
        float lage = dot(fuss.xy / max(length(fuss.xy), .001), zurKamera);
        float vorn = (1. - rundum) * smoothstep(-.2, .4, lage);
        if (fuss.w > 9.5 && fuss.w < 10.5) transformed.y += fuss.z * (1. - vorn);
        else {
          float weg = length(max(abs(fuss.xy) - halb, 0.));
          float k = fuss.w < .01 ? 1. : fuss.w > 10.5 ? max(rundum, 1. - smoothstep(-.8, -.6, lage)) : 1. - vorn * (1. - smoothstep(.75, 1.15, weg * steil / fuss.w));
          transformed.xz = fuss.xy + (transformed.xz - fuss.xy) * k;
          transformed.y = ${WIESE.toFixed(3)} + fuss.z * (1. - vorn) + (transformed.y - ${WIESE.toFixed(3)}) * k - (1. - k) * .05;
        }
        vOrt = transformed;
      }`,
    );
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\n${ABENDLICHT.kopf}`)
      .replace("#include <color_fragment>", `float glut = step(1.4, vColor.r); diffuseColor.rgb = vColor.rgb; ${ABENDLICHT.farbe} diffuseColor.rgb = mix(diffuseColor.rgb, vColor.rgb * .5, glut);`)
      .replace("#include <emissivemap_fragment>", `if (glut < .5) { ${ABENDLICHT.schein} } totalEmissiveRadiance += vColor.rgb * vec3(.55, .4, .2) * glut * abend;`)
      // Leuchtendes bleibt auch im Dunst warm.
      .replace("#include <fog_fragment>", "#ifdef USE_FOG\nfloat fogFactor = smoothstep(fogNear, fogFar, vFogDepth) * (1. - .75 * glut * abend);\ngl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogFactor);\n#endif");
  };
  m.customProgramCacheKey = () => "garten-landschaft";
  return m;
}

/** Glühwürmchen, die abends und „Im Dunkeln“ über dem Ufer tanzen, und der weiche Schein um Laternen und Fenster (ein Aufruf) */
export function gluehwuermchen(karte: Karte, uhr: { value: number }, blick: LandschaftsBlick, bildhoehe: { value: number }) {
  const n = 46;
  const orte = new Float32Array(n * 3);
  // nur neben dem Spielfeld: Über den Feldern sähen die Punkte wie etwas zum Sammeln aus
  for (let i = 0; i < n; i++) {
    const [quer, aus] = [zufall(i * 1.7) * 2 - 1, 0.7 + zufall(i * 3.7) * 3];
    const [w, t] = [karte.spalten / 2, karte.zeilen / 2];
    const seite = i % 2 ? 1 : -1;
    orte.set(i % 4 < 2 ? [quer * (w + 3), 0.45 + zufall(i * 2.9) * 1.2, seite * (t + aus)] : [seite * (w + aus), 0.45 + zufall(i * 2.9) * 1.2, quer * (t + 3)], i * 3);
  }
  const g = new THREE.BufferGeometry();
  // Die letzten Punkte gehören zu den Lichtern: Nummer in `licht`, der Ort kommt aus `lampen`.
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([...orte, ...LICHTER.flatMap(({ flamme }) => [0, WIESE + flamme, 0])]), 3));
  g.setAttribute("licht", new THREE.BufferAttribute(new Float32Array([...Array<number>(n).fill(-1), ...LICHTER.map((_, i) => i)]), 1));
  const m = new THREE.ShaderMaterial({
    uniforms: { zeit: uhr, farbe: { value: new THREE.Color("#ffe58a") }, lampen: blick.lampen, bildhoehe },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `uniform float zeit, bildhoehe; uniform vec3 lampen[${LICHTER.length}]; attribute float licht; varying float hell, vLicht;
      void main(){
        bool fern = projectionMatrix[2][3] < -.5;
        vLicht = step(-.5, licht);
        if (licht > -.5) {
          vec3 l = lampen[int(licht + .5)];
          vec4 o = viewMatrix * vec4(l.x, position.y, l.y, 1.);
          // etwas nach vorn: Dach und Mast schneiden den Schein nicht ab
          o.xyz += fern ? normalize(-o.xyz) * .3 : vec3(0., 0., .3);
          gl_Position = projectionMatrix * o;
          gl_PointSize = min(400., 1.5 * l.z * projectionMatrix[1][1] * bildhoehe * .5 / (fern ? max(.6, -o.z) : 1.));
          hell = .5 * l.z;
          return;
        }
        float a = position.x*7.3 + position.z*3.1;
        vec3 p = position + vec3(sin(zeit*.5+a)*.35, sin(zeit*.8+a*2.)*.16, cos(zeit*.43+a*1.3)*.35);
        vec4 v = viewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * v;
        float nah = fern ? clamp(4.5 / -v.z, .5, 2.2) : 1.;
        gl_PointSize = bildhoehe * .017 * nah;
        hell = (.35 + .65*pow(.5+.5*sin(zeit*1.4+a*5.), 2.)) * (fern ? smoothstep(.5, 1.4, -v.z) * (1. - smoothstep(9., 15., -v.z)) : 1.);
      }`,
    fragmentShader: `uniform vec3 farbe; varying float hell, vLicht;
      void main(){ float r = length(gl_PointCoord-.5)*2.; float s = smoothstep(1., .0, r); gl_FragColor = vec4(mix(farbe, vec3(1., .45, .1), vLicht), (vLicht > .5 ? s*s : s*s*.55 + smoothstep(.35,.15,r))*hell);
        #include <colorspace_fragment>
      }`,
  });
  const punkte = new THREE.Points(g, m);
  punkte.frustumCulled = false;
  punkte.renderOrder = 4;
  return punkte;
}

/** Fertige Vorlagen, die viele Male gestellt werden */
class Sammler {
  orte: number[] = [];
  normalen: number[] = [];
  farben: number[] = [];
  fuss: number[] = [];
  private vorlagen = new Map<string, THREE.BufferGeometry>();
  private v = new THREE.Vector3();

  vorlage(name: string, bauen: (b: Bau) => void) {
    let g = this.vorlagen.get(name);
    if (!g) {
      const b = new Bau();
      bauen(b);
      this.vorlagen.set(name, (g = b.geometrie()));
    }
    return g;
  }
  /** Stellt eine Vorlage (Ursprung am Boden) an (x, z); `hoch`: Höhe, falls das Ding vor der Kamera im Weg stehen kann */
  stelle(g: THREE.BufferGeometry, x: number, z: number, { hub = 0, y = 0, gross = 1, dreh = 0, hoch = 0, ton = 1 }: { hub?: number; y?: number; gross?: number; dreh?: number; hoch?: number; ton?: number } = {}) {
    const [p, n, c] = [g.attributes.position, g.attributes.normal, g.attributes.color];
    const [co, si] = [Math.cos(dreh), Math.sin(dreh)];
    for (let i = 0; i < p.count; i++) {
      this.v.fromBufferAttribute(p, i).multiplyScalar(gross);
      this.orte.push(x + this.v.x * co + this.v.z * si, WIESE + y + this.v.y, z - this.v.x * si + this.v.z * co);
      this.v.fromBufferAttribute(n, i);
      this.normalen.push(this.v.x * co + this.v.z * si, this.v.y, -this.v.x * si + this.v.z * co);
      const licht = GLUT.some((g) => Math.abs(g.r - c.getX(i)) + Math.abs(g.g - c.getY(i)) + Math.abs(g.b - c.getZ(i)) < 0.01) ? 2 : ton;
      this.farben.push(c.getX(i) * licht, c.getY(i) * licht, c.getZ(i) * licht);
      this.fuss.push(x, z, hub, hoch);
    }
  }
  /** Weicher Schattenfleck auf der Wiese, von der Sonne weg gezogen; `hub`: Anhebung des Bodens an jeder Ecke */
  fleck(x: number, z: number, r: number, hoch: number, hub: (x: number, z: number) => number = () => 0) {
    const farbe = grasFarbe(x, z, new THREE.Color()).multiplyScalar(0.7);
    const [mx, mz] = [x + hoch * 0.17, z - hoch * 0.22];
    const w = Math.atan2(-0.36, 0.28);
    const ort = (i: number) => {
      const a = (i / 12) * Math.PI * 2;
      const [u, v] = [Math.cos(a) * r * 1.25, Math.sin(a) * r * 0.95];
      return [mx + u * Math.cos(w) - v * Math.sin(w), mz + u * Math.sin(w) + v * Math.cos(w)];
    };
    for (let i = 0; i < 12; i++)
      for (const [px, pz] of [[mx, mz], ort(i + 1), ort(i)]) {
        this.orte.push(px, WIESE + 0.004, pz);
        this.normalen.push(0, 1, 0);
        this.farben.push(farbe.r, farbe.g, farbe.b);
        this.fuss.push(x, z, hub(px, pz), hoch);
      }
  }
  netz(material: THREE.Material) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.orte, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.normalen, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.farben, 3));
    g.setAttribute("fuss", new THREE.Float32BufferAttribute(this.fuss, 4));
    this.vorlagen.forEach((vorlage) => vorlage.dispose());
    const m = new THREE.Mesh(g, material);
    m.name = "landschaft";
    m.receiveShadow = true;
    // Das Eckenprogramm verschiebt Teile; die Welt liegt ohnehin rundum im Bild.
    m.frustumCulled = false;
    return m;
  }
}

/** Anhebung des Bodens im Abstand `d` vom feinen Gelände: Wiese, Waldhügel, dahinter fällt das Land ab. */
function huegel(x: number, z: number, d: number) {
  const wellig = rauschen(x * 0.16 + 20, z * 0.16 + 5);
  const hoch = THREE.MathUtils.smoothstep(d, 2.2, 10) * (1.5 + 2.6 * wellig);
  return hoch - THREE.MathUtils.smoothstep(d, 12, 20) * 26;
}

function hausBauen(b: Bau) {
  b.quader(1.5, 1, 1.2, FARBE.creme, { p: [0, 0.5, 0] }, 0.05);
  for (const x of [-0.75, 0.75]) for (const z of [-0.6, 0.6]) b.quader(0.11, 1.04, 0.11, FARBE.holzDunkel, { p: [x, 0.52, z] }, 0.02);
  for (const s of [-1, 1]) b.teil(new THREE.CylinderGeometry(0.62, 0.62, 0.04, 3), FARBE.creme, { p: [s * 0.73, 1.21, 0], r: [0, 0, Math.PI / 2], s: [0.72, 1, 1.05] });
  for (const s of [-1, 1]) {
    b.quader(1.86, 0.09, 1.02, FARBE.rot, { p: [0, 1.38, s * 0.42], r: [s * 0.76, 0, 0] }, 0.03);
    for (let i = 0; i < 4; i++) b.quader(1.88, 0.03, 0.05, FARBE.rotDunkel, { p: [0, 1.7 - i * 0.18, s * (0.13 + i * 0.19)], r: [s * 0.76, 0, 0] }, 0);
  }
  b.quader(0.42, 0.72, 0.05, FARBE.petrol, { p: [-0.3, 0.38, 0.61] }, 0.02).kugel(0.03, FARBE.messing, { p: [-0.17, 0.4, 0.65] }, 8);
  b.quader(0.44, 0.4, 0.05, FARBE.holzDunkel, { p: [0.36, 0.6, 0.6] }, 0.02).quader(0.34, 0.3, 0.06, FENSTER, { p: [0.36, 0.6, 0.605] }, 0.01).quader(0.03, 0.3, 0.07, FARBE.holzDunkel, { p: [0.36, 0.6, 0.605] }, 0);
  b.quader(0.5, 0.12, 0.14, FARBE.holz, { p: [0.36, 0.33, 0.68] }, 0.02);
  [FARBE.rosa, FARBE.gelb, FARBE.rot].forEach((f, i) => b.klumpen(0.07, f, { p: [0.2 + i * 0.16, 0.44, 0.68] }));
  b.quader(0.2, 0.5, 0.2, FARBE.ziegel, { p: [0.45, 1.75, -0.2] }, 0.02);
}

/** `ufer`: Ufer der untersten Ebene; `frei(x, z)`: hier darf Schmuck stehen (Feldkoordinaten) */
export function landschaftBauen(karte: Karte, ufer: Ufer, mitte: { x: number; z: number }, blick: LandschaftsBlick, frei: (x: number, z: number) => boolean, schilfFrei: (x: number, z: number, hoehe: number) => boolean) {
  const s = new Sammler();
  const [w, t] = [karte.spalten / 2 + RAND, karte.zeilen / 2 + RAND];
  // Ringe um das feine Gelände: erst flach, dann Hügel, vor der Kamera endlos Wiese
  const umlauf: { x: number; z: number; nx: number; nz: number }[] = [];
  const seite = (ax: number, az: number, bx: number, bz: number, nx: number, nz: number) => {
    const n = Math.max(3, Math.round(Math.hypot(bx - ax, bz - az) / 1.4));
    for (let i = 0; i <= n; i++) umlauf.push({ x: ax + ((bx - ax) * i) / n, z: az + ((bz - az) * i) / n, nx, nz });
    const start = Math.atan2(nz, nx);
    for (let i = 1; i < 6; i++) umlauf.push({ x: bx, z: bz, nx: Math.cos(start + (i / 6) * (Math.PI / 2)), nz: Math.sin(start + (i / 6) * (Math.PI / 2)) });
  };
  seite(w, -t, w, t, 1, 0);
  seite(w, t, -w, t, 0, 1);
  seite(-w, t, -w, -t, -1, 0);
  seite(-w, -t, w, -t, 0, -1);
  const stufen = [0, 0.7, 1.5, 2.4, 3.4, 4.5, 5.7, 7, 8.4, 10, 12, 15, 20, 30, 60];
  const [normale, farbe] = [new THREE.Vector3(), new THREE.Color()];
  const WALD = new THREE.Color("#5f9a4c");
  const ecke = (k: number, d: number) => {
    const u = umlauf[(k + umlauf.length) % umlauf.length];
    const [x, z] = [u.x + u.nx * d, u.z + u.nz * d];
    const hub = huegel(x, z, d);
    normale.set(huegel(x - 0.4, z, d - 0.4 * u.nx) - huegel(x + 0.4, z, d + 0.4 * u.nx), 1.6, huegel(x, z - 0.4, d - 0.4 * u.nz) - huegel(x, z + 0.4, d + 0.4 * u.nz)).normalize();
    grasFarbe(x, z, farbe).lerp(WALD, THREE.MathUtils.smoothstep(d, 3, 9) * 0.55);
    s.orte.push(x, WIESE - (d === 0 ? 0 : 0.0005), z);
    s.normalen.push(...(d > 11 ? [0, 1, 0] : normale.toArray()));
    s.farben.push(farbe.r, farbe.g, farbe.b);
    s.fuss.push(x, z, hub, BODEN);
  };
  for (let r = 0; r + 1 < stufen.length; r++)
    for (let k = 0; k < umlauf.length; k++) {
      const [a, b] = [stufen[r], stufen[r + 1]];
      ecke(k, a), ecke(k + 1, a), ecke(k + 1, b), ecke(k, a), ecke(k + 1, b), ecke(k, b);
    }

  const laub = [1, 2, 3].map((i) => s.vorlage(`baum${i}`, (b) => baum(b, 0, 0, 0, 1, i)));
  const rund = s.vorlage("rund", (b) => {
    b.rohr(0.09, 0.15, 0.8, FARBE.rinde, { p: [0, 0.4, 0] }, 7);
    b.klumpen(0.6, FARBE.laubMitte, { p: [0, 1.2, 0], s: [1.05, 0.9, 1] }).klumpen(0.42, FARBE.laubHell, { p: [0.22, 1.55, 0.12] }).klumpen(0.34, FARBE.laub, { p: [-0.42, 1.0, 0.16] });
    // ein Apfelbaum im Garten
    for (const [x, y, z] of [[0.42, 1.2, 0.42], [-0.1, 1.05, 0.62], [-0.46, 1.36, 0.36], [0.6, 1.42, 0.08], [0.1, 1.62, 0.5], [-0.3, 1.2, -0.52], [0.5, 1.05, -0.35]]) b.kugel(0.075, FARBE.rot, { p: [x, y, z] }, 7);
  });
  const buesche = [0, 1].map((i) => s.vorlage(`busch${i}`, (b) => busch(b, 0, 0, 0, 1, i)));
  const beeren = s.vorlage("beeren", (b) => {
    busch(b, 0, 0, 0, 1, 1);
    for (let i = 0; i < 9; i++) b.kugel(0.035, i % 3 ? FARBE.rosa : FARBE.weiss, { p: [Math.cos(i * 2.1) * 0.3, 0.2 + zufall(i) * 0.2, Math.sin(i * 2.1) * 0.27] }, 6);
  });
  const steine = [0, 1, 2].map((i) => s.vorlage(`stein${i}`, (b) => fels(b, 0, 0, 0.02, 0.16 + i * 0.05)));
  const halme = [5, 8].map((n) => s.vorlage(`schilf${n}`, (b) => schilf(b, 0, 0, 0, n)));
  const grasbuschel = s.vorlage("gras", (b) => {
    for (let i = 0; i < 6; i++) b.kegel(0.022, 0.15 + (i % 3) * 0.05, i % 2 ? FARBE.laubHell : "#6fb04f", { p: [Math.cos(i * 1.05) * 0.05, 0.07, Math.sin(i * 1.05) * 0.05], r: [Math.sin(i * 1.05) * 0.4, 0, -Math.cos(i * 1.05) * 0.4] }, 4);
  });
  const blumen = [FARBE.weiss, "#ffd75e", FARBE.rosa, FARBE.flieder].map((f, i) =>
    s.vorlage(`blume${i}`, (b) => {
      for (const [x, z, h] of [[0, 0, 0.13], [0.12, 0.06, 0.1], [-0.05, 0.13, 0.11]]) {
        b.rohr(0.008, 0.01, h, FARBE.laub, { p: [x, h / 2, z] }, 4).klumpen(0.042, f, { p: [x, h, z], s: [1, 0.6, 1] }).kugel(0.018, FARBE.gelb, { p: [x, h + 0.02, z] }, 5);
      }
    }),
  );

  // Schmuck am äußeren Ufer: Steine, Schilf, Gras und Blumen, dahinter Büsche
  const naht = (x: number, z: number) => ufer.wert(x + mitte.x, z + mitte.z);
  let nr = 0;
  const versuche = Math.round((w + t) * 34);
  const belegt: [number, number, number][] = [];
  const platz = (x: number, z: number, r: number) => {
    if (belegt.some(([a, b, q]) => Math.hypot(a - x, b - z) < q + r)) return false;
    belegt.push([x, z, r]);
    return true;
  };
  for (let i = 0; i < versuche; i++) {
    const [x, z] = [(zufall(i * 3.1 + 1) * 2 - 1) * (w - 0.1), (zufall(i * 5.7 + 2) * 2 - 1) * (t - 0.1)];
    const [fx, fz] = [x + mitte.x, z + mitte.z];
    // nur außerhalb der Karte: Im Spielfeld lenkt nichts ab
    const aussen = Math.max(-0.5 - fx, fx - karte.spalten + 0.5, -0.5 - fz, fz - karte.zeilen + 0.5);
    if (aussen < 0.12 || !frei(fx, fz)) continue;
    const v = naht(x, z),
      z1 = zufall(i * 7.3),
      dreh = zufall(i * 9.1) * 6.28;
    if (v < -0.28 || v > 1.4) continue;
    if (v < -0.04) {
      const gross = 0.75 + z1 * 0.7;
      if (z1 < 0.5 && schilfFrei(fx, fz, gross) && platz(x, z, 0.3)) s.stelle(halme[i % 2], x, z, { y: WASSER - WIESE - 0.05, gross, dreh });
    } else if (v < 0.3 && ufer.gibtWasser) {
      if (z1 < 0.42) {
        if (platz(x, z, 0.24)) s.stelle(steine[i % 3], x, z, { gross: 0.6 + zufall(i) * 0.6, dreh, y: -0.03 });
      } else if (z1 < 0.7) {
        if (platz(x, z, 0.14)) s.stelle(grasbuschel, x, z, { gross: 0.9 + z1 * 0.6, dreh });
      } else if (platz(x, z, 0.2)) s.stelle(blumen[nr++ % 4], x, z, { dreh });
    } else if (aussen > 0.75) {
      if (z1 < 0.2) {
        if (!platz(x, z, 0.55)) continue;
        const gross = 0.7 + zufall(i) * 0.5;
        s.fleck(x, z, 0.38 * gross, 0.5);
        s.stelle(z1 < 0.07 ? beeren : buesche[i % 2], x, z, { gross, dreh, hoch: 0.6 * gross });
      } else if (z1 < 0.5) {
        if (platz(x, z, 0.12)) s.stelle(grasbuschel, x, z, { gross: 0.8 + z1, dreh });
      } else if (z1 < 0.8 && platz(x, z, 0.2)) s.stelle(blumen[nr++ % 4], x, z, { dreh });
    }
  }

  // Gartenhaus mit Zaun hinten links von der Startansicht, danach Bäume: vorn einzeln, auf den Hügeln dichter Wald
  const haus = { x: -w - 1.5, z: -t * 0.35 };
  s.fleck(haus.x + 0.2, haus.z, 1.05, 1.9);
  s.stelle(s.vorlage("haus", hausBauen), haus.x, haus.z, { dreh: Math.PI / 2 - 0.35, gross: 1.15, hoch: 2 });
  platz(haus.x, haus.z, 1.7);
  const latten = s.vorlage("zaun", (b) => zaun(b, [-0.86, 0], [0.86, 0], 0, 0.8));
  for (let i = 0; i < 3; i++) s.stelle(latten, haus.x + 0.7, haus.z + 1.75 + i * 1.4, { dreh: Math.PI / 2, gross: 0.8, hoch: 0.5 });
  for (let i = 0; i < 3; i++) platz(haus.x + 0.7, haus.z + 1.75 + i * 1.4, 0.75);
  const umfang = umlauf.length;
  for (let i = 0; i < 520; i++) {
    const u = umlauf[Math.floor(zufall(i * 2.3 + 0.7) * umfang)];
    const d = 0.3 + Math.pow(zufall(i * 4.9 + 3), 0.8) * 11.2;
    const quer = zufall(i * 6.1) - 0.5;
    const [x, z] = [u.x + u.nx * d - u.nz * quer, u.z + u.nz * d + u.nx * quer];
    const wald = THREE.MathUtils.smoothstep(d, 1.5, 5);
    if (zufall(i * 8.7) > 0.12 + wald * 0.88) continue;
    const gross = 0.85 + zufall(i * 3.3) * 0.5 + wald * 0.25;
    if (!platz(x, z, (0.62 - wald * 0.12) * gross)) continue;
    const hub = huegel(x, z, d);
    // nur am flachen Fuß der Hügel: Weiter oben schneidet das grobe Bodennetz durch den Fleck
    if (d < 2.2) s.fleck(x, z, 0.62 * gross, 1.8 * gross, (px, pz) => huegel(px, pz, d + (px - x) * u.nx + (pz - z) * u.nz) + 0.012);
    const art = zufall(i * 12.9);
    s.stelle(d < 2.4 && art < 0.4 ? rund : laub[Math.floor(art * 2.999)], x, z, { hub: hub - 0.06, gross, dreh: i, hoch: 1.9 * gross, ton: 1 - wald * 0.1 * zufall(i) });
  }
  // Laternen am hinteren Ufer
  const lampe = s.vorlage("laterne", (b) => laterne(b, 0, 0, 0, 0.85));
  const orte = [[-w * 0.35, -t - 0.15], [w * 0.55, -t - 0.1], [-w - 0.1, t * 0.55], [w + 0.1, t * 0.3]];
  blick.lampen.value.forEach((lampe, i) => lampe.set(...((orte[i] ?? [haus.x + 0.95, haus.z + 0.05]) as [number, number]), 1));
  blick.karte.value.set(karte.spalten / 2, karte.zeilen / 2);
  for (const [x, z] of orte) {
    s.fleck(x, z, 0.16, 1);
    s.stelle(lampe, x, z, { hoch: 1.5 });
    belegt.push([x, z, 0.5]);
  }
  // Wiese weiter draußen: Büschel und Blumen, damit auch vorn nichts leer bleibt
  for (let i = 0; i < 260; i++) {
    const u = umlauf[Math.floor(zufall(i * 1.9 + 4) * umfang)];
    const d = 0.1 + zufall(i * 3.9 + 8) * 5.5;
    const quer = (zufall(i * 7.9) - 0.5) * 1.6;
    const [x, z] = [u.x + u.nx * d - u.nz * quer, u.z + u.nz * d + u.nx * quer];
    if (!platz(x, z, 0.16)) continue;
    const z1 = zufall(i * 11.3);
    s.stelle(z1 < 0.55 ? grasbuschel : z1 < 0.93 ? blumen[i % 4] : steine[i % 3], x, z, { hub: huegel(x, z, d) - 0.01, gross: 0.8 + z1 * 0.5, dreh: i });
  }
  const wolken = [0, 1].map((i) => s.vorlage(`wolke${i}`, (b) => wolke(b, 0, 0, 0, i ? 1 : 0.75)));
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.3;
    s.stelle(wolken[i % 2], Math.cos(a) * (w + 11), Math.sin(a) * (t + 11), { y: 7 + zufall(i) * 3, dreh: -a + Math.PI / 2, gross: 1.1, hoch: WOLKE });
  }
  // Hecke hinter den Stämmen: Der Waldsaum schließt unten dicht ab.
  const hecke = s.vorlage("hecke", (b) => {
    for (const [x, y, r] of [[-0.8, 0.5, 1], [0.1, 0.9, 1.15], [0.95, 0.45, 0.95]] as const) b.klumpen(r, x > 0 && x < 0.5 ? FARBE.laub : FARBE.laubMitte, { p: [x, y, 0], s: [1, 1, 0.7] });
  });
  for (let k = 0; k < umfang; k++) {
    const u = umlauf[k];
    const d = 10.6 + zufall(k * 2.7) * 0.8;
    const [x, z] = [u.x + u.nx * d, u.z + u.nz * d];
    s.stelle(hecke, x, z, { hub: huegel(x, z, d) - 0.3, dreh: Math.atan2(u.nx, u.nz), gross: 1.1 + zufall(k) * 0.4, hoch: 2.2, ton: 0.86 });
  }
  const halb = new THREE.Vector2(w - 0.8, t - 0.8);
  const netz = s.netz(landschaftsMaterial(blick, halb));
  // Laternen und Haus sinken vorn in den Boden (siehe Eckenprogramm), ihr Schein geht mit.
  const scheinen = () =>
    blick.lampen.value.forEach((lampe, i) => {
      const { zurKamera, rundum, steil } = blick;
      const lage = (lampe.x * zurKamera.value.x + lampe.y * zurKamera.value.y) / Math.hypot(lampe.x, lampe.y);
      const vorn = (1 - rundum.value) * THREE.MathUtils.smoothstep(lage, -0.2, 0.4);
      const weg = Math.hypot(Math.max(Math.abs(lampe.x) - halb.x, 0), Math.max(Math.abs(lampe.y) - halb.y, 0));
      lampe.z = 1 - vorn * (1 - THREE.MathUtils.smoothstep((weg * steil.value) / LICHTER[i].hoch, 0.75, 1.15));
    });
  return { netz, scheinen };
}
