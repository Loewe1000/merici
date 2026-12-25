// Aufbau und Diagramm eines Spiel-Levels: je Person im Browser, dazu als Entwurf für den Server. Reine Logik ohne React.
type Ablage = Pick<Storage, "getItem" | "setItem">;

/** localStorage mit eigenem Namensraum je Person; ohne Speicher (gesperrt, voll) bleibt der Stand bis zum Schließen der Seite */
export function spielAblage(vorsatz: string, holen: () => Ablage = () => localStorage): Ablage {
  const ersatz = new Map<string, string>();
  return {
    getItem: (k) => { if (ersatz.has(k)) return ersatz.get(k)!; try { return holen().getItem(vorsatz + k); } catch { return null; } },
    setItem: (k, v) => { try { holen().setItem(vorsatz + k, v); ersatz.delete(k); } catch { ersatz.set(k, v); } },
  };
}

// Schlüssel des Spiels (spiel/app.js)
const BAU = (id: string) => `em-16-bau-${id}`;
const DIAGRAMM = (id: string) => `em-diagramm-${id}`;

const lies = (ablage: Ablage, k: string): Record<string, unknown> | null => {
  try { const v = JSON.parse(ablage.getItem(k) ?? "null") as unknown; return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null; } catch { return null; }
};
const istBau = (v: unknown): v is { geraete: { fest?: boolean }[] } => {
  const b = v as { geraete?: unknown; kiste?: unknown } | null;
  return !!b && typeof b === "object" && Array.isArray(b.geraete) && Array.isArray(b.kiste) && b.geraete.every((g) => !!g && typeof g === "object");
};

/** Entwurf zum Sichern oder null, solange das Kind noch kein eigenes Teil verbaut hat */
export function spielEntwurf(ablage: Ablage, spielLevel: string): object | null {
  const bau = lies(ablage, BAU(spielLevel));
  if (!istBau(bau) || !bau.geraete.some((g) => !g.fest)) return null;
  return { bau, diagramm: lies(ablage, DIAGRAMM(spielLevel)) };
}

/** Gesicherten Aufbau übernehmen, wenn in diesem Browser noch keiner liegt. Ob er zum Level passt, prüft das Spiel beim Laden */
export function ablageMitEntwurf(ablage: Ablage, spielLevel: string, entwurf: unknown): void {
  const e = entwurf as { bau?: unknown; diagramm?: unknown } | null;
  if (!e || typeof e !== "object" || !istBau(e.bau) || spielEntwurf(ablage, spielLevel)) return;
  ablage.setItem(BAU(spielLevel), JSON.stringify(e.bau));
  if (e.diagramm && typeof e.diagramm === "object") ablage.setItem(DIAGRAMM(spielLevel), JSON.stringify(e.diagramm));
}
