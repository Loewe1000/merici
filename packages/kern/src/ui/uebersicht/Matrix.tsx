// Matrix der Klasse (Paket 11, Plan 8.3 B): Zeilen = Kinder (alphabetisch oder nach Name, zuletzt aktiv, Hinweisen), Spalten = Fächer im Einsatz.
// Zellen zeigen Zustand als Symbol plus Wort (nie Farbe allein) mit den vier Wochenbalken daneben, darunter sichtbar die Aufgaben (zwei feste Einheiten,
// die nie mitten in der Angabe umbrechen) und Kurs-Level getrennt, nie addiert (nie nur im Tooltip: der fehlt auf Tablets und im Druck). Zusatzspalten:
// aktive Fächer, Hausaufgaben offen, letzte Aktivität, Hinweise. Beide Tabellen haben dieselben festen Spaltenbreiten (colgroup), damit die Fächer
// untereinander stehen. Kinder ohne Verknüpfung stehen in einer zweiten Tabelle mit dem Knopf „Verknüpfung vorschlagen“ in der Namenszelle; ein Konto
// steht nur dort, in der Hauptzeile des vermutlich gleichen Kindes verweist die Zelle darauf. Die Namensspalte bleibt beim Scrollen stehen.
import { fachName } from "../../shared/konto-types";
import type { KlasseGesamt, MatrixZeile, UebersichtHinweis } from "../../shared/kennzahlen";
import { VierWochen, zelleHatBalken } from "./charts";
import { uebersichtHref } from "./adressen";
import { datumKurz, hinweiseKurz, klassenAnzeige, standText, zelleAufgaben, zelleTitel, zelleZeilen, zustandKurz, zustandSymbol } from "./text";

export interface MatrixProps {
  klasse: KlasseGesamt;
  zeilen: readonly MatrixZeile[];
  ohneKonto: readonly MatrixZeile[];
  onVorschlag: (zeile: MatrixZeile) => void;
}

const hinweiseDerZeile = (hinweise: readonly UebersichtHinweis[], zeile: MatrixZeile) => hinweise.filter((h) => h.zeile === zeile.schluessel);

/** Legende der Zellen: einmal über der Matrix, eingeklappt (Schwellen wie in regeln.ts: aktiv bis 7 Schultage, gelegentlich bis 20) */
export function MatrixLegende() {
  return (
    <details className="ue-details ue-regeln no-print">
      <summary>Legende der Matrix</summary>
      <ul>
        <li>● aktiv: in den letzten 7 Schultagen geübt. ◐ gelegentlich: zuletzt vor 8 bis 20 Schultagen. ○ nicht geübt: länger als 20 Schultage.</li>
        <li>„54 gesamt“ zählt die Aufgaben des ganzen Schuljahres, „0 in 4 Wochen“ die der letzten vier Wochen. Die vier Balken zeigen die Aufgaben je Woche, die älteste Woche links.</li>
        <li>„nicht in diesem Fach“ heißt: Das Kind ist in diesem Fach nicht eingetragen.</li>
      </ul>
    </details>
  );
}

const BREITE = { kind: 190, fach: 190, aktiv: 88, ha: 100, zuletzt: 108, hinweise: 76 };

