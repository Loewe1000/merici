/**
 * Hilfsmittel „Buchstabe und Stelle“ im Funkraum: die Drehscheibe aus Messing und ihre gestreckte Form, die Buchstabenleiste.
 *   Scheibe: Stelle k des Alphabets sitzt im Winkel 90° − k · 360°/26 (im Uhrzeigersinn, A oben). Der innere Ring dreht sich um den
 *   Schlüssel GEGEN den Uhrzeigersinn: Unter dem Klartextbuchstaben p steht dann p + Schlüssel.
 *   Leiste: oben der Klartext, unten der um den Schlüssel verschobene Geheimtext oder die Stelle.
 */
import * as THREE from "three";
import { ALPHABET } from "../../../course/universes/rakete";
import { Bau, FARBE, Q } from "../welt";
import { rund } from "./raketeBuehne";
import { eckig, GOLD, tafel, text, TINTE, type Tafel } from "./raketeFunkTafel";

const BUCHSTABEN = [...ALPHABET];
const SCHRITT = (Math.PI * 2) / 26;
const HELL = "#fff4d6";
const PETROL = "#1d5a66";

export interface Hilfe {
  tafeln: Tafel[];
  /** Verschiebung in Schritten (auch Zwischenwerte) */
  drehe(schritte: number): void;
  /** Hervorgehobene Buchstaben (Stellen) neu zeichnen */
  hebeHervor(): void;
  nabe(zeilen: [string, string]): void;
}
interface Anfrage {
  board: THREE.Group;
  b: Bau;
  mat: THREE.Material;
  x: number;
  y: number;
  dreht: boolean;
  hervor: Set<number>;
}

/** Ring aus Beschriftungen um (m, m); `aufrecht` lässt sie stehen, sonst zeigen sie nach außen */
function ring(g: CanvasRenderingContext2D, m: number, worte: string[], r: number, groesse: number, farbe: string, { hervor, aufrecht }: { hervor?: Set<number>; aufrecht?: boolean } = {}) {
  worte.forEach((wort, i) => {
    const w = Q - i * SCHRITT;
    g.save();
    g.translate(m + Math.cos(w) * r, m - Math.sin(w) * r);
    if (!aufrecht) g.rotate(Q - w);
    if (hervor?.has(i)) {
      g.fillStyle = FARBE.rot;
      g.beginPath();
      g.arc(0, 0, groesse * 0.64, 0, Math.PI * 2);
      g.fill();
    }
    // Zweistellige Zahlen etwas schmaler: Zwischen den Nachbarn bleibt Luft.
    if (aufrecht && wort.length > 1) g.scale(0.82, 1);
    text(g, wort, 0, groesse * 0.04, groesse, hervor?.has(i) ? "#fff8e6" : farbe);
    g.restore();
  });
}
const strahlen = (g: CanvasRenderingContext2D, m: number, von: number, bis: number, farbe: string) => {
  g.strokeStyle = farbe;
  g.lineWidth = 0.025;
  for (let i = 0; i < 26; i++) {
    const a = (i + 0.5) * SCHRITT;
    g.beginPath();
    g.moveTo(m + Math.cos(a) * von, m + Math.sin(a) * von);
    g.lineTo(m + Math.cos(a) * bis, m + Math.sin(a) * bis);
    g.stroke();
  }
};

