import * as THREE from "three";
import { Bau, FARBE, Q, weltMaterial, type V3 } from "../welt";
import { REIHE } from "./turtleLinien";
import { WeltFigur, type WeltFigurOptions } from "./weltFigur";

/**
 * Modell der Schildkröte. Eigener Raum: Kopf nach -z (Szene "Norden", also Papier "oben"), y nach oben, Panzermitte im Ursprung.
 * Gezeichnet wird mit einem langen Pinsel, den der Reiter wie eine Pinne führt: Die Spitze sitzt hinter dem Panzer (oder, wenn es vorn
 * eng wird, neben oder vor ihr, siehe `schwenk` in turtlePlan.ts).
 */
export interface TurtleModel {
  group: THREE.Group;
  /** Pinsel; Ursprung = Spitze */
  pen: THREE.Group;
  /** Farbe der Borsten */
  penColour: THREE.MeshStandardMaterial;
  /** Panzer, Kopf und Beine: hüpft und wippt, ohne den Pinsel zu bewegen */
  koerper: THREE.Group;
  /** Beine bewegen: `takt` läuft mit dem Weg, `kraft` 0 bis 1, `drehen` -1 bis 1 lässt die Seiten gegeneinander paddeln */
  paddle(takt: number, kraft: number, drehen?: number): void;
  /** Vorderflossen anlegen (links, rechts: 0 bis 1), wenn es an der Seite eng ist */
  anlegen(links: number, rechts: number): void;
  /** Kopf drehen (links/rechts) und heben */
  schaue(seite: number, hoch?: number): void;
}

/** Höhe der Pinselspitze über dem Sand: gesenkt und gehoben */
export const PEN_DOWN = 0.8;
export const PEN_UP = 6.2;
/** Abstand der Spitze von der Panzermitte: hinter, neben und vor der Schildkröte */
const SPITZE = { hinten: 10.4, neben: 11.6, vorn: 14.4 };
/** Länge von der Spitze (hinten) bis zur Nase in Modellmaßen */
export const MODELL_LAENGE = 23.4;
/** Von der Panzermitte bis zur Spitze der ausgestreckten Vorderflosse */
export const FLOSSE_WEIT = 13;

/** Ort der Pinselspitze am Boden im Raum der Schildkröte; `winkel` π = hinten, 0 = vorn, dazwischen rechts herum */
export function spitze(winkel: number, out = new THREE.Vector3()): THREE.Vector3 {
  const [s, c] = [Math.sin(winkel), Math.cos(winkel)];
  const r = c < 0 ? SPITZE.neben + (SPITZE.hinten - SPITZE.neben) * c * c : SPITZE.neben + (SPITZE.vorn - SPITZE.neben) * c * c;
  return out.set(s * r, 0, -c * r);
}

const HAUT = "#8ccb5e";
const HAUT_DUNKEL = "#5fa747";

/** Flosse in der xz-Ebene: wächst nach +x und schwingt nach hinten (+z) */
function flosse(b: Bau, lang: number, breit: number): void {
  const form = new THREE.Shape();
  form.moveTo(-0.6, -breit * 0.42);
  form.bezierCurveTo(lang * 0.35, -breit * 0.75, lang * 0.85, -breit * 0.35, lang, breit * 0.75);
  form.bezierCurveTo(lang * 1.02, breit * 1.05, lang * 0.8, breit * 1.05, lang * 0.62, breit * 0.72);
  form.bezierCurveTo(lang * 0.4, breit * 0.45, lang * 0.1, breit * 0.6, -0.6, breit * 0.5);
  const g = new THREE.ExtrudeGeometry(form, { depth: 0.5, bevelEnabled: true, bevelThickness: 0.28, bevelSize: 0.28, bevelSegments: 2, curveSegments: 8 });
  g.rotateX(Q);
  b.teil(g, HAUT, { p: [0, 0.45, 0], glatt: true });
  for (const [t, z, r] of [[0.3, 0, 0.62], [0.52, 0.16, 0.5], [0.7, 0.42, 0.4]] as const) b.kugel(r, HAUT_DUNKEL, { p: [lang * t, 0.62, breit * z], s: [1.2, 0.35, 0.9] }, 8);
}

