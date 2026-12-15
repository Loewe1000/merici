// Dialog „Einstellungen“ (früher „Tastenfeld & Formeln“): drei Anordnungen des Tastenfelds und zwei Formelschriften als Vorschau-Kärtchen, sofort wirksam. Erreichbar im Kontomenü (Kinder und Lehrkräfte),
// am Tastenfeld im Player (kleiner Knopf) und auf #/dev/eingabe. Die Wahl gilt für alle Aufgaben mit Tastenfeld.
import { useEffect, useRef, useState } from "react";
import { Check, Keyboard, X } from "lucide-react";
import { setPadLayout, usePadLayout, type PadLayout } from "@schule/luecken/src/ui/padPrefs";
import { setMathFont, useMathFont, type MathFont } from "@schule/luecken/src/ui/mathFontPrefs";
import { setTextFont, useTextFont, type TextFont } from "@schule/kern/src/ui/textFontPrefs";
import { setFormulaNotation, useFormulaNotation } from "@schule/luecken/src/ui/workshop/notationPref";
import { MathView } from "@schule/luecken/src/ui/content/MathView";
import { GiltFuerAlleHinweis } from "@schule/kern/src/ui/GiltFuerAlleHinweis";
import { MethodOptions } from "./MethodChooser";
import { OP_TITLE, OP_WORD, setCalcMethod, shownMethod, useMethodPrefs } from "@schule/luecken/src/ui/methodPrefs";
import { CALC_OPS, type CalcMethod } from "../content";

export const PAD_LAYOUT_INFO: { id: PadLayout; name: string; text: string }[] = [
  { id: "block", name: "Kompakt-Block", text: "Alle Tasten in einem Block unten: Ziffern links, Rechenzeichen in der Mitte, Sondertasten rechts. Das ist die Standardeinstellung." },
  { id: "layers", name: "Zwei Ebenen", text: "Zuerst Ziffern, Rechenzeichen und Variablen. Ein Knopf blendet die Sondertasten wie x², √ oder sin ein. Dafür sind die Tasten größer." },
  { id: "float", name: "Schwebend am Feld", text: "Das Tastenfeld hängt direkt unter der Lücke, die du gerade ausfüllst. Du kannst es verschieben oder einklappen. Auf dem Handy steht es unten." },
];

const grid = (cols: number, rows: number, x: number, y: number, w: number, h: number, gap: number, cls: (i: number) => string) => {
  const cw = (w - gap * (cols - 1)) / cols;
  const ch = (h - gap * (rows - 1)) / rows;
  return Array.from({ length: cols * rows }, (_, i) => (
    <rect key={`${x}-${y}-${i}`} className={cls(i)} x={x + (i % cols) * (cw + gap)} y={y + Math.floor(i / cols) * (ch + gap)} width={cw} height={ch} rx="1.6" strokeWidth=".8" />
  ));
};

/** kleine Abbildung der Anordnung (Schema, keine Bildschirmkopie) */
function Preview({ id }: { id: PadLayout }) {
  return (
    <svg className="padset-preview" viewBox="0 0 120 86" aria-hidden="true" focusable="false">
      <rect className="pv-screen" x="22" y="3" width="76" height="80" rx="5" strokeWidth="1" />
      <rect className="pv-line" x="28" y="9" width="56" height="3" rx="1.5" />
      <rect className="pv-line" x="28" y="15" width="40" height="3" rx="1.5" />
      {id === "float" ? (
        <>
          <rect className="pv-gap" x="28" y="24" width="30" height="9" rx="2.5" />
          <rect className="pv-line" x="28" y="62" width="44" height="3" rx="1.5" />
          <rect className="pv-card" x="31" y="36" width="60" height="42" rx="4" />
          <rect className="pv-line" x="52" y="39" width="18" height="2.4" rx="1.2" />
          {grid(3, 4, 35, 44, 26, 30, 1.6, () => "pv-key")}
          {grid(2, 4, 65, 44, 22, 30, 1.6, (i) => (i === 6 || i === 7 ? "pv-go" : i % 2 ? "pv-op" : "pv-key"))}
        </>
      ) : (
        <>
          <rect className="pv-gap" x="28" y="24" width="30" height="9" rx="2.5" />
          <rect className="pv-line" x="28" y="37" width="50" height="3" rx="1.5" />
          {id === "block" ? (
            <>
              {grid(3, 4, 26, 52, 30, 27, 1.6, () => "pv-key")}
              {grid(2, 4, 58, 52, 20, 27, 1.6, (i) => (i >= 6 ? "pv-go" : "pv-op"))}
              {grid(2, 4, 80, 52, 14, 27, 1.6, (i) => (i % 2 ? "pv-op" : "pv-var"))}
            </>
          ) : (
            <>
              {grid(6, 4, 26, 52, 68, 27, 1.6, (i) => (i === 21 ? "pv-op" : i >= 22 ? "pv-go" : i % 6 === 5 ? "pv-var" : i % 6 >= 3 ? "pv-op" : "pv-key"))}
            </>
          )}
        </>
      )}
    </svg>
  );
}

