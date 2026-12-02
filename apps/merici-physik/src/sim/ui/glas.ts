// Glas für die 3D-Szenen (Plan: docs/physik/plan/3D-REALISMUS.md, Baustein B1).
// 1. Kolben, Hals und Pumpspitze als Drehkörper (Lathe) aus einem Profil: Das Profil ist ein Parameter, Fadenstrahlrohr, Elektronenbeugung
//    und Franck-Hertz bauen daraus ihre Röhren.
// 2. Material: MeshBasicMaterial mit Randaufhellung (Fresnel) über onBeforeCompile: Deckkraft = Grund + Rand · (1 − |n·v|)³.
//    Die Mitte bleibt klar (die Spur wird nicht verschleiert), der Rand wird sichtbar. Der einzige Shader-Eingriff einer Szene.
// 3. Quetschfuß: Glasfuß mit Drahtdurchführungen am Ende des Halses.
// Alles hängt am Bausatz der Bühne (geteilte Geometrien und Materialien, beim Entsorgen der Bühne freigegeben).
import { BufferGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, type IUniform } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { drehkoerper, type Bausatz, type Profil } from "./bausatz";
import { materialSatz } from "./material";

/** Glasmaterial mit Fresnel-Rand: Kopfzeile `rand` regelt die Stärke des Randes, `opacity` die Grunddeckkraft */
export interface GlasMaterial extends MeshBasicMaterial { userData: { rand: IUniform<number> } }

/**
 * Glasmaterial einer Bühne (ein Material je Schlüssel). Alle Glasteile einer Szene teilen es, sonst gäbe es mehrere Shader.
 * Deckkraft am Rand = `opacity` + `rand` · (1 − |n·v|)³ (n Normale, v Blickrichtung).
 */
export function glasMaterial(bs: Bausatz, schluessel = "glas-fresnel"): GlasMaterial {
  return bs.material(schluessel, () => {
    const rand: IUniform<number> = { value: 0.35 };
    const m = new MeshBasicMaterial({ color: 0xaed8ff, transparent: true, opacity: 0.05, depthWrite: false });
    // zwei Zusatzgrößen für den Rand: Normale und Blickvektor im Kamerasystem
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uRand = rand;
      shader.vertexShader = shader.vertexShader
        .replace("void main() {", "varying vec3 vGN;\nvarying vec3 vGV;\nvoid main() {")
        .replace("#include <project_vertex>", "#include <project_vertex>\n  vGN = normalize( normalMatrix * normal );\n  vGV = -mvPosition.xyz;");
      shader.fragmentShader = shader.fragmentShader
        .replace("void main() {", "uniform float uRand;\nvarying vec3 vGN;\nvarying vec3 vGV;\nvoid main() {")
        .replace("vec4 diffuseColor = vec4( diffuse, opacity );",
          "float gF = 1.0 - abs( dot( normalize( vGN ), normalize( vGV ) ) );\n  vec4 diffuseColor = vec4( diffuse, opacity + uRand * gF * gF * gF );");
    };
    m.customProgramCacheKey = () => "glas-fresnel-1";
    m.userData.rand = rand;
    return m as GlasMaterial;
  }) as GlasMaterial;
}

/** Stil des Glases setzen: Grunddeckkraft, Randstärke, Farbe (z. B. Realansicht 0,05 / 0,4, Schema 0,16 / 0,12) */
export function glasStil(m: GlasMaterial, opt: { deckkraft: number; rand: number; farbe?: number }) {
  m.opacity = opt.deckkraft;
  m.userData.rand.value = opt.rand;
  if (opt.farbe !== undefined) m.color.setHex(opt.farbe);
}

// ---------------------------------------------------------------------------------------------------------------------------------------
// Profile (Radius, Höhe), Laufrichtung von unten nach oben: Außenseite zeigt nach außen
// ---------------------------------------------------------------------------------------------------------------------------------------

