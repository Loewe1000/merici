// Energieflussbild mit Bandbreiten (t: "sankey", Klasse 7): Eingang links, Bänder verzweigen nach rechts, die Breite gibt den Anteil. Farben der Bänder
// nach der Energieart (wie im Energieflussdiagramm), Bänder an die Umgebung gestrichelt. Bedienung (iPad, Finger oder Maus, Tastatur): Band oder Beschriftung
// antippen (modus "waehlen") oder die fehlende Zahl in das Feld schreiben (modus "zahl"). Anzeige ohne draw: auch als Karte (kompakt). Geprüft wird nie hier
// (content/physik/sankey.ts).
import { useId, type KeyboardEvent as ReactKeyboardEvent } from "react";
import type { GapInput, SankeyBild, SankeyContent, SankeyGap } from "../../content";
import { bandPfad, bildText, sankeyLayout, sankeyLeer, sankeySolution, verdecktIndex } from "../../content/physik/sankey";
import { ErrorFlag, markClass, okFlag, useGap } from "@schule/luecken/src/ui/content/gaps";
import "./sankey.css";

type SankeyInput = Extract<GapInput, { kind: "sankey" }>;
const NO_BILD: SankeyBild = { eingang: { name: "" }, baender: [{ name: "", wert: 1 }] };
const NO_GAP: SankeyGap = { gap: "sankey", modus: "waehlen", bild: NO_BILD, ziel: "breitestes" };
const FELD = { type: "text", autoComplete: "off", autoCorrect: "off", autoCapitalize: "off", spellCheck: false, enterKeyHint: "done" } as const;

const artKlasse = (art?: string) => (art ? `en-${art}` : "en-none");

