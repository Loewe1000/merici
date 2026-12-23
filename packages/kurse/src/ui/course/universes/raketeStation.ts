/**
 * Die Raumwerft am Ende der Bahn: Holzdeck mit Landefeldern, Andockringe je Spur (Messing leuchtet, wo angedockt wird), dahinter ein
 * gemütliches Wohnrohr mit warmen Fenstern, Gewächshaus, Werftkran, Lichterkette und Solarflügeln.
 * Lokal ist z = 0 die oberste Reihe, die Spuren liegen bei x = 0, 1, 2, …
 */
import * as THREE from "three";
import { Bau, busch, dielen, fahne, FARBE, fass, kiste, Q, zufall, type V3 } from "../welt";
import { gemalt, gerade, glanzTextur, lichtfleck } from "./raketeBuehne";

export interface Station {
  gruppe: THREE.Group;
  tick(zeit: number): void;
  /** Andocken: 0 bis 1, die Ringe leuchten auf */
  gruss(staerke: number): void;
}

const zellen = () =>
  gemalt(256, 384, (g, w, h) => {
    g.fillStyle = gerade(g, 0, 0, w, h, [[0, "#1f4f9c"], [0.5, "#3a86d0"], [1, "#1c4288"]]);
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(200,232,255,.4)";
    g.lineWidth = 2;
    for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo((w * i) / 6, 0); g.lineTo((w * i) / 6, h); g.stroke(); }
    for (let i = 1; i < 9; i++) { g.beginPath(); g.moveTo(0, (h * i) / 9); g.lineTo(w, (h * i) / 9); g.stroke(); }
    g.fillStyle = gerade(g, 0, 0, w, h * 0.7, [[0.2, "rgba(255,255,255,0)"], [0.45, "rgba(255,255,255,.28)"], [0.7, "rgba(255,255,255,0)"]]);
    g.fillRect(0, 0, w, h);
  });

