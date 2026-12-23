import * as THREE from "three";
import { HALF } from "../../../course/universes/turtle";
import { baum, Bau, blume, busch, FARBE, fels, laterne, Q, schein, schilf, zufall } from "../welt";
import { maleLatte, type LattenTeil } from "./turtleLatte";
import { REIHE } from "./turtleLinien";
import { KOPF, LATTE, ZAUN_ABSTAND, type Rahmen } from "./turtlePlan";

/**
 * Der Sandplatz am Flussufer. Boden, Wasser, Wellen und Koordinatengitter sind EINE Fläche: Ihr Shader rechnet in Entwurfspunkten (dp)
 * um die Mitte des Sandes, darum passt sich das Ufer jedem Rahmen an. Alles Aufgestellte steckt in einem einzigen Netz.
 */
const RAUSCHEN = `
float th(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float tn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(th(i),th(i+vec2(1,0)),f.x), mix(th(i+vec2(0,1)),th(i+vec2(1,1)),f.x), f.y); }
float smax(float a, float b, float k){ float h = max(k-abs(a-b),0.)/k; return max(a,b)+h*h*k*.25; }`;

const BODEN = `
{
  vec2 p = (vWelt - uMitte) / uDp;                       // dp um die Sandmitte, y zeigt zum Betrachter
  float korn = th(floor(p*1.3)), grob = tn(p*.03), fein = tn(p*.12);
  // Abstand zum Ufer (positiv = im Wasser): Der Fluss kommt von oben und biegt rechts herum.
  float d = smax(p.x - uHalb.x - 4., -p.y - uHalb.y - 2., 60.) + (tn(p*.022 + 3.) - .5)*16. + (fein - .5)*4.;
  float wiese = smax(-p.x - uHalb.x - uLatte.x - 1., p.y - uHalb.y - uLatte.y - 1., 24.) + (grob - .5)*9. + (fein - .5)*5.;
  // ---- Sand: glatt geharkt, zum Wasser hin feucht
  float rand = min(-d, -wiese);
  vec3 c = mix(uSand, uSandHell, .35 + .5*grob);
  float harke = sin(p.y*.92 + sin(p.x*.021 + 1.)*3.2 + sin(p.x*.047)*1.1);
  c *= 1. + harke*.022 + (korn - .5)*.045;
  // ---- Gitter: gezogene Rillen, nur auf der Zeichenflaeche
  float feld = step(max(abs(vWelt.x), abs(vWelt.y)), ${HALF}.6) * smoothstep(2., 14., -d) * smoothstep(-3., 3., -wiese);
  vec2 weit = fwidth(vWelt);
  for (int i = 0; i < 2; i++) {
    float takt = i == 0 ? 10. : 50.;
    float halb = (i == 0 ? .4 : .75) * uDp;
    vec2 r = abs(fract(vWelt/takt + .5) - .5)*takt, l = abs(fract((vWelt - vec2(1.1,1.1)*uDp)/takt + .5) - .5)*takt;
    vec2 dunkel = 1. - smoothstep(vec2(halb), halb + weit, r), licht = 1. - smoothstep(vec2(halb), halb + weit, l);
    float kraft = i == 0 ? smoothstep(8., 20., takt/uDp)*.1 : .24;
    c = mix(c, uSandHell*1.06, max(licht.x, licht.y)*kraft*1.3*feld);
    c = mix(c, uRille, max(dunkel.x, dunkel.y)*kraft*feld);
  }
  vec2 achse = 1. - smoothstep(vec2(.8*uDp), .8*uDp + weit, abs(vWelt));
  vec2 flanke = 1. - smoothstep(vec2(2.*uDp), 2.*uDp + weit, abs(vWelt));
  // Achsen: helle Rille mit zarter Kante. So bleiben Luecken einer Zielspur auf der Achse als Luecken lesbar.
  c = mix(c, uRille, max(flanke.x, flanke.y)*.2*feld);
  c = mix(c, vec3(1., .97, .88), max(achse.x, achse.y)*.8*feld);
  // Grenze am Zaun: gezogene rote Linie mit hellem Saum
  float grenze = abs(max(abs(vWelt.x), abs(vWelt.y)) - uZaun);
  c = mix(c, vec3(1., .95, .84), (1. - smoothstep(2.2*uDp, 2.2*uDp + weit.x, grenze))*.8);
  c = mix(c, uGrenze, 1. - smoothstep(.9*uDp, .9*uDp + weit.x, grenze));
  c *= 1. + .3*uAbend;                                  // abends bleibt die Zeichenflaeche hell genug
  // ---- Wellen laufen den Strand hinauf und ziehen sich zurueck
  float laengs = tn(vec2(atan(p.y, p.x)*5., 2.));
  float flut = 7. + sin(uZeit*.75 + laengs*5.)*4.5;
  c = mix(c, c*uNass, smoothstep(-15., 1., d - flut + 6. + fein*5.));
  // ---- Wiese
  float gras = smoothstep(-.7, .7, wiese) * (1. - smoothstep(-17., -14., d + fein*7.));
  vec3 g = mix(uGras, uGrasHell, clamp(.15 + grob*.5 + fein*.45, 0., 1.)) * (1. + (korn - .5)*.09);
  g *= mix(.8, 1., smoothstep(0., 6., wiese));
  c = mix(c, g, gras);
  // ---- Wasser mit Stroemungslinien und Schaumkanten
  float nass = smoothstep(-.8, .8, d - flut);
  vec2 w = vec2(p.x*.7 + p.y*.7, p.y*.7 - p.x*.7)*.05 + vec2(uZeit*.07, 0.);
  float gross = tn(w*vec2(.5,1.1)), linie = tn(w*vec2(1.,2.6) + vec2(uZeit*.1, gross*1.6));
  vec3 a = mix(uHell, uTief, clamp(smoothstep(4., 46., d - flut) - gross*.35, 0., 1.));
  a = mix(a, uSchaum, smoothstep(.04, 0., abs(linie - .5))*smoothstep(.35, .7, tn(w*vec2(.8,1.4) + 9.))*.4);
  float rolle = fract(uZeit*.12 + laengs*.35);
  float kamm = d - flut - (1. - rolle)*30.;
  a = mix(a, uSchaum, (1. - smoothstep(.4, 1.6, abs(kamm + fein*4. - 2.)))*sin(rolle*3.14159)*.75);
  a = mix(a, uSchaum, (1. - smoothstep(1.4, 3.4, d - flut + (fein - .5)*3.))*.95);
  a *= mix(vec3(1.), vec3(.62,.72,.95), uAbend);
  c = mix(c, a, nass);
  // ---- gegenueberliegendes Ufer (nur beim Herauszoomen zu sehen)
  float drueben = smax(p.x - uHalb.x - 4., -p.y - uHalb.y - 2., 260.) - 215. + grob*30.;
  c = mix(c, uSand, smoothstep(-1., 1., drueben));
  c = mix(c, g, smoothstep(9., 11., drueben + fein*4.));
  diffuseColor.rgb = c;
}`;

