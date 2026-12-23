/**
 * Greifarm-Lager in 3D: ein Hafenlager am Fluss von Treibgut. Diese Datei hält die Szene zusammen und bewegt Kran, Kisten und Band.
 * Maße: lagerLayout.ts. Modelle: lagerKisten.ts, lagerBauten.ts (Rampe, Band, Suchbaum), lagerCrane.ts, lagerHafen.ts (Kulisse).
 */
import * as THREE from "three";
import type { LagerSetup, LagerState } from "../../../course/universes/lager";
import { klemme, misch, Regie, stimmung, verlauf, weltMaterial } from "../welt";
import { ease, type Stage } from "./stage3d";
import { baueLager, type Bauten } from "./lagerBauten";
import { Crane } from "./lagerCrane";
import { baueHafen } from "./lagerHafen";
import { Kisten } from "./lagerKisten";
import {
  BELT_SCALE,
  BELT_STEP,
  BELT_TOP,
  CRATE_WIDTH,
  AUX_Z,
  crateHeight,
  crateWidth,
  HANG,
  inside,
  KAI_Y,
  layoutFor,
  parkOrte,
  placementsOf,
  poseOf,
  rightEdge,
  sceneBox,
  SPACING,
  touchedTop,
  towerHover,
  type LagerLayout,
  type Pose,
} from "./lagerLayout";

export { crateColour, crateHeight, layoutFor, placementsOf, poseOf, sceneBox, touchedTop } from "./lagerLayout";

/** Weicher Verlauf von `raw` innerhalb von [von, bis] */
const seg = (raw: number, von: number, bis: number) => verlauf.weich(klemme((raw - von) / (bis - von)));

/** Dauer der Bewegungen bei Tempo 1 in ms */
const DURATION = { move: 340, handle: 900, belt: 1500, swap: 3600 };

export class LagerScene {
  private readonly L: LagerLayout;
  private readonly regie: Regie;
  private readonly kisten: Kisten;
  private readonly bauten: Bauten;
  private readonly crane: Crane;
  private readonly mat = weltMaterial();
  private stehend = new THREE.Group();
  private aufBand: { netz: THREE.Mesh; k: number }[] = [];
  private gehaltenBreite = CRATE_WIDTH;
  private gesehen = new Set<string>();
  private aufraeumen: (() => void)[] = [];
  private zu = false;
  private format = 0;

  constructor(
    private readonly stage: Stage,
    setup: LagerSetup,
    initial: LagerState,
    /** Knotennummern am Suchbaum zeigen; Abstellplatz vor der Rampe im Bild halten */
    private readonly zeigt: { nummern: boolean; tauschplatz: boolean },
  ) {
    const L = (this.L = layoutFor(setup, initial, zeigt.nummern));
    const { scene, renderer } = stage;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    // Feinere Schatten; die Bühne hat ihr Schattenbild beim ersten Zeichnen schon in der alten Größe angelegt.
    stage.sonne.shadow.map?.dispose();
    stage.sonne.shadow.map = null;
    stage.sonne.shadow.mapSize.set(2048, 2048);
    this.regie = new Regie(stage);
    const neu = () => stage.render();
    const werte = [...initial.slots, ...(initial.piles ?? []).flat(), ...(initial.belt ? [...initial.belt.queue, ...initial.belt.coming] : []), ...(initial.aux ?? []), ...(initial.tower?.nodes ?? []), initial.held].filter(Boolean);
    this.kisten = new Kisten(L, werte, (initial.tags ?? []).filter(Boolean), neu);
    this.bauten = baueLager(scene, L, this.mat, renderer, zeigt, neu);
    const hafen = baueHafen(scene, L, this.mat);
    this.crane = new Crane(scene, this.mat, {
      xLeft: Math.min(-1.1, L.xMin - 0.55),
      xRight: rightEdge(L) + 1.15,
      z: L.zBack - 0.1,
      railY: L.railY,
      render: () => this.regie.ruhig && stage.render(),
    });
    scene.add(this.stehend);
    this.rahmen();
    // Nach der Bühne: Sie misst den freien Rand unter der Leiste zuerst.
    const neuRahmen = () => this.rahmen();
    const waechter = new ResizeObserver(neuRahmen);
    waechter.observe(renderer.domElement.parentElement!);
    window.addEventListener("weltrand", neuRahmen);
    this.aufraeumen.push(() => { waechter.disconnect(); window.removeEventListener("weltrand", neuRahmen); });

    // Schatten nur neu rechnen, wenn sich Kran, Kisten oder Licht bewegt haben; das Wasser allein braucht das nicht.
    if (!this.regie.ruhig) renderer.shadowMap.autoUpdate = false;
    const sonne = new THREE.Vector3();
    this.regie.immer((zeit, dt) => {
      hafen.lebe(zeit);
      if (this.crane.lebe(zeit, dt) || !sonne.equals(stage.sonne.position)) this.schatten();
      sonne.copy(stage.sonne.position);
    });
    const tiefe = stage.camera.position.distanceTo(stage.controls.target);
    this.aufraeumen.push(stimmung(stage, { dunst: [tiefe + 5, tiefe + 42], bei: (abend) => { hafen.abend(abend); this.schatten(); } }));
    this.show(initial);
  }

