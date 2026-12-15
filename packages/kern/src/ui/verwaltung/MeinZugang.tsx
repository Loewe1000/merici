// „Mein Zugang“ der Verwaltung an der Wurzel: Rechte über alle Fächer und Rollen je Fach der angemeldeten Person (nur lesend), dazu der MCP-Zugang für alle
// Fächer mit eigenen Schlüsseln (Paket 17.6, McpAccess.tsx mit der Quelle der Verwaltung).
import { fachName } from "../../shared/konto-types";
import type { VerwaltungIch } from "../../shared/verwaltung-types";
import { PageHead } from "../layout";
import { McpZugang } from "../McpAccess";
import { VERWALTUNG_MCP_QUELLE } from "./quelle";
import { meineRollenText } from "./rollen-logik";

const ja = (b: boolean) => (b ? "ja" : "nein");

export function MeinZugang({ ich }: { ich: VerwaltungIch }) {
  return (
    <main className="page teacher-page admin-page">
      <PageHead title="Mein Zugang" />
      <p className="muted">Ihre Rollen und Rechte zum Nachlesen und Ihr MCP-Zugang für alle Fächer. Rollen in einem Fach vergeben Plattform-Admins und die Admins des Fachs unter „Rollen“, Rechte über alle Fächer ein Plattform-Admin.</p>
      <section className="section" aria-label="Rechte über alle Fächer">
        <h2 className="section-title">Über alle Fächer</h2>
        <dl className="vw-rechte">
          <dt>Plattform-Admin</dt><dd>{ja(ich.plattformAdmin)}</dd>
          <dt>Ansicht aller Klassen</dt><dd>{ja(ich.ansichtAdmin)}</dd>
          <dt>Zahlen der Schule</dt><dd>{ja(ich.schulzahlen)}</dd>
          <dt>Klassenleitung</dt><dd>{ich.klassenleitungen.length === 0 ? "keine" : ich.klassenleitungen.length === 1 ? "1 Klasse" : `${ich.klassenleitungen.length} Klassen`}</dd>
          <dt>Einzelne Kinder</dt><dd>{ich.einzelkinder === 0 ? "keine" : ich.einzelkinder === 1 ? "1 Kind" : `${ich.einzelkinder} Kinder`}</dd>
          {ich.antragOffen && <><dt>Offener Antrag</dt><dd>ja, noch nicht bestätigt. Der Stand steht in jedem Fach in „Mein Konto“.</dd></>}
        </dl>
      </section>
      <section className="section" aria-label="Rollen je Fach">
        <h2 className="section-title">Je Fach</h2>
        <table className="vw-tabelle">
          <thead><tr><th scope="col">Fach</th><th scope="col">Lehrkraft</th><th scope="col">Admin</th><th scope="col">Rollen</th></tr></thead>
          <tbody>
            {ich.faecher.map((f) => (
              <tr key={f.fach}>
                <th scope="row">{fachName(f.fach)}</th>
                {f.status === "ok"
                  ? <><td>{ja(f.lehrkraft)}</td><td>{f.admin && f.adminBetrieb ? "ja (Betreibereinstellung)" : ja(f.admin)}</td><td>{meineRollenText(f)}</td></>
                  : <td colSpan={3} className="muted">gerade nicht erreichbar</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <McpZugang quelle={VERWALTUNG_MCP_QUELLE} />
    </main>
  );
}
