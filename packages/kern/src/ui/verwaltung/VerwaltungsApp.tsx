// Fachunabhängige Verwaltung (Plan einheitliche Anmeldung, Paket 17.1 und 17.4): <PUBLIC_URL>/verwaltung/ im gemeinsamen Container. Das Bundle des
// Wurzel-Fachs lädt diese Seite statt der App, wenn istVerwaltungsAdresse() gilt (Pfad /verwaltung/ und Marke des Verteilers). Neutraler Kopf mit dem
// Merici-Zeichen, Menü aus GET /api/verwaltung/ich, Seiten aus dem Kern mit der globalen Quelle (/api/verwaltung/…). Was nur ein Fach betrifft
// (Meldungen, Rollen), bleibt in der Fach-Verwaltung; der Fach-Teil verlinkt dorthin. Schuleinstellungen für alle Fächer: „Einstellungen“ (Paket 17.3).
import { useEffect, useState } from "react";
import { request } from "../../api-basis";
import { fachName } from "../../shared/konto-types";
import type { FachRollen, VerwaltungIch, VerwaltungsMenue } from "../../shared/verwaltung-types";
import { AdminKlassenleitung } from "../AdminKlassenleitung";
import { AdminKonten } from "../AdminKonten";
import { AdminVersion } from "../AdminVersion";
import { ErrorBox, Loading } from "../common";
import { MericiMark } from "../MericiMark";
import { PageHead } from "../layout";
import { UebersichtSeite } from "../uebersicht/UebersichtSeite";
import { anmeldeHref, fachVerwaltungHref, verwaltungHref, verwaltungsZiel, type VerwaltungsZiel } from "./adressen";
import { verwaltungIch, VERWALTUNG_KONTO_QUELLE, VERWALTUNG_UEBERSICHT_QUELLE, VERWALTUNG_VERSION_QUELLE } from "./quelle";
import { RollenSeite } from "./Rollen";
import { EinstellungenSeite } from "./Einstellungen";
import { meineRollenText } from "./rollen-logik";
import "./verwaltung.css";

/** Beschriftungen der Menüeinträge */
export const MENUE_TEXT: Record<VerwaltungsMenue, { label: string; text: string; href: string }> = {
  konten: { label: "Konten", text: "Zuordnung von Personen zwischen den Fächern: Zweifelsfälle, Trennen, Zusammenführen, Sperren", href: verwaltungHref.konten() },
  klassenleitung: { label: "Klassenleitung", text: "Klassenlehrkräfte eintragen, Anträge bestätigen, Rechte für die Übersichten vergeben", href: verwaltungHref.klassenleitung() },
  uebersicht: { label: "Alle Fächer", text: "Klassen und Kinder über alle Fächer, Zahlen der ganzen Schule", href: verwaltungHref.uebersicht() },
  fach: { label: "Fächer", text: "Rollen je Fach über alle Fächer, Meldungen und Einstellungen der einzelnen Fächer", href: verwaltungHref.faecher() },
  einstellungen: { label: "Einstellungen", text: "Schulname, Ferien, Mitteilungen und E-Mails für alle Fächer, Anmeldung und Version", href: verwaltungHref.einstellungen() },
  "mein-zugang": { label: "Mein Zugang", text: "Ihre Rollen und Rechte in allen Fächern", href: verwaltungHref.meinZugang() },
  version: { label: "Version", text: "Installierte Version, neue Versionen und was sich geändert hat", href: verwaltungHref.version() },
};

/** Welcher Menüeintrag gehört zu einem Ziel? (rein, für Tests) */
export function menueDesZiels(ziel: VerwaltungsZiel): VerwaltungsMenue | null {
  switch (ziel.art) {
    case "konten": return "konten";
    case "klassenleitung": return "klassenleitung";
    case "uebersicht": return "uebersicht";
    case "fach": case "rollen": return "fach";
    case "einstellungen": return "einstellungen";
    case "mein-zugang": return "mein-zugang";
    case "version": return "version";
    default: return null;
  }
}

