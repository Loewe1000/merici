// Anfragen an /api/spiele (Server: packages/kern/server/spiele.ts).
import { userHeaders } from "@app/src/api";

export interface RaumSicht {
  id: string;
  code: string;
  spiel: string;
  variante: string;
  sitz: 0 | 1;
  gegner: string | null;
  stand: unknown;
  /** Nummer der Partie in diesem Raum */
  partie: number;
  /** Wunsch nach einer neuen Partie: [ich, Gegenüber] */
  nochmal: [boolean, boolean];
  fassung: number;
  verlassen: boolean;
}
export interface OffenerRaum { id: string; code: string; spiel: string; variante: string; gastgeber: string }
export interface Bestwerte { sterne: Record<string, number>; siegeZuZweit: Record<string, number> }

async function anfrage<T>(method: "GET" | "POST", path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch("/api/spiele" + path, {
      method,
      credentials: "same-origin",
      headers: body === undefined ? { Accept: "application/json", ...userHeaders() } : { Accept: "application/json", "Content-Type": "application/json", ...userHeaders() },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error("Keine Verbindung zum Server. Prüfe das WLAN.");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error((data as { error?: string } | null)?.error ?? "Das hat nicht geklappt.");
  return data as T;
}

export const spieleApi = {
  neu: (spiel: string, variante: string) => anfrage<RaumSicht>("POST", "/raeume", { spiel, variante }),
  offen: (spiel: string) => anfrage<{ raeume: OffenerRaum[] }>("GET", "/raeume/offen?spiel=" + encodeURIComponent(spiel)),
  beitreten: (ziel: { code?: string; id?: string }) => anfrage<RaumSicht>("POST", "/raeume/beitreten", ziel),
  raum: (id: string, v: number) => anfrage<RaumSicht>("GET", `/raeume/${encodeURIComponent(id)}?v=${v}`),
  zug: (id: string, zug: unknown) => anfrage<RaumSicht>("POST", `/raeume/${encodeURIComponent(id)}/zug`, { zug }),
  nochmal: (id: string) => anfrage<RaumSicht>("POST", `/raeume/${encodeURIComponent(id)}/nochmal`),
  verlassen: (id: string) => anfrage<{ ok: true }>("POST", `/raeume/${encodeURIComponent(id)}/verlassen`),
  ergebnis: (spiel: string, variante: string, stufe: number, gewonnen: boolean) => anfrage<Bestwerte>("POST", "/ergebnis", { spiel, variante, stufe, gewonnen }),
  bestwerte: (spiel: string) => anfrage<Bestwerte>("GET", "/bestwerte?spiel=" + encodeURIComponent(spiel)),
};
