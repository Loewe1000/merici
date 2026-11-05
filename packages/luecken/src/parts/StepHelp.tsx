// Hilfe-Leiste unter den Feldern eines Schritts: Reiter (Deine Eingabe, Versuche, Tipp, Lösungsweg) und ihr Inhalt.
import { type ReactNode } from "react";
import { type Step } from "@app/src/content";
import { WorkedWay } from "../ui/worked";
import { FullWayList } from "../ui/content/fullway";
import { HelpBar, type HelpTab } from "@schule/kern/src/ui/kit/HelpBar";
import { type Round } from "../hooks/useRound";
import { type StepRun } from "../logic/stepRun";
import { type Attempts } from "./AttemptCards";

export function StepHelp({ r, attempts, item, index, itemRun, isCurrent, tryCount, viewNow }: { r: Round; attempts: Attempts; item: Step; index: number; itemRun: StepRun; isCurrent: boolean; tryCount: number; viewNow: number }) {
  const { hintLevel, barSel, setBarSel, wayRef, taskKey, updateRunAt, openHint, cardKept, remarkKept, stepsForAll, allAvailable, hasWayOf, setView } = r;
  const { attemptCardNode, failedCardNode, remarkNode, hintBody } = attempts;
  // Eine Leiste an fester Stelle direkt unter den Feldern: Reiter je nach Stand, Inhalt immer darunter
  const count = tryCount;
  const done = itemRun.mode !== "edit";
  const inputTab = isCurrent && !done && (cardKept || remarkKept);
  const sig = (done ? "d" + count : inputTab ? "c" : "e");
  const key = taskKey + ":" + index + ":" + sig;
  const way = hasWayOf(item);
  const allHere = isCurrent && allAvailable;
  const tabs: HelpTab[] = done
    ? [
        ...Array.from({ length: count }, (_, view) => ({ id: "try" + view, label: count > 1 ? `${view + 1}. Versuch` : "Deine Eingabe", short: count > 1 ? undefined : "Eingabe" })),
        ...(count > 0 || way ? [{ id: "way", label: "Lösungsweg", short: "Lösungsweg" }] : []),
        ...(allHere ? [{ id: "all", label: "Ganze Lösung", short: "Lösung" }] : []),
      ]
    : isCurrent ? [...(inputTab ? [{ id: "input", label: remarkKept && !cardKept ? "Hinweis" : "Deine Eingabe", short: remarkKept && !cardKept ? undefined : "Eingabe" }] : []), ...(remarkKept && !cardKept && !itemRun.feedback?.next ? [] : [{ id: "hint", label: "Tipp" }])] : [];
  if (tabs.length === 0) return null;
  const fixed = count > 0;
  const chosen = key in barSel ? barSel[key] : undefined;
  const selected: string | null = done
    ? (chosen === "all" && allHere ? "all" : count > 0 ? (viewNow === count ? "way" : "try" + viewNow) : chosen === "way" || (chosen === undefined && itemRun.showWay) ? "way" : chosen === "all" && allHere ? "all" : null)
    : chosen !== undefined && tabs.some((tab) => tab.id === chosen) ? chosen : chosen === null ? null : inputTab ? "input" : hintLevel >= 1 ? "hint" : null;
  const panelId = "help-panel-" + index;
  const select = (id: string | null) => {
    setBarSel((prev) => ({ ...prev, [key]: id }));
    if (!done) { if (id === "hint" && hintLevel === 0 && !remarkKept) openHint(1); return; }
    if (id === null) { if (itemRun.showWay) updateRunAt(index, (r) => ({ ...r, showWay: false })); return; }
    if (id.startsWith("try")) setView(index, Number(id.slice(3)));
    else if (id === "way") { if (count) setView(index, count, true); else if (!itemRun.showWay) updateRunAt(index, (r) => ({ ...r, showWay: true })); }
    else if (id === "all") { if (count) setView(index, count, true); else if (itemRun.showWay) updateRunAt(index, (r) => ({ ...r, showWay: false })); }
  };
  const content: ReactNode = selected === null ? null
    : selected === "input" ? (cardKept ? failedCardNode() : remarkNode())
    : selected === "hint" ? (isCurrent && (hintLevel >= 1 || remarkKept) ? hintBody() : null)
    : selected.startsWith("try") ? attemptCardNode(index, Number(selected.slice(3)))
    : selected === "way" ? <WorkedWay step={item} hits={itemRun.hits} wayRef={isCurrent ? wayRef : undefined} />
    : <FullWayList steps={stepsForAll} />;
  return (
    <HelpBar key={"bar" + index} tabs={tabs} selected={selected} onSelect={select} label="Hilfe zu diesem Schritt" collapsible={!fixed} panelId={panelId} tone={selected === "input" && remarkKept && !cardKept || selected === "hint" && remarkKept ? "hint" : undefined}>{content}</HelpBar>
  );
}
