import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { BLOCKLY_MEDIEN } from "./blocklyMedien";
import Blockly, { KeyboardNavigation } from "../../course/blocklyBrowser";
import { zielAuchNachBlock } from "./blocklyDropZiel";
import type * as BlocklyTypes from "blockly/core";
import { type Instruction, type Program, type Task } from "../../course/engine";
import {
  programFromWorkspace,
  looseStacks,
  appendToStart,
  removeLastFromStart,
  workspaceForProgram,
  type BlockWorkspace,
} from "../../course/blockProgram";
import {
  blockTheme,
  blockThemeDark,
  istDunkel,
  setSensorMenus,
  taskToolbox,
  type Toolbox,
} from "./blockDefinitions";
import { sensorMenus } from "../../course/sensorMenus";
import {
  createVariable,
  NEW_VARIABLE_KEY,
  usesVariables,
  variableFlyout,
} from "./variableField";
import { useToast } from "./ds";
import type { ToastApi } from "./ds/Toast";
import BlockDialogs, { type BlockDialogRequest } from "./BlockDialogs";
import { migrateWorkspace, taskVariables } from "../../course/variables";
import { taskAllowsParameters } from "../../course/functions";
import {
  FUNCTION_CATEGORY_PREFIX,
  functionFlyout,
  NEW_FUNCTION_KEY,
  openNewFunction,
  refreshFunctionCalls,
  setFunctionDialogOpener,
  setFunctionNotifier,
  setFunctionOptions,
  usesFunctions,
} from "./functionBlocks";
import { EDITOR_FOCUS_AFTER_RUN } from "../../course/editorFocus";

// The 3.0.5 convenience helper recurses; use the documented custom toolbox path.
class KeyboardToolbox extends Blockly.Toolbox {
  protected override onKeyDown_(_event: KeyboardEvent) {}
}
Blockly.registry.register(
  Blockly.registry.Type.TOOLBOX,
  Blockly.registry.DEFAULT,
  KeyboardToolbox,
  true,
);

/**
 * Kategorien mit Variablenblöcken zeigen ihre Blöcke erst beim Öffnen (dann kennt der Vorrat die angelegten
 * Variablen). `contents` merkt sich den statischen Inhalt je Schlüssel.
 */
/** Kleine Vorräte (eine Kategorie oder höchstens 12 Blöcke) bleiben dauerhaft offen: Kinder sehen immer, was sie ziehen können. */
const KLEINER_VORRAT = 12;
function istKleinerVorrat(toolbox: Toolbox): boolean {
  const kategorien = toolbox.contents.filter((entry) => entry.kind === "category");
  if (kategorien.length <= 1) return true;
  const blocks = kategorien.reduce(
    (sum, entry) => sum + (entry.contents ?? []).filter((item: { kind?: string }) => item.kind === "block").length,
    0,
  );
  return blocks <= KLEINER_VORRAT;
}

function dynamicToolbox(
  toolbox: Toolbox,
  contents: Map<string, any[]>,
): Toolbox {
  contents.clear();
  return {
    ...toolbox,
    contents: toolbox.contents.map((category, i) => {
      const functions = usesFunctions(category.contents);
      if (!functions && !usesVariables(category.contents)) return category;
      const key = `${functions ? FUNCTION_CATEGORY_PREFIX : "nut-variables-"}${i}`;
      contents.set(key, category.contents);
      return {
        kind: "category",
        name: category.name,
        colour: category.colour,
        custom: key,
      } as unknown as Toolbox["contents"][number];
    }),
  };
}

/** Namen für Zoom, Zentrieren und Papierkorb: Blockly liefert sie nicht mit. */
function labelWorkspaceControls(svg: SVGElement) {
  const names: [string, string][] = [
    [".blocklyZoomIn", "Vergrößern"],
    [".blocklyZoomOut", "Verkleinern"],
    [".blocklyZoomReset", "Ansicht zentrieren"],
    [".blocklyTrash", "Papierkorb: Ziehe Blöcke hierher, um sie zu löschen"],
  ];
  for (const [selector, text] of names) {
    const node = svg.querySelector(selector);
    if (!node || node.querySelector(":scope > title")) continue;
    const title = document.createElementNS("http://www.w3.org/2000/svg", "title");
    title.textContent = text;
    node.prepend(title);
    node.setAttribute("aria-label", text);
  }
}

export interface BlockEditorHandle {
  getProgram(): Program;
  loadProgram(program: Program): void;
  getWorkspace(): BlockWorkspace;
  loadWorkspace(workspace: BlockWorkspace): void;
  highlight(id?: string): void;
  /** Holt den Block mit dieser Id in den sichtbaren Ausschnitt (Fehlersuche). */
  reveal(id?: string): void;
  /** Schiebt die Arbeitsfläche so, dass der oberste Block (Start) mit etwas Rand links oben ganz zu sehen ist. */
  revealStart(): void;
  /** Zoomt auf einen gut lesbaren Maßstab (mindestens `scale`, auch wenn der Stapel dann breiter als die Fläche ist) und zeigt den Start links oben. Nur für Aufgaben, bei denen Lesen die Aufgabe ist (Küche, Fehlersuche). */
  zoomLesbar(scale: number): void;
  /** Markiert den Block, der den Fehler verursacht hat (Rahmen und Warnzeichen); ohne Id wird die Markierung entfernt. */
  markError(id?: string, message?: string): void;
  /** Hängt einen Befehl der Welt ans Ende des Start-Stapels (Aufnehmen im Hof); lose Blöcke bleiben unberührt. */
  appendInstruction(instruction: Instruction): void;
  /** Nimmt den letzten Block des Start-Stapels zurück; `false`, wenn der Stapel leer ist. */
  removeLastInstruction(): boolean;
}
/** Kleinster Zoom beim Einpassen: Der Startstapel soll ganz in die Breite passen; darunter scrollt man waagerecht. */
const MIN_LESBAR = 0.5;
/**
 * Passt den Startstapel in die Breite: Ist das Programm breiter als der sichtbare Bereich, wird kleiner gezoomt (höchstens
 * bis 0,5, sonst scrollt man waagerecht) und der Stapel links oben gezeigt. Mit `immer` wird auch sonst zum Start gescrollt.
 */
