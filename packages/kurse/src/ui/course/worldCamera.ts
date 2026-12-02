/**
 * Kamera-Modi der Garten-Welt: reine Hilfen (Merken der Wahl, Ich-Perspektive, Bild-im-Bild-Rahmen),
 * damit die Rechnerei ohne WebGL getestet werden kann.
 */
export type CameraMode = "overview" | "follow" | "nutrotto";
/**
 * Wahl der Lernenden. `auto` (Standard): die Kamera entscheidet nach der Regel unten (`autoCamera`).
 * Bild-im-Bild: `auto`, ausdrücklich `on` oder `off`.
 */
export type CameraChoice = CameraMode | "auto";
export type CameraPrefs = { mode: CameraChoice; pip: "auto" | "on" | "off" };
/**
 * Was gezeigt wird. `pip` ist die Einstellung „Bild im Bild ein“; gezeichnet wird es nur, während ein Programm läuft
 * (`pipFade`), auch wenn es ausdrücklich eingeschaltet ist.
 */
export type CameraView = { mode: CameraMode; pip: boolean };

export const CAMERA_STORAGE_KEY = "nutrotto:world-camera"; // Speicher-Schlüssel: alter Name aus Kompatibilität
export const DEFAULT_CAMERA: CameraPrefs = { mode: "auto", pip: "auto" };

export const CAMERA_MODE_LABEL: Record<CameraChoice, string> = {
  auto: "Automatisch",
  overview: "Übersicht",
  follow: "Nutrotto folgen",
  nutrotto: "Nutrottos Sicht",
};
/** Nutrottos Sicht groß ist nur eine bewusst gewählte Herausforderung. */
export const CAMERA_MODE_HINT: Partial<Record<CameraChoice, string>> = {
  nutrotto: "Herausforderung",
};

const modes: CameraChoice[] = ["auto", "overview", "follow", "nutrotto"];

type Reader = Pick<Storage, "getItem">;
type Writer = Pick<Storage, "setItem">;

/**
 * Liest die gemerkte Wahl; ohne Speicher oder bei Unsinn gilt „Automatisch“.
 * Alte Stände (pip als true/false, vor der Automatik): „Übersicht“ ohne Bild-im-Bild war der Standard und
 * zählt als nicht gewählt; alles andere bleibt eine ausdrückliche Wahl.
 */
export function readCameraPrefs(storage?: Reader): CameraPrefs {
  try {
    const store = storage ?? globalThis.localStorage;
    const value = JSON.parse(store.getItem(CAMERA_STORAGE_KEY) ?? "null");
    if (value && typeof value === "object") {
      if (typeof value.pip === "boolean") {
        if (value.mode === "overview" && !value.pip) return { ...DEFAULT_CAMERA };
        return {
          mode: modes.includes(value.mode) ? value.mode : "auto",
          pip: value.pip ? "on" : "auto",
        };
      }
      return {
        mode: modes.includes(value.mode) ? value.mode : DEFAULT_CAMERA.mode,
        pip: ["auto", "on", "off"].includes(value.pip)
          ? value.pip
          : DEFAULT_CAMERA.pip,
      };
    }
  } catch {
    /* ohne Speicher gilt der Standard */
  }
  return { ...DEFAULT_CAMERA };
}

export function writeCameraPrefs(prefs: CameraPrefs, storage?: Writer) {
  try {
    (storage ?? globalThis.localStorage).setItem(
      CAMERA_STORAGE_KEY,
      JSON.stringify(prefs),
    );
  } catch {
    /* ohne Speicher gilt die Wahl nur für jetzt */
  }
}

/** Abschnitt der Aufgabe: Bauen, Programm läuft, Lauf beendet (bis zur nächsten Änderung oder zum Zurücksetzen). */
export type CameraPhase = "build" | "run" | "after";

/**
 * Phase aus dem Stand der Welt: „running“ = Lauf; nach Erfolg/Fehler oder nach gemachten Schritten
 * (App meldet kurz „ready“, bevor die Prüfung zurück ist) = danach; frischer Stand = Bauen.
 * Bearbeiten und Zurücksetzen erzeugen einen frischen Stand und beenden das „danach“.
 */
export function cameraPhase(state: {
  status: "ready" | "running" | "success" | "error";
  steps: number;
}): CameraPhase {
  if (state.status === "running") return "run";
  if (state.status === "ready" && state.steps === 0) return "build";
  return "after";
}

/** Kleinste Feldkante (CSS-Pixel), bei der die Übersicht beim Start noch lesbar ist; darunter folgt die Kamera. */
export const MIN_READABLE_TILE_PX = 30;
/** Feldkante, auf die „Nutrotto folgen“ in zu großen Welten heranzoomt (höchstens `MAX_FOLLOW_ZOOM`-fach). */
export const FOLLOW_TILE_PX = 42;
export const MAX_FOLLOW_ZOOM = 2.4;

