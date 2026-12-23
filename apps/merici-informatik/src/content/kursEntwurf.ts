// Kurse und Kurskapitel im Entwurf (Kurs-Paket packages/kurse): bis zum Veröffentlichen (Verwaltung → Entwürfe, nur Admins,
// ohne Deploy) für Kinder und Lehrkräfte ohne Admin-Recht nicht da. Der Server liest die Marken über server/course-catalog.app.ts;
// die Oberfläche braucht sie nur für Listen ohne Kurs-Anfrage (Challenge-Themen).
// Stand 18.11.2026, noch nie live: die Kurse Smarthaus, Netzwerkzentrale, KI-Labor und im Raketenflug das Kapitel
// „Sparsam und sicher funken“. Stand 22.12.2026, noch nie live: Nutrottos Küche und
// Kitzrettung (Nachfolger des Drohnenhofs). Stand 23.12.2026, noch nie live: das freie Spiel Treibgut.
import type { CourseDraftFlags } from "@schule/kern/src/shared/entwurf";

export const KURS_ENTWURF: CourseDraftFlags = {
  courses: new Set(["haus", "netz", "ki", "kueche", "kitz", "treibgut"]),
  chapters: new Set(["welt-rakete-sicher"]),
};
