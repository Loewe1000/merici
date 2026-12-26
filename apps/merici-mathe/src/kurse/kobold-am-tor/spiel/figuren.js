// Der Steinling (trägt die Zahl), der Kobold und das Grubenkind.
import * as THREE from "three";
import { Teile, schein } from "./teile.js";
import { zahlTafel } from "./schrift.js";
import { wert } from "./regeln.js";

const gruppe = (netz, x = 0, y = 0, z = 0) => {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.add(netz);
  return g;
};

export function baueSteinling(szene) {
  const g = new THREE.Group(),
    leib = new THREE.Group();
  g.add(leib);
  szene.add(g);
  const S = "#f0e2c8",
    S2 = "#d1b894",
    MOOS = "#5fc07f";
  const k = new Teile(51);
  k.ball(0.52, S, { y: 0.72, sy: 0.95, wackel: 0.04 })
    .ball(0.3, MOOS, { y: 1.1, z: -0.12, sy: 0.45, sx: 1.25 })
    .ball(0.14, MOOS, { x: 0.3, y: 1.02, z: 0.05, sy: 0.6 });
  k.ball(0.13, S2, { x: 0.34, y: 0.5, z: 0.33 }).ball(0.1, S2, { x: -0.36, y: 0.6, z: 0.28 });
  leib.add(k.netz());
  // Augen blinzeln, der Mund zeigt, ob das Tor gerade offen ist
  const augen = gruppe(
    new Teile(52)
      .ball(0.135, "#fff7e0", { x: -0.19, z: 0.43, fein: 2 })
      .ball(0.135, "#fff7e0", { x: 0.19, z: 0.43, fein: 2 })
      .ball(0.075, "#2a1c3f", { x: -0.175, y: -0.005, z: 0.53, fein: 2 })
      .ball(0.075, "#2a1c3f", { x: 0.185, y: -0.005, z: 0.53, fein: 2 })
      .ball(0.024, "#ffffff", { x: -0.15, y: 0.03, z: 0.6 })
      .ball(0.024, "#ffffff", { x: 0.21, y: 0.03, z: 0.6 })
      .netz({ leucht: true }),
    0,
    0.82,
    0,
  );
  const bogen = (o) => new Teile(52).ring(0.13, 0.026, "#4a3866", { z: 0.49, bogen: Math.PI, sy: 0.6, n: 12, ...o }).netz(),
    froh = bogen({ y: 0.6, rz: Math.PI }),
    bang = bogen({ y: 0.5 });
  leib.add(augen, froh, bang);
  const arme = [-1, 1].map((d) =>
    gruppe(new Teile(53).zyl(0.14, 0.16, 0.95, S2, { y: 0.45, wackel: 0.02 }).ball(0.2, S, { y: 0.95 }).netz(), d * 0.5, 0.88, 0.02),
  );
  arme.forEach((a, i) => {
    a.children[0].castShadow = false; // der Schatten läge sonst auf dem Rechenzeichen nebenan
    a.rotation.z = i ? -0.18 : 0.18;
    leib.add(a);
  });
  const beine = [-1, 1].map((d) => {
    const b = gruppe(new Teile(54).zyl(0.16, 0.2, 0.34, S2, { y: 0.14 }).ball(0.2, S, { y: 0.06, z: 0.06, sy: 0.6 }).netz(), d * 0.24, 0, 0.04);
    g.add(b);
    return b;
  });
  // Kristalltafel mit der Zahl, dieselbe Machart wie am Tor
  const block = new THREE.Group();
  block.position.set(0, 2.15, -0.35);
  leib.add(block);
  const schild = zahlTafel(2),
    mat = schild.mat;
  block.add(schild);
  const gr = (b) => Math.min(1.24, Math.max(0.86, 0.86 + 0.05 * Math.log2(wert(b))));
  const S0 = {
    g,
    leib,
    arme,
    beine,
    block,
    schild,
    stoss: 0,
    freude: 0,
    set miene(offen) {
      froh.visible = offen;
      bang.visible = !offen;
    },
    ziel: 1,
    groesse: 1,
    v: 0,
    zahl(b, art = 0) {
      schild.zeige(b);
      S0.ziel = gr(b);
      if (art) {
        S0.v += art * 7;
        mat.emissive.set(art > 0 ? "#ffb52e" : "#2b0f5e");
        mat.emissiveIntensity = art > 0 ? 1.1 : 0.9;
      }
    },
    tick(dt, t, ruhig) {
      block.rotation.y = -g.rotation.y - leib.rotation.y - 0.2;
      const h = Math.min(dt, 0.04);
      S0.v += ((S0.ziel - S0.groesse) * 190 - S0.v * 13) * h;
      S0.groesse = Math.max(0.4, S0.groesse + S0.v * h);
      block.scale.setScalar(S0.groesse);
      block.position.y = 1.78 + 0.72 * S0.groesse;
      mat.emissiveIntensity += (0.55 - mat.emissiveIntensity) * (1 - Math.exp(-dt * 2));
      mat.emissive.lerp(_v, 1 - Math.exp(-dt * 2));
      S0.stoss *= Math.exp(-dt * 9);
      const q = S0.stoss;
      leib.scale.set(1 + q * 0.3, 1 - q * 0.35, 1 + q * 0.3);
      if (!ruhig) {
        g.children.forEach((c) => (c.position.y = Math.abs(Math.sin(t * 8)) * 0.4 * S0.freude));
        leib.position.y += Math.sin(t * 2.6) * 0.025;
        augen.scale.y = t % 3.7 < 0.13 ? 0.1 : 1;
      }
    },
  };
  return S0;
}
const _v = new THREE.Color("#4a1f96");

