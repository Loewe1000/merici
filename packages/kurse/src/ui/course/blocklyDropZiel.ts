// Blockly entscheidet über Papierkorb und Vorrat nur nach dem Zeiger. Hier gilt zusätzlich die Regel aller Zieh-Übungen: Das Ziel reagiert auch,
// wenn der gezogene Block darauf liegt. Weil Ablegen dort löscht, zählt strenger als sonst nur die Mitte des Blocks; ein Stapel, dessen Ecke den
// Papierkorb berührt, oder ein Block knapp am Vorrat bleibt liegen.
// Blockly fragt getDragTarget beim Ziehen und beim Loslassen; Markierung (Deckel, Löschen-Stil) und Ablage bleiben so einig.
import type * as BlocklyTypes from "blockly/core";

type Target = BlocklyTypes.IDragTarget;
type Area = { component: Target; clientRect: { left: number; right: number; top: number; bottom: number } };

export function zielAuchNachBlock(ws: BlocklyTypes.WorkspaceSvg) {
  const nachZeiger = ws.getDragTarget.bind(ws);
  ws.getDragTarget = (e: PointerEvent): Target | null => {
    const amZeiger = nachZeiger(e);
    if (amZeiger) return amZeiger;
    // der gezogene Block trägt beim Ziehen diese Klasse (das Äußerste zuerst); getSelected wäre beim Ziehen aus dem Vorrat noch das Original dort
    const block = ws.getInjectionDiv().querySelector(".blocklyDragging")?.getBoundingClientRect();
    if (!block) return null;
    const x = (block.left + block.right) / 2, y = (block.top + block.bottom) / 2;
    const areas = (ws as unknown as { dragTargetAreas?: Area[] }).dragTargetAreas ?? [];
    return areas.find((a) => x >= a.clientRect.left && x <= a.clientRect.right && y >= a.clientRect.top && y <= a.clientRect.bottom)?.component ?? null;
  };
}