export function baueScheibe({ board, b, mat, x, y, dreht, hervor }: Anfrage): Hilfe {
  const [AUSSEN, INNEN, NABE] = [3.66, 2.9, dreht ? 1.95 : 2.05];
  b.rohr(AUSSEN + 0.16, AUSSEN + 0.22, 0.24, FARBE.messing, { p: [x, y, 0.26], r: [Q, 0, 0] }, 64);
  b.kegel(0.2, 0.42, FARBE.rot, { p: [x, y + AUSSEN + 0.14, 0.5], r: [Math.PI, 0, 0] }, 4);
  const aussen = tafel(AUSSEN * 2, AUSSEN * 2, 130, (g, w) => {
    const m = w / 2;
    g.beginPath();
    g.arc(m, m, m, 0, Math.PI * 2);
    g.fillStyle = HELL;
    g.fill();
    strahlen(g, m, INNEN, m, "rgba(122,90,52,.55)");
    ring(g, m, BUCHSTABEN, (AUSSEN + INNEN) / 2, 0.66, TINTE, { hervor });
  });
  aussen.mesh.position.set(x, y, 0.39);
  const dreher = new THREE.Group();
  dreher.position.set(x, y, 0.42);
  dreher.add(new Bau().rohr(INNEN, INNEN, 0.12, FARBE.messing, { r: [Q, 0, 0] }, 56).netz(mat));
  const innen = tafel(INNEN * 2, INNEN * 2, 130, (g, w) => {
    const m = w / 2;
    g.beginPath();
    g.arc(m, m, m - 0.05, 0, Math.PI * 2);
    g.fillStyle = PETROL;
    g.fill();
    strahlen(g, m, NABE, m - 0.05, "rgba(255,244,214,.28)");
    if (dreht) ring(g, m, BUCHSTABEN, 2.44, 0.6, HELL);
    else ring(g, m, BUCHSTABEN.map((_, i) => String(i)), 2.52, 0.5, HELL, { aufrecht: true });
    // Strich am Buchstaben A (zeigt die Verschiebung)
    g.strokeStyle = "#ff9a5c";
    g.lineWidth = 0.07;
    g.beginPath();
    g.moveTo(m, 0.06);
    g.lineTo(m, 0.18);
    g.stroke();
  });
  innen.mesh.position.z = 0.075;
  dreher.add(innen.mesh);
  let zeilen: [string, string] = ["", ""];
  const mitte = tafel(NABE * 2, NABE * 2, 130, (g, w) => {
    const m = w / 2;
    g.beginPath();
    g.arc(m, m, m - 0.03, 0, Math.PI * 2);
    g.fillStyle = rund(g, m, m * 0.8, m, [[0, "#f8d684"], [1, "#d99c2c"]]) ?? GOLD;
    g.fill();
    g.strokeStyle = "#8a5a14";
    g.lineWidth = 0.05;
    g.stroke();
    text(g, zeilen[0], m, m - w * 0.2, w * 0.115, "#5a3a0c");
    text(g, zeilen[1], m, m + w * 0.09, w * (zeilen[1].length > 3 ? 0.24 : 0.38), TINTE);
  });
  mitte.mesh.position.set(x, y, 0.62);
  board.add(aussen.mesh, dreher, mitte.mesh);
  return {
    tafeln: [aussen, innen, mitte],
    drehe: (s) => { dreher.rotation.z = s * SCHRITT; },
    hebeHervor: () => aussen.redraw(),
    nabe(neu) { zeilen = neu; mitte.redraw(); },
  };
}

/** Buchstabenleiste in einer oder zwei Zeilen: oben der Buchstabe, darunter seine Stelle oder der Geheimbuchstabe */
export function baueLeiste({ board, x, y, dreht, hervor, w, h, zeilen }: Anfrage & { w: number; h: number; zeilen: number }): Hilfe {
  let schub = 0;
  const jeZeile = 26 / zeilen;
  const leiste = tafel(w, h, 110, (g) => {
    const [cw, zh] = [w / jeZeile, h / zeilen];
    const [ab, hoch, groesse] = [zh * 0.05, zh * 0.45, Math.min(zh * 0.44, cw * 0.62)];
    for (let z = 0; z < zeilen; z++) {
      const oben = z * zh;
      eckig(g, 0.02, oben + ab + hoch, w - 0.04, hoch, 0.1);
      g.fillStyle = PETROL;
      g.fill();
      g.save();
      g.clip();
      // Beim Schieben ragt links und rechts je ein halber Nachbar herein.
      for (let c = -1; c <= jeZeile; c++) {
        const k = z * jeZeile + c + Math.floor(schub);
        const wort = dreht ? BUCHSTABEN[((k % 26) + 26) % 26] : String(k);
        if (dreht || (c >= 0 && c < jeZeile)) text(g, wort, (c + 0.5 - (schub - Math.floor(schub))) * cw, oben + ab + hoch * 1.54, groesse, HELL);
      }
      g.restore();
      for (let c = 0; c < jeZeile; c++) {
        const k = z * jeZeile + c;
        eckig(g, c * cw + 0.025, oben + ab, cw - 0.05, hoch - 0.03, 0.08);
        g.fillStyle = hervor.has(k) ? FARBE.rot : HELL;
        g.fill();
        text(g, BUCHSTABEN[k], (c + 0.5) * cw, oben + ab + hoch * 0.54, groesse, hervor.has(k) ? "#fff8e6" : TINTE);
      }
    }
  });
  leiste.mesh.position.set(x, y, 0.24);
  board.add(leiste.mesh);
  return {
    tafeln: [leiste],
    drehe(s) { if (s !== schub) { schub = s; leiste.redraw(); } },
    hebeHervor: () => leiste.redraw(),
    nabe() {},
  };
}
