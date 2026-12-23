/**
 * Bewegung einer Welt: `Regie` zeichnet nur, wenn etwas geschieht. Fahrten (`fahre`) laufen mit voller Bildrate, das leise Leben der
 * Umgebung (`immer`: Wasser, Wind, Rauch) mit halber. Verdeckte Welten und verborgene Reiter ruhen. Bei reduzierter Bewegung
 * springen Fahrten sofort ans Ziel, `immer` läuft nicht und Teilchen bleiben aus.
 */
import * as THREE from "three";
import { reducedMotion, type Stage } from "../universes/stage3d";

export const klemme = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v));
export const misch = (a: number, b: number, t: number): number => a + (b - a) * t;
/** Verläufe über t von 0 bis 1 */
export const verlauf = {
  gleich: (t: number) => t,
  /** sanft an und aus: Fahrten */
  weich: (t: number) => t * t * (3 - 2 * t),
  /** schnell los, sanft aus: Reaktionen auf einen Befehl */
  aus: (t: number) => 1 - (1 - t) ** 3,
  /** langsam los: Fallen */
  an: (t: number) => t * t,
  /** schwingt leicht über das Ziel: Auftauchen, Ablegen */
  feder: (t: number) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2,
  /** hin und zurück (0, 1, 0): Hüpfer, Stupser */
  bogen: (t: number) => Math.sin(Math.PI * t),
  /** setzt auf und federt zweimal nach */
  huepf: (t: number) => { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375; return n * (t -= 2.625 / d) * t + 0.984375; },
};

interface Fahrt { start: number; dauer: number; bild: (t: number) => void; kurve: (t: number) => number; fertig: () => void; name?: string }

export class Regie {
  readonly ruhig = reducedMotion();
  readonly teilchen: Teilchen;
  private fahrten = new Set<Fahrt>();
  private leben: ((zeit: number, dt: number) => void)[] = [];
  private id = 0;
  private letzte = 0;
  private sichtbar = true;
  private zu = false;
  private beobachter?: IntersectionObserver;

  constructor(private stage: Stage, { teilchen = 90 }: { teilchen?: number } = {}) {
    this.teilchen = new Teilchen(stage.scene, this.ruhig ? 0 : teilchen, () => this.wecke());
    document.addEventListener("visibilitychange", this.wecke);
    if (typeof IntersectionObserver !== "undefined") {
      this.beobachter = new IntersectionObserver((liste) => { this.sichtbar = liste[liste.length - 1].isIntersecting; this.wecke(); });
      this.beobachter.observe(stage.renderer.domElement);
    }
  }
  /** Leises Leben der Umgebung; `zeit` und `dt` in Sekunden */
  immer(f: (zeit: number, dt: number) => void): void { this.leben.push(f); if (!this.ruhig) this.wecke(); }
  /**
   * Fahrt über `ms`; `bild(t)` bekommt 0 bis 1. Ein `name` ersetzt eine laufende Fahrt gleichen Namens (die alte springt dabei NICHT
   * ans Ziel). Das Versprechen löst sich am Ende oder beim Ersetzen.
   */
  fahre(ms: number, bild: (t: number) => void, { kurve = verlauf.weich, name, nach = 0 }: { kurve?: (t: number) => number; name?: string; nach?: number } = {}): Promise<void> {
    if (name) for (const f of this.fahrten) if (f.name === name) { this.fahrten.delete(f); f.fertig(); }
    if (this.ruhig || this.zu || ms <= 0) { if (!this.zu) { bild(1); this.stage.render(); } return Promise.resolve(); }
    return new Promise((fertig) => { this.fahrten.add({ start: performance.now() + nach, dauer: ms, bild, kurve, fertig, name }); this.wecke(); });
  }
  /** Bricht alle Fahrten ab (neuer Lauf, zurückgesetzte Welt). Danach setzt die Ansicht den Stand selbst. */
  halt(): void { for (const f of this.fahrten) f.fertig(); this.fahrten.clear(); }
  get unterwegs(): boolean { return this.fahrten.size > 0; }

  readonly wecke = (): void => {
    if (this.zu || this.id || document.hidden) return;
    if (!this.fahrten.size && (!this.sichtbar || (!this.teilchen.aktiv && (this.ruhig || !this.leben.length)))) return;
    this.id = requestAnimationFrame(this.bild);
  };
  private bild = (jetzt: number): void => {
    this.id = 0;
    if (this.zu) return;
    const nurLeben = !this.fahrten.size && !this.teilchen.aktiv;
    if (nurLeben && jetzt - this.letzte < 30) { this.wecke(); return; }
    const dt = Math.min(0.1, this.letzte ? (jetzt - this.letzte) / 1000 : 0.016);
    this.letzte = jetzt;
    for (const f of [...this.fahrten]) {
      if (jetzt < f.start) continue;
      const t = klemme((jetzt - f.start) / f.dauer);
      f.bild(f.kurve(t));
      if (t >= 1 && this.fahrten.delete(f)) f.fertig();
    }
    if (!this.ruhig) for (const f of this.leben) f(jetzt / 1000, dt);
    this.teilchen.bild(dt);
    this.stage.render();
    this.wecke();
  };
  dispose(): void {
    this.zu = true;
    cancelAnimationFrame(this.id);
    document.removeEventListener("visibilitychange", this.wecke);
    this.beobachter?.disconnect();
    this.halt();
  }
}

