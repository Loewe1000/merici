// Die Wiese in 3D: Boden mit Metergitter, Gras je Quadratmeter, Fels, Teich, Zaun, Herden, Hund, Schäferin, Nachbargarten. Kennt keine Regeln.
// Feldpunkt (x|y) in Metern ab der hinteren linken Ecke ↔ Welt (x − b/2 | 0 | y − h/2)
import * as THREE from "three";
import { Bau, stoff } from "../../spielwerk/bau.js";
import { baueWelt, KURVE, leinwand, matt } from "../../spielwerk/welt.js";
import { wuerfel } from "../../spielwerk/zufall.js";
import { baueEnte, baueHund, baueSchaeferin, schafTeile, ziegeTeile } from "./figuren.js";
import { baueHerde } from "./herde.js";

const GRAS = { frisch: 0xa9da62, wild: 0x84c94c, kurz: [0xc6db78, 0xb4cf66], braun: 0xc29a55 };
const ZEIT = {
  fruehling: { laub: 0x7fb544, bluete: 0xf4b9c8, sonne: 0xfff0d2, staerke: 2.3, boden: 0xffffff },
  sommer: { laub: 0x4f9339, bluete: 0x5a9c40, sonne: 0xffe2a8, staerke: 2.75, boden: 0xfff3c8 },
  duerre: { laub: 0x8d9a3c, bluete: 0x9a9c44, sonne: 0xffd28a, staerke: 3.0, boden: 0xf6d58c },
  herbst: { laub: 0xd98a2e, bluete: 0xc9582f, sonne: 0xffe0b4, staerke: 2.2, boden: 0xffeebf },
};
const SEITE = { b: 3.5 }; // Streifen rechts neben der Wiese: Wagen und Garten

