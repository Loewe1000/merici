// Kulisse: Wasser, beide Inseln, Bewuchs und Kram je Bildschirmform, kleine Tiere, Flammen, Möwen.
import * as THREE from "three";
import { Bau, wuerfel } from "../../spielwerk/bau.js";
import { leinwand } from "../../spielwerk/welt.js";
import * as M from "./modelle.js";

const PI = Math.PI;

function wasser() {
  const tex = leinwand(512, 512, (c, b) => {
    c.fillStyle = "#000";
    c.fillRect(0, 0, b, b);
    c.lineCap = "round";
    c.strokeStyle = "#fff";
    for (let i = 0; i < 26; i++) {
      const x = wuerfel(b),
        y = wuerfel(b),
        l = wuerfel(150, 40),
        k = wuerfel(44, -44),
        k2 = wuerfel(44, -44),
        w = wuerfel(5.5, 1.5);
      for (const dx of [-b, 0, b])
        for (const dy of [-b, 0, b])
          for (let q = 0; q < 14; q++) {
            // Strich, der zu den Enden dünn wird
            const P = (t) => [x + dx + l * (t - 0.5), y + dy + k * 4 * t * (1 - t) + k2 * t * t];
            c.lineWidth = w * Math.sin((PI * (q + 0.5)) / 14) + 0.3;
            c.beginPath();
            c.moveTo(...P(q / 14));
            c.lineTo(...P((q + 1) / 14));
            c.stroke();
          }
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  const m = new THREE.MeshLambertMaterial({ color: "#ffffff" }),
    u = { zeit: { value: 0 }, uS: { value: tex } };
  m.striche = tex; // damit das Aufräumen die Textur findet
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float nah; varying float vN; varying vec3 vW;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvN=nah; vW=(modelMatrix*vec4(position,1.)).xyz;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vN; varying vec3 vW; uniform float zeit; uniform sampler2D uS;")
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        vec2 p=vW.xz; vec2 q=p+vec2(sin(p.y*.8+zeit*.6),sin(p.x*.7+zeit*.5))*.16;
        float gross=.5+.25*sin(p.x*.33+1.+zeit*.07)+.25*sin(p.y*.5+p.x*.16-zeit*.09);
        vec3 c=mix(vec3(.012,.215,.36),vec3(.022,.36,.47),gross);
        float a=texture2D(uS,q*vec2(.082,.12)+vec2(zeit*.006,0.)).r, b=texture2D(uS,q.yx*vec2(.13,.1)+vec2(.3,zeit*.008)).r;
        c=mix(c,vec3(.05,.52,.62),texture2D(uS,q*vec2(.05,.07)+.4).r*.6);
        c=mix(c,vec3(.10,.62,.60),smoothstep(.02,.95,vN)*.85);
        c=mix(c,vec3(.66,.93,.96),(a*.42+b*.13)*(1.-vN*.5));
        float w1=texture2D(uS,p*vec2(.31,.37)+vec2(zeit*.013,zeit*.009)).r, w2=texture2D(uS,p.yx*vec2(.27,.33)-vec2(zeit*.011,.2)).r;
        c+=vec3(1.,.93,.75)*smoothstep(.45,.95,w1*w2)*.9;
        // hinter dem Zahlenstrahl ist das Wasser ruhig und dunkel
        float rinne=smoothstep(-.5,.45,p.y)*(1.-smoothstep(2.4,3.1,p.y))*(1.-smoothstep(10.6,12.2,abs(p.x)));
        c=mix(c,vec3(.010,.135,.235),rinne*.94);
        diffuseColor.rgb=c;`,
      );
  };
  // Abstand zum Ufer: dort ist das Wasser flach und hell
  const geo = new THREE.PlaneGeometry(110, 90, 220, 180),
    po = geo.attributes.position,
    nah = new Float32Array(po.count);
  for (let i = 0; i < po.count; i++) {
    const x = po.getX(i),
      z = -po.getY(i),
      d = Math.min(M.uferVorn(x) - z, z - M.uferHinten(x));
    nah[i] = Math.exp(-Math.max(0, d) / 0.95);
  }
  geo.setAttribute("nah", new THREE.BufferAttribute(nah, 1));
  const n = new THREE.Mesh(geo, m);
  n.rotation.x = -PI / 2;
  n.receiveShadow = true;
  return { n, zeit: u.zeit };
}

/** Hintere Insel, in allen Formen gleich dicht bewachsen. y = Höhe der Wiese */
function hinten(b, y, palmen, baeume, buesche) {
  for (const [x, z, h, n, d] of palmen) M.palme(b, x, z, y, h, n, d);
  for (const [x, z, g] of baeume) M.baum(b, x, z, y, g);
  for (const [x, z, g] of buesche) M.busch(b, x, z, y, g);
}
function dekoQuer(vorn) {
  const b = new Bau();
  hinten(
    b,
    0.75,
    [
      [-9.6, -7.2, 3.2, 0.7, 2.4],
      [-3.9, -9.3, 3.1, 0.6, 0.5],
      [3.4, -9.1, 3.4, 0.7, 2.7],
      [10.1, -7.6, 3.0, 0.7, 0.4],
      [-7.8, -10.2, 3.4, 0.5, 1],
      [7.4, -10.1, 3.5, 0.5, 2],
    ],
    [
      [-5.6, -10.7, 1.4],
      [-1.6, -11.5, 1.5],
      [1.4, -11.3, 1.3],
      [5.4, -11.5, 1.5],
      [9.6, -10.7, 1.3],
      [-10.2, -10.7, 1.2],
      [-12.5, -12, 1.5],
      [12.4, -12, 1.5],
      [-3.4, -14, 1.8],
      [3.6, -14.2, 1.8],
      [8.6, -14, 1.7],
      [-8.4, -14, 1.7],
      [0, -15.5, 2],
    ],
    [
      [-2.4, -9.2, 0.6],
      [1.2, -9.4, 0.7],
      [4.9, -8.9, 0.5],
      [-8.4, -8.8, 0.6],
      [8.7, -9.1, 0.6],
      [-5.3, -8.4, 0.45],
    ],
  );
  M.huette(b, -6.6, -8.6, 0.8);
  M.truhe(b, 4.75, -7.2, 0.5, -0.4);
  M.fass(b, -5.05, -6.9, 0.42, 1);
  M.fass(b, -5.6, -7.4, 0.45, 1);
  M.kugelberg(b, 5.15, -5.2, 0.33);
  M.fackel(b, 4.65, -5.0, 0.3);
  M.fackel(b, -4.95, -5.3, 0.3);
  // unsere Seite
  M.palme(b, -10.6, 6.4, 0.5, 2.7, -0.4, 0.6);
  M.palme(b, -13.4, 7.6, 0.6, 3, -0.4, 2.6);
  for (const [x, z, g] of [
    [-9.8, 7.9, 0.6],
    [-6.9, 8.9, 0.45],
    [10.4, 9.6, 0.55],
    [12.2, 9.2, 0.7],
    [-11.8, 8.8, 0.7],
    [-14, 9.4, 0.9],
    [14.2, 9.8, 0.9],
  ])
    M.busch(b, x, z, 0.55, g);
  M.kugelberg(b, -5.95, 6.95, 0.45);
  M.fass(b, -8.4, 8.0, 0.6, 0.95);
  M.fass(b, -7.6, 8.5, 0.62, 0.85, true);
  M.kisteKlein(b, 5.5, 7.4, 0.45, 0.75, 0.3);
  M.kisteKlein(b, 5.62, 7.35, 1.2, 0.5, 0.7, "#dba765");
  M.anker(b, -4.6, 8.5, 0.74, 0.8, 0.7);
  M.karteAlt(b, 5.0, 8.6, 0.72, -0.25);
  M.streu(b, 170, -11, 11, 3.9, 9.6, 0.38, M.uferVorn, 1, [
    [-0.2, 8.0, 3.2, 1.6],
    [5.0, 8.6, 0.9, 0.6],
  ]);
  M.pfad(
    b,
    vorn,
    [
      [-4.6, 7.2],
      [-3.2, 8.1],
      [-0.9, 8.25],
      [1.4, 7.9],
      [3.2, 7.8],
      [4.6, 7.25],
    ],
    0.62,
  );
  return b.netz();
}
function dekoHoch() {
  const b = new Bau();
  hinten(
    b,
    0.8,
    [
      [-11.0, -7.0, 4.4, 0.5, 2.6],
      [11.3, -8.2, 4.6, 0.5, 0.4],
      [-10.6, -12.4, 4.8, 0.3, 2.4],
      [5.6, -13.4, 5, 0.8, 2],
      [0.4, -14.5, 4.8, 0.8, 0.3],
      [-11.5, -15, 5, 0.6, 1],
      [10.5, -15, 5, 0.6, 2],
    ],
    [
      [-3.8, -13.5, 1.8],
      [3, -15.8, 2],
      [8.4, -12.2, 1.7],
      [-8.5, -17, 2.1],
      [-2, -19, 2.2],
      [7, -19, 2.2],
      [12, -19, 2.2],
      [-13, -19, 2.2],
      [3, -22, 2.2],
      [-6, -23, 2.4],
      [9, -24, 2.4],
    ],
    [
      [-4.8, -12.6, 0.8],
      [2.2, -12.8, 0.9],
      [6.8, -12.4, 0.8],
      [-1, -12.7, 0.8],
      [9.6, -11.6, 0.8],
      [-9.4, -10.2, 0.8],
    ],
  );
  M.truhe(b, 0.9, -6.1, 0.42, 0.3);
  M.fass(b, -2.6, -5.7, 0.35, 1.3);
  M.fass(b, -1.5, -6.0, 0.38, 1.2);
  M.kugelberg(b, 8.5, -5.7, 0.33);
  M.fackel(b, -9.4, -5.6, 0.3);
  M.palme(b, -11.2, 8.6, 0.6, 3.8, 0.4, 2.8);
  M.palme(b, 11.3, 10.4, 0.7, 3.6, -0.5, 0.4);
  for (const [x, z, g] of [
    [-8.4, 16.6, 0.9],
    [-3, 17, 0.8],
    [4.4, 16.8, 0.9],
    [0.8, 17.4, 0.8],
    [8, 16.9, 0.8],
  ])
    M.busch(b, x, z, 0.7, g);
  M.kugelberg(b, -9.6, 9.0, 0.6);
  M.anker(b, -6.4, 15.6, 0.85, 0.8, 1.4);
  M.fass(b, 6.6, 15.6, 0.8, 1.2);
  M.fass(b, 7.7, 15.8, 0.8, 1.1, true);
  M.streu(b, 260, -11, 11, 3.9, 17, 0.38, M.uferVorn, 1, [
    [0, 8, 4, 2.4],
    [0, 12.3, 9.6, 1.6],
  ]);
  return b.netz();
}
function dekoFlach() {
  const b = new Bau();
  hinten(
    b,
    0.8,
    [
      [-11.0, -7.6, 4, 0.5, 2.6],
      [11.6, -8.2, 4, 0.5, 0.4],
      [-6, -10.5, 4, 0.6, 2.4],
      [6, -10.5, 4, 0.8, 2],
    ],
    [
      [-3, -11.5, 1.7],
      [2.4, -11.8, 1.8],
      [9, -11, 1.6],
      [-9, -12, 1.8],
      [0, -14, 2],
    ],
    [
      [-5.2, -9, 0.8],
      [4.8, -9, 0.8],
      [0.4, -9.4, 0.8],
    ],
  );
  M.palme(b, -12.2, 7, 0.6, 3.6, -0.4, 2.8);
  M.kugelberg(b, -5.2, 8.6, 0.7);
  M.busch(b, -11.6, 9.4, 0.6, 0.8);
  M.streu(b, 120, -12, 5, 3.9, 11, 0.38, M.uferVorn, 1, [
    [-3, 5.6, 8, 1.4],
    [-0.4, 8.6, 2, 1.6],
  ]);
  return b.netz();
}

/** Baut die Kulisse in die Welt. Gibt { form(name) } zurück: quer, hoch oder flach. */
export function baueKulisse(w, efx) {
  const { szene, ruhig } = w,
    see = wasser(),
    ufer = [
      M.uferband(M.uferVorn, 1, -0.6, 3.2, "#4fd3cf", 0.6),
      M.uferband(M.uferHinten, -1, -0.6, 3.0, "#4fd3cf", 0.6),
      M.uferband(M.uferVorn, 1, -0.25, 0.55, "#ffffff", 0.92),
      M.uferband(M.uferHinten, -1, -0.25, 0.55, "#ffffff", 0.92),
    ];
  szene.add(see.n);
  ufer.forEach((b, i) => {
    b.position.y = i < 2 ? 0.012 : 0.03;
    b.renderOrder = i < 2 ? 1 : 2;
    szene.add(b);
  });
  const vorn = M.insel(M.uferVorn, 1);
  vorn.updateMatrixWorld();
  szene.add(vorn, M.insel(M.uferHinten, -1));
  {
    const b = new Bau();
    M.streu(b, 120, -13, 13, -14, -4.7, 0.38, M.uferHinten, -1);
    for (const [x, z, g] of [
      [-10.9, -2.6, 0.7],
      [-10.2, -3.1, 0.45],
      [11.2, -2.7, 0.6],
      [11.9, -3.4, 0.9],
      [-12, 2.1, 0.55],
      [11.6, 2.9, 0.5],
      [-4.5, -4.1, 0.35],
      [3.9, -4.2, 0.3],
      [-11.6, 4.0, 0.45],
    ])
      M.stein(b, x, z, 0.05, g);
    M.leuchtturm(b, -13.4, -6.6);
    szene.add(b.netz());
  }
  const deko = { quer: dekoQuer(vorn), hoch: dekoHoch(), flach: dekoFlach() };
  szene.add(...Object.values(deko));

  const flammen = [
    ["quer", 4.65, 1.72, -5.0, 0.9],
    ["quer", -4.95, 1.72, -5.3, 0.9],
    ["hoch", -9.4, 1.72, -5.6, 1],
  ].map(([form, x, y, z, g]) => {
    const f = M.flamme(g);
    f.position.set(x, y, z);
    deko[form].add(f);
    return f;
  });
  const krabbe = M.krabbe(),
    fisch = M.fisch(),
    moewen = [0, 1].map(() => {
      const m = M.moewe();
      m.scale.setScalar(1.2);
      m.visible = !ruhig;
      szene.add(m);
      return m;
    });
  szene.add(krabbe, fisch);
  fisch.visible = false;
  let sprung = { n: -1 };
  w.jeBild((dt, t) => {
    if (ruhig) return;
    see.zeit.value = t;
    ufer.forEach((b) => (b.material.uniforms.zeit.value = t));
    flammen.forEach((f, i) => {
      const q = Math.sin(t * 13 + i * 2) * 0.12 + Math.sin(t * 21 + i) * 0.08,
        g = f.userData.g;
      f.scale.set(g * (1 - q * 0.5), g * (1 + q), g);
    });
    const p = (t * 0.04) % 1,
      hin = p < 0.5 ? p * 2 : 2 - p * 2,
      halt = Math.min(1, Math.max(0, (hin - 0.1) / 0.8));
    krabbe.position.set(-3.2 + 6.4 * halt, 0.42 + (halt <= 0 || halt >= 1 ? 0 : Math.abs(Math.sin(t * 14)) * 0.04), -5 + Math.sin(halt * 9) * 0.12);
    moewen.forEach((m, i) => {
      const a = t * (0.4 + i * 0.07) + i * 2.2;
      m.position.set([13, -13][i] + Math.cos(a) * 2.6, 4 + i * 0.5, [-1.5, -0.5][i] + Math.sin(a) * 2.4);
      m.rotation.y = -a;
      m.userData.fl.forEach((f, k) => (f.rotation.z = (k ? 1 : -1) * Math.sin(t * 6 + i) * 0.45));
    });
    // alle zehn Sekunden springt ein Fisch
    const n = Math.floor(t / 10);
    if (sprung.n !== n) sprung = { n, x: -8 + ((n * 7.3) % 16), r: n % 2 ? 1 : -1 };
    const q = (t - n * 10 - 5) / 0.9;
    fisch.visible = q > 0 && q < 1;
    if (!fisch.visible) return;
    if (!sprung.da) {
      sprung.da = true;
      efx.ring([sprung.x - sprung.r * 0.8, 0, -2.4], 0.7);
    }
    fisch.position.set(sprung.x + sprung.r * (q - 0.5) * 1.8, Math.sin(q * PI) * 1.2 - 0.1, -2.4);
    fisch.rotation.set(0, sprung.r > 0 ? 0 : PI, (0.5 - q) * 2.2);
  });
  return {
    form(name) {
      for (const [k, d] of Object.entries(deko)) d.visible = k === name;
      krabbe.visible = name !== "flach";
    },
  };
}
