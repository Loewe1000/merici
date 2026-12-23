import * as THREE from "three";
import type { AutomatonDef } from "../../../course/universes/automatTypes";
import { Bau, FARBE, klemme, misch, schein, verlauf } from "../welt";
import { maleText, type Kunst } from "./automatArt";
import { nameLines } from "./automatonModel";
import { WAND_Z } from "./automatRaum";
import { glas } from "./automatModell";

/** Anzeigen rund um die Maschine: Zustandstafel mit Glühlampen, Keller, Ausgabetafel und Ergebnis-Schild. */

// ------------------------------------------------------------------ Zustandstafel

export interface Zustandstafel {
  baue(def: AutomatonDef | undefined): void;
  /** Lampe des Zustands an; `fest` = dort geht es nicht weiter (rot) */
  zeige(id: string | undefined, fest?: boolean): void;
}
const TAFEL = { x: -3.24, oben: 4.32, breit: 2.6 };

export function baueZustandstafel(kunst: Kunst, wurzel: THREE.Group): Zustandstafel {
  let gruppe: THREE.Group | null = null;
  let lampen = new Map<string, THREE.Mesh>();
  let marke: THREE.Mesh | null = null;
  const z = WAND_Z + 0.24;
  return {
    baue(def) {
      kunst.frei(gruppe);
      gruppe = null;
      lampen = new Map();
      if (!def?.states.length) return;
      const n = def.states.length;
      const spalten = n > 7 ? 2 : 1;
      const zeilen = Math.ceil(n / spalten);
      const hoch = Math.min(0.72, 3.5 / zeilen);
      const h = 0.56 + zeilen * hoch + 0.1;
      const { x: mx, oben, breit } = TAFEL;
      const my = oben - h / 2;
      const sb = (breit - 0.16) / spalten;
      gruppe = new THREE.Group();
      const b = new Bau();
      b.quader(breit + 0.22, h + 0.22, 0.14, FARBE.holzDunkel, { p: [mx, my, z - 0.1] }, 0.06).quader(breit, h, 0.12, FARBE.petrolDunkel, { p: [mx, my, z - 0.06] }, 0.04);
      for (const s of [-1, 1]) b.rohr(0.02, 0.02, 1.4, FARBE.messing, { p: [mx + s * breit * 0.36, oben + 0.75, z - 0.1] }, 6).kugel(0.06, FARBE.messing, { p: [mx + s * breit * 0.36, oben + 0.13, z - 0.02] }, 10);
      const r = Math.min(0.2, hoch * 0.3);
      const ort = (i: number): [number, number] => [mx - breit / 2 + 0.08 + Math.floor(i / zeilen) * sb + 0.36 + r, oben - 0.54 - ((i % zeilen) + 0.5) * hoch];
      def.states.forEach((s, i) => {
        const [x, y] = ort(i);
        b.rohr(r * 1.16, r * 1.16, 0.06, FARBE.dunkel, { p: [x, y, z], r: [Math.PI / 2, 0, 0] }, 20).ring(r * 1.16, r * 0.12, FARBE.messing, { p: [x, y, z + 0.03] });
        // Endzustand: zweiter Ring, wie der Doppelkreis im Graphen
        if (def.kind !== "mealy" && s.accepting) b.ring(r * 1.55, r * 0.12, "#fff0c0", { p: [x, y, z + 0.03] });
      });
      gruppe.add(b.netz(kunst.mat));
      const schrift = kunst.tafel(breit, h, (g, w) => {
        const u = w / breit;
        maleText(g, "ZUSTÄNDE", 0, 0.08 * u, w, 0.42 * u, { gewicht: 800, farbe: "#ffe3a3", weite: 0.14, gross: 0.72 });
        def.states.forEach((s, i) => {
          const [x, y] = ort(i);
          const px = (x - (mx - breit / 2)) * u;
          const py = (oben - y) * u;
          if (def.start === s.id) {
            g.fillStyle = "#ffe3a3";
            g.beginPath();
            const s0 = px - (r * 1.75 + 0.06) * u;
            g.moveTo(s0, py);
            g.lineTo(s0 - 0.17 * u, py - 0.12 * u);
            g.lineTo(s0 - 0.17 * u, py + 0.12 * u);
            g.fill();
          }
          const links = px + (r * 1.55 + 0.12) * u;
          const rechts = (0.08 + (Math.floor(i / zeilen) + 1) * sb) * u - 0.06 * u;
          maleText(g, nameLines(s.name), links, py - hoch * 0.41 * u, rechts - links, hoch * 0.82 * u, { grund: "#fff3d6", rand: "#d9b46c", rund: 0.18, gewicht: 800, gross: 0.66, luft: 0.12 });
        });
      });
      schrift.netz.position.set(mx, my, z + 0.01);
      schrift.netz.renderOrder = 1;
      gruppe.add(schrift.netz);
      marke = kunst.tafel(sb - 0.02, hoch, (g, w, ho) => {
        g.strokeStyle = "#ffab2e";
        g.lineWidth = ho * 0.09;
        g.beginPath();
        g.roundRect(ho * 0.05, ho * 0.05, w - ho * 0.1, ho * 0.9, ho * 0.2);
        g.stroke();
      }).netz;
      marke.position.z = z + 0.04;
      marke.visible = false;
      gruppe.add(marke);
      def.states.forEach((s, i) => {
        const [x, y] = ort(i);
        const l = kunst.lampe(r, [x, y, z + 0.06]);
        l.userData.spalte = mx - breit / 2 + 0.08 + (Math.floor(i / zeilen) + 0.5) * sb;
        lampen.set(s.id, l);
        gruppe!.add(l);
      });
      wurzel.add(gruppe);
    },
    zeige(id, fest = false) {
      lampen.forEach((l, k) => kunst.stelle(l, fest ? "#ff5a3c" : "#ffb12e", k === id));
      const l = id ? lampen.get(id) : undefined;
      if (marke) marke.visible = !!l;
      if (l && marke) { marke.position.x = l.userData.spalte as number; marke.position.y = l.position.y; }
    },
  };
}

