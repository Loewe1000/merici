// 3D-Szene der Interferenz-Simulation (three.js): optische Bank mit Laser oder Lampe, Blendenrad, Schirm auf der Schiene. Das Schirmbild ist eine
// Textur aus der Wellenrechnung (kern/welle.ts); die Maxima laufen als Strahlen von der Blende zum Schirm. Die Schiene ist in Längs- und Querrichtung
// gleich verkleinert gezeichnet (Maßstab SC), die Winkel stimmen also. Tippen auf den Schirm setzt den Messpunkt.
// Koordinaten: Bank entlang +x (Quelle bei x = 0), Strahlhöhe AXH, Schirm quer entlang z (rechts im Blick vom Laser aus).
// Aussehen (Geräte in teile.ts): dunkles Labor mit Steintisch, Profilschiene auf zwei Querfüßen mit Maßband (Strichabstand folgt dem Maßstab der Bank,
// ohne Zahlen), Reiter mit Säule, Laser im Ringhalter, Experimentierleuchte, Blendenrad mit sechs gefassten Öffnungen, gerahmter Schirm. Dekoration hängt in `detail`
// (nur Realansicht), Kleinteile der Sammler fehlen im Schema.
import {
  BoxGeometry, CanvasTexture, CircleGeometry, Color, CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, Path, PlaneGeometry, Raycaster, Shape, SRGBColorSpace, Vector2, Vector3, type Sprite,
} from "three";
import type { SimZustand } from "../kern/typen";
import { schirmLage, spektralRgb } from "../kern/welle";
import { musterFarben } from "./weiss";
import { baueBuehne, type Pose } from "../ui/buehne";
import { beschriftung, type TextTeil } from "../ui/beschriftung";
import { bausatzVon, verbinde } from "../ui/bausatz";
import { labor, standschatten } from "../ui/labor";
import { raendel } from "../ui/laborteile";
import { isolierfarbe, materialSatz } from "../ui/material";
import { leitung, ring, sammler, walze, type Kleinteil } from "../ui/optikteile";
import { Roehre } from "../ui/roehre";
import type { Modus, SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { BLENDEN, K, aufbau, ausschnittHalb, hauptmaximumLage, normalisiere, type InterferenzZustand } from "./physik";
import { bankReiter, lampenTeile, laserTeile, radLager, schienenFuss, schienenProfil, schirmBacken, schirmTeile, spaltTeile, type BankStoffe } from "./teile";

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
/** Unterkante der Schiene und Oberseite des Tisches */
const SCHIENE_UNTEN = -0.018;
const TISCH_Y = -0.031;
/** Vorderkante des Lasers oder der Lampe in x (Anfang des Strahls) */
const X_QUELLE_VORNE = X_LASER - 0.05 + 0.0575;
const FARBEN = {
  real: { bg: 0x070a10, alu: 0xb7bcc4, strahlA: 0.72 },
  schema: { bg: 0xf1f4f8, alu: 0xa6aeb9, strahlA: 0.9 },
};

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

  // ---- Dunkles Optiklabor mit Steintisch; weiche Schatten
  const lab = labor(B, { licht: "dunkel", helligkeit: 1.7, tisch: { art: "stein", breite: 1.5, tiefe: 0.7, dicke: 0.035, y: TISCH_Y, x: 0.34 }, radius: 0.55, mitte: [0.38, 0, 0], sonne: [-0.45, 1.1, 0.75] });
  // Tischplatte matter: sonst glänzt der Stein unter dem flachen Blick fleckig hell und lenkt vom Schirm ab
  lab.kulisse.traverse((o) => {
    if (o instanceof Mesh && o.material instanceof MeshStandardMaterial && o.material.map) { o.material.roughness = 0.8; o.material.envMapIntensity = 0.5; }
  });
  const bs = bausatzVon(B);
  const ms = materialSatz(bs);
  /** Dekoration nur in der Realansicht (im Schema ruhiges Lehrbild) */
  const detail = new Group();
  scene.add(detail);

  // ---- Materialien
  /** schwarz eloxiertes Aluminium (Blendenrad, Halter) */
  const eloxal = bs.material("alu:schwarz", () => new MeshStandardMaterial({ color: 0x23262c, metalness: 0.7, roughness: 0.4, envMapIntensity: 1.8 }));
  /** Reiter und Füße: lackierter Guss, hell genug, um sich vom Tisch abzuheben */
  const koerper = bs.material("ifz:koerper", () => new MeshStandardMaterial({ color: 0x6e7784, metalness: 0.55, roughness: 0.45, envMapIntensity: 2 }));
  const laserLack = bs.material("ifz:laserlack", () => new MeshStandardMaterial({ color: 0x2c4a7c, metalness: 0.45, roughness: 0.35, envMapIntensity: 1.6 }));
  const lampeMat = ms.blech(0x434a55);
  const rahmenMat = bs.material("schirm:rahmen", () => new MeshStandardMaterial({ color: 0x9aa2ad, metalness: 0.55, roughness: 0.42, envMapIntensity: 1.6 }));
  const diaMat = bs.material("ifz:dia", () => new MeshStandardMaterial({ color: 0xbfc3c6, metalness: 0.05, roughness: 0.6 }));
  const kabelMat = ms.isolierung(isolierfarbe("schwarz"));
  const alu = ms.alu;
  const w: BankStoffe = { koerper, schwarz: eloxal, chrom: ms.chrom, alu, messing: ms.messing, gummi: ms.gummi, weiss: diaMat };
  /** Netze mit Kleinteilen, die im Schema fehlen */
  const kleinteile: Kleinteil[] = [];
  const sammeln = (name: string) => sammler(bs, `ifz:${name}`, kleinteile);
  const reiterGruppe = (name: string, oben: number, laenge?: number): Group => {
    const s = sammeln(`reiter-${name}`);
    bankReiter(s, w, 0, SCHIENE_OBEN, { oben, laenge });
    return s.fertig(new Group());
  };

  // ---- Profilschiene (Länge 1, die Szene skaliert sie) mit Querfüßen an beiden Enden, darauf ein Maßband
  const schiene = new Mesh(bs.geometrie("ifz:schiene", () => schienenProfil(SCHIENE_OBEN, SCHIENE_UNTEN)), alu);
  scene.add(schiene);
  const fuesse = [-1, 1].map((ende) => {
    const s = sammeln(`fuss${ende}`);
    schienenFuss(s, w, ende, SCHIENE_OBEN, SCHIENE_UNTEN, TISCH_Y);
    const g = s.fertig(new Group());
    scene.add(g);
    const schattenFuss = standschatten(bs, 0.06, 0.16, TISCH_Y, 0.6);
    schattenFuss.name = "schatten";
    g.add(schattenFuss);
    return g;
  });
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

  const schatten = standschatten(bs, 1, 0.05, TISCH_Y, 0.55);
  detail.add(schatten);

  // ---- Lichtquelle auf einem Reiter: Laser im Ringhalter oder Experimentierleuchte, Kabel hinten über die Tischkante
  const quelle = new Group();
  quelle.position.set(X_LASER - 0.05, AXH, 0);
  scene.add(quelle);
  const rQuelle = reiterGruppe("quelle", AXH - 0.027);
  rQuelle.position.x = X_LASER - 0.05;
  scene.add(rQuelle);
  const seg = bs.seg(28, 18);
  const alsX = <T extends CylinderGeometry>(g: T) => g.rotateZ(-Math.PI / 2); // Achse y → x
  const sLaser = sammeln("laser");
  laserTeile(sLaser, w, laserLack);
  sLaser.teil(ms.gummi, alsX(new CylinderGeometry(0.0038, 0.0062, 0.014, seg)).rotateZ(Math.PI), [-0.0565, 0, 0]);
  const laser = sLaser.fertig(new Group());
  quelle.add(laser);
  // Austrittsfenster: leuchtet in der Farbe des Lasers
  const kappeMat = new MeshBasicMaterial({ color: 0xff3b2a, toneMapped: false });
  const fenster = new Mesh(bs.geometrie("ifz:laser-fenster", () => new CircleGeometry(0.0092, 20).rotateY(Math.PI / 2).translate(0.0562, 0, 0)), kappeMat);
  laser.add(fenster);
  // Warnzeichen (gelbes Dreieck mit Strahlenstern) auf dem Rohr, zum Betrachter hin
  const warnTex = bs.textur("ifz:warnung", () => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    g.fillStyle = "#f2c81d"; g.fillRect(0, 0, 128, 128);
    g.translate(64, 64); g.rotate(-Math.PI / 2); g.translate(-64, -64);
    g.strokeStyle = g.fillStyle = "#14140f"; g.lineWidth = 9; g.lineJoin = "round";
    g.beginPath(); g.moveTo(64, 18); g.lineTo(112, 104); g.lineTo(16, 104); g.closePath(); g.stroke();
    g.beginPath(); g.arc(64, 76, 8, 0, 7); g.fill();
    g.lineWidth = 3;
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * Math.PI; g.beginPath(); g.moveTo(64, 76); g.lineTo(64 + 21 * Math.cos(a), 76 + 21 * Math.sin(a)); g.stroke(); }
    return ms.canvasTextur(c, { farbe: true });
  });
  const warnung = new Mesh(
    bs.geometrie("ifz:warnflaeche", () => alsX(new CylinderGeometry(0.0174, 0.0174, 0.022, 14, 1, true, -1.55, 1.25)).translate(0.002, 0, 0)),
    bs.material("ifz:warnung", () => new MeshStandardMaterial({ map: warnTex, roughness: 0.5 })),
  );
  laser.add(warnung);

  const sLampe = sammeln("lampe");
  lampenTeile(sLampe, w, lampeMat);
  sLampe.teil(ms.gummi, alsX(new CylinderGeometry(0.0038, 0.0062, 0.014, seg)).rotateZ(Math.PI), [-0.0565, 0, 0]);
  const lampe = sLampe.fertig(new Group());
  quelle.add(lampe);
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
  const linse = new Mesh(bs.geometrie("ifz:lampe-linse", () => new CircleGeometry(0.0165, 24).rotateY(Math.PI / 2).translate(0.0568, 0, 0)), new MeshBasicMaterial({ color: 0xffffff }));
  lampe.add(linse);

  // Kabel der Quelle: von der Zugentlastung auf den Tisch, nach hinten über die Kante (nur Realansicht)
  detail.add(leitung(bs, "ifz-netz", [
    new Vector3(X_LASER - 0.11, AXH, 0), new Vector3(X_LASER - 0.135, AXH - 0.01, -0.004), new Vector3(X_LASER - 0.145, 0.035, -0.03),
    new Vector3(X_LASER - 0.145, TISCH_Y + 0.005, -0.07), new Vector3(X_LASER - 0.16, TISCH_Y + 0.003, -0.13), new Vector3(X_LASER - 0.19, TISCH_Y + 0.003, -0.24),
    new Vector3(X_LASER - 0.23, TISCH_Y + 0.003, -0.352), new Vector3(X_LASER - 0.235, TISCH_Y - 0.11, -0.365),
  ], kabelMat, 0.0028));

  // ---- Nur bei Weißlicht: beleuchteter Spalt und Abbildungslinse zwischen Lampe und Gitter (ohne sie gäbe es keine scharfen Spektren)
  const optik = new Group();
  scene.add(optik);
  const X_SPALT = 0.178, X_LINSE = 0.208;
  const sOptik = sammeln("weissoptik");
  bankReiter(sOptik, w, X_SPALT, SCHIENE_OBEN, { oben: AXH - 0.022, laenge: 0.02 });
  bankReiter(sOptik, w, X_LINSE, SCHIENE_OBEN, { oben: AXH - 0.022, laenge: 0.02 });
  spaltTeile(sOptik, w, X_SPALT, AXH);
  sOptik.teil(alu, ring(0.018, 0.0225, 0.007, 36), [X_LINSE, AXH, 0], [0, 0, Math.PI / 2]);
  sOptik.fertig(optik);
  optik.add(new Mesh(bs.geometrie("ifz:linse", () => new CircleGeometry(0.018, 28).rotateY(-Math.PI / 2).translate(X_LINSE, AXH, 0)),
    bs.material("ifz:linse", () => new MeshBasicMaterial({ color: 0x9fd0ff, transparent: true, opacity: 0.35, side: DoubleSide, depthWrite: false }))));

  // ---- Blendenrad: Scheibe mit Rändelrand und sechs Dias, das aktive Loch steht in der Strahlhöhe; Lager hinter dem Rad auf einem Reiter
  const RING = 0.026;
  const ACHSE_Y = AXH - RING;
  const rBlende = reiterGruppe("blende", ACHSE_Y - 0.006, 0.044);
  rBlende.position.x = X_BLENDE + 0.0265;
  scene.add(rBlende);
  const sLager = sammeln("radlager");
  radLager(sLager, w);
  const konsole = sLager.fertig(new Group());
  konsole.position.set(X_BLENDE, ACHSE_Y, 0);
  scene.add(konsole);
  const rad = new Group();
  rad.position.set(X_BLENDE, ACHSE_Y, 0);
  scene.add(rad);
  const scheibe = new Mesh(bs.geometrie("ifz:blendenrad", () => {
    // Rändelrand: 96 Ecken, abwechselnd außen und etwas innen; Löcher als echte Aussparungen (Scheibenebene: Form-x = −z, Form-y = y der Szene)
    const s = new Shape();
    for (let i = 0; i < 96; i++) {
      const w = (i * 2 * Math.PI) / 96, r = i % 2 === 0 ? 0.037 : 0.0358;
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
  // Flache runde Fassung in mattem Grau mit Chromring um jede der sechs Öffnungen, in der Mitte der Drehknopf; alles dreht sich mit dem Rad
  const dias = new Mesh(bs.geometrie("ifz:dias", () => verbinde(BLENDEN.map((_, i) =>
    ring(0.0042, 0.0071, 0.0012, 24).rotateZ(Math.PI / 2).translate(-0.0041, RING, 0).rotateX((i * 2 * Math.PI) / BLENDEN.length)))), bs.material("ifz:diafassung", () => new MeshStandardMaterial({ color: 0x6f767e, metalness: 0.2, roughness: 0.7 })));
  rad.add(dias);
  const fassungen = new Mesh(bs.geometrie("ifz:fassungen", () => verbinde(BLENDEN.map((_, i) =>
    ring(0.0042, 0.0053, 0.0008, 20).rotateZ(Math.PI / 2).translate(-0.005, RING, 0).rotateX((i * 2 * Math.PI) / BLENDEN.length)))), ms.chrom);
  rad.add(fassungen);
  const nabe = new Mesh(bs.geometrie("ifz:nabe", () => verbinde([
    walze(0.0125, 0.0025, 28).rotateZ(Math.PI / 2).translate(-0.0046, 0, 0),
    raendel(0.0095, 0.008, 24).rotateZ(Math.PI / 2).translate(-0.0058, 0, 0),
  ])), alu);
  rad.add(nabe);
  const schraube = new Mesh(bs.geometrie("ifz:nabenschraube", () => walze(0.0032, 0.002, 6).rotateZ(Math.PI / 2).translate(-0.0146, 0, 0)), eloxal);
  rad.add(schraube);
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
  // Chromrand, Halter unten: Sattel hinter der Scheibe (+x), Querarm zur Scheibenmitte, zwei Backen fassen den unteren Rand
  const rand = new Mesh(bs.geometrie("ifz:scheibenrand", () => ring(DISC - 0.0008, DISC + 0.0012, 0.0024, 64).rotateZ(Math.PI / 2).translate(0, AXH, 0.036)), ms.chrom);
  scheibeGruppe.add(rand);
  const sScheibe = sammeln("scheibenhalter");
  bankReiter(sScheibe, w, 0.019, SCHIENE_OBEN, { oben: SCHIENE_OBEN + 0.014, laenge: 0.028, ohneSaeule: true });
  sScheibe.teil(w.koerper, new BoxGeometry(0.012, 0.006, 0.048), [0.011, 0.0285, 0.022]);
  sScheibe.teil(eloxal, new BoxGeometry(0.0105, 0.0055, 0.024), [0.0005, 0.021, 0.036]);
  for (const x of [-0.003, 0.003]) sScheibe.teil(eloxal, new BoxGeometry(0.0034, 0.015, 0.022), [x, 0.031, 0.036]);
  sScheibe.klein(ms.messing, raendel(0.0042, 0.004, 14).rotateZ(-Math.PI / 2), [0.0066, 0.036, 0.036]);
  const rScheibe = sScheibe.fertig(new Group());
  scheibeGruppe.add(rScheibe);
  /** Im Schirm-Blick steht die Scheibe vor dem Schirm: dort wird sie durchsichtig */
  const scheibeBlick = () => {
    const m = disc.material;
    const durch = ansichtId === "messblick";
    m.transparent = durch; m.opacity = durch ? 0.22 : 1; m.depthWrite = !durch; m.needsUpdate = true;
    rScheibe.visible = rand.visible = !durch;
  };

  // ---- Schirm: gefaster Rahmen, Bildfläche; getragen von einem Arm auf einem Reiter hinter dem Schirm (der Arm wird nicht mit dem Schirm gestreckt)
  const schirmGruppe = new Group();
  scene.add(schirmGruppe);
  const sRahmen = sammeln("schirm");
  schirmTeile(sRahmen, w, rahmenMat, BREITE, HOEHE, AXH);
  sRahmen.fertig(schirmGruppe);
  const schirmTraeger = new Group();
  scene.add(schirmTraeger);
  const rSchirm = reiterGruppe("schirm", 0.052);
  rSchirm.position.x = 0.0395;
  schirmTraeger.add(rSchirm);
  // Arm von der Säule zur Rückwand, breite Auflage unter dem Rahmen
  const sArm = sammeln("schirmarm");
  sArm.teil(koerper, new BoxGeometry(0.043, 0.011, 0.016), [0.0275, 0.0505, 0]);
  sArm.teil(eloxal, walze(0.0085, 0.014, 20), [0.0395, 0.0505, 0]);
  sArm.klein(ms.messing, raendel(0.0055, 0.006, 16).rotateX(Math.PI / 2), [0.0395, 0.0505, 0.0085]);
  sArm.teil(koerper, new BoxGeometry(0.018, 0.005, 0.13), [0.0045, 0.0145, 0]);
  for (const k of [-1, 1]) sArm.teil(koerper, new BoxGeometry(0.016, 0.014, 0.005), [0.0045, 0.0085, k * 0.0285]);
  schirmBacken(sArm, w, BREITE, HOEHE, AXH);
  sArm.fertig(schirmTraeger);
  // Schirmbild und Marke ohne Tonwertkorrektur: sie drückt dunkle Werte fast auf Schwarz, schwache Maxima gingen verloren
  const tex = new CanvasTexture(Object.assign(document.createElement("canvas"), { width: TEX_B, height: TEX_H }));
  tex.colorSpace = SRGBColorSpace;
  const bildFlaeche = new Mesh(new PlaneGeometry(BREITE, HOEHE), new MeshBasicMaterial({ map: tex, toneMapped: false }));
  bildFlaeche.rotation.y = -Math.PI / 2;
  bildFlaeche.position.set(0, AXH, 0);
  schirmGruppe.add(bildFlaeche);
  const marke = new Mesh(new BoxGeometry(0.0012, HOEHE, 0.0016), new MeshBasicMaterial({ color: 0xffd23f, toneMapped: false }));
  marke.position.set(-0.002, AXH, 0);
  schirmGruppe.add(marke);
  const markenKopf = new Mesh(new CircleGeometry(0.0045, 16), new MeshBasicMaterial({ color: 0xffd23f, toneMapped: false }));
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
  /** Lichtschein um den Strahl (Streuung an Staub), nur Realansicht */
  const schein = new Roehre(2, 0xffffff, 0.16);
  schein.mesh.renderOrder = 1;
  scene.add(schein.mesh);
  const POOL = 24;
  const faecher: Roehre[] = Array.from({ length: POOL }, () => { const r = new Roehre(2, 0xffffff, 0.4); scene.add(r.mesh); return r; });
  const schemaAchse = new Roehre(2, 0x6b7686, 1);
  const schemaZeiger = new Roehre(2, 0xd23b2f, 1);
  // nur im Schema (heller Grund): normal gemischt, additiv wären sie fast weiß
  schemaAchse.stil(0x6b7686, 1, false);
  schemaZeiger.stil(0xd23b2f, 1, false);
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
    // Weißlicht: breiterer, heller Lichtweg, sonst bliebe er als dünner grauer Strich unsichtbar
    strahl.setze([X_QUELLE_VORNE + 0.0005, AXH, 0, G - (r1 > 0 ? 0.004 : 0.001), AXH, 0], () => (A.weiss ? 0.0026 : 0.0012) * dick);
    strahl.stil(modus === "schema" && A.weiss ? 0x8e96a2 : hexLaser, A.weiss && modus === "real" ? 1 : f.strahlA + 0.1, modus === "real");
    schein.setze([X_QUELLE_VORNE + 0.0005, AXH, 0, G - (r1 > 0 ? 0.004 : 0.001), AXH, 0], () => (A.weiss ? 0.0062 : 0.0034));
    schein.stil(hexLaser, A.weiss ? 0.14 : 0.18, true);
    schein.mesh.visible = modus === "real";
    // Hauptstrahlen zu den Maxima (Einzelspalt: zu den Minima)
    let n = 0;
    const setze = (zS: number, farbe: number, a: number) => {
      if (n >= POOL) return;
      const r = faecher[n++]!;
      r.setze([G + r1 * 0.004, AXH, 0, X + r1 * -0.0012, AXH, bildZ(zS)], () => 0.0006 * dick);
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
    // Silberscheibe mit Messpunkt in der Mitte: der rote Messstrahl liegt auf dem Laserstrahl, der Laser bleibt darüber in seiner Farbe sichtbar
    strahl.mesh.renderOrder = schema && z.scheibe === 1 && Math.abs(sx) <= 0.002 ? 3 : 2;
    schemaAchse.mesh.visible = schemaZeiger.mesh.visible = schema;
    for (const t of flaeche) t.visible = schema;
    // Weißlicht (kurzer Abstand): a näher am Schirm, sonst liegt es in der schrägen Ansicht auf dem Schild der Blende
    tA.position.set(G + (X - G) * (A.weiss && ansichtId !== "schema" ? 0.8 : 0.5), AXH + 0.02, -0.05);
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
    // Querfüße an den Enden, der Kontaktschatten folgt der Länge der Schiene
    fuesse[0]!.position.x = -0.082;
    fuesse[1]!.position.x = lang - 0.018;
    schatten.scale.set((lang + 0.1) * 1.08, 1, 0.085);
    schatten.position.x = (lang - 0.1) / 2;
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
    // Halter und Rahmen im Schema heller und matter
    koerper.color.setHex(modus === "schema" ? 0x9aa3af : 0x6e7784);
    rahmenMat.color.setHex(modus === "schema" ? 0xcfd4da : 0x9aa2ad);
    rahmenMat.metalness = modus === "schema" ? 0.1 : 0.55;
    lab.setSchema(modus === "schema");
    for (const k of kleinteile) k.geo.setDrawRange(0, modus === "schema" ? k.ohne : Infinity);
    warnung.visible = modus === "real";
    for (const g of fuesse) g.getObjectByName("schatten")!.visible = modus === "real";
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
