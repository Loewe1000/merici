// Ein Gesprächsbogen (Paket 18, F1) für ein Kind über alle Fächer, am Bildschirm mit Feldern. Gedruckt wird ein PDF vom Server mit demselben Aufbau
// (server/kennzahlen/druck-daten.ts, typst/uebersicht-bogen.typ); Sätze und Themen kommen für beide aus bogen-logik.ts. Für Eltern geschrieben: kurze Sätze,
// kein Urteil über das Kind, kein Vergleich. Zahlen sind nie ein Feld. Darstellung ohne Laden (Render-Tests im Kern).
import { useEffect, useId, useRef, type ReactNode } from "react";
import { Plus, X } from "lucide-react";
import { fachName } from "../../shared/konto-types";
import type { Gespraechsbogen, GespraechsbogenAntwort, GespraechsbogenFach } from "../../shared/kennzahlen";
import { WochenDiagramm, WochenLegende } from "./charts";
import {
  KEINE_ZAHLEN_FACH, OHNE_DATEN_SATZ, TEXT_MAX_ZEICHEN, THEMA_MAX_ZEICHEN, THEMEN_MAX, THEMEN_TITEL, UEBUNG_SATZ, VERLAUF_SATZ, fehlendeFaecher, fehltSatz, klasseKurz, lesartSatz, liesDatum, nachPlattform, ohneThemaText,
  teilSatz, themenJeFach, verlaufLegende, verlaufMax, type BlockWahl, type BogenAenderung, type ThemenBlock,
} from "./bogen-logik";
import { FUSSZEILE, datumVoll, wocheLaeuft } from "./text";

export interface BogenHandgriffe {
  thema: (block: ThemenBlock, fach: string, stelle: number, text: string) => void;
  entfernen: (block: ThemenBlock, fach: string, stelle: number) => void;
  ergaenzen: (block: ThemenBlock, fach: string) => void;
  text: (feld: "bemerkung" | "vereinbarungen", text: string) => void;
}

/** Nur am Bildschirm: woher die Themen kommen (Stand der Übungen im Lernstand: „sicher“ und „noch schwierig“) */
const THEMEN_HERKUNFT: Record<ThemenBlock, string> = {
  klappt: "Vorschlag aus dem Lernstand: Übungen, die schon sicher sind. Sie können ihn ändern oder entfernen.",
  weiter: "Vorschlag aus dem Lernstand: Übungen, die noch schwierig sind. Sie können ihn ändern oder entfernen.",
};

const Linien = ({ n }: { n: number }) => <div className="gb-linien" aria-hidden="true">{Array.from({ length: n }, (_, i) => <span key={i} />)}</div>;

/** `breit`: auf schmalen Geräten seitlich verschiebbar (Tabelle, Diagramme) */
function Block({ titel, children, breit = false }: { titel: string; children: ReactNode; breit?: boolean }) {
  return <section className={"gb-block" + (breit ? " gb-breit" : "")} aria-label={titel}><h3>{titel}</h3>{children}</section>;
}

/**
 * Themen eines Blocks je Fach als Felder: ändern, entfernen, eigene ergänzen. Alle Fächer stehen in der Reihenfolge der Tabelle, auch ohne Thema. Der Fokus folgt dem Handgriff
 * (neues Feld, sonst der Knopf des Fachs).
 */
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
          <div className={"gb-themen-felder" + (themen.length === 0 ? " gb-ohne-thema" : "")}>
            {themen.length === 0 && <span>{ohneThemaText(bogen, block, fach)}</span>}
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
              type="button" className="button small secondary gb-neu" data-fokus={`${fach}-neu`} aria-disabled={themen.length >= THEMEN_MAX || undefined} aria-label={`${titel}, ${fachName(fach)}: eigenes Thema hinzufügen`}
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
      <textarea id={id} aria-describedby={`${id}-h`} rows={3} maxLength={TEXT_MAX_ZEICHEN} value={wert} onChange={(e) => aendern(e.target.value)} />
      <small id={`${id}-h`}>{hinweis}{wert.length * 2 > TEXT_MAX_ZEICHEN && ` Noch ${TEXT_MAX_ZEICHEN - wert.length} Zeichen.`}</small>
    </div>
  );
}