export const MATH_FONT_INFO: { id: MathFont; name: string; text: string }[] = [
  { id: "fira", name: "Fira Math", text: "Schlicht und serifenlos, passt zur Schrift der App. Standard." },
  { id: "ncm", name: "New Computer Modern Sans", text: "Wie im Mathebuch: Ziffern ohne Serifen, Variablen kursiv." },
];
export const TEXT_FONT_INFO: { id: TextFont; name: string; text: string }[] = [
  { id: "standard", name: "Standard", text: "Die normale Schrift der App." },
  { id: "dyslexic", name: "OpenDyslexic", text: "Leichter lesbar bei Legasthenie: Buchstaben mit schwerem Fuß, die sich schwerer verwechseln lassen." },
  { id: "lexend", name: "Lexend", text: "Ruhige, weit gesetzte Schrift. Sie wurde entwickelt, damit Texte flüssiger gelesen werden." },
];
const FONT_SAMPLE = String.raw`f(x)=\frac{1}{2}x^{2}-3x+\sqrt{2}`;

/** Reiter im Dialog „Einstellungen“ */
export type SettingsSection = "tasten" | "schrift" | "rechnen" | "werkstatt";

/**
 * Dialog „Einstellungen“ (Kinder und Lehrkräfte, Kontomenü): Reiter statt einer langen Liste (Wunsch Lehrkraft 28.10.) –
 * Tastenfeld · Schrift (Formel- und Textschrift) · Rechenwege (Kinder) · Werkstatt (Lehrkräfte mit Werkstatt). start = erster
 * Reiter (z. B. „Tastenfeld ändern“ am Tastenfeld).
 */
