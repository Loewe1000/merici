/**
 * Smarthaus: die 3D-Szene. Sie rechnet nichts, sondern zeigt den Stand der Welt (Messwerte des Takts, Stellung der Aktoren) und fährt
 * jede Änderung weich an. Alle Fahrten sind benannt und jederzeit ersetzbar, darum muss ein Lauf nie auf sie warten.
 */
import * as THREE from "three";
import type { Aktoren, AktorName, Messwerte, Sensor } from "../../../course/universes/haus";
import { misch, Regie, verlauf, weltMaterial } from "../welt";
import type { Stage } from "./stage3d";
import { WeltFigur } from "./weltFigur";
import { sammleBilder } from "./hausBild";
import { Himmel } from "./hausHimmel";
import { alarm, anzeige, baueHaus, BODEN, fenster, heizung, lampe, lichtsensor, melder, regenschirm, regensensor, SCHORNSTEIN, thermometer, tuer, uhr, type Geraet } from "./hausModelle";

export interface HausStand {
  messwerte: Messwerte;
  aktoren: Aktoren;
  /** Text auf der Anzeige, leer: nichts */
  text: string;
}
export interface HausWahl {
  sensoren: ReadonlySet<Sensor>;
  aktoren: ReadonlySet<AktorName>;
  /** Die Lampe hängt im Flur, wenn der Bewegungsmelder sie steuert, sonst im Wohnzimmer. */
  flurlampe: boolean;
}
export interface Feld { x: number; y: number; b: number; h: number }

/** Hier wartet die Figur im Garten, und zwischen diesen Stellen läuft sie im Flur. */
const GARTEN = new THREE.Vector2(3.95, 2.15);
const STUFE = new THREE.Vector2(3.3, 1.55);
const FLUR = [new THREE.Vector2(2.85, 0.5), new THREE.Vector2(3.4, 0.72)];
const BLICK = new THREE.Vector3(-0.055, 0.28, 1);
const FIGUR_GROSS = 1.1;
/** Scheitel der Figur über dem Boden */
const FIGUR_HOCH = 1.25;

export class HausSzene {
  private readonly regie: Regie;
  private readonly himmel: Himmel;
  private readonly mat = weltMaterial();
  private readonly teile;
  private readonly figur: WeltFigur;
  private readonly schirm: THREE.Mesh;
  private readonly beinHoehe: number[];
  /** Aktueller Wert jeder Stellgröße, damit eine neue Fahrt dort beginnt, wo die alte stand */
  private readonly werte = new Map<string, number>();
  private tempo = 1;
  private anzeigeText = "";
  private takt = -1;
  private drin = false;
  private rauch = 0;
  /** Merkmal der Sicht (Größe und Kamera), zu der Himmel und Schildchen passen */
  private sicht = "";
  private readonly bilderAus: () => void;

  constructor(private readonly stage: Stage, private readonly wahl: HausWahl, private readonly beiSicht: () => void) {
    const { scene, renderer } = stage;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.shadowMap.autoUpdate = false;
    this.regie = new Regie(stage, { teilchen: 70 });
    this.himmel = new Himmel(stage);
    const egal = (name: Geraet) => !wahl.sensoren.has(name as Sensor) && !wahl.aktoren.has(name as AktorName);
    scene.add(baueHaus(this.mat, { wohnbild: wahl.flurlampe && egal("temp"), flurbild: !wahl.flurlampe }));
    const { mat } = this;
    this.teile = {
      temp: thermometer(mat, egal("temp")), hell: lichtsensor(mat, egal("hell")), regen: regensensor(mat, egal("regen")), bewegung: melder(mat, egal("bewegung")), stunde: uhr(mat, egal("stunde")), tuer: tuer(mat, egal("tuer")),
      lampe: lampe(mat, egal("lampe"), wahl.flurlampe), heizung: heizung(mat, egal("heizung")), fenster: fenster(mat, egal("fenster")), alarm: alarm(mat, egal("alarm")), anzeige: anzeige(mat, egal("anzeige")),
    };
    for (const teil of Object.values(this.teile)) scene.add(teil.gruppe);

    this.figur = new WeltFigur();
    this.figur.group.scale.setScalar(FIGUR_GROSS);
    // Schatten nur von den großen Teilen: spart Zeichenaufrufe
    this.figur.group.traverse((o) => {
      const netz = o as THREE.Mesh;
      if (!netz.isMesh) return;
      netz.geometry.computeBoundingSphere();
      const r = (netz.geometry.boundingSphere?.radius ?? 0) * Math.max(netz.scale.x, netz.scale.y, netz.scale.z);
      netz.castShadow = r > 0.2;
    });
    this.beinHoehe = this.figur.rig.legs.map((bein) => bein.position.y);
    this.schirm = regenschirm(mat);
    this.schirm.position.set(0.34, 0.86, -0.16);
    this.schirm.rotation.z = -0.1;
    this.schirm.visible = false;
    this.figur.group.add(this.schirm);
    this.stelle(GARTEN, 0);
    scene.add(this.figur.group);

    this.bilderAus = sammleBilder(stage, () => this.pruefeSicht());
    stage.fit(new THREE.Box3(new THREE.Vector3(-4.95, BODEN, -1.4), new THREE.Vector3(5.05, 4.82, 1.95)), BLICK, 0.05, new THREE.Box3(new THREE.Vector3(-4.7, BODEN, -1.4), new THREE.Vector3(4.8, 4.82, 1.95)));
    this.regie.immer((zeit) => this.lebe(zeit));
  }

