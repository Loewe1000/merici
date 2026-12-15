// Ein Gesprächsbogen (Paket 18, F1) für ein Kind über alle Fächer: derselbe Aufbau zum Bearbeiten (mit `bearbeiten`: Felder) und im Druck (nur Text).
// Für Eltern geschrieben: kurze Sätze, kein Urteil über das Kind, kein Vergleich. Zahlen sind nie ein Feld. Darstellung ohne Laden (Render-Tests im Kern).
import { useEffect, useId, useRef, type ReactNode } from "react";
import { Plus, X } from "lucide-react";
import { fachName } from "../../shared/konto-types";
import type { Gespraechsbogen, GespraechsbogenAntwort } from "../../shared/kennzahlen";
import { WochenDiagramm, WochenLegende } from "./charts";
import { OHNE_DATEN_SATZ, TEXT_MAX_ZEICHEN, THEMA_MAX_ZEICHEN, THEMEN_MAX, fehlendeFaecher, fehltSatz, gedruckteThemen, nurFachSatz, tagVon, themenJeFach, type BlockWahl, type BogenAenderung, type ThemenBlock } from "./bogen-logik";
import { FUSSZEILE, datumKurz, klassenAnzeige, wocheLaeuft } from "./text";

export interface BogenHandgriffe {
  thema: (block: ThemenBlock, fach: string, stelle: number, text: string) => void;
  entfernen: (block: ThemenBlock, fach: string, stelle: number) => void;
  ergaenzen: (block: ThemenBlock, fach: string) => void;
  text: (feld: "bemerkung" | "vereinbarungen", text: string) => void;
}

const THEMEN_TITEL: Record<ThemenBlock, string> = { klappt: "Das klappt schon", weiter: "Daran weiter üben" };

const Linien = ({ n }: { n: number }) => <div className="gb-linien" aria-hidden="true">{Array.from({ length: n }, (_, i) => <span key={i} />)}</div>;

export function Block({ titel, children, zusammen = false }: { titel: string; children: ReactNode; /** nie über zwei Seiten teilen */ zusammen?: boolean }) {
  return <section className={"gb-block" + (zusammen ? " gb-zusammen" : "")} aria-label={titel}><h3>{titel}</h3>{children}</section>;
}