  private schatten() {
    this.stage.renderer.shadowMap.needsUpdate = true;
  }

  /**
   * Kamera: die ganze Reihe mit Kran, flach von vorn, damit Schilder und Höhen gut zu vergleichen sind. Richtet sich nach der Form der
   * freien Fläche unter der Leiste und wird nur neu gesetzt, wenn diese sich merklich ändert.
   */
  private rahmen() {
    const flaeche = this.stage.renderer.domElement.parentElement!;
    const { clientWidth: breit, clientHeight: hoch } = flaeche;
    if (!breit || !hoch) return;
    const oben = parseFloat(getComputedStyle(flaeche).getPropertyValue("--w-oben")) || 58;
    const format = klemme(breit / Math.max(hoch * 0.35, hoch - oben), 0.75, 2.4);
    if (Math.abs(format / this.format - 1) < 0.05) return;
    this.format = format;
    const L = this.L;
    const handy = breit < 520;
    // Hilfsregal: von weiter oben, auf dem Handy flacher, damit der Greifer hinten unter der Leiste bleibt.
    const neigung = L.tower ? 0.33 : L.aux ? (handy ? 0.55 : 0.74) : 0.44;
    const kasten = sceneBox(L);
    if (this.zeigt.tauschplatz && !L.tower && !L.stacks.length && L.beltSlot < 0) kasten.max.z = parkOrte(false).front.z + 0.6;
    // Hochkant auf dem Tablet: ohne den Rand neben den Kranbeinen
    const schmal = kasten.clone();
    schmal.min.x += 0.2;
    schmal.max.x = rightEdge(L) + 0.75;
    // Breite, flache Lager lassen in der Höhe Platz: Der geht an den Hafen, nicht an den Boden davor.
    const winkel = Math.atan(neigung);
    for (const k of [kasten, schmal]) {
      const m = k.getSize(new THREE.Vector3());
      k.max.y += Math.max(0, m.x / format - m.y * Math.cos(winkel) - m.z * Math.sin(winkel)) * 0.75;
    }
    if (handy) this.stage.fit(this.handyKasten(breit, hoch, oben, Math.atan(neigung)), new THREE.Vector3(0, neigung, 1), 0.02);
    else this.stage.fit(kasten, new THREE.Vector3(0, neigung, 1), 0.1, schmal);
  }
  /**
   * Handy: so nah wie möglich an die Zahlen, die Kabine unter der Leiste mit dem Stand. Bei hohen Lagern (Hilfsregal, großer Suchbaum)
   * bleibt nur der Greifer sicher darunter, die Kabine darf in die Leiste ragen. Der Kasten ist flach und steht an der Vorderseite der
   * Kisten, dort stimmt der Maßstab.
   */
  private handyKasten(breit: number, hoch: number, oben: number, winkel: number): THREE.Box3 {
    const L = this.L;
    /** Höhe eines Punkts im Bild (Weltmaß) */
    const u = (y: number, z: number) => y * Math.cos(winkel) - z * Math.sin(winkel);
    const vorn = 0.5;
    const band = L.beltSlot >= 0;
    const [links, rechts] = [band ? L.xMin - 0.3 : -0.7, rightEdge(L) + (L.tower ? 0.4 : band ? 0.85 : 0.7)];
    const unten = this.zeigt.tauschplatz && !L.tower && !L.stacks.length && !band ? u(KAI_Y, parkOrte(false).front.z + 0.55) : u(KAI_Y, 1.1);
    const greifer = L.tower && L.tower.depth > 3 ? u(L.tower.rootY + towerHover(L.tower) + 0.3, 0) : L.aux ? u(L.restY + 0.45, -AUX_Z) : 0;
    const kopf = greifer || u(L.railY + 1.35, L.zBack);
    const mass = Math.min(breit / (rechts - links), (hoch - oben) / (kopf - unten));
    const y = (hoehe: number) => (hoehe + vorn * Math.sin(winkel)) / Math.cos(winkel);
    return new THREE.Box3(new THREE.Vector3(links, y(unten), vorn), new THREE.Vector3(rechts, y(unten + (hoch - oben) / mass), vorn));
  }

