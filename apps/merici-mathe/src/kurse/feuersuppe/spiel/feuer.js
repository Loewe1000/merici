// Feuer, Rauch, Dampf und Schlafzeichen. Bälle in einem Zug gezeichnet, die im Flug wachsen, die Farbe wechseln und zu Rauch werden.
import * as THREE from "three";
import { leinwand } from "../../spielwerk/welt.js";

const VERLAUF = [[0, 0xfff2a8], [0.18, 0xffc93c], [0.42, 0xff8a1f], [0.68, 0xe2431c], [0.78, 0x75635d],
  [1, 0xa79d96]].map(([k, f]) => [k, new THREE.Color(f)]);
function farbe(c, k) {
  for (let i = 1; i < VERLAUF.length; i++) if (k <= VERLAUF[i][0]) {
    const [a, x] = VERLAUF[i - 1], [b, y] = VERLAUF[i];
    return c.copy(x).lerp(y, (k - a) / (b - a));
  }
  return c.copy(VERLAUF.at(-1)[1]);
}
export function baueFeuer(w) {
  const N = 260, glut = new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: 0.6 }),
    netz = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 3), glut, N), d = new THREE.Object3D(), c = new THREE.Color(),
    teile = Array.from({ length: N }, () => ({ t: 1, dauer: 1, p: new THREE.Vector3(), v: new THREE.Vector3(), r: 0, ab: 0 }));
  // Helle Farben leuchten von selbst, der Rauch wird beleuchtet wie alles andere
  glut.onBeforeCompile = (p) => {
    p.fragmentShader = p.fragmentShader.replace("#include <emissivemap_fragment>",
      "totalEmissiveRadiance += vColor.rgb * smoothstep(0.45, 0.8, vColor.r) * 1.15;");
  };
  netz.frustumCulled = false;
  w.szene.add(netz);
  const licht = new THREE.PointLight(0xff8a35, 0, 22, 1.4);
  w.szene.add(licht);
  let i = 0, hell = 0, quelle = null;
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  function wirf(p, v, r, dauer, ab = 0) {
    const x = teile[i = (i + 1) % N];
    Object.assign(x, { t: 0, dauer, r, ab });
    x.p.copy(p);
    x.v.copy(v);
  }
  w.jeBild((dt) => {
    if (quelle) {
      quelle.t += dt;
      if (quelle.t > quelle.dauer) quelle = null;
      else {
        quelle.rest += dt * 170;
        quelle.von.getWorldPosition(a);
        quelle.richtung(b, quelle.t / quelle.dauer);
        while (quelle.rest > 1) {
          quelle.rest--;
          const s = 0.24, v = b.clone().add(new THREE.Vector3((Math.random() - 0.5) * s, (Math.random() - 0.5) * s,
            (Math.random() - 0.5) * s)).multiplyScalar(5.6 + Math.random() * 1.6);
          wirf(a, v, 0.15 + Math.random() * 0.2, 0.55 + Math.random() * 0.4);
        }
        licht.position.copy(a).addScaledVector(b, 1.4);
      }
    }
    hell += ((quelle ? 1 : 0) - hell) * Math.min(1, dt * 9);
    licht.intensity = hell * (95 + Math.random() * 30);
    teile.forEach((x, n) => {
      x.t += dt / x.dauer;
      if (x.t >= 1) d.scale.setScalar(0);
      else {
        const k = x.ab + x.t * (1 - x.ab);
        x.p.addScaledVector(x.v, dt);
        x.v.multiplyScalar(1 - dt * 1.7);
        x.v.y += dt * 2.2;
        d.position.copy(x.p);
        d.scale.setScalar(x.r * (0.3 + 1.15 * Math.sin(Math.min(1, x.t * 1.08) * Math.PI * 0.8)) * (k > 0.78 ? 1 - (k - 0.78) * 2.6 : 1));
        netz.setColorAt(n, farbe(c, k));
      }
      d.updateMatrix();
      netz.setMatrixAt(n, d.matrix);
    });
    netz.instanceMatrix.needsUpdate = true;
    if (netz.instanceColor) netz.instanceColor.needsUpdate = true;
  });
  netz.setColorAt(0, c);

  // Dampf: weiche Bälle über Töpfen und Schüssel
  const wolke = leinwand(96, 96, (x) => {
    const g = x.createRadialGradient(48, 48, 2, 48, 48, 47);
    g.addColorStop(0, "rgba(255,250,240,.75)"); g.addColorStop(0.5, "rgba(255,250,240,.28)"); g.addColorStop(1, "rgba(255,250,240,0)");
    x.fillStyle = g; x.fillRect(0, 0, 96, 96);
  });
  const dampf = Array.from({ length: 14 }, (_, n) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: wolke, transparent: true, depthWrite: false, opacity: 0 }));
    s.userData.t = n / 14;
    w.szene.add(s);
    return s;
  });
  let orte = [];
  w.jeBild((dt, t) => dampf.forEach((s, n) => {
    const u = s.userData;
    u.t += dt * 0.24;
    if (u.t > 1) { u.t %= 1; u.o = null; }
    if (!orte.length) return void (s.visible = false);
    s.visible = !w.ruhig;
    u.o ??= orte[n % orte.length];
    s.position.set(u.o[0] + Math.sin(t * 0.8 + n * 2) * 0.16, u.o[1] + 0.1 + u.t * 1.25, u.o[2]);
    s.scale.setScalar(0.5 + u.t * 0.9);
    s.material.opacity = Math.sin(u.t * Math.PI) * 0.3;
  }));

  // Schlafzeichen und Schnarchblase
  const zz = Array.from({ length: 3 }, (_, n) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: leinwand(128, 128, (x) => {
      x.font = '700 120px "Jost", sans-serif'; x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = "#fff6e2"; x.fillText("z", 64, 58);
    }), transparent: true, depthWrite: false, depthTest: false }));
    s.userData.t = n / 3;
    s.renderOrder = 5;
    w.szene.add(s);
    return s;
  });
  const blase = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 18),
    new THREE.MeshStandardMaterial({ color: 0xcfe9f5, roughness: 0.08, transparent: true, opacity: 0.55 }));
  w.szene.add(blase);
  let schlaeft = null;
  w.jeBild((dt, t) => {
    blase.visible = !!schlaeft;
    zz.forEach((s) => {
      const u = s.userData;
      s.visible = !!schlaeft;
      if (!schlaeft) return;
      u.t = (u.t + dt * 0.36) % 1;
      schlaeft.getWorldPosition(a);
      s.position.set(a.x + 0.65 + u.t * 0.9 + Math.sin(u.t * 7) * 0.12, a.y + 0.75 + u.t * 1.35, a.z + 0.6);
      s.scale.setScalar(0.28 + u.t * 0.42);
      s.material.opacity = Math.min(1, Math.sin(u.t * Math.PI) * 1.6);
    });
    if (!schlaeft) return;
    schlaeft.getWorldPosition(a);
    const k = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 1.5));
    blase.position.set(a.x + 0.42, a.y + 0.26 + k * 0.1, a.z + 0.35);
    blase.scale.setScalar(k);
  });

  return {
    /** von: Object3D am Maul, richtung(vektor, k) setzt die Richtung */
    speie(von, dauer, richtung) { quelle = { von, dauer, richtung, t: 0, rest: 0 }; },
    /** ein Rauchwölkchen */
    rauch(p, n = 8, r = 0.2) {
      a.set(...p);
      for (let k = 0; k < n; k++) wirf(a, b.set((Math.random() - 0.5) * 1.1, 0.8 + Math.random(), (Math.random() - 0.5) * 0.7),
        r * (0.6 + Math.random() * 0.7), 0.8 + Math.random() * 0.8, 0.75);
    },
    /** kleine Dampfstöße aus den Ohren */
    pfiff(p, seite) {
      a.set(...p);
      wirf(a, b.set(seite * (2 + Math.random()), 0.5 + Math.random() * 0.6, 0.2), 0.13, 0.45, 0.86);
    },
    dampfe(l) { orte = l; for (const s of dampf) s.userData.o = null; },
    schlafe(ding) { schlaeft = ding; },
    stopp() { quelle = null; schlaeft = null; hell = 0; for (const x of teile) x.t = 1; },
  };
}
