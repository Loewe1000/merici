// „Schulübersicht“ über alle Fächer (Paket 12, Plan 8.3 C): Standardansicht „Diese Woche gegen letzte Schulwoche“ und Verlauf, der Rest hinter „Mehr“.
// Nur Zahlen, nie Namen von Kindern oder Lehrkräften, nie ein Rang. Das Recht `schulzahlen` sieht Wochenvergleich, Verlauf (aktive Kinder je Woche und Fach), Reichweite und Jahrgangszeilen;
// Plattform-Admins zusätzlich die Tabelle „Fächer im Einsatz“ (Kinder, aktiv, aktive Wochen, Veränderung, Hausaufgaben, Zuweisungen), Heatmap, Klassen, V3, V4 und Lehrkräfte-Zahlen. Aufgaben verschiedener Fächer
// werden nie addiert. Stufe 2 (Hausaufgaben, Zuweisungen) rechnet länger und erscheint nach. Druck über den Knopf zählt im Zugriffsprotokoll.
import { useState } from "react";
import { Printer } from "lucide-react";
import { fachName } from "../../shared/konto-types";
import type { SchuleGesamt } from "../../shared/kennzahlen";
import { uebersichtApi } from "../../uebersicht-api";
import { ErrorBox, Loading } from "../common";
import { PageHead } from "../layout";
import { Heatmap, Spanne, WochenBalken } from "./charts";
import { uebersichtHref } from "./adressen";
import { Abschnitt } from "./Abschnitt";
import { Anmeldehinweis } from "./Anmeldehinweis";
import { ExportKnoepfe } from "./ExportKnoepfe";
import { SCHULE_FUSSZEILE, datumKurz, fehlerText, kinderText, prozent, schuleFussnote, statusHinweis, unterschiedText, zelleText } from "./text";
import { useAnsicht } from "./useAnsicht";
import "./uebersicht.css";

