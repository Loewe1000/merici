import type { CSSProperties } from "react";
import { DEFAULT_PALETTE, PIXEL_COLOUR_NAMES, type PixelSetup } from "../../../course/universes/pixel";
import { pixelFill, ruleNote } from "./pixelFarben";

/** Umfang des Zettels für den Bildaufbau: Zeichen des Hinweises oder Zeilen der Farbliste */
export const zettelUmfang = (setup: PixelSetup) =>
  setup.rule === "numbers" ? { zeichen: 0, zeilen: (setup.palette ?? DEFAULT_PALETTE).length - 1 } : { zeichen: ruleNote(setup).length, zeilen: 0 };

/** Zettel im Atelier: was gemalt werden soll oder welche Zahl welche Farbe bedeutet. */
export default function PixelZettel({ setup, style }: { setup: PixelSetup; style?: CSSProperties }) {
  const palette = setup.palette ?? DEFAULT_PALETTE;
  const text = ruleNote(setup);
  if (setup.rule === "numbers")
    return (
      <ul className="pixel-zettel w-zettel" aria-label="Legende" style={style}>
        {palette.slice(1).map((colour, i) => (
          <li key={colour}>
            <span className="pixel-swatch" style={{ background: pixelFill[colour] }} />
            {i + 1} = {PIXEL_COLOUR_NAMES[colour]}
          </li>
        ))}
      </ul>
    );
  return text ? (
    <p className="pixel-zettel w-zettel" style={style}>
      {text}
    </p>
  ) : null;
}
