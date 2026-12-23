/**
 * Szene der Malwelt: setzt Atelier, Leinwand, Roboter und Nutrotto zusammen und spielt die Befehle. Ein Feld ist eine Szeneneinheit; wie
 * groß es auf dem Schirm wird, rechnet pixelAufbau.ts aus. Die Ansicht (PixelView.tsx) kennt nur `zeige`, `spiele` und `raeume`.
 */
import * as THREE from "three";
import { DEFAULT_PALETTE, targetOf, type PixelSetup, type PixelState } from "../../../course/universes/pixel";
import { klemme, misch, Regie, stimmung, verlauf, weltMaterial } from "../welt";
import { buildMaler, MALER_MASS, type Maler } from "./malerFigur3d";
import { baueAtelier, planeKram, type Atelier, type Kram } from "./pixelAtelier";
import { aufbauFuer, BLICK, DICKE, FIGUR, KANTE, KOSINUS, leisteFuer, massstab, SINUS, type Aufbau, type Kasten } from "./pixelAufbau";
import { Brett } from "./pixelBrett";
import { pixelFill } from "./pixelFarben";
import { frischesGedaechtnis, merkeFalsche, reaktionFuer } from "./pixelReaktion";
import { Roboter } from "./pixelRoboter";
import { createStage, type Stage } from "./stage3d";

/** Dauer eines Befehls bei Tempo 1 (ms) */
const MALEN = 420;
const FAHREN = 280;
/** Anteil der Bühnenhöhe, den die Zeile mit den Variablen nach dem Start einnimmt (nicht auf dem Handy) */
const VARIABLENZEILE = 0.12;

/** Zettel (Zeichen oder Zeilen) und ob beim Start unter der Welt die Variablen erscheinen */
export interface Vorhaben {
  zeichen: number;
  zeilen: number;
  variablen: boolean;
}

export class PixelSzene {
  readonly regie: Regie;
  private brett: Brett;
  private roboter: Roboter;
  private maler: Maler;
  private atelier: Atelier | null = null;
  private kram: Kram | null = null;
  private material = weltMaterial();
  private ziel: string[][];
  private aufbau: Aufbau | null = null;
  private abend: 0 | 1 = 0;
  private gier = 0;
  private gedaechtnis = frischesGedaechtnis();
  private gezeigt: PixelState | null = null;
  private blinzeln = 0;
  private applaus = 0;
  /** Falsch bemalte Felder dieses Laufs und das zuletzt dazugekommene */
  private falsche = new Set<number>();
  private neuFalsch: number | null = null;
  /** Breite der Bühne beim letzten Aufbau */
  private breite = 0;
  /** Höhe der Anzeige, auf die die Kamera eingestellt ist */
  private leiste = -1;
  /** Angeforderter erster Aufbau und Kennzeichen nach dem Aufräumen */
  private geplant = 0;
  /** Angefordertes Bild außerhalb der Regie */
  private wunsch = 0;
  private zu = false;
  private ohneStimmung: () => void;

