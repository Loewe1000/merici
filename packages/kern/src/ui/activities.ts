// Aktivitäten-Registry (Oberfläche): weitere Arten zu üben (heute: die Programmierkurse von Merici Informatik) hängen sich hier ein,
// statt dass Kern-Dateien sie kennen. Server-Gegenstück: packages/kern/server/activity-registry.ts. Siehe docs/AKTIVITAETEN.md.
// Die Weiche @app/src/ui/activities.app meldet die Aktivitäten der App an (leer in Merici Mathe und Merici Physik); sie
// importiert registerActivityUi aus ./activity-registry, nicht aus dieser Datei (sonst Kreis-Import beim Laden).
import "@app/src/ui/activities.app";

export { activityPraiseHead, registerActivityUi, type ActivityPraiseReason, type ActivityUi } from "./activity-registry";
