import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { createState } from "../../../course/engine";
import {
  turtle as turtleWorld,
  worldTarget,
  type TurtleSetup,
  type TurtleState,
} from "../../../course/universes/turtle";
import type { UniverseViewProps } from "./UniverseView";
import { Regie, stimmung, verlauf, weltMaterial } from "../welt";
import Turtle2D from "./Turtle2D";
import { createStage, type Stage } from "./stage3d";
import { buildRider, buildTurtle, FLOSSE_WEIT, MODELL_LAENGE, spitze, type Rider, type TurtleModel } from "./turtle3d";
import { farbeVon, Linien, REIHE, Zielspur } from "./turtleLinien";
import { KOPF, KOPFHOEHE, LAENGE, laufFeld, RAND, rahmen, schwenk, strichbreite, umriss, wunsch, ZAUN_ABSTAND, type Ausschnitt, type Rahmen } from "./turtlePlan";
import { Ufer } from "./turtleUfer";

/**
 * Abbildung Zeichenfläche -> Szene (1 Einheit = 1 Schritt): Papier-x -> x, Papier-y -> -z ("oben" ist hinten), Höhe -> y.
 * Blickrichtung h (Grad, 0 = oben, im Uhrzeigersinn) zeigt nach (sin h, 0, -cos h). Das Modell schaut nach -z, also rotation.y = -h.
 * Die Position der Schildkröte ist die Spitze ihres Pinsels.
 */
const VIEW = new THREE.Vector3(0, 1.5, 0.7);
/** Verkürzung der Tiefe durch den Blick von schräg oben */
const STAUCH = VIEW.y / VIEW.length();
/** Weg einer Paddelbewegung in dp */
const PADDELWEG = 9;

type Pose = { x: number; y: number; heading: number };
interface World {
  stage: Stage;
  regie: Regie;
  /** Beim nächsten Bild neu zeichnen, samt Schatten: mehrere Anlässe im selben Bild ergeben EINE Zeichnung */
  zeichne: () => void;
  /** Kamera wurde bewegt: vor dem nächsten Bild Messlatten und Schildkröte anpassen */
  neuMessen: boolean;
  /** Sichtbarer Teil des Bodens, in dem die Schildkröte ganz zu sehen ist */
  sicht: Ausschnitt | undefined;
  ufer: Ufer;
  linien: Linien;
  spur: Zielspur;
  turtle: TurtleModel;
  rider: Rider;
  /** Ring im Sand unter dem gehobenen Pinsel: Hier steht die Schildkröte. */
  ring: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  /** Der Jubel für das erreichte Bild lief schon (bis zum nächsten Neustart nur einmal). */
  cheered: boolean;
  /** Umriss, auf den der Ausschnitt zuletzt eingestellt wurde */
  blick: Ausschnitt | null;
  rahmen: Rahmen | null;
  /** Die Kamera wird gerade neu eingestellt: Zwischenbilder auslassen */
  richtet: boolean;
  pose: Pose;
  /** Neigung in der Kurve, -1 bis 1 */
  neigung: number;
  lift: number;
  /** Gelaufener Weg in dp: Takt der Beine */
  weg: number;
}

const tmp = new THREE.Vector3();
const richtung = new THREE.Vector3();
/** Punkt der Sandebene unter einem Bildpunkt (NDC) */
function amBoden(camera: THREE.Camera, x: number, y: number): [number, number] {
  tmp.set(x, y, -1).unproject(camera);
  camera.getWorldDirection(richtung);
  tmp.addScaledVector(richtung, -tmp.y / richtung.y);
  return [tmp.x, -tmp.z];
}

