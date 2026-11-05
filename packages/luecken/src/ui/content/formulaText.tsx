// Klartext-Rechnungen als Formel (MathML) setzen – zentral beim Anzeigen (src/content/formula.ts entscheidet, was eine
// Formel ist und wo sie brechen darf). MathML bricht in Chromium/Safari nicht selbst um, deshalb:
// • Rechenzeile (chain): Passt die Kette in die Zeile, steht sie in einer Zeile. Sonst beginnt jeder Abschnitt („= …“, „≈ …“)
//   eine eigene Zeile, leicht eingerückt untereinander wie im Heft; ist ein Abschnitt allein zu breit, bricht er vor
//   „+“/„−“ (tiefer eingerückt), eine Gruppe allein erst vor „·“/„:“ (noch tiefer). Klammern, Brüche, Wurzeln nie.
//   Was dann noch zu breit ist, scrollt in seiner Zeile (content.css) – abgeschnitten wird nichts.
// • Fließtext: Formel-Stücke inline, Umbruch an jeder Bruchstelle.
import { Fragment, createContext, useContext, useMemo, useLayoutEffect, useRef, type ReactNode } from "react";
import { formulaBlock, type FormulaPart } from "../../content/formula";
import { MathView } from "./MathView";

type Segments = string[][][];

const pieceViews = (pieces: readonly string[]) => pieces.map((tex, n) => (
  <Fragment key={n}>{n > 0 && <wbr />}<MathView tex={tex} inline big /></Fragment>
));

/** Rechenkette: einzeilig, wenn sie passt, sonst Abschnitt je Zeile (Klasse „brk“, gemessen am umgebenden Kasten) */
function Chain({ segs }: { segs: Segments }) {
  const ref = useRef<HTMLSpanElement>(null);
  const key = JSON.stringify(segs);
  useLayoutEffect(() => {
    const el = ref.current;
    const host = el?.parentElement?.closest<HTMLElement>(".ww-calc > div, .worked-calc > span") ?? el?.parentElement;
    if (!el || !host) return;
    let width = -1;
    const check = () => {
      el.classList.remove("brk");
      const overflow = host.scrollWidth > host.clientWidth + 1;
      el.classList.toggle("brk", overflow);
      width = host.clientWidth;
    };
    check();
    // Schrift lädt nach → Breiten ändern sich
    document.fonts?.ready.then(() => { if (ref.current) check(); }).catch(() => undefined);
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => { if (host.clientWidth !== width) check(); });
    observer.observe(host);
    return () => observer.disconnect();
  }, [key]);
  return (
    <span ref={ref} className="rt-chain">
      {segs.map((seg, s) => (
        <span key={s} className="rt-fseg">
          {seg.map((group, g) => (
            <Fragment key={g}>{g > 0 && <wbr />}<span className="rt-fgroup">{pieceViews(group)}</span></Fragment>
          ))}
        </span>
      ))}
    </span>
  );
}

/** Satzzeichen bzw. Wortrest direkt hinter einer Formel („x = 1:“, „x-Achse“) – bricht nicht von ihr weg */
const FORMULA_TAIL = /^(?:[.,;:!?)]+|-\p{L}+)/u;

export function FormulaParts({ parts, renderText, chain = false }: { parts: readonly FormulaPart[]; renderText: (text: string, key: number) => ReactNode; chain?: boolean }) {
  const tailOf = (index: number) => {
    const part = parts[index], next = parts[index + 1];
    return !chain && part && "tex" in part && next && !("tex" in next) ? FORMULA_TAIL.exec(next.text)?.[0] : undefined;
  };
  return (
    <>
      {parts.map((part, index) => {
        if ("tex" in part) {
          if (chain) return <Chain key={index} segs={part.tex} />;
          const pieces = part.tex.flat(2), tail = tailOf(index);
          // kurze Formel („2x + 2y = 80“) nie in sich umbrechen – sie rückt als Ganzes in die nächste Zeile
          const short = pieces.length > 1 && pieces.join("").length <= 24;
          if (short) return <span key={index} className="rt-formula rt-tail"><MathView tex={pieces.join("")} inline big />{tail ? renderText(tail, -1 - index) : null}</span>;
          if (!tail) return <span key={index} className="rt-formula">{pieceViews(pieces)}</span>;
          // letztes Formelstück und Satzzeichen zusammen (MathML ist ein eigener Kasten: davor/dahinter darf sonst umbrochen werden)
          const last = pieces.length - 1;
          return (
            <span key={index} className="rt-formula">
              {pieceViews(pieces.slice(0, last))}{last > 0 && <wbr />}
              <span className="rt-tail">{<MathView tex={pieces[last]} inline big />}{renderText(tail, -1 - index)}</span>
            </span>
          );
        }
        const tail = tailOf(index - 1);
        const text = tail ? part.text.slice(tail.length) : part.text;
        return text ? renderText(text, index) : null;
      })}
    </>
  );
}

const LenientContext = createContext(false);
/** gehört der Text zu einem Block (Lösungsweg, Rückmeldekarte), in dem schon eine Formel steht? Dann auch kurze Rechnungen setzen */
export const useFormulaLenient = () => useContext(LenientContext);

/** Block, in dem Formeln nicht mit Klartext-Rechnungen wechseln: steht irgendwo eine Formel, werden alle Rechnungen gesetzt */
export function FormulaBlock({ texts, children }: { texts: readonly (string | null | undefined | { text: string; mode?: "calc" | "text" })[]; children: ReactNode }) {
  const key = JSON.stringify(texts);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const lenient = useMemo(() => formulaBlock(texts), [key]);
  return <LenientContext.Provider value={lenient}>{children}</LenientContext.Provider>;
}
