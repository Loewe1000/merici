/** Modelle des Raketenflugs: Rakete mit Flamme, Asteroiden, Sterne. Alles Feste ist je Modell EIN Netz (`Bau`). */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Bau, FARBE, Q } from "../welt";
import { baueBullauge, type Pilot } from "./raketePilot";
import { gemalt, gerade, hash, lichtfleck, glanzTextur, RAUM } from "./raketeBuehne";

/* ---------------------------------------------------------------- Rakete */
/** Höhe der Düse unter der Mitte der Rakete */
const DUESE = -0.5;

export interface Rakete {
  /** Steht in der Mitte der Zelle, Nase nach −z */
  gruppe: THREE.Group;
  /** Neigung beim Lenken und Schaukeln (unabhängig vom Ort) */
  wiege: THREE.Group;
  flamme: THREE.Group;
  pilot: Pilot;
}

export function baueRakete(mat: THREE.Material): Rakete {
  const gruppe = new THREE.Group();
  const wiege = new THREE.Group();
  gruppe.add(wiege);
  const modell = new THREE.Group();
  modell.rotation.x = -Math.PI / 2; // +y (Nase) wird −z
  modell.position.z = 0.09;
  wiege.add(modell);
  const b = new Bau();
  // Rumpf in Creme mit rotem Band, Nase und Flossen rot, Beschläge aus Messing
  b.profil([[0, -0.42], [0.15, -0.42], [0.195, -0.35], [0.24, -0.16], [0.256, 0.04], [0.245, 0.2], [0.21, 0.35], [0.165, 0.46]], FARBE.creme, {}, 28)
    .profil([[0.163, 0.45], [0.14, 0.55], [0.095, 0.655], [0.045, 0.73], [0, 0.755]], FARBE.rot, {}, 24)
    .ring(0.166, 0.017, FARBE.messing, { p: [0, 0.455, 0], r: [Q, 0, 0] })
    .kugel(0.032, FARBE.messing, { p: [0, 0.765, 0] }, 10)
    .profil([[0.2325, -0.225], [0.2445, -0.225], [0.2515, -0.15], [0.2425, -0.15]], FARBE.rot, {}, 28)
    .ring(0.197, 0.017, FARBE.messing, { p: [0, -0.35, 0], r: [Q, 0, 0] })
    .profil([[0.09, -0.41], [0.115, -0.44], [0.155, -0.53], [0.135, -0.53], [0.1, -0.46]], FARBE.messing, {}, 20)
    .profil([[0, -0.47], [0.11, -0.47]], FARBE.dunkel, {}, 16);
  // Nieten am Rumpf
  for (let i = 0; i < 10; i++) {
    const w = (i / 10) * Math.PI * 2 + 0.3;
    b.kugel(0.013, FARBE.messing, { p: [Math.cos(w) * 0.213, 0.345, Math.sin(w) * 0.213] }, 6);
  }
  // Vier Flossen über Kreuz: Keine steht über dem Bullauge.
  for (let i = 0; i < 4; i++) {
    const w = (i + 0.5) * Q;
    b.platte([[0.17, -0.02], [0.24, -0.1], [0.36, -0.3], [0.42, -0.56], [0.36, -0.6], [0.27, -0.47], [0.15, -0.4]], 0.05, FARBE.rot, { r: [0, -w, 0] })
      .platte([[0.365, -0.31], [0.42, -0.56], [0.375, -0.595], [0.325, -0.36]], 0.062, FARBE.creme, { r: [0, -w, 0] });
  }
  // Seitliche Bullaugen mit Licht
  for (const s of [-1, 1]) b.ring(0.05, 0.014, FARBE.messing, { p: [s * 0.244, 0.16, 0.02], r: [0, Q, 0] }).kugel(0.045, FARBE.lampe, { p: [s * 0.232, 0.16, 0.02], s: [0.5, 1, 1] }, 10);
  modell.add(b.netz(mat));
  const pilot = baueBullauge(modell);
  const flamme = baueFlamme();
  flamme.position.y = DUESE;
  modell.add(flamme);
  return { gruppe, wiege, flamme, pilot };
}

