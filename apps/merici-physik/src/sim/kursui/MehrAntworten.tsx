// Knopf über „Prüfen“: erscheint, solange im Antwortbereich eine Antwort unter der festen Knopfzeile verborgen ist, und scrollt zu ihr.
import { ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export function MehrAntworten() {
  const marke = useRef<HTMLSpanElement>(null);
  const [verdeckt, setVerdeckt] = useState<Element | null>(null);
  useEffect(() => {
    const leiste = marke.current?.parentElement;
    const bereich = leiste?.closest<HTMLElement>(".labor-antwort");
    if (!leiste || !bereich || typeof ResizeObserver === "undefined") return;
    const pruefe = () => {
      const grenze = Math.min(leiste.getBoundingClientRect().top, bereich.getBoundingClientRect().bottom);
      setVerdeckt([...bereich.querySelectorAll(".kurs-option")].find((o) => o.getBoundingClientRect().bottom > grenze + 6) ?? null);
    };
    const groesse = new ResizeObserver(pruefe);
    groesse.observe(bereich);
    const inhalt = new MutationObserver(() => requestAnimationFrame(pruefe));
    inhalt.observe(bereich, { childList: true, subtree: true });
    bereich.addEventListener("scroll", pruefe, { passive: true });
    pruefe();
    return () => { groesse.disconnect(); inhalt.disconnect(); bereich.removeEventListener("scroll", pruefe); };
  }, []);
  const zeigen = () => {
    const leiste = marke.current?.parentElement;
    const bereich = leiste?.closest<HTMLElement>(".labor-antwort");
    if (verdeckt && leiste && bereich) bereich.scrollBy({ top: verdeckt.getBoundingClientRect().bottom - leiste.getBoundingClientRect().top + 40, behavior: "smooth" });
  };
  return (
    <span ref={marke} hidden={!verdeckt} style={{ display: verdeckt ? "contents" : "none" }}>
      {verdeckt && <button type="button" className="kurs-mehr-antworten" onClick={zeigen}><ChevronDown size={16} aria-hidden="true" /> Weitere Antworten</button>}
    </span>
  );
}