  /** null, wenn es kein WebGL gibt (dann zeigt die Ansicht die 2D-Leinwand) */
  static baue(element: HTMLElement, setup: PixelSetup, anfang: PixelState, hinweis: Vorhaben, beiAufbau: (zettel: Kasten | null, massstab: number) => void): PixelSzene | null {
    // Meldet sich bei jeder neuen Bühnengröße vor stage3d.ts und blendet die Szene aus: Die Bühne zeichnet dort selbst, aber noch mit
    // dem alten Aufbau. Gezeichnet wird danach einmal in `richteEin`.
    let stage: Stage | null = null;
    const aus = () => { if (stage) stage.scene.visible = false; };
    const vorab = new ResizeObserver(aus);
    vorab.observe(element);
    window.addEventListener("weltrand", aus);
    const ohneVorab = () => { vorab.disconnect(); window.removeEventListener("weltrand", aus); };
    stage = createStage(element, { background: "#e9cfa4", view: new THREE.Vector3(...BLICK), projection: "orthographic", rotate: "tilt", randlos: true });
    if (stage) return new PixelSzene(stage, element, setup, anfang, hinweis, beiAufbau, ohneVorab);
    ohneVorab();
    return null;
  }
  private constructor(private stage: Stage, private element: HTMLElement, private setup: PixelSetup, anfang: PixelState, private hinweis: Vorhaben, private beiAufbau: (zettel: Kasten | null, massstab: number) => void, private ohneVorab: () => void) {
    const { scene } = stage;
    // Bis der Aufbau steht, gibt es nichts zu zeichnen
    scene.visible = false;
    // Feinere Schatten; die Bühne hat ihre Schattenkarte beim ersten Bild schon angelegt
    stage.sonne.shadow.map?.dispose();
    stage.sonne.shadow.map = null;
    stage.sonne.shadow.mapSize.set(2048, 2048);
    this.regie = new Regie(stage, { teilchen: 70 });
    this.ziel = targetOf(setup);
    this.brett = new Brett(setup, anfang.cols, anfang.rows, this.material);
    this.roboter = new Roboter(this.material);
    this.maler = buildMaler((setup.palette ?? DEFAULT_PALETTE).concat(this.ziel.flat()).filter((c, i, alle) => c && alle.indexOf(c) === i).map((c) => pixelFill[c]), { render: this.zeichne });
    scene.add(this.brett.gruppe, this.roboter.gruppe, this.maler.group);
    this.ohneStimmung = stimmung(stage, { innen: true, bei: (a) => { this.abend = a; this.brett.abend(a); this.atelier?.abend(a); } });
    // Im ersten Bild messen Bühne und Leiste mit dem Stand sich noch ein; aufgebaut wird danach, einmal
    this.geplant = requestAnimationFrame(() => { this.geplant = requestAnimationFrame(() => { this.geplant = 0; this.richteEin(); }); });
    window.addEventListener("weltrand", this.richteEin);
    if (!this.regie.ruhig) this.blinzle();
  }

  /** Fordert ein Bild an; mehrere Wünsche ergeben eines. Während eines Befehls zeichnet die Regie ohnehin. */
  private readonly zeichne = (): void => {
    this.wunsch ||= requestAnimationFrame(() => {
      this.wunsch = 0;
      if (!this.regie.unterwegs && !this.regie.teilchen.aktiv) this.stage.render();
    });
  };

