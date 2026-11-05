import test from "node:test";
import assert from "node:assert/strict";
import { TASKS } from "../../src/course/tasks.ts";
import { lessonBounds, overviewTilePx } from "../../src/course/worldFraming.ts";
import {
  CAMERA_STORAGE_KEY,
  MIN_READABLE_TILE_PX,
  resolveCamera,
  taskTurnsOrSenses,
  type CameraPrefs,
  eyeFov,
  eyePosition,
  PIP_FADE_MS,
  PIP_HIDDEN,
  PIP_HOLD_MS,
  pipFade,
  type PipFade,
  type CameraPhase,
  pipFrame,
  pipInner,
  readCameraPrefs,
  shortestAngle,
  writeCameraPrefs,
} from "../../src/ui/course/worldCamera.ts";

const memory = (value?: string) => {
  const data = new Map<string, string>();
  if (value !== undefined) data.set(CAMERA_STORAGE_KEY, value);
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, next: string) => void data.set(key, next),
  };
};

test("the camera choice round-trips and falls back to automatic", () => {
  const auto = { mode: "auto", pip: "auto" };
  const store = memory();
  assert.deepEqual(readCameraPrefs(store), auto);
  writeCameraPrefs({ mode: "follow", pip: "on" }, store);
  assert.deepEqual(readCameraPrefs(store), { mode: "follow", pip: "on" });
  writeCameraPrefs({ mode: "overview", pip: "off" }, store);
  assert.deepEqual(readCameraPrefs(store), { mode: "overview", pip: "off" });
  assert.deepEqual(readCameraPrefs(memory("{kaputt")), auto);
  assert.deepEqual(readCameraPrefs(memory('{"mode":"fliegen","pip":1}')), auto);
  // Alte Stände: „Übersicht ohne Bild-im-Bild“ war der Standard, nicht eine Wahl.
  assert.deepEqual(readCameraPrefs(memory('{"mode":"overview","pip":false}')), auto);
  assert.deepEqual(readCameraPrefs(memory('{"mode":"follow","pip":true}')), {
    mode: "follow",
    pip: "on",
  });
  assert.deepEqual(readCameraPrefs(memory('{"mode":"nutrotto","pip":false}')), {
    mode: "nutrotto",
    pip: "auto",
  });
  const broken = {
    getItem: () => {
      throw new Error("gesperrt");
    },
    setItem: () => {
      throw new Error("voll");
    },
  };
  assert.deepEqual(readCameraPrefs(broken), auto);
  assert.doesNotThrow(() =>
    writeCameraPrefs({ mode: "nutrotto", pip: "auto" }, broken),
  );
});

const pick = (id: string) => TASKS.find((task) => task.id === id)!;
const auto: CameraPrefs = { mode: "auto", pip: "auto" };

test("only lessons with turns or sensors get picture-in-picture", () => {
  const withTurns = TASKS.filter((task) => taskTurnsOrSenses(task));
  const without = TASKS.filter(
    (task) => (!task.universe || task.universe === "garten") && !taskTurnsOrSenses(task),
  );
  assert.ok(withTurns.length > 0 && without.length > 0);
  assert.equal(taskTurnsOrSenses({ available: ["move", "collect"], solution: [] }), false);
  assert.equal(taskTurnsOrSenses({ available: ["move", "left"] }), true);
  assert.equal(
    taskTurnsOrSenses({
      available: ["move", "left", "if"],
      solution: [{ type: "move" }, { type: "collect" }],
    }),
    false,
  );
  assert.equal(
    taskTurnsOrSenses({
      solution: [
        { type: "while", condition: { kind: "sensor", sensor: "frontClear" }, body: [{ type: "move" }] },
      ],
    }),
    true,
  );
  assert.equal(taskTurnsOrSenses({ solution: [{ type: "repeat", body: [{ type: "right" }] }] }), true);
});