export interface KolbenProfilOpt {
  /** Kugelradius in m (Fadenstrahlrohr 0,08) */
  radius: number;
  /** Radius des Halses in m: Die Kugel ist unten offen, wo der Hals ansetzt (0 = Kugel unten geschlossen) */
  halsRadius?: number;
  /** Punkte entlang der Kugel (Standard 16, bei schwachem Gerät weniger) */
  punkte?: number;
  /** Pumpspitze (Glasnase) oben (Standard true) */
  pumpspitze?: boolean;
}

/**
 * Profil der Glaskugel mit Pumpspitze. Ohne Hals geschlossen, mit Hals unten offen (der Hals folgt als eigenes Profil, damit er im Schema
 * ausgeblendet werden kann). Rund 20 Punkte.
 */
export function kolbenProfil(opt: KolbenProfilOpt): [number, number][] {
  const R = opt.radius, n = opt.punkte ?? 16;
  const rh = opt.halsRadius ?? 0;
  const spitze = opt.pumpspitze !== false;
  const rs = spitze ? Math.min(0.05 * R, 0.0045) : 0; // Radius der Pumpspitze
  const t0 = rh > 0 ? Math.asin(rh / R) : 0;
  const t1 = Math.PI - (rs > 0 ? Math.asin(rs / R) : 0);
  const p: [number, number][] = [];
  if (rh === 0) p.push([0, -R]);
  for (let i = 0; i <= n; i++) {
    const t = t0 + ((t1 - t0) * i) / n;
    if (rh === 0 && i === 0) continue;
    p.push([R * Math.sin(t), -R * Math.cos(t)]);
  }
  if (spitze) {
    const y0 = R * Math.sqrt(1 - (rs / R) ** 2);
    p.push([rs, y0 + 0.0055], [rs * 0.82, y0 + 0.0085], [rs * 0.35, y0 + 0.0102], [0, y0 + 0.0106]);
  } else p.push([0, R]);
  return p;
}

/** Profil des Halses: unten abgerundet geschlossen, oben offen in der Kugel (Radius `halsRadius`). `oben` = Höhe der Kugelöffnung */
export function halsProfil(opt: { halsRadius: number; oben: number; unten: number }): [number, number][] {
  const r = opt.halsRadius, u = opt.unten;
  return [[0, u], [0.4 * r, u + 0.0012], [0.73 * r, u + 0.0045], [0.93 * r, u + 0.0095], [r, u + 0.0155], [r, opt.oben]];
}

export interface GlasteilOpt {
  /** Schlüssel für das Teilen der Geometrie (Standard aus den Profilpunkten) */
  schluessel?: string;
  /** Segmente um den Umfang (Standard 40, bei schwachem Gerät 28) */
  segmente?: number;
}

/** Glaskörper aus einem Profil: ein Mesh (ein Draw Call), Material geteilt, `renderOrder` 5 wie die übrigen Glasflächen. Dreiecke: (Punkte − 1) · Segmente · 2 */
export function glasteil(bs: Bausatz, profil: Profil, opt: GlasteilOpt = {}): Mesh {
  const seg = opt.segmente ?? bs.seg(40, 28);
  const key = opt.schluessel ?? profil.map((p) => `${p[0].toFixed(4)},${p[1].toFixed(4)}`).join(";");
  const geo = bs.geometrie(`glasteil:${seg}:${key}`, () => drehkoerper(profil, seg, { hart: false }));
  const m = new Mesh(geo, glasMaterial(bs));
  m.renderOrder = 5;
  return m;
}

export interface QuetschfussOpt {
  /** Radius des Halses innen in m (der Fuß ist etwas schmaler) */
  halsRadius: number;
  /** Höhe der Unterseite des Fußes in m */
  unten: number;
  /** x- und z-Lage der drei Durchführungen relativ zur Achse (Standard: Mitte und zwei seitlich) */
  seiten?: number;
}

