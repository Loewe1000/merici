// Krug, Kelle, Scherben und der Schnitt durch einen geplatzten Krug. Kennt keine Regeln.
import * as THREE from "three";
import { Bau } from "../../spielwerk/bau.js";
import { leinwand } from "../../spielwerk/welt.js";
import { breite, bruchTeil, formel, HOCH, maleKrug, teil } from "./kreide.js";

/** Saft je Nenner: gleich große Stücke haben dieselbe Farbe */
export const SAFT = { 2: 0x7a3a86, 3: 0x3f5fae, 4: 0xc23350, 5: 0xdc9d22, 6: 0xd8608a, 8: 0xe07a2a, 10: 0xb8552c, 12: 0x6f9a3c };
export const saft = (n) => SAFT[n] ?? 0xa83252;

const PROFIL = [[0, 0], [0.7, 0], [0.8, 0.04], [0.95, 0.2], [1.05, 0.5], [1.09, 0.85], [1.08, 1.25], [1.0, 1.58], [0.85, 1.84], [0.7, 2.02],
  [0.66, 2.14], [0.74, 2.32], [0.75, 2.38], [0.68, 2.38], [0.6, 2.16], [0.62, 1.98]];
const TON = new THREE.Color(0xb8733f), GLASUR = new THREE.Color(0x27404a), GLASUR2 = new THREE.Color(0x355863);
export const KRUGHOCH = 2.38;
let krugForm = null, tafelForm = null, henkel = null;
const kurve = () => new THREE.CatmullRomCurve3(PROFIL.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, "catmullrom", 0.35).getPoints(70);
/** Halbmesser des Bauchs in Höhe y */
function radius(y) {
  for (let i = 1; i < PROFIL.length; i++) {
    const [r0, y0] = PROFIL[i - 1], [r1, y1] = PROFIL[i];
    if (y >= y0 && y <= y1) return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0 || 1);
  }
  return 1;
}
function formen() {
  if (krugForm) return;
  krugForm = new THREE.LatheGeometry(kurve().map((p) => new THREE.Vector2(Math.max(0.001, p.x), p.y)), 56);
  const p = krugForm.attributes.position, farbe = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)),
      kante = 0.17 + Math.sin(a * 5) * 0.025 + Math.sin(a * 11 + 1) * 0.015; // unten bleibt roher Ton stehen
    if (y < kante || (y > 2.33 && Math.hypot(p.getX(i), p.getZ(i)) > 0.6)) c.copy(TON);
    else c.copy(GLASUR).lerp(GLASUR2, Math.max(0, (y - 1.3) / 0.9));
    farbe.set([c.r, c.g, c.b], i * 3);
  }
  krugForm.setAttribute("color", new THREE.BufferAttribute(farbe, 3));
  const b = new Bau();
  b.dazu(new THREE.TorusGeometry(0.42, 0.11, 12, 26, Math.PI * 1.15), 0x355863, { p: [1.0, 1.42, 0], r: [0, 0, -Math.PI * 0.6], s: [0.95, 1.25, 1] });
  henkel = b.netz().geometry;
  // Schreibfläche auf dem Bauch, von vorn gesehen unverzerrt
  const nx = 26, ny = 20, ecken = [], uv = [], idx = [];
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const u = i / nx, v = j / ny, x = (u - 0.5) * 2, y = 0.2 + v * 1.5, r = radius(y) + 0.012;
      ecken.push(x, y, Math.sqrt(Math.max(0.03, r * r - x * x)));
      uv.push(u, v);
      if (i < nx && j < ny) { const a = j * (nx + 1) + i; idx.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1); }
    }
  tafelForm = new THREE.BufferGeometry();
  tafelForm.setAttribute("position", new THREE.Float32BufferAttribute(ecken, 3));
  tafelForm.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  tafelForm.setIndex(idx);
}

