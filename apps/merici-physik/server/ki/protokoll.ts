// Protokoll der KI-Aufrufe für die Verwaltung: Ringpuffer der letzten 100 Aufrufe im Speicher (weg beim Neustart).
// Enthält nie Schlüssel, Header, Kind-Kennung, Namen oder Klasse; nur den eingegebenen Gerätenamen und die gekürzte Rohantwort.
import type { KiEinordnung, KiFehlerGrund } from "./anbieter.ts";
import type { KiProtokollEintrag } from "../../src/shared/api-types.ts";

export const PROTOKOLL_MAX = 100;
export const ROH_MAX = 2000;

const GRUND_TEXT: Record<KiFehlerGrund, string> = {
  "429": "zu viele Anfragen (429)",
  "5xx": "Fehler beim Anbieter (5xx)",
  zeit: "Zeitlimit überschritten",
  netz: "Anbieter nicht erreichbar",
  http: "Anfrage abgelehnt (oft falscher Schlüssel)",
  antwort: "Antwort nicht lesbar",
  schalter: "automatische Pause",
  kontingent: "Kontingent des Schlüssels erschöpft",
};

/** Entfernt alles, was wie ein Schlüssel aussieht, und kürzt */
export function kuerze(text: string | undefined, max = ROH_MAX, geheim: string[] = []): string | undefined {
  if (text === undefined) return undefined;
  let t = text;
  for (const g of geheim) if (g.length >= 6) t = t.split(g).join("[Schlüssel]");
  t = t.replace(/Bearer\s+[A-Za-z0-9._~+/=-]+/gi, "Bearer [Schlüssel]").replace(/\bsk-[A-Za-z0-9_-]{8,}/g, "[Schlüssel]");
  return t.length > max ? `${t.slice(0, max)} … (gekürzt)` : t;
}

export class KiProtokoll {
  private readonly liste: KiProtokollEintrag[] = [];
  private zaehler = 0;
  constructor(private readonly jetzt: () => number = Date.now, private readonly log: (zeile: string, warnung: boolean) => void = (z, w) => (w ? console.warn(z) : console.log(z))) {}

  /** Hält einen echten Aufruf fest und schreibt eine kurze Zeile ins Server-Log (ohne Rohtext und ohne Namen) */
  eintragen(e: KiEinordnung, anbieter: string, geraet: string, quelle: KiProtokollEintrag["quelle"], geheim: string[] = []): KiProtokollEintrag {
    const d = e.diagnose;
    const grund = e.status === "ok" ? "ok" : d?.ursache ?? (e.grund ? GRUND_TEXT[e.grund] : "unbekannt");
    const eintrag: KiProtokollEintrag = {
      id: ++this.zaehler,
      zeit: new Date(this.jetzt()).toISOString(),
      anbieter,
      angefragt: d?.angefragt ?? [e.modell],
      modell: e.modell,
      ...(d?.httpStatus !== undefined ? { httpStatus: d.httpStatus } : {}),
      ergebnis: e.status,
      grund: kuerze(grund, 300, geheim) ?? "",
      dauerMs: Math.round(e.ms),
      geraet: geraet.replace(/\s+/g, " ").trim().slice(0, 80),
      quelle,
      ...(d?.roh !== undefined ? { roh: kuerze(d.roh, ROH_MAX, geheim) } : {}),
    };
    this.liste.push(eintrag);
    if (this.liste.length > PROTOKOLL_MAX) this.liste.splice(0, this.liste.length - PROTOKOLL_MAX);
    this.log(`[ki] ${anbieter} modell=${eintrag.modell} status=${eintrag.httpStatus ?? "-"} ergebnis=${eintrag.ergebnis} grund="${eintrag.grund.replace(/"/g, "'").slice(0, 120)}" dauer=${eintrag.dauerMs}ms${quelle === "test" ? " (Test)" : ""}`, e.status !== "ok");
    return eintrag;
  }

  /** neueste zuerst */
  alle(): KiProtokollEintrag[] {
    return [...this.liste].reverse();
  }
}