test("automatic camera: overview while building, overview or follow while running, then it holds", () => {
  const base = { turnsOrSenses: true, tilePx: 50 };
  // Bild-im-Bild ist die Einstellung (bei Drehen/Sensoren an); sichtbar wird es nur im Lauf (pipFade).
  assert.deepEqual(resolveCamera({ ...base, prefs: auto, phase: "build" }), {
    mode: "overview",
    pip: true,
  });
  assert.deepEqual(resolveCamera({ ...base, prefs: auto, phase: "run" }), {
    mode: "overview",
    pip: true,
  });
  assert.deepEqual(
    resolveCamera({ ...base, turnsOrSenses: false, prefs: auto, phase: "run" }),
    { mode: "overview", pip: false },
  );
  // Welt zu groß: folgen.
  assert.equal(
    resolveCamera({ ...base, tilePx: MIN_READABLE_TILE_PX - 1, prefs: auto, phase: "run" }).mode,
    "follow",
  );
  assert.equal(
    resolveCamera({ ...base, tilePx: MIN_READABLE_TILE_PX, prefs: auto, phase: "run" }).mode,
    "overview",
  );
  // Danach bleibt die Ansicht, bis neu gebaut wird.
  const held = { mode: "follow", pip: true } as const;
  assert.deepEqual(resolveCamera({ ...base, prefs: auto, phase: "after", held }), held);
  assert.deepEqual(resolveCamera({ ...base, prefs: auto, phase: "build", held }), {
    mode: "overview",
    pip: true,
  });
  assert.deepEqual(resolveCamera({ ...base, prefs: auto, phase: "after" }), {
    mode: "overview",
    pip: true,
  });
});

test("the learner's choice wins over the automatic camera", () => {
  const base = { turnsOrSenses: true, tilePx: 10, phase: "run" as const };
  assert.deepEqual(resolveCamera({ ...base, prefs: { mode: "overview", pip: "off" } }), {
    mode: "overview",
    pip: false,
  });
  assert.deepEqual(resolveCamera({ ...base, prefs: { mode: "overview", pip: "auto" } }), {
    mode: "overview",
    pip: true,
  });
  assert.deepEqual(
    resolveCamera({ ...base, phase: "build", prefs: { mode: "follow", pip: "on" } }),
    { mode: "follow", pip: true },
  );
  // Nutrottos Sicht groß: nie als Standard, nie mit zweitem Bild.
  assert.deepEqual(resolveCamera({ ...base, prefs: { mode: "nutrotto", pip: "on" } }), {
    mode: "nutrotto",
    pip: false,
  });
  for (const phase of ["build", "run", "after"] as const)
    assert.notEqual(resolveCamera({ ...base, phase, prefs: auto }).mode, "nutrotto");
});

test("the overview scale shrinks with the world and with the view", () => {
  const small = overviewTilePx(lessonBounds(pick("erste-schritte")), 716, 324);
  const large = overviewTilePx(lessonBounds(pick("gartenraster")), 716, 324);
  assert.ok(small > large);
  assert.ok(large >= MIN_READABLE_TILE_PX, "desktop: Gärten passen lesbar");
  assert.ok(overviewTilePx(lessonBounds(pick("gartenraster")), 340, 220) < MIN_READABLE_TILE_PX);
  assert.ok(small > MIN_READABLE_TILE_PX);
});

test("the eye sits ahead of the body in the viewing direction", () => {
  const north = eyePosition(2, 0, 3, 0);
  assert.ok(north.z < 3 && Math.abs(north.x - 2) < 1e-9);
  const east = eyePosition(2, 0, 3, -Math.PI / 2);
  assert.ok(east.x > 2 && Math.abs(east.z - 3) < 1e-9);
  assert.ok(north.y > 1);
});

test("the field of view stays between 50 and 75 degrees and angles wrap the short way", () => {
  for (const aspect of [0.4, 1, 1.78, 3]) {
    const fov = eyeFov(aspect);
    assert.ok(fov >= 50 && fov <= 75);
  }
  assert.ok(Math.abs(shortestAngle(Math.PI * 2 + 0.1) - 0.1) < 1e-9);
  assert.ok(Math.abs(shortestAngle(-Math.PI * 1.5) - Math.PI / 2) < 1e-9);
});

test("the picture-in-picture sits bottom right inside the visible area", () => {
  const focus = { x: 0, y: 0, width: 740, height: 380 };
  const frame = pipFrame(focus);
  assert.ok(frame.width / focus.width > 0.25 && frame.width / focus.width < 0.32);
  assert.ok(frame.x + frame.width <= focus.width && frame.y + frame.height <= focus.height);
  const phone = pipFrame({ x: 0, y: 0, width: 366, height: 320 });
  assert.ok(phone.width >= 150 && phone.width <= 183);
  const inner = pipInner(frame);
  assert.ok(inner.width < frame.width && inner.x > frame.x);
});