export function SankeyView({ node }: { node: SankeyContent }) {
  const gap = node.draw ?? NO_GAP;
  const bild = node.draw?.bild ?? node.bild ?? NO_BILD;
  const view = useGap(gap, sankeyLeer() as SankeyInput);
  const id = useId();
  const hatLuecke = !!node.draw;
  const waehlen = hatLuecke && gap.modus === "waehlen";
  const zahl = hatLuecke && gap.modus === "zahl";
  const editierbar = hatLuecke && view.editable;
  const loesung = hatLuecke && view.mode === "solution" && !view.ownCorrect;
  const input: SankeyInput = hatLuecke ? (loesung ? sankeySolution(gap) : view.input.kind === "sankey" ? view.input : sankeyLeer()) : sankeyLeer();
  const fehler = hatLuecke && view.mark === "error" && view.mode === "edit";
  const lage = sankeyLayout(bild, !!node.kompakt);
  const gewaehlt = new Set(waehlen ? input.wahl : node.hervor ?? []);
  const v = zahl ? verdecktIndex(bild) : -1;

  const um = (i: number) => {
    if (!editierbar || !waehlen) return;
    view.activate();
    const nun = input.wahl.includes(i) ? input.wahl.filter((x) => x !== i) : [...input.wahl, i].sort((a, b) => a - b);
    // bei „breitestes“ und „schmalstes“ genau ein Band: neues Antippen ersetzt
    const einzeln = gap.ziel === "breitestes" || gap.ziel === "schmalstes";
    view.set({ kind: "sankey", wahl: einzeln && !input.wahl.includes(i) ? [i] : nun, zahl: "" });
  };
  const taste = (e: ReactKeyboardEvent<SVGGElement>, i: number) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); um(i); } };
  const enter = (e: ReactKeyboardEvent) => { if (e.key === "Enter" && editierbar) { e.preventDefault(); view.submit?.(); } };

  const alt = `${bildText(bild, zahl)}.`;
  const hinweis = waehlen
    ? (gap.ziel === "umgebung" || gap.ziel === "auswahl" ? "Tippe die gesuchten Bänder an. Du kannst mehrere wählen." : gap.ziel === "breitestes" || gap.ziel === "schmalstes" ? "" : "Tippe das gesuchte Band an.")
    : "";
  const einheit = bild.einheit ? ` ${bild.einheit}` : "";
  const ein = lage.eingang;

  return (
    <div className={"ct-sankey" + (node.kompakt ? " kompakt" : "") + (hatLuecke ? markClass(view) : "")} data-gap={hatLuecke && view.index >= 0 ? view.index : undefined}>
      {bild.titel && <p className="sk-titel">{bild.titel}</p>}
      {editierbar && hinweis && <p className="pb-caption">{hinweis}</p>}
      {node.caption && <p className="pb-caption">{node.caption}</p>}
      <svg className={"ct-svg sk-szene" + (editierbar && waehlen ? " aktiv" : "")} viewBox={`0 0 ${lage.breite} ${lage.hoehe}`} role={waehlen && editierbar ? "group" : "img"}
        aria-label={waehlen && editierbar ? "Energieflussbild, Bänder zum Antippen" : alt}>
        {/* Eingang */}
        <g aria-hidden="true">
          <rect className={"sk-eingang " + artKlasse(bild.eingang.art)} x={ein.x} y={ein.y} width={ein.w} height={ein.h} rx={3} />
          {node.kompakt ? (
            <text className="sk-text fett" x={12} y={19}>{ein.zeilen.join(" ")}{ein.wert ? `: ${ein.wert}` : ""}</text>
          ) : (
            <text className="sk-text fett ende" x={ein.x - 10} y={ein.y + ein.h / 2 - ((ein.zeilen.length + (ein.wert ? 1 : 0) - 1) * 21) / 2 + 5}>
              {ein.zeilen.map((z, k) => <tspan key={k} x={ein.x - 10} dy={k === 0 ? 0 : 21}>{z}</tspan>)}
              {ein.wert && <tspan className="norm" x={ein.x - 10} dy={21}>{ein.wert}</tspan>}
            </text>
          )}
        </g>
        {/* Bänder */}
        {lage.baender.map((l) => {
          const b = bild.baender[l.index]!;
          const an = gewaehlt.has(l.index);
          const hier = zahl && v === l.index;
          const klasse = "sk-band-g" + (an ? " gewaehlt" : "") + (an && fehler ? " is-error" : "") + (hier ? " gesucht" : "") + (editierbar && waehlen ? " aktiv" : "");
          const zeilenY = l.slotY + l.slotH / 2 - ((l.zeilen.length + (l.wert || hier ? 1 : 0) - 1) * 21) / 2 + 5;
          return (
            <g key={l.index} className={klasse + " " + artKlasse(b.art)} role={editierbar && waehlen ? "checkbox" : undefined} aria-checked={editierbar && waehlen ? an : undefined}
              aria-label={editierbar && waehlen ? `Band ${b.name}${bild.werte && !b.verdeckt ? `, ${l.wert}` : ""}` : undefined} tabIndex={editierbar && waehlen ? 0 : undefined}
              onClick={editierbar && waehlen ? () => um(l.index) : undefined} onKeyDown={editierbar && waehlen ? (e) => taste(e, l.index) : undefined}>
              <rect className="sk-treffer" x={lage.x1 - 36} y={l.slotY} width={lage.breite - lage.x1 + 36} height={l.slotH} rx={8} />
              {an && <rect className="sk-rahmen" x={lage.xText - 8} y={l.slotY + 1} width={lage.breite - lage.xText - 2} height={l.slotH - 2} rx={8} />}
              {/* Wird nach den Umgebungs-Bändern gefragt, verrät die gestrichelte Zeichnung die Antwort: bis zum Prüfen alle Bänder gleich zeichnen */}
              <path className={"sk-band" + (b.umgebung && !(editierbar && waehlen && gap.ziel === "umgebung") ? " umgebung" : "")} d={bandPfad(l, lage.x0, lage.x1)} />
              <text className={"sk-text" + (an ? " fett" : "")} x={lage.xText} y={zeilenY}>
                {l.zeilen.map((z, k) => <tspan key={k} x={lage.xText} dy={k === 0 ? 0 : 21} className="fett">{z}</tspan>)}
                {l.wert && <tspan className="norm" x={lage.xText} dy={21}>{l.wert}</tspan>}
                {hier && <tspan className="norm frage" x={lage.xText} dy={21}>? {bild.einheit ?? ""}</tspan>}
              </text>
            </g>
          );
        })}
      </svg>
      {zahl && (
        <div className="sk-zahlzeile">
          <label className="sk-zahllabel" htmlFor={`${id}-zahl`}>{v >= 0 ? `„${bild.baender[v]!.name}“:` : "Zahl:"}</label>
          {/* Feld, Einheit und ✓/✗ bleiben zusammen in einer Zeile; bei Enge bricht die Beschriftung um oder das Feld wird schmaler */}
          <span className="sk-zahlfeld">
          <input {...FELD} id={`${id}-zahl`} className="sk-zahl" inputMode="decimal" maxLength={12} placeholder={editierbar ? "Zahl" : undefined}
            aria-label={`Zahl für das Band ${v >= 0 ? bild.baender[v]!.name : ""}${einheit}`} value={input.zahl} readOnly={!editierbar}
            onChange={(e) => { if (!editierbar) return; view.activate(); view.set({ kind: "sankey", wahl: [], zahl: e.target.value }); }} onKeyDown={enter} />
          {bild.einheit && <span className="sk-einheit">{bild.einheit}</span>}
          {hatLuecke && <ErrorFlag show={fehler} ok={okFlag(view)} className="corner" />}
          </span>
        </div>
      )}
      {hatLuecke && !zahl && <ErrorFlag show={fehler} ok={okFlag(view)} className="corner" />}
    </div>
  );
}