function fitStartStack(ws: BlocklyTypes.WorkspaceSvg, immer: boolean) {
  const top = ws.getTopBlocks(true).find((block) => block.type === "nut_start") ?? ws.getTopBlocks(true)[0];
  if (!top) return;
  const box = top.getBoundingRectangle();
  const breite = (box.right - box.left) * ws.scale + 36;
  const sicht = ws.getMetrics().viewWidth;
  const zuBreit = sicht > 0 && breite > sicht;
  if (zuBreit) ws.setScale(Math.max(MIN_LESBAR, (ws.scale * sicht) / breite));
  if (!zuBreit && !immer) return;
  // Überall derselbe Rand: Der Startstapel beginnt links oben.
  const xy = top.getRelativeToSurfaceXY();
  ws.scroll(12 - xy.x * ws.scale, 16 - xy.y * ws.scale);
}

/** Hält den Startstapel am linken Rand sichtbar (Rand 12), wenn er in die Breite passt; nur nach links Abgerutschtes wird zurückgeholt. */
function keepStartLeft(ws: BlocklyTypes.WorkspaceSvg) {
  const top = ws.getTopBlocks(true).find((block) => block.type === "nut_start") ?? ws.getTopBlocks(true)[0];
  if (!top) return;
  const metrics = ws.getMetrics();
  const wide = top.getHeightWidth().width * ws.scale + 24;
  if (metrics.viewWidth <= 0 || wide > metrics.viewWidth) return;
  const left = top.getRelativeToSurfaceXY().x * ws.scale + ws.scrollX;
  if (left < 12 - 0.5) ws.scroll(ws.scrollX + 12 - left, ws.scrollY);
}

const BlockEditor = forwardRef<
  BlockEditorHandle,
  {
    task: Task;
    initial: Program;
    initialWorkspace?: BlockWorkspace | null;
    onChange: (program: Program) => void;
    onWorkspaceChange?: (workspace: BlockWorkspace) => void;
    onReady?: (ready: boolean) => void;
    /** Die erste Kategorie der Palette beim Öffnen aufklappen (für Einsteiger-Seiten). */
    paletteOffen?: boolean;
    /** Lose Blöcke erlauben (Spielplatz): Sie laufen nicht mit; `onLoose` meldet ihre Zahl. */
    allowLoose?: boolean;
    /** Ort des Start-Stapels (Standard: nahe der oberen linken Ecke) */
    startPosition?: { x: number; y: number };
    onLoose?: (stacks: number) => void;
    /** Handy: Der Blockvorrat ist eine Schublade. Zu: nur die Arbeitsfläche; offen: Kategorien und Vorrat liegen darüber, nach dem Ablegen eines Blocks schließt sie. */
    drawer?: { open: boolean; onClose: () => void };
    disabled: boolean;
  }
