/**
 * Die Murmel-Spieluhr (Bühne der Musikwerkstatt) in 3D. Modelle: musikModelle.ts, Figur: musikFigur.ts.
 *
 * Von links nach rechts liegen die Töne (eine Spalte je Ton), oben die Walze mit den Stiften: Sie dreht sich einmal je Stück. Kommt der
 * Stift einer Note unten vorn an, löst er in seiner Spalte eine Murmel aus. Sie rollt durch die Rinne, fällt und trifft zum Zeitpunkt
 * der Note den Klangstab (Farbe je Tonhöhe) oder die Trommel. Danach rollt sie vorn in der Sammelrinne zum Murmelturm, fährt hinauf
 * und läuft oben zurück in den Trichter.
 *
 * Zeit: Die Ansicht legt jeden Treffer vorab fest (`einsaetze`, absolute Zeit des Klangs in ms). Der Flug der Murmel beginnt `FLUG_MS`
 * früher; die Ansicht verschiebt den Klang um dieselbe Zeit (LEAD), damit Murmel und Ton zusammenfallen. Mit reduzierter Bewegung
 * fliegen keine Murmeln: Klangstäbe leuchten nur beim Treffer, die Walze springt.
 *
 * Zeichnen: `Regie` zeichnet das leise Leben (Lampions, Atem) mit halber Bildrate und mit voller, solange etwas spielt (`treibe`).
 */
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Figur } from "../../../course/figur";
import { FARBE, Regie, schein, stimmung, verlauf, Bau, weltMaterial, wiese, leuchtMaterial } from "../welt";
import { createStage, reducedMotion, type Stage } from "./stage3d";
import { kurbelfigur, type Kurbelfigur, type MusikPose } from "./musikFigur";
import {
  buehne, farbeVon, garten, gestell, greift, lampionGeometrie, massVon, namensbrett, notenGeometrie, pfeifeOben, R_MURMEL, rad, rinneVon, RINNE, RUECKLAUF, LESEWINKEL, NAMEN,
  stabDrehung, stabGeometrie, stabLage, stabNormale, TROMMEL, trommel, trommelTreffer, TURM, verteile, WALZE, walze, type Lampion, type Masse, type Platz, type Spalte, type StabLage, wolken,
} from "./musikModelle";

export type { MusikPose } from "./musikFigur";
export type { Spalte } from "./musikModelle";

/** Dauer vom Auslösen der Murmel bis zum Treffer (ms). */
export const FLUG_MS = 700;

/** Orgelpfeifen der Flöte: keine, als Teil der Kulisse oder ganz im Bild (die Melodie braucht sie) */
type Floete = "keine" | "kulisse" | "wichtig";
export interface Einsatz {
  /** Absolute Zeit des Treffers (performance.now) in ms */
  at: number;
  key: string;
  vel: number;
  floete?: boolean;
}
export interface Stift {
  start: number;
  key: string;
}

export interface Maschine {
  planen(spalten: Spalte[], schlaege: number, jeTakt: number, floete: Floete): void;
  stifte(list: Stift[]): void;
  /** Stellung der Walze in Schlägen (die Walze eilt der Wiedergabe um den Flug voraus). */
  stellung(schlaege: number): void;
  einsaetze(list: Einsatz[]): void;
  leeren(): void;
  leuchten(key: string | null): void;
  figur(figur: Figur): void;
  pose(pose: MusikPose): void;
  /** Der freie Platz hat sich geändert (`--w-oben`, `--w-unten` am Element): Bild neu einpassen. */
  passe(): void;
  dispose(): void;
}

const BLICK = new THREE.Vector3(0, 0.33, 1);
/** Rollgeschwindigkeit in der Rinne (Einheiten je Sekunde) und Fahrzeit im Turm (ms) */
const TEMPO = 7;
const LIFT_MS = 1250;
const POOL = 30;
const STIFTE = 256;
const NOTEN = 20;
const BECHER = 8;
/** Eine Umdrehung der Kurbel dauert zwei Schläge. */
const KURBEL = Math.PI;
const RAD = { gross: { r: 0.66, n: 16 }, zwischen: { r: 0.4125, n: 10 }, turm: { r: 0.42, n: 12 }, klein: { r: 0.28, n: 8 } };
const GRIFF = 0.4;
/** Bildhöhe, bei der der Kopf der Figur ganz zu sehen ist */
const KOPF = 3.6;

