/** Landschaft: Bäume, Büsche, Schilf, Steine, Blumen, Wiese, Wasser, Wolken (aus Treibgut, für alle Welten). */
import * as THREE from "three";
import { Bau, zufall } from "./bau";
import { FARBE } from "./farben";

/** art % 3 = 0: Tanne, sonst Laubbaum. (x, z) Standort, y Boden, `gross` etwa 0,7 bis 1,5 */
export function baum(b: Bau, x: number, z: number, y: number, gross: number, art: number): void {
  if (art % 3 === 0) {
    b.rohr(0.09 * gross, 0.13 * gross, 0.5 * gross, FARBE.rinde, { p: [x, y + 0.25 * gross, z] }, 7);
    for (let i = 0; i < 3; i++) b.kegel((0.72 - i * 0.17) * gross, 0.85 * gross, i % 2 ? FARBE.tanneHell : FARBE.tanne, { p: [x, y + (0.8 + i * 0.5) * gross, z], r: [0, i * 0.5, 0] }, 8);
  } else {
    b.rohr(0.08 * gross, 0.14 * gross, 0.9 * gross, FARBE.rinde, { p: [x, y + 0.45 * gross, z] }, 7);
    b.klumpen(0.62 * gross, FARBE.laub, { p: [x, y + 1.25 * gross, z], s: [1, 0.92, 1] }).klumpen(0.42 * gross, FARBE.laubHell, { p: [x + 0.36 * gross, y + 1.5 * gross, z + 0.16 * gross] }).klumpen(0.38 * gross, FARBE.laubMitte, { p: [x - 0.38 * gross, y + 1.12 * gross, z + 0.24 * gross] });
  }
}
export function busch(b: Bau, x: number, z: number, y: number, gross = 1, art = 0): void {
  b.klumpen(0.34 * gross, art % 2 ? FARBE.laub : FARBE.laubHell, { p: [x, y + 0.18 * gross, z], s: [1.2, 0.8, 1] }).klumpen(0.22 * gross, art % 2 ? FARBE.laubHell : FARBE.laubMitte, { p: [x + 0.32 * gross, y + 0.13 * gross, z + 0.1 * gross] });
}
export function schilf(b: Bau, x: number, z: number, y: number, n = 6): void {
  for (let i = 0; i < n; i++) {
    const w = i * 2.4;
    const h = 0.6 + ((i * 37) % 10) * 0.05;
    b.kegel(0.035, h, i % 2 ? FARBE.laub : FARBE.laubHell, { p: [x + Math.cos(w) * 0.05 * (i + 1), y + h / 2, z + Math.sin(w) * 0.05 * (i + 1)], r: [Math.sin(w) * 0.16, 0, Math.cos(w) * 0.16] }, 5);
    if (i % 3 === 0) b.rohr(0.04, 0.04, 0.17, FARBE.holzDunkel, { p: [x + Math.cos(w) * 0.05 * (i + 1), y + h, z + Math.sin(w) * 0.05 * (i + 1)] }, 6);
  }
}
export function fels(b: Bau, x: number, z: number, y: number, r: number): void {
  b.klumpen(r, FARBE.stein, { p: [x, y, z], s: [1.2, 0.75, 1], r: [0, x * 3, 0.2] }).klumpen(r * 0.6, FARBE.steinDunkel, { p: [x + r * 0.9, y - r * 0.1, z + r * 0.3], s: [1.1, 0.8, 1] });
}
export function blume(b: Bau, x: number, z: number, y: number, art = 0): void {
  b.klumpen(0.07, [FARBE.weiss, "#ffd75e", FARBE.rosa][art % 3], { p: [x, y + 0.07, z], s: [1, 0.6, 1] });
}
export function wolke(b: Bau, x: number, y: number, z: number, gross = 1): void {
  for (const [dx, dy, r] of [[-0.9, 0, 0.55], [0, 0.22, 0.8], [0.85, 0.02, 0.6], [1.45, -0.08, 0.38]] as const) b.klumpen(r * gross, FARBE.weiss, { p: [x + dx * gross, y + dy * gross, z], s: [1, 0.62, 0.7] });
}

