// Gesprächsbögen für den Elternsprechtag (Paket 18, F1): #/uebersicht/bogen/<Klasse>[/<Kind>], nur in der Verwaltung an der Wurzel. Schritt 1 wählt die Kinder,
// erst der Knopf lädt die Bögen (jeder geladene Bogen steht im Zugriffsprotokoll), Schritt 2 passt sie an und druckt sie über den Browser (auch als PDF).
// Nichts wird gespeichert: Texte leben nur im Zustand dieser Seite. Logik ohne React: bogen-logik.ts, das Blatt selbst: BogenBlatt.tsx.
import { useEffect, useId, useMemo, useState } from "react";
import { flushSync } from "react-dom";
import { ChevronLeft, ChevronRight, Printer, RotateCcw, Unlink } from "lucide-react";
import { BOGEN_MAX_KINDER, type GespraechsbogenAntwort, type KlasseGesamt } from "../../shared/kennzahlen";
import { fachName } from "../../shared/konto-types";
import type { UebersichtFehlerArt } from "../../uebersicht-api";
import { ConfirmDialog, ErrorBox } from "../common";
import { PageHead } from "../layout";
import { uebersichtKrumen, useUebersichtQuelle } from "../quellen";
import { AusfallHinweis } from "../verwaltung/Ausfall";
import { klassenNamen } from "./adressen";
import { Anmeldehinweis } from "./Anmeldehinweis";
import { BlattHinweis, FelderHinweis } from "./BlattHinweis";
import { BogenBlatt } from "./BogenBlatt";
import {
  BOGEN_BLOECKE, NUR_FACH_GRUND, aenderungVon, aendereThema, anfangsBloecke, druckSperre, druckTitel, entferneThema, ergaenzeThema, etwasGeaendert, istGeaendert, liesDatum, schalteBlock, setzeText, stelleWiederHer,
  vorbereitenText, wahlListe, zuVieleKinder, type Aenderungen, type BlockWahl, type WahlKind,
} from "./bogen-logik";
import { useDruckTitel } from "./druckTitel";
import { Datenschutzzeile, Laden, Seite } from "./Seite";
import { fehlerText, klassenAnzeige } from "./text";
import { useAnsicht } from "./useAnsicht";
import { useVerlassenSchutz } from "./verlassenSchutz";
import "./uebersicht.css";
import "./bogen.css";

/** Kein Zugriff: je Grund ein eigener Satz (auch für Lehrkräfte, denen der Menüeintrag fehlt: VerwaltungsApp.tsx) */
export const NUR_KLASSENLEITUNG = {
  bogen: "Gesprächsbögen kann nur die Klassenleitung der Klasse öffnen. Wenn Sie Klassenleitung sind, wenden Sie sich an die Administration.",
  elternabend: "Das Blatt für den Elternabend kann nur die Klassenleitung der Klasse öffnen. Wenn Sie Klassenleitung sind, wenden Sie sich an die Administration.",
} as const;
export const FREMDE_KLASSE = "Diese Klasse gehört nicht zu Ihren Klassen oder es gibt sie nicht mehr.";

export function Fehler({ art, seite, nochmal }: { art: UebersichtFehlerArt; seite: keyof typeof NUR_KLASSENLEITUNG; nochmal: () => void }) {
  const text = art === "keine-berechtigung" ? NUR_KLASSENLEITUNG[seite] : art === "nicht-gefunden" ? FREMDE_KLASSE : fehlerText(art);
  return art === "anmeldung" ? <Anmeldehinweis /> : <ErrorBox message={text} onRetry={art === "keine-berechtigung" || art === "nicht-gefunden" ? undefined : nochmal} />;
}

// --- Schritt 1 ---------------------------------------------------------------------------------------------------------------------------

