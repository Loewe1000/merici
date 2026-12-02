// Energiekette bauen (t: "kettenbau", Logik in src/content/physik/kettencheck.ts): oben der Anfang (Energieart), darunter die Plätze mit den
// Pfeilen dazwischen, unten das Ziel; der Kartenvorrat liegt darunter. Antippen ist die Hauptbedienung: erst die Karte, dann den Platz (oder
// erst den Platz, dann die Karte). Ziehen geht zusätzlich (dragDrop.tsx). Eine gelegte Karte nimmt man durch Antippen wieder weg.
// Stufe 1: Die Pfeile beschriften sich selbst. Ab Stufe 2 erscheinen, sobald so viele Plätze belegt sind, dass die Kette fertig sein kann, die
// Energiearten-Chips („Jetzt beschrifte die Pfeile.“); bis dahin zeigen die Pfeile ein leeres „?“. Rote Markierungen und die Rückmeldung je Platz und Pfeil kommen erst nach dem Prüfen.
// Wandler haben einen einfachen Rand, Speicher einen doppelten; ein Speicher belegt zwei Plätze (Laden, Abgeben) mit der gespeicherten Energieart dazwischen.
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { EnergyForm, GapInput, KettenKarte, KettenbauContent } from "../../content";
import { energyName } from "../../content/physik/energie";
import {
  karteVon, kettenEntfernen, kettenEntschieden, kettenGlieder, kettenKannPlatz, kettenLeer, kettenPfeilAuto, kettenPfeilSichtbar, kettenPlatzieren, kettenProbleme,
  kettenUnberuehrt, kettenVoll,
} from "../../content/physik/kettencheck";
import { ErrorFlag, markClass, okFlag, useGap } from "@schule/luecken/src/ui/content/gaps";
import { useDragDrop } from "./dragDrop";
import { tippItem, tippTarget, type TippOps, type TippResult } from "./tippRegel";
import { deviceIdOfName, trennen } from "./geraete";
import { EnergyIcon, Picture } from "./flow";
import "./flow.css";
import "./kettenbau.css";

type KettenInput = Extract<GapInput, { kind: "kettenbau" }>;
type Payload = { kind: "card"; id: string; from: number | null } | { kind: "chip"; form: EnergyForm; from: number | null };
type Held = { kind: "card"; id: string } | { kind: "chip"; form: EnergyForm } | null;

/** die acht Energiearten, die in Geräten vorkommen (Kernenergie nur als Wort) */
const CHIP_FORMS: EnergyForm[] = ["bewegung", "hoehe", "spann", "strahlung", "thermisch", "elektrisch", "chemisch", "schall"];
const E = energyName;

const pictureOf = (karte: KettenKarte): string | undefined => (karte.picture !== undefined ? karte.picture || undefined : deviceIdOfName(karte.name));

/** Vorführung nur beim ersten Mal (pro Gerät und Art); Speicher nicht lesbar: einmal je Sitzung */
const seenInSession = new Set<string>();
function demoSeen(key: string): boolean {
  if (seenInSession.has(key)) return true;
  try { return window.localStorage.getItem("kb-demo-" + key) === "1"; } catch { return false; }
}
function demoMark(key: string) {
  seenInSession.add(key);
  try { window.localStorage.setItem("kb-demo-" + key, "1"); } catch { /* egal */ }
}

// ---------------------------------------------------------------------------
// Kleinteile

/** Element in den sichtbaren Bereich der Aufgabe scrollen (der angeheftete Vorrat unten verdeckt `reserve` px) */
function reveal(el: HTMLElement | null, reserve: number) {
  if (!el) return;
  const scroller = el.closest<HTMLElement>(".player-main");
  const area = scroller ? scroller.getBoundingClientRect() : { top: 0, bottom: window.innerHeight };
  const rect = el.getBoundingClientRect();
  const top = area.top + 8, bottom = area.bottom - reserve - 8;
  const delta = rect.top < top ? rect.top - top - 8 : rect.bottom > bottom ? rect.bottom - bottom + 8 : 0;
  if (Math.abs(delta) > 2) (scroller ?? window).scrollBy({ top: delta, behavior: "smooth" });
}

