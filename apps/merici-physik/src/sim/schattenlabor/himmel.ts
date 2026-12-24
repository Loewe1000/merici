// Sonne, Erde und Mond für das Schattenlabor. Größen und Abstände sind nicht maßstäblich (sonst wäre nichts zu sehen), Licht und Schatten stimmen.
// Die Sonne steht in Richtung −x so weit weg, dass ihr Licht parallel ankommt.
import { AdditiveBlending, BoxGeometry, BufferGeometry, ConeGeometry, CylinderGeometry, DirectionalLight, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, Points, PointsMaterial, SphereGeometry, Sprite, SpriteMaterial, TorusGeometry, Vector3 } from "three";
import type { Aufbau } from "./aufbau";
import { BAHN_R, ERDE_R, MOND_R, mondOrt } from "./physik";
import { gemalt, matt, teil } from "./requisiten";

/** grobe Umrisse der Kontinente als [Länge, Breite] */
const LAND: [number, number][][] = [
  [[-165, 65], [-125, 70], [-85, 70], [-60, 55], [-65, 45], [-80, 32], [-82, 26], [-97, 25], [-90, 16], [-78, 8], [-105, 20], [-122, 36], [-125, 48], [-150, 60]],
  [[-78, 8], [-60, 10], [-35, -6], [-40, -22], [-58, -38], [-68, -54], [-74, -45], [-70, -18], [-81, -4]],
  [[-16, 15], [-8, 34], [10, 37], [32, 31], [43, 12], [51, 11], [40, -10], [33, -28], [19, -34], [11, -10], [8, 5], [-8, 5]],
  [[-9, 38], [-2, 44], [-4, 48], [8, 54], [10, 58], [5, 61], [25, 71], [60, 69], [100, 77], [140, 72], [178, 67], [160, 60], [142, 53], [128, 40], [121, 30], [108, 20], [103, 2], [98, 16], [88, 22], [78, 8], [72, 20], [58, 25], [55, 16], [43, 13], [35, 30], [28, 37], [22, 37], [16, 41], [12, 44], [3, 43]],
  [[114, -22], [130, -12], [142, -11], [153, -27], [146, -39], [130, -32], [116, -35]],
  [[-50, 60], [-20, 70], [-25, 82], [-55, 82], [-70, 77]], [[-6, 50], [1, 52], [-3, 58], [-6, 56]], [[131, 32], [141, 37], [143, 43], [138, 37]], [[44, -25], [50, -15], [48, -25]], [[96, 4], [106, -6], [100, -2]], [[110, 1], [118, 6], [117, -3]], [[132, -2], [147, -7], [142, -9]],
];
const erdkarte = () => gemalt(2048, 1024, (g) => {
  const x = (l: number) => ((l + 180) / 360) * 2048, y = (b: number) => ((90 - b) / 180) * 1024;
  const v = g.createLinearGradient(0, 0, 0, 1024); v.addColorStop(0, "#2f6fb5"); v.addColorStop(0.5, "#1f64b8"); v.addColorStop(1, "#24599a");
  g.fillStyle = v; g.fillRect(0, 0, 2048, 1024);
  g.lineJoin = "round";
  for (const k of LAND) { g.beginPath(); k.forEach(([l, b], i) => (i ? g.lineTo(x(l), y(b)) : g.moveTo(x(l), y(b)))); g.closePath(); g.lineWidth = 34; g.strokeStyle = "rgba(120,190,230,.35)"; g.stroke(); g.lineWidth = 14; g.strokeStyle = g.fillStyle = "#4f9a4c"; g.stroke(); g.fill(); }
  g.fillStyle = "#d9c07a"; g.beginPath(); g.ellipse(x(12), y(23), 130, 34, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(x(47), y(24), 34, 34, 0.6, 0, 7); g.fill(); g.beginPath(); g.ellipse(x(132), y(-25), 62, 36, 0, 0, 7); g.fill();
  g.fillStyle = "#f4f8fb"; g.fillRect(0, y(-72), 2048, 200); g.fillRect(0, 0, 2048, y(82)); g.beginPath(); g.ellipse(x(-42), y(73), 100, 46, 0, 0, 7); g.fill();
  g.filter = "blur(9px)"; g.fillStyle = "rgba(255,255,255,.5)";
  for (let i = 0; i < 46; i++) { const a = (i * 733) % 2048, b = 120 + ((i * 397) % 780); g.beginPath(); g.ellipse(a, b, 50 + ((i * 37) % 90), 9 + ((i * 13) % 13), ((i % 7) - 3) * 0.08, 0, 7); g.fill(); }
  g.filter = "none";
});
const mondkarte = () => gemalt(1024, 512, (g) => {
  g.fillStyle = "#c9c7c1"; g.fillRect(0, 0, 1024, 512);
  g.filter = "blur(10px)"; g.fillStyle = "rgba(110,110,116,.75)";
  for (const [x, y, a, b] of [[190, 190, 70, 48], [280, 160, 46, 40], [330, 215, 44, 40], [160, 270, 60, 60], [250, 300, 36, 30], [390, 190, 26, 24]] as const) { g.beginPath(); g.ellipse(x + 10, y, a, b, 0, 0, 7); g.fill(); }
  g.filter = "none";
  for (let i = 0; i < 130; i++) { const x = ((i * 0.754878) % 1) * 1024, y = 30 + ((i * 0.56984) % 1) * 450, r = 2.5 + 11 * ((i * 0.381966) % 1) ** 2; g.fillStyle = "rgba(90,90,95,.35)"; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = "rgba(245,244,238,.55)"; g.lineWidth = 1.6; g.beginPath(); g.arc(x - 1, y - 1, r, 2.6, 5.6); g.stroke(); }
});

const SONNE_X = -8.2, SONNE_R = 1.7;

export function baueHimmel(welt: Group, art: "tag" | "mond" | "finsternis"): Aufbau {
  const R = art === "tag" ? 2.7 : 1, neigung = art === "mond" ? 1.7 : 0;
  // Sterne
  const ort: number[] = [];
  for (let i = 0; i < 700; i++) { const a = i * 2.39996, y = 1 - (2 * (i + 0.5)) / 700, r = Math.sqrt(1 - y * y); ort.push(52 * r * Math.cos(a), 52 * y, 52 * r * Math.sin(a)); }
  const sterne = new Points(new BufferGeometry().setAttribute("position", new Float32BufferAttribute(ort, 3)), new PointsMaterial({ color: 0xdfe6ff, size: 1.8, sizeAttenuation: false, toneMapped: false }));
  // die eigentliche Lichtquelle: paralleles Licht von links
  const licht = new DirectionalLight(0xfff3da, 4.6);
  licht.position.set(-20, 0, 0);
  licht.castShadow = true;
  licht.shadow.mapSize.set(2048, 2048);
  Object.assign(licht.shadow.camera, { left: -4.6, right: 4.6, top: 4.6, bottom: -4.6, near: 1, far: 40 });
  licht.shadow.bias = -0.001; licht.shadow.normalBias = 0.02; licht.shadow.radius = 2;
  const sonne = new Group();
  sonne.position.x = SONNE_X;
  const schein = new Sprite(new SpriteMaterial({ map: gemalt(256, 256, (c) => { const v = c.createRadialGradient(128, 128, 30, 128, 128, 127); v.addColorStop(0, "rgba(255,190,80,.6)"); v.addColorStop(0.35, "rgba(255,170,60,.35)"); v.addColorStop(1, "rgba(255,140,30,0)"); c.fillStyle = v; c.fillRect(0, 0, 256, 256); }), transparent: true, blending: AdditiveBlending, depthWrite: false }));
  schein.scale.setScalar(SONNE_R * 5);
  // die Scheibe nach dem Schein zeichnen, sonst bekommt sie einen hellen Saum
  const scheibe = new Mesh(new SphereGeometry(SONNE_R, 64, 48), new MeshBasicMaterial({ color: 0xffd34d, toneMapped: false, transparent: true }));
  scheibe.renderOrder = 1;
  sonne.add(scheibe, schein);
  welt.add(sterne, licht, licht.target, sonne);

  // Erde mit Haus bei 10° Ost, 48° Nord; bei Drehung 0 zeigt das Haus von der Sonne weg
  const erde = new Group(), kugel = teil(new SphereGeometry(ERDE_R, 96, 64), new MeshStandardMaterial({ map: erdkarte(), roughness: 0.75 }));
  erde.scale.setScalar(R);
  erde.add(kugel);
  const fenster = new MeshStandardMaterial({ color: 0x33302a, emissive: 0xffc94d, emissiveIntensity: 0 });
  if (art === "tag") {
    const haus = new Group(), n = new Vector3().setFromSphericalCoords(1, (42 * Math.PI) / 180, ((10 + 90) * Math.PI) / 180);
    haus.position.copy(n).multiplyScalar(0.995);
    haus.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), n);
    const rot = matt(0xd8342a, 0.6), dach = teil(new ConeGeometry(0.115, 0.1, 4).rotateY(Math.PI / 4), matt(0x7a2018, 0.6), 0, 0.17, 0);
    haus.add(teil(new BoxGeometry(0.14, 0.13, 0.14), rot, 0, 0.06, 0), dach);
    for (const [x, z] of [[0.071, 0], [-0.071, 0], [0, 0.071], [0, -0.071]] as const) haus.add(teil(new BoxGeometry(x ? 0.006 : 0.055, 0.055, z ? 0.006 : 0.055), fenster, x, 0.07, z));
    erde.add(haus);
  }
  welt.add(erde);

  const w0 = { kamera: new PerspectiveCamera(15, 1, 0.05, 90) };
  if (art === "tag") {
    // Achse durch die Pole
    erde.add(teil(new CylinderGeometry(0.012, 0.012, 2.5, 10), matt(0xe8edf5, 0.5)));
    return {
      winkel: 40, raum: () => 0.35, richtung: new Vector3(0.05, 0.75, 1), blick: new Vector3(-2, 0, 0),
      stelle: (w) => { erde.rotation.y = ((w.erde! - 10) * Math.PI) / 180; },
      griff: () => new Vector3(0, -0.6, R),
      rahmen: [new Vector3(SONNE_X - 1, 0, 0), new Vector3(R + 0.6, 0, 0), new Vector3(0, R + 0.7, 0), new Vector3(0, -R, 0), new Vector3(0, 0, R)],
      strahlen: () => [],
      leben: ({ w }) => { fenster.emissiveIntensity = Math.cos((w.erde! * Math.PI) / 180) > 0.1 ? 2.4 : 0; return false; },
    };
  }

  const mondMat = new MeshStandardMaterial({ map: mondkarte(), roughness: 1, emissive: 0xb8341a, emissiveIntensity: 0 });
  const mond = teil(new SphereGeometry(MOND_R, 64, 48), mondMat);
  const bahn = new Mesh(new TorusGeometry(Math.hypot(BAHN_R, 0), 0.014, 8, 160).rotateX(Math.PI / 2), new MeshBasicMaterial({ color: 0x8fa3d8, transparent: true, opacity: 0.6 }));
  // gekippte Bahn: in x-Richtung gestreckt, damit sie genau durch mondOrt läuft
  bahn.scale.x = Math.hypot(BAHN_R, neigung) / BAHN_R;
  bahn.rotation.z = Math.atan2(neigung, BAHN_R);
  // Schattenraum der Erde, zart angedeutet
  const raum = new Mesh(new CylinderGeometry(ERDE_R * 0.99, ERDE_R * 0.99, 5, 48, 1, true).rotateZ(Math.PI / 2), new MeshBasicMaterial({ color: 0x6d7fc4, transparent: true, opacity: 0.17, depthWrite: false }));
  raum.position.x = 2.5;
  welt.add(mond, bahn, raum);
  const imSchatten = () => mond.position.x > 0 && Math.hypot(mond.position.y, mond.position.z) < ERDE_R - MOND_R * 0.5;
  return {
    // bei der Finsternis etwas von der Sonnenseite, damit man den Schatten des Mondes auf der Erde sieht
    winkel: 40, raum: () => 0.16, richtung: art === "mond" ? new Vector3(0.05, 0.62, 1) : new Vector3(-0.45, 0.6, 1), blick: new Vector3(-2, 0, 0),
    stelle: (w) => {
      mond.position.copy(mondOrt(w.mond!, neigung) as Vector3);
      // der Mond zeigt der Erde immer dieselbe Seite
      mond.rotation.y = Math.atan2(-mond.position.x, -mond.position.z);
      mondMat.emissiveIntensity = imSchatten() ? 0.32 : 0;
      w0.kamera.position.set(0, 0, 0);
      w0.kamera.lookAt(mond.position);
      w0.kamera.updateMatrixWorld();
    },
    griff: (_, w) => { const p = mondOrt(w.mond!, neigung); return new Vector3(p.x, p.y, p.z); },
    ziehe: (_, x, z) => ({ mond: (Math.atan2(z, -x) * 180) / Math.PI }),
    rahmen: [new Vector3(SONNE_X - 0.6, 0, 0), ...Array.from({ length: 12 }, (_, i) => { const p = mondOrt(i * 30, neigung); return new Vector3(p.x, p.y, p.z).multiplyScalar(1.15); })],
    strahlen: () => [],
    leben: ({ t }) => { erde.rotation.y = t * 0.12; return false; },
    nebenbild: {
      ...w0,
      // von der Erde aus sind Sonne und Mond fast gleich groß
      vorher: () => { erde.visible = bahn.visible = raum.visible = false; sonne.scale.setScalar((-SONNE_X * (MOND_R / BAHN_R) * 0.97) / SONNE_R); },
      nachher: () => { erde.visible = bahn.visible = raum.visible = true; sonne.scale.setScalar(1); },
    },
  };
}