/** Kinder der Klasse ankreuzen (ohne Laden, für Render-Tests exportiert) */
export function BogenAuswahl({ kinder, gewaehlt, setGewaehlt, vorbereiten, rechnet = false }: { kinder: readonly WahlKind[]; gewaehlt: ReadonlySet<string>; setGewaehlt: (g: ReadonlySet<string>) => void; vorbereiten: () => void; rechnet?: boolean }) {
  const n = kinder.filter((k) => gewaehlt.has(k.schluessel)).length;
  const schalte = (schluessel: string, an: boolean) => { const neu = new Set(gewaehlt); if (an) neu.add(schluessel); else neu.delete(schluessel); setGewaehlt(neu); };
  return (
    <section className="gb-auswahl" aria-labelledby="gb-l-auswahl">
      <div className="gb-auswahl-kopf">
        <h2 id="gb-l-auswahl" className="ue-h2">Kinder auswählen</h2>
        <button type="button" className="link-button small" onClick={() => setGewaehlt(new Set(kinder.map((k) => k.schluessel)))}>Alle</button>
        <button type="button" className="link-button small" onClick={() => setGewaehlt(new Set())}>Keine</button>
      </div>
      {rechnet && <p className="ue-teil" role="status"><span className="spinner" aria-hidden="true" />Ein Fach rechnet noch. Es können noch Kinder dazukommen.</p>}
      {kinder.length === 0 && !rechnet && <p className="muted">Für diese Klasse liegen noch keine Daten vor.</p>}
      {kinder.some((k) => k.faecher?.length) && <p className="ue-klein">Kinder mit gleichem Namen unterscheiden Sie an den Fächern darunter.</p>}
      <ul className="gb-kinder">
        {kinder.map((k) => (
          <li key={k.schluessel}>
            <label>
              <input type="checkbox" checked={gewaehlt.has(k.schluessel)} onChange={(e) => schalte(k.schluessel, e.target.checked)} />
              <span>{k.name}{k.nurFach ? <small>nur in {fachName(k.nurFach)}</small> : k.faecher?.length ? <small>gleicher Name, in {k.faecher.map(fachName).join(", ")}</small> : null}</span>
            </label>
          </li>
        ))}
      </ul>
      <div className="gb-leiste">
        <button type="button" className="button primary" disabled={n === 0 || zuVieleKinder(n)} aria-describedby="gb-grund gb-protokoll" onClick={vorbereiten}>{vorbereitenText(n)}</button>
        <div>
          <p id="gb-grund" role="status">{n === 0 ? "Wählen Sie mindestens ein Kind." : zuVieleKinder(n) ? `Höchstens ${BOGEN_MAX_KINDER} Bögen auf einmal.` : ""}</p>
          <p className="ue-klein" id="gb-protokoll">Beim Öffnen wird für jedes gewählte Kind ein Eintrag im Zugriffsprotokoll gespeichert.</p>
        </div>
      </div>
    </section>
  );
}

/** Die Klassenansicht liefert die Liste; sie bleibt geladen, auch wenn gerade die Bögen zu sehen sind (`sichtbar`), und zählt so nur einmal */
function AuswahlLaden({ gruppenKey, sichtbar, gewaehlt, setGewaehlt, vorbereiten, setKlasse }: { gruppenKey: string; sichtbar: boolean; gewaehlt: ReadonlySet<string>; setGewaehlt: (g: ReadonlySet<string>) => void; vorbereiten: (kinder: readonly WahlKind[]) => void; setKlasse: (name: string) => void }) {
  const { api } = useUebersichtQuelle();
  const { daten, fehler, rechnet, gedrosselt, neuLaden } = useAnsicht<KlasseGesamt>((nachfrage, signal) => api.klasse(gruppenKey, nachfrage, signal), (k) => k.faecher, `bogen-klasse:${gruppenKey}`);
  useEffect(() => { if (daten) setKlasse(klassenAnzeige(daten.name, daten.jahrgang)); }, [daten, setKlasse]);
  const kinder = useMemo(() => (daten ? wahlListe(daten) : []), [daten]);
  if (!sichtbar) return null;
  if (fehler) return <Fehler art={fehler} seite="bogen" nochmal={neuLaden} />;
  if (!daten) return gedrosselt ? <ErrorBox message={fehlerText("gedrosselt")} /> : <Laden />;
  return (
    <>
      <AusfallHinweis faecher={daten.faecher.filter((f) => f.status === "nicht-erreichbar").map((f) => f.fach)} folge={(n) => `Kinder, die es nur in ${n} gibt, fehlen in der Liste.`} />
      <BogenAuswahl kinder={kinder} gewaehlt={gewaehlt} setGewaehlt={setGewaehlt} rechnet={rechnet} vorbereiten={() => vorbereiten(kinder.filter((k) => gewaehlt.has(k.schluessel)))} />
    </>
  );
}

