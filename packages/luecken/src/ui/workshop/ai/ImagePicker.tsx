// Bild für eine Übung wählen: eigene Bilder, hochladen (PNG/JPEG/WebP, wird verkleinert) oder mit KI erzeugen.
// Zum Übernehmen ist eine Bildbeschreibung (alt) Pflicht – Kinder mit Screenreader brauchen sie, und sie steht im Bild-Knoten der Vorlage.
import { useCallback, useEffect, useRef, useState } from "react";
import { Check, ImagePlus, Images, Sparkles, Trash2, Upload } from "lucide-react";
import type { AiUsageInfo, WorkshopImageInfo } from "@app/src/shared/api-types";
import { api, errorMessage } from "@app/src/api";
import { ConfirmDialog, Dialog, ErrorBox, Loading } from "@schule/kern/src/ui/common";
import { useUngespeichert } from "@schule/kern/src/ui/ungespeichert";
import { UsageLine } from "./WorkshopChat";
import "./ai.css";

type Tab = "mine" | "upload" | "ai";
const MAX_BYTES = 2 * 1024 * 1024;
/** Originale bis zu dieser Größe werden verkleinert (Handyfotos sind oft 4–8 MB); größere gar nicht erst geladen */
const MAX_SOURCE_BYTES = 25 * 1024 * 1024;
/** längste Kante nach dem Verkleinern */
const MAX_EDGE = 2000;
const SIZES = [
  { id: "1024x1024", label: "Quadratisch" },
  { id: "1536x1024", label: "Quer" },
  { id: "1024x1536", label: "Hoch" },
] as const;

const blobToBase64 = (blob: Blob) => new Promise<string>((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
  reader.onerror = () => reject(new Error("Die Datei konnte nicht gelesen werden."));
  reader.readAsDataURL(blob);
});
const canvasBlob = (canvas: HTMLCanvasElement, type: string, quality?: number) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

/**
 * Bild zum Hochladen vorbereiten: Der Server entfernt die Metadaten (auch die EXIF-Drehung), Handyfotos stünden dann auf der
 * Seite. Darum wird die Drehung hier angewendet (imageOrientation "from-image"), das Bild auf höchstens 2000 Pixel Kantenlänge
 * verkleinert und neu kodiert: JPEG (0,9), bei Transparenz PNG. Ist das Ergebnis noch über 2 MB, geht es schrittweise kleiner.
 */
export async function prepareImage(file: File): Promise<string> {
  let bitmap: ImageBitmap;
  try { bitmap = await createImageBitmap(file, { imageOrientation: "from-image" }); } catch { throw new Error("Das Bild konnte nicht gelesen werden. Ist die Datei beschädigt?"); }
  try {
    let scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
    let transparent: boolean | null = null;
    for (let round = 0; round < 6; round++) {
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Das Bild konnte nicht verarbeitet werden.");
      if (transparent === null) {
        // Durchsichtigkeit nur bei PNG/WebP prüfen (JPEG hat keine)
        ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        transparent = false;
        if (file.type !== "image/jpeg") {
          const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
          for (let i = 3; i < pixels.length; i += 4) if (pixels[i] < 255) { transparent = true; break; }
        }
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (!transparent) { ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, canvas.width, canvas.height); }
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const quality = round < 2 ? 0.9 : 0.8;
      const blob = await canvasBlob(canvas, transparent ? "image/png" : "image/jpeg", transparent ? undefined : quality);
      if (!blob) throw new Error("Das Bild konnte nicht verarbeitet werden.");
      if (blob.size <= MAX_BYTES) return blobToBase64(blob);
      scale *= 0.75;
    }
    throw new Error("Das Bild ist auch verkleinert noch größer als 2 MB. Bitte wähle ein einfacheres Bild.");
  } finally { bitmap.close(); }
}

