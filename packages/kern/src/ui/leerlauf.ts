// Wächter der Anmeldung in den Fächern und in der Verwaltung (Plan einheitliche Anmeldung, Paket 19): verbindet leerlauf/leerlauf-kern.mjs mit den
// Anfragen der App. Läuft nur mit Konto-Sitzung (KONTO_SITZUNG=an) und angemeldeter Person; ohne Frist (KONTO_LEERLAUF_MINUTEN) bemerkt er nur, dass in
// einem anderen Tab oder Fach abgemeldet oder gewechselt wurde. Jede Anfrage trägt X-MM-User: Gehört die Anmeldung inzwischen jemand anderem, lehnt der Server ab.
import { useEffect, useRef } from "react";
import { navigate, parseHash } from "@app/src/ui/router";
import { istApp, merkeHaken, offeneTexte, rufeAndereTabs, sichere, starteWaechter, vorAbmelden, type Antwort, type EndeGrund, type Waechter } from "../leerlauf/leerlauf-kern.mjs";
import "../leerlauf/leerlauf.css";
import { abmeldenUeberall, ApiError, faecherAusKeineZuordnung, kontoSitzungAktiv, KONFIG_GELADEN, leerlaufMinuten, meldeSitzungsende, request } from "../api-basis";
import type { AktivitaetMeldung, AktivitaetStand } from "../shared/konto-types";
import { flushEditorAutosaves } from "./editor/autosave";
import { liegendeEntwuerfe } from "./entwuerfe";
import { vergissVerlauf } from "./returnTo";

export { rufeAndereTabs, vorAbmelden };

const PFAD = "/api/konto/aktivitaet";
export const LEERLAUF_HINWEIS = "Du warst länger nicht aktiv und wurdest abgemeldet.";
/** Zweiter Teil nach dem Ablauf, gleich auf der Startseite (apps/merici-alle/start/index.html). Die Fächer sichern Runden und Entwürfe vor dem Ende; was danach noch kam (Gerät zugeklappt, keine Verbindung), kann fehlen. */
const ANGEFANGENES = "Angefangenes ist gesichert. Was du ganz zuletzt eingegeben hast, kann fehlen. Melde dich wieder an, dann kannst du weitermachen.";
/** Ganzer Hinweis, wenn über eine Runde nichts Genaueres bekannt ist (auch nach dem Neuladen) */
export const LEERLAUF_SEITE = `${LEERLAUF_HINWEIS} ${ANGEFANGENES}`;
/** Auf der Seite standen noch Texte, die nirgends gespeichert werden (useUngespeichert) */
const TEXTE_FEHLEN = "Texte, die noch nicht gespeichert oder gesendet waren, können fehlen.";
const ANDERSWO_HINWEIS = "Du wurdest in einem anderen Tab oder Fach abgemeldet.";

/** Stand ohne Kopf der Person (nach dem Ende): endete die Anmeldung durch Inaktivität? */
export async function durchLeerlauf(): Promise<boolean> {
  try {
    const r = await fetch(PFAD, { credentials: "same-origin", cache: "no-store", headers: { Accept: "application/json" } });
    const stand = (await r.json()) as AktivitaetStand;
    return stand.an && stand.abgelaufen === true;
  } catch { return false; }
}

export async function frageStand(meldung: AktivitaetMeldung | null): Promise<Antwort> {
  try {
    return await request<AktivitaetStand>(meldung ? "POST" : "GET", PFAD, meldung ?? undefined, { quiet401: true, cache: "no-store" });
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) throw error;
    if (error.body?.code === "other-account") return { weg: "anderes-konto" };
    return { weg: (await durchLeerlauf()) ? "leerlauf" : "abgemeldet" };
  }
}

/**
 * Stand auf der Anmeldeseite eines Fachs ohne Zuordnung („Fach öffnen“): Dort gibt es keine Fach-Person für X-MM-User. `vorher` ist die Fächerliste, mit der
 * die Seite aufging; hat /api/me inzwischen eine andere Antwort, gehört die Anmeldung jemand anderem oder ist zu Ende. Gilt auch ohne Frist.
 */
