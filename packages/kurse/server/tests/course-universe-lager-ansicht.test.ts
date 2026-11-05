import test from "node:test";
import assert from "node:assert/strict";
import { createExecution, createState, taskForCase } from "../../src/course/engine.ts";
import { instantiateWorld } from "../../src/course/worldVariants.ts";
import { lagerTasks } from "../../src/course/universes/lagerTasks.ts";
import type { LagerSetup, LagerState } from "../../src/course/universes/lager.ts";
import {
  crateHeight,
  layoutFor,
  placementsOf,
  poseOf,
  sceneBox,
  touchedTop,
} from "../../src/ui/course/universes/lager3d.ts";

/** All states of the reference run, with the setup of the round. */
function states(task: Parameters<typeof createExecution>[0]) {
  const list: LagerState[] = [createState(task).universe as LagerState];
  const iterator = createExecution(task, task.solution);
  for (let next = iterator.next(); ; next = iterator.next()) {
    list.push(structuredClone((next.value as { universe: LagerState }).universe));
    if (next.done) break;
  }
  return list;
}

test("lager-ansicht: every state of every reference run has a sane, collision free layout", () => {
  for (const source of lagerTasks) {
    const rounds = [
      ...source.cases!.map((_, index) => taskForCase(source, index)),
      instantiateWorld(source, 3),
      instantiateWorld(source, 11),
    ];
    for (const task of rounds) {
      const setup = task.universeSetup as LagerSetup;
      const trace = states(task);
      const layout = layoutFor(setup, trace[0]);
      const box = sceneBox(layout);
      for (const state of trace) {
        const pose = poseOf(layout, state);
        for (const value of [pose.x, pose.y, pose.z, pose.grip, pose.hold])
          assert.ok(Number.isFinite(value), `${source.id}: pose`);
        assert.ok(pose.x >= box.min.x && pose.x <= box.max.x, `${source.id}: gripper x`);
        assert.ok(pose.y < layout.railY - 0.2, `${source.id}: gripper below the rail`);
        const places = placementsOf(layout, state);
        let top = 0;
        for (const place of places) {
          const height = crateHeight(layout, place.value) * place.scale;
          assert.ok(place.x >= box.min.x && place.x <= box.max.x, `${source.id}: crate x`);
          assert.ok(place.z >= box.min.z && place.z <= box.max.z, `${source.id}: crate z`);
          assert.ok(place.y >= 0 && place.y + height < layout.railY, `${source.id}: crate y`);
          if (place.x <= layout.xMax + 0.01) top = Math.max(top, place.y + height);
        }
        // No two crates occupy the same space.
        for (let i = 0; i < places.length; i++)
          for (let j = i + 1; j < places.length; j++) {
            const a = places[i],
              b = places[j];
            if (Math.abs(a.x - b.x) < 0.2 && Math.abs(a.z - b.z) < 0.2) {
              const ha = crateHeight(layout, a.value) * a.scale,
                hb = crateHeight(layout, b.value) * b.scale;
              assert.ok(a.y + ha <= b.y + 0.001 || b.y + hb <= a.y + 0.001, `${source.id}: crates overlap`);
            }
          }
        // Outside the tower the carried crate hangs above every crate.
        if (!(state.tower && state.tower.at >= 0) && state.held) {
          const bottom = pose.y - 0.07 - crateHeight(layout, state.held) * pose.hold;
          assert.ok(bottom >= top - 0.001, `${source.id}: held crate ${state.held} bottom ${bottom} top ${top}`);
        }
        assert.ok(Number.isFinite(touchedTop(layout, state)));
      }
    }
  }
});

test("lager-ansicht: the tower is a binary tree, children below their parent", () => {
  const task = lagerTasks.find((item) => item.id === "baum-inorder")!;
  const setup = { ...(task.universeSetup as LagerSetup), tower: { depth: 4, values: [] } };
  const layout = layoutFor(setup, createState({ ...task, universeSetup: setup }).universe as LagerState);
  const nodes = layout.tower!.nodes;
  assert.equal(nodes.length, 15);
  for (let i = 1; i < nodes.length; i++) {
    const parent = nodes[Math.floor((i - 1) / 2)];
    assert.ok(nodes[i].y < parent.y, "child lower");
    assert.ok(i % 2 === 1 ? nodes[i].x < parent.x : nodes[i].x > parent.x, "left child left");
  }
  // Leaves have the same distance and nothing overlaps.
  const leaves = nodes.slice(7).map((node) => node.x);
  for (let i = 1; i < leaves.length; i++) assert.ok(leaves[i] - leaves[i - 1] > 0.9);
  assert.ok(nodes[0].y < layout.railY - 1);
});

test("lager-ansicht: the first chapter keeps its row layout", () => {
  const task = lagerTasks.find((item) => item.id === "lager-schwerste-kiste")!;
  const layout = layoutFor(task.universeSetup as LagerSetup, createState(task).universe as LagerState);
  assert.equal(layout.tower, null);
  assert.equal(layout.aux, 0);
  assert.equal(layout.beltSlot, -1);
  // The gripper rides high enough to carry the tallest crate over the others.
  assert.ok(layout.railY >= 3.4 && layout.restY >= 2.35);
  assert.ok(Math.abs(crateHeight(layout, 5) - (0.45 + 0.09 * 5)) < 1e-9);
});
