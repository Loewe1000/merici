/** Kleine Bilder für Güter, Ausbauten und Wimpel. */
import { Anchor, Clock, Eye, FastForward, Grab, Hammer, KeyRound, Layers2, ListOrdered, Lock, Map as MapIcon, Milk, MoveVertical, Puzzle, Repeat, Sailboat, ScrollText, Ship, ShipWheel, Split, StickyNote, Telescope, UsersRound, Waypoints, type LucideIcon } from "lucide-react";
import { GUT_NAME } from "../../treibgut/baum";
import { GUETER, type Gut, type Lager } from "../../treibgut/welt";

export function GutBild({ gut, size = 24 }: { gut: Gut; size?: number }) {
  const p = {
    holz: <><rect x="3" y="7" width="15" height="10" rx="5" fill="#8a5a37" /><ellipse cx="18" cy="12" rx="3.6" ry="5" fill="#e6b97e" /><ellipse cx="18" cy="12" rx="1.6" ry="2.4" fill="#c98f55" /><path d="M6 10h6M5 14h7" stroke="#6f4528" strokeWidth="1.2" strokeLinecap="round" /></>,
    flasche: <><path d="M10 3h4v4.2c2 1 3 2.6 3 4.8v7a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-7c0-2.2 1-3.8 3-4.8z" fill="#4fb37c" /><rect x="9.6" y="1.6" width="4.8" height="3" rx="1" fill="#c98f55" /><rect x="7" y="12.5" width="10" height="5" fill="#fff4d6" /></>,
    fass: <><path d="M6 4h12c1.6 5 1.6 11 0 16H6C4.4 15 4.4 9 6 4z" fill="#c98f55" /><path d="M5 8h14M5 16h14" stroke="#6c7a86" strokeWidth="2" /><path d="M10 4c-.8 5-.8 11 0 16M14 4c.8 5 .8 11 0 16" stroke="#97623a" fill="none" /></>,
    messing: <><path d="M5 9h11l4 8H3z" fill="#e5ab35" /><path d="M5 9l3-3h9l-1 3z" fill="#ffd77a" /><path d="M16 9l1-3 4 7-1 4z" fill="#b8821f" /></>,
    plan: <><path d="M6 4h12v16H6z" fill="#fff4d6" stroke="#c9b27c" /><path d="M8.5 9h7M8.5 12h7M8.5 15h4" stroke="#3a7bb8" strokeWidth="1.4" /><rect x="4.5" y="3" width="15" height="3" rx="1.5" fill="#e2573d" /></>,
    baugruppe: <><circle cx="12" cy="12" r="7.5" fill="none" stroke="#97623a" strokeWidth="3" /><path d="M12 4v16M4 12h16M6.5 6.5l11 11M17.5 6.5l-11 11" stroke="#c98f55" strokeWidth="1.8" /><circle cx="12" cy="12" r="2.4" fill="#e5ab35" /></>,
    bernstein: <><path d="M12 3l7 6-2 9-6 3-6-5 1-9z" fill="#ffa22b" /><path d="M12 3l-1 8-5-4zM11 11l6 7 2-9z" fill="#ffc46b" opacity=".85" /></>,
  }[gut];
  return <svg className="tg-gut" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">{p}</svg>;
}

/** Güter als Reihe: Bild und Zahl, auf Wunsch mit Soll („12/20“) */
export function Gueter({ gut, soll, size = 22, alle = false }: { gut: Partial<Lager>; soll?: Partial<Lager>; size?: number; alle?: boolean }) {
  const liste = GUETER.filter((g) => (soll ? soll[g] : alle ? g in gut : gut[g]));
  return (
    <span className="tg-gueter">
      {liste.map((g) => (
        <span key={g} className={"tg-gueter__teil" + (soll ? ((gut[g] ?? 0) >= soll[g]! ? " ist-voll" : " ist-offen") : "")} title={GUT_NAME[g]}>
          <GutBild gut={g} size={size} />
          <span><span className="tg-vorlesen">{GUT_NAME[g]}: </span>{gut[g] ?? 0}{soll ? `/${soll[g]}` : ""}</span>
        </span>
      ))}
    </span>
  );
}

const ICONS: Record<string, LucideIcon> = {
  start: Grab, schienen: MoveVertical, kescher: Milk, schleife: Repeat, zaehler: ListOrdered, auge: Eye, weiche: Split, merker: StickyNote, befehle: Puzzle, uhr: Clock, zeitraffer: FastForward, fernrohr: Telescope, haken: Anchor, doppel: Layers2, jolle: Sailboat, steg2: UsersRound, werkbank: KeyRound,
  zettel: ScrollText, tresor: Lock, saege: Hammer, floss: Waypoints, seekarte: MapIcon, kutter: Ship, dreimaster: ShipWheel,
};
export function AusbauBild({ id, size = 24 }: { id: string; size?: number }) {
  const Icon = ICONS[id] ?? Hammer;
  return <Icon size={size} aria-hidden="true" />;
}
export function WimpelBild({ farbe, da }: { farbe: string; da: boolean }) {
  return (
    <svg width="44" height="56" viewBox="0 0 44 56" aria-hidden="true">
      <rect x="6" y="2" width="3" height="52" rx="1.5" fill="var(--muted)" />
      <path d="M9 5h31l-9 10 9 10H9z" fill={da ? farbe : "var(--surface-2)"} stroke={da ? "none" : "var(--line)"} strokeWidth="1.5" strokeDasharray={da ? undefined : "4 3"} />
    </svg>
  );
}
