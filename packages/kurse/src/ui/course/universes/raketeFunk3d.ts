/**
 * Der Funkraum an Bord: ein warmer Kommandostand aus Holz und Messing. Oben kommt der Funkspruch als Papierstreifen an, unten leuchtet
 * die Antwort in Glühröhren. Daneben sitzt Nutrotto mit Kopfhörer an der Taste, bei Caesar-Aufgaben steht dort die Drehscheibe.
 * Die Aufteilung (breit, schmal, flach) rechnet raketeFunkPlan.ts.
 *
 * Abbildung Welt -> Szene
 *   Alles hängt an einer Tafel (`board`), die um die Blickhöhe der Kamera nach hinten gekippt ist: In der Grundansicht schaut man
 *   senkrecht darauf. Achsen der Tafel: x nach rechts, y nach oben (Bildschirm), z zum Betrachter; die Front liegt bei z = 0.
 *   Zeichen i des Funkspruchs steht in Zeile floor(i / Zeilenlänge), Wörter werden nicht getrennt; die Ausgabe erscheint von links.
 */
import * as THREE from "three";
import type { Value } from "../../../course/engine";
import { ALPHABET, type FunkKind } from "../../../course/universes/rakete";
import { Bau, dielen, FARBE, klemme, leuchtMaterial, Q, weltMaterial, zahnrad, zufall } from "../welt";
import { deckend, funkelTextur, gemalt, gerade, glanzTextur, hash, lichtfleck, rund } from "./raketeBuehne";
import { DREHT, plane, SCHLUESSEL, type Form } from "./raketeFunkPlan";
import { baueLeiste, baueScheibe, type Hilfe } from "./raketeFunkScheibe";
import { eckig, GOLD, messingschild, tafel, text, TINTE } from "./raketeFunkTafel";
import { bitLabel, outputLines, PER_ROW, shortText, stripRows, type OutputLine } from "./raketeFunkText";
import { animate, disposeObject, ease, reducedMotion, type Stage } from "./stage3d";
import { WeltFigur } from "./weltFigur";

export { wrapText } from "./raketeFunkText";

export const FUNK_VIEW = new THREE.Vector3(0, 1.1, 1);
const KIPP = Math.atan2(FUNK_VIEW.y, FUNK_VIEW.z);
const PAPIER = "#fbecc6";

export interface FunkView {
  /** Wie viele read()-Aufrufe schon erfolgt sind. */
  read: number;
  output: Value[];
}
interface FunkConfig {
  kind: FunkKind;
  inputs: Value[];
  /** Aufteilung des Pults (Standard: breit) */
  form?: Form;
  /** Fahrt der Ansicht (Regie); ohne Angabe zeichnet `animate` */
  fahre?: (ms: number, bild: (t: number) => void, fertig: (abbruch: boolean) => void) => () => void;
}
export interface Funkraum {
  board: THREE.Group;
  /** Kasten um das Pult, den die Kamera einpasst */
  kasten: THREE.Box3;
  /** Zustand sofort zeigen. */
  show(view: FunkView): void;
  /** Vom gezeigten zum neuen Zustand überblenden; `done` kommt am Ende (auch beim Abbruch). */
  play(from: FunkView, to: FunkView, speed: number, done: () => void): () => void;
  /** Leises Leben (Figur, Antenne, Lampen); `seconds` = Zeit */
  idle(seconds: number): void;
  /** Gezeigter Zustand in Zahlen (Scheibenwinkel in Schritten, Ausgabezeilen, gelesene Zeichen). */
  snapshot(): { steps: number; lines: string[]; read: number; marks: string[] };
  dispose(): void;
}

const misch = (a: string, b: string, t: number) => `#${new THREE.Color(a).lerp(new THREE.Color(b), klemme(t)).getHexString()}`;

