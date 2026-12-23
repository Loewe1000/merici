/**
 * Wasser des Gartens: türkise Teiche mit ruhigen Lichtlinien, Schaumsaum am Ufer und feinen Feldlinien (die Wasserfelder
 * bleiben abzählbar), dazu die kleinen Wasserfälle zwischen den Ebenen. Ein Netz je Welt, Schatten und Dunst inbegriffen.
 */
import * as THREE from "three";
import { FARBE } from "../welt";
import { FEIN, RAND, type Karte, type Ufer } from "./gartenFeld";
import { WASSER, type Boden } from "./gartenBoden";

export type WasserUhr = { value: number };

function wasserMaterial(zeit: WasserUhr, mitte: { x: number; z: number }) {
  const m = new THREE.MeshLambertMaterial({ color: "#ffffff" });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      zeit,
      mitte: { value: new THREE.Vector2(mitte.x, mitte.z) },
      tief: { value: new THREE.Color(FARBE.wasserTief) },
      hell: { value: new THREE.Color(FARBE.wasserHell) },
      schaum: { value: new THREE.Color(FARBE.schaum) },
    });
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec4 wasser; varying vec4 vWasser; varying vec3 vOrt;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvWasser = wasser; vOrt = (modelMatrix * vec4(position, 1.)).xyz;");
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec4 vWasser; varying vec3 vOrt; uniform float zeit; uniform vec2 mitte; uniform vec3 tief, hell, schaum;
        float hw(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
        float nw(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hw(i),hw(i+vec2(1,0)),f.x), mix(hw(i+vec2(0,1)),hw(i+vec2(1,1)),f.x), f.y); }`,
      )
      .replace(
        "#include <color_fragment>",
        `
        vec2 p = vOrt.xz;
        vec3 c;
        if (vWasser.z < .5) {
          float d = vWasser.x;
          float gross = nw(p*vec2(.5,.9) + 3.);
          float fein = nw(p*vec2(1.5,2.6) + vec2(zeit*.1, gross*1.6 - zeit*.05));
          c = mix(tief, hell, clamp(gross*.5 + (1.-smoothstep(.0,.55,d))*.5, 0., 1.));
          // Schachbrett und Feldlinien: ganz zart, damit sich Wasserfelder zählen lassen
          vec2 q = p + mitte + .5;
          float schach = mod(floor(q.x)+floor(q.y), 2.);
          c *= 1. - .055*schach*vWasser.y;
          vec2 kante = min(fract(q), 1.-fract(q));
          float breit = fwidth(q.x) + fwidth(q.y);
          c = mix(c, schaum, (1.-smoothstep(.004, .004+breit, min(kante.x,kante.y)))*.2*vWasser.y);
          float linie = smoothstep(.045,.0,abs(fein-.5)) * smoothstep(.42,.7,nw(p*vec2(.8,1.3)+9.+zeit*.03));
          c = mix(c, schaum, linie*.38);
          float w = .035 + nw(p*2.1)*.06 + nw(p*6.)*.02 + sin(zeit*.8 + nw(p*.8)*9.)*.008;
          c = mix(c, schaum, (1.-smoothstep(w, w+.03, d))*.92);
          float saum = max(.022, fwidth(d)*1.4);
          c = mix(c, schaum, (1.-smoothstep(.0,saum,abs(d-w-.1-nw(p*1.3+4.)*.07)))*.32*.022/saum);
        } else if (vWasser.z < 1.5) {
          // Wasserfall: Strähnen laufen nach unten
          float s1 = nw(vec2(vWasser.x*9., vWasser.w*2.4 + zeit*2.6));
          float s2 = nw(vec2(vWasser.x*22., vWasser.w*3.4 + zeit*3.6));
          c = mix(mix(tief, hell, .75), schaum, smoothstep(.45,.75,s1*.6+s2*.4)*.85);
          c = mix(c, schaum, smoothstep(.85,1.,vWasser.y)*.8);
        } else {
          // Schaumteppich am Fuß des Wasserfalls
          float rund = length(vec2(vWasser.x*1.1, vWasser.w));
          float blasen = nw(p*9. + vec2(sin(zeit*1.3), cos(zeit*1.1))*.5)*.6 + nw(p*19. - zeit)*.4;
          if (rund + blasen*.5 > 1.05) discard;
          c = schaum;
        }
        diffuseColor.rgb = c;`,
      );
  };
  m.customProgramCacheKey = () => "garten-wasser";
  return m;
}

/** Baut die Wasserflächen aller Ebenen; `zeit` ist die Uhr in Sekunden (steht bei reduzierter Bewegung). */
export function wasserBauen(karte: Karte, boden: Boden, mitte: { x: number; z: number }, hoehe: number, zeit: WasserUhr) {
  const orte: number[] = [],
    normalen: number[] = [],
    werte: number[] = [];
  const ecke = (p: number[], n: number[], w: number[]) => {
    orte.push(...p);
    normalen.push(...n);
    werte.push(...w);
  };
  const drin = (x: number, z: number) => (x > -0.5 && z > -0.5 && x < karte.spalten - 0.5 && z < karte.zeilen - 0.5 ? 1 : 0);
  const ebene = (stufe: number, ufer: Ufer) => {
    const rand = stufe === 0 ? RAND : 0;
    const y = stufe * hoehe + WASSER;
    for (let z = -rand; z < karte.zeilen + rand; z++)
      for (let x = -rand; x < karte.spalten + rand; x++) {
        if (karte.innen(x, z) ? karte.stufe(x, z) !== stufe : stufe !== 0) continue;
        const feld = drin(x, z);
        // Höhere Nachbarfelder stehen als Wand im Wasser: auch dort liegt Schaum.
        const waende: [number, number][] = [];
        for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (karte.innen(x + dx, z + dz) && karte.stufe(x + dx, z + dz) > stufe) waende.push([x + dx, z + dz]);
        const zurWand = (a: number, b: number) => waende.reduce((d, [wx, wz]) => Math.min(d, Math.hypot(Math.max(Math.abs(a - wx) - 0.5, 0), Math.max(Math.abs(b - wz) - 0.5, 0))), 9);
        for (let j = 0; j < FEIN; j++)
          for (let i = 0; i < FEIN; i++) {
            const e = [[0, 0], [0, 1], [1, 1], [1, 0]].map(([a, b]) => [x - 0.5 + (i + a) / FEIN, z - 0.5 + (j + b) / FEIN]);
            const w = e.map(([a, b]) => ufer.wert(a, b));
            if (Math.min(...w) > 0.03) continue;
            for (const k of [0, 1, 2, 0, 2, 3]) ecke([e[k][0] - mitte.x, y, e[k][1] - mitte.z], [0, 1, 0], [Math.min(-w[k] - 0.05, zurWand(e[k][0], e[k][1]) - 0.02), feld, 0, 0]);
          }
      }
  };
  for (const [stufe, ufer] of boden.ufer) if (ufer.gibtWasser) ebene(stufe, ufer);
  for (const { x, z, dx, dz, oben, unten } of boden.faelle) {
    const t = [dz, -dx];
    const ort = (s: number, y: number, aus: number) => [x + t[0] * s + dx * aus, y, z + t[1] * s + dz * aus];
    // Bogen in drei Abschnitten, unten ein Stück nach außen
    const reihen = [[oben + 0.002, -0.06, 0], [oben - 0.03, 0.03, 0.3], [(oben + unten) / 2, 0.075, 0.7], [unten - 0.01, 0.1, 1]];
    for (let r = 0; r + 1 < reihen.length; r++) {
      const [o, u] = [reihen[r], reihen[r + 1]];
      const e = [ort(-0.46, u[0], u[1]), ort(0.46, u[0], u[1]), ort(0.46, o[0], o[1]), ort(-0.46, o[0], o[1])];
      const w = [[-0.46, u], [0.46, u], [0.46, o], [-0.46, o]] as [number, number[]][];
      for (const k of [0, 1, 2, 0, 2, 3]) ecke(e[k], [dx * 0.7, 0.7, dz * 0.7], [w[k][0] + x + z, w[k][1][2], 1, w[k][1][0]]);
    }
    const y = unten + 0.004;
    const e = [ort(-0.6, y, 0.45), ort(0.6, y, 0.45), ort(0.6, y, 0), ort(-0.6, y, 0)];
    const w = [[-1.1, 1.2], [1.1, 1.2], [1.1, 0], [-1.1, 0]];
    for (const k of [0, 1, 2, 0, 2, 3]) ecke(e[k], [0, 1, 0], [w[k][0], 0, 2, w[k][1]]);
  }
  if (!orte.length) return undefined;
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(orte, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(normalen, 3));
  g.setAttribute("wasser", new THREE.Float32BufferAttribute(werte, 4));
  const m = new THREE.Mesh(g, wasserMaterial(zeit, mitte));
  m.name = "wasser";
  m.receiveShadow = true;
  return m;
}
