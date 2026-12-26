// Der Haken neben der Schiene: Holzbrett mit Messinghaken, an dem eine Kelle warten kann.
import * as THREE from "three";
import { Bau } from "../../spielwerk/bau.js";
import { leinwand } from "../../spielwerk/welt.js";

export function baueHaken() {
  const g = new THREE.Group(), b = new Bau(), MESSING = 0xe0ac42;
  b.kasten(1.62, 0.5, 0.12, 0x7a4a2c, { p: [0, 0.02, -0.12] });
  b.stange([-0.17, -0.16, 0.0], [-0.17, -0.42, 0.16], 0.055, MESSING);
  b.dazu(new THREE.TorusGeometry(0.17, 0.055, 10, 24, Math.PI * 1.25), MESSING, { p: [0, -0.4, 0.16], r: [0, 0, -Math.PI * 1.02] });
  const m = b.netz();
  const wort = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.42),
    new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, map: leinwand(420, 118, (c) => {
    c.font = '700 84px "Jost", sans-serif';
    c.textAlign = "center";
    c.fillStyle = "#fbeccb";
    c.fillText("Haken", 210, 88);
  }) }));
  wort.position.set(0, 0.03, -0.05);
  m.add(wort);
  g.add(m);
  // leerer Platz: gestrichelter Umriss einer Kelle
  const platz = new THREE.Group(), st = new THREE.MeshBasicMaterial({ color: 0xfff3d6, transparent: true, opacity: 0.85, toneMapped: false });
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2, d = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.12, 4, 8), st);
    d.position.set(Math.sin(a) * 0.46, -1.62 + Math.cos(a) * 0.46, 0.1);
    d.rotation.z = -a + Math.PI / 2;
    platz.add(d);
  }
  g.add(platz);
  const treffer = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.5, 0.5), new THREE.MeshBasicMaterial({ visible: false }));
  treffer.position.y = -0.9;
  g.add(treffer);
  let schwung = 0;
  return {
    g, treffer,
    frei: (ja) => void (platz.visible = ja),
    ruck: () => void (schwung = 1),
    /** Hier liegt der Ring einer Kelle im Haken */
    mulde: () => [g.position.x + Math.sin(m.rotation.z) * 0.57, g.parent.position.y - 0.57, g.position.z + 0.16],
    bild(dt, t) {
      schwung *= Math.exp(-dt * 4);
      m.rotation.z = Math.sin(t * 16) * 0.08 * schwung;
    },
  };
}
