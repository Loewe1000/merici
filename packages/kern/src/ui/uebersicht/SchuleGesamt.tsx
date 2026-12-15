// „Schulübersicht“ über alle Fächer (Paket 12, Plan 8.3 C): Standardansicht „Diese Woche gegen letzte Schulwoche“ und Verlauf, der Rest hinter „Weitere Auswertungen“.
// Nur Zahlen, nie Namen von Kindern oder Lehrkräften, nie ein Rang. Das Recht `schulzahlen` sieht Wochenvergleich, Verlauf (aktive Kinder je Woche und Fach), Reichweite und Jahrgangszeilen;
// Plattform-Admins zusätzlich die Tabelle „Fächer im Einsatz“ (Kinder, aktiv, aktive Wochen, Veränderung, Hausaufgaben, Zuweisungen), Heatmap, Klassen, V3, V4 und Lehrkräfte-Zahlen. Aufgaben verschiedener Fächer
// werden nie addiert. Stufe 2 (Hausaufgaben, Zuweisungen) rechnet länger und erscheint nach. Druck über den Knopf zählt im Zugriffsprotokoll.
// Kennzahlen stehen als Tabelle oder Kachel mit der Zahl vorn, nie als Satz mit mehreren Zahlen. Tabellen liegen in einer waagerecht scrollbaren Hülle.
import { useState } from "react";
import { ChevronDown, ChevronRight, Printer } from "lucide-react";
import { fachName } from "../../shared/konto-types";
import type { SchuleGesamt } from "../../shared/kennzahlen";
import { uebersichtKrumen, useUebersichtQuelle } from "../quellen";
import { ErrorBox } from "../common";
import { PageHead } from "../layout";
import { Heatmap, Spanne, WochenDiagramm, WochenLegende } from "./charts";
import { Abschnitt } from "./Abschnitt";
import { Anmeldehinweis } from "./Anmeldehinweis";
import { ExportKnoepfe } from "./ExportKnoepfe";
import { Datenschutzzeile, Laden, Seite } from "./Seite";
import { AusfallHinweis } from "../verwaltung/Ausfall";
import { SCHULE_FUSSZEILE, standText, fehlerText, kalenderwoche, kinderText, klassenAnzeige, prozent, prozentpunkte, schuleFussnote, sortiereKlassen, statusHinweis, unterschiedProzent, unterschiedZahl, wochentageKurz, zeitraumKurz } from "./text";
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
  const druck = () => { void uebersichtApi.druck({ gegenstand: "schule" }); window.print(); };
  const imEinsatz = g.faecher.filter((f) => f.klassenImEinsatz > 0).length;

  // Verlauf: Wochen vor der ersten Aktivität werden nicht gezeichnet (es bleiben mindestens 4 Wochen). „Alle Fächer“ hat eine eigene Skala, die Fächer teilen
  // eine, damit sie untereinander vergleichbar sind; jede Reihe nennt den Wert der letzten vollen Woche als Zahl.
  const erste = g.verlauf.gesamt.findIndex((n) => n > 0);
  const ab = Math.max(0, Math.min(erste < 0 ? 0 : erste, g.verlauf.wochen.length - 4));
  const wochen = g.verlauf.wochen.slice(ab);
  const reihe = (werte: readonly number[]) => wochen.map((w, i) => ({ ab: w.ab, wert: werte[ab + i] ?? 0, ferien: w.ferien }));
  const laufend = !!g.woche && wochen.length > 0 && wochen[wochen.length - 1]!.ab === g.woche.diese.von;
  const maxVon = (werte: readonly number[]) => Math.max(1, ...werte.slice(ab));
  const maxFaecher = Math.max(1, ...g.verlauf.faecher.map((f) => maxVon(f.aktiveKinder)));
  const letzterWert = (werte: readonly number[]) => {
    for (let i = wochen.length - 1 - (laufend ? 1 : 0); i >= 0; i--) if (!wochen[i]!.ferien || (werte[ab + i] ?? 0) > 0) return werte[ab + i] ?? 0;
    return null;
  };
  const reihen = [
    { name: "Alle Fächer", werte: g.verlauf.gesamt, hoch: 72, max: maxVon(g.verlauf.gesamt) },
    ...g.verlauf.faecher.map((f) => ({ name: fachName(f.fach), werte: f.aktiveKinder, hoch: 48, max: maxFaecher })),
  ];
  const summeFaecher = g.woche ? g.woche.faecher.reduce((n, f) => n + f.aktiveKinder.diese, 0) : 0;
  const klassen = g.klassen ? sortiereKlassen(g.klassen) : [];
  const klassenFaecher = [...new Set(klassen.flatMap((k) => k.faecher.map((f) => f.fach)))].sort();
  const kinderJeFach = new Map(g.faecherZeilen.map((f) => [f.fach, f.kinder]));
  const ferienSchraffur = wochen.some((w, i) => w.ferien && (g.verlauf.gesamt[ab + i] ?? 0) === 0);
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
          <button type="button" className="button secondary no-print" onClick={druck}><Printer size={18} aria-hidden="true" /> Drucken</button>
        </>}
      />
      <p className="ue-nur-druck-inline ue-druck-stand">{quelle.verwaltung ? "Merici Verwaltung, " : ""}{standText(g.stand)}</p>
      <Datenschutzzeile />
      <AusfallHinweis faecher={ausgefallen} folge={(n) => `Zahlen über mehrere Fächer sind ohne ${n} gerechnet, die übrigen Fächer sind vollständig.`} />
      {probleme.length > 0 && <div className="notice" role="status"><ul className="ue-liste-schlicht">{probleme.map((t) => <li key={t}>{t}</li>)}</ul><p className="muted small-print">Die übrigen Fächer sind gezeigt. Gesamtzahlen sind ohne das fehlende Fach gerechnet.</p></div>}

      {g.woche && (
        <Abschnitt id="s-woche" titel="Diese Woche gegen letzte Schulwoche">
          {g.woche.hinweis && <p className="muted" role="status">{g.woche.hinweis}</p>}
          <p className="ue-klein" style={{ margin: "0 0 8px" }}>
            Aktive Kinder. Verglichen werden die gleichen Wochentage ({wochentageKurz(g.woche.diese)}).{laufend ? " Die Woche läuft noch." : ""}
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
          <p className="ue-klein" style={{ margin: "8px 0 0" }}>* Jedes Kind ist einmal gezählt. Die Fächer ergeben zusammen {summeFaecher}, weil Kinder in mehreren Fächern üben.</p>
          {g.woche.lehrkraefteMitZuweisung && <p className="ue-klein" style={{ margin: "2px 0 0" }}>** Lehrkräfte, die für eine Klasse Aufgaben oder Hausaufgaben gestellt haben.</p>}
        </Abschnitt>
      )}

      <Abschnitt id="s-verlauf" titel="Verlauf">
        <p className="ue-klein" style={{ margin: "0 0 8px" }}>Aktive Kinder je Woche seit Schuljahresbeginn. Das sind volle Wochen und deshalb mehr als im Vergleich oben. Die Fächer haben dieselbe Skala, „Alle Fächer“ eine eigene.</p>
        <div className="ue-verlaeufe">
          {reihen.map((r, i) => {
            const zuletzt = letzterWert(r.werte);
            return (
              <div key={r.name} className="ue-verlauf-zeile">
                <span>{r.name}{i === 0 && <small className="ue-nur-druck-inline">eigene Skala, 0 bis {r.max}</small>}{zuletzt !== null && <small>zuletzt <strong className="ue-wert">{zuletzt}</strong> {zuletzt === 1 ? "Kind" : "Kinder"}</small>}</span>
                <WochenDiagramm punkte={reihe(r.werte)} max={r.max} einheit="Kinder" titel={`${r.name}, aktive Kinder je Woche`} hoch={r.hoch} laufend={laufend} achse={i === reihen.length - 1} />
              </div>
            );
          })}
        </div>
        <WochenLegende ferien={ferienSchraffur} laufend={laufend} leer={wochen.some((w, i) => !w.ferien && (g.verlauf.gesamt[ab + i] ?? 0) === 0)} />
        <details className="ue-details no-print">
          <summary>Zahlen als Tabelle anzeigen</summary>
          <Wrap>
            <table className="ue-tabelle">
              <thead><tr><th scope="col">Woche</th>{reihen.map((r) => <th key={r.name} scope="col" className="zahl">{r.name}</th>)}</tr></thead>
              <tbody>{wochen.map((w, i) => { const leerFerien = w.ferien && (g.verlauf.gesamt[ab + i] ?? 0) === 0; return <tr key={w.ab}><th scope="row">{kalenderwoche(w.ab)}{leerFerien ? " (Ferien)" : ""}</th>{reihen.map((r) => <td key={r.name} className="zahl">{leerFerien ? "" : r.werte[ab + i] ?? 0}</td>)}</tr>; })}</tbody>
            </table>
          </Wrap>
        </details>
      </Abschnitt>

      <button type="button" className="ue-aufklapper no-print" aria-expanded={mehr} onClick={() => setMehr(!mehr)}>{mehr ? <ChevronDown size={18} aria-hidden="true" /> : <ChevronRight size={18} aria-hidden="true" />}Weitere Auswertungen ({sprung.length})</button>
      {!mehr && sprung.length > 0 && <p className="ue-klein no-print ue-aufklapper-text">Zum Beispiel {[...sprung.filter(([id]) => id === "s-v1" || id === "s-klassen"), ...sprung.filter(([id]) => id !== "s-v1" && id !== "s-klassen")].slice(0, 3).map(([, t]) => `„${t}“`).join(", ")}.</p>}

      {mehr && (
        <>
          {sprung.length > 0 && <nav aria-label="Weitere Auswertungen" className="no-print"><ul className="ue-sprung">{sprung.map(([id, t]) => <li key={id}><a href={`#ue-abschnitt-${id}`} onClick={(e) => { e.preventDefault(); document.getElementById(`ue-abschnitt-${id}`)?.scrollIntoView({ block: "start" }); }}>{t}</a></li>)}</ul></nav>}

          {g.reichweite && (
            <Abschnitt id="s-reichweite" titel="Wie viele Fächer nutzt ein Kind?">
              <p className="ue-klein" style={{ margin: "0 0 8px" }}>{kinderText(g.reichweite.kinder)} in Klassen mit Fächern im Einsatz, gezählt in den letzten 28 Tagen. Ein Wert unter 5 steht als „weniger als 5“.</p>
              <Wrap>
                <table className="ue-tabelle">
                  <thead><tr><th scope="col">Genutzte Fächer</th><th scope="col" className="zahl">Kinder</th><th scope="col" className="zahl">Anteil</th></tr></thead>
                  <tbody>
                    {(["in keinem Fach", "in einem Fach", "in zwei Fächern", "in drei oder mehr Fächern"] as const).map((t, i) => {
                      const n = g.reichweite!.nachFaechern[i] ?? null;
                      return <tr key={t}><th scope="row">{t}</th><td className="zahl">{zelle(n)}</td><td className="zahl">{n === null || g.reichweite!.kinder === 0 ? "" : prozent(n / g.reichweite!.kinder)}</td></tr>;
                    })}
                  </tbody>
                </table>
              </Wrap>
            </Abschnitt>
          )}
          {g.vorlaeufig && <p className="ue-klein" role="note">Reichweite und Fachprofil fehlen, solange weniger als 80 Prozent der Kinder über die Fächer verknüpft sind.</p>}

          {g.jahrgaenge.length > 0 && (
            <Abschnitt id="s-jahrgaenge" titel="Jahrgänge">
              <Wrap>
                <table className="ue-tabelle">
                  <thead><tr><th scope="col">Jahrgang</th><th scope="col" className="zahl">Kinder</th><th scope="col" className="zahl">Aktiv, 28 Tage</th><th scope="col" className="zahl">Wochen je Kind</th></tr></thead>
                  <tbody>{g.jahrgaenge.map((j) => <tr key={String(j.jahrgang)}><th scope="row">{j.jahrgang === null ? "weitere Jahrgänge" : j.jahrgang}</th><td className="zahl">{j.kinder}</td><td className="zahl">{prozent(j.aktivAnteil)}</td><td className="zahl">{j.aktiveWochenMedian}</td></tr>)}</tbody>
                </table>
              </Wrap>
              <p className="ue-klein" style={{ margin: "8px 0 0" }}>„Aktiv, 28 Tage“: Anteil der Kinder, die in den letzten 28 Tagen geübt haben. „Wochen je Kind“: aktive Wochen, mittlerer Wert (Median). Alle Fächer zusammen, jedes Kind einmal gezählt. Gruppen unter 5 Kindern sind zusammengefasst oder fehlen.</p>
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
              <p className="ue-klein" style={{ margin: "8px 0 0" }}>„Veränderung (Pp.)“: Prozentpunkte gegenüber den 4 Wochen davor. „Wochen je Kind“: aktive Wochen, mittlerer Wert (Median). Die Fächer stehen nebeneinander, ohne Reihenfolge nach Menge. Aufgaben verschiedener Fächer werden nie addiert.</p>
            </Abschnitt>
          )}

          {g.v1 && (
            <Abschnitt id="s-v1" titel="Verteiltes Üben">
              <ul className="ue-kacheln">
                <li className="ue-kachel">
                  <span className="ue-zahl">{g.v1.regelmaessig === null ? "offen" : prozent(g.v1.regelmaessig)}</span>
                  <span className="ue-label">der Kinder üben regelmäßig</span>
                  <span className="ue-klein">{g.v1.regelmaessig === null ? "Es gibt noch zu wenige Schulwochen mit Daten. " : ""}Gemeint sind {g.v1.kinder} Kinder in Klassen mit Fächern im Einsatz. Regelmäßig heißt: an mindestens 2 Tagen pro Woche, in mindestens 4 der letzten 6 Schulwochen.</span>
                </li>
                {g.v1.vorFrist !== null && (
                  <li className="ue-kachel">
                    <span className="ue-zahl">{prozent(g.v1.vorFrist)}</span>
                    <span className="ue-label">der Aufgaben kurz vor der Frist</span>
                    <span className="ue-klein">Anteil der Aufgaben dieser Klassen, die in den 2 Tagen vor einer Hausaufgaben-Frist gelöst wurden.</span>
                  </li>
                )}
              </ul>
              <p className="ue-klein" style={{ margin: "8px 0 0" }}>Übungstage ohne Spiele. Gezählt ist der Tag mit dem meisten Üben in einem Fach, ein Tag in zwei Fächern zählt einmal.</p>
            </Abschnitt>
          )}

          {g.v3 && (g.v3.genauEinFach !== null || g.v3.klassen) && (
            <Abschnitt id="s-v3" titel="Hauptfach der Kinder">
              {g.v3.genauEinFach !== null && (
                <ul className="ue-kacheln">
                  <li className="ue-kachel"><span className="ue-zahl">{prozent(g.v3.genauEinFach)}</span><span className="ue-label">der aktiven Kinder nutzen nur ein Fach</span><span className="ue-klein">Aktiv heißt: in den letzten 28 Tagen geübt. Gemeint ist ein einziges Fach in dieser Zeit.</span></li>
                </ul>
              )}
              {g.v3.schwerpunkt.length > 0 && (
                <>
                  <p className="ue-klein" style={{ margin: "8px 0 4px" }}>Hauptfach ist das Fach, in dem ein aktives Kind die meisten Wochen geübt hat. Bei Gleichstand zählt das Kind nicht mit.</p>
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
                    <caption className="ue-klein">Anteil der Kinder je Klasse, die in den letzten 28 Tagen im Fach geübt haben</caption>
                    <thead><tr><th scope="col">Klasse</th><th scope="col" className="zahl">Kinder</th>{[...new Set(g.v3.klassen.flatMap((k) => k.faecher.map((f) => f.fach)))].sort().map((f) => <th key={f} scope="col" className="zahl">{fachName(f)}</th>)}<th scope="col" className="zahl">nur ein Fach</th></tr></thead>
                    <tbody>{sortiereKlassen(g.v3.klassen).map((k) => (
                      <tr key={k.gruppenKey}><th scope="row">{klassenAnzeige(k.name, k.jahrgang)}</th><td className="zahl">{k.kinder}</td>{[...new Set(g.v3!.klassen!.flatMap((x) => x.faecher.map((f) => f.fach)))].sort().map((f) => { const z = k.faecher.find((x) => x.fach === f); return <td key={f} className="zahl">{z ? prozent(z.aktivAnteil) : ""}</td>; })}<td className="zahl">{prozent(k.genauEinFach)}</td></tr>
                    ))}</tbody>
                  </table>
                </Wrap>
              )}
            </Abschnitt>
          )}

          {g.v4 && g.v4.length > 0 && (
            <Abschnitt id="s-v4" titel="Klassen im Jahrgang">
              <p className="ue-klein" style={{ margin: "0 0 8px" }}>Wie viele Wochen hat ein Kind geübt? Der helle Balken zeigt die mittlere Hälfte der Kinder des Jahrgangs, der Strich den mittleren Wert, die Punkte die Klassen. Die Klassen stehen nach Namen geordnet, nicht nach Leistung.</p>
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
              <p className="ue-klein" style={{ margin: "0 0 8px" }}>Aktive Kinder je Monat seit dem ersten Monat mit Aktivität.</p>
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
              <p className="ue-klein" style={{ margin: "0 0 8px" }}>Je Fach: Kinder, die in den letzten 28 Tagen geübt haben, und die aktiven Wochen je Kind. Klassen stehen nach Jahrgang und Name geordnet, Klassen unter 5 Kindern fehlen.</p>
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
                  <li key={f.fach}>{fachName(f.fach)}: {f.aufgaben} Aufgaben in {f.runden} Runden{f.lob > 0 ? `, ${f.lob} Lob-Karten` : ""}{f.hausaufgabenFaellig ? `, ${f.hausaufgabenPuenktlich ?? 0} von ${f.hausaufgabenFaellig} Hausaufgaben pünktlich` : ""}</li>
                ))}
              </ul>
            </Abschnitt>
          )}
          <button type="button" className="ue-aufklapper no-print" onClick={() => { setMehr(false); window.scrollTo({ top: 0 }); }}><ChevronDown size={18} aria-hidden="true" />Weitere Auswertungen schließen</button>
        </>
      )}

      <footer className="ue-fuss">
        <p>{SCHULE_FUSSZEILE}</p>
        <p>{schuleFussnote(g)}</p>
      </footer>
    </Seite>
  );
}
