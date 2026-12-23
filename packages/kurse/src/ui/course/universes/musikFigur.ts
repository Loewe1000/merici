/**
 * Nutrotto an der Kurbel der Spieluhr: Er sitzt auf dem Hocker, eine Pfote folgt dem Kurbelgriff, Kopf und Rumpf wippen im Takt.
 * Erfolg: Jubel mit beiden Armen (Bewegung wie im Garten), Fehler: schiefer Kopf und ein Fragezeichen.
 */
import * as THREE from "three";
import { buildNutrotto } from "../gardenAssets/nutrotto";
import { keepSnoutClear } from "../gardenAssets/nutrottoScarf";
import { CHEER_DURATION, cheerPose } from "../nutrottoCheer";
import type { Figur } from "../../../course/figur";
import { schild, verlauf } from "../welt";
import { disposeObject } from "./stage3d";

/** Haltung der Figur: wartet, kurbelt (Wiedergabe läuft), jubelt (Erfolg), huch (eine Stelle passt nicht). */
export type MusikPose = "ruhe" | "schlag" | "jubel" | "huch";

const GROSS = 2.85;
const UNTEN = new THREE.Vector3(0, -1, 0);

export interface Kurbelfigur {
  gruppe: THREE.Group;
  /** Stellt die Figur für diesen Augenblick. `griff`: Kurbelgriff in Weltkoordinaten, `schlag`: Stellung des Stücks in Schlägen */
  stelle(jetzt: number, pose: MusikPose, seit: number, griff: THREE.Vector3, schlag: number, ruhig: boolean): void;
  /** Ist über dem Kopf Platz im Bild? Sonst steht das Fragezeichen neben der Brust. */
  platzOben(frei: boolean): void;
  dispose(): void;
}

