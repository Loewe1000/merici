// Anbieter OpenRouter (OpenAI-kompatibel, per fetch, kein SDK). Eine vollständige Antwort gilt als sicher.
import { istKontingent, type KiAnbieter, type KiDiagnose, type KiEinordnung, type KiFehlerGrund } from "./anbieter.ts";
import { KI_GRATIS_ROUTER, KI_MODELLE_JE_RUNDE, KI_MODELLE_MAX, kiModelleAusText } from "../../src/shared/api-types.ts";
import { ANWEISUNG, leseEinordnungMitGrund, markiereName, vollstaendig } from "./einordnung.ts";
import { kuerze } from "./protokoll.ts";

export const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
export const OPENROUTER_STANDARD_MODELL = "nvidia/nemotron-3-ultra-550b-a55b:free";
export const OPENROUTER_ZEITLIMIT_MS = 10000;

/** Vorschläge für die Auswahl in der Verwaltung (Kennungen laut https://openrouter.ai/api/v1/models geprüft) */
export const OPENROUTER_MODELLE: ReadonlyArray<{ id: string; name: string; kostenlos: boolean }> = [
  { id: KI_GRATIS_ROUTER, name: "Zufälliges kostenloses Modell (OpenRouter wählt)", kostenlos: true },
  { id: "nvidia/nemotron-3-ultra-550b-a55b:free", name: "Nemotron 3 Ultra (kostenlos)", kostenlos: true },
  { id: "google/gemma-4-31b-it:free", name: "Gemma 4 31B (kostenlos)", kostenlos: true },
  { id: "google/gemma-4-26b-a4b-it:free", name: "Gemma 4 26B A4B (kostenlos)", kostenlos: true },
  { id: "deepseek/deepseek-v4.1-flash-1017", name: "DeepSeek V4.1 Flash (sehr günstig)", kostenlos: false },
  { id: "mistralai/mistral-small-3.2-24b-instruct", name: "Mistral Small 3.2 (günstig)", kostenlos: false },
  { id: "google/gemini-2.5-flash", name: "Gemini 2.5 Flash (günstig)", kostenlos: false },
  { id: "openai/gpt-4o-mini", name: "GPT-4o mini (günstig)", kostenlos: false },
];

/** Liest die Modellliste von OpenRouter (GET /models): kostenlose zuerst (Gratis-Router ganz oben), dann nach Name; leer = unbrauchbar */
export function modellEintraege(body: unknown): Array<{ id: string; name: string; kostenlos: boolean }> | null {
  const daten = (body as { data?: unknown } | null)?.data;
  if (!Array.isArray(daten)) return null;
  const liste: Array<{ id: string; name: string; kostenlos: boolean }> = [];
  const gesehen = new Set<string>();
  for (const m of daten.slice(0, 2000)) {
    const r = m as { id?: unknown; name?: unknown; pricing?: { prompt?: unknown; completion?: unknown } } | null;
    if (!r || typeof r.id !== "string" || !r.id || r.id.length > 100 || /[\s,]/.test(r.id) || gesehen.has(r.id)) continue;
    gesehen.add(r.id);
    const kostenlos = r.id.endsWith(":free") || r.id === KI_GRATIS_ROUTER || (Number(r.pricing?.prompt) === 0 && Number(r.pricing?.completion) === 0 && r.pricing?.prompt !== undefined);
    const name = r.id === KI_GRATIS_ROUTER ? "Zufälliges kostenloses Modell (OpenRouter wählt)" : typeof r.name === "string" && r.name.trim() ? r.name.trim().slice(0, 100) : r.id;
    liste.push({ id: r.id, name, kostenlos });
  }
  if (!liste.length) return null;
  liste.sort((a, b) => (a.id === KI_GRATIS_ROUTER ? -1 : b.id === KI_GRATIS_ROUTER ? 1 : 0) || Number(b.kostenlos) - Number(a.kostenlos) || a.name.localeCompare(b.name, "en"));
  return liste;
}

export interface OpenRouterOptionen {
  apiKey: string;
  /** ein Modell oder mehrere in Reihenfolge (Komma-Text oder Liste); mehrere gehen als `models` (Fallback) an OpenRouter */
  modell?: string | string[];
  url?: string;
  /** Zeitlimit je Runde */
  zeitlimitMs?: number;
  /** Zeit für alle Runden zusammen (Standard: wie zeitlimitMs, also nur eine Runde sicher) */
  gesamtMs?: number;
  /** vollständige Anweisung (Standard: ANWEISUNG); die Verwaltung kann den änderbaren Teil ersetzen */
  anweisung?: string;
  fetch?: typeof fetch;
  jetzt?: () => number;
}

