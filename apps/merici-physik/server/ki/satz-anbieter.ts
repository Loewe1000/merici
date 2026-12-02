// Anbieter für die Sätze (A und B): OpenRouter und Schul-KI, gleiche Einstellungen, Zeitlimits, Runden zu drei Modellen und Schutzschalter wie bei
// „Nenne ein Gerät“ (Konstruktion in ki-routen.ts). Eigene Datei, damit die Anbieter für Gerätenamen (openrouter.ts, schul-ki.ts) unverändert bleiben.
// Die Antwort enthält nur Merkmale; kein Urteil, keine Kennung des Kindes, nur der gefilterte Satz geht an die KI.
import type { SatzArt, SatzMerkmale } from "../../src/content/physik/satz-wissen.ts";
import { KI_MODELLE_JE_RUNDE } from "../../src/shared/api-types.ts";
import type { KiDiagnose, KiFehlerGrund } from "./anbieter.ts";
import { istKontingent, ZAEHLT_ALS_AUSFALL } from "./anbieter.ts";
import { modellListe, sucheJson } from "./openrouter.ts";
import { kuerze } from "./protokoll.ts";
import type { Schutzschalter } from "./schutzschalter.ts";
import { ANTWORTFORMAT, ANWEISUNG, SCHEMA, leseMerkmale, markiereSatz } from "./satz.ts";

/** Ergebnis eines Aufrufs; passt in das Protokoll der Verwaltung (gleiche Felder wie KiEinordnung) */
export interface SatzErgebnis {
  /** ok: vollständige, lesbare Antwort; offen: Antwort da, aber unbrauchbar; fehler: Anbieter nicht erreichbar */
  status: "ok" | "offen" | "fehler";
  merkmale?: SatzMerkmale;
  /** der Anbieter sichert seine Antwort ab (Schul-KI: alle Sicherheiten hoch); heißt nur: muss nicht nachgeprüft werden */
  sicher: boolean;
  modell: string;
  anbieter?: string;
  ms: number;
  grund?: KiFehlerGrund;
  diagnose?: KiDiagnose;
}

export interface SatzAnbieter {
  readonly name: string;
  merkmale(art: SatzArt, text: string): Promise<SatzErgebnis>;
  gesundheit?(): Promise<"ok" | "loading" | "fehler">;
}

/** Hülle mit Schutzschalter (wie mitSchutzschalter für Gerätenamen): offen = gar nicht anfragen */
export function satzMitSchutzschalter(anbieter: SatzAnbieter, schalter: Schutzschalter): SatzAnbieter {
  return {
    name: anbieter.name,
    gesundheit: anbieter.gesundheit?.bind(anbieter),
    async merkmale(art, text) {
      const t0 = Date.now();
      const gesperrt = (): SatzErgebnis => ({ status: "fehler", sicher: false, modell: anbieter.name, ms: Date.now() - t0, grund: "schalter" });
      const probe = schalter.zustand() === "probe";
      if (!schalter.erlaubt()) return gesperrt();
      if (probe && anbieter.gesundheit) {
        const g = await anbieter.gesundheit().catch(() => "fehler" as const);
        if (g !== "ok") { schalter.meldeAusfall(); return gesperrt(); }
      }
      const e = await anbieter.merkmale(art, text);
      if (e.status === "fehler" && e.grund === "kontingent") schalter.meldeKontingent();
      else if (e.status === "fehler" && e.grund && ZAEHLT_ALS_AUSFALL.has(e.grund)) schalter.meldeAusfall();
      else if (e.status === "ok" || e.status === "offen") schalter.meldeErfolg();
      else if (probe) schalter.meldeAusfall();
      return e;
    },
  };
}

// ---------------------------------------------------------------- OpenRouter

export interface SatzOpenRouterOptionen {
  apiKey: string;
  modell?: string | string[];
  url: string;
  zeitlimitMs: number;
  gesamtMs: number;
  /** vollständige Anweisungen je Art (Standard: ANWEISUNG) */
  anweisungen?: Record<SatzArt, string>;
  fetch?: typeof fetch;
  jetzt?: () => number;
}

