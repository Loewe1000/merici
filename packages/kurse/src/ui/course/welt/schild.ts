/** Beschriftungen in der Welt: Schilder zur Kamera, Zahlen am Boden und auf Kisten, Tafeln. Schrift immer groß und mit klarem Kontrast. */
import * as THREE from "three";
import { FARBE } from "./farben";

const SCHRIFT = '"DM Sans Variable", system-ui, sans-serif';
export interface SchildStil { hinter?: string; farbe?: string; rand?: string; breite?: number }

function leinwand(breite: number, hoehe: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = breite;
  c.height = hoehe;
  return [c, c.getContext("2d")!];
}
export function textur(c: HTMLCanvasElement): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
/** Schild, das immer zur Kamera zeigt. Höhe 1, Breite passend zum Text; mit `scale.multiplyScalar` anpassen. */
export function schild(text: string, { hinter = "#fff7e2", farbe = FARBE.tinte, rand = FARBE.holz, breite }: SchildStil = {}): THREE.Sprite {
  const s = 96;
  const [c, g] = leinwand(s, s);
  const schrift = `700 ${s * 0.6}px ${SCHRIFT}`;
  g.font = schrift;
  const w = Math.max(s, Math.ceil(g.measureText(text).width) + s * 0.55, breite ? breite * s : 0);
  c.width = w;
  g.font = schrift;
  g.beginPath();
  g.roundRect(4, 4, w - 8, s - 8, s * 0.28);
  g.fillStyle = hinter;
  g.fill();
  g.lineWidth = 6;
  g.strokeStyle = rand;
  g.stroke();
  g.fillStyle = farbe;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, w / 2, s / 2 + 4);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: textur(c), depthTest: false, transparent: true, toneMapped: false, fog: false }));
  sprite.scale.set(w / s, 1, 1);
  sprite.renderOrder = 5;
  return sprite;
}
/** Aufschrift als Fläche (liegend oder stehend), Höhe `hoehe` in Weltmaß; durchsichtiger Grund, optional mit Kontur */
export function aufschrift(text: string, hoehe: number, { farbe = FARBE.tinte as string, kontur = "", gewicht = 800 } = {}): THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> {
  const s = 128;
  const [c, g] = leinwand(s, s);
  const schrift = `${gewicht} ${s * 0.78}px ${SCHRIFT}`;
  g.font = schrift;
  const w = Math.max(16, Math.ceil(g.measureText(text).width) + s * 0.24);
  c.width = w;
  g.font = schrift;
  g.textAlign = "center";
  g.textBaseline = "middle";
  if (kontur) { g.lineWidth = s * 0.14; g.lineJoin = "round"; g.strokeStyle = kontur; g.strokeText(text, w / 2, s * 0.54); }
  g.fillStyle = farbe;
  g.fillText(text, w / 2, s * 0.54);
  const m = new THREE.Mesh(new THREE.PlaneGeometry((hoehe * w) / s, hoehe), new THREE.MeshBasicMaterial({ map: textur(c), transparent: true, depthWrite: false, toneMapped: false }));
  m.renderOrder = 2;
  return m;
}
/** Wie `aufschrift`, flach auf dem Boden (Oberkante zeigt nach −z) */
export function bodenschrift(text: string, hoehe: number, stil?: Parameters<typeof aufschrift>[2]): ReturnType<typeof aufschrift> {
  const m = aufschrift(text, hoehe, stil);
  m.rotation.x = -Math.PI / 2;
  return m;
}
/** Entfernt ein Schild oder eine Aufschrift samt Bild. */
export function weg(objekt: THREE.Sprite | THREE.Mesh): void {
  objekt.removeFromParent();
  if (!(objekt as THREE.Sprite).isSprite) objekt.geometry.dispose();
  for (const m of Array.isArray(objekt.material) ? objekt.material : [objekt.material]) { (m as THREE.MeshBasicMaterial).map?.dispose(); m.dispose(); }
}
