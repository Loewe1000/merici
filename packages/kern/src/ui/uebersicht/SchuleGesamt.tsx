// „Schulübersicht“ über alle Fächer (Paket 12, Plan 8.3 C): Standardansicht „Diese Woche gegen letzte Schulwoche“ und Verlauf, der Rest hinter „Weitere Auswertungen“.
// Nur Zahlen, nie Namen von Kindern oder Lehrkräften, nie ein Rang. Das Recht `schulzahlen` sieht Wochenvergleich, Verlauf (aktive Kinder je Woche und Fach), Reichweite und Jahrgangszeilen;
// Plattform-Admins zusätzlich die Tabelle „Fächer im Einsatz“ (Kinder, aktiv, aktive Wochen, Veränderung, Hausaufgaben, Zuweisungen), Heatmap, Klassen, V3, V4 und Lehrkräfte-Zahlen. Aufgaben verschiedener Fächer
// werden nie addiert. Stufe 2 (Hausaufgaben, Zuweisungen) rechnet länger und erscheint nach. Gedruckt wird ein PDF vom Server (pdfDruck.tsx).
// Kennzahlen stehen als Tabelle oder Kachel mit der Zahl vorn, nie als Satz mit mehreren Zahlen. Tabellen liegen in einer waagerecht scrollbaren Hülle.
import { useState } from "react";
import { ChevronDown, ChevronRight, Printer } from "lucide-react";
import { fachName } from "../../shared/konto-types";
import type { SchuleGesamt } from "../../shared/kennzahlen";
import { uebersichtKrumen, useUebersichtQuelle } from "../quellen";
import { ErrorBox } from "../common";
import { PageHead } from "../layout";
import { PDF_WIRD_ERSTELLT, usePdfDruck } from "../pdfDruck";
import { Heatmap, Spanne, WochenDiagramm, WochenLegende } from "./charts";
import { Abschnitt, useAusgeblendeteAbschnitte } from "./Abschnitt";
import { REICHWEITE_ZEILEN, SCHULE_SAETZE, einFachKachel, einmalSatz, faecherDerKlassen, reichweiteKopf, rekordText, schuleVerlauf, v1Kacheln, vergleichSatz } from "./schule-logik";
import { Anmeldehinweis } from "./Anmeldehinweis";
import { ExportKnoepfe } from "./ExportKnoepfe";
import { Datenschutzzeile, Laden, Seite } from "./Seite";
import { AusfallHinweis } from "../verwaltung/Ausfall";
import { SCHULE_FUSSZEILE, fehlerText, kalenderwoche, kinderText, klassenAnzeige, prozent, prozentpunkte, schuleFussnote, sortiereKlassen, statusHinweis, unterschiedProzent, unterschiedZahl, zeitraumKurz } from "./text";
import { useAnsicht } from "./useAnsicht";
import "./uebersicht.css";

const Wrap = ({ children, kompakt = false }: { children: React.ReactNode; kompakt?: boolean }) => <div className={"ue-tabelle-wrap" + (kompakt ? " ue-kompakt" : "")}>{children}</div>;
const zelle = (n: number | null) => (n === null ? "weniger als 5" : String(n));
/** Klassen ohne bekannten Namen heißen „Klasse (Jahrgang n)“: Sie sind nicht verlinkt, sondern nur genannt */
const hatNamen = (name: string) => !name.startsWith("Klasse (");

function Veraenderung({ jetzt, vorher }: { jetzt: number; vorher: number | null }) {
  if (vorher === null) return null;
  const d = jetzt - vorher;
  const p = unterschiedProzent(jetzt, vorher);
  return <span className={d > 0 ? "ue-plus" : "ue-minus"}><span aria-hidden="true">{d > 0 ? "▲ " : d < 0 ? "▼ " : "► "}</span>{unterschiedZahl(jetzt, vorher)}{p ? <span className="ue-klein">{" "}({p})</span> : null}<span className="sr-only">{d === 0 ? " (gleich)" : d > 0 ? " (mehr)" : " (weniger)"}</span></span>;
}