/** Spielt eine Folge von Phasen im Takt von 50 ms durch und gibt die Deckkraft je Bild zurück. */
function fadeRun(phases: CameraPhase[], wanted = true, reduced = false) {
  let state: PipFade = PIP_HIDDEN;
  const levels: number[] = [];
  let now = 1000;
  for (const phase of phases) {
    state = pipFade(state, { phase, wanted, now, deltaMs: 50, reduced });
    levels.push(state.level);
    now += 50;
  }
  return levels;
}
const repeatPhase = (phase: CameraPhase, ms: number) => Array<CameraPhase>(Math.ceil(ms / 50)).fill(phase);

test("picture-in-picture shows only while the program runs, even when switched on", () => {
  // Stillstand und vor dem Start: ausgeblendet, obwohl eingeschaltet.
  assert.ok(fadeRun(repeatPhase("build", 2000)).every((level) => level === 0));
  assert.ok(fadeRun(repeatPhase("after", 2000)).every((level) => level === 0));
  // Ausgeschaltet bleibt es auch im Lauf weg.
  assert.ok(fadeRun(repeatPhase("run", 1000), false).every((level) => level === 0));
  // Beim Start blendet es weich ein (nicht schlagartig) und ist nach der Einblendzeit voll da.
  const run = fadeRun(repeatPhase("run", 1000));
  assert.ok(run[0] > 0 && run[0] < 1, "weich");
  assert.ok(run.every((level, i) => i === 0 || level >= run[i - 1]), "wächst nur");
  assert.equal(run.at(-1), 1);
  assert.ok(run.findIndex((level) => level === 1) * 50 <= PIP_FADE_MS + 50);
});

test("picture-in-picture stays briefly after the end, then fades out; step mode keeps it for the whole session", () => {
  const frames = [...repeatPhase("run", 500), ...repeatPhase("after", PIP_HOLD_MS + PIP_FADE_MS + 400)];
  const levels = fadeRun(frames);
  const endIndex = repeatPhase("run", 500).length;
  // Nach dem Ende bleibt es noch voll sichtbar ...
  const holdFrames = Math.floor(PIP_HOLD_MS / 50) - 1;
  assert.ok(levels.slice(endIndex, endIndex + holdFrames).every((level) => level === 1), "steht kurz");
  // ... und blendet danach weich aus bis 0.
  const after = levels.slice(endIndex + holdFrames);
  assert.ok(after.some((level) => level > 0 && level < 1), "weich aus");
  assert.equal(levels.at(-1), 0);
  // Schritt-Modus: Der Lauf bleibt „run“, auch zwischen den Schritten, es flackert nichts.
  const stepping = fadeRun(repeatPhase("run", 20000));
  assert.ok(stepping.slice(10).every((level) => level === 1));
  // Ein neuer Lauf während des Nachhaltens bricht das Ausblenden ab.
  const again = fadeRun([...repeatPhase("run", 300), ...repeatPhase("after", 300), ...repeatPhase("run", 300)]);
  assert.equal(again.at(-1), 1);
  assert.ok(again.slice(6).every((level) => level === 1), "ein neuer Lauf hält das Bild");
  // Zurücksetzen (Phase „Bauen“) blendet sofort aus, ohne Nachhalten.
  const reset = fadeRun([...repeatPhase("run", 500), ...repeatPhase("build", 500)]);
  assert.equal(reset.at(-1), 0);
  assert.ok(reset.slice(10 + 6).every((level) => level === 0));
});

test("with reduced motion the picture-in-picture switches without fading", () => {
  const levels = fadeRun(
    [...repeatPhase("run", 200), ...repeatPhase("after", PIP_HOLD_MS + 200)],
    true,
    true,
  );
  assert.ok(levels.every((level) => level === 0 || level === 1));
  assert.equal(levels[0], 1);
  assert.equal(levels.at(-1), 0);
});

test("a level with only Nutrotto's view locks the camera to the first-person view", () => {
  for (const prefs of [auto, { mode: "overview", pip: "on" }, { mode: "follow", pip: "off" }] as CameraPrefs[])
    for (const phase of ["build", "run", "after"] as const)
      assert.deepEqual(
        resolveCamera({ prefs, phase, turnsOrSenses: true, tilePx: 10, sight: true }),
        { mode: "nutrotto", pip: false },
      );
});
