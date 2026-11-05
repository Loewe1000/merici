// Seite „Touren“ (#/lehrkraft/touren): eine Karte je Tour, kein Handbuch. Start per Knopf; „gesehen“ je Konto.
import { Check, GraduationCap, Play } from "lucide-react";
import type { User } from "@app/src/shared/api-types";
import { PageHead } from "../../layout";
import { openTour } from "./help";
import { useSeen } from "./TeacherTourHost";
import { STUDENT_TOUR_STEPS } from "@app/src/ui/tour/Tour";
import { BASIS_ID, TOURS } from "@app/src/ui/tour/teacher/tours";

export function ToursPage({ user }: { user: User }) {
  const seen = useSeen(user);
  const tours = TOURS.filter((tour) => (!tour.mcpOnly || user.mcp || user.isAdmin) && (!tour.adminOnly || user.isAdmin));
  return (
    <main className="page teacher-page">
      <PageHead title="Touren" meta="Kurze, geführte Anleitungen mit Beispielbildern. Die Touren legen nichts an und verteilen nichts." />
      <div className="tours-grid">
        {tours.map((tour) => (
          <section key={tour.id} className={"tour-card" + (tour.id === BASIS_ID ? " main" : "")} aria-labelledby={`tour-${tour.id}`}>
            <div className="tour-card-head">
              <span className="tour-ic" aria-hidden="true">{tour.icon}</span>
              <h2 id={`tour-${tour.id}`}>{tour.title}</h2>
            </div>
            <p>{tour.blurb}</p>
            <div className="tour-card-foot">
              <span className="muted small-print">{tour.steps.length} Schritte{seen.includes(tour.id) && <> · <Check size={13} aria-hidden="true" style={{ verticalAlign: -2 }} /> gesehen</>}</span>
              <button type="button" className={"button " + (tour.id === BASIS_ID ? "primary" : "secondary") + " small"} onClick={() => openTour(tour.id)}><Play size={16} aria-hidden="true" /> {seen.includes(tour.id) ? "Nochmal" : "Starten"}</button>
            </div>
          </section>
        ))}
        <section className="tour-card" aria-labelledby="tour-schueler">
          <div className="tour-card-head">
            <span className="tour-ic" aria-hidden="true"><GraduationCap size={22} /></span>
            <h2 id="tour-schueler">Was Schüler:innen sehen</h2>
          </div>
          <p>Die Tour, die Schüler:innen beim ersten Anmelden angeboten bekommen, zur Ansicht.</p>
          <div className="tour-card-foot">
            <span className="muted small-print">{STUDENT_TOUR_STEPS} Schritte</span>
            <button type="button" className="button secondary small" onClick={() => openTour("schueler")}><Play size={16} aria-hidden="true" /> Ansehen</button>
          </div>
        </section>
      </div>
    </main>
  );
}
