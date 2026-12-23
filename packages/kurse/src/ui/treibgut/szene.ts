/**
 * Treibgut: die 3D-Welt. Sie rechnet nichts am Spiel, sondern zeigt den Stand der Werft und spielt die Taten eines Takts ab.
 *
 * Zeit in der Anzeige: Ein Takt T ist in der Mitte seiner Bewegung genau „jetzt“. Die Anzeige läuft also von T − 0,5 bis
 * T + 0,5, während der Greifer sinkt, bei T zupackt und wieder hochfährt. So liegt das Treibgut beim Zupacken genau vor ihm.
 */
import * as THREE from "three";
import { aufDemWasser, BAHNEN, DINGE, fassMitAnkunft, fassOrt, flossZiel, hat, netzVon, STEG_SPALTE, zettelVon, type Ding, type Gut, type Stueck, type Tat, type Werft } from "../../treibgut/welt";
import { ausbau, SCHIFFE } from "../../treibgut/baum";
import type { Figur } from "../../course/figur";
import { buildNutrotto } from "../course/gardenAssets/nutrotto";
import { createStage, reducedMotion, type Stage } from "../course/universes/stage3d";
import { bauplatz, Bau, baum, bruecke, dingGeometrie, FARBE, fels, flossModell, helfer, kescher, nebelMaterial, schiff, schiffLaenge, schild, schilf, streifenMaterial, teilGeometrie, vorratGeometrie, wagen, wasserMaterial, weg, werkstatt, zange, type RoboterRig } from "./modelle";

export type Sicht = "fluss" | "werkbank" | "kanal" | "schiff";
export interface Szene {
  /** Übernimmt einen Stand ohne Bewegung (Laden, Kaufen) */
  setze(w: Werft): void;
  /** Ein Takt ist gerechnet (`w` ist der Stand danach). `leise`: ohne Flugbahnen und Schilder (hohes Tempo) */
  schritt(w: Werft, taten: readonly Tat[], leise: boolean): void;
  /** Zeichnet ein Bild. `zeit` in Takten, `dt` in Sekunden */
  bild(zeit: number, dt: number): void;
  sicht(name: Sicht, sofort?: boolean): void;
  /** Taktstreifen auf dem Wasser und Zahlen am Ufer zeigen */
  streifen(an: boolean): void;
  /** Konfetti über dem Greifer: Auftrag geschafft */
  jubel(): void;
  /** Stapellauf: Das Schiff gleitet in den Fluss und segelt davon. */
  stapellauf(id: string, fertig: () => void): void;
  dispose(): void;
}

const ZELLE = 1.15;
const HALB = 3.05;
const UFER = 0.45;
const xVon = (spalte: number) => (spalte - 5.5) * ZELLE;
const zVon = (bahn: number) => (bahn - 2) * ZELLE;
const klemme = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const weich = (t: number) => { const k = klemme(t); return k * k * (3 - 2 * k); };
const KRAN_HOCH = 1.75;
const AUSLEGER = 1.12;
const WERK = new THREE.Vector3(-4.1, UFER, -3.75);
const HELLING = new THREE.Vector3(3.0, UFER, -5.35);
const SEE = new THREE.Vector3(0, 0, 40);
const PLATZ = 2;
const VORRAT: Record<Gut, { x: number; ab: string | null }> = {
  holz: { x: -5.3, ab: null }, flasche: { x: -3.35, ab: "kescher" }, fass: { x: -1.55, ab: "haken" }, messing: { x: 0.1, ab: "werkbank" }, plan: { x: 1.55, ab: "zettel" }, baugruppe: { x: 3.1, ab: "saege" }, bernstein: { x: 4.75, ab: "floss" },
};
const VORRAT_Z = 4.45;

interface Kran { rig: THREE.Group; wagen: THREE.Group; seil: THREE.Mesh; haken: THREE.Group; finger: THREE.Object3D[]; zange: THREE.Group; netz: THREE.Group; tier: ReturnType<typeof buildNutrotto>; tat: Tat | null; bahn: number; spalte: number; panneBis: number; ausruf: THREE.Sprite }
interface Fang { mesh: THREE.Mesh; ding: Ding; kran: Kran; takt: number; ziel: THREE.Vector3 | null; von: THREE.Vector3 | null }
interface Teilchen { p: THREE.Vector3; v: THREE.Vector3; leben: number; dreh: number }

/** Das Lager der Werftleute: Zelt, Feuer mit Baumstämmen, Fahne. Reine Zierde. */
function lager(b: Bau) {
  const [x, z] = [2.4, 7.0];
  for (const s of [-1, 1]) b.quader(2.1, 1.5, 0.05, s > 0 ? FARBE.creme : "#f2dcae", { p: [x, UFER + 0.6, z + s * 0.5], r: [-s * 0.72, 0, 0] }, 0.01);
  for (const dx of [-0.7, 0, 0.7]) b.quader(0.3, 1.5, 0.056, FARBE.rot, { p: [x + dx, UFER + 0.602, z + 0.502], r: [-0.72, 0, 0] }, 0.01).quader(0.3, 1.5, 0.056, FARBE.rot, { p: [x + dx, UFER + 0.602, z - 0.502], r: [0.72, 0, 0] }, 0.01);
  b.rohr(0.04, 0.04, 2.5, FARBE.holzDunkel, { p: [x, UFER + 1.18, z], r: [0, 0, Math.PI / 2] }, 6);
  for (const s of [-1, 1]) b.rohr(0.04, 0.04, 1.25, FARBE.holzDunkel, { p: [x + s * 1.1, UFER + 0.6, z] }, 6);
  const f = [0.2, 6.9];
  for (let i = 0; i < 8; i++) b.klumpen(0.12, i % 2 ? FARBE.stein : FARBE.steinDunkel, { p: [f[0] + Math.cos(i * 0.785) * 0.42, UFER + 0.05, f[1] + Math.sin(i * 0.785) * 0.42] });
  for (let i = 0; i < 3; i++) b.rohr(0.05, 0.06, 0.6, FARBE.rinde, { p: [f[0], UFER + 0.14, f[1]], r: [1.2, i * 2.1, 0] }, 6);
  b.kegel(0.17, 0.5, "#ff9a2e", { p: [f[0], UFER + 0.38, f[1]] }, 6).kegel(0.09, 0.32, "#ffe07a", { p: [f[0] + 0.03, UFER + 0.34, f[1] + 0.09] }, 6);
  for (const [dx, dz, r] of [[-1.0, 0.1, 0.2], [-0.1, 0.95, 1.5]] as const) b.rohr(0.16, 0.16, 1.0, FARBE.rinde, { p: [f[0] + dx, UFER + 0.15, f[1] + dz], r: [Math.PI / 2, 0, r] }, 9).rohr(0.13, 0.13, 1.02, FARBE.holzHell, { p: [f[0] + dx, UFER + 0.15, f[1] + dz], r: [Math.PI / 2, 0, r] }, 9);
  // Wegplatten zum Steg
  for (let i = 0; i < 7; i++) b.rohr(0.24, 0.26, 0.06, i % 2 ? "#d9cfae" : FARBE.sand, { p: [3.6 + Math.sin(i * 1.3) * 0.22 + i * 0.24, UFER + 0.02, 6.4 - i * 0.44] }, 8);
}

