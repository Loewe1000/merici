import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { createFlagGeometry, WorldWind } from "../../src/ui/course/WorldWind.ts";

function fixture() {
  const reed = new THREE.Group();
  reed.position.set(2, 0.115, -1);
  reed.rotation.set(0.04, 0, 0.1);
  const tip = new THREE.Object3D();
  tip.position.y = 0.55;
  reed.add(tip);
  const flag = createFlagGeometry();
  const resting = new Float32Array(flag.getAttribute("position").array);
  return { reed, tip, flag, resting, wind: new WorldWind([reed], flag) };
}

test("flag cloth ripples while every vertex attached to the mast stays fixed", () => {
  const { flag, resting, wind } = fixture();
  const position = flag.getAttribute("position");
  let moved = false;
  for (const time of [0, 0.8, 2.4, 7, 50]) {
    wind.update(time, false);
    for (let i = 0; i < position.count; i++) {
      if (resting[i * 3] === 0) {
        assert.equal(position.getX(i), 0);
        assert.equal(position.getY(i), resting[i * 3 + 1]);
        assert.equal(position.getZ(i), 0);
      } else if (Math.abs(position.getZ(i)) > 0.01) moved = true;
      const point = new THREE.Vector3().fromBufferAttribute(position, i);
      assert.ok(flag.boundingSphere!.containsPoint(point));
    }
    assert.ok(
      Array.from(flag.getAttribute("normal").array).every(Number.isFinite),
    );
  }
  assert.equal(moved, true);
});

test("reed tips sway while their roots stay planted and their parts stay together", () => {
  const { wind, reed, tip } = fixture();
  const planted = reed.position.clone();
  wind.update(1, false);
  reed.updateWorldMatrix(true, true);
  const first = tip.getWorldPosition(new THREE.Vector3());
  wind.update(3, false);
  reed.updateWorldMatrix(true, true);
  const next = tip.getWorldPosition(new THREE.Vector3());
  assert.ok(first.distanceTo(next) > 0.005);
  assert.ok(Math.abs(reed.rotation.z - 0.1) < 0.1);
  assert.deepEqual(reed.position.toArray(), planted.toArray());
  assert.deepEqual(tip.position.toArray(), [0, 0.55, 0]);
});

test("reduced motion restores a still flag and resting reed after wind", () => {
  const { wind, flag, resting, reed } = fixture();
  wind.update(2, false);
  for (const time of [3, 20, 200]) {
    wind.update(time, true);
    assert.deepEqual(flag.getAttribute("position").array, resting);
    assert.equal(reed.rotation.x, 0.04);
    assert.equal(reed.rotation.z, 0.1);
  }
});