const farbe = (f: string) => ({ value: new THREE.Color(f) });
/** Größe eines Bau-Maßes in dp: So groß wirken Steine, Schilf und Büsche neben der Zeichenfläche. */
const MASS = 21;
const LATTE_HOCH = 3.2;

export class Ufer {
  readonly gruppe = new THREE.Group();
  readonly uniforms = {
    uMitte: { value: new THREE.Vector2() }, uHalb: { value: new THREE.Vector2(100, 100) }, uLatte: { value: new THREE.Vector2(LATTE.links, LATTE.unten) }, uDp: { value: 1 }, uZeit: { value: 2 }, uAbend: { value: 0 }, uZaun: { value: -1e4 }, uGrenze: farbe(FARBE.rot),
    uSand: farbe("#ecd6a0"), uSandHell: farbe("#f7e9c6"), uRille: farbe("#8a6335"), uNass: { value: new THREE.Color("#cdb79a") },
    uGras: farbe(FARBE.grasDunkel), uGrasHell: farbe(FARBE.grasHell), uTief: farbe(FARBE.wasserTief), uHell: farbe(FARBE.wasserHell), uSchaum: farbe(FARBE.schaum),
  };
  private readonly boden: THREE.Mesh;
  private readonly natur = new THREE.Group();
  private netz: THREE.Mesh | null = null;
  private zaunNetz: THREE.Mesh | null = null;
  private lampe: THREE.Mesh | null = null;
  private readonly latten: Latte[];
  private gebaut = "";

