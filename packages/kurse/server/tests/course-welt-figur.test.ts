import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { buildRider, buildTurtle, PEN_DOWN, PEN_UP } from "../../src/ui/course/universes/turtle3d.ts";
import { gesteWirkung, GESTE_DAUER, type Geste } from "../../src/ui/course/universes/weltFigur.ts";

/** Blickrichtung der Schildkrötenansicht (TurtleView: VIEW) */
const VIEW = new THREE.Vector3(0, 1.5, 0.7);

/** Alle Eckpunkte der Netze unter `root` im Raum der Szene, entlang der Blickrichtung auf die Papierebene (y = 0) projiziert. */
function projected(root: THREE.Object3D, view: THREE.Vector3) {
  root.updateWorldMatrix(true, true);
  const out: THREE.Vector2[] = [];
  const p = new THREE.Vector3();
  root.traverse((object) => {
    const mesh = object as THREE.Mesh;
    const position = mesh.geometry?.getAttribute?.("position");
    if (!position) return;
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
      out.push(new THREE.Vector2(p.x - (view.x / view.y) * p.y, p.z - (view.z / view.y) * p.y));
    }
  });
  return out;
}

test("Reiter auf der Schildkröte: bleibt bei jeder Blickrichtung im Umriss des Panzers (verdeckt keine Linien)", () => {
  // Umriss des Panzers in der Ansicht: der Rand der Unterseite (Radius 7,4 in Höhe 1,6), entlang der Blickrichtung verschoben
  const centre = new THREE.Vector2(0, -(VIEW.z / VIEW.y) * 1.6);
  const RADIUS = 7.4 + 2.8; // Reiter darf bis gut ein Drittel des Radius überstehen (Linien liegen über dem Panzer, die Schildkröte wird groß dargestellt)
  const pen = new THREE.Group();
  let worst = 0;
  for (const lift of [0, 1]) {
   for (const lean of [0, 0.85, -0.85]) {
    for (const gesture of [null, "jubel"] as (Geste | null)[]) {
      for (let heading = 0; heading < 360; heading += 15) {
        const turtle = buildTurtle();
        const scene = new THREE.Scene();
        scene.add(turtle.group, pen);
        const rider = buildRider(turtle, { reduced: () => true });
        turtle.group.rotation.y = (-heading * Math.PI) / 180;
        turtle.pen.position.y = PEN_DOWN - 0.4 + lift * (PEN_UP - PEN_DOWN);
        rider.holdPen(lift);
        rider.steer(lean, heading);
        if (gesture) rider.figur.play(gesture);
        for (const point of projected(rider.figur.group, VIEW)) worst = Math.max(worst, point.distanceTo(centre));
        rider.figur.dispose();
      }
    }
   }
  }
  assert.ok(worst <= RADIUS, `Reiter ragt ${(worst - 7.4).toFixed(2)} über den Panzerrand (erlaubt 2,8)`);
});

test("Reiter: die Pfote bleibt am Stift, gesenkt wie gehoben", () => {
  const turtle = buildTurtle();
  new THREE.Scene().add(turtle.group);
  const rider = buildRider(turtle, { reduced: () => true });
  for (const lift of [0, 0.25, 0.5, 0.75, 1]) {
    turtle.pen.position.y = PEN_DOWN - 0.4 + lift * (PEN_UP - PEN_DOWN);
    const miss = rider.holdPen(lift);
    assert.ok(miss < 1.1, `Pfote ${miss.toFixed(2)} vom Stift entfernt bei Hub ${lift}`);
  }
});

