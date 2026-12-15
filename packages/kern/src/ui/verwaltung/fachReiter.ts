// Reiter der Fach-Verwaltung (Paket 17.1 Nr. 7), gemeinsam für alle Apps: Beschriftung, Symbol, Text, Bereich und Rechte je Reiter. Eine App nennt in
// verwaltungReiter.ts nur noch ihre Reiter in der gewünschten Reihenfolge und, wo sie abweicht, Bereich oder Text. Ohne Netz und CSS (läuft in Node-Tests);
// die Seite dazu: FachVerwaltung.tsx.
import { createElement, type ReactNode } from "react";
import { Bell, CalendarDays, ChartColumn, ClipboardCheck, FileUp, Flag, KeyRound, LifeBuoy, Lightbulb, Link2, LogIn, MessageSquare, PackageCheck, SearchX, Sparkles, Ticket, UsersRound, type LucideIcon } from "lucide-react";
import { inVerwaltung, verwaltungHref } from "./adressen";
import type { Bereich, ReiterInfo } from "./Reiterleiste";

/** Symbol eines Reiters (ohne JSX, damit die Datei auch in Node-Tests der Apps läuft) */
export const symbol = (icon: LucideIcon): ReactNode => createElement(icon, { size: 18, "aria-hidden": true });

interface Angaben extends ReiterInfo {
  /** Bereich, in dem der Reiter steht */
  bereich: string;
  /** auch ohne Admin-Recht für jede Lehrkraft, die die Verwaltung öffnen darf */
  fuerAlle?: boolean;
  /** breite Seite */
  breit?: boolean;
  hilfe?: { id: string; label: string };
}

const REITER = {
  schule: { bereich: "Überblick", label: "Schulüberblick", icon: symbol(ChartColumn), text: "Zahlen der ganzen Schule, ohne Namen von Schüler:innen", breit: true, hilfe: { id: "schulueberblick", label: "Tour: Schulüberblick" } },
  meldungen: { bereich: "Postfach", label: "Meldungen", icon: symbol(Flag), text: "„Ergibt keinen Sinn?“ aus den Aufgaben", breit: true },
  vorschlaege: { bereich: "Postfach", label: "Vorschläge", icon: symbol(Lightbulb), text: "Wünsche für neue Aufgabentypen", breit: true },
  feedback: { bereich: "Postfach", label: "App-Feedback", icon: symbol(MessageSquare), text: "Allgemeines Feedback aus dem Kontomenü", short: "Feedback", breit: true },
  pruefung: { bereich: "Aufgabenqualität", label: "Prüfung", icon: symbol(ClipboardCheck), text: "Übungen Stufe für Stufe durchsehen und abhaken" },
  fehler: { bereich: "Aufgabenqualität", label: "Eingaben ohne Rückmeldung", icon: symbol(SearchX), text: "Häufige falsche Eingaben, auf die keine passende Rückmeldung kommt", breit: true },
  benutzer: { bereich: "Zugänge", label: "Benutzer importieren", icon: symbol(FileUp), text: "Schüler:innen mehrerer Klassen aus einer CSV-Datei anlegen" },
  rollen: { bereich: "Zugänge", label: "Rollen", icon: symbol(UsersRound), text: "Vergeben, wer Übungen prüfen, schreiben, freigeben oder Claude Code nutzen darf", breit: true },
  mcp: { bereich: "Zugänge", label: "MCP-Zugang", icon: symbol(KeyRound), text: "Eigene Schlüssel für Claude Code", hilfe: { id: "mcp", label: "Tour: Claude-Zugang (MCP)" } },
  ki: { bereich: "Zugänge", label: "KI", icon: symbol(Sparkles), text: "KI-Modelle und Verbrauch der Werkstatt" },
  anmeldung: { bereich: "Zugänge", label: "Anmeldung", icon: symbol(LogIn), text: "Anmeldeanbieter wie IServ, Microsoft oder Google einrichten und testen" },
  konto: { bereich: "Zugänge", label: "Konten", icon: symbol(Link2), text: "Zuordnung von Personen zwischen den Fächern: Zweifelsfälle, Trennen, Zusammenführen, Sperren" },
  notfall: { bereich: "Zugänge", label: "Notfallzugang", icon: symbol(LifeBuoy), text: "Anmeldung mit lokalem Admin-Konto, Passwort, Protokoll" },
  einladungen: { bereich: "Zugänge", label: "Einladungen", icon: symbol(Ticket), text: "Persönliche Einladungscodes für Lehrkräfte und Kinder erzeugen und zurückziehen" },
  benachrichtigungen: { bereich: "Zugänge", label: "Benachrichtigungen", icon: symbol(Bell), text: "E-Mails und Mitteilungen auf Geräten: Stand und Schalter für die Schule" },
  ferien: { bereich: "Schulkalender", label: "Ferien", icon: symbol(CalendarDays), text: "Niedersächsische Schulferien. Sie bestimmen die Schultage" },
  version: { bereich: "Betrieb", label: "Version", icon: symbol(PackageCheck), text: "Installierte Version, neue Versionen und was sich geändert hat" },
} satisfies Record<string, Angaben>;

export type GemeinsamerReiter = keyof typeof REITER;