// --- Schritt 2 ---------------------------------------------------------------------------------------------------------------------------

export interface BogenStand { aenderungen: Aenderungen; bloecke: BlockWahl; datum: string }

/** Datum des Gesprächs für alle Bögen; ob es stimmt, steht erst nach dem Verlassen des Feldes da */
function DatumFeld({ wert, aendern }: { wert: string; aendern: (t: string) => void }) {
  const id = useId();
  const [verlassen, setVerlassen] = useState(false);
  const falsch = verlassen && wert.trim() !== "" && liesDatum(wert) === "";
  return (
    <div className="gb-datum">
      <label htmlFor={id}>Datum des Gesprächs</label>
      <input
        id={id} type="text" inputMode="numeric" autoComplete="off" placeholder="TT.MM.JJJJ" maxLength={12} value={wert} aria-invalid={falsch || undefined} aria-describedby={falsch ? `${id}-f` : undefined}
        onFocus={() => setVerlassen(false)} onChange={(e) => aendern(e.target.value)} onBlur={() => { setVerlassen(true); aendern(liesDatum(wert) || wert); }}
      />
      {falsch && <small id={`${id}-f`} role="alert">Bitte als TT.MM.JJJJ eingeben, sonst bleibt die Zeile auf dem Bogen leer.</small>}
    </div>
  );
}