export function ImagePicker({ onPick, onClose }: { onPick: (src: string, alt: string) => void; onClose: () => void }) {
  const [tab, setTab] = useState<Tab>("mine");
  const [images, setImages] = useState<WorkshopImageInfo[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<WorkshopImageInfo | null>(null);
  const [alt, setAlt] = useState("");
  const [deleting, setDeleting] = useState<WorkshopImageInfo | null>(null);

  const reload = useCallback(async () => {
    setError(null);
    try { setImages(await api.workshopImages()); } catch (err) { setError(errorMessage(err)); setImages([]); }
  }, []);
  useEffect(() => { void reload(); }, [reload]);

  function choose(image: WorkshopImageInfo) {
    setSelected(image);
    setAlt("");
    setTab("mine");
    setImages((list) => (list && !list.some((i) => i.id === image.id) ? [image, ...list] : list));
  }

  async function remove(image: WorkshopImageInfo) {
    setDeleting(null);
    try {
      await api.deleteWorkshopImage(image.id);
      setImages((list) => (list ?? []).filter((i) => i.id !== image.id));
      if (selected?.id === image.id) setSelected(null);
    } catch (err) { setError(errorMessage(err)); }
  }

  const ready = !!selected && alt.trim().length >= 3;

  return (
    <Dialog
      title="Bild einfügen" wide className="ai-picker" onClose={onClose}
      actions={<>
        <button type="button" className="button secondary" onClick={onClose}>Abbrechen</button>
        <button type="button" className="button primary" disabled={!ready} onClick={() => selected && onPick(selected.src, alt.trim())}><Check size={20} aria-hidden="true" /> Übernehmen</button>
      </>}
    >
      <div className="seg ai-tabs" role="group" aria-label="Bildquelle">
        <button type="button" className={tab === "mine" ? "on" : ""} aria-pressed={tab === "mine"} onClick={() => setTab("mine")}><Images size={18} aria-hidden="true" /> Meine Bilder</button>
        <button type="button" className={tab === "upload" ? "on" : ""} aria-pressed={tab === "upload"} onClick={() => setTab("upload")}><Upload size={18} aria-hidden="true" /> Hochladen</button>
        <button type="button" className={tab === "ai" ? "on" : ""} aria-pressed={tab === "ai"} onClick={() => setTab("ai")}><Sparkles size={18} aria-hidden="true" /> Mit KI erzeugen</button>
      </div>
      {error && <ErrorBox message={error} />}

      {tab === "mine" && (
        images === null ? <Loading /> : images.length === 0 ? (
          <p className="muted ai-empty">Noch keine Bilder. Lade eines hoch oder lass die KI eines erzeugen.</p>
        ) : (
          <ul className="ai-gallery">
            {images.map((image) => (
              <li key={image.id}>
                <button type="button" className={"ai-thumb" + (selected?.id === image.id ? " on" : "")} aria-pressed={selected?.id === image.id} onClick={() => { setSelected(image); setAlt(""); }} title={image.prompt ?? "Hochgeladenes Bild"}>
                  <img src={image.src} alt={image.prompt ?? "Bild aus der Bildersammlung"} loading="lazy" />
                </button>
              </li>
            ))}
          </ul>
        )
      )}
      {tab === "upload" && <UploadTab onDone={choose} onError={setError} />}
      {tab === "ai" && <GenerateTab onDone={choose} onError={setError} />}

      {selected && tab === "mine" && (
        <div className="ai-chosen">
          <img src={selected.src} alt="" className="ai-chosen-img" />
          <div className="ai-chosen-side">
            <label className="field">
              <span>Bildbeschreibung (Pflicht)</span>
              <input value={alt} maxLength={300} onChange={(event) => setAlt(event.target.value)} placeholder="Was ist auf dem Bild zu sehen? (für Screenreader)" aria-describedby="ai-alt-hint" />
            </label>
            <p id="ai-alt-hint" className="muted small-print">Beschreibe das Bild so, dass man die Aufgabe auch ohne Bild versteht. Keine Lösung verraten.</p>
            <button type="button" className="button secondary small ai-delete" onClick={() => setDeleting(selected)}><Trash2 size={16} aria-hidden="true" /> Bild löschen</button>
          </div>
        </div>
      )}
      {deleting && <ConfirmDialog title="Bild löschen?" text="Das Bild wird endgültig gelöscht. Bilder, die in einer Übung stehen, lassen sich nicht löschen." confirmLabel="Löschen" danger onConfirm={() => void remove(deleting)} onCancel={() => setDeleting(null)} />}
    </Dialog>
  );
}

function UploadTab({ onDone, onError }: { onDone: (image: WorkshopImageInfo) => void; onError: (message: string | null) => void }) {
  const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  async function upload(chosen: File | undefined) {
    onError(null);
    if (!chosen) return;
    if (!/^image\/(png|jpeg|webp)$/.test(chosen.type)) return onError("Bitte ein Bild als PNG, JPEG oder WebP wählen.");
    if (chosen.size > MAX_SOURCE_BYTES) return onError("Die Datei ist größer als 25 MB. Bitte verkleinere das Bild zuerst.");
    setBusy(true);
    try {
      const data = await prepareImage(chosen);
      onDone(await api.uploadWorkshopImage(data));
    } catch (err) { onError(errorMessage(err)); } finally { setBusy(false); if (file.current) file.current.value = ""; }
  }

  return (
    <div className="ai-upload">
      <label className="field">
        <span>Bilddatei (PNG, JPEG oder WebP)</span>
        <input ref={file} type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={(event) => void upload(event.target.files?.[0])} />
      </label>
      {busy && <Loading text="Wird hochgeladen …" />}
      <p className="muted small-print">Lade nur Bilder hoch, die du verwenden darfst (eigene Fotos und Zeichnungen, freie Lizenzen). Bitte keine Fotos von Schüler:innen oder Bilder mit erkennbaren Personen. Große Fotos werden beim Hochladen automatisch verkleinert und richtig gedreht.</p>
    </div>
  );
}

function GenerateTab({ onDone, onError }: { onDone: (image: WorkshopImageInfo) => void; onError: (message: string | null) => void }) {
  const [prompt, setPrompt] = useState("");
  const [size, setSize] = useState<string>("1024x1024");
  const [style, setStyle] = useState(true);
  const [transparent, setTransparent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [usage, setUsage] = useState<AiUsageInfo | null>(null);
  const [made, setMade] = useState<WorkshopImageInfo | null>(null);
  useUngespeichert(!made && prompt.trim() !== "");
  useEffect(() => { api.workshopAiUsage().then(setUsage).catch(() => undefined); }, []);
  /** laufende Erzeugung: beim Schließen des Dialogs abbrechen (der Server stoppt den KI-Aufruf) */
  const control = useRef<AbortController | null>(null);
  useEffect(() => () => control.current?.abort(), []);

  async function generate() {
    onError(null);
    setBusy(true);
    const mine = new AbortController();
    control.current = mine;
    try {
      const result = await api.generateWorkshopImage({ prompt: prompt.trim(), size, style, transparent }, mine.signal);
      setUsage(result.usage);
      setMade(result.image);
    } catch (err) {
      if (mine.signal.aborted) return;
      onError(errorMessage(err));
      api.workshopAiUsage().then(setUsage).catch(() => undefined);
    } finally { if (!mine.signal.aborted) setBusy(false); }
  }

  return (
    <div className="ai-generate">
      <label className="field">
        <span>Was soll auf dem Bild zu sehen sein?</span>
        <textarea className="plain" rows={3} maxLength={1000} value={prompt} disabled={busy} onChange={(event) => setPrompt(event.target.value)} placeholder="z. B. ein Obststand mit Äpfeln und Birnen in Kisten" />
      </label>
      <div className="ai-gen-options">
        <div className="seg" role="group" aria-label="Format">
          {SIZES.map((s) => <button key={s.id} type="button" className={size === s.id ? "on" : ""} aria-pressed={size === s.id} onClick={() => setSize(s.id)}>{s.label}</button>)}
        </div>
        <label className="ai-check-label"><input type="checkbox" checked={style} onChange={(event) => setStyle(event.target.checked)} /> Schlichte Illustration, ohne Schrift und Zahlen</label>
        <label className="ai-check-label"><input type="checkbox" checked={transparent} onChange={(event) => setTransparent(event.target.checked)} /> Transparenter Hintergrund (freigestellt)</label>
      </div>
      <div className="ai-gen-row">
        <button type="button" className="button primary" disabled={busy || prompt.trim().length < 3} onClick={() => void generate()}><ImagePlus size={20} aria-hidden="true" /> {busy ? "Wird erzeugt …" : "Bild erzeugen"}</button>
        <UsageLine usage={usage} what="image" />
      </div>
      {busy && <Loading text="Das Bild wird erzeugt. Das dauert oft eine halbe Minute …" />}
      {made && !busy && (
        <div className="ai-made">
          <img src={made.src} alt="Erzeugtes Bild (Vorschau)" className="ai-chosen-img" />
          <div className="ai-chosen-side">
            <p>Gefällt dir das Bild? Dann wähle es aus und gib ihm eine Beschreibung. Sonst erzeuge ein neues (zählt zum Kontingent).</p>
            <button type="button" className="button primary small" onClick={() => onDone(made)}><Check size={18} aria-hidden="true" /> Dieses Bild verwenden</button>
          </div>
        </div>
      )}
      <p className="muted small-print">Die Beschreibung geht an einen externen KI-Anbieter. Keine Namen oder Daten von Schüler:innen eintragen. Erzeugte Bilder werden in „Meine Bilder“ gespeichert.</p>
    </div>
  );
}
