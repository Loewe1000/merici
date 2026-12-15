// Verwaltung (#/lehrkraft/verwaltung, im Avatar-Menü): Startseite mit drei Bereichen – Postfach (Meldungen „Ergibt
// keinen Sinn?“, Vorschläge, Feedback), Aufgabenqualität (Prüfung, Fehler), Zugänge (Rollen, MCP-Zugang, KI). Alles für
// Admins (ADMIN_ACCOUNTS bzw. Demo-Lehrkraft); „Prüfung“ auch mit dem Recht „Aufgaben prüfen“, „MCP-Zugang“ mit der Rolle „MCP“.
// Rollen werden nur im Reiter „Rollen“ vergeben; Prüfung und MCP-Zugang zeigen sie nur an.
import { useCallback, useEffect, useState } from "react";
import { Bot, Bell, CalendarDays, ChartColumn, ClipboardCheck, Flag, KeyRound, LifeBuoy, Lightbulb, MessageSquare, SearchX, Sparkles, UsersRound, FileUp, LogIn, Ticket, PackageCheck, Link2 } from "lucide-react";
import type { Level } from "../content";
import type { User } from "../shared/api-types";
import { api } from "../api";
import { McpPage } from "@schule/kern/src/ui/McpAccess";
import { RolesPage } from "./Roles";
import { AdminErrors } from "@schule/luecken/src/ui/AdminErrors";
import { AdminFerien } from "@schule/kern/src/ui/AdminFerien";
import { AdminAnmeldung } from "@schule/kern/src/ui/AdminAnmeldung";
import { AdminKonten, useKontoAdminStatus } from "@schule/kern/src/ui/AdminKonten";
import { kontenTabSichtbar } from "@schule/kern/src/ui/konto-admin-text";
import { AdminRoster } from "@schule/kern/src/ui/AdminRoster";
import { AdminSchool } from "@schule/kern/src/ui/AdminSchool";
import { LocalAdminSettingsPage } from "@schule/kern/src/ui/LocalAdminSettings";
import { AdminInvitations } from "@schule/kern/src/ui/AdminInvitations";
import { AdminNotifications } from "@schule/kern/src/ui/AdminNotifications";
import { AdminVersion, useVersionHinweis } from "@schule/kern/src/ui/AdminVersion";
import { AdminReviews } from "@schule/luecken/src/ui/review/AdminReviews";
import { ReviewScreen } from "@schule/luecken/src/ui/review/ReviewScreen";
import { KiAntworten } from "./KiFreitext";
import { KiSeite } from "./KiSeite";
import { href, type AdminTab } from "./router";
import { AREAS, reiterErlaubt, type AdminPageTab } from "./verwaltungReiter";
import { Reiterleiste, sichtbareReiter, useKontenInVerwaltung, VerwaltungsHinweis, type ReiterInfo } from "@schule/kern/src/ui/verwaltung/Reiterleiste";
import { verwaltungZentral } from "@schule/kern/src/ui/verwaltung/adressen";
import { REPORTS_CHANGED } from "@schule/kern/src/ui/reports/counts";
import { ReportsList } from "@schule/kern/src/ui/reports/ReportsList";


// Gemeinsames (Liste, Einträge, Zähler, Beschriftungen, Aufgabenansicht) liegt im Kern (src/ui/reports/); hier bleibt die Verwaltungsseite mit den Reitern dieser App.
// Die bisherigen Namen bleiben von hier aus erreichbar.
export { dateTime, SOURCE_LABEL, STATE_LABEL, who } from "@schule/kern/src/ui/reports/labels";
export { REPORTS_CHANGED, useNewReportCount } from "@schule/kern/src/ui/reports/counts";


