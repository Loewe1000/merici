/**
 * Die Bahn: Spuren und Reihen als leuchtende Felder, die frei im Raum schweben (ein gemaltes Bild, ein Zeichenaufruf). Dazu die
 * Leuchtbojen am Rand, große Nummern, die Leuchtspur des geflogenen Wegs, der Rahmen unter der Rakete und die Aufprallmarke.
 */
import * as THREE from "three";
import { aufschrift, Bau, FARBE, Q } from "../welt";
import { deckend, gemalt, gerade, RAUM, rund } from "./raketeBuehne";

export interface Feld {
  /** Zeilen von oben nach unten: '.' frei, '#' Asteroid, '*' Stern */
  zeilen: string[];
  /** Spur der Station; ohne Angabe zählt jede */
  station?: number;
  startSpur: number;
}
/** Halbe Reihe Auslauf vor der Startreihe, damit die Bahn weich beginnt */
const AUSLAUF = 0.62;

/** Bild des ganzen Felds: x von −0,5 bis Spuren−0,5, z von der Startreihe bis zum Dock */
function feldBild({ zeilen, station, startSpur }: Feld): THREE.CanvasTexture {
  const spuren = zeilen[0].length;
  const oben = zeilen.length - 1;
  const hoehe = oben + 1 + AUSLAUF;
  const q = Math.min(176, Math.floor(4000 / hoehe));
  return gemalt(spuren * q, hoehe * q, (g, _w, h) => {
    const feld = (l: number, r: number): [number, number] => [l * q, (oben - r) * q];
    const kachel = (x: number, y: number, rand: number) => {
      g.beginPath();
      g.roundRect(x + rand * q, y + rand * q, q * (1 - 2 * rand), q * (1 - 2 * rand), q * 0.13);
    };
    for (let r = 0; r <= oben; r++)
      for (let l = 0; l < spuren; l++) {
        const [x, y] = feld(l, r);
        const zeichen = zeilen[oben - r][l];
        const ziel = station === l;
        if (r === oben) {
          // Landefeld auf dem Dock: Ring in Gold, wo angedockt wird; sonst nur ein feiner Umriss
          const offen = station === undefined || ziel;
          kachel(x, y, 0.06);
          g.fillStyle = offen ? deckend("#7a4a12", 0.35) : "rgba(60,38,24,.28)";
          g.fill();
          g.strokeStyle = offen ? RAUM.gold : "rgba(255,244,220,.35)";
          g.lineWidth = q * (offen ? 0.045 : 0.02);
          g.stroke();
          if (offen) {
            g.fillStyle = rund(g, x + q / 2, y + q / 2, q * 0.42, [[0, deckend(RAUM.gold, 0.6)], [1, deckend(RAUM.gold, 0)]]);
            g.fill();
            for (const m of [0.32, 0.2]) {
              g.beginPath();
              g.arc(x + q / 2, y + q / 2, q * m, 0, Math.PI * 2);
              g.lineWidth = q * 0.035;
              g.stroke();
            }
          }
          continue;
        }
        kachel(x, y, 0.035);
        if (zeichen === "#") {
          // Gefahr: rotes Feld mit Warnstreifen, dunkler Fleck unter dem Brocken
          g.fillStyle = "rgba(122,34,58,.94)";
          g.fill();
          g.save();
          g.clip();
          g.strokeStyle = deckend(RAUM.gefahr, 0.34);
          g.lineWidth = q * 0.11;
          for (let k = -4; k < 8; k++) {
            g.beginPath();
            g.moveTo(x + k * q * 0.25, y + q);
            g.lineTo(x + (k + 4) * q * 0.25, y);
            g.stroke();
          }
          g.fillStyle = rund(g, x + q / 2, y + q * 0.52, q * 0.42, [[0, "rgba(30,8,34,.8)"], [0.6, "rgba(30,8,34,.55)"], [1, "rgba(30,8,34,0)"]]);
          g.fillRect(x, y, q, q);
          g.restore();
          kachel(x, y, 0.045);
          g.strokeStyle = RAUM.gefahr;
          g.lineWidth = q * 0.038;
          g.stroke();
          continue;
        }
        g.fillStyle = gerade(g, 0, y, 0, y + q, l % 2 ? [[0, "rgba(58,104,190,.9)"], [1, "rgba(44,84,166,.9)"]] : [[0, "rgba(46,86,168,.9)"], [1, "rgba(34,68,144,.9)"]]);
        g.fill();
        if (ziel) { g.fillStyle = deckend(RAUM.gold, 0.25); g.fill(); }
        g.strokeStyle = ziel ? deckend(RAUM.gold, 0.9) : deckend(RAUM.bahn, 0.62);
        g.lineWidth = q * 0.02;
        g.stroke();
        const [mx, my] = [x + q / 2, y + q / 2];
        if (ziel) {
          // Pfeilwinkel zur Station
          g.strokeStyle = deckend(RAUM.gold, 0.8);
          g.lineWidth = q * 0.04;
          g.lineCap = g.lineJoin = "round";
          g.beginPath();
          g.moveTo(mx - q * 0.12, my + q * 0.05);
          g.lineTo(mx, my - q * 0.07);
          g.lineTo(mx + q * 0.12, my + q * 0.05);
          g.stroke();
        } else if (zeichen !== "*") {
          g.fillStyle = deckend(RAUM.bahn, 0.5);
          g.beginPath();
          g.arc(mx, my, q * 0.028, 0, Math.PI * 2);
          g.fill();
        }
        if (r === 0 && l === startSpur) {
          g.strokeStyle = deckend(RAUM.creme, 0.75);
          g.lineWidth = q * 0.025;
          g.setLineDash([q * 0.08, q * 0.055]);
          g.beginPath();
          g.arc(mx, my, q * 0.36, 0, Math.PI * 2);
          g.stroke();
          g.setLineDash([]);
        }
      }
    // Auslauf: die Spuren verlieren sich vor dem Start
    const y0 = (oben + 1) * q;
    for (let l = 0; l < spuren; l++) {
      g.fillStyle = gerade(g, 0, y0, 0, h, [[0, station === l ? deckend(RAUM.gold, 0.4) : deckend(RAUM.bahn, 0.3)], [1, deckend(RAUM.bahn, 0)]]);
      g.fillRect(l * q + q * 0.07, y0 + q * 0.03, q * 0.86, h - y0);
    }
  });
}