>(function BlockEditor(
  {
    task,
    initial,
    initialWorkspace,
    onChange,
    onWorkspaceChange,
    onReady,
    allowLoose,
    startPosition,
    onLoose,
    drawer,
    disabled,
  },
  ref,
) {
  const element = useRef<HTMLDivElement>(null);
  const workspace = useRef<BlocklyTypes.WorkspaceSvg | null>(null);
  const errorBlock = useRef<string | undefined>(undefined);
  const kleinerVorratRef = useRef(false);
  const drawerRef = useRef(drawer);
  drawerRef.current = drawer;
  const handler = useRef(onChange);
  const workspaceHandler = useRef(onWorkspaceChange);
  handler.current = onChange;
  workspaceHandler.current = onWorkspaceChange;
  const loading = useRef(false);
  // Ausführen per Tastenkürzel sperrt den Editor (inert) und der Fokus geht verloren. Danach kehrt er an die
  // zuvor markierte Stelle zurück. Ein Klick auf „Start“ lässt den Fokus beim Knopf.
  const returnFocus = useRef<{
    node: BlocklyTypes.IFocusableNode | null;
    timer: number;
  } | null>(null);
  const wasDisabled = useRef(disabled);
  const themeWatcherRef = useRef<{ disconnect(): void } | null>(null);
  const allowLooseRef = useRef(allowLoose);
  allowLooseRef.current = allowLoose;
  const onLooseRef = useRef(onLoose);
  onLooseRef.current = onLoose;
  const [request, setRequest] = useState<BlockDialogRequest | null>(null);
  // Der Hinweis „Befehl gelöscht · Rückgängig“ nutzt den Toast der App (außerhalb der App gibt es ihn nicht).
  let toast: ToastApi | null = null;
  try {
    toast = useToast();
  } catch {
    toast = null;
  }
  const toastRef = useRef(toast);
  toastRef.current = toast;
  const dynamicContents = useRef(new Map<string, any[]>());
  const registerFlyouts = (ws: BlocklyTypes.WorkspaceSvg) => {
    for (const key of dynamicContents.current.keys())
      ws.registerToolboxCategoryCallback(key, (target) =>
        (key.startsWith(FUNCTION_CATEGORY_PREFIX)
          ? functionFlyout(target, dynamicContents.current.get(key) ?? [])
          : variableFlyout(
              target,
              dynamicContents.current.get(key) ?? [],
            )) as BlocklyTypes.utils.toolbox.FlyoutItemInfoArray,
      );
  };
  const snapshot = (): BlockWorkspace =>
    workspace.current
      ? (Blockly.serialization.workspaces.save(
          workspace.current,
        ) as BlockWorkspace)
      : workspaceForProgram([]);
  const loadWorkspace = (value: BlockWorkspace) => {
    if (!workspace.current) return;
    loading.current = true;
    try {
      // Alte Entwürfe tragen Variablennamen als Text; sie werden hier zu angelegten Variablen.
      Blockly.serialization.workspaces.load(
        migrateWorkspace(value),
        workspace.current,
      );
      workspace.current.clearUndo();
    } finally {
      loading.current = false;
    }
    const ws = workspace.current;
    refreshFunctionCalls(ws);
    window.requestAnimationFrame(() => {
      if (workspace.current === ws) revealBeyondStock(ws);
    });
  };
  const loadProgram = (program: Program) =>
    loadWorkspace(workspaceForProgram(program, taskVariables(task), startPosition));
  const afterEdit = () => {
    const data = snapshot();
    onLooseRef.current?.(looseStacks(data));
    try {
      handler.current(programFromWorkspace(data, { allowLoose: allowLooseRef.current }));
    } catch {
      /* unvollständige Arbeit bleibt erhalten */
    }
  };
  const appendInstruction = (instruction: Instruction) => {
    loadWorkspace(appendToStart(snapshot(), instruction));
    afterEdit();
  };
  const removeLastInstruction = () => {
    const ergebnis = removeLastFromStart(snapshot());
    if (!ergebnis) return false;
    loadWorkspace(ergebnis);
    afterEdit();
    return true;
  };
  useImperativeHandle(ref, () => ({
    appendInstruction,
    removeLastInstruction,
    getProgram: () => programFromWorkspace(snapshot(), { allowLoose }),
    loadProgram,
    getWorkspace: snapshot,
    loadWorkspace,
    highlight: (id) =>
      workspace.current?.highlightBlock(
        id && !id.startsWith("line:") ? id : null,
      ),
    revealStart: () => {
      if (workspace.current) fitStartStack(workspace.current, true);
    },
    zoomLesbar: (scale) => {
      const ws = workspace.current;
      if (!ws) return;
      lesezoom.add(ws);
      ws.setScale(scale);
      const top = ws.getTopBlocks(true).find((block) => block.type === "nut_start") ?? ws.getTopBlocks(true)[0];
      if (!top) return;
      const xy = top.getRelativeToSurfaceXY();
      ws.scroll(12 - xy.x * ws.scale, 16 - xy.y * ws.scale);
    },
    reveal: (id) => {
      const ws = workspace.current;
      if (!ws || !id || id.startsWith("line:") || !ws.getBlockById(id)) return;
      // Nur senkrecht in die Mitte holen; waagerecht bleibt die Ansicht, wie sie ist (der Startstapel bleibt am linken Rand sichtbar),
      // außer der Block läge sonst rechts außerhalb.
      const block = ws.getBlockById(id)!;
      const xy = block.getRelativeToSurfaceXY();
      const size = block.getHeightWidth();
      const metrics = ws.getMetrics();
      const scale = ws.scale;
      // getHeightWidth zählt alle folgenden Blöcke der Kette mit; für die Mitte zählt nur der Block selbst (bis zum nächsten).
      const next = block.getNextBlock();
      const own = next ? next.getRelativeToSurfaceXY().y - xy.y : size.height;
      const y = metrics.viewHeight / 2 - (xy.y + own / 2) * scale;
      let x = ws.scrollX;
      const right = (xy.x + size.width) * scale + x;
      if (right > metrics.viewWidth) x = Math.max(x - (right - metrics.viewWidth) - 8, -xy.x * scale);
      // Der Startstapel bleibt am linken Rand sichtbar, wenn er in die Breite passt.
      const stack = ws.getTopBlocks(true).find((b) => b.type === "nut_start") ?? ws.getTopBlocks(true)[0];
      if (stack) {
        const sxy = stack.getRelativeToSurfaceXY();
        const wide = stack.getHeightWidth().width * scale + 24;
        const leftScreen = sxy.x * scale + x;
        if (wide <= metrics.viewWidth && leftScreen < 12) x += 12 - leftScreen;
      }
      ws.scroll(x, y);
    },
    markError: (id, message) => {
      const ws = workspace.current;
      if (!ws) return;
      const previous = errorBlock.current;
      if (previous && previous !== id) {
        const old = ws.getBlockById(previous);
        old?.setWarningText(null);
        (old as BlocklyTypes.BlockSvg | null)?.getSvgRoot()?.classList.remove("nutrotto-block-error");
        errorBlock.current = undefined;
      }
      const block = id && !id.startsWith("line:") ? ws.getBlockById(id) : null;
      if (!block) return;
      errorBlock.current = id;
      (block as BlocklyTypes.BlockSvg).getSvgRoot()?.classList.add("nutrotto-block-error");
      block.setWarningText(message ?? "Hier passt etwas nicht.");
      // Das Warnzeichen macht den Block breiter: Der Stapel darf dadurch nicht unter die Scrollleiste rutschen.
      window.requestAnimationFrame(() => {
        if (workspace.current === ws) keepRightVisible(ws);
      });
    },
  }));
  /** Schublade (Handy) oder fester Vorrat (Desktop): Sichtbarkeit von Kategorien und Vorrat der Arbeitsfläche setzen. */
  const applyDrawer = (ws: BlocklyTypes.WorkspaceSvg) => {
    const toolbox = ws.getToolbox() as BlocklyTypes.Toolbox | null;
    const flyout = ws.getFlyout() as unknown as { autoClose?: boolean } | null;
    const current = drawerRef.current;
    if (current) {
      if (flyout) flyout.autoClose = true;
      if (current.open) {
        toolbox?.setVisible(true);
        toolbox?.selectItemByPosition(0);
      } else {
        toolbox?.clearSelection();
        toolbox?.setVisible(false);
      }
    } else {
      toolbox?.setVisible(true);
      if (flyout) flyout.autoClose = !kleinerVorratRef.current;
      if (kleinerVorratRef.current) toolbox?.selectItemByPosition(0);
    }
    Blockly.svgResize(ws);
  };
  const applyDrawerRef = useRef(applyDrawer);
  applyDrawerRef.current = applyDrawer;
  const drawerOpen = drawer ? drawer.open : null;
  useEffect(() => {
    if (workspace.current) applyDrawerRef.current(workspace.current);
  }, [drawerOpen]);
  useEffect(() => {
    if (!element.current) return;
    const ws = Blockly.inject(element.current, {
      toolbox: dynamicToolbox(taskToolbox(task), dynamicContents.current),
      theme: istDunkel() ? blockThemeDark : blockTheme,
      renderer: "zelos",
      media: BLOCKLY_MEDIEN,
      grid: { spacing: 24, length: 2, colour: istDunkel() ? "#3a4764" : "#e1e7f1", snap: true },
      zoom: {
        controls: true,
        wheel: true,
        // Auf dem Handy etwas kleiner, damit der Vorrat neben den Kategorien Platz hat und nichts abschneidet.
        startScale: window.matchMedia?.("(max-width: 520px)").matches ? 0.6 : 1,
        minScale: 0.4,
        maxScale: 1.8,
        scaleSpeed: 1.1,
      },
      trashcan: true,
      move: { scrollbars: true, drag: true, wheel: true },
      sounds: false,
    });
    workspace.current = ws;
    zielAuchNachBlock(ws);
    // Die kleinen Symbole der Arbeitsfläche bekommen Namen (Hinweis beim Darüberfahren, Vorlesen).
    labelWorkspaceControls(ws.getParentSvg());
    // Wechselt das Thema (hell/dunkel), folgt die Arbeitsfläche.
    const themeWatcher = new MutationObserver(() => ws.setTheme(istDunkel() ? blockThemeDark : blockTheme));
    themeWatcher.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const scheme = window.matchMedia?.("(prefers-color-scheme: dark)");
    const onScheme = () => ws.setTheme(istDunkel() ? blockThemeDark : blockTheme);
    scheme?.addEventListener?.("change", onScheme);
    themeWatcherRef.current = { disconnect: () => { themeWatcher.disconnect(); scheme?.removeEventListener?.("change", onScheme); } };
    // Gibt es nur eine Kategorie (z. B. „Bewegen“), kennen Kinder den Vorrat nicht: Die Palette ist gleich offen.
    // Auch größere Vorräte zeigen anfangs ihre erste Kategorie; kleine bleiben dauerhaft offen (Flyout schließt nie).
    const kleinerVorrat = istKleinerVorrat(taskToolbox(task));
    kleinerVorratRef.current = kleinerVorrat;
    if (kleinerVorrat) {
      const flyout = ws.getFlyout() as unknown as { autoClose?: boolean } | null;
      if (flyout) flyout.autoClose = false;
    }
    window.setTimeout(() => {
      const toolbox = ws.getToolbox();
      if (workspace.current !== ws || !toolbox) return;
      if (drawerRef.current) applyDrawerRef.current(ws);
      else toolbox.selectItemByPosition(0);
    }, 50);
    // Nur Malroboter: Verdeckt der anfangs geöffnete Vorrat das Startprogramm, klappt er wieder zu.
    if (task.universe === "pixel" && !kleinerVorrat && initial.length)
      window.setTimeout(() => {
        if (workspace.current !== ws || drawerRef.current) return;
        const toolbox = ws.getToolbox() as BlocklyTypes.Toolbox | null;
        const flyout = ws.getFlyout();
        const stack = ws.getTopBlocks(true).find((block) => block.type === "nut_start");
        if (!toolbox || !flyout?.isVisible() || !stack) return;
        const covered = ws.getInjectionDiv().getBoundingClientRect().left + toolbox.getWidth() + flyout.getWidth();
        if (stack.getSvgRoot().getBoundingClientRect().left < covered) toolbox.clearSelection();
      }, 400);
    // Die Sensor-Menüs zeigen nur, was bis zu dieser Aufgabe eingeführt ist.
    setSensorMenus(ws, sensorMenus(task.toolbox ?? task.available, task));
    registerFlyouts(ws);
    ws.registerButtonCallback(NEW_VARIABLE_KEY, () => {
      // Danach öffnet sich dieselbe Kategorie wieder und zeigt die neue Variable sofort.
      const toolbox = ws.getToolbox();
      const category = toolbox?.getSelectedItem();
      createVariable(ws, () => {
        window.setTimeout(() => {
          if (workspace.current !== ws || !toolbox || !category) return;
          toolbox.setSelectedItem(null);
          toolbox.setSelectedItem(category);
          // Die Tastatur geht im Vorrat weiter: Der Dialog hat den Fokus mitgenommen und gibt ihn erst beim
          // Schließen zurück (an einen Knopf, den es nach dem Neuaufbau nicht mehr gibt).
          const refocus = (tries: number) => {
            if (workspace.current !== ws) return;
            if (document.querySelector("dialog[open]") && tries > 0)
              return void window.setTimeout(() => refocus(tries - 1), 30);
            const active = document.activeElement;
            const flyout = ws.getFlyout();
            if (flyout && (!active || active === document.body))
              Blockly.getFocusManager().focusTree(flyout.getWorkspace());
          };
          window.setTimeout(() => refocus(20), 30);
        }, 0);
      });
    });
    // Eigene Funktionen entstehen im Dialog „Neuer Befehl“; der Vorrat öffnet sich danach neu.
    setFunctionOptions(ws, { allowParams: taskAllowsParameters(task) });
    setFunctionDialogOpener((functionRequest) =>
      setRequest({ kind: "function", ...functionRequest }),
    );
    setFunctionNotifier((text, undo) =>
      toastRef.current?.show({ text, actionLabel: "Rückgängig", onAction: undo, duration: 9000 }),
    );
    ws.registerButtonCallback(NEW_FUNCTION_KEY, () => {
      const toolbox = ws.getToolbox();
      const category = toolbox?.getSelectedItem();
      openNewFunction(ws, (created) => {
        window.setTimeout(() => {
          if (workspace.current !== ws || !toolbox || !category) return;
          toolbox.setSelectedItem(null);
          toolbox.setSelectedItem(category);
          const refocus = (tries: number) => {
            if (workspace.current !== ws) return;
            if (document.querySelector("dialog[open]") && tries > 0)
              return void window.setTimeout(() => refocus(tries - 1), 30);
            const active = document.activeElement;
            const flyout = ws.getFlyout();
            if (flyout && (!active || active === document.body))
              Blockly.getFocusManager().focusTree(flyout.getWorkspace());
          };
          window.setTimeout(() => refocus(20), 30);
          if (created) refreshFunctionCalls(ws);
        }, 0);
      });
    });
    // Variablennamen, Rückfragen und Hinweise erscheinen in unseren Dialogen statt im Browserfenster.
    Blockly.dialog.setPrompt((message, defaultValue, done) => {
      // Blockly übergibt beim Umbenennen keinen Vorschlag, nennt aber den alten Namen im Titel.
      const [before, after] = Blockly.Msg["RENAME_VARIABLE_TITLE"].split("%1");
      const old =
        message.startsWith(before) && message.endsWith(after)
          ? message.slice(before.length, message.length - after.length)
          : "";
      const initial = defaultValue || old;
      setRequest({
        kind: "name",
        title: message,
        initial,
        taken: ws
          .getVariableMap()
          .getAllVariables()
          .map((variable) => variable.getName())
          .filter((name) => name !== old),
        confirmLabel: old ? "Umbenennen" : "Anlegen",
        done,
      });
    });
    Blockly.dialog.setConfirm((message, done) =>
      setRequest({ kind: "confirm", text: message, done }),
    );
    Blockly.dialog.setAlert((message, done) =>
      setRequest({ kind: "alert", text: message, done: () => done?.() }),
    );
    const keyboardNavigation = new KeyboardNavigation(ws);
    simplifyBlockly();
    // Neues Level: Tastatursteuerung sofort bereit, ohne erst in den Editor zu klicken. Nur mit Maus/Trackpad
    // (keine Bildschirmtastatur aufpoppen lassen) und nur, wenn gerade nichts anderes den Fokus hat
    // (kein Dialog, kein Eingabefeld, kein Tab/Knopf, den jemand eben erreicht hat).
    const focusLater = window.setTimeout(() => {
      const active = document.activeElement;
      // Beim Seitenwechsel setzt die App den Fokus selbst auf <main>; das zählt als „frei“.
      const free =
        !active ||
        active === document.body ||
        active === document.documentElement ||
        active.id === "main";
      if (
        free &&
        !document.querySelector("dialog[open]") &&
        window.matchMedia?.("(pointer: fine)").matches
      ) {
        Blockly.getFocusManager().focusTree(ws);
        // Der Startstapel gilt dabei als ausgewählt, soll aber keine Kontur zeigen, bis jemand klickt oder eine Taste drückt.
        const host = element.current;
        if (host) {
          host.classList.add("nut-quiet-focus");
          const wake = () => {
            host.classList.remove("nut-quiet-focus");
            window.removeEventListener("pointerdown", wake, true);
            window.removeEventListener("keydown", wake, true);
          };
          window.addEventListener("pointerdown", wake, true);
          window.addEventListener("keydown", wake, true);
        }
      }
    }, 0);
    try {
      loadWorkspace(
        initialWorkspace ?? workspaceForProgram(initial, taskVariables(task), startPosition),
      );
    } catch {
      loadProgram(initial);
    }
    // Einsteiger-Seiten rücken den Start-Stapel etwas von der Palette weg.
    if (startPosition)
      window.setTimeout(() => {
        if (workspace.current !== ws) return;
        // Den Start-Stapel (und lose Blöcke) ein Stück nach rechts rücken; die Arbeitsfläche richtet sich danach neu aus.
        ws.getTopBlocks(false).forEach((block) => block.moveBy(16, 8));
      }, 150);
    // Schublade: Ein neuer Block aus dem vorrat schließt sie, sobald er abgelegt ist (beim Ziehen erst nach dem Loslassen).
    let schliessen = false;
    const drawerClose = () => {
      schliessen = false;
      if (workspace.current === ws && drawerRef.current?.open) drawerRef.current.onClose();
    };
    const changed = (event: BlocklyTypes.Events.Abstract) => {
      if (drawerRef.current?.open && !loading.current) {
        if (event.type === Blockly.Events.BLOCK_CREATE) {
          schliessen = true;
          window.setTimeout(() => { if (schliessen && !ws.isDragging()) drawerClose(); }, 700);
        } else if (event.type === Blockly.Events.BLOCK_DRAG && schliessen && (event as BlocklyTypes.Events.BlockDrag).isStart === false) {
          window.setTimeout(drawerClose, 0);
        }
      }
      // Ein eingefügter Block liegt sichtbar auf der Arbeitsfläche: der Vorrat klappt wieder ein.
      // (Eine per Dialog angelegte Definition lässt den Vorrat offen: Er zeigt gleich den neuen Aufruf.)
      if (
        event.type === Blockly.Events.BLOCK_CREATE &&
        !kleinerVorratRef.current &&
        !loading.current &&
        (event as BlocklyTypes.Events.BlockCreate).json?.type !== "nut_define"
      )
        ws.getToolbox()?.clearSelection();
      if (loading.current || event.isUiEvent) return;
      refreshFunctionCalls(ws);
      const data = snapshot();
      workspaceHandler.current?.(data);
      try {
        onLooseRef.current?.(looseStacks(data));
        handler.current(programFromWorkspace(data, { allowLoose: allowLooseRef.current }));
      } catch {
        /* Incomplete work is preserved; Start explains the missing connection. */
      }
    };
    ws.addChangeListener(changed);
    let revealed = false;
    const observer = new ResizeObserver(() => {
      Blockly.svgResize(ws);
      // Ändert sich die Größe nach dem Start (z. B. wenn der Dialog nach einer Schicht schließt), klammert Blockly die
      // Ansicht neu und schiebt den Startstapel nach links aus dem Bild: Den Rand links wiederherstellen.
      if (revealed) keepStartLeft(ws);
      if (!revealed && element.current && element.current.clientWidth > 0) {
        revealed = true;
        revealBeyondStock(ws);
        // Ist der Startstapel breiter als die Fläche, kleiner zoomen (höchstens bis 0,5) und links oben beginnen.
        // Zu breite Programme kleiner zoomen. Die Startposition (rechts neben dem breitesten Vorrat) setzt `revealBeyondStock`
        // überall gleich; ein weiteres Verschieben würde den Start unter den geöffneten Vorrat legen.
        window.setTimeout(() => {
          if (workspace.current === ws) fitStartStack(ws, false);
        }, 120);
      }
    });
    observer.observe(element.current);
    onReady?.(true);
    return () => {
      onReady?.(false);
      window.clearTimeout(focusLater);
      observer.disconnect();
      ws.removeChangeListener(changed);
      keyboardNavigation.dispose();
      Blockly.dialog.setPrompt(undefined);
      Blockly.dialog.setConfirm(undefined);
      Blockly.dialog.setAlert(undefined);
      setFunctionDialogOpener(undefined);
      setFunctionNotifier(undefined);
      ws.dispose();
      workspace.current = null;
      themeWatcherRef.current?.disconnect();
    };
  }, [task.id, onReady]);
  useEffect(() => {
    const onRunKey = () => {
      const ws = workspace.current;
      if (!ws) return;
      const node = Blockly.getFocusManager().getFocusedNode();
      window.clearTimeout(returnFocus.current?.timer);
      returnFocus.current = {
        node: node?.getFocusableTree() === ws ? node : null,
        // Läuft nichts an (Knopf gesperrt), verfällt die Merkung wieder.
        timer: window.setTimeout(() => (returnFocus.current = null), 1500),
      };
    };
    window.addEventListener(EDITOR_FOCUS_AFTER_RUN, onRunKey);
    return () => {
      window.removeEventListener(EDITOR_FOCUS_AFTER_RUN, onRunKey);
      window.clearTimeout(returnFocus.current?.timer);
    };
  }, []);
  useEffect(() => {
    const before = wasDisabled.current;
    wasDisabled.current = disabled;
    const pending = returnFocus.current;
    if (!pending) return;
    if (disabled) {
      window.clearTimeout(pending.timer);
      return;
    }
    if (!before) return;
    returnFocus.current = null;
    const ws = workspace.current;
    const active = document.activeElement;
    // Hat inzwischen etwas anderes den Fokus (etwa „Weiter“ nach dem Erfolg), bleibt es dabei.
    if (!ws || (active && active !== document.body)) return;
    const manager = Blockly.getFocusManager();
    try {
      if (pending.node && !(pending.node as { disposed?: boolean }).disposed)
        manager.focusNode(pending.node);
      else manager.focusTree(ws);
    } catch {
      manager.focusTree(ws);
    }
  }, [disabled]);
  // Each world may bring its own focused toolbox; it arrives after the editor mounts.
  const toolbox = JSON.stringify(taskToolbox(task));
  const shownToolbox = useRef(toolbox);
  useEffect(() => {
    if (!workspace.current || shownToolbox.current === toolbox) return;
    shownToolbox.current = toolbox;
    workspace.current.updateToolbox(
      dynamicToolbox(JSON.parse(toolbox), dynamicContents.current),
    );
    registerFlyouts(workspace.current);
    const klein = istKleinerVorrat(JSON.parse(toolbox));
    kleinerVorratRef.current = klein;
    const flyout = workspace.current.getFlyout() as unknown as { autoClose?: boolean } | null;
    if (flyout) flyout.autoClose = drawerRef.current ? true : !klein;
    const ws = workspace.current;
    window.setTimeout(() => {
      if (workspace.current !== ws) return;
      if (drawerRef.current) applyDrawerRef.current(ws);
      else ws.getToolbox()?.selectItemByPosition(0);
    }, 50);
  }, [toolbox]);
  return (
    <>
      <div
        className={`block-editor ${disabled ? "editor-disabled" : ""}`}
        ref={element}
        aria-label="Blockly-Editor: Verbinde Befehle mit dem Startblock"
        inert={disabled || undefined}
      />
      <BlockDialogs request={request} close={() => setRequest(null)} />
    </>
  );
});
export default BlockEditor;

