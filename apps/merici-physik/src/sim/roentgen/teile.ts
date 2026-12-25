// Bauteile des Schul-Röntgengeräts: Sockelgerät, Gehäuse mit Bleiglas-Schiebetür, Bedienfeld, Röhre mit Kühlkörper,
// Kollimator, Goniometer und Zählrohr. Maße in m, y nach oben. Alles, was nur Schmuck ist, liegt in `zier` (im Schema weg).
import { DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, TorusGeometry, Vector3, type BufferGeometry, type Material, type Object3D } from "three";
import { buchse, drehkoerper, kabel, rundQuader, verbinde, type Bausatz, type Profil } from "../ui/bausatz";
import { glasMaterial, glasStil } from "../ui/glas";
import { drehknopf, raendel, schraubenGeometrie } from "../ui/laborteile";
import { materialSatz } from "../ui/material";
import { kasten, ring, sammler, walze, type Kleinteil } from "../ui/optikteile";

/** Höhe der Geräteplatte über dem Tisch, des Strahls, Mitte des Goniometers, Länge des Zählrohrarms */
export const Y0 = 0.018;
export const Y = 0.085;
export const GX = 0.07;
export const ARM = 0.15;
/** Höhe des Gehäuses */
export const H = 0.23;

const Q = Math.PI / 2;
const dreh = (profil: Profil, seg = 28, hart = true) => drehkoerper(profil, seg, { hart });
/** Schraubenkopf, nach +z, +x oder +y zeigend */
const schraube = (bs: Bausatz, r = 0.0028): BufferGeometry => schraubenGeometrie(bs, r).clone();

/** Gruppe aus zusammengefassten Teilen: `lege` füllt den Sammler */
function satz(bs: Bausatz, name: string, ziel: Group, lege: (s: ReturnType<typeof sammler>) => void): Group {
  const merker: Kleinteil[] = [];
  const s = sammler(bs, `rx-${name}`, merker);
  lege(s);
  return s.fertig(ziel);
}

/** wie `satz`, aber in eigener Gruppe ohne Schattenwurf (Beschläge, Glas, Dachrahmen) */
function stumm(bs: Bausatz, name: string, ziel: Group, lege: (s: ReturnType<typeof sammler>) => void) {
  const g = satz(bs, name, new Group(), lege);
  ohneSchatten(g);
  ziel.add(g);
}
export const ohneSchatten = (o: Object3D) => o.traverse((m) => { m.userData.ohneSchatten = true; });

// ======== Sockel des Geräts (steht auf dem Tisch, Oberseite bei Y0)
export function sockel(bs: Bausatz, szene: Group, zier: Group) {
  const ms = materialSatz(bs);
  satz(bs, "sockel", szene, (s) => {
    s.teil(ms.blech(0x39434f), rundQuader(0.82, 0.012, 0.38, 0.004, 2), [-0.08, 0.012, -0.03]);
    for (const x of [-0.46, -0.08, 0.3]) for (const z of [-0.19, 0.13]) s.teil(ms.gummi, walze(0.012, 0.006, 16), [x, 0.003, z]);
  });
  satz(bs, "sockel-zier", zier, (s) => {
    // Einlegeblech der Experimentierkammer und Führungsschiene unter Kollimator und Goniometer
    s.teil(ms.blech(0x5d6570), rundQuader(0.458, 0.0008, 0.335, 0.0003, 1), [0.081, Y0 + 0.0002, -0.035]);
    s.teil(ms.guss, rundQuader(0.11, 0.0024, 0.032, 0.001, 1), [-0.1, Y0 + 0.0012, 0]);
    for (const [x, z] of [[-0.13, -0.18], [0.295, -0.18], [-0.13, 0.115], [0.295, 0.115], [-0.3, -0.18], [-0.175, 0.115]] as const) s.teil(ms.chrom, schraube(bs, 0.004).rotateX(-Q), [x, Y0 + 0.0006, z]);
    // blaugraue Zierleiste vorn an der Sockelkante
    s.teil(ms.blech(0x2f6f9f), rundQuader(0.79, 0.003, 0.001, 0.0004, 1), [-0.08, 0.012, 0.1602]);
  });
}

