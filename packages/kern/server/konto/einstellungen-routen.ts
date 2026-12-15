// Schuleinstellungen in der Verwaltung an der Wurzel (Plan einheitliche Anmeldung, Paket 17.3): /api/verwaltung/einstellungen im Wurzel-Fach, eingehängt
// von verwaltungsRouten (Schalter KONTO_VERWALTUNG, ohne ihn 404).
//
//   GET  /                     Schulname, Ferien, Standards der Mitteilungen und E-Mails (Art × alle Fächer und je Fach), Anmeldung und Code-Adressen
//                              (nur lesend). Plattform-Admins sehen alles, Fach-Admins nur die Spalten ihrer Fächer in den Standards (die Zeile „Alle
//                              Fächer“ nur lesend), alle anderen bekommen 403.
//   PUT  /                     eine Änderung (SchulEinstellungAenderung): Schulname, eine Zelle der Standards, Ferien übernehmen (frischer Abruf bei
//                              OpenHolidays, dieselbe Vorschau wie im Fach). Fach-Admins nur die Fach-Zeilen ihrer Fächer bei Schlüsseln mit Abweichung.
//   GET  /ferien/vorschau      Vorschau des Abrufs gegen die Liste für alle Fächer (oder, solange es keine gibt, die des Wurzel-Fachs). Plattform-Admins.
//
// Plattform-Admin heißt wie bei den Konten: von einem Fach bestätigt (60 Sekunden gemerkt). Fach-Admin heißt: Das Fach selbst bestätigt über die interne
// Route rollen-der-person, dass die Fach-Person dort Admin ist. Eine frische Anmeldung ist nicht nötig. Jede wirksame Änderung steht im Konto-Audit
// („schuleinstellung-geaendert“ mit Fach und Schlüssel, ohne Wert). Ohne Laufzeit-Import von @app: Arten, Ferien des Wurzel-Fachs und das Neuladen des
// Schulkalenders reicht die App herein (EinstellungenQuelle, server/schul-einstellung-quelle.ts).

import type { DatabaseSync } from "node:sqlite";
import { Hono, type Context } from "hono";
import { HttpError } from "../errors.ts";
import { FERIEN_LAND, ferienVorschau, wendeFerienAn } from "../ferien-abruf.ts";
import { ferienBekanntBis, type FerienItem, type FerienRow } from "../../src/shared/ferien-types.ts";
import type { CodeIpsFach, FachRollen, SchulEinstellungen, StandardArt, StandardFachWahl, StandardZeile } from "../../src/shared/verwaltung-types.ts";
import { KEIN_PLATTFORM_ADMIN } from "./plattform-admin.ts";
import { faecherListe, KLASSENGRUPPEN_STANDARD } from "./schalter.ts";
import { FERIEN_MAX, hatAbweichung, istKinderMailArt, istSchulSchluessel, SchulEinstellungFehler, schulZeilen, setzeSchulEinstellung, umgebungsWert, type SchulZeile, type StandardWert } from "./schul-einstellung.ts";
import { kontoPruefung, type KontoKontext } from "./sitzung.ts";
import { verlangeVerwaltung, type VerwaltungsSicht } from "./verwaltung-recht.ts";

type Umgebung = Record<string, string | undefined>;

const FACH_NAME = /^[a-z]{2,20}$/;
const ART = /^[a-z][a-z-]{0,39}$/;
const WAHLEN: readonly StandardFachWahl[] = ["wie-alle", "an", "aus"];

/** Was nur die App weiß (Wurzel-Fach) */
export interface EinstellungenQuelle {
  /** Arten der Mitteilungen und E-Mails mit Vorgabe im Code (mail/prefs.ts standardArten) */
  arten: () => StandardArt[];
  /** Ferien des Wurzel-Fachs (school_holidays): Ausgangsstand, solange es keine Liste für alle Fächer gibt. Wirft, wenn sie nicht lesbar
   *  sind: Die Einstellungen zeigen dann eine leere Liste, die Seite „Schuljahr“ meldet „nicht prüfbar“ (schuljahr.ts) */
  fachFerien: () => FerienRow[];
  /** Schulname aus der Einrichtung des Wurzel-Fachs (app_settings), nur zur Anzeige als bisheriger Wert */
  schulnameFach: () => string | null;
  /** nach einer Änderung der Ferien: Schulkalender des Wurzel-Fachs neu laden (die anderen Fächer gleichen von selbst ab) */
  ferienGeaendert: () => void;
  /** Abruf bei OpenHolidays (Tests) */
  abruf?: (range: { from: string; to: string }) => Promise<FerienItem[]>;
}

