// Baustein der Sprachen im gemeinsamen Aufgabenformat: `wortfeld` (ein Wort oder eine kurze Form tippen). Geprüft wird nie hier
// (content/check.ts); die Lösung erscheint nur, wenn der Schritt fertig ist oder die Lösung gezeigt wird.
import { useEffect, useId, useRef, useState } from "react";
import { ArrowBigUp } from "lucide-react";
import { useGap, type GapView } from "@schule/luecken/src/ui/content/gaps";
import type { Sprache } from "../../content/sprache/aufgaben";
import type { WortEingabe, WortLuecke } from "../../content/sprache/luecken";
import "./wortfeld.css";

/** Zeichen, die auf der iPad-Tastatur nur mit langem Drücken erreichbar sind */
const ZEICHEN: Record<Sprache, readonly string[]> = {
  de: ["ä", "ö", "ü", "ß"],
  en: [],
  fr: ["é", "è", "ê", "à", "â", "ç", "î", "ô", "û", "ù", "ë", "ï", "œ"],
  es: ["á", "é", "í", "ó", "ú", "ñ", "ü", "¿", "¡"],
  la: [],
};

/** Großbuchstabe zum Zeichen; „ß“ und die Satzzeichen bleiben, wie sie sind */
const gross = (z: string, sprache: Sprache): string => {
  const g = z.toLocaleUpperCase(sprache);
  return g.length === 1 ? g : z;
};

const SPRACH_NAME: Record<Sprache, string> = { de: "Deutsch", en: "Englisch", fr: "Französisch", es: "Spanisch", la: "Latein" };

type Stand = "offen" | "fehler" | "richtig" | "loesung";
const standVon = (view: GapView<WortEingabe>): Stand =>
  view.mode === "solution" ? (view.ownCorrect ? "richtig" : "loesung") : view.mode === "done" ? "richtig" : view.mark === "error" ? "fehler" : view.mark === "ok" ? "richtig" : "offen";

export function WortfeldView({ node }: { node: { feld: WortLuecke } }) {
  const gap = node.feld;
  const a = gap.aufgabe;
  const view = useGap<WortEingabe>(gap, { kind: "wort", text: a.loesungen[0] ?? "" });
  const feld = useRef<HTMLInputElement>(null);
  const stand = standVon(view);
  const fest = !view.editable;
  const text = view.input.text ?? "";
  const setze = (t: string) => { view.activate(); view.set({ kind: "wort", text: t }); };
  /** Umschalter der Zeichenleiste: gilt wie auf dem iPad für das nächste Zeichen */
  const [hoch, setHoch] = useState(false);
  const vorId = useId();
  const nachId = useId();
  // Mit Maus und Tastatur (Rechner am Beamer) gleich lostippen; am iPad bleibt die Bildschirmtastatur zu, bis das Feld angetippt wird
  useEffect(() => {
    if (view.editable && window.matchMedia("(pointer: fine)").matches) feld.current?.focus({ preventScroll: true });
    // nur bei neuer Aufgabe bzw. neuem Schritt
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gap]);
  /** Zeichen an der Schreibmarke einfügen und die Marke dahinter setzen */
  const einfuegen = (z: string) => {
    const el = feld.current;
    const von = el?.selectionStart ?? text.length;
    const bis = el?.selectionEnd ?? text.length;
    setze(text.slice(0, von) + z + text.slice(bis));
    setHoch(false);
    requestAnimationFrame(() => { el?.focus(); el?.setSelectionRange(von + z.length, von + z.length); });
  };
  const zeichen = ZEICHEN[a.sprache];
  const beschreibung = [a.vor ? vorId : "", a.nach ? nachId : ""].filter(Boolean).join(" ");
  return (
    <div className="sp-wortfeld" data-stand={stand}>
      <div className="sp-wortfeld__zeile">
        {a.vor && <span id={vorId} className="sp-wortfeld__vor" lang={a.sprache}>{a.vor}</span>}
        <input
          ref={feld}
          className="sp-wortfeld__eingabe"
          type="text"
          data-gap={view.index >= 0 && !view.frozen ? view.index : undefined}
          lang={a.sprache}
          value={text}
          size={Math.max(14, text.length + 2)}
          readOnly={fest}
          aria-label={`Antwort auf ${SPRACH_NAME[a.sprache]}`}
          aria-describedby={beschreibung || undefined}
          aria-invalid={stand === "fehler" || undefined}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="done"
          onFocus={() => view.activate()}
          onChange={(e) => setze(e.target.value)}
          // Der Player überhört Tasten aus Eingabefeldern: Enter hier selbst weitergeben (Prüfen bzw. Weiter)
          onKeyDown={(e) => {
            if (e.key === "Escape") e.currentTarget.blur(); // danach gelten wieder die Tasten des Players (Esc = Übung verlassen)
            if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
            e.preventDefault();
            if (!e.repeat) view.submit?.();
          }}
        />
        {a.nach && <span id={nachId} className="sp-wortfeld__nach" lang={a.sprache}>{a.nach}</span>}
      </div>
      {stand === "loesung" && <p className="sp-wortfeld__loesung">Richtig wäre: <strong lang={a.sprache}>{a.loesungen[0]}</strong></p>}
      {!fest && zeichen.length > 0 && (
        <div className="sp-wortfeld__zeichen" role="group" aria-label="Sonderzeichen">
          <button type="button" className="sp-wortfeld__taste sp-wortfeld__hoch" aria-pressed={hoch} aria-label="Großbuchstaben" onPointerDown={(e) => e.preventDefault()} onClick={() => setHoch(!hoch)}>
            <ArrowBigUp size={22} aria-hidden="true" />
          </button>
          {zeichen.map((z) => {
            const t = hoch ? gross(z, a.sprache) : z;
            return <button key={z} type="button" lang={a.sprache} className="sp-wortfeld__taste" onPointerDown={(e) => e.preventDefault()} onClick={() => einfuegen(t)}>{t}</button>;
          })}
        </div>
      )}
    </div>
  );
}
