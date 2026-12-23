/** Weicher Dampf über den Töpfen: alle Wölkchen in einem Zeichenaufruf (Punkte mit eigener Größe und Deckkraft). */
import * as THREE from "three";
import type { V3 } from "../welt";

const ZAHL = 48;
const DAUER = 1.5;

export class Dampf {
  private wolken = Array.from({ length: ZAHL }, () => ({ ort: new THREE.Vector3(), alter: DAUER, gross: 1, schub: 0 }));
  private punkte: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private naechste = 0;
  constructor(scene: THREE.Scene) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(ZAHL * 3), 3));
    geo.setAttribute("art", new THREE.BufferAttribute(new Float32Array(ZAHL * 2), 2));
    this.punkte = new THREE.Points(geo, new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { mass: { value: 600 } },
      // art.x: Durchmesser in Weltmaß, art.y: Deckkraft; `mass`: px je Einheit in Abstand 1
      vertexShader: "attribute vec2 art; uniform float mass; varying float deck; void main(){ deck = art.y; vec4 p = modelViewMatrix * vec4(position,1.); gl_PointSize = art.x * mass / -p.z; gl_Position = projectionMatrix * p; }",
      fragmentShader: "varying float deck; void main(){ float r = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(1., .99, .96, deck * smoothstep(1., .15, r)); }",
    }));
    this.punkte.frustumCulled = false;
    this.punkte.visible = false;
    this.punkte.renderOrder = 4;
    scene.add(this.punkte);
  }
  /** Zeichenpuffer-Pixel je Weltmaß in Abstand 1 */
  mass(px: number): void { this.punkte.material.uniforms.mass.value = px; }
  puff([x, y, z]: V3): void {
    const w = this.wolken[this.naechste++ % ZAHL];
    w.ort.set(x, y, z);
    w.alter = 0;
    w.gross = 0.2 + Math.random() * 0.12;
    w.schub = (Math.random() - 0.5) * 0.16;
  }
  bild(dt: number): void {
    const { position, art } = this.punkte.geometry.attributes;
    let lebt = false;
    this.wolken.forEach((w, i) => {
      if (w.alter < DAUER) { w.alter += dt; w.ort.y += dt * 0.34; w.ort.x += (w.schub + Math.sin(w.alter * 4 + i) * 0.06) * dt; lebt = true; }
      const t = Math.min(1, w.alter / DAUER);
      position.setXYZ(i, w.ort.x, w.ort.y, w.ort.z);
      art.setXY(i, w.gross * (0.7 + t * 1.5), t >= 1 ? 0 : 0.62 * Math.sin(Math.PI * Math.min(1, t * 1.15 + 0.05)) * (1 - t * 0.35));
    });
    position.needsUpdate = art.needsUpdate = true;
    this.punkte.visible = lebt;
  }
}