  /** Passt Bildaufbau und Atelier an die Bühne an (Größe, Leiste mit dem Stand); Zoom und Neigung bleiben. */
  readonly richteEin = (): void => {
    if (this.geplant || this.zu) return;
    const { clientWidth, clientHeight } = this.element;
    if (!clientWidth || !clientHeight) return;
    const m = massstab(clientWidth, clientHeight);
    const [b, h] = [clientWidth / m, clientHeight / m];
    const leiste = parseFloat(getComputedStyle(this.element).getPropertyValue("--w-oben")) || 0;
    const oben = (leiste + leisteWaechst(this.element)) / m;
    const alt = this.aufbau;
    const gleich = !!alt && alt.breite === b && alt.hoehe === h && Math.abs(alt.oben - oben) < 2;
    if (gleich && leiste === this.leiste && this.stage.scene.visible) return;
    this.leiste = leiste;
    this.stage.scene.visible = false;
    if (!gleich) this.baue(b, h, oben, m);
    this.richteKamera(this.aufbau!, leiste / m, !!alt);
    this.stage.scene.visible = true;
    // Der Aufbau ruft die Kamera mehrmals; gezeichnet wird erst jetzt, einmal
    cancelAnimationFrame(this.wunsch);
    this.wunsch = 0;
    this.stage.render();
  };
  /** Rechnet die Aufteilung neu und baut Atelier, Rahmen und den Platz der Figur danach */
  private baue(b: number, h: number, oben: number, m: number): void {
    const { cols, rows } = this.brett;
    // Nur die Höhe hat sich geändert: Das Atelier bleibt, wie es ist, und rückt zusammen
    const { zeichen, zeilen, variablen } = this.hinweis;
    const plane = (hoehe: number, vorher: Kram | null) => planeKram(aufbauFuer(b, hoehe, oben, cols, rows, zeichen, zeilen, vorher?.plan), vorher);
    let vorher = this.breite === this.element.clientWidth ? this.kram : null;
    // Beim Start wird die Bühne niedriger: Das Atelier wird gleich so eingerichtet, dass es auch dann noch passt
    if (!this.breite && variablen && this.element.clientWidth >= 440) vorher = plane(h * (1 - VARIABLENZEILE), null);
    this.breite = this.element.clientWidth;
    this.kram = plane(h, vorher);
    const a = (this.aufbau = this.kram.plan);
    this.beiAufbau(a.zettel, m);
    this.brett.rahme(leisteFuer(a.u));

    this.atelier?.dispose();
    this.atelier = baueAtelier(this.kram, this.ziel, this.material);
    this.atelier.gruppe.scale.setScalar(100 / a.u);
    this.atelier.gruppe.position.y = -DICKE;
    this.atelier.abend(this.abend);
    this.stage.scene.add(this.atelier.gruppe);

    this.maler.group.visible = !!a.figur && a.platz !== "aus";
    if (a.figur && a.platz !== "aus") {
      const groesse = a.figur.b / FIGUR.breite / a.u;
      const x = (a.figur.x + a.figur.b / 2 - a.mitte.x) / a.u;
      const fuss = a.figur.y + a.figur.h * FIGUR.fuss;
      const z = ((fuss - a.mitte.y) / a.u - DICKE * KOSINUS) / SINUS;
      const [halbB, halbT] = [cols / 2 + KANTE, rows / 2 + KANTE];
      this.maler.place(a.platz, cols, rows, KANTE, a.platz === "rechts"
        ? { groesse, boden: -DICKE, weiter: x - halbB - MALER_MASS.halb * groesse, quer: z - halbT + 0.5 * groesse }
        : { groesse, boden: -DICKE, weiter: z - halbT - MALER_MASS.hinten * groesse, quer: x - halbB + MALER_MASS.halb * groesse });
      this.maler.schaue(this.roboter.gruppe.position);
    }
  }
  /**
   * Kamera: ganze Bühne, Leinwandmitte genau an der berechneten Stelle. `leiste` ist die Höhe der Anzeige, die stage3d.ts oben frei hält;
   * bricht sie im Lauf um, bleibt das Bild so stehen. Zoom und Neigung der Kinder bleiben erhalten.
   */
  private richteKamera(a: Aufbau, leiste: number, behalte: boolean): void {
    const { camera, controls } = this.stage;
    const zoom = camera.zoom;
    const blick = behalte ? camera.position.clone().sub(controls.target).normalize() : null;
    const mx = (a.breite / 2 - a.mitte.x) / a.u;
    const mz = ((a.hoehe + leiste) / 2 - a.mitte.y) / a.u / SINUS;
    const halb = a.breite / a.u / 2;
    this.stage.fit(new THREE.Box3(new THREE.Vector3(mx - halb, 0, mz - 0.5), new THREE.Vector3(mx + halb, 0, mz + 0.5)), new THREE.Vector3(...BLICK), 0);
    if (blick) {
      const abstand = camera.position.distanceTo(controls.target);
      camera.position.copy(controls.target).addScaledVector(blick, abstand);
      camera.zoom = zoom;
      camera.updateProjectionMatrix();
      controls.update();
    }
  }

