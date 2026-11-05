// Schlauch entlang einer Punktfolge (Leuchtspur des Strahls) mit fest angelegtem Speicher: Beim Verstellen eines Reglers werden nur die
// Positionen überschrieben, es entstehen keine neuen Objekte (ruhiges Zeichnen auf dem iPad).
import { AdditiveBlending, BufferAttribute, BufferGeometry, Mesh, MeshBasicMaterial, NormalBlending } from "three";

const SEITEN = 8;

export class Roehre {
  readonly mesh: Mesh;
  private readonly pos: Float32Array;
  private readonly attr: BufferAttribute;
  private readonly material: MeshBasicMaterial;

  constructor(private readonly maxPunkte: number, farbe: number, deckkraft: number) {
    const geo = new BufferGeometry();
    this.pos = new Float32Array(maxPunkte * SEITEN * 3);
    this.attr = new BufferAttribute(this.pos, 3);
    this.attr.setUsage(35048); // DynamicDrawUsage
    geo.setAttribute("position", this.attr);
    const idx = new Uint32Array((maxPunkte - 1) * SEITEN * 6);
    let q = 0;
    for (let i = 0; i < maxPunkte - 1; i++) {
      for (let k = 0; k < SEITEN; k++) {
        const a = i * SEITEN + k, b = i * SEITEN + ((k + 1) % SEITEN), c = (i + 1) * SEITEN + k, d = (i + 1) * SEITEN + ((k + 1) % SEITEN);
        idx[q++] = a; idx[q++] = c; idx[q++] = b; idx[q++] = b; idx[q++] = c; idx[q++] = d;
      }
    }
    geo.setIndex(new BufferAttribute(idx, 1));
    geo.setDrawRange(0, 0);
    this.material = new MeshBasicMaterial({ color: farbe, transparent: true, opacity: deckkraft, blending: AdditiveBlending, depthWrite: false });
    this.mesh = new Mesh(geo, this.material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
  }

  /** Farbe und Mischung: additiv (leuchtet auf dunklem Grund) oder normal (auf hellem Grund) */
  stil(farbe: number, deckkraft: number, additiv: boolean) {
    this.material.color.setHex(farbe);
    this.material.opacity = deckkraft;
    this.material.blending = additiv ? AdditiveBlending : NormalBlending;
    this.material.needsUpdate = true;
  }

  /** Punkte (x, y, z hintereinander) mit Radius je Punkt setzen; leer blendet den Schlauch aus */
  setze(punkte: readonly number[], radius: (i: number, n: number) => number) {
    const n = Math.min(this.maxPunkte, Math.floor(punkte.length / 3));
    if (n < 2) { this.mesh.visible = false; return; }
    this.mesh.visible = true;
    const p = this.pos;
    // Bezugsrichtung für das erste Normalenpaar: Achse, die am wenigsten zur ersten Tangente passt
    let nx = 0, ny = 0, nz = 0;
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1) * 3, b = Math.min(n - 1, i + 1) * 3;
      let tx = punkte[b]! - punkte[a]!, ty = punkte[b + 1]! - punkte[a + 1]!, tz = punkte[b + 2]! - punkte[a + 2]!;
      const l = Math.hypot(tx, ty, tz) || 1;
      tx /= l; ty /= l; tz /= l;
      if (i === 0) {
        const ax = Math.abs(tx), ay = Math.abs(ty), az = Math.abs(tz);
        if (ax <= ay && ax <= az) nx = 1; else if (ay <= az) ny = 1; else nz = 1;
      }
      // Normale senkrecht zur Tangente (weitergereicht, damit sich der Schlauch nicht verdreht)
      const d = nx * tx + ny * ty + nz * tz;
      nx -= d * tx; ny -= d * ty; nz -= d * tz;
      const nl = Math.hypot(nx, ny, nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;
      const bx = ty * nz - tz * ny, by = tz * nx - tx * nz, bz = tx * ny - ty * nx;
      const r = radius(i, n);
      const cx = punkte[i * 3]!, cy = punkte[i * 3 + 1]!, cz = punkte[i * 3 + 2]!;
      for (let k = 0; k < SEITEN; k++) {
        const w = (k / SEITEN) * 2 * Math.PI;
        const c = Math.cos(w) * r, s = Math.sin(w) * r;
        const o = (i * SEITEN + k) * 3;
        p[o] = cx + c * nx + s * bx; p[o + 1] = cy + c * ny + s * by; p[o + 2] = cz + c * nz + s * bz;
      }
    }
    this.attr.needsUpdate = true;
    this.mesh.geometry.setDrawRange(0, (n - 1) * SEITEN * 6);
  }
}
