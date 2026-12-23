// 3D-Szene des Franck-Hertz-Versuchs (three.js): Glasröhre mit Glühkathode, Netzgitter und Auffänger; bei Neon sitzt die Röhre in einem Kunststoffgehäuse und die
// orangen Schichten leuchten, bei Quecksilber steht sie in einem Röhrenofen aus gebürstetem Metall mit Sichtfenster, Heizband und Temperaturfühler (das UV-Licht
// ist unsichtbar). Das Leuchten kommt aus dem Physik-Kern (physik.ts: leuchtProfil). Schema: Schichten in Falschfarbe, Beschriftung, ohne Gehäuse und Kabel.
// Koordinaten in m: Röhrenachse = x-Achse, Kathode links, Auffänger rechts; Blick von +z. Nur Darstellung, die Maße der Elektroden bleiben wie im Physik-Kern.
import {
  AdditiveBlending, BoxGeometry, BufferGeometry, CylinderGeometry, DirectionalLight, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  NormalBlending, SphereGeometry, TorusGeometry, ExtrudeGeometry, Shape, PlaneGeometry, Vector3, CircleGeometry, type Sprite,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { SimZustand } from "../kern/typen";
import { baueBuehne, type Pose } from "../ui/buehne";
import { beschriftung, type TextTeil } from "../ui/beschriftung";
import { bausatzVon, buchse, drehkoerper, fasenQuader, grundplatte, kabel, kontaktschatten, stecker, verschmelzeFarbig, type Bausatz } from "../ui/bausatz";
import { glasMaterial, glasStil, glasteil, rohrProfil } from "../ui/glas";
import { kathode as baueKathode } from "../ui/kanone";
import { hemisphaerenlicht, materialSatz, umgebung, type IsolierFarbe } from "../ui/material";
import type { Modus, SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { strommesser, voltmeter } from "./ablese";
import { leuchtProfil, normalisiere, u1, u2, type FhZustand } from "./physik";

const POSEN: Record<string, Pose> = {
  aufbau: { az: 20, el: 14, dist: 0.54, ziel: [0.05, 0.004, 0], schmal: 0.98, schmalQuer: 1.08, schmalAz: -6 },
  messblick: { az: 0, el: 2, dist: 0.34, ziel: [0.01, 0.01, 0], schmal: 1.18, schmalQuer: 1.1 },
  schema: { az: 0, el: 5, dist: 0.5, ziel: [0, 0.01, 0], schmal: 1.02, schmalQuer: 1.02 },
};
const FARBEN = { real: { bg: 0x05070b }, schema: { bg: 0xf1f4f8 } };
const X_K = -0.085, X_G = 0.065, X_A = 0.08;
const SCHICHTEN = 48;
/** Röhre: Radius, halbe Länge des geraden Teils, Tiefe der Wölbung */
const R_ROHR = 0.035, H_ROHR = 0.088, K_ROHR = 0.012;
/** Oberkante der Grundplatte; Unterkante von Gehäuse und Ofen; Oberkante des Gehäusefußes (hier treten die Zuleitungen ein) */
const Y_PLATTE = -0.06, Y_FUSS = -0.046;
/** Tischfläche unter der Grundplatte (Unterkante der Füße): hierhin fallen die Kabel */
const TISCH = Y_PLATTE - 0.018;
/** halbe Länge des Fußes: Neon-Gehäuse, Ofen */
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
  // ---- Licht: Hemisphärenlicht und Sonne, dazu die gemalte Umgebung (Metall bekommt Glanzlichter). Keine Echtzeitschatten.
  const bs = bausatzVon(B);
  const ms = materialSatz(bs);
  const umg = umgebung(B, { staerke: 0.9 });
  scene.add(hemisphaerenlicht({ staerke: 0.55 }));
  const sonne = new DirectionalLight(0xffffff, 1.0);
  sonne.position.set(0.6, 1, 1.2);
  scene.add(sonne);

  const stahl = bs.material("stahl", () => new MeshStandardMaterial({ color: 0xe2e6ec, metalness: 0.85, roughness: 0.3 }));
  const gehaeuse = bs.material("kunststoff-gehaeuse", () => { const m = ms.kunststoffSchwarz.clone(); m.color.setHex(0x2d3036); return m; });
  const geraet = new Group();
  scene.add(geraet);
  // Reine Dekoration (Gehäuse, Ofen, Platte, Buchsen, Kabel): nur in der Realansicht, im Schema stören sie das Lehrbild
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
  const betrieb = new Group();
  betrieb.position.set(0.232, TISCH, -0.02);
  betrieb.rotation.y = -0.22;
  traeger.add(betrieb);
  const BB = 0.092, BH = 0.15, BT = 0.06;
  betrieb.add(new Mesh(bs.geometrie("fh-betrieb", () => kasten(BB, BH, BT, 0, BH / 2, 0, 0.003)), gehaeuse));
  const zifferblatt = (schrift: string) => bs.textur("fh-blatt-" + schrift, () => {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 176;
    const g = c.getContext("2d")!;
    g.fillStyle = "#f3f0e6"; g.fillRect(0, 0, 256, 176);
    g.strokeStyle = "#222"; g.lineWidth = 2;
    for (let i = 0; i <= 20; i++) {
      const a = ((-50 + 5 * i) * Math.PI) / 180, r = 118, l = i % 5 === 0 ? 20 : 11;
      g.beginPath(); g.moveTo(128 + r * Math.sin(a), 136 - r * Math.cos(a)); g.lineTo(128 + (r - l) * Math.sin(a), 136 - (r - l) * Math.cos(a)); g.stroke();
    }
    g.fillStyle = "#222"; g.font = "bold 40px sans-serif"; g.textAlign = "center"; g.fillText(schrift, 128, 170);
    return materialSatz(bs).canvasTextur(c, { farbe: true });
  });
  const instrument = (schrift: string, y: number) => {
    const blatt = new Mesh(bs.geometrie("fh-blatt", () => new PlaneGeometry(0.072, 0.0495)), bs.material("fh-blatt-" + schrift, () => new MeshBasicMaterial({ map: zifferblatt(schrift) })));
    blatt.position.set(0, y, BT / 2 + 0.0006);
    const zeiger = new Group();
    zeiger.position.set(0, y - 0.0135, BT / 2 + 0.0016);
    const nadel = new Mesh(bs.geometrie("fh-nadel", () => new BoxGeometry(0.0011, 0.03, 0.0004).translate(0, 0.015, 0)), bs.material("fh-nadel", () => new MeshBasicMaterial({ color: 0xc0261c })));
    zeiger.add(nadel);
    betrieb.add(blatt, zeiger);
    return (anteil: number) => { zeiger.rotation.z = (50 - 100 * Math.min(1, Math.max(0, anteil))) * (Math.PI / 180); };
  };
  const zeigeU = instrument("U₁ in V", 0.112);
  const zeigeI = instrument("I in nA", 0.053);

  // ---- Boden: Grundplatte mit Fase und Gummifüßen, Kontaktschatten statt Echtzeitschatten
  const gp = grundplatte(bs, 0.32, 0.19);
  gp.gruppe.position.y = Y_PLATTE - gp.oberseite;
  traeger.add(gp.gruppe);
  const schatten = kontaktschatten(bs, 0.32, 0.19, 0.75);
  schatten.position.y = gp.gruppe.position.y + 0.0004;
  traeger.add(schatten);

  // ---- Anschlüsse: vier Buchsen am Fuß (rechts Gitter und Auffänger an der Stirnseite, links Heizung vorn an der Ecke, damit man sie von der Seite sieht).
  // Die Kabel liegen nach kurzem Weg auf der Platte, fallen über die Kante auf den Tisch und biegen dort ruhig nach hinten ab (keine langen Geraden aus dem Bild).
  const anschluesse = (xEnde: number, zFront: number, schluessel: string): Mesh | null => {
    if (bs.leicht) return null;
    const gr = new Group();
    const BY = (Y_PLATTE + Y_FUSS) / 2;
    const AUF = Y_PLATTE + 0.0016; // Kabelmitte auf der Platte
    const TI = TISCH + 0.0014; // Kabelmitte auf dem Tisch
    const fertig = (bu: Group, von: Vector3, nach: Vector3, farbe: IsolierFarbe, via: Vector3[], ende: Vector3) => {
      gr.add(bu);
      const k = kabel(bs, von, ende, farbe, { via, durchhang: 0.0006, stecker: false, radius: 0.0014 });
      const st = stecker(bs, farbe);
      st.position.copy(von);
      st.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), nach.clone().negate());
      k.add(st);
      gr.add(k);
    };
    // rechts: aus der Stirnseite, auf der Platte nach hinten, über die Hinterkante, auf dem Tisch weiter nach hinten und seitlich weg
    const rechts = (zz: number, farbe: IsolierFarbe, cx: number) => {
      const bu = buchse(bs, farbe);
      bu.position.set(xEnde, BY, zz);
      bu.rotation.y = Math.PI / 2;
      fertig(bu, new Vector3(xEnde + 0.019, BY, zz), new Vector3(1, 0, 0), farbe, [
        new Vector3(cx - 0.004, BY - 0.002, zz - 0.003), new Vector3(cx, AUF, zz - 0.02), new Vector3(cx, AUF, -0.06), new Vector3(cx, Y_PLATTE - 0.0006, -0.092),
        new Vector3(cx + 0.002, TISCH + 0.011, -0.104), new Vector3(cx + 0.008, TI, -0.125), new Vector3(cx + 0.03, TI, -0.17),
      ], new Vector3(cx + 0.08, TI, -0.21));
    };
    rechts(0.009, "rot", Math.min(xEnde + 0.034, 0.146));
    rechts(0.025, "blau", Math.min(xEnde + 0.034, 0.146) + 0.011);
    // links: an der Vorderseite des Fußes (von der Seite sichtbar), auf der Platte nach links, über die linke Kante, auf dem Tisch nach hinten
    const links = (x: number, zL: number, farbe: IsolierFarbe, tisch: number) => {
      const bu = buchse(bs, farbe);
      bu.position.set(x, BY, zFront);
      fertig(bu, new Vector3(x, BY, zFront + 0.019), new Vector3(0, 0, 1), farbe, [
        new Vector3(x, BY - 0.002, zFront + 0.03), new Vector3(x - 0.012, AUF, zL), new Vector3(-0.13, AUF, zL), new Vector3(-0.152, Y_PLATTE - 0.0006, zL),
        new Vector3(tisch + 0.004, TISCH + 0.011, zL - 0.004), new Vector3(tisch, TI, zL - 0.014), new Vector3(tisch - 0.012, TI, zL - 0.05),
      ], new Vector3(tisch - 0.035, TI, zL - 0.1));
    };
    links(-xEnde + 0.02, zFront + 0.026, "schwarz", -0.172);
    links(-xEnde + 0.044, zFront + 0.042, "schwarz", -0.186);
    // zwei freie Buchsen (ohne Stecker) zeigen, dass noch mehr dran passt: Auffänger-Gegenpol und Masse
    const frei = buchse(bs, "gruen");
    frei.position.set(xEnde, BY, -0.025);
    frei.rotation.y = Math.PI / 2;
    gr.add(frei);
    traeger.add(gr);
    gr.updateWorldMatrix(true, true);
    const m = verschmelzeFarbig(bs, gr, schluessel);
    traeger.remove(gr);
    return m;
  };

  // ---- Gehäuse der Neonröhre: Kunststofffuß mit zwei Halteringen und halbe Rückschale (die Vorderseite bleibt offen, die Schichten bleiben sichtbar)
  const neonTeile = new Group();
  traeger.add(neonTeile);
  const fussNeon = bs.geometrie("fh-neon-gehaeuse", () => {
    const ring = (x: number) => achsig([[0.0352, -0.0028], [0.0402, -0.0028], [0.0402, 0.0028], [0.0352, 0.0028], [0.0352, -0.0028]], bs.seg(32, 20), x);
    return verbinde([
      kasten(X_NEON * 2, Y_FUSS - Y_PLATTE, 0.072, 0, (Y_FUSS + Y_PLATTE) / 2, 0, 0.0012),
      ring(-0.0905), ring(0.0905),
      kasten(0.006, 0.012, 0.03, -0.0905, Y_FUSS + 0.005, 0), kasten(0.006, 0.012, 0.03, 0.0905, Y_FUSS + 0.005, 0),
    ]);
  });
  neonTeile.add(new Mesh(fussNeon, gehaeuse));
  // Rückschale: Zylinderfläche von oben über die Rückseite bis unten, doppelseitig
  const schaleGeo = bs.geometrie("fh-neon-schale", () => {
    const g = new CylinderGeometry(0.0404, 0.0404, 0.176, bs.seg(36, 24), 1, true, 0.42 * Math.PI, 1.16 * Math.PI);
    return g.rotateZ(Math.PI / 2);
  });
  const schaleMat = bs.material("fh-schale", () => { const m = gehaeuse.clone(); m.side = DoubleSide; return m; });
  neonTeile.add(new Mesh(schaleGeo, schaleMat));
  const neonKabel = anschluesse(X_NEON, 0.036, "fh-neon-anschluss");
  if (neonKabel) neonTeile.add(neonKabel);

  // ---- Röhrenofen (nur Quecksilber): Gehäuse aus gebürstetem Metall mit großem Sichtfenster vorn, dunkle Auskleidung mit Heizband, Lüftungsschlitze, Temperaturfühler
  const ofen = new Group();
  traeger.add(ofen);
  const ofenGeo = bs.geometrie("fh-ofen", () => verbinde([
    kasten(2 * X_OFEN, Y_FUSS - Y_PLATTE, 0.092, 0, (Y_FUSS + Y_PLATTE) / 2, 0, 0.0012), // Unterbau
    kasten(2 * X_OFEN, 0.106, 0.004, 0, 0.007, -0.044), // Rückwand
    kasten(2 * X_OFEN, 0.004, 0.092, 0, 0.058, 0), // Deckel
    kasten(0.004, 0.102, 0.092, -(X_OFEN - 0.002), 0.005, 0), kasten(0.004, 0.102, 0.092, X_OFEN - 0.002, 0.005, 0), // Stirnwände
    kasten(2 * X_OFEN, 0.016, 0.004, 0, 0.048, 0.044), // Fensterrahmen oben
    kasten(0.016, 0.086, 0.004, -(X_OFEN - 0.008), -0.003, 0.044), kasten(0.016, 0.086, 0.004, X_OFEN - 0.008, -0.003, 0.044), // Pfosten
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
  const schlitzGeo = bs.geometrie("fh-ofen-schlitze", () => {
    const t: BufferGeometry[] = [];
    for (let i = -4; i <= 4; i++) t.push(new BoxGeometry(0.009, 0.0003, 0.0012).translate(i * 0.0135 - 0.0, 0.0602, -0.03), new BoxGeometry(0.009, 0.0003, 0.0012).translate(i * 0.0135, 0.0602, -0.024));
    for (let i = 0; i < 4; i++) t.push(new BoxGeometry(0.1, 0.0016, 0.0003).translate(0.05, -0.0545 + i * 0.0036, 0.0463));
    return verbinde(t);
  });
  ofen.add(new Mesh(schlitzGeo, ms.blech(0x0d0e11)));
  // Heizband: zwei Bänder um das Glas, sie glühen je nach Temperatur dunkelrot bis orange (senkrecht zur Röhrenachse, nie mit einem Strahl zu verwechseln)
  const heizMat = new MeshBasicMaterial({ color: 0xff6a20 });
  // Torus statt flachem Band: aus jeder Richtung gleich dick, beide Ringe sehen gleich aus
  const heizGeo = bs.geometrie("fh-heizband", () => verbinde([-0.045, 0.02].map((x) => new TorusGeometry(0.0364, 0.0022, 7, bs.seg(40, 24)).rotateY(Math.PI / 2).translate(x, 0, 0))));
  ofen.add(new Mesh(heizGeo, heizMat));
  // Zwei Halter (Keramikklötze mit runder Mulde) tragen die Röhre auf dem Ofenboden, zwischen Heizbändern, Tropfen und Elektrodenzuleitungen
  const halterGeo = bs.geometrie("fh-halter", () => {
    const r = 0.0358, hw = 0.019, boden = Y_FUSS + 0.0012;
    const f = new Shape();
    f.moveTo(-hw, boden);
    f.lineTo(hw, boden);
    for (let i = 0; i <= 16; i++) { const zz = hw - (2 * hw * i) / 16; f.lineTo(zz, -Math.sqrt(r * r - zz * zz) - 0.0006); }
    f.closePath();
    const g = new ExtrudeGeometry(f, { depth: 0.011, bevelEnabled: false });
    g.rotateY(-Math.PI / 2); // Querschnitt in die z-y-Ebene, Dicke entlang x
    return verbinde([g.clone().translate(-0.0655 + 0.0055, 0, 0), g.translate(0.0405 + 0.0055, 0, 0)]);
  });
  ofen.add(new Mesh(halterGeo, bs.material("fh-halter", () => new MeshStandardMaterial({ color: 0xb4aea3, metalness: 0.05, roughness: 0.85 }))));
  // Temperaturfühler: Edelstahlstab durch den Deckel, Kunststoffkragen oben, Kabel nach hinten
  const fuehlerGeo = bs.geometrie("fh-fuehler", () => verbinde([
    new CylinderGeometry(0.0022, 0.0022, 0.03, 10, 1).translate(0.048, 0.044, -0.02),
    new CylinderGeometry(0.0021, 0.0021, 0.012, 10, 1).translate(0.048, 0.0645, -0.02),
  ]));
  ofen.add(new Mesh(fuehlerGeo, stahl));
  const kragenGeo = bs.geometrie("fh-fuehler-kragen", () => verbinde([
    new CylinderGeometry(0.0055, 0.0055, 0.006, 12, 1).translate(0.048, 0.0632, -0.02),
    new CylinderGeometry(0.0038, 0.0045, 0.012, 12, 1).translate(0.048, 0.0712, -0.02),
  ]));
  ofen.add(new Mesh(kragenGeo, gehaeuse));
  const ofenKabel = (() => {
    if (bs.leicht) return null;
    const gr = new Group();
    const TI = TISCH + 0.0014;
    const k = kabel(bs, new Vector3(0.048, 0.077, -0.02), new Vector3(0.13, TI, -0.22), "schwarz", {
      via: [new Vector3(0.048, 0.092, -0.03), new Vector3(0.05, 0.088, -0.064), new Vector3(0.058, 0.05, -0.082), new Vector3(0.065, 0.0, -0.106),
        new Vector3(0.07, TISCH + 0.02, -0.116), new Vector3(0.078, TI, -0.14), new Vector3(0.095, TI, -0.18)],
      durchhang: 0.003, stecker: false, radius: 0.0016,
    });
    gr.add(k);
    traeger.add(gr);
    gr.updateWorldMatrix(true, true);
    const m = verschmelzeFarbig(bs, gr, "fh-ofen-fuehlerkabel");
    traeger.remove(gr);
    return m;
  })();
  if (ofenKabel) ofen.add(ofenKabel);
  const ofenAnschluss = anschluesse(X_OFEN, 0.046, "fh-ofen-anschluss");
  if (ofenAnschluss) ofen.add(ofenAnschluss);
  // Quecksilbertropfen am Röhrenboden
  const tropfen = new Mesh(bs.geometrie("fh-tropfen", () => new SphereGeometry(0.004, 12, 8)), new MeshStandardMaterial({ color: 0xd9dee5, metalness: 0.9, roughness: 0.15 }));
  tropfen.position.set(-0.03, -R_ROHR + 0.0041, 0.01);
  geraet.add(tropfen);

  // ---- Beschriftung der Realansicht bei Quecksilber: Ofen, Tropfen und der Hinweis, dass das Leuchten unsichtbar ist
  const real = new Group();
  scene.add(real);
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
  textReal([{ text: "Gas X" }], -0.06, -0.053, 0.0105);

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
    const um = voltmeter(z), am = strommesser(z);
    zeigeU(um.wert / um.bereiche[0]!.max);
    zeigeI(am.wert / am.bereiche[0]!.max);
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
    umg.setSchema(schemaAn);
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
