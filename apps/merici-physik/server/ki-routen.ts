// Routen des KI-Freitexts („Nenne ein Gerät“), Vertrag: docs/physik/NEUE-AUFGABENTYPEN.md, „KI-Freitext (Technik)“.
//   /api/ki/status                  Kind: läuft der Freitext (sonst Auswahl-Rückfall)?
//   /api/ki/urteil                  Kind: Urteil über eine Eingabe (Liste → Wissensbasis → KI)
//   /api/ki/satz                    Kind: Urteil über einen Satz (A „Sag es in einem Satz“, B „Wo ist die Energie geblieben?“): KI liest Merkmale, der Server vergleicht
//   /api/ki/saetze                  Lehrkraft: die Sätze der Kinder ohne Namen; POST /:id entscheidet richtig/falsch, POST /:id/zurueck nimmt es zurück
//   /api/ki/antworten               Lehrkraft: gleiche Antworten gruppiert; POST /:verdictId entscheidet richtig/falsch, POST /:verdictId/zurueck nimmt es zurück
//   /api/ki/klasse/:id/pause        Lehrkraft: „KI-Freitext heute aus“ für eine Klasse
//   /api/notices                    Kind: Mitteilungen (z. B. nachgeprüfte Antwort), POST /:id/gesehen
//   /api/admin/ki                   Admin: Anbieter, Ersatz, Modelle, Schlüssel, Adressen, Zeitlimits, Limits, Zähler; /modelle (Live-Liste), POST /test (Verbindung), GET /protokoll (letzte 100 Aufrufe)
// Eingehängt über die Aktivitäten-Registry (activities.app.ts → ki-aktivitaet.ts). Die Schlüssel liegen verschlüsselt in
// app_settings und verlassen den Server nie. An den Anbieter geht nur der gefilterte Gerätename.
import { Hono, type Context } from "hono";
import type {
  KiAdminAntwort, KiAdminEinstellungen, KiAdminUpdate, KiAntwortGruppe, KiAntwortenListe, KiEntscheidung, KiEntscheidungErgebnis, KiKlassePause, KiSaetzeListe, KiSatzAntwort, KiSatzEntscheidungErgebnis, KiSatzZurueck, KiAntwortZurueck, KiZurueckErgebnis, KiSatzEintrag, KiStatus, KiUrteilAnfrage, KiUrteilAntwort,
} from "../src/shared/api-types.ts";
import {
  KI_ANBIETER_WAHL, KI_GESAMT_MAX_MS, KI_MODELLE_MAX, KI_ZEIT_MAX_S, KI_ZEIT_MIN_S, OPENROUTER_STANDARD_URL, kiModelleAusText,
  KI_ANWEISUNG_ARTEN, KI_ANWEISUNG_MAX, type KiAnweisungArt, type KiProbeAntwort,
  type KiAnbieterArt, type KiModelleAntwort, type KiModellEintrag, type KiProtokollAntwort, type KiTestAntwort,
} from "../src/shared/api-types.ts";
import { bereinige } from "../src/content/physik/freitext-vorfilter.ts";
import { enthaeltPersoenliches, TEXT_PERSOENLICH } from "../src/content/physik/freitext-datenschutz.ts";
import { kiFreitextGesperrt, TEXT_KI_GESPERRT } from "./ki/sperre.ts";
import { aufgabeGueltig, aufgabeSchluessel, rulingAusMerkmalen, type SatzRuling } from "../src/content/physik/satz-wissen.ts";
import { satzVorfilter } from "../src/content/physik/satz-vorfilter.ts";
import { normalisiere } from "../src/content/physik/geraete-wissen.ts";
import type { EnergyForm } from "../src/content/types.ts";
import type { AppEnv } from "./api.ts";
import { ACCESSIBLE_CLASSES_SQL, requireClassAccess } from "./access.ts";
import type { Config } from "./config.ts";
import { all, get, run, nowIso, transaction, type Db, type UserRow } from "./db.ts";
import { isAdmin } from "./sessions.ts";
import { HttpError, readJson } from "@schule/kern/server/errors.ts";
import { checkTarget, rateLimit, readLimited, safeFetch } from "@schule/luecken/server/workshop-safety.ts";
import type { KiAnbieter, KiEinordnung } from "./ki/anbieter.ts";
import { OPENROUTER_MODELLE, OPENROUTER_STANDARD_MODELL, OpenRouterAnbieter, modellListe, modellEintraege } from "./ki/openrouter.ts";
import { SchulKiAnbieter } from "./ki/schul-ki.ts";
import { Schutzschalter, mitSchutzschalter } from "./ki/schutzschalter.ts";
import { KiProtokoll, PROTOKOLL_MAX, kuerze } from "./ki/protokoll.ts";
import { ANWEISUNG_FEST, ANWEISUNG_STANDARD, anweisungGeraet } from "./ki/einordnung.ts";
import { SATZ_FEST, SATZ_STANDARD, anweisungSatz, merkmaleText } from "./ki/satz.ts";
import { SatzOpenRouterAnbieter, SatzSchulKiAnbieter, satzMitSchutzschalter, type SatzAnbieter, type SatzErgebnis } from "./ki/satz-anbieter.ts";
import { entscheideSatz, leseSaetze, merkeSatz, nimmSatzZurueck, zaehleUngeprueft, type SatzZeile } from "./ki/satz-daten.ts";
import { beurteile, type WissenEintrag } from "./ki/urteil.ts";
import {
  STANDARD_URL, sorgeFuerVerdictSpalten, anweisungsAbdruck, leseEigeneAnweisungen, speichereEigeneAnweisungen, aufrufeHeute, aufrufeMonat, benachrichtige, entschieden, findeUrteil, frageGueltig, frageSatz, frageSchluessel,
  klassePausiert, leseEinordnung, leseEinstellungen, leseSchluessel, merkeKiErgebnis, mitteilungGesehen, notiereAufruf, offeneMitteilungen, pauseHeute,
  schluesselInfo, setzePause, sichereEinordnung, speichereEinstellungen, speichereSchluessel, type KiEinstellungenOhneSchluessel, zaehlerMonat, type VerdictRow,
} from "./ki/daten.ts";

export interface KiDeps { db: Db; config: Config; secret: string }
type Ctx = Context<AppEnv>;

const requireUser = (c: Ctx): UserRow => {
  const user = c.get("user");
  if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
  return user;
};
const requireTeacher = (c: Ctx): UserRow => {
  const user = requireUser(c);
  if (user.role !== "teacher") throw new HttpError(403, "Das dürfen nur Lehrkräfte.");
  return user;
};

/** Abruf über die Zielprüfung mit festgenagelter Adresse; nur die Schul-KI-API darf im eigenen (privaten) Netz liegen */
function geprueftesFetch(privat: boolean): typeof fetch {
  return (async (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
    const ziel = await checkTarget(String(input), { privat });
    return safeFetch(ziel, { method: init?.method, headers: init?.headers as Record<string, string> | undefined, body: init?.body as string | undefined, signal: init?.signal ?? undefined });
  }) as typeof fetch;
}

const MAX_JE_LUECKE = 2;
const LUECKE_FENSTER_MS = 60 * 60 * 1000;
const ERSTE_WOCHE_MS = 7 * 24 * 60 * 60 * 1000;