/**
 * Quetschfuß: eingeschmolzene Glasscheibe im Hals mit konischer Schulter und drei Drahtdurchführungen (Messing). Mitte ist der Halter der Kanone.
 * Ursprung auf der Achse des Halses (y = 0 im Gruppen-Koordinatensystem ist `unten`). Rund 300 Dreiecke, 2 Draw Calls.
 */
export function quetschfuss(bs: Bausatz, opt: QuetschfussOpt): Group {
  const ms = materialSatz(bs);
  const r = opt.halsRadius * 0.92;
  const seg = bs.seg(24, 16);
  const glas = bs.geometrie(`quetschfuss:${r.toFixed(4)}:${seg}`, () => drehkoerper(
    [[0, 0], [r * 0.9, 0], [r, 0.0016], [r, 0.0075], [r * 0.62, 0.0125], [r * 0.24, 0.0152], [r * 0.2, 0.019], [0, 0.019]], seg, { hart: false }));
  const pins = bs.geometrie(`quetschfuss-pins:${r.toFixed(4)}`, () => {
    const dx = opt.seiten ?? r * 0.55;
    const teile: BufferGeometry[] = [];
    for (const [x, hoch] of [[0, 0.019], [-dx, 0.0165], [dx, 0.0165]] as const) {
      // Durchführung: Draht nach unten aus dem Fuß heraus (bis zum Sockel) und ein kurzer Stummel nach oben
      const c = new CylinderGeometry(0.0007, 0.0007, 0.026 + hoch, 6, 1);
      c.translate(x, -0.013 + hoch / 2, 0);
      teile.push(c.toNonIndexed());
    }
    return mergeGeometries(teile)!;
  });
  const g = new Group();
  g.position.y = opt.unten;
  g.add(new Mesh(glas, ms.isolierung(0x566676)), new Mesh(pins, ms.messing));
  return g;
}

// ---------------------------------------------------------------------------------------------------------------------------------------
// Waagerechte Röhre (Franck-Hertz): Zylinder mit gewölbten Enden und Pumpspitze, Achse = y (der Aufrufer dreht das Mesh um z, damit die Achse nach x zeigt)
// ---------------------------------------------------------------------------------------------------------------------------------------

export interface RohrProfilOpt {
  /** Radius des Zylinders in m */
  radius: number;
  /** halbe Länge des geraden Teils in m */
  halb: number;
  /** Tiefe der Wölbung an jedem Ende in m (Halbellipse) */
  kuppe: number;
  /** Punkte je Wölbung (Standard 8) */
  punkte?: number;
  /** Pumpspitze (Glasnase) am oberen Ende, also bei +y (Standard true) */
  pumpspitze?: boolean;
}

/** Profil einer Röhre mit gewölbten Enden (unten glatt geschlossen, oben mit Pumpspitze). Läuft von unten nach oben, Außenseite zeigt nach außen */
export function rohrProfil(opt: RohrProfilOpt): [number, number][] {
  const R = opt.radius, h = opt.halb, k = opt.kuppe, n = opt.punkte ?? 8;
  const rs = opt.pumpspitze === false ? 0 : Math.min(0.09 * R, 0.0032);
  const p: [number, number][] = [];
  for (let i = 0; i <= n; i++) { const t = (i / n) * (Math.PI / 2); p.push([R * Math.sin(t), -(h + k * Math.cos(t))]); }
  const tEnde = rs > 0 ? Math.acos(rs / R) : Math.PI / 2;
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * tEnde;
    if (i === 0) { p.push([R, h]); continue; }
    p.push([R * Math.cos(t), h + k * Math.sin(t)]);
  }
  if (rs > 0) {
    const y0 = h + k * Math.sin(tEnde);
    p.push([rs, y0 + 0.0045], [rs * 0.82, y0 + 0.0075], [rs * 0.35, y0 + 0.0092], [0, y0 + 0.0096]);
  } else p.push([0, h + k]);
  return p;
}
