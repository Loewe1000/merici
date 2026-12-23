/**
 * Smarthaus: Himmel, Tageszeit und Wetter. Alles folgt den Messwerten des Takts (Uhrzeit, Helligkeit, Regen), nicht dem hellen oder
 * dunklen Erscheinungsbild der App. Himmel, Sonne, Mond und Sterne zeichnet EINE Fläche; ihre Orte sind in Pixeln der Bühne
 * angegeben, damit sie auf jedem Gerät im freien Streifen über dem Dach stehen.
 */
import * as THREE from "three";
import { Bau, misch, wolke, zufall } from "../welt";
import type { Stage } from "./stage3d";
import { BODEN, FIRST, SCHORNSTEIN } from "./hausModelle";

/** Wetter und Tageszeit; alle Werte lassen sich weich überblenden. */
export interface Wetter {
  /** Uhrzeit in Stunden, auch zwischen zwei vollen Stunden */
  stunde: number;
  /** 0 = stockdunkel, 1 = hell */
  licht: number;
  /** 0 = trocken, 1 = Regen */
  regen: number;
}

const klar = (v: number, a: number, b: number): number => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Nacht vor 6 und ab 20 Uhr, mit kurzer Dämmerung am Tag */
const nachtVon = (h: number): number => Math.max(1 - klar(h, 5.2, 6.6), klar(h, 18.9, 20));
/**
 * Welches Gestirn am Himmel steht: vor 6 und ab 20 Uhr nur der Mond, sonst nur die Sonne. Zwischen zwei Takten blendet das alte ganz
 * aus, bevor das neue am anderen Rand erscheint; zu jeder vollen Stunde steht genau eines voll da (`da` = 1).
 */
const [AUFGANG, UNTERGANG, WECHSEL] = [5.55, 19.55, 0.4];
const gestirnVon = (h: number): { mond: boolean; da: number } => ({ mond: h < AUFGANG || h >= UNTERGANG, da: Math.min(klar(Math.abs(h - AUFGANG), 0, WECHSEL), klar(Math.abs(h - UNTERGANG), 0, WECHSEL)) });
const daemmerungVon = (h: number): number => Math.max(klar(h, 5, 6) * (1 - klar(h, 6.6, 9)), klar(h, 17, 19) * (1 - klar(h, 19.6, 21)));

/** Schiebt `x` stetig aus der Umgebung von `mitte` heraus: Dort steht nichts, darüber hinweg geht es zügig. */
const weiche = (x: number, mitte: number, weit: number, zug = 0.12): number => { const d = (x - mitte) / weit; return Math.abs(d) >= 1 ? x : mitte + Math.sign(d) * Math.abs(d) ** zug * weit; };

