// Testmail mit den SMTP-Einstellungen der laufenden App (dieselbe Einrichtung wie der echte Versand, packages/kern/server/mail/transport.ts).
// Auf dem Server im Container aufrufen (die Werte kommen aus REMOTE_DIR/.env):
//   docker exec mericimathe ../../node_modules/.bin/tsx ../../packages/kern/scripts/testmail.ts deine@adresse.de "Merici Mathe"
// (zweites Argument: Absendername, Vorgabe „Merici“)
// Ohne SMTP_HOST wird nichts verschickt, das Skript sagt dann, was fehlt.
import { mailEnv, smtpTransport } from "../server/mail/transport.ts";

const validAddressSimple = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

const to = process.argv[2];
if (!to || !validAddressSimple(to)) {
  console.error("Aufruf: testmail.ts <empfaenger@adresse>");
  process.exit(2);
}

const cfg = mailEnv();
if (!cfg.host) {
  console.error("✗ SMTP_HOST ist leer: Die App ist im Probelauf. In der .env SMTP_HOST, SMTP_USER und SMTP_PASS ausfüllen und den Container neu anlegen.");
  process.exit(1);
}

const app = process.argv[3]?.trim() || "Merici";
const when = new Date().toLocaleString("de-DE", { timeZone: "Europe/Berlin" });
console.log(`→ ${cfg.host}:${cfg.port} (${cfg.secure ? "TLS" : "STARTTLS"}), Anmeldung ${cfg.user ?? "ohne"}, Absender ${cfg.from}`);
try {
  await smtpTransport(cfg, app).send({
    to,
    subject: `Testmail von ${app}`,
    text: `Diese Testmail kommt von ${app} (${when}). Der Mailversand ist eingerichtet.`,
    html: `<p>Diese Testmail kommt von <strong>${app}</strong> (${when}).</p><p>Der Mailversand ist eingerichtet.</p>`,
  });
  console.log(`✓ Testmail an ${to} verschickt.`);
} catch (error) {
  console.error(`✗ Versand gescheitert: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}
