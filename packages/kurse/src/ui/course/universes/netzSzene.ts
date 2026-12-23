/**
 * Netzwerkzentrale: das Diorama. Häuser, Leitungen und Verteilstation stehen nach `netzOrte.ts`; `zeige` lässt zu jedem neuen Ereignis der
 * Welt ein Päckchen oder einen Brief fahren und stellt danach den Zustand genau so hin, wie er in der Welt steht. Ein neues Ereignis (oder
 * Zurücksetzen) bricht die laufende Fahrt ab, der Stand stimmt trotzdem immer.
 */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { NetzEreignis, NetzSetup, NetzState } from "../../../course/universes/netz";
import { baum, Bau, blume, busch, FARBE, fels, klemme, laterne, leuchtMaterial, misch, Regie, schein, schilf, stimmung, verlauf, wasserMaterial, weltMaterial, wiese, wolke, zaun, zufall, type V3 } from "../welt";
import { auslauf, BAND_OBEN, brief, fahnenmast, fahnentuch, feld, fluegel, GERAET_OBEN, haus, HOEHE, korb, laufband, leitung, MAST, MUEHLE, muehle, paeckchen, rohrbahn, sattel, SCHIRM, verteiler, weiche } from "./netzModelle";
import { anschlussVon, briefArt, lageFuer, schilder, vorderstesFehlt, wartend, type BriefArt, type Lage, type Marke, type Ort } from "./netzOrte";
import { Schilder } from "./netzSchilder";
import { createStage, type Stage } from "./stage3d";
import { WeltFigur } from "./weltFigur";

type Weg = (t: number) => THREE.Vector3;
interface Fuhre { stoff: "paket" | "brief"; weg: Weg; von: number; bis: number; text?: string; bleibt?: boolean }

const ABSTAND = 0.8;
/** Ruhestellung der Weiche: Der Pfeil zeigt nach vorn, dort ist kein Anschluss. */
const RUHE = -Math.PI / 2;
const SICHTBAR = 9;
/** Plätze in der Schar der Päckchen: unterwegs, auf dem Band, abgelegt */
const [UNTERWEGS, BAND, STAPEL] = [0, 5, 5 + SICHTBAR + 1];
const SCHLECHT = new THREE.Color("#ff9b86");
const HELL = new THREE.Color("#ffffff");
const SCHIRM_FARBE: Record<Marke | "ruhe", string> = { ruhe: "#2c6d84", gut: "#8df0b4", schlecht: "#ff7f68", aktiv: "#d9a93f" };

const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const wurf = (a: THREE.Vector3, b: THREE.Vector3, h: number): Weg => (t) => v3(misch(a.x, b.x, t), misch(a.y, b.y, t) + Math.sin(Math.PI * t) * h, misch(a.z, b.z, t));
/** Teilwege hintereinander, je mit ihrem Anteil an der Zeit */
const nacheinander = (...teile: [Weg, number][]): Weg => {
  const summe = teile.reduce((s, [, n]) => s + n, 0);
  return (t) => {
    let rest = t * summe;
    for (const [weg, n] of teile) {
      if (rest <= n) return weg(n ? rest / n : 1);
      rest -= n;
    }
    return teile[teile.length - 1][0](1);
  };
};

/** Viele gleiche Dinge in einem Zeichenaufruf */
class Schar {
  readonly netz: THREE.InstancedMesh;
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  constructor(modell: Bau, mat: THREE.Material, private zahl: number, szene: THREE.Scene) {
    this.netz = new THREE.InstancedMesh(modell.geometrie(), mat, zahl);
    this.netz.castShadow = this.netz.receiveShadow = true;
    this.netz.frustumCulled = false;
    for (let i = 0; i < zahl; i++) this.netz.setColorAt(i, HELL);
    this.leere();
    szene.add(this.netz);
  }
  setze(i: number, ort: THREE.Vector3, { dreh = 0, kipp = 0, s = 1, schlecht = false }: { dreh?: number; kipp?: number; s?: number; schlecht?: boolean } = {}): void {
    if (i >= this.zahl) return;
    this.netz.visible = true;
    this.netz.setMatrixAt(i, this.m.compose(ort, this.q.setFromEuler(new THREE.Euler(0, dreh, kipp)), v3(s, s, s)));
    this.netz.setColorAt(i, schlecht ? SCHLECHT : HELL);
    this.netz.instanceMatrix.needsUpdate = true;
    if (this.netz.instanceColor) this.netz.instanceColor.needsUpdate = true;
  }
  weg(i: number): void {
    this.netz.setMatrixAt(i, this.m.makeScale(0, 0, 0));
    this.netz.instanceMatrix.needsUpdate = true;
  }
  leere(von = 0, bis = this.zahl): void {
    for (let i = von; i < bis; i++) this.weg(i);
    if (bis - von === this.zahl) this.netz.visible = false;
  }
}

/** Im See kleiner als 1, am Ufer 1 */
const imSee = (see: NonNullable<Lage["see"]>, x: number, z: number): number => {
  const [dx, dz] = [(x - see.x) / see.rx, (z - see.z) / see.rz];
  const w = Math.atan2(dz, dx);
  return Math.hypot(dx, dz) / (1 + 0.07 * Math.sin(w * 3 + 0.6) + 0.045 * Math.sin(w * 5));
};
const WASSER = -0.12;
/** Größe des Briefs auf der Station */
const BRIEF = 1.5;

export class NetzSzene {
  private regie: Regie;
  private tafeln: Schilder;
  private lage: Lage;
  private mat = weltMaterial();
  private scheiben = weltMaterial({ roughness: 0.3 });
  private pakete: Schar;
  private briefe = new Map<BriefArt, Schar>();
  private figur: WeltFigur;
  private orte = new Map<string, Ort>();
  private kurven: THREE.CatmullRomCurve3[] = [];
  private fahnen = new Map<string, THREE.Object3D>();
  private schirme = new Map<string, THREE.MeshStandardMaterial>();
  private lichter = new Map<string, THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>>();
  private scheibe?: THREE.Mesh;
  private ende: () => void;
  private lauf = 0;
  private beschaeftigt = false;
  /** Die ersten Päckchen treffen gerade ein (nur Schau, der Lauf wartet nicht darauf). */
  private einlauf = false;
  private stand?: NetzState;
  private ausgabe?: unknown;
  private anteil = 1;
  private oben = 58;
  private beobachter: ResizeObserver;
  private abend: THREE.Object3D[] = [];
  private rad?: THREE.Object3D;

