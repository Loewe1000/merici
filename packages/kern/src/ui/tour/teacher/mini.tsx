// Kleine Nachbauten der echten Oberfläche für die Szenen (vereinfacht, gleiche Farben und Formen). Koordinaten im Fenster:
// Kopfzeile 0–34, darunter der Inhalt (Ursprung y = 34 in Bühnenkoordinaten).
import type { CSSProperties, ReactNode } from "react";
import { Check, ChevronRight } from "lucide-react";
import { Abs } from "./stage";

export type NavName = "Übersicht" | "Klassen" | "Aufgaben";
/** Mitten der Bereichs-Links und des Avatars (Bühnenkoordinaten) – für den Zeiger */
export const NAV_POS: Record<NavName, [number, number]> = { "Übersicht": [76, 17], "Klassen": [141, 17], "Aufgaben": [204, 17] };
export const AVATAR_POS: [number, number] = [537, 17];
export const TOP = 34;

const NAV_LEFT: Record<NavName, number> = { "Übersicht": 46, "Klassen": 112, "Aufgaben": 170 };
const NAV_W: Record<NavName, number> = { "Übersicht": 62, "Klassen": 58, "Aufgaben": 66 };

/** Fenster mit Kopfzeile der Lehrkraft */
export function Win({ nav, menu = false, children }: { nav: NavName | null; menu?: boolean; children?: ReactNode }) {
  return (
    <div className="tt-win">
      <div className="tt-bar">
        <span className="tt-logo">M</span>
        {(Object.keys(NAV_LEFT) as NavName[]).map((name) => (
          <span key={name} className={"tt-nav" + (nav === name ? " on" : "")} style={{ left: NAV_LEFT[name], width: NAV_W[name] }}>{name}</span>
        ))}
        <span className={"tt-av" + (menu ? " on" : "")}>FD</span>
      </div>
      {children}
    </div>
  );
}

export function Btn({ x, y, w, h = 24, primary = false, ghost = false, on = false, children, style }: { x: number; y: number; w: number; h?: number; primary?: boolean; ghost?: boolean; on?: boolean; children: ReactNode; style?: CSSProperties }) {
  return <Abs x={x} y={y} w={w} h={h} className={"tt-btn" + (primary ? " primary" : "") + (ghost ? " ghost" : "") + (on ? " on" : "")} style={style}>{children}</Abs>;
}

export function Box({ on = false, size = 14 }: { on?: boolean; size?: number }) {
  return <span className={"tt-box" + (on ? " on" : "")} style={{ width: size, height: size }}>{on && <Check size={size - 4} strokeWidth={3.4} aria-hidden="true" />}</span>;
}

export function Tag({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "free" | "hw" | "kids" | "good" }) {
  return <span className={"tt-tag " + tone}>{children}</span>;
}

/** Fortschrittsbalken (0–1) */
export function Bar({ value, w = 70 }: { value: number; w?: number }) {
  return <span className="tt-meter" style={{ width: w }}><i style={{ width: `${Math.round(value * 100)}%` }} /></span>;
}

/** Text-Zeile (Platzhalter für Textblöcke) */
export function Lines({ n = 2, w = 100 }: { n?: number; w?: number }) {
  return <span className="tt-lines">{Array.from({ length: n }, (_, index) => <i key={index} style={{ width: `${index === n - 1 ? w * 0.6 : w}%` }} />)}</span>;
}

/** Dialog über dem Fenster: abgedunkelter Grund, Titel, Inhalt */
export function Dlg({ x = 70, y = 44, w = 420, h = 258, title, sub, children }: { x?: number; y?: number; w?: number; h?: number; title: string; sub?: string; children?: ReactNode }) {
  return (
    <>
      <Abs x={0} y={TOP} w={560} h={286} className="tt-dim" />
      <Abs x={x} y={y} w={w} h={h} className="tt-dlg">
        <b className="tt-dlg-t">{title}</b>
        {sub && <span className="tt-dlg-s">{sub}</span>}
        {children}
      </Abs>
    </>
  );
}

export function Toast({ x = 150, y = 282, w = 260, children }: { x?: number; y?: number; w?: number; children: ReactNode }) {
  return <Abs x={x} y={y} w={w} h={26} className="tt-toast"><Check size={13} strokeWidth={3} aria-hidden="true" /> {children}</Abs>;
}

export function Crumb({ items, x = 16, y = 44 }: { items: readonly string[]; x?: number; y?: number }) {
  return (
    <Abs x={x} y={y} className="tt-crumb">
      {items.map((item, index) => <span key={item}>{index > 0 && <ChevronRight size={10} aria-hidden="true" />}{item}</span>)}
    </Abs>
  );
}

/** Reiter unter dem Seitentitel; x/Breiten nach Beschriftung */
export function TabsRow({ y, items, current, x = 16 }: { y: number; items: readonly { label: string; w: number }[]; current: number; x?: number }) {
  let left = x;
  return (
    <>
      {items.map((item, index) => {
        const at = left;
        left += item.w + 8;
        return <Abs key={item.label} x={at} y={y} w={item.w} h={24} className={"tt-tab" + (index === current ? " on" : "")}>{item.label}</Abs>;
      })}
      <Abs x={x} y={y + 25} w={528} h={1} className="tt-rule" />
    </>
  );
}

export type Stand = "s" | "w" | "n" | "z";
export const STAND_WORD: Record<Stand, string> = { s: "sicher", w: "auf dem Weg", n: "noch schwierig", z: "noch nicht geübt" };
const STAND_SYM: Record<Stand, string> = { s: "✓", w: "◐", n: "!", z: "○" };
const STAND_COLOR: Record<Stand, string> = { s: "var(--lv-high)", w: "var(--lv-mid)", n: "var(--lv-low)", z: "var(--muted)" };
/** Statuszeichen (✓ ◐ ! ○), optional mit Wort */
export function Sym({ st, word = false }: { st: Stand; word?: boolean }) {
  return <span style={{ color: STAND_COLOR[st], fontWeight: 800, whiteSpace: "nowrap" }}>{STAND_SYM[st]}{word && <span style={{ color: "var(--ink)", fontWeight: 650, marginLeft: 3 }}>{STAND_WORD[st]}</span>}</span>;
}
/** Gestapelter Balken „Kinder je Stand“: sicher, auf dem Weg, noch schwierig, noch nicht geübt (Anteile in Prozent) */
export function Seg4({ v, grown = true, w = 150 }: { v: readonly [number, number, number, number]; grown?: boolean; w?: number }) {
  return (
    <span className="tt-seg3" style={{ width: w }}>
      {(["s", "w", "n", "z"] as const).map((k, i) => <i key={k} className={k} style={{ width: grown ? `${v[i]}%` : 0 }} />)}
    </span>
  );
}
/** Stufenpunkte leicht · mittel · schwer (n gefüllt) */
export function Dots({ n, small = false }: { n: number; small?: boolean }) {
  return <span className={"tt-dots" + (small ? " sm" : "")}>{[0, 1, 2].map((i) => <i key={i} className={i < n ? "on" : ""} />)}</span>;
}