const TAB_INFO: Record<AdminPageTab, ReiterInfo> = {
  schule: { label: "Schulüberblick", icon: <ChartColumn size={18} aria-hidden="true" />, text: "Zahlen der ganzen Schule, ohne Namen von Schüler:innen" },
  meldungen: { label: "Meldungen", icon: <Flag size={18} aria-hidden="true" />, text: "„Ergibt keinen Sinn?“ aus den Aufgaben" },
  vorschlaege: { label: "Vorschläge", icon: <Lightbulb size={18} aria-hidden="true" />, text: "Wünsche für neue Aufgabentypen" },
  feedback: { label: "App-Feedback", icon: <MessageSquare size={18} aria-hidden="true" />, text: "Allgemeines Feedback aus dem Kontomenü", short: "Feedback" },
  pruefung: { label: "Prüfung", icon: <ClipboardCheck size={18} aria-hidden="true" />, text: "Übungen Stufe für Stufe durchsehen und abhaken" },
  fehler: { label: "Eingaben ohne Rückmeldung", icon: <SearchX size={18} aria-hidden="true" />, text: "Häufige falsche Eingaben, auf die keine passende Rückmeldung kommt" },
  benutzer: { label: "Benutzer importieren", icon: <FileUp size={18} aria-hidden="true" />, text: "Schüler:innen mehrerer Klassen aus einer CSV-Datei anlegen" },
  rollen: { label: "Rollen", icon: <UsersRound size={18} aria-hidden="true" />, text: "Vergeben, wer Übungen prüfen, schreiben, freigeben oder Claude Code nutzen darf" },
  mcp: { label: "MCP-Zugang", icon: <KeyRound size={18} aria-hidden="true" />, text: "Eigene Schlüssel für Claude Code" },
  notfall: { label: "Notfallzugang", icon: <LifeBuoy size={18} aria-hidden="true" />, text: "Anmeldung mit lokalem Admin-Konto, Passwort, Protokoll" },
  einladungen: { label: "Einladungen", icon: <Ticket size={18} aria-hidden="true" />, text: "Persönliche Einladungscodes für Lehrkräfte und Kinder erzeugen und zurückziehen" },
  benachrichtigungen: { label: "Benachrichtigungen", icon: <Bell size={18} aria-hidden="true" />, text: "E-Mails und Mitteilungen auf Geräten: Stand und Schalter für die Schule" },
  version: { label: "Version", icon: <PackageCheck size={18} aria-hidden="true" />, text: "Installierte Version, neue Versionen und was sich geändert hat" },
  ferien: { label: "Ferien", icon: <CalendarDays size={18} aria-hidden="true" />, text: "Niedersächsische Schulferien. Sie bestimmen die Schultage" },
  konto: { label: "Konten", icon: <Link2 size={18} aria-hidden="true" />, text: "Zuordnung von Personen zwischen den Fächern: Zweifelsfälle, Trennen, Zusammenführen, Sperren" },
  anmeldung: { label: "Anmeldung", icon: <LogIn size={18} aria-hidden="true" />, text: "Anmeldeanbieter wie IServ, Microsoft oder Google einrichten und testen" },
  ki: { label: "KI", icon: <Sparkles size={18} aria-hidden="true" />, text: "Alle KI-Einstellungen auf einer Seite: Werkstatt (Chat, Bilder) und Freitext der Kinder" },
  kifreitext: { label: "KI", icon: <Bot size={18} aria-hidden="true" />, text: "Alle KI-Einstellungen auf einer Seite: Werkstatt (Chat, Bilder) und Freitext der Kinder" },
  kiantworten: { label: "KI-Antworten", icon: <Sparkles size={18} aria-hidden="true" />, text: "Geräte, die Kinder bei „Nenne ein Gerät“ eintippen und die nicht in der festen Gerätetabelle stehen. Du entscheidest: richtig oder falsch.", short: "KI" },
};


/** Seite „Verwaltung“: Startseite mit den Bereichen Postfach · Aufgabenqualität · Zugänge (Admins alles; andere
 * Lehrkräfte nur „Prüfung“ mit dem Recht „Aufgaben prüfen“ und/oder „MCP-Zugang“ mit der Rolle „MCP“) */
