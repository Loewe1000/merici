// Reiterleiste der Verwaltung (Paket 17, herausgelöst aus den vier TeacherReports.tsx): Startseite mit Bereichen als Listen, Unterseiten mit den Reitern
// ihres Bereichs. Die Reiterliste (Beschriftung, Symbol, Text je Reiter), die Bereiche, die Rechte und der Inhalt kommen als Parameter: Die Fach-Verwaltung
// jeder App und die fachunabhängige Verwaltung an der Wurzel nutzen denselben Baustein.
import { useEffect, type ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { Loading } from "../common";
import { PageHead, Tabs } from "../layout";
import { inVerwaltung, umleitungsZiel, verwaltungZentral } from "./adressen";

export interface ReiterInfo {
  label: string;
  icon: ReactNode;
  text: string;
  /** kurze Beschriftung im Reiter (schmale Fenster) */
  short?: string;
  /** eigener Link in der Zeile der Startseite (etwa „Alle Fächer“ in die Verwaltung an der Wurzel) */
  link?: { label: string; href: string };
}

export interface Bereich<T extends string> {
  title: string;
  tabs: readonly T[];
}

/** Reiter in der Reihenfolge der Bereiche, gefiltert nach den Rechten (rein, für Startseite und Tests) */
export function sichtbareReiter<T extends string>(bereiche: readonly Bereich<T>[], erlaubt: (t: T) => boolean): T[] {
  return bereiche.flatMap((b) => b.tabs).filter(erlaubt);
}

export interface ReiterleisteProps<T extends string> {
  /** Überschrift der Startseite und erste Brotkrume */
  titel?: string;
  reiter: Record<T, ReiterInfo>;
  bereiche: readonly Bereich<T>[];
  /** gewünschter Reiter oder „start“ */
  tab: T | "start";
  erlaubt: (t: T) => boolean;
  /** Adresse eines Reiters; ohne Angabe die Startseite */
  href: (t?: T) => string;
  /** Zähler am Reiter („3 neu“) */
  zaehler?: Partial<Record<T, number>>;
  /** breite Seite für diese Reiter */
  breit?: (t: T) => boolean;
  hilfe?: (t: T) => { id: string; label: string } | undefined;
  inhalt: (t: T) => ReactNode;
  /** nichts zeigen, solange etwas für die Entscheidung fehlt */
  warten?: boolean;
  /** Reiter, wenn gar nichts erlaubt ist */
  ersatz: T;
  /** Hinweis über der Seite (etwa der Weg zur Verwaltung für alle Fächer) */
  hinweis?: ReactNode;
  /** alte Adresse eines Reiters, die als ein anderer Reiter erscheint (Bereich, Titel, markierter Reiter); der Inhalt bekommt den Reiter der Adresse */
  alias?: (t: T) => T;
  /** Die Seite hat schon ein festes Menü mit allen Reitern (Verwaltung an der Wurzel): Unterseiten ohne Reiter ihres Bereichs, Titel ist der Reiter */
  ohneReiter?: boolean;
  /** Startseite als kurze Reihe von Kacheln ohne Beschreibung (viele Einträge, die schon im festen Menü stehen) */
  kurz?: boolean;
  /** kleine Angabe rechts neben der Überschrift einer Unterseite */
  neben?: (t: T) => ReactNode;
  /** Reiter, deren Inhalt Überschrift und Seitenrahmen selbst mitbringt */
  eigenerRahmen?: (t: T) => boolean;
}

export function Reiterleiste<T extends string>(p: ReiterleisteProps<T>) {
  const titel = p.titel ?? "Verwaltung";
  const own = sichtbareReiter(p.bereiche, p.erlaubt);
  // nur ein Bereich erlaubt → keine Startseite, gleich dorthin
  const shown: T | "start" = p.tab !== "start" && Object.prototype.hasOwnProperty.call(p.reiter, p.tab) && p.erlaubt(p.tab) ? p.tab : own.length > 1 ? "start" : own[0] ?? p.ersatz;
  const crumbs = own.length > 1 ? [{ label: titel, href: p.href() }] : undefined;
  const count: Partial<Record<T, number>> = p.zaehler ?? {};

  if (p.warten) return <main className="page teacher-page admin-page"><Loading /></main>;

  if (shown === "start") {
    return (
      <main className="page teacher-page admin-page">
        <PageHead title={titel} />
        {p.hinweis}
        {p.kurz && (
          <section className="section admin-area" aria-labelledby="vw-bereiche">
            <h2 id="vw-bereiche" className="section-title">Bereiche</h2>
            <ul className="vw-bereiche">
              {own.map((item) => <li key={item}><a href={p.href(item)}>{p.reiter[item].icon}<span>{p.reiter[item].label}</span></a></li>)}
            </ul>
          </section>
        )}
        {!p.kurz && p.bereiche.map((area) => {
          const items = area.tabs.filter(p.erlaubt);
          return items.length > 0 && (
            <section key={area.title} className="section admin-area" aria-label={area.title}>
              <h2 className="section-title">{area.title}</h2>
              <ul className="list">
                {items.map((item) => (
                  <li key={item} className="row compact">
                    <span className="row-icon">{p.reiter[item].icon}</span>
                    <span className="row-main">
                      <a className="row-title row-link" href={p.href(item)}>{p.reiter[item].label}</a>
                      <span className="row-meta">{p.reiter[item].text}</span>
                    </span>
                    <span className="row-status">{p.reiter[item].link && <span className="row-actions"><a href={p.reiter[item].link!.href}>{p.reiter[item].link!.label}</a></span>}{!!count[item] && <span className="tabs-count">{count[item]} neu</span>}</span>
                    <ChevronRight size={18} aria-hidden="true" className="muted" />
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </main>
    );
  }

  if (p.eigenerRahmen?.(shown)) return <>{p.inhalt(shown)}</>;

  const reiter = p.alias?.(shown) ?? shown;
  const area = p.bereiche.find((item) => item.tabs.includes(reiter)) ?? { title: p.reiter[reiter].label, tabs: [reiter] };
  const areaTabs = p.ohneReiter ? [] : area.tabs.filter(p.erlaubt);
  return (
    <main className={"page teacher-page admin-page" + (p.breit?.(shown) ? " page--wide" : "")}>
      <PageHead
        crumbs={crumbs}
        title={areaTabs.length > 1 ? area.title : p.reiter[reiter].label}
        help={p.hilfe?.(shown)}
        actions={p.neben?.(shown)}
        tabs={areaTabs.length > 1 ? (
          <Tabs
            label={area.title}
            current={reiter}
            items={areaTabs.map((item) => ({ id: item, label: p.reiter[item].label, short: p.reiter[item].short, icon: p.reiter[item].icon, href: p.href(item), count: count[item] }))}
          />
        ) : undefined}
      />
      {p.hinweis}
      {p.inhalt(shown)}
    </main>
  );
}

/**
 * Hinweis der Fach-Verwaltung, wenn die Verwaltung an der Wurzel läuft (Konto-Sitzung und KONTO_VERWALTUNG): Was die ganze Schule betrifft, steht dort.
 * Nur für Personen, die dort mehr als „Mein Zugang“ finden (`sichtbar`: Admin des Fachs oder Plattform-Admin). Ohne die beiden Schalter zeigt er nichts.
 */
export function VerwaltungsHinweis({ sichtbar, plattformAdmin = false }: { sichtbar: boolean; plattformAdmin?: boolean }) {
  if (!sichtbar || !verwaltungZentral()) return null;
  return (
    <p className="muted" role="note">
      {plattformAdmin ? "Konten, Rollen, Ferien und Version aller Fächer: " : "Konten, Rollen und Vorgaben der eigenen Fächer: "}
      <a href={inVerwaltung()}>in der Verwaltung</a>.
    </p>
  );
}

/**
 * Alte Adresse des Reiters „Konten“ (#/lehrkraft/verwaltung/konto) mit der Verwaltung an der Wurzel: per location.replace nach /verwaltung/#/konten, für
 * Plattform-Admins wie für Fach-Admins. Der Router leitet diese Adresse nicht selbst um, weil erst der Status der Konten sagt, ob die Person dort
 * angemeldet ist (der Notfallzugang behält den Reiter im Fach).
 */
export function useKontenInVerwaltung(aktiv: boolean) {
  useEffect(() => {
    if (!aktiv) return;
    const ziel = umleitungsZiel(location.hash, { konten: true });
    if (ziel) location.replace(ziel);
  }, [aktiv]);
}
