import * as THREE from "three";
import { mesh, type Kit } from "./kit";
import type { AssetDef } from "./types";

/** Funkeln beim Einsammeln: sieben Teilchen, die die Animation verteilt, skaliert und dreht. */
export type SparkleRig = { group: THREE.Group };

function burst(kit: Kit, make: (i: number) => { geometry: THREE.BufferGeometry; color: string }) {
  const group = new THREE.Group();
  for (let i = 0; i < 7; i++) {
    const { geometry, color } = make(i);
    const part = mesh(geometry, kit.mat(color, { emissive: "#d29239", emissiveIntensity: 0.5 }));
    part.castShadow = false;
    group.add(part);
  }
  return { group };
}

export const sparkleAsset: AssetDef<Record<string, never>, SparkleRig> = {
  id: "sparkle",
  label: "Funkeln",
  defaultVariant: "a",
  reason: "Goldene Kristalle wie bisher: kurz, klar, ohne Ablenkung.",
  variants: [
    {
      id: "a",
      label: "Goldene Kristalle",
      note: "Kleine Oktaeder",
      build: (kit) => burst(kit, () => ({ geometry: kit.geo("sparkA", () => new THREE.OctahedronGeometry(0.038)), color: "#f5cb72" })),
    },
    {
      id: "b",
      label: "Vierzackige Sterne",
      note: "Flache goldene Sterne",
      build: (kit) =>
        burst(kit, () => ({
          geometry: kit.geo("sparkB", () => {
            const shape = new THREE.Shape();
            for (let i = 0; i < 8; i++) {
              const r = i % 2 ? 0.02 : 0.062;
              const a = (i / 8) * Math.PI * 2;
              if (i) shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
              else shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
            }
            shape.closePath();
            const g = new THREE.ExtrudeGeometry(shape, { depth: 0.014, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 1 });
            g.translate(0, 0, -0.007);
            return g;
          }),
          color: "#f5cb72",
        })),
    },
    {
      id: "c",
      label: "Bunte Kügelchen",
      note: "Kleine Kugeln in Gold, Rosa, Flieder und Creme",
      build: (kit) =>
        burst(kit, (i) => ({
          geometry: kit.geo("sparkC", () => new THREE.SphereGeometry(0.032, 8, 6)),
          color: ["#f5cb72", "#e9879f", "#b88ec2", "#fbf3e0"][i % 4],
        })),
    },
  ],
  demo: { params: {}, ground: "none", states: [{ label: "Funkeln", apply: () => {} }] },
};
