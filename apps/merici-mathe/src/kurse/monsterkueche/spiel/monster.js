// Ein Monster aus einer Beschreibung (arten.js): Körper, Fell, Gesicht mit Mimik, Arme. Kennt weder Regeln noch Küche.
import * as THREE from "three";
import { Bau, wuerfel } from "../../spielwerk/bau.js";

const V = THREE.Vector3;
const HOCH = new V(0, 1, 0);
const GRUEN = new THREE.Color(0x86d24a);

/** Mimik: Maul auf (0 bis 1), lach (−1 bis 1), Lider (0 offen, 1 zu), Blick, grün, Backen, Neigung nach vorn, Arme hoch, Zunge raus */
export const LAUNEN = {
  ruhig: { auf: 0, lach: 0.45, oben: 0.12, unten: 0, gruen: 0, backe: 0, neig: 0, arm: 0, zunge: 0, braue: 0 },
  neugierig: { auf: 0.16, lach: 0.8, oben: 0, unten: 0, gruen: 0, backe: 0, neig: 0.1, arm: 0.35, zunge: 0, braue: 0.6 },
  auf: { auf: 1, lach: 0.5, oben: 0, unten: 0, gruen: 0, backe: 0, neig: 0.16, arm: 0.6, zunge: 0, braue: 1 },
  kaut: { auf: 0, lach: 0.1, oben: 0.3, unten: 0.1, gruen: 0, backe: 1, neig: 0.02, arm: 0.1, zunge: 0, braue: 0 },
  strahlt: { auf: 0.62, lach: 1, oben: 0.12, unten: 0.3, gruen: 0, backe: 0.2, neig: -0.05, arm: 1, zunge: 0, braue: 0.8 },
  ekel: { auf: 0, lach: -0.9, oben: 0, unten: 0.12, gruen: 1, backe: 1.5, neig: -0.12, arm: 0.2, zunge: 0, braue: 0.9 },
  spuckt: { auf: 0.55, lach: -0.5, oben: 0.45, unten: 0.45, gruen: 1, backe: 0, neig: 0.26, arm: 0, zunge: 1, braue: -0.5 },
  satt: { auf: 0, lach: 1.1, oben: 0.72, unten: 0.44, gruen: 0, backe: 0.35, neig: -0.06, arm: 0, zunge: 0, braue: 0.3 },
  boese: { auf: 0.12, lach: -0.8, oben: 0.36, unten: 0.1, gruen: 0, backe: 0.3, neig: 0.12, arm: 0.5, zunge: 0, braue: -1 },
  traurig: { auf: 0, lach: -0.8, oben: 0.42, unten: 0, gruen: 0, backe: 0, neig: 0.12, arm: 0, zunge: 0, braue: 0.9 },
};