/** Flamme aus drei ineinander liegenden Tropfen, additiv gemischt; Länge und Breite flackern in der Ansicht. */
function baueFlamme(): THREE.Group {
  const flamme = new THREE.Group();
  const verlaufKarte = gemalt(8, 64, (g, w, h) => {
    g.fillStyle = gerade(g, 0, 0, 0, h, [[0, "#ffffff"], [0.4, "#b4b4b4"], [1, "#000000"]]);
    g.fillRect(0, 0, w, h);
  });
  verlaufKarte.colorSpace = THREE.NoColorSpace;
  const umriss: THREE.Vector2[] = [];
  for (let i = 0; i <= 12; i++) {
    const u = i / 12; // 0 = Spitze, 1 = Düse
    umriss.push(new THREE.Vector2(0.001 + 0.15 * Math.sin(Math.min(1, u * 1.15) * Q) ** 1.3 * (1 - 0.3 * u * u), -0.74 * (1 - u)));
  }
  const teile: THREE.BufferGeometry[] = [];
  for (const [farbe, breit, lang] of [["#ff4212", 1, 1], ["#e8741c", 0.7, 0.8], ["#ffe08a", 0.36, 0.55]] as const) {
    const g = new THREE.LatheGeometry(umriss, 14).scale(breit, lang, breit);
    const c = new THREE.Color(farbe);
    const n = g.attributes.position.count;
    g.setAttribute("color", new THREE.BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => c.toArray()[i % 3]), 3));
    teile.push(g);
  }
  const koerper = new THREE.Mesh(mergeGeometries(teile)!, new THREE.MeshBasicMaterial({ map: verlaufKarte, vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false }));
  teile.forEach((t) => t.dispose());
  koerper.renderOrder = 4;
  const schein = lichtfleck(0.9, 0.55, glanzTextur("#ffd9a0", "#ff6a18"));
  schein.position.y = -0.08;
  flamme.add(koerper, schein);
  return flamme;
}

/** Glut hinter der Rakete: fester Vorrat weicher Teilchen, die im Raum stehen bleiben, wegtreiben und verblassen. */
export function baueGlut(zahl = 60) {
  const ort = new Float32Array(zahl * 3);
  const farbe = new Float32Array(zahl * 3);
  const alter = new Float32Array(zahl).fill(99);
  const tempo = new Float32Array(zahl * 3);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(ort, 3));
  g.setAttribute("color", new THREE.BufferAttribute(farbe, 3));
  const punkte = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.3, map: glanzTextur("#ffffff", "#ffd9a8"), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  punkte.frustumCulled = false;
  punkte.renderOrder = 4;
  const [heiss, kuehl, c] = [new THREE.Color("#ffb35c"), new THREE.Color("#a66bd0"), new THREE.Color()];
  let naechstes = 0;
  let rest = 0;
  const DAUER = 0.8;
  return {
    punkte,
    /** `quelle`: Ort der Düse oder null (Triebwerk aus) */
    tick(dt: number, quelle: THREE.Vector3 | null) {
      if (quelle) {
        rest += dt * 52;
        while (rest >= 1) {
          rest -= 1;
          const i = naechstes++ % zahl;
          alter[i] = 0;
          const r = () => Math.random() - 0.5;
          ort.set([quelle.x + r() * 0.12, quelle.y + r() * 0.1, quelle.z + 0.12], i * 3);
          tempo.set([r() * 0.5, r() * 0.3, 0.7 + Math.random() * 0.9], i * 3);
        }
      }
      for (let i = 0; i < zahl; i++) {
        if (alter[i] >= DAUER) { farbe.fill(0, i * 3, i * 3 + 3); continue; }
        alter[i] += dt;
        const k = Math.min(1, alter[i] / DAUER);
        for (let q = 0; q < 3; q++) ort[i * 3 + q] += tempo[i * 3 + q] * dt;
        c.copy(heiss).lerp(kuehl, k).multiplyScalar((1 - k) ** 1.4 * 1.2).toArray(farbe, i * 3);
      }
      g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true;
    },
  };
}

