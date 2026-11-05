// Ansicht nachführen: oben beginnen, Zeichnungen einpassen, aktives Feld/Karte/Lösungsweg ins Bild holen, Versuchs-Umschalter, Fokus nach dem Prüfen.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { INTRO_SIDE_QUERY, fitStep, introFitsBeside, revealField, useMediaQuery } from "../ui/autoFit";
import { useGapFocus } from "./useGapFocus";
import { useRoundState } from "./useRoundState";
import { cardGroup } from "../logic/cardDetail";
import { revealBelow } from "../logic/reveal";


export function useStepScroll(s: ReturnType<typeof useRoundState> & ReturnType<typeof useGapFocus>) {
  const { current, task, stepIdx, runs, run, active, stepRefs, wayRef, whyRef, cardRef, revealCard, revealWay, switchAt, switchTime, revealActive, mainRef, primaryRef, narrow, padHidden, taskKey, editing, updateRun } = s;
  // Neue Aufgabe → nach oben; neuer Schritt → Schritt an den oberen Rand (sofort, nach dem Rendern)
  const viewKey = taskKey + ":" + stepIdx;
  useLayoutEffect(() => {
    const main = mainRef.current;
    if (!main) return;
    const box = stepRefs.current[stepIdx];
    if (stepIdx === 0 || !box) { main.scrollTop = 0; return; }
    main.scrollTop += box.getBoundingClientRect().top - main.getBoundingClientRect().top - 12;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewKey]);
  // Platz nutzen (iPad): Zeichnungen verkleinern, bis Anweisung + Felder des Schritts passen; aktives Feld sicher sichtbar
  // Querformat, breit: hohe, schmale Einleitung (z. B. senkrechte Tabelle) NEBEN die Aufgabe statt darüber – nach Messung
  const sideQuery = useMediaQuery(INTRO_SIDE_QUERY) && !!task.intro?.length;
  const [introSide, setIntroSide] = useState<string | null>(null);
  const introBeside = sideQuery && introSide === task.key;
  const introRef = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const main = mainRef.current;
    const intro = introRef.current;
    if (!sideQuery || !main || !intro || introBeside) return;
    const decision = introFitsBeside(main, intro);
    if (decision) setIntroSide(task.key);
  }, [sideQuery, introBeside, task.key]);
  useLayoutEffect(() => {
    const main = mainRef.current;
    if (!main) return;
    let frame = 0;
    const refit = () => {
      fitStep(main);
      const field = main.querySelector(".step-box.current .is-active");
      if (field) revealField(main, field);
    };
    if (stepIdx === 0) main.scrollTop = 0;
    refit();
    const timer = window.setTimeout(refit, 250);
    let size = `${main.clientWidth}x${main.clientHeight}`;
    const observer = new ResizeObserver(() => {
      const now = `${main.clientWidth}x${main.clientHeight}`;
      if (now === size) return;
      size = now;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(refit);
    });
    observer.observe(main);
    return () => { window.clearTimeout(timer); observer.disconnect(); cancelAnimationFrame(frame); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewKey, introBeside]);
  // Aktives Feld (z. B. nach „nächstes Feld“) in den sichtbaren Bereich holen
  useEffect(() => {
    if (active === null || !revealActive.current) return;
    revealActive.current = false;
    const box = stepRefs.current[stepIdx];
    const field = box?.querySelector<HTMLElement>(`[data-gap="${active}"]`);
    if (field && mainRef.current) revealField(mainRef.current, field);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);
  // Aufgeklappten Rechenweg sichtbar machen, ohne den Schritt aus dem Blick zu schieben (Anfang der Tabelle genügt)
  useEffect(() => {
    if (!run.showWay || !mainRef.current || !wayRef.current) return;
    revealWay.current = false;
    if (Date.now() - switchTime.current < 800) return;
    const keep = stepRefs.current[stepIdx]?.querySelector(".step-instruction") ?? null;
    revealBelow(mainRef.current, wayRef.current, keep, 300);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run.showWay]);
  // Fehlerkarte (nach dem Prüfen) bzw. aufgeklapptes „Warum?“ sichtbar machen – das Feld bleibt im Bild
  useEffect(() => {
    const main = mainRef.current;
    if (!main) return;
    if (Date.now() - switchTime.current < 800) { revealCard.current = false; return; }
    if (cardRef.current && (revealCard.current || run.showWhy)) {
      revealCard.current = false;
      const field = run.cardGap != null ? stepRefs.current[stepIdx]?.querySelector(`[data-gap="${run.cardGap}"]`) ?? null : null;
      // Handy: die Karte ganz zeigen (mit „Warum?“), auch wenn das Feld dafür oben aus dem Bild rutscht
      const inFlow = !!stepRefs.current[stepIdx]?.querySelector(".ct-flow");
      if (narrow && inFlow) {
        // Diagramm mit Wortspeicher: das Diagramm holt die falsche Lücke selbst ins Bild (und sanft hin); die Karte darunter kommt erst danach und nur so weit,
        // dass die Lücke im Bild bleibt (sonst springt die Seite zur Karte und die Lücke liegt außer Sicht)
        const card = cardRef.current;
        window.setTimeout(() => { if (cardRef.current === card) revealBelow(main, card, field ?? stepRefs.current[stepIdx]?.querySelector(".step-instruction") ?? null); }, 450);
      } else if (narrow) {
        // Die Fußleiste wächst, sobald die Rückmeldung steht (Zeile mit „Warum?“): nach dem Hinscrollen noch einmal nachsehen, ob der untere Rand der Karte
        // hinter ihr liegt, und immer mit Luft über der Leiste (scroll-margin-bottom = verdeckte Höhe + 16 px)
        const card = cardRef.current;
        const show = (onlyIfHidden: boolean) => {
          const dock = document.querySelector<HTMLElement>(".player-dock");
          const covered = dock ? Math.max(0, main.getBoundingClientRect().bottom - dock.getBoundingClientRect().top) : 0;
          card.style.scrollMarginBottom = covered + 16 + "px";
          const hidden = card.getBoundingClientRect().bottom > main.getBoundingClientRect().bottom - covered - 8;
          if (!onlyIfHidden || hidden) card.scrollIntoView({ block: "nearest", behavior: onlyIfHidden ? "auto" : "smooth" });
        };
        window.setTimeout(() => show(false), 60);
        window.setTimeout(() => { if (cardRef.current === card) show(true); }, 500);
      }
      else revealBelow(main, cardRef.current, field ?? stepRefs.current[stepIdx]?.querySelector(".step-instruction") ?? null);
    } else if (run.showWhy && whyRef.current) whyRef.current.scrollIntoView({ block: "nearest", behavior: "smooth" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run.showWhy, run.failed, run.cardGap, padHidden, run.view]);
  // Tippen/Tab auf ein anderes falsches Feld zeigt dessen Fehlerkarte (gleicher Fehler: dieselbe Karte bleibt)
  useEffect(() => {
    if (active === null || !run.failed || active === run.cardGap) return;
    const verdicts = run.failed.verdicts;
    if (verdicts[active]?.status !== "error" || run.marks[active] !== "error") return;
    // gleiche Gruppe (derselbe Denkfehler): dieselbe Karte bleibt – sofern ihr Feld noch unverändert ist
    if (run.cardGap != null && run.marks[run.cardGap] === "error" && cardGroup(verdicts, run.marks, run.cardGap).includes(active)) return;
    updateRun((item) => ({ ...item, cardGap: active }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);
  // Umschalter bleibt an seiner Stelle: Scroll nach dem Umschalten um die Verschiebung ausgleichen
  useLayoutEffect(() => {
    const at = switchAt.current;
    if (!at) return;
    switchAt.current = null;
    const box = stepRefs.current[at.index]?.querySelector(".attempt-switch");
    const main = mainRef.current;
    if (!box || !main) return;
    const diff = box.getBoundingClientRect().top - at.top;
    if (Math.abs(diff) > 0.5) main.scrollTop += diff;
  });
  // falsche Felder in „1. Versuch“ / „2. Versuch“ antippbar und per Tab erreichbar (Karte wechselt, nichts wird geändert)
  useEffect(() => {
    task.steps.forEach((_, index) => {
      const box = stepRefs.current[index];
      const item = runs[index];
      if (!box || !item) return;
      const count = item.mode === "solution" ? item.tries?.length ?? 0 : 0;
      const view = count ? Math.min(item.view ?? count, count) : 0;
      const attempt = count && view < count ? item.tries![view] : null;
      box.querySelectorAll<HTMLElement>("[data-gap]").forEach((element) => {
        const verdict = attempt?.verdicts[Number(element.getAttribute("data-gap"))];
        if (verdict && (verdict.status === "error" || verdict.status === "empty")) {
          element.tabIndex = 0;
          element.classList.add("review-pick");
          element.setAttribute("data-keep-enter", "");
        } else if (element.classList.contains("review-pick")) {
          element.tabIndex = -1;
          element.classList.remove("review-pick");
          element.removeAttribute("data-keep-enter");
        }
      });
    });
  });
  useEffect(() => {
    if (!editing) primaryRef.current?.focus({ preventScroll: true });
  }, [editing, current]);
  return { viewKey, sideQuery, introSide, setIntroSide, introBeside, introRef } as const;
}
