// Fachunabhängige Verwaltung (Plan einheitliche Anmeldung, Paket 17.1 und 17.4): <PUBLIC_URL>/verwaltung/ im gemeinsamen Container. Das Bundle des
// Wurzel-Fachs lädt diese Seite statt der App, wenn istVerwaltungsAdresse() gilt (Pfad /verwaltung/ und Marke des Verteilers). Neutraler Kopf mit dem
// Merici-Zeichen, Menü aus GET /api/verwaltung/ich, Seiten aus dem Kern mit der globalen Quelle (/api/verwaltung/…). Was nur ein Fach betrifft
// (Meldungen, Rollen), bleibt in der Fach-Verwaltung; der Fach-Teil verlinkt dorthin. Schuleinstellungen für alle Fächer: „Einstellungen“ (Paket 17.3).
import { useEffect, useState, type ReactNode } from "react";
import { CalendarCog, GraduationCap, KeyRound, LayoutGrid, Link2, PackageCheck, UsersRound } from "lucide-react";
import { request } from "../../api-basis";
import { fachName } from "../../shared/konto-types";
import type { FachRollen, VerwaltungIch, VerwaltungsMenue } from "../../shared/verwaltung-types";
import { AdminKlassenleitung } from "../AdminKlassenleitung";
import { AdminKonten, FachBereich } from "../AdminKonten";
import { AdminVersion } from "../AdminVersion";
import { ErrorBox, Loading } from "../common";
import { MericiMark } from "../MericiMark";
import { PageHead } from "../layout";
import { UebersichtSeite } from "../uebersicht/UebersichtSeite";
import { anmeldeHref, fachVerwaltungHref, verwaltungHref, verwaltungsZiel, type VerwaltungsZiel } from "./adressen";
import { fachZuordnungenQuelle, verwaltungIch, VERWALTUNG_KONTO_QUELLE, VERWALTUNG_UEBERSICHT_QUELLE, VERWALTUNG_VERSION_QUELLE } from "./quelle";
import { RollenSeite } from "./Rollen";
import { MeinZugang } from "./MeinZugang";
import { EinstellungenSeite } from "./Einstellungen";
import { Reiterleiste, type Bereich, type ReiterInfo } from "./Reiterleiste";
import { sichtbareFaecher } from "./rollen-logik";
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

const SYMBOL: Record<VerwaltungsMenue, ReactNode> = {
  konten: <Link2 size={18} aria-hidden="true" />,
  klassenleitung: <GraduationCap size={18} aria-hidden="true" />,
  uebersicht: <UsersRound size={18} aria-hidden="true" />,
  fach: <LayoutGrid size={18} aria-hidden="true" />,
  einstellungen: <CalendarCog size={18} aria-hidden="true" />,
  "mein-zugang": <KeyRound size={18} aria-hidden="true" />,
  version: <PackageCheck size={18} aria-hidden="true" />,
};

/** Bereiche der Startseite (Reiterleiste.tsx) */
export const VERWALTUNG_BEREICHE: readonly Bereich<VerwaltungsMenue>[] = [
  { title: "Überblick", tabs: ["uebersicht", "fach"] },
  { title: "Personen", tabs: ["konten", "klassenleitung"] },
  { title: "Schule", tabs: ["einstellungen", "version"] },
  { title: "Eigener Zugang", tabs: ["mein-zugang"] },
];

/**
 * Beschreibung auf der Startseite: nennt nur, was die Person unter dem Eintrag auch sieht. Fach-Admins haben unter „Konten“, „Fächer“ und
 * „Einstellungen“ nur den Teil ihrer Fächer; die Zahlen der Schule sehen Klassenlehrkräfte unter „Alle Fächer“ nicht.
 */
