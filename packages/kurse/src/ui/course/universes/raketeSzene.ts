/**
 * Szene des Raketenflugs. Abbildung Welt -> Szene:
 *   Spur l (ab 0 von links)  -> x = l
 *   Reihe r (0 = Start)      -> z = −r (die Rakete fliegt Richtung −z, also vom Betrachter weg)
 *   Höhe                     -> y (Bahn bei y = 0)
 * Verfolgerkamera (raketeCamera.ts): schräg von hinten-oben die Bahn entlang; sie fährt mit der Rakete (Reihe als Kommazahl).
 * „Ganzes Feld“ blendet auf eine Übersicht. Die Zeichen im Feld stehen oben = oberste Reihe: field[field.length − 1 − row][lane].
 */
import * as THREE from "three";
import type { RaketeSetup, RaketeState } from "../../../course/universes/rakete";
import { misch, Regie, weltMaterial } from "../welt";
import { baueAufprallmarke, baueFeld, baueNummernband, baueSpur, baueZellrahmen, nummer } from "./raketeBahn";
import { blendPose, chasePose, chaseRig, FOV, labelScale, labelStep, overviewPose, overviewRig, type Rig } from "./raketeCamera";
import { baueHimmel } from "./raketeHimmel";
import { baueAsteroiden, baueGlut, baueRakete, baueSterne } from "./raketeModelle";
import { baueStation } from "./raketeStation";
import { createStage } from "./stage3d";

/** Flughöhe der Rakete über der Bahn */
const FLUG_Y = 0.55;
/** So weit fliegt die Rakete beim Aufprall auf die belegte Zelle zu (Bruchteil einer Reihe), danach prallt sie in ihre Zelle zurück. */
export const ANSTOSS = 0.55;
/** Ab dieser Zellgröße (px) zeigt die Übersicht die Station bis zur Fahne; unter der kleinen plant man besser aus der Nähe. */
const ZELLE_GROSS = 26;
const ZELLE_KLEIN = 17;
const HOEHE_REIHE = 0.62;
const HOEHE_SPUR = 0.86;
/** So viel weiter weg (Anteil) ist die Kamera in der Mitte zwischen Mitfliegen und Übersicht. */
const BOGEN = 0.22;
/** Kleinste Schildhöhe (px) der Reihennummern beim Mitfliegen: Ferne Nummern wachsen bis dahin. */
const NUMMER_MIN = 17;

const zeichenAt = (feld: string[], reihe: number, spur: number) => feld[feld.length - 1 - reihe]?.[spur] ?? ".";
/** Zellen mit diesem Zeichen */
const zellenMit = (feld: string[], zeichen: string) => {
  const zellen: { reihe: number; spur: number }[] = [];
  for (let reihe = 1; reihe < feld.length; reihe++)
    for (let spur = 0; spur < feld[0].length; spur++) if (zeichenAt(feld, reihe, spur) === zeichen) zellen.push({ reihe, spur });
  return zellen;
};

export type Flugszene = NonNullable<ReturnType<typeof baueFlugszene>>;