export function baueKobold(szene) {
  const g = new THREE.Group(),
    leib = new THREE.Group();
  g.add(leib);
  szene.add(g);
  const H = "#8ed05a",
    H2 = "#6fb344",
    L = "#a93f6a",
    GOLD = "#ffcf5c",
    k = new Teile(61);
  k.zyl(0.26, 0.42, 0.62, L, { y: 0.62, n: 8 })
    .zyl(0.36, 0.36, 0.1, "#5b2b1c", { y: 0.55, n: 8 })
    .kiste(0.16, 0.14, 0.08, GOLD, { y: 0.55, z: 0.36 });
  k.zyl(0.12, 0.13, 0.34, "#5d3a86", { x: -0.17, y: 0.2 })
    .zyl(0.12, 0.13, 0.34, "#5d3a86", { x: 0.17, y: 0.2 })
    .ball(0.17, "#5b2b1c", { x: -0.18, y: 0.07, z: 0.08, sz: 1.5, sy: 0.6 })
    .ball(0.17, "#5b2b1c", { x: 0.18, y: 0.07, z: 0.08, sz: 1.5, sy: 0.6 });
  leib.add(k.netz());
  const kopf = gruppe(
    new Teile(62)
      .ball(0.42, H, { sy: 0.9 })
      .kegel(0.15, 0.62, H, { x: 0.58, y: 0.06, rz: -1.35, sz: 0.5 })
      .kegel(0.15, 0.62, H, { x: -0.58, y: 0.06, rz: 1.35, sz: 0.5 })
      .kegel(0.12, 0.34, H2, { y: -0.03, z: 0.46, rx: 1.75 })
      .kiste(0.42, 0.09, 0.08, "#4b1f35", { y: -0.2, z: 0.34 })
      .kiste(0.07, 0.09, 0.05, "#fffbe8", { x: -0.12, y: -0.19, z: 0.39 })
      .kiste(0.07, 0.09, 0.05, "#fffbe8", { x: 0.08, y: -0.19, z: 0.39 })
      .kiste(0.2, 0.05, 0.08, "#3d6b22", { x: -0.17, y: 0.24, z: 0.36, rz: -0.35 })
      .kiste(0.2, 0.05, 0.08, "#3d6b22", { x: 0.17, y: 0.24, z: 0.36, rz: 0.35 })
      .zyl(0.42, 0.46, 0.1, GOLD, { y: 0.28, n: 9, rx: -0.12 })
      .kegel(0.38, 0.72, "#a24fc0", { y: 0.66, z: -0.06, n: 8, rx: -0.12 })
      .ball(0.11, GOLD, { y: 1.02, z: -0.11, fein: 0 })
      .netz(),
    0,
    1.28,
    0,
  );
  const augen = gruppe(
    new Teile(63)
      .ball(0.13, "#fff6b8", { x: -0.17, z: 0.32, fein: 2 })
      .ball(0.13, "#fff6b8", { x: 0.17, z: 0.32, fein: 2 })
      .ball(0.066, "#2a1c3f", { x: -0.15, z: 0.425, fein: 2 })
      .ball(0.066, "#2a1c3f", { x: 0.15, z: 0.425, fein: 2 })
      .ball(0.02, "#ffffff", { x: -0.13, y: 0.03, z: 0.486 })
      .ball(0.02, "#ffffff", { x: 0.17, y: 0.03, z: 0.486 })
      .netz({ leucht: true }),
    0,
    0.1,
    0,
  );
  kopf.add(augen);
  leib.add(kopf);
  const arme = [-1, 1].map((d) => {
    const t = new Teile(64).zyl(0.08, 0.1, 0.44, L, { y: -0.2 }).ball(0.12, H, { y: -0.46 });
    if (d > 0) t.zyl(0.05, 0.07, 1.1, "#8a5a34", { y: -0.5, z: 0.3, rx: 1.2 }).ball(0.16, "#8df25e", { y: -0.32, z: 0.86, fein: 0 });
    const a = gruppe(t.netz(), d * 0.32, 0.86, 0.05);
    a.rotation.z = d * 0.45;
    leib.add(a);
    return a;
  });
  return {
    g,
    leib,
    kopf,
    arme,
    freude: 0,
    tick(dt, t, ruhig) {
      const f = this.freude;
      if (ruhig) return;
      leib.position.y = f ? Math.abs(Math.sin(t * 9)) * 0.45 * f : 0;
      leib.rotation.y = f ? Math.sin(t * 4.5) * 0.5 : 0;
      kopf.rotation.z = Math.sin(t * (f ? 9 : 1.7)) * (f ? 0.2 : 0.07);
      augen.scale.y = (t + 1.3) % 4.3 < 0.13 ? 0.1 : 1;
      arme[0].rotation.z = -0.45 - f * 1.9 + Math.sin(t * 2) * 0.05;
      arme[1].rotation.z = 0.45 + f * 1.6;
    },
  };
}