/** Rundes Fenster mit Blick ins All */
function fenster(r: number, saat: number): THREE.Mesh {
  const map = gemalt(256, 256, (g, w) => {
    g.fillStyle = gerade(g, 0, 0, w * 0.4, w, [[0, "#111a52"], [0.6, "#1b3a7c"], [1, "#157088"]]) ?? "#16286a";
    g.fillRect(0, 0, w, w);
    for (let i = 0; i < 12; i++) {
      const [x, y, q] = [hash(i, saat) * w, hash(i, saat, 1) * w, (0.16 + hash(i, saat, 2) * 0.2) * w];
      const f = ["#a48be0", "#ec9cbc", "#5fd9d3"][i % 3];
      g.fillStyle = rund(g, x, y, q, [[0, deckend(f, 0.3)], [1, deckend(f, 0)]]) ?? "transparent";
      g.fillRect(0, 0, w, w);
    }
    for (let i = 0; i < 40; i++) {
      g.fillStyle = deckend("#fff6e0", 0.4 + hash(i, saat, 5) * 0.6);
      g.beginPath();
      g.arc(hash(i, saat, 3) * w, hash(i, saat, 4) * w, 0.6 + hash(i, saat, 6) * 1.6, 0, Math.PI * 2);
      g.fill();
    }
    const [px, py, pr] = [w * (saat % 2 ? 0.66 : 0.36), w * 0.6, w * 0.2];
    g.fillStyle = rund(g, px - pr * 0.4, py - pr * 0.5, pr * 1.7, saat % 2 ? [[0, "#ffd9b0"], [0.5, "#e98a5a"], [1, "#6a3560"]] : [[0, "#d6fff0"], [0.5, "#4fb5ba"], [1, "#23407c"]]) ?? "#4fb5ba";
    g.beginPath();
    g.arc(px, py, pr, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "rgba(255,228,200,.8)";
    g.lineWidth = w * 0.02;
    g.beginPath();
    g.ellipse(px, py, pr * 1.6, pr * 0.42, -0.35, -0.35, Math.PI + 0.35);
    g.stroke();
  });
  return new THREE.Mesh(new THREE.CircleGeometry(r, 40), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
}

export function buildFunkraum(stage: Stage, { kind, inputs, form = "breit", fahre }: FunkConfig): Funkraum {
  const { message, rows } = stripRows(kind, inputs);
  const plan = plane(kind, inputs, form);
  const { breite, hoehe, rand: RAND, streifen: STREIFEN, cell, zeileH, kopfzeile, zeilenEin, zeilenAus, ein, aus, regal } = plan;
  const breitForm = form === "breit";
  // Caesar-Aufgaben mit Schlüssel als erster Eingabe: die Scheibe dreht sich auf den Schlüssel.
  const mitSchluessel = SCHLUESSEL.includes(kind);
  const dreht = DREHT.includes(kind);
  const schluessel = (view: FunkView): number => {
    if (mitSchluessel) return view.read >= 1 && typeof inputs[0] === "number" ? inputs[0] : 0;
    const wert = view.output[0];
    return kind === "crack" && typeof wert === "number" && Number.isFinite(wert) ? ((wert % 26) + 26) % 26 : 0;
  };

  const board = new THREE.Group();
  board.rotation.x = -KIPP;
  stage.scene.add(board);
  const mat = weltMaterial({ roughness: 0.68 });
  const b = new Bau();
  const licht = new Bau();

  /* ---------------------------------------------------------- Raum: Bretterwand, Fenster, Rohre, Tisch */
  const wandZ = -1.5;
  b.quader(64, 46, 0.2, "#1c4650", { p: [0, 0, wandZ - 0.35] }, 0);
  for (let i = 0; i < 34; i++) b.quader(1.76, 44, 0.3, ["#2f6c76", "#2a636d", "#34747d", "#2c6771"][Math.floor(zufall(i + 2) * 4)], { p: [(i - 16.5) * 1.8, 0, wandZ - 0.15] }, 0.05);
  const [oben, unten] = [hoehe / 2, -hoehe / 2];
  b.quader(62, 0.34, 0.34, FARBE.holzDunkel, { p: [0, oben + 0.75, wandZ + 0.1] }, 0.06);
  for (const [dy, r, farbe] of [[1.15, 0.12, FARBE.messing], [1.5, 0.08, FARBE.petrol]] as const) {
    b.rohr(r, r, 62, farbe, { p: [0, oben + dy, wandZ + 0.3], r: [0, 0, Q] }, 10);
    for (let i = -5; i <= 5; i++) b.rohr(r * 1.5, r * 1.5, 0.22, FARBE.messing, { p: [i * 4.3 + dy, oben + dy, wandZ + 0.3], r: [0, 0, Q] }, 12);
  }
  const fensterOrte: [number, number, number][] = [[-breite * 0.3, oben + 3.4, 1.5], [breite * 0.02, oben + 3.55, 1.5], [breite * 0.33, oben + 3.4, 1.5], [-breite / 2 - 2.6, 1.3, 1.7], [breite / 2 + 2.6, 1.3, 1.7]];
  fensterOrte.forEach(([x, y, r], i) => {
    const f = fenster(r, i + 3);
    f.position.set(x, y, wandZ + 0.06);
    board.add(f);
    b.teil(new THREE.TorusGeometry(r + 0.06, 0.2, 10, 40), FARBE.messing, { p: [x, y, wandZ + 0.08], glatt: true });
    for (let k = 0; k < 8; k++) b.kugel(0.075, "#b9801f", { p: [x + Math.cos((k + 0.5) * Q * 0.5) * (r + 0.06), y + Math.sin((k + 0.5) * Q * 0.5) * (r + 0.06), wandZ + 0.27] }, 8);
  });
  // Tisch unter dem Pult mit Kleinkram
  dielen(b, 60, 3, { y: unten - 0.5, z: 0, brett: 1, farben: ["#c2874e", "#b97e47", "#cb9158"] });
  b.quader(60, 0.5, 0.3, FARBE.holzDunkel, { p: [0, unten - 0.75, 1.5] }, 0.05).quader(60, 9, 0.3, "#7c4f2e", { p: [0, unten - 5.4, 1.2] }, 0);
  for (let i = -8; i <= 8; i++) b.quader(2.9, 2.6, 0.12, "#8b5a35", { p: [i * 3.4, unten - 2.7, 1.4] }, 0.1).rohr(0.12, 0.12, 0.16, FARBE.messing, { p: [i * 3.4, unten - 1.9, 1.5], r: [Q, 0, 0] }, 12);

  /* ---------------------------------------------------------- Pult */
  b.quader(breite + 0.5, hoehe + 0.5, 1.6, FARBE.holzDunkel, { p: [0, 0, -0.95] }, 0.34);
  b.quader(breite, hoehe, 0.3, "#b67c49", { p: [0, 0, -0.15] }, 0.12);
  for (const sx of [-1, 1])
    for (const sy of [-1, 1]) {
      const [x, y] = [(sx * breite) / 2, (sy * hoehe) / 2];
      b.quader(0.95, 0.2, 0.2, FARBE.messing, { p: [x - sx * 0.33, y + sy * 0.12, -0.05] }, 0.05).quader(0.2, 0.95, 0.2, FARBE.messing, { p: [x + sx * 0.12, y - sy * 0.33, -0.05] }, 0.05);
      b.kugel(0.075, "#b9801f", { p: [x - sx * 0.62, y + sy * 0.12, 0.06] }, 8);
    }
  const rahmen = (x: number, y: number, w: number, h: number, farbe: string) => {
    b.quader(w, h, 0.2, FARBE.messing, { p: [x, y, 0.03] }, 0.09).quader(w - 0.16, h - 0.16, 0.2, farbe, { p: [x, y, 0.07] }, 0.07);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) b.kugel(0.06, FARBE.messing, { p: [x + sx * (w / 2 - 0.24), y + sy * (h / 2 - 0.24), 0.17] }, 8);
  };
  rahmen(ein.x, ein.y, ein.w, ein.h, "#2a6d6f");
  rahmen(aus.x, aus.y, aus.w, aus.h, "#5a3a26");

  // Zeilen und Röhren sitzen unter dem Schildchen in der Mitte des übrigen Platzes.
  const luftig = breitForm && !plan.scheibe;
  const tief = luftig ? 0.2 : 0.24;
  const schildHoch = luftig ? 0.36 : 0.32;
  const yEin = ein.y - tief;
  const yAus = aus.y - tief;

  /* ---------------------------------------------------------- Eingang: Papierstreifen zwischen zwei Rollen */
  const streifenH = kopfzeile + zeileH * zeilenEin;
  const lit = new Float32Array(message.length);
  const marks: string[] = Array.from({ length: message.length }, (_, i) => bitLabel(kind, i));
  for (const s of [-1, 1]) {
    const x = ein.x + s * (STREIFEN / 2 + 0.06);
    b.rohr(0.2, 0.2, streifenH + 0.1, "#f3dfb0", { p: [x, yEin, 0.22] }, 16);
    for (const e of [-1, 1]) b.rohr(0.27, 0.27, 0.1, FARBE.messing, { p: [x, yEin + e * (streifenH / 2 + 0.07), 0.22] }, 16);
  }
  const streifen = tafel(STREIFEN, streifenH, 130, (g, w, h) => {
    g.fillStyle = PAPIER;
    g.fillRect(0, 0, w, h);
    g.fillStyle = gerade(g, 0, 0, w, 0, [[0, "rgba(120,80,30,.35)"], [0.035, "rgba(120,80,30,0)"], [0.965, "rgba(120,80,30,0)"], [1, "rgba(120,80,30,.35)"]]) ?? PAPIER;
    if (g.fillStyle) g.fillRect(0, 0, w, h);
    // Führungslöcher am Rand jeder Zeile
    g.fillStyle = "rgba(42,109,111,.75)";
    for (let r = 0; r < zeilenEin; r++)
      for (let x = 0.31; x < w; x += 0.62)
        for (const y of [kopfzeile + r * zeileH + 0.1, kopfzeile + (r + 1) * zeileH - 0.1]) { g.beginPath(); g.arc(x, y, 0.045, 0, Math.PI * 2); g.fill(); }
    rows.forEach((zeile, r) => {
      const y = kopfzeile + r * zeileH;
      if (kind === "huffTree" || kind === "huffLengths") {
        // Häufigkeiten als Karteikarten: links der Buchstabe, rechts seine Zahl
        const glut = lit[zeile.start];
        zeile.text.split(" · ").forEach((paar, k) => {
          const [buchstabe, zahl] = paar.split(" ");
          const [kw, kh] = [zeileH > 2 ? 4.9 : 4.2, zeileH - 0.4];
          const x = w / 2 + (k ? 0.35 : -0.35 - kw);
          eckig(g, x, y + 0.2, kw, kh, 0.14);
          g.fillStyle = misch("#fff8e4", GOLD, glut * 0.8);
          g.fill();
          g.strokeStyle = misch("#dcc38d", "#c9741a", glut);
          g.lineWidth = 0.03;
          g.stroke();
          eckig(g, x, y + 0.2, kh * 1.15, kh, 0.14);
          g.fillStyle = "#2a6d6f";
          g.fill();
          text(g, buchstabe, x + kh * 0.575, y + zeileH * 0.52, kh * 0.78, "#fff4d6");
          text(g, zahl, x + kh * 1.15 + (kw - kh * 1.15) / 2, y + zeileH * 0.52, kh * 0.78, TINTE);
        });
        return;
      }
      const block = kind === "hammingMessage";
      // Stelle und Rolle („3 d1“) brauchen Luft zum Nachbarn: Die Kärtchen teilen sich die ganze Breite.
      const karte = marks[zeile.start]?.includes(" ") && !block ? Math.max(cell, Math.min(1.75, (STREIFEN - 0.3) / zeile.text.length)) : cell;
      const links = block ? STREIFEN - 0.3 - 7 * karte : (STREIFEN - zeile.text.length * karte) / 2;
      if (block && r === 0) {
        // Kopfzeile: Stelle und Rolle gelten für alle drei Blöcke
        eckig(g, 0.3, 0.13, w - 0.6 + 0.04, kopfzeile - 0.13, 0.12);
        g.fillStyle = "#2a6d6f";
        g.fill();
        text(g, "Stelle", links - 0.22, 0.13 + (kopfzeile - 0.13) * 0.54, 0.44, "#fff4d6", "right");
        for (let c = 0; c < 7; c++) {
          g.fillStyle = "rgba(255,244,214,.4)";
          g.fillRect(links + c * karte - 0.014, 0.24, 0.028, kopfzeile - 0.35);
          text(g, marks[c], links + (c + 0.5) * karte, 0.13 + (kopfzeile - 0.13) * 0.54, 0.46, "#fff4d6");
        }
      }
      if (block) text(g, `Block ${r}`, links - 0.22, y + zeileH * 0.52, 0.44, "#6b4a22", "right");
      [...zeile.text].forEach((zeichen, c) => {
        const i = zeile.start + c;
        const x = links + c * karte;
        const glut = lit[i];
        eckig(g, x + 0.045, y + 0.2, karte - 0.09, zeileH - 0.4, 0.12);
        g.fillStyle = glut > 0.02 ? misch("#fff8e4", GOLD, glut) : "#fff8e4";
        if (zeichen !== " " || glut > 0.02) g.fill();
        g.strokeStyle = glut > 0.02 ? misch("#d9bb7c", "#c9741a", glut) : "#dcc38d";
        g.lineWidth = 0.028;
        if (zeichen !== " ") g.stroke();
        if (zeichen === " ") return;
        text(g, zeichen, x + karte / 2, y + 0.2 + (zeileH - 0.4) * (block ? 0.54 : marks[i] ? 0.37 : 0.43), block ? zeileH * 0.64 : cell * (marks[i] ? 0.7 : 0.76), TINTE);
        if (block) return;
        // Unter dem Buchstaben: Antwort (falls vorhanden) oder Lochmuster der Stelle im Alphabet
        const yUnten = y + zeileH - 0.2 - (zeileH - 0.4) * 0.14;
        if (marks[i]) text(g, marks[i], x + karte / 2, yUnten - 0.04, Math.min(cell * 0.43, 0.54), "#a03a12");
        else {
          const bits = ALPHABET.indexOf(zeichen) + 1;
          for (let k = 0; k < 5; k++) {
            g.fillStyle = bits & (16 >> k) ? "#7a5a34" : "rgba(122,90,52,.2)";
            g.beginPath();
            g.arc(x + cell * (0.24 + 0.13 * k), yUnten, 0.036, 0, Math.PI * 2);
            g.fill();
          }
        }
      });
    });
  });
  streifen.mesh.position.set(ein.x, yEin, 0.44);
  board.add(streifen.mesh);
  const schildEin = messingschild("FUNKSPRUCH · EINGANG", STREIFEN);
  schildEin.mesh.position.set(ein.x - (STREIFEN - schildEin.breite) / 2, ein.y + ein.h / 2 - schildHoch, 0.24);
  board.add(schildEin.mesh);

  /* ---------------------------------------------------------- Ausgang: Glühröhren */
  const { breite: ausB, cell: cellGrund, zeileH: ausZ } = plan.roehren;
  const ausH = ausZ * zeilenAus;
  const roehrenGrund = Math.min(PER_ROW, Math.floor(ausB / cellGrund + 1e-6));
  let gezeigt: OutputLine[] = [];
  const anzeige = tafel(ausB, ausH, 130, (g, w, h) => {
    eckig(g, 0, 0, w, h, 0.16);
    g.fillStyle = "#1d1210";
    g.fill();
    const zeilenJetzt = gezeigt.slice(-zeilenAus);
    // Eine Antwort ist länger als die Röhren: Alle Zeilen bekommen mehr, dafür schmalere Röhren. So bleiben Zeichen und Bits abzählbar.
    const laengste = Math.max(0, ...zeilenJetzt.map((z) => z.text.length));
    const mehr = laengste > roehrenGrund && laengste <= PER_ROW;
    const roehren = mehr ? laengste : roehrenGrund;
    const ausC = mehr ? ausB / laengste : cellGrund;
    const linksAlle = (w - roehren * ausC) / 2;
    for (let r = 0; r < zeilenAus; r++) {
      const y = r * ausZ;
      const wort = zeilenJetzt[r]?.text ?? "";
      if (wort.length > roehren) {
        // Zu lang für die Röhren: eine durchgehende Leuchtschrift
        const groesse = Math.min(ausC * 0.74, (w - 0.6) / (wort.length * 0.6));
        g.shadowColor = "#ff8a2a";
        g.shadowBlur = 22;
        text(g, wort, w / 2, y + ausZ * 0.52, groesse, "#ffd98a");
        g.shadowBlur = 0;
        continue;
      }
      const ab = Math.floor((roehren - wort.length) / 2);
      for (let k = 0; k < roehren; k++) {
        const x = linksAlle + k * ausC;
        const zeichen = wort[k - ab] ?? " ";
        const an = zeichen !== " ";
        const [gx, gy, gw, gh] = [x + ausC * 0.07, y + ausZ * 0.08, ausC * 0.86, ausZ * 0.8];
        g.beginPath();
        g.roundRect(gx, gy, gw, gh, [gw * 0.42, gw * 0.42, 0.06, 0.06]);
        g.fillStyle = an ? "#5a2a12" : "#35231c";
        g.fill();
        if (an) {
          g.fillStyle = rund(g, x + ausC / 2, y + ausZ * 0.48, ausC * 0.62, [[0, "rgba(255,160,60,.62)"], [1, "rgba(255,120,30,0)"]]) ?? "#5a2a12";
          g.fill();
        }
        g.strokeStyle = an ? "rgba(255,196,120,.75)" : "rgba(255,220,180,.2)";
        g.lineWidth = 0.026;
        g.stroke();
        g.fillStyle = FARBE.messing;
        g.fillRect(gx - ausC * 0.01, gy + gh - 0.02, gw + ausC * 0.02, ausZ * 0.075);
        if (an) {
          g.shadowColor = "#ff8a2a";
          g.shadowBlur = 20;
          text(g, zeichen, x + ausC / 2, y + ausZ * 0.5, ausC * 0.72, "#ffe3a0");
          g.shadowBlur = 0;
        }
        g.fillStyle = "rgba(255,255,255,.16)";
        eckig(g, gx + gw * 0.14, gy + gh * 0.16, gw * 0.09, gh * 0.5, gw * 0.045);
        g.fill();
      }
    }
  });
  anzeige.mesh.position.set(aus.x, yAus, 0.24);
  board.add(anzeige.mesh);
  const schildAus = messingschild("ANTWORT · AUSGANG", ausB);
  schildAus.mesh.position.set(aus.x - (ausB - schildAus.breite) / 2, aus.y + aus.h / 2 - schildHoch, 0.24);
  board.add(schildAus.mesh);
  // Leitung vom Eingang zum Ausgang
  const xRohr = ein.x + STREIFEN / 2 - 0.5;
  const yRohr = (ein.y - ein.h / 2 + aus.y + aus.h / 2) / 2;
  const spalt = [ein.x + ein.w / 2, aus.x - aus.w / 2];
  if (form === "flach") b.rohr(0.09, 0.09, spalt[1] - spalt[0] + 0.4, FARBE.messing, { p: [(spalt[0] + spalt[1]) / 2, ein.y + ein.h / 2 - 0.25, 0.12], r: [0, 0, Q] }, 12);
  else if (!regal && !plan.leiste) b.rohr(0.09, 0.09, 0.9, FARBE.messing, { p: [xRohr, yRohr, 0.2] }, 12);

  /* ---------------------------------------------------------- Drehscheibe oder Buchstabenleiste */
  const hervor = new Set<number>();
  if (kind === "crack" || kind === "crackFull") hervor.add(4); // E: häufigster Buchstabe im Deutschen
  let hilfe: Hilfe | null = null;
  for (const f of [plan.scheibe, plan.leiste]) if (f) rahmen(f.x, f.y, f.w, f.h, breitForm ? "#2a6d6f" : "#3c2a20");
  const anfrage = { board, b, mat, dreht, hervor };
  if (plan.scheibe) hilfe = baueScheibe({ ...anfrage, x: plan.scheibe.x, y: -0.06 });
  if (plan.leiste) hilfe = baueLeiste({ ...anfrage, ...plan.leiste, w: plan.leiste.w - 0.3, h: plan.leiste.h - 0.2 });

  /* ---------------------------------------------------------- Figur, Lautsprecher, Antenne, Messuhr, Röhren */
  // Im Regal zwischen Eingang und Ausgang oder (breit, ohne Scheibe) in den Spalten daneben; flach steht dort nur die Figur.
  const spalten = breitForm && !plan.scheibe;
  const figur = regal || spalten ? new WeltFigur() : null;
  const seitenX = ein.w / 2 + 1.475;
  const membran = new THREE.Group();
  const schuessel = new THREE.Group();
  const zeiger = new THREE.Group();
  const glut = leuchtMaterial("#ff9a3c", 0.7);
  const lampe = leuchtMaterial("#ff5a3d", 0.8);
  const wellen: THREE.Mesh<THREE.TorusGeometry, THREE.MeshBasicMaterial>[] = [];
  let hand = { ruhe: 0, tippt: 0 };
  if (figur) {
    const s = Math.min(1, hoehe / 7.8);
    /** Boden der Geräte und Orte: Lautsprecher, Figur, Messuhr, Antenne */
    const boden = regal ? regal.y - regal.h / 2 + 0.12 : -hoehe / 2 + RAND + 0.1;
    const schmalesRegal = regal && regal.w < 9;
    const lage = regal
      ? { laut: [regal.x - (schmalesRegal ? 1.85 : 4.8), regal.y, schmalesRegal ? 0.72 : 0.95], fig: [regal.x - (schmalesRegal ? 0 : 2.1), boden, Math.min(3.1, regal.h - 0.3)], uhr: [regal.x + (schmalesRegal ? 1.85 : 0.45), regal.y, schmalesRegal ? 0.72 : 0.82], ant: [regal.x + 5, boden, 0.75], roehre: [regal.x + 2.8, boden, 0.95] }
      : { laut: [-seitenX, hoehe / 2 - RAND - 1.2 * s, 1.1 * s], fig: [-seitenX, boden, 3 * s], uhr: [seitenX, boden + 2.75 * s, 0.95 * s], ant: [seitenX, hoehe / 2 - RAND - 2.35 * s, 0.95 * s], roehre: [seitenX, boden, 0.95 * s] };
    if (regal) rahmen(regal.x, regal.y, regal.w, regal.h, "#3c2a20");
    b.quader(regal ? regal.w - 0.3 : 2.5, 0.14, 1.1, FARBE.holzHell, { p: [regal ? regal.x : -seitenX, boden - 0.07, 0.55] }, 0.04);
    if (!regal) b.quader(2.5, 0.14, 0.9, FARBE.holzHell, { p: [seitenX, boden - 0.07, 0.45] }, 0.04);

    // Figur mit Kopfhörer an der Morsetaste
    const [fx, fy, fs] = lage.fig;
    figur.group.position.set(fx, fy, 1.05);
    figur.group.rotation.y = Math.PI;
    figur.group.scale.setScalar(fs / 1.12);
    figur.group.traverse((o) => { o.castShadow = o.receiveShadow = false; });
    const hoerer = new Bau();
    hoerer.teil(new THREE.TorusGeometry(0.33, 0.03, 8, 24, Math.PI), FARBE.messing, { p: [0, 0.02, 0.02], glatt: true });
    for (const q of [-1, 1]) hoerer.rohr(0.115, 0.115, 0.09, FARBE.rot, { p: [q * 0.325, 0, 0.02], r: [0, 0, Q] }, 18).rohr(0.085, 0.085, 0.11, FARBE.dunkel, { p: [q * 0.325, 0, 0.02], r: [0, 0, Q] }, 16);
    hoerer.schlauch([[0.33, -0.04, -0.02], [0.3, -0.16, -0.17], [0.17, -0.2, -0.3]], 0.014, FARBE.dunkel).kugel(0.032, FARBE.dunkel, { p: [0.17, -0.2, -0.3] }, 8);
    figur.rig.head.add(hoerer.netz(mat));
    board.add(figur.group);
    hand = { ruhe: 0.55, tippt: 1.05 };

    // Zwischen den Feldern der flachen Form ist nur Platz für die Figur, im schmalen Regal auch für Lautsprecher und Messuhr.
    if (form !== "flach" || (regal && regal.w > 4)) {
      // Lautsprecher mit Messingring und Membran
      const [lx, ly, lr] = lage.laut;
      b.rohr(lr, lr * 1.05, 0.3, FARBE.holzDunkel, { p: [lx, ly, 0.15], r: [Q, 0, 0] }, 36).ring(lr * 0.93, 0.07 * lr, FARBE.messing, { p: [lx, ly, 0.31] });
      const m = new Bau();
      m.rohr(lr * 0.86, lr * 0.86, 0.06, "#e8d3a4", { r: [Q, 0, 0] }, 32);
      for (const q of [0.68, 0.48]) m.ring(lr * q, 0.028 * lr, "#b98d52", { p: [0, 0, 0.03] });
      m.kugel(lr * 0.26, FARBE.rot, { p: [0, 0, 0.02], s: [1, 1, 0.6] }, 18);
      membran.add(m.netz(mat));
      membran.position.set(lx, ly, 0.33);
      board.add(membran);

      // Messuhr
      const [ux, uy, ur] = lage.uhr;
      b.rohr(ur, ur, 0.26, FARBE.messing, { p: [ux, uy, 0.13], r: [Q, 0, 0] }, 36).rohr(ur * 0.86, ur * 0.86, 0.28, "#fff4d6", { p: [ux, uy, 0.13], r: [Q, 0, 0] }, 32);
      for (let i = 0; i <= 8; i++) {
        const w = Math.PI * (1.15 - (i / 8) * 1.3);
        b.quader(ur * 0.15, ur * 0.035, 0.02, i > 5 ? FARBE.rot : FARBE.tinte, { p: [ux + Math.cos(w) * ur * 0.68, uy + Math.sin(w) * ur * 0.68, 0.28], r: [0, 0, w] }, 0);
      }
      zeiger.position.set(ux, uy, 0.3);
      zeiger.add(new Bau().quader(ur * 0.66, ur * 0.06, 0.03, FARBE.rot, { p: [ur * 0.27, 0, 0] }, 0).rohr(ur * 0.1, ur * 0.1, 0.06, FARBE.dunkel, { r: [Q, 0, 0] }, 14).netz(mat));
      board.add(zeiger);

    }
    if (form !== "flach") {
      // Verstärkerröhren auf Sockeln: glühen stärker, wenn Zeichen laufen
      const [rx, ry, rs] = lage.roehre;
      const roehre = new Bau();
      for (let i = 0; i < 3; i++) {
        const x = rx + (i - 1) * 0.72 * rs;
        b.rohr(0.24 * rs, 0.27 * rs, 0.24 * rs, FARBE.dunkel, { p: [x, ry + 0.12 * rs, 0.45] }, 16).ring(0.24 * rs, 0.03 * rs, FARBE.messing, { p: [x, ry + 0.24 * rs, 0.45], r: [Q, 0, 0] });
        roehre.profil([[0.2, 0.24], [0.23, 0.45], [0.23, 0.95], [0.12, 1.2], [0.02, 1.3]].map(([r, h]) => [r * rs, h * rs] as [number, number]), "#ffffff", { p: [x, ry, 0.45] }, 18);
        b.rohr(0.02 * rs, 0.05 * rs, 0.14 * rs, FARBE.messing, { p: [x, ry + 1.33 * rs, 0.45] }, 8);
      }
      const kolben = new THREE.Mesh(roehre.geometrie(), glut);
      board.add(kolben);
      const warm = lichtfleck(3 * rs, 0.45, glanzTextur("#ffd9a0", "#ff8a2a"));
      warm.position.set(rx, ry + 0.75 * rs, 0.9);
      board.add(warm);

      // Antenne: Schüssel auf einem Mast, Wellen kommen an oder gehen hinaus
      const [ax, ay, as] = lage.ant;
      b.rohr(0.07 * as, 0.09 * as, 0.9 * as, FARBE.messing, { p: [ax, ay + 0.45 * as, 0.4] }, 12).rohr(0.3 * as, 0.36 * as, 0.16, FARBE.holzDunkel, { p: [ax, ay + 0.06, 0.4] }, 18);
      // So weit vorn, dass der Rand beim Schwenken nicht in die Rückwand taucht
      schuessel.position.set(ax, ay + 1.35 * as, 0.25 + 0.95 * as);
      schuessel.scale.setScalar(as);
      schuessel.rotation.set(-0.62, -0.5, 0);
      const schale = new Bau().profil([[0.02, 0], [0.35, 0.05], [0.68, 0.2], [0.92, 0.46], [0.96, 0.46], [0.7, 0.14], [0.35, -0.02], [0, -0.05]], FARBE.creme, { r: [Q, 0, 0] }, 30).ring(0.94, 0.045, FARBE.messing, { p: [0, 0, 0.46] }).rohr(0.03, 0.03, 0.6, FARBE.messing, { p: [0, 0, 0.3], r: [Q, 0, 0] }, 8);
      schuessel.add(schale.netz(mat));
      const birne = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), lampe);
      birne.position.z = 0.64;
      schuessel.add(birne);
      board.add(schuessel);
      for (let i = 0; i < 3; i++) {
        const welle = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.05, 6, 36), new THREE.MeshBasicMaterial({ color: "#ffe08a", transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
        welle.position.set(ax, ay + 1.35 * as, 1.8);
        welle.visible = false;
        wellen.push(welle);
        board.add(welle);
      }
    }
  } else if (breitForm) {
    // Zahnrad als Zierde neben der Leitung
    zahnrad(b, 0.34, 9, FARBE.messing, [xRohr - 0.7, yRohr, 0.2], 0.12);
  }
  // Zwei Lampen über dem Pult werfen einen warmen Schein auf die Wand
  for (const s of [-1, 1]) {
    const [x, y] = [(s * breite) / 2 - s * 1.2, oben + 0.95];
    licht.kugel(0.22, "#fff0c4", { p: [x, y, wandZ + 1.1] }, 14);
    b.profil([[0.5, 0], [0.44, 0.1], [0.24, 0.3], [0.1, 0.42], [0.1, 0.55], [0, 0.55]], FARBE.rot, { p: [x, y + 0.08, wandZ + 1.1] }, 22).rohr(0.03, 0.03, 8, FARBE.dunkel, { p: [x, y + 4.6, wandZ + 1.1] }, 6);
    const f = lichtfleck(5.5, 0.34, glanzTextur("#ffe9bd", "#ffb45a"));
    f.position.set(x, y, wandZ + 1.3);
    board.add(f);
  }
  board.add(b.netz(mat));
  const birnen = licht.netz(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
  birnen.castShadow = birnen.receiveShadow = false;
  board.add(birnen);
  const funkeln = lichtfleck(0.9, 0, funkelTextur());
  funkeln.position.set(fensterOrte[1][0] + 0.5, fensterOrte[1][1] + 0.6, wandZ + 0.2);
  board.add(funkeln);

  /* ---------------------------------------------------------- Zustände */
  let pegel = 0;
  let tippt = false;
  const setzePegel = (wert: number, zeit: number) => {
    pegel = wert;
    membran.scale.set(1, 1, 1 + wert * 1.6 * Math.abs(Math.sin(zeit * 24)));
    zeiger.rotation.z = Math.PI * (1.1 - wert * (0.8 + 0.25 * Math.sin(zeit * 17)));
    glut.emissiveIntensity = 0.7 + wert * (0.9 + 0.3 * Math.sin(zeit * 31));
    if (!figur) return;
    const taste = tippt && wert > 0 ? Math.abs(Math.sin(zeit * 15)) : 0;
    figur.setBase({
      squint: tippt && wert > 0 ? 0.15 : 0,
      headPitch: wert > 0 ? (tippt ? 0.16 : -0.06) : 0,
      headRoll: wert > 0 && !tippt ? 0.16 : 0,
      arms: [{ x: hand.ruhe + (tippt && wert > 0 ? hand.tippt - hand.ruhe : 0) - taste * 0.3, out: 0.12, elbow: 0.55 }, wert > 0 && !tippt ? { x: 1.9, out: 0.75, elbow: 1.5 } : { x: hand.ruhe, out: 0.12, elbow: 0.5 }],
    });
  };
  const setzeWellen = (t: number, hinaus: boolean) => {
    wellen.forEach((w, k) => {
      const u = klemme(((t * 1.7 - k * 0.28) % 1.7) / 1.1);
      w.visible = t > 0 && t < 1 && u > 0 && u < 1;
      w.scale.setScalar(hinaus ? 0.4 + u * 2 : 2.4 - u * 2);
      w.material.opacity = 0.85 * (1 - u);
    });
  };
  let winkel = 0;
  const setzeWinkel = (schritte: number) => {
    winkel = schritte;
    hilfe?.drehe(schritte);
  };
  const setzeNabe = (view: FunkView) => {
    if (mitSchluessel) hilfe?.nabe(["SCHLÜSSEL", view.read >= 1 ? String(inputs[0]) : "?"]);
    else if (kind === "crack") hilfe?.nabe(["SCHLÜSSEL", typeof view.output[0] === "number" ? String(view.output[0]) : "?"]);
    else hilfe?.nabe(["STELLE", "A = 0"]);
  };
  /** Aufgabe „position“: Antworten stehen unter den Buchstaben und leuchten auf der Scheibe. */
  let beantwortet = -1;
  const zeigeAntworten = (view: FunkView, bis: number) => {
    if (kind !== "position" || bis === beantwortet) return;
    beantwortet = bis;
    marks.fill("");
    hervor.clear();
    view.output.slice(0, bis).forEach((wert, i) => {
      if (typeof wert !== "number") return;
      if (wert >= 0 && wert < 26) hervor.add(wert);
      if (i < marks.length) marks[i] = String(wert);
    });
    streifen.redraw();
    hilfe?.hebeHervor();
  };
  const lies = (t: number) => {
    const kopf = t * (message.length + 4);
    for (let i = 0; i < message.length; i++) lit[i] = i < kopf ? Math.max(0.35, 1 - (kopf - i) / 4) : 0;
    streifen.redraw();
  };
  const setzeAusgabe = (view: FunkView, getippt: number) => {
    gezeigt = outputLines(view.output, getippt);
    anzeige.redraw();
  };
  const gelesen = (view: FunkView) => view.read >= inputs.length;
  const letzteLaenge = (view: FunkView) => (view.output.length ? shortText(view.output.at(-1)!).length : 0);

  const show = (view: FunkView) => {
    lies(gelesen(view) ? 1 : 0);
    beantwortet = -1;
    zeigeAntworten(view, view.output.length);
    setzeWinkel(schluessel(view));
    setzeNabe(view);
    setzeAusgabe(view, letzteLaenge(view));
    setzeWellen(0, true);
    tippt = false;
    setzePegel(0, 0);
    if (!fahre || reducedMotion()) stage.render(); // sonst zeichnet die Regie
  };

  const play = (from: FunkView, to: FunkView, speed: number, done: () => void) => {
    const takt = 1 / Math.max(speed, 0.25);
    const liest = !gelesen(from) && gelesen(to);
    const dLesen = liest ? Math.min(1500, 520 + 45 * message.length) * takt : 0;
    const vonS = schluessel(from);
    const nachS = schluessel(to);
    const dreh = vonS !== nachS;
    const dDreh = dreh ? 700 * takt : 0;
    const neu = to.output.length > from.output.length;
    const dTippen = neu ? Math.min(1100, 380 + 40 * letzteLaenge(to)) * takt : 0;
    const dauer = Math.max(dLesen, dDreh, dTippen, 1);
    const weg = ((nachS - vonS + 39) % 26) - 13; // kürzester Drehweg
    let nabeNeu = false;
    tippt = neu;
    const bild = (roh: number) => {
      const zeit = roh * dauer;
      if (liest) lies(Math.min(1, zeit / dLesen));
      if (dreh) setzeWinkel(vonS + weg * ease(Math.min(1, zeit / dDreh)));
      if (dreh && !nabeNeu && zeit >= dDreh * 0.5) {
        nabeNeu = true;
        setzeNabe(to);
      }
      if (neu) {
        const t = Math.min(1, zeit / dTippen);
        setzeAusgabe(to, Math.ceil(t * letzteLaenge(to)));
        zeigeAntworten(to, t > 0.6 ? to.output.length : to.output.length - 1);
      }
      setzePegel(roh < 1 && (liest || neu || dreh) ? Math.min(1, roh * 6, (1 - roh) * 6) : 0, zeit / 1000);
      setzeWellen(neu ? Math.min(0.999, zeit / dTippen) : liest ? Math.min(0.999, zeit / dLesen) : 0, neu);
    };
    const ende = (abbruch = false) => {
      show(to);
      if (liest && !abbruch && !reducedMotion()) figur?.play("nicken");
      done();
    };
    return fahre ? fahre(dauer, bild, ende) : animate(stage, dauer, (_t, roh) => bild(roh), ende);
  };

  const idle = (zeit: number) => {
    lampe.emissiveIntensity = 0.55 + 0.45 * Math.sin(zeit * 3.2);
    schuessel.rotation.set(-0.62, -0.5 + Math.sin(zeit * 0.5) * 0.2, 0);
    funkeln.material.opacity = Math.max(0, Math.sin(zeit * 0.9)) ** 6 * 0.9;
    if (pegel > 0 || !figur) return;
    zeiger.rotation.z = Math.PI * (1.1 - 0.03 * (1 + Math.sin(zeit * 2.1)));
    glut.emissiveIntensity = 0.66 + 0.06 * Math.sin(zeit * 1.7);
    const lid = zeit % 4.7;
    figur.setBase({ headYaw: Math.sin(zeit * 0.55) * 0.35, headRoll: Math.sin(zeit * 0.7) * 0.05, squint: lid < 0.16 ? Math.sin((lid / 0.16) * Math.PI) : 0, tailWag: Math.sin(zeit * 1.1) * 0.2 });
  };

  const alle = [streifen, schildEin, schildAus, anzeige, ...(hilfe?.tafeln ?? [])];
  const male = () => alle.forEach((t) => t.redraw());
  let weg = false;
  male();
  // Schrift erst nach dem Laden der Schriftart sauber zeichnen.
  void document.fonts?.ready.then(() => {
    if (weg) return;
    male();
    stage.render();
  });
  const kasten = new THREE.Box3();
  board.updateWorldMatrix(true, false);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) kasten.expandByPoint(new THREE.Vector3((sx * breite) / 2, (sy * hoehe) / 2, 0).applyMatrix4(board.matrixWorld));
  return {
    board,
    kasten,
    show,
    play,
    idle,
    snapshot: () => ({ steps: winkel, lines: gezeigt.map((z) => z.text), read: [...lit].filter((v) => v > 0).length, marks: [...marks] }),
    dispose() {
      weg = true;
      figur?.dispose();
      board.removeFromParent();
      disposeObject(board);
    },
  };
}