/** Energieart im Fließtext: Symbol in der Farbe der Art, Name in Tintenfarbe (bricht wie Text um) */
function InlineEnergy({ form }: { form: EnergyForm }) {
  return <span className={"kb-en en-" + form}><EnergyIcon form={form} />{E(form)}</span>;
}

/** Karte: Bild, Name, ggf. Zusatz („wird geladen“) und in Stufe 1 klein „nimmt … auf, gibt … ab“ */
function CardFace({ karte, sub, detail }: { karte: KettenKarte; sub?: string; detail?: "io" | "speicher" }) {
  return (
    <>
      <Picture id={pictureOf(karte)} />
      <span className="kb-ctext">
        <b className="kb-cname">{trennen(karte.name)}</b>
        {sub && <small className="kb-csub">{sub}</small>}
        {detail === "io" && karte.nimmt && karte.gibt && (
          <small className="kb-io"><span>nimmt <InlineEnergy form={karte.nimmt} /> auf,</span> <span>gibt <InlineEnergy form={karte.gibt} /> ab</span></small>
        )}
      </span>
    </>
  );
}

/** Energieart als Chip mit Symbol und Farbe */
function FormChip({ form, className = "" }: { form: EnergyForm; className?: string }) {
  return <span className={"kb-chip en-" + form + " " + className}><EnergyIcon form={form} /><span>{E(form)}</span></span>;
}

// ---------------------------------------------------------------------------
// Ansicht