function useHash(): string {
  const [hash, setHash] = useState(() => location.hash);
  useEffect(() => {
    const neu = () => setHash(location.hash);
    window.addEventListener("hashchange", neu);
    return () => window.removeEventListener("hashchange", neu);
  }, []);
  return hash;
}

/** Abmelden über das Wurzel-Fach (POST /api/logout mit JSON wie auf der Startseite), danach zur Startseite */
function Abmelden() {
  const [busy, setBusy] = useState(false);
  const [fehler, setFehler] = useState(false);
  return (
    <>
      <button
        type="button" className="button secondary vw-abmelden" disabled={busy}
        onClick={() => {
          setBusy(true);
          setFehler(false);
          request<unknown>("POST", "/api/logout", {})
            .then(() => { location.href = "/"; })
            .catch(() => { setBusy(false); setFehler(true); });
        }}
      >Abmelden</button>
      {fehler && <span className="vw-abmelden-fehler" role="alert">Abmelden hat nicht geklappt. Bitte erneut versuchen.</span>}
    </>
  );
}

function Kopf({ ich, aktiv }: { ich: VerwaltungIch | null; aktiv: VerwaltungsMenue | null }) {
  return (
    <header className="vw-kopf">
      <a className="vw-marke" href={verwaltungHref.start()}>
        <MericiMark size={28} />
        <span>Merici Verwaltung</span>
      </a>
      {ich && ich.menue.length > 0 && (
        <nav className="vw-menue" aria-label="Verwaltung">
          {ich.menue.map((m) => (
            <a key={m} href={MENUE_TEXT[m].href} aria-current={aktiv === m ? "page" : undefined}>{MENUE_TEXT[m].label}</a>
          ))}
        </nav>
      )}
      <a className="vw-zurueck" href="/">Zur Startseite</a>
      {ich?.angemeldet && <Abmelden />}
    </header>
  );
}

function Startseite({ ich }: { ich: VerwaltungIch }) {
  return (
    <main className="page teacher-page admin-page">
      <PageHead title="Verwaltung" />
      <ul className="list">
        {ich.menue.map((m) => (
          <li key={m} className="row compact">
            <span className="row-main">
              <a className="row-title row-link" href={MENUE_TEXT[m].href}>{MENUE_TEXT[m].label}</a>
              <span className="row-meta">{MENUE_TEXT[m].text}</span>
            </span>
          </li>
        ))}
      </ul>
    </main>
  );
}

/** Reiter der Fach-Verwaltung, auf die der Fach-Teil verlinkt (Adressen /<fach>/#/lehrkraft/verwaltung/<tab>) */
const FACH_LINKS: { tab: string; label: string; zahl?: "meldungen" | "vorschlaege" | "feedback" | "pruefungen"; zahlText?: string }[] = [
  { tab: "meldungen", label: "Meldungen", zahl: "meldungen" },
  { tab: "vorschlaege", label: "Vorschläge", zahl: "vorschlaege" },
  { tab: "feedback", label: "App-Feedback", zahl: "feedback" },
  { tab: "pruefung", label: "Prüfung", zahl: "pruefungen", zahlText: "offen" },
  { tab: "rollen", label: "Rollen" },
  { tab: "anmeldung", label: "Anmeldung" },
];

/**
 * Kachel eines Fachs im Fach-Teil (exportiert für Tests der Beschriftung). Fach-Admins sehen Zahlen und Links in die Fach-Verwaltung; Plattform-Admins
 * sehen den Fach-Teil jedes Fachs (Plan 17.1 Nr. 3), ohne Admin-Recht im Fach aber nur die Zahlen, denn die Fach-Verwaltung bliebe für sie leer.
 */
