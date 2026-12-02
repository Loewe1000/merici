// Abmelde-Link ohne Anmeldung: signiertes Token „<Nutzer-ID>.<Art>.<Signatur>“ (HMAC-SHA256 mit dem Server-Geheimnis).
// Die Nutzer-ID ist eine zufällige UUID ohne Personenbezug; ohne gültige Signatur passiert nichts.

import crypto from "node:crypto";
import { isMailKind, type MailKind } from "./prefs.ts";

export type UnsubscribeKind = MailKind | "alle";

const sign = (secret: string, userId: string, kind: string) =>
  crypto.createHmac("sha256", secret).update(`mail-abmelden|${userId}|${kind}`).digest("base64url").slice(0, 32);

export function unsubscribeToken(secret: string, userId: string, kind: UnsubscribeKind): string {
  return `${userId}.${kind}.${sign(secret, userId, kind)}`;
}

export function verifyUnsubscribe(secret: string, token: unknown): { userId: string; kind: UnsubscribeKind } | null {
  if (typeof token !== "string" || token.length > 200) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [userId, kind, sig] = parts as [string, string, string];
  if (!/^[0-9a-zA-Z-]{1,64}$/.test(userId) || !(kind === "alle" || isMailKind(kind))) return null;
  const expected = Buffer.from(sign(secret, userId, kind));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) return null;
  return { userId, kind };
}

export const unsubscribeUrl = (publicUrl: string, secret: string, userId: string, kind: UnsubscribeKind) =>
  `${publicUrl}/mail/abmelden?t=${encodeURIComponent(unsubscribeToken(secret, userId, kind))}`;
