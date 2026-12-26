// Das Blatt als biegsames Netz: 4096 Dreiecke, jedes gehört zu einem Stück (Bitmuster der Falze).
// Lagen liegen übereinander, beim Falten rollt der Teil um.
import * as THREE from "three";
import { N, VIERTEL, abstand, flach, spiegle } from "./regeln.js";
import { LOCH, baueSeiten, lagenschatten } from "./zeichnung.js";

const HELL = 0.28,
  DICKE = 0.03,
  UNTEN = 0.03,
  FEIN = 4; // Viertel eines Kästchens, sonst wird der Bogen am Knick eckig
const sanft = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
/** Kästchenkoordinaten → Welt */
export const welt = ([x, y], h = 0) => [x - 4.5, h, 4.5 - y];

/** Dreiecke des flachen Blattes: Quadrate der Seite 1/fein, je vier Stücke um ihre Mitte. Alle Falze laufen genau an ihren Kanten */
function teile(fein) {
  const aus = [],
    e = 1 / fein;
  for (let j = 0; j < N * fein; j++)
    for (let i = 0; i < N * fein; i++) {
      const x = 0.5 + i * e,
        y = 0.5 + j * e,
        m = [x + e / 2, y + e / 2],
        k = [
          [x, y],
          [x + e, y],
          [x + e, y + e],
          [x, y + e],
        ];
      for (let q = 0; q < 4; q++) {
        const ecken = [k[q], k[(q + 1) % 4], m],
          mitte = [0, 1].map((d) => (ecken[0][d] + ecken[1][d] + ecken[2][d]) / 3),
          zelle = [Math.floor(mitte[0] + 0.5), Math.floor(mitte[1] + 0.5)],
          dx = mitte[0] - zelle[0],
          dy = mitte[1] - zelle[1],
          viertel = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0;
        aus.push({ ecken, nr: ((zelle[1] - 1) * N + zelle[0] - 1) * VIERTEL.length + viertel });
      }
    }
  return aus;
}

/**
 * Viertel, auf die man durch ein Loch in einer höheren Lage schaut: [{ t (Teil des Packens), oben (Seite: 0 vorn, 1 hinten) }].
 * Dort ist es dunkel. Sonst sähe man durch ein Probeloch, ob ein Klecks darunterliegt, und müsste nicht zählen
 */
function dunkel(pack, loecher) {
  if (!loecher.size || !pack.falze.length) return [];
  const plaetze = new Map(),
    aus = [];
  for (const t of pack.teile) {
    const k = t.p.map((z) => Math.round(z * 3)).join();
    plaetze.set(k, [...(plaetze.get(k) ?? []), t]);
  }
  for (const l of plaetze.values()) {
    l.sort((a, b) => pack.stapel.indexOf(b.bits) - pack.stapel.indexOf(a.bits));
    const zu = l.findIndex((t) => !loecher.has(t.i));
    if (zu > 0) aus.push({ t: l[zu], oben: ungerade(l[zu].bits) });
  }
  return aus;
}
const ungerade = (bits) => [1, 2, 4].filter((x) => bits & x).length % 2;

