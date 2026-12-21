// „Mein Zugang“ der Verwaltung an der Wurzel: Rechte über alle Fächer und Rollen je Fach der angemeldeten Person (nur lesend), dazu der MCP-Zugang für alle
// Fächer mit eigenen Schlüsseln (Paket 17.6, McpAccess.tsx mit der Quelle der Verwaltung). Drei gleiche Karten; Rollen als Marken wie unter „Rollen“.
import { Lock } from "lucide-react";
import { kontoUebersichtAktiv } from "../../api-basis";
import { fachName } from "../../shared/konto-types";
import { rollenName, type VerwaltungIch } from "../../shared/verwaltung-types";
import { PageHead } from "../layout";
import { McpZugang } from "../McpAccess";
import { AusfallHinweis } from "./Ausfall";
import { verwaltungHref } from "./adressen";
import { VERWALTUNG_MCP_QUELLE } from "./quelle";
import { meineRollen, sichtbareFaecher } from "./rollen-logik";
import "../roles.css";

/** „Mein Konto“ eines Fachs, in dem die Person Lehrkraft ist: Dort stehen Antrag und Stand der Klassenleitung (für alle Fächer dieselben). Ohne Fach nur der Name. */
export function MeinKontoLink({ ich }: { ich: Pick<VerwaltungIch, "faecher"> }) {
  const fach = ich.faecher.find((f) => f.status === "ok" && f.lehrkraft)?.fach;
  return fach ? <a href={`/${encodeURIComponent(fach)}/#/konto`}>„Mein Konto“</a> : <>„Mein Konto“</>;
}

const OFFENER_ANTRAG = "Offener Antrag";

/** Nur Rechte, die es gibt (rein, für Tests). Plattform-Admins sehen Klassen und Zahlen schon wegen dieser Rolle, das steht dabei. */
export function eigeneRechte(ich: Pick<VerwaltungIch, "plattformAdmin" | "ansichtAdmin" | "schulzahlen" | "klassenleitungen" | "einzelkinder" | "antragOffen">): [string, string][] {
  const ja = (b: boolean) => (b ? "ja" : "ja, als Plattform-Admin");
  const n = ich.klassenleitungen.length;
  return [
    ...(ich.plattformAdmin ? [["Plattform-Admin", "ja"] as [string, string]] : []),
    ...(ich.ansichtAdmin || ich.plattformAdmin ? [["Ansicht aller Klassen", ja(ich.ansichtAdmin)] as [string, string]] : []),
    ...(ich.schulzahlen || ich.plattformAdmin ? [["Zahlen der Schule", ja(ich.schulzahlen)] as [string, string]] : []),
    ...(n > 0 ? [["Klassenleitung", n === 1 ? "1 Klasse" : `${n} Klassen`] as [string, string]] : []),
    ...(ich.einzelkinder > 0 ? [["Einzelne Kinder", ich.einzelkinder === 1 ? "1 Kind" : `${ich.einzelkinder} Kinder`] as [string, string]] : []),
    ...(ich.antragOffen ? [[OFFENER_ANTRAG, "ja, noch nicht bestätigt."] as [string, string]] : []),
  ];
}

export function MeinZugang({ ich }: { ich: VerwaltungIch }) {
  const betrieb = ich.faecher.some((f) => f.status === "ok" && f.admin && f.adminBetrieb);
  // Admins bekommen die Rolle „MCP“ nicht von selbst: der Weg zur Vergabe steht nur ihnen offen
  const admin = sichtbareFaecher(ich).some((f) => f.status === "ok") && (ich.plattformAdmin || ich.faecher.some((f) => f.status === "ok" && f.admin));
  const ohneMcp = ich.faecher.some((f) => f.status === "ok" && f.admin && !!f.rollen && !f.rollen.includes("mcp"));
  const rechte = eigeneRechte(ich);
  // den Antrag auf Klassenleitung gibt es in „Mein Konto“ nur für Lehrkräfte und nur mit den Übersichten
  const antragMoeglich = kontoUebersichtAktiv() && !ich.plattformAdmin && ich.klassenleitungen.length === 0 && !ich.antragOffen && ich.faecher.some((f) => f.status === "ok" && f.lehrkraft);
  const ausgefallen = ich.faecher.filter((f) => f.status !== "ok").map((f) => f.fach);
  return (
    <main className="page teacher-page admin-page vw-mein-zugang">
      <PageHead title="Mein Zugang" crumbs={ich.menue.length > 1 ? [{ label: "Verwaltung", href: verwaltungHref.start() }] : undefined} />
      <p className="muted">Ihre Rollen und Rechte zum Nachlesen und Ihr MCP-Zugang für alle Fächer.</p>
      <AusfallHinweis faecher={ausgefallen} folge={(n) => `Rollen in ${n} stehen hier erst wieder, wenn die Verbindung klappt.`} />
      <section className="section vw-karte" aria-labelledby="mz-alle">
        <h2 id="mz-alle" className="section-title">Über alle Fächer</h2>
        {rechte.length === 0 ? <p>Keine Sonderrechte.</p> : (
          <dl className="vw-rechte">{rechte.map(([name, wert]) => <div key={name}><dt>{name}</dt><dd>{wert}{name === OFFENER_ANTRAG && <> Der Stand steht in jedem Fach in <MeinKontoLink ich={ich} />.</>}</dd></div>)}</dl>
        )}
        {antragMoeglich && <p>Leiten Sie eine Klasse? Beantragen Sie die Klassenleitung in <MeinKontoLink ich={ich} />.</p>}
        {!ich.plattformAdmin ? <p className="muted">{rechte.length === 0 ? `Brauchen Sie ein ${antragMoeglich ? "anderes " : ""}Recht${antragMoeglich ? "" : ", etwa für eine Klasse über alle Fächer"}? Fragen Sie die Schulleitung oder die Plattform-Admins.` : "Diese Rechte vergibt ein Plattform-Admin."}</p>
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
                    {f.status !== "ok" ? <span className="muted">nicht erreichbar</span>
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
        <p className="muted">{admin ? "Rollen in einem Fach vergeben Plattform-Admins und die Admins des Fachs unter „Rollen“." : "Fehlt Ihnen eine Rolle? Fragen Sie die Admins des Fachs."}</p>
      </section>
      <div className="vw-karte"><McpZugang quelle={VERWALTUNG_MCP_QUELLE} rollen={admin ? verwaltungHref.rollen() : undefined} /></div>
    </main>
  );
}