// Kinder brauchen im Kontextmenü nur Duplizieren und Löschen. Ausblenden statt austragen:
// das Tastatur-Plugin trägt seine Einträge beim Aufräumen selbst wieder aus.
const HIDDEN_MENU_ITEMS = [
  "blockComment",
  "blockCollapseExpand",
  "blockDisable",
  "blockInline",
  "blockHelp",
  "blockCutFromContextMenu",
  "blockCopyFromContextMenu",
  "blockPasteFromContextMenu",
  "collapseWorkspace",
  "expandWorkspace",
  "workspaceDelete",
];
function simplifyBlockly() {
  for (const id of HIDDEN_MENU_ITEMS) {
    const item = Blockly.ContextMenuRegistry.registry.getItem(id);
    if (item && "preconditionFn" in item) item.preconditionFn = () => "hidden";
  }
  // „/“ ist auf deutschen Tastaturen nur mit Umschalt erreichbar: H zeigt die Tastenkürzel ebenfalls.
  const shortcuts = Blockly.ShortcutRegistry.registry;
  if (
    shortcuts.getRegistry()["list_shortcuts"] &&
    !shortcuts
      .getShortcutNamesByKeyCode(String(Blockly.utils.KeyCodes.H))
      ?.includes("list_shortcuts")
  )
    shortcuts.addKeyMapping(Blockly.utils.KeyCodes.H, "list_shortcuts");
  // ⌘/Strg+Enter startet in Nutrotto das Programm. Das Blockly-Menü liegt deshalb auf
  // Umschalt+F10, der üblichen Taste für Kontextmenüs.
  const enter = String(Blockly.utils.KeyCodes.ENTER);
  for (const key of shortcuts.getKeyCodesByShortcutName("menu") ?? [])
    if (key.endsWith(enter) && key.includes("+"))
      shortcuts.removeKeyMapping(key, "menu", true);
  const shiftF10 = shortcuts.createSerializedKey(Blockly.utils.KeyCodes.F10, [
    Blockly.utils.KeyCodes.SHIFT,
  ]);
  if (
    shortcuts.getRegistry()["menu"] &&
    !shortcuts.getShortcutNamesByKeyCode(shiftF10)?.includes("menu")
  )
    shortcuts.addKeyMapping(shiftF10, "menu");
  localizeShortcutDialog();
}