/** Liest eine Chat-Antwort von OpenRouter zu den Merkmalen eines Satzes (tolerant bei der Form, streng bei den Werten) */
export function leseSatzAntwort(art: SatzArt, body: unknown, angefragt: string, ms: number, httpStatus?: number, modelle?: string[], satz?: string): SatzErgebnis {
  const echt = (body as { model?: unknown } | null)?.model;
  const modell = typeof echt === "string" && echt.trim() && echt.length <= 100 ? echt.trim() : angefragt;
  const basis = { ...(httpStatus !== undefined ? { httpStatus } : {}), angefragt: modelle ?? [angefragt] };
  const offen = (ursache: string, roh?: string): SatzErgebnis => ({ status: "offen", sicher: false, modell, ms, grund: "antwort", diagnose: { ...basis, ursache, ...(roh !== undefined ? { roh: kuerze(roh) } : {}) } });
  const b = body as { choices?: Array<{ message?: { content?: unknown }; finish_reason?: unknown }>; error?: { message?: unknown } } | null;
  const wahl = b?.choices?.[0];
  if (!wahl) {
    const fehler = b?.error?.message;
    return offen(typeof fehler === "string" && fehler ? `Anbieter meldet einen Fehler: ${fehler.slice(0, 200)}` : "keine Antwort im Ergebnis (choices fehlt oder ist leer)", body === undefined ? undefined : JSON.stringify(body));
  }
  const c = wahl.message?.content;
  const inhalt = typeof c === "string" ? c : Array.isArray(c) ? c.map((p) => (typeof p === "string" ? p : (p as { type?: unknown; text?: unknown } | null)?.type === "text" && typeof (p as { text?: unknown }).text === "string" ? (p as { text: string }).text : "")).join("") : null;
  const ende = typeof wahl.finish_reason === "string" ? wahl.finish_reason : undefined;
  if (inhalt === null || !inhalt.trim()) return offen(ende === "length" ? "leere Antwort, finish_reason=length (Tokenlimit erreicht, vermutlich beim Nachdenken)" : `leere Antwort${ende ? `, finish_reason=${ende}` : ""}`, "");
  if (inhalt.length > 20000) return offen("Antwort zu lang", inhalt);
  const j = sucheJson(inhalt);
  if ("grund" in j) return offen(`${j.grund}${ende === "length" ? ", finish_reason=length (Tokenlimit, Antwort abgeschnitten)" : ""}`, inhalt);
  const r = leseMerkmale(art, j.wert, satz);
  if ("grund" in r) return offen(r.grund, inhalt);
  // eine vollständige Antwort gilt als sicher: sie muss nicht nachgeprüft werden
  return { status: "ok", merkmale: r.merkmale, sicher: true, modell, ms, diagnose: { ...basis, roh: kuerze(inhalt) } };
}

export class SatzOpenRouterAnbieter implements SatzAnbieter {
  readonly name = "openrouter";
  private readonly modelle: string[];
  private readonly o: Required<Omit<SatzOpenRouterOptionen, "fetch" | "jetzt" | "modell">> & { fetch: typeof fetch; jetzt: () => number };

  constructor(optionen: SatzOpenRouterOptionen) {
    this.modelle = modellListe(optionen.modell);
    this.o = { apiKey: optionen.apiKey, url: optionen.url, zeitlimitMs: optionen.zeitlimitMs, gesamtMs: optionen.gesamtMs, anweisungen: optionen.anweisungen ?? ANWEISUNG, fetch: optionen.fetch ?? fetch, jetzt: optionen.jetzt ?? Date.now };
  }