// ======== Gehäuse der Strahlenkammern (im Schema unsichtbar)
export function kammern(bs: Bausatz, g: Group) {
  const ms = materialSatz(bs);
  const lack = ms.blech(0xaeb6c0), rahmen = ms.blech(0x46566b);
  satz(bs, "kammer", g, (s) => {
    s.teil(lack, rundQuader(0.66, H, 0.012, 0.003, 1), [0, Y0 + H / 2, -0.214]);
    for (const x of [-0.324, 0.324]) {
      s.teil(lack, rundQuader(0.012, H, 0.07, 0.003, 1), [x, Y0 + H / 2, -0.175]);
      s.teil(lack, rundQuader(0.012, 0.05, 0.3, 0.003, 1), [x, Y0 + 0.025, -0.005]);
    }
    // Trennwand zur Röhrenkammer mit Öffnung für den Kollimator
    s.teil(lack, rundQuader(0.01, Y - Y0 - 0.02, 0.35, 0.001, 1), [-0.155, (Y - 0.02 + Y0) / 2, -0.035]);
    for (const [t, z] of [[0.19, -0.115], [0.11, 0.085]] as const) s.teil(lack, rundQuader(0.01, 0.04, t, 0.001, 1), [-0.155, Y, z]);
    s.teil(lack, rundQuader(0.01, H - (Y - Y0) - 0.02, 0.35, 0.001, 1), [-0.155, (Y + 0.02 + Y0 + H) / 2, -0.035]);
    // Pfosten und untere Laufschiene mit zwei Führungsstegen
    for (const x of [-0.318, -0.155, 0.318]) s.teil(rahmen, rundQuader(0.014, H, 0.014, 0.0045, 2), [x, Y0 + H / 2, 0.145]);
    s.teil(rahmen, rundQuader(0.648, 0.01, 0.02, 0.002, 1), [0, Y0 + 0.005, 0.147]);
    for (const z of [0.1395, 0.1545]) s.teil(ms.alu, rundQuader(0.63, 0.005, 0.002, 0.0006, 1), [0, Y0 + 0.012, z]);
    // Schrauben in Rückwand und Trennwand
    for (const x of [-0.3, -0.175, -0.135, 0.3]) for (const y of [Y0 + 0.018, Y0 + H - 0.022]) s.teil(ms.chrom, schraube(bs), [x, y, -0.208]);
    for (const y of [Y0 + 0.03, Y0 + H - 0.03]) for (const z of [-0.17, 0.11]) s.teil(ms.chrom, schraube(bs).rotateY(Q), [-0.15, y, z]);
    // Blendrahmen um die Öffnung des Kollimators
    s.teil(ms.kunststoffSchwarz, ring(0.0175, 0.026, 0.004, 32), [-0.149, Y, 0], [0, 0, Q]);
    // Lüftungsschlitze in der Rückwand über der Röhre
    for (let i = 0; i < 6; i++) s.teil(ms.gummi, rundQuader(0.008, 0.045, 0.001, 0.0004, 1), [-0.27 + i * 0.017, Y0 + 0.17, -0.2078]);
  });
  // Dachrahmen: wirft keinen Schatten in die Kammer
  stumm(bs, "dach", g, (s) => {
    for (const x of [-0.318, -0.155, 0.318]) s.teil(rahmen, rundQuader(0.012, 0.012, 0.36, 0.004, 1), [x, Y0 + H, -0.03]);
    s.teil(rahmen, rundQuader(0.65, 0.018, 0.02, 0.004, 2), [0, Y0 + H, 0.147]);
    s.teil(rahmen, rundQuader(0.65, 0.012, 0.012, 0.004, 1), [0, Y0 + H, -0.21]);
    for (const x of [-0.318, -0.155, 0.318]) for (const z of [-0.19, 0.12]) s.teil(ms.chrom, schraube(bs).rotateX(-Q), [x, Y0 + H + 0.006, z]);
  });

  // Bleiglas: festes Fenster vor der Röhre, Schiebetür vor der Experimentierkammer
  const bleiglas = bs.material("rx-bleiglas", () => new MeshBasicMaterial({ color: 0xd8c25a, transparent: true, opacity: 0.07, side: DoubleSide, depthWrite: false }));
  const kante = bs.material("rx-glaskante", () => new MeshBasicMaterial({ color: 0xb9cf8a, transparent: true, opacity: 0.5, depthWrite: false }));
  stumm(bs, "glas", g, (s) => {
    s.teil(bleiglas, rundQuader(0.149, H - 0.028, 0.003, 0.001, 1), [-0.2365, Y0 + H / 2, 0.145]);
    s.teil(bleiglas, rundQuader(0.458, H - 0.028, 0.004, 0.001, 1), [0.0815, Y0 + H / 2, 0.149]);
    for (const x of [-0.1465, 0.3095]) s.teil(kante, rundQuader(0.0025, H - 0.028, 0.0042, 0.0008, 1), [x, Y0 + H / 2, 0.149]);
  });
  stumm(bs, "beschlag", g, (s) => {
    // Griffleiste der Schiebetür
    s.teil(ms.chrom, walze(0.0048, 0.08, 18), [0.285, Y0 + 0.11, 0.17]);
    for (const y of [-0.04, 0.04]) {
      s.teil(ms.kunststoffSchwarz, walze(0.0062, 0.01, 18), [0.285, Y0 + 0.11 + y, 0.17]);
      s.teil(ms.chrom, walze(0.0034, 0.018, 12), [0.285, Y0 + 0.11 + y * 0.8, 0.16], [Q, 0, 0]);
      s.teil(ms.kunststoffSchwarz, walze(0.0065, 0.004, 16), [0.285, Y0 + 0.11 + y * 0.8, 0.1525], [Q, 0, 0]);
    }
    // Klemmleisten an Ober- und Unterkante der Tür mit Rollen oben
    for (const y of [Y0 + 0.018, Y0 + H - 0.016]) s.teil(ms.alu, rundQuader(0.46, 0.007, 0.007, 0.0015, 1), [0.0815, y, 0.149]);
    for (const x of [-0.11, 0.245]) s.teil(ms.kunststoffSchwarz, walze(0.006, 0.006, 18), [x, Y0 + H - 0.01, 0.152], [Q, 0, 0]);
    // zwei Scharniere und ein Verschluss am Fenster der Röhrenkammer
    for (const y of [Y0 + 0.045, Y0 + H - 0.045]) {
      s.teil(ms.chrom, walze(0.0042, 0.034, 14), [-0.309, y, 0.152]);
      for (const d of [-0.0056, 0.0056]) s.teil(ms.chrom, walze(0.0046, 0.001, 14), [-0.309, y + d, 0.152]);
      s.teil(ms.alu, rundQuader(0.018, 0.028, 0.0025, 0.0008, 1), [-0.2985, y, 0.1478]);
      for (const d of [-0.008, 0.008]) s.teil(ms.chrom, schraube(bs, 0.0024), [-0.2945, y + d, 0.1491]);
    }
    // Drehriegel: Knopf auf dem Glas, seine Zunge greift über den mittleren Pfosten
    s.teil(ms.kunststoffSchwarz, walze(0.0068, 0.0062, 20), [-0.172, Y0 + 0.11, 0.1494], [Q, 0, 0]);
    s.teil(ms.chrom, rundQuader(0.022, 0.0055, 0.0022, 0.0008, 1), [-0.165, Y0 + 0.11, 0.1532]);
    s.teil(ms.chrom, schraube(bs, 0.0024), [-0.172, Y0 + 0.11, 0.1543]);
    // Sicherheitsschalter: Körper, roter Taster mit Stößel und Rolle, Leitung mit Zugentlastung
    s.teil(ms.kunststoffSchwarz, rundQuader(0.036, 0.009, 0.022, 0.002, 1), [0.27, Y0 + H + 0.0125, 0.146]);
    s.teil(ms.blech(0xc0392b), rundQuader(0.022, 0.01, 0.017, 0.004, 2), [0.27, Y0 + H + 0.0205, 0.146]);
    for (const x of [0.257, 0.283]) s.teil(ms.chrom, schraube(bs, 0.0022).rotateX(-Q), [x, Y0 + H + 0.017, 0.146]);
    // Stößel vor dem Dachrahmen, seine Rolle steht auf der Nocke an der Oberkante der Tür
    s.teil(ms.kunststoffSchwarz, rundQuader(0.012, 0.008, 0.006, 0.0015, 1), [0.262, Y0 + H + 0.012, 0.1585]);
    s.teil(ms.chrom, walze(0.0018, 0.022, 10), [0.262, Y0 + H + 0.001, 0.1595]);
    s.teil(ms.gummi, walze(0.0046, 0.0036, 18), [0.262, Y0 + H - 0.009, 0.1595], [Q, 0, 0]);
    s.teil(ms.chrom, walze(0.0014, 0.0046, 8), [0.262, Y0 + H - 0.009, 0.1595], [Q, 0, 0]);
    s.teil(ms.alu, rundQuader(0.024, 0.007, 0.0095, 0.0022, 2), [0.262, Y0 + H - 0.017, 0.1568]);
    // Leitung mit Zugentlastung, führt durch eine Tülle in den Eckrahmen
    s.teil(ms.gummi, walze(0.0036, 0.009, 12), [0.292, Y0 + H + 0.0125, 0.146], [0, 0, Q]);
    s.teil(ms.gummi, ring(0.0022, 0.0048, 0.003, 16), [0.314, Y0 + H + 0.01, 0.146]);
  });
  const leitung = kabel(bs, new Vector3(0.295, Y0 + H + 0.0125, 0.146), new Vector3(0.314, Y0 + H + 0.005, 0.146), "schwarz", {
    via: [new Vector3(0.307, Y0 + H + 0.0145, 0.146), new Vector3(0.3135, Y0 + H + 0.012, 0.146)], radius: 0.0022, glatt: true, stecker: false,
  });
  ohneSchatten(leitung);
  g.add(leitung);
}