export function baueKind(szene) {
  const g = new THREE.Group(),
    leib = new THREE.Group();
  g.add(leib);
  szene.add(g);
  const k = new Teile(71),
    H = "#f2bd92";
  k.zyl(0.12, 0.14, 0.4, "#3d5d95", { x: -0.15, y: 0.22 })
    .zyl(0.12, 0.14, 0.4, "#3d5d95", { x: 0.15, y: 0.22 })
    .ball(0.16, "#5b3a26", { x: -0.15, y: 0.07, z: 0.07, sz: 1.4, sy: 0.6 })
    .ball(0.16, "#5b3a26", { x: 0.15, y: 0.07, z: 0.07, sz: 1.4, sy: 0.6 });
  k.zyl(0.25, 0.34, 0.6, "#ff9d3b", { y: 0.68, n: 9 })
    .kiste(0.5, 0.42, 0.24, "#3f8f88", { y: 0.72, z: -0.33 })
    .ball(0.34, H, { y: 1.22, sy: 0.95 })
    .ball(0.33, "#7a4526", { y: 1.27, z: -0.08 })
    .ball(0.06, "#e79d74", { y: 1.18, z: 0.34, fein: 0 });
  k.zyl(0.4, 0.44, 0.09, "#ffd23f", { y: 1.42, n: 10 })
    .ball(0.37, "#ffd23f", { y: 1.45, sy: 0.75 })
    .zyl(0.12, 0.12, 0.1, "#59607a", { y: 1.58, z: 0.33, rx: 1.4 });
  k.ball(0.05, "#2a1c3f", { x: -0.13, y: 1.25, z: 0.31, fein: 0 })
    .ball(0.05, "#2a1c3f", { x: 0.13, y: 1.25, z: 0.31, fein: 0 })
    .kiste(0.14, 0.03, 0.04, "#a8543c", { y: 1.09, z: 0.32 });
  leib.add(k.netz());
  leib.add(new Teile(72).ball(0.09, "#fffbd0", { y: 1.59, z: 0.4 }).netz({ leucht: true }));
  const s = schein("#fff0a8", 1.3, 0.55);
  s.position.set(0, 1.59, 0.5);
  leib.add(s);
  const arme = [-1, 1].map((d) => {
    const a = gruppe(new Teile(73).zyl(0.085, 0.1, 0.42, "#ff9d3b", { y: -0.19 }).ball(0.1, H, { y: -0.43 }).netz(), d * 0.3, 0.88, 0);
    a.rotation.z = d * 0.3;
    leib.add(a);
    return a;
  });
  return {
    g,
    leib,
    freude: 0,
    tick(dt, t, ruhig) {
      const f = this.freude;
      if (ruhig) {
        arme[1].rotation.z = 0.3 + f * 2.3;
        return;
      }
      leib.position.y = Math.abs(Math.sin(t * 8)) * 0.4 * f;
      arme[0].rotation.z = -0.3 - 2.3 * f;
      arme[1].rotation.z = 0.3 + 2.3 * f + Math.sin(t * 6) * 0.25 * f;
    },
  };
}

