// Texte der Mails: kurz, Deutsch, freundlich, ohne Gedankenstriche. Jede Mail gibt es als Klartext und als schlichtes HTML
// (keine Bilder, keine externen Inhalte, nur Inline-Stile, Farben aus dem App-Profil). Namen von Kindern stehen nie in Mails an Lehrkräfte.

import { profil } from "../../src/shared/profil.ts";
import { APP_ICON_CID, hasAppIcon } from "./appicon.ts";
import { iconSvg, type MailIcon } from "./icons.ts";
import { MAIL_KIND_INFO, type MailKind } from "./prefs.ts";

export interface MailBody {
  subject: string;
  text: string;
  html: string;
}

/** Hervorgehobener Teil einer Mail, je nach Art (im Klartext jeweils als einfache Zeilen) */
export type Block =
  /** Kernaussage in einem farbigen Kasten (Zusage, Sieger) */
  | { type: "banner"; icon: MailIcon; text: string }
  /** große Zahlen mit Beschriftung (Übersicht der Rückmeldungen) */
  | { type: "zahlen"; rows: { count: number; label: string }[] }
  /** Abhakliste (offene Hausaufgaben) */
  | { type: "liste"; rows: string[] }
  /** Angaben als Paare (Art, Zeitraum) */
  | { type: "fakten"; rows: { label: string; value: string }[] }
  /** Klassen nach Stand, die Siegerklasse hervorgehoben */
  | { type: "rangliste"; rows: { name: string; value: string; winner: boolean }[] };

