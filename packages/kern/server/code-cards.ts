// Karten für Anmelde- und Einladungscodes als PDF (Typst, packages/kern/typst/codekarten.typ). Der Browser schickt die
// fertigen Kartentexte samt Code (die Codes stehen nur dort im Klartext, in der Datenbank liegt nur ihr HMAC), der Server
// baut daraus QR-Codes und das PDF und vergisst beides sofort wieder. Typst läuft wie beim Gesprächsbogen: eigenes
// Arbeitsverzeichnis als --root, nur mitgelieferte Schriften, Zeitlimit, ohne Shell; Eingaben nur als JSON-Werte.
import { execFile } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { HttpError } from "./errors.ts";
import { KERN_TYPST_DIR } from "./typst-vorlagen.ts";
import { qrSvg } from "../src/ui/qr-svg.ts";

export interface CodeCard {
  name: string;
  /** zweite Zeile, z. B. „Klasse 7b“ oder „Einladung für Lehrkräfte“ */
  zeile: string;
  hinweis: string;
  code: string;
  gueltig: string;
  /** Adresse für den QR-Code (http/https, Code im Fragment) */
  url: string;
}

/** Druck-Layouts (codekarten.typ): kleine Kärtchen, A6-Karten, A5-Blätter zum Einheften, Übersicht für die Lehrkraft */
export const CARD_LAYOUTS = ["karten10", "a6", "a5", "uebersicht"] as const;
export type CardLayout = (typeof CARD_LAYOUTS)[number];

/** Kopf der Übersicht (nur Texte) */
export interface CardSheetHead {
  titel: string;
  datum: string;
  gueltig: string;
}

export interface CardSheet {
  layout: CardLayout;
  cards: CodeCard[];
  /** Adresse der Anmeldeseite ohne Protokoll, unter dem QR-Code der A5-Blätter und A6-Karten */
  adresse?: string;
  kopf?: CardSheetHead;
  /** nur kleine Kärtchen: so viele Plätze am Anfang bleiben leer (angefangenes Blatt weiter nutzen), 0 bis 9 */
  frei?: number;
}

export const MAX_CARDS = 60;
const TIMEOUT_MS = 20_000;
const MAX_PARALLEL = 2;
let running = 0;

const text = (value: unknown, max: number, field: string): string => {
  if (typeof value !== "string" || value.length > max) throw new HttpError(400, `${field} fehlt oder ist zu lang.`);
  return value;
};

/** Prüft die Karten aus dem Anfragekörper (nur Texte mit Längengrenzen, Adresse nur http/https) */
export function parseCards(body: Record<string, unknown>): CodeCard[] {
  const list = body.cards;
  if (!Array.isArray(list) || list.length === 0 || list.length > MAX_CARDS) throw new HttpError(400, `Bitte 1 bis ${MAX_CARDS} Karten schicken.`);
  return list.map((raw) => {
    const card = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
    const url = text(card.url, 600, "url");
    if (!/^https?:\/\/[^\s]+$/i.test(url)) throw new HttpError(400, "Die Adresse für den QR-Code ist ungültig.");
    const code = text(card.code, 40, "code");
    if (!/^[A-Z0-9-]+$/.test(code)) throw new HttpError(400, "Der Code ist ungültig.");
    return { name: text(card.name, 160, "name"), zeile: text(card.zeile, 160, "zeile"), hinweis: text(card.hinweis, 400, "hinweis"), code, gueltig: text(card.gueltig, 200, "gueltig"), url };
  });
}

