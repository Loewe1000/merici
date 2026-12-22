// Zuordnen (t:"match"): Kärtchen auf Felder ziehen (Maus, Finger, Stift), alternativ antippen – erst Kärtchen, dann Feld
// (oder umgekehrt) – und per Tastatur. Ein belegtes Feld lässt sich leeren (Antippen, ×, Entf) oder überschreiben
// (das alte Kärtchen geht zurück). Gespeichert wird unverändert { kind: "match", pairs } – die Prüfung bleibt gleich.
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { chipBox, dropZiel } from "@schule/kern/src/shared/dropZiel";
import { GripVertical, X } from "lucide-react";
import type { Content, GapInput } from "../../content/types";
import { ErrorFlag, useGap } from "./gaps";
import { RichText } from "./richText";
import { spoken } from "./spoken";
import { CardZoom } from "./zoom";
import "./match.css";

type MatchInput = Extract<GapInput, { kind: "match" }>;
type MatchNode = Extract<Content, { t: "match" }>;

/** Ziehen: Maus/Stift sofort nach wenigen Pixeln, Finger erst nach kurzem Halten (damit Wischen weiter scrollt) */
const MOUSE_SLOP = 5;
const TOUCH_SLOP = 9;

interface Drag {
  chip: number;
  from: number | null;
  /** Zeiger-Id und Startpunkt */
  id: number; sx: number; sy: number; touch: boolean;
  active: boolean;
  /** Abstand des Griffpunkts zur linken oberen Ecke des Kärtchens */
  ox: number; oy: number; w: number; h: number;
  x: number; y: number;
  over: number | "away" | null;
}