/** Felder als schwebende Fläche, Schatten darauf und die Leuchtbojen am Rand */
export function baueFeld(feld: Feld, mat: THREE.Material): THREE.Group {
  const gruppe = new THREE.Group();
  const spuren = feld.zeilen[0].length;
  const oben = feld.zeilen.length - 1;
  const mitte = (spuren - 1) / 2;
  const laenge = oben + 1 + AUSLAUF;
  const flaeche = new THREE.PlaneGeometry(spuren, laenge);
  flaeche.rotateX(-Q);
  const z = -oben / 2 + AUSLAUF / 2;
  const bild = new THREE.Mesh(flaeche, new THREE.MeshBasicMaterial({ map: feldBild(feld), transparent: true, depthWrite: false, toneMapped: false }));
  bild.position.set(mitte, 0.02, z);
  bild.renderOrder = 1;
  const schatten = new THREE.Mesh(flaeche, new THREE.ShadowMaterial({ color: "#04081f", opacity: 0.42, depthWrite: false }));
  schatten.position.set(mitte, 0.03, z);
  schatten.renderOrder = 2;
  schatten.receiveShadow = true;
  gruppe.add(bild, schatten);
  // Bojen aus Messing mit Lampe, an jeder zweiten Reihenlinie; dazwischen ein feiner Lichtstrahl
  const [b, licht] = [new Bau(), new Bau()];
  for (const s of [-0.62, spuren - 0.38]) {
    for (let r = 0; r <= oben; r += 2) {
      const p: [number, number, number] = [s, 0, -(r - 0.5)];
      b.rohr(0.07, 0.09, 0.09, FARBE.messing, { p }, 10).kegel(0.07, 0.12, FARBE.rot, { p: [p[0], -0.1, p[2]], r: [Math.PI, 0, 0] }, 10);
      licht.kugel(0.062, "#d8fff6", { p: [p[0], 0.08, p[2]] }, 10);
    }
    licht.quader(0.024, 0.024, oben, RAUM.bahn, { p: [s, 0.03, -(oben / 2 - 0.5)] }, 0);
  }
  const bojen = b.netz(mat);
  const leuchten = licht.netz(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
  leuchten.castShadow = leuchten.receiveShadow = bojen.receiveShadow = false;
  gruppe.add(bojen, leuchten);
  return gruppe;
}

/** Große Nummer mit dunkler Kontur, schräg zur Kamera gelegt */
export function nummer(wert: number, hoehe: number, ziel: boolean): THREE.Mesh {
  const m = aufschrift(String(wert), hoehe, { farbe: ziel ? RAUM.gold : RAUM.creme, kontur: RAUM.kontur });
  m.rotation.x = -Q + 0.5;
  m.renderOrder = 6;
  m.material.depthTest = false; // auch über Brocken lesbar
  return m;
}

/** Leuchtspur des geflogenen Wegs: je Befehl ein Stück von Zellmitte zu Zellmitte */
export function baueSpur(reihen: number) {
  // Runde Enden: Die Stücke greifen an den Ecken ineinander.
  const map = gemalt(48, 256, (g, w, h) => {
    g.lineCap = "round";
    for (const [dick, a] of [[0.9, 0.12], [0.62, 0.22], [0.34, 0.95]]) {
      g.lineWidth = w * dick;
      g.strokeStyle = `rgba(255,255,255,${a})`;
      g.beginPath();
      g.moveTo(w / 2, w / 2);
      g.lineTo(w / 2, h - w / 2);
      g.stroke();
    }
  });
  const g = new THREE.PlaneGeometry(0.2, 1);
  g.rotateX(-Q);
  const netz = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ map, color: "#b8fff0", transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false }), Math.max(1, reihen + 1));
  netz.frustumCulled = false;
  netz.renderOrder = 3;
  netz.count = 0;
  const o = new THREE.Object3D();
  let punkte: [number, number][] = [];
  const male = (spitze?: [number, number]) => {
    const alle = spitze ? [...punkte, spitze] : punkte;
    netz.count = Math.max(0, Math.min(reihen + 1, alle.length - 1));
    for (let i = 0; i < netz.count; i++) {
      const [[l0, r0], [l1, r1]] = [alle[i], alle[i + 1]];
      const [dx, dz] = [l1 - l0, r1 - r0];
      o.position.set((l0 + l1) / 2, 0.05, -(r0 + r1) / 2);
      o.rotation.set(0, -Math.atan2(dx, dz), 0);
      o.scale.set(1, 1, Math.hypot(dx, dz) + 0.2);
      o.updateMatrix();
      netz.setMatrixAt(i, o.matrix);
    }
    netz.instanceMatrix.needsUpdate = true;
  };
  return {
    netz,
    leere() {
      punkte = [];
      male();
    },
    /** Rakete steht in dieser Zelle: Spur fortsetzen oder (Start, Sprung) neu beginnen */
    steht(spur: number, reihe: number) {
      const letzte = punkte.at(-1);
      if (letzte && letzte[0] === spur && letzte[1] === reihe) return male();
      if (!letzte || reihe !== letzte[1] + 1 || Math.abs(spur - letzte[0]) > 1) punkte = [];
      punkte.push([spur, reihe]);
      male();
    },
    /** Rakete ist unterwegs */
    fliegt: (spur: number, reihe: number) => male([spur, reihe]),
  };
}

