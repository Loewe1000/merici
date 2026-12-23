// 3D-Szene der Interferenz-Simulation (three.js): optische Bank mit Laser oder Lampe, Blendenrad, Schirm auf der Schiene. Das Schirmbild ist eine
// Textur aus der Wellenrechnung (kern/welle.ts); die Maxima laufen als Strahlen von der Blende zum Schirm. Die Schiene ist in Längs- und Querrichtung
// gleich verkleinert gezeichnet (Maßstab SC), die Winkel stimmen also. Tippen auf den Schirm setzt den Messpunkt.
// Koordinaten: Bank entlang +x (Quelle bei x = 0), Strahlhöhe AXH, Schirm quer entlang z (rechts im Blick vom Laser aus).
// Aussehen nach dem Plan 3D-REALISMUS (Bausatz): Profilschiene mit T-Nut und Maßband (Strichabstand folgt dem Maßstab der Bank, ohne Zahlen),
// Reiter mit Klemmschraube und Stiel, Laser als schwarz eloxiertes Rohr mit Schelle und Kabel, Lampe mit Lüftungsschlitzen und Kondensorlinse,
// Blendenrad mit Rändelrand und Gabelhalter, Schirm mit gefastem Rahmen am Reiter, Kontaktschatten. Dekoration hängt in `detail` (nur Realansicht).
import {
  BoxGeometry, BufferGeometry, CanvasTexture, CatmullRomCurve3, CircleGeometry, Color, CylinderGeometry, DirectionalLight, DoubleSide, ExtrudeGeometry, Group, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, Path, PlaneGeometry, Raycaster, RingGeometry, Shape, SRGBColorSpace, TubeGeometry, Vector2, Vector3, type Sprite,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { SimZustand } from "../kern/typen";
import { schirmLage, spektralRgb } from "../kern/welle";
import { musterFarben } from "./weiss";
import { baueBuehne, type Pose } from "../ui/buehne";
import { beschriftung, type TextTeil } from "../ui/beschriftung";
import { bausatzVon, drehkoerper, fasenQuader, kontaktschatten, reiter } from "../ui/bausatz";
import { hemisphaerenlicht, isolierfarbe, materialSatz, umgebung } from "../ui/material";
import { Roehre } from "../ui/roehre";
import type { Modus, SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { BLENDEN, K, aufbau, ausschnittHalb, hauptmaximumLage, normalisiere, type InterferenzZustand } from "./physik";

const SC = 0.25;
const AXH = 0.085;
const X_LASER = 0.1;
const X_BLENDE = 0.24;
/** Schirm im Aufbau mit der Silberscheibe: kurz hinter dem Laser, mit Loch für den Strahl */
const X_SCHIRM_REFLEX = 0.2;
const BREITE = 2 * K.schirmHalb * SC;
const HOEHE = 0.12;
const TEX_B = 1024, TEX_H = 64;
/** Oberkante der Schiene und der Reiterfüße */
const SCHIENE_OBEN = 0.012;
const FUSS_OBEN = SCHIENE_OBEN + 0.014;
/** Vorderkante des Lasers oder der Lampe in x (Anfang des Strahls) */
const X_QUELLE_VORNE = X_LASER - 0.05 + 0.0575;
const FARBEN = {
  real: { bg: 0x070a10, alu: 0xb7bcc4, strahlA: 0.55 },
  schema: { bg: 0xf1f4f8, alu: 0xa6aeb9, strahlA: 0.9 },
};

/** Zusammenführen starrer Teile gleicher Art (alle nicht indiziert) */
const verb = (teile: BufferGeometry[]): BufferGeometry => mergeGeometries(teile.map((g) => (g.index ? g.toNonIndexed() : g)))!;

export const baueSzene: SzenenBauer = (host, opts): SzeneHandle => {
  // Realansicht: bei großem Abstand wird die Bank gestaucht gezeichnet (der Schirm bleibt im Bild); das Schema ist maßstäblich
  /** Maßstab der Bank (m der Szene je m Abstand) */
  const massstab = (zs: InterferenzZustand) => (modus === "schema" ? SC : Math.min(SC, 0.6 / zs.a));
  const xSchirm = (zs: InterferenzZustand) => (zs.scheibe === 1 ? X_SCHIRM_REFLEX : X_BLENDE + massstab(zs) * zs.a);
  /** Lage des Gitters: Blendenrad, bei der Silberscheibe hinter dem Schirm (Reflexion) */
  const xGitter = (zs: InterferenzZustand) => (zs.scheibe === 1 ? X_SCHIRM_REFLEX + massstab(zs) * zs.a : X_BLENDE);
  let z: InterferenzZustand = normalisiere(opts.zustand);
  /** halbe Breite des gezeigten Schirmausschnitts (m): Das Bild auf dem Schirm ist vergrößert, sonst wäre das Muster nur ein Strich */
  let halbAus = ausschnittHalb(z);
  /** Im Schema ist der Schirm maßstäblich (±0,5 m), in der Realansicht ist das Muster auf dem Schirm vergrößert */
  const halbBild = () => (modus === "schema" ? K.schirmHalb : halbAus);
  /** Lage auf dem gezeichneten Schirm (z in m der Szene) zu einem Abstand von der Mitte (m): im Ausschnitt vergrößert */
  /** Bei weit entferntem Schirm wird er in der Breite vergrößert gezeichnet (nur Realansicht; im Schema bleibt alles maßstäblich) */
  const ks = () => (modus === "schema" ? 1 : Math.max(1, Math.min(2, z.a / 2.5)));
  const bildZ = (s: number) => Math.max(-BREITE / 2 * ks(), Math.min(BREITE / 2 * ks(), (s / halbBild()) * (BREITE / 2) * ks()));
  let modus: Modus = opts.modus;
  let ansichtId = opts.ansicht;
  let bewegt = false;

  // schmal: Abstandsfaktor für schmale Zeichenflächen (unter 500 px): die lange Bank ist breit und würde sonst links und rechts abgeschnitten
  const posen = (): Record<string, Pose> => {
    const X = xSchirm(z);
    if (z.scheibe === 1) {
      const G = xGitter(z);
      return {
        aufbau: { az: 38, el: 30, dist: 0.55 + 0.75 * G, ziel: [G * 0.55 + 0.04, AXH - 0.01, 0], schmal: 1.25, schmalQuer: 1.1 },
        messblick: { az: 70, el: 14, dist: 0.46, ziel: [X, AXH, 0], schmal: 1 },
        schema: { az: 0, el: 87, dist: 0.45 + 0.85 * G, ziel: [G / 2 + 0.03, AXH, 0], schmal: 1.7, schmalQuer: 1.35 },
      };
    }
    return {
      aufbau: { az: -52, el: 20, dist: 0.5 + 0.8 * X, ziel: [X * 0.62 + 0.03, AXH - 0.01, 0], schmal: 1.25, schmalQuer: 1.1 },
      messblick: { az: -68, el: 8, dist: 0.4 * Math.max(1, Math.min(2, z.a / 2.5)) + 0.05, ziel: [X, AXH, 0], schmal: 1 },
      schema: { az: 0, el: 87, dist: 0.45 + 0.85 * X, ziel: [X / 2 + 0.03, AXH, 0], schmal: 1.7, schmalQuer: 1.35 },
    };
  };
  const POSEN = posen();
  const B = baueBuehne(host, {
    label: opts.label, poses: POSEN, start: opts.ansicht, zoom: [0.2, 3],
    onBewegt: (b) => { bewegt = b; opts.onBewegt(b); }, onVerloren: opts.onVerloren,
    onTippen: (nx, ny) => tippen(nx, ny),
  });
  const { scene, camera } = B;
  B.hintergrund(FARBEN[modus].bg);

  // ---- Licht: Hemisphärenlicht und Sonne, dazu die gemalte Umgebung (Metall bekommt Glanzlichter). Keine Echtzeitschatten.
  const umg = umgebung(B, { schemaStaerke: 0.45 });
  scene.add(hemisphaerenlicht());
  const sonne = new DirectionalLight(0xffffff, 1.0);
  sonne.position.set(-0.4, 1, 0.8);
  scene.add(sonne);
  const bs = bausatzVon(B);
  const ms = materialSatz(bs);
  /** Dekoration nur in der Realansicht (im Schema ruhiges Lehrbild) */
  const detail = new Group();
  scene.add(detail);

  // ---- Materialien
  /** schwarz eloxiertes Aluminium (Laser, Blendenrad) */
  const eloxal = bs.material("alu:schwarz", () => new MeshStandardMaterial({ color: 0x1a1c21, metalness: 0.75, roughness: 0.42 }));
  const lampeMat = ms.blech(0x434a55);
  const rahmenMat = bs.material("schirm:rahmen", () => new MeshStandardMaterial({ color: 0xcfd4da, metalness: 0.1, roughness: 0.7 }));
  const kabelMat = ms.isolierung(isolierfarbe("schwarz"));
  const alu = ms.alu;

  // ---- Profilschiene: Querschnitt mit T-Nut, entlang x gezogen (Länge 1, die Szene skaliert sie), darauf ein Maßband
  const schiene = new Mesh(bs.geometrie("ifz:schiene", () => {
    const p: [number, number][] = [
      [-0.025, 0], [0.025, 0], [0.025, 0.0105], [0.0235, 0.012], [0.006, 0.012], [0.006, 0.0095], [0.01, 0.0095], [0.01, 0.005],
      [-0.01, 0.005], [-0.01, 0.0095], [-0.006, 0.0095], [-0.006, 0.012], [-0.0235, 0.012], [-0.025, 0.0105],
    ];
    const s = new Shape();
    p.forEach(([a, b], i) => (i === 0 ? s.moveTo(a, b) : s.lineTo(a, b)));
    s.closePath();
    const g = new ExtrudeGeometry(s, { depth: 1, bevelEnabled: false });
    g.rotateY(Math.PI / 2); // Querschnitt in die z-y-Ebene, Länge entlang +x
    return g;
  }), alu);
  scene.add(schiene);
  // Maßband: Zentimeterteilung (kurze Striche), Halbdezimeter mittel, Dezimeter lang; ohne Zahlen. Strichabstand folgt dem Maßstab der Bank, Null an der Blende.
  const bandTex = bs.textur("ifz:band", () => {
    const c = document.createElement("canvas"); c.width = 1024; c.height = 64;
    const g = c.getContext("2d")!;
    g.fillStyle = "#efe9d2"; g.fillRect(0, 0, 1024, 64);
    g.fillStyle = "#1c1c1c";
    // eine Periode = 10 cm: zehn Striche je Zentimeter, der Halbdezimeter mittel, der Dezimeterstrich über die ganze Breite
    for (let i = 0; i < 10; i++) {
      const x = Math.round((i * 1024) / 10), h = i === 0 ? 58 : i === 5 ? 42 : 26, w = i === 0 ? 40 : i === 5 ? 30 : 22;
      g.fillRect(x - Math.floor(w / 2) + (i === 0 ? 20 : 0), 64 - h - 4, w, h);
    }
    g.fillRect(0, 60, 1024, 4);
    return ms.canvasTextur(c, { farbe: true, wiederholen: true });
  });
  const band = new Mesh(
    bs.geometrie("ifz:band", () => new PlaneGeometry(1, 1).rotateX(-Math.PI / 2)),
    bs.material("ifz:band", () => new MeshStandardMaterial({ color: 0xffffff, map: bandTex, metalness: 0, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })),
  );
  band.position.set(0, SCHIENE_OBEN + 0.0001, 0.0148);
  scene.add(band);

  // ---- Boden (weicher Lichtfleck unter der Bank) und Kontaktschatten, nur Realansicht
  const bodenTex = bs.textur("ifz:boden", () => {
    const c = document.createElement("canvas"); c.width = 128; c.height = 128;
    const g = c.getContext("2d")!;
    const v = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    v.addColorStop(0, "rgba(40,50,66,0.95)"); v.addColorStop(0.55, "rgba(30,38,52,0.55)"); v.addColorStop(1, "rgba(20,26,36,0)");
    g.fillStyle = v; g.fillRect(0, 0, 128, 128);
    return ms.canvasTextur(c, { farbe: true, mipmaps: false });
  });
  const boden = new Mesh(
    bs.geometrie("ifz:boden", () => new PlaneGeometry(1, 1).rotateX(-Math.PI / 2)),
    bs.material("ifz:boden", () => new MeshBasicMaterial({ map: bodenTex, transparent: true, depthWrite: false })),
  );
  boden.renderOrder = -20;
  boden.position.y = -0.0006;
  detail.add(boden);
  const schatten = kontaktschatten(bs, 1, 0.05, 0.8);
  detail.add(schatten);

  // ---- Lichtquelle auf einem Reiter: Laser (schwarz eloxiertes Rohr mit Schelle, Kabel hinten) oder Lampe (Gehäuse mit Lüftungsschlitzen, Kondensorlinse)
  const quelle = new Group();
  quelle.position.set(X_LASER - 0.05, AXH, 0);
  scene.add(quelle);
  const rQuelle = reiter(bs, { stiel: AXH - 0.0165 - FUSS_OBEN });
  rQuelle.position.set(X_LASER - 0.055, SCHIENE_OBEN, 0);
  scene.add(rQuelle);
  const laser = new Group();
  quelle.add(laser);
  const seg = bs.seg(28, 18);
  const alsX = (g: BufferGeometry) => g.rotateZ(-Math.PI / 2); // Drehkörper um y → um x (+y wird +x)
  const rohr = new Mesh(bs.geometrie(`ifz:laser-rohr:${seg}`, () => alsX(drehkoerper([
    [0, -0.05], [0.0118, -0.05], [0.0135, -0.0482], [0.0135, 0.0505], [0.0123, 0.0525], [0.0123, 0.0575], [0.0098, 0.0575], [0.0098, 0.056], [0, 0.056],
  ], seg))), eloxal);
  laser.add(rohr);
  const ringe = new Mesh(bs.geometrie(`ifz:laser-ringe:${seg}`, () => verb([[-0.031, -0.026], [0.0325, 0.0365]].map(([y0, y1]) => alsX(drehkoerper([
    [0.0139, y0!], [0.0139, y1!], [0.0131, y1!], [0.0131, y0!], [0.0139, y0!],
  ], seg))))), alu);
  laser.add(ringe);
  const zug = new Mesh(bs.geometrie(`ifz:laser-zug:${seg}`, () => alsX(drehkoerper([[0, -0.0625], [0.0042, -0.0625], [0.0056, -0.05], [0, -0.05]], bs.seg(14, 9)))), ms.gummi);
  laser.add(zug);
  // Schelle um das Rohr mit Klemmschraube (Rändelkopf)
  const schelle = new Mesh(bs.geometrie(`ifz:laser-schelle:${seg}`, () => verb([
    alsX(drehkoerper([[0.0166, -0.0065], [0.0166, 0.0065], [0.0136, 0.0065], [0.0136, -0.0065], [0.0166, -0.0065]], seg)).translate(-0.005, 0, 0),
    new CylinderGeometry(0.0035, 0.0035, 0.012, 8, 1).translate(-0.005, 0.0225, 0),
    new CylinderGeometry(0.0072, 0.0072, 0.006, 12, 1).translate(-0.005, 0.03, 0),
  ])), alu);
  laser.add(schelle);
  // Austrittsfenster: leuchtet in der Farbe des Lasers
  const kappeMat = new MeshBasicMaterial({ color: 0xff3b2a });
  const fenster = new Mesh(bs.geometrie("ifz:laser-fenster", () => new CircleGeometry(0.0092, 20).rotateY(Math.PI / 2).translate(0.0562, 0, 0)), kappeMat);
  laser.add(fenster);

  const lampe = new Group();
  quelle.add(lampe);
  lampe.add(new Mesh(bs.geometrie("ifz:lampe-gehaeuse", () => fasenQuader(0.1, 0.05, 0.05, 0.003)), lampeMat));
  const schlitzTex = bs.textur("ifz:schlitze", () => {
    const c = document.createElement("canvas"); c.width = 128; c.height = 64;
    const g = c.getContext("2d")!;
    g.fillStyle = "#000"; g.fillRect(0, 0, 128, 64);
    g.fillStyle = "#fff";
    for (let i = 0; i < 7; i++) g.fillRect(8, 6 + i * 8, 112, 3);
    return ms.canvasTextur(c, { farbe: false, mipmaps: false });
  });
  const schlitzMat = bs.material("ifz:schlitze", () => new MeshStandardMaterial({ color: 0x050607, alphaMap: schlitzTex, alphaTest: 0.5, roughness: 0.8, side: DoubleSide }));
  const schlitzGeo = bs.geometrie("ifz:schlitze", () => new PlaneGeometry(0.06, 0.03));
  for (const sg of [1, -1]) {
    const sl = new Mesh(schlitzGeo, schlitzMat);
    sl.position.set(-0.008, 0, sg * 0.0252);
    if (sg < 0) sl.rotation.y = Math.PI;
    lampe.add(sl);
  }
  lampe.add(new Mesh(bs.geometrie(`ifz:lampe-tubus:${seg}`, () => alsX(drehkoerper([
    [0.0195, 0.05], [0.0195, 0.0575], [0.0165, 0.0575], [0.0165, 0.05], [0.0195, 0.05],
  ], seg))), alu));
  const linse = new Mesh(bs.geometrie("ifz:lampe-linse", () => new CircleGeometry(0.0165, 24).rotateY(Math.PI / 2).translate(0.0568, 0, 0)), new MeshBasicMaterial({ color: 0xffffff }));
  lampe.add(linse);

  // Kabel der Quelle: nach hinten und seitlich aus dem Bild (nur Realansicht)
  const kabelAus = (key: string, punkte: Vector3[], radius = 0.0018): Mesh => new Mesh(
    bs.geometrie(`ifz:kabel:${key}`, () => new TubeGeometry(new CatmullRomCurve3(punkte, false, "centripetal"), bs.seg(40, 24), radius, 6, false)), kabelMat);
  const kabelLaser = kabelAus("laser", [
    new Vector3(X_LASER - 0.1125, AXH, 0), new Vector3(X_LASER - 0.135, AXH - 0.006, -0.002), new Vector3(X_LASER - 0.15, AXH - 0.03, -0.012),
    new Vector3(X_LASER - 0.18, 0.006, -0.04), new Vector3(X_LASER - 0.23, 0.0025, -0.1), new Vector3(X_LASER - 0.3, 0.0025, -0.2),
  ]);
  const kabelLampe = kabelAus("lampe", [
    new Vector3(X_LASER - 0.1, AXH - 0.01, 0), new Vector3(X_LASER - 0.125, AXH - 0.02, -0.004), new Vector3(X_LASER - 0.145, AXH - 0.04, -0.014),
    new Vector3(X_LASER - 0.175, 0.006, -0.04), new Vector3(X_LASER - 0.225, 0.0025, -0.1), new Vector3(X_LASER - 0.3, 0.0025, -0.2),
  ]);
  detail.add(kabelLaser, kabelLampe);

  // ---- Nur bei Weißlicht: beleuchteter Spalt und Abbildungslinse zwischen Lampe und Gitter (ohne sie gäbe es keine scharfen Spektren)
  const optik = new Group();
  scene.add(optik);
  const stab = (x: number) => new CylinderGeometry(0.003, 0.003, AXH - 0.02 - SCHIENE_OBEN, 10).translate(x, (AXH - 0.02 + SCHIENE_OBEN) / 2, 0);
  const fuss = (x: number) => fasenQuader(0.012, 0.006, 0.03, 0.001).translate(x, SCHIENE_OBEN + 0.003, 0);
  const X_SPALT = 0.178, X_LINSE = 0.208;
  optik.add(new Mesh(bs.geometrie("ifz:optik-halter", () => verb([stab(X_SPALT), fuss(X_SPALT), stab(X_LINSE), fuss(X_LINSE)])), alu));
  optik.add(new Mesh(bs.geometrie("ifz:spalt", () => verb([1, -1].map((sg) => new BoxGeometry(0.003, 0.042, 0.018).translate(X_SPALT, AXH, sg * 0.0102)))), eloxal));
  optik.add(new Mesh(bs.geometrie("ifz:linsenfassung", () => new RingGeometry(0.018, 0.022, 28).rotateY(-Math.PI / 2).translate(X_LINSE, AXH, 0)),
    bs.material("ifz:linsenfassung", () => new MeshStandardMaterial({ color: 0xb9c3cf, metalness: 0.7, roughness: 0.4, side: DoubleSide }))));
  optik.add(new Mesh(bs.geometrie("ifz:linse", () => new CircleGeometry(0.018, 28).rotateY(-Math.PI / 2).translate(X_LINSE, AXH, 0)),
    bs.material("ifz:linse", () => new MeshBasicMaterial({ color: 0x9fd0ff, transparent: true, opacity: 0.35, side: DoubleSide, depthWrite: false }))));

  // ---- Blendenrad: Scheibe mit Rändelrand und sechs Löchern, das aktive Loch steht in der Strahlhöhe; Gabelhalter (Konsole) auf einem Reiter
  const RING = 0.026;
  const ACHSE_Y = AXH - RING;
  const rBlende = reiter(bs, { laenge: 0.044, stiel: ACHSE_Y - 0.006 - FUSS_OBEN });
  rBlende.position.set(X_BLENDE + 0.0265, SCHIENE_OBEN, 0);
  scene.add(rBlende);
  const konsole = new Mesh(bs.geometrie("ifz:konsole", () => fasenQuader(0.0295, 0.012, 0.014, 0.001).translate(0.01925, ACHSE_Y, 0)), alu);
  konsole.position.x = X_BLENDE;
  scene.add(konsole);
  const rad = new Group();
  rad.position.set(X_BLENDE, ACHSE_Y, 0);
  scene.add(rad);
  const scheibe = new Mesh(bs.geometrie("ifz:blendenrad", () => {
    // Rändelrand: 96 Ecken, abwechselnd außen und etwas innen; Löcher als echte Aussparungen (Scheibenebene: Form-x = −z, Form-y = y der Szene)
    const s = new Shape();
    for (let i = 0; i < 96; i++) {
      const w = (i * 2 * Math.PI) / 96, r = i % 2 === 0 ? 0.034 : 0.0328;
      if (i === 0) s.moveTo(r * Math.cos(w), r * Math.sin(w)); else s.lineTo(r * Math.cos(w), r * Math.sin(w));
    }
    s.closePath();
    for (let i = 0; i < BLENDEN.length; i++) {
      const phi = (i * 2 * Math.PI) / BLENDEN.length;
      const h = new Path();
      h.absarc(-RING * Math.sin(phi), RING * Math.cos(phi), 0.0042, 0, Math.PI * 2, true);
      s.holes.push(h);
    }
    const g = new ExtrudeGeometry(s, { depth: 0.007, bevelEnabled: false, curveSegments: 12 });
    g.rotateY(Math.PI / 2);
    g.translate(-0.0035, 0, 0);
    return g;
  }), eloxal);
  rad.add(scheibe);
  // helle Fassungen an den Löchern (auf der Vorderseite), damit man die Löcher auf dem dunklen Rad findet
  const fassungen = new Mesh(bs.geometrie("ifz:fassungen", () => verb(BLENDEN.map((_, i) => {
    const phi = (i * 2 * Math.PI) / BLENDEN.length;
    return new RingGeometry(0.0042, 0.0057, 14).rotateY(-Math.PI / 2).translate(-0.00355, RING * Math.cos(phi), RING * Math.sin(phi));
  }))), new MeshStandardMaterial({ color: 0xb9c3cf, metalness: 0.8, roughness: 0.35, side: DoubleSide }));
  rad.add(fassungen);
  const nabe = new Mesh(bs.geometrie("ifz:nabe", () => verb([
    new CylinderGeometry(0.008, 0.008, 0.009, 18, 1).rotateZ(Math.PI / 2).translate(0, 0, 0),
    new CylinderGeometry(0.0075, 0.0075, 0.004, 20, 1).rotateZ(Math.PI / 2).translate(-0.0065, 0, 0),
  ])), alu);
  rad.add(nabe);
  let radSoll = 0, radIst = 0;
  const radZiel = (idx: number) => -(idx * 2 * Math.PI) / BLENDEN.length;
  radSoll = radIst = radZiel(z.blende);
  rad.rotation.x = radIst;

  // ---- Silberscheibe (Reflexionsgitter): 12 cm, senkrecht auf einem Reiter, der Strahl trifft sie seitlich neben dem Loch (dort laufen die Rillen senkrecht)
  const scheibeGruppe = new Group();
  scene.add(scheibeGruppe);
  const scheibeTex = bs.textur("ifz:scheibe", () => {
    const c = document.createElement("canvas"); c.width = 256; c.height = 256;
    const g = c.getContext("2d")!;
    const v = g.createConicGradient(0, 128, 128);
    ["#c9d2dc", "#b9a6e8", "#9fd8e8", "#d9f0c0", "#f2d9a8", "#e8b0c0", "#c9d2dc", "#eef2f6", "#aebacb", "#c9d2dc"].forEach((f, i, l) => v.addColorStop(i / (l.length - 1), f));
    g.fillStyle = v; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = "rgba(60,70,90,.18)";
    for (let r = 40; r < 126; r += 3) { g.beginPath(); g.arc(128, 128, r, 0, 2 * Math.PI); g.stroke(); }
    g.fillStyle = "#e4e8ee"; g.beginPath(); g.arc(128, 128, 36, 0, 2 * Math.PI); g.fill();
    g.fillStyle = "#1a1e26"; g.beginPath(); g.arc(128, 128, 16, 0, 2 * Math.PI); g.fill();
    return ms.canvasTextur(c, { farbe: true });
  });
  const DISC = 0.06;
  const disc = new Mesh(
    bs.geometrie("ifz:scheibe", () => new CircleGeometry(DISC, 48).rotateY(-Math.PI / 2)),
    bs.material("ifz:scheibe", () => new MeshBasicMaterial({ map: scheibeTex, side: DoubleSide })),
  );
  disc.position.set(0, AXH, 0.036);
  scheibeGruppe.add(disc);
  const rScheibe = reiter(bs, { stiel: Math.max(0.002, AXH - DISC - FUSS_OBEN + 0.008) });
  rScheibe.position.set(0.006, SCHIENE_OBEN, 0);
  scheibeGruppe.add(rScheibe);
  /** Im Schirm-Blick steht die Scheibe vor dem Schirm: dort wird sie durchsichtig */
  const scheibeBlick = () => {
    const m = disc.material;
    const durch = ansichtId === "messblick";
    m.transparent = durch; m.opacity = durch ? 0.22 : 1; m.depthWrite = !durch; m.needsUpdate = true;
    rScheibe.visible = !durch;
  };

  // ---- Schirm: gefaster Rahmen, Bildfläche; getragen von einem Arm auf einem Reiter hinter dem Schirm (der Arm wird nicht mit dem Schirm gestreckt)
  const schirmGruppe = new Group();
  scene.add(schirmGruppe);
  const rahmen = new Mesh(bs.geometrie("ifz:rahmen", () => fasenQuader(0.007, HOEHE + 0.016, BREITE + 0.016, 0.0015)), rahmenMat);
  rahmen.position.set(0.0045, AXH, 0);
  schirmGruppe.add(rahmen);
  const schirmTraeger = new Group();
  scene.add(schirmTraeger);
  const rSchirm = reiter(bs, { stiel: 0.045 - FUSS_OBEN });
  rSchirm.position.set(0.0395, SCHIENE_OBEN, 0);
  schirmTraeger.add(rSchirm);
  const arm = new Mesh(bs.geometrie("ifz:schirmarm", () => verb([fasenQuader(0.0405, 0.011, 0.016, 0.001).translate(0.02775, 0.0505, 0), fasenQuader(0.014, 0.0055, 0.05, 0.001).translate(0.0045, 0.0145, 0)])), alu);
  // Standfuß unter dem Rahmen: breite Platte auf der Schiene mit zwei seitlichen Klemmbacken, so steht der Schirm sichtbar auf der Bank
  const fussPlatte = new Mesh(bs.geometrie("ifz:schirmfuss", () => verb([
    fasenQuader(0.034, 0.0052, 0.13, 0.001).translate(0.0045, 0.0146, 0),
    fasenQuader(0.03, 0.0152, 0.005, 0.0008).translate(0.0045, 0.0096, 0.0275), fasenQuader(0.03, 0.0152, 0.005, 0.0008).translate(0.0045, 0.0096, -0.0275),
  ])), alu);
  schirmTraeger.add(fussPlatte);
  schirmTraeger.add(arm);
  const tex = new CanvasTexture(Object.assign(document.createElement("canvas"), { width: TEX_B, height: TEX_H }));
  tex.colorSpace = SRGBColorSpace;
  const bildFlaeche = new Mesh(new PlaneGeometry(BREITE, HOEHE), new MeshBasicMaterial({ map: tex }));
  bildFlaeche.rotation.y = -Math.PI / 2;
  bildFlaeche.position.set(0, AXH, 0);
  schirmGruppe.add(bildFlaeche);
  const marke = new Mesh(new BoxGeometry(0.0012, HOEHE, 0.0016), new MeshBasicMaterial({ color: 0xffd23f }));
  marke.position.set(-0.002, AXH, 0);
  schirmGruppe.add(marke);
  const markenKopf = new Mesh(new CircleGeometry(0.0045, 16), new MeshBasicMaterial({ color: 0xffd23f }));
  markenKopf.rotation.y = -Math.PI / 2;
  markenKopf.position.set(-0.0025, AXH + HOEHE / 2 + 0.004, 0);
  schirmGruppe.add(markenKopf);

  const musterZeichnen = () => {
    const A = aufbau(z);
    const rgb = musterFarben({ struktur: A.struktur, lam: A.lam, farbe: A.weiss ? undefined : farbeRgb(z), a: z.a, halb: halbBild(), n: TEX_B, proben: B.leicht ? 3 : 5 });
    const cv = tex.image as HTMLCanvasElement;
    const g = cv.getContext("2d")!;
    const bild = g.createImageData(TEX_B, TEX_H);
    for (let y = 0; y < TEX_H; y++) {
      const dy = Math.abs((y + 0.5) / TEX_H - 0.5) * 2;
      // Strahlprofil senkrecht: Linien nur im mittleren Streifen, außen weich auslaufend
      const profil = dy < 0.38 ? 1 : Math.max(0, 1 - (dy - 0.38) / 0.3) ** 2;
      for (let x = 0; x < TEX_B; x++) {
        const o = (y * TEX_B + x) * 4;
        for (let c = 0; c < 3; c++) bild.data[o + c] = Math.round(Math.min(1, [0.075, 0.08, 0.095][c]! + rgb[x * 3 + c]! * profil) * 255);
        bild.data[o + 3] = 255;
      }
    }
    g.putImageData(bild, 0, 0);
    // Loch für den Laser (nur im Aufbau mit der Silberscheibe)
    if (z.scheibe === 1) { g.fillStyle = "#000"; g.beginPath(); g.ellipse(TEX_B / 2, TEX_H / 2, (0.0035 / BREITE) * TEX_B, (0.0035 / HOEHE) * TEX_H, 0, 0, 2 * Math.PI); g.fill(); }
    tex.needsUpdate = true;
  };

  // ---- Strahlen
  const strahl = new Roehre(2, 0xffffff, 0.9);
  strahl.mesh.renderOrder = 2;
  scene.add(strahl.mesh);
  const POOL = 24;
  const faecher: Roehre[] = Array.from({ length: POOL }, () => { const r = new Roehre(2, 0xffffff, 0.4); scene.add(r.mesh); return r; });
  const schemaAchse = new Roehre(2, 0x6b7686, 1);
  const schemaZeiger = new Roehre(2, 0xd23b2f, 1);
  scene.add(schemaAchse.mesh, schemaZeiger.mesh);
  const flaeche: Sprite[] = [];
  const mk = (teile: TextTeil[], h: number, farbe: number) => { const s = beschriftung(teile, h); s.material.color.setHex(farbe); s.visible = false; scene.add(s); flaeche.push(s); return s; };
  const tA = mk([{ text: "a", kursiv: true }], 0.03, 0x1c2733);
  const tS = mk([{ text: "s", kursiv: true }], 0.03, 0xd23b2f);
  const tAlpha = mk([{ text: "α", kursiv: true }], 0.03, 0x1c2733);
  const tSchirm = mk([{ text: "Schirm" }], 0.026, 0x1c2733);
  const tSchirmGross = tSchirm.scale.clone();
  const tBlende = mk([{ text: "Blende" }], 0.026, 0x1c2733);

  // Beschriftung der Blende am Rad (neu gebaut, wenn sich die Stellung ändert)
  let blendeText: Sprite | null = null;
  let blendeTextKey = "";
  // Draufsicht: neben dem Rad (die Höhe sieht man von oben nicht); sonst über dem Rad, unter dem Wort „Blende“
  const blendeTextOrt = () => { if (blendeText) { const oben = ansichtId === "schema"; blendeText.position.set(xGitter(z), AXH + (oben ? 0 : z.scheibe === 1 ? 0.085 : 0.07), oben ? (z.scheibe === 1 ? 0.13 : 0.075) : 0); } };
  const blendeBeschriften = () => {
    const A = aufbau(z);
    const key = `${z.blende}|${z.b}|${z.scheibe}`;
    if (key === blendeTextKey) return;
    blendeTextKey = key;
    if (blendeText) { blendeText.material.map?.dispose(); blendeText.material.dispose(); scene.remove(blendeText); }
    const bl = A.blende;
    const teile: TextTeil[] = z.scheibe === 1 ? [{ text: "Scheibe" }] : bl.art === "gitter" ? [{ text: `${bl.linien} Linien/mm` }]
      : bl.art === "einzel" ? [{ text: "b", kursiv: true }, { text: ` = ${Math.round(z.b * 1e6)} µm` }]
        : [{ text: "g", kursiv: true }, { text: ` = ${String(bl.g * 1e3).replace(".", ",")} mm` }];
    blendeText = beschriftung(teile, 0.022);
    blendeTextOrt();
    blendeText.material.color.set(modus === "real" ? 0xd9e2ee : 0x1c2733);
    blendeText.visible = !(z.scheibe === 1 && ansichtId === "messblick");
    scene.add(blendeText);
  };

  // Skala des Ausschnitts unter dem Schirm: links, Mitte, rechts
  let skala: Sprite[] = [];
  let skalaKey = "";
  const skalaBeschriften = () => {
    const mm = halbBild() * 1000;
    const text = (v: number) => String(Number(v.toPrecision(3))).replace(".", ",").replace("-", "−");
    const key = text(mm) + "|" + Math.round(xSchirm(z) * 20) + "|" + modus + "|" + ansichtId;
    if (key === skalaKey) return;
    skalaKey = key;
    for (const t of skala) { t.material.map?.dispose(); t.material.dispose(); schirmGruppe.remove(t); }
    // Zahlen links und rechts innen am Rand (nicht über den Rand hinaus), „mm“ steht an der Mitte
    // mit wachsendem Abstand etwas größer, damit die Zahlen auch bei weit entferntem Schirm lesbar bleiben
    const gr = ks();
    const schemaAn = modus === "schema";
    const drauf = ansichtId === "schema";
    const ziele: [number, string, number][] = schemaAn
      ? [[-1, `−${text(mm)} mm`, 0], [0, "0", 0], [1, `${text(mm)} mm`, 0]]
      : [[0, ansichtId === "aufbau" ? `Muster vergrößert: ${text(2 * mm)} mm breit` : `Ausschnitt ${text(2 * mm)} mm breit`, 0]];
    skala = ziele.map(([p, t]) => {
      const innen = schemaAn && !drauf;
      const sp = beschriftung([{ text: t }], (innen ? 0.014 : schemaAn ? 0.022 : ansichtId === "messblick" ? 0.017 : 0.033) * Math.sqrt(gr), { mess: true });
      // im Schirm-Blick hell auf der dunklen Schirmfläche, in der Draufsicht dunkel neben dem Schirm auf hellem Grund
      sp.material.color.set(schemaAn && !innen ? 0x1c2733 : 0xe3eaf2);
      // Strahlen laufen vor dem Schirm: die Zahlen bleiben trotzdem lesbar
      if (innen) { sp.material.depthTest = false; sp.renderOrder = 6; }
      // Draufsicht: neben dem Schirm (die Höhe sieht man von oben nicht); sonst unter dem Schirm
      if (schemaAn && drauf) sp.position.set(0.09 * gr, AXH, p * (BREITE / 2 - 0.008));
      else if (schemaAn) sp.position.set(-0.006, AXH - HOEHE / 2 + 0.014, p * (BREITE / 2 - 0.045));
      else if (drauf) sp.position.set(-0.004, AXH, BREITE / 2 * gr + 0.045 * Math.sqrt(gr));
      // Realansicht: über dem Schirm (dort ist frei: weder auf der Bank noch hinter dem Knopf „Messwert übernehmen“ unten mittig)
      // Im Schirm-Blick (Kamera nah) linksbündig über dem Rahmen, damit der Text nicht unter die Schalter oben rechts läuft
      else if (ansichtId === "messblick") sp.position.set(-0.004, AXH + HOEHE / 2 + 0.014 + sp.scale.y / 2, -(BREITE / 2 * gr + 0.008 - sp.scale.x / 2));
      // Im Aufbau-Blick unter dem Schirm: oben liegen die Umschalter der Ansicht
      else { sp.position.set(-0.004, AXH - HOEHE / 2 - 0.016 - sp.scale.y / 2, 0); sp.material.depthTest = false; sp.renderOrder = 6; }
      // Im Aufbau-Blick ist der Schirm klein: die Skala wäre dort nur Gedränge, sie steht im Schirm-Blick und in der Draufsicht
      // Aufbau-Blick: Das Schild warnt nur vor der Vergrößerung; zeigt der Schirm alles, entfällt es
      sp.visible = !(ansichtId === "aufbau" && (schemaAn || halbBild() >= K.schirmHalb - 1e-9)) && !(z.scheibe === 1 && ansichtId !== "schema");
      schirmGruppe.add(sp);
      return sp;
    });
  };

  const farbeRgb = (zs: InterferenzZustand): [number, number, number] => {
    const A = aufbau(zs);
    return zs.licht === 0 ? [1, 0.12, 0.06] : zs.licht === 1 ? [0.25, 1, 0.3] : zs.licht === 2 ? [0.25, 0.4, 1] : spektralRgb(A.lam1 || 550e-9);
  };

  const strahlenZeichnen = () => {
    const A = aufbau(z);
    const X = xSchirm(z);
    const G = xGitter(z);
    /** Richtung vom Gitter zum Schirm: +1 im Durchlicht, −1 in Reflexion */
    const r1 = z.scheibe === 1 ? -1 : 1;
    const f = FARBEN[modus];
    const hexLaser = A.weiss ? 0xffffff : new Color().setRGB(...farbeRgb(z)).getHex();
    const dick = modus === "schema" ? 1.7 : 1;
    kappeMat.color.setHex(A.weiss ? 0xffffff : hexLaser);
    laser.visible = !A.weiss; lampe.visible = A.weiss;
    optik.visible = A.weiss && z.scheibe !== 1;
    kabelLaser.visible = !A.weiss; kabelLampe.visible = A.weiss;
    // Weißlicht: breiterer, heller Lichtweg, sonst bliebe er als dünner grauer Strich unsichtbar
    strahl.setze([X_QUELLE_VORNE + 0.0005, AXH, 0, G - (r1 > 0 ? 0.004 : 0.001), AXH, 0], () => (A.weiss ? 0.0026 : 0.0012) * dick);
    strahl.stil(modus === "schema" && A.weiss ? 0x8e96a2 : hexLaser, A.weiss && modus === "real" ? 1 : f.strahlA + 0.1, modus === "real");
    // Hauptstrahlen zu den Maxima (Einzelspalt: zu den Minima)
    let n = 0;
    const setze = (zS: number, farbe: number, a: number) => {
      if (n >= POOL) return;
      const r = faecher[n++]!;
      r.setze([G + r1 * 0.004, AXH, 0, X + r1 * -0.0012, AXH, bildZ(zS)], () => 0.0005 * dick);
      r.stil(farbe, a, modus === "real");
    };
    const einzel = A.blende.art === "einzel";
    setze(0, A.weiss ? 0xffffff : hexLaser, f.strahlA * (einzel ? 0.9 : 1));
    if (A.weiss && A.blende.art !== "einzel") {
      for (const [lam, farbe] of [[650e-9, 0xff5a4a], [532e-9, 0x5aff7a], [445e-9, 0x6a8aff]] as const) {
        for (let k = 1; k <= 3; k++) {
          const sin = (k * lam) / A.gMass;
          if (sin >= 1) break;
          const s = schirmLage(sin, z.a);
          if (s > halbBild()) break;
          setze(s, farbe, f.strahlA * 0.7); setze(-s, farbe, f.strahlA * 0.7);
        }
      }
    } else if (!A.weiss) {
      for (let k = 1; k <= 7; k++) {
        const s = hauptmaximumLage(z, k);
        if (s === null || s > halbBild()) break;
        setze(s, hexLaser, f.strahlA * 0.85); setze(-s, hexLaser, f.strahlA * 0.85);
      }
    }
    for (let i = n; i < POOL; i++) faecher[i]!.mesh.visible = false;
    // Schema: Achse und Strahl zum Messpunkt
    const sx = Math.max(-K.schirmHalb, Math.min(K.schirmHalb, z.s));
    schemaAchse.setze([G, AXH + 0.0005, 0, X, AXH + 0.0005, 0], () => 0.0007 * dick);
    schemaZeiger.setze([G, AXH + 0.001, 0, X, AXH + 0.001, SC * sx], () => 0.0013 * dick);
    const schema = modus === "schema";
    schemaAchse.mesh.visible = schemaZeiger.mesh.visible = schema;
    for (const t of flaeche) t.visible = schema;
    tA.position.set((G + X) / 2, AXH + 0.02, -0.05);
    tS.position.set(X - r1 * 0.02, AXH + 0.02, (SC * sx) / 2 + (sx >= 0 ? 0.012 : -0.012));
    tAlpha.position.set(G + r1 * 0.075, AXH + 0.02, Math.sign(sx || 1) * 0.011);
    // Draufsicht von oben: Platz neben den Dingen statt darüber (die Höhe sieht man von oben nicht)
    const drauf = ansichtId === "schema";
    // im Schirm-Blick ist die Kamera nah, dort kleiner
    tSchirm.scale.copy(tSchirmGross).multiplyScalar(ansichtId === "messblick" ? 0.6 : 1);
    tSchirm.position.set(X, drauf ? AXH : AXH + HOEHE / 2 + (ansichtId === "messblick" ? 0.03 : 0.035), drauf ? -(BREITE / 2 + 0.034) : 0);
    tBlende.position.set(X_BLENDE, drauf ? AXH : AXH + 0.1, drauf ? -0.075 : 0);
    if (z.scheibe === 1) tBlende.visible = false;
    tAlpha.visible = schema && Math.abs(sx) > 0.002;
    tS.visible = schema && Math.abs(sx) > 0.002;
  };

  const anordnung = () => {
    const reflex = z.scheibe === 1;
    const S = xSchirm(z);
    const X = Math.max(S, xGitter(z));
    rad.visible = konsole.visible = rBlende.visible = !reflex;
    scheibeGruppe.visible = reflex;
    scheibeGruppe.position.x = xGitter(z);
    schirmGruppe.rotation.y = schirmTraeger.rotation.y = reflex ? Math.PI : 0;
    const lang = X + 0.14;
    schiene.scale.x = lang + 0.1;
    schiene.position.set(-0.1, 0, 0);
    // Maßband: Teilung im Maßstab der Bank (10 cm Abstand = 0,1·Maßstab), ein Strich liegt genau an der Blende
    const bandVon = -0.08, bandBis = lang - 0.02, periode = 0.1 * massstab(z);
    band.scale.set(bandBis - bandVon, 1, 0.0155);
    band.position.x = (bandVon + bandBis) / 2;
    bandTex.repeat.x = (bandBis - bandVon) / periode;
    bandTex.offset.x = -(X_BLENDE - bandVon) / periode;
    // Kontaktschatten und Bodenfleck folgen der Länge der Schiene
    schatten.scale.set((lang + 0.1) * 1.08, 1, 0.075);
    schatten.position.x = (lang - 0.1) / 2;
    boden.scale.set(lang + 0.7, 1, 0.55);
    boden.position.x = (lang - 0.1) / 2;
    schirmTraeger.position.x = S;
    schirmGruppe.position.x = S;
    schirmGruppe.scale.set(1, 1, ks());
    marke.position.z = (reflex ? -bildZ(z.s) : bildZ(z.s)) / ks();
    markenKopf.position.z = marke.position.z;
    // Kamerapositionen folgen dem Schirmabstand, solange das Kind nicht selbst gedreht hat
    Object.assign(POSEN, posen());
    if (!bewegt) B.setAnsicht(ansichtId);
  };

  const farben = () => {
    const f = FARBEN[modus];
    B.hintergrund(f.bg);
    // Aluminium: in der Realansicht gebürstetes Metall (spiegelt die Umgebung), im Schema heller und matter, damit es auf dem hellen Grund nicht dunkel wird
    alu.color.setHex(f.alu);
    alu.metalness = modus === "schema" ? 0.3 : 0.9;
    alu.roughness = modus === "schema" ? 0.55 : 0.38;
    umg.setSchema(modus === "schema");
    detail.visible = modus === "real";
    blendeTextKey = "";
    blendeBeschriften();
    if (blendeText) blendeText.material.color.set(modus === "real" ? 0xd9e2ee : 0x1c2733);
    blendeTextOrt();
  };

  let mustersatz = "";
  const zustandAnwenden = () => {
    radSoll = radZiel(z.blende);
    const satz = JSON.stringify([z.licht, z.lambdaX, z.blende, z.N, z.b, z.a, z.scheibe, z.halb, modus]);
    if (satz !== mustersatz) { mustersatz = satz; halbAus = ausschnittHalb(z); musterZeichnen(); }
    skalaBeschriften();
    anordnung();
    blendeBeschriften();
    strahlenZeichnen();
  };
  farben();
  zustandAnwenden();
  scheibeBlick();
  skalaBeschriften();

  // ---- Antippen des Schirms setzt den Messpunkt
  const ray = new Raycaster();
  const tippen = (nx: number, ny: number) => {
    ray.setFromCamera(new Vector2(nx, ny), camera);
    const X = xSchirm(z);
    const o = ray.ray.origin, d = ray.ray.direction;
    if (Math.abs(d.x) < 1e-6) return;
    const t = (X - o.x) / d.x;
    if (t <= 0) return;
    const p = new Vector3().copy(o).addScaledVector(d, t);
    if (Math.abs(p.y - AXH) > HOEHE / 2 + 0.02 || Math.abs(p.z) > (BREITE / 2) * ks() + 0.01) return;
    const s = Math.max(-K.schirmHalb, Math.min(K.schirmHalb, (p.z / ((BREITE / 2) * ks())) * halbBild()));
    opts.onAendern("s", Number((Math.round(s * 1e4) / 1e4).toFixed(4)));
  };

  // ---- Zeichnen: Blendenrad dreht weich in die gewählte Stellung
  B.beiZeichnen((_alpha, dt) => {
    if (Math.abs(radSoll - radIst) > 1e-4) {
      // kürzester Weg
      const diff = ((((radSoll - radIst) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
      radIst += diff * (1 - Math.exp(-dt * 8));
      rad.rotation.x = radIst;
    }
  });

  return {
    setZustand(neu: SimZustand) { z = normalisiere(neu); zustandAnwenden(); },
    setModus(m) { if (m === modus) return; modus = m; farben(); zustandAnwenden(); },
    setAnsicht(id) { ansichtId = id; bewegt = false; B.setAnsicht(id); scheibeBlick(); skalaBeschriften(); blendeTextOrt(); if (blendeText) blendeText.visible = !(z.scheibe === 1 && id === "messblick"); strahlenZeichnen(); },
    zuruecksetzen() { bewegt = false; B.zuruecksetzen(); },
    dispose() {
      if (blendeText) { blendeText.material.map?.dispose(); blendeText.material.dispose(); }
      tex.dispose();
      B.dispose();
    },
  };
};