type Art = "gleich" | "an" | "fall" | "bogen";
interface Stueck { t0: number; t1: number; a: THREE.Vector3; b: THREE.Vector3; art: Art; g0: number; g1: number }
interface Murmel { wege: Stueck[]; start: number; ende: number; farbe: THREE.Color; einsatz: Einsatz; getroffen: boolean }
interface Klang { platz: Platz; farbe: THREE.Color; treffer: THREE.Vector3; stab?: StabLage; nr: number; trommel?: THREE.Group; hit: number; kraft: number; an: boolean; los: number }

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export function erzeugeMaschine(element: HTMLElement): Maschine | null {
  const stage: Stage | null = createStage(element, { background: FARBE.himmel, view: BLICK, rotate: "none", randlos: true });
  if (!stage) return null;
  const { scene, renderer } = stage;
  stage.controls.enabled = false;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  // Glanz für Messing, Lack und Murmeln; Holz und Stoff bleiben matt wie in den anderen Welten
  const pmrem = new THREE.PMREMGenerator(renderer);
  const raum = new RoomEnvironment();
  const glanz = pmrem.fromScene(raum, 0.04).texture;
  raum.dispose();
  pmrem.dispose();
  // Erst zeichnen, wenn alle Programme übersetzt sind; bis dahin zeigt die Seite den Himmel aus dem Stil.
  let bereit = false;
  let zu = false;
  // Beim Ändern der Größe ruft die Bühne mehrmals hintereinander `render`: Das ergibt nur ein Bild, noch vor dem Anzeigen.
  const zeichne = renderer.render.bind(renderer);
  let faellig = false;
  renderer.render = () => {
    if (faellig || !bereit) return;
    faellig = true;
    queueMicrotask(() => { faellig = false; if (bereit) zeichne(scene, stage.camera); });
  };

  const holzMat = weltMaterial();
  const messingMat = weltMaterial({ metalness: 0.62, roughness: 0.3, envMap: glanz, envMapIntensity: 0.85 });
  const knopfMat = new THREE.MeshStandardMaterial({ color: FARBE.messing, metalness: 0.62, roughness: 0.3, envMap: glanz, envMapIntensity: 0.85 });
  const lackMat = new THREE.MeshStandardMaterial({ roughness: 0.34, metalness: 0.1, envMap: glanz, envMapIntensity: 0.35 });
  const murmelMat = new THREE.MeshStandardMaterial({ roughness: 0.1, metalness: 0.18, envMap: glanz, envMapIntensity: 0.9 });
  const wolkenMat = new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#c9dfe6", emissiveIntensity: 0.6, roughness: 1, flatShading: true });
  const lampenMat = leuchtMaterial(FARBE.lampe, 0.35);
  const lampionMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, emissive: "#ff9a45", emissiveIntensity: 0.06 });
  const abendlicht = [0, 1].map(() => new THREE.PointLight("#ffb765", 0, 16, 1.4));
  scene.add(...abendlicht);

  // ---- veränderlicher Zustand -------------------------------------------------------------------------------------
  const regie = new Regie(stage, { teilchen: 110 });
  const ruhig = () => reducedMotion();
  /** Garten und Bühne (hängen nur an der Breite) und die Maschine selbst */
  let umgebung = new THREE.Group();
  let gebaut = new THREE.Group();
  scene.add(umgebung, gebaut);
  let masse: Masse = massVon(8);
  let schlaege = 8;
  let floete: Floete = "keine";
  const klaenge = new Map<string, Klang>();
  let lampions: Lampion[] = [];
  let laternen: THREE.Vector3[] = [];
  let abend = 0;
  let winkel = 0; // angezeigte Stellung der Walze in Schlägen
  let ziel = 0;
  let murmeln: Murmel[] = [];
  let stiftListe: { key: string; start: number; geboren: number }[] = [];
  let noten: { p: THREE.Vector3; farbe: THREE.Color; seit: number; gross: number; w: number }[] = [];
  let liftWeg = 0;
  let spieltBis = 0;
  let letztes = 0;
  let aussehen: Figur = "nutrotto";
  let figur: Kurbelfigur | null = null;
  let haltung: MusikPose = "ruhe";
  let haltungSeit = 0;
  /** Netze, die sich bewegen (entstehen in `bauen`) */
  let teile: {
    walze: THREE.Group; stifte: THREE.InstancedMesh; koepfe: THREE.InstancedMesh; staebe: THREE.InstancedMesh | null; rand: THREE.InstancedMesh | null; schrauben: THREE.InstancedMesh | null; murmeln: THREE.InstancedMesh; becher: THREE.InstancedMesh;
    noten: THREE.InstancedMesh; glut: THREE.InstancedMesh; lampions: THREE.InstancedMesh; kurbel: THREE.Object3D; zwischen: THREE.Object3D; turmrad: THREE.Object3D; kleinrad: THREE.Object3D;
  } | null = null;

  const o = new THREE.Object3D();
  const farbe = new THREE.Color();
  const HELL = new THREE.Color("#fff6d2");
  const setze = (netz: THREE.InstancedMesh, i: number) => { o.updateMatrix(); netz.setMatrixAt(i, o.matrix); };
  const weg = (netz: THREE.InstancedMesh, i: number) => { o.position.set(0, -50, 0); o.quaternion.identity(); o.scale.setScalar(0.0001); setze(netz, i); };
  function instanzen(geo: THREE.BufferGeometry, mat: THREE.Material, zahl: number, { bunt = false, schatten = false } = {}): THREE.InstancedMesh {
    const netz = new THREE.InstancedMesh(geo, mat, Math.max(1, zahl));
    netz.frustumCulled = false;
    netz.castShadow = schatten;
    netz.receiveShadow = schatten;
    for (let i = 0; i < netz.count; i++) { weg(netz, i); if (bunt) netz.setColorAt(i, farbe.set("#ffffff")); }
    gebaut.add(netz);
    return netz;
  }

  const abStimmung = stimmung(stage, {
    bei: (a) => {
      abend = a;
      lampenMat.emissiveIntensity = a ? 1.5 : 0.35;
      lampionMat.emissiveIntensity = a ? 0.55 : 0.06;
      for (const l of abendlicht) l.intensity = a ? 13 : 0;
      wolkenMat.emissive.set(a ? "#5b6796" : "#c9dfe6");
      zeige();
    },
  });

  // ---- Aufbau -----------------------------------------------------------------------------------------------------
  function baueUmgebung(mitLampions: boolean) {
    umgebung.removeFromParent();
    raeume(umgebung);
    umgebung = new THREE.Group();
    scene.add(umgebung);
    const [holz, messing, licht] = [new Bau(), new Bau(), new Bau()];
    garten(holz, (masse.rechts - masse.links) / 2);
    const auf = buehne(holz, messing, licht, masse, mitLampions);
    lampions = auf.lampions;
    laternen = auf.laternen.map((p) => V(...p));
    for (const p of laternen) licht.rohr(0.16, 0.16, 0.3, FARBE.lampe, { p: [p.x, p.y, p.z] }, 10);
    const lampen = licht.netz(lampenMat);
    lampen.castShadow = false;
    const himmel = wolken().netz(wolkenMat);
    himmel.castShadow = false;
    const boden = wiese(150, 110, holzMat, { hoehe: (_, z) => (z < -12 ? Math.min(5, (-12 - z) * 0.16) : 0), feld: 2.4 });
    boden.position.set(0, -0.7, -18);
    umgebung.add(holz.netz(holzMat), messing.netz(messingMat), lampen, himmel, boden);
    abendlicht.forEach((l, i) => l.position.copy(laternen[i]).add(V(i ? -0.5 : 0.5, 0.7, 0.9)));
  }
  /** Walze mit den Linien der Schläge und Takte */
  function baueRolle(rolle: THREE.Group, jeTakt: number) {
    for (const alt of rolle.children.filter((kind) => !(kind as THREE.InstancedMesh).isInstancedMesh)) { raeume(alt); rolle.remove(alt); }
    const [holz, messing] = [new Bau(), new Bau()];
    walze(holz, messing, masse.halb * 2 + 0.2, schlaege, jeTakt);
    rolle.add(holz.netz(holzMat), messing.netz(messingMat));
  }
  function bauen(spalten: Spalte[], jeTakt: number) {
    figur?.dispose();
    figur = null;
    gebaut.removeFromParent();
    raeume(gebaut);
    gebaut = new THREE.Group();
    scene.add(gebaut);
    klaenge.clear();
    murmeln = [];
    noten = [];
    const { plaetze, breite } = verteile(spalten);
    masse = massVon(breite);
    const toene = spalten.filter((s) => s.art === "ton");
    const [tief, hoch] = toene.length ? [toene[0].pitch, toene[toene.length - 1].pitch] : [0, 1];
    const staebe = new Map<string, StabLage>();
    for (const s of toene) staebe.set(s.key, stabLage(plaetze.get(s.key)!.x, s.pitch, tief, hoch));

    // Vor den Pfeifen der Flöte hängen keine Lampions
    const art = `${breite}|${floete === "wichtig"}`;
    if (art !== umgebung.name) { baueUmgebung(floete !== "wichtig"); umgebung.name = art; }

    const [holz, messing] = [new Bau(), new Bau()];
    gestell(holz, messing, masse, spalten, plaetze, staebe, floete !== "keine");
    gebaut.add(holz.netz(holzMat), messing.netz(messingMat));
    const rolle = new THREE.Group();
    rolle.position.set(0, WALZE.y, WALZE.z);
    baueRolle(rolle, jeTakt);
    gebaut.add(rolle);
    const stifte = instanzen(new THREE.CylinderGeometry(0.055, 0.08, 0.2, 10), knopfMat, STIFTE);
    const koepfe = instanzen(new THREE.SphereGeometry(0.15, 14, 10), lackMat, STIFTE, { bunt: true, schatten: true });
    rolle.add(stifte, koepfe);

    // Klangstäbe mit Messingschrauben
    let stabNetz: THREE.InstancedMesh | null = null;
    let schrauben: THREE.InstancedMesh | null = null;
    let rand: THREE.InstancedMesh | null = null;
    if (toene.length) {
      stabNetz = instanzen(stabGeometrie(), lackMat, toene.length, { bunt: true, schatten: true });
      rand = instanzen(stabGeometrie(), new THREE.MeshBasicMaterial({ color: "#fff3c4", toneMapped: false }), toene.length);
      schrauben = instanzen(new THREE.SphereGeometry(0.085, 12, 8), knopfMat, toene.length * 2);
    }
    let nr = 0;
    for (const s of spalten) {
      const platz = plaetze.get(s.key)!;
      const stab = staebe.get(s.key);
      const k: Klang = { platz, stab, farbe: new THREE.Color(farbeVon(s.key)), treffer: stab?.treffer ?? trommelTreffer(platz.x, s.art as "gross" | "klein"), nr: stab ? nr++ : -1, hit: -1e9, kraft: 3, an: false, los: -1e9 };
      if (!stab && s.art !== "ton") {
        const t = TROMMEL[s.art];
        const g = new THREE.Group();
        g.add(trommel(s.art).netz(holzMat));
        g.position.set(platz.x, t.y, t.z);
        g.rotation.x = t.kipp;
        gebaut.add(g);
        k.trommel = g;
      }
      klaenge.set(s.key, k);
    }
    stiftListe = stiftListe.filter((s) => klaenge.has(s.key));
    // Namen vorn am Stabbett; auf schmalen Bildschirmen höher, damit sie lesbar bleiben
    gebaut.add(namensbrett(spalten, plaetze, breite, element.clientWidth < 520 ? 0.72 : 0.6));

    // Räder: Kurbelrad, Zwischenrad zur Walze, zwei Räder am Turm
    const dreh = (b: Bau, x: number, y: number, z: number) => { const g = new THREE.Group(); g.add(b.netz(holzMat)); g.position.set(x, y, z); gebaut.add(g); return g; };
    const kb = rad(RAD.gross.r, RAD.gross.n, FARBE.rot, FARBE.creme);
    kb.rohr(0.05, 0.05, 0.3, FARBE.messing, { p: [GRIFF, 0, 0.2], r: [Math.PI / 2, 0, 0] }, 8).rohr(0.1, 0.1, 0.26, FARBE.holzDunkel, { p: [GRIFF, 0, 0.36], r: [Math.PI / 2, 0, 0] }, 12);
    const kurbel = dreh(kb, masse.rad, 2.12, 1.42);
    const zwischen = dreh(rad(RAD.zwischen.r, RAD.zwischen.n, FARBE.messing, FARBE.holz), masse.rad + 0.42, 2.12 + Math.sqrt((RAD.gross.r + RAD.zwischen.r) ** 2 - 0.42 ** 2), 1.42);
    const turmrad = dreh(rad(RAD.turm.r, RAD.turm.n, FARBE.messing, FARBE.rot), masse.turm - 0.18, 1.5, TURM.z + 0.42);
    const kleinrad = dreh(rad(RAD.klein.r, RAD.klein.n, FARBE.petrol, FARBE.creme), masse.turm + 0.3, 1.5 + Math.sqrt((RAD.turm.r + RAD.klein.r) ** 2 - 0.48 ** 2), TURM.z + 0.42);

    // Schein: je Klang ein Fleck, dazu Lampions und Laternen (nur am Abend); additiv, die Farbe gibt die Stärke
    const vorlage = schein("#ffffff", 1, 1);
    const glut = instanzen(vorlage.geometry, vorlage.material, spalten.length + lampions.length + laternen.length, { bunt: true });
    glut.renderOrder = 3;
    teile = {
      walze: rolle, stifte, koepfe, staebe: stabNetz, rand, schrauben, kurbel, zwischen, turmrad, kleinrad, glut,
      murmeln: instanzen(new THREE.SphereGeometry(R_MURMEL, 22, 16), murmelMat, POOL + spalten.length, { bunt: true, schatten: true }),
      becher: instanzen(new Bau().quader(0.62, 0.08, 0.5, FARBE.messing, {}, 0.03).quader(0.62, 0.16, 0.05, FARBE.messing, { p: [0, 0.05, 0.24] }, 0.02).geometrie(), messingMat, BECHER, { schatten: true }),
      noten: instanzen(notenGeometrie(), new THREE.MeshBasicMaterial({ toneMapped: false }), NOTEN, { bunt: true }),
      lampions: instanzen(lampionGeometrie(), lampionMat, lampions.length, { bunt: true, schatten: true }),
    };
    lampions.forEach((l, i) => teile!.lampions.setColorAt(i, farbe.set(l.farbe)));
    setzeFigur();
    passe();
    if (bereit) zeige();
    else {
      const fertig = () => {
        if (zu) return;
        bereit = true;
        element.classList.add("is-da");
        zeige();
        regie.immer(bild);
      };
      bild();
      renderer.compileAsync(scene, stage!.camera).then(fertig, fertig);
    }
  }
  function setzeFigur() {
    figur?.dispose();
    figur = kurbelfigur(aussehen, masse.figur, 0.88, 0.8);
    gebaut.add(figur.gruppe);
  }

  /** Passt die Maschine in den freien Teil der Fläche; darüber und darunter sind Himmel, Markise und Wiese. */
  function passe() {
    const stil = getComputedStyle(element);
    const px = (name: string) => parseFloat(stil.getPropertyValue(name)) || 0;
    const h = element.clientHeight || 1;
    const frei = (h - px("--w-oben") - px("--w-unten")) / h;
    // Ganz zu sehen sind Boden bis Markise. Ist das Fenster flach, wird erst etwas verkleinert, dann oben angeschnitten: Namen, Stäbe und
    // Rinnen bleiben immer groß im Bild, und der Schnitt geht nach Möglichkeit nicht durch das Gesicht der Figur (`KOPF`). `sicht` ist die Höhe, die bei voller Breite ins Fenster passt.
    const ganz = floete === "wichtig" ? 6.25 : 5.35;
    const sicht = (h * frei * (masse.rechts - masse.links)) / (element.clientWidth || 1);
    const hoehe = Math.min(ganz, Math.max(2.7, Math.min(KOPF, sicht * 1.3), sicht * 1.3 - 0.6));
    const mitte = -0.375 + 0.32 * ((ganz - hoehe) / (ganz - 2.7)) + hoehe / 2;
    // Die Bühne rechnet mit mindestens 35 % freier Höhe; bei weniger wird der Kasten entsprechend höher.
    const halb = (hoehe * Math.max(1, 0.35 / Math.max(0.12, frei))) / 2;
    figur?.platzOben(hoehe > 4.7);
    stage!.fit(new THREE.Box3(V(masse.links, mitte - halb, 0.6), V(masse.rechts, mitte + halb, 2.6)), BLICK, 0);
  }

  // ---- Murmeln ----------------------------------------------------------------------------------------------------
  const KURVE: Record<Art, (u: number) => number> = { gleich: verlauf.gleich, an: verlauf.an, fall: (u) => u * (0.3 + 0.7 * u), bogen: verlauf.gleich };
  function bahn(e: Einsatz): Murmel | null {
    const k = klaenge.get(e.key);
    if (!k) return null;
    const T = e.at;
    const t0 = T - FLUG_MS;
    const [P0, P1] = rinneVon(k.platz, k.treffer);
    // Laute Töne: große Murmeln, leise Töne: kleine
    const g = 0.7 + 0.11 * e.vel;
    const wege: Stueck[] = [];
    let von = P0.clone();
    let jetzt = t0;
    const zu = (nach: THREE.Vector3, bis: number, art: Art = "gleich", g1 = g) => { wege.push({ t0: jetzt, t1: bis, a: von, b: nach, art, g0: wege.length ? wege[wege.length - 1].g1 : g, g1 }); von = nach; jetzt = bis; };
    zu(P0.clone(), t0 + FLUG_MS * 0.1);
    zu(P1, t0 + FLUG_MS * 0.45, "an");
    zu(k.treffer.clone(), T, "fall");
    // Kleiner Hüpfer über die Kante, hinter dem Namensbrett hinunter und darunter nach vorn: Kein Name wird verdeckt.
    const schmal = Math.min(g, 0.62);
    zu(V(k.platz.x, NAMEN.oben + 0.12, NAMEN.spalt), T + 270, "bogen", schmal);
    zu(V(k.platz.x, RINNE.y, NAMEN.spalt), T + 400, "fall", schmal);
    zu(V(k.platz.x, RINNE.y, RINNE.z), T + 520, "gleich", Math.min(g, 0.85));
    const rolle = (nach: THREE.Vector3) => zu(nach, jetzt + (von.distanceTo(nach) / TEMPO) * 1000);
    rolle(V(masse.turm, RINNE.y, RINNE.z));
    rolle(V(masse.turm, RINNE.y, TURM.z));
    zu(V(masse.turm, TURM.oben, TURM.z), jetzt + LIFT_MS);
    rolle(V(masse.turm, RUECKLAUF.rechts, RUECKLAUF.z));
    rolle(V(-masse.halb + 0.3, RUECKLAUF.links, RUECKLAUF.z));
    zu(V(-masse.halb + 0.03, RUECKLAUF.links - 0.5, RUECKLAUF.z), jetzt + 240, "an", 0);
    return { wege, start: t0, ende: jetzt, farbe: k.farbe, einsatz: e, getroffen: false };
  }
  function lage(m: Murmel, jetzt: number, ort: THREE.Vector3): number {
    if (jetzt < m.start || jetzt >= m.ende) return -1;
    const s = m.wege.find((w) => jetzt < w.t1) ?? m.wege[m.wege.length - 1];
    const u = Math.max(0, (jetzt - s.t0) / Math.max(1, s.t1 - s.t0));
    ort.lerpVectors(s.a, s.b, KURVE[s.art](u));
    if (s.art === "bogen") ort.y += 1.5 * u * (1 - u);
    return s.g0 + (s.g1 - s.g0) * u;
  }

  /** Der Klangstab federt und leuchtet auf, Funken und eine Note steigen hoch (laut: kräftiger). */
  function triff(key: string, vel: number, mitFloete: boolean, jetzt: number) {
    const k = klaenge.get(key);
    if (!k) return;
    k.hit = jetzt;
    k.kraft = vel;
    if (ruhig()) return;
    const ort = k.treffer.clone().add(V(0, 0.1, 0.1));
    regie.teilchen.wirf("funken", ort, { zahl: 3 + vel * 2, mass: 1.1 + vel * 0.12, farbe: "#ffe08a" });
    const oben = mitFloete && floete !== "keine" && k.stab ? V(k.platz.x, pfeifeOben({ pitch: Number(key.slice(1)) } as Spalte, toeneDa()), -0.9) : null;
    if (oben) regie.teilchen.wirf("rauch", oben, { zahl: 6, mass: 1.6 });
    noten.push({ p: oben ?? ort.clone().add(V(0.15, 0.25, 0.2)), farbe: k.farbe, seit: jetzt, gross: 0.75 + vel * 0.12, w: Math.random() * 6 });
    if (noten.length > NOTEN) noten.shift();
  }
  const toeneDa = () => [...klaenge.keys()].filter((key) => key[0] === "t").map((key) => ({ pitch: Number(key.slice(1)) }) as Spalte);

  // ---- ein Bild ---------------------------------------------------------------------------------------------------
  /** Hält die volle Bildrate noch mindestens `ms` lang. */
  function treibe(ms: number) {
    const jetzt = performance.now();
    if (ruhig() || spieltBis - jetzt > ms * 0.5) return;
    spieltBis = jetzt + ms;
    void regie.fahre(ms, () => {}, { name: "spiel" });
  }
  /** Nach einer Änderung: sofort zeichnen, wenn sich sonst nichts bewegt (reduzierte Bewegung). */
  function zeige() {
    if (!bereit) return;
    if (ruhig()) { bild(); stage!.render(); } else treibe(250);
  }
  function bild() {
    const T = teile;
    if (!T || !figur) return;
    const jetzt = performance.now();
    const dt = Math.min(0.1, letztes ? (jetzt - letztes) / 1000 : 0.016);
    letztes = jetzt;
    const still = ruhig();
    // Walze und Räder
    if (still) winkel = ziel;
    else if (winkel !== ziel) { winkel += (ziel - winkel) * Math.min(1, dt * 14); if (Math.abs(ziel - winkel) < 0.002) winkel = ziel; else treibe(200); }
    T.walze.rotation.x = (winkel * Math.PI * 2) / Math.max(1, schlaege);
    const wk = -winkel * KURBEL;
    T.kurbel.rotation.z = wk;
    T.zwischen.rotation.z = greift(wk, RAD.gross.n, RAD.zwischen.n, Math.atan2(T.zwischen.position.y - T.kurbel.position.y, 0.42));
    // Stifte wachsen, wenn sie dazukommen
    const alpha = (Math.PI * 2) / Math.max(1, schlaege);
    T.stifte.count = T.koepfe.count = Math.max(1, Math.min(STIFTE, stiftListe.length));
    if (!stiftListe.length) { weg(T.stifte, 0); weg(T.koepfe, 0); }
    stiftListe.forEach((s, i) => {
      if (i >= STIFTE) return;
      const w = still ? 1 : verlauf.feder(Math.min(1, Math.max(0, (jetzt - s.geboren) / 320)));
      const phi = s.start * alpha - LESEWINKEL;
      const [y, z] = [Math.sin(phi), Math.cos(phi)];
      const k = klaenge.get(s.key)!;
      o.quaternion.setFromUnitVectors(V(0, 1, 0), V(0, y, z));
      o.scale.setScalar(Math.max(0.0001, w));
      o.position.set(k.platz.x, y * (WALZE.r + 0.09 * w), z * (WALZE.r + 0.09 * w));
      setze(T.stifte, i);
      o.position.set(k.platz.x, y * (WALZE.r + 0.23 * w), z * (WALZE.r + 0.23 * w));
      setze(T.koepfe, i);
      T.koepfe.setColorAt(i, k.farbe);
    });
    // Murmeln: unterwegs und wartend in ihren Schalen
    let unterwegs = false;
    const ort = V(0, 0, 0);
    for (let i = 0; i < POOL; i++) {
      const m = murmeln[i];
      const g = m ? lage(m, jetzt, ort) : -1;
      if (m && jetzt < m.ende) unterwegs = true;
      if (m && !m.getroffen && jetzt >= m.einsatz.at) { m.getroffen = true; if (jetzt - m.einsatz.at < 300) triff(m.einsatz.key, m.einsatz.vel, !!m.einsatz.floete, jetzt); }
      if (m && jetzt >= m.start && jetzt < m.start + 200) klaenge.get(m.einsatz.key)!.los = m.start;
      if (g <= 0) { weg(T.murmeln, i); continue; }
      o.position.copy(ort);
      o.quaternion.identity();
      o.scale.setScalar(g);
      setze(T.murmeln, i);
      T.murmeln.setColorAt(i, m.farbe);
    }
    // Klangstäbe federn und leuchten
    let i = 0;
    for (const k of klaenge.values()) {
      const alter = (jetzt - k.hit) / 1000;
      const welle = !still && alter < 0.9 ? Math.exp(-alter * 5.5) * (0.6 + k.kraft * 0.14) : 0;
      const hub = Math.cos(alter * 40) * welle;
      const hell = Math.max(k.an ? 0.75 : 0, still ? 0 : Math.max(0, 1 - alter * 1.7));
      if (alter < 0.9) treibe(200);
      if (k.stab && T.staebe && T.schrauben) {
        o.position.copy(k.stab.mitte).addScaledVector(stabNormale, -0.09 * hub);
        o.quaternion.setFromAxisAngle(V(1, 0, 0), 0.05 * hub).multiply(stabDrehung);
        o.scale.set(k.platz.w * 0.72, 1, k.stab.laenge);
        setze(T.staebe, k.nr);
        T.staebe.setColorAt(k.nr, farbe.copy(k.farbe).lerp(HELL, hell * 0.03).multiplyScalar((abend ? 0.8 : 0.67) + hell * 0.12));
        const [mitte, dreh] = [o.position.clone(), o.quaternion.clone()];
        // Beim Klang liegt ein heller Rand um den Stab, die Tonfarbe bleibt
        if (hell > 0 && T.rand) {
          o.position.addScaledVector(stabNormale, -0.06);
          o.scale.set(k.platz.w * 0.72 + 0.2 * hell, 0.7, k.stab.laenge + 0.2 * hell);
          setze(T.rand, k.nr);
        } else if (T.rand) weg(T.rand, k.nr);
        for (const s of [-1, 1]) {
          o.position.copy(mitte).add(V(0, 0.13, s * 0.3 * k.stab.laenge).applyQuaternion(dreh));
          o.scale.set(1, 0.6, 1);
          setze(T.schrauben, k.nr * 2 + (s > 0 ? 1 : 0));
        }
      }
      if (k.trommel) { const f = 1 - 0.09 * hub; k.trommel.scale.set(1 + 0.035 * hub, f, 1 + 0.035 * hub); }
      // Die nächste Murmel rückt in die Schale nach
      const [P0] = rinneVon(k.platz, k.treffer);
      const neu = still ? 1 : verlauf.feder(Math.min(1, Math.max(0, (jetzt - k.los - 330) / 300)));
      o.position.copy(P0);
      o.quaternion.identity();
      o.scale.setScalar(Math.max(0.0001, neu * 0.94));
      setze(T.murmeln, POOL + i);
      T.murmeln.setColorAt(POOL + i, k.farbe);
      // Schein
      o.position.copy(k.treffer).add(V(0, 0.05, 0.35));
      o.scale.setScalar((k.stab ? 0.75 + k.platz.w * 0.75 : 1.7) * (0.85 + k.kraft * 0.06));
      setze(T.glut, i);
      T.glut.setColorAt(i, farbe.copy(k.farbe).multiplyScalar(hell * 0.18));
      i++;
    }
    // Lampions schaukeln, am Abend leuchten sie
    const s = jetzt / 1000;
    lampions.forEach((l, j) => {
      o.position.copy(l.ort);
      o.rotation.set(still ? 0 : Math.sin(s * 1.1 + j) * 0.05, 0, still ? 0 : Math.sin(s * 0.9 + j * 1.7) * 0.08);
      o.scale.setScalar(1);
      setze(T.lampions, j);
      o.position.y -= 0.52;
      o.position.z += 0.3;
      o.rotation.set(0, 0, 0);
      o.scale.setScalar(1.15);
      setze(T.glut, i);
      T.glut.setColorAt(i++, farbe.set(l.farbe).lerp(farbe.clone().set("#ffb050"), 0.5).multiplyScalar(abend * 0.42));
    });
    for (const l of laternen) {
      o.position.copy(l).add(V(0, 0, 0.3));
      o.scale.setScalar(1.5);
      setze(T.glut, i);
      T.glut.setColorAt(i++, farbe.set("#ffbe62").multiplyScalar(abend * 0.65));
    }
    // Aufsteigende Noten
    noten = noten.filter((n) => jetzt - n.seit < 1300);
    for (let j = 0; j < NOTEN; j++) {
      const n = noten[j];
      if (!n) { weg(T.noten, j); continue; }
      const u = (jetzt - n.seit) / 1300;
      o.position.copy(n.p).add(V(Math.sin(u * 7 + n.w) * 0.16, 1.7 * verlauf.aus(u), 0.35));
      o.rotation.set(0, 0, Math.sin(u * 7 + n.w) * 0.22);
      o.scale.setScalar(n.gross * Math.min(1, u * 7) * (1 - verlauf.an(u)));
      setze(T.noten, j);
      T.noten.setColorAt(j, n.farbe);
    }
    // Becher im Turm laufen mit den Murmeln
    if (unterwegs) { liftWeg += (dt * 1000) / LIFT_MS; treibe(200); }
    for (let j = 0; j < BECHER; j++) {
      const f = (j / BECHER + liftWeg) % 1;
      o.position.set(masse.turm, RINNE.y - R_MURMEL - 0.06 + f * (TURM.oben - RINNE.y), TURM.z);
      o.quaternion.identity();
      o.scale.setScalar(Math.min(1, f * 12, (1 - f) * 12) || 0.001);
      setze(T.becher, j);
    }
    const wt = -liftWeg * 7;
    T.turmrad.rotation.z = wt;
    T.kleinrad.rotation.z = greift(wt, RAD.turm.n, RAD.klein.n, Math.atan2(T.kleinrad.position.y - T.turmrad.position.y, 0.48));
    for (const netz of [T.stifte, T.koepfe, T.staebe, T.rand, T.schrauben, T.murmeln, T.becher, T.noten, T.glut, T.lampions])
      if (netz) { netz.instanceMatrix.needsUpdate = true; if (netz.instanceColor) netz.instanceColor.needsUpdate = true; }
    // Figur an der Kurbel
    const griff = T.kurbel.position.clone().add(V(Math.cos(wk) * GRIFF, Math.sin(wk) * GRIFF, 0.36));
    figur.stelle(jetzt, haltung, haltungSeit, griff, winkel, still);
    if (haltung !== "ruhe") treibe(200);
  }

  let plan = "";
  let teilung = "";
  return {
    planen(spalten, neu, jeTakt, mitFloete) {
      const [neuerPlan, neueTeilung] = [`${spalten.map((s) => s.key).join()}|${mitFloete}`, `${neu}|${jeTakt}`];
      if (neuerPlan === plan && neueTeilung === teilung) return;
      schlaege = neu;
      floete = mitFloete;
      if (neuerPlan !== plan) bauen(spalten, jeTakt);
      else if (teile) { baueRolle(teile.walze, jeTakt); zeige(); }
      plan = neuerPlan;
      teilung = neueTeilung;
    },
    stifte(list) {
      const jetzt = performance.now();
      const alt = stiftListe;
      stiftListe = list.filter((s) => klaenge.has(s.key)).map((s) => ({ ...s, geboren: alt.find((a) => a.key === s.key && Math.abs(a.start - s.start) < 1e-6)?.geboren ?? jetzt }));
      treibe(400);
      zeige();
    },
    stellung(neu) {
      if (neu === ziel) return;
      ziel = neu;
      zeige();
    },
    einsaetze(list) {
      if (ruhig()) return;
      const jetzt = performance.now();
      for (const e of list) {
        const m = bahn(e);
        if (!m) continue;
        // freier Platz oder die Murmel, die als erste fertig wäre
        let platz = murmeln.findIndex((x) => x.ende < jetzt);
        if (platz < 0) platz = murmeln.length < POOL ? murmeln.length : murmeln.reduce((best, x, i) => (x.ende < murmeln[best].ende ? i : best), 0);
        murmeln[platz] = m;
      }
      treibe(400);
    },
    leeren() {
      murmeln = [];
      noten = [];
      for (const k of klaenge.values()) k.an = false;
      zeige();
    },
    leuchten(key) {
      const jetzt = performance.now();
      for (const [name, k] of klaenge) {
        const an = name === key;
        // Angetippte Taste: ohne Murmel, der Stab federt trotzdem
        if (an && !k.an && jetzt - k.hit > 150 && !murmeln.some((m) => m.einsatz.key === name && Math.abs(m.einsatz.at - jetzt) < 150)) triff(name, 3, false, jetzt);
        k.an = an;
      }
      zeige();
    },
    figur(neu) {
      if (neu === aussehen) return;
      aussehen = neu;
      if (!teile) return;
      setzeFigur();
      passe();
      zeige();
    },
    pose(neu) {
      if (neu === haltung) return;
      haltung = neu;
      haltungSeit = performance.now();
      if (neu === "jubel") for (let i = 0; i < 9; i++) regie.teilchen.wirf("konfetti", V((i / 4 - 1) * masse.halb, 3.6 + (i % 2) * 0.7, 1.9), { zahl: 11, mass: 1.9 });
      zeige();
    },
    passe() {
      // Hat sich die Fläche geändert, zeichnet die Bühne im selben Bild ohnehin neu: hier nur einpassen
      const alt = renderer.getSize(new THREE.Vector2());
      const folgt = alt.x !== element.clientWidth || alt.y !== element.clientHeight;
      const war = bereit;
      if (folgt) bereit = false;
      passe();
      bereit = war;
      if (!folgt) zeige();
    },
    dispose() {
      zu = true;
      bereit = false;
      element.classList.remove("is-da");
      abStimmung();
      regie.dispose();
      glanz.dispose();
      stage.dispose();
    },
  };
}

/** Gibt Geometrien und Bilder eines Aufbaus frei; die gemeinsamen Materialien bleiben. */
function raeume(gruppe: THREE.Object3D) {
  gruppe.traverse((kind) => {
    const m = kind as THREE.Mesh;
    m.geometry?.dispose();
    if ((m as unknown as THREE.InstancedMesh).isInstancedMesh) (m as unknown as THREE.InstancedMesh).dispose();
    const mat = m.material as THREE.MeshBasicMaterial | undefined;
    if (mat?.isMeshBasicMaterial) { mat.map?.dispose(); mat.dispose(); }
  });
}