export async function frageStandOhneFach(vorher: string, meldung: AktivitaetMeldung | null): Promise<Antwort> {
  const stand = await request<AktivitaetStand>(meldung ? "POST" : "GET", PFAD, meldung ?? undefined, { quiet401: true, cache: "no-store" });
  try {
    await request<unknown>("GET", "/api/me", undefined, { quiet401: true, cache: "no-store" });
    return { weg: "anderes-konto" };
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) throw error;
    const jetzt = faecherAusKeineZuordnung(error.body);
    if (!jetzt) return { weg: error.body?.code === "leerlauf" ? "leerlauf" : "abgemeldet" };
    return JSON.stringify(jetzt) === vorher ? stand : { weg: "anderes-konto" };
  }
}

let waechter: Waechter | null = null;
/** Gerätewahl der laufenden Anmeldung (Haken oder App), damit eine erneute Anmeldung sie behält */
export const geraetDerAnmeldung = () => waechter?.geraet() ?? null;

const ENDE_CODE: Record<EndeGrund, "leerlauf" | "abgemeldet" | "other-account"> = { leerlauf: "leerlauf", abgemeldet: "abgemeldet", "anderes-konto": "other-account" };

/**
 * Läuft, solange eine Person angemeldet ist. `abmelden`: Knopf in der Frage. `ende`: was die Seite am Ende tut (Standard: der 401-Weg der App, der zur
 * Anmeldeseite führt und alles Persönliche aushängt). `frage`: Stand holen (Standard: frageStand). `verwaltung`: Anrede „Sie“.
 */
export function useLeerlauf(person: { id: string; name?: string | null; lehrkraft: boolean } | null, o: { abmelden: () => unknown; verwaltung?: boolean; ende?: (grund: EndeGrund) => void; frage?: typeof frageStand }) {
  const aktuell = useRef(o);
  aktuell.current = o;
  const { id, name, lehrkraft } = person ?? { id: null, name: null, lehrkraft: false };
  useEffect(() => {
    if (!id) return;
    let w: Waechter | null = null;
    const starte = () => {
      if (w || !kontoSitzungAktiv()) return;
      w = waechter = starteWaechter({
        frage: (meldung) => (aktuell.current.frage ?? frageStand)(meldung), name, lehrkraft, verwaltung: aktuell.current.verwaltung,
        abmelden: () => aktuell.current.abmelden(),
        ende: (grund) => (aktuell.current.ende ?? ((g: EndeGrund) => meldeSitzungsende(ENDE_CODE[g])))(grund),
      });
      // Tabs, die noch eine andere Person zeigen, sehen sofort nach
      rufeAndereTabs();
    };
    starte();
    window.addEventListener(KONFIG_GELADEN, starte);
    return () => {
      window.removeEventListener(KONFIG_GELADEN, starte);
      w?.stopp();
      if (waechter === w) waechter = null;
    };
  }, [id, name, lehrkraft]);
}

/**
 * Der Tab vergisst Adresse und Verlauf der App (Adressen, Suchtexte, aufgeklappte Bereiche), nur mit Konto-Sitzung: Vielleicht ist gleich oder schon
 * jemand anderes am Gerät. Öffentliche Seiten bleiben stehen, sie brauchen keine Anmeldung. Erst wenn die App ausgehängt ist: Vorher fragten offene
 * Editoren, ob man wirklich gehen will, und Seiten schrieben ihren Zustand noch einmal in den Verlauf.
 */
export function raeumeTab() {
  if (!kontoSitzungAktiv()) return;
  // sofort, bevor die Anmeldeseite ihn liest: Ein liegengebliebener Haken der Startseite gilt nicht für die nächste Person
  try { merkeHaken(window.sessionStorage, false); } catch { /* ohne Speicher gibt es ihn nicht */ }
  window.setTimeout(() => {
    if (!["sheet", "worksheetPublic"].includes(parseHash(window.location.hash).name)) navigate("#/", { replace: true });
    vergissVerlauf();
  }, 50);
}

/** Vor dem Abmelden im Fach (vorAbmelden), auch mit den Sicherungen, die das Fach dabei löscht. false: Die Person will doch angemeldet bleiben. Ohne Konto-Sitzung geht es sofort weiter wie immer. */
export const darfAbmelden = async (): Promise<boolean> => !kontoSitzungAktiv() || vorAbmelden(window, liegendeEntwuerfe);