  /** Runden zu je KI_MODELLE_JE_RUNDE Modellen; die nächste Runde nur bei Ausfall oder unbrauchbarer Antwort und solange Zeit bleibt */
  async merkmale(art: SatzArt, text: string): Promise<SatzErgebnis> {
    const t0 = this.o.jetzt();
    const runden: string[][] = [];
    for (let i = 0; i < this.modelle.length; i += KI_MODELLE_JE_RUNDE) runden.push(this.modelle.slice(i, i + KI_MODELLE_JE_RUNDE));
    const vorher: string[] = [];
    let e: SatzErgebnis | undefined;
    for (const modelle of runden) {
      const rest = this.o.gesamtMs - (this.o.jetzt() - t0);
      if (e && rest < 1000) break;
      if (e) vorher.push(`${e.diagnose?.angefragt?.join(", ") ?? e.modell}: ${e.diagnose?.ursache ?? e.grund ?? e.status}`);
      e = await this.runde(art, text, modelle, Math.max(1, Math.min(this.o.zeitlimitMs, rest)));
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

  private async runde(art: SatzArt, text: string, modelle: string[], zeitlimitMs: number): Promise<SatzErgebnis> {
    const t0 = this.o.jetzt();
    const fehler = (grund: KiFehlerGrund, diagnose: KiDiagnose = {}): SatzErgebnis => ({ status: "fehler", sicher: false, modell: modelle[0], ms: this.o.jetzt() - t0, grund, diagnose: { angefragt: modelle, ...diagnose } });
    const anfrage = (voll: boolean) => this.o.fetch(this.o.url, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${this.o.apiKey}` },
      body: JSON.stringify({
        ...(modelle.length > 1 ? { models: modelle } : { model: modelle[0] }),
        temperature: 0,
        max_tokens: 1200,
        messages: [
          { role: "system", content: `${this.o.anweisungen[art]}\n\n${ANTWORTFORMAT[art]}` },
          { role: "user", content: markiereSatz(text) },
        ],
        ...(voll ? { response_format: { type: "json_object" }, reasoning: { effort: "low", exclude: true } } : {}),
      }),
      signal: AbortSignal.timeout(Math.max(1, zeitlimitMs - (this.o.jetzt() - t0))),
    });
    const geheim = [this.o.apiKey];
    try {
      let antwort = await anfrage(true);
      let wiederholt = false;
      if (antwort.status === 400 || antwort.status === 422) { antwort = await anfrage(false); wiederholt = true; }
      const http = antwort.status;
      const roh = await antwort.text().catch(() => "");
      const diag = (ursache: string): KiDiagnose => ({ httpStatus: http, ursache, roh: kuerze(roh, 2000, geheim) });
      if (istKontingent(http, roh)) return fehler("kontingent", diag(`Kontingent des Schlüssels erschöpft (HTTP ${http})`));
      if (http === 429) return fehler("429", diag("zu viele Anfragen (429)"));
      if (http >= 500) return fehler("5xx", diag(`Fehler beim Anbieter (HTTP ${http})`));
      if (!antwort.ok) return fehler("http", diag(`Anfrage abgelehnt (HTTP ${http})${wiederholt ? ", auch ohne response_format und reasoning" : ""}`));
      let body: unknown;
      try { body = JSON.parse(roh); } catch {
        return { status: "offen", sicher: false, modell: modelle[0], ms: this.o.jetzt() - t0, grund: "antwort", diagnose: { angefragt: modelle, httpStatus: http, ursache: "Antwort des Anbieters ist kein JSON", roh: kuerze(roh, 2000, geheim) } };
      }
      return leseSatzAntwort(art, body, modelle[0], this.o.jetzt() - t0, http, modelle, text);
    } catch (e) {
      const zeit = e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");
      return fehler(zeit ? "zeit" : "netz", { ursache: zeit ? "Zeitlimit überschritten" : `Netzfehler: ${e instanceof Error ? e.message.slice(0, 150) : "unbekannt"}` });
    }
  }
}

// ---------------------------------------------------------------- Schul-KI

export interface SatzSchulKiOptionen { url: string; apiKey: string; zeitlimitMs: number; anweisungen?: Record<SatzArt, string>; fetch?: typeof fetch; jetzt?: () => number }
export const SATZ_SICHER_AB = 0.9;

export class SatzSchulKiAnbieter implements SatzAnbieter {
  readonly name = "schul-ki";
  private readonly o: Required<Omit<SatzSchulKiOptionen, "fetch" | "jetzt">> & { fetch: typeof fetch; jetzt: () => number };

  constructor(optionen: SatzSchulKiOptionen) {
    this.o = { url: optionen.url.replace(/\/+$/, ""), apiKey: optionen.apiKey, zeitlimitMs: optionen.zeitlimitMs, anweisungen: optionen.anweisungen ?? ANWEISUNG, fetch: optionen.fetch ?? fetch, jetzt: optionen.jetzt ?? Date.now };
  }

  private fehler(t0: number, grund: KiFehlerGrund, status: SatzErgebnis["status"] = "fehler", diagnose: KiDiagnose = {}): SatzErgebnis {
    return { status, sicher: false, modell: "schul-ki", ms: this.o.jetzt() - t0, grund, diagnose: { angefragt: ["schul-ki"], ...diagnose } };
  }

  async merkmale(art: SatzArt, text: string): Promise<SatzErgebnis> {
    const t0 = this.o.jetzt();
    let antwort: Response;
    try {
      antwort = await this.o.fetch(`${this.o.url}/v1/extract`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-api-key": this.o.apiKey },
        body: JSON.stringify({ text: markiereSatz(text), anweisung: this.o.anweisungen[art], schema: SCHEMA[art] }),
        signal: AbortSignal.timeout(this.o.zeitlimitMs),
      });
    } catch (e) {
      const zeit = e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");
      return this.fehler(t0, zeit ? "zeit" : "netz", "fehler", { ursache: zeit ? "Zeitlimit überschritten" : `Netzfehler: ${e instanceof Error ? e.message.slice(0, 150) : "unbekannt"}` });
    }
    const http = antwort.status;
    const roh = await antwort.text().catch(() => "");
    const diag = (ursache: string): KiDiagnose => ({ httpStatus: http, ursache, roh: kuerze(roh, 2000, [this.o.apiKey]) });
    if (istKontingent(http, roh)) return this.fehler(t0, "kontingent", "fehler", diag(`Kontingent des Schlüssels erschöpft (HTTP ${http})`));
    if (http === 429) return this.fehler(t0, "429", "fehler", diag("zu viele Anfragen (429)"));
    if (http >= 500) return this.fehler(t0, "5xx", "fehler", diag(`Fehler bei der Schul-KI (HTTP ${http})`));
    if (!antwort.ok) return this.fehler(t0, "http", "fehler", diag(`Anfrage abgelehnt (HTTP ${http})`));
    let json: unknown;
    try { json = JSON.parse(roh); } catch { return this.fehler(t0, "antwort", "offen", diag("Antwort der Schul-KI ist kein JSON")); }
    const ergebnis = (json as { ergebnis?: unknown } | null)?.ergebnis;
    const gelesen = leseMerkmale(art, ergebnis, text);
    if ("grund" in gelesen) return this.fehler(t0, "antwort", "offen", { httpStatus: http, ursache: ergebnis === undefined ? "Feld ergebnis fehlt" : gelesen.grund, roh: kuerze(roh, 2000, [this.o.apiKey]) });
    const s = ((ergebnis as { _sicherheit?: Record<string, unknown> })._sicherheit ?? {}) as Record<string, unknown>;
    const werte = Object.values(s).filter((x): x is number => typeof x === "number");
    return {
      status: "ok", merkmale: gelesen.merkmale, sicher: werte.length > 0 && Math.min(...werte) >= SATZ_SICHER_AB, modell: "schul-ki", ms: this.o.jetzt() - t0,
      diagnose: { angefragt: ["schul-ki"], httpStatus: http, roh: kuerze(roh, 2000, [this.o.apiKey]) },
    };
  }

  async gesundheit(): Promise<"ok" | "loading" | "fehler"> {
    try {
      const antwort = await this.o.fetch(`${this.o.url}/health`, { signal: AbortSignal.timeout(this.o.zeitlimitMs) });
      if (!antwort.ok) return "fehler";
      const json = (await antwort.json()) as { status?: string };
      return json.status === "ok" ? "ok" : json.status === "loading" ? "loading" : "fehler";
    } catch { return "fehler"; }
  }
}
