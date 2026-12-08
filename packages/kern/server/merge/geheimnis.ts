// Geheimnisprobe je Fach vor dem Umzug in die Gesamtdatei. Verschlüsselt in der Datenbank liegen (je Fach mit dessen Server-Geheimnis):
// - meta „push_vapid“ (secret-box, Zweck „push-vapid“),
// - sso_providers.secret_enc (secret-box, Zweck „sso-client-secret“),
// - app_settings „ai.key.chat“ / „ai.key.image“ (HKDF mit dem KI-Salz des Fachs, Info „ai-keys“, luecken/server/workshop-ai.ts).
// Das Geheimnis, mit dem das Fach im gemeinsamen Container startet: FACH__SESSION_SECRET, sonst SESSION_SECRET, sonst meta „generated_secret“
// (wie resolveSecret in apps/*/server/db.ts). Lässt sich ein vorhandener Wert damit nicht öffnen, wären Anmeldung über IServ, KI-Schlüssel
// oder Mitteilungen nach dem Umzug kaputt: dann bricht die Migration ab (außer ausdrücklich bestätigt). Werte werden nie ausgegeben.

import crypto from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { secretBox } from "../secret-box.ts";
import { fachEnv, fachInfo } from "./faecher.ts";

export interface GeheimnisErgebnis {
  fach: string;
  quelle: "env" | "datenbank" | "keins";
  /** Fingerabdruck (die ersten 12 Zeichen von SHA-256) des verwendeten Geheimnisses, nie das Geheimnis selbst */
  fingerabdruck: string | null;
  geprueft: { wert: string; ok: boolean }[];
  warnungen: string[];
  ok: boolean;
}

const q = (name: string) => `"${name.replace(/"/g, '""')}"`;

function oeffneKi(secret: string, salz: string, stored: string): string | null {
  const [version, iv, tag, data] = stored.split(":");
  if (version !== "v1" || !iv || !tag || !data) return null;
  try {
    const key = Buffer.from(crypto.hkdfSync("sha256", secret, salz, "ai-keys", 32));
    const d = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(iv, "base64"));
    d.setAuthTag(Buffer.from(tag, "base64"));
    return Buffer.concat([d.update(Buffer.from(data, "base64")), d.final()]).toString("utf8");
  } catch {
    return null;
  }
}

/**
 * Prüft die Datenbank eines Fachs (Schema `schema`, Tabellen mit `praefix` bzw. ohne) gegen das Geheimnis aus `env`.
 * Liest nur, schreibt nichts.
 */
export function pruefeGeheimnis(db: DatabaseSync, opts: { fach: string; schema: string; praefix?: string; env: NodeJS.ProcessEnv }): GeheimnisErgebnis {
  const { fach, schema } = opts;
  const p = opts.praefix ?? "";
  const t = (name: string) => `${schema}.${q(p + name)}`;
  const gibt = (name: string) => !!db.prepare(`SELECT 1 FROM ${schema}.sqlite_master WHERE type = 'table' AND name = ?`).get(p + name);
  const meta = (key: string) => (gibt("meta") ? (db.prepare(`SELECT value FROM ${t("meta")} WHERE key = ?`).get(key) as { value: string } | undefined)?.value : undefined);

  const env = fachEnv(fach, opts.env);
  const ausEnv = env.SESSION_SECRET?.trim() || "";
  const gespeichert = meta("generated_secret") ?? "";
  const secret = ausEnv || gespeichert;
  const quelle: GeheimnisErgebnis["quelle"] = ausEnv ? "env" : gespeichert ? "datenbank" : "keins";
  const warnungen: string[] = [];
  if (ausEnv && gespeichert && ausEnv !== gespeichert)
    warnungen.push("Neben dem Geheimnis aus der Umgebung liegt ein selbst erzeugtes in der Datenbank (früher ohne SESSION_SECRET gestartet). Es gilt das aus der Umgebung.");

  const geprueft: { wert: string; ok: boolean }[] = [];
  const probe = (wert: string, oeffnen: () => string | null) => geprueft.push({ wert, ok: !!secret && oeffnen() !== null });

  const vapid = meta("push_vapid");
  if (vapid) probe("meta.push_vapid", () => secretBox(secret, "push-vapid").open(vapid));
  if (gibt("sso_providers")) {
    const rows = db.prepare(`SELECT id, secret_enc FROM ${t("sso_providers")} WHERE secret_enc IS NOT NULL AND secret_enc <> ''`).all() as { id: string; secret_enc: string }[];
    for (const r of rows) probe(`sso_providers[${r.id}].secret_enc`, () => secretBox(secret, "sso-client-secret").open(r.secret_enc));
  }
  if (gibt("app_settings")) {
    const salz = fachInfo(fach).aiSalz;
    const rows = db.prepare(`SELECT key, value FROM ${t("app_settings")} WHERE key IN ('ai.key.chat', 'ai.key.image') AND value <> ''`).all() as { key: string; value: string }[];
    for (const r of rows) probe(`app_settings.${r.key}`, () => oeffneKi(secret, salz, r.value));
  }
  if (!secret && !geprueft.length) warnungen.push("Kein Geheimnis vorhanden; das Fach erzeugt beim ersten Start eins.");

  return {
    fach,
    quelle,
    fingerabdruck: secret ? crypto.createHash("sha256").update(secret).digest("hex").slice(0, 12) : null,
    geprueft,
    warnungen,
    ok: geprueft.every((g) => g.ok),
  };
}
