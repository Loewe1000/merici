// Verwaltung (#/lehrkraft/verwaltung, im Avatar-Menü) dieser App: Reiterliste (verwaltungReiter) und die Seiten, die nur hier anders sind. Rechte, Zähler und
// alle gemeinsamen Seiten: packages/kern/src/ui/verwaltung/FachVerwaltung.tsx.
import { lazy, Suspense } from "react";
import type { Level } from "../content";
import type { User } from "../shared/api-types";
import { Loading } from "@schule/kern/src/ui/common";
import { AdminErrors } from "@schule/luecken/src/ui/AdminErrors";
import { AdminReviews } from "@schule/luecken/src/ui/review/AdminReviews";
import { ReviewScreen } from "@schule/luecken/src/ui/review/ReviewScreen";
import { FachVerwaltung } from "@schule/kern/src/ui/verwaltung/FachVerwaltung";
import { RolesPage } from "./Roles";
import { href, type AdminTab } from "./router";
import { REITER, type AdminPageTab } from "./verwaltungReiter";

// Admin-Seite der KI-Einstellungen: eigener Baustein, nicht im Hauptpaket
const AdminAi = lazy(() => import("@schule/luecken/src/ui/workshop/ai/AdminAi").then((module) => ({ default: module.AdminAi })));

// Gemeinsames (Liste, Einträge, Zähler, Beschriftungen, Aufgabenansicht) liegt im Kern (src/ui/reports/). Die bisherigen Namen bleiben von hier aus erreichbar.
export { dateTime, SOURCE_LABEL, STATE_LABEL, who } from "@schule/kern/src/ui/reports/labels";
export { REPORTS_CHANGED, useNewReportCount } from "@schule/kern/src/ui/reports/counts";

export function AdminPage({ user, tab, review = null, invitations = false }: { user: User; tab: AdminTab; review?: { blockId: string; level: Level } | null; invitations?: boolean }) {
  const admin = !!user.isAdmin;
  return (
    <FachVerwaltung<AdminPageTab>
      user={user}
      tab={tab}
      reiter={REITER}
      href={href.teacherAdmin}
      invitations={invitations}
      seiten={{
        rollen: () => <RolesPage selfId={user.id} />,
        pruefung: () => (review
          ? <ReviewScreen key={review.blockId + ":" + review.level} blockId={review.blockId} level={review.level} admin={admin} />
          : <AdminReviews admin={admin} selfId={user.id} />),
        fehler: () => <AdminErrors />,
        ki: () => <Suspense fallback={<Loading />}><AdminAi /></Suspense>,
      }}
    />
  );
}