export function buildTurtle(stoff: THREE.Material = weltMaterial()): TurtleModel {
  const group = new THREE.Group();
  const koerper = new THREE.Group();
  group.add(koerper);
  const teil = (b: Bau, p: V3 = [0, 0, 0], eltern: THREE.Object3D = koerper) => {
    const m = b.netz(stoff);
    m.position.set(...p);
    eltern.add(m);
    return m;
  };

  // Panzer: Kuppel mit sieben Platten, jede mit hellem Rand und warmem Kern, dazu ein heller Rand aus Schilden
  const [R, HOCH, Y] = [7.2, 4.4, 1.7];
  const panzer = new Bau();
  panzer.teil(new THREE.SphereGeometry(R, 26, 10, 0, Math.PI * 2, 0, Q), FARBE.petrolDunkel, { p: [0, Y, 0], s: [1, HOCH / R, 1], glatt: true });
  const platte = (x: number, z: number, r: number, kern: string) => {
    const y = Math.sqrt(Math.max(0, 1 - (x * x + z * z) / (R * R))) * HOCH;
    const n = new THREE.Vector3(x / (R * R), y / (HOCH * HOCH), z / (R * R)).normalize();
    const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n));
    const lage = (hoch: number) => ({ p: [x + n.x * hoch, Y + y + n.y * hoch, z + n.z * hoch] as V3, r: [e.x, e.y, e.z] as V3 });
    panzer.rohr(r * 0.86, r, 0.7, "#37a99a", { ...lage(0.02), glatt: false }, 6).rohr(r * 0.46, r * 0.62, 0.5, kern, { ...lage(0.4), glatt: false }, 6);
  };
  platte(0, 0, 2.6, FARBE.gelb);
  for (let i = 0; i < 6; i++) platte(Math.sin((i * Math.PI) / 3) * 4.75, -Math.cos((i * Math.PI) / 3) * 4.75, 2.35, i % 2 ? FARBE.gelb : "#8fdcb4");
  for (let i = 0; i < 18; i++) {
    const w = (i / 18) * Math.PI * 2;
    panzer.quader(2.35, 0.9, 1.5, i % 2 ? FARBE.holzHell : FARBE.creme, { p: [Math.sin(w) * 7.15, Y + 0.1, -Math.cos(w) * 7.15], r: [0, -w, 0] }, 0.35);
  }
  // Kissen des Reiters: hell unter der dunklen Figur
  panzer.rohr(3.7, 4, 0.9, FARBE.rot, { p: [0, Y + HOCH - 0.35, 0] }, 20).rohr(3.2, 3.6, 0.5, FARBE.creme, { p: [0, Y + HOCH + 0.3, 0] }, 20);
  panzer.rohr(6.7, 6.2, 1.5, FARBE.sandHell, { p: [0, 0.95, 0] }, 20).kegel(1.1, 2.9, HAUT, { p: [0, 1.3, 8.2], r: [Q, 0, 0], glatt: true }, 8);
  teil(panzer);

  // Kopf auf langem Hals, große Augen: Man sieht auch von weit oben, wohin sie schaut.
  const kopf = new Bau();
  kopf.schlauch([[0, -0.6, 2.4], [0, 0.2, 0.4], [0, 1, -1.6]], 1.55, HAUT)
    .kugel(2.55, HAUT, { p: [0, 1.5, -3.2], s: [1, 0.86, 1.16] }, 18)
    .kugel(1.7, HAUT, { p: [0, 0.98, -5.1], s: [1.02, 0.72, 0.9] }, 14)
    .kugel(1.2, HAUT_DUNKEL, { p: [0, 3.25, -2.5], s: [1, 0.35, 1.1] }, 10);
  for (const s of [-1, 1])
    kopf.kugel(0.98, FARBE.weiss, { p: [s * 1.4, 2.55, -4], s: [0.9, 1, 1] }, 12).kugel(0.6, FARBE.dunkel, { p: [s * 1.62, 3, -4.5] }, 10).kugel(0.2, FARBE.weiss, { p: [s * 1.6, 3.5, -4.62] }, 6)
      .kugel(0.16, FARBE.dunkel, { p: [s * 0.42, 1.75, -6.35] }, 6).kugel(0.5, FARBE.rosa, { p: [s * 1.75, 1.25, -4.75], s: [0.7, 0.6, 0.8] }, 8);
  const kopfNetz = teil(kopf, [0, 2, -6.4]);
  kopfNetz.renderOrder = REIHE.linien; // nach den durchscheinenden Linien: Das Gesicht bleibt frei

  // Vier Flossen, jede dreht sich um ihr Gelenk am Panzerrand
  const flossen = ([[-1, -1], [1, -1], [-1, 1], [1, 1]] as const).map(([seite, hinten]) => {
    const vorn = hinten < 0;
    const b = new Bau();
    flosse(b, vorn ? 7.6 : 4.4, vorn ? 3 : 2.3);
    const gelenk = new THREE.Group();
    gelenk.position.set(seite * (vorn ? 5.1 : 4.2), 1.15, vorn ? -4.3 : 5);
    gelenk.scale.x = seite;
    koerper.add(gelenk);
    return { netz: teil(b, [0, 0, 0], gelenk), seite, vorn, ruhe: vorn ? -0.12 : -0.85 };
  });
  const eng = [0, 0];
  let stand: [number, number, number] = [0, 0, 0];
  const paddle = (takt: number, kraft: number, drehen = 0) => {
    stand = [takt, kraft, drehen];
    for (const { netz, seite, vorn, ruhe } of flossen) {
      const an = vorn ? eng[seite < 0 ? 0 : 1] : 0;
      const richtung = drehen ? Math.sign(drehen) * seite : 1;
      const w = takt * richtung + (vorn ? 0 : Math.PI * 0.6);
      netz.rotation.y = ruhe - 1.2 * an + Math.sin(w) * kraft * (vorn ? 0.5 - 0.3 * an : 0.36);
      netz.rotation.z = Math.max(0, Math.cos(w)) * kraft * 0.34;
    }
  };
  paddle(0, 0);

  // Pinsel: Borsten in der Stiftfarbe, Messingzwinge, langer Stiel mit rotem Knauf
  const pen = new THREE.Group();
  const penColour = new THREE.MeshStandardMaterial({ color: "#1f2a44", roughness: 0.45 });
  const borsten = new THREE.Mesh(new THREE.LatheGeometry(([[0, 0], [0.42, 0.35], [0.98, 1.5], [1.12, 2.5], [0.95, 3.4], [0, 3.4]] as const).map(([x, y]) => new THREE.Vector2(x, y)), 14), penColour);
  borsten.castShadow = true;
  const stiel = new Bau().rohr(0.78, 1.02, 1.7, FARBE.messing, { p: [0, 4, 0] }).rohr(0.5, 0.66, 11.2, FARBE.segel, { p: [0, 10.2, 0] }, 10).rohr(0.6, 0.62, 1.3, FARBE.rot, { p: [0, 6.6, 0] }, 10).kugel(0.86, FARBE.rot, { p: [0, 16, 0], s: [1, 1.25, 1] }, 12);
  pen.add(borsten, stiel.netz(stoff));
  group.add(pen);

  return {
    group, pen, penColour, koerper, paddle,
    anlegen: (links, rechts) => {
      if (links === eng[0] && rechts === eng[1]) return;
      [eng[0], eng[1]] = [links, rechts];
      paddle(...stand);
    },
    schaue: (seite, hoch = 0) => void kopfNetz.rotation.set(hoch, seite, 0),
  };
}

