// „Euer Kapitel gerade“ (GET /api/me/klassenkapitel): je Klasse des Kindes das Kapitel im Blick, wie es die Lehrkraft sieht

export interface Klassenkapitel {
  classId: string;
  /** Buchjahrgang und Kapitelnummer (nur zusammen eindeutig) */
  grade: number;
  number: string;
  title: string;
  /** fest gewählt, offene Hausaufgabe oder zuletzt geübt */
  reason: "fixed" | "homework" | "recent";
}
