// Anhänge an „Aufgabentyp vorschlagen“ (Kern, für alle Apps): Dateien wählen oder hineinziehen, mehrere, Vorschau mit Entfernen-Knopf.
// Jede Datei geht sofort einzeln an den Server (JSON mit Base64, kern/server/suggestion-attachments.ts); beim Absenden des
// Vorschlags schickt der Dialog nur die IDs mit. Wer abbricht, ruft discard(): die schon hochgeladenen Dateien werden gelöscht.
// Die Grenzen hier sind nur Bequemlichkeit, der Server prüft selbst (Dateiart nach Inhalt, Größe, Anzahl).
import { useCallback, useEffect, useRef, useState, type DragEvent } from "react";
import { FileText, ImageIcon, Paperclip, X } from "lucide-react";
import { apiRequest, errorMessage } from "@app/src/api";
import type { ReportAttachment } from "../shared/reports";

export const MAX_FILES = 5;
export const MAX_FILE_MB = 10;
const ACCEPT = "application/pdf,image/png,image/jpeg,image/webp,image/gif,image/heic,image/heif,.pdf,.png,.jpg,.jpeg,.webp,.gif,.heic,.heif";
const ALLOWED_EXT = /\.(pdf|png|jpe?g|webp|gif|heic|heif)$/i;

export interface PendingFile {
  /** lokale Kennung (vor und nach dem Hochladen gleich) */
  key: string;
  name: string;
  bytes: number;
  /** Vorschaubild (nur Bilder, die der Browser anzeigen kann) */
  preview: string | null;
  isPdf: boolean;
  state: "uploading" | "done" | "error";
  error?: string;
  /** vom Server, sobald hochgeladen */
  attachment?: ReportAttachment;
}

let counter = 0;

/** Zustand der Anhänge eines Vorschlags */
export function useSuggestAttachments() {
  const [files, setFiles] = useState<PendingFile[]>([]);
  const filesRef = useRef(files);
  filesRef.current = files;

  // Vorschaubilder beim Schließen freigeben
  useEffect(() => () => { for (const file of filesRef.current) if (file.preview) URL.revokeObjectURL(file.preview); }, []);

  const update = (key: string, change: Partial<PendingFile>) => setFiles((list) => list.map((item) => (item.key === key ? { ...item, ...change } : item)));

  const add = useCallback((picked: File[]): string | null => {
    const room = MAX_FILES - filesRef.current.filter((item) => item.state !== "error").length;
    let problem: string | null = null;
    const accepted: File[] = [];
    for (const file of picked) {
      if (accepted.length >= room) { problem = `Höchstens ${MAX_FILES} Dateien je Vorschlag.`; break; }
      if (!(file.type.startsWith("image/") || file.type === "application/pdf" || ALLOWED_EXT.test(file.name))) { problem = `„${file.name}“ ist kein PDF und kein Bild.`; continue; }
      if (file.size > MAX_FILE_MB * 1024 * 1024) { problem = `„${file.name}“ ist größer als ${MAX_FILE_MB} MB.`; continue; }
      if (file.size === 0) { problem = `„${file.name}“ ist leer.`; continue; }
      accepted.push(file);
    }
    for (const file of accepted) {
      const key = `f${++counter}`;
      const heic = /heic|heif/i.test(file.type) || /\.(heic|heif)$/i.test(file.name);
      const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
      const preview = !isPdf && !heic && file.type.startsWith("image/") ? URL.createObjectURL(file) : null;
      setFiles((list) => [...list, { key, name: file.name, bytes: file.size, preview, isPdf, state: "uploading" }]);
      void readBase64(file)
        .then((data) => apiRequest<ReportAttachment>("POST", "/api/reports/suggestions/attachments", { name: file.name, data }))
        .then((attachment) => {
          // inzwischen entfernt: gleich wieder löschen
          if (!filesRef.current.some((item) => item.key === key)) { void apiRequest("DELETE", `/api/reports/suggestions/attachments/${encodeURIComponent(attachment.id)}`).catch(() => undefined); return; }
          update(key, { state: "done", attachment, name: attachment.name });
        })
        .catch((err) => update(key, { state: "error", error: errorMessage(err) }));
    }
    return problem;
  }, []);

  const remove = useCallback((key: string) => {
    const file = filesRef.current.find((item) => item.key === key);
    if (!file) return;
    if (file.preview) URL.revokeObjectURL(file.preview);
    setFiles((list) => list.filter((item) => item.key !== key));
    if (file.attachment) void apiRequest("DELETE", `/api/reports/suggestions/attachments/${encodeURIComponent(file.attachment.id)}`).catch(() => undefined);
  }, []);

  /** Abbrechen: hochgeladene, nicht abgeschickte Dateien löschen (sonst räumt der Server sie nach einem Tag weg) */
  const discard = useCallback(() => {
    for (const file of filesRef.current) {
      if (file.attachment) void apiRequest("DELETE", `/api/reports/suggestions/attachments/${encodeURIComponent(file.attachment.id)}`).catch(() => undefined);
    }
  }, []);

  const ids = files.flatMap((item) => (item.state === "done" && item.attachment ? [item.attachment.id] : []));
  const uploading = files.some((item) => item.state === "uploading");
  const failed = files.some((item) => item.state === "error");
  return { files, add, remove, discard, ids, uploading, failed };
}

