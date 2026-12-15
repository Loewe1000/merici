// Verwaltung an der Wurzel → Protokolle → „Änderungen“ (Paket 18.6): wer an Konten und Rechten etwas geändert hat. Nur Plattform-Admins, 180 Tage, neueste
// zuerst, seitenweise vom Server (GET /api/verwaltung/konto/admin/plattform/aenderungen). Nur lesend.
import { useState } from "react";
import type { AenderungsZeile } from "../shared/konto-admin-types";
import { Bereich } from "./AdminKlassenleitung";
import { Kuerzung, useSeitenListe } from "./AdminKonten";
import { AENDERUNG_OPTIONEN, betroffenText, einzelheitText, fachText, vorgangText, werText } from "./aenderungen-text";
import { ErrorBox, Loading } from "./common";
import { zeitText } from "./konto-admin-text";
import type { KontoQuelle } from "./quellen";
import { Select } from "./Select";
import "./konto-admin.css";

const TAGE_OPTIONEN = [{ value: "7", label: "7 Tage" }, { value: "30", label: "30 Tage" }, { value: "180", label: "180 Tage" }];
/** Zelle ohne Angabe: in der Tabelle leer, in den Karten ausgelassen */
const angabe = (label: string, text: string) => <td data-label={label} className={text ? undefined : "ka-ohne-angabe"}>{text}</td>;

/** Die Tabelle allein (exportiert für Tests); auf schmalen Geräten je Eintrag eine Karte */
export function AenderungsTabelle({ zeilen }: { zeilen: readonly AenderungsZeile[] }) {
  return (
    <div className="ka-tabelle-rahmen">
      <table className="ka-tabelle ka-tabelle--karten">
        <thead>
          <tr><th scope="col">Zeit</th><th scope="col">Vorgang</th><th scope="col">Betroffene Person</th><th scope="col">Fach</th><th scope="col">Einzelheit</th><th scope="col">Wer</th></tr>
        </thead>
        <tbody>
          {zeilen.map((z) => (
            <tr key={z.id}>
              <td data-label="Zeit" className="ka-nowrap">{zeitText(z.zeit)}</td>
              <td data-label="Vorgang">{vorgangText(z.art)}</td>
              <td data-label="Betroffen">{z.person ? betroffenText(z) : <span className="muted">{betroffenText(z)}</span>}</td>
              {angabe("Fach", fachText(z))}
              {angabe("Einzelheit", einzelheitText(z))}
              <td data-label="Wer">{z.von.art === "person" ? werText(z) : <span className="muted">{werText(z)}</span>}</td>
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
  return (
    <Bereich id="ka-aenderungen" titel="Änderungen" ohneTitel zahl={zeilen ? liste.gesamt : undefined}>
      <p className="muted">Vorgänge an Konten, Rechten und Schuleinstellungen, ohne Inhalte. Unterricht der Lehrkräfte steht hier nicht. Nach 180 Tagen gelöscht.</p>
      <div className="ka-werkzeuge">
        <label className="field ka-fach">
          <span>Zeitraum</span>
          <Select value={tage} onChange={setTage} options={TAGE_OPTIONEN} />
        </label>
        <label className="field ka-fach">
          <span>Vorgang</span>
          <Select highlight={art !== ""} value={art} onChange={setArt} options={AENDERUNG_OPTIONEN} />
        </label>
      </div>
      {fehler && <ErrorBox message={fehler} onRetry={liste.neu} />}
      {!zeilen && !fehler && <Loading />}
      {zeilen && <Kuerzung liste={liste} was="Einträgen" />}
      {zeilen && (zeilen.length === 0 ? <p className="muted">Keine Änderungen in diesem Zeitraum.</p> : <AenderungsTabelle zeilen={zeilen} />)}
      {zeilen && zeilen.length > 0 && (
        <p className="muted">„automatisch“ steht für Läufe ohne Anmeldung, etwa das Aufräumen oder ein Werkzeug des Betreibers. „nicht erfasst“ heißt: Zu diesem Eintrag ist keine handelnde Person gespeichert, etwa bei älteren Einträgen, nach dem Löschen der Person oder wenn ein lokales Administrationskonto gehandelt hat.</p>
      )}
    </Bereich>
  );
}
