// Einheitenauswahl (Größe mit Einheit): Maßzahl und Einheit stehen in EINEM Rahmen wie eine Größe. Am aktiven Feld darunter
// Ziffernblock (keine Systemtastatur) und Einheiten; die Einheiten erscheinen erst nach der ersten Ziffer. Angeboten werden
// die Einheiten der Aufgabe und bis zu zwei Verwandte (einheitenAuswahlListe.ts). Die Ansicht kennt die richtige Einheit nicht.
import { useEffect, useId, useMemo, useRef, useState, type FocusEvent, type KeyboardEvent, type ReactNode, type SyntheticEvent } from "react";
import { flushSync } from "react-dom";
import { ChevronDown } from "lucide-react";
import { UnitMath } from "./unitMath";
import { GroesseAnzeige } from "./groesseAnzeige";
import { ZiffernBlock, zahlAnzeige, zahlAusAnzeige, zifferTaste } from "./ziffernBlock";
import { einheitName } from "../../content/einheitName";
import { einheitenAngebot } from "./einheitenAuswahlListe";
import { tastenfeld, useEinheitenfeldMelden, useTastenfeldZu } from "../../logic/tastenfeldWahl";
import "./einheitenAuswahl.css";

const halten = (e: SyntheticEvent) => e.preventDefault();
/** Zeichen, die in einer Maßzahl vorkommen (auch „6,6·10^-34“ von der Tastatur) */
const KEINE_ZAHL = /[^0-9.,+\-−·*x×^eE⁰¹²³⁴⁵⁶⁷⁸⁹⁻ ]/g;

function rollerVon(el: Element): Element | null {
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
    if (/(auto|scroll)/.test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight) return p;
  }
  return document.scrollingElement;
}

/**
 * Offen ist nur das Feld, an dem gearbeitet wird. Zugeklappt wird erst NACH dem Antippen von etwas anderem, sonst rutschte
 * zum Beispiel „Prüfen“ unter dem Finger weg; das Angetippte bleibt dabei an seiner Stelle.
 */