export function baueMonster(art) {
  const { b, h, t, birne = 0, eckig = 2 } = art.form,
    fell = art.fell,
    dicke = { zottel: 0.13, kurz: 0.1, locken: 0.2, schuppen: 0.12, stachel: 0.12, glatt: 0.03 }[fell.art],
    gruppe = new THREE.Group(),
    leib = new THREE.Group(), // neigt und staucht sich
    materialien = [],
    zufall = wuerfel;
  gruppe.add(leib);
  const eigen = (farbe, mehr = {}) => {
    const m = new THREE.MeshStandardMaterial({ color: farbe, roughness: 0.85, ...mehr });
    m.userData.farbe = m.color.clone();
    materialien.push(m);
    return m;
  };

  // ---------- Form ----------
  /** Breite des Körpers in Höhe v (−1 bis 1), 1 = ganz */
  const quer = (v) => (1 - Math.min(1, Math.abs(v)) ** eckig) ** (1 / eckig) * (1 - birne * v);
  const punkt = (v, w, mehr = 0) => new V((b + mehr) * quer(v) * Math.sin(w), h * v + h, (t + mehr) * quer(v) * Math.cos(w));
  const normale = (v, w) => {
    const e = 0.02,
      v0 = Math.max(-0.98, Math.min(0.98, v)),
      a = punkt(v0 + e, w).sub(punkt(v0 - e, w)),
      c = punkt(v0, w + e).sub(punkt(v0, w - e));
    return c.cross(a).normalize();
  };
  /** Vorderseite an der Stelle x, y (Welteinheiten, y ab Sitz) */
  const vorn = (x, y, mehr = 0) => {
    const q = quer((y - h) / h),
      k = 1 - (x / (b * q || 1e-3)) ** 2;
    return t * q * Math.sqrt(Math.max(0.02, k)) + dicke + mehr;
  };

  const my = h + art.maul.y * h,
    imMaul = (p, rand = 0) =>
      p.z > 0 &&
      (p.x / (art.maul.b * 1.02 + rand)) ** 2 + ((p.y - my + art.maul.hoch * 0.12) / (art.maul.hoch * 0.62 + rand)) ** 2 < 1;
  const augen = art.augen.map(([x, y, r]) => ({ x: x * b, y: h + y * h, r }));
  const imAuge = (p, k = 0.95) => !art.stiele && p.z > 0 && augen.some((a) => (p.x - a.x) ** 2 + (p.y - a.y) ** 2 < (a.r * k) ** 2);
  /** nacktes Gesicht (Wollmonster) */
  const imGesicht = (p) => art.gesicht && p.z > 0 && (p.x / (b * 0.62)) ** 2 + ((p.y - h * 1.08) / (h * 0.52)) ** 2 < 1;
  const unten = new THREE.Color(fell.farbe),
    oben = new THREE.Color(fell.spitze),
    bauch = new THREE.Color(art.bauch),
    kugel = new THREE.SphereGeometry(1, 110, 80),
    po = kugel.attributes.position,
    farben = new Float32Array(po.count * 3),
    f = new THREE.Color();
  const imBauch = (p) => p.z > 0 && (p.x / (b * 0.72)) ** 2 + ((p.y - h * 0.42) / (h * 0.5)) ** 2 < 1;
  const flecken = fell.flecken ? Array.from({ length: 16 }, () => ({ v: zufall(0.95, -0.5), w: zufall(2.6, -2.6), r: zufall(0.26, 0.1) })) : [];
  for (let i = 0; i < po.count; i++) {
    const v = po.getY(i),
      w = Math.atan2(po.getX(i), po.getZ(i)),
      p = punkt(v, w);
    po.setXYZ(i, p.x, p.y, p.z);
    f.copy(unten);
    if (fell.art === "glatt") f.lerp(oben, 0.35 + 0.55 * (v + 1) / 2);
    if (imBauch(p)) f.lerp(bauch, fell.art === "glatt" ? 1 : 0.75);
    if (fell.art !== "glatt" && imMaul(p, 0.2)) f.copy(unten).lerp(oben, 0.72);
    if (imGesicht(p)) f.set(art.gesicht);
    farben.set([f.r, f.g, f.b], i * 3);
  }
  kugel.setAttribute("color", new THREE.BufferAttribute(farben, 3));
  kugel.computeVertexNormals();
  const haut = eigen(0xffffff, { vertexColors: true, roughness: fell.art === "glatt" ? 0.38 : 0.9 }),
    koerper = new THREE.Mesh(kugel, haut);
  koerper.castShadow = koerper.receiveShadow = true;
  leib.add(koerper);
  for (const fl of flecken) {
    const p = punkt(fl.v, fl.w);
    if (imBauch(p)) continue;
    const m = new THREE.Mesh(new THREE.SphereGeometry(fl.r, 14, 8), eigen(fell.flecken, { roughness: 0.45 }));
    m.scale.set(1, 1, 0.12);
    m.position.copy(p);
    m.quaternion.setFromUnitVectors(new V(0, 0, 1), normale(fl.v, fl.w));
    leib.add(m);
  }

  // ---------- Fell ----------
  if (fell.art !== "glatt") leib.add(haare());
  function haare() {
    const geo = {
      zottel: () => new THREE.ConeGeometry(0.15, 1, 4, 2, true),
      kurz: () => new THREE.ConeGeometry(0.2, 1, 4, 2, true),
      stachel: () => new THREE.ConeGeometry(0.17, 1, 5, 2, true),
      locken: () => new THREE.IcosahedronGeometry(0.5, 1),
      schuppen: () => new THREE.SphereGeometry(0.5, 9, 5),
    }[fell.art]().toNonIndexed();
    const rund = fell.art === "locken" || fell.art === "schuppen";
    if (!rund) geo.translate(0, 0.5, 0);
    const p = geo.attributes.position,
      c = new Float32Array(p.count * 3),
      n = geo.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const y = rund ? (fell.art === "locken" ? p.getY(i) + 0.5 : 0.5 - p.getY(i)) : p.getY(i);
      if (!rund) {
        const k = 1 - 0.5 * y * y; // bauchige Strähne statt spitzer Kegel, Spitze leicht gebogen
        p.setXYZ(i, p.getX(i) * (y > 0.98 ? 1 : 1.15 * k + 0.2), y, p.getZ(i) * (y > 0.98 ? 1 : 1.15 * k + 0.2) + 0.16 * y * y);
        n.setXYZ(i, n.getX(i) * 0.3, 0.12, 1); // Licht wie auf dem Körper darunter: weiches Fell statt Papierschnipsel
      }
      f.setScalar(0.55 + 0.45 * Math.min(1, y * 1.25));
      c.set([f.r, f.g, f.b], i * 3);
    }
    n.needsUpdate = true;
    geo.setAttribute("color", new THREE.BufferAttribute(c, 3));
    const liste = [],
      d = new THREE.Object3D(),
      kq = new THREE.Quaternion();
    const setze = (v, w, l0) => {
      const o = punkt(v, w),
        nn = normale(v, w);
      if (imAuge(o) || imMaul(o, fell.art === "schuppen" ? 0 : rund ? 0.05 : -0.04) || imGesicht(o)) return;
      let l = l0 * zufall(1.2, 0.8);
      const amMaul = imMaul(o, 0.24);
      if (amMaul) l *= 0.55;
      const r = new V(zufall(1, -1), zufall(1, -1), zufall(1, -1)).multiplyScalar(fell.art === "stachel" ? 0.12 : 0.26),
        ri = nn.clone().add(r);
      if (fell.art === "zottel") ri.y -= 0.95;
      if (fell.art === "kurz") ri.y -= 0.7;
      if (fell.art === "stachel") ri.y += 0.75;
      ri.normalize();
      if (!rund && o.z > 0) while (l > 0.1 && (imAuge(o.clone().addScaledVector(ri, l), 1.12) ||
        imMaul(o.clone().addScaledVector(ri, l), -0.1))) l *= 0.75; // nichts vor Auge und Maul
      d.position.copy(o).addScaledVector(nn, rund ? 0.02 : -0.03);
      if (fell.art === "schuppen") {
        d.quaternion.setFromUnitVectors(new V(0, 0, 1), nn);
        kq.setFromAxisAngle(new V(1, 0, 0), -0.28);
        d.quaternion.multiply(kq);
        const s = (amMaul ? 0.8 : 1) * fell.l * 1.5;
        d.scale.set(s, s, s * 0.3);
      } else if (rund) {
        d.rotation.set(zufall(6), zufall(6), zufall(6));
        d.quaternion.setFromUnitVectors(HOCH, nn);
        d.scale.setScalar(fell.l * (amMaul ? 1 : zufall(1.75, 1.2)));
      } else {
        const aussen = nn.clone().addScaledVector(ri, -nn.dot(ri)).normalize();
        d.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(ri.clone().cross(aussen), ri, aussen));
        const br = { zottel: 1.15, kurz: 0.85, stachel: 1.25 }[fell.art] * zufall(1.2, 0.8);
        d.scale.set(br, l, br);
      }
      d.updateMatrix();
      f.copy(oben).lerp(unten, zufall(0.5, 0.12));
      if (imBauch(o) && fell.art !== "stachel") f.copy(bauch).multiplyScalar(zufall(1, 0.88));
      liste.push([d.matrix.clone(), f.clone()]);
    };
    if (fell.art === "schuppen") {
      const reihen = 13;
      for (let i = 0; i < reihen; i++) {
        const v = 0.94 - (i / reihen) * 1.75,
          n2 = Math.max(4, Math.round((Math.PI * b * quer(v)) / (fell.l * 0.92)));
        for (let j = 0; j <= n2; j++) setze(v, ((j + (i % 2) / 2) / n2 - 0.5) * Math.PI * 1.25, fell.l);
      }
    } else {
      // gleichmäßig nach Fläche, nur wo die Kamera hinsieht
      const gold = Math.PI * (3 - Math.sqrt(5));
      for (let i = 0; i < fell.n * 1.6; i++) {
        const v = 1 - (i / (fell.n * 1.6)) * 1.8;
        let w = (i * gold + zufall(0.2)) % (2 * Math.PI);
        if (w > Math.PI) w -= 2 * Math.PI;
        if (Math.abs(w) < 2.05) setze(v, w, fell.l);
      }
    }
    const m = new THREE.InstancedMesh(geo, eigen(0xffffff, { vertexColors: true, roughness: fell.art === "schuppen" ? 0.5 : 0.95 }), liste.length);
    liste.forEach(([ma, fa], i) => (m.setMatrixAt(i, ma), m.setColorAt(i, fa)));
    m.frustumCulled = false;
    return m;
  }

  // ---------- Hörner, Ohren, Fühler ----------
  const wackel = new THREE.Group();
  wackel.position.y = 2 * h;
  leib.add(wackel);
  baueKopfputz();
  function baueKopfputz() {
    const x = new Bau(),
      hf = art.hornfarbe,
      dunkel = new THREE.Color(hf ?? 0).multiplyScalar(0.62).getHex();
    const horn = (sx, winkel, l, r, krumm) => {
      let p = new V(sx * b * 0.48, -h * 0.16, 0),
        w = winkel;
      for (let i = 0; i < 9; i++) {
        const q = p.clone().add(new V(sx * Math.sin(w) * (l / 9), Math.cos(w) * (l / 9), 0.004 * i)),
          r1 = r * (1 - i / 9.4),
          r2 = r * (1 - (i + 1) / 9.4);
        x.stange(p.toArray(), q.toArray(), r1, i % 2 ? hf : dunkel, { r2, n: 12, oben: hf });
        x.kugel(r2, hf, { p: q.toArray(), n: 10, m: 8 });
        p = q;
        w += krumm / 9;
      }
    };
    if (art.horn === "klein") for (const s of [-1, 1]) horn(s, 0.5, 0.85, 0.19, -0.75);
    if (art.horn === "seite") for (const s of [-1, 1]) horn(s, 1.45, 1.25, 0.25, -1.7);
    if (art.horn === "widder") for (const s of [-1, 1]) horn(s, 0.7, 2.5, 0.27, 5.2);
    if (art.horn === "geweih")
      for (const s of [-1, 1]) {
        const a = [s * 0.42, -0.3, 0], m = [s * 0.72, 0.35, 0], e = [s * 0.62, 0.95, 0];
        x.stange(a, m, 0.11, hf, { r2: 0.09, n: 9 }).stange(m, e, 0.09, hf, { r2: 0.05, n: 9 });
        x.stange(m, [s * 1.18, 0.62, 0.05], 0.08, hf, { r2: 0.045, n: 9 }).kugel(0.09, hf, { p: m });
        x.kugel(0.075, 0xe8cfa4, { p: e }).kugel(0.07, 0xe8cfa4, { p: [s * 1.18, 0.62, 0.05] });
      }
    if (art.horn === "fuehler")
      for (const s of [-1, 1]) {
        x.stange([s * 0.3, -0.2, 0], [s * 0.42, 0.32, 0], 0.045, fell.farbe, { n: 8 }).stange([s * 0.42, 0.32, 0], [s * 0.66, 0.72, 0.04], 0.045,
          fell.farbe, { r2: 0.035, n: 8 });
        x.kugel(0.17, hf, { p: [s * 0.68, 0.8, 0.05] });
      }
    if (art.horn === "baerenohren")
      for (const s of [-1, 1]) x.kugel(0.4, hf, { p: [s * b * 0.62, -0.26, 0], s: [1, 1, 0.5] }).kugel(0.24, art.bauch,
        { p: [s * b * 0.62, -0.26, 0.14], s: [1, 1, 0.4] });
    if (art.horn === "hasenohren")
      for (const s of [-1, 1]) {
        x.kugel(0.3, hf, { p: [s * 0.5, 0.42, -0.05], s: [0.85, 2.5, 0.5], r: [0, 0, -s * 0.24], n: 20 });
        x.kugel(0.17, 0xf59a86, { p: [s * 0.5, 0.42, 0.08], s: [0.85, 3.2, 0.3], r: [0, 0, -s * 0.24], n: 20 });
      }
    if (art.horn === "kamm")
      for (let i = 0; i < 7; i++) {
        const w = (i - 3) * 0.23,
          l = 0.62 - Math.abs(i - 3) * 0.09;
        x.dazu(new THREE.ConeGeometry(0.17, l, 10), hf,
          { p: [Math.sin(w) * b * 0.95, (Math.cos(w) - 1) * h * 0.9 + l * 0.3, 0], r: [0, 0, -w], s: [1, 1, 0.55], oben: 0xffc069 });
      }
    if (x.teile.length) wackel.add(x.netz());
  }

  // ---------- Augen ----------
  const blicke = augen.map((a) => {
    const g = new THREE.Group(),
      tief = art.stiele ? 0.1 : vorn(a.x, Math.min(a.y, 2 * h * 0.94)) - a.r * 0.42;
    g.position.set(a.x, a.y, tief);
    const weiss = new THREE.Mesh(new THREE.SphereGeometry(a.r, 28, 20), new THREE.MeshStandardMaterial({ color: 0xfffdf6, roughness: 0.25 })),
      dreh = new THREE.Group(),
      kappe = (r, w, farbe, rau) => {
        const m = new THREE.Mesh(new THREE.SphereGeometry(r, 26, 10, 0, 7, 0, w), new THREE.MeshStandardMaterial({ color: farbe, roughness: rau }));
        m.rotation.x = Math.PI / 2;
        return m;
      };
    dreh.add(kappe(a.r * 1.015, 0.72, new THREE.Color(art.iris).multiplyScalar(0.55), 0.35), kappe(a.r * 1.025, 0.62, art.iris, 0.3),
      kappe(a.r * 1.035, 0.42, 0x120d14, 0.2));
    const glanz = new THREE.Mesh(new THREE.SphereGeometry(a.r * 0.15, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    glanz.position.set(-a.r * 0.3, a.r * 0.36, a.r * 0.93);
    glanz.scale.z = 0.25;
    const klein = glanz.clone();
    klein.scale.set(0.5, 0.5, 0.15);
    klein.position.set(a.r * 0.22, -a.r * 0.24, a.r * 0.99);
    const lid = (oben) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(a.r * 1.12, 26, 12, 0, 7, oben ? 0 : Math.PI / 2, Math.PI / 2),
        eigen(new THREE.Color(fell.farbe).lerp(new THREE.Color(fell.spitze), 0.45)));
      m.castShadow = false;
      if (oben) {
        const wimper = new THREE.Mesh(new THREE.TorusGeometry(a.r * 1.12, a.r * 0.075, 6, 24, Math.PI),
          new THREE.MeshStandardMaterial({ color: new THREE.Color(fell.farbe).multiplyScalar(0.3), roughness: 0.7 }));
        wimper.rotation.x = Math.PI / 2;
        m.add(wimper);
      }
      return m;
    };
    const lo = lid(true),
      lu = lid(false);
    weiss.castShadow = true;
    g.add(weiss, dreh, glanz, klein, lo, lu);
    leib.add(g);
    if (art.stiele) {
      const s = new Bau().stange([a.x * 0.62, 2 * h * 0.88, 0], [a.x, a.y - a.r * 0.7, 0.08], 0.13, fell.spitze, { r2: 0.1, n: 12 }).netz();
      leib.add(s);
    }
    let braue = null;
    if (art.brauen) {
      braue = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, a.r * 1.5, 6, 12), eigen(art.brauen));
      braue.rotation.z = Math.PI / 2;
      const bg = new THREE.Group();
      bg.add(braue);
      bg.position.set(0, a.r * 1.18, a.r * 0.85);
      g.add(bg);
      braue = bg;
    }
    return { g, dreh, lo, lu, braue, a };
  });

  // ---------- Maul ----------
  const N = 24,
    M = 5,
    maulGeo = new THREE.BufferGeometry(),
    maulP = new Float32Array((N + 1) * (M + 1) * 3),
    maulF = new Float32Array((N + 1) * (M + 1) * 3),
    lippeP = new Float32Array((N + 1) * 2 * 2 * 3),
    zungeP = new Float32Array((N + 1) * 4 * 3);
  const gitter = (n, m, ab = 0) => {
    const l = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const a = ab + i * (m + 1) + j, c = a + m + 1;
      l.push(a, a + 1, c, c, a + 1, c + 1);
    }
    return l;
  };
  maulGeo.setAttribute("position", new THREE.BufferAttribute(maulP, 3));
  maulGeo.setAttribute("color", new THREE.BufferAttribute(maulF, 3));
  maulGeo.setIndex(gitter(N, M));
  const tiefrot = new THREE.Color(0x2a0712), rot = new THREE.Color(0x8c2438);
  for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) {
    const rand = Math.abs((i / N) * 2 - 1);
    f.copy(tiefrot).lerp(rot, Math.min(1, (j / M) ** 1.6 * 0.9 + rand ** 5 * 0.5));
    maulF.set([f.r, f.g, f.b], (i * (M + 1) + j) * 3);
  }
  const flach = (farbe, mehr) => new THREE.MeshBasicMaterial({ color: farbe, side: THREE.DoubleSide, ...mehr });
  const maul = new THREE.Mesh(maulGeo, flach(0xffffff, { vertexColors: true }));
  const lippeGeo = new THREE.BufferGeometry();
  lippeGeo.setAttribute("position", new THREE.BufferAttribute(lippeP, 3));
  lippeGeo.setIndex([...gitter(N, 1), ...gitter(N, 1, (N + 1) * 2)]);
  const lippe = new THREE.Mesh(lippeGeo, flach(new THREE.Color(art.lippe ?? fell.farbe).multiplyScalar(0.42)));
  const zungeGeo = new THREE.BufferGeometry();
  zungeGeo.setAttribute("position", new THREE.BufferAttribute(zungeP, 3));
  zungeGeo.setIndex(gitter(N, 1));
  const zunge = new THREE.Mesh(zungeGeo, flach(0xe8707f));
  const lappen = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 14), new THREE.MeshStandardMaterial({ color: 0xe8707f, roughness: 0.4 }));
  lappen.scale.set(0.9, 1.5, 0.35);
  for (const m of [maul, lippe, zunge, lappen]) m.frustumCulled = false;
  leib.add(maul, lippe, zunge, lappen);
  const zahnstoff = new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.3 });
  const zaehne = art.zaehne.map(([o, wo, br, l]) => {
    const g = new THREE.CapsuleGeometry(br / 2, Math.max(0.01, l - br / 2), 6, 12);
    g.scale(1, 1, 0.6);
    g.translate(0, wo === "o" ? -l / 2 : l / 2, 0);
    const m = new THREE.Mesh(g, zahnstoff);
    leib.add(m);
    return { m, o, wo, l };
  });
  const backen = [-1, 1].map((s) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.34, 18, 14), eigen(new THREE.Color(fell.spitze).lerp(new THREE.Color(fell.farbe), 0.2)));
    leib.add(m);
    return { m, s };
  });

  function stelleMaul(z, kau) {
    const w = art.maul.b * (1 - 0.16 * Math.max(0, z.auf - 0.5) - 0.25 * Math.max(0, z.backe - 0.6)) * (1 + 0.1 * Math.max(0, z.lach)),
      H = art.maul.hoch * z.auf,
      schief = kau * 0.1;
    const lipp = (t2, oben) => {
      const bogen = z.lach * 0.3 * art.maul.b * (t2 * t2 - 0.45),
        k = Math.max(0, 1 - t2 * t2);
      return my + bogen + schief * t2 + (oben ? H * 0.42 * k ** 0.55 : -H * 0.58 * k ** 0.5) + kau * 0.05 * k;
    };
    const setze = (feld, i, x, y, mehr) => {
      feld[i] = x + schief;
      feld[i + 1] = y;
      feld[i + 2] = vorn(x, y, mehr);
    };
    for (let i = 0; i <= N; i++) {
      const t2 = (i / N) * 2 - 1,
        x = w * t2,
        yo = lipp(t2, true),
        yu = lipp(t2, false);
      for (let j = 0; j <= M; j++) setze(maulP, (i * (M + 1) + j) * 3, x, yo + (yu - yo) * (j / M), 0.03);
      const d = 0.045 * (1 - 0.75 * t2 ** 8);
      setze(lippeP, i * 6, x * 1.02, yo + d, 0.045);
      setze(lippeP, i * 6 + 3, x, yo - d * 0.3, 0.045);
      setze(lippeP, (N + 1 + i) * 6, x, yu + d * 0.3, 0.045);
      setze(lippeP, (N + 1 + i) * 6 + 3, x * 1.02, yu - d, 0.045);
      const tz = t2 * 0.62,
        zu = lipp(tz, false),
        zo = Math.min(lipp(tz, true), zu + H * 0.42 * Math.max(0, 1 - t2 * t2) ** 0.6 * (1 - 0.18 * Math.exp(-((t2 * 6) ** 2))));
      setze(zungeP, i * 6, w * tz, zo, 0.04);
      setze(zungeP, i * 6 + 3, w * tz, zu, 0.04);
    }
    for (const g of [maulGeo, lippeGeo, zungeGeo]) g.attributes.position.needsUpdate = true;
    for (const { m, o, wo } of zaehne) {
      const x = w * o,
        y = lipp(o, wo === "o");
      m.position.set(x + schief, y, vorn(x, y, 0.05));
      m.scale.y = wo === "o" ? Math.min(1, 0.35 + z.auf * 1.6) : Math.min(1, 0.55 + z.auf);
      m.rotation.y = Math.asin(Math.max(-0.8, Math.min(0.8, x / (b * 1.4))));
    }
    const zl = z.zunge;
    lappen.visible = zl > 0.05;
    if (lappen.visible) {
      const y = lipp(0, false) - 0.22 * zl;
      lappen.position.set(0, y, vorn(0, y, 0.1));
      lappen.scale.set(0.85, 1.35 * zl, 0.35);
    }
    for (const { m, s } of backen) {
      const x = s * Math.min(b * 0.74, w + 0.16),
        y = my + 0.02;
      m.position.set(x, y, vorn(x, y, -0.2 + 0.06 * z.backe));
      m.scale.setScalar(0.35 + 0.65 * z.backe * (1 + s * kau * 0.45));
      m.visible = z.backe > 0.08;
    }
  }

  // ---------- Arme ----------
  const armFarbe = new THREE.Color(fell.farbe).lerp(new THREE.Color(fell.spitze), 0.55),
    arme = [-1, 1].map((s) => {
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 1, 8, 14), eigen(armFarbe)),
        hand = new THREE.Group(),
        hm = eigen(new THREE.Color(fell.spitze));
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.27, 18, 14), hm);
      ball.scale.set(1, 0.72, 1.05);
      hand.add(ball);
      for (const i of [-1, 0, 1]) {
        const fi = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), hm);
        fi.position.set(i * 0.15, -0.03, 0.24 - Math.abs(i) * 0.03);
        fi.scale.set(1, 0.9, 1.35);
        hand.add(fi);
      }
      for (const m of [arm, ball]) m.castShadow = true;
      arm.receiveShadow = true;
      gruppe.add(arm, hand);
      return { s, arm, hand, auf: 0 };
    });
  function stelleArme(tisch, zeit) {
    for (const a of arme) {
      const schulter = new V(a.s * b * quer(-0.15) * 0.92, h * 0.85 * leib.scale.y, t * 0.35),
        klopf = Math.max(0, Math.sin(zeit * 9 + (a.s > 0 ? 1.4 : 0))) * z.arm * (z.arm > 0.8 ? 0.35 : 0.1),
        heb = Math.max(0, z.arm - 0.6) / 0.4, // ab 0,6 reißt es die Arme hoch
        hand = new V(a.s * (b * 0.98 + 0.12 + heb * (0.35 - 0.33 * z.eng)), tisch + 0.17 + z.arm * 0.12 + heb * (1.35 + 0.45 * z.eng) + klopf,
          t + 0.62 - heb * 0.3);
      a.hand.position.copy(hand);
      a.hand.rotation.set(-1.1 * heb, a.s * 0.25, -a.s * 0.4 * heb);
      const d = hand.clone().sub(schulter),
        l = d.length();
      a.arm.position.copy(schulter).addScaledVector(d, 0.5);
      a.arm.scale.set(1, l / 1.4, 1);
      a.arm.quaternion.setFromUnitVectors(HOCH, d.normalize());
    }
  }

  // ---------- Leben ----------
  const z = { ...LAUNEN.ruhig, bx: 0, by: 0, satt: 0, eng: 0 };
  let ziel = { ...LAUNEN.ruhig },
    blick = null, // Weltpunkt
    kaut = 0,
    blinzelt = 1 + zufall(3),
    phase = zufall(6),
    schnuppert = 0,
    voll = 0;
  const monster = {
    gruppe,
    leib,
    art,
    hoehe: 2 * h,
    /** Scheitel mit Hörnern, Ohren oder Stielaugen */
    scheitel: 2 * h + (art.stiele ? 0.85 : { geweih: 1.05, fuehler: 1, hasenohren: 1.1, seite: 0.75, klein: 0.6, kamm: 0.5 }[art.horn] ?? 0.4),
    breite: b,
    /** Tischhöhe über dem Sitz, dort liegen die Hände */
    tisch: 0.45,
    /** eng: 1 = Arme beim Jubeln steil nach oben, wenn Nachbarn sitzen */
    laune(name, mehr = {}) {
      ziel = { ...LAUNEN[name], ...mehr };
      kaut = name === "kaut" ? 1 : 0;
    },
    schau(p) {
      blick = p;
    },
    schnuppere: (an) => (schnuppert = an ? 1 : 0),
    /** Bauch wächst mit jeder gefressenen Zahl ein wenig */
    voll: (n) => (voll = Math.min(5, n)),
    maulOrt: (tiefer = 0) => leib.localToWorld(new V(0, my, vorn(0, my, 0.1 - tiefer))),
    bild(dt, zeit) {
      const s = 1 - Math.exp(-dt * 13);
      for (const k in ziel) z[k] += (ziel[k] - z[k]) * s;
      z.satt += (voll - z.satt) * s * 0.4;
      const t0 = zeit + phase,
        kau = kaut ? Math.sin(t0 * 17) : 0,
        atem = Math.sin(t0 * 1.7) * 0.012;
      let bx = 0,
        by = 0;
      if (blick) {
        const p = gruppe.worldToLocal(blick.clone());
        bx = Math.max(-0.55, Math.min(0.55, Math.atan2(p.x, Math.max(1, p.z)) * 0.8));
        by = Math.max(-0.5, Math.min(0.45, Math.atan2(p.y - h * 1.4, Math.hypot(p.x, Math.max(1, p.z))) * 0.8));
      } else {
        const r = Math.floor(t0 / 2.7);
        bx = 0.28 * Math.sin(r * 12.9);
        by = 0.12 * Math.sin(r * 7.3);
      }
      z.bx += (bx - z.bx) * s * 0.8;
      z.by += (by - z.by) * s * 0.8;
      blinzelt -= dt;
      const zu = blinzelt < 0.13 ? 1 : 0;
      if (blinzelt < 0) blinzelt = 2.2 + Math.random() * 3.5;
      for (const e of blicke) {
        e.dreh.rotation.set(-z.by, z.bx, 0);
        const o = Math.max(z.oben, zu);
        e.lo.rotation.x = -1.05 + o * 2.05;
        e.lu.rotation.x = 1.05 - Math.max(z.unten, zu * 0.55) * 2.05;
        if (e.braue) {
          e.braue.rotation.z = Math.sign(e.a.x) * -z.braue * 0.34 * (z.braue < 0 ? 1 : 0.7);
          e.braue.position.y = e.a.r * (1.12 + 0.14 * z.braue);
        }
      }
      stelleMaul(z, kau);
      const dick = 1 + z.satt * 0.022,
        st = 1 + atem + kau * 0.022 + (schnuppert ? Math.sin(t0 * 14) * 0.008 : 0);
      leib.scale.set(dick / Math.sqrt(st), st, dick / Math.sqrt(st));
      leib.rotation.set(z.neig, z.bx * 0.45, Math.sin(t0 * 0.9) * 0.012 + kau * 0.018);
      wackel.rotation.set(Math.sin(t0 * 1.3) * 0.025 - z.neig * 0.3, 0, kau * 0.03);
      for (const m of materialien) {
        const g = z.gruen;
        m.color.copy(m.userData.farbe).lerp(GRUEN, 0.72 * g);
        m.emissive.set(0x3f7a14).multiplyScalar(0.5 * g);
      }
      stelleArme(monster.tisch, t0);
    },
  };
  return monster;
}
