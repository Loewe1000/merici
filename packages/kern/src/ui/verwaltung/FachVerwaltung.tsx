// Seite „Verwaltung“ einer Fach-App (#/lehrkraft/verwaltung, im Avatar-Menü), gemeinsam für alle Apps: Rechte, Zähler, Umzug in die Verwaltung an der Wurzel
// und die Seiten, die überall gleich sind. Die App gibt ihre Reiterliste (verwaltungReiter.ts) und die eigenen Seiten herein (TeacherReports.tsx).
// Rollen werden nur im Reiter „Rollen“ vergeben; Prüfung und MCP-Zugang zeigen sie nur an.
import { useCallback, useEffect, useState, type ReactNode } from "react";
import type { User } from "@app/src/shared/api-types";
import { api } from "@app/src/api";
import { AdminAnmeldung } from "../AdminAnmeldung";
import { AdminFerien } from "../AdminFerien";
import { AdminInvitations } from "../AdminInvitations";
import { AdminKonten, useKontoAdminStatus } from "../AdminKonten";
import { AdminNotifications } from "../AdminNotifications";
import { AdminRoster } from "../AdminRoster";
import { AdminSchool } from "../AdminSchool";
import { AdminVersion, useVersionHinweis } from "../AdminVersion";
import { kontenTabSichtbar } from "../konto-admin-text";
import { LocalAdminSettingsPage } from "../LocalAdminSettings";
import { McpPage } from "../McpAccess";
import { REPORTS_CHANGED } from "../reports/counts";
import { ReportsList } from "../reports/ReportsList";
import { hatKontoSitzung, verwaltungZentral } from "./adressen";
import { angabenNebenVerwaltung, reiterErlaubt, type FachReiter, type GemeinsamerReiter } from "./fachReiter";
import { Reiterleiste, sichtbareReiter, useKontenInVerwaltung, VerwaltungsHinweis } from "./Reiterleiste";

/** Reiter, deren Seite die App stellt: eigene Reiter und die, deren Inhalt je App verschieden ist */
type AppSeite = "pruefung" | "fehler" | "rollen" | "ki";
type KernSeite = Exclude<GemeinsamerReiter, AppSeite>;

const KERN_SEITEN: Record<KernSeite, (user: User) => ReactNode> = {
  schule: () => <AdminSchool />,
  meldungen: () => <ReportsList key="meldungen" kind="report" />,
  vorschlaege: () => <ReportsList key="vorschlaege" kind="suggestion" />,
  feedback: () => <ReportsList key="feedback" kind="feedback" />,
  benutzer: () => <AdminRoster />,
  mcp: (user) => <McpPage user={user} />,
  anmeldung: () => <AdminAnmeldung />,
  konto: () => <AdminKonten />,
  notfall: () => <LocalAdminSettingsPage />,
  einladungen: () => <AdminInvitations />,
  benachrichtigungen: () => <AdminNotifications />,
  ferien: () => <AdminFerien />,
  version: () => <AdminVersion />,
};

export function FachVerwaltung<T extends string>({ user, tab, reiter, seiten, href, invitations = false, zaehler }: {
  user: User;
  tab: T | "start";
  reiter: FachReiter<T>;
  /** Seiten der App (die übrigen Reiter kommen aus dem Kern) */
  seiten: Record<Exclude<T, KernSeite>, () => ReactNode>;
  href: (t?: T) => string;
  invitations?: boolean;
  /** weitere Zähler der App */
  zaehler?: Partial<Record<T, number>>;
}) {
  const admin = !!user.isAdmin;
  const [counts, setCounts] = useState({ newCount: 0, newSuggestions: 0, newFeedback: 0 });
  const refreshCounts = useCallback(() => { if (admin) void api.reportCount().then(setCounts).catch(() => undefined); }, [admin]);
  useEffect(() => {
    refreshCounts();
    window.addEventListener(REPORTS_CHANGED, refreshCounts);
    return () => window.removeEventListener(REPORTS_CHANGED, refreshCounts);
  }, [refreshCounts]);

  // Verwaltung an der Wurzel (Konto-Sitzung und KONTO_VERWALTUNG): Wer sie erreicht, findet „Konten“ und „Version“ dort, die alte Adresse der Konten leitet um.
  // Ob diese Person eine Konto-Sitzung hat, sagt der Status; der Notfallzugang hat keine und behält die Reiter.
  const kontoStatus = useKontoAdminStatus();
  const laedt = kontoStatus === undefined;
  const zentral = verwaltungZentral();
  const kontoSitzung = hatKontoSitzung(kontoStatus);
  const kontenUmgezogen = zentral && kontoSitzung;
  useKontenInVerwaltung(tab === "konto" && kontenUmgezogen);
  const erlaubt = reiterErlaubt(reiter, {
    admin, pruefen: !!user.rights?.includes("review"), mcp: !!user.mcp, einladungen: invitations, kontenSichtbar: kontenTabSichtbar(kontoStatus), verwaltungZentral: zentral,
    // solange der Status lädt: nicht kurz „Version“ zeigen und wieder wegnehmen
    kontoSitzung: kontoSitzung || laedt,
  });
  const own = sichtbareReiter(reiter.bereiche, erlaubt);
  const neueVersionen = useVersionHinweis(admin && !laedt && !kontenUmgezogen);
  const gemeinsam: Partial<Record<GemeinsamerReiter, number>> = { meldungen: counts.newCount, vorschlaege: counts.newSuggestions, feedback: counts.newFeedback, version: neueVersionen };

  // Adresse eines Reiters geöffnet, über den der Status entscheidet, oder nur ein einziger Bereich sichtbar (dann ohne Startseite): warten, bis der Status da
  // ist, statt kurz einen Bereich zu zeigen und danach auf die Startseite zu springen (beim ersten Öffnen; danach steht der Status im Zwischenspeicher)
  const warten = (laedt && (tab === "konto" || (tab === "version" && zentral) || (tab === "start" && own.length === 1))) || (tab === "konto" && kontenUmgezogen);
  return (
    <Reiterleiste<T>
      reiter={kontenUmgezogen ? angabenNebenVerwaltung(reiter.angaben, !!kontoStatus?.plattformAdmin) : reiter.angaben}
      bereiche={reiter.bereiche}
      tab={tab}
      erlaubt={erlaubt}
      href={href}
      zaehler={{ ...gemeinsam, ...zaehler } as Partial<Record<T, number>>}
      warten={warten}
      ersatz={"mcp" as T}
      breit={(t) => !!reiter.angaben[t].breit}
      hilfe={(t) => reiter.angaben[t].hilfe}
      // nur auf der Startseite und dort, wo es in der Verwaltung ein Gegenstück für alle Fächer gibt
      hinweis={<VerwaltungsHinweis plattformAdmin={!!kontoStatus?.plattformAdmin} sichtbar={(admin || !!kontoStatus?.plattformAdmin) && ["start", "anmeldung", "benachrichtigungen"].includes(tab)} />}
      alias={reiter.alias}
      inhalt={(t) => ((seiten as Partial<Record<T, () => ReactNode>>)[t] ?? (() => KERN_SEITEN[t as unknown as KernSeite]?.(user)))()}
    />
  );
}