// Das Tastatur-Plugin übersetzt nur einen Teil seiner Liste; den Rest baut es aus englischen
// Kurznamen. Das Fenster wird einmal erzeugt, darum hier einmal nachträglich übersetzen.
const SHORTCUT_TEXTS: Record<string, string> = {
  Menu: "Menü",
  "Edit or confirm": "Bearbeiten oder bestätigen",
  Exit: "Verlassen",
  Toolbox: "Blockvorrat öffnen",
  "Clean up workspace": "Aufräumen",
  "List shortcuts": "Tastenkürzel zeigen",
  Delete: "Löschen",
  Disconnect: "Abtrennen",
  Duplicate: "Duplizieren",
  Undo: "Rückgängig",
  Redo: "Wiederholen",
  Up: "Nach oben",
  Down: "Nach unten",
  Right: "Nach rechts",
  Left: "Nach links",
  "Next stack": "Nächste Blockgruppe",
  "Previous stack": "Vorige Blockgruppe",
  "To workspace": "Zur Arbeitsfläche",
};
const KEY_TEXTS: Record<string, string> = {
  "⌘ Command": "⌘ Befehl",
  Command: "Befehl",
  Control: "Strg",
  Shift: "Umschalt",
  Space: "Leertaste",
  Delete: "Entf",
  Backspace: "Rücktaste",
  Up: "↑",
  Down: "↓",
  Right: "→",
  Left: "←",
};
function localizeShortcutDialog() {
  const dialog = document.querySelector(".shortcut-modal");
  if (!dialog || dialog.hasAttribute("data-localized")) return;
  dialog.setAttribute("data-localized", "true");
  for (const row of dialog.querySelectorAll("tr")) {
    const cells = row.querySelectorAll("td");
    if (cells.length < 2) continue;
    const name = cells[0].textContent?.trim() ?? "";
    if (SHORTCUT_TEXTS[name]) cells[0].textContent = SHORTCUT_TEXTS[name];
    if (name === "Menu")
      cells[1].innerHTML =
        '<span class="shortcut-combo"><span class="key">Umschalt</span><span class="key">F10</span></span>';
    for (const key of cells[1].querySelectorAll(".key")) {
      const text = key.textContent?.trim() ?? "";
      if (KEY_TEXTS[text]) key.textContent = KEY_TEXTS[text];
    }
    if (name === "List shortcuts" && !cells[1].textContent?.includes("H"))
      cells[1].insertAdjacentHTML(
        "beforeend",
        ' / <span class="shortcut-combo"><span class="key">H</span></span>',
      );
  }
  // Eigene Kürzel der Aufgabenansicht (App.tsx) als erste Tabelle.
  const mac = navigator.platform.startsWith("Mac");
  const mod = mac ? "⌘ Befehl" : "Strg";
  const combo = (...keys: string[]) =>
    `<span class="shortcut-combo">${keys.map((key) => `<span class="key">${key}</span>`).join(mac ? "" : " + ")}</span>`;
  dialog.querySelector(".shortcut-table")?.insertAdjacentHTML(
    "beforebegin",
    `<table class="shortcut-table"><tbody>
      <tr class="category"><th colspan="3"><h2>Programm</h2></th></tr>
      <tr><td>Start / Pause</td><td>${combo(mod, "Enter")}</td></tr>
      <tr><td>Ein Schritt</td><td>${combo(mod, "Umschalt", "Enter")}</td></tr>
      <tr><td>Zurück an den Anfang</td><td>${combo(mod, mac ? "⌥ Option" : "Alt", "Enter")}</td></tr>
      <tr><td>Weiter nach Erfolg</td><td>${combo(mod, "Enter")}</td></tr>
    </tbody></table>`,
  );
  const close = dialog.querySelector(".close-modal");
  if (close) {
    close.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    close.setAttribute("type", "button");
    close.setAttribute("aria-label", "Schließen");
    close.setAttribute("title", "Schließen");
  }
}

