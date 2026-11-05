import * as THREE from "three";
import { createCloth } from "./gardenAssets/kit";

/** Dreieckiger Wimpel (Standardgröße), dessen ganze linke Kante am Mast sitzt. */
export const createFlagGeometry = () => createCloth(0.36, 0.22, "pennant");

/** Ambient wind follows real time independently of program execution. */
export class WorldWind {
  private reeds: {
    root: THREE.Group;
    x: number;
    z: number;
    phase: number;
  }[];
  private cloths: { geometry: THREE.BufferGeometry; rest: Float32Array; width: number }[];

  /** `cloths`: Tücher mit der Aufhängekante bei x = 0 und der Weite in `userData.width` (siehe `createCloth`). */
  constructor(
    reeds: THREE.Group[],
    cloths: THREE.BufferGeometry | THREE.BufferGeometry[],
  ) {
    this.reeds = reeds.map((root, i) => ({
      root,
      x: root.rotation.x,
      z: root.rotation.z,
      phase: root.position.x * 0.8 + root.position.z * 0.6 + i * 0.35,
    }));
    this.cloths = [cloths].flat().map((geometry) => {
      geometry.computeBoundingSphere();
      // Allow the cloth to flutter beyond its resting plane without being culled.
      geometry.boundingSphere!.radius += 0.06;
      return {
        geometry,
        rest: new Float32Array(geometry.getAttribute("position").array),
        width: (geometry.userData.width as number | undefined) ?? 0.36,
      };
    });
  }

  update(time: number, reducedMotion: boolean) {
    const breeze = 0.75 + Math.sin(time * 0.8) * 0.25;
    for (const { root, x, z, phase } of this.reeds) {
      const sway = reducedMotion
        ? 0
        : (0.065 + Math.sin(time * 1.5 + phase) * 0.03) * breeze;
      root.rotation.x = x + sway * 0.35;
      root.rotation.z = z - sway;
    }
    for (const { geometry, rest, width } of this.cloths) {
      const position = geometry.getAttribute("position") as THREE.BufferAttribute;
      for (let i = 0; i < position.count; i++) {
        const x = rest[i * 3];
        const y = rest[i * 3 + 1];
        if (reducedMotion || x === 0) {
          position.setY(i, y);
          position.setZ(i, rest[i * 3 + 2]);
          continue;
        }
        const u = x / width;
        const wave = Math.sin(time * 2.2 - u * 5);
        position.setY(i, y + wave * 0.008 * u);
        position.setZ(
          i,
          (wave * 0.027 + Math.sin(time * 4.7 - u * 9 + y * 5) * 0.012) *
            u *
            breeze,
        );
      }
      position.needsUpdate = true;
      geometry.computeVertexNormals();
    }
  }
}
