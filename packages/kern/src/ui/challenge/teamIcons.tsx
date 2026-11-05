// Bilder und Farben für Challenge-Teams: Tier-Schlüssel (TEAM_ANIMALS in src/shared/teamNames.ts) → lucide-Icon,
// Team-Farbe 0 bis 5 → CSS-Variable --team-0 … --team-5 (hell/dunkel, auch am Beamer gut unterscheidbar).
import type { ComponentType, CSSProperties } from "react";
import { Bird, Bug, Cat, Dog, Fish, Rabbit, Rat, Snail, Squirrel, Turtle, Worm } from "lucide-react";

type IconComponent = ComponentType<{ size?: number | string; strokeWidth?: number; "aria-hidden"?: boolean }>;

/** Tier-Schlüssel → Icon (Schlüssel wie in TEAM_ANIMALS; mehrere Schlüssel dürfen dasselbe Bild nutzen) */
export const TEAM_ICON_COMPONENTS: Record<string, IconComponent> = {
  hase: Rabbit, eichhoernchen: Squirrel, schildkroete: Turtle, schnecke: Snail,
  vogel: Bird, spatz: Bird, fisch: Fish, katze: Cat, hund: Dog,
  kaefer: Bug, ratte: Rat, wurm: Worm,
};

export const TEAM_COLOR_COUNT = 6;

const STYLE_ID = "team-colors";
// Okabe-Ito-nahe Farben; dunkel = hellere Töne auf dunklem Grund
const TEAM_COLOR_CSS = `
:root { --team-0: #0072b2; --team-1: #c25b00; --team-2: #00806a; --team-3: #7b3fa0; --team-4: #c2185b; --team-5: #7a6a00; }
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) { --team-0: #56b4e9; --team-1: #ffa040; --team-2: #3ddba6; --team-3: #c79be8; --team-4: #ff7fa8; --team-5: #e8d44d; }
}
:root[data-theme="dark"] { --team-0: #56b4e9; --team-1: #ffa040; --team-2: #3ddba6; --team-3: #c79be8; --team-4: #ff7fa8; --team-5: #e8d44d; }
`;

function ensureColors(): void {
  if (typeof document === "undefined" || document.getElementById(STYLE_ID)) return;
  const el = document.createElement("style");
  el.id = STYLE_ID;
  el.textContent = TEAM_COLOR_CSS;
  document.head.appendChild(el);
}

/** CSS-Wert der Teamfarbe (Index 0 bis 5, darüber hinaus rundum) */
export function teamColor(index: number): string {
  ensureColors();
  const i = ((Math.trunc(index) % TEAM_COLOR_COUNT) + TEAM_COLOR_COUNT) % TEAM_COLOR_COUNT;
  return `var(--team-${i})`;
}

/** Tierbild eines Teams; Farbe über `color` (Teamfarbe-Index), sonst aktuelle Textfarbe */
export function TeamIcon({ icon, size = 24, color }: { icon: string; size?: number; color?: number }) {
  const Icon = TEAM_ICON_COMPONENTS[icon] ?? Bird;
  const style: CSSProperties | undefined = color === undefined ? undefined : { color: teamColor(color) };
  return (
    <span className="team-icon" style={{ display: "inline-flex", ...style }} aria-hidden="true">
      <Icon size={size} strokeWidth={2} aria-hidden />
    </span>
  );
}
