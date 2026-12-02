// Platzhalter der Klassenseite, solange die Liste der Klassen noch lädt (direkter Aufruf einer Klassenadresse):
// Kopf mit Name und Reitern in grau, darunter der Platzhalter des Reiters (z. B. Überblick). So bleibt die Seite
// nicht leer und nichts rutscht, wenn die Daten kommen.
import type { ReactNode } from "react";
import { Sk } from "./Skeleton";

export function ClassPageSkeleton({ wide, children }: { wide: boolean; /** Platzhalter des Reiters */ children?: ReactNode }) {
  return (
    <main className={"page teacher-page" + (wide ? " page--wide" : "")}>
      <div className="page-top" role="status" aria-label="Wird geladen">
        <header className="page-head">
          <h1 className="page-title"><Sk w={90} h={32} /></h1>
          <p className="page-meta"><Sk w={150} h={16} /></p>
        </header>
        <nav className="tabs class-nav" aria-hidden="true">
          {[96, 84, 98, 76, 58, 118].map((w, i) => <span key={i} style={{ flex: "none", display: "inline-flex", alignItems: "center", minHeight: 48, padding: "0 14px" }}><Sk w={w} h={18} /></span>)}
        </nav>
      </div>
      {children}
    </main>
  );
}