/** Layout, Kopf und Adresse aus dem Anfragekörper (ohne Angabe: kleine Kärtchen wie bisher) */
export function parseCardSheet(body: Record<string, unknown>): CardSheet {
  const layout = body.layout ?? "karten10";
  if (typeof layout !== "string" || !(CARD_LAYOUTS as readonly string[]).includes(layout)) throw new HttpError(400, "Dieses Drucklayout gibt es nicht.");
  const sheet: CardSheet = { layout: layout as CardLayout, cards: parseCards(body) };
  if (body.adresse !== undefined) sheet.adresse = text(body.adresse, 120, "adresse");
  if (body.frei !== undefined && body.frei !== 0) {
    if (sheet.layout !== "karten10" || typeof body.frei !== "number" || !Number.isInteger(body.frei) || body.frei < 0 || body.frei > 9) throw new HttpError(400, "Die erste freie Stelle ist ungültig.");
    sheet.frei = body.frei;
  }
  if (body.kopf !== undefined) {
    const kopf = (body.kopf && typeof body.kopf === "object" ? body.kopf : {}) as Record<string, unknown>;
    sheet.kopf = { titel: text(kopf.titel, 120, "kopf.titel"), datum: text(kopf.datum, 40, "kopf.datum"), gueltig: text(kopf.gueltig, 200, "kopf.gueltig") };
  }
  return sheet;
}

/** App-Logo (SVG) für die Kopfzeile: die erste lesbare Datei der Liste; null, wenn keine passt oder zu groß ist */
export function readLogo(files: string | string[] | undefined): string | null {
  for (const file of typeof files === "string" ? [files] : files ?? []) {
    try {
      const svg = fs.readFileSync(file, "utf8");
      if (svg.length <= 200_000 && /^\s*(<\?xml[^>]*>\s*)?<svg\b/i.test(svg)) return svg;
    } catch {
      /* nächste Datei */
    }
  }
  return null;
}

/** PDF im gewählten Layout (A4); app und logo erscheinen im Kopf der Karten und der Übersicht */
export async function renderCodeCards(sheet: CardSheet | CodeCard[], brand: { app?: string; logo?: string | null } = {}): Promise<Buffer> {
  const { layout, cards, adresse, kopf, frei } = Array.isArray(sheet) ? { layout: "karten10" as const, cards: sheet, adresse: undefined, kopf: undefined, frei: undefined } : sheet;
  if (running >= MAX_PARALLEL) throw new HttpError(503, "Gerade entstehen schon andere Karten. Bitte gleich noch einmal.");
  running++;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "codekarten-"));
  try {
    fs.copyFileSync(path.join(KERN_TYPST_DIR, "codekarten.typ"), path.join(dir, "karten.typ"));
    const karten = cards.map(({ url, ...card }) => ({ ...card, qr: qrSvg(url) }));
    fs.writeFileSync(path.join(dir, "daten.json"), JSON.stringify({
      layout, karten, ...(adresse ? { adresse } : {}), ...(kopf ? { kopf } : {}), ...(frei ? { frei } : {}),
      ...(brand.app ? { app: brand.app } : {}), ...(brand.logo ? { logo: brand.logo } : {}),
    }));
    const bin = process.env.TYPST_BIN || "typst";
    const args = ["compile", "--root", dir, "--font-path", path.join(KERN_TYPST_DIR, "fonts"), "--ignore-system-fonts", "--input", "daten=daten.json", path.join(dir, "karten.typ"), path.join(dir, "karten.pdf")];
    await new Promise<void>((resolve, reject) => {
      execFile(
        bin, args,
        { timeout: TIMEOUT_MS, killSignal: "SIGKILL", maxBuffer: 1024 * 1024, env: { PATH: process.env.PATH ?? "", HOME: dir, TYPST_PACKAGE_CACHE_PATH: dir } },
        (error, _stdout, stderr) => {
          if (!error) return resolve();
          const missing = (error as NodeJS.ErrnoException).code === "ENOENT";
          if (!missing) console.error(`[codekarten] Typst fehlgeschlagen: ${String(stderr).slice(0, 600)}`);
          reject(new HttpError(missing ? 503 : 500, missing ? "Das PDF für die Karten ist auf diesem Server nicht eingerichtet (Typst fehlt)." : "Die Karten konnten nicht erzeugt werden."));
        },
      );
    });
    return fs.readFileSync(path.join(dir, "karten.pdf"));
  } finally {
    running--;
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