  // ---- Stände zeigen

  /** Alle stehenden Kisten eines Stands neu aufstellen (die im Greifer hängt woanders). */
  private stelle(state: LagerState, beltShift = 0) {
    this.stehend.clear();
    this.aufBand = [];
    for (const p of placementsOf(this.L, state, beltShift)) {
      const { netz } = this.kisten.neu(p.value, p.tag);
      netz.position.set(p.x, p.y, p.z);
      netz.scale.setScalar(p.scale);
      this.stehend.add(netz);
      if (p.beltIndex !== undefined) this.aufBand.push({ netz, k: p.beltIndex });
    }
    this.schatten();
  }
  private laufeBand(rest: number) {
    for (const { netz, k } of this.aufBand) netz.position.x = this.L.beltSlot * SPACING - k * BELT_STEP - rest;
    this.bauten.band?.(BELT_STEP - rest);
  }
  /** Kiste eines Stands in den Greifer hängen */
  private haenge(wert: number, kennung: number | undefined) {
    const { holder } = this.crane;
    holder.clear();
    this.gehaltenBreite = CRATE_WIDTH;
    if (!wert) return;
    const k = this.kisten.neu(wert, kennung);
    k.netz.position.y = -k.hoehe - HANG;
    holder.add(k.netz);
    this.gehaltenBreite = k.breite;
  }
  private setzePose(p: Pose) {
    this.crane.setPose(p.x, p.y, p.z, p.grip);
    this.crane.holder.scale.setScalar(p.hold);
    this.crane.setJaw(this.gehaltenBreite * p.hold, this.crane.holder.children.length ? 0 : 0.5);
  }
  /** Rahmen um gelesene Plätze; ein neuer zieht sich um seinen Platz zusammen. Er bleibt dabei am Boden, sonst verdeckt er die Nummer. */
  private zeigeMarken(state: LagerState) {
    const jetzt = new Set(state.seen ?? []);
    for (const [key, marke] of this.bauten.marken) {
      const da = jetzt.has(key);
      if (da && !marke.visible && !this.regie.ruhig && this.gesehen.size < jetzt.size) {
        const knoten = key[0] === "n";
        void this.regie.fahre(300, (t) => { const s = misch(1.2, 1, t); marke.scale.set(s, 1, knoten ? s : 1); }, { name: `marke-${key}` });
      }
      marke.visible = da;
    }
    this.gesehen = jetzt;
  }