// ======== Bedienpult links (Ursprung unten in der Mitte, Front bei z = 0,125)
export function bedienpult(bs: Bausatz, pult: Group, zier: Group) {
  const ms = materialSatz(bs);
  satz(bs, "pult", pult, (s) => {
    s.teil(ms.blech(0x515f72), rundQuader(0.15, H, 0.25, 0.007, 3), [0, H / 2, 0]);
  });
  stumm(bs, "pult-front", pult, (s) => {
    s.teil(ms.blech(0x8d96a2), rundQuader(0.136, H - 0.016, 0.0016, 0.0006, 1), [0, H / 2, 0.1248]);
  });
  for (const x of [-0.035, 0.035]) {
    const k = drehknopf(bs, 0.0136);
    k.position.set(x, 0.055, 0.1256);
    k.rotation.z = x < 0 ? -0.9 : -0.3;
    ohneSchatten(k);
    pult.add(k);
  }
  satz(bs, "pult-zier", zier, (s) => {
    // Skalenstriche um die Drehgeber
    for (const x of [-0.035, 0.035]) for (let i = 0; i <= 10; i++) {
      const a = (-135 + i * 27) * (Math.PI / 180);
      s.teil(ms.gummi, rundQuader(0.0012, i % 5 === 0 ? 0.005 : 0.0032, 0.0005, 0.0002, 1).translate(0, 0.0215, 0), [x, 0.055, 0.1258], [0, 0, -a]);
    }
    // Folientasten in einem dunklen Feld
    s.teil(ms.kunststoffSchwarz, rundQuader(0.122, 0.022, 0.0008, 0.0003, 1), [0, 0.022, 0.1258]);
    [0xdfe3e8, 0xdfe3e8, 0x3f9a5c, 0xb8503f].forEach((farbe, i) => s.teil(ms.isolierung(farbe), rundQuader(0.022, 0.012, 0.0022, 0.001, 1), [-0.042 + i * 0.028, 0.022, 0.1266]));
    for (const x of [-0.061, 0.061]) for (const y of [0.012, H - 0.015]) s.teil(ms.chrom, schraube(bs, 0.0026), [x, y, 0.1256]);
    // Lüftungsschlitze oben und an der Seite
    for (let i = 0; i < 8; i++) s.teil(ms.gummi, rundQuader(0.09, 0.0008, 0.005, 0.0003, 1), [0, H + 0.0001, -0.1 + i * 0.012]);
    for (let i = 0; i < 8; i++) s.teil(ms.gummi, rundQuader(0.0008, 0.06, 0.006, 0.0003, 1), [-0.0751, 0.13, -0.09 + i * 0.015]);
    // Netzschalter an der Seite
    s.teil(ms.kunststoffSchwarz, rundQuader(0.004, 0.028, 0.02, 0.0015, 1), [-0.076, 0.045, 0.07]);
    s.teil(ms.isolierung(0x2f9e55), rundQuader(0.004, 0.018, 0.012, 0.0015, 1), [-0.0785, 0.045, 0.07]);
  });
}

