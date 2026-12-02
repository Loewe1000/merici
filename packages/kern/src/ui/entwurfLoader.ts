// Liste der Veröffentlichten (Entwürfe, die ein Admin für alle freigegeben hat) vom Server holen: GET /api/content/published
// (öffentlich, klein). Beim Start, danach beim Zurückkehren in den Tab (höchstens alle 30 s). Scheitert der Abruf, bleibt der
// letzte Stand; ohne Stand bleiben Entwürfe verborgen. Bewusst NICHT im Werkstatt-Paket und nicht im localStorage.
import { api } from "@app/src/api";
import { setPublishedList } from "../content/entwurf";

const MIN_GAP_MS = 30_000;
let last = 0;
let running: Promise<void> | null = null;

/** Liste laden (höchstens ein Abruf zugleich; `force` ignoriert den Abstand) */
export function loadPublishedContent(force = false): Promise<void> {
  if (running) return running;
  if (!force && Date.now() - last < MIN_GAP_MS) return Promise.resolve();
  last = Date.now();
  running = api.contentPublished()
    .then((list) => setPublishedList(list))
    .catch(() => { last = 0; /* nächster Versuch beim nächsten Fokus */ })
    .finally(() => { running = null; });
  return running;
}

let watching = false;
/** Beim Zurückkehren in den Tab neu laden (einmal einrichten) */
export function watchPublishedContent(): void {
  if (watching || typeof document === "undefined") return;
  watching = true;
  const check = () => { if (document.visibilityState === "visible") void loadPublishedContent(); };
  document.addEventListener("visibilitychange", check);
  window.addEventListener("focus", check);
}
