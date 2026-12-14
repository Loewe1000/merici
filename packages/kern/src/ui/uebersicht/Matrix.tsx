// Matrix der Klasse (Paket 11, Plan 8.3 B): Zeilen = Kinder (alphabetisch oder nach Name, zuletzt aktiv, Hinweisen), Spalten = Fächer im Einsatz.
// Zellen zeigen Zustand als Symbol plus Wort (nie Farbe allein), darunter sichtbar Aufgaben und Kurs-Level getrennt (nie nur im Tooltip: der fehlt auf
// Tablets und im Druck). Zusatzspalten: aktive Fächer, Hausaufgaben offen, letzte Aktivität. Kinder ohne Verknüpfung stehen in
// eigenen Zeilen je (Fach, users.id) mit dem Vermerk „nur dieses Fach, nicht verknüpft“; „evtl. dasselbe Kind wie …“ ist reine Anzeige.
import { fachName } from "../../shared/konto-types";
import type { KlasseGesamt, MatrixZeile, UebersichtHinweis } from "../../shared/kennzahlen";
import { VierWochen, zelleHatBalken } from "./charts";
import { uebersichtHref } from "./adressen";
import { datumKurz, hinweiseKurz, zelleTitel, zelleZeilen, zustandKurz, zustandSymbol } from "./text";

export interface MatrixProps {
  klasse: KlasseGesamt;
  zeilen: readonly MatrixZeile[];
  ohneKonto: readonly MatrixZeile[];
  onVorschlag: (zeile: MatrixZeile) => void;
}

const hinweiseDerZeile = (hinweise: readonly UebersichtHinweis[], zeile: MatrixZeile) => hinweise.filter((h) => h.zeile === zeile.schluessel);

export function Matrix({ klasse, zeilen, ohneKonto, onVorschlag }: MatrixProps) {
  // Spalten: Fächer im Einsatz und Fächer, die nicht antworten (damit der Ausfall sichtbar bleibt)
  const spalten = klasse.faecher.map((f, index) => ({ f, index })).filter(({ f }) => f.imEinsatz || f.status === "nicht-erreichbar" || f.status === "wird-gerechnet");
  if (spalten.length === 0 || zeilen.length + ohneKonto.length === 0) return <p className="muted">Für diese Klasse liegen noch keine Daten vor.</p>;
  // Die Spalte „Verknüpfung“ gibt es nur, wenn es Kinder ohne Verknüpfung gibt; dann hat jede Zeile die Zelle (bei verknüpften leer), die Kopfzeile ihr th
  const mitAntrag = ohneKonto.length > 0;
  const spaltenZahl = 1 + spalten.length + 3 + 1 + (mitAntrag ? 1 : 0);
  const zeile = (z: MatrixZeile, ohne: boolean) => {
    const hw = hinweiseDerZeile(klasse.hinweise, z);
    const link = z.personId ? uebersichtHref.kind(z.personId) : z.nurFach ? uebersichtHref.kindEinesFachs(z.nurFach.fach, z.nurFach.kindId) : undefined;
    return (
      <tr key={z.schluessel}>
        <th scope="row" className="ue-name">
          {link ? <a href={link}>{z.name}</a> : z.name}
          {ohne && z.nurFach && <span className="ue-klein ue-zusatz">nur dieses Fach ({fachName(z.nurFach.fach)}), nicht verknüpft</span>}
          {z.evtlDasselbe && <span className="ue-klein ue-zusatz">{z.evtlDasselbe}</span>}
          {z.unsicher && <span className="ue-klein ue-zusatz">keine Anmeldung in diesem Schuljahr</span>}
        </th>
        {spalten.map(({ f, index }) => {
          const c = z.zellen[index] ?? null;
          if (!c) return <td key={f.fach} className="ue-zelle leer">{ohne && z.nurFach?.fach !== f.fach ? "" : f.status === "ok" ? "kein Eintrag" : "fehlt"}</td>;
          return (
            <td key={f.fach} className={"ue-zelle " + c.zustand} title={zelleTitel(c)}>
              <span className="ue-zust"><span aria-hidden="true" className="ue-sym">{zustandSymbol(c.zustand)}</span> {zustandKurz(c.zustand, c.ruhigSeit)}</span>
              {zelleZeilen(c).map((t) => <span key={t} className="ue-klein ue-zusatz">{t}</span>)}
              {zelleHatBalken(c) && <VierWochen wochen={c.wochen} />}
            </td>
          );
        })}
        <td className="ue-zahl-spalte">{z.eingesetzteFaecher > 0 ? `${z.aktiveFaecher} von ${z.eingesetzteFaecher}` : ""}</td>
        <td className="ue-zahl-spalte">{z.hausaufgabenOffen > 0 ? z.hausaufgabenOffen : ""}</td>
        <td className="ue-zahl-spalte">{datumKurz(z.letzteAktivitaet, true)}</td>
        <td className="ue-hin" title={hw.map((h) => h.text).join("\n")}>{hw.length > 0 ? <span aria-label={`${hw.length} Hinweise: ${hw.map((h) => h.text).join(" ")}`}><span aria-hidden="true">ⓘ</span> {hinweiseKurz(hw.length)}</span> : null}</td>
        {mitAntrag && <td className="ue-akt no-print">{ohne && z.nurFach ? <button type="button" className="button secondary small" onClick={() => onVorschlag(z)}>Verknüpfung vorschlagen</button> : null}</td>}
      </tr>
    );
  };
  return (
    <div className="ue-matrix-wrap">
      <table className="ue-matrix">
        <caption className="sr-only">Kinder der Klasse nach Fächern</caption>
        <thead>
          <tr>
            <th scope="col">Kind</th>
            {spalten.map(({ f }) => <th key={f.fach} scope="col">{fachName(f.fach)}{f.status !== "ok" ? <span className="ue-klein ue-zusatz">{f.status === "wird-gerechnet" ? "rechnet noch" : f.status === "nicht-erreichbar" ? "nicht erreichbar" : ""}</span> : null}</th>)}
            <th scope="col">aktive Fächer</th>
            <th scope="col">Hausaufgaben offen</th>
            <th scope="col">letzte Aktivität</th>
            <th scope="col">Hinweise</th>
            {mitAntrag && <th scope="col" className="no-print"><span className="sr-only">Verknüpfung</span></th>}
          </tr>
        </thead>
        <tbody>
          {zeilen.map((z) => zeile(z, false))}
          {ohneKonto.length > 0 && <tr className="ue-trenner"><th colSpan={spaltenZahl} scope="colgroup">Ohne Verknüpfung zwischen den Fächern ({ohneKonto.length})</th></tr>}
          {ohneKonto.map((z) => zeile(z, true))}
        </tbody>
      </table>
    </div>
  );
}