/**
 * Abmelden im Fach bis zur Antwort des Servers, gemeinsam für alle Apps. Mit Konto-Sitzung wirft es, wenn der Server nicht abgemeldet hat: Sonst stünde die
 * Anmeldeseite da, und nach dem Neuladen wäre die Person in allen Fächern wieder angemeldet. Ohne Konto-Sitzung meldet der Tab sich wie immer
 * auch ohne Antwort ab. Liefert false, wenn inzwischen jemand anderes angemeldet ist: Dessen Anmeldung bleibt, die Seite zeigt den Hinweis dazu.
 */
export async function meldeAbImFach(o: { ueberall: boolean; angemeldet: boolean; ergebnisse: () => Promise<unknown>; hier: () => Promise<unknown> }): Promise<boolean> {
  const konto = kontoSitzungAktiv();
  // Begonnene Aufgaben, liegengebliebene Ergebnisse und offene Editoren senden, solange die Anmeldung gilt (kurz, ohne das Abmelden aufzuhalten)
  if (o.angemeldet) {
    const offen = [...(konto ? [sichere(window)] : []), o.ergebnisse(), flushEditorAutosaves()];
    await Promise.race([Promise.allSettled(offen), new Promise((resolve) => setTimeout(resolve, 3000))]);
  }
  try {
    if (o.ueberall) {
      // Mitteilungen dieses Geräts zuerst abmelden (geteiltes iPad), solange die Anmeldung gilt
      await (await import("../push")).forgetPushDevice();
      await abmeldenUeberall();
    } else await o.hier();
  } catch (error) {
    const code = error instanceof ApiError && error.status === 401 ? error.body?.code ?? "signed-out" : null;
    if (konto && code === "other-account") return false;
    // schon abgemeldet (anderer Tab, Frist um): „Abmelden“ ist damit erledigt, „Überall“ nicht
    if (o.ueberall || (konto && code === null)) throw error;
  }
  rufeAndereTabs();
  return true;
}

/**
 * Hinweis auf der Anmeldeseite, nachdem die Anmeldung endete. `sonst` ist der bisherige Text der App, `gesichert` ihr Satz für eine gesicherte Runde. Mit
 * Konto-Sitzung vergisst der Tab dabei seinen Verlauf (Adressen, Suchtexte, aufgeklappte Bereiche): Vielleicht meldet sich gleich jemand anderes an.
 * Kam das Ende aus einer gewöhnlichen Anfrage (401), fragt die Funktion den Grund nach und ruft `setze` dann noch einmal.
 */
export function hinweisNachEnde(code: string | undefined, sonst: string, gesichert: string | null, setze: (text: string) => void) {
  const text = (satz: string) => (gesichert ? `${satz} ${gesichert}` : satz);
  // jetzt bestimmen: Gleich ist die Seite mit ihren offenen Texten ausgehängt
  const fehlt = offeneTexte().length > 0 ? ` ${TEXTE_FEHLEN}` : "";
  const leerlauf = (gesichert ? text(LEERLAUF_HINWEIS) : LEERLAUF_SEITE) + fehlt;
  if (!kontoSitzungAktiv()) { setze(gesichert ?? sonst); return; }
  raeumeTab();
  if (code === "leerlauf") { setze(leerlauf); return; }
  if (code === "abgemeldet") { setze(text(ANDERSWO_HINWEIS)); return; }
  setze(gesichert ?? sonst);
  if (leerlaufMinuten() > 0) void durchLeerlauf().then((ja) => { if (ja) setze(leerlauf); });
}

/** Wert für `geraet` der Anmeldung: installierte App, Haken oder nichts. Ohne Frist nie etwas (Anfragen wie vorher). */
export const geraetWert = (bleiben: boolean): "bleiben" | "app" | undefined =>
  (leerlaufMinuten() <= 0 ? undefined : istApp(window) ? "app" : bleiben ? "bleiben" : undefined);
/** Adresse einer Anmeldung mit der Gerätewahl */
export const mitGeraet = (adresse: string, geraet: string | null | undefined): string => (geraet ? `${adresse}${adresse.includes("?") ? "&" : "?"}geraet=${geraet}` : adresse);