export function baueSzene(element: HTMLElement, figur: Figur = "nutrotto"): Szene | null {
  const stage: Stage | null = createStage(element, { background: FARBE.himmel, view: new THREE.Vector3(0.14, 0.98, 1), rotate: "limited" });
  if (!stage) return null;
  const ruhig = reducedMotion();
  const { scene, renderer, camera, controls } = stage;
  renderer.domElement.style.borderRadius = "0";
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  scene.fog = new THREE.Fog(FARBE.himmel, 34, 90);
  scene.traverse((o) => { if ((o as THREE.DirectionalLight).isDirectionalLight) { const s = (o as THREE.DirectionalLight).shadow; s.normalBias = 0.06; s.bias = -0.0004; } });
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0, side: THREE.DoubleSide });
  const zufall = (k: number) => { const v = Math.sin(k * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };

  // ---------------------------------------------------------------- Landschaft
  const fluss = wasserMaterial(HALB);
  const see = wasserMaterial(HALB, true);
  const flaeche = (b: number, t: number, m: THREE.Material, x: number, y: number, z: number) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(b, t), m);
    p.rotation.x = -Math.PI / 2;
    p.position.set(x, y, z);
    scene.add(p);
    return p;
  };
  flaeche(90, HALB * 2 + 0.6, fluss, 0, 0, 0);
  const schatten = flaeche(40, HALB * 2, new THREE.ShadowMaterial({ opacity: 0.2 }), 0, 0.012, 0);
  schatten.receiveShadow = true;
  {
    // Ufer: Wiese mit leicht wechselndem Grün und eine Kante aus Erde und Steinen
    for (const s of [-1, 1]) {
      const tiefe = s < 0 ? 40 : 26;
      const g = new THREE.PlaneGeometry(90, tiefe, 90, Math.round(tiefe));
      g.rotateX(-Math.PI / 2);
      const p = g.attributes.position;
      const farben = new Float32Array(p.count * 3);
      const hell = new THREE.Color(FARBE.grasHell);
      const dunkel = new THREE.Color(FARBE.grasDunkel);
      const c = new THREE.Color();
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i);
        const z = p.getZ(i) + s * (HALB + tiefe / 2);
        const w = Math.sin(x * 0.55 + z * 0.3) * 0.5 + Math.sin(z * 0.9 - x * 0.21) * 0.5;
        c.copy(dunkel).lerp(hell, 0.5 + w * 0.32 + (zufall(i) - 0.5) * 0.16).toArray(farben, i * 3);
        if (z < -9) p.setY(i, Math.min(3.4, (-9 - z) * 0.2) * (0.8 + 0.4 * Math.sin(x * 0.27)));
      }
      g.setAttribute("color", new THREE.BufferAttribute(farben, 3));
      g.computeVertexNormals();
      const wiese = new THREE.Mesh(g, mat);
      wiese.position.set(0, UFER, s * (HALB + tiefe / 2));
      wiese.receiveShadow = true;
      scene.add(wiese);
    }
    const b = new Bau();
    for (const s of [-1, 1]) {
      b.quader(90, 0.6, 0.12, FARBE.erde, { p: [0, UFER - 0.31, s * (HALB + 0.03)] }, 0);
      b.quader(90, 0.05, 0.34, FARBE.sand, { p: [0, UFER + 0.005, s * (HALB + 0.14)] }, 0);
      for (let i = 0; i < 46; i++) {
        const x = -22 + i * 0.98 + zufall(i + s * 50) * 0.5;
        const r = 0.12 + zufall(i * 3 + s) * 0.16;
        b.klumpen(r, i % 3 ? FARBE.stein : FARBE.steinDunkel, { p: [x, 0.05 + zufall(i) * 0.08, s * (HALB - 0.05 - zufall(i * 7) * 0.12)], s: [1.3, 0.8, 1], r: [0, i, 0] });
      }
      for (let i = 0; i < 16; i++) {
        const x = -19 + i * 2.5 + zufall(i * 5 + s) * 1.4;
        if (s < 0 ? !(x > -7 && x < 7) : Math.abs(x) > 7) schilf(b, x, s * (HALB - 0.02), 0.05, 5 + (i % 4));
      }
    }
    let k = 0;
    for (let i = 0; i < 56; i++) {
      const x = -24 + (i % 19) * 2.6 + zufall(i) * 1.6;
      const z = -8.4 - Math.floor(i / 19) * 2.6 - zufall(i * 9) * 1.4;
      baum(b, x, z, UFER + Math.max(0, Math.min(3.4, (-9 - z) * 0.2)) * 0.9, 0.95 + zufall(i * 4) * 0.7, k++);
    }
    for (let i = 0; i < 12; i++) for (const s of [-1, 1]) baum(b, s * (8.8 + zufall(i * 6 + s) * 9), 4.2 + zufall(i * 8) * 6, UFER, 0.8 + zufall(i) * 0.6, k++);
    for (let i = 0; i < 6; i++) baum(b, (i % 2 ? 1 : -1) * (8.6 + i * 1.5), -4.6 - zufall(i * 2) * 2, UFER, 1 + zufall(i) * 0.4, k++);
    for (let i = 0; i < 60; i++) {
      const x = -13 + zufall(i * 11) * 26;
      const z = i % 2 ? 3.6 + zufall(i * 5) * 5 : -3.7 - zufall(i * 5) * 4;
      if (i % 2 === 0 && x > -7 && x < 6.5) continue;
      if (i % 2 && ((z > 3.6 && z < 5.4 && Math.abs(x) < 6.6) || (z > 5.8 && x > -1.6 && x < 4))) continue;
      b.klumpen(0.07, ["#ffffff", "#ffd75e", "#f08aa0"][i % 3], { p: [x, UFER + 0.07, z], s: [1, 0.6, 1] });
    }
    for (const [x, z, r] of [[-7.6, -4.2, 0.5], [7.4, 3.9, 0.45], [-7.3, 5.2, 0.38], [6.9, -3.7, 0.35]] as const) fels(b, x, z, UFER + 0.1, r);
    // Zelt, Feuerstelle und Wäscheleine am vorderen Ufer
    lager(b);
    // Helling: zwei schräge Balken mit Rollen
    for (const z of [-0.45, 0.45]) b.quader(6.2, 0.14, 0.18, FARBE.holzDunkel, { p: [HELLING.x, UFER + 0.08, HELLING.z + z] });
    for (let i = 0; i < 9; i++) b.rohr(0.09, 0.09, 1.5, i % 2 ? FARBE.holzHell : FARBE.holz, { p: [HELLING.x - 2.8 + i * 0.7, UFER + 0.2, HELLING.z], r: [Math.PI / 2, 0, 0] }, 9);
    for (const x of [-3.2, 3.2]) b.quader(0.14, 2.6, 0.14, FARBE.holz, { p: [HELLING.x + x, UFER + 1.3, HELLING.z - 1.05] }).quader(0.14, 0.14, 0.9, FARBE.holz, { p: [HELLING.x + x, UFER + 2.5, HELLING.z - 0.65] });
    b.quader(6.6, 0.12, 0.12, FARBE.holzHell, { p: [HELLING.x, UFER + 2.55, HELLING.z - 1.05] });
    for (let i = 0; i < 9; i++) { const x = [-4.6, -2.6, -6.6, 5.4, 6.6, -3.4, 4.9, -5.6, 7.4][i]; const z = 6.3 + zufall(i * 3) * 2.2; b.klumpen(0.3 + zufall(i) * 0.14, i % 2 ? FARBE.laub : FARBE.laubHell, { p: [x, UFER + 0.16, z], s: [1.2, 0.8, 1] }).klumpen(0.2, FARBE.laubHell, { p: [x + 0.3, UFER + 0.12, z + 0.1] }); }
    const land = b.netz(mat);
    scene.add(land);
  }

  // ---------------------------------------------------------------- See mit den Kanälen
  flaeche(26, 18, see, SEE.x, 0.02, SEE.z);
  const seeSchatten = flaeche(26, 18, new THREE.ShadowMaterial({ opacity: 0.16 }), SEE.x, 0.03, SEE.z);
  seeSchatten.receiveShadow = true;
  const seeGruppe = new THREE.Group();
  seeGruppe.position.copy(SEE);
  scene.add(seeGruppe);
  let seeRand: THREE.Mesh | null = null;
  let seeId = "";
  let seeSchilder: THREE.Sprite[] = [];
  const flossRig: RoboterRig = helfer(mat, "#e98a3a");
  const flossGruppe = new THREE.Group();
  flossGruppe.add(flossModell().netz(mat), flossRig.gruppe);
  flossRig.gruppe.scale.setScalar(0.62);
  flossRig.gruppe.position.set(0.12, 0.12, 0.05);
  seeGruppe.add(flossGruppe);
  const bernstein = new THREE.Group();
  const bernsteinKern = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 0), new THREE.MeshStandardMaterial({ color: FARBE.bernstein, emissive: "#ff8a00", emissiveIntensity: 0.55, roughness: 0.25, flatShading: true }));
  const schein = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.78, 32), new THREE.MeshBasicMaterial({ color: "#ffd98a", transparent: true, opacity: 0.9 }));
  schein.rotation.x = -Math.PI / 2;
  schein.position.y = 0.1;
  bernsteinKern.position.y = 0.75;
  bernsteinKern.castShadow = true;
  bernstein.add(bernsteinKern, schein);
  seeGruppe.add(bernstein);
  let flossVon = 0;
  let flossNach = 0;
  let flossTakt = -9;
  let flossFund = false;
  const platzOrt = (i: number, breite: number, hoehe: number) => new THREE.Vector3(((i % breite) - (breite - 1) / 2) * PLATZ, 0, (Math.floor(i / breite) - (hoehe - 1) / 2) * PLATZ);
  let netzMass = { breite: 4, hoehe: 3 };
  function baueSee(w: Werft) {
    const netz = netzVon(w);
    const mass = `${netz.breite}x${netz.hoehe}`;
    const id = `${mass}|${w.strecke ? JSON.stringify(netz.nachbarn) : w.floss.karte}`;
    if (id === seeId) return;
    const maszNeu = !seeId.startsWith(`${mass}|`);
    seeId = id;
    netzMass = { breite: netz.breite, hoehe: netz.hoehe };
    seeRand?.geometry.dispose();
    seeRand?.removeFromParent();
    seeSchilder.forEach(weg);
    seeSchilder = [];
    const b = new Bau();
    const [bw, bh] = [netz.breite * PLATZ + 0.7, netz.hoehe * PLATZ + 0.7];
    // Ufer um den See
    for (const s of [-1, 1]) b.quader(30, 0.4, 14, FARBE.gras, { p: [0, 0.12, s * (bh / 2 + 7)] }, 0.1).quader(14, 0.4, bh + 1, FARBE.gras, { p: [s * (bw / 2 + 7), 0.12, 0] }, 0.1)
      .quader(bw + 0.5, 0.42, 0.3, FARBE.sand, { p: [0, 0.12, s * (bh / 2 + 0.05)] }, 0.08).quader(0.3, 0.42, bh + 0.3, FARBE.sand, { p: [s * (bw / 2 + 0.05), 0.12, 0] }, 0.08);
    for (let i = 0; i < 26; i++) {
      const seite = i % 4;
      const q = zufall(i * 3 + 5) - 0.5;
      const x = seite < 2 ? q * (bw + 5) : (seite === 2 ? -1 : 1) * (bw / 2 + 1.1 + zufall(i) * 2.4);
      const z = seite < 2 ? (seite ? 1 : -1) * (bh / 2 + 1.2 + zufall(i) * 2) : q * bh;
      if (seite === 1) { b.klumpen(0.2, FARBE.laubHell, { p: [x, 0.42, z] }).klumpen(0.14, FARBE.laub, { p: [x + 0.2, 0.38, z + 0.06] }); continue; }
      baum(b, x, z, 0.3, 0.7 + zufall(i * 2) * 0.5, i);
    }
    netz.nachbarn.forEach((liste, i) => {
      const a = platzOrt(i, netz.breite, netz.hoehe);
      b.rohr(0.62, 0.7, 0.1, FARBE.holzHell, { p: [a.x, 0.04, a.z] }, 20).ring(0.6, 0.05, FARBE.holzDunkel, { p: [a.x, 0.09, a.z], r: [Math.PI / 2, 0, 0] });
      const s = schild(String(i));
      s.position.set(a.x - 0.6, 0.55, a.z - 0.55);
      s.scale.multiplyScalar(0.62);
      seeGruppe.add(s);
      seeSchilder.push(s);
      for (const [n, dx, dz] of [[i + 1, 1, 0], [i + netz.breite, 0, 1]] as const) {
        if ((dx && i % netz.breite === netz.breite - 1) || n >= netz.nachbarn.length) continue;
        const [mx, mz] = [a.x + (dx * PLATZ) / 2, a.z + (dz * PLATZ) / 2];
        if (liste.includes(n)) {
          // Fahrrinne: helle Spur mit Bojen
          b.quader(dx ? 0.75 : 0.42, 0.03, dz ? 0.75 : 0.42, "#dff8f5", { p: [mx, 0.05, mz] }, 0.01);
          for (const q of [-1, 1]) b.kugel(0.09, q > 0 ? FARBE.rot : FARBE.weiss, { p: [mx + (dz ? q * 0.36 : 0), 0.1, mz + (dx ? q * 0.36 : 0)] }, 9);
        } else {
          // kein Kanal: Schilf und Steine
          for (const q of [-0.28, 0, 0.28]) schilf(b, mx + (dz ? q * 1.6 : q * 0.3), mz + (dx ? q * 1.6 : q * 0.3), 0, 5);
          b.klumpen(0.22, FARBE.stein, { p: [mx + (dz ? 0.3 : 0), 0.06, mz + (dx ? 0.3 : 0)], s: [1.2, 0.7, 1] });
        }
      }
    });
    seeRand = b.netz(mat);
    seeGruppe.add(seeRand);
    if (maszNeu && aktuell === "kanal") sicht("kanal");
  }

  // ---------------------------------------------------------------- Treibgut
  const dingGeo = Object.fromEntries(DINGE.map((d) => [d, dingGeometrie(d)])) as Record<Ding, THREE.BufferGeometry>;
  const frei: Record<Ding, THREE.Mesh[]> = { Holz: [], Flasche: [], Ente: [], Fass: [], Kiste: [] };
  const nimm = (d: Ding): THREE.Mesh => {
    const m = frei[d].pop() ?? new THREE.Mesh(dingGeo[d], mat);
    m.castShadow = true;
    m.visible = true;
    m.scale.setScalar(1);
    scene.add(m);
    return m;
  };
  const gibZurueck = (m: THREE.Mesh, d: Ding) => { m.visible = false; m.removeFromParent(); frei[d].push(m); };
  interface Schwimmt { mesh: THREE.Mesh; s: Stueck; phase: number }
  const imFluss = new Map<string, Schwimmt>();
  let werft: Werft | null = null;
  let faenge: Fang[] = [];

  function zeigeFluss(w: Werft) {
    const da = new Set<string>();
    werft = w;
    for (const s of aufDemWasser(w, 5, 5)) {
      da.add(s.key);
      if (imFluss.has(s.key)) continue;
      imFluss.set(s.key, { mesh: nimm(s.ding), s, phase: zufall(s.ankunft * 7 + s.bahn) * 6.28 });
    }
    for (const [key, e] of imFluss) if (!da.has(key)) entferne(key, e);
  }
  function entferne(key: string, e = imFluss.get(key)) {
    if (!e) return;
    gibZurueck(e.mesh, e.s.ding);
    imFluss.delete(key);
  }
  const ort = new THREE.Vector3();
  function schwimmt(e: { mesh: THREE.Mesh; s: Stueck; phase: number }, zeit: number): THREE.Vector3 {
    const spalte = STEG_SPALTE.steg - (e.s.ankunft - zeit);
    let bahn = e.s.bahn;
    const f = e.s.ding === "Fass" && werft ? fassMitAnkunft(werft, e.s.ankunft) : null;
    if (f) {
      const u = Math.max(0, Math.floor(spalte));
      const a = fassOrt(f, u).bahn;
      bahn = spalte <= 0 ? a : a + (fassOrt(f, u + 1).bahn - a) * (spalte - u);
    }
    const wippe = Math.sin(zeit * 1.9 + e.phase);
    ort.set(xVon(spalte), 0.07 + wippe * 0.035, zVon(bahn));
    e.mesh.position.copy(ort);
    e.mesh.rotation.set(Math.sin(zeit * 1.3 + e.phase * 2) * 0.09, (e.phase - 3.14) * (e.s.ding === "Fass" ? 0.05 : 0.09), e.s.ding === "Fass" ? -spalte * 1.6 : wippe * 0.08);
    return ort;
  }

  // ---------------------------------------------------------------- Kräne
  function baueKran(r: "steg" | "steg2"): Kran {
    const spalte = STEG_SPALTE[r];
    const [farbe, dunkel] = r === "steg" ? [FARBE.rot, FARBE.rotDunkel] : [FARBE.blau, FARBE.blauDunkel];
    const rig = new THREE.Group();
    rig.position.set(xVon(spalte) + AUSLEGER, 0, 0);
    const br = bruecke(HALB + 0.42, farbe, KRAN_HOCH);
    rig.add(br.netz(mat));
    const w = new THREE.Group();
    w.position.y = KRAN_HOCH + 0.2;
    w.add(wagen(AUSLEGER, farbe, dunkel).netz(mat));
    const tier = buildNutrotto(undefined, (r === "steg") === (figur === "nutrotto") ? "nutrotto" : "nutrina");
    tier.group.scale.setScalar(0.82);
    tier.group.position.set(0.1, 0.02, 0);
    tier.group.rotation.y = Math.PI / 2 + 0.6;
    w.add(tier.group);
    const seil = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 6), new THREE.MeshStandardMaterial({ color: FARBE.dunkel }));
    seil.position.x = -AUSLEGER;
    const haken = new THREE.Group();
    haken.position.x = -AUSLEGER;
    const z = zange(mat);
    const n = kescher(mat);
    n.visible = false;
    haken.add(z.gruppe, n);
    w.add(seil, haken);
    rig.add(w);
    const ausruf = schild("!", { hinter: "#ffd75e", farbe: "#8a2d1a", rand: "#e2573d" });
    ausruf.position.set(0.1, 1.5, 0);
    ausruf.scale.multiplyScalar(0.6);
    ausruf.visible = false;
    w.add(ausruf);
    scene.add(rig);
    return { rig, wagen: w, seil, haken, finger: z.finger, zange: z.gruppe, netz: n, tier, tat: null, bahn: 2, spalte, panneBis: -1, ausruf };
  }
  const kraene = { steg: baueKran("steg"), steg2: baueKran("steg2") };
  // Bahnnummern an der Brücke
  const nummern = Array.from({ length: BAHNEN }, (_, i) => {
    const s = schild(String(i), { hinter: "#fff7e2" });
    s.scale.multiplyScalar(0.42);
    s.position.set(xVon(STEG_SPALTE.steg) + AUSLEGER + 0.75, KRAN_HOCH - 0.1, zVon(i));
    scene.add(s);
    return s;
  });
  // ---------------------------------------------------------------- Takte sichtbar machen
  // Die Streifen schwimmen mit dem Wasser: Jedes Feld ist ein Takt. Der Rahmen am Greifer steht still und leuchtet, wenn ein
  // Feld genau darin liegt. So bleibt der Fluss flüssig, und der Takt ist trotzdem zu sehen.
  const taktGruppe = new THREE.Group();
  scene.add(taktGruppe);
  const FELDER = 16;
  const streifenMat = streifenMaterial();
  const band = new THREE.Mesh(new THREE.PlaneGeometry(FELDER * ZELLE, HALB * 2), streifenMat);
  band.rotation.x = -Math.PI / 2;
  band.position.set(xVon(STEG_SPALTE.steg + 0.5 - FELDER / 2), 0.03, 0);
  streifenMat.map!.repeat.set(FELDER / 2, 1);
  const linien = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false });
  for (let i = 1; i < BAHNEN; i++) {
    const l = new THREE.Mesh(new THREE.PlaneGeometry(FELDER * ZELLE, 0.03), linien);
    l.rotation.x = -Math.PI / 2;
    l.position.set(band.position.x, 0.034, zVon(i - 0.5));
    taktGruppe.add(l);
  }
  taktGruppe.add(band);
  for (let t = 0; t <= STEG_SPALTE.steg; t++) {
    const s = schild(t ? String(t) : "jetzt", t ? { hinter: "#e8f7f8", farbe: "#1f6f80", rand: "#5fc4c8" } : { hinter: "#ffd75e", farbe: "#5a3a10", rand: "#c98f1f" });
    s.scale.multiplyScalar(0.42);
    s.position.set(xVon(STEG_SPALTE.steg - t), UFER + 0.2, HALB + 0.25);
    taktGruppe.add(s);
  }
  const rahmenBau = () => {
    const aussen = new THREE.Shape();
    const [h, d] = [ZELLE / 2, 0.075];
    aussen.moveTo(-h, -h).lineTo(h, -h).lineTo(h, h).lineTo(-h, h).closePath();
    const innen = new THREE.Path();
    innen.moveTo(-h + d, -h + d).lineTo(-h + d, h - d).lineTo(h - d, h - d).lineTo(h - d, -h + d).closePath();
    aussen.holes.push(innen);
    const m = new THREE.Mesh(new THREE.ShapeGeometry(aussen), new THREE.MeshBasicMaterial({ color: "#ffd75e", transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.045;
    scene.add(m);
    return m;
  };
  const rahmen = { steg: rahmenBau(), steg2: rahmenBau() };
  // Bugwelle: ein Streifen Schaum über die ganze Breite, wandert mit dem Wasser
  const schaum = Array.from({ length: 5 }, () => {
    const b = new Bau();
    for (let i = 0; i < 15; i++) b.kugel(0.17 + zufall(i * 3) * 0.09, i % 3 ? "#ffffff" : "#dff4f8", { p: [Math.sin(i * 0.9) * 0.14, 0.03, -HALB + 0.2 + i * 0.4], s: [1.5, 0.8, 1.3] }, 9);
    const m = b.netz(mat);
    m.visible = false;
    scene.add(m);
    return m;
  });
  // Nebel über dem Fluss
  const nebel = new THREE.Group();
  const nebelMat = nebelMaterial();
  for (let i = 0; i < 26; i++) {
    const s = new THREE.Sprite(nebelMat);
    s.position.set(-9 + (i % 9) * 2 + zufall(i) * 1.2, 0.7 + zufall(i * 2) * 0.5, -2.6 + Math.floor(i / 9) * 2.4 + zufall(i * 3));
    s.scale.set(4.2 + zufall(i * 5) * 1.6, 2.2, 1);
    s.userData.x = s.position.x;
    s.renderOrder = 3;
    nebel.add(s);
  }
  nebel.visible = false;
  scene.add(nebel);
  function bewegeTakt(zeit: number) {
    // Feldgrenzen liegen bei ganzen Takten genau eine halbe Spalte neben dem Greifer.
    streifenMat.map!.offset.x = -(((zeit % 2) + 2) % 2) / 2;
    const q = zeit - Math.round(zeit);
    const puls = Math.exp(-((q * 5) ** 2));
    for (const r of ["steg", "steg2"] as const) {
      const k = kraene[r];
      const m = rahmen[r];
      m.visible = k.rig.visible && !lauf;
      m.position.x = xVon(STEG_SPALTE[r]);
      m.position.z = k.wagen.position.z;
      m.scale.setScalar(ruhig ? 1 : 1 + puls * 0.1);
      (m.material as THREE.MeshBasicMaterial).opacity = 0.4 + puls * 0.6;
    }
    const welle = werft?.strecke?.welle;
    const erste = welle ? Math.floor((zeit - 3) / welle) * welle : 0;
    schaum.forEach((m, i) => {
      m.visible = !!welle;
      if (welle) m.position.x = xVon(STEG_SPALTE.steg - (erste + i * welle - zeit));
    });
    if (nebel.visible && !ruhig) nebel.children.forEach((s, i) => { s.position.x = s.userData.x + Math.sin(sekunden * 0.25 + i) * 0.5; });
  }
  const HOCH = -0.5;
  const TIEF = -1.72;
  const spitze = new THREE.Vector3();
  function bewegeKran(k: Kran, zeit: number, dt: number) {
    const t = k.tat;
    const p = t ? klemme(zeit - (t.takt - 0.5)) : 1;
    const bahn = t && t.von !== undefined && t.nach !== undefined ? t.von + (t.nach - t.von) * weich(p) : k.bahn;
    k.wagen.position.z = zVon(bahn);
    const greift = t && (t.name === "grasp" || t.name === "scoop");
    let y = HOCH;
    let auf = 0.12;
    if (greift) {
      k.zange.visible = t.name === "grasp";
      k.netz.visible = t.name === "scoop";
      y = p < 0.5 ? HOCH + (TIEF - HOCH) * weich(p / 0.45) : TIEF + (HOCH - TIEF) * weich((p - 0.55) / 0.45);
      auf = p < 0.48 ? 0.12 + 0.6 * weich(p / 0.3) : 0.72 - 0.6 * weich((p - 0.48) / 0.12);
    }
    const panne = zeit < k.panneBis;
    k.ausruf.visible = panne;
    k.wagen.rotation.z = panne ? Math.sin(zeit * 22) * 0.03 : 0;
    k.haken.position.y = y;
    k.haken.rotation.y = Math.sin(zeit * 0.7) * 0.15;
    k.finger.forEach((f) => { f.rotation.z = auf; });
    k.seil.scale.y = Math.max(0.05, -y - 0.35);
    k.seil.position.y = (y + 0.35) / 2;
    const arbeitet = greift ? Math.sin(p * Math.PI) : 0;
    k.tier.arms.forEach((a, i) => { a.rotation.x = -0.5 - arbeitet * 0.9 + Math.sin(zeit * 3 + i) * 0.06; });
    k.tier.head.rotation.x = 0.12 + arbeitet * 0.2;
    k.tier.tail.forEach(({ joint, y: ruhe }, i) => { joint.rotation.y = ruhe + Math.sin(zeit * 2.2 - i * 0.5) * 0.12; });
    k.tier.tailSkin?.update();
    void dt;
  }
  const amHaken = (k: Kran) => k.haken.getWorldPosition(spitze).add(new THREE.Vector3(0, -0.12, 0));

  // ---------------------------------------------------------------- Teilchen
  const tropfen = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 6, 5), new THREE.MeshBasicMaterial({ color: "#eafcff" }), 90);
  const splitter = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.09), new THREE.MeshStandardMaterial({ color: FARBE.glasHell, flatShading: true }), 40);
  const konfetti = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.16, 0.1), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 220);
  const farbenKonfetti = [FARBE.rot, FARBE.gelb, FARBE.petrol, FARBE.weiss, "#f08aa0"].map((f) => new THREE.Color(f));
  const wolken: { netz: THREE.InstancedMesh; teile: Teilchen[]; naechstes: number }[] = [tropfen, splitter, konfetti].map((netz) => {
    netz.frustumCulled = false;
    const teile = Array.from({ length: netz.count }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), leben: 0, dreh: 0 }));
    teile.forEach((_, i) => netz.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0)));
    if (netz === konfetti) teile.forEach((_, i) => netz.setColorAt(i, farbenKonfetti[i % farbenKonfetti.length]));
    scene.add(netz);
    return { netz, teile, naechstes: 0 };
  });
  function streue(art: 0 | 1 | 2, p: THREE.Vector3, n: number, kraft = 1) {
    if (ruhig) return;
    const w = wolken[art];
    for (let i = 0; i < n; i++) {
      const t = w.teile[w.naechstes++ % w.teile.length];
      const a = Math.random() * 6.28;
      t.p.copy(p);
      t.v.set(Math.cos(a) * (0.6 + Math.random()) * kraft, (2 + Math.random() * 2) * kraft, Math.sin(a) * (0.6 + Math.random()) * kraft);
      t.leben = art === 2 ? 2.6 : 0.8;
      t.dreh = Math.random() * 6;
    }
  }
  const M = new THREE.Matrix4();
  const DREH = new THREE.Quaternion();
  const EULER = new THREE.Euler();
  const EINS = new THREE.Vector3(1, 1, 1);
  const NULL = new THREE.Matrix4().makeScale(0, 0, 0);
  function bewegeTeilchen(dt: number) {
    wolken.forEach(({ netz, teile }, art) => {
      let etwas = false;
      teile.forEach((t, i) => {
        if (t.leben <= 0) return;
        etwas = true;
        t.leben -= dt;
        t.v.y -= (art === 2 ? 3 : 9) * dt;
        if (art === 2) t.v.multiplyScalar(1 - 0.8 * dt);
        t.p.addScaledVector(t.v, dt);
        t.dreh += dt * 6;
        netz.setMatrixAt(i, t.leben <= 0 ? NULL : M.compose(t.p, DREH.setFromEuler(EULER.set(t.dreh, t.dreh * 0.7, 0)), EINS));
      });
      if (etwas) netz.instanceMatrix.needsUpdate = true;
    });
  }

  // ---------------------------------------------------------------- Lager
  const stapel = Object.fromEntries((Object.keys(VORRAT) as Gut[]).map((g) => {
    const m = g === "bernstein" ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, emissive: "#ff7b00", emissiveIntensity: 0.25 }) : g === "messing" ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.25 }) : mat;
    const netz = new THREE.InstancedMesh(vorratGeometrie(g), m, 24);
    netz.castShadow = netz.receiveShadow = true;
    netz.frustumCulled = false;
    const palette = new Bau().quader(1.62, 0.05, 1.45, FARBE.sand, { p: [0, 0, 0] }, 0.02).quader(1.45, 0.07, 1.25, FARBE.holz, { p: [0, 0.05, 0] }).quader(1.45, 0.05, 0.12, FARBE.holzDunkel, { p: [0, 0.1, -0.5] }).quader(1.45, 0.05, 0.12, FARBE.holzDunkel, { p: [0, 0.1, 0.5] }).netz(mat);
    const gruppe = new THREE.Group();
    gruppe.position.set(VORRAT[g].x, UFER + 0.04, VORRAT_Z);
    gruppe.add(palette, netz);
    scene.add(gruppe);
    for (let i = 0; i < 24; i++) {
      const v = new THREE.Vector3();
      const e = new THREE.Euler();
      if (g === "holz") {
        let reihe = 0;
        let rest = i;
        while (rest >= 5 - reihe && reihe < 4) rest -= 5 - reihe++;
        const vorn = i >= 15 ? 1 : 0;
        if (vorn) { reihe = 0; rest = i - 15; }
        v.set((rest - (4 - reihe) / 2) * 0.265, 0.22 + reihe * 0.225, 0);
        if (vorn) v.set((rest - 4) * 0.265 * 0.5, 0.22 + 0.225 * 5 + (rest % 2) * 0.02, 0);
      } else if (g === "flasche") v.set(((i % 6) - 2.5) * 0.23, 0.1, (Math.floor(i / 6) - 1.5) * 0.28);
      else if (g === "fass") v.set(((i % 3) - 1) * 0.47, 0.08 + Math.floor(i / 6) * 0.58, (Math.floor((i % 6) / 3) - 0.5) * 0.5);
      else if (g === "messing") v.set(((i % 4) - 1.5) * 0.32, 0.17 + Math.floor(i / 8) * 0.2, (Math.floor((i % 8) / 4) - 0.5) * 0.54);
      else if (g === "plan") v.set(((i % 6) - 2.5) * 0.17, 0.16 + Math.floor(i / 6) * 0.14, 0);
      else if (g === "baugruppe") v.set(((i % 3) - 1) * 0.5, 0.08 + Math.floor(i / 6) * 0.54, (Math.floor((i % 6) / 3) - 0.5) * 0.54);
      else { const a = i * 2.4; const r = 0.1 * Math.sqrt(i) * 1.15; v.set(Math.cos(a) * r, 0.2 + Math.max(0, 0.45 - r) * 0.9, Math.sin(a) * r); e.set(i, i * 2, 0); }
      netz.setMatrixAt(i, new THREE.Matrix4().compose(v, new THREE.Quaternion().setFromEuler(e), EINS));
    }
    return [g, { gruppe, netz, puls: 0 }];
  })) as unknown as Record<Gut, { gruppe: THREE.Group; netz: THREE.InstancedMesh; puls: number }>;
  const stueckZahl = (n: number) => (n <= 8 ? n : Math.min(24, 8 + Math.floor(Math.sqrt(n - 8) * 1.4)));
  function zeigeLager(w: Werft) {
    for (const g of Object.keys(stapel) as Gut[]) {
      stapel[g].gruppe.visible = VORRAT[g].ab === null || hat(w, VORRAT[g].ab!);
      stapel[g].netz.count = stueckZahl(w.lager[g]);
    }
  }
  const lagerOrt = (g: Gut) => new THREE.Vector3(VORRAT[g].x, UFER + 0.7, VORRAT_Z);

  // ---------------------------------------------------------------- Werkstatt
  const werk = new THREE.Group();
  werk.position.copy(WERK);
  scene.add(werk);
  const werkHaus = werkstatt().netz(mat);
  const platzhalter = bauplatz().netz(mat);
  const werker = helfer(mat, FARBE.petrol);
  werker.gruppe.position.set(0.5, 0.14, -1.62);
  werker.gruppe.scale.setScalar(1.4);
  const schlange = Array.from({ length: 6 }, (_, i) => {
    const m = new THREE.Mesh(dingGeo.Kiste, mat);
    m.castShadow = m.receiveShadow = true;
    m.position.set(i === 0 ? -0.55 : -1.55 - ((i - 1) % 2) * 0.68, i === 0 ? 1.09 : 0.42 + Math.floor((i - 1) / 2) * 0.52, i === 0 ? -0.85 : -0.95 + ((i - 1) % 2) * 0.12);
    return m;
  });
  const teilNetz = new THREE.Mesh(new THREE.BufferGeometry(), mat);
  teilNetz.castShadow = true;
  teilNetz.position.set(1.0, 0.86, -0.72);
  werk.add(werkHaus, werker.gruppe, ...schlange, teilNetz, platzhalter);
  let teilName = "";
  let teilTakt = -9;
  const tafeln: Record<"zahl" | "zettel" | "teil", { text: string; s: THREE.Sprite | null }> = { zahl: { text: "", s: null }, zettel: { text: "", s: null }, teil: { text: "", s: null } };
  function tafel(art: keyof typeof tafeln, text: string, stil?: Parameters<typeof schild>[1]) {
    const t = tafeln[art];
    const id = text + (stil?.hinter ?? "");
    if (t.text === id) return;
    if (t.s) weg(t.s);
    t.text = id;
    t.s = null;
    if (!text) return;
    t.s = schild(text, stil);
    const [x, y, z, g] = art === "zahl" ? [-0.75, 1.8, -0.6, 0.5] : art === "zettel" ? [1.75, 1.2, -0.3, 0.42] : [1.25, 1.75, -0.6, 0.36];
    t.s.position.set(x, y, z);
    t.s.scale.multiplyScalar(g);
    werk.add(t.s);
  }
  function zeigeWerkstatt(w: Werft) {
    const da = hat(w, "werkbank");
    werkHaus.visible = werker.gruppe.visible = da;
    platzhalter.visible = !da && hat(w, "jolle");
    schlange.forEach((m, i) => { m.visible = da && i < w.kisten.length; });
    if (da) tafel("zettel", w.post.length ? zettelVon(w, w.post[0]) : "", { hinter: "#fff4d6", rand: "#e5ab35" });
  }

  // ---------------------------------------------------------------- Schiff auf der Helling
  const schiffGruppe = new THREE.Group();
  schiffGruppe.position.set(HELLING.x, UFER + 0.28, HELLING.z);
  scene.add(schiffGruppe);
  let schiffNetz: THREE.Mesh | null = null;
  let schiffId = "";
  let lauf: { t: number; id: string; fertig: () => void } | null = null;
  function vorgaenger(id: string, set = new Set<string>()): Set<string> {
    for (const v of ausbau(id)!.von) if (!set.has(v)) { set.add(v); vorgaenger(v, set); }
    return set;
  }
  function zeigeSchiff(w: Werft) {
    if (lauf) return;
    const naechstes = SCHIFFE.find((id) => !hat(w, id));
    let id = "";
    let f = 0;
    if (naechstes) {
      const davor = SCHIFFE[SCHIFFE.indexOf(naechstes) - 1];
      const wege = [...vorgaenger(naechstes)].filter((v) => !davor || (v !== davor && !vorgaenger(davor).has(v)));
      const preis = Object.entries(ausbau(naechstes)!.preis) as [Gut, number][];
      const gespart = preis.reduce((n, [g, k]) => n + Math.min(1, w.lager[g] / k), 0) / Math.max(1, preis.length);
      f = 0.1 + (wege.filter((v) => hat(w, v)).length / Math.max(1, wege.length)) * (preis.length ? 0.62 : 0.89) + gespart * 0.27;
      f = Math.floor(f * 24) / 24;
      id = `${naechstes}|${f}`;
    }
    if (id === schiffId) return;
    schiffId = id;
    schiffNetz?.geometry.dispose();
    schiffNetz?.removeFromParent();
    schiffNetz = naechstes ? schiff(naechstes, f).netz(mat) : null;
    schiffGruppe.position.set(HELLING.x, UFER + 0.28, HELLING.z);
    schiffGruppe.rotation.set(0, 0, 0);
    if (schiffNetz) schiffGruppe.add(schiffNetz);
  }
  /** Die Portalkräne rollen auseinander und machen dem Schiff Platz (k = 1). */
  function platzMachen(k: number) {
    kraene.steg.rig.position.x = xVon(STEG_SPALTE.steg) + AUSLEGER + k * 10;
    kraene.steg2.rig.position.x = xVon(STEG_SPALTE.steg2) + AUSLEGER - k * 4.5;
    nummern.forEach((s) => { s.material.opacity = 1 - k; });
  }
  function bewegeSchiff(dt: number) {
    if (!lauf) return;
    lauf.t += dt;
    const t = lauf.t;
    const hinein = weich((t - 0.9) / 1.6);
    schiffGruppe.position.set(HELLING.x + Math.max(0, t - 2.8) ** 2 * 0.9, UFER + 0.28 - hinein * 0.62 + Math.sin(t * 2.4) * 0.03 * hinein, HELLING.z + hinein * (0 - HELLING.z));
    schiffGruppe.rotation.x = Math.sin(hinein * Math.PI) * 0.12;
    if (t > 0.05 && t < 2.2 && Math.random() < 0.6) streue(2, new THREE.Vector3(HELLING.x - 2.5 + Math.random() * 5, 3.4, HELLING.z + Math.random() * 3), 5, 0.8);
    if (t > 1.6 && t < 2.3) streue(0, new THREE.Vector3(HELLING.x - 2 + Math.random() * 4, 0.2, -1 + Math.random() * 2), 5, 1.2);
    platzMachen(weich(t / 1.3) * (1 - weich((t - 5.6) / 0.9)));
    if (t > 6.5 || ruhig) {
      platzMachen(0);
      const { fertig } = lauf;
      lauf = null;
      schiffId = "-";
      fertig();
    }
  }

  // ---------------------------------------------------------------- Kamera
  let aktuell: Sicht = "fluss";
  let fahrt: { t: number; p0: THREE.Vector3; z0: THREE.Vector3; p1: THREE.Vector3; z1: THREE.Vector3 } | null = null;
  function sicht(name: Sicht, sofort = false) {
    aktuell = name;
    const p0 = camera.position.clone();
    const z0 = controls.target.clone();
    const kasten = (a: [number, number, number], b: [number, number, number]) => new THREE.Box3(new THREE.Vector3(...a), new THREE.Vector3(...b));
    // Schmaler Streifen (viel Platz fürs Programm): näher heran, dafür nur die Spalten vor den Greifern
    const seite = (camera as THREE.PerspectiveCamera).aspect;
    // Ist die Welt hoch, liegt oben links die Auftragskarte: Der Fluss rückt darunter.
    const tief = 2 * weich((1.15 - seite) / 0.35);
    if (name === "fluss") stage!.fit(kasten([-7.1 + 5.7 * weich((1.05 - seite) / 0.45), 0, -6.3 - tief], [6.9, 1.2, 5.6 - tief]), new THREE.Vector3(0.12, 0.98, 1), 0.1);
    else if (name === "werkbank") stage!.fit(kasten([WERK.x - 2.7, UFER, WERK.z - 2.6], [WERK.x + 2.6, UFER + (seite < 1.3 ? 4 : 2.3), WERK.z + 0.4]), new THREE.Vector3(0.12, 0.5, 1), 0.2);
    else if (name === "schiff") stage!.fit(kasten([HELLING.x - 3.4, 0, HELLING.z - 1.2], [HELLING.x + 3.6, 3.4, 1.4]), new THREE.Vector3(0.3, 0.5, 1), 0.3);
    else {
      const [bw, bh] = [(netzMass.breite * PLATZ) / 2 + 0.3, (netzMass.hoehe * PLATZ) / 2 + 0.3];
      stage!.fit(kasten([SEE.x - bw, 0, SEE.z - bh - (seite < 1.3 ? bh * 1.5 : 0)], [SEE.x + bw, 0.8, SEE.z + bh]), new THREE.Vector3(0.08, 1.15, 1), 0.2);
    }
    if (sofort || ruhig) { fahrt = null; return; }
    fahrt = { t: 0, p0, z0, p1: camera.position.clone(), z1: controls.target.clone() };
    camera.position.copy(p0);
    controls.target.copy(z0);
  }
  function bewegeKamera(dt: number) {
    if (!fahrt) return;
    fahrt.t += dt / 0.9;
    const t = weich(fahrt.t);
    camera.position.lerpVectors(fahrt.p0, fahrt.p1, t);
    controls.target.lerpVectors(fahrt.z0, fahrt.z1, t);
    camera.lookAt(controls.target);
    if (fahrt.t >= 1) { fahrt = null; controls.update(); }
  }

  // ---------------------------------------------------------------- Ablauf
  let sekunden = 0;
  function setze(w: Werft) {
    faenge.forEach((f) => gibZurueck(f.mesh, f.ding));
    faenge = [];
    zeigeFluss(w);
    zeigeAusbauten(w);
    zeigeLager(w);
    zeigeWerkstatt(w);
    zeigeSchiff(w);
    baueSee(w);
    flossVon = flossNach = w.floss.ort;
    flossTakt = -9;
    kraene.steg.bahn = w.bahn.steg;
    kraene.steg2.bahn = w.bahn.steg2;
    kraene.steg.tat = kraene.steg2.tat = null;
    kraene.steg.panneBis = kraene.steg2.panneBis = -1;
  }
  function zeigeAusbauten(w: Werft) {
    kraene.steg2.rig.visible = hat(w, "steg2");
    nummern.forEach((s) => { s.visible = hat(w, "schienen"); });
    nebel.visible = !!w.strecke?.nebel;
    seeGruppe.visible = hat(w, "floss");
  }

  let letzteTafel = 0;
  function schritt(w: Werft, taten: readonly Tat[], leise: boolean) {
    for (const t of taten) {
      if (t.roboter === "steg" || t.roboter === "steg2") {
        const k = kraene[t.roboter];
        k.tat = t;
        k.bahn = t.nach ?? k.bahn;
        if (t.dauer > 1) k.panneBis = t.takt + t.dauer - 0.5;
        const e = t.key ? imFluss.get(t.key) : undefined;
        if (e && t.name !== "moveUp" && t.name !== "moveDown" && w.weg.includes(t.key!)) {
          if (leise) entferne(t.key!);
          else {
            imFluss.delete(t.key!);
            const gut = t.plus && (Object.keys(t.plus)[0] as Gut);
            faenge.push({ mesh: e.mesh, ding: e.s.ding, kran: k, takt: t.takt, von: null, ziel: gut ? lagerOrt(gut) : t.ding === "Kiste" && t.ok ? WERK.clone().add(new THREE.Vector3(-1.7, 1, -0.9)) : null });
          }
        }
      } else if (t.roboter === "werkbank") {
        werkTakt = t.takt;
        if (leise && sekunden - letzteTafel < 0.25) continue;
        letzteTafel = sekunden;
        if (t.name === "tryNumber" && t.zahl !== undefined) {
          const offen = !!t.plus?.messing;
          tafel("zahl", `${t.zahl}${offen ? "  offen!" : w.letzter === "klein" ? "  zu klein" : w.letzter === "gross" ? "  zu groß" : ""}`, offen ? { hinter: "#d8f5c8", rand: "#4d9b45", farbe: "#23561f" } : { hinter: "#fff7e2", rand: w.letzter === "klein" ? "#3a7bb8" : "#e2573d" });
          if (offen) streue(2, WERK.clone().add(new THREE.Vector3(0, 1.4, -0.8)), 14, 0.5);
        } else if (t.name === "craft" && t.teil && t.ok) {
          teilTakt = t.takt;
          if (t.teil !== teilName) { teilName = t.teil; teilNetz.geometry.dispose(); teilNetz.geometry = teilGeometrie(t.teil); }
          tafel("teil", t.teil, t.plus?.baugruppe ? { hinter: "#d8f5c8", rand: "#4d9b45", farbe: "#23561f" } : undefined);
          if (t.plus?.baugruppe) streue(2, HELLING.clone().add(new THREE.Vector3(0, 1.6, 0)), 20, 0.7);
        } else if (!t.ok) tafel("zahl", t.name === "craft" ? "fehlt" : "?", { hinter: "#ffd9cf", rand: "#e2573d", farbe: "#8a2d1a" });
      } else if (t.name === "sailTo") {
        flossVon = t.von ?? w.floss.ort;
        flossNach = t.nach ?? flossVon;
        flossTakt = t.takt;
        flossFund = !!t.plus?.bernstein;
        if (flossFund && !leise) stapel.bernstein.puls = 1;
      }
      if (t.plus) for (const g of Object.keys(t.plus) as Gut[]) stapel[g].puls = 1;
    }
    zeigeFluss(w);
    zeigeLager(w);
    zeigeWerkstatt(w);
    zeigeSchiff(w);
    // Karte wechselt erst, wenn das Floß angekommen ist
    if (!flossFund || leise) baueSee(w);
    else neueKarte = w;
  }
  let neueKarte: Werft | null = null;
  let werkTakt = -9;
  let zielPlatz = -1;

  function bild(zeit: number, dt: number) {
    sekunden += dt;
    const fluss3 = ruhig ? Math.round(zeit) : zeit;
    fluss.uniforms.weg.value = zeit * ZELLE;
    fluss.uniforms.zeit.value = sekunden;
    see.uniforms.zeit.value = sekunden;
    see.uniforms.weg.value = sekunden * 0.12;
    for (const e of imFluss.values()) {
      schwimmt(e, fluss3);
    }
    bewegeTakt(fluss3);
    bewegeKran(kraene.steg, fluss3, dt);
    bewegeKran(kraene.steg2, fluss3, dt);
    faenge = faenge.filter((f) => {
      const p = fluss3 - f.takt;
      if (p < 0) { schwimmt({ mesh: f.mesh, s: { key: "", ding: f.ding, bahn: f.kran.bahn, spalte: 0, ankunft: f.takt + STEG_SPALTE.steg - f.kran.spalte }, phase: 1 }, fluss3); return true; }
      if (!f.von) {
        f.von = amHaken(f.kran).clone();
        streue(0, new THREE.Vector3(f.von.x, 0.1, f.von.z), 9);
        if (!f.ziel) { if (f.ding === "Flasche") streue(1, new THREE.Vector3(f.von.x, 0.2, f.von.z), 12); gibZurueck(f.mesh, f.ding); return false; }
      }
      if (p < 0.5) { f.mesh.position.copy(amHaken(f.kran)); f.mesh.rotation.z *= 0.9; return true; }
      const q = (p - 0.5) / 0.85;
      if (q >= 1) { gibZurueck(f.mesh, f.ding); return false; }
      if (q <= 0.04) f.von = amHaken(f.kran).clone();
      f.mesh.position.lerpVectors(f.von, f.ziel!, weich(q));
      f.mesh.position.y += Math.sin(q * Math.PI) * 1.5;
      f.mesh.rotation.x += dt * 5;
      f.mesh.scale.setScalar(1 - 0.35 * q);
      return true;
    });
    for (const s of Object.values(stapel)) {
      s.puls = Math.max(0, s.puls - dt * 3);
      s.gruppe.scale.setScalar(1 + Math.sin(s.puls * Math.PI) * 0.09);
    }
    // Werkbank-Roboter
    const a = klemme(zeit - (werkTakt - 0.5));
    werker.arme.forEach((arm, i) => { arm.rotation.x = -0.75 - Math.sin(a * Math.PI) * (i ? 0.75 : 0.45); });
    werker.kopf.rotation.y = Math.sin(sekunden * 0.8) * 0.15;
    teilNetz.visible = werkHaus.visible && zeit - teilTakt < 2.2;
    teilNetz.scale.setScalar(0.4 + 0.6 * weich((zeit - teilTakt + 0.5) * 2));
    teilNetz.rotation.y = sekunden * 0.7;
    if (tafeln.teil.s && zeit - teilTakt > 2.5) tafel("teil", "");
    if (tafeln.zahl.s && zeit - werkTakt > 3) tafel("zahl", "");
    // Floß
    if (seeGruppe.visible) {
      const p = klemme(zeit - (flossTakt - 0.5));
      if (neueKarte && p >= 1) { baueSee(neueKarte); neueKarte = null; }
      const von = platzOrt(flossVon, netzMass.breite, netzMass.hoehe);
      const nach = platzOrt(flossNach, netzMass.breite, netzMass.hoehe);
      flossGruppe.position.lerpVectors(von, nach, weich(p)).setY(0.12 + Math.sin(sekunden * 1.7) * 0.03);
      if (von.distanceToSquared(nach) > 0.1) {
        const soll = Math.atan2(nach.x - von.x, nach.z - von.z);
        let d = soll - flossGruppe.rotation.y;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        flossGruppe.rotation.y += d * Math.min(1, dt * 9);
      }
      flossGruppe.rotation.z = Math.sin(sekunden * 1.3) * 0.03;
      flossRig.arme.forEach((arm, i) => { arm.rotation.x = -0.5 + Math.sin(sekunden * 4 + i * 3) * (p < 1 ? 0.5 : 0.05); });
      const o = platzOrt(zielPlatz, netzMass.breite, netzMass.hoehe);
      bernstein.position.copy(o);
      bernsteinKern.position.y = 0.8 + Math.sin(sekunden * 2.2) * 0.08;
      bernsteinKern.rotation.y = sekunden;
      schein.scale.setScalar(1 + Math.sin(sekunden * 3) * 0.06);
    }
    bewegeTeilchen(Math.min(dt, 0.05));
    bewegeSchiff(Math.min(dt, 0.05));
    bewegeKamera(Math.min(dt, 0.05));
    renderer.render(scene, camera);
  }
  const mitZiel = (w: Werft) => { zielPlatz = flossZiel(w); };

  sicht("fluss", true);
  return {
    setze: (w) => { setze(w); mitZiel(w); },
    schritt: (w, taten, leise) => { schritt(w, taten, leise); mitZiel(w); },
    bild,
    sicht,
    streifen: (an) => { taktGruppe.visible = an; },
    jubel: () => { const p = new THREE.Vector3(xVon(STEG_SPALTE.steg) + 0.4, KRAN_HOCH + 1.2, kraene.steg.wagen.position.z); if (aktuell === "werkbank") p.copy(WERK).add(new THREE.Vector3(0, 2, -0.6)); else if (aktuell === "kanal") p.copy(seeGruppe.position).add(flossGruppe.position).add(new THREE.Vector3(0, 1.4, 0)); for (let i = 0; i < 5; i++) streue(2, p, 14, 1); },
    stapellauf(id, fertig) {
      schiffNetz?.geometry.dispose();
      schiffNetz?.removeFromParent();
      schiffNetz = schiff(id, 1, true).netz(mat);
      schiffGruppe.add(schiffNetz);
      schiffGruppe.position.set(HELLING.x + (schiffLaenge(id) > 5 ? -0.2 : 0), UFER + 0.28, HELLING.z);
      lauf = { t: 0, id, fertig };
      sicht("schiff");
    },
    dispose() {
      Object.values(frei).flat().forEach((m) => m.removeFromParent());
      Object.values(dingGeo).forEach((g) => g.dispose());
      stage.dispose();
    },
  };
}
