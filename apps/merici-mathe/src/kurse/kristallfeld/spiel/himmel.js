// Nebelhimmel: einmal in ein Bild gerechnet, danach kostet er nichts mehr. Dazu die Lichtstube für den Glanz der Kristalle.
import * as THREE from "three";

/** Je Kapitel eine Stimmung */
export const WELTEN = [
  {
    ...{ tief: 0x191340, wolke: 0x5a3578, warm: 0xc98a86, kalt: 0x3a4f86 },
    planet: [0x8a5f8c, 0xb37a8e, 0xd79a8e, 0xf0c9a8],
    ring: [0xe0b4a4, 0xb98a98, 0xecd2bd],
  },
  {
    ...{ tief: 0x241233, wolke: 0x7a3a60, warm: 0xc99a80, kalt: 0x43508a },
    planet: [0x4f5790, 0x6f70a8, 0x9a96c0, 0xcfc6da],
    ring: [0xc79a94, 0xa9707f, 0xd8bfae],
  },
  {
    ...{ tief: 0x102636, wolke: 0x2f6a6c, warm: 0xc0967a, kalt: 0x4b4584 },
    planet: [0x3f6660, 0x5f8a72, 0x97ab80, 0xd4cba6],
    ring: [0xb8a488, 0x94806f, 0xccbfa4],
  },
];
const NEBEL = `varying vec2 v; uniform vec3 tief, wolke, warm, kalt; uniform float saat;
  float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7)) + saat) * 43758.5453); }
  float n(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y);
  }
  float w(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 6; i++) { s += a * n(p); p = p * 2.03 + vec2(1.7, 9.2); a *= .5; } return s; }
  void main() {
    vec2 p = v * vec2(3.6, 2.4), q = vec2(w(p + 1.3), w(p + 7.1));
    float a = w(p + 2.2 * q), b = w(p * 1.4 - 1.7 * q + 4.);
    vec3 c = tief * (.55 + .5 * v.y);
    c = mix(c, wolke, smoothstep(.42, .78, a) * .95);
    c = mix(c, kalt, smoothstep(.5, .8, b) * .7);
    c += warm * exp(-2.6 * distance(v * vec2(1.4, 1.), vec2(.12, .98))) * (.2 + .55 * a) + warm * smoothstep(.6, .86, a * b * 2.1) * .25;
    c *= .75 + .35 * smoothstep(.25, .75, w(p * 2.6 + q));
    for (int k = 0; k < 2; k++) {
      float z = k == 0 ? 150. : 70.;
      vec2 g = v * vec2(z * 1.5, z), i = floor(g), o = fract(g) - .5 - (vec2(h(i + 3.), h(i + 5.)) - .5) * .6;
      float r = h(i + float(k) * 17.);
      c += step(.95, r) * smoothstep(k == 0 ? .16 : .11, 0., length(o)) * (.4 + h(i + 9.)) * mix(vec3(1., .85, .65), vec3(.75, .9, 1.), h(i + 11.));
    }
    gl_FragColor = vec4(c, 1.);
  }`;
const TOENE = ["tief", "wolke", "warm", "kalt"];

export function baueHimmel(renderer) {
  const ziel = new THREE.WebGLRenderTarget(1536, 1024),
    stoff = new THREE.ShaderMaterial({
      uniforms: { ...Object.fromEntries(TOENE.map((k) => [k, { value: new THREE.Color() }])), saat: { value: 0 } },
      vertexShader: "varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }",
      fragmentShader: NEBEL,
      depthTest: false,
    }),
    szene = new THREE.Scene(),
    flaeche = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), stoff),
    auge = new THREE.Camera(),
    netz = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: ziel.texture, depthWrite: false, toneMapped: false, fog: false }),
    );
  szene.add(flaeche);
  netz.renderOrder = -10;
  return {
    netz,
    male(nr) {
      const w = WELTEN[nr];
      for (const k of TOENE) stoff.uniforms[k].value.set(w[k]);
      stoff.uniforms.saat.value = nr * 1.37;
      renderer.setRenderTarget(ziel);
      renderer.render(szene, auge);
      renderer.setRenderTarget(null);
    },
    beende() {
      ziel.dispose();
      stoff.dispose();
      flaeche.geometry.dispose();
    },
  };
}

export function lichtstube(renderer) {
  const s = new THREE.Scene();
  s.background = new THREE.Color(0x3a2a55);
  for (const [farbe, x, y, z, b, h, k] of [
    [0xffd9a0, -4, 5, 4, 4, 3, 9],
    [0x59d8ff, 5, 1, 3, 2, 5, 4],
    [0xff6fae, 0, -5, 2, 6, 2, 2.5],
    [0xffffff, 1, 5, 5, 1.2, 1.2, 16],
  ]) {
    const n = new THREE.Mesh(
      new THREE.PlaneGeometry(b, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(farbe).multiplyScalar(k), side: THREE.DoubleSide }),
    );
    n.position.set(x, y, z);
    n.lookAt(0, 0, 0);
    s.add(n);
  }
  const pm = new THREE.PMREMGenerator(renderer),
    t = pm.fromScene(s, 0.02).texture;
  pm.dispose();
  return t;
}