/** „1 Liter“: Zahl in der Matheschrift, das Wort in der Hausschrift */
function schild1(c, fassteil, x, y, gr) {
  c.font = `500 ${gr * 0.88}px "Jost", sans-serif`;
  const wort = c.measureText("Liter").width, zahl = breite(c, fassteil, gr), l = x - (zahl + gr * 0.22 + wort) / 2;
  formel(c, fassteil, l + zahl / 2, y, gr, "#33261d", 0.02);
  c.font = `500 ${gr * 0.88}px "Jost", sans-serif`;
  c.textAlign = "left";
  c.fillText("Liter", l + zahl + gr * 0.22, y + gr * 0.31);
}
/** fasst: { text: "1" oder Bruchteile, w } */
export function baueKrug(fassteil, groesse) {
  formen();
  const g = new THREE.Group(), leib = new THREE.Group(),
    stoff = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.36, metalness: 0.04 }),
    m = new THREE.Mesh(krugForm.clone(), stoff), h = new THREE.Mesh(henkel.clone(), stoff);
  m.castShadow = m.receiveShadow = h.castShadow = true;
  h.rotation.y = -0.45;
  const B = 640, H = 480, tex = leinwand(B, H, () => {}), c = tex.image.getContext("2d"),
    tafel = new THREE.Mesh(tafelForm.clone(), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, depthWrite: false }));
  leib.add(m, h, tafel);
  // Schild am Hals: so viel passt hinein
  const bruch = typeof fassteil[0] !== "string", sb = bruch ? 1.3 : 1.12, sh = bruch ? 0.7 : 0.42;
  const st = leinwand(Math.round(sb * 260), Math.round(sh * 260), (k, b, hh) => {
    k.fillStyle = "#c9a874";
    k.beginPath(); k.roundRect(2, 2, b - 4, hh - 4, 26); k.fill();
    k.fillStyle = "#fbf1da";
    k.beginPath(); k.roundRect(9, 9, b - 18, hh - 18, 20); k.fill();
    schild1(k, fassteil, b / 2, hh / 2, bruch ? 72 : 74);
  });
  const schild = new THREE.Mesh(new THREE.PlaneGeometry(sb, sh), new THREE.MeshBasicMaterial({ map: st, transparent: true, toneMapped: false }));
  schild.position.set(0, bruch ? 2.06 : 2.02, 0.9);
  schild.rotation.x = -0.1;
  leib.add(schild);
  // Schaumkrone
  const schaum = new THREE.Group(), sm = new THREE.MeshStandardMaterial({ color: 0xfff0ee, roughness: 0.9 }),
    sf = new THREE.SphereGeometry(1, 14, 10);
  for (let i = 0; i < 17; i++) {
    const a = i * 2.4, r = 0.13 * Math.sqrt(i) , k = new THREE.Mesh(sf, sm);
    k.position.set(Math.cos(a) * r, 0.12 + 0.2 * (1 - r / 0.6), Math.sin(a) * r);
    k.scale.setScalar(0.2 + ((i * 7) % 5) * 0.022);
    schaum.add(k);
  }
  schaum.position.y = KRUGHOCH - 0.14;
  schaum.visible = false;
  leib.add(schaum);
  leib.scale.setScalar(groesse);
  g.add(leib);
  return {
    g, leib, schaum, groesse,
    schreibe(was, fort = 1, klein = false) {
      maleKrug(c, B, H, was, fort, klein);
      tex.needsUpdate = true;
    },
    /** Höhe des Rands */
    rand: KRUGHOCH * groesse,
  };
}

let rollhaken = null;
/** Rollhaken für eine Kelle: Die Messinghülse umfasst die Schiene und gleitet darauf, darunter hängt am Seil der Haken.
 *  stelle(ring, schiene, hx, oese, halt): Im Punkt ring liegt der Ring der Kelle im Haken, das Seil reicht immer hinauf zur Hülse bei hx.
 *  Zum Gießen kommt ein zweites Seil mit kleinem Haken herunter und hält den Topf an der Öse: halt 0 (aufgerollt) bis 1 (eingehängt) */