  constructor(private readonly stoff: THREE.Material, private readonly zaun?: number) {
    const mat = new THREE.MeshStandardMaterial({ roughness: 1 });
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.uniforms);
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vWelt;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvWelt = (modelMatrix * vec4(position,1.)).xz;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec2 vWelt; uniform vec2 uMitte, uHalb, uLatte; uniform float uDp, uZeit, uAbend, uZaun; uniform vec3 uGrenze; uniform vec3 uSand, uSandHell, uRille, uNass, uGras, uGrasHell, uTief, uHell, uSchaum;${RAUSCHEN}`).replace("#include <color_fragment>", BODEN);
    };
    if (zaun !== undefined) this.uniforms.uZaun.value = zaun;
    const flaeche = new THREE.PlaneGeometry(1, 1);
    flaeche.rotateX(-Math.PI / 2);
    this.boden = new THREE.Mesh(flaeche, mat);
    this.boden.receiveShadow = true;
    this.latten = [new Latte(stoff, false), new Latte(stoff, true)];
    this.gruppe.add(this.boden, this.natur, ...this.latten.map((l) => l.gruppe));
  }
  /** Passt Boden, Bewuchs und Zaun an den Rahmen an. */
  stelle(r: Rahmen): void {
    const { sand, dp } = r;
    const [mx, mz] = [(sand.minX + sand.maxX) / 2, -(sand.minY + sand.maxY) / 2];
    const [hx, hz] = [(sand.maxX - sand.minX) / 2 / dp, (sand.maxY - sand.minY) / 2 / dp];
    this.uniforms.uMitte.value.set(mx, mz);
    this.uniforms.uHalb.value.set(hx, hz);
    this.uniforms.uDp.value = dp;
    this.boden.position.set(mx, 0, mz);
    this.boden.scale.setScalar(Math.max(r.breite, r.hoehe) * 5);
    this.natur.position.set(mx, 0, mz);
    this.natur.scale.setScalar(dp * MASS);
    const marke = `${Math.round(hx / 3)} ${Math.round(hz / 3)}`;
    if (marke !== this.gebaut) { this.gebaut = marke; this.pflanze(hx / MASS, hz / MASS); }
    if (this.zaun !== undefined) this.zaeune(this.zaun + ZAUN_ABSTAND * dp, dp);
  }
  /** Messlatten an den Rand der sichtbaren Sandfläche legen (`sicht`), auch wenn das Kind heranzoomt. `lupe` = Zoom. */
  messe(r: Rahmen, sicht: { links: number; rechts: number; oben: number; unten: number }, lupe: number): void {
    this.latten[0].lege(r, sicht, lupe);
    this.latten[1].lege(r, sicht, lupe);
  }
  abend(dunkel: 0 | 1): void {
    this.uniforms.uAbend.value = dunkel;
    if (this.lampe) this.lampe.visible = !!dunkel;
    for (const l of this.latten) l.abend(!!dunkel);
  }
  zeit(sekunden: number): void { this.uniforms.uZeit.value = sekunden; }

  /** Alles rund um den Sand; hx, hz: halbe Maße der Sandfläche in Bau-Maßen */
  private pflanze(hx: number, hz: number): void {
    if (this.netz) { this.netz.removeFromParent(); this.netz.geometry.dispose(); }
    const b = new Bau();
    const [links, unten] = [-hx - LATTE.links / MASS, hz + LATTE.unten / MASS];
    const stein = (x: number, z: number, r: number, k: number) => b.klumpen(r, [FARBE.stein, FARBE.steinHell, "#c9b99c", FARBE.steinDunkel][k % 4], { p: [x, r * 0.28, z], s: [1.15 + zufall(k) * 0.35, 0.72, 1], r: [zufall(k * 3) * 0.4, zufall(k * 5) * 6, 0.1] });
    const halme = (x: number, z: number, k: number) => { for (let i = 0; i < 5; i++) b.kegel(0.05, 0.42 + zufall(k + i) * 0.24, i % 2 ? FARBE.laubHell : FARBE.grasDunkel, { p: [x + (i - 2) * 0.09, 0.2, z + zufall(k * 7 + i) * 0.14], r: [0.12, 0, (2 - i) * 0.2] }, 4); };
    // Einfassung aus Steinen, dazwischen Gras und Blumen: links und unten entlang der Latten
    let k = 0;
    for (let z = -hz + 2.6; z < unten + 1; z += 0.85 + zufall(k * 11) * 0.6, k++) {
      const x = links - 0.42 - zufall(k * 2) * 0.16;
      if (k % 5 === 3) halme(x, z, k); else stein(x, z, 0.26 + zufall(k * 13) * 0.16, k);
      if (k % 3 === 1) blume(b, x - 0.62, z + 0.3, 0.02, k);
      if (k % 4 === 2) halme(x - 0.7, z - 0.2, k * 3);
    }
    for (let x = links + 0.6; x < hx - 0.6; x += 0.85 + zufall(k * 11) * 0.7, k++) {
      const z = unten + 0.46 + zufall(k * 2) * 0.16;
      if (k % 5 === 2) halme(x, z, k); else stein(x, z, 0.26 + zufall(k * 13) * 0.16, k);
      if (k % 3 === 0) blume(b, x + 0.4, z + 0.55, 0.02, k);
      if (k % 4 === 1) halme(x + 0.2, z + 0.66, k * 3);
    }
    // Ecken: Schilf am Wasser, Büsche an der Wiese
    for (const [x, z, n] of [[links - 0.5, -hz + 1.1, 7], [links - 0.95, -hz + 0.4, 6], [links - 0.6, -hz - 0.4, 5], [hx + 0.8, unten + 0.85, 7], [hx + 2, unten + 0.1, 6], [hx - 0.1, unten + 0.95, 5]] as const) schilf(b, x, z, 0, n);
    fels(b, links - 0.35, -hz - 1.25, 0.1, 0.5);
    fels(b, hx + 1.75, unten + 0.95, 0.1, 0.5);
    busch(b, links - 0.6, unten + 0.5, 0, 1.7, 1);
    busch(b, links - 0.8, hz * 0.1, 0, 1.2, 0);
    // Am Strand rechts: Treibholz, Muscheln, ein Seestern
    b.rohr(0.13, 0.17, 1.7, FARBE.rinde, { p: [hx + 0.42, 0.13, hz * 0.62], r: [Q, 0, 0.22] }, 8).rohr(0.05, 0.07, 0.5, FARBE.rinde, { p: [hx + 0.2, 0.24, hz * 0.62 - 0.2], r: [0.9, 0, 0.8] }, 6);
    for (const s of [-1, 1]) b.rohr(s < 0 ? 0.1 : 0.13, s < 0 ? 0.1 : 0.13, 0.03, FARBE.holzHell, { p: [hx + 0.42 + s * -0.18, 0.13, hz * 0.62 + s * 0.84], r: [Q, 0, 0.22] }, 8);
    muschel(b, hx + 0.25, -hz * 0.1, 0.8, FARBE.rosa);
    muschel(b, hx + 0.1, hz * 0.2, 2.2, FARBE.segel);
    muschel(b, hx + 0.36, hz * 0.27, 4.1, "#f3b48a");
    seestern(b, hx + 0.3, -hz * 0.5);
    for (let i = 0; i < 7; i++) b.kugel(0.07 + zufall(i) * 0.05, i % 2 ? FARBE.steinHell : FARBE.stein, { p: [hx - 0.1 + zufall(i * 5) * 0.6, 0.03, -hz * 0.75 + zufall(i * 3) * hz * 1.6], s: [1.3, 0.6, 1] }, 8);
    // Seerosen auf dem Fluss
    for (const [x, z, r] of [[hx + 2.1, -hz * 0.35, 0.34], [hx + 2.45, -hz * 0.35 + 0.55, 0.24], [hx * 0.35, -hz - 1.9, 0.32], [hx * 0.35 + 0.7, -hz - 2.1, 0.24], [-hx * 0.45, -hz - 2.3, 0.3]] as const) {
      b.teil(new THREE.CylinderGeometry(r, r, 0.04, 12, 1, false, 0.5, 5.6), FARBE.laub, { p: [x, 0.05, z] });
      if (r > 0.3) for (let i = 0; i < 6; i++) b.kugel(0.09, i % 2 ? FARBE.rosa : FARBE.segel, { p: [x + Math.cos(i * 1.05) * 0.09, 0.12, z + Math.sin(i * 1.05) * 0.09], s: [1, 1.3, 1] }, 6);
    }
    // Laterne links unten; Bäume weiter weg (Beamer, Herauszoomen)
    const licht = laterne(b, links - 0.6, 0, hz * 0.62, 1.25);
    for (let i = 0; i < 16; i++) baum(b, links - 3.2 - zufall(i) * 4, -hz + i * ((hz * 2 + 6) / 15), 0, 1.7 + zufall(i * 3) * 0.7, i);
    for (let i = 0; i < 16; i++) baum(b, links + i * ((hx * 2 + 6) / 15), unten + 5 + zufall(i * 7) * 4, 0, 1.7 + zufall(i * 3) * 0.7, i + 1);
    this.netz = b.netz(this.stoff);
    this.natur.add(this.netz);
    if (!this.lampe) { this.lampe = schein(FARBE.lampe, 2.1, 0.6); this.lampe.visible = !!this.uniforms.uAbend.value; this.natur.add(this.lampe); }
    this.lampe.rotation.x = -Q * 0.72;
    this.lampe.position.set(licht[0], licht[1], licht[2]);
  }
  /** Zaun bei ±v, etwas außerhalb der Grenze (die Linie im Sand): Pfosten mit zwei Latten */
  private zaeune(v: number, dp: number): void {
    if (this.zaunNetz) { this.zaunNetz.removeFromParent(); this.zaunNetz.geometry.dispose(); }
    const b = new Bau();
    const n = Math.max(4, Math.round((2 * v) / (34 * dp)));
    for (const [cx, cz, quer] of [[0, -v, false], [0, v, false], [-v, 0, true], [v, 0, true]] as const) {
      const lang = 2 * v + 4 * dp;
      for (const h of [4.6, 9.8]) b.quader(quer ? 2.8 * dp : lang, 3 * dp, quer ? lang : 2.8 * dp, FARBE.holz, { p: [cx, h * dp, cz] }, 0.6 * dp);
      for (let i = 0; i <= n; i++) {
        const t = -v + (2 * v * i) / n;
        b.quader(6 * dp, 14 * dp, 6 * dp, FARBE.creme, { p: [quer ? cx : t, 7 * dp, quer ? t : cz] }, 1.2 * dp).quader(7.4 * dp, 2.4 * dp, 7.4 * dp, FARBE.rot, { p: [quer ? cx : t, 14.6 * dp, quer ? t : cz] }, 1 * dp);
      }
    }
    this.zaunNetz = b.netz(this.stoff);
    this.gruppe.add(this.zaunNetz);
  }
}

function muschel(b: Bau, x: number, z: number, w: number, farbton: string): void {
  for (let i = -2; i <= 2; i++) b.kugel(0.13, i % 2 ? FARBE.weiss : farbton, { p: [x + Math.sin(w + i * 0.34) * 0.13, 0.05, z + Math.cos(w + i * 0.34) * 0.13], s: [0.42, 0.5, 1.15], r: [0, w + i * 0.34, 0] }, 8);
}
function seestern(b: Bau, x: number, z: number): void {
  const punkte = Array.from({ length: 10 }, (_, i): [number, number] => { const [w, r] = [(i / 10) * Math.PI * 2, i % 2 ? 0.12 : 0.3]; return [Math.cos(w) * r, Math.sin(w) * r]; });
  b.platte(punkte, 0.09, FARBE.orange, { p: [x, 0.05, z], r: [Q, 0, 0.4] }).kugel(0.08, FARBE.gelb, { p: [x, 0.1, z], s: [1, 0.5, 1] }, 8);
}

/** Messlatte aus Holz mit den Zahlen der Achse: unten x, links y. Hier stehen alle Zahlen, nie zwischen den Linien. */
class Latte {
  readonly gruppe = new THREE.Group();
  private readonly brett: THREE.Mesh;
  private readonly bild = document.createElement("canvas");
  private readonly karte: THREE.CanvasTexture;
  private readonly flaeche: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>;
  private stand = "";

  constructor(stoff: THREE.Material, private readonly hoch: boolean) {
    this.brett = new Bau().quader(1, 1, 1, FARBE.holzDunkel, {}, 0).netz(stoff);
    this.karte = new THREE.CanvasTexture(this.bild);
    this.karte.colorSpace = THREE.SRGBColorSpace;
    this.karte.anisotropy = 8;
    this.flaeche = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ map: this.karte, roughness: 0.8 }));
    this.flaeche.rotation.x = -Math.PI / 2;
    this.flaeche.receiveShadow = true;
    this.gruppe.add(this.brett, this.flaeche);
    // Nach den durchscheinenden Linien: Beim Heranzoomen läuft keine Linie durch die Zahlen.
    this.brett.renderOrder = this.flaeche.renderOrder = REIHE.linien;
  }
  abend(dunkel: boolean): void { this.flaeche.material.color.setScalar(dunkel ? 1.45 : 1); }
  lege(r: Rahmen, sicht: { links: number; rechts: number; oben: number; unten: number }, lupe: number): void {
    const { hoch } = this;
    const dp = r.dp / lupe;
    const [breit, von, bis] = hoch ? [LATTE.links, sicht.unten, sicht.oben] : [LATTE.unten, sicht.links - LATTE.links * dp, sicht.rechts + KOPF.quer * dp];
    const lang = bis - von;
    if (lang <= 0) return;
    const [dick, tief] = [LATTE_HOCH * dp, breit * dp];
    // Die Latte liegt außen an der Sandfläche: ihre innere Kante ist die Kante des Sandes.
    const ort: [number, number, number] = hoch ? [sicht.links - tief / 2, 0, -(von + bis) / 2] : [(von + bis) / 2, 0, -sicht.unten + tief / 2];
    this.gruppe.position.set(...ort);
    this.brett.scale.set(hoch ? tief : lang, dick, hoch ? lang : tief);
    this.brett.position.y = dick / 2;
    this.flaeche.scale.set(hoch ? tief - 1.6 * dp : lang - 1.6 * dp, hoch ? lang - 1.6 * dp : tief - 1.6 * dp, 1);
    this.flaeche.position.y = dick + 0.06 * dp;
    const stand = [von, bis, dp, r.s].map((v) => v.toFixed(3)).join(" ");
    if (stand !== this.stand) { this.stand = stand; this.male({ hoch, von, bis, dp, proSchritt: r.proSchritt * lupe, s: r.s }, lang / dp); }
  }
  private male(teil: LattenTeil, lang: number): void {
    const { hoch, bild } = this;
    const fein = Math.min(3, Math.max(2, teil.s * Math.min(window.devicePixelRatio || 1, 2) * 1.15));
    const breit = hoch ? LATTE.links : LATTE.unten;
    const [b, h] = hoch ? [breit, lang] : [lang, breit];
    const [pb, ph] = [Math.max(2, Math.round(b * fein)), Math.max(2, Math.round(h * fein))];
    if (bild.width !== pb || bild.height !== ph) { bild.width = pb; bild.height = ph; this.karte.dispose(); }
    const g = bild.getContext("2d")!;
    g.setTransform(pb / b, 0, 0, ph / h, 0, 0);
    maleLatte(g, teil);
    this.karte.needsUpdate = true;
  }
}
