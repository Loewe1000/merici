// Die Bärin hinter der Theke und der Dachs, der die vollen Krüge austrinkt. Blick nach +z, Fuß bei y = 0.
import * as THREE from "three";
import { Bau } from "../../spielwerk/bau.js";

const glatt = (farbe, rau = 0.75, mehr = {}) => new THREE.MeshStandardMaterial({ color: farbe, roughness: rau, ...mehr });
const misch = (a, b, k) => a + (b - a) * Math.min(1, Math.max(0, k));
const kugel = (r, n = 28) => new THREE.SphereGeometry(r, n, Math.round(n * 0.75));
/** 0 unter k, 1 darüber, mit weicher Kante */
const weich = (x, k) => Math.min(1, Math.max(0, (x - k) / 0.03 + 0.5));
/** Fell: kurze Härchen als helle und dunkle Sprenkel in der Farbe, damit große runde Flächen nicht wie Plastik wirken */
function fell(grund, hell, unten = -1, oben = 1) {
  const a = new THREE.Color(grund), b = new THREE.Color(hell);
  return (c, x, y, z) => {
    const s = Math.sin(x * 31 + y * 17) * Math.sin(y * 43 - z * 23) * Math.sin(z * 37 + x * 11);
    c.copy(a).lerp(b, Math.min(1, Math.max(0, (y - unten) / (oben - unten))) * 0.8);
    c.multiplyScalar(1 + s * 0.09);
  };
}
/** Kugel (oder Kappe bis zum Winkel theta) mit aufgemalter Farbe: scharfe Muster auch groß am Beamer. farbe(c, x, y, z) wie bei Bau */
function bemalt(r, farbe, { p = [0, 0, 0], r: dreh = [0, 0, 0], s = [1, 1, 1] }, theta = Math.PI) {
  const B = 768, H = Math.round((B * theta) / Math.PI / 2), d = new Uint8Array(B * H * 4), c = new THREE.Color(), f = { r: 0, g: 0, b: 0 };
  for (let j = 0, i = 0; j < H; j++) {
    const t = (1 - (j + 0.5) / H) * theta, y = Math.cos(t) * r, k = Math.sin(t) * r;
    for (let n = 0; n < B; n++, i += 4) {
      const a = ((n + 0.5) / B) * Math.PI * 2;
      farbe(c, -Math.cos(a) * k, y, Math.sin(a) * k);
      c.getRGB(f, THREE.SRGBColorSpace);
      d.set([Math.min(255, f.r * 255), Math.min(255, f.g * 255), Math.min(255, f.b * 255), 255], i);
    }
  }
  const map = new THREE.DataTexture(d, B, H),
    m = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32, 0, Math.PI * 2, 0, theta), glatt(0xffffff, 0.82, { map }));
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 4;
  map.needsUpdate = true;
  m.position.set(...p);
  m.rotation.set(...dreh);
  m.scale.set(...s);
  m.castShadow = m.receiveShadow = true;
  return m;
}
/** Auge mit Glanzpunkt und Lid. Gibt eine Funktion zum Blinzeln zurück: zu(0 bis 1) */
function auge(eltern, x, y, z, r, haut, weiss) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  if (weiss) {
    const w = new THREE.Mesh(kugel(r * 1.45, 18), glatt(0xfffaf0, 0.3));
    w.scale.z = 0.6;
    w.position.z = -r * 0.45;
    g.add(w);
  }
  const p = new THREE.Mesh(kugel(r, 18), glatt(0x1d1410, 0.12)),
    glanz = new THREE.Mesh(kugel(r * 0.32, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  p.scale.z = 0.7;
  glanz.position.set(-r * 0.32, r * 0.38, r * 0.62);
  const lid = new THREE.Mesh(new THREE.SphereGeometry(r * (weiss ? 1.62 : 1.18), 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), glatt(haut, 0.8));
  lid.position.z = weiss ? -r * 0.35 : 0;
  g.add(p, glanz, lid);
  eltern.add(g);
  const zu = (k) => {
    lid.rotation.x = -0.95 + k * 1.95;
    lid.visible = k > 0.04;
  };
  zu(0);
  return zu;
}
/** Mund: lächelnder Strich und offenes Maul, dazwischen wird umgeblendet */
function mund(eltern, y, z, b, farbe = 0x3a2018) {
  const kurve = (lach) => {
    const p = [];
    for (let i = 0; i <= 14; i++) {
      const t = (i / 14) * 2 - 1;
      p.push(new THREE.Vector3(t * b, (t * t - 0.5) * lach * b * 0.75, -Math.abs(t) * b * 0.28));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 20, b * 0.085, 6);
  };
  const froh = new THREE.Mesh(kurve(1), glatt(farbe)), trist = new THREE.Mesh(kurve(-0.8), froh.material),
    auf = new THREE.Mesh(new THREE.SphereGeometry(b * 0.72, 20, 14), glatt(0x5a1d24, 0.6)),
    zunge = new THREE.Mesh(new THREE.SphereGeometry(b * 0.45, 14, 10), glatt(0xd9707a, 0.5));
  auf.scale.set(1, 0.85, 0.4);
  zunge.scale.set(1, 0.5, 0.4);
  zunge.position.set(0, -b * 0.34, b * 0.14);
  auf.add(zunge);
  const g = new THREE.Group();
  g.position.set(0, y, z);
  g.add(froh, trist, auf);
  eltern.add(g);
  return (art) => {
    froh.visible = art === "froh";
    trist.visible = art === "trist";
    auf.visible = art === "auf";
  };
}
/** Arm aus Oberarm und Unterarm, beide drehbar. Hängt in Ruhe nach unten */
function arm(eltern, x, y, z, laenge, dick, farbe, pfote, aermel) {
  const o = new THREE.Group(), u = new THREE.Group(), l2 = laenge / 2;
  o.position.set(x, y, z);
  const teil = (r1, r2, l, f) => {
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(r1, l, 8, 18), glatt(f, 0.85));
    m.scale.set(1, 1, r2 / r1);
    m.position.y = -l / 2;
    m.castShadow = true;
    return m;
  };
  o.add(teil(dick, dick, l2, aermel ?? farbe));
  u.position.y = -l2;
  u.add(teil(dick * 0.92, dick * 0.92, l2, farbe));
  const p = new THREE.Mesh(kugel(dick * 1.18, 18), glatt(pfote, 0.85));
  p.position.y = -l2;
  p.castShadow = true;
  u.add(p);
  o.add(u);
  eltern.add(o);
  return { o, u, stelle: (a, b) => (o.rotation.set(...a), u.rotation.set(...b)) };
}
/** Weicher Übergang zwischen Haltungen: Objekt mit Zahlen, das jede Runde seinem Ziel folgt */
function folger(start) {
  const ist = { ...start };
  let ziel = { ...start };
  return { ist, auf: (z) => (ziel = { ...start, ...z }),
    bild(dt, tempo = 9) { for (const k in ist) ist[k] += (ziel[k] - ist[k]) * Math.min(1, dt * tempo); } };
}

