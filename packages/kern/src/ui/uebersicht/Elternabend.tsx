// Klassenblatt für den Elternabend (Paket 18, F2): #/uebersicht/elternabend/<Klasse>, nur in der Verwaltung an der Wurzel. Vorschau wie im Druck, bearbeitbar
// sind nur Überschrift und Elterntext. Nichts wird gespeichert. Bausteine (Druckbereich, Sperre, Textfeld, Schutz beim Verlassen) wie beim Gesprächsbogen.
import { useEffect, useState } from "react";
import { Printer, RotateCcw } from "lucide-react";
import type { ElternabendAntwort } from "../../shared/kennzahlen";
import { ConfirmDialog, ErrorBox } from "../common";
import { PageHead } from "../layout";
import { uebersichtKrumen, useUebersichtQuelle } from "../quellen";
import { AusfallHinweis } from "../verwaltung/Ausfall";
import { klassenNamen } from "./adressen";
import { BlattHinweis, FelderHinweis } from "./BlattHinweis";
import { Fehler, HinweisKarte, keinZugriff } from "./Bogen";
import { useDruckTitel } from "./druckTitel";
import { ElternabendBlatt } from "./ElternabendBlatt";
import { FACH_FEHLT_SATZ, OHNE_AENDERUNG, ZU_WENIGE_KINDER, blattSperre, elternabendTitel, fachFehltAufBlatt, setzeUeberschrift, setzeUnterstuetzen, textGeaendert, type ElternabendTexte } from "./elternabend-logik";
import { Datenschutzzeile, Laden, Seite } from "./Seite";
import { fehlerText, klassenAnzeige } from "./text";
import { useAnsicht } from "./useAnsicht";
import { useVerlassenSchutz } from "./verlassenSchutz";
import "./uebersicht.css";
import "./bogen.css";
import "./elternabend.css";

/** Blatt ansehen, anpassen, drucken (ohne Laden, für Render-Tests exportiert) */
export function ElternabendBearbeiten({ gruppenKey = "", antwort, texte, setTexte, rechnet = false, nochmal, druckZaehlen }: {
  gruppenKey?: string;
  antwort: ElternabendAntwort;
  texte: ElternabendTexte;
  setTexte: (aendern: (alt: ElternabendTexte) => ElternabendTexte) => void;
  /** Es wird noch nachgefragt; meldet ein Fach „wird gerechnet“ und ist `rechnet` falsch, hat die Oberfläche aufgegeben */
  rechnet?: boolean;
  nochmal: () => void;
  druckZaehlen: () => void;
}) {
  const { href } = useUebersichtQuelle();
  const [rueckfrage, setRueckfrage] = useState(false);
  const sperre = blattSperre(antwort);
  const setzeTitel = useDruckTitel(elternabendTitel(klassenAnzeige(antwort.klasse.name, antwort.klasse.jahrgang)));
  const drucke = () => { druckZaehlen(); setzeTitel(); window.print(); };
  return (
    <>
      <div className="gb-schirm gb-arbeit">
        {antwort.uebung.length === 0 ? <Datenschutzzeile /> : <BlattHinweis />}
        <AusfallHinweis faecher={antwort.faecher.filter((f) => f.status === "nicht-erreichbar").map((f) => f.fach)} folge={antwort.uebung.length > 0 ? (n) => `Sie können auch ohne ${n} drucken. Auf dem Blatt steht ein Satz dazu.` : undefined} neuLaden={nochmal} />
        {sperre?.art === "zu-wenige" && (
          <HinweisKarte zurueck={{ href: href.klasse(gruppenKey), label: "Zurück zur Klasse" }}><p><strong>{ZU_WENIGE_KINDER[0]}</strong></p><p>{ZU_WENIGE_KINDER[1]}</p></HinweisKarte>
        )}
        {sperre && sperre.art !== "zu-wenige" && (
          <p className="ue-teil" role="status" id="ea-sperre">
            {sperre.art === "rechnet" && rechnet && <span className="spinner" aria-hidden="true" />}{sperre.text}
            {!rechnet && <button type="button" className="link-button small" onClick={nochmal}>Erneut versuchen</button>}
          </p>
        )}
        {antwort.uebung.length > 0 && (
          <>
            {fachFehltAufBlatt(antwort) && <p className="ue-teil">{FACH_FEHLT_SATZ}</p>}
            <div className="gb-mitte">
              <div className="gb-druckknoepfe">
                <button type="button" className="button primary" disabled={!!sperre} aria-describedby={sperre ? "ea-sperre" : undefined} onClick={drucke}><Printer size={18} aria-hidden="true" /> Blatt drucken</button>
                <button type="button" className="link-button small gb-wieder" disabled={!textGeaendert(texte)} onClick={() => setRueckfrage(true)}><RotateCcw size={16} aria-hidden="true" /> Vorschlag wiederherstellen</button>
              </div>
              <FelderHinweis />
              <ElternabendBlatt antwort={antwort} texte={texte} bearbeiten={{ ueberschrift: (t) => setTexte((alt) => setzeUeberschrift(alt, t)), unterstuetzen: (t) => setTexte((alt) => setzeUnterstuetzen(alt, t)) }} />
            </div>
          </>
        )}
        {rueckfrage && (
          <ConfirmDialog
            title="Vorschlag wiederherstellen?" text="Die geänderte Überschrift und der geänderte Text gehen verloren." confirmLabel="Wiederherstellen" safeDefault
            onCancel={() => setRueckfrage(false)} onConfirm={() => { setRueckfrage(false); setTexte(() => OHNE_AENDERUNG); }}
          />
        )}
      </div>
      {/* Nur im Druck: dasselbe Blatt als Text. Auch Strg+P druckt es nie, solange Zahlen fehlen oder es zu wenige Kinder sind. */}
      <div className="gb-druck" aria-hidden="true">{sperre ? <p>{sperre.text}</p> : <ElternabendBlatt antwort={antwort} texte={texte} />}</div>
    </>
  );
}

