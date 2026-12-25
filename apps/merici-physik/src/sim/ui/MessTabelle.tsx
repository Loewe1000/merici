// Messtabelle mit „Messwert übernehmen“, Spalten mit Größe und Einheit, Zeilen löschen, Auswertung mit Diagramm und Ausgleichsgerade.
import { Fragment, useEffect, useId, useMemo, useRef, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { UnitMath, gradZeichen } from "@schule/luecken/src/ui/content/unitMath";
import { einheitTex } from "../../content/physik/formelLatex";
import { RichText } from "../../ui/content/richText";
import { SymbolMath } from "../../ui/content/symbolMath";
import { auswerten, offeneAblesungen, zahlText, zahlTex, zeileGueltig } from "../kern/messtabelle";
import { lupenTipp, type AbleseUrteil } from "../kern/ablese";
import { achsbereich, ohneRauschen } from "../kern/achse";
import { parseZahl } from "../kursui/zahl";
import { useUngespeichert } from "@schule/kern/src/ui/ungespeichert";
import { maxTicks, useSkala } from "./skala";
import type { AuswertungDef, Messtabelle, SpaltenDef, Zeile } from "../kern/typen";
import { klartext } from "./klartext";
import "./sim.css";

const de = (v: number, stellen: number) => v.toFixed(stellen).replace(".", ",").replace("-", "−");
/** „e/m“ als Bruch, sonst das Zeichen selbst */
const symTex = (sym: string) => { const [a, b] = sym.split("/"); return b ? `\\frac{${a}}{${b}}` : sym; };

const tickText = (v: number) => String(Number(v.toPrecision(4))).replace(".", ",").replace("-", "−");

/** Eine Zeile wartet nur noch auf Ablesungen: alle anderen Spalten sind da */
const zeileOffen = (z: Zeile, spalten: readonly SpaltenDef[]): boolean => {
  const offen = offeneAblesungen(z);
  return offen.length > 0 && spalten.every((s) => offen.includes(s.id) || (typeof z.werte[s.id] === "number" && Number.isFinite(z.werte[s.id])));
};

/** Eingabefeld für eine Ablese-Spalte: leer, Komma erlaubt, Enter trägt ein; fokussiert, wenn die Zeile neu ist */
function AbleseFeld({ spalte, fokus, onEintragen }: { spalte: SpaltenDef; fokus: boolean; onEintragen: (text: string) => void }) {
  const [text, setText] = useState("");
  useUngespeichert(text.trim() !== "", "Ein abgelesener Wert ist noch nicht in die Messtabelle eingetragen und geht verloren.");
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { if (fokus) ref.current?.focus({ preventScroll: false }); }, [fokus]);
  return (
    <span className="mt-ablese">
      <input ref={ref} className="mt-ablese-feld" type="text" inputMode="decimal" autoComplete="off" enterKeyHint="done" value={text}
        aria-label={`${spalte.name}${spalte.einheit ? ` in ${spalte.einheit}` : ""}, abgelesen`}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); onEintragen(text); } }} />
      {spalte.einheit && <span className="mt-ablese-einheit"><UnitMath unit={spalte.einheit} /></span>}
      <button type="button" className="mt-ablese-knopf" onClick={() => onEintragen(text)}>Eintragen</button>
    </span>
  );
}

function Achse({ a }: { a: AuswertungDef["x"] }) {
  return a.tex ? <RichText text={`$${a.tex}$`} /> : <SymbolMath symbol={a.symbol} />;
}