/** Netzleitung vom Bedienpult über den Tisch nach hinten */
export function netzleitung(bs: Bausatz): Group {
  // über die hintere Tischkante (z = -0,42) hinaus und nach unten
  const gr = kabel(bs, new Vector3(-0.45, 0.06, -0.107), new Vector3(-0.608, -0.11, -0.436), "schwarz", {
    via: [
      new Vector3(-0.45, 0.052, -0.14), new Vector3(-0.47, 0.014, -0.2), new Vector3(-0.51, 0.0042, -0.25), new Vector3(-0.565, 0.0042, -0.33),
      new Vector3(-0.595, 0.0045, -0.4), new Vector3(-0.601, 0.002, -0.423), new Vector3(-0.605, -0.016, -0.434),
    ],
    radius: 0.0038, glatt: true, stecker: false,
  });
  const tuelle = new Mesh(bs.geometrie("rx-tuelle", () => dreh([[0, 0], [0.008, 0], [0.008, 0.004], [0.0052, 0.016], [0, 0.016]], 16).rotateX(-Q)), materialSatz(bs).gummi);
  tuelle.position.set(-0.45, 0.06, -0.104);
  gr.add(tuelle);
  return gr;
}

// ======== Röntgenröhre (Ursprung in der Mitte des Kolbens, Achse z: Kathode vorn, Anode mit Kühlkörper hinten)
export function roehre(bs: Bausatz, rohr: Group, zier: Group, anodeMat: Material, gluehMat: Material) {
  const ms = materialSatz(bs);
  const glas = glasMaterial(bs, "rx-kolben");
  glasStil(glas, { deckkraft: 0.09, rand: 0.6, farbe: 0x9fd4ff });
  const kolben = new Mesh(bs.geometrie("rx-kolben", () => dreh([[0.02, -0.058], [0.031, -0.055], [0.039, -0.047], [0.042, -0.035], [0.042, 0.035], [0.039, 0.047], [0.031, 0.055], [0.02, 0.058]], 36, false).rotateX(Q)), glas);
  kolben.renderOrder = 3;
  rohr.add(kolben);
  satz(bs, "roehre", rohr, (s) => {
    // Endkappen mit Bund
    for (const z of [-0.062, 0.062]) {
      const r = z > 0 ? 1 : -1;
      s.teil(ms.kunststoffSchwarz, walze(0.0235, 0.016, 32), [0, 0, z], [Q, 0, 0]);
      s.teil(ms.alu, ring(0.0225, 0.0255, 0.004, 32), [0, 0, z - r * 0.007], [Q, 0, 0]);
    }
    // Kathode: Zuleitungen und Wehnelt-Zylinder um den Glühdraht
    for (const x of [-0.006, 0.006]) s.teil(ms.chrom, walze(0.0011, 0.024, 8), [x, 0, 0.048], [Q, 0, 0]);
    s.teil(ms.alu, ring(0.0085, 0.0105, 0.012, 24), [0, 0, 0.0335], [Q, 0, 0]);
  });
  // Anode: Schaft mit schräg geschnittenem Teller (Werkstoff wechselt mit der Wahl)
  const schaft = new Mesh(bs.geometrie("rx-anode", () => dreh([[0, -0.028], [0.0135, -0.028], [0.0135, 0.014], [0.0165, 0.016], [0.0165, 0.022], [0, 0.022]], 28).rotateX(Q)), anodeMat);
  schaft.position.z = -0.027;
  const teller = new Mesh(bs.geometrie("rx-teller", () => kasten(0.022, 0.028, 0.009, 0.0018)), anodeMat);
  teller.rotation.y = Math.PI / 4;
  rohr.add(schaft, teller);
  // Glühwendel
  const draht = new Mesh(bs.geometrie("rx-wendel", () => {
    const teile = [0, 1, 2, 3, 4].map((i) => new TorusGeometry(0.0042, 0.0009, 6, 20).rotateX(0.25).translate(0, 0, 0.032 + i * 0.0025));
    const g = verbinde(teile);
    for (const t of teile) t.dispose();
    return g;
  }), gluehMat);
  rohr.add(draht);

  // Kühlkörper auf dem Anodenschaft, außerhalb des Kolbens
  satz(bs, "kuehl", zier, (s) => {
    s.teil(ms.alu, walze(0.012, 0.05, 20), [0, 0, -0.094], [Q, 0, 0]);
    for (let i = 0; i < 6; i++) s.teil(ms.alu, walze(0.029, 0.0028, 32), [0, 0, -0.076 - i * 0.0072], [Q, 0, 0]);
    s.teil(ms.messing, walze(0.006, 0.006, 16), [0, 0, -0.122], [Q, 0, 0]);
  });
  return draht;
}

