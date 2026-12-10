// Gemeinsame Konstanten und Typen der Rückmeldungen („Ergibt keinen Sinn?“, Vorschläge, Feedback, Tickets): in allen drei
// Apps gleich. Die Apps reichen sie über shared/api-types.ts weiter; was von der Fachoberfläche abhängt (ReportContext,
// Report, MyReport, TeacherReportList, ReportList, SuggestionContext), bleibt in der jeweiligen App.

export type ReportCategory = "task" | "input" | "hint" | "feedback" | "solution" | "other";
export const REPORT_CATEGORIES: readonly ReportCategory[] = ["task", "input", "hint", "feedback", "solution", "other"];

/** Wo das Kind geübt hat: die von außen meldbaren Quellen (Apps ergänzen ggf. „review“ in ihrem ReportSource) */
export type ReportSourceBase = "block" | "assignment" | "class-sheet" | "public-sheet" | "public-worksheet" | "preview" | "other";
export const REPORT_SOURCES: readonly ReportSourceBase[] = ["block", "assignment", "class-sheet", "public-sheet", "public-worksheet", "preview", "other"];

/** Stand des Schritts beim Melden: bearbeiten, nach 1. Fehlversuch, mit Hinweis, Lösung gezeigt, gelöst */
export type ReportState = "edit" | "wrong" | "remark" | "solution" | "done";
export const REPORT_STATES: readonly ReportState[] = ["edit", "wrong", "remark", "solution", "done"];

/** Urteil des Baukastens: GENAU EIN Urteil je Meldung, passend zum Bereich (bei „other“ gibt es keins, dort ist der Text Pflicht) */
export type ReportVerdict =
  | "unklar" | "angabe_fehlt" | "falsch"
  | "nicht_angenommen" | "nicht_eingebbar"
  | "hilft_nicht" | "verraet_zu_viel"
  | "passt_nicht"
  | "schritt_fehlt";

/** Urteile je Bereich in der Reihenfolge der Anzeige (id → Text für Kinder, Du-Form) */
export const REPORT_VERDICTS: Record<Exclude<ReportCategory, "other">, readonly { id: ReportVerdict; label: string }[]> = {
  task: [
    { id: "unklar", label: "verstehe ich nicht" },
    { id: "angabe_fehlt", label: "Angabe fehlt" },
    { id: "falsch", label: "ist falsch" },
  ],
  input: [
    { id: "nicht_angenommen", label: "richtige Antwort nicht angenommen" },
    { id: "nicht_eingebbar", label: "lässt sich nicht eingeben" },
  ],
  hint: [
    { id: "hilft_nicht", label: "hilft mir nicht" },
    { id: "unklar", label: "verstehe ich nicht" },
    { id: "verraet_zu_viel", label: "verrät zu viel" },
  ],
  feedback: [
    { id: "passt_nicht", label: "passt nicht zu meiner Antwort" },
    { id: "unklar", label: "verstehe ich nicht" },
  ],
  solution: [
    { id: "unklar", label: "verstehe ich nicht" },
    { id: "falsch", label: "ist falsch" },
    { id: "schritt_fehlt", label: "Schritt fehlt" },
  ],
};

/** Alle Urteil-ids (für CHECK in der Datenbank und Prüfungen) */
export const REPORT_VERDICT_IDS: readonly ReportVerdict[] = ["unklar", "angabe_fehlt", "falsch", "nicht_angenommen", "nicht_eingebbar", "hilft_nicht", "verraet_zu_viel", "passt_nicht", "schritt_fehlt"];

/** Anzeigetext eines Urteils (gilt für alle Bereiche gleich) */
export const VERDICT_LABEL: Record<ReportVerdict, string> = {
  unklar: "verstehe ich nicht", angabe_fehlt: "Angabe fehlt", falsch: "ist falsch",
  nicht_angenommen: "richtige Antwort nicht angenommen", nicht_eingebbar: "lässt sich nicht eingeben",
  hilft_nicht: "hilft mir nicht", verraet_zu_viel: "verrät zu viel", passt_nicht: "passt nicht zu meiner Antwort", schritt_fehlt: "Schritt fehlt",
};

