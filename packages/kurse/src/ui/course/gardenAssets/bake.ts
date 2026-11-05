import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * Leistung der Gartenwelt: starre Teile (Bodenfelder, Eis, Steine, Kiesel, Bäume ...) werden nach dem Aufbau je Material
 * zu einem einzigen Netz zusammengefasst, statt jedes Teil einzeln zu zeichnen. Aussehen und Schatten bleiben gleich:
 * Die Eckpunkte stehen schon an ihrem Weltplatz, Material, Schattenwurf und Zeichenreihenfolge sind Teil des Schlüssels.
 */

/** Teile, die nie zusammengefasst werden (benannt, mit Nutzdaten, beweglich, durchscheinend, gespiegelt ...). */
function bakeable(mesh: THREE.Mesh) {
  if (!mesh.visible || mesh.name !== "" || Object.keys(mesh.userData).length > 0) return false;
  if ((mesh as THREE.InstancedMesh).isInstancedMesh || (mesh as THREE.SkinnedMesh).isSkinnedMesh) return false;
  if (Array.isArray(mesh.material) || mesh.geometry.groups.length > 0) return false;
  const surface = mesh.material;
  // Durchscheinendes wird nach Abstand sortiert; die Reihenfolge soll sich nicht ändern.
  if (surface.transparent) return false;
  if (mesh.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender) return false;
  if (Object.keys(mesh.geometry.morphAttributes).length > 0) return false;
  return true;
}

const signature = (geometry: THREE.BufferGeometry) =>
  Object.keys(geometry.attributes)
    .sort()
    .map((name) => {
      const a = geometry.attributes[name];
      return `${name}:${a.itemSize}:${a.normalized ? 1 : 0}:${a.array.constructor.name}`;
    })
    .join(",") + (geometry.index ? "|i" : "|n");

export type BakeStats = { before: number; after: number };

/**
 * Fasst alle starren Netze unterhalb von `roots` zusammen und legt die Ergebnisse unter `into` ab. `into` muss starr sein
 * (seine Weltmatrix wird einmal gelesen), die Teile unter den Wurzeln dürfen beliebig verschachtelt sein. Was `keep`
 * zurückgibt (Gruppe oder Netz), bleibt samt allem darunter unberührt (bewegliche Teile).
 */
export function bakeStatic(
  roots: THREE.Object3D[],
  into: THREE.Object3D,
  keep: (object: THREE.Object3D) => boolean = () => false,
): BakeStats {
  const found: THREE.Mesh[] = [];
  let total = 0;
  const visit = (object: THREE.Object3D) => {
    if (!object.visible || keep(object)) return;
    const mesh = object as THREE.Mesh;
    if (mesh.isMesh) {
      total++;
      if (bakeable(mesh)) found.push(mesh);
      return;
    }
    object.children.forEach(visit);
  };
  roots.forEach(visit);
  into.updateWorldMatrix(true, false);
  roots.forEach((root) => root.updateWorldMatrix(true, true));
  const inverse = new THREE.Matrix4().copy(into.matrixWorld).invert();
  const placed = new THREE.Matrix4();
  const batches = new Map<string, THREE.Mesh[]>();
  for (const mesh of found) {
    // Gespiegelte Teile (negative Skalierung) drehen die Flächenrichtung: nicht zusammenfassen.
    if (mesh.matrixWorld.determinant() < 0) continue;
    const key = [
      (mesh.material as THREE.Material).uuid,
      mesh.castShadow ? 1 : 0,
      mesh.receiveShadow ? 1 : 0,
      mesh.renderOrder,
      mesh.frustumCulled ? 1 : 0,
      signature(mesh.geometry),
    ].join("|");
    const list = batches.get(key);
    if (list) list.push(mesh);
    else batches.set(key, [mesh]);
  }
  let after = total - found.length;
  const merged: THREE.Mesh[] = [];
  for (const list of batches.values()) {
    if (list.length < 2) {
      after += list.length;
      continue;
    }
    const geometries = list.map((mesh) => {
      const copy = mesh.geometry.clone();
      placed.multiplyMatrices(inverse, mesh.matrixWorld);
      return copy.applyMatrix4(placed);
    });
    const geometry = mergeGeometries(geometries, false);
    geometries.forEach((copy) => copy.dispose());
    if (!geometry) {
      after += list.length;
      continue;
    }
    const first = list[0];
    const result = new THREE.Mesh(geometry, first.material);
    result.castShadow = first.castShadow;
    result.receiveShadow = first.receiveShadow;
    result.renderOrder = first.renderOrder;
    result.frustumCulled = first.frustumCulled;
    result.matrixAutoUpdate = false;
    merged.push(result);
    list.forEach((mesh) => mesh.removeFromParent());
    after++;
  }
  merged.forEach((result) => into.add(result));
  // Leere Gruppen (die Hülle eines Feldes, dessen Teile jetzt im großen Netz liegen) wegräumen.
  const prune = (object: THREE.Object3D): boolean => {
    if (keep(object)) return false;
    [...object.children].forEach((child) => {
      if (prune(child)) object.remove(child);
    });
    return object.type === "Group" && object.children.length === 0 && object.name === "";
  };
  roots.forEach((root) => {
    if (root.parent && prune(root)) root.removeFromParent();
  });
  return { before: total, after };
}