const ANTWORTFORMAT = `Antworte nur mit einem JSON-Objekt, ohne weiteren Text, in dieser Form:
{"ist_geraet": "ja" oder "nein", "eingang": "<Energieart oder keine>", "ziel": ["<Energieart>", ...], "umgebung": ["<Energieart>", ...], "speicher": "<Energieart oder keine>", "kein_wort": "ja" oder "nein", "offen": "nein" oder "mehrdeutig" oder "zustand"}`;

/** Entfernt Denk-Abschnitte (<think>…</think>, auch <thinking>/<reasoning>, auch ohne öffnendes Tag oder ohne Ende) */
export function ohneDenkText(text: string): string {
  let t = text.replace(/<(think|thinking|reasoning)>[\s\S]*?<\/\1>/gi, "");
  const schluss = /<\/(think|thinking|reasoning)>/gi;
  let letzte = -1;
  for (let m = schluss.exec(t); m; m = schluss.exec(t)) letzte = m.index + m[0].length;
  if (letzte >= 0) t = t.slice(letzte);
  t = t.replace(/<(think|thinking|reasoning)>[\s\S]*$/i, "");
  return t.trim();
}

/** Erstes ausgeglichenes {…} ab `von` (Zeichenketten und Escapes beachtet) oder null */
function ausgeglichen(t: string, von: number): string | null {
  let tiefe = 0, inText = false, esc = false;
  for (let i = von; i < t.length; i++) {
    const c = t[i];
    if (inText) { if (esc) esc = false; else if (c === "\\") esc = true; else if (c === '"') inText = false; continue; }
    if (c === '"') inText = true;
    else if (c === "{") tiefe++;
    else if (c === "}" && --tiefe === 0) return t.slice(von, i + 1);
  }
  return null;
}

/** Sucht ein JSON-Objekt im Text: ganzer Text, Codezaun irgendwo, sonst das erste ausgeglichene {…}, das sich lesen lässt */
export function sucheJson(text: string): { wert: unknown } | { grund: string } {
  const t = ohneDenkText(text);
  if (!t) return { grund: "leere Antwort" };
  const kandidaten: string[] = [t];
  for (const m of t.matchAll(/```[a-z]*\s*([\s\S]*?)```/gi)) kandidaten.push(m[1].trim());
  let gesehen = false;
  for (const k of kandidaten) {
    for (let i = k.indexOf("{"); i >= 0; i = k.indexOf("{", i + 1)) {
      const teil = ausgeglichen(k, i);
      if (!teil) continue;
      gesehen = true;
      try {
        const w = JSON.parse(teil);
        if (w && typeof w === "object" && !Array.isArray(w)) return { wert: w };
      } catch { /* nächster Kandidat */ }
    }
  }
  return { grund: gesehen ? "JSON nicht lesbar" : "kein JSON gefunden" };
}

/** Holt das JSON-Objekt aus einer Antwort (auch mit Text davor oder danach, Codezaun, Denk-Abschnitt); sonst null */
export function jsonAusText(text: string): unknown {
  const r = sucheJson(text);
  return "wert" in r ? r.wert : null;
}

/** Modellliste aus Text oder Liste; leer ergibt das Standardmodell; höchstens KI_MODELLE_MAX Einträge */
export function modellListe(modell: string | string[] | undefined): string[] {
  const liste = kiModelleAusText(Array.isArray(modell) ? modell.join(",") : modell).slice(0, KI_MODELLE_MAX);
  return liste.length ? liste : [OPENROUTER_STANDARD_MODELL];
}

/** Text einer Nachricht: Zeichenkette oder Liste von Teilen {type:"text", text}; Felder reasoning/reasoning_content zählen nie */
function nachrichtenText(content: unknown): string | null {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    const teile = content.map((p) => (typeof p === "string" ? p : (p as { type?: unknown; text?: unknown } | null)?.type === "text" && typeof (p as { text?: unknown }).text === "string" ? (p as { text: string }).text : ""));
    return teile.join("");
  }
  return null;
}

/** Liest eine Chat-Antwort von OpenRouter. Tolerant bei der Form (Text um das JSON, Denk-Abschnitte, Schreibweisen), streng bei den Werten.
 *  `angefragt` ist die Anfrage; geantwortet hat laut Antwortfeld `model` evtl. ein anderes. */