/** Ohne Zustände (Grammatik, Programm) hängt links ein Bauplan statt der Tafel: reiner Schmuck. */
export function bauplan(kunst: Kunst): THREE.Mesh {
  const [breit, hoch] = [2.3, 1.7];
  const blatt = kunst.tafel(breit, hoch, (g, w, h) => {
    g.fillStyle = "#2f6c93";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(255, 255, 255, .16)";
    g.lineWidth = h * 0.004;
    for (let i = 1; i < 16; i++) { g.beginPath(); g.moveTo((i * w) / 16, 0); g.lineTo((i * w) / 16, h); g.moveTo(0, (i * w) / 16); g.lineTo(w, (i * w) / 16); g.stroke(); }
    g.strokeStyle = "#f3f8fb";
    g.lineWidth = h * 0.012;
    g.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h * 0.9);
    const rad = (x: number, y: number, r: number, n: number) => {
      g.beginPath();
      for (let i = 0; i <= n * 4; i++) { const a = (i / (n * 4)) * Math.PI * 2; const q = i % 4 < 2 ? r : r * 0.82; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
      g.stroke();
      for (const q of [0.5, 0.16]) { g.beginPath(); g.arc(x, y, r * q, 0, 7); g.stroke(); }
    };
    rad(w * 0.33, h * 0.44, h * 0.27, 14);
    rad(w * 0.66, h * 0.6, h * 0.19, 10);
    g.setLineDash([h * 0.03, h * 0.02]);
    g.beginPath(); g.moveTo(w * 0.33, h * 0.44); g.lineTo(w * 0.66, h * 0.6); g.moveTo(w * 0.33, h * 0.12); g.lineTo(w * 0.33, h * 0.8); g.stroke();
    g.setLineDash([]);
    maleText(g, "BAUPLAN", w * 0.55, h * 0.1, w * 0.38, h * 0.16, { gewicht: 800, farbe: "#f3f8fb", weite: 0.1, gross: 0.7, luft: 0 });
  }).netz;
  blatt.position.set(-3.2, 3.2, WAND_Z + 0.14);
  blatt.rotation.z = 0.03;
  for (const s of [-1, 1]) { const nagel = kunst.lampe(0.05, [s * (breit / 2 - 0.1), hoch / 2 - 0.09, 0.03]); blatt.add(nagel); }
  return blatt;
}

