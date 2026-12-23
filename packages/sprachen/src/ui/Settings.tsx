// Dialog „Einstellungen“: Schrift der Texte (Standard, OpenDyslexic, Lexend) als Vorschau-Kärtchen, sofort wirksam.
// Erreichbar im Kontomenü (Kinder und Lehrkräfte).
import { useEffect, useRef } from "react";
import { Check, X } from "lucide-react";
import "./settings.css";
import { setTextFont, useTextFont, type TextFont } from "@schule/kern/src/ui/textFontPrefs";
import { GiltFuerAlleHinweis } from "@schule/kern/src/ui/GiltFuerAlleHinweis";

export const TEXT_FONT_INFO: { id: TextFont; name: string; text: string }[] = [
  { id: "standard", name: "Standard", text: "Die normale Schrift der App." },
  { id: "dyslexic", name: "OpenDyslexic", text: "Leichter lesbar bei Legasthenie: Buchstaben mit schwerem Fuß, die sich schwerer verwechseln lassen." },
  { id: "lexend", name: "Lexend", text: "Ruhige, weit gesetzte Schrift. Sie wurde entwickelt, damit Texte flüssiger gelesen werden." },
];

export function SettingsDialog({ onClose, title = "Einstellungen" }: { onClose: () => void; /** Fenstertitel; Lehrkräfte: wie der Menüpunkt („Anzeige“) */ title?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const textFont = useTextFont();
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
        <div className="padset-panel">
          <h3 className="padset-sub">Schrift</h3>
          <div className="padset-options two" role="radiogroup" aria-label="Schrift">
            {TEXT_FONT_INFO.map((option) => (
              <button key={option.id} type="button" role="radio" aria-checked={textFont === option.id} className="padset-opt" onClick={() => setTextFont(option.id)}>
                <span className={"padset-textfont tf-" + option.id}>Welcher Block kommt als Nächstes?</span>
                <strong>{option.name}{check(textFont === option.id)}</strong>
                <span className="padset-text">{option.text}</span>
              </button>
            ))}
          </div>
          <GiltFuerAlleHinweis feld="textFont" onClose={onClose} />
        </div>
        <div className="padset-actions"><button type="button" className="button primary" onClick={onClose}>Fertig</button></div>
      </div>
    </dialog>
  );
}
