/**
 * Gemeinsame Palette aller Kurs-Welten. Sie stammt aus Treibgut (ui/treibgut/modelle.ts): warmes Holz, Creme, Rot,
 * Messing, sattes Grün, Türkis. Neue Farben nur hier ergänzen, damit alle Welten zusammengehören.
 */
export const FARBE = {
  // Draußen
  himmel: "#cfeaf0", himmelHoch: "#8fcfe0", gras: "#93c464", grasHell: "#a9d274", grasDunkel: "#7bb053", erde: "#b5895c", erdeDunkel: "#8d6743", sand: "#ecd8a6", sandHell: "#f6e8c4", sandDunkel: "#d9bf86",
  stein: "#b3b7ba", steinHell: "#cfd2d1", steinDunkel: "#8d9397", laub: "#5da35a", laubHell: "#82be5f", laubMitte: "#6cb060", tanne: "#3f8465", tanneHell: "#4a9270", rinde: "#8a5a37",
  wasserTief: "#2b93a8", wasserHell: "#5fc4c8", schaum: "#f4fdff",
  // Holz, Papier, Stoff
  holz: "#c98f55", holzHell: "#e6b97e", holzDunkel: "#97623a", kork: "#d9ab74", papier: "#fff4d6", creme: "#fdf1d8", cremeDunkel: "#f6e2bb", segel: "#fff8ea", weiss: "#ffffff",
  // Akzente
  rot: "#e2573d", rotDunkel: "#b8412c", orange: "#e98a3a", gelb: "#f7bc43", messing: "#e5ab35", bernstein: "#ffa22b", blau: "#3a7bb8", blauDunkel: "#2b5a88", petrol: "#2f8f93", petrolDunkel: "#1f6a70",
  glas: "#4fb37c", glasHell: "#8ddcae", ziegel: "#c4604a", rosa: "#f08aa0", flieder: "#a98bc9",
  // Metall und Dunkles
  metall: "#6c7a86", metallHell: "#a7b4bd", metallDunkel: "#4c5862", dunkel: "#3b3a3a",
  // Schrift auf hellen Schildern
  tinte: "#4a3421", tinteBlau: "#1f3d6b",
  // Rückmeldung in der Welt
  gut: "#3fa45b", gutHell: "#a8e6b0", fehler: "#d8432f",
  // Abend und Nacht
  nacht: "#1d2b4a", abendHimmel: "#33476f", abendRand: "#e9a26b", lampe: "#ffd98a",
} as const;
export type FarbName = keyof typeof FARBE;

/** Dunkles Erscheinungsbild (Einstellung der App oder des Geräts)? Die Welten zeigen dann den Abend. */
export function istDunkel(): boolean {
  if (typeof document === "undefined") return false;
  const wahl = document.documentElement.dataset.theme;
  if (wahl === "dark") return true;
  if (wahl === "light") return false;
  return !!window.matchMedia?.("(prefers-color-scheme: dark)").matches;
}
/** Ruft `f` bei jedem Wechsel zwischen Hell und Dunkel; liefert die Abmeldung. */
export function beiThemaWechsel(f: (dunkel: boolean) => void): () => void {
  let war = istDunkel();
  const pruefe = () => { const ist = istDunkel(); if (ist !== war) f((war = ist)); };
  const liste = window.matchMedia?.("(prefers-color-scheme: dark)");
  liste?.addEventListener?.("change", pruefe);
  const beobachter = new MutationObserver(pruefe);
  beobachter.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => { liste?.removeEventListener?.("change", pruefe); beobachter.disconnect(); };
}