export function bauePapier() {
  const gruppe = new THREE.Group(),
    seiten = baueSeiten(),
    textur = (c) => {
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      return t;
    };
  const tv = textur(seiten.vorn),
    th = textur(seiten.hinten),
    licht = [textur(seiten.papier), textur(seiten.tinte)];
  const dreiecke = teile(FEIN),
    grob = teile(1);
  const anz = dreiecke.length * 3,
    ort = new Float32Array(anz * 3),
    normal = new Float32Array(anz * 3),
    uv = new Float32Array(anz * 2),
    geo = new THREE.BufferGeometry();
  dreiecke.forEach((d, i) => d.ecken.forEach((p, k) => uv.set([(p[0] - 0.5) / N, (p[1] - 0.5) / N], (i * 3 + k) * 2)));
  geo.setAttribute("position", new THREE.BufferAttribute(ort, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute("normal", new THREE.BufferAttribute(normal, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 14);
  const stoff = (map, side) =>
    new THREE.MeshStandardMaterial({
      map,
      side,
      roughness: 0.92,
      alphaTest: 0.5,
      alphaToCoverage: true,
      emissive: 0xfff0d4,
      emissiveMap: map,
      emissiveIntensity: HELL,
    });
  const mv = stoff(tv, THREE.FrontSide),
    mh = stoff(th, THREE.BackSide);
  // Je Viertel eines Kästchens ab welchem Teil der Bewegung es dunkel ist (0 = nie): Rot für vorn, Grün für hinten
  const maske = new THREE.DataTexture(new Uint8Array(4 * N * N * 4), 4 * N, N),
    zeit = { value: 1 };
  [mv, mh].forEach((m, i) => {
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { maske: { value: maske }, zeit });
      s.fragmentShader = `uniform sampler2D maske;\nuniform float zeit;\n${s.fragmentShader}`.replace(
        "#include <dithering_fragment>",
        `#include <dithering_fragment>
        vec2 platz = min(vMapUv * ${N}.0, ${N}.0 - 1e-4), rest = fract(platz) - 0.5;
        float viertel = abs(rest.x) > abs(rest.y) ? (rest.x > 0.0 ? 1.0 : 3.0) : (rest.y > 0.0 ? 2.0 : 0.0),
          ab = texelFetch(maske, ivec2(int(floor(platz.x)) * 4 + int(viertel), int(floor(platz.y))), 0).${"rg"[i]};
        if (ab > 0.0 && zeit >= ab - 0.004)
          gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(vec3(0.63, 0.53, 0.4), vec3(0.42, 0.34, 0.22), smoothstep(0.1, ${LOCH}, length(rest))),
            1.0 - smoothstep(${LOCH + 0.03}, ${LOCH + 0.06}, length(rest)));`,
      );
    };
    m.customProgramCacheKey = () => `papier${i}`;
  });
  mv.shadowSide = mh.shadowSide = THREE.DoubleSide;
  for (const m of [mv, mh]) {
    const netz = new THREE.Mesh(geo, m);
    netz.castShadow = m === mv;
    netz.receiveShadow = true;
    gruppe.add(netz);
  }
  // Leuchttisch: dasselbe Netz noch einmal, ein Stück zur Kamera gerückt. So scheint jede Lage durch die darüber und wandert beim Falten mit
  const durch = licht.map((map, i) => {
    const m = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace(
        "#include <project_vertex>",
        `#include <project_vertex>
        vec4 davor = projectionMatrix * (mvPosition + vec4(0.0, 0.0, 0.2, 0.0));
        gl_Position.z = davor.z / davor.w * gl_Position.w;`,
      );
    };
    const netz = new THREE.Mesh(geo, m);
    netz.renderOrder = 1 + i;
    netz.visible = false;
    gruppe.add(netz);
    return netz;
  });
  let hell = false;
  // Schatten zwischen den Lagen
  const schatten = Array.from({ length: 4 }, () => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(N + 2, N + 2),
      new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false }),
    );
    m.rotation.x = -Math.PI / 2;
    m.visible = false;
    gruppe.add(m);
    return m;
  });
  let jetzt = flach(),
    loecher = new Set();
  /** liste: [{ t, oben, ab }], ab = Teil der Bewegung, von dem an es dort dunkel ist */
  function maleDunkel(liste) {
    const d = maske.image.data.fill(0);
    for (const { t, oben, ab = 0 } of hell ? [] : liste) {
      const o = (t.i * 4 + t.q) * 4 + oben;
      d[o] = Math.min(d[o] || 255, Math.max(2, Math.ceil(ab * 255)));
    }
    maske.needsUpdate = true;
  }

  const bitsVon = (pack, d) => pack.teile[d.nr].bits;
  /** Platz eines Punktes im Packen, wenn sein Stück so oft umgeklappt wurde */
  const lege = (pack, bits, p) => pack.falze.reduce((q, f, i) => (bits & (1 << i) ? spiegle(f, q) : q), p);
  const hoehe = (pack, bits) => UNTEN + pack.stapel.indexOf(bits) * DICKE;

  function maleSchatten(pack, nur = () => true, staerke = 1) {
    schatten.forEach((m, l) => {
      const bits = pack.stapel[l];
      m.visible = bits !== undefined && nur(bits);
      if (!m.visible) return;
      const k = pack.falze.map((f) => f.art + f.c).join() + "|" + l;
      if (m.userData.k !== k) {
        m.material.map?.dispose();
        m.material.map = textur(
          lagenschatten(
            grob.filter((d) => bitsVon(pack, d) === bits).map((d) => d.ecken.map((p) => lege(pack, bits, p))),
            l ? 0.42 : 0.6,
            l ? 0.75 : 0.6,
          ),
        );
        m.material.needsUpdate = true;
        m.userData.k = k;
      }
      m.position.y = UNTEN + (l - 0.5) * DICKE;
      m.material.opacity = staerke * (hell ? 0.42 : 1); // auf der hellen Scheibe genügt weniger
    });
  }
  function fertig() {
    geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true;
  }
  /** Blatt in Ruhe */
  function liege(pack) {
    jetzt = pack;
    weg = null;
    dreiecke.forEach((d, i) => {
      const b = bitsVon(pack, d),
        h = hoehe(pack, b),
        n = [1, 2, 4].filter((x) => b & x).length % 2 ? -1 : 1;
      d.ecken.forEach((p, k) => {
        ort.set(welt(lege(pack, b, p), h), (i * 3 + k) * 3);
        normal.set([0, n, 0], (i * 3 + k) * 3);
      });
    });
    maleSchatten(pack);
    maleDunkel(dunkel(pack, loecher));
    zeit.value = 1;
    fertig();
  }
  /**
   * Zwischenbild beim Falten: vor → nach (ein Falz mehr), k von 0 bis 1. Der äußere Rand geht voran, darum rollt sich das Papier.
   * Für das Aufklappen läuft k rückwärts.
   */
  const STUFEN = 64;
  let weg = null; // je Eckpunkt: Abstand zum Knick und Lage, einmal je Bewegung berechnet
  function bereite(vor, nach) {
    const f = nach.falze.at(-1),
      bit = 1 << vor.falze.length,
      gerade = f.art === "s" || f.art === "w" ? 1 : Math.SQRT2,
      unten = nach.stapel.filter((b) => !(b & bit)),
      oben = nach.stapel.filter((b) => b & bit),
      stufe = (l, plus) => Math.max(...l.map((b) => vor.stapel.indexOf(b & ~bit) + plus)) * DICKE;
    const s = new Float32Array(anz),
      dick = new Float32Array(anz),
      H = UNTEN + (stufe(unten, 1) + stufe(oben, 0)) / 2;
    let L = 0;
    dreiecke.forEach((d, i) => {
      const b = bitsVon(nach, d),
        a = b & ~bit,
        um = [1, 2, 4].filter((x) => a & x).length % 2 ? -1 : 1,
        h = hoehe(vor, a);
      d.ecken.forEach((p, j) => {
        const q = lege(vor, a, p),
          k = i * 3 + j;
        ort.set(welt(q, h), k * 3);
        normal.set([0, um, 0], k * 3);
        s[k] = b & bit ? abstand(f, q) * gerade : -1;
        dick[k] = h - H;
        L = Math.max(L, s[k]);
      });
    });
    const n = (f.art === "s" ? [1, 0] : f.art === "w" ? [0, 1] : f.art === "d" ? [-Math.SQRT1_2, Math.SQRT1_2] : [Math.SQRT1_2, Math.SQRT1_2]).map(
      (z) => z * f.klappt,
    );
    weg = { vor, nach, s, dick, H, L, n, start: ort.slice(), um: normal.slice() };
    maleSchatten(nach, (b) => unten.includes(b));
    // Neues Dunkel unter dem umgeklappten Teil erscheint erst, wenn das Loch dort landet
    maleDunkel([
      ...dunkel(vor, loecher),
      ...dunkel(nach, loecher).map((d) => ({ ...d, ab: d.t.bits & bit ? 0 : (1.75 - (0.75 * abstand(f, d.t.p) * gerade) / L) / 1.75 - 0.05 })),
    ]);
  }
  function rolle(vor, nach, k) {
    if (weg?.vor !== vor || weg.nach !== nach) bereite(vor, nach);
    const { s, dick, H, L, n, start, um } = weg,
      winkel = [],
      u = [0],
      h = [0];
    for (let i = 0; i <= STUFEN; i++) {
      winkel.push(Math.PI * sanft(k * 1.75 - 0.75 * (1 - i / STUFEN)));
      if (i) {
        const w = (winkel[i] + winkel[i - 1]) / 2,
          ds = L / STUFEN;
        u.push(u[i - 1] + Math.cos(w) * ds);
        h.push(h[i - 1] + Math.sin(w) * ds);
      }
    }
    for (let i = 0; i < anz; i++) {
      if (s[i] < 0) continue;
      const t = Math.min(STUFEN, (s[i] / L) * STUFEN),
        t0 = Math.min(STUFEN - 1, Math.floor(t)),
        r = t - t0,
        mi = (l) => l[t0] + (l[t0 + 1] - l[t0]) * r,
        w = mi(winkel),
        fest = Math.min(1, s[i] / 0.2), // am Knick bleibt das Papier zusammen
        U = mi(u) - dick[i] * Math.sin(w) * fest - s[i],
        o = i * 3,
        hh = H + dick[i] + (mi(h) + dick[i] * (Math.cos(w) - 1)) * fest,
        v = um[o + 1];
      ort[o] = start[o] + n[0] * U;
      ort[o + 1] = hh;
      ort[o + 2] = start[o + 2] - n[1] * U;
      normal[o] = -Math.sin(w) * n[0] * v;
      normal[o + 1] = Math.cos(w) * v;
      normal[o + 2] = Math.sin(w) * n[1] * v;
    }
    zeit.value = k;
    fertig();
  }
  return {
    gruppe,
    liege,
    rolle,
    /** Oberkante des Stapels */
    oben: () => UNTEN + jetzt.stapel.length * DICKE,
    /** Stücke des Packens als Dreiecke in Kästchenkoordinaten (für die Falzwahl) */
    stuecke: (pack) => {
      const da = new Set(),
        aus = [];
      for (const d of grob) {
        const b = bitsVon(pack, d),
          ecken = d.ecken.map((p) => lege(pack, b, p)),
          mitte = [0, 1].map((k) => (ecken[0][k] + ecken[1][k] + ecken[2][k]) / 3),
          s = mitte.map((z) => z.toFixed(2)).join();
        if (!da.has(s)) (da.add(s), aus.push({ ecken, mitte }));
      }
      return aus;
    },
    /** Knicklinien auf dem offenen Blatt, je Falz: [[a, b]] in Kästchenkoordinaten */
    knicke(pack) {
      return pack.falze.map((f, i) => {
        const bit = 1 << i,
          kanten = new Map();
        for (const d of grob)
          for (let k = 0; k < 3; k++) {
            const a = d.ecken[k],
              b = d.ecken[(k + 1) % 3],
              s = [a, b]
                .map((p) => p.map((z) => z.toFixed(2)).join())
                .sort()
                .join("/");
            if (!kanten.has(s)) kanten.set(s, { a, b, bits: bitsVon(pack, d) });
            else
              kanten.get(s).falz =
                ((kanten.get(s).bits ^ bitsVon(pack, d)) & bit) !== 0 && ((kanten.get(s).bits ^ bitsVon(pack, d)) & (bit - 1)) === 0;
          }
        return [...kanten.values()].filter((k) => k.falz).map((k) => [k.a, k.b]);
      });
    },
    male(o) {
      seiten.male(o);
      loecher = o.loecher;
      hell = !!o.licht;
      tv.needsUpdate = th.needsUpdate = true;
      if (hell) licht.forEach((t) => (t.needsUpdate = true));
    },
    /** Wie stark die Lagen durchscheinen, 0 bis 1 */
    durchlicht: (k) =>
      durch.forEach((n, i) => {
        n.visible = k > 0;
        n.material.opacity = k * [1, 0.72][i];
      }),
    /** Licht von hinten, 0 bis 1 */
    leuchte: (k) => (mv.emissiveIntensity = mh.emissiveIntensity = HELL + 0.35 * k),
    schattenAn: (an) => schatten.forEach((m) => (m.visible = an && m.visible)),
  };
}