export function MatchView({ node, renderCard, renderLeft }: { node: MatchNode; renderCard: (card: Content) => ReactNode; /** eigene Darstellung der linken Beschriftung (z. B. mit Miniatur); Standard: der Text */ renderLeft?: (index: number) => ReactNode }) {
  const view = useGap(node, { kind: "match", pairs: node.left.map(() => null) } as MatchInput);
  const pairs = view.input.pairs;
  const reveal = view.mode !== "edit";
  const cards = node.rightCards?.length === node.right.length ? node.rightCards : null;
  const editable = view.editable;

  const [armed, setArmed] = useState<number | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [said, setSaid] = useState("");
  const dragRef = useRef<Drag | null>(null);
  const holdRef = useRef<number | null>(null);
  const suppressClick = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const slotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const poolRef = useRef<HTMLDivElement>(null);
  const pairsRef = useRef(pairs);
  pairsRef.current = pairs;
  const scrollRaf = useRef(0);

  const plain = (index: number) => spoken(node.right[index]);
  const rightView = (index: number) => (cards
    ? <span className="match-card-wrap"><span className="match-card" aria-hidden="true">{renderCard(cards[index])}</span>{(node.cardNames !== false || reveal) && <span className="choice-text small"><RichText text={node.right[index]} fractions /></span>}</span>
    : <RichText text={node.right[index]} fractions />);

  /** Lösung/Ansicht: Bildkarte mit eigener Lupe */
  const staticView = (index: number) => (cards
    ? <span className="match-static-card">{rightView(index)}<CardZoom node={cards[index]} label={plain(index)} /></span>
    : rightView(index));

  const commit = (next: (number | null)[]) => view.set({ kind: "match", pairs: next });
  /** Kärtchen auf ein Feld legen: ein Kärtchen liegt nur einmal; das alte Kärtchen des Feldes geht zurück */
  const place = (chip: number, slot: number) => {
    if (!editable) return;
    const cur = pairsRef.current;
    const old = cur[slot];
    const next = cur.map((item) => (item === chip ? null : item));
    next[slot] = chip;
    commit(next);
    setArmed(null); setSelected(null);
    setSaid(`${plain(chip)} liegt bei ${spoken(node.left[slot])}.${old !== null && old !== chip ? ` ${plain(old)} ist zurück bei den Kärtchen.` : ""}`);
  };
  const clear = (slot: number, keepSelected = false) => {
    if (!editable) return;
    const cur = pairsRef.current;
    if (cur[slot] === null) return;
    const gone = cur[slot] as number;
    commit(cur.map((item, i) => (i === slot ? null : item)));
    setArmed(null);
    setSelected(keepSelected ? slot : null);
    setSaid(`${plain(gone)} ist zurück bei den Kärtchen. ${spoken(node.left[slot])} ist leer.`);
  };

  // ---- Antippen -----------------------------------------------------------
  const tapChip = (chip: number) => {
    if (suppressClick.current || !editable) return;
    if (selected !== null) { place(chip, selected); return; }
    setArmed(armed === chip ? null : chip);
    setSaid(armed === chip ? "Auswahl aufgehoben." : `${plain(chip)} gewählt. Wähle jetzt ein Feld.`);
  };
  const tapSlot = (slot: number) => {
    if (suppressClick.current || !editable) return;
    if (armed !== null) { place(armed, slot); return; }
    if (pairs[slot] !== null) { clear(slot, true); return; }
    setSelected(selected === slot ? null : slot);
    setSaid(selected === slot ? "Auswahl aufgehoben." : `${spoken(node.left[slot])} gewählt. Wähle jetzt ein Kärtchen.`);
  };

  // ---- Ziehen -------------------------------------------------------------
  // Ziel: das Feld unter dem Finger oder unter dem gezogenen Kärtchen (gemeinsame Regel, siehe dropZiel)
  const slotAt = (d: Drag, x: number, y: number): number | "away" => {
    const slack = 10;
    const zones = node.left.flatMap((_, i) => {
      const r = slotRefs.current[i]?.getBoundingClientRect();
      return r ? [{ key: i, box: r, hit: { left: r.left - slack, right: r.right + slack, top: r.top - slack / 2, bottom: r.bottom + slack / 2 } }] : [];
    });
    // Schwelle die Hälfte: die Felder liegen dicht, eine falsche Ablage verdrängt ein anderes Kärtchen, und „daneben“ (Feld leeren) bleibt erreichbar
    return dropZiel(zones, x, y, chipBox(x, y, d), 0.5) ?? "away";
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
        else if (d.from !== null) clear(d.from);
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
      if (dy) {
        window.scrollBy(0, dy);
        const next = { ...d, over: slotAt(d, d.x, d.y) };
        dragRef.current = next; setDrag(next);
      }
      scrollRaf.current = requestAnimationFrame(step);
    };
    scrollRaf.current = requestAnimationFrame(step);
  };

  const activate = (d: Drag, x: number, y: number) => {
    const next: Drag = { ...d, active: true, x, y, over: slotAt(d, x, y) };
    setDragState(next);
    setArmed(null); setSelected(null);
    autoScroll();
  };

  // Die Zuhörer am Fenster sind stabil und rufen immer die Funktionen des letzten Renders auf (frischer Zustand)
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
    const next = { ...d, x: e.clientX, y: e.clientY, over: slotAt(d, e.clientX, e.clientY) };
    dragRef.current = next; setDrag(next);
  }
  function onUp(e: PointerEvent) { const d = dragRef.current; if (d && e.pointerId === d.id) finish(true); }
  function onCancel(e: PointerEvent) { const d = dragRef.current; if (d && e.pointerId === d.id) finish(false); }

  const begin = (e: ReactPointerEvent<HTMLElement>, chip: number, from: number | null) => {
    if (!editable || (e.pointerType === "mouse" && e.button !== 0) || dragRef.current) return;
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const touch = e.pointerType === "touch";
    const d: Drag = { chip, from, id: e.pointerId, sx: e.clientX, sy: e.clientY, touch, active: false, ox: e.clientX - rect.left, oy: e.clientY - rect.top, w: rect.width, h: rect.height, x: e.clientX, y: e.clientY, over: null };
    dragRef.current = d;
    window.addEventListener("pointermove", hooks.move, { passive: false });
    window.addEventListener("pointerup", hooks.up);
    window.addEventListener("pointercancel", hooks.cancel);
  };

  // Beim Ziehen mit dem Finger darf die Seite nicht mitscrollen (nicht-passiver Listener nötig)
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const block = (e: TouchEvent) => { if (dragRef.current?.active && e.cancelable) e.preventDefault(); };
    el.addEventListener("touchmove", block, { passive: false });
    return () => el.removeEventListener("touchmove", block);
  }, []);
  useEffect(() => () => { stopHold(); stopScroll(); unlisten(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!editable) { setArmed(null); setSelected(null); } }, [editable]);

  // ---- Tastatur -----------------------------------------------------------
  const focusBtn = (sel: string) => { (rootRef.current?.querySelector(sel) as HTMLElement | null)?.focus(); };
  const onKeySlot = (e: ReactKeyboardEvent, slot: number) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const to = Math.min(node.left.length - 1, Math.max(0, slot + (e.key === "ArrowDown" ? 1 : -1)));
      focusBtn(`[data-slot-btn="${to}"]`);
    } else if ((e.key === "Delete" || e.key === "Backspace") && pairs[slot] !== null) { e.preventDefault(); clear(slot); }
    else if (e.key === "Escape" && (armed !== null || selected !== null)) { e.stopPropagation(); setArmed(null); setSelected(null); setSaid("Auswahl aufgehoben."); }
    else if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); focusBtn(`[data-pool-btn="0"]`); }
  };
  const onKeyChip = (e: ReactKeyboardEvent, chip: number) => {
    const n = node.right.length;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); focusBtn(`[data-pool-btn="${(chip + 1) % n}"]`); }
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); focusBtn(`[data-pool-btn="${(chip + n - 1) % n}"]`); }
    else if (e.key === "Escape" && (armed !== null || selected !== null)) { e.stopPropagation(); setArmed(null); setSelected(null); setSaid("Auswahl aufgehoben."); }
  };

  const dragging = drag?.active ? drag : null;

  return (
    <div className={"ct-match" + (cards ? " has-cards" : "")} ref={rootRef} data-keep-enter>
      {editable && <p className="ct-note">Ziehe die Kärtchen auf die Felder. Antippen geht auch.</p>}
      {node.heads && <div className="match-heads" aria-hidden="true"><span>{node.heads[0]}</span><span>{node.heads[1]}</span></div>}
      <div className={"match-rows" + (dragging ? " is-dragging" : "")} role="list">
        {node.left.map((left, index) => {
          const own = pairs[index];
          const right = node.answer[index];
          const ok = own === right;
          const cls = ["match-row"];
          if (editable && selected === index) cls.push("selected");
          if (dragging?.over === index) cls.push("over");
          if (reveal) cls.push("is-ok");
          // nur falsche Paare rot umranden (Rückmeldung Kind 10.12.2026: „nicht alle vier rot, wenn nur eine falsch ist“)
          else if (view.mark === "error" && own !== right) cls.push("marked");
          const flag = !reveal && view.mark === "error" && own !== right;
          return (
            <div key={index} className={cls.join(" ")} role="listitem" data-slot={index} ref={(el) => { slotRefs.current[index] = el; }}>
              <span className={"match-left" + (renderLeft ? " has-extra" : "")}>{renderLeft ? renderLeft(index) : <RichText text={left} fractions />}</span>
              <span className="match-arrow" aria-hidden="true">→</span>
              <ErrorFlag show={flag} className="corner" />
              {editable ? (
                <span className={"match-slot" + (own === null ? " is-empty" : "")}>
                  {own === null ? (
                    <button type="button" className="match-drop" data-slot-btn={index} onClick={() => tapSlot(index)} onKeyDown={(e) => onKeySlot(e, index)}
                      aria-pressed={selected === index} aria-label={`${spoken(left)}: leer.${armed !== null ? ` Zum Ablegen von ${plain(armed)} Eingabetaste drücken.` : " Wähle ein Kärtchen."}`}>
                      <span aria-hidden="true">?</span>
                    </button>
                  ) : (
                    <>
                      <button type="button" className={"match-chip in-slot" + (cards ? " with-card" : "") + (dragging?.chip === own ? " lifted" : "")} data-slot-btn={index}
                        onPointerDown={(e) => begin(e, own, index)} onContextMenu={(e) => e.preventDefault()} onClick={() => tapSlot(index)} onKeyDown={(e) => onKeySlot(e, index)}
                        aria-label={`${spoken(left)}: ${plain(own)}. ${armed !== null ? `Eingabetaste ersetzt durch ${plain(armed)}.` : "Eingabetaste leert das Feld."}`}>
                        {cards ? rightView(own) : <RichText text={node.right[own]} fractions />}
                      </button>
                      <button type="button" className="match-x" aria-label={`${plain(own)} bei ${spoken(left)} entfernen`} onClick={() => clear(index)}><X size={16} strokeWidth={3} aria-hidden="true" /></button>
                    </>
                  )}
                </span>
              ) : (
                <span className="match-slot static">
                  {reveal && !ok && own !== null && <s className="gap-own">{staticView(own)}</s>}
                  {reveal && !ok ? staticView(right) : own !== null ? staticView(own) : <span className="match-empty">?</span>}
                </span>
              )}
            </div>
          );
        })}
      </div>
      {/* nur ansehen (Vorschau, Protokoll): die freien Kärtchen trotzdem zeigen, sonst sieht man nur „?“-Felder */}
      {!editable && !reveal && pairs.some((own) => own === null) && (
        <div className="match-pool" role="group" aria-label="Kärtchen zum Zuordnen">
          {node.right.map((_, index) => pairs.includes(index) ? null : cards
            ? <span key={index} className="match-pool-item"><span className="match-chip with-card">{rightView(index)}</span><CardZoom node={cards[index]} label={plain(index)} /></span>
            : <span key={index} className="match-chip">{rightView(index)}</span>)}
        </div>
      )}
      {editable && (
        <div className={"match-pool" + (dragging?.over === "away" && dragging.from !== null ? " away" : "")} ref={poolRef} role="group" aria-label="Kärtchen zum Zuordnen">
          {node.right.map((item, index) => {
            const used = pairs.includes(index);
            const chip = (
              <button key={index} type="button" data-pool-btn={index} aria-pressed={armed === index}
                className={"match-chip" + (cards ? " with-card" : "") + (used ? " used" : "") + (armed === index ? " armed" : "") + (dragging?.chip === index ? " lifted" : "")}
                onPointerDown={(e) => begin(e, index, used ? pairs.indexOf(index) : null)} onContextMenu={(e) => e.preventDefault()} onClick={() => tapChip(index)} onKeyDown={(e) => onKeyChip(e, index)}
                aria-label={used ? `${spoken(item)}, liegt bei ${spoken(node.left[pairs.indexOf(index)])}` : spoken(item)}>
                {!cards && <GripVertical className="match-grip" size={16} strokeWidth={2.4} aria-hidden="true" />}
                {cards ? rightView(index) : <RichText text={item} fractions />}
              </button>
            );
            // Bildkarten: Lupe als eigener Knopf neben der Karte (die Karte selbst wird gezogen bzw. angetippt)
            return cards ? <span key={index} className={"match-pool-item" + (used ? " used" : "")}>{chip}<CardZoom node={cards[index]} label={plain(index)} /></span> : chip;
          })}
        </div>
      )}
      <span className="match-sr" role="status" aria-live="polite">{said}</span>
      {dragging && createPortal(
        <div className={"match-ghost" + (cards ? " has-cards" : "")} aria-hidden="true" style={{ width: dragging.w, left: dragging.x - dragging.ox, top: dragging.y - dragging.oy }}>
          <span className={"match-chip" + (cards ? " with-card" : "")}>{cards ? rightView(dragging.chip) : <RichText text={node.right[dragging.chip]} fractions />}</span>
        </div>,
        document.body,
      )}
    </div>
  );
}
