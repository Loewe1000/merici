// Fachunabhängige Verwaltung (Plan einheitliche Anmeldung, Paket 17.1 und 17.4): <PUBLIC_URL>/verwaltung/ im gemeinsamen Container. Das Bundle des
// Wurzel-Fachs lädt diese Seite statt der App, wenn istVerwaltungsAdresse() gilt (Pfad /verwaltung/ und Marke des Verteilers). Neutraler Kopf mit dem
// Merici-Zeichen, Menü aus GET /api/verwaltung/ich, Seiten aus dem Kern mit der globalen Quelle (/api/verwaltung/…). Was nur ein Fach betrifft
// (Meldungen, Rollen), bleibt in der Fach-Verwaltung; der Fach-Teil verlinkt dorthin. Schuleinstellungen für alle Fächer: „Einstellungen“ (Paket 17.3).
import { useEffect, useRef, useState, type ReactNode } from "react";
import { CalendarCog, CalendarRange, ChevronDown, ChevronRight, GraduationCap, KeyRound, LayoutGrid, Link2, LogOut, MonitorSmartphone, PackageCheck, ScrollText, ShieldCheck, UsersRound } from "lucide-react";
import { abmeldenUeberall, kontoMeLaden, meLaden, request, setRequestUser } from "../../api-basis";
import { fachName } from "../../shared/konto-types";
import type { FachRollen, VerwaltungIch, VerwaltungsMenue } from "../../shared/verwaltung-types";
import { AdminKlassenleitung } from "../AdminKlassenleitung";
import { AdminKonten, FachBereich, Zugriffsprotokoll } from "../AdminKonten";
import { Aenderungsprotokoll } from "../Aenderungsprotokoll";
import { AdminVersion } from "../AdminVersion";
import { ErrorBox, Loading } from "../common";
import { GeraetHaken, useHaken } from "../GeraetHaken";
import { LeerlaufHinweis } from "../LeerlaufHinweis";
import { durchLeerlauf, geraetWert, rufeAndereTabs, useLeerlauf, vorAbmelden } from "../leerlauf";
import { frageUeberall, iservText } from "../../leerlauf/leerlauf-kern.mjs";
import { MericiMark } from "../MericiMark";
import { MenuItem, PageHead, Pop, Tabs } from "../layout";
import { NUR_KLASSENLEITUNG } from "../uebersicht/Bogen";
import { UebersichtSeite } from "../uebersicht/UebersichtSeite";
import { anmeldeHref, fachVerwaltungHref, verwaltungHref, verwaltungsZiel, type VerwaltungsZiel } from "./adressen";
import { aufzaehlung } from "../../shared/aufzaehlung";
import { AusfallHinweis } from "./Ausfall";
import { Offen } from "./Offen";
import { fachZuordnungenQuelle, verwaltungIch, VERWALTUNG_KONTO_QUELLE, VERWALTUNG_UEBERSICHT_QUELLE, VERWALTUNG_UEBERSICHT_QUELLE_ADMIN, VERWALTUNG_VERSION_QUELLE } from "./quelle";
import { RollenSeite } from "./Rollen";
import { MeinKontoLink, MeinZugang } from "./MeinZugang";
import { EinstellungenSeite } from "./Einstellungen";
import { SchuljahrSeite } from "./Schuljahr";
import { Reiterleiste, sichtbareReiter, type Bereich, type ReiterInfo } from "./Reiterleiste";
import { sichtbareFaecher } from "./rollen-logik";
import "./verwaltung.css";

/** Beschriftungen der Menüeinträge */
export const MENUE_TEXT: Record<VerwaltungsMenue, { label: string; text: string; href: string }> = {
  konten: { label: "Konten", text: "Zuordnung von Personen zwischen den Fächern: Zweifelsfälle, Trennen, Zusammenführen, Sperren", href: verwaltungHref.konten() },
  klassenleitung: { label: "Klassenleitung", text: "Klassenlehrkräfte eintragen, Anträge bestätigen, Rechte für die Übersichten vergeben", href: verwaltungHref.klassenleitung() },
  uebersicht: { label: "Klassen und Kinder", text: "Eine Klasse oder ein Kind über alle Fächer ansehen, Zahlen der ganzen Schule", href: verwaltungHref.uebersicht() },
  fach: { label: "Fach-Verwaltung", text: "Meldungen und Einstellungen der einzelnen Fächer, Rollen der Lehrkräfte je Fach", href: verwaltungHref.faecher() },
  schuljahr: { label: "Schuljahr", text: "Was zum Wechsel des Schuljahres offen ist: Ferien, Klassenleitungen, Rechte und Konten", href: verwaltungHref.schuljahr() },
  einstellungen: { label: "Einstellungen", text: "Schulname, Ferien, Mitteilungen und E-Mails für alle Fächer, Anmeldung und Version", href: verwaltungHref.einstellungen() },
  "mein-zugang": { label: "Mein Zugang", text: "Ihre Rollen und Rechte in allen Fächern", href: verwaltungHref.meinZugang() },
  version: { label: "Version", text: "Installierte Version, neue Versionen und was sich geändert hat", href: verwaltungHref.version() },
};

