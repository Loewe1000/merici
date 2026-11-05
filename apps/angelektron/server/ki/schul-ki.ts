// Anbieter für die Schul-KI-API (lokales Modell auf dem Schulserver): POST /v1/extract.
// Warum /v1/extract und nicht /v1/wandler: wandler liefert nur EINE aufgenommene und EINE abgegebene Energieform und keine
// Aussage „ist das ein Gerät?“. Wir brauchen mehrere Ziele, die Umgebung und ein Nein bei Unsinn. extract nimmt ein eigenes
// Schema; enum-Felder (auch Listen) bekommen dort je Objekt eine Sicherheit unter "_sicherheit".
import type { EnergyForm } from "../../src/content/types.ts";
import { istKontingent, type KiAnbieter, type KiDiagnose, type KiEinordnung, type KiFehlerGrund } from "./anbieter.ts";
import { kuerze } from "./protokoll.ts";
import { ANWEISUNG, SCHEMA, leseEinordnungMitGrund, markiereName, vollstaendig } from "./einordnung.ts";

export const SICHER_AB = 0.9;
export const ZEITLIMIT_MS = 12000; // Server braucht im Mittel 7,5 s je neue Frage (CPU)

export interface SchulKiOptionen {
  /** Basis-URL ohne /v1, z. B. https://ki.example.de */
  url: string;
  apiKey: string;
  zeitlimitMs?: number;
  /** vollständige Anweisung (Standard: ANWEISUNG); die Verwaltung kann den änderbaren Teil ersetzen */
  anweisung?: string;
  /** für Tests: eigene fetch-Funktion */
  fetch?: typeof fetch;
  jetzt?: () => number;
}

const MODELL = "schul-ki";

export class SchulKiAnbieter implements KiAnbieter {
  readonly name = "schul-ki";
  private readonly o: Required<Omit<SchulKiOptionen, "fetch" | "jetzt">> & { fetch: typeof fetch; jetzt: () => number };

  constructor(optionen: SchulKiOptionen) {
    this.o = {
      url: optionen.url.replace(/\/+$/, ""),
      apiKey: optionen.apiKey,
      zeitlimitMs: optionen.zeitlimitMs ?? ZEITLIMIT_MS,
      anweisung: optionen.anweisung ?? ANWEISUNG,
      fetch: optionen.fetch ?? fetch,
      jetzt: optionen.jetzt ?? Date.now,
    };
  }

  private fehler(t0: number, grund: KiFehlerGrund, status: KiEinordnung["status"] = "fehler", diagnose: KiDiagnose = {}): KiEinordnung {
    return { status, sicher: false, modell: MODELL, ms: this.o.jetzt() - t0, grund, diagnose: { angefragt: [MODELL], ...diagnose } };
  }

  async einordnen(name: string): Promise<KiEinordnung> {
    const t0 = this.o.jetzt();
    let antwort: Response;
    try {
      antwort = await this.o.fetch(`${this.o.url}/v1/extract`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-api-key": this.o.apiKey },
        body: JSON.stringify({ text: markiereName(name), anweisung: this.o.anweisung, schema: SCHEMA }),
        signal: AbortSignal.timeout(this.o.zeitlimitMs),
      });
    } catch (e) {
      const zeit = e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");
      return this.fehler(t0, zeit ? "zeit" : "netz", "fehler", { ursache: zeit ? "Zeitlimit überschritten" : `Netzfehler: ${e instanceof Error ? e.message.slice(0, 150) : "unbekannt"}` });
    }
    const http = antwort.status;
    const text = await antwort.text().catch(() => "");
    const diag = (ursache: string): KiDiagnose => ({ httpStatus: http, ursache, roh: kuerze(text, 2000, [this.o.apiKey]) });
    if (istKontingent(http, text)) return this.fehler(t0, "kontingent", "fehler", diag(`Kontingent des Schlüssels erschöpft (HTTP ${http})`));
    if (http === 429) return this.fehler(t0, "429", "fehler", diag("zu viele Anfragen (429)"));
    if (http >= 500) return this.fehler(t0, "5xx", "fehler", diag(`Fehler bei der Schul-KI (HTTP ${http})`));
    if (!antwort.ok) return this.fehler(t0, "http", "fehler", diag(`Anfrage abgelehnt (HTTP ${http})`));
    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch {
      return this.fehler(t0, "antwort", "offen", diag("Antwort der Schul-KI ist kein JSON"));
    }
    const ergebnis = (json as { ergebnis?: unknown } | null)?.ergebnis;
    const gelesen = leseEinordnungMitGrund(ergebnis);
    if ("grund" in gelesen) return this.fehler(t0, "antwort", "offen", { httpStatus: http, ursache: ergebnis === undefined ? "Feld ergebnis fehlt" : gelesen.grund, roh: kuerze(text, 2000, [this.o.apiKey]) });
    const daten = gelesen.daten;

    const s = ((ergebnis as { _sicherheit?: Record<string, unknown> })._sicherheit ?? {}) as Record<string, unknown>;
    const wert = (feld: string): number | undefined => typeof s[feld] === "number" ? s[feld] as number : undefined;
    // Sicherheiten, die zur Antwort gehören; Listenfelder haben nur dann eine, wenn sie nicht leer sind
    const gefordert: Array<number | undefined> = [wert("ist_geraet")];
    if (daten.istGeraet) {
      if (daten.speicher) gefordert.push(wert("speicher"));
      else {
        gefordert.push(wert("eingang"), daten.ziel.length ? wert("ziel") : undefined);
        if (daten.umgebung.length) gefordert.push(wert("umgebung"));
      }
    }
    const vorhanden = gefordert.filter((x): x is number => x !== undefined);
    const sicherheit = vorhanden.length ? Math.min(...vorhanden) : undefined;
    // Bei einem Wandler gelten ein leeres Ziel oder ein Eingang „keine“ nie als sicher
    const sicher = !gefordert.includes(undefined) && vollstaendig(daten) && sicherheit !== undefined && sicherheit >= SICHER_AB;

    return {
      status: "ok",
      istGeraet: daten.istGeraet,
      eingang: daten.eingang as EnergyForm | undefined,
      ziel: daten.ziel,
      umgebung: daten.umgebung,
      ...(daten.speicher ? { speicher: daten.speicher } : {}),
      ...(daten.keinWort ? { keinWort: true } : {}),
      ...(daten.offenGrund ? { offenGrund: daten.offenGrund } : {}),
      sicher,
      sicherheit,
      modell: MODELL,
      ms: this.o.jetzt() - t0,
      diagnose: { angefragt: [MODELL], httpStatus: http, roh: kuerze(text, 2000, [this.o.apiKey]) },
    };
  }

  /** GET /health (ohne Schlüssel): "loading" solange das Modell lädt */
  async gesundheit(): Promise<"ok" | "loading" | "fehler"> {
    try {
      const antwort = await this.o.fetch(`${this.o.url}/health`, { signal: AbortSignal.timeout(this.o.zeitlimitMs) });
      if (!antwort.ok) return "fehler";
      const json = (await antwort.json()) as { status?: string };
      return json.status === "ok" ? "ok" : json.status === "loading" ? "loading" : "fehler";
    } catch {
      return "fehler";
    }
  }
}