export function BogenBlatt({ antwort, bogen, name, datum, bloecke, aenderung, bearbeiten }: {
  antwort: GespraechsbogenAntwort;
  bogen: Gespraechsbogen;
  /** Name aus dem Bogen, sonst aus der Klassenliste; null, wenn ihn gerade niemand kennt */
  name: string | null;
  /** Datum des Gesprächs, wie es getippt ist (liesDatum) */
  datum: string;
  bloecke: BlockWahl;
  aenderung: BogenAenderung;
  bearbeiten: BogenHandgriffe;
}) {
  const { klasse, zeitraum, heute } = antwort;
  const zahlen = bogen.faecher.length > 0 && !bogen.ohneDaten;
  const fehlend = fehlendeFaecher(antwort, bogen);
  const mitHausaufgaben = bloecke.hausaufgaben;
  const ohneZahlen = fehlend.filter((f) => !bogen.faecher.some((x) => x.fach === f));
  const mitKurs = bogen.faecher.some((f) => f.kursLevel !== null);
  const laeuft = bogen.verlauf.length > 0 && wocheLaeuft(bogen.verlauf[bogen.verlauf.length - 1]!.ab, heute);
  const max = verlaufMax(bogen);
  const nurTeil = teilSatz(antwort, bogen);
  // ein ausgefallenes Fach steht an seiner Stelle in der Reihenfolge der Plattform
  const zeilen = nachPlattform<{ fach: string; werte?: GespraechsbogenFach }>(antwort, [...bogen.faecher.map((f) => ({ fach: f.fach, werte: f })), ...ohneZahlen.map((fach) => ({ fach }))]);
  const letztes = zeilen.filter((z) => z.werte).at(-1)?.fach;
  const themen = (block: ThemenBlock): ReactNode => bloecke[block] && themenJeFach(bogen, aenderung, block).length > 0 && <Block titel={THEMEN_TITEL[block]}><p className="gb-klein gb-herkunft">{THEMEN_HERKUNFT[block]}</p><ThemenFelder bogen={bogen} aenderung={aenderung} block={block} h={bearbeiten} /></Block>;
  return (
    <article className="gb-blatt" aria-label={`Gesprächsbogen ${name ?? "ohne Namen"}`}>
      <header className="gb-kopf">
        <div>
          <p className="gb-art">Gesprächsbogen</p>
          <h2>{name ?? <>Name: <span className="gb-luecke" /></>}</h2>
        </div>
        <dl>
          <div><dt>Klasse</dt><dd>{klasseKurz(klasse)}</dd></div>
          {zeitraum && <div><dt>Zeitraum</dt><dd>{datumVoll(zeitraum.von)} bis {datumVoll(zeitraum.bis)}</dd></div>}
          <div><dt>Stand</dt><dd>{datumVoll(antwort.stand)}</dd></div>
          <div><dt>Gespräch am</dt><dd>{liesDatum(datum) || <span className="gb-luecke" />}</dd></div>
        </dl>
      </header>

      {nurTeil && <p className="gb-hinweis">{nurTeil}</p>}
      {fehlend.map((f) => <p key={f} className="gb-hinweis">{fehltSatz(f)}</p>)}
      {bogen.ohneDaten && <p className="gb-hinweis">{OHNE_DATEN_SATZ}</p>}

      {bloecke.uebung && zahlen && (
        <Block titel="Übung je Fach" breit>
          <p className="gb-klein">{UEBUNG_SATZ}</p>
          <table>
            <thead>
              <tr><th scope="col" rowSpan={mitHausaufgaben ? 2 : 1}>Fach</th><th scope="col" rowSpan={mitHausaufgaben ? 2 : 1}>Tage mit Übung</th>{mitHausaufgaben && <th scope="colgroup" colSpan={4} className="gb-gruppe">Hausaufgaben</th>}{mitKurs && <th scope="col" rowSpan={mitHausaufgaben ? 2 : 1}>Kurs-Level gelöst</th>}</tr>
              {mitHausaufgaben && <tr><th scope="col">pünktlich</th><th scope="col">später</th><th scope="col">ohne Abgabe</th><th scope="col">noch offen</th></tr>}
            </thead>
            <tbody>
              {zeilen.map(({ fach, werte: f }) => !f ? <tr key={fach}><th scope="row">{fachName(fach)}</th><td colSpan={1 + (mitHausaufgaben ? 4 : 0) + (mitKurs ? 1 : 0)} className="gb-keine-zahlen">{KEINE_ZAHLEN_FACH}</td></tr> : (
                <tr key={fach}>
                  <th scope="row">{fachName(f.fach)}</th><td>{f.uebungstage}</td>
                  {mitHausaufgaben && <><td>{f.hausaufgaben.puenktlich}</td><td>{f.hausaufgaben.spaet}</td><td>{f.hausaufgaben.versaeumt}</td><td>{f.hausaufgaben.offen}</td></>}
                  {mitKurs && <td>{f.kursLevel ?? "ohne Kurs"}</td>}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="gb-klein">{lesartSatz(mitHausaufgaben)}</p>
        </Block>
      )}
      {themen("klappt")}
      {themen("weiter")}
      {bloecke.verlauf && zahlen && bogen.verlauf.length > 0 && (
        <Block titel="Verlauf" breit>
          <p className="gb-klein">{VERLAUF_SATZ}</p>
          {zeilen.map(({ fach, werte: f }) => !f ? <div key={fach} className="gb-verlauf"><strong>{fachName(fach)}</strong><span className="gb-keine-zahlen">{KEINE_ZAHLEN_FACH}</span></div> : (
            <div key={fach} className="gb-verlauf">
              <strong>{fachName(f.fach)}</strong>
              <WochenDiagramm punkte={bogen.verlauf.map((w) => ({ ab: w.ab, wert: w.tage[f.fach] ?? 0, ferien: w.ferien }))} max={max} einheit="Tage mit Übung" titel={`${fachName(f.fach)}, Tage mit Übung je Woche`} hoch={28} blatt laufend={laeuft} achse={fach === letztes} />
            </div>
          ))}
          <WochenLegende blatt {...verlaufLegende(bogen, laeuft)} />
        </Block>
      )}
      {bloecke.kind && <Block titel="Das sagt das Kind"><Linien n={3} /></Block>}
      <TextFeld titel="Bemerkung" hinweis="Ohne Text steht dieser Block nicht auf dem Bogen." wert={aenderung.bemerkung} aendern={(t) => bearbeiten.text("bemerkung", t)} />
      {bloecke.vereinbarungen && <TextFeld titel="Vereinbarungen" hinweis="Ohne Text stehen hier Linien zum Ausfüllen." wert={aenderung.vereinbarungen} aendern={(t) => bearbeiten.text("vereinbarungen", t)} />}
      {bloecke.unterschriften && <Block titel="Unterschriften"><ul className="gb-unterschriften"><li>Kind</li><li>Eltern</li><li>Lehrkraft</li></ul></Block>}
      <footer className="gb-fuss">{FUSSZEILE}</footer>
    </article>
  );
}