export class Himmel {
  private readonly flaeche: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly regen: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly sonne = new THREE.DirectionalLight("#ffffff", 1.6);
  private readonly wolkenStoff = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, fog: false });
  private readonly wolken: { netz: THREE.Mesh; art: "klar" | "dicht" | "regen"; ort: number }[] = [];
  private wetter: Wetter = { stunde: 12, licht: 1, regen: 0 };

  constructor(private readonly stage: Stage) {
    const { scene, camera, sonne } = stage;
    // Eigene Sonne, weil die der Bühne beim Einpassen ihren Platz selbst wählt
    sonne.visible = false;
    this.sonne.castShadow = true;
    this.sonne.shadow.mapSize.set(1536, 1536);
    this.sonne.shadow.normalBias = 0.045;
    this.sonne.shadow.bias = -0.0004;
    Object.assign(this.sonne.shadow.camera, { left: -8, right: 8, top: 7, bottom: -7, near: 1, far: 40 });
    this.sonne.target.position.set(0, 1.2, 0);
    scene.add(this.sonne, this.sonne.target);
    scene.fog = new THREE.Fog("#ffffff", 20, 48);
    scene.background = null;

    this.flaeche = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, fog: false,
      uniforms: {
        groesse: { value: new THREE.Vector2(1, 1) }, oben: { value: new THREE.Color() }, unten: { value: new THREE.Color() }, stern: { value: new THREE.Vector2() }, radius: { value: 20 },
        nacht: { value: 0 }, mond: { value: 0 }, sicht: { value: 1 }, schleier: { value: 0 }, grenze: { value: 0.5 }, zeit: { value: 0 },
      },
      vertexShader: "varying vec2 q; void main(){ q = uv; gl_Position = vec4(position.xy, 1., 1.); }",
      fragmentShader: `
        varying vec2 q; uniform vec2 groesse, stern; uniform vec3 oben, unten; uniform float radius, nacht, mond, sicht, schleier, grenze, zeit;
        float h(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
        void main(){
          vec2 p = vec2(q.x, 1. - q.y) * groesse;
          vec3 c = mix(oben, unten, smoothstep(0., grenze, 1. - q.y));
          vec2 zelle = floor(p / 26.);
          vec2 mitte = (zelle + .2 + .6 * vec2(h(zelle), h(zelle + 7.))) * 26.;
          float s = h(zelle + 3.);
          float funkel = .65 + .35 * sin(zeit * 1.3 + s * 40.);
          c += vec3(1., .97, .85) * smoothstep(1.1 + s * 1.3, .3, distance(p, mitte)) * step(.42, s) * smoothstep(.55, 1., nacht) * funkel * (1. - schleier * .8);
          float d = distance(p, stern);
          // Sonne mit Strahlenkranz oder Mond mit Hof
          vec2 v = p - stern;
          float w = atan(v.y, v.x);
          float kranz = smoothstep(.5, .9, cos(w * 10.)) * smoothstep(radius * 1.72, radius * 1.62, d) * smoothstep(radius * 1.26, radius * 1.34, d);
          float hof = exp(-d / (radius * 1.9));
          vec3 sonne = mix(vec3(1., .78, .2), vec3(1., .62, .25), smoothstep(-.2, 1., (stern.y / groesse.y - .18) * 4.));
          vec3 tag = mix(c, vec3(1., .9, .55), hof * sicht * .75 * (1. - schleier * .7));
          tag = mix(tag, sonne, sicht * max(kranz, smoothstep(radius + .8, radius - .8, d)));
          float sichel = smoothstep(radius + .8, radius - .8, d) * smoothstep(radius * .86 - .8, radius * .86 + .8, distance(p, stern + vec2(radius * .5, -radius * .3)));
          vec3 dunkel = mix(c + vec3(.2, .24, .34) * hof * sicht, vec3(.96, .94, .82), sichel * sicht);
          c = mix(tag, dunkel, mond);
          gl_FragColor = vec4(c, 1.);
          #include <colorspace_fragment>
        }`,
    }));
    this.flaeche.frustumCulled = false;
    this.flaeche.renderOrder = -10;
    scene.add(this.flaeche);

    // Wolken hängen an der Kamera, weit hinter Haus und Bäumen
    scene.add(camera);
    for (const [art, ort] of [["klar", 0.12], ["klar", 0.86], ["dicht", 0], ["regen", 0.5]] as const) {
      const b = new Bau();
      if (art === "klar") wolke(b, 0, 0, 0, 1);
      if (art === "dicht") { wolke(b, -0.3, -0.25, 0, 1.15); wolke(b, 0.7, 0.35, -0.4, 0.9); }
      if (art === "regen") for (let i = 0; i < 7; i++) wolke(b, -7.4 + i * 2.35, (i % 2) * 0.45, -(i % 3) * 0.3, 1.25 + zufall(i) * 0.4);
      const netz = b.netz(this.wolkenStoff);
      netz.castShadow = netz.receiveShadow = false;
      camera.add(netz);
      this.wolken.push({ netz, art, ort });
    }
    this.regen = this.baueRegen();
    scene.add(this.regen);
  }

  /** Regentropfen als schmale Streifen in einem Zeichenaufruf; vor den offenen Räumen fällt keiner. */
  private baueRegen(): THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> {
    const [orte, daten, ecken]: [number[], number[], number[]] = [[], [], []];
    let k = 0;
    for (let i = 0; i < 620; i++) {
      const [x, z] = [-10.5 + zufall(i * 3.1) * 21, -6.5 + zufall(i * 5.7 + 2) * 10];
      const ueberHaus = Math.abs(x) < 4.95 && z > -3.1 && z < 1.4;
      if (Math.abs(x) < 4.95 && z >= 0 && z < 4) continue;
      const boden = ueberHaus ? 3.25 + 0.9 * Math.max(0, 1 - Math.abs(z + 1.5) / 1.5) : BODEN;
      for (const [seite, ende] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { orte.push(x + seite * 0.011, 0, z); daten.push(boden, zufall(i * 1.7), ende); }
      ecken.push(k, k + 1, k + 2, k, k + 2, k + 3);
      k += 4;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(orte, 3));
    g.setAttribute("daten", new THREE.Float32BufferAttribute(daten, 3));
    g.setIndex(ecken);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { zeit: { value: 0 }, t: { value: 0 } },
      vertexShader: `attribute vec3 daten; uniform float zeit; varying float a;
        void main(){ float hoch = 8.5 - daten.x; float y = 8.5 - mod(daten.y * 40. + zeit * 9., hoch); float oben = y + daten.z * .34; a = daten.z;
          vec3 p = vec3(position.x + (oben - daten.x) * .05, max(oben, daten.x), position.z); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
      fragmentShader: "varying float a; uniform float t; void main(){ gl_FragColor = vec4(.8, .91, 1., t * (.85 - .6 * a)); }",
    }));
    m.frustumCulled = false;
    m.renderOrder = 4;
    return m;
  }

  /** Stellt Licht, Farben, Sonne, Mond und Wolken für dieses Wetter ein. */
  setze(w: Wetter): void {
    this.wetter = { ...w };
    const nacht = nachtVon(w.stunde);
    const roete = daemmerungVon(w.stunde) * (1 - w.regen) * klar(w.licht, 0.1, 0.5);
    // `hell`: wie viel Tageslicht ankommt
    const hell = klar(w.licht, -0.08, 0.72) * (1 - nacht * 0.75) * (1 - w.regen * 0.22);
    const mix = (a: string, b: string, c: string): THREE.Color => new THREE.Color(a).lerp(new THREE.Color(b), Math.min(1, hell * 1.25)).lerp(new THREE.Color(c), nacht);
    const oben = mix("#4d6690", w.regen > 0.5 ? "#8fa9b8" : "#74c3e2", "#101c3c");
    const unten = mix("#93abc4", w.regen > 0.5 ? "#cbd8dc" : "#d9f0f2", "#33466f").lerp(new THREE.Color("#ffc58c"), roete * 0.7);
    const { uniforms } = this.flaeche.material;
    uniforms.oben.value.copy(oben);
    uniforms.unten.value.copy(unten);
    uniforms.nacht.value = nacht;
    const { mond, da } = gestirnVon(w.stunde);
    uniforms.mond.value = mond ? 1 : 0;
    uniforms.sicht.value = da * (1 - klar(w.regen, 0.2, 0.9));
    uniforms.schleier.value = Math.max(w.regen, 1 - klar(w.licht, 0.2, 0.6));
    (this.stage.scene.fog as THREE.Fog).color.copy(unten);
    const { himmelslicht } = this.stage;
    himmelslicht.color.set("#93a6da").lerp(new THREE.Color("#ffffff"), hell);
    himmelslicht.groundColor.set("#4a4f6b").lerp(new THREE.Color("#d8c8a8"), hell);
    himmelslicht.intensity = misch(1.2, 1.6, hell);
    this.sonne.color.set("#a9bdf5").lerp(new THREE.Color("#fff4dc"), hell).lerp(new THREE.Color("#ffb877"), roete * 0.6);
    this.sonne.intensity = misch(0.6, 1.95, hell);
    // Die Sonne wandert von links nach rechts und steht immer vor dem Haus, damit die Räume Licht bekommen.
    this.sonne.position.set(misch(-6, 7, this.weg()), 9.5, 13);
    this.wolkenStoff.color.set("#4a5470").lerp(new THREE.Color(w.regen > 0.5 ? "#a9b7c0" : "#ffffff"), Math.max(hell, 0.1));
    this.wolkenStoff.emissive.copy(this.wolkenStoff.color);
    this.wolkenStoff.emissiveIntensity = 0.3;
    this.regen.material.uniforms.t.value = w.regen;
    this.regen.visible = w.regen > 0.01;
    this.ordne();
  }
  /** Anteil des Bogens, den Sonne (6 bis 20 Uhr) oder Mond (20 bis 6 Uhr) zurückgelegt hat; wechselt, wenn kein Gestirn zu sehen ist */
  private weg(): number {
    const h = this.wetter.stunde;
    return Math.min(1, Math.max(0, gestirnVon(h).mond ? (h < 12 ? h + 4 : h - 20) / 10 : (h - 6) / 14));
  }

  /** Orte am Himmel: abhängig von der Größe der Bühne und dem freien Streifen über dem Haus */
  ordne(): void {
    const { camera, renderer } = this.stage;
    const flaeche = renderer.domElement;
    const [w, h] = [flaeche.clientWidth, flaeche.clientHeight];
    const eltern = flaeche.parentElement;
    if (!w || !h || !eltern) return;
    const stil = getComputedStyle(eltern);
    const frei = parseFloat(stil.getPropertyValue("--w-oben")) || 0;
    const unten = h - (parseFloat(stil.getPropertyValue("--w-unten")) || 0);
    const radius = Math.max(13, Math.min(32, (unten - frei) * 0.05));
    const a = this.weg();
    // Neben dem Schornstein, sobald er in den Streifen der Sonne ragt
    camera.updateMatrixWorld();
    const [links, rechts] = [new THREE.Vector3(SCHORNSTEIN[0] - 0.3, SCHORNSTEIN[1] + 0.1, SCHORNSTEIN[2]), new THREE.Vector3(SCHORNSTEIN[0] + 0.3, SCHORNSTEIN[1] + 0.1, SCHORNSTEIN[2])].map((v) => v.project(camera));
    const schlot = { x: ((links.x + rechts.x + 2) / 4) * w, y: ((1 - rechts.y) / 2) * h, halb: ((rechts.x - links.x) / 4) * w };
    const bahn = w * misch(0.06, 0.94, a);
    const first = ((1 - new THREE.Vector3(0, FIRST.y, FIRST.z).project(camera).y) / 2) * h;
    // Der Bogen ist nur so tief, dass die Sonne über dem First bleibt.
    const tief = Math.max(0, Math.min((unten - frei) * 0.2, (first - frei - radius * 3.4) * 1.8));
    const y = frei + radius * 1.75 + (1 - Math.sin(Math.PI * misch(0.12, 0.88, a))) * tief;
    const x = y + radius * 1.4 > schlot.y ? weiche(bahn, schlot.x, schlot.halb + radius * 1.75) : bahn;
    const { uniforms } = this.flaeche.material;
    uniforms.groesse.value.set(w, h);
    uniforms.stern.value.set(x, y);
    uniforms.radius.value = radius;
    uniforms.grenze.value = Math.min(1, (frei + (unten - frei) * 0.55) / h);
    const weit = 34;
    const mass = (px: number) => { const v = camera as THREE.PerspectiveCamera; return (px * 2 * weit * Math.tan(THREE.MathUtils.degToRad(v.fov) / 2)) / h; };
    const lege = (o: THREE.Object3D, px: number, py: number, breite: number) => {
      const v = new THREE.Vector3((px / w) * 2 - 1, 1 - (py / h) * 2, 0.5).applyMatrix4(camera.projectionMatrixInverse);
      o.position.copy(v.multiplyScalar(weit / -v.z));
      o.scale.setScalar(mass(breite) / 3);
    };
    const { licht, regen, stunde } = this.wetter;
    const { mond, da } = gestirnVon(stunde);
    const dicht = (mond ? 0 : da) * (1 - klar(licht, 0.28, 0.56));
    for (const c of this.wolken) {
      if (c.art === "klar") { lege(c.netz, weiche(w * c.ort, x, Math.max(1, radius * 3.6 * da), 0.04), frei + radius * (c.ort < 0.5 ? 3.4 : 1.8), radius * 3.6); c.netz.userData.x = c.netz.position.x; }
      if (c.art === "dicht") { lege(c.netz, x - (1 - dicht) * radius * 3, y + radius * 0.35, radius * 3.5 * Math.max(0.001, dicht)); c.netz.visible = dicht > 0.02; }
      if (c.art === "regen") { lege(c.netz, w * 0.5, frei + radius * 0.6 - (1 - regen) * (frei + radius * 5), Math.max(w * 0.185, radius * 3.4)); c.netz.visible = regen > 0.02; }
    }
  }

  /** Leises Leben: Wolken ziehen, Sterne funkeln, Regen fällt */
  bild(zeit: number): void {
    this.flaeche.material.uniforms.zeit.value = zeit;
    this.regen.material.uniforms.zeit.value = zeit;
    for (const c of this.wolken) if (c.art === "klar") c.netz.position.x = c.netz.userData.x + Math.sin(zeit * 0.09 + c.ort * 9) * 0.9;
  }
}
