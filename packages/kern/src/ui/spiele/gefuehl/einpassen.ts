// Ein laufendes Spiel soll auf einen Bildschirm passen: große Zeichnungen (SVG) werden so weit schmaler gemacht, bis das
// Spielfeld in die Höhe passt. Nur die Breite wird begrenzt, die Höhe folgt: Tippstellen bleiben dabei richtig.
// Passt es trotzdem nicht und die Knopfleiste klebt über dem Inhalt, bekommt sie eine Kante und einen Hinweis (data-klebt).
import { useEffect, type RefObject } from "react";

const MIN_HOEHE = 300;
/** Zeichnungen, auf denen man tippt oder zieht, bleiben groß genug zum Treffen und Lesen */
const MIN_HOEHE_BEDIENEN = 440;
/** Platz für die Kopfzeile des Rahmens und etwas Luft */
const KOPF = 84;

const KLEBER = ".sm-leiste, .spiel-zielen > .schiessen, .aufstellen-hilfe > .spiel-knoepfe";
const EINGABEN = "input:not([type=range]):not([type=radio]):not([type=checkbox]):not([type=hidden]):not(:disabled)";

function bedienbar(s: SVGSVGElement) {
  const stil = getComputedStyle(s);
  return stil.touchAction !== "auto" || stil.cursor !== "auto" || !!s.querySelector("[role=button], [tabindex], .treffer, .tippfeld");
}

/** leere Eingaben, die unter der klebenden Leiste (oder unter der Bildschirmkante) liegen */
function verdeckt(feld: HTMLElement, leiste: Element) {
  const oben = leiste.getBoundingClientRect().top;
  return [...feld.querySelectorAll<HTMLInputElement>(EINGABEN)].find((i) => !i.value && !leiste.contains(i) && i.getBoundingClientRect().bottom > oben + 8);
}

/** was rollt: eine Fläche über der Seite (Kurse) oder die Seite selbst */
function rollt(feld: HTMLElement): Element | Window {
  for (let e = feld.parentElement; e && e !== document.body; e = e.parentElement) if (/auto|scroll/.test(getComputedStyle(e).overflowY)) return e;
  return window;
}

function markiere(feld: HTMLElement) {
  for (const leiste of feld.querySelectorAll<HTMLElement>(KLEBER)) {
    leiste.removeAttribute("data-klebt");
    const jetzt = leiste.getBoundingClientRect().top;
    const vorher = leiste.style.position;
    leiste.style.position = "static";
    const eigentlich = leiste.getBoundingClientRect().top;
    leiste.style.position = vorher;
    if (eigentlich - jetzt > 6) leiste.setAttribute("data-klebt", verdeckt(feld, leiste) ? "eingabe" : "weiter");
  }
}

export function useEinpassen(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const feld = ref.current;
    if (!feld || typeof ResizeObserver === "undefined") return;
    const geaendert = new Set<SVGSVGElement>();
    let bild = 0;
    let bildRollen = 0;
    const verkleinere = () => {
      // erst zurücksetzen, dann neu rechnen (alles in einem Bild, ohne Flackern)
      geaendert.forEach((s) => { s.style.maxWidth = ""; s.style.marginInline = ""; });
      geaendert.clear();
      const frei = window.innerHeight - KOPF;
      if (feld.offsetHeight <= frei) return;
      const bilder = [...feld.querySelectorAll("svg")]
        .filter((s) => !s.closest("button"))
        .map((s) => ({ s, r: s.getBoundingClientRect() }))
        .filter((b) => b.r.width >= 240 && b.r.height > MIN_HOEHE)
        .sort((a, b) => b.r.height - a.r.height);
      for (const { s } of bilder) {
        const zuviel = feld.offsetHeight - frei;
        if (zuviel <= 0) break;
        const r = s.getBoundingClientRect();
        const hoehe = Math.max(bedienbar(s) ? MIN_HOEHE_BEDIENEN : MIN_HOEHE, r.height - zuviel);
        if (hoehe >= r.height) continue;
        s.style.maxWidth = `${Math.floor((r.width * hoehe) / r.height)}px`;
        s.style.marginInline = "auto";
        geaendert.add(s);
      }
    };
    const bald = () => { cancelAnimationFrame(bild); bild = requestAnimationFrame(() => { verkleinere(); markiere(feld); }); };
    const beimRollen = () => { cancelAnimationFrame(bildRollen); bildRollen = requestAnimationFrame(() => markiere(feld)); };
    // Tipp auf die Leiste selbst (nicht auf einen Knopf): dorthin rollen, wo es weitergeht
    const tipp = (e: Event) => {
      const leiste = e.target as HTMLElement;
      if (!leiste.hasAttribute?.("data-klebt")) return;
      const eingabe = verdeckt(feld, leiste);
      if (eingabe) eingabe.scrollIntoView({ block: "center", behavior: "smooth" });
      else rollt(feld).scrollBy({ top: window.innerHeight / 2, behavior: "smooth" });
    };
    const beobachter = new ResizeObserver(bald);
    beobachter.observe(feld);
    window.addEventListener("resize", bald);
    document.addEventListener("scroll", beimRollen, true);
    feld.addEventListener("input", beimRollen);
    feld.addEventListener("click", tipp);
    return () => {
      cancelAnimationFrame(bild); cancelAnimationFrame(bildRollen); beobachter.disconnect();
      window.removeEventListener("resize", bald); document.removeEventListener("scroll", beimRollen, true);
      feld.removeEventListener("input", beimRollen); feld.removeEventListener("click", tipp);
    };
  }, [ref]);
}