function Diagramm({ def, punkte, steigung, achsenabschnitt = 0, kurve }: { def: AuswertungDef; punkte: [number, number][]; steigung: number | null; /** y-Achsenabschnitt der Ausgleichsgeraden in SI (nur Modell „linear“) */ achsenabschnitt?: number; /** Modellkurve in SI (modell „kurve“) */ kurve?: (x: number) => number }) {
  const B = 480, H = 330, T = 16;
  const [bild, { fs }] = useSkala<HTMLElement>(B);
  // rechts Platz für die halbe Zahl am Ende der x-Achse
  const L = Math.round(fs * 3.5 + 6), U = Math.round(fs + 20), R = Math.round(fs * 1.6);
  const clipId = useId().replace(/:/g, "");
  const px = punkte.map(([x, y]) => [x * def.x.faktor, y * def.y.faktor] as const);
  // Gerade in Anzeigeeinheiten: y = m·x + b; Kurve als Linienzug über den Bereich der Punkte
  const m = steigung === null ? null : (steigung * def.y.faktor) / def.x.faktor;
  const bAnz = achsenabschnitt * def.y.faktor;
  const xPunkte = px.map((p) => p[0]);
  const linie = m === null && !kurve ? [] : (() => {
    const von = Math.min(0, ...xPunkte), bis = Math.max(0, ...xPunkte);
    return Array.from({ length: 121 }, (_, i) => {
      const x = (kurve ? Math.min(...xPunkte) : von) + ((bis - (kurve ? Math.min(...xPunkte) : von)) * i) / 120;
      return [x, kurve ? kurve(x / def.x.faktor) * def.y.faktor : m! * x + bAnz] as const;
    }).filter((p) => Number.isFinite(p[1]));
  })();
  // Die Achsen enthalten null, alle Punkte und die Gerade oder Kurve im Bereich der Punkte
  const ax = achsbereich(xPunkte, maxTicks(B - L - R, fs), def.x.min);
  const ay = achsbereich([...px.map((p) => p[1]), ...linie.map((p) => p[1])], 6);
  const sx = (v: number) => L + ((v - ax.lo) / (ax.hi - ax.lo)) * (B - L - R), sy = (v: number) => H - U - ((v - ay.lo) / (ay.hi - ay.lo)) * (H - U - T);
  // Die Gerade reicht über die ganze Achse und wird am Rand abgeschnitten
  const zug: readonly (readonly [number, number])[] = m === null ? linie : [[ax.lo, m * ax.lo + bAnz], [ax.hi, m * ax.hi + bAnz]];
  return (
    <figure ref={bild} className="sim-diagramm">
      <div className="sd-y"><Achse a={def.y} />{def.y.einheit && <> in <UnitMath unit={def.y.einheit} /></>}</div>
      <svg viewBox={`0 0 ${B} ${H}`} role="img" aria-label={`Diagramm ${def.titel.replace(/\$/g, "")} mit ${punkte.length} Punkten`}>
        {ax.ticks.map((t) => <g key={"x" + t}><line className="sd-gitter" x1={sx(t)} x2={sx(t)} y1={T} y2={H - U} /><text className="sd-zahl" style={{ fontSize: fs }} x={sx(t)} y={H - U + fs + 4} textAnchor="middle">{tickText(t)}</text></g>)}
        {ay.ticks.map((t) => <g key={"y" + t}><line className="sd-gitter" x1={L} x2={B - R} y1={sy(t)} y2={sy(t)} /><text className="sd-zahl" style={{ fontSize: fs }} x={L - 6} y={sy(t) + fs * 0.36} textAnchor="end">{tickText(t)}</text></g>)}
        <line className="sd-achse" x1={L} x2={B - R} y1={sy(0)} y2={sy(0)} />
        <line className="sd-achse" x1={sx(Math.max(0, ax.lo))} x2={sx(Math.max(0, ax.lo))} y1={T} y2={H - U} />
        <defs><clipPath id={clipId}><rect x={L - 2} y={T - 2} width={B - L - R + 4} height={H - U - T + 4} /></clipPath></defs>
        {zug.length > 1 && <polyline clipPath={`url(#${clipId})`} className="sd-gerade" fill="none" points={zug.map(([x, y]) => `${sx(x).toFixed(1)},${sy(y).toFixed(1)}`).join(" ")} />}
        {px.map(([x, y], i) => <circle key={i} className="sd-punkt" cx={sx(x)} cy={sy(y)} r={5.5} />)}
      </svg>
      <figcaption className="sd-x"><Achse a={def.x} />{def.x.einheit && <> in <UnitMath unit={def.x.einheit} /></>}</figcaption>
    </figure>
  );
}