export function baueBaerin() {
  const g = new THREE.Group(), leib = new THREE.Group(), kopf = new THREE.Group();
  const BRAUN = 0x7a4a2c, HELL = 0xa06a3f, SCHNAUZE = 0xe2bd8e, BEERE = 0xa83252;
  const STOFF = new THREE.Color(0xf3e6cc);
  g.add(leib);
  // Rumpf mit Kleid und Schürze
  const b = new Bau();
  leib.add(bemalt(1, (c, x, y, z) => {
    fell(0x44606b, 0x5d7f88)(c, x, y, z); // blaugraues Kleid
    if (z < 0) return;
    const a = Math.abs(x);
    const latz = (1 - weich(a, 0.62 + (0.2 - y) * 0.12)) * (1 - weich(y, 0.5)), traeger = 1 - weich(Math.abs(a - 0.4), 0.07);
    c.lerp(STOFF, Math.max(latz, traeger));
  }, { p: [0, 1.25, 0], s: [1.42, 1.72, 1.12] }));
  b.dazu(new THREE.TorusGeometry(0.72, 0.15, 12, 32), 0xf3e6cc, { p: [0, 2.62, 0.06], r: [Math.PI / 2 - 0.12, 0, 0], s: [1.05, 1.05, 1] });
  // Schürzentasche mit Beerenzweig
  b.dazu(new THREE.CapsuleGeometry(0.24, 0.34, 6, 14), 0xe6d2ab, { p: [0, 0.95, 1.1], r: [-0.05, 0, Math.PI / 2], s: [1, 1, 0.22] });
  for (const [x, y] of [[-0.12, 1.32], [0.1, 1.38], [0, 1.22]]) b.kugel(0.1, BEERE, { p: [x, y, 1.13] });
  b.dazu(kugel(0.12, 10), 0x5f8d43, { p: [0.24, 1.48, 1.08], s: [1.5, 0.6, 0.4], r: [0, 0, 0.6] });
  leib.add(b.netz());
  // Kopf
  kopf.position.set(0, 3.42, 0.08);
  const k = new Bau();
  k.dazu(kugel(1, 48), fell(BRAUN, HELL), { s: [1.12, 0.98, 0.98] });
  for (const s of [-1, 1]) {
    k.dazu(kugel(0.36, 22), fell(BRAUN, HELL), { p: [s * 0.86, 0.74, -0.08], s: [1, 1, 0.62] });
    k.dazu(kugel(0.22, 18), 0xd9a27c, { p: [s * 0.86, 0.74, 0.1], s: [1, 1, 0.45] });
    k.dazu(kugel(0.2, 16), 0xd98468, { p: [s * 0.72, -0.24, 0.66], s: [1, 0.72, 0.4], r: [0, s * 0.7, 0] }); // Wangen
  }
  k.dazu(kugel(0.52, 30), SCHNAUZE, { p: [0, -0.26, 0.76], s: [1.05, 0.8, 0.8] });
  k.dazu(kugel(0.17, 18), 0x2b1a14, { p: [0, -0.05, 1.18], s: [1.25, 0.85, 0.75] });
  k.dazu(kugel(0.045, 8), 0xffffff, { p: [-0.07, 0.03, 1.29] });
  // Kopftuch mit Punkten, zwischen den Ohren
  const punkt = new THREE.Color(0xf7e6d6), rot = new THREE.Color(BEERE);
  kopf.add(bemalt(1.05, (c, x, y, z) => {
    const r = Math.atan2(x, z) * 5.2, h = Math.acos(Math.min(1, y / 1.05)) * 7.5, rr = r * Math.max(0.35, Math.sin(h / 7.5) * 1.35);
    const q = Math.hypot(rr - Math.round(rr), h - Math.round(h));
    c.copy(rot).lerp(punkt, 1 - weich(q, 0.23));
  }, { s: [1.1, 0.99, 0.98], r: [-0.16, 0, 0] }, 0.92));
  k.dazu(new THREE.TorusGeometry(0.84, 0.055, 8, 48), 0x7f2340, { p: [0, 0.62, 0.0], r: [Math.PI / 2 - 0.16, 0, 0], s: [1.1, 0.98, 1] });
  for (const s of [-1, 1]) k.dazu(kugel(0.2, 14), BEERE, { p: [s * 0.2, 1.06, 0.18], s: [1.2, 0.62, 0.55], r: [0, 0, s * 0.5] });
  k.kugel(0.11, 0x7f2340, { p: [0, 1.04, 0.24] });
  const km = k.netz();
  kopf.add(km);
  const zu = [-1, 1].map((s) => auge(kopf, s * 0.4, 0.14, 0.87, 0.115, 0x6b3f25)),
    m = mund(kopf, -0.42, 1.18, 0.24);
  leib.add(kopf);
  const li = arm(leib, -1.2, 2.25, 0.1, 1.5, 0.3, BRAUN, 0x5d3620, 0x4e6d77), re = arm(leib, 1.2, 2.25, 0.1, 1.5, 0.3, BRAUN, 0x5d3620, 0x4e6d77);

  const f = folger({ hoch: 0, neig: 0, blick: 0, kippe: 0 });
  let laune = "froh", bis = 0, blinz = 2, t0 = 0;
  m("froh");
  return {
    g,
    hoehe: 4.7,
    /** "froh", "jubel", "schreck", "trist"; dauer in Sekunden, danach wieder froh */
    laune(art, dauer = 1.4) {
      laune = art;
      bis = t0 + dauer;
      m(art === "froh" ? "froh" : art === "trist" ? "trist" : "auf");
      f.auf({ hoch: art === "jubel" ? 1 : art === "schreck" ? 0.55 : 0, neig: art === "trist" ? 0.25 : art === "schreck" ? -0.12 : 0,
        blick: f.ist.blick });
    },
    schau: (x) => f.auf({ blick: x, hoch: laune === "jubel" ? 1 : 0 }),
    bild(dt, t) {
      t0 = t;
      if (laune !== "froh" && t > bis) this.laune("froh");
      f.bild(dt);
      const { hoch, neig, blick } = f.ist, w = Math.sin(t * 11) * hoch * 0.16, atmen = Math.sin(t * 1.7);
      leib.scale.set(1, 1 + atmen * 0.008, 1 + atmen * 0.012);
      kopf.rotation.set(neig + atmen * 0.015, blick * 0.5, Math.sin(t * 0.7) * 0.03 + w * 0.3);
      li.stelle([misch(-0.75, -0.5, hoch), 0, misch(-0.32, -2.5, hoch) + w], [misch(-1.1, -0.4, hoch), 0, misch(0.5, 0.5, hoch)]);
      re.stelle([misch(-0.75, -0.5, hoch), 0, misch(0.32, 2.5, hoch) + w], [misch(-1.1, -0.4, hoch), 0, misch(-0.5, -0.5, hoch)]);
      if (t > blinz) blinz = t + 2.2 + Math.random() * 3;
      const l = Math.max(laune === "trist" ? 0.4 : 0, 1 - Math.abs(blinz - t - 0.09) / 0.09);
      for (const z of zu) z(l);
    },
  };
}