/**
 * Der ausgeklappte Blockvorrat liegt über der Arbeitsfläche. Beim Laden wird die Ansicht (nicht die
 * gespeicherten Blockpositionen) so verschoben, dass der Inhalt rechts neben dem breitesten Vorrat beginnt.
 */
/** Platz rechts für die senkrechte Scrollleiste und etwas Rand (Pixel). */
const SCROLLBAR_ROOM = 32;
/**
 * Ragt ein Block rechts in die Scrollleiste, rückt die Ansicht nach links, höchstens bis der Startstapel am Vorrat (links)
 * anliegt; passt der Stapel dann immer noch nicht, wird ein Stück kleiner gezoomt.
 */
/** Arbeitsflächen mit festem Lesezoom (`zoomLesbar`): Sie werden nicht automatisch verkleinert. */
const lesezoom = new WeakSet<BlocklyTypes.WorkspaceSvg>();
function keepRightVisible(ws: BlocklyTypes.WorkspaceSvg) {
  if (ws.isDragging() || lesezoom.has(ws)) return;
  const tops = ws.getTopBlocks(false);
  if (!tops.length) return;
  const toolbox = ws.getToolbox() as BlocklyTypes.Toolbox | null;
  const inner = ws.getInjectionDiv().getBoundingClientRect();
  const edge = (pick: "left" | "right") =>
    (pick === "left" ? Math.min : Math.max)(
      ...tops.map((block) => block.getSvgRoot().getBoundingClientRect()[pick]),
    );
  let excess = edge("right") - (inner.right - SCROLLBAR_ROOM);
  if (excess <= 0) return;
  const minLeft = inner.left + (toolbox?.getWidth() ?? 0) + 12;
  const shift = Math.min(excess, Math.max(0, edge("left") - minLeft));
  if (shift > 0) ws.scroll(ws.scrollX - shift, ws.scrollY);
  excess -= shift;
  if (excess > 0) {
    const width = edge("right") - edge("left");
    const room = inner.right - SCROLLBAR_ROOM - minLeft;
    if (width > 0 && room > 0) {
      ws.setScale(Math.max(MIN_LESBAR, (ws.scale * room) / width));
      const left = edge("left");
      ws.scroll(ws.scrollX + (minLeft - left), ws.scrollY);
    }
  }
}