  static baue(element: HTMLElement, schicht: HTMLElement, setup: NetzSetup, melde: (busy: boolean) => void): NetzSzene | null {
    const lage = lageFuer(setup);
    const stage = lage && createStage(element, { background: FARBE.himmel, view: v3(0, 0.86, 1), rotate: "limited", randlos: true });
    return stage ? new NetzSzene(stage, element, schicht, setup, lage, melde) : null;
  }

  private constructor(readonly stage: Stage, element: HTMLElement, schicht: HTMLElement, private setup: NetzSetup, lage: Lage, private melde: (busy: boolean) => void) {
    this.lage = lage;
    stage.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    this.regie = new Regie(stage);
    this.tafeln = new Schilder(schicht);
    for (const o of lage.orte) this.orte.set(o.id, o);
    this.pakete = new Schar(paeckchen(), this.mat, STAPEL + 10, stage.scene);
    for (const art of setup.inhaltSpalte ? (["offen", "zu"] as const) : (["aussen"] as const)) this.briefe.set(art, new Schar(brief(art), this.mat, 2, stage.scene));
    this.figur = new WeltFigur({ render: () => { if (this.regie.ruhig) stage.render(); } });
    const wasser = this.gelaende();
    this.haeuser();
    this.stelleFigur();
    this.ende = stimmung(stage, { dunst: [30, 62], bei: (a) => this.daemmere(a, wasser) });
    const wolken = this.wolken();
    const rad = this.rad;
    this.regie.immer((zeit) => {
      if (rad) rad.rotation.z = zeit * 0.5;
      wolken.position.x = Math.sin(zeit * 0.03) * 3;
      if (wasser) { wasser.uniforms.zeit.value = zeit; wasser.uniforms.weg.value = zeit * 0.08; }
    });
    const lies = () => {
      this.oben = parseFloat(getComputedStyle(element).getPropertyValue("--w-oben")) || 0;
      this.tafeln.neuMessen();
    };
    this.beobachter = new ResizeObserver(() => { lies(); this.zeichne(); });
    this.beobachter.observe(element);
    lies();
    // Die Größe kommt vom Zeichner selbst: So passen Schilder und Bild auch in dem Bild zusammen, in dem sich die Fläche ändert.
    const flaeche = new THREE.Vector2();
    stage.scene.onBeforeRender = (r, _s, kamera) => {
      r.getSize(flaeche);
      this.tafeln.folge(kamera, flaeche.x * this.anteil, flaeche.y, this.oben + 2, flaeche.x);
    };
    this.rahme(1);
  }
  /** Bildausschnitt: Das Diorama füllt den linken `anteil` der Breite, rechts liegen dann die Karten. */
  rahme(anteil: number): void {
    this.anteil = anteil;
    this.tafeln.neuMessen();
    const [x0, x1, h, z0, z1] = this.lage.kasten;
    this.stage.fit(new THREE.Box3(v3(x0, 0, z0), v3(x0 + (x1 - x0) / anteil, h, z1)), anteil < 1 ? v3(0, 1.05, 1) : undefined, 0.15);
  }

  // ---------------------------------------------------------------- Aufbau