/**
 * Der Reiter sitzt auf einem hellen Kissen mitten auf dem Panzer, zurückgelehnt und immer mit dem Gesicht zur Kamera, egal wohin die
 * Schildkröte läuft (die Richtung zeigt ihr Kopf). Mit der rechten Pfote führt er den Pinsel. Punkte im Raum des Reiters: -z = vorn.
 */
const RIDER = {
  /** Maßstab der Figur (Garten: Figur etwa 1,2 hoch) und Lage der Füße im Raum der Schildkröte (im Panzer versenkt) */
  scale: 8.6,
  y: 3.4,
  /** Füße nach vorn gerückt, weil er sich weit zurücklehnt */
  vor: 3.4,
  lean: 0.72,
  blick: -0.5,
  /** Griff am Stiel: gesenkt; gehoben um `hub` höher */
  griff: new THREE.Vector3(3.6, 7.6, -2.6),
  hub: 1.3,
  ruhe: new THREE.Vector3(-3.6, 6.6, -2.4),
  ellbogen: 0.55,
};

export interface Rider {
  figur: WeltFigur;
  /** Pinsel führen: `lift` 0 = im Sand, 1 = gehoben; `winkel` siehe `spitze`. Rückgabe: Abstand der Pfote zum Stiel. */
  holdPen(lift: number, winkel?: number): number;
  /** Drehen: nach innen lehnen (Anteil -1 … 1), Gesicht zur Kamera (Blickrichtung der Schildkröte in Grad). */
  steer(lean: number, heading: number): void;
}

