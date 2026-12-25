// Reisekiste mit Frachtzettel und Fahrgast. Alle Kisten sind gleich groß: 1,3 breit, 1 hoch, 1,1 tief. y = 0 ist der Boden.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { Bau } from "../../spielwerk/bau.js";
import { leinwand } from "../../spielwerk/welt.js";
import { baueTier } from "./tiere.js";

export const KISTE = { b: 1.3, h: 1, t: 1.1 };
/** Lackfarben der Kisten. Sie sagen nichts über die Masse, nur jede Kiste sieht anders aus */
const LACK = [
  [0xb9483a, 0xd9705c],
  [0x33777c, 0x55a0a1],
  [0xd39a35, 0xecc066],
  [0x6b5a8e, 0x9281b4],
  [0x5c8650, 0x86ac74],
];
const HOLZ = 0xc9975f,
  MESSING = 0xe5ae3c;

function maleZettel(g, b, h, text) {
  g.clearRect(0, 0, b, h);
  g.fillStyle = "#fffaf0";
  g.beginPath();
  g.roundRect(6, 6, b - 12, h - 12, 26);
  g.fill();
  g.strokeStyle = "#c9b48c";
  g.lineWidth = 5;
  g.stroke();
  g.fillStyle = "#2b2430";
  g.textAlign = "center";
  g.textBaseline = "middle";
  let gr = 172;
  const schrift = (n) => (g.font = `700 ${n}px Jost, system-ui, sans-serif`);
  schrift(gr);
  while (g.measureText(text).width > b - 44) schrift((gr -= 4));
  g.fillText(text, b / 2, h / 2 + gr * 0.05);
}

/** { gruppe, blatt (der Zettel), daten, laune, schau, tick } */
export function baueKiste(k, nr) {
  const gruppe = new THREE.Group(),
    [lack, hell] = LACK[(nr * 2) % LACK.length],
    { b: B, h: H, t: T } = KISTE;
  const b = new Bau();
  b.dazu(new RoundedBoxGeometry(B - 0.06, H - 0.1, T - 0.06, 3, 0.08), lack, { p: [0, H / 2, 0] });
  for (const y of [0.09, H - 0.08]) b.dazu(new RoundedBoxGeometry(B, 0.17, T, 2, 0.05), hell, { p: [0, y, 0] });
  // Innenraum, aus dem der Kopf schaut
  b.kasten(B - 0.24, 0.02, T - 0.24, 0x4a3426, { p: [0, H + 0.004, 0] });
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      for (const y of [0.09, H - 0.08]) b.kugel(0.085, MESSING, { p: [x * (B / 2 - 0.05), y, z * (T / 2 - 0.05)], n: 12, m: 8 });
  for (const s of [-1, 1]) b.ring(0.13, 0.03, HOLZ, { p: [s * (B / 2 + 0.01), 0.55, 0], r: [0, Math.PI / 2, 0], n: 16 });
  const koerper = b.netz();
  const c = leinwand(640, 330, (g, b, h) => maleZettel(g, b, h, k.text)),
    blatt = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 0.64), new THREE.MeshStandardMaterial({ map: c, transparent: true, roughness: 0.9 }));
  blatt.position.set(0, 0.5, T / 2 + 0.006);
  blatt.receiveShadow = true;
  gruppe.add(koerper, blatt);
  const tier = baueTier(k.tier);
  tier.gruppe.position.y = 0;
  const hals = new THREE.Group();
  hals.position.set(0, H, -0.05);
  hals.rotation.x = -0.1;
  hals.add(tier.gruppe);
  gruppe.add(hals);
  return { gruppe, blatt, daten: k, laune: tier.laune, schau: tier.schau, tick: tier.tick };
}