export interface EinstellungenRoutenDeps {
  db: DatabaseSync;
  env: () => Umgebung;
  jetzt: () => number;
  kontext: () => KontoKontext;
  sicht: (k: KontoKontext, c: Context) => VerwaltungsSicht | null;
  /** Plattform-Admin, von einem Fach bestätigt */
  plattformBestaetigt: (k: KontoKontext, s: VerwaltungsSicht) => Promise<boolean>;
  /** Rollen der Person in allen Fächern (verwaltung-recht.ts rollenAllerFaecher) */
  rollen: (k: KontoKontext, s: VerwaltungsSicht) => Promise<FachRollen[]>;
  /** Code-Adressen aller Fächer (verwaltung-recht.ts codeIpsAllerFaecher), nur für Plattform-Admins */
  codeIps: (k: KontoKontext, s: VerwaltungsSicht) => Promise<CodeIpsFach[]>;
  quelle: EinstellungenQuelle;
}

/**
 * Arten einer Tabelle: Bei den E-Mails fehlen die Kinder-Arten. E-Mails an Kinder schaltet nur das Kind selbst ein (Datenschutz: ohne eigene Zustimmung
 * keine gespeicherte Adresse und kein Versand). Bei den Mitteilungen bleiben sie: Mitteilungen kommen nur auf Geräte, die das Kind selbst angemeldet hat.
 */
export const artenDerTabelle = (s: "mitteilungen-standard" | "email-standard", arten: readonly StandardArt[]): StandardArt[] =>
  s === "email-standard" ? arten.filter((a) => a.fuer !== "Kinder" && !istKinderMailArt(a.art)) : [...arten];

/** Tabelle der Standards (rein, testbar): Art × alle Fächer und die sichtbaren Fächer */
export function standardTabelle(zeilen: readonly SchulZeile[], s: "mitteilungen-standard" | "email-standard", arten: readonly StandardArt[], faecher: readonly string[]): StandardZeile[] {
  const alle = (zeilen.find((z) => z.schluessel === s && z.fach === "")?.wert ?? {}) as StandardWert;
  return artenDerTabelle(s, arten).map((a) => {
    const je: Record<string, StandardFachWahl> = {};
    for (const fach of faecher) {
      const w = (zeilen.find((z) => z.schluessel === s && z.fach === fach)?.wert ?? {}) as StandardWert;
      je[fach] = typeof w[a.art] === "boolean" ? (w[a.art] ? "an" : "aus") : "wie-alle";
    }
    return { art: a.art, label: a.label, fuer: a.fuer, code: s === "email-standard" ? a.email : false, alle: typeof alle[a.art] === "boolean" ? alle[a.art]! : null, faecher: je };
  });
}

/** Anbieter der Anmeldung aus der Umgebung (nur Adresse und Beschriftung, nie Kennung oder Geheimnis) */
function anbieterAusUmgebung(env: Umgebung): { eingerichtet: boolean; adresse: string | null; beschriftung: string | null } {
  // leere Werte (OIDC_ISSUER="") zählen wie fehlende
  const roh = (env.OIDC_ISSUER ?? "").trim() || (env.ISERV_URL ?? "").trim();
  let adresse: string | null = null;
  try { adresse = roh ? new URL(roh).origin : null; } catch { adresse = null; }
  const eingerichtet = !!adresse && !!(env.OIDC_CLIENT_ID ?? "").trim() && !!(env.OIDC_CLIENT_SECRET ?? "").trim();
  return { eingerichtet, adresse, beschriftung: (env.SSO_LABEL ?? "").trim() || null };
}