/** Dienst hinter den Routen (auch für Tests und das MCP-Werkzeug nutzbar) */
export function kiDienst({ db, config, secret }: KiDeps) {
  sorgeFuerVerdictSpalten(db);
  const schalterJeAnbieter = new Map<string, Schutzschalter>();
  const jeLuecke = new Map<string, number[]>();
  /** Protokoll der letzten 100 KI-Aufrufe (nur im Speicher), für die Verwaltung */
  const protokoll = new KiProtokoll();

  /** Anweisungen für die Aufrufe: eigene Fassungen der Verwaltung oder Standard, jeweils mit den festen Teilen */
  function anweisungen(): { geraet: string; satz: Record<"wandler" | "erhaltung", string> } {
    const e = leseEigeneAnweisungen(db);
    return { geraet: anweisungGeraet(e.geraet), satz: { wandler: anweisungSatz("wandler", e.wandler), erhaltung: anweisungSatz("erhaltung", e.erhaltung) } };
  }

  /** Anbieter der Art `art` mit den gespeicherten Einstellungen; null = Schlüssel fehlt oder KI-Freitext auf dem Server gesperrt. `zeitMs` kürzt das Zeitlimit.
   *  OpenRouter: das Zeitlimit gilt je Runde (bis zu drei Modelle), alle Runden zusammen höchstens `zeitMs` bzw. KI_GESAMT_MAX_MS. */
  function bauen(art: KiAnbieterArt, zeitMs?: number, anweisung = anweisungen().geraet): { art: KiAnbieterArt; basis: KiAnbieter; signatur: string; zeitMs: number } | null {
    if (kiFreitextGesperrt()) return null;
    const k = leseEinstellungen(db);
    const key = leseSchluessel(db, secret, art);
    if (!key) return null;
    if (art === "schul") {
      if (!k.url) return null;
      const z = Math.min(zeitMs ?? Infinity, k.zeitSchul * 1000);
      return { art, basis: new SchulKiAnbieter({ url: k.url, apiKey: key, zeitlimitMs: z, anweisung, fetch: geprueftesFetch(true) }), signatur: `schul|${k.url}|${key.length}`, zeitMs: z };
    }
    const z = Math.min(zeitMs ?? Infinity, k.zeitOpenrouter * 1000);
    return {
      art, zeitMs: z, signatur: `or|${k.modell}|${k.openrouterUrl}|${key.length}`,
      basis: new OpenRouterAnbieter({ apiKey: key, modell: modellListe(k.modell), url: `${k.openrouterUrl}/chat/completions`, zeitlimitMs: z, anweisung, gesamtMs: Math.min(zeitMs ?? KI_GESAMT_MAX_MS, KI_GESAMT_MAX_MS), fetch: geprueftesFetch(false) }),
    };
  }
  /** Hauptanbieter und, falls eingestellt, Ersatz (nur eingerichtete); Leerliste = aus oder nicht eingerichtet */
  function kette(): KiAnbieterArt[] {
    const k = leseEinstellungen(db);
    if (k.anbieter === "aus") return [];
    return ([k.anbieter, k.ersatz] as Array<KiAnbieterArt | "kein">).filter((a): a is KiAnbieterArt => a !== "kein" && !!bauen(a));
  }
  /** erster eingerichteter Anbieter der Kette (Haupt, sonst Ersatz); null = aus oder nicht eingerichtet */
  function anbieter(): { basis: KiAnbieter; signatur: string } | null {
    const art = kette()[0];
    return art ? bauen(art) : null;
  }
  const schalterFuer = (signatur: string): Schutzschalter => {
    let s = schalterJeAnbieter.get(signatur);
    if (!s) { if (schalterJeAnbieter.size > 8) schalterJeAnbieter.clear(); s = new Schutzschalter(); schalterJeAnbieter.set(signatur, s); }
    return s;
  };

  /** Läuft der Freitext (allgemein, ohne Blick auf ein bestimmtes Kind)? Sonst der Grund für die Verwaltung. */
  function allgemeinerGrund(): string | null {
    if (kiFreitextGesperrt()) return TEXT_KI_GESPERRT;
    const k = leseEinstellungen(db);
    if (k.anbieter === "aus") return "KI-Freitext ist aus, weil der Anbieter auf „Aus“ steht. Die Kinder wählen dann aus vier Karten.";
    const arten = kette();
    if (!arten.length) return `KI-Freitext ist aus, weil der Schlüssel für ${k.anbieter === "schul" ? "die Schul-KI-API" : "OpenRouter"} fehlt. Die Kinder wählen dann aus vier Karten.`;
    const offen = arten.map((art) => schalterFuer(bauen(art)!.signatur)).filter((sch) => sch.zustand() === "offen");
    const name = (art: KiAnbieterArt) => (art === "schul" ? "die Schul-KI" : "OpenRouter");
    if (offen.length === arten.length && arten.some((art) => schalterFuer(bauen(art)!.signatur).wegenKontingent())) {
      const leer = arten.filter((art) => schalterFuer(bauen(art)!.signatur).wegenKontingent()).map(name).join(" und ");
      return `KI-Freitext ist pausiert, weil das Kontingent des Schlüssels für ${leer} erschöpft ist. Die App probiert es alle 30 Minuten wieder. Die Kinder wählen solange aus vier Karten.`;
    }
    if (offen.length === arten.length) return `KI-Freitext ist kurz aus, weil ${arten.length > 1 ? "kein Anbieter" : "der Anbieter"} antwortet (automatische Pause, noch etwa ${Math.ceil(Math.min(...offen.map((sch) => sch.restSekunden())) / 60)} Minuten). Die Kinder wählen solange aus vier Karten.`;
    if (k.tageslimit > 0 && aufrufeHeute(db) >= k.tageslimit) return "KI-Freitext ist für heute aus, weil das Tageslimit erreicht ist. Die Kinder wählen dann aus vier Karten.";
    return null;
  }

  function freitextAn(user: UserRow): boolean {
    if (allgemeinerGrund()) return false;
    const k = leseEinstellungen(db);
    if (k.monatslimitJeKind > 0 && aufrufeMonat(db, user.id) >= k.monatslimitJeKind) return false;
    if (user.role === "student" && klassePausiert(db, user.id)) return false;
    return true;
  }

  /** Sätze: mehrere Versuche je Aufgabe und Stunde sind normal (anders als bei einem Gerätenamen) */
  const MAX_SATZ_JE_LUECKE = 10;
  const satzLueckeFrei = (key: string, now = Date.now()): boolean => (jeLuecke.get(key) ?? []).filter((t) => now - t < LUECKE_FENSTER_MS).length < MAX_SATZ_JE_LUECKE;
  const satzLueckeMerken = (key: string, now = Date.now()) => lueckeMerken(key, now);
  const lueckeFrei = (key: string, now = Date.now()): boolean => (jeLuecke.get(key) ?? []).filter((t) => now - t < LUECKE_FENSTER_MS).length < MAX_JE_LUECKE;
  function lueckeMerken(key: string, now = Date.now()) {
    jeLuecke.set(key, [...(jeLuecke.get(key) ?? []).filter((t) => now - t < LUECKE_FENSTER_MS), now]);
    if (jeLuecke.size > 5000) for (const [k, v] of jeLuecke) if (v.every((t) => now - t >= LUECKE_FENSTER_MS)) jeLuecke.delete(k);
  }

  /** Fragt einen Anbieter über seinen Schutzschalter; zählt echte Aufrufe für Limits und Zähler */
  async function frageAnbieter(a: { art: KiAnbieterArt; basis: KiAnbieter; signatur: string }, name: string, userId: string): Promise<KiEinordnung> {
    const e = await mitSchutzschalter(a.basis, schalterFuer(a.signatur)).einordnen(name);
    if (e.grund !== "schalter") {
      // echter Aufruf (auch ein fehlgeschlagener): zählt für Limits und Zähler
      notiereAufruf(db, userId, a.basis.name, e.ms);
      protokoll.eintragen(e, a.basis.name, name, "freitext", [leseSchluessel(db, secret, a.art) ?? ""]);
    }
    return { ...e, anbieter: a.basis.name };
  }

  /** Anbieter für eine Anfrage: erst die Wissensbasis (früher sicher Eingeordnetes), dann Limits, Schutzschalter und echter Aufruf.
   *  Fällt der Hauptanbieter aus (Fehler, Zeit, Schutzschalter offen), fragt der Ersatz; der ganze Weg dauert höchstens KI_GESAMT_MAX_MS. */
  function kiFuerAnfrage(user: UserRow, lueckeKey: string): KiAnbieter | undefined {
    if (!freitextAn(user)) return undefined;
    const arten = kette();
    if (!arten.length) return undefined;
    const k = leseEinstellungen(db);
    const hauptName = arten[0] === "schul" ? "schul-ki" : "openrouter";
    return {
      name: hauptName,
      async einordnen(name: string): Promise<KiEinordnung> {
        const frueher = sichereEinordnung(db, normalisiere(name), anweisungsAbdruck(anweisungen().geraet));
        if (frueher) {
          return { status: "ok", sicher: true, istGeraet: frueher.istGeraet, eingang: frueher.eingang ?? undefined, ziel: frueher.ziel, umgebung: frueher.umgebung, ...(frueher.speicher ? { speicher: frueher.speicher } : {}), modell: frueher.modell, anbieter: frueher.anbieter, ms: 0 };
        }
        const gesperrt = (): KiEinordnung => ({ status: "fehler", sicher: false, modell: hauptName, ms: 0, grund: "schalter" });
        if (!lueckeFrei(lueckeKey)) return gesperrt();
        const limitErreicht = () => (k.tageslimit > 0 && aufrufeHeute(db) >= k.tageslimit) || (k.monatslimitJeKind > 0 && aufrufeMonat(db, user.id) >= k.monatslimitJeKind);
        const t0 = Date.now();
        let e: KiEinordnung = gesperrt();
        // eine Anfrage des Kindes zählt für die Grenze je Lücke einmal, auch wenn Haupt- und Ersatzanbieter gefragt werden
        let echt = false;
        for (const art of arten) {
          if (limitErreicht()) break;
          const rest = KI_GESAMT_MAX_MS - (Date.now() - t0);
          if (rest < KI_ZEIT_MIN_S * 1000) break;
          const a = bauen(art, rest);
          if (!a) continue;
          e = await frageAnbieter(a, name, user.id);
          echt ||= e.grund !== "schalter";
          // brauchbare Antwort (ok oder offen) beendet den Weg; nur Ausfälle gehen zum Ersatz
          if (e.status !== "fehler") break;
        }
        if (echt) lueckeMerken(lueckeKey);
        return e;
      },
    };
  }

  /** Urteil für eine Eingabe des Kindes */
  async function urteil(user: UserRow, body: Record<string, unknown>): Promise<KiUrteilAntwort> {
    const frage = frageGueltig(body.frage);
    if (!frage) throw new HttpError(400, "Die Frage fehlt oder ist ungültig.");
    if (typeof body.text !== "string" || body.text.length > 500) throw new HttpError(400, "Der Text fehlt oder ist zu lang.");
    rateLimit(`ki-urteil:${user.id}`, 40, 60_000, "Das geht gerade zu schnell. Warte einen Moment und versuch es dann nochmal.");
    const name = bereinige(body.text);
    // Datenschutz: persönliche Angaben gehen nie weiter (kein Versuch, nichts an die KI, nichts gespeichert)
    if (enthaeltPersoenliches(name)) return { hinweis: TEXT_PERSOENLICH, persoenlich: true };
    const schluessel = normalisiere(name).slice(0, 80);
    let entscheidung: VerdictRow | undefined;
    const u = await beurteile(name, frage, {
      unplausibelVorher: body.unplausibelVorher === true ? normalisiere(name) : null,
      ki: kiFuerAnfrage(user, `${user.id}|${frageSchluessel(frage)}`),
      wissen: (key) => {
        const row = findeUrteil(db, key, frage);
        if (!row || !entschieden(row)) return null;
        entscheidung = row;
        return wissenAusEntscheidung(row, frage);
      },
    });
    if (!u.ruling) {
      // ohne brauchbare KI-Antwort: Hinweis fürs Kind, Eintrag für die Lehrkraft
      if (u.fuerLehrkraft && schluessel) merkeKiErgebnis(db, name, frage, { v: "offen", einordnung: u.einordnung, anweisung: anweisungsAbdruck(anweisungen().geraet) });
      return { hinweis: u.hinweis, ...(u.unplausibel ? { unplausibel: true } : {}) };
    }
    let ruling = u.ruling;
    if (entscheidung && ruling.src === "wissen") {
      // Entscheidung der Lehrkraft gilt, auch für spätere Kinder
      ruling = { ...ruling, v: entscheidung.v, src: "lehrkraft", ...(entscheidung.v_text ? { text: entscheidung.v_text } : {}) };
    }
    // KI-Weg: in der Wissensbasis festhalten, damit die Lehrkraft es sieht (unsichere Antworten zum Nachprüfen)
    if (ruling.src === "ki" && schluessel) {
      merkeKiErgebnis(db, name, frage, { v: ruling.v, text: ruling.text, einordnung: u.einordnung, kennung: ruling.kennung, anweisung: anweisungsAbdruck(anweisungen().geraet) });
    }
    return { ruling };
  }

  // --- Sätze (A „Sag es in einem Satz“, B „Wo ist die Energie geblieben?“) --------------------------------------------------------

  /** Satz-Anbieter der Art `art` mit denselben Einstellungen, Zeitlimits und Schlüsseln wie bei den Gerätenamen (und demselben Schutzschalter) */
  function bauenSatz(art: KiAnbieterArt, zeitMs?: number, satzAnweisungen = anweisungen().satz): { art: KiAnbieterArt; basis: SatzAnbieter; signatur: string } | null {
    const b = bauen(art, zeitMs);
    if (!b) return null;
    const k = leseEinstellungen(db);
    const key = leseSchluessel(db, secret, art)!;
    if (art === "schul") return { art, signatur: b.signatur, basis: new SatzSchulKiAnbieter({ url: k.url, apiKey: key, zeitlimitMs: b.zeitMs, anweisungen: satzAnweisungen, fetch: geprueftesFetch(true) }) };
    return {
      art, signatur: b.signatur,
      basis: new SatzOpenRouterAnbieter({ apiKey: key, modell: modellListe(k.modell), url: `${k.openrouterUrl}/chat/completions`, zeitlimitMs: b.zeitMs, anweisungen: satzAnweisungen, gesamtMs: Math.min(zeitMs ?? KI_GESAMT_MAX_MS, KI_GESAMT_MAX_MS), fetch: geprueftesFetch(false) }),
    };
  }

  /** Merkmale zu einem gefilterten Satz: Hauptanbieter, bei Ausfall der Ersatz; null = keine KI verfügbar (aus, Limit, Pause, Sperre) */
  async function merkmaleDerKi(user: UserRow, art: "wandler" | "erhaltung", text: string, aufgabeKey: string): Promise<SatzErgebnis | null> {
    if (!freitextAn(user)) return null;
    const arten = kette();
    if (!arten.length) return null;
    const k = leseEinstellungen(db);
    const lueckeKey = `${user.id}|satz|${aufgabeKey}`;
    if (!satzLueckeFrei(lueckeKey)) return null;
    const limitErreicht = () => (k.tageslimit > 0 && aufrufeHeute(db) >= k.tageslimit) || (k.monatslimitJeKind > 0 && aufrufeMonat(db, user.id) >= k.monatslimitJeKind);
    const t0 = Date.now();
    let e: SatzErgebnis | null = null;
    for (const a of arten) {
      if (limitErreicht()) return e;
      const rest = KI_GESAMT_MAX_MS - (Date.now() - t0);
      if (rest < KI_ZEIT_MIN_S * 1000) break;
      const anb = bauenSatz(a, rest);
      if (!anb) continue;
      const roh = await satzMitSchutzschalter(anb.basis, schalterFuer(anb.signatur)).merkmale(art, text);
      if (roh.grund !== "schalter") {
        // echter Aufruf (auch ein fehlgeschlagener): zählt für Limits und Zähler; im Protokoll steht nie der Satz, nur Aufgabe und Antwort
        notiereAufruf(db, user.id, anb.basis.name, roh.ms);
        satzLueckeMerken(lueckeKey);
        protokoll.eintragen(roh, anb.basis.name, `Satz ${aufgabeKey}`, "satz", [leseSchluessel(db, secret, anb.art) ?? ""]);
      }
      e = { ...roh, anbieter: anb.basis.name };
      if (e.status !== "fehler") return e;
    }
    return e;
  }

  /** Urteil über den Satz eines Kindes. Die Musterlösung baut der Server aus der Aufgabe; die KI liefert nur Merkmale. Jedes Kind bekommt gleich eine Rückmeldung:
   *  richtig/falsch, oder bei einer unbrauchbaren oder fehlenden KI-Antwort „unklar“ (kein Versuch, Rückfall mit Satzbausteinen). Der Satz landet immer bei der Lehrkraft. */
  async function satz(user: UserRow, body: Record<string, unknown>): Promise<KiSatzAntwort> {
    const aufgabe = aufgabeGueltig(body.aufgabe);
    if (!aufgabe) throw new HttpError(400, "Die Aufgabe fehlt oder ist ungültig.");
    if (typeof body.text !== "string" || body.text.length > 1000) throw new HttpError(400, "Der Text fehlt oder ist zu lang.");
    rateLimit(`ki-satz:${user.id}`, 30, 60_000, "Das geht gerade zu schnell. Warte einen Moment und versuch es dann nochmal.");
    // Vorfilter auf dem Server (wie im Browser): persönliche Angaben, Anweisungen, Form. Nichts davon geht an die KI oder in die Datenbank.
    const vf = satzVorfilter(body.text);
    if (!vf.ok) return { hinweis: vf.hinweis, ...(vf.code === "persoenlich" ? { persoenlich: true } : {}) };
    const e = await merkmaleDerKi(user, aufgabe.art, vf.text, aufgabeSchluessel(aufgabe));
    let ruling: SatzRuling;
    if (e && e.status === "ok" && e.merkmale) ruling = rulingAusMerkmalen(aufgabe, e.merkmale, "ki");
    else ruling = { v: "unklar", src: "ki" };
    merkeSatz(db, user.id, aufgabe, vf.text, ruling.v, ruling.merkmale, ruling.text);
    return { ruling };
  }

  /** der Text, den das Kind zu diesem Satz tatsächlich sieht (Mitteilung in kid_notices, auch schon gelesene); fehlt, wenn es keine gibt oder sie zurückgenommen wurde */
  const mitteilungVon = (satzId: string): { mitteilung?: string } => {
    const m = get<{ text: string }>(db, "SELECT text FROM kid_notices WHERE kind = 'ki' AND ref = ? ORDER BY created_at DESC LIMIT 1", satzId);
    return m ? { mitteilung: m.text } : {};
  };

  const satzEintrag = (r: SatzZeile, user: UserRow): KiSatzEintrag => ({
    id: r.id, art: r.art, aufgabe: r.aufgabe, text: r.text, v: r.v, merkmale: r.merkmale, rueckmeldung: r.rueckmeldung, am: r.created_at,
    stand: r.stand, vKi: r.v_ki as KiSatzEintrag["vKi"], lehrkraftText: r.lehrkraft_text, vonDir: r.stand === null ? null : r.decided_by === user.id,
    ...(r.stand === null ? {} : mitteilungVon(r.id)),
  });

  /** Lehrkraft: Sätze der Kinder aus den eigenen Klassen, ohne Namen */
  function saetze(user: UserRow): KiSaetzeListe {
    const scope = sichtbar(user);
    return { eintraege: leseSaetze(db, scope).map((r) => satzEintrag(r, user)), ungeprueft: zaehleUngeprueft(db, scope) };
  }

  /** ein Satz, der zu den Klassen der Lehrkraft gehört (sonst 404) */
  function sichtbarerSatz(user: UserRow, id: string): SatzZeile {
    const row = leseSaetze(db, { sql: `a.id = ? AND (${sichtbar(user).sql})`, params: [id, ...sichtbar(user).params] }, 1)[0];
    if (!row) throw new HttpError(404, "Diesen Satz gibt es nicht (oder er gehört nicht zu deinen Klassen).");
    return row;
  }

  /** Lehrkraft bestätigt oder korrigiert das Urteil über einen Satz (Oberfläche und MCP-Werkzeug nutzen dieselbe Funktion) */
  function entscheideSatzFuer(user: UserRow, id: string, body: KiEntscheidung): KiSatzEntscheidungErgebnis & { stand: "bestaetigt" | "korrigiert"; vorher: string } {
    if (body.v !== "richtig" && body.v !== "falsch") throw new HttpError(400, "Bitte „richtig“ oder „falsch“ angeben.");
    if (body.text !== undefined && (typeof body.text !== "string" || body.text.length > 300)) throw new HttpError(400, "Die Begründung ist zu lang (höchstens 300 Zeichen).");
    sichtbarerSatz(user, id);
    const begruendung = body.text ? bereinige(body.text).slice(0, 300) || null : null;
    const r = entscheideSatz(db, id, body.v, user.id, begruendung);
    console.log(`[ki] Satz-Entscheidung: ${id} → ${body.v} durch ${user.id}`);
    return { eintrag: satzEintrag(sichtbarerSatz(user, id), user), benachrichtigt: r.benachrichtigt, stand: r.stand, vorher: r.vorher, lernstand: r.lernstand };
  }

  function satzZurueck(user: UserRow, id: string, vorher: KiSatzZurueck): KiSatzEntscheidungErgebnis {
    const urteile = ["richtig", "falsch", "unklar"];
    const stande = [null, "bestaetigt", "korrigiert"];
    if (!urteile.includes(vorher?.v) || !(vorher.vKi === null || urteile.includes(vorher.vKi)) || !stande.includes(vorher.stand)) throw new HttpError(400, "Der vorherige Stand ist ungültig.");
    if (vorher.lehrkraftText !== null && (typeof vorher.lehrkraftText !== "string" || vorher.lehrkraftText.length > 300)) throw new HttpError(400, "Die Begründung ist zu lang (höchstens 300 Zeichen).");
    if (sichtbarerSatz(user, id).stand === null) throw new HttpError(409, "Dieser Satz ist nicht entschieden.");
    const zurueck = nimmSatzZurueck(db, id, vorher);
    return { eintrag: satzEintrag(sichtbarerSatz(user, id), user), benachrichtigt: false, lernstand: zurueck.lernstand };
  }

  // --- Lehrkraft: Antworten ---------------------------------------------------------------------------------------

  const sichtbar = (user: UserRow) => isAdmin(user, config)
    ? { sql: "1 = 1", params: [] as string[] }
    : { sql: `EXISTS (SELECT 1 FROM memberships m WHERE m.user_id = a.user_id AND m.class_id IN (SELECT class_id FROM (${ACCESSIBLE_CLASSES_SQL})))`, params: [user.id, user.id] };

  function gruppen(user: UserRow, modus: "offen" | "entschieden" | "eine", verdictId?: string): KiAntwortenListe {
    const scope = sichtbar(user);
    const rows = all<VerdictRow & { a_user: string; a_name: string; a_at: string; a_v: string }>(
      db,
      `SELECT v.*, a.user_id AS a_user, u.name AS a_name, a.created_at AS a_at, a.v AS a_v
       FROM ki_answers a JOIN ki_verdicts v ON v.id = a.verdict_id JOIN users u ON u.id = a.user_id
       WHERE ${scope.sql} ${verdictId ? "AND v.id = ?" : ""} ORDER BY a.created_at`,
      ...scope.params, ...(verdictId ? [verdictId] : []),
    );
    const ref = get<{ t: string | null }>(db, "SELECT MIN(created_at) AS t FROM ki_verdicts WHERE einordnung_json IS NOT NULL")?.t;
    const ersteWoche = !!ref && Date.now() - Date.parse(ref) < ERSTE_WOCHE_MS;
    const map = new Map<string, KiAntwortGruppe>();
    const offenJeKind = new Map<string, { id: string; name: string; offen: number }>();
    for (const r of rows) {
      let g = map.get(r.id);
      if (!g) {
        const ein = leseEinordnung(r);
        g = {
          verdictId: r.id, text: r.text_raw, frage: JSON.parse(r.frage_json), frageText: "", v: r.v, quelle: entschieden(r) ? "lehrkraft" : "ki",
          begruendung: r.v_text, entschieden: entschieden(r), status: r.status as KiAntwortGruppe["status"],
          einordnung: ein ? { istGeraet: ein.istGeraet, eingang: ein.eingang, ziel: ein.ziel, umgebung: ein.umgebung, speicher: ein.speicher ?? null, sicher: ein.sicher, modell: ein.modell } : null,
          kinder: [], ersteAm: r.a_at, letzteAm: r.a_at,
          ...(r.v_ki ? { vKi: r.v_ki, ...(r.quelle_ki ? { quelleKi: r.quelle_ki } : {}) } : {}),
        };
        g.frageText = frageSatz(g.frage);
        map.set(r.id, g);
      }
      if (!g.kinder.some((k) => k.id === r.a_user)) g.kinder.push({ id: r.a_user, name: r.a_name });
      g.letzteAm = r.a_at;
      if (!g.entschieden && g.v === "offen") {
        const k = offenJeKind.get(r.a_user) ?? { id: r.a_user, name: r.a_name, offen: 0 };
        k.offen += 1;
        offenJeKind.set(r.a_user, k);
      }
    }
    let liste = [...map.values()];
    if (modus === "offen") liste = liste.filter((g) => !g.entschieden && (g.v === "offen" || ersteWoche));
    else if (modus === "entschieden") liste = liste.filter((g) => g.entschieden);
    liste.sort((a, b) => (a.v === "offen" ? 0 : 1) - (b.v === "offen" ? 0 : 1) || b.kinder.length - a.kinder.length || b.letzteAm.localeCompare(a.letzteAm));
    return {
      gruppen: liste.slice(0, 200),
      offen: [...map.values()].filter((g) => !g.entschieden && g.v === "offen").length,
      jeKind: [...offenJeKind.values()].sort((a, b) => b.offen - a.offen || a.name.localeCompare(b.name, "de")),
      saetzeUngeprueft: modus === "eine" ? 0 : zaehleUngeprueft(db, scope),
    };
  }

  function entscheide(user: UserRow, verdictId: string, body: KiEntscheidung): KiEntscheidungErgebnis {
    if (body.v !== "richtig" && body.v !== "falsch") throw new HttpError(400, "Bitte „richtig“ oder „falsch“ angeben.");
    if (body.text !== undefined && (typeof body.text !== "string" || body.text.length > 300)) throw new HttpError(400, "Die Begründung ist zu lang (höchstens 300 Zeichen).");
    if (!gruppen(user, "eine", verdictId).gruppen[0]) throw new HttpError(404, "Diese Antwort gibt es nicht (oder sie gehört nicht zu deinen Klassen).");
    const row = get<VerdictRow>(db, "SELECT * FROM ki_verdicts WHERE id = ?", verdictId)!;
    const begruendung = body.v === "falsch" && body.text ? bereinige(body.text).slice(0, 300) || null : null;
    // erste Entscheidung: bestätigt (die KI war unsicher oder hatte recht) bzw. korrigiert (die KI sagte das Gegenteil); später geändert: korrigiert
    const status = row.status === "offen" ? (row.v === "offen" || row.v === body.v ? "bestaetigt" : "korrigiert") : (row.v === body.v ? row.status : "korrigiert");
    const benachrichtigt = transaction(db, () => {
      // beim ersten Entscheiden merken, was vorher galt (v/quelle werden überschrieben)
      if (row.status === "offen") run(db, "UPDATE ki_verdicts SET v_ki = ?, quelle_ki = ? WHERE id = ?", row.v, row.quelle, verdictId);
      run(db, "UPDATE ki_verdicts SET v = ?, v_text = ?, status = ?, quelle = 'lehrkraft', decided_by = ?, decided_at = ? WHERE id = ?", body.v, begruendung, status, user.id, nowIso(), verdictId);
      return benachrichtige(db, verdictId);
    });
    console.log(`[ki] Entscheidung: ${row.text_raw} (${row.frage_key}) → ${body.v} durch ${user.id}`);
    return { gruppe: gruppen(user, "eine", verdictId).gruppen[0], benachrichtigt };
  }

  /** Entscheidung über eine Antwort zurücknehmen: Urteil und Stand kehren zurück, ungelesene Mitteilungen verschwinden, gelesene bleiben */
  function nimmAntwortZurueck(user: UserRow, verdictId: string, vorher: KiAntwortZurueck): KiZurueckErgebnis {
    if (!["richtig", "falsch", "offen"].includes(vorher?.v) || !["offen", "bestaetigt", "korrigiert"].includes(vorher.status) || !["liste", "wissen", "ki", "lehrkraft", "auswahl", "vorfilter"].includes(vorher.quelle)) throw new HttpError(400, "Der vorherige Stand ist ungültig.");
    if (vorher.begruendung !== null && (typeof vorher.begruendung !== "string" || vorher.begruendung.length > 300)) throw new HttpError(400, "Die Begründung ist zu lang (höchstens 300 Zeichen).");
    if (!gruppen(user, "eine", verdictId).gruppen[0]) throw new HttpError(404, "Diese Antwort gibt es nicht (oder sie gehört nicht zu deinen Klassen).");
    const row = get<VerdictRow>(db, "SELECT * FROM ki_verdicts WHERE id = ?", verdictId)!;
    if (!entschieden(row)) throw new HttpError(409, "Diese Antwort ist nicht entschieden.");
    const geloescht = transaction(db, () => {
      const n = row.decided_at ? Number(run(db, "DELETE FROM kid_notices WHERE kind = 'ki' AND ref = ? AND seen_at IS NULL AND created_at >= ?", verdictId, row.decided_at).changes) : 0;
      const bleibt = vorher.v === "richtig" || vorher.v === "falsch" ? vorher.v : null;
      // wer wegen dieser Entscheidung benachrichtigt war, gilt wieder als informiert über das vorherige Urteil (oder gar nicht)
      run(db, "UPDATE ki_answers SET notified_v = ? WHERE verdict_id = ? AND notified_v = ?", bleibt && vorher.status !== "offen" ? bleibt : null, verdictId, row.v);
      if (vorher.status === "offen") run(db, "UPDATE ki_verdicts SET v_ki = NULL, quelle_ki = NULL, v = ?, v_text = ?, status = 'offen', quelle = ?, decided_by = NULL, decided_at = NULL WHERE id = ?", vorher.v, vorher.begruendung, vorher.quelle === "lehrkraft" ? "ki" : vorher.quelle, verdictId);
      else run(db, "UPDATE ki_verdicts SET v = ?, v_text = ?, status = ?, quelle = 'lehrkraft' WHERE id = ?", vorher.v, vorher.begruendung, vorher.status, verdictId);
      return n;
    });
    console.log(`[ki] Entscheidung zurückgenommen: ${row.text_raw} (${row.frage_key}) durch ${user.id}`);
    return { gruppe: gruppen(user, "eine", verdictId).gruppen[0], geloescht };
  }

  // --- Verwaltung -------------------------------------------------------------------------------------------------

  const schluesselAlle = (): KiAdminEinstellungen["schluessel"] => ({ schul: schluesselInfo(db, secret, "schul"), openrouter: schluesselInfo(db, secret, "openrouter") });

  function adminAntwort(): KiAdminAntwort {
    const k = leseEinstellungen(db);
    const a = anbieter();
    const z = zaehlerMonat(db);
    return {
      einstellungen: { ...k, schluessel: schluesselAlle() },
      modelle: OPENROUTER_MODELLE.map((m) => ({ ...m })),
      standardModell: OPENROUTER_STANDARD_MODELL,
      standardUrl: STANDARD_URL,
      standardOpenrouterUrl: OPENROUTER_STANDARD_URL,
      zaehler: { heute: aufrufeHeute(db), monat: z.monat, kinderMonat: z.kinder, meistMonat: z.meist },
      schalter: a ? schalterFuer(a.signatur).zustand() : "zu",
      kontingentLeer: (["schul", "openrouter"] as const).filter((art) => { const b = bauen(art); return !!b && schalterFuer(b.signatur).wegenKontingent(); }),
      grund: allgemeinerGrund(),
      anweisungen: anweisungInfos(),
    };
  }

  function anweisungInfos(): KiAdminAntwort["anweisungen"] {
    const e = leseEigeneAnweisungen(db);
    const info = (art: KiAnweisungArt) => {
      const standard = art === "geraet" ? ANWEISUNG_STANDARD : SATZ_STANDARD[art];
      return { text: e[art] ?? standard, standard, eigen: e[art] !== undefined, fest: art === "geraet" ? ANWEISUNG_FEST : SATZ_FEST };
    };
    return { geraet: info("geraet"), wandler: info("wandler"), erhaltung: info("erhaltung") };
  }

  /** prüft den Entwurf einer Anweisung; leer oder gleich dem Standard = null (Standard) */
  function anweisungEntwurf(art: KiAnweisungArt, wert: unknown): string | null {
    if (wert === null || wert === undefined) return null;
    if (typeof wert !== "string") throw new HttpError(400, "Die Anweisung muss ein Text sein.");
    const text = wert.replace(/\r\n/g, "\n").trim();
    if (text.length > KI_ANWEISUNG_MAX) throw new HttpError(400, `Die Anweisung ist zu lang (höchstens ${KI_ANWEISUNG_MAX} Zeichen).`);
    const standard = art === "geraet" ? ANWEISUNG_STANDARD : SATZ_STANDARD[art];
    return !text || text === standard.trim() ? null : text;
  }

  /** Adresse von OpenRouter: https, öffentlich (wie beim Aufruf, ohne privates Netz), ohne Zugangsdaten */
  async function pruefeOpenRouterUrl(roh: unknown): Promise<string> {
    if (typeof roh !== "string") throw new HttpError(400, "Die Adresse muss ein Text sein.");
    const text = roh.trim().replace(/\/+$/, "");
    if (!text) return OPENROUTER_STANDARD_URL;
    if (text.length > 200) throw new HttpError(400, "Die Adresse ist zu lang.");
    let url: URL;
    try { url = new URL(text); } catch { throw new HttpError(400, `Die Adresse von OpenRouter ist ungültig (z. B. ${OPENROUTER_STANDARD_URL}).`); }
    if (url.protocol !== "https:") throw new HttpError(400, "Die Adresse von OpenRouter muss mit https:// beginnen.");
    if (url.username || url.password) throw new HttpError(400, "Die Adresse darf keine Zugangsdaten enthalten.");
    if (url.search || url.hash) throw new HttpError(400, "Die Adresse darf keine Parameter enthalten.");
    if (text !== OPENROUTER_STANDARD_URL) {
      try { await checkTarget(text, { privat: false }); } catch { throw new HttpError(400, "Diese Adresse ist nicht erlaubt (nur öffentliche https-Adressen)."); }
    }
    return text;
  }

  async function adminSpeichern(user: UserRow, update: KiAdminUpdate): Promise<KiAdminAntwort> {
    const k = leseEinstellungen(db);
    const next: KiEinstellungenOhneSchluessel = { ...k };
    if (update.anbieter !== undefined) {
      if (!KI_ANBIETER_WAHL.includes(update.anbieter)) throw new HttpError(400, "Unbekannter Anbieter.");
      next.anbieter = update.anbieter;
    }
    if (update.ersatz !== undefined) {
      if (update.ersatz !== "kein" && update.ersatz !== "schul" && update.ersatz !== "openrouter") throw new HttpError(400, "Unbekannter Ersatz-Anbieter.");
      next.ersatz = update.ersatz;
    }
    if (next.ersatz === next.anbieter) next.ersatz = "kein";
    const zeit = (wert: unknown, was: string): number => {
      if (typeof wert !== "number" || !Number.isInteger(wert) || wert < KI_ZEIT_MIN_S || wert > KI_ZEIT_MAX_S) throw new HttpError(400, `${was}: bitte ganze Sekunden von ${KI_ZEIT_MIN_S} bis ${KI_ZEIT_MAX_S} angeben.`);
      return wert;
    };
    if (update.zeitSchul !== undefined) next.zeitSchul = zeit(update.zeitSchul, "Zeitlimit der Schul-KI");
    if (update.zeitOpenrouter !== undefined) next.zeitOpenrouter = zeit(update.zeitOpenrouter, "Zeitlimit von OpenRouter");
    if (update.openrouterUrl !== undefined) next.openrouterUrl = await pruefeOpenRouterUrl(update.openrouterUrl);
    if (update.modell !== undefined) {
      if (typeof update.modell !== "string" || update.modell.length > 400) throw new HttpError(400, "Bitte Modellnamen angeben (mit Komma getrennt).");
      const liste = kiModelleAusText(update.modell);
      if (liste.some((m) => m.length > 100 || /\s/.test(m))) throw new HttpError(400, "Bitte Modellnamen angeben (ohne Leerzeichen, höchstens 100 Zeichen je Modell).");
      if (liste.length > KI_MODELLE_MAX) throw new HttpError(400, `Es sind höchstens ${KI_MODELLE_MAX} Modelle möglich.`);
      next.modell = liste.join(",") || OPENROUTER_STANDARD_MODELL;
    }
    if (update.url !== undefined) {
      if (typeof update.url !== "string") throw new HttpError(400, "Die Adresse muss ein Text sein.");
      const text = update.url.trim().replace(/\/+$/, "");
      if (text) {
        let url: URL;
        try { url = new URL(text); } catch { throw new HttpError(400, `Die Adresse ist ungültig (z. B. ${STANDARD_URL}).`); }
        if (url.protocol !== "http:" && url.protocol !== "https:") throw new HttpError(400, "Die Adresse muss mit http:// oder https:// beginnen.");
        if (url.username || url.password) throw new HttpError(400, "Die Adresse darf keine Zugangsdaten enthalten.");
        if (text.length > 200) throw new HttpError(400, "Die Adresse ist zu lang.");
      }
      next.url = text || STANDARD_URL;
    }
    const zahl = (value: unknown, was: string, max: number): number => {
      if (typeof value !== "number" || !Number.isInteger(value) || value < 0 || value > max) throw new HttpError(400, `${was}: bitte eine ganze Zahl ab 0 angeben (0 = unbegrenzt).`);
      return value;
    };
    if (update.monatslimitJeKind !== undefined) next.monatslimitJeKind = zahl(update.monatslimitJeKind, "Monatslimit je Kind", 1_000_000);
    if (update.tageslimit !== undefined) next.tageslimit = zahl(update.tageslimit, "Tageslimit", 10_000_000);
    const schluessel: Array<[KiAnbieterArt, string | null]> = [];
    const merke = (art: KiAnbieterArt, wert: unknown) => {
      if (wert !== null && typeof wert !== "string") throw new HttpError(400, "Der Schlüssel muss ein Text sein.");
      const klartext = (wert as string | null)?.trim() || null;
      if (klartext && (klartext.length > 400 || /\s/.test(klartext))) throw new HttpError(400, "Der Schlüssel sieht nicht richtig aus (ohne Leerzeichen, höchstens 400 Zeichen).");
      schluessel.push([art, klartext]);
    };
    if (update.schluessel !== undefined) {
      // Altform: gilt für den gewählten Hauptanbieter
      if (next.anbieter === "aus") throw new HttpError(400, "Wähle zuerst einen Anbieter, dann trag den Schlüssel ein.");
      merke(next.anbieter, update.schluessel);
    }
    if (update.schluesselSchul !== undefined) merke("schul", update.schluesselSchul);
    if (update.schluesselOpenrouter !== undefined) merke("openrouter", update.schluesselOpenrouter);
    if (update.anweisungen !== undefined) {
      if (!update.anweisungen || typeof update.anweisungen !== "object") throw new HttpError(400, "Die Anweisungen fehlen.");
      const eigene = leseEigeneAnweisungen(db);
      for (const [art, wert] of Object.entries(update.anweisungen)) {
        if (!(KI_ANWEISUNG_ARTEN as readonly string[]).includes(art)) throw new HttpError(400, "Unbekannte Aufgabe.");
        const text = anweisungEntwurf(art as KiAnweisungArt, wert);
        if (text) eigene[art as KiAnweisungArt] = text;
        else delete eigene[art as KiAnweisungArt];
      }
      speichereEigeneAnweisungen(db, user.id, eigene);
    }
    for (const [art, klartext] of schluessel) speichereSchluessel(db, secret, user.id, art, klartext);
    speichereEinstellungen(db, user.id, next);
    return adminAntwort();
  }

  // --- Modellliste und Verbindungstest (nur Admin) -----------------------------------------------------------------

  const MODELLE_CACHE_MS = 60 * 60 * 1000;
  const modellCache = new Map<string, { bis: number; liste: KiModellEintrag[] }>();
  const vorschlaege = (): KiModellEintrag[] => OPENROUTER_MODELLE.map((m) => ({ ...m }));

  /** Live-Liste von `<Adresse>/models` (öffentlich, ohne Schlüssel), eine Stunde im Speicher; bei Fehler die festen Vorschläge */
  async function modelle(): Promise<KiModelleAntwort> {
    const url = leseEinstellungen(db).openrouterUrl;
    const cached = modellCache.get(url);
    if (cached && cached.bis > Date.now()) return { modelle: cached.liste, quelle: "live" };
    try {
      const antwort = await geprueftesFetch(false)(`${url}/models`, { method: "GET", signal: AbortSignal.timeout(8000) });
      if (!antwort.ok) throw new Error("http");
      const text = (await readLimited(antwort, 4_000_000, () => new Error("gross"))).toString("utf8");
      const liste = modellEintraege(JSON.parse(text));
      if (!liste) throw new Error("leer");
      if (modellCache.size > 4) modellCache.clear();
      modellCache.set(url, { bis: Date.now() + MODELLE_CACHE_MS, liste });
      return { modelle: liste, quelle: "live" };
    } catch {
      return { modelle: vorschlaege(), quelle: "vorschlag" };
    }
  }

  /** Verbindungstest mit fester Eingabe: ohne Schutzschalter, ohne Zähler, ohne Wissensbasis (zählt nicht gegen Limits) */
  async function testen(user: UserRow, art: unknown): Promise<KiTestAntwort> {
    if (art !== "schul" && art !== "openrouter") throw new HttpError(400, "Unbekannter Anbieter.");
    rateLimit(`ki-test:${user.id}`, 10, 60_000, "Das geht gerade zu schnell. Warte einen Moment.");
    if (kiFreitextGesperrt()) throw new HttpError(403, TEXT_KI_GESPERRT);
    const eingabe = "Wasserkocher";
    const a = bauen(art);
    if (!a) throw new HttpError(400, `Für ${art === "schul" ? "die Schul-KI-API" : "OpenRouter"} ist noch kein Schlüssel eingetragen.`);
    const e = await a.basis.einordnen(eingabe);
    protokoll.eintragen(e, a.basis.name, eingabe, "test", [leseSchluessel(db, secret, art) ?? ""]);
    const formen = (f: string[] | undefined) => (f && f.length ? f.join(", ") : "keine");
    return {
      anbieter: art, status: e.status, ...(e.grund ? { grund: e.grund } : {}), modell: e.modell, ms: Math.round(e.ms), eingabe,
      ...(e.status !== "ok" && e.diagnose?.ursache ? { ursache: e.diagnose.ursache } : {}),
      ...(e.status !== "ok" && e.diagnose?.roh ? { roh: kuerze(e.diagnose.roh, 2000, [leseSchluessel(db, secret, art) ?? ""]) } : {}),
      ...(e.status === "ok" ? { ergebnis: e.istGeraet ? `Gerät, hinein ${e.eingang ?? "?"}, erwünscht ${formen(e.ziel)}, Umgebung ${formen(e.umgebung)}` : "passt nicht (weder Gerät noch Speicher)" } : {}),
    };
  }

  /** Ausprobieren einer Anweisung (auch eines ungespeicherten Entwurfs) mit dem Hauptanbieter: ohne Schutzschalter, Zähler, Wissensbasis und Speichern */
  async function probe(user: UserRow, body: Record<string, unknown>): Promise<KiProbeAntwort> {
    const art = body.art;
    if (typeof art !== "string" || !(KI_ANWEISUNG_ARTEN as readonly string[]).includes(art)) throw new HttpError(400, "Unbekannte Aufgabe.");
    const a = art as KiAnweisungArt;
    if (typeof body.text !== "string" || !body.text.trim() || body.text.length > 500) throw new HttpError(400, "Schreib ein Beispiel, wie ein Kind es tippen würde.");
    rateLimit(`ki-test:${user.id}`, 10, 60_000, "Das geht gerade zu schnell. Warte einen Moment.");
    if (kiFreitextGesperrt()) throw new HttpError(403, TEXT_KI_GESPERRT);
    const entwurf = body.anweisung === undefined ? undefined : anweisungEntwurf(a, body.anweisung);
    const eigene = leseEigeneAnweisungen(db);
    const teil = (x: KiAnweisungArt) => (entwurf !== undefined && x === a ? entwurf : eigene[x]);
    const k = leseEinstellungen(db);
    const haupt = k.anbieter === "aus" ? null : k.anbieter;
    if (!haupt) throw new HttpError(400, "Wähle zuerst einen Anbieter.");
    const text = bereinige(body.text);
    const geheim = [leseSchluessel(db, secret, haupt) ?? ""];
    if (a === "geraet") {
      const b = bauen(haupt, undefined, anweisungGeraet(teil("geraet")));
      if (!b) throw new HttpError(400, "Für den Hauptanbieter ist noch kein Schlüssel eingetragen.");
      const e = await b.basis.einordnen(text);
      protokoll.eintragen(e, b.basis.name, text, "test", geheim);
      const formen = (f: string[] | undefined) => (f && f.length ? f.join(", ") : "keine");
      const gelesen = e.status !== "ok" ? undefined : !e.istGeraet ? "passt nicht (weder Gerät noch Speicher)"
        : e.speicher ? `Speicher für ${e.speicher}` : `Gerät, hinein ${e.eingang ?? "?"}, erwünscht ${formen(e.ziel)}, Umgebung ${formen(e.umgebung)}`;
      return { status: e.status, anbieter: b.basis.name, modell: e.modell, ms: Math.round(e.ms), ...(gelesen ? { gelesen } : {}), ...(e.diagnose?.ursache && e.status !== "ok" ? { ursache: e.diagnose.ursache } : {}), ...(e.diagnose?.roh ? { roh: kuerze(e.diagnose.roh, 2000, geheim) } : {}) };
    }
    const b = bauenSatz(haupt, undefined, { wandler: anweisungSatz("wandler", teil("wandler")), erhaltung: anweisungSatz("erhaltung", teil("erhaltung")) });
    if (!b) throw new HttpError(400, "Für den Hauptanbieter ist noch kein Schlüssel eingetragen.");
    const e = await b.basis.merkmale(a, text);
    protokoll.eintragen(e, b.basis.name, "Probe Satz", "test", geheim);
    return { status: e.status, anbieter: b.basis.name, modell: e.modell, ms: Math.round(e.ms), ...(e.merkmale ? { gelesen: merkmaleText(e.merkmale) } : {}), ...(e.diagnose?.ursache && e.status !== "ok" ? { ursache: e.diagnose.ursache } : {}), ...(e.diagnose?.roh ? { roh: kuerze(e.diagnose.roh, 2000, geheim) } : {}) };
  }

  /** Anbieter eingerichtet und nicht „aus“ (unabhängig von Limits und Schutzschalter) */
  const anbieterAktiv = (): boolean => anbieter() !== null;

  return { freitextAn, allgemeinerGrund, anbieterAktiv, urteil, satz, saetze, sichtbar, entscheideSatz: entscheideSatzFuer, satzZurueck, gruppen, entscheide, nimmAntwortZurueck, adminAntwort, adminSpeichern, anbieter, modelle, testen, probe, protokoll: (): KiProtokollAntwort => ({ eintraege: protokoll.alle(), max: PROTOKOLL_MAX }) };
}

