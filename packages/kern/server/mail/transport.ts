// Versand: SMTP (nodemailer) oder Probelauf. Ohne SMTP_HOST werden Mails nur ins Protokoll geschrieben (gekürzte Adresse,
// Betreff), nichts geht raus. Für Tests gibt es einen Transport, der Mails im Speicher sammelt.
//
// Umgebungsvariablen (in REMOTE_DIR/.env der App auf dem Server):
//   SMTP_HOST      z. B. mail.example.org (leer = Probelauf)
//   SMTP_PORT      587 (STARTTLS, Vorgabe) oder 465 (TLS)
//   SMTP_USER      Anmeldename des Postfachs, z. B. merici
//   SMTP_PASS      Passwort des Postfachs
//   MAIL_FROM      Absender, Vorgabe merici@<SMTP_HOST>
//   SMTP_SECURE    true/false, Vorgabe: true bei Port 465, sonst STARTTLS

import nodemailer from "nodemailer";

/** Bild, das über cid: im HTML der Mail steht */
export interface MailAttachment {
  filename: string;
  content: Buffer;
  contentType: string;
  cid: string;
}

export interface OutgoingMail {
  to: string;
  subject: string;
  text: string;
  html: string;
  headers?: Record<string, string>;
  attachments?: MailAttachment[];
}

export interface MailTransport {
  /** true = echter Versand; false = Probelauf (nur protokolliert) */
  readonly live: boolean;
  send(mail: OutgoingMail): Promise<void>;
}

export interface MailEnv {
  host: string | null;
  port: number;
  secure: boolean;
  user: string | null;
  pass: string | null;
  from: string;
}

/** Absender, wenn MAIL_FROM fehlt: merici@ plus SMTP_HOST */
export function defaultFrom(host: string | null): string {
  return `merici@${host ?? "localhost"}`;
}

export function mailEnv(env: NodeJS.ProcessEnv = process.env): MailEnv {
  const str = (key: string) => { const v = env[key]?.trim(); return v ? v : null; };
  const port = Number(str("SMTP_PORT") ?? 587);
  const secureRaw = str("SMTP_SECURE");
  return {
    host: str("SMTP_HOST"),
    port: Number.isInteger(port) && port > 0 ? port : 587,
    secure: secureRaw ? /^(1|true|ja|yes)$/i.test(secureRaw) : port === 465,
    user: str("SMTP_USER"),
    pass: str("SMTP_PASS"),
    from: str("MAIL_FROM") ?? defaultFrom(str("SMTP_HOST")),
  };
}

/** „max.muster@schule.de“ → „ma…@schule.de“ (fürs Protokoll) */
export const maskAddress = (addr: string) => {
  const [local = "", domain = ""] = addr.split("@");
  return `${local.slice(0, 2)}…@${domain}`;
};

export function dryRunTransport(log: (line: string) => void = (line) => console.log(line)): MailTransport {
  return {
    live: false,
    async send(mail) { log(`[mail] Probelauf (kein SMTP_HOST): an ${maskAddress(mail.to)}, „${mail.subject}“`); },
  };
}

export function smtpTransport(env: MailEnv, fromName: string): MailTransport {
  const transporter = nodemailer.createTransport({
    host: env.host!,
    port: env.port,
    secure: env.secure,
    requireTLS: !env.secure,
    auth: env.user ? { user: env.user, pass: env.pass ?? "" } : undefined,
    connectionTimeout: 15_000,
    greetingTimeout: 15_000,
    socketTimeout: 30_000,
  });
  return {
    live: true,
    async send(mail) {
      await transporter.sendMail({
        from: { name: fromName, address: env.from },
        to: mail.to,
        subject: mail.subject,
        text: mail.text,
        html: mail.html,
        headers: mail.headers,
        attachments: mail.attachments?.map((a) => ({ ...a, contentDisposition: "inline" as const })),
      });
    },
  };
}

/** Transport nach Umgebung: mit SMTP_HOST echt, sonst Probelauf */
export function transportFromEnv(fromName: string, env: NodeJS.ProcessEnv = process.env): MailTransport {
  const cfg = mailEnv(env);
  return cfg.host ? smtpTransport(cfg, fromName) : dryRunTransport();
}

/** Für Tests: sammelt Mails; `failNext` lässt die nächsten n Versuche scheitern */
export function memoryTransport(): MailTransport & { sent: OutgoingMail[]; failNext: number } {
  const t = {
    live: true,
    sent: [] as OutgoingMail[],
    failNext: 0,
    async send(mail: OutgoingMail) {
      if (t.failNext > 0) { t.failNext -= 1; throw new Error("Testfehler: Server nicht erreichbar"); }
      t.sent.push(mail);
    },
  };
  return t;
}