export function baueRollhaken() {
  const EISEN = 0x4b4651, MESSING = 0xd9a441, HOCH = 0.44;
  if (!rollhaken) {
    const b = new Bau();
    b.rolle(0.135, 0.135, 0.2, MESSING, { r: [0, 0, Math.PI / 2], n: 24 });
    for (const x of [-0.11, 0.11]) b.dazu(new THREE.TorusGeometry(0.135, 0.032, 10, 26), MESSING, { p: [x, 0, 0], r: [0, Math.PI / 2, 0] });
    b.kugel(0.06, EISEN, { p: [0, -0.16, 0.02] });
    const huelse = b.netz().geometry,
      bogen = [[0, HOCH], [0, 0.37], [-0.09, 0.29], [-0.16, 0.17], [-0.12, 0.045], [0, 0], [0.12, 0.045], [0.165, 0.16], [0.15, 0.24]];
    b.dazu(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bogen.map(([x, y]) => new THREE.Vector3(x, y, 0))), 40, 0.042, 10), EISEN);
    b.kugel(0.055, EISEN, { p: [0.15, 0.25, 0] });
    b.kugel(0.062, EISEN, { p: [0, HOCH, 0] });
    rollhaken = { huelse, haken: b.netz().geometry };
  }
  const g = new THREE.Group(), st = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.25 }),
    huelse = new THREE.Mesh(rollhaken.huelse.clone(), st), haken = new THREE.Mesh(rollhaken.haken.clone(), st),
    seil = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 8), new THREE.MeshStandardMaterial({ color: 0x5a4030, roughness: 0.9 })),
    haken2 = new THREE.Mesh(rollhaken.haken.clone(), st), seil2 = new THREE.Mesh(seil.geometry.clone(), seil.material), KLEIN = 0.6;
  for (const m of [huelse, haken, seil, haken2, seil2]) m.castShadow = true;
  for (const m of [haken, haken2]) m.rotation.set(0, -0.3, 0, "ZYX"); // Ring und Haken stehen wie zwei Kettenglieder zueinander
  haken2.scale.setScalar(KLEIN);
  g.add(huelse, haken, seil, haken2, seil2);
  const oben = new THREE.Vector3(), unten = new THREE.Vector3(), zug = new THREE.Vector3(), HOCHAUF = new THREE.Vector3(0, 1, 0);
  /** Haken in den Punkt p, in Richtung Hülse geneigt, das Seil gespannt dazwischen */
  const haenge = (h, s, [x, y, z], hoch) => {
    const n = Math.atan2(x - oben.x, Math.max(0.2, oben.y - y));
    h.position.set(x, y, z);
    h.rotation.z = n;
    unten.set(x - Math.sin(n) * hoch, Math.min(oben.y - 0.02, y + Math.cos(n) * hoch), z);
    zug.subVectors(oben, unten);
    s.scale.y = zug.length();
    s.position.addVectors(oben, unten).multiplyScalar(0.5);
    s.quaternion.setFromUnitVectors(HOCHAUF, zug.normalize());
  };
  return {
    g,
    stelle(ring, schiene, hx, oese, halt) {
      huelse.position.set(hx, schiene + 0.05, 0);
      oben.set(hx, schiene - 0.08, 0);
      haenge(haken, seil, ring, HOCH);
      haken2.visible = seil2.visible = halt > 0.02;
      if (halt > 0.02) haenge(haken2, seil2, [hx + (oese.x - hx) * halt, schiene - 0.35 + (oese.y - schiene + 0.35) * halt, oese.z * halt], HOCH * KLEIN);
    },
  };
}

/** Kelle, ihr Ring liegt im Punkt (0|0|0) im Haken. anteil in Litern bestimmt die Größe des Kellentopfs */
export function baueKelle(k, anteil) {
  const g = new THREE.Group(), R = 0.36 + 0.2 * Math.cbrt(anteil), farbe = saft(k.n), b = new Bau(), KUPFER = 0xc98350;
  b.dazu(new THREE.TorusGeometry(0.15, 0.036, 10, 28), KUPFER, { p: [0, -0.075, 0], r: [0, 0.95, 0] });
  b.rolle(0.05, 0.062, 0.62, 0x8a5a36, { p: [0, -0.56, 0], n: 12 });
  b.rolle(0.045, 0.045, 0.26, KUPFER, { p: [0, -0.96, 0], n: 12 });
  g.add(b.netz());
  const topf = new THREE.Mesh(new THREE.SphereGeometry(R, 32, 16, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.58),
    new THREE.MeshStandardMaterial({ color: KUPFER, roughness: 0.32, metalness: 0.35, side: THREE.DoubleSide }));
  const ty = -1.0 - R * 0.35;
  topf.position.y = ty;
  topf.castShadow = true;
  const rand = new THREE.Mesh(new THREE.TorusGeometry(R * 0.97, 0.035, 10, 36), topf.material);
  rand.rotation.x = Math.PI / 2;
  rand.position.y = ty + R * 0.25;
  const spiegel = new THREE.Mesh(new THREE.CircleGeometry(R * 0.95, 30), new THREE.MeshStandardMaterial({ color: farbe, roughness: 0.15 }));
  spiegel.rotation.x = -Math.PI / 2;
  spiegel.position.y = ty + R * 0.2;
  const tex = leinwand(256, 256, (c) => {
    c.fillStyle = "#" + new THREE.Color(farbe).getHexString();
    c.beginPath(); c.arc(128, 128, 126, 0, 7); c.fill();
    c.fillStyle = "#fffaf0";
    c.beginPath(); c.arc(128, 128, 110, 0, 7); c.fill();
    const t = teil(k), gr = typeof t === "string" ? 106 : k.n > 9 ? 94 : 102;
    formel(c, [t], 128, 128, gr, "#2c211b", 0.035);
  });
  const schild = new THREE.Mesh(new THREE.CircleGeometry(0.47, 40), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }));
  schild.position.set(0, ty - 0.08, R + 0.05);
  // Zwei Ösen am Rand: Hier fasst beim Gießen das zweite Seil
  const oese = [R + 0.07, ty + R * 0.25];
  for (const x of [-1, 1]) {
    const o = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.026, 8, 18), topf.material);
    o.position.set(x * oese[0], oese[1], 0);
    g.add(o);
  }
  g.add(topf, rand, spiegel, schild);
  // tief: So weit reicht die Kelle mit ihrem Schild unter den Ring
  return { g, k, spiegel, schild, topf: ty, R, farbe, oese, tief: -ty + Math.max(R, 0.56) };
}

