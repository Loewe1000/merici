import * as THREE from "three";
import type { NutrottoRig } from "../NutrottoAnimation";
import { PALETTE, material } from "./kit";
import { PAW_OUT } from "./nutrottoArm";

/** Länge des Fahnenstabs vom Griff bis zur Spitze (im Raum des Ellbogens, entlang −Y). */
const STAB = 0.34;
/** Große, einfarbig rote Fahne; sie sitzt am oberen Ende des Stabs wie auf der Tafel der Klasse. */
const FAHNE_BREITE = 0.38;
const FAHNE_HOEHE = 0.26;
const FAHNE_ROT = "#e62b22";

/** Eine große rote Fahne mit Stab, dunklem Rand und Spitze. Sie zeigt im lokalen Raum nach −Y (in Richtung des Arms). */
function baueFahne(seite: 1 | -1): THREE.Group {
  const fahne = new THREE.Group();
  fahne.name = "Fahne";

  const stab = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.014, STAB, 8),
    material(PALETTE.woodDark),
  );
  stab.position.y = -STAB / 2;
  stab.castShadow = true;
  fahne.add(stab);

  const oben = -STAB + FAHNE_HOEHE;
  const unten = -STAB;
  const aussen = seite * FAHNE_BREITE;
  const mitte = new THREE.Vector2(aussen / 2, (oben + unten) / 2);

  // Dunkler Rand als etwas größere Fläche direkt hinter der roten Fahne.
  const rand = new THREE.Mesh(
    new THREE.PlaneGeometry(FAHNE_BREITE + 0.035, FAHNE_HOEHE + 0.035),
    new THREE.MeshBasicMaterial({ color: PALETTE.black, side: THREE.DoubleSide, toneMapped: false }),
  );
  rand.position.set(mitte.x, mitte.y, -0.006);
  fahne.add(rand);

  const flaeche = new THREE.Mesh(
    new THREE.PlaneGeometry(FAHNE_BREITE, FAHNE_HOEHE),
    new THREE.MeshBasicMaterial({ color: FAHNE_ROT, side: THREE.DoubleSide, toneMapped: false }),
  );
  flaeche.position.set(mitte.x, mitte.y, -0.012);
  fahne.add(flaeche);

  const spitze = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), material(PALETTE.gold));
  spitze.position.y = -STAB;
  fahne.add(spitze);

  return fahne;
}

/**
 * Gibt dem 3D-Nutrotto je eine Fahne in die Pfote. Die Fahne hängt an den Ellbogen-Gruppen und dreht mit dem Arm;
 * `WinkerFigur.tsx` stellt die Arme dann auf die acht Stellungen des Winkeralphabets.
 */
export function attachHandFlags(rig: Pick<NutrottoRig, "elbows">) {
  rig.elbows.forEach((elbow, i) => {
    const side = i === 0 ? -1 : 1;
    const hand = new THREE.Group();
    hand.name = "Fahnenhand";
    hand.position.set(side * PAW_OUT, -0.15, -0.17);
    hand.add(baueFahne(side));
    elbow.add(hand);
  });
}
