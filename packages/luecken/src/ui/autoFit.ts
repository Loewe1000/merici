// Platz auf dem iPad nutzen: Zeichnungen/Diagramme des aktuellen Schritts (und der Einleitung) so weit verkleinern,
// dass Anweisung und ALLE Eingabefelder ohne Scrollen sichtbar sind – höchstens bis MIN_SCALE (Lesbarkeit geht vor).
// Reicht das nicht, wird wenigstens das aktive Feld sicher ins Bild geholt.
import { useEffect, useState } from "react";
import { lueckenFitSkip } from "../registry";

const MIN_SCALE = 0.55;
/** Zeichnungen (FigureView) werden nie so weit verkleinert, dass die Beschriftung unter 13 px fällt (FIG_MIN_FONT : FIG_FONT, figureLayout.ts) */
const FIG_MIN_RATIO = 13 / 17;
/** Abstand der Felder zum unteren Rand des sichtbaren Aufgabenbereichs */
const MARGIN = 20;
/** Diese Elemente sind Eingaben (wie im Messskript) */
const INPUTS = "[data-gap], .gap-select, .ct-choice, .ct-sort, .ct-match, .is-editable, .ct-card-pool, .match-pool, .tally-row.gap";

/** Zeichnungen, die nie verkleinert werden (Koordinatensystem, Einheitskreis, Körper) */
const FIT_SKIP_BASE = ":not(.coord):not(.uc):not(.has-solid)";

/** Rückmeldung und Lösungsweg unter der Aufgabe: zählen nicht zur Aufgabe und werden nicht verkleinert */
const AFTER_TASK = ".fb-card, .ww, .worked, .way-wrap";

function resetFit(main: HTMLElement) {
  main.querySelectorAll<SVGElement>(".ct-svg[data-fit]").forEach((svg) => {
    svg.style.maxHeight = "";
    svg.style.width = "";
    delete svg.dataset.fit;
  });
}

/** Unterkante (im Inhalt von main) von Anweisung und Eingaben des aktuellen Schritts */
function neededBottom(main: HTMLElement, box: HTMLElement): number {
  const top = main.getBoundingClientRect().top - main.scrollTop;
  let bottom = box.querySelector(".step-instruction")?.getBoundingClientRect().bottom ?? box.getBoundingClientRect().top;
  box.querySelectorAll<HTMLElement>(INPUTS).forEach((el) => {
    if (el.closest(AFTER_TASK)) return;
    const r = el.getBoundingClientRect();
    if (r.width > 0 || r.height > 0) bottom = Math.max(bottom, r.bottom);
  });
  return bottom - top;
}

/** Zeichnungen verkleinern, bis der Schritt passt. Gibt den verwendeten Faktor zurück (1 = nichts geändert). */
export function fitStep(main: HTMLElement): number {
  const box = main.querySelector<HTMLElement>(".step-box.current");
  if (!box) return 1;
  resetFit(main);
  const available = main.clientHeight - MARGIN;
  const overflow = neededBottom(main, box) - available;
  if (overflow <= 0) return 1;
  // nur Zeichnungen oberhalb der letzten Eingabe helfen; kleine Grafiken (Strichlisten o. ä.) bleiben
  // Koordinatensysteme, Einheitskreis und Körper nicht: dort wird abgelesen und gezogen – kleine Achsenzahlen sind unlesbar, lieber scrollen
  // (weitere Zeichnungen, die ein Fach so behandelt wissen will, meldet es an: registerLuecken fitSkip, z. B. Physik ".konten")
  const skip = FIT_SKIP_BASE + lueckenFitSkip().map((selector) => `:not(${selector})`).join("");
  const figures = [...main.querySelectorAll<SVGElement>(`.task-intro .ct-svg${skip}, .step-box.current .ct-svg${skip}`)]
    .filter((svg) => !svg.closest(AFTER_TASK))
    // Zeichnungen mit darübergelegten Feldern (Zahlenstrahl-Lücken): Die Felder schrumpfen nicht mit und säßen sonst
    // neben ihren Strichen bzw. übereinander
    .filter((svg) => !svg.parentElement?.querySelector(":scope > .nl-gap, :scope > [data-gap]"))
    .map((svg) => ({ svg, height: svg.getBoundingClientRect().height }))
    .filter((item) => item.height >= 110);
  const total = figures.reduce((sum, item) => sum + item.height, 0);
  if (total === 0) return 1;
  const wanted = Math.max(MIN_SCALE, Math.min(1, (total - overflow) / total));
  let used = 1;
  for (const { svg, height } of figures) {
    // Zeichnung mit Beschriftung: Untergrenze für die Schriftgröße (Verhältnis gezeichnete Breite : viewBox-Breite)
    let scale = wanted;
    if (svg.classList.contains("fig")) {
      const box = (svg as SVGSVGElement).viewBox?.baseVal;
      const ratio = box && box.width > 0 ? svg.getBoundingClientRect().width / box.width : 1;
      scale = Math.min(1, Math.max(wanted, FIG_MIN_RATIO / Math.max(ratio, 0.01)));
    }
    used = Math.min(used, scale);
    if (scale >= 1) continue;
    svg.dataset.fit = "1";
    // Zufallsgeräte stehen in schrumpfenden Flex-Rahmen (Lupe: fit-content): „auto“ fiele dort auf 0 – feste Breite setzen
    svg.style.width = svg.closest(".ct-chance") ? `${Math.floor(svg.getBoundingClientRect().width * scale)}px` : "auto";
    svg.style.maxHeight = `${Math.floor(height * scale)}px`;
  }
  return used;
}

