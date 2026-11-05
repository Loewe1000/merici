import { Flag } from "lucide-react";

/** Kleiner grauer Knopf unter der Aufgabe („Aufgabe melden“) */
export function ReportButton({ onClick }: { onClick: () => void }) {
  return (
    <div className="report-row">
      <button type="button" className="link-button muted report-button" onClick={onClick} data-keep-enter aria-label="Aufgabe melden" title="Aufgabe melden">
        <Flag size={16} aria-hidden="true" /> <span className="report-label">Aufgabe melden</span>
      </button>
    </div>
  );
}