  /** Zeigt einen Stand sofort. */
  show(state: LagerState) {
    if (this.zu) return;
    this.stelle(state);
    this.bauten.band?.(0);
    this.bauten.baum?.zeige(state.tower!.nodes, state.tower!.at);
    this.zeigeMarken(state);
    this.haenge(state.held, state.heldTag || undefined);
    this.crane.ruhe = 0;
    this.setzePose(poseOf(this.L, state));
    // Läuft die Regie, zeichnet sie das nächste Bild ohnehin; sonst sofort.
    if (this.regie.ruhig) this.stage.render();
    else this.regie.wecke();
  }
  /** Neuer Lauf oder zurückgesetzt: nichts schwingt nach, die Figur sitzt ruhig. */
  zurueck(state: LagerState) {
    this.regie.halt();
    // Auch Blicke kommen hier an (sie zählen nicht als Befehl): Eine noch laufende Marke bekommt sofort ihre Größe.
    for (const m of this.bauten.marken.values()) m.scale.setScalar(1);
    this.crane.still();
    this.crane.figur.clear();
    this.show(state);
  }
  /** Lauf zu Ende: Jubel mit Konfetti oder ein schiefer Kopf */
  ende(geschafft: boolean) {
    this.crane.figur.play(geschafft ? "jubel" : "schief");
    if (!geschafft) return;
    const { trolley } = this.crane;
    const mass = Math.max(1.15, rightEdge(this.L) / 6);
    for (const dx of [-0.9, 0.7, 2.2]) this.regie.teilchen.wirf("konfetti", [trolley.position.x + dx * mass, this.L.railY + 0.6, trolley.position.z + 0.9], { zahl: 26, mass });
  }

  // ---- Bewegungen

  /** Dauer (ms bei Tempo 1) von einem Stand zum nächsten */
  durationFor(from: LagerState, to: LagerState): number {
    if (from.handling === to.handling) return DURATION.move;
    if (from.held && to.held) return DURATION.swap;
    return this.amBand(to) && !!from.held && !to.held ? DURATION.belt : DURATION.handle;
  }
  private amBand(state: LagerState) {
    return !!state.belt && state.belt.slot === state.arm && !inside(state) && state.row !== 1;
  }

  /** Bewegt die Welt von einem Stand zum nächsten; liefert den Abbruch (er springt ans Ziel und meldet das Ende). */
  transition(from: LagerState, to: LagerState, duration: number, done: () => void): () => void {
    let vorbei = false;
    const ende = () => {
      if (vorbei) return;
      vorbei = true;
      this.show(to);
      done();
    };
    const bild = from.handling === to.handling ? this.fahrt(from, to) : from.held && to.held ? this.tausch(from) : this.griff(from, to);
    void this.regie
      .fahre(duration, (t) => { if (vorbei) return; bild(t); this.schatten(); }, { kurve: verlauf.gleich, name: "lauf" })
      .then(ende);
    return () => {
      if (vorbei) return;
      ende();
      this.regie.halt();
    };
  }

  /** Arm, Reihe oder Knoten wechseln */
  private fahrt(from: LagerState, to: LagerState): (t: number) => void {
    const [a, b] = [poseOf(this.L, from), poseOf(this.L, to)];
    this.stelle(to);
    this.bauten.baum?.zeige(to.tower!.nodes, to.tower!.at);
    this.haenge(to.held, to.heldTag || undefined);
    const bogen = inside(to) !== inside(from) ? 0.25 : 0;
    return (roh) => {
      const t = ease(roh);
      this.setzePose({
        x: misch(a.x, b.x, t),
        y: misch(a.y, b.y, t) + Math.sin(t * Math.PI) * bogen,
        z: misch(a.z, b.z, t),
        grip: misch(a.grip, b.grip, t),
        hold: misch(a.hold, b.hold, t),
      });
    };
  }

