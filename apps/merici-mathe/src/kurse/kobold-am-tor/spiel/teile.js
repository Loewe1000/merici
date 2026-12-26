// Kleine Baukiste: viele einfache Low-Poly-Teile werden zu einem Netz verschmolzen (wenige Zeichenaufrufe).
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { wuerfel as saat } from "../../spielwerk/zufall.js";

export const mattMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
// Alles, was tief hängt, wird von der Lava warm angestrahlt
mattMat.onBeforeCompile = (s) => {
  s.vertexShader = s.vertexShader
    .replace("#include <common>", "#include <common>\nvarying float vHoch;")
    .replace("#include <begin_vertex>", "#include <begin_vertex>\nvHoch = (modelMatrix * vec4(transformed, 1.)).y;");
  s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vHoch;").replace(
    "#include <opaque_fragment>",
    `float glut = smoothstep(-.25, -2.8, vHoch);
      outgoingLight = mix(outgoingLight, outgoingLight * vec3(1.12, .74, .7) + vec3(.34, .11, .0), glut * .5);
      #include <opaque_fragment>`,
  );
};
export const leuchtMat = new THREE.MeshBasicMaterial({ vertexColors: true });

/** Zufall als Funktion, damit die Höhle immer gleich aussieht */
export const wuerfel = (n) => saat(n - 0x6d2b79f5).zahl;

const _c = new THREE.Color(),
  _m = new THREE.Matrix4(),
  _q = new THREE.Quaternion(),
  _e = new THREE.Euler();

export class Teile {
  constructor(seed = 1) {
    this.liste = [];
    this.r = wuerfel(seed);
  }
  /** o: { x,y,z, rx,ry,rz, sx,sy,sz, s, rauh (Farbstreuung), wackel (Eckenversatz) } */
  dazu(geo, farbe, o = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== "position") g.deleteAttribute(k);
    const pos = g.attributes.position;
    if (o.wackel) {
      const merk = new Map();
      for (let i = 0; i < pos.count; i++) {
        const k = [pos.getX(i), pos.getY(i), pos.getZ(i)].map((v) => v.toFixed(3)).join();
        if (!merk.has(k))
          merk.set(
            k,
            [0, 0, 0].map(() => (this.r() - 0.5) * 2 * o.wackel),
          );
        const d = merk.get(k);
        pos.setXYZ(i, pos.getX(i) + d[0], pos.getY(i) + d[1], pos.getZ(i) + d[2]);
      }
    }
    const s = o.s ?? 1;
    _m.compose(
      new THREE.Vector3(o.x ?? 0, o.y ?? 0, o.z ?? 0),
      _q.setFromEuler(_e.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0)),
      new THREE.Vector3((o.sx ?? 1) * s, (o.sy ?? 1) * s, (o.sz ?? 1) * s),
    );
    g.applyMatrix4(_m);
    g.computeVertexNormals();
    const col = new Float32Array(pos.count * 3),
      rauh = o.rauh ?? 0.035;
    for (let i = 0; i < pos.count; i += 3) {
      _c.set(farbe);
      _c.offsetHSL(0, 0, (this.r() - 0.5) * 2 * rauh);
      for (let k = 0; k < 3; k++) _c.toArray(col, (i + k) * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    this.liste.push(g);
    return this;
  }
  kiste(b, h, t, f, o) {
    return this.dazu(new THREE.BoxGeometry(b, h, t), f, o);
  }
  ball(r, f, o = {}) {
    return this.dazu(new THREE.IcosahedronGeometry(r, o.fein ?? 1), f, o);
  }
  zyl(ro, ru, h, f, o = {}) {
    return this.dazu(new THREE.CylinderGeometry(ro, ru, h, o.n ?? 8), f, o);
  }
  kegel(r, h, f, o = {}) {
    return this.dazu(new THREE.ConeGeometry(r, h, o.n ?? 7), f, o);
  }
  ring(r, d, f, o = {}) {
    return this.dazu(new THREE.TorusGeometry(r, d, 5, o.n ?? 14, o.bogen ?? Math.PI * 2), f, o);
  }
  fels(r, f, o = {}) {
    return this.dazu(new THREE.IcosahedronGeometry(r, 1), f, { wackel: r * 0.16, ry: this.r() * 6, rauh: 0.05, ...o });
  }
  /** Kristall aus Schaft und Spitze */
  kristall(r, h, f, o = {}) {
    const g = mergeGeometries([
      new THREE.CylinderGeometry(r, r * 0.8, h * 0.7, 6).translate(0, h * 0.35, 0).toNonIndexed(),
      new THREE.ConeGeometry(r, h * 0.3, 6).translate(0, h * 0.85, 0).toNonIndexed(),
    ]);
    return this.dazu(g, f, { rauh: 0.09, ...o });
  }
  /** Fläche mit unregelmäßigem Rand, y ist oben */
  insel(punkte, dicke, f, o = {}) {
    const sh = new THREE.Shape(punkte.map(([x, z]) => new THREE.Vector2(x, -z)));
    const g = new THREE.ExtrudeGeometry(sh, { depth: dicke, bevelEnabled: true, bevelSize: 0.14, bevelThickness: 0.14, bevelSegments: 1, steps: 2 });
    g.rotateX(-Math.PI / 2);
    g.translate(0, -dicke - 0.14, 0);
    return this.dazu(g, f, o);
  }
  netz({ leucht = false, schatten = true, wirft = true } = {}) {
    const g = mergeGeometries(this.liste);
    this.liste = [];
    const m = new THREE.Mesh(g, leucht ? leuchtMat : mattMat);
    if (!leucht) {
      m.castShadow = wirft;
      m.receiveShadow = schatten;
    }
    return m;
  }
}