/** Die Urteile eines Bereichs (leer bei „other“ und bei unbekanntem Bereich) */
export function verdictsFor(category: string): readonly { id: ReportVerdict; label: string }[] {
  return category in REPORT_VERDICTS ? REPORT_VERDICTS[category as keyof typeof REPORT_VERDICTS] : [];
}

export type FeedbackCategory = "bug" | "idea" | "other";
export const FEEDBACK_CATEGORIES: readonly FeedbackCategory[] = ["bug", "idea", "other"];

/** Was automatisch mitgeschickt wird (serverseitig geprüft und gekürzt; keine IP) */
export interface FeedbackContext {
  /** Adresse (#/…) beim Absenden; „mcp“ bei Rückmeldungen über MCP */
  route: string;
  pageTitle?: string;
  viewport?: { w: number; h: number };
  userAgent?: string;
  appVersion?: string;
}

export interface NewFeedback {
  category: FeedbackCategory;
  /** 3–1000 Zeichen */
  comment: string;
  context: Partial<FeedbackContext>;
}

export type ReportKind = "report" | "suggestion" | "feedback";
export type ReportStatus = "neu" | "erledigt" | "geplant" | "umgesetzt" | "abgelehnt";
export const REPORT_STATUSES: Record<ReportKind, readonly ReportStatus[]> = {
  report: ["neu", "erledigt"],
  suggestion: ["neu", "geplant", "umgesetzt", "abgelehnt"],
  feedback: ["neu", "erledigt"],
};

/** Stand einer Rückmeldung aus Sicht der meldenden Person (Ticket) */
export type ReporterStatus = "neu" | "in_bearbeitung" | "erledigt" | "nicht_geaendert";
export const REPORTER_STATUSES: readonly ReporterStatus[] = ["neu", "in_bearbeitung", "erledigt", "nicht_geaendert"];
export const REPORTER_STATUS_LABEL: Record<ReporterStatus, string> = { neu: "Neu", in_bearbeitung: "In Bearbeitung", erledigt: "Erledigt", nicht_geaendert: "Nicht geändert" };
export const MESSAGE_MAX = 1000;

/** Eine Nachricht im Verlauf: von Lehrkraft/Admin („staff“) oder der meldenden Person („reporter“); „confirm“ = Antwort auf „Passt es jetzt?“ (ok) */
export interface ReportMessage {
  id: string;
  createdAt: string;
  side: "staff" | "reporter";
  kind: "reply" | "confirm";
  ok: boolean | null;
  authorName: string | null;
  text: string;
}

/** Antwort von Lehrkraft/Admin: Text und/oder neuer Stand für die Person */
export interface ReportReply { text?: string; status?: ReporterStatus }

/** Stand einer Aufgaben-Meldung aus Sicht der Lehrkräfte */
export type TeacherReportStatus = "neu" | "gesehen" | "erledigt";
export const TEACHER_REPORT_STATUSES: readonly TeacherReportStatus[] = ["neu", "gesehen", "erledigt"];

// Anhänge an „Aufgabentyp vorschlagen“ (kern/server/suggestion-attachments.ts): PDFs und Bilder, Art nach Inhalt erkannt
export type ReportAttachmentMime = "application/pdf" | "image/png" | "image/jpeg" | "image/webp" | "image/gif" | "image/heic";
export interface ReportAttachment {
  id: string;
  /** gesäuberter Dateiname, Endung passend zur erkannten Art */
  name: string;
  mime: ReportAttachmentMime;
  bytes: number;
}
/** Adresse zum Ansehen bzw. Herunterladen (nur Admins und die Lehrkraft, die die Datei hochgeladen hat) */
export const attachmentUrl = (id: string, download = false) => `/api/reports/attachments/${encodeURIComponent(id)}${download ? "?download=1" : ""}`;
