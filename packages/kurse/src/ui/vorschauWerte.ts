// „Ausprobieren“ auf der Kursseite der Lehrkraft (teacher-course/TeacherCourses): Die Vorschau zeigt, was für die gewählte Klasse
// festgelegt ist. Gilt für diesen Tab bis zum nächsten „Ausprobieren“, wie der Rückweg (KURS_HERKUNFT).
import type { KursWerte } from "../shared/kurs-einstellung";

const SCHLUESSEL = "kurse.herkunft.werte";

/** ohne Klasse oder ohne Festlegung: nichts, dann wählt man im Spiel selbst */
export function merkeVorschauWerte(werte: KursWerte | undefined): void {
  try {
    if (werte && Object.keys(werte).length > 0) sessionStorage.setItem(SCHLUESSEL, JSON.stringify(werte));
    else sessionStorage.removeItem(SCHLUESSEL);
  } catch { /* privates Fenster */ }
}
export function vorschauWerte(kursId: string): Readonly<Record<string, string>> | undefined {
  try { return (JSON.parse(sessionStorage.getItem(SCHLUESSEL) ?? "{}") as KursWerte)[kursId]; } catch { return undefined; }
}