/** Weicher Lichtfleck als Bild, für Schein und Glut */
let _fleck;
export function fleckBild() {
  if (_fleck) return _fleck;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d");
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.35, "rgba(255,255,255,.42)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return (_fleck = new THREE.CanvasTexture(c));
}
export function schein(farbe, groesse, staerke = 0.6) {
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: fleckBild(),
      color: farbe,
      blending: THREE.AdditiveBlending,
      transparent: true,
      opacity: staerke,
      depthWrite: false,
    }),
  );
  s.scale.setScalar(groesse);
  return s;
}

/** Vorrat an Gesteinssplittern, Münzen und Funken: ein Netz für alle */
export function baueSplitter(szene) {
  const N = 260,
    netz = new THREE.InstancedMesh(
      new THREE.IcosahedronGeometry(1, 0),
      new THREE.MeshLambertMaterial({ flatShading: true, emissive: "#ffffff", emissiveIntensity: 0.12 }),
      N,
    ),
    o = new THREE.Object3D(),
    liste = Array.from({ length: N }, () => ({ rest: 0 }));
  let n = 0;
  netz.frustumCulled = false;
  o.scale.setScalar(0);
  o.updateMatrix();
  for (let i = 0; i < N; i++) {
    netz.setColorAt(i, _c.set("#fff"));
    netz.setMatrixAt(i, o.matrix);
  }
  szene.add(netz);
  return {
    wirf(ort, farben, anzahl, { kraft = 4, hoch = 5, gross = 0.12, leben = 1.1, streu = 0.6, flach = 1 } = {}) {
      for (let k = 0; k < anzahl; k++) {
        const i = n++ % N,
          a = Math.random() * 6.3,
          v = kraft * (0.4 + Math.random() * 0.6),
          neben = () => (Math.random() - 0.5) * streu;
        liste[i] = {
          rest: leben * (0.7 + Math.random() * 0.5),
          ort: [ort.x + neben(), ort.y, ort.z + neben()],
          v: [Math.cos(a) * v, hoch * (0.5 + Math.random() * 0.7), Math.sin(a) * v],
          gross: gross * (0.6 + Math.random() * 0.8),
          dreh: Math.random() * 6,
          flach,
        };
        netz.setColorAt(i, _c.set(farben[k % farben.length]));
      }
      netz.instanceColor.needsUpdate = true;
    },
    tick(dt) {
      let neu = false;
      liste.forEach((p, i) => {
        if (p.rest <= 0) return;
        neu = true;
        p.rest -= dt;
        p.v[1] -= 13 * dt;
        p.dreh += dt * 9;
        p.ort = p.ort.map((x, j) => x + p.v[j] * dt);
        const s = p.gross * Math.max(0, Math.min(1, p.rest * 3));
        o.position.set(...p.ort);
        o.rotation.set(p.dreh, p.dreh * 0.7, 0);
        o.scale.set(s, s * p.flach, s);
        o.updateMatrix();
        netz.setMatrixAt(i, o.matrix);
      });
      if (neu) netz.instanceMatrix.needsUpdate = true;
    },
  };
}
