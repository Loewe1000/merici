// Form der Anmeldecodes (Zeichenvorrat, Länge, Hash, Ablage, Berliner Kalendertag), gemeinsam für die Codes je Fach
// (login-codes.ts), die Einladungscodes (invitations.ts) und die Codes der Konto-Person (konto/codes.ts). Ohne Laufzeit-Import von @app,
// damit der Konto-Code es nutzen kann.

import crypto from "node:crypto";
import { secretBox } from "./secret-box.ts";

export const CODE_ALPHABET = "34679ACDEFHJKMNPRTWXY";
export const CODE_LENGTH = 8;
export const LONG_CODE_LENGTH = 12;

export function generateCode(length = CODE_LENGTH): string {
  let out = "";
  // gleichverteilt: crypto.randomInt verwirft intern, was nicht passt
  for (let i = 0; i < length; i++) out += CODE_ALPHABET[crypto.randomInt(CODE_ALPHABET.length)];
  return out;
}

/** „abcd efgh“, „ABCD-EFGH“ → „ABCDEFGH“ (auch 12 Zeichen); null, wenn es so keinen Code geben kann */
export function normalizeCode(input: unknown): string | null {
  if (typeof input !== "string" || input.length > 40) return null;
  const code = input.toUpperCase().replace(/[\s-]+/g, "");
  if (code.length !== CODE_LENGTH && code.length !== LONG_CODE_LENGTH) return null;
  for (const ch of code) if (!CODE_ALPHABET.includes(ch)) return null;
  return code;
}

/** in Vierergruppen: „ACDE-FH34“, „ACDE-FH34-KMNP“ */
export const formatCode = (code: string) => code.match(/.{1,4}/g)!.join("-");

/** HMAC-SHA256 eines Codes; purpose trennt die Arten (Einladungscodes: „invitation“, Codes der Konto-Person: „konto-login-code“) */
export const codeHash = (secret: string, code: string, purpose = "login-code") => crypto.createHmac("sha256", secret).update(`${purpose}|${code}`).digest("hex");

/** Verschlüsselte Ablage eines Codes (secret-box.ts) */
export const encryptCodeFor = (secret: string, purpose: string, code: string) => secretBox(secret, purpose).seal(code);

/** Öffnet die Ablage; der Code muss zum Hash der Zeile passen, sonst null */
export function decryptCodeFor(secret: string, purpose: string, enc: string | null, hash: string): string | null {
  if (!enc) return null;
  const code = secretBox(secret, purpose).open(enc);
  return code && normalizeCode(code) && codeHash(secret, code, purpose) === hash ? code : null;
}

const berlinParts = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });

/** Kalendertag in Berlin und Abstand Berlin zu UTC zu diesem Zeitpunkt (reicht für das Tagesende, die Umstellung ist nachts) */
export function berlinDate(at: Date): { year: number; month: number; day: number; offset: number } {
  const p = Object.fromEntries(berlinParts.formatToParts(at).map((part) => [part.type, part.value]));
  const asUtc = Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day), Number(p.hour), Number(p.minute), Number(p.second));
  return { year: Number(p.year), month: Number(p.month), day: Number(p.day), offset: asUtc - Math.floor(at.getTime() / 1000) * 1000 };
}

/** 23:59:59 Uhr Berlin an diesem Kalendertag (Monat 1 bis 12) */
export function berlinEndOfDay(year: number, month: number, day: number): Date {
  const { offset } = berlinDate(new Date(Date.UTC(year, month - 1, day, 12)));
  return new Date(Date.UTC(year, month - 1, day, 23, 59, 59) - offset);
}