// ------------------------------------------------------------------ Keller

export interface Keller {
  /** Zeigt den Inhalt sofort (links = oben) */
  setze(inhalt: string): void;
  /** Bereitet den Wechsel vor und liefert die Bewegung: erst wird entnommen, dann fallen neue Steine hinein. */
  wechsle(inhalt: string): (u: number) => void;
}
const STEIN = 0.5;
/** Unter- und Oberkante des senkrechten Mantels: Nur dort steht das Zeichen, sonst liefe es über die Kante. */
const MANTEL = [0.05, STEIN - 0.06];
const STEINFARBEN = [FARBE.rot, FARBE.blau, FARBE.petrol, "#c9731f", "#4c9a5f", "#8d6bb3"];

export function baueKeller(kunst: Kunst, wurzel: THREE.Group, zeichen: string[], boden: string): Keller {
  const gruppe = new THREE.Group();
  gruppe.position.set(2.72, 0, -0.35);
  wurzel.add(gruppe);
  const hoehe = 3.35;
  const b = new Bau();
  b.rohr(0.84, 0.9, 0.12, FARBE.holzDunkel, { p: [0, 0.06, 0] }, 32).rohr(0.76, 0.82, 0.34, FARBE.rot, { p: [0, 0.27, 0] }, 32).ring(0.77, 0.045, FARBE.messing, { p: [0, 0.44, 0], r: [Math.PI / 2, 0, 0] }).ring(0.7, 0.06, FARBE.messing, { p: [0, 0.46 + hoehe, 0], r: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 3; i++) { const w = Math.PI / 6 + (i * 2 * Math.PI) / 3 + Math.PI / 3; b.rohr(0.035, 0.035, hoehe, FARBE.messing, { p: [Math.sin(w) * 0.73, 0.46 + hoehe / 2, Math.cos(w) * 0.73] }, 8); }
  gruppe.add(b.netz(kunst.mat));
  const rohr = glas(new THREE.CylinderGeometry(0.68, 0.68, hoehe, 32, 1, true), 0.17, "#e6fbff");
  rohr.position.y = 0.46 + hoehe / 2;
  const glanz = new THREE.Mesh(new THREE.PlaneGeometry(0.09, hoehe * 0.9), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.42, depthWrite: false }));
  glanz.position.set(-0.42, 0.46 + hoehe / 2, 0.55);
  glanz.renderOrder = 4;
  gruppe.add(rohr, glanz, kunst.text("KELLER", 1.1, 0.28, { gewicht: 800, farbe: "#fff3d6", weite: 0.12, gross: 0.86 }, [0, 0.27, 0.815]));

  // Ein Stein: Drehkörper, dessen Bild vorn das Zeichen trägt; Ober- und Unterseite nehmen die Randfarbe.
  const profil = [[0, 0], [0.54, 0], [0.6, MANTEL[0] - 0.002], [0.6, MANTEL[0]], [0.6, MANTEL[1]], [0.6, MANTEL[1] + 0.002], [0.54, STEIN - 0.02], [0, STEIN - 0.02]];
  const form = kunst.teile(new THREE.LatheGeometry(profil.map(([x, y]) => new THREE.Vector2(x, y)), 36, Math.PI));
  form.computeVertexNormals();
  const uv = form.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, i % profil.length === 4 ? 1 : i % profil.length === 3 ? 0 : 0.02);
  const stoffe = new Map<string, THREE.MeshStandardMaterial>();
  const stoff = (z: string) => {
    let m = stoffe.get(z);
    if (!m) {
      const i = zeichen.indexOf(z);
      const farbe = z === boden ? FARBE.metallDunkel : STEINFARBEN[(i < 0 ? z.charCodeAt(0) : i) % STEINFARBEN.length];
      const bild = kunst.tafel(3.77, MANTEL[1] - MANTEL[0], (g, w, h) => {
        g.fillStyle = farbe;
        g.fillRect(0, 0, w, h);
        maleText(g, z, w / 2 - h, 0, h * 2, h, { gewicht: 800, gross: 0.82, farbe: "#ffffff" });
      }).netz;
      const map = kunst.teile(bild.material.map!);
      bild.material.dispose();
      m = kunst.teile(new THREE.MeshStandardMaterial({ map, roughness: 0.45, emissive: "#ffffff", emissiveMap: map, emissiveIntensity: 0.5 }));
      stoffe.set(z, m);
    }
    return m;
  };
  type Stein = { z: string; m: THREE.Mesh };
  let steine: Stein[] = []; // von unten nach oben
  let fort: Stein[] = [];
  const mass = (n: number) => Math.min(1, (hoehe - 0.1) / (STEIN * Math.max(1, n)));
  const stelle = () => {
    const s = mass(steine.length);
    steine.forEach(({ m }, i) => { m.position.y = 0.48 + i * STEIN * s; m.scale.set(1, s, 1); });
  };
  const raeume = () => { fort.forEach(({ m }) => kunst.frei(m)); fort = []; };
  const neu = (z: string): Stein => {
    // Kein Schatten: Bei vollem Keller wären das ein Dutzend Zeichenaufrufe mehr.
    const m = new THREE.Mesh(form, stoff(z));
    gruppe.add(m);
    return { z, m };
  };
  const leer = kunst.text("leer", 0.8, 0.34, { grund: "#fff3d6", rand: FARBE.messing, gewicht: 800, gross: 0.74 }, [0, 0.8, 0.5]);
  leer.visible = false;
  gruppe.add(leer);
  return {
    setze(inhalt) {
      raeume();
      steine.forEach(({ m }) => kunst.frei(m));
      steine = [...inhalt].reverse().map(neu);
      stelle();
      leer.visible = !steine.length;
    },
    wechsle(inhalt) {
      raeume();
      stelle();
      const ziel = [...inhalt].reverse();
      let gleich = 0;
      while (gleich < ziel.length && gleich < steine.length && ziel[gleich] === steine[gleich].z) gleich++;
      // Oben entnehmen und das Gleiche ablegen soll man sehen: Der oberste Stein bleibt nur liegen, wenn sich gar nichts ändert.
      fort = steine.slice(gleich);
      const kommt = ziel.slice(gleich).map(neu);
      steine = [...steine.slice(0, gleich), ...kommt];
      const s = mass(steine.length);
      const hoch = fort.map(({ m }) => m.position.y);
      const halb = fort.length && kommt.length ? 0.45 : 0;
      kommt.forEach(({ m }) => (m.visible = false));
      leer.visible = false;
      return (u) => {
        const raus = klemme(u / (halb || 1));
        fort.forEach(({ m }, i) => {
          m.position.y = misch(hoch[i], 0.46 + hoehe + 0.9, verlauf.an(raus));
          m.scale.setScalar(raus > 0.75 ? klemme((1 - raus) / 0.25, 0.001) : 1);
        });
        steine.slice(0, gleich).forEach(({ m }, i) => { m.position.y = 0.48 + i * STEIN * s; m.scale.y = s; });
        kommt.forEach(({ m }, i) => {
          const t = klemme((u - halb - i * 0.08) / (1 - halb - (kommt.length - 1) * 0.08));
          m.visible = t > 0;
          m.scale.set(1, s, 1);
          m.position.y = misch(0.46 + hoehe + 0.5, 0.48 + (gleich + i) * STEIN * s, verlauf.huepf(t));
        });
        if (u >= 1) { raeume(); leer.visible = !steine.length; }
      };
    },
  };
}

