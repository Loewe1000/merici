import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import {
  NutrottoAnimation,
  type NutrottoRig,
} from "../../src/ui/course/NutrottoAnimation.ts";
import { createState } from "../../src/course/engine.ts";
import { legacyTasks as tasks } from "../../src/course/tasks.ts";

/** Eine Karotte auf dem Nachbarfeld wird aufgenommen (die ältere Sammelbewegung; Nutrottos eigenes Feld prüft nutria-visuals). */
const pickupAhead = (ready: ReturnType<typeof createState>) => ({
  ...ready,
  steps: 1,
  status: "running" as const,
  collected: ["2,3"],
});

function fixture(reducedMotion = false) {
  const group = () => new THREE.Group();
  const pair = () => [group(), group()];
  const rig: NutrottoRig = {
    group: group(),
    body: group(),
    head: group(),
    eyes: pair(),
    pupils: pair(),
    ears: pair(),
    arms: pair(),
    elbows: pair(),
    legs: pair(),
    scarf: group(),
    tail: [],
  };
  rig.group.add(rig.body);
  rig.body.add(rig.head);
  rig.eyes.forEach((eye, i) => {
    rig.head.add(eye);
    eye.add(rig.pupils[i]);
  });
  rig.arms.forEach((arm, i) => {
    arm.position.set((i ? 1 : -1) * 0.258, 0.285, -0.018);
    rig.elbows[i].position.y = -0.17;
    arm.add(rig.elbows[i]);
    rig.body.add(arm);
  });
  const carrots = new Map(
    tasks[2].carrots.map(({ x, z }) => [`${x},${z}`, group()]),
  );
  const ready = createState(tasks[2]);
  const changes: boolean[] = [];
  const animation = new NutrottoAnimation(
    rig,
    carrots,
    group(),
    0,
    0,
    ready,
    reducedMotion,
    (value) => changes.push(value),
  );
  return { animation, rig, carrots, ready, changes };
}

test("walking crushes the carrot under the arriving foot and reset restores its shape", () => {
  const { animation, carrots, ready } = fixture();
  const key = "2,3";
  animation.observe({
    ...ready,
    x: 2,
    steps: 1,
    crushed: [key],
    status: "running",
  });
  animation.update(0.2, 0.2, 1);
  assert.equal(
    carrots.get(key)!.scale.y,
    1,
    "the carrot stands until Nutrotto reaches it",
  );
  animation.update(0.44, 0.64, 1);
  animation.update(0, 0.64, 1);
  assert.ok(carrots.get(key)!.scale.y < 0.2);
  assert.equal(
    carrots.get(key)!.visible,
    true,
    "the destroyed carrot remains visible",
  );
  assert.equal(animation.isBusy, false);
  animation.observe(ready);
  assert.equal(carrots.get(key)!.scale.y, 1);
});

test("building and toggling a switch animate the paws before releasing the next program step", () => {
  for (const stateChange of [
    { built: ["2,3"] },
    { activated: ["ufer-tor"] },
    { serviced: ["station-1"], cargo: 1 },
  ]) {
    const { animation, rig, ready, changes } = fixture();
    animation.observe({
      ...ready,
      ...stateChange,
      steps: 1,
      status: "running",
    });
    assert.equal(animation.isBusy, true);
    animation.update(0.2, 0.2, 1);
    assert.ok(rig.arms[0].rotation.x > 0.1);
    animation.update(1, 1.2, 1);
    assert.equal(animation.isBusy, false);
    assert.deepEqual(changes, [true, false]);
    animation.observe(ready);
    assert.equal(rig.group.position.x, ready.x);
  }
});

test("a collected carrot remains visible during the reach and is pulled toward Nutrotto before disappearing", () => {
  const { animation, carrots, ready, changes } = fixture();
  animation.observe(pickupAhead(ready));
  assert.equal(animation.isBusy, true);
  animation.update(0.1, 0.1, 1);
  assert.equal(carrots.get("2,3")!.visible, true);
  animation.update(0.5, 0.6, 1);
  assert.ok(
    carrots.get("2,3")!.position.x < 2 && carrots.get("2,3")!.position.x > 1,
  );
  assert.ok(carrots.get("2,3")!.position.y > 0.1);
  animation.update(1, 1.6, 1);
  animation.update(0, 1.6, 1);
  assert.equal(carrots.get("2,3")!.visible, false);
  assert.deepEqual(changes, [true, false]);
  animation.observe(ready);
  assert.equal(carrots.get("2,3")!.visible, true);
  assert.equal(carrots.get("2,3")!.position.x, 2);
});

test("reset cancels a pickup and restores both Nutrotto and the carrot immediately", () => {
  const { animation, carrots, rig, ready } = fixture();
  animation.observe(pickupAhead(ready));
  animation.update(0.65, 0.65, 1);
  animation.observe(ready);
  animation.update(2, 2.65, 1);
  assert.equal(animation.isBusy, false);
  assert.equal(carrots.get("2,3")!.visible, true);
  assert.equal(carrots.get("2,3")!.position.x, 2);
  assert.equal(rig.group.position.x, ready.x);
});