const SYMBOL: Record<VerwaltungsMenue, ReactNode> = {
  konten: <Link2 size={18} aria-hidden="true" />,
  klassenleitung: <GraduationCap size={18} aria-hidden="true" />,
  uebersicht: <UsersRound size={18} aria-hidden="true" />,
  fach: <LayoutGrid size={18} aria-hidden="true" />,
  schuljahr: <CalendarRange size={18} aria-hidden="true" />,
  einstellungen: <CalendarCog size={18} aria-hidden="true" />,
  "mein-zugang": <KeyRound size={18} aria-hidden="true" />,
  version: <PackageCheck size={18} aria-hidden="true" />,
};

/** Einträge der Startseite und des Menüs: die Menüeinträge des Servers und die Protokolle (eigene Seite) */
export type Eintrag = VerwaltungsMenue | "zugriffe";

const ZUGRIFFE = { label: "Protokolle", text: "Wer Klassen und Kinder über alle Fächer angesehen und wer an Konten und Rechten etwas geändert hat", href: verwaltungHref.zugriffe() };
const eintragInfo = (m: Eintrag) => (m === "zugriffe" ? ZUGRIFFE : MENUE_TEXT[m]);

/** Darf die Person diesen Eintrag öffnen? Die Protokolle gibt es nur für Plattform-Admins und nur mit den Übersichten (rein, für Tests) */
export const eintragErlaubt = (m: Eintrag, ich: Pick<VerwaltungIch, "menue" | "plattformAdmin">): boolean =>
  m === "zugriffe" ? ich.plattformAdmin && ich.menue.includes("klassenleitung") : ich.menue.includes(m);

/** Bereiche der Startseite (Reiterleiste.tsx); das Menü im Kopf hat dieselbe Reihenfolge und dieselben Gruppen */
export const VERWALTUNG_BEREICHE: readonly Bereich<Eintrag>[] = [
  { title: "Überblick", tabs: ["uebersicht", "fach"] },
  { title: "Personen", tabs: ["konten", "klassenleitung", "zugriffe"] },
  { title: "Schule", tabs: ["schuljahr", "einstellungen", "version"] },
  { title: "Eigener Zugang", tabs: ["mein-zugang"] },
];

/** Die Version steht in den Einstellungen unter „Betrieb“, ein zweiter Eintrag daneben wäre doppelt (die Adresse #/version gilt weiter) */
const imMenue = (m: Eintrag, ich: Pick<VerwaltungIch, "menue" | "plattformAdmin">): boolean => m !== "version" && eintragErlaubt(m, ich);

/** Menü im Kopf: Gruppen wie auf der Startseite, jede mit ihren erlaubten Einträgen (rein, für Tests) */
export const menueGruppen = (ich: Pick<VerwaltungIch, "menue" | "plattformAdmin">): Eintrag[][] =>
  VERWALTUNG_BEREICHE.map((b) => b.tabs.filter((m) => imMenue(m, ich))).filter((g) => g.length > 0);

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