  /** Größe, Rand, Drehen und Zoomen enden alle in einem Bild: Ist die Sicht neu, richten sich vorher Himmel und Schildchen aus. */
  private pruefeSicht(): void {
    const { camera, renderer } = this.stage;
    const { clientWidth, clientHeight } = renderer.domElement;
    const neu = [clientWidth, clientHeight, ...camera.projectionMatrix.elements, ...camera.position.toArray(), ...camera.quaternion.toArray()].map((v) => v.toFixed(4)).join();
    if (neu === this.sicht) return;
    this.sicht = neu;
    this.himmel.ordne();
    this.beiSicht();
  }

  /** Zeigt einen Stand. `sofort`: ohne Bewegung (erster Aufbau, neue Runde) */
  zeige({ messwerte: m, aktoren, text }: HausStand, takt: number, tempo: number, sofort: boolean): void {
    this.tempo = Math.max(0.25, tempo);
    const { sensoren } = this.wahl;
    const nachts = m.stunde < 6 || m.stunde >= 20;
    const { teile } = this;
    const an = (v: boolean) => (v ? 1 : 0);
    const neuerTakt = takt !== this.takt;
    this.takt = takt;
    if (sofort) this.regie.halt();

    this.fahre("stunde", m.stunde, 620, sofort, (v) => teile.stunde.stelle(v));
    this.fahre("licht", sensoren.has("hell") ? m.hell / 100 : nachts ? 0.12 : 0.85, 620, sofort, (v) => { teile.hell.an(v); teile.lampe.umgebung(v); });
    this.fahre("regen", an(sensoren.has("regen") && m.regen), 520, sofort, (v) => teile.regen.an(v));
    this.fahre("temp", m.temp, 620, sofort, (v) => teile.temp.saeule(v), verlauf.feder);
    this.fahre("tuer", an(sensoren.has("tuer") && m.tuer), 560, sofort, (v) => teile.tuer.auf(v), verlauf.feder);
    this.fahre("bewegung", an(sensoren.has("bewegung") && m.bewegung), 300, sofort, (v) => teile.bewegung.an(v));

    if (this.fahre("lampe", an(aktoren.lampe), 260, sofort, (v) => teile.lampe.an(v), verlauf.aus))
      void this.regie.fahre(1100 / this.tempo, (t) => teile.lampe.schwing(Math.sin(t * 15) * 0.09 * (1 - t)), { name: "schwingen", kurve: verlauf.gleich });
    this.fahre("heizung", an(aktoren.heizung), 620, sofort, (v) => teile.heizung.an(v));
    this.fahre("fenster", an(aktoren.fenster), 620, sofort, (v) => { teile.fenster.auf(v); teile.fenster.wehe(performance.now() / 1000, v); }, verlauf.feder);
    this.fahre("alarm", an(aktoren.alarm), 220, sofort, (v) => teile.alarm.an(v));
    if (text !== this.anzeigeText || sofort) {
      this.anzeigeText = text;
      teile.anzeige.zeige(text);
      if (!sofort) void this.regie.fahre(420 / this.tempo, (t) => teile.anzeige.schub(Math.sin(Math.PI * t)), { name: "schirm", kurve: verlauf.aus });
    }
    if (sofort) this.himmel.setze(this.wetter());

    const drin = sensoren.has("bewegung") && m.bewegung;
    if (sofort) { this.stelle(drin ? FLUR[0] : GARTEN, drin ? 0.25 : 0); this.schirme(); }
    // Bewegung heißt: In jedem solchen Takt läuft jemand durch den Flur.
    else if (drin !== this.drin || (drin && neuerTakt)) void this.gehe(drin ? FLUR[this.drin ? takt % 2 : 0] : GARTEN, drin);
    else this.schirme();
    this.drin = drin;
    this.schatten();
    // Sonst zeichnet die Regie ohnehin das nächste Bild.
    if (sofort || this.regie.ruhig) this.stage.render();
  }

