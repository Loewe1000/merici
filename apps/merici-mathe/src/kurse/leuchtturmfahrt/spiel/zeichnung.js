// Flache Linien auf dem Wasser: Strecken, Kreise, Lichtspur, Lichtkegel. Alles in Weltkoordinaten [x, z].
import * as THREE from "three";

const PI = Math.PI;
const farbstoff = (farbe, deck = 1, mehr = {}) => new THREE.MeshBasicMaterial({ color: farbe, transparent: true, opacity: deck, toneMapped: false,
  depthWrite: false,
  side: THREE.DoubleSide, ...mehr });
const EINS = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2);
/** eine Strecke, mit setz(a, b) verschiebbar */
export function linie(farbe, breite, deck = 1, y = 0.04) {
  const m = new THREE.Mesh(EINS.clone(), farbstoff(farbe, deck));
  m.renderOrder = 3;
  m.userData.setz = (a, b) => {
    const dx = b[0] - a[0],
      dz = b[1] - a[1];
    m.position.set((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2);
    m.rotation.y = -Math.atan2(dz, dx);
    m.scale.set(Math.max(1e-4, Math.hypot(dx, dz)), 1, breite);
    return m;
  };
  return m;
}
/** Strecke mit dunklem Rand. Striche für „gleich lang“ kennen die Kinder nicht */
export function strecke(farbe, breite, y = 0.05) {
  const g = new THREE.Group(),
    rand = linie(0x0a2434, breite * 2, 0.55, y - 0.005),
    l = linie(farbe, breite, 1, y);
  g.add(rand, l);
  g.userData.setz = (a, b) => {
    rand.userData.setz(a, b);
    l.userData.setz(a, b);
    return g;
  };
  return g;
}
/** Kreisbogen um [x, z], Winkel im Bogenmaß von w0 an, teil(k) zeigt den Anfang */
export function bogen(m, r, breite, farbe, { von = 0, weit = 2 * PI, deck = 1, y = 0.035, striche = 0 } = {}) {
  const N = Math.max(24, Math.round(Math.abs(weit) * 22)),
    pos = [],
    idx = [];
  for (let i = 0; i <= N; i++) {
    const w = von + (weit * i) / N,
      [c, s] = [Math.cos(w), Math.sin(w)];
    pos.push(m[0] + c * (r - breite / 2), y, m[1] + s * (r - breite / 2), m[0] + c * (r + breite / 2), y, m[1] + s * (r + breite / 2));
    if (i && !(striche && i % striche === 0)) idx.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  const n = new THREE.Mesh(g, farbstoff(farbe, deck));
  n.renderOrder = 2;
  n.frustumCulled = false;
  n.userData.teil = (k) => g.setDrawRange(0, Math.round((idx.length / 3) * k) * 3);
  return n;
}
/** Meeresleuchten hinter dem Boot: dazu(x, z) verlängert die Spur */
export function spur(farbe = 0x6ff2cf) {
  const MAX = 900,
    pos = new Float32Array(MAX * 6),
    uv = new Float32Array(MAX * 4),
    idx = [];
  for (let i = 1; i < MAX; i++) idx.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.setDrawRange(0, 0);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { zeit: { value: 0 }, farbe: { value: new THREE.Color(farbe) }, deck: { value: 1 } },
    vertexShader: "varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: `varying vec2 v; uniform float zeit,deck; uniform vec3 farbe;
      float z(vec2 q){ return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453); }
      void main(){ float q=abs(v.y); float a=exp(-q*q*34.)*(.5+.12*sin(v.x*2.6-zeit*1.7))+exp(-q*q*4.5)*.26*(1.-q);
        vec2 r=vec2(v.x*9.+z(vec2(floor(v.y*4.+4.),3.))*7.,v.y*4.+4.), i=floor(r); float s=z(i);
          float f=step(.6,s)*smoothstep(.1+.3*fract(s*17.),.0,length(fract(r)-.5-.3*vec2(fract(s*31.)-.5,fract(s*57.)-.5)))
            *(.5+.5*sin(zeit*2.2+s*50.))*(1.-q);
        gl_FragColor=vec4(farbe*(a+f*1.1),1.)*deck;
        #include <colorspace_fragment>
      }` });
  const n = new THREE.Mesh(g, m);
  n.frustumCulled = false;
  n.renderOrder = 1;
  let anzahl = 0,
    alt = null,
    lang = 0;
  const B = 0.27;
  n.userData.dazu = (x, z) => {
    if (alt && Math.hypot(x - alt[0], z - alt[1]) < 0.03) return;
    if (anzahl >= MAX) return;
    const d = alt ? [x - alt[0], z - alt[1]] : [1, 0],
      l = Math.hypot(...d) || 1,
      setz = (i, px, pz) => {
        pos.set([px - (d[1] / l) * B, 0.02, pz + (d[0] / l) * B, px + (d[1] / l) * B, 0.02, pz - (d[0] / l) * B], i * 6);
        uv.set([lang, 1, lang, -1], i * 4);
      };
    if (anzahl === 1) setz(0, ...alt);
    if (alt) lang += l;
    setz(anzahl++, x, z);
    alt = [x, z];
    g.setDrawRange(0, Math.max(0, anzahl - 1) * 6);
    g.attributes.position.needsUpdate = g.attributes.uv.needsUpdate = true;
  };
  n.userData.zeit = (t) => (m.uniforms.zeit.value = t);
  n.userData.deck = (k) => (m.uniforms.deck.value = k);
  return n;
}
/** Lichtkegel von einer Lampe zu einem Punkt */
export function kegel() {
  const g = new THREE.PlaneGeometry(1, 1, 24, 8),
    m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { von: { value: new THREE.Vector3() }, nach: { value: new THREE.Vector3() }, breit: { value: 0.9 }, kraft: { value: 0 },
        offen: { value: 1 } },
      vertexShader: `uniform vec3 von,nach; uniform float breit; varying vec2 v; void main(){ v=vec2(position.x+.5,position.y*2.);
        vec2 d=normalize(nach.xz-von.xz+vec2(1e-5,0.)); vec3 q=mix(von,nach,v.x); q.xz+=vec2(-d.y,d.x)*position.y*mix(.12,breit,v.x);
        gl_Position=projectionMatrix*viewMatrix*vec4(q,1.); }`,
      fragmentShader: `varying vec2 v; uniform float kraft,offen; 
        void main(){ float a=pow(1.-abs(v.y),1.4)*mix(1.,.42,v.x)*mix(1.,1.-smoothstep(.25,1.,v.x),offen);
        gl_FragColor=vec4(vec3(1.,.85,.55)*a*kraft,1.);
        #include <colorspace_fragment>
      }` }),
    n = new THREE.Mesh(g, m);
  n.frustumCulled = false;
  n.renderOrder = 5;
  /** offen: 1 = Strahl läuft aus, 0 = trifft das Boot */
  n.userData.setz = (von, nach, breit, kraft, offen) => {
    m.uniforms.von.value.set(...von);
    m.uniforms.nach.value.set(...nach);
    Object.assign(m.uniforms.breit, { value: breit });
    Object.assign(m.uniforms.kraft, { value: kraft });
    Object.assign(m.uniforms.offen, { value: offen });
    n.visible = kraft > 0.002;
  };
  return n;
}