export function menueText(m: VerwaltungsMenue, ich: Pick<VerwaltungIch, "plattformAdmin" | "ansichtAdmin" | "schulzahlen" | "klassenleitungen" | "einzelkinder">): string {
  if (ich.plattformAdmin) return MENUE_TEXT[m].text;
  switch (m) {
    case "konten": return "Falsch verbundene Personen in Ihren Fächern suchen und trennen";
    case "fach": return "Rollen, Meldungen und Einstellungen Ihrer Fächer";
    case "einstellungen": return "Mitteilungen und E-Mails in Ihren Fächern anders einstellen als in den übrigen";
    case "uebersicht":
      if (ich.ansichtAdmin) return MENUE_TEXT[m].text;
      if (ich.klassenleitungen.length === 0 && ich.einzelkinder === 0) return "Zahlen der ganzen Schule";
      return ich.schulzahlen ? "Ihre Klassen und Kinder über alle Fächer, Zahlen der ganzen Schule" : "Ihre Klassen und Kinder über alle Fächer";
    default: return MENUE_TEXT[m].text;
  }
}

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
  const alle = sichtbareFaecher(ich);
  const liste = fach ? alle.filter((f) => f.fach === fach) : alle;
  const titel = fach ? fachName(fach) : "Fächer";
  return (
    <main className="page teacher-page admin-page">
      <PageHead title={titel} crumbs={fach ? [{ label: "Fächer", href: MENUE_TEXT.fach.href }] : undefined} />
      <p className="muted">Was nur ein Fach betrifft, stellen Sie in der Verwaltung des Fachs ein. Die Zahlen zeigen offene Rückmeldungen und Prüfungen mit offenem Problem.</p>
      {!fach && <p><a className="button small secondary" href={verwaltungHref.rollen()}>{ich.plattformAdmin ? "Rollen aller Fächer" : "Rollen Ihrer Fächer"}</a></p>}
      {liste.length === 0 ? <p className="muted">Kein Fach gefunden.</p> : (
        <ul className="vw-kacheln">
          {liste.map((f) => <FachKachel key={f.fach} f={f} plattformAdmin={ich.plattformAdmin} />)}
        </ul>
      )}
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

/** „Konten“ für Fach-Admins ohne Plattform-Recht: je eigenem Fach die Zuordnungen (dasselbe wie der Reiter „Konten“ im Fach) */
function KontenDerFaecher({ ich }: { ich: VerwaltungIch }) {
  return (
    <div className="ka-seite">
      <p className="muted ka-einleitung">Verbindungen zwischen den Konten einer Person lösen. Ergebnisse und Rechte bleiben je Fach.</p>
      {sichtbareFaecher(ich).map((f) => f.status === "ok"
        ? <KontenEinesFachs key={f.fach} fach={f.fach} />
        : <section key={f.fach} className="section"><h2 className="section-title">{fachName(f.fach)}</h2><p className="muted">Gerade nicht erreichbar. Bitte später erneut versuchen.</p></section>)}
      <p className="muted small-print">Fachübergreifende Funktionen (Zusammenführen, Sperren, Zweifelsfälle) sind Plattform-Admins vorbehalten.</p>
    </div>
  );
}

function KontenEinesFachs({ fach }: { fach: string }) {
  const [api] = useState(() => fachZuordnungenQuelle(fach));
  return <FachBereich fach={fach} api={api} />;
}

function seite(m: VerwaltungsMenue, ich: VerwaltungIch, ziel: VerwaltungsZiel): ReactNode {
  switch (m) {
    case "konten": return ich.plattformAdmin ? <AdminKonten quelle={VERWALTUNG_KONTO_QUELLE} /> : <KontenDerFaecher ich={ich} />;
    case "klassenleitung": return <AdminKlassenleitung quelle={VERWALTUNG_KONTO_QUELLE} teil="beides" />;
    case "uebersicht": return <UebersichtSeite teil={ziel.art === "uebersicht" ? ziel.teil : []} quelle={VERWALTUNG_UEBERSICHT_QUELLE} />;
    case "fach":
      return ziel.art === "rollen"
        ? <main className="page teacher-page admin-page page--wide"><PageHead title="Rollen" crumbs={[{ label: "Fächer", href: MENUE_TEXT.fach.href }]} /><RollenSeite /></main>
        : <FachTeil ich={ich} fach={ziel.art === "fach" ? ziel.fach : undefined} />;
    case "einstellungen": return <EinstellungenSeite />;
    case "mein-zugang": return <MeinZugang ich={ich} />;
    case "version": return <AdminVersion quelle={VERWALTUNG_VERSION_QUELLE} />;
  }
}

/** Startseite und Seiten über denselben Baustein wie die Fach-Verwaltung; das Menü im Kopf ersetzt hier die Reiter je Bereich (exportiert für Tests) */
export function Inhalt({ ich, ziel }: { ich: VerwaltungIch; ziel: VerwaltungsZiel }) {
  const menue = menueDesZiels(ziel);
  // Der Antrag allein öffnet die Übersichten nicht und steht nicht im Menü. Wer über die alte Adresse „Alle Fächer“ im Fach kommt, liest hier den Stand.
  if (menue === "uebersicht" && !ich.menue.includes(menue) && ich.antragOffen) {
    return <Hinweis titel="Der Antrag ist eingegangen" text="Sobald er bestätigt ist, steht „Alle Fächer“ hier im Menü. Der Stand steht in jedem Fach in „Mein Konto“." />;
  }
  if (menue && !ich.menue.includes(menue)) return <Hinweis titel="Kein Zugriff" text="Für diesen Bereich fehlt Ihnen das Recht." />;
  const reiter = Object.fromEntries((Object.keys(MENUE_TEXT) as VerwaltungsMenue[])
    .map((m) => [m, { label: MENUE_TEXT[m].label, icon: SYMBOL[m], text: menueText(m, ich) }])) as Record<VerwaltungsMenue, ReiterInfo>;
  return (
    <Reiterleiste<VerwaltungsMenue>
      reiter={reiter}
      bereiche={VERWALTUNG_BEREICHE}
      tab={menue ?? "start"}
      erlaubt={(m) => ich.menue.includes(m)}
      href={(m) => (m ? MENUE_TEXT[m].href : verwaltungHref.start())}
      ersatz="mein-zugang"
      ohneReiter
      breit={(m) => m === "konten" || m === "klassenleitung"}
      eigenerRahmen={(m) => m === "uebersicht" || m === "fach" || m === "mein-zugang"}
      inhalt={(m) => seite(m, ich, ziel)}
    />
  );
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