export type SuggestAttachmentsState = ReturnType<typeof useSuggestAttachments>;

function readBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).replace(/^data:[^,]*,/, ""));
    reader.onerror = () => reject(new Error(`„${file.name}“ lässt sich nicht lesen.`));
    reader.readAsDataURL(file);
  });
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} MB`;
}

/** Feld im Dialog: Ablagefläche zum Hineinziehen, Knopf zum Wählen, Liste mit Vorschau und Entfernen */
export function SuggestAttachments({ state }: { state: SuggestAttachmentsState }) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const full = state.files.filter((item) => item.state !== "error").length >= MAX_FILES;

  const take = (list: FileList | null) => {
    if (!list?.length) return;
    setProblem(state.add([...list]));
  };
  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setOver(false);
    take(event.dataTransfer.files);
  };

  return (
    <div className="field">
      <span>Dateien <span className="muted">(optional, PDF oder Bild, je höchstens {MAX_FILE_MB} MB)</span></span>
      <div
        className={"suggest-drop" + (over ? " over" : "") + (full ? " full" : "")}
        onDragOver={(event) => { event.preventDefault(); if (!full) setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
      >
        <button type="button" className="button secondary small" disabled={full} onClick={() => input.current?.click()}>
          <Paperclip size={16} aria-hidden="true" /> Dateien wählen
        </button>
        <span className="muted">{full ? `Mehr als ${MAX_FILES} Dateien gehen nicht.` : "oder hierher ziehen"}</span>
        <input
          ref={input}
          type="file"
          accept={ACCEPT}
          multiple
          hidden
          onChange={(event) => { take(event.target.files); event.target.value = ""; }}
        />
      </div>
      {problem && <p className="report-problem" role="alert">{problem}</p>}
      {state.files.length > 0 && (
        <ul className="suggest-files">
          {state.files.map((file) => (
            <li key={file.key} className={"suggest-file " + file.state}>
              <span className="suggest-file-thumb" aria-hidden="true">
                {file.preview ? <img src={file.preview} alt="" /> : file.isPdf ? <FileText size={22} /> : <ImageIcon size={22} />}
              </span>
              <span className="suggest-file-text">
                <span className="suggest-file-name">{file.name}</span>
                <span className="muted">
                  {file.state === "uploading" ? "Wird hochgeladen …" : file.state === "error" ? file.error : formatBytes(file.attachment?.bytes ?? file.bytes)}
                </span>
              </span>
              <button type="button" className="icon-button" aria-label={`${file.name} entfernen`} title="Entfernen" onClick={() => state.remove(file.key)}>
                <X size={18} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