export function FachKachel({ f, plattformAdmin = false }: { f: FachRollen; plattformAdmin?: boolean }) {
  const name = fachName(f.fach);
  if (f.status !== "ok") {
    return (
      <li className="vw-kachel vw-kachel--aus">
        <h3>{name}</h3>
        <p className="muted">Gerade nicht erreichbar. Bitte später erneut versuchen.</p>
      </li>
    );
  }
  const links = FACH_LINKS;
  if (!f.admin && plattformAdmin && f.zahlen) {
    const zahlen = f.zahlen;
    return (
      <li className="vw-kachel">
        <h3>{name}</h3>
        <ul className="vw-kachel-links">
          {links.filter((l) => l.zahl).map((l) => (
            <li key={l.tab}>
              <span>{l.label}</span>
              <span className={zahlen[l.zahl!] > 0 ? "tabs-count" : "muted"}>{zahlen[l.zahl!] > 0 ? `${zahlen[l.zahl!]} ${l.zahlText ?? "neu"}` : "nichts offen"}</span>
            </li>
          ))}
        </ul>
        <p className="muted">Bearbeiten nur mit Admin-Recht in diesem Fach.</p>
      </li>
    );
  }
  if (!f.admin) {
    return (
      <li className="vw-kachel vw-kachel--aus">
        <h3>{name}</h3>
        <p className="muted">{f.lehrkraft ? "Sie sind hier Lehrkraft ohne Admin-Recht." : "Kein Zugang in diesem Fach."}</p>
      </li>
    );
  }
  return (
    <li className="vw-kachel">
      <h3><a href={fachVerwaltungHref(f.fach)}>{name}</a></h3>
      <ul className="vw-kachel-links">
        {links.map((l) => {
          const n = l.zahl && f.zahlen ? f.zahlen[l.zahl] : 0;
          return (
            <li key={l.tab}>
              <a href={fachVerwaltungHref(f.fach, l.tab)}>{l.label}</a>
              {n > 0 && <span className="tabs-count">{n} {l.zahlText ?? "neu"}</span>}
            </li>
          );
        })}
      </ul>
    </li>
  );
}

function FachTeil({ ich, fach }: { ich: VerwaltungIch; fach?: string }) {
  const liste = fach ? ich.faecher.filter((f) => f.fach === fach) : ich.faecher;
  const titel = fach ? fachName(fach) : "Fächer";
  return (
    <main className="page teacher-page admin-page">
      <PageHead title={titel} crumbs={fach ? [{ label: "Fächer", href: MENUE_TEXT.fach.href }] : undefined} />
      <p className="muted">Was nur ein Fach betrifft, stellen Sie in der Verwaltung des Fachs ein. Die Zahlen zeigen offene Rückmeldungen und Prüfungen mit offenem Problem.</p>
      {!fach && <p><a className="button small secondary" href={verwaltungHref.rollen()}>Rollen aller Fächer</a></p>}
      {liste.length === 0 ? <p className="muted">Kein Fach gefunden.</p> : (
        <ul className="vw-kacheln">
          {liste.map((f) => <FachKachel key={f.fach} f={f} plattformAdmin={ich.plattformAdmin} />)}
        </ul>
      )}
    </main>
  );
}

const ja = (b: boolean) => (b ? "ja" : "nein");

function MeinZugang({ ich }: { ich: VerwaltungIch }) {
  return (
    <main className="page teacher-page admin-page">
      <PageHead title="Mein Zugang" />
      <p className="muted">Nur zum Lesen. Rollen in einem Fach vergeben Plattform-Admins und die Admins des Fachs unter „Rollen“, Rechte über alle Fächer ein Plattform-Admin.</p>
      <section className="section" aria-label="Rechte über alle Fächer">
        <h2 className="section-title">Über alle Fächer</h2>
        <dl className="vw-rechte">
          <dt>Plattform-Admin</dt><dd>{ja(ich.plattformAdmin)}</dd>
          <dt>Ansicht aller Klassen</dt><dd>{ja(ich.ansichtAdmin)}</dd>
          <dt>Zahlen der Schule</dt><dd>{ja(ich.schulzahlen)}</dd>
          <dt>Klassenleitung</dt><dd>{ich.klassenleitungen.length === 0 ? "keine" : ich.klassenleitungen.length === 1 ? "1 Klasse" : `${ich.klassenleitungen.length} Klassen`}</dd>
          <dt>Einzelne Kinder</dt><dd>{ich.einzelkinder === 0 ? "keine" : ich.einzelkinder === 1 ? "1 Kind" : `${ich.einzelkinder} Kinder`}</dd>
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
    </main>
  );
}