/**
 * Starre Teile müssen ihre Matrizen nicht mehr in jedem Bild neu berechnen: Matrix einmal setzen, dann ruhen lassen.
 * Bewegliche Teile (`keep`) und alles darunter bleiben unberührt.
 */
export function freezeStatic(roots: THREE.Object3D[], keep: (object: THREE.Object3D) => boolean = () => false) {
  const visit = (object: THREE.Object3D) => {
    if (keep(object)) return;
    object.updateMatrix();
    object.matrixAutoUpdate = false;
    object.children.forEach(visit);
  };
  roots.forEach((root) => {
    root.updateWorldMatrix(true, true);
    visit(root);
  });
}

/**
 * Teile, die sich nur über ihre Gruppe oder ihre Skalierung bewegen (Wellenringe, Schilfhalme), als ein InstancedMesh je
 * Geometrie, Material und Schattenwurf zeichnen. Das ursprüngliche Netz bleibt als reiner Träger der Ortsangabe bestehen
 * (nicht mehr in der Szene); `update()` überträgt dessen aktuelle Weltlage in die Instanz.
 */
export class InstancedProxies {
  readonly group = new THREE.Group();
  private entries: { holder: THREE.Object3D; proxy: THREE.Mesh; batch: THREE.InstancedMesh; index: number }[] = [];
  private batches: THREE.InstancedMesh[] = [];
  private scratch = new THREE.Matrix4();
  private inverse = new THREE.Matrix4();

  /** `into`: Elternobjekt der Instanzen (starr); die Instanzmatrizen gelten in dessen Koordinaten. */
  constructor(proxies: THREE.Mesh[], into: THREE.Object3D) {
    this.group.name = "instanced-parts";
    into.add(this.group);
    this.group.matrixAutoUpdate = false;
    const groups = new Map<string, THREE.Mesh[]>();
    for (const proxy of proxies) {
      const key = [
        proxy.geometry.uuid,
        (proxy.material as THREE.Material).uuid,
        proxy.castShadow ? 1 : 0,
        proxy.receiveShadow ? 1 : 0,
        proxy.renderOrder,
      ].join("|");
      const list = groups.get(key);
      if (list) list.push(proxy);
      else groups.set(key, [proxy]);
    }
    for (const list of groups.values()) {
      const first = list[0];
      const batch = new THREE.InstancedMesh(first.geometry, first.material, list.length);
      batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      batch.castShadow = first.castShadow;
      batch.receiveShadow = first.receiveShadow;
      batch.renderOrder = first.renderOrder;
      // Die Instanzen wandern; die Hülle der Geometrie würde sie fälschlich ausblenden.
      batch.frustumCulled = false;
      batch.matrixAutoUpdate = false;
      this.group.add(batch);
      this.batches.push(batch);
      list.forEach((proxy, index) => {
        const holder = proxy.parent!;
        this.entries.push({ holder, proxy, batch, index });
      });
    }
    // Träger aus der Szene nehmen, ihre Eltern merken wir uns oben.
    for (const { proxy } of this.entries) proxy.parent?.remove(proxy);
    into.updateWorldMatrix(true, false);
    this.inverse.copy(into.matrixWorld).invert();
    this.update();
  }

  update() {
    for (const { holder, proxy, batch, index } of this.entries) {
      holder.updateWorldMatrix(true, false);
      proxy.updateMatrix();
      this.scratch.multiplyMatrices(this.inverse, holder.matrixWorld).multiply(proxy.matrix);
      batch.setMatrixAt(index, this.scratch);
    }
    for (const batch of this.batches) batch.instanceMatrix.needsUpdate = true;
  }
}