/** Feld sicher (nicht nur „nearest“) in den sichtbaren Aufgabenbereich holen – mit Abstand zum Rand. */
export function revealField(main: HTMLElement, field: Element, margin = 24) {
  const m = main.getBoundingClientRect();
  const r = field.getBoundingClientRect();
  const visTop = m.top + 8;
  const visBottom = Math.min(m.bottom, window.visualViewport?.height ?? window.innerHeight) - margin;
  if (r.bottom > visBottom) main.scrollTop += Math.min(r.bottom - visBottom, r.top - visTop);
  else if (r.top < visTop) main.scrollTop -= visTop - r.top;
  // seitlich scrollender Rahmen (Baum, Tafel, Tabelle am Handy): das aktive Feld ganz sichtbar machen – die Ziffernleiste
  // setzt kein DOM-Fokus, das focusin von scrollFocus.ts greift dort also nicht
  for (let el = field.parentElement; el && el !== main; el = el.parentElement) {
    if (el.scrollWidth <= el.clientWidth + 24) continue;
    const ox = getComputedStyle(el).overflowX;
    if (ox !== "auto" && ox !== "scroll") continue;
    const box = el.getBoundingClientRect();
    const f = field.getBoundingClientRect();
    if (f.left < box.left + 8 || f.right > box.right - 8) el.scrollLeft += f.left + f.width / 2 - (box.left + box.width / 2);
    break;
  }
}


/** true, solange die Media Query zutrifft (für Layout-Entscheidungen, die CSS allein nicht treffen kann) */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => typeof window !== "undefined" && window.matchMedia(query).matches);
  useEffect(() => {
    const list = window.matchMedia(query);
    const update = () => setMatches(list.matches);
    update();
    list.addEventListener("change", update);
    return () => list.removeEventListener("change", update);
  }, [query]);
  return matches;
}

/** Querformat, breit (iPad/Laptop): Eingabe als schmale Leiste unten, Einleitung ggf. neben der Aufgabe */
export const INTRO_SIDE_QUERY = "(orientation: landscape) and (min-width: 900px) and (min-height: 501px)";

/** Breite eines Inhaltselements ohne Umbruch-Auffüllung (Text: tatsächliche Zeilenbreite) */
function contentWidth(el: Element): number {
  if (el.classList.contains("ct-text")) {
    const range = document.createRange();
    range.selectNodeContents(el);
    return range.getBoundingClientRect().width;
  }
  const inner = el.querySelector("table, svg");
  return (inner ?? el).getBoundingClientRect().width;
}

/**
 * Soll die Einleitung neben der Aufgabe stehen? Nur wenn sie hoch (> 30 % des Aufgabenbereichs) ist, ihre Tabellen und
 * Bilder schmal sind (≤ 45 % der Breite, z. B. eine senkrechte Tabelle) und der Text kurz – dann bleibt genug Breite.
 */
export function introFitsBeside(main: HTMLElement, intro: HTMLElement): boolean {
  const width = main.clientWidth;
  const height = intro.getBoundingClientRect().height;
  if (height < main.clientHeight * 0.3) return false;
  const parts = [...intro.querySelectorAll(".ct > *")];
  if (!parts.length) return false;
  // Text darf in der schmalen Spalte umbrechen (solange er kurz ist); Tabellen und Bilder müssen schmal sein
  const text = parts.filter((part) => part.classList.contains("ct-text")).reduce((sum, part) => sum + (part.textContent?.length ?? 0), 0);
  if (text > 260) return false;
  const blocks = parts.filter((part) => !part.classList.contains("ct-text"));
  return blocks.every((part) => contentWidth(part) <= Math.min(width * 0.45, 480));
}
