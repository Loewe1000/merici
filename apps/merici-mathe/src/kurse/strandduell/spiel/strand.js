// Kulisse: Sand, Meer, Himmel, Palmen, Netz. Kennt weder Regeln noch Figuren.
import * as THREE from "three";
import { Bau, stoff } from "../../spielwerk/bau.js";
import { leinwand } from "../../spielwerk/welt.js";
import { wuerfel } from "../../spielwerk/zufall.js";

const PI = Math.PI;
const RAUSCH = `
  float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  float r2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
  float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*r2(p); p=p*2.03+vec2(1.7,9.2); a*=.5; } return s; }`,
  ECKEN = "varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }";
export const UFER = -13; // dort beginnt das Wasser
const HORIZONT = -46;
export const TIEFE = { vorn: 1.05, hinten: -3.1 }; // Spielfeld

/** Himmel am späten Nachmittag, Sonne tief links */
export function baueHimmel() {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(130, 60),
    new THREE.ShaderMaterial({
      depthWrite: false,
      vertexShader: ECKEN,
      fragmentShader: `varying vec3 w; ${RAUSCH}
        void main(){ float h=w.y/15.;
          vec3 c=mix(vec3(1.,.74,.48),vec3(1.,.87,.68),smoothstep(0.,.22,h));
          c=mix(c,vec3(.68,.83,.84),smoothstep(.12,.6,h));
          c=mix(c,vec3(.36,.65,.79),smoothstep(.5,1.6,h));
          vec2 s=w.xy-vec2(-13.5,1.9); float d=length(s);
          c=mix(c,vec3(1.,.93,.70),exp(-d*d*.045)*.8);
          c=mix(c,vec3(1.,.98,.88),1.-smoothstep(1.02,1.1,d));
          vec2 q=w.xy*vec2(.075,.34); float f=fbm(q+vec2(3.,1.)); float band=smoothstep(2.,4.5,w.y);
          c=mix(c,vec3(1.,.95,.87),smoothstep(.54,.76,f)*.7*band);
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }`,
    }),
  );
  m.position.set(0, 30, HORIZONT);
  m.renderOrder = -10;
  return m;
}
/** Meer mit Schaumkante, die langsam auf und ab läuft */
export function baueMeer() {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(130, 33.2).translate(0, 16.6, 0),
    new THREE.ShaderMaterial({
      uniforms: { zeit: { value: 0 } },
      transparent: true,
      vertexShader: ECKEN,
      fragmentShader: `varying vec3 w; uniform float zeit; ${RAUSCH}
        void main(){ float t=-w.z-13.; // Abstand vom Ufer
          float kante=.9+sin(zeit*.55)*.55+fbm(vec2(w.x*.23,zeit*.06))*1.9;
          float d=t-kante; if(d<0.) discard;
          vec3 c=mix(vec3(.47,.79,.74),vec3(.15,.55,.62),smoothstep(0.,9.,d));
          c=mix(c,vec3(.13,.45,.58),smoothstep(6.,20.,d));
          c=mix(c,vec3(.80,.78,.64),smoothstep(20.,33.,d)*.55);
          float welle=fbm(vec2(w.x*.16,t*.5-zeit*.35)+fbm(w.xz*.12)*1.2);
          c+=(smoothstep(.52,.62,welle)-smoothstep(.62,.8,welle))*.05*smoothstep(2.,6.,d);
          float sonne=exp(-pow((w.x+13.5*(t+13.)/46.)*.2,2.)); float glitzer=smoothstep(.60,.74,r2(vec2(w.x*.9,t*2.6-zeit*.9)));
          c=mix(c,vec3(1.,.93,.75),glitzer*sonne*.75*smoothstep(4.,20.,d));
          float schaum=1.-smoothstep(.12,.42,d+fbm(w.xz*2.5)*.3);
          float reihe=smoothstep(.76,.9,sin(d*.95-zeit*.75+fbm(vec2(w.x*.14,2.))*6.))*smoothstep(1.,2.4,d)*(1.-smoothstep(6.,11.,d))*smoothstep(.45,.6,fbm(vec2(w.x*.35,d*.4)));
          c=mix(c,vec3(1.,.99,.95),max(schaum*.95,reihe*.7));
          gl_FragColor=vec4(c,smoothstep(0.,.1,d));
          #include <colorspace_fragment>
        }`,
    }),
  );
  m.rotation.x = -PI / 2;
  m.position.set(0, 0.03, UFER);
  return m;
}
export function baueSand() {
  const z = wuerfel(5),
    bild = leinwand(1024, 1024, (g, b) => {
      g.fillStyle = "#fff";
      g.fillRect(0, 0, b, b);
      for (let i = 0; i < 5200; i++) {
        g.fillStyle = z.zahl() < 0.5 ? "rgba(150,105,60,.10)" : "rgba(255,255,255,.5)";
        g.fillRect(z.zahl() * b, z.zahl() * b, 1 + z.zahl() * 2.4, 1 + z.zahl() * 1.6);
      }
      for (let i = 0; i < 90; i++) {
        const x = z.zahl() * b, y = z.zahl() * b, r = 24 + z.zahl() * 60, v = g.createRadialGradient(x, y, 0, x, y, r);
        v.addColorStop(0, z.zahl() < 0.5 ? "rgba(190,140,85,.10)" : "rgba(255,250,235,.30)");
        v.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = v;
        g.fillRect(x - r, y - r, r * 2, r * 2);
      }
    });
  bild.wrapS = bild.wrapT = THREE.RepeatWrapping;
  bild.repeat.set(9, 5);
  const geo = new THREE.PlaneGeometry(130, 60, 130, 60),
    p = geo.attributes.position,
    farbe = new Float32Array(p.count * 3),
    c = new THREE.Color(),
    trocken = new THREE.Color(0xf0cf95),
    nass = new THREE.Color(0xc29a68);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), t = -p.getY(i) - 0, feld = Math.max(Math.abs(x) - 10.5, -t - 4.4, t - 2.2, 0);
    // außerhalb des Felds flache Dünen, am Ufer eben
    const ufer = THREE.MathUtils.smoothstep(t, -11.5, -7);
    p.setZ(i, Math.min(1, feld / 4) * ufer * (0.16 + 0.22 * Math.sin(x * 0.42 + t * 0.6) * Math.cos(t * 0.5 - x * 0.13)) - (feld ? 0
      : 0) - (1 - ufer) * 0.05);
    c.copy(trocken).lerp(nass, 1 - THREE.MathUtils.smoothstep(t, -15.5, -12.2));
    c.toArray(farbe, i * 3);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(farbe, 3));
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: bild, vertexColors: true, roughness: 0.95 }));
  m.rotation.x = -PI / 2;
  m.receiveShadow = true;
  return m;
}

