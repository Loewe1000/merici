// Feste Schlüssel für Mitteilungen (Web-Push, VAPID) erzeugen. Meist unnötig: Ohne Eintrag erzeugt der Server die Schlüssel selbst und
// legt sie verschlüsselt in der Datenbank ab (server/push/keys.ts). Wer sie fest vorgeben will, trägt die Zeilen in die .env ein
// (sie haben dann Vorrang). Der private Schlüssel ist geheim wie ein Passwort.
// Wechselt man die Schlüssel später, müssen alle Geräte Mitteilungen neu erlauben.
//   npx tsx packages/kern/scripts/vapid-keys.ts

import { generateVapidKeys } from "../server/push/webpush.ts";

const keys = generateVapidKeys();
console.log(`VAPID_PUBLIC_KEY=${keys.publicKey}`);
console.log(`VAPID_PRIVATE_KEY=${keys.privateKey}`);
console.log("# VAPID_SUBJECT=mailto:admin@schule.example   (optional; sonst PUBLIC_URL)");
