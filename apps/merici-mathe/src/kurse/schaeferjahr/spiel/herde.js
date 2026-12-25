// Eine Herde als wenige Instanz-Netze: viele Tiere, sechs Zeichenaufrufe. Jedes Tier läuft selbst zu seinem Ziel, frisst, blinzelt, springt.
import * as THREE from "three";
import { stoff } from "../../spielwerk/bau.js";

const TEILE = ["rumpf", "nackt", "kopf", "augen", "beinA", "beinB"], M = () => new THREE.Matrix4();
const WEICH = (a, b, k) => a + (b - a) * k;
const zum = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

export function baueHerde(szene, teile, { max = 64, gross = 1.3, toene = [[1, 1, 1]] } = {}) {
  const netze = {}, tiere = [], welt = M(), t = M(), o = new THREE.Object3D(), f = new THREE.Color();
  for (const n of TEILE) {
    const q = (netze[n] = new THREE.InstancedMesh(teile[n], stoff, max));
    q.castShadow = q.receiveShadow = true;
    q.frustumCulled = false;
    q.count = 0;
    szene.add(q);
  }
  const lege = (n, i, x, y, z, rx, sx, sy, sz) => {
    o.position.set(x, y, z);
    o.rotation.set(rx, 0, 0);
    o.scale.set(sx, sy, sz);
    o.updateMatrix();
    netze[n].setMatrixAt(i, t.multiplyMatrices(welt, o.matrix));
  };
  const h = {
    tiere,
    /** neues Tier bei (x|z) */
    dazu(x, z, dreh = 0) {
      const q = {
        x, z, y: 0, dreh, zx: x, zz: z, blick: null, tempo: 2.6, gang: Math.random() * 6, nick: 0, frisst: false, wolle: 1, da: 1, soll: 1,
          sprung: null, warte: 0,
        takt: Math.random() * 9, ton: toene[Math.floor(Math.random() * toene.length)],
      };
      tiere.push(q);
      return q;
    },
    leere() {
      tiere.length = 0;
    },
    geh(q, x, z, tempo = 2.6) {
      Object.assign(q, { zx: x, zz: z, tempo });
    },
    /** Sprünge zu (x|z): hoch, `n` Sätze in `dauer` Sekunden, danach `fertig` */
    springe(q, x, z, { n = 1, dauer = 0.6, hoch = 0.9, warte = 0, fertig } = {}) {
      q.sprung = { ax: q.x, az: q.z, x, z, n, dauer, hoch, t: -warte, fertig };
    },
    bild(dt, zeit) {
      for (let i = tiere.length - 1; i >= 0; i--) {
        const q = tiere[i];
        if (q.warte > 0) {
          q.warte -= dt;
          continue;
        }
        q.da = q.da < q.soll ? Math.min(q.soll, q.da + dt * 5) : Math.max(q.soll, q.da - dt * 4);
        if (q.soll === 0 && q.da <= 0) tiere.splice(i, 1);
      }
      const n = Math.min(max, tiere.length);
      for (let i = 0; i < n; i++) {
        const q = tiere[i];
        let laeuft = 0;
        const s = q.sprung;
        if (s) {
          s.t += dt;
          const k = Math.min(1, Math.max(0, s.t / s.dauer)), a = (k * s.n) % 1;
          q.x = WEICH(s.ax, s.x, k);
          q.z = WEICH(s.az, s.z, k);
          q.y = k > 0 && k < 1 ? s.hoch * 4 * a * (1 - a) : 0;
          if (s.t >= 0 && Math.hypot(s.x - s.ax, s.z - s.az) > 0.1) q.dreh = zum(q.dreh, Math.atan2(s.x - s.ax, s.z - s.az), Math.min(1, dt * 14));
          laeuft = s.t >= 0 ? 1 : 0;
          if (k === 1) {
            q.sprung = null;
            q.zx = q.x;
            q.zz = q.z;
            s.fertig?.(q);
          }
        } else if (q.warte <= 0) {
          const dx = q.zx - q.x, dz = q.zz - q.z, d = Math.hypot(dx, dz);
          if (d > 0.04) {
            const v = Math.min(d, q.tempo * (d > 3 ? 1.7 : 1) * dt);
            q.x += (dx / d) * v;
            q.z += (dz / d) * v;
            q.dreh = zum(q.dreh, Math.atan2(dx, dz), Math.min(1, dt * 9));
            laeuft = 1;
          } else if (q.blick !== null) q.dreh = zum(q.dreh, q.blick, Math.min(1, dt * 4));
        }
        if (laeuft) q.gang += dt * 15;
        const ruhe = zeit + q.takt, schritt = laeuft && !s ? Math.sin(q.gang) : 0;
        // Kopf: beim Fressen unten mit Kaubewegung, sonst ab und zu ein Bissen
        const bissen = q.frisst ? 1 : !laeuft && Math.sin(ruhe * 0.55) > 0.55 ? 0.9 : 0;
        q.nick = WEICH(q.nick, bissen * (0.95 + 0.1 * Math.sin(ruhe * 11)), Math.min(1, dt * 7));
        const blinzelt = ruhe % 4.1 < 0.13 ? 0.12 : 1, atem = 1 + 0.018 * Math.sin(ruhe * 2.4), streck = s ? 1 + 0.12 * Math.min(1, q.y) : 1;
        o.position.set(q.x, q.y + Math.abs(schritt) * 0.05, q.z);
        o.rotation.set(s && q.y > 0.02 ? -0.25 * Math.cos((Math.max(0, s.t / s.dauer) * s.n % 1) * Math.PI) : 0, q.dreh, schritt * 0.05, "YXZ");
        const g = gross * q.da;
        o.scale.set(g / Math.sqrt(streck), g * streck, g / Math.sqrt(streck));
        o.updateMatrix();
        welt.copy(o.matrix);
        o.rotation.order = "XYZ";
        const w = Math.max(0.0001, q.wolle);
        lege("rumpf", i, 0, 0.48 * (1 - w), 0, 0, w * atem, w * atem, w * atem);
        lege("nackt", i, 0, 0, 0, 0, 1, atem, 1);
        const [hx, hy, hz] = teile.hals, senk = Math.max(0, q.nick);
        lege("kopf", i, hx, hy - senk * 0.2, hz + senk * 0.05, senk * 0.75 - (s ? 0.25 : 0), 1, 1, 1);
        // Augen gehören zum Kopf: gleiche Lage, nur beim Blinzeln flach
        o.scale.set(1, blinzelt, 1);
        o.position.y += 0.1 * (1 - blinzelt);
        o.updateMatrix();
        netze.augen.setMatrixAt(i, t.multiplyMatrices(welt, o.matrix));
        const sw = s && q.y > 0.05 ? 0.7 : schritt * 0.55;
        lege("beinA", i, 0, teile.huefte, 0, sw, 1, 1, 1);
        lege("beinB", i, 0, teile.huefte, 0, -sw, 1, 1, 1);
        f.setRGB(...q.ton);
        netze.rumpf.setColorAt(i, f);
        netze.kopf.setColorAt(i, f);
      }
      for (const m of TEILE) {
        netze[m].count = n;
        netze[m].instanceMatrix.needsUpdate = true;
        if (netze[m].instanceColor) netze[m].instanceColor.needsUpdate = true;
      }
    },
  };
  return h;
}
