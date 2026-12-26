// Kulisse: Lavasee, Himmel mit Vulkan, Basaltufer, Steine. Kennt weder Regeln noch Figuren.
import * as THREE from "three";
import { Bau, stoff } from "../../spielwerk/bau.js";
import { leinwand } from "../../spielwerk/welt.js";
import { wuerfel } from "../../spielwerk/zufall.js";

const PI = Math.PI;
const RAUSCH = `
  float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  float r2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
  float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*r2(p); p=p*2.03+vec2(1.7,9.2); a*=.5; } return s; }`;

/** Lava: zähe dunkle Haut mit glühenden Rissen, fließt langsam. In der Bahnmitte ruhiger */
export function baueLava() {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(110, 40).translate(0, -10.5, 0), // hinten nur bis zum Ufer
    new THREE.ShaderMaterial({
      uniforms: { zeit: { value: 0 }, dunst: { value: new THREE.Color(0x5b2338) } },
      vertexShader: "varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }",
      fragmentShader: `varying vec3 w; uniform float zeit; uniform vec3 dunst; ${RAUSCH}
        void main(){ vec2 p=w.xz*vec2(.27,.44)+vec2(zeit*.028,zeit*.01);
          vec2 q=vec2(fbm(p+zeit*.02),fbm(p+5.2-zeit*.016));
          float f=fbm(p*1.35+q*1.9);
          float bahn=exp(-w.z*w.z*.2);
          float riss=(1.-smoothstep(.0,.085,abs(f-.5)))*(1.-.72*bahn);
          float glut=smoothstep(.42,.78,fbm(p*.7+q*1.1+3.));
          vec3 kruste=mix(vec3(.12,.018,.03),vec3(.36,.04,.02),glut);
          vec3 heiss=mix(vec3(.86,.15,.015),vec3(1.,.5,.07),riss*riss);
          vec3 c=mix(kruste,heiss,clamp(riss*(.55+.35*glut)+glut*.38,0.,1.));
          c=mix(c,vec3(.62,.10,.02),bahn*.5);
          c=mix(c,dunst,smoothstep(6.,15.,-w.z)*.85);
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }`,
    }),
  );
  m.rotation.x = -PI / 2;
  return m;
}

/** Himmel als Bild gleich hinter dem Ufer: Die Kamera schaut von oben, der echte Horizont läge über dem Bild */
export function baueHimmel() {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(90, 34),
    new THREE.ShaderMaterial({
      vertexShader: "varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }",
      fragmentShader: `varying vec3 w; ${RAUSCH}
        void main(){ float h=w.y+2.6;
          vec3 c=mix(vec3(.90,.36,.17),vec3(.50,.15,.24),smoothstep(.2,2.3,h));
          c=mix(c,vec3(.13,.085,.21),smoothstep(1.6,5.4,h));
          float r=fbm(w.xy*vec2(.16,.62)+3.); c=mix(c,vec3(.24,.10,.20),smoothstep(.46,.72,r)*.55);
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }`,
    }),
  );
  m.position.z = -17;
  return m;
}

const SCHEIN = () =>
  leinwand(128, 128, (g) => {
    const v = g.createRadialGradient(64, 64, 4, 64, 64, 64);
    v.addColorStop(0, "#ffffff");
    v.addColorStop(0.35, "#ffffffaa");
    v.addColorStop(1, "#ffffff00");
    g.fillStyle = v;
    g.fillRect(0, 0, 128, 128);
  });

