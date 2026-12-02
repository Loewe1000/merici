// Ein häufiger Fehler zum Aufklappen (Fahne, Stichwort, Unterzeile, Zahl der Schüler:innen; offen der Inhalt).
// Gemeinsame Hülle für Lernstand › Häufige Fehler, die Hausaufgabenseite und die Übungs-Ebene, damit der Eintrag in allen
// Apps gleich aussieht. Inhalt (Regel, Beispiel, Namen, „Gezielt üben …“) bestimmt die aufrufende Stelle.
import type { ReactNode } from "react";
import { ChevronDown, ChevronRight, Flag } from "lucide-react";
import "./error-entry.css";

export const errorKidsWord = (n: number) => (n === 1 ? "1 Schüler:in" : `${n} Schüler:innen`);

export function ErrorEntry({ id, title, sub, count, open, onToggle, children }: { id?: string; title: ReactNode; sub?: ReactNode;
  /** rechts im Kopf, z. B. „2 Schüler:innen · 5-mal“ */ count: ReactNode;
  open: boolean; onToggle: () => void; children: ReactNode }) {
  return (
    <li id={id} className={"lse-item" + (open ? " open" : "")}>
      <button type="button" className="lse-head" aria-expanded={open} onClick={onToggle}>
        <Flag size={15} aria-hidden="true" className="lse-flag" />
        <span className="lse-main">
          <b>{title}</b>
          {sub && <small>{sub}</small>}
        </span>
        <span className="lse-count">{count}</span>
        {open ? <ChevronDown size={18} aria-hidden="true" /> : <ChevronRight size={18} aria-hidden="true" />}
      </button>
      {open && <div className="lse-body">{children}</div>}
    </li>
  );
}