  /** Stellt einen Stand her; gezeichnet wird er mit dem nächsten Bild der Regie */
  private setze(s: PixelState): void {
    this.brett.alle(s.cells);
    this.brett.kleckse(0, 0, "", 0, 0, 0, 0);
    this.roboter.haltung();
    this.stelle(s.x, s.y, this.brett.hoehe(s.cells[s.y][s.x]));
    this.brett.stehe(s.x, s.y);
    this.gezeigt = structuredClone(s);
  }
  private stelle(col: number, row: number, hoehe: number, vor = 0, sprung = 0): void {
    const x = this.brett.x(col) + Math.sin(this.gier) * vor;
    const z = this.brett.z(row) + Math.cos(this.gier) * vor;
    // Ein wenig nach vorn gerückt, damit der Roboter samt Höhe mitten im Feld erscheint
    this.roboter.gruppe.position.set(x, hoehe + sprung, z + 0.06);
    this.roboter.gruppe.rotation.y = this.gier;
    this.brett.rand(col, row, hoehe);
    this.maler.schaue({ x, z });
  }
  private farbe(name: string): void {
    this.roboter.fuelle(name ? pixelFill[name] : "");
    this.maler.setBrush(name ? pixelFill[name] : "#ffffff");
  }

  /**
   * Zeigt den neuen Stand; ein einzelner Befehl wird vorgeführt. `laeuft(true)` und `laeuft(false)` kommen immer paarweise. Die
   * Rückgabe bricht den Befehl ab (Endstand sofort).
   */
  spiele(nach: PixelState, schritt: number, tempo: number, laeuft: (an: boolean) => void): () => void {
    const von = this.gezeigt;
    const gefahren = !!von && (von.x !== nach.x || von.y !== nach.y);
    const gemalt = !!von && von.paints !== nach.paints;
    const zelle = von && !gefahren && von.cols === nach.cols && von.rows === nach.rows ? geaendert(von, nach) : null;
    // Nichts zu sehen (Rechnen, Fragen, Ende des Laufs): eine Reaktion von eben läuft weiter
    if (von && schritt > 0 && !gefahren && !zelle && !gemalt) return () => {};
    window.clearTimeout(this.applaus);
    this.regie.halt();
    this.maler.figur.setBase({ squint: 0 });
    if (this.regie.ruhig || schritt === 0) this.maler.figur.clear();
    if (!von || schritt === 0) {
      this.gier = 0;
      this.gedaechtnis = frischesGedaechtnis();
      this.falsche.clear();
      this.neuFalsch = null;
      this.brett.falsch(this.falsche, null);
      this.farbe(schritt === 0 ? "" : nach.cells[nach.y][nach.x]);
      this.setze(nach);
      // Spritzer und Konfetti des abgebrochenen Laufs sofort zu Ende bringen
      this.regie.teilchen.bild(10);
      this.zeichne();
      return () => {};
    }
    const reaktion = gefahren ? null : reaktionFuer(von, nach, this.setup, this.gedaechtnis);
    // Falsch bemalte Felder bleiben markiert, bis sie richtig übermalt sind; das neue kommt dazu, sobald die Farbe liegt
    const falsch = merkeFalsche(this.falsche, von, nach, this.setup);
    if (!gefahren) this.neuFalsch = falsch;
    this.brett.falsch([...this.falsche].filter((f) => f !== falsch), gefahren ? this.neuFalsch : null);
    let offen = true;
    const ende = () => {
      if (!offen) return;
      offen = false;
      // Die Ansicht wird gerade verlassen: nur noch abmelden
      if (this.zu) return laeuft(false);
      this.setze(nach);
      if (falsch !== null) {
        this.brett.falsch(this.falsche, falsch);
        void this.regie.fahre(320, (t) => this.brett.falsch(this.falsche, falsch, t), { name: "falsch", kurve: verlauf.gleich });
      }
      if (reaktion === "applaus") this.applaus = window.setTimeout(() => {
        this.maler.figur.play("applaus");
        for (const [x, z] of [[-0.36, 0.1], [-0.12, -0.3], [0.14, 0.24], [0.36, -0.12]]) this.regie.teilchen.wirf("konfetti", [x * nach.cols, 0.4, z * nach.rows], { zahl: 15, mass: 1.5 });
      }, 350);
      laeuft(false);
    };
    laeuft(true);
    const dauer = (gefahren ? FAHREN : MALEN) / Math.max(tempo, 0.25);
    if (reaktion === "nicken" || reaktion === "schief") this.maler.figur.play(reaktion);
    const bild = gefahren ? this.fahrt(von, nach) : this.anstrich(von, nach, zelle);
    void this.regie.fahre(dauer, bild, { name: "befehl", kurve: verlauf.gleich }).then(ende);
    return ende;
  }