export function kurbelfigur(aussehen: Figur, x: number, sitz: number, z: number): Kurbelfigur {
  const rig = buildNutrotto(undefined, aussehen);
  const gruppe = new THREE.Group();
  gruppe.add(rig.group);
  rig.group.scale.setScalar(GROSS);
  // Blick zur Kamera, ein wenig zur Maschine gedreht; die Beine hängen nach vorn über den Hocker
  rig.group.rotation.y = Math.PI + 0.3;
  const fuss = sitz - 0.62;
  rig.legs.forEach((bein, i) => { bein.rotation.x = 1.15; bein.rotation.z = (i ? 1 : -1) * 0.12; });
  rig.group.position.set(x, fuss, z);
  // Nur die großen Formen werfen Schatten, das spart Zeichenaufrufe
  rig.group.traverse((o) => { o.castShadow = false; });
  for (const teil of [rig.body.children[0], rig.head.children[0]]) teil.castShadow = true;
  const frage = schild("?", { hinter: "#fff3c9", rand: "#e5ab35" });
  frage.scale.multiplyScalar(1.05);
  const platzOben = (frei: boolean) => void frage.position.set(x - (frei ? 0.5 : 0.78), fuss + (frei ? 3.95 : 1.35), z + (frei ? 0.4 : 0.95));
  platzOben(true);
  frage.visible = false;
  gruppe.add(frage);

  /** Zwei Gelenke: Ellbogen beugen, bis der Abstand passt, dann den Arm zum Ziel drehen */
  const pfote = new THREE.Vector3();
  const [ziel, winkel] = [new THREE.Vector3(), new THREE.Euler()];
  function greife(i: number, griff: THREE.Vector3) {
    const arm = rig.arms[i];
    rig.body.updateWorldMatrix(true, false);
    rig.body.worldToLocal(ziel.copy(griff)).sub(arm.position);
    const weit = ziel.length();
    const lege = (beuge: number) => pfote.set((i ? 1 : -1) * 0.02, -0.145, -0.075).applyEuler(winkel.set(beuge, 0, 0)).add(new THREE.Vector3(0, -0.17, 0)).length();
    let [a, b] = [0, 2.5];
    for (let k = 0; k < 14; k++) { const m = (a + b) / 2; if (lege(m) > weit) a = m; else b = m; }
    lege((a + b) / 2);
    rig.elbows[i].rotation.x = (a + b) / 2;
    arm.quaternion.setFromUnitVectors(pfote.clone().normalize(), ziel.normalize());
  }

  return {
    gruppe,
    platzOben,
    stelle(jetzt, pose, seit, griff, schlag, ruhig) {
      const t = (jetzt - seit) / 1000;
      const s = jetzt / 1000;
      let jubel = pose === "jubel" ? cheerPose(t, ruhig) : null;
      if (jubel) {
        // Nach dem Hochreißen bleiben die Arme oben, solange der Erfolg zu sehen ist (kleines Wippen); mit reduzierter Bewegung ruhig oben
        const halt = 2.75 * (0.88 + (ruhig ? 0 : 0.06 * Math.sin(s * 5))) * (ruhig ? 1 : verlauf.weich(Math.min(1, Math.max(0, (t - 0.25) / 0.35))));
        jubel = { ...jubel, armUp: Math.max(jubel.armUp, halt) };
        if (ruhig || t >= CHEER_DURATION) jubel = { ...jubel, headPitch: -0.12, lift: 0, drop: 0 };
      }
      const kurbelt = pose === "schlag" && !ruhig;
      const huch = pose === "huch";
      // Im Takt: auf jedem Schlag tief, dazwischen hoch
      const wippe = kurbelt ? Math.cos(schlag * Math.PI * 2) : 0;
      const wiege = kurbelt ? Math.sin(schlag * Math.PI) : 0;
      rig.group.position.y = fuss + (jubel ? jubel.lift * GROSS : 0);
      rig.body.position.set(0, 0.38 - (jubel?.drop ?? 0) - wippe * 0.014, 0);
      rig.body.scale.set(1, 1 + (ruhig ? 0 : Math.sin(s * 2.2) * 0.01), 1);
      rig.body.rotation.set((jubel?.pitch ?? 0) + (kurbelt ? -0.05 : 0), 0, wiege * 0.07 + (huch ? 0.05 : 0));
      rig.head.rotation.set((jubel?.headPitch ?? 0) + wippe * 0.07 + (huch ? 0.05 : 0), huch ? 0.12 : 0, (jubel?.headRoll ?? 0) - wiege * 0.1 + (huch ? -0.3 : 0));
      keepSnoutClear(rig.head);
      // Blinzeln alle paar Sekunden
      const zu = ruhig ? 0 : Math.max(0, 1 - Math.abs(((s + 1.3) % 4.2) - 0.1) / 0.09) * 0.9;
      for (const auge of rig.eyes) auge.scale.y = 1 - zu;
      rig.group.updateMatrixWorld(true);
      rig.arms.forEach((arm, i) => {
        const seite = i ? 1 : -1;
        if (jubel) {
          const hoch = Math.min(1, jubel.armUp / 2.75);
          arm.quaternion.setFromUnitVectors(UNTEN, new THREE.Vector3(seite * 0.6 * hoch, -1 + 2 * hoch, 0.05 * hoch).normalize());
          rig.elbows[i].rotation.x = 0.08 + jubel.elbow;
        } else if (i === 0) greife(i, griff);
        else {
          arm.rotation.set(huch ? 1.1 : 0.55, 0, seite * (huch ? 0.05 : 0.16));
          rig.elbows[i].rotation.x = huch ? 1.5 : 0.35;
        }
      });
      rig.tail.forEach(({ joint, x: tx, y }, i) => {
        joint.rotation.x = tx + (jubel?.tailLift ?? 0);
        joint.rotation.y = y + (jubel ? jubel.tailWag * (i ? 0.35 : 1) : ruhig ? 0 : Math.sin(s * 1.7 - i * 0.7) * 0.08);
      });
      rig.group.updateMatrixWorld(true);
      rig.tailSkin?.update();
      rig.armSkins?.forEach((haut) => haut.update());
      frage.visible = huch;
    },
    dispose() {
      gruppe.removeFromParent();
      disposeObject(gruppe);
    },
  };
}
