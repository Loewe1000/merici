// „Mein Zugang“ der Verwaltung an der Wurzel: Rechte über alle Fächer und Rollen je Fach der angemeldeten Person (nur lesend), dazu der MCP-Zugang für alle
// Fächer mit eigenen Schlüsseln (Paket 17.6, McpAccess.tsx mit der Quelle der Verwaltung). Drei gleiche Karten; Rollen als Marken wie unter „Rollen“.
import { Lock } from "lucide-react";
import { fachName } from "../../shared/konto-types";
import { rollenName, type VerwaltungIch } from "../../shared/verwaltung-types";
import { PageHead } from "../layout";
import { McpZugang } from "../McpAccess";
import { verwaltungHref } from "./adressen";
import { VERWALTUNG_MCP_QUELLE } from "./quelle";
import { meineRollen, sichtbareFaecher } from "./rollen-logik";
import "../roles.css";

/** Plattform-Admins sehen Klassen und Zahlen schon wegen dieser Rolle, ein „nein“ bei den einzelnen Rechten wäre irreführend */
const ja = (b: boolean, plattformAdmin = false) => (b ? "ja" : plattformAdmin ? "ja, als Plattform-Admin" : "nein");

export function MeinZugang({ ich }: { ich: VerwaltungIch }) {
  const betrieb = ich.faecher.some((f) => f.status === "ok" && f.admin && f.adminBetrieb);
  // Admins bekommen die Rolle „MCP“ nicht von selbst: der Weg zur Vergabe steht nur ihnen offen
  const admin = sichtbareFaecher(ich).some((f) => f.status === "ok") && (ich.plattformAdmin || ich.faecher.some((f) => f.status === "ok" && f.admin));
  const ohneMcp = ich.faecher.some((f) => f.status === "ok" && f.admin && !!f.rollen && !f.rollen.includes("mcp"));
  return (
    <main className="page teacher-page admin-page vw-mein-zugang">
      <PageHead title="Mein Zugang" crumbs={ich.menue.length > 1 ? [{ label: "Verwaltung", href: verwaltungHref.start() }] : undefined} />
      <p className="muted">Ihre Rollen und Rechte zum Nachlesen und Ihr MCP-Zugang für alle Fächer.</p>
      <section className="section vw-karte" aria-labelledby="mz-alle">
        <h2 id="mz-alle" className="section-title">Über alle Fächer</h2>
        <dl className="vw-rechte">
          <dt>Plattform-Admin</dt><dd>{ja(ich.plattformAdmin)}</dd>
          <dt>Ansicht aller Klassen</dt><dd>{ja(ich.ansichtAdmin, ich.plattformAdmin)}</dd>
          <dt>Zahlen der Schule</dt><dd>{ja(ich.schulzahlen, ich.plattformAdmin)}</dd>
          <dt>Klassenleitung</dt><dd>{ich.klassenleitungen.length === 0 ? "keine" : ich.klassenleitungen.length === 1 ? "1 Klasse" : `${ich.klassenleitungen.length} Klassen`}</dd>
          <dt>Einzelne Kinder</dt><dd>{ich.einzelkinder === 0 ? "keine" : ich.einzelkinder === 1 ? "1 Kind" : `${ich.einzelkinder} Kinder`}</dd>
          {ich.antragOffen && <><dt>Offener Antrag</dt><dd>ja, noch nicht bestätigt. Der Stand steht in jedem Fach in „Mein Konto“.</dd></>}
        </dl>
        {!ich.plattformAdmin ? <p className="muted">Diese Rechte vergibt ein Plattform-Admin.</p>
          : ich.menue.includes("klassenleitung") && <p className="muted">Rechte für andere Personen vergeben Sie unter <a href={verwaltungHref.klassenleitung()}>Klassenleitung</a>.</p>}
      </section>
      <section className="section vw-karte" aria-labelledby="mz-fach">
        <h2 id="mz-fach" className="section-title">Je Fach</h2>
        <table className="vw-tabelle">
          <thead><tr><th scope="col">Fach</th><th scope="col">Rollen</th></tr></thead>
          <tbody>
            {ich.faecher.map((f) => {
              const rollen = meineRollen(f);
              return (
                <tr key={f.fach}>
                  <th scope="row">{fachName(f.fach)}</th>
                  <td>
                    {f.status !== "ok" ? <span className="muted">gerade nicht erreichbar</span>
                      : !f.lehrkraft && !f.admin ? <span className="vw-keine-lehrkraft">keine Lehrkraft</span>
                      : !rollen ? <span className="muted">unbekannt</span>
                      : rollen.length === 0 ? <span className="muted">Lehrkraft ohne besondere Rolle</span>
                      : <span className="vw-marken">{rollen.map((r) => (
                        <span key={r} className={"rl-implicit" + (r === "admin" ? " rl-admin" : "")}>{rollenName(r)}{r === "admin" && f.adminBetrieb && <><Lock size={13} aria-hidden="true" /><span className="visually-hidden"> (durch den Betreiber festgelegt)</span></>}</span>
                      ))}</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {betrieb && <p className="muted"><Lock size={13} className="ka-icon" aria-hidden="true" />Vom Betreiber in der Einstellung des Servers festgelegt.</p>}
        {ohneMcp && <p className="muted">Fach-Admin gilt nicht für MCP, dafür gibt es die eigene Rolle „MCP“.</p>}
        <p className="muted">Rollen in einem Fach vergeben Plattform-Admins und die Admins des Fachs unter „Rollen“.</p>
      </section>
      <div className="vw-karte"><McpZugang quelle={VERWALTUNG_MCP_QUELLE} rollen={admin ? verwaltungHref.rollen() : undefined} /></div>
    </main>
  );
}
