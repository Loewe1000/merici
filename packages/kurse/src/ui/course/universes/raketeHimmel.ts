/**
 * Weltraum im Bilderbuch-Stil: gemalter Himmel (Nachtblau bis Petrol, Nebel in Flieder, Rosa und Türkis), davor Planeten mit Ringen und
 * Monden, die am Bildrand stehen und beim Fliegen langsam vorbeiziehen, und zwei Sternenschichten im Raum (Parallaxe).
 */
import * as THREE from "three";
import { beiThemaWechsel, istDunkel, klemme } from "../welt";
import { deckend, funkelTextur, gemalt, gerade, hash, RAUM, rund } from "./raketeBuehne";

/** Himmel genau im Seitenverhältnis des Rahmens (nichts wird gedehnt) */
function himmelTextur(seiten: number, dunkel: boolean): THREE.CanvasTexture {
  const breite = seiten >= 1 ? 1024 : 1024 * seiten;
  return gemalt(Math.max(200, breite), Math.max(200, breite / seiten), (g, w, h) => {
    g.fillStyle = gerade(g, 0, 0, w * 0.25, h, [[0, "#0d1440"], [0.45, "#16286a"], [1, "#0f5872"]]);
    g.fillRect(0, 0, w, h);
    const gross = Math.max(w, h);
    g.globalCompositeOperation = "screen";
    // Zwei Nebelzüge quer durch das Bild, je aus vielen weichen Wolken
    const zug = (von: [number, number], bis: [number, number], farben: string[], n: number, saat: number, kraft: number) => {
      for (let i = 0; i < n; i++) {
        const t = hash(i, saat);
        const bauch = Math.sin(t * Math.PI);
        const x = (von[0] + (bis[0] - von[0]) * t + (hash(i, saat, 1) - 0.5) * 0.3) * w;
        const y = (von[1] + (bis[1] - von[1]) * t + Math.sin(t * 7 + saat) * 0.05 + (hash(i, saat, 2) - 0.5) * 0.28 * (0.4 + bauch)) * h;
        const r = gross * (0.05 + hash(i, saat, 3) * 0.15);
        const f = farben[Math.floor(hash(i, saat, 4) * farben.length)];
        const a = kraft * (0.5 + 0.5 * bauch) * (0.6 + hash(i, saat, 5) * 0.4);
        g.fillStyle = rund(g, x, y, r, [[0, deckend(f, a)], [0.5, deckend(f, a * 0.45)], [1, deckend(f, 0)]]);
        g.fillRect(x - r, y - r, r * 2, r * 2);
      }
    };
    zug([-0.1, 0.72], [1.1, 0.12], [RAUM.flieder, "#7a5fd0", RAUM.rosa, "#5b6fe0"], 60, 11, 0.2);
    zug([-0.1, 1.05], [1.1, 0.62], [RAUM.tuerkis, "#2fa3b8", "#3f7fd6"], 44, 23, 0.17);
    zug([0.05, 0.6], [0.95, 0.2], ["#ffd9c0", RAUM.rosa], 14, 37, 0.13);
    g.globalCompositeOperation = "source-over";
    for (let i = 0; i < 340; i++) {
      const s = 0.5 + hash(i, 3, 3) ** 3 * 1.3;
      g.fillStyle = deckend(hash(i, 4, 3) > 0.75 ? "#ffe6c4" : "#e6f2ff", 0.25 + hash(i, 5, 3) * 0.55);
      g.beginPath();
      g.arc(hash(i, 1, 3) * w, hash(i, 2, 3) * h, s, 0, Math.PI * 2);
      g.fill();
    }
    if (dunkel) {
      g.fillStyle = "rgba(6,9,30,.3)";
      g.fillRect(0, 0, w, h);
    }
    // Leichtes Korn gegen Streifen im Verlauf
    const bild = g.getImageData(0, 0, w, h);
    for (let i = 0; i < bild.data.length; i += 4) {
      const n = (Math.random() - 0.5) * 5;
      for (let k = 0; k < 3; k++) bild.data[i + k] += n;
    }
    g.putImageData(bild, 0, 0);
  });
}