export function PadSettingsDialog({ onClose, title = "Einstellungen", workshop = false, methods = false, start = "tasten" }: {
  onClose: () => void;
  /** Fenstertitel; Lehrkräfte: wie der Menüpunkt („Tastenfeld und Anzeige“) */
  title?: string;
  /** Lehrkräfte mit Werkstatt: Reiter „Werkstatt“ mit der Formel-Schreibweise der Werkstatt */
  workshop?: boolean;
  /** Kinder: Reiter „Rechenwege“ (schriftliche Verfahren) */
  methods?: boolean;
  start?: SettingsSection;
}) {
  const methodPrefs = useMethodPrefs();
  const ref = useRef<HTMLDialogElement>(null);
  const layout = usePadLayout();
  const font = useMathFont();
  const textFont = useTextFont();
  const notation = useFormulaNotation();
  const sections: { id: SettingsSection; label: string }[] = [
    { id: "tasten", label: "Tastenfeld" },
    { id: "schrift", label: "Schrift" },
    ...(methods ? [{ id: "rechnen" as const, label: "Rechenwege" }] : []),
    ...(workshop ? [{ id: "werkstatt" as const, label: "Werkstatt" }] : []),
  ];
  const [section, setSection] = useState<SettingsSection>(sections.some((item) => item.id === start) ? start : "tasten");
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => { if (dialog?.open) dialog.close(); };
  }, []);
  const check = (on: boolean) => on && <Check className="padset-check" size={20} strokeWidth={2.6} aria-hidden="true" />;
  return (
    <dialog ref={ref} className="padset-dialog" aria-labelledby="padset-title" onCancel={(event) => { event.preventDefault(); onClose(); }} onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="padset">
        <div className="padset-head">
          <div>
            <h2 id="padset-title">{title}</h2>
            <p>Die Wahl gilt sofort.</p>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Schließen"><X size={22} aria-hidden="true" /></button>
        </div>
        <div className="padset-tabs" role="tablist" aria-label="Bereiche der Einstellungen">
          {sections.map((item) => (
            <button key={item.id} type="button" role="tab" aria-selected={section === item.id} className={"padset-tab" + (section === item.id ? " on" : "")} onClick={() => setSection(item.id)}>{item.label}</button>
          ))}
        </div>
        <div role="tabpanel" className="padset-panel">
          {section === "tasten" && (
            <>
              <p className="padset-lead">So sind die Tasten beim Üben angeordnet.</p>
              <div className="padset-options" role="radiogroup" aria-label="Anordnung des Tastenfelds">
                {PAD_LAYOUT_INFO.map((option) => (
                  <button key={option.id} type="button" role="radio" aria-checked={layout === option.id} className="padset-opt" onClick={() => setPadLayout(option.id)}>
                    <Preview id={option.id} />
                    <strong>{option.name}{check(layout === option.id)}</strong>
                    <span className="padset-text">{option.text}</span>
                  </button>
                ))}
              </div>
              <GiltFuerAlleHinweis feld="padLayout" onClose={onClose} />
            </>
          )}
          {section === "schrift" && (
            <>
              <h3 className="padset-sub">Formelschrift</h3>
              <div className="padset-options two" role="radiogroup" aria-label="Formelschrift">
                {MATH_FONT_INFO.map((option) => (
                  <button key={option.id} type="button" role="radio" aria-checked={font === option.id} className="padset-opt" onClick={() => setMathFont(option.id)}>
                    <span className={"padset-font font-" + option.id}><MathView tex={FONT_SAMPLE} /></span>
                    <strong>{option.name}{check(font === option.id)}</strong>
                    <span className="padset-text">{option.text}</span>
                  </button>
                ))}
              </div>
              <GiltFuerAlleHinweis feld="mathFont" onClose={onClose} />
              <h3 className="padset-sub">Schrift für Aufgabentexte</h3>
              <div className="padset-options two" role="radiogroup" aria-label="Schrift für Aufgabentexte">
                {TEXT_FONT_INFO.map((option) => (
                  <button key={option.id} type="button" role="radio" aria-checked={textFont === option.id} className="padset-opt" onClick={() => setTextFont(option.id)}>
                    <span className={"padset-textfont tf-" + option.id}>Wie viele Äpfel sind es?</span>
                    <strong>{option.name}{check(textFont === option.id)}</strong>
                    <span className="padset-text">{option.text}</span>
                  </button>
                ))}
              </div>
              <GiltFuerAlleHinweis feld="textFont" onClose={onClose} />
            </>
          )}
          {section === "rechnen" && (
            <>
              <p className="padset-lead">So rechnest du schriftlich. Die Aufgaben zeigen dann diesen Weg.</p>
              {CALC_OPS.map((op) => (
                <section key={op} className="mc-section">
                  <h3 className="padset-sub">{OP_TITLE[op]}</h3>
                  <MethodOptions op={op} value={shownMethod(methodPrefs, op)} onPick={(method) => setCalcMethod(op, method as CalcMethod)} label={`Wie rechnest du schriftlich ${OP_WORD[op]}?`} />
                </section>
              ))}
            </>
          )}
          {section === "werkstatt" && (
            <>
              <h3 className="padset-sub">Formel-Schreibweise in der Werkstatt</h3>
              <div className="padset-options two" role="radiogroup" aria-label="Formel-Schreibweise in der Werkstatt">
                {([["tex", "TeX", "\\frac{1}{2}, x^{2}, \\sqrt{x}"], ["typst", "Typst", "frac(1, 2), x^2, sqrt(x)"]] as const).map(([id, name, sample]) => (
                  <button key={id} type="button" role="radio" aria-checked={notation === id} className="padset-opt" onClick={() => setFormulaNotation(id)}>
                    <strong>{name}{check(notation === id)}</strong>
                    <span className="padset-text"><code>{sample}</code></span>
                  </button>
                ))}
              </div>
              <p className="padset-note small-print muted">Neue Übungen starten so (ohne eigene Wahl mit Typst). Eine geöffnete Übung behält ihre Schreibweise.</p>
              <GiltFuerAlleHinweis feld="formulaNotation" onClose={onClose} />
            </>
          )}
        </div>
        <div className="padset-actions"><button type="button" className="button primary" onClick={onClose}>Fertig</button></div>
      </div>
    </dialog>
  );
}

/** kleiner, unauffälliger Knopf „Tastenfeld ändern“ (öffnet den Dialog) */
export function PadLayoutButton({ className = "" }: { className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={"pad-layout-open " + className} onClick={() => setOpen(true)} aria-label="Anordnung des Tastenfelds ändern" title="Anordnung des Tastenfelds ändern" data-keep-enter>
        <Keyboard size={18} aria-hidden="true" /><span className="pad-layout-word">Tastenfeld ändern</span>
      </button>
      {open && <PadSettingsDialog onClose={() => setOpen(false)} />}
    </>
  );
}
