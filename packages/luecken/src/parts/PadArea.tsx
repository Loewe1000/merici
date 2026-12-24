// Tastenfeld(er) im Eingabebereich unten (die Ansicht setzt sie über host.setDock in den Bereich des Rahmens).
import { ChevronDown, ChevronUp } from "lucide-react";
import { stepTermVars } from "../content/check";
import { type Round } from "../hooks/useRound";
import { chainIsEval, chainKeys, chainLetters } from "../logic/chain";
import { lueckenPads } from "../registry";

/** Was PadArea von der Runde braucht (der Test baut es ohne Prüfen und Rückmeldung selbst) */
export type PadRound = Pick<Round, "stepIdx" | "plan" | "active" | "narrow" | "openPad" | "hidePad" | "tastenZu" | "einheitOffen" | "gaps" | "activeGap" | "activeWork" | "activeTerm" | "activeInterval" | "activeChain" | "chainInput" | "pasteKey" | "pressKey" | "intervalOptions" | "pressTermKey" | "showPad" | "folded" | "floating" | "offerLayoutButton" | "dockLayout" | "floatAnchor" | "padAction" | "onNextField">;

/** Tastenfeld(er) des aktiven Felds (Zahlen, Term, Intervall, Kette) samt eingeklapptem Knopf; direkte Kinder des Eingabebereichs */
export function PadArea({ r }: { r: PadRound }) {
  const { stepIdx, plan, active, narrow, openPad, hidePad, tastenZu, einheitOffen, gaps, activeGap, activeWork, activeTerm, activeInterval, activeChain, chainInput, pasteKey, pressKey, intervalOptions, pressTermKey, showPad, folded, floating, offerLayoutButton, dockLayout, floatAnchor, padAction, onNextField } = r;
  const { NumberPad, NumberCardPad, TermPad, IntervalPad, FloatingPad, PadLayoutButton } = lueckenPads();
  return (
    <>
        {/* bei offenem Einheitenfeld nur „Prüfen“; der Fokus bleibt dort, sonst wüchse das Tastenfeld unter dem Finger */}
        {showPad && folded && (
          <div className="pad-folded" onMouseDown={einheitOffen ? (event) => event.preventDefault() : undefined}>
            {!einheitOffen && (
              <button type="button" className={"button secondary pad-open" + (tastenZu ? " pad-open-klein" : "")} onClick={openPad} data-keep-enter>
                <ChevronUp size={22} aria-hidden="true" /> {narrow && !tastenZu ? "Ziffern" : "Tastenfeld"}
              </button>
            )}
            {padAction}
          </div>
        )}
        {showPad && !folded && !floating && (
          <div className="pad-layout-row">
            <button type="button" className="pad-layout-open pad-hide" onClick={hidePad} aria-label="Tastenfeld ausblenden" title="Tastenfeld ausblenden" data-keep-enter>
              <ChevronDown size={18} aria-hidden="true" /> Ausblenden
            </button>
            {offerLayoutButton && <PadLayoutButton />}
          </div>
        )}
        {showPad && !folded && activeInterval && (
          <IntervalPad {...intervalOptions} onKey={pressTermKey} action={padAction} />
        )}
        {showPad && !folded && activeTerm && (() => {
          const pad = (
            <TermPad
              vars={stepTermVars(gaps, activeTerm)}
              fraction={!!activeTerm.fraction}
              equation={activeTerm.gap === "equation"}
              powers={!!activeTerm.powers}
              roots={!!activeTerm.roots}
              trig={gaps.some((g) => "gap" in g && g.gap === "term" && !!g.trig)}
              pi={gaps.some((g) => "gap" in g && g.gap === "term" && !!g.pi)}
              exp={gaps.some((g) => "gap" in g && (g.gap === "term" || g.gap === "equation") && !!g.exp)}
              ln={gaps.some((g) => "gap" in g && (g.gap === "term" || g.gap === "equation") && !!g.ln)}
              layout={floating ? "block" : dockLayout}
              card={floating}
              onKey={pressTermKey}
              action={padAction}
            />
          );
          return floating ? <FloatingPad onHide={hidePad} anchor={floatAnchor} anchorKey={stepIdx + ":" + active} settings={offerLayoutButton ? <PadLayoutButton /> : undefined}>{pad}</FloatingPad> : pad;
        })()}
        {showPad && !folded && activeWork && (() => {
          const pad = <TermPad vars={[]} fraction={false} layout={floating ? "block" : dockLayout} card={floating} onKey={pressTermKey} action={padAction} />;
          return floating ? <FloatingPad onHide={hidePad} anchor={floatAnchor} anchorKey={stepIdx + ":" + active} settings={offerLayoutButton ? <PadLayoutButton /> : undefined}>{pad}</FloatingPad> : pad;
        })()}
        {showPad && !folded && activeChain && chainInput && (() => {
          const pad = (
            <TermPad vars={chainLetters(activeChain)} fraction={chainIsEval(activeChain) ? chainKeys(activeChain).fraction : true} square={chainIsEval(activeChain) ? chainKeys(activeChain).square : true} equation={chainInput.field === "line" && !chainIsEval(activeChain)} powers={chainIsEval(activeChain) ? chainKeys(activeChain).powers : false} roots={chainIsEval(activeChain) ? chainKeys(activeChain).roots : false} layout={floating ? "block" : dockLayout} card={floating} onKey={pressTermKey} action={padAction} />
          );
          return floating ? <FloatingPad onHide={hidePad} anchor={floatAnchor} anchorKey={stepIdx + ":" + active + ":" + chainInput.field} settings={offerLayoutButton ? <PadLayoutButton /> : undefined}>{pad}</FloatingPad> : pad;
        })()}
        {showPad && !folded && !activeTerm && !activeInterval && !activeChain && !activeWork && (floating ? (
          <FloatingPad onHide={hidePad} anchor={floatAnchor} anchorKey={stepIdx + ":" + active} settings={offerLayoutButton ? <PadLayoutButton /> : undefined}>
            <NumberCardPad
              decimal={active === null || !plan.digitCells.has(active)}
              signed={!!activeGap?.signed}
              disabled={!activeGap}
              onKey={pressKey}
              onNext={onNextField}
              action={padAction}
            />
            {pasteKey}
          </FloatingPad>
        ) : (
          <NumberPad
            compact={plan.compact}
            decimal={active === null || !plan.digitCells.has(active)}
            signed={!!activeGap?.signed}
            disabled={!activeGap}
            onKey={pressKey}
            onNext={onNextField}
            action={padAction}
            extra={pasteKey}
          />
        ))}
    </>
  );
}