  /** Fahren: erst in die neue Richtung drehen, dann rollen; Anfahren und Bremsen kippen den Aufbau. */
  private fahrt(von: PixelState, nach: PixelState): (t: number) => void {
    const { brett, roboter } = this;
    brett.alle(nach.cells);
    const [dx, dz] = [nach.x - von.x, nach.y - von.y];
    const weit = Math.hypot(dx, dz);
    const start = this.gier;
    const drehung = ((Math.atan2(dx, dz) - start + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    const los = Math.abs(drehung) > 0.1 ? 0.24 : 0;
    const [ha, hb] = [von, nach].map((s) => brett.hoehe(nach.cells[s.y][s.x]));
    let gerollt = 0;
    let da = false;
    return (t) => {
      this.gier = start + drehung * verlauf.weich(klemme(t / 0.42));
      const s = klemme((t - los) / (0.92 - los));
      const e = verlauf.weich(s);
      roboter.rolle((e - gerollt) * weit);
      gerollt = e;
      roboter.haltung({ nick: -0.17 * verlauf.bogen(klemme(s / 0.45)) + 0.15 * verlauf.bogen(klemme((t - 0.62) / 0.38)), stauch: 0.07 * verlauf.bogen(klemme((t - 0.8) / 0.2)) });
      // Die Nummern am Rahmen springen um, sobald der Roboter das neue Feld erreicht
      if (e > 0.5 && !da) { da = true; brett.stehe(nach.x, nach.y); }
      this.stelle(von.x + dx * e, von.y + dz * e, misch(ha, hb, e), 0, weit > 1.5 ? 0.45 * verlauf.bogen(e) : 0);
    };
  }

  /** Malen: kurz ausholen, Walze aufdrücken und vorschieben; die Farbe läuft los und füllt das Feld bis zum Rand. */
  private anstrich(von: PixelState, nach: PixelState, zelle: { col: number; row: number } | null): (t: number) => void {
    const { brett, roboter } = this;
    // Ohne sichtbare Änderung (Feld hatte die Farbe schon) malt der Roboter trotzdem auf seinem Feld
    const { col, row } = zelle ?? { col: nach.x, row: nach.y };
    const [alt, neu] = [von.cells[row][col], nach.cells[row][col]];
    brett.alle(nach.cells, { col, row });
    this.farbe(neu);
    const [ha, hb] = [brett.hoehe(alt), brett.hoehe(neu)];
    const [ax, az] = [Math.sin(this.gier) * Roboter.WALZE, Math.cos(this.gier) * Roboter.WALZE + 0.06];
    let vorher = 0;
    let gespritzt = false;
    let fertig = false;
    return (t) => {
      const vor = -0.07 * verlauf.bogen(klemme(t / 0.3)) + 0.1 * verlauf.bogen(klemme((t - 0.2) / 0.7));
      roboter.rolle(vor - vorher + (t > 0.2 && t < 0.8 ? 0.012 : 0));
      vorher = vor;
      const druck = verlauf.weich(klemme(t / 0.2)) * (1 - verlauf.weich(klemme((t - 0.82) / 0.18)));
      roboter.haltung({ druck, nick: 0.09 * druck, stauch: 0.05 * verlauf.bogen(klemme((t - 0.15) / 0.3)) });
      const f = klemme((t - 0.16) / 0.68);
      const h = misch(ha, hb, f);
      this.stelle(nach.x, nach.y, h, vor);
      brett.rand(nach.x, nach.y, Math.max(ha, hb));
      if (f < 1) brett.kleckse(col, row, neu, verlauf.aus(f) * 0.985, ax, az, Math.max(ha, hb));
      else if (!fertig) { fertig = true; brett.kleckse(col, row, neu, 0, 0, 0, 0); brett.feld(col, row, neu); }
      if (f > 0.12 && !gespritzt) {
        gespritzt = true;
        if (neu) this.regie.teilchen.wirf("spritzer", [brett.x(col) + ax, 0.08, brett.z(row) + az], { zahl: 9, mass: 0.62, farbe: pixelFill[neu] });
      }
    };
  }

  /** Nutrotto blinzelt ab und zu; dazwischen wird nichts gezeichnet. */
  private blinzle(): void {
    this.blinzeln = window.setTimeout(() => {
      const { figur, group } = this.maler;
      if (group.visible && !figur.playing && !this.regie.unterwegs) void this.regie.fahre(190, (t) => { figur.setBase({ squint: Math.sin(Math.PI * t) }); }, { name: "blinzeln", kurve: verlauf.gleich });
      this.blinzle();
    }, 3200 + Math.random() * 3600);
  }

  raeume(): void {
    this.zu = true;
    cancelAnimationFrame(this.geplant);
    cancelAnimationFrame(this.wunsch);
    window.clearTimeout(this.blinzeln);
    window.clearTimeout(this.applaus);
    window.removeEventListener("weltrand", this.richteEin);
    this.ohneVorab();
    this.regie.dispose();
    this.ohneStimmung();
    this.maler.figur.dispose();
    this.atelier?.dispose();
    this.stage.dispose();
  }
}

/**
 * Um wie viel die Leiste mit dem Stand im Lauf noch wächst: Mehr Befehle und Treffer brauchen mehr Ziffern, neben „Neue Welt“ bricht sie
 * dann um. Der Platz ist von Anfang an eingeplant, damit die Leinwand im Lauf nicht verrutscht. Gemessen an einer unsichtbaren Kopie.
 */
function leisteWaechst(element: HTMLElement): number {
  const leiste = element.closest(".st-stage")?.querySelector<HTMLElement>(".world-stats");
  const zeile = leiste?.parentElement;
  if (!leiste || !zeile) return 0;
  const kopie = leiste.cloneNode(true) as HTMLElement;
  kopie.querySelectorAll("strong").forEach((zahl, i) => {
    zahl.textContent = (zahl.textContent ?? "").replace(/^(\d+)(\s*\/\s*)(\d+)/, "$3$2$3").replace(/^\d+(?!\d*\s*\/)/, (n) => (i ? n : n.padStart(3, "8")));
  });
  const knoepfe = zeile.querySelector<HTMLElement>(".world-actions");
  const frei = zeile.clientWidth - (knoepfe ? knoepfe.offsetWidth + (parseFloat(getComputedStyle(zeile).columnGap) || 0) : 0);
  Object.assign(kopie.style, { position: "absolute", visibility: "hidden", maxWidth: `${frei}px` });
  zeile.append(kopie);
  const mehr = kopie.getBoundingClientRect().height - leiste.getBoundingClientRect().height;
  kopie.remove();
  return Math.max(0, mehr);
}

/** Das Feld, dessen Farbe sich geändert hat */
function geaendert(von: PixelState, nach: PixelState): { col: number; row: number } | null {
  for (let row = 0; row < nach.rows; row++) for (let col = 0; col < nach.cols; col++) if (von.cells[row][col] !== nach.cells[row][col]) return { col, row };
  return null;
}
