// Abbildung aus Typst/CeTZ (packages/kern/typst, scripts/typst-bilder.ts) als eingebettetes SVG. Eingebettet statt <img>, damit die
// Farben als CSS-Variablen dem hellen und dunklen Modus folgen. Der Inhalt stammt nur aus den im Repo erzeugten SVGs (Build-Artefakt).
// Größe: natürliche Breite (pt) mal `massstab`, höchstens die Breite des Behälters. So ist die Schrift in allen Bildern gleich groß.
import { useEffect, useState, type CSSProperties } from "react";
import "./typst-bild.css";

export function TypstBild({ svg, glyphen, label, massstab = 1.6, className }: {
  /** Inhalt eines erzeugten SVG (Import mit ?raw) */
  svg: string;
  /** Bei Abbildungen mit Stufen: gemeinsame Buchstaben aus name/_glyphen.svg (siehe useTypstStufe) */
  glyphen?: string;
  /** Beschreibung für Screenreader */
  label: string;
  /** px je pt bei voller Größe (1,6: Schrift 10 pt ≈ 16 px) */
  massstab?: number;
  className?: string;
}) {
  const breite = Number(/data-breite="([\d.]+)"/.exec(svg)?.[1] ?? 0);
  const style = breite ? ({ "--typst-breite": `${Math.round(breite * massstab)}px` } as CSSProperties) : undefined;
  return (
    <>
      {glyphen && <span className="typst-glyphen-box" aria-hidden="true" dangerouslySetInnerHTML={{ __html: glyphen }} />}
      <div className={"typst-bild-box" + (className ? ` ${className}` : "")} role="img" aria-label={label} style={style} dangerouslySetInnerHTML={{ __html: svg }} />
    </>
  );
}

/**
 * Stufen einer Abbildung, jede Stufe wird erst beim Ansehen geladen (eigene kleine Datei im Build, etwa 4 KB):
 *   const BRAGG = import.meta.glob("./svg/bragg/*.svg", { query: "?raw", import: "default" }) as TypstStufen;
 *   const { svg, glyphen } = useTypstStufe(BRAGG, String(theta));
 * Bis eine neue Stufe da ist, bleibt die vorige stehen (kein Flackern beim Ziehen); die Nachbarstufen werden vorab geholt.
 */
export type TypstStufen = Record<string, () => Promise<string>>;

const geladen = new Map<() => Promise<string>, Promise<string>>();
const laden = (f: () => Promise<string>): Promise<string> => {
  let p = geladen.get(f);
  if (!p) { p = f(); geladen.set(f, p); p.catch(() => geladen.delete(f)); }
  return p;
};

export function useTypstStufe(dateien: TypstStufen, schluessel: string): { svg: string; glyphen: string | undefined } {
  const pfade = Object.keys(dateien).sort((a, b) => a.localeCompare(b, "de", { numeric: true }));
  const name = (pfad: string) => pfad.slice(pfad.lastIndexOf("/") + 1, -".svg".length);
  const glyphenPfad = pfade.find((p) => name(p) === "_glyphen");
  const stufen = pfade.filter((p) => p !== glyphenPfad);
  const pfad = stufen.find((p) => name(p) === schluessel);
  const [svg, setSvg] = useState("");
  const [glyphen, setGlyphen] = useState<string | undefined>(undefined);
  useEffect(() => {
    let live = true;
    if (glyphenPfad) void laden(dateien[glyphenPfad]!).then((g) => { if (live) setGlyphen(g); });
    return () => { live = false; };
  }, [dateien, glyphenPfad]);
  useEffect(() => {
    if (!pfad) return;
    let live = true;
    void laden(dateien[pfad]!).then((s) => { if (live) setSvg(s); });
    const i = stufen.indexOf(pfad);
    for (const j of [i - 2, i - 1, i + 1, i + 2]) if (stufen[j]) void laden(dateien[stufen[j]]!);
    return () => { live = false; };
    // stufen ist aus dateien abgeleitet
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateien, pfad]);
  return { svg, glyphen };
}
