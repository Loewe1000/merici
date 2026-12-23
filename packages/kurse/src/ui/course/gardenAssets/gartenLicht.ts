/**
 * Licht, Himmel und Dunst des Gartens. Drei Ansichten teilen sich eine Szene: die Übersicht (schräg von oben), Nutrottos
 * Augen und „Im Dunkeln“ (nur seine Sicht, mit geheimnisvollem Dunst). Dunkles Erscheinungsbild = Abend.
 */
import * as THREE from "three";
import { FARBE } from "../welt";
import { EYE_FOG, SICHT_FOG } from "../worldCamera";

export type Ansicht = "uebersicht" | "augen" | "sicht";

type Stimmung = {
  oben: string;
  unten: string;
  himmel: string;
  boden: string;
  himmelStaerke: number;
  sonne: string;
  sonneStaerke: number;
};
const TAG: Stimmung = { oben: FARBE.himmelHoch, unten: FARBE.himmel, himmel: "#ffffff", boden: "#c6bda8", himmelStaerke: 1.5, sonne: "#fffaf0", sonneStaerke: 1.75 };
const ABEND: Stimmung = { oben: FARBE.abendHimmel, unten: "#8a7a8e", himmel: "#9db2ff", boden: "#4c5680", himmelStaerke: 1.45, sonne: "#ffd2a0", sonneStaerke: 1.6 };
/** „Im Dunkeln“: Dämmerlicht im Zauberwald. Das Feld vor Nutrotto bleibt hell, die Ferne versinkt im Dunst. */
const DAEMMERUNG: Stimmung = { oben: "#2f3f74", unten: "#7f8fbe", himmel: "#cdd8ff", boden: "#7a7f98", himmelStaerke: 1.5, sonne: "#ffe3b0", sonneStaerke: 1.35 };
const DAEMMERUNG_ABEND: Stimmung = { oben: "#1f2b56", unten: "#56649a", himmel: "#b4c2f6", boden: "#575d7c", himmelStaerke: 1.25, sonne: "#ffd39a", sonneStaerke: 1.2 };

/** `horizont`: ab hier (Anteil von oben) steht nur noch die Farbe des Dunstes */
function verlauf(oben: string, unten: string, horizont: number) {
  const c = document.createElement("canvas");
  c.width = 4;
  c.height = 256;
  const g = c.getContext("2d")!;
  const v = g.createLinearGradient(0, 0, 0, 256);
  v.addColorStop(0, oben);
  v.addColorStop(horizont, unten);
  v.addColorStop(1, unten);
  g.fillStyle = v;
  g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class GartenLicht {
  readonly sonne = new THREE.DirectionalLight();
  private readonly himmel = new THREE.HemisphereLight();
  private readonly dunst = new THREE.Fog("#ffffff", 1, 2);
  private readonly verlaeufe = new Map<Stimmung, THREE.CanvasTexture>();
  private readonly scene: THREE.Scene;
  private dunkel = false;

  /** `reichweite`: halbe Kantenlänge des Schattenbereichs (deckt die Lektion ab) */
  constructor(scene: THREE.Scene, reichweite: number) {
    this.scene = scene;
    const { sonne } = this;
    sonne.position.set(-5, 11, 7).multiplyScalar(1.6);
    sonne.castShadow = true;
    sonne.shadow.mapSize.set(2048, 2048);
    Object.assign(sonne.shadow.camera, { left: -reichweite, right: reichweite, top: reichweite, bottom: -reichweite, near: 1, far: 60 });
    sonne.shadow.camera.updateProjectionMatrix();
    sonne.shadow.normalBias = 0.035;
    sonne.shadow.bias = -0.0004;
    sonne.shadow.radius = 3;
    scene.add(sonne, this.himmel);
    scene.fog = this.dunst;
  }

  setzeDunkel(dunkel: boolean) {
    this.dunkel = dunkel;
  }

  /** Leuchten Fenster, Laternen und Glühwürmchen? */
  abend(ansicht: Ansicht) {
    return this.dunkel || ansicht === "sicht";
  }

  /** Vor jedem Durchgang: Licht, Himmel und Dunst der Ansicht. `abstand`: Kamera bis Weltmitte, `weite`: halbe Größe der Lektion. */
  fuer(ansicht: Ansicht, abstand = 18, weite = 6) {
    const s = ansicht === "sicht" ? (this.dunkel ? DAEMMERUNG_ABEND : DAEMMERUNG) : this.dunkel ? ABEND : TAG;
    this.himmel.color.set(s.himmel);
    this.himmel.groundColor.set(s.boden);
    this.himmel.intensity = s.himmelStaerke;
    this.sonne.color.set(s.sonne);
    this.sonne.intensity = s.sonneStaerke;
    let bild = this.verlaeufe.get(s);
    if (!bild) this.verlaeufe.set(s, (bild = verlauf(s.oben, s.unten, ansicht === "sicht" ? 0.27 : 0.42)));
    this.scene.background = bild;
    this.dunst.color.set(s.unten);
    [this.dunst.near, this.dunst.far] =
      ansicht === "uebersicht" ? [abstand + weite + 2, abstand + weite + 34] : ansicht === "augen" ? [EYE_FOG.near, EYE_FOG.far] : [SICHT_FOG.near, SICHT_FOG.far];
  }

  dispose() {
    this.verlaeufe.forEach((bild) => bild.dispose());
    this.scene.background = null;
  }
}
