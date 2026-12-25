// Teilchen über der Bühne: Rauch, Feuer, Spritzer, Splitter, Ringe auf dem Wasser.
import * as THREE from "three";

const _o = new THREE.Object3D(),
  _c = new THREE.Color(),
  streu = (a = 1) => (Math.random() * 2 - 1) * a,
  raus = (t) => 1 - (1 - t) ** 3;

class Schwarm {
  constructor(szene, geo, n, mat) {
    this.m = new THREE.InstancedMesh(geo, mat, n);
    this.m.frustumCulled = false;
    this.l = Array.from({ length: n }, () => ({ rest: 0 }));
    this.k = 0;
    _o.scale.setScalar(0);
    _o.updateMatrix();
    for (let i = 0; i < n; i++) {
      this.m.setMatrixAt(i, _o.matrix);
      this.m.setColorAt(i, _c.set("#fff"));
    }
    szene.add(this.m);
  }
  /** p Ort, v Tempo, g Schwere, zaeh Bremse, dauer, gr Größe, wachs, dreh, f Farbe */
  neu(o) {
    const i = this.k++ % this.l.length;
    this.l[i] = { g: 0, zaeh: 0, wachs: 0, dreh: 0, ...o, p: [...o.p], rest: o.dauer, r: [Math.random() * 6, Math.random() * 6] };
    this.m.setColorAt(i, _c.set(o.f));
    this.m.instanceColor.needsUpdate = true;
  }
  schritt(dt) {
    let etwas = false;
    this.l.forEach((q, i) => {
      if (q.rest <= 0) return;
      etwas = true;
      q.rest -= dt;
      q.v[1] -= q.g * dt;
      const z = Math.exp(-q.zaeh * dt);
      for (let k = 0; k < 3; k++) {
        q.v[k] *= z;
        q.p[k] += q.v[k] * dt;
      }
      if (q.g && q.p[1] < 0) q.rest = 0;
      const t = 1 - Math.max(0, q.rest) / q.dauer,
        s = q.rest <= 0 ? 0 : q.gr * (1 + q.wachs * raus(t)) * (t > 0.6 ? (1 - t) / 0.4 : Math.min(1, t * 12 + 0.3));
      _o.position.set(...q.p);
      _o.rotation.set(q.r[0] + t * q.dreh, q.r[1] + t * q.dreh, 0);
      _o.scale.setScalar(Math.max(0, s));
      _o.updateMatrix();
      this.m.setMatrixAt(i, _o.matrix);
    });
    if (etwas || this.war) this.m.instanceMatrix.needsUpdate = true;
    this.war = etwas;
    this.m.visible = etwas;
  }
}