type TaskLike = {
  available?: string[];
  solution?: unknown;
};

/**
 * Lerninhalt „Drehen oder Sensoren“: Die Musterlösung dreht (links/rechts) oder fragt einen Sensor ab
 * (vorne frei?, Karotte vorne? …). Nur dort lohnt Nutrottos Sicht als Bild-im-Bild, weil man die Welt
 * aus seiner Richtung lesen muss. Ohne Musterlösung zählt der Vorrat (`available`) mit links/rechts.
 */
export function taskTurnsOrSenses(task: TaskLike): boolean {
  const solution = task.solution;
  if (Array.isArray(solution) && solution.length) {
    let found = false;
    const walk = (value: unknown) => {
      if (found || !value || typeof value !== "object") return;
      if (Array.isArray(value)) return value.forEach(walk);
      const node = value as Record<string, unknown>;
      if (
        node.type === "left" ||
        node.type === "right" ||
        node.kind === "sensor"
      )
        found = true;
      else Object.values(node).forEach(walk);
    };
    walk(solution);
    return found;
  }
  return (task.available ?? []).some((name) => name === "left" || name === "right");
}

export type CameraInput = {
  prefs: CameraPrefs;
  phase: CameraPhase;
  /** Die Lektion verlangt Drehen oder Sensoren (`taskTurnsOrSenses`). */
  turnsOrSenses: boolean;
  /** Feldkante in CSS-Pixeln der eingepassten Übersicht (`overviewTilePx`). */
  tilePx: number;
  /** Letzter automatischer Stand vor dem Ende des Laufs; hält die Ansicht nach dem Lauf. */
  held?: CameraView;
  /** „Im Dunkeln“: Nutrottos Sicht groß, keine Wahl (siehe `Task.eyeOnly`). */
  sight?: boolean;
};

/**
 * Automatische Regel (nur wo nichts gewählt ist):
 * - Bauen: Übersicht.
 * - Lauf: Übersicht, wenn die ganze Welt lesbar passt (Feldkante >= MIN_READABLE_TILE_PX), sonst „Nutrotto folgen“.
 * - Danach: bleibt, wie es war (`held`), bis bearbeitet oder zurückgesetzt wird (dann Phase „Bauen“).
 * Bild-im-Bild ist automatisch bei Lektionen mit Drehen/Sensoren eingeschaltet (`pip`), sichtbar nur im Lauf (`pipFade`).
 */
export function autoCamera(input: Omit<CameraInput, "prefs">): CameraView {
  if (input.phase === "after" && input.held) return input.held;
  if (input.phase === "build" || input.phase === "after")
    return { mode: "overview", pip: input.turnsOrSenses };
  return {
    mode: input.tilePx >= MIN_READABLE_TILE_PX ? "overview" : "follow",
    pip: input.turnsOrSenses,
  };
}

/**
 * Die gezeigte Ansicht: ausdrückliche Wahl vor Automatik. Nutrottos Sicht groß hat kein Bild-im-Bild.
 * `pip` ist die Einstellung, unabhängig von der Phase; ob das Bild gerade zu sehen ist, entscheidet `pipFade`.
 * „Im Dunkeln“ (`sight`): immer Nutrottos Sicht groß, weder Wahl noch Bild-im-Bild.
 */
export function resolveCamera(input: CameraInput): CameraView {
  if (input.sight) return { mode: "nutrotto", pip: false };
  const auto = autoCamera(input);
  const { prefs } = input;
  const mode = prefs.mode === "auto" ? auto.mode : prefs.mode;
  const pip =
    mode === "nutrotto"
      ? false
      : prefs.pip === "auto"
        ? input.turnsOrSenses
        : prefs.pip === "on";
  return { mode, pip };
}

/** Wie lange Nutrottos Sicht nach dem Ende eines Laufs (Erfolg oder Fehler) stehen bleibt, bevor sie ausblendet. */
export const PIP_HOLD_MS = 1500;
/** Dauer des weichen Ein- und Ausblendens. */
export const PIP_FADE_MS = 250;

/** Zustand des Ein- und Ausblendens: `level` 0 (weg) bis 1 (voll sichtbar). */
export type PipFade = {
  level: number;
  /** Zeitpunkt, zu dem der Lauf endete (nur während des Nachhaltens) */
  endedAt?: number;
  /** War im Bild davor ein Lauf aktiv? */
  wasRun: boolean;
};
export const PIP_HIDDEN: PipFade = { level: 0, wasRun: false };