export default function TurtleView(props: UniverseViewProps) {
  const { task, state, speed, onAnimationBusyChange, onReady } = props;
  const host = useRef<HTMLDivElement>(null);
  const world = useRef<World | null>(null);
  const shown = useRef<{ state: TurtleState; steps: number; status: string } | null>(null);
  const speedRef = useRef(speed);
  speedRef.current = speed;
  const [fallback, setFallback] = useState(false);
  const setup = task.universeSetup as TurtleSetup;
  const target = useMemo(() => worldTarget(setup), [setup]);
  const initial = useMemo(() => createState(task).universe as TurtleState, [task]);
  const current = (state.universe ?? initial) as TurtleState;

  // Alles, was von Größe und Ausschnitt abhängt: Kamera, Ufer, Messlatten, Strichbreite, Größe der Schildkröte
  const setPose = (w: World, p: Pose, lean = 0) => {
    w.pose = p;
    w.neigung = lean;
    const k = w.turtle.group.scale.x;
    const winkel = schwenk(p.x, p.y, p.heading, MODELL_LAENGE * k, laufFeld(p.x, p.y, w.rahmen?.dp ?? 1, setup.fence, w.sicht));
    const drehung = (-p.heading * Math.PI) / 180;
    spitze(winkel, tmp).multiplyScalar(k).applyAxisAngle(THREE.Object3D.DEFAULT_UP, drehung);
    w.turtle.group.position.set(p.x - tmp.x, 0, -p.y - tmp.z);
    w.turtle.group.rotation.y = drehung;
    if (setup.fence !== undefined) {
      // Neben dem Zaun legt sie die Flosse an.
      const { x, z } = w.turtle.group.position;
      const zaun = setup.fence + ZAUN_ABSTAND * (w.rahmen?.dp ?? 1);
      const [quer, laengs] = [Math.cos(drehung), Math.sin(drehung)];
      const [links, rechts] = [-1, 1].map((s) => {
        const weit = FLOSSE_WEIT * k;
        const ueber = Math.max(Math.abs(x + s * quer * weit), Math.abs(z - s * laengs * weit)) - zaun;
        return Math.min(1, Math.max(0, ueber / (3 * k) + 0.4));
      });
      w.turtle.anlegen(links, rechts);
    }
    w.ring.position.set(p.x, w.ring.position.y, -p.y);
    w.rider.steer(lean, p.heading);
    w.rider.holdPen(w.lift, winkel);
    w.stage.renderer.shadowMap.needsUpdate = true;
  };
  const messen = (w: World) => {
    const { stage, rahmen: r } = w;
    const flaeche = host.current;
    if (!r || !flaeche) return;
    const { clientWidth: b, clientHeight: h } = flaeche;
    stage.camera.updateMatrixWorld();
    // Beim Heranzoomen rücken die Messlatten an den Rand des Bildes nach.
    const px = (dp: number) => dp * r.s;
    const { sand } = r;
    const oben = parseFloat(getComputedStyle(flaeche).getPropertyValue("--w-oben")) || 0;
    const links = amBoden(stage.camera, -1 + (2 * px(RAND.links + RAND.latteLinks)) / b, 0)[0];
    const rechts = amBoden(stage.camera, 1 - (2 * px(RAND.rechts)) / b, 0)[0];
    const hoch = amBoden(stage.camera, 0, 1 - (2 * oben) / h)[1];
    const tief = amBoden(stage.camera, 0, -1 + (2 * px(RAND.unten + RAND.latteUnten)) / h)[1];
    const lupe = Math.max(1, stage.camera.zoom);
    w.ufer.messe(r, { links: Math.max(sand.minX, links), rechts: Math.min(sand.maxX, rechts), oben: Math.min(sand.maxY + (KOPF.hoch * r.dp) / lupe, hoch), unten: Math.max(sand.minY, tief) }, lupe);
    w.sicht = { minX: amBoden(stage.camera, -1, 0)[0], maxX: amBoden(stage.camera, 1, 0)[0], minY: amBoden(stage.camera, 0, -1)[1], maxY: hoch - KOPFHOEHE * r.dp };
  };
  const einrichten = (w: World) => {
    const flaeche = host.current;
    if (!flaeche?.clientWidth || !flaeche.clientHeight || !w.blick) return;
    const oben = parseFloat(getComputedStyle(flaeche).getPropertyValue("--w-oben")) || 0;
    const r = (w.rahmen = rahmen(wunsch(w.blick), flaeche.clientWidth, flaeche.clientHeight, oben, STAUCH, setup.fence !== undefined));
    const { stage } = w;
    w.ufer.stelle(r);
    w.spur.baue(r.dp);
    w.linien.breite = strichbreite(target, r.dp);
    w.linien.setze(shown.current?.state.lines ?? []);
    w.turtle.group.scale.setScalar((LAENGE * r.dp) / MODELL_LAENGE);
    w.ring.scale.setScalar(r.dp);
    w.ring.position.y = 0.6 * r.dp;
    w.richtet = true;
    stage.fit(new THREE.Box3(new THREE.Vector3(r.mx - r.breite / 2, 0, -r.my - r.hoehe / 2), new THREE.Vector3(r.mx + r.breite / 2, 0, -r.my + r.hoehe / 2)), VIEW, 0);
    w.richtet = false;
    stage.sonne.shadow.normalBias = 0.5 * r.dp;
    messen(w);
    setPose(w, w.pose);
  };

  // Die Welt einmal je Aufgabe aufbauen
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const stage = createStage(element, { background: "#ecd6a0", view: VIEW, projection: "orthographic", rotate: "tilt", randlos: true });
    if (!stage) {
      setFallback(true);
      return;
    }
    const { scene, renderer } = stage;
    // Die Bühne zeichnet beim Einpassen, bei Größenwechsel und Zoom selbst, oft mehrmals im selben Bild. Hier zeichnet nur `bild`.
    const zeichner = renderer.render.bind(renderer);
    let frei = false;
    renderer.render = (...x) => { if (frei) zeichner(...x); };
    let bestellt = 0;
    let gezeichnet: CSSNumberish | null = null;
    const bestelle = () => { bestellt ||= requestAnimationFrame(() => bild()); };
    /** Fläche und Leiste, für die zuletzt eingerichtet wurde; leer: noch gar nicht */
    let flaeche = "";
    const bild = (sofort = false) => {
      cancelAnimationFrame(bestellt);
      bestellt = 0;
      // Der Beobachter meldet sich gleich nach dem Start und zeichnet dann das erste Bild.
      if (!flaeche) return;
      // Höchstens eine Zeichnung je Bild: Regie, Figur und Zoom können gleichzeitig eine wollen.
      const jetzt = document.timeline.currentTime;
      if (!sofort && jetzt !== null && jetzt === gezeichnet) return bestelle();
      gezeichnet = jetzt;
      if (w.neuMessen) { w.neuMessen = false; messen(w); setPose(w, w.pose, w.neigung); }
      frei = true;
      stage.render();
      frei = false;
    };
    const zeichne = () => {
      renderer.shadowMap.needsUpdate = true;
      bestelle();
    };
    // Schatten nur neu rechnen, wenn sich die Schildkröte bewegt; das Wasser allein braucht das nicht.
    renderer.shadowMap.autoUpdate = false;
    const { shadow } = stage.sonne;
    shadow.map?.dispose(); // die Bühne hat schon einmal mit kleiner Karte gezeichnet
    shadow.map = null;
    shadow.mapSize.set(2048, 2048);
    const stoff = weltMaterial();
    const ufer = new Ufer(stoff, setup.fence);
    const linien = new Linien();
    const spur = new Zielspur(target, !!setup.colours);
    const turtle = buildTurtle(stoff);
    const regie = new Regie({ ...stage, render: () => bild() }, { teilchen: 130 });
    const rider = buildRider(turtle, { render: zeichne });
    const ring = new THREE.Mesh(new THREE.RingGeometry(3.4, 5.4, 26), new THREE.MeshBasicMaterial({ color: "#1f2a44", depthWrite: false, toneMapped: false }));
    ring.rotation.x = -Math.PI / 2;
    ring.add(new THREE.Mesh(new THREE.RingGeometry(5.4, 7, 26), new THREE.MeshBasicMaterial({ color: "#fff8ea", depthWrite: false, toneMapped: false })));
    for (const o of [ring, ...ring.children]) o.renderOrder = REIHE.linien + 1;
    scene.add(ufer.gruppe, spur.gruppe, linien.gruppe, ring, turtle.group);
    const start = initial;
    const w: World = { stage, regie, zeichne, neuMessen: false, sicht: undefined, ufer, linien, spur, turtle, rider, ring, cheered: false, blick: null, rahmen: null, richtet: false, pose: { x: start.x, y: start.y, heading: start.heading }, neigung: 0, lift: 0, weg: 0 };
    world.current = w;
    shown.current = null;
    const abmelden = stimmung({ ...stage, render: zeichne }, { bei: (abend) => { ufer.abend(abend); spur.baue(undefined, !!abend); } });
    regie.immer((zeit) => ufer.zeit(zeit % 4000));
    // Die Bühne leert dabei die Zeichenfläche: sofort neu zeichnen, sonst blitzt sie leer auf. Bleibt die Größe gleich (mehrere
    // Meldungen im selben Bild), gelten Einrichtung und Schatten weiter.
    const neuerRahmen = () => {
      const neu = `${element.clientWidth} ${element.clientHeight} ${getComputedStyle(element).getPropertyValue("--w-oben")}`;
      if (neu !== flaeche) einrichten(w);
      flaeche = neu;
      bild(true);
    };
    const beiZoom = () => { if (w.richtet) return; w.neuMessen = true; zeichne(); };
    const beobachter = new ResizeObserver(neuerRahmen);
    beobachter.observe(element);
    window.addEventListener("weltrand", neuerRahmen);
    stage.controls.addEventListener("change", beiZoom);
    onReady?.(true);
    return () => {
      cancelAnimationFrame(bestellt);
      beobachter.disconnect();
      window.removeEventListener("weltrand", neuerRahmen);
      stage.controls.removeEventListener("change", beiZoom);
      world.current = null;
      rider.figur.dispose();
      regie.dispose();
      spur.dispose();
      abmelden();
      stage.dispose();
      onReady?.(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [task]);

  // Neuen Stand zeigen, vom zuletzt gezeigten aus bewegt
  useEffect(() => {
    const w = world.current;
    if (!w) return;
    const to = current;
    const vorher = shown.current;
    const from = vorher?.state;
    const { regie, turtle, rider, linien, stage } = w;
    const neustart = !from || state.steps === 0;
    const uhren: number[] = [];

    const setLift = (lift: number) => {
      w.lift = lift;
      w.ring.visible = lift > 0.3;
    };
    const setFarbe = () => {
      turtle.penColour.color.set(farbeVon(to.colour));
      w.ring.material.color.set(farbeVon(to.colour));
    };
    const ruhe = () => {
      turtle.koerper.position.y = 0;
      turtle.koerper.rotation.set(0, 0, 0);
      turtle.schaue(0);
      turtle.paddle(w.weg, 0);
    };
    const merke = () => (shown.current = { state: structuredClone(to), steps: state.steps, status: state.status });

    // Der Ausschnitt ändert sich nur, wenn die Zeichnung deutlich über den Sand hinauswächst.
    const passeAn = () => {
      const u = umriss(target, to, setup.fence);
      const sand = w.rahmen?.sand;
      if (!neustart && sand && u.minX >= sand.minX && u.maxX <= sand.maxX && u.minY >= sand.minY && u.maxY <= sand.maxY) return;
      if (neustart && w.blick && (["minX", "maxX", "minY", "maxY"] as const).every((k) => w.blick![k] === u[k]) && stage.camera.zoom === 1) return;
      w.blick = u;
      einrichten(w);
    };

    // Jubel, wenn das Bild stimmt: erst kurz nach dem letzten Schritt (ein späterer Schritt nimmt ihn zurück)
    const geschafft = to.lines.length > 0 && turtleWorld.goal(to, setup, { output: [], variables: {}, steps: 0 }).length === 0;
    const feiere = () => {
      w.cheered = true;
      rider.figur.play("jubel");
      if (regie.ruhig) return;
      const gross = turtle.group.scale.x;
      // Konfetti rund um die Schildkröte, sie selbst und der Reiter bleiben frei
      const { x, z } = turtle.group.position;
      for (let i = 0; i < 6; i++) {
        const r = (i / 6) * Math.PI * 2 + 0.5;
        regie.teilchen.wirf("konfetti", [x + Math.cos(r) * 19 * gross, gross, z + Math.sin(r) * 19 * gross], { zahl: 8, mass: 14 * gross });
      }
      // Ein Funke läuft die fertige Zeichnung ab.
      let bis = -1;
      void regie.fahre(1700, (t) => {
        const n = Math.floor(t * 34);
        if (n > bis && n < 34) {
          bis = n;
          const stelle = (n / 34) * to.lines.length;
          const l = to.lines[Math.floor(stelle)];
          const u = stelle % 1;
          regie.teilchen.wirf("funken", [l.x1 + (l.x2 - l.x1) * u, gross, -(l.y1 + (l.y2 - l.y1) * u)], { zahl: 2, mass: 24 * gross });
        }
        turtle.koerper.position.y = Math.abs(Math.sin(t * Math.PI * 3)) * 2.2 * (1 - t);
        turtle.paddle(t * 26, 1 - t, 1);
        stage.renderer.shadowMap.needsUpdate = true;
      }, { kurve: verlauf.gleich, name: "freude" });
    };
    const reagiere = () => {
      if (neustart || !geschafft) w.cheered = false;
      if (neustart) return;
      if (state.status === "error" && vorher?.status !== "error") {
        // Nicht geschafft oder angehalten: Reiter legt den Kopf schief, die Schildkröte schüttelt den Kopf
        rider.figur.play("schief");
        void regie.fahre(1000, (t) => {
          turtle.schaue(Math.sin(t * Math.PI * 5) * 0.4 * (1 - t));
          stage.renderer.shadowMap.needsUpdate = true;
        }, { kurve: verlauf.gleich, name: "freude" });
      } else if (geschafft && !w.cheered) uhren.push(window.setTimeout(feiere, 450));
    };

    /** Nach einer Drehung bleibt der Reiter kurz in der Kurve geneigt (bei reduzierter Bewegung bis zum nächsten Schritt). */
    const richteAuf = () => {
      const n = w.neigung;
      if (n && !regie.ruhig) uhren.push(window.setTimeout(() => void regie.fahre(350, (t) => setPose(w, w.pose, n * (1 - t)), { name: "aufrichten" }), 900));
    };
    const nurStatus = !neustart && vorher?.steps === state.steps;
    if (nurStatus) {
      // Der Lauf ist zu Ende oder rechnet nur: In der Welt hat sich nichts bewegt, ein laufender Jubel läuft weiter.
      reagiere();
      merke();
      richteAuf();
      return () => uhren.forEach((u) => window.clearTimeout(u));
    }

    regie.halt();
    rider.figur.clear();
    ruhe();
    const kind = to.last.kind;
    const neigung = kind === "turn" && !neustart ? Math.sign(to.last.amount) * 0.85 : 0;
    const settle = () => {
      linien.setze(to.lines);
      setLift(to.pen ? 0 : 1);
      setFarbe();
      setPose(w, to, neigung);
    };
    if (neustart || kind === "start") {
      merke();
      passeAn();
      settle();
      w.zeichne();
      reagiere();
      return () => uhren.forEach((u) => window.clearTimeout(u));
    }
    passeAn();
    const weite = Math.abs(to.last.amount);
    const basis = kind === "move" ? 250 + Math.min(weite, 200) : kind === "turn" ? 250 + Math.min(weite, 180) / 1.8 : 250;
    const dauer = Math.min(450, basis) / Math.max(speedRef.current, 0.25);
    const waechst = to.lines.length === from.lines.length + 1;
    const hub = [w.lift, to.pen ? 0 : 1];
    const takt = w.weg;
    const gang = kind === "move" ? weite / (w.rahmen?.dp ?? 1) / PADDELWEG : kind === "turn" ? Math.min(weite, 360) / 14 : 0;
    const vor = kind === "move" ? Math.sign(to.last.amount) : 1;
    const gross = turtle.group.scale.x;
    merke();
    setFarbe();
    linien.setze(to.lines);
    if (waechst) linien.wachse(from.x, from.y);
    if (kind === "move" && weite > 0 && speedRef.current <= 2) {
      // Staub nur seitlich an den Hinterflossen, nie auf der Linie oder am Pinsel
      for (const s of [-1, 1]) {
        if (Math.abs(s * 8.5 - turtle.pen.position.x) < 7) continue;
        const [x, , z] = turtle.group.localToWorld(tmp.set(s * 8.5, 0.6, 4)).toArray();
        regie.teilchen.wirf("staub", [x, 0.6 * gross, z], { zahl: 4, mass: 6 * gross, farbe: "#f7e9c6" });
      }
    }
    onAnimationBusyChange(true);
    let fertig = false;
    const ende = () => {
      if (fertig) return;
      fertig = true;
      if (world.current === w) {
        w.weg = takt + gang * vor;
        ruhe();
        settle();
        w.zeichne();
      }
      onAnimationBusyChange(false);
    };
    void regie.fahre(dauer, (t) => {
      if (fertig) return;
      const pose = { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t, heading: from.heading + (kind === "turn" ? to.last.amount * t : 0) };
      const bogen = verlauf.bogen(t);
      setLift(hub[0] + (hub[1] - hub[0]) * t);
      setPose(w, pose, kind === "turn" ? Math.sign(to.last.amount) * bogen : 0);
      turtle.paddle(takt + gang * vor * t, Math.min(1, bogen * 1.6), kind === "turn" ? to.last.amount : 0);
      if (kind === "turn") turtle.schaue(-Math.sign(to.last.amount) * bogen * 0.35);
      else turtle.koerper.rotation.z = Math.sin(takt + gang * t) * 0.05 * bogen;
      if (waechst) linien.wachse(pose.x, pose.y);
    }, { name: "schritt" }).then(() => {
      if (fertig) return;
      ende();
      reagiere();
      richteAuf();
    });
    return () => {
      ende();
      uhren.forEach((u) => window.clearTimeout(u));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, state.status, task]);

  if (fallback) return <Turtle2D {...props} />;
  return (
    <div
      ref={host}
      className="universe-canvas w-voll"
      role="img"
      aria-label={`Zeichenfläche der Schildkröte in 3D: ${current.lines.length} Linien gezeichnet, Schildkröte bei x = ${Math.round(current.x)}, y = ${Math.round(current.y)}, Blickrichtung ${Math.round(current.heading)} Grad, Stift ${current.pen ? "unten" : "oben"}`}
    />
  );
}