/** Ufer hinten mit Basaltsäulen, Vulkan und Lavafall; einzelne Felsen vorn. b: halbe Breite des Pfads */
export function baueUfer(mitte, b, saat) {
  const g = new THREE.Group(),
    z = wuerfel(saat * 7 + 3);
  // Vulkan in der Ferne
  const vulkan = (x, y0, tief, r, h, farbe, oben) => {
    const p = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      p.push(new THREE.Vector2(r * (1 - t) ** 1.7 + r * 0.13, h * t));
    }
    p.push(new THREE.Vector2(r * 0.09, h * 0.965), new THREE.Vector2(0.01, h * 0.94));
    const k = new Bau().dazu(new THREE.LatheGeometry(p, 40), (c, px, py, pz) => {
      const w = Math.atan2(pz, px), t = py / h, rinne = Math.max(0, 1 - Math.abs(((w * 1.4 + Math.sin(t * 7) * 0.13 + 20) % 1) - 0.5) * 9);
      c.set(farbe).lerp(new THREE.Color(oben), t * 0.8);
      if (rinne * t > 0.28) c.set(0xff7a2a);
    }).netz({ schatten: false, empfang: false });
    k.material = k.material.clone();
    k.material.fog = false;
    k.position.set(x, y0, tief);
    return k;
  };
  g.add(vulkan(mitte + b * 0.36, -3.4, -13.4, 6.2, 5.1, 0x35233c, 0x4b2c42), vulkan(mitte - b * 0.8, -3.6, -14.6, 5.4, 3.7, 0x3d2741, 0x4d3046));
  const schein = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 4),
    new THREE.MeshBasicMaterial({ map: SCHEIN(), color: 0xff8a3c, transparent: true, opacity: 0.6,
    blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  schein.position.set(mitte + b * 0.36, 1.9, -13);
  g.add(schein);
  g.userData.schein = schein;
  // Säulen: sechseckig, in Gruppen, zur Mitte hin niedriger, damit der Blick frei bleibt
  const form = new THREE.CylinderGeometry(1, 1.04, 1, 6).toNonIndexed(),
    farben = new Float32Array(form.attributes.position.count * 3);
  for (let i = 0; i < farben.length / 3; i++) {
    const oben = form.attributes.normal.getY(i) > 0.5;
    farben.set(oben ? [1, 0.97, 1] : [0.62, 0.55, 0.66], i * 3);
  }
  form.setAttribute("color", new THREE.BufferAttribute(farben, 3));
  form.deleteAttribute("uv");
  form.computeVertexNormals();
  const orte = [],
    fx = mitte - b * 0.38; // dort fließt ein Lavastrom durch das Ufer
  for (let x = -b - 9; x < b + 9; x += 0.86)
    for (let r = 0; r < 5; r++) {
      const px = x + (r % 2) * 0.43, rand = Math.min(1, Math.abs(px) / (b + 1)),
        h = 0.22 + r * 0.17 + rand ** 3 * 1.9 + z.zahl() * 0.5 + Math.sin(px * 0.8) * 0.22;
      if ((r === 0 && z.zahl() < 0.45) || Math.abs(mitte + px - fx) < 0.75) continue;
      orte.push([mitte + px, h, -6.1 - r * 0.76 + Math.sin(px * 0.55) * 0.6]);
    }
  for (const [x, y] of [[-b - 1.2, 4.7], [-b - 0.4, 5.3], [-b - 2, 5.2], [b + 0.8, 4.9],
    [b + 1.6, 4.4], [b + 1.5, 5.3], [b + 2.5, 4.9], [-b - 2.9, 4.6]])
    orte.push([mitte + x, 0.35 + z.zahl() * 0.7, y]);
  const n = new THREE.InstancedMesh(form, stoff, orte.length), o = new THREE.Object3D(), c = new THREE.Color();
  orte.forEach(([x, h, tief], i) => {
    o.position.set(x, h / 2 - 0.25, tief);
    o.scale.set(0.5, h + 0.5, 0.5);
    o.rotation.y = PI / 6;
    o.updateMatrix();
    n.setMatrixAt(i, o.matrix);
    n.setColorAt(i, c.setHSL(0.74 + z.zahl() * 0.05, 0.2 + z.zahl() * 0.06, 0.13 + z.zahl() * 0.06));
  });
  n.castShadow = n.receiveShadow = true;
  n.frustumCulled = false;
  g.add(n);
  const fall = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 5.2), new THREE.ShaderMaterial({ uniforms: { zeit: { value: 0 } },
    vertexShader: "varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: `varying vec2 v; uniform float zeit; ${RAUSCH}
      void main(){ float f=fbm(vec2(v.x*6.,v.y*7.+zeit*.5)+fbm(v*5.)); vec3 c=mix(vec3(.62,.09,.015),vec3(1.,.55,.1),smoothstep(.35,.72,f));
        gl_FragColor=vec4(mix(c,vec3(.16,.03,.03),smoothstep(.3,.5,abs(v.x-.5))),1.);
        #include <colorspace_fragment>
      }` }));
  fall.position.set(fx, 0.42, -7.9);
  fall.rotation.x = -PI / 2 + 0.2;
  g.add(fall);
  g.userData.fall = fall;
  return g;
}

// ---------- Steine ----------
export const OBEN = 0.34; // Höhe der Trittfläche
export const RADIUS = 0.5;
export function steinForm(saat) {
  const z = wuerfel(saat * 13 + 1),
    N = 11,
    w = Array.from({ length: N }, (_, i) => ((i + (z.zahl() - 0.5) * 0.45) / N) * PI * 2),
    r = w.map(() => 0.92 + z.zahl() * 0.16),
    ring = (y, f) => w.map((a, i) => [Math.cos(a) * RADIUS * r[i] * f, y + (z.zahl() - 0.5) * 0.02, Math.sin(a) * RADIUS * r[i] * f * 0.92]),
    unten = ring(-0.4, 0.9), mitte = ring(0.05, 1.05), oben = ring(OBEN - 0.07, 1), kante = ring(OBEN, 0.87),
    liste = (a, b) => a.flatMap((_, i) => {
      const j = (i + 1) % N;
      return [[a[i], b[i], b[j]], [a[i], b[j], a[j]]];
    });
  const b = new Bau();
  b.dreiecke([...liste(unten, mitte)], 0x4a3346, { rausch: 0.2 });
  b.dreiecke([...liste(mitte, oben)], 0x6c5a70, { rausch: 0.22 });
  b.dreiecke([...liste(oben, kante)], 0xb7a9bb, { rausch: 0.1 });
  b.dreiecke(kante.map((p, i) => [[0, OBEN + 0.005, 0], kante[(i + 1) % N], p]), 0xcfc4d0, { rausch: 0.05 });
  return b.netz();
}
/** Scheine unter den Steinen, glühende Risse, Auswahlring: gemeinsame Texturen */
export function baueZeichen() {
  const risse = leinwand(256, 256, (g) => {
    const v = g.createRadialGradient(128, 128, 10, 128, 128, 126);
    v.addColorStop(0, "#ff6a10ff");
    v.addColorStop(0.75, "#ee460af0");
    v.addColorStop(1, "#e8430a00");
    g.fillStyle = v;
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = "#ffe08a";
    g.lineCap = "round";
    const z = wuerfel(8);
    for (let i = 0; i < 7; i++) {
      let a = (i / 7) * PI * 2 + 0.2, x = 128, y = 128;
      g.lineWidth = 13;
      for (let k = 0; k < 4; k++) {
        g.beginPath();
        g.moveTo(x, y);
        a += (z.zahl() - 0.5) * 1.1;
        x += Math.cos(a) * 26;
        y += Math.sin(a) * 26;
        g.lineTo(x, y);
        g.stroke();
        g.lineWidth *= 0.72;
      }
    }
  });
  return { schein: SCHEIN(), risse };
}