// ------------------------------------------------------------------ Ausgabetafel (Mealy)

export interface Ausgabe {
  leere(): void;
  /** Hängt einen Zettel an und liefert seine Bewegung */
  haenge(text: string): (u: number) => void;
  readonly zahl: number;
}
export function baueAusgabe(kunst: Kunst, wurzel: THREE.Group, zeichen: string[]): Ausgabe {
  const [mx, my, breit, hoch] = [3.42, 3.27, 2.6, 2.1];
  const z = WAND_Z + 0.24;
  const b = new Bau();
  b.quader(breit + 0.22, hoch + 0.22, 0.14, FARBE.holzDunkel, { p: [mx, my, z - 0.1] }, 0.06).quader(breit, hoch, 0.12, FARBE.petrolDunkel, { p: [mx, my, z - 0.06] }, 0.04);
  for (const s of [-1, 1]) b.rohr(0.02, 0.02, 1.4, FARBE.messing, { p: [mx + s * breit * 0.36, my + hoch / 2 + 0.75, z - 0.1] }, 6).kugel(0.06, FARBE.messing, { p: [mx + s * breit * 0.36, my + hoch / 2 + 0.13, z - 0.02] }, 10);
  wurzel.add(b.netz(kunst.mat), kunst.text("AUSGABE", breit, 0.42, { gewicht: 800, farbe: "#ffe3a3", weite: 0.14, gross: 0.72 }, [mx, my + hoch / 2 - 0.28, z + 0.01]));
  // Lange Ausgaben („gehen“) brauchen breite Zettel, sonst wird die Schrift zu klein.
  const lang = Math.max(1, ...zeichen.map((t) => t.length));
  const [spalten, zeilen] = lang > 3 ? [2, 4] : lang > 2 ? [3, 3] : [5, 3];
  const [zb, zh] = [(breit - 0.2) / spalten, zeilen > 3 ? 0.385 : 0.5];
  let zettel: THREE.Mesh[] = [];
  let zahl = 0;
  const ort = (i: number): [number, number, number] => [mx - breit / 2 + 0.1 + ((i % spalten) + 0.5) * zb, my + hoch / 2 - 0.51 - zh / 2 - Math.floor(i / spalten) * (zh + 0.02), z + 0.03];
  return {
    get zahl() { return zahl; },
    leere() { zettel.forEach((m) => kunst.frei(m)); zettel = []; zahl = 0; },
    haenge(text) {
      // Voll: Die älteste Zeile rückt oben heraus.
      if (zettel.length >= spalten * zeilen) {
        zettel.splice(0, spalten).forEach((m) => kunst.frei(m));
        zettel.forEach((m, i) => { m.position.x = ort(i)[0]; m.position.y += ort(i)[1] - m.userData.y; m.userData.y = ort(i)[1]; });
      }
      zahl++;
      const m = kunst.text(text, zb - 0.06, zh - 0.05, { grund: "#fffaf0", rand: "#e0b76a", rund: 0.16, gewicht: 800, gross: lang > 3 ? 0.96 : 0.8, luft: 0.1, farbe: FARBE.rotDunkel });
      const [x, y, zz] = ort(zettel.length);
      m.position.set(x, y, zz);
      m.userData.y = y;
      zettel.push(m);
      wurzel.add(m);
      return (u) => {
        const k = Math.max(0.01, verlauf.feder(u));
        m.scale.set(k, k, 1);
        m.position.y = (m.userData.y as number) + (1 - u) * 0.3;
      };
    },
  };
}

