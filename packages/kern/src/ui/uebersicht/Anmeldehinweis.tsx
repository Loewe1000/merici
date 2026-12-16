// Hinweis, wenn die Ansicht eine frische Konto-Anmeldung braucht (403 konto-anmeldung oder konto-frisch): Der Knopf startet die stille Anmeldung
// über IServ (ohne Eingabe von Zugangsdaten in der Plattform), sonst den normalen Weg. Texte an Lehrkräfte: sachlich, ohne Anrede.
import { useState } from "react";
import { ISERV_LOGIN_URL, starteStilleAnmeldung } from "../../api-basis";
import { geraetDerAnmeldung, mitGeraet } from "../leerlauf";
import { fehlerText } from "./text";

export function Anmeldehinweis() {
  const [busy, setBusy] = useState(false);
  async function los() {
    setBusy(true);
    const url = await starteStilleAnmeldung();
    window.location.assign(url ?? mitGeraet(ISERV_LOGIN_URL, geraetDerAnmeldung()));
  }
  return (
    <div className="notice" role="alert">
      <p>{fehlerText("anmeldung")}</p>
      <button type="button" className="button secondary" disabled={busy} onClick={() => void los()}>Neu anmelden</button>
    </div>
  );
}