export function ElternabendSeite({ gruppenKey }: { gruppenKey: string }) {
  const quelle = useUebersichtQuelle();
  const { api, href } = quelle;
  const { daten, fehler, rechnet, gedrosselt, neuLaden } = useAnsicht<ElternabendAntwort>((nachfrage, signal) => api.elternabend(gruppenKey, nachfrage, signal), (a) => a.faecher, `elternabend:${gruppenKey}`);
  const [texte, setTexte] = useState<ElternabendTexte>(OHNE_AENDERUNG);
  const [klasse, setKlasse] = useState(() => klassenNamen.get(gruppenKey) ?? "Klasse");
  useEffect(() => { if (daten) setKlasse(klassenAnzeige(daten.klasse.name, daten.klasse.jahrgang)); }, [daten]);
  const schutz = useVerlassenSchutz(textGeaendert(texte), "Die geänderten Texte des Blatts sind nirgends gespeichert und gehen verloren.");
  // wie bei den Bögen: Ist das Recht weg, verschwinden auch geladene Zahlen; bei einem Ausfall während des Nachfragens bleibt das Blatt stehen
  const ohneRecht = fehler === "anmeldung" || fehler === "keine-berechtigung" || fehler === "nicht-gefunden";
  return (
    <Seite klasse="gb-seite ea-seite">
      <div className="gb-schirm">
        <PageHead
          crumbs={[...uebersichtKrumen(quelle), ...(keinZugriff(fehler) ? [] : [{ label: klasse, href: href.klasse(gruppenKey) }])]}
          title="Blatt für den Elternabend"
          meta={keinZugriff(fehler) ? undefined : "Eine Seite zum Zeigen oder Verteilen: wie die Klasse übt und woran sie arbeitet, ohne Namen. Überschrift und Elterntext können Sie anpassen."}
        />
        {fehler && <Fehler art={fehler} seite="elternabend" nochmal={neuLaden} />}
        {!fehler && !daten && (gedrosselt ? <ErrorBox message={fehlerText("gedrosselt")} /> : <Laden text="Das Blatt wird vorbereitet …" />)}
      </div>
      {daten && !ohneRecht && (
        <ElternabendBearbeiten gruppenKey={gruppenKey} antwort={daten} texte={texte} setTexte={setTexte} rechnet={rechnet} nochmal={neuLaden} druckZaehlen={() => void api.druck({ gegenstand: "klasse", gruppenKey })} />
      )}
      {schutz}
    </Seite>
  );
}