export interface Layout {
  appName: string;
  /** Anrede ohne Komma, z. B. „Hallo Lena“ */
  greeting: string;
  /** Symbol und Überschrift im farbigen Kopf */
  icon: MailIcon;
  headline: string;
  paragraphs: string[];
  blocks?: Block[];
  /** Knopf bzw. Link zur passenden Seite der App */
  action?: { label: string; url: string };
  /** zweiter, leiser Link (z. B. Ablehnen) */
  secondary?: { label: string; url: string };
  kind: MailKind;
  unsubscribeUrl: string;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function blockText(block: Block): string[] {
  switch (block.type) {
    case "banner": return [block.text, ""];
    case "zahlen": return [...block.rows.map((r) => `• ${r.count} ${r.label}`), ""];
    case "liste": return [...block.rows.map((r) => `• ${r}`), ""];
    case "fakten": return [...block.rows.map((r) => `• ${r.label}: ${r.value}`), ""];
    case "rangliste": return [...block.rows.map((r) => `• ${r.name}: ${r.value}${r.winner ? " (Sieg)" : ""}`), ""];
  }
}

// Mailprogramme können wenig CSS: Tabellen statt Flexbox, alle Stile inline, keine Bilder
const FONT = "-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const TEXT = "#1d2433";
const MUTED = "#5b6475";
const LINE = "#e3e6ec";

function blockHtml(block: Block, c: { kraeftig: string; hell: string }): string {
  const rows = (cells: string[]) =>
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:separate;border-spacing:0 6px;margin:0 0 14px">${cells.join("")}</table>`;
  const soft = `background:${c.hell};padding:10px 14px`;
  const left = "border-radius:8px 0 0 8px";
  const right = "border-radius:0 8px 8px 0";
  switch (block.type) {
    case "banner":
      return rows([`<tr><td bgcolor="${c.hell}" style="${soft};border-left:4px solid ${c.kraeftig};border-radius:4px 8px 8px 4px;font-weight:600">${iconSvg(block.icon, 19, c.kraeftig)}${esc(block.text)}</td></tr>`]);
    case "zahlen":
      return rows(block.rows.map((r) =>
        `<tr><td bgcolor="${c.hell}" width="56" align="center" style="${soft};${left};font-size:26px;line-height:1.2;font-weight:700;color:${c.kraeftig}">${r.count}</td><td bgcolor="${c.hell}" style="${soft};${right}">${esc(r.label)}</td></tr>`));
    case "liste":
      return rows(block.rows.map((r) =>
        `<tr><td bgcolor="${c.hell}" width="30" align="center" style="${soft};${left};padding-right:0;font-size:18px;line-height:1.2;color:${c.kraeftig}">☐</td><td bgcolor="${c.hell}" style="${soft};${right};font-weight:600">${esc(r)}</td></tr>`));
    case "fakten":
      return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 14px">${block.rows.map((r) =>
        `<tr><td width="110" valign="top" style="padding:7px 8px 7px 0;border-bottom:1px solid ${LINE};color:${MUTED}">${esc(r.label)}</td><td style="padding:7px 0;border-bottom:1px solid ${LINE};font-weight:600">${esc(r.value)}</td></tr>`).join("")}</table>`;
    case "rangliste":
      return rows(block.rows.map((r) => {
        const bg = r.winner ? c.hell : "#ffffff";
        const edge = r.winner ? "" : `border-top:1px solid ${LINE};border-bottom:1px solid ${LINE};`;
        return `<tr><td bgcolor="${bg}" style="background:${bg};padding:10px 14px;${edge}${left};font-weight:${r.winner ? 700 : 400}">${r.winner ? iconSvg("trophy", 18, c.kraeftig) : ""}${esc(r.name)}</td><td bgcolor="${bg}" align="right" style="background:${bg};padding:10px 14px;${edge}${right};font-weight:${r.winner ? 700 : 400}">${esc(r.value)}</td></tr>`;
      }));
  }
}

export function render(subject: string, l: Layout): MailBody {
  const label = MAIL_KIND_INFO[l.kind].label;
  const footer = `Du bekommst diese Mail, weil „${label}“ in deinen Einstellungen von ${l.appName} eingeschaltet ist.`;
  const blocks = l.blocks ?? [];
  const text = [
    `${l.greeting},`,
    "",
    ...l.paragraphs.flatMap((p) => [p, ""]),
    ...blocks.flatMap(blockText),
    ...(l.action ? [`${l.action.label}:`, l.action.url, ""] : []),
    ...(l.secondary ? [`${l.secondary.label}:`, l.secondary.url, ""] : []),
    `Viele Grüße`,
    l.appName,
    "",
    "--",
    footer,
    `Abbestellen: ${l.unsubscribeUrl}`,
    "Alle Einstellungen findest du in der App im Menü unter „E-Mail-Benachrichtigungen“.",
  ].join("\n");

  const c = profil.mailFarben;
  const p = (s: string) => `<p style="margin:0 0 14px">${esc(s)}</p>`;
  const html = `<!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:#eef0f4">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#eef0f4" style="background:#eef0f4"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;font-family:${FONT};font-size:16px;line-height:1.5;color:${TEXT}">
<tr><td bgcolor="${c.kraeftig}" style="background:${c.kraeftig};border-radius:14px 14px 0 0;padding:18px 24px;color:#ffffff;font-family:${FONT}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
${hasAppIcon() ? `<td width="62" valign="middle" style="padding-right:14px"><img src="cid:${APP_ICON_CID}" width="48" height="48" alt="" style="display:block;border:0;border-radius:11px"></td>` : ""}
<td valign="middle" style="color:#ffffff;font-family:${FONT}">
<div style="font-size:14px;font-weight:600">${esc(l.appName)}</div>
<div style="font-size:23px;line-height:1.25;font-weight:700;margin-top:2px">${iconSvg(l.icon, 24, "#ffffff")}${esc(l.headline)}</div>
</td>
</tr></table>
</td></tr>
<tr><td bgcolor="#ffffff" style="background:#ffffff;border-radius:0 0 14px 14px;padding:24px;font-family:${FONT};font-size:16px;line-height:1.5;color:${TEXT}">
${p(`${l.greeting},`)}
${l.paragraphs.map(p).join("\n")}
${blocks.map((b) => blockHtml(b, c)).join("\n")}
${l.action ? `<p style="margin:20px 0"><a href="${esc(l.action.url)}" style="display:inline-block;background:${c.kraeftig};color:#ffffff;text-decoration:none;padding:11px 20px;border-radius:8px;font-weight:600">${esc(l.action.label)}</a></p>` : ""}
${l.secondary ? `<p style="margin:0 0 14px"><a href="${esc(l.secondary.url)}" style="color:${c.kraeftig}">${esc(l.secondary.label)}</a></p>` : ""}
<p style="margin:0">Viele Grüße<br>${esc(l.appName)}</p>
</td></tr>
<tr><td style="padding:14px 8px 0;font-family:${FONT};font-size:13px;line-height:1.45;color:${MUTED}">${esc(footer)} <a href="${esc(l.unsubscribeUrl)}" style="color:${MUTED}">Abbestellen</a>. Alle Einstellungen findest du in der App im Menü unter „E-Mail-Benachrichtigungen“.</td></tr>
</table>
</td></tr></table>
</body></html>`;
  return { subject, text, html };
}

/** „Hallo Lena“: immer nur der Vorname */
export const greetingFor = (name: string) => `Hallo ${name.trim().split(/\s+/)[0] || name}`;

export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** „2026-11-08“ → „Sonntag, 8. November“ */
export function longDate(day: string): string {
  const d = new Date(day + "T12:00:00Z");
  return new Intl.DateTimeFormat("de-DE", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(d);
}