export function einstellungenRouten(deps: EinstellungenRoutenDeps): Hono {
  const app = new Hono();
  const env = deps.env;
  const jetztIso = () => new Date(deps.jetzt()).toISOString();

  /** Wer fragt? Lehrkraft mit Konto-Sitzung; Plattform-Admin (bestätigt) oder Fach-Admin mindestens eines Fachs, sonst 403 */
  const wer = async (c: Context) => {
    const { k, s } = kontoPruefung(() => { const k = deps.kontext(); return { k, s: verlangeVerwaltung(deps.sicht(k, c), "lehrkraft") }; });
    const plattform = s.plattformAdmin && await deps.plattformBestaetigt(k, s);
    const faecher = faecherListe(env()).filter((f) => FACH_NAME.test(f));
    const bearbeitbar = plattform ? faecher : (await deps.rollen(k, s)).filter((f) => f.status === "ok" && f.admin && faecher.includes(f.fach)).map((f) => f.fach);
    if (!plattform && bearbeitbar.length === 0) throw new HttpError(403, KEIN_PLATTFORM_ADMIN, { code: "kein-fach-admin" });
    return { k, s, plattform, faecher, bearbeitbar };
  };

  /** Ferien des Wurzel-Fachs, leer, wenn sie nicht lesbar sind (Tabelle fehlt in einer sehr alten Datei): Die Seite bleibt bedienbar */
  const fachFerien = (): FerienRow[] => { try { return deps.quelle.fachFerien(); } catch { return []; } };

  const stand = async (k: KontoKontext, s: VerwaltungsSicht, plattform: boolean, faecher: string[], bearbeitbar: string[]): Promise<SchulEinstellungen> => {
    const codeIps = plattform ? await deps.codeIps(k, s) : null;
    return kontoPruefung(() => {
      const zeilen = schulZeilen(k.roh);
      const arten = deps.quelle.arten();
      const sichtbar = plattform ? faecher : bearbeitbar;
      const global = zeilen.find((z) => z.schluessel === "ferien" && z.fach === "")?.wert as { liste: FerienRow[] } | undefined;
      const liste = global ? global.liste : fachFerien();
      const e = env();
      return {
        plattformAdmin: plattform, faecher, bearbeitbar,
        schulname: plattform ? {
          wert: (zeilen.find((z) => z.schluessel === "schulname" && z.fach === "")?.wert as string | undefined) ?? null,
          umgebung: umgebungsWert("schulname", e) ?? null,
          bisher: deps.quelle.schulnameFach(),
        } : null,
        ferien: plattform ? { holidays: liste, knownUntil: ferienBekanntBis(liste), global: !!global } : null,
        mitteilungen: standardTabelle(zeilen, "mitteilungen-standard", arten, sichtbar),
        email: standardTabelle(zeilen, "email-standard", arten, sichtbar),
        anmeldung: plattform ? {
          anbieter: anbieterAusUmgebung(e),
          klassengruppen: { muster: (e.KONTO_KLASSENGRUPPEN ?? "").trim() || KLASSENGRUPPEN_STANDARD, standard: !(e.KONTO_KLASSENGRUPPEN ?? "").trim() },
        } : null,
        codeIps,
      };
    });
  };

  /** Ausgangsliste der Ferien: die für alle Fächer, sonst die des Wurzel-Fachs */
  const aktuelleFerien = (k: KontoKontext): { liste: FerienRow[]; global: boolean } => {
    const g = schulZeilen(k.roh, "ferien").find((z) => z.fach === "")?.wert as { liste: FerienRow[] } | undefined;
    return g ? { liste: g.liste, global: true } : { liste: fachFerien(), global: false };
  };

  const setze = (k: KontoKontext, s: VerwaltungsSicht, a: { schluessel: "schulname" | "ferien" | "mitteilungen-standard" | "email-standard"; fach: string; wert: unknown }): boolean => {
    try {
      return setzeSchulEinstellung(k.roh, { ...a, person: s.personId, jetzt: jetztIso(), env: env() });
    } catch (fehler) {
      if (fehler instanceof SchulEinstellungFehler) throw new HttpError(400, fehler.message, { code: fehler.code });
      throw fehler;
    }
  };

  app.get("/", async (c) => {
    const { k, s, plattform, faecher, bearbeitbar } = await wer(c);
    return c.json(await stand(k, s, plattform, faecher, bearbeitbar));
  });

  app.get("/ferien/vorschau", async (c) => {
    const { k, plattform } = await wer(c);
    if (!plattform) throw new HttpError(403, KEIN_PLATTFORM_ADMIN, { code: "kein-plattform-admin" });
    const { liste } = kontoPruefung(() => aktuelleFerien(k));
    return c.json((await ferienVorschau(liste, deps.quelle.abruf)).preview);
  });

  app.put("/", async (c) => {
    let body: Record<string, unknown>;
    try { body = (await c.req.json()) as Record<string, unknown>; } catch { throw new HttpError(400, "Die Anfrage enthält kein gültiges JSON."); }
    const schluessel = body?.schluessel;
    if (!istSchulSchluessel(schluessel)) throw new HttpError(400, "Diese Einstellung gibt es nicht.", { code: "schluessel-unbekannt" });
    const { k, s, plattform, faecher, bearbeitbar } = await wer(c);

    if (schluessel === "schulname") {
      if (!plattform) throw new HttpError(403, KEIN_PLATTFORM_ADMIN, { code: "kein-plattform-admin" });
      const wert = body.wert;
      if (wert !== null && typeof wert !== "string") throw new HttpError(400, "Der Schulname muss ein Text sein.");
      const leer = typeof wert === "string" && wert.trim() === "";
      kontoPruefung(() => setze(k, s, { schluessel, fach: "", wert: leer ? null : wert }));
      return c.json(await stand(k, s, plattform, faecher, bearbeitbar));
    }

    if (schluessel === "ferien") {
      if (!plattform) throw new HttpError(403, KEIN_PLATTFORM_ADMIN, { code: "kein-plattform-admin" });
      if (body.aktion !== "uebernehmen") throw new HttpError(400, "Unbekannte Aktion.");
      // Übernehmen holt die Ferien frisch und wendet genau den Vergleich an (der Browser schickt keine Daten mit), wie im Fach
      const { liste } = kontoPruefung(() => aktuelleFerien(k));
      const { preview, fetched, range } = await ferienVorschau(liste, deps.quelle.abruf);
      // alte Jahre abschneiden (alles, was vor dem Vorjahr endet), damit die Liste unter FERIEN_MAX bleibt; die Fach-Tabellen bleiben unberührt
      const ab = `${Number(range.from.slice(0, 4)) - 1}-01-01`;
      const neu = wendeFerienAn(liste, preview, fetched, jetztIso()).filter((r) => r.to >= ab).slice(-FERIEN_MAX);
      const geaendert = kontoPruefung(() => setze(k, s, { schluessel, fach: "", wert: { land: FERIEN_LAND, liste: neu } }));
      if (geaendert) {
        try { deps.quelle.ferienGeaendert(); } catch (fehler) { console.error(`[verwaltung] Schulkalender nicht neu geladen: ${(fehler as Error).message}`); }
      }
      const antwort = await stand(k, s, plattform, faecher, bearbeitbar);
      return c.json({ ...antwort, applied: { range, added: preview.changes.added.length, changed: preview.changes.changed.length, removed: preview.changes.removed.length } });
    }

    // Standards: eine Zelle (Art × alle Fächer oder ein Fach)
    const fach = body.fach === null || body.fach === undefined || body.fach === "" ? "" : body.fach;
    const art = body.art;
    const wahl = body.wahl as StandardFachWahl;
    if (typeof fach !== "string" || (fach !== "" && (!FACH_NAME.test(fach) || !faecher.includes(fach)))) throw new HttpError(400, "Dieses Fach gibt es nicht.", { code: "fach-unbekannt" });
    if (typeof art !== "string" || !ART.test(art) || !artenDerTabelle(schluessel, deps.quelle.arten()).some((a) => a.art === art)) {
      // Kinder-Arten bei den E-Mails: eigener Hinweis statt „gibt es nicht“
      if (schluessel === "email-standard" && typeof art === "string" && istKinderMailArt(art)) throw new HttpError(400, "E-Mails an Kinder schalten nur die Kinder selbst ein.", { code: "kinder-selbst" });
      throw new HttpError(400, "Diese Art gibt es nicht.", { code: "art-unbekannt" });
    }
    if (!WAHLEN.includes(wahl)) throw new HttpError(400, "Erlaubt sind „wie-alle“, „an“ und „aus“.");
    if (!hatAbweichung(schluessel) && fach !== "") throw new HttpError(400, "Diese Einstellung gilt für alle Fächer gleich.", { code: "ohne-abweichung" });
    // Fach-Admins: nur die Fach-Zeilen ihrer Fächer
    if (!plattform && (fach === "" || !bearbeitbar.includes(fach))) throw new HttpError(403, "Das dürfen Sie nur für die Fächer, in denen Sie Admin sind.", { code: "kein-fach-admin" });
    kontoPruefung(() => {
      const alt = { ...((schulZeilen(k.roh, schluessel).find((z) => z.fach === fach)?.wert ?? {}) as StandardWert) };
      if (wahl === "wie-alle") delete alt[art];
      else alt[art] = wahl === "an";
      setze(k, s, { schluessel, fach, wert: Object.keys(alt).length ? alt : null });
    });
    return c.json(await stand(k, s, plattform, faecher, bearbeitbar));
  });

  return app;
}
