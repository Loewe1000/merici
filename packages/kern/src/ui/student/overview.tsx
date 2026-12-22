// Startseite der Kinder als Überblick und ihre Unterseiten (gemeinsam für alle Apps): „Als Nächstes“, je Abschnitt
// höchstens ein paar Zeilen mit „Alle ansehen“, „Frei üben“ als Einstieg; die Details stehen auf eigenen Seiten
// (Hausaufgaben, Von deiner Lehrkraft, Frei üben). Die Apps liefern die fertigen Kacheln und Karten herein.
import type { ReactNode } from "react";
import { Calendar, ChevronRight } from "lucide-react";
import { BackLink } from "../layout";

/** „Als Nächstes“: die Hausaufgabe, die jetzt dran ist (Auswahl: als-naechstes.ts) */
export interface OverviewDue {
  title: string;
  sub?: string;
  /** z. B. „nur für einige Kinder“ */
  tag?: ReactNode;
  /** Ziel der Zeile (Unterseite „Hausaufgaben“) */
  href: string;
  action: { href: string; label: string; onClick?: () => void };
}

/** Eintrag einer Kachel: nur ein paar Titel, kleinere Schrift als in der Liste */
export interface OverviewTileItem {
  key: string;
  title: ReactNode;
  sub?: ReactNode;
  href: string;
}

/** Kachel der Startseite: Überschrift mit Symbol, ein bis zwei Titel darin, „Alle ansehen“ */
export interface OverviewTile {
  id: string;
  title: string;
  icon: ReactNode;
  tone: "green" | "coral";
  /** Ziel der Überschrift */
  href: string;
  count?: number;
  items: OverviewTileItem[];
  /** steht da, wenn es keine Titel gibt */
  empty?: string;
  /** Link unter dem Leertext, z. B. „Erledigte ansehen“ (Hausaufgaben ohne offene Aufgabe) */
  emptyHrefLabel?: string;
}

/**
 * Startseite als Kacheln: dieselben Daten wie auf den Unterseiten, kompakt in farbigen Kacheln.
 * Je Kachel höchstens zwei Titel; die Überschrift führt zur Unterseite, ebenso „Alle ansehen“.
 */
export function StudentTiles({ header, error, due, tiles, children }: {
  header: ReactNode;
  error?: ReactNode;
  due?: OverviewDue | null;
  tiles: OverviewTile[];
  children?: ReactNode;
}) {
  return (
    <main className="page kid-page sk-reveal">
      {header}
      {error}
      {due && (
        <div className="overview-due">
          <Calendar size={20} aria-hidden="true" />
          <a className="overview-due-title" href={due.href}>{due.title}</a>
          <span className="overview-due-sub">{["Als Nächstes", due.sub].filter(Boolean).join(" · ")}</span>
          {due.tag}
          <a className="overview-go" href={due.action.href} onClick={due.action.onClick}>{due.action.label} <ChevronRight size={18} aria-hidden="true" /></a>
        </div>
      )}
      <div className="tile-grid">
        {tiles.map((tile) => (
          <article className={"kid-tile kid-tile-" + tile.id + " tone-" + tile.tone} key={tile.id}>
            <a className="kid-tile-head" href={tile.href}>
              <span className="kid-tile-icon">{tile.icon}</span>
              <span className="kid-tile-title">{tile.title}</span>
              {!!tile.count && <span className="kid-tile-count">{tile.count}</span>}
            </a>
            {tile.items.length === 0
              ? tile.empty && <p className="kid-tile-empty muted">{tile.empty}</p>
              : (
                <ul className="kid-tile-items">
                  {tile.items.slice(0, 2).map((item) => (
                    <li key={item.key}>
                      <a href={item.href}>
                        <span className="kid-tile-item-text">
                          <span className="kid-tile-item-title">{item.title}</span>
                          {item.sub && <span className="kid-tile-item-sub">{item.sub}</span>}
                        </span>
                        <ChevronRight size={16} aria-hidden="true" />
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            {!!tile.count
              ? <a className="kid-tile-all" href={tile.href}>Alle {tile.count} ansehen <ChevronRight size={14} aria-hidden="true" /></a>
              : tile.items.length === 0 && tile.emptyHrefLabel && <a className="kid-tile-all" href={tile.href}>{tile.emptyHrefLabel} <ChevronRight size={14} aria-hidden="true" /></a>}
          </article>
        ))}
      </div>
      {children}
    </main>
  );
}

/** Unterseite der Kinder (Hausaufgaben, Von deiner Lehrkraft, Frei üben): Rückweg zur Startseite, Überschrift, Inhalt */
export function StudentPage({ title, backHref = "#/", backLabel = "Startseite", children }: {
  title: string;
  backHref?: string;
  backLabel?: string;
  children: ReactNode;
}) {
  return (
    <main className="page kid-page">
      <BackLink href={backHref} label={backLabel} />
      <h1 className="hello">{title}</h1>
      {children}
    </main>
  );
}