/** Halterung der Röhre und ihre beiden Leitungen (Weltkoordinaten) */
export function roehrenfuss(bs: Bausatz, szene: Group, zier: Group) {
  const ms = materialSatz(bs), x = -0.23;
  satz(bs, "roehrenfuss", szene, (s) => {
    s.teil(ms.kunststoffSchwarz, rundQuader(0.066, 0.01, 0.15, 0.003, 1), [x, Y0 + 0.005, 0]);
    const oben = Y - 0.022, unten = Y0 + 0.01;
    for (const z of [-0.062, 0.062]) {
      s.teil(ms.guss, rundQuader(0.03, oben - unten, 0.013, 0.003, 1), [x, (oben + unten) / 2, z]);
      // Schelle um die Endkappe
      s.teil(ms.alu, new TorusGeometry(0.0248, 0.0022, 8, 36), [x, Y, z]);
      for (const d of [-0.026, 0.026]) s.teil(ms.chrom, schraube(bs).rotateX(-Q), [x + d * 0.9, Y0 + 0.01, z]);
    }
  });
  for (const [farbe, z, richtung] of [["rot", -0.06, -1], ["schwarz", 0.07, 1]] as const) {
    const fuss = new Vector3(x - 0.055, Y0, z + richtung * 0.05);
    const b = buchse(bs, farbe);
    b.rotation.x = -Q;
    b.position.copy(fuss);
    zier.add(b);
    const oben = new Vector3(fuss.x, Y0 + 0.025, fuss.z);
    // Anschluss am Kühlkörper (Anode, hinten) bzw. an der Kappe der Kathode (vorn)
    const am = richtung < 0 ? new Vector3(x, Y, -0.145) : new Vector3(x, Y, 0.09);
    zier.add(kabel(bs, am, oben, farbe, {
      via: [new Vector3(x - 0.006, Y - 0.002, am.z + richtung * 0.012), new Vector3(x - 0.04, Y - 0.005, am.z + richtung * 0.008), new Vector3(fuss.x, Y0 + 0.052, fuss.z)],
      radius: 0.0022, glatt: true, boden: Y0,
    }));
  }
}