export function baueSzene(r) {
  const w = baueWelt(r, {
    himmel: 0x8fbf6a, oeffnung: 22, umgebung: 0.25, schatten: 15,
    sonne: { farbe: 0xfff0d2, staerke: 2.3, ort: [-9, 17, 6] }, licht: { oben: 0xeaf4ff, unten: 0x7c8f4a, staerke: 1.0 },
  });
  const sz = w.szene;
  let lage = null, revier = null, zellen = [], nrLauf = 0, quer = true, zeitName = "fruehling", aktuell = [], enten = [], wasser = [], zaunAlt = "";
  const X = (x) => x - lage.b / 2, Z = (y) => y - lage.h / 2;

  // ---- Bleibendes: Boden, Laub, Tiere ----
  const laub = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, color: ZEIT.fruehling.laub }), bluete = laub.clone();
  bluete.color.setHex(ZEIT.fruehling.bluete);
  const boden = new THREE.Mesh(new THREE.PlaneGeometry(150, 150, 90, 90).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
  {
    const p = boden.geometry.attributes.position, c = new Float32Array(p.count * 3), a = new THREE.Color("#86b551"), b = new THREE.Color("#9cc463"),
      q = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), k = 0.5 + 0.5 * Math.sin(x * 0.31 + Math.sin(z * 0.23) * 2) * Math.cos(z * 0.27);
      q.copy(a).lerp(b, k).toArray(c, i * 3);
    }
    boden.geometry.setAttribute("color", new THREE.BufferAttribute(c, 3));
    boden.position.y = -0.03;
    boden.receiveShadow = true;
    sz.add(boden);
  }
  const herden = { schaf: baueHerde(sz, schafTeile(),
    { gross: 1.32, toene: [[1.3, 1.26, 1.18], [1.3, 1.26, 1.18], [1.25, 1.17, 1.02], [1.15, 1.03, 0.86]] }),
    ziege: baueHerde(sz, ziegeTeile(), { gross: 1.32, toene: [[1.1, 1.1, 1.1], [0.9, 0.82, 0.78], [1.2, 1.12, 1]] }) };
  const hund = baueHund(), frau = baueSchaeferin();
  sz.add(hund.g, frau.g);
  const hd = { x: 0, z: 0, zx: 0, zz: 0, blick: 0, gang: 0 };
  let freude = 0;

  // ---- Zaun ----
  const MAX = 220, pfosten = new THREE.InstancedMesh(new Bau().rolle(0.075, 0.09, 0.74, "#8d6238",
    { p: [0, 0.37, 0], oben: "#b98a55", n: 9 }).kugel(0.08, "#c99a63", { p: [0, 0.74, 0], n: 10, m: 6 }).netz().geometry, stoff, MAX);
  const latte = new Bau();
  for (const y of [0.28, 0.55]) latte.kasten(1, 0.105, 0.05, "#c0905a", { p: [0.5, y, 0], oben: "#dcb27a" });
  const latten = new THREE.InstancedMesh(latte.netz().geometry, stoff, MAX);
  // Abgesteckt, aber noch kein Zaun: Pflöcke an den Ecken, dazwischen eine helle Schnur
  const schnur = new THREE.InstancedMesh(
    new Bau().kasten(1.02, 0.07, 0.07, "#e06a2c", { p: [0.5, 0.36, 0], oben: "#f58b45" }).netz().geometry, stoff, MAX);
  const pflock = new THREE.InstancedMesh(
    new Bau().rolle(0.055, 0.075, 0.5, "#a3703f", { p: [0, 0.25, 0], oben: "#d9a868", n: 9 }).netz().geometry, stoff, MAX);
  // Bestellter Zaun: ein Stapel Stangen neben dem Wagen, eine je Meter
  const stapel = new THREE.InstancedMesh(
    new Bau().rolle(0.062, 0.062, 0.98, "#b98a55", { r: [0, 0, Math.PI / 2], n: 9 }).netz().geometry, stoff, MAX);
  for (const m of [pfosten, latten, schnur, pflock, stapel]) {
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    m.count = 0;
    sz.add(m);
  }
  const o = new THREE.Object3D(), farbe = new THREE.Color(), farbe2 = new THREE.Color();
  function zeigeZaun(stuecke) {
    const key = stuecke.map((s) => `${s.x},${s.y},${+s.quer}`).join(";");
    if (key === zaunAlt) return;
    zaunAlt = key;
    const punkte = new Map();
    o.scale.set(1, 1, 1);
    stuecke.forEach((s, i) => {
      o.position.set(X(s.x), 0, Z(s.y));
      o.rotation.set(0, s.quer ? 0 : -Math.PI / 2, 0);
      o.updateMatrix();
      latten.setMatrixAt(i, o.matrix);
      for (const p of [[s.x, s.y], s.quer ? [s.x + 1, s.y] : [s.x, s.y + 1]]) punkte.set(p.join(), p);
    });
    latten.count = stuecke.length;
    let i = 0;
    for (const [x, y] of punkte.values()) {
      o.position.set(X(x), 0, Z(y));
      o.rotation.set(0, (x * 7 + y * 3) % 5, 0);
      o.updateMatrix();
      pfosten.setMatrixAt(i++, o.matrix);
    }
    pfosten.count = i;
    latten.instanceMatrix.needsUpdate = pfosten.instanceMatrix.needsUpdate = true;
  }

  function zeigeSchnur(stuecke) {
    const punkte = new Map();
    o.scale.set(1, 1, 1);
    stuecke.forEach((s, i) => {
      o.position.set(X(s.x), 0, Z(s.y));
      o.rotation.set(0, s.quer ? 0 : -Math.PI / 2, 0);
      o.updateMatrix();
      schnur.setMatrixAt(i, o.matrix);
      for (const p of [[s.x, s.y], s.quer ? [s.x + 1, s.y] : [s.x, s.y + 1]]) {
        const q = punkte.get(p.join()) ?? { p, n: 0, quer: 0 };
        q.n++;
        q.quer += +s.quer;
        punkte.set(p.join(), q);
      }
    });
    schnur.count = stuecke.length;
    let i = 0;
    for (const { p, n, quer: q } of punkte.values()) {
      if (n === 2 && q !== 1) continue; // mitten auf einer Seite
      o.position.set(X(p[0]), 0, Z(p[1]));
      o.rotation.set(0, 0, 0);
      o.updateMatrix();
      pflock.setMatrixAt(i++, o.matrix);
    }
    pflock.count = i;
    schnur.instanceMatrix.needsUpdate = pflock.instanceMatrix.needsUpdate = true;
  }
  const REIHE = 6;
  function zeigeStapel(n) {
    n = Math.min(n, 72);
    o.scale.set(1, 1, 1);
    for (let i = 0; i < n; i++) {
      const lage2 = Math.floor(i / REIHE);
      o.position.set(lage.b / 2 + 2.5, 0.07 + lage2 * 0.112, -lage.h / 2 + 2.5 + ((i % REIHE) + (lage2 % 2) * 0.5) * 0.127);
      o.rotation.set(0, ((i * 7) % 5) * 0.012 - 0.024, 0);
      o.updateMatrix();
      stapel.setMatrixAt(i, o.matrix);
    }
    stapel.count = n;
    stapel.instanceMatrix.needsUpdate = true;
  }

  // ---- Gras je Quadratmeter ----
  const HALME = 7, MAXG = 16 * 10 * HALME;
  const halmG = new THREE.BufferGeometry();
  {
    const p = [], n = [], c = [];
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05, r0 = 0.02, r1 = 0.05 + 0.02 * (i % 3), hoch = 0.75 + 0.3 * (i % 2), q = a + 1.57, b = 0.034;
      const fuss = [Math.cos(a) * r0, 0, Math.sin(a) * r0];
      p.push(fuss[0] + Math.cos(q) * b, 0, fuss[2] + Math.sin(q) * b, fuss[0] - Math.cos(q) * b, 0, fuss[2] - Math.sin(q) * b,
        Math.cos(a) * r1 * 1.6, hoch, Math.sin(a) * r1 * 1.6);
      for (let k = 0; k < 3; k++) n.push(0, 1, 0);
      c.push(0.86, 0.9, 0.84, 0.86, 0.9, 0.84, 1.25, 1.22, 1.1);
    }
    halmG.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    halmG.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3));
    halmG.setAttribute("color", new THREE.Float32BufferAttribute(c, 3));
  }
  const halme = new THREE.InstancedMesh(halmG, new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.95, side: THREE.DoubleSide, emissive: 0x24380c, emissiveIntensity: 0.6 }), MAXG);
  halme.receiveShadow = true;
  halme.frustumCulled = false;
  const blumenG = new Bau();
  for (let i = 0; i < 5; i++) blumenG.kugel(0.036, "#ffffff",
    { s: [1, 0.5, 1], p: [Math.cos(i * 1.257) * 0.05, 0, Math.sin(i * 1.257) * 0.05], n: 7, m: 4 });
  blumenG.kugel(0.03, "#f3c52e", { p: [0, 0.015, 0], n: 7, m: 5 });
  const blumen = new THREE.InstancedMesh(blumenG.netz().geometry, stoff, 16 * 10 * 3);
  blumen.frustumCulled = false;
  sz.add(halme, blumen);
  /** Zelle: { x, y, h (Höhe), zh, f (Farbe), zf, wild } , Fels und Teich haben keine */
  const zelle = (x, y) => zellen.find((c) => c.x === x && c.y === y);
  function legeGras() {
    let i = 0, j = 0;
    for (const c of zellen) {
      farbe.copy(c.f);
      for (const [dx, dy, k, d] of c.halme) {
        o.position.set(X(c.x + dx), 0, Z(c.y + dy));
        o.rotation.set(0, d, 0);
        const g = 0.95 + 0.35 * k;
        o.scale.set(g, Math.max(0.03, c.h * (0.75 + 0.5 * k)), g);
        o.updateMatrix();
        halme.setMatrixAt(i, o.matrix);
        halme.setColorAt(i++, farbe2.copy(farbe).multiplyScalar(0.92 + 0.16 * k));
      }
      for (const [dx, dy, k, , t] of c.halme.slice(0, 3)) {
        o.position.set(X(c.x + dx), c.h * 0.95, Z(c.y + dy));
        o.rotation.set(0.35, k * 6, 0);
        o.scale.setScalar(Math.max(0.0001, c.wild * (0.9 + 0.5 * k)));
        o.updateMatrix();
        blumen.setMatrixAt(j, o.matrix);
        blumen.setColorAt(j++, farbe2.setHex([0xffffff, 0xf6d34a, 0xe98bb0][Math.floor(t * 3)]));
      }
    }
    halme.count = i;
    blumen.count = j;
    for (const m of [halme, blumen]) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }
  /** alle Zellen (oder die genannten) auf { h, f, wild } bringen */
  function graswechsel(liste, dauer, nach = 0, kurve = KURVE.sanft) {
    const alt = liste.map(([c]) => ({ h: c.h, f: c.f.clone(), wild: c.wild })), meine = nrLauf;
    return w.lauf(
      dauer,
      (k) => {
        if (meine !== nrLauf) return;
        liste.forEach(([c, z], i) => {
          c.h = alt[i].h + (z.h - alt[i].h) * k;
          c.wild = alt[i].wild + ((z.wild ?? 0) - alt[i].wild) * k;
          c.f.copy(alt[i].f).lerp(farbe2.setHex(z.f), k);
        });
        grasNeu = true;
      },
      kurve,
      nach,
    );
  }
  let grasNeu = false;

  // ---- Revier je Level ----
  const hellM = () => new THREE.MeshBasicMaterial({ color: 0xfff7c0, transparent: true, opacity: 0.2, depthWrite: false });
  const flaechen = [0, 1].map(() => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), hellM());
    m.position.y = 0.012;
    m.visible = false;
    sz.add(m);
    return m;
  });
  // Farbflecken: das Stück Gras, das ein Tier gefressen hat
  const flecken = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.97, 0.97).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, toneMapped: false }), 160);
  flecken.frustumCulled = false;
  flecken.count = 0;
  sz.add(flecken);
  const FLECK = [0xf7df7c, 0xc3e487, 0xf5c987], KAHL = [0xb98549, 0xa87440, 0xc4935a];
  /** liste: [[x, y, Farbe]] */
  function legeFlecken(liste) {
    o.rotation.set(0, 0, 0);
    o.scale.set(1, 1, 1);
    liste.forEach(([x, y, f], i) => {
      o.position.set(X(x + 0.5), 0.018, Z(y + 0.5));
      o.updateMatrix();
      flecken.setMatrixAt(i, o.matrix);
      flecken.setColorAt(i, farbe.setHex(f));
    });
    flecken.count = liste.length;
    flecken.instanceMatrix.needsUpdate = true;
    if (flecken.instanceColor) flecken.instanceColor.needsUpdate = true;
  }
  function maleFeld(b, h) {
    const P = Math.min(96, Math.floor(1500 / b));
    return leinwand(b * P, h * P, (g, B, H) => {
      const z = wuerfel(b * 31 + h);
      for (let x = 0; x < b; x++)
        for (let y = 0; y < h; y++) {
          g.fillStyle = (x + y) % 2 ? "#8fc255" : "#99ca5e";
          g.fillRect(x * P, y * P, P, P);
          for (let i = 0; i < 5; i++) {
            g.fillStyle = i % 2 ? "rgba(70,120,30,.13)" : "rgba(240,250,180,.16)";
            g.beginPath();
            g.ellipse((x + z.zahl()) * P, (y + z.zahl()) * P, P * 0.16, P * 0.08, z.zahl() * 3, 0, 7);
            g.fill();
          }
        }
      g.strokeStyle = "rgba(248,255,214,.8)";
      g.lineWidth = Math.max(3, P * 0.045);
      g.beginPath();
      for (let x = 0; x <= b; x++) (g.moveTo(x * P, 0), g.lineTo(x * P, H));
      for (let y = 0; y <= h; y++) (g.moveTo(0, y * P), g.lineTo(B, y * P));
      g.stroke();
    });
  }
  const FELS = ["#a39a8c", "#b3a998", "#948b7f", "#aba08d"];
  function felswand(u, seite, [von, bis], z) {
    for (let i = von; i < bis; i++) {
      const ort = (quer2, t) => (seite === "oben" ? [X(i + t), Z(0) - quer2] : [X(0) - quer2, Z(i + t)]);
      const [x, y] = ort(0.62, 0.5), h = 1.15 + 0.45 * z.zahl();
      u.kasten(1.02, h, 1.1, z.wahl(FELS), { p: [x, h / 2, y], oben: "#c9bfab", rausch: 0.1 });
      for (let k = 0; k < 3; k++) {
        const [a, c] = ort(0.34 + 0.1 * z.zahl(), 0.2 + 0.3 * k);
        u.brocken(0.34 + 0.1 * z.zahl(), z.wahl(FELS), { p: [a, 0.12 + 0.36 * k * z.zahl(), c], s: [0.95, 1.25, 0.95], oben: "#c6bca9" });
      }
      const [d, e] = ort(0.75, 0.5);
      u.brocken(0.62, "#7fb14a", { p: [d, h + 0.02, e], s: [1.05, 0.34, 1.0], oben: "#a4cc66", rausch: 0.1 });
      const [m, n] = ort(1.55, 0.5);
      u.brocken(0.8, z.wahl(FELS), { p: [m, 0.35, n], s: [1, 0.9, 1], oben: "#8fbb55" });
    }
  }
  function baue(neu) {
    nrLauf++;
    lage = neu;
    if (revier) w.entsorge(revier);
    revier = new THREE.Group();
    sz.add(revier);
    enten = [];
    wasser = [];
    zaunAlt = "";
    const { b, h } = lage, z = wuerfel(b * 100 + h * 7 + (lage.saat ?? 0));
    const feld = new THREE.Mesh(new THREE.PlaneGeometry(b, h).rotateX(-Math.PI / 2), matt(0xffffff, 0.95, { map: maleFeld(b, h) }));
    feld.receiveShadow = true;
    revier.add(feld);
    const u = new Bau();
    for (const [seite, von] of Object.entries(lage.wand ?? {})) felswand(u, seite, von, z);
    if (lage.wand?.oben?.[0] === 0 && lage.wand?.links?.[0] === 0) {
      u.kasten(1.3, 1.6, 1.3, FELS[0], { p: [X(0) - 0.66, 0.8, Z(0) - 0.66], oben: "#c9bfab" });
      u.brocken(0.8, "#7fb14a", { p: [X(0) - 0.7, 1.6, Z(0) - 0.7], s: [1.1, 0.35, 1.1], oben: "#a4cc66" });
    }
    const belegt = (x, y) => (lage.hindernis ?? []).some((q) => x >= q.x && x < q.x + q.b && y >= q.y && y < q.y + q.h);
    for (const q of lage.hindernis ?? []) {
      const mx = X(q.x + q.b / 2), mz = Z(q.y + q.h / 2);
      if (q.art === "teich") {
        const rund = (rr, d) => {
          const s = new THREE.Shape(), B = q.b / 2 - d, H = q.h / 2 - d;
          s.moveTo(-B + rr, -H);
          s.lineTo(B - rr, -H).quadraticCurveTo(B, -H, B, -H + rr);
          s.lineTo(B, H - rr).quadraticCurveTo(B, H, B - rr, H);
          s.lineTo(-B + rr, H).quadraticCurveTo(-B, H, -B, H - rr);
          s.lineTo(-B, -H + rr).quadraticCurveTo(-B, -H, -B + rr, -H);
          return new THREE.ShapeGeometry(s, 10).rotateX(-Math.PI / 2);
        };
        for (const [d, rr, f, y] of [[0.02, 0.2, 0xd9c48b, 0.02], [0.13, 0.3, 0x9fd6d8, 0.03], [0.24, 0.35, 0x4fa9c4, 0.04]]) {
          const m = new THREE.Mesh(rund(rr, d), matt(f, d > 0.1 ? 0.25 : 1));
          m.position.set(mx, y, mz);
          m.receiveShadow = true;
          revier.add(m);
        }
        const glanz = new THREE.Group();
        for (let i = 0; i < q.b * q.h * 0.7; i++) {
          const m = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.035).rotateX(-Math.PI / 2),
            new THREE.MeshBasicMaterial({ color: 0xd9f4f6, transparent: true, opacity: 0.7 }));
          m.position.set(mx + (z.zahl() - 0.5) * (q.b - 1.1), 0.05, mz + (z.zahl() - 0.5) * (q.h - 0.8));
          glanz.add(m);
        }
        revier.add(glanz);
        wasser.push(glanz);
        for (let i = 0; i < 9; i++) {
          const x = mx + (i % 2 ? 1 : -1) * (q.b / 2 - 0.3) + (z.zahl() - 0.5) * 0.25, y = mz + (z.zahl() - 0.5) * (q.h - 0.5),
            l = 0.55 + 0.35 * z.zahl();
          u.stange([x, 0, y], [x + 0.08, l, y], 0.022, "#5c8a3a", { n: 5 });
          if (i % 3 !== 2) u.rolle(0.042, 0.042, 0.17, "#7a5230", { p: [x + 0.08, l, y], n: 8 });
        }
        for (let i = 0; i < 3; i++) {
          const x = mx + (z.zahl() - 0.5) * (q.b - 1.4), y = mz + (z.zahl() - 0.5) * (q.h - 1.2);
          u.rolle(0.2, 0.2, 0.02, "#5fa046", { p: [x, 0.06, y], n: 14 });
          if (i < 2) u.kugel(0.075, "#f6a8bd", { p: [x, 0.11, y], n: 8, m: 6, oben: "#fff0f3" });
        }
        const e = baueEnte();
        e.scale.setScalar(1.35);
        e.userData = { mx, mz, a: q.b / 2 - 0.65, c: Math.max(0.15, q.h / 2 - 0.65), t: z.zahl() * 6 };
        revier.add(e);
        enten.push(e);
      } else {
        u.kasten(q.b - 0.04, 0.12, q.h - 0.04, "#b9ad97", { p: [mx, 0.06, mz], oben: "#cdc2ac" });
        for (let x = 0; x < q.b; x++)
          for (let y = 0; y < q.h; y++) {
            const l = 0.7 + 0.35 * z.zahl();
            u.brocken(0.6, z.wahl(FELS), { p: [X(q.x + x + 0.5), 0.3 * l, Z(q.y + y + 0.5)], s: [0.8, 1.05 * l, 0.8], oben: "#d3c9b5", beule: 0.22 });
            if (z.zahl() < 0.4) u.brocken(0.34, "#7fb14a",
              { p: [X(q.x + x + 0.5), 0.86 * l, Z(q.y + y + 0.5)], s: [1.1, 0.4, 1.1], oben: "#a4cc66" });
          }
      }
    }
    // Marktwagen hinten rechts, Garten des Nachbarn vorn rechts
    const wx = b / 2 + 2, wz = -h / 2 + 1.1;
    wagen(u, wx, wz);
    garten(u, z);
    frau.g.position.set(b / 2 + 1.0, 0, -h / 2 + 2.75);
    frau.g.rotation.y = -0.35;
    revier.add(u.netz());
    kulisse(z);
    zellen = [];
    for (let y = 0; y < h; y++)
      for (let x = 0; x < b; x++)
        if (!belegt(x, y))
          zellen.push({ x, y, h: 0.2, f: new THREE.Color(GRAS.frisch), wild: 0,
            halme: Array.from({ length: HALME }, () => [0.1 + 0.8 * z.zahl(), 0.1 + 0.8 * z.zahl(), z.zahl(), z.zahl() * 6, z.zahl()]) });
    grasNeu = true;
    flecken.count = 0;
    flecken.material.opacity = 0;
    for (const q of Object.values(herden)) q.leere();
    schlange = 0;
    aktuell = [];
    Object.assign(hd, { x: b / 2 + 0.7, z: -h / 2 + 3.7, zx: b / 2 + 0.7, zz: -h / 2 + 3.7, blick: -1.2 });
    freude = 0;
    setzeZeit("fruehling", 0);
    blickFest = "";
    stelle();
  }
  function wagen(u, x, z) {
    const rot = "#c8513c", weiss = "#fdf3df", holz = "#b07a48";
    u.kasten(2.1, 0.12, 1.25, holz, { p: [x, 0.52, z], oben: "#c99058" });
    for (const [a, c, bb, tt] of [[0, -0.6, 2.1, 0.06], [-1.02, 0, 0.06, 1.25], [1.02, 0, 0.06, 1.25]]) for (const y of [0.72, 0.92]) u.kasten(bb,
      0.12, tt, "#c99058", { p: [x + a, y, z + c] });
    for (const a of [-1, 1]) {
      for (const c of [-0.58, 0.58]) u.rolle(0.045, 0.045, 1.35, "#8d6238", { p: [x + a * 1.0, 1.15, z + c], n: 8 });
      u.ring(0.36, 0.06, "#7a4f2c", { p: [x + a * 0.68, 0.36, z + 0.7], n: 22 });
      u.rolle(0.08, 0.08, 0.1, "#7a4f2c", { p: [x + a * 0.68, 0.36, z + 0.7], r: [Math.PI / 2, 0, 0] });
      for (let i = 0; i < 4; i++) u.kasten(0.68, 0.05, 0.05, "#a3723f", { p: [x + a * 0.68, 0.36, z + 0.7], r: [0, 0, (i * Math.PI) / 4] });
    }
    for (let i = 0; i < 7; i++) {
      const a = x - 1.14 + i * 0.38;
      for (const s of [-1, 1]) u.kasten(0.385, 0.05, 0.86, i % 2 ? weiss : rot, { p: [a, 1.97, z + s * 0.37], r: [s * 0.42, 0, 0] });
      u.kugel(0.19, i % 2 ? weiss : rot, { p: [a, 1.79, z + 0.78], s: [1, 0.75, 0.22], n: 12, m: 8 });
    }
    // Heuballen und ein Korb Wolle auf dem Wagen
    u.rolle(0.3, 0.3, 0.5, "#e3bd5c", { p: [x - 0.6, 0.86, z], r: [0, 0, Math.PI / 2], n: 16, oben: "#f0d27e" });
    u.rolle(0.3, 0.22, 0.34, "#a8743f", { p: [x + 0.35, 0.75, z + 0.1], n: 14 });
    for (let i = 0; i < 6; i++) u.kugel(0.13, "#e6d8c0",
      { p: [x + 0.35 + 0.14 * Math.cos(i * 1.05), 0.96 + (i % 2) * 0.05, z + 0.1 + 0.14 * Math.sin(i * 1.05)], oben: "#fffaf0", n: 10, m: 8 });
  }
  let kohl = null, beet = { x: 0, z: 0 };
  function garten(u, z) {
    const x = lage.b / 2 + 2.05, y = lage.h / 2 - 1.35;
    beet = { x, z: y };
    u.kasten(2.5, 0.12, 2.4, "#7a5434", { p: [x, 0.04, y], oben: "#8f6540" });
    for (const s of [-1, 1]) {
      u.kasten(2.6, 0.2, 0.1, "#efe4cc", { p: [x, 0.12, y + s * 1.22] });
      u.kasten(0.1, 0.2, 2.5, "#efe4cc", { p: [x + s * 1.27, 0.12, y] });
    }
    kohl = new THREE.Group();
    for (let i = 0; i < 9; i++) {
      const k = new Bau();
      for (let j = 0; j < 7; j++) k.kugel(0.17, "#5f9c46",
        { s: [0.95, 0.28, 0.55], p: [Math.cos(j * 0.9) * 0.2, 0.1, Math.sin(j * 0.9) * 0.2], r: [0, -j * 0.9, 0.55], oben: "#8cc46a", n: 10, m: 6 });
      for (let j = 0; j < 7; j++) k.kugel(0.085, "#e8dcba",
        { p: [j ? Math.cos(j * 1.05) * 0.1 : 0, j ? 0.2 : 0.26, j ? Math.sin(j * 1.05) * 0.1 : 0], oben: "#fffdf0", n: 9, m: 7 });
      const m = k.netz();
      m.position.set(x + ((i % 3) - 1) * 0.78, 0.08, y + (Math.floor(i / 3) - 1) * 0.74);
      m.rotation.y = z.zahl() * 3;
      m.scale.setScalar(1.15);
      kohl.add(m);
    }
    revier.add(kohl);
  }
  let vorn = null;
  function kulisse(z) {
    const { b, h } = lage, u = new Bau(), l1 = new Bau(), l2 = new Bau(), flach = new Bau();
    vorn = new THREE.Group();
    const vl = new Bau(), vs = new Bau();
    const baum = (stamm, krone, x, y, g) => {
      stamm.stange([x, 0, y], [x + 0.08 * g, 1.1 * g, y], 0.15 * g, "#7d5636", { r2: 0.09 * g, n: 8 });
      for (const [dx, dy, dz, r2] of [[0, 1.75, 0, 0.78], [0.5, 1.4, 0.2, 0.55], [-0.5, 1.45, 0.1, 0.56], [0.05, 1.4, 0.48, 0.52],
        [0, 1.4, -0.45, 0.5]]) krone.brocken(r2 * g, "#c4c4c4", { p: [x + dx * g, dy * g, y + dz * g], oben: "#ffffff", fein: 2, beule: 0.12 });
    };
    const frei2 = (x, y, r2) => x < -b / 2 - 2.4 - r2 || x > b / 2 + 4.4 + r2 || y < -h / 2 - 2.4 - r2;
    for (let i = 0; i < 60; i++) {
      const x = -b / 2 - 16 + z.zahl() * (b + 34), y = -h / 2 - 11 + z.zahl() * (h + 12), g = 0.8 + 0.6 * z.zahl();
      if (!frei2(x, y, g)) continue;
      const nah = x > b / 2 + 2;
      if (z.zahl() < 0.62) baum(nah ? vs : u, nah ? vl : z.zahl() < 0.3 ? l2 : l1, x, y, g);
      else (nah ? vl : l1).brocken(0.55 * g, "#bdbdbd", { p: [x, 0.25 * g, y], s: [1.25, 0.8, 1], oben: "#ffffff", fein: 2, beule: 0.15 });
    }
    // Büsche und Bäume dicht am Rand, damit die Wiese eingefasst ist
    const oben = lage.wand?.oben ?? [0, 0], links = !!lage.wand?.links;
    for (let i = -1; i < b + 2; i += 1.15) {
      if (i > oben[0] - 1.3 && i < oben[1] + 0.8) continue;
      const g = 0.6 + 0.35 * z.zahl();
      (z.zahl() < 0.35 ? l2 : l1).brocken(g, "#bdbdbd",
        { p: [X(i), 0.35 * g, -h / 2 - 1.35 - 0.5 * z.zahl()], s: [1.2, 0.85, 1], oben: "#ffffff", fein: 2, beule: 0.14 });
    }
    baum(u, z.zahl() < 0.5 ? l1 : l2, -b / 2 - (links ? 3.3 : 2.1), -h / 2 - 1.0, 1.15);
    baum(u, l1, -b / 2 - (links ? 3.4 : 2.3), h * 0.12, 0.95);
    // Hügel dahinter
    for (let i = 0; i < 9; i++) {
      const a = -b / 2 - 22 + i * 6.5, g = 5 + 3 * z.zahl();
      flach.kugel(g, "#86b551", { p: [a, -g * 0.62, -h / 2 - 15 - 4 * z.zahl()], s: [1.5, 0.95, 1], oben: "#a8cc70", n: 24, m: 14 });
    }
    // Blumen und Steine auf der Wiese ringsum
    for (let i = 0; i < 150; i++) {
      const x = -b / 2 - 13 + z.zahl() * (b + 28), y = -h / 2 - 8 + z.zahl() * (h + 14);
      if (x > -b / 2 - 0.4 && x < b / 2 + 3.7 && y > -h / 2 - 2 && y < h / 2 + 0.4) continue;
      if (i % 9 === 0) flach.brocken(0.16 + 0.12 * z.zahl(), "#b9ae9b", { p: [x, 0.05, y], s: [1.2, 0.7, 1] });
      else flach.kugel(0.055, z.wahl(["#fffdf2", "#fbe36a", "#f3a8c0", "#fffdf2"]), { p: [x, 0.07, y], s: [1, 0.6, 1], n: 6, m: 4 });
    }
    const dazu = (bau, m, g = revier) => {
      if (!bau.teile.length) return;
      const n = bau.netz();
      if (m) n.material = m;
      g.add(n);
    };
    dazu(u);
    dazu(flach);
    dazu(l1, laub);
    dazu(l2, bluete);
    dazu(vs, null, vorn);
    dazu(vl, laub, vorn);
    revier.add(vorn);
  }

  // ---- Kamera ----
  let blickFest = "";
  function stelle(dauer = 0) {
    if (!lage) return;
    const f = r.frei(), { b, h } = lage, klein = Math.min(f.b, f.h) < 440, links = lage.wand?.links;
    const oben = Object.keys(lage.wand ?? {}).length ? 1.25 : 0.7;
    // hochkant schaut die Kamera von der Seite: die lange Seite der Wiese liegt dann senkrecht im Bild
    const ansichten = [
      { min: [-b / 2 - (links ? 1.1 : 0.9), 0, -h / 2 - oben], max: [b / 2 + SEITE.b, 0.7, h / 2 + 0.75],
        richtung: [0, f.b / f.h < 1.7 ? 2.1 : 1.32, 1] },
      { min: [-b / 2 - (links ? 1.2 : 0.8), 0, -h / 2 - oben], max: [b / 2 + (klein ? 2.3 : SEITE.b), 0.6, h / 2 + 0.95],
        richtung: [1, klein ? 1.15 : 1.5, 0] },
    ];
    const verhaeltnis = f.b / Math.max(1, f.h);
    // Während der Partie bleibt die Blickrichtung, auch wenn das Bedienfeld einmal höher wird
    const blatt = r.$("blatt"), mass = `${blatt.clientWidth} ${blatt.clientHeight}`, neu = blickFest !== mass;
    if (neu) quer = verhaeltnis > 1.12;
    if (blickFest) blickFest = mass;
    if (neu && klein && verhaeltnis > 0.9 && verhaeltnis < 1.5) {
      // Dazwischen gewinnt die Ansicht mit den größeren Kästchen
      const gross = ansichten.map((a) => {
        w.zeige({ ...a, rand: 4 });
        const [p, x, y] = [[0, 0], [1, 0], [0, 1]].map(([i, j]) => w.schirm([i, 0, j]));
        return Math.min(Math.hypot(p.x - x.x, p.y - x.y), Math.hypot(p.x - y.x, p.y - y.y));
      });
      quer = gross[0] >= gross[1];
    }
    if (vorn) vorn.visible = quer;
    const ansicht = ansichten[quer ? 0 : 1];
    return w.zeige({ ...ansicht, rand: klein ? 4 : 10 }, dauer);
  }
  r.beiMass(() => stelle());

  // ---- Jahreszeit ----
  function setzeZeit(name, dauer = 0.6) {
    const a = ZEIT[name], von = { l: laub.color.clone(), b: bluete.color.clone(), s: w.sonne.color.clone(), st: w.sonne.intensity,
      bo: boden.material.color.clone() };
    zeitName = name;
    const feld = revier.children[0].material;
    return w.lauf(dauer, (k) => {
      if (zeitName !== name) return;
      laub.color.copy(von.l).lerp(farbe2.setHex(a.laub), k);
      bluete.color.copy(von.b).lerp(farbe2.setHex(a.bluete), k);
      w.sonne.color.copy(von.s).lerp(farbe2.setHex(a.sonne), k);
      w.sonne.intensity = von.st + (a.staerke - von.st) * k;
      boden.material.color.copy(von.bo).lerp(farbe2.setHex(a.boden), k);
      feld.color.copy(boden.material.color);
    });
  }

  // ---- Herden ----
  const drin = (k, x, z) => {
    const a = Math.floor(x + lage.b / 2), c = Math.floor(z + lage.h / 2);
    return k.some((q) => q[0] === a && q[1] === c);
  };
  /**
   * Weiden zeigen: liste [{ art, weide, kaesten (Kästchen mit Gras), tiere (Anzahl) }], stuecke = Zaun.
   * schnur: erst abgesteckt, der bestellte Zaun (vorrat in m) liegt noch am Wagen.
   * Neue Tiere kommen vom Wagen, überzählige laufen zurück. Wer noch in der Weide steht, bleibt.
   */
  let schlange = 0;
  function zeigeWeiden(liste, stuecke, { sofort = false, aktiv = 0, schnur: ab = false, vorrat = 0 } = {}) {
    aktuell = liste;
    zeigeZaun(ab ? [] : stuecke);
    zeigeSchnur(ab ? stuecke : []);
    zeigeStapel(ab ? vorrat : 0);
    flaechen.forEach((m, i) => {
      const q = liste[i];
      m.visible = !!q;
      if (!q) return;
      m.scale.set(q.weide.b, 1, q.weide.h);
      m.position.set(X(q.weide.x + q.weide.b / 2), 0.012, Z(q.weide.y + q.weide.h / 2));
      m.material.opacity = liste.length > 1 && i !== aktiv ? 0.12 : 0.24;
    });
    for (const q of liste) {
      const hd2 = herden[q.art], da = hd2.tiere.filter((t) => t.soll > 0);
      for (let i = da.length; i < q.tiere; i++) {
        const t = hd2.dazu(lage.b / 2 + 0.5, -lage.h / 2 + 2, -Math.PI / 2);
        t.da = sofort ? 1 : 0;
        if (!sofort) (t.warte = schlange), (schlange += 0.27); // hintereinander, nicht als Klumpen
        t.neu = true;
      }
      for (let i = da.length - 1; i >= q.tiere; i--) {
        const t = da.findLast((v) => v.neu && v.soll > 0) ?? da[i];
        t.soll = 0;
        hd2.geh(t, lage.b / 2 + 1.5, -lage.h / 2 + 2, 6);
      }
      const alle = hd2.tiere.filter((t) => t.soll > 0), fest = [];
      const abstand = (x, z) => Math.min(...fest.map((t) => Math.hypot(x - t.zx, z - t.zz)));
      for (const t of alle) {
        t.frisst = false;
        if (t.fest && drin(q.kaesten, t.zx, t.zz)) fest.push(t); // steht noch in der Weide und bleibt
      }
      for (const t of alle) {
        if (fest.includes(t)) continue;
        // irgendein Kästchen mit genug Platz ringsum, sonst das freieste
        let best = null, bw = -1;
        for (const k of q.kaesten) {
          const x = X(k[0] + 0.5), z = Z(k[1] + 0.5), wert = Math.min(fest.length ? abstand(x, z) : 9, 2.1) + Math.random() * 0.3;
          if (wert > bw) (bw = wert), (best = [x, z]);
        }
        if (!best) continue;
        t.fest = true;
        t.blick = (Math.random() - 0.5) * 2.4 + (quer ? 0 : Math.PI / 2);
        hd2.geh(t, best[0] + (Math.random() - 0.5) * 0.25, best[1] + (Math.random() - 0.5) * 0.25, 3.4);
        fest.push(t);
        if (sofort) Object.assign(t, { x: t.zx, z: t.zz, dreh: t.blick });
      }
    }
    // Der Hund setzt sich außen an die nächste Ecke
    const q = liste[aktiv]?.weide;
    if (q) {
      const x = Math.min(lage.b / 2 + 0.55, X(q.x + q.b) + 0.6), z = Math.min(lage.h / 2 + 0.35, Math.max(-lage.h / 2 + 2.6, Z(q.y + q.h) - 0.9));
      hd.zx = x > lage.b / 2 - 0.2 ? lage.b / 2 + 0.6 : x;
      hd.zz = x > lage.b / 2 - 0.2 ? Math.min(z, lage.h / 2 - 3.1) : z;
      hd.blick = -1.0 + (quer ? 0 : 1.4);
    }
  }
  /** Wo ein Tier auf seinem Stück steht: in der Mitte, aber immer auf einem eigenen Kästchen */
  const mitte = (k) => {
    const x = k.reduce((s, q) => s + q[0] + 0.5, 0) / k.length, y = k.reduce((s, q) => s + q[1] + 0.5, 0) / k.length;
    if (k.some((q) => q[0] === Math.floor(x) && q[1] === Math.floor(y))) return [X(x), Z(y)];
    const n = k.reduce((a, b) => (Math.hypot(b[0] + 0.5 - x, b[1] + 0.5 - y) < Math.hypot(a[0] + 0.5 - x, a[1] + 0.5 - y) ? b : a));
    return [X(n[0] + 0.5), Z(n[1] + 0.5)];
  };
  /** Platz des i-ten Ausreißers: erst die Ecken im Beet, dann die Wiese dahinter */
  const imGarten = (i) => {
    const e = [[-1, -1], [1, 1], [1, -1], [-1, 1]][i];
    if (e) return [beet.x + e[0] * 0.7, beet.z + e[1] * 0.68];
    const j = i - 4, reihe = Math.floor(j / 3) % 2, runde = Math.floor(j / 6) * 0.4;
    return [beet.x - 1 + (j % 3) * 1.05 + runde, beet.z - 2.05 - reihe * 1.05 + runde];
  };
  /**
   * Der Sommer: Satte Tiere fressen je ihr Stück leer, übrige springen in den Garten, ungenutztes Gras wuchert.
   * liste: [{ art, stuecke (Kästchen je sattem Tier), rest (übriges Gras), weg (zu viele), durch (laufen durch die Lücke) }].
   * bau: { weg (Zaunstücke der Reihe nach), n (so viele reichen), vorrat }. schritt(name) meldet: "bau", "luecke", "fressen", "weg", "schur".
   * Versprechen: true, wenn nicht abgebrochen.
   */
  async function sommer(liste, { duerre = false, bau = null, schritt = () => {}, tempo = 1 } = {}) {
    blickFest = `${r.$("blatt").clientWidth} ${r.$("blatt").clientHeight}`;
    const meine = ++nrLauf, gilt = () => meine === nrLauf, T = (s) => s / tempo;
    let entlaufen = 0;
    const kohlWeg = () => Promise.all([0, 8, 2, 6, 4, 1, 3, 5, 7].slice(0, entlaufen).map((k, i) =>
      w.fahre(kohl.children[k], { gross: 0.35 }, T(0.7), KURVE.sanft, T(i * 0.05))));
    /** ein Tier springt in den Garten, `start` in Sekunden */
    const raus = ([hd2, t], start, hoch = 0.95) => {
      const [zx, zz] = imGarten(entlaufen++), dauer = Math.min(1.7, Math.max(2, Math.round(Math.hypot(zx - t.x, zz - t.z) / 1.9)) * 0.3);
      t.blick = -0.5 + (quer ? 0 : Math.PI / 2);
      hd2.springe(t, zx, zz, { n: Math.round(dauer / 0.3), dauer: T(dauer), hoch, warte: T(start), fertig: () => (t.frisst = true) });
      return w.warte(T(start + dauer + 0.1));
    };
    if (bau) {
      const dauer = Math.min(1.5, 0.35 + bau.n * 0.05);
      let da = -1;
      await w.lauf(T(dauer), (k) => {
        const n = Math.round(k * bau.n);
        if (!gilt() || n === da) return;
        da = n;
        zeigeZaun(bau.weg.slice(0, n));
        zeigeSchnur(bau.weg.slice(n));
        zeigeStapel(bau.vorrat - n);
        schritt("bau", n);
      }, KURVE.gerade);
      if (!gilt()) return false;
      if (bau.n < bau.weg.length) {
        const l = bau.weg[bau.n], x = X(l.x + (l.quer ? 0.5 : 0)), z = Z(l.y + (l.quer ? 0 : 0.5)), fort = [];
        schritt("luecke");
        for (const q of liste) {
          const hd2 = herden[q.art], weit = (t) => Math.hypot(t.x - x, t.z - z);
          const tiere = hd2.tiere.filter((t) => t.soll > 0).sort((a, b) => weit(a) - weit(b));
          for (const t of tiere.slice(0, q.durch)) {
            t.fort = true;
            t.warte = 0;
            hd2.geh(t, x, z, 5.5);
            fort.push([hd2, t]);
          }
        }
        const abstand = Math.min(0.22, 1.4 / Math.max(1, fort.length));
        await Promise.all(fort.map(async (f, i) => {
          await w.warte(T(0.45 + i * abstand));
          if (gilt()) await raus(f, 0, 0.5);
        }));
        if (!gilt()) return false;
        await kohlWeg();
        if (!gilt()) return false;
      }
    }
    setzeZeit(duerre ? "duerre" : "sommer", T(0.6));
    const wechsel = [], hungrig = [], satte = [], farbig = [];
    for (const q of liste) {
      const hd2 = herden[q.art], tiere = hd2.tiere.filter((t) => t.soll > 0 && !t.fort);
      tiere.forEach((t, i) => {
        t.neu = false;
        t.warte = Math.min(t.warte ?? 0, i * 0.05);
      });
      const offen = new Set(tiere);
      q.stuecke.forEach((k, i) => {
        const [x, z] = mitte(k);
        let t = null, bd = 1e9;
        for (const c of offen) {
          const d = Math.hypot(c.x - x, c.z - z);
          if (d < bd) (bd = d), (t = c);
        }
        if (!t) return;
        offen.delete(t);
        hd2.geh(t, x, z, 3.4);
        t.blick = (i % 2 ? 0.7 : -0.7) + (quer ? 0 : Math.PI / 2);
        satte.push([hd2, t]);
        for (const [a, c] of k) farbig.push([a, c, (q.weg ? KAHL : FLECK)[i % 3]]);
        for (const [a, c] of k) wechsel.push([zelle(a, c), { h: 0.06, f: q.weg ? GRAS.braun : GRAS.kurz[i % 2] }]);
      });
      if (q.weg) for (const [a, c] of q.rest) farbig.push([a, c, KAHL[1]]);
      for (const [a, c] of q.rest) wechsel.push([zelle(a, c),
        q.weg ? { h: 0.05, f: GRAS.braun } : { h: 0.58, f: GRAS.wild, wild: 1 }]);
      for (const t of offen) hungrig.push([hd2, t]);
    }
    await w.warte(T(0.75));
    if (!gilt()) return false;
    schritt("fressen");
    for (const [, t] of satte) t.frisst = true;
    for (const [, t] of hungrig) t.frisst = true;
    legeFlecken(farbig);
    void w.lauf(T(1.5), (k) => gilt() && (flecken.material.opacity = 0.66 * k));
    await graswechsel(wechsel.filter(([c]) => c), T(1.7), 0, KURVE.gerade);
    if (!gilt()) return false;
    for (const [, t] of [...satte, ...hungrig]) t.frisst = false;
    if (hungrig.length) {
      schritt("weg");
      const abstand = Math.min(0.16, 1.1 / hungrig.length);
      await Promise.all(hungrig.map((f, i) => raus(f, 0.15 + i * abstand)));
      if (!gilt()) return false;
      await kohlWeg();
      if (!gilt()) return false;
    }
    schritt("schur");
    const pause = Math.min(0.09, 0.9 / Math.max(1, satte.length));
    await Promise.all(
      satte.map(async ([hd2, t], i) => {
        await w.warte(T(i * pause));
        if (!gilt()) return;
        hd2.springe(t, t.x, t.z, { hoch: 0.4, dauer: T(0.32) });
        schritt("wolle", i);
        if (!w.ruhig) w.funken([t.x, 0.75, t.z], ["#fffaf0", "#f1e4cc"], { n: 7, tempo: 1.5, dauer: T(0.6), groesse: 0.17, schwere: 4 });
        await w.lauf(T(0.2), (k) => gilt() && (t.wolle = 1 - k));
      }),
    );
    if (!gilt()) return false;
    setzeZeit("herbst", T(0.5));
    await w.warte(T(0.35));
    return gilt();
  }
  /** Neuer Frühling: Wolle und Gras wachsen nach, die Ausreißer sind fort */
  async function fruehling(tempo = 1) {
    const meine = ++nrLauf;
    setzeZeit("fruehling", 0.5 / tempo);
    for (const [art, hd2] of Object.entries(herden)) {
      const q = aktuell.find((a) => a.art === art);
      for (const t of hd2.tiere) {
        t.frisst = false;
        if (!q || t.fort || !drin(q.kaesten, t.x, t.z)) t.soll = 0;
        else t.fest = true;
      }
    }
    const alle = Object.values(herden).flatMap((q) => q.tiere), voll = flecken.material.opacity;
    for (const m of kohl.children) w.fahre(m, { gross: 1.15 }, 0.5 / tempo);
    graswechsel(zellen.map((c) => [c, { h: 0.2, f: GRAS.frisch }]), 0.5 / tempo);
    await w.lauf(0.5 / tempo, (k) => {
      if (meine !== nrLauf) return;
      flecken.material.opacity = voll * (1 - k);
      alle.forEach((t) => (t.wolle = Math.max(t.wolle, k)));
    });
    return meine === nrLauf;
  }

  w.jeBild((dt, zeit) => {
    if (!lage) return;
    if (grasNeu) {
      legeGras();
      grasNeu = false;
    }
    schlange = Math.max(0, schlange - dt);
    for (const q of Object.values(herden)) q.bild(dt, zeit);
    // Hund
    const dx = hd.zx - hd.x, dz = hd.zz - hd.z, d = Math.hypot(dx, dz), laeuft = d > 0.05;
    if (laeuft) {
      const v = Math.min(d, 6.5 * dt);
      hd.x += (dx / d) * v;
      hd.z += (dz / d) * v;
      hd.gang += dt * 22;
    }
    const soll = laeuft ? Math.atan2(dx, dz) : hd.blick, g = hund.g;
    g.rotation.y += Math.atan2(Math.sin(soll - g.rotation.y), Math.cos(soll - g.rotation.y)) * Math.min(1, dt * 10);
    g.position.set(hd.x, laeuft ? Math.abs(Math.sin(hd.gang * 0.5)) * 0.12 : 0, hd.z);
    hund.a.rotation.x = laeuft ? Math.sin(hd.gang * 0.5) * 0.7 : 0;
    hund.b.rotation.x = -hund.a.rotation.x;
    hund.schwanz.rotation.y = Math.sin(zeit * 9) * 0.45;
    hund.schwanz.rotation.x = 0.6;
    hund.kopf.rotation.set(-0.25, laeuft ? 0 : Math.sin(zeit * 0.6) * 0.35, 0);
    // Schäferin
    freude = Math.max(0, freude - dt);
    const jubelt = freude > 0;
    frau.g.position.y = jubelt ? Math.abs(Math.sin(zeit * 7)) * 0.22 : 0;
    frau.g.rotation.y = quer ? -0.35 : 1.1;
    frau.kopf.rotation.set((quer ? -0.25 : -0.5) + Math.sin(zeit * 1.1) * 0.03, Math.sin(zeit * 0.5) * 0.3, Math.sin(zeit * 0.8) * 0.05);
    frau.rechts.rotation.z = jubelt ? 2.5 + Math.sin(zeit * 14) * 0.3 : 0.08 + 0.04 * Math.sin(zeit * 1.3);
    for (const e of enten) {
      const q = e.userData, t = zeit * 0.22 + q.t;
      e.position.set(q.mx + Math.cos(t) * q.a, 0.04 + Math.sin(zeit * 2) * 0.012, q.mz + Math.sin(t) * q.c);
      e.rotation.y = Math.atan2(-Math.sin(t) * q.a, Math.cos(t) * q.c);
    }
    for (const g2 of wasser) g2.children.forEach((m, i) => (m.material.opacity = 0.25 + 0.35 * Math.sin(zeit * 1.3 + i * 1.9)));
  });

  return {
    w, baue, stelle, zeigeWeiden, sommer, fruehling, herden,
    freue(s = 2.5) {
      freude = s;
      for (const q of Object.values(herden)) for (const [i, t] of q.tiere.entries()) if (t.soll) q.springe(t, t.x, t.z,
        { n: 3, dauer: 1.3, hoch: 0.45, warte: (i % 7) * 0.09 });
    },
    /** Feldpunkt (Meter) unter dem Zeiger */
    feldpunkt(e) {
      const p = w.aufEbene(e);
      return p && lage ? { x: p.x + lage.b / 2, y: p.z + lage.h / 2 } : null;
    },
    /** Feldpunkt in Pixeln */
    schirm: (x, y, hoch = 0) => w.schirm([X(x), hoch, Z(y)]),
    quer: () => quer,
    halt() {
      nrLauf++;
    },
    beende: () => w.beende(),
  };
}
