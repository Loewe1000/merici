// Gemeinsame Bausteine der Mathe-Zugspiele (Nim, Teilerjagd, Wer sagt 20, Landnahme, Mal-Tausend, Zwischen-Duell, Quadrate):
// Dinge, die durch das Bild fliegen, ein eigener Ziffernblock (die Bildschirmtastatur verdeckt am iPad das Brett),
// die Breite eines Elements und die Figuren der beiden Seiten. Farben: Du = Grün (--accent), Gegner = Koralle (--accent-2).
import { useEffect, useRef, useState, type RefObject } from "react";
import { Delete } from "lucide-react";
import { wenigBewegung } from "@schule/kern/src/ui/spiele/gefuehl/funken";
import "./zug-buehne.css";

export const gross = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Ein kleines Ding fliegt von einem Element zum anderen (Münze, Punkt, Stein). Ohne Bewegung passiert nichts. */
export function flieg(von: Element | null, nach: Element | null, inhalt: string, klasse: string, warte = 0) {
  if (!von || !nach || wenigBewegung() || typeof document === "undefined") return;
  const a = von.getBoundingClientRect(), b = nach.getBoundingClientRect();
  const el = document.createElement("span");
  el.className = "zb-flug " + klasse;
  el.setAttribute("aria-hidden", "true");
  el.textContent = inhalt;
  el.style.left = `${a.left + a.width / 2}px`;
  el.style.top = `${a.top + a.height / 2}px`;
  document.body.appendChild(el);
  const dx = b.left + b.width / 2 - a.left - a.width / 2, dy = b.top + b.height / 2 - a.top - a.height / 2;
  const t = el.animate?.([
    { transform: "translate(-50%, -50%) scale(1)", opacity: 1 },
    { transform: `translate(-50%, -50%) translate(${dx * 0.5}px, ${dy * 0.5 - 60}px) scale(1.25)`, opacity: 1, offset: 0.5 },
    { transform: `translate(-50%, -50%) translate(${dx}px, ${dy}px) scale(.6)`, opacity: 0.2 },
  ], { duration: 800, delay: warte, easing: "cubic-bezier(.45,.05,.4,1)", fill: "both" });
  if (t) t.onfinish = () => el.remove(); else el.remove();
  setTimeout(() => el.remove(), 1400 + warte);
}

/** Breite eines Elements in Pixeln (0, solange unbekannt) */
export function useBreite<T extends HTMLElement>(): [RefObject<T | null>, number] {
  const ref = useRef<T>(null);
  const [b, setB] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const messe = () => setB(Math.floor(el.clientWidth));
    messe();
    if (typeof ResizeObserver === "undefined") return;
    const o = new ResizeObserver(messe);
    o.observe(el);
    return () => o.disconnect();
  }, []);
  return [ref, b];
}

/** Ziffernblock mit Anzeige. `komma`: Kommazahlen. Die Tasten der echten Tastatur gehen auch (Fokus auf der Anzeige). */
export function Tastenfeld({ wert, setze, komma, aus, beschriftung, platzhalter, onEnter }: {
  wert: string; setze: (w: string) => void; komma?: boolean; aus?: boolean; beschriftung: string; platzhalter: string; onEnter?: () => void;
}) {
  const tippe = (z: string) => {
    if (aus) return;
    if (z === "," && (!komma || wert.includes(","))) return;
    if (wert.length >= 5) return;
    setze(z === "," && wert === "" ? "0," : wert + z);
  };
  const tasten = ["1", "2", "3", "4", "5", "6", "7", "8", "9", komma ? "," : "", "0", "weg"];
  return (
    <div className={"zb-tasten" + (aus ? " aus" : "")}>
      <input
        className="zb-anzeige" inputMode="none" autoComplete="off" value={wert} disabled={aus} aria-label={beschriftung} placeholder={platzhalter}
        onChange={(e) => setze(e.target.value.replace(".", ",").replace(komma ? /[^\d,]/g : /\D/g, "").slice(0, 5))}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); onEnter?.(); } }}
      />
      <div className="zb-block" role="group" aria-label="Ziffernblock">
        {tasten.map((t, i) => t === "" ? <span key={i} /> : (
          <button key={i} type="button" disabled={aus} aria-label={t === "weg" ? "Letzte Ziffer löschen" : t === "," ? "Komma" : t}
            onClick={() => (t === "weg" ? setze(wert.slice(0, -1)) : tippe(t))}>
            {t === "weg" ? <Delete size={22} aria-hidden="true" /> : t}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Zwei Punktestände als Wettlauf zum Ziel (Balken mit Marke) */
export function Rennen({ ich, andere, ziel, nameIch = "Du", nameAndere, zeige = String }: {
  ich: number; andere: number; ziel: number; nameIch?: string; nameAndere: string; zeige?: (n: number) => string;
}) {
  const zeile = (klasse: "ich" | "andere", name: string, wert: number) => (
    <div className={"zb-bahn " + klasse}>
      <span className="zb-name">{name}</span>
      <span className="zb-spur"><i style={{ width: `${Math.min(100, (wert / ziel) * 100)}%` }} /><b className="zb-figur" style={{ left: `${Math.min(100, (wert / ziel) * 100)}%` }} /></span>
      <strong key={wert}>{zeige(wert)}</strong>
    </div>
  );
  return (
    <div className="zb-rennen" role="group" aria-label={`Ziel ${zeige(ziel)}`}>
      {zeile("ich", nameIch, ich)}
      {zeile("andere", nameAndere, andere)}
    </div>
  );
}