test("Gesten: ohne Bewegung stehen sie in Endhaltung, mit Bewegung beginnen und enden sie in Ruhe", () => {
  for (const kind of Object.keys(GESTE_DAUER) as Geste[]) {
    const still = gesteWirkung(kind, 0, true);
    const moved = Math.abs(still.headPitch) + Math.abs(still.headRoll) + still.armWeight;
    assert.ok(moved > 0.1, `${kind}: reduzierte Bewegung zeigt die Haltung`);
    assert.equal(still.hop, 0, `${kind}: kein Hüpfen bei reduzierter Bewegung`);
    for (const t of [0, GESTE_DAUER[kind]]) {
      const w = gesteWirkung(kind, t);
      assert.deepEqual([w.headPitch, w.headRoll, w.squint, w.armWeight, w.hop], [0, 0, 0, 0, 0], `${kind} bei ${t} s in Ruhe`);
    }
  }
});

/* ---------------------------------------------------------------- Malroboter */
import { buildMaler } from "../../src/ui/course/universes/malerFigur3d.ts";
import { figurPlatz, frischesGedaechtnis, reaktionFuer } from "../../src/ui/course/universes/pixelReaktion.ts";
import { getTask } from "../../src/course/tasks.ts";
import { createState } from "../../src/course/engine.ts";
import { pixel, type PixelSetup, type PixelState } from "../../src/course/universes/pixel.ts";

test("Malroboter: die Figur steht nie über Leinwand und Rahmen (alle Plätze, Größen, Gesten)", () => {
  const view = new THREE.Vector3(0, 1, 0.55);
  const MARGIN = 0.8;
  for (const [cols, rows] of [[3, 3], [7, 3], [9, 5], [12, 12]]) {
    for (const mode of ["rechts", "unten"] as const) {
      for (const gesture of [null, "nicken", "schief", "applaus"] as const) {
        const maler = buildMaler(["black", "red"], { reduced: () => true });
        new THREE.Scene().add(maler.group);
        maler.place(mode, cols, rows, MARGIN);
        if (gesture) maler.figur.play(gesture);
        const halfW = cols / 2 + MARGIN,
          halfD = rows / 2 + MARGIN;
        for (const p of projected(maler.group, view)) {
          const inside = Math.abs(p.x) < halfW - 0.02 && Math.abs(p.y) < halfD - 0.02;
          assert.ok(!inside, `${mode} ${cols}x${rows} ${gesture}: Punkt (${p.x.toFixed(2)}, ${p.y.toFixed(2)}) über der Leinwand`);
        }
        maler.figur.dispose();
      }
    }
  }
});

test("Malroboter: Platz der Figur nach Fläche (schmal: aus, breit: rechts, hoch: unten)", () => {
  assert.equal(figurPlatz(250, 400), "aus");
  assert.equal(figurPlatz(900, 150), "aus");
  assert.equal(figurPlatz(900, 500), "rechts");
  assert.equal(figurPlatz(390, 560), "unten");
});

test("Malroboter: Nicken nur bei jedem dritten richtigen Feld, schiefer Kopf bei jedem zweiten falschen, Applaus beim fertigen Bild", () => {
  const task = getTask("pixel-erster-strich")!;
  const setup = task.universeSetup as PixelSetup;
  let state = createState(task).universe as PixelState;
  const memory = frischesGedaechtnis();
  const step = (name: string, ...args: string[]) => {
    const from = structuredClone(state);
    pixel.run(state, name, args, setup);
    return reaktionFuer(from, state, setup, memory);
  };
  assert.equal(step("goUp"), null, "Fahren löst nichts aus");
  assert.equal(step("goDown"), null);
  assert.equal(step("paint", "red"), "schief", "falsche Farbe: Kopf schief");
  assert.equal(step("paint", "black"), "nicken", "erstes richtiges Feld");
  assert.equal(step("goRight"), null);
  assert.equal(step("paint", "black"), null, "zweites richtiges Feld: keine Reaktion");
  assert.equal(step("goRight"), null);
  assert.equal(step("paint", "black"), "nicken", "drittes richtiges Feld");
  assert.equal(step("goRight"), null);
  assert.equal(step("paint", "black"), "applaus", "Bild fertig");
  state = createState(task).universe as PixelState;
});