export function leseOpenRouterAntwort(body: unknown, angefragt: string, ms: number, httpStatus?: number, modelle?: string[]): KiEinordnung {
  const echt = (body as { model?: unknown } | null)?.model;
  const modell = typeof echt === "string" && echt.trim() && echt.length <= 100 ? echt.trim() : angefragt;
  const basis = { ...(httpStatus !== undefined ? { httpStatus } : {}), angefragt: modelle ?? [angefragt] };
  const offen = (ursache: string, roh?: string): KiEinordnung => ({ status: "offen", sicher: false, modell, ms, grund: "antwort", diagnose: { ...basis, ursache, ...(roh !== undefined ? { roh: kuerze(roh) } : {}) } });
  const b = body as { choices?: Array<{ message?: { content?: unknown; reasoning?: unknown; reasoning_content?: unknown }; finish_reason?: unknown }>; error?: { message?: unknown } } | null;
  const wahl = b?.choices?.[0];
  if (!wahl) {
    const fehler = b?.error?.message;
    return offen(typeof fehler === "string" && fehler ? `Anbieter meldet einen Fehler: ${fehler.slice(0, 200)}` : "keine Antwort im Ergebnis (choices fehlt oder ist leer)", body === undefined ? undefined : JSON.stringify(body));
  }
  const ende = typeof wahl.finish_reason === "string" ? wahl.finish_reason : undefined;
  const inhalt = nachrichtenText(wahl.message?.content);
  if (inhalt === null || !inhalt.trim()) {
    const denkt = typeof wahl.message?.reasoning === "string" || typeof wahl.message?.reasoning_content === "string";
    return offen(ende === "length" ? "leere Antwort, finish_reason=length (Tokenlimit erreicht, vermutlich beim Nachdenken)" : `leere Antwort${ende ? `, finish_reason=${ende}` : ""}${denkt ? ", nur Denktext" : ""}`, "");
  }
  if (inhalt.length > 20000) return offen("Antwort zu lang", inhalt);
  const j = sucheJson(inhalt);
  if ("grund" in j) return offen(`${j.grund}${ende === "length" ? ", finish_reason=length (Tokenlimit, Antwort abgeschnitten)" : ""}`, inhalt);
  const r = leseEinordnungMitGrund(j.wert);
  if ("grund" in r) return offen(r.grund, inhalt);
  const daten = r.daten;
  return { status: "ok", istGeraet: daten.istGeraet, eingang: daten.eingang, ziel: daten.ziel, umgebung: daten.umgebung, ...(daten.speicher ? { speicher: daten.speicher } : {}), ...(daten.keinWort ? { keinWort: true } : {}), ...(daten.offenGrund ? { offenGrund: daten.offenGrund } : {}), sicher: vollstaendig(daten), modell, ms, diagnose: { ...basis, roh: kuerze(inhalt) } };
}

export class OpenRouterAnbieter implements KiAnbieter {
  readonly name = "openrouter";
  private readonly o: Required<Omit<OpenRouterOptionen, "fetch" | "jetzt" | "modell">> & { fetch: typeof fetch; jetzt: () => number };

  private readonly modelle: string[];

  constructor(optionen: OpenRouterOptionen) {
    this.modelle = modellListe(optionen.modell);
    const zeitlimitMs = optionen.zeitlimitMs ?? OPENROUTER_ZEITLIMIT_MS;
    this.o = {
      apiKey: optionen.apiKey,
      url: optionen.url ?? OPENROUTER_URL,
      zeitlimitMs,
      gesamtMs: optionen.gesamtMs ?? zeitlimitMs,
      anweisung: optionen.anweisung ?? ANWEISUNG,
      fetch: optionen.fetch ?? fetch,
      jetzt: optionen.jetzt ?? Date.now,
    };
  }

  /** Runden zu je KI_MODELLE_JE_RUNDE Modellen, in der Reihenfolge der Liste */
  private get runden(): string[][] {
    const r: string[][] = [];
    for (let i = 0; i < this.modelle.length; i += KI_MODELLE_JE_RUNDE) r.push(this.modelle.slice(i, i + KI_MODELLE_JE_RUNDE));
    return r;
  }