export function AdminPage({ user, tab, review = null, invitations = false }: { user: User; tab: AdminTab; review?: { blockId: string; level: Level } | null; invitations?: boolean }) {
  const admin = !!user.isAdmin;
  const [counts, setCounts] = useState({ newCount: 0, newSuggestions: 0, newFeedback: 0 });
  const [kiOffen, setKiOffen] = useState(0);
  const refreshCounts = useCallback(() => {
    if (admin) void api.reportCount().then(setCounts).catch(() => undefined);
    void api.kiAntworten().then((r) => setKiOffen(r.gruppen.length)) /* so viele Karten stehen im Segment „Offen“ */.catch(() => undefined);
  }, [admin]);
  useEffect(() => {
    refreshCounts();
    window.addEventListener(REPORTS_CHANGED, refreshCounts);
    return () => window.removeEventListener(REPORTS_CHANGED, refreshCounts);
  }, [refreshCounts]);
  const canReview = !!user.rights?.includes("review");
  const kontoStatus = useKontoAdminStatus();
  // Verwaltung an der Wurzel (Konto-Sitzung und KONTO_VERWALTUNG): Plattform-Admins verwalten die Konten dort (der Reiter „Konten“ entfällt hier,
  // seine alte Adresse leitet um), Fach-Admins behalten ihn für die Fach-Zuordnungen. Admins sehen oben den Hinweis auf die Verwaltung.
  const zentral = verwaltungZentral();
  const plattformAdmin = !!kontoStatus?.plattformAdmin;
  const kontenZentral = zentral && plattformAdmin;
  useKontenInVerwaltung(tab === "konto" && kontenZentral);
  const allowed = reiterErlaubt({ admin, pruefen: canReview, mcp: !!user.mcp, einladungen: invitations, kontenSichtbar: kontenTabSichtbar(kontoStatus), verwaltungZentral: zentral, plattformAdmin });
  const own = sichtbareReiter(AREAS, allowed);
  const neueVersionen = useVersionHinweis(admin);
  const count: Partial<Record<AdminPageTab, number>> = { meldungen: counts.newCount, vorschlaege: counts.newSuggestions, feedback: counts.newFeedback, version: neueVersionen, kiantworten: kiOffen };

  // Adresse des Reiters „Konten“ geöffnet, oder nur ein einziger Bereich sichtbar (dann ohne Startseite): bis der Status da ist warten,
  // statt kurz einen Bereich zu zeigen und danach auf die Startseite zu springen (beim ersten Öffnen; danach steht der Status im Zwischenspeicher)
  const warten = ((tab === "konto" || (tab === "start" && own.length === 1)) && kontoStatus === undefined) || (tab === "konto" && kontenZentral);
  return (
    <Reiterleiste<AdminPageTab>
      reiter={TAB_INFO}
      bereiche={AREAS}
      tab={tab}
      erlaubt={allowed}
      href={(t) => href.teacherAdmin(t)}
      zaehler={count}
      warten={warten}
      ersatz="mcp"
      breit={(shown) => shown === "schule" || shown === "rollen" || shown === "fehler" || shown === "meldungen" || shown === "vorschlaege" || shown === "feedback"}
      hilfe={(shown) => shown === "mcp" ? { id: "mcp", label: "Tour: Claude-Zugang (MCP)" } : shown === "schule" ? { id: "schulueberblick", label: "Tour: Schulüberblick" } : undefined}
      hinweis={<VerwaltungsHinweis sichtbar={admin || plattformAdmin} />}
      alias={(t) => (t === "kifreitext" ? "ki" : t)}
      inhalt={(shown) => (shown === "schule" ? <AdminSchool /> : shown === "konto" ? <AdminKonten /> : shown === "version" ? <AdminVersion /> : shown === "rollen" ? <RolesPage selfId={user.id} /> : shown === "ferien" ? <AdminFerien /> : shown === "anmeldung" ? <AdminAnmeldung /> : shown === "notfall" ? <LocalAdminSettingsPage /> : shown === "einladungen" ? <AdminInvitations /> : shown === "benachrichtigungen" ? <AdminNotifications /> : shown === "benutzer" ? <AdminRoster /> : shown === "ki" ? <KiSeite /> : shown === "kifreitext" ? <KiSeite start="freitext" /> : shown === "kiantworten" ? <KiAntworten onChanged={() => window.dispatchEvent(new Event(REPORTS_CHANGED))} /> : shown === "mcp" ? <McpPage user={user} /> : shown === "fehler" ? <AdminErrors /> : shown === "pruefung" ? (review ? <ReviewScreen key={review.blockId + ":" + review.level} blockId={review.blockId} level={review.level} admin={admin} /> : <AdminReviews admin={admin} selfId={user.id} />) : <ReportsList key={shown} kind={shown === "vorschlaege" ? "suggestion" : shown === "feedback" ? "feedback" : "report"} />)}
    />
  );
}
