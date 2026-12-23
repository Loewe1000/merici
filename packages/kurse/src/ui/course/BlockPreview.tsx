import { useEffect, useMemo, useRef, useState } from "react";
import { BLOCKLY_MEDIEN } from "./blocklyMedien";
import type * as BlocklyTypes from "blockly/core";
import Blockly from "../../course/blocklyBrowser";
import type { Program } from "../../course/engine";
import { workspaceForProgram } from "../../course/blockProgram";
import { migrateWorkspace } from "../../course/variables";
import { blockTheme } from "./blockDefinitions";
import { refreshFunctionCalls } from "./functionBlocks";

/** Rand um das Bild und Grenzen der Blockgröße (nurBild) */
const BILD = { rand: 12, gross: 0.9, klein: 0.45 };
/** Feld genau so hoch wie das Programm; zu breite Programme werden kleiner, erst unter der Lesegrenze rollt das Feld waagerecht. */
function passeAn(ws: BlocklyTypes.WorkspaceSvg, feld: HTMLElement) {
  const platz = feld.parentElement!.clientWidth;
  if (!platz) return;
  const k = ws.getBlocksBoundingBox();
  const breite = k.right - k.left;
  const scale = Math.max(BILD.klein, Math.min(BILD.gross, (platz - 2 * BILD.rand) / breite));
  feld.style.width = `${Math.max(platz, Math.ceil(breite * scale + 2 * BILD.rand))}px`;
  feld.style.height = `${Math.ceil((k.bottom - k.top) * scale + 2 * BILD.rand)}px`;
  ws.setScale(scale);
  Blockly.svgResize(ws);
  // ohne Scrollleisten merkt sich Blockly die Lage nur hier; sonst springt das Bild beim nächsten Zeichnen zurück
  ws.scrollX = BILD.rand - k.left * scale;
  ws.scrollY = BILD.rand - k.top * scale;
  ws.translate(ws.scrollX, ws.scrollY);
}

/** Load a clone of the original snapshot; never parse, reconnect or repair its blocks. */
export default function BlockPreview({
  workspace: savedWorkspace,
  program,
  activeId,
  nurBild = false,
}: {
  workspace?: unknown;
  program?: Program | null;
  activeId?: string | null;
  /** Ruhiges Bild: ohne Knöpfe, Scrollleisten und Tastaturziel; das Feld richtet sich nach dem Programm */
  nurBild?: boolean;
}) {
  const container = useRef<HTMLDivElement>(null);
  const workspace = useRef<BlocklyTypes.WorkspaceSvg | null>(null);
  const [error, setError] = useState("");
  const data = useMemo(() => {
    // Alte Entwürfe mit Variablennamen als Text werden nur für die Anzeige übersetzt; das Original bleibt.
    if (savedWorkspace !== undefined) return migrateWorkspace(savedWorkspace);
    return program ? workspaceForProgram(program) : null;
  }, [savedWorkspace, program]);
  useEffect(() => {
    if (!container.current || !data) return;
    setError("");
    const ws = Blockly.inject(container.current, {
      readOnly: true,
      renderer: "zelos",
      media: BLOCKLY_MEDIEN,
      theme: blockTheme,
      zoom: {
        controls: false,
        wheel: !nurBild,
        startScale: 0.9,
        minScale: 0.35,
        maxScale: 2,
        scaleSpeed: 1.15,
      },
      move: { scrollbars: !nurBild, drag: !nurBild, wheel: !nurBild },
      sounds: false,
    });
    workspace.current = ws;
    try {
      Blockly.serialization.workspaces.load(structuredClone(data), ws);
      refreshFunctionCalls(ws);
      for (const block of ws.getAllBlocks(false)) {
        block.setEditable(false);
        block.setMovable(false);
        block.setDeletable(false);
      }
      if (nurBild) passeAn(ws, container.current);
      else ws.zoomToFit();
    } catch {
      ws.clear();
      setError(
        "Diese Blockdatei lässt sich nicht darstellen. Der Original-Snapshot bleibt unten vollständig erhalten.",
      );
    }
    const feld = container.current;
    const observer = new ResizeObserver(() => (nurBild ? passeAn(ws, feld) : Blockly.svgResize(ws)));
    observer.observe(nurBild ? feld.parentElement! : feld);
    return () => {
      observer.disconnect();
      ws.dispose();
      workspace.current = null;
    };
  }, [data, nurBild]);
  useEffect(() => {
    workspace.current?.highlightBlock(
      activeId && !activeId.startsWith("line:") ? activeId : null,
    );
  }, [activeId, data]);
  return (
    <div className="block-preview">
      {!nurBild && <div className="block-preview-tools" aria-label="Blockansicht vergrößern">
        <span>
          {savedWorkspace !== undefined ? "Originale Blöcke" : "Programmblick"}{" "}
          · nur ansehen
        </span>
        <button
          type="button"
          aria-label="Blöcke verkleinern"
          onClick={() => workspace.current?.zoomCenter(-1)}
        >
          −
        </button>
        <button
          type="button"
          aria-label="Blöcke vergrößern"
          onClick={() => workspace.current?.zoomCenter(1)}
        >
          +
        </button>
        <button type="button" onClick={() => workspace.current?.zoomToFit()}>
          Alle zeigen
        </button>
      </div>}
      {error && (
        <p role="status" className="block-preview-error">
          {error}
        </p>
      )}
      {!data && (
        <p className="block-preview-error">
          Für diesen Quelltext liegen keine ausführbaren Blöcke vor.
        </p>
      )}
      <div
        ref={container}
        className="block-preview-canvas"
        role="region"
        aria-label="Gespeicherte Schülerblöcke, schreibgeschützt"
        tabIndex={nurBild ? undefined : 0}
      />
    </div>
  );
}