  /** Fragt die Runden nacheinander; die nächste nur bei Ausfall oder unbrauchbarer Antwort und solange Zeit bleibt.
   *  Gemeldet wird die letzte Runde, die Ursachen der Runden davor stehen in der Diagnose. */
  async einordnen(name: string): Promise<KiEinordnung> {
    const t0 = this.o.jetzt();
    const runden = this.runden;
    const vorher: string[] = [];
    let e: KiEinordnung | undefined;
    for (const modelle of runden) {
      const rest = this.o.gesamtMs - (this.o.jetzt() - t0);
      if (e && rest < 1000) break;
      if (e) vorher.push(`${e.diagnose?.angefragt?.join(", ") ?? e.modell}: ${e.diagnose?.ursache ?? e.grund ?? e.status}`);
      e = await this.runde(name, modelle, Math.max(1, Math.min(this.o.zeitlimitMs, rest)));
      if (e.status === "ok" || e.grund === "kontingent") break;
    }
    e = e!;
    e.ms = this.o.jetzt() - t0;
    if (vorher.length) {
      e.diagnose = { ...e.diagnose, angefragt: this.modelle };
      e.diagnose.ursache = [e.diagnose.ursache, `vorher versucht: ${vorher.join("; ")}`].filter(Boolean).join(". ");
    }
    return e;
  }

  /** Eine Anfrage an OpenRouter mit bis zu drei Modellen (OpenRouters eigener Fallback) */
  private async runde(name: string, modelle: string[], zeitlimitMs: number): Promise<KiEinordnung> {
    const t0 = this.o.jetzt();
    const fehler = (grund: KiFehlerGrund, diagnose: KiDiagnose = {}): KiEinordnung =>
      ({ status: "fehler", sicher: false, modell: modelle[0], ms: this.o.jetzt() - t0, grund, diagnose: { angefragt: modelle, ...diagnose } });
    // ein Zeitlimit für beide Versuche zusammen (der zweite ohne response_format und reasoning bekommt nur den Rest)
    const anfrage = (voll: boolean) => this.o.fetch(this.o.url, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${this.o.apiKey}` },
      body: JSON.stringify({
        ...(modelle.length > 1 ? { models: modelle } : { model: modelle[0] }),
        temperature: 0,
        max_tokens: 1200,
        messages: [
          { role: "system", content: `${this.o.anweisung}\n\n${ANTWORTFORMAT}` },
          { role: "user", content: markiereName(name) },
        ],
        ...(voll ? { response_format: { type: "json_object" }, reasoning: { effort: "low", exclude: true } } : {}),
      }),
      signal: AbortSignal.timeout(Math.max(1, zeitlimitMs - (this.o.jetzt() - t0))),
    });
    const geheim = [this.o.apiKey];
    try {
      let antwort = await anfrage(true);
      let wiederholt = false;
      // manche Modelle kennen response_format oder reasoning nicht: einmal ohne beides versuchen
      if (antwort.status === 400 || antwort.status === 422) { antwort = await anfrage(false); wiederholt = true; }
      const http = antwort.status;
      const text = await antwort.text().catch(() => "");
      const fehlerDiag = (ursache: string): KiDiagnose => ({ httpStatus: http, ursache, roh: kuerze(text, 2000, geheim) });
      if (istKontingent(http, text)) return fehler("kontingent", fehlerDiag(`Kontingent des Schlüssels erschöpft (HTTP ${http})`));
      if (http === 429) return fehler("429", fehlerDiag("zu viele Anfragen (429)"));
      if (http >= 500) return fehler("5xx", fehlerDiag(`Fehler beim Anbieter (HTTP ${http})`));
      if (!antwort.ok) return fehler("http", fehlerDiag(`Anfrage abgelehnt (HTTP ${http})${wiederholt ? ", auch ohne response_format und reasoning" : ""}`));
      let body: unknown;
      try {
        body = JSON.parse(text);
      } catch {
        return { status: "offen", sicher: false, modell: modelle[0], ms: this.o.jetzt() - t0, grund: "antwort", diagnose: { angefragt: modelle, httpStatus: http, ursache: "Antwort des Anbieters ist kein JSON", roh: kuerze(text, 2000, geheim) } };
      }
      const e = leseOpenRouterAntwort(body, modelle[0], this.o.jetzt() - t0, http, modelle);
      if (wiederholt && e.diagnose) e.diagnose.ursache = e.diagnose.ursache ? `${e.diagnose.ursache} (zweiter Versuch ohne response_format und reasoning)` : undefined;
      return e;
    } catch (e) {
      const zeit = e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");
      return fehler(zeit ? "zeit" : "netz", { ursache: zeit ? "Zeitlimit überschritten" : `Netzfehler: ${e instanceof Error ? e.message.slice(0, 150) : "unbekannt"}` });
    }
  }
}
