// Fachunabhängige Verwaltung (Plan einheitliche Anmeldung, Paket 17.1 und 17.4): <PUBLIC_URL>/verwaltung/ im gemeinsamen Container. Das Bundle des
// Wurzel-Fachs lädt diese Seite statt der App, wenn istVerwaltungsAdresse() gilt (Pfad /verwaltung/ und Marke des Verteilers). Neutraler Kopf mit dem
// Merici-Zeichen, Menü aus GET /api/verwaltung/ich, Seiten aus dem Kern mit der globalen Quelle (/api/verwaltung/…). Was nur ein Fach betrifft
// (Meldungen, Rollen), bleibt in der Fach-Verwaltung; der Fach-Teil verlinkt dorthin. Schuleinstellungen für alle Fächer: „Einstellungen“ (Paket 17.3).
import { useEffect, useRef, useState, type ReactNode } from "react";
import { CalendarCog, GraduationCap, KeyRound, LayoutGrid, Link2, PackageCheck, ScrollText, UsersRound } from "lucide-react";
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
import { Offen } from "./Offen";
import { fachZuordnungenQuelle, verwaltungIch, VERWALTUNG_KONTO_QUELLE, VERWALTUNG_UEBERSICHT_QUELLE, VERWALTUNG_UEBERSICHT_QUELLE_ADMIN, VERWALTUNG_VERSION_QUELLE } from "./quelle";
import { RollenSeite } from "./Rollen";
import { MeinZugang } from "./MeinZugang";
import { EinstellungenSeite } from "./Einstellungen";
import { Reiterleiste, sichtbareReiter, type Bereich, type ReiterInfo } from "./Reiterleiste";
import { sichtbareFaecher } from "./rollen-logik";
import "./verwaltung.css";

