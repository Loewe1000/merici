// Nur Entwicklung (#/dev/galerie): alle Beispiele der neuen Darstellungs-Bausteine auf einer Seite, ohne Spieler –
// zum Durchsehen ohne Anklicken. „Lösungen zeigen“ blendet Lösungswege (mit ihren Bildern) ein.
import { useMemo, useState } from "react";
import type { Task } from "../content";
import { CHANCE_TASKS, CONSTR_TASKS, FLOW_TASKS, FORMAT11_TASKS, FORMAT_TASKS, PHYSIK_TASKS, SHARE_TASKS, SKETCH_TASKS, SOLID3_TASKS } from "./DevPreview";
import { TaskBodyView } from "@schule/luecken/src/ui/TaskBody";
import { ToolBadge } from "@schule/luecken/src/ui/ToolBadge";
import "@schule/luecken/src/ui/devgallery.css";
import { profil } from "@schule/kern/src/shared/profil";

type Card = { key: string; title: string; blockId?: string; task: Task | null; error?: string };
type GallerySection = { id: string; title: string; cards: Card[] };

const fromSamples = (tasks: (Task & { name: string })[]): Card[] => tasks.map((t) => ({ key: t.key, title: t.name.replace(/^[^:]+:\s*/, ""), task: t }));

const NEW_SECTIONS: GallerySection[] = [
  { id: "energiefluss", title: "Energieflussdiagramme", cards: fromSamples(FLOW_TASKS) },
  { id: "physik", title: `${profil.fach}: Energiekonten, Kästchen, Bewegungsszenen`, cards: fromSamples(PHYSIK_TASKS) },
  { id: "3d", title: "3D-Körper und Raumgeometrie", cards: fromSamples(SOLID3_TASKS) },
  { id: "sachskizzen", title: "Sachskizzen", cards: fromSamples(SKETCH_TASKS) },
  { id: "anteil", title: "Anteilmodell", cards: fromSamples(SHARE_TASKS) },
  { id: "zufall", title: "Zufall und Verteilungen", cards: fromSamples(CHANCE_TASKS) },
  { id: "konstruktion", title: "Konstruktionen", cards: fromSamples(CONSTR_TASKS) },
  { id: "formate", title: "Koordinatensystem, Graphen, Tabellen, Formate", cards: fromSamples(FORMAT_TASKS) },
  { id: "formate11", title: "Diagramme, Statistik, Terme", cards: fromSamples(FORMAT11_TASKS) },
];

// ?nur=3d,formate vor dem # zeigt nur diese Abschnitte (schnellere Bildaufnahmen).
const ONLY = new URLSearchParams(location.search).get("nur")?.split(",") ?? null;

const jump = (id: string) => (e: React.MouseEvent) => { e.preventDefault(); document.getElementById("g-" + id)?.scrollIntoView({ behavior: "smooth" }); };

export function DevGallery() {
  const [solution, setSolution] = useState(false);
  const sections = useMemo<GallerySection[]>(() => [
    ...NEW_SECTIONS,
  ].filter((s) => !ONLY || ONLY.includes(s.id)), []);
  return (
    <main className="page dev-gallery">
      <header className="dg-head">
        <h1>Darstellungen</h1>
        <nav className="dg-nav" aria-label="Bausteine">
          <span className="dg-nav-label">Bausteine:</span>
          {sections.map((s) => <a key={s.id} href={`#/dev/galerie`} onClick={jump(s.id)}>{s.title} <small>{s.cards.length}</small></a>)}
          <label className="dg-sol"><input type="checkbox" checked={solution} onChange={(e) => setSolution(e.target.checked)} /> Lösungen zeigen</label>
          <a href="#/dev">Zur Entwickler-Vorschau</a>
        </nav>
      </header>
      {sections.map((s) => (
        <section key={s.id} id={"g-" + s.id} className="dg-section">
          <h2>{s.title}</h2>
          <div className="dg-grid">
            {s.cards.map((c, index) => (
              <article key={c.key} className="dg-card" data-block={c.blockId}>
                <h3><span>{(s.id.startsWith("bestand-") || s.id.startsWith("p2-")) && <span className="dg-num">{index + 1}</span>}{c.title}</span>{c.task && <ToolBadge blockId={c.task.blockId} level={c.task.level} full />}</h3>
                {c.task ? <TaskBodyView task={c.task} solution={solution} shownOnly /> : <p className="dg-error">Fehler: {c.error}</p>}
              </article>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}