function palme(b, x, z, h, neig, saat) {
  const w = wuerfel(saat), n = 9;
  let alt = [x, -0.1, z];
  for (let i = 1; i <= n; i++) {
    const t = i / n, p = [x + neig * t * t, h * t, z];
    b.stange(alt, p, 0.24 - t * 0.09, i % 2 ? 0xa87a50 : 0x966a44, { r2: 0.27 - t * 0.09, n: 12 });
    alt = p;
  }
  for (let k = 0; k < 9; k++) {
    const a = (k / 9) * PI * 2 + w.zahl() * 0.4, l = 2.3 + w.zahl() * 0.6, hoch = 0.45 + w.zahl() * 0.45, dreiecke = [];
    const auf = (t) => [Math.cos(a) * l * t, hoch * Math.sin(t * PI * 0.62) * 1.5 - t * t * 1.35, Math.sin(a) * l * t],
      quer = [-Math.sin(a), Math.cos(a)], S = 9;
    for (let i = 0; i < S; i++) {
      const [p, q] = [auf(i / S), auf((i + 1) / S)], r = (t) => 0.06 + 0.42 * Math.sin(Math.min(1, t * 1.05) * PI * 0.92) ** 0.8, [r1,
        r2] = [r(i / S), r((i + 1) / S)];
      for (const v of [-1, 1]) {
        const e = [p[0] + quer[0] * r1 * v, p[1] - r1 * 0.55, p[2] + quer[1] * r1 * v], f = [q[0] + quer[0] * r2 * v, q[1] - r2 * 0.55,
          q[2] + quer[1] * r2 * v];
        dreiecke.push([p, q, f], [p, f, e]);
      }
    }
    b.dreiecke(dreiecke, k % 2 ? 0x4f9356 : 0x3d7f4c, { p: alt, rausch: 0.16 });
  }
  for (const [u, v] of [[0.18, 0.1], [-0.15, 0.14], [0.02, -0.2]]) b.kugel(0.16, 0x7a5233, { p: [alt[0] + u, alt[1] - 0.12, z + v], n: 12, m: 8 });
}
/** Alles, was am Rand steht. Direkt hinter dem Feld bleibt es leer */
export function baueRand() {
  const g = new THREE.Group(), b = new Bau(), z = wuerfel(21);
  palme(b, -13.6, -9.2, 7.0, 2.3, 3);
  palme(b, -16.2, -8.0, 5.4, 0.9, 5);
  palme(b, 13.2, -9.6, 6.3, -1.7, 8);
  // Sonnenschirm mit Tuch
  const schirm = (x, t, f1, f2, neig) => {
    b.stange([x, 0, t], [x + neig, 2.5, t], 0.045, 0xf3ead8, { n: 10 });
    const N = 12, sp = [x + neig * 1.05, 2.78, t], R = 1.65;
    for (let i = 0; i < N; i++) {
      const [a, c] = [i, i + 1].map((j) => (j / N) * PI * 2), ring = (w, r, y) => [sp[0] + Math.cos(w) * r - neig * 0.12 * r,
        y + neig * -0.3 * Math.cos(w) * r, sp[2] + Math.sin(w) * r], f = i % 2 ? f1 : f2;
      b.dreiecke([[sp, ring(c, R * 0.55, 2.62), ring(a, R * 0.55, 2.62)], [ring(a, R * 0.55, 2.62), ring(c, R * 0.55, 2.62), ring(c, R, 2.22)],
        [ring(a, R * 0.55, 2.62), ring(c, R, 2.22), ring(a, R, 2.22)]], f);
    }
    b.kugel(0.07, 0xf3ead8, { p: [sp[0], 2.8, t] });
  };
  schirm(-10.2, -6.4, 0xe9e2cd, 0x3f8fa3, 0.35);
  b.kasten(1.0, 0.03, 2.1, 0xe7b85a, { p: [-8.9, 0.12, -5.9], r: [0, 0.35, 0] }).kasten(0.98, 0.034, 0.22, 0xfaf1dc, { p: [-9.13, 0.12, -6.52],
    r: [0, 0.35, 0] });
  schirm(12.3, -6.4, 0xf4ecd9, 0xd9775a, -0.3);
  b.kasten(0.75, 0.5, 0.5, 0x3f8fa3, { p: [11.1, 0.35, -5.9], r: [0, -0.3, 0] }).kasten(0.79, 0.12, 0.54, 0xf6f0e2, { p: [11.1, 0.66, -5.9],
    r: [0, -0.3, 0] });
  // Sandburg
  const burg = (x, t) => {
    const f = 0xdcb277;
    b.kasten(1.15, 0.42, 0.8, f, { p: [x, 0.2, t], rausch: 0.08 });
    for (const [u, v, h] of [[-0.55, 0.36, 0.72], [0.55, 0.36, 0.72], [0, -0.1, 1.1]]) {
      b.rolle(0.19, 0.24, h, f, { p: [x + u, h / 2, t + v], n: 18, rausch: 0.06 }).rolle(0.02, 0.23, 0.26, 0xcf9f63, { p: [x + u, h + 0.12,
        t + v], n: 18 });
    }
    b.stange([x, 1.3, t - 0.1], [x, 1.62, t - 0.1], 0.012, 0xf3ead8, { n: 6 }).dreiecke([[[x, 1.6, t - 0.1], [x + 0.26, 1.53, t - 0.1], [x, 1.45,
      t - 0.1]], [[x, 1.6, t - 0.1], [x, 1.45, t - 0.1], [x + 0.26, 1.53, t - 0.1]]], 0xd8433b);
  };
  burg(9.6, -4.7);
  // Muscheln, Seesterne, Steine, Tang
  for (let i = 0; i < 26; i++) {
    const x = (z.zahl() * 2 - 1) * 16, t = z.zahl() < 0.45 ? 1.9 + z.zahl() * 3.2 : -4.4 - z.zahl() * 6, art = i % 3;
    if (art === 0) b.kugel(0.09 + z.zahl() * 0.05, [0xf7e6d2, 0xefc3a6, 0xfaf3e6][i % 3], { p: [x, 0.06, t], s: [1, 0.5, 0.85], n: 12, m: 8 });
    else if (art === 1) b.brocken(0.12 + z.zahl() * 0.12, 0xa99c8a, { p: [x, 0.04, t], s: [1, 0.6, 1] });
    else for (let k = 0; k < 5; k++) { const w = (k / 5) * PI * 2 + i; b.kugel(0.075, 0xe58a54, { p: [x + Math.cos(w) * 0.09, 0.05,
      t + Math.sin(w) * 0.09], s: [1.5, 0.45, 0.6], r: [0, -w, 0], n: 10, m: 6 }); }
  }
  // Strandgras in den Ecken
  for (const [x, t, n] of [[-12.6, 2.6, 26], [12.4, 2.4, 24], [-15.5, -3.2, 22], [16, -3.6, 22]])
    for (let i = 0; i < n; i++) {
      const u = x + (z.zahl() - 0.5) * 2.2, v = t + (z.zahl() - 0.5) * 1.2, h = 0.5 + z.zahl() * 0.6, k = (z.zahl() - 0.5) * 0.7, s = 0.035;
      const D = [[u - s, 0, v], [u + s, 0, v], [u + k * 0.4, h * 0.6, v], [u + k, h, v]];
      b.dreiecke([[D[0], D[1], D[2]], [D[0], D[2], D[1]], [D[2], D[3], D[1]], [D[2], D[1], D[3]]], i % 2 ? 0x8fa253 : 0x748b45);
    }
  const netz = b.netz({ beidseitig: true });
  g.add(netz);
  // Landzunge und Segelboot in der Ferne
  const fern = new Bau();
  for (const [x, r, h] of [[23, 9, 2.3], [33, 9, 3.6], [16.5, 5, 1.0]]) fern.kugel(1, 0x7fa39c, { p: [x, -0.2, HORIZONT + 1], s: [r, h, 0.8],
    n: 30, m: 16, oben: 0x9ab59c });
  g.add(fern.netz({ schatten: false, empfang: false }));
  const boot = new Bau()
    .kugel(1, 0xf6efe0, { p: [0, 0.1, 0], s: [1.1, 0.3, 0.35], n: 20, m: 10 })
    .stange([0, 0.2, 0], [0, 2.8, 0], 0.04, 0x8a6a4a)
    .dreiecke([[[0.08, 0.5, 0], [1.1, 0.5, 0], [0.08, 2.7, 0]], [[-0.08, 0.55, 0], [-0.08, 2.4, 0], [-0.8, 0.55, 0]]], 0xfffaf0)
    .netz({ schatten: false, empfang: false, beidseitig: true });
  boot.position.set(7.5, 0.1, -38);
  const v = new Bau();
  // Vorn, nur hochkant zu sehen: Surfbrett, Eimer und Schaufel, Badelatschen
  v.kugel(1, 0xf3ead8, { p: [4.3, 0.12, 8.2], s: [2.5, 0.1, 0.52], r: [0, 0.22, 0], n: 36, m: 14 }).kugel(1, 0x3f8fa3, { p: [4.3, 0.17, 8.2],
    s: [2.3, 0.085, 0.13], r: [0, 0.22, 0], n: 30, m: 12 });
  v.rolle(0.42, 0.3, 0.62, 0xd9775a, { p: [-4.9, 0.31, 7.6], n: 26 }).rolle(0.36, 0.36, 0.03, 0xdcb277, { p: [-4.9, 0.6, 7.6], n: 24 })
    .ring(0.42, 0.03, 0xf3ead8, { p: [-4.9, 0.62, 7.6], r: [PI / 2, 0, 0], n: 28 });
  v.stange([-3.8, 0.1, 7.9], [-3.0, 0.1, 8.3], 0.045, 0xe7b85a, { n: 10 }).kugel(0.26, 0xe7b85a, { p: [-2.8, 0.1, 8.4], s: [1.2, 0.25, 0.85],
    r: [0, -0.45, 0], n: 18, m: 10 });
  for (const [x, t, w] of [[-0.4, 9.2, 0.3], [0.35, 9.0, 0.12]])
    v.kugel(0.34, 0x3f8fa3, { p: [x, 0.08, t], s: [0.48, 0.16, 1], r: [0, w, 0], n: 20, m: 10 }).ring(0.13, 0.025, 0xf3ead8, { p: [x, 0.13,
      t - 0.08], r: [0.25, w, 0], bogen: PI, n: 14 });
  const vorn = v.netz();
  g.add(vorn);
  g.add(boot);
  g.userData = { boot, vorn };
  return g;
}

