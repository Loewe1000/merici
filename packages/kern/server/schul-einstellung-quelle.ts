// Was die Schuleinstellungen der Verwaltung an der Wurzel (konto/einstellungen-routen.ts, Paket 17.3) vom Wurzel-Fach brauchen: Arten der Mitteilungen
// und E-Mails, die eigenen Ferien als Ausgangsstand, den Schulnamen aus der Einrichtung und das Neuladen des Schulkalenders. Hier, weil konto/* kein @app
// zur Laufzeit importiert; jede App reicht das Ergebnis an verwaltungsRouten weiter (apps/merici-*/server/api.ts).
import type { Db } from "@app/server/db.ts";
import type { EinstellungenQuelle } from "./konto/einstellungen-routen.ts";
import { listFachFerien, loadFerien } from "./ferien.ts";
import { getSetting, SETTING_SCHOOL_NAME } from "./local-admin.ts";
import { standardArten } from "./mail/prefs.ts";

export function einstellungenQuelle(db: Db): EinstellungenQuelle {
  return {
    arten: standardArten,
    fachFerien: () => { try { return listFachFerien(db); } catch { return []; } },
    schulnameFach: () => getSetting(db, SETTING_SCHOOL_NAME),
    ferienGeaendert: () => loadFerien(db),
  };
}