  private wetter = () => ({ stunde: this.werte.get("stunde") ?? 12, licht: this.werte.get("licht") ?? 1, regen: this.werte.get("regen") ?? 0 });

  /** Fährt eine Stellgröße von ihrem jetzigen Wert zum Ziel; liefert, ob sich etwas ändert. */
  private fahre(name: string, ziel: number, ms: number, sofort: boolean, setze: (v: number) => void, kurve = verlauf.weich): boolean {
    const von = this.werte.get(name);
    const himmlisch = name === "stunde" || name === "licht" || name === "regen";
    const stelle = (v: number) => { this.werte.set(name, v); setze(v); if (himmlisch && !sofort) this.himmel.setze(this.wetter()); this.schatten(); };
    if (von === undefined || sofort) { stelle(ziel); this.ziele.set(name, ziel); return false; }
    if (this.ziele.get(name) === ziel) return false;
    this.ziele.set(name, ziel);
    // Reduzierte Bewegung: alle Endwerte sofort, `zeige` zeichnet danach ein Bild.
    if (this.regie.ruhig) { stelle(ziel); return false; }
    void this.regie.fahre(ms / this.tempo, (t) => stelle(misch(von, ziel, t)), { name, kurve });
    return true;
  }
  private readonly ziele = new Map<string, number>();
  private schatten(): void { this.stage.renderer.shadowMap.needsUpdate = true; }

  // ---------------------------------------------------------------- Figur