  /** Zwei kleine Wolken links und rechts der Kiste, nie vor dem Zahlenschild */
  private staub(x: number, y: number, z: number, breite: number, mass: number) {
    for (const s of [-1, 1]) this.regie.teilchen.wirf("staub", [x + s * (breite / 2 + 0.12), y + 0.04, z], { zahl: Math.round(8 * mass), mass: mass * 0.8 });
  }
  /** Greifen oder Absetzen: senken, Finger schließen oder öffnen, heben. Auf das Band wird hinten abgelegt. */
  private griff(from: LagerState, to: LagerState): (raw: number) => void {
    const L = this.L;
    const [a, b] = [poseOf(L, from), poseOf(L, to)];
    const greift = !!to.held;
    const wert = greift ? to.held : from.held;
    const breite = crateWidth(L, wert);
    const band = this.amBand(to);
    const aufsBand = band && !greift;
    const vomBand = band && greift;
    // Kisten auf dem Band sind kleiner; die gehaltene wächst oder schrumpft unterwegs.
    const kontakt = band ? BELT_SCALE : a.hold;
    const oben = aufsBand ? BELT_TOP + crateHeight(L, wert) * BELT_SCALE : Math.max(touchedTop(L, from), touchedTop(L, to));
    const tief = oben + HANG * a.grip * kontakt;
    const hinten = aufsBand ? -Math.min(from.belt!.queue.length, L.beltCapacity - 1) * BELT_STEP : 0;
    this.stelle(from);
    this.bauten.baum?.zeige(to.tower!.nodes, to.tower!.at);
    this.haenge(from.held, from.heldTag || undefined);
    // Abschnitte als Anteile der Dauer
    const P = aufsBand
      ? { hin: [0, 0.28], ab: [0.28, 0.52], finger: [0.52, 0.67], auf: [0.67, 0.85], her: [0.85, 1] }
      : { hin: [0, 0], ab: [0, 0.4], finger: [0.4, 0.55], auf: [0.55, 1], her: [1, 1] };
    let gewechselt = false;
    return (raw) => {
      if (raw >= P.finger[1] && !gewechselt) {
        gewechselt = true;
        this.stelle(to, vomBand ? BELT_STEP : 0);
        this.haenge(to.held, to.heldTag || undefined);
        const boden = oben - crateHeight(L, wert) * (inside(to) ? a.grip : kontakt);
        this.staub(a.x + hinten, boden, a.z, breite * kontakt * (inside(to) ? a.grip : 1), greift || boden > 0.4 ? 0.5 : 0.85 * a.grip);
        if (greift) this.crane.stups(0.75);
      }
      if (gewechselt && vomBand) this.laufeBand((1 - seg(raw, P.auf[0], P.auf[1])) * BELT_STEP);
      const weg = P.hin[1] ? seg(raw, P.hin[0], P.hin[1]) - seg(raw, P.her[0], P.her[1]) : 0;
      const hold = aufsBand ? misch(1, BELT_SCALE, seg(raw, P.hin[0], P.hin[1])) : vomBand ? misch(BELT_SCALE, 1, seg(raw, P.auf[0], P.auf[1])) : a.hold;
      // Finger: auf dem Weg nach unten öffnen, an der Kiste schließen (Greifen) oder unten öffnen (Absetzen)
      const offen = greift
        ? raw < P.finger[0]
          ? 0.5 + 0.5 * seg(raw, P.ab[0], misch(P.ab[0], P.ab[1], 0.7))
          : 1 - seg(raw, P.finger[0], P.finger[1])
        : raw < P.finger[0]
          ? 0
          : seg(raw, P.finger[0], P.finger[1]) - 0.5 * seg(raw, misch(P.auf[0], P.auf[1], 0.5), P.auf[1]);
      this.crane.setJaw(breite * hold, offen);
      this.crane.holder.scale.setScalar(hold);
      this.crane.ruhe = seg(raw, P.ab[0], P.ab[1]) - seg(raw, P.auf[0], P.auf[1]);
      const y = raw < P.auf[0] ? misch(a.y, tief, seg(raw, P.ab[0], P.ab[1])) : misch(tief, b.y, seg(raw, P.auf[0], P.auf[1]));
      this.crane.setPose(a.x + hinten * weg, y, a.z, a.grip);
    };
  }