/** Bögen ansehen, anpassen, drucken (ohne Laden, für Render-Tests exportiert) */
export function BogenBearbeiten({ antwort, namen, stand, setStand, rechnet = false, nochmal, druckZaehlen }: {
  antwort: GespraechsbogenAntwort;
  /** Namen aus der Klassenliste, falls ein Bogen gerade keinen liefert */
  namen: ReadonlyMap<string, string>;
  stand: BogenStand;
  setStand: (aendern: (alt: BogenStand) => BogenStand) => void;
  /** Es wird noch nachgefragt; meldet ein Fach „wird gerechnet“ und ist `rechnet` falsch, hat die Oberfläche aufgegeben */
  rechnet?: boolean;
  nochmal: () => void;
  druckZaehlen: () => void;
}) {
  const { boegen } = antwort;
  const { verwaltung } = useUebersichtQuelle();
  const { aenderungen, bloecke, datum } = stand;
  const [stelle, setStelle] = useState(0);
  const [rueckfrage, setRueckfrage] = useState(false);
  const [alle, setAlle] = useState(false);
  const i = Math.min(stelle, boegen.length - 1);
  const bogen = boegen[i]!;
  const name = (b: typeof bogen) => b.name ?? namen.get(b.schluessel) ?? null;
  const gleicherName = (b: typeof bogen) => name(b) !== null && boegen.some((x) => x !== b && !x.nurFach && name(x) === name(b));
  const klasse = klassenAnzeige(antwort.klasse.name, antwort.klasse.jahrgang);
  const sperre = druckSperre(antwort);
  const aendere = (neu: (a: Aenderungen) => Aenderungen) => setStand((s) => ({ ...s, aenderungen: neu(s.aenderungen) }));
  const geaendert = istGeaendert(aenderungen, bogen.schluessel, bogen);

  // Der Name der PDF-Datei kommt aus dem Dokumenttitel: während des Druckens ohne Kindernamen
  const setzeTitel = useDruckTitel(druckTitel(klasse), () => setAlle(false));
  const drucke = (alleBoegen: boolean) => {
    flushSync(() => setAlle(alleBoegen));
    druckZaehlen();
    setzeTitel();
    window.print();
  };

  const blatt = (b: typeof bogen, bearbeiten: boolean) => (
    <BogenBlatt
      key={b.schluessel} antwort={antwort} bogen={b} name={name(b)} datum={datum} bloecke={bloecke} aenderung={aenderungVon(aenderungen, b.schluessel)}
      bearbeiten={bearbeiten ? {
        thema: (block, fach, n, text) => aendere((a) => aendereThema(a, b, block, fach, n, text)),
        entfernen: (block, fach, n) => aendere((a) => entferneThema(a, b, block, fach, n)),
        ergaenzen: (block, fach) => aendere((a) => ergaenzeThema(a, b, block, fach)),
        text: (feld, text) => aendere((a) => setzeText(a, b.schluessel, feld, text)),
      } : undefined}
    />
  );
  return (
    <>
      <div className="gb-schirm gb-arbeit">
        <BlattHinweis
          sichern="Ihre Änderungen sind weg, sobald Sie die Seite verlassen. Drucken Sie die Bögen vorher oder sichern Sie sie beim Drucken als PDF."
          protokolliert="Protokolliert wird nur, dass Sie den Bogen dieses Kindes geöffnet oder Bögen der Klasse gedruckt haben, nicht Ihr Text."
        />
        <AusfallHinweis faecher={antwort.faecher.filter((f) => f.status === "nicht-erreichbar").map((f) => f.fach)} folge={(n) => `Öffnen Sie die Seite später erneut oder drucken Sie ohne ${n}. Auf dem Bogen steht ein Satz dazu.`} />
        {sperre && (
          <p className="ue-teil" role="status" id="gb-sperre">
            {rechnet && <span className="spinner" aria-hidden="true" />}{sperre}
            {!rechnet && <button type="button" className="link-button small" onClick={nochmal}>Erneut versuchen</button>}
          </p>
        )}
        {bogen.nurFach && (
          <div className="notice gb-nur-fach" role="note">
            <Unlink size={20} aria-hidden="true" />
            <p><strong>Nur Zahlen aus {fachName(bogen.nurFach)}.</strong> {NUR_FACH_GRUND} {verwaltung?.konten ? <a href={verwaltung.konten}>Konten verbinden</a> : "Bitte der Administration melden."}</p>
          </div>
        )}
        <section className="gb-einstellungen" aria-labelledby="gb-l-alle">
          <h2 id="gb-l-alle" className="ue-h2">{boegen.length > 1 ? `Einstellungen für alle ${boegen.length} Bögen` : "Einstellungen"}</h2>
          <DatumFeld wert={datum} aendern={(wert) => setStand((s) => ({ ...s, datum: wert }))} />
          <fieldset>
            <legend>{boegen.length > 1 ? "Auf allen Bögen zeigen" : "Auf dem Bogen zeigen"}</legend>
            {BOGEN_BLOECKE.map((b) => <label key={b.id}><input type="checkbox" checked={bloecke[b.id]} onChange={(e) => { const an = e.target.checked; setStand((s) => ({ ...s, bloecke: schalteBlock(s.bloecke, b.id, an) })); }} /> {b.label}</label>)}
            <small>Was hier abgewählt ist, erscheint nicht im Druck.</small>
          </fieldset>
        </section>
        <div className="gb-druckknoepfe">
          <button type="button" className={"button " + (boegen.length > 1 ? "secondary" : "primary")} disabled={!!sperre} aria-describedby={sperre ? "gb-sperre" : undefined} onClick={() => drucke(false)}><Printer size={18} aria-hidden="true" /> Diesen Bogen drucken</button>
          {boegen.length > 1 && <button type="button" className="button primary" disabled={!!sperre} aria-describedby={sperre ? "gb-sperre" : undefined} onClick={() => drucke(true)}><Printer size={18} aria-hidden="true" /> Alle {boegen.length} Bögen drucken</button>}
          {boegen.length > 1 && <small>„Alle {boegen.length} Bögen drucken“ enthält Ihre Änderungen an allen Bögen. Jedes Kind beginnt auf einer neuen Seite.</small>}
        </div>
        <div className={"gb-spalten" + (boegen.length > 1 ? "" : " gb-eins")}>
          {boegen.length > 1 && (
            <nav className="gb-liste" aria-label="Bögen">
              <ol>
                {boegen.map((b, n) => (
                  <li key={b.schluessel}>
                    <button type="button" aria-current={n === i ? "true" : undefined} onClick={() => setStelle(n)}>
                      <span>{name(b) ?? "Ohne Namen"}</span>
                      {b.nurFach ? <small>nur in {fachName(b.nurFach)}</small> : gleicherName(b) && b.faecher.length > 0 && <small>gleicher Name, in {b.faecher.map((f) => fachName(f.fach)).join(", ")}</small>}
                      {istGeaendert(aenderungen, b.schluessel, b) && <small className="gb-bearbeitet">bearbeitet</small>}
                    </button>
                  </li>
                ))}
              </ol>
            </nav>
          )}
          <div className="gb-mitte">
            <div className="gb-blaettern">
              {boegen.length > 1 && <>
                <button type="button" className="button small secondary gb-schritt" disabled={i === 0} onClick={() => setStelle(i - 1)}><ChevronLeft size={18} aria-hidden="true" /> Zurück</button>
                <span role="status">Bogen {i + 1} von {boegen.length}<span className="sr-only">: {name(bogen) ?? "ohne Namen"}</span>{geaendert && <small className="gb-bearbeitet">bearbeitet</small>}</span>
                <button type="button" className="button small secondary gb-schritt" disabled={i === boegen.length - 1} onClick={() => setStelle(i + 1)}>Weiter <ChevronRight size={18} aria-hidden="true" /></button>
              </>}
              <button type="button" className="link-button small gb-wieder" disabled={!geaendert} onClick={() => setRueckfrage(true)}><RotateCcw size={16} aria-hidden="true" /> Vorschlag wiederherstellen</button>
            </div>
            <FelderHinweis />
            {blatt(bogen, true)}
          </div>
        </div>
        {rueckfrage && (
          <ConfirmDialog
            title="Vorschlag wiederherstellen?" text="Geänderte Themen, Bemerkung und Vereinbarungen dieses Bogens gehen verloren. Die anderen Bögen bleiben, wie sie sind."
            confirmLabel="Wiederherstellen" safeDefault onCancel={() => setRueckfrage(false)}
            onConfirm={() => { setRueckfrage(false); aendere((a) => stelleWiederHer(a, bogen.schluessel)); }}
          />
        )}
      </div>
      {/* Nur im Druck: dieselben Bögen als Text. Auch Strg+P druckt den aktuellen Bogen, aber nie, solange Zahlen fehlen. */}
      <div className="gb-druck" aria-hidden="true">{sperre ? <p>{sperre}</p> : (alle ? boegen : [bogen]).map((b) => blatt(b, false))}</div>
    </>
  );
}