/** Sterne beim Jubel (ein Zeichenaufruf): steigen auf, drehen sich und werden kleiner; bei reduzierter Bewegung stehen sie still. */
function buildSparks() {
  const punkte = Array.from({ length: 10 }, (_, i): [number, number] => {
    const [w, r] = [Math.PI / 2 + (i * Math.PI) / 5, i % 2 ? 0.6 : 1.5];
    return [Math.cos(w) * r, Math.sin(w) * r];
  });
  const form = new Bau().platte(punkte, 0.35, FARBE.weiss, { r: [-Q, 0, 0] }).geometrie();
  const ZAHL = 7;
  const netz = new THREE.InstancedMesh(form, new THREE.MeshStandardMaterial({ color: FARBE.gelb, emissive: "#e8a400", emissiveIntensity: 0.6, roughness: 0.4 }), ZAHL);
  netz.visible = netz.frustumCulled = false;
  const [m, p, q, s, hoch] = [new THREE.Matrix4(), new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3(0, 1, 0)];
  return {
    netz,
    show(t: number, held: boolean) {
      netz.visible = true;
      const k = held ? 0.5 : Math.min(1, t / 2.2);
      for (let i = 0; i < ZAHL; i++) {
        const grund = (i / ZAHL) * Math.PI * 2 + 0.4;
        const w = grund + (held ? 0 : t * 1.2);
        const r = 6.4 + k * 4.5;
        p.set(Math.cos(w) * r, 2 + k * 5 + Math.sin(grund * 3) * 0.8, Math.sin(w) * r);
        netz.setMatrixAt(i, m.compose(p, q.setFromAxisAngle(hoch, w * 2), s.setScalar(held ? 1 : Math.max(0.15, Math.sin(Math.min(1, k * 1.15) * Math.PI) * 1.2))));
      }
      netz.instanceMatrix.needsUpdate = true;
    },
    hide: () => void (netz.visible = false),
  };
}

export function buildRider(turtle: TurtleModel, options: WeltFigurOptions = {}): Rider {
  const sparks = buildSparks();
  const figur = new WeltFigur({
    ...options,
    onGeste: (kind) => {
      options.onGeste?.(kind);
      if (kind !== "jubel") sparks.hide();
    },
    onTick: (kind, t, held) => {
      options.onTick?.(kind, t, held);
      if (kind === "jubel") sparks.show(t, held);
    },
  });
  sparks.netz.position.set(0, RIDER.y + 9, 0);
  const { group } = figur;
  group.scale.setScalar(RIDER.scale);
  group.position.set(0, RIDER.y, 0);
  turtle.group.add(sparks.netz, group);
  // Die Figur ist hier klein: Nur große Teile werfen Schatten (Krallen und Augen wären kleiner als ein Bildpunkt).
  group.updateMatrixWorld(true);
  group.traverse((o) => {
    const netz = o as THREE.Mesh;
    if (!netz.isMesh) return;
    netz.geometry.computeBoundingSphere();
    netz.castShadow = netz.geometry.boundingSphere!.radius * netz.getWorldScale(new THREE.Vector3()).x > 0.12 * RIDER.scale;
  });
  for (const teil of [group, turtle.pen]) teil.traverse((o) => void (o.renderOrder = REIHE.reiter));
  figur.setBase({ lean: RIDER.lean, headPitch: RIDER.blick });
  group.position.z = -RIDER.vor;
  figur.reach(0, RIDER.ruhe, 0.5, turtle.group);

  let stand = "";
  let abstand = 0;
  /** Drehung des Reiters gegen die Schildkröte */
  let dreh = 0;
  const [griff, fuss, achse] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  return {
    figur,
    holdPen(lift, winkel = Math.PI) {
      const neu = `${lift.toFixed(4)} ${winkel.toFixed(4)} ${dreh.toFixed(4)}`;
      if (neu === stand) return abstand;
      stand = neu;
      spitze(winkel, fuss);
      // Liegt die Spitze auf der linken Seite des Reiters, führt er den Stiel vor dem Bauch vorbei.
      const links = Math.max(0, -Math.sin(winkel + dreh));
      griff.copy(RIDER.griff);
      griff.x -= 2.1 * links;
      griff.z -= 1.6 * links;
      griff.y += RIDER.hub * lift;
      griff.applyAxisAngle(THREE.Object3D.DEFAULT_UP, dreh);
      fuss.setY(PEN_DOWN - 0.5 + lift * (PEN_UP - PEN_DOWN));
      turtle.pen.position.copy(fuss);
      figur.reach(1, griff, RIDER.ellbogen, turtle.group);
      // Der Stiel läuft genau durch die Pfote, wo immer der kurze Arm hinkommt.
      figur.pawAt(1, turtle.group, griff);
      turtle.pen.quaternion.setFromUnitVectors(achse.set(0, 1, 0), griff.clone().sub(fuss).normalize());
      return (abstand = achse.applyQuaternion(turtle.pen.quaternion).cross(griff.sub(fuss)).length());
    },
    steer(lean, heading) {
      const kurs = (heading * Math.PI) / 180;
      dreh = Math.PI + kurs - lean * 0.2;
      group.rotation.y = dreh;
      group.position.set(-Math.sin(dreh) * RIDER.vor, RIDER.y, -Math.cos(dreh) * RIDER.vor);
      // Der Kopf dreht sich ein wenig dorthin, wohin es geht.
      figur.setBase({ roll: -lean * 0.3, headRoll: -lean * 0.25, headYaw: Math.sin(kurs) * 0.3 });
    },
  };
}
