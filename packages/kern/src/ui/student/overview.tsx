// Startseite der Kinder als Überblick und ihre Unterseiten (gemeinsam für alle Apps): Hausaufgaben und „Von deiner
// Lehrkraft“ breit mit Karten nebeneinander, „Frei üben“ und weitere Kacheln klein darunter; die Details stehen auf
// eigenen Seiten (Hausaufgaben, Von deiner Lehrkraft, Frei üben). Die Apps liefern die fertigen Kacheln herein.
import type { ReactNode } from "react";
import { BookOpen, Check, ChevronRight, ListChecks, ListOrdered, Repeat } from "lucide-react";
import { BackLink } from "../layout";

/** „Als Nächstes“: die Hausaufgabe, die jetzt dran ist (Auswahl: als-naechstes.ts); steht als erste, hervorgehobene Karte in der Hausaufgaben-Kachel */
export interface OverviewDue {
  title: string;
  sub?: string;
  /** z. B. „nur für einige Kinder“ */
  tag?: ReactNode;
  /** Ziel der Zeile (Unterseite „Hausaufgaben“) */
  href: string;
  action: { href: string; label: string; onClick?: () => void };
  /** Termin (ISO) für das Kalenderblatt */
  dueIso?: string | null;
}

/** Eintrag einer Kachel (Karte bzw. Zeile) */
export interface OverviewTileItem {
  key: string;
  title: ReactNode;
  sub?: ReactNode;
  href: string;
  /** Termin (ISO) und als Text („bis So 27.12.“) */
  due?: string | null;
  dueText?: string;
  /** Fortschritt, z. B. 2 von 4 */
  progress?: { done: number; total: number };
  /** Knopfwort: Üben, Weiter, Ansehen */
  action?: string;
  onClick?: () => void;
  kind?: "chapter" | "series" | "started" | "plan";
}

/** Kachel der Startseite: Überschrift mit Symbol, ein paar Einträge, „Alle ansehen“ */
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

const WOCHENTAG = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
/** breite Kacheln mit Karten; die übrigen als schmale Kacheln mit Zeilen */
const BREIT = new Set(["hw", "practice"]);
/** Zeile unter der Überschrift: was Pflicht ist und was freiwillig */
const UNTERZEILE: Record<string, string> = { hw: "Bis zum Termin erledigen", practice: "Freiwillig zum Üben" };

function tageBis(iso: string): number {
  const heute = new Date();
  heute.setHours(12, 0, 0, 0);
  const tag = new Date(iso.slice(0, 10) + "T12:00:00");
  return Math.round((tag.getTime() - heute.getTime()) / 86400000);
}

/** Kalenderblatt und Terminzeile: „noch 4 Tage“, „morgen fällig“, „überfällig seit Di“ */
function termin(iso: string): { wt: string; tag: string; mon: string; nah: boolean; vorbei: boolean; text: string } {
  const d = new Date(iso.slice(0, 10) + "T12:00:00");
  const n = tageBis(iso);
  const wt = WOCHENTAG[d.getDay()];
  return {
    wt, tag: String(d.getDate()), mon: d.toLocaleDateString("de-DE", { month: "short" }).replace(".", ""), nah: n <= 1, vorbei: n < 0,
    text: n < 0 ? `überfällig seit ${wt}` : n === 0 ? "heute fällig" : n === 1 ? "morgen fällig" : `noch ${n} Tage`,
  };
}

/** Untertitel ohne den Termin, der schon auf dem Kalenderblatt steht */
function ohneTermin(item: OverviewTileItem): ReactNode {
  if (typeof item.sub !== "string" || !item.dueText) return item.sub;
  return item.sub.split(" · ").filter((part) => part !== item.dueText).join(" · ") || undefined;
}

function Ring({ done, total, size = 44 }: { done: number; total: number; size?: number }) {
  const r = size / 2 - 3.5, u = 2 * Math.PI * r, anteil = total ? Math.min(1, done / total) : 0;
  return (
    <span className="kt-ring" style={{ width: size, height: size }} aria-hidden="true">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth="4" className="kt-ring-bg" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth="4" className="kt-ring-fg" strokeDasharray={`${u * anteil} ${u}`} strokeLinecap="round" transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </svg>
      <span className="kt-ring-text">{done}/{total}</span>
    </span>
  );
}

function Kalender({ iso, label }: { iso: string; label?: string }) {
  const t = termin(iso);
  return (
    <span className={"kt-cal" + (t.nah ? " nah" : "") + (t.vorbei ? " vorbei" : "")} role="img" aria-label={label}>
      <span className="kt-cal-wt">{t.wt}</span><span className="kt-cal-tag">{t.tag}</span><span className="kt-cal-mon">{t.mon}</span>
    </span>
  );
}

function ArtIcon({ item, fallback }: { item: OverviewTileItem; fallback: ReactNode }) {
  if (!item.kind) return <>{fallback}</>;
  const Icon = item.kind === "chapter" ? BookOpen : item.kind === "series" ? ListOrdered : item.kind === "started" ? Repeat : ListChecks;
  return <Icon size={18} aria-hidden="true" />;
}

