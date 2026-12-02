// Zuordnen als Mengendiagramm (t:"match", layout:"nested"): verschachtelte Bereiche (innerster = right[0]), Kärtchen (left)
// per Ziehen (Maus, Finger, Stift), Antippen (erst Kärtchen, dann Bereich) oder Tastatur in je einen Bereich legen.
// Gespeichert wird unverändert { kind: "match", pairs } mit pairs[Kärtchen] = Bereich – Prüfung und Lösung wie beim Zuordnen.
// Die Bereiche liegen als Kästen ineinander; jedes Kärtchen steht im Kästchen-Streifen „seines“ Bereichs, mehrere Kärtchen
// brechen um (nie übereinander). Nicht eingeordnete Kärtchen liegen in der Ablage unter dem Diagramm.
// Sortierkörbe (layout:"bins") nutzen dieselbe Bedienung: gleichrangige Körbe nebeneinander (schmal untereinander) statt ineinander.
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { chipBox, dropZiel, type DropZone } from "@schule/kern/src/shared/dropZiel";
import type { Content, GapInput } from "@app/src/content";
import { ErrorFlag, useGap } from "./gaps";
import { RichText } from "@app/src/ui/content/richText";
import "./match.css";
import "./venn.css";

type MatchInput = Extract<GapInput, { kind: "match" }>;
type MatchNode = Extract<Content, { t: "match" }>;

const MOUSE_SLOP = 5;
const TOUCH_SLOP = 9;

interface Drag {
  chip: number; from: number | null;
  id: number; sx: number; sy: number; touch: boolean; active: boolean;
  ox: number; oy: number; w: number; h: number; x: number; y: number;
  over: number | "pool" | "away";
}

/** Formeltext (TeX in $…$) als Lesetext für Vorlesehilfen */
export function texPlain(text: string): string {
  let t = text.replace(/\$/g, "");
  for (let k = 0; k < 3; k++) {
    t = t.replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, "$1/$2").replace(/\\sqrt\[3\]\{([^{}]*)\}/g, "∛$1").replace(/\\sqrt\{([^{}]*)\}/g, "√$1").replace(/\\overline\{([^{}]*)\}/g, "$1 Periode");
  }
  return t.replace(/\\pi/g, "π").replace(/\\ldots/g, "…").replace(/\{,\}/g, ",").replace(/\\[a-z]+/gi, "").replace(/[{}]/g, "").replace(/-/g, "−");
}