export function MessTabelle({ spalten, tabelle, onUebernehmen, onLoeschen, meldung, auswertungen, ausgeblendet = 0, knopf = true, mindest = 3, ergebnisVerbergen = false, steigungVerbergen = false, kennung, onAblesen, namen, gewaehlt, onWaehlen, teil, leer = 0 }: {
  spalten: readonly SpaltenDef[];
  tabelle: Messtabelle;
  onUebernehmen: () => void;
  /** Zeile entfernen (die Zeile selbst, nicht ihre Nummer: die Tabelle zeigt nur Zeilen des aktuellen Aufbaus) */
  onLoeschen: (z: Zeile) => void;
  /** „Messwert übernehmen“ und Meldung hier zeigen (false: die Bedienspalte neben der Bühne hat sie) */
  knopf?: boolean;
  /** Zahl der Zeilen aus einem anderen Aufbau, die gerade nicht gezeigt werden */
  ausgeblendet?: number;
  /** Hinweis nach „Messwert übernehmen“ */
  meldung: string;
  /** Auswertungen anbieten (leer = keine) */
  auswertungen: readonly AuswertungDef[];
  /** Zahl der Messungen, die das Level verlangt (für den Hinweis in der Auswertung) */
  mindest?: number;
  /** Kennung neben dem ersten Wert einer Zeile (SimDef.zeilenKennung) */
  kennung?: (z: Zeile) => string | undefined;
  /** nur Steigung und Achsenabschnitt zeigen, nicht das Ergebnis */
  ergebnisVerbergen?: boolean;
  /** keine Steigungszeile: Die Steigung wäre schon das gesuchte Ergebnis */
  steigungVerbergen?: boolean;
  /** Ablesung der Spalte `spalte` (Wert in SI) für die offene Zeile `zeile` eintragen: Die Oberfläche ruft `ablesungEintragen` (kern/messtabelle.ts), setzt die neue Tabelle und gibt das Urteil zurück. Ohne diese Funktion bleiben Ablese-Spalten unbedienbar. */
  onAblesen?: (zeile: Zeile, spalte: string, eingabe: number) => AbleseUrteil;
  /** Symbole der Größen für Meldungen des Auswertungs-Wächters (Id → Formelzeichen, z. B. { I: "I" }); sonst die Ids */
  namen?: Record<string, string>;
  /** Id der gewählten Auswertung: Wer die Tabelle einbettet, merkt sie sich (beim Drehen des Geräts wird die Tabelle neu aufgebaut) */
  gewaehlt?: string;
  onWaehlen?: (id: string) => void;
  /** nur die Tabelle oder nur die Auswertung zeigen (Kurs-Level: Tabelle neben, Diagramm im Bild); ohne Angabe beides */
  teil?: "tabelle" | "auswertung";
  /** Platzhalter für Messwerte, die das Level noch verlangt */
  leer?: number;
}) {
  const [eigeneWahl, setEigeneWahl] = useState<string>();
  const wahl = Math.max(0, auswertungen.findIndex((a) => a.id === (gewaehlt ?? eigeneWahl)));
  const setWahl = (i: number) => { setEigeneWahl(auswertungen[i]!.id); onWaehlen?.(auswertungen[i]!.id); };
  const lauf = useMemo(() => {
    const def = auswertungen[wahl];
    return def ? auswerten(def, tabelle, mindest, namen ?? Object.fromEntries(spalten.map((s) => [s.id, s.symbol]))) : null;
  }, [auswertungen, wahl, tabelle, mindest, namen, spalten]);
  // Rückmeldung zur letzten Ablesung: an der Zeile (falsch) oder als kurze Meldung (richtig); nach drei Fehlversuchen an einer Zeile der Lupen-Tipp
  const [rueck, setRueck] = useState<{ zeile: Zeile | null; text: string; ok: boolean } | null>(null);
  const fehlversuche = useRef(new WeakMap<Zeile, number>());
  const eintragen = (zeile: Zeile, s: SpaltenDef, text: string) => {
    if (!onAblesen) return;
    const v = parseZahl(text);
    if (!Number.isFinite(v)) { setRueck({ zeile, text: "Trag eine Zahl ein, zum Beispiel 4,5.", ok: false }); return; }
    const u = onAblesen(zeile, s.id, v / s.faktor);
    if (u.ok) { setRueck({ zeile: null, text: u.hinweis, ok: true }); return; }
    const n = (fehlversuche.current.get(zeile) ?? 0) + 1;
    fehlversuche.current.set(zeile, n);
    const tipp = lupenTipp(n, s.ablesart);
    // ab dem dritten Fehlversuch an derselben Zeile keine Richtung mehr (sonst ließe sich der Wert ohne Ablesen eingrenzen)
    const richtung = u.fehler === "etwas-gross" || u.fehler === "etwas-klein" || u.fehler === "weit-gross" || u.fehler === "weit-klein";
    const hinweis = n >= 3 && richtung ? "Noch nicht. Lies noch einmal in Ruhe am Gerät ab." : u.hinweis;
    setRueck({ zeile, text: tipp ? `${hinweis} ${tipp}` : hinweis, ok: false });
  };
  // Fokus auf das Feld der neuesten offenen Zeile (genau einmal je Zeile)
  const offene = tabelle.zeilen.filter((z) => zeileOffen(z, spalten));
  const fokusZeile = offene[offene.length - 1];
  const schonFokus = useRef<Zeile | undefined>(undefined);
  const fokusJetzt = fokusZeile !== undefined && schonFokus.current !== fokusZeile;
  useEffect(() => { if (fokusZeile) schonFokus.current = fokusZeile; }, [fokusZeile]);
  const sichtbarZeile = (z: Zeile) => zeileGueltig(z, spalten) || zeileOffen(z, spalten);
  const e = lauf?.ergebnis;
  const gerade = !!lauf?.fit && (lauf.def.modell === "linear" || lauf.def.modell === "proportional");
  // Rechenreste in Steigung und Achsenabschnitt (1·10⁻¹⁵ statt 0) nicht anzeigen
  const yMass = lauf ? Math.max(0, ...lauf.punkte.map((p) => Math.abs(p[1]))) : 0;
  const xMass = lauf ? Math.max(0, ...lauf.punkte.map((p) => Math.abs(p[0]))) : 0;
  const steigungSI = gerade ? ohneRauschen(lauf!.fit!.params[0]!, xMass ? yMass / xMass : 0) : 0;
  const abschnittSI = gerade && lauf!.def.modell === "linear" ? ohneRauschen(lauf!.fit!.params[1]!, yMass) : 0;
  return (
    <section className="sim-tabelle" aria-label={teil === "auswertung" ? "Auswertung" : "Messtabelle"}>
      {teil !== "auswertung" && <>
      <div className="mt-kopf">
        <h3>Messtabelle</h3>
        {knopf && <button type="button" className="button primary mt-uebernehmen" onClick={onUebernehmen}><Plus size={18} aria-hidden="true" /> Messwert übernehmen</button>}
      </div>
      {knopf && <p className="mt-meldung" role="status" aria-live="polite"><RichText text={meldung ?? ""} /></p>}
      {ausgeblendet > 0 && <p className="mt-aufbau" role="status">{ausgeblendet === 1 ? "Eine Messung mit einem anderen Aufbau ist ausgeblendet. Sie kommt" : `${ausgeblendet} Messungen mit einem anderen Aufbau sind ausgeblendet. Sie kommen`} zurück, wenn du den Aufbau wieder so einstellst.</p>}
      {rueck?.ok && <p className="mt-meldung mt-ablese-ok" role="status" aria-live="polite">{rueck.text}</p>}
      <div className="mt-rahmen">
        <table className="mt-gleich" style={{ minWidth: `${spalten.length * 8 + 5}rem` }}>
          <thead>
            <tr>
              {spalten.map((s) => <th key={s.id} scope="col" title={s.name}>{s.tex ? <RichText text={`$${s.tex}$`} /> : <SymbolMath symbol={s.symbol} />}{s.einheit && <><span className="mt-in"> in </span><UnitMath unit={s.einheit} /></>}<span className="visually-hidden">: {s.name}</span></th>)}
              <th scope="col" className="mt-loeschspalte" title="Mit dem Papierkorb löschst du eine Zeile"><span className="mt-loeschtext">Löschen</span></th>
            </tr>
          </thead>
          <tbody>
            {!leer && !tabelle.zeilen.some(sichtbarZeile) && <tr><td colSpan={spalten.length + 1} className="mt-leer">Noch keine Messwerte. Stelle den Versuch ein und tippe auf „Messwert übernehmen“.</td></tr>}
            {tabelle.zeilen.map((z, i) => {
              if (!sichtbarZeile(z)) return null;
              const offen = offeneAblesungen(z);
              return (
                <Fragment key={i}>
                  <tr className={offen.length ? "mt-offen" : undefined}>
                    {spalten.map((s, k) => (
                      <td key={s.id}>
                        {/* offene Ablesung: in der Zelle nur ein Platzhalter, das Eingabefeld steht in der breiten Zeile darunter */}
                        {offen.includes(s.id)
                          ? <span className="mt-ablese-platz" aria-hidden="true">?</span>
                          : s.text?.(z.werte[s.id]!) ?? de(z.werte[s.id]! * s.faktor, s.stellen)}
                        {k === 0 && kennung?.(z) && <span className="mt-kennung"> {kennung(z)}</span>}
                      </td>
                    ))}
                    <td><button type="button" className="mt-loeschen" aria-label={`Zeile ${i + 1} löschen`} onClick={() => onLoeschen(z)}><Trash2 size={18} /></button></td>
                  </tr>
                  {offen.length > 0 && (
                    <tr className="mt-ablese-zeile">
                      <td colSpan={spalten.length + 1}>
                        {offen.map((id) => { const sp = spalten.find((x) => x.id === id)!; return (
                          <label key={id} className="mt-ablese-eingabe">
                            <span className="mt-ablese-name"><SymbolMath symbol={sp.symbol} suffix=" =" /></span>
                            <AbleseFeld spalte={sp} fokus={fokusJetzt && z === fokusZeile && id === offen[0]} onEintragen={(t) => eintragen(z, sp, t)} />
                          </label>
                        ); })}
                        <p className={"mt-ablese-rueck" + (rueck && rueck.zeile === z && !rueck.ok ? " falsch" : "")} role="status" aria-live="polite">
                          {rueck && rueck.zeile === z ? rueck.text : (offen.map((id) => spalten.find((x) => x.id === id)?.ableseHinweis).find(Boolean) ?? (offen.every((id) => spalten.find((x) => x.id === id)?.ablesart === "digital") ? "Lies den Wert an der Anzeige ab und trag ihn ein." : "Lies den Wert an der Skala ab und trag ihn ein."))}
                        </p>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
            {Array.from({ length: leer }, (_, i) => <tr key={`leer${i}`} className="mt-platz" aria-hidden="true">{spalten.map((s) => <td key={s.id}>?</td>)}<td /></tr>)}
          </tbody>
        </table>
      </div>
      </>}
      {teil !== "tabelle" && auswertungen.length > 0 && (
        <div className="mt-auswertung">
          <h3>Auswertung</h3>
          {auswertungen.length > 1 && (
            <div className="mt-wahl" role="group" aria-label="Auswertung wählen">
              {auswertungen.map((a, i) => <button key={a.id} type="button" className={"chip" + (i === wahl ? " selected" : "")} aria-pressed={i === wahl} aria-label={klartext(a.titel)} onClick={() => setWahl(i)}><RichText text={a.titel} /></button>)}
            </div>
          )}
          {lauf && <p className="mt-hinweis"><RichText text={lauf.def.hinweis} /></p>}
          {lauf && lauf.punkte.length >= (lauf.def.modell === "punkte" ? 1 : 2) && <Diagramm def={lauf.def} punkte={lauf.punkte} steigung={gerade ? steigungSI : null} achsenabschnitt={abschnittSI} kurve={lauf.def.modell === "kurve" ? lauf.fit?.f : undefined} />}
          {teil === "auswertung" && (!lauf || !lauf.punkte.length) && <p className="mt-hinweis">Das Diagramm entsteht, sobald du Messwerte übernimmst.</p>}
          {lauf?.fit && lauf.def.kurvenText && !ergebnisVerbergen && <p className="mt-steigung"><RichText text={lauf.def.kurvenText(lauf.fit)} /></p>}
          {gerade && !steigungVerbergen && lauf?.fit && (
            <p className="mt-steigung">Steigung der {lauf.def.modell === "linear" ? "Ausgleichsgeraden" : "Ursprungsgeraden"}: <strong>{zahlText((steigungSI * lauf.def.y.faktor) / lauf.def.x.faktor, 3)}</strong> {(lauf.def.steigungEinheit ?? (lauf.def.y.einheit || lauf.def.x.einheit ? `${lauf.def.y.einheit || "1"}/${lauf.def.x.einheit || "1"}` : "")) && <UnitMath unit={lauf.def.steigungEinheit ?? `${lauf.def.y.einheit || "1"}/${lauf.def.x.einheit || "1"}`} />}</p>
          )}
          {ergebnisVerbergen && lauf?.fit && lauf.def.modell === "linear" && lauf.fit.params[1] !== undefined && (
            <p className="mt-steigung">Achsenabschnitt: <strong>{zahlText(abschnittSI * lauf.def.y.faktor, 3)}</strong>{lauf.def.y.einheit && <> <UnitMath unit={lauf.def.y.einheit} /></>}</p>
          )}
          {e && "fehler" in e && lauf?.zuWenig && lauf.punkte.length > 0 && <p className="mt-hinweis" role="status"><RichText text={e.fehler} /></p>}
          {e && !lauf?.zuWenig && ("fehler" in e
            ? e.fehler && <p className="mt-fehler" role="status"><RichText text={e.fehler} /></p>
            : ergebnisVerbergen ? null : <p className="mt-ergebnis"><RichText text={`Ergebnis: $${symTex(e.symbol)} = ${e.anzeige ? zahlTex(e.wert * e.anzeige.faktor, 3) : zahlTex(e.wert, 3)}\\,${gradZeichen(einheitTex(e.anzeige?.einheit ?? e.einheit))}$`} /></p>)}
        </div>
      )}
    </section>
  );
}