function Hinweis({ titel, text }: { titel: string; text: string }) {
  return (
    <main className="page narrow">
      <PageHead title={titel} />
      <p>{text}</p>
      <p><a className="button primary" href="/">Zur Startseite</a></p>
    </main>
  );
}

/** Ohne Konto-Sitzung: Anmeldung über IServ im Wurzel-Fach, danach zurück in die Verwaltung (Ziel aus einer festen Liste des Servers) */
function Anmelden() {
  return (
    <main className="page narrow">
      <PageHead title="Bitte anmelden" />
      <p>Die Verwaltung ist für Lehrkräfte. Nach der Anmeldung öffnet sie sich wieder hier.</p>
      <p className="vw-anmelden">
        <a className="button primary" href={anmeldeHref()}>Mit IServ anmelden</a>
        <a className="button secondary" href="/">Zur Startseite</a>
      </p>
    </main>
  );
}

function Inhalt({ ich, ziel }: { ich: VerwaltungIch; ziel: VerwaltungsZiel }) {
  const menue = menueDesZiels(ziel);
  if (menue && !ich.menue.includes(menue)) return <Hinweis titel="Kein Zugriff" text="Für diesen Bereich fehlt Ihnen das Recht." />;
  switch (ziel.art) {
    case "konten": return <main className="page teacher-page admin-page page--wide"><PageHead title="Konten" /><AdminKonten quelle={VERWALTUNG_KONTO_QUELLE} /></main>;
    case "klassenleitung":
      return (
        <main className="page teacher-page admin-page page--wide">
          <PageHead title="Klassenleitung" />
          <AdminKlassenleitung quelle={VERWALTUNG_KONTO_QUELLE} teil="beides" />
        </main>
      );
    case "uebersicht": return <UebersichtSeite teil={ziel.teil} quelle={VERWALTUNG_UEBERSICHT_QUELLE} />;
    case "fach": return <FachTeil ich={ich} fach={ziel.fach} />;
    case "rollen": return <main className="page teacher-page admin-page page--wide"><PageHead title="Rollen" crumbs={[{ label: "Fächer", href: MENUE_TEXT.fach.href }]} /><RollenSeite /></main>;
    case "einstellungen": return <main className="page teacher-page admin-page"><PageHead title="Einstellungen" /><EinstellungenSeite /></main>;
    case "mein-zugang": return <MeinZugang ich={ich} />;
    case "version": return <main className="page teacher-page admin-page"><PageHead title="Version" /><AdminVersion quelle={VERWALTUNG_VERSION_QUELLE} /></main>;
    default: return <Startseite ich={ich} />;
  }
}

export default function VerwaltungsApp() {
  const hash = useHash();
  const ziel = verwaltungsZiel(hash);
  const [ich, setIch] = useState<VerwaltungIch | null>(null);
  const [fehler, setFehler] = useState<string | null>(null);
  const [runde, setRunde] = useState(0);
  useEffect(() => {
    let weg = false;
    verwaltungIch().then((d) => { if (!weg) { setIch(d); setFehler(null); } }).catch((e: unknown) => { if (!weg) setFehler(e instanceof Error ? e.message : "Die Verwaltung ist gerade nicht erreichbar."); });
    return () => { weg = true; };
  }, [runde]);
  useEffect(() => { document.title = "Merici Verwaltung"; }, []);

  return (
    <div className="vw">
      <Kopf ich={ich} aktiv={menueDesZiels(ziel)} />
      {fehler ? <main className="page narrow"><ErrorBox message={fehler} onRetry={() => setRunde((n) => n + 1)} /></main>
        : !ich ? <main className="page"><Loading /></main>
        : !ich.angemeldet ? <Anmelden />
        : !ich.lehrkraft ? <Hinweis titel="Nur für Lehrkräfte" text="Die Verwaltung ist für Lehrkräfte gedacht." />
        : <Inhalt ich={ich} ziel={ziel} />}
    </div>
  );
}
