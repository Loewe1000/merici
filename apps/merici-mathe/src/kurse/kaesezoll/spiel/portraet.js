// Kleine Bilder der Hunde und der Krake für das Bedienfeld, einmal aus den 3D-Figuren aufgenommen.
import * as THREE from "three";
import { baueHund, baueKrake } from "./figuren.js";

export function male() {
  const G = 176,
    re = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }),
    s = new THREE.Scene(),
    k = new THREE.PerspectiveCamera(20, 1, 0.1, 40),
    l = new THREE.DirectionalLight(0xffefd6, 2.6),
    aus = {};
  re.setSize(G, G, false);
  re.toneMapping = THREE.ACESFilmicToneMapping;
  l.position.set(-3, 5, 6);
  s.add(l, new THREE.HemisphereLight(0xffffff, 0xb09a86, 1.9));
  for (const n of ["bello", "mimi", "otto", "rosi", "krake"]) {
    const f = n === "krake" ? baueKrake() : baueHund(n),
      y = { mimi: 1.12, otto: 1.42, rosi: 1.34, krake: 1.16 }[n] ?? 1.26,
      weit = { mimi: 3.1, otto: 4.1, krake: 5.0 }[n] ?? 3.6;
    if (n === "krake") f.wach(true, true);
    f.tick(0.01, 0.6);
    f.g.rotation.y = 0.22;
    s.add(f.g);
    k.position.set(0, y + 0.35, weit);
    k.lookAt(0, y, 0);
    re.render(s, k);
    aus[n] = re.domElement.toDataURL("image/png");
    f.g.removeFromParent();
    f.g.traverse((d) => d.geometry?.dispose());
  }
  re.dispose();
  re.forceContextLoss();
  return aus;
}