function useOffen(root: React.RefObject<HTMLDivElement | null>) {
  const [offen, setOffen] = useState(false);
  // schrumpfender Platzhalter, falls die Seite den Sprung beim Zuklappen nicht durch Rollen ausgleichen kann
  const [luecke, setLuecke] = useState(0);
  // nur die Tabulatortaste klappt beim Verlassen sofort zu (auf Touch-Geräten kommt der Fokuswechsel VOR dem Klick)
  const perTab = useRef(false);
  useEffect(() => {
    if (!offen) return;
    let start: { x: number; y: number } | null = null;
    let warten: ReturnType<typeof setTimeout> | undefined;
    const drin = (e: Event) => !!root.current && e.composedPath().includes(root.current);
    const runter = (e: PointerEvent) => { perTab.current = false; start = drin(e) ? null : { x: e.clientX, y: e.clientY }; };
    const hoch = (e: PointerEvent) => {
      if (!start || Math.hypot(e.clientX - start.x, e.clientY - start.y) > 10) return;
      const ziel = e.target as Element;
      warten = setTimeout(() => {
        const vorher = ziel.isConnected ? ziel.getBoundingClientRect().top : null;
        flushSync(() => setOffen(false));
        if (vorher === null || !ziel.isConnected) return;
        rollerVon(ziel)?.scrollBy(0, ziel.getBoundingClientRect().top - vorher);
        // nur beim Wechsel in ein anderes Größenfeld: dessen Stelle halten, auch wenn nicht weit genug gerollt werden kann
        const rest = vorher - ziel.getBoundingClientRect().top;
        if (rest > 1 && ziel.closest(".ew")) setLuecke(rest);
      }, 250);
    };
    const abbruch = () => { start = null; };
    const taste = (e: globalThis.KeyboardEvent) => { perTab.current = e.key === "Tab"; };
    document.addEventListener("keydown", taste, true);
    document.addEventListener("pointerdown", runter, true);
    document.addEventListener("pointerup", hoch, true);
    document.addEventListener("pointercancel", abbruch, true);
    return () => {
      clearTimeout(warten);
      document.removeEventListener("keydown", taste, true);
      document.removeEventListener("pointerdown", runter, true);
      document.removeEventListener("pointerup", hoch, true);
      document.removeEventListener("pointercancel", abbruch, true);
    };
  }, [offen, root]);
  // mit der Tastatur weitergegangen
  const onBlur = (e: FocusEvent) => { if (perTab.current && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOffen(false); };
  if (offen && luecke) setLuecke(0);
  return { offen, setOffen, onBlur, luecke };
}

interface Props {
  /** Maßzahl als Eingabetext („2,5“, „−3“, „6,6·10^-34“) */
  value: string;
  /** Einheit als Text, wie si.ts sie liest („m/s²“); leer = noch keine */
  unit: string;
  /** immer beide Teile zusammen */
  onChange: (next: { value: string; unit: string }) => void;
  /** Eingabetaste: wie „Prüfen“ */
  onEnter: () => void;
  /** false = nur anzeigen (geprüft, Lösung, Protokoll) */
  editable: boolean;
  /** Einheiten der Aufgabe */
  units: readonly string[];
  /** sichtbare Beschriftung („E =“), schon gesetzt; null = keine */
  label: ReactNode;
  /** Name für Bildschirmleser */
  name: string;
  /** leeren Einheitenplatz hervorheben, wenn das Feld mit Zahl verlassen wird (nicht bei Lösungen ohne Einheit) */
  erinnern: boolean;
}

export function EinheitenAuswahl({ value, unit, onChange, onEnter, editable, units, label, name, erinnern }: Props) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const feld = useRef<HTMLDivElement>(null);
  const zahl = useRef<HTMLInputElement>(null);
  const wahl = useRef<HTMLDivElement>(null);
  const { offen, setOffen, onBlur, luecke } = useOffen(root);
  const angebot = useMemo(() => einheitenAngebot(units), [units]);
  // ältere oder halbe Eingaben mit Einheit zeigen die Einheiten auch ohne Ziffer
  const hatZahl = /\d/.test(value);
  const frei = hatZahl || unit !== "";
  const offenDa = offen && editable;
  // Ziffern zu: wegen echter Tastatur (bleibt) oder von Hand (bis zum nächsten Antippen des Felds); die Einheiten bleiben
  const tastenZu = useTastenfeldZu();
  const [weg, setWeg] = useState(false);
  const ohneZiffern = tastenZu || weg;
  useEinheitenfeldMelden(offenDa);

  useEffect(() => {
    if (!offenDa) return;
    const sanft = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // erst nach dem Antippen rollen, und erst wenn ein anderes Tastenfeld fertig zugeklappt ist (250 ms + 300 ms)
    const warten = setTimeout(() => feld.current?.scrollIntoView({ block: "nearest", behavior: sanft ? "smooth" : "auto" }), 600);
    return () => clearTimeout(warten);
  }, [offenDa]);

  if (!editable) return <GroesseAnzeige label={label} value={value} unit={unit} />;

  const fehlt = erinnern && !offen && hatZahl && !unit;
  const zurZahl = () => { zahl.current?.focus({ preventScroll: true }); setOffen(true); setWeg(false); };
  const zurWahl = () => {
    const knopf = wahl.current?.querySelector<HTMLButtonElement>('[role="radio"][tabindex="0"]');
    knopf?.focus();
    return !!knopf;
  };
  const stelle = angebot.indexOf(unit);

  const zahlTaste = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") { setOffen(false); return; }
    // Tab führt vom Zahlfeld direkt zu den Einheiten, nicht erst durch den Ziffernblock
    if (e.key === "Tab") { if (!e.shiftKey && offen && frei && zurWahl()) e.preventDefault(); return; }
    e.stopPropagation();
    if (e.key === "Enter") { e.preventDefault(); onEnter(); }
  };
  const wahlTaste = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const schritt = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (e.key === "Tab") { if (e.shiftKey) { e.preventDefault(); zurZahl(); } return; }
    e.stopPropagation();
    if (e.key === "Escape") { zurZahl(); setOffen(false); }
    else if (e.key === "Enter") {
      e.preventDefault();
      if (unit === angebot[i]) onEnter(); else onChange({ value, unit: angebot[i]! });
    } else if (schritt) {
      e.preventDefault();
      const j = (i + schritt + angebot.length) % angebot.length;
      onChange({ value, unit: angebot[j]! });
      wahl.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[j]?.focus();
    }
  };

  return (
    <div className="ew" ref={root} onBlur={onBlur}>
      <div className="ew-zeile">
        {label && <label className="ew-label" htmlFor={id}>{label}</label>}
        <div className={"ew-rahmen" + (offen ? " ew-aktiv" : "")} onClick={(e) => { if (e.target === e.currentTarget) zurZahl(); }}>
          <input
            ref={zahl}
            id={id}
            className="ew-zahl"
            type="text"
            inputMode="none"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="done"
            maxLength={24}
            placeholder="Zahl"
            aria-label={`${name}: Maßzahl`}
            value={zahlAnzeige(value)}
            onFocus={() => setOffen(true)}
            onClick={() => { setOffen(true); setWeg(false); }}
            onChange={(e) => onChange({ value: zahlAusAnzeige(e.target.value).replace(KEINE_ZAHL, ""), unit })}
            onKeyDown={zahlTaste}
          />
          <button
            type="button"
            tabIndex={-1}
            className={"ew-platz" + (unit ? " ew-belegt" : "") + (fehlt ? " ew-fehlt" : "")}
            aria-label={unit ? `Einheit: ${einheitName(unit)}. Ändern` : fehlt ? "Die Einheit fehlt noch" : "Einheit: noch keine"}
            onMouseDown={halten}
            onClick={() => { zurZahl(); }}
          >
            {unit ? <UnitMath unit={unit} /> : fehlt ? "Einheit?" : "Einheit"}
          </button>
        </div>
      </div>
      {!offen && luecke > 0 && <div className="ew-luecke" style={{ height: luecke }} aria-hidden="true" />}
      {offen && (
        <div className="ew-feld" ref={feld}>
          {ohneZiffern ? (
            <button type="button" className="ew-tasten-knopf" onPointerDown={halten} onMouseDown={halten} onClick={() => { tastenfeld.oeffnen(); setWeg(false); zahl.current?.focus({ preventScroll: true }); }}>Tastenfeld</button>
          ) : (
            <div className="ew-ziffern">
              <ZiffernBlock onTaste={(t) => { onChange({ value: zifferTaste(value, t), unit }); setOffen(true); }} />
              <button type="button" tabIndex={-1} className="ew-tasten-knopf ew-tasten-weg" aria-label="Tastenfeld ausblenden" title="Tastenfeld ausblenden" onPointerDown={halten} onMouseDown={halten} onClick={() => { tastenfeld.schliessen(); setWeg(true); }}><ChevronDown size={20} aria-hidden="true" /></button>
            </div>
          )}
          <div className="ew-einheiten">
            {!frei && <p className="ew-warte" role="status">Erst die Zahl, dann die Einheit.</p>}
            {/* vorher unsichtbar, aber schon da: beim Erscheinen springt nichts */}
            <div ref={wahl} className={"ew-wahl" + (frei ? "" : " ew-versteckt")} role="radiogroup" aria-label={`${name}: Einheit wählen`}>
              {angebot.map((u, i) => (
                <button
                  key={u}
                  type="button"
                  role="radio"
                  aria-checked={u === unit}
                  aria-label={einheitName(u)}
                  tabIndex={i === Math.max(0, stelle) ? 0 : -1}
                  className="ew-knopf"
                  onPointerDown={halten}
                  onMouseDown={halten}
                  onClick={() => onChange({ value, unit: u })}
                  onKeyDown={(e) => wahlTaste(e, i)}
                >
                  <UnitMath unit={u} />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
