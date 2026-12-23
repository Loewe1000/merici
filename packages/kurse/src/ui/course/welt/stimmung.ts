/** Licht, Himmel und Dunst einer Szene: hell = Tag, dunkles Erscheinungsbild = Abend. Drinnen gibt es eine eigene, wärmere Einstellung. */
import * as THREE from "three";
import type { Stage } from "../universes/stage3d";
import { beiThemaWechsel, FARBE, istDunkel } from "./farben";

export interface StimmungOptionen {
  /** Drinnen (Werkstatt, Küche, Atelier): gleichmäßigeres, wärmeres Licht ohne Himmel */
  innen?: boolean;
  /** Dunst in Weltmaß [Beginn, Ende]; ohne Angabe kein Dunst */
  dunst?: [number, number];
  /** Himmel oben und am Horizont, falls die Welt eigene Farben braucht */
  himmel?: { oben: string; unten: string };
  /** Wird bei jedem Wechsel gerufen: Lampen anschalten, Wasser abdunkeln (`abend` 0 oder 1) */
  bei?: (abend: 0 | 1) => void;
}

/** Senkrechter Farbverlauf als Hintergrund */
function verlauf(oben: string, unten: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 4;
  c.height = 256;
  const g = c.getContext("2d")!;
  const v = g.createLinearGradient(0, 0, 0, 256);
  v.addColorStop(0, oben);
  v.addColorStop(0.62, unten);
  v.addColorStop(1, unten);
  g.fillStyle = v;
  g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Stellt Licht und Himmel ein und folgt dem Erscheinungsbild. Liefert die Abmeldung (im Aufräumen der Ansicht rufen). */
export function stimmung(stage: Stage, { innen = false, dunst, himmel, bei }: StimmungOptionen = {}): () => void {
  const { scene, sonne, himmelslicht } = stage;
  sonne.shadow.normalBias = 0.06;
  sonne.shadow.bias = -0.0004;
  const stelle = (dunkel: boolean) => {
    const oben = innen ? (dunkel ? "#3a3346" : "#f3dfbd") : dunkel ? FARBE.abendHimmel : (himmel?.oben ?? FARBE.himmelHoch);
    const unten = innen ? (dunkel ? "#2c2836" : "#e9cfa4") : dunkel ? "#8a7a8e" : (himmel?.unten ?? FARBE.himmel);
    if (scene.background instanceof THREE.Texture) scene.background.dispose();
    scene.background = verlauf(oben, unten);
    scene.fog = dunst ? new THREE.Fog(unten, dunst[0], dunst[1]) : null;
    himmelslicht.color.set(dunkel ? (innen ? "#ffe2bd" : "#a9b6e6") : innen ? "#fff6e6" : "#ffffff");
    himmelslicht.groundColor.set(dunkel ? (innen ? "#5a4a4c" : "#4a4f63") : innen ? "#cbb291" : "#c6bda8");
    himmelslicht.intensity = dunkel ? (innen ? 1.05 : 0.95) : innen ? 1.65 : 1.5;
    sonne.color.set(dunkel ? "#ffc58a" : innen ? "#fff0d2" : "#fffaf0");
    sonne.intensity = dunkel ? (innen ? 1.15 : 1.2) : innen ? 1.55 : 1.75;
    bei?.(dunkel ? 1 : 0);
    stage.render();
  };
  stelle(istDunkel());
  const ab = beiThemaWechsel(stelle);
  return () => {
    ab();
    if (scene.background instanceof THREE.Texture) scene.background.dispose();
    scene.background = null;
  };
}
