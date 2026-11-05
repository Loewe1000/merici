import test from "node:test";
import assert from "node:assert/strict";
import { OrthographicCamera, Vector3 } from "three";
import { lessonBounds, fitLessonView } from "../../src/course/worldFraming.ts";
import { TASKS } from "../../src/course/tasks.ts";
import { instantiateWorld } from "../../src/course/worldVariants.ts";

test("lesson framing contains every assigned playable cell and water interaction across the course", () => {
  for (const base of TASKS)
    for (const seed of [0, 17, 8351]) {
      const task = instantiateWorld(base, seed);
      const bounds = lessonBounds(task);
      const offsetX =
        (Math.max(...task.world.map((row) => row.length)) - 1) / 2;
      const offsetZ = (task.world.length - 1) / 2;
      const meaningful = [
        task.start,
        task.goal,
        ...task.carrots,
        ...(task.bridges ?? []),
        ...(task.stations ?? []).map((item) => item.position),
        ...(task.switches ?? []).flatMap((item) => [
          item.position,
          ...item.gates,
        ]),
      ];
      for (const point of meaningful)
        assert.ok(
          bounds.containsPoint(
            new Vector3(point.x - offsetX, 0.15, point.z - offsetZ),
          ),
          `${task.id}: interaction outside framing`,
        );
      const centre = bounds.getCenter(new Vector3());
      centre.y = 0.3;
      const camera = new OrthographicCamera(-6, 6, 6, -6, 0.1, 100);
      camera.position.set(centre.x + 9, 11.3, centre.z + 12);
      camera.lookAt(centre);
      camera.updateMatrixWorld(true);
      for (const aspect of [0.7, 1, 1.6, 2.7]) {
        Object.assign(
          camera,
          fitLessonView(bounds, camera.matrixWorldInverse, aspect),
        );
        camera.zoom = 1.06;
        camera.updateProjectionMatrix();
        for (const x of [bounds.min.x, bounds.max.x])
          for (const y of [bounds.min.y, bounds.max.y])
            for (const z of [bounds.min.z, bounds.max.z]) {
              const point = new Vector3(x, y, z).project(camera);
              assert.ok(
                Math.abs(point.x) <= 1 && Math.abs(point.y) <= 1,
                `${task.id}, ${aspect}: bounds clipped`,
              );
            }
      }
    }
});
