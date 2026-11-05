import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { material } from "./stage3d";

/**
 * The crane of the Greifarm-Lager, reduced to a few large parts so the
 * silhouette reads at once:
 *  - portal: four posts, two girders along x with a bright rail on top, end ties;
 *  - twin-girder bridge along z; its end trucks stand ON the girder rails;
 *  - the trolley (yellow) stands ON the bridge rails; its mast is a two part
 *    telescope hanging between the two bridge girders;
 *  - the gripper: a head with two jaws that close around a crate.
 * No two faces of different parts lie in one plane (no z-fighting): inner parts
 * are inset or overlap by a few millimetres.
 *
 * Gripper origin: the underside of the head. A crate held by the gripper hangs
 * with its top HANG below the origin.
 */
export const HANG = 0.07;

export interface CraneOptions {
  xLeft: number;
  xRight: number;
  zBack: number;
  zFront: number;
  railY: number;
}

const rounded = (w: number, h: number, d: number, r = 0.025) =>
  new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2));

export class Crane {
  readonly trolley = new THREE.Group();
  readonly slider = new THREE.Group();
  readonly gripper = new THREE.Group();
  /** Crates held by the gripper hang from here. */
  readonly holder = new THREE.Group();
  private mast: THREE.Mesh;
  private jaws: THREE.Mesh[] = [];
  private arms: THREE.Mesh[] = [];
  readonly railY: number;

  constructor(
    scene: THREE.Scene,
    options: CraneOptions,
  ) {
    const R = (this.railY = options.railY);
    const { xLeft, xRight, zBack, zFront } = options;
    const steel = material("#2d58a8", { roughness: 0.45, metalness: 0.4 });
    const steelDark = material("#1f3f7e", { roughness: 0.5, metalness: 0.4 });
    const bridgeSteel = material("#3f68b4", {
      roughness: 0.45,
      metalness: 0.4,
    });
    const mastSteel = material("#4a76c4", { roughness: 0.4, metalness: 0.45 });
    const rail = material("#b8c4d8", { roughness: 0.35, metalness: 0.6 });
    const yellow = material("#e3a72f", { roughness: 0.55, metalness: 0.15 });
    const light = material("#9db4d8", { roughness: 0.45, metalness: 0.35 });
    const dark = material("#2c3a55", { roughness: 0.5, metalness: 0.4 });
    // The posts and girder at the front would hide the shelf: translucent, one box each.
    const ghost = material("#2d58a8", {
      roughness: 0.5,
      metalness: 0.3,
      transparent: true,
      opacity: 0.42,
    });
    ghost.depthWrite = false;
    const part = (
      geometry: THREE.BufferGeometry,
      surface: THREE.Material,
      parent: THREE.Object3D,
      position: [number, number, number],
      shadow = true,
    ) => {
      const object = new THREE.Mesh(geometry, surface);
      object.position.set(...position);
      object.castShadow = shadow;
      object.receiveShadow = true;
      parent.add(object);
      return object;
    };

    // ---- portal
    const postHeight = R - 0.1;
    const postGeometry = rounded(0.2, postHeight, 0.2, 0.025);
    for (const x of [xLeft, xRight])
      for (const z of [zBack, zFront]) {
        const front = z === zFront;
        const post = part(
          postGeometry,
          front ? ghost : steel,
          scene,
          [x, postHeight / 2, z],
          !front,
        );
        if (front) post.renderOrder = 2;
      }
    const length = xRight - xLeft + 0.2;
    const cx = (xLeft + xRight) / 2;
    const girder = rounded(length, 0.2, 0.2, 0.02);
    const strip = new THREE.BoxGeometry(length - 0.1, 0.03, 0.08);
    for (const z of [zBack, zFront]) {
      const front = z === zFront;
      const g = part(girder, front ? ghost : steel, scene, [cx, R, z], !front);
      if (front) g.renderOrder = 2;
      part(strip, rail, scene, [cx, R + 0.115, z], false);
    }
    // End ties join the girders into a frame (inset, so no face is shared with a girder).
    const tie = rounded(0.16, 0.16, zFront - zBack, 0.02);
    for (const x of [xLeft, xRight])
      part(tie, steelDark, scene, [x, R, (zBack + zFront) / 2]);

    // ---- bridge: two girders along z on two end trucks that stand on the rails
    const span = zFront - zBack;
    const zMid = (zBack + zFront) / 2;
    const truck = rounded(0.95, 0.16, 0.38, 0.03);
    for (const z of [zBack, zFront])
      part(truck, yellow, this.trolley, [0, R + 0.21, z]);
    const beam = rounded(0.2, 0.16, span, 0.02);
    const beamRail = new THREE.BoxGeometry(0.07, 0.03, span - 0.2);
    for (const x of [-0.32, 0.32]) {
      part(beam, bridgeSteel, this.trolley, [x, R + 0.37, zMid]);
      part(beamRail, rail, this.trolley, [x, R + 0.465, zMid], false);
    }

    // ---- trolley on the bridge rails (moves along z), telescopic mast between the girders
    part(rounded(1.0, 0.16, 0.56, 0.035), yellow, this.slider, [
      0,
      R + 0.56,
      0,
    ]);
    part(
      new THREE.CylinderGeometry(0.21, 0.21, 0.95, 24),
      steelDark,
      this.slider,
      [0, R + 0.075, 0],
    );
    this.mast = part(
      new THREE.CylinderGeometry(0.14, 0.14, 1, 24),
      mastSteel,
      this.slider,
      [0, 0, 0],
    );

    // ---- gripper
    this.slider.add(this.gripper);
    part(rounded(0.62, 0.14, 0.5, 0.03), light, this.gripper, [0, 0.01, 0]);
    const armGeometry = new THREE.BoxGeometry(1, 0.08, 0.2);
    const jawGeometry = rounded(0.1, 0.42, 0.5, 0.025);
    for (const side of [-1, 1]) {
      this.arms.push(
        part(armGeometry, dark, this.gripper, [0, 0.02, 0], false),
      );
      this.jaws.push(
        part(jawGeometry, dark, this.gripper, [side * 0.5, -0.17, 0]),
      );
    }
    this.gripper.add(this.holder);
    this.trolley.add(this.slider);
    scene.add(this.trolley);
    this.setJaw(0.9, 0.5);
  }

  /** open: 0 = closed on a crate of this width … 1 = wide open. */
  setJaw(width: number, open: number) {
    const half = width / 2 + 0.05 + open * 0.22;
    [-1, 1].forEach((side, i) => {
      this.jaws[i].position.x = side * half;
      // The arm joins the head (half width 0.31) with the jaw.
      const inner = 0.28;
      const arm = this.arms[i];
      arm.scale.x = Math.max(half - inner, 0.01);
      arm.position.x = side * (inner + arm.scale.x / 2);
    });
  }

  /** Position of the whole gripper below the trolley. */
  setPose(x: number, y: number, z: number, grip: number) {
    this.trolley.position.x = x;
    this.slider.position.z = z;
    this.gripper.position.y = y;
    this.gripper.scale.setScalar(grip);
    const top = this.railY - 0.35;
    const bottom = y + 0.05 * grip;
    const length = Math.max(top - bottom, 0.01);
    this.mast.scale.y = length;
    this.mast.position.y = bottom + length / 2;
  }
}
