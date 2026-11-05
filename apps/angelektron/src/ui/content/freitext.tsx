// Freitext „Nenne ein Gerät“ (t: "freitext"): Eingabefeld ohne Autokorrektur mit Schreibhilfe (höchstens drei Vorschläge ab drei Buchstaben,
// Antippen fügt nur den Text ein). Fällt die KI aus (GET /api/ki/status: freitext false), zeigt die Ansicht vier Karten, von denen genau eine passt
// (gleiche Aufgabe, gleicher Fingerabdruck). „Noch offen“: neutrales Symbol statt Haken. Geprüft wird nie hier, sondern mit „Prüfen“.
import { useEffect, useRef, useState } from "react";
import { CircleDashed } from "lucide-react";
import type { FreitextContent, FreitextGap, GapInput } from "../../content";
import { auswahlEingabe, auswahlKarten, freitextLoesung, schreibhilfe } from "../../content/physik/freitext";
import { kiStatus } from "../../ki-api";
import type { KiStatus } from "../../shared/ki-types";
import { ErrorFlag, markClass, okFlag, useGap } from "@schule/luecken/src/ui/content/gaps";
import { KiHinweis } from "./KiHinweis";
import "./physik.css";

type FreitextInput = Extract<GapInput, { kind: "freitext" }>;

const STATUS_FRIST_MS = 30_000;
let statusCache: { at: number; wert: KiStatus | null } | null = null;
let statusLauf: Promise<KiStatus | null> | null = null;
const frisch = () => !!statusCache && Date.now() - statusCache.at < STATUS_FRIST_MS;

/** KI-Status beim Öffnen (30 Sekunden gemerkt). null = noch nicht da oder Server nicht erreichbar: dann bleibt das Eingabefeld (die Liste läuft auch ohne Netz) */
export function useKiStatus(aktiv: boolean): KiStatus | null {
  const [status, setStatus] = useState<KiStatus | null>(() => (frisch() ? statusCache!.wert : null));
  useEffect(() => {
    if (!aktiv) return;
    if (frisch()) { setStatus(statusCache!.wert); return; }
    let lebt = true;
    statusLauf ??= kiStatus().finally(() => { statusLauf = null; });
    statusLauf.then((wert) => { statusCache = { at: Date.now(), wert }; if (lebt) setStatus(wert); });
    return () => { lebt = false; };
  }, [aktiv]);
  return status;
}

/** nur für Selbsttests und Entwickler: gemerkten Status vergessen */
export function resetKiStatus() { statusCache = null; statusLauf = null; }

export function FreitextView({ node: content }: { node: FreitextContent }) {
  const node: FreitextGap = content.draw;
  const view = useGap(node, { kind: "freitext", text: "" } as FreitextInput);
  const input = view.input;
  const ruling = input.ruling;
  const status = useKiStatus(view.editable);
  const inputRef = useRef<HTMLInputElement>(null);
  const offen = ruling?.v === "offen" && view.mode !== "edit";
  const klasse = offen ? " is-open" : view.mode === "edit" ? markClass(view) : markClass(view);
  const loesung = view.mode === "solution" && !view.ownCorrect;
  // Rückfall: KI ausgeschaltet, Limit erreicht oder gestört – nur solange noch nichts getippt ist (eine begonnene Antwort bleibt)
  const rueckfall = view.editable && status?.freitext === false && (!input.text.trim() || ruling?.src === "auswahl");
  const [fokus, setFokus] = useState(false);
  const vorschlaege = view.editable && fokus && !rueckfall ? schreibhilfe(input.text) : [];
  const setText = (text: string) => view.set({ kind: "freitext", text, ...(input.warned ? { warned: input.warned } : {}) });

  if (rueckfall) {
    return (
      <div className={"ct-freitext" + klasse} data-gap={view.index >= 0 ? view.index : undefined}>
        {node.label && <p className="ft-label">{node.label}</p>}
        <p className="ct-note ft-note">Wähle das Gerät, das passt.</p>
        <div className={"ct-choice long" + (view.mark === "error" ? " is-error" : "")} role="radiogroup" aria-label={node.label ?? "Gerät"}>
          {auswahlKarten(node).map((karte, index) => {
            const gewaehlt = ruling?.kennung === karte.kennung;
            return (
              <button key={karte.kennung} type="button" role="radio" aria-checked={gewaehlt} className={"choice-button" + (gewaehlt ? " selected" : "")} onClick={() => view.set(auswahlEingabe(node, karte.kennung))}>
                <span className="choice-key" aria-hidden="true">{index + 1}</span>
                <span className="choice-text">{karte.name}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // Datenschutz: der feste Hinweis steht über jedem Eingabefeld (nicht mehr, wenn der Schritt abgeschlossen ist oder die Lösung gezeigt wird)
  const hinweisZeigen = view.mode === "edit" && !view.frozen;
  const gezeigt = loesung ? freitextLoesung(node).text : input.text;
  return (
    <div className={"ct-freitext" + klasse} data-gap={view.index >= 0 ? view.index : undefined}>
      {node.label && <label className="ft-label" htmlFor={view.index >= 0 ? `ft-${view.index}` : undefined}>{node.label}</label>}
      {hinweisZeigen && <KiHinweis />}
      <div className="ft-row">
        <input
          ref={inputRef}
          id={view.index >= 0 ? `ft-${view.index}` : undefined}
          className="ft-input"
          type="text"
          inputMode="text"
          enterKeyHint="done"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          maxLength={60}
          placeholder={view.editable ? "Name des Geräts" : undefined}
          aria-label={node.label ?? "Name des Geräts"}
          value={gezeigt}
          readOnly={!view.editable}
          disabled={!view.editable && view.index < 0}
          onChange={(event) => setText(event.target.value)}
          onFocus={() => setFokus(true)}
          onBlur={() => window.setTimeout(() => setFokus(false), 150)}
          onKeyDown={(event) => { if (event.key === "Enter" && view.editable) { event.preventDefault(); view.submit?.(); } }}
        />
        {offen
          ? <span className="ft-open" title="Noch offen"><CircleDashed size={18} strokeWidth={2.4} aria-hidden="true" /><span>Noch offen</span></span>
          : <ErrorFlag show={view.mark === "error" && view.mode === "edit"} ok={okFlag(view)} className="corner" />}
      </div>
      {vorschlaege.length > 0 && (
        <ul className="ft-hilfe" aria-label="Vorschläge zum Schreiben">
          {vorschlaege.map((name) => (
            // mousedown/pointerdown behalten den Fokus im Feld; eingefügt wird nur der Text, geprüft erst mit „Prüfen“
            <li key={name}><button type="button" className="ft-vorschlag" onPointerDown={(event) => event.preventDefault()} onClick={() => { setText(name); inputRef.current?.focus(); }}>{name}</button></li>
          ))}
        </ul>
      )}
      {loesung && <p className="ct-note ft-note">Zum Beispiel: {freitextLoesung(node).text}</p>}
    </div>
  );
}