/** Schnitt durch den geplatzten Krug: Schichten gleichnamig beschriftet, Strich beim Fassungsvermögen, daneben der Überstand als Bruch */
export function baueSchnitt({ schichten, fasst, summe, fassteil, zuviel }) {
  const B = 620, H = 760, UNTEN = 716, je = Math.min(470 / fasst, 650 / summe), VOLL = je * fasst;
  const t = leinwand(B, H, (c) => {
    c.fillStyle = "#c9a874";
    c.beginPath(); c.roundRect(4, 4, B - 8, H - 8, 40); c.fill();
    c.fillStyle = "#fff8e9";
    c.beginPath(); c.roundRect(14, 14, B - 28, H - 28, 32); c.fill();
    const l = 50, br = 300;
    let y = UNTEN;
    for (const s of schichten) {
      const h = s.w * je;
      c.fillStyle = "#" + new THREE.Color(s.farbe).getHexString();
      c.fillRect(l, y - h, br, h);
      c.fillStyle = "#fff8e9";
      c.fillRect(l, y - h, br, 4);
      y -= h;
    }
    const strich = UNTEN - VOLL;
    // was über den Rand geht
    c.fillStyle = "#fff8e966";
    for (let x = l - 200; x < l + br; x += 22) {
      c.save(); c.beginPath(); c.rect(l, y, br, strich - y); c.clip();
      c.beginPath(); c.moveTo(x, strich); c.lineTo(x + 200, strich - 200); c.lineTo(x + 208, strich - 200); c.lineTo(x + 8, strich); c.fill();
        c.restore();
    }
    c.strokeStyle = "#33261d"; c.lineWidth = 9; c.lineCap = "round"; c.lineJoin = "round";
    c.beginPath(); c.moveTo(l - 5, strich); c.lineTo(l - 5, UNTEN + 4); c.lineTo(l + br + 5, UNTEN + 4); c.lineTo(l + br + 5, strich); c.stroke();
    c.lineWidth = 7; c.setLineDash([18, 14]);
    c.beginPath(); c.moveTo(l - 26, strich); c.lineTo(l + br + 40, strich); c.stroke(); c.setLineDash([]);
    schild1(c, fassteil, l + br + 126, strich + (typeof fassteil[0] === "string" ? 58 : 90), 74);
    // Beschriftung zuletzt, mit einem Fleck Farbe darunter, damit der Strich nicht hindurchläuft
    let yy = UNTEN;
    for (const x of schichten) {
      const h = x.w * je, gr = Math.min(62, (h - 10) / HOCH);
      if (gr >= 30) {
        c.fillStyle = "#" + new THREE.Color(x.farbe).getHexString();
        c.beginPath(); c.roundRect(l + br / 2 - gr * 0.85, yy - h / 2 - gr * 1.02, gr * 1.7, gr * 2.04, 14); c.fill();
        formel(c, [bruchTeil(x.bruch)], l + br / 2, yy - h / 2, gr, "#ffffff", 0.03);
      }
      yy -= h;
    }
    // Überstand
    c.lineWidth = 6; c.strokeStyle = "#a8264a";
    c.beginPath(); c.moveTo(l + br + 26, y + 3); c.lineTo(l + br + 26, strich - 10); c.stroke();
    const gr = 82, b = [bruchTeil(zuviel)];
    formel(c, b, l + br + 48 + breite(c, b, gr) / 2, Math.min((y + strich) / 2, strich - gr * 1.1), gr, "#a8264a", 0.045);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.36, (2.36 * H) / B),
    new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }));
  return m;
}