type Stoff = "staub" | "funken" | "spritzer" | "konfetti" | "rauch";
interface Korn { p: THREE.Vector3; v: THREE.Vector3; leben: number; dauer: number; gross: number; fall: number; dreh: number; w: number }
const KONFETTI = ["#e2573d", "#f7bc43", "#3a7bb8", "#4fb37c", "#fdf1d8", "#f08aa0"];
/** Kleine Teilchen in EINEM Zeichenaufruf: Staub beim Absetzen, Funken, Wasserspritzer, Konfetti beim Erfolg, Rauch. */
export class Teilchen {
  private netz: THREE.InstancedMesh | null = null;
  private koerner: (Korn | null)[] = [];
  private naechstes = 0;
  aktiv = false;
  constructor(scene: THREE.Scene, private zahl: number, private wecke: () => void) {
    if (!zahl) return;
    this.netz = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ toneMapped: false, fog: false }), zahl);
    this.netz.frustumCulled = false;
    this.netz.count = zahl;
    this.koerner = Array.from({ length: zahl }, () => null);
    const [m, c] = [new THREE.Matrix4().makeScale(0, 0, 0), new THREE.Color("#ffffff")];
    for (let i = 0; i < zahl; i++) { this.netz.setMatrixAt(i, m); this.netz.setColorAt(i, c); }
    this.netz.visible = false;
    scene.add(this.netz);
  }
  /** `mass`: ungefähre Größe des Geschehens in Weltmaß (eine Kiste, ein Feld) */
  wirf(stoff: Stoff, ort: THREE.Vector3 | [number, number, number], { zahl = 12, mass = 1, farbe }: { zahl?: number; mass?: number; farbe?: string } = {}): void {
    if (!this.netz) return;
    const o = Array.isArray(ort) ? new THREE.Vector3(...ort) : ort;
    for (let i = 0; i < Math.min(zahl, this.zahl); i++) {
      const k = this.naechstes++ % this.zahl;
      const w = (i / zahl) * Math.PI * 2 + Math.random() * 0.6;
      const r = 0.5 + Math.random() * 0.5;
      const flach = stoff === "staub";
      const steil = stoff === "konfetti" ? 3.2 : stoff === "spritzer" ? 2.2 : stoff === "funken" ? 1.6 : 0.5;
      this.koerner[k] = {
        p: o.clone(), dauer: stoff === "konfetti" ? 1.5 + Math.random() * 0.6 : stoff === "rauch" ? 1.4 : 0.45 + Math.random() * 0.3, leben: 0,
        v: new THREE.Vector3(Math.cos(w) * r * (flach ? 1.3 : 1), flach ? 0.35 * r : steil * (0.6 + 0.4 * r), Math.sin(w) * r * (flach ? 1.3 : 1)).multiplyScalar(stoff === "rauch" ? mass * 0.35 : mass),
        gross: mass * (stoff === "konfetti" ? 0.075 : stoff === "rauch" ? 0.16 : stoff === "staub" ? 0.09 : 0.05) * (0.7 + Math.random() * 0.6), fall: (stoff === "konfetti" ? 2.6 : stoff === "spritzer" ? 6 : stoff === "funken" ? 3 : -0.1) * mass, dreh: (Math.random() - 0.5) * 12, w,
      };
      this.netz.setColorAt(k, new THREE.Color(farbe ?? (stoff === "konfetti" ? KONFETTI[k % KONFETTI.length] : stoff === "funken" ? "#ffd75e" : stoff === "spritzer" ? "#e8fbff" : stoff === "rauch" ? "#f3efe6" : "#e9d9b4")));
    }
    if (this.netz.instanceColor) this.netz.instanceColor.needsUpdate = true;
    this.netz.visible = this.aktiv = true;
    this.wecke();
  }
  bild(dt: number): void {
    if (!this.netz || !this.aktiv) return;
    let lebt = false;
    const [m, q, e, s] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Euler(), new THREE.Vector3()];
    this.koerner.forEach((k, i) => {
      if (!k) return;
      k.leben += dt;
      const u = k.leben / k.dauer;
      if (u >= 1) { this.koerner[i] = null; this.netz!.setMatrixAt(i, m.makeScale(0, 0, 0)); return; }
      lebt = true;
      k.v.y -= k.fall * dt;
      k.v.multiplyScalar(1 - dt * 1.4);
      k.p.addScaledVector(k.v, dt);
      const g = k.gross * (k.fall < 0 ? 0.6 + u : 1) * (1 - u ** 3);
      e.set(k.dreh * k.leben, k.w, k.dreh * 0.6 * k.leben);
      this.netz!.setMatrixAt(i, m.compose(k.p, q.setFromEuler(e), s.set(g, g * (k.fall > 2 && k.fall < 5 ? 0.45 : 1), g)));
    });
    this.netz.instanceMatrix.needsUpdate = true;
    this.netz.visible = this.aktiv = lebt;
  }
}