/** Netz genau über x = 0, Oberkante in Höhe h verstellbar, gibt beim Treffer nach */
export function baueNetz() {
  const g = new THREE.Group(),
    L = TIEFE.vorn - TIEFE.hinten + 0.5,
    M = (TIEFE.vorn + TIEFE.hinten) / 2,
    enden = [M - L / 2, M + L / 2],
    pf = new Bau();
  for (const z of enden) {
    pf.rolle(0.06, 0.07, 3.5, 0xf2e7d0, { p: [0, 1.7, z], n: 16 }).kugel(0.085, 0xf2e7d0, { p: [0, 3.46, z], s: [1, 0.55, 1], n: 16, m: 8 });
    pf.rolle(0.16, 0.24, 0.1, 0xd9b178, { p: [0, 0.03, z], n: 18 });
  }
  g.add(pf.netz());
  const oben = new THREE.Group();
  g.add(oben);
  const maschen = leinwand(1024, 256, (c, b, h) => {
    c.clearRect(0, 0, b, h);
    c.strokeStyle = "#31465c";
    c.lineWidth = 5;
    const S = b / 32;
    for (let i = 0; i <= 32; i++) (c.beginPath(), c.moveTo(i * S, 0), c.lineTo(i * S, h), c.stroke());
    for (let i = 0; i <= 8; i++) (c.beginPath(), c.moveTo(0, i * S), c.lineTo(b, i * S), c.stroke());
  });
  const HOCH = 1,
    tuch = new THREE.PlaneGeometry(L, HOCH, 44, 10).rotateY(-PI / 2),
    ruhe = tuch.attributes.position.array.slice(),
    stoffNetz = new THREE.MeshBasicMaterial({ map: maschen, transparent: true, side: THREE.DoubleSide, depthWrite: false }),
    flaeche = new THREE.Mesh(tuch, stoffNetz);
  flaeche.position.set(0, -HOCH / 2, M);
  oben.add(flaeche);
  oben.add(
    new Bau()
      .kasten(0.05, 0.09, L, 0xfdf8ea, { p: [0, -0.045, M] })
      .kasten(0.035, 0.05, L, 0xfdf8ea, { p: [0, -HOCH, M] })
      .kasten(0.06, 0.1, 0.16, 0xd8433b, { p: [0, -0.045, 0] }) // hier fliegt der Ball darüber
      .netz(),
  );
  return {
    g,
    enden,
    stelle: (h) => (oben.position.y = h),
    hoehe: () => oben.position.y,
    /** Beule bei Höhe y, stark = Auslenkung nach +x */
    beule(y, stark) {
      const p = tuch.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const dy = ruhe[i * 3 + 1] - HOCH / 2 + oben.position.y - y, dz = ruhe[i * 3 + 2] + M;
        p.setX(i, stark * Math.exp(-(dy * dy * 5 + dz * dz * 1.6)) * (1 - Math.max(0, ruhe[i * 3 + 1] * 1.6) ** 4));
      }
      p.needsUpdate = true;
    },
  };
}
export { stoff };