// ------------------------------------------------------------------ Ergebnis-Schild

export type SchildArt = "ok" | "wrong" | "stuck" | "plain";
export interface Schild {
  weg(): void;
  /** Lässt das Schild an seinen Ketten herunter */
  zeige(art: SchildArt, text: string, unter?: string): (u: number) => void;
}
const SCHILDFARBE: Record<SchildArt, [string, string]> = { ok: ["#2f8f50", "#1f6a39"], wrong: ["#cf3f2a", "#97281a"], stuck: ["#c9691b", "#8f460c"], plain: ["#2b6299", "#1d4470"] };

export function baueSchild(kunst: Kunst, wurzel: THREE.Group): Schild {
  const [breit, hoch] = [3.16, 1.02];
  let gruppe: THREE.Group | null = null;
  const rahmen = new Bau().quader(breit + 0.18, hoch + 0.18, 0.12, FARBE.messing, { p: [0, 0, -0.08] }, 0.12);
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) rahmen.ring(0.07, 0.022, FARBE.metallDunkel, { p: [s * 1.15, hoch / 2 + 0.17 + i * 0.13, -0.08], r: [0, i % 2 ? Math.PI / 2 : 0, 0] });
  const form = kunst.teile(rahmen.geometrie());
  return {
    weg() { kunst.frei(gruppe); gruppe = null; },
    zeige(art, text, unter = "") {
      this.weg();
      const g0 = (gruppe = new THREE.Group());
      const halter = new THREE.Mesh(form, kunst.mat);
      halter.castShadow = true;
      const [hell, tief] = SCHILDFARBE[art];
      const blatt = kunst.tafel(breit, hoch, (g, w, h) => {
        const v = g.createLinearGradient(0, 0, 0, h);
        v.addColorStop(0, hell);
        v.addColorStop(1, tief);
        g.fillStyle = v;
        g.beginPath();
        g.roundRect(0, 0, w, h, h * 0.12);
        g.fill();
        g.strokeStyle = "rgba(255, 255, 255, .5)";
        g.lineWidth = h * 0.025;
        g.beginPath();
        g.roundRect(h * 0.06, h * 0.06, w - h * 0.12, h * 0.88, h * 0.09);
        g.stroke();
        // Zeichen im hellen Kreis: Haken, Kreuz, Ausrufezeichen oder Punkt
        const [cx, cy, r] = unter ? [h * 0.4, h * 0.34, h * 0.23] : [h * 0.5, h / 2, h * 0.29];
        g.fillStyle = "#fffaf0";
        g.beginPath();
        g.arc(cx, cy, r, 0, 7);
        g.fill();
        g.strokeStyle = g.fillStyle = tief;
        g.lineWidth = r * 0.34;
        g.lineCap = g.lineJoin = "round";
        const zug = (p: [number, number][]) => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(cx + x * r, cy + y * r) : g.moveTo(cx + x * r, cy + y * r))); g.stroke(); };
        if (art === "ok") zug([[-0.45, 0.02], [-0.12, 0.38], [0.48, -0.34]]);
        else if (art === "wrong") { zug([[-0.36, -0.36], [0.36, 0.36]]); zug([[0.36, -0.36], [-0.36, 0.36]]); }
        else { if (art === "stuck") zug([[0, -0.5], [0, 0.1]]); g.beginPath(); g.arc(cx, cy + (art === "stuck" ? 0.48 * r : 0), r * 0.2, 0, 7); g.fill(); }
        // Die zweite Zeile nutzt die ganze Breite: „erwartet: …“ muss auch im niedrigen Rahmen lesbar sein.
        const links = unter ? h * 0.7 : h * 0.88;
        maleText(g, text, links, unter ? h * 0.08 : 0, w - links - h * 0.12, unter ? h * 0.52 : h, { gewicht: 800, farbe: "#ffffff", gross: unter ? 0.8 : 0.44, luft: 0 });
        if (unter) maleText(g, unter, h * 0.12, h * 0.58, w - h * 0.24, h * 0.34, { gewicht: 700, farbe: "#fff3d6", gross: 0.92, luft: 0 });
      }).netz;
      g0.add(halter, blatt);
      const schimmer = schein(hell, 2.2, 0.35);
      schimmer.position.z = -0.4;
      g0.add(schimmer);
      g0.position.set(0.1, 5.6, 0.45);
      g0.scale.setScalar(0.92);
      wurzel.add(g0);
      return (u) => {
        g0.position.y = misch(5.8, 4.0, verlauf.feder(u));
        g0.rotation.z = Math.sin(u * 9) * (1 - u) * 0.05;
      };
    },
  };
}