/** Eintrag der Wissensbasis, aus dem die gleiche Prüfung wie für Listengeräte genau das Urteil der Lehrkraft ergibt */
function wissenAusEntscheidung(row: VerdictRow, frage: KiUrteilAnfrage["frage"]): WissenEintrag {
  const ein = leseEinordnung(row);
  if (row.v === "richtig") {
    return frage.art === "umwandlung"
      ? { istGeraet: true, eingang: frage.eingang, ziel: [frage.ziel], umgebung: [] }
      : { istGeraet: true, eingang: null, ziel: [], umgebung: [], speicher: frage.energie };
  }
  // falsch: Daten der KI, soweit sie nicht doch „richtig“ ergäben
  if (ein && !ein.istGeraet) return { istGeraet: false, eingang: null, ziel: [], umgebung: [] };
  if (frage.art === "umwandlung") {
    return { istGeraet: true, eingang: ein?.eingang ?? null, ziel: (ein?.ziel ?? []).filter((f: EnergyForm) => f !== frage.ziel), umgebung: ein?.umgebung ?? [] };
  }
  return { istGeraet: true, eingang: null, ziel: [], umgebung: [] };
}

// ---------------------------------------------------------------------------
// Routen

export function kiRouten(deps: KiDeps): { path: string; app: Hono<AppEnv> }[] {
  const { db, config } = deps;
  const dienst = kiDienst(deps);
  const requireAdmin = (c: Ctx): UserRow => {
    const user = requireUser(c);
    if (!isAdmin(user, config)) throw new HttpError(403, "Die KI-Einstellungen darf nur der Admin ändern.");
    return user;
  };

  const ki = new Hono<AppEnv>();
  ki.get("/status", (c) => c.json({ freitext: dienst.freitextAn(requireUser(c)) } satisfies KiStatus));
  ki.post("/urteil", async (c) => c.json(await dienst.urteil(requireUser(c), await readJson(c))));
  ki.post("/satz", async (c) => c.json(await dienst.satz(requireUser(c), await readJson(c))));
  ki.get("/saetze", (c) => c.json(dienst.saetze(requireTeacher(c))));
  ki.post("/saetze/:id", async (c) => c.json(dienst.entscheideSatz(requireTeacher(c), c.req.param("id"), (await readJson(c)) as unknown as KiEntscheidung)));
  ki.post("/saetze/:id/zurueck", async (c) => c.json(dienst.satzZurueck(requireTeacher(c), c.req.param("id"), (await readJson(c)) as unknown as KiSatzZurueck)));
  ki.get("/antworten", (c) => {
    const user = requireTeacher(c);
    return c.json(dienst.gruppen(user, c.req.query("status") === "entschieden" ? "entschieden" : "offen"));
  });
  ki.post("/antworten/:verdictId", async (c) => c.json(dienst.entscheide(requireTeacher(c), c.req.param("verdictId"), (await readJson(c)) as unknown as KiEntscheidung)));
  ki.post("/antworten/:verdictId/zurueck", async (c) => c.json(dienst.nimmAntwortZurueck(requireTeacher(c), c.req.param("verdictId"), (await readJson(c)) as unknown as KiAntwortZurueck)));
  ki.get("/klasse/:classId/pause", (c) => {
    const user = requireTeacher(c);
    requireClassAccess(db, c.req.param("classId"), user, "view");
    return c.json({ heute: pauseHeute(db, c.req.param("classId")), aktiv: dienst.anbieterAktiv() } satisfies KiKlassePause);
  });
  ki.put("/klasse/:classId/pause", async (c) => {
    const user = requireTeacher(c);
    const classId = c.req.param("classId");
    requireClassAccess(db, classId, user, "edit");
    const body = await readJson(c);
    if (typeof body.heute !== "boolean") throw new HttpError(400, "heute muss wahr oder falsch sein.");
    setzePause(db, classId, user.id, body.heute);
    return c.json({ heute: pauseHeute(db, classId), aktiv: dienst.anbieterAktiv() } satisfies KiKlassePause);
  });

  const notices = new Hono<AppEnv>();
  notices.get("/", (c) => c.json(offeneMitteilungen(db, requireUser(c).id)));
  notices.post("/:id/gesehen", (c) => {
    if (!mitteilungGesehen(db, requireUser(c).id, c.req.param("id"))) throw new HttpError(404, "Diese Mitteilung gibt es nicht.");
    return c.json({ ok: true });
  });

  const admin = new Hono<AppEnv>();
  admin.get("/", (c) => { requireAdmin(c); return c.json(dienst.adminAntwort()); });
  admin.put("/", async (c) => c.json(await dienst.adminSpeichern(requireAdmin(c), (await readJson(c)) as KiAdminUpdate)));
  admin.get("/modelle", async (c) => { requireAdmin(c); return c.json(await dienst.modelle()); });
  admin.get("/protokoll", (c) => { requireAdmin(c); return c.json(dienst.protokoll()); });
  admin.post("/probe", async (c) => { const user = requireAdmin(c); return c.json(await dienst.probe(user, await readJson(c))); });
  admin.post("/test", async (c) => { const user = requireAdmin(c); return c.json(await dienst.testen(user, (await readJson(c)).anbieter)); });

  return [{ path: "/api/ki", app: ki }, { path: "/api/notices", app: notices }, { path: "/api/admin/ki", app: admin }];
}