function revealBeyondStock(ws: BlocklyTypes.WorkspaceSvg) {
  const toolbox = ws.getToolbox() as BlocklyTypes.Toolbox | null;
  const flyout = ws.getFlyout();
  if (!toolbox || !flyout || ws.isDragging()) return;
  let widest = 0;
  const wasOpen = flyout.isVisible();
  if (!wasOpen) {
    for (const item of toolbox.getToolboxItems()) {
      let contents = (item as { getContents?: () => unknown }).getContents?.();
      // Dynamische Kategorien (Variablen) nennen nur den Schlüssel ihrer Vorrats-Funktion.
      if (typeof contents === "string")
        contents = ws.getToolboxCategoryCallback(contents)?.(ws);
      if (!Array.isArray(contents)) continue;
      flyout.show(contents as BlocklyTypes.utils.toolbox.FlyoutItemInfoArray);
      widest = Math.max(widest, flyout.getWidth());
    }
    flyout.hide();
  } else widest = flyout.getWidth();
  const tops = ws.getTopBlocks(false);
  if (!tops.length) return;
  const inner = ws.getInjectionDiv().getBoundingClientRect();
  // Höchstens bis etwa zur Mitte: Der Vorrat darf beim Öffnen einen Teil überdecken, das Programm soll links bleiben.
  const wanted = Math.min(
    inner.left + toolbox.getWidth() + widest + 24,
    inner.left + inner.width * 0.4,
  );
  const left = Math.min(
    ...tops.map((block) => block.getSvgRoot().getBoundingClientRect().left),
  );
  // Nie so weit, dass die rechte Kante des Programms aus dem Bild rutscht: Der Vorrat darf beim Öffnen
  // ein Stück überdecken, ein abgeschnittener Block („Ton … spielen, Da…“) nicht.
  const right = Math.max(...tops.map((block) => block.getSvgRoot().getBoundingClientRect().right));
  const room = inner.right - SCROLLBAR_ROOM - right;
  const shift = Math.min(wanted - left, Math.max(0, room));
  if (shift > 0) ws.scroll(ws.scrollX + shift, ws.scrollY);
}