function Leer({ tile }: { tile: OverviewTile }) {
  return (
    <div className="kt-empty">
      <span className="kt-empty-ic"><Check size={16} aria-hidden="true" /></span>
      <span>{tile.empty}</span>
      {tile.emptyHrefLabel && <a href={tile.href}>{tile.emptyHrefLabel} <ChevronRight size={14} aria-hidden="true" /></a>}
    </div>
  );
}

/** Die Hausaufgabe aus „Als Nächstes“ als erste Karte der Hausaufgaben-Kachel */
function mitAlsNaechstes(tile: OverviewTile, due: OverviewDue | null | undefined): OverviewTile {
  if (tile.id !== "hw" || !due) return tile;
  const erste: OverviewTileItem = { key: "als-naechstes", title: due.title, sub: due.tag, href: due.action.href, onClick: due.action.onClick, due: due.dueIso ?? null, dueText: due.sub, action: due.action.label };
  return { ...tile, items: [erste, ...tile.items] };
}

/**
 * Startseite als Kacheln: dieselben Daten wie auf den Unterseiten. Hausaufgaben und „Von deiner Lehrkraft“ breit mit bis zu
 * drei Karten (Kalenderblatt bzw. Fortschrittsring, eigener Knopf), die übrigen schmal mit Zeilen. Nur EIN Knopf ist kräftig:
 * der der ersten Hausaufgabe, ohne Hausaufgabe der des ersten Eintrags von der Lehrkraft.
 */
export function StudentTiles({ header, error, due, tiles, children }: {
  header: ReactNode;
  error?: ReactNode;
  due?: OverviewDue | null;
  tiles: OverviewTile[];
  children?: ReactNode;
}) {
  const hwOffen = !!due || tiles.some((tile) => tile.id === "hw" && tile.items.length > 0);
  return (
    <main className="page kid-page sk-reveal">
      {header}
      {error}
      <div className="kt-grid">
        {tiles.map((tile) => <Tile key={tile.id} tile={mitAlsNaechstes(tile, due)} haupt={tile.id === "hw" || (tile.id === "practice" && !hwOffen)} />)}
      </div>
      {children}
    </main>
  );
}

function Tile({ tile, haupt }: { tile: OverviewTile; /** erste Karte mit kräftigem Knopf */ haupt: boolean }) {
  const breit = BREIT.has(tile.id);
  const gezeigt = tile.items.slice(0, breit ? 3 : 2);
  return (
    <article className={"kt-tile kt-tile-" + tile.id + " tone-" + tile.tone + (breit ? " breit" : "") + (tile.items.length === 0 ? " leer" : "")}>
      <div className="kt-head">
        <span className="kt-icon">{tile.icon}</span>
        <span className="kt-head-text">
          <a className="kt-title" href={tile.href}>{tile.title}</a>
          {UNTERZEILE[tile.id] && tile.items.length > 0 && <span className="kt-head-sub">{UNTERZEILE[tile.id]}</span>}
        </span>
        {!!tile.count && (breit || tile.count > gezeigt.length) && (
          <a className="kt-all" href={tile.href}>{tile.count === 1 ? "Ansehen" : <>Alle {tile.count}<span className="kt-all-lang"> ansehen</span></>} <ChevronRight size={15} aria-hidden="true" /></a>
        )}
      </div>
      {tile.items.length === 0 ? <Leer tile={tile} /> : breit ? (
        <div className="kt-cards">
          {gezeigt.map((item, index) => {
            const sub = item.due ? ohneTermin(item) : item.sub;
            // „Ansehen“ (Übersicht eines Plans) heißt für Kinder „Üben“ bzw. „Weiter“
            const wort = item.action === "Ansehen" ? (item.progress && item.progress.done > 0 ? "Weiter" : "Üben") : item.action ?? "Öffnen";
            const t = item.due ? termin(item.due) : null;
            return (
              <a className={"kt-card" + (haupt && index === 0 ? " haupt" : "") + (t?.vorbei ? " vorbei" : "")} href={item.href} onClick={item.onClick} key={item.key}>
                <span className="kt-card-top">
                  {item.due ? <Kalender iso={item.due} label={item.dueText} /> : item.progress ? <Ring done={item.progress.done} total={item.progress.total} /> : <span className="kt-card-ic"><ArtIcon item={item} fallback={tile.icon} /></span>}
                  <span className="kt-card-text">
                    <span className="kt-card-title">{item.title}</span>
                    {t ? <span className={"kt-card-when" + (t.nah ? " nah" : "")}>{t.text}</span> : tile.id === "hw" ? <span className="kt-card-when">ohne Termin</span> : null}
                    {sub && <span className="kt-card-sub">{sub}</span>}
                  </span>
                </span>
                <span className="kt-card-go"><span className="kt-card-go-wort">{wort}</span> <ChevronRight size={16} aria-hidden="true" /></span>
              </a>
            );
          })}
        </div>
      ) : (
        <div className="kt-rows">
          {gezeigt.map((item) => (
            <a className="kt-row" href={item.href} onClick={item.onClick} key={item.key}>
              <span className="kt-row-text"><span className="kt-row-title">{item.title}</span>{item.sub && <span className="kt-row-sub">{item.sub}</span>}</span>
              <ChevronRight size={18} aria-hidden="true" />
            </a>
          ))}
        </div>
      )}
    </article>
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
