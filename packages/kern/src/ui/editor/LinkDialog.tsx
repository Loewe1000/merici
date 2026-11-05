// Öffentlicher Link (ohne Anmeldung, ohne Speichern) für eine Aufgabenserie bzw. einen Trainingsplan – aus dem Menü
// des Editors. Wirksam wird die Änderung mit „Speichern“.
import { useState } from "react";
import { ExternalLink, QrCode } from "lucide-react";
import { Dialog } from "../common";
import { CopyLinkButton, QrDialog, slugify } from "../TeacherSheets";

const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const slugOk = (slug: string | null) => !!slug && slug.length >= 3 && slug.length <= 60 && SLUG_PATTERN.test(slug);

export function LinkDialog({ title, published, slug, prefix, url, live, savedHint, onChange, onClose }: {
  title: string;
  published: boolean;
  slug: string;
  /** z. B. „…/#/blatt/“ */
  prefix: string;
  /** vollständige Adresse (nur wenn gespeichert und öffentlich) */
  url: string | null;
  /** Adresse zum Ansehen (gespeichert und öffentlich) */
  live: string | null;
  savedHint: boolean;
  onChange: (change: { published?: boolean; slug?: string }) => void;
  onClose: () => void;
}) {
  const [qr, setQr] = useState(false);
  const ok = !published || slugOk(slug);
  return (
    <Dialog title="Öffentlicher Link" onClose={onClose}>
      <label className="toggle-field">
        <input type="checkbox" checked={published} onChange={(event) => onChange({ published: event.target.checked, slug: slug || slugify(title) })} />
        <span><strong>Öffentlich teilen</strong>. Auch ohne Anmeldung übbar, es wird nichts gespeichert</span>
      </label>
      {published && (
        <label className="field">
          <span>Adresse</span>
          <span className="slug-field">
            <span className="slug-prefix">{prefix}</span>
            <input value={slug} maxLength={60} aria-invalid={!ok} onChange={(event) => onChange({ slug: event.target.value.toLowerCase().replace(/\s+/g, "-") })} />
          </span>
          {!ok && <span className="small-print field-error">Nur Kleinbuchstaben a–z, Ziffern und einzelne Bindestriche (3–60 Zeichen).</span>}
        </label>
      )}
      {savedHint && <p className="muted small-print">Wird mit „Speichern“ übernommen.</p>}
      {url && live && (
        <div className="editor-actions">
          <a className="button secondary small" href={live} target="_blank" rel="noopener"><ExternalLink size={18} aria-hidden="true" /> Ansehen</a>
          <CopyLinkButton slug={slug} url={url} />
          <button type="button" className="button secondary small" onClick={() => setQr(true)}><QrCode size={18} aria-hidden="true" /> QR-Code</button>
        </div>
      )}
      {qr && url && <QrDialog sheet={{ slug, title }} url={url} onClose={() => setQr(false)} />}
    </Dialog>
  );
}