export function KettenbauView({ node }: { node: KettenbauContent }) {
  const gap = node.draw;
  const n = gap.places;
  const empty = kettenLeer(gap);
  const view = useGap(gap, { kind: "kettenbau", ...empty } as KettenInput);
  const editable = view.editable;
  const input = view.input as KettenInput;
  const showSolution = (view.mode === "solution" && !view.ownCorrect) || view.index < 0;
  const ownSlots: (string | null)[] = Array.from({ length: n }, (_, i) => input.slots[i] ?? null);
  const slots = showSolution ? kettenVoll(gap, gap.answer.slots) : kettenVoll(gap, ownSlots);
  const arrows: (EnergyForm | null)[] = Array.from({ length: n + 1 }, (_, i) => (showSolution ? gap.answer.arrows[i] : input.arrows[i]) ?? null);
  arrows[0] = gap.start;
  arrows[n] = gap.ziel;
  const auto = gap.pfeile === "auto";

  const entschieden = kettenEntschieden(gap, slots);
  const chipsOn = !auto && editable && entschieden;
  const glieder = kettenGlieder(gap, slots);
  const unberuehrt = kettenUnberuehrt(gap, ownSlots) && arrows.slice(1, -1).every((a) => a === null);
  const failed = view.mark === "error" && view.mode === "edit" && !showSolution;
  const problems = failed ? kettenProbleme(gap, ownSlots, arrows) : [];
  const errPlaces = new Set<number>(), errArrows = new Set<number>();
  for (const problem of problems) {
    if (problem.pfeil !== undefined) errArrows.add(problem.pfeil);
    else if (problem.platz !== undefined) {
      const glied = glieder.find((g) => problem.platz! >= g.von && problem.platz! <= g.bis);
      for (let p = glied?.von ?? problem.platz; p <= (glied?.bis ?? problem.platz); p++) errPlaces.add(p);
    }
  }

  const wrap = useRef<HTMLDivElement>(null);
  // Zustand: angetippte Karte oder Chip, offener Platz oder Pfeil
  const [held, setHeld] = useState<Held>(null);
  const [openPlace, setOpenPlace] = useState<number | null>(null);
  const [openArrow, setOpenArrow] = useState<number | null>(null);
  // Karte geht nicht auf diesen Platz: kurz schütteln und sagen, warum
  const [shake, setShake] = useState<number | null>(null);
  const [tip, setTip] = useState<string | null>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => () => { timers.current.forEach((t) => window.clearTimeout(t)); }, []);
  const reject = (id: string, place: number) => {
    const karte = karteVon(gap, id);
    const doppel = gap.doppel !== undefined && (place === gap.doppel || place === gap.doppel + 1);
    setShake(place);
    setTip(karte?.phasen ? "Ein Speicher braucht den Doppelplatz." : doppel ? "Auf den Doppelplatz gehört der Speicher." : "Diese Karte passt dort nicht hin.");
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [window.setTimeout(() => setShake(null), 500), window.setTimeout(() => setTip(null), 4000)];
  };

  const inner = (a: number) => a > 0 && a < n && kettenPfeilSichtbar(gap, slots, a);

  const commit = (nextSlots: (string | null)[], nextArrows: (EnergyForm | null)[]) => {
    view.activate();
    view.set({ kind: "kettenbau", slots: nextSlots, arrows: nextArrows });
  };

  // Chips verschwinden: keine Markierung übrig lassen (Markierungen setzt nur das Kind selbst, durch Antippen)
  useEffect(() => { if (!chipsOn) setOpenArrow(null); }, [chipsOn]);

  const putCard = (id: string, place: number): boolean => {
    const next = kettenPlatzieren(gap, ownSlots, id, place);
    if (!next) return false;
    commit(next, arrows);
    return true;
  };
  const takeCard = (place: number) => {
    const next = kettenEntfernen(gap, ownSlots, place);
    if (next) commit(next, arrows);
  };
  const setLabel = (a: number, form: EnergyForm | null) => {
    const next = [...arrows];
    next[a] = form;
    commit(ownSlots, next);
  };

  // Antippen: die eine Regel steht in tippRegel.ts (Karte/Chip wählt nur aus, ein markierter Platz/Pfeil nimmt sie, volle Plätze leeren sich und bleiben markiert)
  const cardOps: TippOps<string> = { fits: (place, id) => kettenKannPlatz(gap, ownSlots, id, place) };
  const chipOps: TippOps<EnergyForm> = { fits: (arrow) => chipsOn && inner(arrow) };
  const cardState = () => ({ held: held?.kind === "card" ? held.id : null, open: openPlace });
  const chipState = () => ({ held: held?.kind === "chip" ? held.form : null, open: openArrow });
  const applyCards = (r: TippResult<string>) => {
    setHeld(r.state.held !== null ? { kind: "card", id: r.state.held } : null);
    setOpenPlace(r.state.open);
    const e = r.effect;
    if (e.kind === "place") { if (putCard(e.item, e.target)) setTip(null); else reject(e.item, e.target); }
    else if (e.kind === "clear") takeCard(e.target);
    else if (e.kind === "reject") reject(e.item, e.target);
  };
  const applyChips = (r: TippResult<EnergyForm>) => {
    setHeld(r.state.held !== null ? { kind: "chip", form: r.state.held } : null);
    setOpenArrow(r.state.open);
    if (r.effect.kind === "place") setLabel(r.effect.target, r.effect.item);
    else if (r.effect.kind === "clear") setLabel(r.effect.target, null);
  };
  const pressCard = (id: string) => { if (editable) applyCards(tippItem(cardState(), id, cardOps)); };
  const pressPlace = (place: number) => { if (editable) applyCards(tippTarget(cardState(), place, !!ownSlots[place], cardOps)); };
  const pressChip = (form: EnergyForm) => { if (editable) applyChips(tippItem(chipState(), form, chipOps)); };
  const pressArrow = (a: number) => { if (editable && chipsOn) applyChips(tippTarget(chipState(), a, arrows[a] !== null, chipOps)); };

  // Karte oder Chip angetippt: das Ziel in den sichtbaren Bereich holen (der Vorrat sitzt am unteren Rand)
  const trayRef = useRef<HTMLDivElement>(null);
  const holding = held?.kind === "card" ? "card:" + held.id : held?.kind === "chip" ? "chip:" + held.form : null;
  useEffect(() => {
    const box = wrap.current;
    if (!box || !editable) return;
    const reserve = trayRef.current && getComputedStyle(trayRef.current).position === "sticky" ? trayRef.current.offsetHeight : 0;
    const target = holding?.startsWith("card:") ? box.querySelector<HTMLElement>(".kb-place.can-drop") : holding?.startsWith("chip:") ? box.querySelector<HTMLElement>(".kb-slot.is-open:not(.filled), .kb-slot.can-drop:not(.filled)") : null;
    if (target) reveal(target, reserve);
  }, [holding]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const box = wrap.current;
    if (!box || !editable || openArrow === null) return;
    const reserve = trayRef.current && getComputedStyle(trayRef.current).position === "sticky" ? trayRef.current.offsetHeight : 0;
    reveal(box.querySelector<HTMLElement>(".kb-slot.is-open"), reserve);
  }, [openArrow]); // eslint-disable-line react-hooks/exhaustive-deps

  const dnd = useDragDrop<Payload>({
    enabled: editable,
    accepts: (payload, target) => (payload.kind === "card"
      ? target.startsWith("p:") && kettenKannPlatz(gap, ownSlots, payload.id, Number(target.slice(2)))
      : target.startsWith("a:") && chipsOn && inner(Number(target.slice(2)))),
    onStart: () => { setHeld(null); setOpenPlace(null); setOpenArrow(null); },
    onReject: (payload, target) => { if (payload.kind === "card" && target.startsWith("p:")) reject(payload.id, Number(target.slice(2))); },
    onDrop: (payload, target) => {
      if (payload.kind === "card") {
        if (target) { if (putCard(payload.id, Number(target.slice(2)))) setOpenPlace(null); }
        else if (payload.from !== null) takeCard(payload.from);
      } else {
        const next = [...arrows];
        if (payload.from !== null) next[payload.from] = null;
        if (target) next[Number(target.slice(2))] = payload.form;
        commit(ownSlots, next);
      }
    },
    ghost: (payload) => (payload.kind === "card"
      ? <span className="kb-card ghost"><CardFace karte={karteVon(gap, payload.id)!} /></span>
      : <span className={"fl-opt arrow ghost en-" + payload.form}><EnergyIcon form={payload.form} /><span>{E(payload.form)}</span></span>),
  });

  const heldCard = dnd.payload?.kind === "card" ? dnd.payload.id : held?.kind === "card" ? held.id : null;
  const heldChip = dnd.payload?.kind === "chip" ? dnd.payload.form : held?.kind === "chip" ? held.form : null;

  // Vorführung beim ersten Besuch: erst der Satz, dann gleitet eine Karte auf ihren Platz (Messung erst nach dem Satz, sonst verschiebt er alles)
  const [demoStage, setDemoStage] = useState<{ id: string; place: number; text: string } | null>(null);
  const [demo, setDemo] = useState<{ x: number; y: number; dx: number; dy: number; name: string; playing: boolean } | null>(null);
  useLayoutEffect(() => {
    if (!gap.demo || !editable || !unberuehrt || demoSeen(gap.demo)) return;
    const id = gap.demo === "speicher" ? gap.karten.find((k) => k.phasen && gap.answer.slots.includes(k.id))?.id : gap.answer.slots.find((slot, i) => slot && !gap.fest?.[i]) ?? undefined;
    const place = gap.answer.slots.findIndex((slot, i) => slot === id && !gap.fest?.[i]);
    if (!id || place < 0) return;
    setDemoStage({ id, place, text: gap.demo === "speicher" ? "So geht es mit einem Speicher: Er belegt zwei Plätze. Erst wird er geladen, später gibt er ab." : "So geht es: Tippe die Karte an und dann den Platz." });
    demoMark(gap.demo);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    if (!demoStage) return;
    if (typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = wrap.current;
    const from = box?.querySelector<HTMLElement>(`[data-card="${demoStage.id}"]`);
    const to = box?.querySelector<HTMLElement>(`[data-drop="p:${demoStage.place}"]`);
    if (!box || !from || !to) return;
    const b = box.getBoundingClientRect(), f = from.getBoundingClientRect(), t = to.getBoundingClientRect();
    setDemo({ x: f.left - b.left, y: f.top - b.top, dx: t.left - f.left + (t.width - f.width) / 2, dy: t.top - f.top + (t.height - f.height) / 2, name: karteVon(gap, demoStage.id)!.name, playing: true });
  }, [demoStage]); // eslint-disable-line react-hooks/exhaustive-deps

  // -------------------------------------------------------------------------
  // Zeilen der Kette

  const placeBox = (p: number, sub?: string, key?: string): ReactNode => {
    const id = slots[p];
    const karte = karteVon(gap, id);
    const fest = !!gap.fest?.[p];
    const filled = !!karte;
    const canDrop = !!heldCard && editable && !fest && kettenKannPlatz(gap, ownSlots, heldCard, p);
    const cls = "kb-place" + (filled ? " filled" : "") + (fest ? " fest" : "") + (karte?.speicher ? " storage" : "") + (canDrop ? " can-drop" : "") + (dnd.over === "p:" + p ? " drop-over" : "")
      + (openPlace === p && !filled ? " is-open" : "") + (errPlaces.has(p) ? " is-error" : "") + (shake === p ? " shake" : "");
    const detail = auto && karte && !karte.phasen ? "io" : undefined;
    const label = filled ? `Platz ${p + 1}: ${karte.name}${fest ? "" : editable ? ", antippen zum Entfernen" : ""}` : `Platz ${p + 1}: leer${editable ? ", Karte antippen und dann diesen Platz, oder Karte hierher ziehen" : ""}`;
    const face = filled
      ? <CardFace karte={karte} sub={sub} detail={detail} />
      : <span className="kb-q">{gap.doppel !== undefined && (p === gap.doppel || p === gap.doppel + 1) ? (p === gap.doppel ? "Speicher (wird geladen)" : "Speicher (gibt ab)") : `Platz ${p + 1}`}</span>;
    if (editable && !fest) {
      return (
        <button key={key ?? p} type="button" className={cls} data-drop={"p:" + p} aria-label={label}
          onPointerDown={filled ? (event) => dnd.down(event, { kind: "card", id: id!, from: p }) : undefined}
          onClick={() => { if (!dnd.consumed()) pressPlace(p); }}>
          {face}
        </button>
      );
    }
    return <div key={key ?? p} className={cls} role="img" aria-label={label}>{face}</div>;
  };

  /** Pfeil a: oben Anfang, unten Ziel, dazwischen mit Beschriftung (selbst oder vom Kind) */
  const arrowRow = (a: number, kind: "chain" | "speicher" = "chain"): ReactNode => {
    if (kind === "chain" && entschieden && a > 0 && a < n && !kettenPfeilSichtbar(gap, slots, a)) return null;
    const fixed = a === 0 || a === n;
    const shown: EnergyForm | null = fixed ? arrows[a] : auto ? kettenPfeilAuto(gap, slots, a) : arrows[a];
    const slotted = !fixed && !auto && chipsOn;
    const arrowError = errArrows.has(a);
    const cls = "kb-arrow" + (arrowError ? " is-error" : "");
    let label: ReactNode = null;
    if (fixed || auto) {
      label = shown ? <FormChip form={shown} className={fixed ? "fixed" : "auto"} /> : <span className="kb-chip vacant" aria-hidden="true">?</span>;
    } else if (slotted) {
      const canDrop = heldChip !== null && !fixed;
      const sc = "kb-slot" + (shown ? " filled" : "") + (openArrow === a ? " is-open" : "") + (canDrop ? " can-drop" : "") + (dnd.over === "a:" + a ? " drop-over" : "") + (arrowError ? " is-error" : "");
      label = (
        <button type="button" className={sc} data-drop={"a:" + a}
          aria-label={shown ? `Pfeil ${a}: ${E(shown)}, antippen zum Entfernen` : `Pfeil ${a}: leer, Energieart antippen und dann diesen Pfeil, oder ziehen`}
          onPointerDown={shown ? (event) => dnd.down(event, { kind: "chip", form: shown, from: a }) : undefined}
          onClick={() => { if (!dnd.consumed()) pressArrow(a); }}>
          {shown ? <FormChip form={shown} /> : <span className="kb-chip vacant">?</span>}
        </button>
      );
    } else if (!auto && shown) {
      label = <FormChip form={shown} className={view.mode === "edit" ? "" : "fixed"} />;
    } else if (!auto && !fixed && editable) {
      label = <span className="kb-chip vacant" aria-hidden="true">?</span>;
    }
    return (
      <div key={"a" + a + kind} className={cls + (kind === "speicher" ? " in-storage" : "")} role="group" aria-label={fixed ? (a === 0 ? "Anfang" : "Ziel") : `Pfeil ${a}`}>
        <span className="kb-shaft" aria-hidden="true" />
        <span className="kb-alabel">{label}</span>
      </div>
    );
  };

  const rows: ReactNode[] = [];
  rows.push(
    <div key="start" className="kb-cap start">
      <span className="kb-cap-label">Anfang</span>
      <span className="kb-cap-text">{node.startText}</span>
    </div>,
  );
  let k = 0;
  while (k < n) {
    rows.push(arrowRow(k));
    const id = slots[k];
    const karte = karteVon(gap, id);
    const paar = !!karte?.phasen && slots[k + 1] === id;
    const leeresPaar = !karte && gap.doppel === k;
    if (paar || leeresPaar) {
      const pairErr = errPlaces.has(k) || errPlaces.has(k + 1);
      rows.push(
        <div key={"pair" + k} className={"kb-pair" + (paar ? " filled" : "") + (leeresPaar ? " doppel" : "") + (pairErr ? " is-error" : "")} role="group" aria-label={paar ? `Speicher ${karte!.name} auf zwei Plätzen` : "Doppelplatz für den Speicher"}>
          {placeBox(k, paar ? "(wird geladen)" : undefined)}
          {arrowRow(k + 1, "speicher")}
          {placeBox(k + 1, paar ? "(gibt ab)" : undefined)}
        </div>,
      );
      k += 2;
      continue;
    }
    // Nach dem Lösen (gelöst, Lösung oder Ansicht): ein Platz, der leer bleibt, wird ausgeblendet
    if (!karte && !editable && entschieden) { k += 1; continue; }
    rows.push(placeBox(k));
    k += 1;
  }
  rows.push(arrowRow(n));
  rows.push(
    <div key="ziel" className="kb-cap ziel">
      <span className="kb-cap-label">Ziel</span>
      <span className="kb-cap-text">{node.zielText}</span>
    </div>,
  );

  // Vorrat: Karten, die weder liegen noch fest sind
  const placedIds = new Set(slots.filter((id): id is string => !!id));
  const vorrat = gap.karten.filter((karte) => !placedIds.has(karte.id) && !gap.fest?.includes(karte.id));
  const tray = editable ? (
    <div ref={trayRef} className="fl-tray kb-tray" role="group" aria-label="Kartenvorrat">
      <span className="fl-tray-title" aria-live="polite">{held?.kind === "card" ? "Tippe jetzt den Platz an." : openPlace !== null ? "Der Platz ist markiert. Tippe jetzt eine Karte an." : vorrat.length ? "Karten" : "Alle Karten liegen in der Kette."}</span>
      <div className={"kb-cards" + (auto ? " list" : "")}>
        {vorrat.map((karte) => {
          const sel = held?.kind === "card" && held.id === karte.id;
          const moving = dnd.payload?.kind === "card" && dnd.payload.id === karte.id;
          return (
            <button key={karte.id} type="button" data-card={karte.id} aria-pressed={sel}
              className={"kb-card" + (karte.speicher ? " storage" : "") + (sel ? " selected" : "") + (moving ? " is-dragged" : "")}
              aria-label={`${karte.name}${karte.speicher ? ", Speicher" : ""}${karte.phasen ? ", belegt zwei Plätze" : ""}`}
              onPointerDown={(event) => dnd.down(event, { kind: "card", id: karte.id, from: null })}
              onClick={() => { if (!dnd.consumed()) pressCard(karte.id); }}>
              <CardFace karte={karte} detail={auto && !karte.phasen ? "io" : undefined} />
            </button>
          );
        })}
      </div>
    </div>
  ) : null;

  const chips = chipsOn ? (
    <div className="fl-tray kb-tray kb-chips" role="group" aria-label="Energiearten">
      <span className="fl-tray-title" aria-live="polite">{held?.kind === "chip" ? "Tippe jetzt den Pfeil an." : openArrow !== null ? "Der Pfeil ist markiert. Tippe jetzt eine Energieart an." : "Jetzt beschrifte die Pfeile: Tippe eine Energieart an und dann den Pfeil."}</span>
      <div className="fl-opts">
        {CHIP_FORMS.map((form) => {
          const sel = held?.kind === "chip" && held.form === form;
          return (
            <button key={form} type="button" aria-pressed={sel} className={"fl-opt arrow en-" + form + (sel ? " selected" : "") + (dnd.payload?.kind === "chip" && dnd.payload.form === form ? " is-dragged" : "")}
              onPointerDown={(event) => dnd.down(event, { kind: "chip", form, from: null })} onClick={() => { if (!dnd.consumed()) pressChip(form); }}>
              <EnergyIcon form={form} /><span>{E(form)}</span>
            </button>
          );
        })}
      </div>
    </div>
  ) : null;

  // Rückmeldung: nur die eine Meldung des Aufgaben-Rahmens (die erste); hier werden die fehlerhaften Plätze und Pfeile rot markiert
  const spoken = `Energiekette. Anfang: ${E(gap.start)}, ${node.startText} `
    + Array.from({ length: n }, (_, p) => { const karte = karteVon(gap, slots[p]); return `Platz ${p + 1}: ${karte ? karte.name : "leer"}.`; }).join(" ")
    + ` Ziel: ${E(gap.ziel)}, ${node.zielText}`;

  return (
    <div ref={wrap} className={"ct-flow ct-kb" + markClass(view) + (dnd.payload ? " is-dragging" : "")} data-gap={view.index >= 0 && !view.frozen ? view.index : undefined} role="group" aria-label={spoken}>
      {demoStage && unberuehrt && <p className="kb-demo-text" role="status">{demoStage.text}</p>}
      {node.hinweise && node.hinweise.length > 0 && <p className="kb-legend">{node.hinweise.join(" ")}</p>}
      <div className="kb-cols">
      <div className="kb-left">
      <div className="kb-chain">
        {rows}
        <ErrorFlag show={failed} ok={okFlag(view)} className="corner" />
      </div>
      {tip && <p className="kb-tip" role="status">{tip}</p>}
      {editable && !(demoStage && unberuehrt) && <p className="ct-note kb-note" style={unberuehrt ? undefined : { visibility: "hidden" }}>{auto ? "Tippe eine Karte an und dann den leeren Platz. Die Pfeile beschriften sich selbst." : "Tippe eine Karte an und dann einen Platz."}</p>}
      </div>
      {(tray || chips) && <div className="kb-right">{tray}{chips}</div>}
      </div>
      {demo && unberuehrt && demo.playing && (
        <span className="kb-demo-card kb-card" style={{ left: demo.x, top: demo.y, ["--dx" as string]: demo.dx + "px", ["--dy" as string]: demo.dy + "px" } as CSSProperties} onAnimationEnd={() => setDemo((now) => (now ? { ...now, playing: false } : now))} aria-hidden="true">
          <span className="kb-ctext"><b className="kb-cname">{trennen(demo.name)}</b></span>
        </span>
      )}
      {dnd.ghostNode}
    </div>
  );
}
