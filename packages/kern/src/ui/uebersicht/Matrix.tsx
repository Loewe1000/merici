// Matrix der Klasse (Paket 11, Plan 8.3 B): Zeilen = Kinder (alphabetisch oder nach Name, zuletzt aktiv, Hinweisen), Spalten = Fächer im Einsatz.
// Zellen zeigen Zustand als Symbol plus Wort (nie Farbe allein), darunter sichtbar die Aufgaben (zwei feste Einheiten, die nie mitten in der Angabe
// umbrechen) und Kurs-Level getrennt, nie addiert (nie nur im Tooltip: der fehlt auf Tablets und im Druck). Zusatzspalten: aktive Fächer, Hausaufgaben
// offen, letzte Aktivität. Kinder ohne Verknüpfung stehen in einer zweiten Tabelle mit eigener Überschrift, Erklärung und der Spalte „Aktion“;
// „evtl. dasselbe Kind wie …“ ist reine Anzeige. Die Namensspalte bleibt beim waagerechten Scrollen stehen. Gleiche Namen tragen die Fächer dazu.
import { fachName } from "../../shared/konto-types";
import type { KlasseGesamt, MatrixZeile, UebersichtHinweis } from "../../shared/kennzahlen";
import { VierWochen, zelleHatBalken } from "./charts";
import { uebersichtHref } from "./adressen";
import { datumKurz, hinweiseKurz, zelleAufgaben, zelleTitel, zelleZeilen, zustandKurz, zustandSymbol } from "./text";

export interface MatrixProps {
  klasse: KlasseGesamt;
  zeilen: readonly MatrixZeile[];
  ohneKonto: readonly MatrixZeile[];
  onVorschlag: (zeile: MatrixZeile) => void;
}

const hinweiseDerZeile = (hinweise: readonly UebersichtHinweis[], zeile: MatrixZeile) => hinweise.filter((h) => h.zeile === zeile.schluessel);

/** Legende der Zellen: einmal über der Matrix (Schwellen wie in regeln.ts: aktiv bis 7 Schultage, gelegentlich bis 20) */
export function MatrixLegende() {
  return (
    <div className="ue-teil ue-legende-kasten" role="note">
      <div>
        <strong>So liest du die Matrix.</strong>
        <ul>
          <li>● aktiv: in den letzten 7 Schultagen geübt. ◐ gelegentlich: zuletzt vor 8 bis 20 Schultagen. ○ ruhig: länger nicht geübt.</li>
          <li>„54 Aufgaben“ zählt das ganze Schuljahr, „0 in 4 Wochen“ die letzten vier Wochen. Die vier Balken zeigen die Aufgaben je Woche, die älteste Woche links.</li>
          <li>„nicht in diesem Fach“ heißt: Das Kind ist in diesem Fach nicht eingetragen.</li>
        </ul>
      </div>
    </div>
  );
}