/** Satz unter der Überschrift der Startseite: in welcher Rolle die Person hier ist und welchen Teil sie sieht (rein, für Tests) */
export function rollenSatz(ich: Pick<VerwaltungIch, "plattformAdmin" | "ansichtAdmin" | "schulzahlen" | "klassenleitungen" | "faecher">): string {
  if (ich.plattformAdmin) return "Angemeldet als Plattform-Admin. Sie sehen alle Fächer.";
  const eigene = sichtbareFaecher(ich).filter((f) => f.status !== "ok" || f.admin).map((f) => fachName(f.fach));
  const rollen = [
    ...(ich.faecher.some((f) => f.admin) ? ["Fach-Admin"] : []),
    ...(ich.klassenleitungen.length > 0 ? ["Klassenlehrkraft"] : []),
    ...(ich.schulzahlen || ich.ansichtAdmin ? [`Lehrkraft mit Einblick in ${ich.ansichtAdmin ? "alle Klassen" : "die Zahlen der Schule"}`] : []),
  ];
  const teil = rollen[0] === "Fach-Admin" ? ` Sie sehen hier den Teil für ${eigene.length === 1 ? `Ihr Fach ${eigene[0]}` : `Ihre Fächer ${aufzaehlung(eigene)}`}.` : "";
  return `Angemeldet als ${rollen.length > 0 ? aufzaehlung(rollen) : "Lehrkraft"}.${teil}`;
}

