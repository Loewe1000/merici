// Geheimnisse verschlüsselt in der Datenbank ablegen (AES-256-GCM). Der Schlüssel wird per HKDF aus dem Server-Geheimnis
// (SESSION_SECRET bzw. dem in der Datenbank abgelegten Zufallsgeheimnis) abgeleitet, mit eigenem Salz je Zweck: ein Wert
// für einen Zweck lässt sich nicht mit dem Schlüssel eines anderen öffnen. Format wie bei den KI-Schlüsseln
// (luecken/server/workshop-ai.ts): „v1:<iv>:<tag>:<daten>“, alles Base64.
//
// ACHTUNG: Zweck und Salz nie ändern, sobald Werte gespeichert sind (sonst sind sie unlesbar und müssen neu eingetragen werden).

import crypto from "node:crypto";

export interface SecretBox {
  seal(plain: string): string;
  /** null: kaputt, fremdes Format oder anderes Server-Geheimnis (dann neu eintragen) */
  open(stored: string): string | null;
}

/** Salz je Zweck; fest, damit gespeicherte Werte lesbar bleiben */
const SALTS: Record<string, string> = {
  "sso-client-secret": "schulplattform/sso-client-secret/v1",
};

function keyFor(serverSecret: string, purpose: string): Buffer {
  const salt = SALTS[purpose] ?? `schulplattform/${purpose}/v1`;
  return Buffer.from(crypto.hkdfSync("sha256", serverSecret, salt, purpose, 32));
}

export function secretBox(serverSecret: string, purpose: string): SecretBox {
  if (!serverSecret) throw new Error("Server-Geheimnis fehlt");
  const key = keyFor(serverSecret, purpose);
  return {
    seal(plain) {
      const iv = crypto.randomBytes(12);
      const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
      const data = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
      return ["v1", iv.toString("base64"), cipher.getAuthTag().toString("base64"), data.toString("base64")].join(":");
    },
    open(stored) {
      const [version, iv, tag, data] = stored.split(":");
      if (version !== "v1" || !iv || !tag || data === undefined) return null;
      try {
        const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(iv, "base64"));
        decipher.setAuthTag(Buffer.from(tag, "base64"));
        return Buffer.concat([decipher.update(Buffer.from(data, "base64")), decipher.final()]).toString("utf8");
      } catch {
        return null;
      }
    },
  };
}