function BoegenLaden({ gruppenKey, kinder, sichtbar, namen, stand, setStand, setAntwort }: { gruppenKey: string; kinder: readonly string[]; sichtbar: boolean; namen: ReadonlyMap<string, string>; stand: BogenStand; setStand: (aendern: (alt: BogenStand) => BogenStand) => void; setAntwort: (a: GespraechsbogenAntwort) => void }) {
  const { api } = useUebersichtQuelle();
  const { daten, fehler, rechnet, gedrosselt, neuLaden } = useAnsicht<GespraechsbogenAntwort>((nachfrage, signal) => api.bogen(gruppenKey, kinder, nachfrage, signal), (a) => a.faecher, `bogen:${gruppenKey}:${kinder.join(" ")}`);
  useEffect(() => { if (daten) setAntwort(daten); }, [daten, setAntwort]);
  if (!sichtbar) return null;
  // Ist das Recht weg, verschwinden auch schon geladene Zahlen; bei einem Ausfall während des Nachfragens bleiben die Bögen und Texte stehen
  const ohneRecht = fehler === "anmeldung" || fehler === "keine-berechtigung" || fehler === "nicht-gefunden";
  if (fehler && (ohneRecht || !daten)) return <Fehler art={fehler} seite="bogen" nochmal={neuLaden} />;
  if (!daten) return gedrosselt ? <ErrorBox message={fehlerText("gedrosselt")} /> : <Laden text="Die Bögen werden vorbereitet …" />;
  return (
    <>
      {fehler && <div className="gb-schirm"><Fehler art={fehler} seite="bogen" nochmal={neuLaden} /></div>}
      <BogenBearbeiten antwort={daten} namen={namen} stand={stand} setStand={setStand} rechnet={rechnet} nochmal={neuLaden} druckZaehlen={() => void api.druck({ gegenstand: "klasse", gruppenKey })} />
    </>
  );
}