/** Welcher Menüeintrag gehört zu einem Ziel? (rein, für Tests) */
export function menueDesZiels(ziel: VerwaltungsZiel): Eintrag | null {
  switch (ziel.art) {
    case "konten": return "konten";
    case "zugriffe": return "zugriffe";
    case "klassenleitung": return "klassenleitung";
    case "uebersicht": return "uebersicht";
    case "fach": case "rollen": return "fach";
    case "schuljahr": return "schuljahr";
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

/** „Abmelden“ immer sichtbar, das seltene „Überall abmelden“ daneben im Menü (wie im Kontomenü der Fächer): So passt der Kopf auch auf dem Tablet in eine Zeile */
function Abmelden({ abmelden }: { abmelden: (ueberall?: boolean) => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [fehler, setFehler] = useState(false);
  // Für den Hinweis am geteilten Gerät; ohne Antwort fehlt er nur
  const [iserv, setIserv] = useState(false);
  useEffect(() => {
    let weg = false;
    kontoMeLaden().then((me) => { if (!weg) setIserv(!!me.iservBleibt); }).catch(() => undefined);
    return () => { weg = true; };
  }, []);
  const los = (ueberall: boolean) => {
    setBusy(true);
    setFehler(false);
    abmelden(ueberall).then(() => setBusy(false), () => { setBusy(false); setFehler(true); });
  };
  return (
    <>
      <button type="button" className="vw-kopf-knopf vw-ab" disabled={busy} title={"In diesem Browser, in allen Fächern." + (iserv ? ` ${iservText(true)}` : "")} onClick={() => los(false)}><LogOut size={16} aria-hidden="true" />Abmelden</button>
      <Pop label="Mehr zum Abmelden" className="vw-mehr" disabled={busy} button={<>Mehr <ChevronDown size={16} aria-hidden="true" /></>}>
        {(close) => (
          <>
            <MenuItem icon={<MonitorSmartphone size={18} />} label="Überall abmelden" danger onClick={() => { close(); void frageUeberall(document, { lehrkraft: true, iserv }).then((ja) => { if (ja) los(true); }); }} />
            <p className="vw-mehr-text muted">In allen Fächern und auf allen Geräten, etwa nach einer vergessenen Abmeldung.</p>
            {iserv && <><hr className="menu-sep" /><p className="vw-mehr-text muted">{iservText(true)}</p></>}
          </>
        )}
      </Pop>
      {fehler && <span className="vw-abmelden-fehler" role="alert">Abmelden hat nicht geklappt. Bitte erneut versuchen.</span>}
    </>
  );
}

function Kopf({ ich, aktiv, abmelden }: { ich: VerwaltungIch | null; aktiv: Eintrag | null; abmelden: (ueberall?: boolean) => Promise<void> }) {
  const gruppen = ich ? menueGruppen(ich) : [];
  const markiert = aktiv === "version" ? "einstellungen" : aktiv;
  // Auf dem Telefon wischt das Menü seitlich: den aktiven Eintrag ins Bild holen. Auf dem Tablet bricht es in zwei Zeilen um, breiter steht alles in einer.
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    const n = nav.current;
    const a = n?.querySelector<HTMLElement>("[aria-current]");
    if (n && a && n.scrollWidth > n.clientWidth) n.scrollLeft = a.offsetLeft - n.offsetLeft - 48;
  }, [markiert, gruppen.length]);
  return (
    <header className="vw-kopf">
      <a className="vw-marke" href={verwaltungHref.start()}>
        <MericiMark size={28} />
        <span>Merici Verwaltung</span>
      </a>
      <div className="vw-kopf-rechts">
        {/* Ohne Sitzung und für Kinder steht der Weg zurück auf der Seite selbst, nicht zweimal */}
        {(!ich || (ich.angemeldet && ich.lehrkraft)) && <a className="vw-kopf-knopf" href="/">Zur Startseite</a>}
        {ich?.angemeldet && <Abmelden abmelden={abmelden} />}
      </div>
      {/* Ein einzelner Eintrag („Mein Zugang“) braucht keine Menüzeile: Die Seite ist schon offen */}
      {gruppen.flat().length > 1 && (
        <nav ref={nav} className="vw-menue" aria-label="Verwaltung">
          {gruppen.map((g) => (
            <span key={g[0]} className="vw-menue-gruppe">
              {g.map((m) => <a key={m} href={eintragInfo(m).href} aria-current={markiert === m ? "page" : undefined}>{eintragInfo(m).label}</a>)}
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

/** Zeile einer Kachel: ganze Zeile als Link mit Zähler und Pfeil, dieselbe Form wie auf der Startseite. Marke nur bei Offenem, sonst ein graues „keine“. */
function KachelZeile({ href, label, zahl, zahlText }: { href: string; label: string; zahl?: number; zahlText?: string }) {
  return (
    <li>
      <a href={href}>
        <span className="vw-kachel-name">{label}</span>
        {zahl === undefined ? null : zahl > 0 ? <span className="tabs-count vw-offen-zahl">{zahl} {zahlText}</span> : <span className="muted">keine</span>}
        <ChevronRight size={18} aria-hidden="true" className="muted" />
      </a>
    </li>
  );
}

/**
 * Kachel eines Fachs im Fach-Teil (exportiert für Tests der Beschriftung): „Zu bearbeiten“ mit den offenen Zahlen und „Einrichten“. Plattform-Admins sehen
 * den Fach-Teil jedes Fachs (Plan 17.1 Nr. 3), ohne Admin-Recht im Fach aber nur eine kurze Kachel mit der Zahl der offenen Punkte, denn die
 * Fach-Verwaltung bliebe für sie leer. `ohneTitel`: Die Seite eines Fachs trägt den Namen schon als Überschrift.
 */
export function FachKachel({ f, plattformAdmin = false, ohneTitel = false }: { f: FachRollen; plattformAdmin?: boolean; ohneTitel?: boolean }) {
  const titel = ohneTitel ? null : <h2>{fachName(f.fach)}</h2>;
  const zahlen = f.status === "ok" ? f.zahlen : undefined;
  if (f.status !== "ok" || !f.admin) {
    const offen = plattformAdmin && zahlen ? BEARBEITEN.reduce((n, l) => n + zahlen[l.zahl], 0) : 0;
    return (
      <li className="vw-karte vw-kachel vw-kachel--aus">
        {titel}
        <p className="muted">{f.status !== "ok" ? "Gerade nicht erreichbar." : "Kein Zugriff, Rolle Fach-Admin nötig."}</p>
        {offen > 0 && <p><span className="tabs-count vw-offen-zahl">{offen} offen</span></p>}
      </li>
    );
  }
  return (
    <li className="vw-karte vw-kachel">
      {titel}
      <div className="vw-kachel-teile">
        <section aria-label="Zu bearbeiten">
          <h3>Zu bearbeiten</h3>
          <ul className="vw-kachel-links">{BEARBEITEN.map((l) => <KachelZeile key={l.tab} href={fachVerwaltungHref(f.fach, l.tab)} label={l.label} zahl={zahlen?.[l.zahl]} zahlText={l.zahlText} />)}</ul>
        </section>
        <section aria-label="Einrichten">
          <h3>Einrichten</h3>
          <ul className="vw-kachel-links">{EINRICHTEN.map((l) => <KachelZeile key={l.tab} href={fachVerwaltungHref(f.fach, l.tab)} label={l.label} />)}</ul>
        </section>
      </div>
      <p className="vw-kachel-fuss"><a className="button small secondary" href={fachVerwaltungHref(f.fach)}>Verwaltung {fachName(f.fach)} öffnen</a></p>
    </li>
  );
}

const KRUME_START = { label: "Verwaltung", href: verwaltungHref.start() };
const KRUME_FACH = { label: MENUE_TEXT.fach.label, href: MENUE_TEXT.fach.href };

function FachTeil({ ich, fach }: { ich: VerwaltungIch; fach?: string }) {
  const alle = sichtbareFaecher(ich);
  const liste = fach ? alle.filter((f) => f.fach === fach) : alle;
  const ausgefallen = liste.filter((f) => f.status !== "ok").map((f) => f.fach);
  return (
    <main className="page teacher-page admin-page">
      <PageHead
        title={fach ? fachName(fach) : MENUE_TEXT.fach.label}
        crumbs={fach ? [KRUME_START, KRUME_FACH] : [KRUME_START]}
        actions={<a className="button small secondary" href={verwaltungHref.rollen()}>{ich.plattformAdmin ? "Rollen aller Fächer" : "Rollen Ihrer Fächer"}</a>}
      />
      <p className="muted">Was nur ein Fach betrifft, stellen Sie in der Verwaltung des Fachs ein.{ich.plattformAdmin ? "" : " Sie sehen nur Fächer, in denen Sie Admin sind."}</p>
      <AusfallHinweis faecher={ausgefallen} folge={() => "Bitte später erneut versuchen."} />
      {liste.length === 0 ? <p className="muted">Kein Fach gefunden.</p> : (
        <ul className={"vw-kacheln" + (fach ? " vw-kacheln--eine" : "")}>
          {liste.map((f) => <FachKachel key={f.fach} f={f} plattformAdmin={ich.plattformAdmin} ohneTitel={!!fach} />)}
        </ul>
      )}
    </main>
  );
}

function Hinweis({ titel, text, zurueck = { href: verwaltungHref.start(), label: "Zur Verwaltung" } }: { titel: string; text: ReactNode; zurueck?: { href: string; label: string } }) {
  return (
    <main className="page vw-mitte-seite">
      <div className="vw-karte vw-mitte">
        <PageHead title={titel} />
        <p>{text}</p>
        <p><a className="vw-textlink" href={zurueck.href}>{zurueck.label}</a></p>
      </div>
    </main>
  );
}
const ZUR_STARTSEITE = { href: "/", label: "Zurück zur Startseite" };

/** Ohne Konto-Sitzung: Anmeldung über IServ im Wurzel-Fach, danach zurück in die Verwaltung (Ziel aus einer festen Liste des Servers) */
function Anmelden() {
  const [bleiben, setBleiben] = useHaken();
  const [abgelaufen, setAbgelaufen] = useState(false);
  useEffect(() => { void durchLeerlauf().then(setAbgelaufen); }, []);
  return (
    <main className="page vw-mitte-seite">
      <div className="vw-karte vw-mitte">
        <PageHead title="Bitte anmelden" />
        {abgelaufen && <LeerlaufHinweis erster="Sie waren länger nicht aktiv und wurden abgemeldet.">Gespeicherte Änderungen sind noch da, offene Eingaben in der Verwaltung nicht.</LeerlaufHinweis>}
        <p>Nur für Lehrkräfte. Die Anmeldung läuft über Ihr IServ‑Konto, danach geht es hier weiter.</p>
        <GeraetHaken an={bleiben} setze={setBleiben} lehrkraft />
        <p><a className="button primary vw-anmelden" href={anmeldeHref(geraetWert(bleiben))}>Mit IServ anmelden</a></p>
        <p><a className="vw-textlink vw-textlink--leise" href={ZUR_STARTSEITE.href}>{ZUR_STARTSEITE.label}</a></p>
      </div>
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

/** „Protokolle“: Zugriffe auf die Übersichten und Änderungen an Konten und Rechten, jeder Reiter mit eigener Adresse */
function Protokolle({ teil }: { teil?: "aenderungen" }) {
  return (
    <div className="ka-seite">
      <Tabs
        label="Protokolle" current={teil ?? "zugriffe"}
        items={[{ id: "zugriffe", label: "Zugriffe", href: verwaltungHref.zugriffe() }, { id: "aenderungen", label: "Änderungen", href: verwaltungHref.aenderungen() }]}
      />
      <p className="muted vw-protokoll-satz">{teil === "aenderungen" ? "Was an Konten, Rechten und Einstellungen geändert wurde, ohne Inhalte und ohne den Unterricht der Lehrkräfte. Nach 180 Tagen gelöscht." : "Wer Ansichten und Bögen geöffnet, exportiert oder gedruckt hat. Nach 180 Tagen gelöscht."}</p>
      {teil === "aenderungen" ? <Aenderungsprotokoll quelle={VERWALTUNG_KONTO_QUELLE} /> : <Zugriffsprotokoll quelle={VERWALTUNG_KONTO_QUELLE} />}
    </div>
  );
}

function seite(m: Eintrag, ich: VerwaltungIch, ziel: VerwaltungsZiel): ReactNode {
  switch (m) {
    case "konten": return ich.plattformAdmin ? <AdminKonten quelle={VERWALTUNG_KONTO_QUELLE} /> : <KontenDerFaecher ich={ich} />;
    case "klassenleitung": return <AdminKlassenleitung quelle={VERWALTUNG_KONTO_QUELLE} teil="beides" />;
    case "uebersicht": return <UebersichtSeite teil={ziel.art === "uebersicht" ? ziel.teil : []} quelle={ich.plattformAdmin ? VERWALTUNG_UEBERSICHT_QUELLE_ADMIN : VERWALTUNG_UEBERSICHT_QUELLE} />;
    case "fach":
      return ziel.art === "rollen"
        ? <main className="page teacher-page admin-page page--wide"><PageHead title="Rollen" crumbs={[KRUME_START, KRUME_FACH]} /><RollenSeite /></main>
        : <FachTeil ich={ich} fach={ziel.art === "fach" ? ziel.fach : undefined} />;
    case "einstellungen": return <EinstellungenSeite teil={ziel.art === "einstellungen" ? ziel.teil : undefined} />;
    case "mein-zugang": return <MeinZugang ich={ich} />;
    case "schuljahr": return <SchuljahrSeite />;
    case "zugriffe": return <Protokolle teil={ziel.art === "zugriffe" ? ziel.teil : undefined} />;
    case "version": return <AdminVersion quelle={VERWALTUNG_VERSION_QUELLE} />;
  }
}

/** Startseite und Seiten über denselben Baustein wie die Fach-Verwaltung; das Menü im Kopf ersetzt hier die Reiter je Bereich (exportiert für Tests) */
export function Inhalt({ ich, ziel }: { ich: VerwaltungIch; ziel: VerwaltungsZiel }) {
  const menue = menueDesZiels(ziel);
  // Der Antrag allein öffnet die Übersichten nicht und steht nicht im Menü. Wer über die alte Adresse „Alle Fächer“ im Fach kommt, liest hier den Stand.
  if (menue === "uebersicht" && !ich.menue.includes(menue) && ich.antragOffen) {
    return <Hinweis titel="Der Antrag ist eingegangen" text={<>Sobald er bestätigt ist, steht „Klassen und Kinder“ hier im Menü. Der Stand steht in jedem Fach in <MeinKontoLink ich={ich} />.</>} />;
  }
  if (menue && !eintragErlaubt(menue, ich)) {
    // Gesprächsbogen und Klassenblatt nennen den Grund, alle anderen Bereiche nur das fehlende Recht
    const blatt = ziel.art === "uebersicht" ? ziel.teil[0] : undefined;
    return <Hinweis titel="Kein Zugriff" text={blatt === "bogen" || blatt === "elternabend" ? `${NUR_KLASSENLEITUNG[blatt]} Sie sind für keine Klasse eingetragen. Wenn Sie die Klassenleitung haben, wenden Sie sich an die Administration.` : "Für diesen Bereich fehlt Ihnen das Recht."} />;
  }
  const reiter = {
    ...Object.fromEntries((Object.keys(MENUE_TEXT) as VerwaltungsMenue[]).map((m) => [m, { label: MENUE_TEXT[m].label, icon: SYMBOL[m], text: menueText(m, ich) }])),
    zugriffe: { label: ZUGRIFFE.label, icon: <ScrollText size={18} aria-hidden="true" />, text: ZUGRIFFE.text },
  } as Record<Eintrag, ReiterInfo>;
  // Auf der Startseite fehlt die Version (sie steht in den Einstellungen unter „Betrieb“)
  const erlaubt = (m: Eintrag): boolean => (m !== "version" || menue === "version") && eintragErlaubt(m, ich);
  const start = !menue && sichtbareReiter(VERWALTUNG_BEREICHE, erlaubt).length > 1;
  return (
    <Reiterleiste<Eintrag>
      reiter={reiter}
      bereiche={VERWALTUNG_BEREICHE}
      tab={menue ?? "start"}
      erlaubt={erlaubt}
      href={(m) => (m ? eintragInfo(m).href : verwaltungHref.start())}
      hinweis={start ? (
        <>
          <p className="muted vw-rolle">{rollenSatz(ich)}</p>
          <Offen ich={ich} />
        </>
      ) : undefined}
      kurz={ich.plattformAdmin}
      ersatz="mein-zugang"
      ohneReiter
      neben={(m) => m === "konten" && ich.plattformAdmin ? <span className="ka-etikett"><ShieldCheck size={14} aria-hidden="true" /> Angemeldet als Plattform-Admin</span> : undefined}
      breit={(m) => m === "konten" || m === "klassenleitung" || m === "zugriffe"}
      eigenerRahmen={(m) => m === "uebersicht" || m === "fach" || m === "mein-zugang"}
      inhalt={(m) => seite(m, ich, ziel)}
    />
  );
}

/** `wechsle`: Seite verlassen (Tests setzen es selbst) */
export default function VerwaltungsApp({ wechsle = (ziel) => location.replace(ziel) }: { wechsle?: (ziel: string) => void }) {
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
  // Person dieses Tabs (Konto im Wurzel-Fach): Jede Anfrage nennt sie, der Server lehnt ab, wenn inzwischen jemand anderes angemeldet ist. Ohne Konto dort
  // läuft der Wächter der Anmeldung trotzdem, nur ohne diese Prüfung.
  const [person, setPerson] = useState<{ id: string; name: string | null; lehrkraft: boolean } | null>(null);
  const angemeldet = ich?.angemeldet === true;
  useEffect(() => {
    if (!angemeldet) return;
    let weg = false;
    meLaden<{ id: string; name: string }>().catch(() => null).then((u) => {
      if (weg) return;
      setRequestUser(u?.id ?? null);
      setPerson({ id: u?.id ?? "konto", name: u?.name ?? null, lehrkraft: ich?.lehrkraft === true });
    });
    return () => { weg = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [angemeldet]);
  // Ende der Anmeldung: erst alles aushängen (auch den Wächter), dann die Seite wechseln. Nach „Abmelden“ zur Startseite, sonst (Inaktivität, anderswo
  // abgemeldet, andere Person) hierher zurück; das erste Ziel gilt, auch wenn ein anderer Tab gleich danach ruft.
  // So fragt keine offene Seite mehr nach ungespeicherten Eingaben (beforeunload) und nichts bleibt im Speicher des Tabs.
  const [beendet, setBeendet] = useState<string | null>(null);
  const verlasse = (wohin: string) => setBeendet((schon) => schon ?? wohin);
  /** über das Wurzel-Fach (POST mit JSON wie auf der Startseite): dieser Browser in allen Fächern oder alle Geräte */
  const abmelden = async (ueberall = false) => {
    // geänderte Gesprächsbögen und andere ungespeicherte Texte: erst nachfragen, danach hängt `verlasse` die Seite ohne Rückfrage aus
    if (!(await vorAbmelden())) return;
    if (ueberall) await abmeldenUeberall(); else await request<unknown>("POST", "/api/logout", {});
    verlasse("/");
    rufeAndereTabs();
  };
  useLeerlauf(beendet ? null : person, { verwaltung: true, abmelden: () => abmelden(), ende: () => verlasse("/verwaltung/") });
  // eslint-disable-next-line react-hooks/exhaustive-deps -- genau einmal je Ziel
  useEffect(() => { if (beendet) wechsle(beendet); }, [beendet]);
  if (beendet) return <div className="vw"><main className="page"><Loading /></main></div>;

  return (
    <div className="vw">
      <Kopf ich={ich} aktiv={menueDesZiels(ziel)} abmelden={abmelden} />
      {fehler ? <main className="page narrow"><ErrorBox message={fehler} onRetry={() => setRunde((n) => n + 1)} /></main>
        : !ich ? <main className="page"><Loading /></main>
        : !ich.angemeldet ? <Anmelden />
        : !ich.lehrkraft ? <Hinweis titel="Nur für Lehrkräfte" text="Die Verwaltung ist für Lehrkräfte gedacht. Bist du Lehrkraft? Melde dich ab und mit deinem Lehrkraft-Konto wieder an." zurueck={ZUR_STARTSEITE} />
        : <Inhalt ich={ich} ziel={ziel} />}
    </div>
  );
}