// ======== Kollimator: Messingrohr mit Spaltblenden auf Halter
export function kollimator(bs: Bausatz, szene: Group, zier: Group) {
  const ms = materialSatz(bs), x = -0.1;
  satz(bs, "koll", szene, (s) => {
    s.teil(ms.messing, walze(0.012, 0.1, 32), [x, Y, 0], [0, 0, Q]);
    for (const e of [-0.05, 0.05]) {
      s.teil(ms.kunststoffSchwarz, dreh([[0, -0.0045], [0.0145, -0.0045], [0.016, -0.003], [0.016, 0.003], [0.0145, 0.0045], [0, 0.0045]], 32), [x + e, Y, 0], [0, 0, Q]);
      // Spalt
      s.teil(ms.gummi, rundQuader(0.001, 0.016, 0.0022, 0.0003, 1), [x + e + Math.sign(e) * 0.0046, Y, 0]);
    }
    s.teil(ms.kunststoffSchwarz, rundQuader(0.05, 0.008, 0.042, 0.002, 1), [x, Y0 + 0.0064, 0]);
    s.teil(ms.kunststoffSchwarz, rundQuader(0.022, Y - 0.016 - Y0, 0.016, 0.003, 1), [x, (Y - 0.016 + Y0) / 2 + 0.002, 0]);
    s.teil(ms.kunststoffSchwarz, ring(0.012, 0.0158, 0.02, 32), [x, Y, 0], [0, 0, Q]);
  });
  satz(bs, "koll-zier", zier, (s) => {
    for (const e of [-0.026, 0.026]) s.teil(ms.alu, ring(0.012, 0.0128, 0.002, 32), [x + e, Y, 0], [0, 0, Q]);
    // Klemmschraube des Halters vorn und Befestigung im Fuß
    s.teil(ms.chrom, walze(0.0022, 0.008, 8), [x, Y - 0.027, 0.011], [Q, 0, 0]);
    s.teil(ms.messing, raendel(0.0062, 0.005, 16).rotateX(Q), [x, Y - 0.027, 0.014]);
    for (const e of [-0.018, 0.018]) s.teil(ms.chrom, schraube(bs, 0.0035).rotateX(-Q), [x + e, Y0 + 0.0104, 0.012]);
  });
}