export function baueStation(spuren: number, ziel: number | undefined, mat: THREE.Material): Station {
  const gruppe = new THREE.Group();
  const mitte = (spuren - 1) / 2;
  const breit = spuren + 1.1;
  const [b, licht] = [new Bau(), new Bau()];
  const [links, rechts] = [mitte - breit / 2, mitte + breit / 2];

  // Deck aus Dielen mit Messingkante, darunter zwei rote Schwimmer
  dielen(b, breit, 1.9, { x: mitte, y: -0.03, z: -0.42, brett: 0.27 });
  b.quader(breit + 0.08, 0.13, 0.09, FARBE.messing, { p: [mitte, -0.08, 0.56] });
  for (const x of [links, rechts]) b.quader(0.09, 0.13, 1.95, FARBE.messing, { p: [x, -0.08, -0.42] });
  for (const z of [0.2, -1]) b.rohr(0.17, 0.17, breit - 0.3, FARBE.rot, { p: [mitte, -0.32, z], r: [0, 0, Q] }, 14);

  // Andockwand: niedrige Brüstung, je Spur ein Kragen mit Ring, leicht nach oben gekippt (von hinten und von oben zu sehen)
  const KIPP = -0.62;
  const RING: V3 = [0, 0.5, -0.98];
  b.quader(breit - 0.2, 0.5, 0.3, FARBE.creme, { p: [mitte, 0.22, -1.24] }, 0.06).quader(breit - 0.12, 0.09, 0.36, FARBE.rot, { p: [mitte, 0.5, -1.24] }, 0.03);
  for (let l = 0; l < spuren; l++) {
    const offen = ziel === undefined || ziel === l;
    const p: V3 = [l, RING[1], RING[2]];
    b.rohr(0.45, 0.45, 0.16, offen ? FARBE.rot : FARBE.metall, { p: [l, p[1] - 0.05, p[2] - 0.08], r: [Q + KIPP, 0, 0] }, 28);
    if (!offen) {
      // Verschlossene Luke mit Handrad
      b.rohr(0.37, 0.39, 0.08, FARBE.metallHell, { p: [l, p[1] + 0.02, p[2] + 0.03], r: [Q + KIPP, 0, 0] }, 26)
        .ring(0.17, 0.025, FARBE.metallDunkel, { p: [l, p[1] + 0.07, p[2] + 0.08], r: [KIPP, 0, 0] })
        .quader(0.34, 0.04, 0.03, FARBE.metallDunkel, { p: [l, p[1] + 0.07, p[2] + 0.08], r: [KIPP, 0, 0] }, 0)
        .quader(0.04, 0.34, 0.03, FARBE.metallDunkel, { p: [l, p[1] + 0.07, p[2] + 0.08], r: [KIPP, 0, 0] }, 0);
    }
  }
  const ringBau = new Bau();
  const flecken: THREE.Sprite[] = [];
  const glanz = glanzTextur();
  for (let l = 0; l < spuren; l++) {
    if (ziel !== undefined && ziel !== l) continue;
    ringBau.ring(0.42, 0.075, "#ffd15c", { p: [l, RING[1] + 0.02, RING[2] + 0.02], r: [KIPP, 0, 0] });
    licht.rohr(0.36, 0.36, 0.02, "#7a4316", { p: [l, RING[1] + 0.03, RING[2] + 0.03], r: [Q + KIPP, 0, 0] }, 26)
      .rohr(0.24, 0.24, 0.02, "#e08a2c", { p: [l, RING[1] + 0.042, RING[2] + 0.045], r: [Q + KIPP, 0, 0] }, 24)
      .rohr(0.12, 0.12, 0.02, "#ffe7a8", { p: [l, RING[1] + 0.054, RING[2] + 0.06], r: [Q + KIPP, 0, 0] }, 20);
    const f = lichtfleck(2, 0.3, glanz);
    f.position.set(l, RING[1] + 0.1, RING[2] + 0.15);
    flecken.push(f);
    gruppe.add(f);
  }
  const ringMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, emissive: "#ffb02e", emissiveIntensity: 0.3 });
  gruppe.add(ringBau.netz(ringMat));

  // Wohnrohr quer hinter dem Dock
  const [Y, Z, R] = [0.55, -2.55, 0.98];
  const L = breit - 0.7;
  b.rohr(R, R, L, FARBE.creme, { p: [mitte, Y, Z], r: [0, 0, Q] }, 36);
  for (let i = 0; i <= spuren; i++) {
    const x = mitte - L / 2 + (L * i) / spuren;
    b.rohr(R + 0.035, R + 0.035, i % spuren ? 0.1 : 0.2, i % spuren ? FARBE.cremeDunkel : FARBE.rot, { p: [x, Y, Z], r: [0, 0, Q] }, 36);
  }
  const umKreis = (winkel: number, ab = 0): [number, number] => [Y + Math.sin(winkel) * (R + ab), Z + Math.cos(winkel) * (R + ab)];
  for (let l = 0; l < spuren; l++) {
    const x = mitte - L / 2 + (L * (l + 0.5)) / spuren;
    // Rundes Fenster schräg nach vorn, darüber ein Dachfenster
    const [y, z] = umKreis(0.62, 0.01);
    b.ring(0.2, 0.042, FARBE.messing, { p: [x, y, z], r: [-0.62, 0, 0] });
    licht.rohr(0.19, 0.19, 0.03, "#ffcf7a", { p: [x, y, z], r: [Q - 0.62, 0, 0] }, 22).rohr(0.1, 0.1, 0.034, "#fff0bf", { p: [x, y + 0.005, z + 0.005], r: [Q - 0.62, 0, 0] }, 16);
    b.quader(0.025, 0.36, 0.03, FARBE.holzDunkel, { p: [x, y + 0.012, z + 0.016], r: [-0.62, 0, 0] }, 0).quader(0.36, 0.025, 0.03, FARBE.holzDunkel, { p: [x, y + 0.012, z + 0.016], r: [-0.62, 0, 0] }, 0);
    const [y2, z2] = umKreis(1.25, 0.005);
    b.quader(0.42, 0.26, 0.05, FARBE.holz, { p: [x, y2, z2], r: [-1.25, 0, 0] });
    licht.quader(0.15, 0.18, 0.06, "#ffdc93", { p: [x - 0.095, y2 + 0.004, z2 + 0.002], r: [-1.25, 0, 0] }, 0).quader(0.15, 0.18, 0.06, "#ffdc93", { p: [x + 0.095, y2 + 0.004, z2 + 0.002], r: [-1.25, 0, 0] }, 0);
  }
  // Runde Endmodule mit roter Kappe
  for (const s of [-1, 1]) {
    const x = mitte + s * (L / 2 + 0.42);
    b.kugel(0.86, FARBE.creme, { p: [x, Y, Z] }, 26).teil(new THREE.SphereGeometry(0.89, 26, 8, 0, Math.PI * 2, 0, 0.75), FARBE.rot, { p: [x, Y, Z], r: [0, 0, -s * 0.55], glatt: true }).kugel(0.1, FARBE.messing, { p: [x + s * 0.47, Y + 0.77, Z] }, 10);
    const [n, r]: [THREE.Vector3, V3] = [new THREE.Vector3(s * 0.35, 0.5, 0.8).normalize(), [-0.56, s * 0.35, 0]];
    b.ring(0.24, 0.045, FARBE.messing, { p: [x + n.x * 0.85, Y + n.y * 0.85, Z + n.z * 0.85], r });
    licht.kugel(0.23, "#ffd98a", { p: [x + n.x * 0.8, Y + n.y * 0.8, Z + n.z * 0.8], s: [1, 1, 0.45], r }, 16);
  }

  // Gewächshaus auf dem Rohr
  const hausX = mitte - L * 0.26;
  b.rohr(0.46, 0.5, 0.12, FARBE.holz, { p: [hausX, Y + R - 0.02, Z] }, 20).rohr(0.42, 0.42, 0.06, FARBE.erdeDunkel, { p: [hausX, Y + R + 0.05, Z] }, 18);
  busch(b, hausX - 0.12, Z + 0.1, Y + R + 0.06, 0.55, 0);
  busch(b, hausX + 0.14, Z - 0.1, Y + R + 0.06, 0.5, 1);
  for (let i = 0; i < 5; i++) b.kugel(0.04, i % 2 ? FARBE.rot : FARBE.gelb, { p: [hausX + Math.cos(i * 1.9) * 0.2, Y + R + 0.27, Z + Math.sin(i * 1.9) * 0.2] }, 8);
  for (const w of [0, Q]) b.teil(new THREE.TorusGeometry(0.44, 0.02, 6, 20, Math.PI), FARBE.messing, { p: [hausX, Y + R + 0.04, Z], r: [0, w, 0], glatt: true });
  const glas = new THREE.Mesh(new THREE.SphereGeometry(0.44, 22, 10, 0, Math.PI * 2, 0, Q), new THREE.MeshStandardMaterial({ color: "#c9f5ee", transparent: true, opacity: 0.26, roughness: 0.08, depthWrite: false }));
  glas.position.set(hausX, Y + R + 0.04, Z);
  glas.renderOrder = 3;
  gruppe.add(glas);

  // Werftkran mit Haken, Schornstein und Fahne auf der anderen Seite
  const kranX = rechts - 0.12;
  b.rohr(0.09, 0.12, 1.5, FARBE.metall, { p: [kranX, 0.7, -1.1] }, 12).rohr(0.17, 0.17, 0.12, FARBE.messing, { p: [kranX, 1.42, -1.1] }, 14);
  for (const y of [1.52, 1.72]) b.quader(1.5, 0.05, 0.05, FARBE.gelb, { p: [kranX - 0.35, y, -1.1] }, 0);
  for (let i = 0; i < 6; i++) b.quader(0.3, 0.035, 0.04, FARBE.gelb, { p: [kranX - 0.98 + i * 0.25, 1.62, -1.1], r: [0, 0, i % 2 ? 0.75 : -0.75] }, 0);
  b.quader(0.28, 0.26, 0.24, FARBE.rot, { p: [kranX + 0.36, 1.62, -1.1] });
  const mastX = mitte + L * 0.24;
  b.rohr(0.15, 0.17, 0.36, FARBE.rotDunkel, { p: [mastX, Y + R + 0.1, Z - 0.1] }, 14).ring(0.155, 0.03, FARBE.cremeDunkel, { p: [mastX, Y + R + 0.28, Z - 0.1], r: [Q, 0, 0] });
  fahne(b, mastX + 0.45, Y + R - 0.08, Z, FARBE.petrol, 0.6);

  // Fracht am Rand des Decks
  kiste(b, links + 0.3, -0.02, -0.95, 0.36);
  kiste(b, links + 0.27, 0.29, -0.97, 0.26, FARBE.holz);
  fass(b, rechts - 0.32, -0.02, -0.68, 0.52);

  // Lichterkette über der Brüstung
  const pfosten = [links + 0.12, ...Array.from({ length: Math.max(1, Math.round(spuren / 2)) - 1 }, (_, i, a = Math.round(spuren / 2)) => links + 0.12 + ((breit - 0.24) * (i + 1)) / a), rechts - 0.12];
  const bunt = ["#ffe08a", "#ff9d7a", "#a8f0dc", "#ffc4dc"];
  for (let i = 0; i < pfosten.length; i++) {
    if (i < pfosten.length - 1) b.rohr(0.03, 0.035, 1.1, FARBE.holzDunkel, { p: [pfosten[i], 0.9, -1.38] }, 8);
    if (!i) continue;
    const [a, c] = [pfosten[i - 1], pfosten[i]];
    const punkte: V3[] = Array.from({ length: 9 }, (_, k) => [a + ((c - a) * k) / 8, 1.42 - Math.sin((k / 8) * Math.PI) * 0.28, -1.38]);
    b.schlauch(punkte, 0.012, FARBE.dunkel, {}, 20);
    punkte.slice(1, -1).forEach((p, k) => licht.kugel(0.055, bunt[(k + i) % bunt.length], { p: [p[0], p[1] - 0.06, p[2]] }, 8));
  }

  // Solarflügel: Rahmen aus Messing, zur Kamera gekippt
  const flaeche = new THREE.PlaneGeometry(1.24, 1.86);
  const tafeln = new THREE.InstancedMesh(flaeche, new THREE.MeshStandardMaterial({ map: zellen(), roughness: 0.3, emissive: "#1a4a90", emissiveIntensity: 0.35 }), 4);
  const o = new THREE.Object3D();
  let nr = 0;
  for (const s of [-1, 1]) {
    const start = mitte + s * (L / 2 + 1.2);
    b.rohr(0.055, 0.055, 3.2, FARBE.messing, { p: [start + s * 1.4, Y, Z], r: [0, 0, Q] }, 10);
    for (let k = 0; k < 2; k++) {
      const p: V3 = [start + s * (0.78 + k * 1.42), Y, Z];
      b.quader(1.36, 1.98, 0.06, FARBE.messing, { p, r: [-0.95, 0, 0] });
      o.position.set(...p);
      o.rotation.set(-0.95, 0, 0);
      o.translateZ(0.036);
      o.updateMatrix();
      tafeln.setMatrixAt(nr++, o.matrix);
    }
  }
  gruppe.add(tafeln);

  gruppe.add(b.netz(mat));
  const lampen = licht.netz(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
  lampen.castShadow = lampen.receiveShadow = false;
  gruppe.add(lampen);
  // Warmer Schein um das Rohr und Blinklicht am Kran
  const waerme = lichtfleck(1, 0.2, glanz);
  waerme.scale.set(L + 2.4, 2.6, 1);
  waerme.position.set(mitte, Y + 0.5, Z + 1.1);
  gruppe.add(waerme);
  const blinker = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshBasicMaterial({ color: "#ff6b57", toneMapped: false }));
  blinker.position.set(kranX, 1.84, -1.1);
  gruppe.add(blinker);

  let gruss = 0;
  const tick = (zeit: number) => {
    const puls = 0.5 + 0.5 * Math.sin(zeit * 2.2);
    ringMat.emissiveIntensity = 0.24 + puls * 0.2 + gruss * 1.1;
    for (const f of flecken) {
      f.material.opacity = (ziel === undefined ? 0.12 : 0.28) + puls * 0.12 + gruss * 0.5;
      f.scale.setScalar(2.1 + gruss * 1.6);
    }
    waerme.material.opacity = 0.17 + Math.sin(zeit * 0.9 + zufall(3)) * 0.03 + gruss * 0.2;
    blinker.material.color.set(Math.sin(zeit * 2.6) > 0.5 ? "#ff8a73" : "#7a2b2a");
  };
  tick(0);
  return { gruppe, tick, gruss: (s) => { gruss = s; } };
}