/**
 * Wiese (oder Sandplatz) mit leicht wechselndem Farbton, waagerecht um (0, 0), Oberkante y = 0.
 * `hoehe(x, z)` hebt den Boden an, zum Beispiel für Hügel am Horizont.
 */
export function wiese(breite: number, tiefe: number, mat: THREE.Material, { hell = FARBE.grasHell as string, dunkel = FARBE.grasDunkel as string, hoehe, feld = 1 }: { hell?: string; dunkel?: string; hoehe?: (x: number, z: number) => number; feld?: number } = {}): THREE.Mesh {
  const g = new THREE.PlaneGeometry(breite, tiefe, Math.max(1, Math.round(breite / feld)), Math.max(1, Math.round(tiefe / feld)));
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  const farben = new Float32Array(p.count * 3);
  const [h, d, c] = [new THREE.Color(hell), new THREE.Color(dunkel), new THREE.Color()];
  for (let i = 0; i < p.count; i++) {
    const [x, z] = [p.getX(i), p.getZ(i)];
    const w = Math.sin((x * 0.55 + z * 0.3) / feld) * 0.5 + Math.sin((z * 0.9 - x * 0.21) / feld) * 0.5;
    c.copy(d).lerp(h, 0.5 + w * 0.32 + (zufall(i) - 0.5) * 0.16).toArray(farben, i * 3);
    if (hoehe) p.setY(i, hoehe(x, z));
  }
  g.setAttribute("color", new THREE.BufferAttribute(farben, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat);
  m.receiveShadow = true;
  return m;
}

/**
 * Wasser: Strömungslinien wandern mit der Uniform `weg`, `zeit` in Sekunden lässt es glitzern. `halb` > 0: Fluss längs x mit Schaum an
 * den Ufern |z| = halb (Weltmaß), sonst ruhiger Teich. `abend` 0 bis 1 dunkelt ab. `massstab`: Weltmaß je Treibgut-Einheit.
 */
export function wasserMaterial({ halb = 0, massstab = 1 }: { halb?: number; massstab?: number } = {}): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { weg: { value: 0 }, zeit: { value: 0 }, halb: { value: halb / massstab || 1 }, ruhig: { value: halb > 0 ? 0 : 1 }, mass: { value: 1 / massstab }, abend: { value: 0 }, tief: { value: new THREE.Color(FARBE.wasserTief) }, hell: { value: new THREE.Color(FARBE.wasserHell) }, schaum: { value: new THREE.Color(FARBE.schaum) } },
    vertexShader: "varying vec3 ort; uniform float mass; void main(){ vec4 w = modelMatrix * vec4(position,1.); ort = w.xyz * mass; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `
      varying vec3 ort; uniform float weg, zeit, halb, ruhig, abend; uniform vec3 tief, hell, schaum;
      float h(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      void main(){
        vec2 p = vec2(ort.x - weg, ort.z);
        float quer = abs(ort.z) / halb;
        float gross = n(p*vec2(.35,.9));
        float fein = n(p*vec2(.75,2.6) + vec2(zeit*.12, gross*1.5));
        vec3 c = mix(tief, hell, clamp(gross*.55 + (1.-ruhig)*smoothstep(.45,1.,quer)*.5, 0., 1.));
        float linie = smoothstep(.035,.0,abs(fein-.5)) * smoothstep(.35,.7,n(p*vec2(.5,1.)+9.));
        c = mix(c, schaum, linie*.42);
        c = mix(c, schaum, smoothstep(.93,1.,n(p*vec2(3.,7.)+zeit*.6))*.5);
        if (ruhig < .5) {
          float rand = halb - abs(ort.z);
          float w = n(vec2(p.x*1.4, 3.*sign(ort.z)))*.22 + n(vec2(p.x*4., 7.))*.08;
          c = mix(c, schaum, (1.-smoothstep(w, w+.05, rand))*.9);
          c = mix(c, schaum, (1.-smoothstep(.0,.05,abs(rand-w-.2-n(p*vec2(.9,1.))*.16)))*.35);
        }
        c = mix(c, c*vec3(.42,.5,.72), abend);
        gl_FragColor = vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  });
}