  private gelaende(): THREE.ShaderMaterial | undefined {
    const { stage, lage, mat } = this;
    const { see } = lage;
    const huegel = lage.kasten[3] - 6.5;
    const boden = wiese(76, 58, mat, {
      feld: see ? 0.5 : 1,
      hoehe: (x, z) => {
        if (see && imSee(see, x, z) < 1.12) return -0.62 * klemme((1.12 - imSee(see, x, z)) / 0.3);
        return z < huegel ? Math.min(3.4, (huegel - z) * 0.24) * (0.7 + 0.3 * Math.sin(x * 0.22)) : 0;
      },
    });
    let wasser: THREE.ShaderMaterial | undefined;
    if (see) {
      // Sandiges Ufer: Farben der Wiese am Seerand ersetzen
      const [p, c, sand] = [boden.geometry.attributes.position, boden.geometry.attributes.color, new THREE.Color(FARBE.sand)];
      const f = new THREE.Color();
      for (let i = 0; i < p.count; i++) {
        const d = imSee(see, p.getX(i), p.getZ(i));
        if (d < 1.3) { f.fromBufferAttribute(c as THREE.BufferAttribute, i).lerp(sand, klemme((1.3 - d) / 0.1)); c.setXYZ(i, f.r, f.g, f.b); }
      }
      wasser = wasserMaterial();
      const flaeche = new THREE.Mesh(new THREE.PlaneGeometry(see.rx * 2.5, see.rz * 2.55), wasser);
      flaeche.rotation.x = -Math.PI / 2;
      flaeche.position.set(see.x, WASSER, see.z);
      stage.scene.add(flaeche);
    }
    stage.scene.add(boden);

    const b = new Bau();
    const [x0, x1, , z0, z1] = lage.kasten;
    for (let i = 0; i < 30; i++) {
      const [x, z] = [-23 + i * 1.6 + zufall(i) * 0.8, z0 - 3.4 - zufall(i + 40) * 4.5];
      baum(b, x, z, z < huegel ? (huegel - z) * 0.17 : 0, 1.05 + zufall(i * 3) * 0.6, i * 2 + (zufall(i) > 0.5 ? 1 : 0));
    }
    // Seiten und Vordergrund rahmen das Bild, stehen aber nie vor einem Haus.
    for (const [i, [x, z]] of ([[x0 - 3.4, z0 + 1], [x0 - 4.6, z0 + 3.4], [x1 + 2.6, z0 + 0.6], [x1 + 3.4, z0 + 3], [x1 + 3, z1 - 0.4], [x1 + 5.2, z1 + 0.6], [x0 - 6, z1 - 3.6]] as const).entries()) baum(b, x, z, 0, 1.15 + zufall(i) * 0.4, i + 1);
    for (let i = 0; i < 12; i++) busch(b, misch(x0 - 3, x1 + 3, zufall(i * 11 + 5)), z0 - 1.7 - zufall(i + 9) * 1.6, 0, 0.8 + zufall(i) * 0.9, i);
    for (let i = 0; i < 70; i++) {
      const [x, z] = [misch(x0 - 5, x1 + 5, zufall(i * 5 + 2)), misch(z0 - 1, z1 + 6.5, zufall(i * 7 + 3))];
      if (this.frei(x, z)) blume(b, x, z, 0, i);
    }
    for (const [i, x] of [x0 - 1, x1 + 0.7, x0 + 3, x1 - 3.5].entries()) fels(b, x, z1 + 1.5 + (i % 2) * 1.6, 0.02, 0.24 + zufall(i) * 0.16);
    busch(b, x1 - 0.4, z1 + 2.1, 0, 1.3, 1);
    busch(b, x0 + 1, z1 + 2.6, 0, 1.2, 0);
    zaun(b, [x0 - 7, z1 + 3.4], [x0 + 3.2, z1 + 3.9]);
    zaun(b, [x1 - 3.6, z1 + 3.9], [x1 + 6, z1 + 3.3]);
    if (see) {
      for (const [x, z] of [[-0.98, 0.71], [1.04, -0.53], [1, 0.64], [-0.92, -0.78]] as const) schilf(b, see.x + x * see.rx, see.z + z * see.rz, -0.1, 7);
      for (const [i, [x, z]] of (lage.inseln ?? []).entries()) {
        // Insel mit Sendemast: Knoten im Netz
        b.klumpen(0.62, FARBE.sand, { p: [x, -0.2, z], s: [1.25, 0.42, 1] }).klumpen(0.46, FARBE.grasHell, { p: [x, -0.04, z], s: [1.2, 0.34, 0.95] });
        b.rohr(0.045, 0.07, 1.25, FARBE.metallHell, { p: [x + 0.1, 0.62, z - 0.34] }, 8).ring(0.14, 0.025, FARBE.rot, { p: [x + 0.1, 1.05, z - 0.34], r: [Math.PI / 2, 0, 0] }).ring(0.1, 0.022, FARBE.creme, { p: [x + 0.1, 0.85, z - 0.34], r: [Math.PI / 2, 0, 0] }).kugel(0.08, [FARBE.gelb, FARBE.rot, FARBE.gelb][i], { p: [x + 0.1, 1.28, z - 0.34] }, 10);
      }
    }
    // Sandplätze unter Station und Häusern
    const platz = (x: number, z: number, r: number) => b.rohr(r, r + 0.12, 0.05, FARBE.sandHell, { p: [x, 0.012, z], s: [1, 1, 0.86] }, 26);
    if (lage.geraet) platz(lage.geraet.x, lage.geraet.z, 2.15);
    for (const o of lage.orte) platz(o.x, o.z + 0.3, 1.62 * (o.s ?? 1) * (o.art === "serverhaus" || o.art === "geraete" ? 1.35 : 1));
    if (lage.korb) platz(lage.korb[0], lage.korb[1], 1.05);
    for (const o of lage.orte) if (o.fahne) fahnenmast(b, ...this.mast(o));
    if (lage.deko) {
      const [x, z] = lage.deko;
      muehle(b, x, z, 0.95);
      feld(b, x + 2.1, z + 0.7, 1.9, 1.5);
      const rad = fluegel().netz(mat);
      rad.position.set(x + MUEHLE[0], MUEHLE[1] * 0.95, z + MUEHLE[2] * 0.95 + 0.14);
      stage.scene.add(rad);
      this.rad = rad;
    }
    for (const [x, z] of lage.beete ?? []) {
      feld(b, x, z, 2.3, 1.5);
      busch(b, x + 1.9, z - 0.3, 0, 1, 2);
      fels(b, x - 1.6, z + 0.5, 0.02, 0.26);
    }
    // Leitungen
    const y = see ? 0.36 : 0.2;
    for (const bahn of lage.bahnen) {
      const punkte = bahn.punkte.map(([x, z]): V3 => [x, y, z]);
      const kurve = new THREE.CatmullRomCurve3(punkte.map((p) => v3(...p)));
      this.kurven.push(kurve);
      rohrbahn(b, punkte, leitung(bahn.farbe).rohr);
      const n = Math.max(2, Math.round(kurve.getLength() / 1.15));
      for (let i = 0; i <= n; i++) {
        const u = 0.03 + (0.94 * i) / n;
        const [p, t] = [kurve.getPointAt(u), kurve.getTangentAt(u)];
        sattel(b, [p.x, p.y, p.z], -Math.atan2(t.z, t.x), see && imSee(see, p.x, p.z) < 1.05 ? -0.5 : 0);
      }
      for (const p of [punkte[0], punkte[punkte.length - 1]]) b.kugel(0.19, leitung(bahn.farbe).schild, { p }, 12);
    }
    if (lage.band) {
      const { vorn, hinten, z } = lage.band;
      laufband(b, Math.min(hinten, vorn - 0.5), Math.max(hinten, vorn + 0.5), z);
    }
    if (lage.auslauf) auslauf(b, ...lage.auslauf);
    // Zwei Laternen, am Abend mit Schein
    for (const [x, z] of [lage.laterne ?? [x0 + (!lage.deko ? 0.2 : lage.orte.length > 1 ? 3.1 : 4.5), z0 + 0.4], [x1 + 0.5, z1 - 0.4]] as const) {
      const ort = laterne(b, x, 0, z, 1.05);
      const s = schein("#ffb45c", 1.25, 0.6);
      s.position.set(...ort);
      s.rotation.x = -0.7;
      stage.scene.add(s);
      this.abend.push(s);
    }
    stage.scene.add(b.netz(mat));
    return wasser;
  }
  private mast(o: Ort): [number, number] {
    // Rechte Häuser haben den Mast links, sonst verdeckt ihn das Schild des nächsten Hauses.
    return [o.x + (o.x > 1.5 || o.fahne === "links" ? -1.42 : 1.32) * (o.s ?? 1), o.z + 0.75];
  }
  /** Platz ohne Haus, Leitung, Band oder Wasser? */
  private frei(x: number, z: number): boolean {
    const { lage } = this;
    if (lage.see && imSee(lage.see, x, z) < 1.25) return false;
    if (lage.band && z > lage.band.z - 0.7 && z < lage.band.z + 0.7 && x > Math.min(lage.band.vorn, lage.band.hinten) - 1 && x < Math.max(lage.band.vorn, lage.band.hinten) + 1) return false;
    if (lage.geraet && Math.hypot(x - lage.geraet.x, z - lage.geraet.z) < 1.9) return false;
    if (lage.beete?.some(([bx, bz]) => Math.hypot(x - bx, z - bz) < 2)) return false;
    if (lage.deko && Math.hypot(x - lage.deko[0] - 1.6, z - lage.deko[1] - 0.4) < 2.4) return false;
    return lage.orte.every((o) => Math.hypot(x - o.x, z - o.z) > 2.1);
  }
  /** Abend: kühleres Himmelslicht (die Wiese bleibt grün), Licht hinter den Fenstern und an den Laternen */
  private daemmere(abend: 0 | 1, wasser?: THREE.ShaderMaterial): void {
    for (const o of this.abend) o.visible = !!abend;
    if (wasser) wasser.uniforms.abend.value = abend * 0.7;
    this.scheiben.emissive.set(FARBE.lampe);
    this.scheiben.emissiveIntensity = abend * 0.75;
    if (!abend) return;
    this.stage.sonne.color.set("#f3c9bd");
    this.stage.sonne.intensity = 1.25;
    this.stage.himmelslicht.color.set("#93abf5");
    this.stage.himmelslicht.intensity = 1.35;
  }
  private wolken(): THREE.Object3D {
    const b = new Bau();
    const z = this.lage.kasten[3] - 12;
    wolke(b, -9, 6.6, z, 1.2);
    wolke(b, 3, 7.6, z - 2, 1.4);
    wolke(b, 12, 6.2, z, 1);
    const n = b.netz(this.mat);
    n.castShadow = false;
    this.stage.scene.add(n);
    return n;
  }