export function SchuleGesamtAnsicht() {
  const { daten, fehler, rechnet, neuLaden } = useAnsicht<SchuleGesamt>(
    (nachfrage, signal) => uebersichtApi.schule(nachfrage, signal),
    (g) => g.faecher.flatMap((f) => [{ status: f.status }, { status: g.admin ? f.stufe2 : ("ok" as const) }]),
    "schule",
  );
  const [mehr, setMehr] = useState(false);
  const crumbs = [{ label: "Alle Fächer", href: uebersichtHref.start() }];
  const titel = "Schulübersicht";
  if (fehler) {
    return (
      <div className="ue-seite">
        <PageHead crumbs={crumbs} title={titel} />
        {fehler === "anmeldung" ? <Anmeldehinweis /> : <ErrorBox message={fehlerText(fehler)} onRetry={fehler === "nicht-erreichbar" || fehler === "sonst" ? neuLaden : undefined} />}
      </div>
    );
  }
  if (!daten) return <div className="ue-seite"><PageHead crumbs={crumbs} title={titel} /><Loading text="Die Fächer werden gefragt …" /></div>;
  const g = daten;
  const probleme = g.faecher.map((f) => statusHinweis(f.fach, f.status)).filter((t): t is string => !!t && !t.includes("wird noch gerechnet"));
  const stufe2Rechnet = g.admin && g.faecher.some((f) => f.stufe2 === "wird-gerechnet");
  const druck = () => { void uebersichtApi.druck({ gegenstand: "schule" }); window.print(); };
  return (
    <div className="ue-seite ue-schule">
      <PageHead
        crumbs={crumbs}
        title={titel}
        meta={<>{g.faecher.filter((f) => f.klassenImEinsatz > 0).length} {g.faecher.filter((f) => f.klassenImEinsatz > 0).length === 1 ? "Fach" : "Fächer"} im Einsatz{g.vorlaeufig ? <>, <span className="badge draft">vorläufig</span></> : null}.</>}
        actions={<button type="button" className="button secondary no-print" onClick={druck}><Printer size={18} aria-hidden="true" /> Drucken</button>}
      />
      <ExportKnoepfe adresse={uebersichtApi.exportAdresse.schule} mitPseudo={g.admin} />
      {rechnet && <p className="ue-teil" role="status">Ein Teil wird noch gerechnet. Die Zahlen kommen gleich dazu.</p>}
      {probleme.length > 0 && <div className="notice" role="status"><ul className="ue-liste-schlicht">{probleme.map((t) => <li key={t}>{t}</li>)}</ul><p className="muted small-print">Die übrigen Fächer sind gezeigt. Gesamtzahlen sind ohne das fehlende Fach gerechnet.</p></div>}

      {g.woche && (
        <Abschnitt id="s-woche" titel="Diese Woche gegen letzte Schulwoche">
          {g.woche.hinweis && <p className="muted" role="status">{g.woche.hinweis}</p>}
          <div className="ue-woche-vergleich" role="table" aria-label="Wochenvergleich">
            <span role="row" style={{ display: "contents" }}>
              <b role="columnheader">Aktive Kinder</b><b role="columnheader">diese Woche</b><b role="columnheader">{g.woche.vorher ? "letzte Schulwoche" : ""}</b><b role="columnheader">{g.woche.vorher ? "Unterschied" : ""}</b>
            </span>
            <span role="row" style={{ display: "contents" }}>
              <span role="cell">alle Fächer, einmal gezählt</span><span role="cell">{g.woche.aktiveKinder.diese}</span>
              <span role="cell">{g.woche.aktiveKinder.vorher ?? ""}</span><span role="cell">{unterschiedText(g.woche.aktiveKinder.diese, g.woche.aktiveKinder.vorher)}</span>
            </span>
            {g.woche.faecher.map((f) => (
              <span role="row" style={{ display: "contents" }} key={f.fach}>
                <span role="cell">{fachName(f.fach)}</span><span role="cell">{f.aktiveKinder.diese}</span>
                <span role="cell">{f.aktiveKinder.vorher ?? ""}</span><span role="cell">{unterschiedText(f.aktiveKinder.diese, f.aktiveKinder.vorher)}</span>
              </span>
            ))}
          </div>
          <p className="muted ue-klein">Gleiche Wochentage, von Montag, {datumKurz(g.woche.diese.von)} bis {datumKurz(g.woche.diese.bis)}{g.woche.vorher ? `, gegen ${datumKurz(g.woche.vorher.von)} bis ${datumKurz(g.woche.vorher.bis)}` : ""}.</p>
          {g.woche.lehrkraefteMitZuweisung && (
            <p className="muted ue-klein">Lehrkräfte mit mindestens einer Zuweisung in dieser Woche: {g.woche.lehrkraefteMitZuweisung.diese}{g.woche.lehrkraefteMitZuweisung.vorher !== null ? `, in der letzten Schulwoche ${g.woche.lehrkraefteMitZuweisung.vorher}` : ""}.</p>
          )}
        </Abschnitt>
      )}

      <Abschnitt id="s-verlauf" titel="Verlauf">
        <p className="muted ue-klein">Aktive Kinder je Woche seit Schuljahresbeginn, mindestens die letzten 12 Wochen. Ferienwochen sind hinterlegt.</p>
        <div className="ue-verlauf-zeile"><span>alle Fächer</span><WochenBalken wochen={g.verlauf.wochen} werte={g.verlauf.gesamt} titel="Aktive Kinder je Woche, alle Fächer einmal gezählt" /></div>
        {g.verlauf.faecher.map((f) => <div key={f.fach} className="ue-verlauf-zeile"><span>{fachName(f.fach)}</span><WochenBalken wochen={g.verlauf.wochen} werte={f.aktiveKinder} titel={`${fachName(f.fach)}, aktive Kinder je Woche`} hoch={30} /></div>)}
      </Abschnitt>

      <button type="button" className="button secondary no-print ue-mehr-knopf" aria-expanded={mehr} onClick={() => setMehr(!mehr)}>{mehr ? "Weniger" : "Mehr"}</button>

      {mehr && (
        <>
          {g.reichweite && (
            <Abschnitt id="s-reichweite" titel="Reichweite">
              <p>{kinderText(g.reichweite.kinder)} in Klassen mit Fächern im Einsatz. In den letzten 28 Tagen waren in keinem Fach {zelleText(g.reichweite.nachFaechern[0] ?? null)} aktiv, in einem Fach {zelleText(g.reichweite.nachFaechern[1] ?? null)}, in zwei Fächern {zelleText(g.reichweite.nachFaechern[2] ?? null)}, in drei oder mehr Fächern {zelleText(g.reichweite.nachFaechern[3] ?? null)}.</p>
            </Abschnitt>
          )}
          {g.vorlaeufig && <p className="muted ue-klein" role="note">Reichweite und Fachprofil fehlen, solange weniger als 80 Prozent der Kinder über die Fächer verknüpft sind.</p>}

          {g.jahrgaenge.length > 0 && (
            <Abschnitt id="s-jahrgaenge" titel="Jahrgänge">
              <table className="ue-tabelle">
                <thead><tr><th scope="col">Jahrgang</th><th scope="col" className="zahl">Kinder</th><th scope="col" className="zahl">aktiv in 28 Tagen</th><th scope="col" className="zahl">aktive Wochen je Kind (Median)</th></tr></thead>
                <tbody>{g.jahrgaenge.map((j) => <tr key={String(j.jahrgang)}><th scope="row">{j.jahrgang === null ? "weitere Jahrgänge" : j.jahrgang}</th><td className="zahl">{j.kinder}</td><td className="zahl">{prozent(j.aktivAnteil)}</td><td className="zahl">{j.aktiveWochenMedian}</td></tr>)}</tbody>
              </table>
              <p className="muted ue-klein">Alle Fächer zusammen, jedes Kind einmal gezählt. Gruppen unter 5 Kindern sind zusammengefasst oder fehlen.</p>
            </Abschnitt>
          )}

          {g.faecherZeilen.length > 0 && (
            <Abschnitt id="s-faecher" titel="Fächer im Einsatz">
              <table className="ue-tabelle">
                <thead>
                  <tr>
                    <th scope="col">Fach</th><th scope="col" className="zahl">Klassen im Einsatz</th><th scope="col" className="zahl">Kinder</th><th scope="col" className="zahl">aktiv in 28 Tagen</th><th scope="col" className="zahl">aktive Wochen je Kind (Median)</th>
                    <th scope="col" className="zahl">Veränderung zu den 4 Wochen davor</th>
                    {g.admin && <><th scope="col" className="zahl">Kinder mit Zuweisung</th><th scope="col" className="zahl">Hausaufgaben pünktlich</th></>}
                  </tr>
                </thead>
                <tbody>
                  {g.faecherZeilen.map((f) => (
                    <tr key={f.fach}>
                      <th scope="row">{fachName(f.fach)}</th><td className="zahl">{f.klassenImEinsatz} von {f.klassenGesamt}</td><td className="zahl">{f.kinder}</td>
                      <td className="zahl">{f.aktiveKinder}</td><td className="zahl">{f.aktiveWochenMedian}</td>
                      <td className="zahl">{f.veraenderung === null ? "" : f.veraenderung === 0 ? "gleich" : `${f.veraenderung > 0 ? "+" : "−"}${Math.abs(f.veraenderung)} Prozentpunkte`}</td>
                      {g.admin && <><td className="zahl">{f.zuweisungsAnteil === null ? (stufe2Rechnet ? "wird gerechnet" : "") : prozent(f.zuweisungsAnteil)}</td><td className="zahl">{f.hausaufgabenPuenktlich === null ? (stufe2Rechnet ? "wird gerechnet" : "") : prozent(f.hausaufgabenPuenktlich)}</td></>}
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="muted ue-klein">Die Fächer stehen nebeneinander, ohne Reihenfolge nach Menge. Aufgaben verschiedener Fächer werden nie addiert.</p>
            </Abschnitt>
          )}

          {g.v1 && (
            <Abschnitt id="s-v1" titel="Verteiltes Üben">
              <p>Mindestens 2 Übungstage in mindestens 4 der letzten 6 Schulwochen: {g.v1.regelmaessig === null ? "noch zu wenige Schulwochen mit Daten" : prozent(g.v1.regelmaessig)} der {g.v1.kinder} Kinder in Klassen mit Fächern im Einsatz.</p>
              {g.v1.vorFrist !== null && <p>Aufgaben in den 2 Tagen vor einer Hausaufgaben-Frist: {prozent(g.v1.vorFrist)} aller Aufgaben dieser Klassen.</p>}
              <p className="muted ue-klein">Übungstage ohne Spiele. Gezählt ist der Tag mit dem meisten Üben in einem Fach, ein Tag in zwei Fächern zählt einmal.</p>
            </Abschnitt>
          )}

          {g.v3 && (g.v3.genauEinFach !== null || g.v3.klassen) && (
            <Abschnitt id="s-v3" titel="Fachprofil">
              {g.v3.genauEinFach !== null && <p>{prozent(g.v3.genauEinFach)} der aktiven Kinder waren in den letzten 28 Tagen in genau einem Fach aktiv.</p>}
              {g.v3.schwerpunkt.length > 0 && <p>Schwerpunkt nach aktiven Wochen: {g.v3.schwerpunkt.map((s) => `${fachName(s.fach)} ${s.kinder === null ? "weniger als 5 Kinder" : kinderText(s.kinder)}`).join(", ")}.</p>}
              {g.v3.klassen && g.v3.klassen.length > 0 && (
                <table className="ue-tabelle">
                  <thead><tr><th scope="col">Klasse</th><th scope="col" className="zahl">Kinder</th><th scope="col">aktiv je Fach</th><th scope="col" className="zahl">in genau einem Fach</th></tr></thead>
                  <tbody>{g.v3.klassen.map((k) => <tr key={k.gruppenKey}><th scope="row">{k.name}</th><td className="zahl">{k.kinder}</td><td>{k.faecher.map((f) => `${fachName(f.fach)} ${prozent(f.aktivAnteil)}`).join(", ")}</td><td className="zahl">{prozent(k.genauEinFach)}</td></tr>)}</tbody>
                </table>
              )}
            </Abschnitt>
          )}

          {g.v4 && g.v4.length > 0 && (
            <Abschnitt id="s-v4" titel="Klassen im Jahrgang">
              <p className="muted ue-klein">Aktive Wochen je Kind, alle Fächer. Der Balken zeigt die mittlere Hälfte des Jahrgangs, der Strich den Median, die Punkte die Klassen. Die Klassen stehen alphabetisch, nicht nach Leistung.</p>
              <ul className="ue-liste-schlicht">
                {g.v4.map((j) => (
                  <li key={String(j.jahrgang)} className="ue-verlauf-zeile">
                    <span>Jahrgang {j.jahrgang}</span>
                    <span><Spanne jahrgang={j} /><br /><span className="ue-klein">Median {j.median}, {j.klassen.map((k) => `${k.name} ${k.median}`).join(", ")}</span></span>
                  </li>
                ))}
              </ul>
            </Abschnitt>
          )}

          {g.v7 && (
            <Abschnitt id="s-v7" titel="Einführung der Fächer">
              <p className="muted ue-klein">Aktive Kinder je Monat seit dem ersten Monat mit Aktivität.</p>
              <table className="ue-tabelle">
                <thead><tr><th scope="col">Monat</th>{g.v7.faecher.map((f) => <th scope="col" className="zahl" key={f.fach}>{fachName(f.fach)}</th>)}</tr></thead>
                <tbody>{g.v7.monate.map((m, i) => <tr key={m}><th scope="row">{m}</th>{g.v7!.faecher.map((f) => <td className="zahl" key={f.fach}>{f.aktiveKinder[i] ?? 0}</td>)}</tr>)}</tbody>
              </table>
              {g.v7.lehrkraefteMitZuweisung !== null && <p className="muted ue-klein">Lehrkräfte mit mindestens einer Zuweisung im Schuljahr: {g.v7.lehrkraefteMitZuweisung}.</p>}
            </Abschnitt>
          )}

          {g.heatmap && g.heatmap.length > 0 && <Abschnitt id="s-heat" titel="Jahrgang mal Fach"><Heatmap zellen={g.heatmap} /></Abschnitt>}

          {g.klassen && g.klassen.length > 0 && (
            <Abschnitt id="s-klassen" titel="Klassen">
              <table className="ue-tabelle">
                <thead><tr><th scope="col">Klasse</th><th scope="col" className="zahl">Kinder</th><th scope="col">aktive Kinder (28 Tage), aktive Wochen je Kind</th></tr></thead>
                <tbody>
                  {g.klassen.map((k) => (
                    <tr key={k.gruppenKey}>
                      <th scope="row"><a href={uebersichtHref.klasse(k.gruppenKey)}>{k.name}</a></th><td className="zahl">{k.kinder}</td>
                      <td>{k.faecher.map((f) => `${fachName(f.fach)}: ${f.aktiveKinder}, ${f.aktiveWochenJeKind}`).join("; ")}{k.ruhig ? ". Zurzeit ruhig." : ""}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="muted ue-klein">Alphabetisch nach Name. Klassen unter 5 Kindern fehlen.</p>
            </Abschnitt>
          )}

          {g.rekorde && (
            <Abschnitt id="s-rekorde" titel="Seit Schuljahresbeginn">
              <p>{kinderText(g.rekorde.kinder)} waren aktiv. Aufgaben und Runden je Fach, nie addiert:</p>
              <ul className="ue-liste-schlicht">
                {g.rekorde.faecher.map((f) => (
                  <li key={f.fach}>{fachName(f.fach)}: {f.aufgaben} Aufgaben in {f.runden} Runden{f.lob > 0 ? `, ${f.lob} Lob-Karten` : ""}{f.hausaufgabenFaellig ? `, ${f.hausaufgabenPuenktlich ?? 0} von ${f.hausaufgabenFaellig} Hausaufgaben pünktlich` : ""}</li>
                ))}
              </ul>
            </Abschnitt>
          )}
        </>
      )}

      <footer className="ue-fuss">
        <p>{SCHULE_FUSSZEILE}</p>
        <p className="ue-klein">{schuleFussnote(g)}</p>
      </footer>
    </div>
  );
}