  /** Stellt die Figur an einen Ort; der Boden steigt an der Stufe an. `drehung` 0 = Blick nach vorn */
  private stelle(ort: THREE.Vector2, drehung: number): void {
    const { group } = this.figur;
    const hoch = verlauf.weich(Math.min(1, Math.max(0, (2.0 - ort.y) / 0.62)));
    group.position.set(ort.x, misch(BODEN, 0.0, ort.x < 4.3 ? hoch : 0), ort.y);
    group.rotation.y = Math.PI + drehung;
  }
  /** Der Schirm ist nur draußen im Regen offen. */
  private schirme(): void {
    const offen = this.figur.group.position.z > 1.7 && (this.ziele.get("regen") ?? 0) > 0.5;
    if (this.schirm.visible === offen) return;
    this.schirm.visible = offen;
    this.figur.setBase({ arms: [{ x: 0.05, out: 0.18, elbow: 0.08 }, offen ? { x: 1.75, out: 0.3, elbow: 0.75 } : { x: 0.05, out: 0.18, elbow: 0.08 }] });
  }
  /** Läuft auf dem kürzesten Weg (über die Stufe) zum Ziel und dreht sich dort zum Betrachter. */
  private gehe(ziel: THREE.Vector2, drin: boolean): Promise<void> {
    const { figur } = this;
    const start = new THREE.Vector2(figur.group.position.x, figur.group.position.z);
    const punkte = [start];
    if (start.y > 1.7 !== ziel.y > 1.7) punkte.push(STUFE);
    punkte.push(ziel);
    const laengen = punkte.slice(1).map((p, i) => p.distanceTo(punkte[i]));
    const weit = laengen.reduce((a, b) => a + b, 0);
    if (weit < 0.05) return Promise.resolve();
    const von = figur.group.rotation.y;
    const drehe = (a: number, b: number, t: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;
    const ende = Math.PI + (drin ? 0.25 : 0);
    figur.clear();
    return this.regie.fahre(Math.min(900, 260 + weit * 190) / this.tempo, (t) => {
      let rest = t * weit;
      let i = 0;
      while (i < laengen.length - 1 && rest > laengen[i]) rest -= laengen[i++];
      const [a, b] = [punkte[i], punkte[i + 1]];
      this.stelle(a.clone().lerp(b, laengen[i] ? Math.min(1, rest / laengen[i]) : 1), 0);
      this.schirme();
      const richtung = Math.atan2(-(b.x - a.x), -(b.y - a.y));
      figur.group.rotation.y = t < 0.82 ? drehe(von, richtung, Math.min(1, t * 6)) : drehe(richtung, ende, (t - 0.82) / 0.18);
      const schwung = Math.sin(Math.PI * Math.min(1, t * 1.02));
      const gang = t * weit * 6.2;
      figur.rig.legs.forEach((bein, k) => {
        const s = Math.sin(gang + k * Math.PI);
        bein.rotation.x = s * 0.55 * schwung;
        bein.position.y = this.beinHoehe[k] + Math.max(0, s) * 0.07 * schwung;
      });
      figur.group.position.y += Math.abs(Math.sin(gang)) * 0.05 * schwung;
      figur.setBase({ lean: -0.1 * schwung, roll: Math.sin(gang) * 0.05 * schwung, ...(this.schirm.visible ? {} : { arms: [{ x: Math.sin(gang + Math.PI) * 0.6 * schwung, out: 0.18, elbow: 0.3 * schwung + 0.08 }, { x: Math.sin(gang) * 0.6 * schwung, out: 0.18, elbow: 0.3 * schwung + 0.08 }] }) });
      this.schatten();
    }, { name: "gang", kurve: verlauf.weich });
  }

  /** Reaktion auf das Ende des Laufs; `null` nimmt sie zurück. */
  reagiere(ende: "geschafft" | "fehler" | null): void {
    if (!ende) { this.figur.clear(); this.schatten(); this.stage.render(); return; }
    this.figur.play(ende === "geschafft" ? "jubel" : "schief");
    // Die Geste rechnet selbst, gezeichnet wird hier.
    void this.regie.fahre(2300, () => this.schatten(), { name: "geste" });
    if (ende === "geschafft") {
      const { x, y, z } = this.figur.group.position;
      this.regie.teilchen.wirf("konfetti", [x, y + 1.2, z], { zahl: 34, mass: 1.35 });
      this.regie.teilchen.wirf("konfetti", [-0.6, 4.3, 0], { zahl: 34, mass: 1.5 });
    }
  }

  /** Was sich von allein bewegt: Himmel, Vorhang, Wärme, Ringe, Rauch, Schwanz */
  private lebe(zeit: number): void {
    const { teile } = this;
    const wert = (name: string) => this.werte.get(name) ?? 0;
    this.himmel.bild(zeit);
    if (wert("fenster") > 0.01) teile.fenster.wehe(zeit, wert("fenster"));
    teile.heizung.zeit.value = zeit;
    teile.bewegung.puls(zeit, wert("bewegung"));
    teile.alarm.puls(zeit, wert("alarm"));
    if (wert("heizung") > 0.5 && zeit > this.rauch) {
      this.rauch = zeit + 0.2;
      this.regie.teilchen.wirf("rauch", SCHORNSTEIN, { zahl: 1, mass: 0.75, farbe: "#e6e2da" });
    }
    if (!this.figur.playing) this.figur.setBase({ tailWag: Math.sin(zeit * 1.6) * 0.16, headRoll: Math.sin(zeit * 0.7) * 0.05, headYaw: Math.sin(zeit * 0.43) * 0.16 });
  }

  /** Hülle eines Geräts in Pixeln der Bühne */
  feld(name: Geraet): Feld {
    return this.aufBuehne(this.teile[name].feld);
  }
  /** Plätze, an denen die Figur in diesem Level steht: Dort verdeckt kein Schild ihr Gesicht. */
  figurFelder(): Feld[] {
    const orte = this.wahl.sensoren.has("bewegung") ? [GARTEN, ...FLUR] : [GARTEN];
    return orte.map((o) => this.aufBuehne(new THREE.Box3(new THREE.Vector3(o.x - 0.42, 0, o.y), new THREE.Vector3(o.x + 0.42, FIGUR_HOCH, o.y))));
  }
  /** Mitte des Raumschilds am Sockel */
  raumOrt(raum: "wohnen" | "flur"): { x: number; y: number } {
    const f = this.aufBuehne(new THREE.Box3().setFromPoints([new THREE.Vector3(raum === "wohnen" ? -1.75 : 1.65, -0.1, 1.72)]));
    return { x: f.x, y: f.y };
  }
  private aufBuehne({ min, max }: THREE.Box3): Feld {
    const { camera, renderer } = this.stage;
    const { clientWidth: w, clientHeight: h } = renderer.domElement;
    camera.updateMatrixWorld();
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) {
      const v = new THREE.Vector3(x, y, min.z).project(camera);
      const [px, py] = [((v.x + 1) / 2) * w, ((1 - v.y) / 2) * h];
      [x0, y0, x1, y1] = [Math.min(x0, px), Math.min(y0, py), Math.max(x1, px), Math.max(y1, py)];
    }
    return { x: x0, y: y0, b: x1 - x0, h: y1 - y0 };
  }

  dispose(): void {
    this.bilderAus();
    this.figur.dispose();
    this.regie.dispose();
    this.stage.dispose();
  }
}
