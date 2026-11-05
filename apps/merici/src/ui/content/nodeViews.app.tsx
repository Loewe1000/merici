// Darstellungen für Inhaltsknoten, die nur dieses Fach kennt (ContentView.tsx fragt hier nach, bevor es „unbekannte Darstellung“ zeigt).
// Mathe hat keine: alle Knoten stehen in ContentView.
import type { ComponentType } from "react";

export const NODE_VIEWS = new Map<string, ComponentType<{ node: never }>>();