/* ---------------------------------------------------------------- Asteroiden */
const STEIN = ["#a394a8", "#8f86a6", "#b09a98", "#9a8a9c"];
/** Kantiger Brocken mit Kratern, Halbmesser etwa 0,4. Ebenen schneiden flache Kanten hinein, Krater haben Boden und hellen Rand. */
function brocken(art: number): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(1, 6);
  const p = g.attributes.position;
  const richtung = (k: number, s: number) => new THREE.Vector3(hash(art, k, s) - 0.5, hash(art, k, s + 1) - 0.5, hash(art, k, s + 2) - 0.5).normalize();
  const kanten = Array.from({ length: 12 }, (_, k) => ({ n: richtung(k, 50), d: 0.74 + hash(art, k, 60) * 0.14 }));
  const krater = Array.from({ length: 9 }, (_, k) => ({ n: richtung(k, 70), w: 0.2 + hash(art, k, 80) * 0.26 }));
  const farben = new Float32Array(p.count * 3);
  const [v, e, stein, dunkel, hell, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Color(STEIN[art % STEIN.length]), new THREE.Color("#4f456c"), new THREE.Color("#e2d3cf"), new THREE.Color()];
  const verschiebe = (v: THREE.Vector3): number => {
    e.copy(v).normalize();
    for (const { n, d } of kanten) { const ueber = v.dot(n) - d; if (ueber > 0) v.addScaledVector(n, -ueber); }
    let ton = 0;
    for (const { n, w } of krater) {
      const a = Math.acos(Math.min(1, e.dot(n))) / w;
      if (a < 1) { v.multiplyScalar(1 - 0.15 * (1 - a ** 4)); ton = Math.min(ton, -(1 - a * a * 0.5)); }
      else if (a < 1.35) { const r = 1 - Math.abs(a - 1.15) / 0.2; if (r > 0) { v.multiplyScalar(1 + 0.035 * r); ton = Math.max(ton, r * 0.6); } }
    }
    return ton;
  };
  for (let i = 0; i < p.count; i += 3) {
    let ton = 0;
    for (let k = 0; k < 3; k++) {
      v.fromBufferAttribute(p, i + k);
      ton += verschiebe(v) / 3;
      p.setXYZ(i + k, v.x * 0.45, v.y * 0.4, v.z * 0.45);
    }
    c.copy(stein).lerp(ton < 0 ? dunkel : hell, Math.min(1, Math.abs(ton)) * 0.75);
    for (let k = 0; k < 3; k++) c.toArray(farben, (i + k) * 3);
  }
  g.deleteAttribute("uv");
  g.setAttribute("color", new THREE.BufferAttribute(farben, 3));
  g.computeVertexNormals();
  return g;
}

export interface Asteroiden {
  gruppe: THREE.Group;
  tick(zeit: number): void;
  /** Der Brocken in dieser Zelle wackelt (`staerke` 0 bis 1) */
  ruettle(reihe: number, spur: number, staerke: number): void;
}
/** Alle Brocken eines Felds in wenigen Zeichenaufrufen; jeder dreht sich langsam in seiner Zelle. */
export function baueAsteroiden(zellen: { reihe: number; spur: number }[]): Asteroiden {
  const ARTEN = 5;
  const gruppe = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9 });
  const netze = Array.from({ length: ARTEN }, (_, art) => {
    const eigene = zellen.filter((z) => Math.floor(hash(z.reihe, z.spur, 1) * ARTEN) === art);
    if (!eigene.length) return null;
    const netz = new THREE.InstancedMesh(brocken(art), mat, eigene.length);
    netz.castShadow = netz.receiveShadow = true;
    netz.frustumCulled = false;
    gruppe.add(netz);
    return { netz, eigene };
  });
  const o = new THREE.Object3D();
  let stoss = { reihe: -1, spur: -1, staerke: 0 };
  const tick = (zeit: number) => {
    for (const n of netze) {
      if (!n) continue;
      n.eigene.forEach(({ reihe, spur }, i) => {
        const [a, b, c] = [hash(reihe, spur, 6), hash(reihe, spur, 7), hash(reihe, spur, 9)];
        const x = stoss.reihe === reihe && stoss.spur === spur ? Math.sin(stoss.staerke * 46) * 0.07 * stoss.staerke : 0;
        o.position.set(spur + x, 0.24 + Math.sin(zeit * 0.9 + a * 6) * 0.025, -reihe);
        o.rotation.set(a * 6 + zeit * 0.05, b * 6 + zeit * (0.12 + c * 0.22) * (a > 0.5 ? 1 : -1), c * 0.4);
        o.scale.setScalar(0.78 + hash(reihe, spur, 3) * 0.27);
        o.updateMatrix();
        n.netz.setMatrixAt(i, o.matrix);
      });
      n.netz.instanceMatrix.needsUpdate = true;
    }
  };
  tick(0);
  return { gruppe, tick, ruettle: (reihe, spur, staerke) => { stoss = { reihe, spur, staerke }; } };
}

