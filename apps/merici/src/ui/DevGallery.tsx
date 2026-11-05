// Nur Entwicklung (#/dev/galerie): alle Beispiele der neuen Darstellungs-Bausteine auf einer Seite, ohne Spieler –
// zum Durchsehen ohne Anklicken. „Lösungen zeigen“ blendet Lösungswege (mit ihren Bildern) ein.
// Darunter die BISHERIGEN Darstellungen aus echten Übungen des Katalogs (bestandSamples.ts), Abschnitte „bestand-…“.
import { useMemo, useState } from "react";
import type { Task } from "../content";
import { CHANCE_TASKS, CONSTR_TASKS, SHARE_TASKS, SKETCH_TASKS, SOLID3_TASKS } from "./DevPreview";
import { bestandSections } from "./bestandSamples";
import { phase2Sections } from "./phase2Samples";
import { TaskBodyView } from "@schule/luecken/src/ui/TaskBody";
import { ToolBadge } from "@schule/luecken/src/ui/ToolBadge";
import "@schule/luecken/src/ui/devgallery.css";

type Card = { key: string; title: string; blockId?: string; task: Task | null; error?: string };
type GallerySection = { id: string; title: string; cards: Card[] };

const fromSamples = (tasks: (Task & { name: string })[]): Card[] => tasks.map((t) => ({ key: t.key, title: t.name.replace(/^[^:]+:\s*/, ""), task: t }));

const NEW_SECTIONS: GallerySection[] = [
  { id: "3d", title: "3D-Körper und Raumgeometrie", cards: fromSamples(SOLID3_TASKS) },
  { id: "sachskizzen", title: "Sachskizzen", cards: fromSamples(SKETCH_TASKS) },
  { id: "anteil", title: "Anteilmodell", cards: fromSamples(SHARE_TASKS) },
  { id: "zufall", title: "Zufall und Verteilungen", cards: fromSamples(CHANCE_TASKS) },
  { id: "konstruktion", title: "Konstruktionen", cards: fromSamples(CONSTR_TASKS) },
];

// ?nur=p2-p4,p2-p3 vor dem # zeigt nur diese Abschnitte (schnellere Bildaufnahmen).
const ONLY = new URLSearchParams(location.search).get("nur")?.split(",") ?? null;

const jump = (id: string) => (e: React.MouseEvent) => { e.preventDefault(); document.getElementById("g-" + id)?.scrollIntoView({ behavior: "smooth" }); };

export function DevGallery() {
  const [solution, setSolution] = useState(false);
  const sections = useMemo<GallerySection[]>(() => [
    ...NEW_SECTIONS,
    ...bestandSections().map((s) => ({ id: s.id, title: s.title, cards: s.cards.map((c) => ({ key: c.key, title: c.name, blockId: c.blockId, task: c.task, error: c.error })) })),
    ...phase2Sections().map((s) => ({ id: s.id, title: s.title, cards: s.cards.map((c) => ({ key: c.key, title: c.name, blockId: c.blockId, task: c.task, error: c.error })) })),
  ].filter((s) => !ONLY || ONLY.includes(s.id)), []);
  return (
    <main className="page dev-gallery">
      <header className="dg-head">
        <h1>Darstellungen</h1>
        <nav className="dg-nav" aria-label="Bausteine">
          <span className="dg-nav-label">Neu:</span>
          {sections.filter((s) => !s.id.startsWith("bestand-") && !s.id.startsWith("p2-")).map((s) => <a key={s.id} href={`#/dev/galerie`} onClick={jump(s.id)}>{s.title} <small>{s.cards.length}</small></a>)}
          <label className="dg-sol"><input type="checkbox" checked={solution} onChange={(e) => setSolution(e.target.checked)} /> Lösungen zeigen</label>
          <a href="#/dev">Zur Entwickler-Vorschau</a>
        </nav>
        <nav className="dg-nav" aria-label="Bisherige Darstellungen">
          <span className="dg-nav-label">Bestand:</span>
          {sections.filter((s) => s.id.startsWith("bestand-")).map((s) => <a key={s.id} href={`#/dev/galerie`} onClick={jump(s.id)}>{s.title.replace(/^Bestand:\s*/, "")} <small>{s.cards.length}</small></a>)}
        </nav>
        <nav className="dg-nav" aria-label="Phase 2">
          <span className="dg-nav-label">Phase 2:</span>
          {sections.filter((s) => s.id.startsWith("p2-")).map((s) => <a key={s.id} href={`#/dev/galerie`} onClick={jump(s.id)}>{s.title.replace(/^Phase 2 · /, "")} <small>{s.cards.length}</small></a>)}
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
