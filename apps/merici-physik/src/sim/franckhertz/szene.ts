// 3D-Szene des Franck-Hertz-Versuchs (three.js): Glasröhre mit Glühkathode, Netzgitter und Auffänger; bei Neon sitzt die Röhre in Haltern auf einem Anschlusssockel und die
// orangen Schichten leuchten, bei Quecksilber steht sie in einem Röhrenofen aus gebürstetem Metall mit Sichtfenster, Heizband und Temperaturfühler (das UV-Licht
// ist unsichtbar). Daneben das Betriebsgerät mit zwei Zeigerinstrumenten, alles auf dem Labortisch (Geräteteile: teile.ts). Das Leuchten kommt aus dem Physik-Kern (physik.ts: leuchtProfil). Schema: Schichten in Falschfarbe, Beschriftung, ohne Gehäuse und Kabel.
// Koordinaten in m: Röhrenachse = x-Achse, Kathode links, Auffänger rechts; Blick von +z. Nur Darstellung, die Maße der Elektroden bleiben wie im Physik-Kern.
import {
  AdditiveBlending, BoxGeometry, BufferGeometry, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  NormalBlending, SphereGeometry, TorusGeometry, ExtrudeGeometry, Shape, PlaneGeometry, Vector3, CircleGeometry, Path, type Sprite,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { SimZustand } from "../kern/typen";
import { baueBuehne, type Pose } from "../ui/buehne";
import { beschriftung, type TextTeil } from "../ui/beschriftung";
import { bausatzVon, buchse, drehkoerper, fasenQuader, kabel, rundQuader, verschmelzeFarbig, type Bausatz } from "../ui/bausatz";
import { glasMaterial, glasStil, glasteil, rohrProfil } from "../ui/glas";
import { kathode as baueKathode } from "../ui/kanone";
import { labor, standschatten } from "../ui/labor";
import { kordelschraube, schrauben } from "../ui/laborteile";
import { materialSatz, type IsolierFarbe } from "../ui/material";
import type { Modus, SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { strommesser, voltmeter } from "./ablese";
import { BETRIEB, betriebsgeraet, glanz, keramikPerlen, klemmHuelsen, sockel, thermometer } from "./teile";
import { leuchtProfil, normalisiere, u1, u2, type FhZustand } from "./physik";

const POSEN: Record<string, Pose> = {
  aufbau: { az: 20, el: 14, dist: 0.6, ziel: [0.06, 0.004, 0], schmal: 0.98, schmalQuer: 1.08, schmalAz: -6 },
  messblick: { az: 0, el: 2, dist: 0.34, ziel: [0.01, 0.01, 0], schmal: 1.18, schmalQuer: 1.1 },
  schema: { az: 0, el: 5, dist: 0.5, ziel: [0, 0.01, 0], schmal: 1.02, schmalQuer: 1.02 },
};
const FARBEN = { real: { bg: 0x05070b }, schema: { bg: 0xf1f4f8 } };
const X_K = -0.085, X_G = 0.065, X_A = 0.08;
const SCHICHTEN = 48;
/** Röhre: Radius, halbe Länge des geraden Teils, Tiefe der Wölbung */
const R_ROHR = 0.035, H_ROHR = 0.088, K_ROHR = 0.012;
/** Oberkante des Anschlusssockels (hier treten die Zuleitungen ein) und Tischfläche unter seinen Füßen */
const Y_FUSS = -0.046, TISCH = -0.078;
/** halbe Länge des Sockels: Neon-Halter, Ofen */
const X_NEON = 0.1, X_OFEN = 0.119;

/** Zusammenführen starrer Teile (alles nicht indiziert) */
function verbinde(teile: BufferGeometry[]): BufferGeometry {
  return mergeGeometries(teile.map((g) => (g.index ? g.toNonIndexed() : g)))!;
}
/** Drehkörper um die x-Achse: Profil (Radius, Lage entlang der Achse), verschoben auf x */
function achsig(profil: [number, number][], seg: number, x = 0): BufferGeometry {
  return drehkoerper(profil, seg, { hart: true }).rotateZ(-Math.PI / 2).translate(x, 0, 0);
}
/** Quader mit Fase und Mittelpunkt (x, y, z) */
const kasten = (b: number, h: number, t: number, x: number, y: number, z: number, fase = 0.0008) => fasenQuader(b, h, t, fase).translate(x, y, z);
/** Dünner Zylinder von (x, y0) nach (x, y1) bei z (senkrechter Draht) */
const draht = (x: number, y0: number, y1: number, z: number, r = 0.0006) => new CylinderGeometry(r, r, Math.abs(y1 - y0), 6, 1).translate(x, (y0 + y1) / 2, z);

/** Maschenmuster des Netzgitters als Textur: weiße Linien auf durchsichtigem Grund (die Farbe kommt vom Material) */
function gitterTextur(bs: Bausatz) {
  return bs.textur("fh-gitter", () => {
    const n = 128, c = document.createElement("canvas");
    c.width = c.height = n;
    const g = c.getContext("2d")!;
    g.strokeStyle = "#fff";
    g.lineWidth = 1.7;
    const teilung = n / 17;
    for (let i = 0; i <= 17; i++) {
      const p = i * teilung;
      g.beginPath(); g.moveTo(p, 0); g.lineTo(p, n); g.moveTo(0, p); g.lineTo(n, p); g.stroke();
    }
    return materialSatz(bs).canvasTextur(c, { farbe: true });
  });
}

export const baueSzene: SzenenBauer = (host, opts): SzeneHandle => {
  const B = baueBuehne(host, { label: opts.label, poses: POSEN, start: opts.ansicht, zoom: [0.12, 1.2], onBewegt: opts.onBewegt, onVerloren: opts.onVerloren });
  const { scene } = B;
  let z: FhZustand = normalisiere(opts.zustand);
  let modus: Modus = opts.modus;
  // ---- Labortisch bei zugezogenen Jalousien (Leuchtschichten und Glühkathode sollen wirken), Schatten kommen von selbst
  const bs = bausatzVon(B);
  const ms = materialSatz(bs);
  const lab = labor(B, { licht: "gedimmt", tisch: { art: "holz", breite: 1.1, tiefe: 0.62, y: TISCH, x: 0.04 }, radius: 0.24, mitte: [0.05, -0.02, -0.01], sonne: [-0.45, 1.1, 0.75], helligkeit: 1.25 });
  const stahl = bs.material("stahl", () => new MeshStandardMaterial({ color: 0xe2e6ec, metalness: 0.85, roughness: 0.3 }));
  const gehaeuse = bs.material("kunststoff-gehaeuse", () => { const m = ms.kunststoffSchwarz.clone(); m.color.setHex(0x2d3036); return m; });
  const geraet = new Group();
  scene.add(geraet);
  // Reine Dekoration (Sockel, Ofen, Betriebsgerät, Buchsen, Kabel): nur in der Realansicht, im Schema stören sie das Lehrbild
  const traeger = new Group();
  scene.add(traeger);

  // ---- Glasröhre: gewölbte Enden, Pumpspitze rechts, Fresnel-Rand. Achse nach x gedreht.
  const rohr = glasteil(bs, rohrProfil({ radius: R_ROHR, halb: H_ROHR, kuppe: K_ROHR, punkte: bs.leicht ? 6 : 9 }), { schluessel: "fh-rohr" });
  rohr.rotation.z = -Math.PI / 2;
  geraet.add(rohr);
  const glasMat = glasMaterial(bs);

  // ---- Kathode: Hülse mit glühender Oxidfläche und Wendel (Teile der Kanone), vier Zuleitungen (zwei Heizung, Gitter, Auffänger) durch das Glas nach unten
  const kath = baueKathode(bs);
  kath.gruppe.position.x = X_K + 0.007;
  geraet.add(kath.gruppe);
  // Netzgitter: Ring plus feines Netz als Textur mit durchsichtigem Grund
  const seg = bs.seg(40, 26);
  const ringGeo = new TorusGeometry(0.0272, 0.0011, 6, seg).rotateY(Math.PI / 2).translate(X_G, 0, 0);
  const teller = achsig([[0, -0.001], [0.0245, -0.001], [0.025, -0.0006], [0.025, 0.0006], [0.0245, 0.001], [0, 0.001]], bs.seg(36, 24), X_A);
  const festGeo = bs.geometrie("fh-stahl", () => verbinde([
    ringGeo, teller,
    draht(X_K, -0.0085, Y_FUSS, 0.0035), draht(X_K, -0.0085, Y_FUSS, -0.0035), draht(X_G, -0.0272, Y_FUSS, 0), draht(X_A, -0.025, Y_FUSS, 0),
  ]));
  geraet.add(new Mesh(festGeo, stahl));
  const netzMat = new MeshBasicMaterial({ map: gitterTextur(bs), color: 0xaab4c0, transparent: true, depthWrite: false, side: DoubleSide });
  const netz = new Mesh(bs.geometrie("fh-netz", () => new CircleGeometry(0.0272, seg).rotateY(Math.PI / 2).translate(X_G, 0, 0)), netzMat);
  netz.renderOrder = 4; // nach den Leuchtschichten (sie liegen hinter dem Gitter) und vor dem Glas
  geraet.add(netz);
  // Glasperlen an den Durchführungen
  const perlen = bs.geometrie("fh-perlen", () => verbinde([
    [X_K, 0.0035], [X_K, -0.0035], [X_G, 0], [X_A, 0],
  ].map(([x, zz]) => new SphereGeometry(0.0026, 8, 6).scale(1, 1.4, 1).translate(x!, -R_ROHR + 0.0012, zz!))));
  geraet.add(new Mesh(perlen, ms.glas));

  // Keramikperlen und Klemmhülsen auf den Haltestäben (nur Realansicht)
  const details = new Group();
  geraet.add(details);
  const stabOrte = [{ x: X_K, z: 0.0035, oben: -0.0085 }, { x: X_K, z: -0.0035, oben: -0.0085 }, { x: X_G, z: 0, oben: -0.0272 }, { x: X_A, z: 0, oben: -0.025 }];
  details.add(new Mesh(bs.geometrie("fh-keramik", () => keramikPerlen(stabOrte, -R_ROHR + 0.001)), bs.material("fh-keramik", () => new MeshStandardMaterial({ color: 0xe8e2d4, roughness: 0.6 }))));
  details.add(new Mesh(bs.geometrie("fh-huelsen", () => klemmHuelsen(stabOrte)), ms.messing));

  // ---- Leuchtschichten: dünne Scheiben mit additivem Licht. In der Realansicht sind nur sichtbare Schichten im Bild (spart bei Quecksilber alle 48 Aufrufe).
  const farbeNeon = 0xff7a1f, farbeUV = 0x8b5cf6;
  const X_ENDE = X_G - 0.007; // die Leuchtschicht endet kurz vor dem Gitter, damit die Gitterdrähte frei bleiben
  // Jede Schicht ist ein weicher Fleck (Textur mit Alpha): in der Längsrichtung glockenförmig, über die Höhe fast bis zur Glaswand, zum Rand hin weich auslaufend
  const R_SCHICHT = 0.0335;
  const schichtTex = bs.textur("fh-schicht-tex", () => {
    const w = 32, h = 128, c = document.createElement("canvas");
    c.width = w; c.height = h;
    const g = c.getContext("2d")!;
    const bild = g.createImageData(w, h);
    for (let y = 0; y < h; y++) {
      const v = Math.abs((y + 0.5) / h * 2 - 1);
      const t = Math.min(1, Math.max(0, (v - 0.68) / 0.32));
      const ay = 1 - t * t * (3 - 2 * t);
      for (let x = 0; x < w; x++) {
        const u = ((x + 0.5) / w - 0.5) / 0.22;
        const ax = Math.exp(-u * u) * (1 - 0.25 * v); // in der Mitte der Röhre etwas kräftiger als am Rand
        const o = (y * w + x) * 4;
        bild.data[o] = bild.data[o + 1] = bild.data[o + 2] = 255;
        bild.data[o + 3] = Math.round(255 * ax * ay);
      }
    }
    g.putImageData(bild, 0, 0);
    return materialSatz(bs).canvasTextur(c, { farbe: true, mipmaps: false });
  });
  const scheibe = bs.geometrie("fh-schicht", () => new PlaneGeometry(((X_ENDE - X_K) / SCHICHTEN) * 2.0, 2 * R_SCHICHT));
  const schichten = Array.from({ length: SCHICHTEN }, (_, i) => {
    const mat = new MeshBasicMaterial({ color: farbeNeon, map: schichtTex, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, side: DoubleSide });
    const m = new Mesh(scheibe, mat);
    m.position.x = X_K + ((i + 0.5) * (X_ENDE - X_K)) / SCHICHTEN;
    m.renderOrder = 3;
    geraet.add(m);
    return m;
  });

  // Von schräg gesehen ist eine Schicht eine leuchtende Scheibe: je Abschnitt zusätzlich ein schwacher Kreis quer zur Achse
  const kreisGeo = bs.geometrie("fh-schicht-kreis", () => new CircleGeometry(R_SCHICHT * 0.93, bs.seg(32, 20)).rotateY(Math.PI / 2));
  const kreise = schichten.map((s) => {
    const m = new Mesh(kreisGeo, new MeshBasicMaterial({ color: farbeNeon, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, side: DoubleSide }));
    m.position.x = s.position.x;
    m.renderOrder = 3;
    geraet.add(m);
    return m;
  });

  // ---- Betriebsgerät neben der Röhre mit zwei Zeigerinstrumenten (U1 und Auffängerstrom); die Zahlen liest man am Gerät im Bedienfeld ab, hier zeigt sich nur der Ausschlag
  const BX = 0.232, BZ = -0.02, BDREH = -0.22;
  const betrieb = betriebsgeraet(bs);
  betrieb.gruppe.position.set(BX, TISCH, BZ);
  betrieb.gruppe.rotation.y = BDREH;
  traeger.add(betrieb.gruppe);
  const sb = standschatten(bs, BETRIEB.breite * 1.25, BETRIEB.tiefe * 1.4, TISCH);
  sb.position.x = BX;
  sb.position.z = BZ;
  sb.rotation.y = BDREH;
  traeger.add(sb);
  /** Punkt im System des Betriebsgeräts als Punkt der Szene */
  const amGeraet = (x: number, y: number, zz: number) => new Vector3(x, y, zz).applyAxisAngle(new Vector3(0, 1, 0), BDREH).add(new Vector3(BX, TISCH, BZ));

  // ---- Anschlüsse: Buchsen am Sockel (rechts Gitter und Auffänger an der Stirnseite, links Heizung vorn an der Ecke, damit man sie von der Seite sieht).
  // Alle Kabel enden in Buchsen des Betriebsgeräts: rot und blau vorn unten, die beiden schwarzen der Heizung hinter der Röhre herum in die linke Seitenwand.
  const anschluesse = (xEnde: number, zFront: number, schluessel: string): Group => {
    const gr = new Group();
    const BY = -0.0586;
    const TI = TISCH + 0.0016; // Kabelmitte auf dem Tisch
    const bu = (farbe: IsolierFarbe, ort: Vector3, drehY: number) => {
      const b = buchse(bs, farbe);
      b.position.copy(ort);
      b.rotation.y = drehY;
      gr.add(b);
    };
    const leiten = (von: Vector3, nach: Vector3, farbe: IsolierFarbe, via: Vector3[]) => {
      if (!bs.leicht) gr.add(kabel(bs, von, nach, farbe, { via, glatt: true, boden: TISCH, radius: 0.0016 }));
    };
    const rechts = (zz: number, farbe: IsolierFarbe, lx: number, weit: number) => {
      bu(farbe, new Vector3(xEnde, BY, zz), Math.PI / 2);
      bu(farbe, amGeraet(lx, 0.0145, betrieb.vorn), BDREH);
      leiten(new Vector3(xEnde + 0.019, BY, zz), amGeraet(lx, 0.0145, betrieb.vorn + 0.019), farbe, [
        new Vector3(xEnde + 0.027, BY, zz), new Vector3(xEnde + 0.036 + weit * 0.3, TI, zz + 0.022 + weit), new Vector3(xEnde + 0.05 + weit * 0.5, TI, zz + 0.05 + weit),
        amGeraet(lx - 0.008, 0.002, betrieb.vorn + 0.052 + weit * 0.4), amGeraet(lx, 0.0145, betrieb.vorn + 0.027),
      ]);
    };
    rechts(0.009, "rot", -0.028, 0);
    rechts(0.025, "blau", -0.006, 0.016);
    const links = (x: number, weit: number, lz: number) => {
      bu("schwarz", new Vector3(x, BY, zFront), 0);
      const seite = -BETRIEB.breite / 2;
      bu("schwarz", amGeraet(seite, 0.018, lz), BDREH - Math.PI / 2);
      leiten(new Vector3(x, BY, zFront + 0.019), amGeraet(seite - 0.019, 0.018, lz), "schwarz", [
        new Vector3(x, BY, zFront + 0.027), new Vector3(x - 0.016, TI, zFront + 0.034 + weit * 0.5), new Vector3(-xEnde - 0.014 - weit, TI, zFront + 0.014),
        new Vector3(-xEnde - 0.022 - weit, TI, -0.035), new Vector3(-xEnde + 0.012, TI, -0.076 - weit), new Vector3(0.05, TI, -0.082 - weit), new Vector3(0.137, TI, -0.07 - weit),
        amGeraet(seite - 0.04, 0.013, lz), amGeraet(seite - 0.027, 0.018, lz),
      ]);
    };
    links(-xEnde + 0.022, 0.012, -0.017);
    links(-xEnde + 0.046, 0, 0.004);
    // freie Buchse (Masse)
    bu("gruen", new Vector3(xEnde, BY, -0.025), Math.PI / 2);
    traeger.add(gr);
    gr.updateWorldMatrix(true, true);
    const m = verschmelzeFarbig(bs, gr, schluessel);
    traeger.remove(gr);
    const g = new Group();
    g.add(m);
    return g;
  };

  // ---- Gehäuse der Neonröhre: Kunststofffuß mit zwei vorn offenen Haltebügeln und halbe Rückschale (die Vorderseite bleibt offen, die Schichten bleiben sichtbar)
  const neonTeile = new Group();
  traeger.add(neonTeile);
  const fussNeon = bs.geometrie("fh-neon-halter", () => {
    // vorn offen (von 80 Grad über die Rückseite bis unten vorn), 0 Grad zeigt nach +z: so verdeckt kein Bügel eine Elektrode
    const ring = (x: number) => {
      const f = new Shape(), a0 = (80 * Math.PI) / 180, a1 = (320 * Math.PI) / 180;
      f.absarc(0, 0, 0.0401, a0, a1, false);
      f.absarc(0, 0, 0.0356, a1, a0, true);
      f.closePath();
      return new ExtrudeGeometry(f, { depth: 0.0048, bevelThickness: 0.0004, bevelSize: 0.0004, bevelSegments: 1, curveSegments: bs.seg(36, 22) })
        .translate(0, 0, -0.0024).rotateY(-Math.PI / 2).translate(x, 0, 0);
    };
    return verbinde([
      ring(-0.0905), ring(0.0905),
      ...[-0.0905, 0.0905].flatMap((x) => [kasten(0.0056, 0.012, 0.028, x, Y_FUSS + 0.005, 0), kasten(0.012, 0.0022, 0.044, x, Y_FUSS + 0.0011, 0)]),
    ]);
  });
  neonTeile.add(new Mesh(fussNeon, gehaeuse));
  neonTeile.add(sockel(bs, X_NEON, 0.036, Y_FUSS, TISCH, "neon"));
  neonTeile.add(schrauben(bs, "fh-neon-fuesse", [-0.0905, 0.0905].flatMap((x) => [-0.018, 0.018].map((zz) => [x, Y_FUSS + 0.0022, zz] as const)), 0.0022, "y"));
  // Klemmschrauben oben auf den Haltern
  for (const x of [-0.0905, 0.0905]) {
    const k = kordelschraube(bs, 0.0046, 0.004);
    k.rotation.x = -Math.PI / 2;
    k.position.set(x, 0.0398, 0);
    neonTeile.add(k);
  }
  // Rückschale: Zylinderfläche von oben über die Rückseite bis unten, doppelseitig
  const schaleGeo = bs.geometrie("fh-neon-schale", () => {
    const g = new CylinderGeometry(0.0398, 0.0398, 0.176, bs.seg(36, 24), 1, true, 0.42 * Math.PI, 1.16 * Math.PI);
    return g.rotateZ(Math.PI / 2);
  });
  const schaleMat = bs.material("fh-schale", () => { const m = gehaeuse.clone(); m.side = DoubleSide; return m; });
  neonTeile.add(new Mesh(schaleGeo, schaleMat));
  neonTeile.add(anschluesse(X_NEON, 0.0368, "fh-neon-anschluss"));

  // ---- Röhrenofen (nur Quecksilber): Gehäuse aus gebürstetem Metall mit großem gerahmtem Sichtfenster vorn, dunkle Auskleidung mit Heizband, Lüftungsschlitze, Thermometer
  const ofen = new Group();
  traeger.add(ofen);
  // Öffnung des Sichtfensters
  const F_X = X_OFEN - 0.016, F_OBEN = 0.04, F_Y = (Y_FUSS + F_OBEN) / 2, F_H = F_OBEN - Y_FUSS;
  /** Vorderwand aus einem Stück (ohne Stoßfugen): unten offene Blende um das Fenster */
  const front = () => {
    const f = new Shape(), e = 0.0006;
    f.moveTo(-X_OFEN, Y_FUSS);
    for (const [x, y] of [[-F_X, Y_FUSS], [-F_X, F_OBEN], [F_X, F_OBEN], [F_X, Y_FUSS], [X_OFEN, Y_FUSS], [X_OFEN, 0.056], [-X_OFEN, 0.056]] as const) f.lineTo(x, y);
    f.closePath();
    return new ExtrudeGeometry(f, { depth: 0.004 - 2 * e, bevelThickness: e, bevelSize: e, bevelOffset: -e, bevelSegments: 1 }).translate(0, 0, 0.042 + e);
  };
  const ofenGeo = bs.geometrie("fh-ofen", () => verbinde([
    kasten(2 * X_OFEN, 0.106, 0.004, 0, 0.007, -0.044), // Rückwand
    kasten(2 * X_OFEN, 0.004, 0.092, 0, 0.058, 0), // Deckel
    kasten(0.004, 0.102, 0.092, -(X_OFEN - 0.002), 0.005, 0), kasten(0.004, 0.102, 0.092, X_OFEN - 0.002, 0.005, 0), // Stirnwände
    front(), // Blende mit Fensterausschnitt
  ]));
  ofen.add(new Mesh(ofenGeo, ms.alu));
  // Auskleidung innen (dunkel) und Lüftungsschlitze (Deckel und Unterbau vorn)
  const innenGeo = bs.geometrie("fh-ofen-innen", () => verbinde([
    kasten(2 * X_OFEN - 0.008, 0.098, 0.0012, 0, 0.003, -0.0415, 0.0003),
    kasten(0.0012, 0.098, 0.082, -(X_OFEN - 0.0044), 0.003, 0, 0.0003), kasten(0.0012, 0.098, 0.082, X_OFEN - 0.0044, 0.003, 0, 0.0003),
    kasten(2 * X_OFEN - 0.008, 0.0012, 0.082, 0, Y_FUSS + 0.0006, 0, 0.0003),
  ]));
  const innenMat = bs.material("fh-innen", () => new MeshStandardMaterial({ color: 0x24272d, metalness: 0.35, roughness: 0.5, emissive: 0x000000 }));
  ofen.add(new Mesh(innenGeo, innenMat));
  // Lüftungsschlitze: Reihen im Deckel, in beiden Seitenwänden und vorn im Sockel
  const schlitzGeo = bs.geometrie("fh-ofen-schlitze", () => {
    const t: BufferGeometry[] = [];
    for (let i = -4; i <= 4; i++) for (const zz of [-0.03, -0.021, 0.012, 0.021]) t.push(rundQuader(0.009, 0.0007, 0.0024, 0.0003, 1).translate(i * 0.0135, 0.0601, zz));
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) t.push(rundQuader(0.0007, 0.032, 0.0036, 0.0003, 1).translate(s * (X_OFEN + 0.0001), 0.012, -0.03 + i * 0.01));
    for (let i = 0; i < 4; i++) t.push(rundQuader(0.085, 0.0019, 0.0006, 0.0003, 1).translate(0.05, -0.0645 + i * 0.0041, 0.0468));
    return verbinde(t);
  });
  ofen.add(new Mesh(schlitzGeo, ms.blech(0x0d0e11)));
  // Sichtfenster: dunkler Rahmen um die Öffnung, Glasscheibe mit schwachem Reflex, Schrauben in der Front
  ofen.add(new Mesh(bs.geometrie("fh-ofen-rahmen", () => {
    const a = F_X + 0.0045, o = F_OBEN + 0.0045, u = Y_FUSS - 0.0019, e = 0.0009;
    const f = new Shape(), loch = new Path();
    f.moveTo(-a, u); f.lineTo(a, u); f.lineTo(a, o); f.lineTo(-a, o); f.closePath();
    loch.moveTo(-F_X, Y_FUSS + 0.0026); loch.lineTo(-F_X, F_OBEN); loch.lineTo(F_X, F_OBEN); loch.lineTo(F_X, Y_FUSS + 0.0026); loch.closePath();
    f.holes.push(loch);
    return new ExtrudeGeometry(f, { depth: 0.0032 - 2 * e, bevelThickness: e, bevelSize: e, bevelOffset: -e, bevelSegments: 2 }).translate(0, 0, 0.0452 + e);
  }), ms.kunststoffSchwarz));
  const fenster = new Mesh(bs.geometrie("fh-ofen-glas", () => new PlaneGeometry(2 * F_X, F_H).translate(0, F_Y, 0.0455)), glanz(bs, 0.035));
  fenster.renderOrder = 6;
  ofen.add(fenster);
  ofen.add(schrauben(bs, "fh-ofen-front", [-1, 1].flatMap((s) => [-0.039, 0.05].map((y) => [s * (X_OFEN - 0.006), y, 0.046] as const)), 0.0022));
  ofen.add(schrauben(bs, "fh-ofen-deckel", [-1, 1].flatMap((s) => [-0.037, 0.037].map((zz) => [s * (X_OFEN - 0.008), 0.06, zz] as const)), 0.0022, "y"));
  ofen.add(sockel(bs, X_OFEN, 0.046, Y_FUSS, TISCH, "ofen"));
  // Heizband: zwei Bänder um das Glas, sie glühen je nach Temperatur dunkelrot bis orange (senkrecht zur Röhrenachse, nie mit einem Strahl zu verwechseln)
  const heizMat = new MeshBasicMaterial({ color: 0xff6a20 });
  // Torus statt flachem Band: aus jeder Richtung gleich dick, beide Ringe sehen gleich aus
  const heizGeo = bs.geometrie("fh-heizband", () => verbinde([-0.045, 0.02].map((x) => new TorusGeometry(0.0364, 0.0022, 7, bs.seg(40, 24)).rotateY(Math.PI / 2).translate(x, 0, 0))));
  ofen.add(new Mesh(heizGeo, heizMat));
  // Zwei Keramiksättel tragen die Röhre auf dem Ofenboden (verschraubte Fußplatte, eingezogener Steg, runde Auflage), zwischen Heizbändern, Tropfen und Zuleitungen
  const SATTEL_X = [-0.0655, 0.0405] as const, SATTEL_BODEN = Y_FUSS + 0.0012;
  const halterGeo = bs.geometrie("fh-halter", () => {
    const r = 0.0358, hw = 0.019, fuss = SATTEL_BODEN + 0.0022, fase = 0.0006;
    const f = new Shape();
    f.moveTo(-0.025, SATTEL_BODEN);
    f.lineTo(0.025, SATTEL_BODEN);
    f.lineTo(0.025, fuss);
    f.lineTo(0.0095, fuss);
    f.quadraticCurveTo(0.008, -0.0385, hw, -0.0362);
    for (let i = 0; i <= 16; i++) { const zz = hw - (2 * hw * i) / 16; f.lineTo(zz, -Math.sqrt(r * r - zz * zz) - 0.0006); }
    f.lineTo(-hw, -0.0362);
    f.quadraticCurveTo(-0.008, -0.0385, -0.0095, fuss);
    f.lineTo(-0.025, fuss);
    f.closePath();
    const g = new ExtrudeGeometry(f, { depth: 0.011 - 2 * fase, bevelThickness: fase, bevelSize: fase, bevelOffset: -fase, bevelSegments: 2 });
    g.translate(0, 0, fase).rotateY(-Math.PI / 2); // Querschnitt in die z-y-Ebene, Dicke entlang x (von -0.011 bis 0)
    return verbinde(SATTEL_X.map((x) => g.clone().translate(x + 0.0055, 0, 0)));
  });
  ofen.add(new Mesh(halterGeo, bs.material("fh-halter", () => new MeshStandardMaterial({ color: 0xd9d3c4, metalness: 0, roughness: 0.45 }))));
  ofen.add(schrauben(bs, "fh-halter", SATTEL_X.flatMap((x) => [-0.022, 0.022].map((zz) => [x, SATTEL_BODEN + 0.0022, zz] as const)), 0.0018, "y"));
  // Stabthermometer im Stopfen durch den Deckel, sein unteres Ende ragt in den Ofenraum
  const thermo = thermometer(bs);
  thermo.gruppe.position.set(0.048, 0.06, -0.02);
  ofen.add(thermo.gruppe);
  ofen.add(new Mesh(bs.geometrie("fh-fuehler", () => verbinde([
    new CylinderGeometry(0.0022, 0.0022, 0.026, 10, 1).translate(0.048, 0.047, -0.02),
    new SphereGeometry(0.0028, 10, 8).scale(1, 1.6, 1).translate(0.048, 0.034, -0.02),
  ])), stahl));
  ofen.add(anschluesse(X_OFEN, 0.0468, "fh-ofen-anschluss"));
  // Quecksilbertropfen am Röhrenboden
  const tropfen = new Mesh(bs.geometrie("fh-tropfen", () => new SphereGeometry(0.004, 12, 8)), new MeshStandardMaterial({ color: 0xd9dee5, metalness: 0.9, roughness: 0.15 }));
  tropfen.position.set(-0.03, -R_ROHR + 0.0041, 0.01);
  geraet.add(tropfen);

  // ---- Beschriftung der Realansicht bei Quecksilber: Ofen, Tropfen und der Hinweis, dass das Leuchten unsichtbar ist
  const real = new Group();
  // Die Schilder haben keinen Tiefentest: hinter der Frontebene (von der Seite oder von hinten) bleiben sie weg, statt durch die Wände zu scheinen
  const vonVorn = new Group();
  vonVorn.add(real);
  scene.add(vonVorn);
  scene.onBeforeRender = (_r, _s, kamera) => { vonVorn.visible = kamera.position.z > 0.05; };
  const realHg = new Group();
  const realX = new Group();
  real.add(realHg, realX);
  let textZiel = realHg;
  const textReal = (teile: TextTeil[], x: number, y: number, h = 0.011, farbe = 0xe6edf5) => {
    const sp = beschriftung(teile, h);
    sp.material.color.setHex(farbe);
    sp.position.set(x, y, 0.05);
    textZiel.add(sp);
  };
  // „Ofen“ steht auf dem Fensterrahmen oben links (weder über Lüftungsschlitzen noch am Bildrand)
  textReal([{ text: "Ofen" }], -0.075, 0.048, 0.0105);
  textReal([{ text: "Quecksilbertropfen" }], -0.031, -0.0525, 0.0068);
  // zweizeilig und über der Röhre: unten links sitzt der Knopf „Zurück zur Ansicht“ (gemeinsamer Teil)
  textZiel = real;
  textReal([{ text: "Leuchten im UV: unsichtbar" }], -0.02, 0.084, 0.0075);
  textZiel = realX;
  textReal([{ text: "Gas X" }], -0.018, -0.0565, 0.0105);

  // ---- Schema: Beschriftung
  const schema = new Group();
  scene.add(schema);
  const text = (teile: TextTeil[], x: number, y: number, h = 0.012) => {
    const s: Sprite = beschriftung(teile, h);
    s.material.color.setHex(0x1c2733);
    s.position.set(x, y, 0.04);
    schema.add(s);
  };
  text([{ text: "Kathode" }], X_K, 0.056);
  text([{ text: "Gitter" }], X_G - 0.014, 0.056);
  text([{ text: "Auffänger" }], X_A + 0.012, 0.047);
  text([{ text: "U", kursiv: true }, { text: "1", tief: true }], (X_K + X_G) / 2, -0.056, 0.016);
  text([{ text: "U", kursiv: true }, { text: "2", tief: true }], (X_G + X_A) / 2 + 0.002, -0.056, 0.016);
  const pfeil = new Mesh(new BoxGeometry(X_G - X_K, 0.0012, 0.0012), new MeshBasicMaterial({ color: 0x2563eb }));
  pfeil.position.set((X_K + X_G) / 2, -0.046, 0.03);
  schema.add(pfeil);
  const pfeil2 = new Mesh(new BoxGeometry(X_A - X_G, 0.0012, 0.0012), new MeshBasicMaterial({ color: 0xb8602e }));
  pfeil2.position.set((X_G + X_A) / 2, -0.046, 0.03);
  schema.add(pfeil2);

  const zeichnen = () => {
    const neon = z.gas === 0;
    const hg = z.gas === 1;
    const { profil, helligkeit } = leuchtProfil(z, SCHICHTEN);
    const schemaAn = modus === "schema";
    for (let i = 0; i < SCHICHTEN; i++) {
      const m = schichten[i]!;
      const mat = m.material as MeshBasicMaterial;
      // Neon: sichtbares Orange; Quecksilber: im Schema in Falschfarbe (UV), in der Realansicht unsichtbar
      const wert = profil[i]! * helligkeit;
      let deckkraft: number;
      if (neon) { mat.color.setHex(farbeNeon); deckkraft = schemaAn ? Math.min(0.95, wert * 2.6) : wert > 0.02 ? Math.min(1, 0.25 * profil[i]! + wert * 1.8) : 0; }
      else { mat.color.setHex(farbeUV); deckkraft = schemaAn ? Math.min(0.9, wert * 1.4) : 0; }
      mat.opacity = deckkraft;
      m.visible = deckkraft > 0.004;
      mat.blending = schemaAn ? NormalBlending : AdditiveBlending;
      mat.needsUpdate = true;
      const k = kreise[i]!, km = k.material as MeshBasicMaterial;
      km.color.copy(mat.color);
      km.opacity = deckkraft * (schemaAn ? 0.18 : neon ? 0.2 : 0.1);
      k.visible = deckkraft > 0.04;
      km.blending = mat.blending;
      km.needsUpdate = true;
    }
    const um = voltmeter(z), strom = strommesser(z);
    betrieb.zeigeU(um.wert / um.bereiche[0]!.max);
    betrieb.zeigeI(strom.wert / strom.bereiche[0]!.max);
    thermo.setAnteil(z.T / 250);
    details.visible = !schemaAn;
    traeger.visible = !schemaAn;
    neonTeile.visible = !hg;
    ofen.visible = hg;
    tropfen.visible = hg && !schemaAn;
    real.visible = !neon && !schemaAn;
    realHg.visible = hg;
    realX.visible = z.gas === 2;
    // Heizband des Ofens: dunkelrot bei kalt, orange bei heiß (nur Darstellung, die Temperatur selbst bleibt im Panel)
    const warm = Math.min(1, Math.max(0, (z.T - 100) / 200));
    heizMat.color.setRGB(0.1 + 0.26 * warm, 0.018 + 0.03 * warm, 0.01);
    innenMat.emissive.setRGB(0.05 * warm, 0.008 * warm, 0);
    kath.heizen(u1(z) >= 0);
    B.hintergrund(FARBEN[modus].bg);
    glasStil(glasMat, modus === "real" ? { deckkraft: 0.04, rand: 0.4, farbe: 0xaed8ff } : { deckkraft: 0.16, rand: 0.12, farbe: 0x7a8da6 });
    netzMat.color.setHex(schemaAn ? 0x4b5563 : 0xaab4c0);
    schema.visible = schemaAn;
    lab.setSchema(schemaAn);
  };
  zeichnen();

  let satz = JSON.stringify([z.gas, u1(z), u2(z), z.T]);
  return {
    setZustand(neu: SimZustand) {
      z = normalisiere(neu);
      const s = JSON.stringify([z.gas, u1(z), u2(z), z.T]);
      if (s !== satz) { satz = s; zeichnen(); }
    },
    setModus(m) { if (m === modus) return; modus = m; zeichnen(); },
    setAnsicht(id) { B.setAnsicht(id); },
    zuruecksetzen() { B.zuruecksetzen(); },
    dispose() { B.dispose(); },
  };
};