export function baueEffekte(w) {
  const { szene, kamera } = w,
    ball = new Schwarm(szene, new THREE.IcosahedronGeometry(1, 1), 260, new THREE.MeshLambertMaterial({ emissive: "#554d48" })),
    span = new Schwarm(szene, new THREE.BoxGeometry(1, 0.35, 0.5), 160, new THREE.MeshLambertMaterial({ emissive: "#443322" })),
    mal = (n, f) => {
      for (let i = 0; i < Math.ceil(n * (w.ruhig ? 0.35 : 1)); i++) f(i);
    };
  const ringe = Array.from({ length: 6 }, () => {
    const m = new THREE.Mesh(
      new THREE.RingGeometry(0.86, 1, 36),
      new THREE.MeshBasicMaterial({ color: "#fff", transparent: true, depthWrite: false }),
    );
    m.rotation.x = -Math.PI / 2;
    m.visible = false;
    szene.add(m);
    return m;
  });
  // Zackenstern für Treffer, wie im Comic
  const zacken = (r, i, n) => {
    const s = new THREE.Shape();
    for (let k = 0; k < n * 2; k++) {
      const a = (k / (n * 2)) * 6.2832,
        q = k % 2 ? i : r * (k % 4 ? 0.82 : 1);
      s[k ? "lineTo" : "moveTo"](Math.cos(a) * q, Math.sin(a) * q);
    }
    return new THREE.ShapeGeometry(s);
  };
  const stern = new THREE.Group();
  [
    ["#ff6a2b", 1, 0.62],
    ["#ffc93c", 0.8, 0.5],
    ["#fff8d8", 0.5, 0.3],
  ].forEach(([f, r, i], k) => {
    const m = new THREE.Mesh(zacken(r, i, 11), new THREE.MeshBasicMaterial({ color: f, transparent: true, depthTest: false }));
    m.renderOrder = 20 + k;
    stern.add(m);
  });
  stern.visible = false;
  szene.add(stern);
  let rk = 0;
  w.jeBild((dt) => {
    ball.schritt(dt);
    span.schritt(dt);
  });
  const E = {
    ring([x, , z], gr, dauer = 1) {
      const m = ringe[rk++ % 6];
      m.visible = true;
      m.position.set(x, 0.07, z);
      void w
        .lauf(
          dauer,
          (t) => {
            m.scale.setScalar(0.2 + gr * t);
            m.material.opacity = 0.9 * (1 - t);
          },
          raus,
        )
        .then(() => (m.visible = false));
    },
    stern(p, gr) {
      stern.visible = true;
      stern.position.set(...p);
      stern.quaternion.copy(kamera.quaternion);
      const d = Math.random() * 6;
      void w
        .lauf(
          0.55,
          (t) =>
            stern.children.forEach((m, i) => {
              m.scale.setScalar(gr * Math.min(1, 0.25 + t * 3.2) * (1 + t * 0.15));
              m.rotation.z = d + i * 0.2 + (w.ruhig ? 0 : t * 0.25);
              m.material.opacity = t < 0.5 ? 1 : 2 - 2 * t;
            }),
          (t) => t,
        )
        .then(() => (stern.visible = false));
    },
    staub: (p, gr = 1) =>
      mal(9, (i) => {
        const a = i * 0.7;
        ball.neu({ p, v: [Math.cos(a) * 1.8 * gr, 0.5, Math.sin(a) * 1.3 * gr], zaeh: 4, dauer: 0.5, gr: 0.1 * gr, wachs: 1, f: "#f3dfb4" });
      }),
    rauch: (p, v, n = 16, gr = 0.22) =>
      mal(n, () =>
        ball.neu({
          p: p.map((q) => q + streu(0.1)),
          v: [v[0] + streu(0.9), v[1] + streu(0.6) + 0.3, v[2] + streu(0.9)],
          zaeh: 2.6,
          dauer: 0.7 + Math.random() * 0.7,
          gr,
          wachs: 2,
          f: Math.random() < 0.5 ? "#fffaf2" : "#ded6d2",
        }),
      ),
    feuer: (p, n = 12, gr = 0.2) =>
      mal(n, (i) =>
        ball.neu({
          p,
          v: [streu(4), Math.random() * 4, streu(4)],
          zaeh: 4,
          dauer: 0.35 + Math.random() * 0.3,
          gr,
          wachs: 1,
          f: ["#ffd23e", "#ff8a2a", "#fff3b0"][i % 3],
        }),
      ),
    platsch(p, gr = 1) {
      mal(34, () => {
        const a = Math.random() * 6.3,
          r = Math.random();
        ball.neu({
          p: [p[0], 0.05, p[2]],
          v: [Math.cos(a) * r * 2.2 * gr, (3.5 + Math.random() * 4.5) * gr, Math.sin(a) * r * 2.2 * gr],
          g: 13,
          dauer: 1.3,
          gr: (0.05 + Math.random() * 0.1) * gr,
          f: Math.random() < 0.6 ? "#ffffff" : "#9fe6ef",
        });
      });
      E.ring(p, 1.6 * gr);
    },
    splitter: (p, n = 34) =>
      mal(n, (i) =>
        span.neu({
          p: [p[0] + streu(0.4), p[1] + streu(0.3), p[2]],
          v: [streu(5), 2 + Math.random() * 6, streu(4) + 1],
          g: 12,
          dauer: 1.7,
          gr: 0.1 + Math.random() * 0.16,
          dreh: 14,
          f: ["#a8693a", "#7a4726", "#e0b070", "#f5b52e"][i % 4],
        }),
      ),
    funken: (p, f = "#ffe27a", n = 12) =>
      mal(n, () =>
        ball.neu({
          p,
          v: [streu(2.4), 1 + Math.random() * 2.6, streu(1.4)],
          g: 5,
          dauer: 0.8,
          gr: 0.05 + Math.random() * 0.05,
          f,
        }),
      ),
    konfetti: (p) =>
      mal(60, (i) =>
        span.neu({
          p: [p[0] + streu(1), p[1], p[2]],
          v: [streu(4), 5 + Math.random() * 6, streu(3)],
          g: 7,
          zaeh: 0.8,
          dauer: 2.6,
          gr: 0.13,
          dreh: 20,
          f: ["#ff5d5d", "#ffd23e", "#4db8ff", "#7ed957", "#ffffff"][i % 5],
        }),
      ),
  };
  return E;
}