  private haeuser(): void {
    const { stage, lage, mat, tafeln } = this;
    const flagge = fahnentuch().netz(mat);
    flagge.castShadow = false;
    // Alle Häuser zusammen kosten einen Zeichenaufruf, ihre Fensterscheiben einen zweiten.
    const [mauern, glas]: THREE.BufferGeometry[][] = [[], []];
    for (const o of lage.orte) {
      const s = o.s ?? 1;
      const m = new THREE.Group();
      m.position.set(o.x, 0, o.z);
      m.scale.setScalar(s);
      m.rotation.y = klemme(-o.x * 0.035, -0.2, 0.2);
      m.updateMatrix();
      const bau = haus(o.art, this.setup.dienst);
      mauern.push(bau.geometrie().applyMatrix4(m.matrix));
      if (!bau.scheiben.leer) glas.push(bau.scheiben.geometrie().applyMatrix4(m.matrix));
      tafeln.schild({ id: o.id, titel: "" });
      // Im flachen Bild über dem Protokoll stehen die Schilder vor den Häusern, sonst darüber.
      if (this.setup.art === "protokoll") tafeln.ort(o.id, o.x + Math.sign(o.x) * 0.5, -0.85, o.z + 1.4);
      else if (o.art === "speicher") tafeln.ort(o.id, o.x, -0.35, o.z + 1);
      else if (o.daneben) tafeln.ort(o.id, o.x + 0.62 * s, HOEHE[o.art] * s * 0.5, o.z, true);
      else tafeln.ort(o.id, o.x, HOEHE[o.art] * s + 0.12, o.z);
      if (o.art === "rechner" || o.art === "client") {
        const { p, b, h } = SCHIRM[o.art];
        const licht = leuchtMaterial(SCHIRM_FARBE.ruhe, 0.55);
        const schirm = new THREE.Mesh(new THREE.PlaneGeometry(b, h), licht);
        schirm.position.set(p[0], p[1], p[2] + 0.008);
        m.add(schirm);
        stage.scene.add(m);
        this.schirme.set(o.id, licht);
      }
      if (o.fahne) {
        const f = flagge.clone();
        const [mx, mz] = this.mast(o);
        f.position.set(mx, 0, mz);
        stage.scene.add(f);
        this.fahnen.set(o.id, f);
      }
      const l = schein(FARBE.lampe, 1.9 * s, 0.2);
      l.position.set(o.x, 0.95 * s, o.z + 0.5 * s);
      l.rotation.x = -0.7;
      l.material.depthTest = false;
      l.visible = false;
      stage.scene.add(l);
      this.lichter.set(o.id, l);
    }
    for (const [teile, material] of [[mauern, mat], [glas, this.scheiben]] as const) {
      if (!teile.length) continue;
      const n = new THREE.Mesh(mergeGeometries(teile)!, material);
      teile.forEach((t) => t.dispose());
      n.receiveShadow = true;
      n.castShadow = material === mat;
      stage.scene.add(n);
    }
    const geraet = lage.geraet;
    const verteilerBei = (art: "router" | "switch", x: number, z: number, s: number, winkel: { w: number; nr: number }[]): THREE.Mesh => {
      const m = verteiler(art, winkel).netz(mat);
      m.position.set(x, 0, z);
      m.scale.setScalar(s);
      const scheibe = weiche(art === "router" ? 0.86 : 0.62).netz(mat);
      scheibe.position.y = GERAET_OBEN[art] - 0.1;
      m.add(scheibe);
      stage.scene.add(m);
      return scheibe;
    };
    if (geraet) {
      const protokoll = this.setup.art === "protokoll";
      const winkel = lage.orte.map((o, i) => ({ w: Math.atan2(-(o.z - geraet.z), o.x - geraet.x), nr: o.nr ?? lage.bahnen[i].farbe }));
      this.scheibe = verteilerBei(geraet.art, geraet.x, geraet.z, 1, winkel);
      this.scheibe.rotation.y = RUHE;
      tafeln.schild({ id: "geraet", titel: "" });
      tafeln.ort("geraet", geraet.x, protokoll ? 1.8 : -0.35, geraet.z + (protokoll ? 0 : 1.3));
      if (!protokoll) this.kurven.forEach((k, i) => tafeln.nummer(i + 1, k.getPointAt(klemme(0.95 / k.getLength())).setY(0.42)));
    }
    if (this.setup.art === "ausgabe" && lage.orte.length > 1) {
      for (const [art, z] of [["switch", -1.5], ["router", 1.6]] as const) {
        verteilerBei(art, 0, z, 0.85, []).rotation.y = Math.PI / 2;
        tafeln.schild({ id: art, titel: "" });
        tafeln.ort(art, 0, art === "router" ? 1.5 : 1.25, z);
        const l = schein(FARBE.lampe, 2.3, 0.6);
        l.material.depthTest = false;
        l.position.set(0, 0.7, z + 0.6);
        l.rotation.x = -0.7;
        l.visible = false;
        stage.scene.add(l);
        this.lichter.set(art, l);
      }
    }
    if (lage.band) {
      const { vorn, hinten, z } = lage.band;
      tafeln.schild({ id: "eingang", titel: "" });
      // Beim Empfang tragen die Päckchen Nummern, das Schild steht deshalb vor dem Band.
      if (lage.auslauf) tafeln.ort("eingang", (vorn + hinten) / 2, -0.35, z + 1.15);
      else tafeln.ort("eingang", vorn - (lage.orte.length > 3 ? 1.7 : 0.3), 1.3, z);
    }
    if (lage.see) { tafeln.schild({ id: "netz", titel: "" }); tafeln.ort("netz", lage.see.x, 1.25, lage.see.z - lage.see.rz + 0.3); }
    if (lage.korb) {
      const k = korb().netz(mat);
      k.position.set(lage.korb[0], 0, lage.korb[1]);
      stage.scene.add(k);
      tafeln.schild({ id: "papierkorb", titel: "" });
      tafeln.ort("papierkorb", lage.korb[0], 1.05, lage.korb[1]);
    }
    if (!this.regie.ruhig) void document.fonts?.ready.then(() => { tafeln.neuMessen(); });
  }
  private stelleFigur(): void {
    const { x, z, dreh, s = 1 } = this.lage.figur;
    const g = this.figur.group;
    g.position.set(x, 0, z);
    g.rotation.y = Math.PI + dreh;
    g.scale.setScalar(1.05 * s);
    this.figur.setBase({ headPitch: -0.12, arms: [{ x: 0.3, out: 0.35, elbow: 0.5 }, { x: 0.3, out: 0.35, elbow: 0.5 }] });
    // Nur die großen Formen werfen Schatten: Das spart die Hälfte der Zeichenaufrufe der Figur.
    g.updateWorldMatrix(true, true);
    const kugel = new THREE.Sphere();
    g.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.geometry.computeBoundingSphere();
      m.castShadow = kugel.copy(m.geometry.boundingSphere!).applyMatrix4(m.matrixWorld).radius > 0.19;
    });
    this.stage.scene.add(g);
  }

  // ---------------------------------------------------------------- Zustand

  private bandplatz(i: number): THREE.Vector3 {
    const { vorn, hinten, z } = this.lage.band!;
    return v3(vorn + Math.sign(hinten - vorn) * i * this.abstand, BAND_OBEN, z);
  }
  private get abstand(): number {
    return this.lage.auslauf ? 0.72 : ABSTAND;
  }
  /** So viele Päckchen passen sichtbar aufs Band. */
  private get plaetze(): number {
    const { vorn, hinten } = this.lage.band!;
    return Math.min(SICHTBAR, Math.floor(Math.abs(hinten - vorn) / this.abstand) + 1);
  }
  private leereBriefe(): void {
    for (const b of this.briefe.values()) b.leere();
  }
  /** Alles so hinstellen, wie es im Zustand steht (ohne Bewegung). `zeigen`: das letzte Ereignis ist fertig gezeigt. */
  private stelle(state: NetzState, zeigen: boolean): void {
    const { setup, lage, pakete, tafeln } = this;
    const ev = zeigen ? state.letzte : undefined;
    this.stand = state;
    tafeln.unterwegs(false);
    pakete.leere();
    this.leereBriefe();
    const nummern = setup.art === "empfangen";
    if (setup.art === "protokoll" && state.pos < state.queue.length) this.briefe.get(briefArt(setup, state.queue[state.pos]))?.setze(0, this.lesepult(), { s: BRIEF });
    if (lage.band) {
      const n = wartend(setup, state);
      const plaetze = this.plaetze;
      for (let i = vorderstesFehlt(ev) ? 1 : 0; i < SICHTBAR; i++) {
        const da = i < Math.min(n, plaetze);
        if (da) pakete.setze(BAND + i, this.bandplatz(i));
        if (nummern) tafeln.zettel(`q${i}`, da ? String(state.queue[state.pos + i].nr) : "", this.bandplatz(i).setY(BAND_OBEN + 0.62), false, "paketnr");
      }
    }
    // Abgelegtes: Korb oder Stapel beim Empfänger
    if (lage.korb) for (let i = 0; i < Math.min(5, state.verworfen); i++) pakete.setze(STAPEL + i, v3(lage.korb[0] + [0, -0.24, 0.26, 0.02, -0.1][i], 0.1 + [0, 0.24, 0.3, 0.5, 0.72][i], lage.korb[1] + [0.06, -0.12, 0.02, 0.1, -0.05][i]), { dreh: i * 1.3, kipp: [0.05, 0.5, -0.5, 0.2, -0.3][i], s: 0.85 });
    if (lage.see) {
      const da = nummern ? state.pos : Object.keys(state.gesendet).length;
      for (let i = 0; i < Math.min(8, da); i++) pakete.setze(STAPEL + i, this.stapelplatz(i), { dreh: (zufall(i) - 0.5) * 0.3, s: 0.8 });
    }
    // Was schiefging, bleibt liegen, wo es gelandet ist.
    tafeln.zettel("fahrt0", "");
    tafeln.zettel("fahrt1", "");
    if (ev?.schlecht) {
      const [ort, kipp] = this.endpunkt(ev);
      if (ev.route[0] === "anfragen") this.briefe.get("aussen")?.setze(0, ort, { schlecht: true, dreh: 0.2 });
      else pakete.setze(UNTERWEGS, ort, { schlecht: true, dreh: 0.35, kipp });
    }
    const liste = schilder(setup, state, ev, this.ausgabe);
    for (const s of liste) tafeln.schild(s);
    const marken = new Map(liste.map((s) => [s.id, s.marke]));
    for (const [id, f] of this.fahnen) this.hisse(f, marken.get(id) === "gut" ? 1 : 0);
    for (const [id, m] of this.schirme) { const f = SCHIRM_FARBE[marken.get(id) ?? "ruhe"]; m.color.set(f); m.emissive.set(f); }
    for (const [id, l] of this.lichter) {
      const marke = marken.get(id);
      l.visible = !!marke && marke !== "aktiv";
      l.material.color.set(marke === "schlecht" ? FARBE.fehler : marke === "gut" ? FARBE.gutHell : FARBE.lampe);
    }
  }
  /** Tuch am Mast: 0 = unten eingeholt, 1 = oben (angekommen) */
  private hisse(tuch: THREE.Object3D, t: number): void {
    tuch.position.y = misch(0.34, MAST - 0.08, t);
    tuch.scale.set(misch(0.3, 1, t), misch(0.45, 1, t), 1);
  }
  private stapelplatz(i: number): THREE.Vector3 {
    const [x, z] = this.setup.art === "empfangen" ? [-7.15, 1.25] : [4.55, 1];
    return v3(x + (i % 4) * 0.58, i > 3 ? 0.36 : 0, z);
  }
  /** Der aktuelle Brief liegt vorn auf der Station, damit sein Schild ihn nicht verdeckt. */
  private lesepult(): THREE.Vector3 {
    const g = this.lage.geraet!;
    return v3(g.x, GERAET_OBEN.router - 0.12, g.z + 0.55);
  }
  private kurve(nach: string, von?: string): THREE.CatmullRomCurve3 {
    const i = this.lage.bahnen.findIndex((b) => b.nach === nach && (!von || b.von === von));
    return this.kurven[Math.max(0, i)];
  }
  private aufBahn(k: THREE.CatmullRomCurve3, von = 0, bis = 1): Weg {
    return (t) => { const p = k.getPointAt(klemme(misch(von, bis, t))); p.y += 0.13; return p; };
  }
  /** Weg durchs Netz: Pakete mit verschiedenen Nummern nehmen verschiedene Leitungen. */
  private netzkurve(ev: NetzEreignis): THREE.CatmullRomCurve3 {
    return this.kurven[Number(/\d+/.exec(ev.text)?.[0] ?? 0) % this.lage.bahnen.filter((b) => b.von === "sender").length];
  }
  /** Wo liegt das Päckchen nach einem Fehler, und wie schief? */
  private endpunkt(ev: NetzEreignis): [THREE.Vector3, number] {
    const ziel = ev.route[ev.route.length - 1];
    const { geraet, korb: k } = this.lage;
    if (ziel === "papierkorb") return k ? [v3(k[0], 0.62, k[1] + 0.05), 0.35] : [v3(geraet!.x, GERAET_OBEN[geraet!.art], geraet!.z), 0];
    if (ziel === "netz") { const p = this.netzkurve(ev).getPointAt(0.42); return [v3(p.x - 0.2, WASSER - 0.16, p.z + (p.z > 0.8 ? -0.85 : 0.75)), 0.42]; }
    if (ziel === "empfaenger") { const p = this.netzkurve(ev).getPointAt(1); return [v3(p.x - 0.15, 0.49, p.z), 0]; }
    if (ziel === "anfragen") { const p = this.kurve(ziel).getPointAt(1); return [v3(p.x, 0.36, p.z), 0]; }
    const p = this.kurve(ziel).getPointAt(0.97);
    return [v3(p.x, 0.33, p.z), 0];
  }

  // ---------------------------------------------------------------- Ereignisse

  /** Neuer Zustand der Welt. `sofort`: ohne Fahrt (Anfang, Zurücksetzen). */
  zeige(state: NetzState, { sofort, tempo, ausgabe }: { sofort: boolean; tempo: number; ausgabe?: unknown }): void {
    const ev = state.letzte;
    const neu = !!ev && !sofort && ev.n !== this.stand?.letzte?.n;
    const gleich = JSON.stringify(state) === JSON.stringify(this.stand);
    if (this.einlauf && !neu && gleich) return;
    if (!neu && !sofort && (this.beschaeftigt || (ausgabe === this.ausgabe && gleich))) return;
    this.ausgabe = ausgabe;
    const nr = ++this.lauf;
    this.regie.halt();
    this.fertig();
    this.einlauf = false;
    if (neu && this.setup.art === "protokoll") { this.blaettere(state, tempo); return; }
    if (!neu) {
      if (sofort) { this.figur.clear(); if (this.scheibe) this.scheibe.rotation.y = RUHE; }
      this.stelle(state, !sofort);
      if (sofort && !gleich && this.lage.auslauf && !this.regie.ruhig) this.triffEin(state, nr);
      this.zeichne();
      return;
    }
    if (this.stand) this.stelle(this.stand, false);
    const schritte = Math.max(420, (ev.route.length - 1) * 460) / Math.max(tempo, 0.25);
    const bild = this.fahrplan(ev, state);
    if (!this.regie.ruhig) { this.beschaeftigt = true; this.melde(true); }
    void this.regie.fahre(schritte, bild, { kurve: verlauf.gleich }).then(() => {
      if (nr !== this.lauf) return;
      this.stelle(state, true);
      this.nachklang(ev, tempo);
      this.zeichne();
      this.fertig();
    });
  }
  /** Mit Bewegung zeichnet die Regie im nächsten Bild, sonst sofort. */
  private zeichne(): void {
    if (this.regie.ruhig) this.stage.render();
    else this.regie.wecke();
  }
  /** Meldet das Ende einer Fahrt genau einmal. */
  private fertig(): void {
    if (!this.beschaeftigt) return;
    this.beschaeftigt = false;
    this.melde(false);
  }

  /** Protokoll: Der nächste Eintrag rückt vor. Die Schilder wechseln sofort, der Lauf wartet nicht auf die Briefe. */
  private blaettere(state: NetzState, tempo: number): void {
    const mitte = this.lesepult();
    const [alt, neu] = [state.queue[state.pos - 1], state.queue[state.pos]].map((p) => p && this.briefe.get(briefArt(this.setup, p)));
    const [her, hin] = [this.kurven[0], this.kurven[1]];
    const weg: Weg = nacheinander([wurf(mitte, this.aufBahn(hin)(0), 0.15), 0.3], [this.aufBahn(hin), 0.7]);
    const kommt: Weg = nacheinander([this.aufBahn(her), 0.7], [wurf(this.aufBahn(her)(1), mitte, 0.35), 0.3]);
    this.stelle(state, true);
    void this.regie.fahre(420 / Math.max(tempo, 0.5), (t) => {
      this.leereBriefe();
      alt?.setze(1, weg(t), { s: BRIEF * (1 - klemme((t - 0.85) / 0.15)) });
      neu?.setze(0, kommt(t), { s: BRIEF });
      if (this.scheibe) this.scheibe.rotation.y = Math.PI * (1 - verlauf.weich(klemme(t * 2)));
    });
  }

  /**
   * Anfang beim Empfang: Der Sender schickt der Reihe nach, die Leitungen sind verschieden schnell, so liegen die Päckchen am Ende in der
   * Ankunftsreihenfolge auf dem Band. Der erste Befehl bricht das ab.
   */
  private triffEin(state: NetzState, nr: number): void {
    const n = Math.min(this.plaetze, wartend(this.setup, state));
    if (!n) return;
    const reihe = Array.from({ length: n }, (_, i) => i).sort((a, b) => state.queue[a].nr! - state.queue[b].nr! || a - b);
    const wege = reihe.map((_, i) => {
      const k = this.netzkurve({ n: 0, route: [], text: String(state.queue[i].nr) });
      const start = (reihe.indexOf(i) / n) * 0.4;
      return { start, dauer: 0.6 + (i / n) * 0.4 - start, weg: this.aufsBand(k, this.bandplatz(i)) };
    });
    this.einlauf = true;
    void this.regie.fahre(3000, (t) => {
      for (const [i, w] of wege.entries()) {
        const u = (t - w.start) / w.dauer;
        if (u <= 0) { this.pakete.weg(BAND + i); this.tafeln.zettel(`q${i}`, "", undefined, false, "paketnr"); continue; }
        const ort = w.weg(klemme(u));
        this.pakete.setze(BAND + i, ort);
        this.tafeln.zettel(`q${i}`, String(state.queue[i].nr), ort.setY(ort.y + 0.62), false, "paketnr");
      }
    }, { kurve: verlauf.gleich }).then(() => { if (nr === this.lauf) this.einlauf = false; });
  }
  /** Durchs Netz und durch den Auslauf auf einen Platz auf dem Band */
  private aufsBand(k: THREE.CatmullRomCurve3, platz: THREE.Vector3): Weg {
    const [x, z] = this.lage.auslauf!;
    const innen = v3(x, BAND_OBEN, z);
    return nacheinander([this.aufBahn(k), 0.62], [wurf(this.aufBahn(k)(1), innen, 0), 0.08], [wurf(innen, platz, 0), 0.3]);
  }

  private fahrplan(ev: NetzEreignis, state: NetzState): (t: number) => void {
    const { lage, setup, regie } = this;
    const [r0, r1, r2] = ev.route;
    const fuhren: Fuhre[] = [];
    let band: [number, number] | undefined;
    let dreh: [number, number] | undefined;
    let fluten: number[] = [];
    const vorn = lage.band ? this.bandplatz(0) : v3(0, 0, 0);
    if (r0 === "eingang" && lage.geraet) {
      const g = lage.geraet;
      const oben = v3(g.x, GERAET_OBEN[g.art], g.z);
      const auf: [Weg, number] = [wurf(vorn, oben, 0.55), 0.32];
      const halt: [Weg, number] = [() => oben.clone(), 0.08];
      const bahn = (id: string): Weg => {
        const k = this.kurve(id);
        const start = this.aufBahn(k)(0.02);
        return nacheinander(auf, halt, [wurf(oben, start, 0.12), 0.12], [this.aufBahn(k, 0.02, 0.97), 0.48]);
      };
      if (r2 === "alle") {
        const von = anschlussVon(setup, this.stand?.queue[this.stand.pos]?.absender);
        for (const o of lage.orte) if (o.nr !== von) fuhren.push({ stoff: "paket", weg: bahn(o.id), von: 0, bis: 1, text: fuhren.length ? undefined : ev.text });
        fluten = lage.orte.filter((o) => o.nr && o.nr !== von).map((o) => o.nr!);
      } else if (r2 === "papierkorb") {
        fuhren.push({ stoff: "paket", weg: lage.korb ? nacheinander(auf, halt, [wurf(oben, v3(lage.korb[0], 0.5, lage.korb[1]), 1.2), 0.6]) : nacheinander(auf, halt), von: 0, bis: 1, text: ev.text });
      } else fuhren.push({ stoff: "paket", weg: bahn(r2), von: 0, bis: 1, text: ev.text });
      const ziel = lage.orte.find((o) => o.id === r2);
      const w = ziel ? Math.atan2(-(ziel.z - g.z), ziel.x - g.x) : r2 === "papierkorb" ? -0.75 : undefined;
      if (w !== undefined && this.scheibe) {
        const jetzt = this.scheibe.rotation.y;
        dreh = [jetzt, jetzt + Math.atan2(Math.sin(w - jetzt), Math.cos(w - jetzt))];
      }
      // An alle: Die Weiche dreht sich einmal ganz herum und bleibt in Ruhe stehen.
      if (fluten.length && this.scheibe) dreh = [this.scheibe.rotation.y, RUHE + Math.PI * 2 * Math.ceil((this.scheibe.rotation.y - RUHE) / (Math.PI * 2) + 0.75)];
      band = [0.3, 0.75];
    } else if (r0 === "client" && r1 === "cache") {
      const [a, b] = [this.orte.get("client")!, this.orte.get("cache")!];
      fuhren.push({ stoff: "brief", weg: wurf(v3(a.x + 0.6, 1, a.z + 0.6), v3(b.x, 0.7, b.z + 0.2), 1), von: 0, bis: 1, text: ev.text });
    } else if (r0 === "client") {
      const k = this.kurve(r1);
      fuhren.push({ stoff: "brief", weg: this.aufBahn(k), von: 0, bis: 0.46, text: ev.text.replace(/^Adresse von /, "") }, { stoff: "brief", weg: this.aufBahn(k, 1, 0), von: 0.54, bis: 1, text: ev.text2 });
    } else if (r0 === "anfragen") {
      const s = this.orte.get("server")!;
      fuhren.push({ stoff: "paket", weg: wurf(vorn, v3(s.x - 1.05, 0.75, s.z + 1), 0.7), von: 0, bis: 0.36, text: ev.text }, { stoff: "brief", weg: this.aufBahn(this.kurve("anfragen")), von: 0.46, bis: 1, text: ev.text2 });
      band = [0.3, 0.7];
    } else if (r0 === "sender") {
      const k = this.netzkurve(ev);
      const [im, kippe] = [0.42, ev.route.length === 2 ? 1 : 0.55];
      const wasser = (von: number): Weg => { const [p] = this.endpunkt({ ...ev, route: ["netz"] }); const a = this.aufBahn(k)(von); return wurf(a, p, 0.5); };
      if (ev.route.length === 2) fuhren.push({ stoff: "paket", weg: nacheinander([this.aufBahn(k, 0, im), 0.62], [wasser(im), 0.38]), von: 0, bis: 1, text: ev.text });
      else {
        const hin = nacheinander([this.aufBahn(k), 0.8], [wurf(this.aufBahn(k)(1), this.stapelplatz(Math.min(7, Math.max(0, Object.keys(state.gesendet).length - 1))), 0.7), ev.route.length === 3 && ev.schlecht ? 0 : 0.2]);
        const nurHin = ev.route.length === 3;
        fuhren.push({ stoff: "paket", weg: hin, von: 0, bis: nurHin ? 1 : kippe, text: ev.text, bleibt: !nurHin });
        if (ev.route.length === 4) fuhren.push({ stoff: "brief", weg: nacheinander([this.aufBahn(k, 1, im), 0.6], [wasser(im), 0.4]), von: kippe, bis: 1, text: ev.text2 });
        if (ev.route.length === 5) fuhren.push({ stoff: "brief", weg: this.aufBahn(k, 1, 0), von: kippe, bis: 1, text: ev.text2 });
      }
    } else if (r0 === "netz") {
      fuhren.push({ stoff: "paket", weg: wurf(vorn, this.stapelplatz(Math.min(7, state.pos - 1)), 1), von: 0, bis: 0.9, text: ev.text });
      band = [0.2, 0.9];
    } else if (r0 === "empfaenger") {
      const k = this.netzkurve(ev);
      const zurueck = nacheinander([this.aufBahn(this.kurve("auslauf")), 0.5], [this.aufBahn(k, 1, 0), 0.5]);
      if (!r2) fuhren.push({ stoff: "brief", weg: zurueck, von: 0, bis: 1, text: ev.text });
      else {
        const hinten = this.bandplatz(Math.min(this.plaetze - 1, Math.max(0, wartend(setup, state) - 1)));
        fuhren.push({ stoff: "brief", weg: zurueck, von: 0, bis: 0.44, text: ev.text }, { stoff: "paket", weg: this.aufsBand(k, hinten), von: 0.5, bis: 1, text: ev.text2 });
      }
    }
    const warten = lage.band && this.stand ? Math.min(this.plaetze + 1, SICHTBAR, wartend(setup, this.stand)) : 0;
    const nummern = setup.art === "empfangen" ? (this.stand?.queue ?? []).slice(this.stand?.pos ?? 0).map((p) => String(p.nr)) : [];
    this.tafeln.unterwegs(r0 === "eingang" || r0 === "anfragen");
    const gespritzt = { v: false };
    return (t) => {
      let [p, b] = [UNTERWEGS, 0];
      this.pakete.leere(UNTERWEGS, BAND);
      this.leereBriefe();
      let zettel = 0;
      for (const f of fuhren) {
        const i = f.stoff === "paket" ? p++ : b++;
        if (t < f.von || (t > f.bis && !f.bleibt)) continue;
        const u = klemme((t - f.von) / (f.bis - f.von));
        const ort = f.weg(verlauf.weich(u));
        const schlecht = !!ev.schlecht && u > 0.8 && f.bis === 1;
        const lage3 = { dreh: Math.sin(u * 9) * 0.07, kipp: Math.sin(u * 26) * 0.035, schlecht };
        // `bleibt`: liegt schon beim Empfänger, während die Quittung zurückfährt
        (f.stoff === "paket" ? this.pakete : this.briefe.get("aussen"))?.setze(i, ort, f.bleibt && u >= 1 ? { s: 0.8 } : lage3);
        if (f.text && zettel < 2 && !(f.bleibt && u >= 1)) this.tafeln.zettel(`fahrt${zettel++}`, f.text, ort.setY(ort.y + (f.stoff === "paket" ? 0.56 : 0.68)), schlecht);
      }
      for (; zettel < 2; zettel++) this.tafeln.zettel(`fahrt${zettel}`, "");
      if (band) {
        const u = verlauf.weich(klemme((t - band[0]) / (band[1] - band[0])));
        this.pakete.weg(BAND);
        if (nummern.length) this.tafeln.zettel("q0", "", undefined, false, "paketnr");
        for (let i = 1; i < warten; i++) {
          const ort = this.bandplatz(i - (ev.schlecht ? 0 : u));
          this.pakete.setze(BAND + i, ort);
          if (nummern.length) this.tafeln.zettel(`q${i}`, nummern[i], ort.setY(BAND_OBEN + 0.62), false, "paketnr");
        }
      }
      if (dreh && this.scheibe) this.scheibe.rotation.y = misch(dreh[0], dreh[1], verlauf.weich(klemme((t - 0.1) / (r2 === "alle" ? 0.5 : 0.3))));
      if (fluten.length && t > 0.36) { this.tafeln.blinke(fluten); fluten = []; }
      const licht = this.lichter.get(r1);
      if (r0 === "client" && licht) licht.visible = t > 0.4 && t < 0.62;
      if (ev.route[ev.route.length - 1] === "netz" && t > 0.93 && !gespritzt.v) {
        gespritzt.v = true;
        const [ort] = this.endpunkt(ev);
        regie.teilchen.wirf("spritzer", [ort.x, WASSER, ort.z], { zahl: 16, mass: 0.9 });
      }
    };
  }

  /** Nachschwingen nach der Ankunft; wartet niemand darauf, ein neues Ereignis bricht es ab. */
  private nachklang(ev: NetzEreignis, tempo: number): void {
    const ziel = ev.route[ev.route.length - 1];
    if (ev.schlecht) { if (tempo < 3) this.figur.play("schief"); }
    else if (!this.figur.playing && tempo < 3) this.figur.play("nicken");
    if (this.regie.ruhig) return;
    const ort = this.orte.get(ziel === "alle" ? `p${anschlussVon(this.setup, ev.text)}` : ziel);
    if (ort) {
      const f = this.fahnen.get(ort.id);
      if (f && !ev.schlecht) void this.regie.fahre(420, (t) => this.hisse(f, t), { kurve: verlauf.feder });
      const p: V3 = [ort.x, 0.4, ort.z + 1.1];
      this.regie.teilchen.wirf(ev.schlecht ? "staub" : "funken", p, { zahl: 9, mass: 1.1, ...(ev.schlecht ? { farbe: FARBE.fehler } : {}) });
    } else if (ziel === "papierkorb" && this.lage.korb) this.regie.teilchen.wirf("staub", [this.lage.korb[0], 0.8, this.lage.korb[1]], { zahl: 10, mass: 0.9 });
  }

  /** Alles geschafft */
  jubel(): void {
    this.figur.play("jubel");
    const [x0, x1, , , z1] = this.lage.kasten;
    for (const [i, x] of [misch(x0, x1, 0.25), misch(x0, x1, 0.5), misch(x0, x1, 0.78)].entries()) this.regie.teilchen.wirf("konfetti", [x, 1.6, z1 - 1.5 - i * 0.4], { zahl: 24, mass: 1.5 });
  }

  dispose(): void {
    this.lauf++;
    this.regie.dispose();
    this.fertig();
    this.figur.dispose();
    this.ende();
    this.beobachter.disconnect();
    this.tafeln.dispose();
    this.stage.dispose();
  }
}