/**
 * Bild-im-Bild nur im Lauf: Es blendet beim Start weich ein, bleibt, solange das Programm läuft (im Schritt-Modus die
 * ganze Sitzung, `phase` bleibt „run“), steht nach dem Ende kurz und blendet dann aus. Im Stillstand und vor dem Start
 * ist es weg, auch wenn es im Kameramenü eingeschaltet ist (`wanted`). Bei reduzierter Bewegung wechselt es sofort.
 */
export function pipFade(
  previous: PipFade,
  input: { phase: CameraPhase; wanted: boolean; now: number; deltaMs: number; reduced: boolean },
): PipFade {
  const run = input.phase === "run";
  let endedAt = previous.endedAt;
  if (run || input.phase === "build") endedAt = undefined;
  else if (previous.wasRun) endedAt = input.now;
  const holding = endedAt !== undefined && input.now - endedAt < PIP_HOLD_MS;
  const target = input.wanted && (run || holding) ? 1 : 0;
  const step = input.reduced ? 1 : Math.max(0, input.deltaMs) / PIP_FADE_MS;
  const level =
    target > previous.level
      ? Math.min(target, previous.level + step)
      : Math.max(target, previous.level - step);
  return { level, endedAt, wasRun: run };
}

/** Hinweis in Levels, die nur Nutrottos Sicht zeigen (`Task.eyeOnly`). */
export const SICHT_HINWEIS = "In diesem Level siehst du nur, was Nutrotto sieht.";

/** Ich-Perspektive: knapp über Nutrottos Kopf, leicht nach unten geneigt, damit die Felder lesbar bleiben. */
export const EYE = { height: 1.3, forward: 0.1, pitch: -0.36 };
/** Nebel in der Ich-Perspektive: nah genug klar, damit die Welt lesbar bleibt. */
export const EYE_FOG = { near: 7, far: 24 };
/**
 * Nur Nutrottos Sicht (`Task.eyeOnly`): wie die normale Ich-Sicht mit Himmel, nur etwas früherer, heller Dunst.
 * Die Einschränkung ist der Blickwinkel, nicht Dunkelheit (Nutzerwunsch, Oktober 2026).
 */
export const SICHT_FOG = { near: 2.5, far: 9, color: null as string | null };
/** Obergrenze für die Drehgeschwindigkeit der Ich-Kamera (rad/s) – gegen Ruckeln und Übelkeit. */
export const MAX_YAW_SPEED = 6;

/** Senkrechter Blickwinkel (Grad) so, dass der waagerechte etwa 80° nicht übersteigt, zwischen 50° und 75°. */
export function eyeFov(aspect: number) {
  const horizontal = (80 * Math.PI) / 180;
  const vertical = 2 * Math.atan(Math.tan(horizontal / 2) / Math.max(0.2, aspect));
  return Math.min(75, Math.max(50, (vertical * 180) / Math.PI));
}

export const shortestAngle = (value: number) =>
  Math.atan2(Math.sin(value), Math.cos(value));

/** Augenposition vor der Körpermitte in Blickrichtung `yaw` (Nutrotto blickt bei 0 nach −z). */
export function eyePosition(
  x: number,
  y: number,
  z: number,
  yaw: number,
  bob = 0,
) {
  return {
    x: x - Math.sin(yaw) * EYE.forward,
    y: y + EYE.height + bob,
    z: z - Math.cos(yaw) * EYE.forward,
  };
}

export type Box = { x: number; y: number; width: number; height: number };
export const PIP_BORDER = 4;

/**
 * Äußerer Rahmen des Bild-im-Bild (relativ zur Welt-Fläche, Ursprung oben links): unten rechts im sichtbaren
 * Bereich, rund 28 % breit. Auf schmalen Geräten nicht kleiner als 150 px und nie größer als die Hälfte.
 */
export function pipFrame(focus: Box, margin = 12): Box {
  let width = Math.round(focus.width * 0.28);
  width = Math.min(Math.max(width, 150), 380, Math.round(focus.width * 0.5));
  let height = Math.round(width * 0.75);
  const limit = Math.round(focus.height * 0.4);
  if (height > limit && limit > 60) {
    height = limit;
    width = Math.round(height / 0.75);
  }
  return {
    x: Math.round(focus.x + focus.width - width - margin),
    y: Math.round(focus.y + focus.height - height - margin),
    width,
    height,
  };
}

/** Der gezeichnete Teil: der Rahmen außen herum bleibt für die abgerundete Umrandung frei. */
export function pipInner(frame: Box, border = PIP_BORDER): Box {
  return {
    x: frame.x + border,
    y: frame.y + border,
    width: Math.max(1, frame.width - border * 2),
    height: Math.max(1, frame.height - border * 2),
  };
}