// ======== Goniometer: Gehäusering um den Teilkreis, Antrieb vorn (der Arm schwenkt nur nach hinten)
export function goniometer(bs: Bausatz, szene: Group, zier: Group) {
  const ms = materialSatz(bs);
  satz(bs, "gonio", szene, (s) => {
    s.teil(ms.blech(0x6f7885), dreh([[0.1005, 0], [0.11, 0], [0.11, 0.003], [0.108, 0.005], [0.1005, 0.005], [0.1005, 0]], 72), [GX, Y0, 0]);
  });
  satz(bs, "gonio-zier", zier, (s) => {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.2;
      s.teil(ms.chrom, schraube(bs, 0.0024).rotateX(-Q), [GX + 0.105 * Math.cos(a), Y0 + 0.005, 0.105 * Math.sin(a)]);
    }
    // Schneckentrieb: Flansch am Gehäusering, zwei Lagerböcke, Welle mit Schnecke und Rändelknopf
    const x = GX - 0.035, y = Y0 + 0.0095, z = 0.1115;
    s.teil(ms.guss, rundQuader(0.05, 0.003, 0.028, 0.001, 1), [x, Y0 + 0.0015, 0.115]);
    for (const e of [-0.019, 0.019]) s.teil(ms.guss, rundQuader(0.008, 0.015, 0.015, 0.002, 1), [x + e, Y0 + 0.0075, z]);
    s.teil(ms.chrom, walze(0.0028, 0.064, 10), [x - 0.008, y, z], [0, 0, Q]);
    s.teil(ms.messing, walze(0.0048, 0.028, 18), [x, y, z], [0, 0, Q]);
    for (let i = 0; i < 7; i++) s.teil(ms.messing, ring(0.0045, 0.0068, 0.0018, 20), [x - 0.012 + i * 0.004, y, z], [0, 0, Q + 0.12]);
    s.teil(ms.alu, raendel(0.0095, 0.007, 22).rotateZ(Q), [x - 0.038, y, z]);
    for (const e of [-0.014, 0.014]) s.teil(ms.chrom, schraube(bs, 0.0028).rotateX(-Q), [x + e, Y0 + 0.003, 0.1245]);
  });
}

/** Kristallhalter (dreht mit θ, Ursprung auf der Drehachse): Klemmbacke unter dem Kristall, Stiel mit Bund */
export function kristallhalter(bs: Bausatz, halter: Group, zier: Group) {
  const ms = materialSatz(bs);
  satz(bs, "halter", halter, (s) => {
    s.teil(ms.alu, rundQuader(0.052, 0.012, 0.019, 0.002, 1), [0, Y - 0.028, 0.006]);
    s.teil(ms.alu, walze(0.0055, Y - Y0 - 0.032, 18), [0, (Y - 0.034 + Y0 + 0.002) / 2, 0.008]);
    s.teil(ms.chrom, walze(0.0095, 0.006, 24), [0, Y - 0.037, 0.008]);
    s.teil(ms.messing, walze(0.009, 0.012, 24), [0, Y0 + 0.022, 0.004]);
  });
  satz(bs, "halter-zier", zier, (s) => {
    for (const x of [-0.02, 0.02]) s.teil(ms.chrom, schraube(bs, 0.0028), [x, Y - 0.028, 0.0155]);
    s.teil(ms.kunststoffSchwarz, raendel(0.0052, 0.006, 14).rotateZ(Q), [-0.026, Y - 0.028, 0.006]);
  });
}