/** Themen eines Blocks je Fach als Felder: ändern, entfernen, eigene ergänzen. Der Fokus folgt dem Handgriff (neues Feld, sonst der Knopf des Fachs). */
function ThemenFelder({ bogen, aenderung, block, h }: { bogen: Gespraechsbogen; aenderung: BogenAenderung; block: ThemenBlock; h: BogenHandgriffe }) {
  const rahmen = useRef<HTMLUListElement>(null);
  const fokus = useRef<string | null>(null);
  useEffect(() => {
    if (!fokus.current) return;
    rahmen.current?.querySelector<HTMLElement>(`[data-fokus="${fokus.current}"]`)?.focus();
    fokus.current = null;
  });
  const titel = THEMEN_TITEL[block];
  return (
    <ul className="gb-themen" ref={rahmen}>
      {themenJeFach(bogen, aenderung, block).map(({ fach, themen }) => (
        <li key={fach}>
          <strong>{fachName(fach)}</strong>
          <div className="gb-themen-felder">
            {themen.map((t, i) => (
              <div key={i} className="gb-thema">
                <textarea
                  rows={t.length > 60 ? 2 : 1} maxLength={THEMA_MAX_ZEICHEN} value={t} data-fokus={`${fach}-${i}`}
                  aria-label={`${titel}, ${fachName(fach)}, Thema ${i + 1}`} onChange={(e) => h.thema(block, fach, i, e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) e.preventDefault(); }}
                />
                <button type="button" className="gb-weg" aria-label={`${titel}, ${fachName(fach)}: ${t.trim() ? `„${t.trim()}“` : `Thema ${i + 1}`} entfernen`} title="Thema entfernen" onClick={() => { fokus.current = `${fach}-neu`; h.entfernen(block, fach, i); }}><X size={18} aria-hidden="true" /></button>
              </div>
            ))}
            {/* am Höchstwert nur gesperrt statt weg, damit der Fokus nach dem Entfernen ein Ziel hat */}
            <button
              type="button" className="link-button small gb-neu" data-fokus={`${fach}-neu`} aria-disabled={themen.length >= THEMEN_MAX || undefined} aria-label={`${titel}, ${fachName(fach)}: eigenes Thema hinzufügen`}
              onClick={() => { if (themen.length >= THEMEN_MAX) return; fokus.current = `${fach}-${themen.length}`; h.ergaenzen(block, fach); }}
            ><Plus size={16} aria-hidden="true" /> {themen.length >= THEMEN_MAX ? `Höchstens ${THEMEN_MAX} Themen` : "Thema"}</button>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function TextFeld({ titel, hinweis, wert, aendern }: { titel: string; hinweis: string; wert: string; aendern: (t: string) => void }) {
  const id = useId();
  return (
    <div className="gb-textfeld">
      <label className="gb-h3" htmlFor={id}>{titel}</label>
      <textarea id={id} aria-describedby={`${id}-h`} rows={4} maxLength={TEXT_MAX_ZEICHEN} value={wert} onChange={(e) => aendern(e.target.value)} />
      <small id={`${id}-h`}>{hinweis} Noch {TEXT_MAX_ZEICHEN - wert.length} Zeichen.</small>
    </div>
  );
}

export function BogenBlatt({ antwort, bogen, name, datum, bloecke, aenderung, bearbeiten }: {
  antwort: GespraechsbogenAntwort;
  bogen: Gespraechsbogen;
  /** Name aus dem Bogen, sonst aus der Klassenliste; null, wenn ihn gerade niemand kennt */
  name: string | null;
  /** Datum des Gesprächs (JJJJ-MM-TT) oder leer */
  datum: string;
  bloecke: BlockWahl;
  aenderung: BogenAenderung;
  bearbeiten?: BogenHandgriffe;
}) {
  const { klasse, zeitraum, heute } = antwort;
  const zahlen = bogen.faecher.length > 0 && !bogen.ohneDaten;
  const mitKurs = bogen.faecher.some((f) => f.kursLevel !== null);
  const laeuft = bogen.verlauf.length > 0 && wocheLaeuft(bogen.verlauf[bogen.verlauf.length - 1]!.ab, heute);
  const max = Math.max(5, ...bogen.verlauf.flatMap((w) => bogen.faecher.map((f) => w.tage[f.fach] ?? 0)));
  const themen = (block: ThemenBlock): ReactNode => {
    if (!bloecke[block]) return null;
    if (bearbeiten) return themenJeFach(bogen, aenderung, block).length > 0 && <Block titel={THEMEN_TITEL[block]}><ThemenFelder bogen={bogen} aenderung={aenderung} block={block} h={bearbeiten} /></Block>;
    const liste = gedruckteThemen(bogen, aenderung, block);
    return liste.length > 0 && (
      <Block titel={THEMEN_TITEL[block]}>
        <ul className="gb-themen">{liste.map((z) => <li key={z.fach}><strong>{fachName(z.fach)}</strong><ul>{z.themen.map((t, i) => <li key={i}>{t}</li>)}</ul></li>)}</ul>
      </Block>
    );
  };
  return (
    <article className="gb-blatt" aria-label={`Gesprächsbogen ${name ?? "ohne Namen"}`}>
      <header className="gb-kopf">
        <div>
          <p className="gb-art">Gesprächsbogen</p>
          <h2>{name ?? <>Name: <span className="gb-luecke" /></>}</h2>
        </div>
        <dl>
          <div><dt>Klasse</dt><dd>{klassenAnzeige(klasse.name, klasse.jahrgang).replace(/^Klasse (?=\d)/, "")}</dd></div>
          {zeitraum && <div><dt>Zeitraum</dt><dd>{datumKurz(zeitraum.von, true)} bis {datumKurz(zeitraum.bis, true)}</dd></div>}
          <div><dt>Stand</dt><dd>{tagVon(antwort.stand)}</dd></div>
          <div><dt>Gespräch am</dt><dd>{datumKurz(datum, true) || <span className="gb-luecke" />}</dd></div>
        </dl>
      </header>

      {bogen.nurFach && <p className="gb-hinweis">{nurFachSatz(bogen.nurFach)}</p>}
      {fehlendeFaecher(antwort, bogen).map((f) => <p key={f} className="gb-hinweis">{fehltSatz(f)}</p>)}
      {bogen.ohneDaten && <p className="gb-hinweis">{OHNE_DATEN_SATZ}</p>}

      {bloecke.uebung && zahlen && (
        <Block titel="Übung je Fach" zusammen>
          <table>
            <thead>
              <tr><th scope="col" rowSpan={2}>Fach</th><th scope="col" rowSpan={2}>Tage mit Übung</th><th scope="colgroup" colSpan={4} className="gb-gruppe">Hausaufgaben</th>{mitKurs && <th scope="col" rowSpan={2}>Kurs-Level gelöst</th>}</tr>
              <tr><th scope="col">pünktlich</th><th scope="col">später</th><th scope="col">nicht gemacht</th><th scope="col">noch offen</th></tr>
            </thead>
            <tbody>
              {bogen.faecher.map((f) => (
                <tr key={f.fach}>
                  <th scope="row">{fachName(f.fach)}</th><td>{f.uebungstage}</td>
                  <td>{f.hausaufgaben.puenktlich}</td><td>{f.hausaufgaben.spaet}</td><td>{f.hausaufgaben.versaeumt}</td><td>{f.hausaufgaben.offen}</td>
                  {mitKurs && <td>{f.kursLevel ?? "ohne Kurs"}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </Block>
      )}
      {themen("klappt")}
      {themen("weiter")}
      {bloecke.verlauf && zahlen && bogen.verlauf.length > 0 && (
        <Block titel="Verlauf" zusammen>
          <p className="gb-klein">Tage mit Übung in jeder Woche, in den letzten 12 Wochen.</p>
          {bogen.faecher.map((f, i) => (
            <div key={f.fach} className="gb-verlauf">
              <strong>{fachName(f.fach)}</strong>
              <WochenDiagramm punkte={bogen.verlauf.map((w) => ({ ab: w.ab, wert: w.tage[f.fach] ?? 0, ferien: w.ferien }))} max={max} einheit="Tage mit Übung" titel={`${fachName(f.fach)}, Tage mit Übung je Woche`} hoch={28} laufend={laeuft} achse={i === bogen.faecher.length - 1} breite={bearbeiten ? undefined : 590} />
            </div>
          ))}
          <WochenLegende ferien={bogen.verlauf.some((w) => w.ferien && Object.values(w.tage).some((t) => t === 0))} laufend={laeuft} leer={bogen.verlauf.some((w) => !w.ferien && bogen.faecher.some((f) => (w.tage[f.fach] ?? 0) === 0))} />
        </Block>
      )}
      {bloecke.kind && <Block titel="Das sagt das Kind" zusammen><Linien n={3} /></Block>}
      {bearbeiten
        ? <TextFeld titel="Bemerkung" hinweis="Ohne Text steht dieser Block nicht auf dem Bogen." wert={aenderung.bemerkung} aendern={(t) => bearbeiten.text("bemerkung", t)} />
        : aenderung.bemerkung.trim() && <Block titel="Bemerkung"><p className="gb-text">{aenderung.bemerkung.trim()}</p></Block>}
      {bloecke.vereinbarungen && (bearbeiten
        ? <TextFeld titel="Vereinbarungen" hinweis="Ohne Text stehen hier Linien zum Ausfüllen." wert={aenderung.vereinbarungen} aendern={(t) => bearbeiten.text("vereinbarungen", t)} />
        : aenderung.vereinbarungen.trim() ? <Block titel="Vereinbarungen"><p className="gb-text">{aenderung.vereinbarungen.trim()}</p></Block> : <Block titel="Vereinbarungen" zusammen><Linien n={4} /></Block>)}
      {bloecke.unterschriften && <Block titel="Unterschriften" zusammen><ul className="gb-unterschriften"><li>Kind</li><li>Eltern</li><li>Lehrkraft</li></ul></Block>}
      <footer className="gb-fuss">{FUSSZEILE}</footer>
    </article>
  );
}
