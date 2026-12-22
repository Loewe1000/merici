// Kurse und Kurskapitel im Entwurf (Kurs-Paket packages/kurse): bis zum Veröffentlichen (Verwaltung → Entwürfe, nur Admins,
// ohne Deploy) für Kinder und Lehrkräfte ohne Admin-Recht nicht da. Der Server liest die Marken über server/course-catalog.app.ts;
// die Oberfläche braucht sie nur für Listen ohne Kurs-Anfrage (Challenge-Themen).
// Stand 18.11.2026, noch nie live: die Kurse Smarthaus, Netzwerkzentrale, KI-Labor und im Raketenflug das Kapitel
// „Sparsam und sicher funken“.
// Kitzrettung (Nachfolger des Drohnenhofs) ist neu und ebenfalls noch Entwurf.
import type { CourseDraftFlags } from "@schule/kern/src/shared/entwurf";

export const KURS_ENTWURF: CourseDraftFlags = {
  courses: new Set(["haus", "netz", "ki", "kitz"]),
  chapters: new Set(["welt-rakete-sicher"]),
};