/** Drei kleine Kobolde am Kessel und auf dem Schatz gucken zu und jubeln mit */
export function baueBande(szene) {
  const klein = (x, y, z, s, dreh, muetze, wams, i) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(s);
    g.rotation.y = dreh;
    szene.add(g);
    const H = i % 2 ? "#a4d85e" : "#7cc65a";
    const t = new Teile(80 + i)
      .zyl(0.24, 0.38, 0.55, wams, { y: 0.4, n: 7 })
      .ball(0.15, "#5b2b1c", { x: -0.17, y: 0.08, z: 0.08, sz: 1.4, sy: 0.6 })
      .ball(0.15, "#5b2b1c", { x: 0.17, y: 0.08, z: 0.08, sz: 1.4, sy: 0.6 })
      .ball(0.4, H, { y: 1, sy: 0.9 })
      .kegel(0.14, 0.55, H, { x: 0.54, y: 1.06, rz: -1.3, sz: 0.5 })
      .kegel(0.14, 0.55, H, { x: -0.54, y: 1.06, rz: 1.3, sz: 0.5 })
      .kegel(0.1, 0.26, "#6fb344", { y: 0.96, z: 0.42, rx: 1.75 })
      .kiste(0.3, 0.07, 0.06, "#4b1f35", { y: 0.82, z: 0.34 })
      .ball(0.11, "#fff6b8", { x: -0.16, y: 1.1, z: 0.31 })
      .ball(0.11, "#fff6b8", { x: 0.16, y: 1.1, z: 0.31 })
      .ball(0.05, "#2a1c3f", { x: -0.15, y: 1.09, z: 0.41, fein: 0 })
      .ball(0.05, "#2a1c3f", { x: 0.15, y: 1.09, z: 0.41, fein: 0 })
      .zyl(0.38, 0.42, 0.09, "#ffcf5c", { y: 1.24, n: 8 })
      .kegel(0.35, 0.6, muetze, { y: 1.56, z: -0.04, n: 7, rx: -0.12 });
    const leib = t.netz();
    g.add(leib);
    const arme = [-1, 1].map((d) => {
      const a = gruppe(new Teile(90).zyl(0.07, 0.09, 0.4, wams, { y: -0.18 }).ball(0.1, H, { y: -0.42 }).netz(), d * 0.28, 0.62, 0.03);
      g.add(a);
      return a;
    });
    return {
      freude: 0,
      tick(dt, z, ruhig) {
        const f = this.freude;
        if (ruhig) return;
        g.position.y = y + (f ? Math.abs(Math.sin(z * 8 + i * 1.7)) * 0.4 : 0);
        leib.rotation.z = Math.sin(z * (1.4 + i * 0.3) + i) * 0.05;
        arme[0].rotation.z = -0.4 - f * 2.1 + Math.sin(z * 2 + i) * 0.1;
        arme[1].rotation.z = 0.4 + f * 2.1 + Math.sin(z * 2.3 + i) * 0.1;
      },
    };
  };
  return [
    klein(4.1, 0.1, -7.1, 0.88, 0.1, "#ef4f6b", "#3f8f88", 0),
    klein(6.2, 0.1, -7.6, 0.8, -0.35, "#58b7e6", "#d9792f", 1),
    klein(10.7, 0.72, -5.9, 0.78, -0.75, "#7fe39a", "#7c3fc4", 2),
  ];
}