/** Beschriftungen der Menüeinträge */
export const MENUE_TEXT: Record<VerwaltungsMenue, { label: string; text: string; href: string }> = {
  konten: { label: "Konten", text: "Zuordnung von Personen zwischen den Fächern: Zweifelsfälle, Trennen, Zusammenführen, Sperren", href: verwaltungHref.konten() },
  klassenleitung: { label: "Klassenleitung", text: "Klassenlehrkräfte eintragen, Anträge bestätigen, Rechte für die Übersichten vergeben", href: verwaltungHref.klassenleitung() },
  uebersicht: { label: "Klassen und Kinder", text: "Eine Klasse oder ein Kind über alle Fächer ansehen, Zahlen der ganzen Schule", href: verwaltungHref.uebersicht() },
  fach: { label: "Fach-Verwaltung", text: "Meldungen und Einstellungen der einzelnen Fächer, Rollen der Lehrkräfte je Fach", href: verwaltungHref.faecher() },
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

/** Einträge der Startseite: die Menüeinträge des Servers und das Zugriffsprotokoll (ein Reiter der Konten mit eigener Adresse) */
type Eintrag = VerwaltungsMenue | "zugriffe";

/** Bereiche der Startseite (Reiterleiste.tsx); das Menü im Kopf hat dieselbe Reihenfolge und dieselben Gruppen */
export const VERWALTUNG_BEREICHE: readonly Bereich<Eintrag>[] = [
  { title: "Überblick", tabs: ["uebersicht", "fach"] },
  { title: "Personen", tabs: ["konten", "klassenleitung", "zugriffe"] },
  { title: "Schule", tabs: ["einstellungen", "version"] },
  { title: "Eigener Zugang", tabs: ["mein-zugang"] },
];

/** Die Version steht in den Einstellungen unter „Betrieb“, ein zweiter Eintrag daneben wäre doppelt (die Adresse #/version gilt weiter) */
const imMenue = (m: Eintrag, ich: Pick<VerwaltungIch, "menue">): m is VerwaltungsMenue => m !== "version" && m !== "zugriffe" && ich.menue.includes(m);

/** Menü im Kopf: Gruppen wie auf der Startseite, jede mit ihren erlaubten Einträgen (rein, für Tests) */
export const menueGruppen = (ich: Pick<VerwaltungIch, "menue">): VerwaltungsMenue[][] =>
  VERWALTUNG_BEREICHE.map((b) => b.tabs.filter((m): m is VerwaltungsMenue => imMenue(m, ich))).filter((g) => g.length > 0);

/**
 * Beschreibung auf der Startseite: nennt nur, was die Person unter dem Eintrag auch sieht. Fach-Admins haben unter „Konten“, „Fach-Verwaltung“ und
 * „Einstellungen“ nur den Teil ihrer Fächer; die Zahlen der Schule sehen Klassenlehrkräfte unter „Klassen und Kinder“ nicht.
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
    case "konten": case "zugriffe": return "konten";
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
        type="button" className="vw-kopf-knopf" disabled={busy}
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
  const gruppen = ich ? menueGruppen(ich) : [];
  const markiert = aktiv === "version" ? "einstellungen" : aktiv;
  // Schmal steht das Menü in einer eigenen Zeile und wischt seitlich: den aktiven Eintrag ins Bild holen
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    const n = nav.current;
    const a = n?.querySelector<HTMLElement>("[aria-current]");
    if (n && a && n.scrollWidth > n.clientWidth) n.scrollLeft = a.offsetLeft - n.offsetLeft - 24;
  }, [markiert, gruppen.length]);
  return (
    <header className="vw-kopf">
      <a className="vw-marke" href={verwaltungHref.start()}>
        <MericiMark size={28} />
        <span>Merici Verwaltung</span>
      </a>
      <div className="vw-kopf-rechts">
        <a className="vw-kopf-knopf" href="/">Zur Startseite</a>
        {ich?.angemeldet && <Abmelden />}
      </div>
      {gruppen.length > 0 && (
        <nav ref={nav} className="vw-menue" aria-label="Verwaltung">
          {gruppen.map((g) => (
            <span key={g[0]} className="vw-menue-gruppe">
              {g.map((m) => <a key={m} href={MENUE_TEXT[m].href} aria-current={markiert === m ? "page" : undefined}>{MENUE_TEXT[m].label}</a>)}
            </span>
          ))}
        </nav>
      )}
    </header>
  );
}

/** Reiter der Fach-Verwaltung, auf die der Fach-Teil verlinkt (Adressen /<fach>/#/lehrkraft/verwaltung/<tab>) */
const BEARBEITEN: { tab: string; label: string; zahl: "meldungen" | "vorschlaege" | "feedback" | "pruefungen"; zahlText: string }[] = [
  { tab: "meldungen", label: "Meldungen zu Aufgaben", zahl: "meldungen", zahlText: "neu" },
  { tab: "vorschlaege", label: "Vorschläge", zahl: "vorschlaege", zahlText: "neu" },
  { tab: "feedback", label: "App-Feedback", zahl: "feedback", zahlText: "neu" },
  { tab: "pruefung", label: "Prüfung", zahl: "pruefungen", zahlText: "mit Problem" },
];
const EINRICHTEN: { tab: string; label: string }[] = [
  { tab: "rollen", label: "Rollen" },
  { tab: "anmeldung", label: "Anmeldung" },
];

/**
 * Kachel eines Fachs im Fach-Teil (exportiert für Tests der Beschriftung): „Zu bearbeiten“ mit den offenen Zahlen und „Einrichten“. Fach-Admins kommen
 * über die Links in die Fach-Verwaltung; Plattform-Admins sehen den Fach-Teil jedes Fachs (Plan 17.1 Nr. 3), ohne Admin-Recht im Fach aber nur die
 * Zahlen, denn die Fach-Verwaltung bliebe für sie leer. `ohneTitel`: Die Seite eines Fachs trägt den Namen schon als Überschrift.
 */
export function FachKachel({ f, plattformAdmin = false, ohneTitel = false }: { f: FachRollen; plattformAdmin?: boolean; ohneTitel?: boolean }) {
  const titel = ohneTitel ? null : <h2>{fachName(f.fach)}</h2>;
  if (f.status !== "ok" || (!f.admin && !(plattformAdmin && f.zahlen))) {
    const grund = f.status !== "ok" ? "Gerade nicht erreichbar. Bitte später erneut versuchen." : f.lehrkraft ? "Sie sind hier Lehrkraft ohne Admin-Recht." : "Kein Zugang in diesem Fach.";
    return <li className="vw-karte vw-kachel vw-kachel--aus">{titel}<p className="muted">{grund}</p></li>;
  }
  const { zahlen } = f;
  const erledigt = !!zahlen && BEARBEITEN.every((l) => zahlen[l.zahl] === 0);
  return (
    <li className="vw-karte vw-kachel">
      {titel}
      <div className="vw-kachel-teile">
        <section aria-label="Zu bearbeiten">
          <h3>Zu bearbeiten</h3>
          {erledigt && <p className="muted">Alles erledigt.</p>}
          {(f.admin || !erledigt) && <ul className="vw-kachel-links">
            {BEARBEITEN.map((l) => {
              const n = zahlen ? zahlen[l.zahl] : 0;
              return (
                <li key={l.tab}>
                  {f.admin ? <a href={fachVerwaltungHref(f.fach, l.tab)}>{l.label}</a> : <span>{l.label}</span>}
                  {n > 0 ? <span className="tabs-count vw-offen-zahl">{n} {l.zahlText}</span> : zahlen && !erledigt ? <span className="muted">nichts offen</span> : null}
                </li>
              );
            })}
          </ul>}
        </section>
        {f.admin && (
          <section aria-label="Einrichten">
            <h3>Einrichten</h3>
            <ul className="vw-kachel-links">{EINRICHTEN.map((l) => <li key={l.tab}><a href={fachVerwaltungHref(f.fach, l.tab)}>{l.label}</a></li>)}</ul>
          </section>
        )}
      </div>
      {f.admin
        ? <p className="vw-kachel-fuss"><a className="button small secondary" href={fachVerwaltungHref(f.fach)}>Verwaltung {fachName(f.fach)} öffnen</a></p>
        : <p className="muted vw-kachel-fuss">Bearbeiten nur mit Admin-Recht in diesem Fach.</p>}
    </li>
  );
}

const KRUME_START = { label: "Verwaltung", href: verwaltungHref.start() };
const KRUME_FACH = { label: MENUE_TEXT.fach.label, href: MENUE_TEXT.fach.href };

function FachTeil({ ich, fach }: { ich: VerwaltungIch; fach?: string }) {
  const alle = sichtbareFaecher(ich);
  const liste = fach ? alle.filter((f) => f.fach === fach) : alle;
  return (
    <main className="page teacher-page admin-page">
      <PageHead
        title={fach ? fachName(fach) : MENUE_TEXT.fach.label}
        crumbs={fach ? [KRUME_START, KRUME_FACH] : [KRUME_START]}
        actions={<a className="button small secondary" href={verwaltungHref.rollen()}>{ich.plattformAdmin ? "Rollen aller Fächer" : "Rollen Ihrer Fächer"}</a>}
      />
      <p className="muted">Was nur ein Fach betrifft, stellen Sie in der Verwaltung des Fachs ein.{ich.plattformAdmin ? "" : " Sie sehen nur Fächer, in denen Sie Admin sind."}</p>
      {liste.length === 0 ? <p className="muted">Kein Fach gefunden.</p> : (
        <ul className={"vw-kacheln" + (fach ? " vw-kacheln--eine" : "")}>
          {liste.map((f) => <FachKachel key={f.fach} f={f} plattformAdmin={ich.plattformAdmin} ohneTitel={!!fach} />)}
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

function seite(m: Eintrag, ich: VerwaltungIch, ziel: VerwaltungsZiel): ReactNode {
  switch (m) {
    case "konten": return ich.plattformAdmin ? <AdminKonten key={ziel.art} quelle={VERWALTUNG_KONTO_QUELLE} start={ziel.art === "zugriffe" ? "protokoll" : undefined} /> : <KontenDerFaecher ich={ich} />;
    case "klassenleitung": return <AdminKlassenleitung quelle={VERWALTUNG_KONTO_QUELLE} teil="beides" />;
    case "uebersicht": return <UebersichtSeite teil={ziel.art === "uebersicht" ? ziel.teil : []} quelle={ich.plattformAdmin ? VERWALTUNG_UEBERSICHT_QUELLE_ADMIN : VERWALTUNG_UEBERSICHT_QUELLE} />;
    case "fach":
      return ziel.art === "rollen"
        ? <main className="page teacher-page admin-page page--wide"><PageHead title="Rollen" crumbs={[KRUME_START, KRUME_FACH]} /><RollenSeite /></main>
        : <FachTeil ich={ich} fach={ziel.art === "fach" ? ziel.fach : undefined} />;
    case "einstellungen": return <EinstellungenSeite teil={ziel.art === "einstellungen" ? ziel.teil : undefined} />;
    case "mein-zugang": return <MeinZugang ich={ich} />;
    case "zugriffe": return null; // Reiter der Konten
    case "version": return <AdminVersion quelle={VERWALTUNG_VERSION_QUELLE} />;
  }
}

/** Startseite und Seiten über denselben Baustein wie die Fach-Verwaltung; das Menü im Kopf ersetzt hier die Reiter je Bereich (exportiert für Tests) */
export function Inhalt({ ich, ziel }: { ich: VerwaltungIch; ziel: VerwaltungsZiel }) {
  const menue = menueDesZiels(ziel);
  // Der Antrag allein öffnet die Übersichten nicht und steht nicht im Menü. Wer über die alte Adresse „Alle Fächer“ im Fach kommt, liest hier den Stand.
  if (menue === "uebersicht" && !ich.menue.includes(menue) && ich.antragOffen) {
    return <Hinweis titel="Der Antrag ist eingegangen" text="Sobald er bestätigt ist, steht „Klassen und Kinder“ hier im Menü. Der Stand steht in jedem Fach in „Mein Konto“." />;
  }
  if (menue && !ich.menue.includes(menue)) return <Hinweis titel="Kein Zugriff" text="Für diesen Bereich fehlt Ihnen das Recht." />;
  const reiter = {
    ...Object.fromEntries((Object.keys(MENUE_TEXT) as VerwaltungsMenue[]).map((m) => [m, { label: MENUE_TEXT[m].label, icon: SYMBOL[m], text: menueText(m, ich) }])),
    zugriffe: { label: "Zugriffsprotokoll", icon: <ScrollText size={18} aria-hidden="true" />, text: "Wer welche Klasse oder welches Kind über alle Fächer angesehen hat" },
  } as Record<Eintrag, ReiterInfo>;
  // Auf der Startseite fehlt die Version (sie steht in den Einstellungen unter „Betrieb“); das Protokoll gibt es nur mit den Übersichten
  const erlaubt = (m: Eintrag): boolean => m === "zugriffe" ? ich.plattformAdmin && ich.menue.includes("klassenleitung") : m === "version" ? menue === "version" && ich.menue.includes(m) : ich.menue.includes(m);
  const start = !menue && sichtbareReiter(VERWALTUNG_BEREICHE, erlaubt).length > 1;
  const eigene = sichtbareFaecher(ich).map((f) => fachName(f.fach));
  return (
    <Reiterleiste<Eintrag>
      reiter={reiter}
      bereiche={VERWALTUNG_BEREICHE}
      tab={menue ?? "start"}
      erlaubt={erlaubt}
      href={(m) => (!m ? verwaltungHref.start() : m === "zugriffe" ? verwaltungHref.zugriffe() : MENUE_TEXT[m].href)}
      hinweis={start ? (
        <>
          {!ich.plattformAdmin && eigene.length > 0 && <p className="muted">Sie sehen hier den Teil für {eigene.length === 1 ? `Ihr Fach ${eigene[0]}` : `Ihre Fächer ${eigene.join(", ")}`}.</p>}
          <Offen ich={ich} />
        </>
      ) : undefined}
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