export function NestedMatchView({ node, asBins }: { node: MatchNode; renderCard?: (card: Content) => ReactNode; /** als Sortierkörbe zeigen, auch ohne layout "bins" (Zuordnen, bei dem ein Kärtchen mehrfach gebraucht wird) */ asBins?: boolean }) {
  const view = useGap(node, { kind: "match", pairs: node.left.map(() => null) } as MatchInput);
  const R = node.right.length;
  const bins = asBins || node.layout === "bins";
  const where = bins ? "Kategorie" : "Bereich";
  const imWhere = bins ? "in der Kategorie" : "im Bereich";
  const einenWhere = bins ? "eine Kategorie" : "einen Bereich";
  const editable = view.editable;
  const solution = view.mode === "solution";
  const own = view.input.pairs;
  /** angezeigte Lage: im Lösungsweg die richtige, sonst die eigene */
  const shown: (number | null)[] = solution ? node.answer : own;
  /** Kategorienamen in Körben nur an der Wortfuge trennen („Strahlungs-energie“), nie mitten im Wort */
  const fuge = (t: string) => t.replace(/([a-zäöüß])(energie|stärke|quelle)\b/g, "$1\u00AD$2");
  const label = (r: number) => node.rightLabels?.[r] ?? texPlain(node.right[r]);
  const plain = (i: number) => texPlain(node.left[i]);

  const [armed, setArmed] = useState<number | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [said, setSaid] = useState("");
  /** Lage beim Prüfen: nur Kärtchen, die seither nicht bewegt wurden, behalten ihre Markierung */
  const [checked, setChecked] = useState<(number | null)[] | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const holdRef = useRef<number | null>(null);
  const suppressClick = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const regionRefs = useRef<(HTMLDivElement | null)[]>([]);
  const poolRef = useRef<HTMLDivElement>(null);
  const ownRef = useRef(own);
  ownRef.current = own;
  const scrollRaf = useRef(0);

  useEffect(() => { setChecked(view.mark === "error" ? [...ownRef.current] : null); }, [view.mark]);

  const commit = (next: (number | null)[]) => view.set({ kind: "match", pairs: next });
  const place = (chip: number, region: number) => {
    if (!editable) return;
    const cur = ownRef.current;
    if (cur[chip] === region) { setArmed(null); return; }
    const next = [...cur]; next[chip] = region;
    commit(next); setArmed(null);
    setSaid(`${plain(chip)} liegt jetzt ${imWhere} ${label(region)}.`);
  };
  const unplace = (chip: number) => {
    if (!editable || ownRef.current[chip] === null) { setArmed(null); return; }
    const next = [...ownRef.current]; next[chip] = null;
    commit(next); setArmed(null);
    setSaid(`${plain(chip)} ist zurück bei den Kärtchen.`);
  };

  // ---- Antippen -----------------------------------------------------------
  const tapChip = (chip: number) => {
    if (suppressClick.current || !editable) return;
    setArmed(armed === chip ? null : chip);
    setSaid(armed === chip ? "Auswahl aufgehoben." : `${plain(chip)} gewählt. Wähle jetzt ${einenWhere}.`);
  };
  const tapRegion = (region: number) => {
    if (suppressClick.current || !editable) return;
    if (armed !== null) place(armed, region);
    else setSaid(`${where} ${label(region)}. Wähle zuerst ein Kärtchen.`);
  };
  const tapPool = () => { if (!suppressClick.current && editable && armed !== null) unplace(armed); };

  // ---- Ziehen -------------------------------------------------------------
  // Ziel: Bereich oder Vorrat unter dem Finger oder unter dem gezogenen Kärtchen; bei ineinanderliegenden Bereichen der innere (siehe dropZiel)
  const targetAt = (d: Drag, x: number, y: number): number | "pool" | "away" => {
    const zones: DropZone<number | "pool">[] = [];
    regionRefs.current.forEach((el, r) => { const box = el?.getBoundingClientRect(); if (box) zones.push({ key: r, box }); });
    const p = poolRef.current?.getBoundingClientRect();
    if (p) zones.push({ key: "pool", box: p, hit: { left: p.left - 8, right: p.right + 8, top: p.top - 8, bottom: p.bottom + 8 } });
    return dropZiel(zones, x, y, chipBox(x, y, d)) ?? "away";
  };
  const setDragState = (d: Drag | null) => { dragRef.current = d; setDrag(d); };
  const stopHold = () => { if (holdRef.current !== null) { window.clearTimeout(holdRef.current); holdRef.current = null; } };
  const stopScroll = () => { if (scrollRaf.current) { cancelAnimationFrame(scrollRaf.current); scrollRaf.current = 0; } };

  const finish = (drop: boolean) => {
    stopHold(); stopScroll();
    const d = dragRef.current;
    unlisten();
    if (d?.active) {
      suppressClick.current = true;
      window.setTimeout(() => { suppressClick.current = false; }, 0);
      if (drop) {
        if (typeof d.over === "number") place(d.chip, d.over);
        else if (d.over === "pool") unplace(d.chip);
      }
    }
    setDragState(null);
  };
  const autoScroll = () => {
    stopScroll();
    const step = () => {
      const d = dragRef.current;
      if (!d?.active) return;
      const edge = 70;
      const dy = d.y < edge ? -Math.min(16, (edge - d.y) / 4 + 2) : d.y > window.innerHeight - edge ? Math.min(16, (d.y - (window.innerHeight - edge)) / 4 + 2) : 0;
      if (dy) { window.scrollBy(0, dy); const next = { ...d, over: targetAt(d, d.x, d.y) }; dragRef.current = next; setDrag(next); }
      scrollRaf.current = requestAnimationFrame(step);
    };
    scrollRaf.current = requestAnimationFrame(step);
  };
  const activate = (d: Drag, x: number, y: number) => {
    setDragState({ ...d, active: true, x, y, over: targetAt(d, x, y) });
    setArmed(null);
    autoScroll();
  };

  const latest = useRef({ move: (_: PointerEvent) => {}, up: (_: PointerEvent) => {}, cancel: (_: PointerEvent) => {} });
  const hooks = useRef({ move: (e: PointerEvent) => latest.current.move(e), up: (e: PointerEvent) => latest.current.up(e), cancel: (e: PointerEvent) => latest.current.cancel(e) }).current;
  const unlisten = () => {
    window.removeEventListener("pointermove", hooks.move);
    window.removeEventListener("pointerup", hooks.up);
    window.removeEventListener("pointercancel", hooks.cancel);
  };
  latest.current = { move: onMove, up: onUp, cancel: onCancel };

  function onMove(e: PointerEvent) {
    const d = dragRef.current;
    if (!d || e.pointerId !== d.id) return;
    if (!d.active) {
      const moved = Math.hypot(e.clientX - d.sx, e.clientY - d.sy);
      // Finger wie Maus: sofort ziehen, sobald er sich bewegt (Kärtchen haben touch-action: none, die Seite scrollt daneben)
      if (moved > (d.touch ? TOUCH_SLOP : MOUSE_SLOP)) activate(d, e.clientX, e.clientY);
      return;
    }
    e.preventDefault();
    const next = { ...d, x: e.clientX, y: e.clientY, over: targetAt(d, e.clientX, e.clientY) };
    dragRef.current = next; setDrag(next);
  }
  function onUp(e: PointerEvent) { const d = dragRef.current; if (d && e.pointerId === d.id) finish(true); }
  function onCancel(e: PointerEvent) { const d = dragRef.current; if (d && e.pointerId === d.id) finish(false); }

  const begin = (e: ReactPointerEvent<HTMLElement>, chip: number) => {
    if (!editable || (e.pointerType === "mouse" && e.button !== 0) || dragRef.current) return;
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const touch = e.pointerType === "touch";
    const d: Drag = { chip, from: ownRef.current[chip], id: e.pointerId, sx: e.clientX, sy: e.clientY, touch, active: false, ox: e.clientX - rect.left, oy: e.clientY - rect.top, w: rect.width, h: rect.height, x: e.clientX, y: e.clientY, over: "away" };
    dragRef.current = d;
    window.addEventListener("pointermove", hooks.move, { passive: false });
    window.addEventListener("pointerup", hooks.up);
    window.addEventListener("pointercancel", hooks.cancel);
  };

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const block = (e: TouchEvent) => { if (dragRef.current?.active && e.cancelable) e.preventDefault(); };
    el.addEventListener("touchmove", block, { passive: false });
    return () => el.removeEventListener("touchmove", block);
  }, []);
  useEffect(() => () => { stopHold(); stopScroll(); unlisten(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!editable) setArmed(null); }, [editable]);

  // ---- Tastatur -----------------------------------------------------------
  const focusAt = (sel: string, n: number) => {
    const all = [...(rootRef.current?.querySelectorAll<HTMLElement>(sel) ?? [])];
    if (all.length) all[(n + all.length) % all.length]?.focus();
  };
  const onKeyChip = (e: ReactKeyboardEvent<HTMLElement>) => {
    const all = [...(rootRef.current?.querySelectorAll<HTMLElement>("[data-venn-chip]") ?? [])];
    const at = all.indexOf(e.currentTarget);
    if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); all[(at + 1) % all.length]?.focus(); }
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); all[(at + all.length - 1) % all.length]?.focus(); }
    else if (e.key === "Escape" && armed !== null) { e.stopPropagation(); setArmed(null); setSaid("Auswahl aufgehoben."); }
    else if ((e.key === "Delete" || e.key === "Backspace") && !e.currentTarget.closest("[data-venn-pool]")) {
      const chip = Number(e.currentTarget.getAttribute("data-venn-chip"));
      e.preventDefault(); unplace(chip);
    }
  };
  const onKeyLabel = (e: ReactKeyboardEvent<HTMLElement>, r: number) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); focusAt("[data-venn-label]", R - 1 - r + (e.key === "ArrowDown" ? 1 : -1)); }
    else if (e.key === "Escape" && armed !== null) { e.stopPropagation(); setArmed(null); setSaid("Auswahl aufgehoben."); }
  };

  const dragging = drag?.active ? drag : null;
  const flagged = (i: number) => !solution && view.mark === "error" && checked !== null && shown[i] !== null && checked[i] === shown[i] && shown[i] !== node.answer[i];
  const confirmed = (i: number) => !solution && view.mark === "error" && checked !== null && shown[i] !== null && checked[i] === shown[i] && shown[i] === node.answer[i];
  const wasWrong = (i: number) => solution && own[i] !== node.answer[i];

  const chipEl = (i: number, region: number | null) => {
    const cls = ["match-chip", "venn-chip"];
    if (armed === i) cls.push("armed");
    if (dragging?.chip === i) cls.push("lifted");
    if (flagged(i)) cls.push("is-bad");
    if (confirmed(i)) cls.push("is-good");
    if (wasWrong(i)) cls.push("was-wrong");
    const state = region === null ? "noch nicht eingeordnet" : `${imWhere} ${label(region)}`;
    const inner = <RichText text={node.left[i]} fractions />;
    if (!editable) {
      return (
        <span key={i} className={cls.join(" ") + " static"} role="listitem" aria-label={`${plain(i)}, ${state}${flagged(i) ? ", falsch eingeordnet" : ""}${wasWrong(i) ? ", von dir woanders eingeordnet" : ""}`}>
          {inner}<ErrorFlag show={flagged(i)} className="corner" />
        </span>
      );
    }
    return (
      <button key={i} type="button" className={cls.join(" ")} data-venn-chip={i} aria-pressed={armed === i}
        aria-label={`${plain(i)}, ${state}. ${armed === i ? "Gewählt." : `Eingabetaste wählt das Kärtchen, danach ${einenWhere}.`}`}
        onPointerDown={(e) => begin(e, i)} onContextMenu={(e) => e.preventDefault()}
        onClick={(e) => { e.stopPropagation(); tapChip(i); }} onKeyDown={onKeyChip}>
        {inner}<ErrorFlag show={flagged(i)} className="corner" />
      </button>
    );
  };

  const cardsOf = (r: number) => node.left.map((_, i) => i).filter((i) => shown[i] === r);
  const region = (r: number): ReactNode => {
    const cls = ["venn-region"];
    if (r === 0 || bins) cls.push("is-inner");
    if (bins) cls.push("is-bin");
    if (dragging?.over === r) cls.push("over");
    if (editable && armed !== null) cls.push("can-drop");
    const here = cardsOf(r);
    return (
      <div key={r} className={cls.join(" ")} data-region={r} style={{ ["--rank" as string]: bins ? 1 : R - 1 - r }} ref={(el) => { regionRefs.current[r] = el; }}
        role="group" aria-label={`${where} ${label(r)}, ${here.length} Kärtchen`}
        onClick={(e) => { e.stopPropagation(); tapRegion(r); }}>
        {editable
          ? <button type="button" className="venn-label" data-venn-label onClick={(e) => { e.stopPropagation(); tapRegion(r); }} onKeyDown={(e) => onKeyLabel(e, r)}
              aria-label={`${where} ${label(r)}, ${here.length} Kärtchen.${armed !== null ? ` Eingabetaste legt ${plain(armed)} hier ab.` : " Wähle zuerst ein Kärtchen."}`}><RichText text={bins ? fuge(node.right[r]) : node.right[r]} /></button>
          : <span className="venn-label static"><RichText text={bins ? fuge(node.right[r]) : node.right[r]} /></span>}
        <div className="venn-chips" role="list">{here.map((i) => chipEl(i, r))}</div>
        {!bins && r > 0 && region(r - 1)}
      </div>
    );
  };

  const pool = node.left.map((_, i) => i).filter((i) => shown[i] === null);
  const poolAway = dragging?.over === "pool" && dragging.from !== null;
  const anyWrongInSolution = solution && node.left.some((_, i) => wasWrong(i));
  // Die erste vorhergesehene Fehlplatzierung meldet die Prüfung selbst (Rückmeldung unter der Aufgabe); die weiteren stehen hier
  const hit = (m: NonNullable<MatchNode["mistakes"]>[number]) => checked !== null && checked[m.left] === m.right && own[m.left] === m.right && m.right !== node.answer[m.left];
  const notes = !solution && view.mark === "error" ? (node.mistakes ?? []).filter(hit).slice(1) : [];

  return (
    <div className={"ct-match ct-venn" + (bins ? " ct-bins" : "") + (dragging ? " is-dragging" : "")} ref={rootRef} data-keep-enter>
      {editable && <p className="ct-note">{bins ? "Ziehe jedes Kärtchen in seine Kategorie. Antippen geht auch." : "Ziehe jedes Kärtchen in den kleinsten passenden Bereich. Antippen geht auch."}</p>}
      {bins
        ? <div className="venn-bins" style={{ ["--bins" as string]: R }}>{node.right.map((_, r) => region(r))}</div>
        : <div className="venn-diagram">{region(R - 1)}</div>}
      {(editable || pool.length > 0) && (
        <div className={"venn-pool" + (poolAway ? " away" : "")} ref={poolRef} data-venn-pool role="group" aria-label="Kärtchen zum Einordnen" onClick={tapPool}>
          {pool.length > 0 ? pool.map((i) => chipEl(i, null)) : <span className="venn-pool-empty">{armed !== null ? "Hier antippen, um das Kärtchen zurückzulegen." : bins ? "Alle Kärtchen sind einsortiert." : "Alle Kärtchen liegen im Diagramm."}</span>}
        </div>
      )}
      {anyWrongInSolution && <p className="ct-note venn-legend"><span className="venn-legend-dot" aria-hidden="true" /> Orange umrandet: Diese Kärtchen hattest du anders eingeordnet.</p>}
      {notes.length > 0 && (
        <ul className="venn-notes">{notes.map((m, k) => <li key={k}><RichText text={m.message} formulas /></li>)}</ul>
      )}
      <span className="match-sr" role="status" aria-live="polite">{said}</span>
      {dragging && createPortal(
        <div className="match-ghost" aria-hidden="true" style={{ width: dragging.w, left: dragging.x - dragging.ox, top: dragging.y - dragging.oy }}>
          <span className="match-chip venn-chip"><RichText text={node.left[dragging.chip]} fractions /></span>
        </div>,
        document.body,
      )}
    </div>
  );
}