export function BogenSeite({ gruppenKey, schluessel }: { gruppenKey: string; schluessel: string | null }) {
  const quelle = useUebersichtQuelle();
  const [gewaehlt, setGewaehlt] = useState<ReadonlySet<string>>(() => new Set(schluessel ? [schluessel] : []));
  /** Kinder, deren Bögen geladen sind; mit einem Kind in der Adresse sofort */
  const [geladen, setGeladen] = useState<readonly string[] | null>(schluessel ? [schluessel] : null);
  const [schritt, setSchritt] = useState<"auswahl" | "boegen">(schluessel ? "boegen" : "auswahl");
  /** Die Klassenansicht wird erst geladen, wenn die Auswahl das erste Mal zu sehen ist */
  const [auswahlOffen, setAuswahlOffen] = useState(!schluessel);
  const [namen, setNamen] = useState<ReadonlyMap<string, string>>(new Map());
  const [klasse, setKlasse] = useState(() => klassenNamen.get(gruppenKey) ?? "Klasse");
  const [stand, setStand] = useState<BogenStand>(() => ({ aenderungen: {}, bloecke: anfangsBloecke(), datum: "" }));
  const [antwort, setAntwort] = useState<GespraechsbogenAntwort | null>(null);
  useEffect(() => { if (antwort) setKlasse(klassenAnzeige(antwort.klasse.name, antwort.klasse.jahrgang)); }, [antwort]);
  const schutz = useVerlassenSchutz(etwasGeaendert(stand.aenderungen, antwort?.boegen ?? []), "Die geänderten Texte der Gesprächsbögen sind nirgends gespeichert und gehen verloren.");
  const vorbereiten = (kinder: readonly WahlKind[]) => {
    setNamen(new Map(kinder.map((k) => [k.schluessel, k.name])));
    const neu = kinder.map((k) => k.schluessel);
    // dieselbe Auswahl lädt nicht noch einmal (sonst stünde jeder Bogen zweimal im Protokoll)
    setGeladen((alt) => (alt && alt.length === neu.length && neu.every((k) => alt.includes(k)) ? alt : neu));
    setSchritt("boegen");
  };
  return (
    <Seite klasse="gb-seite">
      <div className="gb-schirm">
        <PageHead
          crumbs={[...uebersichtKrumen(quelle), { label: klasse, href: quelle.href.klasse(gruppenKey) }]}
          title="Gesprächsbögen"
          meta={schritt === "auswahl" ? "Für den Elternsprechtag: ein Bogen je Kind über alle Fächer. Die Zahlen sind keine Note. Erst auswählen, dann anpassen und drucken." : "Die Zahlen sind keine Note und lassen sich nicht ändern. Themen, Bemerkung und Vereinbarungen können Sie anpassen."}
          actions={schritt === "boegen" ? <button type="button" className="button secondary" onClick={() => { setAuswahlOffen(true); setSchritt("auswahl"); }}>Andere Kinder wählen</button> : undefined}
        />
        {/* bei den Bögen sagt es der Kasten (BlattHinweis) */}
        {schritt === "auswahl" && <Datenschutzzeile />}
      </div>
      {auswahlOffen && <AuswahlLaden gruppenKey={gruppenKey} sichtbar={schritt === "auswahl"} gewaehlt={gewaehlt} setGewaehlt={setGewaehlt} vorbereiten={vorbereiten} setKlasse={setKlasse} />}
      {geladen && <BoegenLaden key={geladen.join(" ")} gruppenKey={gruppenKey} kinder={geladen} sichtbar={schritt === "boegen"} namen={namen} stand={stand} setStand={setStand} setAntwort={setAntwort} />}
      {schutz}
    </Seite>
  );
}