/** Oberfläche eines Planeten: wellige Bänder und runde Flecken */
const planetTextur = (baender: string[], flecken: string, saat: number) =>
  gemalt(512, 256, (g, w, h) => {
    g.fillStyle = baender[0];
    g.fillRect(0, 0, w, h);
    const n = baender.length * 2;
    for (let i = 0; i < n; i++) {
      g.fillStyle = baender[(i + 1) % baender.length];
      const y = ((i + 0.6) / n) * h;
      const dick = (h / n) * (0.35 + hash(i, saat) * 0.6);
      g.beginPath();
      // ganze Wellen über die Breite: Die Naht bleibt unsichtbar
      const welle = (x: number, p: number) => Math.sin((x / w) * Math.PI * 2 * (2 + (i % 3)) + p) * h * 0.012;
      for (let x = 0; x <= w; x += 8) g.lineTo(x, y + welle(x, i));
      for (let x = w; x >= 0; x -= 8) g.lineTo(x, y + dick + welle(x, i + 2));
      g.fill();
    }
    for (let i = 0; i < 9; i++) {
      const [x, y, r] = [(0.08 + hash(i, saat, 1) * 0.84) * w, (0.2 + hash(i, saat, 2) * 0.6) * h, (0.02 + hash(i, saat, 3) * 0.045) * w];
      g.fillStyle = deckend(flecken, 0.5);
      g.beginPath();
      g.ellipse(x, y, r, r * 0.62, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "rgba(255,255,255,.14)";
      g.beginPath();
      g.ellipse(x, y + r * 0.14, r * 0.8, r * 0.44, 0, 0, Math.PI * 2);
      g.fill();
    }
  });

const LICHT = new THREE.Vector3(-0.55, 0.62, 0.56).normalize();
const SCHATTEN = new THREE.Color("#2b2f6e");
/** Kugel mit fest aufgemaltem Licht (von oben links) und farbigem Saum; dreht sich nicht, kostet keine Lampe */
function kugel(textur: THREE.Texture, saum: string): THREE.Mesh {
  const g = new THREE.SphereGeometry(1, 48, 32);
  const n = g.attributes.normal;
  const farben = new Float32Array(n.count * 3);
  const [v, c, s, hell] = [new THREE.Vector3(), new THREE.Color(), new THREE.Color(saum), new THREE.Color("#ffffff")];
  for (let i = 0; i < n.count; i++) {
    v.fromBufferAttribute(n, i);
    const licht = klemme(v.dot(LICHT) * 0.75 + 0.42);
    c.copy(SCHATTEN).lerp(hell, licht * licht * (3 - 2 * licht));
    c.lerp(s, (1 - klemme(v.z)) ** 3 * 0.55 * (0.35 + licht)).toArray(farben, i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(farben, 3));
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: textur, vertexColors: true, toneMapped: false }));
}
/** Weicher Dunst um einen Planeten (steht dahinter) */
function hof(farbe: string, staerke: number): THREE.Mesh {
  const map = gemalt(128, 128, (g, w) => {
    g.fillStyle = rund(g, w / 2, w / 2, w / 2, [[0, deckend(farbe, staerke)], [0.62, deckend(farbe, staerke)], [0.74, deckend(farbe, staerke * 0.4)], [1, deckend(farbe, 0)]]);
    g.fillRect(0, 0, w, w);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  m.position.z = -0.6;
  return m;
}
/** Ringscheibe mit feinen Streifen */
function ringe(farben: string[]): THREE.Mesh {
  const map = gemalt(256, 256, (g, w) => {
    const m = w / 2;
    for (let i = 0; i < 26; i++) {
      const r = m * (0.6 + (i / 26) * 0.39);
      if (i === 14 || i === 15) continue;
      g.strokeStyle = deckend(farben[i % farben.length], 0.5 + hash(i, 9) * 0.45);
      g.lineWidth = m * 0.0165;
      g.beginPath();
      g.arc(m, m, r, 0, Math.PI * 2);
      g.stroke();
    }
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4), new THREE.MeshBasicMaterial({ map, transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
  m.rotation.set(-1.18, 0.34, 0, "ZXY");
  return m;
}

interface Koerper { gruppe: THREE.Group; ort: [number, number]; r: number; zug: number }
export interface Himmel {
  /** Rahmen neu: Seitenverhältnis der ganzen Fläche */
  rahmen(seiten: number): void;
  /** Nach jeder Kamerabewegung: Planeten stehen am Bildrand; `weg` (Reihen) schiebt sie langsam vorbei */
  folge(kamera: THREE.PerspectiveCamera, weg: number): void;
  tick(zeit: number): void;
  dispose(): void;
}
/** Entfernung der Planeten vor der Kamera */
const FERN = 260;

export function baueHimmel(scene: THREE.Scene, mitte: number): Himmel {
  let seiten = 1.4;
  const male = () => {
    if (scene.background instanceof THREE.Texture) scene.background.dispose();
    scene.background = himmelTextur(seiten, istDunkel());
  };
  male();
  const ab = beiThemaWechsel(male);

  const kulisse = new THREE.Group();
  scene.add(kulisse);
  const ringplanet = new THREE.Group();
  ringplanet.add(hof("#c79bea", 0.3), kugel(planetTextur(["#c993c9", "#e6b3c8", "#a97fc4", "#f3cdbf", "#9774c2"], "#8a62b4", 4), "#ffd9ea"), ringe(["#ffe3c2", "#e9b9d6", "#c7b0f0"]));
  const wasserwelt = new THREE.Group();
  wasserwelt.add(hof("#6fe0dc", 0.28), kugel(planetTextur(["#3fa9b8", "#5cc7bf", "#2f8fae", "#8fdcc4"], "#2b7f95", 8), "#d6fff4"));
  const mond = kugel(planetTextur(["#f0d9b2", "#e6c998"], "#c79f6d", 12), "#fff2d6");
  mond.scale.setScalar(0.24);
  wasserwelt.add(mond);
  const kupfer = new THREE.Group();
  kupfer.add(hof("#ffb37a", 0.22), kugel(planetTextur(["#e98a5a", "#f2ab72", "#cf6a4c"], "#a94f3c", 6), "#ffe0b8"));
  const koerper: Koerper[] = [
    { gruppe: ringplanet, ort: [-0.86, -0.5], r: 0.27, zug: 0.03 },
    { gruppe: wasserwelt, ort: [0.86, 0.12], r: 0.16, zug: 0.02 },
    { gruppe: kupfer, ort: [-0.84, 0.46], r: 0.062, zug: 0.012 },
  ];
  for (const k of koerper) {
    kulisse.add(k.gruppe);
    k.gruppe.traverse((o) => { o.renderOrder = -5; o.frustumCulled = false; });
  }
  // Ab und zu eine Sternschnuppe
  const schnuppe = new THREE.Mesh(
    new THREE.PlaneGeometry(46, 1.1),
    new THREE.MeshBasicMaterial({ map: gemalt(128, 8, (g, w, h) => { g.fillStyle = gerade(g, 0, 0, w, 0, [[0, "rgba(255,255,255,0)"], [0.92, "rgba(255,248,224,.95)"], [1, "rgba(255,255,255,0)"]]); g.fillRect(0, 0, w, h); }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }),
  );
  schnuppe.visible = false;
  schnuppe.renderOrder = -6;
  kulisse.add(schnuppe);

  // Sterne im Raum unter und neben der Bahn: ziehen beim Mitfliegen vorbei
  const schicht = (zahl: number, saat: number, nah: number, fern: number, groesse: number, map: THREE.Texture | null) => {
    const orte = new Float32Array(zahl * 3);
    const farben = new Float32Array(zahl * 3);
    const c = new THREE.Color();
    for (let i = 0; i < zahl; i++) {
      const seite = (hash(i, saat, 1) - 0.5) * 2.5;
      const tief = -0.95 + hash(i, saat, 2) * 0.95;
      const flach = Math.sqrt(1 - tief * tief);
      const d = nah + hash(i, saat, 5) * (fern - nah);
      orte.set([mitte + Math.sin(seite) * flach * d, 4 + tief * d, 8 - Math.cos(seite) * flach * d], i * 3);
      const w = hash(i, saat, 4);
      c.set(w > 0.72 ? "#ffe2b0" : w < 0.25 ? "#bfe9ff" : "#ffffff").toArray(farben, i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(orte, 3));
    g.setAttribute("color", new THREE.BufferAttribute(farben, 3));
    const stoff = new THREE.PointsMaterial({ size: groesse, map, vertexColors: true, transparent: true, opacity: 0.8, sizeAttenuation: false, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const p = new THREE.Points(g, stoff);
    p.frustumCulled = false;
    p.renderOrder = -4;
    scene.add(p);
    return stoff;
  };
  schicht(190, 2, 24, 90, 2, null);
  const funkeln = [schicht(16, 5, 40, 120, 17, funkelTextur()), schicht(13, 7, 40, 120, 12, funkelTextur())];

  return {
    rahmen(neu) {
      if (Math.abs(neu - seiten) < 0.02) return;
      seiten = neu;
      male();
    },
    folge(kamera, weg) {
      kulisse.position.copy(kamera.position);
      kulisse.quaternion.copy(kamera.quaternion);
      const v = kamera.view;
      // Sichtbare Fläche in der Entfernung FERN, samt Versatz der randlosen Bühne
      const halb = FERN * Math.tan((kamera.fov * Math.PI) / 360);
      const versatz = v?.enabled ? (-v.offsetY / v.fullHeight) * 2 * halb : 0;
      const breit = halb * seiten;
      const mass = Math.min(halb, breit * 1.05);
      for (const k of koerper) {
        k.gruppe.position.set(k.ort[0] * breit, k.ort[1] * halb + versatz - weg * k.zug * halb, -FERN);
        k.gruppe.scale.setScalar(k.r * mass);
      }
    },
    tick(zeit) {
      funkeln[0].opacity = 0.62 + Math.sin(zeit * 1.7) * 0.32;
      funkeln[1].opacity = 0.62 + Math.sin(zeit * 2.3 + 2) * 0.32;
      const w = zeit * 0.12;
      mond.position.set(Math.cos(w) * 1.75, Math.sin(w) * 0.55 + 0.1, Math.sin(w) * -1.5);
      const t = (zeit % 11) / 0.9;
      schnuppe.visible = t < 1;
      if (t < 1) {
        const nr = Math.floor(zeit / 11);
        const halb = FERN * 0.42;
        schnuppe.position.set((-0.9 + hash(nr, 1) * 1.1 + t * 0.55) * halb, (0.75 - hash(nr, 2) * 0.5 - t * 0.28) * halb, -FERN - 20);
        schnuppe.rotation.z = -0.47;
        (schnuppe.material as THREE.MeshBasicMaterial).opacity = Math.sin(t * Math.PI);
      }
    },
    dispose() {
      ab();
      if (scene.background instanceof THREE.Texture) scene.background.dispose();
      scene.background = null;
    },
  };
}