/** Schwenkarm mit Zählrohr (Ursprung auf der Drehachse, Arm nach +x). Das Fenster des Rohrs liegt bei (ARM, Y, 0) */
export function zaehlrohrarm(bs: Bausatz, arm: Group, zier: Group) {
  const ms = materialSatz(bs);
  satz(bs, "arm", arm, (s) => {
    const lack = ms.blech(0x9aa3b0);
    s.teil(lack, rundQuader(ARM + 0.032, 0.008, 0.02, 0.003, 1), [(ARM + 0.032) / 2 + 0.008, Y0 + 0.012, 0]);
    s.teil(lack, ring(0.0095, 0.017, 0.008, 32), [0, Y0 + 0.012, 0]);
    // Reiter und Stiel
    s.teil(ms.kunststoffSchwarz, rundQuader(0.028, 0.012, 0.032, 0.003, 1), [ARM + 0.027, Y0 + 0.019, 0]);
    s.teil(ms.chrom, walze(0.0042, Y - Y0 - 0.04, 14), [ARM + 0.027, (Y - 0.018 + Y0 + 0.022) / 2, 0]);
    // Rohr: Fensterfassung aus Messing, Alumantel, Kappe. Ende bei ARM + 0,061, damit es auch bei 2θ = 70° vor der Rückwand bleibt
    s.teil(ms.messing, dreh([[0, 0.0015], [0.0125, 0.0015], [0.0125, 0], [0.0185, 0], [0.019, 0.007], [0, 0.007]], 32), [ARM + 0.007, Y, 0], [0, 0, Q]);
    s.teil(ms.gummi, walze(0.0122, 0.001, 28), [ARM + 0.0052, Y, 0], [0, 0, Q]);
    s.teil(ms.alu, walze(0.0172, 0.037, 32), [ARM + 0.025, Y, 0], [0, 0, Q]);
    s.teil(ms.kunststoffSchwarz, dreh([[0, 0], [0.02, 0], [0.02, 0.014], [0.016, 0.018], [0, 0.018]], 32), [ARM + 0.061, Y, 0], [0, 0, Q]);
    s.teil(ms.kunststoffSchwarz, ring(0.0168, 0.0205, 0.008, 32), [ARM + 0.027, Y, 0], [0, 0, Q]);
    s.teil(ms.chrom, walze(0.0048, 0.012, 14), [ARM + 0.051, Y - 0.024, 0]);
  });
  satz(bs, "arm-zier", zier, (s) => {
    for (const x of [ARM + 0.012, ARM + 0.039]) s.teil(ms.chrom, ring(0.0168, 0.0178, 0.0016, 32), [x, Y, 0], [0, 0, Q]);
    s.teil(ms.messing, raendel(0.0048, 0.004, 14).rotateX(Q), [ARM + 0.027, Y0 + 0.019, 0.016]);
    // Anschlussbuchse auf dem Arm, frei neben dem Kristallhalter, mit Tülle, dahinein führt das Signalkabel
    s.teil(ms.kunststoffSchwarz, rundQuader(0.016, 0.01, 0.015, 0.002, 1), [0.056, Y0 + 0.021, 0]);
    s.teil(ms.gummi, walze(0.0034, 0.008, 12), [0.0675, Y0 + 0.021, 0], [0, 0, Q]);
    s.teil(ms.chrom, schraube(bs, 0.0024).rotateX(-Q), [0.056, Y0 + 0.026, 0]);
  });
  // Signalkabel: vom Rohr herunter und flach auf dem Arm bis zur Buchse
  zier.add(kabel(bs, new Vector3(ARM + 0.051, Y - 0.029, 0), new Vector3(0.069, Y0 + 0.021, 0), "schwarz", {
    via: [
      new Vector3(ARM + 0.05, Y - 0.042, 0.012), new Vector3(ARM + 0.032, Y0 + 0.022, 0.022), new Vector3(ARM - 0.004, Y0 + 0.0185, 0.007),
      new Vector3(0.105, Y0 + 0.0182, 0.003), new Vector3(0.081, Y0 + 0.02, 0),
    ],
    radius: 0.0022, glatt: true, stecker: false,
  }));
}

/** Kristallfarben bleiben je Sorte gleich, mit etwas Glanz und Eigenleuchten */
export const kristallMaterial = (bs: Bausatz, i: number, farbe: number) =>
  bs.material(`rx-kristall-${i}`, () => new MeshStandardMaterial({ color: farbe, emissive: farbe, emissiveIntensity: 0.42, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.92 }));

