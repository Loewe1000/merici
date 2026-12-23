/**
 * Leistung der Gartenwelt: Alle einfarbigen Einzelteile (Nutrotto, Karotten, Jungtiere, Tore, Schilf …) werden in EINEM
 * Aufruf gezeichnet. Jedes Teil ist ein „Knochen“ eines gemeinsamen Netzes: Es behält sein Objekt samt Bewegung,
 * Größe und Sichtbarkeit, nur gezeichnet wird es über den Verbund. Farbe, Rauheit, Metall und Leuchten stehen in den
 * Ecken. Durchscheinendes (Staub, Blasen, Kontaktschatten) bildet je Deckkraft einen eigenen Verbund.
 */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

type Teil = THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;

/** Nur einfarbige, unverformte Teile mit festem Material; alles andere zeichnet weiterhin für sich. */
function passt(o: THREE.Object3D): o is Teil {
  const m = o as Teil;
  if (!m.isMesh || (m as unknown as THREE.InstancedMesh).isInstancedMesh || (m as unknown as THREE.SkinnedMesh).isSkinnedMesh) return false;
  const s = m.material;
  if (Array.isArray(s) || !s.isMeshStandardMaterial || (s as THREE.MeshPhysicalMaterial).isMeshPhysicalMaterial) return false;
  if (s.map || s.userData.eigen) return false;
  // Eigene Eckenprogramme (Landschaft, Eis) zeichnen selbst.
  if (s.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile) return false;
  if (m.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender || m.customDepthMaterial || m.renderOrder !== 0) return false;
  const ort = m.geometry.attributes.position as THREE.BufferAttribute;
  // Geometrien, die sich beim Laufen verformen (Schwanz, Arme, Tuch), zeichnen selbst; Platten zählen nur vom Drehen beim Bau als geändert.
  return ort.usage !== THREE.DynamicDrawUsage && (ort.version === 0 || m.geometry.type === "ExtrudeGeometry") && Object.keys(m.geometry.morphAttributes).length === 0;
}

const NULL = new THREE.Matrix4().makeScale(0, 0, 0);

/** Knochenmatrizen direkt aus den Teilen; Unsichtbares (auch über Eltern) schrumpft auf einen Punkt. */
class TeileSkelett extends THREE.Skeleton {
  private teile: THREE.Object3D[];
  constructor(teile: THREE.Object3D[]) {
    super(teile as unknown as THREE.Bone[], teile.map(() => new THREE.Matrix4()));
    this.teile = teile;
  }
  override update() {
    const { teile, boneMatrices } = this;
    if (!teile || !boneMatrices) return;
    for (let i = 0; i < teile.length; i++) {
      let zu: THREE.Object3D | null = teile[i];
      while (zu?.visible) zu = zu.parent;
      (zu ? NULL : teile[i].matrixWorld).toArray(boneMatrices, i * 16);
    }
    if (this.boneTexture) this.boneTexture.needsUpdate = true;
  }
}

function verbundMaterial(vorbild: THREE.MeshStandardMaterial) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: vorbild.side, flatShading: vorbild.flatShading, transparent: vorbild.transparent, opacity: vorbild.opacity, depthWrite: vorbild.depthWrite });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float rauheit; attribute vec4 glanz; varying float vRauheit; varying vec4 vGlanz;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvRauheit = rauheit; vGlanz = glanz;")
      // Normalen über die Kofaktoren: gestreckte Kugeln bleiben richtig beleuchtet
      .replace("#include <skinnormal_vertex>", "mat3 lage = mat3(boneMatX); objectNormal = mat3(cross(lage[1], lage[2]), cross(lage[2], lage[0]), cross(lage[0], lage[1])) * objectNormal * sign(dot(lage[0], cross(lage[1], lage[2])) + 1e-20);");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vRauheit; varying vec4 vGlanz;")
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = vRauheit;")
      .replace("#include <metalnessmap_fragment>", "float metalnessFactor = vGlanz.a;")
      .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += vGlanz.rgb;");
  };
  m.customProgramCacheKey = () => "garten-verbund";
  return m;
}

/**
 * Fasst alles Passende unter `wurzel` zusammen und hängt den Verbund dort ein. Liefert `auffrischen`: Three.js überträgt
 * Lage und Sichtbarkeit nur einmal je Bild, vor einem zweiten Durchgang (Bild-im-Bild) muss sie von Hand nachgezogen werden.
 */