/* ---------------------------------------------------------------- Sterne */
/** Runder fünfzackiger Stern, golden */
function sternForm(): THREE.BufferGeometry {
  const punkte: THREE.Vector2[] = [];
  for (let i = 0; i < 10; i++) {
    const w = Q + (i / 10) * Math.PI * 2;
    const r = i % 2 ? 0.15 : 0.29;
    punkte.push(new THREE.Vector2(Math.cos(w) * r, Math.sin(w) * r));
  }
  // Ecken abrunden: durch die Kantenmitten, die Zacke ist der Zugpunkt
  const form = new THREE.Shape();
  const an = (a: THREE.Vector2, b: THREE.Vector2, t: number) => a.clone().lerp(b, t);
  punkte.forEach((p, i) => {
    const [vor, nach] = [punkte[(i + 9) % 10], punkte[(i + 1) % 10]];
    const [ein, aus] = [an(p, vor, 0.32), an(p, nach, 0.32)];
    if (i) form.lineTo(ein.x, ein.y);
    else form.moveTo(ein.x, ein.y);
    form.quadraticCurveTo(p.x, p.y, aus.x, aus.y);
  });
  const g = new THREE.ExtrudeGeometry(form, { depth: 0.07, bevelEnabled: true, bevelSize: 0.045, bevelThickness: 0.05, bevelSegments: 3, curveSegments: 5 });
  g.translate(0, 0, -0.035);
  return g;
}
export interface Sterne {
  gruppe: THREE.Group;
  /** Welche Sterne liegen noch da (Schlüssel „Reihe,Spur“)? */
  zeige(da: (reihe: number, spur: number) => boolean): void;
  /** Eingesammelter Stern fliegt zur Rakete und schrumpft (`t` 0 bis 1) */
  sammle(reihe: number, spur: number, ziel: THREE.Vector3, t: number): void;
  tick(zeit: number): void;
}
export function baueSterne(zellen: { reihe: number; spur: number }[]): Sterne {
  const gruppe = new THREE.Group();
  const n = zellen.length;
  const gold = new THREE.MeshStandardMaterial({ color: "#ffc53a", emissive: "#ff9d12", emissiveIntensity: 0.55, roughness: 0.32, metalness: 0.15 });
  const netz = new THREE.InstancedMesh(sternForm(), gold, Math.max(1, n));
  const schein = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1.5, 1.5),
    new THREE.MeshBasicMaterial({ map: glanzTextur("#fff0b8", RAUM.gold), transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }),
    Math.max(1, n),
  );
  schein.renderOrder = 2;
  netz.castShadow = true;
  netz.frustumCulled = schein.frustumCulled = false;
  if (n) gruppe.add(schein, netz);
  const da = zellen.map(() => true);
  const flug = new Map<number, { ziel: THREE.Vector3; t: number }>();
  const o = new THREE.Object3D();
  let zuletzt = 0;
  const tick = (zeit: number) => {
    zuletzt = zeit;
    zellen.forEach(({ reihe, spur }, i) => {
      const f = flug.get(i);
      const t = f?.t ?? 0;
      const phase = reihe * 0.7 + spur;
      o.position.set(spur, 0.42 + Math.sin(zeit * 2 + phase) * 0.05, -reihe);
      if (f) { o.position.lerp(f.ziel, t * t); o.position.y += Math.sin(t * Math.PI) * 0.55; }
      const s = f ? Math.max(0.0001, 1 + Math.sin(t * Math.PI) * 0.45 - t) : da[i] ? 1 + Math.sin(zeit * 3 + phase) * 0.05 : 0.0001;
      // Halb liegend zur Kamera geneigt: von schräg hinten und von oben gut zu erkennen
      o.rotation.set(-0.95, Math.sin(zeit * 1.3 + phase) * 0.35, Math.sin(zeit * 0.9 + phase) * 0.12 + t * 5);
      o.scale.setScalar(s);
      o.updateMatrix();
      netz.setMatrixAt(i, o.matrix);
      o.rotation.set(-0.95, 0, 0);
      o.translateZ(-0.12);
      o.scale.setScalar(s * (0.95 + Math.sin(zeit * 2.4 + phase) * 0.12));
      o.updateMatrix();
      schein.setMatrixAt(i, o.matrix);
    });
    netz.instanceMatrix.needsUpdate = schein.instanceMatrix.needsUpdate = true;
  };
  tick(0);
  return {
    gruppe,
    zeige(frage) {
      flug.clear();
      zellen.forEach(({ reihe, spur }, i) => { da[i] = frage(reihe, spur); });
      tick(zuletzt);
    },
    sammle(reihe, spur, ziel, t) {
      const i = zellen.findIndex((z) => z.reihe === reihe && z.spur === spur);
      if (i < 0) return;
      da[i] = false;
      flug.set(i, { ziel, t });
      tick(zuletzt);
    },
    tick,
  };
}
