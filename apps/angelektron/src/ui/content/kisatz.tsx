// KI-Freitext mit Satz (t: "kisatz"): A „Sag es in einem Satz“ und B „Wo ist die Energie geblieben?“. Mehrzeiliges Feld (höchstens 200 Zeichen)
// mit dem festen Datenschutz-Hinweis darüber. Fällt die KI aus (GET /api/ki/status: freitext false) oder kann sie den Satz nicht lesen,
// stellt das Kind den Satz aus Satzbausteinen zusammen (immer lösbar, gleiche Aufgabe, gleicher Fingerabdruck). Geprüft wird nie hier, sondern mit „Prüfen“.
import { useRef } from "react";
import type { GapInput, KisatzContent } from "../../content";
import { kisatzLoesung, wahlEingabe } from "../../content/physik/kisatz";
import { ENERGIEN } from "../../content/physik/energie";
import { SATZ_MAX_ZEICHEN, luckenAnzahl, musterVon, ortSatz, satzAusWahl, type OrtWahl, type Szene, type WandlerMuster } from "../../content/physik/satz-wissen";
import { ErrorFlag, markClass, okFlag, useGap } from "@schule/luecken/src/ui/content/gaps";
import { KiHinweis } from "./KiHinweis";
import { useKiStatus } from "./freitext";
import "./physik.css";

type KisatzInput = Extract<GapInput, { kind: "kisatz" }>;
const energie = (form: string) => ENERGIEN[form as keyof typeof ENERGIEN]?.name ?? form;

interface Luecke { titel: string; optionen: { wert: string; text: string }[] }

export function KisatzView({ node: content }: { node: KisatzContent }) {
  const node = content.draw;
  const view = useGap(node, { kind: "kisatz", text: "" } as KisatzInput);
  const input = view.input;
  const status = useKiStatus(view.editable);
  const feld = useRef<HTMLTextAreaElement>(null);
  const loesung = view.mode === "solution" && !view.ownCorrect;
  const aus = view.editable && status?.freitext === false;
  const bausteine = view.editable && (aus || !!input.unklar || !!input.wahl);
  const n = luckenAnzahl(node.aufgabe);
  const wahl: (string | null)[] = input.wahl && input.wahl.length === n ? input.wahl : Array.from({ length: n }, () => null);

  const luecken: Luecke[] = [];
  const b = node.bausteine;
  if (b.art === "wandler") {
    const m = musterVon(node.aufgabe) as { art: "wandler" } & WandlerMuster;
    luecken.push({ titel: "Nimmt auf", optionen: b.aufnahme.map((f) => ({ wert: f, text: energie(f) })) });
    m.ziel.forEach((_, i) => luecken.push({ titel: m.ziel.length > 1 ? `Wandelt um in (${i + 1})` : "Wandelt um in", optionen: b.abgabe.map((f) => ({ wert: f, text: energie(f) })) }));
    if (m.mitUmgebung) m.umgebung.forEach((_, i) => luecken.push({ titel: m.umgebung.length > 1 ? `Geht nebenbei an die Umgebung (${i + 1})` : "Geht nebenbei an die Umgebung", optionen: (b.umgebung ?? []).map((f) => ({ wert: f, text: energie(f) })) }));
  } else {
    const szene = musterVon(node.aufgabe) as Szene;
    luecken.push({ titel: "Die Energie steckt jetzt als", optionen: b.arten.map((f) => ({ wert: f, text: energie(f) })) });
    // bleibt die Energie gespeichert (nicht als Wärme), steht der Ort fest im Satz: nur eine Lücke
    if (n > 1) luecken.push({ titel: "Und zwar", optionen: b.orte.map((o: OrtWahl) => ({ wert: o, text: ortSatz(szene, o) })) });
  }

  const setText = (text: string) => view.set({ kind: "kisatz", text: text.slice(0, SATZ_MAX_ZEICHEN), ...(input.unklar ? { unklar: true } : {}) });
  const waehle = (i: number, wert: string) => view.set({ ...wahlEingabe(node, wahl.map((w, k) => (k === i ? wert : w))), ...(input.unklar ? { unklar: true } : {}) });

  const gezeigt = loesung ? kisatzLoesung(node).text : input.text;
  const klasse = " " + (markClass(view) ?? "");
  return (
    <div className={"ct-kisatz" + klasse.trimEnd()} data-gap={view.index >= 0 ? view.index : undefined}>
      {node.label && <p className="ft-label">{node.label}</p>}
      {view.mode === "edit" && !view.frozen && !aus && <KiHinweis />}
      {!aus && (
        <>
          <div className="ks-row">
            <textarea
              ref={feld}
              id={view.index >= 0 ? `ks-${view.index}` : undefined}
              className="ks-input"
              rows={3}
              maxLength={SATZ_MAX_ZEICHEN}
              spellCheck={false}
              autoComplete="off"
              autoCorrect="off"
              placeholder={view.editable ? (node.aufgabe.art === "wandler" ? "Schreib deinen Satz" : "Schreib ein bis zwei Sätze") : undefined}
              aria-label={node.aufgabe.art === "wandler" ? "Dein Satz" : "Deine Erklärung"}
              value={gezeigt}
              readOnly={!view.editable}
              onChange={(event) => setText(event.target.value)}
              onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey && view.editable) { event.preventDefault(); view.submit?.(); } }}
            />
            <ErrorFlag show={view.mark === "error" && view.mode === "edit"} ok={okFlag(view)} className="corner" />
          </div>
          {view.editable && <p className="ct-note ks-zaehler" aria-live="off">{input.text.length} / {SATZ_MAX_ZEICHEN}</p>}
        </>
      )}
      {bausteine && (
        <div className="ks-bausteine" role="group" aria-label="Satzbausteine">
          <p className="ct-note ft-note">{aus ? "Stell den Satz zusammen. Tippe jeweils eine Antwort an." : "Oder stell den Satz zusammen. Tippe jeweils eine Antwort an."}</p>
          <p className="ks-satz">{satzAusWahl(node.aufgabe, wahl)}</p>
          {luecken.map((l, i) => (
            <div key={i} className="ks-luecke">
              <p className="ks-luecke-titel">{l.titel}</p>
              <div className="ks-chips" role="radiogroup" aria-label={l.titel}>
                {l.optionen.map((o) => (
                  <button key={o.wert} type="button" role="radio" aria-checked={wahl[i] === o.wert} className="ks-chip" onClick={() => waehle(i, o.wert)}>{o.text}</button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
      {loesung && <p className="ct-note ft-note">Zum Beispiel: {kisatzLoesung(node).text}</p>}
    </div>
  );
}