export function SchuleGesamtAnsicht() {
  const quelle = useUebersichtQuelle();
  const { api: uebersichtApi, href: uebersichtHref } = quelle;
  const { daten, fehler, rechnet, neuLaden } = useAnsicht<SchuleGesamt>(
    (nachfrage, signal) => uebersichtApi.schule(nachfrage, signal),
    (g) => g.faecher.flatMap((f) => [{ status: f.status }, { status: g.admin ? f.stufe2 : ("ok" as const) }]),
    "schule",
  );
  const [mehr, setMehr] = useState(false);
  const ausgeblendet = useAusgeblendeteAbschnitte();
  const { laeuft: druckLaeuft, drucke, meldung } = usePdfDruck(() => ({ mehr, ausgeblendet }));
  const crumbs = uebersichtKrumen(quelle);
  const titel = "Schulübersicht";
  if (fehler) {
    return (
      <Seite>
        <PageHead crumbs={crumbs} title={titel} />
        {fehler === "anmeldung" ? <Anmeldehinweis /> : <ErrorBox message={fehlerText(fehler)} onRetry={fehler === "nicht-erreichbar" || fehler === "sonst" ? neuLaden : undefined} />}
      </Seite>
    );
  }
  if (!daten) return <Seite><PageHead crumbs={crumbs} title={titel} /><Laden /></Seite>;
  const g = daten;
  const ausgefallen = g.faecher.filter((f) => f.status === "nicht-erreichbar").map((f) => f.fach);
  const probleme = g.faecher.filter((f) => f.status !== "nicht-erreichbar").map((f) => statusHinweis(f.fach, f.status)).filter((t): t is string => !!t && !t.includes("wird noch gerechnet"));
  const stufe2Rechnet = g.admin && g.faecher.some((f) => f.stufe2 === "wird-gerechnet");
  const druck = () => void drucke(uebersichtApi.druckAdresse("schule"));
  const imEinsatz = g.faecher.filter((f) => f.klassenImEinsatz > 0).length;

  const { reihen, laufend, ferien, leer } = schuleVerlauf(g);
  const klassen = g.klassen ? sortiereKlassen(g.klassen) : [];
  const klassenFaecher = faecherDerKlassen(klassen);
  const kinderJeFach = new Map(g.faecherZeilen.map((f) => [f.fach, f.kinder]));
  const sprung = [
    g.reichweite && ["s-reichweite", "Wie viele Fächer nutzt ein Kind?"], g.jahrgaenge.length > 0 && ["s-jahrgaenge", "Wie aktiv sind die Jahrgänge?"], g.faecherZeilen.length > 0 && ["s-faecher", "Wie läuft es in den Fächern?"],
    g.v1 && ["s-v1", "Üben die Kinder verteilt?"], g.v3 && (g.v3.genauEinFach !== null || g.v3.klassen) && ["s-v3", "Welches Fach ist das Hauptfach?"], g.v4 && g.v4.length > 0 && ["s-v4", "Klassen im Vergleich innerhalb des Jahrgangs"],
    g.v7 && ["s-v7", "Wann kamen die Fächer dazu?"], g.heatmap && g.heatmap.length > 0 && ["s-heat", "Aktivität nach Jahrgang und Fach"], klassen.length > 0 && ["s-klassen", "Welche Klassen sind ruhig?"], g.rekorde && ["s-rekorde", "Seit Schuljahresbeginn"],
  ].filter((x): x is string[] => !!x);
  return (
    <Seite klasse="ue-schule">
      <PageHead
        crumbs={crumbs}
        title={titel}
        meta={<>{imEinsatz} {imEinsatz === 1 ? "Fach" : "Fächer"} im Einsatz{g.reichweite ? <> · {kinderText(g.reichweite.kinder)} in diesen Klassen</> : null}{g.vorlaeufig ? <> · <span className="badge draft">vorläufig</span></> : null}{rechnet ? <> · <span className="ue-rechnet" role="status"><span className="spinner" aria-hidden="true" />Zahlen werden noch gerechnet</span></> : null}</>}
        actions={<>
          <ExportKnoepfe adresse={uebersichtApi.exportAdresse.schule} mitPseudo={g.admin} pseudoStandard />
          <button type="button" className="button secondary" disabled={!!druckLaeuft} onClick={druck}><Printer size={18} aria-hidden="true" /> {druckLaeuft ? PDF_WIRD_ERSTELLT : "Drucken"}</button>
        </>}
      />
      {meldung}
      <Datenschutzzeile />
      <AusfallHinweis faecher={ausgefallen} folge={(n) => `Zahlen über mehrere Fächer sind ohne ${n} gerechnet, die übrigen Fächer sind vollständig.`} />
      {probleme.length > 0 && <div className="notice" role="status"><ul className="ue-liste-schlicht">{probleme.map((t) => <li key={t}>{t}</li>)}</ul><p className="muted small-print">Die übrigen Fächer sind gezeigt. Gesamtzahlen sind ohne das fehlende Fach gerechnet.</p></div>}

      {g.woche && (
        <Abschnitt id="s-woche" titel="Diese Woche gegen letzte Schulwoche">
          {g.woche.hinweis && <p className="muted" role="status">{g.woche.hinweis}</p>}
          <p className="ue-klein" style={{ margin: "0 0 8px" }}>
            {vergleichSatz(g.woche, laufend)}
          </p>
          <Wrap kompakt>
            <table className="ue-tabelle">
              <caption className="sr-only">Aktive Kinder diese Woche und in der letzten Schulwoche</caption>
              <thead><tr><th scope="col">Fach</th><th scope="col" className="zahl">diese Woche<small>{zeitraumKurz(g.woche.diese)}</small></th><th scope="col" className="zahl">{g.woche.vorher ? <>letzte Schulwoche<small>{zeitraumKurz(g.woche.vorher)}</small></> : ""}</th><th scope="col" className="zahl">{g.woche.vorher ? "Unterschied" : ""}</th></tr></thead>
              <tbody>
                <tr className="ue-summe"><th scope="row">Insgesamt*</th><td className="zahl">{g.woche.aktiveKinder.diese}{g.reichweite && g.reichweite.kinder >= g.woche.aktiveKinder.diese ? <small className="ue-von"> von {g.reichweite.kinder}</small> : null}</td><td className="zahl">{g.woche.aktiveKinder.vorher ?? ""}</td><td className="zahl"><Veraenderung jetzt={g.woche.aktiveKinder.diese} vorher={g.woche.aktiveKinder.vorher} /></td></tr>
                {g.woche.faecher.map((f) => {
                  const von = kinderJeFach.get(f.fach);
                  return (
                    <tr key={f.fach}><th scope="row">{fachName(f.fach)}</th><td className="zahl">{f.aktiveKinder.diese}{von !== undefined && von >= f.aktiveKinder.diese ? <small className="ue-von"> von {von}</small> : null}</td><td className="zahl">{f.aktiveKinder.vorher ?? ""}</td><td className="zahl"><Veraenderung jetzt={f.aktiveKinder.diese} vorher={f.aktiveKinder.vorher} /></td></tr>
                  );
                })}
                {g.woche.lehrkraefteMitZuweisung && (
                  <>
                    <tr className="ue-zwischenkopf"><th scope="colgroup" colSpan={4}>Lehrkräfte</th></tr>
                    <tr><th scope="row">Mit Zuweisung**</th><td className="zahl">{g.woche.lehrkraefteMitZuweisung.diese}</td><td className="zahl">{g.woche.lehrkraefteMitZuweisung.vorher ?? ""}</td><td className="zahl"><Veraenderung jetzt={g.woche.lehrkraefteMitZuweisung.diese} vorher={g.woche.lehrkraefteMitZuweisung.vorher} /></td></tr>
                  </>
                )}
              </tbody>
            </table>
          </Wrap>
          <p className="ue-klein" style={{ margin: "8px 0 0" }}>{einmalSatz(g.woche)}</p>
          {g.woche.lehrkraefteMitZuweisung && <p className="ue-klein" style={{ margin: "2px 0 0" }}>{SCHULE_SAETZE.lehrkraefte}</p>}
        </Abschnitt>
      )}

      <Abschnitt id="s-verlauf" titel="Verlauf">
        <p className="ue-klein" style={{ margin: "0 0 8px" }}>{SCHULE_SAETZE.verlauf}</p>
        <div className="ue-verlaeufe">
          {reihen.map((r, i) => (
            <div key={r.name} className="ue-verlauf-zeile">
              <span>{r.name}{r.zuletzt !== null && <small>zuletzt <strong className="ue-wert">{r.zuletzt}</strong> {r.zuletzt === 1 ? "Kind" : "Kinder"}</small>}</span>
              <WochenDiagramm punkte={r.punkte} max={r.max} einheit="Kinder" titel={`${r.name}, aktive Kinder je Woche`} hoch={i === 0 ? 72 : 48} laufend={laufend} achse={i === reihen.length - 1} />
            </div>
          ))}
        </div>
        <WochenLegende ferien={ferien} laufend={laufend} leer={leer} />
        <details className="ue-details">
          <summary>Zahlen als Tabelle anzeigen</summary>
          <Wrap>
            <table className="ue-tabelle">
              <thead><tr><th scope="col">Woche</th>{reihen.map((r) => <th key={r.name} scope="col" className="zahl">{r.name}</th>)}</tr></thead>
              <tbody>{reihen[0]!.punkte.map((w, i) => { const leerFerien = w.ferien && w.wert === 0; return <tr key={w.ab}><th scope="row">{kalenderwoche(w.ab)}{leerFerien ? " (Ferien)" : ""}</th>{reihen.map((r) => <td key={r.name} className="zahl">{leerFerien ? "" : r.punkte[i]!.wert}</td>)}</tr>; })}</tbody>
            </table>
          </Wrap>
        </details>
      </Abschnitt>

      <button type="button" className="ue-aufklapper" aria-expanded={mehr} onClick={() => setMehr(!mehr)}>{mehr ? <ChevronDown size={18} aria-hidden="true" /> : <ChevronRight size={18} aria-hidden="true" />}Weitere Auswertungen ({sprung.length})</button>
      {!mehr && sprung.length > 0 && <p className="ue-klein ue-aufklapper-text">Zum Beispiel {[...sprung.filter(([id]) => id === "s-v1" || id === "s-klassen"), ...sprung.filter(([id]) => id !== "s-v1" && id !== "s-klassen")].slice(0, 3).map(([, t]) => `„${t}“`).join(", ")}.</p>}

      {mehr && (
        <>
          {sprung.length > 0 && <nav aria-label="Weitere Auswertungen"><ul className="ue-sprung">{sprung.map(([id, t]) => <li key={id}><a href={`#ue-abschnitt-${id}`} onClick={(e) => { e.preventDefault(); document.getElementById(`ue-abschnitt-${id}`)?.scrollIntoView({ block: "start" }); }}>{t}</a></li>)}</ul></nav>}

          {g.reichweite && (
            <Abschnitt id="s-reichweite" titel="Wie viele Fächer nutzt ein Kind?">
              <p className="ue-klein" style={{ margin: "0 0 8px" }}>{reichweiteKopf(g.reichweite.kinder)}</p>
              <Wrap>
                <table className="ue-tabelle">
                  <thead><tr><th scope="col">Genutzte Fächer</th><th scope="col" className="zahl">Kinder</th><th scope="col" className="zahl">Anteil</th></tr></thead>
                  <tbody>
                    {REICHWEITE_ZEILEN.map((t, i) => {
                      const n = g.reichweite!.nachFaechern[i] ?? null;
                      return <tr key={t}><th scope="row">{t}</th><td className="zahl">{zelle(n)}</td><td className="zahl">{n === null || g.reichweite!.kinder === 0 ? "" : prozent(n / g.reichweite!.kinder)}</td></tr>;
                    })}
                  </tbody>
                </table>
              </Wrap>
            </Abschnitt>
          )}
          {g.vorlaeufig && <p className="ue-klein" role="note">{SCHULE_SAETZE.vorlaeufig}</p>}

          {g.jahrgaenge.length > 0 && (
            <Abschnitt id="s-jahrgaenge" titel="Jahrgänge">
              <Wrap>
                <table className="ue-tabelle">
                  <thead><tr><th scope="col">Jahrgang</th><th scope="col" className="zahl">Kinder</th><th scope="col" className="zahl">Aktiv, 28 Tage</th><th scope="col" className="zahl">Wochen je Kind</th></tr></thead>
                  <tbody>{g.jahrgaenge.map((j) => <tr key={String(j.jahrgang)}><th scope="row">{j.jahrgang === null ? "weitere Jahrgänge" : j.jahrgang}</th><td className="zahl">{j.kinder}</td><td className="zahl">{prozent(j.aktivAnteil)}</td><td className="zahl">{j.aktiveWochenMedian}</td></tr>)}</tbody>
                </table>
              </Wrap>
              <p className="ue-klein" style={{ margin: "8px 0 0" }}>{SCHULE_SAETZE.jahrgaenge}</p>
            </Abschnitt>
          )}

          {g.faecherZeilen.length > 0 && (
            <Abschnitt id="s-faecher" titel="Fächer im Einsatz">
              <Wrap>
                <table className="ue-tabelle">
                  <thead>
                    <tr>
                      <th scope="col">Fach</th><th scope="col" className="zahl">Klassen im Einsatz</th><th scope="col" className="zahl">Kinder</th><th scope="col" className="zahl">Aktiv, 28 Tage</th><th scope="col" className="zahl">Wochen je Kind</th>
                      <th scope="col" className="zahl">Veränderung (Pp.)</th>
                      {g.admin && <><th scope="col" className="zahl">Kinder mit Zuweisung</th><th scope="col" className="zahl">Hausaufgaben pünktlich</th></>}
                    </tr>
                  </thead>
                  <tbody>
                    {g.faecherZeilen.map((f) => (
                      <tr key={f.fach}>
                        <th scope="row">{fachName(f.fach)}</th><td className="zahl">{f.klassenImEinsatz}{" "}von{" "}{f.klassenGesamt}</td><td className="zahl">{f.kinder}</td>
                        <td className="zahl">{f.aktiveKinder}</td><td className="zahl">{f.aktiveWochenMedian}</td>
                        <td className="zahl">{f.veraenderung === null ? "" : prozentpunkte(f.veraenderung)}</td>
                        {g.admin && <><td className="zahl">{f.zuweisungsAnteil === null ? (stufe2Rechnet ? "wird gerechnet" : "") : prozent(f.zuweisungsAnteil)}</td><td className="zahl">{f.hausaufgabenPuenktlich === null ? (stufe2Rechnet ? "wird gerechnet" : "") : prozent(f.hausaufgabenPuenktlich)}</td></>}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Wrap>
              <p className="ue-klein" style={{ margin: "8px 0 0" }}>{SCHULE_SAETZE.faecher}</p>
            </Abschnitt>
          )}

          {g.v1 && (
            <Abschnitt id="s-v1" titel="Verteiltes Üben">
              <ul className="ue-kacheln">
                {v1Kacheln(g.v1).map((z) => <li key={z.label} className="ue-kachel"><span className="ue-zahl">{z.zahl}</span><span className="ue-label">{z.label}</span><span className="ue-klein">{z.klein}</span></li>)}
              </ul>
              <p className="ue-klein" style={{ margin: "8px 0 0" }}>{SCHULE_SAETZE.v1}</p>
            </Abschnitt>
          )}

          {g.v3 && (g.v3.genauEinFach !== null || g.v3.klassen) && (
            <Abschnitt id="s-v3" titel="Hauptfach der Kinder">
              {g.v3.genauEinFach !== null && (
                <ul className="ue-kacheln">
                  {[einFachKachel(g.v3.genauEinFach)].map((z) => <li key={z.label} className="ue-kachel"><span className="ue-zahl">{z.zahl}</span><span className="ue-label">{z.label}</span><span className="ue-klein">{z.klein}</span></li>)}
                </ul>
              )}
              {g.v3.schwerpunkt.length > 0 && (
                <>
                  <p className="ue-klein" style={{ margin: "8px 0 4px" }}>{SCHULE_SAETZE.hauptfach}</p>
                  <Wrap>
                    <table className="ue-tabelle">
                      <thead><tr><th scope="col">Hauptfach</th><th scope="col" className="zahl">Kinder</th></tr></thead>
                      <tbody>{g.v3.schwerpunkt.map((s) => <tr key={s.fach}><th scope="row">{fachName(s.fach)}</th><td className="zahl">{zelle(s.kinder)}</td></tr>)}</tbody>
                    </table>
                  </Wrap>
                </>
              )}
              {g.v3.klassen && g.v3.klassen.length > 0 && (
                <Wrap>
                  <table className="ue-tabelle">
                    <caption className="ue-klein">{SCHULE_SAETZE.v3Klassen}</caption>
                    <thead><tr><th scope="col">Klasse</th><th scope="col" className="zahl">Kinder</th>{faecherDerKlassen(g.v3.klassen).map((f) => <th key={f} scope="col" className="zahl">{fachName(f)}</th>)}<th scope="col" className="zahl">nur ein Fach</th></tr></thead>
                    <tbody>{sortiereKlassen(g.v3.klassen).map((k) => (
                      <tr key={k.gruppenKey}><th scope="row">{klassenAnzeige(k.name, k.jahrgang)}</th><td className="zahl">{k.kinder}</td>{faecherDerKlassen(g.v3!.klassen!).map((f) => { const z = k.faecher.find((x) => x.fach === f); return <td key={f} className="zahl">{z ? prozent(z.aktivAnteil) : ""}</td>; })}<td className="zahl">{prozent(k.genauEinFach)}</td></tr>
                    ))}</tbody>
                  </table>
                </Wrap>
              )}
            </Abschnitt>
          )}

          {g.v4 && g.v4.length > 0 && (
            <Abschnitt id="s-v4" titel="Klassen im Jahrgang">
              <p className="ue-klein" style={{ margin: "0 0 8px" }}>{SCHULE_SAETZE.v4}</p>
              <ul className="ue-verlaeufe" style={{ listStyle: "none", margin: 0, padding: 0 }}>
                {g.v4.map((j) => (
                  <li key={String(j.jahrgang)} className="ue-verlauf-zeile">
                    <span>Jahrgang {j.jahrgang}</span>
                    <span>
                      <Spanne jahrgang={j} />
                      <span className="ue-klein ue-zusatz" style={{ marginTop: 4 }}>Mittlerer Wert im Jahrgang: {j.median} Wochen</span>
                      <span className="ue-zusatz" style={{ marginTop: 4 }}>{j.klassen.map((k) => <span key={k.name} className="ue-plakette" style={{ marginLeft: 0 }}>{klassenAnzeige(k.name, j.jahrgang)}: {k.median}</span>)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </Abschnitt>
          )}

          {g.v7 && (
            <Abschnitt id="s-v7" titel="Einführung der Fächer">
              <p className="ue-klein" style={{ margin: "0 0 8px" }}>{SCHULE_SAETZE.v7}</p>
              <Wrap>
                <table className="ue-tabelle">
                  <thead><tr><th scope="col">Monat</th>{g.v7.faecher.map((f) => <th scope="col" className="zahl" key={f.fach}>{fachName(f.fach)}</th>)}</tr></thead>
                  <tbody>{g.v7.monate.map((m, i) => <tr key={m}><th scope="row">{m}</th>{g.v7!.faecher.map((f) => <td className="zahl" key={f.fach}>{f.aktiveKinder[i] ?? 0}</td>)}</tr>)}</tbody>
                </table>
              </Wrap>
              {g.v7.lehrkraefteMitZuweisung !== null && <p className="ue-klein" style={{ margin: "8px 0 0" }}>Lehrkräfte mit mindestens einer Zuweisung im Schuljahr: {g.v7.lehrkraefteMitZuweisung}.</p>}
            </Abschnitt>
          )}

          {g.heatmap && g.heatmap.length > 0 && <Abschnitt id="s-heat" titel="Jahrgang mal Fach"><Heatmap zellen={g.heatmap} /></Abschnitt>}

          {klassen.length > 0 && (
            <Abschnitt id="s-klassen" titel="Klassen">
              <p className="ue-klein" style={{ margin: "0 0 8px" }}>{SCHULE_SAETZE.klassen}</p>
              <Wrap>
                <table className="ue-tabelle">
                  <thead><tr><th scope="col">Klasse</th><th scope="col" className="zahl">Kinder</th>{klassenFaecher.map((f) => <th key={f} scope="col">{fachName(f)}</th>)}<th scope="col">Hinweis</th></tr></thead>
                  <tbody>
                    {klassen.map((k) => (
                      <tr key={k.gruppenKey}>
                        <th scope="row">{hatNamen(k.name) ? <a href={uebersichtHref.klasse(k.gruppenKey)}>{klassenAnzeige(k.name, k.jahrgang)}</a> : klassenAnzeige(k.name, k.jahrgang)}</th>
                        <td className="zahl">{k.kinder}</td>
                        {klassenFaecher.map((f) => {
                          const z = k.faecher.find((x) => x.fach === f);
                          return <td key={f}>{z ? <><span className="ue-nb">{z.aktiveKinder}{" "}Kinder aktiv</span><span className="ue-klein ue-zusatz ue-nb">{z.aktiveWochenJeKind}{" "}Wochen je Kind</span></> : ""}</td>;
                        })}
                        <td>{k.ruhig ? <span className="ue-ruhig-etikett">zurzeit ruhig</span> : ""}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Wrap>
            </Abschnitt>
          )}

          {g.rekorde && (
            <Abschnitt id="s-rekorde" titel="Seit Schuljahresbeginn">
              <p style={{ margin: "0 0 8px" }}>{kinderText(g.rekorde.kinder)} waren aktiv. Aufgaben und Runden je Fach, nie addiert:</p>
              <ul className="ue-liste-schlicht">
                {g.rekorde.faecher.map((f) => (
                  <li key={f.fach}>{rekordText(f)}</li>
                ))}
              </ul>
            </Abschnitt>
          )}
          <button type="button" className="ue-aufklapper" onClick={() => { setMehr(false); window.scrollTo({ top: 0 }); }}><ChevronDown size={18} aria-hidden="true" />Weitere Auswertungen schließen</button>
        </>
      )}

      <footer className="ue-fuss">
        <p>{SCHULE_FUSSZEILE}</p>
        <p>{schuleFussnote(g)}</p>
      </footer>
    </Seite>
  );
}