export function Matrix({ klasse, zeilen, ohneKonto, onVorschlag }: MatrixProps) {
  // Spalten: Fächer im Einsatz und Fächer, die nicht antworten (damit der Ausfall sichtbar bleibt)
  const spalten = klasse.faecher.map((f, index) => ({ f, index })).filter(({ f }) => f.imEinsatz || f.status === "nicht-erreichbar" || f.status === "wird-gerechnet");
  if (spalten.length === 0 || zeilen.length + ohneKonto.length === 0) return <p className="muted">Für diese Klasse liegen noch keine Daten vor.</p>;
  // Namen, die mehrmals vorkommen (zwei Konten in verschiedenen Fächern): die Zeile nennt dazu ihre Fächer
  const zaehler = new Map<string, number>();
  for (const z of [...zeilen, ...ohneKonto]) zaehler.set(z.name, (zaehler.get(z.name) ?? 0) + 1);
  const faecherDerZeile = (z: MatrixZeile): string => {
    if (z.nurFach) return fachName(z.nurFach.fach);
    return spalten.filter(({ index }) => { const c = z.zellen[index]; return !!c && c.zustand !== "nicht-im-einsatz"; }).map(({ f }) => fachName(f.fach)).join(", ");
  };
  const zeile = (z: MatrixZeile, ohne: boolean) => {
    const hw = hinweiseDerZeile(klasse.hinweise, z);
    const link = z.personId ? uebersichtHref.kind(z.personId) : z.nurFach ? uebersichtHref.kindEinesFachs(z.nurFach.fach, z.nurFach.kindId) : undefined;
    const doppelt = (zaehler.get(z.name) ?? 0) > 1;
    return (
      <tr key={z.schluessel}>
        <th scope="row" className="ue-name">
          {link ? <a href={link}>{z.name}</a> : z.name}
          {doppelt && <span className="ue-klein ue-zusatz">gleicher Name, eigenes Konto: {faecherDerZeile(z) || "ohne Fach"}</span>}
          {ohne && z.nurFach && !doppelt && <span className="ue-klein ue-zusatz">nur in {fachName(z.nurFach.fach)}</span>}
          {z.evtlDasselbe && <span className="ue-klein ue-zusatz">{z.evtlDasselbe}</span>}
          {z.unsicher && <span className="ue-klein ue-zusatz">keine Anmeldung in diesem Schuljahr</span>}
        </th>
        {spalten.map(({ f, index }) => {
          const c = z.zellen[index] ?? null;
          if (!c) return <td key={f.fach} className="ue-zelle leer">{ohne && z.nurFach?.fach !== f.fach ? "" : f.status === "ok" ? "nicht in diesem Fach" : "fehlt"}</td>;
          const aufgaben = zelleAufgaben(c);
          return (
            <td key={f.fach} className={"ue-zelle " + c.zustand} title={zelleTitel(c)}>
              <span className="ue-zust"><span aria-hidden="true" className="ue-sym">{zustandSymbol(c.zustand)}</span> {zustandKurz(c.zustand, c.ruhigSeit)}</span>
              {aufgaben.length > 0 && <span className="ue-aufgaben">{aufgaben.map((t) => <span key={t}>{t}</span>)}</span>}
              {zelleZeilen(c).map((t) => <span key={t} className="ue-klein ue-zusatz">{t}</span>)}
              {zelleHatBalken(c) && <VierWochen wochen={c.wochen} />}
            </td>
          );
        })}
        <td className="ue-zahl-spalte">{z.eingesetzteFaecher > 0 ? `${z.aktiveFaecher} von ${z.eingesetzteFaecher}` : ""}</td>
        <td className="ue-zahl-spalte">{z.hausaufgabenOffen > 0 ? z.hausaufgabenOffen : ""}</td>
        <td className="ue-zahl-spalte">{datumKurz(z.letzteAktivitaet, true)}</td>
        <td className="ue-hin" title={hw.map((h) => h.text).join("\n")}>{hw.length > 0 ? <span aria-label={`${hw.length} Hinweise: ${hw.map((h) => h.text).join(" ")}`}><span aria-hidden="true">ⓘ</span> {hinweiseKurz(hw.length)}</span> : null}</td>
        {ohne && <td className="ue-akt no-print">{z.nurFach ? <button type="button" className="button secondary small" onClick={() => onVorschlag(z)}>Verknüpfung vorschlagen</button> : null}</td>}
      </tr>
    );
  };
  const tabelle = (liste: readonly MatrixZeile[], ohne: boolean, beschriftung: string) => (
    <div className="ue-matrix-wrap">
      <table className="ue-matrix">
        <caption className="sr-only">{beschriftung}</caption>
        <thead>
          <tr>
            <th scope="col" className="ue-name">Kind</th>
            {spalten.map(({ f }) => <th key={f.fach} scope="col">{fachName(f.fach)}{f.status !== "ok" ? <span className="ue-klein ue-zusatz">{f.status === "wird-gerechnet" ? "rechnet noch" : f.status === "nicht-erreichbar" ? "nicht erreichbar" : ""}</span> : null}</th>)}
            <th scope="col" className="ue-zahl-spalte">aktive Fächer</th>
            <th scope="col" className="ue-zahl-spalte">Hausaufgaben offen</th>
            <th scope="col" className="ue-zahl-spalte">letzte Aktivität</th>
            <th scope="col">Hinweise</th>
            {ohne && <th scope="col" className="no-print">Aktion</th>}
          </tr>
        </thead>
        <tbody>{liste.map((z) => zeile(z, ohne))}</tbody>
      </table>
    </div>
  );
  return (
    <>
      {zeilen.length > 0 && tabelle(zeilen, false, "Kinder der Klasse nach Fächern")}
      {ohneKonto.length > 0 && (
        <div className="ue-ohne-konto">
          <h3 className="ue-h3" id="ue-ohne-verknuepfung">Ohne Verknüpfung zwischen den Fächern ({ohneKonto.length})</h3>
          <p className="ue-klein" style={{ margin: 0 }}>Diese Kinder konnten nicht sicher einem Konto in den anderen Fächern zugeordnet werden und stehen deshalb je Fach einzeln. Mit „Verknüpfung vorschlagen“ bittest du die Plattform-Admins, sie zusammenzuführen.</p>
          {tabelle(ohneKonto, true, "Kinder ohne Verknüpfung zwischen den Fächern")}
        </div>
      )}
    </>
  );
}