export function Matrix({ klasse, zeilen, ohneKonto, onVorschlag }: MatrixProps) {
  // Spalten: Fächer im Einsatz und Fächer, die nicht antworten (damit der Ausfall sichtbar bleibt)
  const spalten = klasse.faecher.map((f, index) => ({ f, index })).filter(({ f }) => f.imEinsatz || f.status === "nicht-erreichbar" || f.status === "wird-gerechnet");
  if (spalten.length === 0 || zeilen.length + ohneKonto.length === 0) return <p className="muted">Für diese Klasse liegen noch keine Daten vor.</p>;
  const klein = (t: string) => t.trim().toLocaleLowerCase("de");
  // Namen, die mehrmals vorkommen (zwei Konten, auch in verschiedenen Fächern): die Zeile nennt dazu ihre Fächer
  const zaehler = new Map<string, number>();
  for (const z of [...zeilen, ...ohneKonto]) zaehler.set(klein(z.name), (zaehler.get(klein(z.name)) ?? 0) + 1);
  const faecherDerZeile = (z: MatrixZeile): string => {
    if (z.nurFach) return fachName(z.nurFach.fach);
    return spalten.filter(({ index }) => { const c = z.zellen[index]; return !!c && c.zustand !== "nicht-im-einsatz"; }).map(({ f }) => fachName(f.fach)).join(", ");
  };
  // Ein Konto steht genau einmal: Gehört ein Konto ohne Verknüpfung (unten) vermutlich zu einer Hauptzeile, verweist diese Zeile darauf
  const passtZu = (oben: MatrixZeile, unten: MatrixZeile) => klein(oben.name) === klein(unten.name) || (!!unten.evtlDasselbe && klein(unten.evtlDasselbe).includes(klein(oben.name)));
  const untenFuer = (oben: MatrixZeile) => ohneKonto.filter((u) => u.nurFach && passtZu(oben, u));
  const obenFuer = (unten: MatrixZeile) => zeilen.filter((o) => passtZu(o, unten));
  const zeile = (z: MatrixZeile, ohne: boolean) => {
    const hw = hinweiseDerZeile(klasse.hinweise, z);
    const link = z.personId ? uebersichtHref.kind(z.personId) : z.nurFach ? uebersichtHref.kindEinesFachs(z.nurFach.fach, z.nurFach.kindId) : undefined;
    const doppelt = (zaehler.get(klein(z.name)) ?? 0) > 1;
    const unten = ohne ? [] : untenFuer(z);
    const untenFaecher = new Set(unten.map((u) => u.nurFach!.fach));
    const oben = ohne ? obenFuer(z) : [];
    return (
      <tr key={z.schluessel}>
        <th scope="row" className="ue-name">
          {link ? <a href={link}>{z.name}</a> : z.name}
          {!ohne && unten.length > 0 && <a href="#ue-ohne-verknuepfung" className="ue-plakette ue-konto2" title={`Ein weiteres Konto mit diesem Namen ist noch nicht verknüpft: ${unten.map((u) => fachName(u.nurFach!.fach)).join(", ")}`}>nicht verknüpft</a>}
          {oben.length > 0
            ? <span className="ue-klein ue-zusatz">Möglicherweise dasselbe Kind wie oben ({oben.map((o) => faecherDerZeile(o)).filter(Boolean).join(", ") || "Hauptliste"})</span>
            : z.evtlDasselbe ? <span className="ue-klein ue-zusatz">{z.evtlDasselbe}</span> : null}
          {doppelt && oben.length === 0 && unten.length === 0 && <span className="ue-plakette ue-konto2" title="Gleicher Name, eigenes Konto">2. Konto: {faecherDerZeile(z) || "ohne Fach"}</span>}
          {ohne && z.nurFach && !doppelt && oben.length === 0 && <span className="ue-klein ue-zusatz">nur in {fachName(z.nurFach.fach)}</span>}
          {z.unsicher && <span className="ue-klein ue-zusatz">keine Anmeldung in diesem Schuljahr</span>}
          {ohne && z.nurFach && <span className="ue-akt-name no-print"><button type="button" className="button secondary small" onClick={() => onVorschlag(z)}>Verknüpfung vorschlagen</button></span>}
        </th>
        {spalten.map(({ f, index }) => {
          const c = z.zellen[index] ?? null;
          if (!c) return <td key={f.fach} className="ue-zelle leer">{ohne && z.nurFach?.fach !== f.fach ? "" : f.status !== "ok" ? "fehlt" : untenFaecher.has(f.fach) ? "nicht verknüpft, siehe unten" : "nicht in diesem Fach"}</td>;
          const aufgaben = zelleAufgaben(c);
          return (
            <td key={f.fach} className={"ue-zelle " + c.zustand} title={zelleTitel(c)}>
              <span className="ue-zust"><span><span aria-hidden="true" className="ue-sym">{zustandSymbol(c.zustand)}</span> {zustandKurz(c.zustand, c.ruhigSeit)}</span>{zelleHatBalken(c) && <VierWochen wochen={c.wochen} />}</span>
              {aufgaben.length > 0 && <span className="ue-aufgaben">{aufgaben.map((t) => <span key={t}>{t}</span>)}</span>}
              {zelleZeilen(c).map((t) => <span key={t} className="ue-klein ue-zusatz">{t}</span>)}
            </td>
          );
        })}
        <td className="ue-zahl-spalte">{z.eingesetzteFaecher > 0 ? `${z.aktiveFaecher}\u00a0von\u00a0${z.eingesetzteFaecher}` : ""}</td>
        <td className="ue-zahl-spalte">{z.hausaufgabenOffen > 0 ? z.hausaufgabenOffen : ""}</td>
        <td className="ue-zahl-spalte">{datumKurz(z.letzteAktivitaet, true)}</td>
        <td className="ue-hin" title={hw.map((h) => h.text).join("\n")}>{hw.length > 0 ? <span aria-label={`${hw.length} Hinweise: ${hw.map((h) => h.text).join(" ")}`}><span aria-hidden="true">ⓘ</span> {hinweiseKurz(hw.length)}</span> : null}</td>
      </tr>
    );
  };
  const gesamtBreite = BREITE.kind + spalten.length * BREITE.fach + BREITE.aktiv + BREITE.ha + BREITE.zuletzt + BREITE.hinweise;
  const druckTitel = `${klassenAnzeige(klasse.name, klasse.jahrgang)}, ${standText(klasse.stand)}`;
  const tabelle = (liste: readonly MatrixZeile[], ohne: boolean, beschriftung: string) => (
    <div className="ue-matrix-wrap">
      <table className="ue-matrix" style={{ minWidth: gesamtBreite }}>
        <caption className="sr-only">{beschriftung}</caption>
        <colgroup>
          <col style={{ width: BREITE.kind }} />
          {spalten.map(({ f }) => <col key={f.fach} style={{ width: BREITE.fach }} />)}
          <col style={{ width: BREITE.aktiv }} /><col style={{ width: BREITE.ha }} /><col style={{ width: BREITE.zuletzt }} /><col style={{ width: BREITE.hinweise }} />
        </colgroup>
        <thead>
          <tr className="ue-druck-zeile"><th colSpan={spalten.length + 5} scope="colgroup">{druckTitel}{ohne ? ": ohne Verknüpfung zwischen den Fächern" : ""}</th></tr>
          <tr>
            <th scope="col" className="ue-name">Kind</th>
            {spalten.map(({ f }) => <th key={f.fach} scope="col">{fachName(f.fach)}{f.status !== "ok" ? <span className="ue-klein ue-zusatz">{f.status === "wird-gerechnet" ? "rechnet noch" : f.status === "nicht-erreichbar" ? "nicht erreichbar" : ""}</span> : null}</th>)}
            <th scope="col" className="ue-zahl-spalte">aktive Fächer</th>
            <th scope="col" className="ue-zahl-spalte">Hausaufgaben offen</th>
            <th scope="col" className="ue-zahl-spalte">letzte Aktivität</th>
            <th scope="col">Hinweise</th>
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
          <p className="ue-klein" style={{ margin: 0 }}>Diese Konten konnten nicht sicher einem Konto in den anderen Fächern zugeordnet werden und stehen deshalb je Fach einzeln. Mit „Verknüpfung vorschlagen“ in der Zeile bittest du die Plattform-Admins, sie zusammenzuführen.</p>
          {tabelle(ohneKonto, true, "Kinder ohne Verknüpfung zwischen den Fächern")}
        </div>
      )}
    </>
  );
}
