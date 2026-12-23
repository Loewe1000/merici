import { useEffect, useMemo, useRef, useState } from "react";
import { BLOCKLY_MEDIEN } from "./blocklyMedien";
import type * as BlocklyTypes from "blockly/core";
import Blockly from "../../course/blocklyBrowser";
import type { Program } from "../../course/engine";
import { workspaceForProgram } from "../../course/blockProgram";
import { migrateWorkspace } from "../../course/variables";
import { blockTheme } from "./blockDefinitions";
import { refreshFunctionCalls } from "./functionBlocks";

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
  /** ohne Knöpfe und ohne Tastaturziel, z. B. in einer Antwortkarte, die selbst ein Knopf ist */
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
        wheel: true,
        startScale: 0.9,
        minScale: 0.35,
        maxScale: 2,
        scaleSpeed: 1.15,
      },
      move: { scrollbars: true, drag: true, wheel: true },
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
      ws.zoomToFit();
    } catch {
      ws.clear();
      setError(
        "Diese Blockdatei lässt sich nicht darstellen. Der Original-Snapshot bleibt unten vollständig erhalten.",
      );
    }
    const observer = new ResizeObserver(() => Blockly.svgResize(ws));
    observer.observe(container.current);
    return () => {
      observer.disconnect();
      ws.dispose();
      workspace.current = null;
    };
  }, [data]);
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