test("queued moves finish in order, and changing speed takes effect in the active move", () => {
  const { animation, rig, ready, changes } = fixture();
  animation.observe({ ...ready, x: 2, steps: 1, status: "running" });
  animation.observe({ ...ready, x: 3, steps: 2, status: "running" });
  animation.update(0.1, 0.1, 0.5);
  assert.ok(rig.group.position.x > 1 && rig.group.position.x < 2);
  animation.update(0.2, 0.3, 4);
  assert.equal(rig.group.position.x, 2);
  assert.equal(animation.isBusy, true);
  animation.update(0.2, 0.5, 4);
  assert.equal(rig.group.position.x, 3);
  assert.equal(animation.isBusy, false);
  assert.deepEqual(changes, [true, false]);
});

test("reduced motion applies actions instantly without blocking execution", () => {
  const { animation, carrots, rig, ready, changes } = fixture(true);
  animation.observe(pickupAhead(ready));
  assert.equal(carrots.get("2,3")!.visible, false);
  animation.observe({
    ...ready,
    x: 2,
    direction: 0,
    steps: 2,
    status: "running",
    collected: ["2,3"],
  });
  assert.equal(rig.group.position.x, 2);
  assert.equal(rig.group.rotation.y, 0);
  assert.equal(animation.isBusy, false);
  assert.deepEqual(changes, []);
});

test("idle eyes lead the head, look both ways and blink without changing the world position", () => {
  const { animation, rig, ready, changes } = fixture();
  animation.update(0.016, 0.7, 1);
  const firstEye = rig.pupils[0].position.x;
  const firstHead = Math.abs(rig.head.rotation.y);
  animation.update(0.016, 1.2, 1);
  assert.ok(firstEye > 0.01, "eyes start the glance first");
  assert.ok(firstHead < Math.abs(rig.head.rotation.y) / 2);
  assert.ok(rig.head.rotation.y < -0.2);
  animation.update(0.016, 7, 1);
  assert.ok(rig.pupils[0].position.x < -0.01);
  assert.ok(rig.head.rotation.y > 0.2);
  assert.ok(Math.abs(rig.head.rotation.x) > 0.03);

  let closures = 0;
  let wasClosed = false;
  for (let t = 0; t < 24; t += 0.02) {
    animation.update(0.02, t, 1);
    const closed = rig.eyes[0].scale.y < 0.25;
    if (closed && !wasClosed) closures++;
    wasClosed = closed;
    for (const pupil of rig.pupils) {
      assert.ok(Math.abs(pupil.position.x) <= 0.022);
      assert.ok(Math.abs(pupil.position.y) <= 0.016);
    }
    assert.equal(rig.group.position.x, ready.x);
    assert.equal(rig.group.position.z, ready.z);
    assert.equal(rig.group.rotation.y, (-ready.direction * Math.PI) / 2);
    assert.equal(animation.isBusy, false);
  }
  assert.ok(closures >= 5, "idle includes occasional blinks");
  assert.deepEqual(changes, []);
});

test("a pickup smoothly brings an idle glance back to the carrot", () => {
  const { animation, rig, ready } = fixture();
  animation.update(0.016, 2, 1);
  const lookingAway = rig.head.rotation.y;
  animation.observe(pickupAhead(ready));
  animation.update(0.016, 2.016, 1);
  assert.ok(Math.abs(rig.head.rotation.y) < Math.abs(lookingAway));
  assert.ok(Math.abs(rig.head.rotation.y - lookingAway) < 0.05);
  animation.update(0.6, 2.616, 1);
  assert.ok(Math.abs(rig.head.rotation.y) < 0.01);
  assert.ok(Math.abs(rig.pupils[0].position.x) < 0.002);
  assert.ok(rig.head.rotation.x > 0.25, "head follows the reach");
});

test("idle is independent of playback speed and remains still with reduced motion", () => {
  const normal = fixture();
  const fast = fixture();
  const reduced = fixture(true);
  for (const time of [0.7, 2.79, 7, 11.59, 18]) {
    normal.animation.update(0.016, time, 0.5);
    fast.animation.update(0.016, time, 4);
    reduced.animation.update(0.016, time, 1);
    assert.deepEqual(
      normal.rig.head.rotation.toArray(),
      fast.rig.head.rotation.toArray(),
    );
    assert.deepEqual(
      normal.rig.pupils[0].position,
      fast.rig.pupils[0].position,
    );
    assert.ok(
      reduced.rig.head.rotation
        .toArray()
        .slice(0, 3)
        .every((v) => v === 0),
    );
    assert.equal(reduced.rig.pupils[0].position.length(), 0);
    assert.equal(reduced.rig.eyes[0].scale.y, 1);
  }
});
