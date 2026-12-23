/**
 * Smarthaus: höchstens eine Zeichnung je Bild. Bühne, Regie, Drehen und neue Stände fordern oft mehrere Bilder kurz hintereinander an
 * (Größe, Rand, Einpassen, Stand). Hier werden diese Wünsche gesammelt. `vorher` läuft unmittelbar vor jeder Zeichnung.
 */
import type { Stage } from "./stage3d";

export function sammleBilder({ renderer, scene, camera }: Stage, vorher: () => void): () => void {
  const zeichne = renderer.render.bind(renderer);
  const messe = renderer.setSize.bind(renderer);
  let gewuenscht = false;
  let gezeichnet = false;
  /** Eine neue Größe leert die Fläche, dann darf das Bild nicht warten. */
  let leer = true;
  let zu = false;
  let id = 0;
  const jetzt = () => {
    if (zu || !gewuenscht) return;
    gewuenscht = leer = false;
    vorher();
    zeichne(scene, camera);
    gezeichnet = true;
    if (!id) id = requestAnimationFrame(neuesBild);
  };
  const neuesBild = () => {
    id = 0;
    gezeichnet = false;
    jetzt();
  };
  renderer.render = () => {
    if (gewuenscht && !leer) return;
    gewuenscht = true;
    if (!gezeichnet || leer) queueMicrotask(jetzt);
  };
  renderer.setSize = (breite, hoehe, stil) => {
    const { clientWidth, clientHeight, width } = renderer.domElement;
    if (width === Math.floor(breite * renderer.getPixelRatio()) && clientWidth === breite && clientHeight === hoehe) return;
    messe(breite, hoehe, stil);
    leer = true;
  };
  return () => {
    zu = true;
    cancelAnimationFrame(id);
  };
}
