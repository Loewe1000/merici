// Verwaltung an der Wurzel → Protokolle → „Änderungen“ (Paket 18.6): wer an Konten und Rechten etwas geändert hat. Nur Plattform-Admins, 180 Tage, neueste
// zuerst, seitenweise vom Server (GET /api/verwaltung/konto/admin/plattform/aenderungen). Nur lesend.
import { useEffect, useState } from "react";
import type { AenderungsZeile } from "../shared/konto-admin-types";
import { Bereich } from "./AdminKlassenleitung";
import { Kuerzung, useSeitenListe } from "./AdminKonten";
import { AENDERUNG_OPTIONEN, betroffenText, mehrText, vorgangText, werText } from "./aenderungen-text";
import { ErrorBox, Loading } from "./common";
import { zeitText } from "./konto-admin-text";
import type { KontoQuelle } from "./quellen";
import { Select } from "./Select";
import "./konto-admin.css";

const TAGE_OPTIONEN = [{ value: "7", label: "7 Tage" }, { value: "30", label: "30 Tage" }, { value: "180", label: "180 Tage" }];
/** So viele Einträge zeigt die Seite auf einmal; im Druck stehen alle geladenen */
const SCHRITT = 25;
/** „automatisch“, „gelöschte Person“, „nicht erfasst“: kursiv, damit sie nicht wie ein Name aussehen, aber so dunkel wie der übrige Text */
const ohneName = (text: string) => <em className="ka-ohne-name">{text}</em>;

const OHNE_NAME_ERKLAERUNG: readonly [string, string][] = [
  ["automatisch", "ein Lauf ohne Anmeldung, etwa das Aufräumen oder ein Werkzeug des Betreibers"],
  ["nicht erfasst", "Zum Eintrag ist keine Person gespeichert, etwa weil er älter ist, die Person gelöscht wurde oder ein lokales Administrationskonto gehandelt hat."],
  ["ohne Person", "Der Vorgang betrifft keine einzelne Person."],
];

/** Die Tabelle allein (exportiert für Tests); auf schmalen Geräten je Eintrag eine Karte mit festen Zeilen. `zeige`: so viele sind am Bildschirm zu sehen */
export function AenderungsTabelle({ zeilen, zeige = zeilen.length }: { zeilen: readonly AenderungsZeile[]; zeige?: number }) {
  return (
    <div className="ka-tabelle-rahmen">
      <table className="ka-tabelle ka-tabelle--karten">
        <thead>
          <tr><th scope="col">Zeit</th><th scope="col">Vorgang</th><th scope="col">Betroffene Person</th><th scope="col">Einzelheit</th><th scope="col">Wer</th></tr>
        </thead>
        <tbody>
          {zeilen.map((z, i) => (
            <tr key={z.id} className={i < zeige ? undefined : "ka-nur-druck"}>
              <td data-label="Zeit" className="ka-nowrap">{zeitText(z.zeit)}</td>
              <td data-label="Vorgang">{vorgangText(z.art)}</td>
              <td data-label="Betroffen">{z.person ? betroffenText(z) : ohneName(betroffenText(z))}</td>
              <td data-label="Einzelheit" className={mehrText(z) ? undefined : "ka-leere-zelle"}>{mehrText(z)}</td>
              <td data-label="Wer">{z.von.art === "person" ? werText(z) : ohneName(werText(z))}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Aenderungsprotokoll({ quelle }: { quelle: KontoQuelle }) {
  const [tage, setTage] = useState("30");
  const [art, setArt] = useState("");
  const liste = useSeitenListe((offset) => quelle.kontoAdmin.aenderungen({ tage: Number(tage), art: art || undefined, offset }), [tage, art]);
  const { zeilen, fehler } = liste;
  const [zeige, setZeige] = useState(SCHRITT);
  useEffect(() => { setZeige(SCHRITT); }, [tage, art]);
  return (
    <Bereich id="ka-aenderungen" titel="Änderungen" ohneTitel zahl={zeilen ? liste.gesamt : undefined}>
      <div className="ka-werkzeuge ka-filter">
        <label className="field ka-fach">
          <span>Zeitraum</span>
          <Select highlight={tage !== "30"} value={tage} onChange={setTage} options={TAGE_OPTIONEN} />
        </label>
        <label className="field ka-fach">
          <span>Vorgang</span>
          <Select highlight={art !== ""} value={art} onChange={setArt} options={AENDERUNG_OPTIONEN} />
        </label>
      </div>
      {fehler && <ErrorBox message={fehler} onRetry={liste.neu} />}
      {!zeilen && !fehler && <Loading />}
      {zeilen && <Kuerzung liste={liste} was="Einträgen" />}
      {zeilen && (zeilen.length === 0 ? <p className="muted">Keine Änderungen in diesem Zeitraum.</p> : (
        <>
          <p className="ka-anzahl" role="status">{liste.gesamt === 1 ? "1 Eintrag" : `${liste.gesamt} Einträge`}{zeilen.length > zeige && <span className="no-print">, gezeigt werden die neuesten {zeige}</span>}</p>
          <AenderungsTabelle zeilen={zeilen} zeige={zeige} />
          {zeilen.length > zeige && <p className="ka-mehr"><button type="button" className="button small secondary" onClick={() => setZeige((n) => n + SCHRITT)}>Weitere {Math.min(SCHRITT, zeilen.length - zeige)} anzeigen</button></p>}
          <dl className="ka-arten" aria-label="Was die kursiven Angaben bedeuten">{OHNE_NAME_ERKLAERUNG.map(([name, text]) => <div key={name}><dt>{name}</dt><dd>{text}</dd></div>)}</dl>
        </>
      ))}
    </Bereich>
  );
}