/** Rahmen um die Zelle, in der die Rakete ist, mit ihrem weichen Schatten */
export function baueZellrahmen(): THREE.Mesh {
  const map = gemalt(192, 192, (g, w) => {
    g.fillStyle = rund(g, w / 2, w / 2, w * 0.4, [[0, "rgba(6,10,36,.6)"], [0.6, "rgba(6,10,36,.35)"], [1, "rgba(6,10,36,0)"]]);
    g.fillRect(0, 0, w, w);
    g.lineWidth = w * 0.045;
    g.strokeStyle = "#e9fffb";
    g.shadowColor = RAUM.tuerkis;
    g.shadowBlur = w * 0.06;
    for (let k = 0; k < 2; k++) {
      g.beginPath();
      g.roundRect(w * 0.08, w * 0.08, w * 0.84, w * 0.84, w * 0.13);
      g.stroke();
    }
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }));
  m.rotation.x = -Q;
  m.renderOrder = 2;
  return m;
}

/**
 * Marke an der Zelle, in die der gescheiterte Befehl führen sollte (auch neben der Bahn): greller Zackenkranz, der über den Brocken
 * hinausragt. Gelb und Weiß heben ihn von den roten Gefahrenfeldern ab.
 */
export function baueAufprallmarke(): THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> {
  const map = gemalt(256, 256, (g, w) => {
    const m = w / 2;
    const zacken = (aussen: number, innen: number) => {
      g.beginPath();
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        const r = m * (i % 2 ? innen : i % 4 ? aussen * 0.88 : aussen);
        g.lineTo(m + Math.cos(a) * r, m + Math.sin(a) * r);
      }
      g.closePath();
    };
    g.lineJoin = "round";
    zacken(0.96, 0.66);
    g.fillStyle = "#ffd93b";
    g.fill();
    g.strokeStyle = "#7a1b34";
    g.lineWidth = w * 0.022;
    g.stroke();
    zacken(0.78, 0.55);
    g.fillStyle = "#fffbe8";
    g.fill();
    g.fillStyle = "#c8324a";
    g.beginPath();
    g.arc(m, m, m * 0.42, 0, Math.PI * 2);
    g.fill();
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.75), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }));
  m.rotation.x = -Q;
  m.renderOrder = 3;
  m.visible = false;
  return m;
}

/**
 * Dunkles Band hinter der Rakete, auf dem beim Mitfliegen die Spurnummern stehen: Es deckt die überflogenen Felder samt Brocken ab,
 * damit die Nummern nicht wie die Beschriftung einer Zelle wirken. Lokal liegt die Oberkante bei z = 0.
 */
export function baueNummernband(spuren: number): THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> {
  const map = gemalt(8, 256, (g, w, h) => {
    g.fillStyle = gerade(g, 0, 0, 0, h, [[0, deckend(RAUM.kontur, 0)], [0.05, deckend(RAUM.kontur, 0.9)], [0.4, deckend(RAUM.kontur, 0.96)], [1, deckend(RAUM.kontur, 0.96)]]);
    g.fillRect(0, 0, w, h);
    g.fillStyle = deckend(RAUM.bahn, 0.75);
    g.fillRect(0, h * 0.045, w, h * 0.006);
  });
  const g = new THREE.PlaneGeometry(spuren + 40, 4);
  g.rotateX(-Q);
  g.translate((spuren - 1) / 2, 0, 2);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, depthTest: false, toneMapped: false }));
  m.renderOrder = 5;
  return m;
}
