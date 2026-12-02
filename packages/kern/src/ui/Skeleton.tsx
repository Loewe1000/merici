// Gemeinsamer Skeleton-Baustein: graue Flächen in Form des Inhalts, damit die Seite beim Laden nicht springt.
// - Sk: eine graue Fläche (Breite/Höhe frei), SkLines: mehrere Textzeilen, SkRow: Rundes Bild + Zeilen, SkPanel: Karte mit echter Überschrift
// - Reveal: sanftes Einblenden (nur Deckkraft, ohne den Inhalt zu verschieben), bei „weniger Bewegung“ ohne Animation
// - useGate: erst alles zusammen zeigen, wenn alle Daten da sind; spätestens nach maxMs (damit ein hängender Abruf nicht blockiert)
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Panel } from "./DashboardPanels";
import "./skeleton.css";

type Size = number | string;
const px = (n: Size | undefined) => (typeof n === "number" ? `${n}px` : n);

/** Eine graue Fläche; aria-hidden, der Vorleser hört nur den umgebenden Lade-Hinweis */
export function Sk({ w = "100%", h = 16, round = false, style }: { w?: Size; h?: Size; round?: boolean; style?: CSSProperties }) {
  return <span className={"sk" + (round ? " round" : "")} aria-hidden="true" style={{ width: px(w), height: px(h), ...style }} />;
}

/** `n` Textzeilen (die letzte kürzer) */
export function SkLines({ n = 3, h = 14, last = "60%" }: { n?: number; h?: Size; last?: Size }) {
  return <span className="sk-lines" aria-hidden="true">{Array.from({ length: n }, (_, i) => <Sk key={i} h={h} w={i === n - 1 && n > 1 ? last : "100%"} />)}</span>;
}

/** Zeile mit rundem Bild links (Ring, Symbol) und zwei Textzeilen */
export function SkRow({ size = 30 }: { size?: number }) {
  return <span className="sk-row" aria-hidden="true"><Sk w={size} h={size} round /><SkLines n={2} h={12} last="45%" /></span>;
}

/** Karte mit der echten Überschrift und grauem Inhalt von fester Höhe `h` bzw. `rows` Zeilen */
export function SkPanel({ title, className = "", rows, h }: { title: string; className?: string; rows?: number; h?: Size }) {
  return (
    <Panel title={title} className={"sk-panel " + className}>
      <div className="sk-body" aria-hidden="true">
        {h !== undefined ? <Sk h={h} /> : Array.from({ length: rows ?? 3 }, (_, i) => <SkRow key={i} />)}
      </div>
    </Panel>
  );
}

/** Blendet den Inhalt beim Erscheinen sanft ein */
export function Reveal({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={"sk-reveal " + className}>{children}</div>;
}

/** true, sobald `ready` wahr ist, spätestens nach `maxMs` (beginnt neu, wenn sich `resetKey` ändert, z. B. andere Klasse) */
export function useGate(ready: boolean, maxMs = 3000, resetKey: unknown = ""): boolean {
  const [late, setLate] = useState(false);
  useEffect(() => { setLate(false); const t = window.setTimeout(() => setLate(true), maxMs); return () => window.clearTimeout(t); }, [maxMs, resetKey]);
  return ready || late;
}

/** Platzhalter für eine Liste (Lernstand: Kapitel, Schüler:innen, Häufige Fehler), sofort sichtbar wie die Startseite */
export function ListSkeleton({ title, rows = 6 }: { title: string; rows?: number }) {
  return <div role="status" aria-label="Wird geladen"><SkPanel title={title} rows={rows} /></div>;
}

/** Platzhalter für den Reiter „Verteilt“: wie die fertige Seite ohne Karte: Gruppen mit Kopf und Zeilen */
export function GroupListSkeleton({ groups = [3, 2] }: { groups?: number[] }) {
  return (
    <div role="status" aria-label="Wird geladen" className="sk-groups">
      {groups.map((n, i) => (
        <div key={i} className="sk-group">
          <Sk w={220} h={20} />
          <div className="sk-group-rows">{Array.from({ length: n }, (_, j) => <span key={j} className="sk-group-row"><SkRow /></span>)}</div>
        </div>
      ))}
    </div>
  );
}
