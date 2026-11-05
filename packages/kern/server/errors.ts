// Fehler mit HTTP-Status und deutscher Meldung (wird in app.ts zu { error } umgewandelt).

import type { Context } from "hono";

export class HttpError extends Error {
  /** `extra`: weitere Felder im JSON-Body neben `error` (z. B. conflict bei Versionskonflikten) */
  constructor(public status: 400 | 401 | 403 | 404 | 409 | 413 | 415 | 422 | 429 | 500 | 503, message: string, public extra?: Record<string, unknown>) {
    super(message);
  }
}

/** JSON-Objekt aus dem Anfragetext (400 bei kaputtem JSON oder wenn es kein Objekt ist) */
export async function readJson(c: Context): Promise<Record<string, unknown>> {
  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    throw new HttpError(400, "Die Anfrage enthält kein gültiges JSON.");
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new HttpError(400, "Die Anfrage enthält kein gültiges JSON-Objekt.");
  return body as Record<string, unknown>;
}