  /**
   * Tauschen mit einem Greifer und zwei Abstellplätzen (vor und hinter der Reihe): gehaltene Kiste A vorn abstellen, B nehmen und hinten
   * abstellen, A auf den freien Platz setzen, B wieder nehmen. Kisten berühren sich nie.
   */
  private tausch(from: LagerState): (raw: number) => void {
    const a = poseOf(this.L, from);
    const back = from.row === 1;
    const x = from.arm * SPACING;
    const orte = parkOrte(back);
    const kisten = {
      A: this.kisten.neu(from.held, from.heldTag || undefined),
      B: this.kisten.neu(back ? from.aux![from.arm] : from.slots[from.arm], back ? undefined : from.tags?.[from.arm] || undefined),
    };
    // Alles andere steht; die beiden Kisten bewegt der Greifer.
    const rest = structuredClone(from);
    (back ? rest.aux! : rest.slots)[from.arm] = 0;
    this.stelle(rest);
    this.crane.holder.clear();
    this.crane.holder.scale.setScalar(1);

    type Name = "A" | "B";
    type Ort = "slot" | "front" | "back";
    const teile: { w: number; z: [number, number]; y: [number, number]; offen: [number, number]; breite: number }[] = [];
    const wechsel: { nach: number; name: Name; wo: "hold" | Ort }[] = [];
    let [z, y, offen] = [a.z, a.y, 0];
    const teil = (w: number, name: Name, ziel: { z?: number; y?: number; offen?: number }) => {
      const [nz, ny, no] = [ziel.z ?? z, ziel.y ?? y, ziel.offen ?? offen];
      teile.push({ w, z: [z, nz], y: [y, ny], offen: [offen, no], breite: kisten[name].breite });
      [z, y, offen] = [nz, ny, no];
    };
    const boden = (name: Name, ort: Ort) => orte[ort].y + kisten[name].hoehe + HANG;
    const stelleAb = (name: Name, ort: Ort) => {
      teil(1, name, { z: orte[ort].z });
      teil(1.2, name, { y: boden(name, ort) });
      wechsel.push({ nach: teile.length - 1, name, wo: ort });
      teil(0.5, name, { offen: 1 });
      teil(0.9, name, { y: a.y });
    };
    const nimm = (name: Name, ort: Ort) => {
      teil(1, name, { z: orte[ort].z, offen: 1 });
      teil(1.2, name, { y: boden(name, ort) });
      teil(0.5, name, { offen: 0 });
      wechsel.push({ nach: teile.length - 1, name, wo: "hold" });
      teil(0.9, name, { y: a.y });
    };
    stelleAb("A", "front");
    nimm("B", "slot");
    stelleAb("B", "back");
    nimm("A", "front");
    stelleAb("A", "slot");
    nimm("B", "back");
    teil(1, "B", { z: a.z });

    const summe = teile.reduce((s, t) => s + t.w, 0);
    let bisher = 0;
    const enden = teile.map((t) => (bisher += t.w) / summe);
    const wo: Record<Name, string> = { A: "", B: "" };
    const haenge = (name: Name, ort: "hold" | Ort) => {
      if (wo[name] === ort) return;
      const neu = !!wo[name];
      wo[name] = ort;
      const { netz, hoehe } = kisten[name];
      if (ort === "hold") {
        this.crane.holder.add(netz);
        netz.position.set(0, -hoehe - HANG, 0);
        return;
      }
      this.stehend.add(netz);
      netz.position.set(x, orte[ort].y, orte[ort].z);
      if (neu) this.staub(x, orte[ort].y, orte[ort].z, kisten[name].breite, 0.7);
    };
    return (raw) => {
      const i = Math.max(0, enden.findIndex((ende) => raw <= ende) + 1 || teile.length) - 1;
      const t = seg(raw, i ? enden[i - 1] : 0, enden[i]);
      this.crane.setPose(x, misch(...teile[i].y, t), misch(...teile[i].z, t), 1);
      this.crane.setJaw(teile[i].breite, misch(...teile[i].offen, t));
      const stand: Record<Name, "hold" | Ort> = { A: "hold", B: "slot" };
      for (const w of wechsel) if (raw >= enden[w.nach] - 1e-9) stand[w.name] = w.wo;
      haenge("A", stand.A);
      haenge("B", stand.B);
    };
  }

  dispose() {
    this.zu = true;
    this.regie.dispose();
    this.aufraeumen.forEach((f) => f());
    this.crane.dispose();
    this.kisten.dispose();
    this.stage.dispose();
  }
}