export function verbinden(wurzel: THREE.Object3D) {
  wurzel.updateMatrixWorld(true);
  const gruppen = new Map<string, Teil[]>();
  wurzel.traverse((o) => {
    if (!passt(o) || o.matrixWorld.determinant() < 0) return;
    const s = o.material;
    const schluessel = [o.castShadow, o.receiveShadow, s.side, s.flatShading, s.transparent ? s.opacity : 1, s.depthWrite].join("|");
    (gruppen.get(schluessel) ?? gruppen.set(schluessel, []).get(schluessel)!).push(o);
  });
  const skelette: TeileSkelett[] = [];
  for (const teile of gruppen.values()) {
    const ecken = teile.reduce((n, t) => n + (t.geometry.index?.count ?? t.geometry.attributes.position.count), 0);
    const ort = new Float32Array(ecken * 3),
      normale = new Float32Array(ecken * 3),
      farbe = new Float32Array(ecken * 3),
      rauheit = new Float32Array(ecken),
      glanz = new Uint8Array(ecken * 4),
      knochen = new Uint16Array(ecken * 4),
      gewicht = new Uint8Array(ecken * 4);
    let k = 0;
    teile.forEach((t, nr) => {
      const g = t.geometry;
      if (!g.attributes.normal) g.computeVertexNormals();
      const { position: p, normal: n, color: c } = g.attributes;
      const { color, roughness, vertexColors, emissive, emissiveIntensity, metalness } = t.material;
      const licht = [emissive.r, emissive.g, emissive.b].map((wert) => Math.min(255, wert * emissiveIntensity * 255)).concat(metalness * 255);
      const zahlEcken = g.index?.count ?? p.count;
      for (let i = 0; i < zahlEcken; i++, k++) {
        const e = g.index ? g.index.getX(i) : i;
        ort.set([p.getX(e), p.getY(e), p.getZ(e)], k * 3);
        normale.set([n.getX(e), n.getY(e), n.getZ(e)], k * 3);
        farbe.set(vertexColors && c ? [color.r * c.getX(e), color.g * c.getY(e), color.b * c.getZ(e)] : [color.r, color.g, color.b], k * 3);
        rauheit[k] = roughness;
        glanz.set(licht, k * 4);
        knochen[k * 4] = nr;
        gewicht[k * 4] = 255;
      }
      // Das Original bleibt als Träger von Lage und Sichtbarkeit in der Szene, gezeichnet wird es nicht mehr.
      t.layers.mask = 0;
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(ort, 3));
    g.setAttribute("normal", new THREE.BufferAttribute(normale, 3));
    g.setAttribute("color", new THREE.BufferAttribute(farbe, 3));
    g.setAttribute("rauheit", new THREE.BufferAttribute(rauheit, 1));
    g.setAttribute("glanz", new THREE.BufferAttribute(glanz, 4, true));
    g.setAttribute("skinIndex", new THREE.BufferAttribute(knochen, 4));
    g.setAttribute("skinWeight", new THREE.BufferAttribute(gewicht, 4, true));
    const netz = new THREE.SkinnedMesh(g, verbundMaterial(teile[0].material));
    netz.name = "verbund";
    const skelett = new TeileSkelett(teile);
    skelette.push(skelett);
    netz.bind(skelett, new THREE.Matrix4());
    netz.castShadow = teile[0].castShadow;
    netz.receiveShadow = teile[0].receiveShadow;
    netz.frustumCulled = false;
    wurzel.add(netz);
  }
  return () => skelette.forEach((skelett) => skelett.update());
}

/** Legt starre Netze mit gleichem Material (Eisfelder) zu einem Netz unter `wurzel` zusammen. */
export function verschmelzen(teile: THREE.Mesh[], wurzel: THREE.Object3D) {
  const nach = new Map<THREE.Material, THREE.Mesh[]>();
  for (const t of teile) (nach.get(t.material as THREE.Material) ?? nach.set(t.material as THREE.Material, []).get(t.material as THREE.Material)!).push(t);
  for (const [material, liste] of nach) {
    if (liste.length < 2) continue;
    const formen = liste.map((t) => {
      t.updateWorldMatrix(true, false);
      return t.geometry.clone().applyMatrix4(t.matrixWorld);
    });
    const netz = new THREE.Mesh(mergeGeometries(formen)!, material);
    formen.forEach((form) => form.dispose());
    netz.castShadow = liste[0].castShadow;
    netz.receiveShadow = liste[0].receiveShadow;
    liste.forEach((t) => t.removeFromParent());
    wurzel.add(netz);
  }
}

/** Starre Teile berechnen ihre Lage nur einmal. */
export function festhalten(teile: THREE.Object3D[]) {
  for (const teil of teile)
    teil.traverse((o) => {
      o.updateMatrix();
      o.matrixAutoUpdate = false;
    });
}
