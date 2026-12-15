// Verwaltung (#/lehrkraft/verwaltung, im Avatar-Menü) dieser App: Reiterliste (verwaltungReiter) und die Seiten, die nur hier anders sind. Rechte, Zähler und
// alle gemeinsamen Seiten: packages/kern/src/ui/verwaltung/FachVerwaltung.tsx.
import { useEffect, useState } from "react";
import type { Level } from "../content";
import type { User } from "../shared/api-types";
import { api } from "../api";
import { REPORTS_CHANGED } from "@schule/kern/src/ui/reports/counts";
import { AdminErrors } from "@schule/luecken/src/ui/AdminErrors";
import { KiAntworten } from "./KiFreitext";
import { KiSeite } from "./KiSeite";
import { AdminReviews } from "@schule/luecken/src/ui/review/AdminReviews";
import { ReviewScreen } from "@schule/luecken/src/ui/review/ReviewScreen";
import { FachVerwaltung } from "@schule/kern/src/ui/verwaltung/FachVerwaltung";
import { RolesPage } from "./Roles";
import { href, type AdminTab } from "./router";
import { REITER, type AdminPageTab } from "./verwaltungReiter";

// Gemeinsames (Liste, Einträge, Zähler, Beschriftungen, Aufgabenansicht) liegt im Kern (src/ui/reports/). Die bisherigen Namen bleiben von hier aus erreichbar.
export { dateTime, SOURCE_LABEL, STATE_LABEL, who } from "@schule/kern/src/ui/reports/labels";
export { REPORTS_CHANGED, useNewReportCount } from "@schule/kern/src/ui/reports/counts";

export function AdminPage({ user, tab, review = null, invitations = false }: { user: User; tab: AdminTab; review?: { blockId: string; level: Level } | null; invitations?: boolean }) {
  const admin = !!user.isAdmin;
  // Zähler der KI-Antworten: so viele Karten stehen im Segment „Offen“
  const [kiOffen, setKiOffen] = useState(0);
  useEffect(() => {
    const laden = () => { void api.kiAntworten().then((r) => setKiOffen(r.gruppen.length)).catch(() => undefined); };
    laden();
    window.addEventListener(REPORTS_CHANGED, laden);
    return () => window.removeEventListener(REPORTS_CHANGED, laden);
  }, []);
  return (
    <FachVerwaltung<AdminPageTab>
      user={user}
      tab={tab}
      reiter={REITER}
      href={href.teacherAdmin}
      invitations={invitations}
      zaehler={{ kiantworten: kiOffen }}
      seiten={{
        rollen: () => <RolesPage selfId={user.id} />,
        pruefung: () => (review
          ? <ReviewScreen key={review.blockId + ":" + review.level} blockId={review.blockId} level={review.level} admin={admin} />
          : <AdminReviews admin={admin} selfId={user.id} />),
        fehler: () => <AdminErrors />,
        ki: () => <KiSeite />,
        kifreitext: () => <KiSeite start="freitext" />,
        kiantworten: () => <KiAntworten onChanged={() => window.dispatchEvent(new Event(REPORTS_CHANGED))} />,
      }}
    />
  );
}