/** Ein Reiter der Liste: gemeinsamer Reiter (auf Wunsch mit anderem Text oder Bereich) oder ein eigener der App mit allen Angaben */
type Eintrag<T extends string> =
  | Extract<T, GemeinsamerReiter>
  | ({ id: Extract<T, GemeinsamerReiter> } & Partial<Angaben>)
  | ({ id: Exclude<T, GemeinsamerReiter> } & Angaben)
  /** alte Adresse: erscheint als `alias`, steht selbst in keinem Bereich */
  | { id: Exclude<T, GemeinsamerReiter>; alias: T };

export interface FachReiter<T extends string> {
  bereiche: Bereich<T>[];
  angaben: Record<T, Angaben>;
  alias: (t: T) => T;
}

/** Reiterliste einer App: Die Reihenfolge der Liste bestimmt die der Reiter, der erste Reiter eines Bereichs den Platz des Bereichs */
export function fachReiter<T extends string>(liste: readonly Eintrag<T>[]): FachReiter<T> {
  const angaben = {} as Record<T, Angaben>;
  const alias = new Map<T, T>();
  const bereiche = new Map<string, T[]>();
  for (const e of liste) {
    const id = (typeof e === "string" ? e : e.id) as T;
    if (typeof e !== "string" && "alias" in e) { alias.set(id, e.alias); continue; }
    const a = { ...(REITER as Record<string, Angaben>)[id], ...(typeof e === "string" ? {} : e) } as Angaben;
    angaben[id] = a;
    bereiche.set(a.bereich, [...(bereiche.get(a.bereich) ?? []), id]);
  }
  for (const [alt, neu] of alias) angaben[alt] = angaben[neu];
  return { bereiche: [...bereiche].map(([title, tabs]) => ({ title, tabs })), angaben, alias: (t) => alias.get(t) ?? t };
}

/**
 * Beschriftungen, wenn die Person auch die Verwaltung an der Wurzel hat: Dort stehen die Zahlen der ganzen Schule und die Vorgaben für alle Fächer, also
 * nennt die Fach-Verwaltung, dass es hier um dieses Fach geht. Ohne die Verwaltung an der Wurzel bleiben die Texte, wie sie sind.
 */
const ZENTRAL_TEXT: Partial<Record<GemeinsamerReiter, Partial<Omit<ReiterInfo, "link">> & { link?: ReiterInfo["link"] & { /** Seite nur für Plattform-Admins */ nurPlattform?: boolean } }>> = {
  schule: { label: "Zahlen dieses Fachs", text: "Nutzung dieses Fachs in der ganzen Schule, ohne Namen von Schüler:innen" },
  anmeldung: { text: "Anmeldeanbieter und Adressen für Anmeldecodes dieses Fachs", link: { label: "Alle Fächer", href: inVerwaltung(verwaltungHref.einstellungen("anmeldung")), nurPlattform: true } },
  benachrichtigungen: { text: "Stand und Schalter dieses Fachs", link: { label: "Alle Fächer", href: inVerwaltung(verwaltungHref.einstellungen("mitteilungen")) } },
};
export function angabenNebenVerwaltung<T extends string>(angaben: FachReiter<T>["angaben"], plattformAdmin = false): FachReiter<T>["angaben"] {
  const neu = { ...angaben };
  for (const [t, { link, ...text }] of Object.entries(ZENTRAL_TEXT)) {
    if (!neu[t as T]) continue;
    neu[t as T] = { ...neu[t as T], ...text, ...(link && (plattformAdmin || !link.nurPlattform) ? { link: { label: link.label, href: link.href } } : {}) };
  }
  return neu;
}

export interface ReiterLage {
  /** Admin dieses Fachs */
  admin: boolean;
  /** Recht „Aufgaben prüfen“ */
  pruefen: boolean;
  /** Rolle „MCP“ */
  mcp: boolean;
  /** Einladungen eingeschaltet (EINLADUNGEN) */
  einladungen: boolean;
  /** Status der Konten erlaubt den Reiter (kontenTabSichtbar) */
  kontenSichtbar: boolean;
  /** Verwaltung an der Wurzel (Konto-Sitzung und KONTO_VERWALTUNG laut Konfiguration): Ferien gelten dort für alle Fächer */
  verwaltungZentral: boolean;
  /** Diese Person erreicht die Verwaltung an der Wurzel (Konto-Sitzung in diesem Browser). Dann stehen „Konten“ und „Version“ dort statt im Fach. */
  kontoSitzung: boolean;
}

/** Welche Reiter sieht diese Person? Admins alles; andere Lehrkräfte nur „Prüfung“ mit dem Recht „Aufgaben prüfen“, „MCP-Zugang“ mit der Rolle „MCP“ und was für alle gilt */
export function reiterErlaubt<T extends string>(r: FachReiter<T>, lage: ReiterLage): (t: T) => boolean {
  const ausgezogen = lage.verwaltungZentral && lage.kontoSitzung;
  return (t) => {
    switch (t as string) {
      case "ferien": return lage.admin && !lage.verwaltungZentral;
      case "version": return lage.admin && !ausgezogen;
      case "konto": return lage.kontenSichtbar && !ausgezogen;
      case "einladungen": return lage.admin && lage.einladungen;
      case "pruefung": return lage.admin || lage.pruefen;
      case "mcp": return lage.admin || lage.mcp;
      default: return lage.admin || !!r.angaben[t]?.fuerAlle;
    }
  };
}