export function baueDachs() {
  const g = new THREE.Group(), leib = new THREE.Group(), kopf = new THREE.Group();
  const GRAU = 0x6d6a6b, HELL = 0x97928e, SCHWARZ = 0x2a2526, WEISS = 0xf4eee2, SENF = 0xd99a2b, BAUCH = new THREE.Color(0xd8cdbd);
  g.add(leib);
  const b = new Bau();
  leib.add(bemalt(1, (c, x, y, z) => {
    fell(GRAU, HELL)(c, x, y, z);
    if (z > 0) c.lerp(BAUCH, 0.85 * (1 - weich(Math.hypot(x / 0.62, (y + 0.15) / 0.75), 1)));
  }, { p: [0, 1.0, 0], s: [1.08, 1.3, 0.98] }));
  // Schal
  b.dazu(new THREE.TorusGeometry(0.6, 0.2, 14, 36), (c, x, y) => c.set(Math.sin(Math.atan2(y, x) * 14) > 0.55 ? 0xf0c465 : SENF),
    { p: [0, 2.03, 0.05], r: [Math.PI / 2 - 0.1, 0, 0], s: [1.08, 1, 0.9] });
  b.dazu(new THREE.CapsuleGeometry(0.17, 0.5, 6, 14), SENF, { p: [0.42, 1.55, 0.86], r: [-0.18, 0, 0.16], s: [1, 1, 0.45] });
  leib.add(b.netz());
  kopf.position.set(0, 2.72, 0.1);
  const k = new Bau(), sw = new THREE.Color(SCHWARZ), ws = new THREE.Color(WEISS), gr = new THREE.Color(GRAU);
  // Streifen laufen von den Ohren über die Augen zur Schnauze und werden dabei schmaler
  const streif = (c, x, y, z) => {
    const a = Math.abs(x), mitte = 0.38 + y * 0.2, halb = 0.165 + y * 0.075;
    c.copy(ws).lerp(sw, (1 - weich(Math.abs(a - mitte), halb)) * weich(y, -0.5));
    c.lerp(gr, 1 - weich(z, -0.2));
  };
  kopf.add(bemalt(1, streif, { s: [0.88, 0.82, 0.88] }));
  k.dazu(kugel(0.42, 40), WEISS, { p: [0, -0.22, 0.8], s: [0.86, 0.72, 1.12] });
  k.dazu(kugel(0.17, 18), 0x1d1717, { p: [0, -0.02, 1.25], s: [1.15, 0.82, 0.8] });
  k.dazu(kugel(0.04, 8), 0xffffff, { p: [-0.06, 0.06, 1.36] });
  for (const s of [-1, 1]) {
    k.dazu(kugel(0.25, 18), SCHWARZ, { p: [s * 0.66, 0.62, -0.1], s: [1, 1, 0.6] });
    k.dazu(kugel(0.17, 16), WEISS, { p: [s * 0.7, 0.68, 0.02], s: [1, 0.9, 0.5] });
  }
  kopf.add(k.netz());
  const zu = [-1, 1].map((s) => auge(kopf, s * 0.355, 0.16, 0.76, 0.095, SCHWARZ, true)),
    m = mund(kopf, -0.38, 1.12, 0.19);
  leib.add(kopf);
  const li = arm(leib, -0.9, 1.72, 0.15, 1.2, 0.23, GRAU, SCHWARZ), re = arm(leib, 0.9, 1.72, 0.15, 1.2, 0.23, GRAU, SCHWARZ);

  const f = folger({ trinkt: 0, bauch: 0, neig: 0, hoch: 0, blick: 0 });
  let laune = "froh", bis = 0, blinz = 3, t0 = 0;
  m("froh");
  return {
    g,
    hoehe: 3.7,
    /** "froh", "will" (Pfoten auf dem Tisch, Maul auf), "trinkt", "satt", "trist", "jubel" */
    laune(art, dauer = 1.2) {
      laune = art;
      bis = art === "trinkt" ? Infinity : t0 + dauer;
      m(art === "trist" ? "trist" : art === "will" || art === "jubel" || art === "trinkt" ? "auf" : "froh");
      f.auf({ trinkt: art === "trinkt" ? 1 : 0, bauch: art === "trinkt" ? 0.5 : art === "satt" ? 1 : 0, neig: art === "trist" ? 0.3 : 0,
        hoch: art === "jubel" ? 1 : 0, blick: f.ist.blick });
    },
    schau: (x) => f.auf({ blick: x }),
    bild(dt, t) {
      t0 = t;
      if (laune !== "froh" && t > bis) this.laune("froh");
      f.bild(dt, 11);
      const { trinkt, bauch, neig, hoch, blick } = f.ist, atmen = Math.sin(t * 2.1), w = Math.sin(t * 12) * hoch * 0.15;
      leib.scale.set(1 + bauch * 0.07, 1 + atmen * 0.008, 1 + bauch * 0.1 + atmen * 0.01);
      kopf.rotation.set(neig - trinkt * 0.55 + (trinkt > 0.5 ? Math.sin(t * 22) * 0.03 : 0), misch(blick * 0.55, -0.35, trinkt),
        Math.sin(t * 0.9 + 1) * 0.03);
      li.stelle([misch(misch(-0.85, -1.75, trinkt), -0.4, hoch), 0, misch(misch(-0.2, -0.35, trinkt), -2.6, hoch) + w],
        [misch(-0.95, -0.9, trinkt) * (1 - hoch), 0, 0.35 * (1 - hoch)]);
      re.stelle([misch(misch(-0.85, -1.5, trinkt), -0.4, hoch), 0, misch(misch(0.2, -0.25, trinkt), 2.6, hoch) + w],
        [misch(-0.95, -1.0, trinkt) * (1 - hoch), 0, -0.35 * (1 - hoch)]);
      if (t > blinz) blinz = t + 2 + Math.random() * 3.4;
      const l = Math.max(laune === "satt" ? 0.75 : trinkt > 0.5 ? 1 : laune === "trist" ? 0.4 : 0, 1 - Math.abs(blinz - t - 0.09) / 0.09);
      for (const z of zu) z(l);
    },
  };
}