export function baueFlugszene(flaeche: HTMLElement, setup: RaketeSetup, anfang: RaketeState) {
  const stage = createStage(flaeche, { background: "#101a4a", projection: "perspective", rotate: "none", randlos: true });
  if (!stage) return null;
  const { scene, sonne, himmelslicht, controls } = stage;
  const kamera = stage.camera as THREE.PerspectiveCamera;
  kamera.near = 0.3;
  kamera.far = 700;
  stage.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  const regie = new Regie(stage);
  const feld = anfang.field;
  const spuren = feld[0]?.length ?? 1;
  const oben = feld.length - 1;
  const mitte = (spuren - 1) / 2;

  himmelslicht.color.set("#dfe6ff");
  himmelslicht.groundColor.set("#6d5aa8");
  himmelslicht.intensity = 1.55;
  sonne.color.set("#ffeccd");
  sonne.intensity = 2.1;
  sonne.shadow.normalBias = 0.05;
  sonne.shadow.bias = -0.0004;
  sonne.shadow.mapSize.set(2048, 2048);

  const mat = weltMaterial({ roughness: 0.72 });
  const himmel = baueHimmel(scene, mitte);
  scene.add(baueFeld({ zeilen: feld, station: setup.station, startSpur: anfang.lane }, mat));
  const station = baueStation(spuren, setup.station, mat);
  station.gruppe.position.z = -oben;
  scene.add(station.gruppe);
  const asteroiden = baueAsteroiden(zellenMit(feld, "#").filter((z) => z.reihe < oben));
  const sterne = baueSterne(zellenMit(feld, "*"));
  const spur = baueSpur(oben);
  const rahmen = baueZellrahmen();
  const marke = baueAufprallmarke();
  const rakete = baueRakete(mat);
  const glut = baueGlut();
  scene.add(asteroiden.gruppe, sterne.gruppe, spur.netz, rahmen, marke, rakete.gruppe, glut.punkte);

  // Nummern: Reihen am linken Rand, Spuren groß hinter der Rakete (fahren mit)
  const reihenNr = Array.from({ length: oben + 1 }, (_, r) => {
    const n = nummer(r, HOEHE_REIHE, r === oben);
    n.position.set(-1.28, 0.2, -r);
    scene.add(n);
    return n;
  });
  const spurNr = new THREE.Group();
  for (let l = 0; l < spuren; l++) {
    const n = nummer(l, HOEHE_SPUR, l === setup.station);
    n.position.set(l, 0.22, 0);
    spurNr.add(n);
  }
  const band = baueNummernband(spuren);
  scene.add(spurNr, band);

  /* ------------------------------------------------------------ Kamera */
  let nah: Rig = chaseRig(1.4, spuren);
  let ganz: Rig = overviewRig(1.4, spuren, oben);
  /** Entfernung der Übersicht, wenn nur das Feld im Bild sein muss */
  let feldWeite = ganz.distance;
  let seiten = 0;
  let gemessen = () => {};
  let hoehe = 1;
  let [reihe, blende, zoom, abstand] = [anfang.row, 1, 1, 1];
  const wackel = new THREE.Vector3();
  const ort2 = new THREE.Vector3();
  /** Pixel je Zelle in der Mitte der Übersicht */
  const zelle = (weite: number) => hoehe / (2 * weite * Math.tan((FOV * Math.PI) / 360));
  const richte = () => {
    const pose = blendPose(chasePose(nah, mitte, reihe), overviewPose(ganz, mitte), blende);
    // Zwischen beiden Ansichten ein kleiner Bogen nach hinten: Die Station taucht unterwegs nicht unter die Leiste.
    pose.position.lerp(pose.target, -BOGEN * Math.sin(Math.PI * blende));
    abstand = pose.position.distanceTo(pose.target);
    controls.minDistance = abstand * 0.55;
    controls.maxDistance = abstand * 1.8;
    kamera.position.copy(pose.target).lerp(pose.position, zoom).add(wackel);
    controls.target.copy(pose.target).add(wackel);
    kamera.lookAt(controls.target);
    // Beim Mitfliegen verschwinden Reihennummern, bevor der Rand sie anschneidet, und die schon überflogenen.
    // Ferne Nummern wachsen auf lesbare Größe; wo sie sich dann berühren würden, steht nur jede zweite oder fünfte und die Station.
    if (blende < 0.5) {
      kamera.updateMatrixWorld();
      const stark = 1 - 2 * blende;
      const y = (r: number) => (ort2.set(-1.06, 0.2, -r).project(kamera).y * flaeche.clientHeight) / 2;
      const abstandBis = (r: number) => y(r) - y(r - 1);
      const hoch = (r: number) => 0.85 * HOEHE_REIHE * Math.abs(ort2.set(0, 0.2, -r).project(kamera).x - ort2.set(1, 0.2, -r).project(kamera).x) * (flaeche.clientWidth / 2);
      let frei = y(oben) - Math.max(NUMMER_MIN, hoch(oben)) * 0.8;
      for (let r = oben; r >= 0; r--) {
        const n = reihenNr[r];
        const s = 1 + (Math.max(1, NUMMER_MIN / hoch(r)) - 1) * stark;
        const px = hoch(r) * s;
        const schritt = [1, 2, 5].find((k) => k * abstandBis(r) >= px * 0.8) ?? 10;
        n.scale.setScalar(0.85 * s);
        n.position.x = -1.06 - (s - 1) * 0.3;
        const passtHin = r === oben || (r % schritt === 0 && y(r) <= frei);
        n.visible = passtHin && r > reihe - 0.45 && -ort2.set(n.position.x - 0.42 * s, 0.2, -r).project(kamera).x < 0.985;
        if (passtHin && r < oben) frei = y(r) - px * 0.8;
      }
    }
    himmel.folge(kamera, reihe * (1 - blende));
    // Licht und Schatten folgen dem Blick; die Schattenkarte deckt gerade die sichtbare Bahn.
    sonne.target.position.copy(pose.target);
    sonne.position.copy(pose.target).add(new THREE.Vector3(-6, 14, 7));
  };
  const setzeNummern = () => {
    spurNr.position.z = misch(-(reihe - 1.06), 1.02, blende);
    band.position.z = -(reihe - 0.5);
    band.material.opacity = Math.max(0, 1 - blende * 1.6);
    band.visible = band.material.opacity > 0;
    // In der Übersicht wachsen die Nummern, bis sie auch auf kleinen Rahmen lesbar sind; wird es eng, steht nur jede zweite da.
    const einheit = zelle(ganz.distance);
    const wachse = (groesse: number, grenze: number) => 1 + (labelScale(einheit, groesse, grenze) - 1) * blende;
    const s = wachse(HOEHE_REIHE, 2.2);
    const schritt = blende > 0.5 ? labelStep(einheit) : 1;
    reihenNr.forEach((n, r) => {
      n.scale.setScalar(s * misch(0.85, 1, blende));
      n.position.x = misch(-1.06, -1.28, blende);
      n.visible = r === oben || (r % schritt === 0 && (schritt === 1 || oben - r >= schritt));
    });
    for (const n of spurNr.children) n.scale.setScalar(wachse(HOEHE_SPUR, 1.7) * misch(0.8, 1, blende));
    rakete.gruppe.scale.setScalar(1 + (Math.min(1.35, Math.max(1, 30 / einheit)) - 1) * blende);
  };
  /** Rahmen vermessen: Die Bahn passt in die freie Fläche unter der Leiste, der Weltraum reicht bis zum Rand. */
  const passe = () => {
    const { clientWidth: w, clientHeight: h } = flaeche;
    if (!w || !h) return;
    const leiste = Math.min(h * 0.5, parseFloat(flaeche.style.getPropertyValue("--w-oben")) || 0);
    hoehe = h - leiste;
    kamera.fov = (Math.atan(Math.tan((FOV * Math.PI) / 360) * (h / hoehe)) * 360) / Math.PI;
    kamera.aspect = w / h;
    kamera.setViewOffset(w, h, 0, -leiste / 2, w, h);
    himmel.rahmen(w / h);
    const neu = w / hoehe;
    if (Math.abs(neu - seiten) > 0.005) {
      seiten = neu;
      nah = chaseRig(seiten, spuren);
      feldWeite = overviewRig(seiten, spuren, oben).distance;
    }
    // Die ganze Station kommt mit ins Bild, solange die Zellen dabei groß genug bleiben.
    const anteil = Math.min(1, Math.max(0, (zelle(overviewRig(seiten, spuren, oben, 1).distance) - ZELLE_GROSS + 8) / 8));
    ganz = overviewRig(seiten, spuren, oben, anteil);
    const weite = Math.max(7, Math.min(16, oben / 2 + 5));
    Object.assign(sonne.shadow.camera, { left: -weite, right: weite, top: weite, bottom: -weite, near: 0.5, far: 60 });
    sonne.shadow.camera.updateProjectionMatrix();
    setzeNummern();
    richte();
    stage.render();
    gemessen();
  };
  controls.enableZoom = true;
  controls.addEventListener("change", () => {
    zoom = Math.min(1.8, Math.max(0.55, kamera.position.distanceTo(controls.target) / abstand));
  });
  passe();
  const beobachter = new ResizeObserver(passe);
  beobachter.observe(flaeche);
  window.addEventListener("weltrand", passe);

  /* ------------------------------------------------------------ Rakete */
  const ort = rakete.gruppe.position;
  // Neigung als Feder: Die Rakete legt sich in die Kurve, schwingt über und pendelt aus.
  const soll = new THREE.Vector3();
  const ist = new THREE.Vector3();
  const schwung = new THREE.Vector3();
  let schub = 0.3;
  let stufe = 0.3;
  let rauch = 0;
  const duese = new THREE.Vector3();
  const neige = () => rakete.wiege.rotation.set(ist.x, ist.y, ist.z);
  rakete.flamme.scale.set(0.9, 0.72, 0.9);
  rakete.pilot.tick(0);

  regie.immer((zeit, dt) => {
    for (let rest = dt; rest > 0; rest -= 0.016) {
      const d = Math.min(0.016, rest);
      schwung.addScaledVector(soll.clone().sub(ist), 210 * d).multiplyScalar(Math.max(0, 1 - 13 * d));
      ist.addScaledVector(schwung, d);
    }
    neige();
    rakete.wiege.position.y = Math.sin(zeit * 1.9) * 0.035;
    rakete.wiege.rotation.z += Math.sin(zeit * 1.3) * 0.025;
    stufe += (schub - stufe) * Math.min(1, dt * 9);
    const flackern = Math.sin(zeit * 41) * 0.12 + Math.sin(zeit * 23) * 0.08 + Math.sin(zeit * 67) * 0.05;
    const dick = stufe < 0.02 ? 0.001 : 0.75 + stufe * 0.35 - flackern * 0.4;
    rakete.flamme.scale.set(dick, stufe < 0.02 ? 0.001 : 0.3 + stufe * 0.9 + flackern, dick);
    rakete.flamme.updateWorldMatrix(true, false);
    glut.tick(dt, schub > 0.6 ? duese.setFromMatrixPosition(rakete.flamme.matrixWorld) : null);
    // Nach einem Aufprall raucht das Triebwerk, bis die Welt zurückgesetzt wird.
    if (marke.visible && (rauch += dt) > 0.4) {
      rauch = 0;
      regie.teilchen.wirf("rauch", duese.setFromMatrixPosition(rakete.flamme.matrixWorld), { zahl: 2, mass: 0.75, farbe: "#c9bbe0" });
    }
    asteroiden.tick(zeit);
    sterne.tick(zeit);
    rakete.pilot.tick(zeit);
    himmel.tick(zeit);
    station.tick(zeit);
    if (marke.visible) marke.scale.setScalar(1 + Math.sin(zeit * 5) * 0.06);
  });
  himmel.tick(0);

  return {
    stage,
    regie,
    pilot: rakete.pilot,
    spur,
    /** Passt das ganze Feld in guter Größe in den Rahmen? Dann bleibt die Übersicht auch im Lauf. */
    passtGanz: () => feldWeite <= nah.distance * 1.35 && zelle(feldWeite) >= ZELLE_KLEIN,
    /** Ist die Übersicht groß genug, um darin zu planen? */
    planbar: () => seiten === 0 || zelle(feldWeite) >= ZELLE_KLEIN,
    /** `f` wird nach jeder Größenänderung gerufen */
    beiMass(f: () => void) { gemessen = f; },
    get blende() { return blende; },
    setzeBlende(anteil: number) {
      blende = anteil;
      setzeNummern();
      richte();
    },
    /** Kamera zur Rakete in `r` (Kommazahl) */
    fahreZu(r: number) {
      reihe = r;
      setzeNummern();
      richte();
    },
    stelleRakete(lane: number, r: number) {
      ort.set(lane, FLUG_Y, -r);
      rahmen.position.set(lane, 0.045, -r);
    },
    /** Zielneigung: `seite` −1 bis 1 (Kurve), `nick` Nase hoch oder runter */
    neige(seite: number, nick = 0) {
      soll.set(nick, -seite * 0.4, -seite * 0.55);
      if (regie.ruhig) { ist.copy(soll); neige(); } // ohne Feder
    },
    schub(wert: number) { schub = wert; },
    zeigeSterne: (s: RaketeState) => sterne.zeige((r, l) => zeichenAt(s.field, r, l) === "*"),
    sammle(r: number, l: number, t: number) {
      sterne.sammle(r, l, ort, t);
    },
    funken(r: number, l: number) {
      regie.teilchen.wirf("funken", [l, 0.7, -r], { zahl: 16, mass: 0.85 });
    },
    /** Aufprallmarke an der Zelle (Rand: neben der Bahn) oder weg */
    markiere(crash: RaketeState["crash"] | null) {
      marke.visible = !!crash;
      if (crash) marke.position.set(crash.lane, 0.05, -crash.row);
    },
    ruettle: asteroiden.ruettle,
    knall(crash: NonNullable<RaketeState["crash"]>) {
      const p = new THREE.Vector3(misch(ort.x, crash.lane, 0.55), 0.6, -misch(-ort.z, crash.row, 0.55));
      regie.teilchen.wirf("staub", p, { zahl: 14, mass: 0.9, farbe: "#c9b6d8" });
      regie.teilchen.wirf("funken", p, { zahl: 12, mass: 0.9, farbe: "#ffb16b" });
    },
    /** Kamera zittert (`staerke` 0 bis 1) */
    wackle(staerke: number) {
      wackel.set(Math.sin(staerke * 60) * 0.09 * staerke, Math.sin(staerke * 47) * 0.07 * staerke, 0);
    },
    /** Andocken: Ringe leuchten auf, Konfetti */
    gruss() {
      regie.teilchen.wirf("konfetti", [ort.x, 0.7, -oben - 0.5], { zahl: 46, mass: 0.95 });
      void regie.fahre(1500, (t) => { station.gruss(Math.sin(t * Math.PI)); }, { name: "gruss", kurve: (t) => t });
    },
    dispose() {
      beobachter.disconnect();
      window.removeEventListener("weltrand", passe);
      regie.dispose();
      himmel.dispose();
      stage.dispose();
    },
  };
}
