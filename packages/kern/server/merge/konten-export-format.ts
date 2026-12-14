// Dateiformat von konten-export (Plan einheitliche Anmeldung, 3.4 und 4.4, Paket 5b): Die Datei enthält Kennungen von Kindern und ist deshalb
// verschlüsselt. Schlüsselableitung scrypt mit festen Parametern (N = 2^15, r = 8, p = 1, zufälliges Salz je Datei), Verschlüsselung
// AES-256-GCM aus node:crypto (der Integritätsschutz ist dabei: eine veränderte Datei oder eine falsche Passphrase scheitert beim
// Entschlüsseln, nie mit halb lesbarem Inhalt). Die Datei beginnt mit einem Magic-Header samt Version; der ganze Kopf geht als
// zusätzlich authentifizierte Daten in die Prüfsumme ein.
//
// Aufbau: Magic (20 Byte, ASCII) | Version (1) | log2(N) (1) | r (1) | p (1) | Salz (16) | IV (12) | Chiffretext | GCM-Tag (16)
//
// Eine Passphrase kennt nur der Betreiber (beim Aufruf eingegeben, nirgends gespeichert; ein Konto-Geheimnis gibt es nicht, E10; ein
// Fach-Geheimnis als Schlüssel entfällt, weil es sich ändern kann und den Export dann unlesbar machte). Mindestens 16 Zeichen.
// Ohne Laufzeit-Import von @app.

import crypto from "node:crypto";
import { KontoFehler } from "../konto/operationen.ts";

export const EXPORT_MAGIC = "MERICI-KONTENEXPORT"; // 19 Zeichen + Zeilenvorschub = 20 Byte
const MAGIC_BYTES = Buffer.from(`${EXPORT_MAGIC}\n`, "ascii");
export const EXPORT_VERSION = 1;
export const SCRYPT_LOG_N = 15;
export const SCRYPT_R = 8;
export const SCRYPT_P = 1;
export const PASSPHRASE_MIN = 16;

const SALZ = 16;
const IV = 12;
const TAG = 16;
const KOPF = MAGIC_BYTES.length + 4 + SALZ + IV;

/** Schlüsselableitung; die Passphrase wird in Unicode-Normalform NFKC gebracht (dieselbe Eingabe auf verschiedenen Tastaturen) */
function schluessel(passphrase: string, salz: Buffer): Buffer {
  return crypto.scryptSync(passphrase.normalize("NFKC"), salz, 32, { N: 2 ** SCRYPT_LOG_N, r: SCRYPT_R, p: SCRYPT_P, maxmem: 256 * 1024 * 1024 });
}

/** Prüft die Länge der Passphrase (nur beim Verschlüsseln; beim Entschlüsseln entscheidet die Prüfsumme) */
export function pruefePassphrase(passphrase: string): void {
  if ([...passphrase.normalize("NFKC")].length < PASSPHRASE_MIN) throw new KontoFehler("passphrase", `Die Passphrase braucht mindestens ${PASSPHRASE_MIN} Zeichen. Nichts geschrieben.`);
}

/** Verschlüsselt den Klartext; die Passphrase muss mindestens 16 Zeichen haben */
export function verschluessle(klartext: Buffer, passphrase: string): Buffer {
  pruefePassphrase(passphrase);
  const salz = crypto.randomBytes(SALZ);
  const iv = crypto.randomBytes(IV);
  const kopf = Buffer.concat([MAGIC_BYTES, Buffer.from([EXPORT_VERSION, SCRYPT_LOG_N, SCRYPT_R, SCRYPT_P]), salz, iv]);
  const chiffre = crypto.createCipheriv("aes-256-gcm", schluessel(passphrase, salz), iv);
  chiffre.setAAD(kopf);
  const text = Buffer.concat([chiffre.update(klartext), chiffre.final()]);
  return Buffer.concat([kopf, text, chiffre.getAuthTag()]);
}

/** Ist das eine Exportdatei dieses Formats (Magic am Anfang)? Prüft nichts weiter. */
export const istExportDatei = (daten: Buffer): boolean => daten.length >= MAGIC_BYTES.length && daten.subarray(0, MAGIC_BYTES.length).equals(MAGIC_BYTES);

/**
 * Entschlüsselt eine Exportdatei. KontoFehler „export“ bei fremdem Format, unbekannter Fassung oder abweichenden Parametern (andere
 * scrypt-Werte werden nie angenommen: Die Datei darf den Speicherbedarf nicht bestimmen), KontoFehler „passphrase“ bei falscher
 * Passphrase oder veränderter Datei (beides lässt sich bei GCM nicht unterscheiden).
 */
export function entschluessle(daten: Buffer, passphrase: string): Buffer {
  if (!istExportDatei(daten)) throw new KontoFehler("export", "Das ist keine Exportdatei von konten-export (Kennung am Anfang fehlt).");
  if (daten.length < KOPF + TAG) throw new KontoFehler("export", "Die Exportdatei ist zu kurz und damit beschädigt.");
  const [version, logN, r, p] = daten.subarray(MAGIC_BYTES.length, MAGIC_BYTES.length + 4);
  if (version !== EXPORT_VERSION) throw new KontoFehler("export", `Die Exportdatei hat die Fassung ${version}, dieser Code kennt nur ${EXPORT_VERSION}.`);
  if (logN !== SCRYPT_LOG_N || r !== SCRYPT_R || p !== SCRYPT_P) throw new KontoFehler("export", "Die Exportdatei nennt andere Schlüsselparameter als vorgesehen: nicht gelesen.");
  const kopf = daten.subarray(0, KOPF);
  const salz = daten.subarray(MAGIC_BYTES.length + 4, MAGIC_BYTES.length + 4 + SALZ);
  const iv = daten.subarray(MAGIC_BYTES.length + 4 + SALZ, KOPF);
  const tag = daten.subarray(daten.length - TAG);
  const text = daten.subarray(KOPF, daten.length - TAG);
  try {
    const dechiffre = crypto.createDecipheriv("aes-256-gcm", schluessel(passphrase, salz), iv);
    dechiffre.setAAD(kopf);
    dechiffre.setAuthTag(tag);
    return Buffer.concat([dechiffre.update(text), dechiffre.final()]);
  } catch {
    throw new KontoFehler("passphrase", "Die Passphrase ist falsch oder die Exportdatei wurde verändert oder ist beschädigt.");
  }
}
