// Lokales Admin-Konto auf dem Server anlegen oder sein Passwort zurücksetzen (packages/kern/server/local-admin.ts).
// Gedacht für den Notfall: niemand kommt mehr in die Verwaltung (Anmeldeanbieter gestört, Passwort vergessen, lokaler
// Zugang ausgeschaltet). Das Skript
//   - setzt ein neues Passwort (oder legt das Konto mit Rolle „admin“ an, wenn es den Anmeldenamen noch nicht gibt),
//   - beendet die Sitzungen des Kontos, schaltet den lokalen Admin-Zugang wieder ein und den Einrichtungsassistenten aus,
//   - schreibt alles ins Anmeldeprotokoll (auth_audit, ohne Passwort).
// Aufruf in der App (liest .env wie der Server):
//   npm run admin:reset-password -- <anmeldename> [--name "Vor Nachname"] [--stdin]
// auf dem Schulserver im Container (Werte aus der .env des Containers):
//   docker exec -it mericimathe ../../node_modules/.bin/tsx ../../packages/kern/scripts/admin-reset-password.ts <anmeldename>
// im gemeinsamen Container (apps/merici-alle) mit Fach, damit Datenbank und Adresse stimmen:
//   docker exec -it merici node fach.mjs mathe admin-reset-password <anmeldename>
// Ohne --stdin erzeugt das Skript ein zufälliges Passwort und zeigt es einmal an; mit --stdin liest es die erste Zeile
// der Standardeingabe (z. B. aus einem Passwortmanager).
import crypto from "node:crypto";
import { config } from "@app/server/config.ts";
import { openDatabase } from "@app/server/db.ts";
import { MIN_PASSWORD_LENGTH, resetLocalAdmin } from "../server/local-admin.ts";
import { HttpError } from "../server/errors.ts";

const ALPHABET = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function generatePassword(length = 20): string {
  let out = "";
  for (let i = 0; i < length; i++) out += ALPHABET[crypto.randomInt(ALPHABET.length)];
  return out;
}

async function readStdinLine(): Promise<string> {
  let data = "";
  for await (const chunk of process.stdin) {
    data += chunk;
    if (data.includes("\n")) break;
  }
  return data.split(/\r?\n/)[0] ?? "";
}

function usage(message?: string): never {
  if (message) console.error(`✗ ${message}`);
  console.error("Aufruf: admin-reset-password <anmeldename> [--name \"Vor Nachname\"] [--stdin]");
  process.exit(2);
}

const args = process.argv.slice(2);
let login: string | undefined;
let name: string | undefined;
let fromStdin = false;
for (let i = 0; i < args.length; i++) {
  const arg = args[i]!;
  if (arg === "--stdin") fromStdin = true;
  else if (arg === "--name") name = args[++i] ?? usage("Nach --name fehlt der Name.");
  else if (arg === "--help" || arg === "-h") usage();
  else if (arg.startsWith("--")) usage(`Unbekannte Option ${arg}.`);
  else if (login === undefined) login = arg;
  else usage("Bitte nur einen Anmeldenamen angeben.");
}
if (!login) usage();

const password = fromStdin ? await readStdinLine() : generatePassword();
if (password.length < MIN_PASSWORD_LENGTH) usage(`Das Passwort braucht mindestens ${MIN_PASSWORD_LENGTH} Zeichen.`);

const db = openDatabase(config.databasePath);
try {
  const result = await resetLocalAdmin(db, { login, password, name });
  console.log(result.created ? `✓ Lokales Admin-Konto „${login.trim().toLowerCase()}“ angelegt.` : `✓ Passwort für „${login.trim().toLowerCase()}“ neu gesetzt, alte Sitzungen beendet.`);
  if (result.reenabled) console.log("✓ Der lokale Admin-Zugang war ausgeschaltet und ist wieder eingeschaltet.");
  if (!fromStdin) console.log(`  Passwort (wird nicht noch einmal angezeigt): ${password}`);
  console.log(`  Anmelden: ${config.publicUrl}/verwaltung/anmelden`);
} catch (error) {
  console.error(`✗ ${error instanceof HttpError ? error.message : (error as Error).message}`);
  process.exitCode = 1;
} finally {
  db.close();
}
